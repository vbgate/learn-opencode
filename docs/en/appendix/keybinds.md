---
title: "Keyboard Shortcuts Reference: TUI, Desktop & IDE | OpenCode"
description: "Complete OpenCode v2.5.1 shortcuts reference for TUI, Desktop app, and IDE extensions, covering cli.json dot-notation keybinds and legacy tui.json migration."
---

# Keyboard Shortcuts Reference

> Print this page and stick it next to your monitor—build muscle memory in three days (aligned with OpenCode `v2.5.1`)

---

## 📝 Course Notes

Key takeaways from this reference:

<img src="/images/appendix/keybinds-notes.mini.webp"
     alt="Keyboard Shortcuts Reference Notes"
     data-zoom-src="/images/appendix/keybinds-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## Leader Key

OpenCode TUI uses a **Leader Key** to avoid conflicts with terminal shortcuts.

- Default Leader Key: `Ctrl+X`
- Default timeout: `2000` ms (configurable via `leader.timeout` in `~/.config/opencode/cli.json`)
- Usage: Press `Ctrl+X`, **release all keys**, then press the second key.

---

## TUI Shortcuts

### Basic Operations

| Shortcut | Action | Description |
| --- | --- | --- |
| `Enter` | Send message | Send the current input |
| `Shift+Enter` / `Ctrl+J` | New line | Insert a newline in the input box (also supports `Ctrl+Enter` and `Alt+Enter`) |
| `Shift+Tab` | Switch Agent | Cycle through primary agents (v2 default; `Tab` is now dedicated to autocomplete) |
| `Tab` | Autocomplete | Accept the autocomplete suggestion in the input box |
| `Escape` | Interrupt | Stop the current AI response |
| `Ctrl+B` | Move to background | Send a blocking shell command, sub-Agent, or script tool to the background |
| `Ctrl+C` | Clear input / Exit | Clear the input box if non-empty; exit OpenCode if empty |
| `Ctrl+D` | Exit / Delete char | Close OpenCode if the input box is empty; delete character at cursor if non-empty |
| `Ctrl+P` | Command palette | Open the command list |
| `Ctrl+O` | Recent sessions & projects | Open the recent sessions and projects switcher |
| `Ctrl+Alt+K` | Shortcut hints panel | Toggle the which-key shortcut cheatsheet panel |

::: tip Note: v2 Default Keybind Change
OpenCode v2 changed the default keybind for switching Agents (`agent.cycle`) from `Tab` to **`Shift+Tab`** to avoid conflicting with input autocomplete. Reverse cycling (`agent.cycle.reverse`) is unbound by default (`none`), and can be configured in `cli.json` if needed.
:::

### Leader Key Operations

| Shortcut | Action | Description |
| --- | --- | --- |
| `Leader` → `n` | New session | Same as `/new` |
| `Leader` → `l` | Session list | Same as `/sessions` |
| `Leader` → `m` | Model list | Same as `/models` |
| `Leader` → `a` | Agent list | Select an Agent |
| `Leader` → `e` | External editor | Edit the current prompt in an external editor |
| `Leader` → `c` | Compact context | Compact the current session context |
| `Leader` → `u` | Undo | Undo the last change |
| `Leader` → `r` | Redo | Redo the last undone change |
| `Leader` → `x` | Export session | Export the current session to an editor |
| `Leader` → `s` | Status view | View current service and runtime status |
| `Leader` → `b` | Sidebar | Toggle the right-hand info sidebar |
| `Leader` → `g` | Timeline | Open the session timeline |
| `Leader` → `y` | Copy message | Copy the selected message |
| `Leader` → `f` | Find in session | Search within the session (also supports `Cmd+F`) |
| `Leader` → `i` | Media / Image preview | Open the session media viewer or image attachment preview |
| `Leader` → `t` | Terminal panel | Toggle the integrated terminal panel (switch themes via command palette or `/themes`) |
| `Leader` → `←` / `→` | Switch pane focus | Move focus between the left session pane and the right pane |
| `Leader` → `↓` / `↑` | Select / Close terminal | Switch terminal tabs or close the terminal panel |
| `Leader` → `w` | Close current tab | Close the current session tab |
| `Leader` → `1` – `0` | Jump to tab | Switch to session tab 1–10 (also supports `Ctrl+1` – `Ctrl+0`) |
| `Leader` → `Enter` | Queue prompt | Add the current prompt to the send queue |
| `Leader` → `p` / `o` | PiP controls | Play/pause Picture-in-Picture video / expand back into the media viewer |
| `Leader` → `q` | Quit / Queue manager | Close OpenCode (in the queued prompts context, manages the queue list) |

