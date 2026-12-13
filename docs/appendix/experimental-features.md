---
title: 实验性功能汇总
description: OpenCode 实验性功能的完整列表、启用方式和使用场景
---

# 实验性功能汇总

> 对齐 OpenCode `v2.5.1`：`v2` 的实验功能由 `OPENCODE_FLAGS` 和 `opencode.json` 的 `experimental` 字段控制。本页汇总全部特性开关、其他实验配置，以及 v1 实验项的去向。

## 什么是实验性功能？

`v2.5.1` 的 `experimental` 字段里有两类东西：

1. **特性开关**：注册表里一共 22 个，每个都能用环境变量 `OPENCODE_FLAGS` 控制。写配置文件时，除 `rich_media` 外都可以用 `experimental.<开关名>`；`rich_media` 只认 `cli.json`，见下文。本地和 dev 构建默认开启，正式版默认关闭。
2. **其他实验配置**：`image_generate`、`video_generate`、`subagent_depth` 这类设置项，不是开关，跟构建渠道无关。

实验功能可能不完善，接口也可能随版本调整。启用原则：

- 按需启用，不需要全开
- 遇到问题先关掉对应开关
- 关注[更新日志](../changelog/)了解变化

---

## 快速启用

### 方式一：环境变量 `OPENCODE_FLAGS`

```bash
# macOS / Linux：添加到 ~/.zshrc 或 ~/.bashrc

# 开启一个开关
export OPENCODE_FLAGS=artifacts

# 多个用逗号分隔，-开关名 表示关闭
export OPENCODE_FLAGS=artifacts,rich_media,-media_blob

# 开启除 opt-in 之外的全部开关，再用 -开关名 排除个别
export OPENCODE_FLAGS=all,-media_blob

# 然后重新加载
source ~/.zshrc
```

::: tip 环境变量要出现在服务器进程里
服务端的开关由服务器进程读取。后台服务还没启动时，`OPENCODE_FLAGS=artifacts opencode` 会把它带给新拉起的服务；后台服务已经在运行时，这样写不会生效。这时可以带着它重启服务（`OPENCODE_FLAGS=artifacts opencode service restart`），或者用 `opencode service set env OPENCODE_FLAGS artifacts` 写进服务配置再重启。嫌麻烦就直接写配置文件。
:::

### 方式二：`opencode.json` 的 `experimental`

```jsonc
{
  "experimental": {
    "artifacts": true,
    "media_blob": false
  }
}
```

`OPENCODE_FLAGS` 的优先级高于配置文件：同一个开关两边都写了，听环境变量的。

---

## 开关优先级与默认值

一个开关最终开不开，按下面的顺序决定：

| 优先级 | 来源 | 说明 |
|--------|------|------|
| 1 | `OPENCODE_FLAGS` | `开关名` 或 `-开关名`，然后是 `all` |
| 2 | `experimental.<开关名>` | 取优先级最高、且设置了 `experimental` 的那份配置 |
| 3 | `experimental.all_flags: true` | 等同 `OPENCODE_FLAGS=all`；设为 `false` 不会关闭任何开关 |
| 4 | 构建默认值 | 本地和 dev 构建开启，正式版关闭 |

三条例外：

- **opt-in 开关**：`todo`、`env_secrets`、`model_speeds` 不吃 `all` 和 `all_flags`，必须在 `OPENCODE_FLAGS` 或 `experimental.<开关名>` 里点名。
- **仅本地构建**：`opencode_api` 在正式版里无论怎么设都是关闭的。
- **TUI 界面类开关**：`rich_media` 由 TUI 自己读取，只看 `OPENCODE_FLAGS` 和 `cli.json` 的 `experimental`，不看 `opencode.json`。`cli.json` 里的 `all_flags` 和 TUI 自己的构建渠道同样参与解析，所以 TUI 和服务端的开关状态可以不一样。

---

## 实验性功能列表

### 特性开关完整列表（22 个）

