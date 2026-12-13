---
title: "OpenCode Experimental Features: v2.5.1 | OpenCode Tutorial"
description: "Understand OpenCode v2.5.1 experimental features: all 22 feature flags, OPENCODE_FLAGS precedence, experimental config, and where v1 experiments went."
---

# Experimental Features

> Aligned with OpenCode `v2.5.1`: experimental features in `v2` are controlled by `OPENCODE_FLAGS` and the `experimental` field in `opencode.json`. This page covers every feature flag, other experimental settings, and where the v1 experiments went.

## What Are Experimental Features?

The `experimental` field in `v2.5.1` holds two kinds of entries:

1. **Feature flags**: there are 22 in the registry, and each can be controlled with the `OPENCODE_FLAGS` environment variable. In config files, every flag except `rich_media` can be set with `experimental.<flag-name>`; `rich_media` only honors `cli.json` (see below). They are enabled by default in local and dev builds and disabled by default in release builds.
2. **Other experimental settings**: options such as `image_generate`, `video_generate`, and `subagent_depth`. These are settings rather than flags and are independent of the build channel.

Experimental features may be incomplete, and their interfaces may change between releases. Guidelines for enabling them:

- Enable only what you need; there is no reason to turn everything on
- If something breaks, disable the relevant flag first
- Follow the [Changelog](/en/changelog/) to stay on top of changes

---

## Quick Start

### Option 1: the `OPENCODE_FLAGS` environment variable

```bash
# macOS / Linux: add to ~/.zshrc or ~/.bashrc

# Enable a flag
export OPENCODE_FLAGS=artifacts

# Separate multiple flags with commas; prefix with - to disable
export OPENCODE_FLAGS=artifacts,rich_media,-media_blob

# Enable everything except opt-in flags, then exclude individual ones
export OPENCODE_FLAGS=all,-media_blob

# Then reload
source ~/.zshrc
```

::: tip The environment variable must reach the server process
Server-side flags are read from the server process's environment. If the background service is not running yet, `OPENCODE_FLAGS=artifacts opencode` passes the variable to the newly spawned service; if the background service is already running, that prefix has no effect. In that case, restart the service with the variable set (`OPENCODE_FLAGS=artifacts opencode service restart`), or persist it with `opencode service set env OPENCODE_FLAGS artifacts` and then restart. If that is too much hassle, just use the config file.
:::

### Option 2: `experimental` in `opencode.json`

```jsonc
{
  "experimental": {
    "artifacts": true,
    "media_blob": false
  }
}
```

`OPENCODE_FLAGS` takes precedence over the config file: if the same flag is set in both, the environment variable wins.

---

## Flag Precedence and Defaults

Whether a flag ends up enabled is decided in the following order:

| Priority | Source | Description |
| --- | --- | --- |
| 1 | `OPENCODE_FLAGS` | `<flag-name>` or `-<flag-name>`, then `all` |
| 2 | `experimental.<flag-name>` | Read from the highest-priority config that defines `experimental` |
| 3 | `experimental.all_flags: true` | Equivalent to `OPENCODE_FLAGS=all`; setting it to `false` does not disable any flag |
| 4 | Build default | Enabled in local and dev builds; disabled in release builds |

Three exceptions:

- **Opt-in flags**: `todo`, `env_secrets`, and `model_speeds` are not covered by `all` or `all_flags`; they must be named explicitly in `OPENCODE_FLAGS` or `experimental.<flag-name>`.
- **Local builds only**: `opencode_api` is disabled in release builds no matter how you set it.
- **TUI flags**: `rich_media` is read by the TUI itself, which only looks at `OPENCODE_FLAGS` and the `experimental` object in `cli.json`—never at `opencode.json`. `all_flags` in `cli.json` and the TUI's own build channel also take part in resolution, so the TUI and the server can end up with different flag states.

---

## Experimental Feature List

### Complete Feature Flag List (22)

