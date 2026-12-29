---
title: "斜杠命令速查表"
description: "OpenCode v2 TUI 与 Core 全部 43 个内置斜杠命令完整参考，涵盖别名、默认快捷键、v1 移除与改名对照、跨端差异及自定义命令配置。"
---

# 斜杠命令速查表

> 在输入框行首输入 `/` 触发命令补全菜单，或按 `Ctrl+P` 打开命令面板（已对齐 OpenCode `v2.5.1`）

---

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/appendix/commands-notes.mini.webp"
     alt="斜杠命令速查表学霸笔记"
     data-zoom-src="/images/appendix/commands-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 使用说明与核心规则

- **触发位置**：只有在输入框**最开头**输入 `/` 才会弹出斜杠命令补全菜单；补全支持按命令名、别名和英文描述模糊匹配。
- **两类斜杠命令**：
  - **TUI 客户端命令（39 个）**：在终端本地直接执行（切弹窗、改配置、导出等），不可通过 `<leader>Enter` 排队，也不会被服务端自定义命令覆盖。
  - **Core 服务端命令（4 个内置 + MCP Prompt + 自定义命令）**：发送到服务端执行，可配合 `<leader>Enter` 加入发送队列，并在 TUI、Mini、Desktop 和 HTTP API 中通用。
- **6 条命令带有内置别名**：`/sessions`（`/resume`、`/continue`）、`/open`（`/projects`、`/project`）、`/variants`（`/thinking`、`/effort`）、`/connect`（`/login`、`/auth`）、`/pair`（`/web`）、`/exit`（`/quit`、`/q`）。其余内置命令没有短别名（例如切主题只能写复数 `/themes`）。
- **无斜杠退出快捷词**：在 TUI 输入框直接输入 `exit`、`quit` 或 `:q` 回车，也会直接退出 OpenCode。

> 下表中的 `<leader>` 默认为 `Ctrl+X`（先按 `Ctrl+X`，松开所有键，再按下一个键）；默认快捷键为「无」表示 `cli.json` 中默认未绑定（`"none"`）或未设独立键位，完整键位见 [快捷键速查表](/appendix/keybinds)。

---

## 内置斜杠命令分类速查

### 一、会话管理与历史（13 个）

| 命令 | 别名 | 默认快捷键 | 生效范围 | 说明 |
| --- | --- | --- | --- | --- |
| `/new` | 无 | `<leader>n` | 全局 | 新建会话并切到起始页（保留已打开的会话标签） |
| `/clear` | 无 | 无 | 全局 | 关闭当前会话标签并回到起始页（v2 独立命令） |
| `/sessions` | `/resume`、`/continue` | `<leader>l` | 全局 | 打开会话列表，支持搜索、切换、置顶、改名与删除 |
| `/open` | `/projects`、`/project` | `Ctrl+O` | 全局 | 打开最近会话，或切换项目与 Worktree |
| `/rename [新标题]` | 无 | `Ctrl+R` | 会话内 | 修改当前会话标题；不带参数直接回车会重新生成自动标题 |
| `/fork` | 无 | 无 | 会话内 | 从整段会话或某条历史消息之前分叉出新会话 |
| `/timeline` | 无 | `<leader>g` | 会话内 | 打开消息时间线跳转，选中消息可进一步 Fork 或 Revert |
| `/undo` | 无 | `<leader>u` | 会话内 | 回退上一条用户消息到输入框，Git 仓库下同时还原文件改动 |
| `/redo` | 无 | `<leader>r` | 会话内（可重做时） | 恢复刚撤销的消息和关联文件 |
| `/compact` | 无 | `<leader>c` | 会话内 | 手动压缩上下文历史，释放窗口空间 |
| `/copy` | 无 | `<leader>y` | 会话内 | 复制最后一条助手文本回复到剪贴板 |
| `/export` | 无 | `<leader>x` | 会话内 | 打开导出弹窗，支持 Markdown / JSON 存盘或复制到剪贴板 |
| `/find` | 无 | `<leader>f`、`Cmd+F` | 会话内（实验性） | 会话内文本查找，需在 `cli.json` 开启 `experimental["session-find"]: true` |

