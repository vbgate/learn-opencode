---
title: "Managing Sessions: Switch, Undo & Fork | OpenCode Tutorial"
subtitle: "Manage your conversations efficiently"
course: "OpenCode Practical Course"
stage: "Stage 2"
lesson: "2.2"
duration: "24 minutes"
practice: "20 minutes"
level: "Beginner"
description: "Learn OpenCode v2.5.1 session management: /new, /sessions, /rename, /undo, /export, opencode session export and import backups, and forking from any message."
tags:
  - "Sessions"
  - "Undo"
  - "Export"
  - "Import"
  - "Fork"
prerequisite:
  - "2.1 Interface and Basic Operations"
---

# Managing Sessions

> 💡 **TL;DR**: Use `/new` to start a session, `/sessions` to switch, `/rename` to name it, `/undo` to revert, and `/export` to export; for cross-machine backups, use `opencode session export` and `opencode session import`.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/2-daily/sessions-notes.mini.webp" 
     alt="Managing Sessions Study Notes" 
     data-zoom-src="/images/2-daily/sessions-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Create, switch, rename, and delete sessions
- Undo the AI's wrong moves, and get your last prompt back in the input box to edit and resend
- Export conversation transcripts in both Markdown and JSON formats
- Back up sessions to files via the CLI and restore them on another machine
- Fork a session to branch off a new conversation from right before any message
- Compact overly long conversation context

---

## Your Current Challenges

- Conversations grow so long that the AI starts mixing up context
- The AI edits the wrong code and you don't know how to roll it back
- You want to save an important conversation but don't know how to export it
- You switch to another computer and want to bring your previous sessions along and pick up where you left off
- You want to explore an alternative direction from a point in the chat without losing your current progress
- Your session list fills up with default titles and you can't find last week's thread

---

## When to Use This

- When you need to: juggle multiple unrelated tasks at once
- And you don't want: the AI to mix unrelated context together

---

## 🎒 Before You Start

> Make sure you have the following ready:

- [ ] Completed [2.1 Interface and Basic Operations](/en/2-daily/01-interface)
- [ ] An active conversation already open
- [ ] A Git repository if you want to practice "undoing file changes" (see Step 4 for why)

---

## Core Concepts
<AdInArticle />

### Why Multiple Sessions?

- **Context Isolation**: Use a different session for each task so the AI doesn't mix things up
- **Parallel Workflows**: Have the AI write code in one session while analyzing docs in another
- **History Preservation**: Keep important conversations around to revisit anytime

### Where Are Sessions Stored?

OpenCode stores sessions, messages, and related data in a single SQLite database. By default, it lives at:

```
~/.local/share/opencode/opencode.db
```

This directory is controlled by the `XDG_DATA_HOME` environment variable and defaults to `~/.local/share` when unset. If you're unsure, ask OpenCode directly:

```bash
# Print the full path to the database file
opencode debug paths db
```

::: details Path Notes
- The default database filename is `opencode.db`, and you can point to a different file with the `OPENCODE_DB` environment variable.
- Sessions remain scoped to their respective project directories. Both the TUI and Desktop connect to the same background service and database, so a session started in the TUI is immediately available in Desktop's session navigator (see [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app)).
- Upgrading from v1 requires no manual data migration: v2.5.1 reads and writes the same database file and automatically migrates sessions from the legacy tables on first launch.
- Do not edit the database file manually.
:::

### Lifecycle of a Session

Every session moves through the following stages:

```
Create → Active Chat → Compact (auto-triggered when context gets too long) → Archive or Delete
```

Most of the time you don't need to think about this—OpenCode handles it automatically. Just remember two things: long conversations are compacted automatically (see [5.20 Context Compaction](/en/5-advanced/20-compaction)), and sessions you no longer need can be deleted. Archived sessions are hidden from the TUI session list by default; CI scripts using `opencode run --archived` create sessions in this archived state.

### Session Management Commands Overview

