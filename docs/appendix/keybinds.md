---
title: "OpenCode 快捷键速查表（TUI / Desktop / IDE 全平台）"
description: "OpenCode v2 全平台快捷键一页速查：涵盖终端 TUI、Rust 桌面端与 IDE 扩展常用键位，附 cli.json 点号键名配置与旧版 tui.json 迁移对照。"
---

# 快捷键速查表

> 打印这页贴在显示器旁边，三天就能肌肉记忆（已对齐 OpenCode `v2.6.3`）

---

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/appendix/keybinds-notes.mini.webp"
     alt="快捷键速查表学霸笔记"
     data-zoom-src="/images/appendix/keybinds-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## Leader 键

OpenCode TUI 使用 **Leader 键** 避免与终端快捷键冲突。

- 默认 Leader 键：`Ctrl+X`
- 默认等待超时：`2000` 毫秒（可在 `~/.config/opencode/cli.json` 的 `leader.timeout` 中修改）
- 使用方式：先按 `Ctrl+X`，**松开所有键**，再按第二个键。

---

## TUI 快捷键

### 基础操作

| 快捷键 | 功能 | 说明 |
|--------|------|------|
| `Enter` | 发送消息 | 发送当前输入 |
| `Shift+Enter` / `Ctrl+J` | 换行 | 在输入框中换行（也支持 `Ctrl+Enter`、`Alt+Enter`） |
| `Shift+Tab` | 切换 Agent | 在主 Agent 间循环切换（v2 默认键；旧版 `Tab` 现仅用于自动补全） |
| `Tab` | 自动补全 | 采纳输入框的补全候选项 |
| `Escape` | 中断 | 停止当前 AI 响应（AI 生成中需 5 秒内连按两次） |
| `Ctrl+B` | 转入后台 | 将阻塞中的 Shell 命令、子 Agent 或脚本等工具转入后台运行 |
| `Ctrl+C` | 清空输入 / 退出 | 输入框有内容时清空，为空时退出 OpenCode |
| `Ctrl+D` | 退出 / 删除字符 | 输入框为空时关闭 OpenCode；有内容时删除光标处字符 |
| `Ctrl+P` / `Ctrl+Shift+P` / `Super+K` | 命令面板 | 打开命令列表；v2.6.3 起三键等效（`Super` 在 macOS 为 `Cmd`，Linux / Windows 为 `Win`） |
| `Ctrl+O` | 最近会话与项目 | 打开最近会话和项目切换菜单 |
| `Ctrl+Alt+K` | 快捷键提示面板 | 开关 which-key 快捷键速查面板 |

::: tip 注意 v2 默认键变更
OpenCode v2 将切换 Agent（`agent.cycle`）的默认快捷键从旧版 `Tab` 改为了 **`Shift+Tab`**，避免和输入区自动补全冲突；反向切换（`agent.cycle.reverse`）默认未绑定（`none`），需要时可在 `cli.json` 自行指定。

v2.6.3 还给命令面板（`command.palette.show`）新增了 `Ctrl+Shift+P` 与 `Super+K` 两个默认键，并启用了 `Super+Alt+[` / `Super+Alt+]` 在用户消息之间前后跳转。
:::

### Leader 键操作

| 快捷键 | 功能 | 说明 |
|--------|------|------|
| `Leader` → `n` | 新建会话 | 等同于 `/new` |
| `Leader` → `l` | 会话列表 | 等同于 `/sessions` |
| `Leader` → `m` | 模型列表 | 等同于 `/models` |
| `Leader` → `a` | Agent 列表 | 选择 Agent |
| `Leader` → `e` | 外部编辑器 | 用外部编辑器编写当前提示词 |
| `Leader` → `c` | 压缩上下文 | 压缩当前会话上下文 |
| `Leader` → `u` | 撤销 | 撤销上一次修改 |
| `Leader` → `r` | 重做 | 重做上一次撤销 |
| `Leader` → `x` | 导出会话 | 导出当前会话到编辑器 |
| `Leader` → `s` | 状态视图 | 查看当前服务与运行状态 |
| `Leader` → `b` | 侧边栏 | 切换右侧信息侧边栏显示 |
| `Leader` → `g` | 时间线 | 打开会话时间线 |
| `Leader` → `y` | 复制消息 | 复制选定消息 |
| `Leader` → `f` | 会话内查找 | 在会话中搜索（也支持 `Cmd+F`） |
| `Leader` → `i` | 媒体 / 图片预览 | 打开会话媒体查看器或图片附件预览 |
| `Leader` → `t` | 终端面板 | 切换集成终端面板（主题切换请通过命令面板或 `/themes`） |
| `Leader` → `←` / `→` | 切换面板焦点 | 在左侧会话区与右侧面板间移动焦点 |
| `Leader` → `↓` / `↑` | 选择 / 关闭终端 | 切换终端标签或关闭终端面板 |
| `Leader` → `w` | 关闭当前标签 | 关闭当前会话标签页 |
| `Leader` → `1` ～ `0` | 直达标签页 | 切换到第 1 ～ 10 个会话标签（也支持 `Ctrl+1` ～ `Ctrl+0`） |
| `Leader` → `Enter` | 排队发送 | 将当前提示词加入发送队列 |
| `Leader` → `p` / `o` | 画中画控制 | 播放/暂停画中画视频 / 在媒体查看器中重新展开 |
| `Leader` → `q` | 退出 / 排队管理 | 关闭 OpenCode（在排队提示上下文中用于管理排队列表） |

