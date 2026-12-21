---
title: "OpenCode v2 SDK、Client 与 @opencode/ai 完整指南"
subtitle: "OpenCode v2 SDK、Client 与 @opencode/ai 完整指南"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.10c"
duration: "35 分钟"
practice: "40 分钟"
level: "进阶"
description: "学习 OpenCode v2.6.3 三大核心包：进程内宿主 @opencode/sdk、远程客户端 @opencode/client，以及 v2.6 破坏性重构后的 @opencode/ai（AIError.*、layerFetch、await using），涵盖图像与决策生成 API 与迁移要点。"
tags:
  - "SDK"
  - "Client"
  - "AI SDK"
  - "V2"
  - "API"
prerequisite:
  - "5.10a SDK 基础"
  - "5.10b API 参考"
---

# 5.10c SDK V2：OpenCode v2 编程生态全解

> **一句话总结**：OpenCode v2 把编程能力拆成了三个边界清晰的公开包：`@opencode/sdk` 负责进程内嵌入完整运行时，`@opencode/client` 负责远程 HTTP 通信，`@opencode/ai` 负责直连多厂商模型，三者的根入口已统一为 Promise-first API。

::: warning ⚠️ 版本边界（重要）
早期的 `v1.x` 使用 `@opencode-ai/sdk` 与 `@opencode-ai/sdk/v2` 两套并存入口，并把接口拆成 `client.session` 和 `client.v2.session` 两层。OpenCode v2 已彻底重构包结构、作用域（改为 `@opencode/*`）与 HTTP 契约。

本章固定以 OpenCode **`v2.6.3`** 源码为准：
- `@opencode/ai` 根入口自 **`v2.2.0`** 起改为 Promise API，Effect API 移至 `@opencode/ai/effect`，同时移除了 `@opencode/ai/promise` 与通配符子路径导出（`./*`）。
- **`v2.6` 对 `@opencode/ai` 做了一批破坏性调整**（相对上一个已发布版 `2.5.1`）：错误类统一收归 `AIError.*`，Effect Layer 更名（`AI.fetchLayer` → `AI.layerFetch` 等），移除 `ai.object`、`./internal` 导出与 `openaiCompatibleResponses`。从 `2.5.1` 升级请先看下面的「v2.6 破坏性变更一览」。
- `@opencode/client` 已成为公开包，不再是内部私有包；`v2.6` 新增语音合成、转写、自动化更新、会话媒体资产等端点。
- 旧版 v1 用法仅用于维护遗留集成，参见 [5.10a SDK 基础](./10a-sdk-basics) 与 [5.10b API 参考](./10b-sdk-reference)。
:::

---

## 学完你能做什么

- 分清 `@opencode/sdk`、`@opencode/client` 和 `@opencode/ai` 各自的职责与选型边界
- 用 `@opencode/sdk` 在 Node / Bun 进程内零网络开销地嵌入 OpenCode，并配置按会话隔离的插件实例
- 用 `@opencode/client` 连接本地后台服务或远程 OpenCode Server，完成会话、权限与事件流操作
- 掌握 `@opencode/ai`（Promise 根入口）与 `@opencode/ai/effect`（Effect 子入口）的正确导入方式
- 按 `v2.6` 的新契约写代码：用 `AIError.*` 窄化错误、用 `AI.layerFetch` 提供 Layer、用 `await using` 自动释放客户端
- 调用实验性图像生成（`image`）与决策生成（`decisions`）API
- 把旧版 `@opencode-ai/sdk/v2` 与 `2.5.1` 的 `@opencode/ai` 代码平滑迁移到 `v2.6.3`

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
| --- | --- | --- | --- | --- |
| `@opencode/sdk` | 进程内嵌入式 Host | Promise | `@opencode/sdk/effect` | CI/CD 脚本、服务端内嵌 Agent、Cloudflare Durable Object |
| `@opencode/client` | 远程 HTTP/SSE 客户端 | Promise（零 Effect 依赖） | `@opencode/client/effect` | Web/Desktop 前端、自定义 CLI、连接远程 `opencode serve` |
| `@opencode/ai` | Schema-first 模型调用层 | Promise（`v2.2.0` 起） | `@opencode/ai/effect` | 单次文本、自定义工具循环、图像/决策/向量直调 |

::: info 🤔 为什么三者根入口都统一成了 Promise？
OpenCode 内部用 Effect 编写核心运行时，但绝大多数外部脚本、Web 应用和自动化集成都是普通 `async/await` 项目。自 `v2.2.0` 调整 `@opencode/ai` 后，三个包的根入口全部是标准 Promise 和 `AsyncIterable`，不需要引入 Effect 就能直接用；如果你本身在写 Effect 工程，只需在包名后加 `/effect` 即可拿到零适配损耗的原生 Effect API。
:::

---

## 1. `@opencode/ai`：入口重构、v2.6 破坏性变更与多模态直调

### 入口与导出清单（v2.6.3）

在 `v2.1.x` 及更早版本中，`@opencode/ai` 根入口导出的是 Effect API，Promise 版本放在 `@opencode/ai/promise`，并且 `package.json` 暴露了宽泛的 `./*` 通配符导出。自 **`v2.2.0`** 起，导出契约收紧为显式清单：

| 变更点 | 旧写法（v2.1.x 及之前） | v2.6.3 正确写法 |
| --- | --- | --- |
| Promise API | `import { ai } from "@opencode/ai/promise"` | `import { ai } from "@opencode/ai"` |
| Effect API | `import { ai, AI } from "@opencode/ai"` | `import { ai, AI } from "@opencode/ai/effect"` |
| 内部/任意子路径 | `@opencode/ai/xxx`（依赖 `./*` 通配符） | ❌ 已移除；只能使用 `package.json` 显式导出的子路径 |
| Provider 导入 | 混用内部路径 | `import { openai } from "@opencode/ai/providers"` 或 `@opencode/ai/providers/<name>` |

`v2.6.3` 的 `packages/ai/package.json` 显式公开了这些核心子路径：