| What You Want to Do | Command | Shortcut |
| --- | --- | --- |
| Start a new session | `/new` | <kbd>Ctrl</kbd>+<kbd>X</kbd> <kbd>N</kbd> |
| View and switch sessions | `/sessions` | <kbd>Ctrl</kbd>+<kbd>X</kbd> <kbd>L</kbd> |
| Open a recent session or project | `/open` | <kbd>Ctrl</kbd>+<kbd>O</kbd> |
| Rename the current session | `/rename <new title>` | <kbd>Ctrl</kbd>+<kbd>R</kbd> |
| Undo the last message | `/undo` | <kbd>Ctrl</kbd>+<kbd>X</kbd> <kbd>U</kbd> |
| Redo | `/redo` | <kbd>Ctrl</kbd>+<kbd>X</kbd> <kbd>R</kbd> |
| Compact context | `/compact` | <kbd>Ctrl</kbd>+<kbd>X</kbd> <kbd>C</kbd> |
| Export conversation | `/export` | <kbd>Ctrl</kbd>+<kbd>X</kbd> <kbd>X</kbd> |
| Fork session | `/fork` | None by default |
| Jump to a specific message | `/timeline` | <kbd>Ctrl</kbd>+<kbd>X</kbd> <kbd>G</kbd> |

In the table above, <kbd>Ctrl</kbd>+<kbd>X</kbd> is the Leader key: press and release it first, then press the second key. `/sessions` can also be invoked as `/resume` or `/continue`.

::: info v1 Command Migration Notice
The top-level v1 commands `opencode export` and `opencode import` have been merged into the session subcommand in v2.5.1, written as `opencode session export` and `opencode session import`. There are no `session rename` or `session fork` on the command line—renaming and forking are done in the TUI. For the full mapping, see [CLI Command Reference](/en/appendix/cli) and [Migration Guide](/en/appendix/migration).
:::

---

## Follow Along

### Step 1: Start a New Session

**Why**
Starting a fresh session for each new task keeps earlier context from leaking in.

Action: Type `/new`, select it from the autocomplete menu, and press <kbd>Enter</kbd>.

Or use the shortcut: press <kbd>Ctrl</kbd>+<kbd>X</kbd>, release, then press <kbd>N</kbd>.

**You should see**: The interface returns to the starting state of a new session, with an empty input box. The session you were just in isn't deleted—you've simply switched away from it.

### Step 2: Name Your Session

**Why**
Unnamed sessions either get an auto-generated title or `New session - <timestamp>`, which quickly becomes hard to tell apart once you have several threads. Give yours a name you'll recognize.

Send a quick message in the new session, then enter:

```
/rename Refactor Practice
```

**You should see**: Open `/sessions` and the title of this session has changed to "Refactor Practice".

To edit the title interactively, press <kbd>Ctrl</kbd>+<kbd>R</kbd>: a Rename session input dialog pops up prefilled with the current title. Edit it and press <kbd>Enter</kbd> to confirm.

::: tip 💡 `/new` Takes No Title
In v2.5.1, `/new` does not accept arguments, so you can't name a session through it. Always use `/rename` to set a title.
:::

::: warning ⚠️ Don't Leave `/rename` Blank
Running `/rename` with no argument does not open the input dialog—it tells OpenCode to regenerate an automatic title, overwriting any custom name you set. That said, it's a handy shortcut when you actually want a fresh auto-generated title.
:::

### Step 3: View and Switch Sessions

**Why**
With several sessions open at once, you need to know how to find your way back to them.

Type `/sessions`, or press <kbd>Ctrl</kbd>+<kbd>X</kbd> followed by <kbd>L</kbd>.

**You should see** (illustrative): A list titled Sessions, showing only the sessions of the current directory by default. Pinned sessions sit at the top (Pinned), and the rest are grouped by update date (Today, specific dates).

```
┌──────────────────────────────────────────────────────────────┐
│ Sessions for my-project                                      │
│ Search sessions in my-project                                │
│                                                              │
│  Pinned                                                      │
│   Refactor Practice                                ses_…a1b2 │
│  Today                                                       │
│  ▸ Add user API                                    ses_…c3d4 │
│    Fix login bug                                   ses_…e5f6 │
│                                                              │
│  pin/unpin ctrl+f    rename ctrl+r    delete ctrl+d          │
│                           all projects ctrl+a                │
└──────────────────────────────────────────────────────────────┘
```

Actions inside the list:

| Key | Action |
| --- | --- |
| Start typing | Filter by title; paste a full session ID to jump straight to it |
| <kbd>↑</kbd> <kbd>↓</kbd> then <kbd>Enter</kbd> | Switch to the selected session |
| <kbd>Ctrl</kbd>+<kbd>A</kbd> | Toggle between "current directory" and "all projects" |
| <kbd>Ctrl</kbd>+<kbd>R</kbd> | Rename the selected session |
| <kbd>Ctrl</kbd>+<kbd>F</kbd> | Pin or unpin (not available when tabs are enabled) |
| <kbd>Ctrl</kbd>+<kbd>D</kbd> | Delete (press twice to confirm) |
| <kbd>Esc</kbd> | Close the list |

