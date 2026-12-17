---
title: "5.7a MCP Basics: Local & Remote Setup | OpenCode Tutorial"
subtitle: "Getting Started with External Services"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.7a"
duration: "20 minutes"
practice: "15 minutes"
level: "Advanced"
description: "Learn OpenCode v2.6.3 MCP setup: local and remote servers, enterprise identities, default-on MCP Server Skills, 404 recovery, 30-day cache, and MCP Apps views."
tags:
  - "MCP"
  - "Extensions"
  - "External Tools"
  - "OpenCode v2"
prerequisite:
  - "5.1 Configuration Complete Guide"
---

# 5.7a MCP Basics

> 💡 **TL;DR**: Connect external services via MCP (Model Context Protocol) so AI can call databases, search engines, monitoring platforms, and any other tool. OpenCode `v2.6.3` turns on MCP Server Skills and enterprise identity tokens by default, and builds in automatic reconnects after a disconnect, a 30-day tool cache, and resource-list noise reduction.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/07a-mcp-basics-notes.mini.webp" alt="MCP Basics Study Notes" data-zoom-src="/images/5-advanced/07a-mcp-basics-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Understand the role, architecture, and capability-negotiation boundaries of the MCP protocol
- Connect local and remote MCP servers using `opencode mcp add` or the standard v2 configuration schema
- Read all 5 connection states and troubleshoot timeouts, paths, and authentication issues
- Understand the disconnect self-healing and 30-day persistent tool-list cache introduced in `v2.4.5`, plus how `v2.6.3` handles remote server restarts (404)
- Attach a Bearer token to remote MCP servers using enterprise identities from `identities`, which are available by default
- Get to know MCP Server Skills (`<server>:<skill>`), on by default in `v2.6.3`, and the experimental MCP Apps

---

## Your Current Challenges

- AI can read and write local files, but can't look up Sentry errors, official documentation repositories, or business databases
- After wiring up a pile of MCP servers, every new session leaves you idling for a dozen seconds or so before you can start working
- An MCP process crashes halfway through or the network blips, and its tools suddenly vanish—your only option is to restart OpenCode
- You've heard of MCP, but aren't sure how OpenCode v2's configuration fields differ from the old version

---

## What Is MCP

**MCP (Model Context Protocol)** is an open protocol that standardizes how AI clients communicate with external tool services. Think of it as the "USB-C port" of the AI world: as long as a service is packaged according to the MCP protocol, OpenCode can plug straight in and start using it.

**Core Roles**:

- **MCP server**: A local subprocess or remote HTTP service that provides tools, resources, or prompts
- **MCP tool**: A specific capability the server exposes to the model (such as querying a database, searching docs, or filing an issue)
- **MCP client**: OpenCode's built-in connection and dispatch engine

**How It Works**:

```text
User asks → OpenCode → AI decides to call an MCP tool → MCP server executes → Result returned to AI
```

### Context Reminder

- By default, OpenCode v2 discovers and calls MCP tools on demand through Code Mode, which saves a lot of tokens compared with stuffing every tool definition into the context at once. Even so, you should still enable only the MCP servers you actually need.
- If you explicitly set `codemode: false` on a server with a huge number of tools, all of its tool schemas go straight into the context and token consumption climbs noticeably.

---

## Configuration File Locations

OpenCode discovers `opencode.json` or `opencode.jsonc` in several locations, and **later-loaded files override earlier ones with the same keys** (precedence from lowest to highest):

| Load Order | Location | Purpose |
| --- | --- | --- |
| 1 (lowest) | `~/.config/opencode/opencode.json(c)` | Global configuration shared by all projects |
| 2 | `./opencode.json(c)` | Project root configuration |
| 3 (highest, commonly used) | `./.opencode/opencode.json(c)` | Configuration in the project's `.opencode` directory (recommended) |

> Enterprise managed configuration directories and `OPENCODE_CONFIG_CONTENT` overrides are also supported. See [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) for the complete merge order.

::: tip Why is `.opencode/opencode.json` recommended?
Keeping it in the `.opencode/` directory is tidier, makes it easy to manage alongside custom Agents, Commands, and Skills, and it also takes precedence over the `opencode.json` in the project root.
:::

---

## Quick Add: `opencode mcp add`

Don't want to type JSON by hand? Use the CLI command to write the server straight into `mcp.servers.<name>` in your configuration file.

**Add a local MCP server** (put the command and arguments after `--`):