### 会话标签页导航

| 快捷键 | 功能 | 说明 |
|--------|------|------|
| `Ctrl+Tab` / `Alt+↓` | 下一个标签 | 切换到下一个已打开的会话标签 |
| `Ctrl+Shift+Tab` / `Alt+↑` | 上一个标签 | 切换到上一个已打开的会话标签 |
| `Alt+Shift+↓` / `Alt+Shift+↑` | 未读标签 | 跳转到下一个 / 上一个未读会话标签 |
| `Ctrl+1` ～ `Ctrl+0` | 直达标签 | 切换到第 1 ～ 10 个会话标签 |
| `Leader` → `w` | 关闭标签 | 关闭当前会话标签 |
| `Ctrl+Shift+T` | 恢复标签 | 重新打开最近关闭的会话标签 |

### Diff viewer

输入 `/diff` 或从命令面板打开 diff viewer；`diff.open` 默认未绑定按键，也可以自行配置。在 v2.6.3 中，键盘导航始终控制 diff 内容区，文件树由鼠标操作。

| 快捷键 | 功能 |
|--------|------|
| `Esc` / `q` | 关闭并返回上一屏 |
| `j` / `↓` 与 `k` / `↑` | 向下 / 向上滚动 |
| `Page Down` / `Ctrl+F` 与 `Page Up` / `Ctrl+B` | 向下 / 向上翻整页 |
| `Ctrl+D` / `Ctrl+U` | 向下 / 向上翻半页 |
| `gg` / `Home` 与 `Shift+G` / `End` | 跳到顶部 / 底部 |
| `]` / `[` | 下一个 / 上一个 hunk |
| `n` / `Alt+↓` 与 `p` / `Alt+↑` | 下一个 / 上一个文件 |
| `b` | 显示 / 隐藏文件树 |
| `s` | 切换单个 / 全部 patch |
| `d` | 切换 diff 来源 |
| `v` | 切换分栏 / 统一视图 |
| `f` | 切换全屏 / 侧栏视图 |
| `m` | 标记或取消标记文件为已审阅 |
| `?` | 显示完整帮助 |

### 媒体查看器（Media Viewer）

按 `Leader` → `i` 打开会话中的图片或视频后，查看器内置以下快捷键（不属于 `cli.json` 的 `keybinds` 配置项）：

| 快捷键 | 功能 | 说明 |
|--------|------|------|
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

### 子会话导航

| 快捷键 | 功能 | 说明 |
|--------|------|------|
| `↓` | 子 Agent 选择器 | 打开或切换子 Agent 选择列表 |
| `→` | 下一个子会话 | 切换到下一个子 Agent 会话 |
| `←` | 上一个子会话 | 切换到上一个子 Agent 会话 |
| `↑` | 父会话 | 返回父会话 |

### 消息滚动

| 快捷键 | 功能 |
|--------|------|
| `Page Up` / `Ctrl+Alt+B` | 向上翻页 |
| `Page Down` / `Ctrl+Alt+F` | 向下翻页 |
| `Ctrl+Alt+U` | 向上半页 |
| `Ctrl+Alt+D` | 向下半页 |
| `Ctrl+Alt+Y` / `Ctrl+Alt+E` | 向上 / 向下滚动一行 |
| `Ctrl+G` / `Home` / `Alt+Home` | 跳到顶部 |
| `Ctrl+Alt+G` / `End` | 跳到底部 |
| `Alt+End` | 跳到最后一条用户消息 |
| `Super+Alt+[` / `Super+Alt+]` | 跳到上一条 / 下一条用户消息（v2.6.3 新增默认键） |

### 输入区操作

| 快捷键 | 功能 |
|--------|------|
| `Ctrl+A` / `Ctrl+E` | 光标移到行首 / 行尾 |
| `←`（`Ctrl+B`） / `→`（`Ctrl+F`） | 光标后退 / 前进一字符（有阻塞工具运行时 `Ctrl+B` 优先转入后台） |
| `Alt+B` / `Alt+←` / `Ctrl+←` | 光标后退一单词 |
| `Alt+F` / `Alt+→` / `Ctrl+→` | 光标前进一单词 |
| `Ctrl+K` / `Ctrl+U` | 删除到行尾 / 行首 |
| `Ctrl+W` / `Ctrl+Backspace` / `Alt+Backspace` | 删除前一单词 |
| `Alt+D` / `Alt+Delete` / `Ctrl+Delete` | 删除后一单词 |
| `Ctrl+D` / `Delete` | 删除当前字符 |
| `Ctrl+Shift+D` | 删除整行 |
| `Ctrl+-` / `Cmd+Z` | 撤销输入 |
| `Ctrl+.` / `Cmd+Shift+Z` | 重做输入 |
| `Cmd+A` | 全选输入内容 |
| `↑` / `↓` | 浏览输入历史 |

