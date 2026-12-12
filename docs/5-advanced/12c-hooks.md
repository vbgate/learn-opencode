---
title: 5.12c Hook 教程
subtitle: OpenCode v2 运行时 Hook、动态会话指令与 HTTP 拦截全解
course: OpenCode 中文实战课
stage: 第五阶段
lesson: "5.12c"
duration: 30 分钟
practice: 35 分钟
level: 进阶
description: 系统学习 OpenCode v2.5.1 插件 Hook 体系，掌握工具拦截、权限评估、会话上下文与压缩改写、v2.2.0 无缓存抖动动态会话指令（instructions.entry）以及 v2.4.4 模型 HTTP 请求拦截（session.http.request）。
tags:
  - 钩子
  - Hook
  - 插件
  - 扩展
  - Prompt Cache
  - HTTP 拦截
prerequisite:
  - 5.12a 插件基础
  - 5.12b 插件进阶（推荐先学）
---

# Hook 教程

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/hooks-notes.mini.webp" 
     alt="Hook 教程学霸笔记" 
     data-zoom-src="/images/5-advanced/hooks-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

> 💡 **一句话总结**：OpenCode v2 把 Hook 按运行域（`session`、`tool`、`permission`、`shell`、`aisdk`、`experimental.push`）拆开，通过命令式注册精准拦截实时流程，并配套提供了不破坏 Prompt 缓存的动态指令条目与底层 HTTP 拦截能力。

::: warning ⚠️ 版本校准说明（v2.5.1）
本文固定以 OpenCode **`v2.5.1`** 源码为准。如果你看过早期 `v1.x` 教程，以下结构已发生破坏性变更：
- **没有“返回大字典”的旧 Hook 写法**：不再从插件函数返回 `{ "tool.execute.before", "chat.params", "permission.ask" }`，而是统一在 `Plugin.define({ id, setup })` 中调用各域的 `ctx.<domain>.hook(name, handler)`。
- **不再存在 `opencode.json` 中的配置 Hook**：v2 配置 Schema 中已无配置级 Hook，所有拦截逻辑统一由插件实现。
- **新增两大核心能力**：`v2.2.0` 的 `ctx.session.instructions.entry.put / list / remove` 动态会话指令，以及 `v2.4.4` 的 `session.http.request` 直接响应能力（设置 `event.response`）。
:::

---

## 学完你能做什么

- 分清 OpenCode v2 的三大扩展入口：运行时 Hook、状态域 Transform 与事件流订阅
- 把 v1 时代的常见 Hook 写法准确迁移到 `v2.5.1` 的真实域名与签名
- 写出生产可用的 Hook：事件通知、敏感文件拦截、按 Agent 调参与改工具、权限自动决策、压缩定制
- 用 `ctx.session.instructions.entry.put / list / remove` 动态注入和更新业务上下文，既保住 Prompt Cache，又跨越压缩与回退、不触发多余回合
- 用 `session.http.request` 直接拦截、改写或短接模型 HTTP 请求（自定义网关、离线 Mock、安全熔断）

---

## 你现在的困境

- 想在会话跑完或出错时触发自定义通知，但不知道 v2 里事件监听改成了什么写法
- 想禁止 AI 读取 `.env`、密钥文件，或根据不同 Agent 自动调整模型温度和可用工具
- 想在长会话进行中动态给模型补充工单状态、部署环境等外部上下文，但直接改 system prompt 会击穿 Prompt 缓存，发合成消息又会多跑一轮推理
- 想把模型请求转发到企业内部网关，或在自动化测试里把模型 HTTP 请求直接 Mock 掉，不知道从哪一层切入最干净

---

## 什么时候用这一招

- 当你需要：
  - 在会话生命周期事件发生时做审计、告警或状态同步
  - 在工具执行、Shell 创建、权限评估或压缩前实时拦截并修改数据
  - 动态维护跟随整个会话的业务上下文（不破缓存、不加回合）
  - 拦截、改写甚至直接应答发往模型提供商的 HTTP 请求
- 而且不想：
  - 维护魔改版 OpenCode 源码
  - 每次发消息都靠人工复制粘贴重复交代上下文

---

## 🎒 开始前的准备