- `.`：Promise-first API（`ai`、`AI.make`、`tool`、`Api`、`Provider`、`AIError`、`Message`、`Media`、`WebSocket` 等）
- `./effect`：Effect-native API（同构 `ai`、`AI` Layer、`tool`、`ToolRuntime`、`WebSocket.layer` 等）
- `./providers` 及 `./providers/<provider>[/<capability>]`：38 个厂商函数与细分能力入口（如 `./providers/openai/images`、`./providers/openai/decisions`、`./providers/anthropic`）
- `./apis`：11 个可复用的 wire API（`ChatCompletions`、`Responses`、`Messages`、`Gemini`、`Interactions`、`Converse`、`CohereChat`、`MistralChat`、`OpenAIImages`、`OpenAIEmbeddings`、`SystemOne`），供 `Provider.make(...)` 组装
- `./testing`（`TestLLM`、`TestAI`）、`./experimental`（`Extraction` 与 `Realtime`，仅 Effect）

::: danger ❌ `v2.6` 起不再存在的入口
- `@opencode/ai/internal`：已移除，且没有替代入口，请改用上面的公开导出。
- `@opencode/ai/providers/openai-compatible-responses` 与函数 `openaiCompatibleResponses`：已移除。改用 `openaiCompatible({ baseURL }).model(id, { api: "responses" })`，或导入 `@opencode/ai/providers/openai-compatible/responses`。
:::

### v2.6 破坏性变更一览（从 2.5.1 升级必读）

`packages/ai/CHANGELOG.md` 把相对 `2.5.1` 的破坏性调整都标了 **Breaking**，下面这几条最容易在升级时踩到：

| 迁移项 | 2.5.1 写法 | v2.6.3 写法 |
| --- | --- | --- |
| 错误类 | 顶层独立类 `RateLimitError`、`TransportError`、`AnswerCutOffError` 等 | 全部收归 `AIError` 的静态成员：`new AIError({ reason: new AIError.RateLimit({ message }) })`，再按 `error.reason._tag` 窄化 |
| 错误 tag | `ContentPolicy` / `ProviderInternal` / `UnknownProvider` / `Transport` / `InvalidProviderOutput` / `UnsupportedOperation` / `AnswerCutOff` | 改为 `ContentFilter` / `Provider` / `Network` / `InvalidOutput` / `Unsupported` / `Incomplete`（`ProviderInternal` 与 `UnknownProvider` 合并为 `Provider`，用 `problem: "internal" \| "incomplete-stream" \| "unknown"` 区分）；`ProviderConfiguration`、`ContextOverflow`、`PayloadTooLarge`、`MediaLimit`、`InvalidReasoning` 成为独立 reason |
| Effect Layer | `AI.fetchLayer`、`AI.middleware`、`TestLLM.testLayer` | `AI.layerFetch`、`AI.layerMiddleware`、`TestLLM.layer` |
| `Provider` 导入 | `import { Provider } from "@opencode/ai/providers"` | `import { Provider } from "@opencode/ai"` 或 `"@opencode/ai/effect"` |
| `LanguageModel` | 既可当值也可当类型 | 仅类型导出（`import type`）；模型一律经厂商函数（`openai().model(id)`）或厂商路径的 `model` 导出创建，每个厂商路径都导出 `Settings` |
| `Media.Asset` | 自带 `.bytes()` 等实例 I/O 方法 | 纯记录；读写改用 `ai.bytes` / `ai.base64` / `ai.dataUrl` / `ai.chunks` / `ai.materialize` / `ai.file` / `ai.write` |
| `ai.text` 入参 | 可传 `tools` 或已构建的 `LLMRequest` | 只接受纯输入；带 `tools` 或已构建请求请走 `ai.generate` / `ai.stream` / `ai.loop` |
| `ai.text` 结果 | 非 `stop` 结束也能拿到文本 | 除 `stop` 外的任何结束原因都会抛 `AIError`（`Incomplete`），`error.reason.finish` 说明原因，`error.partial` 保存已到达内容 |
| 字符串工具结果 | 默认按 JSON 编码 | `Message.tool(...)` 与 `ToolResultValue.make(...)` 默认编码为 `{ type: "text" }` |
| `TextPart.make` | 仅「文本在前」的位置参数 | 现在接受对象入参 `TextPart.make({ text: "..." })`，`TextPart.make("...")` 仍然可用 |
| 已释放的客户端 | 无校验 | 对已 `dispose()` 的 `AI.make(...)` 客户端调用任何方法都会抛 `AIError`（`InvalidRequest`：`"client is disposed"`） |

**已移除、需要重写的部分**：

- **结构化输出**：`ai.object`、`generate` / `stream` / `loop` 的 `schema` 选项以及 `ObjectResponse` 全部移除。常见替代做法是把输出 Schema 声明成工具的 `output`，用 `ai.loop` 跑工具循环拿到校验后的结构化结果。
- **旧错误与类型别名**：`error.details`、`AIErrorDetails`、`AIErrorKind`、各 `*ModelOptions`、`ToolOutput`、`CollectResult`、`ToolSettlement`、`LanguageModelInput`、`LanguageModelNativeOptions` 已删除，改用 `ModelOptions`、`NativeOptionsOf`、`Collected`、`ToolResultValue`。
- **本地校验**：`ai.request` 里同级工具重名（包括命名空间内）、以及非法媒体参数（图片 `n <= 0`、视频 `duration <= 0`、语音 `speed <= 0`、转写 `speakers <= 0`、空向量 `values`、向量 `dimensions <= 0`）现在在本地直接抛 `AIError`（`InvalidRequest`），不会再发请求。

### Promise 根入口基础用法

默认导出的 `ai` 单例直接基于 `globalThis.fetch` 运行，不需要手动创建或销毁运行时。`ai.file` 和 `ai.write` 在首次调用时按需加载 `node:fs/promises`，不用额外配置 Effect `FileSystem`：

