---
title: "5.7a MCP Basics: Local & Remote Setup | OpenCode Tutorial"
subtitle: "Getting Started with External Services"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.7a"
duration: "18 minutes"
practice: "15 minutes"
level: "Advanced"
description: "Learn OpenCode v2.5.1 MCP setup: local and remote server schemas, variable substitution, auto-reconnect with 30-day tool caching, and ui:// resource filtering."
tags:
  - "MCP"
  - "Extensions"
  - "External Tools"
  - "OpenCode v2"
prerequisite:
  - "5.1 Configuration Complete Guide"
---

# 5.7a MCP Basics

> 💡 **TL;DR**: Connect external services via MCP (Model Context Protocol) so AI can call databases, search engines, monitoring platforms, and more. OpenCode v2.5.1 also builds in automatic disconnect recovery, 30-day tool caching, and `ui://` resource noise filtering.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/07a-mcp-basics-notes.mini.webp" alt="MCP Basics Study Notes" data-zoom-src="/images/5-advanced/07a-mcp-basics-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Understand the purpose, architecture, and capability negotiation boundaries of MCP
- Connect local and remote MCP servers using `opencode mcp add` or the standard v2 configuration schema
- Interpret all 5 connection states and troubleshoot timeouts, paths, and authentication errors
- Understand the automatic disconnect recovery and 30-day persistent tool-list cache introduced in v2.4.5
- Understand how v2.5.1 filters MCP Apps `ui://` resources to reduce context noise

---

## Your Current Challenges

- AI can read and write local files, but can't inspect Sentry errors, official documentation libraries, or production databases
- After configuring several MCP servers, every new session leaves you waiting ten-plus seconds before you can start working
- When an MCP process crashes mid-session or the network hiccups, its tools disappear until you restart OpenCode
- You've heard of MCP, but aren't sure how OpenCode v2's configuration fields differ from legacy v1 syntax

---

## What Is MCP

**MCP (Model Context Protocol)** is an open protocol that standardizes how AI clients communicate with external tool servers. Think of it as the "USB-C port" of the AI ecosystem: once a service exposes an MCP interface, OpenCode can plug straight into it.

**Core Roles**:

- **MCP Server**: A local subprocess or remote HTTP service that exposes tools, resources, or prompts
- **MCP Tool**: A concrete capability offered to the model (such as querying a database, searching docs, or filing an issue)
- **MCP Client**: OpenCode's built-in connection and dispatch engine

**How It Works**:

```text
User prompt → OpenCode → AI chooses an MCP tool → MCP server executes → Result returned to AI
```

### Context Usage Notes

- OpenCode v2 uses Code Mode by default to search and invoke MCP tools on demand. This saves a substantial number of tokens compared to stuffing every tool schema into the prompt up front, though you should still enable only the servers you actually need.
- If you explicitly disable Code Mode (`codemode: false`) on a server with a large tool catalog, every tool schema is injected directly into the context window, driving up token consumption noticeably.

---

## Configuration File Locations

OpenCode discovers `opencode.json` and `opencode.jsonc` across multiple locations, where **later-loaded files override earlier ones with the same key** (ordered from lowest to highest precedence):

| Load Order | Location | Purpose |
| --- | --- | --- |
| 1 (lowest) | `~/.config/opencode/opencode.json(c)` | Global configuration shared across all projects |
| 2 | `./opencode.json(c)` | Project root configuration |
| 3 (highest, recommended) | `./.opencode/opencode.json(c)` | Project `.opencode` directory configuration (recommended) |

> Enterprise managed configuration directories and `OPENCODE_CONFIG_CONTENT` overrides are also supported. See [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) for the complete merge order.

::: tip Why recommend `.opencode/opencode.json`?
Keeping it inside `.opencode/` keeps your repository root clean, groups it naturally with custom Agents, Commands, and Skills, and gives it higher precedence than a root-level `opencode.json`.
:::

---

## Quick Setup: `opencode mcp add`

Don't want to hand-edit JSON? Use the CLI to write server entries directly under `mcp.servers.<name>`.

**Add a local MCP server** (place the command and arguments after `--`):

```bash
# Write to the current project config (finds or creates opencode.json automatically)
opencode mcp add filesystem -- npx -y @modelcontextprotocol/server-filesystem /path/to/allowed/dir

# Pass environment variables and write to the global config ~/.config/opencode/opencode.json
opencode mcp add postgres --env POSTGRES_CONNECTION_STRING="{env:DATABASE_URL}" --global -- npx -y @modelcontextprotocol/server-postgres
```

