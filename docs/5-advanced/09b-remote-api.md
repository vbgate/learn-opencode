---
title: "5.9b HTTP API 参考：端点、认证、SSE 事件流与 RPC"
subtitle: "OpenCode v2.6.6 服务端 HTTP API、SSE 事件流与 opencode api 直调"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.9b"
duration: "30 分钟"
level: "进阶"
description: "学习 OpenCode v2 HTTP API、Basic Auth、无 Cookie 配对、工作目录、GUI 插件文件拉取、ETag、SSE、语音接口、插件 RPC 与 opencode api 命令。"
tags:
  - "API"
  - "HTTP"
  - "SSE"
  - "RPC"
prerequisite:
  - "5.9a 远程模式基础"
---

# 5.9b HTTP API 参考

> 💡 OpenCode 通过 `/api/*` 提供 HTTP 接口，通过 `/openapi.json` 发布 OpenAPI 3.1 规范。本课用 `curl` 和 `opencode api` 演示认证、指定工作目录、收发消息、订阅 SSE 事件，以及 `v2.6.6` 新增的 GUI 插件文件拉取。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/remote-api-notes.mini.webp"
     alt="5.9b HTTP API 参考学霸笔记"
     data-zoom-src="/images/5-advanced/remote-api-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 读懂 OpenCode `v2.6.6` 的 `/api/*` 路由体系、响应结构与 `/openapi.json` 规范入口
- 正确传递认证凭据（Basic Auth / `auth_token` / 配对 Token）与工作目录（`location[directory]` / `x-opencode-directory`）
- 用 `Accept: application/json` 把配对码兑换成 Token，接上 `v2.6` 的无 Cookie 配对流程
- 调用会话、消息、权限、Agent/Model/Skill/MCP/Config、文件、VCS、插件 RPC 等核心接口
- 订阅 `GET /api/event` 全局 SSE 事件流，并了解背压与会话级持久化日志的区别
- 用上 `v2.6` 的服务端更新：终端 WebSocket 保活、Blob 删除 `409`、语音合成与转写端点（`v2.6.4` 转写还能用带音频输入的对话模型）
- 用 `If-None-Match` 配合弱 `ETag`，让 8 个 JSON 目录接口在内容没变时返回 `304`，不再重传响应体
- 知道 `v2.6.4` 的连接层改进：HTTP keep-alive 60 秒、`/api/event` 在客户端显式要求时按帧 gzip
- 用 `opencode api` 免手拼鉴权头直接测试任意端点，并合理衔接 `@opencode/client` 与 CLI 自动化

---

## API 概览与 OpenAPI 文档入口

OpenCode `v2.6.4` 已经移除了早期 `v1` 的根路径接口（如 `/global/health`、`/session`、`/file`、`/event`、`/tui/*`、`/doc`），所有对外接口统一由 `packages/protocol` 定义并挂载在 `/api/*` 下（仅一次性配对兑换路径 `/auth/connect/:code` 与规范文件 `/openapi.json` 位于顶层）。

### OpenAPI 规范入口：`/openapi.json`

服务器在启动时自动导出完整的 OpenAPI 3.1 JSON 规范：

```text
GET http://<hostname>:<port>/openapi.json
```

旧版的 `/doc` 页面已经移除；在 `v2.6.4` 访问 `/doc` 会由内置 Web 界面接管（返回它的 `index.html`），而不是 Swagger 页面。你可以直接拉取 `/openapi.json` 导入 Postman / Scalar / Swagger Editor，或用它生成任意语言的强类型客户端：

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
  - `401`：`UnauthorizedError`（只有非浏览器客户端和页面导航会附带 `WWW-Authenticate: Basic realm="Secure Area"`；浏览器内发出的 `fetch` 不带这个挑战头，避免原生密码弹窗挡住 Web 界面自己的登录页）
  - `404`：`SessionNotFoundError` / `LocationNotFoundError` / `PermissionNotFoundError` / `AgentNotFoundError`
  - `409`：`ConflictError` / `SessionBusyError`（`v2.6` 起，删除仍被会话引用的 Blob 也返回 `409`）
  - `503`：`ServiceUnavailableError`（服务启动中还会带 `Retry-After: 1`）
- **目录接口的条件请求（`v2.6.4` 起）**：`/api/config`、`/api/config/shell`、`/api/model`、`/api/provider`、`/api/agent`、`/api/skill`、`/api/project`、`/api/location` 的 `GET` / `HEAD` JSON 响应会带弱 `ETag`；带着上次的 `ETag` 用 `If-None-Match` 重访，内容没变就返回 `304 Not Modified`（详见下文第 3 节）。

---

## 认证与工作目录传递

### 1. 认证方式

`v2.6.4` 服务器始终开启鉴权（用户名固定为 `opencode`，密码来自 `OPENCODE_PASSWORD`、`OPENCODE_SERVER_PASSWORD`、启动打印的随机密码或 `opencode service get password`）。HTTP 请求支持两种凭据：

| 方式 | 写法 | 适用场景 |
| --- | --- | --- |
| HTTP Basic Auth（推荐） | `Authorization: Basic <base64(opencode:<password>)>` | `curl`、后端服务、自定义客户端。密码位可以是服务器密码，也可以是 `/auth/connect/:code` 兑换出的配对 Token；用户名必须严格等于 `opencode` |
| URL 查询参数 `auth_token` | `?auth_token=<base64(opencode:<password>)>` | 无法自定义 Header 的媒体或链接场景（服务端日志与追踪会自动脱敏该参数） |

```bash
# 使用 curl -u 发送 Basic Auth（先检查服务信息）
curl -s -u "opencode:${OPENCODE_PASSWORD}" http://127.0.0.1:4096/api/info | jq .
```

预期响应示例：

```json
{
  "version": "2.6.4",
  "pid": 12345,
  "hostname": "dev-box",
  "urls": ["http://127.0.0.1:4096"],
  "paths": { "tmp": "/tmp" },
  "capabilities": { "persistentPty": true }
}
```

::: warning ⚠️ v2.6 破坏性变更：配对不再下发 Cookie
`v2.5.x` 里，浏览器可以靠 `/auth/connect/:code` 写入的 `opencode_session_<port>` Cookie 免鉴权访问。`v2.6.0` 起服务端停止签发和接受这个 Cookie，鉴权中间件只认 `Authorization: Basic` 和 `?auth_token=`。新流程分三步：