| 开关 | 说明 | 备注 |
|------|------|------|
| `artifacts` | 开启交互式 Artifacts，由可插拔的 Provider 托管静态产物，提供 `artifact_create`、`artifact_read`、`artifact_update`、`artifact_delete` | |
| `rich_media` | TUI 内联播放视频、全屏媒体查看器、画中画，并可在提示词里附加视频 | TUI 侧读取，只认 `OPENCODE_FLAGS` 和 `cli.json` |
| `mcp_apps` | 在桌面端展示 MCP Apps（`io.modelcontextprotocol/ui` 扩展）的交互视图 | |
| `mcp_skills` | 加载 MCP 服务器提供的 Skill（`io.modelcontextprotocol/skills` 扩展），命名为 `<server>:<skill>` | |
| `identities` | 允许 Provider 和远程 MCP 通过顶层 `identities` 使用企业登录（OIDC）或令牌命令 | |
| `home_memory` | 给会话一个跨项目的全局 `memory/`、`docs/`、`scripts/` 工作区，由每日维护会话整理 | |
| `project_overlay` | 从 `~/.config/opencode/project/<project-id>/` 加载个人项目覆盖配置，优先级高于仓库自己的 `.opencode` | |
| `machines` | 让工具路径指向另一台机器，例如 `gpu:/work/train.py` | `opencode machine` 需要它 |
| `full_codemode` | 开启完整版 Code Mode | |
| `codemode_repl` | Code Mode 的顶层声明在同一会话的多次 `execute` 之间保留，持久化到 SQLite | 需要 `full_codemode` |
| `codemode_agents` | 让 Code Mode 脚本用 `agent()` 启动子代理、用 `llm()` 发起单次模型调用 | |
| `sqlite_fts` | 后台为会话标题和消息建立 SQLite 全文索引，并启用 `opencode.session.search` 和 `opencode.session.read` 工具 | 索引建成后会持续维护，关掉开关也不会停 |
| `compaction_jobs` | 在压缩检查点里列出会话的子代理和后台任务，压缩之后还能继续跟进 | |
| `console_watches` | 通过 OpenCode Console 监听 Slack 线程、GitHub PR、Issue、提交、Actions 和 MCP 事件，有变化时唤醒会话 | |
| `model_promotions` | 把 models.dev 里的模型促销信息（限时免费或打折）传给模型选择器展示 | |
| `model_speeds` | 把模型的快慢服务档位（fast、flex 等）合并成同一个模型的「速度」选项 | opt-in |
| `litellm` | 在 `/connect` 里提供 LiteLLM，并加载它允许的模型 | |
| `media_blob` | 新会话的媒体存进去重的 blob 表，不再内联在每条消息里 | |
| `browser_stream_tunnel` | 远程桌面浏览器的流量改用一条预热的 WebSocket 传输 | |
| `todo` | 启用实验性 `todowrite` 工具 | opt-in |
| `env_secrets` | 只写的环境密钥存储：注入 shell 命令，并从工具输出里抹掉，提供 `request_secret` 工具 | opt-in |
| `opencode_api` | 让 Code Mode 脚本用 `fetch("opencode:///api/...")` 调用 OpenCode HTTP API | 仅本地和 dev 构建 |

服务器会通过 `GET /api/experimental/flag` 向客户端报告 `full_codemode`、`mcp_apps`、`env_secrets` 三个开关的状态，可以用 `opencode api get /api/experimental/flag` 查看。

### 🎨 rich_media：TUI 富媒体

TUI 内联播放视频、全屏媒体查看器、画中画，以及「在提示词里附加视频」，都由 `rich_media` 控制。它是 TUI 界面类开关，要写在 `cli.json` 里，或者用环境变量。`cli.json` 的 `experimental.all_flags: true` 对它同样生效：

```jsonc
// ~/.config/opencode/cli.json
{
  "experimental": {
    "rich_media": true
  }
}
```

```bash
OPENCODE_FLAGS=rich_media opencode
```

TUI 的 DevTools 栏里有 Experiments 面板可以点选。如果 `OPENCODE_FLAGS` 已经设置了这个开关，面板里改不动它。看图、贴图、视频查看器的用法见[2.1d 多模态对话与交互式发布](../2-daily/01d-images)。

### 🖼️ image_generate 与 video_generate：原生生图和视频

这两个不是开关，而是工具的配置项。只要连接的 Provider 里有生图或视频模型，`generate_image` 和 `generate_video` 就会默认提供。

```jsonc
// opencode.json
{
  "experimental": {
    "image_generate": { "model": "google/gemini-3-pro-image" },
    "video_generate": true
  }
}
```