### 二、模型、Agent、Skill 与 MCP（7 个）

| 命令 | 别名 | 默认快捷键 | 生效范围 | 说明 |
| --- | --- | --- | --- | --- |
| `/models` | 无 | `<leader>m` | 全局 | 打开模型选择器（弹窗内支持 `Ctrl+A` 切服务商、`Ctrl+F` 收藏、`Ctrl+U` 查用量） |
| `/variants` | `/thinking`、`/effort` | 无（循环为 `Ctrl+T`） | 全局 | 打开当前模型的推理变体 / 思考强度选择列表 |
| `/agents` | 无 | `<leader>a` | 全局 | 打开 Agent 选择列表（循环切换主 Agent 为 `Shift+Tab`） |
| `/skills` | 无 | 无 | 输入框可用 | 打开 Skill 选择器，选中后在输入框插入 `@<skill>` 引用 |
| `/mcps` | 无 | 无 | 全局 | 查看并管理 MCP 服务器（连接、OAuth 认证、启停） |
| `/connect` | `/login`、`/auth` | 无 | 全局 | 连接或登录模型提供商与集成，凭证保存在本地 SQLite 数据库 |
| `/usage` | 无 | 无 | 全局 | 查看已连接提供商和模型的配额与用量限额 |

### 三、工作区、编辑器、旁白与 Diff（6 个）

| 命令 | 别名 | 默认快捷键 | 生效范围 | 说明 |
| --- | --- | --- | --- | --- |
| `/cd <目录>` | 无 | 无 | 输入框可用 | 切换工作目录（支持目录补全与 `~`）；起始页切换新会话位置，会话中移动当前会话目录 |
| `/worktrees` | 无 | 无 | 输入框可用 | 打开工作区 / Git Worktree 管理器，切换目录或创建新 Worktree |
| `/editor` | 无 | `<leader>e` | 输入框可用 | 按 `$VISUAL` → `$EDITOR` 顺序调起外部编辑器编写长提示词 |
| `/diff` | 无 | 无 | 全局（内置插件） | 打开或关闭 Diff Viewer 审阅代码变更 |
| `/btw [问题]` | `/side`（`v2.7.0` 起） | 无 | 会话内（内置插件） | 基于当前会话上下文问一个一次性旁白问题，不写入历史也不调用工具（开启 `side_threads` 实验项时转为可追问侧边线程） |
| `/terminal` | 无 | 无（面板为 `<leader>t`） | 会话内（支持持久化 PTY 时） | 在当前会话右侧面板新建一个持久化终端 |

### 四、外观、系统与服务管理（13 个）

| 命令 | 别名 | 默认快捷键 | 生效范围 | 说明 |
| --- | --- | --- | --- | --- |
| `/themes` | 无 | 无 | 全局 | 实时预览并切换 TUI 主题（34 款内置静态主题 + `system` 自适应） |
| `/settings` | 无 | 无 | 全局 | 打开 TUI 设置面板，修改主题、滚动、Diff、实验开关并写入 `cli.json` |
| `/status` | 无 | `<leader>s` | 全局 | 查看当前目录的 MCP 服务器连接状态 |
| `/stats` | 无 | 无 | 全局（内置插件） | 打开全屏使用统计视图（同 CLI `opencode stats`） |
| `/plugins` | 无 | 无 | 全局（内置插件） | 打开插件管理器，查看服务端与 TUI 插件状态及更新 |
| `/pair` | `/web` | 无 | 全局 | 生成 5 分钟一次性有效的配对链接与二维码，连接浏览器或 App |
| `/reload` | 无 | 无 | 全局 | 重新加载当前目录的服务端配置（同 CLI `opencode reload`） |
| `/restart` | 无 | 无 | 连接托管后台服务时 | 重启本地托管后台服务并自动重连（`--server` / `--standalone` 模式下不出现） |
| `/update` | 无 | 无 | 启用内置更新器时 | 检查并安装 OpenCode 新版本 |
| `/highlights` | 无 | 无 | 构建含发布亮点时 | 打开当前版本的发布亮点说明弹窗 |
| `/debug` | 无 | 无 | 全局 | 查看并一键复制版本、OS、终端、Session ID 与当前模型等排错信息 |
| `/help` | 无 | 无 | 全局 | 显示帮助弹窗（提示按 `Ctrl+P` 打开命令面板） |
| `/exit` | `/quit`、`/q` | `Ctrl+C`、`Ctrl+D`、`<leader>q` | 全局 | 退出 OpenCode TUI |

