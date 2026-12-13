---
title: "5.9b HTTP API 参考：端点、认证、SSE 事件流与 RPC | OpenCode 教程"
subtitle: "OpenCode v2.5.1 服务端 HTTP API、SSE 事件流与 opencode api 直调"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.9b"
duration: "30 分钟"
level: "进阶"
description: "学习 OpenCode v2.5.1 服务端 /api/* HTTP API、/openapi.json 文档入口、Basic Auth 认证、location[directory] 与 x-opencode-directory 目录传递、会话与权限端点、SSE 事件流、插件 RPC 及 opencode api CLI 直调。"
tags:
  - "API"
  - "HTTP"
  - "SSE"
  - "RPC"
prerequisite:
  - "5.9a 远程模式基础"
---

# 5.9b HTTP API 参考

> 💡 **一句话总结**：OpenCode `v2.5.1` 服务端通过 Effect `HttpApi` 统一暴露 `/api/*` HTTP 契约，OpenAPI 3.1 规范位于 `/openapi.json`，配合 Basic Auth、工作目录参数、`GET /api/event` SSE 事件流与 `opencode api` CLI 即可完成各类系统集成。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/remote-api-notes.mini.webp"
     alt="5.9b HTTP API 参考学霸笔记"
     data-zoom-src="/images/5-advanced/remote-api-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 读懂 OpenCode `v2.5.1` 的 `/api/*` 路由体系、响应结构与 `/openapi.json` 规范入口
- 正确传递认证凭据（Basic Auth / `auth_token`）与工作目录（`location[directory]` / `x-opencode-directory`）
- 调用会话、消息、权限、Agent/Model/Skill/MCP/Config、文件、VCS、插件 RPC 等核心接口
- 订阅 `GET /api/event` 全局 SSE 事件流，并了解背压与会话级持久化日志的区别
- 用 `opencode api` 免手拼鉴权头直接测试任意端点，并合理衔接 `@opencode/client` 与 CLI 自动化

---

## API 概览与 OpenAPI 文档入口

OpenCode `v2.5.1` 已经移除了早期 `v1` 的根路径接口（如 `/global/health`、`/session`、`/file`、`/event`、`/tui/*`、`/doc`），所有对外接口统一由 `packages/protocol` 定义并挂载在 `/api/*` 下（仅一次性配对兑换路径 `/auth/connect/:code` 与规范文件 `/openapi.json` 位于顶层）。

### OpenAPI 规范入口：`/openapi.json`

服务器在启动时自动导出完整的 OpenAPI 3.1 JSON 规范：

```text
GET http://<hostname>:<port>/openapi.json
```

旧版的 `/doc` 页面已经移除；在 `v2.5.1` 访问 `/doc` 会落入内置 Web 界面的前端路由，而不是 Swagger 页面。你可以直接拉取 `/openapi.json` 导入 Postman / Scalar / Swagger Editor，或用它生成任意语言的强类型客户端：

```bash
# 用 opencode api 拉取完整 OpenAPI 文档（自动带本机服务鉴权）
opencode api get /openapi.json > openapi.json

# 或用 curl（带 Basic Auth）
curl -u "opencode:${OPENCODE_PASSWORD}" http://127.0.0.1:4096/openapi.json > openapi.json
```

### 响应格式与错误约定

调用 `/api/*` 时，响应结构遵循以下固定约定：

- **资源类接口**：大多数会话、消息、权限接口返回 `{ "data": ... }`；带分页的列表接口额外包含 `cursor: { previous?, next? }`。
- **Location 作用域接口**：像 `/api/agent`、`/api/model`、`/api/skill`、`/api/mcp`、`/api/fs/list` 等需要解析工作目录的接口，统一返回 `{ "location": { "directory": "..." }, "data": ... }`。
- **无内容成功响应**：删除、更新、提交审批回复等操作返回 `204 No Content`。
- **结构化错误**：业务错误统一返回带 `_tag` 与 `message` 的 JSON，例如：
  - `400`：`InvalidRequestError` / `RpcError`
  - `401`：`UnauthorizedError`（非浏览器客户端还会收到 `WWW-Authenticate: Basic realm="Secure Area"`）
  - `404`：`SessionNotFoundError` / `LocationNotFoundError` / `PermissionNotFoundError` / `AgentNotFoundError`
  - `409`：`ConflictError` / `SessionBusyError`
  - `503`：`ServiceUnavailableError`（服务启动中还会带 `Retry-After: 1`）

---

## 认证与工作目录传递

### 1. 认证方式

`v2.5.1` 服务器始终开启鉴权（用户名固定为 `opencode`，密码来自 `OPENCODE_PASSWORD`、`OPENCODE_SERVER_PASSWORD`、启动打印的随机密码或 `opencode service get password`）。HTTP 请求支持三种认证方式：

