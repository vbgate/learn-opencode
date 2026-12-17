---
title: "5.12b 插件进阶：OpenCode v2 事件流、域变换与认证集成 | OpenCode 教程"
subtitle: "OpenCode v2 事件订阅、域变换、功能钩子与 Integration 扩展"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.12b"
duration: "30 分钟"
practice: "40 分钟"
level: "进阶"
description: "学习 OpenCode v2.6.3 插件进阶开发：掌握 @opencode/plugin 的 Promise 与 Effect 双 API、事件流订阅、域 Transform、6 大运行域 Hook（含 v2.6 新增的 experimental.step）、工具注册及 Integration 认证扩展。"
tags:
  - "插件"
  - "钩子"
  - "事件流"
  - "Integration"
  - "高阶扩展"
prerequisite:
  - "5.12a 插件基础"
---

# 插件进阶

> 💡 **一句话总结**：OpenCode `v2.6.3` 把插件能力拆成「事件流订阅」「状态域 Transform」「运行时 Hook」三条清晰通道，并用 `ctx.integration` 全面取代了旧版 `auth` 钩子。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/plugins-advanced-notes.mini.webp"
     alt="5.12b 插件进阶学霸笔记"
     data-zoom-src="/images/5-advanced/plugins-advanced-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

::: warning ⚠️ 版本对齐说明（OpenCode v2.6.3）
本文与 [5.12a 插件基础](./12a-plugins-basics) 统一以 OpenCode **`v2.6.3`** 源码为准（[5.12c Hook 教程](./12c-hooks) 目前仍以 `v2.5.1` 为基准；对照两个 tag 的源码，Hook 定义只新增了 `experimental.step`，其余 15 个保持不变）。升级时注意三点：
1. **没有 v1 `@opencode-ai/plugin` 运行时兼容层**：`opencode.json` 中的旧 `plugin` 字段会自动归一化为 `plugins`，但插件代码本身必须迁移到 **`@opencode/plugin`**（`export default Plugin.define({ id, setup })`）或 **`@opencode/plugin/effect`**（`export default Plugin.define({ id, effect })`）。旧版返回大字典的插件在加载阶段会直接触发 `PluginModule.LoadError`。
2. **钩子与事件全面重构**：不再使用 `event` 回调、`config` 钩子、`chat.params`、`permission.ask`、`auth` 或 `bash` 工具名；改为按领域调用 `ctx.event.subscribe`、`ctx.<domain>.transform`、`ctx.<domain>.hook` 与 `ctx.integration.transform`。
3. **`v2.6` 在这套模型上补了几个口子**（契约不变，只是更顺手）：会话 Hook 新增 `experimental.step`（现在共 16 个）；`ctx.experimental.generate` 开放转写 `transcription`；OAuth 授权结果可带 `notice`；会话不存在统一抛公开的 `SessionNotFoundError`。桌面 GUI 插件在 `v2.6` 换成了 Psychoscript，属于另一套契约，见 [5.12a 插件基础](./12a-plugins-basics)。
:::

## 学完你能做什么

- 分清 `@opencode/plugin` 的 **Promise API** 与 **Effect API**，并知道如何在过渡期同时兼容 v1 与 v2 发包
- 用 `ctx.event.subscribe` 按类型过滤订阅 `v2.6.3` 服务端公共事件流，并配合 `AbortController` 做热重载清理
- 用 `ctx.<domain>.transform` + `reload()` 改写 `provider`、`model`、`agent`、`command`、`tool`、`mcp`、`skill` 等领域注册表
- 分清 v1 旧钩子与 `v2.6.3` 6 大运行域 Hook 的对应关系，写出安全拦截与参数定制插件，并用 `experimental.step` 在每个模型步骤前补充消息
- 用 `ctx.integration.transform` 与 `ctx.integration.connection` 实现支持 `key` / `env` / `oauth` / `command` / `external` 五类认证方式的集成扩展
- 结合 `ctx.storage` 持久化插件状态，完成一个可热重载的实战插件

---

## 一、双 API 契约与 v1 过渡写法

在 `v2.6.3` 中，服务端插件包统一为 **`@opencode/plugin`**，提供两套能力完全对等的入口：

| 维度 | Promise API（推荐） | Effect API |
| --- | --- | --- |
| 导入路径 | `@opencode/plugin` | `@opencode/plugin/effect` |
| 入口契约 | `Plugin.define({ id, setup })` | `Plugin.define({ id, effect })` |
| 异步模型 | `async / await`、`Promise`、`AbortSignal` | `Effect.gen`、`Stream`、`Scope` |
| 资源清理 | `setup` 返回 `() => void \| Promise<void>` | 随 `Scope.Scope` 自动释放（`Effect.addFinalizer`） |
| 适用场景 | 大多数业务插件、团队内部扩展 | OpenCode 内置插件、已有 Effect 技术栈工程 |

OpenCode 宿主在加载插件时会把 `effect` 与 `@opencode/plugin` 解析到同一份运行时实例，两套 API 在核心层的注册表、Hook 引擎和存储上是完全互通的（`fromPromise` 适配器在内部把 Promise 插件桥接成 Effect 插件）。

::: details 📦 发包过渡期：同一 npm 包如何临时兼顾 v1（1.18.29+）与 v2？
OpenCode `v2.6.3` 不提供 v1 钩子的自动翻译层。如果你维护公开 npm 插件且短期内还要兼容 OpenCode `1.18.29+`，可以在默认导出对象里同时提供 v2 的 `id` / `setup` 与 v1 的 `server()`：

