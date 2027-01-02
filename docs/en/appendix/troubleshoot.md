---
title: "Troubleshoot OpenCode Errors: Failed to Send Prompt, Ollama & MCP"
description: "Fix OpenCode 'Failed to send prompt: Unexpected server error. Check server logs for details.', missing Ollama models, MCP disconnects, the removed webfetch tool (v2.7.0), skills or agents silently skipped by quoted frontmatter, 'opencode run' auto-rejecting permissions in a shared session, and OAuth refresh-token sign-outs across processes."
---

# Troubleshooting

> Aligned with **OpenCode `v2.5.1`** source code to systematically diagnose and resolve everyday errors and top v2 issues.

## Start with the first error

- `command not found` — [locate the executable](../1-start/02b-install-troubleshoot).
- A single provider fails — [check connectivity and access](../1-start/03-network).
- [`Failed to send prompt`](#prompt-failed) — send a short message without attachments in a new session and look up the error reference in the logs.
- [`400 invalid_request_error (param: messages)` / `Timed out waiting for response headers`](#session-history-400-timeout) — test `/new` to isolate session-history poisoning, then recover with `/compact` or tune `headerTimeout`.
- [`No compatible browser engine is available`](#desktop-browser-engine-mismatch) — common on Linux distro builds packaged ahead of the engine feed; see Section 8.
- [`webfetch` tool not found, or a custom agent can't fetch pages](#webfetch-missing-code-mode) — confirm you upgraded to `v2.7.0` (the standalone tool moved into Code Mode `fetch()`), then check whether that agent denies `execute` or `webfetch`; see Section 9.
- [A new skill, agent, or command vanished without any error](#frontmatter-leading-quote-skipped) (missing from `/skills`, `opencode debug agents`, and `/` autocomplete) — look for a frontmatter value that **starts with a quote**; see Section 10.
- [`This non-interactive run cannot ask the user for permission`](#run-session-shared-auto-reject) shows up in a session you have open in Desktop or the TUI — check whether a script attached to that same session with `opencode run --session <id>`; see Section 11.
- [`refresh token has already been used`](#oauth-refresh-lock) signs out every OpenCode process on the machine at once — verify they all share the same state directory.
- [Missing local Ollama models](../1-start/04g-ollama#check-local) — list models on the host running the service.
- [Web UI pairing failed](../5-advanced/09a-remote-basics) — check whether you are using a foreground instance or the background service.

For [community help](../community), include the operating system, version, reproduction steps and the first error with private details removed.

## 📝 Study Notes

Core takeaways from this guide:

<img src="/images/appendix/troubleshoot-notes.mini.webp"
     alt="OpenCode Troubleshooting Study Notes"
     data-zoom-src="/images/appendix/troubleshoot-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## Logs and Storage Locations

### Log Files & Debug Output

In OpenCode v2, the CLI, TUI, and shared background server all append to a single unified log file—`opencode.log` (or `opencode-<channel>.log` on local/dev channels)—rather than creating 10 separate timestamped files. When the file exceeds **50 MiB**, an hourly background check truncates it in place to keep the most recent **25 MiB**.

| Platform | Default Log Directory |
| --- | --- |
| macOS / Linux | `~/.local/share/opencode/log/` |
| Windows | `%USERPROFILE%\.local\share\opencode\log\` |

```bash
# Print all exact paths, or only the log directory / database path
opencode debug paths
opencode debug paths log
opencode debug paths db

# View the last 100 log lines (role=cli for the client, role=server for the background server)
tail -n 100 "$(opencode debug paths log)/opencode.log"

# Enable DEBUG logs and run a standalone server printing directly to stderr (v2 controls log level via env var)
OPENCODE_LOG_LEVEL=DEBUG opencode --print-logs --standalone
```

::: warning Do Not Delete the Database While Troubleshooting
OpenCode v2 stores session history, project indexes, and saved login credentials in a single SQLite database `opencode.db` (locate it with `opencode debug paths db`). **Never run `rm -rf ~/.local/share/opencode`** while troubleshooting, or you will lose all your sessions and credentials.
:::

### Storage Locations Reference

| Data Type | Default Path | Description |
| --- | --- | --- |
| Main config file | `~/.config/opencode/opencode.json(c)` | Global models, providers, agents, MCP servers, permissions, and policies |
| TUI / CLI interface config | `~/.config/opencode/cli.json` | Global terminal preferences: theme, keybinds, `session.verbosity`, alert sounds, etc. |
| Sessions & credentials database | `~/.local/share/opencode/opencode.db` | SQLite storage (replaces legacy `storage/` and `auth.json`) |
| Log file | `~/.local/share/opencode/log/opencode.log` | Structured log shared by CLI and background server |
| Truncated full tool outputs | `~/.local/share/opencode/tool-output/` | Automatically retained for 7 days |
| Cache & plugin packages | `~/.cache/opencode/` | Cache only; safe to clear |

---

## Top OpenCode v2 Troubleshooting Issues

### 1. How to Collapse or Expand AI Thinking & Tool Calls (`session.verbosity` / collapse thinking)

**Symptoms**: The transcript either floods your screen with file reads and searches, or collapses everything into a single summary line (such as `3 commands, 1 edit, 2 thoughts`) when you want to inspect the model's full reasoning.

**Cause**: In `v2.5.1`, the TUI defaults `session.verbosity` to `"low"` (collapsing consecutive thinking blocks, tool calls, and instruction loads into a single activity summary) and defaults `session.thinking` to `"hide"` (collapsing model reasoning blocks).

**Method 1: Toggle Instantly via `/settings` in the TUI (Recommended)**

1. Type `/settings` in the input box and press Enter (or press `Ctrl+P` and search for **Open settings**).
2. Under the **Session** section, use Left/Right arrows or Enter to adjust these three options (changes apply immediately and save back to `~/.config/opencode/cli.json`):
   - **Verbosity** (`session.verbosity`):
     - `low` (default): Collapses consecutive thinking blocks, tool calls, and instruction loads into a single-line activity summary.
     - `medium`: Removes the outer roll-up summary while keeping adjacent exploration tools and thinking blocks grouped separately.
     - `high`: Automatically expands exploration tool groups (`read` / `glob` / `grep` / `webfetch` / `websearch`) and instruction groups by default.
   - **Thinking** (`session.thinking`): Set to `show` to expand model reasoning by default, or `hide` to keep it collapsed.
   - **Tool grouping** (`session.grouping`): Set to `auto` to merge consecutive read/search calls, or `none` to display each call individually.

**Method 2: Edit `~/.config/opencode/cli.json` Directly**

Saving hot-reloads the TUI immediately—no restart needed:

```jsonc
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "session": {
    "verbosity": "medium", // Options: "low" | "medium" | "high"
    "thinking": "show",    // Options: "hide" | "show"
    "grouping": "auto"     // Options: "auto" | "none"
  },
  // To toggle with one keypress, bind unused keys (all three default to "none")
  "keybinds": {
    "session.toggle.thinking": "<leader>h",
    "session.verbosity.cycle": "<leader>v",
    "session.toggle.exploration_grouping": "<leader>k"
  }
}
```

> If you use minimal mode (`opencode mini`), the corresponding settings are `mini.thinking` (`"show" | "hide"`) and `mini.tools` (`"show" | "hide"`) in `cli.json`, also editable via `/settings`.

---

<span id="prompt-failed"></span>

### 2. `Failed to send prompt` / `Unexpected server error` / Payload Too Large or Attachment Limits

**Symptoms**:
- The TUI or Desktop app displays `Failed to send prompt` or `Unexpected server error. Check server logs for details.` (accompanied by a reference ID like `err_a1b2c3d4`).
- Sending conversations with multiple screenshots, audio/video files, or large documents triggers HTTP `413` (`payload too large` / `request entity too large`), `too many images`, `too_many_pdfs`, or `the PDF is password protected`.

**Step 1: Check Background Server Status and Server Logs**

```bash
# 1. Check whether the shared background server is running (if "stopped", it exited unexpectedly)
opencode service status

# If stopped or unresponsive, restart the background server
opencode service restart

# 2. Locate the log directory and search for the ref ID or error keywords
LOG_DIR="$(opencode debug paths log)"
grep -E "err_|ERROR|WARN" "$LOG_DIR/opencode.log" | tail -n 50

# 3. Reproduce in standalone mode to isolate background-server issues from project-specific issues
OPENCODE_LOG_LEVEL=DEBUG opencode --print-logs --standalone
```

**Step 2: Understand `v2.4.6+` Automatic Media Overflow Pruning**

If a long thread accumulates many images, audio/video files, or PDFs and hits payload limits, OpenCode `v2.4.6+` provides two layers of automatic protection so you don't have to restart your session:

1. **Pre-send default budget pruning**: Whenever a model request is assembled, if inline images exceed **25 MiB** total, the oldest images are pruned down below **15 MiB**; if audio/video attachments exceed **60 MiB or 4 items**, they are pruned down to **30 MiB and at most 2 items**. Removed historical media is replaced with a text placeholder instructing the model not to fabricate from memory and to re-read the file if needed.
2. **Post-error limit learning and retry**: If the upstream provider still returns a count limit (`media-limit`) or size limit (`payload-too-large` / HTTP `413`), `MediaLimit` records the learned cap for that route/session (keeping 25% headroom below a hinted count limit or halving it; halving total byte budget), prunes older media, and automatically retries. If it still exceeds the limit after pruning, it falls back to context compaction (`recoverOverflow`) and retries again.

If a single new message itself exceeds your gateway's limit (for example, gateways capping requests at 64 MiB, or `opencode run -f` capping single files at 10 MiB):
- Run `/compact` to trim context, or `/new` to start a fresh session;
- Configure `media.image` in `opencode.json` to cap image resize dimensions and Base64 byte size;
- Prefer letting the model inspect large files by path via the `read` tool instead of inlining multiple large media files into a single prompt.

**Step 3: Password-Protected PDFs Blocked Before Sending**

Starting in `v2.4.6`, OpenCode checks PDF attachments before sending using its built-in parser (`Pdf.needsPassword`) to detect whether an **open password (user password)** is required. If so, it blocks the file upfront with:

```text
ERROR: Cannot read "xxx.pdf" (the PDF is password protected). Inform the user and ask for a copy without a password.
```

This is an intentional safeguard so an unreadable PDF does not enter session history and break every subsequent turn. Note: **permissions-encrypted PDFs that only restrict printing or copying (empty open password) still read normally**. Strip the open password with a PDF tool and re-attach the file.

---

### 3. `opencode upgrade` Fails on Pre-`v1.19.2` or When Upgrading to v2

**Symptoms**: Running `opencode upgrade` on an older OpenCode 1.x release is rejected by the install script, or running `opencode upgrade 2.5.1` on `1.19.x` fails with an error disallowing direct cross-major upgrades.

**Cause**: 1.x/2.x update channel isolation was introduced in `v1.19.2`. Running a bare `opencode upgrade` on versions older than `v1.19.2` causes install methods like `curl` to resolve GitHub Latest (which is 2.x) and get rejected by the remote install script; on `v1.19.2+`, explicitly passing a 2.x version (such as `opencode upgrade 2.5.1`) is also blocked intentionally.

**Solution (Standard Two-Step Upgrade)**:

```bash
# Step 1: If currently below v1.19.2, upgrade to the latest 1.x bridge release with an explicit version
opencode upgrade 1.19.6

# Step 2: Explicitly migrate to OpenCode v2 (automatically adapts to your install method:
# npm/pnpm/bun/yarn switches to @opencode/cli, curl updates ~/.opencode/bin/opencode, brew switches to anomalyco/tap/opencode-v2)
opencode upgrade --major

# Verify the installed version
opencode --version
```

- If you installed via `choco` / `scoop`, or if a `curl` upgrade was interrupted mid-way, switch manually using your preferred method:
  - Official script: `curl -fsSL https://opencode.ai/v2/install | bash`
  - npm: `npm uninstall -g opencode-ai && npm install -g @opencode/cli`
- For the full package manager matrix, lossless data migration details, and post-upgrade checklist, see the [OpenCode v1 to v2 Migration Guide](/en/appendix/migration).

---

### 4. Local Ollama Models Don't Show Up in `/models`

**Symptoms**: Ollama is running locally—and may even be configured in `opencode.json`—yet `/models` or `opencode models` does not list your local models.

**Two v2 Changes to Keep in Mind**:
- Starting in **`v2.4.1`**, **Ollama and any provider configured under `providers` in `opencode.json` no longer require running `/connect`**.
- In local environments, the built-in `OllamaPlugin` automatically probes `http://127.0.0.1:11434` (polling `/api/tags` and `/api/show` every 30 seconds with a 15-second timeout) and surfaces discovered chat models directly in `/models`.

**5-Point Checklist When Models Are Missing**:

1. **Verify Ollama is running and reachable**:
   ```bash
   curl -s http://127.0.0.1:11434/api/tags
   ```
   If Ollama listens on a custom port or another LAN host, specify `baseURL` explicitly in `opencode.json` (the plugin automatically strips trailing `/v1` or `/api` when probing `/api/tags`):
   ```jsonc
   {
     "providers": {
       "ollama": {
         "settings": {
           "baseURL": "http://192.168.1.10:11434/v1"
         }
       }
     }
   }
   ```
2. **Confirm you pulled a chat completion model, not an embedding-only model**: `OllamaPlugin` only displays models whose `/api/show` `capabilities` include `"completion"`. Embedding-only models such as `nomic-embed-text` are filtered out automatically. Make sure you have at least one chat model pulled (e.g., `ollama pull qwen3:8b`).
3. **Check whether you're expecting local `11434` probing in a remote environment**: When the active workspace runs in a remote environment (`!environment.local`), OpenCode does not auto-scan `127.0.0.1:11434`. You must configure `providers.ollama.settings.baseURL` explicitly as shown in Step 1.
4. **Inspect the effective config and policies with `opencode debug config`**:
   ```bash
   opencode debug config
   ```
   Verify `providers.ollama` has no syntax errors or unintended overrides, and that `policies` does not deny `ollama` via `provider.use`.
5. **Check discovery failure logs**:
   ```bash
   grep -i "ollama" "$(opencode debug paths log)/opencode.log" | tail -n 20
   ```
   If you see `failed to discover Ollama models`, fix your network or proxy settings based on the logged `baseURL` and error (watch out for `HTTP_PROXY` intercepting `127.0.0.1`; set `NO_PROXY=127.0.0.1,localhost`). **Note**: This warning is only logged when `providers.ollama.settings.baseURL` is explicitly configured in `opencode.json`; failures during default `127.0.0.1:11434` auto-discovery are skipped silently, so test directly with `curl` from Step 1. For more setup details, see the [Local Ollama Connection Guide](/en/1-start/04g-ollama).

---

### 5. MCP Server Disconnects or Sluggishness Across Multiple Projects

**Symptoms**: Remote MCP tools vanish or time out after intermittent disconnects, or opening a dozen project windows causes MCP connections and child processes to explode—slowing down your machine or hitting remote connection limits.

**Mechanism 1: `v2.4.4+` Auto-Reconnect & 30-Day Tool List Cache (`v2.4.5+` Stale Cache Cleanup)**

- **Unexpected disconnect after connecting**: OpenCode keeps discovered tools visible and reconnects in the background with exponential backoff (`1s → 2s → 4s → 8s`, capped at `10s`). Calling a tool also triggers an immediate reconnect attempt.
- **Cold-start unreachable**: Servers that have never connected retry up to 6 times (`2s → 8s → 32s → 128s → 512s → 2048s`). However, if a local command does not exist or a remote endpoint returns `404` / `410`, OpenCode marks it `missing`, stops retrying, and clears the stale cache.
- **30-day persisted cache**: Tool catalogs persist in local SQLite KV storage for up to 30 days (`SAVED_TTL_MS`), so restarts show tools right away without blocking on slow MCP handshakes.
- **Check status & re-authenticate**:
  ```bash
  opencode mcp list
  ```
  If a remote MCP server shows `needs_auth`, run `/mcps` in the TUI and select the server to complete OAuth authentication (do not ask an agent to run interactive `opencode mcp auth` inside the shell tool).

**Mechanism 2: `v2.5.0+` Connection Pooling (`pool`) for Multi-Project Performance & Isolation**

| MCP Type | `pool` Default | Common Scenarios & Tuning Advice |
| --- | --- | --- |
| Remote MCP (`type: "remote"`) | **`true`** (shared single connection) | Automatically shares one connection across projects whenever the server negotiates the `2026-07-28` protocol (`protocol` defaults to `"auto"`), has no `identity` configured, and shares identical config across directories. If a remote MCP keeps **per-project stateful context** (causing cross-project bleed), set `"pool": false` explicitly |
| Local MCP (`type: "local"`) | **`false`** (separate process per directory) | Opening many projects spawns duplicate child processes and consumes extra RAM. If a local MCP is directory-independent and supports the `2026-07-28` protocol, set a fixed `cwd` and explicitly enable `"pool": true` to share a single process |

```jsonc
{
  "mcp": {
    "servers": {
      "stateful-remote-mcp": {
        "type": "remote",
        "url": "https://mcp.example.com/sse",
        "pool": false // Disable pooling to restore per-directory isolated connections
      },
      "shared-local-mcp": {
        "type": "local",
        "command": ["npx", "-y", "my-stateless-mcp"],
        "cwd": "~",
        "pool": true  // Share one local MCP process across projects to cut memory usage
      }
    }
  }
}
```

---

### 6. v2 Plugin Load Failures, `plugin.use` Blocks, or Claude Agent Quota Resets

#### Case A: v2 Plugin Fails to Load or Silently Doesn't Activate (`plugin.use` Strict Filtering)

**Step 1: Diagnose Plugin Status via CLI**

```bash
# List loaded Server and TUI plugins
opencode plugin list

# Check package plugin status and available updates (prints errors and exits with code 1 on load failures)
opencode plugin check
```

**Step 2: Fix by Root Cause**

1. **Legacy v1 plugin contract mismatch**:
   If `opencode plugin check` or the log reports `Plugin must export a default definition with an id and an effect or setup function.` or `Plugin entrypoint not found`, the plugin still uses the v1 API. Run `opencode plugin update` to install the author's v2 release, or update the plugin to default-export `{ id, effect }` / `{ id, setup }` using `@opencode/plugin` (TUI plugins also require `@opentui/core` and `@opentui/solid >= 0.8.0`).
2. **Silently blocked by `v2.5.0+` strict `plugin.use` rules**:
   Plugins denied by `policies` are stripped from the runtime list and will not appear in `opencode plugin list`. Run `opencode debug config` to inspect `policies`:
   - **No wildcard `allow` for Git/URL plugins**: Scheme-prefixed sources (such as `git+https://...` or `github:...`) **no longer match** any `allow` rule containing `*` or `?` other than a bare `"*"`. Specify the exact full source string instead:
     ```jsonc
     {
       "policies": [
         { "action": "plugin.use", "resource": "*", "effect": "deny" },
         // ❌ Will NOT allow scheme-prefixed sources in v2.5.0+
         // { "action": "plugin.use", "resource": "git+https://*.corp.com/*", "effect": "allow" },
         // ✅ Must specify the exact full source string
         { "action": "plugin.use", "resource": "git+https://github.com/acme/repo.git", "effect": "allow" }
       ]
     }
     ```
   - **npm aliases validate against the real package name**: When declared as `alias@npm:real-pkg`, the policy engine resolves `real-pkg` and checks that name—your allowlist must permit `real-pkg`.
   - **Unparseable specs**: If **any** `plugin.use` `deny` rule exists in `policies`, any plugin spec that npm cannot parse is rejected automatically—double-check the package name or path spelling.

#### Case B: Claude Agent (`claude-agent`) Quota Exhausted & Reset Time / Expired Login

**Symptoms**:
```text
Claude Code subscription limit reached (five hour). Resets at 2026/12/13 18:00:00 GMT+8.
```
Or:
```text
Run `claude auth login` in a terminal
```
Or upstream 529 overload:
```text
Anthropic is overloaded (529). Claude Code exhausted its retries. Try again shortly.
```

**Cause & Mechanism**: When `claude-agent` receives a subscription rate/quota rejection, OpenCode converts it into a `QuotaExceededError` and formats the `Resets at` timestamp in **your local timezone**. Because subscription windows can span hours or days, **OpenCode intentionally does not auto-retry quota exhaustion**.

**Solutions**:
1. **Temporarily switch models**: Run `/models` to switch to another connected model until the displayed local reset time passes.
2. **Re-authenticate expired login**: Run `claude auth login` in a terminal—no OpenCode restart required.
3. **Automatic multi-account rotation**: If you have multiple Claude Code config directories, configure `configDir` as an array for `claude-agent` in `opencode.json`. When one account hits its subscription limit before producing any visible output, `ClaudeAccounts` automatically rotates to the next directory and retries (note: directory rotation does not trigger when `ANTHROPIC_API_KEY` or `ANTHROPIC_AUTH_TOKEN` is set):
   ```jsonc
   {
     "providers": {
       "claude-agent": {
         "settings": {
           "configDir": ["~/.claude", "~/.claude-work"]
         }
       }
     }
   }
   ```

### 7. Long Sessions Failing with `400 invalid_request_error (param: messages)`, `multimodal input is not supported`, or `Timed out waiting for response headers` {#session-history-400-timeout}

**Symptoms**:
- A plain-text follow-up repeatedly fails with `provider.invalid-request · 400 (type: invalid_request_error, param: messages)` or `400 multimodal input is not supported by this chat renderer`
- Requests stall for 5 minutes and fail with `AI.Error: Timed out waiting for response headers`
- A fresh `/new` session in the same project works fine, yet **neither `/fork` nor a full `opencode uninstall` + reinstall fixes the stuck session**

**Root Cause (The Hidden Mechanism)**:
On every turn, OpenCode replays the **entire persisted session history from `opencode.db`—including screenshots, attachments, and tool outputs from dozens of turns ago**:
- `opencode uninstall` intentionally preserves `opencode.db`, and `/fork` copies the exact same history, so neither removes a "poisoned" turn;
- If an earlier image part is rejected after a backend switch to text-only, a tool result carries malformed bytes, or a 200k+ token + image payload takes longer than 5 minutes for a slow gateway to start responding, every subsequent message in that session fails the same way.

**Four-Step Diagnosis & Recovery**:

1. **Isolate with `/new` first**: Send a short text prompt in a new session. If `/new` succeeds, the issue is **session history or large-payload timeout**, not a broken install.
2. **Try `/compact` before abandoning the session**:
   - When historical images trigger `multimodal input is not supported` or bloat the payload, running `/compact` replaces older turns (and inline images) with a clean text summary and typically restores the session immediately.
   - If `/compact` itself returns `400` (because compaction also sends the offending history), run `/undo` to step back past the bad turn, or run `opencode session export <sessionID>` to inspect the trailing messages and oversized base64 parts.
3. **Separate client header timeout from upstream gateway `504` (`headerTimeout`)**:
   - In OpenCode `v2.6.7`, **`headerTimeout` defaults to 5 minutes (`300,000 ms`)**—automatically raised to **10 minutes (`600,000 ms`)** only for catalog model families prefixed with `gemini` or `deepseek`. `chunkTimeout` defaults to **15 minutes (`900,000 ms`)**, and whole-request `timeout` is unbounded by default.
   - If large contexts legitimately take longer on third-party gateways (such as NVIDIA NIM or custom relays), override them per provider in `opencode.json` (milliseconds, or `false` to disable):
     ```jsonc
     {
       "providers": {
         "nvidia": {
           "settings": {
             "headerTimeout": 600000,
             "chunkTimeout": 900000
           }
         }
       }
     }
     ```
   - If raising `headerTimeout` turns the error into `Provider request failed with HTTP 504`, the **provider's own gateway timed out** (not OpenCode)—reduce attached images, run `/compact`, or switch providers.
4. **Capture opaque 400 bodies locally**: When a provider returns a generic `param: messages` rejection, a tiny local plugin in `~/.config/opencode/plugins/` using the `http.response` hook can log the raw upstream error JSON on `status === 400` without sharing private session data.

### 8. Desktop `v2.6` Reports `No compatible browser engine is available` or Crashes on Older CPUs {#desktop-browser-engine-mismatch}

**Symptoms**:
- On Linux Desktop, the built-in browser fails with `No compatible browser engine is available for this build (needs revision X, manifest serves Y)` (seen on distro packages such as Arch / CachyOS built from tag `v2.6.7` ahead of the stable engine feed; tracked upstream in [#74651](https://github.com/anomalyco/opencode/issues/74651))
- On Intel macOS (`x64`) or older Linux machines, `v2.6+` Desktop crashes on launch (e.g., `SIGBUS`) or is rejected by the installer

**Cause & Solutions**:
1. **Browser engine feed mismatch**: `v2.6` Desktop downloads a matching sandboxed browser engine revision on demand. When a distro package is compiled from a fresh tag before the stable feed publishes that revision, the installer refuses to launch an incompatible engine.
   - **Immediate workaround**: If you don't need the built-in browser right now, disable the browser plugin in `opencode.json` to keep using chat and terminals cleanly:
     ```jsonc
     {
       "plugins": ["-opencode.browser"]
     }
     ```
   - **Permanent fix**: Use the official GitHub Releases build or wait for the matching engine feed revision to roll out.
2. **Verify `v2.6` OS & CPU minimums**: Native Rust + Rune Desktop requires **macOS 13.0+ (Intel Macs require `AVX`)**, **Windows 10 1803+**, and **Linux `glibc 2.31+` (`x64` CPUs require `SSE4.2` + `POPCNT`)**. On older hardware, use the native TUI (`opencode`) or access `opencode serve` from a standard browser.

---

### 9. `webfetch` Tool Not Found, or a Custom Agent Can't Fetch Web Pages (`v2.7.0`) {#webfetch-missing-code-mode}

**Symptoms**:
- After upgrading to `v2.7.0`, asking the AI to "open this URL with `webfetch`" gets a reply that no such tool exists and the page can't be reached
- A custom agent stops fetching pages; if the model still tries to call the sandbox, the call fails with `Code Mode is disabled for this agent`
- You have existing `{ "action": "webfetch", ... }` rules in config and aren't sure whether they still apply

**Cause**: `v2.7.0` removed the standalone `webfetch` tool (upstream [#75741](https://github.com/anomalyco/opencode/pull/75741)). Reading a web page now means calling the global `fetch()` inside a Code Mode `execute` script, with the same signature as the browser's Web `fetch`. Web fetching therefore needs **both** of these conditions:

| Condition | Permission that controls it | What you see when it's missing |
|-----------|-----------------------------|-------------------------------|
| Access to the Code Mode sandbox | `execute` | The `execute` tool is never sent to the model; a call that arrives anyway fails with `Code Mode is disabled for this agent` |
| Permission to make HTTP requests | `webfetch` (matched on the URL) | The `execute` description switches to "HTTP `fetch` is denied by permission policy"; an actual call fails with `Permission denied: webfetch` |

**Solutions**:
1. **Stop looking for a `webfetch` tool.** Just ask the AI to "read this URL with `fetch()`". Both `execute` and `webfetch` are allowed by default; no config needed.
2. **Existing `webfetch` permission rules carry over unchanged.** Your allow / ask / deny lists keep working and still match on the full URL; every redirect to a new URL is re-checked against deny rules, "Always allow" still saves only the current site, and the TUI prompt title still reads `WebFetch <url>`.
3. **Custom agents that start from `*: deny` and allow-list actions** must allow **both** `execute` and `webfetch`; missing either one blocks page fetching. The built-in `explore` subagent allows both by default since `v2.7.0`, so you can copy its shape:

    ```jsonc
    // ~/.config/opencode/opencode.json: read-only research agent that can search code and read web pages
    {
      "agent": {
        "researcher": {
          "mode": "subagent",
          "permissions": [
            { "action": "*", "resource": "*", "effect": "deny" },
            { "action": "read", "resource": "*", "effect": "allow" },
            { "action": "grep", "resource": "*", "effect": "allow" },
            { "action": "glob", "resource": "*", "effect": "allow" },
            { "action": "execute", "resource": "*", "effect": "allow" },  // no sandbox, no fetch()
            { "action": "webfetch", "resource": "*", "effect": "allow" }, // fetch() is rejected without it
            { "action": "websearch", "resource": "*", "effect": "allow" }
          ]
        }
      }
    }
    ```
4. **To block the web but keep the sandbox**, deny only `webfetch`, not `execute`. Denying `execute` turns off Code Mode entirely: MCP, `opencode.*`, and similar tools fall back to one-by-one direct calls (no parallel composition, more context used), while sandbox-only globals such as `fetch()` disappear completely.
5. **You get raw HTML back.** `fetch()` no longer converts to Markdown and has no 5 MB cap. For clean article text, have the script slice out `<main>`, or connect an MCP server such as Firecrawl or Context7. Default timeout is 30 seconds with at most 20 redirects.

See [5.23 Web Search](../5-advanced/23-web-search) Sections 3–7 for raw-HTML handling, Cloudflare challenges, timeouts, and redirects.

---

<AdInArticle />

### 10. A New Skill, Agent, or Command Silently Disappears — No Error Anywhere (Frontmatter Value Starts With a Quote) {#frontmatter-leading-quote-skipped}

**Symptoms**:
- `.opencode/skills/release/SKILL.md` exists, but typing `/skills` or `@release` in the TUI never finds it, and nothing errors
- `.opencode/agents/shipper.md` is missing from the <kbd>Tab</kbd> switcher and from the output of `opencode debug agents`
- `.opencode/commands/deploy.md` vanished from `/` autocomplete
- The files were usually copied from another agent (Claude Code and friends), and their `description` or `argument-hint` looks like `"Ship it" checklist for releases`

**Cause**: That line is invalid YAML — a quoted string followed by bare text. When OpenCode parses frontmatter it tries strict YAML first and, on failure, runs `sanitize()` to repair the loose forms other agents tolerate (unquoted colons, `[Tag] text`, `` `cmd` ``, `@scope text`; these are rewritten as block scalars). But a value that **starts with `"` or `'` is returned untouched** ([`packages/core/src/config/markdown.ts` line 56](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/markdown.ts#L56) in `v2.7.0`), so the retry fails the same way and **the whole file is skipped**. How visible that is depends on the file type:

| File | Loader (`v2.7.0`) | Log level (default `INFO`) | Log line |
|------|-------------------|----------------------------|----------|
| Skill `SKILL.md` | [`config/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/plugin/skill.ts#L203-L211) | **`DEBUG`** — invisible by default | `skill file skipped` … `reason=markdown` |
| Agent `.md` | [`config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/plugin/agent.ts#L150-L154) | `WARN` — visible in the log file | `agent file skipped` … `reason=markdown` |
| Command `.md` | [`config/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/plugin/command.ts#L141-L144) | `WARN` — visible in the log file | `command file skipped` … `reason=markdown` |

**Solutions**:
1. Make the whole value **one** valid YAML scalar. The quickest fix is to wrap it in single quotes; a block scalar works too:

    ```yaml
    # ❌ The whole file is silently skipped: a quoted string followed by bare text
    description: "Ship it" checklist for releases

    # ✅ Wrap the entire value in single quotes
    description: '"Ship it" checklist for releases'

    # ✅ Or use a block scalar
    description: |-
      "Ship it" checklist for releases
    ```

    The same applies to `argument-hint` in command files: `argument-hint: '"<task>" [--session] [--plan]'`.
2. Use this table to check what you have (each row was run through `SkillFile.parse()` from `v2.7.0`):

    | Frontmatter value | Result |
    |--------------------|--------|
    | `"Ship it" checklist for releases` (starts with a double quote, then text) | ❌ Whole file skipped |
    | `'Ship it' checklist for releases` (starts with a single quote, then text) | ❌ Whole file skipped |
    | `"Deploy": go` (quote followed by a colon) | ❌ Whole file skipped |
    | `"Ship it"` (the entire value is quoted) | ✅ Loads |
    | `Run the "Ship it" checklist` (quotes in the middle) | ✅ Loads |
    | `"Ship it" # pre-release checklist` (only a YAML comment after the quote) | ✅ Loads; the value is `Ship it` |
    | `Deploy: the checklist` (unquoted colon) | ✅ Repaired as a block scalar |
    | `[Release] ship it`, `` `npm test` ``, `@scope text` | ✅ Repaired |

3. Confirm which file was skipped. The skill skip is logged at `DEBUG` only, so raise the log level to see it:

    ```bash
    # Run from the project directory; agent and command skips are WARN and already in the log file
    OPENCODE_LOG_LEVEL=DEBUG opencode --standalone --print-logs debug agents 2>&1 | grep "skipped"
    # level=DEBUG message="skill file skipped" filepath=…/.opencode/skills/release/SKILL.md reason=markdown
    # level=WARN  message="command file skipped" filepath=…/.opencode/commands/deploy.md reason=markdown
    ```

    Save the fix and you're done: on-disk skills, agents, and commands hot-reload automatically. Re-check with `/skills` or `opencode debug agents`.

**Upstream status**: [#77504](https://github.com/anomalyco/opencode/issues/77504) is reproduced by the maintainers on `v2.7.0` and `dev`; the fix PRs [#77507](https://github.com/anomalyco/opencode/pull/77507) / [#77505](https://github.com/anomalyco/opencode/pull/77505) were still open as of 2027-01-02. Until one lands, "wrap the whole value in single quotes" is the only reliable form.

---

### 11. `opencode run --session <id>` From a Script Rejects Every Permission Request in the Same Session Open in Desktop (`This non-interactive run cannot ask the user for permission`) {#run-session-shared-auto-reject}

**Symptoms**:
- A script wakes a long-lived session with `opencode run --session <id> "…"` while that session is also open in Desktop or the TUI. While the `run` process is alive, any message you send from Desktop that needs a permission prompt is immediately rejected with `This non-interactive run cannot ask the user for permission, so the request was rejected. Continue without this action.`, and the terminal running `run` prints `permission requested: shell (…); auto-rejecting`
- A permission prompt that was **already pending** when `run` started gets rejected too
- With `--auto` it's the reverse: the run **approves** permission requests pending from other clients, and the command executes
- `run` never exits: it waits for every background job in the session that started after it, including subagents launched by your Desktop turns

**Cause**: Non-interactive `run` decides ownership per **session** (including child sessions), not per turn. In `v2.7.0`'s [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/cli/src/run/noninteractive.ts#L89-L118), `ownsSession()` only checks which session (or parent session) a request belongs to (lines 91–100); the event loop hands every owned `permission.asked` event to `replyPermission()` (lines 159–161); and once the prompt is admitted, it replies to **every** pending permission request in that session (lines 254–265). `replyPermission()` has exactly two outcomes: `once` (approve) when `--auto` is set and the request isn't a mandatory confirmation, otherwise `reject`.

**Solutions**:
1. **Don't point `run --session` at a session that's open in an interactive client.** Give the script its own session: `opencode run` without `--session` creates one, and `--archived` keeps it out of your session list. Or close the session in Desktop before running the script.
2. If you must share the session, pre-authorize what it needs in config (`allow` rules under `permissions`, or a dedicated agent for the script) so the model never raises a permission request.
3. Don't work around it with `--auto`: in a shared session it clicks "Allow" on behalf of everyone else.
4. Add a timeout in the script so background jobs started by other clients can't hold it open: `timeout 600 opencode run --session <id> "…"`.

**Upstream status**: [#77563](https://github.com/anomalyco/opencode/issues/77563) is reproduced on `v2.6.7`, `v2.7.0`, and `dev` (with a simulated model); the fix PR [#77570](https://github.com/anomalyco/opencode/pull/77570) was still open as of 2027-01-02.

---

## Startup Issues

### Cannot Start / Command Not Found

**Symptoms**:
```text
zsh: command not found: opencode
```

**Diagnostic Steps**:

```bash
# 1. Check executable location and global npm package
which opencode
npm list -g @opencode/cli

# 2. Inspect PATH
echo $PATH | tr ':' '\n' | grep -E "(opencode|npm|bin)"
```

**Solutions**:

```bash
# Option 1: Install OpenCode v2 with the official script (installs to ~/.opencode/bin/opencode by default)
curl -fsSL https://opencode.ai/v2/install | bash

# Option 2: Install the v2 npm package @opencode/cli
npm install -g @opencode/cli

# If using custom install directories, ensure they are on PATH
echo 'export PATH="$HOME/.opencode/bin:$HOME/.npm-global/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

---

### Startup Crash / Blank Screen

**Symptoms**: Exits immediately on launch or renders a blank terminal screen.

**Diagnostic Steps**:

```bash
# 1. Print DEBUG logs directly to the terminal in standalone mode
OPENCODE_LOG_LEVEL=DEBUG opencode --print-logs --standalone 2>&1 | head -n 50

# 2. Clear cache and retry (does NOT affect opencode.db session history)
rm -rf ~/.cache/opencode
opencode

# 3. Temporarily isolate main config or TUI config to rule out syntax errors
mv ~/.config/opencode/opencode.json ~/.config/opencode/opencode.json.bak
mv ~/.config/opencode/cli.json ~/.config/opencode/cli.json.bak
opencode
```

**Common Causes**:
- Invalid JSON syntax in configuration files (use `opencode debug config` or log diagnostics to pinpoint)
- Incompatible terminal emulator or missing Truecolor support
- Corrupted plugin package cache

---

### Provider Initialization or Routing Failure (`provider.no-route` / `ProviderInitError`)

**Symptoms**:
```text
ProviderInitError: Failed to initialize provider
```
Or v2 error type `provider.no-route` (no model selected, model unavailable, unresolved environment variable, or provider initialization failure).

**Diagnostic Steps**:

```bash
# 1. Check configured integrations and credentials
opencode auth list

# 2. Inspect normalized provider configuration
opencode debug config

# 3. Clear cache and restart the shared background server
rm -rf ~/.cache/opencode
opencode service restart
```

**Solutions**:
1. Cross-check the [Provider Guide](/en/appendix/providers) and [Configuration Reference](/en/appendix/config-ref) to verify `providers.<id>` spelling and `{env:VAR}` variable names.
2. Re-authenticate with `opencode auth login` or `/connect` in the TUI.

---

## Authentication Issues

### Invalid API Key

**Symptoms**:
```text
AuthenticationError: Invalid API key
```

**Diagnostic Steps**:

```bash
# Inspect stored credentials
opencode auth list

# Check environment variables
env | grep -i API_KEY
```

**Solutions**:

```bash
# Reconfigure credentials
opencode auth login
# Or inside the TUI
/connect
```

---

### GitHub Copilot Authentication Failed

**Symptoms**:
Requests to GitHub Copilot return HTTP `401` / `403` (OpenCode internal error type `provider.auth` / `AuthenticationError`), reporting insufficient permissions or an invalid token.

**Cause**:
- Your GitHub Copilot OAuth token expired or became invalid;
- Starting in **`v2.4.0`**, OpenCode **no longer reads the generic `GITHUB_TOKEN`** (to avoid mistaking ordinary Git/Actions tokens for Copilot credentials) and instead reads the dedicated environment variable `COPILOT_GITHUB_TOKEN`.

**Solutions**:

```bash
# Option 1 (Recommended): Re-authenticate via OAuth (supports choosing GitHub Enterprise and entering your enterprise domain)
opencode auth login github-copilot

# Option 2: Use the dedicated environment variable
export COPILOT_GITHUB_TOKEN="ghu_..."
```

---

### Several Processes Share One OAuth Login and All Get Signed Out at Token Expiry (`refresh token has already been used`) {#oauth-refresh-lock}

**Symptoms**:
- Several OpenCode processes run side by side on one machine (one `opencode acp` per editor tab, a background `opencode serve --service`, a few TUIs), all sharing one ChatGPT / Claude / other OAuth login. Everything works until the access token expires — then **every process turns unauthorized at once**, the log shows `refresh token has already been used` (or the provider's equivalent), and each process needs its own `opencode auth login` again
- Closing an `acp` tab at the exact moment a refresh is in flight triggers the same mass sign-out

**Cause**: v2 keeps credentials in SQLite and refresh is designed as a single flight: `lock()` in [`packages/core/src/credential.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/credential.ts#L157-L185) de-duplicates within the process, then serializes other processes that share the database with a file lock named `credential-refresh:<id>`. Once the lock is held it re-reads the credential and skips if another process already refreshed (log line `credential refresh skipped`, `reason=already_refreshed`). For provider OAuth connections ([`integration.ts` line 839](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/integration.ts#L839)), an access token counts as due for refresh when less than **5 minutes** remain ([line 33 of the same file](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/credential.ts#L33), `expiring()`).

The lock has two edges that map exactly to the two ways this breaks:

| Edge | Source | Consequence |
|------|--------|-------------|
| The lock lives in the **state directory**, not next to the database | [`packages/util/src/effect-flock.ts` line 114](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/util/src/effect-flock.ts#L114) (`<XDG_STATE_HOME>/opencode/locks`) | Two processes that share one database but get different `XDG_STATE_HOME` values can't see each other's locks, both refresh with the same stale refresh token, and the provider treats it as replay and revokes the whole chain |
| The refresh runs in the **process-global scope** and dies with the process | [`credential.ts` lines 165–170](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/credential.ts#L165-L170) | The process doing the refresh (say, the `acp` tab you just closed) exits before the new token is written back; the provider has already rotated the old refresh token, so the next process can only present a dead one |

**Solutions**:
1. Make every process that shares the database **share the same state directory too**. Run both commands in each process's environment; the paths must match across all of them:

    ```bash
    opencode debug paths db      # database: must be identical for all these processes
    opencode debug paths state   # where the locks live: must be identical as well
    ```

    Pass the same `XDG_DATA_HOME` and `XDG_STATE_HOME` to systemd units, containers, and cron as you had when signing in — or simplest, set neither anywhere and rely on the defaults.
2. **Don't mix v1 and v2 binaries on one machine**: v2 imports the legacy `auth.json` exactly once, as a database migration ([`import_legacy_credentials.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/database/migration/20260805200742_import_legacy_credentials.ts#L39)), then writes only to SQLite while v1 keeps using `auth.json` outside this lock — both hold a copy of the same refresh token, and whichever refreshes first invalidates the other's copy.
3. Avoid closing many `acp` / `serve` processes at once inside the refresh window. If you're already signed out, run `opencode auth login` in each process and then restart the background service (`opencode service restart`).
4. When investigating, search the log for two lines: `credential refresh skipped` (`reason=already_refreshed` — the lock worked and another process refreshed first) and `credential refresh discarded` (`reason=changed_meanwhile` — a newer credential replaced this refresh's result).

**Upstream status**: [#77972](https://github.com/anomalyco/opencode/issues/77972) is still open. The "closing `acp` loses the token" reproduction used a mock server, and the partial fix PR [#77973](https://github.com/anomalyco/opencode/pull/77973) was still open as of 2027-01-02; the "different state directory" edge is confirmed from the source above.

---

### Token Quota Exceeded

**Symptoms**:
```text
QuotaExceededError / RateLimitError: quota exceeded
```

**Solutions**:
1. Wait for quota reset (Claude Agent and several providers display the local reset time in the error message)
2. Upgrade your account plan or check your credit balance
3. Switch to another provider or model

```bash
# Temporarily specify another model for a single run
opencode run -m zhipuai/glm-4.5 "Summarize current changes"
```

---

## Model Issues

### API Call Failed (`AI_APICallError` / `provider.transport`)

**Symptoms**:
```text
AI_APICallError: API call failed
```
Or the v2 network-unreachable message: `Can't reach <host>. Check the network connection.`

**Diagnostic Steps**:

```bash
# 1. Verify network connectivity
curl -I https://api.anthropic.com

# 2. Check background server status and proxy variables
opencode service status
env | grep -i proxy

# 3. Clear cache and restart the background server
rm -rf ~/.cache/opencode
opencode service restart
```

---

### Model Not Found (`ProviderModelNotFoundError` / `provider.no-route`)

**Symptoms**:
```text
ProviderModelNotFoundError: Model not found
```

**Cause**: Malformed model reference or the selected model is disabled/deprecated.

**Correct Format**: `<providerID>/<modelID>` (with variant: `<providerID>/<modelID>#<variant>`)

**Examples**:
- `anthropic/claude-sonnet-4-6`
- `openai/gpt-5.4`
- `deepseek/deepseek-chat`

**Solutions**:

```bash
# List all currently available model IDs
opencode models
```

---

### A custom gateway shows only the model you added by hand

Run `opencode --version`. Pick an ID the gateway returns that you never configured. Run `opencode models --standalone`, look for that ID under the gateway's provider prefix, and check the GET path and status in the gateway's access log.

These runs used fresh profiles on macOS arm64, a local mock gateway, `discovery.format` set to `openai`, and one manual alias. All three commands exited with status 0.

| Version | What reached the gateway | Models under that provider |
| --- | --- | --- |
| 2.5.1 | No list request | Alias only |
| 2.6.7 | List request returned 404 | Alias only |
| 2.6.7 | List request returned 200 with two IDs | Alias and both IDs |

If no request arrived, check whether your version supports [custom gateway discovery](https://github.com/anomalyco/opencode/pull/71655). For a 404, check the [list path](./providers). When `baseURL` ends in `/openai/v1`, the default request goes to `/openai/v1/models`. Setting `discovery.path` to `/models` sends it to `/models` at the host root.

---

### Empty Model Response

In `v2.6.5` and later, if the model finishes with `stop` and produces neither non-whitespace text nor a tool call, OpenCode automatically asks it to continue up to twice. Wait for those attempts to finish before resending your prompt.

If all three responses are empty, OpenCode reports `empty-response` with the message `Response remained empty after two continuations`. Try `/models` to switch models and send a short test prompt.

**Possible Causes**:
1. Context approaching capacity or max output tokens reached
2. Blocked by upstream content moderation (`provider.content-filter`)
3. Upstream overload or mid-stream disconnect

**Solutions**:

```text
# Compact context
/compact

# Start a new session
/new

# Switch models
/models
```

---

## API Retry Mechanism

When hitting transient failures such as `429 Too Many Requests`, `503 Service Unavailable`, `529 Overloaded`, or mid-stream disconnects, OpenCode v2 automatically retries using its `ModelRetry` backoff strategy—no manual intervention required.

### Retry Policy (`v2.5.1`)

| Scenario | Policy Parameters | Notes |
| --- | --- | --- |
| Regular transient errors (429 / 503 / 529 / internal errors) | Initial `2s` exponential backoff, per-attempt cap **`10s`**, up to **10 retries** (with random jitter) | Roughly 67–101 seconds total wait |
| Upstream returns `Retry-After` / `Retry-After-Ms` | Respects the response header first, capped at **`15 minutes`** per wait (`RETRY_AFTER_MAX`) | Prevents malformed headers from hanging requests indefinitely |
| Request timeout (`Timeout`) | Maximum **`3 retries`** (`MAX_TIMEOUT_RETRIES`) | Avoids repeatedly burning full timeouts on an unresponsive endpoint |
| Unreachable host (`ENOTFOUND` / `EAI_AGAIN` / `ENETUNREACH` / `EHOSTUNREACH` / `ENETDOWN`) | Dedicated retry budget: initial `2s`, per-attempt cap **`30s`**, up to **`1 hour`** total | Ideal for automatic recovery across VPN drops, router restarts, or Wi-Fi handoffs |

### Errors That Do Not Auto-Retry

| Error Type | Engine Behavior | Notes |
| --- | --- | --- |
| Context overflow (`context-overflow`) | ❌ No retry → triggers auto-compaction | Runs `/compact` and resends automatically (when `compaction.auto` is enabled) |
| Payload / media limit (`payload-too-large` / `media-limit`) | ❌ No retry → prunes old media first, then compacts if needed | `v2.4.6+` learns the limit, trims older inline media, and resends automatically |
| Authentication failure (401 / `provider.auth`) | ❌ No retry | Fix the API key or re-run `/connect` |
| Quota / balance / subscription limit (`QuotaExceededError`) | ❌ No retry | Includes Claude Agent subscription limits, free tiers, and workspace budgets; switch models or wait for reset |
| Content safety filter (`provider.content-filter`) | ❌ No retry | Adjust your prompt or switch models |

---

## Output Truncation

When a tool produces excessive output, OpenCode automatically truncates it to protect the model's context window.

### Truncation Rules (`v2.5.1`)

| Limit | Default | Configurable Key (`opencode.json`) | Notes |
| --- | --- | --- | --- |
| Max lines | `2,000` lines | `tool_output.max_lines` | Truncates by line count when exceeded |
| Max bytes | `50 KiB` (`51,200` bytes) | `tool_output.max_bytes` | Truncates on UTF-8 character boundaries so CJK characters and emoji are never split |
| Full output retention | `7 days` | - | Saved under `tool-output/tool_xxx` and purged hourly once expired |

### Truncation Notice Format

```text
[showing lines 1-2000 of 5420; full output saved to /home/user/.local/share/opencode/tool-output/tool_xxx]
```

> Truncation never alters the underlying command result. Ask the AI to search the saved full output file with `grep`, or inspect slices with `read` using `offset` and `limit`.

---

## Permission Denied

### Symptoms

When an operation is blocked, the session error or tool output reports:
```text
The user declined this tool call
```
Or a rule-enforcement error:
```text
Permission denied: <action>
```

The reverse symptom is just as common: `opencode.json` says `{ "action": "shell", "resource": "git push *", "effect": "ask" }`, yet a command **runs without any prompt**—almost always because "Always allow" was clicked earlier and the approval was persisted to SQLite.

### Default Permission Rules (`v2.5.1`)

| Operation | Build Default | Plan Default | Notes |
| --- | --- | --- | --- |
| Read regular files | ✅ Allow | ✅ Allow | Read directly |
| Read `*.env` / `*.env.*` files | ⚠️ Prompt (`ask`) | ⚠️ Prompt (`ask`) | Protects secrets and sensitive configuration |
| Read `*.env.example` | ✅ Allow | ✅ Allow | Example files are permitted |
| Edit regular project files | ✅ Allow | ❌ Deny (`deny`) | Plan mode only allows writing under `~/.opencode/plan/*` |
| Run `shell` commands (formerly `bash`) | ✅ Allow | ✅ Allow | Restrict destructive commands in config as needed |
| Access directories outside the project (`external_directory`) | ✅ Allow | ✅ Allow | Set to `ask` or `deny` in `permissions` for strict isolation |
| Publish interactive artifacts (`artifact_publish`) | ⚠️ Explicit allow required | ⚠️ Explicit allow required | Listed in `explicitActions`; wildcard `*` does not auto-approve it |

### Solutions

- **Interactive one-time / persistent approval**: At a permission prompt, choose **Allow once**, **Always allow** (persisted; note that since `v2.4.2`, `webfetch` grants are scoped to the current site only), or **Reject** (press `Esc`).
- **List and revoke saved "Always allow" approvals** (no management UI as of `v2.7.0`; use `opencode api`): a saved approval is a project-scoped, cross-session, restart-surviving `allow` rule that settles (overrides) your explicit `ask`, and compound commands save one prefix per segment (`sudo dumpsys x | grep y | head` → `sudo *`, `grep *`, `head *`). Since `v2.6.0` the Desktop / Web primary button is **Always allow** (upstream [#72109](https://github.com/anomalyco/opencode/issues/72109)); open the ▾ menu and pick **Allow once** for anything risky:

```bash
opencode api permission.saved.list --param 'location[directory]=/abs/path/to/project'   # Audit: list that project's saved approvals (ids look like psv_xxx); without the path the server's default directory is used and the list may be empty
opencode api delete /api/permission/saved/psv_xxxxxxxx           # Revoke one
opencode api patch /api/permission/saved/psv_xxxxxxxx \
  --data '{"resource":"git push origin main *"}'                 # Or only narrow it
```

  For the full lab run and how to disable saving with `policies`, see [5.5 Permissions › Audit and Revoke](/en/5-advanced/05-permissions#audit-and-revoke-opencode-api-permission-saved).
- **Custom rules in config** (`opencode.json` uses v2 ordered rule arrays where later matches override earlier ones; legacy `permission` object syntax remains compatible):

```jsonc
{
  "permissions": [
    { "action": "read", "resource": "*.env", "effect": "ask" },
    { "action": "external_directory", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "rm -rf *", "effect": "deny" }
  ]
}
```

---

## Network Issues

### Connection Timeout

**Symptoms**:
```text
ETIMEDOUT / ECONNREFUSED / ECONNRESET
```

**Diagnostic Steps**:

```bash
# 1. Test HTTPS connectivity
curl -v https://api.anthropic.com

# 2. Test through a local proxy
curl -x http://127.0.0.1:7890 https://api.anthropic.com
```

**Solutions**:

```bash
# Configure proxy variables (exclude loopback if you also run local Ollama)
export HTTP_PROXY=http://127.0.0.1:7890
export HTTPS_PROXY=http://127.0.0.1:7890
export NO_PROXY=127.0.0.1,localhost

# Or switch to a directly reachable provider in the TUI
/connect
```

> If you run the shared background server and change proxy environment variables, run `opencode service restart` or `opencode service set env HTTPS_PROXY http://127.0.0.1:7890` so the background server picks up the new proxy settings.

---

### SSL/TLS Errors

**Symptoms**:
```text
UNABLE_TO_VERIFY_LEAF_SIGNATURE
CERT_HAS_EXPIRED
```

**Solutions**:

```bash
# Trust a corporate self-signed root CA (recommended)
export NODE_EXTRA_CA_CERTS=/path/to/cert.pem

# Temporarily bypass verification for debugging only (NEVER use in production)
export NODE_TLS_REJECT_UNAUTHORIZED=0
```

If an enterprise gateway requires **mutual TLS (mTLS) client certificates**, configure `cert`, `key`, and optional `passphrase` under `providers.<id>.settings.tls` in `opencode.json` (pairing with `{file:...}` to load PEM files).

---

## File Operation Issues

### File Write Failed

**Symptoms**: The AI claims it edited a file, but nothing changed on disk.

**Diagnostic Steps**:

```bash
# 1. Check filesystem permissions
ls -la path/to/file

# 2. Check whether you're in Plan mode and inspect effective permissions
opencode debug config
```

**Solutions**:
- Verify the active agent is `build` (Plan mode forbids writing outside `~/.opencode/plan/`);
- Confirm the target file is writable and not blocked by `permissions` or enterprise `policies`.

---

### Git Undo Not Working

**Symptoms**: `/undo` does not revert file changes.

**Diagnostic Steps**:

```bash
# Confirm the current directory is inside a Git repository
git status

# Check whether snapshots are disabled in config
opencode debug config
```

**Solutions**:
- Make sure you are inside a Git repository and `opencode.json` has not set `"snapshots"` (or legacy `"snapshot"`) to `false`;
- Make sure the turn actually produced file modifications.

---

## Interface Issues

### Garbled Display

**Symptoms**: The terminal shows empty boxes or misaligned glyphs.

**Solutions**:

```bash
export LANG=en_US.UTF-8
export LC_ALL=en_US.UTF-8
```

Use a modern terminal emulator (WezTerm, Ghostty, Alacritty, iTerm2, or Kitty) with a Nerd Font installed.

---

### Incorrect Colors

**Symptoms**: Colors look washed out or switching themes has no effect.

**Solutions**:

```bash
export COLORTERM=truecolor
export TERM=xterm-256color
```

Run `/themes` or `/settings` in the TUI to switch themes (choose `opencode-classic` if you prefer the v1 palette).

---

## Linux-Specific Issues

### Clipboard Not Working

**Symptoms**: Copy and paste fails.

**Solutions**:

```bash
# X11
sudo apt install xclip
# Or
sudo apt install xsel

# Wayland
sudo apt install wl-clipboard

# Headless environment
sudo apt install xvfb
Xvfb :99 -screen 0 1024x768x24 > /dev/null 2>&1 &
export DISPLAY=:99.0
```

---

### npm Permission Denied (`EACCES`)

**Symptoms**:
```text
EACCES: permission denied
```

**Solutions**:

```bash
mkdir -p ~/.npm-global
npm config set prefix '~/.npm-global'
echo 'export PATH="$HOME/.npm-global/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc

# Reinstall OpenCode v2
npm install -g @opencode/cli
```

---

## Quick Diagnostic Checklist

When something goes wrong, walk through this checklist in order:

- [ ] **Check version**: `opencode --version` (upgrading from v1 to v2 requires `1.19.6` first, then `--major`)
- [ ] **Check background server**: `opencode service status` (if abnormal, run `opencode service restart` or isolate with `opencode --standalone`)
- [ ] **Check effective config**: `opencode debug config` (verify JSON syntax and normalization results)
- [ ] **Check credentials & models**: `opencode auth list` and `opencode models`
- [ ] **Check plugins & MCP**: `opencode plugin list`, `opencode plugin check`, `opencode mcp list`
- [ ] **Check whether an agent or skill was silently skipped**: compare `opencode debug agents` with the files on disk; if a skill vanished without an error, run `OPENCODE_LOG_LEVEL=DEBUG opencode --standalone --print-logs debug agents 2>&1 | grep skipped` (see Section 10)
- [ ] **Check network & proxy**: test upstream endpoints with `curl -I` (and check `NO_PROXY` for local Ollama)
- [ ] **Check logs**: locate `opencode.log` via `opencode debug paths log`, or reproduce with `OPENCODE_LOG_LEVEL=DEBUG opencode --print-logs --standalone`

```bash
# v2 quick diagnostic suite
opencode --version
opencode service status
opencode debug config
opencode auth list
opencode plugin check
opencode mcp list
```

---

## Error Code Reference

### Provider HTTP Errors

| Status Code | Meaning | Likely Cause | Auto-Retry |
| --- | --- | --- | --- |
| 400 | Bad Request | Invalid parameters, missing required fields, or content filter block | ❌ |
| 401 | Unauthorized | Invalid API key or expired OAuth token | ❌ |
| 403 | Forbidden | No access to the requested model or suspended subscription | ❌ |
| 404 | Not Found | Wrong model ID, bad endpoint path, or deprecated model | ❌ |
| 413 | Payload Too Large | Inline attachments exceed limit (`payload-too-large`) or context overflow | ❌ (`v2.4.6+` auto-prunes older media or compacts and resends) |
| 429 | Too Many Requests / Quota | Rate limit (auto-retried) or account/subscription quota exhausted (`QuotaExceededError`, not retried) | Depends on subtype |
| 500 / 502 | Server Error | Upstream provider internal error or gateway failure | ✅ |
| 503 / 529 | Service Unavailable / Overloaded | Provider maintenance or capacity overload | ✅ |

### OpenCode Internal Error Types (`v2.5.1`)

| Error Type / Common Search Terms | Meaning | Resolution |
| --- | --- | --- |
| `provider.invalid-request` (incl. `context-overflow` / `payload-too-large` / `media-limit`) | Context overflow, oversized request payload, or too many media attachments | v2 automatically prunes old media or compacts; manually run `/compact` or `/new` |
| `provider.rate-limit` | Upstream rate limit hit | Wait for automatic backoff retry, or switch models |
| `provider.quota` / `provider.free-limit` / `provider.go-limit` / `provider.budget-limit` | Subscription, free-tier, or workspace budget exhausted | Wait for the displayed reset time, upgrade/top up, or switch models with `/models` |
| `provider.auth` | Authentication failure or expired token | Run `/connect`, `opencode auth login`, or `claude auth login` |
| `provider.no-route` (formerly `ProviderInitError` / `ProviderModelNotFoundError`) | No model selected, model unavailable, missing env var, or provider init failure | Run `opencode models`, `opencode debug config`, and `opencode auth list` |
| `provider.transport` (formerly `AI_APICallError`) | Network unreachable, DNS failure, or stream interruption | Check network/proxy; unreachable hosts auto-retry for up to 1 hour |
| `provider.content-filter` | Blocked by upstream content moderation | Rephrase your prompt or switch models |
| `permission.rejected` | User declined the tool call or a permission rule blocked it | Approve the prompt, or update `permissions` / `policies` in `opencode.json` |
| `compaction.unavailable`: `Nothing to compact yet` (logs show `background compaction failed` → `Failed to drain Session` / `Session.StepFailedError`) | On a small-window local model the `limit.input − buffer` threshold is so low that the system prompt + tool definitions already fill it, leaving no conversation to compact; auto-compaction keeps firing and can abort the turn or return an empty reply | Lower `compaction.buffer` (e.g. `"8%"` or `3000`) and `keep.tokens`; or move to a larger window and set `buffer` to the percentage `"15%"`; for unattended one-shot tasks set `compaction.auto: false`. See [5.20 Compaction › Common Pitfalls](/en/5-advanced/20-compaction#common-pitfalls). Upstream [#69634](https://github.com/anomalyco/opencode/issues/69634) was still open at `v2.7.0` |
| `tool.execution` | Tool execution failed | Inspect the specific tool error message, permissions, and file paths |

### Context Overflow Provider Error Messages

Each provider words context-overflow errors differently. OpenCode's `packages/ai/src/provider-error.ts` recognizes all of them uniformly and triggers compaction recovery:

| Provider | Common Error Message Patterns |
| --- | --- |
| Anthropic | `prompt is too long` |
| OpenAI | `exceeds the context window` / `model_context_window_exceeded` |
| Google Gemini | `input token count exceeds the maximum` |
| DeepSeek / OpenRouter | `maximum context length is X tokens` |
| Z.ai (Zhipu) | `Prompt too long` / `Prompt exceeds max length` / `Prompt 超长` |
| Groq | `reduce the length of the messages` |
| Amazon Bedrock | `input is too long for requested model` / `number of input tokens exceeds maximum length` |
| xAI (Grok) | `maximum prompt length is X` |
| GitHub Copilot | `exceeds the limit of X` |
| OpenCode Go | `too large for the model's configured input limit` |
| LiteLLM | `context window exceeded` |
| llama.cpp / LM Studio | `exceeds the available context size` / `greater than the context length` |
| Cerebras / Mistral | `400 (no body)` / `413 (no body)` |
| MiniMax / Moonshot (Kimi) | `context window exceeds limit` / `exceeded model token limit` |
| Generic fallback | `context length exceeded` / `token limit exceeded` |

If `compaction.auto` is disabled when you hit any of these errors, run `/compact` manually or start a new session with `/new`.

---

## Diagnostic Commands Summary

```bash
# Version and background server status
opencode --version
opencode service status

# Inspect all data, log, and database paths
opencode debug paths
opencode debug paths log

# Inspect normalized effective config for the current directory (redacted)
opencode debug config

# Reproduce with DEBUG logging in standalone mode
OPENCODE_LOG_LEVEL=DEBUG opencode --print-logs --standalone

# Inspect credentials, models, plugins, and MCP servers
opencode auth list
opencode models
opencode plugin list
opencode plugin check
opencode mcp list
```

---

## Getting Help

If none of the steps above resolve your issue:

1. **Collect redacted diagnostic info** (always strip any API keys, secret headers, and private code before sharing):
   ```bash
   opencode --version > debug.txt
   uname -a >> debug.txt
   opencode service status >> debug.txt
   opencode debug config >> debug.txt 2>&1
   tail -n 100 "$(opencode debug paths log)/opencode.log" >> debug.txt 2>/dev/null
   ```

2. **Open an Issue**: [github.com/anomalyco/opencode/issues](https://github.com/anomalyco/opencode/issues)

---

## Related Resources

- [OpenCode v1 to v2 Migration Guide](/en/appendix/migration) - Complete `1.19.6` transition and `opencode upgrade --major` playbook
- [OpenCode Configuration Reference](/en/appendix/config-ref) - Full `opencode.json` and `cli.json` reference
- [FAQ](/en/appendix/faq) - Quick answers to frequently asked questions
- [Local Ollama Connection Guide](/en/1-start/04g-ollama) - Local model setup and auto-discovery
- [Network Configuration](/en/1-start/03-network) - Proxy and network setup guide
- [Context Compaction](/en/5-advanced/20-compaction) - Background pre-compaction and buffer tuning
- [MCP Basics](/en/5-advanced/07a-mcp-basics) - MCP configuration, reconnection, and connection pooling
- [Plugin Basics](/en/5-advanced/12a-plugins-basics) - v2 plugin contract and troubleshooting
- [Model Providers](/en/appendix/providers) - Supported providers and models

::: tip Still Stuck?
[Join the community](/en/community) to connect with 2,000+ fellow developers for real-time Q&A.
:::

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`; v1 upgrade channel references `v1.19.6`)

| Troubleshooting Topic / Mechanism | File Path | Lines |
| --- | --- | --- |
| Thinking & tool-call grouping, default `low` verbosity & `/settings` options | [`packages/tui/src/routes/session/grouping/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/grouping/session.ts#L31-L97) / [`dialog-config.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-config.tsx#L91-L126) / [`app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1071-L1076) | 31-97 / 91-126 / 1071-1076 |
| `Failed to send prompt` and server `Unexpected server error` paths | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1537-L1552) / [`packages/server/src/handlers/session-error.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/handlers/session-error.ts#L26-L47) | 1537-1552 / 26-47 |
| Media count/byte limit learning, auto-pruning older media & compaction fallback | [`packages/core/src/session/media-limit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/media-limit.ts#L44-L165) / [`model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/model-request.ts#L53-L60) / [`step.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/step.ts#L243-L272) | 44-165 / 53-60, 359-424 / 243-272 |
| Encrypted PDF open-password detection and pre-send interception | [`packages/core/src/pdf.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/pdf.ts#L12-L48) / [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/model-request.ts#L201-L206) | 12-48 / 201-206 |
| v1 upgrade channel isolation & `opencode upgrade --major` | [`packages/opencode/src/cli/cmd/upgrade.ts` (`v1.19.6`)](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/cli/cmd/upgrade.ts#L22-L67) / [`installation/index.ts` (`v1.19.6`)](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/installation/index.ts#L46-L101) | 22-67 / 46-101, 306-310 |
| Ollama 11434 auto-discovery, capability filtering & no-`/connect` activation | [`packages/core/src/plugin/provider/ollama.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/ollama.ts#L44-L90) / [`local.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/local.ts#L26-L152) / [`provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/provider.ts#L507-L520) | 44-90 / 26-96, 140-152 / 507-520 |
| MCP disconnect backoff reconnect, 30-day tool cache & `pool` pooling | [`packages/core/src/mcp/resilience.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/resilience.ts#L24-L60) / [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L904-L981) | 24-60 / 904-981 |
| `plugin.use` strict source validation, silent stripping & `plugin check` | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/module.ts#L47-L202) / [`supervisor.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/supervisor.ts#L54-L86) / [`check.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/plugin/check.ts#L7-L14) | 47-110, 140, 196 / 54-86 / 7-14 |
| Claude Agent quota reset time, `QuotaExceededError` & multi-account rotation | [`claude-agent-error.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/language-model/claude-agent-error.ts#L18-L57) / [`convert-claude-stream.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/language-model/convert-claude-stream.ts#L25-L37) / [`accounts.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/claude/accounts.ts#L25-L67) | 18-57 / 25-37 / 25-67 |
| Diagnostic commands (`debug paths` / `debug config` / `service status` / `--print-logs`) | [`paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) / [`config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/config.ts#L10-L18) / [`status.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/service/status.ts#L8-L14) / [`commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L8-L20) | 8-23 / 10-18 / 8-14 / 8-20 |
| Unified log append, 50 MiB in-place truncation & `OPENCODE_LOG_LEVEL` | [`packages/util/src/observability/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability/logging.ts#L9-L14) | 9-14, 59-62, 164-173 |
| Empty response detection and continuation limit (`v2.6.5`) | [`packages/core/src/session/runner/step.ts`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/core/src/session/runner/step.ts#L431-L436) / [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/core/src/session/runner/llm.ts#L54-L58) / [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/core/src/session/runner/llm.ts#L517-L537) | 431-436 / 54-58 / 517-537 |
| Provider `headerTimeout` (5 min default, 10 min for `gemini`/`deepseek`) & `chunkTimeout` (15 min) | [`packages/core/src/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/provider.ts#L85-L120) / [`packages/ai/src/route/executor.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/ai/src/route/executor.ts#L275) | 85-120 / 275 |
| Local plugin `http.response` hook & Desktop browser engine revision check (`v2.6.7`) | [`packages/plugin/src/promise/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/plugin/src/promise/session.ts#L233) / [`packages/desktop/crates/browser-pane/src/installer.rs`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/desktop/crates/browser-pane/src/installer.rs#L159) | 233 / 159 |
| Standalone `webfetch` tool removal, Code Mode `fetch()` still gated by the `webfetch` permission, and `Code Mode is disabled for this agent` when `execute` is denied (`v2.7.0`) | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L82-L99) / [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool.ts#L637-L651) / [`tool.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool.ts#L823-L829) / [`plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/agent.ts#L77-L91) | 82-99 / 637-651 / 823-829 / 77-91 |
| Frontmatter `sanitize()` leaves values that start with a quote untouched, so skill / agent / command files get skipped; per-type log levels (`v2.7.0`) | [`packages/core/src/config/markdown.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/markdown.ts#L42-L67) / [`skill-file.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/plugin/skill-file.ts#L38-L42) / [`skill.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/plugin/skill.ts#L203-L211) / [`agent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/plugin/agent.ts#L150-L154) / [`command.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/plugin/command.ts#L141-L144) | 42-67 (line 56 is the key) / 38-42 / 203-211 / 150-154 / 141-144 |
| Non-interactive `run` owns permission requests per session (not per turn) and replies to every pending request on start (`v2.7.0`) | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/cli/src/run/noninteractive.ts#L61-L118) / [`noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/cli/src/run/noninteractive.ts#L254-L265) | 61-62, 89-118, 159-161 / 254-265 |
| Cross-process file lock for OAuth credential refresh (in the state directory), refresh margin, and the skipped / discarded log lines (`v2.7.0`) | [`packages/core/src/credential.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/credential.ts#L157-L199) / [`packages/util/src/effect-flock.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/util/src/effect-flock.ts#L114) | 33, 157-199 / 114 |
| API exponential backoff retry, 1-hour unreachable window & timeout cap | [`packages/core/src/model-retry.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model-retry.ts#L12-L89) | 12-89 |
| Context overflow, payload-too-large & media-limit error patterns | [`packages/ai/src/provider-error.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/provider-error.ts#L16-L109) / [`to-session-error.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/to-session-error.ts#L43-L128) | 16-109 / 43-128 |
| Tool output truncation (2,000 lines / 50 KiB / 7-day retention) | [`packages/core/src/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool-output.ts#L13-L16) | 13-16, 121-125 |
| Default permission rules (`*.env`, Plan dir, `explicitActions`) & Copilot token | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L55-L60) / [`plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L33-L36) / [`github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/github-copilot.ts#L296-L305) | 55-60 / 33-36 / 296-305 |

**Key Constants & Defaults**:
- `LOG_MAX_BYTES = 50 MiB` / `LOG_KEEP_BYTES = 25 MiB` (`logging.ts`): Shared log auto-truncation thresholds
- `IMAGE_BYTES_TRIGGER = 25 MiB` → `15 MiB`, `AUDIO_VIDEO_TRIGGER = 60 MiB / 4` → `30 MiB / 2` (`model-request.ts`): Default inline media pruning budgets
- `RETRY_AFTER_MAX = 15 min`, `UNREACHABLE_WINDOW = 1 hour`, `MAX_TIMEOUT_RETRIES = 3` (`model-retry.ts`): API retry boundaries
- `BACKOFF_MS = 1000` / `MAX_BACKOFF_MS = 10000`, `COLD_START_RETRIES = 6`, `SAVED_TTL_MS = 30 days` (`resilience.ts`): MCP reconnection and caching constants
- `MAX_LINES = 2000` / `MAX_BYTES = 50 KiB` / `RETENTION = 7 days` (`tool-output.ts`): Tool output truncation and retention limits

</details>
