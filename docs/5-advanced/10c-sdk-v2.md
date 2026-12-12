---
title: "OpenCode v2 SDK、Client 与 @opencode/ai 完整指南 | OpenCode 教程"
subtitle: OpenCode v2 SDK、Client 与 @opencode/ai 完整指南
course: OpenCode 中文实战课
stage: 第五阶段
lesson: "5.10c"
duration: 30 分钟
practice: 40 分钟
level: 进阶
description: 学习 OpenCode v2.5.1 三大核心包：进程内宿主 @opencode/sdk、公开远程客户端 @opencode/client，以及 v2.2.0 起默认 Promise 化的 @opencode/ai，涵盖图像与决策生成 API 及 v1 迁移要点。
tags:
  - SDK
  - Client
  - AI SDK
  - V2
  - API
prerequisite:
  - 5.10a SDK 基础
  - 5.10b API 参考
---

# 5.10c SDK V2：OpenCode v2 编程生态全解

> **一句话总结**：OpenCode v2 把编程能力拆成了三个边界清晰的公开包：`@opencode/sdk` 负责进程内嵌入完整运行时，`@opencode/client` 负责远程 HTTP 通信，`@opencode/ai` 负责直连多厂商模型，三者的根入口已统一为 Promise-first API。

::: warning ⚠️ 版本边界（重要）
早期的 `v1.x` 使用 `@opencode-ai/sdk` 与 `@opencode-ai/sdk/v2` 两套并存入口，并把接口拆成 `client.session` 和 `client.v2.session` 两层。OpenCode v2 已彻底重构包结构、作用域（改为 `@opencode/*`）与 HTTP 契约。

本章固定以 OpenCode **`v2.5.1`** 源码为准：
- `@opencode/ai` 根入口自 **`v2.2.0`** 起改为 Promise API，Effect API 移至 `@opencode/ai/effect`，同时移除了 `@opencode/ai/promise` 与通配符子路径导出（`./*`）。
- `@opencode/client` 已成为公开包，不再是内部私有包。
- 旧版 v1 用法仅用于维护遗留集成，参见 [5.10a SDK 基础](./10a-sdk-basics) 与 [5.10b API 参考](./10b-sdk-reference)。
:::

---

## 学完你能做什么

- 分清 `@opencode/sdk`、`@opencode/client` 和 `@opencode/ai` 各自的职责与选型边界
- 用 `@opencode/sdk` 在 Node / Bun 进程内零网络开销地嵌入 OpenCode，并配置按会话隔离的插件实例
- 用 `@opencode/client` 连接本地后台服务或远程 OpenCode Server，完成会话、权限与事件流操作
- 掌握 `@opencode/ai`（Promise 根入口）与 `@opencode/ai/effect`（Effect 子入口）的正确导入方式
- 调用实验性图像生成（`image`）与决策生成（`decisions`）API
- 把旧版 `@opencode-ai/sdk/v2` 与旧版 `@opencode/ai` 代码平滑迁移到 `v2.5.1`

---

## 一张图看懂 v2 三大核心包

如果你以前用过 `v1.x` 的 `@opencode-ai/sdk/v2`，最容易懵的地方是包名变了、职责也拆清楚了。现在三者各自管一摊事，没有功能重叠：

```text
你的应用代码
├── 想在进程内直接跑完整 OpenCode（无端口、无网络跳数）
│     └─► @opencode/sdk              （Promise 根入口 / ./effect / ./workerd）
│
├── 想通过 HTTP/SSE 连本地后台服务或远程 OpenCode Server
│     └─► @opencode/client           （Promise 根入口 / ./service / ./effect / ./solid）
│
└── 想绕过会话与代理循环，直接按 Schema 调用各厂商大模型
      └─► @opencode/ai               （Promise 根入口 / ./effect / ./providers）
```

