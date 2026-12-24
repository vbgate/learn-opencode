---
title: 界面与基础操作
subtitle: 掌握 OpenCode 的核心操作
course: OpenCode 中文实战课
stage: 第二阶段
lesson: "2.1"
duration: 15 分钟
practice: 20 分钟
level: 新手
description: 掌握 OpenCode v2 界面与基础操作：看懂 TUI 区域布局与默认折叠活动行（Verbosity）、用 @ 引用文件、! 执行命令、/ 斜杠命令，以及 Shift+Tab 等高频快捷键。
tags:
  - 界面
  - 快捷键
  - 基础操作
prerequisite:
  - 1.4 连接模型
---

# 界面与基础操作

> 💡 **一句话总结**：掌握 `@` 引用文件、`!` 执行命令、`/` 斜杠命令，你就能驾驭 OpenCode。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/2-daily/interface-notes.mini.webp" 
     alt="界面与基础操作学霸笔记" 
     data-zoom-src="/images/2-daily/interface-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 看懂 OpenCode v2 TUI 界面的各个区域，知道侧边栏和标签栏的显示规则
- 理解 v2.3.0+ 默认的「安静折叠活动行」，学会折叠/展开 AI 思考过程与工具调用（Verbosity）
- 熟练用 `@` 引用文件/行号/子代理、用 `!` 切进 Shell 模式执行命令、用 `/` 调用斜杠命令
- 记住 v2 最新快捷键（如 <kbd>Shift</kbd>+<kbd>Tab</kbd> 切换 Plan/Build、<kbd>Ctrl</kbd>+<kbd>P</kbd> 命令面板）和 `/diff` 审阅改动

---

## 你现在的困境

- 打开了 OpenCode，但不知道界面各部分是干嘛的
- 发现 AI 干活时只显示一行 `+ 3 commands, 1 edit, 4 reads`，找不到思考过程和每一步工具调用藏在哪里
- 知道可以和 AI 对话，但不知道怎么快速引用文件或直接跑一条 Shell 命令
- 记不清最新快捷键，按旧教程的 `Tab` 发现切不了模式

---

## 什么时候用这一招

- 当你需要：高效使用 OpenCode 完成日常开发与排查任务
- 而且不想：每次都打一大段话解释上下文，或者在满屏工具日志里翻找答案

---

## 🎒 开始前的准备

> 确保你已经完成以下事项：

- [ ] 完成了 [1.4 连接模型](../1-start/04-connect)
- [ ] OpenCode 能正常和 AI 对话

::: tip 🖥️ 习惯图形界面？
本课以终端版 TUI（基于 OpenCode `v2.5.1` 源码核验）为主。如果你更偏好图形化工作台、带登录态的内置浏览器和跨重启持久化同步终端，可以延伸阅读 [2.7 OpenCode Desktop 与内置浏览器](/2-daily/07-desktop-app)。
:::

---

## 核心思路

### TUI 界面导览

启动 OpenCode 后，你会看到这样的界面：

```
┌──────────────────────────────────────────┬─────────────────────┐
│  [Tab 1: 修复登录]  [Tab 2: 新会话]        │ 会话标题             │  ← 顶部标签 / 右侧边栏
├──────────────────────────────────────────┤                     │
│  你: 帮我查一下登录接口为什么返回 401       │ Context: 18k / 200k │
│                                          │ Limits / MCP 状态    │  ← 对话区 + 侧边栏
│  + 2 reads, 1 thought                    │                     │
│  AI: 问题出在 auth.ts 第 42 行……           │ ~/your-project      │
├──────────────────────────────────────────┴─────────────────────┤
│  > Ask anything…                                               │  ← 输入区
│  Build · claude-opus-4-6                Shift+Tab 切换 · Ctrl+P │
└────────────────────────────────────────────────────────────────┘
```

| 区域 | 作用 |
|-----|------|
| 顶部标签栏 | 在多个活跃会话间快速切换（默认 `tabs.mode: "auto"`，终端支持时自动启用） |
| 对话区 | 显示你的消息、AI 回答以及可折叠的活动摘要行 |
| 右侧边栏 | 显示当前会话标题、上下文 Token 用量、限额、MCP 服务状态和当前工作目录 |
| 输入区 | 输入对话、引用文件或切进 Shell 模式；下方显示当前 Agent（Build/Plan）与模型 |

::: details 界面显示规则