```bash
# Write to the current project config (finds or creates opencode.json automatically)
opencode mcp add filesystem -- npx -y @modelcontextprotocol/server-filesystem /path/to/allowed/dir

# Include environment variables and write to the global config ~/.config/opencode/opencode.json
opencode mcp add postgres --env POSTGRES_CONNECTION_STRING="{env:DATABASE_URL}" --global -- npx -y @modelcontextprotocol/server-postgres
```

**Add a remote MCP server** (specify the address with `--url`):

```bash
# Remote server with no auth or with OAuth
opencode mcp add context7 --url https://mcp.context7.com/mcp

# With a custom request header
opencode mcp add my-remote --url https://mcp.example.com/mcp --header Authorization="Bearer {env:MY_API_KEY}"
```

**Command Argument Rules**:

- `--url` and `-- <command...>` are mutually exclusive; pass one or the other, never both.
- `--env KEY=VALUE` is only for local servers; `--header NAME=VALUE` is only for remote servers.
- Without `--global`, the command prefers to write to an existing config file in the current directory, in the order `opencode.json` → `opencode.jsonc` → `.opencode/opencode.json` → `.opencode/opencode.jsonc`; if none exists, it creates `./opencode.json` by default.

**You should see**:

```text
MCP server "filesystem" added to /path/to/project/opencode.json
```

---

## v2.6.3 Configuration Structure Overview

In the standard OpenCode `v2.6.3` schema, all MCP servers live under the top-level `mcp.servers` key. You can also configure a sibling `mcp.timeout` block as the default timeout for every server (each server can override it individually):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    // Optional: default staged timeouts for all MCP servers (in milliseconds)
    "timeout": {
      "startup": 30000,      // Timeout for establishing the connection and handshake; defaults to 30000 (30 seconds)
      "catalog": 30000,      // Timeout for fetching catalogs such as tools/list and prompts/list; defaults to 30000
      "execution": 43200000  // Timeout for a single tool/prompt execution; defaults to 12 hours
    },
    "servers": {
      "my-local-mcp": { /* Local server config */ },
      "my-remote-mcp": { /* Remote server config */ }
    }
  }
}
```

::: info Is the legacy v1 syntax still supported?
OpenCode v2's configuration normalization layer still accepts the flat v1 style (`enabled: false`, a single numeric `timeout`, or camelCase `clientId` under a top-level `mcp.<name>`). But once you switch to the v2 `mcp.servers.<name>` structure, stick to the standard v2 fields on this page (such as `disabled` and `client_id`) so the legacy field names aren't ignored.
:::

---

## Local MCP Servers

A local MCP server runs as a child process on your machine (or in the corresponding workspace environment) and communicates over standard input/output (stdio).

### Configuration

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "my-local-mcp": {
        "type": "local",
        "command": ["npx", "-y", "@modelcontextprotocol/server-everything"],
        "disabled": false,
        "environment": {
          "MY_ENV_VAR": "value",
          "API_TOKEN": "{env:MY_SECRET_TOKEN}" // Supports substitution from environment variables
        }
      }
    }
  }
}
```

### Configuration Options

<AdInArticle />

| Option | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `type` | `"local"` | ✓ | - | Must be `"local"` |
| `command` | `string[]` | ✓ | - | Launch command and arguments as an array, e.g. `["npx", "-y", "xxx"]` |
| `cwd` | `string` |  | Current workspace directory | Working directory of the child process; supports `~`, and relative paths are resolved against the current workspace directory |
| `environment` | `Record<string, string>` |  | `{}` | Extra environment variable key-value pairs to inject; merged with the current runtime environment at startup |
| `disabled` | `boolean` |  | `false` | Set to `true` to disable this server (the v2 on/off switch) |
| `codemode` | `boolean` |  | `true` | Whether this server's tools are exposed through Code Mode; set `false` to expose the individual tools to the model directly |
| `timeout` | `TimeoutConfig` |  | See the overview above | Staged timeout object `{ startup?, catalog?, execution? }` (in milliseconds) |
| `protocol` | `"auto" \| "legacy" \| "2026-07-28"` |  | `"auto"` | Protocol negotiation mode: `"auto"` probes `2026-07-28` first and falls back to `legacy` on failure |
| `pool` | `boolean` |  | `false` | Whether to share the same subprocess across directories; off by default for local servers. See [5.7b Advanced MCP](/en/5-advanced/07b-mcp-advanced) |

