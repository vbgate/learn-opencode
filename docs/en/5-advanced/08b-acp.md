---
title: "5.8b ACP Protocol: Editor Integrations | OpenCode Tutorial"
subtitle: "Integrate OpenCode into Zed, JetBrains IDEs, Neovim, and more"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.8b"
duration: "15 minutes"
practice: "20 minutes"
level: "Advanced"
description: "Learn OpenCode v2.5.1 ACP integration for Zed, JetBrains IDEs, and Neovim: opencode acp architecture, --login, editor setup, and full protocol boundaries."
tags:
  - "ACP"
  - "Zed"
  - "JetBrains"
  - "Neovim"
prerequisite:
  - "5.8a VS Code Extension"
---

# 5.8b ACP Protocol

> **One-line summary**: Connect OpenCode `v2.5.1` directly to Zed, JetBrains IDEs, and Neovim over the open ACP protocol—streaming sessions, tool calls, permission approvals, and slash commands right inside your editor.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/08b-acp-notes.mini.webp" alt="ACP Protocol Study Notes" data-zoom-src="/images/5-advanced/08b-acp-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Understand how the ACP protocol and `opencode acp` operate in `v2.5.1`, including its actual CLI options
- Configure OpenCode properly in Zed, JetBrains IDEs, and Neovim (Avante.nvim / CodeCompanion.nvim)
- Distinguish every core capability ACP supports (permission approvals, interactive forms, model/effort/Agent switching, MCP, session replay, compaction, and more) from TUI-only boundaries

---

## What Is ACP?

**ACP** (Agent Client Protocol) is an open protocol that standardizes communication between code editors and AI coding agents, allowing any editor to implement a single client interface and connect to multiple AI Agents.