**1. 右侧边栏自动显示/隐藏**
- 可用宽度大于 `120` 列且配置为 `session.sidebar: "auto"`（默认）时自动显示
- 窄屏自动收起，也可以随时按 <kbd>Ctrl</kbd>+<kbd>X</kbd> 再按 <kbd>B</kbd> 手动开关
- 想切换历史会话列表，用 `/sessions` 或按 <kbd>Ctrl</kbd>+<kbd>X</kbd> 再按 <kbd>L</kbd>

**2. 输入框模式提示**
- 普通模式：`Ask anything…`（直接与 AI 对话）
- Shell 模式：`Run a command…`（在空输入框光标位于首位时按 `!` 进入，按 <kbd>Esc</kbd> 或空输入按 <kbd>Backspace</kbd> / <kbd>Ctrl</kbd>+<kbd>C</kbd> 退出）
:::

### 折叠/展开思考与工具调用（Quieter Transcripts & Verbosity）

从 **OpenCode v2.3.0** 起，TUI 默认采用更安静的对话流（**Quieter Transcripts by Default**）：连续的读取文件、搜索、Shell 命令、思考过程与指令加载，会合并折叠成一条紧凑的活动摘要行（如 `+ 3 commands, 1 edit, 2 thoughts, 4 reads`，运行中则显示 `Running command…` / `Thinking…`）。权限确认和 `question` 提问不会被折叠，始终独立弹出。

如果你经常搜「怎么展开 AI 的思考过程和每一步工具调用」，有 3 种方式随时掌控详细度：

**1. 临时展开单条摘要**
直接用鼠标点击折叠行（`+ ...` 会变成 `− ...`），即可原地展开这一轮里的全部工具调用和思考块，再点一次重新收起。

**2. 在设置或命令面板一键切换 Verbosity / Thinking**
- 输入 `/settings`（或按 <kbd>Ctrl</kbd>+<kbd>P</kbd> 搜索 `Open settings`），在 **Session → Verbosity** 项中选择 `low`、`medium` 或 `high`。
- 也可以在命令面板直接运行 `Verbosity: ...`（命令 ID `session.verbosity.cycle`）循环切换三档详细度。
- 想默认直接展开模型思考过程，在 `/settings` 里把 **Session → Thinking** 改为 `show`（或在命令面板执行 `Expand thinking` / `Collapse thinking`）。如果需要一键快捷键，可在 `~/.config/opencode/cli.json` 的 `keybinds` 中绑定 `session.toggle.thinking`（默认 `"none"`，替代 v1 的 `display_thinking`，详见 [5.21 思考深度与思考块控制](/5-advanced/21-thinking-depth)）。

| Verbosity 档位 | 默认显示效果 | 适合场景 |
|---------------|-------------|---------|
| `low`（默认） | 把连续的工具调用、思考与指令加载合并成一行活动摘要 | 日常对话，画面最干净，只看结果 |
| `medium` | 去掉外层活动摘要；`shell` / `edit` 等关键工具逐条展示，只读探索（`read`/`glob`/`grep`/`webfetch`/`websearch`）、思考块和指令加载各自成组并默认折叠 | 边做边盯改动和命令输出 |
| `high` | 保持 `medium` 的分组结构，但默认自动展开只读探索与指令加载分组 | 排查问题、审计 AI 每一步读了什么文件 |

**3. 写入配置文件持久化生效**
在 OpenCode v2 中，TUI 客户端设置已从旧版 `tui.json` 整合为全局 **`~/.config/opencode/cli.json`**（或 `$XDG_CONFIG_HOME/opencode/cli.json`；若本地仍保留旧版 `tui.json`，升级启动时会自动迁移至 `cli.json`）。直接在 `cli.json` 中写入 `session.verbosity` 和 `session.thinking` 即可热重载生效，无需重启：

```jsonc title="~/.config/opencode/cli.json"
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "session": {
    "verbosity": "medium", // low（默认折叠摘要）| medium（逐条展示关键工具）| high（默认展开探索与指令）
    "thinking": "show"     // hide（默认折叠思考）| show（直接展开思考块）
  }
}
```

### 核心操作三件套

| 符号 | 作用 | 示例 |
|-----|------|------|
| `@` | 引用文件（支持行号）、子代理、Skill 或外部参考目录 | `@src/main.ts#10-40 这段逻辑怎么工作` |
| `!` | 进入 Shell 模式执行系统命令 | 空输入框按 `!` 后输入 `ls -la` |
| `/` | 调用斜杠命令 | `/help` 查看帮助、`/settings` 打开设置 |

