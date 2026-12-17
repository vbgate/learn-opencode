---
title: "Essential Keyboard Shortcuts (v2.6.3) | OpenCode Tutorial"
subtitle: "15 TUI shortcuts to double your daily productivity"
course: "OpenCode Practical Course"
stage: "Stage 2"
lesson: "2.3"
duration: "8 minutes"
practice: "10 minutes"
level: "Beginner"
description: "Master 15 essential OpenCode v2.6.3 TUI shortcuts: Shift+Tab agent cycling, Leader key combos, command palette, model/session, undo/redo, and cli.json keybinds."
tags:
  - "Shortcuts"
  - "Productivity"
  - "Daily Use"
prerequisite:
  - "2.1 Interface & Basic Operations"
---

# Essential Keyboard Shortcuts

> 💡 **In one sentence**: Memorize these 15 shortcuts to double your daily productivity (aligned with OpenCode `v2.6.3`).

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/2-daily/03-shortcuts-notes.mini.webp"
     alt="Essential Keyboard Shortcuts Study Notes"
     data-zoom-src="/images/2-daily/03-shortcuts-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Create, switch, undo, and redo sessions quickly with keyboard shortcuts
- Cycle primary Agents (Build / Plan) with `Shift+Tab`, and switch models instantly with `Ctrl+X` → `M` or `F2`
- Master the three-step Leader key rhythm and the `Ctrl+Alt+K` live shortcut hint panel
- Know where and how to customize shortcuts in `~/.config/opencode/cli.json`

---

## Your Current Challenges

- Typing `/new` every time you start a session and `/models` every time you switch models
- Upgrading to v2 and discovering that `Tab` no longer switches Agents, while `Ctrl+X` → `T` opens a terminal instead of themes
- Not knowing which key undoes AI edits or interrupts a response that's gone off track
- Scrolling slowly through long conversations with your mouse

---

## When to Use This

- **When you need**: High-frequency daily development inside the OpenCode TUI
- **And you don't want**: To repeatedly type slash commands or reach for your mouse

---

## 🎒 Before You Start

> Make sure you've completed the following:

- [ ] Completed [2.1 Interface & Basic Operations](/en/2-daily/01-interface)
- [ ] Able to chat normally with the AI

---

## Core Concepts

### The Leader Key Mechanism (Master This First)

The OpenCode TUI uses a **Leader key** (default <kbd>Ctrl</kbd>+<kbd>X</kbd>, default timeout `2000` ms) as a shortcut prefix so bindings never clash with your terminal's native shortcuts.

::: info 🤔 What Is a Leader Key?
A Leader key works like Vim's `<Leader>` or a combo starter in a game. It doesn't trigger an action on its own—it acts as a **prefix key**.

After you press and release the Leader key, OpenCode waits 2 seconds to catch your next keystroke and combines the two into a single command. If you press it by mistake, hit `Esc` to cancel.
:::

**How to use it (three-step rhythm)**:

```text
┌─────────────────────────────────────────────────────────────┐
│  Step 1           Step 2              Step 3                │
│  Press Ctrl+X  →  Release all keys →  Press a letter (N)    │
│                                                             │
│  ⚠️ Crucial: Release in Step 2! Don't hold all three keys!  │
└─────────────────────────────────────────────────────────────┘
```

**Examples**:

| Goal | Correct Sequence | Common Mistake |
| --- | --- | --- |
| New session | Press `Ctrl+X` → Release → Press `N` | ❌ Holding `Ctrl+X+N` simultaneously |
| Open session list | Press `Ctrl+X` → Release → Press `L` | ❌ Holding `Ctrl`, pressing `X` then `L` |
| Switch model | Press `Ctrl+X` → Release → Press `M` | ❌ Waiting more than 2 seconds after `Ctrl+X` before pressing `M` |

::: tip 💡 Practice Tip & Live Cheatsheet
At first, deliberately slow your tempo: press `Ctrl+X`, lift your fingers, count half a second mentally, then tap the letter key.

Press <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>K</kbd> (`which-key.toggle`) anytime to toggle the built-in **which-key shortcut hint panel** and check any binding on the spot.
:::

