---
title: "5.7b Advanced MCP: Pools, OAuth & Events"
subtitle: "Connection Pooling, OAuth, Push Events & Permission Control"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.7b"
duration: "24 minutes"
practice: "20 minutes"
level: "Advanced"
description: "Master OpenCode v2 advanced MCP: cross-directory connection pools, OAuth, MCP push events with /automation, Code Mode, permissions, and top servers."
tags:
  - "MCP"
  - "Connection Pooling"
  - "OAuth"
  - "Permissions"
  - "Push Events"
  - "OpenCode v2"
prerequisite:
  - "5.7a MCP Basics"
  - "5.5 Permission Control"
---

# 5.7b Advanced MCP

> 💡 **TL;DR**: Configure cross-project connection pooling, OAuth authentication, MCP push events paired with `/automation`, tool permissions, and Code Mode orchestration in OpenCode v2.5.1 for fast, rock-solid multi-repo workflows.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/07b-mcp-advanced-notes.mini.webp" alt="Advanced MCP Study Notes" data-zoom-src="/images/5-advanced/07b-mcp-advanced-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Configure **cross-project / cross-directory MCP connection pooling** to prevent dozens or hundreds of duplicate connections across multiple repositories and Git worktrees
- Complete remote MCP OAuth authentication and manage credentials with `opencode mcp auth` or `/mcps`
- Discover MCP push events via `opencode.list_mcp_events` and build event-driven workflows in `/automation`
- Control MCP tool permissions and Code Mode exposure globally or per Agent
- Configure popular MCP services such as Sentry, Context7, and Postgres

---

## Cross-Project / Cross-Directory Connection Pooling (v2.2.6 / v2.5.0)

When you keep five or six repositories or Git worktrees open at once—each connecting to the same remote MCP servers (such as GitHub, Linear, or Sentry)—opening a separate connection per directory spawns dozens or even hundreds of long-lived connections. That slows startup, consumes memory, and quickly trips remote gateway rate limits.

OpenCode introduced the shared connection pool foundation in `v2.2.6` and enabled remote MCP pooling (`McpPool`) by default in **`v2.5.0`**.

```text
Without connection pooling:
  Project A ─▶ Dedicated conn 1 ─┐
  Project B ─▶ Dedicated conn 2 ─┼─▶ Same remote MCP server (redundant handshakes, rate limits)
  Project C ─▶ Dedicated conn 3 ─┘

With connection pooling (remote default since v2.5.0):
  Project A ─┐
  Project B ─┼─▶ Single shared McpPool connection ─▶ Remote MCP server
  Project C ─┘   (auto-closed when the last directory closes)
```

### Remote MCP vs. Local MCP Default Policies

| Dimension | Remote MCP (`type: "remote"`) | Local MCP (`type: "local"`) |
| --- | --- | --- |
| **`pool` default** | **`true`** (shared across directories by default since v2.5.0) | **`false`** (separate subprocess per directory by default) |
| **Protocol requirement** | Must negotiate MCP **`2026-07-28`** (probed automatically via default `protocol: "auto"`) | Also requires **`2026-07-28`**; `legacy` is never pooled |
| **Additional conditions** | No enterprise `identity` token (servers using `identity` are never pooled for account isolation) | Must run on the local host and **must specify a fixed `cwd`** |
| **Fallback behavior** | Automatically downgrades to a private connection on legacy servers or rejected shared handshakes (e.g., servers requiring `roots`) | Without a fixed `cwd`, each directory computes a different key, logs a warning, and falls back to per-directory processes |

### 1. Remote MCP: Shared by Default, Opt Out with `"pool": false`

In `v2.5.0+`, whenever remote MCP configurations across multiple directories produce an identical behavioral fingerprint (URL, header fingerprint, OAuth settings, active credential ID, timeouts, protocol, `codemode`, and so on—the server alias name itself can differ) and the server supports the `2026-07-28` protocol, OpenCode automatically reuses a single underlying connection. Once the last directory holding that connection closes, the connection is released automatically.