**Add a remote MCP server** (specify the endpoint with `--url`):

```bash
# Unauthenticated or OAuth-protected remote server
opencode mcp add context7 --url https://mcp.context7.com/mcp

# Remote server with a custom request header
opencode mcp add my-remote --url https://mcp.example.com/mcp --header Authorization="Bearer {env:MY_API_KEY}"
```

**Command Argument Rules**:

- `--url` and `-- <command...>` are mutually exclusive; pass one or the other, never both.
- `--env KEY=VALUE` applies only to local servers; `--header NAME=VALUE` applies only to remote servers.
- Without `--global`, OpenCode writes to the first existing file in the order `opencode.json` → `opencode.jsonc` → `.opencode/opencode.json` → `.opencode/opencode.jsonc`, and creates `./opencode.json` if none exists.

**You should see**:

```text
MCP server "filesystem" added to /path/to/project/opencode.json
```

---

## v2.5.1 Configuration Structure Overview

In OpenCode `v2.5.1`'s standard schema, all MCP servers live under top-level `mcp.servers`. You can also declare a sibling `mcp.timeout` block as the default timeout policy for every server (each server can still override it individually):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    // Optional: default staged timeouts (in milliseconds) for all MCP servers
    "timeout": {
      "startup": 30000,      // Connection & handshake timeout; defaults to 30000 (30s)
      "catalog": 30000,      // Fetching tools/list, prompts/list, etc.; defaults to 30000
      "execution": 43200000  // Single tool/prompt execution timeout; defaults to 12 hours
    },
    "servers": {
      "my-local-mcp": { /* Local server config */ },
      "my-remote-mcp": { /* Remote server config */ }
    }
  }
}
```

::: info Is legacy v1 syntax still supported?
OpenCode v2's config normalization layer remains compatible with flat v1 syntax (defining servers directly under `mcp.<name>` with `enabled: false`, a numeric `timeout`, or camelCase `clientId`). However, once you use the v2 `mcp.servers.<name>` layout, stick consistently to the standard v2 field names documented here (such as `disabled` and `client_id`) so legacy names aren't silently ignored.
:::

---

## Local MCP Servers

Local MCP servers run as child processes on your machine (or inside the active workspace environment) and communicate over standard input/output (stdio).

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
          "API_TOKEN": "{env:MY_SECRET_TOKEN}" // Supports environment variable substitution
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
| `command` | `string[]` | ✓ | - | Command and arguments array, e.g., `["npx", "-y", "xxx"]` |
| `cwd` | `string` | | Current workspace directory | Working directory for the child process; supports `~`, and resolves relative paths against the current workspace directory |
| `environment` | `Record<string, string>` | | `{}` | Extra environment variables merged into the inherited process environment at startup |
| `disabled` | `boolean` | | `false` | Set to `true` to disable this server (v2 enable/disable switch) |
| `codemode` | `boolean` | | `true` | Expose this server's tools through Code Mode; set `false` to expose individual tools directly to the model |
| `timeout` | `TimeoutConfig` | | See overview above | Staged timeout object `{ startup?, catalog?, execution? }` in milliseconds |
| `protocol` | `"auto" \| "legacy" \| "2026-07-28"` | | `"auto"` | Protocol negotiation mode: `"auto"` probes `2026-07-28` first and falls back to `legacy` if unsupported |
| `pool` | `boolean` | | `false` | Share one subprocess across directories; off by default for local servers—see [5.7b Advanced MCP](/en/5-advanced/07b-mcp-advanced) |

> **Variable substitution tip**: Any string value in your config supports `{env:VAR_NAME}` (reads an environment variable) and `{file:./path/to/secret.txt}` (reads a file and trims leading/trailing whitespace), keeping secrets out of version control.

When `cwd` is omitted, a local MCP process runs in the current workspace directory. Relative paths are resolved against the workspace directory, while absolute paths and `~`-prefixed paths are expanded and used directly:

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

The MCP `2026-07-28` specification deprecated the `roots` client capability. In OpenCode `v2.5.1`:

- **Private (non-pooled) connections**: OpenCode still advertises the `roots` client capability for compatibility with legacy servers. When a server calls `roots/list`, OpenCode responds with the `file://` URI of the current directory.
- **Cross-directory shared connection pools**: Because a single pooled connection serves multiple directories, OpenCode does not advertise `roots`. If a legacy server requires `roots` and rejects the pooled handshake, OpenCode automatically downgrades it to a private connection for that directory.

