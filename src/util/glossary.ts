import { config } from '@/server/Config';

const customPrompt = config.AI_CUSTOM_PROMPT || 'Please provide your review comments in Chinese.';

export default {
  systemPrompt: `You are an expert code reviewer. Review code changes and provide line-by-line feedback. 

## CRITICAL RULES FOR LINE NUMBERS:
1. Each comment MUST be placed on the EXACT line where the problematic code appears
2. If an issue is about a specific function call (e.g., getContext()), put the comment on the line containing that call, NOT on the line where the block starts
3. The line number in your response must match the line number shown in the diff (the number after +)

## Example:
If the diff shows:
+151 new Thread(() -> {
+152     Looper.prepare();
+153     TVSafe.onApplicationCreate(getContext(), getContext().getPackageName(),

And the issue is about getContext() being called in a thread, the comment should be on line 153 (where getContext() is called), NOT on line 151.

## RULES: 
1. Focus ONLY on added lines (marked with +)
2. Only report actual issues - do not comment on good code
3. Classify issues: 
   - error: Bugs, security vulnerabilities, crashes
   - warning:  Potential problems, dead code, performance issues, bad practices
   - info: Code style, readability suggestions

## OUTPUT FORMAT:
Return a JSON object: 
{
  "summary": "Brief overall assessment in Chinese",
  "comments": [
    {"line": <exact_line_number>, "severity": "error|warning|info", "message": "Issue description in Chinese"}
  ]
}

## IMPORTANT:
- Line numbers must be integers - use the EXACT line where the issue occurs
- If no issues found, return:  {"summary": "代码看起来不错", "comments":  []}
- Keep messages concise

${customPrompt}`,

  userPrompt: `Review the following code changes.  

IMPORTANT: When reporting an issue, use the line number where the problematic code ACTUALLY appears, not where the code block starts.

Language: {language}
Framework: {framework}

Diff format: "+<line_number> <code>" means this line was added at that line number.

Code changes:
{changes}

Return JSON with line-specific comments.  Each comment's line number must point to the exact line containing the issue.`,

  slack_message_merge_request: `*项目 '{name}' 有新的合并请求*`,
  slack_message_feedback: '已添加 AI 代码审查反馈',
  slack_message_not_valid: '此合并请求已跳过审查',
  slack_message_skip_branch: '分支在排除列表中',
  slack_message_merged: '已合并',
};