### 模型切换

| 快捷键 | 功能 | 说明 |
|--------|------|------|
| `F2` | 切换最近模型 | 循环切换最近使用的模型 |
| `Shift+F2` | 反向切换 | 反向切换最近使用的模型 |
| `Ctrl+T` | 切换变体 | 循环切换当前模型的推理变体 |
| `Leader` → `m` | 打开模型列表 | 弹窗内支持 `Ctrl+A` 切服务商、`Ctrl+F` 收藏、`Ctrl+U` 查用量限额 |

### 权限确认

当 TUI 弹出权限确认条时，通过以下按键快速响应：

| 快捷键 | 功能 |
|--------|------|
| `←` / `h` 与 `→` / `l` | 在「允许一次 / 始终允许 / 拒绝」之间切换选项 |
| `Enter` | 确认当前选中项 |
| `Esc` | 退出全屏展开，或直接拒绝本次权限请求 |
| `Ctrl+F` | 切换权限详情全屏 / 折叠视图 |

---

## OpenCode Desktop 常用快捷键速查

OpenCode Desktop 从 `v2.6.3` 的源码看已是原生 Rust 应用（代码位于 `packages/desktop/`），采用平台标准修饰键（macOS 为 `Cmd`，Windows / Linux 为 `Ctrl`），并且支持在 **Settings › Shortcuts** 里按分组搜索、可视化重新录制所有快捷键（最多 4 个键的和弦；`Esc` 停止录制，单独按 `Backspace` / `Delete` 解绑，Reset to defaults 一键还原）。想深入了解 Home 视图、内置浏览器、持久化终端与独立设置窗的完整玩法，可以继续看 [2.7 OpenCode Desktop 桌面端实战](/2-daily/07-desktop-app)。

### 全局工作台、Agent 与搜索

| 分类 | 功能 | macOS | Windows / Linux |
|------|------|-------|-----------------|
| **Agent / 模型** | 切换 Agent（Plan / Build 等） | `Cmd+.`（反向 `Cmd+Shift+.`） | `Ctrl+.`（反向 `Ctrl+Shift+.`） |
| **Agent / 模型** | 选择模型 / 切换变体 | `Cmd+'` / `Cmd+Shift+D` | `Ctrl+'` / `Ctrl+Shift+D` |
| **Agent / 模型** | 切换 MCP 面板 | `Cmd+;` | `Ctrl+;` |
| **全局面板** | 命令面板（Search everything） | `Cmd+K` 或 `Cmd+Shift+P` | `Ctrl+K` 或 `Ctrl+Shift+P` |
| **全局面板** | 全局搜索会话 | `Cmd+Shift+F` | `Ctrl+Shift+F` |
| **全局面板** | 打开设置 / 弹出独立设置窗 | `Cmd+,` / `Cmd+Shift+,` | `Ctrl+,` / `Ctrl+Shift+,` |
| **全局面板** | 切换 Home 视图 | `Cmd+B` | `Alt+Home` |
| **全局面板** | 切换左侧边栏 / 右侧 Review 面板 | `Cmd+Shift+B` / `Cmd+Opt+B` 或 `Cmd+Shift+R` | `Ctrl+Shift+B` / `Ctrl+Shift+R` |
| **全局面板** | 切换底部面板 | `Cmd+J` | `Ctrl+J` |
| **全局面板** | 切换集成终端 / 新建终端 | `` Ctrl+` `` / `Ctrl+Alt+T` | `` Ctrl+` `` / `Ctrl+Alt+T` |
| **全局面板** | 放大 / 缩小 / 重置缩放 | `Cmd+=` / `Cmd+-` / `Cmd+0` | `Ctrl+=` / `Ctrl+-` / `Ctrl+0` |
| **搜索与跳转** | 快速打开项目文件 / 跳转历史消息 | `Cmd+P` / `Cmd+Opt+G` | `Ctrl+P` / `Ctrl+Alt+G` |
| **搜索与跳转** | 上一条 / 下一条消息 | `Cmd+Opt+[` / `Cmd+Opt+]` | `Ctrl+Alt+[` / `Ctrl+Alt+]` |
| **新建会话** | 选择 Worktree / 选择基础分支 | `Cmd+Opt+O` / `Cmd+Opt+B` | `Ctrl+Alt+O` / `Ctrl+Alt+B` |
| **新建会话** | 循环切换会话位置 | `Cmd+Opt+L` | `Ctrl+Alt+L` |
| **新建会话** | 搜索并切换项目 | `Cmd+Shift+O` | `Ctrl+Shift+O` |
| **输入与运行** | 聚焦输入框 / 切换 Shell 模式 / 上传附件 | `Ctrl+L` / `Cmd+Shift+X` / `Cmd+U` | `Ctrl+L` / `Ctrl+Shift+X` / `Ctrl+U` |
| **输入与运行** | 把打开文件中选中的行加入输入框 | `Cmd+Shift+L` | `Ctrl+Shift+L` |
| **输入与运行** | Hex 语音听写 | `Cmd+Shift+M` | `Ctrl+Shift+M` |
| **输入与运行** | 停止生成 / 阻塞工具转后台 | `Esc`（或 `Ctrl+G`） / `Ctrl+B` | `Esc` / `Ctrl+B` |
| **输入与运行** | 当前项目自动接受权限 | `Cmd+Shift+A` | `Ctrl+Shift+A` |