### 五、Core 服务端内置命令与 MCP Prompt（4 个 + 动态）

以下命令注册在服务端（`packages/core`），TUI、Mini 和 Desktop 均可调用，并支持在命令后附加参数：

| 命令 | 参数格式 | 生效条件 | 说明 |
| --- | --- | --- | --- |
| `/init` | `/init [关注重点或约束]` | 全局 | 引导分析项目配置与入口代码，创建或更新仓库 `AGENTS.md` |
| `/review` | `/review [commit\|branch\|pr]` | 全局 | 代码审查；不带参数默认审查未提交变更，也可传 commit、分支或 PR |
| `/goal` | `/goal <目标>` / `pause` / `resume` / `clear` | 全局 | 目标驱动循环模式，自动持续推进并由 Reviewer 验收（详见 [3.4 目标驱动](/3-workflow/04-goal-mode)） |
| `/automation` | `/automation [需求描述]` | 非沙箱且 `automations` 未设为 `false` | 创建、列出、暂停、恢复或删除当前项目的定时 / Cron / MCP 事件自动化任务（详见 [3.5 自动化任务](/3-workflow/05-automations)） |
| `/<server>:<prompt>` | `/<server>:<prompt> [参数...]` | 已连接暴露 Prompt 的 MCP 服务器 | 自动把 MCP 服务器声明的 Prompt 注册为斜杠命令，按声明顺序传参（详见 [5.7a MCP 基础](/5-advanced/07a-mcp-basics)） |

---

<AdInArticle />

## v1 → v2.5.1 已移除 / 改名命令对照

如果你习惯了 v1 的命令写法，注意以下变更：

| v1 写法 / 认知 | v2.5.1 现状 | 替代写法 |
| --- | --- | --- |
| `/share` | 已移除（公开链接分享已下线） | 改用 `/export`、CLI `opencode session export/import` 或 `/pair`（详见 [5.16 会话分享与导出](/5-advanced/16-share)） |
| `/unshare` | 已移除 | 无需操作，本地会话不会生成公开链接 |
| `/theme` | 不存在 | 使用复数 **`/themes`**（详见 [5.6a 主题系统](/5-advanced/06a-themes)） |
| `/summarize` | 已移除（不再作为别名） | 直接使用 **`/compact`** |
| `/details` | 已移除 | 通过 `/settings` 或命令面板调整 `Verbosity` 与工具调用分组 |
| `/clear`（曾作 `/new` 别名） | 升级为独立命令 `session.clear` | `/new` 保留现有标签；`/clear` 先关当前标签再切回起始页 |
| `opencode.json` 中的 `"command"` / `"subtask"` | 仍兼容迁移，但已非首选键名 | 推荐使用复数 **`"commands"`** 与 **`"subagent"`** |

---

## 高频命令使用要点

### `/new` 与 `/clear`

- `/new`（`<leader>n`）会把界面切回新建会话页，原有会话和已打开的标签页都保留着，不会被删除。
- `/clear` 会先关闭当前会话标签，再回到新建会话页。
- 注意 `/new` **不接受标题参数**；起名字请用 `/rename 新标题`。

### `/rename`

```text
/rename 重构鉴权中间件
```

- 带参数输入会立即把当前会话改名为指定标题。
- **容易踩坑**：只输入 `/rename` 不带参数直接回车，不会弹输入框，而是触发重新生成自动标题（会覆盖你手写的标题）。想弹出输入框手改标题，按 `Ctrl+R`。

