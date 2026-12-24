---
title: 5.8a VS Code 扩展
subtitle: VS Code、Cursor 等编辑器集成
course: OpenCode 中文实战课
stage: 第五阶段
lesson: "5.8a"
duration: 10 分钟
practice: 10 分钟
level: 进阶
description: 在 VS Code、Cursor、Windsurf 中安装配置官方 OpenCode 扩展（sst-dev.opencode）：快捷键唤起终端、用 v2 行号语法 @file#37-42 发送选中代码、配置 $VISUAL/$EDITOR 外部编辑器与常见问题排查。
tags:
  - IDE
  - VS Code
  - Cursor
prerequisite:
  - 2.1 界面与基础操作
---

# 5.8a VS Code 扩展

> 在 VS Code、Cursor 等编辑器中使用 OpenCode。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/08a-ide-vscode-notes.mini.webp" alt="VS Code扩展学霸笔记" data-zoom-src="/images/5-advanced/08a-ide-vscode-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 安装 VS Code 扩展
- 使用快捷键快速调用
- 发送选中代码给 OpenCode
- 配置外部编辑器

---

## 支持的编辑器

- VS Code
- Cursor
- Windsurf
- VSCodium

> 如果你使用 Zed、JetBrains、Neovim 等编辑器，请查看 [5.8b ACP 协议](./08b-acp)。

---

## 安装方式

扩展依赖本机已安装 `opencode` CLI（在终端可执行 `opencode --version`），且 VS Code 版本需 `^1.94.0`。

### 扩展市场安装（推荐）

1. 打开扩展市场（`Cmd+Shift+X` / `Ctrl+Shift+X`）
2. 搜索 **`opencode`**（发布者 ID 为 **`sst-dev.opencode`**）
3. 点击 **Install**

### 命令行一键安装

```bash
# VS Code
code --install-extension sst-dev.opencode

# Cursor（使用 Open VSX 或本地扩展市场）
cursor --install-extension sst-dev.opencode
```

---

## 快捷键与命令面板

| 功能 | 命令面板名称（`OpenCode` 分组） | macOS | Windows/Linux |
|------|-------------------------------|-------|---------------|
| 打开 / 聚焦面板 | `OpenCode: Open Terminal` | `Cmd+Esc` | `Ctrl+Esc` |
| 新建会话终端 | `OpenCode: New OpenCode Terminal` | `Cmd+Shift+Esc` | `Ctrl+Shift+Esc` |
| 插入文件引用 | `OpenCode: Add Filepath to Terminal` | `Cmd+Option+K` | `Alt+Ctrl+K` |

### 功能说明

- **打开面板**（`opencode.openTerminal`）：若已有名称为 `opencode` 的集成终端则直接聚焦，否则在右侧分屏（`ViewColumn.Beside`）新建终端并运行 `opencode`（自动注入 `OPENCODE_CALLER=vscode`）
- **新建会话**（`opencode.openNewTerminal`）：无论是否已有会话，直接再开一个新的 `opencode` 分屏终端（编辑器右上角标题栏也提供快捷按钮）
- **插入文件引用**（`opencode.addFilepathToTerminal`）：将当前活动文件与选中行号按 v2 语法发送到 `opencode` 终端输入框（不会自动回车发送），格式如 `@File#37-42`

---

## 使用流程

1. 按 `Cmd+Esc` / `Ctrl+Esc` 打开分屏 OpenCode 终端
2. 在编辑器中选中目标代码
3. 按 `Cmd+Option+K` / `Alt+Ctrl+K` 插入带行号的相对路径引用
4. 补一句具体诉求，回车发送

<AdInArticle />

### 选中行自动感应（v2 语法）

扩展会自动检测当前工作区内的选中范围，并生成 v2 标准的相对路径 + 行号引用（新版已移除 v1 的 `#L` 前缀；如果选区刚好停在下一行第 0 列，也会自动剔除多余空行）：

| 选中内容 | 生成的引用 | 说明 |
|---------|-----------|------|
| 第 10 行 | `@file.ts#10` | 单行 |
| 第 10-20 行 | `@file.ts#10-20` | 多行范围 |
| 未选中 | `@file.ts` | 整个文件 |

**使用示例**：

1. 在编辑器中选中第 15-25 行代码
2. 按 `Cmd+Option+K`（Windows/Linux 按 `Alt+Ctrl+K`）
3. OpenCode 输入框自动填入 `@src/utils.ts#15-25`
4. 输入「帮我优化这段代码」，AI 就能精准聚焦这 10 行并保留周边上下文

::: tip 💡 为什么用行号而不是直接贴代码？
行号引用让 AI 去读取文件，这样：
- AI 能看到文件的完整上下文（上下相邻的函数、类型定义等）
- 代码修改后，引用始终指向正确的位置
- 避免对话内容过长，节省 token
:::

---

## 外部编辑器配置

在 TUI 中执行 `/editor`（或按快捷键 `<leader>e`）撰写长提示词时，OpenCode 会按 **`$VISUAL` → `$EDITOR`** 的顺序启动外部编辑器（导出会话在 v2 中则通过 `/export` 打开内置导出面板，支持直接保存为 Markdown 或复制到剪贴板）。

### Linux / macOS

```bash
# VS Code
export EDITOR="code --wait"

# Cursor
export EDITOR="cursor --wait"

# Vim
export EDITOR="vim"

# Nano
export EDITOR="nano"
```