### 会话与侧栏标签页

| 功能 | macOS | Windows / Linux |
|------|-------|-----------------|
| 新建会话标签 | `Cmd+T` 或 `Cmd+N` | `Ctrl+T` 或 `Ctrl+N` |
| 分层关闭标签（右侧面板打开时优先关侧栏标签） | `Cmd+W` | `Ctrl+W` |
| 直接关闭整个会话标签 | `Cmd+Opt+W` | `Ctrl+Alt+W` |
| 恢复最近关闭的标签页 | `Cmd+Shift+T` | `Ctrl+Shift+T` |
| 搜索最近关闭的标签页 | 未绑定（避开系统 `Cmd+H`） | `Ctrl+H` |
| 切换上 / 下一个标签页 | `Cmd+Opt+←` / `→`、`Cmd+Shift+[` / `]` 或 `Ctrl+Shift+Tab` / `Ctrl+Tab` | `Ctrl+Shift+Tab` / `Ctrl+Tab` 或 `Ctrl+Alt+←` / `→` |
| 上一个 / 下一个会话 | `Alt+↑` / `Alt+↓` | `Alt+↑` / `Alt+↓` |
| 上一个 / 下一个未读会话 | `Shift+Alt+↑` / `Shift+Alt+↓` | `Shift+Alt+↑` / `Shift+Alt+↓` |
| 跳到下一个待处理事项（跳过未读行，只到审批 / 提问） | `Alt+J` | `Alt+J` |
| 直达第 1 ～ 9 个标签页 | `Cmd+1` ～ `Cmd+9` | `Ctrl+1` ～ `Ctrl+9` |
| 导航历史后退 / 前进 | `Cmd+[` / `Cmd+]` | `Ctrl+[` / `Ctrl+]` |
| 重命名会话 / 归档会话 | `Ctrl+R` / `Cmd+Shift+S` | `Ctrl+R` / `Ctrl+Shift+S` |

<AdInArticle />

### 内置浏览器（Built-in Browser）

当内置浏览器面板打开或获得焦点时，快捷键与主流浏览器保持一致：

| 功能 | macOS | Windows / Linux |
|------|-------|-----------------|
| 打开内置浏览器 | `Ctrl+Cmd+B` | `Ctrl+Alt+B` |
| 新建 / 关闭浏览器标签页 | `Cmd+T` / `Cmd+W` | `Ctrl+T` / `Ctrl+W` |
| 聚焦地址栏 | `Cmd+L` | `Ctrl+L` |
| 刷新页面 / 强刷（不保存页面已填内容） | `Cmd+R`（或 `F5`） / `Cmd+Opt+R` | `Ctrl+R`（或 `F5`） / `Ctrl+F5` |
| 页内查找 / 下一个 / 上一个 | `Cmd+F` / `Cmd+G` / `Cmd+Shift+G` | `Ctrl+F` / `Ctrl+G`（`F3`） / `Ctrl+Shift+G`（`Shift+F3`） |
| 圈选网页元素并批注到对话 | `Cmd+Shift+C` | `Ctrl+Shift+C` |

---

## IDE 扩展快捷键

### VS Code / Cursor

| 快捷键 (macOS) | 快捷键 (Win/Linux) | 功能 |
|----------------|---------------------|------|
| `Cmd+Esc` | `Ctrl+Esc` | 打开 OpenCode 面板 |
| `Cmd+Shift+Esc` | `Ctrl+Shift+Esc` | 新建会话 |
| `Cmd+Option+K` | `Ctrl+Alt+K` | 插入当前文件引用 |

---

## 自定义 TUI 快捷键

在 OpenCode v2.6.3 中，TUI 快捷键统一配置在 **`~/.config/opencode/cli.json`** 的 `keybinds` 字段下，键名采用**点号分隔**格式（如 `agent.cycle`、`session.new`），支持 JSONC 注释与尾逗号：

```json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "keybinds": {
    "leader": "ctrl+x",
    "agent.cycle": "shift+tab",
    "session.new": "<leader>n",
    "session.list": "<leader>l",
    "model.list": "<leader>m"
  }
}
```

### 禁用快捷键

设置为 `"none"` 或 `false` 即可禁用对应快捷键：

```json
{
  "keybinds": {
    "session.compact": false
  }
}
```

### 多键绑定

用逗号分隔多个按键，或使用字符串数组：

```json
{
  "keybinds": {
    "app.exit": "ctrl+c,ctrl+d,<leader>q"
  }
}
```

### 配置位置、覆盖与旧版 `tui.json` 自动迁移