- [ ] 完成了 [5.12a 插件基础](./12a-plugins-basics)（熟悉 `@opencode/plugin` 的 `export default Plugin.define({ id, setup })` 契约）
- [ ] 完成了 [5.12b 插件进阶](./12b-plugins-advanced)（推荐）
- [ ] 有一个运行 OpenCode `v2.5.1+` 的项目，可访问 `.opencode/plugins/` 或 `~/.config/opencode/plugins/`

---

## 核心思路

OpenCode v2 把插件能做的事切成了三条互不干扰的通道，先分清该走哪条：

| 通道 | 调用方式 | 适用场景 | 生命周期 |
|------|---------|---------|---------|
| **运行时 Hook** | `await ctx.<domain>.hook(name, fn, opts?)` | 拦截实时流程（工具执行、权限评估、模型请求、HTTP 收发、Shell 创建、压缩等） | 返回 `Registration`，可随时 `dispose()`，卸载时自动清理 |
| **状态域 Transform** | `await ctx.<domain>.transform(editor)` | 全局增删改 `tool`、`agent`、`command`、`model`、`provider`、`skill`、`mcp` 等注册表 | 配合 `<domain>.reload()` 触发重算 |
| **事件流 + 持久指令** | `ctx.event.subscribe(...)` / `ctx.session.instructions.entry.*` | 被动监听事件做通知审计；或按 key 持久化注入会话上下文 | 随会话持久存库，跨压缩与 revert 生效 |

### v1 旧 Hook → v2.5.1 映射速查

如果你手里有旧版 v1 插件，照这张表就能快速找到对应的新接口：

| v1 旧 Hook 名 | v2.5.1 对应写法 | 说明 |
|--------------|----------------|------|
| `event` | `ctx.event.subscribe({ types })` | 改为 `AsyncIterable` 事件流，支持按事件类型服务端过滤 |
| `tool.execute.before` / `.after` | `ctx.tool.hook("execute.before" \| "execute.after", fn)` | 参数改为单对象 `event`，直接修改 `event.input` / `event.result` |
| `chat.params` | `ctx.session.hook("context", fn)` + `ctx.session.hook("model.request", fn)` | 温度等生成参数改 `event.options`；自定义 HTTP 头改 `model.request` |
| `tool.definition` | `ctx.tool.transform(editor)`（全局）或 `ctx.session.hook("context", fn)`（按会话） | `context` 中可直接改 `event.tools[name]` 或 `delete event.tools[name]` |
| `permission.ask` | `ctx.permission.hook("evaluate", fn)` | 修改 `event.effect`（`"allow" \| "deny" \| "ask"`）和 `event.message` |
| `shell.env` | `ctx.shell.hook("create.before", fn)` | 可改 `event.env`、`event.command`、`event.cwd`、`event.timeout`、`event.shell` |
| `experimental.session.compacting` | `ctx.session.hook("compaction", fn)` | 可改 `event.system` / `event.messages`，或设 `event.result` 直接跳过压缩模型 |

---

## 跟我做

### 第 1 步：订阅会话事件发送通知

**为什么**  
在 v2 里，事件订阅不再是被动回调属性，而是通过 `ctx.event.subscribe()` 拿一个按类型过滤的 `AsyncIterable`。记得在 `setup` 返回的清理函数中触发 `AbortController`，避免热重载留下孤儿循环。

```bash
mkdir -p .opencode/plugins
```

```ts
// .opencode/plugins/notify.ts
import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { Plugin } from "@opencode/plugin"

const execFileAsync = promisify(execFile)

export default Plugin.define({
  id: "local.notify",
  setup: (ctx) => {
    const controller = new AbortController()

    void (async () => {
      // 只订阅会话执行成功事件（v2 中 session.idle 已标为 deprecated）
      for await (const event of ctx.event.subscribe({
        types: ["session.execution.succeeded"],
        signal: controller.signal,
      })) {
        if (process.platform === "darwin") {
          await execFileAsync("osascript", [
            "-e",
            `display notification "会话 ${event.data.sessionID} 已完成" with title "OpenCode"`,
          ])
        }
      }
    })().catch(() => {})

    return () => controller.abort()
  },
})
```

