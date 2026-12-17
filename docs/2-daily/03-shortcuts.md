---
title: "常用快捷键推荐"
subtitle: "15 个让你效率翻倍的快捷键"
course: "OpenCode 中文实战课"
stage: "第二阶段"
lesson: "2.3"
duration: "8 分钟"
practice: "10 分钟"
level: "新手"
description: "精选 OpenCode v2.6.3 中 15 个最高频的 TUI 快捷键，涵盖 Shift+Tab 切换 Agent、Leader 键组合、命令面板、模型与会话管理、撤销重做及 cli.json 自定义入口。"
tags:
  - "快捷键"
  - "效率"
  - "日常使用"
prerequisite:
  - "2.1 界面与操作"
---

# 常用快捷键推荐

> 💡 **一句话总结**：记住这 15 个快捷键，日常操作效率翻倍（已对齐 OpenCode `v2.6.3`）。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/2-daily/03-shortcuts-notes.mini.webp"
     alt="常用快捷键推荐学霸笔记"
     data-zoom-src="/images/2-daily/03-shortcuts-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 用快捷键快速新建、切换、撤销和重做会话
- 用 `Shift+Tab` 一键切换 Build / Plan 等主 Agent，用 `Ctrl+X` → `M` / `F2` 秒切模型
- 掌握 Leader 键三步法与 `Ctrl+Alt+K` 实时快捷键提示面板
- 知道想改快捷键时去 `~/.config/opencode/cli.json` 怎么配

---

## 你现在的困境

- 每次新建会话都要打 `/new`，切模型还要打 `/models`
- 升到 v2 后按 `Tab` 切不了 Agent，按 `Ctrl+X` → `T` 弹出来的不是主题而是终端
- 想撤销 AI 的改动，或者想中途打断跑偏的回复，不知道按哪个键
- 长对话只能拿鼠标慢慢滚

---

## 什么时候用这一招

- 当你需要：高频在 OpenCode TUI 中日常开发
- 而且不想：反复敲斜杠命令或来回切鼠标

---

## 🎒 开始前的准备

> 确保你已经完成以下事项：

- [ ] 完成了 [2.1 界面与操作](./01-interface)
- [ ] 能正常和 AI 对话

---

## 核心思路

### Leader 键机制（先搞懂这个）

OpenCode TUI 使用 **Leader 键**（默认 <kbd>Ctrl</kbd>+<kbd>X</kbd>，等待超时默认 `2000` 毫秒）作为快捷键前缀，避免和终端自带快捷键打架。

::: info 🤔 什么是 Leader 键？
Leader 键类似 Vim 的 `<Leader>`，或者游戏里的「组合技前摇」。它本身不触发功能，而是一个**前缀键**。

按下 Leader 键并松开后，OpenCode 会等待 2 秒，接住你按下的下一个键，两者合成一条完整指令。误按了可以按 `Esc` 取消。
:::

**操作方式（三步法）**：

```text
┌─────────────────────────────────────────────────────────────┐
│  第 1 步          第 2 步          第 3 步                   │
│  按下 Ctrl+X  →   松开所有键   →   按下字母键（如 N）        │
│                                                             │
│  ⚠️ 关键：第 2 步必须松开！不是三个键同时按住！              │
└─────────────────────────────────────────────────────────────┘
```

**举例说明**：

| 你想做什么 | 正确操作 | 常见错误 |
| --- | --- | --- |
| 新建会话 | 按 `Ctrl+X` → 松开 → 按 `N` | ❌ 同时按住 `Ctrl+X+N` |
| 打开会话列表 | 按 `Ctrl+X` → 松开 → 按 `L` | ❌ 按住 `Ctrl` 不放先按 `X` 再按 `L` |
| 切换模型 | 按 `Ctrl+X` → 松开 → 按 `M` | ❌ 按完 `Ctrl+X` 隔了超过 2 秒才按 `M` |

::: tip 💡 练习技巧与速查面板
刚开始可以刻意放慢节奏：按 `Ctrl+X` 后松手，心里默数半秒再按字母键。

随时按 <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>K</kbd>（`which-key.toggle`）可以开关内置的 **which-key 快捷键提示面板**，忘了哪个键直接当场看。
:::

### 本课精选标准