If a particular remote MCP needs an isolated per-project connection (for example, a server that stores per-connection session state), explicitly set `"pool": false`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "my-stateful-remote": {
        "type": "remote",
        "url": "https://mcp.example.com/mcp",
        "pool": false // Fall back to a dedicated connection per directory
      }
    }
  }
}
```

::: info Are legacy servers handled automatically?
Yes. If a remote server only supports `2025-11-25` or earlier, or rejects a rootless client during the pooled handshake, OpenCode marks that fingerprint as unpoolable and transparently falls back to a private connection for that directory—without re-probing in the same process. If you already know a server speaks only the legacy protocol, you can also set `"protocol": "legacy"` to skip probing altogether.
:::

### 2. Local MCP: Isolated by Default, How to Enable Pooling

Local MCP subprocesses frequently read or write files in their working directory, so OpenCode keeps `"pool": false` by default and launches a separate process per directory.

If you run a **stateless, cross-project** local MCP (such as a general-purpose lookup tool or shared knowledge search) and want multiple projects to reuse a single process, configure both fields:

1. Explicitly enable `"pool": true`
2. Set a **fixed `"cwd"`** (an absolute path or `~`)

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "shared-local-tools": {
        "type": "local",
        "command": ["npx", "-y", "my-stateless-mcp"],
        "cwd": "~",    // Fixed working directory so every project computes the same pool key
        "pool": true   // Enable cross-directory sharing on the local host
      }
    }
  }
}
```

::: warning Don't forget a fixed `cwd`
The local pool key incorporates the resolved `cwd`. If you set `"pool": true` without a fixed `cwd`, each project resolves to its own directory path, pool keys never match, OpenCode logs `mcp pool ignored: local server has no fixed cwd`, and each directory still launches its own process. In addition, local MCP servers running inside isolated sandbox workspaces are never shared across environments.
:::

---

## OAuth Authentication

Remote MCP servers support the OAuth 2.1 flow out of the box:

1. When a connection receives a `401` response, OpenCode marks the server `needs_auth` and waits for you to sign in
2. Client registration is chosen automatically in the following priority order:
   - `oauth.client_id` is configured: uses the static pre-registered client directly
   - `oauth.redirect_uri` is unset, the server supports CIMD (Client ID Metadata Document), and it allows public clients: uses OpenCode's public client metadata (`https://opencode.ai/oauth/opencode/client.json`) without dynamic registration
   - Otherwise: falls back to **Dynamic Client Registration (RFC 7591 DCR)**
3. After login, tokens are stored under an isolated `server name + URL` integration ID in the global local SQLite credential database (`~/.local/share/opencode/opencode.db`, file mode `0o600`), refreshed automatically under a cross-process lock (proactively 30 seconds before expiry), and **trigger an automatic reconnect as soon as auth completes—no OpenCode restart required**

### Automatic Authentication

Most modern remote MCP servers require no `oauth` fields at all:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "my-oauth-server": {
        "type": "remote",
        "url": "https://mcp.example.com/mcp"
      }
    }
  }
}
```

### Pre-Registered Client

If a server doesn't support CIMD or dynamic registration—or you need to specify a callback port, scopes, or a custom authorization metadata URL—configure the v2 snake_case fields under `oauth`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "my-oauth-server": {
        "type": "remote",
        "url": "https://mcp.example.com/mcp",
        "oauth": {
          "client_id": "{env:MY_MCP_CLIENT_ID}",
          "client_secret": "{env:MY_MCP_CLIENT_SECRET}",
          "scope": "tools:read tools:execute",
          "callback_port": 19876,
          "redirect_uri": "http://127.0.0.1:19876/callback",
          "auth_server_metadata_url": "https://auth.example.com/.well-known/oauth-authorization-server"
        }
      }
    }
  }
}
```

> Every subfield under `oauth` is optional—fill in only what your provider needs. Legacy v1 camelCase keys (such as `clientId`) are migrated only under the legacy flat `mcp.<name>` layout; when using v2's `mcp.servers.<name>` structure, always use snake_case (`clientId` will be ignored).

### Management Commands & TUI Panel

OpenCode `v2.5.1` provides 4 CLI subcommands under `opencode mcp`:

```bash
# List all MCP servers and connection states for the current directory
opencode mcp list

# Start OAuth login for a remote MCP server (opens an interactive picker if omitted)
opencode mcp auth my-oauth-server

# Remove stored OAuth credentials for a server
opencode mcp logout my-oauth-server

# Quickly add a local or remote MCP server to your config file
opencode mcp add my-server --url https://mcp.example.com/mcp
```

In the TUI, type `/mcps` to inspect status, reconnect, or launch OAuth login with a single selection; in the Desktop app, open **Extensions → MCPs** in Settings to authenticate and toggle servers.

