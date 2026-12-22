---
title: "5.12a 插件基础"
subtitle: "OpenCode v2 插件新契约、安全策略与桌面扩展入门"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.12a"
duration: "30 分钟"
practice: "30 分钟"
level: "进阶"
description: "学习 OpenCode v2.6.6 插件基础，掌握 v1 迁移、插件配置、plugin.use 策略和零构建 JS/TS/JSX 写法，排查 Desktop 与 Web 上的 GUI 插件加载问题。"
tags:
  - "插件"
  - "钩子"
  - "扩展"
  - "安全策略"
  - "GUI 插件"
prerequisite:
  - "5.1 配置全解"
---

# 插件基础

> 💡 **一句话总结**：OpenCode v2 把插件统一成带 `id` 的声明式模块契约，通过 `setup` 或 `effect` 在服务端、TUI 和桌面端按域扩展能力，并由 `plugin.use` 策略守住安装安全边界。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/plugins-basics-notes.mini.webp"
     alt="5.12a 插件基础学霸笔记"
     data-zoom-src="/images/5-advanced/plugins-basics-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

::: warning ⚠️ OpenCode v2 破坏性变更提示
本课以 OpenCode `v2.6.4` 为基础，补充了 `v2.6.5` 的插件发现规则和 `v2.6.6` 的 Web 与远程加载流程。如果你从 `v1.x` 升级过来，注意两个核心变化：
1. **旧版 v1 插件无法直接运行**：v1 时代的 `@opencode-ai/plugin` 命名函数导出（返回 `{ event, "tool.execute.before" }` 对象）在 v2 加载器中会直接校验失败，必须适配为 v2 的 `export default Plugin.define({ id, setup })`（或 `{ id, effect }`）契约。
2. **配置字段与 CLI 命令更新**：v2 原生配置字段为 `plugins`（支持传 `options` 对象和 `-<target>` 禁用，旧字段 `plugin` 仍由归一化层自动兼容）；CLI 管理命令为 `opencode plugin add / list / check / update / remove`。

如果你从 `v2.5.x` 升级，还要注意第三条：
3. **`v2.6`：桌面 GUI 插件整体换成了 Psychoscript**：旧的 `@opencode/plugin/gui*`（Electron + SolidJS 运行时）已从源码树删除，新的契约是「`plugin.toml` 清单 + 零构建源码」。写法、调试方式和发布流程都变了，详见下文「桌面端扩展：Psychoscript GUI 插件」一节；服务端与 TUI 插件不受影响。

如果你从 `v2.6.3` 升级，还要注意第四条：
4. **`v2.6.4`：GUI 插件 SDK 大幅扩展（契约升到 1.22）**：入口不再只有 CommonJS `.js`，`.jsx` / `.ts` / `.tsx` 同样零构建；新增 1 个贡献点（`AddMentionProvider`）、4 个插槽、2 个宿主菜单、9 个 `ui.*` 节点（`canvas` / `chart` / `shader` 等），以及 `Shaders` 服务、跨插件注册表和受限的 `Commands.Run`。从 `v2.6.6` 起，OpenCode Web 和连接远程服务器的 Desktop 也支持实验性 GUI 插件。
:::

## 学完你能做什么

- 用 `opencode.json` 的 `plugins` 字段、CLI 命令和本地插件目录安装与管理插件
- 按照 OpenCode v2 新契约（`{ id, setup }` 或 `{ id, effect }`）编写自己的第一个插件，并知道如何改造 v1 旧插件
- 看懂 `v2.5.0` 收紧后的 `plugin.use` 安全策略，配置防绕过的企业/团队插件白名单
- 读懂 `v2.6` 的 Psychoscript GUI 插件：`plugin.toml`、`defineWindow`、20 个贡献点、19 个命名插槽与 6 个宿主菜单
- 用 `v2.6.4` 的零构建 TypeScript / JSX 入口，以及 `ui.canvas` / `ui.chart` / `ui.shader` 和 6 个新控件搭界面
- 会用跨插件注册表（`Contracts`）、64 MiB 隔离存储和按能力分档的 `Commands.Run`，知道 14 项能力各管什么
- 用 `--plugin-hot` 实时热重载 GUI 插件，并通过 Plugin Inspector 的内联 JS REPL 调试
- 使用 `opencode plugin list` 和 `--standalone --print-logs` 定位插件加载失败原因

---

## 什么是插件

在 OpenCode v2 中，插件不仅面向社区开发者，**OpenCode 自身的工具、命令、模型目录和策略系统也是以内置插件形态组织的**。一个完整的插件包可以按需提供四类入口：

- **Server 插件**（`./server` 或根入口 `.`）：注册自定义工具、命令、模型/Provider 变换以及运行时 Hook
- **TUI 插件**（`./tui`，基于 `@opencode/plugin/tui`）：扩展终端界面交互
- **RPC 契约**（`./rpc`，基于 `@opencode/plugin/rpc`）：在服务端与界面之间建立强类型通信
- **GUI 插件**（`./gui-experimental`，Psychoscript）由 `plugin.toml` 和零构建的 `.js` / `.jsx` / `.ts` / `.tsx` 源文件组成，可在 Desktop 和 Web 客户端中扩展面板、对话框、命令与插槽

