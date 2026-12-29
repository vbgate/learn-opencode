---
title: "opencode.json 与 cli.json 配置详解（OpenCode v2 完整字段速查）"
description: "OpenCode v2 配置文件完全参考手册：opencode.json 主配置与 cli.json 终端配置全字段速查，涵盖模型接入、MCP 服务器、权限策略、自定义网关发现与 v1 兼容迁移对照。"
---

# OpenCode 配置详解

> 本文档对齐 **OpenCode `v2.6.3`** 源码，完整覆盖服务端/项目主配置 `opencode.json`（支持 `.jsonc`）与终端/TUI 全局偏好配置 `~/.config/opencode/cli.json`。
>
> 两类配置文件均支持保存后**热重载**，改完无需重启 OpenCode；需要强制重载时，可在 TUI 中运行 `/reload`，或在终端执行 `opencode reload`。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/appendix/config-ref-notes.mini.webp"
     alt="配置选项参考学霸笔记"
     data-zoom-src="/images/appendix/config-ref-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## 配置文件位置与优先级

OpenCode v2 将配置拆分为两套职责清晰的文件：

| 配置文件 | Schema 地址 | 作用域 | 用途 |
| --- | --- | --- | --- |
| `opencode.json` / `opencode.jsonc` | `https://opencode.ai/config.json` | 全局 + 项目逐层覆盖 + 受管策略 | 模型、Provider、Agent、权限、MCP、插件、压缩、自动化等服务端/项目配置 |
| `~/.config/opencode/cli.json` | `https://opencode.ai/v2/cli.json` | 仅全局（无项目级 `cli.json`） | 主题、快捷键、思考/工具折叠粒度、提醒音效、Diff 视图、标签栏等终端与 TUI 偏好 |

### 主配置 `opencode.json(c)` 加载优先级

按以下顺序加载，**优先级从低到高**（后者覆盖前者；同一目录同时存在 `.json` 和 `.jsonc` 时，先加载 `.json`，再加载 `.jsonc`）：

| 优先级 | 来源 | 说明 |
| --- | --- | --- |
| 1（最低） | Console 工作区配置 | 登录 OpenCode Console 后从 `GET /api/v2/config` 拉取的集成配置，只含白名单键（`providers`、`model`、`agents`、`mcp`、`policies` 等）；其携带的 `policies` 优先级仅次于受管策略 |
| 2 | 远程 `.well-known/opencode` | 通过已登录集成凭证获取的组织默认配置，刷新失败时保留上次缓存 |
| 3 | `~/.config/opencode/opencode.json(c)` | 全局用户配置（可通过 `OPENCODE_CONFIG_DIR` 覆盖全局配置目录） |
| 4 | 显式配置文件 | 通过环境变量 `OPENCODE_CONFIG`（或编程选项 `file`）指定的配置文件路径 |
| 5 | 逐层直接 `opencode.json(c)` | 从文件系统根向下查找到当前工作目录，越靠近当前目录越优先 |
| 6 | 逐层 `.opencode/opencode.json(c)` | 任何 `.opencode/` 目录内的配置均高于同级和上级的直接 `opencode.json(c)` |
| 7 | 个人项目覆盖目录（可选） | 开启 `experimental.project_overlay` 后读取 `~/.config/opencode/project/<project-id>/` |
| 8 | `OPENCODE_CONFIG_CONTENT` | 内联 JSON/JSONC 字符串环境变量 |
| 9（最高） | 受管配置：系统目录 / macOS MDM 偏好 / Windows Group Policy | 企业管理员下发，覆盖一切本地设置；三者之间 Group Policy 高于 MDM 偏好，MDM 偏好高于系统目录；其中的 `policies` 会优先锁定，项目文件无法绕过 |

**受管配置目录位置**：

| 平台 | 受管配置目录 | 平台专属来源 |
| --- | --- | --- |
| macOS | `/Library/Application Support/opencode` | MDM plist：`/Library/Managed Preferences/[<user>/]ai.opencode.managed.plist`，先找用户级再找机器级 |
| Windows | `<系统盘>\ProgramData\opencode`（固定跟随系统安装盘，不读取 `%ProgramData%` 环境变量防绕过） | Group Policy：注册表 `HKLM\SOFTWARE\Policies\opencode` 的 `Config` 字符串值（一段 JSON），按 64 位视图读取 |
| Linux | `/etc/opencode` | 无 |

Windows Group Policy 是 `v2.6.3` 新增的来源：Bun 构建通过 `advapi32.dll` 的 `RegGetValueW` 直接读注册表，Node 构建退回调用 `reg.exe`（非 ASCII 字符可能读不准）。指定自定义 system 目录（编程选项 `Config.Options.system`，布尔或目录路径）时只读那个目录，不再读 MDM 偏好和 Group Policy。

::: tip 变量替换与配置诊断
- 主配置文件支持 `{env:VAR}` 环境变量替换和 `{file:path}` 文件内容替换（支持 `~/` 与相对路径，缺失时替换为空字符串，不会导致整个配置加载失败）。
- 随时可在终端运行 `opencode debug config` 查看规范化后当前目录实际生效的配置来源（敏感值已自动脱敏）。
:::

---

## v2 原生顶层键名与 v1 自动兼容速查

OpenCode v2 内置了配置规范化器（`ConfigNormalize.normalize`），把旧版 `opencode.json` 中的常见 v1 键名自动映射到 v2 原生结构。老配置不用推倒重写就能跑，但**新写配置推荐一律使用 v2 原生键名**。

| v2 原生键名（推荐） | v1 旧键名（自动兼容） | 兼容转换规则 |
| --- | --- | --- |
| `providers` | `provider` | `options` 自动拆分为 `settings` / `headers` / `body`；`setCacheKey` 迁至 `compatibility.supportsPromptCacheKey`；`npm` 迁至 `package` |
| `agents` | `agent` / `mode` | `prompt` → `system`，`disable` → `disabled`，`temperature`/`top_p`/`options` → `request.body`；`small_model` 自动迁至 `agents.title.model` |
| `permissions` | `permission` / `tools` | 对象映射自动展开为有序规则数组；旧工具名 `bash` → `shell`、`task` → `subagent`、`write`/`patch`/`apply_patch` → `edit`、`experimental_image_generate` → `generate_image`、`experimental_video_generate` → `generate_video` |
| `plugins` | `plugin` | 数组项支持字符串或 `{ package, options }`；v1 元组 `[pkg, opts]` 自动转为对象 |
| `commands` | `command` | 字段基本一致，`subtask` 兼容映射为 `subagent` |
| `mcp.servers` / `mcp.timeout` | `mcp.<name>` / `experimental.mcp_timeout` | 扁平写法自动归入 `mcp.servers`；`enabled` 反转映射为 `disabled`；`mcp.timeout` 与单服务的单数字 `timeout` 展开为 `startup`/`catalog`/`execution`；`experimental.mcp_timeout` 仅映射为 `catalog` 与 `execution` |
| `update` | `autoupdate` | `false` → `"disable"`，`"notify"` → `"notify"`，`true` → `"auto"` |
| `snapshots` | `snapshot` | 布尔值原样映射 |
| `media` | `attachment` | 媒体配置对象原样映射 |
| `references` | `reference` | 外部上下文引用映射原样合并 |
| `skills`（`string[]`） | `skills: { paths, urls }` | v1 对象中的 `paths` 与 `urls` 自动合并展平为数组 |
| `policies` | `enabled_providers` / `disabled_providers` / `experimental.policies` | Provider 黑白名单自动转为 `provider.use` 策略并与顶层 `policies` 合并 |
| `compaction.buffer` | `compaction.reserved` | 压缩缓冲预留空间原样映射（v2 新增百分比字符串支持） |
| `compaction.keep.tokens` | `compaction.preserve_recent_tokens` | 压缩时保留的近期 Token 预算原样映射 |