> **Variable substitution tip**: Any string value in the configuration supports `{env:VAR_NAME}` (reads an environment variable) and `{file:./path/to/secret.txt}` (reads a file's contents and automatically trims leading and trailing whitespace), so you don't have to commit secrets to the repository in plain text.

When `cwd` is not set, the local MCP process simply uses the current workspace directory; when a relative path is set, OpenCode resolves it against the workspace directory; absolute paths and paths starting with `~` are expanded and used as-is:

```jsonc
{
  "mcp": {
    "servers": {
      "project-tools": {
        "type": "local",
        "command": ["npx", "-y", "my-project-mcp"],
        "cwd": "tools/mcp"
      }
    }
  }
}
```

### Roots and Capability Negotiation

The MCP `2026-07-28` protocol has deprecated the `roots` client capability. In OpenCode `v2.6.3`:

- **Non-shared (private) connections**: For compatibility with older servers, OpenCode still advertises the `roots` client capability; when a server calls `roots/list`, OpenCode returns the `file://` URI for the current directory.
- **Cross-directory shared connection pools**: Because one connection serves multiple directories, `roots` is no longer advertised; if an older server hard-depends on `roots` and rejects the pooled handshake, OpenCode automatically falls back to a private connection for that directory.

Which capabilities a server can offer is determined by the `capabilities` it declares itself. For example, the tool list is only fetched if it declares `tools`, resource reads are only available if it declares `resources`, and event push is only supported if it declares `io.modelcontextprotocol/events`. Don't equate "connected successfully" with the server supporting every MCP capability.

### Usage

Once the configuration is saved, OpenCode watches the config file for changes and reloads MCP automatically—no manual restart needed. Just ask AI to use it in the conversation:

```text
Use the my-local-mcp tool to add 3 and 4 for me
```

---

## Remote MCP Servers

Remote MCP servers connect over the Streamable HTTP protocol, which makes them a good fit for officially hosted SaaS services (such as Sentry, Context7, and Linear).

### Configuration

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "my-remote-mcp": {
        "type": "remote",
        "url": "https://mcp.example.com/mcp",
        "disabled": false,
        "headers": {
          "Authorization": "Bearer {env:MY_API_KEY}"
        },
        "oauth": false
      }
    }
  }
}
```

### Configuration Options

| Option | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `type` | `"remote"` | ✓ | - | Must be `"remote"` |
| `url` | `string` | ✓ | - | Remote MCP server endpoint URL (must include `http://` or `https://`) |
| `headers` | `Record<string, string>` |  | - | Custom HTTP request headers; supports `{env:VAR}` and `{file:path}` |
| `oauth` | `OAuthConfig \| false` |  | Auto-enabled | OAuth client configuration (`client_id`, `client_secret`, `scope`, `callback_port`, `redirect_uri`, `auth_server_metadata_url`); set `false` to disable OAuth |
| `identity` | `string` |  | - | Name of an enterprise identity under top-level `identities` to reference for sending a Bearer token (available by default since `v2.6.3`, no experimental flag required) |
| `disabled` | `boolean` |  | `false` | Set to `true` to disable this server |
| `codemode` | `boolean` |  | `true` | Whether to expose tools through Code Mode; set `false` to expose them directly |
| `timeout` | `TimeoutConfig` |  | See the overview above | Staged timeouts `{ startup?, catalog?, execution? }` |
| `protocol` | `"auto" \| "legacy" \| "2026-07-28"` |  | `"auto"` | Protocol negotiation strategy |
| `pool` | `boolean` |  | `true` | Remote servers share connections across directories by default under the `2026-07-28` protocol. See [5.7b Advanced MCP](/en/5-advanced/07b-mcp-advanced) |

### Sending a Bearer Token with an Enterprise Identity (`identity`)

Don't want to write a long-lived token into `headers`? Have the remote server reference an identity under the top-level `identities`, and OpenCode will send `Authorization: Bearer <token>` on every request using the token obtained through that identity:

```jsonc
{
  "identities": {
    "corp-sso": {
      "type": "command",                // Run a command to obtain the token; "oidc" also works for browser-based login
      "name": "Acme SSO",
      "command": ["corp-auth", "token"] // Prints the bare token, or JSON containing a "token" field
    }
  },
  "mcp": {
    "servers": {
      "my-remote-mcp": {
        "type": "remote",
        "url": "https://mcp.example.com/mcp",
        "identity": "corp-sso"          // No headers configured, and the server's own OAuth is not used
      }
    }
  }
}
```