```typescript
import { ai, AI, AIError, Message } from "@opencode/ai"
import { openai } from "@opencode/ai/providers"

const provider = openai({ apiKey: process.env.OPENAI_API_KEY })
const model = provider.model("gpt-4o-mini")

// 1. 直接取文本。只收纯输入（不带 tools）；遇到 length 截断或内容过滤会抛出 AIError
const answer = await ai.text({ model, prompt: "用一句话介绍 OpenCode。" })
console.log(answer)

// 2. 获取完整响应（含 message、usage、finish）
const response = await ai.generate({ model, prompt: "列出 3 个重构原则。" })
console.log(Message.text(response.message), response.usage?.totalTokens, response.finish.reason)

// 3. 流式输出（AsyncIterable<StreamEvent>）
for await (const event of ai.stream({ model, prompt: "写一段快排伪代码。" })) {
  if (event.type === "text-delta") process.stdout.write(event.text)
}

// 4. 需要自定义 fetch、统一请求中间件或 WebSocket 时，用 AI.make 建独立客户端
//    v2.6 起客户端实现 Symbol.asyncDispose，可以直接 await using，离开作用域自动释放
await using custom = AI.make({
  middleware: async (request, next) => {
    request.headers.set("x-team", "platform")
    return next(request)
  },
})
const pong = await custom.text({ model, prompt: "Ping" })
```

::: tip 💡 `AI.make` 的三种隔离方式
`AI.make({ fetch, middleware, webSocket })` 三个选项都可选：`fetch` 接管该客户端发出的每一个请求和下载；`middleware` 运行在所有请求的最外层（单次调用的 `middleware` 则包在它里面）；`webSocket: true` 给客户端一个专属连接池，`dispose()` 时一并关闭。默认的 `ai` 单例没有 `dispose`，它按需创建运行时，也不持有需要释放的资源。
:::

### 统一错误模型：`AIError.*`

`v2.6` 之后所有失败都是同一个 `AIError`，区别只在 `reason`。`reason` 是带 `_tag` 的纯数据联合类型，共 17 种：`RateLimit`、`QuotaExceeded`、`ContextOverflow`、`PayloadTooLarge`、`MediaLimit`、`InvalidReasoning`、`InvalidRequest`、`Authentication`、`ContentFilter`、`Provider`、`InvalidOutput`、`Timeout`、`Network`、`Unsupported`、`ProviderConfiguration`、`Incomplete`、`JobIncomplete`。`AIError` 顶层还直接暴露 `status`、`code`、`retryAfterMs` 和 `isRetryable`，不用每次都钻进 `reason`：

```typescript
import { AI, AIError, isContextOverflow, isRetryable } from "@opencode/ai"
import { openai } from "@opencode/ai/providers"

const ai = AI.make()
const model = openai().model("gpt-4o-mini")

const describe = (error: unknown) => {
  if (!(error instanceof AIError)) throw error
  switch (error.reason._tag) {
    case "RateLimit":
      return `限流，${error.reason.retryAfterMs ?? 1000}ms 后重试`
    case "InvalidRequest":
      return `请求被拒：${error.reason.http?.status} ${error.reason.code}`
    case "Incomplete":
      // ai.text 被 maxTokens 截断时走到这里，partial 里是已经到达的内容
      return `输出未完成（${error.reason.finish.reason}），已到达：${error.partial?.text ?? ""}`
    default:
      return error.reason._tag
  }
}

const text = await ai
  .text({ model, prompt: "写一首很长的诗。", maxTokens: 16 })
  .catch(describe)
console.log(text)

// 两个工具函数接收 unknown：不是 AIError 时一律返回 false
const judge = (error: unknown) => ({ retry: isRetryable(error), overflow: isContextOverflow(error) })
```

`isRetryable(error)` 与 `isContextOverflow(error)` 是随包导出的两个工具函数：前者判断「原样重发是否可能成功」，后者判断是否超出上下文窗口。`@opencode/ai` 与 `@opencode/ai/effect` 的 `AIError` 是同一个运行时类，跨入口 `instanceof` 都成立。

### 新能力速览：`Api.make`、异步工具、`videoRead()` 与连接池 WebSocket

**`Api.make`：一个函数接入自定义语言 API**。`@opencode/ai` 没有原生支持的服务或协议，用一个 `async *stream` 就能包装成语言 API，交给 `Provider.make` 提供模型。请求会走客户端的 `fetch`，所以超时、TLS、中间件和错误分类全部生效：

```typescript
import { Api, Provider, StreamEvent } from "@opencode/ai"

const completions = Api.make({
  name: "plain-completions",
  kind: "language",
  // 最后一个事件必须是 finish；抛出的失败 Response 会像内置 API 一样被分类
  async *stream(request, { fetch, apiKey }) {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: request.model.id, messages: [] /* 按需拼装 */ }),
    })
    if (!response.ok) throw response
    const body = await response.json()
    yield StreamEvent.textDelta({ id: "text-0", text: body.choices[0].message.content })
    yield StreamEvent.finish({ reason: "stop" })
  },
})

const custom = Provider.make({
  id: "custom",
  auth: Provider.apiKey("OPENAI_API_KEY"),
  apis: { language: completions },
})
```

**OpenAI Responses 的异步工具**。工具标上 `async: true` 后，可以先回一个 `running: true` 的占位结果让模型继续往下走，最终结果在之后的请求里用同一个调用 ID 补上。只有声明了 `capabilities.tools.async` 的模型（如内置目录里的 GPT-6 系列）才会真正异步，其他协议会把最终结果折回普通调用：

```typescript
import { Schema } from "effect"
import { Message, tool } from "@opencode/ai"

const weather = tool({
  name: "get_weather",
  description: "查询城市天气，结果会晚点才到",
  input: Schema.Struct({ city: Schema.String }),
  async: true,
})

// call 来自上一轮回复：Message.toolCalls(response.message)[0]
// 第一轮：告诉模型「已在查询」，模型可以继续处理别的事
Message.tool({ id: call.id, name: call.name, result: "Started.", resultType: "text", running: true })
// 之后：用同一个 call.id 补上最终结果
Message.tool({ id: call.id, name: call.name, result: "22°C and clear", resultType: "text" })
```

