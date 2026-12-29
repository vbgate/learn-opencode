---
title: "5.17 Built-in Tools: v2 Tool Landscape & Permission Control"
subtitle: "OpenCode Built-in Tools Explained"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.17"
duration: "20 minutes"
practice: "10 minutes"
level: "Advanced"
description: "Learn every OpenCode v2 built-in tool: parameters, activation conditions, direct vs Code Mode tools, shell 10-min wait cap, permissions, and v1 migration."
tags:
  - "Built-in Tools"
  - "Code Mode"
  - "Permission Control"
  - "shell"
  - "subagent"
prerequisite:
  - "5.1a Configuration Basics"
  - "5.5 Permission Control"
---

# Built-in Tools

> Aligned with OpenCode `v2.6.3`: this lesson gives a complete tour of how v2 exposes its built-in tools, their parameters and behavior, how permissions control them, and what was renamed or removed relative to v1.

## Course Notes

Tools are the hands and feet an LLM uses to work in your codebase and on your machine. OpenCode `v2.6.3` ships with a complete set of built-in tools for reading and writing files, running commands, searching, web access, multimodal media, and workspace management, and you can extend them further through [Custom Tools](/en/5-advanced/13-custom-tools) or [MCP Servers](/en/5-advanced/07a-mcp-basics).

::: info 🤔 How v2 Exposes Tools: Direct vs Code Mode
Unlike v1, which loaded every tool into the model context in one go, OpenCode v2 uses two channels side by side by default:

1. **Direct tools**: high-frequency core tools (such as `read`, `edit`, `write`/`patch`, `shell`, `glob`, `grep`, `websearch`, `subagent`, `skill`, and `question`) appear directly in the model's native tool list.
2. **Code Mode tools (called through the `execute` sandbox)**: supporting built-in tools (such as `opencode.*`, `automation.*`, `browser.*`, and `generate_image`), web fetching via `fetch()` (the standalone `webfetch` tool was removed in `v2.7.0` and moved into Code Mode), allowlisted OpenCode API calls via `fetch("opencode:///api/...")`, and MCP tools are tucked into Code Mode by default. The model runs short JavaScript through the `execute` tool, looking tools up with `search(...)` inside the sandbox and calling them with `tools.<namespace>.<tool>(...)`. This saves context tokens and allows parallel composition with `Promise.all`.

If you deny `execute` in your permissions, OpenCode automatically falls back and re-exposes the permitted Code Mode tools as direct tools (note: starting in `v2.7.0`, custom agents that deny `execute` must allow it to fetch URLs directly via Code Mode `fetch()`). Once the experimental `full_codemode` flag is enabled, the core tools move into Code Mode as well, and `glob` and `grep` are hidden at the same time.
:::

---

## Routing by Model and Activation Conditions at a Glance

Not every built-in tool shows up in every conversation. OpenCode assembles the tool list dynamically according to the **model policy**, the **available model types**, the **top-level configuration**, and **feature flags**.

### 1. Default Direct Core Tools