---

<AdInArticle />

## 跟我做

### 第 1 步：启动 OpenCode 并进入项目

**为什么**  
在项目目录下启动，AI 才能直接看到你的代码文件。

```bash
cd ~/your-project  # 换成你的项目路径
opencode
```

### 第 2 步：让 AI 介绍自己

**为什么**  
验证基础对话功能正常。

在输入区输入：

```
你好，请简单介绍一下你自己
```

按 <kbd>Enter</kbd> 发送。

**你应该看到**：AI 回复一段自我介绍。

### 第 3 步：用 @ 引用文件

**为什么**  
让 AI 直接读取指定文件和行号范围，省去手动复制粘贴代码。

输入：

```
@package.json 这个文件描述了什么项目
```

::: tip 💡 搜索补全与行号引用
输入 `@` 后会弹出候选列表，包含项目文件、子代理（如 `@explore`、`@general`）、已安装的 Skill 以及外部 `references` 别名。继续输入文件名关键词（如 `@pack`）即可模糊过滤，方向键选择后按 <kbd>Enter</kbd> 确认（按 <kbd>Tab</kbd> 也可补全）。想精确圈定某几行，直接在文件名后加 `#起始行-结束行`，例如 `@src/main.ts#15-50`。
:::

**你应该看到**：AI 读取 `package.json` 内容并回答；如果处于默认 `low` 详细度，读取过程会折叠成一行 `+ 1 read`，点击即可展开详情。

### 第 4 步：用 ! 执行命令

**为什么**  
不用切出终端，直接跑命令并让 AI 看到执行结果。

在**空输入框**（光标在最开头）按 `!`，输入框提示会切换为 `Run a command…`（Shell 模式），然后输入：

```
ls -la
```

按 <kbd>Enter</kbd> 执行；想退回普通对话模式，按 <kbd>Esc</kbd>（或在空输入时按 <kbd>Backspace</kbd> / <kbd>Ctrl</kbd>+<kbd>C</kbd>）。

**你应该看到**：当前目录的文件列表显示在对话中，后续提问时 AI 能直接引用这份输出。

你也可以直接用自然语言让 AI 执行命令：

```
帮我查看当前目录有哪些文件
```

AI 会自动调用内置 `shell` 工具来执行。

### 第 5 步：用 / 调用斜杠命令

**为什么**  
斜杠命令是 OpenCode 各种内置功能和工作流的快捷入口。

输入：

```
/help
```

**你应该看到**：帮助弹窗列出常用操作与快捷键。

v2 高频斜杠命令速览：

| 命令 | 作用 |
|-----|------|
| `/help` | 打开帮助弹窗 |
| `/settings` | 打开 TUI 设置弹窗（调整 Verbosity、Thinking、主题等） |
| `/new` | 新建会话 |
| `/sessions` | 切换历史会话（别名 `/resume`、`/continue`） |
| `/models` | 切换模型 |
| `/themes` | 切换主题 |
| `/diff` | 打开 diff viewer 审阅改动 |
| `/update` | 手动检查并更新 OpenCode（更新器可用时显示） |
| `/goal` | 开启目标驱动模式，自动推进并验收（详见 [3.4 目标驱动与后台并发](/3-workflow/04-goal-mode)） |
| `/automation` | 创建或管理定时 / Cron / MCP 事件自动化任务（详见 [3.5 自动化任务](/3-workflow/05-automations)） |
| `/exit` | 退出应用（别名 `/quit`、`/q`） |

::: tip 💡 命令面板
按 <kbd>Ctrl</kbd>+<kbd>P</kbd> 打开命令面板，几乎所有功能都能搜关键字直达；<kbd>Ctrl</kbd>+<kbd>X</kbd> 是 Leader 前缀键，不会单独弹出面板。
:::

### 第 6 步：学会常用快捷键

**为什么**  
记住几个高频键，切换模式和会话不用反复敲命令。