**Promise 工具拿得到 `context.signal`**。`v2.6` 起 `ToolRuntime.dispatch` 调用 `tool({ execute })` 的 Promise 执行器时会传入一个 `signal`，调用被中断时它会中止。在 `execute(input, context)` 里读取 `context.signal` 并传给 `fetch` 等调用，就能做成协作式取消。

**OpenAI 视频理解**。`videoRead()`（来自 `@opencode/ai/providers/openai`）声明 OpenAI 托管的 `video_read` 工具，配合 `Media.ref("openai", fileID, "video/mp4")` 引用已上传的视频，仅 Responses 协议可用。

**连接池 WebSocket**。OpenAI Responses 可以走 WebSocket，同一会话复用一条连接，后续调用只发新增输入：

```typescript
import { AI, Message, WebSocket } from "@opencode/ai"
import { openai } from "@opencode/ai/providers"

// Promise 入口的时间单位是毫秒；连接池比客户端活得久，用完记得 closeAll()
const pool = WebSocket.pool({ closeIdleAfter: 10 * 60_000, fallback: "never" })
await using ai = AI.make({ webSocket: pool })
const model = openai().model("gpt-4o-mini")

const first = await ai.generate(
  { model, messages: [Message.user("记住数字 7，只回复 ok")] },
  { webSocket: { session: "chat-123" } },
)
const second = await ai.generate(
  { model, messages: [Message.user("记住数字 7，只回复 ok"), first.message, Message.user("我刚才让你记哪个数字？")] },
  { webSocket: { session: "chat-123", idleTimeout: 60_000 } },
)
await pool.close("chat-123") // 或 pool.closeAll()
```

::: info 🤔 连接池默认怎么轮换？
`WebSocket.pool({ rotateAfter, closeIdleAfter, fallback, onEvent, onHandshake, onSend, onReceive })`：`rotateAfter` 默认 55 分钟（OpenAI 的硬上限是 60 分钟）；设置了 `closeIdleAfter` 就会关闭空闲连接；单帧上限 16 MiB；连接失败或收到关闭码 `1009` 时回退到 HTTP，`fallback: "never"` 表示宁可失败也不回退。
:::

### Effect 子入口用法（`@opencode/ai/effect`）

Effect 项目把导入路径切到 `@opencode/ai/effect`，方法和命名空间与 Promise 版保持一致，只是返回 `Effect` 和 `Stream`。注意 Layer 名已改为 `AI.layerFetch`，时间参数接受 Effect 的 `Duration.Input`：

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