**你应该看到**：  
运行 `opencode plugin list` 能看到 `local.notify` 处于运行状态；会话一轮执行完成后会收到通知。

---

### 第 2 步：用 `tool.execute.before` 拦截敏感文件

<AdInArticle />

**为什么**  
在 `PluginHooks` 源码设计中，**只有 `tool` 域的 `execute.before` 允许以失败通道拒绝调用**。在 Promise 插件里直接 `throw new Error(...)`，适配器会自动把它封装成 `Tool.Error`，拦下这次工具调用并把错误文本交给模型，而不会中断整条会话。

```ts
// .opencode/plugins/guard.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.guard",
  setup: async (ctx) => {
    await ctx.tool.hook("execute.before", (event) => {
      if (event.tool !== "read") return

      const input = event.input as { path?: string } | undefined
      const filePath = String(input?.path ?? "")
      const sensitivePatterns = [".env", ".pem", ".key", "credentials"]

      for (const pattern of sensitivePatterns) {
        if (filePath.includes(pattern)) {
          throw new Error(`安全策略：禁止读取敏感文件 ${filePath}`)
        }
      }
    })
  },
})
```

**你应该看到**：  
让 AI 读取 `.env` 文件时，工具调用会被立刻拦截并返回安全策略报错，AI 无法看到文件内容。

---

### 第 3 步：用 `session.context` 调参并动态调整工具定义

**为什么**  
每次主模型请求发出去之前，OpenCode 都会触发 `session` 域的 `context` Hook。`event` 里同时包含 `agent`、`model`、`system`、`messages`、`options` 和 `tools`（工具定义做了深拷贝，改当前请求不会污染后续会话）。

- 调生成参数（`temperature`、`maxTokens` 等）和 Provider 原生选项：直接改 `event.options`
- 按会话改写工具描述、参数 Schema 或临时移除某个工具：直接改 `event.tools`
- 注入自定义 HTTP 请求头或切换 `baseURL`：交给 `session` 域的 `model.request` Hook

```ts
// .opencode/plugins/context-tuning.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.context-tuning",
  setup: async (ctx) => {
    await ctx.session.hook("context", (event) => {
      // 1. 根据 Agent 调整采样温度
      if (event.agent === "build") {
        event.options.temperature = 0.2
      }
      if (event.agent === "plan") {
        event.options.temperature = 0.7
        // 规划模式下临时移除 write 工具
        delete event.tools.write
      }

      // 2. 按会话细化工具描述（不会污染其他会话的工具模板）
      if (event.tools.read) {
        event.tools.read.description += "\n优先使用窄行号范围读取大文件，避免一次性读完。"
      }
    })

    // 3. 在模型 HTTP 请求上附加自定义追踪头
    await ctx.session.hook("model.request", (event) => {
      event.headers["X-Trace-Session"] = event.sessionID
    })
  },
})
```

**你应该看到**：  
切换到 `plan` Agent 时温度提高且不再暴露 `write` 工具，所有模型请求自动携带 `X-Trace-Session` 请求头。

---

### 第 4 步：用 `permission.evaluate` 自动决策权限请求

**为什么**  
减少重复点击确认，对低风险只读操作自动放行，对高危命令直接拒绝。在 v2.5.1 中，权限钩子位于 `ctx.permission.hook("evaluate", ...)`，通过修改 `event.effect`（`"allow" | "deny" | "ask"`）和可选 `event.message` 干预决策（更完整的权限规则参见 [5.5 权限管理](./05-permissions)）。

```ts
// .opencode/plugins/auto-permit.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.auto-permit",
  setup: async (ctx) => {
    await ctx.permission.hook("evaluate", (event) => {
      // 只读文件操作自动放行
      if (event.action === "read") {
        event.effect = "allow"
        return
      }

      // 拦截危险的递归删除命令
      if (event.action === "shell" && event.resources.some((cmd) => cmd.includes("rm -rf"))) {
        event.effect = "deny"
        event.message = "安全策略已拦截包含 rm -rf 的 Shell 命令"
      }
    })
  },
})
```

**你应该看到**：  
读取文件不再弹出审批确认，而包含 `rm -rf` 的 Shell 命令会被直接拒掉并附带拦截说明。

---

