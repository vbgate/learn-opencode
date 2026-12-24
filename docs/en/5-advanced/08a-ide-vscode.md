---
title: "OpenCode VS Code Extension: Setup, Shortcuts & Workflow"
subtitle: "VS Code, Cursor, and other editor integrations"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.8a"
duration: "10 minutes"
practice: "10 minutes"
level: "Advanced"
description: "Install and configure the official OpenCode VS Code extension (sst-dev.opencode, also for Cursor & Windsurf): split-terminal shortcuts, v2 @file#37-42 line mentions, $VISUAL/$EDITOR setup, and troubleshooting."
tags:
  - IDE
  - VS Code
  - Cursor
prerequisite:
  - "2.1 Interface and Basic Operations"
---

# 5.8a VS Code Extension

> Use OpenCode in VS Code, Cursor, and other editors.

## 📝 Course Notes

Key points from this lesson:

<img src="/images/5-advanced/08a-ide-vscode-notes.mini.webp" alt="VS Code Extension Course Notes" data-zoom-src="/images/5-advanced/08a-ide-vscode-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Install the VS Code extension
- Use keyboard shortcuts for quick access
- Send selected code to OpenCode
- Configure external editors

---

## Supported Editors

- VS Code
- Cursor
- Windsurf
- VSCodium

> If you use Zed, JetBrains, Neovim, or other editors, see [5.8b ACP Protocol](./08b-acp).

---

## Installation

The extension requires the `opencode` CLI to be installed in your `PATH` and VS Code `^1.94.0`.

### Extensions Marketplace (Recommended)

1. Open the Extensions Marketplace (`Cmd+Shift+X` / `Ctrl+Shift+X`)
2. Search for **`opencode`** (extension ID: **`sst-dev.opencode`**)
3. Click **Install**

### Install from CLI

```bash
# VS Code
code --install-extension sst-dev.opencode

# Cursor
cursor --install-extension sst-dev.opencode
```

---

## Keyboard Shortcuts & Command Palette

| Action | Command Palette (`OpenCode` Category) | macOS | Windows/Linux |
|--------|---------------------------------------|-------|---------------|
| Open / Focus Panel | `OpenCode: Open Terminal` | `Cmd+Esc` | `Ctrl+Esc` |
| New Session Terminal | `OpenCode: New OpenCode Terminal` | `Cmd+Shift+Esc` | `Ctrl+Shift+Esc` |
| Insert File Reference | `OpenCode: Add Filepath to Terminal` | `Cmd+Option+K` | `Alt+Ctrl+K` |

### Feature Descriptions

- **Open Panel** (`opencode.openTerminal`): Focuses an existing `opencode` terminal if one is open, or opens a split terminal (`ViewColumn.Beside`) running `opencode` with `OPENCODE_CALLER=vscode`
- **New Session** (`opencode.openNewTerminal`): Opens a fresh split `opencode` terminal even when one already exists (also available as an editor title-bar button)
- **Insert File Reference** (`opencode.addFilepathToTerminal`): Sends the workspace-relative path and selected lines to the active `opencode` terminal using v2 mention syntax (without auto-submitting), e.g., `@File#37-42`

---

## Usage Workflow

1. Press `Cmd+Esc` / `Ctrl+Esc` to open the split OpenCode terminal
2. Select code in the editor
3. Press `Cmd+Option+K` / `Alt+Ctrl+K` to insert a v2 line-range mention
4. Type your prompt and press Enter

### Line-Range Selection Format (v2 Syntax)

The extension reads your current selection inside the open workspace and emits v2 `@path#start-end` syntax (dropping the legacy v1 `#L` prefix, and excluding an empty trailing line when a selection ends at column 0):

| Selection | Emitted Reference | Meaning |
|-----------|-------------------|---------|
| Line 10 | `@file.ts#10` | Single line |
| Lines 10–20 | `@file.ts#10-20` | Multi-line range |
| No selection | `@file.ts` | Entire file |

---

<AdInArticle />

## External Editor Configuration

When you run `/editor` (or press `<leader>e`) in the TUI to compose a long prompt, OpenCode checks **`$VISUAL`** first and falls back to **`$EDITOR`** (`/export` in v2 opens the built-in export modal to save Markdown or copy directly).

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