| 包名 | 定位 | 根入口（`.`）风格 | Effect 入口 | 典型场景 |
|------|------|------------------|------------|---------|
| `@opencode/sdk` | 进程内嵌入式 Host | Promise | `@opencode/sdk/effect` | CI/CD 脚本、服务端内嵌 Agent、Cloudflare Durable Object |
| `@opencode/client` | 远程 HTTP/SSE 客户端 | Promise（零 Effect 依赖） | `@opencode/client/effect` | Web/Desktop 前端、自定义 CLI、连接远程 `opencode serve` |
| `@opencode/ai` | Schema-first 模型调用层 | Promise（`v2.2.0` 起） | `@opencode/ai/effect` | 单次文本/结构化输出、自定义工具循环、图像/决策/向量直调 |

::: info 🤔 为什么三者根入口都统一成了 Promise？
OpenCode 内部用 Effect 编写核心运行时，但绝大多数外部脚本、Web 应用和自动化集成都是普通 `async/await` 项目。自 `v2.2.0` 调整 `@opencode/ai` 后，三个包的根入口全部是标准 Promise 和 `AsyncIterable`，不需要引入 Effect 就能直接用；如果你本身在写 Effect 工程，只需在包名后加 `/effect` 即可拿到零适配损耗的原生 Effect API。
:::

---

## 1. `@opencode/ai`：v2.2.0 入口重构与多模态直调

### v2.2.0 破坏性变更一览

在 `v2.1.x` 及更早版本中，`@opencode/ai` 根入口导出的是 Effect API，Promise 版本放在 `@opencode/ai/promise`，并且 `package.json` 暴露了宽泛的 `./*` 通配符导出。自 **`v2.2.0`** 起，导出契约收紧为显式清单：

| 变更点 | 旧写法（v2.1.x 及之前） | v2.5.1 正确写法 |
|--------|------------------------|----------------|
| Promise API | `import { ai } from "@opencode/ai/promise"` | `import { ai } from "@opencode/ai"` |
| Effect API | `import { ai, AI } from "@opencode/ai"` | `import { ai, AI } from "@opencode/ai/effect"` |
| 内部/任意子路径 | `@opencode/ai/xxx`（依赖 `./*` 通配符） | ❌ 已移除；只能使用 `package.json` 显式导出的子路径 |
| Provider 导入 | 混用内部路径 | `import { openai } from "@opencode/ai/providers"` 或 `@opencode/ai/providers/<name>` |

`v2.5.1` 的 `packages/ai/package.json` 显式公开了这些核心子路径：

- `.`：Promise-first API（`ai`、`AI.make`、`tool`、`Media`、`Api`、`Provider`、`AIError`、`Message` 等）
- `./effect`：Effect-native API（同构 `ai`、`AI` Layer、`tool`、`ToolRuntime` 等）
- `./providers` 及 `./providers/<provider>[/<capability>]`：各模型厂商与细分能力入口（如 `./providers/openai/images`、`./providers/openai/decisions`、`./providers/anthropic`）
- `./apis`、`./testing`、`./experimental`（`Extraction` 与 `Realtime`）、`./internal`

### Promise 根入口基础用法

默认导出的 `ai` 单例直接基于 `globalThis.fetch` 运行，不需要手动创建或销毁运行时。`ai.file` 和 `ai.write` 在首次调用时按需加载 `node:fs/promises`，不用额外配置 Effect `FileSystem`：

```typescript
import { ai, AI, AIError, Message } from "@opencode/ai"
import { openai } from "@opencode/ai/providers"

const provider = openai({ apiKey: process.env.OPENAI_API_KEY })
const model = provider.model("gpt-4o-mini")

// 1. 直接取文本（遇到长度截断或内容审核会抛出 AIError）
const answer = await ai.text({ model, prompt: "用一句话介绍 OpenCode。" })
console.log(answer)

// 2. 获取完整响应（含 message、usage、finish）
const response = await ai.generate({ model, prompt: "列出 3 个重构原则。" })
console.log(Message.text(response.message), response.usage?.totalTokens, response.finish.reason)

// 3. 流式输出（AsyncIterable<StreamEvent>）
for await (const event of ai.stream({ model, prompt: "写一段快排伪代码。" })) {
  if (event.type === "text-delta") process.stdout.write(event.text)
}

// 4. 需要自定义 fetch 或统一请求中间件时，用 AI.make 建独立实例
const custom = AI.make({
  middleware: async (request, next) => {
    request.headers.set("x-team", "platform")
    return next(request)
  },
})
try {
  await custom.text({ model, prompt: "Ping" })
} finally {
  await custom.dispose()
}
```

