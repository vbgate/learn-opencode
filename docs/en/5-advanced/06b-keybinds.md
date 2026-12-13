---
title: "5.6b Keybindings: Custom TUI Shortcuts | OpenCode Tutorial"
subtitle: "Build Fast Muscle Memory with Dot-Notation Keybinds in cli.json"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.6b"
duration: "15 minutes"
practice: "15 minutes"
level: "Advanced"
description: "Master OpenCode v2.5.1 keybindings: customize 253 dot-notation TUI shortcuts in cli.json, migrate from tui.json, use Shift+Tab, Leader+T, and Media Viewer."
tags:
  - "Keybindings"
  - "Productivity"
  - "TUI"
  - "Desktop"
prerequisite:
  - "5.1 Configuration Guide"
---

# 5.6b Keybindings

> All 253 configurable TUI keybindings now use dot-notation naming—paired with the live `which-key` hint panel and Desktop's visual shortcut recorder so you can build smooth, conflict-free muscle memory (aligned with OpenCode `v2.5.1`).

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/06b-keybinds-notes.mini.webp" alt="Keybindings Study Notes" data-zoom-src="/images/5-advanced/06b-keybinds-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Master the two-step Leader key workflow, timeout control, and the `Ctrl+Alt+K` live shortcut hint panel (`which-key`)
- Remap, multi-bind, or disable any TUI shortcut in `~/.config/opencode/cli.json` using v2 dot-notation key names, and understand how legacy `tui.json` underscore names migrate automatically
- Get fluent with v2.5.1's biggest high-frequency shortcuts: `Shift+Tab` to switch Agents, `<leader>t` to toggle the persistent terminal panel, Media Viewer controls, and Diff Viewer navigation
- Build conflict-free layouts that stay clear of terminal, tmux, and text-input collisions, and connect seamlessly with OpenCode Desktop's visual shortcut settings and the [Keyboard Shortcuts Reference](/en/appendix/keybinds)

---

## Leader Key and the `which-key` Hint Panel

The OpenCode TUI uses a **Leader key** mechanism to avoid colliding with your terminal's built-in shortcuts.

::: info 🤔 What Is a Leader Key?
Like Vim's `<Leader>`, the Leader key doesn't run a command by itself—it acts as a **prefix key**. After you press it, OpenCode waits within a timeout window for your second key, combining the two into a single command.
:::

- **Default Leader key**: <kbd>Ctrl</kbd>+<kbd>X</kbd>
- **Default timeout**: `2000` ms (configurable via `leader.timeout` in `cli.json`)

**How to use it (three-step rhythm)**:

```text
┌───────────────────────────────────────────────────────────────────┐
│  Step 1              Step 2                Step 3                 │
│  Press Ctrl+X   →    Release all keys  →   Press second key (n)   │
│                                                                   │
│  ⚠️ Crucial: Release in Step 2! Do NOT hold all keys together!    │
└───────────────────────────────────────────────────────────────────┘
```