### How These 15 Were Selected

OpenCode `v2.6.3` ships with 253 configurable TUI keybindings. This lesson hand-picks the **15** most worth memorizing first using three criteria:

1. **High frequency** — You'll use them almost every day
2. **Time-saving** — Far faster than typing slash commands
3. **Memorable** — Mostly English initials or widely shared conventions

---

## 15 Essential Shortcuts

<AdInArticle />

### 🔥 Tier 1: Daily Essentials (6)

Memorize these 6 first and everyday chatting immediately feels effortless (press <kbd>Enter</kbd> to send a message):

| # | Shortcut | Action | Notes |
| --- | --- | --- | --- |
| 1 | <kbd>Shift</kbd>+<kbd>Enter</kbd> | **New line (don't send)** | For multi-line prompts; also works with <kbd>Ctrl</kbd>+<kbd>J</kbd>, <kbd>Ctrl</kbd>+<kbd>Enter</kbd>, and <kbd>Alt</kbd>+<kbd>Enter</kbd> |
| 2 | <kbd>Ctrl</kbd>+<kbd>C</kbd> | Clear input / Close dialog / Exit | Clears dialog input or closes open dialogs first, clears main input if non-empty, or exits when everything is empty |
| 3 | <kbd>Escape</kbd> (press twice) | Interrupt AI response | **Press twice within 5 seconds** while AI is generating to stop immediately; press <kbd>Ctrl</kbd>+<kbd>B</kbd> to send a blocking command to the background |
| 4 | <kbd>↑</kbd> / <kbd>↓</kbd> | Browse input history | Recall previous prompts when the input box is empty, or when the cursor is at the start of the first line / end of the last line |
| 5 | <kbd>Shift</kbd>+<kbd>Tab</kbd> | **Switch primary Agent** | Cycle between Build / Plan and other primary Agents (v2 default; `Tab` is reserved for autocomplete) |
| 6 | <kbd>Ctrl</kbd>+<kbd>P</kbd> | Command palette | Just like VS Code; since `v2.6.3` you can also press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> or <kbd>Super</kbd>+<kbd>K</kbd> (`Cmd+K` on macOS)—search and run any command even when you forget its name |

::: tip 💡 Watch Out for the v2 Default Key Changes
Starting in OpenCode v2, switching primary Agents (`agent.cycle`) changed from legacy `Tab` to **`Shift+Tab`**, keeping `Tab` dedicated to `@file` and `/command` autocomplete so you never accidentally switch Agents while completing text.

`v2.6.3` also added two default keys for the command palette (`command.palette.show`): in addition to the original `Ctrl+P`, `Ctrl+Shift+P` and `Super+K` now open it too. If you're used to VS Code's `Ctrl+Shift+P` or the JetBrains-style `Cmd+K`, you can switch over seamlessly.
:::

::: details 📦 Exact Behavior of Ctrl+C in Different States
- **When a dialog is open**: If the dialog's search/input box has text, clears the text first; pressing it again closes the dialog;
- **When the main input box has text**: Clears the input box (does not exit);
- **When in `!` Shell mode with an empty input box**: Exits Shell mode and returns to normal prompt input;
- **When the main input box is empty and no dialog is open**: Exits OpenCode (<kbd>Ctrl</kbd>+<kbd>D</kbd> also exits when input is empty, or deletes the character under the cursor when non-empty).
:::

### ⚡ Tier 2: Sessions & Models (5)

Manage sessions and switch models with these 5 (remember them by initial):

| # | Shortcut | Action | Memory Tip |
| --- | --- | --- | --- |
| 7 | <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>N</kbd> | New session | **N**ew (same as `/new`) |
| 8 | <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>L</kbd> | Session list | **L**ist (same as `/sessions`) |
| 9 | <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>M</kbd> | Model list | **M**odel (same as `/models`) |
| 10 | <kbd>F2</kbd> | Cycle recent models | Press <kbd>Shift</kbd>+<kbd>F2</kbd> to cycle backward |
| 11 | <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>U</kbd> / <kbd>R</kbd> | Undo / Redo turn | **U**ndo / **R**edo (includes Git snapshot file rollback) |

### 🎯 Tier 3: Power-User Boosters (4)

These 4 are especially handy during long conversations, terminal tasks, and copying outputs:

| # | Shortcut | Action | Use Case |
| --- | --- | --- | --- |
| 12 | <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>Y</kbd> | Copy last AI reply | **Y**ank—copies the latest assistant reply as plain text straight to your clipboard |
| 13 | <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>C</kbd> | Compact context | **C**ompact—manually compress history when a long chat nears the context limit |
| 14 | <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>T</kbd> | Toggle persistent terminal panel | **T**erminal—one-key toggle for the right-side terminal panel in `v2.6.3` (use `/themes` to switch themes) |
| 15 | <kbd>PageUp</kbd> / <kbd>PageDown</kbd> | Page through long chats | Also works with `Ctrl+Alt+B` / `Ctrl+Alt+F` |

> Two bonus shortcuts worth keeping handy: <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>B</kbd> toggles the right info sidebar, and <kbd>Ctrl</kbd>+<kbd>T</kbd> cycles the active model's reasoning variant (Reasoning Effort).
>
> `v2.6.3` also added a handy new pair: <kbd>Super</kbd>+<kbd>Alt</kbd>+<kbd>[</kbd> / <kbd>]</kbd> (`session.message.user.previous` / `next`) jump backward and forward between **the user messages you sent**, which saves a lot of digging when you want to revisit one of your own prompts in a long conversation. `Super` is `Cmd` on macOS and the `Win` key on Linux / Windows; if your desktop environment has claimed this combo, rebind it in `cli.json`.

### 🧑‍💻 For Programmers: Input Box Readline Shortcuts

If you're used to editing commands in bash, zsh, or Emacs, these input-box shortcuts work right out of the box:

| Shortcut | Action | Readline Style |
| --- | --- | --- |
| <kbd>Ctrl</kbd>+<kbd>A</kbd> | Jump to start of line | ✅ |
| <kbd>Ctrl</kbd>+<kbd>E</kbd> | Jump to end of line | ✅ |
| <kbd>Ctrl</kbd>+<kbd>K</kbd> | Delete from cursor to end of line | ✅ |
| <kbd>Ctrl</kbd>+<kbd>U</kbd> | Delete from cursor to start of line | ✅ |
| <kbd>Ctrl</kbd>+<kbd>W</kbd> | Delete previous word | ✅ |
| <kbd>Alt</kbd>+<kbd>B</kbd> | Move back one word | ✅ |
| <kbd>Alt</kbd>+<kbd>F</kbd> | Move forward one word | ✅ |

::: details 📦 What Is Readline Style?
Readline is the standard line-editing keybinding specification for Unix/Linux terminals, used across bash, zsh, and most REPLs. The OpenCode TUI supports these bindings by default so you can edit long prompts without reaching for the arrow keys.
:::

---

## Follow Along

### Step 1: Practice Multi-Line Input

**Why**  
When writing multi-line requirements, you need to insert line breaks without prematurely sending a half-finished prompt.

1. Type `First line` in the input box
2. Press <kbd>Shift</kbd>+<kbd>Enter</kbd>
3. Type `Second line`

**You should see**: Two lines of text inside the input box, with the message not yet sent.

::: warning ⚠️ Did Shift+Enter Send the Message Instead?
Some terminals don't send extended key sequences for `Shift+Enter` by default. Switch immediately to <kbd>Ctrl</kbd>+<kbd>J</kbd> (supported natively by virtually every terminal), or see [5.6b Keybindings](/en/5-advanced/06b-keybinds) to configure Windows Terminal.
:::

### Step 2: Practice Agent Switching & Input History

**Why**  
Discussing a design in Plan mode before switching to Build to edit code is the highest-frequency workflow—and recalling prompt history saves retyping.

1. From the input box, press <kbd>Shift</kbd>+<kbd>Tab</kbd> and watch the Agent indicator at the bottom switch between **Build** and **Plan**
2. Press <kbd>Shift</kbd>+<kbd>Tab</kbd> again to switch back to your original Agent
3. Send a short message (such as `Hello`), wait until the input box is empty, then press <kbd>↑</kbd>

**You should see**: <kbd>Shift</kbd>+<kbd>Tab</kbd> switches Agents cleanly without interfering with autocomplete, and pressing <kbd>↑</kbd> refills the input box with `Hello`.

### Step 3: Practice Ctrl+C

**Why**  
Quickly clear drafts, dismiss popups, or exit cleanly from an empty state.

1. **Clear input**: Type a few characters in the input box and press <kbd>Ctrl</kbd>+<kbd>C</kbd> → **You should see**: The input box clears instantly.
2. **Close dialog**: Press <kbd>Ctrl</kbd>+<kbd>P</kbd> to open the command palette, then press <kbd>Ctrl</kbd>+<kbd>C</kbd> (or <kbd>Esc</kbd>) → **You should see**: The dialog closes and returns to the main screen.
3. **Exit app**: Make sure the input box is empty with no open dialogs, then press <kbd>Ctrl</kbd>+<kbd>C</kbd> → **You should see**: OpenCode exits.

### Step 4: Practice Leader Key Combinations

**Why**  
Sessions, models, terminals, and copying are all driven by the Leader key—getting comfortable with this rhythm unlocks half the TUI.

1. Press <kbd>Ctrl</kbd>+<kbd>X</kbd>
2. **Release all keys**
3. Press <kbd>N</kbd>

**You should see**: A fresh session opens immediately.

Next, try opening the session list and toggling the terminal panel:

1. Press <kbd>Ctrl</kbd>+<kbd>X</kbd> → Release → Press <kbd>L</kbd> → **You should see**: The session list popup appears (press <kbd>Esc</kbd> to close).
2. Press <kbd>Ctrl</kbd>+<kbd>X</kbd> → Release → Press <kbd>T</kbd> → **You should see**: The persistent terminal panel expands on the right (press again to hide).

### Step 5: Practice Undo & Redo

**Why**  
When the AI edits the wrong thing or gives an unhelpful reply, roll back to the previous turn in one stroke.

1. Send a test message to the AI
2. After the reply finishes, press <kbd>Ctrl</kbd>+<kbd>X</kbd> → Release → Press <kbd>U</kbd>

**You should see**: The turn and reply are undone (your original prompt is restored into the input box so you can refine it).

Press <kbd>Ctrl</kbd>+<kbd>X</kbd> → Release → Press <kbd>R</kbd> to restore what you just undid.

### Step 6: Practice Interrupting an AI Response

**Why**  
Cut off runaway output or off-track edits early to save both tokens and time.

1. Send a question that triggers a longer response
2. While the AI is generating, **press <kbd>Escape</kbd> twice within 5 seconds** (the first press enters the interrupt-confirmation prompt; the second press actually stops generation)

**You should see**: The AI stops streaming immediately so you can redirect or clarify your instructions.

---

## Where to Customize Shortcuts

If a default shortcut clashes with your terminal or tmux, **do not edit main `opencode.json` or legacy `tui.json`**.

In OpenCode `v2.6.3`, all TUI shortcuts are configured under the top-level **`keybinds`** object in global **`~/.config/opencode/cli.json`** (note the plural `keybinds` and dot-separated command names—changes hot-reload immediately on save):

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "keybinds": {
    "leader": "ctrl+x",
    "agent.cycle": "shift+tab",
    "session.background": "<leader>z", // For example, avoid tmux's default Ctrl+B prefix
    "theme.switch": "<leader>T"        // Bind the theme switcher to a non-conflicting key
  }
}
```

> If you use the graphical **OpenCode Desktop** app, note that Desktop does not read `cli.json`—re-record shortcuts visually inside **Settings › Shortcuts** (see [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app)).

---

## Checklist ✅

> Pass all six to glide through everyday shortcuts

- [ ] <kbd>Shift</kbd>+<kbd>Enter</kbd> (or <kbd>Ctrl</kbd>+<kbd>J</kbd>) inserts a new line without sending
- [ ] <kbd>Shift</kbd>+<kbd>Tab</kbd> cycles primary Agents while <kbd>Tab</kbd> stays dedicated to autocomplete
- [ ] <kbd>↑</kbd> recalls input history and <kbd>Ctrl</kbd>+<kbd>C</kbd> clears input or closes dialogs
- [ ] <kbd>Ctrl</kbd>+<kbd>X</kbd> → Release → <kbd>N</kbd> / <kbd>L</kbd> / <kbd>T</kbd> creates a session, opens the session list, and toggles the terminal panel
- [ ] Pressing <kbd>Escape</kbd> twice within 5 seconds interrupts an active AI response
- [ ] You know custom TUI shortcuts belong under `keybinds` in `~/.config/opencode/cli.json`

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Pressing `Tab` no longer switches Agents | Since v2, Agent cycling defaults to `Shift+Tab` while `Tab` is reserved for autocomplete | Press <kbd>Shift</kbd>+<kbd>Tab</kbd>, or customize `agent.cycle` in `cli.json` |
| `Ctrl+X` → `T` opens a terminal instead of themes | In `v2.6.3`, `<leader>t` was remapped to `terminal.toggle` | Use `/themes` to switch themes, or bind `theme.switch` to another key (e.g. `<leader>T`) |
| Pressing `Esc` once doesn't stop the AI | To prevent accidental stops, `session.interrupt` requires pressing `Esc` twice within 5 seconds | Press <kbd>Esc</kbd> a second time within 5 seconds after the prompt appears |
| `Shift+Enter` sends instead of inserting a newline | Your terminal doesn't transmit extended modifier sequences | Use <kbd>Ctrl</kbd>+<kbd>J</kbd>, or configure your terminal via [5.6b Keybindings](/en/5-advanced/06b-keybinds) |
| `Ctrl+X` followed by `N` does nothing | You held `Ctrl+X` while pressing `N`, or waited past the 2-second timeout | Release all keys first and press `N` within 2 seconds; or raise `leader.timeout` in `cli.json` |
| **Ctrl+C doesn't copy text** | Bound to clear input, close dialogs, or exit | Copy the latest AI reply with `Ctrl+X` → `Y`, or select text and use your terminal's copy shortcut (`Cmd+C` / `Ctrl+Shift+C`) |
| **Ctrl+Z unexpectedly suspends the app** | In terminals that support POSIX job suspension, `Ctrl+Z` triggers `terminal.suspend` | Type `fg` and press Enter to resume; to disable suspension, set `"terminal.suspend": false` in `cli.json` (terminals without suspend automatically fold `Ctrl+Z` into input undo) |
| Edits in `opencode.json` or `tui.json` don't take effect | v2 consolidates all TUI shortcuts in `~/.config/opencode/cli.json` | Place them under top-level `keybinds` in `~/.config/opencode/cli.json` |

---

## Quick Memory Rhyme

```text
Enter sends, Shift breaks the line (or Ctrl+J)
Shift+Tab cycles Agents, Tab keeps autocomplete clean
Double-tap Esc to stop right now, Ctrl+B sends it to the background
Up arrow pulls history, Ctrl+C closes boxes and clears input
Press Leader (Ctrl+X), release, then tap a letter:
N for New, L for List, M for Models, T for Terminal
U to Undo, R to Redo, Y to Yank, C to Compact
Blanked on a key? Hit Ctrl+Alt+K for the live hint panel
```

---

## Lesson Summary

You've learned:

1. **Core editing & control**: <kbd>Shift</kbd>+<kbd>Enter</kbd> / <kbd>Ctrl</kbd>+<kbd>J</kbd> for newlines, <kbd>Ctrl</kbd>+<kbd>C</kbd> to clear/close/exit, double-tap <kbd>Esc</kbd> to interrupt, and <kbd>↑</kbd>/<kbd>↓</kbd> for input history
2. **Key v2 changes**: <kbd>Shift</kbd>+<kbd>Tab</kbd> to switch primary Agents, <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>T</kbd> to toggle the persistent terminal panel, <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>K</kbd> to open the `which-key` hint panel anytime, and the new `Ctrl+Shift+P` / `Super+K` command palette keys
3. **Leader key three-step rhythm**: <kbd>Ctrl</kbd>+<kbd>X</kbd> → Release → Letter (`N`/`L`/`M`/`U`/`R`/`Y`/`C`/`T`)
4. **Where to customize**: Configure all TUI shortcuts under top-level `keybinds` in `~/.config/opencode/cli.json` with instant hot reload on save

---

## Want More?

- [Keyboard Shortcuts Reference](/en/appendix/keybinds) - Printable complete reference across TUI, Desktop, Built-in Browser, and IDE extensions
- [5.6b Keybindings](/en/5-advanced/06b-keybinds) - Dot-notation key customization in `cli.json`, tmux conflict avoidance, and terminal compatibility setup

---

## Next Lesson Preview

> Next, we'll cover **[Global Instructions](/en/2-daily/04-global-rules)** so the AI permanently remembers how you like to work.
>
> You'll learn:
> - How to create `AGENTS.md` rule files so you never repeat "reply in English"
> - Scope and precedence between global rules and project rules
> - Ready-to-use rule templates you can adopt right away

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.6.3` (commit `af61279cc079a90a911258eea4d20790a4ad2ac7`)