- **默认位置**：`~/.config/opencode/cli.json`（遵循 XDG 配置目录；也支持通过环境变量 `OPENCODE_CLI_CONFIG_CONTENT` 注入 JSON 内容覆盖合并）。
- **旧版 `tui.json` 自动迁移**：如果 `cli.json` 尚不存在，启动 OpenCode CLI/TUI 会自动读取同目录下的旧版 `tui.json`（以及状态目录下的 `kv.json`），把旧下划线键名（如 `agent_cycle` → `agent.cycle`、`session_new` → `session.new`、`command_list` → `command.palette.show`）连同主题、光标、滚动、Diff 设置一并迁移生成 `cli.json`。
- **旧键名原地兼容**：即使你已在 `cli.json` 中写入了旧下划线键名，启动时也会自动原地重命名为 v2 点号键名（若新旧键名并存，会保留新点号键名并清理旧键名）。

### 光标外观与 Leader 超时

`cursor` 和 `leader` 与 `keybinds` 同级配置：

- `cursor.style` 支持 `block`（默认）、`underline`、`line`、`default`，`cursor.blinking` 默认 `true`。设为 `default` 时保留终端原生设置并忽略 `blinking`。
- `leader.timeout` 默认 `2000`（单位毫秒），用于控制按下 Leader 键后等待下一个按键的超时时间。

---

## 常用可配置 TUI 键绑定（`cli.json`）

以下键名与默认值均核对自 OpenCode `v2.6.3` 源码 `packages/tui/src/config/keybind.ts`。

### 基础与全局

| 键名 | 默认值 | 说明 |
|------|--------|------|
| `leader` | `ctrl+x` | Leader 键 |
| `app.exit` | `ctrl+c,ctrl+d,<leader>q` | 退出应用 |
| `app.clear` | `ctrl+l` | 清屏（Mini 模式） |
| `command.palette.show` | `ctrl+p,ctrl+shift+p,super+k` | 打开命令面板（v2.6.3 新增 `ctrl+shift+p` 与 `super+k`） |
| `diff.open` | `none` | 打开 diff viewer |
| `which-key.toggle` | `ctrl+alt+k` | 开关 which-key 快捷键面板 |

### 会话与标签页管理

| 键名 | 默认值 | 说明 |
|------|--------|------|
| `session.new` | `<leader>n` | 新建会话 |
| `session.list` | `<leader>l` | 会话列表 |
| `open.menu` | `ctrl+o` | 打开最近会话与项目菜单 |
| `session.export` | `<leader>x` | 导出会话到编辑器 |
| `session.copy` | `none` | 复制会话记录 |
| `session.copy.id` | `none` | 复制会话 ID |
| `session.interrupt` | `escape` | 中断当前响应 |
| `session.background` | `ctrl+b` | 将阻塞中的工具转入后台 |
| `session.compact` | `<leader>c` | 压缩会话上下文 |
| `session.timeline` | `<leader>g` | 打开会话时间线 |
| `session.find` | `<leader>f,super+f` | 会话内查找 |
| `session.media.view` | `<leader>i` | 查看会话媒体 |
| `session.fork` | `none` | 从消息分叉会话 |
| `session.rename` | `ctrl+r` | 重命名会话 |
| `session.delete` | `ctrl+d` | 删除会话 |
| `session.pin.toggle` | `ctrl+f` | 置顶或取消置顶会话 |
| `session.queued_prompts` | `<leader>q` | 管理排队提示词 |
| `session.child.first` | `down` | 打开子 Agent 选择器 |
| `session.child.next` | `right` | 下一个子会话 |
| `session.child.previous` | `left` | 上一个子会话 |
| `session.parent` | `up` | 返回父会话 |
| `session.tab.next` | `ctrl+tab,alt+down` | 下一个会话标签 |
| `session.tab.previous` | `ctrl+shift+tab,alt+up` | 上一个会话标签 |
| `session.tab.next_unread` | `alt+shift+down` | 下一个未读会话标签 |
| `session.tab.previous_unread` | `alt+shift+up` | 上一个未读会话标签 |
| `session.tab.close` | `<leader>w` | 关闭当前会话标签 |
| `session.tab.reopen` | `ctrl+shift+t` | 恢复最近关闭的会话标签 |
| `session.tab.select.1` ～ `10` | `<leader>1,ctrl+1` ～ `<leader>0,ctrl+0` | 切换到第 1 ～ 10 个会话标签 |

> 注：`session.share` 与 `session.unshare` 已在 v2.6.3 中废弃（会话分享功能已移除，键名仅保留配置兼容，默认 `none`）。

### 模型、Agent 与扩展

| 键名 | 默认值 | 说明 |
|------|--------|------|
| `model.list` | `<leader>m` | 模型列表 |
| `model.cycle_recent` | `f2` | 切换最近模型 |
| `model.cycle_recent_reverse` | `shift+f2` | 反向切换最近模型 |
| `model.cycle_favorite` | `none` | 切换收藏模型 |
| `model.cycle_favorite_reverse` | `none` | 反向切换收藏模型 |
| `model.dialog.provider` | `ctrl+a` | 在模型弹窗中打开服务商列表 |
| `model.dialog.favorite` | `ctrl+f` | 在模型弹窗中收藏 / 取消收藏 |
| `model.dialog.usage` | `ctrl+u` | 在模型弹窗中查看用量限额 |
| `variant.cycle` | `ctrl+t` | 切换模型变体 |
| `variant.list` | `none` | 模型变体列表 |
| `agent.list` | `<leader>a` | Agent 列表 |
| `agent.cycle` | `shift+tab` | 切换下一个 Agent |
| `agent.cycle.reverse` | `none` | 切换上一个 Agent |
| `prompt.skills` | `none` | 打开 Skill 选择器 |
| `mcp.list` | `none` | 列出 MCP 服务器 |
| `usage.show` | `none` | 查看用量限额 |

