---
title: "OpenCode Migration Guide: v1 to v2.6.6"
description: "Learn to migrate OpenCode v1 to v2.6.6: upgrade channels, lossless data migration, plugin and MCP breaking changes, a 3-minute checklist, plus 0.x to 1.0."
---

# Migration Guide: Upgrading from OpenCode v1 to v2 (through v2.6.6)

## 📝 Study Notes

Core takeaways for this guide:

<img src="/images/appendix/migration-notes.mini.webp"
     alt="OpenCode v1 to v2 Migration Guide Study Notes"
     data-zoom-src="/images/appendix/migration-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

Still running OpenCode 1.x, unsure whether it's time to move to **OpenCode v2**, and worried an upgrade might break your session history, project configs, or plugins?

Starting with `v1.19.2`, a regular `opencode upgrade` keeps you on the 1.x channel. When you are ready for 2.x, follow the steps below to run `opencode upgrade --major`. This guide covers releases through `v2.6.6` and shows how to check your sessions, configuration, and plugins.

::: info How to Use This Guide
- **Currently on OpenCode 1.x**: Start right below with "Why Upgrade to OpenCode v2", then follow the upgrade steps, breaking-change checklist, and 3-minute verification.
- **Still on OpenCode 0.x**: Jump straight to [Legacy Versions: Migrating from OpenCode 0.x to 1.0](#legacy-versions-migrating-from-opencode-0-x-to-1-0) at the bottom of this page (original guide preserved in full).
:::

---

## Why Upgrade to OpenCode v2 (through v2.6.6): Five Major Leaps

Compared to OpenCode 1.x, upgrading to v2 (as of `v2.6.6`) delivers five high-impact productivity leaps right out of the box:

### 1. Reimagined Desktop App + Built-in Browser

OpenCode v2 turns the desktop app into a unified workbench, backed by a shared background server that keeps Desktop, TUI, and Web in real-time sync:

- **Built-in browser**. Desktop can import browsing history and sign-in state so the agent can work in the built-in browser. Starting in `v2.6.0`, ordinary web links open in your system browser by default. From `v2.6.4`, change the default in **Settings → Browser → Open links in** or hold `Shift` while clicking to use the other browser once.
- **Persistent terminals across restarts (`v2.2.4`)**: Desktop terminals belong to the session itself. Custom terminal titles and scrollback buffers survive server restarts and stay synced across TUI and other windows.
- **Native desktop app**. Desktop moved from Electron to Rust and Rune in `v2.6.0`. Check the [system and CPU requirements](../2-daily/07-desktop-app) before upgrading. Since `v2.6.5`, you can rebind the send and newline keys under **Settings → Shortcuts → Prompt**. The defaults remain `Enter` to send and `Shift+Enter` for a new line.

### 2. Goal-Driven `/goal` & Scheduled/Event-Driven `/automation`

v2 hands two tedious chores—tracking progress and running recurring checks—directly to the engine:

- **Goal-driven `/goal` (`v2.2.1`)**: Run `/goal <objective>` in TUI or Desktop to keep a session working continuously toward an objective. After each round, an independent Reviewer evaluates whether the goal is met (supporting `done` / `continue` / `blocked` / `paused` / `wait`). You can take back control anytime with `/goal pause`, `/goal resume`, or `/goal clear`, with built-in guardrails capping runs at 50 rounds (`MAX_ROUNDS = 50`), 3 consecutive stalls (`MAX_STALLS = 3`), and a 30-minute wait limit so loops never spin out of control.
- **Scheduled & event-driven `/automation` (`v2.4.0` + `v2.4.3` Desktop view)**: Trigger prompts, Code Mode scripts, or shell commands on a one-off schedule (`at`), fixed interval (`every`), cron expression (`cron`), or push event from a connected MCP server (`event`). Manage tasks via `/automation` in TUI, or open **Automations** in the Desktop sidebar to inspect every scheduled job and click **Run now** to test immediately. If you don't need automations, disable them in `opencode.json` by setting `"automations": false`.

### 3. Concurrent Background Subagents by Default

Starting in `v2.3.0`, invoking a subagent (`subagent`) no longer blocks your main conversation:

- Subagents launch concurrently in the background by default and immediately return a `sessionID`.
- You can continue working on non-overlapping tasks in the main session, or pass that `sessionID` back into `subagent` to send follow-up instructions.
- Whenever a subagent goes idle, its results are delivered back to the parent session automatically via `<background-result kind="subagent">`.

### 4. Multimodal Creation & Interactive Artifacts

- **Native image & video generation**: Once you connect a provider with image-capable models, `generate_image` is available by default (set a default model with `experimental.image_generate.model`), notifying you with the saved file path when background generation finishes. When connected to a video-capable provider, `generate_video` renders videos in the background from prompts, start/end frames, and reference assets, saving the output directly to disk.
- **Direct audio/video reading & media overflow protection (`v2.4.6`)**: Over Gemini native APIs (`generate-content`, `interactions`), the `read` tool can ingest 15 common audio and video formats directly. When a session accumulates too many attachments or exceeds payload limits, the engine automatically trims older inline media first and falls back to compaction-and-retry as needed; password-protected PDFs are also blocked with a warning before sending.
- **Interactive static Artifacts (`v2.2.4`)**: Enabling `"experimental": { "artifacts": true }` in `opencode.json` unlocks `artifact_create`, `artifact_read`, `artifact_update`, and `artifact_delete` so agents can publish, update, and host HTML and static-file bundles (with built-in local static hosting and plugin-extensible storage).

### 5. MCP Connection Pooling & Auto-Recovery

- **Automatic reconnection & tool-list caching (`v2.4.5`)**: If an MCP server disconnects unexpectedly, its tools stay visible and OpenCode reconnects automatically on the next call. New sessions read from a persisted tool-list cache (retained for up to 30 days) instead of waiting on slow MCP startup handshakes.
- **Single shared remote MCP connection across directories (`v2.5.0`)**: Remote MCP servers speaking the `2026-07-28` protocol with identical configuration now share a single connection across directories by default, eliminating hundreds of duplicate connections when working in multiple projects at once.
- **Gateway sign-in**. Since `v2.6.5`, OAuth requests to the MCP server’s own origin also carry its custom headers. If sign-in fails, check whether the token endpoint shares that origin. See [Advanced MCP](../5-advanced/07b-mcp-advanced).

---

## Upgrade Commands & Channels

Starting with `v1.19.2`, the OpenCode 1.x and 2.x update channels are completely isolated: a standard `opencode upgrade` only queries npm's `opencode-ai` package for 1.x patches and **never** silently upgrades 1.x to 2.x. You move to OpenCode 2 only when you explicitly choose one of the three channels below.

::: tip Check Your Current 1.x Version First
If you are on a version earlier than `v1.19.2` (the release that introduced 1.x/2.x channel isolation), upgrade to the latest 1.x patch with an explicit version number first—`opencode upgrade 1.19.6`—before running `opencode upgrade --major` below. Do **not** run a bare `opencode upgrade` on versions older than `v1.19.2` (install methods like `curl` resolve to GitHub Latest, which is 2.x, and are rejected by the remote install script). Homebrew Core users can use the manual `brew` command in the table below directly.
:::

### Channel 1: CLI Command `opencode upgrade --major` (Recommended)

Run directly in your terminal:

```bash
# Explicitly upgrade from OpenCode 1.19+ to OpenCode 2
opencode upgrade --major
```

`opencode upgrade --major` automatically detects your current installation method, uninstalls OpenCode 1 (package `opencode-ai`), and installs OpenCode 2 (the new `@opencode/cli` package or standalone install script). **Automatic rollback applies only to package managers (`npm` / `pnpm` / `bun` / `yarn`) and Homebrew**: if the v2 install fails midway, it automatically reinstalls your previous 1.x version. By contrast, a `curl` install overwrites `~/.opencode/bin/opencode` in place with no automatic rollback—if it fails, follow the manual upgrade documentation link shown in the error output.

The underlying behavior and manual migration commands for each installation method are listed below:

| Install Method | `--major` Auto-Supported | Underlying Migration Command (Can Also Run Manually) |
| --- | --- | --- |
| `curl` (official script) | ✅ Supported | `curl -fsSL https://opencode.ai/v2/install \| bash` (overwrites `~/.opencode/bin/opencode` in place) |
| `npm` | ✅ Supported | `npm uninstall -g opencode-ai && npm install -g @opencode/cli` |
| `pnpm` | ✅ Supported | `pnpm remove -g opencode-ai && pnpm add -g --allow-build=@opencode/cli @opencode/cli` |
| `bun` | ✅ Supported | `bun remove -g opencode-ai && bun install -g --trust @opencode/cli` |
| `yarn` | ✅ Supported | `yarn global remove opencode-ai && yarn global add @opencode/cli` |
| `brew` (Homebrew) | ✅ Supported | `brew uninstall anomalyco/tap/opencode && brew install anomalyco/tap/opencode-v2` (Note: Homebrew Core's `opencode` formula already tracks 2.x) |
| `choco` / `scoop` | ❌ Manual | Automatic `--major` migration is not supported; install manually via the [OpenCode v2 Official Docs](https://opencode.ai/v2/docs) |

::: warning Do Not Run `opencode upgrade 2.6.6`
On OpenCode `v1.19.2+`, running `opencode upgrade 2.6.6` directly is intentionally blocked with an error advising you to use `opencode upgrade --major`. Once you are on v2, subsequent `2.x` updates go back to using the regular `opencode upgrade` command.
:::

### Channel 2: Built-in TUI Command `/update`

Starting in `v1.19.0`, OpenCode no longer installs updates silently in the background and instead triggers updates on demand:

1. Type `/update` in the TUI prompt and press Enter.
2. If 1.x still has pending patches, the dialog prompts you to update to the latest 1.x release first (buttons: `Update` / `Skip`).
3. Once 1.x is up to date, the dialog automatically switches to the **OpenCode 2.0 upgrade prompt** (buttons: `Upgrade` / `Dismiss`).
4. Use the Left/Right arrow keys or `Tab` to select `Upgrade` and press Enter to install; when finished, click `Restart` to enter v2.

### Channel 3: Desktop Background Download Prompt

If you use the OpenCode 1.x Desktop app (`v1.19.6` or later):

1. The app downloads the OpenCode 2.0 installer silently in the background without interrupting your active conversation.
2. Once the download completes, an OpenCode 2.0 upgrade card appears with three options:
   - **Restart to upgrade**: Restart the app immediately and finish upgrading.
   - **Upgrade on quit**: Keep working uninterrupted and install automatically the next time you quit the app normally (note: shown only on platforms that support install-on-quit; other platforms offer only immediate restart and Later).
   - **Later**: Dismiss the card for now and upgrade later.
3. To keep an accidental Enter keypress from triggering a restart while you're typing, the upgrade card intentionally does **not** focus the install button by default.

---

## Lossless Migration: What Data Carries Over Automatically?

Whether you upgrade through CLI, TUI, or Desktop, three core categories of data are preserved automatically:

1. **Session history & project list**: OpenCode v2 continues reading the same SQLite database file (`opencode.db` by default). On first launch, `DatabaseMigration.apply` runs schema migrations inside a transaction, preserving your past sessions, message histories, and project indexes intact.
2. **Login credentials & provider authentication**: Existing login states and legacy `auth.json` credentials are imported automatically during database bootstrap migration, so you typically do not need to reconfigure API keys (with one exception for GitHub Copilot setups using `GITHUB_TOKEN`; see the breaking changes checklist below).
3. **Base configuration (`opencode.json` / `opencode.jsonc`)**: v2 ships with a complete v1 config normalizer (`ConfigNormalize.normalize`) that automatically maps common v1 keys into the v2 structure at load time:

| Legacy v1 Config Key | Automatic v2 Target | Notes |
| --- | --- | --- |
| `autoupdate` | `update` | `false` → `"disable"`, `"notify"` → `"notify"`, `true` → `"auto"` |
| `snapshot` | `snapshots` | Snapshot rollback toggle preserved as-is |
| `attachment` | `media` | Attachment/media settings preserved as-is |
| `agent` / `mode` | `agents` | Custom agents and primary mode definitions merged automatically |
| `command` | `commands` | Custom slash commands migrated automatically |
| `plugin` | `plugins` | Plugin declaration list converted automatically |
| `provider` | `providers` | Model provider configurations converted automatically |
| `permission` / `tools` | `permissions` | Tool toggles and permission rules merged automatically |
| `small_model` | `agents.title.model` | Lightweight title-generation model migrated automatically |
| `compaction.reserved` | `compaction.buffer` | Compaction headroom (v2 also adds percentage notation) |
| `compaction.preserve_recent_tokens` | `compaction.keep.tokens` | Recent token budget retained during compaction |

::: tip Which Legacy Config Keys Are Ignored?
A small set of v1-only fields are no longer supported in v2. During normalization, they are safely skipped with diagnostic entries logged (they never block startup): top-level `logLevel`, `server`, `subagent_depth`, and `layout`, plus `compaction.tail_turns` and `compaction.prune`. Note: `opencode debug config` prints the normalized effective configuration sources, so skipped legacy keys do not appear in its output; normalization diagnostics (`configuration normalization diagnostic`) are written to the service logs, whose directory you can locate with `opencode debug paths log`.
:::

---

<AdInArticle />

## Breaking Changes & Gotchas to Watch For

Although your data migrates cleanly, v2 adjusts several defaults across plugins, enterprise policies, MCP, shell execution, and context compaction. Review these 6 key areas—plus the quick-reference table below—before and after upgrading:

### 1. v1 Plugins Must Be Updated for v2 (Including OpenTUI 0.8 for TUI Plugins)

- **What changed**: OpenCode 2 rewrote its plugin loading contract. Server-side plugins must export `{ id, effect }` (Effect style) or `{ id, setup }` (Promise style, from `@opencode/plugin`) as their `default` export. Legacy plugins written for OpenCode 1 cannot load as-is; upgrade to a v2 release from the plugin author or rewrite them against the new `@opencode/plugin` API.
- **TUI plugin requirement (`v2.2.3+`)**: `@opencode/plugin` now requires `@opentui/core` and `@opentui/solid` `>= 0.8.0`. In OpenTUI 0.8, `ScrollBox`'s `wrapper`, `viewport`, `content`, and scrollbars are facade objects rather than renderables, and custom `RenderContext` implementations must implement `clock` and `onAnimationTick`.
- **Plugin auto-update rules (`v2.4.0+`)**: Plugins configured as `name@latest`, semver ranges (e.g., `name@^1.2.0`), Git branches, or Git `semver:` ranges are checked and reloaded automatically at startup and every 24 hours (automatically falling back to the previous working version if loading the update fails). Bare package names, pinned versions, Git tags, and commit hashes do not auto-update—update them manually via `opencode plugin update` or Desktop **Settings › Extensions**.
- **GUI plugins**. From `v2.6.0`, legacy desktop GUI plugins need a Psychoscript-compatible release. Install that release, switch to the target project, and check the selected server under **Settings → Extensions → Plugins**. For Web or Desktop connected to a remote server, update both ends to `v2.6.6` or later. See [Plugin Basics](../5-advanced/12a-plugins-basics).

### 2. `@opencode/ai` Root Export Is Now Promise-First; Effect Moved to `@opencode/ai/effect`

> Affects only plugin or SDK developers who directly `import ... from "@opencode/ai"`. CLI, Desktop, and HTTP API users are unaffected.

- **Split entry points**: The `@opencode/ai` root export is now a Promise-first entry point (`ai`, `AI.make()`, `tool()`, etc. return Promises directly and throw `AIError` as-is). If your code relies on Effect / Stream orchestration, update your import path to `@opencode/ai/effect`:

```ts
// v2 standard scripts & async/await usage (Promise API)
import { ai, tool } from "@opencode/ai"

// v2 Effect / Stream orchestration (Effect API)
import { ai, AI, ToolFailure } from "@opencode/ai/effect"
```

- **Related removals**:
  - `v2.2.1` removed four provider entry points (`fal`, `black-forest-labs`, `replicate`, `stability`) and moved five legacy flat entry points to nested paths (for example, `./providers/amazon-bedrock-mantle` → `./providers/amazon-bedrock/mantle`, and `./providers/google-vertex-chat` / `-interactions` / `-mistral` / `-responses` → `./providers/google-vertex/chat`, etc.).
  - `v2.2.7` removed `ImageResponse.image`; read `response.images[0]` instead.

### 3. Enterprise `plugin.use` Policies Now Enforce Strict Source Validation (`v2.5.0`)

If you use `plugin.use` under organization or project `policies` to govern plugin installations, validation tightened significantly in `v2.5.0`:

- **Validated against actual install targets**: Instead of matching only the raw spec string, OpenCode resolves what npm will actually install via `Npm.installs`.
- **Git / URL plugins require exact allow rules**: Scheme-prefixed sources (such as `github:acme/plugin` or `git+https://...`) no longer match package-name wildcards like `allow acme-*`. Under a `deny *` policy, they are blocked unless matched by an exact-source `allow` rule or a bare `*`.
- **Aliases resolve to the real package name**: Aliases such as `x@npm:pkg` are evaluated against the underlying package name (`pkg`).
- **Unparseable specs are rejected outright**: Whenever at least one `plugin.use` `deny` rule exists in policy, any plugin spec that npm cannot parse is rejected immediately.

### 4. Remote MCP Shares One Connection Across Directories by Default; Set `pool: false` for Isolation (`v2.5.0`)

- **New default behavior**: In `v2.5.0+`, all `type: "remote"` MCP servers enable connection pooling by default (`pool` defaults to `true`). As long as a server supports the `2026-07-28` protocol (`protocol` defaults to `"auto"` and automatically falls back to an isolated connection if negotiation fails), has no `identity` set, and uses identical configuration across directories, OpenCode shares one connection across all open directories.
- **How to disable sharing**: If a remote MCP server depends on per-directory session state or isolated project context, explicitly add `"pool": false` to that server's config:

```json
{
  "mcp": {
    "servers": {
      "stateful-remote-mcp": {
        "type": "remote",
        "url": "https://mcp.example.com/sse",
        "pool": false
      }
    }
  }
}
```

- **Opposite default for local MCP**: Local MCP servers (`type: "local"`) still default to `pool: false`. If you want multiple directories to share a single local process (requiring a fixed `cwd` and `2026-07-28` protocol support), opt in explicitly with `"pool": true`.

### 5. Timed-Out `shell` Commands Auto-Background, and Foreground `timeout: 0` Semantics Changed (`v2.3.1`)

- **Timeouts no longer force-kill processes**: Foreground `shell` commands that exceed their timeout (default `120000` ms, or 120 seconds) are no longer terminated immediately; instead, they move to the background automatically and send their output back to the session once finished. The legacy `shell_timeout_background` flag has been removed (leaving it in existing configs will not error).
- **Watch out for `timeout: 0`**: If you—or your custom prompts/scripts—previously passed `timeout: 0` to a foreground `shell` call expecting an indefinite synchronous wait, that behavior has changed: passing `timeout: 0` in foreground mode now falls back to the **default 120-second timeout** and moves the command to the background when it expires. Meanwhile, background commands (`background: true`) with an explicit `timeout` are **stopped** when the timeout expires.
- **Exception for `/automation` scripts**: When `shell` is called inside an `/automation` Code Mode script, a timeout still stops the process and fails that run (because background execution has no interactive session to report back to).
- **Other shell details**: Calls to the legacy `bash` tool name map automatically to `shell` (if a plugin registers its own `bash` tool, the plugin takes precedence); truncated long outputs preserve both head and tail; and the field referencing the full saved output file was renamed from `outputPath` to `fullOutputPath`.

### 6. Background Context Compaction Is On by Default; Set `compaction.background: false` to Control Costs (`v2.3.1`)

- **New default behavior**: `compaction.background` now defaults to `true`. As a conversation approaches the auto-compaction threshold, OpenCode proactively summarizes prior context in the background so your next message doesn't stall waiting for compaction. The legacy `experimental.background_compaction` setting has been removed.
- **Token cost heads-up**: If you end a session before a precomputed background summary gets used, **it still consumes the model tokens required to generate it**. If you mainly run short sessions or keep a strict eye on token spend, disable it explicitly in `opencode.json`—and optionally switch your compaction buffer to percentage notation at the same time:

```json
{
  "compaction": {
    "auto": true,
    "background": false, // Disable background pre-compaction; summarize only when compaction triggers
    "buffer": "20%"      // Percentage notation supported since v2.2.5+: trigger compaction at 80% context usage
  }
}
```

### 7. Other Behavioral Changes Worth Checking

| Change | Introduced In | Details & Recommended Action |
| --- | --- | --- |
| Standalone `webfetch` tool removed | `v2.7.0` | Web fetching now goes through Code Mode `fetch()`, still gated by `webfetch` permission rules. The built-in `explore` agent allows `execute` by default; **custom agents that deny `execute` must allow it to fetch URLs** ([#75741](https://github.com/anomalyco/opencode/pull/75741), [#77063](https://github.com/anomalyco/opencode/pull/77063)). |
| New `opencode_api` permission | `v2.7.0` | Code Mode calls via `fetch("opencode:///api/...")` now use `opencode_api` (resource like `POST /api/session`) instead of `shell` rules; the built-in `plan` agent denies it by default. Teams that restrict `shell` or run `*: deny` custom agents should add an `opencode_api` rule ([#76081](https://github.com/anomalyco/opencode/pull/76081), [#76688](https://github.com/anomalyco/opencode/pull/76688)). |
| Session and worktree tools now enforce permissions | `v2.7.0` | `opencode.session.create` / `prompt` / `rename` / `move` / `interrupt` call `permission.assert` before executing (the action is the underscore ID, e.g. `opencode_session_prompt`), and `worktree_create` reuses `edit`. The old "a `deny` rule has no effect" symptom is gone, but rules must use the underscore action name ([#77048](https://github.com/anomalyco/opencode/pull/77048)). |
| `opencode api` skips the trailing newline when not a TTY | `v2.7.0` | Output redirected to a file or pipe is written byte for byte with no appended `\n`; scripts that relied on a trailing newline must add their own ([#75796](https://github.com/anomalyco/opencode/pull/75796)). |
| Several experimental flags graduated and were removed | `v2.7.0` | `subagent_join`, `codemode_shell_timeout`, `opencode_api`, `compaction_jobs`, and `litellm_gateways` are always on, and `no_project` was replaced by the experimental Desktop Home folder setting. Leftover `experimental.<flag>: false` entries are ignored ([#75744](https://github.com/anomalyco/opencode/pull/75744), [#75716](https://github.com/anomalyco/opencode/pull/75716)). |
| MCP event watches fall back to polling | `v2.7.0` | When a server offers only `poll` delivery, `/automation` event watches switch to `events/poll` automatically, and `list_mcp_events` lists both `push` and `poll` events ([#75813](https://github.com/anomalyco/opencode/pull/75813)). |
| Experimental `location.scratch` endpoint removed | `v2.7.0` | `POST /api/experimental/location/scratch` and the SDK's `client.experimental.location.scratch` are gone; scripts still calling it get a `404` ([#75716](https://github.com/anomalyco/opencode/pull/75716)). |
| Browser pairing | `v2.6.0` | Pairing cookies from `v2.5.x` no longer work. Run `opencode pair` on the server and follow the [browser pairing steps](../5-advanced/09a-remote-basics). |
| Code automations | `v2.6.0` | The 30-second limit is gone. If a script relied on it, explicitly set `"timeout": "30 seconds"` in the [automation](../3-workflow/05-automations). |
| Google AI plan | `v2.6.5` | New sessions prefer Gemini Helium when it is available and you have no configured default. Check your [model settings](../1-start/04-connect) to keep another model. |
| Session sharing retired | `v1.19.1` | The session-sharing service has been shut down; legacy share links, share commands, and importing sessions via share URLs are no longer available |
| GitHub Copilot token | `v2.4.0` | Generic `GITHUB_TOKEN` is no longer read; switch to `COPILOT_GITHUB_TOKEN` or sign in via OAuth with `/connect` |
| Image tool renamed | `v2.4.0` | `experimental_image_generate` was renamed to `generate_image`; config permission rules are mapped automatically, but legacy "Always allow" approvals do not carry over and will prompt once |
| Narrower `webfetch` approval | `v2.4.2` | Selecting "Always allow" now authorizes only the current site instead of globally allowing all URLs (previously saved approvals remain intact) |
| Refreshed default TUI theme | `v2.4.0` | The `opencode` theme switched to a refreshed visual palette; if you prefer the original colors, select `opencode-classic` in **Theme** |
| `CLAUDE.md` fallback restored | `v2.3.1` | When a directory has no `AGENTS.md`, OpenCode automatically reads `CLAUDE.md` (with global fallback to `~/.claude/CLAUDE.md`); disable it via `OPENCODE_DISABLE_CLAUDE_CODE=1` or `OPENCODE_DISABLE_CLAUDE_CODE_PROMPT=1` |

---

## Post-Upgrade 3-Minute Self-Check Checklist

After upgrading, spend three minutes running through these three steps to verify your environment is ready:

### Minute 1: Verify Version, Background Service & Config Diagnostics

```bash
# 1. Confirm you've upgraded to OpenCode 2.x (e.g., 2.6.6)
opencode --version

# 2. Check the unified v2 background service status
opencode service status

# 3. Inspect normalized effective config sources (skipped legacy keys won't appear here)
#    and find the service log directory to review any "configuration normalization diagnostic" entries
opencode debug config
opencode debug paths log
```

- [ ] `opencode --version` outputs `2.6.6` (or the latest `2.x`)
- [ ] `opencode service status` shows the background service running normally (if not running, execute `opencode service start`)
- [ ] `opencode debug config` cleanly prints normalized effective config sources (skipped legacy keys do not appear in its output); to audit and remove deprecated keys, inspect `configuration normalization diagnostic` entries in the service log directory returned by `opencode debug paths log`

### Minute 2: Verify Models, Plugins & MCP Connections

```bash
# 4. Check available models (providers defined only in config, such as Ollama, now appear directly)
opencode models

# 5. Check installed plugins and update status to ensure no broken v1 plugins remain
opencode plugin list
opencode plugin check

# 6. Check MCP server connection status
opencode mcp list
```

- [ ] Your regular providers and models appear properly; GitHub Copilot users have switched to `COPILOT_GITHUB_TOKEN` or OAuth
- [ ] Legacy v1 plugins are upgraded to v2-compatible versions or removed; if enterprise `plugin.use` policies are active, Git/URL plugins have exact allow rules configured
- [ ] All MCP servers are reachable and healthy; remote MCP servers that require per-directory state isolation have `pool: false` set

### Minute 3: Spot-Check Session History & Try v2 Features

```bash
# 7. Confirm your v1 session history carried over intact
opencode session list
```

Open TUI (run `opencode`) or launch the Desktop app:

- [ ] Open a random v1 session and verify the full message history is intact and readable
- [ ] Run `/models` and `/mcp` to confirm interactive pickers and connections work properly
- [ ] Decide whether to set `compaction.background: false` based on your cost preferences, and pick either the new `opencode` theme or `opencode-classic`
- [ ] Try v2's new features: run `/goal` or `/automation` to verify command availability, or explore the built-in browser and persistent terminals in the Desktop sidebar

---

## Legacy Versions: Migrating from OpenCode 0.x to 1.0

> 💡 **If you are already running OpenCode 1.0 or higher, you can skip this legacy migration section.**

Smoothly upgrade from OpenCode 0.x to 1.0.

### Version Overview

OpenCode 1.0 was a complete rewrite of the TUI.

It migrated from the Go + Bubbletea TUI to an internal framework, OpenTUI (Zig + SolidJS), resolving performance and capability limitations.

The new TUI works the same way as the previous version because it connects to the same OpenCode server.

### Upgrade Methods

#### Automatic Upgrade

```bash
# Upgrade to 1.0
opencode upgrade 1.0.0

# Downgrade back to 0.x
opencode upgrade 0.15.31
```

#### Manual Upgrade

```bash
# npm
npm install -g opencode-ai

# Homebrew
brew upgrade opencode

# Scoop
scoop update opencode
```

> Note: If you are using an older version, it may not automatically upgrade to 1.0. Some earlier versions automatically pull the latest release.

### UX Changes

1. **More compact session history** - Only shows full details for edit and bash tools

2. **New command palette** - Press `Ctrl+P` in any context to view all available actions

3. **New session sidebar** - Toggleable sidebar containing useful session details

4. **Some features removed** - Removed a few features with uncertain usage. If an important feature is missing, please submit an Issue

### Breaking Changes (0.x → 1.0)

#### Keybinding Renames

| Old Name | New Name |
| --- | --- |
| `messages_revert` | `messages_undo` |
| `switch_agent` | `agent_cycle` |
| `switch_agent_reverse` | `agent_cycle_reverse` |
| `switch_mode` | `agent_cycle` |
| `switch_mode_reverse` | `agent_cycle_reverse` |

#### Keybinding Removals

The following keybindings have been removed:

- `messages_layout_toggle`
- `messages_next`
- `messages_previous`
- `file_diff_toggle`
- `file_search`
- `file_close`
- `file_list`
- `app_help`
- `project_init`
- `tool_details`
- `thinking_blocks`

If your configuration uses any of these keybindings, you need to remove them.

### 0.x → 1.0 Migration Checklist

#### Before Upgrading

- [ ] Back up current configuration files
- [ ] Record the models and settings currently in use
- [ ] Export important session records

#### During Upgrade

- [ ] Run `opencode upgrade 1.0.0`
- [ ] Check keybinding configuration and remove deprecated bindings
- [ ] Update renamed keybindings

#### After Upgrading

- [ ] Verify `opencode --version` shows 1.x
- [ ] Test model connection with `/models`
- [ ] Test basic conversation functionality
- [ ] Verify custom Agents and Skills
- [ ] Get familiar with the new command palette (`Ctrl+P`)

### 0.x Rollback Plan

If you encounter issues and need to roll back:

```bash
# Downgrade to 0.x
opencode upgrade 0.15.31
```

---

## Getting Help

- [Troubleshooting](/en/appendix/troubleshoot) - Diagnose and resolve common issues
- [GitHub Issues](https://github.com/anomalyco/opencode/issues) - Report issues

---

## Related Resources

- [OpenCode v2.6 highlights](../changelog/#v2-6) and [v2.6.0 migration notes](https://github.com/anomalyco/opencode/releases/tag/v2.6.0)
- [OpenCode v2.5 Release Notes (v2.5.1)](https://github.com/anomalyco/opencode/releases/tag/v2.5.1) - Latest v2.5.x release details
- [OpenCode v1.19 Release Notes (v1.19.6)](https://github.com/anomalyco/opencode/releases/tag/v1.19.6) - 1.x-to-2.0 transition release notes
- [CLI Command Reference](/en/appendix/cli) - Detailed CLI commands and options
- [Configuration Reference](/en/appendix/config-ref) - Complete configuration field reference
- [Keybinding Reference](/en/appendix/keybinds) - Keyboard shortcut configuration
- [Context Compaction](/en/5-advanced/20-compaction) - Background compaction and buffer tuning
- [MCP Basics](/en/5-advanced/07a-mcp-basics) - MCP configuration and connection pooling
- [Plugin Basics](/en/5-advanced/12a-plugins-basics) - Plugin architecture overview
- [Changelog](https://github.com/anomalyco/opencode/releases) - Official release history

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> The upgrade commands reference `v1.19.6`. The table retains the `v2.5.1` migration references and uses `v2.6.6` for the new behavior in this series.

| Feature / Change | File Path | Lines |
| --- | --- | --- |
| Browser link handling | [`packages/desktop/features/browser/src/links.rs`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/features/browser/src/links.rs#L105-L117) | 105-117 |
| Remote GUI plugin parameters | [`packages/protocol/src/groups/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/protocol/src/groups/plugin.ts#L24-L42) | 24-42 |
| MCP server configuration | [`packages/schema/src/config/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/schema/src/config/mcp.ts#L19-L22) | 19-22 |
| Same-origin OAuth headers | [`packages/core/src/mcp/oauth.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/mcp/oauth.ts#L67-L78) | 67-78 |
| Google AI plan default model | [`packages/core/src/plugin/provider/google-ai-plan.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/plugin/provider/google-ai-plan.ts#L167-L171) | 167-171 |
| `opencode upgrade --major` CLI flag & logic | [`packages/opencode/src/cli/cmd/upgrade.ts` (`v1.19.6`)](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/cli/cmd/upgrade.ts#L22-L67) | 22-67 |
| 1.x/2.x update channel isolation & per-package-manager switch/rollback logic | [`packages/opencode/src/installation/index.ts` (`v1.19.6`)](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/installation/index.ts#L46-L101) | 46-101, 188-220, 306-382 |
| TUI `/update` dialog & 2.0 upgrade target selection | [`packages/tui/src/component/dialog-update.tsx` (`v1.19.6`)](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/tui/src/component/dialog-update.tsx#L15-L76) | 15-76 |
| Desktop background download for 2.0 & Restart / Upgrade on quit / Later controller | [`packages/desktop/src/main/updater-controller.ts` (`v1.19.6`)](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/desktop/src/main/updater-controller.ts#L20-L108) | 20-108 |
| Desktop 2.0 upgrade card copy & data preservation notice | [`packages/app/src/i18n/en.ts` (`v1.19.6`)](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/app/src/i18n/en.ts#L484-L498) | 484-498 |
| Automatic database migration & legacy `auth.json` credential import | [`packages/core/src/database/migration.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/database/migration.ts#L41-L70) | 41-70 |
| Automatic v1-to-v2 config normalization & deprecated key diagnostics | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L46-L220) | 46-220, 395-447 |
| v2 plugin module export contract & strict `plugin.use` source validation | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/module.ts#L47-L110) | 47-110 |
| TUI plugin OpenTUI `>=0.8.0` dependency requirement | [`packages/plugin/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/package.json#L52-L60) | 52-60 |
| `@opencode/ai` Promise root export & `@opencode/ai/effect` separate entry point | [`packages/ai/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/index.ts#L59-L80) / [`packages/ai/src/effect.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/effect.ts#L1-L39) | 59-80, 397-446 / 1-39 |
| Default remote MCP connection pooling & `pool` config schema | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L26-L76) / [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L904-L913) | 26-76 / 904-913 |
| MCP reconnect backoff & 30-day tool-list cache | [`packages/core/src/mcp/resilience.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/resilience.ts#L24-L60) | 24-60 |
| Shell timeout auto-backgrounding, foreground `timeout: 0` 120s fallback & automation exception | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L79) | 33-79, 489-503, 686-715 |
| Default background compaction, `compaction.background` & percentage `buffer` | [`packages/schema/src/config/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/compaction.ts#L10-L27) / [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/compaction.ts#L278-L279) | 10-27 / 278, 367 |
| `/goal` loop & safety limit constants | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal.ts#L16-L42) | 16-42 |
| `/automation` config toggle & tool plugin | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L59-L62) / [`packages/core/src/tool/plugin/automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/automation.ts#L45-L64) | 59-62 / 45-64 |
| Default concurrent background subagent execution & result delivery | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/subagent.ts#L17-L58) | 17-58 |
| `generate_image`, `generate_video` & Artifacts tools | [`packages/core/src/tool/plugin/image-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/image-generate.ts#L27-L51) / [`video-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/video-generate.ts#L25-L45) / [`artifact.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/artifact.ts#L192-L286) | 27-51 / 25-45 / 192-286 |
| Built-in browser plugin entry point | [`packages/plugin-browser/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin-browser/src/index.ts#L1-L13) | 1-13 |
| GitHub Copilot reading only `COPILOT_GITHUB_TOKEN` | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/github-copilot.ts#L298-L303) | 298-303 |
| Site-scoped `webfetch` approval & `CLAUDE.md` fallback discovery | [`packages/core/src/tool/plugin/webfetch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/webfetch.ts#L149-L155) / [`packages/core/src/instruction-discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/instruction-discovery.ts#L43-L129) | 149-155 / 43, 127-129 |
| v2 CLI diagnostics & management subcommand definitions | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L150-L563) | 150-563 |

**Key Constants & Defaults**:
- `DEFAULT_TIMEOUT_MS = 120000` (`shell.ts`): Default foreground `shell` timeout (120 seconds); passing `0` falls back to this default
- `MAX_ROUNDS = 50` / `MAX_STALLS = 3` / `WAIT_LIMIT = Duration.minutes(30)` (`goal.ts`): `/goal` loop safety thresholds
- `SAVED_TTL_MS = 30 * 24 * 60 * 60 * 1000` (`resilience.ts`): Local MCP tool-list cache TTL (30 days)
- `compaction.background = true` (`compaction.ts`): Background context pre-compaction enabled by default
- `RemoteConfig.pool = true` / `LocalConfig.pool = false` (`mcp.ts` / `mcp/index.ts`): Default connection pooling policies for remote and local MCP servers

</details>