| Feature | File Path | Lines |
| --- | --- | --- |
| All 253 default TUI shortcuts and the dot-notation key name schema | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L41-L313) | 41-313 |
| `cli.json` `keybinds` / `leader.timeout` definitions and the `terminal.suspend` fallback | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L70-L89) / [`#L295-L310`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L295-L310) | 70-89, 295-310 |
| `~/.config/opencode/cli.json` path loading and schema URL | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/config.ts#L26-L38) / [`schema.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/schema.ts#L4-L10) | 26-38 / 4-10 |
| Double-tap `Escape` within 5 seconds to interrupt (`session.interrupt`) | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/index.tsx#L595-L625) | 595-625 |
| History paging conditions (`prompt.history.previous` / `next`) and Shell mode exit | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/index.tsx#L1148-L1163) / [`#L1187-L1209`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/index.tsx#L1187-L1209) / [`#L1223-L1249`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/index.tsx#L1223-L1249) | 1148-1163, 1187-1209, 1223-1249 |
| `Ctrl+C` closes dialogs / clears dialog input | [`packages/tui/src/ui/dialog.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/ui/dialog.tsx#L454-L495) | 454-495 |
| `app.exit` (`Ctrl+C` / `Ctrl+D`) exit check when the input box is empty | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/app.tsx#L1396-L1403) | 1396-1403 |

**Core Default Verification (`packages/tui/src/config/keybind.ts`)**:
- `leader = "ctrl+x"` (line 46)
- `app.exit = "ctrl+c,ctrl+d,<leader>q"` (line 48)
- `command.palette.show = "ctrl+p,ctrl+shift+p,super+k"` (line 57, extended from `ctrl+p` in `v2.6.3`)
- `session.sidebar.toggle = "<leader>b"` (line 96), `terminal.toggle = "<leader>t"` (line 100)
- `session.new = "<leader>n"` (line 110), `session.list = "<leader>l"` (line 111)
- `session.interrupt = "escape"` (line 130), `session.background = "ctrl+b"` (line 131), `session.compact = "<leader>c"` (line 132)
- `model.list = "<leader>m"` (line 169), `model.cycle_recent = "f2"` (line 170), `agent.cycle = "shift+tab"` (line 178)
- `session.page.up = "pageup,ctrl+alt+b,kppageup"` (line 183), `session.page.down = "pagedown,ctrl+alt+f,kppagedown"` (line 184)
- `session.message.user.next = "super+alt+]"` (line 193), `session.message.user.previous = "super+alt+["` (line 194, enabled from `none` in `v2.6.3`)
- `messages.copy = "<leader>y"` (line 196), `session.undo = "<leader>u"` (line 197), `session.redo = "<leader>r"` (line 198)
- `prompt.clear = "ctrl+c"` (line 210), `input.submit = "return"` (line 212), `input.newline = "shift+return,ctrl+return,alt+return,ctrl+j"` (line 213)
- `prompt.history.previous = "up"` (line 248), `prompt.history.next = "down"` (line 249), `which-key.toggle = "ctrl+alt+k"` (line 298)

</details>