| 方式 | 写法 | 适用场景 |
| --- | --- | --- |
| HTTP Basic Auth（推荐） | `Authorization: Basic <base64(opencode:<password>)>` | `curl`、后端服务、自定义客户端（密码位也接受 `/auth/connect/:code` 颁发的 session token） |
| URL 查询参数 `auth_token` | `?auth_token=<base64(opencode:<password>)>` | 无法自定义 Header 的媒体或链接场景（服务端日志与追踪会自动脱敏该参数） |
| 同源 Session Cookie | `opencode_session_<port>`（或无端口时的 `opencode_session`） | 浏览器通过 `/auth/connect/:code` 配对后自动写入，仅限同源请求 |

```bash
# 使用 curl -u 发送 Basic Auth（先检查服务信息）
curl -s -u "opencode:${OPENCODE_PASSWORD}" http://127.0.0.1:4096/api/info | jq .
```

预期响应示例：

```json
{
  "version": "2.5.1",
  "pid": 12345,
  "hostname": "dev-box",
  "urls": ["http://127.0.0.1:4096"],
  "paths": { "tmp": "/tmp" },
  "capabilities": { "persistentPty": true }
}
```

### 2. 工作目录传递（Location）

OpenCode 服务器是一个多项目进程，同一个服务实例可以同时服务多个代码仓库。所有受 `LocationMiddleware` 保护的路由（如 Agent、Model、Provider、Skill、MCP、Config、Command、FileSystem、VCS、RPC、Shell、PTY、Form、Permission 列表），都会按以下**从高到低的优先级**解析本次请求的工作目录：

1. **Query 参数 `location[directory]`**：例如 `?location[directory]=%2Fhome%2Fuser%2Fmy-app`
2. **HTTP Header `x-opencode-directory`**：例如 `-H "x-opencode-directory: /home/user/my-app"`（服务端会自动执行 `decodeURIComponent`）
3. **默认回退**：两者都不传时，回退到服务器进程的当前工作目录 `process.cwd()`

```bash
# 方式 A：通过 Header 传递目录（脚本里最简洁）
curl -s -u "opencode:${OPENCODE_PASSWORD}" \
  -H "x-opencode-directory: /path/to/my-project" \
  http://127.0.0.1:4096/api/agent

# 方式 B：通过 query 参数 location[directory] 传递（需要 URL 编码）
curl -s -u "opencode:${OPENCODE_PASSWORD}" \
  --get --data-urlencode "location[directory]=/path/to/my-project" \
  http://127.0.0.1:4096/api/agent
```

::: tip 💡 会话接口不需要重复传 `x-opencode-directory`
- 创建会话 `POST /api/session` 时，在 JSON 请求体中传 `location: { directory: "/path/to/my-project" }` 指定目录；
- 查询会话列表 `GET /api/session` 时，按目录过滤用 `?directory=/path/to/my-project`；
- 对已存在的会话调用 `prompt`、`command`、`shell`、`permission/:requestID/reply` 等接口时，服务端通过 `SessionLocationMiddleware` 直接按 `sessionID` 找到会话绑定的目录，无需再传目录头。
:::

---

## 核心接口分组总览

<AdInArticle />

`packages/protocol/src/api.ts` 将服务端全部路由按业务域拆分为独立分组。日常集成最常用的分组如下：

| 分组 | 路径前缀 | 典型用途 |
| --- | --- | --- |
| 服务器与位置 | `/api/info`、`/api/pair`、`/auth/connect/:code`、`/api/location` | 健康检查、配对登录、目录解析与热重载配置 |
| 会话与消息 | `/api/session/*` | 会话创建/分页/分叉/移动/删除、发消息、读消息、差异与回滚 |
| 权限与表单 | `/api/permission/*`、`/api/form`、`/api/session/:sessionID/form/*` | 审批待处理权限、维护白名单、响应交互表单 |
| 能力目录与配置 | `/api/agent`、`/api/model`、`/api/provider`、`/api/skill`、`/api/mcp`、`/api/config`、`/api/command`、`/api/plugin` | 发现可用 Agent、模型、Skill、MCP 服务器、配置来源与插件 |
| 认证与凭据 | `/api/integration/*`、`/api/credential/*` | 发起 Key / OAuth / Command 集成登录与凭据管理 |
| 工作区与终端 | `/api/fs/*`、`/api/vcs/*`、`/api/worktree/*`、`/api/shell/*`、`/api/pty/*`、`/api/project/*` | 读写搜文件、Git 状态与差异、Worktree、Shell 与 PTY WebSocket |
| 事件流与 RPC | `/api/event`、`/api/rpc/:rpcID/:method` | 全局 SSE 实时事件流、调用插件自定义 RPC 方法 |
| 实验性扩展 | `/api/experimental/*`、`/api/debug/*` | `experimental.session.wait`、会话导入导出、无状态生成（文本/图/视频/决策）、Automation、Artifact、Job、Machine、Feature Flag 等 |

---

## 1. 服务器与位置 API

