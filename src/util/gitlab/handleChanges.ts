import { Logger } from '@/server/Logger';

import type { GitLabChanges } from '@/types/index';

import { GitLab } from '@/services/index';
import { identifyFramework } from '@/util/base/identifyFramework';
import { processMergeRequestChange } from '@/util/gitlab/processChange';

async function handleChanges(
  projectId: number,
  mergeRequestId: number,
  currentBranch: string,
): Promise<boolean> {
  let feedbackAdded = false;

  try {
    const url = `projects/${projectId}/merge_requests/${mergeRequestId}/changes`;
    
    Logger.info(`[handleChanges] Fetching changes from:  ${url}`);
    
    const response = await new GitLab('GET', url).connect();
    
    const changes: GitLabChanges[] = response?.changes || [];
    const diffRefs = response?.diff_refs || {
      base_sha: '',
      head_sha: '',
      start_sha: '',
    };
    
    if (! changes || changes.length < 1) {
      Logger.info(`No changes found in MR ${mergeRequestId}`);
      return false;
    }
    
    Logger.info(`Found ${changes.length} file(s) in MR ${mergeRequestId}`);
    Logger.info(`DiffRefs: base=${diffRefs.base_sha?.substring(0,8)}, head=${diffRefs.head_sha?.substring(0,8)}`);

    const framework = await identifyFramework(projectId, currentBranch);
    Logger.info(`Detected framework: ${framework}`);

    const errors: Error[] = [];
    
    for (const change of changes) {
      try {
        const result = await processMergeRequestChange(change, mergeRequestId, projectId, framework, diffRefs);
        feedbackAdded = feedbackAdded || result;
      } catch (error) {
        errors. push(error as Error);
      }
    }

    if (errors.length > 0) {
      errors.forEach((error) =>
        Logger.error(`Failed to process: ${error.toString()}`),
      );
    }

    Logger.info('Merge request review completed');
    return feedbackAdded;
    
  } catch (error) {
    Logger.error(`Error handling merge request feedback: ${error}`);
    throw error;
  }
}

export { handleChanges };