### Effect 子入口用法（`@opencode/ai/effect`）

Effect 项目把导入路径切到 `@opencode/ai/effect`，方法和命名空间与 Promise 版保持一致，只是返回 `Effect` 和 `Stream`：

```typescript
import { Effect } from "effect"
import { ai, AI, Message } from "@opencode/ai/effect"
import { openai } from "@opencode/ai/providers"

const provider = openai({ apiKey: process.env.OPENAI_API_KEY })

const program = Effect.gen(function* () {
  const response = yield* ai.generate({
    model: provider.model("gpt-4o-mini"),
    system: "回答保持简洁。",
    prompt: "解释 Prompt Cache 的作用。",
    maxTokens: 120,
  })
  console.log(Message.text(response.message))
})

await Effect.runPromise(program.pipe(Effect.provide(AI.fetchLayer)))
```

---

## 2. `@opencode/sdk`：进程内嵌入式 Host

`@opencode/sdk` 直接在当前进程内存中运行 OpenCode Server 的完整 HTTP 路由图，**不会监听本地端口，也没有任何网络开销**。它的值、错误类型（`ClientError`）、请求参数与 `AsyncIterable` 事件流都和 `@opencode/client` 保持一致。

### 导出路径一览

| 导入路径 | 用途 |
|---------|------|
| `@opencode/sdk` | Promise 嵌入式 Host（`OpenCode.create`、`Tool`、`ClientError`、`OpenCodeEvent`） |
| `@opencode/sdk/effect` | Effect 原生嵌入式 Host（`OpenCode.create`、`OpenCode.layer`、`WorkspaceDriver` 等） |
| `@opencode/sdk/environment` / `/effect` | 自定义执行环境驱动（文件、命令执行隔离） |
| `@opencode/sdk/workerd` / `/effect` | Cloudflare Durable Object 专用运行时（`OpenCodeWorkerd.create`、`fetch`、`alarm`） |

### 基础调用方式

```typescript
import { OpenCode } from "@opencode/sdk"

// 支持显式 await using 自动回收，也可以在 finally 中调用 await opencode.close()
await using opencode = await OpenCode.create({
  database: { path: "./sessions.db" }, // 省略时默认使用内存数据库 :memory:
  log: {
    level: "warn",
    emit: (entry) => console.error(entry.message, entry.attributes, entry.cause),
  },
})

// 创建会话：推荐用 opencode.sessions（旧别名 opencode.session 已废弃）
const session = await opencode.sessions.create({
  location: { directory: "/path/to/my-project" },
  title: "自动代码巡检",
})

// 发送提示词（平铺参数，不再嵌套 body）
await opencode.sessions.prompt({
  sessionID: session.id,
  text: "检查 src/ 目录下是否有未处理的 Promise 异常。",
})

// 等待会话空闲
await opencode.experimental.session.wait({ sessionID: session.id })
```

::: tip 🔌 动态注册插件与按会话隔离插件
- **全局宿主插件**：创建时通过 `OpenCode.create({ plugins: [myPlugin] })` 传入 Promise 插件，或创建后调用 `await opencode.plugin(myPlugin)` 注册（注意 `opencode.plugin` 既可直接作为函数注册插件，也保留了 `list` / `check` / `update` / `gui` 方法）。
- **按会话选择插件（`instances`）**：如果同一个工作目录要同时服务多个外部线程或租户（如不同 Slack 线程），可以传入 `instances: { key(session), configure(key) }`。`key` 必须同步从 `session.metadata` 提取稳定标识，`configure` 在缓存未命中时按 `(key, location)` 构建专属插件集合，重启后也能根据持久化数据库自动重建。
:::

### Cloudflare Workerd 嵌入式入口

在 Cloudflare Durable Object 中，应当用 `@opencode/sdk/workerd` 为每个 DO 实例持有一个常驻宿主，不要每次请求重新创建：