### 第 5 步：用 `session.compaction` 与 `shell.create.before` 增强压缩和 Shell 环境

**为什么**  
- 对话太长触发压缩时（原理见 [5.20 上下文压缩](./20-compaction)），可以用 `session` 域的 `compaction` Hook 往 `event.system` 补充保留要点，或者直接把自定义的摘要填进 `event.result` 以跳过默认压缩模型请求。
- 需要给所有 AI 执行的 Shell 命令统一注入环境变量或收紧超时时间时，用 `shell` 域的 `create.before` Hook。

```ts
// .opencode/plugins/compaction-and-shell.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.compaction-and-shell",
  setup: async (ctx) => {
    // 1. 会话压缩前补充需要重点保留的约束
    await ctx.session.hook("compaction", (event) => {
      event.system.push({
        type: "text",
        text: "压缩摘要时务必保留：当前分支的数据库迁移限制、已确认的接口字段变更，以及尚未跑完的回归测试项。",
      })
    })

    // 2. Shell 执行前统一注入环境变量
    await ctx.shell.hook("create.before", (event) => {
      event.env.CI = "1"
      event.env.NO_COLOR = "1"
    })
  },
})
```

**你应该看到**：  
后续压缩生成的摘要会保留你强调的约束，AI 调用 Shell 工具时自动带有 `CI=1` 和 `NO_COLOR=1`。

---

### 第 6 步（v2.2.0 核心）：用 `ctx.session.instructions.entry` 无缓存抖动地动态注入会话指令

**为什么**  
这是 OpenCode v2 里很实用的新能力，专门解决「会话进行到一半，外部状态变了，怎么通知模型最省钱、最稳」的难题。对比三种做法就能看明白差距：

| 做法 | Prompt Cache 是否失效 | 是否多触发模型回合 | 压缩 / Revert 后是否还在 |
|------|---------------------|------------------|------------------------|
| 在 `session.context` 里直接改 `event.system` | ❌ 每次改动都会击穿系统提示前缀缓存 | 否 | 依赖内存状态，易丢失 |
| 调用 `ctx.session.synthetic(...)` 发合成消息 | ✅ 追加在末尾不破前缀 | ❌ 会唤醒新一轮推理 | ❌ 压缩可能丢细节，Revert 会被删掉 |
| **`ctx.session.instructions.entry.put / list / remove`** | **✅ 不破前缀缓存** | **✅ 不额外触发模型回合** | **✅ 跨越压缩与 Revert 持久保留** |

::: info 🤔 底层是怎么做到“不破缓存 + 跨压缩与 Revert 保留”的？
对照 `v2.5.1` 源码（`instruction-entry.ts`、`instruction-state.ts`、`projector.ts`），核心机制分三步：
1. **独立持久化存表**：`put` 和 `remove` 只写入 SQLite 的 `instruction_entry` 表（不做 `session_inbox` 入队），所以**不会额外触发模型回合**。
2. **基线冻结 + 增量播报保缓存**：会话首次建立基线时，条目以 `<context key="...">...</context>` 渲染进系统指令基线；之后只要你在会话中途更新或删除同一个 `key`，OpenCode **原封不动保留初始系统基线**（守住 Provider 的 Prompt Cache 前缀），仅在下一个 step 边界往对话时间线追加一条按时间顺序的 `system` 增量通知（如 `The context under "<key>" changed and supersedes the previous value:` 或 `The context under "<key>" no longer applies. Disregard it.`）。
3. **跨压缩折叠、跨 Revert 自动对齐**：压缩结束时（`session.compaction.ended`），`InstructionState.advanceEpoch` 把最新活跃值折叠进新 epoch 基线；回退提交时（`session.revert.committed`），虽然消息历史和投递位点会回卷（`InstructionState.rewind`），但持久表 `instruction_entry` 本身不会被删，下一步模型调用时会自动重新观测并同步生效。
:::

**参数与边界限制（务必记牢）**：
- `key` 必须匹配正则 `/^[a-z0-9][a-z0-9._-]*$/u`（只能用小写字母、数字和 `.` `_` `-`，**不能包含 `/` 或空格**；服务端内部自动加上 `api/` 前缀做隔离）。
- `value` 可以是任意合法 JSON（字符串、对象、数组、数字、布尔或 `null`），UTF-8 序列化大小上限为 **`256 KiB`**（`InstructionEntry.MaxValueBytes = 256 * 1024`），超限会抛出 `InstructionEntry.ValueTooLargeError`（HTTP 413）。