### `/connect`（别名 `/login`、`/auth`）

交互式连接模型提供商、OpenCode Console 或其他集成服务，连接后立即生效，无需重启 OpenCode。

> **v2 存储变化**：凭证不再写入旧版 `~/.local/share/opencode/auth.json`，而是由服务端统一存进本地 SQLite 数据库（`~/.local/share/opencode/opencode.db`）。可用 `opencode auth list` 查看已认证集成，完整列表见 [模型提供商列表](/appendix/providers)。

### `/undo` 和 `/redo`

- `/undo`（`<leader>u`）会中断运行中的任务、把上一条发出去的提示词放回输入框方便改写，并把会话回退到该消息之前。
- 如果当前项目是 **Git 仓库**且主配置未关闭 `snapshots`，AI 在该消息之后修改的文件会一并还原；非 Git 目录只回退对话记录，不还原文件。
- `/redo`（`<leader>r`）用于恢复刚刚撤销的消息与文件改动。详细实操见 [2.2 管理对话](/2-daily/02-sessions)。

### `/export` 与 `/copy`

- `/export`（`<leader>x`）弹出选项框，支持选择 `markdown` 或 `json` 格式、保存位置（当前目录或临时目录）、是否包含 `Thinking` / `Tools`（Markdown）或开启 `Sanitize` 脱敏（JSON），按 `Enter` 保存文件，按 `c` 直接复制到剪贴板。详见 [5.16 会话分享与导出](/5-advanced/16-share)。
- `/copy`（`<leader>y`）直接复制最后一条助手文本回复。

### `/btw`（别名 `/side`）

```text
/btw 刚才改的那个函数，如果传入空数组会返回什么？
```

想临时问一句与当前上下文相关的旁白问题，但不想污染主对话历史、也不想让模型调用工具修改文件时，用 `/btw`（`v2.7.0` 起亦可使用 `/side`）。不带参数执行会弹出输入框。回答会展示在弹窗中，关闭后不会留在会话记录里。此外，原快捷键 `model.dialog.usage`（`ctrl+u`）在 `v2.7.0` 中已被 `/usage` 取代。

### `/editor`

输入 `/editor` 或按 `<leader>e`，OpenCode 会按 **`$VISUAL` → `$EDITOR`** 的顺序调起外部编辑器编辑当前输入框草稿：

```bash
export VISUAL="code --wait"   # VS Code（GUI 编辑器必须加 --wait）
export EDITOR="vim"           # Vim
```

### `/init`、`/review`、`/goal`、`/automation`

- `/init`：扫描构建、测试、CI、已有规则文件（如 `AGENTS.md`、`CLAUDE.md`），创建或精简更新项目根目录的 `AGENTS.md`；可在后面附带关注要求（如 `/init 重点说明 monorepo 的包依赖规则`）。详见 [3.3 项目初始化](/3-workflow/03-init)。
- `/review`：不带参数审查当前未提交的 Git 变更（含暂存、未暂存与未跟踪文件），也可指定 commit、分支或 PR，例如 `/review HEAD~1` 或 `/review main`。
- `/goal`：设置明确目标让 Agent 多轮自主推进并由内置 Reviewer 验收，最多运行 50 轮、连续 3 轮无进展自动暂停；运行中可用 `/goal pause`、`/goal resume`、`/goal clear` 控制。详见 [3.4 目标驱动与后台并发](/3-workflow/04-goal-mode)。
- `/automation`：不带参数列出当前项目的自动化任务；带自然语言请求（如 `/automation 每天上午 9 点检查依赖安全更新`）即可创建或管理定时 / Cron / MCP 事件自动化任务。详见 [3.5 自动化任务](/3-workflow/05-automations)。

---

## Mini 与 Desktop 端斜杠命令差异

Core 内置命令（`/init`、`/review`、`/goal`、`/automation`）、MCP Prompt 以及你的自定义命令在所有客户端保持一致，但不同前端的本地斜杠命令略有区别：