| Flag | Description | Notes |
| --- | --- | --- |
| `artifacts` | Enables interactive Artifacts: pluggable Providers host static artifacts and expose `artifact_create`, `artifact_read`, `artifact_update`, and `artifact_delete` | |
| `rich_media` | Inline video playback in the TUI, a full-screen media viewer, picture-in-picture, and video attachments in prompts | Read on the TUI side; honors only `OPENCODE_FLAGS` and `cli.json` |
| `mcp_apps` | Renders interactive views for MCP Apps (the `io.modelcontextprotocol/ui` extension) in the desktop app | |
| `mcp_skills` | Loads Skills provided by MCP servers (the `io.modelcontextprotocol/skills` extension), named `<server>:<skill>` | |
| `identities` | Lets Providers and remote MCP servers use enterprise login (OIDC) or token commands via top-level `identities` | |
| `home_memory` | Gives sessions a cross-project global `memory/`, `docs/`, and `scripts/` workspace, maintained by a daily maintenance session | |
| `project_overlay` | Loads a personal project overlay from `~/.config/opencode/project/<project-id>/`, which takes precedence over the repository's own `.opencode` | |
| `machines` | Lets tool paths target another machine, e.g. `gpu:/work/train.py` | Required by `opencode machine` |
| `full_codemode` | Enables the full Code Mode | |
| `codemode_repl` | Keeps top-level Code Mode declarations across multiple `execute` calls in the same session, persisted to SQLite | Requires `full_codemode` |
| `codemode_agents` | Lets Code Mode scripts spawn subagents with `agent()` and make single model calls with `llm()` | |
| `sqlite_fts` | Builds a SQLite full-text index of session titles and messages in the background, enabling the `opencode.session.search` and `opencode.session.read` tools | The index is kept up to date once built, even if the flag is turned off |
| `compaction_jobs` | Lists a session's subagents and background tasks at compaction checkpoints so they can still be followed up after compaction | |
| `console_watches` | Watches Slack threads, GitHub PRs, Issues, commits, Actions, and MCP events through OpenCode Console, waking the session when something changes | |
| `model_promotions` | Feeds model promotions from models.dev (limited-time free or discounted models) to the model picker | |
| `model_speeds` | Merges a model's fast and slow service tiers (fast, flex, etc.) into a single "Speed" option for that model | opt-in |
| `litellm` | Offers LiteLLM in `/connect` and loads the models it allows | |
| `media_blob` | Stores media from new sessions in a deduplicated blob table instead of inlining it in every message | |
| `browser_stream_tunnel` | Routes remote desktop browser traffic over a pre-warmed WebSocket transport | |
| `todo` | Enables the experimental `todowrite` tool | opt-in |
| `env_secrets` | Write-only environment secret store: injects secrets into shell commands and redacts them from tool output; provides the `request_secret` tool | opt-in |
| `opencode_api` | Lets Code Mode scripts call the OpenCode HTTP API via `fetch("opencode:///api/...")` | Local and dev builds only |

The server reports the state of three flags—`full_codemode`, `mcp_apps`, and `env_secrets`—to clients via `GET /api/experimental/flag`; inspect it with `opencode api get /api/experimental/flag`.

### 🎨 rich_media: Rich Media in the TUI

Inline video playback, the full-screen media viewer, picture-in-picture, and attaching video to prompts in the TUI are all controlled by `rich_media`. It is a TUI flag, so it must be set in `cli.json` or via the environment variable. `experimental.all_flags: true` in `cli.json` applies to it as well:

```jsonc
// ~/.config/opencode/cli.json
{
  "experimental": {
    "rich_media": true
  }
}
```

```bash
OPENCODE_FLAGS=rich_media opencode
```

The TUI's DevTools bar includes an Experiments panel with clickable toggles. If the flag is already set in `OPENCODE_FLAGS`, it cannot be changed from the panel. For viewing images, pasting images, and the video viewer, see [2.1d Multimodal AI: Images, Video & Artifacts](/en/2-daily/01d-images).

### 🖼️ image_generate and video_generate: Native Image and Video Generation

These two are tool settings rather than flags. `generate_image` and `generate_video` are available by default as long as a connected Provider offers an image or video model.

```jsonc
// opencode.json
{
  "experimental": {
    "image_generate": { "model": "google/gemini-3-pro-image" },
    "video_generate": true
  }
}
```