| 方法 | 路径 | Operation ID | 说明 |
| --- | --- | --- | --- |
| `GET` | `/api/info` | `server.info` | 获取版本、`pid`、`hostname`、`urls`、`paths.tmp` 与 `capabilities`；启动中返回 `503` + `Retry-After: 1` |
| `POST` | `/api/pair` | `server.pair` | 生成 5 分钟有效的一次性配对码 `{ code, expires_in }` |
| `GET` | `/auth/connect/:code` | `server.connect` | 兑换配对码。带 `Accept: text/html` 的浏览器拿到 Cookie 并重定向 `/`；API 客户端拿到 `{ token }` 可直接作 Basic Auth 密码 |
| `GET` | `/api/location` | `location.get` | 解析请求的目录及所属项目信息（`directory`、`project`） |
| `POST` | `/api/location/reload` | `location.reload` | 重建所有已加载位置并重新读取配置（`204`） |

---

## 2. 会话与消息 API（最核心）

### 会话生命周期与控制

| 方法 | 路径 | Operation ID | 关键参数 / 返回 |
| --- | --- | --- | --- |
| `GET` | `/api/session` | `session.list` | query：`limit`（默认 50）、`order`（`asc\|desc`）、`search`、`parentID`、`archived`、`directory`、`subpath`、`cursor`；返回 `{ data, cursor }` |
| `POST` | `/api/session` | `session.create` | body：`{ id?, parentID?, title?, agent?, model?, location?: { directory }, metadata?, permissions? }`；传入 `id` 支持幂等重试 |
| `GET` | `/api/session/active` | `session.active` | 返回当前进程正在运行中的会话映射 `{ data: Record<sessionID, { type: "running" }> }` |
| `GET` | `/api/session/:sessionID` | `session.get` | 获取会话详情（含费用、Token、状态时间线、`outcome`、`revert` 等） |
| `PATCH` | `/api/session/:sessionID` | `session.update` | body：`{ title?, metadata?, permissions?, archived? }`；返回 `204` |
| `DELETE` | `/api/session/:sessionID` | `session.remove` | 删除会话及其所有子会话；返回 `204` |
| `POST` | `/api/session/:sessionID/fork` | `session.fork` | body：`{ before?: messageID }`；省略 `before` 复制完整历史，创建子会话 |
| `POST` | `/api/session/:sessionID/move` | `session.move` | body：`{ directory, delivery?: "steer" \| "queue" }`；切换会话工作目录（`204`） |
| `POST` | `/api/session/:sessionID/agent` | `session.switchAgent` | body：`{ agent }`；切换后续步骤使用的 Agent（`204`） |
| `POST` | `/api/session/:sessionID/model` | `session.switchModel` | body：`{ model: { providerID, id, variant? } }`；切换后续步骤使用的模型（`204`） |
| `POST` | `/api/session/:sessionID/compact` | `session.compact` | body：`{ id?, delivery? }`；排队执行上下文压缩，默认 `steer` 优先执行 |
| `POST` | `/api/session/:sessionID/interrupt` | `session.interrupt` | query：`resume=true\|false`；中断当前正在运行的 Agent，返回 `{ interrupted: boolean }` |
| `GET` | `/api/session/:sessionID/diff` | `session.diff` | query：`from?`、`to?`、`context?`；按轮次返回结构化文件变更差异 |

### 发送提示词、命令、Shell 与读取消息

| 方法 | 路径 | Operation ID | 关键参数 / 说明 |
| --- | --- | --- | --- |
| `POST` | `/api/session/:sessionID/prompt` | `session.prompt` | body：`{ text, files?, agents?, skills?, id?, metadata?, delivery?: "steer" \| "queue", resume? }`；**入队后立即返回** `{ data: Session.Inbox.User }` |
| `POST` | `/api/session/:sessionID/command` | `session.command` | body：`{ name, text, files?, agents?, skills?, delivery? }`；触发已注册斜杠命令（`204`） |
| `POST` | `/api/session/:sessionID/shell` | `session.shell` | body：`{ command, id? }`；在会话目录执行单条 shell 命令（`204`） |
| `POST` | `/api/session/:sessionID/synthetic` | `session.synthetic` | body：`{ text, description?, id?, metadata?, delivery?, resume? }`；注入模型可见的合成通知消息 |
| `GET` | `/api/session/:sessionID/message` | `session.message.list` | query：`limit`（`1`–`200`）、`order`（`asc\|desc`）、`cursor`、`type`；游标分页读取已投递消息 |
| `GET` | `/api/session/:sessionID/message/:messageID` | `session.message.get` | 按消息 ID 读取单条消息 |
| `GET` | `/api/session/:sessionID/context` | `session.context` | 读取最近一次压缩之后的当前活跃上下文消息 |
| `GET` / `PATCH` / `DELETE` | `/api/session/:sessionID/inbox[/:inboxID]` | `session.inbox.*` | 查看尚未投递到模型的收件箱消息、切换 `steer`/`queue` 或取消待发消息 |

::: warning ⚠️ `POST /api/session/:sessionID/prompt` 是异步入队接口
和早期 `v1` 的同步 `/session/:id/message` 不同，`v2.5.1` 的 `POST /api/session/:sessionID/prompt` 把消息写入收件箱并拉起 Agent 后就会**立刻返回**，不会等到 AI 生成结束。想拿最终回复，需要配合下面两种方式之一：
1. 调用实验性等待接口 `POST /api/experimental/session/:sessionID/wait` 阻塞到会话空闲，再查 `GET /api/session/:sessionID/message`；
2. 订阅 `GET /api/event` SSE 流，实时接收 `session.text.delta` 与 `session.execution.succeeded` / `failed` / `interrupted` 事件。
:::