### Server Status Icons

Status icons displayed by `opencode mcp list`:

| Icon | Status | Description |
| --- | --- | --- |
| `✓` | `connected` | Connected, tools available |
| `○` | `pending` / `disabled` | Connecting, or disabled (`disabled: true`) |
| `⚠` | `needs authentication` | OAuth login required or credentials expired |
| `✗` | `failed: <reason>` | Connection failed or dropped, with error details |

**Sample Output**:

```text
✓ context7         connected
○ disabled-server  disabled
✗ failed-server    failed: Connection timeout
✓ filesystem       connected
⚠ sentry           needs authentication
```

### Using gateway headers with OAuth

If a gateway requires extra headers and the MCP server still requires OAuth, keep OAuth enabled and add the gateway headers to `mcp.servers.<name>.headers`. Starting in `v2.6.5`, OpenCode includes these headers on OAuth requests only when the scheme, host and port match the MCP server. If OAuth sets a header with the same name, its value takes precedence.

For example, if your server is `https://mcp.example.com/mcp`, a token request to `https://mcp.example.com/token` gets the gateway headers. A request to `https://auth.example.com/token` does not.

### Disabling OAuth

If a remote server authenticates with an API key or custom header instead of OAuth, explicitly set `"oauth": false`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "my-api-key-server": {
        "type": "remote",
        "url": "https://mcp.example.com/mcp",
        "oauth": false,
        "headers": {
          "Authorization": "Bearer {env:MY_API_KEY}"
        }
      }
    }
  }
}
```

---

## MCP Push Events & Automations Integration

Previously, getting AI to react to external incidents—such as a broken CI build, a monitoring alert, or a new pull request—meant polling on a timer, wasting requests and adding delay.

In OpenCode `v2.5.1`, any local or remote MCP server that negotiates the `2026-07-28` protocol and declares the **MCP Events extension** (`io.modelcontextprotocol/events`, experimental) lets OpenCode subscribe directly to server-pushed event streams and wire them straight into the built-in `/automation` scheduler.

### 1. Discover Watchable Events with `opencode.list_mcp_events`

OpenCode ships with the built-in `opencode.list_mcp_events` tool (permission action: `opencode_list_mcp_events`). Just ask in chat:

```text
Check which push events the github MCP server supports
```

AI calls `opencode.list_mcp_events({ server: "github" })`, which automatically **filters for events supporting `push` or `poll` delivery** (since `v2.7.0`, automations prefer `push` and fall back to polling when a server only offers `poll`; `webhook`-only events need an external callback and are not listed) and returns each event's full schema:

- `server`: Configured MCP server name
- `event`: Event name
- `description`: What the event represents
- `args`: JSON Schema for subscription filter arguments (e.g., repo, branch, environment)
- `data`: JSON Schema for the payload delivered on each push

### 2. Trigger `/automation` on MCP Events

Once you know the event name and filter parameters, create an event-driven on-call workflow directly with `/automation`:

```text
/automation Watch the github MCP workflow_failed event (repo my-org/my-app, branch main); whenever it fires, analyze the failure logs and send the root cause back to this session
```

Several safeguards operate automatically under the hood:

- **Explicit authorization**: Event-based automations must be created in a local session and trigger an **`opencode_watch_mcp_event`** permission prompt scoped to the server name.
- **Resumable streams & deduplication**: The stream uses heartbeat checks and exponential-backoff reconnection, persists the last processed `cursor`, and tracks the most recent 100 `eventId` values to avoid duplicate replays.
- **Polling fallback when push is unavailable (since `v2.7.0`)**: Event watches first subscribe to the server's `events/stream` push stream; when a server declares only `poll` delivery for an event, the scheduler switches to `events/poll` with the same cursor, and `list_mcp_events` lists those events too ([#75813](https://github.com/anomalyco/opencode/pull/75813)).
- **Zero-token sentinel scripts**: If you only care about high-severity events, pair `/automation` with a `code` action that inspects `input.event.data` inside the sandbox and returns `send` to wake AI only when your criteria match.

> For the full `event` trigger schema, 32 KiB payload caps, prompt-injection isolation, and ready-to-use CI/alerting templates, see the dedicated guide: [Automations: Scheduled & Event-Driven Workflows with `/automation`](/en/3-workflow/05-automations).

---

<AdInArticle />

## Tool Permission Management

MCP tool permission action names follow the unified `{normalized_server_name}_{normalized_tool_name}` convention (any character other than a letter, digit, underscore, or hyphen is replaced with an underscore).

### Global Disable

Configure rules in the top-level `permissions` array of `opencode.json` (rules are evaluated in order; **the last matching rule wins**):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "my-mcp-foo": {
        "type": "local",
        "command": ["bun", "x", "my-mcp-command-foo"]
      },
      "my-mcp-bar": {
        "type": "local",
        "command": ["bun", "x", "my-mcp-command-bar"]
      }
    }
  },
  "permissions": [
    { "action": "my-mcp-foo_*", "resource": "*", "effect": "deny" }
  ]
}
```