### Session Tab Navigation

| Shortcut | Action | Description |
| --- | --- | --- |
| `Ctrl+Tab` / `Alt+↓` | Next tab | Switch to the next open session tab |
| `Ctrl+Shift+Tab` / `Alt+↑` | Previous tab | Switch to the previous open session tab |
| `Alt+Shift+↓` / `Alt+Shift+↑` | Unread tab | Jump to the next / previous unread session tab |
| `Ctrl+1` – `Ctrl+0` | Jump to tab | Switch to session tab 1–10 |
| `Leader` → `w` | Close tab | Close the current session tab |
| `Ctrl+Shift+T` | Reopen tab | Reopen the most recently closed session tab |

### Diff Viewer

Enter `/diff` or open the diff viewer from the command palette. `diff.open` is unbound by default, though you can configure a custom binding. In v2.5.1, keyboard navigation always controls the diff content pane, while the file tree is operated with the mouse.

| Shortcut | Action |
| --- | --- |
| `Esc` / `q` | Close and return to the previous screen |
| `j` / `↓` and `k` / `↑` | Scroll down / up |
| `Page Down` / `Ctrl+F` and `Page Up` / `Ctrl+B` | Page down / up |
| `Ctrl+D` / `Ctrl+U` | Half-page down / up |
| `gg` / `Home` and `Shift+G` / `End` | Jump to top / bottom |
| `]` / `[` | Next / previous hunk |
| `n` / `Alt+↓` and `p` / `Alt+↑` | Next / previous file |
| `b` | Show / hide file tree |
| `s` | Toggle single / all patches |
| `d` | Switch diff source |
| `v` | Toggle split / unified view |
| `f` | Toggle fullscreen / sidebar view |
| `m` | Mark or unmark file as reviewed |
| `?` | Show full help |

### Media Viewer

After pressing `Leader` → `i` to open an image or video in a session, the viewer provides the following built-in shortcuts (not configurable via `cli.json` `keybinds`):

| Shortcut | Action | Description |
| --- | --- | --- |
| `←` / `→` | Previous / next media | Also supports `[` / `]` and `Page Up` / `Page Down` |
| `Shift+←` / `Shift+→` | Seek ±5s or pan horizontally | Seek backward / forward 5 seconds in video; pan left / right on zoomed images |
| `↑` / `↓` | Adjust volume or pan vertically | Increase / decrease video volume (10%); pan up / down on zoomed images (also supports `Shift+↑` / `Shift+↓`) |
| `Space` | Play / Pause | Control video playback |
| `,` / `.` | Frame step | Previous / next frame (auto-pauses playback) |
| `0` – `9` | Percentage seek | Jump to 0%–90% of video progress |
| `m` / `l` | Mute / Loop | Toggle mute and loop playback |
| `p` | Picture-in-Picture (PiP) | Minimize the playing video into a floating PiP window |
| `+` (or `=`) / `-` | Zoom in / out | Scale the current view |
| `f` / `r` | Fit view / Reset zoom | Cycle between fit, fill, and actual pixel size / reset zoom |
| `i` / `c` / `?` | Info / Copy path / Help | View resolution and codec details / copy file path / open keybind help |
| `Esc` / `q` / `Ctrl+C` | Close | Close the info or help overlay first, then press again to exit the viewer |

### Child Session Navigation

| Shortcut | Action | Description |
| --- | --- | --- |
| `↓` | Sub-Agent picker | Open or switch the sub-Agent selector list |
| `→` | Next child session | Switch to the next sub-Agent session |
| `←` | Previous child session | Switch to the previous sub-Agent session |
| `↑` | Parent session | Return to the parent session |

### Message Scrolling

| Shortcut | Action |
| --- | --- |
| `Page Up` / `Ctrl+Alt+B` | Scroll up one page |
| `Page Down` / `Ctrl+Alt+F` | Scroll down one page |
| `Ctrl+Alt+U` | Scroll up half a page |
| `Ctrl+Alt+D` | Scroll down half a page |
| `Ctrl+Alt+Y` / `Ctrl+Alt+E` | Scroll up / down one line |
| `Ctrl+G` / `Home` / `Alt+Home` | Jump to top |
| `Ctrl+Alt+G` / `End` | Jump to bottom |
| `Alt+End` | Jump to the last user message |