1. 带 `Accept: text/html` 的浏览器请求 `GET /auth/connect/:code`，得到 `302` 跳转到 `/#pair=<code>`，不设 Cookie，也不消耗配对码；
2. 客户端再请求同一地址，`Accept` 不含 `text/html` 即按 API 处理（官方写法是带 `Accept: application/json`），得到 `{ "token": "..." }`；
3. 把 Token 当密码放进 `Authorization: Basic base64(opencode:<token>)` 调用后续 API。用户名严格校验为 `opencode`，写错一律 `401`。

```bash
BASE="http://127.0.0.1:4096"

# 1. 用服务器密码申请一个 5 分钟有效的一次性配对码
CODE=$(curl -sS -u "opencode:${OPENCODE_PASSWORD}" -X POST "$BASE/api/pair" | jq -r '.code')

# 2. 兑换成 Token（带 Accept: application/json；含 text/html 会被 302 重定向）
TOKEN=$(curl -sS -H "Accept: application/json" "$BASE/auth/connect/$CODE" | jq -r '.token')

# 3. 之后用 Token 代替密码
curl -sS -u "opencode:${TOKEN}" "$BASE/api/info" | jq .
```

配对码只能兑换一次，过期或已用返回 `401`，错误信息为 `Pairing link expired or already used`。Token 的签名密钥来自服务器密码，改密码即全部失效。
:::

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
| 实验性扩展 | `/api/experimental/*`、`/api/debug/*` | `experimental.session.wait`、会话导入导出、无状态生成（文本/图/视频/语音/决策）、Automation、Artifact、Job、Blob、Machine、Feature Flag 等 |

---

## 1. 服务器与位置 API

| 方法 | 路径 | Operation ID | 说明 |
| --- | --- | --- | --- |
| `GET` | `/api/info` | `server.info` | 获取版本、`pid`、`hostname`、`urls`、`paths.tmp` 与 `capabilities`；启动中返回 `503` + `Retry-After: 1` |
| `POST` | `/api/pair` | `server.pair` | 生成 5 分钟有效的一次性配对码 `{ code, expires_in }` |
| `GET` | `/auth/connect/:code` | `server.connect` | 兑换配对码。带 `Accept: text/html` 的浏览器得到 `302` 到 `/#pair=<code>`（不设 Cookie、不消耗配对码）；`Accept` 不含 `text/html` 的 API 客户端（官方写法 `Accept: application/json`）得到 `{ token }`，可直接作 Basic Auth 的密码 |
| `GET` | `/api/location` | `location.get` | 解析请求的目录及所属项目信息（`directory`、`project`） |
| `POST` | `/api/location/reload` | `location.reload` | 重建所有已加载位置并重新读取配置（`204`） |