社区插件示例请查看 [生态系统](../appendix/ecosystem#插件)。

---

## 使用与管理插件

OpenCode 支持三种加载来源：自动扫描的插件目录、配置文件中的 npm/Git 包，以及本地开发目录。

### 1. 从本地插件目录自动发现

把 `.ts` / `.js` 单文件或插件子目录放进约定目录，启动时自动发现并加载：

| 目录 | 作用域 | 说明 |
| --- | --- | --- |
| `.opencode/plugin/` 或 `.opencode/plugins/` | 项目级 | 支持单文件（`.ts` / `.js`）、插件目录及指向它们的符号链接 |
| `~/.config/opencode/plugin/` 或 `~/.config/opencode/plugins/` | 全局级 | 同上，单复数目录名均会扫描 |

### 2. 从 npm 或 Git 包加载

<AdInArticle />

在 `opencode.json` 中使用 **`plugins`** 字段声明包名，支持直接写字符串，或写成带 `options` 的对象，也可以用 `-` 前缀关闭已继承或自动发现的插件：

```jsonc
// opencode.json
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": [
    "opencode-wakatime",
    "@my-org/custom-plugin@1.2.0",
    {
      "package": "@my-org/review-helper",
      "options": {
        "strict": true
      }
    },
    "-unwanted-plugin-id" // 以 "-" 开头可关闭继承或自动发现的插件
  ]
}
```

> 兼容说明：如果你还保留着 v1 的 `"plugin": ["pkg", ["pkg-b", { "foo": 1 }]]` 写法，OpenCode 的配置归一化层（`packages/core/src/config/normalize.ts`）会自动把 `plugin` 合并转成标准的 `plugins` 列表；新配置建议直接写 `plugins`。

更省心的做法是直接用 CLI 管理全局插件：

```bash
# 安装 npm 或 Git 插件并写入全局配置
opencode plugin add @my-org/custom-plugin

# 查看当前已加载插件（加 --builtin 可同时查看内置服务端插件）
opencode plugin list
opencode plugin list --builtin

# 检查包插件是否有新版本
opencode plugin check

# 更新单个或全部过期包插件（省略 target 时更新所有已过期插件）
opencode plugin update
opencode plugin update @my-org/custom-plugin

# 从全局配置中移除插件
opencode plugin remove @my-org/custom-plugin
```

首次安装 npm 或 Git 包插件时，OpenCode 会把包和依赖缓存在缓存目录的 `npm/` 子目录下（默认如 `~/.cache/opencode/npm/`）。固定版本号的包不会擅自升级，你可以随时通过 `opencode plugin check` / `opencode plugin update` 主动检查和升级。

::: tip 💡 `plugin add` 的三个细节（`v2.6.4` 实测未变）
1. **自动替换旧版本**：全局配置里已经有同一个包（比如 `@acme/plugin@1.0.0`）时，再次 `plugin add @acme/plugin@1.1.0` 会原地替换那一条，而不是追加第二条。
2. **写到哪里看入口**：带服务端入口或 GUI 部件的包写进全局 `opencode.json`，桌面端也从这里读取 GUI 插件；只有 TUI 部件的包才写进 TUI 自己的配置。
3. **入口检查**：既没有服务端、GUI 也没有 TUI 入口的包会直接报错 `Plugin package has no server, GUI, or TUI entrypoint`。
:::

### 3. 从本地目录加载（开发模式）

本地开发插件时，可以在 `opencode.json` 的 `plugins` 中填写**本地目录路径**（支持绝对路径、相对配置文件目录的 `./` / `../`，以及 `file://` URL）：

```jsonc
// opencode.json
{
  "plugins": [
    "./local-plugins/my-plugin",
    "/home/user/my-plugins/custom-tool"
  ]
}
```

::: warning ⚠️ 与 v1 相反的关键变化：配置路径必须指向目录
在 `opencode.json` 的 `plugins` 里显式配置本地插件时，**必须指向插件目录，不能直接指向单个 `.js` / `.ts` 文件**！源码校验逻辑遇到文件路径会记录警告 `"configured plugin path must be a directory"` 并跳过加载。

目录内的入口解析规则（`Host.resolve`）：
- 如果目录内有 `package.json` 且声明了 `name` 与 `exports`，OpenCode 按 `./server`（优先）或 `.` 解析服务端入口，按 `./tui`、`./rpc`、`./gui-experimental` 解析其余部分。
- 如果没有 `exports`，则按目录根下的约定文件名解析（如 `server.ts` / `index.ts`、`tui.ts`、`rpc.ts`、`plugin.toml`）。旧的 `gui-experimental.cjs` / `gui-experimental.js` 仍能被识别，但只会得到一条「不再支持」的警告。
:::

| ❌ 错误写法（v1 旧习惯） | ✅ 正确写法（v2.6.4） |
| --- | --- |
| `"/home/user/my-plugin/dist/index.js"` | `"/home/user/my-plugin"`（目录内含 `package.json` 或 `index.js`） |
| `"./plugins/my-plugin.ts"`（写在 `plugins` 数组里） | 放进 `.opencode/plugins/my-plugin.ts` 自动发现，或放进目录写 `"./my-plugin"` |

---

## 加载顺序与去重

插件由 `PluginSupervisor` 按固定三段顺序激活：

1. **内置前置插件（`pre`）**：Agent、Command、Skill、Provider、核心工具等基础能力
2. **外部插件**：先扫描全局与项目插件目录（`plugin/`、`plugins/`），再按配置文档顺序应用 `plugins` 数组（因此显式 `"-id"` 可以关掉自动发现的插件，但无法关掉受保护的策略执行器和官方 Console 连接插件）
3. **内置后置插件（`post`）**：配置观测器、动态 Provider 加载器、安全策略（`ConfigPolicyPlugin`）等

**去重规则**：
- 按插件声明的 **`id`** 唯一标识；如果后加载的插件与已激活插件 `id` 冲突，OpenCode 会保留先加载的实例，并把后一个标记为加载失败（`Duplicate plugin ID`），防止重复激活拖垮整批内置插件。
- 本地目录插件开启了文件监听，改完代码保存后会自动重新加载。
- **嵌套的 Git worktree 优先本地插件**：当你的 worktree 建在主检出目录内部（比如 `.worktrees/feature/`），它会把主检出的 `.opencode/` 当作上级目录一起扫描。如果自动发现的插件和 worktree 自己 `.opencode/` 下的插件处于同一相对路径，主检出的那份会被丢弃，让 worktree 里的本地插件生效。

---

## OpenCode v2 插件新契约

OpenCode v2 的服务端插件包名为 **`@opencode/plugin`**（不再是 `@opencode-ai/plugin`）。加载器通过 Schema 严格校验模块的 **默认导出（`export default`）**，只接受两种合法形态：

1. **Promise 契约（推荐大多数开发者使用）**：`{ id: string, setup: (ctx) => Promise<Cleanup | void> | Cleanup | void }`，从 `@opencode/plugin` 导入 `Plugin.define`
2. **Effect 契约（适合 Effect 工程与内置能力）**：`{ id: string, effect: (ctx) => Effect.Effect<void, never, Scope.Scope> }`，从 `@opencode/plugin/effect` 导入 `Plugin.define`

如果默认导出不符合这两种结构，加载器会直接抛出 `PluginModule.LoadError`：

```text
Plugin must export a default definition with an id and an effect or setup function.
```

### Promise 插件基本结构

```ts
// .opencode/plugins/example.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "my-org.example",
  setup: async (ctx) => {
    // 1. 读取配置传入的 options 与当前工作目录
    console.log("插件已启动:", ctx.location.directory, ctx.options)

    // 2. 通过各域的 hook() / transform() 注册能力
    const registration = await ctx.tool.hook("execute.before", (event) => {
      // 工具执行前拦截逻辑
    })

    // 3. 可选：返回同步或异步清理函数，插件卸载/热重载时自动 await 执行
    return async () => {
      await registration.dispose()
    }
  },
})
```

### Effect 插件基本结构

```ts
// .opencode/plugins/example-effect.ts
import { Effect } from "effect"
import { Plugin } from "@opencode/plugin/effect"

export default Plugin.define({
  id: "my-org.example-effect",
  effect: (ctx) =>
    Effect.gen(function* () {
      yield* ctx.provider.transform((editor) => {
        editor.update("example", (provider) => {
          provider.name = "Example Provider"
        })
      })
    }),
})
```

::: tip 💡 打包发布时的 `effect` 依赖规范
OpenCode CLI 加载服务端和 TUI 插件时，会把 `effect`、`effect/*` 以及 `@opencode/plugin` 解析到宿主同一份运行时实例，确保 Fiber、Logger 和 `Schema` 共享内部状态。发布 npm 插件时，请把 `"effect": "^4.0.0"` 写在 `peerDependencies`（本地开发写在 `devDependencies`），打包工具需把 `effect` 设为 external，不要打进 bundle。
:::

### `ctx`（Plugin.Context）核心能力一览

`setup(ctx)` 收到的上下文对象按领域拆分，常用成员如下：

| 域 / 属性 | 用途 |
| --- | --- |
| `ctx.location` / `ctx.app` / `ctx.options` | 当前工作目录/Workspace/项目信息、应用信息、配置文件传给本插件的 `options` |
| `ctx.event` | `subscribe({ types? })` 订阅服务端公共事件流（`AsyncIterable`） |
| `ctx.session` | 会话 CRUD、发送消息/合成消息、`instructions.entry.*` 动态指令，以及 `hook(...)` 注册会话级钩子 |
| `ctx.tool` | `transform` 注册/修改工具、`reload`、`list`，以及 `hook("execute.before" \| "execute.after", ...)` |
| `ctx.permission` | `hook("evaluate", ...)` 干预权限决策，`assert` 发起权限校验，`list/get/reply` |
| `ctx.shell` | `hook("create.before", ...)` 在 Shell 命令创建前改写命令、工作目录、超时或环境变量 |
| `ctx.agent` / `ctx.command` / `ctx.skill` / `ctx.mcp` / `ctx.model` / `ctx.provider` | 读取与 `transform` / `reload` 对应领域的注册表 |
| `ctx.storage` | 绑定当前插件 `id` 的持久化键值存储（`get` / `set` / `remove` / `scan`） |
| `ctx.rpc` / `ctx.worktree` / `ctx.vcs` / `ctx.websearch` | 便携 RPC 注册调用、Git Worktree 与版本控制扩展 |
| `ctx.credential` / `ctx.plugin` | 激活凭据（`activate`）、列出当前插件（`list`） |
| `ctx.experimental` | 实验性能力：`generate`（不含 `video` 与 `speech`，含 `transcription`）、`artifact`、`automation`（`create` / `list` / `delete`）、`push`、`terminal` |
| `ctx.generate` | 已废弃，改用 `ctx.experimental.generate.text` |

### v1 旧插件 → v2 新契约迁移速查

| 对比维度 | v1 旧写法（已失效） | v2.6.4 新写法 |
| --- | --- | --- |
| 依赖包 | `@opencode-ai/plugin` | `@opencode/plugin`（或 `@opencode/plugin/effect`） |
| 导出形式 | 命名导出异步函数，返回 Hook 字典 | 必须 `export default Plugin.define({ id, setup })` 或 `{ id, effect }` |
| 额外命名导出 | 会触发 `fn is not a function` 崩溃 | 允许存在辅助导出（加载器仅校验 `default`） |
| 注册 Hook | 在返回值里写 `"tool.execute.before": fn` | 在 `setup(ctx)` 内调用 `await ctx.tool.hook("execute.before", fn)` |
| 订阅事件 | 在返回值里写 `event: async ({ event }) => ...` | 在 `setup(ctx)` 内迭代 `ctx.event.subscribe({ types: [...] })` |
| 卸载清理 | 无统一清理钩子 | `setup` 返回 `() => void \| Promise<void>`，或注册句柄调用 `dispose()` |

---

## 实用示例（v2.6.4 写法）

### 示例 1：会话完成时发送系统通知

```ts
// .opencode/plugins/notification.ts
import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { Plugin } from "@opencode/plugin"

const execFileAsync = promisify(execFile)

export default Plugin.define({
  id: "local.notification",
  setup: (ctx) => {
    const controller = new AbortController()

    // 在后台消费事件流，并在插件卸载时通过 signal 干净退出
    void (async () => {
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

> 如果你使用 OpenCode 桌面端，它已经内置了系统通知能力，不需要自己写脚本。

### 示例 2：拦截敏感 `.env` 文件读取

在 `ctx.tool.hook("execute.before", ...)` 中抛出异常，Promise 适配器会自动把它包装为 `Tool.Error`，仅阻止这一次工具调用并把原因反馈给模型，不会导致整个会话崩溃：

```ts
// .opencode/plugins/env-protection.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.env-protection",
  setup: async (ctx) => {
    await ctx.tool.hook("execute.before", (event) => {
      if (event.tool !== "read") return
      const input = event.input as { path?: string } | undefined
      const target = String(input?.path ?? "")
      if (target.includes(".env")) {
        throw new Error(`安全策略：禁止读取敏感文件 ${target}`)
      }
    })
  },
})
```

---

## v2.5.0 安全加固：`plugin.use` 插件策略全解

在团队或企业环境里，只靠「提醒同事别乱装插件」远远不够。OpenCode 支持在配置文件的 **`policies`**（兼容旧路径 `experimental.policies`）以及企业托管策略中通过 `action: "plugin.use"` 管控允许加载哪些插件。规则按**最后匹配生效（`findLast`）**评估，且系统/组织级策略优先级高于项目仓库配置，仓库内的 `opencode.json` 无法放开组织已禁止的插件。

在 **`v2.5.0`** 中，OpenCode 专门封堵了一批针对 `plugin.use` 的绕过手法（参见 `packages/core/src/plugin/module.ts` 与 `packages/util/src/npm.ts`）。理解这 **4 条铁律**，才能写出真正防绕过的策略：

1. **按 npm 实际安装包名、规范化路径或精确 Git/URL 来源校验**
    - 本地绝对路径会先经过 `path.resolve()` 消除 `..` 穿越（例如 `/opt/plugins/../../tmp/evil` 会被规范成 `/tmp/evil` 再比对）。
    - 非绝对路径会交给 `Npm.installs()`（基于 `npm-package-arg`）解析出真实安装目标：普通包 `@acme/approved@1.2.3` 解析为 `@acme/approved`；本地 `file:/tmp/evil` 解析为真实路径；Git/URL 源保留 npm 记录的带协议前缀规范形式（如 `git+https://github.com/acme/repo.git`、`github:acme/repo`）。