::: info 同一文件同时写新旧键时谁生效？
当同一个配置文件中同时出现 v1 旧键和 v2 原生键且取值冲突时，**v2 原生键优先**，并在服务日志中记录一条 `conflict` 级别的规范化诊断。完整升级细节见 [OpenCode 迁移指南](./migration)。
:::

---

## 顶层配置 (`opencode.json`)

### 基础与运行设置

| 字段 | 类型 | 说明 | 默认值 |
| --- | --- | --- | --- |
| `$schema` | string | JSON Schema 地址，推荐设为 `"https://opencode.ai/config.json"` 以获得编辑器补全 | - |
| `shell` | string | 终端和 `shell` 工具默认使用的 Shell 可执行文件路径 | 系统默认 Shell |
| `username` | string | 预留用户名字段（`v2.6.3` 仅在配置 Schema 中保留并校验，运行时暂未读取） | - |
| `timezone` | string | 定时任务与调度使用的 IANA 时区，例如 `"Asia/Shanghai"`、`"America/Los_Angeles"` | 服务端本地时区 |
| `update` | `"disable"` \| `"notify"` \| `"auto"` | 更新策略：禁用、仅通知或自动安装更新 | - |
| `snapshots` | boolean | 是否启用用于 `/undo` 和回退的 Git 快照机制 | 启用 |
| `automations` | boolean | 是否启用 `/automation` 自动化（支持定时、Cron 与已连接 MCP 事件触发 Prompt / Code Mode / Shell）。设为 `false` 可全局关闭。详见 [自动化任务](../3-workflow/05-automations) | `true` |
| `warming` | boolean \| object | 是否用轻量保活请求维持近期活跃会话的 Prompt Cache 预热。对象支持 `prompt`、`interval`（`"auto"` 或时长如 `"4 minutes"`）、`duration`（默认 `"30 minutes"`） | `false` |
| `websearch` | `false` \| `{ provider: "random" \| string }` | 网页搜索提供商选择；`"random"` 随机复用直到限流后切换，`false` 禁用 | - |

### 模型与 Agent 入口

| 字段 | 类型 | 说明 | 默认值 |
| --- | --- | --- | --- |
| `model` | string \| object | 默认模型。支持简写 `"provider/model"` 或 `"provider/model#variant"`，也支持对象 `{ "providerID": "...", "model": "...", "variant": "..." }` | - |
| `default_agent` | string | 未指定时默认启动的 Primary Agent 名称 | `"build"` |

### 媒体、工具输出与工作空间

| 字段 | 类型 | 说明 | 默认值 |
| --- | --- | --- | --- |
| `media.image` | object | 图片预处理设置：`auto_resize` (boolean)、`max_width` / `max_height` / `max_base64_bytes` (正整数) | - |
| `tool_output` | object | 工具长输出截断阈值：`max_lines`（正整数）、`max_bytes`（正整数） | `2000` 行 / `51200` 字节（50 KiB） |
| `worktree.directory` | string | 创建本地 Git Worktree 的父目录（相对路径基于主仓库根目录解析） | - |
| `instructions` | string[] | 额外的全局指令文件路径或 URL 列表 | `[]` |
| `skills` | string[] | 额外发现 Skill 的本地路径或 URL 列表 | `[]` |
| `references` | Record\<string, string \| Git \| Local\> | 供 Agent 按需查阅的外部只读上下文（本地目录或 Git 仓库） | - |
| `identities` | Record\<string, Oidc \| Command\> | 企业身份认证源（OIDC 登录或命令行取 Token），供 Provider 与远程 MCP 通过 `identity` 引用；`v2.6.3` 起默认可用，不需要开关 | - |

---

## CLI 与 TUI 全局界面配置 (`~/.config/opencode/cli.json`)

在 OpenCode v2 中，所有终端交互与 TUI 外观偏好统一放在全局 **`~/.config/opencode/cli.json`**（遵循 `XDG_CONFIG_HOME`，并可被 `OPENCODE_CONFIG_DIR` 覆盖），不再读取项目级 `tui.json`，也不要把界面字段写进 `opencode.json`。

在 TUI 中输入 `/settings`（或按 `Ctrl+P` → **Open settings**）调整的设置会自动写回 `cli.json`。

```jsonc
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "theme": {
    "name": "opencode",
    "mode": "system"
  },
  "session": {
    "verbosity": "low",      // 折叠/展开工具调用与思考活动粒度: low | medium | high
    "thinking": "hide",      // 默认折叠或展开模型思考块: hide | show
    "grouping": "auto",      // 是否自动合并连续的读/搜工具调用: auto | none
    "tps": true
  },
  "attention": {
    "notifications": true,   // 需要人工确认或完成时发送系统通知
    "sound": true,           // 播放提示音
    "volume": 0.4,           // 音量 0 ~ 1
    "sound_pack": "opencode.default"
  },
  "diffs": {
    "view": "auto",
    "wrap": "word"
  },
  "scroll": {
    "speed": 3,
    "acceleration": false
  },
  "cursor": {
    "style": "block",
    "blinking": true
  },
  "keybinds": {
    "leader": "ctrl+x",
    "session.new": "<leader>n",
    "session.toggle.thinking": "<leader>h" // 可绑定未占用的按键（<leader>t 默认用于切换终端面板）
  }
}
```

### 会话展示配置 (`session`)