| 快捷键 | 作用 | 备注 |
|-------|------|------|
| <kbd>Shift</kbd>+<kbd>Tab</kbd> | 切换 Plan / Build 模式 | v2 默认键位（不再是单按 `Tab`）；Desktop 为 <kbd>Cmd</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>.</kbd> |
| <kbd>Ctrl</kbd>+<kbd>P</kbd> | 打开命令面板 | 搜索执行任意命令 |
| <kbd>Esc</kbd> | 中断当前 AI 响应，或关闭弹窗 / 退出 Shell 模式 | — |
| <kbd>Ctrl</kbd>+<kbd>C</kbd> | 清空当前输入；空输入时也可退出应用 | 退出也可用 <kbd>Ctrl</kbd>+<kbd>D</kbd> |
| <kbd>Ctrl</kbd>+<kbd>X</kbd> | Leader 键（前缀键） | 先按再松开，2 秒内按下一个键 |
| <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>N</kbd> | 新建会话 | 等价于 `/new` |
| <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>B</kbd> | 显示 / 隐藏右侧边栏 | 窄屏想看上下文用量时很方便 |
| <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>M</kbd> | 打开模型切换列表 | 等价于 `/models` |

更多键位和自定义方法可看 [2.3 常用快捷键推荐](./03-shortcuts)。

::: details 📦 什么是 Leader 键
Leader 键是一种前缀组合方式：先按 <kbd>Ctrl</kbd>+<kbd>X</kbd>，**松开所有键**，再按下一个字母（默认等待超时 `2000ms`，可在 `cli.json` 的 `leader.timeout` 调整）。

例如：<kbd>Ctrl</kbd>+<kbd>X</kbd> → 松开 → <kbd>N</kbd> = 新建会话。

这样能扩展出几十组快捷键，又不会和终端或系统的组合键打架。
:::

### 第 7 步：用 diff viewer 审阅改动

输入 `/diff`（或在命令面板搜索 `Open diff viewer`）即可打开内置 diff viewer（在会话内默认以侧栏面板打开，会话外全屏打开）。它用文件树组织改动，支持：

- 按文件和 hunk 快速跳转
- 在单文件 patch（<kbd>s</kbd>）与全部 patch 之间切换
- 在分栏视图与统一视图之间切换（<kbd>v</kbd>，终端宽度不足时仅显示统一视图），以及 <kbd>f</kbd> 切换全屏面板
- 按 <kbd>d</kbd> 切换对比来源（如当前分支含未提交改动 `branch`、工作区改动、最后一轮 AI 改动 `turn` 等）