添加到你的 shell 配置（`~/.bashrc` 或 `~/.zshrc`）使其永久生效。

### Windows CMD

```cmd
set EDITOR=notepad

rem VS Code（需要 --wait）
set EDITOR=code --wait
```

使用 **系统属性** > **环境变量** 使其永久生效。

### Windows PowerShell

```powershell
$env:EDITOR = "notepad"

# VS Code（需要 --wait）
$env:EDITOR = "code --wait"
```

添加到 PowerShell profile 使其永久生效。

### 常用编辑器

| 编辑器 | 命令 | 需要 `--wait` |
|--------|------|---------------|
| VS Code | `code` | 是 |
| Cursor | `cursor` | 是 |
| Windsurf | `windsurf` | 是 |
| Neovim | `nvim` | 否 |
| Vim | `vim` | 否 |
| Nano | `nano` | 否 |
| Sublime Text | `subl` | 是 |
| Notepad | `notepad` | 否 |

> `--wait` 标志使编辑器进程阻塞直到关闭，这是 `/editor` 命令正常工作的必要条件。

---

## 故障排查

### `Cmd+Option+K` / `Alt+Ctrl+K` 按了没反应

检查以下 3 个源码级前置条件：

1. **当前激活的终端必须是由扩展创建的 `opencode` 终端**（终端名为 `opencode`）。如果你在普通 `zsh`/`bash` 标签页里手动运行了 `opencode`，请先按 `Cmd+Esc` / `Ctrl+Esc` 用扩展打开面板
2. **当前文件必须位于已打开的 Workspace 文件夹内**：未保存的临时标签页或工作区外文件不会生成相对路径引用
3. **快捷键未与其他扩展冲突**：按 `Cmd+K Cmd+S` / `Ctrl+K Ctrl+S` 搜索 `opencode.addFilepathToTerminal` 检查绑定

### 终端提示 `opencode: command not found`

扩展本身不包含 CLI 本体，需先安装 OpenCode CLI 并确保 `opencode` 在 VS Code 集成终端的 `PATH` 中；若命令行安装扩展时提示找不到 `code`，可在 VS Code 命令面板执行 `Shell Command: Install 'code' command in PATH`。

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
|-----|-----|-----|
| `Cmd+Option+K` 无法发送引用 | 当前活动终端不是扩展打开的 `opencode` 终端，或文件不在工作区内 | 用 `Cmd+Esc` 打开扩展终端，且确保已用「打开文件夹」打开项目 |
| 快捷键不生效 | 与其他扩展或系统快捷键冲突 | 在键盘快捷方式里搜索 `OpenCode` 重新绑定 |
| `/editor` 打不开外部编辑器 | `$VISUAL` 和 `$EDITOR` 均未设置 | 设置 `export EDITOR="code --wait"`（或 `VISUAL`） |
| 编辑器打开后立即返回空内容 | 缺少 `--wait` 标志 | 为 GUI 编辑器添加 `--wait` 参数 |

---

## 延伸阅读

- [5.8b ACP 协议](./08b-acp) - Zed、JetBrains、Neovim 等编辑器集成
- [速查/快捷键](../appendix/keybinds) - 完整快捷键列表

---

## 本课小结

你学会了：

1. VS Code 扩展的安装方式（扩展市场 / `code --install-extension sst-dev.opencode`）
2. 常用快捷键（打开面板、新建会话、插入引用）
3. 外部编辑器配置（支持多平台）
4. 常见问题排查

---

## 下一课预告

> 下一课我们将学习 ACP 协议，让你在 Zed、JetBrains、Neovim 等编辑器中使用 OpenCode。

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 更新时间：2026-12-24（基于 OpenCode `v2.6.7`，扩展版本 `2.6.4`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 扩展命令分组（`OpenCode`）、快捷键与发布者（`sst-dev.opencode`） | [`sdks/vscode/package.json`](https://github.com/anomalyco/opencode/blob/v2.6.7/sdks/vscode/package.json#L2-L84) | 2-84 |
| 分屏打开终端、聚焦 `opencode` 终端与 `OPENCODE_CALLER=vscode` | [`sdks/vscode/src/extension.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/sdks/vscode/src/extension.ts#L8-L63) | 8-63 |
| 选中行 v2 格式化（`@path#start-end` 与行首空选区处理） | [`sdks/vscode/src/extension.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/sdks/vscode/src/extension.ts#L65-L102) | 65-102 |
| TUI `/editor` 读取 `$VISUAL` / `$EDITOR` | [`packages/tui/src/editor.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/tui/src/editor.ts#L14-L16) | 14-16 |

**关键代码片段**：

```typescript
// sdks/vscode/src/extension.ts:83-99
const selection = activeEditor.selection
if (!selection.isEmpty) {
  const startLine = selection.start.line + 1
  // 选区停在下一行第 0 列时不计入该行
  const endLine =
    selection.end.character === 0 && selection.end.line > selection.start.line
      ? selection.end.line
      : selection.end.line + 1

  if (startLine === endLine) {
    filepathWithAt += `#${startLine}`             // 单行: @file.ts#10
  } else {
    filepathWithAt += `#${startLine}-${endLine}`  // 多行: @file.ts#10-20
  }
}
```

</details>