### Input Area Operations

| Shortcut | Action |
| --- | --- |
| `Ctrl+A` / `Ctrl+E` | Move cursor to line start / end |
| `←` (`Ctrl+B`) / `→` (`Ctrl+F`) | Move cursor back / forward one character (`Ctrl+B` prioritizes moving a blocking tool to background when one is running) |
| `Alt+B` / `Alt+←` / `Ctrl+←` | Move cursor back one word |
| `Alt+F` / `Alt+→` / `Ctrl+→` | Move cursor forward one word |
| `Ctrl+K` / `Ctrl+U` | Delete to line end / start |
| `Ctrl+W` / `Ctrl+Backspace` / `Alt+Backspace` | Delete previous word |
| `Alt+D` / `Alt+Delete` / `Ctrl+Delete` | Delete next word |
| `Ctrl+D` / `Delete` | Delete current character |
| `Ctrl+Shift+D` | Delete entire line |
| `Ctrl+-` / `Cmd+Z` | Undo input |
| `Ctrl+.` / `Cmd+Shift+Z` | Redo input |
| `Cmd+A` | Select all input |
| `↑` / `↓` | Browse input history |

### Model Switching

| Shortcut | Action | Description |
| --- | --- | --- |
| `F2` | Cycle recent models | Cycle forward through recently used models |
| `Shift+F2` | Reverse cycle | Cycle backward through recently used models |
| `Ctrl+T` | Cycle variants | Cycle through reasoning variants of the current model |
| `Leader` → `m` | Open model list | Inside the dialog: `Ctrl+A` switches provider, `Ctrl+F` toggles favorite, `Ctrl+U` checks usage limits |

### Permission Confirmation

When the TUI displays a permission prompt bar, use the following keys to respond quickly:

| Shortcut | Action |
| --- | --- |
| `←` / `h` and `→` / `l` | Switch between "Allow once / Always allow / Deny" |
| `Enter` | Confirm the currently selected option |
| `Esc` | Exit fullscreen expansion, or deny the permission request |
| `Ctrl+F` | Toggle permission details fullscreen / collapsed view |

---

## OpenCode Desktop Shortcuts Reference

<AdInArticle />

OpenCode Desktop uses platform-standard modifier keys (`Cmd` on macOS, `Ctrl` on Windows / Linux) and lets you visually re-record any shortcut in **Settings › Shortcuts**. For a deep dive into the built-in browser, persistent terminal, and standalone settings window, see [2.7 OpenCode Desktop App in Practice](/en/2-daily/07-desktop-app).

### Global Workbench, Agent & Search

| Category | Action | macOS | Windows / Linux |
| --- | --- | --- | --- |
| **Agent / Model** | Switch Agent (Plan / Build, etc.) | `Cmd+.` (reverse `Cmd+Shift+.`) | `Ctrl+.` (reverse `Ctrl+Shift+.`) |
| **Agent / Model** | Select model / cycle variant | `Cmd+'` / `Cmd+Shift+D` | `Ctrl+'` / `Ctrl+Shift+D` |
| **Agent / Model** | Switch model preset 1–9 | `Alt+1` – `Alt+9` | `Alt+1` – `Alt+9` |
| **Global Panels** | Command palette (Search everything) | `Cmd+K` or `Cmd+Shift+P` | `Ctrl+K` or `Ctrl+Shift+P` |
| **Global Panels** | Open Settings / standalone Settings window | `Cmd+,` / `Cmd+Shift+,` | `Ctrl+,` / `Ctrl+Shift+,` |
| **Global Panels** | Global session title search | `Cmd+Shift+F` | `Ctrl+Shift+F` |
| **Global Panels** | Toggle left sidebar / right panel | `Cmd+Shift+B` / `Cmd+Shift+R` | `Ctrl+Shift+B` / `Ctrl+Shift+R` |
| **Global Panels** | Toggle integrated terminal / new terminal | `` Ctrl+` `` / `Ctrl+Alt+T` | `` Ctrl+` `` / `Ctrl+Alt+T` |
| **Search & Jump** | Quick-open project file / jump to message history | `Cmd+P` / `Cmd+Opt+G` | `Ctrl+P` / `Ctrl+Alt+G` |
| **New Session** | Select Worktree / select base branch | `Cmd+Opt+O` / `Cmd+Opt+B` | `Ctrl+Alt+O` / `Ctrl+Alt+B` |
| **New Session** | Search and switch project | `Cmd+Shift+O` | `Ctrl+Shift+O` |
| **Input & Run** | Focus input / toggle Shell mode / upload attachment | `Ctrl+L` / `Cmd+Shift+X` / `Cmd+U` | `Ctrl+L` / `Ctrl+Shift+X` / `Ctrl+U` |
| **Input & Run** | Stop generation or dismiss dialog / background blocking tool | `Esc` (or `Ctrl+G`) / `Ctrl+B` | `Esc` (or `Ctrl+G`) / `Ctrl+B` |

