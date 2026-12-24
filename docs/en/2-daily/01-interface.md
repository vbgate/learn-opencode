---
title: "OpenCode v2 Interface & Basic Operations"
subtitle: "Master OpenCode's core operations"
course: "OpenCode Practical Course"
stage: "Stage 2"
lesson: "2.1"
duration: "15 minutes"
practice: "20 minutes"
level: "Beginner"
description: "Master the OpenCode v2 TUI layout, collapsed activity transcripts (Verbosity), @ file references, ! shell mode, / slash commands, Shift+Tab, and /diff."
tags:
  - "Interface"
  - "Shortcuts"
  - "Basic Operations"
prerequisite:
  - "1.4 Connect a Model"
---

# Interface & Basic Operations

> 💡 **In one sentence**: Master `@` file references, `!` shell commands, and `/` slash commands, and you can drive OpenCode with confidence.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/2-daily/interface-notes.mini.webp"
     alt="Interface and Basic Operations Study Notes"
     data-zoom-src="/images/2-daily/interface-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Understand every area of the OpenCode v2 TUI and how the sidebar and tab bar behave
- Understand the default "Quieter Transcripts" collapsed activity line introduced in v2.3.0+, and learn how to collapse or expand AI thinking blocks and tool calls (Verbosity)
- Fluently use `@` to reference files, line ranges, and subagents, `!` to enter Shell mode and run commands, and `/` to invoke slash commands
- Remember the latest v2 shortcuts (such as <kbd>Shift</kbd>+<kbd>Tab</kbd> to toggle Plan/Build and <kbd>Ctrl</kbd>+<kbd>P</kbd> for the command palette) and review edits with `/diff`

---

## Your Current Challenges

- You opened OpenCode, but aren't sure what each part of the interface is for
- While the AI works, you only see a single line like `+ 3 commands, 1 edit, 4 reads`, and can't tell where its reasoning and individual tool calls went
- You know you can chat with the AI, but don't know how to quickly reference files or run a shell command inline
- You can't keep track of the latest shortcuts—pressing `Tab` from older guides no longer switches modes

---

## When to Use This

- When you need to: work efficiently with OpenCode for everyday coding and troubleshooting
- And you don't want to: type long explanations to provide context every time, or dig through walls of tool logs to find answers

---

## 🎒 Before You Start

> Make sure you have completed the following:

- [ ] Completed [1.4 Connect a Model](/en/1-start/04-connect)
- [ ] Confirmed OpenCode can chat normally with your AI model

::: tip 🖥️ Prefer a graphical interface?
This lesson focuses on the terminal TUI (verified against OpenCode `v2.5.1` source code). If you prefer a graphical workbench with a signed-in built-in browser and persistent synced terminals that survive restarts, read [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app).
:::

---

## Core Concepts

### TUI Interface Tour

After launching OpenCode, you'll see an interface laid out like this:

```
┌───────────────────────────────────────────────┬───────────────────────┐
│ [Tab 1: Fix login]  [Tab 2: New session]      │ Session Title         │ ← Top Tab Bar / Right Sidebar
├───────────────────────────────────────────────┤                       │
│ You: Why is the login endpoint returning 401? │ Context: 18k / 200k   │
│                                               │ Limits / MCP Status   │ ← Chat Area + Sidebar
│ + 2 reads, 1 thought                          │                       │
│ AI: The bug is in auth.ts on line 42...       │ ~/your-project        │
├───────────────────────────────────────────────┴───────────────────────┤
│ > Ask anything…                                                       │ ← Input Area
│ Build · claude-opus-4-6                     Shift+Tab switch · Ctrl+P │
└───────────────────────────────────────────────────────────────────────┘
```

| Area | Purpose |
| --- | --- |
| Top Tab Bar | Quickly switch between multiple active sessions (`tabs.mode: "auto"` by default; enabled automatically when supported by your terminal) |
| Chat Area | Displays your messages, AI responses, and collapsible activity summary lines |
| Right Sidebar | Shows the current session title, context token usage, usage limits, MCP server status, and working directory |
| Input Area | Type messages, reference files, or switch into Shell mode; shows the active Agent (`Build`/`Plan`) and model below |

::: details Interface Display Rules