| 客户端 | 本地内置斜杠命令 | 需要留意的差异 |
| --- | --- | --- |
| **TUI**（`opencode`） | 完整 39 个本地命令（见上表） | 列表类命令多为复数：`/models`、`/agents`、`/mcps`、`/themes`、`/variants`、`/skills`、`/worktrees` |
| **Mini**（`opencode mini`） | `/new`、`/compact`、`/editor`、`/settings`、`/exit`、`/quit`、`/q` | 极简界面，切模型/Agent/状态请用命令面板 `Ctrl+P` 或快捷键 |
| **Desktop / Web** | `/new`、`/open`、`/rename`、`/undo`、`/redo`、`/compact`、`/fork`、`/export`、`/model`、`/agent`、`/usage`、`/connect`、`/mcp`、`/reload`、`/btw`、`/terminal`（按模型或开关动态出现 `/fast`、`/speed`；`/secret` 已随 `env_secrets` 于 `v2.6.7` 移除） | 注意单复数与 TUI 不同：Desktop 为单数 **`/model`**、**`/agent`**、**`/mcp`**；`/open` 在 Desktop 里用于快速打开项目文件（`Cmd+P` / `Ctrl+P`），完整桌面端用法见 [2.7 Desktop 与内置浏览器](/2-daily/07-desktop-app) |

---

## 自定义斜杠命令

除了内置命令，你还可以按项目或全局创建自己的斜杠命令，详细实战见 [5.4 快捷命令](/5-advanced/04-commands)。

### 方式一：Markdown 文件（推荐）

OpenCode 会自动扫描以下目录中的 `command/**/*.md` 和 `commands/**/*.md`（单复数目录均支持，支持嵌套子目录）：

```text
项目级（沿当前目录向上扫描）：.opencode/command/**/*.md 或 .opencode/commands/**/*.md
全局级：~/.config/opencode/command/**/*.md 或 ~/.config/opencode/commands/**/*.md
系统级：/etc/opencode/（Linux）、/Library/Application Support/opencode/（macOS）、C:\ProgramData\opencode\（Windows）下的 command/ 或 commands/
```

子目录路径会自动转成命令名，例如 `.opencode/commands/git/commit.md` 对应 `/git/commit`。

**示例：创建 `.opencode/commands/check-pr.md`**：

```markdown
---
description: "审查指定文件的代码质量与边界情况"
agent: "plan"
model: "anthropic/claude-sonnet-4-6#high"
subagent: true
---

请重点审查以下目标，列出潜在 Bug、边界条件和可维护性风险：

$ARGUMENTS
```

调用方式：

```text
/check-pr @src/auth/callback.ts 重点看超时和重试逻辑
```

### 方式二：`opencode.json` 配置

在 `opencode.json` 或 `opencode.jsonc` 顶层使用 **`commands`** 字段（v2 推荐复数写法；旧版单数 `"command"` 仍会自动兼容迁移）：

```jsonc
// opencode.json
{
  "$schema": "https://opencode.ai/config.json",
  "commands": {
    "test": {
      "template": "运行测试套件并汇总失败用例，给出最小修复方案：\n!`npm test`",
      "description": "运行测试并分析失败用例",
      "agent": "build",
      "model": "anthropic/claude-sonnet-4-6",
      "subagent": false
    }
  }
}
```

### 配置选项参考

| 选项 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `template` | `string` | 是（Markdown 正文即模板） | 发送给模型的提示词模板 |
| `description` | `string` | 否 | 斜杠补全菜单中显示的命令说明 |
| `agent` | `string` | 否 | 执行命令时切换或派生使用的 Agent ID |
| `model` | `string` 或对象 | 否 | 覆盖模型，支持 `"provider/model"` 或 `"provider/model#variant"`（Markdown 也兼容旧的独立 `variant` 字段） |
| `subagent` | `boolean` | 否 | 设为 `true` 时强制作为子 Agent 会话运行，不污染主上下文；设为 `false` 时即使所选 Agent 的 `mode` 为 `subagent` 也不另起子会话 |
| `subtask` | `boolean` | 否 | `subagent` 的已废弃兼容别名，新配置请直接写 `subagent` |

