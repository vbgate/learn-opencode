---
title: "5.6b 快捷键"
subtitle: "用 cli.json 点号键名打造高效肌肉记忆"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.6b"
duration: "15 分钟"
practice: "15 分钟"
level: "进阶"
description: "掌握 OpenCode v2.6.3 快捷键定制：在 cli.json 用点号键名自定义 253 个 TUI 键绑定、理解 v1 下划线迁移、熟练使用 Shift+Tab 切 Agent、Leader+T 终端切换、Super+Alt+[ ] 跳转用户消息、Media Viewer 与防冲突配置。"
tags:
  - "快捷键"
  - "效率"
  - "TUI"
  - "Desktop"
prerequisite:
  - "5.1 配置全解"
---

# 5.6b 快捷键

> 253 个可配置 TUI 键绑定全面升级点号命名，配合 `which-key` 实时提示面板与桌面端可视化录制，打造顺手又不打架的肌肉记忆（已对齐 OpenCode `v2.6.3`）。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/06b-keybinds-notes.mini.webp" alt="快捷键学霸笔记" data-zoom-src="/images/5-advanced/06b-keybinds-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 掌握 Leader 键两步操作法、超时控制与 `Ctrl+Alt+K` 实时快捷键提示面板（which-key）
- 在 `~/.config/opencode/cli.json` 中用 v2 点号键名自由修改、多键绑定或禁用任意 TUI 快捷键，并理解旧版 `tui.json` 下划线键名的自动迁移规则
- 熟练运用 v2.6.3 高频核心按键：`Shift+Tab` 切换 Agent、`<leader>t` 切换持久化终端面板、`Super+Alt+[` / `]` 在用户消息间跳转、Media Viewer 媒体快捷键与 Diff Viewer 导航
- 写出避开终端 / tmux / 文本输入冲突的实战键位方案，并衔接 OpenCode Desktop 的可视化快捷键设置与 [快捷键速查表](/appendix/keybinds)

---

## Leader 键与 which-key 提示面板

OpenCode TUI 采用 **Leader 键** 机制来避免和终端自身的快捷键撞车。

::: info 🤔 什么是 Leader 键？
Leader 键类似 Vim 的 `<Leader>`，它本身不直接触发功能，而是一个**前缀键**。按下它之后，OpenCode 会等待你在超时时间内按下第二个键，两者组合成一条完整指令。
:::

- **默认 Leader 键**：<kbd>Ctrl</kbd>+<kbd>X</kbd>
- **默认等待超时**：`2000` 毫秒（可在 `cli.json` 的 `leader.timeout` 修改）

**操作方式（三步法）**：

```text
┌─────────────────────────────────────────────────────────────┐
│  第 1 步          第 2 步          第 3 步                   │
│  按下 Ctrl+X  →   松开所有键   →   按下第二个键（如 n）       │
│                                                             │
│  ⚠️ 关键：第 2 步必须先松开！不是三个键同时按住！             │
└─────────────────────────────────────────────────────────────┘
```

| 你想做什么 | 正确操作 | 常见错误 |
| --- | --- | --- |
| 新建会话 | 按 `Ctrl+X` → 松开 → 按 `n` | 同时按住 `Ctrl+X+N` |
| 切换终端面板 | 按 `Ctrl+X` → 松开 → 按 `t` | 按 `Ctrl+X` 后隔了超过 2 秒才按 `t` |
| 取消误按的 Leader | 按 `Esc` 清空待匹配序列，或按 `Backspace` 回退一步 | 乱按字母（v2 已做保护：无效后续键会被拦截，不会误输进输入框） |

**忘记某个键怎么办？用 `which-key` 速查面板**：

随时按 <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>K</kbd>（`which-key.toggle`）开关内置的 **which-key 快捷键速查面板**，按分组浏览快捷键绑定。面板内还有一组配套按键：<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>K</kbd> 切换布局、<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> 开关 pending 预览、<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>←</kbd> / <kbd>→</kbd> 切换分组、<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>↑</kbd> / <kbd>↓</kbd> 滚动。

---

## 快捷键配置（`cli.json`）与 v1 迁移