常用按键：<kbd>]</kbd> / <kbd>[</kbd> 切换 hunk，<kbd>n</kbd> / <kbd>p</kbd>（或 <kbd>Alt</kbd>+<kbd>↓</kbd> / <kbd>Alt</kbd>+<kbd>↑</kbd>）切换文件，<kbd>b</kbd> 开关文件树，<kbd>s</kbd> 切换单文件视图，<kbd>d</kbd> 切换来源，<kbd>v</kbd> 切换分栏/统一视图，<kbd>f</kbd> 切换全屏，<kbd>m</kbd> 标记文件已审阅，<kbd>?</kbd> 查看完整帮助，<kbd>Esc</kbd> / <kbd>q</kbd> 关闭。

---

## 检查点 ✅

> 全部通过才能继续

- [ ] 看到折叠的活动摘要行时，会点击展开，或通过 `/settings` / `cli.json` 调整 `session.verbosity`
- [ ] 用 `@文件名` 能引用到项目文件（可选加 `#行号`）
- [ ] 在空输入框按 `!` 能进入 Shell 模式执行系统命令，按 <kbd>Esc</kbd> 退回普通模式
- [ ] 用 `/help` 和 `/settings` 能分别打开帮助与设置弹窗
- [ ] <kbd>Shift</kbd>+<kbd>Tab</kbd> 能在 Build / Plan 模式间切换
- [ ] 用 `/diff` 能打开 diff viewer 并切换文件或 hunk

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
|-----|-----|------|
| 看不到 AI 思考过程或工具调用细节 | v2.3.0+ 默认 `session.verbosity: "low"`、`session.thinking: "hide"` | 点击 `+ ...` 摘要行原地展开，或在 `/settings`（或 `cli.json`）把 `verbosity` 调为 `medium`/`high`、`thinking` 设为 `show` |
| 按 `Tab` 切不了 Plan / Build | v2 已将默认切换键改为 `Shift+Tab`，单按 `Tab` 留给补全 | 改按 <kbd>Shift</kbd>+<kbd>Tab</kbd>（Desktop 按 <kbd>Cmd</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>.</kbd>） |
| `@` 后没有项目文件补全 | 不在项目目录下启动 | `cd` 到项目目录重新启动，或用 `/cd 路径` 切换当前会话目录 |
| 输入 `!` 没切进 Shell 模式 | 输入框里已经有文字，或光标不在首位 | 清空输入框（<kbd>Ctrl</kbd>+<kbd>C</kbd>）确保光标在首位后再按 `!` |
| 快捷键不生效 | 终端或复用器劫持了按键（如 `Shift+Tab`、`Ctrl+P`） | 检查终端快捷键设置，或在 `~/.config/opencode/cli.json` 的 `keybinds` 中自定义 |

---

## 本课小结

你学会了：

1. TUI 界面的四个核心区域（顶部标签栏、对话区、右侧边栏、输入区）与 Desktop 端延伸入口
2. 通过点击折叠行、`/settings` 或 `~/.config/opencode/cli.json` 中的 `session.verbosity` / `session.thinking` 控制思考与工具调用展示
3. 核心操作三件套（`@` 引用、`!` Shell 模式、`/` 斜杠命令）
4. v2 高频快捷键（<kbd>Shift</kbd>+<kbd>Tab</kbd>、<kbd>Ctrl</kbd>+<kbd>P</kbd>、Leader 组合键）与 `/diff` 审阅改动

---

## 下一课预告

> 下一课我们学习 **[如何复制内容](./01b-copy-paste)**。
>
> 你会学到：
> - 为什么 Ctrl+C 不能复制
> - Win/Mac 如何用鼠标复制
> - 怎样复制 AI 的长代码

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
|-----|---------|------|
| 默认 Verbosity（`low`）与分组规则 | [`packages/tui/src/routes/session/grouping/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/grouping/session.ts#L31-L97) | 31-97 |
| 活动摘要文案生成（`activitySummary`） | [`packages/tui/src/routes/session/activity-summary.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/activity-summary.ts#L22-L95) | 22-95 |
| 折叠行点击展开与思考块渲染 | [`packages/tui/src/routes/session/group-view.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/group-view.tsx#L133-L234) | 133-234 |
| Verbosity / Thinking 设置项定义 | [`packages/tui/src/component/dialog-config.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-config.tsx#L91-L126) | 91-126 |
| `Verbosity` 循环命令与 `high` 默认展开 | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L284-L295) / [`1355-1415`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1355-L1415) | 284-295, 1355-1415 |
| TUI 配置 Schema（`session.verbosity` 等） | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L156-L191) | 156-191 |
| `cli.json` 存储路径、Schema 与旧 `tui.json` 迁移 | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L31-L34) / [`schema.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/schema.ts#L4-L10) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/migrate.ts#L100-L116) | 31-34, 4-10, 100-116 |
| TUI 默认快捷键表（含 `agent.cycle: shift+tab`） | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L41-L214) | 41-214 |
| 右侧边栏宽屏阈值（`> 120`）与内容槽位 | [`packages/tui/src/component/session-frame.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/session-frame.tsx#L108-L132) / [`sidebar.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/sidebar.tsx#L69-L77) | 108-132, 69-77 |
| `!` Shell 模式触发/退出与占位符文案 | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1116-L1166) / [`1792-1800`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1792-L1800) | 1116-1166, 1792-1800 |
| `@` 补全（文件行号/子代理/Skill/外部引用） | [`packages/tui/src/component/prompt/autocomplete.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/autocomplete.tsx#L258-L288) / [`420-473`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/autocomplete.tsx#L420-L473) | 258-288, 420-473 |
| 内置 TUI 斜杠命令（`/models`、`/settings`、`/update` 等） | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L793-L1210) | 793-1210 |
| 服务端 `/goal` 与 `/automation` 斜杠命令 | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal.ts#L351-L390) / [`automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/automation.ts#L164-L179) | 351-390, 164-179 |
| diff viewer 按键操作与 `/diff` 入口 | [`packages/tui/src/feature-plugins/system/diff-viewer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/system/diff-viewer.tsx#L588-L774) / [`1316-1345`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/system/diff-viewer.tsx#L1316-L1345) | 588-774, 1316-1345 |

**关键常量与配置**：
- `defaultVerbosity = "low"`：v2.3.0+ 默认折叠活动摘要档位
- `LeaderDefault = "ctrl+x"`：默认 Leader 前缀键（超时 `2000ms`）
- `SchemaURL = "https://opencode.ai/v2/cli.json"`：v2 CLI/TUI 配置文件 Schema 地址

</details>