### 模板占位符与动态注入

| 语法 | 说明 |
| --- | --- |
| `$ARGUMENTS` | 替换为斜杠命令后面的全部参数文本 |
| `$1`、`$2`、... | 按空白拆分的位置参数（支持单双引号包裹带空格参数）；模板中序号最大的占位符会吸收剩余全部参数 |
| 无占位符自动追加 | 若模板未写 `$ARGUMENTS` 和 `$1` 等占位符，调用时传入的参数会自动以空行追加到模板末尾 |
| `` !`command` `` | 在当前工作目录通过配置的 Shell 执行命令，并将合并后的输出嵌入提示词（默认最多并发 2 条） |
| `@file`（调用时输入） | 在输入框写 `/my-cmd @src/main.ts` 时，TUI 会把 `@src/main.ts` 作为文件附件连同命令一起发送给服务端 |

### 覆盖优先级

- **可覆盖服务端内置命令**：自定义命令在配置后置阶段注册，可以同名覆盖 `/init`、`/review`、`/goal`、`/automation` 以及 MCP Prompt 命令；项目级配置覆盖全局级配置。
- **不可覆盖 TUI 本地命令**：`/new`、`/sessions`、`/themes`、`/models`、`/export` 等 TUI 本地交互命令由客户端键位层直接处理，不能用自定义服务端命令替换。

---

## 场景速记表

| 我想... | 输入 |
| --- | --- |
| 开始新对话 | `/new`（关当前标签并新建用 `/clear`） |
| 找历史对话 | `/sessions`（或 `/resume`） |
| 给当前会话起名字 | `/rename 新标题`（弹窗编辑按 `Ctrl+R`） |
| 切模型 / 调推理深度 | `/models` / `/variants`（或 `/thinking`） |
| 连接或登录提供商 | `/connect`（或 `/login`） |
| 撤销 / 重做上次修改 | `/undo` / `/redo` |
| 压缩过长上下文 | `/compact` |
| 不污染上下文临时问一句 | `/btw 你的问题` |
| 导出对话发给同事 | `/export`（或 `/copy` 复制最后一条） |
| 换界面主题 / 改设置 | `/themes` / `/settings` |
| 审查代码变更 / 看 Diff | `/review` / `/diff` |
| 手机或浏览器配对连接 | `/pair`（或 `/web`） |
| 跑目标循环 / 配定时任务 | `/goal <目标>` / `/automation` |
| 退出 OpenCode | `/exit`（或 `/q`） |

---

## 相关资源

