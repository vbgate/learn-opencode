---
title: "管理对话"
subtitle: "高效管理你的会话"
course: "OpenCode 中文实战课"
stage: "第二阶段"
lesson: "2.2"
duration: "24 分钟"
practice: "20 分钟"
level: "新手"
description: "学会用 /new 新建会话、/sessions 切换、/rename 命名、/undo 撤销、/export 导出，用 opencode session export 和 import 备份恢复，并从任意消息 Fork 分叉会话，全部对齐 OpenCode v2.5.1。"
tags:
  - "会话"
  - "撤销"
  - "导出"
  - "导入"
  - "Fork"
prerequisite:
  - "2.1 界面与基础操作"
---

# 管理对话

> 💡 **一句话总结**：用 `/new` 新建会话，用 `/sessions` 切换，用 `/rename` 命名，用 `/undo` 撤销，用 `/export` 导出；要换机器备份，用 `opencode session export` 和 `opencode session import`。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/2-daily/sessions-notes.mini.webp" 
     alt="管理对话学霸笔记" 
     data-zoom-src="/images/2-daily/sessions-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 创建、切换、重命名和删除会话
- 撤销 AI 的错误操作，顺便把上一句提示词改一改再发
- 导出对话记录（Markdown 和 JSON 两种格式）
- 用 CLI 把会话备份成文件，或者在另一台机器上恢复
- Fork 会话，从某条消息之前分叉出新对话
- 压缩过长的上下文

---

## 你现在的困境

- 对话越来越长，AI 开始混淆上下文
- AI 改错了代码，不知道怎么撤销
- 重要的对话想保存下来，不知道怎么导出
- 换了台电脑，想把之前的会话带过去接着聊
- 想从对话的某个节点尝试不同方向，但不想丢掉原来的进度
- 会话一多全是默认标题，找不到上周那次对话

---

## 什么时候用这一招

- 当你需要：同时处理多个不同任务
- 而且不想：让 AI 把不相关的上下文混在一起

---

## 🎒 开始前的准备

> 确保你已经完成以下事项：

- [ ] 完成了 [2.1 界面与基础操作](./01-interface)
- [ ] 当前有一个进行中的对话
- [ ] 想练习「撤销文件改动」的话，待在一个 Git 项目里（原因见第 4 步）

---

## 核心思路
<AdInArticle />

### 为什么需要多个会话

- **隔离上下文**：不同任务用不同会话，避免 AI 混淆
- **并行工作**：一边让 AI 写代码，一边让 AI 分析文档
- **保留历史**：重要对话可以保留，随时回看

### 会话存在哪里？

OpenCode 把会话、消息等数据存进一个 SQLite 数据库，默认位置是：

```
~/.local/share/opencode/opencode.db
```

这个位置由环境变量 `XDG_DATA_HOME` 决定，没设置时就是上面的 `~/.local/share`。拿不准就问 OpenCode 自己：

```bash
# 打印数据库文件的完整路径
opencode debug paths db
```

::: details 路径说明
- 数据库文件名默认是 `opencode.db`，可以用环境变量 `OPENCODE_DB` 换一个文件。
- 会话仍然归属于各自的项目目录。TUI 和 Desktop 连的是同一个后台服务、同一个数据库，所以你在 TUI 里开的会话，打开 Desktop 就能在会话导航里接着聊（见 [2.7 OpenCode Desktop 与内置浏览器](./07-desktop-app)）。
- 从 v1 升级过来不用搬运数据：v2.5.1 读写的还是同一个文件，第一次启动时会自动把旧表里的会话迁移过来。
- 不要手工修改数据库文件。
:::

### 会话的一生

一个会话从创建到结束，经历这几个阶段：

```
创建 → 活跃对话 → 压缩（上下文太长时自动触发）→ 归档或删除
```

大多数时候你不需要关心这些，OpenCode 会自动处理。记住两件事就够：对话太长时会自动压缩（详见 [5.20 上下文压缩](/5-advanced/20-compaction)）；不用的会话可以删除。归档的会话默认不出现在 TUI 的会话列表里，CI 脚本用 `opencode run --archived` 创建的就是归档会话。

