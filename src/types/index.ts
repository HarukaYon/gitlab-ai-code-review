// This file contains all the types used in the application

export interface GitLabChanges {
  diff: string;
  new_path: string;
  old_path: string;
  a_mode: string;
  b_mode: string;
  new_file: boolean;
  renamed_file: boolean;
  deleted_file: boolean;
}

export type GitlabMergeEvent = {
  event_type: string;
  user: {
    id: number;
    name: string;
  };
  project: { id: number; name: string };
  object_attributes: {
    title: string;
    state: string;
    action: string;
    iid: number;
    url: string;
    source_branch: string;
    target_branch: string;
    work_in_progress: boolean;
    description: string;
    labels: [
      {
        title: string;
      },
    ];
  };
  labels: { title: string }[];
};

export type GitlabNoteEvent = {
  object_attributes: {
    noteable_type: string;
    note: string;
    id: number;
    source_branch: string;
  };
  merge_request: {
    iid: number;
    source_project_id: number;
    source_branch: string;
  };
  user: {
    username: string;
  };
};

export interface GitlabCommentPosition {
  base_sha: string;
  start_sha: string;
  head_sha: string;
  position_type: string;
  new_path: string;
  old_path: string;
  new_line: number;
}

export interface GitlabCommentPayload {
  body?: string;
  position?: GitlabCommentPosition;
  labels?: string;
}

//identify framework types
export interface File {
  name: string;
  path: string;
}

export type GitlabPushEvent = {
  object_kind: string;
  event_name: string;
  before: string;
  after: string;
  ref: string;
  checkout_sha: string;
  user_id: number;
  user_name: string;
  project_id: number;
  project: {
    id: number;
    name: string;
    web_url: string;
    default_branch: string;
  };
  commits: {
    id: string;
    message: string;
    title: string;
    timestamp: string;
    url: string;
    author: {
      name: string;
      email: string;
    };
    added: string[];
    modified: string[];
    removed: string[];
  }[];
  total_commits_count: number;
};

/**
 * Generic comment function type used by processChange
 * to support both MR inline comments and commit comments.
 */
export type CommentFn = (
  oldPath: string,
  newPath: string,
  body: string,
  line: number,
) => Promise<void>;

export interface DependencyManifest {
  dependencies?: Record<string, unknown>;
  devDependencies?: Record<string, unknown>;
  require?: Record<string, unknown>;
  'require-dev'?: Record<string, unknown>;
  package?: DependencyManifest;
  composer?: DependencyManifest;
}