What a server can provide is governed strictly by the `capabilities` it declares. Tools are fetched only if it advertises `tools`, resources are exposed only if it advertises `resources`, and push events work only if it advertises `io.modelcontextprotocol/events`. Don't equate "connected successfully" with support for every MCP feature.

### Usage

Once you save the config file, OpenCode watches for changes and reloads MCP servers automatically—no manual restart needed. Just ask AI to use the server in chat:

```text
Use the my-local-mcp tool to add 3 and 4
```

---

## Remote MCP Servers

Remote MCP servers connect over Streamable HTTP, making them ideal for managed SaaS integrations such as Sentry, Context7, and Linear.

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
| `url` | `string` | ✓ | - | Remote MCP server endpoint URL (must start with `http://` or `https://`) |
| `headers` | `Record<string, string>` | | - | Custom HTTP request headers; supports `{env:VAR}` and `{file:path}` |
| `oauth` | `OAuthConfig \| false` | | Auto-enabled | OAuth client settings (`client_id`, `client_secret`, `scope`, `callback_port`, `redirect_uri`, `auth_server_metadata_url`); set `false` to disable OAuth |
| `identity` | `string` | | - | References an enterprise identity name under top-level `identities` to send a Bearer token (requires the `identities` experimental flag) |
| `disabled` | `boolean` | | `false` | Set to `true` to disable this server |
| `codemode` | `boolean` | | `true` | Expose tools through Code Mode; set `false` to expose them directly |
| `timeout` | `TimeoutConfig` | | See overview above | Staged timeout `{ startup?, catalog?, execution? }` |
| `protocol` | `"auto" \| "legacy" \| "2026-07-28"` | | `"auto"` | Protocol negotiation strategy |
| `pool` | `boolean` | | `true` | Remote servers share connections across directories by default under `2026-07-28`; see [5.7b Advanced MCP](/en/5-advanced/07b-mcp-advanced) |

---

## Connection Status

In OpenCode `v2.5.1`, every MCP server reports one of **5** standard connection states:

| Status | Icon | Description |
| --- | --- | --- |
| `connected` | `✓` | Connected and ready for tool calls |
| `pending` | `○` | Establishing connection or completing handshake |
| `disabled` | `○` | Disabled via `disabled: true` in config or manually disconnected in the panel |
| `failed` | `✗` | Connection failed or dropped, with error details attached |
| `needs_auth` | `⚠` | OAuth login required or stored credentials have expired |

**Checking server status**:

```bash
# List all MCP servers and their status for the current directory
opencode mcp list
```

Inside the TUI, type `/mcps` to open the management dialog where you can inspect details, reconnect, or kick off OAuth login in one step. In the Desktop app, open **Extensions → MCPs** in Settings.

---

## Auto-Reconnect & 30-Day Tool Cache (v2.4.5+)

Anyone who used earlier versions knows two classic frustrations: wiring up five or six MCP servers made every new session stall while waiting for every handshake to finish, and a brief blip on a remote server wiped its tools out of AI's view immediately.

Starting in OpenCode `v2.4.5`, the core engine introduced **MCP Resilience and persistent tool-list caching**, eliminating both pain points.

### 1. Keep Tools Available Across Disconnects & Reconnect on Demand

```text
Connected & tools cached ─▶ Unexpected server disconnect ─▶ Tools stay visible to AI
                                                                    │
                                                                    ▼
Result returned ◀─ Auto-reconnect on demand (backoff 1s→10s) ◀─ Next AI tool call
```