```ts
// src/index.ts
import { Plugin } from "@opencode/plugin"

export default {
  // OpenCode v2 读取 id 与 setup（或 effect），忽略 server()
  ...Plugin.define({
    id: "my-org.example",
    async setup(ctx) {
      await ctx.tool.hook("execute.before", (event) => {
        console.log("[v2] tool:", event.tool)
      })
    },
  }),
  // OpenCode v1（1.18.29+）调用 server()
  async server() {
    return {
      "tool.execute.before": async (input: { tool: string }) => {
        console.log("[v1] tool:", input.tool)
      },
    }
  },
}
```

两套实现相互独立，不会互相转换钩子；等不再需要支持 v1 时直接删掉 `server()` 即可。
:::

---

## 二、v2 插件的三条扩展通道

早期 v1 只有「事件钩子」和「功能钩子」两类概念；到了 `v2.6.3`，插件能力被拆分成三条职责清晰、互不干扰的通道：

| 通道 | 核心方法 | 特点与生命周期 | 典型用途 |
| --- | --- | --- | --- |
| **事件流订阅** | `ctx.event.subscribe({ types?, signal? })` | 被动只读，按需过滤；返回 `AsyncIterable` | 审计日志、完成通知、指标统计、驱动外部刷新 |
| **状态域 Transform** | `ctx.<domain>.transform(editor)` + `reload()` | 同步、可重放的注册表编辑；卸载或 `dispose()` 自动撤销 | 注册工具/命令/Agent/Integration、调整模型与 Provider、管理 MCP/Skill |
| **运行时 Hook** | `ctx.<domain>.hook(name, fn, opts?)` | 拦截实时流程，接收单个可变 `event` 对象；按插件顺序依次执行 | 拦截工具参数与输出、干预权限评估、改写模型请求与 HTTP 流量、定制压缩与 Shell |

> 所有 `transform()` 与 `hook()` 调用都会返回 `Registration` 句柄（带 `await registration.dispose()`）。插件卸载或热重载时，所有未手动释放的注册会自动清理，不需要手工记录卸载列表；只有像事件流循环、定时器或子进程这类自建资源，才需要在 `setup` 返回的清理函数中手动终止。

---

## 三、事件流订阅（`ctx.event.subscribe`）

<AdInArticle />

在 `v2.6.3` 中，事件不再通过 `event: async ({ event }) => ...` 回调接收，字段名也从 `event.properties` 统一为 **`event.data`**。通过 `ctx.event.subscribe()` 获取异步迭代器，并传入 `types` 做服务端类型过滤与 TypeScript 自动窄化：

```ts
// .opencode/plugins/event-watcher.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.event-watcher",
  setup: (ctx) => {
    const controller = new AbortController()

    void (async () => {
      for await (const event of ctx.event.subscribe({
        types: ["session.created", "session.execution.succeeded", "filesystem.changed"],
        signal: controller.signal,
      })) {
        if (event.type === "session.execution.succeeded") {
          console.log("会话执行完成:", event.data.sessionID)
        }
        if (event.type === "filesystem.changed") {
          console.log("文件变更:", event.data)
        }
      }
    })().catch(() => {})

    // 插件卸载或热重载时干净结束事件流
    return () => controller.abort()
  },
})
```

::: info ℹ️ 事件流订阅的两个边界规则
1. **插件收不到 `server.connected` 与 `experimental.space.*`**：插件运行在服务端进程内部（而非外部 SSE 客户端），类型系统与运行时都会自动排除这两类事件；传入未知事件名会在服务端日志里打印告警并忽略。
2. **注意事件负载上的 `location`**：`ctx.location` 代表的是「当前插件加载的工作目录」，而事件流可能跨位置分发。涉及具体会话或工作目录时，应优先读取事件负载里的 `event.data` 或 `event.location`。
:::

### `v2.6.3` 常用公共事件分类速查

以下事件均取自 `EventManifest.ServerDefinitions`（`packages/schema/src/event-manifest.ts`）：

| 分类 | `v2.6.3` 真实事件 `type` | 触发时机与说明 |
| --- | --- | --- |
| **会话生命周期** | `session.created` / `session.deleted` / `session.forked` / `session.renamed` / `session.moved` / `session.archived` / `session.unarchived` | 会话创建、删除、分叉、重命名、切目录与归档 |
| **会话执行与状态** | `session.execution.started` / `succeeded` / `failed` / `interrupted`、`session.status` | 监测每轮推理开始、成功、失败、中断及 `idle/busy/retry` 切换（**推荐替代已废弃的 `session.idle`**） |
| **步骤与流式内容** | `session.step.started` / `first-token` / `streamed` / `ended` / `failed`、`session.text.*`、`session.reasoning.*` | 模型 step 与文本/推理流阶段变化 |
| **工具执行** | `session.tool.called` / `progress` / `success` / `failed` / `durable` | 工具调用发起、进度更新与成功/失败结算 |
| **压缩、指令与回退** | `session.compaction.started` / `delta` / `ended` / `failed`、`session.instructions.updated`、`session.revert.staged` / `committed` / `cleared` | 上下文压缩（替代旧 `session.compacted`）、动态指令更新与回退 |
| **权限与交互表单** | `permission.asked` / `permission.replied`、`form.created` / `replied` / `cancelled` | 权限审批发起与答复（替代旧 `permission.updated`）、表单交互 |
| **文件、VCS 与 Worktree** | `filesystem.changed`、`vcs.branch.updated`、`worktree.updated` / `resolved` | 工作区文件变更（替代旧 `file.edited` / `file.watcher.updated`）、分支与 Worktree 状态 |
| **会话媒体与后台任务** | `session.asset.added` / `updated` / `removed`、`experimental.job.updated` | 会话媒体资产的增删改；后台任务开始、转入后台或结束（实验性） |
| **MCP 与配置/插件** | `config.updated`、`plugin.updated`、`mcp.status.changed` / `mcp.resources.changed` / `experimental.mcp.event` | 配置重载、插件状态变化、MCP 连接与推送事件 |
| **凭据与注册表更新** | `credential.updated` / `switched`、`integration.updated`、`provider.updated`、`model.updated`、`agent.updated`、`command.updated`、`skill.updated` | 账号切换以及各域注册表刷新 |
| **产物、密钥与推送** | `artifact.updated`、`env_secret.updated`、`experimental.push.updated` | 交互式 Artifacts、环境密钥与手机推送的状态变化 |
| **Shell / PTY / TUI / 安装 / RPC** | `shell.created` / `exited` / `deleted`、`pty.*`、`persistent-pty.*`、`tui.prompt.append` / `command.execute` / `toast.show` / `session.select`、`installation.updated` / `update-available`、`rpc.*` | 终端进程、TUI 交互、版本更新与插件自定义 RPC 事件 |

