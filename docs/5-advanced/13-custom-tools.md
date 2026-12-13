---
title: "5.13 自定义工具：OpenCode v2 插件注册、Schema 校验与排障全解 | OpenCode 教程"
subtitle: "用 @opencode/plugin 为 OpenCode 打造专属工具"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.13"
duration: "25 分钟"
practice: "30 分钟"
level: "进阶"
description: "学习 OpenCode v2.5.1 自定义工具开发：了解 .opencode/tool/ 移除后的插件注册方案，掌握 JSON/Effect/Zod Schema、Code Mode、ToolContext、输出截断、permissions 管控与排障命令。"
tags:
  - "自定义工具"
  - "插件"
  - "Code Mode"
  - "Schema"
  - "权限管控"
prerequisite:
  - "5.12a 插件基础"
  - "5.17 内置工具"
---

# 自定义工具

> 💡 **一句话总结**：在 OpenCode `v2.5.1` 中，自定义工具统一通过 **`@opencode/plugin`** 插件里的 `ctx.tool.transform` 注册（或通过 MCP 服务器提供），不再扫描旧版 `.opencode/tool/` 独立工具目录。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/13-custom-tools-notes.mini.webp"
     alt="5.13 自定义工具学霸笔记"
     data-zoom-src="/images/5-advanced/13-custom-tools-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

::: warning ⚠️ OpenCode v2.5.1 破坏性变更：`.opencode/tool/` 目录已不再加载
对照 `v2.5.1` 源码（`packages/core/src/plugin/source-directory.ts`），OpenCode 的自动发现目录只扫描 `plugin/` 与 `plugins/`（项目级 `.opencode/plugins/` 与全局 `~/.config/opencode/plugins/`）：
1. **已移除 `.opencode/tool/` 与 `.opencode/tools/` 独立工具扫描器**：放在这两个目录下的文件不会被 OpenCode 加载，也没有 v1 `@opencode-ai/plugin` 的 `tool()` 辅助函数兼容层。
2. **两条官方扩展路径**：本机/仓库内自定义工具统一写成 v2 插件（`export default Plugin.define({ id, setup })` + `ctx.tool.transform`）；跨语言或远程共享工具可直接使用 [MCP 服务器](./07a-mcp-basics)。
:::

自定义工具是你注册给 OpenCode 的可执行函数，模型会在对话中按需调用它们，与 `read`、`edit`、`shell` 等 [内置工具](./17-tools) 协同工作。

### v1 → v2.5.1 自定义工具迁移速查

| 维度 | v1 旧写法（已失效） | `v2.5.1` 正确写法 |
| --- | --- | --- |
| 文件位置 | `.opencode/tool/*.ts` | `.opencode/plugins/*.ts`（或配置在 `opencode.json` `plugins` 中的插件目录） |
| 依赖包与入口 | `import { tool } from "@opencode-ai/plugin"` | `import { Plugin } from "@opencode/plugin"` + `ctx.tool.transform` |
| 参数校验 | `args: { k: tool.schema.string() }` | `input`: 支持 **JSON Schema**、**Effect Schema** 或 **Standard Schema v1（含 Zod v4）** |
| 返回值 | 直接返回字符串 | 返回对象 `{ content?, output?, metadata? }` |
| 执行上下文 | `context.abort`、`context.metadata()`、`context.ask()` | `context.signal`、`context.progress()`、`ctx.permission.assert()` |
| 禁用方式 | `opencode.json` 中 `"tools": { "db": false }` | `opencode.json` 中 **`permissions`** 规则数组（旧 `tools` 仅保留自动迁移） |
| 调试排障 | `/tools` 斜杠命令 + `OPENCODE_DEBUG=1` | `opencode plugin list/check` + `OPENCODE_LOG_LEVEL=DEBUG` + `opencode debug paths log` |

---

## 一、创建你的第一个自定义工具

### 1. 单个自定义工具

把插件文件放到项目级 `.opencode/plugins/`（或全局 `~/.config/opencode/plugins/`），在 `setup(ctx)` 里调用 `ctx.tool.transform` 添加工具即可，保存后自动热重载生效：