```ts
// .opencode/plugins/dynamic-instructions.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.dynamic-instructions",
  setup: async (ctx) => {
    // 示例：在工具执行后根据外部状态动态更新当前会话的持久指令
    await ctx.tool.hook("execute.after", async (event) => {
      if (event.status !== "completed" || event.tool !== "shell") return

      const input = event.input as { command?: string } | undefined
      if (!input?.command?.includes("git checkout")) return

      // 1. 按 key 写入或覆盖会话级持久指令（不触发额外模型回合）
      await ctx.session.instructions.entry.put({
        sessionID: event.sessionID,
        key: "deploy.policy",
        value: {
          branchChangedAt: new Date().toISOString(),
          rule: "切换到发布分支后，禁止修改历史 migration 文件，所有改动需附带回滚说明。",
        },
      })

      // 2. 列出当前会话所有未移除的指令条目
      const entries = await ctx.session.instructions.entry.list({
        sessionID: event.sessionID,
      })
      console.log("当前生效的动态指令 key:", entries.map((e) => e.key))
    })

    // 如需移除不再适用的指令，调用 remove（下一步边界自动告知模型忽略旧上下文）
    // await ctx.session.instructions.entry.remove({
    //   sessionID,
    //   key: "deploy.policy",
    // })
  },
})
```

**你应该看到**：  
调用 `put` 后立刻返回且不会额外唤醒 AI 说话；等用户发出下一条消息（或进入下一个推理 step）时，模型就会自动看到最新的 `<context key="deploy.policy">` 增量通知，而且原有 Prompt Cache 前缀依然命中。

---

### 第 7 步（v2.4.4 核心）：用 `session.http.request` 拦截、改写或直接响应模型 HTTP 请求

**为什么**  
以前想把请求转给公司内部模型网关、给请求体做合规脱敏，或在 CI 里零费用 Mock 模型回复，往往要自己额外搭一套本地 HTTP 代理。从 **`v2.4.4`** 起，OpenCode 直接在 `session` 域的 `http.request` Hook 上增加了可选的 **`event.response`** 字段：

- **只改写请求**：给 `event.request` 赋一个新的标准 Web `Request` 对象，即可改写目标 URL、请求头或请求体（如果不需要改请求体，保持原 `event.request` 引用不变，OpenCode 会直接透传原始请求体，避免为带截图的大请求多占一份内存）。
- **直接响应（短接上游）**：一旦 Hook 给 **`event.response`** 赋了一个标准 Web `Response`，OpenCode 会**完全跳过真实网络发送**，直接把这个 `Response` 送进 `session.http.response` Hook 和响应解析器！
- **按 Provider 精确作用域**：`ctx.session.hook("http.request", handler, { providerID: "openai" })` 支持传第三个参数 `{ providerID }`，只拦截指定 Provider 的流量，不影响其他模型。

`event` 包含的完整字段（`SessionHttpRequest`）：
- `sessionID`、`agent`、`model`（`Model.Ref`）
- `kind`：请求用途，取值为 `"primary" | "compaction" | "title" | "generate"`（便于把主对话和自动生成标题/压缩区分开）
- `request: Request`（可替换）
- `response?: Response`（赋值即短接上游请求）

```ts
// .opencode/plugins/http-gateway.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.http-gateway",
  setup: async (ctx) => {
    // 仅拦截 openai provider 的 HTTP 请求
    await ctx.session.hook(
      "http.request",
      async (event) => {
        // 场景 A：安全策略拦截或离线测试 Mock —— 直接设置 event.response 跳过上游网络调用
        if (process.env.OPENCODE_MOCK_LLM === "1" && event.kind === "title") {
          event.response = Response.json(
            {
              error: {
                message: "标题生成已被本地策略禁用",
              },
            },
            { status: 403 },
          )
          return
        }

        // 场景 B：转发至企业内部统一模型网关并附带鉴权头
        const gateway = process.env.INTERNAL_LLM_GATEWAY
        if (gateway) {
          const original = new URL(event.request.url)
          const target = new URL(original.pathname + original.search, gateway)
          const headers = new Headers(event.request.headers)
          headers.set("x-internal-agent", event.agent)
          headers.set("x-request-kind", event.kind)

          event.request = new Request(target, {
            method: event.request.method,
            headers,
            body: event.request.body,
          })
        }
      },
      { providerID: "openai" },
    )

    // 配套观测：无论是真实上游返回还是 http.request 合成的 event.response，都会经过 http.response
    await ctx.session.hook(
      "http.response",
      (event) => {
        console.log(`[http.response] kind=${event.kind} status=${event.response.status}`)
      },
      { providerID: "openai" },
    )
  },
})
```