Add to your shell configuration (`~/.bashrc` or `~/.zshrc`) to make it permanent.

### Windows CMD

```cmd
set EDITOR=notepad

rem VS Code (requires --wait)
set EDITOR=code --wait
```

Use **System Properties** > **Environment Variables** to make it permanent.

### Windows PowerShell

```powershell
$env:EDITOR = "notepad"

# VS Code (requires --wait)
$env:EDITOR = "code --wait"
```

Add to your PowerShell profile to make it permanent.

### Common Editors

| Editor | Command | Needs `--wait` |
|--------|---------|----------------|
| VS Code | `code` | Yes |
| Cursor | `cursor` | Yes |
| Windsurf | `windsurf` | Yes |
| Neovim | `nvim` | No |
| Vim | `vim` | No |
| Nano | `nano` | No |
| Sublime Text | `subl` | Yes |
| Notepad | `notepad` | No |

> The `--wait` flag makes the editor process block until closed, which is required for the `/editor` command to work properly.

---

## Troubleshooting

### `Cmd+Option+K` / `Alt+Ctrl+K` Does Nothing

Verify these three conditions from the extension source:

1. **The active terminal must be named `opencode`** (created by `Cmd+Esc` / `Ctrl+Esc`, not a regular `bash`/`zsh` terminal where you manually ran `opencode`)
2. **The active file must belong to an open Workspace folder**: unsaved untitled tabs or files outside a workspace folder are ignored
3. **No keybinding conflict**: open Keyboard Shortcuts (`Cmd+K Cmd+S` / `Ctrl+K Ctrl+S`) and search `opencode.addFilepathToTerminal`

### Terminal Says `opencode: command not found`

The VS Code extension launches your local `opencode` binary—make sure the OpenCode CLI is installed and available on the `PATH` used by VS Code's integrated terminal. If `code` itself is missing from `PATH`, run `Shell Command: Install 'code' command in PATH` from the VS Code Command Palette.

---

## Common Issues

| Symptom | Cause | Solution |
|---------|-------|----------|
| `Cmd+Option+K` won't insert reference | Active terminal wasn't opened by the extension, or file isn't in a workspace | Launch via `Cmd+Esc` / `Ctrl+Esc` inside an open project folder |
| Shortcuts not working | Conflict with another extension or OS shortcut | Search `OpenCode` in VS Code Keyboard Shortcuts and rebind |
| `/editor` won't open | Neither `$VISUAL` nor `$EDITOR` is set | Set `export EDITOR="code --wait"` (or `VISUAL`) |
| Editor returns immediately | Missing `--wait` flag | Pass `--wait` for GUI editors |

---

## Further Reading

- [5.8b ACP Protocol](./08b-acp) - Zed, JetBrains, Neovim, and other editor integrations
- [Cheatsheet / Keyboard Shortcuts](../appendix/keybinds) - Complete keyboard shortcut list

---

## Lesson Summary

You learned:

1. VS Code extension installation methods (Extensions Marketplace / `code --install-extension sst-dev.opencode`)
2. Common keyboard shortcuts (open panel, new session, insert reference)
3. External editor configuration (multi-platform support)
4. Common troubleshooting

---

## Next Lesson Preview

> In the next lesson, we'll learn about the ACP Protocol, enabling you to use OpenCode in Zed, JetBrains, Neovim, and other editors.

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Verified against OpenCode `v2.6.7` (VS Code extension `2.6.4`)

| Feature | File Path | Lines |
| --- | --- | --- |
| Extension commands (`OpenCode` category), keybindings & ID (`sst-dev.opencode`) | [`sdks/vscode/package.json`](https://github.com/anomalyco/opencode/blob/v2.6.7/sdks/vscode/package.json#L2-L84) | 2-84 |
| Split terminal launch, terminal focus & `OPENCODE_CALLER=vscode` | [`sdks/vscode/src/extension.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/sdks/vscode/src/extension.ts#L8-L63) | 8-63 |
| v2 selection formatting (`@path#start-end` & column-0 end handling) | [`sdks/vscode/src/extension.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/sdks/vscode/src/extension.ts#L65-L102) | 65-102 |
| TUI `/editor` reading `$VISUAL` / `$EDITOR` | [`packages/tui/src/editor.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/tui/src/editor.ts#L14-L16) | 14-16 |

</details>
