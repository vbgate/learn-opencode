---
title: "Slash Commands Cheatsheet"
description: "Master all 43 OpenCode v2 built-in slash commands: aliases, default keybinds, v1 removals and renames, Mini/Desktop differences, and custom command setup."
---

# Slash Commands Cheatsheet

> Type `/` at the start of the input box to trigger the command autocomplete menu, or press `Ctrl+P` to open the command palette (aligned with OpenCode `v2.5.1`)

---

## 📝 Course Notes

Key takeaways from this reference:

<img src="/images/appendix/commands-notes.mini.webp"
     alt="Slash Commands Cheatsheet Study Notes"
     data-zoom-src="/images/appendix/commands-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## Usage Notes and Core Rules

- **Where it triggers**: The slash command autocomplete menu appears only when `/` is typed at the **very start** of the input box; autocomplete fuzzy-matches on command names, aliases, and English descriptions.
- **Two kinds of slash commands**:
  - **TUI client commands (39)**: Executed locally in the terminal (opening dialogs, changing settings, exporting, and so on). They can't be queued with `<leader>Enter`, and they can't be overridden by server-side custom commands.
  - **Core server commands (4 built-ins + MCP prompts + custom commands)**: Sent to the server for execution. They can be added to the send queue with `<leader>Enter` and work across the TUI, Mini, Desktop, and the HTTP API.
- **6 commands have built-in aliases**: `/sessions` (`/resume`, `/continue`), `/open` (`/projects`, `/project`), `/variants` (`/thinking`, `/effort`), `/connect` (`/login`, `/auth`), `/pair` (`/web`), and `/exit` (`/quit`, `/q`). None of the other built-in commands have short aliases (for example, switching themes requires the plural `/themes`).
- **Exit words without a slash**: Typing `exit`, `quit`, or `:q` in the TUI input box and pressing Enter also exits OpenCode directly.

> `<leader>` in the tables below defaults to `Ctrl+X` (press `Ctrl+X`, release all keys, then press the next key). A default shortcut of "None" means the command is unbound by default in `cli.json` (`"none"`) or has no dedicated key of its own; for the complete key list, see the [Keyboard Shortcuts Reference](/en/appendix/keybinds).

---

## Built-in Slash Commands by Category

### 1. Session Management and History (13)

| Command | Aliases | Default Shortcut | Scope | Description |
| --- | --- | --- | --- | --- |
| `/new` | None | `<leader>n` | Global | Create a new session and switch to the home screen (open session tabs are kept) |
| `/clear` | None | None | Global | Close the current session tab and return to the home screen (a standalone v2 command) |
| `/sessions` | `/resume`, `/continue` | `<leader>l` | Global | Open the session list, with search, switching, pinning, renaming, and deletion |
| `/open` | `/projects`, `/project` | `Ctrl+O` | Global | Open recent sessions, or switch projects and Worktrees |
| `/rename [new title]` | None | `Ctrl+R` | In session | Change the current session's title; pressing Enter without an argument regenerates an automatic title |
| `/fork` | None | None | In session | Fork a new session from the whole session, or from just before a specific historical message |
| `/timeline` | None | `<leader>g` | In session | Open the message timeline for jumping to a message; a selected message can then be forked or reverted |
| `/undo` | None | `<leader>u` | In session | Put the previous user message back into the input box, also restoring file changes when in a Git repository |
| `/redo` | None | `<leader>r` | In session (when a redo is available) | Restore the message just undone along with its associated files |
| `/compact` | None | `<leader>c` | In session | Manually compact the context history to free up window space |
| `/copy` | None | `<leader>y` | In session | Copy the last assistant text reply to the clipboard |
| `/export` | None | `<leader>x` | In session | Open the export dialog, supporting Markdown / JSON saved to disk or copied to the clipboard |
| `/find` | None | `<leader>f`, `Cmd+F` | In session (experimental) | Find text within the session; requires enabling `experimental["session-find"]: true` in `cli.json` |

### 2. Models, Agents, Skills, and MCP (7)

