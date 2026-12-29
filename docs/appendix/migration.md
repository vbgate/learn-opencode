---
title: "OpenCode 迁移指南：v1 升级到 v2.6.6 完整攻略"
description: "了解如何从 OpenCode v1 平滑升级到 v2（至 v2.6.6）。涵盖五大核心跃迁、opencode upgrade --major 与 /update 升级通道、无损保留项、插件与 MCP 等破坏性变更避坑及 3 分钟自检清单，并完整保留 0.x 到 1.0 历史迁移指南。"
---

# 迁移指南：从 OpenCode v1 升级到 v2（至 v2.6.6）

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/appendix/migration-notes.mini.webp"
     alt="OpenCode v1 到 v2 升级迁移指南学霸笔记"
     data-zoom-src="/images/appendix/migration-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

还在用 OpenCode 1.x，不确定该不该升到 **OpenCode v2**，又担心升级把历史会话、项目配置和插件弄坏？

从 `v1.19.2` 起，1.x 和 2.x 分开更新。普通的 `opencode upgrade` 会留在 1.x。准备好升级到 2.x 后，按下方步骤执行 `opencode upgrade --major`。本指南覆盖至 `v2.6.6`，会带你检查历史会话、配置和插件。

::: info 本页导读
- **正在用 OpenCode 1.x**：直接从下方的「为什么升级到 v2」开始读，跟着完成升级、避坑和 3 分钟自检。
- **仍在用 OpenCode 0.x**：可以直接跳转到文末的 [历史版本：从 OpenCode 0.x 迁移到 1.0](#历史版本-从-opencode-0-x-迁移到-1-0)（原文档完整保留）。
:::

---

## 为什么升级到 OpenCode v2（至 v2.6.6）：五大核心跃迁

相比 OpenCode 1.x，升级到 v2（截至 `v2.6.6`）能直接拿到五项高频提效能力：

### 1. Desktop App 全面焕新 + 内置浏览器

OpenCode v2 把桌面端做成了真正的一体化工作台，并通过统一的后台 Server 让 Desktop、TUI 和 Web 实时保持同步：

- **内置浏览器**。桌面端可以导入浏览历史和登录状态，让 Agent 在内置浏览器中操作页面。从 `v2.6.0` 起，直接点击普通网页链接默认会打开系统浏览器。`v2.6.4` 起，可在 **Settings → Browser → Open links in** 中更改默认选项。按住 `Shift` 点击可临时切换到另一种浏览器。
- **跨重启持久化终端（`v2.2.4`）**：桌面端终端归属于会话本身，重命名后的标题和滚动输出在服务重启后依然保留，且与 TUI 和其他窗口同步。
- **新版桌面端**。`v2.6.0` 起，Desktop 从 Electron 迁移到 Rust 和 Rune。升级前请核对[系统与处理器要求](../2-daily/07-desktop-app)。`v2.6.5` 起可在 **Settings → Shortcuts → Prompt** 自定义发送和换行键。默认仍是 `Enter` 发送、`Shift+Enter` 换行。

### 2. 目标驱动 `/goal` 与定时/事件自动化 `/automation`

v2 把「盯进度」和「跑巡检」这两件累活交给了引擎自己干：

- **目标驱动 `/goal`（`v2.2.1`）**：在 TUI 或 Desktop 中运行 `/goal <objective>`，会话会围绕目标持续推进，并在每轮结束后由独立的 Reviewer 判定是否达标（支持 `done` / `continue` / `blocked` / `paused` / `wait`）。你可以随时用 `/goal pause`、`/goal resume`、`/goal clear` 接管控制，内置最多 50 轮（`MAX_ROUNDS = 50`）、连续停滞 3 次（`MAX_STALLS = 3`）和 30 分钟等待上限保护，避免失控空转。
- **定时与事件自动化 `/automation`（`v2.4.0` + `v2.4.3` Desktop 视图）**：支持一次性定时（`at`）、固定间隔（`every`）、Cron 表达式（`cron`）或已连接 MCP 服务器推送事件（`event`）触发 Prompt、Code Mode 脚本或 Shell 命令。在 TUI 中用 `/automation` 管理，或在 Desktop 侧边栏打开 **Automations** 一览所有定时任务并点击 **Run now** 立即试跑。不需要自动化时，可在 `opencode.json` 中设置 `"automations": false` 关闭。

### 3. 后台 Subagents 默认并发

从 `v2.3.0` 起，调用子代理（`subagent`）不再阻塞主对话：

- 子代理默认在后台并发启动，调用会立即返回 `sessionID`。
- 你可以继续在主会话里推进其他不重叠任务，或者把 `sessionID` 再传回 `subagent` 发送补充指令。
- 每当子代理进入空闲（idle）状态，结果会通过 `<background-result kind="subagent">` 自动回传到父会话。

### 4. 多模态创作与交互式 Artifacts

- **原生生图与视频生成**：连接支持生图模型的 Provider 后，`generate_image` 默认可用（可用 `experimental.image_generate.model` 指定默认模型），后台生成完成后自动通知并给出保存路径；连接支持视频模型的 Provider 后，`generate_video` 支持提示词、首尾帧和参考素材后台渲染视频并自动落盘。
- **音视频直读与媒体防超限（`v2.4.6`）**：在 Gemini 原生接口（`generate-content`、`interactions`）上，`read` 工具可直接读取 15 种常见音视频格式。会话附件过多或请求体超大时，引擎会先自动裁剪旧的内联媒体，再按需回退到压缩重试，加密 PDF 也会在发送前拦截提醒。
- **交互式静态产物 Artifacts（`v2.2.4`）**：在 `opencode.json` 中开启 `"experimental": { "artifacts": true }` 后，Agent 可使用 `artifact_create`、`artifact_read`、`artifact_update`、`artifact_delete` 直接发布、更新和托管 HTML/静态文件产物（内置本地静态托管，也支持插件扩展存储）。

### 5. MCP 连接池与断线自愈

- **断线重连与工具列表缓存（`v2.4.5`）**：MCP 服务器意外断连后，工具依然保持可见，下次调用时自动重连；新会话直接读取持久化缓存的工具列表（最长缓存 30 天），不用再干等慢速 MCP 启动握手。
- **远程 MCP 跨目录默认共享单连接（`v2.5.0`）**：采用 `2026-07-28` 协议且配置相同的远程 MCP 服务器，跨目录默认只维护一条共享连接，彻底告别同时开多个项目时冒出上百条重复连接的问题。
- **网关登录**。从 `v2.6.5` 起，MCP 的自定义请求头也会随同源 OAuth 请求发送。如果登录仍然失败，先核对令牌端点与 MCP 服务是否同源，详见 [MCP 进阶](../5-advanced/07b-mcp-advanced)。

---

## 升级命令与通道

从 `v1.19.2` 起，OpenCode 1.x 与 2.x 的更新通道完全隔离：常规 `opencode upgrade` 只查询 npm `opencode-ai` 的 1.x 补丁，**永远不会**把 1.x 静默升到 2.x。只有当你主动走以下三条通道之一时，才会升级到 OpenCode 2。

::: tip 先确认当前 1.x 版本
如果你的版本早于 `v1.19.2`（1.x 与 2.x 更新通道隔离由 `v1.19.2` 引入），请带显式版本号先升到 1.x 最新版 `opencode upgrade 1.19.6`，再执行下面的 `opencode upgrade --major`。不要在 `v1.19.2` 之前直接运行不带参数的 `opencode upgrade`（`curl` 等安装方式会解析到 GitHub Latest 即 2.x 并被远端脚本拒绝）；Homebrew Core 用户可直接使用下方表格中的 `brew` 手动命令。
:::

### 通道一：CLI 命令 `opencode upgrade --major`（推荐）

在终端直接执行：

```bash
# 从 OpenCode 1.19+ 显式升级到 OpenCode 2
opencode upgrade --major
```

`opencode upgrade --major` 会自动检测你当前的安装方式，卸载 OpenCode 1（包名 `opencode-ai`），安装 OpenCode 2（新包名 `@opencode/cli` 或独立安装脚本）。**自动回滚仅适用于包管理器（`npm` / `pnpm` / `bun` / `yarn`）与 Homebrew**：如果 v2 安装中途失败，会自动重装恢复原来的 1.x 版本；而 `curl` 安装是直接原地覆盖 `~/.opencode/bin/opencode`、没有自动回滚，若失败请按报错里的手动升级文档链接处理。

不同安装方式对应的底层行为与手动切换命令如下：

| 安装方式 | `--major` 自动支持 | 实际执行的切换命令（也可手动运行） |
|---------|-------------------|-----------------------------------|
| `curl`（官方脚本） | ✅ 支持 | `curl -fsSL https://opencode.ai/v2/install \| bash`（原地覆盖 `~/.opencode/bin/opencode`） |
| `npm` | ✅ 支持 | `npm uninstall -g opencode-ai && npm install -g @opencode/cli` |
| `pnpm` | ✅ 支持 | `pnpm remove -g opencode-ai && pnpm add -g --allow-build=@opencode/cli @opencode/cli` |
| `bun` | ✅ 支持 | `bun remove -g opencode-ai && bun install -g --trust @opencode/cli` |
| `yarn` | ✅ 支持 | `yarn global remove opencode-ai && yarn global add @opencode/cli` |
| `brew`（Homebrew） | ✅ 支持 | `brew uninstall anomalyco/tap/opencode && brew install anomalyco/tap/opencode-v2`（注：Homebrew Core 的 `opencode` formula 已跟踪 2.x） |
| `choco` / `scoop` | ❌ 需手动 | 不支持 `--major` 自动迁移，请按 [OpenCode v2 官方文档](https://opencode.ai/v2/docs) 手动安装 |

::: warning 别用 `opencode upgrade 2.6.6`
在 OpenCode `v1.19.2+` 中直接运行 `opencode upgrade 2.6.6` 会被主动拦截并报错，提示你改用 `opencode upgrade --major`。升级到 v2 之后，后续 `2.x` 小版本更新再恢复使用普通的 `opencode upgrade` 即可。
:::

### 通道二：TUI 内置命令 `/update`

从 `v1.19.0` 起，OpenCode 不再在后台静默安装更新，改为按需手动触发：

1. 在 TUI 对话框中输入 `/update` 并回车。
2. 如果 1.x 仍有未安装的补丁，弹窗会先提示升级到最新 1.x（按钮为 `Update` / `Skip`）。
3. 当 1.x 已是最新时，弹窗会自动切换为 **OpenCode 2.0 升级提示**（按钮为 `Upgrade` / `Dismiss`）。
4. 用左右方向键或 `Tab` 选中 `Upgrade` 并回车安装；完成后点击 `Restart` 重启即可进入 v2。

### 通道三：Desktop 桌面端后台下载提示

如果你使用 OpenCode 1.x Desktop 应用（`v1.19.6` 及以上）：

1. 应用会在后台静默下载 OpenCode 2.0 安装包（不影响当前对话）。
2. 下载完成后，界面会弹出 OpenCode 2.0 升级卡片，提供三个选项：
   - **Restart to upgrade**：立即重启应用并完成升级。
   - **Upgrade on quit**：不打断当前工作，等你下次正常退出应用时自动安装（注：仅在支持退出安装的平台显示，部分平台只提供立即重启和稍后）。
   - **Later**：先收起卡片，以后再升级。
3. 为防止你在打字时误按回车触发重启，升级卡片默认**不会**把键盘焦点放在安装按钮上。

---

## 无损保留项：哪些数据会自动继承？

无论通过 CLI、TUI 还是 Desktop 升级，以下三类核心数据都会自动保留：

1. **历史会话与项目列表**：OpenCode v2 继续读取同一份 SQLite 数据库文件（默认 `opencode.db`），首次启动时由 `DatabaseMigration.apply` 在事务中自动完成表结构迁移，原有会话记录、消息上下文和项目索引均无损保留。
2. **登录凭证与 Provider 认证**：原有的登录状态与历史 `auth.json` 凭证会在数据库引导迁移时自动导入，升级后通常无需重新配置 API Key（GitHub Copilot 使用 `GITHUB_TOKEN` 的情况除外，见下文避坑清单）。
3. **基础配置 `opencode.json` / `opencode.jsonc`**：v2 内置了完整的 v1 配置规范化器（`ConfigNormalize.normalize`），加载配置文件时会自动把常见的 v1 键名兼容映射到 v2 结构：

| v1 旧配置键 | v2 自动映射目标 | 说明 |
|------------|----------------|------|
| `autoupdate` | `update` | `false` → `"disable"`，`"notify"` → `"notify"`，`true` → `"auto"` |
| `snapshot` | `snapshots` | 快照回退开关原样继承 |
| `attachment` | `media` | 附件/媒体配置原样继承 |
| `agent` / `mode` | `agents` | 自定义 Agent 与主模式定义自动合并 |
| `command` | `commands` | 自定义斜杠命令自动迁移 |
| `plugin` | `plugins` | 插件声明列表自动转换 |
| `provider` | `providers` | 模型提供商配置自动转换 |
| `permission` / `tools` | `permissions` | 工具开关与权限规则自动合并 |
| `small_model` | `agents.title.model` | 轻量标题模型自动迁移 |
| `compaction.reserved` | `compaction.buffer` | 压缩预留空间（v2 还新增百分比写法） |
| `compaction.preserve_recent_tokens` | `compaction.keep.tokens` | 压缩时保留的近期 Token 预算 |

::: tip 哪些旧配置键会被忽略？
极少数 v1 专属字段在 v2 中已不再支持，规范化时会安全跳过并记录诊断信息（不会阻止启动）：顶层的 `logLevel`、`server`、`subagent_depth`、`layout`，以及 `compaction.tail_turns`、`compaction.prune`。注意：`opencode debug config` 输出的是规范化后的生效配置来源，被跳过的旧键不会出现在输出里；配置规范化诊断（`configuration normalization diagnostic`）写在服务日志中，日志目录可通过 `opencode debug paths log` 查看。
:::

---

<AdInArticle />

## 必须注意的破坏性变更与避坑清单

数据虽然无损，但 v2 在插件体系、企业策略、MCP、Shell 执行和上下文压缩上调整了几项默认行为。升级前后务必逐条核对以下 6 个重点：

### 1. v1 插件需适配 v2（含 TUI 插件 OpenTUI 0.8 要求）

- **现状**：OpenCode 2 重写了插件加载契约。服务端插件的 `default` 导出必须是 `{ id, effect }`（Effect 风格）或 `{ id, setup }`（Promise 风格，来自 `@opencode/plugin`）。为 OpenCode 1 编写的旧版插件无法原样加载，需要升级到插件作者发布的 v2 版本，或按新版 `@opencode/plugin` 改写。
- **TUI 插件注意（`v2.2.3` 起）**：`@opencode/plugin` 现要求 `@opentui/core` 与 `@opentui/solid` `>= 0.8.0`。在 OpenTUI 0.8 中，`ScrollBox` 的 `wrapper`、`viewport`、`content` 和滚动条改为 facade 对象而非 renderable，自定义 `RenderContext` 需实现 `clock` 和 `onAnimationTick`。
- **插件自动更新规则（`v2.4.0` 起）**：配置为 `name@latest`、semver 范围（如 `name@^1.2.0`）、Git 分支或 Git `semver:` 范围的插件，会在启动时及每 24 小时自动检查并重载更新（新版本加载失败时自动回退运行旧版）；裸包名、固定版本号、Git tag 或 commit hash 不会自动更新，可用 `opencode plugin update` 或 Desktop **Settings › Extensions** 手动更新。
- **GUI 插件**。从 `v2.6.0` 起，旧版桌面 GUI 插件需要适配 Psychoscript。安装支持新版的插件包后，切到目标项目，在 **Settings → Extensions → Plugins** 中检查当前服务器的插件。要在 Web 或连接远程服务器的 Desktop 上使用，请把客户端和服务端都升级到 `v2.6.6` 或更高版本。详见[插件基础](../5-advanced/12a-plugins-basics)。

### 2. `@opencode/ai` 根导出改为 Promise，Effect 移至 `@opencode/ai/effect`

> 仅影响直接 `import ... from "@opencode/ai"` 的插件或 SDK 开发者，不影响 CLI、Desktop 和 HTTP API 用户。

- **入口拆离**：`@opencode/ai` 根路径现在是 Promise 优先的调用入口（`ai`、`AI.make()`、`tool()` 等均直接返回 Promise 并原样抛出 `AIError`）。如果你原来基于 Effect / Stream 编排调用，请把导入路径改为 `@opencode/ai/effect`：

```ts
// v2 常规脚本与 async/await 调用（Promise API）
import { ai, tool } from "@opencode/ai"

// v2 Effect / Stream 编排调用（Effect API）
import { ai, AI, ToolFailure } from "@opencode/ai/effect"
```

- **关联移除项**：
  - `v2.2.1` 移除了 `fal`、`black-forest-labs`、`replicate`、`stability` 四个 provider 入口；5 个旧扁平入口改为嵌套路径（例如 `./providers/amazon-bedrock-mantle` → `./providers/amazon-bedrock/mantle`，`./providers/google-vertex-chat` / `-interactions` / `-mistral` / `-responses` → `./providers/google-vertex/chat` 等）。
  - `v2.2.7` 移除了 `ImageResponse.image`，请改读 `response.images[0]`。

### 3. `plugin.use` 企业策略改为严格来源校验（`v2.5.0`）

如果你在组织或项目策略中使用 `policies` 里的 `plugin.use` 管控插件安装，`v2.5.0` 的校验逻辑明显收紧：

- **按实际安装目标校验**：不再只匹配表面写法，而是调用 `Npm.installs` 解析 npm 实际会安装的来源。
- **Git / URL 插件必须精确放行**：带协议 scheme 的来源（如 `github:acme/plugin`、`git+https://...`）不再匹配类似 `allow acme-*` 的通配符；除非配置精确来源的 `allow` 规则或裸 `*`，否则在 `deny *` 策略下会被直接拦截。
- **别名还原为真实包名**：形如 `x@npm:pkg` 的别名会按真实包名 `pkg` 校验。
- **无法解析的声明一律拦截**：只要策略中存在任意一条 `plugin.use` 的 `deny` 规则，npm 无法解析的插件 spec 都会被直接拒绝。

### 4. 远程 MCP 默认跨目录共享单连接，需要隔离请设 `pool: false`（`v2.5.0`）

- **新默认行为**：在 `v2.5.0+` 中，所有 `type: "remote"` 的 MCP 服务器默认开启连接池（`pool` 默认为 `true`）。只要服务器支持 `2026-07-28` 协议（`protocol` 默认为 `"auto"`，协商失败会自动降级为独立连接）、未配置 `identity` 且多目录配置完全一致，就会跨目录复用同一条连接。
- **如何关闭共享**：如果某个远程 MCP 依赖每个项目目录独立的会话状态或上下文，请在该服务器配置中显式加上 `"pool": false`：

```json
{
  "mcp": {
    "servers": {
      "stateful-remote-mcp": {
        "type": "remote",
        "url": "https://mcp.example.com/sse",
        "pool": false
      }
    }
  }
}
```

- **本地 MCP 相反**：`type: "local"` 的本地 MCP 服务器 `pool` 默认仍为 `false`；如果你希望多个目录共享同一个本地进程（需设置固定 `cwd` 且支持 `2026-07-28` 协议），可主动设置 `"pool": true`。

### 5. 超时 Shell 自动转后台，且前台 `timeout: 0` 含义改变（`v2.3.1`）

- **超时不再强杀**：前台执行的 `shell` 命令在超时（默认 `120000` 毫秒，即 120 秒）后，不再直接杀掉进程，而是自动转入后台继续跑，结束后再把输出推送回会话。旧开关 `shell_timeout_background` 已移除（旧配置里留着也不会报错）。
- **避坑 `timeout: 0`**：如果你或自定义提示词/脚本以前习惯给前台 `shell` 传 `timeout: 0` 想让它「无限同步死等」，现在这一行为已变更——前台传 `timeout: 0` 会回退为**默认 120 秒超时**，到期后照样转后台！后台命令（`background: true`）如果显式指定 `timeout`，到期后则会被**停止**。
- **自动化脚本例外**：在 `/automation` 的 Code Mode 脚本中调用 `shell` 时，超时仍会直接停止进程并让当次运行报错（因为后台执行没有交互会话可回传）。
- **其他 Shell 细节**：对旧名称 `bash` 工具的调用会自动映射到 `shell`（若插件注册了同名 `bash` 工具则优先走插件）；长输出截断时首尾均会保留，保存完整输出的文件字段已从 `outputPath` 更名为 `fullOutputPath`。

### 6. 默认开启后台上下文压缩，控成本可设 `compaction.background: false`（`v2.3.1`）

- **新默认行为**：`compaction.background` 默认已为 `true`。当对话接近自动压缩阈值时，OpenCode 会在后台提前总结历史上下文，让你下一次发消息不用卡着等压缩完成。旧配置 `experimental.background_compaction` 已移除。
- **Token 成本提醒**：后台提前写好的摘要如果因为你中途结束会话而最终没用上，**依然会消耗对应的模型 Token**。如果你跑短会话居多或对 Token 预算非常敏感，可以在 `opencode.json` 中显式关闭，并顺便用百分比配置压缩缓冲带：

```json
{
  "compaction": {
    "auto": true,
    "background": false, // 关闭后台预压缩，仅在真正触发压缩时生成摘要
    "buffer": "20%"      // v2.2.5+ 支持百分比：上下文用到 80% 时触发压缩
  }
}
```

### 7. 其他值得顺手核对的行为变化

| 变更项 | 引入版本 | 具体变化与应对 |
|-------|---------|---------------|
| 独立 `webfetch` 工具移除 | `v2.7.0` | 网页抓取统一走 Code Mode `fetch()`，仍由 `webfetch` 权限规则控制；内置 `explore` 已默认放行 `execute`，**自定义 Agent 若 `deny` 了 `execute` 需显式放行才能抓网页**（[#75741](https://github.com/anomalyco/opencode/pull/75741)、[#77063](https://github.com/anomalyco/opencode/pull/77063)） |
| 新增 `opencode_api` 权限 | `v2.7.0` | Code Mode 里 `fetch("opencode:///api/...")` 调 OpenCode 自身 API 改用 `opencode_api`（resource 形如 `POST /api/session`），不再借 `shell` 规则；内置 `plan` 默认 `deny`。收紧了 `shell` 或用 `*: deny` 自定义 Agent 的团队要补一条 `opencode_api` 规则（[#76081](https://github.com/anomalyco/opencode/pull/76081)、[#76688](https://github.com/anomalyco/opencode/pull/76688)） |
| 会话与 Worktree 工具开始权限断言 | `v2.7.0` | `opencode.session.create` / `prompt` / `rename` / `move` / `interrupt` 执行前都会 `permission.assert`（action 为下划线 ID，如 `opencode_session_prompt`），`worktree_create` 复用 `edit`。此前「写 `deny` 规则没反应」的现象已消失，但规则里的 action 必须写下划线名（[#77048](https://github.com/anomalyco/opencode/pull/77048)） |
| `opencode api` 非 TTY 不补尾换行 | `v2.7.0` | stdout 不是终端时按字节原样输出，不再追加 `\n`；靠管道末尾换行的脚本需自行补（[#75796](https://github.com/anomalyco/opencode/pull/75796)） |
| 一批实验开关转正并移除 | `v2.7.0` | `subagent_join`、`codemode_shell_timeout`、`opencode_api`、`compaction_jobs`、`litellm_gateways` 永久开启，`no_project` 被实验性 Desktop Home 文件夹设置取代；配置里残留的 `experimental.<flag>: false` 会被忽略（[#75744](https://github.com/anomalyco/opencode/pull/75744)、[#75716](https://github.com/anomalyco/opencode/pull/75716)） |
| MCP 事件监听支持轮询回退 | `v2.7.0` | 服务器只提供 `poll` 投递时，`/automation` 事件监听自动改走 `events/poll`；`list_mcp_events` 同时列出 `push` 与 `poll` 事件（[#75813](https://github.com/anomalyco/opencode/pull/75813)） |
| 实验性 `location.scratch` 端点移除 | `v2.7.0` | `POST /api/experimental/location/scratch` 与 SDK 的 `client.experimental.location.scratch` 已删除，仍在调用的脚本会收到 `404`（[#75716](https://github.com/anomalyco/opencode/pull/75716)） |
| Web 浏览器重新配对 | `v2.6.0` | 从 `v2.5.x` 升级后，原配对 Cookie 失效。在服务器上重新运行 `opencode pair`，按[远程模式教程](../5-advanced/09a-remote-basics)连接浏览器 |
| 代码自动化超时 | `v2.6.0` | 旧的 30 秒上限已取消。若程序依赖它自动停止，在[自动化任务](../3-workflow/05-automations)中显式设置 `"timeout": "30 seconds"` |
| Google AI 套餐 | `v2.6.5` | 未指定默认模型时，新会话优先使用可用的 Gemini Helium。若想保留其他模型，请检查[模型配置](../1-start/04-connect) |
| 会话分享下线 | `v1.19.1` | 会话分享服务已停用，旧分享链接、分享命令和通过分享 URL 导入会话不再可用 |
| GitHub Copilot Token | `v2.4.0` | 不再读取通用的 `GITHUB_TOKEN`，请改设 `COPILOT_GITHUB_TOKEN` 或通过 `/connect` 使用 OAuth 登录 |
| 生图工具更名 | `v2.4.0` | `experimental_image_generate` 更名为 `generate_image`；配置中的权限规则会自动映射，但旧版「总是允许」审批不会继承，会再询问一次 |
| `webfetch` 永久授权收窄 | `v2.4.2` | 选择「Always allow」现在仅授权当前站点，不再全局放行所有 URL（历史已保存授权保持不变） |
| TUI 默认主题焕新 | `v2.4.0` | `opencode` 主题切换为新版视觉；习惯旧配色可在 **Theme** 中切换为 `opencode-classic` |
| `CLAUDE.md` 回退恢复 | `v2.3.1` | 目录下没有 `AGENTS.md` 时会自动读取 `CLAUDE.md`（全局回退 `~/.claude/CLAUDE.md`）；不想加载可设环境变量 `OPENCODE_DISABLE_CLAUDE_CODE=1` 或 `OPENCODE_DISABLE_CLAUDE_CODE_PROMPT=1` |

---

## 升级后 3 分钟自检清单

升级完成后，花 3 分钟按下面三步跑完检查，确认工作环境已经完全就绪：

### 第 1 分钟：核验版本、后台服务与配置诊断

```bash
# 1. 确认已升级到 OpenCode 2.x（例如 2.6.6）
opencode --version

# 2. 检查 v2 统一后台服务状态
opencode service status

# 3. 查看规范化后的生效配置来源（被跳过的旧键不会出现在输出里），并查看服务日志目录以排查配置规范化诊断（configuration normalization diagnostic）
opencode debug config
opencode debug paths log
```

- [ ] `opencode --version` 输出 `2.6.6`（或最新 `2.x`）
- [ ] `opencode service status` 显示后台服务正常（如未运行可执行 `opencode service start`）
- [ ] `opencode debug config` 正常输出规范化后的生效配置来源（被跳过的旧键不会出现在输出里）；如需排查清理旧键，在 `opencode debug paths log` 对应的服务日志中查看 `configuration normalization diagnostic`

### 第 2 分钟：核验模型、插件与 MCP 状态

```bash
# 4. 检查模型列表（仅在配置文件中定义的 Ollama 等现在也会直接列出）
opencode models

# 5. 检查已安装插件与更新状态，确认没有失效的 v1 插件
opencode plugin list
opencode plugin check

# 6. 检查 MCP 服务器连接状态
opencode mcp list
```

- [ ] 常用 Provider 与模型正常显示；GitHub Copilot 用户已切换到 `COPILOT_GITHUB_TOKEN` 或 OAuth
- [ ] 旧版 v1 插件已升级至 v2 兼容版或移除；若启用了企业 `plugin.use` 策略，Git/URL 插件已配置精确允许规则
- [ ] MCP 服务器均处于可用状态；需要逐目录隔离状态的远程 MCP 已加上 `pool: false`

### 第 3 分钟：抽测历史会话与 v2 新特性

```bash
# 7. 确认 v1 历史会话完整保留
opencode session list
```

打开 TUI（运行 `opencode`）或 Desktop 应用：

- [ ] 随机打开一条 v1 历史会话，确认聊天记录完整可读
- [ ] 输入 `/models` 与 `/mcp`，确认交互面板与连接正常
- [ ] 按成本偏好确认是否需要设置 `compaction.background: false`，按视觉偏好决定使用新版 `opencode` 还是 `opencode-classic` 主题
- [ ] 顺手试一试 v2 新能力：输入 `/goal` 或 `/automation` 查看命令就绪状态，或在 Desktop 侧边栏体验内置浏览器与持久化终端

---

## 历史版本：从 OpenCode 0.x 迁移到 1.0

> 💡 **如果你的 OpenCode 版本已经是 1.0 以上，下面这部分历史迁移内容不用看。**

从 OpenCode 0.x 平滑升级到 1.0

### 版本概览

OpenCode 1.0 是 TUI 的完全重写版本。

从基于 Go + Bubbletea 的 TUI 迁移到内部框架 OpenTUI（Zig + SolidJS），解决了性能和功能问题。

新 TUI 工作方式与旧版相同，因为它连接到相同的 OpenCode 服务器。

### 升级方法

#### 自动升级

```bash
# 升级到 1.0
opencode upgrade 1.0.0

# 降级回 0.x
opencode upgrade 0.15.31
```

#### 手动升级

```bash
# npm
npm install -g opencode-ai

# Homebrew
brew upgrade opencode

# Scoop
scoop update opencode
```

> 注意：如果你使用的是旧版本，可能不会自动升级到 1.0。某些更老的版本会自动获取最新版。

### UX 变更

1. **会话历史更紧凑** - 只显示 edit 和 bash 工具的完整详情

2. **新增命令栏** - 按 `Ctrl+P` 在任何上下文中调出，查看所有可用操作

3. **新增会话侧边栏** - 可切换显示，包含有用信息

4. **移除部分功能** - 移除了一些不确定是否有人使用的功能。如果缺少重要功能，请提交 Issue

### Breaking Changes（0.x → 1.0）

#### 键绑定重命名

| 旧名称 | 新名称 |
|--------|--------|
| `messages_revert` | `messages_undo` |
| `switch_agent` | `agent_cycle` |
| `switch_agent_reverse` | `agent_cycle_reverse` |
| `switch_mode` | `agent_cycle` |
| `switch_mode_reverse` | `agent_cycle_reverse` |

#### 键绑定移除

以下键绑定已被移除：

- `messages_layout_toggle`
- `messages_next`
- `messages_previous`
- `file_diff_toggle`
- `file_search`
- `file_close`
- `file_list`
- `app_help`
- `project_init`
- `tool_details`
- `thinking_blocks`

如果你的配置中使用了这些键绑定，需要移除它们。

### 0.x → 1.0 迁移检查清单

#### 升级前

- [ ] 备份当前配置文件
- [ ] 记录当前使用的模型和设置
- [ ] 导出重要会话记录

#### 升级中

- [ ] 运行 `opencode upgrade 1.0.0`
- [ ] 检查键绑定配置，移除已废弃的绑定
- [ ] 更新重命名的键绑定

#### 升级后

- [ ] 验证 `opencode --version` 显示 1.x
- [ ] 测试模型连接 `/models`
- [ ] 测试基本对话功能
- [ ] 验证自定义 Agent 和 Skill
- [ ] 熟悉新的命令栏（Ctrl+P）

### 0.x 回滚方案

如果遇到问题需要回滚：

```bash
# 降级到 0.x
opencode upgrade 0.15.31
```

---

## 获取帮助

- [故障排除](./troubleshoot) - 故障排查
- [GitHub Issues](https://github.com/anomalyco/opencode/issues) - 报告问题

---

## 相关资源

- [OpenCode v2.6 更新日志](../changelog/v2.6) - 桌面端、Web 与插件迁移要求
- [OpenCode v2.5 更新日志](/changelog/v2.5) - 最新 v2.5.x 变更详情
- [OpenCode v1.19 更新日志](/changelog/v1.19) - 1.x 到 2.0 过渡版本说明
- [CLI 命令参考](./cli) - CLI 命令详解
- [OpenCode 配置详解](./config-ref) - 完整配置字段参考
- [键绑定参考](./keybinds) - 快捷键配置
- [上下文压缩详解](/5-advanced/20-compaction) - 后台压缩与缓冲区调优
- [MCP 基础与进阶](/5-advanced/07a-mcp-basics) - MCP 配置与连接池
- [插件开发入门](/5-advanced/12a-plugins-basics) - 插件体系说明
- [变更日志](https://github.com/anomalyco/opencode/releases) - 官方版本历史

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 1.x 升级命令按 `v1.19.6` 核对。下表保留 `v2.5.1` 的迁移依据，`v2.6` 新增行为按 `v2.6.6` 核对。

| 功能 / 变更点 | 文件路径 | 行号 |
|--------------|---------|------|
| 链接打开方式 | [`packages/desktop/features/browser/src/links.rs`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/features/browser/src/links.rs#L105-L117) | 105-117 |
| 远程 GUI 插件参数 | [`packages/protocol/src/groups/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/protocol/src/groups/plugin.ts#L24-L42) | 24-42 |
| MCP 配置层级 | [`packages/schema/src/config/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/schema/src/config/mcp.ts#L19-L22) | 19-22 |
| 同源 OAuth 请求头 | [`packages/core/src/mcp/oauth.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/mcp/oauth.ts#L67-L78) | 67-78 |
| Google AI 套餐默认模型 | [`packages/core/src/plugin/provider/google-ai-plan.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/plugin/provider/google-ai-plan.ts#L167-L171) | 167-171 |
| `opencode upgrade --major` CLI 参数与逻辑 | [`packages/opencode/src/cli/cmd/upgrade.ts` (`v1.19.6`)](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/cli/cmd/upgrade.ts#L22-L67) | 22-67 |
| 1.x/2.x 更新线隔离与各包管理器切换/回滚逻辑 | [`packages/opencode/src/installation/index.ts` (`v1.19.6`)](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/installation/index.ts#L46-L101) | 46-101, 188-220, 306-382 |
| TUI `/update` 弹窗与 2.0 升级目标选择 | [`packages/tui/src/component/dialog-update.tsx` (`v1.19.6`)](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/tui/src/component/dialog-update.tsx#L15-L76) | 15-76 |
| Desktop 后台下载 2.0 与 Restart / Upgrade on quit / Later 控制器 | [`packages/desktop/src/main/updater-controller.ts` (`v1.19.6`)](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/desktop/src/main/updater-controller.ts#L20-L108) | 20-108 |
| Desktop 2.0 升级卡片文案与数据保留提示 | [`packages/app/src/i18n/en.ts` (`v1.19.6`)](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/app/src/i18n/en.ts#L484-L498) | 484-498 |
| 数据库自动迁移与旧版 `auth.json` 凭证导入 | [`packages/core/src/database/migration.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/database/migration.ts#L41-L70) | 41-70 |
| v1 配置向 v2 自动规范化与废弃键诊断 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L46-L220) | 46-220, 395-447 |
| v2 插件模块导出契约与 `plugin.use` 严格来源校验 | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/module.ts#L47-L110) | 47-110 |
| TUI 插件 OpenTUI `>=0.8.0` 依赖要求 | [`packages/plugin/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/package.json#L52-L60) | 52-60 |
| `@opencode/ai` Promise 根导出与 `@opencode/ai/effect` 独立入口 | [`packages/ai/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/index.ts#L59-L80) / [`packages/ai/src/effect.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/effect.ts#L1-L39) | 59-80, 397-446 / 1-39 |
| 远程 MCP 默认共享连接与 `pool` 配置 Schema | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L26-L76) / [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L904-L913) | 26-76 / 904-913 |
| MCP 断线退避重试与 30 天工具列表缓存 | [`packages/core/src/mcp/resilience.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/resilience.ts#L24-L60) | 24-60 |
| Shell 超时转后台、前台 `timeout: 0` 回退 120s 与自动化例外 | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L79) | 33-79, 489-503, 686-715 |
| 默认后台压缩、`compaction.background` 与百分比 `buffer` | [`packages/schema/src/config/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/compaction.ts#L10-L27) / [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/compaction.ts#L278-L279) | 10-27 / 278, 367 |
| `/goal` 目标循环与上限保护常量 | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal.ts#L16-L42) | 16-42 |
| `/automation` 自动化配置开关与工具插件 | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L59-L62) / [`packages/core/src/tool/plugin/automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/automation.ts#L45-L64) | 59-62 / 45-64 |
| Subagent 默认后台并发执行与回传 | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/subagent.ts#L17-L58) | 17-58 |
| 生图 `generate_image`、视频 `generate_video` 与 Artifacts 工具 | [`packages/core/src/tool/plugin/image-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/image-generate.ts#L27-L51) / [`video-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/video-generate.ts#L25-L45) / [`artifact.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/artifact.ts#L192-L286) | 27-51 / 25-45 / 192-286 |
| 内置浏览器插件入口 | [`packages/plugin-browser/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin-browser/src/index.ts#L1-L13) | 1-13 |
| GitHub Copilot 仅读取 `COPILOT_GITHUB_TOKEN` | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/github-copilot.ts#L298-L303) | 298-303 |
| `webfetch` 站点级授权与 `CLAUDE.md` 回退发现 | [`packages/core/src/tool/plugin/webfetch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/webfetch.ts#L149-L155) / [`packages/core/src/instruction-discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/instruction-discovery.ts#L43-L129) | 149-155 / 43, 127-129 |
| v2 CLI 诊断与管理子命令定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L150-L563) | 150-563 |

**关键常量与默认值**：
- `DEFAULT_TIMEOUT_MS = 120000`（`shell.ts`）：前台 `shell` 默认超时为 120 秒，传 `0` 会回退该默认值
- `MAX_ROUNDS = 50` / `MAX_STALLS = 3` / `WAIT_LIMIT = Duration.minutes(30)`（`goal.ts`）：`/goal` 循环保护阈值
- `SAVED_TTL_MS = 30 * 24 * 60 * 60 * 1000`（`resilience.ts`）：MCP 工具列表本地缓存时长（30 天）
- `compaction.background = true`（`compaction.ts`）：默认开启后台上下文预压缩
- `RemoteConfig.pool = true` / `LocalConfig.pool = false`（`mcp.ts` / `mcp/index.ts`）：远程与本地 MCP 默认连接池策略

</details>