- Official website: [agentclientprotocol.com](https://agentclientprotocol.com)
- Supported editors list: [ACP Progress Report](https://zed.dev/blog/acp-progress-report#available-now)

### How It Works in `v2.5.1`

```text
Editor ←→ JSON-RPC (nd-JSON / stdio) ←→ opencode acp ←→ Private Local Server (Standalone)
```

1. The editor spawns `opencode acp` as a child process and exchanges JSON-RPC requests and streaming notifications over stdin/stdout formatted as **nd-JSON** (newline-delimited JSON).
2. On startup, `opencode acp` sets `OPENCODE_CLIENT=acp` and internally calls `Standalone.start()` to launch a private local server dedicated to that ACP process (`opencode serve --stdio --port 0`, listening on a random local port).
3. The private server binds its lifecycle to `opencode acp` through a stdin lease pipe: when the editor shuts the process down, the private server exits cleanly—reserving no fixed ports and never conflicting with other local OpenCode instances.

---

## Launch Command & Real CLI Options

Editors normally launch this command for you automatically, though you can also run it in a terminal to inspect its help output or trigger authentication:

```bash
opencode acp
```

### `v2.5.1` CLI Options Overview

| Option | Kind | Description |
| --- | --- | --- |
| `--login` | ACP-specific | Runs `opencode auth login` instead of starting the ACP server (invoked by ACP clients that support terminal authentication when unauthenticated) |
| `--print-logs` | Global | Prints logs to stderr (equivalent to setting `OPENCODE_PRINT_LOGS=1`), useful for inspecting output in an editor's diagnostics panel |
| `--log-level <level>` | Global | Sets log verbosity (such as `debug`, `info`, `warn`, or `error`) |

::: warning ⚠️ v1 → v2.5.1 Option Changes
If you have seen `opencode acp --cwd /path --port 4096 --hostname 0.0.0.0` in older guides, note that **all of those flags were removed** in `v2.5.1`, and neither `--server` nor `--standalone` is accepted:
- **Working directories are no longer passed via `--cwd`**: Editors pass `cwd` (and optional `additionalDirectories`) inside protocol requests (`session/new`, `session/load`, `session/resume`, `session/fork`, `session/list`), allowing a single ACP process to serve multiple directories at once.
- **Ports and hostnames need no manual setup**: `opencode acp` always launches a private Standalone server on a random port and speaks to the editor strictly over stdio.
- The transitional `opencode acp-next` command does not exist—always use `opencode acp`.
:::

---

## Zed Configuration

The OpenCode repository previously bundled a standalone Zed extension, which has since been removed. In `v2.5.1`, launch `opencode acp` directly through [Zed](https://zed.dev)'s native `agent_servers` configuration.

Add the following to `~/.config/zed/settings.json`:

```json
{
  "agent_servers": {
    "OpenCode": {
      "command": "opencode",
      "args": ["acp"]
    }
  }
}
```

> If `opencode` lives outside the default system `PATH` (for example, under nvm, fnm, or a custom directory), set `"command"` to the absolute path returned by `which opencode`. When troubleshooting, you can temporarily append `"--print-logs"` to `"args"`.

### Usage

<AdInArticle />

1. Open the Zed Command Palette
2. Run `agent: new thread`
3. Select **OpenCode** from the Agent dropdown menu

### Bind a Keyboard Shortcut (Optional)

Edit Zed's `keymap.json`:

```json
[
  {
    "bindings": {
      "cmd-alt-o": [
        "agent::NewExternalAgentThread",
        {
          "agent": {
            "custom": {
              "name": "OpenCode",
              "command": {
                "command": "opencode",
                "args": ["acp"]
              }
            }
          }
        }
      ]
    }
  }
]
```

---

## JetBrains IDE Configuration

Works with IntelliJ IDEA, WebStorm, PyCharm, GoLand, and other JetBrains IDEs that support ACP.

Following the [official JetBrains ACP documentation](https://www.jetbrains.com/help/ai-assistant/acp.html), create or edit `acp.json` in your configuration directory:

```json
{
  "agent_servers": {
    "OpenCode": {
      "command": "/absolute/path/bin/opencode",
      "args": ["acp"]
    }
  }
}
```

> **Note**: JetBrains GUI processes usually do not inherit your interactive shell's full `PATH`. Always provide the **absolute path** to `opencode` here.

### Finding the `opencode` Path

```bash
# macOS / Linux
which opencode

# Windows (PowerShell / CMD)
where opencode
```

### Usage

Restart your IDE or refresh the AI Assistant configuration, then select **OpenCode** in the AI Chat agent selector to start a session.

---

## Neovim Configuration

### Avante.nvim

Add OpenCode to your [Avante.nvim](https://github.com/yetone/avante.nvim) configuration:

```lua
{
  acp_providers = {
    ["opencode"] = {
      command = "opencode",
      args = { "acp" },
    },
  },
}
```

If you have already authenticated providers in the terminal via `opencode auth login`, credentials are stored in the local SQLite database and reused automatically by `opencode acp`. Add `env` only when you need to inject or override specific environment variables:

```lua
{
  acp_providers = {
    ["opencode"] = {
      command = "opencode",
      args = { "acp" },
      env = {
        OPENCODE_API_KEY = os.getenv("OPENCODE_API_KEY"),
      },
    },
  },
}
```

### CodeCompanion.nvim

Add OpenCode to your [CodeCompanion.nvim](https://github.com/olimorris/codecompanion.nvim) configuration (check the latest plugin docs for exact adapter options):

```lua
require("codecompanion").setup({
  strategies = {
    chat = {
      adapter = "opencode",
    },
  },
})
```

To configure environment variables or override the default model, see the [CodeCompanion adapter documentation](https://codecompanion.olimorris.dev/configuration/adapters#environment-variables-setting-an-api-key).

---

## `v2.5.1` ACP Capabilities & Boundaries

OpenCode `v2.5.1`'s ACP adapter lives under `packages/cli/src/acp/` and already covers the full core coding workflow:

### Supported Core Capabilities

| Capability | Actual `v2.5.1` Support |
| --- | --- |
| **Session Management** | `session/new`, `session/load` (with full replay of messages, thought blocks, tool calls, and diffs), `session/list`, `session/resume`, `session/fork`, `session/close`, and `session/delete`; closing an empty session that never received a prompt cleans it up automatically |
| **Multi-Directory Workspaces** | Session requests accept `additionalDirectories`, automatically granting `external_directory` permission rules for valid extra absolute paths (paths containing `*` or `?` are rejected) |
| **Multimodal & Streaming Output** | Supports text, `embeddedContext`, images (base64 or URI), and file links (`file://` / `zed://`); streams assistant text, reasoning (`agent_thought_chunk`), tool call status and completed diffs, plus per-turn token usage and total cost including subagents |
| **Mid-Run Steering & Cancellation** | Supports `session/cancel` to abort the active turn, plus the `_session/steering` extension to inject follow-up instructions mid-run |
| **Interactive Permission Approvals** | Intercepts tool permission requests and forwards them to the editor with `once` (allow once), `always` (always allow, shown when the rule permits persistence), and `reject` (deny); edit tools include diff previews |
| **Interactive Forms (Elicitation)** | When the client advertises `elicitation.form`, translates non-sensitive interactive prompts such as the `question` tool into in-editor forms (automatically blocking credential fields like passwords, tokens, and API keys); clients without form support cancel gracefully so the model continues with reasonable assumptions |
| **Dynamic Config Switching** | Switches three options live via `session/set_config_option`: `model` (`provider/model`), `effort` (reasoning variant / thinking depth, category `thought_level`), and `mode` (primary Agent, exposed as Session Mode and also compatible with `session/set_mode`) |
| **Slash Commands & Skills** | Syncs available commands via `available_commands_update`, covering server commands (Core built-in `/init`, `/review`, `/goal`, `/automation`, MCP Prompts, custom commands), ACP built-in `/compact`, and Skills whose IDs don't collide with commands (invokable as `/<skill-id>`) |
| **Context Compaction** | Supports manual `/compact` and automatic compaction event streaming; clients supporting `session.compaction` receive standard `compaction_update` / `compaction_summary_chunk`, while other clients receive fallback metadata via `_meta["opencode/compaction"]` on `session_info_update` |
| **Child Session Updates** | Clients advertising `_meta["opencode/child-session-updates"]` receive dedicated `opencode/session/child_update` streams; standard clients get same-turn subagent tool calls projected into the active session |
| **Client MCP Servers** | Dynamically registers client-supplied **stdio** (local) and **HTTP** (remote) MCP servers when creating, loading, or resuming a session |
| **Terminal Authentication** | `initialize` advertises the `opencode-login` auth method, pairing with `opencode acp --login` or `opencode auth login` when the user has not authenticated yet |

### Permissions & Project Configuration

When using OpenCode through ACP in an editor, your existing `opencode.json(c)` configuration still applies in full—including top-level plural keys such as `permissions`, `agents`, `commands`, `mcp`, and `policies` (see [5.5 Permission Control](/en/5-advanced/05-permissions) and [5.4 Slash Commands](/en/5-advanced/04-commands)).

### Unsupported Features & Limitations

Do not equate the TUI local command list with the commands available over ACP:

- **TUI local slash commands are unavailable**: `/undo`, `/redo`, `/themes`, `/settings`, `/export`, `/btw`, `/terminal`, and `/diff` belong to the TUI frontend and do not exist in ACP mode. To revert file edits, use your editor's built-in Undo or Git; to compact long conversations, use ACP's native `/compact` command.
- **Legacy `sse` transport is not supported for client MCP servers**: ACP advertises `mcpCapabilities: { http: true, sse: false }` and accepts only stdio and Streamable HTTP servers. Passing an `sse` server returns an invalid-parameter error (standard MCP servers can still be configured under `mcp.servers` in `opencode.json(c)`; see [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics)).
- **Legacy launch flags are not supported**: Do not pass `--cwd`, `--port`, `--hostname`, `--server`, or `--standalone` to `opencode acp` in your editor config.

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| Startup fails immediately with unknown option `--cwd` / `--port` | Using outdated v1 flag syntax | Remove `--cwd`, `--port`, and `--hostname`, leaving only `args: ["acp"]` |
| JetBrains or Zed cannot find `opencode` | GUI editors do not load your interactive terminal shell's `PATH` | Run `which opencode` (`where opencode` on Windows) and put the absolute path in your config |
| Editor reports unauthenticated or no available models | No model provider has been authenticated yet | Run `opencode auth login` (or `opencode acp --login`) in a terminal to complete sign-in |
| Passing an MCP server fails with `Only stdio and HTTP MCP servers are supported` | The editor passed an `sse`-type MCP server to ACP | Switch to `http` (Streamable HTTP) or `stdio`, or define the server in `opencode.json(c)` instead |
| Typing `/undo`, `/redo`, or `/themes` does nothing | Those are TUI-only local commands not exposed by ACP | Use your editor's Undo or Git to revert edits; use `/compact` for context compaction |
| Hard to tell where ACP is stuck | Logs are not printed to stderr by default | Temporarily add `"--print-logs"` to `args`, or set `OPENCODE_LOG_LEVEL=DEBUG` to inspect logs |

---

## Related Resources

- [5.8a VS Code Extension](/en/5-advanced/08a-ide-vscode) — VS Code and Cursor extension integration
- [CLI Command Reference](/en/appendix/cli) — Complete `opencode` subcommands and global flags
- [Slash Commands Cheatsheet](/en/appendix/commands) — Separating TUI local commands from Core server commands
- [5.4 Slash Commands](/en/5-advanced/04-commands) — Create custom slash commands that work across both TUI and ACP
- [ACP Official Website](https://agentclientprotocol.com) — Agent Client Protocol specification

---

## Lesson Summary

You learned:

1. How ACP works under the hood: the editor connects to `opencode acp` via stdio nd-JSON, backed by a private Standalone server with a lifecycle-bound lease pipe
2. That `opencode acp` in `v2.5.1` keeps only `--login` (alongside global `--print-logs` and `--log-level`), having removed legacy `--cwd`, `--port`, and `--hostname`
3. How to configure Zed, JetBrains IDEs (with an absolute binary path), and Neovim (Avante.nvim / CodeCompanion.nvim)
4. The complete ACP feature surface and boundaries—including session replay, permission approvals, interactive forms, model/effort/Agent switching, `/compact` compaction, child session updates, and stdio/HTTP MCP servers

---

## Next Lesson Preview

> In the next lesson, we'll explore **[5.9a Remote Mode Basics](/en/5-advanced/09a-remote-basics)** to run OpenCode on a remote server or as a persistent background service and connect across devices from the terminal, browser, or app.

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Feature | File Path | Lines |
| --- | --- | --- |
| `opencode acp` CLI spec (`--login` as the only ACP-specific option) and global `--print-logs` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L8-L13) / [`#L124-L132`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L124-L132) / [`packages/cli/src/framework/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/framework/runtime.ts#L84-L90) | 8-13, 124-132, 84-90 |
| `opencode acp` entry point, `--login` dispatch, private Standalone server startup, and stdio nd-JSON bridge | [`packages/cli/src/commands/handlers/acp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/acp.ts#L13-L59) / [`packages/cli/src/services/standalone.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/standalone.ts#L17-L63) | 13-59, 17-63 |
| ACP JSON-RPC method registration (session lifecycle, config options, prompt, cancel, and `_session/steering`) | [`packages/cli/src/acp/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/agent.ts#L26-L138) | 26-138 |
| `initialize` capability negotiation (`mcpCapabilities`, `promptCapabilities`, `sessionCapabilities`, `authMethods`) and session handlers | [`packages/cli/src/acp/service.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/service.ts#L130-L297) | 130-297 |
| Client extension capability parsing (`childSessionUpdates`, `formElicitation`, `compaction`) | [`packages/cli/src/acp/capabilities.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/capabilities.ts#L3-L15) | 3-15 |
| ACP config options (`model`, `effort`, `mode`) and `availableCommands` builder | [`packages/cli/src/acp/config-option.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/config-option.ts#L22-L105) | 22-105 |
| ACP built-in `/compact` command, server commands, and Skill catalog aggregation | [`packages/cli/src/acp/catalog.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/catalog.ts#L11-L24) / [`#L150-L187`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/catalog.ts#L150-L187) | 11-24, 150-187 |
| Prompt preprocessing (images, resource links, `zed://` URIs, slash commands, and `/skill` detection) | [`packages/cli/src/acp/prompt.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/prompt.ts#L24-L63) / [`packages/cli/src/acp/content.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/content.ts#L16-L70) | 24-63, 16-70 |
| Permission approval flow (`once`/`always`/`reject`) and edit-tool diff previews / completion backfill | [`packages/cli/src/acp/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/permission.ts#L39-L120) | 39-120 |
| Interactive form (Elicitation) schema conversion and sensitive credential field filtering | [`packages/cli/src/acp/elicitation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/elicitation.ts#L19-L122) | 19-122 |
| Context compaction stream mapping (standard `compaction_update` and `_meta["opencode/compaction"]` fallback) | [`packages/cli/src/acp/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/compaction.ts#L39-L136) | 39-136 |
| `session/load` history replay for messages, thought blocks, tool calls, diffs, and compaction records | [`packages/cli/src/acp/replay.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/replay.ts#L15-L129) | 15-129 |
| Session attachment, dynamic client stdio/HTTP MCP registration, tool mapping, additional directory authorization, and child session updates | [`packages/cli/src/acp/sessions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/sessions.ts#L164-L239) / [`packages/cli/src/acp/directories.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/directories.ts#L16-L77) / [`packages/cli/src/acp/child.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/child.ts#L3-L68) / [`packages/cli/src/acp/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/tool.ts#L16-L149) | 164-239, 16-77, 3-68, 16-149 |
| Turn execution, background task takeover, token/subagent cost reporting, and event translation state machine | [`packages/cli/src/acp/turn.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/turn.ts#L264-L478) / [`packages/cli/src/acp/translate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/translate.ts#L98-L448) | 264-478, 98-448 |

**Key functions & constants**:
- `Standalone.start()`: Launches the private local server (`opencode serve --stdio --port 0`) tied to a stdin lease pipe
- `ACPCatalog.builtinCommands`: ACP built-in command table (registers only `/compact` to trigger session compaction)
- `ACPPermission.ask()` / `withCompletedDiffs()`: Bridges permission approvals and tool change diffs to the editor
- `ACPElicitation.requestedSchema()`: Converts safe interactive forms such as `question` into ACP Elicitation schemas when the client supports forms
- `ACPCompaction.apply()` / `ACPReplay.history()`: Handles compaction progress notifications and history replay on `session/load`

</details>