> 避坑提醒：早期 v1 教程里的 `command.executed`、`lsp.client.diagnostics`、`lsp.updated`、`message.updated`、`todo.updated`、`file.edited` 均已不在 `v2.6.3` 服务端公共事件流（`EventManifest.ServerDefinitions`）中。

---

## 四、状态域 Transform：取代 v1 `config` 钩子

OpenCode `v2.6.3` 不再暴露一个巨大的可变 `config` 对象让插件随意改写。相反，每个有状态的领域都有自己独立的 `transform` 与 `reload`：

```text
ctx.agent        ctx.command      ctx.integration   ctx.mcp
ctx.model        ctx.provider     ctx.reference     ctx.skill
ctx.tool         ctx.vcs          ctx.websearch     ctx.worktree
```

**Transform 的三条核心规则**：
1. **回调必须同步且轻量**：每次注册、移除或 `reload()` 都会按注册顺序把所有活跃 Transform 重新回放一遍。外部 I/O（如拉取远端模型列表）应在回调外异步加载并缓存到变量，数据变化后再调 `await ctx.<domain>.reload()`。
2. **`ctx.provider` 与 `ctx.model` 已拆分**：早期内测版曾用 `ctx.catalog.transform`，`v2.6.3` 已正式拆为两段。`ctx.provider.transform` 负责注入或修改 Provider 配置与源模型定义；`ctx.model.transform` 在 Provider 可用性解析完成后，对所有活跃 Provider 的候选模型统一做过滤、改名或设默认模型。
3. **修改立刻对后续读取生效**：哪怕还在 `setup()` 里，注册完 `transform` 后马上调 `ctx.model.list()` 或 `ctx.tool.list()` 就能看到最新结果。

```ts
// .opencode/plugins/model-policy.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "company.model-policy",
  setup: async (ctx) => {
    // 1. 给指定 Provider 注入团队统一请求头
    await ctx.provider.transform((editor) => {
      editor.update("anthropic", (provider) => {
        provider.headers = { ...provider.headers, "x-team": "platform" }
      })
    })

    // 2. 过滤掉输出价格高于 $20 的模型（provider 刷新时也会自动重跑）
    await ctx.model.transform((editor) => {
      editor
        .list()
        .filter((model) => model.cost.some((tier) => tier.output > 20))
        .forEach((model) => {
          editor.remove(model.providerID, model.id)
        })
    })

    // 3. 注册一个专属代码审查子代理与快捷命令
    await ctx.agent.transform((editor) => {
      editor.update("sec-reviewer", (agent) => {
        agent.description = "专注检查安全漏洞的子代理"
        agent.mode = "subagent"
        agent.system = "重点审查鉴权绕过、注入风险与敏感信息泄露，只报告可复现问题。"
      })
    })

    await ctx.command.transform((editor) => {
      editor.add({
        name: "sec-review",
        description: "触发当前变更的安全审查",
        execute: async ({ sessionID, prompt, delivery }) => {
          await ctx.session.prompt({
            ...prompt,
            sessionID,
            text: `请调用 @sec-reviewer 检查当前代码变更。\n\n${prompt.text}`,
            delivery,
          })
        },
      })
    })
  },
})
```

---

## 五、功能钩子（运行时 Hook）全貌与 v1 迁移对照

`v2.6.3` 的运行时 Hook 分布在 **6 个运行域**（`packages/core/src/plugin/hooks.ts`）：`session`、`tool`、`permission`、`shell`、`aisdk` 和 `experimental.push`。与 v1 最大的区别在于：
- 全部改为在 `setup(ctx)` 内命令式调用 `ctx.<domain>.hook(name, handler, options?)`；
- 回调只接收**单个可变 `event` 对象**，直接原地修改字段生效；
- 事件带 `model` 字段的 `session` Hook 与 `aisdk` Hook 支持传第三个参数 `{ providerID: "..." }`，把拦截精准限定到单个模型提供商；`fork`、`prompt`、`experimental.step`、`experimental.idle` 这类不带 `model` 的事件做不到按 provider 过滤。

### v1 旧钩子 → `v2.6.3` 真实状态对照