In `v2.6.3`, `identity` is available by default—no more `OPENCODE_FLAGS=identities` or `experimental.identities: true` needed. Two accompanying rules:

- Servers configured with `identity` do not take part in cross-directory connection pools (the same identity name may map to different accounts in different directories), and they don't write their tool catalogs into the cross-restart cache either.
- When an identity definition changes (for example, a different `command`), OpenCode automatically re-registers that server's login entry, and a server waiting for login retries immediately.

For the complete way to write both OIDC and command identities, see [5.11a Enterprise Auth](/en/5-advanced/11a-enterprise-auth).

---

## Connection Status

In OpenCode `v2.6.3`, every MCP server has one of **5** standard connection states:

| State | Icon | Description |
| --- | --- | --- |
| `connected` | `✓` | Connected; tools can be called normally |
| `pending` | `○` | Establishing a connection or waiting for the handshake to complete |
| `disabled` | `○` | `disabled: true` in the configuration, or manually disconnected in the interactive panel |
| `failed` | `✗` | Connection failed or dropped, with error details attached |
| `needs_auth` | `⚠` | OAuth login must be completed, or the credentials have expired |

**How to check the status**:

```bash
# List all MCP servers and their status for the current directory in the terminal
opencode mcp list
```

In the TUI conversation, you can type `/mcps` to open the management dialog and view details, reconnect, or trigger OAuth login in one step. In the Desktop app, use the **Extensions → MCPs** sub-tab in Settings.

---

## Disconnect Self-Healing & 30-Day Tool List Cache (v2.4.5+)

If you used early versions, you've probably run into two annoying problems: first, after configuring five or six MCP servers, every new session stalls while you wait for every server to finish its handshake; second, when a remote service blips offline, its tools instantly vanish from the AI's view.

Starting with OpenCode `v2.4.5`, the core introduced an **MCP resilience and persistent caching mechanism** that addresses both pain points head-on.

### 1. Disconnects Don't Drop Tools; the Next Call Reconnects Automatically

```text
Connected and tools cached ─▶ Server disconnects unexpectedly ─▶ Tools stay in the AI's available list
                                                                                   │
                                                                                   ▼
Result returned successfully ◀─ Automatic on-demand reconnect (exponential backoff 1s→10s) ◀─ AI's next call to that tool
```

