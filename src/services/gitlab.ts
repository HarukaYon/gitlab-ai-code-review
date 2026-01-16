import fetch, { Response } from 'node-fetch';
import { config } from '@/server/Config';
import { Logger } from '@/server/Logger';

const { GITLAB_HOST, GITLAB_TOKEN } = config;

class GitLab {
  private baseURL: string;
  private payload: any;
  private method: string;
  private gitlabHost: string;
  private gitlabToken: string;

  constructor(method: string, baseURL: string, payload?:  any) {
    this.baseURL = baseURL;
    this.payload = payload;
    this.method = method || 'GET';
    this.gitlabHost = GITLAB_HOST as string;
    this.gitlabToken = GITLAB_TOKEN as string;
  }

  async connect(): Promise<any> {
    const url = `${this.gitlabHost}/api/v4/${this.baseURL}`;
    
    try {
      Logger.info(`[GitLab] ${this.method} ${url}`);
      
      const response:  Response = await fetch(url, {
        method: this.method,
        headers:  {
          // 修复：使用 PRIVATE-TOKEN 而不是 Bearer
          'PRIVATE-TOKEN': this.gitlabToken,
          'Content-Type': 'application/json',
        },
        body: this.payload ? JSON.stringify(this.payload) : undefined,
      });

      const data = await response.json();

      if (! response.ok) {
        Logger.error(`[GitLab] API Error ${response.status}: ${JSON.stringify(data)}`);
        // 返回空数组而不是错误对象，避免 . map() 崩溃
        return [];
      }

      return data;
    } catch (error) {
      Logger.error(`[GitLab] Connection error: ${error}`);
      return [];
    }
  }
}

export { GitLab };