---
title: "5.17 Built-in Tools: v2 Tool Landscape & Permission Control | OpenCode Tutorial"
subtitle: "OpenCode Built-in Tools Explained"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.17"
duration: "20 minutes"
practice: "10 minutes"
level: "Advanced"
description: "Learn every OpenCode v2.5.1 built-in tool: parameters, activation conditions, direct vs Code Mode tools, model routing, permission rules, and v1 migration."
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

> Aligned with OpenCode `v2.5.1`: this lesson gives a complete tour of how v2 exposes its built-in tools, their parameters and behavior, how permissions control them, and what was renamed or removed relative to v1.

## Course Notes

Tools are the hands and feet an LLM uses to work in your codebase and on your machine. OpenCode `v2.5.1` ships with a complete set of built-in tools for reading and writing files, running commands, searching, web access, multimodal media, and workspace management, and you can extend them further through [Custom Tools](/en/5-advanced/13-custom-tools) or [MCP Servers](/en/5-advanced/07a-mcp-basics).

::: info 🤔 How v2 Exposes Tools: Direct vs Code Mode
Unlike v1, which loaded every tool into the model context in one go, OpenCode v2 uses two channels side by side by default:

1. **Direct tools**: high-frequency core tools (such as `read`, `edit`, `write`/`patch`, `shell`, `glob`, `grep`, `webfetch`, `websearch`, `subagent`, `skill`, and `question`) appear directly in the model's native tool list.
2. **Code Mode tools (called through the `execute` sandbox)**: supporting built-in tools (such as `opencode.*`, `automation.*`, `browser.*`, and `generate_image`) and MCP tools are tucked into Code Mode by default. The model runs short JavaScript through the `execute` tool, looking tools up with `search(...)` inside the sandbox and calling them with `tools.<namespace>.<tool>(...)`. This saves context tokens and allows parallel composition with `Promise.all`.

If you deny `execute` in your permissions, OpenCode automatically falls back and re-exposes the permitted Code Mode tools as direct tools. Meanwhile, once the experimental `full_codemode` flag is enabled, the core tools move into Code Mode as well, and `glob`, `grep`, and `webfetch` are hidden at the same time.
:::

---

## Routing by Model and Activation Conditions at a Glance

Not every built-in tool shows up in every session. OpenCode assembles the tool list dynamically according to the **model policy**, the **available model types**, the **top-level configuration**, and **feature flags**.

### 1. Default Direct Core Tools

