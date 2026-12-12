---
title: 5.12a 插件基础
subtitle: OpenCode v2 插件新契约、安全策略与桌面扩展入门
course: OpenCode 中文实战课
stage: 第五阶段
lesson: "5.12a"
duration: 25 分钟
practice: 25 分钟
level: 进阶
description: 学习 OpenCode v2.5.1 插件基础：掌握 { id, setup } / { id, effect } 新契约与 v1 迁移、本地目录与 npm 配置方式、v2.5.0 收紧的 plugin.use 安全策略，以及 Desktop GUI 插件与一键检查更新。
tags:
  - 插件
  - 钩子
  - 扩展
  - 安全策略
  - GUI 插件
prerequisite:
  - 5.1 配置全解
---

# 插件基础

> 💡 **一句话总结**：OpenCode v2 把插件统一成带 `id` 的声明式模块契约，通过 `setup` 或 `effect` 在服务端、TUI 和桌面端按域扩展能力，并由 `plugin.use` 策略守住安装安全边界。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/plugins-basics-notes.mini.webp"
     alt="5.12a 插件基础学霸笔记"
     data-zoom-src="/images/5-advanced/plugins-basics-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

::: warning ⚠️ OpenCode v2 破坏性变更提示
本文固定以 OpenCode **`v2.5.1`** 源码为准。如果你从 `v1.x` 升级过来，注意两个核心变化：
1. **旧版 v1 插件无法直接运行**：v1 时代的 `@opencode-ai/plugin` 命名函数导出（返回 `{ event, "tool.execute.before" }` 对象）在 v2 加载器中会直接校验失败，必须适配为 v2 的 `export default Plugin.define({ id, setup })`（或 `{ id, effect }`）契约。
2. **配置字段与 CLI 命令更新**：v2 原生配置字段为 `plugins`（支持传 `options` 对象和 `-<target>` 禁用，旧字段 `plugin` 仍由归一化层自动兼容）；CLI 管理命令为 `opencode plugin add / list / check / update / remove`。
:::

## 学完你能做什么

- 用 `opencode.json` 的 `plugins` 字段、CLI 命令和本地插件目录安装与管理插件
- 按照 OpenCode v2 新契约（`{ id, setup }` 或 `{ id, effect }`）编写自己的第一个插件，并知道如何改造 v1 旧插件
- 看懂 `v2.5.0` 收紧后的 `plugin.use` 安全策略，配置防绕过的企业/团队插件白名单
- 了解 Desktop GUI Plugins（`@opencode/plugin/gui`）以及桌面端 `Settings › Extensions` 的一键检查更新
- 使用 `opencode plugin list` 和 `--standalone --print-logs` 定位插件加载失败原因

---

## 什么是插件

在 OpenCode v2 中，插件不仅面向社区开发者，**OpenCode 自身的工具、命令、模型目录和策略系统也是以内置插件形态组织的**。一个完整的插件包可以按需提供四类入口：

- **Server 插件**（`./server` 或根入口 `.`）：注册自定义工具、命令、模型/Provider 变换以及运行时 Hook
- **TUI 插件**（`./tui`，基于 `@opencode/plugin/tui`）：扩展终端界面交互
- **RPC 契约**（`./rpc`，基于 `@opencode/plugin/rpc`）：在服务端与界面之间建立强类型通信
- **Desktop GUI 插件**（`./gui-experimental`，基于 `@opencode/plugin/gui`）：扩展桌面端窗口与主进程能力