### 回滚（Revert）与实验性会话扩展

`v2.5.1` 将旧版 `/revert` 与 `/unrevert` 升级为更可控的三段式状态机（暂存 → 清除或提交），并把等待、导出、导入、统计与持久化日志归入 `/api/experimental/session/*`：

| 方法 | 路径 | Operation ID | 说明 |
| --- | --- | --- | --- |
| `POST` | `/api/session/:sessionID/revert/stage` | `session.revert.stage` | body：`{ messageID, files?: boolean }`；暂存回滚边界并可选回滚文件（会话运行中返回 `409`） |
| `DELETE` | `/api/session/:sessionID/revert` | `session.revert.clear` | 清除已暂存的回滚并恢复原状（`204`） |
| `POST` | `/api/session/:sessionID/revert/commit` | `session.revert.commit` | 正式提交已暂存的回滚（`204`） |
| `POST` | `/api/experimental/session/:sessionID/wait` | `experimental.session.wait` | 阻塞等待当前会话执行结束，空闲时立刻返回 `204` |
| `GET` | `/api/experimental/session/:sessionID/export` | `experimental.session.export` | query：`sanitize=true\|false`；导出完整会话 JSON |
| `POST` | `/api/experimental/session/import` | `experimental.session.import` | body：`{ info, messages, location? }`；导入会话记录（兼容早期版本导出格式） |
| `GET` | `/api/experimental/session/stats` | `experimental.session.stats` | query：`from?`、`to?`、`project?`、`timezone?`、`tools?`；聚合用量与工具可靠性统计 |
| `GET` | `/api/experimental/session/:sessionID/log` | `experimental.session.log` | query：`after?`（序号）、`follow=true\|false`；读取并可继续跟踪该会话的持久化事件 SSE |

### 完整 `curl` 实战：创建会话 → 发消息 → 等待完成 → 取回复

```bash
BASE="http://127.0.0.1:4096"
AUTH="opencode:${OPENCODE_PASSWORD}"

# 1. 创建会话
SESSION_ID=$(curl -sS -u "$AUTH" -X POST "$BASE/api/session" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "API 快速巡检",
    "agent": "plan",
    "location": { "directory": "/path/to/my-project" }
  }' | jq -r '.data.id')

echo "已创建会话: $SESSION_ID"

# 2. 发送提示词（入队后立即返回）
curl -sS -u "$AUTH" -X POST "$BASE/api/session/$SESSION_ID/prompt" \
  -H "Content-Type: application/json" \
  -d '{ "text": "用 3 句话概括这个项目的目录结构。" }' | jq .

# 3. 阻塞等待会话执行完成（返回 204）
curl -sS -u "$AUTH" -X POST "$BASE/api/experimental/session/$SESSION_ID/wait"

# 4. 读取最新的助手消息（按 type=assistant 过滤、desc 倒序取 1 条）
curl -sS -u "$AUTH" \
  "$BASE/api/session/$SESSION_ID/message?type=assistant&order=desc&limit=1" | jq '.data[0]'
```

---

## 3. Agent、Model、Skill、MCP、Config 与 Command 查询

下面这组只读/管理接口全部走 `LocationMiddleware`，支持用 `location[directory]` query 或 `x-opencode-directory` Header 指定项目目录：

| 领域 | 方法与路径 | Operation ID | 说明 |
| --- | --- | --- | --- |
| Agent | `GET /api/agent`、`GET /api/agent/:agentID` | `agent.list`、`agent.get` | 列出或查看单个已注册 Agent |
| Model | `GET /api/model`、`GET /api/model/default` | `model.list`、`model.default` | 列出可用模型（query 可传 `types`，默认 `chat`）或查默认模型 |
| Provider | `GET /api/provider`、`GET /api/provider/:providerID` | `provider.list`、`provider.get` | 查看活跃 AI 提供商列表与端点状态 |
| Skill | `GET /api/skill` | `skill.list` | 列出当前目录已注册的 Skill（实验性读文件：`GET /api/experimental/skill/:skillID/file/*`） |
| MCP | `GET /api/mcp`、`GET /api/mcp/resource` | `mcp.list`、`mcp.resource.catalog` | 查看 MCP 服务器状态及已暴露的资源目录 |
| MCP 运行时 | `PUT`/`DELETE /api/experimental/mcp/:server`、`POST .../connect`、`POST .../disconnect` | `experimental.mcp.*` | 运行时动态增删或启停 MCP 服务器 |
| Config | `GET /api/config`、`GET /api/config/shell`、`PATCH /api/experimental/config` | `config.get`、`config.shells`、`experimental.config.update` | 按优先级列出配置来源、可用 Shell，或局部更新支持的全局配置字段 |
| Command | `GET /api/command` | `command.list` | 列出当前目录所有已注册的斜杠命令 |
| Plugin | `GET /api/plugin`、`POST /api/plugin/check`、`POST /api/plugin/update` | `plugin.list`、`plugin.check`、`plugin.update` | 查看已启用插件，检查与更新包插件 |
| Integration / Credential | `GET /api/integration`、`POST /api/integration/:integrationID/connect/{key,oauth,external,command}`、`/api/credential` | `integration.*`、`credential.*` | 发现集成登录方式并管理已存储凭据 |