When tabs are enabled, you can also cycle through open tabs with <kbd>Ctrl</kbd>+<kbd>Tab</kbd> and <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Tab</kbd>, or reopen the most recently closed tab with <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>T</kbd>.

### Step 4: Undo the Last Message

**Why**
AI makes mistakes. Undoing rolls the conversation back and puts your previous prompt right back into the input box so you can tweak it.

::: warning ⚠️ Prerequisites
Reverting **file changes** with `/undo` requires your project to be a **Git repository**, because restoration relies on Git snapshots. Conversation history itself has no such requirement.

| Project Type | Revert File Changes | Roll Back Conversation History |
| --- | --- | --- |
| Git project | ✅ | ✅ |
| Non-Git project | ❌ | ✅ |

Run the test below inside a Git repository. If the current directory isn't one yet, run `git init` first.
:::

First, ask the AI to perform an action (such as creating a file):

```
Create a test.txt file containing "hello"
```

Once it finishes, run `/undo` (or press <kbd>Ctrl</kbd>+<kbd>X</kbd> then <kbd>U</kbd>).

`/undo` does three things:

1. Locates the last message you sent and places its text back into the input box so you can edit and resend it
2. Interrupts any task currently running
3. Rolls the session back to the state before that message; in a Git project, any file edits the AI made after that point are reverted as well

**You should see** (Git project): `test.txt` is deleted and your workspace returns to its prior state; your previous prompt reappears in the input box.

**You should see** (Non-Git project): The conversation rolls back and your prompt returns to the input box, while file changes remain on disk.

After undoing, run `/redo` (or press <kbd>Ctrl</kbd>+<kbd>X</kbd> then <kbd>R</kbd>) to redo: files are restored to their pre-undo state, and the prompt placed back into the input box is cleared. If there is nothing left to undo, OpenCode displays `Nothing to undo`.

### Step 5: Compact Long Context

**Why**
Long conversations consume tokens; compacting saves cost.

Run `/compact` (or press <kbd>Ctrl</kbd>+<kbd>X</kbd> then <kbd>C</kbd>).

**You should see**: The AI summarizes the conversation so far and clears out older messages.

### Step 6: Export Conversation History

**Why**
Save important conversations for later reference, or to send to others.

Run `/export` (or press <kbd>Ctrl</kbd>+<kbd>X</kbd> then <kbd>X</kbd>).

**You should see**: The Export session dialog with the following options:

| Option | Values | Description |
| --- | --- | --- |
| Format | `markdown` / `json` | Export format (defaults to `markdown`) |
| Location | `project` / `temp` | Save to the current directory or the system temp directory |
| Thinking (`markdown` only) | `include` / `exclude` | Whether to include the AI's reasoning process |
| Tools (`markdown` only) | `include` / `exclude` | Whether to include tool calls |
| Sanitize (`json` only) | `on` / `off` | Sanitization: mask sensitive content in the conversation and files |

Use <kbd>↑</kbd> <kbd>↓</kbd> to select a row, and <kbd>←</kbd> <kbd>→</kbd> or Space to toggle values. Press <kbd>Enter</kbd> to save to disk, or press <kbd>c</kbd> to copy to the clipboard.

Once saved, you'll see Session exported, followed by the file path: `session-<random>.md` or `session-<random>.json`. A Markdown export starts with the session title, Session ID, and creation/update timestamps, with the body split into `## User` and `## Assistant` sections.

### Step 7: Export and Import Sessions via the CLI

**Why**
`/export` requires clicking through the TUI. For scripted backups, or for restoring sessions on another machine, the command line is far more convenient. In v2.5.1, both commands live under `opencode session`.

**Export**:

```bash
# Find the session ID first: three columns (ID, title, updated time), no header row
opencode session list -n 5

# You'll see (columns are actually tab-separated, shown here with spaces; the time format follows your system locale):
# ses_7Kd2Qx…  Fix login bug  2026/12/13 14:30:12
# ses_9Qm4Zt…  Add user API   2026/12/12 09:05:41

# Export a specific session and redirect to a file
opencode session export ses_7Kd2Qx… > backup.json

# Export with sensitive data redacted (safe to share)
opencode session export ses_7Kd2Qx… --sanitize > backup-sanitized.json

# Omit the ID in an interactive terminal to pick from a list
opencode session export > backup.json
```