2. **npm 别名按真实包名校验，无法套壳绕过**
    - 像 `@acme/approved@npm:evil-pkg` 或 `my-alias@npm:opencode-acme-cli` 这类别名写法，策略引擎会剥出 `npm:` 后的真实目标包名（`evil-pkg` / `opencode-acme-cli`）来校验。只要真实包不在白名单里或被 `deny`，一律直接拦截。
3. **`deny *` 下，含通配符的 `allow` 规则不再匹配 Git / URL 来源**
    - 针对带协议冒号（`:`）且非本地绝对路径的 Git/URL 来源，除了裸 `*` 之外，**任何包含 `*` 或 `?` 通配符的 `allow` 规则都不会匹配它**（因为 URL 上的通配符极易被子域名或路径拼接绕过）。
    - 例如在 `deny *` 之后写 `allow: "git+https://*.corp.com/*"` 或 `allow: "git+https://github.com/acme/rep?.git"` 是**无效的**；如果要放行 Git/URL 插件，必须写出**精确的完整来源**。
    - 另外，`deny` 规则会同时比对「解析后的规范目标」和「配置里写的原始 spec」，确保按原始 URL 写黑名单也能生效。
4. **只要存在任意 `plugin.use` `deny` 规则，无法解析的 spec 一律拦截**
    - 如果某条插件写法连 `npm-package-arg` 都解析不了（例如 `@acme/approved@bad tag`），`Npm.installs()` 返回 `undefined`。此时只要策略列表里存在任何一条 `action: "plugin.use"` 且 `effect: "deny"` 的规则，OpenCode 直接拦截该插件（`{ blocked: true }`），绝不放行。

### 推荐配置示例：团队插件白名单

```jsonc
// 系统级配置或企业托管策略中的 policies
{
  "policies": [
    // 第 1 步：默认拒绝所有插件
    { "action": "plugin.use", "resource": "*", "effect": "deny" },
    // 第 2 步：放行已审核的 npm 包（自动覆盖其版本号，如 @acme/approved@1.2.3）
    { "action": "plugin.use", "resource": "@acme/approved", "effect": "allow" },
    { "action": "plugin.use", "resource": "acme-*", "effect": "allow" },
    // 第 3 步：放行 Git 来源必须写精确完整地址，不能带 * 或 ?
    { "action": "plugin.use", "resource": "git+https://github.com/acme/repo.git", "effect": "allow" },
    // 第 4 步：放行受控本地目录
    { "action": "plugin.use", "resource": "/opt/plugins/*", "effect": "allow" }
  ]
}
```

在这套白名单下的校验结果一眼明了：

| 尝试加载的插件 spec | 实际解析目标 | 校验结果 | 原因 |
| --- | --- | --- | --- |
| `@acme/approved@1.2.3` | `@acme/approved` | ✅ 放行 | 匹配精确包名白名单 |
| `alias@npm:@acme/approved@1.2.3` | `@acme/approved` | ✅ 放行 | 别名指向白名单内的真实包 |
| `@acme/approved@npm:evil-pkg` | `evil-pkg` | ❌ 拦截 | 别名真实包名不在白名单 |
| `@acme/approved@file:/tmp/evil` | `/tmp/evil` | ❌ 拦截 | 实际指向未放行的本地路径 |
| `/opt/plugins/../../tmp/evil` | `/tmp/evil` | ❌ 拦截 | `path.resolve()` 消除 `..` 穿越 |
| `git+https://github.com/acme/repo.git` | `git+https://github.com/acme/repo.git` | ✅ 放行 | 精确匹配 Git 来源 |
| `git+https://github.com/acme/repx.git`（即使配了 `rep?.git`） | `git+https://github.com/acme/repx.git` | ❌ 拦截 | Git/URL 来源不接受含 `*`/`?` 的 `allow` 规则 |
| `@acme/approved@bad tag` | `undefined`（不可解析） | ❌ 拦截 | 存在 `deny` 规则时不可解析 spec 一律拦截 |

关于企业级托管配置与组织策略下发，可延伸阅读 [5.11 企业级部署](./11-enterprise)。

---

## 桌面端扩展：Psychoscript GUI 插件

OpenCode v2 的插件不仅能跑在服务端和终端里，还能直接扩展 OpenCode Desktop 桌面端界面。**`v2.6` 是这道分水岭**：桌面端从 Electron + SolidJS 换成了 Rust 实现，GUI 插件的写法随之整体更换。`v2.6.4` 又在这套契约上补了一大块：零构建 TypeScript / JSX、新插槽、新菜单、新控件和跨插件注册表（契约从 1.21 升到 1.22）。

### 旧契约去哪了

| 对比项 | `v2.5.x` 及之前（已删除） | `v2.6.4` ～ `v2.6.6` |
| --- | --- | --- |
| 运行时 | Electron 窗口 + SolidJS 响应式环境 | Rust 桌面端内置的 Psychoscript 脚本运行时 |
| 导入 | `@opencode/plugin/gui`、`@opencode/plugin/gui/*` | `@opencode/plugin/gui-experimental/*`（只提供 `opencode.d.ts`、`types/*`、`tsconfig.json`、`plugin.schema.json` 这些编辑器声明，运行时由宿主提供 `@opencode/plugin` 与 `@opencode/ui`） |
| 插件定义 | `Plugin.define({ setup(ctx), main(ctx) })`，需预构建 CommonJS 产物 | `plugin.toml` 清单 + `plugin.defineWindow(...)`，零构建，直接加载 `.js` / `.jsx` / `.ts` / `.tsx` 源码 |
| 源码位置 | `packages/plugin/src/gui/`、`packages/gui-plugins/` | `packages/desktop/plugins/` 与 `packages/desktop/crates/opencode-plugin-spec/` |

加载器对旧产物只有一句话：`legacy Electron .cjs GUI bundle is no longer supported; migrate to Psychoscript plugin.toml`。它只打一条警告，不会加载，服务端与 TUI 入口照常工作。

### 第一个 Psychoscript 插件

一个插件就是一个文件夹：`plugin.toml` 加若干源码文件，不需要编译。下面先用最常见的 CommonJS `.js` 写法走一遍，`v2.6.4` 新增的 TypeScript / JSX 入口放在后面讲。

```text
my-gui-plugin/
  plugin.toml
  init.js        # window half：每个窗口运行一次
  app.js         # app half（可选）：每个进程运行一次
```

```toml
#:schema ../node_modules/@opencode/plugin/gui-experimental/plugin.schema.json
id = "session-stats"        # 小写字母、数字与连字符；作为命令与契约 id 的前缀
name = "Session stats"
version = "1.0.0"
contract = "1.0"            # 目标契约版本；v2.6.4 宿主实现 1.22，写 1.0 即可跑在所有 1.x 宿主上
description = "A session's tokens, spend and last 20 tool calls"
```

```js
// init.js
const plugin = require("@opencode/plugin")
const ui = require("@opencode/ui")

module.exports = plugin.defineWindow((ctx) => {
  const Layout = ctx.GetService("Layout")

  ctx.AddCommand({
    id: "open",
    title: "Session stats: Toggle panel",
    bind: "mod+shift+s",
    slash: { name: "stats" },
    run: () => {
      Layout.TogglePanel("main")
    },
  })

  ctx.AddPanel({
    id: "main",
    title: "Session stats",
    render: (view, props) => {
      return ui.text(`Session ${props.sessionId}`, { color: "text-weak" })
    },
  })
})
```

| 半 | 定义方式 | 运行次数 | 适合放什么 |
| --- | --- | --- | --- |
| Window | `init.js` 里的 `plugin.defineWindow((ctx) => {...})` | 每个窗口一次 | UI：面板、胶囊、对话框、命令 |
| App | `app.js` 里的 `plugin.defineApp((ctx) => {...})`，在 `plugin.toml` 用 `app = "app.js"` 声明 | 每个进程一次，早于所有 window half | 进程、服务器来源、菜单栏项、共享状态 |

- **模块语法看扩展名**：`.js` 只用 CommonJS（`require("./foo")` / `module.exports = ...`，不要写 ESM 的 `import` / `export`）；`.ts` / `.tsx` 既可以写 ESM 的 `import` / `export default`（宿主加载时转译给自己的模块加载器），也可以用 CommonJS。
- **`ctx.GetService("Name")`** 取宿主服务（`Layout`、`Server`、`I18n`、`Store` 等）；每个 `ctx.Add*` 都是一个贡献点，宿主在对应半卸载时自动撤回。
- **渲染回调必须同步**：`render` / `label` / `show` / `match` 里只读缓存数据，异步工作放到 `async` 处理器或 `task` 里。
- **想要类型提示**：在插件目录放一个 `tsconfig.json`，内容只有 `{ "extends": "@opencode/plugin/gui-experimental/tsconfig.json" }`，`@opencode/plugin` 与 `@opencode/ui` 就会解析到 Psychoscript 的声明文件。