---

## 4. 权限审批与表单 API

当 Agent 触发需要人工确认的敏感操作（如写文件、执行命令）或向用户发起结构化表单提问时，客户端通过以下接口完成交互闭环：

| 方法 | 路径 | Operation ID | 说明 |
| --- | --- | --- | --- |
| `GET` | `/api/permission/request` | `permission.request.list` | 按工作目录列出所有待审批的权限请求 |
| `GET` | `/api/session/:sessionID/permission` | `session.permission.list` | 列出指定会话的待审批权限请求 |
| `GET` | `/api/session/:sessionID/permission/:requestID` | `session.permission.get` | 查看单条权限请求详情 |
| `POST` | `/api/session/:sessionID/permission/:requestID/reply` | `session.permission.reply` | 响应权限请求；body：`{ decision: "once" \| "always" \| "reject", message? }`，返回 `204` |
| `GET` / `PATCH` / `DELETE` | `/api/permission/saved[/:id]` | `permission.saved.*` | 查询、修改或删除已持久保存的白名单规则 |
| `GET` | `/api/form` | `form.list` | 按目录列出待填写的表单 |
| `GET` / `POST` | `/api/session/:sessionID/form` | `session.form.list` / `.create` | 列出或创建会话表单（替代早期 `/question`） |
| `POST` | `/api/session/:sessionID/form/:formID/reply` | `session.form.reply` | 提交表单答案（`204`） |
| `DELETE` | `/api/session/:sessionID/form/:formID` | `session.form.cancel` | 取消待处理表单，可选 query `?message=...` 说明原因（`204`） |

**示例：批准一条待处理权限请求**（注意字段名是 `decision`，不是旧版 `response` 或 `reply`）：

```bash
curl -sS -u "opencode:${OPENCODE_PASSWORD}" \
  -X POST "http://127.0.0.1:4096/api/session/${SESSION_ID}/permission/${REQUEST_ID}/reply" \
  -H "Content-Type: application/json" \
  -d '{ "decision": "once" }'
```

---

## 5. 文件、VCS、Worktree、Shell 与 PTY API

| 领域 | 核心端点 | 说明 |
| --- | --- | --- |
| 文件系统 | `GET /api/fs/list`、`GET /api/fs/find`、`GET /api/fs/read/*` | 列目录、模糊搜索文件、流式读取文件（支持 `ETag`、`Last-Modified` 与单段 `Range`）；实验性写/监听在 `/api/experimental/fs/{write,watch}` |
| 版本控制（VCS） | `GET /api/vcs`、`/api/vcs/status`、`/api/vcs/branch`、`/api/vcs/diff`、`/api/vcs/base`、`POST /api/vcs/init` | 查询分支、未提交状态、差异（`mode=working\|branch\|committed`）与初始化仓库 |
| Worktree | `GET` / `POST` / `DELETE /api/worktree`、`POST /api/worktree/refresh` | 管理项目级 Git Worktree（见 [5.25 Git Worktree](/5-advanced/25-git-worktree)） |
| Shell | `GET` / `POST /api/shell`、`GET /api/shell/:id/output`、`DELETE /api/shell/:id` | 在指定目录运行非交互命令并按字节游标分页读取合并输出 |
| PTY 终端 | `GET` / `POST /api/pty`、`POST /api/pty/:ptyID/connect-token`、`GET /api/pty/:ptyID/connect` | 创建伪终端；浏览器连 WebSocket 前先带 `x-opencode-ticket: 1` 请求 `connect-token` 换一次性 `?ticket=...` |
| Project / WebSearch | `GET /api/project`、`PATCH /api/project/:projectID`、`GET /api/websearch/provider`、`POST /api/websearch` | 项目清单维护与网页搜索调用 |

---

## 6. SSE 实时事件流与插件 RPC

### 全局事件流：`GET /api/event`

`GET /api/event`（Operation ID：`event.subscribe`）跨所有工作目录推送原生总线事件与插件 RPC 事件。

- **按事件类型过滤**：可通过重复的 `types` 查询参数只订阅关心的事件（例如 `?types=permission.asked&types=session.execution.succeeded`）；省略时接收全部事件。
- **首帧与格式**：连接建立后会立刻收到一条 `server.connected`（附带本次流的随机 `data.stream` ID）。每条消息按标准 `data: <JSON>\n\n` 帧输出，具体事件名位于 JSON 对象的 `type` 字段中（不额外发 `event:` 行）。
- **保活心跳与缓冲头**：服务端每 15 秒发送 `: heartbeat\n\n` 注释行，并默认返回 `Cache-Control: no-cache, no-transform` 与 `X-Accel-Buffering: no`。
- **易失契约（重要）**：每个订阅者内存队列容量上限为 `4096` 条，消费过慢会导致溢出断流，且断线期间的事件**不会**补发。如果需要对单个会话做可回放的持久化事件读取，请使用 `GET /api/experimental/session/:sessionID/log?after=<seq>&follow=true`。