### Session & Sidebar Tabs

| Action | macOS | Windows / Linux |
| --- | --- | --- |
| New session tab | `Cmd+T` or `Cmd+N` | `Ctrl+T` or `Ctrl+N` |
| Layered close tab (closes right-panel tab first if open) | `Cmd+W` | `Ctrl+W` |
| Close entire session tab directly | `Cmd+Opt+W` | `Ctrl+Alt+W` |
| Reopen most recently closed tab | `Cmd+Shift+T` | `Ctrl+Shift+T` |
| Switch to previous / next tab | `Cmd+Opt+←` / `→` or `Ctrl+Shift+Tab` / `Ctrl+Tab` | `Ctrl+Alt+←` / `→` or `Ctrl+Shift+Tab` / `Ctrl+Tab` |
| Jump to tab 1–9 | `Cmd+1` – `Cmd+9` | `Ctrl+1` – `Ctrl+9` |
| Navigate history back / forward | `Cmd+[` / `Cmd+]` | `Ctrl+[` / `Ctrl+]` |

### Built-in Browser

When the built-in browser panel is open or focused, shortcuts match standard web browsers:

| Action | macOS | Windows / Linux |
| --- | --- | --- |
| Open built-in browser | `Ctrl+Cmd+B` | `Ctrl+Alt+B` |
| New / close browser tab | `Cmd+T` / `Cmd+W` | `Ctrl+T` / `Ctrl+W` |
| Focus address bar | `Cmd+L` | `Ctrl+L` |
| Reload page / hard reload (ignore cache) | `Cmd+R` (or `F5`) / `Cmd+Opt+R` | `Ctrl+R` (or `F5`) / `Ctrl+F5` |
| Find in page / next / previous | `Cmd+F` / `Cmd+G` / `Cmd+Shift+G` | `Ctrl+F` / `Ctrl+G` (`F3`) / `Ctrl+Shift+G` (`Shift+F3`) |
| Pick page element and annotate into chat | `Cmd+Shift+C` | `Ctrl+Shift+C` |

---

## IDE Extension Shortcuts

### VS Code / Cursor

| Shortcut (macOS) | Shortcut (Win/Linux) | Action |
| --- | --- | --- |
| `Cmd+Esc` | `Ctrl+Esc` | Open OpenCode panel |
| `Cmd+Shift+Esc` | `Ctrl+Shift+Esc` | New session |
| `Cmd+Option+K` | `Ctrl+Alt+K` | Insert current file reference |

---

## Customizing TUI Shortcuts

In OpenCode v2.5.1, TUI shortcuts are configured under the `keybinds` field in **`~/.config/opencode/cli.json`** using **dot-notation** key names (such as `agent.cycle` and `session.new`). JSONC comments and trailing commas are supported:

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

### Disabling Shortcuts

Set a binding to `"none"` or `false` to disable it:

```json
{
  "keybinds": {
    "session.compact": false
  }
}
```

### Multiple Key Bindings

Separate multiple keys with commas, or use an array of strings:

```json
{
  "keybinds": {
    "app.exit": "ctrl+c,ctrl+d,<leader>q"
  }
}
```

### Config Location, Overrides & Automatic `tui.json` Migration