在 OpenCode `v2.6.3` 中，TUI 快捷键统一配置在 **`~/.config/opencode/cli.json`** 的 `keybinds` 字段下，键名采用**点号分隔**规范（如 `session.fork`、`terminal.toggle`、`agent.cycle`），支持 JSONC 注释与尾逗号：

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  // Leader 键等待超时（毫秒，默认 2000）
  "leader": {
    "timeout": 2000
  },
  "keybinds": {
    // 修改 Leader 键
    "leader": "ctrl+x",

    // 自定义单个功能
    "session.new": "<leader>n",
    "session.fork": "<leader>k",
    "terminal.toggle": "<leader>t",

    // 多键绑定（逗号分隔或字符串数组均可）
    "app.exit": "ctrl+c,ctrl+d,<leader>q",
    "input.newline": ["shift+return", "ctrl+return", "alt+return", "ctrl+j"],

    // 禁用不需要的快捷键（"none" 或 false 均可）
    "session.compact": false
  }
}
```

### 配置文件位置与热重载

- **默认位置**：`~/.config/opencode/cli.json`（优先遵循 `$XDG_CONFIG_HOME/opencode/cli.json`；设置环境变量 `OPENCODE_CONFIG_DIR` 时会改读 `$OPENCODE_CONFIG_DIR/cli.json`）。
- **临时覆盖**：支持通过环境变量 `OPENCODE_CLI_CONFIG_CONTENT` 注入 JSON 字符串，与 `cli.json` 合并覆盖（常用于脚本或临时测试）。
- **修改即生效**：TUI 会自动监听 `cli.json`（包括软链接指向的实际文件目录），保存后实时生效，不需要重启会话。
- **与 v1 的区别**：v2 不再从工作区根目录或沿途 `.opencode/tui.json` / `OPENCODE_TUI_CONFIG` 读取快捷键，统一收口到用户级 `cli.json`。

### 绑定值写法规则

| 写法类型 | 示例 | 说明 |
| --- | --- | --- |
| 单个键 / 组合键 | `"shift+tab"`、`"<leader>t"` | 支持修饰键 `ctrl`、`shift`、`alt`、`meta`、`super`、`hyper`；别名 `enter`/`esc`/`pgup`/`pgdown` 会自动展开为 `return`/`escape`/`pageup`/`pagedown` |
| 逗号多键绑定 | `"ctrl+c,ctrl+d,<leader>q"` | 逗号分隔多个触发键，任意一个均可触发 |
| 数组多键绑定 | `["<leader>T", "alt+t"]` | 与逗号写法等价，数组里的 `"none"` 会自动忽略 |
| 禁用快捷键 | `"none"` 或 `false` | 完全关闭该命令的快捷键绑定 |
| 进阶对象写法 | `{ "key": "ctrl+v", "preventDefault": false }` | 可精细控制 `event`（`press`/`release`）、`preventDefault`、`fallthrough`（例如 `prompt.paste` 默认采用此写法以配合终端原生粘贴） |

### v1 下划线旧键名兼容性与自动迁移

如果你从 OpenCode v1 升级上来，不必担心之前的 `tui.json` 报废：

1. **首次启动自动迁移**：当 `cli.json` 尚不存在时，启动 OpenCode CLI / TUI 会自动读取同目录下的旧版 `tui.json` 以及状态目录 `~/.local/state/opencode/kv.json`，通过映射表 `TuiKeybind.CommandMap` 把旧下划线键名连同 `leader_timeout`（→ `leader.timeout`）、`cursor`、主题、滚动和 Diff 设置一并迁移生成 `cli.json`。
2. **旧键名原地重命名**：即使你已经在 `cli.json` 里写进了旧下划线键名（如 `"session_new": "<leader>n"`），启动时 OpenCode 也会自动在文件中**原地重命名**为 v2 点号键名（`"session.new"`）；如果同一命令的新旧两个键名同时出现，会保留新点号键名并移除旧键名。
3. **未知键名会报错**：既不在 v2 `Definitions` 也不在旧映射表里的拼写错误键名会触发解析报错（`Unrecognized keybind`），配置时请以本文或 [快捷键速查表](/appendix/keybinds) 的点号键名为准。

**最常见 v1 → v2 键名变化对照**：

| v1 旧下划线键名 | v2.6.3 点号键名 | 默认值变化提醒 |
| --- | --- | --- |
| `agent_cycle` | `agent.cycle` | 默认键从 `tab` 改为 **`shift+tab`** |
| `theme_list` | `theme.switch` | 默认键从 `<leader>t` 改为 **`none`**（`<leader>t` 改作 `terminal.toggle`） |
| `command_list` | `command.palette.show` | 默认键从 `ctrl+p` 扩展为 **`ctrl+p,ctrl+shift+p,super+k`**（v2.6.3） |
| `editor_open` | `prompt.editor` | 仍为 `<leader>e` |
| `sidebar_toggle` | `session.sidebar.toggle` | 仍为 `<leader>b` |
| `status_view` | `opencode.status` | 仍为 `<leader>s` |
| `session_new` / `session_list` / `session_fork` | `session.new` / `session.list` / `session.fork` | 默认值不变（`<leader>n` / `<leader>l` / `none`） |
| `messages_undo` / `messages_redo` | `session.undo` / `session.redo` | 默认值不变（`<leader>u` / `<leader>r`） |
| `messages_page_up` / `messages_first` | `session.page.up` / `session.first` | 增加小键盘 `kppageup` / `kphome` 等支持 |
| `input_clear` / `input_paste` | `prompt.clear` / `prompt.paste` | 默认值不变（`ctrl+c` / `ctrl+v`） |
| `history_previous` / `history_next` | `prompt.history.previous` / `prompt.history.next` | 默认值不变（`up` / `down`） |
| `terminal_suspend` | `terminal.suspend` | 仍为 `ctrl+z`（不支持挂起时自动禁用并把 `ctrl+z` 合并到 `input.undo`） |

---

## v2.6.3 必须掌握的 3 组高频按键变化

### 1. `Shift+Tab` 切换模式 / Agent（`agent.cycle`）

OpenCode v2 把切换主 Agent（例如在 **Build** 与 **Plan** 之间切换）的默认快捷键从旧版 `Tab` 改为 **`Shift+Tab`**，而把 **`Tab`** 专留给输入区自动补全（`prompt.autocomplete.complete`）。对照历史 tag 可以确认这个变化发生在 v2：最后一个 v1 版本 `v1.19.6` 里 `agent_cycle` 的默认值还是 `tab`，到 `v2.0.0` 已经是 `shift+tab`。

这样你在敲 `@文件名` 或 `/斜杠命令` 时放心按 `Tab` 补全，再也不会不小心把 Agent 切走。如果你需要反向切换，默认 `agent.cycle.reverse` 为 `"none"`，可以在 `cli.json` 中自行绑定。

### 2. `<leader>t` 切换持久化终端面板（`terminal.toggle`）

在会话界面中，按 <kbd>Ctrl</kbd>+<kbd>X</kbd> → 松开 → <kbd>T</kbd> 可以一键展开或收起右侧持久化终端面板（如果当前会话还没建过终端，会自动为你新建一个，且与 Desktop 端实时同步）。配合以下按键，完全不用离开键盘：

| 键名 | 默认值 | 功能 |
| --- | --- | --- |
| `terminal.toggle` | `<leader>t` | 切换显示 / 隐藏右侧终端面板 |
| `terminal.select` | `<leader>down` | 打开终端选择列表，在多个终端间切换 |
| `terminal.close` | `<leader>up` | 关闭当前终端面板 |
| `pane.focus.left` / `pane.focus.right` | `<leader>left` / `<leader>right` | 在左侧会话区与右侧面板（终端 / 侧栏 / Diff）间移动焦点 |

另外，在输入框输入 `/terminal` 可以直接新建一个持久化终端标签。

### 3. 媒体查看器（Media Viewer）与画中画快捷键

当会话里有图片附件、AI 生成的配图或本地视频时，按 **`<leader>i`**（`session.media.view` / `prompt.images.view`）即可打开全屏媒体查看器。

以下查看器内部按键为内置绑定（**不属于** `cli.json` 的 `keybinds` 配置项）：

| 快捷键 | 功能 | 说明 |
| --- | --- | --- |
| `←` / `→` | 上一项 / 下一项媒体 | 也支持 `[` / `]` 与 `Page Up` / `Page Down` |
| `Shift+←` / `Shift+→` | 快退 / 快进 5 秒，或左右平移 | 播放视频时跳转 ±5 秒；图片放大后左右平移画面 |
| `↑` / `↓` | 调节音量或上下平移 | 播放视频时增减音量（10%）；图片放大后上下平移（也支持 `Shift+↑` / `Shift+↓`） |
| `Space` | 播放 / 暂停 | 控制视频播放状态 |
| `,` / `.` | 单帧步进 | 上一帧 / 下一帧（自动暂停） |
| `0` ～ `9` | 百分比跳转 | 跳转到视频 0% ～ 90% 进度 |
| `m` / `l` | 静音 / 循环 | 切换静音与循环播放 |
| `p` | 画中画（PiP） | 将播放中的视频缩到画中画悬浮窗 |
| `+`（或 `=`） / `-` | 放大 / 缩小 | 缩放当前画面 |
| `f` / `r` | 适配视图 / 重置缩放 | 循环切换适配、填充与实际像素尺寸 / 一键复位 |
| `i` / `c` / `?` | 详情 / 复制路径 / 帮助 | 查看分辨率与编码信息 / 复制文件路径 / 打开按键帮助 |
| `Esc` / `q` / `Ctrl+C` | 关闭 | 先关闭详情或帮助浮层，再按退出查看器 |

当视频缩成画中画（PiP）浮窗回到对话页后，下面 3 个控制键支持在 `cli.json` 中自定义：

- `media.pip.toggle`：默认 `<leader>p`（播放或暂停画中画视频）
- `media.pip.expand`：默认 `<leader>o`（把画中画重新展开回全屏媒体查看器）
- `media.pip.close`：默认 `none`（关闭画中画视频）

---

## 常用可配置快捷键参考（`cli.json`）

以下键名与默认值均核对自 OpenCode `v2.6.3` 源码 `packages/tui/src/config/keybind.ts`（如需包含 Desktop 与 IDE 的打印版全量清单，请查看 [快捷键速查表](/appendix/keybinds)）。

### 应用与全局控制

| 键名 | 默认值 | 说明 |
| --- | --- | --- |
| `leader` | `ctrl+x` | Leader 前缀键 |
| `app.exit` | `ctrl+c,ctrl+d,<leader>q` | 退出应用 |
| `app.clear` | `ctrl+l` | 清屏（Mini 模式） |
| `command.palette.show` | `ctrl+p,ctrl+shift+p,super+k` | 打开命令面板（v2.6.3 新增 `ctrl+shift+p` 与 `super+k`） |
| `opencode.settings` | `none` | 打开内置设置弹窗（也可用 `/settings`） |
| `diff.open` | `none` | 打开 Diff Viewer（默认用 `/diff` 或命令面板） |
| `which-key.toggle` | `ctrl+alt+k` | 开关 which-key 快捷键提示面板 |
| `terminal.suspend` | `ctrl+z` | 挂起终端（终端不支持挂起时自动禁用，并将 `ctrl+z` 合并到 `input.undo`） |
| `terminal.title.toggle` | `none` | 切换终端窗口标题更新 |

### 界面、面板与画中画

| 键名 | 默认值 | 说明 |
| --- | --- | --- |
| `prompt.editor` | `<leader>e` | 打开外部编辑器（`/editor`） |
| `theme.switch` | `none` | 打开主题列表（默认用 `/themes`） |
| `theme.switch_mode` | `none` | 切换深色 / 浅色模式 |
| `theme.mode.lock` | `none` | 锁定或解锁明暗模式 |
| `session.sidebar.toggle` | `<leader>b` | 切换右侧信息侧边栏 |
| `session.toggle.scrollbar` | `none` | 切换会话滚动条 |
| `session.toggle.thinking` | `none` | 切换模型思考过程显示 |
| `opencode.status` | `<leader>s` | 状态视图（`/status`） |
| `pane.focus.left` / `pane.focus.right` | `<leader>left` / `<leader>right` | 聚焦会话区 / 右侧面板 |
| `terminal.toggle` | `<leader>t` | 切换持久化终端面板 |
| `terminal.select` / `terminal.close` | `<leader>down` / `<leader>up` | 选择终端 / 关闭终端面板 |
| `media.pip.toggle` / `media.pip.expand` / `media.pip.close` | `<leader>p` / `<leader>o` / `none` | 画中画播放暂停 / 展开 / 关闭 |

### 会话与标签页管理

<AdInArticle />

| 键名 | 默认值 | 说明 |
| --- | --- | --- |
| `session.new` | `<leader>n` | 新建会话（`/new`） |
| `session.list` | `<leader>l` | 会话列表（`/sessions`） |
| `open.menu` | `ctrl+o` | 打开最近会话与项目切换菜单 |
| `session.export` | `<leader>x` | 导出会话到编辑器 |
| `session.copy` / `session.copy.id` | `none` / `none` | 复制会话记录 / 复制会话 ID |
| `session.timeline` | `<leader>g` | 打开会话时间线 |
| `session.find` | `<leader>f,super+f` | 会话内查找 |
| `session.media.view` | `<leader>i` | 打开会话媒体查看器 |
| `session.interrupt` | `escape` | 中断当前 AI 响应 |
| `session.background` | `ctrl+b` | 将阻塞中的 Shell / 子 Agent / 脚本转入后台 |
| `session.compact` | `<leader>c` | 压缩会话上下文 |
| `session.fork` | `none` | 从指定消息分叉会话（`/fork`） |
| `session.rename` | `ctrl+r` | 重命名会话 |
| `session.delete` | `ctrl+d` | 删除会话（会话列表中） |
| `session.pin.toggle` | `ctrl+f` | 置顶或取消置顶会话 |
| `session.queued_prompts` | `<leader>q` | 管理排队中的提示词 |
| `session.child.first` | `down` | 打开或切换子 Agent 选择器 |
| `session.child.next` / `session.child.previous` | `right` / `left` | 切换下一个 / 上一个子会话 |
| `session.parent` | `up` | 返回父会话 |
| `session.tab.next` / `session.tab.previous` | `ctrl+tab,alt+down` / `ctrl+shift+tab,alt+up` | 下一个 / 上一个会话标签 |
| `session.tab.next_unread` / `session.tab.previous_unread` | `alt+shift+down` / `alt+shift+up` | 下一个 / 上一个未读会话标签 |
| `session.tab.close` / `session.tab.reopen` | `<leader>w` / `ctrl+shift+t` | 关闭当前标签 / 恢复最近关闭标签 |
| `session.tab.select.1` ～ `10` | `<leader>1,ctrl+1` ～ `<leader>0,ctrl+0` | 直达第 1 ～ 10 个会话标签 |

> 注：`session.share` 与 `session.unshare` 已在 `v2.6.3` 中废弃（会话分享功能已移除，键名仅保留配置兼容，默认 `none`）。

### 消息操作与滚动

| 键名 | 默认值 | 说明 |
| --- | --- | --- |
| `session.undo` | `<leader>u` | 撤销上一条用户消息及后续关联改动（`/undo`） |
| `session.redo` | `<leader>r` | 重做已撤销的消息与改动（`/redo`） |
| `messages.copy` | `<leader>y` | 复制选定消息 |
| `session.page.up` / `session.page.down` | `pageup,ctrl+alt+b,kppageup` / `pagedown,ctrl+alt+f,kppagedown` | 向上 / 向下翻整页 |
| `session.half.page.up` / `session.half.page.down` | `ctrl+alt+u` / `ctrl+alt+d` | 向上 / 向下翻半页 |
| `session.line.up` / `session.line.down` | `ctrl+alt+y` / `ctrl+alt+e` | 向上 / 向下滚动一行 |
| `session.first` / `session.last` | `ctrl+g,home,alt+home,kphome` / `ctrl+alt+g,end,kpend` | 跳到第一条 / 最后一条消息 |
| `session.messages_last_user` | `alt+end` | 跳到最后一条用户消息 |
| `session.message.next` / `session.message.previous` | `none` / `none` | 下一条 / 上一条消息 |
| `session.message.user.next` / `session.message.user.previous` | `super+alt+]` / `super+alt+[` | 下一条 / 上一条用户消息（v2.6.3 起默认启用） |

这里的 `session.undo` / `session.redo` 是会话级回退与恢复：撤销会回到选定消息，并借助快照回滚其后的关联文件改动；重做会恢复刚才撤掉的状态。如果在服务端主配置 `opencode.json` 中把 `"snapshots": false`（兼容旧字段 `"snapshot": false`）关闭，消息仍可回退，但不会撤销或恢复磁盘文件改动。它们不同于输入框内的文字编辑撤销 `input.undo` / `input.redo`。

### Diff Viewer

通过 `/diff`、命令面板或为 `diff.open` 绑定的快捷键进入。在 `v2.6.3` 中，键盘导航始终控制 diff 内容区，左侧文件树由鼠标点击操作：

| 键名 | 默认值 | 说明 |
| --- | --- | --- |
| `diff.close` | `escape,q` | 关闭并返回上一屏 |
| `diff.down` / `diff.up` | `j,down` / `k,up` | 向下 / 向上滚动 |
| `diff.page.down` / `diff.page.up` | `pagedown,ctrl+f` / `pageup,ctrl+b` | 向下 / 向上翻整页 |
| `diff.half_page.down` / `diff.half_page.up` | `ctrl+d` / `ctrl+u` | 向下 / 向上翻半页 |
| `diff.first` / `diff.last` | `gg,home` / `shift+g,end` | 跳到顶部 / 底部 |
| `diff.next_hunk` / `diff.previous_hunk` | `]` / `[` | 下一个 / 上一个 hunk |
| `diff.next_file` / `diff.previous_file` | `n,alt+down` / `p,alt+up` | 下一个 / 上一个文件 |
| `diff.toggle_file_tree` | `b` | 显示 / 隐藏文件树 |
| `diff.single_patch` | `s` | 切换单个 / 全部 patch |
| `diff.switch_source` | `d` | 切换 diff 来源（branch / committed / working / turn） |
| `diff.toggle_view` | `v` | 切换分栏 / 统一视图 |
| `diff.toggle_fullscreen` | `f` | 切换全屏 / 侧栏视图 |
| `diff.mark_reviewed` | `m` | 标记或取消标记当前文件为已审阅 |
| `diff.help` | `?,shift+?,shift+/` | 显示完整 Diff 快捷键帮助 |

> 注：旧版文件树键盘项（`diff.toggle`、`diff.expand`、`diff.expand_all`、`diff.collapse`、`diff.switch_focus`）已在 `v2.6.3` 废弃，默认值均为 `none`。

### 模型、Agent 与扩展

| 键名 | 默认值 | 说明 |
| --- | --- | --- |
| `model.list` | `<leader>m` | 模型列表（弹窗内支持 `ctrl+a` 切服务商、`ctrl+f` 收藏、`ctrl+u` 查用量限额） |
| `model.cycle_recent` / `model.cycle_recent_reverse` | `f2` / `shift+f2` | 正向 / 反向切换最近模型 |
| `model.cycle_favorite` / `model.cycle_favorite_reverse` | `none` / `none` | 正向 / 反向切换收藏模型 |
| `variant.cycle` / `variant.list` | `ctrl+t` / `none` | 切换推理变体 / 打开变体列表 |
| `agent.list` | `<leader>a` | Agent 列表 |
| `agent.cycle` / `agent.cycle.reverse` | `shift+tab` / `none` | 切换下一个 / 上一个主 Agent |
| `prompt.skills` | `none` | 打开 Skill 选择器 |
| `mcp.list` / `usage.show` | `none` / `none` | MCP 服务器列表 / 查看用量限额 |

### 输入区、历史、权限与光标外观

| 键名 | 默认值 | 说明 |
| --- | --- | --- |
| `input.submit` | `return` | 发送消息 |
| `input.newline` | `shift+return,ctrl+return,alt+return,ctrl+j` | 输入区换行 |
| `prompt.queue` | `<leader>return` | 将当前输入加入排队列表 |
| `prompt.clear` / `prompt.paste` | `ctrl+c` / `ctrl+v`（`preventDefault: false`） | 清空输入 / 粘贴剪贴板 |
| `input.undo` / `input.redo` | `ctrl+-,super+z` / `ctrl+.,super+shift+z` | 撤销 / 重做输入文本 |
| `input.line.home` / `input.line.end` | `ctrl+a` / `ctrl+e` | 光标移到行首 / 行尾 |
| `input.move.left` / `input.move.right` | `left,ctrl+b` / `right,ctrl+f` | 左移 / 右移一字符（有阻塞工具运行时 `ctrl+b` 优先转入后台） |
| `input.word.forward` / `input.word.backward` | `alt+f,alt+right,ctrl+right` / `alt+b,alt+left,ctrl+left` | 前进 / 后退一单词 |
| `input.delete.to.line.end` / `input.delete.to.line.start` | `ctrl+k` / `ctrl+u` | 删除到行尾 / 行首 |
| `input.delete.word.backward` / `input.delete.word.forward` | `ctrl+w,ctrl+backspace,alt+backspace` / `alt+d,alt+delete,ctrl+delete` | 删除上一 / 下一单词 |
| `input.delete.line` / `input.select.all` | `ctrl+shift+d` / `super+a` | 删除整行 / 全选输入 |
| `prompt.history.previous` / `prompt.history.next` | `up` / `down` | 上一条 / 下一条输入历史 |
| `prompt.autocomplete.complete` | `tab` | 采纳输入框自动补全候选项 |
| `permission.prompt.fullscreen` | `ctrl+f` | 权限确认弹窗切换全屏 / 折叠视图 |

**光标外观与 Leader 超时**（不属于 `keybinds`，在 `cli.json` 中与 `keybinds` 同级配置）：

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "leader": {
    "timeout": 2500   // 单位毫秒，默认 2000
  },
  "cursor": {
    "style": "line",  // "block"（默认）| "underline" | "line" | "default"
    "blinking": true  // style 为 "default" 时保留终端原生设置并忽略此项
  }
}
```

`leader.timeout` 也可以在 `/settings` 设置面板的 **Input › Leader timeout** 里可视化调整（步进 250 毫秒，范围 250 ～ 10000）；`cursor` 只能手写 `cli.json`。

---

## 避免冲突的自定义实战方案

自定义快捷键最容易踩的坑，是把普通单字母（如 `j`、`k`、`G`）或 `space` 直接绑到全局命令上，导致在输入框打字时不停误触发，或者和 tmux / 终端自带快捷键打架。

记住三条防冲突原则：

1. **全局命令尽量走 `<leader>` 或双修饰键（`ctrl+alt+...` / `alt+...`）**，绝不把裸字母或 `space` 绑到全局命令。
2. **保留输入区 Readline 高频键**：`ctrl+a` / `ctrl+e` / `ctrl+u` / `ctrl+k` / `ctrl+w` 都在输入框生效，避免挪给其他全局命令。
3. **改完立刻用 `Ctrl+Alt+K` 验证**：打开 which-key 速查面板，确认新键位出现在对应分组里、没有和别的命令重叠。

### 方案 1：tmux 用户防冲突配置

tmux 默认前缀是 `Ctrl+B`，会直接截走 OpenCode 的 `session.background`（阻塞工具转后台）。把它挪到 `<leader>` 组合键上，再顺手把 Leader 等待超时放宽一点：

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "leader": {
    "timeout": 2500 // 默认 2000 毫秒
  },
  "keybinds": {
    "session.background": "<leader>z" // 避开 tmux 默认前缀 Ctrl+B
  }
}
```

### 方案 2：找回主题快捷键 + 补齐常用无默认键

v2.6.3 中 `<leader>t` 用来切终端面板，而 `theme.switch`、`diff.open`、`session.fork`、`prompt.skills` 默认都是 `"none"`。如果你高频使用它们，可以把它们都挂到不冲突的键位上：

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "keybinds": {
    "theme.switch": ["<leader>T", "alt+t"], // 大写 T 或 Alt+T 切主题，不抢 <leader>t 终端面板
    "theme.switch_mode": "<leader>M",       // 一键切换深色 / 浅色模式
    "diff.open": "<leader>d",               // 快速进入 Diff Viewer
    "session.fork": "<leader>k",            // 从消息分叉会话
    "prompt.skills": "<leader>S",           // 打开 Skill 选择器
    "agent.cycle.reverse": "alt+shift+tab"  // 补齐反向切换 Agent
  }
}
```