| Tool | Description | Activation Condition |
| --- | --- | --- |
| `read` | Reads text files, directories, images, PDFs, and audio/video files | Enabled by default |
| `edit` | Modifies files with exact find-and-replace | Enabled by default; **automatically hidden for GPT-5+ models**, which use `patch` instead |
| `write` | Creates or overwrites an entire file | Enabled by default; **automatically hidden for GPT-5+ models**, which use `patch` instead |
| `patch` | Applies multi-file patches (add/modify/delete/move) | **Enabled only for GPT-5+ models** (`gpt-*` but not `gpt-4*` or `oss`); automatically hidden for all other models |
| `shell` | Runs terminal commands in the project environment (v1's `bash`) | Enabled by default |
| `glob` | Finds file paths by wildcard pattern | Enabled by default; hidden when `full_codemode` is on |
| `grep` | Searches file contents with ripgrep | Enabled by default; hidden when `full_codemode` is on |
| `webfetch` | Fetches web pages as text, Markdown, or HTML | Enabled by default; hidden when `full_codemode` is on |
| `websearch` | Searches the web (now a stable feature) | Enabled by default; hidden when set to `"websearch": false` at the top level |
| `subagent` | Runs a dedicated Agent in a background child session (v1's `task`) | Enabled by default |
| `skill` | Loads a Skill's instructions and resource directory by ID | Enabled by default |
| `question` | Asks the user structured multiple-choice questions | Enabled by default (disabled by default for the `general` subagent) |

### 2. Code Mode Tools Enabled by Default

| Namespace / Tool | Description | Notes |
| --- | --- | --- |
| `opencode.session.rename` / `interrupt` | Renames or interrupts a session | Enabled by default |
| `opencode.session.move` | Moves a session to a different directory | Only available on the local host |
| `opencode.worktree_create` / `worktree_list` / `worktree_remove` | Creates, lists, and removes Git worktrees | Only available on the local host; `worktree_remove` reuses the `edit` permission |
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
| `request_secret` | Direct | `env_secrets` (opt-in) | Requests an environment secret from the user through a masked, write-only interface |
| `cancel` | Direct | `full_codemode` | Cancels a running background task or subagent |
| `structured_output` | Direct | `codemode_agents` | Visible only to child sessions that Code Mode `agent()` spawns with a schema |
| `opencode.artifact_create` / `read` / `update` / `delete` | Code Mode | `artifacts` | Creates and manages interactive HTML/static artifacts |
| `opencode.session.search` / `read` | Code Mode | `sqlite_fts` | Full-text searches and reads past session content |
| `cd` and `machine.list` / `copy` / `move` / `forward` / `unforward` | Code Mode | `machines` | Switches the working directory across machines, transfers files, and forwards ports (`machine.*` is registered only in the local-machine environment) |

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

In `v2.5.1`, the recommended way to switch tools on and off and set fine-grained boundaries is the top-level **`permissions`** (plural) and **`agents.<name>.permissions`** rule arrays. Rules are evaluated in order, and **the last matching rule wins**:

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

A few permission-action mappings that are easy to get wrong:

- **`edit` covers four write operations**: `edit`, `write`, `patch`, and `opencode_worktree_remove` all share `action: "edit"`. Denying `edit` filters all four out of the model's tool list at once.
- **Action names for namespaced Code Mode tools**: they are flattened to `<namespace>_<tool>` (`.` replaced by `_`), for example `automation_create` and `opencode_session_move`; `browser.*`, by contrast, uniformly uses `action: "browser"`.
- **Turning Code Mode off**: if you configure `{ "action": "execute", "resource": "*", "effect": "deny" }`, the tool snapshot automatically falls back and re-exposes the remaining permitted Code Mode tools as direct tools.
- **Organization/enterprise-level hard constraints**: top-level `policies` (such as `tool.use`, `experimental.tool.auto`, and `experimental.permission.save`) can enforce policies that ordinary saved authorizations cannot bypass. See [5.5 Permission Control](/en/5-advanced/05-permissions).

::: tip Are v1's `tools` and `permission` syntax still compatible?
Yes. If you still have v1-era config such as `"tools": { "bash": false, "write": false }` or `"permission": { ... }`, `v2.5.1` converts it into `permissions` rule arrays automatically at load time and maps the old tool names to the new action names: `bash` → `shell`, `task` → `subagent`, `write`/`patch`/`apply_patch` → `edit`, `experimental_image_generate` → `generate_image`, and `experimental_video_generate` → `generate_video`. For any new config, though, use v2-native `permissions` directly to avoid the precedence confusion that comes from mixing the two.
:::

### Adjusting the Global Output Truncation Threshold: `tool_output`

When a tool returns overly long text, OpenCode writes the full content to a managed directory (`tool-output/`, retained for 7 days by default) and returns only a truncated preview to the model. You can adjust the default thresholds in `opencode.json` (by default 2000 lines / 51200 bytes, i.e. 50 KiB):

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
| `timeout` | number | No | Timeout in milliseconds, default `120000` (2 minutes). When it expires, a foreground command automatically moves to the background, and a background command is terminated |
| `background` | boolean | No | When set to `true`, the command runs in the background immediately and returns a `shellID`; you are notified automatically when it finishes, with no need to append `&` |

**Safety and Runtime Behavior**:
- **Built-in portable shell scanner**: no longer relies on `tree-sitter-bash`; it statically parses the subcommand prefix in a command (two-word prefixes such as `git status`, `docker ps`, or `npm run`, so that the whole of `docker` is not allowed by mistake) and its directory arguments.
- **Guard for commands that cannot be statically analyzed**: if a command contains dynamic constructs such as `eval` that leave the scanner unable to analyze it, and the current policy has any `deny` rule for `shell` configured, OpenCode refuses to run it outright with an error. With no `deny` rule configured, it still triggers the wildcard `external_directory` check, and the approval cannot be saved as a permanent allow rule.
- **Environment variable injection**: `OPENCODE_SESSION_ID` is injected automatically.
- **Large output spills to disk**: the full output is written to a background file; past the limit, a truncated tail is returned along with `fullOutputPath`.
- In `full_codemode` mode, the `shell` tool inside Code Mode omits the `timeout` and `background` parameters, and the command runs until it exits.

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

**v2.5.1 Matching and Write Mechanics**:
- **Three-tier matching strategy**: it first performs an exact match on the LF view; if that misses, it retries while ignoring typographic quotes, dashes, and special-space variants; if that still misses, it matches line by line ignoring the trailing whitespace on each line.
- **Newline fidelity**: the original file's LF / CRLF newline style is preserved automatically (even in files with mixed line endings, each matched region keeps its own); only when `oldString` and `newString` differ solely by `\r` are the newline characters themselves changed, byte for byte.
- **No mandatory `read` beforehand**: `v2.5.1` removed the hard requirement to call `read` before editing; a diff preview is still generated before the write, and the `edit` and external-directory permissions are still checked.
- **Formatting after the write**: once the write succeeds and the UTF-8 BOM has been preserved, any enabled [code formatters](/en/5-advanced/18-formatters) are triggered automatically. Note: in the `v2.5.1` source, the LSP-diagnostics hookup after `edit`/`write` is still pending integration.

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

### webfetch

Fetches the content of a specified HTTP/HTTPS page in read-only mode and converts it to Markdown, plain text, or raw HTML.

::: details AI Call Parameters and Limits

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `url` | string | Yes | URL starting with `http://` or `https://` (embedding a username/password in the URL is not allowed) |
| `format` | string | No | Return format: `markdown` (default), `text`, or `html` |
| `timeout` | number | No | Timeout in seconds; default `30` seconds, maximum `120` seconds |

**v2.5.1 Safety and Content Limits**:
- **Text content only**: accepts textual MIME types such as `text/*`, JSON, XML, and JavaScript; images and binary files are rejected outright with an error (unlike v1, `webfetch` in `v2.5.1` no longer converts page images into base64 attachments).
- **Manual redirect following**: follows at most `10` hops (`MAX_REDIRECTS`), and the target URL of every hop is re-checked against the `deny` rules for `webfetch`, so a 302 cannot slip past the blocklist.
- Response body size is capped at `5 MiB` (`MAX_RESPONSE_BYTES`); when a Cloudflare challenge is encountered, it automatically retries once with a downgraded User-Agent.

:::

### websearch

Searches the web for up-to-date information; it has graduated from a v1 experimental feature to a built-in tool that is on by default.

::: details AI Call Parameters and Provider Configuration

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `query` | string | Yes | The search query |

- **No `OPENCODE_ENABLE_EXA` needed**: configure providers through the top-level `websearch` field in `opencode.json` (built-in support for `exa`, `firecrawl`, `parallel`, `tavily`, and `tinyfish`, or set it to `"random"` to rotate through them at random and switch when rate-limited); set it to `false` to turn it off completely.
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
- **Nesting depth limit**: controlled by `experimental.subagent_depth`, default `1` (the main Agent can spawn one level of subagents, and those subagents cannot spawn any further). See [3.4 Goal Mode & Background Subagents](/en/3-workflow/04-goal-mode) for details.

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

### Other Built-in Tools at a Glance

- **Native image and video generation (`generate_image`, `generate_video`)**: available in Code Mode automatically once a provider with image/video models is connected; they run asynchronously in the background and report the path of the result. See [2.1d Multimodal Conversations & Interactive Publishing](/en/2-daily/01d-images).
- **Automations (`automation.*`)**: create, list, pause, resume, and delete scheduled, cron, or MCP-event-triggered tasks. See [3.5 Automations](/en/3-workflow/05-automations).
- **Workspace and session management (`opencode.*`)**: includes `worktree_create` / `worktree_list` / `worktree_remove`, `opencode.session.rename` / `move` / `interrupt`, `opencode.models`, and MCP resource/event reads. For hands-on worktree usage see [5.25 Git Worktree](/en/5-advanced/25-git-worktree).
- **Desktop built-in browser (`browser.*`)**: opens web pages or local files in the OpenCode desktop app, operates tabs, and reads page state.
- **Experimental on-demand tools**: `todowrite` (`todo`), `request_secret` (`env_secrets`), `opencode.artifact_*` (`artifacts`), `opencode.session.search`/`read` (`sqlite_fts`), `cancel` (`full_codemode`), and `cd`/`machine.*` (`machines`). See [Experimental Features Overview](/en/appendix/experimental-features) for every flag in detail.

---

## v1 → v2.5.1 Tool Changes and Removals

If you are upgrading from OpenCode v1, this table will bring you up to speed on what changed:

| v1 Tool / Config | Status in v2.5.1 | What to Use Instead |
| --- | --- | --- |
| `bash` | Renamed to `shell` | The required `description` parameter was dropped and `background` added; the old permission name `bash` is mapped automatically for compatibility |
| `task` | Renamed to `subagent` | Runs in the background by default and reports back automatically; the old permission name `task` is mapped automatically for compatibility |
| `apply_patch` | Unified into `patch` | Provided automatically to GPT-5+ models; the old permission name `apply_patch` is mapped automatically to `edit` |
| `list` | Removed | Use `read` (native directory pagination) or `glob` |
| `multiedit` | Removed | For several changes in one file, call `edit` multiple times, use `replaceAll: true`, or use `patch` |
| `batch`, `experimental.batch_tool` | Removed | Rely on the model's native parallel tool calls, or use `Promise.all` inside Code Mode `execute` |
| `codesearch`, `OPENCODE_ENABLE_EXA` | `codesearch` removed; the environment variable is no longer read | Use `websearch`, now a stable feature (configure providers through the top-level `websearch` field) |
| `lsp`, `OPENCODE_EXPERIMENTAL_LSP_TOOL` | Removed; the environment variable is no longer read | `v2.5.1` has no standalone `lsp` tool for now |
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
| Check the latest API, an error, or the official docs for a third-party library | `websearch` to search + `webfetch` to fetch the doc page |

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
- [Experimental Features Overview](/en/appendix/experimental-features) - The complete list of all 22 `OPENCODE_FLAGS` switches

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| Master registry of built-in tool plugins | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/internal.ts#L214-L289) | 214-289 |
| Tool snapshot, permission filtering, and Code Mode routing | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L619-L697) | 619-697 |
| `execute` availability check | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L911-L913) | 911-913 |
| Per-model hiding and the `patch` routing policy | [`packages/core/src/tool/model-policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/model-policy.ts#L1-L38) | 1-38 |
| Default Code Mode membership and naming rules | [`packages/core/src/tool/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/runtime.ts#L377-L384) | 377-384 |
| `shell` tool definition and timeout/background behavior | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L81) | 33-81 |
| Portable shell permission scanner | [`packages/core/src/shell/permissions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/shell/permissions.ts#L9-L63) | 9-63 |
| `read` tool and pagination/media constants | [`packages/core/src/tool/read-filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/read-filesystem.ts#L12-L21) | 12-21 |
| `edit` tool and the three-tier matching strategy | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/edit.ts#L19-L35) | 19-35 |
| `edit` view matching and line-ending fidelity implementation | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/edit.ts#L176-L185) | 176-185 |
| `write` tool definition | [`packages/core/src/tool/plugin/write.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/write.ts#L15-L68) | 15-68 |
| `patch` tool definition | [`packages/core/src/tool/plugin/patch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/patch.ts#L20-L76) | 20-76 |
| `glob` and `grep` search tools | [`packages/core/src/tool/plugin/glob.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/glob.ts#L16-L29) | 16-29 |
| `grep` parameters and render truncation | [`packages/core/src/tool/plugin/grep.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/grep.ts#L17-L75) | 17-75 |
| `webfetch` text limits and redirect validation | [`packages/core/src/tool/plugin/webfetch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/webfetch.ts#L13-L76) | 13-76 |
| `websearch` tool definition | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/websearch.ts#L13-L55) | 13-55 |
| `subagent` tool definition | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/subagent.ts#L17-L57) | 17-57 |
| `skill` tool definition | [`packages/core/src/tool/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/skill.ts#L10-L45) | 10-45 |
| `question` tool definition | [`packages/core/src/tool/plugin/question.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/question.ts#L10-L61) | 10-61 |
| `todowrite` experimental tool and the `todo` flag | [`packages/core/src/tool/plugin/todo.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/todo.ts#L10-L58) | 10-58 |
| `opencode.*` workspace and session tools | [`packages/core/src/tool/plugin/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/opencode.ts#L120-L252) | 120-252 |
| `browser.*` desktop browser tool registration | [`packages/plugin-browser/src/tools.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin-browser/src/tools.ts#L200-L224) | 200-224 |
| `tool_output` output-truncation default constants | [`packages/core/src/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool-output.ts#L13-L16) | 13-16 |
| Default Agent permissions (`.env` ask rule) | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L61) | 48-61 |
| v1 `tools` and legacy tool-name compatibility migration | [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L29-L41) | 29-41 |

**Key Constants**:
- `DEFAULT_TIMEOUT_MS = 120000`: the default 2-minute timeout for `shell`
- `MAX_READ_LINES = 2000` / `MAX_READ_BYTES = 51200` / `MAX_MEDIA_INGEST_BYTES = 20971520`: per-page and media read limits for `read`
- `DEFAULT_SEARCH_LIMIT = 100`: default maximum number of results for `glob` and `grep`
- `MAX_RESPONSE_BYTES = 5242880` / `MAX_REDIRECTS = 10`: response size and redirect limits for `webfetch`
- `ToolOutput.MAX_LINES = 2000` / `ToolOutput.MAX_BYTES = 51200` / `ToolOutput.RETENTION = 7d`: generic tool-output truncation and on-disk retention period

</details>