- **Keep the available tools**: When a connected MCP server exits unexpectedly or the network drops, OpenCode doesn't immediately wipe its tools; it keeps the last fetched tool catalog and `instructions`. From the AI's perspective, the tools remain visible, so a one-off blip doesn't make it think the capability is gone.
- **Automatic reconnect on demand**: The next time the AI actually calls a tool on that server, OpenCode first checks the connection state and reconnects automatically. If the server is still unreachable, reconnects are throttled with exponential backoff (`1s → 2s → 4s → 8s`, capped at `10s`) so a freshly restarted service isn't overwhelmed.
- **Asynchronous cold-start retries**: If a server never connected from startup (and it isn't a configuration error, a pending login, or a remote address that was explicitly rejected with 404/410 on its very first request), OpenCode retries asynchronously on subsequent conversation steps at `2s → 8s → 32s → 128s → 512s → 2048s`, up to 6 times.
- **A remote server restart no longer drops tools (`v2.6.3`)**: As long as a remote server has connected successfully at least once during the current run, a later `404` from its old address after a restart is treated as "the server restarted and forgot the old session"—OpenCode keeps reconnecting and preserves the tool catalog and cache. Only when a local command doesn't exist, or a remote address that never connected returns 404/410 on first startup, do retries stop immediately and the stale cache get cleared.
- **Transparent reconnect on session expiry**: In legacy HTTP sessions, after a server restart the server no longer recognizes the old `Mcp-Session-Id` and responds to the old session with `404` (or `400 Server not initialized`). When OpenCode recognizes such a response, it rebuilds the connection and replays the previous request on the new connection—you won't notice a thing.
- **No blind resends of side-effecting calls**: If a response stream drops mid-way after a tool call was sent and the server may already have executed the operation, OpenCode does not silently run it again; instead, it reports the error to the AI as-is so the AI checks the state first.

### 2. 30-Day Persistent Tool List Cache for Instant Session Startup

- **Automatically persisted for 30 days**: Every time a connection succeeds or a tool-list change notification arrives, OpenCode writes that server's tool definitions and `instructions` to the local SQLite KV store (key prefix `mcp/tools/`). The entries are valid for **30 days**, and expired records are cleaned up automatically by a background maintenance task.
- **Precise isolation by configuration fingerprint**: The cache key is a SHA-256 fingerprint computed from the current workspace ID, URL or launch command, `cwd`, headers or environment variables, and the current OAuth credential ID. Change the command, swap an environment variable, or switch accounts, and you automatically hit a new key, with no cross-contamination. But if you only change fields that don't affect the tool list, such as timeouts, `pool`, or protocol options, the cache still hits.
- **Instant startup, no waiting around**: When a new session starts, OpenCode instantly loads the cached tool lists into the session in parallel while establishing the real connections asynchronously in the background. Servers that already have a cache **never block the first turn at all**; only brand-new servers that have never been cached get up to **2 seconds** (`STARTUP_GRACE_MS = 2000ms`) of startup grace on the first turn.

::: info Security Boundary Reminder
Remote MCP servers authenticated with an enterprise `identity` token do not write their tool catalogs to the cross-restart cache, preventing the previous account's tool list from being shown by mistake after switching enterprise accounts.
:::

---

## MCP Server Skills: Skills Bundled with the Server (On by Default in v2.6.3)

Since `v2.6.0`, MCP Server Skills no longer require an experimental flag. As long as a connected server implements the MCP Skills extension (`io.modelcontextprotocol/skills`), OpenCode automatically registers the skills it lists as Skills in the `<server>:<skill>` form, which the model discovers and loads on demand just like local Skills.

::: info 🤔 What Are MCP Server Skills?
MCP Skills is a beta extension of MCP: the server exposes its skill files (including `SKILL.md`) as resources, and the client reads them on demand. In `v2.5.1` and earlier, you had to set `OPENCODE_FLAGS=mcp_skills` or `experimental.mcp_skills: true` to use it; in `v2.6.3` it is on by default, and both of those settings have been removed from the source code—setting them no longer has any effect.
:::

A few details worth knowing:

- **Naming rule**: A skill ID is `<server>:<name>`, for example `team:deploy`. When the same server has skills with the same name, the differing path segments (joined with `.`) are used to tell them apart, for example `docs:billing.refunds` and `docs:support.refunds`.
- **Read on demand**: Only the skill catalog is fetched at connection time; files are not read. Files are only fetched from the server when the model actually uses a skill or one of its files, and each file's size and digest are verified one by one.
- **Per-version authorization**: Each skill carries a `sha256:` version (computed from the server name, the skill URI, and the digests of all its files), so any file change produces a new version. `skill` permission rules can target a specific version precisely; for example, `{ "action": "skill", "resource": "*@sha256:*", "effect": "ask" }` prompts you the first time each new version is loaded.
- **Files are read with the `read` tool**: MCP skill file paths look like `skill://<id>/<file>` and are read with the `read` tool. If you tell the model to read such a path with `read_mcp_resource`, OpenCode tells it to use `read` instead.
- **Warmed up along with the cache**: The skill catalog is written to the 30-day local cache described above together with the tool catalog, so it is immediately visible when a new session starts.

For a systematic look at Skill directories, precedence, and how to write them, see [5.3a Skill Basics](/en/5-advanced/03a-skills-basics).

---

## MCP Apps: `ui://` Noise Reduction and the Experimental Interactive Views

If you use a server that supports the **MCP Apps extension** (`io.modelcontextprotocol/ui`), it provides HTML interactive views (MIME type `text/html;profile=mcp-app`) under `ui://...` addresses in addition to regular business data. These views are used specifically to render visual cards such as charts and forms in the Desktop client.

Previously, when the model called `list_mcp_resources` to see what resources a server had, these `ui://` front-end view pages were mixed into the results, wasting context tokens for nothing and easily misleading the model into reading a pile of HTML source code.

Building on `v2.5.0`'s stripping of `_meta` from read results, `v2.5.1` added `ui://` list filtering, forming two layers of automatic noise reduction (unchanged in `v2.6.3`):

1. **Automatic `ui://` filtering in lists**: When the model calls `list_mcp_resources`, OpenCode automatically removes all resources and resource templates that start with `ui://`, returning only the data resources that actually face the model, such as documents and records.
2. **UI host metadata stripped on read**: When the model calls `read_mcp_resource` to read a business resource, OpenCode automatically strips the `_meta` fields meant only for the UI host to parse (such as the page's CSP security policy). With `mcp_apps` enabled, the Desktop MCP App views read their own `ui://` resources through a dedicated internal channel and are unaffected by this filtering.

### Experimental: Rendering Interactive Views in the Desktop App (`mcp_apps`)

In `v2.6.3`, front-end support for MCP Apps is restored as an experimental feature controlled by the `mcp_apps` flag and **off by default in stable releases**. Pick one of three ways to turn it on:

```jsonc
// opencode.json
{
  "experimental": {
    "mcp_apps": true
  }
}
```

```bash
# Or use an environment variable
OPENCODE_FLAGS=mcp_apps opencode
```

In the Desktop app you can also turn it on under **Settings → Experimental**. Once enabled:

- **Sandboxed frame rendering**: An interactive view (an HTML page) that a server attaches to a tool is drawn in a sandboxed frame beneath that tool call, and it can call back into that server's tools with the current session's permissions.
- **App-only tools hidden from the model**: A server can declare in a tool's `_meta.ui.visibility` that the tool is only for its own App to call. Such tools don't appear in the model's tool list.
- **Still governed by permissions**: When a view reads a non-`ui://` resource or calls a tool, it goes through the same permission checks as calls initiated by the model. If you deny it, the outcome is returned to the view rather than aborting outright.

---

## Other v2.6.3 Improvements

- **Tool descriptions are no longer truncated**: When registering MCP tools, OpenCode uses the server's full `description` as-is. In `v2.5.1`, descriptions were truncated to 2048 characters when handing tools to the Claude Agent (direct connection via Claude Code login); that truncation was removed in `v2.6.0`.
- **`read_mcp_resource` keeps text and media together**: When a resource contains both text and images/PDFs, the model now receives the text and the media attachments together. Previously, the text was dropped as soon as a resource contained media.
- **Automatic retry on resource read failure**: When catalog fetches and resource reads hit transient failures, they are retried once after 250ms and once more after 1s.
- **Structured errors take precedence**: When a tool returns `isError` with `structuredContent`, and Code Mode is active or there is no text content, the structured content is handed to the model as the error message.

---

## Quick Start Examples

### Example 1: Local Test Server

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "everything": {
        "type": "local",
        "command": ["npx", "-y", "@modelcontextprotocol/server-everything"]
      }
    }
  }
}
```

Try it out:

```text
Use the everything MCP tool to calculate 3 + 4
```

### Example 2: Context7 Documentation Search

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "context7": {
        "type": "remote",
        "url": "https://mcp.context7.com/mcp"
      }
    }
  }
}
```