| 取值 | 效果 |
|------|------|
| `true` 或不写 | 有对应模型时提供工具，模型由 Agent 选 |
| `{ "model": "providerID/modelID" }` | 指定默认模型，Agent 没选模型时用它；模型不可用时回退为自动选择 |
| `false` | 关闭工具（仍然生效；源码注释说明官方支持的关闭方式是权限规则） |

详细用法见[2.1d 多模态对话与交互式发布](../2-daily/01d-images)。

### 🧩 artifacts：交互式 Artifacts

正式版默认关闭，需要显式开启：

```jsonc
// opencode.json
{
  "experimental": {
    "artifacts": true
  }
}
```

```bash
OPENCODE_FLAGS=artifacts opencode
```

开启后 Agent 可以把 HTML 和静态文件发布成可预览的页面。详见[2.1d 多模态对话与交互式发布](../2-daily/01d-images)。

### 🌐 网络搜索（已转正）

`websearch` 工具默认注册，不需要任何开关。内置提供商有 `exa`、`firecrawl`、`parallel`、`tavily`、`tinyfish`，用顶层 `websearch` 选择：

```jsonc
// opencode.json
{
  "websearch": { "provider": "exa" }
}
```

| 取值 | 效果 |
|------|------|
| `{ "provider": "exa" }` | 固定用某个提供商 |
| `{ "provider": "random" }` | 随机选一个，被限流后切换 |
| `false` | 关闭网络搜索 |
| 不写 | 第一次搜索时询问：允许（之后随机选提供商）、另选提供商或关闭 |

提供商的 Key 通过各自的环境变量设置，例如 Exa 用 `EXA_API_KEY`。

### 🤖 subagent_depth：子代理嵌套深度

子代理默认就在后台运行，不需要开关。能嵌套几层由 `experimental.subagent_depth` 决定，默认 `1`，也就是主 Agent 可以启动一层子代理，子代理不能再派生子代理：

```jsonc
{
  "experimental": {
    "subagent_depth": 2
  }
}
```

达到上限时 `subagent` 工具直接报错 `Subagent depth limit reached`，不会悄悄降级。调大之前先确认权限边界和任务成本。后台并发的用法见[3.4 目标驱动与后台并发](../3-workflow/04-goal-mode)。

### ⏰ 自动化（已转正）

Automations 不再是实验项。它由顶层 `automations` 控制，默认开启：

```jsonc
{
  "automations": false
}
```

再写 `experimental.automations` 或 `experimental.schedules` 会被提示已移除。定时、Cron 和 MCP 事件的用法见[3.5 自动化任务](../3-workflow/05-automations)。

### 🌳 Git Worktree（已转正）

Worktree 支持不需要开关：TUI 的 `/worktrees`（命令面板里显示为 Manage workspaces，打开的是 worktree 选择对话框）、`opencode run --worktree[=名字]`、Agent 的 `worktree_create`、`worktree_list`、`worktree_remove` 工具都直接可用。顶层 `worktree.directory` 指定新 worktree 的父目录：

```jsonc
{
  "worktree": { "directory": "../.worktrees" }
}
```

完整流程见[5.25 Git Worktree](../5-advanced/25-git-worktree)。

### 🧰 Code Mode（已转正）

MCP 工具默认通过 Code Mode 的 `execute` 调用，不需要开关，按服务器设 `"codemode": false` 可以改回直接暴露。想要更多能力再开对应的开关：`full_codemode`、`codemode_repl`、`codemode_agents`。详见[5.7b MCP 进阶](../5-advanced/07b-mcp-advanced)。

---

## opencode.json 中的 experimental 配置

除了特性开关，`experimental` 下还有这些设置项：

| 字段 | 类型 | 说明 | 默认值 |
|------|------|------|--------|
| `all_flags` | boolean | 开启除 opt-in 之外的全部开关，等同 `OPENCODE_FLAGS=all`；单项配置优先于它 | 未设置（沿用构建默认值） |
| `image_generate` | boolean 或 `{ model }` | 原生生图工具的配置，见上文 | 自动 |
| `video_generate` | boolean 或 `{ model }` | 原生视频生成工具的配置，见上文 | 自动 |
| `subagent_depth` | 非负整数 | 子代理最大嵌套深度 | `1` |
| `part_rows` | boolean | 每个助手 part 单独写入一行 `session_part`，而不是每次事件整条消息重写 | `true` |
| `location_idle_timeout` | 时长字符串 或 `false` | 目录多久没有会话活动后卸载对应服务；`false` 表示永不卸载 | `"60 minutes"` |
| `machine_relays` | URL 数组 或 `false` | 远程机器连接使用的 Iroh relay 地址；`false` 或 `[]` 关闭 relay，只走直连。重启服务后生效 | 公共 relay |