| Value | Effect |
| --- | --- |
| `true` or omitted | Tool is offered when a matching model exists; the model is chosen by the Agent |
| `{ "model": "providerID/modelID" }` | Sets the default model, used when the Agent does not pick one; falls back to automatic selection if the model is unavailable |
| `false` | Disables the tool (still honored; a source comment notes that the officially supported way to disable it is a permission rule) |

For detailed usage, see [2.1d Multimodal AI: Images, Video & Artifacts](/en/2-daily/01d-images).

### 🧩 artifacts: Interactive Artifacts

Disabled by default in release builds; enable it explicitly:

```jsonc
// opencode.json
{
  "experimental": {
    "artifacts": true
  }
}
```

```bash
OPENCODE_FLAGS=artifacts opencode
```

Once enabled, Agents can publish HTML and static files as previewable pages. See [2.1d Multimodal AI: Images, Video & Artifacts](/en/2-daily/01d-images) for details.

### 🌐 Web Search (Graduated)

The `websearch` tool is registered by default—no flag required. Built-in providers are `exa`, `firecrawl`, `parallel`, `tavily`, and `tinyfish`, selected via top-level `websearch`:

```jsonc
// opencode.json
{
  "websearch": { "provider": "exa" }
}
```

| Value | Effect |
| --- | --- |
| `{ "provider": "exa" }` | Always use a specific provider |
| `{ "provider": "random" }` | Pick one at random; switch after being rate-limited |
| `false` | Disable web search |
| Omitted | Ask on the first search: allow (then pick providers at random), choose a different provider, or disable |

Provider keys are set via their own environment variables, e.g. `EXA_API_KEY` for Exa.

### 🤖 subagent_depth: Subagent Nesting Depth

Subagents run in the background by default—no flag required. How many levels can be nested is controlled by `experimental.subagent_depth`, default `1`, meaning the main Agent can spawn one level of subagents and those subagents cannot spawn their own:

```jsonc
{
  "experimental": {
    "subagent_depth": 2
  }
}
```

Once the limit is reached, the `subagent` tool fails with `Subagent depth limit reached` rather than silently degrading. Before raising it, review your permission boundaries and task costs. For background concurrency usage, see [3.4 Goal Mode & Background Subagents](/en/3-workflow/04-goal-mode).

### ⏰ Automations (Graduated)

Automations are no longer experimental. They are controlled by top-level `automations` and enabled by default:

```jsonc
{
  "automations": false
}
```

Setting `experimental.automations` or `experimental.schedules` now triggers a warning that the field has been removed. For scheduled tasks, Cron, and MCP events, see [3.5 Automations: Cron & Events](/en/3-workflow/05-automations).

### 🌳 Git Worktree (Graduated)

Worktree support requires no flag: the TUI's `/worktrees` command (shown as Manage workspaces in the command palette; it opens the worktree picker dialog), `opencode run --worktree[=name]`, and the Agent tools `worktree_create`, `worktree_list`, and `worktree_remove` are all available out of the box. Top-level `worktree.directory` sets the parent directory for new worktrees:

```jsonc
{
  "worktree": { "directory": "../.worktrees" }
}
```

For the complete workflow, see [5.25 Git Worktree](/en/5-advanced/25-git-worktree).

### 🧰 Code Mode (Graduated)

MCP tools are invoked through Code Mode's `execute` by default—no flag required. Set `"codemode": false` per server to expose them directly again. For additional capabilities, enable the corresponding flags: `full_codemode`, `codemode_repl`, and `codemode_agents`. See [5.7b Advanced MCP](/en/5-advanced/07b-mcp-advanced).

---

## Experimental Settings in opencode.json

Besides the feature flags, `experimental` also holds these settings:

| Field | Type | Description | Default |
| --- | --- | --- | --- |
| `all_flags` | boolean | Enables all non-opt-in flags, equivalent to `OPENCODE_FLAGS=all`; individual flag settings take precedence over it | Unset (build default applies) |
| `image_generate` | boolean or `{ model }` | Settings for the native image generation tool; see above | Auto |
| `video_generate` | boolean or `{ model }` | Settings for the native video generation tool; see above | Auto |
| `subagent_depth` | non-negative integer | Maximum subagent nesting depth | `1` |
| `part_rows` | boolean | Writes each assistant part as its own `session_part` row instead of rewriting the whole message on every event | `true` |
| `location_idle_timeout` | duration string or `false` | How long a directory can go without session activity before its service is unloaded; `false` never unloads | `"60 minutes"` |
| `machine_relays` | URL array or `false` | Iroh relay URLs used by remote machine connections; `false` or `[]` disables relays and uses direct connections only. Takes effect after restarting the service | Public relays |

Fields that still parse but no longer have any effect:

| Field | Status |
| --- | --- |
| `portable_shell_scanner` | Deprecated: the built-in shell permission scanner is always enabled |
| `codemode_vm` | Deprecated: Code Mode always runs in a VM |
| `policies` | Deprecated: use top-level `policies` instead; legacy values are merged automatically |

---

## Where the v1 Experiments Went

The following patterns from older tutorials no longer apply in `v2.5.1`. None of the environment variables in the table below are read by any code anymore, so setting them has no effect. The only exception is the desktop app's WSL launcher script, which still exports `OPENCODE_EXPERIMENTAL_DISABLE_FILEWATCHER`—a leftover that nothing reads either.

### Environment Variables

| v1 Usage | v2.5.1 Status | What to Use Instead |
| --- | --- | --- |
| `OPENCODE_EXPERIMENTAL=true` | No longer read | `OPENCODE_FLAGS=all` or `"experimental": { "all_flags": true }` |
| `OPENCODE_EXPERIMENTAL_WORKSPACES=1`, `/workspaces` | No longer read; the command no longer exists | `/worktrees`, `opencode run --worktree[=name]`, top-level `worktree.directory` |
| `OPENCODE_EXPERIMENTAL_PLAN_MODE`, `plan_exit` tool | Neither the flag nor the tool exists | A read-only Plan Agent is built in—no flag needed, just switch to it manually. Exiting Plan mode is likewise a manual Agent switch |
| `OPENCODE_EXPERIMENTAL_LSP_TOOL`, `OPENCODE_EXPERIMENTAL_LSP_TY` | No longer read; `v2.5.1` has no LSP tool | No replacement |
| `OPENCODE_ENABLE_EXA` | No longer read | `websearch` is available by default; choose a provider via top-level `websearch` |
| `OPENCODE_EXPERIMENTAL_CODE_MODE` | No longer read; Code Mode is enabled by default | `full_codemode`, `codemode_repl`, `codemode_agents` |
| `OPENCODE_EXPERIMENTAL_BACKGROUND_SUBAGENTS` | No longer read; subagents run in the background by default | `experimental.subagent_depth` |
| `OPENCODE_EXPERIMENTAL_OXFMT` | No longer read; oxfmt is now the built-in formatter | Active whenever the project `package.json` depends on `oxfmt`; top-level `formatter` can override |
| `OPENCODE_EXPERIMENTAL_FILEWATCHER`, `OPENCODE_EXPERIMENTAL_DISABLE_FILEWATCHER` | No longer read | `OPENCODE_FILEWATCHER_DISABLE=1` disables watching (legacy `OPENCODE_DISABLE_FILEWATCHER` still works with `1` or `true`); `watcher.ignore` ignores paths |
| `OPENCODE_EXPERIMENTAL_BASH_DEFAULT_TIMEOUT_MS` | No longer read | The `shell` tool's `timeout` parameter (default 120000 ms) |
| `OPENCODE_EXPERIMENTAL_OUTPUT_TOKEN_MAX`, `OPENCODE_EXPERIMENTAL_ICON_DISCOVERY` | No longer read | No replacement |
| `OPENCODE_EXPERIMENTAL_MARKDOWN` | No longer read | `session.markdown` in `cli.json`: `"rendered"` or `"source"` |
| `OPENCODE_EXPERIMENTAL_DISABLE_COPY_ON_SELECT` | No longer read | `terminal.copy: "manual"` in `cli.json` |

### Config Fields