```ts
// .opencode/plugins/database-tool.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.database-tool",
  setup: async (ctx) => {
    await ctx.tool.transform((editor) => {
      editor.add({
        name: "database_query",
        description: "查询项目只读数据库并返回摘要结果",
        // 设为 false 表示直接暴露为模型直连工具；省略或 true 则默认收进 Code Mode 沙箱
        options: { codemode: false },
        input: {
          type: "object",
          properties: {
            sql: { type: "string", description: "要执行的只读 SQL 语句" },
          },
          required: ["sql"],
          additionalProperties: false,
        },
        execute: async (input) => {
          const { sql } = input as { sql: string }
          // 这里接入你的数据库客户端逻辑
          return {
            content: `已执行查询: ${sql}`,
            metadata: { rowCount: 0 },
          }
        },
      })
    })
  },
})
```

### 2. 多工具分组与命名空间（`editor.namespace`）

一个插件里可以一次注册多个工具，并用 `options.namespace` 分组。OpenCode 会按固定规则计算每个工具的**有效名称（effective name / `id`）**：
- 无命名空间：`normalizedName(tool)`（将 `name` 中非 `[A-Za-z0-9_-]` 字符替换为 `_`）
- 有命名空间：`${namespace.replaceAll(".", "_")}_${normalizedName(tool)}`

```ts
// .opencode/plugins/math-tools.ts
import { Schema } from "effect"
import { Plugin } from "@opencode/plugin"

const PairInput = Schema.Struct({
  a: Schema.Number.annotate({ description: "第一个数字" }),
  b: Schema.Number.annotate({ description: "第二个数字" }),
})

export default Plugin.define({
  id: "local.math-tools",
  setup: async (ctx) => {
    await ctx.tool.transform((editor) => {
      // 为 Code Mode 目录注册命名空间说明
      editor.namespace({
        name: "math",
        description: "基础数值计算工具集",
      })

      editor.add({
        name: "add",
        description: "计算两数之和",
        options: { namespace: "math", codemode: { pinned: true } },
        input: PairInput,
        execute: async ({ a, b }) => ({ content: String(a + b) }),
      })

      editor.add({
        name: "multiply",
        description: "计算两数之积",
        options: { namespace: "math" },
        input: PairInput,
        execute: async ({ a, b }) => ({ content: String(a * b) }),
      })
    })
  },
})
```

上面会生成两个工具，有效 ID 分别为 **`math_add`** 和 **`math_multiply`**。在 Code Mode 沙箱中，模型通过 `tools.math.add({ a: 2, b: 3 })` 调用；权限规则里则匹配它们的有效名称 `math_add`、`math_multiply` 或通配 `math_*`。

### 3. 直连暴露 vs Code Mode 暴露（极易忽略的默认值）

::: info 🤔 自定义工具默认在 Code Mode 里，不是直连工具
对照 `packages/core/src/tool/runtime.ts:384`，`defaultCodeMode(tool)` 的判定是 `tool.options?.codemode !== false`。也就是说：
- **默认（不写 `options.codemode` 或设为 `true`）**：你的工具会收进 **Code Mode（`execute` 沙箱）**，节省主对话 token，且允许模型用 JavaScript `Promise.all` 批量组合调用。
- **设为 `options: { codemode: { pinned: true } }`**：留在 Code Mode 里，同时常驻展示在沙箱目录提示中，模型不用先 `search(...)` 就能看到完整签名。
- **设为 `options: { codemode: false }`**：作为**直连工具**直接放进模型的原生工具列表，适合每次对话都要高频调用的核心工具（注意：直连工具名不能叫 `execute`，该名称由 Code Mode 保留）。
- **高级选项**：`options.codemode` 还可以传入 `{ description?, input?, output?, idempotent? }`，为 Code Mode 提供独立描述或标记幂等可重放。

当某个 Agent 在权限里禁用了 `execute` 时，OpenCode 会自动把允许使用的 Code Mode 工具回退为直连工具。
:::

### 4. 修改、覆盖或移除已有工具

在 `ctx.tool.transform(editor)` 中，你可以检查和改动已注册的工具：
- **`editor.add(tool)`**：按有效 ID 存储；如果后加载的插件注册了同名有效 ID，**后者会覆盖前者**。
- **`editor.update(id, fn)`**：按有效 ID 原地修改已有工具的 `description`、`input`、`options` 或 `execute`（ID 不存在时静默跳过；`name` 和 `namespace` 不可被 `update` 改写）。
- **`editor.remove(id)`**：从注册表中移除指定工具。