- **Default location**: `~/.config/opencode/cli.json` (follows the XDG config directory; also supports injecting JSON overrides via the `OPENCODE_CLI_CONFIG_CONTENT` environment variable).
- **Automatic legacy `tui.json` migration**: If `cli.json` does not exist yet, launching OpenCode CLI/TUI automatically reads the legacy `tui.json` in the same directory (along with `kv.json` in the state directory), migrating legacy underscore key names (e.g., `agent_cycle` → `agent.cycle`, `session_new` → `session.new`, `command_list` → `command.palette.show`) together with theme, cursor, scroll, and diff settings into `cli.json`.
- **In-place legacy key compatibility**: Even if you have already written legacy underscore key names in `cli.json`, OpenCode automatically renames them in place to v2 dot-notation keys on startup (if both old and new keys coexist, the new dot-notation key is preserved and the legacy key is removed).

### Cursor Appearance & Leader Timeout

`cursor` and `leader` are configured alongside `keybinds`:

- `cursor.style` supports `block` (default), `underline`, `line`, and `default`; `cursor.blinking` defaults to `true`. Setting `style` to `default` preserves the terminal's native cursor settings and ignores `blinking`.
- `leader.timeout` defaults to `2000` (in milliseconds), controlling how long OpenCode waits for the second key after pressing the Leader key.

---

## Common Configurable TUI Keybinds (`cli.json`)

All key names and defaults below are verified against OpenCode `v2.5.1` source `packages/tui/src/config/keybind.ts`.

### Basic & Global

| Key Name | Default | Description |
| --- | --- | --- |
| `leader` | `ctrl+x` | Leader key |
| `app.exit` | `ctrl+c,ctrl+d,<leader>q` | Exit application |
| `app.clear` | `ctrl+l` | Clear screen (Mini mode) |
| `command.palette.show` | `ctrl+p` | Open command palette |
| `diff.open` | `none` | Open diff viewer |
| `which-key.toggle` | `ctrl+alt+k` | Toggle which-key shortcut panel |

### Session & Tab Management

| Key Name | Default | Description |
| --- | --- | --- |
| `session.new` | `<leader>n` | New session |
| `session.list` | `<leader>l` | Session list |
| `open.menu` | `ctrl+o` | Open recent sessions and projects menu |
| `session.export` | `<leader>x` | Export session to editor |
| `session.copy` | `none` | Copy session transcript |
| `session.copy.id` | `none` | Copy session ID |
| `session.interrupt` | `escape` | Interrupt current response |
| `session.background` | `ctrl+b` | Move blocking tool to background |
| `session.compact` | `<leader>c` | Compact session context |
| `session.timeline` | `<leader>g` | Open session timeline |
| `session.find` | `<leader>f,super+f` | Find in session |
| `session.media.view` | `<leader>i` | View session media |
| `session.fork` | `none` | Fork session from message |
| `session.rename` | `ctrl+r` | Rename session |
| `session.delete` | `ctrl+d` | Delete session |
| `session.pin.toggle` | `ctrl+f` | Pin or unpin session |
| `session.queued_prompts` | `<leader>q` | Manage queued prompts |
| `session.child.first` | `down` | Open sub-Agent picker |
| `session.child.next` | `right` | Next child session |
| `session.child.previous` | `left` | Previous child session |
| `session.parent` | `up` | Return to parent session |
| `session.tab.next` | `ctrl+tab,alt+down` | Next session tab |
| `session.tab.previous` | `ctrl+shift+tab,alt+up` | Previous session tab |
| `session.tab.next_unread` | `alt+shift+down` | Next unread session tab |
| `session.tab.previous_unread` | `alt+shift+up` | Previous unread session tab |
| `session.tab.close` | `<leader>w` | Close current session tab |
| `session.tab.reopen` | `ctrl+shift+t` | Reopen most recently closed session tab |
| `session.tab.select.1` – `10` | `<leader>1,ctrl+1` – `<leader>0,ctrl+0` | Switch to session tab 1–10 |

> Note: `session.share` and `session.unshare` are deprecated in v2.5.1 (session sharing has been removed; the key names remain only for config compatibility and default to `none`).

### Model, Agent & Extensions