社区插件示例请查看 [生态系统](../appendix/ecosystem#插件)。

---

## 使用与管理插件

OpenCode 支持三种加载来源：自动扫描的插件目录、配置文件中的 npm/Git 包，以及本地开发目录。

### 1. 从本地插件目录自动发现

把 `.ts` / `.js` 单文件或插件子目录放进约定目录，启动时自动发现并加载：

| 目录 | 作用域 | 说明 |
|------|--------|------|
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

首次安装 npm 或 Git 包插件时，OpenCode 会把包和依赖缓存在缓存目录的 `npm/` 子目录下（默认如 `~/.cache/opencode/npm/`）。固定版本号的包不会擅自升级，你可以随时通过 `opencode plugin check` / `opencode plugin update` 或桌面端设置页主动检查和升级。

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
- 如果没有 `exports`，则按目录根下的约定文件名解析（如 `server.ts` / `index.ts`、`tui.ts`、`rpc.ts`、`gui-experimental.cjs`）。
:::

| ❌ 错误写法（v1 旧习惯） | ✅ 正确写法（v2.5.1） |
|-------------------------|----------------------|
| `"/home/user/my-plugin/dist/index.js"` | `"/home/user/my-plugin"`（目录内含 `package.json` 或 `index.js`） |
| `"./plugins/my-plugin.ts"`（写在 `plugins` 数组里） | 放进 `.opencode/plugins/my-plugin.ts` 自动发现，或放进目录写 `"./my-plugin"` |

---

## 加载顺序与去重

插件由 `PluginSupervisor` 按固定三段顺序激活：

1. **内置前置插件（`pre`）**：Agent、Command、Skill、Provider、核心工具等基础能力
2. **外部插件**：先扫描全局与项目插件目录（`plugin/`、`plugins/`），再按配置文档顺序应用 `plugins` 数组（因此显式 `"-id"` 可以关掉自动发现的插件，但无法关掉受保护的策略执行器和官方 Console 连接插件）
3. **内置后置插件（`post`）**：配置观测器、动态 Provider 加载器、安全策略（`ConfigPolicyPlugin`）等

**去重规则**：
- 按插件声明的 **`id`** 唯一标识；如果后加载的插件与已激活插件 `id` 冲突，OpenCode 会保留先加载的实例，并把后一个标记为加载失败，防止重复激活拖垮整批内置插件。
- 本地目录插件开启了文件监听，改完代码保存后会自动重新加载。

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
|-----------|------|
| `ctx.location` / `ctx.app` / `ctx.options` | 当前工作目录/Workspace/项目信息、应用信息、配置文件传给本插件的 `options` |
| `ctx.event` | `subscribe({ types? })` 订阅服务端公共事件流（`AsyncIterable`） |
| `ctx.session` | 会话 CRUD、发送消息/合成消息、`instructions.entry.*` 动态指令，以及 `hook(...)` 注册会话级钩子 |
| `ctx.tool` | `transform` 注册/修改工具、`reload`、`list`，以及 `hook("execute.before" \| "execute.after", ...)` |
| `ctx.permission` | `hook("evaluate", ...)` 干预权限决策，`assert` 发起权限校验，`list/get/reply` |
| `ctx.shell` | `hook("create.before", ...)` 在 Shell 命令创建前改写命令、工作目录、超时或环境变量 |
| `ctx.agent` / `ctx.command` / `ctx.skill` / `ctx.mcp` / `ctx.model` / `ctx.provider` | 读取与 `transform` / `reload` 对应领域的注册表 |
| `ctx.storage` | 绑定当前插件 `id` 的持久化键值存储（`get` / `set` / `remove` / `scan`） |
| `ctx.rpc` / `ctx.worktree` / `ctx.vcs` / `ctx.websearch` | 便携 RPC 注册调用、Git Worktree 与版本控制扩展 |
| `ctx.experimental` | 实验性能力：`generate`（不含 video）、`artifact`、`automation`、`push`、`terminal` |

### v1 旧插件 → v2 新契约迁移速查

| 对比维度 | v1 旧写法（已失效） | v2.5.1 新写法 |
|---------|-------------------|--------------|
| 依赖包 | `@opencode-ai/plugin` | `@opencode/plugin`（或 `@opencode/plugin/effect`） |
| 导出形式 | 命名导出异步函数，返回 Hook 字典 | 必须 `export default Plugin.define({ id, setup })` 或 `{ id, effect }` |
| 额外命名导出 | 会触发 `fn is not a function` 崩溃 | 允许存在辅助导出（加载器仅校验 `default`） |
| 注册 Hook | 在返回值里写 `"tool.execute.before": fn` | 在 `setup(ctx)` 内调用 `await ctx.tool.hook("execute.before", fn)` |
| 订阅事件 | 在返回值里写 `event: async ({ event }) => ...` | 在 `setup(ctx)` 内迭代 `ctx.event.subscribe({ types: [...] })` |
| 卸载清理 | 无统一清理钩子 | `setup` 返回 `() => void \| Promise<void>`，或注册句柄调用 `dispose()` |

---

## 实用示例（v2.5.1 写法）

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
|--------------------|-------------|---------|------|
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

## 桌面端扩展：Desktop GUI Plugins 与一键检查更新

OpenCode v2 的插件不仅能跑在服务端和终端里，还能直接扩展 OpenCode Desktop 桌面端界面：

- **Desktop GUI Plugins（`@opencode/plugin/gui`）**：插件可以通过 `./gui-experimental`（预构建 CommonJS 产物）导出桌面端扩展，调用 `@opencode/plugin/gui` 的 `Plugin.define({ setup(ctx), main(ctx) })` 在桌面窗口（Solid 响应式环境）中注册命令、侧边面板与设置页，或在 Electron 主进程中注册后台服务与持久化存储。注意 `setup(ctx)` 必须同步执行并返回可选清理函数，不能写成 `async` 函数；异步工作放到 `main(ctx)` 或响应式原语里处理。
- **`Settings › Extensions` 一键检查更新**：在 OpenCode Desktop 中打开 **Settings › Extensions › Plugins**，桌面端会把服务端插件和本地 GUI 插件汇总展示；只要存在通过 npm/Git 安装的包插件，右上角就会出现 **Check for updates（检查更新）** 按钮，点一下即可立刻检查并更新（后台同时按每 24 小时周期自动轮询检查）。

想了解 OpenCode Desktop 的完整工作台、内置浏览器以及 GUI 插件实际体验，直接看 [2.7 OpenCode Desktop 与内置浏览器](/2-daily/07-desktop-app)。

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
|-----|-----|-----|
| `Plugin must export a default definition with an id and an effect or setup function.` | 沿用了 v1 的命名函数导出，或漏写了 `id` / `setup` | 改用 `export default Plugin.define({ id, setup })`（来自 `@opencode/plugin`） |
| `configured plugin path must be a directory` | 在 `opencode.json` 的 `plugins` 里填了单个 `.js`/`.ts` 文件路径 | 改成指向插件根目录，或把单文件放进 `.opencode/plugins/` 自动发现 |
| 本地插件改代码没生效或报 `effect` 实例不匹配 | 打包时把 `effect` 一起打进了产物 | 把 `effect` 设为 `peerDependencies` 并在构建配置中标记 external |
| 某些插件被静默跳过、没出现在运行列表 | 命中了 `policies` 里的 `plugin.use` `deny` 规则（如别名/URL 通配符/不可解析 spec） | 用 `opencode plugin list` 核对状态，检查策略里的真实包名或精确 Git URL |
| 两个插件只生效了一个 | 两个插件声明了相同的 `id` | 确保每个插件的 `id` 全局唯一（推荐 `组织名.插件名`） |
| 找不到 `opencode plugin install` 命令 | v2 已重命名 CLI 子命令 | 改用 `opencode plugin add <package>`、`opencode plugin update` |

### 调试插件加载

优先用 `opencode plugin list` 查看当前工作区已激活和加载失败的插件清单；如果需要查看服务端详细加载日志，注意在 v2.5.1 中服务端日志必须搭配 `--standalone` 与 `--print-logs`：

```bash
# 查看插件状态（含加载失败原因和引用编号）
opencode plugin list

# 使用独立临时服务端打印完整日志排查插件问题
opencode run "test" --standalone --print-logs 2>&1 | grep -i plugin
```

---

## 本课小结

你学会了：

1. 用 `opencode.json` 的 `plugins` 字段、自动发现目录（`plugin/`、`plugins/`）和 `opencode plugin` CLI 管理插件
2. 按 OpenCode v2 新契约（`export default Plugin.define({ id, setup })` 或 `{ id, effect }`）编写插件并改造 v1 旧插件
3. 掌握 `v2.5.0` 收紧的 `plugin.use` 安全策略 4 条核心规则，防止别名、路径穿越与 URL 通配符绕过
4. 了解 Desktop GUI Plugins（`@opencode/plugin/gui`）以及桌面端 `Settings › Extensions` 一键检查更新

---

## 下一步

- [5.12b 插件进阶](./12b-plugins-advanced) - 深入学习插件域变换、热重载与架构设计
- [5.12c Hook 教程](./12c-hooks) - 掌握 v2.5.1 全量运行时 Hook、`instructions.entry` 与 `session.http.request`
- [2.7 OpenCode Desktop 与内置浏览器](/2-daily/07-desktop-app) - 体验桌面端工作台与 GUI 插件管理

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
|-----|---------|------|
| `plugin.use` 安全策略校验与 `matches` 逻辑 | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/module.ts#L47-L75) | 47-75 |
| v2 插件默认导出 Schema（`{ id, effect }` / `{ id, setup }`） | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/module.ts#L97-L110) | 97-110 |
| 插件服务端与 `./gui-experimental` 加载逻辑 | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/module.ts#L117-L202) | 117-202 |
| `Npm.installs()` 实际安装包名与别名解析 | [`packages/util/src/npm.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/npm.ts#L71-L89) | 71-89 |
| npm 插件缓存目录（`<cache>/npm/`） | [`packages/util/src/npm.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/npm.ts#L200-L200) | 200 |
| `plugins` 配置项 Schema（字符串或 `{ package, options }`） | [`packages/schema/src/config/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/plugin.ts#L6-L14) | 6-14 |
| 旧 `plugin` 到新 `plugins` 配置归一化 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L207-L212) | 207-212 |
| `policies` 配置归一化（兼容 `experimental.policies`） | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L449-L494) | 449-494 |
| `plugin.use` 策略 Action 定义 | [`packages/schema/src/config/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/policy.ts#L21-L43) | 21-43 |
| 本地插件目录扫描（`plugin/` 与 `plugins/`） | [`packages/core/src/plugin/source-directory.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/source-directory.ts#L7-L33) | 7-33 |
| 配置本地插件必须为目录校验与 `-target` 解析 | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/source.ts#L117-L161) | 117-161 |
| 插件四入口解析（`server`/`tui`/`rpc`/`gui-experimental`） | [`packages/plugin/src/host.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/host.ts#L13-L65) | 13-65 |
| `@opencode/plugin` 导出路径清单 | [`packages/plugin/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/package.json#L15-L32) | 15-32 |
| Promise 插件 `Context` 与 `Plugin.define` | [`packages/plugin/src/promise/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/plugin.ts#L28-L76) | 28-76 |
| Effect 插件 `Context` 与 `Plugin.define` | [`packages/plugin/src/effect/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/effect/plugin.ts#L28-L74) | 28-74 |
| Desktop GUI 插件 `Plugin.define`（`setup` / `main`） | [`packages/plugin/src/gui/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/gui/plugin.ts#L26-L103) | 26-103 |
| `Settings › Extensions › Plugins` 检查更新按钮 | [`packages/app/src/settings/providers/extensions.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/providers/extensions.tsx#L338-L362) | 338-362 |
| 包插件 24 小时检查与更新服务 | [`packages/core/src/plugin/update.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/update.ts#L9-L86) | 9-86 |
| CLI `opencode plugin` 子命令定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L302-L348) | 302-348 |

**关键常量与函数**：
- `PluginModule.make()`：执行 `plugin.use` 策略检查并加载服务端/GUI 插件
- `Npm.installs(pkg)`：基于 `npm-package-arg` 还原真实安装包名、本地路径或规范 Git/URL 来源
- `Plugin.define()`：构建符合 v2 契约的 Promise / Effect / GUI 插件定义对象
- `PluginUpdate.interval = 24 * 60 * 60 * 1_000`：包插件默认检查周期（24 小时）

</details>
