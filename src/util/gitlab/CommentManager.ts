import { Logger } from '@/server/Logger';
import { GitLab } from '@/services/gitlab';
import type { CommentFn } from '@/types/index';

interface DiffRefs {
  base_sha: string;
  head_sha: string;
  start_sha: string;
}

class CommentManager {
  /**
   * Create an inline comment on a merge request discussion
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
   * Create an inline comment on a specific commit
   * Uses: POST /projects/:id/repository/commits/:sha/comments
   */
  async createCommitComment(
    projectId: number,
    commitSha: string,
    path: string,
    body: string,
    line: number,
  ): Promise<void> {
    try {
      const url = `projects/${projectId}/repository/commits/${commitSha}/comments`;

      const payload = {
        note: body,
        path,
        line,
        line_type: 'new',
      };

      Logger.info(`[CommentManager] Creating commit comment at ${path}:${line} on ${commitSha.substring(0, 8)}`);
      const result = await new GitLab('POST', url, payload).connect();

      if (result && result.note) {
        Logger.info(`[CommentManager] Commit comment created successfully`);
      } else {
        Logger.error(`[CommentManager] Failed to create commit comment`);
      }
    } catch (error) {
      Logger.error(`Error creating commit comment: ${error}`);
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

  /**
   * Returns a CommentFn for merge request inline comments
   */
  getMergeRequestCommentFn(
    projectId: number,
    mergeRequestId: number,
    diffRefs: DiffRefs,
  ): CommentFn {
    return async (oldPath: string, newPath: string, body: string, line: number) => {
      await this.createInlineComment(projectId, mergeRequestId, oldPath, newPath, body, line, diffRefs);
    };
  }

  /**
   * Returns a CommentFn for commit inline comments
   */
  getCommitCommentFn(projectId: number, commitSha: string): CommentFn {
    return async (_oldPath: string, newPath: string, body: string, line: number) => {
      await this.createCommitComment(projectId, commitSha, newPath, body, line);
    };
  }
}

export { CommentManager };