| 字段 | 类型 | 说明 | 默认值 |
| --- | --- | --- | --- |
| `session.verbosity` | `"low"` \| `"medium"` \| `"high"` | 对话活动展示粒度。`low` 把连续工具调用与思考收起为单条摘要；`medium` 保留分组但不套外层总摘要；`high` 默认展开探索类（`read`/`glob`/`grep`/`webfetch`/`websearch`）与指令分组 | `"low"` |
| `session.thinking` | `"hide"` \| `"show"` | 是否默认展开模型思考过程（Reasoning） | `"hide"` |
| `session.grouping` | `"auto"` \| `"none"` | 自动合并相邻的探索类工具调用，或逐条独立展示 | `"auto"` |
| `session.sidebar` | `"auto"` \| `"hide"` | 侧边栏显示策略（`auto` 在窗口宽度足够时显示） | `"auto"` |
| `session.scrollbar` | boolean | 是否显示对话区滚动条 | `false` |
| `session.submit_scroll` | `"bottom"` \| `"keep"` | 发送消息时自动滚到最新位置或保持当前浏览位置 | `"bottom"` |
| `session.markdown` | `"rendered"` \| `"source"` | 渲染 Markdown 还是直接显示源码标记 | `"rendered"` |
| `session.image_preview` | boolean | 是否在对话记录中内联预览图片附件与工具输出图片 | `false`（开启 `rich_media` 时为 `true`） |
| `session.tps` | boolean | 流式输出时显示每秒生成 Token 数（Tokens/sec） | `true` |
| `session.new_location` | `"launch"` \| `"inherit"` | 新建会话落在 TUI 启动目录，还是继承当前活动会话的目录 | `"launch"` |
| `session.permissions` | `"prompt"` \| `"autoaccept"` | 权限请求逐次询问，还是自动批准 | `"prompt"` |

### 提醒通知与音效 (`attention`)

| 字段 | 类型 | 说明 | 默认值 |
| --- | --- | --- | --- |
| `attention.notifications` | boolean | 需要人工交互、出错或任务完成时发送系统桌面通知 | `false` |
| `attention.sound` | boolean | 是否播放提示音效 | `false` |
| `attention.volume` | number (`0` ~ `1`) | 提示音音量 | `0.4` |
| `attention.sound_pack` | string | 当前启用的提示音包 ID | `"opencode.default"` |
| `attention.sounds` | Record\<Event, string\> | 按事件覆盖自定义音频文件路径，支持事件键：`default`、`question`、`permission`、`error`、`done`、`subagent_done` | `{}` |

### 其他常用 `cli.json` 字段

| 字段组 | 核心字段 | 说明与默认值 |
| --- | --- | --- |
| `theme` | `name`、`mode` (`"system" \| "dark" \| "light"`) | 主题名称（默认 `"opencode"`，旧版配色可选 `"opencode-classic"`，详见 [主题列表](../5-advanced/06a-themes)）与深浅色模式 |
| `keybinds` | `Record<CommandID, Binding>` | v2 快捷键映射，采用点分隔命令 ID（见下方快捷键章节） |
| `leader` | `timeout` (正整数 ms) | 按下 Leader 键后等待下一个按键的超时时间，默认 `2000` |
| `scroll` | `speed` (`>= 0.001`)、`acceleration` (boolean) | 鼠标滚轮滚动步长（默认 `3`）与惯性加速开关（默认 `false`） |
| `diffs` | `source` (`"branch" \| ... \| "turn"`)、`view` (`"auto" \| "split" \| "unified"`)、`wrap` (`"word" \| "none"`)、`tree`、`single`、`fullscreen` | Diff 对比视图布局、换行、文件树与单文件模式 |
| `tabs` | `mode` (`"auto" \| "on" \| "off"`)、`scope` (`"cwd" \| "global"`)、`layout` (`"horizontal" \| "vertical"`)、`indicators` (`"status" \| "numbers"`) | 会话标签栏开关与布局（旧键 `tabs.enabled` 仍兼容） |
| `prompt` | `editor`、`paste` (`"compact" \| "full"`)、`image_preview`、`hints` | 编辑器上下文携带、大段粘贴折叠摘要、图片预览与底部快捷键提示 |
| `terminal` | `title` (boolean)、`copy` (`"manual" \| "select"`) | 终端窗口标题同步与选中即复制（Windows 默认 `"manual"`，其他平台默认 `"select"`） |
| `cursor` | `style` (`"block" \| "underline" \| "line" \| "default"`)、`blinking` (boolean) | 光标样式（默认 `"block"`）与闪烁（默认 `true`；`style` 为 `"default"` 时无效） |
| `mini` | `thinking`、`tools`、`shell_output`、`turn_summary`、`footer`、`splash`、`work_spinner`、`mono`、`replay`、`replay_limit` | `opencode mini` 极简交互模式专属外观与历史回放配置 |
| `debug` | `devtools`、`timing`、`turn_tokens` (`boolean \| "verbose"`) | TUI 调试栏、首帧耗时与每轮 Token 诊断 |
| `plugins` | `(string \| { package, options })[]` | TUI 专用外部插件与开关指令 |
| 顶层开关 | `animations` (boolean)、`highlights` (boolean)、`mouse` (boolean) | 动画开关（实际运行时默认 `true`；`/settings` 弹窗未显式设置时显示为 `off`）、更新亮点提示（默认 `true`）、终端鼠标捕获（默认 `true`） |

### 快捷键配置 (`cli.json` → `keybinds`)

v2 快捷键命令 ID 统一使用**点分隔命名**。值支持单个绑定字符串（如 `"<leader>n"`）、逗号分隔多绑定、数组、带 `preventDefault` 的对象，或设为 `"none"` / `false` 禁用。

常用命令 ID（完整列表见 [快捷键速查](./keybinds)）：

- `leader`：前缀键（默认 `"ctrl+x"`）
- `app.exit`：退出应用（默认 `"ctrl+c,ctrl+d,<leader>q"`）
- `command.palette.show`：打开命令面板（默认 `"ctrl+p,ctrl+shift+p,super+k"`）
- `opencode.settings`：打开设置弹窗（默认 `"none"`，也可用 `/settings`）
- `session.new` / `session.list`：新建会话（`"<leader>n"`）/ 会话列表（`"<leader>l"`）
- `model.list` / `agent.list`：切换模型（`"<leader>m"`）/ 切换 Agent（`"<leader>a"`）
- `session.toggle.thinking` / `session.verbosity.cycle`：切换思考块显隐 / 循环切换活动粒度
- `input.submit` / `input.newline`：发送消息（`"return"`）/ 换行（`"shift+return,ctrl+return,alt+return,ctrl+j"`）

### `cli.json` 加载、覆盖与旧 `tui.json` 自动迁移

