# GitLab AI Code Reviewer

基于 AI 的 GitLab 合并请求（MR）自动代码审查工具，支持逐行 inline comment。

## ✨ 特性

- 🤖 **AI 驱动** - 使用 DeepSeek / OpenAI 进行智能代码审查
- 📍 **精准定位** - 在具体代码行上添加 inline comment
- 🌏 **中文支持** - 反馈内容使用中文
- 🏷️ **问题分类** - `[ERROR]` / `[WARNING]` / `[INFO]` 等标识
- 🐳 **Docker 部署** - 一键部署，开箱即用

## 🚀 快速开始

### 1. 需要安装的工具

```bash
docker
docker-compose
```

### 2. 克隆项目

```bash
git clone https://github.com/你的用户名/你的仓库名.git
cd 你的仓库名
```

### 3. 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```env
PORT=3000
HOST=0.0.0.0

# GitLab 配置
GITLAB_HOST=http://your-gitlab-server
GITLAB_TOKEN=your-gitlab-token
GITLAB_SECRET_TOKEN=your-webhook-secret

# AI 配置（DeepSeek）
OPENAI_BASE_URL=https://api.deepseek.com/v1
OPENAI_KEY=your-deepseek-api-key
OPENAI_MODEL=deepseek-chat
#OPENAI_ORG=

# Slack（不需要）
#SLACK_BOT_TOKEN=
#SLACK_CHANNEL=

AI_CUSTOM_PROMPT="Please provide your review comments in Chinese"

LOG_LEVEL=debug #info/debug
```

### 4. Docker 部署

```bash
docker-compose build --no-cache
docker-compose up -d
#查看日志
docker-compose logs -f
```

### 5. 配置 GitLab Webhook

在 GitLab 项目中添加 Webhook：
- URL: `http://your-server:3000`
- Secret Token: 与 `.env` 中的 `GITLAB_SECRET_TOKEN` 一致（自定义即可）
- Trigger: `Merge request events、Push Events`

## 📸 效果展示

![image-20260116111839393](./result.png)

## 🔧 支持的语言

- Java, Kotlin
- JavaScript, TypeScript
- Python, Go, Rust
- PHP, Ruby, Swift
- 更多...

##  ❗ 补充说明：Slack 功能

原项目包含对 Slack 集成功能的支持，用于在代码审查完成后，通过 Slack 发送通知提醒开发者。然而当前本项目中的 Slack 功能未配置，默认会在未授权的情况下尝试发送提醒，导致日志中出现与 Slack 相关的报错日志，例如：

```
[ERROR] [000] Error sending message to Slack: Error: An API error occurred: not_authed
[ERROR] [000] Error getting timestamp for message 51: Error: An API error occurred: not_authed
[ERROR] [000] Error getting timestamp for message 51: Error: An API error occurred: not_authed
[ERROR] [000] Error sending message to Slack: Error: An API error occurred: not_authed
[ERROR] [000] Error sending reaction to Slack: Error: An API error occurred: not_authed
```

```
如果需要集成企业微信或钉钉通知，可以基于现有开发的 Slack 通信代码进行改造。
```

## 🙏 致谢

本项目基于 [rikvermeulen/co-op-gitlab](https://github.com/rikvermeulen/co-op-gitlab) 进行二次开发和改进，感谢原作者 [Rik Vermeulen](https://github.com/rikvermeulen) 的开源贡献。

主要改进：

- 支持 DeepSeek API（兼容 OpenAI 接口的国产大模型）
- 优化 inline comment 功能，精确定位到具体代码行
- 添加中文支持
- 修复 GitLab API 兼容性问题（GitLab 15.4.3）
- 升级 Node.js 18+

## 📄 License

[MIT License](LICENSE)


基于 MIT 许可证开源，原项目版权归 [Rik Vermeulen](https://github.com/rikvermeulen) 所有。

