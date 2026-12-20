---
title: "OpenCode Experimental Features: v2.6.3 | OpenCode Tutorial"
description: "Master OpenCode v2.6.3 experimental features: 29 feature flags, opt-in and local-build lists, graduated features, other settings, and where v1 experiments went."
---

# Experimental Features

> Aligned with OpenCode `v2.6.3`: experimental features in `v2` are controlled by `OPENCODE_FLAGS` and the `experimental` field in `opencode.json`. This page rounds up every feature flag, the other experimental settings, and where the v1 experiments went.

## What Are Experimental Features?

The `experimental` field in `v2.6.3` holds two kinds of entries:

1. **Feature flags**: there are 29 in the registry, and each can be controlled with the `OPENCODE_FLAGS` environment variable. In config files, every flag except `rich_media` can be set with `experimental.<flag-name>`; `rich_media` only honors `cli.json` (see below). They are enabled by default in local and dev builds and disabled by default in release builds.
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

# Separate multiple flags with commas; prefix a flag with - to disable it
export OPENCODE_FLAGS=artifacts,rich_media,-media_blob

# Enable everything except opt-in flags, then exclude individual ones by prefixing them with -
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

- **Opt-in flags**: `todo`, `codemode_wait`, `env_secrets`, `model_speeds`, and `idle_compaction` are not covered by `all` or `all_flags`; they must be named explicitly in `OPENCODE_FLAGS` or `experimental.<flag-name>`.
- **Local builds only**: `opencode_api` is disabled in release builds no matter how you set it.
- **TUI flags**: `rich_media` is read by the TUI itself, which only looks at `OPENCODE_FLAGS` and the `experimental` object in `cli.json`—never at `opencode.json`. `all_flags` in `cli.json` and the TUI's own build channel also take part in resolution, so the TUI and the server can end up with different flag states.

---

## Experimental Feature List

### Complete Feature Flag List (29)

The table below follows the order of the registry (`ConfigFlag.registry`). "opt-in" in the Notes column means the flag is off by default in every build and must be named explicitly to be enabled.

| Flag | Description | Notes |
| --- | --- | --- |
| `todo` | Enables the experimental `todowrite` tool | opt-in |
| `media_blob` | Stores media from new sessions in a deduplicated blob table instead of inlining it in every message | |
| `session_asset` | Lists a session's images, videos, audio, and documents at `GET /api/experimental/session/:sessionID/asset`, backed by a server-side index that `session.asset.*` events keep up to date | Added after `v2.5.1` |
| `artifacts` | Enables interactive Artifacts: pluggable Providers host static artifacts and expose `artifact_create`, `artifact_read`, `artifact_update`, and `artifact_delete` | |
| `console_watches` | Watches Slack threads, GitHub PRs, Issues, commits, Actions, and MCP events through OpenCode Console, waking the session when something changes | |
| `model_promotions` | Feeds model promotions from models.dev (limited-time free or discounted models) to the model picker | |
| `model_speeds` | Merges a model's fast and slow service tiers (fast, flex, etc.) into a single "Speed" option for that model | opt-in |
| `full_codemode` | Enables the full Code Mode | |
| `codemode_wait` | Offers the `wait` tool for background tasks | opt-in; requires `full_codemode`; no longer offered once `subagent_join` is enabled |
| `subagent_join` | Lets subagent work join before it reports: a shell can be marked persistent so it keeps running after its session reports, and the `wait` tool is no longer offered | Added after `v2.5.1` |
| `codemode_repl` | Keeps top-level Code Mode declarations across multiple `execute` calls in the same session, persisted to SQLite | Requires `full_codemode` |
| `codemode_shell_timeout` | Gives the `shell` tool in Code Mode a `timeout` parameter (default 10 minutes, max 2 hours) that stops the command when time is up and returns the output so far (`timedOut: true`) instead of letting it run until it exits | Added after `v2.5.1` |
| `codemode_agents` | Use `agent()` for a subagent with tools or `llm()` to process text supplied by the script | Since `v2.6.5`, `llm()` is stateless. Include the context in the prompt. It creates no child session and records usage against the parent session. |
| `machines` | Lets tool paths target another machine, e.g. `gpu:/work/train.py` | Required by `opencode machine` |
| `home_memory` | Gives sessions a cross-project global `memory/`, `docs/`, and `scripts/` workspace, tidied by a daily maintenance session | |
| `project_overlay` | Loads a personal project overlay from `~/.config/opencode/project/<project-id>/` that takes precedence over the repository's own `.opencode` | |
| `opencode_api` | Lets Code Mode scripts call the OpenCode HTTP API via `fetch("opencode:///api/...")` | Local and dev builds only |
| `idle_compaction` | Prepares a compaction summary for idle sessions with at least 200k input tokens before the prompt cache expires, and uses it directly on a cold resume | opt-in; added after `v2.5.1` |
| `compaction_jobs` | Lists a session's subagents and background tasks at compaction checkpoints so they can still be followed up after compaction | |
| `sqlite_fts` | Builds a SQLite full-text index of session titles and messages in the background, enabling the `opencode.session.search` and `opencode.session.read` tools | The index is kept up to date once built, even if the flag is turned off |
| `portkey` | Offers Portkey in `/connect` and loads the models a Portkey API key can use, with limits, capabilities, and prices from models.dev | Added after `v2.5.1` |
| `bifrost` | Offers Bifrost in `/connect` and loads the models a Bifrost virtual key can use from the gateway, with limits, prices, and capabilities from models.dev | Added after `v2.5.1` |
| `identity_status` | Reports a Provider that signs in through an OIDC identity as "needs sign-in" while nobody is signed in to that identity, so `/connect` and the desktop app prompt for a login | Added after `v2.5.1` |
| `browser_stream_tunnel` | Routes remote desktop browser traffic over a pre-warmed WebSocket transport | |
| `rich_media` | Inline video playback in the TUI, a full-screen media viewer, picture-in-picture, and video attachments in prompts | Read on the TUI side; honors only `OPENCODE_FLAGS` and `cli.json` |
| `mcp_apps` | Renders interactive views for MCP Apps (the `io.modelcontextprotocol/ui` extension) in the desktop app | |
| `no_project` | Lets desktop sessions start without choosing a project, each with its own persistent working directory | Added after `v2.5.1` |
| `sidebar_multi_select` | Lets the desktop and web sidebars select multiple sessions or tabs with shift-click and cmd/ctrl-click, then archive, delete, pin, mute, mark as read, regenerate titles, and close tabs in bulk | Added after `v2.5.1` |
| `env_secrets` | Write-only environment secret store: injects secrets into shell commands and redacts them from tool output; provides the `request_secret` tool | opt-in |