- **加载顺序**：读取 `~/.config/opencode/cli.json`，再由环境变量 `OPENCODE_CLI_CONFIG_CONTENT`（内联 JSON）深度合并覆盖。
- **v1 自动迁移**：当 `cli.json` 尚不存在时，OpenCode 首次启动会自动读取旧的 `~/.config/opencode/tui.json` 和状态目录里的 `kv.json`，把主题、旧下划线快捷键、`scroll_speed`、`diff_style`、`attention`、思考与分组偏好无损迁移并生成 `cli.json`。
- **就地规范化**：如果 `cli.json` 已存在，启动时会自动把旧的 `terminal.copy_on_select` 迁移为 `terminal.copy`，并将残留的旧下划线快捷键名重命名为 v2 点分隔名。

---

## Provider 配置 (`providers`)

配置模型提供商的端点、请求参数、重试超时、证书和自定义模型。

**v2 键名**：`providers`（复数；自动兼容 v1 单数 `provider`）

```jsonc
{
  "providers": {
    "anthropic": {
      "settings": {
        "apiKey": "{env:ANTHROPIC_API_KEY}",
        "timeout": 600000,
        "cache": {
          "ttl": "1h"
        }
      },
      "headers": {
        "X-Custom-Header": "value"
      },
      "models": {
        "claude-sonnet-4-6": {
          "disabled": false,
          "limit": {
            "context": 200000,
            "output": 64000
          }
        }
      }
    }
  }
}
```

<AdInArticle />

### Provider 级字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `name` | string | Provider 显示名称 |
| `canonical` | string | 继承另一个内置 Provider 的默认配置与模型目录 |
| `env` | string[] | 自动检测 API Key 的环境变量名列表 |
| `package` | string | 适配器包名（如 `@opencode/ai/providers/openai-compatible` 或 `aisdk:@ai-sdk/...`） |
| `compatibility` | object | 该 Provider 下所有模型的默认兼容能力覆盖（模型级 `compatibility` 可单独覆写） |
| `settings` | object | Provider 运行参数（见下表），其余未知键会透传给底层 Provider 适配器 |
| `headers` | Record\<string, string\> | 附加到所有请求的自定义 HTTP 请求头 |
| `body` | Record\<string, Json\> | 合并到请求 JSON Body 中的额外字段 |
| `identity` | string | 引用顶层 `identities` 中的身份 ID，将其 Token 作为 `Authorization: Bearer` 发送（`v2.6.3` 起默认可用，不需要开关） |
| `discovery` | `{ format, path? }` | 从网关的模型列表动态发现模型，`format` 取 `"openai"`、`"openrouter"` 或 `"litellm"`，`path` 是模型列表在 baseURL 主机上的路径。详见 [5.1b 配置进阶](../5-advanced/01b-config-advanced) |
| `models` | Record\<string, ModelConfig\> | 按模型 ID 覆盖或新增模型配置（支持 `modelID`、`type`、`family`、`name`、`releaseDate`、`package`、`compatibility`、`realtime`、`settings`、`headers`、`body`、`capabilities`、`variants`、`cost`、`limit`、`disabled`） |

`models.<id>.realtime` 声明实时（语音）模型怎么连接：`protocol`（如 `openai-realtime`、`gemini-live`）、可选的 `transports`（`webrtc`、`websocket`）和 `auth`（`ephemeral`、`none`、`direct`）。

### 模型窗口与内置上下文上限

模型的可用窗口取 `limit.input` 和 `limit.context` 中较小的那个；配置里的 `limit` 按字段覆盖。只调大 `limit.context` 不会放大窗口，要把 `limit.input` 一起写：

```jsonc
{
  "providers": {
    "openai": {
      "models": {
        "gpt-6.1-sol": { "limit": { "context": 1050000, "input": 1000000 } }
      }
    }
  }
}
```

`v2.6.3` 内置两个插件给部分模型套默认上限，只作用于窗口超过阈值的模型：

| 插件 ID | 作用范围 | 上限 |
| --- | --- | --- |
| `opencode.provider.claude-context-caps` | `family` 以 `claude` 开头的模型，来自任何 Provider | 窗口超过 432,000 时，把 `limit.context` 压到 432,000 |
| `opencode.provider.openai-context-caps` | 用 ChatGPT 或旧版 Codex 登录：Astra 和 GPT-6.1 之前的模型 | 输入上限 272,000 |
| 同上 | GPT-6.1 及更新的模型（直接用 API Key 的 Sol、Terra 也算） | 输入上限 500,000 |
| 同上 | 其他 Provider 上的 GPT 模型 | 取目录里第一次涨价对应的上下文长度 |

要跨 Provider 整体退出上限，在 `plugins` 里用 `-` 前缀禁用对应插件：

```jsonc
{
  "plugins": ["-opencode.provider.openai-context-caps"]
}
```

Claude 同理，写 `"-opencode.provider.claude-context-caps"`。按源码的注册顺序，你在 `models.<id>.limit` 里显式写的值排在这些上限插件之后应用，所以给单个模型放宽窗口直接写 `limit` 即可。

### 通用 `settings` 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `apiKey` | string | API 密钥，强烈推荐用 `{env:VAR}` 引用环境变量 |
| `baseURL` | string | 自定义 API 端点地址（兼容服务、本地 Ollama、企业网关等） |
| `timeout` / `headerTimeout` / `chunkTimeout` | number \| `false` | 总超时、响应头超时、流式分块超时（毫秒）；`false` 禁用超时 |
| `compaction` | `{ type: "summary" \| "native" }` | 指定使用摘要压缩还是厂商原生压缩 |
| `cache` | `{ ttl?: "5m" \| "1h" \| ..., warming?: boolean \| { interval?, duration? } }` | Prompt Cache 生存期与该 Provider 专属保活预热配置（覆盖顶层 `warming`） |
| `transport` | `"http"` \| `"websocket"` | 传输方式；不支持 WebSocket 的路由会告警并回退 HTTP |
| `encoding` | `"zstd"` \| `"gzip"` \| `"none"` | HTTP 请求体压缩方式 |
| `tls` | `{ cert, key, passphrase? }` | 双向 TLS 客户端证书（PEM 文本，建议配合 `{file:/path/to/client.pem}` 使用） |

::: warning 已移除的 v1 Provider 字段
v1 的 `whitelist`、`blacklist`、`id` 在 v2 中已不再支持（规范化时安全跳过）。禁用单个模型请改用 `models.<id>.disabled: true`；管控整家 Provider 访问请改用顶层 `policies` 的 `provider.use` 规则。
:::

---

## Agent 配置 (`agents`)

定义自定义 Agent 或覆盖内置 Agent（如 `build`、`plan`、`explore`、`title`、`compaction`）的行为。

**v2 键名**：`agents`（复数；自动兼容 v1 `agent` 与 `mode`）