| Command | Aliases | Default Shortcut | Scope | Description |
| --- | --- | --- | --- | --- |
| `/models` | None | `<leader>m` | Global | Open the model picker (inside the dialog, `Ctrl+A` switches provider, `Ctrl+F` toggles favorite, `Ctrl+U` shows usage) |
| `/variants` | `/thinking`, `/effort` | None (`Ctrl+T` cycles) | Global | Open the list of reasoning variants / thinking effort levels for the current model |
| `/agents` | None | `<leader>a` | Global | Open the Agent list (cycling primary Agents is `Shift+Tab`) |
| `/skills` | None | None | Input box | Open the Skill picker; the selected one is inserted into the input box as an `@<skill>` reference |
| `/mcps` | None | None | Global | View and manage MCP servers (connect, OAuth authentication, enable/disable) |
| `/connect` | `/login`, `/auth` | None | Global | Connect or log in to model providers and integrations; credentials are stored in the local SQLite database |
| `/usage` | None | None | Global | View quotas and usage limits for connected providers and models |

### 3. Workspace, Editor, Side Questions, and Diff (6)

| Command | Aliases | Default Shortcut | Scope | Description |
| --- | --- | --- | --- | --- |
| `/cd <directory>` | None | None | Input box | Change the working directory (supports directory completion and `~`); on the home screen it changes the new session's location, and inside a session it moves the current session's directory |
| `/worktrees` | None | None | Input box | Open the workspace / Git Worktree manager to switch directories or create a new Worktree |
| `/editor` | None | `<leader>e` | Input box | Open an external editor (checking `$VISUAL` → `$EDITOR` in that order) to compose long prompts |
| `/diff` | None | None | Global (built-in plugin) | Open or close the Diff Viewer to review code changes |
| `/btw [question]` | `/side` (since `v2.7.0`) | None | In session (built-in plugin) | Ask a one-off side question based on the current session context, without writing to history or calling tools (turns into follow-up side threads with the `side_threads` experiment) |
| `/terminal` | None | None (the panel is `<leader>t`) | In session (when persistent PTY is supported) | Create a new persistent terminal in the right-hand panel of the current session |

### 4. Appearance, System, and Service Management (13)