The server reports the 5 flags in the `ui` array to clients via `GET /api/experimental/flag`: `full_codemode`, `mcp_apps`, `env_secrets`, `sidebar_multi_select`, and `no_project`. You can inspect it with `opencode api get /api/experimental/flag`. On the server, `sidebar_multi_select` is used only for this report; the desktop sidebar reads the result to decide whether to enable multi-select.

### ✅ Graduated: `mcp_skills`, `identities`, and `litellm`

These three flags were in the `v2.5.1` registry but have been removed from it in `v2.6.3`, and the features are now available by default:

| Former flag | Status in `v2.6.3` |
| --- | --- |
| `mcp_skills` | Skills provided by MCP servers through the `io.modelcontextprotocol/skills` extension are loaded by default, with IDs of the form `<server>:<skill>` |
| `identities` | Top-level `identities`, `providers.<id>.identity`, and the `identity` field of remote MCP servers are available by default; no flag required anymore |
| `litellm` | LiteLLM appears in `/connect` by default; its counterpart `kong` (Kong AI Gateway) never had a flag and is likewise offered by default |

None of these three names is recognized by `OPENCODE_FLAGS` anymore, and none is a valid `experimental` key. Keeping them in your config does not raise an error; they are simply ignored.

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

The TUI's DevTools bar includes an Experiments panel with clickable toggles. If the flag is already set in `OPENCODE_FLAGS`, it cannot be changed from the panel. For viewing images, pasting images, and the video viewer, see [2.1d Multimodal Chat: Images, Audio/Video, Image Generation & Artifacts](/en/2-daily/01d-images).

### 🖼️ image_generate and video_generate: Native Image and Video Generation

These two are not flags but tool settings. `generate_image` and `generate_video` are offered by default as long as a connected Provider has an image or video model.

```jsonc
// opencode.json
{
  "experimental": {
    "image_generate": { "model": "google/gemini-3-pro-image" },
    "video_generate": { "model": "google/veo-3", "duration": 8 }
  }
}
```

| Field | Value | Effect |
| --- | --- | --- |
| `image_generate`, `video_generate` | `true` or omitted | The tool is offered when a matching model exists, and the Agent picks the model |
| Same as above | `{ "model": "providerID/modelID" }` | Sets the default model, used when the Agent does not pick one; falls back to automatic selection if the model is unavailable |
| `video_generate.duration` | positive integer | Default video duration in seconds. It only applies together with the `model` configured alongside it: it is used only when the Agent passes no `duration` and is using exactly that model, while other models keep their own default durations |
| `image_generate`, `video_generate` | `false` | Disables the tool (still honored; a source comment notes that the officially supported way to disable it is a permission rule) |