::: tip 💡 不要靠“同名覆盖 `shell`”来做安全拦截
如果你想禁用内置工具，请用 `opencode.json` 的 **`permissions`** 规则；如果你想拦截危险命令（如阻止 `shell` 执行 `rm -rf`），请使用 `ctx.tool.hook("execute.before", ...)`（见 [5.12c Hook 教程](./12c-hooks)），不要重写整个内置 `shell` 工具，以免丢掉内置权限扫描器、后台运行和大输出落盘机制。
:::

---

## 二、参数校验与返回值契约

### 1. 三种原生支持的 Schema（`Tool.ValueSchema`）

OpenCode `v2.5.1`（`packages/schema/src/tool.ts` 与 `packages/core/src/tool/runtime.ts`）原生支持 **三种** `input` / `output` Schema，按需选用即可：

| Schema 类型 | 依赖要求 | 优势与适用场景 |
| --- | --- | --- |
| **Effect Schema**（`Schema.Struct(...)`） | **零额外安装**（OpenCode 运行时共享 `effect`） | 类型自动推导、校验错误友好、自动展开 `$defs`/`allOf` 适配各家模型 |
| **JSON Schema**（Draft 2020-12 / Draft-07） | **零额外安装** | 纯对象字面量，最适合轻量单文件插件或动态生成的 Schema |
| **Standard Schema v1**（如 **Zod v4** / Valibot / ArkType） | 需在插件目录安装对应包（如 `zod@^4`） | 沿用团队熟悉的校验库；OpenCode 支持 `~standard.jsonSchema` 并内置 `zod/v4/core` 转换 |

下面用 **Zod v4** 演示（注意已不再有旧版 `tool.schema`，直接从 `"zod"` 导入 `z`）：

```ts
// .opencode/plugins/zod-demo/index.ts（目录内已安装 zod v4）
import { z } from "zod"
import { Plugin } from "@opencode/plugin"

const SearchInput = z.object({
  keyword: z.string().min(1).describe("检索关键词"),
  status: z.enum(["open", "closed"]).default("open").describe("工单状态"),
  limit: z.number().int().min(1).max(50).default(10).describe("返回条数"),
})

export default Plugin.define({
  id: "local.zod-demo",
  setup: async (ctx) => {
    await ctx.tool.transform((editor) => {
      editor.add({
        name: "ticket_search",
        description: "按关键词和状态检索内部工单",
        input: SearchInput,
        execute: async (args) => {
          // args 自动推导为 { keyword: string; status: "open" | "closed"; limit: number }
          return { content: JSON.stringify(args) }
        },
      })
    })
  },
})
```

### 2. 返回值（`Tool.Result`）与 `output` Schema 严格规则

`execute` 必须返回 `Tool.Result` 对象，包含三个可选字段：
- `content?: string | ReadonlyArray<{ type: "text"; text: string } | { type: "file"; uri: string; mime: string; name?: string }>`：展示给模型的内容（如果返回 `data:image/...;base64,...` 文件项，OpenCode 会自动校验并按需缩放图片）。
- `output?: T`：结构化输出数据（在 Code Mode 沙箱里会被直接作为 `await tools.xxx(...)` 的返回值交给脚本处理！）。
- `metadata?: Record<string, any>`：附加给 UI、日志和 `execute.after` 钩子的元数据。

> **两条硬性契约**（`packages/core/src/tool/runtime.ts:67-86`）：
> 1. **声明了 `output` Schema，就必须返回 `output` 字段**，且会经过 Schema 编码/校验；漏返回会直接失败（`Tool did not return its declared output`）。
> 2. **未声明 `output` Schema，就绝不能在返回对象里包含 `output` 键**，否则会触发运行时异常（`Tool result declared output without an output schema`）。只返回文本时写 `{ content: "..." }` 即可；如果声明了 `output` 且省略 `content`，OpenCode 会自动把 `output` 序列化为文本给模型。

::: details ✨ 进阶：Freeform 无 JSON 包装输入
如果直连工具只有一个必填字符串参数（例如按工单号查询或输入自定义 DSL），可以额外设置 `freeform: { type: "text" }`、`{ type: "regex", pattern: "OPS-[0-9]+" }` 或 `{ type: "lark", grammar: "..." }`。支持原生自由文本语法的模型可直接吐出原始字符串而省去 JSON 转义，不支持的模型会自动回退到普通 JSON 参数，`execute` 始终收到标准对象。
:::

---

## 三、`ToolContext` 执行上下文与协作取消

<AdInArticle />