仍然能解析、但已经不起作用的字段：

| 字段 | 状态 |
|------|------|
| `portable_shell_scanner` | 已废弃：内置的 shell 权限扫描器始终启用 |
| `codemode_vm` | 已废弃：Code Mode 始终在 VM 上运行 |
| `policies` | 已废弃：改用顶层 `policies`，旧值会自动合并进去 |

---

## v1 实验项去哪了

旧教程里的这些写法在 `v2.5.1` 已经不适用。环境变量那一列的变量都已经没有代码读取，设置了也不会生效。唯一例外是桌面端的 WSL 启动脚本仍会导出 `OPENCODE_EXPERIMENTAL_DISABLE_FILEWATCHER`，那只是遗留写法，同样没人读。

### 环境变量

| v1 写法 | v2.5.1 状态 | 现在怎么写 |
|---------|-------------|-----------|
| `OPENCODE_EXPERIMENTAL=true` | 不再读取 | `OPENCODE_FLAGS=all` 或 `"experimental": { "all_flags": true }` |
| `OPENCODE_EXPERIMENTAL_WORKSPACES=1`、`/workspaces` | 不再读取，也没有这个命令 | `/worktrees`、`opencode run --worktree[=名字]`、顶层 `worktree.directory` |
| `OPENCODE_EXPERIMENTAL_PLAN_MODE`、`plan_exit` 工具 | 开关和工具都不存在 | 内置了只读的 Plan Agent，不需要开关，手动切换即可。退出 Plan 模式同样是手动切换 Agent |
| `OPENCODE_EXPERIMENTAL_LSP_TOOL`、`OPENCODE_EXPERIMENTAL_LSP_TY` | 不再读取，`v2.5.1` 没有 LSP 工具 | 无替代 |
| `OPENCODE_ENABLE_EXA` | 不再读取 | `websearch` 默认可用，用顶层 `websearch` 选提供商 |
| `OPENCODE_EXPERIMENTAL_CODE_MODE` | 不再读取，Code Mode 默认启用 | `full_codemode`、`codemode_repl`、`codemode_agents` |
| `OPENCODE_EXPERIMENTAL_BACKGROUND_SUBAGENTS` | 不再读取，子代理默认后台运行 | `experimental.subagent_depth` |
| `OPENCODE_EXPERIMENTAL_OXFMT` | 不再读取，oxfmt 已是内置格式化器 | 项目 `package.json` 里有 `oxfmt` 依赖就生效；顶层 `formatter` 可覆盖 |
| `OPENCODE_EXPERIMENTAL_FILEWATCHER`、`OPENCODE_EXPERIMENTAL_DISABLE_FILEWATCHER` | 不再读取 | `OPENCODE_FILEWATCHER_DISABLE=1` 关闭监听（旧名 `OPENCODE_DISABLE_FILEWATCHER` 仍可用，取值 `1` 或 `true`）；`watcher.ignore` 忽略路径 |
| `OPENCODE_EXPERIMENTAL_BASH_DEFAULT_TIMEOUT_MS` | 不再读取 | `shell` 工具的 `timeout` 参数，默认 120000 毫秒 |
| `OPENCODE_EXPERIMENTAL_OUTPUT_TOKEN_MAX`、`OPENCODE_EXPERIMENTAL_ICON_DISCOVERY` | 不再读取 | 无替代 |
| `OPENCODE_EXPERIMENTAL_MARKDOWN` | 不再读取 | `cli.json` 的 `session.markdown`：`"rendered"` 或 `"source"` |
| `OPENCODE_EXPERIMENTAL_DISABLE_COPY_ON_SELECT` | 不再读取 | `cli.json` 的 `terminal.copy: "manual"` |

### 配置字段