- **Preserve available tools**: When a connected MCP server exits unexpectedly or loses network connectivity, OpenCode does not wipe its tool list right away—it retains the last fetched tool catalog and `instructions`. To AI, those capabilities stay intact instead of vanishing over a transient blip.
- **On-demand auto-reconnect**: The next time AI invokes a tool on that server, OpenCode checks the connection state and reconnects automatically. If the server is still unreachable, reconnect attempts throttle with exponential backoff (`1s → 2s → 4s → 8s`, capped at `10s`) so restarting services aren't hammered.
- **Asynchronous cold-start retries**: If a server fails to connect at startup (and the failure isn't a config error, `needs_auth`, or an explicit 404/410 from the server), OpenCode retries asynchronously on subsequent conversation steps using `2s → 8s → 32s → 128s → 512s → 2048s`, up to 6 attempts. If a local binary is missing altogether or a remote endpoint returns 404/410, retries stop immediately and stale cache entries are cleared.
- **Never blindly replay side-effecting calls**: If a legacy HTTP session expires (for example, a server restart invalidates the Session ID), OpenCode transparently rebuilds the connection and retries the request. However, if a response stream drops mid-flight after a tool call was sent—meaning the server may already have executed it—OpenCode will **not** silently re-run the call; instead, it reports the error so AI can verify state first.

### 2. 30-Day Persistent Tool Cache for Instant Startup

- **Persisted locally for 30 days**: Whenever a server connects or sends a tool-list change notification, OpenCode writes its tool definitions and `instructions` to the local SQLite KV store (key prefix `mcp/tools/`) with a **30-day** TTL. Expired entries are pruned automatically by background maintenance.
- **Isolated by config fingerprint**: Each cache key is a SHA-256 fingerprint combining the workspace ID, URL or launch command, `cwd`, headers or environment variables, and active OAuth credential ID. Changing a command, environment variable, or account automatically maps to a fresh key with zero cross-contamination—while tweaking non-catalog fields like timeouts, `pool`, or `protocol` keeps hitting the existing cache.
- **Instant startup, no waiting around**: When a new session opens, OpenCode preloads cached tool catalogs in parallel and establishes live connections asynchronously in the background. Servers with a valid cache **never block your first turn**; only uncached, brand-new servers receive up to a **2-second** startup grace window (`STARTUP_GRACE_MS = 2000ms`).

::: info Security Boundary
Remote MCP servers authenticated with an enterprise `identity` token never write their tool catalogs to the cross-restart cache, preventing one enterprise account's tools from leaking when switching accounts.
:::

---

## MCP Apps `ui://` Resource Filtering (v2.5.1)

Servers that implement the **MCP Apps extension** (`io.modelcontextprotocol/ui`) expose not only regular business data, but also interactive HTML views under `ui://...` URIs (MIME type `text/html;profile=mcp-app`) used by the Desktop client to render charts, forms, and visual cards.

Previously, whenever the model called `list_mcp_resources`, those `ui://` frontend pages were mixed into the results—burning context tokens and occasionally tricking the model into reading raw HTML markup.

Building on `v2.5.0`'s `_meta` stripping on resource reads, `v2.5.1` adds `ui://` list filtering to provide two layers of automatic noise reduction:

1. **Automatic `ui://` filtering on list**: When the model calls `list_mcp_resources`, OpenCode strips all resources and resource templates whose URIs start with `ui://`, returning only model-facing documents, records, and data resources.
2. **Host metadata stripping on read**: When the model calls `read_mcp_resource` on a data resource, OpenCode strips UI-host-only `_meta` fields (such as page CSP policies). Meanwhile, Desktop's MCP App views continue using a dedicated internal resource channel, completely unaffected.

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
Use gh_grep to search how JWT verification is implemented in Node.js
```

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Config changes aren't taking effect | Wrong nesting level, or overridden by a higher-precedence `.opencode/opencode.json` | Define servers under `mcp.servers.<name>` and verify the effective state with `opencode mcp list` |
| MCP connection times out | `timeout.startup` is too short or network latency is high | Increase `timeout.startup` / `timeout.catalog` (both default to `30000` ms) |
| Local MCP fails to start | Binary not found, `command` written as a string, or invalid `cwd` | Ensure `command` is a string array (e.g., `["npx", "-y", "..."]`) and verify `PATH` and `cwd` |
| Remote MCP shows `needs_auth` | Server requires OAuth login or the token has expired | Run `opencode mcp auth <name>` or open `/mcps` in the TUI to sign in |
| Remote MCP returns 404/410 | Typo in URL or the remote endpoint was retired | Double-check the full `https://...` URL; 404/410 stops retries and clears cache—saving the fixed config triggers a reload |
| Need to disable a server temporarily | Used a legacy field or placed the switch at the wrong level | Set `"disabled": true` inside that server's configuration object |

---

## Lesson Summary

You learned:

1. **MCP Protocol**: The open standard for connecting AI to external tools and services
2. **Adding Servers**: Quickly register servers with `opencode mcp add`, or write the standard v2 `mcp.servers.<name>` schema by hand
3. **Local vs. Remote Config**: Understand `type: "local"` and `type: "remote"` options, staged `timeout`, `{env:VAR}` variable substitution, and the `disabled` flag
4. **Connection States**: Read all 5 states (`connected`, `pending`, `disabled`, `failed`, `needs_auth`) via `/mcps` and `opencode mcp list`
5. **Resilience & Speed (v2.4.5+)**: Tools stay available across disconnects with on-demand auto-reconnect, and 30-day persistent tool caching makes new sessions start instantaneously
6. **Resource Noise Reduction (v2.5.1)**: Automatic filtering of MCP Apps `ui://` views and host-only metadata keeps context clean

---

## Next Steps

- [5.7b Advanced MCP](/en/5-advanced/07b-mcp-advanced) — OAuth authentication, cross-directory connection pooling, MCP push events with `/automation`, permission control, and recommended services

::: tip Need Help?
Stuck on MCP setup? [Join the community](/en/community) to connect with 2,000+ fellow learners and get real-time help.
:::

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| Top-level `Config.MCP` schema entry | [`packages/schema/src/config/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/mcp.ts#L1-L22) | 1-22 |
| Local / Remote / OAuth / Timeout / Protocol / Status schemas | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L7-L100) | 7-100 |
| MCP Apps extension identifier & MIME definition | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L181-L185) | 181-185 |
| Global `mcp.timeout` and `mcp.servers` config merging | [`packages/core/src/config/plugin/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/mcp.ts#L39-L56) | 39-56 |
| v2 MCP config normalization & v1 compatibility migration | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L273-L387) | 273-387 |
| `{env:VAR}` and `{file:path}` variable substitution | [`packages/core/src/config/variable.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/variable.ts#L27-L96) | 27-96 |
| `opencode mcp add` CLI handler | [`packages/cli/src/commands/handlers/mcp/add.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/add.ts#L10-L68) | 10-68 |
| Local MCP `cwd` resolution & subprocess environment inheritance | [`packages/core/src/mcp/stdio.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/stdio.ts#L43-L115) | 43-115 |
| Default staged timeout constants & `roots/list` capability negotiation | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/client.ts#L78-L80) / [`L445-L478`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/client.ts#L445-L478) | 78-80, 445-478 |
| Disconnect backoff retries & 30-day tool-list cache (`SAVED_TTL_MS` / `savedKey` / `prune`) | [`packages/core/src/mcp/resilience.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/resilience.ts#L24-L141) | 24-141 |
| Startup cache preload, 2s grace period, disconnect retention, failure backoff & on-demand reconnect | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L168) / [`L649-L822`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L649-L822) / [`L953-L981`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L953-L981) / [`L1236-L1266`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L1236-L1266) / [`L1400-L1463`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L1400-L1463) | 168, 649-822, 953-981, 1236-1266, 1400-1463 |
| Cross-directory connection pool (including expired cache `maintenance` cleanup) | [`packages/core/src/mcp/pool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/pool.ts#L50-L63) / [`L190-L192`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/pool.ts#L190-L192) | 50-63, 190-192 |
| `list_mcp_resources` filtering `ui://` resources/templates & `read_mcp_resource` stripping `_meta` | [`packages/core/src/tool/plugin/mcp-resource.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/mcp-resource.ts#L19-L105) | 19-105 |

**Key Constants**:
- `DEFAULT_STARTUP_TIMEOUT = 30_000` / `DEFAULT_CATALOG_TIMEOUT = 30_000` / `DEFAULT_EXECUTION_TIMEOUT = 12 * 60 * 60 * 1_000`: Default three-stage timeouts
- `STARTUP_GRACE_MS = 2_000`: Maximum initial wait grace window for uncached servers on first launch
- `SAVED_PREFIX = "mcp/tools/"`, `SAVED_TTL_MS = 30 * 24 * 60 * 60 * 1000`: Local persistent tool-list cache key prefix and 30-day TTL
- `BACKOFF_MS = 1_000`, `MAX_BACKOFF_MS = 10_000`, `COLD_START_RETRIES = 6`: On-demand reconnect and cold-start retry backoff parameters

**Key Functions**:
- `McpResilience.savedKey()` / `McpResilience.prune()`: Computes config-fingerprint cache keys and cleans up expired entries
- `Mcp.awaitStartup()` / `revive()` / `drop()`: First-turn startup grace period, disconnect snapshot retention, and on-demand self-healing reconnect

</details>