```bash
# 只订阅权限请求和会话执行完成事件
curl -N -u "opencode:${OPENCODE_PASSWORD}" \
  "http://127.0.0.1:4096/api/event?types=permission.asked&types=session.execution.succeeded"
```

你会看到类似输出：

```text
data: {"id":"evt_01...","type":"server.connected","data":{"stream":"550e8400-..."}}

: heartbeat

data: {"id":"evt_01...","type":"permission.asked","data":{"id":"per_01...","sessionID":"ses_01...","action":"bash","resources":["npm test"]}}
```

常见高频事件类型速查：

| `type` | 触发时机 |
| --- | --- |
| `server.connected` | SSE 连接建立后的第一条事件，携带本次 `stream` ID |
| `session.created` / `session.deleted` / `session.forked` | 会话创建、删除或分叉 |
| `session.execution.started` / `succeeded` / `failed` / `interrupted` | 会话开始执行或达到终态 |
| `session.text.delta` / `session.reasoning.delta` | 文本或推理过程增量流 |
| `session.tool.called` / `session.tool.success` / `session.tool.failed` | 工具调用开始、成功或失败 |
| `permission.asked` / `permission.replied` | 产生新权限请求或已完成审批 |
| `rpc.<事件名>` | 插件通过 RPC 发布的自定义事件 |

### 插件 RPC：`POST /api/rpc/:rpcID/:method`

如果服务器加载了注册自定义 RPC 的插件，外部客户端可以通过统一入口直接调插件暴露的方法：

```bash
curl -sS -u "opencode:${OPENCODE_PASSWORD}" \
  -X POST "http://127.0.0.1:4096/api/rpc/my-plugin/ping" \
  -H "Content-Type: application/json" \
  -H "x-opencode-directory: /path/to/my-project" \
  -d '{ "input": { "echo": "hello" } }'

# 成功返回：
# {"output": ...}
```

插件业务错误会返回 HTTP `400`（`_tag: "RpcError"`），插件内部异常或输出校验失败返回 HTTP `500`（`_tag: "RpcInternalError"`）。

### 其他实验性端点速览

`/api/experimental/*` 与 `/api/debug/*` 下还包含若干高阶实验接口（不承诺跨 minor 兼容性）：

- **无状态生成**：`POST /api/experimental/generate/text`、`POST /api/experimental/generate/image`、`POST /api/experimental/generate/video`（及 `GET .../video/:id`）、`POST /api/experimental/generate/decisions`（详细调用示例见 [5.10c SDK V2](/5-advanced/10c-sdk-v2)）
- **自动化与后台作业**：`/api/experimental/automation/*`、`/api/experimental/job/*`
- **交互式 Artifacts 与持久化终端**：`/api/experimental/artifacts/*`、`/api/experimental/persistent-pty/*`
- **特性开关、用量与调试**：`GET /api/experimental/flag`、`GET /api/experimental/usage/limits`、`POST /api/debug/heap-dump`、`GET`/`DELETE /api/debug/location`

---

## 7. 用 `opencode api` 在命令行直接调 API

日常调试或写轻量 Shell 脚本时，其实**不用每次都手拼 `curl -u` 和服务器地址**。`v2.5.1` 内置了 `opencode api` 子命令，会自动发现本机后台服务（或配合 `--server <url>` 连远端服务）并自动附带鉴权头。

### 两种调用语法

```bash
# 写法 1：HTTP 方法 + 路径（类 curl，最直观）
opencode api get /api/info
opencode api get /api/experimental/flag
opencode api post /api/session -d '{"title":"快速测试"}'
opencode api patch /api/session/ses_01... -d '{"title":"改个标题"}'

# 写法 2：OpenAPI Operation ID + --param（自动查 /openapi.json 拼接路径与 query）
opencode api server.info
opencode api session.get --param sessionID=ses_01...
opencode api agent.list --param 'location[directory]=/path/to/my-project'
```

### 全部参数与行为细节

| 选项 | 短写 | 说明 |
| --- | --- | --- |
| `<operation \| method path>` | — | 传单个 OpenAPI `operationId`，或传 `get /api/...` 这类「方法 + 路径」 |
| `--data <body>` | `-d` | 请求体；如果未显式通过 `-H` 指定 `Content-Type`，默认自动加上 `application/json` |
| `--header <name:value>` | `-H` | 追加自定义请求头（最多 100 个），例如 `-H "x-opencode-directory:/path/to/app"` |
| `--param <key=value>` | — | 仅搭配 `operationId` 使用：先填充路径占位符（缺路径参数会报错），其余自动转为 query 参数 |
| `--server <url>` / `--standalone` | — | 连接指定远程服务器，或起一次私有服务器 |

实用小技巧：

- **直接调试 SSE 流**：`opencode api` 会逐块把响应刷到 stdout，且下游管道关闭时立刻取消读取，所以可以安全地这样看首帧：
  ```bash
  opencode api get /api/event | head -1
  ```