```typescript
import { OpenCodeWorkerd } from "@opencode/sdk/workerd"
import myPlugin from "./my-plugin"

export class OpenCodeDO {
  private readonly opencode: Promise<OpenCodeWorkerd.Interface>

  constructor(state: DurableObjectState) {
    this.opencode = state.blockConcurrencyWhile(() =>
      OpenCodeWorkerd.create({
        storage: state.storage,
        config: { default_agent: "build" },
        plugins: [myPlugin],
      }),
    )
  }

  async fetch() {
    const opencode = await this.opencode
    return Response.json(await opencode.server.info())
  }

  async alarm() {
    const opencode = await this.opencode
    await opencode.alarm()
  }
}
```

---

## 3. `@opencode/client`：公开的远程 HTTP 客户端

和早期版本不同，`@opencode/client` 在 `v2.5.1` 中已经是**公开包**，直接从 OpenCode 权威的 Effect `HttpApi` 契约代码生成。所有端点统一在 `/api/*` 下，**不再存在旧版 `client.session` 与 `client.v2.session` 的两层割裂**。

### 导出路径一览

| 导入路径 | 特点与用途 |
|---------|-----------|
| `@opencode/client`（同 `./promise`） | 零 Effect 运行时依赖的 Promise 客户端，基于 `fetch`，导出 `OpenCode.make`、`ClientError`、`OpenCodeEvent` |
| `@opencode/client/service` | 本地后台服务发现与托管（`discover`、`ensure`、`stop`、`headers`），不依赖 Effect |
| `@opencode/client/effect` | Effect 原生 HTTP 客户端，重新导出 `@opencode/schema` 规范类型（`Session.ID`、`Location.Ref`、`Prompt` 等），支持浏览器打包 |
| `@opencode/client/solid` | SolidJS 响应式连接与数据状态绑定（Desktop / Web UI 使用） |
| `@opencode/client/mcp` | MCP 客户端辅助能力 |

### 创建远程客户端

你可以直接连指定的 `baseUrl`，也可以用 `@opencode/client/service` 自动发现或拉起本机后台 `opencode serve --service`：

```typescript
import { OpenCode } from "@opencode/client"
import { ensure, headers } from "@opencode/client/service"

// 方式 A：连接已知远程/本地服务地址
const remote = OpenCode.make({
  baseUrl: "http://localhost:4096",
  headers: { authorization: "Basic ..." }, // 可选：开启鉴权时传入
})

// 方式 B：自动复用或启动本机后台服务
const endpoint = await ensure()
const local = OpenCode.make({
  baseUrl: endpoint.url,
  headers: headers(endpoint),
})
```

### 核心命名空间速查

`OpenCode.make(...)` 返回的客户端覆盖了 OpenCode Server 的全部标准 HTTP 分组，常用模块如下：

| 模块 | 代表方法 | 说明 |
|------|---------|------|
| `session` | `list` / `create` / `get` / `remove` / `fork` / `prompt` / `command` / `synthetic` / `shell` / `compact` / `interrupt` / `switchModel` / `switchAgent` / `context` / `diff` / `revert.*` / `inbox.*` / `form.*` | 会话完整生命周期与控制（全部平级，无需 `v2.` 前缀） |
| `message` | `list({ sessionID, limit?, order?, cursor?, type? })` | 游标分页读取会话消息历史 |
| `permission` | `request.list` / `list` / `get` / `reply` / `saved.*` | 权限查询、审批响应与持久白名单管理 |
| `event` | `subscribe({ types? })` | 共享 SSE 事件流（`AsyncIterable<OpenCodeEvent>`） |
| `plugin` | `list` / `gui` / `check` / `update` | 查询运行中插件、检查与触发包插件更新 |
| `worktree` | `list` / `create` / `remove` / `refresh` | Git Worktree 管理（日常工作流见 [5.25 Git Worktree](./25-git-worktree)） |
| `experimental` | `session.*` / `generate.*` / `voice.*` / `mcp.*` / `file.*` / `config.*` / `usage.*` | 实验性能力集合（含 `wait`、动态指令条目、图像/视频/决策生成等） |
| 其余基础域 | `server`、`location`、`agent`、`model`、`provider`、`integration`、`mcp`、`credential`、`project`、`form`、`file`、`command`、`skill`、`rpc`、`pty`、`shell`、`reference`、`vcs`、`websearch`、`config` | 对应服务器配置与工作区能力 |