OpenCode `v2.6.3` 内置了 253 个可配置 TUI 键绑定，本课按三个标准挑出最值得先背下来的 **15 个**：

1. **高频使用** - 几乎每天都会按
2. **省时间** - 比打斜杠命令快得多
3. **好记** - 多数是英文首字母或通用习惯

---

## 精选 15 个快捷键

<AdInArticle />

### 🔥 第一梯队：每天必用（6 个）

先记住这 6 个，日常对话立马顺手很多（发送消息直接按 <kbd>Enter</kbd>）：

| # | 快捷键 | 功能 | 说明 |
| --- | --- | --- | --- |
| 1 | <kbd>Shift</kbd>+<kbd>Enter</kbd> | **换行（不发送）** | 写多行提示词；也可按 <kbd>Ctrl</kbd>+<kbd>J</kbd>、<kbd>Ctrl</kbd>+<kbd>Enter</kbd>、<kbd>Alt</kbd>+<kbd>Enter</kbd> |
| 2 | <kbd>Ctrl</kbd>+<kbd>C</kbd> | 清空输入 / 关弹窗 / 退出 | 有弹窗先清弹窗输入或关弹窗，输入框有字清空，全空时退出 |
| 3 | <kbd>Escape</kbd>（连按两次） | 中断 AI 响应 | AI 生成时 **5 秒内按两次** 立即中断；想把阻塞命令放后台按 <kbd>Ctrl</kbd>+<kbd>B</kbd> |
| 4 | <kbd>↑</kbd> / <kbd>↓</kbd> | 翻阅历史输入 | 输入框为空，或光标位于首行开头 / 末行结尾时翻找历史提示词 |
| 5 | <kbd>Shift</kbd>+<kbd>Tab</kbd> | **切换主 Agent** | 在 Build / Plan 等主 Agent 间循环切换（v2 默认键；`Tab` 专留给自动补全） |
| 6 | <kbd>Ctrl</kbd>+<kbd>P</kbd> | 命令面板 | 同 VS Code；v2.6.3 起还可按 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> 或 <kbd>Super</kbd>+<kbd>K</kbd>（macOS 为 `Cmd+K`），记不住任何命令都能直接搜索触发 |

::: tip 💡 注意 v2 默认键变化
从 OpenCode v2 开始，切换主 Agent（`agent.cycle`）的默认快捷键由旧版 `Tab` 改成了 **`Shift+Tab`**，把 `Tab` 专留给输入区 `@文件` 和 `/命令` 自动补全，敲补全时再也不会误切 Agent。

v2.6.3 又给命令面板（`command.palette.show`）加了两个默认键：除了原来的 `Ctrl+P`，`Ctrl+Shift+P` 和 `Super+K` 也能打开。习惯 VS Code 的 `Ctrl+Shift+P` 或 JetBrains 系的 `Cmd+K` 的同学可以无缝迁移。
:::

::: details 📦 Ctrl+C 在不同状态下的真实行为
- **有弹出对话框时**：若弹窗里的搜索/输入框有文字先清空文字，再按一次关闭对话框；
- **主输入框有内容时**：清空输入框（不退出）；
- **处于 `!` Shell 模式且输入框为空时**：退出 Shell 模式回到正常输入；
- **主输入框为空且无弹窗时**：退出 OpenCode（<kbd>Ctrl</kbd>+<kbd>D</kbd> 在输入框为空时同样直接退出，有内容时则删除光标处字符）。
:::

### ⚡ 第二梯队：会话与模型（5 个）

管理会话和切模型全靠这 5 个（按英文首字母记）：

| # | 快捷键 | 功能 | 记忆技巧 |
| --- | --- | --- | --- |
| 7 | <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>N</kbd> | 新建会话 | **N**ew（等同 `/new`） |
| 8 | <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>L</kbd> | 会话列表 | **L**ist（等同 `/sessions`） |
| 9 | <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>M</kbd> | 模型列表 | **M**odel（等同 `/models`） |
| 10 | <kbd>F2</kbd> | 切换最近模型 | 反向切换按 <kbd>Shift</kbd>+<kbd>F2</kbd> |
| 11 | <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>U</kbd> / <kbd>R</kbd> | 撤销 / 重做消息 | **U**ndo / **R**edo（带 Git 快照文件回滚） |