| Tool | Description | Activation Condition |
| --- | --- | --- |
| `read` | Reads text files, directories, images, PDFs, and audio/video files | Enabled by default |
| `edit` | Modifies files with exact find-and-replace | Enabled by default; **automatically hidden for GPT-5+ models**, which use `patch` instead |
| `write` | Creates or overwrites an entire file | Enabled by default; **automatically hidden for GPT-5+ models**, which use `patch` instead |
| `patch` | Applies multi-file patches (add/modify/delete/move) | **Enabled only for GPT-5+ models** (`gpt-*` but not `gpt-4*` or `oss`); automatically hidden for all other models |
| `shell` | Runs terminal commands in the project environment (v1's `bash`) | Enabled by default; the foreground wait defaults to 2 minutes and caps at 10 minutes, after which the command automatically moves to the background. Moves into Code Mode when `full_codemode` is on |
| `glob` | Finds file paths by wildcard pattern | Enabled by default; hidden when `full_codemode` is on |
| `grep` | Searches file contents with ripgrep | Enabled by default; hidden when `full_codemode` is on |
| `websearch` | Searches the web (now a stable feature) | Enabled by default; hidden when `"websearch": false` is set at the top level; pinned in the Code Mode catalog instead when `full_codemode` is on (note: standalone `webfetch` was removed in `v2.7.0`; use Code Mode `fetch()`) |
| `subagent` | Runs a dedicated Agent in a background child session (v1's `task`) | Enabled by default; nests up to 2 levels by default |
| `skill` | Loads a Skill's instructions and resource directory by ID | Enabled by default |
| `question` | Asks the user structured multiple-choice questions | Enabled by default (disabled by default for the `general` subagent) |

### 2. Code Mode Tools Enabled by Default

| Namespace / Tool | Description | Notes |
| --- | --- | --- |
| `opencode.session.rename` / `interrupt` | Renames or interrupts a session (interrupting also stops its background commands and subagents) | Enabled by default |
| `opencode.session.create` / `prompt` | Creates an independent session, or sends instructions to another session | Registered only in the local environment; enabled by default as of `v2.6.3`, with no experimental flag needed (`experimental.session_tools` is deprecated). `create` is pinned in the Code Mode catalog |
| `opencode.session.move` | Moves a session to a different directory | Only available on the local host |
| `opencode.worktree_create` / `worktree_list` / `worktree_remove` | Creates, lists, and removes Git worktrees | Only available on the local host; both `worktree_create` and `worktree_remove` check the `edit` permission |
| `opencode.models` | Looks up available models by type (`chat`/`image`/`video`/`decision`) | Enabled by default |
| `opencode.list_mcp_events` / `list_mcp_resources` / `read_mcp_resource` | Queries MCP push events and resources | Enabled by default |
| `automation.create` / `list` / `pause` / `resume` / `delete` | Manages scheduled, cron, and MCP-event automations | The top-level `automations` option is on by default; setting it to `false` unregisters them |
| `browser.*` | Drives the built-in browser of the OpenCode desktop app | Registered by the built-in `@opencode/plugin-browser`; all of them share the single permission action `browser` |

### 3. Auto-Registered Based on Available Models (Code Mode)

| Tool | Purpose | Auto-Registration Condition |
| --- | --- | --- |
| `generate_image` | Natively generates or edits images | A connected provider offers an `image` model and `experimental.image_generate: false` is not set |
| `generate_video` | Natively generates videos | A connected provider offers a `video` model and `experimental.video_generate: false` is not set |
| `classify` | Makes structured classification decisions in batches using a decision model | A connected provider offers a `decision` model |

### 4. Tools Controlled by Feature Flags

These tools are off by default in stable releases and must be enabled through the `OPENCODE_FLAGS` environment variable or the `experimental` field in `opencode.json`. See [Experimental Features Overview](/en/appendix/experimental-features) for the detailed precedence and opt-in rules.

| Tool | Exposed As | Feature Flag | Description |
| --- | --- | --- | --- |
| `todowrite` | Direct | `todo` (opt-in) | Updates the session's to-do list |
| `cancel` | Direct | `full_codemode` | Cancels a running background task or subagent |
| `structured_output` | Direct | `codemode_agents` | Visible only to child sessions spawned by Code Mode `agent()` with a schema |
| `opencode.artifact_create` / `read` / `update` / `delete` | Code Mode | `artifacts` | Creates and manages interactive HTML/static artifacts |
| `opencode.session.search` / `read` | Code Mode | `sqlite_fts` | Full-text searches and reads past session content |
| `console_watch.watch` / `unwatch` / `watches` / `events` | Code Mode | `console_watches` | Watches Slack threads, GitHub PRs, Issues, commits, and Actions runs, plus MCP events, through OpenCode Console and wakes the session when something changes |
| `cd` and `machine.list` / `copy` / `move` / `forward` / `unforward` | Code Mode | `machines` | Switches the working directory across machines, transfers files, and forwards ports (`machine.*` is registered only in the local-machine environment) |

As of `v2.7.0`, the former experimental flags `subagent_join` (subagents wait for background jobs before reporting, plus `persistent: true` shells), `codemode_shell_timeout` (10-minute default `timeout` on Code Mode `shell`, pass `0` to disable), and `opencode_api` (`fetch("opencode:///api/...")` allowlisted API calls) have **graduated to always-on**, and `codemode_wait` has been removed. The remaining Code Mode feature flags are:

| Flag | Effect |
| --- | --- |
| `full_codemode` | Full Code Mode (in development). Core tools move into Code Mode and are pinned in the catalog, scripts gain the `path` and `Bun` globals, and `execute` gains `timeout` and `background` inputs |
| `codemode_repl` | Persistent REPL. Top-level declarations in `execute` persist across calls within the same session, state is stored in SQLite, and rarely used bindings are lazy-loaded. Requires `full_codemode` to be on first |
| `codemode_agents` | Lets Code Mode scripts spawn subagents with `agent()` or make stateless single model calls with `llm()`, with optional schema validation |

---

## Configuration and Permission Control

### Config File Boundaries: `opencode.json` vs `cli.json`

Tool permissions, output truncation, web search, automations, and server-side feature flags are all **server/project configuration** and belong in `opencode.json(c)` (globally at `~/.config/opencode/opencode.json(c)`, or within a project at `opencode.json(c)` or `.opencode/opencode.json(c)`).

`~/.config/opencode/cli.json` governs only terminal and TUI interface preferences (such as theme, keybindings, paste collapsing, and `rich_media`). **Do not put tool permissions or `tool_output` in `cli.json`.** Changes to `opencode.json(c)` hot-reload automatically, so there is no need to restart the server; to force a manual refresh, run `/reload`.

### Default Permission Rules

Not every action runs completely confirmation-free. Even without any custom rules, OpenCode's default permissions include a few built-in guardrails:

- The default Agent rule allows most operations (`action: "*"`, `resource: "*"`, `effect: "allow"`), but reading `*.env` and `*.env.*` triggers an `ask` confirmation by default (`*.env.example` is the exception and is `allow` by default).
- File reads and writes, searches, or `shell` commands that touch paths outside the current workspace trigger an `external_directory` approval.
- The built-in `Plan` Agent is barred from modifying anything outside `~/.opencode/plan/*`, and the built-in `Explore` subagent allows only read-only search-related tools by default.
- `artifact_publish` requires explicit consent: it asks the user first even when a wildcard `allow` is configured, unless the action is named explicitly.

### Global and Per-Agent Configuration (Native v2 Syntax)

In `v2.6.3`, the recommended way to switch tools on and off and set fine-grained boundaries is the top-level **`permissions`** (plural) and **`agents.<name>.permissions`** rule arrays. Rules are evaluated in order, and **the last matching rule wins**:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  // Global permission rules: evaluated in order, the last match wins
  "permissions": [
    { "action": "webfetch", "resource": "*", "effect": "allow" },
    { "action": "shell", "resource": "rm *", "effect": "deny" },
    { "action": "generate_image", "resource": "*", "effect": "deny" }
  ],
  // Per-agent permission overrides
  "agents": {
    "plan": {
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "*", "effect": "ask" }
      ]
    }
  }
}
```

<AdInArticle />

A few permission-action mappings that are easy to get wrong:

- **`edit` covers four write operations**: `edit`, `write`, `patch`, and `opencode_worktree_remove` all share `action: "edit"`. Denying `edit` filters all four out of the model's tool list at once.
- **Action names for namespaced Code Mode tools**: they are flattened to `<namespace>_<tool>` (`.` replaced by `_`), for example `automation_create` and `opencode_session_move`; `browser.*`, by contrast, uniformly uses `action: "browser"`.
- **Turning Code Mode off**: if you configure `{ "action": "execute", "resource": "*", "effect": "deny" }`, the tool snapshot automatically falls back and re-exposes the remaining permitted Code Mode tools as direct tools.
- **Organization/enterprise-level hard constraints**: top-level `policies` (such as `tool.use`, `experimental.tool.auto`, and `experimental.permission.save`) can enforce policies that ordinary saved authorizations cannot bypass. See [5.5 Permission Control](/en/5-advanced/05-permissions).

::: tip Are v1's `tools` and `permission` syntax still compatible?
Yes. If you still have v1-era config such as `"tools": { "bash": false, "write": false }` or `"permission": { ... }`, `v2.6.3` converts it into `permissions` rule arrays automatically at load time and maps the old tool names to the new action names: `bash` → `shell`, `task` → `subagent`, `write`/`patch`/`apply_patch` → `edit`, `experimental_image_generate` → `generate_image`, and `experimental_video_generate` → `generate_video`. For any new config, though, use v2-native `permissions` directly to avoid the precedence confusion that comes from mixing the two.
:::

### Adjusting the Global Output Truncation Threshold: `tool_output`

When a tool returns overly long text, OpenCode writes the full content to a managed directory (`tool-output/`, retained for 7 days by default) and returns only a truncated preview to the model. Since `v2.6.4`, long outputs across tools, shell output, and Code Mode `execute` are truncated **from the middle (keeping both head and tail)** by default, with a unified marker showing the omitted range and saved path. You can adjust the default thresholds in `opencode.json` (by default 2000 lines / 51200 bytes, i.e. 50 KiB):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "tool_output": {
    "max_lines": 3000,
    "max_bytes": 81920
  }
}
```