```jsonc
{
  "agents": {
    "code-reviewer": {
      "description": "只读代码审查子代理",
      "mode": "subagent",
      "model": "anthropic/claude-sonnet-4-6",
      "system": "You are a strict code reviewer...",
      "steps": 15,
      "color": "#3B82F6",
      "request": {
        "body": {
          "temperature": 0.2
        }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" }
      ]
    }
  }
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `description` | string | Agent 简短说明，显示在 Agent 选择列表中 |
| `mode` | `"primary"` \| `"subagent"` \| `"all"` | Agent 角色类型 |
| `model` | string \| object | 该 Agent 专用模型（支持 `"provider/model#variant"`） |
| `system` | string | System Prompt 人设指令（替代 v1 `prompt`） |
| `request` | `{ headers?, body? }` | 附加请求头与请求体参数（`v2.6.3` 仅在配置层保留暂未随请求发送，需实际生效请配置在 `providers.<id>.models.<m>.body` 或 `variants[].body`） |
| `steps` | 正整数 | 最大自动迭代步数；达到上限后输出最终纯文本总结 |
| `color` | `#RRGGBB` | 界面显示颜色，v2 校验标准 6 位十六进制色值（不支持的旧主题色名会被忽略，不会导致 Agent 失效） |
| `hidden` | boolean | 是否在 `@` 补全与切换列表中隐藏 |
| `disabled` | boolean | 是否禁用此 Agent（替代 v1 `disable`） |
| `permissions` | `Permission.Rule[]` | 该 Agent 专属权限规则数组（追加并覆盖全局 `permissions`） |

---

## 权限配置 (`permissions`) 与策略控制 (`policies`)

### 工具权限规则 (`permissions`)

**v2 键名**：`permissions`（有序规则数组，**后匹配覆盖先匹配**；自动兼容 v1 `permission` 对象写法）。

每条规则包含三个必填字段：
- `action`：工具或动作名称，如 `"read"`、`"edit"`、`"shell"`（原 `bash`）、`"subagent"`（原 `task`）、`"glob"`、`"grep"`、`"webfetch"`（Code Mode `fetch()`）、`"websearch"`、`"execute"`（Code Mode 沙箱）、`"opencode_api"`（Code Mode 调 `opencode:///api/...`，`v2.7.0` 起）、`"external_directory"`、`"skill"`、`"artifact_publish"` 或 `"*"`。
- `resource`：通配符资源模式（文件路径支持 `~` 和 `$HOME` 展开，Shell 规则匹配命令文本）。
- `effect`：`"allow"`（自动允许）、`"ask"`（每次询问）或 `"deny"`（直接拒绝）。

```jsonc
{
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git *", "effect": "allow" },
    { "action": "shell", "resource": "rm -rf *", "effect": "deny" }
  ]
}
```

### 访问策略 (`policies`) 与 `plugin.use` 严格安全规则（`v2.5.0+`）

顶层 `policies`（兼容旧的 `experimental.policies` 以及 `enabled_providers` / `disabled_providers`）用于组织或个人精细管控 Provider、工具、MCP、Skill、插件和远程访问，每条声明格式为 `{ "action": "...", "resource": "...", "effect": "allow" | "deny" }`。

支持的 `action` 列表（`packages/schema/src/config/policy.ts`）：

| `action` | `resource` 匹配对象 | 说明 |
| --- | --- | --- |
| `provider.use` | Provider ID（如 `openai`） | 控制允许或禁止使用哪些模型提供商 |
| `tool.use` | `<tool>:<input>`（如 `shell:git *`） | 组织级强制工具访问控制 |
| `mcp.use` | MCP 服务器名称 | 控制允许或禁止连接指定 MCP |
| `skill.use` | Skill ID | 控制允许或禁止加载指定 Skill |
| `plugin.use` | 插件目标（包名、Git/URL 或绝对路径） | 控制允许或禁止加载外部插件（**v2.5.0 起执行严格来源校验**） |
| `websearch.use` | Web 搜索提供方 ID（如 `opencode`、`exa`） | 控制允许使用的搜索后端 |
| `integration.connect` / `integration.use` | 集成 ID 或 `<integration>#<account>` | 控制可连接及可下发资源的集成账号 |
| `experimental.tool.auto` | `<tool>:<input>` | `deny` 禁止自动批准，每次必须重新确认 |
| `experimental.permission.save` | `<tool>:<input>` | `deny` 关闭「Always allow」持久化授权 |
| `experimental.server.pair` | `"*"` | `deny` 禁止设备配对、远程连接与远端访问隧道 |

::: danger `v2.5.0+` `plugin.use` 严格校验规则
在 `v2.5.0` 及以上版本中，服务端加载外部插件前会通过 `PluginModule` 执行严格策略评估，避免通配符与别名绕过：
1. **解析真实安装目标**：npm / Git 声明会先通过 `Npm.installs` 解析真实安装源；形如 `alias@npm:real-pkg` 的别名按真实包名 `real-pkg` 校验；本地路径先做 `path.resolve` 消除 `..`。
2. **Git / URL 来源禁止通配符放行**：带协议 scheme 的来源（如 `git+https://...`、`github:...`），除了裸 `"*"` 之外，**任何包含 `*` 或 `?` 通配符的 `allow` 规则都不会匹配它**，必须写精确的完整来源字符串才能放行。
3. **`deny` 双重匹配**：`deny` 规则会同时比对解析后的真实目标和配置中的原始写法。
4. **不可解析 spec 一律拦下**：如果某条插件声明无法被 npm 解析，只要策略中存在**任意一条** `plugin.use` 的 `deny` 规则，该插件都会直接被拒绝加载。
:::

```jsonc
{
  "policies": [
    { "action": "plugin.use", "resource": "*", "effect": "deny" },
    { "action": "plugin.use", "resource": "@acme/approved", "effect": "allow" },
    { "action": "plugin.use", "resource": "acme-*", "effect": "allow" },
    // Git / URL 必须精确写出完整来源，不能写 "git+https://*.corp.com/*"
    { "action": "plugin.use", "resource": "git+https://github.com/acme/repo.git", "effect": "allow" },
    { "action": "plugin.use", "resource": "/opt/plugins/*", "effect": "allow" }
  ]
}
```

---

## 上下文压缩 (`compaction`)

控制长会话接近模型上下文上限时的自动摘要行为（详见 [上下文压缩详解](../5-advanced/20-compaction)）。

```jsonc
{
  "compaction": {
    "auto": true,
    "background": true,
    "buffer": "20%",
    "keep": {
      "tokens": 15000
    }
  }
}
```

