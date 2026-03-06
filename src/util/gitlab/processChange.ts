import { Logger } from '@/server/Logger';

import type { GitLabChanges, CommentFn } from '@/types/index';

import { identifyFile } from '@/util/base/identifyFile';
import { CommentManager } from '@/util/gitlab/CommentManager';
import { getFeedback, ReviewResult } from '@/util/gpt/getFeedback';

const MINIMUM_CHANGE_COUNT = 3;

/**
 * Process a single file change and post review comments.
 * Supports both MR inline comments and commit comments via the commentFn parameter.
 *
 * @param change - The file change (diff) to review
 * @param framework - The detected framework name
 * @param commentFn - A function that posts a comment (MR or commit)
 */
async function processChange(
  change: GitLabChanges,
  framework: string,
  commentFn: CommentFn,
): Promise<boolean> {
  try {
    const hasValidChanges = await validChanges(change);

    if (!hasValidChanges) return false;

    const { language } = hasValidChanges;

    Logger.status(`Changes for ${change.new_path} are sent for feedback`);
    const result: ReviewResult | undefined = await getFeedback(change, language, framework);

    if (!result || result.comments.length === 0) {
      Logger.info(`No issues found for ${change.new_path}`);
      return false;
    }

    // 逐行添加 inline comment
    for (const comment of result.comments) {
      const severity = comment.severity.toUpperCase();
      const body = `[${severity}] ${comment.message}`;
      
      await commentFn(
        change.old_path,
        change.new_path,
        body,
        comment.line,
      );
      
      Logger.info(`Added inline comment at line ${comment.line}`);
    }

    return true;
  } catch (error) {
    Logger.error(`Error processing change ${change.new_path}: ${error}`);
    throw error;
  }
}

/**
 * Legacy wrapper: process a change for a merge request (backward compatible).
 */
async function processMergeRequestChange(
  change: GitLabChanges,
  mergeRequestId: number,
  projectId: number,
  framework: string,
  diffRefs: { base_sha: string; head_sha: string; start_sha: string },
): Promise<boolean> {
  const commentManager = new CommentManager();
  const commentFn = commentManager.getMergeRequestCommentFn(projectId, mergeRequestId, diffRefs);
  return processChange(change, framework, commentFn);
}

async function validChanges(change: GitLabChanges) {
  const { diff, new_path, deleted_file } = change;

  if (!diff || deleted_file) {
    Logger.info(`Ignored:  ${new_path} - file is deleted or has no changes`);
    return false;
  }

  const language:  string | false = await identifyFile(new_path);

  if (!language) {
    Logger. info(`Ignored: ${new_path} - language not supported`);
    return false;
  }

  const totalChanges:  number = countChangesInDiff(diff);

  if (totalChanges <= MINIMUM_CHANGE_COUNT) {
    Logger.info(`Ignored: ${new_path} - change is too small`);
    return false;
  }

  return { language };
}

function countChangesInDiff(diff: string) {
  const lines = diff.split('\n');
  let count = 0;
  for (const line of lines) {
    if (line.startsWith('+') && !line.startsWith('+++')) {
      count++;
    }
  }
  return count;
}

export { processChange, processMergeRequestChange };