- [CLI 命令参考](/appendix/cli) - `opencode` 命令行子命令与环境变量
- [快捷键速查表](/appendix/keybinds) - TUI、Desktop 与 IDE 快捷键及 `cli.json` 键名配置
- [5.4 快捷命令](/5-advanced/04-commands) - 自定义斜杠命令进阶实战
- [5.16 会话分享与导出](/5-advanced/16-share) - `/export`、`session export/import` 与 `/pair` 团队协作指南
- [实验性功能汇总](/appendix/experimental-features) - `/find`（`session-find`）等实验开关说明
- [迁移指南](/appendix/migration) - 从 v1 升级到 v2 的完整变化清单

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| TUI 全局内置斜杠命令与别名（`/sessions`、`/new`、`/clear`、`/open`、`/models`、`/agents`、`/usage`、`/mcps`、`/variants`、`/connect`、`/highlights`、`/settings`、`/status`、`/update`、`/pair`、`/restart`、`/reload`、`/debug`、`/themes`、`/help`、`/exit`） | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L792-L1210) | 792-1210 |
| TUI 输入框内置命令（`/cd`、`/editor`、`/skills`、`/worktrees`）与命令派发逻辑 | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L299-L343) / [`#L642-L722`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L642-L722) / [`#L1289-L1318`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1289-L1318) | 299-343, 642-722, 1289-1318 |
| TUI 会话级命令（`/rename`、`/timeline`、`/find`、`/fork`、`/compact`、`/undo`、`/redo`、`/copy`、`/export`） | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1230-L1354) / [`#L1464-L1580`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1464-L1580) | 1230-1354, 1464-1580 |
| TUI 持久化终端命令 `/terminal` | [`packages/tui/src/component/session-frame.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/session-frame.tsx#L252-L263) | 252-263 |
| TUI 内置插件命令 `/btw`、`/diff`、`/plugins`、`/stats` | [`btw.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/prompt/btw.tsx#L52-L80) / [`diff-viewer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/system/diff-viewer.tsx#L1316-L1357) / [`plugins.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/system/plugins.tsx#L336-L345) / [`stats.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/system/stats.tsx#L196-L210) | 52-80, 1316-1357, 336-345, 196-210 |
| TUI 斜杠补全菜单合并（本地命令 + 服务端命令 + 别名匹配） | [`packages/tui/src/component/prompt/autocomplete.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/autocomplete.tsx#L483-L520) / [`#L557-L598`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/autocomplete.tsx#L557-L598) | 483-520, 557-598 |
| TUI 默认快捷键与 `session.share` / `session.unshare` 废弃定义 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L45-L210) | 45-210 |
| Core 内置 `/init`、`/review` 与动态 MCP Prompt `/<server>:<prompt>` 注册 | [`packages/core/src/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command.ts#L29-L119) | 29-119 |
| Core 内置 `/goal` 命令实现 | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal.ts#L351-L443) | 351-443 |
| Core 内置 `/automation` 命令实现与启停条件 | [`packages/core/src/tool/plugin/automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/automation.ts#L48-L63) / [`#L164-L179`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/automation.ts#L164-L179) | 48-63, 164-179 |
| 自定义命令加载（`{command,commands}/**/*.md`、`subagent`/`subtask`、占位符与 Shell 插值） | [`packages/core/src/config/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/command.ts#L51-L224) | 51-224 |
| 自定义命令 Schema（`commands`、`subagent`、废弃别名 `subtask`）与旧 `command` 归一化 | [`packages/schema/src/config/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/command.ts#L7-L14) / [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L119-L132) | 7-14, 119-132 |
| 服务端内部插件加载顺序（`ConfigCommandPlugin` 位于 `post` 阶段可覆盖 Core 内置命令） | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/internal.ts#L214-L289) | 214-289 |
| Mini 模式内置斜杠命令清单 | [`packages/tui/src/mini/footer.prompt.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/mini/footer.prompt.tsx#L508-L549) | 508-549 |
| Desktop / Web 端本地斜杠命令注册 | [`composer/commands.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/composer/commands.tsx#L137-L243) / [`use-session-commands.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/commands/use-session-commands.tsx#L546-L637) / [`#L780-L786`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/commands/use-session-commands.tsx#L780-L786) / [`message-timeline.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/timeline/message-timeline.tsx#L311-L322) | 137-243, 546-637, 780-786, 311-322 |
| Desktop 内置 GUI 插件斜杠命令（`/btw`、`/terminal`） | [`btw/renderer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/btw/renderer.tsx#L41-L52) / [`terminal/renderer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/terminal/renderer.tsx#L85-L96) | 41-52, 85-96 |

**关键函数与常量**：
- `Command.Service` / `Command.parseArguments()`：服务端命令注册表与带引号参数解析器（`packages/core/src/command.ts`）
- `evaluateTemplate()`：自定义命令模板解析函数，处理 `$ARGUMENTS`、位置参数 `$N` 末位聚合、无占位符追加及 `` !`command` `` Shell 输出注入
- `mcpCommandName()`：把 MCP Prompt 规范化为 `/<server>:<prompt>` 命令名
- `argumentSlash()`：TUI 中接收参数的本地斜杠命令（`/cd`、`/rename`、`/btw`）派发入口

</details>
