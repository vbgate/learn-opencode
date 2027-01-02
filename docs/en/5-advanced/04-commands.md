---
title: "5.4 Slash Commands: Custom Templates"
subtitle: "Custom slash commands and prompt templates"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.4"
duration: "18 minutes"
practice: "15 minutes"
level: "Advanced"
description: "Master OpenCode v2 custom slash commands: .opencode/commands/*.md, plural commands JSON, $ARGUMENTS/$1, shell injection, subagent, and override rules."
tags:
  - "Commands"
  - "Slash Commands"
  - "commands"
  - "subagent"
prerequisite:
  - "5.2a Agent Quick Start"
---

# 5.4 Slash Commands

> **One-line summary**: Define custom slash commands so you can trigger recurring tasks with `/command-name`—complete with arguments, shell output, a dedicated Agent or model, or an isolated subagent session. This lesson is aligned with the OpenCode `v2.5.1` source code.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/04-commands-notes.mini.webp" alt="Slash Commands Study Notes" data-zoom-src="/images/5-advanced/04-commands-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Create custom slash commands with Markdown files or the top-level plural `commands` key in `opencode.json(c)`
- Use `$ARGUMENTS`, positional arguments (`$1`/`$2`), auto-appended arguments when no placeholders exist, `` !`cmd` `` shell output injection, and `@file` attachments at invocation time
- Configure `agent`, `model` (including `#variant` reasoning variants), and `subagent` background sessions
- Distinguish which Core server built-in commands can be overridden by name and which TUI local commands cannot

---

## Your Current Challenges

- You keep retyping long prompts for repetitive tasks like code reviews, commit messages, and test-failure triage
- After upgrading from v1 to `v2.5.1`, you are unsure whether JSON config expects `"command"` or `"commands"`, or how `subtask` differs from `subagent`
- You created `.opencode/commands/help.md` to override `/help`, or wrote `@src/main.ts` directly inside a template, and neither behaved the way you expected

---

## When to Use This

- When you want to turn frequent personal or team prompts into reusable `/command-name` triggers
- And you don't want to copy-paste boilerplate every time or clutter your main conversation context with one-off tasks

---

## Command File Locations & Loading Rules

The OpenCode server (`ConfigCommandPlugin`) automatically scans both `command/**/*.md` and `commands/**/*.md` across every configuration directory (both singular and plural directories are supported, along with nested subdirectories, hidden files, and symlinks; for new projects, standardize on plural `commands/`):

| Location | Scope | Priority | Notes |
| --- | --- | --- | --- |
| `~/.config/opencode/{command,commands}/**/*.md` | Global | Low | Shared across all projects (honors `$XDG_CONFIG_HOME`) |
| `.opencode/{command,commands}/**/*.md` | Current project & ancestors | Medium | Scans upward from the current directory; closer directories take precedence |
| `command/` or `commands/` under `/etc/opencode/` (Linux), `/Library/Application Support/opencode/` (macOS), or `C:\ProgramData\opencode\` (Windows) | System managed | High | Organization- or machine-level managed configuration with highest priority |

::: tip 💡 Hot Reload: Changes Take Effect Immediately
OpenCode watches `command/` and `commands/` directories in real time (100ms debounce). Creating, editing, renaming, or deleting a `.md` file updates the `/` autocomplete menu without a restart. You can also run `/reload` in the TUI to refresh manually if needed.
:::

### Nested Directory Naming Rules

A command's name is derived from the file path relative to `command/` or `commands/`, stripping the leading directory prefix and trailing `.md` extension and normalizing separators to `/` across all platforms:

```text
.opencode/
└── commands/
    ├── review-file.md      → /review-file
    ├── git/
    │   ├── commit.md       → /git/commit
    │   └── changelog.md    → /git/changelog
    └── test/
        └── coverage.md     → /test/coverage
```

**Same-directory precedence**: Within the same configuration directory, inline commands in `opencode.json(c)` load before `command(s)/**/*.md` files. If both define the same command name, the Markdown file wins.

---

## Two Ways to Configure Commands

### Method 1: Markdown Files (Recommended)

Create `.opencode/commands/test.md`:

```markdown
---
description: "Run tests and analyze failures"
agent: "build"
model: "anthropic/claude-sonnet-4-6#high"
---

Run the full test suite, summarize the failing test cases, and propose a minimal-change fix.
```

Save the file and run `/test` directly from the input box.

### Method 2: JSON / JSONC Configuration

Use the **plural top-level key `"commands"`** in `opencode.json` or `opencode.jsonc`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "commands": {
    // The object key becomes the slash command name
    "test": {
      // template is required in JSON configuration
      "template": "Run the full test suite, summarize the failing test cases, and propose a minimal-change fix.",
      "description": "Run tests and analyze failures",
      "agent": "build",
      "model": "anthropic/claude-sonnet-4-6#high",
      "subagent": false
    }
  }
}
```