**1. Right Sidebar Auto-Show / Auto-Hide**
- Automatically shown when available width exceeds `120` columns and `session.sidebar: "auto"` (default)
- Automatically collapses on narrow screens; you can also toggle it manually anytime with <kbd>Ctrl</kbd>+<kbd>X</kbd> then <kbd>B</kbd>
- To browse and switch past sessions, run `/sessions` or press <kbd>Ctrl</kbd>+<kbd>X</kbd> then <kbd>L</kbd>

**2. Input Box Mode Placeholders**
- Normal mode: `Ask anything…` (chat directly with the AI)
- Shell mode: `Run a command…` (press `!` in an empty input box with the cursor at the start; press <kbd>Esc</kbd>, or press <kbd>Backspace</kbd> / <kbd>Ctrl</kbd>+<kbd>C</kbd> on an empty input to exit)
:::

### Collapsing & Expanding Thinking and Tool Calls (Quieter Transcripts & Verbosity)

Starting in **OpenCode v2.3.0**, the TUI defaults to a quieter transcript (**Quieter Transcripts by Default**): consecutive file reads, searches, shell commands, thinking blocks, and instruction loads are merged and collapsed into a single compact activity summary line (such as `+ 3 commands, 1 edit, 2 thoughts, 4 reads`, or `Running command…` / `Thinking…` while running). Permission prompts and `question` prompts are never collapsed and always pop up independently.

If you've been looking for how to expand the AI's thinking blocks and individual tool calls, you have 3 ways to control the level of detail anytime:

**1. Expand a single summary inline**
Click the collapsed line directly with your mouse (`+ ...` changes to `− ...`) to expand every tool call and thinking block from that turn in place. Click it again to collapse.