Try it out:

```text
Use context7 to look up React hooks best practices
```

### Example 3: Grep Code Search

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "gh_grep": {
        "type": "remote",
        "url": "https://mcp.grep.app"
      }
    }
  }
}
```

Try it out:

```text
Use gh_grep to search for how to implement JWT verification in Node.js
```

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Config changes don't take effect | Wrong nesting level, or overridden by a higher-precedence `.opencode/opencode.json` | Put everything under `mcp.servers.<name>` and check the effective result with `opencode mcp list` |
| MCP connection times out | `timeout.startup` is too short or the network is slow | Increase `timeout.startup` / `timeout.catalog` (both default to 30000ms) |
| Local MCP fails to start | The command doesn't exist, `command` is written as a string, or the `cwd` path is wrong | Make sure `command` is a string array (e.g. `["npx", "-y", "..."]`) and check `PATH` and `cwd` |
| Remote MCP shows `needs_auth` | The server requires an OAuth login, or the token has expired | Run `opencode mcp auth <name>` or type `/mcps` in the TUI to sign in |
| Remote MCP returns 404/410 on the very first connection | Misspelled URL, or the server endpoint has been taken offline | Double-check the full `https://...` URL. A server that has never connected and is rejected with 404/410 stops auto-retrying and has its cache cleared; fix the config and save to reload |
| Remote MCP starts returning 404 mid-use | The server restarted and forgot the old session | No action needed. As long as it connected before, OpenCode reconnects automatically and keeps the tool catalog |
| Can't see `<server>:<skill>` skills | The server doesn't implement the MCP Skills extension, or doesn't declare the `resources` capability | MCP Server Skills are on by default with no flag needed; confirm the server supports `io.modelcontextprotocol/skills` |
| Reading `skill://...` with `read_mcp_resource` is rejected | MCP skill files are not MCP resources | Read the same path with the `read` tool instead |
| Want to temporarily turn off an MCP server | Still using a legacy field, or placed the switch at the wrong level | Set `"disabled": true` inside that server's object |

---

## Lesson Summary

You learned:

1. **MCP protocol**: The standard protocol for connecting AI to external tools and services
2. **How to add servers**: Write them quickly with `opencode mcp add`, or hand-write the `mcp.servers.<name>` v2 standard schema
3. **Local and remote configuration**: Distinguish between the `type: "local"` and `type: "remote"` fields, staged `timeout`, `{env:VAR}` variables, and the `disabled` switch
4. **Connection states**: The 5 states `connected`, `pending`, `disabled`, `failed`, and `needs_auth`, and how to view them with `/mcps` and `opencode mcp list`
5. **Resilience and speed (v2.4.5+)**: Tools are kept across disconnects with automatic on-demand reconnects, and the 30-day persistent tool-list cache makes new sessions start instantly; since `v2.6.3`, a 404 from a restarted remote server also triggers a reconnect instead of dropping tools
6. **Enterprise identities (on by default in v2.6.3)**: Remote servers use `identity` to reference an entry in `identities` to send a Bearer token—no more experimental flag
7. **MCP Server Skills (on by default in v2.6.3)**: Skills listed by a server automatically become `<server>:<skill>`, read on demand and authorized per version
8. **Resource noise reduction (v2.5.1)**: MCP Apps `ui://` view resources and host metadata are filtered automatically to reduce context clutter

---

## Next Steps

- [5.7b Advanced MCP](/en/5-advanced/07b-mcp-advanced) — OAuth authentication, cross-directory connection pools, MCP push events with `/automation`, permission control, and commonly used services