| v1 Usage | v2.5.1 Status | What to Use Instead |
| --- | --- | --- |
| `experimental.automations`, `experimental.schedules` | Removed; loading warns and points to the top-level config | Top-level `automations` |
| `experimental.mcp_timeout` | Auto-migrated | `mcp.timeout.catalog` and `mcp.timeout.execution` |
| `experimental.policies` | Deprecated; merged automatically | Top-level `policies` |
| Top-level `subagent_depth` | Skipped at load time | `experimental.subagent_depth` |
| `experimental.batch_tool`, `experimental.primary_tools`, `experimental.continue_loop_on_deny` | Skipped at load time | No replacement |
| `experimental.openTelemetry` | Skipped at load time | Environment variables `OTEL_EXPORTER_OTLP_ENDPOINT`, `OTEL_EXPORTER_OTLP_HEADERS` |
| `experimental.disable_paste_summary` | Skipped at load time | `prompt.paste: "full"` in `cli.json` |

### The TUI's Own Experiments

The `experimental` object in `cli.json` also holds a few TUI-specific experiments that are unrelated to the flags in `opencode.json`:

| Field | Description | Default |
| --- | --- | --- |
| `new-designs` | Preview new TUI designs | Enabled |
| `session-find` | Search the current session's messages with `/find` | Disabled |
| `client-mcp` | Lets the Agent open a terminal in this TUI (requires server support) | Disabled |

---

## Complete Configuration Example

### Environment Variables

```bash
# ═══════════════════════════════════════════════════════════════
# OpenCode v2.5.1 feature flags
# Add to ~/.zshrc or ~/.bashrc, then source it
# ═══════════════════════════════════════════════════════════════

# Option A: enable everything except opt-in flags, then exclude individual ones
# export OPENCODE_FLAGS=all,-media_blob

# Option B: name flags individually
export OPENCODE_FLAGS=artifacts,rich_media

# Opt-in flags are not covered by all; they must be named explicitly
# export OPENCODE_FLAGS=todo            # Experimental todowrite tool
# export OPENCODE_FLAGS=env_secrets     # Write-only environment secrets
```

### Config File

```jsonc
// opencode.json
{
  "experimental": {
    "artifacts": true,
    "image_generate": { "model": "google/gemini-3-pro-image" },
    "subagent_depth": 1
  },
  "websearch": { "provider": "exa" },
  "worktree": { "directory": "../.worktrees" },
  "automations": true
}
```

---

## FAQ

### Enabled a flag but see no effect?

1. **Check the flag name**: separate flags in `OPENCODE_FLAGS` with ASCII commas, and prefix with `-` to disable.
2. **Opt-in flags ignore `all`**: `todo`, `env_secrets`, and `model_speeds` must be named explicitly.
3. **`opencode_api` is unavailable in release builds**: it only takes effect in local and dev builds.
4. **TUI flags must be set in the right place**: `rich_media` reads `OPENCODE_FLAGS` and `cli.json`; setting it in `opencode.json` has no effect.
5. **Make sure OpenCode has been restarted**: environment variables are read at process startup. After editing a config file, you can run `opencode reload`.
6. **Server-side flags did not reach the background service**: when the background service is already running, an `OPENCODE_FLAGS` prefix on the command line has no effect. Run `opencode service restart` with it set, or use `opencode service set env OPENCODE_FLAGS ...` or the config file instead.
7. **Verify the variable is set**:

   ```bash
   env | grep OPENCODE
   ```

### How do I disable a feature?

Use `-<flag-name>` in `OPENCODE_FLAGS`, or set it to `false` in config:

```bash
export OPENCODE_FLAGS=all,-media_blob
```

```jsonc
{ "experimental": { "media_blob": false } }
```

Once a flag is set via `OPENCODE_FLAGS`, the config file cannot override it, and the TUI's Experiments panel will tell you so.

### Experiencing instability?

Experimental features may have issues:

- Check the [Changelog](/en/changelog/) for the latest changes
- If you run into problems, disable the relevant flag first
- Report issues on [GitHub Issues](https://github.com/anomalyco/opencode/issues)

---

## Related Resources

- [CLI Command Reference](/en/appendix/cli) - Complete list of commands, options, and environment variables
- [Configuration Reference](/en/appendix/config-ref) - In-depth guide to opencode.json
- [Changelog](/en/changelog/) - Track feature changes

## Source Code Reference

> Baseline: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Behavior | Source | Lines |
| --- | --- | --- |
| Feature flag registry (22 flags), opt-in and local-build-only lists | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/flag.ts#L3-L59) | 3-59 |
| Flag resolution: `OPENCODE_FLAGS`, `experimental.<flag-name>`, `all_flags`, build defaults | [`packages/core/src/flag/resolve.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/flag/resolve.ts#L13-L66) | 13-66 |
| `OPENCODE_FLAGS` is read from the server process environment | [`packages/core/src/flag/resolve.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/flag/resolve.ts#L17-L19) | 17-19 |
| Newly spawned background service inherits the current environment; an already running service does not | [`packages/client/src/service-contender.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/service-contender.ts#L19-L29) | 19-29 |
| Background service injects environment variables saved by `service set env` on startup | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L79-L80) | 79-80 |
| Flag service and re-resolution after config changes | [`packages/core/src/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/flag.ts#L29-L56) | 29-56 |
| `experimental` schema: `all_flags`, individual flags, image & video generation, `subagent_depth`, `location_idle_timeout`, `machine_relays` | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/experimental.ts#L10-L63) | 10-63 |
| `machine_relays`, deprecated `policies` | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/experimental.ts#L64-L79) | 64-79 |
| Deprecated fields: `portable_shell_scanner`, `codemode_vm` | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/experimental.ts#L11-L16) | 11-16 |
| Top-level `automations` enabled by default | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L59-L62) | 59-62 |
| Top-level `websearch`, `worktree`, `identities` | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L108-L124) | 108-124 |
| Legacy field list: `batch_tool`, `openTelemetry`, etc. are skipped | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L46-L56) | 46-56 |
| `experimental.mcp_timeout` migrated to `mcp.timeout` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L277-L289) | 277-289 |
| `experimental.policies` merged into top-level `policies` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L451-L494) | 451-494 |
| `experimental.automations`, `schedules` marked as removed | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L496-L527) | 496-527 |
| MCP timeout fields `catalog`, `execution` | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L7-L17) | 7-17 |
| Top-level `websearch` mapped to the default provider | [`packages/core/src/config/plugin/observers.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/observers.ts#L114-L123) | 114-123 |
| `websearch` tool registered by default; provider chosen on first search | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/websearch.ts#L37-L140) | 37-140 |
| Built-in search provider list | [`packages/core/src/plugin/websearch/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/index.ts#L1-L13) | 1-13 |
| Search provider environment variables | [`exa.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/exa.ts#L15-L17) / [`firecrawl.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/firecrawl.ts#L31-L33) / [`parallel.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/parallel.ts#L30-L32) / [`tavily.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/tavily.ts#L22-L24) / [`tinyfish.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/tinyfish.ts#L29-L31) | 15-17, 31-33, 30-32, 22-24, 29-31 |
| TUI reads `OPENCODE_FLAGS` and `cli.json` itself, never `opencode.json` | [`packages/tui/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/flag.ts#L7-L29) | 7-29 |
| `cli.json` path | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L31-L34) | 31-34 |
| `experimental` field in `cli.json` and the TUI experiment for `rich_media` | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L254-L256) | 254-256 |
| TUI-specific experiments `new-designs`, `session-find`, `client-mcp` | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L418-L434) | 418-434 |
| Experiments panel entries and writes | [`packages/tui/src/component/dialog-experiments.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-experiments.tsx#L27-L93) | 27-93 |
| DevTools bar visibility condition | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L507) | 507 |
| `terminal.title`, `terminal.copy`, `prompt.paste` | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L132-L155) | 132-155 |
| `session.markdown` | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L181-L183) | 181-183 |
| Artifacts tools gated by the `artifacts` flag | [`packages/core/src/tool/plugin/artifact.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/artifact.ts#L85-L86) / [`204-292`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/artifact.ts#L204-L292) | 85-86, 204-292 |
| `generate_image` enabled by default; reads `experimental.image_generate` | [`packages/core/src/tool/plugin/image-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/image-generate.ts#L237-L252) / [`406-L416`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/image-generate.ts#L406-L416) | 237-252, 406-416 |
| `generate_video` enabled by default; reads `experimental.video_generate` | [`packages/core/src/tool/plugin/video-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/video-generate.ts#L314-L319) / [`499-L508`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/video-generate.ts#L499-L508) | 314-319, 499-508 |
| `todowrite` tool gated by the `todo` flag | [`packages/core/src/tool/plugin/todo.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/todo.ts#L42-L56) | 42-56 |
| `request_secret` and environment secrets gated by `env_secrets` | [`packages/core/src/tool/plugin/env-secret.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/env-secret.ts#L46-L60) / [`96-L97`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/env-secret.ts#L96-L97) | 46-60, 96-97 |
| Session full-text search tools gated by `sqlite_fts` | [`packages/core/src/tool/plugin/session-search.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/session-search.ts#L53-L76) | 53-76 |
| Subagents run in the background by default | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/subagent.ts#L17-L57) | 17-57 |
| Subagent depth limit error and `subagent_depth` default of `1` | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/subagent.ts#L89-L97) / [`packages/core/src/session/subagent-depth.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/subagent-depth.ts#L8-L21) | 89-97, 8-21 |
| Automation tools read top-level `automations` | [`packages/core/src/tool/plugin/automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/automation.ts#L46-L63) | 46-63 |
| Built-in Agents: the default primary Agent is Build | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/agent.ts#L52-L118) | 52-118 |
| Built-in read-only Plan Agent: `edit` denied by default; plan files can only be written to `~/.opencode/plan/` | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L11-L48) | 11-48 |
| Plan registered as a built-in plugin | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/internal.ts#L224) | 224 |
| `all_flags` in `cli.json` also applies to TUI flags | [`packages/tui/test/component/dialog-experiments.test.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/test/component/dialog-experiments.test.tsx#L18-L31) | 18-31 |
| TUI `/worktrees` command | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L713-L722) | 713-722 |
| `worktree_create`, `worktree_list`, `worktree_remove` tools | [`packages/core/src/tool/plugin/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/opencode.ts#L188-L220) | 188-220 |
| `opencode run --worktree[=name]` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L442-L445) | 442-445 |
| Top-level `worktree.directory` | [`packages/schema/src/config/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/worktree.ts#L5-L9) | 5-9 |
| MCP tools go through Code Mode by default | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L34-L36) | 34-36 |
| `codemode_agents` flag | [`packages/core/src/tool/plugin/codemode-agents.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/codemode-agents.ts#L53-L58) | 53-58 |
| oxfmt is the built-in formatter | [`packages/core/src/formatter/builtins.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/formatter/builtins.ts#L92-L104) | 92-104, 217-220 |
| `shell` tool default timeout of 120 seconds | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L34) / [`72-74`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L72-L74) | 33-34, 72-74 |
| File watcher environment variables | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L144-L150) | 144-150 |
| `watcher.ignore` | [`packages/schema/src/config/watcher.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/watcher.ts#L6-L8) | 6-8 |
| TODO noting the LSP runtime does not exist yet | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/edit.ts#L274) / [`packages/core/src/file-mutation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-mutation.ts#L191) | 274, 191 |
| OTLP endpoint and headers | [`packages/util/src/observability.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability.ts#L20-L49) | 20-49 |
| Usage sites of individual flags: `home_memory`, `litellm`, `mcp_skills`, `mcp_apps`, `media_blob`, `machines` | [`home-memory.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/home-memory.ts#L71-L74) / [`litellm.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/litellm.ts#L161-L164) / [`mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L442-L444) / [`session/blob.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/blob.ts#L262-L272) / [`tool/plugin/machine.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/machine.ts#L51) | 71-74, 161-164, 442-444, 262-272, 51 |
| WSL launcher script still exports the legacy `OPENCODE_EXPERIMENTAL_DISABLE_FILEWATCHER` (no reader) | [`packages/gui-plugins/src/wsl/sidecar.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/wsl/sidecar.ts#L42) | 42 |