| v1 写法 | v2.5.1 状态 | 现在怎么写 |
|---------|-------------|-----------|
| `experimental.automations`、`experimental.schedules` | 已移除，加载时提示改用顶层配置 | 顶层 `automations` |
| `experimental.mcp_timeout` | 自动迁移 | `mcp.timeout.catalog` 和 `mcp.timeout.execution` |
| `experimental.policies` | 已废弃，自动合并 | 顶层 `policies` |
| 顶层 `subagent_depth` | 加载时跳过 | `experimental.subagent_depth` |
| `experimental.batch_tool`、`experimental.primary_tools`、`experimental.continue_loop_on_deny` | 加载时跳过 | 无替代 |
| `experimental.openTelemetry` | 加载时跳过 | 环境变量 `OTEL_EXPORTER_OTLP_ENDPOINT`、`OTEL_EXPORTER_OTLP_HEADERS` |
| `experimental.disable_paste_summary` | 加载时跳过 | `cli.json` 的 `prompt.paste: "full"` |

### TUI 自己的实验项

`cli.json` 的 `experimental` 里还有几个 TUI 专属的实验项，和 `opencode.json` 的开关互不相干：

| 字段 | 说明 | 默认值 |
|------|------|--------|
| `new-designs` | 预览新的 TUI 设计 | 开启 |
| `session-find` | 用 `/find` 搜索当前会话的消息 | 关闭 |
| `client-mcp` | 让 Agent 在这个 TUI 里打开终端（需要服务端支持） | 关闭 |

---

## 完整配置示例

### 环境变量

```bash
# ═══════════════════════════════════════════════════════════════
# OpenCode v2.5.1 特性开关
# 添加到 ~/.zshrc 或 ~/.bashrc，然后 source 一下
# ═══════════════════════════════════════════════════════════════

# 方式 A：开启除 opt-in 之外的全部开关，再排除个别
# export OPENCODE_FLAGS=all,-media_blob

# 方式 B：按需点名
export OPENCODE_FLAGS=artifacts,rich_media

# opt-in 开关不会被 all 带上，必须点名
# export OPENCODE_FLAGS=todo            # 实验性 todowrite 工具
# export OPENCODE_FLAGS=env_secrets     # 只写的环境密钥
```

### 配置文件

```jsonc
// opencode.json
{
  "experimental": {
    "artifacts": true,
    "image_generate": { "model": "google/gemini-3-pro-image" },
    "subagent_depth": 1
  },
  "websearch": { "provider": "exa" },
  "worktree": { "directory": "../.worktrees" },
  "automations": true
}
```

---

## 常见问题

### 启用后没有效果？

1. **确认写对了开关名**：`OPENCODE_FLAGS` 里用英文逗号分隔，关闭要加 `-` 前缀。
2. **opt-in 开关不吃 `all`**：`todo`、`env_secrets`、`model_speeds` 要单独点名。
3. **正式版里 `opencode_api` 不可用**：它只在本地和 dev 构建生效。
4. **TUI 界面类开关要写对地方**：`rich_media` 看 `OPENCODE_FLAGS` 和 `cli.json`，写在 `opencode.json` 里不生效。
5. **确认已重启 OpenCode**：环境变量在进程启动时读取。改了配置文件可以运行 `opencode reload`。
6. **服务端开关没传给后台服务**：后台服务已经在运行时，命令行前缀的 `OPENCODE_FLAGS` 不会生效。带上它执行 `opencode service restart`，或者改用 `opencode service set env OPENCODE_FLAGS ...` 或配置文件。
7. **确认变量已设置**：

   ```bash
   env | grep OPENCODE
   ```

### 如何关闭某个功能？

在 `OPENCODE_FLAGS` 里用 `-开关名`，或在配置里设为 `false`：

```bash
export OPENCODE_FLAGS=all,-media_blob
```

```jsonc
{ "experimental": { "media_blob": false } }
```

同一个开关被 `OPENCODE_FLAGS` 设置后，配置文件改不动它，TUI 的 Experiments 面板也会提示这一点。

### 功能不稳定？

实验功能可能存在问题：