| 字段 | 类型 | 说明 | 默认值 |
| --- | --- | --- | --- |
| `auto` | boolean | 上下文将满或触发溢出时是否自动压缩 | `true` |
| `background` | boolean | 接近自动压缩阈值时是否在后台提前生成摘要，避免下一次发消息卡顿等待。注意：后台提前生成的摘要若后续未用上，依然会消耗 Token；预算敏感时可设为 `false` | `true` |
| `buffer` | `"1%"` ~ `"99%"` \| 非负整数 | 触发自动压缩前在模型上下文窗口下方预留的缓冲空间。支持百分比字符串（如 `"20%"` 表示上下文用到 80% 时触发压缩，也支持小数如 `"12.5%"`）或具体 Token 数。兼容旧键 `reserved` | 窗口的 `15%`（窗口 ≥ 32k 时至少 `16,000` tokens） |
| `keep.tokens` | 非负整数 | 压缩时保留的近期对话 Token 预算。兼容旧键 `preserve_recent_tokens` | `15000` |

> 旧版字段 `compaction.prune` 和 `compaction.tail_turns` 在 v2 中已移除，保留在配置文件中会被安全跳过。

---

## MCP 服务器配置 (`mcp`)

配置 Model Context Protocol 本地/远程服务器（基础用法见 [MCP 文档](../5-advanced/07a-mcp-basics)）。

```jsonc
{
  "mcp": {
    "timeout": {
      "startup": 30000,
      "catalog": 15000,
      "execution": 60000
    },
    "servers": {
      "github-remote": {
        "type": "remote",
        "url": "https://api.githubcopilot.com/mcp/",
        "pool": true
      },
      "stateful-remote": {
        "type": "remote",
        "url": "https://mcp.example.com/sse",
        "pool": false
      },
      "local-fs": {
        "type": "local",
        "command": ["npx", "-y", "@modelcontextprotocol/server-filesystem", "."],
        "pool": false
      }
    }
  }
}
```

### MCP 全局与服务器字段

| 字段 | 适用类型 | 类型 | 说明 | 默认值 |
| --- | --- | --- | --- | --- |
| `mcp.timeout` | 全局 / 单服务 | `{ startup?, catalog?, execution? }` | 建连初始化、拉取工具目录、执行工具的分阶段超时（毫秒）；兼容单数字写法 | `startup`/`catalog`: `30000`（30s），`execution`: `43200000`（12h） |
| `type` | 必填 | `"local"` \| `"remote"` | 本地子进程或远程 HTTP/SSE 服务 | - |
| `command` / `cwd` / `environment` | `local` | `string[]` / `string` / `Record<string, string>` | 启动命令、工作目录（相对路径基于工作区解析）与环境变量 | - |
| `url` / `headers` / `oauth` / `identity` | `remote` | string / Record / object \| `false` / string | 远程端点、自定义请求头、OAuth 配置（`false` 关闭）或引用 `identities` 中的身份 ID | - |
| `disabled` | 通用 | boolean | 是否禁用该 MCP 服务器 | `false` |
| `codemode` | 通用 | boolean | 是否通过 Code Mode 暴露该服务器的工具 | `true` |
| `protocol` | 通用 | `"auto"` \| `"legacy"` \| `"2026-07-28"` | MCP 协议版本协商策略 | `"auto"` |
| `pool` | 通用 | boolean | **连接池开关（`v2.5.0+`）**：在所有配置完全相同的目录间共享单条连接。仅当协商到 `2026-07-28` 协议（`"legacy"` 永不共享）且未配置 `identity` 时生效；本地服务还要求运行在宿主本地环境 | **远程默认 `true`**；**本地默认 `false`** |

---

## 命令 (`commands`) 与插件 (`plugins`)

### 自定义斜杠命令 (`commands`)

**v2 键名**：`commands`（复数；自动兼容 v1 `command`）

