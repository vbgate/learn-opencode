---
title: "5.10a SDK 基础：@opencode/client 与 @opencode/sdk 入门 | OpenCode 教程"
subtitle: "用 @opencode/client 与 @opencode/sdk 编程控制 OpenCode"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.10a"
duration: "25 分钟"
practice: "30 分钟"
level: "进阶"
description: "学习 OpenCode v2.5.1 编程入门：安装 @opencode/client 连接远程服务或用 @opencode/sdk 进程内嵌入运行时，掌握会话、消息、SSE 事件流、错误处理与资源释放，附 v1 迁移对照表。"
tags:
  - "SDK"
  - "Client"
  - "编程接口"
  - "自动化"
prerequisite:
  - "5.1 配置全解"
  - "5.9 远程开发"
---

# 5.10a SDK 基础

> **一句话总结**：用 `@opencode/client` 通过 HTTP/SSE 连接 OpenCode Server，或用 `@opencode/sdk` 在 Node/Bun 进程内直接嵌入完整运行时，零门槛构建自动化脚本与自定义集成。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/10a-sdk-basics-notes.mini.webp"
     alt="5.10a SDK 基础学霸笔记"
     data-zoom-src="/images/5-advanced/10a-sdk-basics-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

::: warning ⚠️ 版本边界（v2.5.1 架构变化）
早期的 `v1` 单包 `@opencode-ai/sdk`（以及其中的 `createOpencode()`、`createOpencodeClient()`、`createOpencodeTui()` 和嵌套 `{ path, body }` 写法）在 OpenCode v2 中已彻底重构并拆分为职责独立的公开包：
- **`@opencode/client`**：远程 HTTP/SSE 客户端（`OpenCode.make({ baseUrl, headers })`），零 Effect 依赖，用于连接本地或远端 `opencode serve`。
- **`@opencode/sdk`**：进程内嵌入式宿主运行时（`await OpenCode.create()`），不监听端口、无网络开销。