| Goal | Correct Sequence | Common Mistake |
| --- | --- | --- |
| New session | Press `Ctrl+X` → release → press `n` | Holding `Ctrl+X+N` simultaneously |
| Toggle terminal panel | Press `Ctrl+X` → release → press `t` | Waiting more than 2 seconds after `Ctrl+X` before pressing `t` |
| Cancel an accidental Leader press | Press `Esc` to clear the pending sequence, or `Backspace` to step back | Typing random letters (v2 protects you: invalid follow-up keys are intercepted and won't leak into the input box) |

**Forgot a shortcut? Open the `which-key` cheatsheet panel**:

Press <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>K</kbd> (`which-key.toggle`) anytime to show or hide the built-in **which-key shortcut panel** and browse bindings by category. Companion keys inside the panel include <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>K</kbd> to switch layout, <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> to toggle pending preview, <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>←</kbd> / <kbd>→</kbd> to switch groups, and <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>↑</kbd> / <kbd>↓</kbd> to scroll.

---

## Keybinding Configuration (`cli.json`) and v1 Migration

In OpenCode `v2.5.1`, all TUI keybindings live under the `keybinds` object in **`~/.config/opencode/cli.json`**, using **dot-separated** key names (such as `session.fork`, `terminal.toggle`, and `agent.cycle`), with full JSONC comment and trailing-comma support:

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  // Leader key timeout (milliseconds, default 2000)
  "leader": {
    "timeout": 2000
  },
  "keybinds": {
    // Change the Leader key
    "leader": "ctrl+x",

    // Customize individual commands
    "session.new": "<leader>n",
    "session.fork": "<leader>k",
    "terminal.toggle": "<leader>t",

    // Multiple bindings (comma-separated string or string array)
    "app.exit": "ctrl+c,ctrl+d,<leader>q",
    "input.newline": ["shift+return", "ctrl+return", "alt+return", "ctrl+j"],

    // Disable an unwanted shortcut ("none" or false)
    "session.compact": false
  }
}
```

### Config File Location and Hot Reload

- **Default location**: `~/.config/opencode/cli.json` (follows `$XDG_CONFIG_HOME/opencode/cli.json`; setting `OPENCODE_CONFIG_DIR` redirects it to `$OPENCODE_CONFIG_DIR/cli.json`).
- **Temporary overrides**: Pass a JSON string via the `OPENCODE_CLI_CONFIG_CONTENT` environment variable to merge runtime overrides on top of `cli.json` (handy for scripts or quick testing).
- **Instant hot reload**: The TUI automatically watches `cli.json` (including the real target directory behind a symlink), so changes apply live on save without restarting your session.
- **Difference from v1**: v2 no longer reads shortcuts from project-root or ancestor `.opencode/tui.json` files or `OPENCODE_TUI_CONFIG`—everything is consolidated into user-level `cli.json`.

### Binding Value Syntax

| Syntax Style | Example | Description |
| --- | --- | --- |
| Single key / combo | `"shift+tab"`, `"<leader>t"` | Supports modifiers `ctrl`, `shift`, `alt`, `meta`, `super`, `hyper`; aliases `enter`/`esc`/`pgup`/`pgdown` automatically expand to `return`/`escape`/`pageup`/`pagedown` |
| Comma-separated multi-binding | `"ctrl+c,ctrl+d,<leader>q"` | Comma-separated triggers; any one of them activates the command |
| Array multi-binding | `["<leader>T", "alt+t"]` | Equivalent to comma-separated syntax; `"none"` entries inside arrays are automatically ignored |
| Disable a shortcut | `"none"` or `false` | Completely unbinds the command |
| Advanced object syntax | `{ "key": "ctrl+v", "preventDefault": false }` | Fine-grained control over `event` (`press`/`release`), `preventDefault`, and `fallthrough` (used by default on `prompt.paste` so native terminal paste keeps working) |

### Legacy v1 Underscore Key Compatibility and Automatic Migration

If you're upgrading from OpenCode v1, your existing `tui.json` won't go to waste:

1. **Automatic first-launch migration**: When `cli.json` does not exist yet, starting the OpenCode CLI/TUI automatically reads legacy `tui.json` in the same directory along with `~/.local/state/opencode/kv.json`, mapping legacy underscore keys via `TuiKeybind.CommandMap`—alongside `leader_timeout` (→ `leader.timeout`), `cursor`, theme, scroll, and diff settings—into a newly generated `cli.json`.
2. **In-place renaming of legacy keys**: Even if you've already written legacy underscore names directly into `cli.json` (such as `"session_new": "<leader>n"`), OpenCode automatically **renames them in place** on startup to v2 dot-notation keys (`"session.new"`). If both old and new keys exist for the same command, the dot-notation key is kept and the legacy key is removed.
3. **Unknown key names fail fast**: A typo that matches neither v2 `Definitions` nor the legacy mapping table raises a validation error (`Unrecognized keybind`). Always check the dot-notation names in this guide or the [Keyboard Shortcuts Reference](/en/appendix/keybinds).

**Most common v1 → v2 key name changes**:

| Legacy v1 Underscore Key | v2.5.1 Dot-Notation Key | Default Change Note |
| --- | --- | --- |
| `agent_cycle` | `agent.cycle` | Default changed from `tab` to **`shift+tab`** |
| `theme_list` | `theme.switch` | Default changed from `<leader>t` to **`none`** (`<leader>t` is now `terminal.toggle`) |
| `command_list` | `command.palette.show` | Still `ctrl+p` |
| `editor_open` | `prompt.editor` | Still `<leader>e` |
| `sidebar_toggle` | `session.sidebar.toggle` | Still `<leader>b` |
| `status_view` | `opencode.status` | Still `<leader>s` |
| `session_new` / `session_list` / `session_fork` | `session.new` / `session.list` / `session.fork` | Defaults unchanged (`<leader>n` / `<leader>l` / `none`) |
| `messages_undo` / `messages_redo` | `session.undo` / `session.redo` | Defaults unchanged (`<leader>u` / `<leader>r`) |
| `messages_page_up` / `messages_first` | `session.page.up` / `session.first` | Added numpad key support (`kppageup` / `kphome`, etc.) |
| `input_clear` / `input_paste` | `prompt.clear` / `prompt.paste` | Defaults unchanged (`ctrl+c` / `ctrl+v`) |
| `history_previous` / `history_next` | `prompt.history.previous` / `prompt.history.next` | Defaults unchanged (`up` / `down`) |
| `terminal_suspend` | `terminal.suspend` | Still `ctrl+z` (auto-disabled if the terminal doesn't support suspend, merging `ctrl+z` into `input.undo`) |

---

## 3 High-Frequency Shortcut Changes to Master in v2.5.1

### 1. `Shift+Tab` to Switch Modes / Agents (`agent.cycle`)

OpenCode v2 changed the default shortcut for cycling primary Agents (for example, switching between **Build** and **Plan**) from `Tab` to **`Shift+Tab`**, dedicating **`Tab`** exclusively to input autocomplete (`prompt.autocomplete.complete`). Checking historical release tags confirms the change landed in v2: in the final v1 release `v1.19.6`, `agent_cycle` still defaulted to `tab`, whereas by `v2.0.0` it was already `shift+tab`.

Now you can press `Tab` freely to complete `@filename` mentions or `/slash` commands without ever switching Agents by mistake. If you also want reverse cycling, `agent.cycle.reverse` defaults to `"none"` and can be bound in `cli.json`.

### 2. `<leader>t` to Toggle the Persistent Terminal Panel (`terminal.toggle`)

Inside a session, press <kbd>Ctrl</kbd>+<kbd>X</kbd> → release → <kbd>T</kbd> to open or collapse the right-hand persistent terminal panel (if the current session doesn't have a terminal yet, OpenCode creates one automatically and syncs it live with OpenCode Desktop). Pair it with these keys to stay completely on the keyboard:

| Key Name | Default | Action |
| --- | --- | --- |
| `terminal.toggle` | `<leader>t` | Show or hide the right-hand terminal panel |
| `terminal.select` | `<leader>down` | Open the terminal picker to switch between multiple terminals |
| `terminal.close` | `<leader>up` | Close the active terminal panel |
| `pane.focus.left` / `pane.focus.right` | `<leader>left` / `<leader>right` | Move focus between the left session pane and the right pane (terminal / sidebar / diff) |

You can also run `/terminal` in the input box to open a new persistent terminal tab directly.

### 3. Media Viewer and Picture-in-Picture Shortcuts

When a session includes image attachments, AI-generated graphics, or local videos, press **`<leader>i`** (`session.media.view` / `prompt.images.view`) to open the fullscreen Media Viewer.

The internal viewer controls below are built-in bindings (**not** part of `cli.json`'s configurable `keybinds`):

| Shortcut | Action | Notes |
| --- | --- | --- |
| `←` / `→` | Previous / next media item | Also supports `[` / `]` and `Page Up` / `Page Down` |
| `Shift+←` / `Shift+→` | Seek −5s / +5s, or pan left / right | Seeks ±5 seconds during video playback; pans horizontally when zoomed in on an image |
| `↑` / `↓` | Adjust volume or pan up / down | Changes video volume by 10%; pans vertically when zoomed in on an image (also supports `Shift+↑` / `Shift+↓`) |
| `Space` | Play / pause | Toggles video playback |
| `,` / `.` | Frame step | Steps backward / forward one frame (auto-pauses) |
| `0` – `9` | Percentage seek | Jumps to 0%–90% of video duration |
| `m` / `l` | Mute / loop | Toggles mute and loop playback |
| `p` | Picture-in-Picture (PiP) | Shrinks a playing video into a floating PiP overlay |
| `+` (or `=`) / `-` | Zoom in / zoom out | Adjusts zoom level |
| `f` / `r` | Cycle fit mode / reset zoom | Cycles fit, fill, and actual-pixel sizing / resets zoom |
| `i` / `c` / `?` | Info / copy path / help | Shows resolution and codec info / copies file path / opens shortcut help |
| `Esc` / `q` / `Ctrl+C` | Close | Dismisses info or help overlay first; press again to exit the viewer |

Once a video is docked in Picture-in-Picture (PiP) mode over your chat session, these 3 controls *are* customizable in `cli.json`:

- `media.pip.toggle`: Default `<leader>p` (play or pause the PiP video)
- `media.pip.expand`: Default `<leader>o` (expand PiP back into the fullscreen Media Viewer)
- `media.pip.close`: Default `none` (close the PiP video)

---

## Common Configurable Keybindings Reference (`cli.json`)

Every key name and default below has been verified against OpenCode `v2.5.1` source (`packages/tui/src/config/keybind.ts`). For a printable master sheet that also covers Desktop and IDE shortcuts, see the [Keyboard Shortcuts Reference](/en/appendix/keybinds).

### Application & Global Controls

| Key Name | Default | Description |
| --- | --- | --- |
| `leader` | `ctrl+x` | Leader prefix key |
| `app.exit` | `ctrl+c,ctrl+d,<leader>q` | Exit application |
| `app.clear` | `ctrl+l` | Clear screen (Mini mode) |
| `command.palette.show` | `ctrl+p` | Open command palette |
| `opencode.settings` | `none` | Open built-in settings modal (or use `/settings`) |
| `diff.open` | `none` | Open Diff Viewer (normally opened via `/diff` or the command palette) |
| `which-key.toggle` | `ctrl+alt+k` | Toggle the which-key shortcut hint panel |
| `terminal.suspend` | `ctrl+z` | Suspend terminal (auto-disabled when unsupported, merging `ctrl+z` into `input.undo`) |
| `terminal.title.toggle` | `none` | Toggle terminal window title updates |

### Interface, Panels & Picture-in-Picture

| Key Name | Default | Description |
| --- | --- | --- |
| `prompt.editor` | `<leader>e` | Open external editor (`/editor`) |
| `theme.switch` | `none` | Open theme picker (defaults to `/themes`) |
| `theme.switch_mode` | `none` | Toggle dark / light mode |
| `theme.mode.lock` | `none` | Lock or unlock color mode |
| `session.sidebar.toggle` | `<leader>b` | Toggle right-hand info sidebar |
| `session.toggle.scrollbar` | `none` | Toggle session scrollbar |
| `session.toggle.thinking` | `none` | Toggle model thinking display |
| `opencode.status` | `<leader>s` | Status view (`/status`) |
| `pane.focus.left` / `pane.focus.right` | `<leader>left` / `<leader>right` | Focus session pane / right-hand pane |
| `terminal.toggle` | `<leader>t` | Toggle persistent terminal panel |
| `terminal.select` / `terminal.close` | `<leader>down` / `<leader>up` | Select terminal / close terminal panel |
| `media.pip.toggle` / `media.pip.expand` / `media.pip.close` | `<leader>p` / `<leader>o` / `none` | PiP play/pause / expand / close |

### Session & Tab Management

<AdInArticle />

| Key Name | Default | Description |
| --- | --- | --- |
| `session.new` | `<leader>n` | New session (`/new`) |
| `session.list` | `<leader>l` | Session list (`/sessions`) |
| `open.menu` | `ctrl+o` | Open recent sessions and projects switcher |
| `session.export` | `<leader>x` | Export session to editor |
| `session.copy` / `session.copy.id` | `none` / `none` | Copy session transcript / copy session ID |
| `session.timeline` | `<leader>g` | Open session timeline |
| `session.find` | `<leader>f,super+f` | Find within session |
| `session.media.view` | `<leader>i` | Open session Media Viewer |
| `session.interrupt` | `escape` | Interrupt current AI response |
| `session.background` | `ctrl+b` | Move a blocking Shell / sub-Agent / script tool to the background |
| `session.compact` | `<leader>c` | Compact session context |
| `session.fork` | `none` | Fork session from a specific message (`/fork`) |
| `session.rename` | `ctrl+r` | Rename session |
| `session.delete` | `ctrl+d` | Delete session (inside session list) |
| `session.pin.toggle` | `ctrl+f` | Pin or unpin session |
| `session.queued_prompts` | `<leader>q` | Manage queued prompts |
| `session.child.first` | `down` | Open or switch to sub-Agent picker |
| `session.child.next` / `session.child.previous` | `right` / `left` | Next / previous child session |
| `session.parent` | `up` | Return to parent session |
| `session.tab.next` / `session.tab.previous` | `ctrl+tab,alt+down` / `ctrl+shift+tab,alt+up` | Next / previous session tab |
| `session.tab.next_unread` / `session.tab.previous_unread` | `alt+shift+down` / `alt+shift+up` | Next / previous unread session tab |
| `session.tab.close` / `session.tab.reopen` | `<leader>w` / `ctrl+shift+t` | Close active tab / reopen most recently closed tab |
| `session.tab.select.1` – `10` | `<leader>1,ctrl+1` – `<leader>0,ctrl+0` | Jump directly to session tab 1–10 |

> Note: `session.share` and `session.unshare` are deprecated in `v2.5.1` (session sharing has been removed; the key names remain only for config compatibility and default to `none`).

### Message Operations & Scrolling

| Key Name | Default | Description |
| --- | --- | --- |
| `session.undo` | `<leader>u` | Undo the previous user message and associated subsequent changes (`/undo`) |
| `session.redo` | `<leader>r` | Redo undone messages and file changes (`/redo`) |
| `messages.copy` | `<leader>y` | Copy selected message |
| `session.page.up` / `session.page.down` | `pageup,ctrl+alt+b,kppageup` / `pagedown,ctrl+alt+f,kppagedown` | Scroll up / down one full page |
| `session.half.page.up` / `session.half.page.down` | `ctrl+alt+u` / `ctrl+alt+d` | Scroll up / down half a page |
| `session.line.up` / `session.line.down` | `ctrl+alt+y` / `ctrl+alt+e` | Scroll up / down one line |
| `session.first` / `session.last` | `ctrl+g,home,alt+home,kphome` / `ctrl+alt+g,end,kpend` | Jump to first / last message |
| `session.messages_last_user` | `alt+end` | Jump to the last user message |
| `session.message.next` / `session.message.previous` | `none` / `none` | Next / previous message |
| `session.message.user.next` / `session.message.user.previous` | `none` / `none` | Next / previous user message |

Here, `session.undo` and `session.redo` operate at the session level: undo returns to the chosen message and uses snapshots to roll back subsequent file edits; redo restores the reverted state. If you disable snapshots in the main server config `opencode.json` by setting `"snapshots": false` (legacy `"snapshot": false` is also accepted), messages still revert, but disk file changes will not be rolled back or restored. These commands are separate from text-editing undo/redo inside the input box (`input.undo` / `input.redo`).

### Diff Viewer

Open via `/diff`, the command palette, or a custom `diff.open` binding. In `v2.5.1`, keyboard navigation always controls the diff content pane while the left file tree is operated by mouse click:

| Key Name | Default | Description |
| --- | --- | --- |
| `diff.close` | `escape,q` | Close and return to previous screen |
| `diff.down` / `diff.up` | `j,down` / `k,up` | Scroll down / up |
| `diff.page.down` / `diff.page.up` | `pagedown,ctrl+f` / `pageup,ctrl+b` | Page down / up |
| `diff.half_page.down` / `diff.half_page.up` | `ctrl+d` / `ctrl+u` | Half-page down / up |
| `diff.first` / `diff.last` | `gg,home` / `shift+g,end` | Jump to top / bottom |
| `diff.next_hunk` / `diff.previous_hunk` | `]` / `[` | Next / previous hunk |
| `diff.next_file` / `diff.previous_file` | `n,alt+down` / `p,alt+up` | Next / previous file |
| `diff.toggle_file_tree` | `b` | Show / hide file tree |
| `diff.single_patch` | `s` | Toggle single file patch / all patches |
| `diff.switch_source` | `d` | Switch diff source (`branch` / `committed` / `working` / `turn`) |
| `diff.toggle_view` | `v` | Toggle split / unified view |
| `diff.toggle_fullscreen` | `f` | Toggle fullscreen / sidebar view |
| `diff.mark_reviewed` | `m` | Mark or unmark the current file as reviewed |
| `diff.help` | `?,shift+?,shift+/` | Show full Diff Viewer shortcut help |

> Note: Legacy file-tree keyboard bindings (`diff.toggle`, `diff.expand`, `diff.expand_all`, `diff.collapse`, `diff.switch_focus`) are deprecated in `v2.5.1` and all default to `none`.

### Models, Agents & Extensions

| Key Name | Default | Description |
| --- | --- | --- |
| `model.list` | `<leader>m` | Model picker (supports `ctrl+a` to switch provider, `ctrl+f` to favorite, `ctrl+u` to check usage limits) |
| `model.cycle_recent` / `model.cycle_recent_reverse` | `f2` / `shift+f2` | Cycle recent models forward / backward |
| `model.cycle_favorite` / `model.cycle_favorite_reverse` | `none` / `none` | Cycle favorite models forward / backward |
| `variant.cycle` / `variant.list` | `ctrl+t` / `none` | Cycle reasoning variant / open variant list |
| `agent.list` | `<leader>a` | Agent picker |
| `agent.cycle` / `agent.cycle.reverse` | `shift+tab` / `none` | Switch to next / previous primary Agent |
| `prompt.skills` | `none` | Open Skill picker |
| `mcp.list` / `usage.show` | `none` / `none` | MCP server list / view usage limits |

### Input Area, History, Permissions & Cursor Appearance

| Key Name | Default | Description |
| --- | --- | --- |
| `input.submit` | `return` | Send message |
| `input.newline` | `shift+return,ctrl+return,alt+return,ctrl+j` | Insert newline in input box |
| `prompt.queue` | `<leader>return` | Add current prompt to the send queue |
| `prompt.clear` / `prompt.paste` | `ctrl+c` / `ctrl+v` (`preventDefault: false`) | Clear input / paste clipboard |
| `input.undo` / `input.redo` | `ctrl+-,super+z` / `ctrl+.,super+shift+z` | Undo / redo input text |
| `input.line.home` / `input.line.end` | `ctrl+a` / `ctrl+e` | Move cursor to start / end of line |
| `input.move.left` / `input.move.right` | `left,ctrl+b` / `right,ctrl+f` | Move left / right one character (when a blocking tool is running, `ctrl+b` moves it to the background first) |
| `input.word.forward` / `input.word.backward` | `alt+f,alt+right,ctrl+right` / `alt+b,alt+left,ctrl+left` | Move forward / backward one word |
| `input.delete.to.line.end` / `input.delete.to.line.start` | `ctrl+k` / `ctrl+u` | Delete to end / start of line |
| `input.delete.word.backward` / `input.delete.word.forward` | `ctrl+w,ctrl+backspace,alt+backspace` / `alt+d,alt+delete,ctrl+delete` | Delete previous / next word |
| `input.delete.line` / `input.select.all` | `ctrl+shift+d` / `super+a` | Delete entire line / select all input |
| `prompt.history.previous` / `prompt.history.next` | `up` / `down` | Previous / next prompt history entry |
| `prompt.autocomplete.complete` | `tab` | Accept input autocomplete suggestion |
| `permission.prompt.fullscreen` | `ctrl+f` | Toggle fullscreen / compact view in permission confirmation modal |

**Cursor appearance and Leader timeout** (not part of `keybinds`; configured alongside `keybinds` at the top level of `cli.json`):

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "leader": {
    "timeout": 2500   // Milliseconds, default 2000
  },
  "cursor": {
    "style": "line",  // "block" (default) | "underline" | "line" | "default"
    "blinking": true  // Ignored when style is "default" (preserves native terminal settings)
  }
}
```

`leader.timeout` can also be tuned visually in `/settings` under **Input › Leader timeout** (in 250 ms steps from 250 to 10000); `cursor` is configured only by editing `cli.json`.

---

## Conflict-Free Custom Keybinding Recipes

The most common mistake when customizing shortcuts is binding bare single letters (like `j`, `k`, or `G`) or `space` to global commands—which misfires constantly while you type in the prompt box, or fights with tmux and terminal shortcuts.

Follow three anti-conflict rules:

1. **Keep global commands on `<leader>` or two-modifier chords (`ctrl+alt+...` / `alt+...`)**—never bind bare letters or `space` globally.
2. **Protect core Readline editing keys**: `ctrl+a`, `ctrl+e`, `ctrl+u`, `ctrl+k`, and `ctrl+w` all operate inside the input box, so avoid reassigning them to global commands.
3. **Verify immediately with `Ctrl+Alt+K`**: Open the which-key panel right after saving to confirm your new keys show up under the expected groups with no unintended overlap.

### Recipe 1: Conflict-Free Setup for tmux Users

tmux's default prefix is `Ctrl+B`, which intercepts OpenCode's `session.background` (moving a blocking tool to the background). Rebind it onto a `<leader>` chord and give yourself a slightly roomier Leader timeout:

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "leader": {
    "timeout": 2500 // Default 2000 ms
  },
  "keybinds": {
    "session.background": "<leader>z" // Avoids tmux's default Ctrl+B prefix
  }
}
```

### Recipe 2: Restore the Theme Shortcut + Popular Unbound Commands

In `v2.5.1`, `<leader>t` belongs to the terminal panel, while `theme.switch`, `diff.open`, `session.fork`, and `prompt.skills` all default to `"none"`. If you reach for them often, map them to clean, conflict-free bindings:

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "keybinds": {
    "theme.switch": ["<leader>T", "alt+t"], // Shift+T or Alt+T for themes without stealing <leader>t
    "theme.switch_mode": "<leader>M",       // One-step dark/light mode toggle
    "diff.open": "<leader>d",               // Jump straight into Diff Viewer
    "session.fork": "<leader>k",            // Fork session from a message
    "prompt.skills": "<leader>S",           // Open Skill picker
    "agent.cycle.reverse": "alt+shift+tab"  // Add reverse Agent cycling
  }
}
```