In an interactive terminal, `opencode session list` opens in a pager—press <kbd>q</kbd> to exit. Passing `-n` or `--format json` prints directly to stdout instead.

**Import**:

```bash
# Import from a file into the current directory
opencode session import backup.json

# Import into a specific directory
opencode session import backup.json --directory ~/projects/myapp

# You can also pass a URL pointing to an exported JSON file
opencode session import https://example.com/backup.json
```

**You should see**: `Imported session: ses_…`. Return to the TUI and run `/sessions` to find it.

A few things to note:

- The import endpoint accepts transcripts exported by earlier versions (documented as "Accepts transcripts exported by earlier releases").
- Seeing `Session already exists` simply means the session was already imported—it is not an error.
- Session sharing has been removed in v2.5.1: `/share` is gone, and legacy `opncd.ai` share links can no longer be imported. To share a conversation, export it to a file and send the file instead.

### Step 8: Delete Sessions and Launch Directly into a Session

**Why**
Unused sessions take up space in the list; for the ones you use often, you want them to open as soon as you start up.

Use the CLI to delete a session along with all of its child sessions:

```bash
opencode session delete ses_7Kd2Qx…
# You'll see: Session ses_7Kd2Qx… deleted
```

Specify a session the next time you start up:

```bash
# Continue the most recent session in the current directory
opencode -c

# Open a specific session; if the ID doesn't exist, creates a new session with that ID
opencode -s ses_7Kd2Qx…

# After startup, automatically send this message to the AI (only once)
opencode --prompt "Continue the refactoring from last time"
```

Two caveats: the TUI `opencode` command does not accept `--fork`—use `/fork` inside the TUI instead. If you want to fork before continuing, use `opencode run -c --fork "..."` or `opencode mini -c --fork`.

### Step 9: Fork a Session

**Why**
Sometimes you want to branch off from a specific point in a conversation to test an alternative approach without disturbing the original thread. That's exactly what Fork does.

Type `/fork`.

**You should see** (illustrative): The Fork session list. The first entry is Full session, which copies the entire history; below it are each of the messages you sent, newest first, with the send time on the right. Pick one, and the new session keeps only the history **before** that message.

```
┌──────────────────────────────────────────────────────────────┐
│ Fork session                                                 │
│                                                              │
│  Full session                                                │
│  Add an export button                                  14:20 │
│  Refactor the date utility functions                   11:05 │
│  Walk through the structure of this module             10:02 │
└──────────────────────────────────────────────────────────────┘
```

Press <kbd>Enter</kbd> on your choice—OpenCode switches to the new session and shows `Forked session`. When you fork from a specific message, that message's text is placed into the new session's input box so you can revise and resend it. The original session remains untouched.

The new session is titled `Original Title (fork #1)`; forking a forked session produces `(fork #2)`, and so on.

You can also fork via `/timeline`: select a message in the timeline and press Enter to open Message Actions, which includes Fork.

`/fork` has no default keyboard shortcut. To bind one, edit `~/.config/opencode/cli.json`:

```json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "keybinds": {
    "session.fork": "<leader>k"
  }
}
```

Save the file and reopen the TUI—now pressing <kbd>Ctrl</kbd>+<kbd>X</kbd> then <kbd>K</kbd> opens Fork. `k` is unbound by default, so you can swap in another key. Don't use `<leader>f`: in v2.5.1 it is bound by default to in-session search (`session.find`, an experimental feature that is off by default). All TUI configuration belongs in `cli.json`, not `opencode.json`—see the [Keyboard Shortcuts Reference](/en/appendix/keybinds) for more.

---

## Checkpoint ✅

> Verify every item before moving on