::: info 🔄 v1 Config Compatibility Note
OpenCode `v2.5.1` still automatically normalizes the legacy top-level singular `"command"` key and the legacy `"subtask"` field, but new configurations should standardize on plural **`"commands"`** and **`"subagent"`**. If the same command name appears in both `"command"` and `"commands"`, `"commands"` takes precedence. See the [Migration Guide](/en/appendix/migration) for full v1-to-v2 differences.
:::

> **Which should you pick?** Prefer Markdown files for multi-line prompts (easier to read and maintain without escaping newlines); use `opencode.jsonc` for short commands or centralized team distribution.

---

## Configuration Options Explained

The `ConfigCommand.Info` schema defines all supported fields for custom commands:

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `template` | `string` | Yes (Markdown body serves as the template) | Prompt template sent to the model |
| `description` | `string` | No | Short description shown in the `/` autocomplete menu and command list |
| `agent` | `string` | No | Agent ID used to run the command (e.g., `plan`, `build`, or a custom Agent) |
| `model` | `string` or object | No | Overrides the model and reasoning variant; accepts `"provider/model"`, `"provider/model#variant"`, or `{ providerID, model, variant? }` |
| `subagent` | `boolean` | No | **Recommended in v2**. Controls whether to spawn an isolated subagent session so the main context stays clean |
| `subtask` | `boolean` | No | **Deprecated compatibility alias** for `subagent`; if both are specified, `subagent` takes precedence |

### How `agent` and `model` Interact

- **Inline execution (no subagent session)**: If `agent` is set, OpenCode switches the current session to that Agent first. If `model` is set (or the selected `agent` defines its own default `model`), OpenCode also switches the session's active model before sending the expanded template into the current session.
- **Subagent execution**: The parent session's active Agent, model, and message history remain **untouched**. `agent` and `model` (falling back to the selected Agent's model, and then to the parent session's model) apply only to the newly spawned child session.
- **Legacy Markdown `variant` compatibility**: If a `.md` frontmatter still uses the legacy pattern `model: anthropic/claude-sonnet-4-6` alongside a separate `variant: high`, the parser automatically joins them into `anthropic/claude-sonnet-4-6#high`. If `model` already contains `#variant`, the inline suffix wins.

### Exact Behavior of the Three `subagent` Values

| Configuration | Runtime Behavior |
| --- | --- |
| `subagent: true` | **Force background subagent session**: Spawns an isolated child session even if `agent` uses `primary` mode (such as `build`), returning the result to the parent session without polluting its context |
| `subagent: false` | **Force inline execution in the current session**: Runs in the current session even if the selected `agent` has `mode: "subagent"` (or a legacy config sets `subtask: true`) |
| Omitted (unset) | **Follow the Agent's mode**: Spawns a subagent session when the selected `agent` has `mode: "subagent"`; otherwise runs inline in the current session |

---

<AdInArticle />

## Prompt Template Syntax

When a custom command runs, the server-side `evaluateTemplate()` pipeline executes two stages in order: **argument substitution**, followed by **shell command evaluation**.

### 1. `$ARGUMENTS`: All Raw Arguments

Inserts the entire text following the command name verbatim into the template:

```markdown
---
description: "Create a React component"
---

Create a React component named $ARGUMENTS with TypeScript type definitions and basic unit tests.
```

Running `/component Button --with-stories` replaces `$ARGUMENTS` with `Button --with-stories`.

### 2. `$1`, `$2`, `$3`...: Positional Arguments

Splits input arguments on whitespace while preserving single- or double-quoted strings containing spaces (and keeping `[Image N]` image placeholders intact as a single argument):

```markdown
---
description: "Generate a source file in a target directory"
---

Create a file named $1 inside directory $2 with these requirements: $3
```

Invocation:

```text
/create-file auth.ts src/middleware "JWT verification middleware with allowlisted routes"
```

Substituted values:

- `$1` → `auth.ts`
- `$2` → `src/middleware`
- `$3` → `JWT verification middleware with allowlisted routes`

::: warning ⚠️ The Highest-Numbered Placeholder Absorbs Remaining Arguments
The **highest-numbered placeholder** in a template collects that position plus all remaining arguments joined together. For example, if a template only uses `$1` and `$2`, running `/cmd alpha beta gamma` produces:
- `$1` → `alpha`
- `$2` → `beta gamma`