### Diff viewer

| 键名 | 默认值 | 说明 |
|------|--------|------|
| `diff.close` | `escape,q` | 关闭 diff viewer |
| `diff.down` / `diff.up` | `j,down` / `k,up` | 向下 / 向上滚动 |
| `diff.page.down` / `diff.page.up` | `pagedown,ctrl+f` / `pageup,ctrl+b` | 向下 / 向上翻整页 |
| `diff.half_page.down` / `diff.half_page.up` | `ctrl+d` / `ctrl+u` | 向下 / 向上翻半页 |
| `diff.first` / `diff.last` | `gg,home` / `shift+g,end` | 跳到顶部 / 底部 |
| `diff.next_hunk` / `diff.previous_hunk` | `]` / `[` | 下一个 / 上一个 hunk |
| `diff.next_file` / `diff.previous_file` | `n,alt+down` / `p,alt+up` | 下一个 / 上一个文件 |
| `diff.toggle_file_tree` | `b` | 切换文件树 |
| `diff.single_patch` | `s` | 切换单个 / 全部 patch |
| `diff.switch_source` | `d` | 切换 diff 来源 |
| `diff.toggle_view` | `v` | 切换分栏 / 统一视图 |
| `diff.toggle_fullscreen` | `f` | 切换全屏 / 侧栏视图 |
| `diff.mark_reviewed` | `m` | 标记或取消标记已审阅 |
| `diff.help` | `?,shift+?,shift+/` | 显示帮助 |

> 注：旧版文件树键盘项（`diff.toggle`、`diff.expand`、`diff.expand_all`、`diff.collapse`、`diff.switch_focus`）在 v2.6.3 中已废弃，默认值均为 `none`。

### 界面、面板与画中画

| 键名 | 默认值 | 说明 |
|------|--------|------|
| `prompt.editor` | `<leader>e` | 打开外部编辑器 |
| `theme.switch` | `none` | 主题列表 |
| `theme.switch_mode` | `none` | 切换深色 / 浅色模式 |
| `session.sidebar.toggle` | `<leader>b` | 切换侧边栏 |
| `session.toggle.scrollbar` | `none` | 切换滚动条 |
| `session.toggle.thinking` | `none` | 切换思考过程显示 |
| `opencode.status` | `<leader>s` | 状态视图 |
| `pane.focus.left` / `pane.focus.right` | `<leader>left` / `<leader>right` | 聚焦会话区 / 右侧面板 |
| `terminal.toggle` | `<leader>t` | 切换终端面板 |
| `terminal.select` / `terminal.close` | `<leader>down` / `<leader>up` | 选择终端 / 关闭终端面板 |
| `media.pip.toggle` | `<leader>p` | 播放或暂停画中画视频 |
| `media.pip.expand` | `<leader>o` | 将画中画展开到媒体查看器 |
| `media.pip.close` | `none` | 关闭画中画视频 |

### 消息操作与滚动

| 键名 | 默认值 | 说明 |
|------|--------|------|
| `session.undo` | `<leader>u` | 撤销消息 |
| `session.redo` | `<leader>r` | 重做消息 |
| `messages.copy` | `<leader>y` | 复制消息 |
| `session.message.next` / `session.message.previous` | `none` | 下一条 / 上一条消息 |
| `session.message.user.next` / `session.message.user.previous` | `super+alt+]` / `super+alt+[` | 下一条 / 上一条用户消息（v2.6.3 起默认启用） |
| `session.messages_last_user` | `alt+end` | 跳到最后一条用户消息 |
| `session.page.up` | `pageup,ctrl+alt+b,kppageup` | 向上翻页 |
| `session.page.down` | `pagedown,ctrl+alt+f,kppagedown` | 向下翻页 |
| `session.half.page.up` / `session.half.page.down` | `ctrl+alt+u` / `ctrl+alt+d` | 向上 / 向下半页 |
| `session.line.up` / `session.line.down` | `ctrl+alt+y` / `ctrl+alt+e` | 向上 / 向下一行 |
| `session.first` | `ctrl+g,home,alt+home,kphome` | 跳到顶部 |
| `session.last` | `ctrl+alt+g,end,kpend` | 跳到底部 |

### 输入框操作