---

## Core Built-in Tools in Depth

### shell (formerly bash)

Runs terminal commands in the project or a specified working directory and returns the combined stdout and stderr.

::: details AI Call Parameters and Runtime Behavior

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `command` | string | Yes | The shell command string to execute |
| `workdir` | string | No | Working directory; defaults to the current session's working directory |
| `timeout` | number | No | Timeout in milliseconds. The foreground wait defaults to `120000` (2 minutes) and **caps at `600000` (10 minutes)**. When the time is up, a foreground command automatically moves to the background; an explicit background command that carries a `timeout` is stopped when it expires |
| `background` | boolean | No | When set to `true`, the command runs in the background immediately and returns a `shellID`; you are notified automatically when it finishes, with no need to append `&` |
| `persistent` | boolean | No | Graduated in `v2.7.0`: set to `true` only when someone will use the process after the task finishes (such as a dev server); returns immediately and ignores `timeout`. Do not mark a background process started only to complete the current task |

**Timeout rules (`v2.6.3`)**:

| How It Is Called | `timeout` | Actual Behavior |
| --- | --- | --- |
| Foreground command | Omitted or `0` | Waits the default 2 minutes, then automatically moves to the background |
| Foreground command | Positive integer | Waits the specified duration, but no more than 10 minutes; then automatically moves to the background |
| Foreground command | A value greater than 10 minutes | Clamped to the 10-minute cap |
| `background: true` | Omitted or `0` | Returns immediately; the background command has no timeout and runs until it exits |
| `background: true` | Positive integer | Returns immediately; the background command is stopped when the time is up |
| Command in an automation task | Any | There is no interactive session to receive background output, so on timeout the command is terminated with an error instead of moving to the background |

**Return fields**: `shellID` appears only while the command is still running in the background, and `pid` is the process ID when running in the background; when neither is present, the result is already final. There are also `exitCode`, `signal`, `killed`, `truncated`, `fullOutputPath`, `wallTimeSeconds`, and `output`, which combines stdout and stderr.

**Safety and Runtime Behavior**:
- **Built-in portable shell scanner**: no longer relies on `tree-sitter-bash`; it statically parses the subcommand prefix in a command (two-word prefixes such as `git status`, `docker ps`, or `npm run`, so that the whole of `docker` is not allowed by mistake) and its directory arguments.
- **Guard for commands that cannot be statically analyzed**: if a command contains dynamic constructs such as `eval` that leave the scanner unable to analyze it, and the current policy has any `deny` rule for `shell` configured, OpenCode refuses to run it outright with an error. With no `deny` rule configured, it still triggers the wildcard `external_directory` check, and the approval cannot be saved as a permanent allow rule.
- **Environment variable injection**: `OPENCODE_SESSION_ID` is injected automatically; since `v2.6.4`, pipe-backed shell commands also receive non-interactive defaults (`TERM=dumb`, `NO_COLOR=1`, `COLORTERM=""`, `cat` pagers, `GIT_TERMINAL_PROMPT=0`, `GIT_EDITOR=false`, `GIT_SEQUENCE_EDITOR=false`, `DEBIAN_FRONTEND=noninteractive`, and quiet Cargo/pip flags) so commands don't hang on prompts (interactive PTYs are unchanged, and hooks or inline variables still override them).
- **Large output spills to disk**: the full output is written to a background file; past the limit, output is truncated from the middle (keeping both head and tail) along with `fullOutputPath`.
- **Code Mode rules (graduated in `v2.7.0`)**: Code Mode `shell` has no `background` parameter and defaults to a **10-minute `timeout`** (pass `0` to disable). When the time is up the command is stopped and **the call throws** (the script can `try/catch` it); the error reads like `` `npm test` was stopped at its 600-second timeout. If it needs longer, pass a larger timeout (or 0 for no timeout). `` and includes the output produced so far (`Output so far:`, or `It printed nothing.` when there was none, plus a `Full output:` path when the full output spilled to disk). It also supports **`persistent: true`** to keep long-running processes such as dev servers alive with no timeout even after a subagent reports back. Non-persistent background work is awaited automatically before a subagent reports.

:::

### read

Reads local files, directories, and media files, or reads Skill resources from `skill://` virtual URIs.

::: details AI Call Parameters and Limits

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `path` | string | Yes | File or directory path (relative path, absolute path, or `skill://` URI) |
| `offset` | number | No | Starting line number or directory entry index (1-based); when reading a text file, negative values count back from the end of the file, while directories do not support negative values |
| `limit` | number | No | Maximum number of lines or entries to read; `2000` is both the default and the cap |

**Text and Directory Rules**:
- Per-page cap: `2000` lines (`MAX_READ_LINES`) or `50 KiB` (`MAX_READ_BYTES`); each text line carries a `<line number>: ` prefix.
- Overlong-line protection: if a single line by itself exceeds `50 KiB`, the whole line is not pushed into the context; instead an excerpt of its first `2000` characters is returned (`EXCERPT_CHARS`).
- Reading a directory returns the entry list page by page, and when there is more than one page the start position of the next page is provided as `next`.
- **Smart correction**: when a path does not exist, it searches the parent or same directory for similar names, ignoring case, by shared stem, by substring, and by spelling similarity, and then offers suggestions.