Use wildcards to disable multiple MCP prefixes in one rule:

```jsonc
{
  "permissions": [
    { "action": "my-mcp*", "resource": "*", "effect": "deny" }
  ]
}
```

### Enable per Agent

Deny globally, then re-enable inside a specific Agent's `permissions` (note the plural top-level key `agents` in v2):

```jsonc
{
  "mcp": {
    "servers": {
      "my-mcp": {
        "type": "local",
        "command": ["bun", "x", "my-mcp-command"]
      }
    }
  },
  "permissions": [
    { "action": "my-mcp*", "resource": "*", "effect": "deny" }
  ],
  "agents": {
    "my-agent": {
      "permissions": [
        { "action": "my-mcp*", "resource": "*", "effect": "allow" }
      ]
    }
  }
}
```

> If an existing project still uses the v1 singular `"permission": { "my-mcp*": "deny" }` and `"agent"` format, OpenCode v2's normalization layer still accepts it, but new projects should use the standard `permissions` array and `agents` object shown above.

### Wildcard Rules

- `*` matches zero or more characters
- `?` matches exactly one character
- All other characters match literally

---

## Integration in Rule Files

Document when to reach for each MCP server in `AGENTS.md` or `.opencode/agents/*.md`:

```markdown
## MCP Usage Rules

Prefer the `context7` MCP server whenever looking up third-party library documentation.

When unsure about idioms or APIs in an open-source framework, use `gh_grep` to search real-world code examples.
```

AI will then reach for the right MCP server automatically without needing reminders in every prompt.

---

## Tool Auto-Discovery, Code Mode & Extended Context

### Tool Naming & Invocation

MCP tools appear in two forms depending on the layer:

- **Permission action / direct tool name**: `{server_name}_{tool_name}` (invalid characters replaced with `_`)
  ```text
  read_file on filesystem server → filesystem_read_file
  search on context7 server      → context7_search
  ```
- **Code Mode sandbox call path**: Mounted by server namespace under `tools`:
  ```javascript
  await tools.context7.search({ ... })
  await tools["my-mcp"].query({ ... }) // Use bracket notation when names contain hyphens
  ```

### Auto-Discovery & Dynamic Updates

Once an MCP server is configured, OpenCode discovers and updates its tools automatically:

1. On startup, loads any cached tool list from the last 30 days first, while connecting asynchronously and refreshing via `tools/list`
2. When server tools change, the server sends a `notifications/tools/list_changed` notification
3. OpenCode re-fetches the tool catalog and refreshes the session registry with a 100ms debounce—no restart required

### Code Mode Orchestration (Enabled by Default in v2)

In OpenCode `v2.5.1`, Code Mode **no longer requires** the legacy `OPENCODE_EXPERIMENTAL_CODE_MODE` environment variable—it is **enabled by default**.

- **Default behavior (`"codemode": true`)**: Rather than stuffing every MCP tool into the model's top-level tool definitions, tools are organized inside the confined `execute` sandbox catalog. The model discovers tools with `search()` and orchestrates multiple parallel or sequential MCP calls in a single `execute` script, cutting context token overhead dramatically.
- **Per-tool permission enforcement**: Sandbox scripts cannot execute arbitrary local programs or bypass permissions; every MCP call inside a script is still checked against its original permission action (such as `my-mcp_query`).
- **Disable Code Mode per server**: To expose a frequently used MCP server's tools directly to the model (bypassing `execute`), set `"codemode": false` on that server:

```jsonc
{
  "mcp": {
    "servers": {
      "quick-lookup": {
        "type": "remote",
        "url": "https://mcp.example.com/mcp",
        "codemode": false // Expose this server's individual tools directly
      }
    }
  }
}
```