- [ ] `/new` starts a new session
- [ ] `/rename <title>` renames the current session
- [ ] `/sessions` opens the session list and lets you switch sessions
- [ ] `/undo` rolls back the conversation (and reverts files in a Git project)
- [ ] `/export` exports in both Markdown and JSON formats
- [ ] `opencode session export` exports JSON and `opencode session import` restores it
- [ ] `/fork` branches a new session from a chosen message

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Files weren't reverted after `/undo` | Current directory is not a Git repository | Switch to a Git project, or run `git init` first |
| `/undo` says `Nothing to undo` | You haven't sent any messages in this session yet | Send a message first before undoing |
| `/undo` rolled back chat, but files remain | Non-Git projects have no snapshots to restore files | Expected behavior—only conversation history is rolled back |
| Too many sessions to find the right one | Default titles all look alike | Name sessions with `/rename <title>`; when tabs are off, pin key sessions with <kbd>Ctrl</kbd>+<kbd>F</kbd> in `/sessions` |
| `/new <title>` doesn't name the session | In v2.5.1, `/new` takes no arguments; trailing text isn't treated as a title and pressing Enter may send the whole line to the AI as a regular message | Run `/new` first, then `/rename <title>` |
| Custom title got overwritten by an auto-generated one | Pressing Enter on bare `/rename` asks the AI to regenerate the title | Press <kbd>Ctrl</kbd>+<kbd>R</kbd> to edit the title manually |
| `--prompt` sent the message immediately on launch | `--prompt` automatically submits its text once | Omit `--prompt` and type into the TUI if you want to edit before sending |
| Can't find `/share` | Session sharing was removed in v2.5.1 | Export with `/export` or `opencode session export` and share the file |
| Importing an old share link fails | The sharing service is retired; `session import` only accepts exported JSON | Ask the sender to export with `opencode session export` and send the file |
| `opencode session import` fails | The file is not an exported JSON transcript | Only import files created by `opencode session export` (or exports from earlier releases) |
| Import prints `Session already exists` | That session was already imported | Not an error—just use the existing session |
| Important details disappeared after `/compact` | Compaction discards detailed earlier turns | Back up critical conversations with `/export` first |
| CI runs flood the TUI session list | Every run creates a new session | Pass `--archived` to `opencode run` so sessions are created archived (`opencode session list` still shows them) |
| `opencode session export` errors asking for an ID | The terminal is non-interactive, so no picker can be shown | Pass the session ID explicitly on the command line |

---

## Lesson Summary

You learned how to:

1. Start new sessions with `/new` and name them with `/rename <title>`
2. Switch, rename, pin, and delete sessions from `/sessions`
3. Undo and redo with `/undo` and `/redo` (file restoration requires a Git repository)
4. Compact context with `/compact`
5. Export transcripts with `/export` (Markdown or JSON)
6. Back up and restore sessions with `opencode session export` and `opencode session import` (JSON)
7. Reopen sessions directly on launch with `opencode -c` and `opencode -s <id>`
8. Branch off a new conversation from before any message using `/fork`

---

## Next Lesson Preview