- **脚本错误处理**：响应状态码非 2xx 时，CLI 会先打印响应体，再向 stderr 输出 `HTTP <status> <statusText>`，并以退出码 `1` 退出，方便在 CI 脚本里配合 `set -e` 使用。

---

## 怎么选：HTTP API vs SDK V2 vs CLI 自动化

拿到服务端接口后，不一定非要手写裸 `fetch` 或 `curl`。按你的集成形态直接挑最省力的入口：

| 你的场景 | 推荐入口 | 详见 |
| --- | --- | --- |
| 一次性脚本、Git Hook、CI/CD 流水线 | `opencode run --format json` / `opencode api` | [5.24 CLI 自动化](/5-advanced/24-cli-automation) |
| TypeScript / JavaScript 应用连远程服务 | `@opencode/client`（基于本文 `/api/*` 自动生成，零 Effect 依赖） | [5.10c SDK V2](/5-advanced/10c-sdk-v2) |
| Node / Bun / Cloudflare DO 进程内零端口嵌入 | `@opencode/sdk`（进程内直跑完整路由图） | [5.10c SDK V2](/5-advanced/10c-sdk-v2) |
| Python / Go / Rust / 第三方网关直接集成 | 本文 `/api/*` + `GET /openapi.json` 生成客户端 | 本课 + `/openapi.json` |

---

## 检查点 ✅

- [ ] 能通过 `opencode api get /openapi.json` 或带 Basic Auth 的 `curl` 拉取 OpenAPI 规范
- [ ] 分得清 `location[directory]` query、`x-opencode-directory` Header 与 `POST /api/session` 里 `location.directory` 的适用场景
- [ ] 能用 `curl` 跑通「创建会话 → `prompt` 入队 → `experimental/session/:sessionID/wait` → 读取 `message`」完整链路
- [ ] 知道权限审批使用 `POST /api/session/:sessionID/permission/:requestID/reply` 且字段是 `decision`
- [ ] 能用 `opencode api get /api/event | head -1` 验证 SSE 事件流连通性

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 访问 `/doc` 返回一段 HTML 而不是 Swagger 文档 | `v2.5.1` 已移除 `/doc`，非 `/api/*` 路径会回退到 Web 界面 | 改用 `GET /openapi.json` 获取 OpenAPI 3.1 规范 |
| 调用 `/session`、`/event`、`/global/health` 返回 404 或 Web 页面 | 这些是已移除的 `v1` 路径 | 改为 `/api/session`、`/api/event`、`/api/info` |
| `POST /api/session/:sessionID/prompt` 立刻返回了，却还没看到 AI 回复 | `prompt` 是异步入队接口，不会阻塞等生成结束 | 调用 `POST /api/experimental/session/:sessionID/wait` 或订阅 `GET /api/event` 后再查 `GET /api/session/:sessionID/message` |
| 权限审批接口报 `400` 校验错误 | 套用了旧版字段名 `response` / `reply` 或旧路径 | 使用 `POST /api/session/:sessionID/permission/:requestID/reply`，请求体传 `{ "decision": "once" \| "always" \| "reject" }` |
| 调 `/api/agent` 或 `/api/fs/list` 返回了错误目录的数据 | 未指定目录，服务端回退到了自身 `process.cwd()` | 传 `x-opencode-directory` Header 或 `location[directory]` query 参数 |
| SSE 流运行一段时间突然断开 | 消费太慢触发 `4096` 条队列溢出，或反向代理超时/开启缓冲 | 客户端快速异步消费并做好断线重连；反代关闭缓冲并调大超时；单会话回放改用 `/api/experimental/session/:sessionID/log` |
| `opencode api session.get` 报 `Missing path parameter: sessionID` | 使用 `operationId` 时缺少路径占位符参数 | 补上 `--param sessionID=ses_...` |

---

## 本课小结

你学会了：

1. **统一契约与规范**：`v2.5.1` 全部 HTTP 接口统一在 `/api/*`，OpenAPI 3.1 文档位于 `GET /openapi.json`
2. **认证与目录**：Basic Auth 用户名固定 `opencode`（也支持 `auth_token` 与配对 Cookie）；Location 路由优先读取 `location[directory]`，其次 `x-opencode-directory`
3. **核心端点闭环**：掌握会话（异步 `prompt` + `wait` + `message` 分页 + 三段式 `revert`）、权限（`decision`）、表单、能力目录（Agent/Model/Skill/MCP/Config）与插件 RPC
4. **事件流与调试**：订阅 `GET /api/event` 接收实时 SSE（15 秒心跳、4096 队列上限），日常直接用 `opencode api` 省去拼鉴权头

---

## 相关资源

- [5.9a 远程模式基础](/5-advanced/09a-remote-basics) - 服务器启动、后台服务、远程配对与安全组网
- [5.10c SDK V2](/5-advanced/10c-sdk-v2) - `@opencode/client`、`@opencode/sdk` 与 `@opencode/ai` 完整指南
- [5.24 CLI 自动化](/5-advanced/24-cli-automation) - `opencode run`、`opencode api` 与 CI/CD 集成
- [CLI 命令参考](/appendix/cli) - 完整命令行选项与环境变量