::: tip `v2.7.0` 移除了 `experimental.location.scratch`
`v2.6` 为无项目会话创建草稿目录的 `POST /api/experimental/location/scratch` 已在 `v2.7.0` 随 `no_project` 开关一起移除（[#75716](https://github.com/anomalyco/opencode/pull/75716)），改由实验性的 Desktop Home 文件夹设置承接。仍在调用它的脚本会收到 `404`，SDK 里对应的 `client.experimental.location.scratch` 也已删除。
:::

::: details `/openapi.json` 里 `server.connect` 的描述还没跟上
`v2.6.4` 的规范文件里，`server.connect` 的说明文字仍写着「Browsers receive a session cookie and a redirect to the web app」。这是没同步更新的注释，实际行为以服务端处理函数为准：浏览器只被重定向，不再有任何 Cookie。
:::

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

### `/btw` 旁白侧边线程（`v2.7.0` 实验性）

`/btw`（别名 `/side`）的一次性提问在服务端对应三个实验性端点，它们始终注册、不依赖任何开关；`side_threads` 实验项只决定 TUI 的 `/btw` 命令是否走这条路（关闭时 `/btw` 仍是不写历史的单次问答，直接调 `side.create` 则照样会建线程）。

| 方法 | 路径 | Operation ID | 说明 |
| --- | --- | --- | --- |
| `POST` | `/api/experimental/session/:sessionID/side` | `experimental.session.side.create` | body：`{ question }`；把当前会话上下文分叉成一条 `/btw` 侧边线程并以问题作为首条提示，返回 `{ data: PublicSessionInfo }`，问题入队即返回。线程屏蔽 `edit` 类工具（`shell` 沿用会话规则），可以把工作交回主会话 |
| `GET` | `/api/experimental/session/:sessionID/side` | `experimental.session.side.list` | 返回该会话的 `/btw` 侧边线程列表（按最新排序） |
| `GET` | `/api/experimental/session/:sessionID/side/metadata` | `experimental.session.side.metadata` | 对 `/btw` 线程返回 `{ data: { mainSessionID, agent?, model? } \| null }`；普通会话或 fork 返回 `null` |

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
和早期 `v1` 的同步 `/session/:id/message` 不同，`v2.6.4` 的 `POST /api/session/:sessionID/prompt` 把消息写入收件箱并拉起 Agent 后就会**立刻返回**，不会等到 AI 生成结束。想拿最终回复，需要配合下面两种方式之一：
1. 调用实验性等待接口 `POST /api/experimental/session/:sessionID/wait` 阻塞到会话空闲，再查 `GET /api/session/:sessionID/message`；
2. 订阅 `GET /api/event` SSE 流，实时接收 `session.text.delta` 与 `session.execution.succeeded` / `failed` / `interrupted` 事件。
:::

### 回滚（Revert）与实验性会话扩展

从 `v2.5.1` 起，旧版 `/revert` 与 `/unrevert` 升级为更可控的三段式状态机（暂存 → 清除或提交），等待、导出、导入、统计与持久化日志归入 `/api/experimental/session/*`：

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
| `GET` | `/api/experimental/session/:sessionID/asset` | `experimental.session.asset` | `v2.6` 新增：按 `type`（`image` / `video` / `audio` / 文档）、`messageID`、`cursor` 分页列出会话里的媒体与文档；受 `session_asset` 开关控制，关闭时返回 `503` |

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

<AdInArticle />

## 3. Agent、Model、Skill、MCP、Config 与 Command 查询

下面这组只读/管理接口全部走 `LocationMiddleware`，支持用 `location[directory]` query 或 `x-opencode-directory` Header 指定项目目录：

| 领域 | 方法与路径 | Operation ID | 说明 |
| --- | --- | --- | --- |
| Agent | `GET /api/agent`、`GET /api/agent/:agentID` | `agent.list`、`agent.get` | 列出或查看单个已注册 Agent |
| Model | `GET /api/model`、`GET /api/model/default` | `model.list`、`model.default` | 列出可用模型（query 可传 `types`，默认 `chat`；`v2.6` 起类型新增 `speech`，另有 `transcription`、`image`、`video` 等）或查默认模型 |
| Provider | `GET /api/provider`、`GET /api/provider/:providerID` | `provider.list`、`provider.get` | 查看活跃 AI 提供商列表与端点状态 |
| Skill | `GET /api/skill` | `skill.list` | 列出当前目录已注册的 Skill（实验性读文件：`GET /api/experimental/skill/:skillID/file/*`） |
| MCP | `GET /api/mcp`、`GET /api/mcp/resource` | `mcp.list`、`mcp.resource.catalog` | 查看 MCP 服务器状态及已暴露的资源目录 |
| MCP 运行时 | `PUT`/`DELETE /api/experimental/mcp/:server`、`POST .../connect`、`POST .../disconnect` | `experimental.mcp.*` | 运行时动态增删或启停 MCP 服务器 |
| Config | `GET /api/config`、`GET /api/config/shell`、`PATCH /api/experimental/config` | `config.get`、`config.shells`、`experimental.config.update` | 按优先级列出配置来源、可用 Shell，或局部更新支持的全局配置字段 |
| Command | `GET /api/command` | `command.list` | 列出当前目录所有已注册的斜杠命令 |
| Plugin | `GET /api/plugin`、`GET /api/plugin/gui?id=…`、`POST /api/plugin/check`、`POST /api/plugin/update` | `plugin.list`、`plugin.gui`、`plugin.check`、`plugin.update` | 查看已启用插件，检查与更新包插件；`plugin.gui` 返回 GUI 插件 manifest 描述符（见下文） |
| Integration / Credential | `GET /api/integration`、`POST /api/integration/:integrationID/connect/{key,oauth,external,command}`、`/api/credential` | `integration.*`、`credential.*` | 发现集成登录方式并管理已存储凭据 |

### 用 `plugin.gui` 拉取 GUI 插件文件（v2.6.6） {#gui-bundle}

`GET /api/plugin/gui?id=…` 的 `id` 必填。先在目标项目下请求 `GET /api/plugin`，从 `data[]` 中选一个 `state.status` 为 `active` 且 `features.gui` 为 `true` 的插件。两次请求使用同一个工作目录。若该目录下没有对应的活动 GUI 插件，服务端返回 `404 PluginNotFoundError`。

从 `v2.6.0` 起，响应的 `data` 默认包含 `directory`、`manifest`、`revision` 和 `options`，本地 Desktop 从 `directory` 指向的目录读取文件。`v2.6.6` 起，Web 和连接远程服务器的 Desktop 可以加上 `include=files`，让服务端返回 `data.files` 数组。每一项都有相对于 `plugin.toml` 所在目录的 `path` 和 UTF-8 文本 `content`。

以下示例沿用前面的 `BASE` 和 `AUTH`，假设项目和服务端都在本机，当前目录为项目根目录。连接远程服务器时，请把 `DIR` 改成服务端的项目绝对路径。

```bash
DIR=$(pwd)
curl -fsS -u "$AUTH" -G "$BASE/api/plugin" --data-urlencode "location[directory]=$DIR" \
  | jq -r '.data[] | select(.state.status == "active" and .features.gui == true) | .id'

# 把 my-plugin 换成上一步输出的一个 ID
PLUGIN_ID="my-plugin"
curl -fsS -u "$AUTH" -G "$BASE/api/plugin/gui" \
  --data-urlencode "location[directory]=$DIR" --data-urlencode "id=$PLUGIN_ID" \
  --data-urlencode "include=files" \
  | jq '.data | {revision, filesError, paths: [.files[]?.path]}'
```

- **再次请求**时，把首次成功拉取文件时得到的 `data.revision` 作为 `revision` 参数传回，同时保留 `include=files`。这个值包含文件内容的摘要，和只取描述符时的值不同。命中时仍返回 `200` 和描述符，只省略 `data.files`，客户端可复用缓存。
- **排查文件缺失**时，先看 `data.filesError`。每个 GUI 插件目录合计最多 512 个文件，单文件最多 2 MiB，总计最多 16 MiB，超过任一限制都会返回这个字段。服务端从根目录（深度 0）扫描到深度 15，跳过更深的子目录、指向目录外的符号链接和非 UTF-8 文件。

### `v2.6.4`：目录接口的弱 `ETag` 与 `304 Not Modified`

`v2.6.4` 起，下表列出的 8 个 JSON 目录接口支持 `If-None-Match`。服务端在压缩中间件之前计算校验值，因此 `ETag` 不受 gzip 影响。

| 项目 | `v2.6.4` 规则 |
| --- | --- |
| 覆盖的端点 | `GET` / `HEAD` `/api/config`、`/api/config/shell`、`/api/model`、`/api/provider`、`/api/agent`、`/api/skill`、`/api/project`、`/api/location` |
| 生成条件 | 响应状态 `200`、内容类型是 JSON（`application/json` 或 `+json`）、响应体已缓冲且不超过 **2 MiB**；响应自己已带 `ETag`、已压缩或声明 `no-store` 的不处理 |
| 响应头 | `ETag: W/"<sha256 的 base64url>"`（弱校验值）、`Cache-Control: no-cache`、`Vary: Accept-Encoding, Authorization, X-OpenCode-Directory` |
| 命中条件 | 请求带 `If-None-Match`，按 RFC 9110 弱比较匹配（弱/强写法、`*`、逗号列表都认）；命中返回 `304`，响应体为空，`ETag` / `Cache-Control` / `Vary` 原样带回，并且不再做压缩 |
| 跨域 | CORS 通过 `Access-Control-Expose-Headers` 暴露 `ETag` 与 `Vary`，浏览器端脚本才读得到 |
| 作用域 | `ETag` 跟着工作目录走：不同 `x-opencode-directory` 下同一接口的校验值不同 |

```bash
BASE="http://127.0.0.1:4096"
AUTH="opencode:${OPENCODE_PASSWORD}"

# 第一次请求：把响应头存下来，从里面取出弱 ETag
curl -sS -u "$AUTH" -D headers.txt -o /dev/null "$BASE/api/agent"
ETAG=$(grep -i '^etag:' headers.txt | cut -d' ' -f2 | tr -d '\r')

# 之后带着 If-None-Match 重访：没变化就是 304，没有响应体
curl -sS -u "$AUTH" -o /dev/null -w '%{http_code}\n' \
  -H "If-None-Match: $ETAG" "$BASE/api/agent"
# 你应该看到：304
```

客户端省流量的做法：第一次存下响应体和 `ETag`，之后每次带 `If-None-Match`，拿到 `304` 就继续用本地那份，拿到 `200` 才替换。`v2.6.4` 的桌面端自己就是这么做的（原生条件请求缓存最多 64 条、合计 4 MiB），OpenCode Web 则交给浏览器 HTTP 缓存。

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
| Shell | `GET /POST /api/shell`、`GET /api/shell/:id/output`、`DELETE /api/shell/:id` | 在指定目录运行非交互命令并按字节游标分页读取合并输出 |
| PTY 终端 | `GET` / `POST /api/pty`、`POST /api/pty/:ptyID/connect-token`、`GET /api/pty/:ptyID/connect` | 创建伪终端；浏览器连 WebSocket 前先带 `x-opencode-ticket: 1` 请求 `connect-token` 换一次性 `?ticket=...` |
| 持久终端 | `GET /api/experimental/persistent-pty/:ptyID/connect` | `v2.6` 起连接空闲时服务端每 20 秒发一帧 `{"type":"keepalive"}` 文本消息，防止反向代理按读超时掐断安静的终端 |
| Blob 对象存储 | `GET` / `POST /api/experimental/blob`、`GET .../:blobID/content`、`PATCH` / `DELETE .../:blobID` | 会话媒体与生成视频的二进制存储；`v2.6` 起 `DELETE` 在 Blob 仍被会话引用时返回 `409 Conflict` |
| Project / WebSearch | `GET /api/project`、`PATCH /api/project/:projectID`、`GET /api/websearch/provider`、`POST /api/websearch` | 项目清单维护与网页搜索调用 |

---

## 6. SSE 实时事件流与插件 RPC

### 全局事件流：`GET /api/event`

`GET /api/event`（Operation ID：`event.subscribe`）跨所有工作目录推送原生总线事件与插件 RPC 事件。

- **按事件类型过滤**：可通过重复的 `types` 查询参数只订阅关心的事件（例如 `?types=permission.asked&types=session.execution.succeeded`）；省略时接收全部事件。
- **首帧与格式**：连接建立后会立刻收到一条 `server.connected`（附带本次流的随机 `data.stream` ID）。每条消息按标准 `data: <JSON>\n\n` 帧输出，具体事件名位于 JSON 对象的 `type` 字段中（不额外发 `event:` 行）。
- **保活心跳与缓冲头**：服务端每 15 秒发送 `: heartbeat\n\n` 注释行，并默认返回 `Cache-Control: no-cache, no-transform` 与 `X-Accel-Buffering: no`。
- **gzip 压缩（`v2.6.4` 起）**：客户端在 `Accept-Encoding` 里**显式**写了 `gzip`（只写 `*`、只有 `br`、或 `gzip;q=0` 都不算）时，事件流按 gzip 压缩传输（`Content-Encoding: gzip`），每一帧都即时刷新，不会为了凑压缩块而缓冲事件；`Vary: Accept-Encoding` 和 `Cache-Control: no-transform` 照常保留。没声明 gzip 的客户端拿到的仍是不压缩的文本流。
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

上面这条 `curl -N` 默认不带 `Accept-Encoding`，所以拿到的仍是明文帧；想看压缩后的流，加 `--compressed` 让 curl 边收边解压。

::: tip 💡 `v2.6.4` 的两个连接层改进
- **keep-alive 更久**：HTTP 空闲连接的超时从 5 秒提高到 **60 秒**（请求头超时 65 秒），响应头里会带 `Connection: keep-alive` 和 `Keep-Alive: timeout=60`。Bun 和 Node 的默认值都是 5 秒，经中继或 TLS 的链路会频繁重新握手；现在脚本里复用连接（同一个 HTTP 客户端开 keep-alive）就能少很多重连。
- **实时流也能压缩**：`/api/event` 的 `no-transform` 本来会让通用压缩中间件跳过它，`v2.6.4` 改为在客户端显式要求 gzip 时单独用 `Z_SYNC_FLUSH` 逐帧压缩（见源码注释），既省带宽又不缓冲事件。
:::

常见高频事件类型速查：

| `type` | 触发时机 |
| --- | --- |
| `server.connected` | SSE 连接建立后的第一条事件，携带本次 `stream` ID |
| `session.created` / `session.deleted` / `session.forked` | 会话创建、删除或分叉 |
| `session.execution.started` / `succeeded` / `failed` / `interrupted` | 会话开始执行或达到终态 |
| `session.text.delta` / `session.reasoning.delta` | 文本或推理过程增量流 |
| `session.tool.called` / `session.tool.success` / `session.tool.failed` | 工具调用开始、成功或失败 |
| `permission.asked` / `permission.replied` | 产生新权限请求或已完成审批 |
| `experimental.job.updated` | 后台 Job（脚本、生图、生视频等）状态或进度变化 |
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

### v2.6 新增：实验性语音合成与转写（`v2.6.4` 扩展转写）

`v2.6` 在无状态生成分组里加了两个端点。它们都用服务端的**基础配置**（全局配置目录）解析模型和凭据，所以不受 `x-opencode-directory` 影响，并且 `model` 是必填项（这一点和 `/generate/text` 不同）。先查可用模型：

```bash
# 列出语音合成 / 转写类模型
opencode api get "/api/model?types=speech"
opencode api get "/api/model?types=transcription"
```

**语音合成 `POST /api/experimental/generate/speech`**（Operation ID：`experimental.generate.speech`）

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `model` | 是 | `{ providerID, id, variant? }`，类型为 `speech` 的模型（官方 `v2.6` 更新日志列出的接入方为 xAI 与 OpenCode） |
| `text` | 是 | 要朗读的文本，支持 `[laughs]` 这类内联情绪标签 |
| `voice` | 否 | 提供商的音色名或音色 ID |
| `format` | 否 | `mp3`（默认）、`wav`、`pcm`、`opus`、`aac`、`flac` |
| `speed` | 否 | 语速，`1` 为正常 |
| `language` / `instructions` | 否 | 语言（如 `en`）与朗读方式说明（支持指令的模型可用） |

```bash
BASE="http://127.0.0.1:4096"
AUTH="opencode:${OPENCODE_PASSWORD}"

# 成功时直接返回音频字节流，Content-Type 随格式而定（mp3 为 audio/mpeg），并带 Cache-Control: no-store
curl -sS -u "$AUTH" -X POST "$BASE/api/experimental/generate/speech" \
  -H "Content-Type: application/json" \
  -d '{
    "model": { "providerID": "<providerID>", "id": "<语音模型ID>" },
    "text": "你好，这是 OpenCode 的语音合成测试。",
    "format": "mp3"
  }' --output speech.mp3
```

**语音转写 `POST /api/experimental/generate/transcription`**（Operation ID：`experimental.generate.transcription`）

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `model` | 是 | `{ providerID, id, variant? }`，类型为 `transcription` 的模型；`v2.6.4` 起也可以是带音频输入的对话模型（同样可带 `variant`） |
| `audio` | 是 | `{ data: <base64>, mime, name? }`，如 `audio/wav`、`audio/mpeg`、`audio/webm`；`mime` 必须是 `audio/…` |
| `images` | 否 | `v2.6.4` 新增：`[{ data: <base64>, mime }]` 数组（`mime` 必须是 `image/…`），给转写提供视觉上下文；模型不支持图片输入时直接 `400`（字段 `images`） |
| `language` | 否 | 音频语言（如 `en`），不传由模型自动检测 |
| `prompt` | 否 | 帮助识别的上下文，如人名、术语 |
| `timestamps` | 否 | `segment` 或 `word`，返回分段/逐词时间戳；只有专用转写模型支持，对话模型路径传了直接 `400`（字段 `timestamps`） |

```bash
# 音频转 base64 后内联传入；返回 { data: { text, language?, duration?, segments?, words?, cost?, tokens? } }
curl -sS -u "$AUTH" -X POST "$BASE/api/experimental/generate/transcription" \
  -H "Content-Type: application/json" \
  -d '{
    "model": { "providerID": "<providerID>", "id": "<转写模型ID>" },
    "audio": { "data": "<base64 音频>", "mime": "audio/wav" },
    "language": "zh",
    "timestamps": "segment"
  }' | jq .
```

**`v2.6.4` 的扩展：三类模型都能转写**

| 模型 | 源码里的判定 | `timestamps` | `images` |
| --- | --- | --- | --- |
| 专用转写模型 | 类型是 `transcription`，实现包是 `@opencode/ai/protocols/*` 或以 `/transcriptions` 结尾 | 支持（模型不支持时直接报错） | 不支持（`400`） |
| 走 `chat-completions` 的转写模型 | 类型是 `transcription`，但实现包不是上面两类 | 不支持（`400`） | 不支持（`400`） |
| 带音频输入的对话模型 | 不是转写模型，但已启用且声明了音频输入 | 不支持（`400`） | 模型同时支持图片输入时可以 |

请求进来的第一步是前置校验：音频数据不能为空、`audio.mime` 必须是 `audio/…`、图片数据不能为空，不满足直接返回 `InvalidRequestError`（`400`）。走对话模型时，服务端会加一条「只逐字转写、不要回答音频里的问题」的系统提示；如果提供商以 `content-filter` 结束，接口返回 `ProviderRequestError`（`reason` 为 `content_filter`），不会再次请求。

```bash
# v2.6.4：用带音频输入的对话模型转写，带 variant，并附一张截图作视觉上下文
curl -sS -u "$AUTH" -X POST "$BASE/api/experimental/generate/transcription" \
  -H "Content-Type: application/json" \
  -d '{
    "model": { "providerID": "<providerID>", "id": "<对话模型ID>", "variant": "<变体ID>" },
    "audio": { "data": "<base64 音频>", "mime": "audio/webm" },
    "images": [{ "data": "<base64 图片>", "mime": "image/png" }],
    "prompt": "录音里提到了 Fjord 和 Lumen"
  }' | jq .
```

两个端点都是无状态的：服务端不保存任何音频或文本。它们属于实验接口，不承诺跨 minor 版本兼容。

### 其他实验性端点速览

`/api/experimental/*` 与 `/api/debug/*` 下还包含若干高阶实验接口（不承诺跨 minor 兼容性）：

- **无状态生成**：`POST /api/experimental/generate/text`、`POST /api/experimental/generate/image`、`POST /api/experimental/generate/video`（及 `GET .../video/:id`）、`POST /api/experimental/generate/decisions`（详细调用示例见 [5.10c SDK V2](/5-advanced/10c-sdk-v2)）
- **自动化与后台作业**：`/api/experimental/automation/*`（`v2.6` 新增 `PATCH /api/experimental/automation/:automationID`，原地修改而不丢 ID 和运行状态）、`/api/experimental/job/*`（含 `POST /api/experimental/job/:id/cancel`）
- **交互式 Artifacts 与持久化终端**：`/api/experimental/artifacts/*`、`/api/experimental/persistent-pty/*`
- **特性开关、用量与调试**：`GET /api/experimental/flag`、`GET /api/experimental/usage/limits`、`POST /api/debug/heap-dump`、`GET`/`DELETE /api/debug/location`

---

## 7. 用 `opencode api` 在命令行直接调 API

日常调试或写轻量 Shell 脚本时，其实**不用每次都手拼 `curl -u` 和服务器地址**。`v2.6.4` 内置了 `opencode api` 子命令，会自动发现本机后台服务（或配合 `--server <url>` 连远端服务）并自动附带鉴权头。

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
- **非 TTY 不补尾换行（`v2.7.0` 起）**：只有 stdout 是终端时，CLI 才会在响应体末尾缺 `\\n` 的情况下补一个换行；重定向到文件或接管道时按字节原样写出。所以 `opencode api get /api/fs/read?path=... > a.png` 下载二进制不会被多塞一个字节，`jq`/`sha256sum` 等下游工具也不会被额外换行干扰（[#75796](https://github.com/anomalyco/opencode/pull/75796)）。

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
- [ ] 能用 `Accept: application/json` 把配对码兑换成 Token，并用 `Authorization: Basic` 调通 `/api/info`
- [ ] 分得清 `location[directory]` query、`x-opencode-directory` Header 与 `POST /api/session` 里 `location.directory` 的适用场景
- [ ] 能用 `curl` 跑通「创建会话 → `prompt` 入队 → `experimental/session/:sessionID/wait` → 读取 `message`」完整链路
- [ ] 知道权限审批使用 `POST /api/session/:sessionID/permission/:requestID/reply` 且字段是 `decision`
- [ ] 能用 `opencode api get /api/event | head -1` 验证 SSE 事件流连通性
- [ ] 知道 `v2.6` 的三个小变化：持久终端每 20 秒保活、删除被引用的 Blob 返回 `409`、`plugin.gui` 返回本地路径
- [ ] 能用 `If-None-Match` 让目录接口在没变化时返回 `304`，并知道 SSE 流在显式要求 `gzip` 时会被压缩

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 访问 `/doc` 返回一段 HTML 而不是 Swagger 文档 | `/doc` 已移除，非 `/api/*` 路径会回退到 Web 界面 | 改用 `GET /openapi.json` 获取 OpenAPI 3.1 规范 |
| 调用 `/session`、`/event`、`/global/health` 返回 404 或 Web 页面 | 这些是已移除的 `v1` 路径 | 改为 `/api/session`、`/api/event`、`/api/info` |
| 带着旧 `opencode_session` Cookie 的脚本升级后全部 `401` | `v2.6` 起服务端不再接受配对 Cookie | 改用 `Authorization: Basic`，用户名必须是 `opencode`；配对 Token 当密码用 |
| 脚本请求配对链接却被 `302` 到 `/#pair=...`，拿不到 Token | 请求头的 `Accept` 带了 `text/html`，被当成浏览器 | 改用 `-H "Accept: application/json"` 再请求 |
| 用户名写错或留空，密码明明正确仍 `401` | `v2.6` 起严格校验用户名等于 `config.username` | 固定写 `opencode:<密码或Token>` |
| `POST /api/session/:sessionID/prompt` 立刻返回了，却还没看到 AI 回复 | `prompt` 是异步入队接口，不会阻塞等生成结束 | 调用 `POST /api/experimental/session/:sessionID/wait` 或订阅 `GET /api/event` 后再查 `GET /api/session/:sessionID/message` |
| 权限审批接口报 `400` 校验错误 | 套用了旧版字段名 `response` / `reply` 或旧路径 | 使用 `POST /api/session/:sessionID/permission/:requestID/reply`，请求体传 `{ "decision": "once" \| "always" \| "reject" }` |
| 调 `/api/agent` 或 `/api/fs/list` 返回了错误目录的数据 | 未指定目录，服务端回退到了自身 `process.cwd()` | 传 `x-opencode-directory` Header 或 `location[directory]` query 参数 |
| SSE 流运行一段时间突然断开 | 消费太慢触发 `4096` 条队列溢出，或反向代理超时/开启缓冲 | 客户端快速异步消费并做好断线重连；反代关闭缓冲并调大超时；单会话回放改用 `/api/experimental/session/:sessionID/log` |
| 反代后的终端空闲一会儿就掉线 | 反代按读超时断开了没有任何数据的 WebSocket | 升级到 `v2.6` 及以上（空闲时每 20 秒发 `keepalive` 帧），或调大反代的读超时 |
| `DELETE /api/experimental/blob/:blobID` 返回 `409 Conflict` | 这个 Blob 仍被某个会话引用，服务端拒绝删除 | 先删除或清理引用它的会话内容，再重试 |
| 调 `generate/speech` 或 `generate/transcription` 报模型不存在 | 两个端点的 `model` 必填，且只认 `speech` / `transcription` 类型的模型 | 用 `/api/model?types=speech`（或 `transcription`）查出真实 ID 后再调用 |
| 桌面端 GUI 插件在 `v2.6` 后加载不了 | `plugin.gui` 不再返回 `code`，旧 Electron/legacy GUI 插件需要迁移到 Psychoscript | 按官方指引把插件改为 `plugin.toml` + `.js`，或等插件作者更新 |
| `opencode api session.get` 报 `Missing path parameter: sessionID` | 使用 `operationId` 时缺少路径占位符参数 | 补上 `--param sessionID=ses_...` |
| 带上 `If-None-Match` 请求 `/api/model` 得到 `304`，却取不到数据 | `304` 按约定没有响应体，这是命中缓存的正常结果 | 继续用上次缓存的响应体；需要新数据就去掉 `If-None-Match` |
| SSE 流的输出是一堆乱码 | 客户端显式要求了 `gzip`，服务端按 `v2.6.4` 的新行为压缩了事件流 | 用支持 SSE 的客户端让它自动解压；用 `curl` 调试时加 `--compressed` |
| 浏览器脚本读不到 `ETag` 响应头 | CORS 默认不暴露自定义头 | `v2.6.4` 起 CORS 已暴露 `ETag` 与 `Vary`；确认服务端已升级，并且请求带上了允许的跨域来源 |
| 转写接口报 `does not support image context` 或 `does not support ... timestamps` | 给不支持的模型传了 `images` 或 `timestamps` | `timestamps` 只给专用转写模型；`images` 只给同时支持图片输入的对话模型 |
| 转写接口报 `is a chat model without audio input, not a transcription model` | 把不支持音频输入的对话模型当成转写模型 | 换成声明了音频输入的对话模型，或用 `transcription` 类型的模型 |

---

## 本课小结

你学会了：

1. `/api/*` 下的主要 HTTP 接口与 `GET /openapi.json` 提供的 OpenAPI 3.1 规范
2. **认证与目录**：Basic Auth 用户名固定 `opencode`（也支持 `auth_token`）；`v2.6` 起配对不再下发 Cookie，改为 `Accept: application/json` 兑换 Token 后以 Basic Auth 携带；Location 路由优先读取 `location[directory]`，其次 `x-opencode-directory`
3. **核心端点闭环**：掌握会话（异步 `prompt` + `wait` + `message` 分页 + 三段式 `revert`）、权限（`decision`）、表单、能力目录（Agent/Model/Skill/MCP/Config）与插件 RPC
4. **`v2.6` 服务端更新**：持久终端 WebSocket 20 秒保活、Blob 删除 `409`、`v2.6.6` 的 `plugin.gui` 支持按 `revision` 拉取文件，以及实验性语音合成/转写端点（`v2.6.4` 转写支持带音频输入的对话模型、`model.variant` 与可选 `images`）
5. **事件流与调试**：订阅 `GET /api/event` 接收实时 SSE（15 秒心跳、4096 队列上限），日常直接用 `opencode api` 省去拼鉴权头
6. **`v2.6.4` 连接层与缓存**：HTTP keep-alive 从 5 秒提到 60 秒（请求头超时 65 秒）；`/api/event` 在客户端显式要求时按帧 gzip；8 个 JSON 目录接口的 `GET` / `HEAD` 带弱 `ETag`，`If-None-Match` 命中返回 `304`（上限 2 MiB，CORS 暴露 `ETag` / `Vary`）

---

## 相关资源

- [5.9a 远程模式基础](/5-advanced/09a-remote-basics) - 服务器启动、后台服务、无 Cookie 远程配对与安全组网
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
> - 实验性图像生成、语音合成与决策生成 API 用法

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.6.4`（commit `a448ad5c1c124f63b3395a2099a9f19269282247`）。GUI 插件接口按 `v2.6.6` 核对。

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| OpenAPI 路径 `/openapi.json` 与路由组装 | [`packages/server/src/routes.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/routes.ts#L260-L285) | 260-285 |
| 全量 HTTP API 分组注册表 | [`packages/protocol/src/api.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/api.ts#L169-L211) | 169-211 |
| Basic Auth、`auth_token` 与非浏览器挑战头（`v2.6` 起不再读取 Cookie） | [`packages/server/src/middleware/authorization.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/middleware/authorization.ts#L56-L147) | 20-21, 56-83, 96-147 |
| 严格校验 `config.username` 与配对 Token 的签发、校验 | [`packages/server/src/auth.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/auth.ts#L43-L65) | 43-65 |
| URL 敏感参数日志脱敏（`auth_token`、`ticket`） | [`packages/server/src/request-tracing.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/request-tracing.ts#L11-L15) | 11-15 |
| 工作目录解析优先级（`location[directory]` > `x-opencode-directory` > `cwd`） | [`packages/server/src/location.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/location.ts#L73-L86) | 73-86 |
| 按 `sessionID` 自动解析会话目录的中间件 | [`packages/server/src/middleware/session-location.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/middleware/session-location.ts#L16-L30) | 16-30 |
| Server（`/api/info`、`/api/pair`、`/auth/connect/:code`）契约 | [`packages/protocol/src/groups/server.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/server.ts#L43-L81) | 43-81 |
| `/auth/connect/:code` 处理：浏览器 `302` 到 `/#pair=<code>`，API 返回 `{ token }` | [`packages/server/src/handlers/server.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/handlers/server.ts#L24-L58) | 24-58 |
| Location（`/api/location`、`/api/location/reload`）契约（`v2.7.0`，`location.scratch` 已移除） | [`packages/protocol/src/groups/location.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/protocol/src/groups/location.ts#L37-L67) | 37-67 |
| `/btw` 侧边线程三个端点（`side.create` / `side.list` / `side.metadata`）（`v2.7.0`） | [`packages/protocol/src/groups/session.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/protocol/src/groups/session.ts#L319-L371) / [`packages/server/src/handlers/session.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/server/src/handlers/session.ts#L277-L311) | 319-371 / 277-311 |
| `opencode api` 非 TTY 不补尾换行（`v2.7.0`） | [`packages/cli/src/commands/handlers/api.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/cli/src/commands/handlers/api.ts#L43-L73) | 43-73 |
| 会话全量路由（列表、创建、Prompt、Command、Fork、Revert、Wait、Export/Import、Asset、Form） | [`packages/protocol/src/groups/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/session.ts#L145-L1015) | 145-1015（`session.asset`：626-668） |
| 会话消息游标分页路由 | [`packages/protocol/src/groups/message.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/message.ts#L23-L124) | 23-124 |
| Prompt 输入 Schema（`text`、`files`、`agents`、`skills`） | [`packages/schema/src/prompt-input.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/prompt-input.ts#L9-L33) | 9-33 |
| 权限请求、审批回复（`decision`）与白名单路由 | [`packages/protocol/src/groups/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/permission.ts#L18-L164) | 18-164 |
| `Permission.Reply` 枚举（`once`/`always`/`reject`） | [`packages/schema/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/permission.ts#L42-L43) | 42-43 |
| Agent / Model / Provider / Skill / MCP / Config / Command 路由 | [`packages/protocol/src/groups/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/agent.ts#L8-L39) | 8-39（及同目录 `model.ts`、`provider.ts`、`skill.ts`、`mcp.ts`、`config.ts`、`command.ts`） |
| `plugin.list` 与 `plugin.gui` 请求参数 | [`packages/protocol/src/groups/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/protocol/src/groups/plugin.ts#L11-L44) | 11-44 |
| `{ location, data }` 响应结构 | [`packages/schema/src/location.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/schema/src/location.ts#L34-L36) | 34-36 |
| GUI 文件、描述符与插件状态 | [`packages/schema/src/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/schema/src/plugin.ts#L33-L71) | 33-71 |
| `plugin.gui` 路由与 `PluginNotFoundError` | [`packages/server/src/handlers/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/server/src/handlers/plugin.ts#L16-L29) | 16-29 |
| `include=files` 与条件 `revision` | [`packages/core/src/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/plugin.ts#L55-L72) | 55-72 |
| GUI 插件文件筛选和体积上限 | [`packages/core/src/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/plugin.ts#L318-L417) | 318-417 |
| 文件系统（`/api/fs/*`）与 VCS / Worktree / PTY / Shell 路由 | [`packages/protocol/src/groups/fs.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/fs.ts#L35-L138) | 35-138（及同目录 `vcs.ts`、`worktree.ts`、`pty.ts`、`shell.ts`） |
| 持久终端 WebSocket 的 20 秒保活帧 | [`packages/server/src/handlers/persistent-pty.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/handlers/persistent-pty.ts#L310-L333) | 310-333；[`pty-socket.ts:7-27`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/handlers/pty-socket.ts#L7-L27) |
| Blob 删除在被会话引用时返回 `409 Conflict` | [`packages/protocol/src/groups/blob.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/blob.ts#L121-L131) | 121-131；[`handlers/blob.ts:103-113`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/handlers/blob.ts#L103-L113) |
| 实验性语音合成与转写契约（`v2.6.4` 更新了转写端点说明） | [`packages/protocol/src/groups/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/generate.ts#L73-L103) | 73-103 |
| 语音合成（流式音频）与转写处理函数 | [`packages/server/src/handlers/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/handlers/generate.ts#L66-L85) | 66-85；[`30-35`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/handlers/generate.ts#L30-L35) |
| `SpeechRequest` / `TranscriptionRequest` / `TranscriptionResult` Schema（`v2.6.4` 起转写请求多一个可选 `images`） | [`packages/schema/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/generate.ts#L172-L242) | 172-242 |
| `v2.6.4` 对话模型转写路径 `transcribeWithLanguageModel`（`timestamps` / `images` 校验、系统提示、`content-filter` 报错） | [`packages/core/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/generate.ts#L304-L400) | 304-400 |
| `transcription` 入口：音频 / 图片前置校验与三类模型分流 | [`packages/core/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/generate.ts#L402-L470) | 402-470 |
| 语音合成的模型解析与音频格式映射 `speechTypes` | [`packages/core/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/generate.ts#L472-L506) / [`L78-L85`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/generate.ts#L78-L85) | 472-506, 78-85 |
| `Model.supportsAudio()` / `Model.supportsImage()`（转写路径的能力判定） | [`packages/core/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/model.ts#L430-L436) | 430-436 |
| SSE 事件流（`/api/event`）契约、15 秒心跳、`no-cache, no-transform` 与 4096 队列上限 | [`packages/protocol/src/groups/event.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/event.ts#L63-L83) | 63-83；[`handlers/event.ts:8-43`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/handlers/event.ts#L8-L43)；[`event-feed.ts:8-70`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/event-feed.ts#L8-L70) |
| `/api/event` 逐帧 gzip：`acceptsExplicitGzip()` 与 `compressEventStream` 中间件（源码注释写明 `Z_SYNC_FLUSH`） | [`packages/server/src/process.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/process.ts#L58-L116) | 58-116 |
| HTTP keep-alive 60 秒与请求头超时 65 秒（`server.keepAliveTimeout` / `server.headersTimeout`） | [`packages/server/src/process.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/process.ts#L257-L274) | 257-274 |
| 中间件挂载顺序：`compressEventStream` → `etagMiddleware` → `compression()` → `cors({ exposedHeaders: ["etag", "vary"] })` | [`packages/server/src/process.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/process.ts#L151-L165) | 151-165 |
| JSON 目录接口的弱 `ETag` / `304`：`CACHEABLE_PATHS`（8 个端点）、`MAX_ETAG_BYTES = 2 MiB`、`Vary` 合并与 `If-None-Match` 弱比较 | [`packages/server/src/middleware/etag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/middleware/etag.ts#L5-L18) / [`L37-L60`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/middleware/etag.ts#L37-L60) / [`L80-L115`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/middleware/etag.ts#L80-L115) | 5-18, 37-60, 80-115 |
| ETag 行为测试：弱匹配、`HEAD`、跳过条件、区分目录、跨 gzip 保持校验值、CORS 暴露头 | [`packages/server/test/etag.test.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/test/etag.test.ts#L27-L116) / [`L118-L207`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/test/etag.test.ts#L118-L207) | 27-116, 118-207 |
| SSE gzip 断言（显式 `gzip` 才压缩、保留 `no-transform`）与 `Keep-Alive: timeout=60` 测试 | [`packages/server/test/process.test.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/test/process.test.ts#L94-L149) / [`L371-L410`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/test/process.test.ts#L371-L410) | 94-149, 371-410 |
| 桌面端原生条件请求缓存（`MAX_ENTRIES = 64`、`MAX_TOTAL_BYTES = 4 << 20`） | [`packages/desktop/crates/opencode-kit/src/client/etag_cache.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-kit/src/client/etag_cache.rs#L14-L15) | 14-15 |
| `v2.6.4` 更新日志：转写端点扩展、keep-alive、SSE gzip、目录接口 `ETag` | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L22-L25) | 22-25 |
| 插件 RPC（`/api/rpc/:rpcID/:method`）契约与处理 | [`packages/protocol/src/groups/rpc.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/rpc.ts#L12-L30) | 12-30；[`handlers/rpc.ts:7-31`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/handlers/rpc.ts#L7-L31) |
| `opencode api` CLI 命令定义与请求解析/流式输出实现 | [`packages/cli/src/commands/handlers/api.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/handlers/api.ts#L18-L106) | 18-106；[`commands.ts:133-149`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/commands.ts#L133-L149) |
| 标准 HTTP 错误类型定义 | [`packages/protocol/src/errors.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/errors.ts#L5-L120) | 5-120 |

**关键常量与函数**：
- `AUTH_TOKEN_QUERY = "auth_token"`：URL 查询参数认证字段名
- `WWW_AUTHENTICATE = 'Basic realm="Secure Area"'`：只下发给非浏览器客户端和页面导航的挑战头
- `requestRef()`：按 `location[directory]` > `x-opencode-directory` > `process.cwd()` 解析目录
- `EventFeed.SubscriberCapacity = 4_096`：单个 SSE 订阅者内存缓冲上限
- `EventFeed.frame()`：将事件编码为 `data: <JSON>\n\n` SSE 帧
- `keepalive: { frame: '{"type":"keepalive"}', interval: "20 seconds" }`：持久终端空闲时的 WebSocket 保活
- `resolveOperation()` / `rawRequest()`：`opencode api` 对 `operationId` 与 `method path` 两种写法的解析入口
- `MAX_ETAG_BYTES = 2 * 1024 * 1024`：参与弱 `ETag` / `304` 的 JSON 目录响应体上限（2 MiB）
- `CACHEABLE_PATHS`：带弱 `ETag` 的 8 个目录端点（`/api/config`、`/api/config/shell`、`/api/model`、`/api/provider`、`/api/agent`、`/api/skill`、`/api/project`、`/api/location`）
- `VARY_HEADERS = ["Accept-Encoding", "Authorization", "X-OpenCode-Directory"]`：目录接口响应合并进 `Vary` 的三个请求头
- `server.keepAliveTimeout = 60_000` / `server.headersTimeout = 65_000`：`v2.6.4` 的 HTTP 空闲连接与请求头超时
- `acceptsExplicitGzip()` / `compressEventStream`：只有客户端显式写 `gzip`（q 大于 0）时才压缩 `/api/event`
- `transcribeWithLanguageModel()`：`v2.6.4` 的对话模型转写路径，负责 `timestamps` / `images` 校验、系统提示与 `content-filter` 报错

</details>