Any positional placeholder beyond the number of supplied arguments (for instance, `$2` when only 1 argument is passed) resolves to an empty string.
:::

### 3. Auto-Append When No Placeholders Are Present

If your template contains neither `$ARGUMENTS` nor positional placeholders (`$1`, `$2`, etc.), OpenCode does not discard extra text typed after the command—it automatically appends that text after a blank line at the end of the template:

```markdown
---
description: "Explain code logic"
---

Explain the core logic and edge cases of the following in clear, plain English step by step.
```

Running `/explain Why does this regex match quoted arguments?` sends the template body followed by a blank line and your question.

### 4. `` !`command` ``: Embed Shell Command Output

Prefix a backtick-wrapped shell command with an exclamation mark (`` !`command` ``) to run it locally before sending the prompt and inline its combined stdout and stderr directly into the template:

```markdown
---
description: "Review the last 10 commits"
---

Recent Git commits:
!`git log --oneline -10`

Summarize the arc of these changes and flag any potential regression risks.
```

**Execution rules**:

- Commands run in the current session's working directory using the shell resolved from configuration (see [5.1a Configuration Basics](/en/5-advanced/01a-config-basics)).
- When a template contains multiple `` !`...` `` blocks, up to 2 execute concurrently by default, and their outputs are inserted back in template order.
- Argument substitution (`$ARGUMENTS` / `$1`) happens before shell execution. If spawning the shell process fails, the entire slash command aborts with an error.

### 5. `@file` File References (Key Change in `v2.5.1`)

::: warning ⚠️ Do Not Write Static `@path` or `@$1` in the Template Body
In OpenCode `v2.5.1`, the server-side template evaluator `evaluateTemplate()` **only handles `$ARGUMENTS`, `$N`, and `` !`command` ``**. It no longer auto-expands hardcoded `@src/foo.ts` references inside a command template into file attachments.
:::

There are two proper ways to include files:

1. **Attach files via `@` autocomplete when invoking the command (recommended)**:
   In the TUI or Desktop input box, type `/review-file @src/components/Button.tsx` and pick the completion item. The client submits the file as an attachment (`files`) alongside the slash command, and the server materializes its contents directly for the model (supporting text, images, PDFs, and directory listings, up to 20 MiB per attachment).
2. **Pass a path in the template or via `$1` and let the Agent call `read`**:
   If the command targets a fixed path or receives a plain-text path argument `$1`, simply write clear instructions for the Agent:

```markdown
---
description: "Review a component at the specified path"
agent: "plan"
---

Read $1 first (or inspect the attached file directly if I attached it with @), then check for:
1. Edge cases and null/undefined handling
2. Performance bottlenecks and unnecessary re-renders
3. Naming conventions and maintainability
```

---

## Complete Practical Examples

### Example 1: File Code Review (`.opencode/commands/review-file.md`)

```markdown
---
description: "Review code quality and edge cases for a target file"
agent: "plan"
---

Carefully review the target code (check attached files first; if only a path `$ARGUMENTS` is provided, read it using the `read` tool):

Focus on:
1. Potential bugs and edge cases
2. Concurrency, error handling, and security issues
3. Performance bottlenecks and maintainability improvements
```

Both invocation styles work:

```text
/review-file @src/auth/callback.ts
/review-file src/auth/callback.ts focus on timeout and retry logic
```

### Example 2: Smart Commit Message (`.opencode/commands/git/commit.md`)

Demonstrates a nested-directory command name (`/git/commit`) paired with shell output injection:

```markdown
---
description: "Generate a commit message from staged changes"
---

Generate a single concise commit message from the staged changes below:

!`git diff --staged`

Requirements:
- Follow Conventional Commits (`feat` / `fix` / `refactor` / `docs` / `chore`)
- Keep the subject line under 50 characters
- Use the body to explain *why* the change was made rather than restating the diff line by line
```

Invocation: `/git/commit`

### Example 3: Context-Isolated Background Translation (`.opencode/commands/translate.md`)

Demonstrates the v2-recommended `subagent: true` option:

```markdown
---
description: "Translate technical text into natural Chinese in an isolated subagent session"
subagent: true
---

Translate the following technical documentation into natural, accurate Chinese while preserving code identifiers and technical terms verbatim:

$ARGUMENTS
```

Invocation: `/translate Streaming tool calls over stdio using newline-delimited JSON`

Because `subagent: true` is set, OpenCode runs this in a background child session without switching your current Agent or model and without cluttering the main conversation history.

---

## Overriding Built-in Commands: What You Can and Cannot Replace