**Multimedia Support**:
- Types are detected by sniffing magic bytes in the file header rather than by extension alone. Supported: images (PNG, JPEG, GIF, WebP; not SVG), PDF, and mainstream audio/video formats (WAV, MP3, AIFF, AAC, OGG, FLAC, M4A, MP4, MPEG, MOV, AVI, FLV, WebM, WMV, 3GP).
- The limit per media file is `20 MiB` (`MAX_MEDIA_INGEST_BYTES`); other binary files return a `BinaryFileError`.

:::

### edit

Modifies an existing file by finding and replacing a text fragment; the permission action is `edit`.

::: details AI Call Parameters and Matching Strategy

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `path` | string | Yes | Path of the file to edit (relative or absolute) |
| `oldString` | string | Yes | The original text to find and replace (must not be empty and must differ from `newString`) |
| `newString` | string | Yes | The new text to substitute |
| `replaceAll` | boolean | No | Whether to replace every match; defaults to `false` (in which case the match must be unique) |

**v2.6.3 Matching and Write Mechanics**:
- **Three-tier matching strategy**: it first performs an exact match on the LF view; if that misses, it retries while ignoring typographic quotes, dashes, and special-space variants; if that still misses, it matches line by line ignoring the trailing whitespace on each line.
- **Newline fidelity**: the original file's LF / CRLF newline style is preserved automatically (even in files with mixed line endings, each matched region keeps its own); only when `oldString` and `newString` differ solely by `\r` are the newline characters themselves changed, byte for byte.
- **No mandatory `read` beforehand**: `v2.6.3` has no hard requirement to call `read` before editing; a diff preview is still generated before the write, and the `edit` and external-directory permissions are still checked.
- **Formatting after the write**: once the write succeeds and the UTF-8 BOM has been preserved, any enabled [code formatters](/en/5-advanced/18-formatters) are triggered automatically. Note: in the `v2.6.3` source, the LSP-diagnostics hookup after an `edit` write is still a to-do comment and has not been wired up yet.

:::

### write

Creates a new file or overwrites an existing file in full; the permission action is `edit`.

::: details AI Call Parameters and Behavior

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `path` | string | Yes | Path of the target file (relative or absolute) |
| `content` | string | Yes | The complete file content |

- Missing parent directories are created automatically, and an existing UTF-8 BOM is preserved when a file is overwritten.
- A diff preview is generated before the write and the `edit` permission is checked (for paths outside the workspace, `external_directory` is checked first).
- Enabled [code formatters](/en/5-advanced/18-formatters) are triggered automatically once the write completes. For partial changes to an existing file, the AI prefers `edit`.

:::

### patch

Uses patch syntax to apply add, modify, delete, or move operations to multiple files in one go; the permission action is `edit`.

::: details AI Call Parameters and Routing Rules

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `patchText` | string | Yes | The complete patch text wrapped between `*** Begin Patch` and `*** End Patch` |

- Supports `*** Add File:`, `*** Delete File:`, and `*** Update File:` (optionally followed by `*** Move to:` to rename/move).
- **Automatic switching by model**: `packages/core/src/tool/model-policy.ts` enables `patch` and hides `edit`/`write` for GPT-5+ models; other models use `edit`/`write` with `patch` hidden.
- When applying a patch, it locks every path involved, checks permissions item by item, and triggers the enabled [code formatters](/en/5-advanced/18-formatters) for each added or modified file.

:::

### glob

Finds file paths matching a glob wildcard pattern; powered by `ripgrep` under the hood.

::: details AI Call Parameters and Pattern Cheat Sheet

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `pattern` | string | Yes | Glob pattern, e.g. `"**/*.ts"`, `"src/**/*.tsx"` |
| `path` | string | No | Directory where the search starts (relative path); defaults to the current directory |
| `hidden` | boolean | No | Whether to include hidden files and directories; defaults to `false` |
| `limit` | number | No | Maximum number of results to return; defaults to `100` |

| Pattern | Description | Example |
| --- | --- | --- |
| `*` | Matches any characters (excluding `/`) | `*.ts` |
| `**` | Matches any directory level | `src/**/*.ts` |
| `?` | Matches a single character | `file?.ts` |
| `[abc]` | Matches a specified character set | `file[123].ts` |
| `{a,b}` | Matches multiple alternative patterns | `*.{ts,tsx}` |

:::

### grep

Searches file contents by regex or plain text using `ripgrep`, returning matching file paths, line numbers, and line previews.

::: details AI Call Parameters and Limits

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `pattern` | string | Yes | Regular expression or plain text (must not be empty) |
| `path` | string | No | File or directory to search; defaults to the current directory |
| `include` | string | No | Glob filter on file names, e.g. `"*.{ts,tsx}"` |
| `literal` | boolean | No | When set to `true`, matches exact plain text instead of a regular expression; defaults to `false` |
| `caseSensitive` | boolean | No | Whether the match is case-sensitive; defaults to `true` |
| `limit` | number | No | Maximum number of matching lines to return; defaults to `100` |

**Truncation Protection**:
- When a single line exceeds `2000` characters (`MAX_LINE_CHARS`), a window preview is extracted around the first match, so an entire minified line does not flood the screen.
- Total output is protected by a `50 KiB` byte budget; when it is exceeded, a note at the end suggests narrowing `path` or `pattern`.

:::

### Web Fetching & `opencode://` API (Code Mode `fetch()`, formerly `webfetch`)

Starting in `v2.7.0`, the standalone `webfetch` tool was removed and replaced by **`fetch()`** inside Code Mode (with `AbortSignal` support), alongside **`fetch("opencode:///api/...")`** for calling allowlisted local OpenCode HTTP API routes.

::: details Permissions & Safety Limits (`v2.7.0`)

- **External URLs (`http://` / `https://`)**: still gated by the `webfetch` permission (including site-level saved approvals and per-redirect checks), so existing `webfetch` allow/deny rules continue to work.
- **Custom agent note**: built-in `explore` now allows `execute` by default so it can use `fetch()`. Custom agents that explicitly deny `execute` must allow it to fetch URLs directly.
- **Internal OpenCode API (`opencode:///api/...`)**: exposes only a curated route allowlist (defined in `packages/core/src/codemode/api.ts` for sessions, automations, jobs, worktrees, models, MCP, plugins, etc.), controlled by the new **`opencode_api`** permission (route-level rules such as `POST /api/session`; cross-directory requests also check `external_directory`; built-in `plan` denies `opencode_api` by default).