### 🎯 第三梯队：效率进阶（4 个）

这 4 个在长对话、看终端和复制结果时特别顺手：

| # | 快捷键 | 功能 | 使用场景 |
| --- | --- | --- | --- |
| 12 | <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>Y</kbd> | 复制上一条 AI 回复 | **Y**ank，直接复制最新助手回复纯文本到剪贴板 |
| 13 | <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>C</kbd> | 压缩上下文 | **C**ompact，长对话接近上下文上限时手动压缩 |
| 14 | <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>T</kbd> | 切换持久化终端面板 | **T**erminal，v2.6.3 一键开关右侧终端面板（切主题改用 `/themes`） |
| 15 | <kbd>PageUp</kbd> / <kbd>PageDown</kbd> | 翻页浏览长对话 | 也可按 `Ctrl+Alt+B` / `Ctrl+Alt+F` 翻页 |

> 顺手多记两个常用键：<kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>B</kbd> 切换右侧信息侧边栏，<kbd>Ctrl</kbd>+<kbd>T</kbd> 切换当前模型的推理变体（Reasoning Effort）。
>
> v2.6.3 还新增了一对好用的键：<kbd>Super</kbd>+<kbd>Alt</kbd>+<kbd>[</kbd> / <kbd>]</kbd>（`session.message.user.previous` / `next`）在**你发过的用户消息**之间前后跳转，长对话里回头找自己某条提示词很省事。`Super` 在 macOS 上是 `Cmd`，在 Linux / Windows 上是 `Win` 键；如果这个组合被你的桌面环境占了，可以去 `cli.json` 改绑。

### 🧑‍💻 程序员专属：输入框 Readline 快捷键

如果你习惯在 bash / zsh 或 Emacs 里编辑命令行，输入框里这些键开箱即用：

| 快捷键 | 功能 | Readline 风格 |
| --- | --- | --- |
| <kbd>Ctrl</kbd>+<kbd>A</kbd> | 光标跳到行首 | ✅ |
| <kbd>Ctrl</kbd>+<kbd>E</kbd> | 光标跳到行尾 | ✅ |
| <kbd>Ctrl</kbd>+<kbd>K</kbd> | 删除光标到行尾 | ✅ |
| <kbd>Ctrl</kbd>+<kbd>U</kbd> | 删除光标到行首 | ✅ |
| <kbd>Ctrl</kbd>+<kbd>W</kbd> | 删除上一个单词 | ✅ |
| <kbd>Alt</kbd>+<kbd>B</kbd> | 后退一个单词 | ✅ |
| <kbd>Alt</kbd>+<kbd>F</kbd> | 前进一个单词 | ✅ |

::: details 📦 什么是 Readline 风格？
Readline 是 Unix / Linux 终端的标准行编辑快捷键规范，bash、zsh 和各类 REPL 都沿用这套按键。OpenCode TUI 默认兼容这些编辑键，写长提示词时不用伸手去够方向键。
:::

---

## 跟我做

### 第 1 步：练习换行输入

**为什么**  
写多行需求描述时，需要换行而不是把半截话发出去。

1. 在输入框输入 `第一行`
2. 按 <kbd>Shift</kbd>+<kbd>Enter</kbd>
3. 输入 `第二行`

**你应该看到**：输入框里出现两行文字，消息没有发送。

::: warning ⚠️ 按 Shift+Enter 直接发送了？
部分终端默认不发送 `Shift+Enter` 扩展键序列。可以立刻改用 <kbd>Ctrl</kbd>+<kbd>J</kbd> 换行（几乎所有终端都原生支持），或参考 [5.6b 快捷键](../5-advanced/06b-keybinds) 配置 Windows Terminal。
:::

### 第 2 步：练习切换 Agent 与历史记录

**为什么**  
先用 Plan 讨论方案、再切 Build 改代码，是最高频的组合动作；翻历史输入则省得重复打字。

1. 在输入框状态直接按 <kbd>Shift</kbd>+<kbd>Tab</kbd>，观察界面底部 Agent 指示在 **Build** 和 **Plan** 之间切换
2. 再按一次 <kbd>Shift</kbd>+<kbd>Tab</kbd> 切回原来的 Agent
3. 发送一条消息（如 `你好`），等输入框为空后按 <kbd>↑</kbd>