### 20 个贡献点、19 个命名插槽与 6 个宿主菜单

`v2.6.4` 的契约里，`ctx.Add*` 一共 20 种（`v2.6.3` 是 19 种），标了「契约 1.22 起」的就是这次新增的：

| 贡献点 | `ctx.Add*` | 所属半 | 作用 |
| --- | --- | --- | --- |
| `command` | `AddCommand` | window | 命令面板命令，可带快捷键与斜杠命令 |
| `panel` | `AddPanel` | window | 会话侧栏里的面板页签 |
| `setting` | `AddSetting` | window | Settings › Plugins 里的一行设置 |
| `settingsPage` | `AddSettingsPage` | window | 整页设置，或宿主设置页上的一个分区 |
| `menuItem` | `AddMenuItem` | window | 宿主菜单里的一项（可挂到下面 6 个菜单） |
| `menubarItem` | `AddMenubarItem` | app | 应用菜单栏里的一项 |
| `linkHandler` | `AddLinkHandler` | window | 匹配并打开本地链接 |
| `titlebarItem` | `AddTitlebarItem` | window | 标题栏末尾的胶囊 |
| `composerPill` | `AddComposerPill` | window | 会话输入框上方的胶囊 |
| `codeBlock` | `AddCodeBlock` | window | 渲染某些语言的围栏代码块 |
| `codeBlockAction` | `AddCodeBlockAction` | window | 代码块 Copy 按钮旁的按钮 |
| `slot` | `AddSlot` | window | 填充外壳的一个命名插槽 |
| `theme` | `AddTheme` | window | 新的颜色主题 |
| `fileViewer` | `AddFileViewer` | window | 查看某些扩展名的文件 |
| `serverSource` | `AddServerSource` | window、app | 一个服务器来源（建议放 app half，所有窗口共享）；第三方插件需声明 `servers` 能力 |
| `dialog` | `AddDialog` | window | 模态对话框，用 `Dialog.Open` 打开 |
| `popover` | `AddPopover` | window | 弹出层，用 `Popover.Open` 或 `ui.flyoutRow` 打开 |
| `mcpTool` | `AddMcpTool` | window、app | 往应用自带的客户端 MCP 服务器加工具 |
| `window` | `AddWindow` | window | 浮动或辅助窗口，经 `Windows` 服务管理（契约 1.14 起，需声明 `windows` 能力） |
| `mentionProvider` | `AddMentionProvider` | window | 输入框里的自定义 `@` 提及来源（契约 1.22 起） |

新增的 `mentionProvider` 这样用：`ctx.AddMentionProvider({ id, label, icon?, prefix?, query })`。`query(text, context)` 必须同步返回匹配项，所有提供方合计最多 32 项，相邻两次回调之间有 500 ms 的时间预算，结果按上下文键缓存 500 ms。

命名插槽从 15 个增加到 19 个：

| `SlotName` | 位置 |
| --- | --- |
| `window.top` | 窗口主体上方的整条横条（契约 1.22 起） |
| `window.bottom` | 窗口内容下方、Toast 之上的整条横条 |
| `window.right` | 窗口内容末侧的整列（契约 1.17 起） |
| `window.overlay` | 覆盖窗口外壳的整层叠加（启动画面、HUD 等，契约 1.14 起） |
| `titlebar.end` | 标题栏末尾的整组区域，Top-Tabs 与 Side-Tabs 两种布局都在（契约 1.22 起） |
| `composer.before` | 会话与草稿路由里输入框的正上方（契约 1.22 起） |
| `composer.toolbar` | 输入框工具栏内部、占位间隔之前（契约 1.22 起） |
| `session.header` | 会话头部末尾、用量数字之前 |
| `session.location.menu` | 会话的项目与位置菜单里的行 |
| `session.panel.end` | 侧栏页签之后的操作区 |
| `session.panel.new` | 侧栏 New 标签页顶部、启动器之前 |
| `session.panel.new.list` | New 标签页启动器之下、Recently closed 之前 |
| `session.message.footer` | 时间线里每条助手消息之下（契约 1.14 起） |
| `session.message.menu` | 消息操作菜单里追加的自定义行（契约 1.14 起） |
| `home.main` | Home 视图会话列表之上（契约 1.14 起） |
| `new-session.composer.after` | 新建会话输入框正下方（契约 1.14 起） |
| `sidebar.section` | 左侧导航栏里的自定义分区（契约 1.14 起） |
| `sidebar.header` | 左侧导航栏头部的紧凑操作区（契约 1.15 起） |
| `sidebar.footer` | 左侧导航栏会话列表之下、标题栏项之上（契约 1.21 起） |

`v2.6.4` 还把此前只写在契约里、实际没有渲染的 4 个插槽（`session.location.menu`、`session.panel.end`、`session.panel.new`、`session.panel.new.list`）和 `server.row` 菜单真正接上了界面，现在填进去就能看到。

宿主菜单（`AddMenuItem` 的 `menu` 字段）共 6 个：

| `MenuName` | 位置 |
| --- | --- |
| `session.panel` | 侧栏页签前的 `+` 菜单，以及 New 标签页视图 |
| `server.add` | Settings › Servers 里的 Add server 菜单 |
| `server.row` | Settings › Servers 里每个服务器行的菜单，`run` 收到该行的 server key |
| `session.message` | 时间线消息的操作与右键菜单（契约 1.14 起），回调收到消息 id 与上下文对象 |
| `session.row` | 会话右键菜单：侧栏、横向标签条、Home 与头部（契约 1.22 起），回调收到会话 id |
| `composer.add` | 输入框的 `+` 添加菜单，追加在内置项之后（契约 1.22 起） |

::: tip 💡 标题栏胶囊别「跑」到侧栏
切到 Side-Tabs 布局时，标题栏项默认会挪进侧栏底部。想让它留在顶部标题栏，在 `AddTitlebarItem` 的 spec 里加 `alwaysInTitlebar: true`（契约 1.22 起）。
:::

### v2.6.4 新增：零构建 TypeScript / JSX

入口不再只有 `.js`。`v2.6.4` 的桌面端在加载时用内嵌的转译器直接处理 `.ts` / `.jsx` / `.tsx`，开发阶段不需要任何构建步骤：

| 项目 | 加载规则 |
| --- | --- |
| 入口文件 | `plugin.toml` 的 `entry` / `app` 可写成 `.js` / `.jsx` / `.ts` / `.tsx`；不写 `entry` 时依次找 `init.js` → `init.ts` → `init.tsx` → `init.jsx` |
| 模块语法 | `.js` 用 CommonJS；`.ts` / `.tsx` 可用 ESM `import` / `export default`，也可用 CommonJS；`.d.ts` 声明文件不会被当成模块加载 |
| JSX | `.tsx` 里的 JSX 被降级为 `__rune_jsx` / `__rune_frag` 调用，内联元素就是 `ui.*` 节点（如 `<row>`、`<text>`），也可以写返回 `UiNode` 的函数组件 |
| 可携带的资源 | 除源码和 `plugin.toml` 外，还会读取 `*.json`、`*.html`、`*.css`、`*.wgsl`，以及 `icons/` 下最深 3 层的 `*.svg`；隐藏目录里的文件会被跳过 |
| 体积与打包 | 每个 GUI 插件目录合计最多 512 个文件、单文件 2 MiB、总计 16 MiB。用 `esbuild` 打包第三方 npm 包时输出 `cjs` 格式，目标设为 ES2021，并把 `@opencode/*`、`@rune/*` 设为 external |
| Web（`wasm32`）与远程服务器 | `v2.6.6` 起，OpenCode Web 与连接远程服务器的 Desktop 可通过 `GET /api/plugin/gui?id=…&include=files` 拉取第三方 GUI 插件。自定义 WGSL 着色器仍仅限桌面端 |

仓库自带的脚手架能直接生成这三种入口（默认生成 `init.ts`），生成后按提示启动即可：

```bash
# 在 OpenCode 仓库的 packages/desktop 目录下执行
# --ts（默认）生成 init.ts，--tsx 生成 init.tsx，--js 生成 init.js
bun scripts/new-plugin.mjs my-plugin --tsx

# 生成完用开发模式跑起来（开发目录不需要信任确认）
opencode-desktop --plugin-dir ./local-plugins/my-plugin --plugin-hot
```

> 💡 从 **`v2.6.7`** 起，服务端会自动监听本地插件的 `./gui-experimental` 目录变更，连接远程服务器的 Desktop 与 OpenCode Web 客户端无需重启即可重新加载更新后的 GUI 插件。

`init.tsx` 的写法（节选并简化自脚手架模板）：

```tsx
import plugin from "@opencode/plugin"

interface StatBadgeProps {
  label: string
  value: string
  tone?: Tone
}

// 返回 UiNode 的函数组件，可以直接当 JSX 标签用
function StatBadge({ label, value, tone = "accent" }: StatBadgeProps): UiNode {
  const accent: Color = tone === "success" ? "status-success" : "text-interactive"
  return (
    <row px={8} py={4} gap={6} radius={6} align="center" fill="surface-1" border="border-weak" borderWidth={1}>
      <text size={11} color="text-weak">{label}</text>
      <text size={11} weight="semibold" mono color={accent}>{value}</text>
    </row>
  )
}

export default plugin.defineWindow((ctx) => {
  // 和 init.js 一样：ctx.AddPanel / ctx.AddCommand ...
})
```

### v2.6.4 新增：9 个 `ui.*` 节点