::: warning ⚠️ 注意已废弃的顶层别名
在 `v2.5.1` 的生成客户端中，顶层 `client.generate.*`、`client.voice.*` 以及 `client.session.wait`、`client.session.instructions` 仅保留为 `@deprecated` 兼容别名，源码已明确标注将在下个 minor 版本移除。新代码请统一通过 `client.experimental.*` 调用（例如 `client.experimental.session.wait`、`client.experimental.generate.image`）。
:::

### 权限审批与表单交互（v2.5.1 字段校准）

旧版 `v1` 把权限回复字段写过 `response` 或 `reply`，在 `v2.5.1` 中统一为 **`decision`**，并且需要同时传入 `sessionID` 和 `requestID`：

```typescript
// 查询某工作目录下所有待处理权限请求
const pending = await local.permission.request.list({
  location: { directory: "/path/to/my-project" },
})

for (const req of pending.data) {
  console.log(`[${req.sessionID}] ${req.action}: ${req.resources.join(", ")}`)

  // 响应权限请求：decision 取值 "once" | "always" | "reject"
  if (req.action === "read") {
    await local.permission.reply({
      sessionID: req.sessionID,
      requestID: req.id,
      decision: "always",
    })
  }
}
```

---

## 4. 实验性生成 API 概述：图像与决策生成

OpenCode `v2.5.1` 同时在 **Server/Client 侧**（`client.experimental.generate.*`）和 **模型直连侧**（`@opencode/ai`）提供了无状态生成能力，不创建会话、不污染历史、也不运行工具循环：

- **走 `client.experimental.generate.*`（或 `opencode.experimental.generate.*`）**：直接复用 OpenCode Server 已经配好的 Provider 凭据、模型目录与企业策略。
- **走 `@opencode/ai`**：应用自行管理 API Key，脱离 OpenCode Server 独立调用厂商接口。

### 图像生成（Image Generation）

#### 方式 A：通过 `@opencode/client` / `@opencode/sdk`

`POST /api/experimental/generate/image` 接受 `model`、`prompt`，以及可选的参考图/编辑底图 `images`、数量 `n`、宽高比 `aspect` 和清晰度档位 `resolution`（`"1K" | "2K" | "4K"` 等）：

```typescript
import { writeFile } from "node:fs/promises"

const result = await local.experimental.generate.image({
  model: { providerID: "openai", id: "gpt-image-2" },
  prompt: "一座海边灯塔的扁平矢量插画，清爽蓝白配色",
  aspect: "16:9",
  resolution: "1K",
  n: 1,
})

// 返回 { images: [{ type: "image", data: base64, mime, name? }], cost?, tokens?, native? }
const first = result.images[0]
if (first) {
  await writeFile("./lighthouse.png", Buffer.from(first.data, "base64"))
}
```

#### 方式 B：通过 `@opencode/ai` 直调

```typescript
import { ai } from "@opencode/ai"
import { openai } from "@opencode/ai/providers"

const provider = openai({ apiKey: process.env.OPENAI_API_KEY })

const generated = await ai.image.generate({
  model: provider.image("gpt-image-2"),
  prompt: "A robot tending a rooftop garden",
  aspect: "1:1",
  resolution: "1K",
})

// 直接把返回的 Media.Asset 写入文件，也支持 ai.bytes / ai.base64 / ai.dataUrl
await ai.write(generated.images[0], "./garden.png")
```

> 同命名空间下还有文本生成 `experimental.generate.text` 和异步视频生成 `experimental.generate.video.create` / `.get`（视频生成接口目前仅限服务端与客户端，插件上下文中的 `ctx.experimental.generate` 不含 `video`）。

### 决策生成（Decisions Generation）

