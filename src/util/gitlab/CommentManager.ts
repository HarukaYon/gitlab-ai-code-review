import { Logger } from '@/server/Logger';
import { GitLab } from '@/services/gitlab';

interface DiffRefs {
  base_sha: string;
  head_sha: string;
  start_sha: string;
}

class CommentManager {
  /**
   * Create an inline comment on a specific line
   */
  async createInlineComment(
    projectId: number,
    mergeRequestId: number,
    oldPath: string,
    newPath: string,
    body: string,
    line: number,
    diffRefs: DiffRefs,
  ): Promise<void> {
    try {
      const url = `projects/${projectId}/merge_requests/${mergeRequestId}/discussions`;

      const payload = {
        body,
        position: {
          base_sha: diffRefs.base_sha,
          start_sha: diffRefs.start_sha,
          head_sha: diffRefs.head_sha,
          position_type: 'text',
          old_path: oldPath,
          new_path: newPath,
          new_line: line,
        },
      };

      Logger.info(`[CommentManager] Creating inline comment at ${newPath}:${line}`);
      const result = await new GitLab('POST', url, payload).connect();

      if (result && result.id) {
        Logger.info(`[CommentManager] Discussion created: ${result.id}`);
      } else {
        Logger. error(`[CommentManager] Failed to create discussion`);
      }
    } catch (error) {
      Logger.error(`Error creating inline comment: ${error}`);
    }
  }

  /**
   * Create a general comment (not inline)
   */
  async create(
    projectId: number,
    mergeRequestId: number,
    oldPath: string,
    newPath: string,
    feedback: string,
    lineNumber: number,
  ): Promise<void> {
    // 保留原有方法兼容
    await this.createInlineComment(
      projectId,
      mergeRequestId,
      oldPath,
      newPath,
      feedback,
      lineNumber,
      { base_sha: '', head_sha: '', start_sha: '' },
    );
  }
}

export { CommentManager };