:::

### websearch

Searches the web for up-to-date information; it has graduated from a v1 experimental feature to a built-in tool that is on by default.

::: details AI Call Parameters and Provider Configuration

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `query` | string | Yes | The search query |

- **No `OPENCODE_ENABLE_EXA` needed**: configure providers through the top-level `websearch` field in `opencode.json` (built-in support for `exa`, `firecrawl`, `parallel`, `perplexity`, `tavily`, and `tinyfish`, or set it to `"random"` to rotate through them at random and switch when rate-limited); set it to `false` to turn it off completely. Of these, only Perplexity requires a key to be connected first, via `/connect` or `PERPLEXITY_API_KEY`, before it appears.
- When nothing is configured, the first time `websearch` is triggered an interactive form pops up where you can choose to allow it (random), pick a specific provider, or disable it. See [5.23 Web Search & Fetch](/en/5-advanced/23-web-search) for detailed configuration.

:::

### subagent (formerly task)

Spawns a dedicated Agent in an independent child session to handle research or parallel subtasks.

::: details AI Call Parameters and Background Mechanics

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `agent` | string | Yes | Name of the subagent to call (e.g. `explore`, `general`, or a custom subagent) |
| `description` | string | Yes | A short 3-5 word task label, shown in the UI |
| `prompt` | string | Yes | The full task brief handed to the subagent |
| `model` | string | No | Fill in only when the user explicitly asks for a particular model or variant, as `"providerID/modelID"` or `"providerID/modelID#variant"` |
| `sessionID` | string | No | Sends a follow-up to an existing subagent (running or finished); omit it to start a new child session |

- **Runs entirely in the background by default**: the call returns a `sessionID` right away, and the subagent notifies the main session automatically through `<background-result kind="subagent">` whenever it goes idle or completes a new round of work.
- **Nesting depth limit**: controlled by `experimental.subagent_depth`, default `2` as of `v2.6.3`. That means two levels—main session → subagent → grandchild subagent—work out of the box, and the built-in `general` subagent can spawn subagents of its own; `explore` is still barred from spawning. Hitting the ceiling reports `Subagent depth limit reached (2)`. To go deeper, raise it in the config; see [3.4 Goal Mode & Background Subagents](/en/3-workflow/04-goal-mode) for details.

:::

### skill

Loads a given Skill's instruction body and companion file directory into the current conversation context on demand.

::: details AI Call Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | Yes | ID of an available Skill (or the Skill identifier the user explicitly mentioned) |

- The `skill` permission is checked before execution. Local directory Skills and virtual Skills provided through MCP extensions (`skill://` resources) are both supported.

:::

### question

When requirements are vague or an architectural trade-off is at stake, it pops up a structured single-select/multi-select card for the user and waits for an answer.

::: details AI Call Parameters and Interaction Features

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `questions` | array | Yes | Array of questions (at least 1); each item contains `header`, `question`, and `options` (`label`/`description`), plus an optional `multiple: true` |

- The UI automatically adds a free-text option (Type your own answer), and lets you move back and forth between several questions before submitting them all at once.
- The primary Agents (`build`, `plan`) may use `question` by default, while the built-in `general` subagent has the tool disabled by default.

:::

### execute (Code Mode)

The model uses it to run a piece of JavaScript in a restricted sandbox, chaining multiple tool calls together or firing them in parallel, and hands only the organized result back to the context. The key points of `execute` in the default mode:

| What You Want to Know | Answer |
| --- | --- |
| Can it write TypeScript | Yes, type annotations. The type-only syntax the model writes out of habit is stripped automatically, so it never causes an error |
| `ArrayBuffer` and TypedArray | The values can stay in the script, e.g. `await response.arrayBuffer()`. But passing them to a tool as an argument is blocked, with a message telling the model to convert them to text or a plain array first |
| What globals are there | `sessionID` (the current session ID), `fetch` (HTTP requests), `tools` (the tool catalog), `search` (tool lookup). No `import`, direct file access, or timers |
| Can it call direct tools | Yes. The tools offered as direct tools for the current request can be called inside Code Mode with `tools.<name>(...)` |
| Is state preserved | By default every call is a fresh program and variables from the previous call do not carry over. Only with `codemode_repl` on do they persist across calls |

```js
// Put independent calls together to run in parallel; write dependent ones in order
const results = await Promise.allSettled([
  tools.read({ path: "README.md" }),
  tools.read({ path: "package.json" }),
])
// Return explicitly; when omitted, the last top-level expression becomes the result
return results
```

::: tip 💡 Call Only the Tools Listed in the Catalog
The `execute` description is explicit: call only the tools listed in the Code Mode catalog description or returned by `search`, using their exact paths and signatures, and do not infer or rewrite names yourself. Tools outside the catalog simply do not exist in this sandbox.
:::

### watch (Console Event Watching)

Watches external events through OpenCode Console and automatically wakes the current session when something changes. It belongs to the `console_watch` namespace, along with `unwatch`, `watches`, and `events`. It appears only when three conditions hold at once: you are connected to OpenCode Console, the config delivered by Console says event watching is enabled for the workspace, and the `console_watches` flag is on.

::: details Parameters and the v2.6.3 Description Update

| Parameter | Description |
| --- | --- |
| `target` | A Slack message or thread link, a GitHub PR, Issue, commit, or Actions run link; you can also write `owner/repo#123` or `owner/repo@<full commit SHA>` |
| `server` + `event` + `arguments` | When not using `target`, watch an MCP server's event type instead. `target` and this group of parameters are mutually exclusive |
| `minutes` | How many minutes to watch from now, at least `1` and at most 14 days (`20160` minutes); when omitted, the default that comes with the event type is used |
| `unattended` | For unattended router-style sessions: their updates are not subject to the "at most 20 wake-ups after the user's last question" limit, but still at most 5 per 10 minutes |

`v2.6.3` spells the description out more clearly, with two rules:

- **Watching the same target again does not create a new watch.** Calling `watch` again with the same `target` (or the same `server` + `event` + `arguments`) updates the existing watch, returns its ID, and extends it, rather than creating another one.
- **`unattended: true` takes effect immediately.** Passing `unattended: true` for an existing watch takes effect right away and stays on that watch from then on. Later calls that omit it or pass `false` do not change the existing setting.

:::

### generate_image (Native Image Generation)

Appears automatically when a connected provider offers an image model, and lives in Code Mode by default with no flag needed. `experimental.image_generate: false` can still turn it off.

::: details Parameters (v2.6.3)

| Parameter | Description |
| --- | --- |
| `prompt` | What to generate; for edits, what to change |
| `images` | Images to edit or to use as style/subject references, in order, up to 16. They can be paths relative to the session directory, absolute paths, or http(s) links |
| `aspect` | Aspect ratio, written as `width:height` such as `16:9` or `1:1` |
| `resolution` | Output size tier, such as `1K`, `2K`, `4K` |
| `model` | Fill in only when the user explicitly asks for a model |
| `path` | Where to save. If a single request returns multiple images, the rest are saved alongside with `-1`, `-2`, etc. inserted before the extension |

Each call generates one image, runs in the background, and notifies the session automatically once the image is saved.
:::

### Other Built-in Tools at a Glance

- **Native image and video generation (`generate_image`, `generate_video`)**: available in Code Mode automatically once a provider with image/video models is connected; they run asynchronously in the background and report the path of the result. See [2.1d Multimodal Chat & Interactive Publishing](/en/2-daily/01d-images).
- **Automations (`automation.*`)**: create, list, pause, resume, and delete scheduled, cron, or MCP-event-triggered tasks. See [3.5 Automations](/en/3-workflow/05-automations).
- **Workspace and session management (`opencode.*`)**: includes `worktree_create` / `worktree_list` / `worktree_remove`, `opencode.session.rename` / `move` / `interrupt`, `opencode.session.create` / `prompt` (available by default in local sessions, for creating new sessions and sending messages to other sessions), `opencode.models`, and MCP resource/event reads. For hands-on worktree usage see [5.25 Git Worktree](/en/5-advanced/25-git-worktree).
- **Desktop built-in browser (`browser.*`)**: opens web pages or local files in the OpenCode desktop app, operates tabs, and reads page state.
- **Experimental on-demand tools**: `todowrite` (`todo`), `opencode.artifact_*` (`artifacts`), `opencode.session.search`/`read` (`sqlite_fts`), `cancel` (`full_codemode`), `console_watch.*` (`console_watches`), and `cd`/`machine.*` (`machines`). See [Experimental Features Overview](/en/appendix/experimental-features) for every flag in detail (`request_secret` and `wait` were removed in `v2.6.7`; `v2.6.7` also raised Code Mode `tools.shell` output cap to **1 MiB** with no line cap).

---

## v1 → v2.6.3 Tool Changes and Removals

If you are upgrading from OpenCode v1, this table will bring you up to speed on what changed:

| v1 Tool / Config | Status in v2.6.3 | What to Use Instead |
| --- | --- | --- |
| `bash` | Renamed to `shell` | The required `description` parameter was dropped and `background` added; the foreground wait caps at 10 minutes; the old permission name `bash` is mapped automatically for compatibility |
| `task` | Renamed to `subagent` | Runs in the background by default and reports back automatically; the old permission name `task` is mapped automatically for compatibility |
| `apply_patch` | Unified into `patch` | Provided automatically to GPT-5+ models; the old permission name `apply_patch` is mapped automatically to `edit` |
| `list` | Removed | Use `read` (native directory pagination) or `glob` |
| `multiedit` | Removed | For several changes in one file, call `edit` multiple times, use `replaceAll: true`, or use `patch` |
| `batch`, `experimental.batch_tool` | Removed | Rely on the model's native parallel tool calls, or use `Promise.all` inside Code Mode `execute` |
| `codesearch`, `OPENCODE_ENABLE_EXA` | `codesearch` removed; the environment variable is no longer read | Use `websearch`, now a stable feature (configure providers through the top-level `websearch` field) |
| `lsp`, `OPENCODE_EXPERIMENTAL_LSP_TOOL` | Removed; the environment variable is no longer read | `v2.6.3` has no standalone `lsp` tool for now |
| `plan_enter`, `plan_exit`, `OPENCODE_EXPERIMENTAL_PLAN_MODE` | Removed | Simply switch to the built-in read-only `Plan` Agent |
| `todoread`, `todowrite` | `todoread` removed; `todowrite` is now opt-in | Enable `todowrite` via `OPENCODE_FLAGS=todo` or `experimental.todo: true` |
| Top-level `tools` boolean map | Kept, with automatic compatibility migration | New config should use the native `permissions` rule arrays |

---

## Search Tool Internals and Usage Tips

### ripgrep and `.ignore` Rules

Both `grep` and `glob` are powered by `ripgrep` under the hood, which respects `.gitignore` by default, so ignored directories such as `node_modules/` and `dist/` do not appear in the default results.

If you want the AI to search certain build artifacts or directories that `.gitignore` excludes, create a `.ignore` file in the project root to allow them:

```text
!dist/
!build/
```

### Choosing the Right Tool by Scenario

| What You Want to Do | Tool the AI Reaches for First |
| --- | --- |
| Find files by name or directory structure | `glob` (or `read` to list a directory) |
| Look up symbols, strings, or regexes in local source code | `grep` (supports `literal: true` for exact plain text) |
| Check the latest API, an error, or the official docs for a third-party library | `websearch` to search + Code Mode `fetch()` to fetch the doc page |

### Working Around the Default `100`-Result Cap

`grep` and `glob` return at most `100` records by default (`DEFAULT_SEARCH_LIMIT`). When the AI reports that the results were truncated, you can:

- Ask the AI to narrow `path` (for example, search only `src/auth/`) or add `include` (for example, `"*.ts"`);
- Remind the AI to pass a larger `limit`, or to use `literal: true` for exact keyword matching;
- For complex multi-step searches, have the AI compose the filters directly in `execute` (Code Mode) or `shell`.

---

## Related Resources

