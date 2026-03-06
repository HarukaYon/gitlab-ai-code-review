import { Logger } from '@/server/Logger';

import type { GitLabChanges, GitlabPushEvent } from '@/types/index';

import { GitLab } from '@/services/index';
import { identifyFramework } from '@/util/base/identifyFramework';
import { CommentManager } from '@/util/gitlab/CommentManager';
import { processChange } from '@/util/gitlab/processChange';

/**
 * Handle a GitLab Push Event.
 * Iterates over each commit in the push, fetches its diff,
 * runs AI code review, and posts inline comments on the commit page.
 */
async function handlePushEvent(payload: GitlabPushEvent): Promise<void> {
  const startTime = Date.now();
  const { project, commits, ref, user_name } = payload;
  const projectId = project.id;
  const branch = ref.replace('refs/heads/', '');

  // 跳过删除分支的 push（after === 0000...）
  if (payload.after === '0000000000000000000000000000000000000000') {
    Logger.info(`[Push] Branch deleted, skipping`);
    return;
  }

  // 跳过创建分支且没有 commit 的情况
  if (!commits || commits.length === 0) {
    Logger.info(`[Push] No commits in push event, skipping`);
    return;
  }

  Logger.status(`[Push] Handling push from ${user_name} to ${project.name}:${branch} with ${commits.length} commit(s)`);
  Logger.debug(`[Push] before=${payload.before?.substring(0, 8)}, after=${payload.after?.substring(0, 8)}`);

  const framework = await identifyFramework(projectId, branch);
  Logger.debug(`[Push] Detected framework: ${framework}`);

  const commentManager = new CommentManager();

  for (let i = 0; i < commits.length; i++) {
    const commit = commits[i]!;
    try {
      Logger.info(`[Push] Processing commit ${i + 1}/${commits.length}: ${commit.id.substring(0, 8)} - ${commit.title}`);
      Logger.debug(`[Push]   Modified: ${commit.modified?.join(', ') || 'none'}, Added: ${commit.added?.join(', ') || 'none'}`);

      const feedbackAdded = await handleCommitChanges(
        projectId,
        commit.id,
        framework,
        commentManager,
      );

      Logger.info(`[Push] Commit ${commit.id.substring(0, 8)} done, feedbackAdded=${feedbackAdded}`);
    } catch (error) {
      Logger.error(`[Push] Error processing commit ${commit.id.substring(0, 8)}: ${error}`);
    }
  }

  Logger.status(`[Push] Push review completed for ${project.name}:${branch} (${Date.now() - startTime}ms)`);
}

/**
 * Fetch the diff for a single commit and run code review on each changed file.
 * Uses GET /projects/:id/repository/commits/:sha/diff to get changes.
 * Posts comments via POST /projects/:id/repository/commits/:sha/comments.
 */
async function handleCommitChanges(
  projectId: number,
  commitSha: string,
  framework: string,
  commentManager: CommentManager,
): Promise<boolean> {
  let feedbackAdded = false;

  try {
    const url = `projects/${projectId}/repository/commits/${commitSha}/diff`;

    Logger.debug(`[handleCommitChanges] Fetching diff: ${url}`);
    const diffs = await new GitLab('GET', url).connect();
    Logger.debug(`[handleCommitChanges] Response type=${typeof diffs}, isArray=${Array.isArray(diffs)}, length=${Array.isArray(diffs) ? diffs.length : 'N/A'}`);

    if (!diffs || !Array.isArray(diffs) || diffs.length === 0) {
      Logger.info(`[handleCommitChanges] No diffs found for commit ${commitSha.substring(0, 8)}`);
      if (diffs && !Array.isArray(diffs)) {
        Logger.debug(`[handleCommitChanges] Unexpected response: ${JSON.stringify(diffs).substring(0, 500)}`);
      }
      return false;
    }

    Logger.info(`[handleCommitChanges] Found ${diffs.length} file(s) in commit ${commitSha.substring(0, 8)}`);

    const commentFn = commentManager.getCommitCommentFn(projectId, commitSha);
    const errors: Error[] = [];

    for (let idx = 0; idx < diffs.length; idx++) {
      const diff = diffs[idx];
      try {
        const change: GitLabChanges = {
          diff: diff.diff,
          new_path: diff.new_path,
          old_path: diff.old_path,
          a_mode: diff.a_mode || '',
          b_mode: diff.b_mode || '',
          new_file: diff.new_file || false,
          renamed_file: diff.renamed_file || false,
          deleted_file: diff.deleted_file || false,
        };

        const result = await processChange(change, framework, commentFn);
        feedbackAdded = feedbackAdded || result;
      } catch (error) {
        errors.push(error as Error);
        Logger.error(`[handleCommitChanges] Error processing ${diff.new_path}: ${error}`);
      }
    }

    if (errors.length > 0) {
      errors.forEach((error) =>
        Logger.error(`[handleCommitChanges] Failed: ${error.toString()}`),
      );
    }

    return feedbackAdded;
  } catch (error) {
    Logger.error(`[handleCommitChanges] Error handling commit ${commitSha}: ${error}`);
    throw error;
  }
}

export { handlePushEvent };