| v1 旧钩子名 | `v2.6.3` 归属 | 对应写法与核心变化 |
| --- | --- | --- |
| `event` | 改为事件流 | `ctx.event.subscribe({ types?, signal? })`（字段 `event.data`） |
| `config` | 改为分域 Transform | 按领域改用 `ctx.provider / model / agent / mcp / tool.transform(...)` |
| `tool` / `tool.definition` | 改为工具域 Transform | 全局改用 `ctx.tool.transform(...)`；按单次会话改用 `ctx.session.hook("context", ...)` 改 `event.tools` |
| `auth` | 改为 Integration 域 | 改用 `ctx.integration.transform(...)` 与 `ctx.integration.connection.*` |
| `chat.message` | v2 原生 Hook（已更名） | `ctx.session.hook("prompt", fn)`：入队前修改 `event.prompt` / `metadata` / `delivery`（不可按 provider 过滤） |
| `chat.params` | v2 原生 Hook（已合并） | `ctx.session.hook("context", fn)`：修改 `event.options`（如 `temperature`、`maxTokens`、Provider 语义参数） |
| `chat.headers` | v2 原生 Hook（已拆分） | `ctx.session.hook("model.request", fn)` 改 `headers`/`baseURL`；需改原生 HTTP 报文用 `http.request` |
| `experimental.chat.system.transform` / `messages.transform` | v2 原生 Hook（已转正合并） | `ctx.session.hook("context", fn)`：直接编辑 `event.system` 与 `event.messages`（另有 `compaction` / `generate` / `title` 独立钩子） |
| `experimental.session.compacting` | v2 原生 Hook（已转正） | `ctx.session.hook("compaction", fn)`：改 `event.system`/`messages`，或设 `event.result` 直接跳过压缩模型 |
| `permission.ask` | v2 原生 Hook（已更名） | `ctx.permission.hook("evaluate", fn)`：修改 `event.effect`（`"allow" \| "ask" \| "deny"`）与 `event.message` |
| `tool.execute.before` / `.after` | v2 原生 Hook（域方法化） | `ctx.tool.hook("execute.before" \| "execute.after", fn)`；注意内置命令工具名已改为 **`shell`** |
| `shell.env` | v2 原生 Hook（能力扩展） | `ctx.shell.hook("create.before", fn)`：除 `env` 外还可改 `command`、`cwd`、`timeout`、`shell` |
| `command.execute.before`、`experimental.text.complete`、`experimental.compaction.autocontinue`、`experimental.provider.small_model` | **v2 无直接对应钩子** | 需按真实意图改用 `ctx.command.transform`、`session.prompt`、模型/事件 API 重新设计 |
| —（v2 新增） | v2 原生 / 实验性 Hook | `session`：`fork`、`generate`、`title`、`http.request`/`http.response`、`retry`、`experimental.model.resolve`、`experimental.ws.*`、`experimental.step`、`experimental.idle`；`aisdk`：`sdk`/`language`；`experimental.push`：`send` |

### 关键功能钩子实战速览

> 本节聚焦高频组合模式；其余 Session Hook 的逐项实战、不破 Prompt Cache 的 `ctx.session.instructions.entry` 以及 `session.http.request` 直接短接响应（`event.response`），请结合 [5.12c Hook 教程](./12c-hooks) 一起阅读（12c 覆盖 `v2.5.1` 的 15 个，本课补充 `v2.6` 新增的 `experimental.step`）。

#### 1. 会话请求分层拦截（`prompt` / `context` / `model.request` / `retry`）

```ts
// .opencode/plugins/session-controls.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "company.session-controls",
  setup: async (ctx) => {
    // 1. 用户输入持久化入队前：脱敏并打上 metadata（后续 context hook 可只读访问）
    await ctx.session.hook("prompt", (event) => {
      event.prompt.text = event.prompt.text.replaceAll("INTERNAL_TOKEN", "[REDACTED]")
      event.metadata = { ...event.metadata, sanitized: true }
    })

    // 2. 主模型请求前：按 Provider 调整生成参数与系统提示
    await ctx.session.hook(
      "context",
      (event) => {
        event.system.push({ type: "text", text: "回答代码评审问题时优先给出可验证的文件路径和行号。" })
        event.options.temperature = 0.2
        event.options.maxTokens = 8_000
      },
      { providerID: "openai" },
    )

    // 3. 构造模型请求客户端前：添加链路追踪头（支持按 event.kind 区分 primary/compaction/title/generate）
    await ctx.session.hook("model.request", (event) => {
      event.headers["X-Session-ID"] = event.sessionID
      event.headers["X-Request-Kind"] = event.kind
    })

    // 4. 失败重试策略定制：429 限流固定等待 10 秒，第 3 次起停止重试
    await ctx.session.hook("retry", (event) => {
      if (event.error.status === 429) {
        event.decision = { retry: true, delay: 10_000 }
        return
      }
      if (event.attempt >= 3) {
        event.decision = { retry: false }
      }
    })
  },
})
```

#### 2. 工具、权限与 Shell 联合护栏

注意工具名已从 v1 的 `bash` 改为 **`shell`**，且只有 `tool.execute.before` 允许抛错拒绝单次调用（`execute.after` 仅用于观测和修改 `event.result` / `event.error`）：

```ts
// .opencode/plugins/safety-guard.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "company.safety-guard",
  setup: async (ctx) => {
    // 拦截危险 shell 命令（在 execute.before 中抛错即可拒绝本次调用并反馈给模型）
    await ctx.tool.hook("execute.before", (event) => {
      if (event.tool !== "shell") return
      const input = event.input as { command?: string } | undefined
      if (input?.command?.includes("rm -rf")) {
        throw new Error("安全策略：禁止执行包含 rm -rf 的 Shell 命令")
      }
    })

    // 工具执行后附带观测元数据
    await ctx.tool.hook("execute.after", (event) => {
      if (event.status === "completed") {
        event.result = {
          ...event.result,
          metadata: { ...event.result.metadata, observedAt: new Date().toISOString() },
        }
      }
    })

    // 权限评估（仅在规则结果为 allow / ask 时触发；显式配置的 deny 不可被钩子推翻）
    await ctx.permission.hook("evaluate", (event) => {
      if (event.action === "read" && event.resources.every((p) => p.startsWith("/safe/"))) {
        event.effect = "allow"
      }
    })

    // Shell 进程创建前收紧超时并注入环境变量
    await ctx.shell.hook("create.before", (event) => {
      event.timeout = Math.min(event.timeout, 60_000)
      event.env.CI = "1"
    })
  },
})
```