- [5.5 Permission Control](/en/5-advanced/05-permissions) - Fine-grained permission rules, `--auto` boundaries, and `policies`
- [5.7b Advanced MCP](/en/5-advanced/07b-mcp-advanced) - How MCP and Code Mode work together
- [5.13 Custom Tools](/en/5-advanced/13-custom-tools) - Register your own tools through plugins
- [5.18 Code Formatters](/en/5-advanced/18-formatters) - Automatic formatting after `edit`/`write`/`patch`
- [5.23 Web Search & Fetch](/en/5-advanced/23-web-search) - Configure `websearch` providers and keys
- [Experimental Features Overview](/en/appendix/experimental-features) - The complete list of all `OPENCODE_FLAGS` switches

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.6.3` (tag `v2.6.3`, released 2026-12-17). Every line number can be verified directly with `git -C opencode show v2.6.3:<path>`.

| Feature | File Path | Lines |
| --- | --- | --- |
| Master registry of built-in tool plugins | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L226-L278) | 226-278 |
| Tool snapshot, permission filtering, and Code Mode routing | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool.ts#L620-L701) | 620-701 |
| Direct tools callable inside Code Mode (`offers`) | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool.ts#L659-L679) | 659-679 |
| `execute` availability check | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool.ts#L927-L929) | 927-929 |
| Per-model hiding and the `patch` routing policy | [`packages/core/src/tool/model-policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/model-policy.ts#L1-L38) | 1-38 |
| Default Code Mode membership and naming rules | [`packages/core/src/tool/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/runtime.ts#L403-L410) | 403-410 |
| Session tool snapshot assembly (reads the flags; offers `subagent` only while the depth ceiling has not been reached) | [`packages/core/src/session/context.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/context.ts#L211-L250) | 211-250 |
| `shell` constants: 2-minute default, 10-minute foreground cap, 10 minutes for Code Mode (`v2.7.0`) | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/shell.ts#L35-L38) | 35-38 |
| `shell` tool description (direct: foreground timeout moves to the background; Code Mode: stopped and throws at the deadline) (`v2.7.0`) | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/shell.ts#L53-L70) | 53-70 |
| `shell` direct parameter schema (`command`, `workdir`, `timeout`, `background`) plus the `persistent` addition (`v2.7.0`) | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/shell.ts#L71-L89) / [`shell-persistent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/schema/src/shell-persistent.ts#L12-L21) | 71-89 / 12-21 |
| Code Mode `shell` inputs (no `background`, `timeout` throws at the deadline, plus `persistent`) (`v2.7.0`) | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/shell.ts#L91-L98) | 91-98 |
| `shell` output: `shellID`, `pid`, and other fields (`v2.7.0`) | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/shell.ts#L102-L128) | 102-128 |
| Timeout computation: foreground clamped to 10 minutes, background and Code Mode stopped at the deadline, automations never move to the background (`v2.7.0`) | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/shell.ts#L556-L565) | 556-565 |
| A Code Mode or automation command stopped by its timeout fails the call with `ToolFailure` (the script may catch it) (`v2.7.0`) | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/shell.ts#L735-L740) | 735-740 |
| Error message after a Code Mode or automation timeout (includes `Output so far:`) (`v2.7.0`) | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/shell.ts#L174-L184) | 174-184 |
| Cross-restart reattachment via `reattach()` (`v2.7.0`) | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/shell.ts#L358-L390) | 358-390 |
| `shell` registration: moves into Code Mode and is pinned under `full_codemode`; direct calls use `PersistentInput` (`v2.7.0`) | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/shell.ts#L905-L919) | 905-919 |
| Portable shell permission scanner | [`packages/core/src/shell/permissions.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/shell/permissions.ts#L9-L63) | 9-63 |
| `read` tool and pagination/media constants | [`packages/core/src/tool/read-filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/read-filesystem.ts#L12-L21) | 12-21 |
| `read` moves into Code Mode under `full_codemode` | [`packages/core/src/tool/plugin/read.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/read.ts#L61-L63) | 61-63 |
| `edit` tool and the three-tier matching strategy | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/edit.ts#L19-L35) | 19-35 |
| `edit` view matching and line-ending fidelity implementation | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/edit.ts#L172-L200) | 172-200 |
| `edit` post-write LSP diagnostics are still a to-do comment | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/edit.ts#L272-L274) | 272-274 |
| `edit` moves into Code Mode under `full_codemode` | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/edit.ts#L288-L297) | 288-297 |
| `write` tool definition | [`packages/core/src/tool/plugin/write.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/write.ts#L15-L68) | 15-68 |
| `write` moves into Code Mode under `full_codemode` | [`packages/core/src/tool/plugin/write.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/write.ts#L43-L52) | 43-52 |
| `patch` tool definition | [`packages/core/src/tool/plugin/patch.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/patch.ts#L20-L76) | 20-76 |
| `patch` moves into Code Mode under `full_codemode` | [`packages/core/src/tool/plugin/patch.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/patch.ts#L63-L72) | 63-72 |
| `glob` and `grep` search tools | [`packages/core/src/tool/plugin/glob.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/glob.ts#L16-L29) | 16-29 |
| `grep` parameters and render truncation | [`packages/core/src/tool/plugin/grep.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/grep.ts#L17-L75) | 17-75 |
| Code Mode `fetch()`: per-redirect deny checks (up to 20) and the `opencode:` protocol split (`v2.7.0`) | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L91-L152) | 91-152 |
| Code Mode `fetch()`: `webfetch` permission assertion, per-redirect deny check, and the rejection error text (`v2.7.0`) | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L83-L99) / [`141-L149`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L141-L149) | 83-99 / 141-149 |
| `websearch` tool definition | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/websearch.ts#L13-L38) | 13-38 |
| `websearch` pinned in the Code Mode catalog under `full_codemode` | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/websearch.ts#L51-L54) | 51-54 |
| `subagent` tool definition, inputs, and description | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L19-L68) | 19-68 |
| `subagent` depth check and error | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L101-L109) | 101-109 |
| `subagent` default background dispatch and `sessionID` follow-ups | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L86-L222) | 86-222 |
| `subagent_depth` default of `2` and depth check | [`packages/core/src/session/subagent-depth.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/subagent-depth.ts#L7-L22) | 7-22 |
| `subagent_depth` config schema | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L68-L70) | 68-70 |
| `general` may spawn subagents, `explore` may not | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/agent.ts#L70-L102) | 70-102 |
| `opencode.session.create` / `prompt` (local environment only, registered by default) | [`packages/core/src/tool/plugin/cross-session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/cross-session.ts#L86-L150) | 86-150 |
| Deprecation note for `session_tools` | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L17-L19) | 17-19 |
| `opencode.*` workspace and session tools | [`packages/core/src/tool/plugin/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/opencode.ts#L120-L252) | 120-252 |
| `opencode.session.interrupt` | [`packages/core/src/tool/plugin/session-interrupt.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/session-interrupt.ts#L31-L54) | 31-54 |
| `wait` tool: maximum wait and description | [`packages/core/src/tool/plugin/wait.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/wait.ts#L15-L38) | 15-38 |
| When `wait` registers | [`packages/core/src/tool/plugin/wait.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/wait.ts#L130-L139) · [`wait-guidance.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/wait-guidance.ts#L3-L6) | 130-139 / 3-6 |
| `console_watch.*`: `watch` description, `unattended` parameter | [`packages/core/src/plugin/provider/opencode-watches.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode-watches.ts#L292-L355) | 292-355 |
| `console_watch.*`: `unwatch`, `watches`, `events` | [`packages/core/src/plugin/provider/opencode-watches.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode-watches.ts#L356-L431) | 356-431 |
| When Console event watching is enabled | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L359-L364) | 359-364 |
| `generate_image` description and parameters (16 reference images, `aspect`, `resolution`) | [`packages/core/src/tool/plugin/image-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/image-generate.ts#L59-L93) | 59-93 |
| `generate_image` registration condition (on by default) | [`packages/core/src/tool/plugin/image-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/image-generate.ts#L264-L295) | 264-295 |
| Schemas for `ImageAspect` and `ImageResolution` | [`packages/schema/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/generate.ts#L46-L58) | 46-58 |
| `skill` tool definition | [`packages/core/src/tool/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/skill.ts#L10-L45) | 10-45 |
| `question` tool definition | [`packages/core/src/tool/plugin/question.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/question.ts#L10-L61) | 10-61 |
| `todowrite` experimental tool and the `todo` flag | [`packages/core/src/tool/plugin/todo.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/todo.ts#L10-L58) | 10-58 |
| `browser.*` desktop browser tool registration | [`packages/plugin-browser/src/tools.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin-browser/src/tools.ts#L200-L224) | 200-224 |
| `tool_output` output-truncation default constants | [`packages/core/src/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool-output.ts#L13-L16) | 13-16 |
| Default Agent permissions (`.env` ask rule) | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/agent.ts#L48-L61) | 48-61 |
| v1 `tools` and legacy tool-name compatibility migration | [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/v1/config/migrate.ts#L19-L41) | 19-41 |
| Code Mode automatically strips TypeScript type annotations | [`packages/codemode/src/codemode/codemode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/codemode/src/codemode/codemode.ts#L29-L30) · [`L365-L371`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/codemode/src/codemode/codemode.ts#L365-L371) | 29-30 / 365-371 |
| `execute` description, `sessionID` global, and bindings | [`packages/core/src/codemode/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/codemode/tool.ts#L178-L184) · [`L237-L267`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/codemode/tool.ts#L237-L267) | 178-184 / 237-267 |
| Code Mode modes (`full_codemode`, `codemode_agents`) and extensions | [`packages/core/src/codemode/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/codemode/tool.ts#L152-L163) · [`L208-L212`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/codemode/tool.ts#L208-L212) | 152-163 / 208-212 |
| Tools without a Code Mode override keep their direct definition inside Code Mode | [`packages/core/src/codemode/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/codemode/tool.ts#L1343-L1379) | 1343-1379 |
| `ArrayBuffer` and TypedArray cannot be used as tool arguments | [`packages/codemode/src/codemode/tool-runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/codemode/src/codemode/tool-runtime.ts#L1038-L1066) | 1038-1066 |
| Flag registry (`v2.7.0`: `full_codemode`, `codemode_repl`, `codemode_agents`, and more; `codemode_wait`, `codemode_shell_timeout`, and `subagent_join` have graduated and been removed) | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/schema/src/config/flag.ts#L10-L50) | 10-50 |
| Flags that require explicit opt-in (`todo`, `model_speeds`) (`v2.7.0`) | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/schema/src/config/flag.ts#L56) | 56 |
| Changelog: standalone `webfetch` tool removed, `explore` allows `execute` by default, new `opencode_api` permission, 10-minute default timeout for Code Mode `shell` (`v2.7.0`) | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.7.0/CHANGELOG.md#L10-L27) | 10-27 |
| Changelog: 10-minute foreground `shell` wait cap, `tools.shell()` omits `shellID` and `pid` | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L159-L161) | 159-161 |
| Changelog: default subagent depth of 2, Code Mode upgrades | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L179-L180) | 179-180 |

**Key Constants**:
- `DEFAULT_TIMEOUT_MS = 2 * 60 * 1_000`: the default 2-minute foreground wait for `shell`
- `MAX_TIMEOUT_MS = 10 * 60 * 1_000`: the 10-minute cap on the foreground wait for `shell`; past it the command moves to the background
- `CODEMODE_TIMEOUT_MS = 10 * 60 * 1_000`: the default timeout for the Code Mode `shell` (graduated in `v2.7.0`, pass `0` to disable; there is no longer a `CODEMODE_MAX_TIMEOUT_MS` cap constant)
- `MAX_WAIT_MS = 270_000`: the maximum single wait for the `wait` tool, about 4.5 minutes
- `MAX_READ_LINES = 2000` / `MAX_READ_BYTES = 51200` / `MAX_MEDIA_INGEST_BYTES = 20971520`: per-page and media read limits for `read`
- `DEFAULT_SEARCH_LIMIT = 100`: default maximum number of results for `glob` and `grep`
- `TIMEOUT_MS = 30_000` / `MAX_REDIRECTS = 20`: the default timeout and redirect cap for Code Mode `fetch()` (`v2.7.0`, with no response body size limit)
- `ToolOutput.MAX_LINES = 2000` / `ToolOutput.MAX_BYTES = 51200` / `ToolOutput.RETENTION = 7d`: generic tool-output truncation and on-disk retention period

</details>