Aspect ratio and resolution are not settings. `aspect` and `resolution` are tool parameters of `generate_image` and `generate_video` (video also takes `duration` and `sound`) that the Agent passes on each call. `v2.6.3` has no field such as `experimental.image`.

For detailed usage, see [2.1d Multimodal Chat: Images, Audio/Video, Image Generation & Artifacts](/en/2-daily/01d-images).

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

Once enabled, Agents can publish HTML and static files as previewable pages. See [2.1d Multimodal Chat: Images, Audio/Video, Image Generation & Artifacts](/en/2-daily/01d-images) for details.

### 🌐 Web Search (Graduated)

The `websearch` tool is registered by default—no flag required. Built-in providers are `exa`, `firecrawl`, `parallel`, `perplexity`, `tavily`, and `tinyfish`, selected via top-level `websearch`:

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

Subagents run in the background by default—no flag required. How many levels can be nested is controlled by `experimental.subagent_depth`, whose default in `v2.6.3` is `2`: the main session can spawn subagents, those subagents can spawn one more level of grandchild subagents, and the grandchildren cannot spawn any further.

```jsonc
{
  "experimental": {
    "subagent_depth": 3
  }
}
```

When the limit is reached, the `subagent` tool fails outright, e.g. with `Subagent depth limit reached (2). Increase "experimental.subagent_depth" to allow nested subagents.`, rather than silently degrading. The cross-session tools use the same limit and fail with `Subagent depth limit reached (2), so this session can't reach other sessions.`. Before raising it, review your permission boundaries and task costs. For background concurrency, see [3.4 Goal Mode & Background Subagents](/en/3-workflow/04-goal-mode).

### 🔄 Cross-Session Tools (`session_tools` Deprecated)

`experimental.session_tools` is marked as deprecated in `v2.6.3`, and no code reads it anymore. The two cross-session tools, `opencode.session.create` and `opencode.session.prompt`, are always registered in local environments and are not controlled by any flag:

| Tool | Purpose |
| --- | --- |
| `opencode.session.create` | Creates an independent session in an existing directory, optionally with a first prompt |
| `opencode.session.prompt` | Sends an instruction to another independent session, either immediately or queued until its current work finishes |

Their constraints do not come from a flag: they are registered only in local environments (`environment.local`); they cannot be used once the calling session has reached the `subagent_depth` limit; the Agent given to a new session must be able to run on its own (hidden Agents and Agents in `subagent` mode do not qualify); and a session that carries restrictions creates new sessions with the same restrictions.

### ⏰ Automations (Graduated)

Automations are no longer experimental. They are controlled by top-level `automations` and enabled by default:

```jsonc
{
  "automations": false
}
```

Setting `experimental.automations` or `experimental.schedules` now triggers a notice that the field has been removed. For scheduled tasks, Cron, and MCP events, see [3.5 Automations: Cron & Events](/en/3-workflow/05-automations).

### 🌳 Git Worktree (Graduated)

Worktree support requires no flag: the TUI's `/worktrees` command (shown as Manage workspaces in the command palette; it opens the worktree picker dialog), `opencode run --worktree[=name]`, and the Agent tools `worktree_create`, `worktree_list`, and `worktree_remove` are all available out of the box. Top-level `worktree.directory` sets the parent directory for new worktrees:

```jsonc
{
  "worktree": { "directory": "../.worktrees" }
}
```

For the complete workflow, see [5.25 Git Worktree](/en/5-advanced/25-git-worktree).

### 🧰 Code Mode (Graduated)

MCP tools are invoked through Code Mode's `execute` by default—no flag required. Set `"codemode": false` per server to expose them directly again. For additional capabilities, enable the corresponding flags: `full_codemode`, `codemode_repl`, and `codemode_agents`, plus `codemode_wait`, `subagent_join`, and `codemode_shell_timeout`, which were added after `v2.5.1`. See [5.7b Advanced MCP](/en/5-advanced/07b-mcp-advanced) for details.

---

## Experimental Settings in opencode.json

Besides the feature flags, `experimental` also holds these settings:

| Field | Type | Description | Default |
| --- | --- | --- | --- |
| `all_flags` | boolean | Enables all non-opt-in flags, equivalent to `OPENCODE_FLAGS=all`; individual flag settings take precedence over it | Unset (build default applies) |
| `image_generate` | boolean or `{ model }` | Settings for the native image generation tool; see above | Auto |
| `video_generate` | boolean or `{ model, duration }` | Settings for the native video generation tool; `duration` is the default length in seconds; see above | Auto |
| `subagent_depth` | non-negative integer | Maximum subagent nesting depth | `2` |
| `part_rows` | boolean | Writes each assistant part as its own `session_part` row instead of rewriting the whole message on every event | `true` |
| `location_idle_timeout` | duration string or `false` | How long a directory can go without session activity before its services are unloaded; `false` never unloads | `"60 minutes"` |
| `machine_relays` | URL array or `false` | Iroh relay URLs used by remote machine connections; `false` or `[]` disables relays and uses direct connections only. Takes effect after restarting the service | Public relays |

Fields that still parse but no longer have any effect:

| Field | Status |
| --- | --- |
| `session_tools` | Deprecated: `opencode.session.create` and `opencode.session.prompt` are always available in local sessions |
| `portable_shell_scanner` | Deprecated: the built-in shell permission scanner is always enabled |
| `codemode_vm` | Deprecated: Code Mode always runs in a VM |
| `policies` | Deprecated: use top-level `policies` instead; legacy values are merged automatically |

---

## Where the v1 Experiments Went

The following patterns from older tutorials no longer apply in `v2.6.3`. None of the environment variables listed in the table below are read by any code anymore, so setting them has no effect. The only exceptions are leftover exports in the desktop app: when the desktop app sets the environment for the server process, it writes `OPENCODE_EXPERIMENTAL_ICON_DISCOVERY=true` and `OPENCODE_EXPERIMENTAL_FILEWATCHER=true`, and the WSL launcher script still exports `OPENCODE_EXPERIMENTAL_DISABLE_FILEWATCHER=true`. None of them has a reader either.

### Environment Variables

| v1 Usage | Status in `v2.6.3` | What to Use Instead |
| --- | --- | --- |
| `OPENCODE_EXPERIMENTAL=true` | No longer read | `OPENCODE_FLAGS=all` or `"experimental": { "all_flags": true }` |
| `OPENCODE_EXPERIMENTAL_WORKSPACES=1`, `/workspaces` | No longer read; the command no longer exists | `/worktrees`, `opencode run --worktree[=name]`, top-level `worktree.directory` |
| `OPENCODE_EXPERIMENTAL_PLAN_MODE`, `plan_exit` tool | Neither the flag nor the tool exists | A read-only Plan Agent is built in—no flag needed, just switch to it manually. Exiting Plan mode is likewise a manual Agent switch |
| `OPENCODE_EXPERIMENTAL_LSP_TOOL`, `OPENCODE_EXPERIMENTAL_LSP_TY` | No longer read; `v2.6.3` has no LSP tool | No replacement |
| `OPENCODE_ENABLE_EXA` | No longer read | `websearch` is available by default; choose a provider via top-level `websearch` |
| `OPENCODE_EXPERIMENTAL_CODE_MODE` | No longer read; Code Mode is enabled by default | `full_codemode`, `codemode_repl`, `codemode_agents` |
| `OPENCODE_EXPERIMENTAL_BACKGROUND_SUBAGENTS` | No longer read; subagents run in the background by default | `experimental.subagent_depth` |
| `OPENCODE_EXPERIMENTAL_OXFMT` | No longer read; oxfmt is now the built-in formatter | Active whenever the project `package.json` depends on `oxfmt`; top-level `formatter` can override |
| `OPENCODE_EXPERIMENTAL_FILEWATCHER`, `OPENCODE_EXPERIMENTAL_DISABLE_FILEWATCHER` | No longer read | `OPENCODE_FILEWATCHER_DISABLE=1` disables watching (the legacy name `OPENCODE_DISABLE_FILEWATCHER` still works with `1` or `true`); `watcher.ignore` ignores paths |
| `OPENCODE_EXPERIMENTAL_BASH_DEFAULT_TIMEOUT_MS` | No longer read | The `shell` tool's `timeout` parameter (default 120000 ms) |
| `OPENCODE_EXPERIMENTAL_OUTPUT_TOKEN_MAX`, `OPENCODE_EXPERIMENTAL_ICON_DISCOVERY` | No longer read | No replacement |
| `OPENCODE_EXPERIMENTAL_MARKDOWN` | No longer read | `session.markdown` in `cli.json`: `"rendered"` or `"source"` |
| `OPENCODE_EXPERIMENTAL_DISABLE_COPY_ON_SELECT` | No longer read | `terminal.copy: "manual"` in `cli.json` |

### Config Fields