### 会话管理命令速览

| 你想做什么 | 输入 | 快捷键 |
| --- | --- | --- |
| 新建会话 | `/new` | <kbd>Ctrl</kbd>+<kbd>X</kbd> <kbd>N</kbd> |
| 查看并切换会话 | `/sessions` | <kbd>Ctrl</kbd>+<kbd>X</kbd> <kbd>L</kbd> |
| 打开最近的会话或项目 | `/open` | <kbd>Ctrl</kbd>+<kbd>O</kbd> |
| 给会话改名 | `/rename 新标题` | <kbd>Ctrl</kbd>+<kbd>R</kbd> |
| 撤销上一条消息 | `/undo` | <kbd>Ctrl</kbd>+<kbd>X</kbd> <kbd>U</kbd> |
| 重做 | `/redo` | <kbd>Ctrl</kbd>+<kbd>X</kbd> <kbd>R</kbd> |
| 压缩上下文 | `/compact` | <kbd>Ctrl</kbd>+<kbd>X</kbd> <kbd>C</kbd> |
| 导出对话 | `/export` | <kbd>Ctrl</kbd>+<kbd>X</kbd> <kbd>X</kbd> |
| 分叉会话 | `/fork` | 默认没有 |
| 跳到某条消息 | `/timeline` | <kbd>Ctrl</kbd>+<kbd>X</kbd> <kbd>G</kbd> |

表里的 <kbd>Ctrl</kbd>+<kbd>X</kbd> 是 Leader 键：先按它，松开，再按第二个键。`/sessions` 也可以写成 `/resume` 或 `/continue`。

::: info v1 命令迁移提示
v1 的顶层 `opencode export`、`opencode import` 在 v2.5.1 已并入会话子命令，写成 `opencode session export`、`opencode session import`；命令行里没有 `session rename` 和 `session fork`，改名和分叉在 TUI 里做。完整对照见 [CLI 命令参考](/appendix/cli) 和 [迁移指南](/appendix/migration)。
:::

---

## 跟我做

### 第 1 步：新建一个会话

**为什么**
开始新任务时用新会话，之前的上下文不会混进来。

操作：输入 `/new`，在补全菜单里选中它，按 <kbd>Enter</kbd>。

也可以用快捷键：按 <kbd>Ctrl</kbd>+<kbd>X</kbd>，松开，再按 <kbd>N</kbd>。

**你应该看到**：界面回到新会话的起始状态，输入框是空的。刚才的会话没有被删，只是切走了。

### 第 2 步：给会话命名

**为什么**
没改过名的会话，标题要么是自动生成的，要么是 `New session - 时间戳`，会话一多就分不清。起一个自己认得的名字。

在新会话里先发一句话，然后输入：

```
/rename 重构练习
```

**你应该看到**：打开 `/sessions`，这条会话的标题已经变成「重构练习」。

想手输标题，按 <kbd>Ctrl</kbd>+<kbd>R</kbd>：会弹出 Rename session 输入框，里面预填了当前标题，改完按 <kbd>Enter</kbd> 确认。

::: tip 💡 `/new` 不带标题
v2.5.1 的 `/new` 不接受参数，不能靠它命名。命名的活交给 `/rename`。
:::

::: warning ⚠️ `/rename` 后面别留空
只输入 `/rename` 就回车，不会弹出输入框，而是让 OpenCode 重新生成一次自动标题，你手动改过的名字会被覆盖。想重新生成标题时，这倒是个办法。
:::

### 第 3 步：查看并切换会话

**为什么**
同时开着几个会话时，得知道怎么找回来。

输入 `/sessions`，或者按 <kbd>Ctrl</kbd>+<kbd>X</kbd> 再按 <kbd>L</kbd>。

**你应该看到**（示意）：一个标题为 Sessions 的列表，默认只列当前目录的会话。置顶的排在最上面（Pinned），其余按更新日期分组（Today、具体日期）。