```jsonc
{
  "commands": {
    "commit": {
      "template": "Generate a concise commit message for these changes:\n$ARGUMENTS",
      "description": "生成规范的 Git 提交信息",
      "agent": "build",
      "subagent": false
    }
  }
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `template` | string | 提示词模板（必填），支持 `$ARGUMENTS` 等变量 |
| `description` | string | 命令说明 |
| `agent` | string | 执行该命令的 Agent |
| `model` | string \| object | 执行该命令的模型 |
| `subagent` | boolean | 是否作为子代理运行（旧字段 `subtask` 作为已弃用别名保留） |

### 插件列表 (`plugins`)

**v2 键名**：`plugins`（复数；自动兼容 v1 `plugin`），详见 [插件入门](../5-advanced/12a-plugins-basics) 与 [Hooks 机制](../5-advanced/12c-hooks)。

```jsonc
{
  "plugins": [
    "opencode-helicone-session",
    {
      "package": "./.opencode/plugins/my-plugin",
      "options": { "debug": true }
    },
    "-opencode.some-builtin"
  ]
}
```

支持 npm 包名（含 `@latest` / semver 范围 / Git 源）、本地插件目录路径、`{ package, options }` 对象，以及以 `-` 开头的禁用指令。

---

## 实验性功能 (`experimental`)

`experimental` 用于控制预览中或可选项功能，**接口与默认状态可能随版本调整**。

```jsonc
{
  "experimental": {
    "artifacts": true,
    "image_generate": {
      "model": "google/gemini-3-pro-image"
    },
    "subagent_depth": 3,
    "location_idle_timeout": "60 minutes"
  }
}
```

### 高频 `experimental` 字段

| 字段 | 类型 | 说明 | 默认值 |
| --- | --- | --- | --- |
| `artifacts` | boolean | 开启实验性交互式静态产物发布能力（提供 `artifact_create` / `artifact_read` / `artifact_update` / `artifact_delete` 等工具） | 正式版关闭 |
| `image_generate` | boolean \| `{ model?: string \| object }` | 配置原生生图工具 `generate_image`。当已连接 Provider 包含生图模型时自动提供；可传 `{ "model": "providerID/modelID" }` 指定默认生图模型，或设 `false` 关闭 | 自动（有生图模型时启用） |
| `video_generate` | boolean \| `{ model?: string \| object, duration?: number }` | 配置原生视频生成工具 `generate_video`，用法与 `image_generate` 一致。`duration` 是默认视频时长（秒，正整数），只跟着同一处的 `model` 生效。宽高比与分辨率是工具入参，不是配置项 | 自动（有视频模型时启用） |
| `subagent_depth` | 非负整数 | 子代理最大嵌套调用深度（替代已移除的顶层 `subagent_depth`）。默认两层：主会话 → 子代理 → 孙代理 | `2` |
| `location_idle_timeout` | 时长字符串 \| `false` | 目录无会话活动多久后卸载对应服务；`false` 表示永不卸载 | `"60 minutes"` |
| `part_rows` | boolean | 将每个助手 part 独立写入 `session_part` 表行，而不是每次事件整条消息重写 | `true` |
| `machine_relays` | string[] \| `false` | 远程 Machine 连接使用的自定义 Iroh Relay URL 列表；`false` 或 `[]` 禁用中继（仅直连 UDP），需重启服务生效 | 公共中继 |
| `all_flags` | boolean | 启用（`true`）除 `optInOnly` 之外的所有特性标志（等同 `OPENCODE_FLAGS=all`）；单项配置优先于 `all_flags`；设为 `false` 不会关闭任何开关 | 未设置（遵循各标志默认值） |
| `session_tools` | boolean | 已废弃，没有任何代码读取：跨会话工具 `opencode.session.create` / `opencode.session.prompt` 在本地会话始终可用 | - |

### 特性开关（`ConfigFlag.registry`）

注册表共 26 个开关（`v2.6.7`），可通过 `experimental.<flag>: true/false` 或环境变量 `OPENCODE_FLAGS=flag1,-flag2` 控制。其中 `todo`、`model_speeds` 为 **opt-in only**，即使设置 `all_flags: true` 也不会自动开启（`env_secrets`、`idle_compaction` 与 `codemode_wait` 已于 `v2.6.7` 移除，`identity_status` 已转正）。完整清单见[实验性功能汇总](./experimental-features)。

| 标志名 | 说明 |
| --- | --- |
| `mcp_apps` | 在桌面端渲染 MCP Apps 交互视图（`io.modelcontextprotocol/ui` 扩展） |
| `litellm_gateways` | 独立连接多个命名 LiteLLM 网关，各自拥有独立浏览器登录与模型目录（`v2.6.7` 新增） |
| `full_codemode` / `codemode_repl` / `codemode_agents` | 完整 Code Mode、跨调用持久化 REPL 及脚本内 `agent()`/`llm()` 编排 |
| `subagent_join` / `codemode_shell_timeout` | 子代理的工作先汇合再上报、Code Mode 里 `shell` 的超时参数 |
| `project_overlay` | 从 `~/.config/opencode/project/<project-id>/` 加载个人项目覆盖配置 |
| `home_memory` | 启用跨项目共享的全局 `memory/`、`docs/`、`scripts/` 工作区 |
| `sqlite_fts` | 后台构建会话全文检索索引并开启 `opencode.session.search` / `read` |
| `rich_media` | 在 TUI 中内联展示与附加视频，并开启全屏/画中画查看（TUI 侧需配在 `~/.config/opencode/cli.json` 或 `OPENCODE_FLAGS`） |
| `portkey` / `bifrost` | 在 `/connect` 里提供 Portkey、Bifrost，并加载各自的模型 |
| `todo` | 启用实验性 `todowrite` 工具（opt-in only） |

`mcp_skills`、`identities`、`litellm` 三个开关已从注册表移除：MCP Skills、企业身份（含 `providers.<id>.identity`）和 LiteLLM 默认可用，`kong` 同样默认可用。

---

## 其他配置项速查

### `watcher`（文件监视器）

```json
"watcher": {
  "ignore": ["node_modules/**", ".git/**"]
}
```

### `formatter`（代码格式化器）

设为 `false` 关闭内置格式化器，或按名称覆盖配置（`disabled`、`command`、`environment`、`extensions`）。详见 [格式化器文档](../5-advanced/18-formatters)。

### `lsp`（语言服务）

设为 `false` 关闭内置 LSP，或按名称配置 `{ disabled: true }` / `{ command, extensions?, env?, initialization?, disabled? }`。详见 [LSP 文档](../5-advanced/19-lsp)。

---

## 已移除或失效的旧 v1 配置字段（安全忽略清单）

从 v1 升级上来的配置文件中，如果仍残留以下字段，**不会阻塞 OpenCode 启动**，但需要了解它们的真实状态与替代方案：

| 旧字段 | v2.6.3 中的实际状态 | 替代方案 |
| --- | --- | --- |
| `share` / `autoshare` | **Schema 仍接受但运行时已失效**：会话分享服务已于 `v1.19.1` 下线，`v2.6.3` 仅为兼容旧文件保留解析，服务端没有任何读取逻辑 | 分享功能已停用；如需导出记录，请用 `opencode session export` |
| `enterprise` (`enterprise.url`) | **Schema 仍接受但运行时已失效**：原用于企业分享服务地址，v2 运行时已无消费方 | GitHub Enterprise 接入改在 `/connect` 选 GitHub Copilot 的 Enterprise 选项完成 |
| `logLevel`（顶层） | 规范化跳过（`unsupported`） | 改用环境变量 `OPENCODE_LOG_LEVEL=DEBUG\|INFO\|WARN\|ERROR` |
| `server`（顶层） | 规范化跳过（`unsupported`） | 改用 `opencode serve --port ... --hostname ...` 或 `opencode service set` 管理后台服务 |
| `subagent_depth`（顶层） | 规范化跳过（`unsupported`） | 移至 `experimental.subagent_depth` |
| `layout`（顶层） | 规范化跳过（`unsupported`） | 已移除 |
| `theme` / `keybinds` / `tui`（主配置顶层） | 主配置中忽略 | 全部迁移至全局 `~/.config/opencode/cli.json` |
| `compaction.prune`、`compaction.tail_turns` | 规范化跳过（`unsupported`） | 改用 `compaction.buffer` 与 `compaction.keep.tokens` |
| `experimental.automations`、`experimental.schedules` | 已移除并打印 `removed` 警告 | 改用顶层 `automations`（默认已开启） |
| `experimental.batch_tool`、`openTelemetry`、`disable_paste_summary`、`continue_loop_on_deny`、`primary_tools` | 规范化跳过（`unsupported`） | 粘贴摘要改在 `cli.json` 中用 `prompt.paste: "full"` 控制，其余已移除 |
| `experimental.portable_shell_scanner`、`experimental.codemode_vm` | 已废弃（解析但忽略） | Shell 安全扫描器与 Code Mode VM 现已始终内置启用 |
| `provider.<id>.whitelist` / `blacklist` / `id` | 规范化跳过（`unsupported`） | 改用 `providers.<id>.models.<model>.disabled` 或 `policies` |
| `provider.<id>.models.<m>.release_date` / `attachment` / `reasoning` / `temperature` / `experimental` | 规范化跳过（`unsupported`） | 改用 v2 模型 Schema 字段 `releaseDate`、`capabilities`、`request`/`body` |
| `experimental.session_tools` | 已废弃（解析但忽略），没有任何读取方 | 不用写：`opencode.session.create` / `opencode.session.prompt` 在本地会话始终可用 |
| `experimental.mcp_skills`、`experimental.identities`、`experimental.litellm` | 已移出注册表，再写会被忽略 | 不用写：MCP Skills、企业身份、LiteLLM 默认可用 |

> 想确认旧配置中到底有哪些键被跳过了？先运行 `opencode debug paths log` 找到日志目录，在 `opencode.log` 中搜索 `configuration normalization diagnostic` 即可逐条定位。遇到问题也可查阅 [故障排除](./troubleshoot)。

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.6.3`（commit `af61279cc079a90a911258eea4d20790a4ad2ac7`）