| Key Name | Default | Description |
| --- | --- | --- |
| `model.list` | `<leader>m` | Model list |
| `model.cycle_recent` | `f2` | Cycle recent models |
| `model.cycle_recent_reverse` | `shift+f2` | Reverse cycle recent models |
| `model.cycle_favorite` | `none` | Cycle favorite models |
| `model.cycle_favorite_reverse` | `none` | Reverse cycle favorite models |
| `model.dialog.provider` | `ctrl+a` | Open provider list in model dialog |
| `model.dialog.favorite` | `ctrl+f` | Favorite / unfavorite in model dialog |
| `model.dialog.usage` | `ctrl+u` | View usage limits in model dialog |
| `variant.cycle` | `ctrl+t` | Cycle model variants |
| `variant.list` | `none` | Model variant list |
| `agent.list` | `<leader>a` | Agent list |
| `agent.cycle` | `shift+tab` | Switch to next Agent |
| `agent.cycle.reverse` | `none` | Switch to previous Agent |
| `prompt.skills` | `none` | Open Skill picker |
| `mcp.list` | `none` | List MCP servers |
| `usage.show` | `none` | View usage limits |

### Diff Viewer

| Key Name | Default | Description |
| --- | --- | --- |
| `diff.close` | `escape,q` | Close diff viewer |
| `diff.down` / `diff.up` | `j,down` / `k,up` | Scroll down / up |
| `diff.page.down` / `diff.page.up` | `pagedown,ctrl+f` / `pageup,ctrl+b` | Page down / up |
| `diff.half_page.down` / `diff.half_page.up` | `ctrl+d` / `ctrl+u` | Half-page down / up |
| `diff.first` / `diff.last` | `gg,home` / `shift+g,end` | Jump to top / bottom |
| `diff.next_hunk` / `diff.previous_hunk` | `]` / `[` | Next / previous hunk |
| `diff.next_file` / `diff.previous_file` | `n,alt+down` / `p,alt+up` | Next / previous file |
| `diff.toggle_file_tree` | `b` | Toggle file tree |
| `diff.single_patch` | `s` | Toggle single / all patches |
| `diff.switch_source` | `d` | Switch diff source |
| `diff.toggle_view` | `v` | Toggle split / unified view |
| `diff.toggle_fullscreen` | `f` | Toggle fullscreen / sidebar view |
| `diff.mark_reviewed` | `m` | Mark or unmark as reviewed |
| `diff.help` | `?,shift+?,shift+/` | Show help |

> Note: Legacy file-tree keyboard bindings (`diff.toggle`, `diff.expand`, `diff.expand_all`, `diff.collapse`, `diff.switch_focus`) are deprecated in v2.5.1 and all default to `none`.

### UI, Panes & Picture-in-Picture

| Key Name | Default | Description |
| --- | --- | --- |
| `prompt.editor` | `<leader>e` | Open external editor |
| `theme.switch` | `none` | Theme list |
| `theme.switch_mode` | `none` | Toggle dark / light mode |
| `session.sidebar.toggle` | `<leader>b` | Toggle sidebar |
| `session.toggle.scrollbar` | `none` | Toggle scrollbar |
| `session.toggle.thinking` | `none` | Toggle thinking process display |
| `opencode.status` | `<leader>s` | Status view |
| `pane.focus.left` / `pane.focus.right` | `<leader>left` / `<leader>right` | Focus session pane / right pane |
| `terminal.toggle` | `<leader>t` | Toggle terminal panel |
| `terminal.select` / `terminal.close` | `<leader>down` / `<leader>up` | Select terminal / close terminal panel |
| `media.pip.toggle` | `<leader>p` | Play or pause PiP video |
| `media.pip.expand` | `<leader>o` | Expand PiP into media viewer |
| `media.pip.close` | `none` | Close PiP video |

### Message Operations & Scrolling

| Key Name | Default | Description |
| --- | --- | --- |
| `session.undo` | `<leader>u` | Undo message |
| `session.redo` | `<leader>r` | Redo message |
| `messages.copy` | `<leader>y` | Copy message |
| `session.message.next` / `session.message.previous` | `none` | Next / previous message |
| `session.message.user.next` / `session.message.user.previous` | `none` | Next / previous user message |
| `session.messages_last_user` | `alt+end` | Jump to last user message |
| `session.page.up` | `pageup,ctrl+alt+b,kppageup` | Page up |
| `session.page.down` | `pagedown,ctrl+alt+f,kppagedown` | Page down |
| `session.half.page.up` / `session.half.page.down` | `ctrl+alt+u` / `ctrl+alt+d` | Half-page up / down |
| `session.line.up` / `session.line.down` | `ctrl+alt+y` / `ctrl+alt+e` | Scroll up / down one line |
| `session.first` | `ctrl+g,home,alt+home,kphome` | Jump to top |
| `session.last` | `ctrl+alt+g,end,kpend` | Jump to bottom |

