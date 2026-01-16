import { config } from '@/server/Config';
import { Logger } from '@/server/Logger';

import type { GitLabChanges } from '@/types/index';

import { GPT } from '@/services/index';
import glossary from '@/util/glossary';
import { replacePlaceholdersInString, PromptParameters } from '@/helpers/replacePlaceholdersInString';

export interface ReviewComment {
  line: number;
  severity: 'error' | 'warning' | 'info';
  message: string;
}

export interface ReviewResult {
  summary: string;
  comments: ReviewComment[];
}

async function getFeedback(
  change: GitLabChanges,
  language: string,
  framework: string,
): Promise<ReviewResult | undefined> {
  try {
    const { userPrompt, systemPrompt } = glossary;

    const model = config. OPENAI_MODEL || 'gpt-4';
    
    // 解析 diff，提取行号信息
    const diffWithLineNumbers = parseDiffWithLineNumbers(change.diff);
    
    const parameters: PromptParameters = {
      language,
      framework,
      changes: diffWithLineNumbers,
    };

    const user: string = replacePlaceholdersInString(userPrompt, parameters);
    const response: string = await new GPT(user, systemPrompt, model).connect();

    if (! response) {
      Logger.error(`[getFeedback] No response from GPT`);
      return undefined;
    }

    // 解析 JSON 响应
    const result = parseJsonResponse(response);
    
    if (!result || !result.comments) {
      Logger. info(`[getFeedback] No valid comments in response`);
      return undefined;
    }

    Logger.info(`[getFeedback] Got ${result.comments. length} comments`);
    return result;
    
  } catch (error) {
    Logger.error(`Error generating feedback for change ${change.new_path}: ${error}`);
    throw error;
  }
}

function parseDiffWithLineNumbers(diff: string): string {
  const lines = diff.split('\n');
  const result: string[] = [];
  let newLineNum = 0;

  result.push('// Format: +<line_number> <code> means added line at that number');
  result.push('// Put your comment on the EXACT line where the issue occurs\n');

  for (const line of lines) {
    const hunkMatch = line.match(/@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (hunkMatch) {
      newLineNum = parseInt(hunkMatch[1], 10);
      result.push(line);
      continue;
    }

    if (line.startsWith('+') && ! line.startsWith('+++')) {
      // 更清晰的格式：明确标注行号
      result.push(`+${newLineNum}  ${line.substring(1)}`);
      newLineNum++;
    } else if (line.startsWith('-') && !line.startsWith('---')) {
      result.push(`-    ${line.substring(1)}`);
    } else if (! line.startsWith('\\')) {
      result.push(` ${newLineNum}  ${line}`);
      newLineNum++;
    }
  }

  return result. join('\n');
}

function parseJsonResponse(response: string): ReviewResult | undefined {
  try {
    // 清理可能的 markdown 代码块
    let cleaned = response.trim();
    if (cleaned.startsWith('```json')) {
      cleaned = cleaned.slice(7);
    } else if (cleaned.startsWith('```')) {
      cleaned = cleaned. slice(3);
    }
    if (cleaned.endsWith('```')) {
      cleaned = cleaned. slice(0, -3);
    }
    
    const parsed = JSON.parse(cleaned. trim());
    
    return {
      summary:  parsed.summary || '',
      comments: (parsed.comments || []).map((c: any) => ({
        line: parseInt(c.line, 10) || 1,
        severity:  c.severity || 'info',
        message: c.message || '',
      })),
    };
  } catch (error) {
    Logger. error(`[parseJsonResponse] Failed to parse: ${error}`);
    Logger.error(`[parseJsonResponse] Raw response: ${response.substring(0, 500)}`);
    return undefined;
  }
}

export { getFeedback };