**你应该看到**：按 <kbd>Shift</kbd>+<kbd>Tab</kbd> 时 Agent 切换且不干扰输入补全；按 <kbd>↑</kbd> 后输入框自动填回你刚发过的 `你好`。

### 第 3 步：练习 Ctrl+C

**为什么**  
快速清空草稿、关闭弹窗，或在空状态退出应用。

1. **清空输入**：在输入框随便敲几个字，按 <kbd>Ctrl</kbd>+<kbd>C</kbd> → **你应该看到**：输入框瞬间清空。
2. **关闭弹窗**：按 <kbd>Ctrl</kbd>+<kbd>P</kbd> 打开命令面板，再按 <kbd>Ctrl</kbd>+<kbd>C</kbd>（或 <kbd>Esc</kbd>）→ **你应该看到**：弹窗关闭，回到主界面。
3. **退出应用**：确认输入框为空且无弹窗，再按 <kbd>Ctrl</kbd>+<kbd>C</kbd> → **你应该看到**：OpenCode 退出。

### 第 4 步：练习 Leader 键组合

**为什么**  
会话、模型、终端、复制全靠 Leader 键驱动，练顺这两下就打通一半操作。

1. 按下 <kbd>Ctrl</kbd>+<kbd>X</kbd>
2. **松开所有键**
3. 按下 <kbd>N</kbd>

**你应该看到**：新建了一个干净的会话。

接着再试一次打开会话列表和终端面板：

1. 按 <kbd>Ctrl</kbd>+<kbd>X</kbd> → 松开 → 按 <kbd>L</kbd> → **你应该看到**：弹出会话列表（按 <kbd>Esc</kbd> 关闭）。
2. 按 <kbd>Ctrl</kbd>+<kbd>X</kbd> → 松开 → 按 <kbd>T</kbd> → **你应该看到**：右侧展开持久化终端面板（再按一次收起）。

### 第 5 步：练习撤销重做

**为什么**  
AI 改偏了或回复不满意时，一键退回上一轮状态。

1. 发送一条测试消息给 AI
2. 等回复结束后，按 <kbd>Ctrl</kbd>+<kbd>X</kbd> → 松开 → 按 <kbd>U</kbd>

**你应该看到**：刚才的消息和回复被撤销（原提示词会回填到输入框方便你改写）。

再按 <kbd>Ctrl</kbd>+<kbd>X</kbd> → 松开 → 按 <kbd>R</kbd> 可以恢复刚才撤销的内容。

### 第 6 步：练习中断 AI 响应

**为什么**  
模型跑偏或输出太长时及时止损，省 Token 也省时间。

1. 发送一个需要较长输出的问题
2. 在 AI 正在生成时，**5 秒内连续按两次 <kbd>Escape</kbd>**（第一次按会进入中断提示状态，第二次按真正中断）

**你应该看到**：AI 立刻停止生成，你可以接着补充或纠正指令。

---

## 自定义快捷键在哪里改？

如果默认键位和你常用的终端或 tmux 撞车，**不要去改主配置 `opencode.json` 或旧版 `tui.json`**。