#### 3. AI SDK 底层钩子（`ctx.aisdk.hook`）

如果你需要为特定 Provider 接入自定义 `@ai-sdk/*` 适配实例或切换语言模型路由，可以使用 `ctx.aisdk.hook("sdk" | "language", fn, { providerID? })`：

```ts
await ctx.aisdk.hook(
  "language",
  (event) => {
    // 例如将指定 provider 统一路由到 Responses API
    event.language = event.sdk.responses(event.model.modelID)
  },
  { providerID: "xai" },
)
```

#### 4. 每个模型步骤前补充消息（`experimental.step`）

`v2.6` 新增的 `experimental.step` 在**每个模型步骤开始前**触发，排在下一步要投递的输入之前；步骤内刚发生过压缩时会再触发一次。`event.first` 告诉你这是不是会话空闲后的第一步；`event.messages` 里的内容会在步骤前写入历史并作为 user 消息发给模型，它们跳过收件箱，既不会唤醒会话也不算一次 prompt：

```ts
await ctx.session.hook("experimental.step", (event) => {
  // 只在一轮工作的第一步插话，避免每一步都刷屏
  if (!event.first) return
  event.messages.push({
    text: "动手前先列出你打算修改的文件。",
    // 没有 description 的消息在时间线里是隐藏的；想在记录里看到就写上
    description: "步骤检查点提醒",
  })
})
```

---

## 六、在插件中注册自定义工具

在 `v2.6.3` 中，自定义工具不再从插件返回 `{ tool: { ... } }` 字典，而是通过 **`ctx.tool.transform`** 同步注册。参数 `input`（及可选 `output`）同时支持 **JSON Schema**、**Effect Schema** 和 **Standard Schema v1（含 Zod v4）**，执行器返回结构化对象 `{ content?, output?, metadata? }`：