做工单分流、内容审核或风险评分时，传统做法是让聊天模型输出 JSON 再手工解析，既不稳定也拿不到各选项的概率。OpenCode `v2.5.1` 专门提供了**决策生成 API**，针对同一份输入（支持 `text`、`json` 和图片等媒体部件）一次性回答三类强类型问题：

| 问题类型（`type`） | 回答内容 | 典型场景 |
|-------------------|---------|---------|
| `predicate` | 是/否判断的概率值 `probability`（0-1），可用 `criteria: { true, false }` 明确边界 | 是否要求退款、是否含敏感信息 |
| `choice` | 选中的 `choice` 及每个选项的 `probabilities` | 工单分派给哪个部门、意图分类 |
| `score` | 有序等级 `levels` 上的得分 `score`、各档概率与置信度 `confidence` | 紧急程度分级、内容质量打分 |

#### 方式 A：通过 `@opencode/client` / `@opencode/sdk`

```typescript
const decision = await local.experimental.generate.decisions({
  model: { providerID: "opencode", id: "jev-1.14" },
  input: [
    { type: "text", text: "订单被重复扣款两次，请尽快退还多收的费用。" },
    { type: "json", value: { orderId: "ORD-9021", amount: 199 } },
  ],
  questions: [
    {
      name: "refund",
      type: "predicate",
      instructions: "用户是否在申请退款？",
    },
    {
      name: "department",
      type: "choice",
      instructions: "应转交哪个团队处理？",
      choices: [
        { value: "billing", description: "账单与退款" },
        { value: "technical", description: "技术故障" },
      ],
    },
    {
      name: "urgency",
      type: "score",
      instructions: "问题紧急程度如何？",
      levels: [
        { label: "可排队处理" },
        { label: "需尽快响应" },
        { label: "阻断营收，立即处理" },
      ],
    },
  ],
})

// answers 按 questions 顺序返回
for (const ans of decision.answers) {
  console.log(ans.name, ans.type, ans)
}
```

#### 方式 B：通过 `@opencode/ai` 直调

```typescript
import { ai } from "@opencode/ai"
import { opencode } from "@opencode/ai/providers"

const response = await ai.decision.generate({
  model: opencode({ apiKey: process.env.OPENCODE_API_KEY }).decision("jev-1.14"),
  input: [{ type: "text", text: "I was charged twice. Please refund the duplicate payment." }],
  questions: [
    { name: "refund", type: "predicate", instructions: "Is the customer asking for a refund?" },
  ],
})

console.log(response.answers)
```

---

## 完整示例：用 `@opencode/sdk` 写一个进程内自动化助手

下面这个例子展示如何用 `@opencode/sdk` 在单个脚本里完成「拉起嵌入宿主 → 建会话 → 发任务 → 自动批准只读权限 → 等待完成 → 读取费用与回复」的完整闭环：

```typescript
import { OpenCode } from "@opencode/sdk"

async function runTask(directory: string, task: string) {
  await using opencode = await OpenCode.create()

  // 1. 创建会话
  const session = await opencode.sessions.create({
    location: { directory },
    title: task.slice(0, 50),
    agent: "build",
  })

  // 2. 订阅权限询问事件，自动放行只读操作
  const controller = new AbortController()
  const watcher = (async () => {
    for await (const event of opencode.events.subscribe({
      types: ["permission.asked"],
      signal: controller.signal,
    })) {
      if (event.data.sessionID !== session.id) continue
      if (event.data.action === "read" || event.data.action === "grep") {
        await opencode.permission.reply({
          sessionID: session.id,
          requestID: event.data.id,
          decision: "always",
        })
      }
    }
  })().catch(() => {})

  try {
    // 3. 发送任务提示词
    await opencode.sessions.prompt({
      sessionID: session.id,
      text: task,
    })

    // 4. 等待会话完成（实验性接口位于 experimental.session）
    await opencode.experimental.session.wait({ sessionID: session.id })
  } finally {
    controller.abort()
    await watcher
  }

  // 5. 读取最后一条助手消息与 Token/费用统计
  const page = await opencode.message.list({ sessionID: session.id, limit: 20, order: "desc" })
  const assistant = page.data.find((msg) => msg.type === "assistant")

  if (assistant) {
    console.log(`费用: $${assistant.cost ?? 0}`)
    if (assistant.tokens) {
      console.log(`Token: 输入 ${assistant.tokens.input} / 输出 ${assistant.tokens.output}`)
    }
  }

  return assistant
}

await runTask("/path/to/my-project", "分析项目目录结构并总结核心模块职责")
```