Slash commands in OpenCode `v2.5.1` are split cleanly into **two layers**. Whether a custom command can override a built-in command depends on which layer registers it:

### 1. Overridable: Core Server Built-in Commands (4) and MCP Prompts

Because `ConfigCommandPlugin` runs in the `post` phase of internal plugin loading (after `pre`-phase built-in command plugins), a custom command with the same name can override these server-side commands:

| Built-in Command | Default Behavior | Related Guide |
| --- | --- | --- |
| `/init` | Analyzes repository config and entry points to create or update `AGENTS.md` | [3.3 Project Initialization](/en/3-workflow/03-init) |
| `/review` | Reviews uncommitted changes, or a specific commit, branch, or PR | [Slash Commands Cheatsheet](/en/appendix/commands) |
| `/goal` | Goal-driven autonomous loop that iterates until the Reviewer approves | [3.4 Goal Mode](/en/3-workflow/04-goal-mode) |
| `/automation` | Creates, lists, pauses, resumes, or deletes timer, cron, or MCP event automations | [3.5 Automations](/en/3-workflow/05-automations) |
| `/<server>:<prompt>` | Dynamic prompt commands exposed by connected MCP servers | [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics) |

### 2. Non-Overridable: TUI Local Client Commands

The **39 TUI local commands**—including `/new`, `/clear`, `/sessions`, `/models`, `/variants`, `/agents`, `/themes`, `/settings`, `/compact`, `/undo`, `/redo`, `/export`, `/btw`, `/diff`, `/help`, and `/exit`—are intercepted locally by the client before submission and **cannot** be overridden by files like `.opencode/commands/help.md`.

> **v1 removal note**: Legacy commands `/details`, `/share`, `/unshare`, and `/summarize` have been removed in `v2.5.1`. For the complete table of all 43 built-in slash commands (including aliases, keybinds, and cross-client differences), see the [Slash Commands Cheatsheet](/en/appendix/commands). Note that `/undo` and `/redo` also roll back or restore file edits via snapshots inside Git repositories; if your main config sets `"snapshots": false` (v2 plural key), they revert only session messages without restoring files.

### Override Example: Customizing `/review` for Your Team

Create `.opencode/commands/review.md` to replace the default `/review` prompt:

```markdown
---
description: "Review current changes against team standards"
agent: "plan"
---

Inspect the current uncommitted Git changes:

!`git status --short`
!`git diff`

Verify every item on our team Code Review checklist:
1. Are there any unhandled async errors or missing null checks?
2. Do API changes include matching type definition and test updates?
3. Were any hardcoded secrets or stray debug logs introduced?

If additional focus areas were provided, prioritize them: $ARGUMENTS
```