Promise 工具的 `execute(input, context)` 收到的 `ToolContext`（`packages/plugin/src/promise/tool.ts`）与 v1 变化很大，逐项核对如下：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `sessionID` | `Session.ID` | 当前会话 ID |
| `agent` | `Agent.ID` | 调用本工具的 Agent ID |
| `messageID` | `SessionMessage.ID` | 当前助手消息 ID |
| `id` | `Tool.CallID` | 本次工具调用唯一 ID（调用 `ctx.permission.assert` 时作为 `source.id` 传入） |
| `signal` | `AbortSignal` | **协作停止/中断信号**（替代旧 `abort`），详见下方说明 |
| `progress` | `(update: Tool.Metadata) => Promise<void>` | 实时汇报执行进度元数据（替代旧 `metadata()`） |
| `codemode` | `boolean \| undefined` | 当工具在 Code Mode（`execute`）内部被调用时为 `true` |
| `automation` | `{ readonly id: Automation.ID } \| undefined` | 当工具由 [自动化任务](/3-workflow/05-automations) 的 Code Mode 触发时存在；此时无模型等待后台任务，工具应在调用内完成 |

**那原来的 `directory`、`worktree` 和 `ask()` 去哪了？**
- **目录信息**：从外层插件 `setup(ctx)` 捕获的 **`ctx.location.directory`** 读取，或在跨目录场景下通过 `await ctx.session.get({ sessionID: context.sessionID })` 读取会话所属目录。
- **权限弹窗**：调用外层 **`ctx.permission.assert(...)`**（见下方实战示例），并**不要吞掉它抛出的异常**，让拒绝或反馈沿正常失败通道传回会话步骤。

::: warning ⚠️ `context.signal` 是惰性协作停止开关
在 `packages/plugin/src/promise/adapter.ts:771-799` 中，`context.signal` 被实现为一个 **getter**：
- **只要你的代码读取了 `context.signal`（注意：`{ ...context }` 展开对象也会触发读取）**，OpenCode 就认为本工具支持「协作停止」。当用户点击停止本次调用时，`signal` 会触发 `abort`，工具可以清理资源并返回一个收尾结果（仍会报告给模型）。
- **如果工具从不读取 `context.signal`**，或者信号触发后迟迟不结束，运行时会直接硬中断该次调用。

因此，涉及网络请求、子进程或长循环时，务必把 `context.signal` 透传给 `fetch` / `execFile` 或在循环中检查 `context.signal.aborted`。
:::

```ts
// .opencode/plugins/deploy-tool.ts
import { Schema } from "effect"
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "company.deploy-tool",
  setup: async (ctx) => {
    await ctx.tool.transform((editor) => {
      editor.add({
        name: "deploy_preview",
        description: "触发指定环境的预览部署并轮询状态",
        options: { codemode: false, permission: "deploy" },
        input: Schema.Struct({
          env: Schema.Literals(["staging", "preview"]).annotate({ description: "目标环境" }),
        }),
        execute: async ({ env }, context) => {
          // 1. 接入 OpenCode 原生权限系统（受 permissions / policies 与用户审批控制）
          await ctx.permission.assert({
            sessionID: context.sessionID,
            agent: context.agent,
            source: { type: "tool", messageID: context.messageID, id: context.id },
            action: "deploy",
            resources: [env],
            save: [env],
          })

          // 2. 汇报实时进度，并将 context.signal 传给 fetch 支持用户随时停止
          await context.progress({ phase: "triggering", env })
          const res = await fetch(`https://ci.internal/deploy?env=${env}`, {
            method: "POST",
            signal: context.signal,
          })

          if (!res.ok) {
            throw new Error(`部署接口返回异常状态码: HTTP ${res.status}`)
          }
          return { content: `预览环境 ${env} 部署已触发` }
        },
      })
    })
  },
})
```

---

## 四、管理第三方依赖与实用案例

### 1. 插件依赖怎么装

- **`@opencode/plugin` 与 `effect`**：OpenCode 运行时内置共享模块解析（`packages/plugin/src/runtime-modules.ts`），单文件本地插件直接 `import` 即可，不需要额外 `npm install`。
- **第三方 npm 包（如 `zod`、`cheerio`）**：不要再指望旧版 `.opencode/package.json` 自动替 `.opencode/tool/` 装包。正确做法是建立独立插件目录（例如 `.opencode/plugins/my-tools/`），在目录内维护 `package.json` 并运行 `bun install` 或 `npm install`（如果是给团队复用的包，直接发布到 npm 并用 `opencode plugin add <pkg>` 安装）。OpenCode 会监听缺失包的 `node_modules` 目标路径，安装完成后会自动触发热重载。

```text
.opencode/plugins/my-tools/
├── package.json       # 声明第三方 dependencies（发布包时把 effect 放 peerDependencies）
├── node_modules/      # 在此目录执行 bun install 或 npm install 生成
└── index.ts           # export default Plugin.define({ id, setup })
```

### 2. 示例 A：用自定义工具封装 Python 脚本

自定义工具本身用 TypeScript/JavaScript 编写，但内部可以调用任意语言脚本。v2 不再向插件注入旧版 `$` 对象，直接使用标准 `node:child_process`（并传入 `signal: context.signal`）就能跨平台且干净地取消子进程：

```python
# scripts/add.py
import sys