节点总数从 54 个增加到 63 个，新增的 9 个都标了「契约 1.22 起」：

| 节点 | 用途 | 关键字段与限制 |
| --- | --- | --- |
| `ui.canvas` | 2D 矢量画布，直接在 GPU 合批通道里绘制，不分配离屏位图 | `viewBox`、`shapes`（最多 2,048 个绘制命令；复杂度预算 16,384，`path` 计 `max(8, d.len / 8)`，`arc` 计 32）；`onPointerDown` / `onPointerMove` / `onPointerUp` / `onScroll` |
| `ui.chart` | 折线图、柱状图或迷你图 | `kind` 为 `line`、`bar`（只画 `series[0]`）或 `sparkline`；`series` 最多 16 组；`onHover` 仅 `line` 与 `bar` 触发 |
| `ui.shader` | 给子树套颜色滤镜或 WGSL 着色器 | `filter`（`ColorMatrix`）不需要能力，桌面与 Web 都可用；`shader` 仅桌面且需 `shaders` 能力 |
| `ui.progressBar` | 进度条 | `value` / `max`（默认 100）；`indeterminate` 是 30 fps 的来回扫动；`tone` 五种 |
| `ui.tabs` | 页签 | `items`（最多 64 个）、`value`；`variant` 为 `pill`（默认）或 `underline` |
| `ui.collapsible` | 折叠面板 | `title`、`open` 受控；可带 `icon`、`badge`，`onToggle` 回传 `{ open }` |
| `ui.slider` | 滑块 | `value` / `min` / `max` / `step`；`showValue` 显示数值；`onChange` 回传 `{ numberValue, committed }` |
| `ui.table` | 表格（受控） | 排序由调用方管理（`sortKey` / `sortDir`）；最多 64 列 / 2,000 行；可选 `stickyHeader`、`onSort`、`onRowPress` |
| `ui.tree` | 树形列表 | `items` / `selectedId` / `expandedIds`；深度 32、2,000 个可见节点；`onSelect`、`onToggle` |

用 `ui.canvas` 画一个环形进度（来自官方文档的示例）：

```js
ui.canvas(
  {
    w: 120,
    h: 120,
    viewBox: [100, 100],
    shapes: [
      { kind: "circle", center: [50, 50], radius: 40, stroke: "border-weak", strokeWidth: 8 },
      { kind: "arc", center: [50, 50], radius: 40, startAngle: -1.57, endAngle: 2.1, stroke: "status-success", strokeWidth: 8, cap: "round" },
      { kind: "path", d: "M 34 52 L 45 63 L 66 39", stroke: "text-strong", strokeWidth: 5, cap: "round" },
    ],
    onPointerDown: view.Handler((ev) => console.log(ev.nx, ev.ny)),
  },
  [ui.text("78%", { size: 18, weight: "semibold" })],
)
```

同一批更新还给旧节点加了新属性：`ui.segmented` 的 `showLabels`、`ui.icon` 的 `spin`、`ui.frame` 的 `stickyTop` 与 `onFileDrop`、`ui.field` 的 `onPaste`，`Popover.Open` 也支持按坐标 `{ x, y, offset }` 定位。

::: details WGSL 着色器与颜色滤镜（`Shaders` 服务）
自定义 WGSL 片元着色器只在桌面端可用，并且要声明高影响能力 `shaders`；`ColorMatrix` 颜色滤镜则桌面和 Web 都能用，挂在 `content` / `sidebar` / `timeline` 上不需要任何能力，挂到整个 `window` 才需要 `shaders`。

| `Shaders` 方法 | 作用与限制 |
| --- | --- |
| `Create(source, entryPoint?)` / `Load(relPath, entryPoint?)` | 注册一段 WGSL（源码最大 64 KiB，`entryPoint` 默认 `fs_main`，每个插件最多 16 个）；`Load` 从插件目录读 `.wgsl` 文件。Web 上返回 `null` |
| `Status(id)` | 异步编译状态：`pending` / `ready` / `failed` / `missing` |
| `SetWindowShader(target, spec)` | 把着色器挂到 `window` / `content` / `sidebar` / `timeline`，同一区域 `order` 最高者生效；静态着色器保持 `clock: false`（默认）让窗口空闲 |
| `SetWindowFilter(target, filter, order?)` | 挂零额外图层的 `ColorMatrix` 滤镜，多个按 `order` 升序叠加；`filter.matrix` 必须正好 20 个有限数 |
| `Uniforms(values?)` / `SetUniforms(id, values, offset?)` | 活跃 uniform 块（64 个 float，每个插件最多 64 块），更新时不重建视图 |
| `Release(id)` / `ReleaseUniforms(id)` | 释放着色器或 uniform 块；重载、停用或关窗时宿主也会自动回收 |
:::

### 跨插件注册表、64 MiB 隔离存储与受限的 `Commands.Run`

`v2.6.4` 给 GUI 插件补了下面这些「多个插件配合」和「安全落地」的能力，全部在契约 1.22 里声明：

**1. 跨插件注册表（`Contracts` 服务）**

| 方法 | 契约 | 作用 |
| --- | --- | --- |
| `Contracts.Provide(id, value)` | 1.0 起 | 在 `<plugin>` 或 `<plugin>.<name>` 下提供一个值；app half 提供的对整个进程可见，window half 提供的只对本窗口可见 |
| `Contracts.Use(id)` | 1.0 起 | 跟随别的插件提供的契约，返回 `Live<any>`；`Contracts.Use("browser")` 可拿到桌面端内置浏览器契约（需 `embeds` 能力） |
| `Contracts.Register(registryId, item)` | 1.22 起 | 往一个开放的 N 对 1 注册表追加一条数据快照（调用方拿到的是副本）；返回 `Contribution`，`Withdraw()`、热重载或 VM 回收时自动撤回 |
| `Contracts.List(registryId)` | 1.22 起 | 按注册顺序返回该注册表的全部活跃条目，渲染期间会记录响应式依赖 |
| `Contracts.RegistryChanged(registryId)` | 1.22 起 | 注册表增删条目时触发的信号 |

注册表最多 256 个活跃项、总计 1,024 条、每个插件 128 条；window half 写入的条目只在本窗口可见，app half 写入的对所有窗口可见。插件只能提供自己 id 前缀下的契约。

**2. 64 MiB 隔离存储（`App.*Data*Async`）**

`App.ReadDataFileAsync` / `ReadDataBytesAsync` / `WriteDataFileAsync` / `ListDataDirAsync` / `DeleteDataFileAsync` 把读写严格限制在本插件自己的数据目录 `PluginDataDir()`（`<data>/plugin-data/<id>`），传 `{ temp: true }` 则落到 `TempDir()`。因为路径出不了自己的目录（带符号链接检查），这组方法**不需要任何能力声明**；持久与临时两个根目录合计 64 MiB 配额、按插件串行写入，超限时写入失败并提示 `plugin data quota (64 MiB combined) exceeded`。仅桌面端可用。

**3. 受限的 `Commands.Run`**

`Commands.Run(commandId, input?)` 按插件层级分档：

| 要执行的命令 | 第三方插件（已安装 / 来自包） | 内置、`--plugin-dir` 开发目录、`plugins-override/` 覆盖层 |
| --- | --- | --- |
| 自己注册的命令 | 可以，可带 `input` | 可以 |
| 宿主的非破坏性 UI / 导航命令（白名单，如 `session.new`、`settings`、`quick.open`、`terminal.toggle`） | 可以，但不能带 `input` | 可以 |
| `session.undo`、`session.redo`、`session.compact`、`prompt.stop` | 需要 `server-write` 能力，且不能带 `input` | 可以 |
| 其他宿主命令或别的插件的命令 | 直接报错拒绝 | 可以 |

命令不存在或被禁用时返回 `false`。

**4. 能力清单扩到 14 项**

`v2.6.4` 新增两个能力：`server-rpc`（调用 `Server.RpcAsync`；为兼容旧插件，声明了 `server-write` 会自动隐含它）和 `shaders`（编译运行 WGSL 片元着色器、给整个窗口挂滤镜，属于高影响能力）。完整清单：`process`、`network`、`workspace-write`、`terminal`、`server-write`、`server-rpc`、`servers`、`secrets`、`embeds`、`windows`、`microphone`、`clipboard-read`、`power`、`shaders`。

### 安装、热重载与调试

| 你想做什么 | 怎么做 |
| --- | --- |
| 临时跑一个本地插件文件夹 | `opencode-desktop --plugin-dir <folder>`（可指向单个插件或装了一堆插件的目录），当次启动生效，无需确认 |
| 改完代码立即生效 | debug 构建默认监听保存即重载；release 构建加 `--plugin-hot` 启动：`opencode-desktop --live --plugin-dir ./plugins --plugin-hot` |
| 装成常驻插件 | 放进 `<data>/plugins/<id>/`（Windows 为 `%APPDATA%\rune-opencode`，macOS 为 `~/Library/Application Support/rune-opencode`，Linux 遵循 XDG）；`v2.6.4` 起还会扫描 `$OPENCODE_CONFIG_DIR/plugins/`（没设这个变量时是 `~/.config/opencode/plugins/`）和数据目录上一级里的 `rune-opencode/plugins/`，这几处都算「已安装」插件，首次运行同样要过信任确认。也可以用 `opencode plugin add <npm 包>` 安装带 `./gui-experimental` 导出的包 |
| 覆盖内置插件 | 放进 `<config>/plugins-override/<id>/` 替换同 id 的内置插件，首次运行会询问 |
| 看每个插件从哪加载、贡献了什么 | `opencode-desktop --plugin-index` |
| 手动重载或停用 | **Settings › Extensions › Plugins** 里每个插件都有 Reload 按钮和开关 |
| 查日志、在插件 VM 里执行表达式 | 打开 **Plugin Inspector**：里面有状态、内存与 VM 指标、Logs & Errors，以及一个内联 JS REPL |