| v1 Usage | Status in `v2.6.3` | What to Use Instead |
| --- | --- | --- |
| `experimental.automations`, `experimental.schedules` | Removed; loading warns and points to the top-level config | Top-level `automations` |
| `experimental.mcp_timeout` | Auto-migrated | `mcp.timeout.catalog` and `mcp.timeout.execution` |
| `experimental.policies` | Deprecated; merged automatically | Top-level `policies` |
| `experimental.session_tools` | Deprecated; no reader | No need to set it: the cross-session tools are always available in local sessions |
| `experimental.mcp_skills`, `experimental.identities`, `experimental.litellm` | Removed from the registry; ignored if set | No need to set them: all three features are available by default |
| Top-level `subagent_depth` | Skipped at load time | `experimental.subagent_depth` |
| `experimental.batch_tool`, `experimental.primary_tools`, `experimental.continue_loop_on_deny` | Skipped at load time | No replacement |
| `experimental.openTelemetry` | Skipped at load time | Environment variables `OTEL_EXPORTER_OTLP_ENDPOINT`, `OTEL_EXPORTER_OTLP_HEADERS` |
| `experimental.disable_paste_summary` | Skipped at load time | `prompt.paste: "full"` in `cli.json` |

### The TUI's Own Experiments

The `experimental` object in `cli.json` also holds a few TUI-specific experiments that are unrelated to the flags in `opencode.json`:

| Field | Description | Default |
| --- | --- | --- |
| `new-designs` | Preview new TUI designs | Enabled |
| `session-find` | Search the current session's messages with `/find` or `<leader>f` | Disabled |
| `client-mcp` | Listed as TUI tools in the panel: lets the Agent open a terminal in this TUI (requires server support) | Disabled |
| `compaction_fold` | Shows a completed compaction as a single line; expand it to see the summary | Disabled |
| `terminal-results` | Reports unread completions and errors to terminals that support OSC 7501 | Disabled |

---

## Complete Configuration Example

### Environment Variables

```bash
# ═══════════════════════════════════════════════════════════════
# OpenCode v2.6.3 feature flags
# Add to ~/.zshrc or ~/.bashrc, then source it
# ═══════════════════════════════════════════════════════════════

# Option A: enable everything except opt-in flags, then exclude individual ones
# export OPENCODE_FLAGS=all,-media_blob

# Option B: name flags individually
export OPENCODE_FLAGS=artifacts,rich_media

# Opt-in flags are not covered by all; they must be named explicitly
# export OPENCODE_FLAGS=todo            # Experimental todowrite tool
# export OPENCODE_FLAGS=env_secrets     # Write-only environment secrets
# export OPENCODE_FLAGS=codemode_wait   # wait tool for background tasks (requires full_codemode)
```

### Config File

```jsonc
// opencode.json
{
  "experimental": {
    "artifacts": true,
    "image_generate": { "model": "google/gemini-3-pro-image" },
    // Subagent nesting depth defaults to 2; raise it only if you need to go deeper
    "subagent_depth": 3
  },
  "websearch": { "provider": "exa" },
  "worktree": { "directory": "../.worktrees" },
  "automations": true
}
```

---

## FAQ

### Enabled a flag but see no effect?

1. **Check the flag name**: separate flags in `OPENCODE_FLAGS` with ASCII commas, and add a `-` prefix to disable.
2. **Opt-in flags ignore `all`**: `todo`, `codemode_wait`, `env_secrets`, `model_speeds`, and `idle_compaction` must be named explicitly.
3. **`opencode_api` is unavailable in release builds**: it only takes effect in local and dev builds.
4. **TUI flags must be set in the right place**: `rich_media` reads `OPENCODE_FLAGS` and `cli.json`; setting it in `opencode.json` has no effect.
5. **Make sure OpenCode has been restarted**: environment variables are read at process startup. After editing a config file, you can run `opencode reload`.
6. **Server-side flags did not reach the background service**: when the background service is already running, an `OPENCODE_FLAGS` prefix on the command line has no effect. Run `opencode service restart` with it set, or use `opencode service set env OPENCODE_FLAGS ...` or the config file instead.
7. **Verify the variable is set**:

   ```bash
   env | grep OPENCODE
   ```

### How do I disable a feature?

Use `-<flag-name>` in `OPENCODE_FLAGS`, or set the flag to `false` in config:

```bash
export OPENCODE_FLAGS=all,-media_blob
```

```jsonc
{ "experimental": { "media_blob": false } }
```

Once a flag is set via `OPENCODE_FLAGS`, the config file cannot override it, and the TUI's Experiments panel says so too.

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

> Baseline: OpenCode `v2.6.3` (commit `af61279cc079a90a911258eea4d20790a4ad2ac7`)