### Input Box Operations

| Key Name | Default | Description |
| --- | --- | --- |
| `input.submit` | `return` | Send message |
| `input.newline` | `shift+return,ctrl+return,alt+return,ctrl+j` | New line |
| `prompt.queue` | `<leader>return` | Add input to queue |
| `prompt.images.view` | `<leader>i` | View image attachments |
| `prompt.clear` | `ctrl+c` | Clear input |
| `prompt.paste` | `ctrl+v` (`preventDefault: false`) | Paste clipboard content |
| `input.move.left` / `input.move.right` | `left,ctrl+b` / `right,ctrl+f` | Move cursor left / right |
| `input.move.up` / `input.move.down` | `up` / `down` | Move cursor up / down |
| `input.select.left` / `input.select.right` | `shift+left` / `shift+right` | Select left / right |
| `input.select.up` / `input.select.down` | `shift+up` / `shift+down` | Select up / down |
| `input.line.home` / `input.line.end` | `ctrl+a` / `ctrl+e` | Line start / end |
| `input.select.line.home` / `input.select.line.end` | `ctrl+shift+a` / `ctrl+shift+e` | Select to line start / end |
| `input.visual.line.home` / `input.visual.line.end` | `alt+a` / `alt+e` | Visual line start / end |
| `input.select.visual.line.home` / `input.select.visual.line.end` | `alt+shift+a` / `alt+shift+e` | Select to visual line start / end |
| `input.buffer.home` / `input.buffer.end` | `none` | Buffer start / end |
| `input.select.buffer.home` / `input.select.buffer.end` | `shift+home` / `shift+end` | Select to buffer start / end |
| `input.delete.line` | `ctrl+shift+d` | Delete entire line |
| `input.delete.to.line.end` / `input.delete.to.line.start` | `ctrl+k` / `ctrl+u` | Delete to line end / start |
| `input.backspace` | `backspace,shift+backspace` | Backspace |
| `input.delete` | `ctrl+d,delete,shift+delete` | Delete character |
| `input.undo` / `input.redo` | `ctrl+-,super+z` / `ctrl+.,super+shift+z` | Undo / redo input |
| `input.word.forward` / `input.word.backward` | `alt+f,alt+right,ctrl+right` / `alt+b,alt+left,ctrl+left` | Next / previous word |
| `input.select.word.forward` / `input.select.word.backward` | `alt+shift+f,alt+shift+right` / `alt+shift+b,alt+shift+left` | Select next / previous word |
| `input.delete.word.forward` | `alt+d,alt+delete,ctrl+delete` | Delete next word |
| `input.delete.word.backward` | `ctrl+w,ctrl+backspace,alt+backspace` | Delete previous word |
| `input.select.all` | `super+a` | Select all input |

### History, Permissions & Terminal

| Key Name | Default | Description |
| --- | --- | --- |
| `prompt.history.previous` | `up` | Previous history entry |
| `prompt.history.next` | `down` | Next history entry |
| `permission.prompt.fullscreen` | `ctrl+f` | Toggle permission prompt fullscreen |
| `terminal.suspend` | `ctrl+z` | Suspend terminal (automatically disabled if unsupported by the terminal, merging `ctrl+z` into `input.undo`) |
| `terminal.title.toggle` | `none` | Toggle terminal title |

---

## Shift+Enter Configuration

Some terminals do not send the extended `Shift+Enter` key sequence by default.

### Windows Terminal Configuration

Edit `settings.json`:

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

## Quick Mnemonic

```
Shift+Tab switches Agents, Ctrl+C clears
Ctrl+B sends to background, Esc stops right here
Leader plus a letter, every action at hand
n for new, l for list, m for models on demand
u for undo, r for redo, never lose your way
Arrow keys left and right, child sessions come to play
```

---

## Related Resources

- [2.7 OpenCode Desktop App in Practice](/en/2-daily/07-desktop-app) - In-depth guide to the built-in browser, persistent terminal, standalone settings window, and desktop shortcuts
- [Configuration Reference](/en/appendix/config-ref) - Complete configuration reference
- [5.6b Keybinds](/en/5-advanced/06b-keybinds) - Keybind customization tutorial
- [5.6a Themes](/en/5-advanced/06a-themes) - Theme customization tutorial