::: info 🤔 Plugin Inspector 从哪里打开？
Inspect 按钮在 **Settings › Extensions › Plugins** 的每个插件行上，它属于开发态控件：非 stable 构建一直显示；stable 构建要先用菜单 **View › Toggle Developer Tools** 打开调试面板（该菜单项切换的是 knobs 调试面板，且构建需带 `knobs` 功能），Inspect 按钮才会出现。点开后的 REPL 会把表达式交给该插件正在运行的 VM 执行，插件没在运行时会提示先 Reload 或启用。
:::

::: warning ⚠️ 第三方插件的信任与能力是默认拒绝的
安装的（`User` 层）、来自包的（`Package` 层）以及覆盖内置同名插件的第三方插件，首次运行前桌面端会弹出 `Enable plugin "<name>"?`，并列出来源与它申请的能力；内置插件和 `--plugin-dir` 指定的开发目录不需要确认。`plugin.toml` 里的 `capabilities = [...]` 必须声明它用到的每一项特权能力，没声明的调用会直接失败（内置、开发目录和 `plugins-override/` 覆盖层默认拿到全部能力）；内置管理接口（`Updater`、`Plugins.UpdateAsync`、`Plugins.CheckUpdatesAsync`）只对内置插件开放。你的「同意」绑定的是插件文件的内容：桌面端记住这些文件的 SHA-256，文件一旦变化（包括你编辑后重载），就会重新询问一次。
:::

### Desktop 与 Web 如何加载 `./gui-experimental`

服务端通过 `Host.Entrypoints` 的 `gui` 字段识别 GUI 入口。

```ts
type GuiEntrypoint =
  | { format: "psychoscript"; manifest: string } // plugin.toml 的 file URL
  | { format: "legacy-cjs"; file: string }       // 旧的 .cjs / .js 产物，仅警告
```

- **npm 包**在 `package.json` 的 `exports` 里声明 `"./gui-experimental": "./gui/plugin.toml"`。这里的 `gui/` 是示例目录，分发给客户端的源码和资源都要放在 `plugin.toml` 所在目录内。
- **本地目录**：没有 `exports` 时按根目录约定文件名查找，`plugin.toml` 优先，其次才是旧的 `gui-experimental.cjs` / `gui-experimental.js`。
- **接口里的 `id`** 取自 `GET /api/plugin` 返回的 `data[]`。带服务端入口的插件使用它声明的 ID，纯 GUI 插件使用包名（本地包未命名时用目录名）。这个值可能与 `plugin.toml` 里的 GUI ID 不同。

在同一个项目目录下，Desktop 和 Web 按以下步骤加载包插件。

```text
opencode serve（本地 sidecar / 远程服务端）
   │  GET /api/plugin           客户端筛选 features.gui 为 true、state.status 为 active 的条目
   │  GET /api/plugin/gui?id=…  本地 Desktop 从 data.directory 读取文件
   │  GET /api/plugin/gui?id=…&include=files  Web 与远程 Desktop 读取 data.files
   ▼
OpenCode Desktop / OpenCode Web（v2.6.6+）
   │  分别记录各服务器的插件信任状态
   └─► 首次加载第三方包时确认授权，文件内容的 SHA-256 变化后重新询问
```

**项目插件没出现时，先切到目标项目的会话或草稿。** 从 `v2.6.5` 起，Desktop 除了查询默认目录，还会查询当前会话或草稿以及正在运行任务的标签页所在的目录，最多查询 64 个项目目录。仅在后台打开一个空闲标签页不会触发扫描。