```ts
// .opencode/plugins/custom-tool-demo.ts
import { Schema } from "effect"
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "company.tools",
  setup: async (ctx) => {
    await ctx.tool.transform((editor) => {
      // 可选：声明命名空间，供 Code Mode 目录分组展示
      editor.namespace({
        name: "acme",
        description: "团队内部运维与查询工具",
      })

      editor.add({
        name: "health_check",
        description: "检查内部服务的健康状态",
        // codemode 默认为 true（收进 execute 沙箱）；设为 false 可直接暴露为直连工具
        options: { namespace: "acme", codemode: true, permission: "acme_health" },
        input: Schema.Struct({
          service: Schema.String.annotate({ description: "服务名称，如 billing" }),
        }),
        output: Schema.Struct({
          service: Schema.String,
          ok: Schema.Boolean,
          status: Schema.Number,
        }),
        execute: async ({ service }, context) => {
          // 1. 发起权限审批（复用 OpenCode 统一权限体系）
          await ctx.permission.assert({
            sessionID: context.sessionID,
            agent: context.agent,
            source: { type: "tool", messageID: context.messageID, id: context.id },
            action: "acme_health",
            resources: [service],
            save: [service],
          })

          // 2. 推送实时进度，并用 context.signal 支持协作取消
          await context.progress({ status: `checking ${service}` })
          const res = await fetch(`https://status.internal/${encodeURIComponent(service)}`, {
            signal: context.signal,
          })

          return {
            output: { service, ok: res.ok, status: res.status },
            content: `${service} 返回 HTTP ${res.status}`,
          }
        },
      })
    })
  },
})
```

::: tip 💡 读懂 `context.signal`：协作式停止
Promise 适配器会把宿主的 `context.signal` 原样转发给 `execute(input, context)`。这个 signal 在调用被中断时中止；如果工具读过它，用户点「停止」时它也会中止，工具随后返回或抛出的内容仍会作为这次调用的结果上报，而不是被硬生生打断。所以像上面那样把 `signal` 传给 `fetch`，既是取消，也是最礼貌的停止方式。这套转发在插件适配器里早已存在；`v2.6` 补上的是 `@opencode/ai` 侧 `ToolRuntime.dispatch` 的同款转发，见 [5.10c SDK v2](./10c-sdk-v2)。
:::

关于 Schema 选型、Code Mode 暴露规则、`ToolContext.signal` 协作取消机制、输出截断与权限管控的完整实战，请继续看下一课 [5.13 自定义工具](./13-custom-tools)。

---

## 七、认证与外部服务集成：`ctx.integration` 全解

在 `v2.6.3` 中，v1 的 `auth: { provider, methods, loader }` 钩子已被彻底移除，统一升级为 **`ctx.integration`** 域。它不仅服务于大模型 Provider，还可以为任意外部服务（企业网关、工单系统、内部搜索、代码托管）提供标准化登录、凭据加密保存、多账号切换、自动刷新与状态上报。

### 1. 五种原生认证方法（`IntegrationMethod`）

`packages/plugin/src/promise/integration.ts` 与 `packages/schema/src/integration.ts` 定义了 5 种认证方法：

| `type` | 必填/常用字段 | 适用场景 |
| --- | --- | --- |
| `"key"` | `label?`、`form?` | API Key / PAT 密钥登录，支持附带自定义表单收集租户、域名等附加信息 |
| `"env"` | `names: string[]` | 自动从指定环境变量读取凭据（如 `["ACME_API_KEY", "ACME_TOKEN"]`） |
| `"oauth"` | `id`、`label`、`form?` + `authorize`、`refresh?`、`revoke?`、`label?` | 浏览器 OAuth 授权；`mode: "auto"`（本地回调 + 可选 `submit(redirect)` 兼容远程粘贴回跳链接）或 `mode: "code"`（手动粘贴授权码）；授权结果可带 `notice?`（登录期间展示的说明，如适用条款）与 `expiresAt?` |
| `"command"` | `id`、`label`、`command: string[]` | 调用外部 CLI 登录命令（如 `["acme", "login"]`）完成登录 |
| `"external"` | `id`、`label`、`form?` | 凭据完全托管在外部工具中（如内置 Claude Agent 使用 `claude auth login`），OpenCode 只记录连接选择 |

其中 `form` 取代了 v1 的 `prompts`，使用结构化 `Form.Fields`（`packages/schema/src/form.ts`），支持 `string`、`number`、`integer`、`boolean`、`multiselect`、`external` 六类字段，并支持用 `when: [{ key, op: "eq" | "neq", value }]` 按前面字段的值动态显隐。

### 2. 注册认证方法与读取活跃连接

```ts
// .opencode/plugins/acme-auth.ts
import { Integration, Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "company.acme-auth",
  setup: async (ctx) => {
    // 1. 注册集成名称与多种认证方式
    await ctx.integration.transform((editor) => {
      editor.update("acme", (integration) => {
        integration.name = "Acme Internal Platform"
      })

      // 方式 A：支持从环境变量免登录读取
      editor.method.update({
        integrationID: "acme",
        method: { type: "env", names: ["ACME_API_KEY"] },
      })

      // 方式 B：API Key + 自定义表单字段（收集网关地址）
      editor.method.update({
        integrationID: "acme",
        method: {
          type: "key",
          label: "Acme API Key",
          form: [
            {
              type: "string",
              key: "endpoint",
              title: "网关地址",
              default: "https://api.acme.internal",
              pattern: "^https?://\\S+$",
              required: true,
            },
          ],
        },
      })

      // 方式 C：OAuth 授权码流程（支持自动 refresh 与登出时 revoke）
      editor.method.update({
        integrationID: "acme",
        method: { id: "acme-oauth", type: "oauth", label: "Acme SSO 登录" },
        authorize: async () => ({
          url: "https://sso.acme.internal/oauth/authorize?client_id=opencode",
          instructions: "请在浏览器完成 SSO 登录后粘贴授权码",
          notice: "登录即表示你同意 Acme 内部平台的使用条款。",
          mode: "code",
          callback: async (code) => {
            const res = await fetch("https://sso.acme.internal/oauth/token", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ code }),
            })
            const tokens = (await res.json()) as {
              access_token: string
              refresh_token: string
              expires_in: number
            }
            return {
              type: "oauth",
              methodID: Integration.MethodID.make("acme-oauth"),
              access: tokens.access_token,
              refresh: tokens.refresh_token,
              expires: Date.now() + tokens.expires_in * 1_000,
            }
          },
        }),
        refresh: async (credential) => {
          const res = await fetch("https://sso.acme.internal/oauth/token", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ grant_type: "refresh_token", refresh_token: credential.refresh }),
          })
          const tokens = (await res.json()) as { access_token: string; expires_in: number }
          return {
            ...credential,
            access: tokens.access_token,
            expires: Date.now() + tokens.expires_in * 1_000,
          }
        },
      })
    })

    // 2. 在业务请求或模型调用前解析当前活跃连接与凭据
    await ctx.session.hook(
      "model.request",
      async (event) => {
        const active = await ctx.integration.connection.active("acme")
        if (!active) return
        const credential = await ctx.integration.connection.resolve(active)
        if (!credential) return

        if (credential.type === "oauth") {
          event.headers.authorization = `Bearer ${credential.access}`
        } else if (credential.type === "key") {
          event.headers.authorization = `Bearer ${credential.key}`
        }
      },
      { providerID: "acme" },
    )
  },
})
```

如果外部登录失效（例如本地 CLI 过期或远端吊销），插件还可以调用 `await ctx.integration.connection.status({ integrationID, connection, status: { status: "needs_auth", message: "..." } })` 向 CLI 与桌面端上报告警，并在恢复后传 `status: undefined` 清除状态。

---

## 八、持久化存储（`ctx.storage`）与跨端 RPC（`ctx.rpc`）

进阶插件常需要跨会话保存状态，或让服务端插件与 TUI 等界面侧扩展通信：

- **插件隔离存储（`ctx.storage`）**：底层以 `plugin:<hex(pluginID)>:` 为键前缀做强隔离，支持 `get(key)`、`set(key, json)`、`remove(key)` 与按前缀分页扫描 `scan({ prefix, after?, limit? })`，无需自己读写临时 JSON 文件。
- **强类型 RPC（`ctx.rpc`）**：插件可在 `./rpc` 入口声明可移植契约，服务端调用 `ctx.rpc.register(definition, handlers)` 注册方法并通过 `registration.events.emit(...)` 推送自定义 `rpc.*` 事件，供 TUI 或其他客户端类型安全调用。桌面端的 Psychoscript GUI 插件通过宿主的 `Server` 服务发起 `Server.RpcAsync(rpcId, method, input)`（即 `POST /api/rpc/<rpcId>/<method>`）来调用这些方法。

---

## 九、完整实战：会话耗时追踪与请求标头插件

下面把旧版的「时间追踪插件」完整重写为 `v2.6.3` 规范写法，综合运用事件流订阅、`ctx.storage` 持久化、`model.request` 钩子与清理函数：

```ts
// .opencode/plugins/time-tracking.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.time-tracking",
  setup: async (ctx) => {
    const startTimes = new Map<string, number>()
    const controller = new AbortController()

    // 1. 订阅会话开始与成功完成事件，记录每轮耗时并持久化统计
    void (async () => {
      for await (const event of ctx.event.subscribe({
        types: ["session.execution.started", "session.execution.succeeded"],
        signal: controller.signal,
      })) {
        const sessionID = event.data.sessionID

        if (event.type === "session.execution.started") {
          startTimes.set(sessionID, Date.now())
          continue
        }

        const startedAt = startTimes.get(sessionID)
        if (!startedAt) continue
        startTimes.delete(sessionID)

        const durationMs = Date.now() - startedAt
        const prev = (await ctx.storage.get(`stats/${sessionID}`)) as
          | { runs: number; totalMs: number }
          | undefined
        await ctx.storage.set(`stats/${sessionID}`, {
          runs: (prev?.runs ?? 0) + 1,
          totalMs: (prev?.totalMs ?? 0) + durationMs,
        })
        console.log(`[time-tracking] ${sessionID} 本轮耗时 ${Math.round(durationMs / 1000)}s`)
      }
    })().catch(() => {})

    // 2. 为所有模型请求自动附加会话追踪头
    await ctx.session.hook("model.request", (event) => {
      event.headers["X-Session-ID"] = event.sessionID
    })

    // 3. 热重载或卸载时中止后台事件监听循环
    return () => {
      controller.abort()
      startTimes.clear()
    }
  },
})
```

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 导入 `@opencode-ai/plugin` 或导出命名函数导致加载失败 | `v2.6.3` 没有 v1 兼容运行时，强制校验默认导出 | 改用 `@opencode/plugin` 与 `export default Plugin.define({ id, setup })` |
| 调用 `ctx.catalog.transform` 报错 | `catalog` 域已拆分为 `ctx.provider` 与 `ctx.model` | Provider 源定义改 `ctx.provider.transform`，模型筛选与覆盖改 `ctx.model.transform` |
| 在 `transform` 回调里写了 `async` 等待接口返回 | 所有域 `transform` 编辑器都要求同步执行 | 先在外部 `await` 拿到数据并缓存，变更后再调 `await ctx.<domain>.reload()` |
| 订阅 `session.idle` 或 `file.edited` 行为异常/收不到 | `session.idle` 已标为 deprecated，`file.edited` 已移除 | 改订阅 `session.execution.succeeded` / `session.status` 与 `filesystem.changed` |
| 在 `tool.execute.before` 里拦截 `bash` 始终不命中 | v2 内置终端工具已更名为 `shell` | 条件改为 `event.tool === "shell"` |
| `permission.evaluate` 没拦截到被配置 `deny` 的操作 | 显式 `deny` 规则直接生效，不会进入 `evaluate` 钩子 | 仅对 `allow` / `ask` 决策做二次评估，硬禁策略直接在 `permissions` / `policies` 配置 |
| 插件热重载后同一事件打印多次 | 事件流未绑定 `AbortController` 清理 | 在 `setup` 返回的 cleanup 中调用 `controller.abort()` |
| 调 `ctx.session.*` 报 `_tag: "SessionNotFoundError"` | 会话已被删除或不存在；Promise 适配器会把内部的 `Session.NotFoundError` 统一映射成这个公开错误 | 用 `@opencode/client` 导出的 `isSessionNotFoundError(error)` 判断，跳过或重建会话 |
| 用户点了停止，工具里的请求还在跑 | 没有读取 `context.signal`，宿主只能硬中断 | 读取 `context.signal` 并传给 `fetch` 等调用，做成协作式停止 |
| `experimental.step` 里追加的消息在界面上看不到 | 没有 `description` 的消息在时间线里默认隐藏 | 想在记录里可见就补上 `description` |
| 给 `prompt` 或 `experimental.step` 钩子传 `{ providerID }` 报类型错误 | 这些事件不带 `model` 字段，无法按 provider 过滤 | 只对带 `model` 的 Hook 传第三个参数，其余在回调里自行判断 |

---

## 本课小结

你学会了：

1. `@opencode/plugin`（Promise API）与 `@opencode/plugin/effect`（Effect API）的统一契约，以及面向旧版的过渡双导出模式
2. 用 `ctx.event.subscribe` 按 `types` 过滤订阅 `v2.6.3` 服务端公共事件流，并用 `AbortSignal` 正确释放
3. 用分域 `transform` + `reload()` 替代旧版全局 `config` 钩子，以及 6 大运行域 Hook 的真实用法与 v1 迁移对照，包括 `v2.6` 新增的 `experimental.step`
4. 用 `ctx.tool.transform` 注册自定义工具（读懂 `context.signal` 的协作式停止），用 `ctx.integration.transform` + `connection` 实现 5 类认证与外部服务集成（OAuth 授权结果可带 `notice`）

---

## 相关资源

- [5.12a 插件基础](./12a-plugins-basics) - 插件安装、`plugin.use` 安全策略与 Psychoscript 桌面 GUI 插件入门
- [5.12c Hook 教程](./12c-hooks) - Session Hook 逐项实战、`instructions.entry` 与 `session.http.request`（目前以 `v2.5.1` 为基准，共 15 个 Hook）
- [5.13 自定义工具](./13-custom-tools) - Schema 校验、Code Mode 暴露、输出截断与调试排障全解
- [5.10c SDK v2 开发](./10c-sdk-v2) - 客户端与服务端强类型 SDK 调用
- [生态系统](../appendix/ecosystem#插件) - 社区插件示例

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.6.3`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| Promise 插件 `Context` 全域定义与 `Plugin.define` | [`packages/plugin/src/promise/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/plugin.ts#L28-L79) | 28-79 |
| Effect 插件 `Context` 全域定义与 `Plugin.define` | [`packages/plugin/src/effect/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/effect/plugin.ts#L28-L77) | 28-77 |
| Promise → Effect 插件适配器（`fromPromise`） | [`packages/plugin/src/promise/adapter.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/adapter.ts#L221-L822) | 221-822 |
| Promise 工具的 `context.signal` 转发与协作式停止 | [`packages/plugin/src/promise/adapter.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/adapter.ts#L791-L822) | 791-822 |
| `Session.NotFoundError` 映射为公开 `SessionNotFoundError` | [`packages/plugin/src/promise/adapter.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/adapter.ts#L307-L338) | 307-338 |
| `isSessionNotFoundError` 类型守卫 | [`packages/client/src/promise/generated/types.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/promise/generated/types.ts#L3733-L3738) | 3733-3738 |
| 服务端插件默认导出严格 Schema（无 v1 运行时兼容层） | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/module.ts#L96-L116) | 96-116 |
| 插件激活生命周期、去重与热重载监督器 | [`packages/core/src/plugin/supervisor.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/supervisor.ts#L17-L117) | 17-117 |
| 6 大运行时 Hook 域注册、Provider 过滤与 `trigger` 引擎 | [`packages/core/src/plugin/hooks.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/hooks.ts#L15-L120) | 15-120 |
| `ModelHooks`：仅带 `model` 的事件接受 `{ providerID }` | [`packages/plugin/src/promise/registration.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/registration.ts#L5-L19) | 5-19 |
| `EventDomain.subscribe` 签名（排除 `server.connected` 与 `space`） | [`packages/plugin/src/promise/event.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/event.ts#L4-L11) | 4-11 |
| 服务端公共事件清单（`EventManifest.ServerDefinitions`） | [`packages/schema/src/event-manifest.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/event-manifest.ts#L45-L94) | 45-94 |
| `SessionHooks` 全部 16 个会话 Hook 定义 | [`packages/plugin/src/promise/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/session.ts#L209-L240) | 209-240 |
| `ToolDomain`、`ToolEditor` 与 `ToolHooks` 定义 | [`packages/plugin/src/promise/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/tool.ts#L11-L89) | 11-89 |
| `ToolContext.signal` 的协作式停止语义 | [`packages/plugin/src/promise/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/tool.ts#L11-L20) | 11-20 |
| `PermissionHooks` 与 `ctx.permission.assert` 定义 | [`packages/plugin/src/promise/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/permission.ts#L8-L32) | 8-32 |
| `ShellHooks`（`create.before`）定义 | [`packages/plugin/src/promise/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/shell.ts#L3-L17) | 3-17 |
| `AISDKHooks`（`sdk` / `language`）定义 | [`packages/plugin/src/promise/aisdk.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/aisdk.ts#L5-L22) | 5-22 |
| `ProviderEditor` Provider 配置与源模型编辑接口 | [`packages/plugin/src/promise/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/provider.ts#L15-L33) | 15-33 |
| `ModelEditor` 候选模型过滤与覆写接口 | [`packages/plugin/src/promise/model.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/model.ts#L7-L28) | 7-28 |
| `IntegrationDomain` 与 5 类认证方法（Promise API） | [`packages/plugin/src/promise/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/integration.ts#L10-L116) | 10-116 |
| OAuth 授权结果的可选 `notice` 与 `submit` | [`packages/plugin/src/promise/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/integration.ts#L49-L69) | 49-69 |
| `Integration.Method` 协议 Schema 定义 | [`packages/schema/src/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/integration.ts#L18-L59) | 18-59 |
| `Form.Fields` 六类字段与 `when` 条件显示 Schema | [`packages/schema/src/form.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/form.ts#L35-L123) | 35-123 |
| `PluginHost` 隔离键值存储实现（`plugin:<hex>:` 前缀） | [`packages/core/src/plugin/host.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/host.ts#L768-L795) | 768-795 |
| `RpcDomain` 跨端强类型 RPC 接口 | [`packages/plugin/src/promise/rpc.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/rpc.ts#L7-L31) | 7-31 |
| 桌面 Psychoscript 调用服务端 RPC 的 `Server.RpcAsync` | [`packages/desktop/crates/opencode-plugin-spec/docs/api.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L167-L185) | 167-185 |

**关键类型与接口**：
- `Plugin.define({ id, setup })` / `Plugin.define({ id, effect })`：v2 唯一合法的插件默认导出构造器
- `IntegrationMethod`：`key`、`env`、`oauth`、`command`、`external` 五类集成认证方式
- `EventManifest.ServerDefinitions`：服务端公共事件流总清单，插件通过 `ctx.event.subscribe` 消费
- `PluginHooks.Domains`：`aisdk`、`session`、`permission`、`push`、`shell`、`tool` 六大运行域 Hook 注册表
- `SessionHooks`：16 个会话 Hook，`v2.6` 新增 `experimental.step`（`{ sessionID, first, messages }`）

</details>