### Recipe 3: Minimalist Anti-Mispress Setup

If you keep accidentally suspending your terminal with `Ctrl+Z`, or want to prevent stray keystrokes from compacting context or hiding the sidebar, disable them cleanly with `false` or `"none"`:

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "keybinds": {
    "terminal.suspend": false,        // Disable Ctrl+Z suspend (also auto-disabled on unsupported terminals)
    "session.compact": "none",        // Trigger compaction only via /compact
    "session.sidebar.toggle": "none"  // Prevent accidental sidebar toggling
  }
}
```

---

## Terminal Compatibility (`Shift+Enter` for Newlines)

Some terminals do not transmit the extended key sequence for `Shift+Enter` to terminal apps by default.

**Symptom**: Pressing `Shift+Enter` in the input box immediately sends half a message instead of inserting a newline.

**Quick workaround**: Press <kbd>Ctrl</kbd>+<kbd>J</kbd> or <kbd>Alt</kbd>+<kbd>Enter</kbd> to insert a newline (both are bound to `input.newline` by default).

### Windows Terminal Fix

Edit `settings.json` (path: `%LOCALAPPDATA%\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json`):

Add to the `actions` array:

```json
{
  "command": {
    "action": "sendInput",
    "input": "\u001b[13;2u"
  },
  "id": "User.sendInput.ShiftEnterCustom"
}
```

Add to the `keybindings` array:

```json
{
  "keys": "shift+enter",
  "id": "User.sendInput.ShiftEnterCustom"
}
```

Save and restart Windows Terminal, and `Shift+Enter` will work as expected.

### Other Terminals

- **iTerm2**: Supported out of the box, no setup required
- **Alacritty**: Supported out of the box
- **Kitty**: Supported out of the box
- **GNOME Terminal**: May require upgrading to a recent release

---

## Connecting to OpenCode Desktop Shortcuts

If you also use the graphical **OpenCode Desktop** app, its shortcuts are **not configured via `cli.json`**. Instead, Desktop uses platform-native modifiers (`Cmd` on macOS, `Ctrl` on Windows/Linux) and lets you search by category and **visually re-record** any binding (including multi-key chords) under **Settings › Shortcuts**.

**TUI vs. Desktop high-frequency shortcuts comparison**:

| Action | TUI Default (`cli.json`) | Desktop Default (macOS / Win & Linux) |
| --- | --- | --- |
| Switch primary Agent | `Shift+Tab` | `Cmd+.` / `Ctrl+.` (add `Shift` for reverse) |
| Command palette | `Ctrl+P` | `Cmd+K` or `Cmd+Shift+P` / `Ctrl+K` or `Ctrl+Shift+P` |
| Toggle integrated terminal | `Leader` → `t` | `` Ctrl+` `` / `` Ctrl+` `` |
| Open Settings / pop-out Settings | `/settings` | `Cmd+,` (pop-out `Cmd+Shift+,`) / `Ctrl+,` (`Ctrl+Shift+,`) |
| Send blocking tool to background | `Ctrl+B` | `Ctrl+B` / `Ctrl+B` |
| Stop generation | `Esc` | `Esc` (or `Ctrl+G`) |

For the complete list of Desktop built-in browser controls, layered tab-closing shortcuts (`Cmd/Ctrl+W` vs. `Cmd+Opt+W` / `Ctrl+Alt+W`), and VS Code / Cursor extension bindings, see the printable [Keyboard Shortcuts Reference](/en/appendix/keybinds) and [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app).

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Pressing `Tab` no longer switches Agents | Since v2, `agent.cycle` defaults to `Shift+Tab`, reserving `Tab` for autocomplete | Use `Shift+Tab`, or remap it in `cli.json` |
| Pressing `Ctrl+X` → `T` opens a terminal instead of themes | In `v2.5.1`, `<leader>t` was reassigned to `terminal.toggle` | Use `/themes` to switch themes, or bind a separate shortcut to `theme.switch` |
| Editing `tui.json` or project `.opencode/tui.json` has no effect | v2 consolidates settings into user-level `~/.config/opencode/cli.json` | Move your configuration to `~/.config/opencode/cli.json` |
| Startup error: `Unrecognized keybind` | Misspelled key name or nonexistent field | Check against the `cli.json` dot-notation table (and ensure the section is plural `keybinds`) |
| Disabling a shortcut with `null` doesn't work | The Schema does not accept `null` | Use `"none"` or `false` instead |
| `Shift+Enter` sends the message instead of inserting a newline | Terminal doesn't forward the extended key sequence | Apply the Windows Terminal fix above, or use `Ctrl+J` |
| Certain shortcuts do nothing at all | Intercepted by the OS, terminal emulator, or tmux | Switch to a `<leader>` chord or apply Recipe 1 to avoid the tmux prefix |

---

## Shortcut Mnemonic

```text
Shift+Tab cycles Agents, Tab handles autocomplete
Ctrl+B sends to background, Esc stops in a heartbeat
Hit Leader then a letter to jump where you need:
n = new, l = list, m = models, t = terminal
u = undo, r = redo, i = media viewer
Blank on a key? Press Ctrl+Alt+K for the live cheatsheet
```

---

## Lesson Summary

You learned how to:

1. Use the three-step Leader key rhythm, configure `leader.timeout`, and open the `Ctrl+Alt+K` which-key hint panel
2. Customize shortcuts in `~/.config/opencode/cli.json` using v2 dot-notation names, disable bindings with `"none"` / `false`, and assign multiple keys via commas or arrays
3. Understand automatic migration from legacy `tui.json` and in-place renaming of old underscore key names
4. Master `Shift+Tab` Agent switching, `<leader>t` persistent terminal toggling, Media Viewer built-in controls, and Diff Viewer navigation
5. Apply anti-conflict rules to build tailored layouts for tmux and personal workflows, and bridge into Desktop's visual shortcut settings

---

## Related Resources

- [Keyboard Shortcuts Reference](/en/appendix/keybinds) - Complete printable reference for TUI, Desktop, built-in browser, and IDE extensions
- [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app) - Hands-on guide to Desktop visual shortcut recording, pop-out Settings, and the built-in browser
- [5.6a Theme System](/en/5-advanced/06a-themes) - Customize TUI themes, scrolling, and diff appearance right inside `cli.json`
- [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) - Understand how `opencode.json` and `cli.json` work together

---

## Appendix: Source Reference

<details>
<summary><strong>Click to expand source locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| 253 default TUI keybindings, dot-notation Schema, and `BindingValueSchema` | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L8-L34) / [`#L41-L313`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L41-L313) | 8-34, 41-313 |
| Legacy underscore-to-dot-notation mapping (`CommandMap`) | [`packages/tui/src/config/v1/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/v1/keybind.ts#L251-L414) | 251-414 |
| `cli.json` path loading, environment overrides, and migration entry point | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L26-L81) | 26-81 |
| `cli.json` JSON Schema URL definition | [`packages/cli/src/config/schema.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/schema.ts#L4-L10) | 4-10 |
| Automatic `tui.json` / `kv.json` migration and in-place legacy key renaming | [`packages/cli/src/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/migrate.ts#L37-L117) | 37-117 |
| `cursor`, `leader.timeout` settings, `terminal.suspend` fallback, and hot-reload | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L61-L131) / [`#L295-L347`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L295-L347) / [`#L375-L401`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L375-L401) | 61-131, 295-347, 375-401 |
| Leader timeout registration, alias expansion (`enter`/`esc`/`pgup`/`pgdown`), and stray-key interception | [`packages/tui/src/context/keymap.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/context/keymap.tsx#L80-L110) | 80-110 |
| `<leader>t` persistent terminal panel toggle and close command registration | [`packages/tui/src/component/session-frame.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/session-frame.tsx#L200-L277) | 200-277 |
| Built-in TUI Media Viewer shortcut definitions and bindings | [`packages/tui/src/component/media/viewer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/media/viewer.tsx#L32-L66) / [`#L247-L301`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/media/viewer.tsx#L247-L301) | 32-66, 247-301 |
| TUI Diff Viewer shortcut registration | [`packages/tui/src/feature-plugins/system/diff-viewer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/system/diff-viewer.tsx#L590-L774) | 590-774 |
| Session fork (`session.fork`), undo (`session.undo`), and redo (`session.redo`) | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1270-L1354) | 1270-1354 |
| Session-level revert and file-patch restoration implementation | [`packages/core/src/session/revert.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/revert.ts#L22-L76) | 22-76 |
| Main config `snapshots` field definition and legacy `snapshot` normalization | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L72-L74) / [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L71-L89) | 72-74, 71-89 |
| Desktop Settings › Shortcuts visual keybind recorder page | [`packages/app/src/settings/keybinds/keybinds.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/keybinds/keybinds.tsx#L37-L80) | 37-80 |

**Key Constants and Interfaces**:
- `LeaderDefault = "ctrl+x"`: Default TUI Leader key
- `SchemaURL = "https://opencode.ai/v2/cli.json"`: Schema URL for the v2 CLI configuration file
- `TuiKeybind.Definitions`: Complete set of 253 dot-notation configurable TUI keybindings
- `TuiKeybind.CommandMap`: Automatic migration table mapping legacy underscore keys to v2 dot-notation keys
- `ConfigMigration.run()`: Executes `tui.json` / `kv.json` migration and in-place legacy key renaming inside `cli.json`

</details>