```
┌──────────────────────────────────────────────────────────────┐
│ Sessions for my-project                                      │
│ Search sessions in my-project                                │
│                                                              │
│  Pinned                                                      │
│   重构练习                                         ses_…a1b2 │
│  Today                                                       │
│  ▸ 添加用户接口                                    ses_…c3d4 │
│    修复登录 Bug                                    ses_…e5f6 │
│                                                              │
│  pin/unpin ctrl+f    rename ctrl+r    delete ctrl+d          │
│                           all projects ctrl+a                │
└──────────────────────────────────────────────────────────────┘
```

在列表里能做的事：

| 按键 | 作用 |
| --- | --- |
| 直接打字 | 按标题过滤；粘贴完整会话 ID 可以精确定位 |
| <kbd>↑</kbd> <kbd>↓</kbd> 然后 <kbd>Enter</kbd> | 切换到选中的会话 |
| <kbd>Ctrl</kbd>+<kbd>A</kbd> | 在「当前目录」和「所有项目」之间切换 |
| <kbd>Ctrl</kbd>+<kbd>R</kbd> | 重命名选中的会话 |
| <kbd>Ctrl</kbd>+<kbd>F</kbd> | 置顶或取消置顶（开着标签页时没有这一项） |
| <kbd>Ctrl</kbd>+<kbd>D</kbd> | 删除，要按两次确认 |
| <kbd>Esc</kbd> | 关闭列表 |

开着标签页的时候，还能用 <kbd>Ctrl</kbd>+<kbd>Tab</kbd>、<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Tab</kbd> 在已打开的标签间切换，<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>T</kbd> 恢复刚关掉的标签。

### 第 4 步：撤销上一条消息

**为什么**
AI 会做错事。撤销能把对话退回去，顺便让你改一下刚才那句话。

::: warning ⚠️ 前提条件
`/undo` 还原**文件改动**需要项目是 **Git 仓库**，因为还原靠的是 Git 快照。对话记录本身不受这个限制。

| 项目类型 | 还原文件改动 | 回退对话记录 |
| --- | --- | --- |
| Git 项目 | ✅ | ✅ |
| 非 Git 项目 | ❌ | ✅ |

下面的测试请在一个 Git 项目里做。如果当前目录不是 Git 仓库，先执行 `git init`。
:::

先让 AI 做一个操作（比如创建文件）：

```
创建一个 test.txt 文件，内容写 "hello"
```

等它做完，输入 `/undo`（或者按 <kbd>Ctrl</kbd>+<kbd>X</kbd> 再按 <kbd>U</kbd>）。

`/undo` 会做三件事：

1. 找到你上一条发出去的消息，把那句话放回输入框，你可以改完再发
2. 中断正在跑的任务
3. 把会话回退到那条消息之前；Git 项目里，AI 在这之后改动的文件一并还原

**你应该看到**（Git 项目）：`test.txt` 被删除，恢复到操作前的状态；输入框里出现你刚才那句话。

**你应该看到**（非 Git 项目）：对话回退、提示词回到输入框，但文件改动保留。

撤销之后输入 `/redo`（或者按 <kbd>Ctrl</kbd>+<kbd>X</kbd> 再按 <kbd>R</kbd>）可以重做：文件恢复到撤销前的样子，输入框里被放回的那句话也会清掉。没有可撤销的内容时，会提示 `Nothing to undo`。

### 第 5 步：压缩过长的上下文

**为什么**
对话太长会占用 Token，压缩后可以节省成本。

输入 `/compact`（或者按 <kbd>Ctrl</kbd>+<kbd>X</kbd> 再按 <kbd>C</kbd>）。

**你应该看到**：AI 会总结之前的对话，然后清理旧消息

### 第 6 步：导出对话记录

**为什么**
保存重要对话，方便日后查阅，或者发给别人。

输入 `/export`（或者按 <kbd>Ctrl</kbd>+<kbd>X</kbd> 再按 <kbd>X</kbd>）。

**你应该看到**：Export session 对话框，有这几项可以调：