---

## 下一课预告

> 下一课建议直接进入 **[5.10c SDK V2：OpenCode v2 编程生态全解](/5-advanced/10c-sdk-v2)**（如需维护旧版 v1 项目，也可参考 [5.10a SDK 基础](/5-advanced/10a-sdk-basics)）。
>
> 你会学到：
> - `@opencode/sdk` 进程内嵌入、`@opencode/client` 远程调用与 `@opencode/ai` 模型直调的分工
> - 强类型会话、权限与 SSE 订阅实战
> - 实验性图像生成与决策生成 API 用法

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| OpenAPI 路径 `/openapi.json` 与路由组装 | [`packages/server/src/routes.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/routes.ts#L258-L284) | 258-284 |
| 全量 HTTP API 分组注册表 | [`packages/protocol/src/api.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/api.ts#L169-L212) | 169-212 |
| Basic Auth、`auth_token` 与 Session Cookie 鉴权中间件 | [`packages/server/src/middleware/authorization.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/middleware/authorization.ts#L20-L157) | 20-157 |
| URL 敏感参数日志脱敏（`auth_token`、`ticket`） | [`packages/server/src/request-tracing.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/request-tracing.ts#L11-L15) | 11-15 |
| 工作目录解析优先级（`location[directory]` > `x-opencode-directory` > `cwd`） | [`packages/server/src/location.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/location.ts#L57-L85) | 57-85 |
| 按 `sessionID` 自动解析会话目录的中间件 | [`packages/server/src/middleware/session-location.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/middleware/session-location.ts#L16-L30) | 16-30 |
| Server（`/api/info`、`/api/pair`、`/auth/connect/:code`）契约与处理 | [`packages/protocol/src/groups/server.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/server.ts#L43-L81) | 43-81 |
| Location（`/api/location`、`/api/location/reload`）契约 | [`packages/protocol/src/groups/location.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/location.ts#L6-L66) | 6-66 |
| 会话全量路由（列表、创建、Prompt、Command、Fork、Revert、Wait、Export/Import、Form） | [`packages/protocol/src/groups/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/session.ts#L140-L967) | 140-967 |
| 会话消息游标分页路由 | [`packages/protocol/src/groups/message.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/message.ts#L23-L124) | 23-124 |
| Prompt 输入 Schema（`text`、`files`、`agents`、`skills`） | [`packages/schema/src/prompt-input.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/prompt-input.ts#L9-L33) | 9-33 |
| 权限请求、审批回复（`decision`）与白名单路由 | [`packages/protocol/src/groups/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/permission.ts#L18-L164) | 18-164 |
| `Permission.Reply` 枚举（`once`/`always`/`reject`） | [`packages/schema/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/permission.ts#L42-L43) | 42-43 |
| Agent / Model / Provider / Skill / MCP / Config / Command 路由 | [`packages/protocol/src/groups/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/agent.ts#L8-L39) | 8-39（及同目录 `model.ts`、`provider.ts`、`skill.ts`、`mcp.ts`、`config.ts`、`command.ts`） |
| 文件系统（`/api/fs/*`）与 VCS / Worktree / PTY / Shell 路由 | [`packages/protocol/src/groups/fs.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/fs.ts#L35-L138) | 35-138（及同目录 `vcs.ts`、`worktree.ts`、`pty.ts`、`shell.ts`） |
| SSE 事件流（`/api/event`）契约、15 秒心跳与 4096 队列上限 | [`packages/protocol/src/groups/event.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/event.ts#L63-L83) | 63-83；[`handlers/event.ts:8-43`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/handlers/event.ts#L8-L43)；[`event-feed.ts:8-70`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/event-feed.ts#L8-L70) |
| 插件 RPC（`/api/rpc/:rpcID/:method`）契约与处理 | [`packages/protocol/src/groups/rpc.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/rpc.ts#L12-L30) | 12-30；[`handlers/rpc.ts:7-31`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/handlers/rpc.ts#L7-L31) |
| `opencode api` CLI 命令定义与请求解析/流式输出实现 | [`packages/cli/src/commands/handlers/api.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/api.ts#L18-L106) | 18-106；[`commands.ts:133-149`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L133-L149) |
| 标准 HTTP 错误类型定义 | [`packages/protocol/src/errors.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/errors.ts#L5-L120) | 5-120 |

**关键常量与函数**：
- `AUTH_TOKEN_QUERY = "auth_token"`：URL 查询参数认证字段名
- `requestRef()`：按 `location[directory]` > `x-opencode-directory` > `process.cwd()` 解析目录
- `EventFeed.SubscriberCapacity = 4_096`：单个 SSE 订阅者内存缓冲上限
- `EventFeed.frame()`：将事件编码为 `data: <JSON>\n\n` SSE 帧
- `resolveOperation()` / `rawRequest()`：`opencode api` 对 `operationId` 与 `method path` 两种写法的解析入口

</details>