在 OpenCode `v2.6.3` 中，所有 TUI 快捷键统一写在全局 **`~/.config/opencode/cli.json`** 的顶层 **`keybinds`** 字段下（注意是复数 `keybinds`，命令名采用点号分隔，保存后热重载立即生效）：

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "keybinds": {
    "leader": "ctrl+x",
    "agent.cycle": "shift+tab",
    "session.background": "<leader>z", // 例如避开 tmux 默认前缀 Ctrl+B
    "theme.switch": "<leader>T"        // 单独给主题列表绑一个不冲突的键
  }
}
```

> 如果你使用的是图形桌面端 **OpenCode Desktop**，桌面端不读取 `cli.json`，直接在应用内 **Settings › Shortcuts** 可视化重新录制即可（详见 [2.7 OpenCode Desktop 桌面端实战](./07-desktop-app)）。

---

## 检查点 ✅

> 全部通过就能轻松上手日常快捷键

- [ ] <kbd>Shift</kbd>+<kbd>Enter</kbd>（或 <kbd>Ctrl</kbd>+<kbd>J</kbd>）能换行而不发送
- [ ] <kbd>Shift</kbd>+<kbd>Tab</kbd> 能切换主 Agent，<kbd>Tab</kbd> 保留给补全
- [ ] <kbd>↑</kbd> 能翻阅历史输入，<kbd>Ctrl</kbd>+<kbd>C</kbd> 能清空输入和关闭弹窗
- [ ] <kbd>Ctrl</kbd>+<kbd>X</kbd> → 松开 → <kbd>N</kbd> / <kbd>L</kbd> / <kbd>T</kbd> 能新建会话、打开列表、开关终端面板
- [ ] 5 秒内连按两次 <kbd>Escape</kbd> 能中断 AI 响应
- [ ] 知道自定义 TUI 快捷键写在 `~/.config/opencode/cli.json` 的 `keybinds` 中

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 按 `Tab` 不切换 Agent 了 | v2 起切换 Agent 默认改为 `Shift+Tab`，`Tab` 专用于自动补全 | 改按 <kbd>Shift</kbd>+<kbd>Tab</kbd>，或在 `cli.json` 中自定义 `agent.cycle` |
| 按 `Ctrl+X` → `T` 弹出终端而非主题 | v2.6.3 中 `<leader>t` 改为 `terminal.toggle` | 切主题输入 `/themes`，或给 `theme.switch` 另绑按键（如 `<leader>T`） |
| 按一次 `Esc` 没停住 AI 回复 | 为防误触，`session.interrupt` 需要 5 秒内按两次 `Esc` | 看到提示后 5 秒内再按一次 <kbd>Esc</kbd> |
| `Shift+Enter` 不换行直接发送 | 终端未发送扩展修饰键序列 | 改用 <kbd>Ctrl</kbd>+<kbd>J</kbd>，或按 [5.6b 快捷键](../5-advanced/06b-keybinds) 配置终端 |
| 按 `Ctrl+X` 再按 `N` 没反应 | 没松开 `Ctrl+X` 就按了 `N`，或超过 2 秒超时 | 先松开所有键，2 秒内按 `N`；也可在 `cli.json` 调大 `leader.timeout` |
| **Ctrl+C 不是复制** | 用于清空输入、关弹窗或退出 | 复制最新 AI 回复用 `Ctrl+X` → `Y`，或用终端选中复制（`Cmd+C` / `Ctrl+Shift+C`） |
| **Ctrl+Z 意外把程序挂起** | 在支持 POSIX 挂起的终端中 `Ctrl+Z` 是 `terminal.suspend` | 输入 `fg` 回车即可恢复；不想挂起可在 `cli.json` 把 `"terminal.suspend": false`（不支持挂起的终端会自动把 `Ctrl+Z` 合并为输入撤销） |
| 改了 `opencode.json` 或 `tui.json` 不生效 | v2 的 TUI 快捷键统一收口在 `~/.config/opencode/cli.json` | 写入 `~/.config/opencode/cli.json` 的顶层 `keybinds` |

---

## 快捷键速记口诀

```text
回车发送，Shift 换行（或 Ctrl+J）
Shift+Tab 切 Agent，Tab 专心做补全
连按两下 Esc 立刻停，Ctrl+B 扔后台
上箭头翻历史，Ctrl+C 关框清输入
Leader（Ctrl+X）松手再按字母：
N 新建，L 列表，M 模型，T 终端
U 撤销，R 重做，Y 复制，C 压缩
忘了按 Ctrl+Alt+K，提示面板直接看
```

---

## 本课小结

你学会了：

1. **基础编辑与控制**：<kbd>Shift</kbd>+<kbd>Enter</kbd> / <kbd>Ctrl</kbd>+<kbd>J</kbd> 换行、<kbd>Ctrl</kbd>+<kbd>C</kbd> 清空/关弹窗/退出、连按两次 <kbd>Esc</kbd> 中断响应、<kbd>↑</kbd>/<kbd>↓</kbd> 翻历史
2. **v2 核心变化**：<kbd>Shift</kbd>+<kbd>Tab</kbd> 切换主 Agent、<kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>T</kbd> 切换持久化终端面板、<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>K</kbd> 随时查 `which-key` 面板、命令面板新增 `Ctrl+Shift+P` / `Super+K`
3. **Leader 键三步法**：<kbd>Ctrl</kbd>+<kbd>X</kbd> → 松开 → 字母键（N/L/M/U/R/Y/C/T）
4. **自定义位置**：所有 TUI 快捷键统一在 `~/.config/opencode/cli.json` 的顶层 `keybinds` 中配置，保存即热重载

---

## 想要更多？

- [快捷键速查表](../appendix/keybinds) - TUI、Desktop、内置浏览器与 IDE 扩展打印版完整速查
- [5.6b 快捷键](../5-advanced/06b-keybinds) - `cli.json` 点号键名定制、防 tmux 冲突方案与终端兼容配置

---

## 下一课预告

> 下一课我们学习 **[全局提示词](./04-global-rules)**，让 AI 永久记住你的工作习惯。
>
> 你会学到：
> - 创建 `AGENTS.md` 规则文件，不用每次都说「用中文回复」
> - 全局规则 vs 项目规则的生效范围与优先级
> - 开箱即用的实用规则模板

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.6.3`（commit `af61279cc079a90a911258eea4d20790a4ad2ac7`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| TUI 全部 253 个默认快捷键与点号键名 Schema | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L41-L313) | 41-313 |
| `cli.json` 的 `keybinds` / `leader.timeout` 定义与 `terminal.suspend` 回退 | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L70-L89) / [`#L295-L310`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L295-L310) | 70-89, 295-310 |
| `~/.config/opencode/cli.json` 路径加载与 Schema URL | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/config.ts#L26-L38) / [`schema.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/schema.ts#L4-L10) | 26-38 / 4-10 |
| `Escape` 5 秒连按两次中断（`session.interrupt`） | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/index.tsx#L595-L625) | 595-625 |
| 历史翻页条件（`prompt.history.previous` / `next`）与 Shell 模式退出 | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/index.tsx#L1148-L1163) / [`#L1187-L1209`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/index.tsx#L1187-L1209) / [`#L1223-L1249`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/index.tsx#L1223-L1249) | 1148-1163, 1187-1209, 1223-1249 |
| `Ctrl+C` 关弹窗 / 清空弹窗输入 | [`packages/tui/src/ui/dialog.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/ui/dialog.tsx#L454-L495) | 454-495 |
| 输入框为空时 `app.exit`（`Ctrl+C` / `Ctrl+D`）退出判定 | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/app.tsx#L1396-L1403) | 1396-1403 |

**核心默认值核对（`packages/tui/src/config/keybind.ts`）**：
- `leader = "ctrl+x"`（第 46 行）
- `app.exit = "ctrl+c,ctrl+d,<leader>q"`（第 48 行）
- `command.palette.show = "ctrl+p,ctrl+shift+p,super+k"`（第 57 行，v2.6.3 由 `ctrl+p` 扩展）
- `session.sidebar.toggle = "<leader>b"`（第 96 行）、`terminal.toggle = "<leader>t"`（第 100 行）
- `session.new = "<leader>n"`（第 110 行）、`session.list = "<leader>l"`（第 111 行）
- `session.interrupt = "escape"`（第 130 行）、`session.background = "ctrl+b"`（第 131 行）、`session.compact = "<leader>c"`（第 132 行）
- `model.list = "<leader>m"`（第 169 行）、`model.cycle_recent = "f2"`（第 170 行）、`agent.cycle = "shift+tab"`（第 178 行）
- `session.page.up = "pageup,ctrl+alt+b,kppageup"`（第 183 行）、`session.page.down = "pagedown,ctrl+alt+f,kppagedown"`（第 184 行）
- `session.message.user.next = "super+alt+]"`（第 193 行）、`session.message.user.previous = "super+alt+["`（第 194 行，v2.6.3 由 `none` 启用）
- `messages.copy = "<leader>y"`（第 196 行）、`session.undo = "<leader>u"`（第 197 行）、`session.redo = "<leader>r"`（第 198 行）
- `prompt.clear = "ctrl+c"`（第 210 行）、`input.submit = "return"`（第 212 行）、`input.newline = "shift+return,ctrl+return,alt+return,ctrl+j"`（第 213 行）
- `prompt.history.previous = "up"`（第 248 行）、`prompt.history.next = "down"`（第 249 行）、`which-key.toggle = "ctrl+alt+k"`（第 298 行）

</details>