---

## Appendix: Source Code References

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| TUI default keybinds & dot-notation schema | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L41-L313) | 41-313 |
| Legacy underscore-to-dot keybind mapping `CommandMap` | [`packages/tui/src/config/v1/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/v1/keybind.ts#L251-L414) | 251-414 |
| `cli.json` path loading, env override & migration entry | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L26-L81) | 26-81 |
| `cli.json` JSON Schema URL definition | [`packages/cli/src/config/schema.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/schema.ts#L4-L10) | 4-10 |
| `tui.json` / `kv.json` auto-migration & in-place key renaming | [`packages/cli/src/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/migrate.ts#L37-L117) | 37-117 |
| `cursor`, `leader.timeout` config & `terminal.suspend` fallback | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L61-L89) / [`#L295-L347`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L295-L347) | 61-89, 295-347 |
| TUI Diff viewer keybind registration | [`packages/tui/src/feature-plugins/system/diff-viewer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/system/diff-viewer.tsx#L590-L774) | 590-774 |
| TUI Media viewer shortcut definitions & bindings | [`packages/tui/src/component/media/viewer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/media/viewer.tsx#L32-L66) / [`#L247-L301`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/media/viewer.tsx#L247-L301) | 32-66, 247-301 |
| TUI permission prompt shortcuts | [`packages/tui/src/routes/session/permission.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/permission.tsx#L454-L496) | 454-496 |
| Desktop command palette default keybind | [`packages/app/src/shell/commands/command.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/shell/commands/command.tsx#L18-L24) | 18-24 |
| Desktop Agent (`mod+.`), model & variant shortcuts | [`packages/app/src/composer/commands.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/composer/commands.tsx#L137-L243) | 137-243 |
| Desktop composer attachment, Shell mode & stop shortcuts | [`packages/app/src/composer/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/composer/model.ts#L716-L760) | 716-760 |
| Desktop in-page Settings (`mod+comma`) & standalone window (`mod+shift+comma`) | [`packages/app/src/settings/command.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/command.tsx#L6-L58) | 6-58 |
| Desktop global search (`mod+shift+f`), tab new/close/reopen & history nav | [`packages/app/src/shell/titlebar/titlebar.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/shell/titlebar/titlebar.tsx#L69-L77) / [`#L540-L604`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/shell/titlebar/titlebar.tsx#L540-L604) | 69-77, 540-604 |
| Desktop tab cycling & direct number jump | [`packages/app/src/shell/titlebar/tab-strip.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/shell/titlebar/tab-strip.tsx#L389-L448) | 389-448 |
| Desktop session file, sidebar, background tool & message jump shortcuts | [`packages/app/src/session/commands/use-session-commands.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/commands/use-session-commands.tsx#L577-L801) | 577-801 |
| Desktop new session Worktree (`mod+alt+o`) & base branch (`mod+alt+b`) | [`packages/app/src/new-session/view.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/view.tsx#L209-L218) / [`packages/app/src/new-session/workspace/selector.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/workspace/selector.tsx#L84-L92) | 209-218, 84-92 |
| Desktop built-in browser shortcut registration | [`packages/gui-plugins/src/browser/renderer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/renderer.tsx#L49-L64) / [`#L247-L428`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/renderer.tsx#L247-L428) | 49-64, 247-428 |
| Desktop integrated terminal shortcut registration | [`packages/gui-plugins/src/terminal/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/terminal/index.ts#L6) / [`packages/gui-plugins/src/terminal/renderer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/terminal/renderer.tsx#L123-L145) | 6, 123-145 |
| VS Code / Cursor extension shortcuts | [`sdks/vscode/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/sdks/vscode/package.json#L56-L81) | 56-81 |

**Key Constants & Interfaces**:
- `LeaderDefault = "ctrl+x"`: Default TUI Leader key
- `SchemaURL = "https://opencode.ai/v2/cli.json"`: v2 CLI config file Schema URL
- `TuiKeybind.CommandMap`: Automatic migration map from legacy underscore keys to v2 dot-notation keys
- `DEFAULT_PALETTE_KEYBIND = "mod+k,mod+shift+p"`: Default Desktop command palette shortcut

</details>