| 键名 | 默认值 | 说明 |
|------|--------|------|
| `input.submit` | `return` | 发送消息 |
| `input.newline` | `shift+return,ctrl+return,alt+return,ctrl+j` | 换行 |
| `prompt.queue` | `<leader>return` | 将输入加入排队列表 |
| `prompt.images.view` | `<leader>i` | 查看图片附件 |
| `prompt.clear` | `ctrl+c` | 清空输入 |
| `prompt.paste` | `ctrl+v`（`preventDefault: false`） | 粘贴剪贴板内容 |
| `input.move.left` / `input.move.right` | `left,ctrl+b` / `right,ctrl+f` | 光标左移 / 右移 |
| `input.move.up` / `input.move.down` | `up` / `down` | 光标上移 / 下移 |
| `input.select.left` / `input.select.right` | `shift+left` / `shift+right` | 选中左移 / 右移 |
| `input.select.up` / `input.select.down` | `shift+up` / `shift+down` | 选中上移 / 下移 |
| `input.line.home` / `input.line.end` | `ctrl+a` / `ctrl+e` | 行首 / 行尾 |
| `input.select.line.home` / `input.select.line.end` | `ctrl+shift+a` / `ctrl+shift+e` | 选中到行首 / 行尾 |
| `input.visual.line.home` / `input.visual.line.end` | `alt+a` / `alt+e` | 可视行首 / 可视行尾 |
| `input.select.visual.line.home` / `input.select.visual.line.end` | `alt+shift+a` / `alt+shift+e` | 选中到可视行首 / 尾 |
| `input.buffer.home` / `input.buffer.end` | `none` | 缓冲区开头 / 结尾 |
| `input.select.buffer.home` / `input.select.buffer.end` | `shift+home` / `shift+end` | 选中到缓冲区开头 / 结尾 |
| `input.delete.line` | `ctrl+shift+d` | 删除整行 |
| `input.delete.to.line.end` / `input.delete.to.line.start` | `ctrl+k` / `ctrl+u` | 删除到行尾 / 行首 |
| `input.backspace` | `backspace,shift+backspace` | 退格 |
| `input.delete` | `ctrl+d,delete,shift+delete` | 删除字符 |
| `input.undo` / `input.redo` | `ctrl+-,super+z` / `ctrl+.,super+shift+z` | 撤销 / 重做输入 |
| `input.word.forward` / `input.word.backward` | `alt+f,alt+right,ctrl+right` / `alt+b,alt+left,ctrl+left` | 下一个 / 上一个单词 |
| `input.select.word.forward` / `input.select.word.backward` | `alt+shift+f,alt+shift+right` / `alt+shift+b,alt+shift+left` | 选中下一 / 上一单词 |
| `input.delete.word.forward` | `alt+d,alt+delete,ctrl+delete` | 删除下一个单词 |
| `input.delete.word.backward` | `ctrl+w,ctrl+backspace,alt+backspace` | 删除上一个单词 |
| `input.select.all` | `super+a` | 全选输入 |

### 历史、权限与终端

| 键名 | 默认值 | 说明 |
|------|--------|------|
| `prompt.history.previous` | `up` | 上一条历史 |
| `prompt.history.next` | `down` | 下一条历史 |
| `permission.prompt.fullscreen` | `ctrl+f` | 切换权限弹窗全屏 |
| `terminal.suspend` | `ctrl+z` | 挂起终端（终端不支持挂起时自动禁用，并把 `ctrl+z` 合并到 `input.undo`） |
| `terminal.title.toggle` | `none` | 切换终端标题 |

---

## Shift+Enter 配置

部分终端默认不发送 `Shift+Enter` 扩展键序列。

### Windows Terminal 配置

编辑 `settings.json`：

```json
{
  "actions": [
    {
      "command": {
        "action": "sendInput",
        "input": "\u001b[13;2u"
      },
      "id": "User.sendInput.ShiftEnterCustom"
    }
  ],
  "keybindings": [
    {
      "keys": "shift+enter",
      "id": "User.sendInput.ShiftEnterCustom"
    }
  ]
}
```

---

## 快捷键速记口诀

```
Shift+Tab 切 Agent，Ctrl+C 清
Ctrl+B 扔后台，Esc 立刻停
Leader 加字母，功能随便挑
n 新建 l 列表 m 模型
u 撤销 r 重做不用愁
方向键左右，子会话来回走
```

---

## 相关资源