| Command | Aliases | Default Shortcut | Scope | Description |
| --- | --- | --- | --- | --- |
| `/themes` | None | None | Global | Preview and switch TUI themes live (34 built-in static themes + the adaptive `system` theme) |
| `/settings` | None | None | Global | Open the TUI settings panel to change themes, scrolling, Diff, and experimental toggles, writing them to `cli.json` |
| `/status` | None | `<leader>s` | Global | View the MCP server connection status for the current directory |
| `/stats` | None | None | Global (built-in plugin) | Open the full-screen usage statistics view (same as the CLI's `opencode stats`) |
| `/plugins` | None | None | Global (built-in plugin) | Open the plugin manager to view server and TUI plugin status and updates |
| `/pair` | `/web` | None | Global | Generate a one-time pairing link and QR code valid for 5 minutes, for connecting a browser or app |
| `/reload` | None | None | Global | Reload the server-side configuration for the current directory (same as the CLI's `opencode reload`) |
| `/restart` | None | None | When connected to the managed background service | Restart the local managed background service and reconnect automatically (not shown in `--server` / `--standalone` modes) |
| `/update` | None | None | When the built-in updater is enabled | Check for and install new OpenCode versions |
| `/highlights` | None | None | When the build includes release highlights | Open the dialog describing the current version's release highlights |
| `/debug` | None | None | Global | View and copy troubleshooting info such as version, OS, terminal, session ID, and current model in one click |
| `/help` | None | None | Global | Show the help dialog (hinting that `Ctrl+P` opens the command palette) |
| `/exit` | `/quit`, `/q` | `Ctrl+C`, `Ctrl+D`, `<leader>q` | Global | Exit the OpenCode TUI |

### 5. Core Built-in Server Commands and MCP Prompts (4 + dynamic)

The following commands are registered on the server (`packages/core`). They can be invoked from the TUI, Mini, and Desktop alike, and accept arguments appended after the command:

| Command | Argument Format | Condition | Description |
| --- | --- | --- | --- |
| `/init` | `/init [focus or constraints]` | Global | Guided analysis of the project configuration and entry-point code to create or update the repository's `AGENTS.md` |
| `/review` | `/review [commit\|branch\|pr]` | Global | Code review; with no argument it reviews uncommitted changes by default, and you can also pass a commit, branch, or PR |
| `/goal` | `/goal <objective>` / `pause` / `resume` / `clear` | Global | Goal-driven loop mode that keeps advancing automatically with a Reviewer signing off (see [3.4 Goal-Driven Execution](/en/3-workflow/04-goal-mode)) |
| `/automation` | `/automation [requirements]` | Not in a sandbox and `automations` not set to `false` | Create, list, pause, resume, or delete scheduled / Cron / MCP event automation tasks for the current project (see [3.5 Automations](/en/3-workflow/05-automations)) |
| `/<server>:<prompt>` | `/<server>:<prompt> [args...]` | Connected to an MCP server that exposes prompts | Prompts declared by MCP servers are automatically registered as slash commands, with arguments passed in declaration order (see [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics)) |

---

<AdInArticle />

## v1 → v2.5.1: Removed and Renamed Commands

If you're used to v1 command syntax, note the following changes:

| v1 Syntax / Assumption | v2.5.1 Status | What to Use Instead |
| --- | --- | --- |
| `/share` | Removed (public-link sharing has been shut down) | Use `/export`, the CLI's `opencode session export/import`, or `/pair` instead (see [5.16 Session Sharing & Export](/en/5-advanced/16-share)) |
| `/unshare` | Removed | Nothing to do—local sessions never generate public links |
| `/theme` | Does not exist | Use the plural **`/themes`** (see [5.6a Theme System](/en/5-advanced/06a-themes)) |
| `/summarize` | Removed (no longer an alias) | Use **`/compact`** directly |
| `/details` | Removed | Adjust `Verbosity` and tool call grouping via `/settings` or the command palette |
| `/clear` (once an alias of `/new`) | Promoted to a standalone command, `session.clear` | `/new` keeps existing tabs; `/clear` closes the current tab first, then returns to the home screen |
| `"command"` / `"subtask"` in `opencode.json` | Still migrated for compatibility, but no longer the preferred key names | Use the plural **`"commands"`** and **`"subagent"`** |

---

## Key Points for High-Frequency Commands

### `/new` and `/clear`

- `/new` (`<leader>n`) switches the interface back to the new-session home screen; existing sessions and open tabs are all kept and not deleted.
- `/clear` closes the current session tab first, then returns to the home screen.
- Note that `/new` **does not accept a title argument**; to name a session, use `/rename <new title>`.

### `/rename`

```text
/rename Refactor the auth middleware
```

- Entering it with an argument immediately renames the current session to the given title.
- **Common pitfall**: Pressing Enter on `/rename` alone, with no argument, doesn't open the input dialog—it triggers regenerating an automatic title (overwriting your hand-written one). To get the input dialog and edit the title manually, press `Ctrl+R`.

### `/connect` (aliases `/login`, `/auth`)

Interactively connect model providers, OpenCode Console, or other integration services. Connections take effect immediately, with no need to restart OpenCode.

> **v2 storage change**: Credentials are no longer written to the legacy `~/.local/share/opencode/auth.json`; the server now stores them uniformly in the local SQLite database (`~/.local/share/opencode/opencode.db`). Use `opencode auth list` to view authenticated integrations; for the full list, see the [Model Provider List](/en/appendix/providers).

### `/undo` and `/redo`

- `/undo` (`<leader>u`) interrupts any running task, puts the last prompt you sent back into the input box for editing, and reverts the session to just before that message.
- If the current project is a **Git repository** and `snapshots` hasn't been disabled in the main config, files the AI modified after that message are restored as well; in non-Git directories only the conversation history is reverted, not files.
- `/redo` (`<leader>r`) restores the message and file changes just undone. For a detailed walkthrough, see [2.2 Managing Sessions](/en/2-daily/02-sessions).

### `/export` and `/copy`

- `/export` (`<leader>x`) opens the options dialog, where you can choose the `markdown` or `json` format, the save location (current directory or temp directory), and whether to include `Thinking` / `Tools` (Markdown) or enable `Sanitize` redaction (JSON); press `Enter` to save the file, or `c` to copy straight to the clipboard. See [5.16 Session Sharing & Export](/en/5-advanced/16-share).
- `/copy` (`<leader>y`) copies the last assistant text reply directly.

### `/btw` (alias `/side`)

```text
/btw For the function you just changed, what does it return if passed an empty array?
```

Use `/btw` (or `/side` since `v2.7.0`) when you want to ask a quick side question related to the current context without polluting the main conversation history or letting the model call tools and modify files. Running it without an argument opens an input dialog. The answer is shown in a dialog and doesn't remain in the session record after you close it. In `v2.7.0`, `/usage` also replaces the deprecated `model.dialog.usage` keybind (`ctrl+u`).

### `/editor`

Type `/editor` or press `<leader>e`, and OpenCode opens an external editor to edit the current input box draft, checking **`$VISUAL` → `$EDITOR`** in that order:

```bash
export VISUAL="code --wait"   # VS Code (GUI editors must add --wait)
export EDITOR="vim"           # Vim
```

### `/init`, `/review`, `/goal`, and `/automation`

- `/init`: Scans the build, test, and CI setup along with existing rule files (such as `AGENTS.md`, `CLAUDE.md`), and creates or concisely updates the `AGENTS.md` in the project root; you can append focus requirements after it (for example `/init focus on the monorepo's package dependency rules`). See [3.3 Project Initialization](/en/3-workflow/03-init).
- `/review`: With no argument, reviews the current uncommitted Git changes (including staged, unstaged, and untracked files); you can also specify a commit, branch, or PR, for example `/review HEAD~1` or `/review main`.
- `/goal`: Sets a clear goal and lets the Agent advance autonomously over multiple rounds with the built-in Reviewer signing off; it runs at most 50 rounds and pauses automatically after 3 consecutive rounds without progress. While it's running, control it with `/goal pause`, `/goal resume`, and `/goal clear`. See [3.4 Goal-Driven Execution & Background Concurrency](/en/3-workflow/04-goal-mode).
- `/automation`: With no argument, lists the current project's automation tasks; with a natural-language request (such as `/automation check dependencies for security updates every day at 9 a.m.`) it creates or manages scheduled / Cron / MCP event automation tasks. See [3.5 Automations](/en/3-workflow/05-automations).

---

## Slash Command Differences in Mini and Desktop

Core built-in commands (`/init`, `/review`, `/goal`, `/automation`), MCP prompts, and your custom commands stay consistent across all clients, but each frontend's local slash commands differ slightly:

| Client | Local Built-in Slash Commands | Differences to Watch For |
| --- | --- | --- |
| **TUI** (`opencode`) | The full set of 39 local commands (see the tables above) | List-style commands are mostly plural: `/models`, `/agents`, `/mcps`, `/themes`, `/variants`, `/skills`, `/worktrees` |
| **Mini** (`opencode mini`) | `/new`, `/compact`, `/editor`, `/settings`, `/exit`, `/quit`, `/q` | A minimal interface; to switch models/Agents or view status, use the `Ctrl+P` command palette or shortcuts |
| **Desktop / Web** | `/new`, `/open`, `/rename`, `/undo`, `/redo`, `/compact`, `/fork`, `/export`, `/model`, `/agent`, `/usage`, `/connect`, `/mcp`, `/reload`, `/btw`, `/terminal` (`/fast` and `/speed` appear dynamically depending on the model or toggles; `/secret` was removed with `env_secrets` in `v2.6.7`) | Note the singular vs. plural difference from the TUI: Desktop uses singular **`/model`**, **`/agent`**, **`/mcp`**; in Desktop, `/open` is for quickly opening project files (`Cmd+P` / `Ctrl+P`). For full desktop usage, see [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app) |

---

## Custom Slash Commands

Beyond the built-in commands, you can create your own slash commands per project or globally. For a detailed hands-on guide, see [5.4 Slash Commands](/en/5-advanced/04-commands).

### Method 1: Markdown Files (Recommended)

OpenCode automatically scans `command/**/*.md` and `commands/**/*.md` in the following directories (both the singular and plural directory names are supported, as are nested subdirectories):

```text
Project level (scans upward from the current directory): .opencode/command/**/*.md or .opencode/commands/**/*.md
Global level: ~/.config/opencode/command/**/*.md or ~/.config/opencode/commands/**/*.md
System level: command/ or commands/ under /etc/opencode/ (Linux), /Library/Application Support/opencode/ (macOS), or C:\ProgramData\opencode\ (Windows)
```

Subdirectory paths are automatically turned into command names; for example, `.opencode/commands/git/commit.md` maps to `/git/commit`.

**Example: creating `.opencode/commands/check-pr.md`**:

```markdown
---
description: "Review the code quality and edge cases of the specified files"
agent: "plan"
model: "anthropic/claude-sonnet-4-6#high"
subagent: true
---

Focus on reviewing the following targets and list potential bugs, edge cases, and maintainability risks:

$ARGUMENTS
```

How to invoke it:

```text
/check-pr @src/auth/callback.ts Focus on the timeout and retry logic
```

### Method 2: `opencode.json` Configuration

Use the **`commands`** field at the top level of `opencode.json` or `opencode.jsonc` (the plural form is recommended in v2; the legacy singular `"command"` is still migrated automatically for compatibility):

```jsonc
// opencode.json
{
  "$schema": "https://opencode.ai/config.json",
  "commands": {
    "test": {
      "template": "Run the test suite and summarize the failing cases, then propose a minimal fix:\n!`npm test`",
      "description": "Run tests and analyze failing cases",
      "agent": "build",
      "model": "anthropic/claude-sonnet-4-6",
      "subagent": false
    }
  }
}
```

### Configuration Options Reference

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `template` | `string` | Yes (in Markdown, the body is the template) | The prompt template sent to the model |
| `description` | `string` | No | The command description shown in the slash autocomplete menu |
| `agent` | `string` | No | The Agent ID to switch to or spawn when executing the command |
| `model` | `string` or object | No | Overrides the model; accepts `"provider/model"` or `"provider/model#variant"` (Markdown also supports the legacy standalone `variant` field) |
| `subagent` | `boolean` | No | When `true`, forces the command to run as a sub-Agent session so it doesn't pollute the main context; when `false`, no child session is spawned even if the selected Agent's `mode` is `subagent` |
| `subtask` | `boolean` | No | Deprecated compatibility alias for `subagent`; write `subagent` directly in new configs |

### Template Placeholders and Dynamic Injection

| Syntax | Description |
| --- | --- |
| `$ARGUMENTS` | Replaced with the full argument text following the slash command |
| `$1`, `$2`, ... | Positional arguments split on whitespace (single- or double-quoted arguments containing spaces are supported); the highest-numbered placeholder in the template absorbs all remaining arguments |
| Auto-append when no placeholder is present | If the template contains no placeholders such as `$ARGUMENTS` or `$1`, the arguments passed at invocation time are automatically appended to the end of the template after a blank line |
| `` !`command` `` | Runs the command through the configured shell in the current working directory and embeds the combined output into the prompt (at most 2 run concurrently by default) |
| `@file` (typed at invocation) | When you type `/my-cmd @src/main.ts` in the input box, the TUI sends `@src/main.ts` to the server as a file attachment along with the command |

### Override Priority

- **Server-side built-ins can be overridden**: Custom commands are registered during the `post` phase of configuration loading, so a command with the same name can override `/init`, `/review`, `/goal`, `/automation`, and MCP prompt commands; project-level config overrides global-level config.
- **TUI local commands cannot be overridden**: TUI-local interactive commands such as `/new`, `/sessions`, `/themes`, `/models`, and `/export` are handled directly by the client's keybind layer and can't be replaced by custom server-side commands.

---

## Quick Reference by Scenario

| I want to... | Type |
| --- | --- |
| Start a new conversation | `/new` (use `/clear` to close the current tab and start fresh) |
| Find a past conversation | `/sessions` (or `/resume`) |
| Name the current session | `/rename <new title>` (press `Ctrl+R` to edit in a dialog) |
| Switch models / adjust reasoning depth | `/models` / `/variants` (or `/thinking`) |
| Connect or log in to a provider | `/connect` (or `/login`) |
| Undo / redo the last change | `/undo` / `/redo` |
| Compact an over-long context | `/compact` |
| Ask a quick question without polluting the context | `/btw <your question>` |
| Export a conversation to send to a colleague | `/export` (or `/copy` to copy the last reply) |
| Change the theme / edit settings | `/themes` / `/settings` |
| Review code changes / view the diff | `/review` / `/diff` |
| Pair a phone or browser | `/pair` (or `/web`) |
| Run a goal loop / set up scheduled tasks | `/goal <objective>` / `/automation` |
| Exit OpenCode | `/exit` (or `/q`) |

---

## Related Resources

- [CLI Command Reference](/en/appendix/cli) - `opencode` CLI subcommands and environment variables
- [Keyboard Shortcuts Reference](/en/appendix/keybinds) - TUI, Desktop, and IDE shortcuts, plus `cli.json` key name configuration
- [5.4 Slash Commands](/en/5-advanced/04-commands) - Advanced hands-on guide to custom slash commands
- [5.16 Session Sharing & Export](/en/5-advanced/16-share) - A team collaboration guide to `/export`, `session export/import`, and `/pair`
- [Experimental Features Overview](/en/appendix/experimental-features) - Explanations of experimental toggles such as `/find` (`session-find`)
- [Migration Guide](/en/appendix/migration) - The complete list of changes when upgrading from v1 to v2

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Feature | File Path | Lines |
| --- | --- | --- |
| TUI global built-in slash commands and aliases (`/sessions`, `/new`, `/clear`, `/open`, `/models`, `/agents`, `/usage`, `/mcps`, `/variants`, `/connect`, `/highlights`, `/settings`, `/status`, `/update`, `/pair`, `/restart`, `/reload`, `/debug`, `/themes`, `/help`, `/exit`) | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L792-L1210) | 792-1210 |
| TUI input box built-in commands (`/cd`, `/editor`, `/skills`, `/worktrees`) and the command dispatch logic | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L299-L343) / [`#L642-L722`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L642-L722) / [`#L1289-L1318`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1289-L1318) | 299-343, 642-722, 1289-1318 |
| TUI session-level commands (`/rename`, `/timeline`, `/find`, `/fork`, `/compact`, `/undo`, `/redo`, `/copy`, `/export`) | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1230-L1354) / [`#L1464-L1580`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1464-L1580) | 1230-1354, 1464-1580 |
| TUI persistent terminal command `/terminal` | [`packages/tui/src/component/session-frame.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/session-frame.tsx#L252-L263) | 252-263 |
| TUI built-in plugin commands `/btw`, `/diff`, `/plugins`, `/stats` | [`btw.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/prompt/btw.tsx#L52-L80) / [`diff-viewer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/system/diff-viewer.tsx#L1316-L1357) / [`plugins.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/system/plugins.tsx#L336-L345) / [`stats.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/system/stats.tsx#L196-L210) | 52-80, 1316-1357, 336-345, 196-210 |
| TUI slash autocomplete menu merging (local commands + server commands + alias matching) | [`packages/tui/src/component/prompt/autocomplete.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/autocomplete.tsx#L483-L520) / [`#L557-L598`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/autocomplete.tsx#L557-L598) | 483-520, 557-598 |
| TUI default keybinds and the deprecated `session.share` / `session.unshare` definitions | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L45-L210) | 45-210 |
| Core built-in `/init` and `/review`, plus dynamic MCP prompt `/<server>:<prompt>` registration | [`packages/core/src/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command.ts#L29-L119) | 29-119 |
| Core built-in `/goal` command implementation | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal.ts#L351-L443) | 351-443 |
| Core built-in `/automation` command implementation and its enable/disable conditions | [`packages/core/src/tool/plugin/automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/automation.ts#L48-L63) / [`#L164-L179`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/automation.ts#L164-L179) | 48-63, 164-179 |
| Custom command loading (`{command,commands}/**/*.md`, `subagent`/`subtask`, placeholders, and shell interpolation) | [`packages/core/src/config/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/command.ts#L51-L224) | 51-224 |
| Custom command schema (`commands`, `subagent`, the deprecated alias `subtask`) and normalization of the legacy `command` | [`packages/schema/src/config/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/command.ts#L7-L14) / [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L119-L132) | 7-14, 119-132 |
| Server-side internal plugin load order (`ConfigCommandPlugin` sits in the `post` phase, so it can override Core built-in commands) | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/internal.ts#L214-L289) | 214-289 |
| Mini mode built-in slash command list | [`packages/tui/src/mini/footer.prompt.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/mini/footer.prompt.tsx#L508-L549) | 508-549 |
| Desktop / Web local slash command registration | [`composer/commands.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/composer/commands.tsx#L137-L243) / [`use-session-commands.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/commands/use-session-commands.tsx#L546-L637) / [`#L780-L786`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/commands/use-session-commands.tsx#L780-L786) / [`message-timeline.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/timeline/message-timeline.tsx#L311-L322) | 137-243, 546-637, 780-786, 311-322 |
| Desktop built-in GUI plugin slash commands (`/btw`, `/terminal`) | [`btw/renderer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/btw/renderer.tsx#L41-L52) / [`terminal/renderer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/terminal/renderer.tsx#L85-L96) | 41-52, 85-96 |

**Key Functions and Constants**:
- `Command.Service` / `Command.parseArguments()`: The server-side command registry and the quoted-argument parser (`packages/core/src/command.ts`)
- `evaluateTemplate()`: The custom command template resolver, handling `$ARGUMENTS`, aggregation into the last positional `$N`, appending when there are no placeholders, and `` !`command` `` shell output injection
- `mcpCommandName()`: Normalizes an MCP prompt into a `/<server>:<prompt>` command name
- `argumentSlash()`: The dispatch entry point in the TUI for local slash commands that take arguments (`/cd`, `/rename`, `/btw`)

</details>