| 配置范围 | 文件路径 | 行号 |
| --- | --- | --- |
| 主配置顶层 Schema（含 `automations`/`update`/`share`/`policies`） | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L27-L126) | 27-126 |
| v1 → v2 配置自动规范化与废弃字段诊断 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L46-L53) / [`58-255`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L58-L255) / [`389-527`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L389-L527) | 46-53 / 58-255 / 389-527 |
| `experimental` 只解析 Schema 认识的键，其余忽略 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L496-L527) | 496-527 |
| v1 迁移工具函数（动作重命名、Provider/MCP/Agent 转换） | [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/v1/config/migrate.ts#L29-L195) | 29-195 |
| 受管目录、MDM plist 路径、Group Policy 注册表键 | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L30-L69) | 30-69 |
| 自定义 system 目录会跳过 MDM 与 Group Policy | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L155-L165) | 155-165 |
| 配置发现：从当前目录向上查找各层 | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L81-L192) | 81-192 |
| 加载顺序：托管设置最后加载，托管策略最先加载 | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L362-L446) | 362-446 |
| Console 集成文档紧跟托管策略加载 | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L262-L277) / [`389-431`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L389-L431) | 262-277 / 389-431 |
| `.well-known/opencode` 远程配置，刷新失败保留上次结果 | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L208-L245) | 208-245 |
| 集成文档的白名单与清理 | [`packages/core/src/config/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/integration.ts#L66-L98) / [`131-213`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/integration.ts#L131-L213) | 66-98 / 131-213 |
| Console 拉取 `GET /api/v2/config` 并交给 Config | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L331-L358) / [`661-693`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L661-L693) | 331-358 / 661-693 |
| 读取 Group Policy：Bun 用 `RegGetValueW`，Node 用 `reg.exe` | [`packages/core/src/config/host.bun.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/host.bun.ts#L26-L56) / [`host.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/host.ts#L15-L40) | 26-56 / 15-40 |
| Windows 注册表读取的测试（仅 Windows CI 运行） | [`packages/core/test/config/config.test.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/test/config/config.test.ts#L486-L511) | 486-511 |
| 运行时传入的配置选项（`OPENCODE_CONFIG`、`OPENCODE_CONFIG_CONTENT` 等） | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/server-process.ts#L123-L135) | 123-135 |
| 变量替换 `{env:...}` 与 `{file:...}` | [`packages/core/src/config/variable.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/variable.ts#L34-L96) | 34-96 |
| `cli.json` Schema、加载与旧 `tui.json` 迁移 | [`packages/cli/src/config/schema.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/schema.ts#L1-L18) / [`config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/config.ts#L26-L119) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/migrate.ts#L37-L258) | 1-18 / 26-119 / 37-258 |
| TUI 界面偏好 Schema（`session.verbosity` / `attention` / `diffs` / `mini`） | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L70-L347) | 70-347 |
| TUI 点分隔快捷键定义 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L41-L313) | 41-313 |
| 压缩配置 Schema | [`packages/schema/src/config/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/compaction.ts#L6-L27) | 6-27 |
| 压缩预留常量与运行时默认值（`auto`、`keep`、`background`） | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L156-L164) / [`304-312`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L304-L312) | 156-164 / 304-312 |
| 模型窗口取 `limit.input` 与 `limit.context` 的较小值 | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L1381-L1382) | 1381-1382 |
| 工具输出截断默认阈值（`tool_output`） | [`packages/core/src/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool-output.ts#L13-L16) | 13-16 |
| MCP 配置 Schema | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/mcp.ts#L7-L76) | 7-76 |
| `pool` 连接池默认值 | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L913-L916) | 913-916 |
| 策略 `policies` Schema | [`packages/schema/src/config/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/policy.ts#L24-L66) | 24-66 |
| `plugin.use` 严格来源校验 | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/module.ts#L47-L75) | 47-75 |
| 实验性功能 Schema | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L10-L86) | 10-86 |
| Feature Flag 注册表、`ui`、`optInOnly`、`localOnly` | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/flag.ts#L10-L78) | 10-78 |
| Provider Schema：`limit`、`discovery`、`realtime`、`identity` | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L54-L145) | 54-145 |
| 网关模型发现的路径解析与默认位置 | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L395-L403) | 395-403 |
| Claude 上下文上限插件：432,000 | [`packages/core/src/plugin/provider/claude-context-caps.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/claude-context-caps.ts#L6-L26) | 6-26 |
| OpenAI 上下文上限插件：272,000 / 500,000 | [`packages/core/src/plugin/provider/openai-context-caps.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai-context-caps.ts#L14-L51) / [`74-81`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai-context-caps.ts#L74-L81) | 14-51 / 74-81 |
| 上限插件在 `pre` 组，配置插件在 `post` 组 | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L226-L305) | 226-305 |
| `-插件ID` 移除内置插件，受保护 ID 除外 | [`packages/core/src/plugin/supervisor.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/supervisor.ts#L34-L40) / [`internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L309) | 34-40 / 309 |
| Agent Schema | [`packages/schema/src/config/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/agent.ts#L9-L27) | 9-27 |
| Command Schema | [`packages/schema/src/config/command.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/command.ts#L7-L14) | 7-14 |
| Permission Schema | [`packages/schema/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/permission.ts#L56-L67) | 56-67 |
| Identity Schema（OIDC 与命令两种） | [`packages/schema/src/config/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/identity.ts#L13-L49) | 13-49 |

**关键常量与默认值**：
- `SchemaURL = "https://opencode.ai/v2/cli.json"`（`cli/src/config/schema.ts`）：CLI/TUI 全局配置 Schema
- `unsupportedTopLevel = ["logLevel", "server", "subagent_depth", "layout"]`（`normalize.ts`）：规范化阶段跳过的旧顶层字段
- `registryKey = "HKLM\\SOFTWARE\\Policies\\opencode"`（`core/src/config/discovery.ts`）：Windows Group Policy 的注册表键，`Config` 字符串值是一段 JSON
- 连接池默认值的运行时判定（`core/src/mcp/index.ts`）：`config.type === "remote" ? config.pool !== false : config.pool === true && environment.local === true`
- `compaction` 运行时默认值：`auto = true`、`background = true`、`keep = 15_000`、`RESERVE_SHARE = 0.15`、`RESERVE_MIN = 16_000`（`packages/core/src/session/compaction.ts`）
- `tool_output` 默认值：`MAX_LINES = 2000`、`MAX_BYTES = 50 * 1024`（`packages/core/src/tool-output.ts`）
- `context = 432_000`（`claude-context-caps.ts`）；`legacyInput = 272_000`、`currentInput = 500_000`（`openai-context-caps.ts`）

</details>
