import { NextFunction, Request, Response } from 'express';
import { config } from '@/server/Config';
import { Logger } from '@/server/Logger';

const gitlabSecretToken = config.GITLAB_SECRET_TOKEN;

function validateGitlabToken(req: Request, res: Response, next: NextFunction) {
  const gitlabToken = req.header('X-Gitlab-Token');
  const event = req.header('X-Gitlab-Event');

  Logger.debug(`[validateGitlabToken] ${req.method} ${req.originalUrl}, Event: ${event}`);

  if (gitlabToken !== gitlabSecretToken) {
    Logger.error(`[validateGitlabToken] Token mismatch for ${event} event`);
    res.status(401).send('Unauthorized - Invalid GitLab Token');
    return;
  }

  Logger.debug(`[validateGitlabToken] Token valid, proceeding`);
  next();
}

export { validateGitlabToken };