> In addition, if your policy explicitly denies the `execute` permission, all visible MCP tools automatically fall back to direct exposure so they remain usable. When dialing remote servers with Code Mode enabled, OpenCode also appends `?codemode=false` (automatically skipping Google Workspace, Zoho, Dropbox, and local loopback addresses that reject unknown query parameters) so gateways with their own hosted Code Mode expose raw tools for OpenCode to orchestrate uniformly.

### Server `instructions`

An MCP server can return an `instructions` document in its initialization response. OpenCode injects these into the system prompt inside `<mcp_instructions>` blocks; if every tool from a server is hidden or denied under the current Agent or session permissions, its `instructions` are omitted to keep the prompt clean.

### Resources & Templates

OpenCode provides **2** built-in MCP resource tools under the `opencode` namespace (available through Code Mode by default):

| Tool | Permission Action | Purpose |
| --- | --- | --- |
| `list_mcp_resources` | `opencode_list_mcp_resources` | Returns both the **`resources` list** and **`templates` list** for a specified server (or all servers) in a single call, automatically filtering out MCP Apps `ui://` views |
| `read_mcp_resource` | `opencode_read_mcp_resource` | Reads the full resource by `server` and exact `uri`; oversized text is truncated and saved to disk, images and PDFs are passed straight to the model, and UI-host-only `_meta` is stripped |

For a resource from `templates`, the model simply fills in the URI placeholders and passes the resolved URI to `read_mcp_resource`.

---

## Recommended MCP Services

### Sentry

Connect to Sentry to inspect production errors and issues:

```jsonc
{
  "mcp": {
    "servers": {
      "sentry": {
        "type": "remote",
        "url": "https://mcp.sentry.dev/mcp",
        "oauth": {}
      }
    }
  }
}
```

Complete OAuth login on first use:

```bash
opencode mcp auth sentry
```

Usage example:

```text
Use sentry to inspect recent unresolved errors
```

### Context7

Search up-to-date documentation for open-source libraries and frameworks:

```jsonc
{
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

Add an API key for higher rate limits:

```jsonc
{
  "mcp": {
    "servers": {
      "context7": {
        "type": "remote",
        "url": "https://mcp.context7.com/mcp",
        "oauth": false,
        "headers": {
          "CONTEXT7_API_KEY": "{env:CONTEXT7_API_KEY}"
        }
      }
    }
  }
}
```

Usage example:

```text
Use context7 to check how Cloudflare Workers cache JSON responses
```

### Grep by Vercel

Search real code snippets across GitHub:

```jsonc
{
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

Usage example:

```text
Use gh_grep to find how custom domains are configured in SST
```

### Filesystem

Local filesystem access scoped to allowed directories:

```jsonc
{
  "mcp": {
    "servers": {
      "filesystem": {
        "type": "local",
        "command": [
          "npx", "-y", "@modelcontextprotocol/server-filesystem",
          "/path/to/allowed/directory"
        ]
      }
    }
  }
}
```

### Postgres

Query PostgreSQL databases directly:

```jsonc
{
  "mcp": {
    "servers": {
      "postgres": {
        "type": "local",
        "command": ["npx", "-y", "@modelcontextprotocol/server-postgres"],
        "environment": {
          "POSTGRES_CONNECTION_STRING": "{env:DATABASE_URL}"
        }
      }
    }
  }
}
```

### Puppeteer

Browser automation and web scraping:

```jsonc
{
  "mcp": {
    "servers": {
      "puppeteer": {
        "type": "local",
        "command": ["npx", "-y", "@modelcontextprotocol/server-puppeteer"]
      }
    }
  }
}
```

### Memory

Persistent key-value knowledge graph storage:

```jsonc
{
  "mcp": {
    "servers": {
      "memory": {
        "type": "local",
        "command": ["npx", "-y", "@modelcontextprotocol/server-memory"]
      }
    }
  }
}
```

### SQLite

Lightweight local database access:

```jsonc
{
  "mcp": {
    "servers": {
      "sqlite": {
        "type": "local",
        "command": ["npx", "-y", "@modelcontextprotocol/server-sqlite", "/path/to/database.db"]
      }
    }
  }
}
```

### Slack

Interact with a Slack workspace:

```jsonc
{
  "mcp": {
    "servers": {
      "slack": {
        "type": "local",
        "command": ["npx", "-y", "@modelcontextprotocol/server-slack"],
        "environment": {
          "SLACK_BOT_TOKEN": "{env:SLACK_BOT_TOKEN}",
          "SLACK_TEAM_ID": "{env:SLACK_TEAM_ID}"
        }
      }
    }
  }
}
```

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Local MCP has `pool: true`, yet still spawns one process per directory | No fixed `cwd` configured, so each directory resolves a different pool key | Add a fixed `"cwd": "~"` or absolute path, and confirm the server supports `2026-07-28` |
| Want a dedicated remote MCP connection per project directory | Remote MCP pooling is enabled by default starting in v2.5.0 | Explicitly set `"pool": false` on that server |
| `list_mcp_events` reports no available events | Server did not negotiate `2026-07-28`, or does not implement `push` / `poll` delivery for `io.modelcontextprotocol/events` (`webhook`-only events are not listed) | Confirm the server supports MCP Events push or poll delivery and `"protocol": "legacy"` is not forced |
| MCP tools don't appear in the top-level tool list; only `execute` shows up | Code Mode is enabled by default in v2, placing tools inside the `execute` sandbox catalog | Expected behavior (saves tokens); set `"codemode": false` on that server if you want direct exposure |
| MCP tools do not appear at all | Blocked by a global `permissions` rule or `disabled: true` | Check `permissions`, `agents.<name>.permissions`, and the `disabled` flag |
| OAuth login fails or token stops working | Credentials expired, refresh rejected, or server doesn't support DCR | Run `opencode mcp logout <name> && opencode mcp auth <name>`; if DCR isn't supported, set `client_id` under `oauth` |
| Browser fails to auto-open over SSH / remote host | Remote terminal has no local browser | Copy the authorization URL printed in the terminal into your local browser, then paste the callback URL back if prompted |
| Still shows `needs_auth` after signing in | Local SQLite credential database permission error or OAuth issuer changed | Check read/write permissions on `~/.local/share/opencode/opencode.db` and re-run `opencode mcp auth <name>` |
| Invalid command or URL format | `command` written as a string, or `url` missing a scheme prefix | ❌ `"command": "npx xxx"` → ✓ `"command": ["npx", "-y", "xxx"]`; URLs must include `https://` or `http://` |

---

## Lesson Summary

You learned:

1. **Cross-Directory Connection Pooling (v2.2.6 / v2.5.0)**: Remote MCP servers share a single connection by default (opt out with `"pool": false`); local MCP servers stay isolated by default (enable sharing with a fixed `cwd` + `"pool": true`)
2. **OAuth Authentication & Management**: Three-tier static `client_id` / CIMD / DCR strategy, SQLite credential persistence, and management via `opencode mcp list/auth/logout` and `/mcps`
3. **MCP Push Events & Automations**: Discover events with `push` / `poll` delivery via `opencode.list_mcp_events` and drive reactive workflows via `/automation` (falls back to polling automatically in `v2.7.0` when push is unavailable)
4. **Permissions & Code Mode**: Control `{server}_{tool}` actions with native v2 `permissions`, and understand default Code Mode orchestration plus `"codemode": false`
5. **Extended Context**: Visibility-aware `<mcp_instructions>` injection alongside `list_mcp_resources` and `read_mcp_resource`
6. **Recommended MCP Services**: Standard v2 templates for Sentry, Context7, Grep, Postgres, and more

---

## Related Resources

- [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics) — v2 schema, auto-reconnect, and 30-day tool caching
- [Automations: Scheduled & Event-Driven Workflows with `/automation`](/en/3-workflow/05-automations) — Deep dive into MCP push events and scheduled workflows
- [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) — Config file locations, precedence, and variable substitution
- [5.2a Agent Quick Start](/en/5-advanced/02a-agent-quickstart) — Agent-specific configuration
- [5.5 Permission Control](/en/5-advanced/05-permissions) — Detailed permission rules and security policies
- [Official MCP Documentation](https://opencode.ai/docs/mcp-servers/) — Upstream reference

---

## Next Lesson Preview

> Next up: **[Chrome DevTools MCP](/en/5-advanced/07c-mcp-chrome-devtools)**.
>
> You'll learn how to:
> - Connect AI directly to your Chrome browser
> - Debug authenticated pages without signing in again
> - Select elements or network requests in DevTools for AI to analyze
> - Capture screenshots, execute scripts, and automate browser inspection

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| `Config.MCP` schema export entry | [`packages/schema/src/config/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/mcp.ts#L7-L22) | 7-22 |
| `Protocol`, `LocalConfig` (`pool` default `false`), `OAuthConfig`, `RemoteConfig` (`pool` default `true`) | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L19-L76) | 19-76 |
| Pool key `key()`, rejected/legacy protocol downgrade, ref-counted release & missing local `cwd` warning | [`packages/core/src/mcp/pool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/pool.ts#L50-L145) / [`L194-L334`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/pool.ts#L194-L334) / [`L432-L460`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/pool.ts#L432-L460) | 50-145, 194-334, 432-460 |
| Pooling eligibility rules (remote default on, local requires `pool: true` on host, `identity` excluded) | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L904-L912) / [`L1007-L1033`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L1007-L1033) | 904-912, 1007-1033 |
| Event stream follower, cursor resumption & `SEEN_EVENTS = 100` deduplication | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L186-L187) / [`L358-L431`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L358-L431) | 186-187, 358-431 |
| `opencode.list_mcp_events` tool & `push` / `poll` event filtering (`v2.7.0`) | [`packages/core/src/tool/plugin/mcp-events.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/mcp-events.ts#L33-L72) | 33-72 |
| MCP event stream: `events/stream` push first, `events/poll` fallback, and the rejection text when neither is offered (`v2.7.0`) | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/mcp/client.ts#L350-L360) / [`827-L830`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/mcp/client.ts#L827-L830) / [`automation/event.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/automation/event.ts#L16-L18) | 350-360 / 827-830 / 16-18 |
| `/automation` event-trigger validation & `opencode_watch_mcp_event` permission approval | [`packages/core/src/automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/automation.ts#L857-L887) / [`L1204-L1228`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/automation.ts#L1204-L1228) | 857-887, 1204-1228 |
| OAuth integration registration, static/CIMD/DCR selection & 30s proactive token refresh | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L589-L637) / [`packages/core/src/mcp/oauth.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/oauth.ts#L38-L48) / [`L624-L692`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/oauth.ts#L624-L692) | 589-637; 38-48, 624-692 |
| Same-origin OAuth headers (`v2.6.5`) | [`packages/core/src/mcp/oauth.ts`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/core/src/mcp/oauth.ts#L67-L78) | 67-78 |
| Disconnect backoff retries & 30-day tool-list cache | [`packages/core/src/mcp/resilience.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/resilience.ts#L24-L141) | 24-141 |
| MCP tool naming, default Code Mode registration & permission enforcement | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L28-L30) / [`L88-L111`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L88-L111) | 28-30, 88-111 |
| Code Mode default enablement & direct-exposure fallback when `execute` is denied | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L619-L645) / [`L912-L913`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L912-L913) | 619-645, 912-913 |
| Remote `?codemode=false` query parameter & skip allowlist | [`packages/core/src/mcp/target.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/target.ts#L58-L96) | 58-96 |
| Visibility-filtered `<mcp_instructions>` prompt injection | [`packages/core/src/mcp/instructions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/instructions.ts#L19-L31) / [`L70-L103`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/instructions.ts#L70-L103) | 19-31, 70-103 |
| `list_mcp_resources` (including `templates` & `ui://` filtering) and `read_mcp_resource` | [`packages/core/src/tool/plugin/mcp-resource.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/mcp-resource.ts#L19-L106) | 19-106 |
| Four `opencode mcp` CLI subcommands & status icon definitions | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L258-L301) / [`packages/cli/src/commands/handlers/mcp/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/list.ts#L28-L50) | 258-301; 28-50 |

**Key Constants**:
- `CLIENT_METADATA_URL = "https://opencode.ai/oauth/opencode/client.json"`: CIMD public client metadata URL
- `REFRESH_AHEAD = Duration.seconds(30)`: Proactive OAuth token refresh window (30 seconds before expiry)
- `SEEN_EVENTS = 100`, `MAX_CURSOR = 4096`: MCP event stream deduplication window and maximum cursor length

**Key Functions**:
- `McpPool.key()`: Computes the cross-directory pool fingerprint so only behaviorally identical connections are shared
- `Mcp.followEvents()`: Drives MCP push-event stream reconnection, cursor persistence/resumption, and deduplication
- `McpTool.name()` / `McpTool.namespace()`: Generates tool permission action names and Code Mode namespaces

</details>