Once saved, running `/review` uses your team's custom prompt. Project-level definitions override global ones, and deleting the file immediately restores the built-in `/review`.

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| New command does not appear in `/` autocomplete | File is outside `command/` or `commands/`, or invalid YAML frontmatter caused it to be skipped | Place the file under `.opencode/commands/xxx.md`; wrap a value that contains a colon **as a whole** in quotes (`description: "Deploy: step by step"`), but never start a value with a quote and append bare text (e.g. `argument-hint: "<task>" [--session]` silently drops the whole file — see [Troubleshooting Section 10](../appendix/troubleshoot#frontmatter-leading-quote-skipped)); search the log for `command file skipped` to locate it, and saving triggers a hot reload |
| Custom `/help` or `/new` does nothing | TUI local commands take precedence over server-side custom commands and cannot be overridden | Pick a non-conflicting name (e.g., `/project-help`); only `/init`, `/review`, `/goal`, `/automation`, and MCP Prompts can be overridden |
| `@src/a.ts` inside a template does not attach the file | The `v2.5.1` template evaluator does not parse static `@path` references | Attach the file with `@` autocomplete in the input box at invocation time, or instruct the Agent to call `read` on `$1` |
| `$2` swallows multiple trailing words | The highest-numbered placeholder absorbs all remaining arguments by design | Add `$3` when you need finer splitting, or switch to `$ARGUMENTS` |
| JSON config fails schema validation | Missing required `template` field or outdated structure | Use top-level plural `"commands"` and include a string `"template"` field in every command entry |
| `subagent` unexpectedly spawns (or skips) a child session | Overlooked how `subagent` interacts with the target Agent's `mode` | Explicitly set `subagent: true` (force child session) or `subagent: false` (force inline execution and override legacy `subtask`) |
| `` !`cmd` `` fails during execution | Binary is missing from `PATH` or fails in the current working directory | Run the command manually in the project root terminal first to verify it succeeds before embedding it |

---

## Related Resources

- [Slash Commands Cheatsheet](/en/appendix/commands) — All 43 OpenCode v2.5.1 built-in commands, aliases, and cross-client differences
- [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) — 9-layer configuration precedence, JSONC syntax, and hot reload
- [5.2a Agent Quick Start](/en/5-advanced/02a-agent-quickstart) — Build dedicated Agents to pair with your custom slash commands
- [Migration Guide](/en/appendix/migration) — Migrate from v1 `command`/`subtask` to v2 `commands`/`subagent`

---

## Lesson Summary

You learned how to:

1. Define custom slash commands in `.opencode/commands/**/*.md` (supporting singular/plural directories and nested paths) or under top-level plural `"commands"` in `opencode.jsonc`, with automatic hot reload on save
2. Control execution identity, model selection, and context isolation with `description`, `agent`, `model` (including `#variant`), and `subagent`
3. Build reusable prompt templates with `$ARGUMENTS`, `$1`/`$2`, auto-appended arguments, `` !`cmd` `` shell output injection, and invocation-time `@file` attachments
4. Distinguish overridable Core server built-in commands (`/init`, `/review`, `/goal`, `/automation`, and MCP Prompts) from non-overridable TUI local commands

---

## Next Lesson Preview

> In the next lesson, we'll cover **[5.5 Permission Control](/en/5-advanced/05-permissions)** to establish clear security boundaries using native v2 `permissions` rule arrays and managed `policies`.

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Feature | File Path | Lines |
| --- | --- | --- |
| Top-level config schema plural `commands` definition | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L99-L101) | 99-101 |
| All `ConfigCommand.Info` fields (`template`, `description`, `agent`, `model`, `subagent`, deprecated alias `subtask`) | [`packages/schema/src/config/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/command.ts#L7-L14) | 7-14 |
| `model` field formats (`provider/model#variant` and structured object) | [`packages/schema/src/config/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/model.ts#L12-L39) | 12-39 |
| Custom command loading, `{command,commands}/**/*.md` scanning, subagent spawning, and `evaluateTemplate()` evaluation | [`packages/core/src/config/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/command.ts#L24-L224) | 24-224 |
| Command directory watcher and 100ms debounced hot reload | [`packages/core/src/config/plugin/entry-observer.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/entry-observer.ts#L37-L83) | 37-83 |
| Markdown frontmatter parsing and legacy `variant` joining (`joinLegacyVariant`) | [`packages/core/src/config/markdown.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/markdown.ts#L4-L30) | 4-30 |
| Normalizing legacy `command` key into `commands` and v1 `subtask` migration | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L119-L132) / [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L65-L73) | 119-132, 65-73 |
| Global, upward project, and system-managed directory discovery and merge order | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/discovery.ts#L28-L39) / [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L303-L427) | 28-39, 303-427 |
| Server command registry and `parseArguments()` quoted-argument parsing | [`packages/core/src/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/command.ts#L53-L110) | 53-110 |
| Session command dispatch and materializing `@file` attachments with prompts | [`packages/core/src/session/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/command.ts#L11-L38) / [`packages/core/src/session/prompt.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/prompt.ts#L34-L91) | 11-38, 34-91 |
| Registration of Core built-in `/init`, `/review`, `/goal`, `/automation`, and MCP Prompts | [`packages/core/src/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command.ts#L29-L97) / [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal.ts#L351-L375) / [`packages/core/src/tool/plugin/automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/automation.ts#L164-L179) | 29-97, 351-375, 164-179 |
| Internal plugin `pre`/`post` phase ordering (allowing `ConfigCommandPlugin` to override Core built-ins) | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/internal.ts#L214-L289) | 214-289 |
| TUI local command interception and submitting server commands with attachments | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1301-L1319) / [`#L1491-L1508`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1491-L1508) | 1301-1319, 1491-1508 |
| `/undo` and `/redo` session snapshot rollback and restore implementation | [`packages/core/src/session/revert.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/revert.ts#L22-L84) | 22-84 |

**Key functions & constants**:
- `sourceDirectories = ["command", "commands"]`: Singular and plural command directories scanned and watched
- `evaluateTemplate()`: Runs `$ARGUMENTS`/`$N` last-placeholder aggregation, no-placeholder auto-append, and `` !`cmd` `` shell output injection (max concurrency 2)
- `Command.parseArguments()`: Splits arguments on whitespace while preserving quoted strings and `[Image N]` placeholders
- `ConfigMarkdown.joinLegacyVariant()`: Automatically merges a standalone legacy `variant` field in Markdown frontmatter into `model`

</details>