### 方案 3：精简防误触配置

如果你总是不小心按 `Ctrl+Z` 把终端挂起到后台，或者怕手滑误触压缩、删会话，可以直接用 `false` 或 `"none"` 关掉：

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "keybinds": {
    "terminal.suspend": false,        // 禁用 Ctrl+Z 挂起（终端本身不支持挂起时 OpenCode 也会自动禁用它）
    "session.compact": "none",        // 只通过 /compact 手动触发
    "session.sidebar.toggle": "none"  // 不让快捷键误隐藏侧栏
  }
}
```

---

## 终端兼容性（`Shift+Enter` 换行）

部分终端默认不会向终端应用发送 `Shift+Enter` 扩展键序列。

**症状**：在输入框按 `Shift+Enter` 没换行，而是直接把半截消息发出去了。

**临时替代**：直接用 <kbd>Ctrl</kbd>+<kbd>J</kbd> 或 <kbd>Alt</kbd>+<kbd>Enter</kbd> 换行（均为 `input.newline` 默认键）。

### Windows Terminal 修复方案

编辑 `settings.json`（路径：`%LOCALAPPDATA%\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json`）：

在 `actions` 数组添加：

```json
{
  "command": {
    "action": "sendInput",
    "input": "\u001b[13;2u"
  },
  "id": "User.sendInput.ShiftEnterCustom"
}
```

在 `keybindings` 数组添加：

```json
{
  "keys": "shift+enter",
  "id": "User.sendInput.ShiftEnterCustom"
}
```

保存后重启 Windows Terminal 即可正常使用 `Shift+Enter`。

### 其他终端

- **iTerm2**：默认支持，无需配置
- **Alacritty**：默认支持
- **Kitty**：默认支持
- **GNOME Terminal**：可能需要更新到较新版本

---

## 衔接 OpenCode Desktop 快捷键

从 `v2.6.3` 的源码看，图形桌面端 **OpenCode Desktop** 已经是原生 Rust 实现（代码在 `packages/desktop/`，不再有旧的 Electron / SolidJS 界面层）。它的快捷键**不通过 `cli.json` 配置**，而是采用平台原生修饰键（macOS 用 `Cmd`，Windows / Linux 用 `Ctrl`），并且支持在 **Settings › Shortcuts（快捷键）** 中按分组搜索和**可视化重新录制**所有绑定（最多可录 4 个键的和弦；按 `Esc` 停止录制，单独按 `Backspace` / `Delete` 解绑，与已有命令前缀冲突时会弹 toast 提示）。

**TUI vs Desktop 核心高频操作速查对照**：

| 高频操作 | TUI 默认键（`cli.json`） | Desktop 默认键（macOS / Win & Linux） |
| --- | --- | --- |
| 切换主 Agent | `Shift+Tab` | `Cmd+.` / `Ctrl+.`（反向加 `Shift`） |
| 命令面板 | `Ctrl+P` / `Ctrl+Shift+P` / `Super+K` | `Cmd+K` 或 `Cmd+Shift+P` / `Ctrl+K` 或 `Ctrl+Shift+P` |
| 切换集成终端 | `Leader` → `t` | `` Ctrl+` `` / `` Ctrl+` `` |
| 打开设置 / 独立设置窗 | `/settings` | `Cmd+,`（独立窗 `Cmd+Shift+,`） / `Ctrl+,`（`Ctrl+Shift+,`） |
| 阻塞工具转入后台 | `Ctrl+B` | `Ctrl+B` / `Ctrl+B` |
| 停止生成 | `Esc` | `Esc`（或 `Ctrl+G`） / `Esc` |
| 在用户消息间前后跳转 | `Super+Alt+[` / `Super+Alt+]` | `Cmd+Alt+[` / `Cmd+Alt+]` / `Ctrl+Alt+[` / `Ctrl+Alt+]` |
| 恢复最近关闭的标签 | `Ctrl+Shift+T` | `Cmd+Shift+T` / `Ctrl+Shift+T` |

Desktop 还有几个 TUI 没有对应的专属键：`Cmd+B`（Windows / Linux 为 `Alt+Home`）切换 Home 视图、`Ctrl+H`（仅 Windows / Linux，macOS 上未绑定以避开系统隐藏快捷键 `Cmd+H`）搜索最近关闭的标签、`Cmd+Shift+M` / `Ctrl+Shift+M` 调起 Hex 语音听写（`prompt.dictate`；需本机装有 Hex，否则该快捷键被忽略）。

Desktop 内置浏览器、标签页分层关闭（`Cmd/Ctrl+W` vs `Cmd+Opt+W` / `Ctrl+Alt+W`）、Home 视图与 VS Code / Cursor 扩展快捷键的完整清单，请直接查看打印版 [快捷键速查表](/appendix/keybinds) 与 [2.7 OpenCode Desktop 桌面端实战](/2-daily/07-desktop-app)。

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 按 `Tab` 不再切换 Agent | v2 起 `agent.cycle` 的默认键是 `Shift+Tab`，`Tab` 留给自动补全 | 改按 `Shift+Tab`，或在 `cli.json` 里自行调整 |
| 按 `Ctrl+X` → `T` 弹出终端而不是主题列表 | v2.6.3 中 `<leader>t` 已改为 `terminal.toggle` | 切主题用 `/themes`，或给 `theme.switch` 单独绑定其他键 |
| 改了 `tui.json` 或项目 `.opencode/tui.json` 没生效 | v2 统一从用户级 `~/.config/opencode/cli.json` 读取 | 把配置写入 `~/.config/opencode/cli.json` |
| 启动报错 `Unrecognized keybind` | 键名拼错，或用了不存在的字段 | 对照 `cli.json` 点号键名表修正（注意是 `keybinds` 复数） |
| 用 `null` 禁用快捷键不生效 | Schema 不接受 `null` | 改用 `"none"` 或 `false` |
| `Shift+Enter` 直接发送不换行 | 终端未发送扩展键序列 | 按上文配置 Windows Terminal，或直接用 `Ctrl+J` |
| 某些快捷键完全没反应 | 被系统、终端或 tmux 劫持 | 换用 `<leader>` 组合或参考「方案 1」避开 tmux 前缀 |
| `Super+Alt+[` / `]` 没反应 | `super` 键被桌面环境或窗口管理器占用 | 在 `cli.json` 给 `session.message.user.previous` / `next` 改绑别的组合 |

---

## 快捷键速记口诀

```text
Shift+Tab 切 Agent，Tab 专心做补全
Ctrl+B 扔后台，Esc 立刻停
Leader 加字母，功能随便挑
n 新建 l 列表 m 模型 t 终端
u 撤销 r 重做 i 看图不用愁
忘记按 Ctrl+Alt+K，提示面板直接看
```

---

## 本课小结

你学会了：

1. 使用 Leader 键三步法、`leader.timeout` 与 `Ctrl+Alt+K` which-key 提示面板
2. 在 `~/.config/opencode/cli.json` 中使用 v2 点号键名自定义快捷键，并用 `"none"` / `false` 禁用或用逗号 / 数组绑定多键
3. 理解旧版 `tui.json` 自动迁移与旧下划线键名原地重命名机制
4. 掌握 `Shift+Tab` 切 Agent、`<leader>t` 持久化终端面板、`Super+Alt+[` / `]` 跳转用户消息、Media Viewer 内置按键与 Diff Viewer 导航
5. 遵循防冲突原则定制适合 tmux / 个人习惯的键位方案，并衔接原生 Rust 桌面端的可视化快捷键设置

---

## 相关资源

- [快捷键速查表](/appendix/keybinds) - TUI、Desktop、内置浏览器与 IDE 扩展打印版完整速查
- [2.7 OpenCode Desktop 桌面端实战](/2-daily/07-desktop-app) - Desktop 可视化快捷键录制、独立设置窗与内置浏览器实战
- [5.6a 主题系统](/5-advanced/06a-themes) - 同在 `cli.json` 中管理的 TUI 主题、滚动与 Diff 外观定制
- [5.1 配置基础](/5-advanced/01a-config-basics) - 理解 `opencode.json` 与 `cli.json` 的配置体系

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.6.3`（commit `af61279cc079a90a911258eea4d20790a4ad2ac7`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 253 个 TUI 默认快捷键、点号键名 Schema 与 `BindingValueSchema` | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L8-L34) / [`#L41-L313`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L41-L313) | 8-34, 41-313 |
| 旧版下划线键名到 v2 点号键名映射 `CommandMap` | [`packages/tui/src/config/v1/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/v1/keybind.ts#L251-L414) | 251-414 |
| `cli.json` 路径加载、环境变量覆盖与迁移入口 | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/config.ts#L26-L86) | 26-86 |
| `cli.json` JSON Schema URL 定义 | [`packages/cli/src/config/schema.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/schema.ts#L4-L10) | 4-10 |
| `tui.json` / `kv.json` 自动迁移与旧键名原地重命名 | [`packages/cli/src/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/migrate.ts#L37-L117) | 37-117 |
| `cursor`、`leader.timeout` 配置、`terminal.suspend` 回退与热重载 | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L61-L131) / [`#L295-L347`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L295-L347) / [`#L375-L401`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L375-L401) | 61-131, 295-347, 375-401 |
| `/settings` 面板的 Leader timeout 项（步进 250，范围 250 ～ 10000） | [`packages/tui/src/component/dialog-config.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-config.tsx#L315-L325) | 315-325 |
| Leader 超时注册、别名展开（`enter`/`esc`/`pgup`/`pgdown`）与误按拦截 | [`packages/tui/src/context/keymap.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/context/keymap.tsx#L80-L110) | 80-110 |
| `<leader>t` 持久化终端面板切换与关闭命令注册 | [`packages/tui/src/component/session-frame.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/session-frame.tsx#L187-L278) | 187-278 |
| TUI Media Viewer 内置快捷键定义与绑定 | [`packages/tui/src/component/media/viewer.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/media/viewer.tsx#L33-L67) / [`#L247-L302`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/media/viewer.tsx#L247-L302) | 33-67, 247-302 |
| TUI Diff Viewer 快捷键注册 | [`packages/tui/src/feature-plugins/system/diff-viewer.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/feature-plugins/system/diff-viewer.tsx#L589-L774) | 589-774 |
| 会话分叉（`session.fork`）、撤销（`session.undo`）与重做（`session.redo`） | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/index.tsx#L1377-L1462) | 1377-1462 |
| 会话级回退与文件补丁恢复实现（`stage` / `clear` / `commit`） | [`packages/core/src/session/revert.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/revert.ts#L23-L97) | 23-97 |
| 主配置 `snapshots` 字段定义与旧字段 `snapshot` 兼容归一 | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L72-L74) / [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L71-L89) | 72-74, 71-89 |
| Desktop 全部默认键位表（`Bind` 枚举与 `TABLE`，`mod` 在 macOS 为 ⌘） | [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L46-L134) / [`#L180-L339`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L180-L339) | 46-134, 180-339 |
| Desktop 终端 / 浏览器插件默认键（`TERMINAL_TOGGLE` / `TERMINAL_NEW`） | [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L480-L490) | 480-490 |
| Desktop 窗口级快捷键调度表（`shortcuts::TABLE` 与 `Phase`） | [`packages/desktop/apps/desktop/src/shell/input/shortcuts.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/input/shortcuts.rs#L19-L185) | 19-185 |
| Desktop Settings › Shortcuts 可视化录制状态机（`Capture`） | [`packages/desktop/features/settings/src/pages/shortcuts.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/shortcuts.rs#L1-L8) / [`#L71-L264`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/shortcuts.rs#L71-L264) | 1-8, 71-264 |
| Hex 语音听写（`prompt.dictate` 默认 ⇧⌘M）行为说明 | [`packages/desktop/features/dictation/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/dictation/src/lib.rs#L1-L20) / [`packages/desktop/apps/desktop/src/session/composer/dictation.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/session/composer/dictation.rs#L95-L113) | 1-20, 95-113 |

**关键常量与接口**：
- `LeaderDefault = "ctrl+x"`：TUI 默认 Leader 键
- `SchemaURL = "https://opencode.ai/v2/cli.json"`：v2 CLI 配置文件 Schema URL
- `TuiKeybind.Definitions`：253 个点号命名 TUI 可配置键绑定全集
- `TuiKeybind.CommandMap`：旧版下划线键名到 v2 点号键名的自动迁移映射表
- `ConfigMigration.run()`：执行 `tui.json` / `kv.json` 迁移与 `cli.json` 内旧键名原地重命名
- `keymap::TABLE`（Rust）：Desktop 全部命令的默认键位，按 `Bind` 枚举顺序排列；`mod` 在 macOS 为 ⌘、其他平台为 Ctrl
- `TERMINAL_TOGGLE` / `TERMINAL_NEW`（Rust `PluginBind`）：Desktop 终端插件的 `terminal.toggle`（默认 `` Ctrl+` ``）与 `terminal.new`（默认 `Ctrl+Alt+t`）
- `LEADER_KEY_ID = "terminal.leaderKey"`：Desktop 集成终端的 Leader 键在 Settings › Shortcuts 中的保留 id

</details>