| 选项 | 可选值 | 说明 |
| --- | --- | --- |
| Format | `markdown` / `json` | 导出格式，默认 `markdown` |
| Location | `project` / `temp` | 保存到当前目录，还是系统临时目录 |
| Thinking（仅 `markdown`） | `include` / `exclude` | 要不要带上 AI 的思考过程 |
| Tools（仅 `markdown`） | `include` / `exclude` | 要不要带上工具调用 |
| Sanitize（仅 `json`） | `on` / `off` | 脱敏：遮盖对话和文件里的敏感内容 |

<kbd>↑</kbd> <kbd>↓</kbd> 选行，<kbd>←</kbd> <kbd>→</kbd> 或空格改值。按 <kbd>Enter</kbd> 保存到文件，按 <kbd>c</kbd> 复制到剪贴板。

保存后你会看到 Session exported，下面是文件路径：`session-<随机串>.md` 或 `session-<随机串>.json`。Markdown 文件开头是会话标题、Session ID 和创建、更新时间，正文按 `## User`、`## Assistant` 分段。

### 第 7 步：用 CLI 导出和导入会话

**为什么**
`/export` 要在 TUI 里点选。写脚本备份、或者在另一台机器上恢复时，用命令行更省事。v2.5.1 的这两个命令在 `opencode session` 下面。

**导出**：

```bash
# 先找到会话 ID：三列依次是 ID、标题、更新时间，没有表头
opencode session list -n 5

# 你会看到（列之间其实是制表符，这里用空格示意；时间格式随系统区域设置变化）：
# ses_7Kd2Qx…  修复登录 Bug  2026/12/13 14:30:12
# ses_9Qm4Zt…  添加用户接口  2026/12/12 09:05:41

# 导出指定会话，重定向到文件
opencode session export ses_7Kd2Qx… > backup.json

# 脱敏导出，适合发给别人
opencode session export ses_7Kd2Qx… --sanitize > backup-sanitized.json

# 不带 ID、终端可以交互时，会让你从列表里选
opencode session export > backup.json
```

`opencode session list` 在交互终端里会用分页器显示，按 <kbd>q</kbd> 退出；加了 `-n` 或 `--format json` 就直接打印。

**导入**：

```bash
# 从文件导入到当前目录
opencode session import backup.json

# 导入到指定目录
opencode session import backup.json --directory ~/projects/myapp

# 也可以给一个 URL，内容必须是导出的 JSON
opencode session import https://example.com/backup.json
```

**你应该看到**：`Imported session: ses_…`。回到 TUI 用 `/sessions` 就能找到它。

几点说明：

- 导入接口接受旧版本导出的记录，接口说明里写的是「Accepts transcripts exported by earlier releases」。
- 提示 `Session already exists` 表示这个会话已经导入过，不是报错。
- v2.5.1 已经移除会话分享：没有 `/share`，旧的 `opncd.ai` 分享链接也不能再导入。想把对话给别人，导出文件发过去就行。

### 第 8 步：删除会话，以及启动时直接回到某个会话

**为什么**
不用的会话占列表；常用的会话想一启动就打开。

删除用 CLI，会话和它的子会话一起删：

```bash
opencode session delete ses_7Kd2Qx…
# 你会看到：Session ses_7Kd2Qx… deleted
```

下次启动时指定会话：

```bash
# 继续当前目录最近的一次会话
opencode -c

# 打开指定会话；ID 不存在时，用这个 ID 新建一个
opencode -s ses_7Kd2Qx…

# 启动后自动把这句话发给 AI（只发一次）
opencode --prompt "继续上次的重构"
```

注意两点：启动 TUI 的 `opencode` 没有 `--fork` 参数，分叉用 TUI 里的 `/fork`；想在续聊前先分叉，用 `opencode run -c --fork "..."` 或 `opencode mini -c --fork`。

### 第 9 步：Fork 会话

**为什么**
有时候你想从对话的某个节点分叉出去，试另一个方向，又不想丢掉原来的对话。Fork 就是干这个的。