**2. Toggle Verbosity / Thinking in Settings or the Command Palette**
- Run `/settings` (or press <kbd>Ctrl</kbd>+<kbd>P</kbd> and search `Open settings`), then choose `low`, `medium`, or `high` under **Session → Verbosity**.
- You can also run `Verbosity: ...` (command ID `session.verbosity.cycle`) directly from the command palette to cycle through all three verbosity levels.
- To expand model reasoning by default, set **Session → Thinking** to `show` in `/settings` (or run `Expand thinking` / `Collapse thinking` from the command palette). For a one-key toggle, bind `session.toggle.thinking` (default `"none"`, replacing v1's `display_thinking`) under `keybinds` in `~/.config/opencode/cli.json`—see [5.21 Thinking Depth & Visibility](/en/5-advanced/21-thinking-depth).

| Verbosity Level | Default Display Behavior | Best For |
| --- | --- | --- |
| `low` (default) | Merges consecutive tool calls, thinking blocks, and instruction loads into a single activity summary line | Everyday conversations—cleanest view when you mainly care about results |
| `medium` | Removes the outer activity summary; key tools like `shell` and `edit` render individually, while read-only exploration (`read`/`glob`/`grep`/`webfetch`/`websearch`), thinking blocks, and instruction loads are each grouped and collapsed by default | Watching code edits and command output live as the AI works |
| `high` | Keeps the `medium` grouping structure, but automatically expands read-only exploration and instruction load groups by default | Debugging issues and auditing every file the AI inspected |

**3. Persist your preference in the config file**
In OpenCode v2, TUI client settings have been consolidated from the legacy `tui.json` into the global **`~/.config/opencode/cli.json`** (or `$XDG_CONFIG_HOME/opencode/cli.json`; if a legacy `tui.json` still exists locally, OpenCode automatically migrates it into `cli.json` on startup after upgrading). Add `session.verbosity` and `session.thinking` directly to `cli.json` and they hot-reload immediately—no restart required:

```jsonc title="~/.config/opencode/cli.json"
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "session": {
    "verbosity": "medium", // low (collapsed summary, default) | medium (individual key tools) | high (auto-expand exploration & instructions)
    "thinking": "show"     // hide (collapsed thinking, default) | show (expand thinking blocks automatically)
  }
}
```

### Core Operations Trio

| Symbol | Purpose | Example |
| --- | --- | --- |
| `@` | Reference files (with optional line ranges), subagents, Skills, or external reference directories | `@src/main.ts#10-40 How does this logic work` |
| `!` | Enter Shell mode to run system commands | Press `!` in an empty input box, then type `ls -la` |
| `/` | Invoke slash commands | `/help` for help, `/settings` to open settings |

---

<AdInArticle />

## Follow Along

### Step 1: Start OpenCode in Your Project Directory

**Why**  
Launching OpenCode inside your project directory gives the AI direct access to your source files.

```bash
cd ~/your-project  # Replace with your project path
opencode
```

### Step 2: Have the AI Introduce Itself

**Why**  
Verify that basic conversation works properly.

In the input area, type:

```
Hello, please briefly introduce yourself
```

Press <kbd>Enter</kbd> to send.

**You should see**: The AI responds with a brief introduction.

### Step 3: Reference Files with `@`

**Why**  
Let the AI read specific files and line ranges directly instead of copying and pasting code by hand.

Type:

```
@package.json What project does this file describe?
```

::: tip 💡 Fuzzy Completion & Line-Range References
Typing `@` opens an autocomplete list containing project files, subagents (such as `@explore` and `@general`), installed Skills, and external `references` aliases. Keep typing part of a filename (like `@pack`) to fuzzy-filter matches, select with the arrow keys, and press <kbd>Enter</kbd> to confirm (<kbd>Tab</kbd> also completes). To pinpoint specific lines, append `#start-end` to the filename—for example, `@src/main.ts#15-50`.
:::

**You should see**: The AI reads `package.json` and answers your question. At the default `low` verbosity, the file read collapses into a single line `+ 1 read`—click it to inspect the full details.

### Step 4: Run Commands with `!`

**Why**  
Execute shell commands without leaving OpenCode and let the AI see the command output directly.

In an **empty input box** (with the cursor at the very start), press `!`. The input placeholder switches to `Run a command…` (Shell mode). Then type:

```
ls -la
```

Press <kbd>Enter</kbd> to execute. To return to normal chat mode, press <kbd>Esc</kbd> (or press <kbd>Backspace</kbd> / <kbd>Ctrl</kbd>+<kbd>C</kbd> when the input is empty).

**You should see**: The current directory's file listing appears in the conversation, and the AI can reference that output in follow-up turns.

You can also ask the AI to run commands in natural language:

```
List the files in the current directory
```

The AI will automatically invoke the built-in `shell` tool to run it.

### Step 5: Invoke Slash Commands with `/`

**Why**  
Slash commands are fast entry points to OpenCode's built-in features and workflows.

Type:

```
/help
```

**You should see**: A help dialog listing common actions and keyboard shortcuts.

High-frequency v2 slash commands at a glance:

| Command | Purpose |
| --- | --- |
| `/help` | Open the help dialog |
| `/settings` | Open the TUI settings dialog (configure Verbosity, Thinking, themes, etc.) |
| `/new` | Start a new session |
| `/sessions` | Switch past sessions (aliases `/resume`, `/continue`) |
| `/models` | Switch models |
| `/themes` | Switch themes |
| `/diff` | Open the diff viewer to review changes |
| `/update` | Manually check for and update OpenCode (shown when the updater is available) |
| `/goal` | Enable Goal mode for autonomous execution and verification (see [3.4 Goal-Driven Execution & Background Concurrency](/en/3-workflow/04-goal-mode)) |
| `/automation` | Create or manage scheduled, cron, or MCP event automations (see [3.5 Automations](/en/3-workflow/05-automations)) |
| `/exit` | Exit the app (aliases `/quit`, `/q`) |

::: tip 💡 Command Palette
Press <kbd>Ctrl</kbd>+<kbd>P</kbd> to open the command palette—nearly every feature is searchable by keyword. <kbd>Ctrl</kbd>+<kbd>X</kbd> is the Leader prefix key and does not open a palette by itself.
:::

### Step 6: Learn Essential Shortcuts

**Why**  
Memorizing a handful of high-frequency keys lets you switch modes and sessions without typing commands repeatedly.

| Shortcut | Purpose | Notes |
| --- | --- | --- |
| <kbd>Shift</kbd>+<kbd>Tab</kbd> | Switch between Plan and Build modes | v2 default (no longer single `Tab`); Desktop uses <kbd>Cmd</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>.</kbd> |
| <kbd>Ctrl</kbd>+<kbd>P</kbd> | Open the command palette | Search and run any command |
| <kbd>Esc</kbd> | Interrupt the current AI response, close a dialog, or exit Shell mode | — |
| <kbd>Ctrl</kbd>+<kbd>C</kbd> | Clear current input; also exits the app when the input is empty | You can also exit with <kbd>Ctrl</kbd>+<kbd>D</kbd> |
| <kbd>Ctrl</kbd>+<kbd>X</kbd> | Leader key (prefix key) | Press and release, then press the next key within 2 seconds |
| <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>N</kbd> | New session | Equivalent to `/new` |
| <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>B</kbd> | Show / hide the right sidebar | Handy on narrow screens when checking context usage |
| <kbd>Ctrl</kbd>+<kbd>X</kbd> → <kbd>M</kbd> | Open the model picker | Equivalent to `/models` |

For more shortcuts and custom keybindings, see [2.3 Essential Keyboard Shortcuts](/en/2-daily/03-shortcuts).

::: details 📦 What Is a Leader Key?
A Leader key is a two-step prefix chord: press <kbd>Ctrl</kbd>+<kbd>X</kbd>, **release all keys**, and then press the follow-up key (default timeout is `2000ms`, configurable via `leader.timeout` in `cli.json`).

For example: <kbd>Ctrl</kbd>+<kbd>X</kbd> → release → <kbd>N</kbd> = New session.

This unlocks dozens of shortcuts without colliding with terminal or operating system keybindings.
:::

### Step 7: Review Changes in the Diff Viewer

Type `/diff` (or search `Open diff viewer` in the command palette) to open the built-in diff viewer (inside a session it opens as a side panel by default; outside a session it opens full-screen). It organizes changes in a file tree and supports:

- Jumping quickly by file and hunk
- Switching between a single-file patch (<kbd>s</kbd>) and all patches
- Switching between split and unified views (<kbd>v</kbd>; narrow terminals display unified view only), plus <kbd>f</kbd> to toggle full-screen panel mode
- Pressing <kbd>d</kbd> to switch diff sources (such as the current branch including uncommitted changes `branch`, workspace changes, or the latest AI turn `turn`)

Common keys: <kbd>]</kbd> / <kbd>[</kbd> to move between hunks, <kbd>n</kbd> / <kbd>p</kbd> (or <kbd>Alt</kbd>+<kbd>↓</kbd> / <kbd>Alt</kbd>+<kbd>↑</kbd>) to move between files, <kbd>b</kbd> to toggle the file tree, <kbd>s</kbd> to toggle single-file view, <kbd>d</kbd> to switch sources, <kbd>v</kbd> to toggle split/unified view, <kbd>f</kbd> to toggle full-screen, <kbd>m</kbd> to mark a file as reviewed, <kbd>?</kbd> for full help, and <kbd>Esc</kbd> / <kbd>q</kbd> to close.

---

## Checklist ✅

> Complete every item before continuing

- [ ] Can click a collapsed activity summary line to expand it, or adjust `session.verbosity` via `/settings` or `cli.json`
- [ ] Can reference project files with `@filename` (and optionally `#line-range`)
- [ ] Can press `!` in an empty input box to enter Shell mode, run a system command, and press <kbd>Esc</kbd> to exit back to normal mode
- [ ] Can open the help and settings dialogs with `/help` and `/settings`
- [ ] Can switch between Build and Plan modes with <kbd>Shift</kbd>+<kbd>Tab</kbd>
- [ ] Can open the diff viewer with `/diff` and navigate between files or hunks

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| Can't see AI thinking blocks or tool call details | v2.3.0+ defaults to `session.verbosity: "low"` and `session.thinking: "hide"` | Click the `+ ...` summary line to expand in place, or set `verbosity` to `medium`/`high` and `thinking` to `show` in `/settings` (or `cli.json`) |
| Pressing `Tab` doesn't toggle Plan / Build | v2 changed the default mode-switch binding to `Shift+Tab`, reserving `Tab` for autocomplete | Press <kbd>Shift</kbd>+<kbd>Tab</kbd> instead (Desktop: <kbd>Cmd</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>.</kbd>) |
| No project file completions after typing `@` | OpenCode wasn't started inside your project directory | `cd` into your project directory and relaunch, or run `/cd <path>` to change the current session's working directory |
| Typing `!` doesn't enter Shell mode | The input box already has text, or the cursor isn't at the beginning | Clear the input (<kbd>Ctrl</kbd>+<kbd>C</kbd>) so the cursor is at position 0, then press `!` |
| Shortcuts don't respond | Your terminal or multiplexer intercepted the keystroke (e.g., `Shift+Tab`, `Ctrl+P`) | Check your terminal's keybinding settings, or customize `keybinds` in `~/.config/opencode/cli.json` |

---

## Lesson Summary

You learned:

1. The four core areas of the TUI (top tab bar, chat area, right sidebar, input area) and where to explore the Desktop workbench
2. How to control thinking and tool call visibility by clicking collapsed lines, using `/settings`, or configuring `session.verbosity` / `session.thinking` in `~/.config/opencode/cli.json`
3. The core operations trio (`@` references, `!` Shell mode, `/` slash commands)
4. Essential v2 shortcuts (<kbd>Shift</kbd>+<kbd>Tab</kbd>, <kbd>Ctrl</kbd>+<kbd>P</kbd>, Leader chords) and reviewing changes with `/diff`

---

## Next Lesson Preview

> In the next lesson, we'll learn **[How to Copy Content](/en/2-daily/01b-copy-paste)**.
>
> You'll learn:
> - Why `Ctrl+C` doesn't copy
> - How to copy with your mouse on Windows and macOS
> - How to copy long code blocks generated by the AI

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Line Numbers |
| --- | --- | --- |
| Default Verbosity (`low`) & grouping rules | [`packages/tui/src/routes/session/grouping/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/grouping/session.ts#L31-L97) | 31-97 |
| Activity summary text generation (`activitySummary`) | [`packages/tui/src/routes/session/activity-summary.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/activity-summary.ts#L22-L95) | 22-95 |
| Click-to-expand collapsed rows & thinking block rendering | [`packages/tui/src/routes/session/group-view.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/group-view.tsx#L133-L234) | 133-234 |
| Verbosity / Thinking settings definitions | [`packages/tui/src/component/dialog-config.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-config.tsx#L91-L126) | 91-126 |
| `Verbosity` cycle command & `high` auto-expand | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L284-L295) / [`1355-1415`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1355-L1415) | 284-295, 1355-1415 |
| TUI config schema (`session.verbosity`, etc.) | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L156-L191) | 156-191 |
| `cli.json` path, schema & legacy `tui.json` migration | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L31-L34) / [`schema.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/schema.ts#L4-L10) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/migrate.ts#L100-L116) | 31-34, 4-10, 100-116 |
| Default TUI keybind table (incl. `agent.cycle: shift+tab`) | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L41-L214) | 41-214 |
| Right sidebar wide-screen threshold (`> 120`) & content slots | [`packages/tui/src/component/session-frame.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/session-frame.tsx#L108-L132) / [`sidebar.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/sidebar.tsx#L69-L77) | 108-132, 69-77 |
| `!` Shell mode entry/exit & placeholder text | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1116-L1166) / [`1792-1800`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1792-L1800) | 1116-1166, 1792-1800 |
| `@` autocomplete (file line ranges / subagents / Skills / external refs) | [`packages/tui/src/component/prompt/autocomplete.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/autocomplete.tsx#L258-L288) / [`420-473`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/autocomplete.tsx#L420-L473) | 258-288, 420-473 |
| Built-in TUI slash commands (`/models`, `/settings`, `/update`, etc.) | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L793-L1210) | 793-1210 |
| Server-side `/goal` & `/automation` slash commands | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal.ts#L351-L390) / [`automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/automation.ts#L164-L179) | 351-390, 164-179 |
| Diff viewer keybindings & `/diff` entry point | [`packages/tui/src/feature-plugins/system/diff-viewer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/system/diff-viewer.tsx#L588-L774) / [`1316-1345`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/system/diff-viewer.tsx#L1316-L1345) | 588-774, 1316-1345 |

**Key Constants & Configuration**:
- `defaultVerbosity = "low"`: Default collapsed activity summary level introduced in v2.3.0+
- `LeaderDefault = "ctrl+x"`: Default Leader prefix key (`2000ms` timeout)
- `SchemaURL = "https://opencode.ai/v2/cli.json"`: JSON Schema URL for the v2 CLI/TUI config file

</details>