本课全面对齐 OpenCode **`v2.5.1`** 源码。如果你在维护旧版 v1 代码，文末提供了简明的 [v1 → v2.5.1 迁移对照表](#从-v1-opencode-ai-sdk-迁移到-v2-5-1)。
:::

---

## 学完你能做什么

- 分清 `@opencode/client` 和 `@opencode/sdk` 的适用场景并完成安装
- 用 3 种方式接入 OpenCode：直连远程服务、自动拉起本机后台服务、进程内零端口嵌入
- 完成核心操作闭环：创建会话、发送提示词、等待完成、分页读取回复与费用
- 订阅共享 SSE 事件流，实现流式文本打印与自动权限审批
- 正确处理 `ClientError` 与业务错误守卫，并规范释放 SSE 连接与嵌入式宿主资源

---

## 你现在的困境

- 想在自己的 Node/TypeScript 服务或 CI 脚本里调用 OpenCode
- 想批量审查几十个文件，不想在终端里一条条手动输入提示词
- 想监听工具调用和权限请求，把人工确认接入自己的审批流程或机器人
- 看过网上的旧版资料，不确定 `v2.5.1` 到底该装哪个包、用哪个入口函数

---

## SDK 架构概览与选型

<AdInArticle />

OpenCode v2 的编程生态把「远程通信」和「进程内嵌入」解耦成了两个接口高度一致的 Promise-first 包，底层共享同一套 `/api/*` 契约和事件类型：

```text
┌───────────────────────────────────────────────────────────────────┐
│                         你的应用程序                               │
├─────────────────────────────────┬─────────────────────────────────┤
│       @opencode/client          │          @opencode/sdk          │
│  OpenCode.make({ baseUrl })     │    await OpenCode.create()      │
│  + @opencode/client/service     │    （进程内直跑完整路由图）       │
└────────────────┬────────────────┴────────────────┬────────────────┘
                 │ HTTP /api/* + SSE /api/event    │ 内存直调（无端口）
                 ▼                                 ▼
┌─────────────────────────────────┐ ┌───────────────────────────────┐
│   本地/远程 opencode serve       │ │  当前进程内的 OpenCode Runtime │
│   （默认端口 4096，强制 Basic 鉴权）│ │  （默认内存库，支持 SQLite）    │
└─────────────────────────────────┘ └───────────────────────────────┘
```

怎么选？看这张表就能拍板：

| 维度 | `@opencode/client` | `@opencode/sdk` |
| --- | --- | --- |
| 定位 | 远程 HTTP / SSE 客户端 | 进程内嵌入式完整运行时 |
| 核心入口 | `OpenCode.make({ baseUrl, headers })` | `await OpenCode.create(options)` |
| 运行依赖 | 仅标准 `fetch`，**零 Effect 运行时依赖**（浏览器可用） | 包含 `@opencode/core` 与 `@opencode/server` 完整引擎 |
| 网络与端口 | 连接运行中的 `opencode serve`（支持跨机器） | 无端口监听、无网络跳数，与宿主同进程同生命周期 |
| 典型场景 | Web/桌面端前端、自定义 CLI、连接共享远程服务器 | 独立自动化脚本、CI/CD 流水线、后端服务内嵌 Agent |

::: info 🤔 还有第三个包 `@opencode/ai`
如果你不需要会话历史、工具循环或工作区权限，只想按统一 Schema 直接调用各家大模型（文本、流式、图像或决策生成），可以用 `@opencode/ai`。三大核心包的架构差异、按会话隔离插件与 Cloudflare Workerd 部署详见 [5.10c SDK V2](./10c-sdk-v2)。
:::

---

## 🎒 开始前的准备

- **运行时**：Node.js 20+（自带 `fetch` 与 `AbortSignal.timeout`）或 Bun 1.2+
- **TypeScript**：5.2+（如需使用 `await using` 显式资源管理语法）
- **模型凭据**：本地已配置好至少一个可用模型提供商（如环境变量 `ANTHROPIC_API_KEY`、`OPENAI_API_KEY` 或已在 OpenCode 中登录）

按你的集成方式安装对应的包（二选一，或根据模块拆分分别安装）：

```bash
# 方式 1：只连接已运行的 OpenCode Server（轻量，前端/后端均可）
npm install @opencode/client

# 方式 2：在 Node / Bun 进程内直接嵌入完整 OpenCode 运行时
npm install @opencode/sdk
```

> 使用 `pnpm` 或 `bun` 时，将 `npm install` 替换为 `pnpm add` 或 `bun add` 即可。

---

## 三种连接与启动方式

### 方式 1：连接指定服务器（`@opencode/client`）

当你已经在本地或远程主机启动了 `opencode serve`（参见 [5.9a 远程模式基础](./09a-remote-basics)），用 `OpenCode.make()` 传入 `baseUrl` 和 Basic Auth 请求头即可连接。

```typescript
import { OpenCode } from "@opencode/client"

// 服务器用户名固定为 "opencode"，密码来自 OPENCODE_PASSWORD / OPENCODE_SERVER_PASSWORD
const password = process.env.OPENCODE_PASSWORD ?? ""
const auth = Buffer.from(`opencode:${password}`).toString("base64")

const client = OpenCode.make({
  baseUrl: "http://127.0.0.1:4096",
  headers: {
    authorization: `Basic ${auth}`,
  },
})

// 验证连通性：查询服务器信息
const info = await client.server.info()
console.log(`已连接 OpenCode v${info.version} (PID: ${info.pid})`)
```

**你应该看到**：

```text
已连接 OpenCode v2.5.1 (PID: 41820)
```

::: details 浏览器或 Edge Runtime 如何编码 Basic Auth
浏览器和 Cloudflare Workers 环境没有 Node 的 `Buffer`，可以改用 `btoa()`：

```typescript
const auth = btoa(`opencode:${password}`)
```
:::

#### `ClientOptions` 参数说明

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `baseUrl` | `string` | 是 | OpenCode Server 根地址（支持带路径前缀，如 `https://dev.example.com/opencode`） |
| `headers` | `RequestInit["headers"]` | 否 | 附加到每次请求的默认头（如 `authorization`、`x-opencode-directory`） |
| `fetch` | `typeof globalThis.fetch` | 否 | 自定义 `fetch` 实现，适合代理、日志拦截或单元测试 |

::: tip 💡 多项目目录怎么指定？
OpenCode Server 是多项目进程，一个服务可同时操作多个代码仓库。在 `@opencode/client` 里不需要专门的 `directory` 初始化选项，而是按接口灵活传递：
- **全局默认目录**：在 `OpenCode.make({ baseUrl, headers: { "x-opencode-directory": "/path/to/repo" } })` 设置默认头；
- **按次覆盖目录**：给 Location 接口传 `location: { directory: "/path/to/other-repo" }`（如 `client.file.list({ location: { directory } })`）；
- **创建会话绑定目录**：调用 `client.session.create({ location: { directory } })`，后续对该会话发消息、审权限时服务端自动识别绑定目录。
:::

---

### 方式 2：自动发现或拉起本机后台服务（`@opencode/client/service`）

在本机写脚本或工具时，每次手动开 `opencode serve` 再复制密码很麻烦。`@opencode/client/service` 子路径专门解决这个问题：它会读取 XDG 状态目录下的 `service.json`，自动复用健康且版本兼容的本机后台服务；如果还没启动，就自动拉起 `opencode serve --service`，并生成带密码的 Basic Auth 头。

```typescript
import { OpenCode } from "@opencode/client"
import { discover, ensure, headers } from "@opencode/client/service"

// 仅探测，不自动启动：没有运行中的服务时返回 undefined
const existing = await discover()
console.log("已有后台服务:", existing?.url ?? "未运行")

// 确保本机后台服务正在运行（未启动则自动拉起，版本不兼容则平滑替换）
const endpoint = await ensure({
  onStart: (reason, previousVersion) => {
    console.log(`正在启动本机服务（原因: ${reason}, 旧版本: ${previousVersion ?? "无"}）`)
  },
})

// 自动携带本机服务的 Basic Auth 鉴权头
const client = OpenCode.make({
  baseUrl: endpoint.url,
  headers: headers(endpoint),
})

const info = await client.server.info()
console.log(`就绪: ${endpoint.url} (v${info.version})`)
```

`@opencode/client/service` 导出的核心函数：

| 函数 | 说明 |
| --- | --- |
| `discover(options?)` | 仅检查已注册的本机服务是否就绪且版本匹配，返回 `Endpoint \| undefined` |
| `ensure(options?)` | 复用或自动启动本机 `opencode serve --service`，支持 `version`、`command`、`env`、`onStart` 选项 |
| `headers(endpoint)` | 根据 `endpoint.auth` 生成 `{ authorization: "Basic ..." }` 请求头对象 |
| `stop(options?)` | 停止已注册的本机后台服务（可选 `pty: "handoff" \| "clear"` 控制持久化终端） |

---

### 方式 3：进程内零端口嵌入（`@opencode/sdk`）

如果希望脚本或后端服务完全自包含，不想启动外部子进程也不想管理端口和密码，用 `@opencode/sdk` 的 `OpenCode.create()` 最干净。它在当前进程内存中运行完整的 OpenCode 服务端路由图，对外暴露与 `@opencode/client` 几乎一致的 Promise 接口。

```typescript
import { OpenCode } from "@opencode/sdk"

// 默认使用内存数据库 (:memory:)；需要跨重启保留会话时可指定 SQLite 文件路径
const opencode = await OpenCode.create({
  database: { path: "./sessions.db" },
  log: {
    level: "warn",
    emit: (entry) => console.error(`[${entry.level}] ${entry.message}`, entry.attributes ?? ""),
  },
})

try {
  // 注意：@opencode/sdk 推荐使用复数形式 sessions / events
  const session = await opencode.sessions.create({
    location: { directory: process.cwd() },
    title: "嵌入式快速测试",
  })
  console.log(`已创建会话: ${session.id}`)
} finally {
  // 释放内存路由、定时调度器与插件作用域，确保进程正常退出
  await opencode.close()
}
```

如果项目启用了 TypeScript 5.2+ 的显式资源管理，可以直接写成更简洁的 `await using`，离开作用域时自动触发 `Symbol.asyncDispose`：

```typescript
import { OpenCode } from "@opencode/sdk"

await using opencode = await OpenCode.create()
const info = await opencode.server.info()
console.log(`嵌入式运行时版本: ${info.version}`)
// 作用域结束时自动调用 close()
```

#### `OpenCode.create(options)` 常用选项

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `database` | `{ path?: string }` | `{ path: ":memory:" }` | SQLite 数据库路径；省略时仅存内存 |
| `config` | `{ directory?, project?, claude?, file?, content? }` | 自动发现 | 控制配置加载方式，也可用 `content` 直接注入配置文本 |
| `log` | `{ level?: LogLevel; emit: (entry) => void }` | 静默 | 接收嵌入式宿主的结构化日志（`trace` 到 `fatal`） |
| `plugins` | `ReadonlyArray<Plugin.Plugin>` | `[]` | 启动时注册的全局 Promise 插件（也可后续调用 `await opencode.plugin(p)`） |
| `instances` | `{ key(session), configure(key) }` | 无 | 按会话元数据动态隔离加载插件（多租户/多机器人线程，详见 [5.10c](./10c-sdk-v2)） |
| `events` | `{ persist?: boolean }` | 默认开启 | 控制是否持久化会话事件日志 |
| `fetch` | `typeof globalThis.fetch` | `globalThis.fetch` | 替换 OpenCode 自身访问模型与远程 MCP 的底层 `fetch` |

::: warning ⚠️ 注意 `@opencode/client` 与 `@opencode/sdk` 的一处命名差异
- 在 **`@opencode/client`** 上，会话与事件模块名称为单数：`client.session.*`、`client.event.subscribe()`。
- 在 **`@opencode/sdk`** 上，推荐使用复数属性 **`opencode.sessions.*`** 和 **`opencode.events.subscribe()`**；单数 `opencode.session` / `opencode.event` 在 `v2.5.1` 仅作为 `@deprecated` 别名保留，计划在下个 minor 移除。
:::

---

## 核心工作流：跟我做

下面四步演示最常用的编程操作。代码以 `@opencode/client` 的 `client` 为例；如果你用 `@opencode/sdk`，把 `client.session` / `client.event` 换成 `opencode.sessions` / `opencode.events` 即可无缝复用。

### 第 1 步：创建与管理会话

先看清 v2 客户端最省心的一点：**所有参数全部平铺传入**，不再嵌套 `{ path, body, query }`；而且单资源接口会自动解包返回对象本身，不用再写 `res.data!.id`。

```typescript
// 1. 创建新会话并绑定项目目录（直接返回 SessionInfo）
const session = await client.session.create({
  location: { directory: "/path/to/my-project" },
  title: "接口性能巡检",
  agent: "plan",
})
console.log("新会话 ID:", session.id)

// 2. 分页列出该目录下的会话（返回 { data: SessionInfo[], cursor }）
const list = await client.session.list({
  directory: "/path/to/my-project",
  limit: 10,
  order: "desc",
})
console.log(`找到 ${list.data.length} 个会话，下一页游标:`, list.cursor.next ?? "无")

// 3. 获取单个会话详情（直接返回 SessionInfo，包含累计 cost 和 tokens）
const detail = await client.session.get({ sessionID: session.id })
console.log(`标题: ${detail.title}，当前累计费用: $${detail.cost}`)

// 4. 更新会话标题或归档状态（204 无内容，返回 undefined）
await client.session.update({
  sessionID: session.id,
  title: "接口性能巡检（已完成）",
})

// 5. 删除会话及其子会话（204 无内容）
await client.session.remove({ sessionID: session.id })
```

**你应该看到**：

```text
新会话 ID: ses_01j...
找到 1 个会话，下一页游标: 无
标题: 接口性能巡检，当前累计费用: $0
```

---

### 第 2 步：发送消息并读取回复

::: warning ⚠️ `session.prompt()` 是异步入队接口
在 `v2.5.1` 中，`client.session.prompt()` 把消息写入会话收件箱并拉起 Agent 后就会**立刻返回**入队记录（`SessionInboxUser`），**不会阻塞等待 AI 生成结束**。

要拿到最终的 AI 回复，有两种标准做法：
1. **脚本/批处理场景**：调 `client.experimental.session.wait({ sessionID })` 阻塞等待会话空闲，再用 `client.message.list({ sessionID })` 读取回复；
2. **交互/实时流场景**：同时订阅 `client.event.subscribe()` 接收流式文本与终态事件（见第 3 步）。
:::

```typescript
// 1. 创建会话
const session = await client.session.create({
  location: { directory: "/path/to/my-project" },
  title: "分析入口文件",
})

// 2. 发送提示词（可选 delivery: "steer" | "queue" 控制运行中插入或排队）
const queued = await client.session.prompt({
  sessionID: session.id,
  text: "读取 package.json，用 3 句话总结项目技术栈和脚本命令。",
})
console.log("已入队消息 ID:", queued.id)

// 3. 等待本次会话执行结束
await client.experimental.session.wait({ sessionID: session.id })

// 4. 倒序读取最新的助手消息（按 type: "assistant" 过滤）
const page = await client.message.list({
  sessionID: session.id,
  type: "assistant",
  order: "desc",
  limit: 1,
})

const assistant = page.data[0]
if (assistant && assistant.type === "assistant") {
  // 拼接助手输出中的文本片段
  const text = assistant.content
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("")

  console.log("AI 回复:\n", text)
  console.log(`费用: $${assistant.cost ?? 0}`)
  if (assistant.tokens) {
    console.log(`Token: 输入 ${assistant.tokens.input} / 输出 ${assistant.tokens.output}`)
  }
}
```

**为什么这样设计**：把「投递输入」和「等待完成 / 监听进度」拆开后，你的程序可以在 Agent 干活的同时继续处理审批、展示流式输出、按需调用 `session.interrupt()` 中断，或者用 `delivery: "steer"` 随时插话纠偏。

---

### 第 3 步：监听实时 SSE 事件流与自动审批权限

`client.event.subscribe()` 返回标准 `AsyncIterable<OpenCodeEvent>`。在 `@opencode/client` 内部，无论你同时开多少个 `subscribe()` 循环，底层都会**自动复用同一条共享 SSE 长连接**（每订阅者内存队列上限 `4096` 条，最后一个订阅者退出时自动断开底层连接）。

下面演示如何实时打印流式文本、记录工具调用，并在 Agent 触发只读权限询问时自动批准：

```typescript
const controller = new AbortController()

// 在后台启动事件监听
const streamTask = (async () => {
  for await (const event of client.event.subscribe({
    types: [
      "session.text.delta",
      "session.tool.called",
      "permission.asked",
      "session.execution.succeeded",
      "session.execution.failed",
      "session.execution.interrupted",
    ],
    signal: controller.signal,
    onActivity: () => {
      // 每次收到数据或 15 秒心跳帧都会触发，可用于自定义断流看门狗
    },
  })) {
    // 注意：即便传了 types 过滤，server.connected 也会始终透传，方便重连后重新同步状态
    if (event.type === "server.connected") {
      console.log("SSE 已连通，stream:", event.data.stream)
      continue
    }

    if (event.data.sessionID !== session.id) continue

    switch (event.type) {
      case "session.text.delta":
        process.stdout.write(event.data.delta)
        break

      case "session.tool.called":
        console.log(`\n[工具调用] id=${event.data.id}`)
        break

      case "permission.asked":
        // 自动放行只读工具权限，其余敏感操作拒绝或转人工确认
        if (event.data.action === "read" || event.data.action === "grep") {
          await client.permission.reply({
            sessionID: event.data.sessionID,
            requestID: event.data.id,
            decision: "always", // "once" | "always" | "reject"
          })
        } else {
          await client.permission.reply({
            sessionID: event.data.sessionID,
            requestID: event.data.id,
            decision: "reject",
            message: "自动化模式禁止非只读操作",
          })
        }
        break

      case "session.execution.succeeded":
        console.log("\n[执行完成]")
        controller.abort()
        break

      case "session.execution.failed":
        console.error("\n[执行失败]", event.data.error.message)
        controller.abort()
        break

      case "session.execution.interrupted":
        console.warn("\n[执行中断]", event.data.reason)
        controller.abort()
        break
    }
  }
})()

// 触发任务并等待事件循环结束
await client.session.prompt({
  sessionID: session.id,
  text: "列出 src 目录下所有导出函数并说明用途。",
})
await streamTask
```

常用高频事件速查：

| 事件 `type` | 触发时机 | 关键 `event.data` 字段 |
| --- | --- | --- |
| `server.connected` | SSE 连接建立后的首帧（总是透传） | `stream?` |
| `session.text.delta` | AI 回复的流式文本增量 | `sessionID`、`assistantMessageID`、`delta` |
| `session.reasoning.delta` | 思考/推理过程增量 | `sessionID`、`assistantMessageID`、`delta` |
| `session.tool.called` / `success` / `failed` | 工具调用触发、成功或失败 | `sessionID`、`id`、`input` / `content` / `error` |
| `permission.asked` | 产生待审批的权限请求 | `id`、`sessionID`、`action`、`resources` |
| `session.execution.started` / `succeeded` / `failed` / `interrupted` | 会话开始或到达终态 | `sessionID`（失败带 `error`，中断带 `reason`） |
| `session.status` / `session.idle` | 会话状态变更或空闲 | `sessionID`、`status` |

> 完整 107 种事件类型清单请参阅 [5.10b API 参考](./10b-sdk-reference#事件类型完整清单)。

---

### 第 4 步：文件、Git 与 Shell 快速操作

除了会话和消息，客户端也内置了工作区文件读取、Git 变更查询和非交互 Shell 执行接口：

```typescript
const location = { directory: "/path/to/my-project" }

// 1. 列出目录内容（返回 { location, data: FileSystemEntry[] }）
const entries = await client.file.list({ location, path: "src" })
console.log("src 下的条目:", entries.data.map((e) => `${e.type}:${e.path}`))

// 2. 模糊查找文件
const tsFiles = await client.file.find({ location, query: ".ts", type: "file", limit: 20 })
console.log("匹配到的文件:", tsFiles.data.map((e) => e.path))

// 3. 读取文件内容（返回 Uint8Array，自行按 UTF-8 解码或写盘）
const bytes = await client.file.read({ location, path: "package.json" })
const pkgText = new TextDecoder().decode(bytes)
console.log("package.json 长度:", pkgText.length)

// 4. 查询 Git 未提交文件状态（取代旧版 file.status()）
const gitStatus = await client.vcs.status({ location })
for (const item of gitStatus.data) {
  console.log(`${item.status}: ${item.file} (+${item.additions}/-${item.deletions})`)
}

// 5. 在工作目录执行非交互命令并读取输出
const proc = await client.shell.create({ location, command: "git rev-parse --short HEAD" })
const out = await client.shell.output({ location, id: proc.data.id })
console.log("当前提交:", out.data.output.trim())
```

---

## TypeScript 类型提示

`@opencode/client` 与 `@opencode/sdk` 均自带完整的 `.d.ts` 类型声明，不需要安装额外 `@types/*` 包。你可以直接按需导入客户端类型、领域数据模型和模块子接口类型：

```typescript
import type {
  // 客户端与配置类型
  OpenCodeClient,
  ClientOptions,
  RequestOptions,
  OpenCodeEvent,

  // 模块接口类型（适合拆分为独立函数传参）
  SessionApi,
  EventApi,
  ModelApi,

  // 核心业务数据类型
  SessionInfo,
  SessionMessageInfo,
  SessionMessageAssistant,
  SessionStructuredError,
  PermissionRequest,
  PermissionReply,
  AgentInfo,
  ModelInfo,
  ProviderInfo,
  McpServer,
  SkillInfo,
  FileDiffInfo,
} from "@opencode/client"
```

编写可复用的辅助函数时，可以直接用 `SessionApi` 或 `OpenCodeClient` 做参数类型约束，IDE 会对所有字段名和事件联合类型做自动补全和穷尽检查。

---

## 错误处理与资源释放

和旧版 v1 返回 `{ data, error }` 不同，OpenCode `v2.5.1` 的 Promise 客户端遵循标准 JavaScript 异常语义：**成功直接返回结果，失败一律抛出异常**。异常分为两类，都可以精准区分。

### 1. 区分传输层错误与服务端业务错误

- **客户端传输/协议层错误**：抛出 `ClientError` 实例，通过 `err.reason` 区分 5 种原因：

| `ClientError.reason` | 含义 | 常见原因 |
| --- | --- | --- |
| `"Transport"` | 网络或底层 `fetch` 失败 | 服务未启动、连接被拒、请求被 `AbortSignal` 取消 |
| `"UnexpectedStatus"` | 返回了未声明的 HTTP 状态码 | 反向代理 502/504 或服务端未捕获 500 |
| `"UnsupportedContentType"` | 响应头 `Content-Type` 不符预期 | 访问错路径返回了 HTML 页面，而非 JSON 或 `text/event-stream` |
| `"MalformedResponse"` | JSON 解析失败或响应体为空 | 代理截断响应或非合法 JSON |
| `"SseEventTooLarge"` | 单条 SSE 事件超过 16 MiB 缓冲上限 | 极端大消息或损坏帧 |

- **服务端声明的业务错误**：服务端返回带 `_tag` 的 JSON 错误体，客户端自动将其转换为标准 `Error` 并保留原字段，同时提供 46 个运行时类型守卫（如 `isUnauthorizedError`、`isSessionNotFoundError`、`isSessionBusyError`、`isInvalidRequestError`、`isPermissionNotFoundError` 等）：

```typescript
import {
  ClientError,
  isInvalidRequestError,
  isSessionBusyError,
  isSessionNotFoundError,
  isUnauthorizedError,
} from "@opencode/client"

try {
  await client.session.get({ sessionID: "ses_not_exists" })
} catch (error) {
  if (isSessionNotFoundError(error)) {
    console.error(`会话不存在: ${error.sessionID}`)
  } else if (isUnauthorizedError(error)) {
    console.error("认证失败，请检查 OPENCODE_PASSWORD")
  } else if (isSessionBusyError(error)) {
    console.error("会话正在执行中，请等待空闲或先中断")
  } else if (isInvalidRequestError(error)) {
    console.error(`请求参数校验不通过: ${error.message}`)
  } else if (error instanceof ClientError) {
    console.error(`客户端通信异常 [${error.reason}]: ${error.message}`)
  } else {
    throw error
  }
}
```

### 2. 请求超时与取消（`RequestOptions`）

每个 API 方法都支持可选的第二个参数 `RequestOptions`，可以为单次请求设置超时信号或临时请求头：

```typescript
// 给单次查询加 5 秒超时，并临时覆盖工作目录头
const agents = await client.agent.list(undefined, {
  signal: AbortSignal.timeout(5_000),
  headers: { "x-opencode-directory": "/path/to/another-repo" },
})
```

### 3. 资源释放（防止进程挂起）

写自动化脚本时，最容易忽略的两个收尾动作：

1. **退出 SSE 事件流**：始终给 `event.subscribe({ signal: controller.signal })` 传入 `AbortController`，任务完成后调用 `controller.abort()`，让底层长连接立刻断开。
2. **关闭嵌入式宿主**：使用 `@opencode/sdk` 时，宿主内部维护了数据库、后台自动化调度器与插件作用域，必须用 `await using opencode = await OpenCode.create()` 或在 `finally` 中执行 `await opencode.close()`，否则脚本结束后 Node/Bun 进程不会自动退出。

---

## 实战示例：批量 TypeScript 代码审查

下面这个完整脚本用 `@opencode/sdk` 在进程内拉起嵌入式 OpenCode，扫描指定目录的 `.ts` 文件，实时流式输出审查意见，只放行 `read` / `grep` / `glob` 只读权限，最后打印总费用并释放所有资源：

```typescript
import { OpenCode } from "@opencode/sdk"
import { ClientError, isSessionBusyError } from "@opencode/client"

async function batchCodeReview(projectDir: string, subdir = "src") {
  await using opencode = await OpenCode.create({
    log: {
      level: "error",
      emit: (entry) => console.error(`[sdk:${entry.level}]`, entry.message),
    },
  })

  // 1. 查找目标目录下的 TypeScript 文件
  const found = await opencode.file.find({
    location: { directory: projectDir },
    query: `${subdir}/`,
    type: "file",
    limit: 20,
  })
  const tsFiles = found.data.map((item) => item.path).filter((p) => p.endsWith(".ts"))

  if (tsFiles.length === 0) {
    console.log(`在 ${subdir}/ 下未找到 .ts 文件`)
    return
  }
  console.log(`找到 ${tsFiles.length} 个 TypeScript 文件，准备开始审查...`)

  // 2. 创建只读审查会话（显式指定 plan Agent）
  const session = await opencode.sessions.create({
    location: { directory: projectDir },
    title: `批量代码审查 - ${subdir}`,
    agent: "plan",
  })

  // 3. 后台监听流式输出与权限请求
  const controller = new AbortController()
  const watcher = (async () => {
    for await (const event of opencode.events.subscribe({
      types: ["session.text.delta", "permission.asked", "session.execution.failed"],
      signal: controller.signal,
    })) {
      if (event.type === "server.connected") continue
      if (event.data.sessionID !== session.id) continue

      if (event.type === "session.text.delta") {
        process.stdout.write(event.data.delta)
      } else if (event.type === "permission.asked") {
        const allowReadOnly = ["read", "grep", "glob"].includes(event.data.action)
        await opencode.permission.reply({
          sessionID: session.id,
          requestID: event.data.id,
          decision: allowReadOnly ? "always" : "reject",
          message: allowReadOnly ? undefined : "代码审查脚本仅允许只读检查",
        })
      } else if (event.type === "session.execution.failed") {
        console.error("\n[模型执行失败]", event.data.error.message)
      }
    }
  })().catch((err) => {
    if (!(err instanceof ClientError && err.reason === "Transport")) console.error(err)
  })

  try {
    // 4. 逐个文件提交审查提示并等待当前轮次结束
    for (const file of tsFiles) {
      console.log(`\n\n=== 审查文件: ${file} ===\n`)
      await opencode.sessions.prompt({
        sessionID: session.id,
        text: `请阅读 ${file}，指出潜在 Bug、未处理异常和类型安全风险，按严重程度列出简洁改进建议，不要修改任何文件。`,
      })
      await opencode.experimental.session.wait({ sessionID: session.id })
    }
  } catch (error) {
    if (isSessionBusyError(error)) {
      console.error("上一轮审查尚未结束")
    } else {
      throw error
    }
  } finally {
    controller.abort()
    await watcher
  }

  // 5. 读取会话累计消耗统计
  const summary = await opencode.sessions.get({ sessionID: session.id })
  console.log("\n\n=== 审查完成 ===")
  console.log(`总费用: $${summary.cost.toFixed(4)}`)
  console.log(
    `总 Token: 输入 ${summary.tokens.input} / 输出 ${summary.tokens.output} / 缓存命中 ${summary.tokens.cache.read}`,
  )
}

await batchCodeReview(process.cwd(), "src")
```

---

## 从 v1 `@opencode-ai/sdk` 迁移到 v2.5.1

如果你手里有早期 v1 代码，对照下面这张表就能快速完成迁移：

| 维度 | 旧版 v1（`@opencode-ai/sdk`，已废弃） | `v2.5.1` 正确写法 |
| --- | --- | --- |
| 远程客户端 | `createOpencodeClient({ baseUrl, directory })` | `import { OpenCode } from "@opencode/client"` → `OpenCode.make({ baseUrl, headers })` |
| 自动启停本机服务 | `createOpencode({ port, config })` | `import { ensure, headers } from "@opencode/client/service"`，或进程内嵌入 `await OpenCode.create()` |
| 进程内嵌入 | 无（只能拉外部子进程） | `import { OpenCode } from "@opencode/sdk"` → `await OpenCode.create()` + `await opencode.close()` |
| 启动 TUI | `createOpencodeTui(...)` | 已从 SDK 移除；终端交互请直接用 CLI `opencode` |
| 参数结构 | 嵌套 `{ path, query, body }` | 全部平铺传参，如 `client.session.get({ sessionID })` |
| 返回值与错误 | 返回 `{ data, error }`，需配 `throwOnError` | 成功直接返回数据（单资源自动解包），失败统一抛 `ClientError` 或带 `_tag` 的业务错误 |
| 发送消息 | `session.prompt()` 同步等待 AI 回复 | `session.prompt()` 异步入队立即返回；配合 `experimental.session.wait()` 或 `event.subscribe()` |
| 读取消息历史 | `client.session.messages({ path: { id } })` | `client.message.list({ sessionID, limit?, order?, cursor?, type? })` |
| 删除/中断会话 | `session.delete()` / `session.abort()` | `session.remove()` / `session.interrupt()` |
| 权限审批 | `postSessionIdPermissionsPermissionId({ body: { response } })` | `client.permission.reply({ sessionID, requestID, decision })` |
| 文件与 Git 状态 | `find.files()`、`file.status()` | `file.find()`、`vcs.status()` |
| Shell 工具与权限名 | 旧工具名已废弃 | 工具与权限动作统一为 `shell`（非交互执行模块 `client.shell.*`） |
| 认证管理模块 | `client.auth.*` | 拆分为 `client.integration.*`（登录流程）与 `client.credential.*`（凭据管理） |

---

## 检查点 ✅

- [ ] 分清何时安装 `@opencode/client`（连远端/本机服务）与 `@opencode/sdk`（进程内零端口嵌入）
- [ ] 成功调用 `client.server.info()` 或 `await OpenCode.create()` 并拿到版本号
- [ ] 跑通「`session.create` → `session.prompt` → `experimental.session.wait` → `message.list`」完整链路
- [ ] 知道如何用 `event.subscribe({ types, signal })` 流式接收文本并在 `permission.asked` 里传入 `decision`
- [ ] 学会用 `ClientError` 和 `isSessionNotFoundError` 等守卫区分网络错误与业务错误，并记得关闭宿主和事件流

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| `ClientError: Transport` 连接被拒 | 目标 `opencode serve` 没启动或端口不对 | 先运行 `opencode serve`，本机脚本改用 `@opencode/client/service` 的 `ensure()`，或改用 `@opencode/sdk` |
| `UnauthorizedError`（401） | `v2.5.1` 服务端强制 Basic Auth，漏传或密码不对 | 传入 `headers: { authorization: "Basic " + ... }`，用户名固定为 `opencode` |
| `session.prompt()` 立刻返回，看不到 AI 回复 | `prompt` 是异步入队接口，不阻塞等生成 | 紧接着调 `experimental.session.wait({ sessionID })` 或通过 `event.subscribe()` 监听终态 |
| `ClientError: UnsupportedContentType` | 请求打到了非 `/api/*` 路径（落入 Web 前端返回 HTML） | 确认 `baseUrl` 指向正确根地址，不要手拼旧版 v1 路径 |
| 用 `@opencode/sdk` 跑完脚本后进程不退出 | 未释放内存宿主里的后台调度器和数据库句柄 | 使用 `await using opencode = await OpenCode.create()` 或在 `finally` 里 `await opencode.close()` |
| 在 `@opencode/sdk` 上调 `opencode.session` 看到废弃提示 | `session` / `event` 单数别名计划在下个 minor 移除 | 改用复数属性 `opencode.sessions` 和 `opencode.events` |
| `file.read()` 返回乱码或对象而非字符串 | `file.read()` 返回二进制 `Uint8Array` | 文本文件用 `new TextDecoder().decode(bytes)` 转为字符串 |

---

## 本课小结

你学会了：

1. **双包分工**：`@opencode/client` 负责零 Effect 依赖的远程 HTTP/SSE 通信，`@opencode/sdk` 负责进程内零端口嵌入式运行
2. **三种接入姿势**：`OpenCode.make({ baseUrl, headers })` 直连、`@opencode/client/service` 的 `ensure()` 自动发现拉起、`await OpenCode.create()` 进程内嵌入
3. **核心工作流**：平铺参数创建会话 → 异步 `prompt` + `wait` / `event.subscribe` 监听增量与权限 → `message.list` 读回复与费用
4. **工程化收尾**：用 `ClientError` + `isXxxError` 守卫处理异常，用 `AbortController` 退出 SSE，用 `await using` / `close()` 回收嵌入式宿主

---

## 相关资源

- [5.10b API 参考](./10b-sdk-reference) - `@opencode/client` 全量 28 个模块与 107 种事件类型速查手册
- [5.10c SDK V2](./10c-sdk-v2) - `@opencode/sdk` 深度架构、`instances` 会话级插件隔离、Workerd 与 `@opencode/ai` 直调
- [5.9a 远程模式基础](./09a-remote-basics) - 启动 `opencode serve`、后台服务与鉴权配置
- [5.9b HTTP API 参考](./09b-remote-api) - 底层 `/api/*` 端点与 `opencode api` CLI 调试
- [5.12a 插件基础](./12a-plugins-basics) - 为嵌入式宿主编写自定义插件

---

## 下一课预告

> 下一课我们进入 **[5.10b API 参考](./10b-sdk-reference)**。
>
> 你会学到：
> - `@opencode/client` 全部 28 个顶层模块（含 207 个稳定与实验性端点方法）的签名与返回值速查
> - `session`、`permission`、`model`、`provider`、`mcp`、`skill`、`worktree`、`vcs`、`experimental.automation` 等模块的实战写法
> - 全部 107 种实时事件类型清单与核心 TypeScript 类型定义

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `@opencode/client` 包信息与公开导出清单 | [`packages/client/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/package.json#L1-L28) | 1-28 |
| `@opencode/client` Promise 根导出（`OpenCode`、类型别名、`OpenCodeClient`） | [`packages/client/src/promise/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/index.ts#L1-L29) | 1-29 |
| `OpenCode.make()` 包装共享 `event` 与强类型 `rpc` | [`packages/client/src/promise/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/client.ts#L1-L18) | 1-18 |
| `ClientOptions`、`RequestOptions`、请求与 SSE 错误处理实现 | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client.ts#L404-L552) | 404-552 |
| `ClientError` 与 5 种 `ClientErrorReason` | [`packages/client/src/promise/generated/client-error.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client-error.ts#L1-L17) | 1-17 |
| 共享 SSE 订阅器（4096 队列上限、`server.connected` 透传） | [`packages/client/src/shared-events.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/shared-events.ts#L1-L164) | 1-164 |
| `@opencode/client/service` 本机后台服务发现与拉起 | [`packages/client/src/promise/service.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/service.ts#L18-L108) | 18-108 |
| 本机服务 Basic Auth 头生成 `headers(endpoint)` | [`packages/client/src/service-probe.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/service-probe.ts#L95-L102) | 95-102 |
| `@opencode/sdk` 包信息与导出路径 | [`packages/sdk/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/sdk/package.json#L1-L25) | 1-25 |
| `@opencode/sdk` `OpenCode.create()`、`CreateOptions` 与 `Interface`（`sessions`/`events`/`close`） | [`packages/sdk/src/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/sdk/src/opencode.ts#L1-L42) | 1-42 |
| 嵌入式宿主 `AppOptions`（`database`/`config`/`events`/`fetch`） | [`packages/server/src/options.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/options.ts#L8-L55) | 8-55 |
| 服务端声明的业务错误类型与 `isXxxError` 运行时守卫 | [`packages/client/src/promise/generated/types.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/types.ts#L3553-L3903) | 3553-3903 |
| 内置 Shell 工具名与权限动作 `shell` | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L35) | 33-35；[`permissions.ts:40-46`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/shell/permissions.ts#L40-L46) |

**关键导出**：
- `OpenCode.make(options)`（`@opencode/client`）：构造基于 `fetch` 的远程客户端
- `ensure()` / `discover()` / `headers()` / `stop()`（`@opencode/client/service`）：管理本机后台服务连接
- `OpenCode.create(options)`（`@opencode/sdk`）：创建内存嵌入式宿主，支持 `close()` 与 `Symbol.asyncDispose`
- `ClientError` 与 `isSessionNotFoundError()` 等守卫：区分传输层与服务端业务层错误

</details>