**你应该看到**：  
设置 `OPENCODE_MOCK_LLM=1` 时，`title` 请求不会真正发到外部网络，而是直接返回插件构造的 `403` 响应，同时 `http.response` 钩子也能观测到 `status=403`。

---

## 检查点 ✅

- [ ] 插件文件放在 `.opencode/plugins/` 目录（或作为目录配置在 `opencode.json` 的 `plugins` 中）
- [ ] `opencode plugin list` 显示所有自定义插件已成功激活
- [ ] 订阅 `session.execution.succeeded` 后，会话结束能收到通知，且卸载时会 `abort` 清理
- [ ] 让 AI 读取 `.env` 时被 `ctx.tool.hook("execute.before", ...)` 成功拦截
- [ ] `ctx.session.instructions.entry.put` 写入合法 key 后，`list` 可查到且未触发多余推理回合
- [ ] 在 `ctx.session.hook("http.request", ...)` 中赋值 `event.response` 能直接返回响应而不访问上游

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
|-----|-----|-----|
| `ctx.session.instructions.entry.put` 报 `SchemaError` | `key` 包含大写字母、空格或 `/`（如 `"team/rules"`） | `key` 必须匹配 `/^[a-z0-9][a-z0-9._-]*$/u`（例如 `"team.rules"`） |
| `put` 报 `InstructionEntryValueTooLargeError`（413） | 序列化 JSON 超过 `256 KiB` 上限 | 精简上下文只放摘要/指针，不要把整份日志文件塞进指令条目 |
| 在 `tool.execute.after` 里 `throw` 导致意外异常 | 只有 `tool.execute.before` 允许以 `Tool.Error` 拒绝调用 | 拦截拒绝必须放在 `execute.before`，`execute.after` 仅用于观测和修改 `event.result` / `event.error` |
| `http.request` 改了 `event.request.headers` 没生效 | Web `Request` 的 headers 有时不可变，或未替换成新 `Request` | 需要改写 URL / headers / body 时构造 `new Request(...)` 赋值给 `event.request` |
| 在 `session.experimental.idle` 里无条件发 `synthetic` 导致死循环 | 每次变空闲前又注入新输入，会话永远无法进入空闲 | 必须记录轮次上限或检查 `event.background` 状态，自行收敛循环 |
| 热重载插件后收到重复事件 | `ctx.event.subscribe` 循环没有绑定 `AbortController` 并在 cleanup 中取消 | 在 `setup` 返回的清理函数中调用 `controller.abort()` |

---

## 本课小结

你学会了：

1. OpenCode v2.5.1 的插件 Hook 分域注册模型（`ctx.<domain>.hook`）以及 v1 → v2 迁移映射
2. 常见拦截实战：事件流通知、`tool.execute.before` 安全拦截、`session.context` 调参改工具、`permission.evaluate` 权限决策、`session.compaction` 与 `shell.create.before`
3. **`v2.2.0` 动态会话指令**（`ctx.session.instructions.entry.put / list / remove`）：保住 Prompt Cache、跨压缩与 revert 持久化、不触发额外回合
4. **`v2.4.4` HTTP 请求短接**（`session.http.request` 设置 `event.response`）：自定义模型网关、离线 Mock 与请求级合规熔断

---

## 下一课预告

> 下一课我们学习 **[5.13 自定义工具](./13-custom-tools)**，结合 `ctx.tool.transform` 和 Schema 校验，给 OpenCode 打造专属工具能力。

---

## 快速查阅：v2.5.1 全量运行时 Hook