---

## 旧版 → v2.5.1 迁移对照表

如果你正在把旧版 `@opencode-ai/sdk/v2` 或 `v2.1.x` 的 `@opencode/ai` 升级到 `v2.5.1`，重点检查这几处：

| 迁移项 | 旧写法 | v2.5.1 正确写法 |
|--------|--------|----------------|
| 远程客户端包名 | `import { createOpencodeClient } from "@opencode-ai/sdk/v2"` | `import { OpenCode } from "@opencode/client"` + `OpenCode.make({ baseUrl })` |
| 进程内嵌入宿主 | 启动子进程 `createOpencode()` | `import { OpenCode } from "@opencode/sdk"` + `await OpenCode.create()` |
| `@opencode/ai` Promise 入口 | `import { ai } from "@opencode/ai/promise"` | `import { ai } from "@opencode/ai"`（`v2.2.0` 起） |
| `@opencode/ai` Effect 入口 | `import { ai, AI } from "@opencode/ai"` | `import { ai, AI } from "@opencode/ai/effect"`（`v2.2.0` 起） |
| 会话控制方法 | 拆分为 `client.session.*` 与 `client.v2.session.*` | 统一在 `client.session.*`（SDK 推荐 `opencode.sessions.*`） |
| 等待会话空闲 | `client.v2.session.wait({ sessionID })` | `client.experimental.session.wait({ sessionID })` |
| 读取消息列表 | `client.session.messages({ sessionID })` | `client.message.list({ sessionID })` |
| 权限审批字段 | `client.permission.reply({ requestID, reply })` | `client.permission.reply({ sessionID, requestID, decision })` |
| 助手消息判别字段 | `msg.info.role === "assistant"` | `msg.type === "assistant"` |

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
|-----|-----|-----|
| `Package subpath './promise' is not defined` | 升级到 `v2.2.0+` 后仍导入 `@opencode/ai/promise` | 改为直接从 `@opencode/ai` 导入 Promise API |
| Effect 代码升级后报返回 `Promise` 而非 `Effect` | 根入口 `@opencode/ai` 已改为 Promise API | 把导入路径改为 `@opencode/ai/effect` |
| 导入 `@opencode/ai/<内部路径>` 报错 | `v2.2.0` 移除了 `./*` 通配符导出 | 只使用 `package.json` 显式声明的 `./providers/...`、`./effect`、`./experimental` 等入口 |
| `client.v2` 为 `undefined` | 套用了 v1 的 `@opencode-ai/sdk/v2` 两层结构 | `@opencode/client` 已扁平化，直接调用 `client.session.*`、`client.experimental.*` |
| `permission.reply` 校验失败 | 少了 `sessionID` 或字段写成了 `reply` / `response` | 传入 `{ sessionID, requestID, decision: "once" \| "always" \| "reject" }` |
| `OpenCode.create()` 进程不退出 | 未释放内存中的宿主与后台 fiber | 使用 `await using opencode = ...` 或在 `finally` 中 `await opencode.close()` |
| 在 SDK 里用 `opencode.session` 看到废弃提示 | `session` / `event` 在 SDK 上计划下个 minor 移除 | 改用复数形式 `opencode.sessions` 和 `opencode.events` |

---

## 本课小结

你学会了：