> Up next: **[2.3 Essential Keyboard Shortcuts](/en/2-daily/03-shortcuts)**.
>
> You'll learn:
> - How the Leader key works (<kbd>Ctrl</kbd>+<kbd>X</kbd> prefix)
> - The 15 most practical shortcuts
> - Readline-style shortcuts built for developers

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Feature | File Path | Lines |
| --- | --- | --- |
| Default Leader key binding | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L41-L46) | 41-46 |
| Default session keybinds: export, new, list, rename, delete, compact | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L106-L132) | 106-132 |
| Keybinds for pin, tab switching, undo, and redo | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L113-L120) | 113-120, 144, 197-198 |
| `session.share` and `session.unshare` marked removed | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L127-L129) | 127-129 |
| Definitions of `/sessions` (aliases `resume`, `continue`), `/new`, `/open` | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L792-L868) | 792-868 |
| `/rename`, `/timeline`, `/fork`, `/compact`, `/undo`, `/redo` | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1230-L1354) | 1230-1354 |
| Bare `/rename` regenerates automatic title (`title.generate`) | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1236-L1243) | 1236-1243 |
| `title.generate` clears the title so the server regenerates it | [`packages/tui/src/context/data.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/context/data.tsx#L53-L57) | 53-57 |
| Slash command argument parsing (returns empty string when omitted) | [`packages/tui/src/prompt/parse.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/prompt/parse.ts#L18-L26) | 18-26 |
| `/export`: export options, filename, and save location | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1537-L1580) | 1537-1580 |
| Markdown format for exported transcripts | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L3981-L4011) | 3981-4011 |
| Export options dialog (Format, Location, Thinking, Tools, Sanitize) | [`packages/tui/src/ui/dialog-export-options.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/ui/dialog-export-options.tsx#L39-L137) | 39-137 |
| Export result dialog | [`packages/tui/src/ui/dialog-export-result.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/ui/dialog-export-result.tsx#L9-L79) | 9-79 |
| Session list: filtering, `Ctrl+A` scope toggle, pinning, double-press delete, rename | [`packages/tui/src/component/dialog-session-list.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-session-list.tsx#L163-L329) | 163-329 |
| Rename session input dialog | [`packages/tui/src/component/dialog-session-rename.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-session-rename.tsx#L7-L37) | 7-37 |
| Fork dialog: Full session vs. per-message fork | [`packages/tui/src/routes/session/dialog-fork.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/dialog-fork.tsx#L13-L87) | 13-87 |
| Timeline list: selecting a message opens Message Actions | [`packages/tui/src/routes/session/dialog-timeline.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/dialog-timeline.tsx#L8-L43) | 8-43 |
| Fork and Revert inside Message Actions | [`packages/tui/src/routes/session/dialog-message.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/dialog-message.tsx#L34-L85) | 34-49, 76-85 |
| Message Actions menu | [`packages/tui/src/routes/session/dialog-message.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/dialog-message.tsx#L13-L89) | 13-89 |
| Forked session title suffix `(fork #N)` | [`packages/core/src/session/projector.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/projector.ts#L79-L84) | 79-84, 183-196 |
| Fork boundary calculation and event emission | [`packages/core/src/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session.ts#L365-L417) | 365-417 |
| Undo: rolling back messages and restoring files | [`packages/core/src/session/revert.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/revert.ts#L22-L76) | 22-76 |
| Snapshots require a Git repository | [`packages/core/src/snapshot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/snapshot.ts#L102-L117) | 102-117, 131 |
| `session` subcommands: `list`, `delete`, `export`, `import` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L472-L521) | 472-521 |
| `opencode session list` output format and pager | [`packages/cli/src/commands/handlers/session/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/list.ts#L10-L106) | 10-106 |
| `opencode session export` | [`packages/cli/src/commands/handlers/session/export.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/export.ts#L11-L84) | 11-84 |
| `opencode session import` | [`packages/cli/src/commands/handlers/session/import.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/import.ts#L11-L59) | 11-59 |
| `opencode session delete` | [`packages/cli/src/commands/handlers/session/delete.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/delete.ts#L10-L20) | 10-20 |
| Launch flags `-c`, `-s`, `-p` (no `--fork`) | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L73-L93) | 73-93 |
| `-s` creates a new session with the given ID if missing | [`packages/cli/src/commands/handlers/default.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/default.ts#L66-L74) | 66-74, 128-134 |
| `--prompt` populates the input box and auto-submits once | [`packages/tui/src/routes/home.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/home.tsx#L71-L82) | 71-82 |
| `--fork` on `run` and `mini` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L384-L471) | 398-401, 438-441 |
| `--fork` forks before continuing a session | [`packages/cli/src/session-target.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/session-target.ts#L98-L133) | 98-133 |
| Database filename and `OPENCODE_DB` | [`packages/cli/src/database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/database-path.ts#L4-L13) | 4-13 |
| Data directory follows `XDG_DATA_HOME` | [`packages/util/src/global-roots.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/global-roots.ts#L4-L18) | 4-18 |
| `opencode debug paths` output | [`packages/cli/src/commands/handlers/debug/paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) | 8-23 |
| Database WAL mode and file permissions | [`packages/core/src/database/database.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/database/database.ts#L35-L53) | 35-53, 86-99 |
| Automatic session migration from legacy tables | [`packages/core/src/database/v1-migration.bun.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/database/v1-migration.bun.ts#L512-L529) | 512-529, 541-575, 1229-1234 |
| TUI config file `cli.json` and schema path | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L26-L34) | 26-34 |
| Schema URL for `cli.json` | [`packages/cli/src/config/schema.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/schema.ts#L4-L9) | 4-9 |
| Legacy `tui.json` migration renaming `session_fork` to `session.fork` | [`packages/cli/src/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/migrate.ts#L100-L116) | 100-116, 160-182 |
| Desktop reuses the same background service | [`packages/desktop/src/main/service/background-service.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/desktop/src/main/service/background-service.ts#L76-L94) | 76-94 |
| Desktop Archive session command | [`packages/app/src/session/commands/use-session-commands.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/commands/use-session-commands.tsx#L359-L391) | 359-391, 608-615 |
| Archived sessions hidden from TUI session list | [`packages/tui/src/component/dialog-session-list.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-session-list.tsx#L64-L88) | 64-88, 112 |
| `opencode run --archived` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L462-L467) | 462-467 |
| HTTP endpoints for rename, archive, and fork | [`packages/protocol/src/groups/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/session.ts#L303-L316) | 303-316, 346-359 |

</details>