OpenCode `v2.5.1` 的运行时 Hook 分布在 6 个域中（支持 `{ providerID }` 过滤的域已标出）：

### 1. `ctx.session.hook(name, fn, { providerID? })`（15 个）

| Hook 名称 | 触发时机 | 可改字段 / 典型用途 |
|----------|---------|-------------------|
| `fork` | 会话分叉时 | 仅含 `{ sessionID }`，用于初始化分叉会话状态 |
| `prompt` | 用户输入入队前 | 改写 `prompt`、`metadata`、`delivery` |
| `context` | 主模型请求发送前 | 改写 `system`、`messages`、`options`、`tools`（改描述/Schema/删除工具） |
| `compaction` | 会话压缩请求前 | 改写 `system`/`messages`/`options`/`tools`，或设 `event.result` 跳过模型调用 |
| `generate` | 会话内 `session.generate` 请求前 | 改写 `system`、`messages`、`options`、`tools` |
| `title` | 自动生成会话标题前 | 改写 `system`/`messages`/`options`，或设 `event.result` 直接指定标题 |
| `model.request` | 构建模型 HTTP 客户端前 | 改写 `baseURL` 与 `headers` |
| `http.request` | 模型 HTTP 请求发出前（`v2.4.4` 增强） | 替换 `request` 或设置 `response` 直接应答跳过上游 |
| `http.response` | 收到模型 HTTP 响应后 | 观测或替换 `response`（含 `http.request` 合成的响应） |
| `retry` | 模型调用出错准备重试时 | 改写 `decision`（`{ retry: false }` 或 `{ retry: true, delay }`） |
| `experimental.model.resolve` | 解析本轮实际模型前（实验性） | 改写同 Provider 下的 `model`（如 Copilot Auto 路由） |
| `experimental.ws.handshake` | WebSocket 传输建连前（实验性） | 改写 `url` 与 `headers` |
| `experimental.ws.send` | WebSocket 发送帧前（实验性） | 改写 `frame` 字符串 |
| `experimental.ws.receive` | WebSocket 接收帧前（实验性） | 改写 `frame` 字符串 |
| `experimental.idle` | 会话结束工作即将变空闲前（实验性） | 检查 `background`（后台 shell/subagent/生图/生视频），可注入续跑任务 |

### 2. 其余 5 个运行域

| 域与注册方式 | Hook 名称 | 触发时机 | 关键字段与用途 |
|-------------|----------|---------|--------------|
| `ctx.tool.hook` | `execute.before` | 工具执行前 | 改 `tool`、`input`；**抛错可拒绝本次工具调用** |
| `ctx.tool.hook` | `execute.after` | 工具执行后 | 按 `status`（`"completed"` / `"error"`）改写 `result` 或 `error` |
| `ctx.permission.hook` | `evaluate` | 权限规则评估时 | 读取 `action`/`resources`/`metadata`，改写 `effect` 与 `message` |
| `ctx.shell.hook` | `create.before` | 创建 Shell 进程前 | 改写 `command`、`cwd`、`timeout`、`shell`、`env` |
| `ctx.aisdk.hook`（支持 `{ providerID? }`） | `sdk` / `language` | 解析 AI SDK 与语言模型实例时 | 注入自定义 `event.sdk` 或 `event.language` |
| `ctx.experimental.push.hook` | `send` | 发送手机推送通知前 | 改写 `title`、`body`、`attention`、`data`，或设 `skip = true` 取消推送 |

---

## 快速查阅：v2.5.1 常用事件（`ctx.event.subscribe`）