::: tip Need Help?
Stuck on MCP setup? [Join the community](/en/community) to connect with 2,000+ fellow learners and get real-time help.
:::

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.6.3` (tag `v2.6.3`, released on 2026-12-17). Every line number can be verified with `git -C opencode show v2.6.3:<path>`.

| Feature | File Path | Lines |
| --- | --- | --- |
| Top-level `Config.MCP` schema entry | [`packages/schema/src/config/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/mcp.ts#L7-L22) | 7-22 |
| Local / Remote / OAuth / Timeout / Protocol / Status schemas | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/mcp.ts#L7-L100) | 7-100 |
| Remote server `identity` field (references `identities` to send a Bearer token) | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/mcp.ts#L62-L65) | 62-65 |
| MCP Apps extension identifier and MIME definition | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/mcp.ts#L181-L184) | 181-184 |
| OIDC / Command identity schemas | [`packages/schema/src/config/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/identity.ts#L13-L50) | 13-50 |
| Experimental flag registry (`mcp_apps` still present; `mcp_skills` / `identities` removed) | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/flag.ts#L10-L67) | 10-67 |
| `experimental.<key>` generated from the registry | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L20-L31) | 20-31 |
| Flag resolution (`OPENCODE_FLAGS`; off by default in release builds) | [`packages/core/src/flag/resolve.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/flag/resolve.ts#L13-L65) | 13-65 |
| Global `mcp.timeout` and `mcp.servers` config merging | [`packages/core/src/config/plugin/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/mcp.ts#L39-L56) | 39-56 |
| v2 MCP config normalization and v1 compatibility migration | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L273-L387) | 273-387 |
| `{env:VAR}` and `{file:path}` variable substitution | [`packages/core/src/config/variable.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/variable.ts#L27-L96) | 27-96 |
| `opencode mcp add` CLI implementation | [`packages/cli/src/commands/handlers/mcp/add.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/mcp/add.ts#L10-L68) | 10-68 |
| Local MCP `cwd` resolution and subprocess environment inheritance | [`packages/core/src/mcp/stdio.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/stdio.ts#L21-L115) | 21-115 |
| Default staged timeout constants | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/client.ts#L79-L83) | 79-83 |
| Client capability declaration (`roots`, the skills and `ui` extensions) and `roots/list` handling | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/client.ts#L446-L483) | 446-483 |
| Transient failure retries (once each at 250ms and 1s) and the `read` helper | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/client.ts#L422-L434) / [`L675-L680`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/client.ts#L682-L687) | 422-434, 682-687 |
| MCP Skills client (created when the server declares the `resources` capability) | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/client.ts#L763-L765) / [`L852-L883`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/client.ts#L859-L890) | 763-765, 859-890 |
| Session expiry detection (404, or 400 `Server not initialized`) | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/client.ts#L538-L575) | 538-575 |
| `missing()`: 404 / 410 treated as server not found | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/client.ts#L1150-L1156) | 1150-1156 |
| Rebuilding the connection after session expiry and retrying the request on the new connection | [`packages/core/src/mcp/connection.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/connection.ts#L213-L266) | 213-266 |
| `connected` marker: 404 after a successful connection is treated as a restart | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L130-L132) / [`L942-L988`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L942-L988) | 130-132, 942-988 |
| Session expiry event (snapshot retained) | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L995-L1004) | 995-1004 |
| `identity` references no longer check the experimental flag; servers using an identity stay out of the connection pool | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L904-L916) | 904-916 |
| `reregister` re-registers the login entry when an identity definition changes | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L1110-L1121) / [`L1288-L1296`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L1288-L1296) | 1110-1121, 1288-1296 |
| Skills unconditionally enabled (`skills: true`) and `MCP.skills()` | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L1048-L1057) / [`L1552-L1558`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L1552-L1558) | 1048-1057, 1552-1558 |
| Disconnect backoff retries and the 30-day tool-list cache (`SAVED_TTL_MS` / `savedKey` / `prune`) | [`packages/core/src/mcp/resilience.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/resilience.ts#L24-L141) | 24-141 |
| Startup cache preload (including the skill catalog), `revive`, saving, and disconnect snapshot retention | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L699-L826) | 699-826 |
| `awaitStartup`'s 2-second grace period and no resend of lost replies | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L1416-L1479) | 1416-1479 |
| Cross-directory connection pool (including the expired cache cleanup task `maintenance`) | [`packages/core/src/mcp/pool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/pool.ts#L50-L63) / [`L191-L197`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/pool.ts#L191-L197) | 50-63, 191-197 |
| MCP Server Skills registered as `<server>:<skill>` and the disambiguation rule for duplicate names | [`packages/core/src/plugin/mcp-skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/mcp-skill.ts#L15-L138) / [`L217-L238`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/mcp-skill.ts#L217-L238) | 15-138, 217-238 |
| Skill version authorization (`<id>@<version>`) and the source hint | [`packages/core/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/skill.ts#L330-L341) | 330-341 |
| Internal plugins loaded unconditionally (MCP Skills, identities, gateway discovery) | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L294-L300) | 294-300 |
| `list_mcp_resources` filters `ui://`; `read_mcp_resource` intercepts `skill://` paths and keeps both text and media | [`packages/core/src/tool/plugin/mcp-resource.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/mcp-resource.ts#L49-L111) | 49-111 |
| MCP tool registration (full `description`, App-only tools hidden) and `appView` | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/mcp.ts#L74-L100) / [`L283-L292`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/mcp.ts#L283-L292) | 74-100, 283-292 |
| MCP App views reading resources and calling back tools (`appResource` / `appCall`) | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/mcp.ts#L222-L270) | 222-270 |
| The 2048-character tool description truncation removed (now passes `tool.description` as-is) | [`packages/core/src/plugin/provider/claude-agent/tools/server.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/claude-agent/tools/server.ts#L16-L25) | 16-25 |

**Key Constants**:
- `DEFAULT_STARTUP_TIMEOUT = 30_000` / `DEFAULT_CATALOG_TIMEOUT = 30_000` / `DEFAULT_EXECUTION_TIMEOUT = 12 * 60 * 60 * 1_000`: Default three-stage timeouts
- `STARTUP_GRACE_MS = 2_000`: Maximum wait grace period for an uncached server on first startup
- `SAVED_PREFIX = "mcp/tools/"`, `SAVED_TTL_MS = 30 * 24 * 60 * 60 * 1000`: Key prefix for the local persistent cache of tool and skill catalogs, and the 30-day TTL
- `BACKOFF_MS = 1_000`, `MAX_BACKOFF_MS = 10_000`, `COLD_START_BACKOFF_MS = 2_000`, `COLD_START_RETRIES = 6`: Backoff parameters for on-demand reconnects after a disconnect and for cold-start retries

**Key Functions**:
- `McpResilience.savedKey()` / `McpResilience.prune()`: Compute the config-fingerprint cache key and clean up expired cache entries
- `Mcp.awaitStartup()` / `revive()` / `drop()`: First-turn startup grace, disconnect snapshot retention, and on-demand self-healing reconnect
- `recover()` / `recovering()` (`connection.ts`): Rebuild the connection after session expiry and retry the original request on the new connection
- `McpSkillPlugin` (`plugin/mcp-skill.ts`): Registers the skills listed by a server as `<server>:<skill>`
- `appView()` (`tool/mcp.ts`): Resolves a tool's MCP Apps view address and call visibility

</details>