// v2.6 更名：AI.fetchLayer → AI.layerFetch
await Effect.runPromise(program.pipe(Effect.provide(AI.layerFetch)))
```

| 用途 | v2.6.3 写法 | 说明 |
| --- | --- | --- |
| 基于 `fetch` 的默认 Layer | `Effect.provide(AI.layerFetch)` | 内置的 `fetch` HTTP 层，之上可再叠中间件与连接池 |
| 追加全局中间件 | `AI.layerMiddleware(fn, base?)` | `base` 省略时默认叠在 `layerFetch` 之上 |
| 单次调用包中间件 | `AI.withMiddleware(fn)(effectOrStream)` | 作用域更小，只影响这一次调用 |
| WebSocket Layer | `Layer.mergeAll(AI.layerFetch, WebSocket.layer({ rotateAfter: "55 minutes" }))` | 连接池与 AI Layer 并列提供；也可用 `WebSocket.pool(settings)` 取得池对象 |
| 测试 | `Effect.provide(TestLLM.layer())` | 原 `TestLLM.testLayer` 已更名 |

---

## 2. `@opencode/sdk`：进程内嵌入式 Host

`@opencode/sdk` 直接在当前进程内存中运行 OpenCode Server 的完整 HTTP 路由图，**不会监听本地端口，也没有任何网络开销**。它的值、错误类型（`ClientError`）、请求参数与 `AsyncIterable` 事件流都和 `@opencode/client` 保持一致。

### 导出路径一览

| 导入路径 | 用途 |
| --- | --- |
| `@opencode/sdk` | Promise 嵌入式 Host（`OpenCode.create`、`Tool`、`ClientError`、`OpenCodeEvent`） |
| `@opencode/sdk/effect` | Effect 原生嵌入式 Host（`OpenCode.create`、`OpenCode.layer`、`WorkspaceDriver` 等） |
| `@opencode/sdk/environment` 与 `/environment/effect` | 自定义执行环境驱动（文件、命令执行隔离） |
| `@opencode/sdk/workerd` 与 `/workerd/effect` | Cloudflare Durable Object 专用运行时（`OpenCodeWorkerd.create`、`fetch`、`alarm`） |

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
- **全局宿主插件**：创建时通过 `OpenCode.create({ plugins: [myPlugin] })` 传入 Promise 插件，或创建后调用 `await opencode.plugin(myPlugin)` 注册（注意 `opencode.plugin` 既可直接作为函数注册插件，也保留了 `list` / `gui` / `check` / `update` 方法）。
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

<AdInArticle />

## 3. `@opencode/client`：公开的远程 HTTP 客户端

和早期版本不同，`@opencode/client` 在 `v2.6.3` 中已经是**公开包**，直接从 OpenCode 权威的 Effect `HttpApi` 契约（`@opencode/protocol`）代码生成。所有端点统一在 `/api/*` 下，**不再存在旧版 `client.session` 与 `client.v2.session` 的两层割裂**。

### 导出路径一览

| 导入路径 | 特点与用途 |
| --- | --- |
| `@opencode/client`（同 `./promise`） | 零 Effect 运行时依赖的 Promise 客户端，基于 `fetch`，导出 `OpenCode.make`、`ClientError`、`OpenCodeEvent` 与各错误的 `is*Error` 类型守卫 |
| `@opencode/client/promise/api` | 按分组导出的 `*Api` 接口类型（`SessionApi`、`PluginApi` 等） |
| `@opencode/client/service` | 本地后台服务发现与托管（`discover`、`ensure`、`stop`、`headers`），不依赖 Effect |
| `@opencode/client/effect` | Effect 原生 HTTP 客户端，重新导出 `@opencode/schema` 规范类型（`Session.ID`、`Location.Ref`、`Prompt` 等），支持浏览器打包；另有 `/effect/api` 与 `/effect/service` 细分入口 |
| `@opencode/client/solid` | SolidJS 响应式连接与数据状态绑定 |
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

::: warning ⚠️ `stop()` 现在会等满 11.5 秒
`v2.6` 起 `stop()` 先发 `SIGTERM`，然后给服务端完整的关闭期限：`shutdownDeadline = 10_000` 加上日志刷盘 `shutdownLogFlush = 1_500`，按 50ms 轮询，合计 11.5 秒后仍未退出才升级为 `SIGKILL`（旧版只等 5 秒）。这样服务端的清理工作不会被提前打断；如果你的脚本依赖「`stop()` 很快返回」，请预留这段时间。
:::

### 核心命名空间速查

`OpenCode.make(...)` 返回的客户端覆盖了 OpenCode Server 的全部标准 HTTP 分组，常用模块如下：

| 模块 | 代表方法 | 说明 |
| --- | --- | --- |
| `session` | `list` / `create` / `get` / `remove` / `fork` / `update` / `move` / `prompt` / `generate` / `command` / `synthetic` / `shell` / `compact` / `interrupt` / `background` / `switchModel` / `switchAgent` / `context` / `diff` / `revert.*` / `inbox.*` / `form.*` | 会话完整生命周期与控制（全部平级，无需 `v2.` 前缀） |
| `message` | `list({ sessionID, limit?, order?, cursor?, type? })` | 游标分页读取会话消息历史 |
| `permission` | `request.list` / `list` / `get` / `reply` / `create` / `saved.*` | 权限查询、审批响应与持久白名单管理 |
| `event` | `subscribe({ types? })` | 共享 SSE 事件流（`AsyncIterable<OpenCodeEvent>`） |
| `plugin` | `list` / `gui` / `check` / `update` | 查询运行中插件、读取插件 GUI 描述、检查与触发包插件更新 |
| `worktree` | `list` / `create` / `remove` / `refresh` | Git Worktree 管理（日常工作流见 [5.25 Git Worktree](./25-git-worktree)） |
| `experimental` | `session.*` / `generate.*` / `voice.*` / `mcp.*` / `file.*` / `automation.*` / `artifacts.*` / `job.*` / `machine.*` / `push.*` / `space.*` / `location.*` / `usage.*` / `config.*` | 实验性能力集合（含 `wait`、动态指令条目、图像/视频/决策生成等） |
| 其余基础域 | `server`、`location`、`agent`、`model`、`provider`、`integration`、`mcp`、`credential`、`project`、`form`、`file`、`command`、`skill`、`rpc`、`pty`、`shell`、`reference`、`vcs`、`websearch`、`config`、`debug` | 对应服务器配置与工作区能力 |

::: warning ⚠️ 注意已废弃的顶层别名
在 `v2.6.3` 的生成客户端中，顶层 `client.generate.*`、`client.voice.*` 以及 `client.session.wait`、`client.session.instructions` 仅保留为 `@deprecated` 兼容别名，源码已明确标注将在下个 minor 版本移除。新代码请统一通过 `client.experimental.*` 调用（例如 `client.experimental.session.wait`、`client.experimental.generate.image`）。
:::

### v2.6 新增端点速览

| 方法 | HTTP | 关键参数 | 用途 |
| --- | --- | --- | --- |
| `experimental.generate.speech` | `POST /api/experimental/generate/speech` | `model`、`text`，可选 `voice` / `format` / `speed` / `language` / `instructions` | 文本合成语音，返回二进制 `Uint8Array` |
| `experimental.generate.transcription` | `POST /api/experimental/generate/transcription` | `model`、`audio: { data, mime, name? }`，可选 `language` / `prompt` / `timestamps: "segment" \| "word"` | 音频转写，可返回带时间戳的分段与词 |
| `experimental.automation.update` | `PATCH /api/experimental/automation/{id}` | `automationID`，可选 `name` / `trigger` / `action` / `expires` / `timeout` / `state` | 修改已创建的自动化任务 |
| `experimental.session.asset` | `GET /api/experimental/session/{id}/asset` | `sessionID`，可选 `type`（image / video / audio / document）、`order`、`source`、`limit`、`cursor` 等 | 分页列出会话里产生的媒体资产 |
| `experimental.location.scratch` | `POST /api/experimental/location/scratch` | 无 | 为没有项目的会话创建一个持久的工作目录（scratch location） |
| `session.generate` | `POST /api/session/{id}/generate` | `sessionID`、`prompt`，新增可选 `files`（`{ uri, source?, name?, description?, mention? }[]`）与 `skills`（`{ id, mention? }[]`） | 基于当前会话上下文生成一次性文本（不写入历史，Token 与费用计入会话），现在可以附带文件与技能 |

```typescript
// 会话媒体资产：按类型过滤并倒序分页
const assets = await local.experimental.session.asset({
  sessionID: "ses_xxx",
  type: ["image", "video"],
  order: "desc",
  limit: 50,
})

// 单次生成时带上技能
await local.session.generate({
  sessionID: "ses_xxx",
  prompt: "按团队规范审查这个改动",
  skills: [{ id: "code-review" }],
})
```

### 权限审批与表单交互（v2.6.3 字段校准）

旧版 `v1` 把权限回复字段写过 `response` 或 `reply`，在 `v2.6.3` 中统一为 **`decision`**，并且需要同时传入 `sessionID` 和 `requestID`：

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

::: tip 💡 会话不存在？用类型守卫判断
生成客户端为每个声明错误都导出了 `is*Error` 守卫，例如 `isSessionNotFoundError(error)`（对应 `_tag: "SessionNotFoundError"`）。删除会话、并发操作或长时间运行的脚本里，用它区分「会话没了」和普通网络错误，比匹配错误文案稳得多。
:::

---

## 4. 实验性生成 API 概述：图像与决策生成

OpenCode `v2.6.3` 同时在 **Server/Client 侧**（`client.experimental.generate.*`）和 **模型直连侧**（`@opencode/ai`）提供了无状态生成能力，不创建会话、不污染历史、也不运行工具循环：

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

// v2.6 起 Media.Asset 是纯记录，读取字节一律走 ai.* 方法：也支持 ai.bytes / ai.base64 / ai.dataUrl / ai.chunks
await ai.write(generated.images[0], "./garden.png")
```

> 同命名空间下还有文本生成 `experimental.generate.text`、语音合成 `speech`、转写 `transcription` 和异步视频生成 `experimental.generate.video.create` / `.get`（视频任务与流式语音目前仅限服务端与客户端，插件上下文中的 `ctx.experimental.generate` 不含 `video` 与 `speech`）。

### 决策生成（Decisions Generation）

做工单分流、内容审核或风险评分时，传统做法是让聊天模型输出 JSON 再手工解析，既不稳定也拿不到各选项的概率。OpenCode 专门提供了**决策生成 API**，针对同一份输入（支持 `text`、`json` 和携带 base64 媒体的 `file` 部件）一次性回答三类强类型问题：

| 问题类型（`type`） | 回答内容 | 典型场景 |
| --- | --- | --- |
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

## 旧版 → v2.6.3 迁移对照表

如果你正在把旧版 `@opencode-ai/sdk/v2` 或 `v2.1.x` 的 `@opencode/ai` 升级到 `v2.6.3`，重点检查这几处：

| 迁移项 | 旧写法 | v2.6.3 正确写法 |
| --- | --- | --- |
| 远程客户端包名 | `import { createOpencodeClient } from "@opencode-ai/sdk/v2"` | `import { OpenCode } from "@opencode/client"` + `OpenCode.make({ baseUrl })` |
| 进程内嵌入宿主 | 启动子进程 `createOpencodeClient()` | `import { OpenCode } from "@opencode/sdk"` + `await OpenCode.create()` |
| `@opencode/ai` Promise 入口 | `import { ai } from "@opencode/ai/promise"` | `import { ai } from "@opencode/ai"`（`v2.2.0` 起） |
| `@opencode/ai` Effect 入口 | `import { ai, AI } from "@opencode/ai"` | `import { ai, AI } from "@opencode/ai/effect"`（`v2.2.0` 起） |
| `@opencode/ai` 独立错误类 | `error instanceof RateLimitError` | `error instanceof AIError && error.reason._tag === "RateLimit"`，或 `error.reason instanceof AIError.RateLimit`（`v2.6` 起） |
| `@opencode/ai` Effect Layer | `Effect.provide(AI.fetchLayer)` | `Effect.provide(AI.layerFetch)`（`v2.6` 起） |
| `@opencode/ai` 结构化输出 | `ai.object({ model, prompt, schema })` | 已移除；把 Schema 放进工具的 `output`，用 `ai.loop` 取结果（`v2.6` 起） |
| 会话控制方法 | 拆分为 `client.session.*` 与 `client.v2.session.*` | 统一在 `client.session.*`（SDK 推荐 `opencode.sessions.*`） |
| 等待会话空闲 | `client.v2.session.wait({ sessionID })` | `client.experimental.session.wait({ sessionID })` |
| 读取消息列表 | `client.session.messages({ sessionID })` | `client.message.list({ sessionID })` |
| 权限审批字段 | `client.permission.reply({ requestID, reply })` | `client.permission.reply({ sessionID, requestID, decision })` |
| 助手消息判别字段 | `msg.info.role === "assistant"` | `msg.type === "assistant"` |

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| `Package subpath './promise' is not defined` | 升级到 `v2.2.0+` 后仍导入 `@opencode/ai/promise` | 改为直接从 `@opencode/ai` 导入 Promise API |
| `Package subpath './internal' is not defined` 或 `.../providers/openai-compatible-responses` 不存在 | `v2.6` 移除了这两个导出 | `./internal` 没有替代，改用公开入口；Responses 兼容端点改用 `openaiCompatible({ baseURL }).model(id, { api: "responses" })` |
| `AI.fetchLayer` 为 `undefined`、`AI.middleware` 报「不是函数」 | `v2.6` 更名了 Effect Layer | 改用 `AI.layerFetch` / `AI.layerMiddleware`；测试里的 `TestLLM.testLayer` 改为 `TestLLM.layer` |
| `ai.object is not a function` | 结构化输出在 `v2.6` 被移除 | 把输出 Schema 声明成工具的 `output`，用 `ai.loop` 取校验后的结果 |
| Effect 代码升级后报返回 `Promise` 而非 `Effect` | 根入口 `@opencode/ai` 已改为 Promise API | 把导入路径改为 `@opencode/ai/effect` |
| 运行时导入 `LanguageModel` 拿到 `undefined` | `v2.6` 起 `LanguageModel` 仅类型导出 | 改为 `import type`；模型经 `openai().model(id)` 或厂商路径的 `model` 导出创建 |
| `AIError`（`InvalidRequest`：`client is disposed`） | 调用了已经 `dispose()` 的 `AI.make(...)` 客户端 | `await using` 作用域结束后不要复用旧客户端，重新 `AI.make()` 一个 |
| `ai.text` 抛 `AIError`（`Incomplete`） | 模型以 `length`、`content-filter` 等非 `stop` 原因结束 | 从 `error.partial` 取已到达内容；需要自己判断结束原因就改用 `ai.generate` 读 `response.finish.reason` |
| 对已删除的会话发请求，报错文案对不上 | 服务端返回的是带 `_tag` 的声明错误 | 用 `isSessionNotFoundError(error)` 这类守卫判断，不要匹配文案 |
| `client.v2` 为 `undefined` | 套用了 v1 的 `@opencode-ai/sdk/v2` 两层结构 | `@opencode/client` 已扁平化，直接调用 `client.session.*`、`client.experimental.*` |
| `permission.reply` 校验失败 | 少了 `sessionID` 或字段写成了 `reply` / `response` | 传入 `{ sessionID, requestID, decision: "once" \| "always" \| "reject" }` |
| `OpenCode.create()` 进程不退出 | 未释放内存中的宿主与后台 fiber | 使用 `await using opencode = ...` 或在 `finally` 中 `await opencode.close()` |
| 在 SDK 里用 `opencode.session` 看到废弃提示 | `session` / `event` 在 SDK 上计划下个 minor 移除 | 改用复数形式 `opencode.sessions` 和 `opencode.events` |
| `stop()` 要等 11 秒多才返回 | `v2.6` 起 `stop()` 给服务端完整的 10 秒关闭期限加 1.5 秒日志刷盘 | 这是预期行为，给服务端留足清理时间；脚本里不要假设 `stop()` 秒回 |

---

## 本课小结

你学会了：

1. **v2 三包分工**：`@opencode/sdk` 做进程内嵌入、`@opencode/client` 做公开远程客户端、`@opencode/ai` 做多厂商模型直调
2. **`@opencode/ai` 的两次大调整**：`v2.2.0` 把根入口统一为 Promise API、Effect API 迁至 `@opencode/ai/effect`；`v2.6` 把错误收归 `AIError.*`、Layer 更名为 `AI.layerFetch` / `AI.layerMiddleware`、`Provider` 移到根入口、`LanguageModel` 仅类型导出、`ai.text` 只收纯输入，并移除 `ai.object` 与 `./internal`
3. **`@opencode/ai` 新能力**：`AI.make` 支持 `await using`、`Api.make` 自定义语言 API、OpenAI Responses 的异步工具与 `videoRead()`、连接池 WebSocket
4. **`@opencode/sdk` 与 `@opencode/client` 真实用法**：`OpenCode.create` / `OpenCode.make`、扁平 `/api/*` 模块、`v2.6` 新增的语音、转写、自动化更新、会话资产端点，以及按会话隔离插件（`instances`）与 Workerd 入口
5. **实验性生成能力**：图像生成（`experimental.generate.image` / `ai.image.generate`）与决策生成（`experimental.generate.decisions` / `ai.decision.generate`）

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

> 基准版本：OpenCode `v2.6.3`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `@opencode/ai` 破坏性变更总览（Changed / Removed） | [`packages/ai/CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/CHANGELOG.md#L33-L54) | 33-54 |
| `@opencode/ai` 显式 exports 清单（已无 `./internal`） | [`packages/ai/package.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/package.json#L21-L166) | 21-166 |
| Promise 客户端 `make`、`dispose` 与 `Symbol.asyncDispose` | [`packages/ai/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/index.ts#L206-L492) | 206-492 |
| `AI.make`、`layerFetch` 接线与根导出（`Api` / `Provider` / `AIError`） | [`packages/ai/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/index.ts#L494-L574) | 494-574 |
| `@opencode/ai/effect` 入口（同构 `ai`、`Provider`、`ToolRuntime`） | [`packages/ai/src/effect.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/effect.ts#L11-L48) | 11-48 |
| Effect Layer：`layerFetch` / `layerMiddleware` / `withMiddleware` | [`packages/ai/src/ai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/ai.ts#L79-L106) | 79-106 |
| `AIError` 类与 17 个 `AIError.*` 静态成员 | [`packages/ai/src/schema/errors.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/schema/errors.ts#L277-L372) | 277-372 |
| 各 reason 定义（`Provider.problem`、`Network`、`Incomplete` 等） | [`packages/ai/src/schema/errors.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/schema/errors.ts#L47-L275) | 47-275 |
| `isRetryable` / `isContextOverflow` 工具函数 | [`packages/ai/src/schema/errors.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/schema/errors.ts#L374-L379) | 374-379 |
| Promise 入口的 `AIError` 类型（去 Effect 化） | [`packages/ai/src/promise-error.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/promise-error.ts#L33-L78) | 33-78 |
| `LanguageModel` 仅类型导出 | [`packages/ai/src/public.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/public.ts#L76-L100) | 76-100 |
| `Api.make`（Promise 入口，`async *stream`） | [`packages/ai/src/promise-api.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/promise-api.ts#L46-L60) | 46-60 |
| 11 个可复用 wire API | [`packages/ai/src/apis.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/apis.ts#L31-L43) | 31-43 |
| 38 个厂商函数（无 `Provider`、无 `openaiCompatibleResponses`） | [`packages/ai/src/providers.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/providers.ts#L1-L38) | 1-38 |
| OpenAI `videoRead()` 托管工具 | [`packages/ai/src/providers/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/providers/openai.ts#L54-L65) | 54-65 |
| `openai()` 厂商函数与 `Settings` / `model` 导出 | [`packages/ai/src/providers/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/providers/openai.ts#L77-L127) | 77-127 |
| 工具 `async: true` 选项语义 | [`packages/ai/src/schema/tools.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/schema/tools.ts#L55-L60) | 55-60 |
| 异步工具启用条件与结果折叠 | [`packages/ai/src/async-tools.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/async-tools.ts#L17-L36) | 17-36 |
| `ToolRuntime.dispatch` 向 Promise 工具转发 `context.signal` | [`packages/ai/src/tool-runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/tool-runtime.ts#L69-L85) | 69-85 |
| `ToolResultValue.make`（字符串默认文本） | [`packages/ai/src/schema/tools.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/schema/tools.ts#L30-L37) | 30-37 |
| `defaultToolResultValue`：字符串为 text，其余为 JSON | [`packages/ai/src/utils/tool-result.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/utils/tool-result.ts#L3-L5) | 3-5 |
| `TextPart.make` 的两种入参 | [`packages/ai/src/schema/messages.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/schema/messages.ts#L60-L89) | 60-89 |
| Promise 连接池 `WebSocket.pool` | [`packages/ai/src/promise-websocket.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/promise-websocket.ts#L8-L12) | 8-12 |
| 连接池 `Settings`（`rotateAfter` / `closeIdleAfter` / `fallback` / 钩子） | [`packages/ai/src/route/transport/websocket-pool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/route/transport/websocket-pool.ts#L54-L80) | 54-80 |
| 连接池默认值（55 分钟轮换、30 分钟空闲） | [`packages/ai/src/route/transport/websocket-pool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/route/transport/websocket-pool.ts#L96-L100) | 96-100 |
| Effect 入口 `Duration.Input` 时间参数 | [`packages/ai/src/generation.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/generation.ts#L62-L72) | 62-72 |
| `TestLLM.layer`（原 `testLayer`） | [`packages/ai/src/testing.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/testing.ts#L138-L142) | 138-142 |
| 官方示例：错误窄化与 `Incomplete` | [`packages/ai/examples/errors/reasons.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/examples/errors/reasons.ts#L6-L27) | 6-27 |
| 官方示例：连接池 WebSocket | [`packages/ai/examples/websocket/pool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/examples/websocket/pool.ts#L5-L29) | 5-29 |
| 官方示例：`Api.make` 自定义 API | [`packages/ai/examples/providers/custom-api.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/examples/providers/custom-api.ts#L5-L41) | 5-41 |
| 官方示例：异步工具与 `running` 结果 | [`packages/ai/examples/tools/async-tools.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/examples/tools/async-tools.ts#L7-L40) | 7-40 |
| `@opencode/sdk` exports 与公开配置 | [`packages/sdk/package.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/sdk/package.json#L18-L25) | 18-25 |
| `@opencode/sdk` 根导出 | [`packages/sdk/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/sdk/src/index.ts#L1-L6) | 1-6 |
| `OpenCode.create`、`InstanceOptions` 与 `Interface` | [`packages/sdk/src/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/sdk/src/opencode.ts#L11-L42) | 11-42 |
| `@opencode/sdk/effect` 入口与 `Interface` | [`packages/sdk/src/effect/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/sdk/src/effect/opencode.ts#L14-L62) | 14-62 |
| `@opencode/sdk/workerd` Durable Object 入口 | [`packages/sdk/src/workerd.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/sdk/src/workerd.ts#L16-L84) | 16-84 |
| `@opencode/client` 公开 exports 配置 | [`packages/client/package.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/package.json#L18-L28) | 18-28 |
| `@opencode/client` Promise 根导出（含 `is*Error` 守卫） | [`packages/client/src/promise/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/promise/index.ts#L3-L29) | 3-29 |
| `OpenCode.make`（共享事件流与 RPC） | [`packages/client/src/promise/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/promise/client.ts#L8-L18) | 8-18 |
| `@opencode/client/effect` 入口与 Schema 再导出 | [`packages/client/src/effect/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/effect/index.ts#L6-L54) | 6-54 |
| `@opencode/client/service` 的 `discover` / `ensure` / `stop` | [`packages/client/src/promise/service.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/promise/service.ts#L18-L173) | 18-173 |
| 关闭期限常量 `shutdownDeadline` / `shutdownLogFlush` | [`packages/client/src/service.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/service.ts#L37-L41) | 37-41 |
| `stopPollAttempts` 按 11.5 秒关闭期限计算 | [`packages/client/src/service-timing.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/service-timing.ts#L14-L28) | 14-28 |
| `plugin.gui` 端点（`GET /api/plugin/gui`） | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/promise/generated/client.ts#L637-L688) | 637-688 |
| `session.generate`（可选 `files` / `skills`） | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/promise/generated/client.ts#L1009-L1020) | 1009-1020 |
| `experimental.session.asset` | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/promise/generated/client.ts#L1233-L1253) | 1233-1253 |
| `experimental.generate.*`（text/image/speech/transcription/video/decisions） | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/promise/generated/client.ts#L1308-L1426) | 1308-1426 |
| `experimental.automation.update`（`PATCH`） | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/promise/generated/client.ts#L1894-L1912) | 1894-1912 |
| `experimental.location.scratch` | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/promise/generated/client.ts#L2401-L2413) | 2401-2413 |
| `permission.*`（含 `reply` 使用 `decision`） | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/promise/generated/client.ts#L2815-L2921) | 2815-2921 |
| 已废弃的顶层兼容别名（`generate` / `session.wait` 等） | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/promise/generated/client.ts#L3417-L3510) | 3417-3510 |
| `SessionGenerateInput`（`files` / `skills` 字段） | [`packages/client/src/promise/generated/types.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/promise/generated/types.ts#L4292-L4312) | 4292-4312 |
| `PluginGuiBundle` 与 `PluginFeatures.gui` | [`packages/client/src/promise/generated/types.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/promise/generated/types.ts#L48-L57) | 48-57 |
| `isSessionNotFoundError` 类型守卫 | [`packages/client/src/promise/generated/types.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/promise/generated/types.ts#L3733-L3738) | 3733-3738 |
| 语音合成与转写入参类型 | [`packages/client/src/promise/generated/types.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/promise/generated/types.ts#L4768-L4788) | 4768-4788 |

**关键导出**：
- `OpenCode.create()`（`@opencode/sdk`）：创建进程内嵌入式 Host，通过 `sessions` / `events` / `plugin` 操作，支持 `await using`
- `OpenCode.make()`（`@opencode/client`）：创建基于 `fetch` 的零 Effect 远程客户端，统一访问 `/api/*`
- `AI.make()` / `ai`（`@opencode/ai`）：Promise-first 多厂商模型调用入口，内置 `text`、`generate`、`stream`、`loop`、`image`、`decision`、`embedding`、`video`、`speech`、`transcription`；`AI.make` 的客户端支持 `dispose()` 与 `await using`
- `AIError`：`v2.6` 起所有失败的唯一错误类，`reason._tag` 区分 17 种原因

</details>