- 查看[更新日志](../changelog/)了解最新变化
- 遇到问题先关闭对应的开关
- 在 [GitHub Issues](https://github.com/anomalyco/opencode/issues) 反馈

---

## 相关资源

- [CLI 命令参考](./cli) - 命令、选项与环境变量的完整列表
- [配置选项参考](./config-ref) - opencode.json 配置详解
- [更新日志](../changelog/) - 了解功能变化

## 源码参考

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 行为 | 源码 | 行号 |
|------|------|------|
| 特性开关注册表（22 个）、opt-in 与仅本地构建清单 | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/flag.ts#L3-L59) | 3-59 |
| 开关解析：`OPENCODE_FLAGS`、`experimental.<开关>`、`all_flags`、构建默认值 | [`packages/core/src/flag/resolve.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/flag/resolve.ts#L13-L66) | 13-66 |
| `OPENCODE_FLAGS` 取自服务器进程的环境变量 | [`packages/core/src/flag/resolve.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/flag/resolve.ts#L17-L19) | 17-19 |
| 新拉起的后台服务继承当前环境变量，已运行的服务不会 | [`packages/client/src/service-contender.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/service-contender.ts#L19-L29) | 19-29 |
| 后台服务启动时注入 `service set env` 保存的环境变量 | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L79-L80) | 79-80 |
| 开关服务与配置变更后重新解析 | [`packages/core/src/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/flag.ts#L29-L56) | 29-56 |
| `experimental` 字段 Schema：`all_flags`、各开关、生图与视频、`subagent_depth`、`location_idle_timeout`、`machine_relays` | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/experimental.ts#L10-L63) | 10-63 |
| `machine_relays`、已废弃的 `policies` | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/experimental.ts#L64-L79) | 64-79 |
| 已废弃字段：`portable_shell_scanner`、`codemode_vm` | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/experimental.ts#L11-L16) | 11-16 |
| 顶层 `automations` 默认开启 | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L59-L62) | 59-62 |
| 顶层 `websearch`、`worktree`、`identities` | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L108-L124) | 108-124 |
| 旧字段清单：`batch_tool`、`openTelemetry` 等被跳过 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L46-L56) | 46-56 |
| `experimental.mcp_timeout` 迁移到 `mcp.timeout` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L277-L289) | 277-289 |
| `experimental.policies` 合并进顶层 `policies` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L451-L494) | 451-494 |
| `experimental.automations`、`schedules` 标记为已移除 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L496-L527) | 496-527 |
| MCP 超时字段 `catalog`、`execution` | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L7-L17) | 7-17 |
| 顶层 `websearch` 映射为默认提供商 | [`packages/core/src/config/plugin/observers.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/observers.ts#L114-L123) | 114-123 |
| `websearch` 工具默认注册、首次搜索时选提供商 | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/websearch.ts#L37-L140) | 37-140 |
| 内置搜索提供商列表 | [`packages/core/src/plugin/websearch/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/index.ts#L1-L13) | 1-13 |
| 搜索提供商的环境变量 | [`exa.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/exa.ts#L15-L17) / [`firecrawl.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/firecrawl.ts#L31-L33) / [`parallel.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/parallel.ts#L30-L32) / [`tavily.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/tavily.ts#L22-L24) / [`tinyfish.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/tinyfish.ts#L29-L31) | 15-17, 31-33, 30-32, 22-24, 29-31 |
| TUI 自己读取 `OPENCODE_FLAGS` 和 `cli.json`，不看 `opencode.json` | [`packages/tui/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/flag.ts#L7-L29) | 7-29 |
| `cli.json` 的路径 | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L31-L34) | 31-34 |
| `cli.json` 的 `experimental` 字段与 `rich_media` 的 TUI 实验项 | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L254-L256) | 254-256 |
| TUI 专属实验项 `new-designs`、`session-find`、`client-mcp` | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L418-L434) | 418-434 |
| Experiments 面板的条目与写入 | [`packages/tui/src/component/dialog-experiments.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-experiments.tsx#L27-L93) | 27-93 |
| DevTools 栏的显示条件 | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L507) | 507 |
| `terminal.title`、`terminal.copy`、`prompt.paste` | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L132-L155) | 132-155 |
| `session.markdown` | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L181-L183) | 181-183 |
| Artifacts 工具受 `artifacts` 开关控制 | [`packages/core/src/tool/plugin/artifact.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/artifact.ts#L85-L86) / [`204-292`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/artifact.ts#L204-L292) | 85-86, 204-292 |
| `generate_image` 默认开启、读取 `experimental.image_generate` | [`packages/core/src/tool/plugin/image-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/image-generate.ts#L237-L252) / [`406-L416`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/image-generate.ts#L406-L416) | 237-252, 406-416 |
| `generate_video` 默认开启、读取 `experimental.video_generate` | [`packages/core/src/tool/plugin/video-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/video-generate.ts#L314-L319) / [`499-L508`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/video-generate.ts#L499-L508) | 314-319, 499-508 |
| `todowrite` 工具受 `todo` 开关控制 | [`packages/core/src/tool/plugin/todo.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/todo.ts#L42-L56) | 42-56 |
| `request_secret` 与环境密钥受 `env_secrets` 控制 | [`packages/core/src/tool/plugin/env-secret.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/env-secret.ts#L46-L60) / [`96-L97`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/env-secret.ts#L96-L97) | 46-60, 96-97 |
| 会话全文搜索工具受 `sqlite_fts` 控制 | [`packages/core/src/tool/plugin/session-search.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/session-search.ts#L53-L76) | 53-76 |
| 子代理默认后台运行 | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/subagent.ts#L17-L57) | 17-57 |
| 子代理深度上限报错、`subagent_depth` 默认 `1` | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/subagent.ts#L89-L97) / [`packages/core/src/session/subagent-depth.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/subagent-depth.ts#L8-L21) | 89-97, 8-21 |
| 自动化工具读取顶层 `automations` | [`packages/core/src/tool/plugin/automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/automation.ts#L46-L63) | 46-63 |
| 内置 Agent：默认主 Agent 是 Build | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/agent.ts#L52-L118) | 52-118 |
| 内置只读 Plan Agent：`edit` 默认拒绝，计划文件只能写到 `~/.opencode/plan/` | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L11-L48) | 11-48 |
| Plan 作为内置插件注册 | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/internal.ts#L224) | 224 |
| `cli.json` 的 `all_flags` 对 TUI 开关同样生效 | [`packages/tui/test/component/dialog-experiments.test.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/test/component/dialog-experiments.test.tsx#L18-L31) | 18-31 |
| TUI 的 `/worktrees` 命令 | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L713-L722) | 713-722 |
| `worktree_create`、`worktree_list`、`worktree_remove` 工具 | [`packages/core/src/tool/plugin/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/opencode.ts#L188-L220) | 188-220 |
| `opencode run --worktree[=name]` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L442-L445) | 442-445 |
| 顶层 `worktree.directory` | [`packages/schema/src/config/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/worktree.ts#L5-L9) | 5-9 |
| MCP 工具默认走 Code Mode | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L34-L36) | 34-36 |
| `codemode_agents` 开关 | [`packages/core/src/tool/plugin/codemode-agents.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/codemode-agents.ts#L53-L58) | 53-58 |
| oxfmt 是内置格式化器 | [`packages/core/src/formatter/builtins.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/formatter/builtins.ts#L92-L104) | 92-104, 217-220 |
| `shell` 工具默认超时 120 秒 | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L34) / [`72-74`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L72-L74) | 33-34, 72-74 |
| 文件监听的环境变量 | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L144-L150) | 144-150 |
| `watcher.ignore` | [`packages/schema/src/config/watcher.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/watcher.ts#L6-L8) | 6-8 |
| LSP 运行时尚不存在的 TODO | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/edit.ts#L274) / [`packages/core/src/file-mutation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-mutation.ts#L191) | 274, 191 |
| OTLP 端点与请求头 | [`packages/util/src/observability.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability.ts#L20-L49) | 20-49 |
| 各开关的使用处：`home_memory`、`litellm`、`mcp_skills`、`mcp_apps`、`media_blob`、`machines` | [`home-memory.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/home-memory.ts#L71-L74) / [`litellm.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/litellm.ts#L161-L164) / [`mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L442-L444) / [`session/blob.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/blob.ts#L262-L272) / [`tool/plugin/machine.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/machine.ts#L51) | 71-74, 161-164, 442-444, 262-272, 51 |
| WSL 启动脚本仍导出旧的 `OPENCODE_EXPERIMENTAL_DISABLE_FILEWATCHER`（无读取方） | [`packages/gui-plugins/src/wsl/sidecar.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/wsl/sidecar.ts#L42) | 42 |