| 事件 `type` | 说明 | 常见用途 |
|------------|------|---------|
| `session.created` | 新会话创建 | 初始化会话级状态或预设动态指令 |
| `session.execution.started` | 会话开始一轮执行 | 记录开始时间、更新状态指示 |
| `session.execution.succeeded` | 会话执行成功完成 | 发送完成通知、触发下游流程 |
| `session.execution.failed` | 会话执行失败 | 错误告警与上报 |
| `session.execution.interrupted` | 会话被中断 | 清理外部资源 |
| `session.status` | 会话状态切换（`idle` / `busy` / `retry`） | 替代已废弃的 `session.idle` 监测空闲状态 |
| `session.tool.called` / `session.tool.success` / `session.tool.failed` | 工具调用与结果 | 审计日志、耗时统计 |
| `session.compaction.ended` | 会话压缩完成 | 记录压缩事件与上下文水位 |
| `session.instructions.updated` | 会话指令基线或增量更新 | 审计动态指令变化 |
| `permission.asked` / `permission.replied` | 权限发起与用户回应 | 权限审计与自动化审批联动 |
| `filesystem.changed` | 工作区文件系统变更 | 触发索引同步或检查任务 |

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
|-----|---------|------|
| 6 大 Hook 域定义、失败通道与 `trigger` 执行引擎 | [`packages/core/src/plugin/hooks.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/hooks.ts#L15-L118) | 15-118 |
| `SessionHooks` 全部 15 个 Hook 与 `SessionDomain` 定义 | [`packages/plugin/src/promise/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/session.ts#L15-L248) | 15-248 |
| `SessionHttpRequest`（含 `response?: Response`）与 `SessionHttpResponse` | [`packages/plugin/src/promise/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/session.ts#L94-L110) | 94-110 |
| `session.http.request` 短接响应与 `http.response` 触发实现 | [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/model-request.ts#L536-L582) | 536-582 |
| `ToolHooks`（`execute.before` / `execute.after`）签名 | [`packages/plugin/src/promise/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/tool.ts#L51-L89) | 51-89 |
| `PermissionHooks`（`evaluate`）签名 | [`packages/plugin/src/promise/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/permission.ts#L8-L32) | 8-32 |
| `ShellHooks`（`create.before`）签名 | [`packages/plugin/src/promise/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/shell.ts#L3-L17) | 3-17 |
| `AISDKHooks`（`sdk` / `language`）签名 | [`packages/plugin/src/promise/aisdk.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/aisdk.ts#L5-L22) | 5-22 |
| `PushHooks`（`send`）签名 | [`packages/plugin/src/promise/push.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/push.ts#L8-L54) | 8-54 |
| `EventDomain`（`subscribe`）签名 | [`packages/plugin/src/promise/event.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/event.ts#L5-L11) | 5-11 |
| Promise 插件适配器（`toolError` 与 `session.instructions` 适配） | [`packages/plugin/src/promise/adapter.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/adapter.ts#L266-L298) | 266-298 |
| Promise 插件 `session.instructions.entry.{list,put,remove}` 桥接 | [`packages/plugin/src/promise/adapter.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/adapter.ts#L700-L744) | 700-744 |
| `InstructionEntry` Key 规则与 `MaxValueBytes = 256 * 1024` | [`packages/schema/src/instruction-entry.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/instruction-entry.ts#L10-L40) | 10-40 |
| `InstructionEntry` 持久存储与 `<context>` / 增量更新渲染 | [`packages/core/src/session/instruction-entry.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/instruction-entry.ts#L78-L169) | 78-169 |
| `InstructionState` 基线冻结、`advanceEpoch`（压缩）与 `rewind`（回退） | [`packages/core/src/session/instruction-state.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/instruction-state.ts#L21-L170) | 21-170 |
| Projector 在 Compaction 与 Revert 时维护指令状态 | [`packages/core/src/session/projector.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/projector.ts#L1130-L1206) | 1130-1206 |
| PluginHost 暴露 `ctx.session.instructions.entry.*` | [`packages/core/src/plugin/host.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/host.ts#L684-L702) | 684-702 |
| `session.status` 与已废弃的 `session.idle` 事件定义 | [`packages/schema/src/session-status-event.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/session-status-event.ts#L35-L53) | 35-53 |

**关键常量与类型**：
- `InstructionEntry.Key`：`/^[a-z0-9][a-z0-9._-]*$/u`，服务端映射为 `api/<key>`
- `InstructionEntry.MaxValueBytes = 256 * 1024`：单条动态指令 JSON 序列化字节上限（256 KiB）
- `SessionHttpRequest`：含可写 `request: Request` 与可选 `response?: Response`（赋值即跳过上游网络请求）
- `ModelHookOptions`：`{ readonly providerID?: string }`，可将 `session` 与 `aisdk` Hook 限定到单个 Provider

</details>