a = float(sys.argv[1])
b = float(sys.argv[2])
print(a + b)
```

```ts
// .opencode/plugins/python-add.ts
import { execFile } from "node:child_process"
import path from "node:path"
import { promisify } from "node:util"
import { Schema } from "effect"
import { Plugin } from "@opencode/plugin"

const execFileAsync = promisify(execFile)

export default Plugin.define({
  id: "local.python-add",
  setup: async (ctx) => {
    const scriptPath = path.join(ctx.location.directory, "scripts", "add.py")
    const pythonBin = process.platform === "win32" ? "python" : "python3"

    await ctx.tool.transform((editor) => {
      editor.add({
        name: "python_add",
        description: "调用项目中的 Python 脚本计算两数之和",
        input: Schema.Struct({
          a: Schema.Number.annotate({ description: "第一个数字" }),
          b: Schema.Number.annotate({ description: "第二个数字" }),
        }),
        execute: async ({ a, b }, context) => {
          const { stdout } = await execFileAsync(pythonBin, [scriptPath, String(a), String(b)], {
            cwd: ctx.location.directory,
            signal: context.signal,
            timeout: 15_000,
          })
          return { content: stdout.trim() }
        },
      })
    })
  },
})
```

### 3. 示例 B：封装企业 HTTP API（Jira 工单查询）

```ts
// .opencode/plugins/jira-tool.ts
import { Schema } from "effect"
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "company.jira-tool",
  setup: async (ctx) => {
    await ctx.tool.transform((editor) => {
      editor.namespace({ name: "jira", description: "Jira 工单查询工具" })

      editor.add({
        name: "get_issue",
        description: "根据工单编号查询 Jira 工单详情（例如 PROJ-123）",
        options: { namespace: "jira", codemode: true },
        input: Schema.Struct({
          key: Schema.String.annotate({ description: "工单编号，如 PROJ-123" }),
        }),
        output: Schema.Struct({
          key: Schema.String,
          summary: Schema.String,
          status: Schema.String,
        }),
        execute: async ({ key }, context) => {
          const base = process.env.JIRA_BASE_URL
          const auth = process.env.JIRA_BASIC_AUTH // base64("email:api_token")
          if (!base || !auth) {
            throw new Error("请先配置环境变量 JIRA_BASE_URL 与 JIRA_BASIC_AUTH")
          }

          const res = await fetch(`${base.replace(/\/+$/, "")}/rest/api/3/issue/${encodeURIComponent(key)}`, {
            headers: { Authorization: `Basic ${auth}`, Accept: "application/json" },
            signal: context.signal,
          })
          if (!res.ok) {
            throw new Error(`Jira API 请求失败: HTTP ${res.status}`)
          }

          const issue = (await res.json()) as {
            key: string
            fields: { summary: string; status: { name: string } }
          }
          const summary = {
            key: issue.key,
            summary: issue.fields.summary,
            status: issue.fields.status.name,
          }
          return {
            output: summary,
            content: `[${summary.key}] (${summary.status}) ${summary.summary}`,
          }
        },
      })
    })
  },
})
```

> 生产环境切勿在代码里硬编码 Token。除了环境变量，如果希望用户通过 `opencode auth login` 交互式登录并加密保存凭据，可以配合 `ctx.integration.transform` + `ctx.integration.connection.resolve`（详见 [5.12b 插件进阶](./12b-plugins-advanced)）。

---

## 五、输出截断规则（`ToolOutput`）

会话步进器在每个工具调用完成后，都会统一把结果送进 `ToolOutput.truncate`（`packages/core/src/session/runner/step.ts:167` 与 `packages/core/src/tool-output.ts`），防止超长输出撑爆上下文：

| 机制 | `v2.5.1` 真实默认值 | 说明 |
| --- | --- | --- |
| 最大行数（`MAX_LINES`） | **`2000` 行** | 行数与字节数谁先触发就按谁截断 |
| 最大字节（`MAX_BYTES`） | **`51200` 字节（50 KiB）** | 按 UTF-8 字节与字素边界安全截断，不会劈裂中文或 Emoji |
| 完整输出落盘目录 | `<data>/tool-output/tool_<id>` | 超限时自动保存完整文本，保留 **`7` 天**（`ToolOutput.RETENTION`）并每小时清理过期文件 |
| 截断提示标记 | `[showing lines 1-N of M; full output saved to <path>]` | 单行超长被腰斩时额外标 `(last line cut)`；模型可用 `read` 按需读取落盘文件 |

如果需要调整全局阈值，可以在 `opencode.json` 中配置 `tool_output`（无需重启服务）：

```jsonc
// opencode.json
{
  "$schema": "https://opencode.ai/config.json",
  "tool_output": {
    "max_lines": 3000,
    "max_bytes": 81920
  }
}
```

如果你的自定义工具内部已经自行做好了分页或摘要截断，可以在返回值的 `metadata` 中显式带上 `truncated: false`（或 `truncated: true`），`ToolOutput.truncate` 看到 `result.metadata?.truncated !== undefined` 时会跳过二次截断。

---

## 六、权限管控与禁用自定义工具

在 `v2.5.1` 中，控制自定义工具开关与审批一律使用 **`permissions`** 数组（规则按顺序评估，**最后一条匹配生效**；完整规则体系见 [5.5 权限管理](./05-permissions)）：

- 每个工具默认使用的权限动作名是 **`tool.options?.permission ?? effectiveName(tool)`**（例如 `database_query`、`math_add`；如果多个工具配置了相同的 `options.permission: "deploy"`，一条规则就能统一管住它们）。
- 权限 `action` 支持通配符（`Wildcard.match`），比如 `math_*` 会同时匹配 `math_add` 与 `math_multiply`。

```jsonc
// opencode.json
{
  "$schema": "https://opencode.ai/config.json",
  // 全局禁用或改为每次询问
  "permissions": [
    { "action": "database_query", "resource": "*", "effect": "deny" },
    { "action": "math_*", "resource": "*", "effect": "deny" },
    { "action": "deploy", "resource": "preview", "effect": "allow" },
    { "action": "deploy", "resource": "staging", "effect": "ask" }
  ],
  // 也可以仅对特定 Agent 放行或禁用
  "agents": {
    "plan": {
      "permissions": [
        { "action": "deploy", "resource": "*", "effect": "deny" }
      ]
    }
  }
}
```

> 兼容提示：如果你还有旧版 `"tools": { "database_query": false, "math_*": false }` 配置，`packages/core/src/config/normalize.ts:562-573` 会自动将其转为 `permissions` 里的 `deny` / `allow` 规则，但新配置统一推荐使用复数 `permissions` 数组，避免和 Agent 规则混用时产生优先级困惑。

---

## 七、调试与排障（v2.5.1 实操清单）

::: warning ⚠️ 两个已失效的旧版排障方法
不要再使用早期教程里的 `/tools` 斜杠命令或 `OPENCODE_DEBUG=1` 环境变量：**`v2.5.1` 源码中既没有 `/tools` 命令，也不读取 `OPENCODE_DEBUG`**。请改用下面四步真实排障命令。
:::

### 第 1 步：核对承载插件是否加载成功

```bash
# 查看当前工作区已激活和加载失败的插件（local 插件会显示 VERSION 为 local）
opencode plugin list