输入 `/fork`。

**你应该看到**（示意）：Fork session 列表。第一项是 Full session，复制整段历史；下面是你发过的每一条消息，从新到旧排，右侧是发送时间。选某一条，新会话只保留这条消息**之前**的历史。

```
┌──────────────────────────────────────────────────────────────┐
│ Fork session                                                 │
│                                                              │
│  Full session                                                │
│  帮我加一个导出按钮                                    14:20 │
│  重构日期工具函数                                      11:05 │
│  梳理一下这个模块的结构                                10:02 │
└──────────────────────────────────────────────────────────────┘
```

选好之后按 <kbd>Enter</kbd>，OpenCode 会切到新会话，提示 `Forked session`。选某条消息分叉时，那条消息的文字会放回新会话的输入框，改一改就能重发。原会话不受影响。

新会话的标题是 `原标题 (fork #1)`；对分叉出来的会话再 Fork，标题变成 `(fork #2)`，以此类推。

也可以走 `/timeline`：在时间线里选中一条消息，回车打开 Message Actions，里面有 Fork。

`/fork` 默认没有快捷键。想绑一个，编辑 `~/.config/opencode/cli.json`：

```json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "keybinds": {
    "session.fork": "<leader>k"
  }
}
```

保存后重新打开 TUI，按 <kbd>Ctrl</kbd>+<kbd>X</kbd> 再按 <kbd>K</kbd> 就能 Fork。`k` 是默认没被占用的键，你可以换成别的。`<leader>f` 在 v2.5.1 默认绑给了会话内查找（`session.find`，实验性功能，默认不启用），别再用它。TUI 的配置都放在 `cli.json` 里，不写进 `opencode.json`，更多见 [快捷键速查表](/appendix/keybinds)。

---

## 检查点 ✅

> 全部通过才能继续

- [ ] `/new` 能创建新会话
- [ ] `/rename 标题` 能给会话改名
- [ ] `/sessions` 能看到会话列表并切换
- [ ] `/undo` 能回退对话（Git 项目还能还原文件）
- [ ] `/export` 能导出 Markdown 和 JSON
- [ ] `opencode session export` 能导出 JSON，`opencode session import` 能导入
- [ ] `/fork` 能从某条消息分叉出新会话

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| `/undo` 后文件没还原 | 当前目录不是 Git 仓库 | 切换到 Git 项目，或先执行 `git init` |
| 输入 `/undo` 提示 `Nothing to undo` | 会话里还没有你发出去的消息 | 先发一条消息再撤销 |
| `/undo` 撤销了对话但文件还在 | 非 Git 项目没有快照，还原不了文件 | 这是正常行为，只回退对话记录 |
| 会话太多找不到 | 标题都是默认的，分不清谁是谁 | 用 `/rename 标题` 命名；没开标签页时，在 `/sessions` 里按 <kbd>Ctrl</kbd>+<kbd>F</kbd> 置顶 |
| 用 `/new 标题` 起不了名字 | v2.5.1 的 `/new` 不接受参数，后面的文字不会当标题；整行回车还可能被当成普通消息发给 AI | 先 `/new`，再 `/rename 标题` |
| 手动改的标题被自动标题覆盖 | 只输入 `/rename` 就回车，等于让 AI 重新生成标题 | 想手改标题，按 <kbd>Ctrl</kbd>+<kbd>R</kbd> |
| 用 `--prompt` 启动后消息自己发出去了 | `--prompt` 的内容会自动发送一次 | 想先编辑再发，就别用 `--prompt`，启动后自己输入 |
| 找不到 `/share` | v2.5.1 已移除会话分享 | 用 `/export` 或 `opencode session export` 导出文件发给别人 |
| 旧分享链接导入失败 | 分享服务已下线，`session import` 只认导出的 JSON | 让对方用 `opencode session export` 导出文件再发你 |
| `opencode session import` 失败 | 文件不是导出的 JSON | 只能导入 `opencode session export`（或旧版本导出）的文件 |
| 导入时提示 `Session already exists` | 这个会话已经导入过 | 不是报错，直接用已有的会话 |
| `/compact` 后丢了重要信息 | 压缩会删除详细对话 | 重要信息先 `/export` 备份 |
| CI 脚本的会话挤满 TUI 列表 | 每次运行都新建会话 | 给 `opencode run` 加 `--archived`，会话以归档状态创建（`opencode session list` 仍会列出它们） |
| `opencode session export` 报错要你传 ID | 终端不能交互，弹不出选择列表 | 命令里带上会话 ID |