1. **v2 三包分工**：`@opencode/sdk` 做进程内嵌入、`@opencode/client` 做公开远程客户端、`@opencode/ai` 做多厂商模型直调
2. **`@opencode/ai` v2.2.0 重构**：根入口统一为 Promise API，Effect API 迁至 `@opencode/ai/effect`，移除 `./promise` 和 `./*` 通配符导出
3. **`@opencode/sdk` 与 `@opencode/client` 真实用法**：`OpenCode.create` / `OpenCode.make`、扁平 `/api/*` 模块、按会话隔离插件（`instances`）与 Workerd 入口
4. **实验性生成能力**：图像生成（`experimental.generate.image` / `ai.image.generate`）与决策生成（`experimental.generate.decisions` / `ai.decision.generate`）

---

## 相关资源

- [5.10a SDK 基础](./10a-sdk-basics) - 早期 V1 SDK 背景
- [5.10b API 参考](./10b-sdk-reference) - 早期 V1 API 查阅
- [5.12a 插件基础](./12a-plugins-basics) - 为 `@opencode/sdk` 编写 v2 插件
- [5.25 Git Worktree 工作流](./25-git-worktree) - 配合 `worktree` API 管理隔离工作区

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
|-----|---------|------|
| `@opencode/ai` 显式 exports 清单 | [`packages/ai/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/package.json#L19-L160) | 19-160 |
| `@opencode/ai` Promise 根入口（`AI.make`、`ai`、`tool`） | [`packages/ai/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/index.ts#L59-L446) | 59-446 |
| `@opencode/ai/effect` Effect 入口 | [`packages/ai/src/effect.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/effect.ts#L9-L39) | 9-39 |
| `@opencode/ai/experimental`（Extraction / Realtime） | [`packages/ai/src/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/experimental.ts#L1-L23) | 1-23 |
| 图像生成 Schema 与事件定义 | [`packages/ai/src/image.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/image.ts#L37-L100) | 37-100 |
| 决策生成问题与概率回答 Schema | [`packages/ai/src/decision.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/decision.ts#L38-L100) | 38-100 |
| `@opencode/sdk` exports 与公开配置 | [`packages/sdk/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/sdk/package.json#L12-L25) | 12-25 |
| `@opencode/sdk` 根导出 | [`packages/sdk/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/sdk/src/index.ts#L1-L6) | 1-6 |
| `OpenCode.create`、`InstanceOptions` 与 `Interface` | [`packages/sdk/src/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/sdk/src/opencode.ts#L11-L42) | 11-42 |
| `@opencode/sdk/effect` 入口与 `Interface` | [`packages/sdk/src/effect/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/sdk/src/effect/opencode.ts#L14-L55) | 14-55 |
| `@opencode/sdk/workerd` Durable Object 入口 | [`packages/sdk/src/workerd.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/sdk/src/workerd.ts#L16-L45) | 16-45 |
| `@opencode/client` 公开 exports 配置 | [`packages/client/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/package.json#L12-L28) | 12-28 |
| `@opencode/client` Promise 根导出与 `OpenCode.make` | [`packages/client/src/promise/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/client.ts#L8-L18) | 8-18 |
| `@opencode/client/service` 本地后台服务发现与拉起 | [`packages/client/src/promise/service.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/service.ts#L18-L80) | 18-80 |
| `@opencode/client/effect` 入口与 Schema 再导出 | [`packages/client/src/effect/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/effect/index.ts#L6-L54) | 6-54 |
| `experimental.generate.*`（text/image/video/decisions） | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client.ts#L1278-L1357) | 1278-1357 |
| `permission.*`（含 `reply` 使用 `decision`） | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client.ts#L2712-L2818) | 2712-2818 |
| 已废弃的顶层兼容别名（`generate` / `session.wait` 等） | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client.ts#L3312-L3409) | 3312-3409 |

**关键导出**：
- `OpenCode.create()`（`@opencode/sdk`）：创建进程内嵌入式 Host，通过 `sessions` / `events` / `plugin` 操作，支持 `await using`
- `OpenCode.make()`（`@opencode/client`）：创建基于 `fetch` 的零 Effect 远程客户端，统一访问 `/api/*`
- `ai` / `AI.make()`（`@opencode/ai`）：Promise-first 多厂商模型调用入口，内置 `text`、`generate`、`stream`、`loop`、`image`、`decision`、`embedding`、`video`、`speech`、`transcription`

</details>