**要在 Web 或远程连接中加载第三方 GUI 插件，客户端和服务端都需要 `v2.6.6` 或更高版本。** 切换服务器后，宿主服务器的包插件仍会加载。如果两个服务器上的包插件有相同的 GUI ID，当前活动服务器的版本优先。可在 **Settings → Extensions → Plugins** 查看所选服务器的包插件。文件拉取与缓存示例见 [5.9b HTTP API 参考](./09b-remote-api#gui-bundle)。

想了解 OpenCode Desktop 的完整工作台与内置浏览器体验，直接看 [2.7 OpenCode Desktop 与内置浏览器](/2-daily/07-desktop-app)。

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| `Plugin must export a default definition with an id and an effect or setup function.` | 沿用了 v1 的命名函数导出，或漏写了 `id` / `setup` | 改用 `export default Plugin.define({ id, setup })`（来自 `@opencode/plugin`） |
| `configured plugin path must be a directory` | 在 `opencode.json` 的 `plugins` 里填了单个 `.js`/`.ts` 文件路径 | 改成指向插件根目录，或把单文件放进 `.opencode/plugins/` 自动发现 |
| `legacy Electron .cjs GUI bundle is no longer supported` | 插件还导出旧的 `gui-experimental.cjs` / `.js` 产物 | 迁移成 `plugin.toml` + `defineWindow` 的 Psychoscript 插件；`opencode plugin add` 时终端也会给出同样提示 |
| `ignoring invalid ./gui-experimental export` | 包声明了 `./gui-experimental` 却解析不到，或目标既不是 `plugin.toml` 也不是 `.cjs`/`.js` | 让 `exports["./gui-experimental"]` 指向真实的 `plugin.toml` |
| 安装 GUI 插件后，Desktop 或 Web 没有显示 | 当前项目未激活、选错了服务器或尚未确认信任 | 切到目标项目的会话，检查 **Settings → Extensions → Plugins**。使用 Web 或远程服务器时，确认两端都已升级到 `v2.6.6+` |
| 给 `opencode` CLI 传 `--plugin-hot` 报不认识这个参数 | 它不是 CLI 参数，而是桌面端二进制 `opencode-desktop` 的启动参数 | 改成 `opencode-desktop --live --plugin-dir ./plugins --plugin-hot`（debug 构建不加也会监听保存） |
| GUI 插件里的特权调用直接失败 | 第三方插件默认拒绝，没有声明对应能力 | 在 `plugin.toml` 的 `capabilities` 里逐项声明 |
| 本地插件改代码没生效或报 `effect` 实例不匹配 | 打包时把 `effect` 一起打进了产物 | 把 `effect` 设为 `peerDependencies` 并在构建配置中标记 external |
| 某些插件被静默跳过、没出现在运行列表 | 命中了 `policies` 里的 `plugin.use` `deny` 规则（如别名/URL 通配符/不可解析 spec） | 用 `opencode plugin list` 核对状态，检查策略里的真实包名或精确 Git URL |
| 两个插件只生效了一个 | 两个插件声明了相同的 `id` | 每个插件都要使用唯一 ID。GUI 清单的 ID 用小写字母开头，只能包含小写字母、数字与连字符，例如 `org-session-stats` |
| worktree 里冒出了没放进去的插件 | worktree 嵌在主检出目录内，会把主检出的 `.opencode/` 当上级目录一并扫描 | 想让 worktree 用自己的版本，就在它的 `.opencode/` 下放同一相对路径的插件，主检出那份会被自动丢弃 |
| 找不到 `opencode plugin install` 命令 | v2 已重命名 CLI 子命令 | 改用 `opencode plugin add <package>`、`opencode plugin update` |
| Web 加载插件时缺少 `.ts` / `.tsx` 入口或资源 | 文件超限，或服务端跳过了该文件 | 用 `GET /api/plugin/gui?id=…&include=files` 检查 `data.filesError`。若无报错，在 `data.files` 中核对相对路径。非 UTF-8 文件、指向目录外的符号链接和过深的子目录都会被跳过 |
| 日志报 `Commands.Run: plugin "..." may only run its own commands, allowlisted non-destructive UI commands, or (with server-write) session-mutating commands without input` | 第三方插件想执行白名单之外的宿主命令、别的插件的命令，或给宿主命令传了 `input` | 只跑自己的命令；要调用 `session.undo` / `session.redo` / `session.compact` / `prompt.stop` 先声明 `server-write`，且不要传 `input` |
| 写文件报 `plugin data quota (64 MiB combined) exceeded` | `App.*Data*Async` 的持久目录加临时目录合计超过 64 MiB | 清理 `PluginDataDir()` 下的旧文件，或改用 `Store` |
| `Shaders.Create` 返回 `null`，或调用直接被拒 | 跑在 Web 构建上，或没声明 `shaders` 能力，或 WGSL 超过 64 KiB、数量超过 16 个 | WGSL 着色器只在桌面端可用；在 `plugin.toml` 里声明 `shaders` 并检查体积和数量。只想调色可用不需要能力的 `SetWindowFilter`（挂 `content` / `sidebar` / `timeline`） |
| 插件目录里的 `.html` / `.css` / `.wgsl` 没被加载 | 文件放在隐藏目录里，或 SVG 不在 `icons/` 下 3 层以内 | 宿主只读取约定类型的文件：把它们移出隐藏目录，SVG 放进 `icons/` |

### 调试插件加载

优先用 `opencode plugin list` 查看当前工作区已激活和加载失败的插件清单；如果需要查看服务端详细加载日志，注意在 `v2.6.4` 中服务端日志必须搭配 `--standalone` 与 `--print-logs`：

```bash
# 查看插件状态（含加载失败原因和引用编号）
opencode plugin list

# 使用独立临时服务端打印完整日志排查插件问题
opencode run "test" --standalone --print-logs 2>&1 | grep -i plugin
```

---

## 本课小结

你学会了：

1. 用 `opencode.json` 的 `plugins` 字段、自动发现目录（`plugin/`、`plugins/`）和 `opencode plugin` CLI 管理插件，包括 `plugin add` 的旧版本自动替换与嵌套 worktree 的本地插件优先
2. 按 OpenCode v2 新契约（`export default Plugin.define({ id, setup })` 或 `{ id, effect }`）编写插件并改造 v1 旧插件
3. 掌握 `v2.5.0` 收紧的 `plugin.use` 安全策略 4 条核心规则，防止别名、路径穿越与 URL 通配符绕过
4. 用 `plugin.toml` 和 `defineWindow` 开发 GUI 插件，通过 `./gui-experimental` 导出入口，并在 Desktop 与 Web 上检查插件是否加载
5. 用上 `v2.6.4` ～ `v2.6.6` 的新能力：零构建 `.jsx` / `.ts` / `.tsx` 入口、`ui.canvas` / `ui.chart` / `ui.shader` 等 9 个新节点、`Contracts` 跨插件注册表、64 MiB 隔离存储，以及按能力分档的 `Commands.Run`（能力清单共 14 项）

---

## 下一步

- [5.12b 插件进阶](./12b-plugins-advanced) - 深入学习插件域变换、热重载与架构设计
- [5.12c Hook 教程](./12c-hooks) - 掌握 v2.5.1 全量运行时 Hook、`instructions.entry` 与 `session.http.request`
- [2.7 OpenCode Desktop 与内置浏览器](/2-daily/07-desktop-app) - 体验桌面端工作台与 GUI 插件管理

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.6.4`（commit `a448ad5c1c124f63b3395a2099a9f19269282247`）。项目目录发现与远程加载分别对照 `v2.6.5`、`v2.6.6`。

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `plugin.use` 安全策略校验与 `matches` 逻辑 | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/module.ts#L48-L76) | 48-76 |
| v2 插件默认导出 Schema（`{ id, effect }` / `{ id, setup }`）与 `LoadError` | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/module.ts#L96-L116) | 96-116 |
| 插件加载：服务端入口与 `./gui-experimental` 描述符 | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/module.ts#L118-L188) | 118-188 |
| `loadGui`：旧 `.cjs` 仅警告、`plugin.toml` 校验与监听 | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/module.ts#L190-L251) | 190-251 |
| `loadServer` 与默认导出校验 | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/module.ts#L253-L271) | 253-271 |
| `Npm.installs()` 实际安装包名与别名解析 | [`packages/util/src/npm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/util/src/npm.ts#L76-L89) | 76-89 |
| npm 插件缓存目录（`<cache>/npm/`） | [`packages/util/src/npm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/util/src/npm.ts#L200) | 200 |
| `plugins` 配置项 Schema（字符串或 `{ package, options }`） | [`packages/schema/src/config/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/config/plugin.ts#L6-L14) | 6-14 |
| 旧 `plugin` 到新 `plugins` 配置归一化 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/config/normalize.ts#L207-L212) | 207-212 |
| `policies` 配置归一化（兼容 `experimental.policies`） | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/config/normalize.ts#L449-L494) | 449-494 |
| `plugin.use` 策略 Action 定义 | [`packages/schema/src/config/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/config/policy.ts#L24-L37) | 24-37 |
| 本地插件目录扫描（`plugin/` 与 `plugins/`） | [`packages/core/src/plugin/source-directory.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/source-directory.ts#L7-L33) | 7-33 |
| 配置本地插件必须为目录、`-target` 与仅有 GUI 的目录仍列出 | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/config/plugin/source.ts#L118-L207) | 118-207 |
| 嵌套 Git worktree 遮蔽（优先 worktree 本地插件） | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/config/plugin/source.ts#L209-L249) | 209-249 |
| 四入口解析与 `GuiEntrypoint` 类型 | [`packages/plugin/src/host.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/plugin/src/host.ts#L14-L74) | 14-74 |
| `resolveGui` / `classifyGui`（`plugin.toml` 与 legacy-cjs 判定） | [`packages/plugin/src/host.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/plugin/src/host.ts#L95-L149) | 95-149 |
| `@opencode/plugin` 导出路径清单（含 `./gui-experimental/*`） | [`packages/plugin/package.json`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/plugin/package.json#L14-L25) | 14-25 |
| `@opencode/plugin/gui-experimental/*` 的用途说明 | [`packages/plugin/README.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/plugin/README.md#L9-L32) | 9-32 |
| 生成声明文件的同步来源 | [`packages/plugin/script/sync-gui-types.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/plugin/script/sync-gui-types.ts#L6-L10) | 6-10 |
| Promise 插件 `Context` 与 `Plugin.define` | [`packages/plugin/src/promise/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/plugin/src/promise/plugin.ts#L28-L79) | 28-79 |
| Effect 插件 `Context` 与 `Plugin.define` | [`packages/plugin/src/effect/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/plugin/src/effect/plugin.ts#L28-L77) | 28-77 |
| `opencode plugin add`：安装、入口判定与旧 GUI 警告 | [`packages/cli/src/commands/handlers/plugin/add.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/handlers/plugin/add.ts#L14-L68) | 14-68 |
| `writePluginConfig`：同名旧版本原地替换 | [`packages/cli/src/commands/handlers/plugin/add.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/handlers/plugin/add.ts#L70-L115) | 70-115 |
| CLI `opencode plugin` 子命令定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/commands.ts#L302-L348) | 302-348 |
| `--print-logs` 与 `--standalone` 全局标志 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/commands.ts#L8-L20) | 8-20 |
| 包插件 24 小时检查与更新服务 | [`packages/core/src/plugin/update.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/update.ts#L9-L89) | 9-89 |
| `v2.6.4` 更新日志：GUI 插件 SDK 扩展（入口、插槽、菜单、9 个节点、注册表、存储、命令） | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L49-L51) / [`L101`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L101) | 49-51, 101 |
| 插件契约单一事实来源：`contract = "1.22"`、20 个贡献点、44 个服务、63 个节点 | [`contract.json`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/contract.json#L3) / [`2989-3010`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/contract.json#L2989-L3010) / [`3432`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/contract.json#L3432) / [`3454-3518`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/contract.json#L3454-L3518) | 3, 2989-3010, 3432, 3454-3518 |
| Psychoscript 插件编写指南：结构、热重载、安装与 SHA-256 信任 | [`writing-a-plugin.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/writing-a-plugin.md#L1-L220) | 1-220 |
| 零构建 TypeScript / JSX 与打包清单（`--ts` / `--tsx`、2 MiB、ES2021） | [`writing-a-plugin.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/writing-a-plugin.md#L222-L237) | 222-237 |
| 19 个插槽、6 个菜单、14 个能力、`ui.canvas` 示例与新控件 | [`writing-a-plugin.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/writing-a-plugin.md#L239-L293) | 239-293 |
| WGSL 着色器、`ColorMatrix` 滤镜与各项上限 | [`writing-a-plugin.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/writing-a-plugin.md#L295-L330) | 295-330 |
| `require("@opencode/plugin")`：`defineWindow` / `defineApp` / `contract` | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L20-L27) | 20-27 |
| 贡献点清单（20 种 `ctx.Add*`，含 `AddMentionProvider`） | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L113-L138) | 113-138 |
| `Contracts` 服务：`Provide` / `Use` / `Register` / `List` / `RegistryChanged` | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L229-L241) | 229-241 |
| `Commands.Run` 的分档规则 | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L352-L360) | 352-360 |
| `App` 服务：`PluginDataDir` 与 `*Data*Async` 隔离存储 | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L375-L410) | 375-410 |
| `Shaders` 服务（`Create` / `Load` / `SetWindowShader` / `SetWindowFilter` 等） | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L774-L789) | 774-789 |
| UI 节点总表（63 个） | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L801-L870) | 801-870 |
| `MenuName` 宿主菜单（6 个，含 1.22 新增的 `session.row` 与 `composer.add`） | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L1054-L1065) | 1054-1065 |
| `SlotName` 命名插槽（19 个，含 1.22 新增的 4 个） | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L1081-L1105) | 1081-1105 |
| `Capability` 能力清单（14 项，含 `server-rpc` 与 `shaders`） | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L1885-L1904) | 1885-1904 |
| `UiShaderProps` / `UiCanvasProps` | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L2588-L2619) | 2588-2619 |
| `progressBar` / `tabs` / `collapsible` / `slider` / `table` / `tree` / `chart` 的 Props | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L2937-L3102) | 2937-3102 |
| `MentionProviderSpec`（32 项上限、500 ms 预算与缓存）与 `TitlebarItemSpec.alwaysInTitlebar` | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L4826-L4848) | 4826-4848 |
| `plugin.toml` 字段说明（`entry` / `app` / `capabilities`） | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L5987-L6014) | 5987-6014 |
| `plugin.schema.json`：`entry` / `app` 只接受 `.js` / `.jsx` / `.ts` / `.tsx`，`capabilities` 枚举 14 项 | [`plugin.schema.json`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/plugins/plugin.schema.json#L37-L47) / [`L76-L99`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/plugins/plugin.schema.json#L76-L99) | 37-47, 76-99 |
| 插件 `tsconfig.json`：`jsxFactory` 为 `__rune_jsx`，include 覆盖 `.jsx` / `.ts` / `.tsx` | [`tsconfig.json`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/plugins/tsconfig.json#L1-L33) | 1-33 |
| `defineWindow` / `defineApp` 与 `PluginLibrary` | [`opencode.d.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/plugins/opencode.d.ts#L14451-L14458) | 14451-14458 |
| `WindowContext` 的 `Add*` 方法（含 `AddMentionProvider`） | [`opencode.d.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/plugins/opencode.d.ts#L14001-L14047) | 14001-14047 |
| `__rune_jsx` / `__rune_frag` 与环境 `JSX` 类型（内联元素含 `canvas` / `shader` / `chart` 等） | [`opencode.d.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/plugins/opencode.d.ts#L14545-L14552) / [`L14554-L14634`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/plugins/opencode.d.ts#L14554-L14634) | 14545-14552, 14554-14634 |
| 入口解析：默认 `init.js`，缺省时回退 `init.ts` → `init.tsx` → `init.jsx` | [`sources.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/sources.rs#L633-L647) / [`L671-L676`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/sources.rs#L671-L676) | 633-647, 671-676 |
| `is_script()`（`.js` / `.jsx` / `.ts` / `.tsx`，跳过 `.d.ts`）与 `kept()`（JSON / HTML / CSS / WGSL / `icons/` SVG） | [`sources.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/sources.rs#L582-L610) | 582-610 |
| `content_hash()`：信任确认绑定的文件 SHA-256 | [`sources.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/sources.rs#L714-L728) | 714-728 |
| 热重载监听的扩展名（`.js` / `.jsx` / `.ts` / `.tsx` / `.toml` / `.json` / `.svg`） | [`hot.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/hot.rs#L63) | 63 |
| 能力位掩码（14 位）、按层级展开与特权层级判定 | [`capabilities.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/capabilities.rs#L19-L37) / [`L55-L66`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/capabilities.rs#L55-L66) / [`L98-L106`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/capabilities.rs#L98-L106) | 19-37, 55-66, 98-106 |
| `Tier`：`Override` / `User` / `Package` 需要信任，`Dev` / `Bundled` 不需要 | [`sources.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/sources.rs#L16-L29) | 16-29 |
| 注册表上限：256 个注册表 / 1,024 条 / 每插件 128 条 | [`registries.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/contracts/registries.rs#L15-L17) | 15-17 |
| 64 MiB 隔离存储：模块说明、`MAX_PLUGIN_DATA_BYTES = 64 << 20` 与配额检查 | [`data_fs.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/services/app/data_fs.rs#L1-L4) / [`L26`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/services/app/data_fs.rs#L26) / [`L198-L218`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/services/app/data_fs.rs#L198-L218) | 1-4, 26, 198-218 |
| `@` 提及提供方：`MAX_ITEMS = 32`、`CACHE_TTL_MS = 500` | [`mentions.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/services/mentions.rs#L1-L22) | 1-22 |
| 着色器上限：`MAX_WGSL_BYTES = 65_536`、每插件 16 个着色器、64 个 uniform 块 | [`shaders.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/services/shaders.rs#L36-L41) | 36-41 |
| `Commands.Run`：非破坏性命令白名单与需 `server-write` 的 4 个命令 | [`ui_bindings.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/services/ui_bindings.rs#L441-L529) | 441-529 |
| `Plugin.GuiBundle`（`v2.6.6` 新增 `files` / `filesError`）与 `Plugin.Features` | [`packages/schema/src/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/schema/src/plugin.ts#L28-L57) | 28-57 |
| `GET /api/plugin/gui` 端点定义（`v2.6.6` 新增 `include=files` 与 `revision`） | [`packages/protocol/src/groups/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/protocol/src/groups/plugin.ts#L23-L45) | 23-45 |
| `v2.6.6` 服务端 GUI 包读取与 512 文件 / 2 MiB / 16 MiB / 深度 16 上限 | [`packages/core/src/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/plugin.ts#L57-L72) / [`L318-L406`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/plugin.ts#L318-L406) | 57-72, 318-406 |
| 桌面端与 `wasm32` Web 按服务器隔离加载本地/远程 GUI 插件 | [`sidecar.rs`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/apps/desktop/src/plugin_host/runtime/sidecar.rs#L1-L18) | 1-18 |
| 包入口与服务器插件 ID | [`host.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/plugin/src/host.ts#L48-L126) | 48-126 |
| GUI 清单 ID 格式 | [`plugin.schema.json`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/plugins/plugin.schema.json#L13-L18) | 13-18 |
| `v2.6.5` 项目插件发现范围 | [`adapter.rs`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/desktop/apps/desktop/src/plugin_host/runtime/sources_host/adapter.rs#L223-L302) | 223-302 |
| 按服务器查询活动目录，最多 64 个项目目录 | [`fetch.rs`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/apps/desktop/src/plugin_host/runtime/sidecar/fetch.rs#L357-L417) | 357-417 |
| 同名包插件优先级 | [`sidecar.rs`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/apps/desktop/src/plugin_host/runtime/sidecar.rs#L440-L449) | 440-449 |
| 设置页按服务器筛选包插件 | [`view.rs`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/apps/desktop/src/plugin_host/ui/view.rs#L108-L131) | 108-131 |
| Web 构建保留 Psychoscript 编译器 | [`Cargo.toml`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/apps/desktop/Cargo.toml#L104-L108) | 104-108 |
| 本地读取限制 | [`sources.rs`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/crates/opencode-plugin-runtime/src/sources.rs#L436-L451) | 436-451 |
| 按服务器记录信任状态 | [`memory.rs`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/crates/opencode-plugin-runtime/src/sources/memory.rs#L15-L23) | 15-23 |
| 本地插件扫描根（`--plugin-dir`、`plugins-override`、`<data>/plugins`、`$OPENCODE_CONFIG_DIR/plugins`、`~/.config/opencode/plugins`） | [`runtime/sources.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/runtime/sources.rs#L265-L302) | 265-302 |
| 桌面端 `--plugin-hot` 热重载开关 | [`boot/watch.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/runtime/boot/watch.rs#L59-L61) | 59-61 |
| 首次运行信任确认（SHA-256 变化即重问） | [`trust.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/runtime/trust.rs#L1-L5) / [`en.json`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-i18n/locales/rune/en.json#L788) | 1-5, 788 |
| 官方插件脚手架：`--ts` / `--tsx` / `--js` 与 `init.ts` / `init.tsx` 模板 | [`new-plugin.mjs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/scripts/new-plugin.mjs#L50-L60) / [`L184-L193`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/scripts/new-plugin.mjs#L184-L193) / [`L426-L470`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/scripts/new-plugin.mjs#L426-L470) | 50-60, 184-193, 426-470 |
| 桌面端热重载启动参数示例 | [`packages/desktop/docs/fast-builds.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/docs/fast-builds.md#L9-L18) | 9-18 |
| Settings › Extensions › Plugins 的 Reload、开关与 Inspect 按钮 | [`view.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/ui/view.rs#L176-L237) | 176-237 |
| Inspect 按钮只在开发态显示（stable 构建需先开调试面板） | [`view.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/ui/view.rs#L12-L23) | 12-23 |
| Plugin Inspector 与内联 JS REPL | [`inspector.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/ui/inspector.rs#L1-L99) | 1-99 |
| View › Toggle Developer Tools 菜单项 | [`menubar.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/shell/menus/menubar.rs#L305-L321) | 305-321 |
| 该菜单项切换的是调试面板 | [`app_menu.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/shell/menus/app_menu.rs#L398-L400) | 398-400 |
| 桌面端内置 `Plugins` 服务（检查与安装包插件更新，仅内置层级可用） | [`plugins.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/services/plugins.rs#L51-L83) | 51-83 |

**关键常量与函数**：
- `PluginModule.make()`：执行 `plugin.use` 策略检查并加载服务端/GUI 插件
- `Npm.installs(pkg)`：基于 `npm-package-arg` 还原真实安装包名、本地路径或规范 Git/URL 来源
- `Plugin.define()`：构建符合 v2 契约的 Promise / Effect 插件定义对象
- `Host.resolve(target)`：解析 `server` / `tui` / `rpc` / `gui` 四类入口，`gui` 为 `{ format: "psychoscript", manifest }` 或 `{ format: "legacy-cjs", file }`
- `plugin.defineWindow` / `plugin.defineApp`：定义 Psychoscript GUI 插件的 window half 与 app half
- `PluginUpdate.interval = 24 * 60 * 60 * 1_000`：包插件默认检查周期（24 小时）
- `CapabilitySet.ALL = (1 << 14) - 1`：`v2.6.4` 共 14 项能力；`is_privileged_tier()` 判定 `Bundled` / `Dev` / `Override` 三个特权层级
- `MAX_PLUGIN_DATA_BYTES = 64 << 20`：`App.*Data*Async` 持久与临时目录合计的每插件配额
- `MAX_REGISTRIES = 256` / `MAX_TOTAL_ENTRIES = 1024` / `MAX_ENTRIES_PER_OWNER = 128`：跨插件注册表上限
- `MAX_WGSL_BYTES = 65_536` / `MAX_SHADERS_PER_PLUGIN = 16` / `MAX_UNIFORMS_PER_PLUGIN = 64`：`Shaders` 服务上限
- `DEFAULT_ENTRIES = [init.js, init.ts, init.tsx, init.jsx]`：未写 `entry` 时的入口回退顺序
- `is_safe_public_command()` / `is_mutating_public_command()`：`Commands.Run` 对第三方插件放行与要求 `server-write` 的命令名单
- `content_hash()`：参与运行的全部文件的 SHA-256，信任确认绑定它

</details>