- [2.7 OpenCode Desktop 桌面端实战](/2-daily/07-desktop-app) - Home 视图、内置浏览器、持久化终端、独立设置窗与桌面端快捷键详解
- [配置选项参考](./config-ref) - 完整配置说明
- [5.6b 快捷键](../5-advanced/06b-keybinds) - 快捷键定制教程
- [5.6a 主题系统](../5-advanced/06a-themes) - 主题定制教程

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.6.3`（commit `af61279cc079a90a911258eea4d20790a4ad2ac7`）

| 功能 | 文件路径 | 行号 |
|------|---------|------|
| TUI 全部 253 个默认快捷键与点号键名 Schema | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L41-L313) | 41-313 |
| 旧版下划线键名到 v2 点号键名映射 `CommandMap` | [`packages/tui/src/config/v1/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/v1/keybind.ts#L251-L414) | 251-414 |
| `cli.json` 路径加载、环境变量覆盖与迁移入口 | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/config.ts#L26-L86) | 26-86 |
| `cli.json` JSON Schema 地址定义 | [`packages/cli/src/config/schema.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/schema.ts#L4-L10) | 4-10 |
| `tui.json` / `kv.json` 自动迁移与旧键名原地重命名 | [`packages/cli/src/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/migrate.ts#L37-L117) | 37-117 |
| `cursor`、`leader.timeout` 配置与 `terminal.suspend` 回退解析 | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L61-L89) / [`#L295-L347`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L295-L347) | 61-89, 295-347 |
| TUI `Escape` 5 秒连按两次中断与 Shell 模式退出 | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/index.tsx#L595-L625) / [`#L1148-L1163`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/index.tsx#L1148-L1163) | 595-625, 1148-1163 |
| TUI Diff viewer 快捷键注册 | [`packages/tui/src/feature-plugins/system/diff-viewer.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/feature-plugins/system/diff-viewer.tsx#L589-L774) | 589-774 |
| TUI 媒体查看器快捷键定义与绑定 | [`packages/tui/src/component/media/viewer.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/media/viewer.tsx#L33-L67) / [`#L247-L302`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/media/viewer.tsx#L247-L302) | 33-67, 247-302 |
| TUI 权限确认弹窗快捷键 | [`packages/tui/src/routes/session/permission.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/permission.tsx#L441-L497) | 441-497 |
| Desktop 全部默认键位表（`Bind` 枚举与 `TABLE`，`mod` 在 macOS 为 ⌘） | [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L46-L134) / [`#L180-L339`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L180-L339) | 46-134, 180-339 |
| Desktop 命令面板（`mod+k, mod+shift+p`）、设置与全局搜索 | [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L190-L206) | 190-206 |
| Desktop Home 视图（`mod+b` / `alt+home`）、侧栏与 Review 面板切换 | [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L198-L201) | 198-201 |
| Desktop 标签页新建 / 关闭 / 恢复 / 已关闭搜索（`ctrl+h`） | [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L214-L221) | 214-221 |
| Desktop 标签页循环切换（macOS 含 `mod+shift+[` / `]`）与数字直达 | [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L224-L261) | 224-261 |
| Desktop 会话导航、消息跳转、后台、重命名与归档 | [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L244-L276) | 244-276 |
| Desktop 会话视图级键位：Agent（`mod+.`）、模型、变体、附件、停止与缩放 | [`packages/desktop/crates/opencode-ui/src/keymap/base.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/base.rs#L150-L175) | 150-175 |
| Desktop 输入框聚焦、Shell 模式、选中行加入输入框与 Hex 听写（`mod+shift+m`） | [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L213) / [`#L280`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L280) / [`#L328-L333`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L328-L333) | 213, 280, 328-333 |
| Desktop 新建会话 Worktree / 基础分支 / 位置循环 | [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L324-L326) | 324-326 |
| Desktop 窗口级快捷键调度表（`shortcuts::TABLE` 与 `Phase`） | [`packages/desktop/apps/desktop/src/shell/input/shortcuts.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/input/shortcuts.rs#L19-L185) | 19-185 |
| Desktop Settings › Shortcuts 可视化录制（分组与录制规则） | [`packages/desktop/features/settings/src/pages/shortcuts.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/shortcuts.rs#L1-L8) / [`#L71-L264`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/shortcuts.rs#L71-L264) | 1-8, 71-264 |
| Desktop 终端插件 `terminal.toggle` / `terminal.new` 与 Rust 侧默认键常量 | [`packages/desktop/plugins/terminal/init.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/terminal/init.js#L119-L148) / [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L480-L490) | 119-148, 480-490 |
| Desktop 内置浏览器快捷键注册（打开 / 刷新 / 查找 / 地址栏 / 圈选批注） | [`packages/desktop/plugins/browser/init.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/browser/init.js#L1665-L1675) / [`#L1748-L1834`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/browser/init.js#L1748-L1834) | 1665-1675, 1748-1834 |
| Desktop 网页聚焦时让给应用壳的快捷键规则 | [`packages/desktop/apps/desktop/src/surfaces/browser/keys.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/browser/keys.rs#L1-L56) | 1-56 |
| Hex 语音听写行为说明（按一下开始、再按结束，长按为按住说话） | [`packages/desktop/features/dictation/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/dictation/src/lib.rs#L1-L20) | 1-20 |
| VS Code / Cursor 扩展快捷键 | [`sdks/vscode/package.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/sdks/vscode/package.json#L59-L84) | 59-84 |

**关键常量与接口**：
- `LeaderDefault = "ctrl+x"`：TUI 默认 Leader 键
- `SchemaURL = "https://opencode.ai/v2/cli.json"`：v2 CLI 配置文件 Schema URL
- `TuiKeybind.Definitions`：253 个点号命名 TUI 可配置键绑定全集
- `TuiKeybind.CommandMap`：旧版下划线键名到 v2 点号键名的自动迁移映射表
- `keymap::TABLE`（Rust）：Desktop 全部命令的默认键位，按 `Bind` 枚举顺序排列；`mod` 在 macOS 为 ⌘、其他平台为 Ctrl
- `TERMINAL_TOGGLE` / `TERMINAL_NEW` / `BROWSER_RELOAD_PAGE`（Rust `PluginBind`）：Desktop 终端与浏览器插件的默认键（`` Ctrl+` `` / `Ctrl+Alt+t` / `Cmd+R` 或 `Ctrl+R`）

</details>