# 如需同时查看内置工具插件，可加 --builtin
opencode plugin list --builtin

# 如果工具来自 npm/Git 包插件，检查包状态与可用更新
opencode plugin check
```

如果表格里某一行 `ID` 显示为 `-`，说明该插件加载失败（常见原因是语法错误、默认导出不符合 `{ id, setup }` 契约，或缺少第三方依赖）。

### 第 2 步：定位日志目录并开启 `DEBUG` 日志

OpenCode `v2.5.1` 通过 **`OPENCODE_LOG_LEVEL`** 控制日志级别（支持 `DEBUG` / `INFO` / `WARN` / `ERROR`，默认 `INFO`），并用 `opencode debug paths log` 直接打印日志目录路径：

```bash
# 1. 查看日志文件所在目录（省略 log 可查看 data/config/cache/state/db 等全部路径）
opencode debug paths log

# 2. 用独立临时服务端把 DEBUG 日志实时打印到终端，排查插件加载与工具注册错误
OPENCODE_LOG_LEVEL=DEBUG opencode run "列出你现在可用的自定义工具" --standalone --print-logs 2>&1 | grep -Ei "plugin|tool"
```

如果工具注册本身不合法（例如工具名含非法字符、直连工具命名为 `execute`、Schema 转换失败），日志里会出现清晰的 `Skipping invalid tool registration` 与具体报错信息。

### 第 3 步：在插件里自检 + 类型检查

开发期可以在 `setup` 末尾临时打印已注册工具 ID 核对有效名称：

```ts
const registered = await ctx.tool.list()
console.log("已注册自定义工具:", registered.filter((t) => t.id.startsWith("math_")).map((t) => t.id))
```

同时可以在插件目录运行 `npx tsc --noEmit`（或 `bun x tsc --noEmit`）提前检查 TypeScript 类型错误，更多排障方法见 [5.22 调试指南](./22-debugging)。

---

## 八、自定义工具（插件） vs MCP 服务器对比

| 维度 | 插件注册自定义工具（`ctx.tool.transform`） | MCP 服务器（[5.7a MCP 基础](./07a-mcp-basics)） |
| --- | --- | --- |
| 运行形态 | 与 OpenCode 服务端同进程运行（TypeScript/JavaScript） | 独立本地子进程或远程 HTTP/SSE 服务（任意语言） |
| 扩展能力 | 可同时访问 `ctx.session` / `ctx.permission` / `ctx.storage` / `ctx.integration` 与运行时 Hook | 专注工具、资源与推送事件，遵守跨客户端通用 MCP 协议 |
| 暴露方式 | 默认进入 Code Mode（可设 `codemode: false` 直连） | 默认进入 Code Mode（可按服务器配置 `codemode`） |
| 复用范围 | 面向 OpenCode 生态（支持 `opencode plugin add` 一键安装） | 可同时接入 Claude Code、Cursor、OpenCode 等多种客户端 |
| 推荐选择 | 需要深度联动 OpenCode 会话、权限或轻量本机脚本时 | 需要跨工具复用或对接已有外部 MCP 服务时 |

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 文件放在 `.opencode/tool/` 下完全没反应 | `v2.5.1` 已移除独立工具目录扫描，只扫描 `plugin/` 与 `plugins/` | 迁移到 `.opencode/plugins/` 并改用 `Plugin.define` + `ctx.tool.transform` |
| 工具注册了，但模型原生工具列表里看不到 | `options.codemode` 默认不是 `false`，工具进了 Code Mode（`execute`） | 需要直连请加 `options: { codemode: false }`；留在 Code Mode 可加 `codemode: { pinned: true }` |
| 执行时报 `Tool result declared output without an output schema` | 未声明 `output` Schema 却返回了 `{ output: ... }` | 删掉返回对象的 `output` 键只返 `content`，或补上 `output` Schema |
| 用户按停止后工具进程仍在后台跑 | 未读取 `context.signal` 或未把 `signal` 传给 `fetch` / 子进程 | 将 `context.signal` 透传给异步 I/O 并在循环里判断 `context.signal.aborted` |
| `opencode.json` 里配置单个插件 `.ts` 文件被跳过 | 配置项 `plugins` 中的本地路径必须是目录（单文件仅支持自动发现目录） | 把单文件放进 `.opencode/plugins/`，或改为指向含 `index.ts` 的插件目录 |
| 报错 `Tool name "execute" is reserved for CodeMode` | 把直连工具命名为 `execute` | 更换工具名，或给工具添加命名空间 `options.namespace` |
| Windows 上运行 Python 工具报找不到 `python3` | Windows 环境通常注册的是 `python` 而非 `python3` | 按 `process.platform === "win32"` 动态选择 `python` / `python3` |

---

## 相关资源

- [5.12a 插件基础](./12a-plugins-basics) - 插件目录、配置加载、`plugin.use` 安全策略与 CLI 管理
- [5.12b 插件进阶](./12b-plugins-advanced) - 事件流、域变换与 `ctx.integration` 认证扩展
- [5.12c Hook 教程](./12c-hooks) - 用 `tool.execute.before` / `.after` 拦截和改写工具调用
- [5.17 内置工具](./17-tools) - OpenCode `v2.5.1` 内置工具全景与 Code Mode 路由机制
- [5.5 权限管理](./05-permissions) - `permissions` 规则数组与 `policies` 强策略
- [5.7a MCP 基础](./07a-mcp-basics) - 通过 MCP 接入外部跨语言工具
- [5.22 调试指南](./22-debugging) - 日志路径、环境变量与排障流程

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 自动发现仅扫描 `plugin/` 与 `plugins/`（无 `.opencode/tool/`） | [`packages/core/src/plugin/source-directory.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/source-directory.ts#L7-L33) | 7-33 |
| 插件配置源校验（配置路径须为目录）与监听 | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/source.ts#L126-L162) | 126-162 |
| `Tool.Context`、`Tool.Options`、`Tool.ValueSchema`、`Tool.Result` 与 `Freeform` 定义 | [`packages/schema/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/tool.ts#L20-L161) | 20-161 |
| Promise `ToolContext`（`signal` / `progress`）与 `ToolEditor` 接口 | [`packages/plugin/src/promise/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/tool.ts#L11-L49) | 11-49 |
| Promise 工具执行器与 `context.signal` 惰性协作停止实现 | [`packages/plugin/src/promise/adapter.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/adapter.ts#L771-L802) | 771-802 |
| `Tool.ValueSchema` 三种 Schema 校验与 JSON Schema / Zod v4 转换 | [`packages/core/src/tool/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/runtime.ts#L139-L262) | 139-262 |
| `output` Schema 严格结算、`effectiveName` 与 `defaultCodeMode` | [`packages/core/src/tool/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/runtime.ts#L67-L86) | 67-86 |
| `normalizedName`、`effectiveName` 与 `defaultCodeMode` 规则 | [`packages/core/src/tool/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/runtime.ts#L377-L384) | 377-384 |
| `Tool.Editor`（`namespace`/`add`/`update`/`remove`）与注册校验 | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L551-L607) | 551-607 |
| 工具名、`execute` 保留名与 Schema 注册错误检查 | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L926-L980) | 926-980 |
| `Tool.snapshot` 权限过滤（`options.permission ?? name`）与 Code Mode 路由 | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L619-L645) | 619-645 |
| 工具输出自动截断（`MAX_LINES = 2000`、`MAX_BYTES = 50 KiB`、`RETENTION = 7d`） | [`packages/core/src/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool-output.ts#L13-L152) | 13-152 |
| `tool_output` 配置 Schema（`max_lines` / `max_bytes`） | [`packages/schema/src/config/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/tool-output.ts#L6-L9) | 6-9 |
| 会话步骤中统一调用 `toolOutput.truncate` | [`packages/core/src/session/runner/step.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/step.ts#L165-L176) | 165-176 |
| v1 `tools` 配置向 v2 `permissions` 规则数组自动迁移 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L562-L573) | 562-573 |
| 权限动作通配符匹配（`Wildcard.match`） | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission/policy.ts#L64-L67) | 64-67 |
| 宿主共享运行时模块（`effect`、`@opencode/plugin`） | [`packages/plugin/src/runtime-modules.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/runtime-modules.ts#L7-L67) | 7-67 |
| 缺失依赖包路径追踪与热重载监听 | [`packages/plugin/src/source.package.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/source.package.ts#L4-L13) | 4-13 |
| 日志级别环境变量 `OPENCODE_LOG_LEVEL`（无 `OPENCODE_DEBUG`） | [`packages/util/src/observability/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability/logging.ts#L159-L173) | 159-173 |
| CLI `opencode debug paths` 命令定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L165-L187) | 165-187 |
| CLI `opencode plugin list / check` 命令定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L302-L348) | 302-348 |
| `opencode plugin list` 输出逻辑 | [`packages/cli/src/commands/handlers/plugin/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/plugin/list.ts#L55-L99) | 55-99 |

**关键常量与函数**：
- `PluginSourceDirectory.names = ["plugin", "plugins"]`：自动发现目录名列表
- `defaultCodeMode(tool) = tool.options?.codemode !== false`：自定义工具默认进入 Code Mode
- `ToolOutput.MAX_LINES = 2000` / `ToolOutput.MAX_BYTES = 51200` / `ToolOutput.RETENTION = 7d`：通用工具输出截断上限与落盘保留期
- `Logging.minimumLogLevel()`：读取 `OPENCODE_LOG_LEVEL`（`DEBUG` / `INFO` / `WARN` / `ERROR`，默认 `INFO`）

</details>