| Behavior | Source | Lines |
| --- | --- | --- |
| Feature flag registry (29 flags) | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/flag.ts#L10-L63) | 10-63 |
| The `ui` array and the `optInOnly` and `localOnly` lists | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/flag.ts#L66-L78) | 66-78 |
| Flag resolution: `OPENCODE_FLAGS`, `experimental.<flag>`, `all_flags`, build defaults | [`packages/core/src/flag/resolve.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/flag/resolve.ts#L13-L66) | 13-66 |
| `OPENCODE_FLAGS` is read from the server process environment | [`packages/core/src/flag/resolve.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/flag/resolve.ts#L17-L19) | 17-19 |
| A newly spawned background service inherits the current environment; an already running service does not | [`packages/client/src/service-contender.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/client/src/service-contender.ts#L24-L34) | 24-34 |
| The background service injects environment variables saved by `service set env` on startup | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/server-process.ts#L79-L81) | 79-81 |
| The flag service and re-resolution after config changes | [`packages/core/src/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/flag.ts#L29-L57) | 29-57 |
| `GET /api/experimental/flag` reports the `ui` array | [`packages/server/src/handlers/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/handlers/flag.ts#L8-L20) | 8-20 |
| The desktop sidebar reads the reported `sidebar_multi_select` | [`packages/desktop/apps/desktop/src/shell/view/sidebar/selection/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/sidebar/selection/mod.rs#L66) | 66 |
| The `pre` and `post` order of built-in plugins | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L226-L305) | 226-305 |
| The `experimental` schema: individual flags, image and video generation, `subagent_depth`, `location_idle_timeout`, `machine_relays` | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L17-L85) | 17-85 |
| Definition of `video_generate.duration` | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L32-L49) | 32-49 |
| `subagent_depth` defaults to `2` | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L68-L70) | 68-70 |
| The deprecation note on `session_tools` | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L17-L19) | 17-19 |
| Deprecated fields: `portable_shell_scanner`, `codemode_vm` | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L11-L16) | 11-16 |
| Top-level `automations` enabled by default | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L59-L62) | 59-62 |
| Top-level `websearch`, `plugins`, `worktree`, `identities` | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L108-L124) | 108-124 |
| Legacy field list: `batch_tool`, `openTelemetry`, etc. are skipped | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L46-L53) | 46-53 |
| Under `experimental`, only keys the schema knows are parsed; the rest are ignored | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L496-L527) | 496-527 |
| `experimental.mcp_timeout` migrated to `mcp.timeout` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L277-L289) | 277-289 |
| `experimental.policies` merged into top-level `policies` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L449-L494) | 449-494 |
| `experimental.automations` and `schedules` marked as removed | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L509-L516) | 509-516 |
| MCP timeout fields `catalog` and `execution` | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/mcp.ts#L7-L17) | 7-17 |
| Top-level `websearch` mapped to the default provider | [`packages/core/src/config/plugin/observers.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/observers.ts#L121-L130) | 121-130 |
| The `websearch` tool is registered by default | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/websearch.ts#L39-L57) | 39-57 |
| `websearch` picks a provider on the first search | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/websearch.ts#L75-L157) | 75-157 |
| Built-in search provider list (6 providers) | [`packages/core/src/plugin/websearch/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/websearch/index.ts#L8-L15) | 8-15 |
| Search provider environment variables | [`exa.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/websearch/exa.ts#L17) / [`firecrawl.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/websearch/firecrawl.ts#L33) / [`parallel.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/websearch/parallel.ts#L32) / [`perplexity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/websearch/perplexity.ts#L25) / [`tavily.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/websearch/tavily.ts#L24) / [`tinyfish.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/websearch/tinyfish.ts#L31) | 17, 33, 32, 25, 24, 31 |
| The TUI reads `OPENCODE_FLAGS` and `cli.json` itself, never `opencode.json` | [`packages/tui/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/flag.ts#L7-L29) | 7-29 |
| Path of `cli.json` | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/config.ts#L31-L34) | 31-34 |
| The `experimental` field in `cli.json` | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L254-L256) | 254-256 |
| TUI-specific experiments: `new-designs`, `session-find`, `compaction_fold`, `client-mcp` | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L418-L440) | 418-440 |
| Where the TUI-specific experiment `terminal-results` is read | [`packages/tui/src/context/session-tabs.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/context/session-tabs.tsx#L218) | 218 |
| Experiments panel entries | [`packages/tui/src/component/dialog-experiments.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-experiments.tsx#L27-L60) | 27-60 |
| Experiments panel writes and the `OPENCODE_FLAGS` lock notice | [`packages/tui/src/component/dialog-experiments.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-experiments.tsx#L86-L103) | 86-103 |
| DevTools bar visibility condition | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/app.tsx#L500) / [`1540-1541`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/app.tsx#L1540-L1541) | 500, 1540-1541 |
| `terminal.title`, `terminal.copy`, `prompt.paste`, `prompt.image_preview` | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L132-L155) | 132-155 |
| `session.image_preview` | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L175-L177) | 175-177 |
| `session.markdown` | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L181-L183) | 181-183 |
| Artifacts tools gated by the `artifacts` flag | [`packages/core/src/tool/plugin/artifact.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/artifact.ts#L85-L86) / [`204-302`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/artifact.ts#L204-L302) | 85-86, 204-302 |
| `generate_image` enabled by default; reads `experimental.image_generate` | [`packages/core/src/tool/plugin/image-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/image-generate.ts#L264-L288) / [`480-490`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/image-generate.ts#L480-L490) | 264-288, 480-490 |
| `aspect` and `resolution` are tool parameters of `generate_image` | [`packages/core/src/tool/plugin/image-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/image-generate.ts#L79-L84) | 79-84 |
| `generate_video` enabled by default; reads `experimental.video_generate` | [`packages/core/src/tool/plugin/video-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/video-generate.ts#L336-L338) / [`528-533`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/video-generate.ts#L528-L533) | 336-338, 528-533 |
| `video_generate.duration` takes effect only with the configured model | [`packages/core/src/tool/plugin/video-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/video-generate.ts#L540-L547) | 540-547 |
| `duration`, `aspect`, `resolution`, and `sound` are tool parameters of `generate_video` | [`packages/core/src/tool/plugin/video-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/video-generate.ts#L66-L77) | 66-77 |
| The `todowrite` tool is gated by the `todo` flag | [`packages/core/src/tool/plugin/todo.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/todo.ts#L42-L56) | 42-56 |
| `request_secret` and environment secrets gated by `env_secrets` | [`packages/core/src/tool/plugin/env-secret.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/env-secret.ts#L46-L60) / [`96`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/env-secret.ts#L96) | 46-60, 96 |
| Session full-text search tools gated by `sqlite_fts` | [`packages/core/src/tool/plugin/session-search.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/session-search.ts#L56-L77) | 56-77 |
| Subagents run in the background by default | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L21-L34) / [`57-68`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L57-L68) | 21-34, 57-68 |
| Subagent depth limit error | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L101-L109) | 101-109 |
| `subagent_depth` default of `2` and the session tree walk | [`packages/core/src/session/subagent-depth.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/subagent-depth.ts#L8-L22) | 8-22 |
| Cross-session tools are registered only in local environments | [`packages/core/src/tool/plugin/cross-session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/cross-session.ts#L86-L96) | 86-96 |
| Depth check for cross-session tools | [`packages/core/src/tool/plugin/cross-session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/cross-session.ts#L74-L83) | 74-83 |
| Definition of `opencode.session.prompt` | [`packages/core/src/tool/plugin/cross-session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/cross-session.ts#L130-L149) | 130-149 |
| Test for cross-session tools being rejected by `subagent_depth` (default `2`) | [`packages/core/test/tool-cross-session.test.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/test/tool-cross-session.test.ts#L121-L142) | 121-142 |
| The `wait` tool is gated by `full_codemode` + `codemode_wait` and not offered once `subagent_join` is enabled | [`packages/core/src/tool/wait-guidance.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/wait-guidance.ts#L3-L6) / [`wait.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/wait.ts#L121-L133) | 3-6 / 121-133 |
| `codemode_shell_timeout`: the timeout of `shell` in Code Mode | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/shell.ts#L583-L600) | 583-600 |
| Code Mode timeout constants: default 10 minutes, max 2 hours | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/shell.ts#L36-L40) | 36-40 |
| `idle_compaction`: idle sessions with at least 200k input tokens | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L338-L354) | 338-354 |
| Where the `session_asset` flag is read | [`packages/server/src/handlers/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/handlers/session.ts#L61-L65) | 61-65 |
| Where the `no_project` flag is read | [`packages/server/src/handlers/location.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/handlers/location.ts#L41-L54) | 41-54 |
| Where the `identity_status` flag is read | [`packages/core/src/config/plugin/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/identity.ts#L24-L33) | 24-33 |
| The `portkey` and `bifrost` plugins are gated by their own flags | [`portkey.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/portkey.ts#L82-L85) / [`bifrost.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/bifrost.ts#L107-L110) | 82-85 / 107-110 |
| Built-in provider plugin list (including the two context-limit plugins) | [`packages/core/src/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider.ts#L41-L79) | 41-79 |
| Plugin activation order: `pre`, external packages, `post` | [`packages/core/src/plugin/supervisor.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/supervisor.ts#L94-L98) | 94-98 |
| `identities` available by default: sign-in methods are registered straight from config without a flag check | [`packages/core/src/config/plugin/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/identity.ts#L34-L56) | 34-56 |
| `litellm` available by default: plugin loading no longer checks a flag | [`packages/core/src/plugin/provider/litellm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/litellm.ts#L112) / [`204`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/litellm.ts#L204) | 112, 204 |
| The `kong` plugin ID | [`packages/core/src/plugin/provider/kong.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/kong.ts#L88-L89) | 88-89 |
| MCP Skills are loaded by default with IDs of the form `<server>:<skill>` | [`packages/core/src/plugin/mcp-skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/mcp-skill.ts#L224-L233) | 224-233 |
| Where the `mcp_apps` flag is read | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L449) | 449 |
| Automation tools read top-level `automations` | [`packages/core/src/tool/plugin/automation.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/automation.ts#L56-L67) | 56-67 |
| Built-in Agents: the default primary Agent is Build | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/agent.ts#L63-L68) | 63-68 |
| Built-in `general` denies only `question` | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/agent.ts#L70-L76) | 70-76 |
| Built-in `explore`: read-only, and denies `subagent` | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/agent.ts#L78-L102) | 78-102 |
| Built-in read-only Plan Agent: `edit` denied by default; plan files can only be written to `~/.opencode/plan/` | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/plan.ts#L22-L50) | 22-50 |
| Plan registered as a built-in plugin | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L236) | 236 |
| `all_flags` in `cli.json` also applies to TUI flags | [`packages/tui/test/component/dialog-experiments.test.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/test/component/dialog-experiments.test.tsx#L18-L31) | 18-31 |
| The TUI's `/worktrees` command | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/index.tsx#L714-L722) | 714-722 |
| The `worktree_create`, `worktree_list`, and `worktree_remove` tools | [`packages/core/src/tool/plugin/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/opencode.ts#L188-L246) | 188-246 |
| `opencode run --worktree[=name]` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/commands.ts#L442-L445) | 442-445 |
| `opencode service restart`, `service set`, `opencode reload` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/commands.ts#L522-L567) | 522-567 |
| Top-level `worktree.directory` | [`packages/schema/src/config/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/worktree.ts#L5-L9) | 5-9 |
| MCP tools go through Code Mode by default | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/mcp.ts#L34-L36) | 34-36 |
| The `codemode_agents` flag | [`packages/core/src/tool/plugin/codemode-agents.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/codemode-agents.ts#L60-L65) | 60-65 |
| Stateless `llm()` and usage accounting (`v2.6.5`) | [`packages/core/src/tool/plugin/codemode-agents.ts`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/core/src/tool/plugin/codemode-agents.ts#L819-L854) / [`packages/core/src/tool/plugin/codemode-agents.md`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/core/src/tool/plugin/codemode-agents.md#L70-L86) | 819-854 / 70-86 |
| oxfmt is the built-in formatter | [`packages/core/src/formatter/builtins.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/formatter/builtins.ts#L92-L104) / [`217-220`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/formatter/builtins.ts#L217-L220) | 92-104, 217-220 |
| The `shell` tool's default timeout of 120 seconds | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/shell.ts#L36-L36) | 36 |
| File watcher environment variables | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/server-process.ts#L146) | 146 |
| `watcher.ignore` | [`packages/schema/src/config/watcher.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/watcher.ts#L6-L8) | 6-8 |
| TODO noting that the LSP runtime does not exist yet | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/edit.ts#L274) / [`file-mutation.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/file-mutation.ts#L191) | 274, 191 |
| OTLP endpoint and headers | [`packages/util/src/observability.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/util/src/observability.ts#L20-L24) | 20-24 |
| The `home_memory` flag | [`packages/core/src/plugin/home-memory.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/home-memory.ts#L74) | 74 |
| The `media_blob` flag | [`packages/core/src/session/blob.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/blob.ts#L368-L373) | 368-373 |
| The `machines` flag | [`packages/core/src/tool/plugin/machine.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/machine.ts#L51) | 51 |
| The two legacy variables the desktop app still exports (no reader) | [`packages/desktop/apps/desktop/src/workspace/servers/sidecar/shell_env.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/servers/sidecar/shell_env.rs#L95-L98) | 95-98 |
| The WSL launcher script still exports `OPENCODE_EXPERIMENTAL_DISABLE_FILEWATCHER` (no reader) | [`packages/desktop/plugins/wsl/runtime.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/wsl/runtime.js#L259) | 259 |