---

## 本课小结

你学会了：

1. 用 `/new` 新建会话，用 `/rename 标题` 命名
2. 用 `/sessions` 切换会话，在列表里直接重命名、置顶、删除
3. 用 `/undo`、`/redo` 撤销和重做（还原文件需要 Git 项目）
4. 用 `/compact` 压缩上下文
5. 用 `/export` 导出对话（Markdown 或 JSON）
6. 用 `opencode session export`、`opencode session import` 备份和恢复会话（JSON）
7. 用 `opencode -c`、`opencode -s <id>` 在启动时回到某个会话
8. 用 `/fork` 从某条消息之前分叉出新会话

---

## 下一课预告

> 下一课我们学习 **[2.3 常用快捷键推荐](./03-shortcuts)**。
>
> 你会学到：
> - Leader 键机制（<kbd>Ctrl</kbd>+<kbd>X</kbd> 前缀）
> - 15 个最实用的快捷键
> - 程序员专属的 Readline 风格快捷键

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| Leader 键默认值 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L41-L46) | 41-46 |
| 会话类快捷键默认值：导出、新建、列表、重命名、删除、压缩 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L106-L132) | 106-132 |
| 置顶、标签页切换、撤销与重做的快捷键 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L113-L120) | 113-120, 144, 197-198 |
| `session.share`、`session.unshare` 标记为已移除 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L127-L129) | 127-129 |
| `/sessions`（别名 `resume`、`continue`）、`/new`、`/open` 的定义 | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L792-L868) | 792-868 |
| `/rename`、`/timeline`、`/fork`、`/compact`、`/undo`、`/redo` | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1230-L1354) | 1230-1354 |
| `/rename` 不带名字时重新生成自动标题（`title.generate`） | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1236-L1243) | 1236-1243 |
| `title.generate` 把标题置空，交给服务器重新生成 | [`packages/tui/src/context/data.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/context/data.tsx#L53-L57) | 53-57 |
| 斜杠命令的参数解析（无参数时得到空串） | [`packages/tui/src/prompt/parse.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/prompt/parse.ts#L18-L26) | 18-26 |
| `/export`：导出选项、文件名、保存位置 | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1537-L1580) | 1537-1580 |
| 导出用的 Markdown 格式 | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L3981-L4011) | 3981-4011 |
| 导出选项对话框（Format、Location、Thinking、Tools、Sanitize） | [`packages/tui/src/ui/dialog-export-options.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/ui/dialog-export-options.tsx#L39-L137) | 39-137 |
| 导出结果对话框 | [`packages/tui/src/ui/dialog-export-result.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/ui/dialog-export-result.tsx#L9-L79) | 9-79 |
| 会话列表：过滤、`Ctrl+A` 切换范围、置顶、删除两次确认、重命名 | [`packages/tui/src/component/dialog-session-list.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-session-list.tsx#L163-L329) | 163-329 |
| 重命名输入框 | [`packages/tui/src/component/dialog-session-rename.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-session-rename.tsx#L7-L37) | 7-37 |
| Fork 对话框：Full session 与按消息分叉 | [`packages/tui/src/routes/session/dialog-fork.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/dialog-fork.tsx#L13-L87) | 13-87 |
| 时间线列表：选中消息后打开 Message Actions | [`packages/tui/src/routes/session/dialog-timeline.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/dialog-timeline.tsx#L8-L43) | 8-43 |
| Message Actions 里的 Fork 与 Revert | [`packages/tui/src/routes/session/dialog-message.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/dialog-message.tsx#L34-L85) | 34-49, 76-85 |
| Message Actions 菜单 | [`packages/tui/src/routes/session/dialog-message.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/dialog-message.tsx#L13-L89) | 13-89 |
| 分叉会话的标题后缀 `(fork #N)` | [`packages/core/src/session/projector.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/projector.ts#L79-L84) | 79-84, 183-196 |
| Fork 的边界计算与事件发布 | [`packages/core/src/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session.ts#L365-L417) | 365-417 |
| 撤销：回退消息并还原文件 | [`packages/core/src/session/revert.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/revert.ts#L22-L76) | 22-76 |
| 快照依赖 Git 仓库 | [`packages/core/src/snapshot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/snapshot.ts#L102-L117) | 102-117, 131 |
| `session` 子命令：`list`、`delete`、`export`、`import` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L472-L521) | 472-521 |
| `opencode session list` 的输出格式与分页器 | [`packages/cli/src/commands/handlers/session/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/list.ts#L10-L106) | 10-106 |
| `opencode session export` | [`packages/cli/src/commands/handlers/session/export.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/export.ts#L11-L84) | 11-84 |
| `opencode session import` | [`packages/cli/src/commands/handlers/session/import.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/import.ts#L11-L59) | 11-59 |
| `opencode session delete` | [`packages/cli/src/commands/handlers/session/delete.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/delete.ts#L10-L20) | 10-20 |
| 启动参数 `-c`、`-s`、`-p`（没有 `--fork`） | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L73-L93) | 73-93 |
| `-s` 指定的会话不存在时用该 ID 新建 | [`packages/cli/src/commands/handlers/default.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/default.ts#L66-L74) | 66-74, 128-134 |
| `--prompt` 填入输入框后自动发送一次 | [`packages/tui/src/routes/home.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/home.tsx#L71-L82) | 71-82 |
| `run` 和 `mini` 的 `--fork` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L384-L471) | 398-401, 438-441 |
| `--fork` 续聊前先分叉 | [`packages/cli/src/session-target.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/session-target.ts#L98-L133) | 98-133 |
| 数据库文件名与 `OPENCODE_DB` | [`packages/cli/src/database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/database-path.ts#L4-L13) | 4-13 |
| 数据目录跟随 `XDG_DATA_HOME` | [`packages/util/src/global-roots.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/global-roots.ts#L4-L18) | 4-18 |
| `opencode debug paths` 的输出 | [`packages/cli/src/commands/handlers/debug/paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) | 8-23 |
| 数据库的 WAL 模式与文件权限 | [`packages/core/src/database/database.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/database/database.ts#L35-L53) | 35-53, 86-99 |
| 旧表里的会话自动迁移 | [`packages/core/src/database/v1-migration.bun.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/database/v1-migration.bun.ts#L512-L529) | 512-529, 541-575, 1229-1234 |
| TUI 配置文件 `cli.json` 与 Schema 地址 | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L26-L34) | 26-34 |
| `cli.json` 的 Schema URL | [`packages/cli/src/config/schema.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/schema.ts#L4-L9) | 4-9 |
| 旧 `tui.json` 迁移，`session_fork` 改名为 `session.fork` | [`packages/cli/src/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/migrate.ts#L100-L116) | 100-116, 160-182 |
| Desktop 复用同一个后台服务 | [`packages/desktop/src/main/service/background-service.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/desktop/src/main/service/background-service.ts#L76-L94) | 76-94 |
| Desktop 的 Archive session 命令 | [`packages/app/src/session/commands/use-session-commands.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/commands/use-session-commands.tsx#L359-L391) | 359-391, 608-615 |
| 归档会话不出现在 TUI 会话列表 | [`packages/tui/src/component/dialog-session-list.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-session-list.tsx#L64-L88) | 64-88, 112 |
| `opencode run --archived` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L462-L467) | 462-467 |
| 改名、归档、分叉的 HTTP 接口 | [`packages/protocol/src/groups/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/session.ts#L303-L316) | 303-316, 346-359 |

</details>
