---
title: "5.9b HTTP API Reference: Endpoints, Auth, SSE & RPC"
subtitle: "OpenCode v2.6.6 server HTTP API, SSE event stream, and opencode api CLI"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.9b"
duration: "30 minutes"
level: "Advanced"
description: "Learn OpenCode v2 HTTP APIs, Basic Auth, pairing, project directories, GUI plugin downloads, ETags, SSE, speech, RPC, and the opencode api CLI."
tags:
  - "API"
  - "HTTP"
  - "SSE"
  - "RPC"
prerequisite:
  - "5.9a Remote Mode Basics"
---

# 5.9b HTTP API Reference

> 💡 OpenCode serves HTTP endpoints under `/api/*` and publishes its OpenAPI 3.1 specification at `/openapi.json`. This lesson uses `curl` and `opencode api` to authenticate, select a working directory, exchange messages, subscribe to SSE events, and fetch GUI plugin files in `v2.6.6`.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/remote-api-notes.mini.webp"
     alt="5.9b HTTP API Reference Study Notes"
     data-zoom-src="/images/5-advanced/remote-api-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Navigate the OpenCode `v2.6.6` `/api/*` route hierarchy, response conventions, and `/openapi.json` specification endpoint
- Pass authentication credentials (Basic Auth / `auth_token` / pairing token) and working directories (`location[directory]` / `x-opencode-directory`) accurately
- Redeem a pairing code for a token with `Accept: application/json` to plug into the cookie-free pairing flow introduced in `v2.6`
- Call core endpoints for sessions, messages, permissions, Agents/Models/Skills/MCP/Config, files, VCS, and plugin RPC
- Subscribe to the global `GET /api/event` SSE stream and understand backpressure limits versus per-session persistent event logs
- Take advantage of the `v2.6` server updates: terminal WebSocket keepalives, `409` on Blob deletion, and the speech synthesis and transcription endpoints (`v2.6.4` transcription also works with chat models that accept audio input)
- Use `If-None-Match` with weak `ETag`s so the 8 JSON catalog endpoints return `304` when nothing has changed, instead of re-sending the response body
- Know the `v2.6.4` connection-layer improvements: a 60-second HTTP keep-alive, and per-frame gzip on `/api/event` when the client explicitly asks for it
- Test any endpoint directly with `opencode api` without hand-crafting auth headers, and know when to step up to `@opencode/client` or CLI automation

---

## API Overview and OpenAPI Documentation

OpenCode `v2.6.4` removes the legacy `v1` root routes (such as `/global/health`, `/session`, `/file`, `/event`, `/tui/*`, and `/doc`). Every public endpoint is defined in `packages/protocol` and mounted under `/api/*`—only the one-time pairing redemption path (`/auth/connect/:code`) and the spec file (`/openapi.json`) sit at the root.

### OpenAPI Specification Endpoint: `/openapi.json`

The server automatically exports its complete OpenAPI 3.1 JSON specification at startup:

```text
GET http://<hostname>:<port>/openapi.json
```

The legacy `/doc` page has been removed; requesting `/doc` in `v2.6.4` is handled by the built-in Web UI (which returns its `index.html`) rather than a Swagger page. You can download `/openapi.json` directly into Postman, Scalar, or Swagger Editor, or use it to generate strongly typed clients in any language:

```bash
# Fetch the full OpenAPI spec with opencode api (automatically authenticates to the local service)
opencode api get /openapi.json > openapi.json

# Or fetch via curl with Basic Auth
curl -u "opencode:${OPENCODE_PASSWORD}" http://127.0.0.1:4096/openapi.json > openapi.json
```

### Response Conventions and Structured Errors

Responses across `/api/*` follow these fixed conventions:

- **Resource endpoints**: Most session, message, and permission endpoints return `{ "data": ... }`; paginated list endpoints also include `cursor: { previous?, next? }`.
- **Location-scoped endpoints**: Endpoints that need to resolve a working directory—such as `/api/agent`, `/api/model`, `/api/skill`, `/api/mcp`, and `/api/fs/list`—consistently return `{ "location": { "directory": "..." }, "data": ... }`.
- **No-content success responses**: Deletes, updates, submitted approval replies, and similar operations return `204 No Content`.
- **Structured errors**: Application errors return JSON containing `_tag` and `message`, for example:
  - `400`: `InvalidRequestError` / `RpcError`
  - `401`: `UnauthorizedError` (only non-browser clients and page navigations receive `WWW-Authenticate: Basic realm="Secure Area"`; `fetch` calls issued from within the browser do not get this challenge header, so a native password popup never covers the Web UI's own login page)
  - `404`: `SessionNotFoundError` / `LocationNotFoundError` / `PermissionNotFoundError` / `AgentNotFoundError`
  - `409`: `ConflictError` / `SessionBusyError` (since `v2.6`, deleting a Blob that is still referenced by a session also returns `409`)
  - `503`: `ServiceUnavailableError` (also includes `Retry-After: 1` while the server is still starting up)
- **Conditional requests on catalog endpoints (since `v2.6.4`)**: `GET` / `HEAD` JSON responses from `/api/config`, `/api/config/shell`, `/api/model`, `/api/provider`, `/api/agent`, `/api/skill`, `/api/project`, and `/api/location` carry a weak `ETag`; send it back with `If-None-Match` on subsequent requests and an unchanged payload returns `304 Not Modified` (see section 3 below).

---

## Authentication and Working Directory (Location)

### 1. Authentication Methods

In `v2.6.4`, authentication is always enabled (the username is fixed to `opencode`; the password comes from `OPENCODE_PASSWORD`, `OPENCODE_SERVER_PASSWORD`, the random password printed at startup, or `opencode service get password`). HTTP requests support two kinds of credentials:

| Method | Format | Best For |
| --- | --- | --- |
| HTTP Basic Auth (Recommended) | `Authorization: Basic <base64(opencode:<password>)>` | `curl`, backend services, custom clients. The password slot can be either the server password or a pairing token redeemed from `/auth/connect/:code`; the username must be exactly `opencode` |
| URL Query Parameter `auth_token` | `?auth_token=<base64(opencode:<password>)>` | Media or link scenarios where custom headers aren't possible (the server automatically redacts this parameter in logs and tracing) |

```bash
# Send HTTP Basic Auth with curl -u (inspect server info first)
curl -s -u "opencode:${OPENCODE_PASSWORD}" http://127.0.0.1:4096/api/info | jq .
```

Example response:

```json
{
  "version": "2.6.4",
  "pid": 12345,
  "hostname": "dev-box",
  "urls": ["http://127.0.0.1:4096"],
  "paths": { "tmp": "/tmp" },
  "capabilities": { "persistentPty": true }
}
```

::: warning ⚠️ v2.6 Breaking Change: Pairing No Longer Issues a Cookie
In `v2.5.x`, a browser could access the API without authenticating by relying on the `opencode_session_<port>` cookie written by `/auth/connect/:code`. Since `v2.6.0`, the server no longer issues or accepts this cookie, and the authorization middleware recognizes only `Authorization: Basic` and `?auth_token=`. The new flow has three steps:

1. A browser requests `GET /auth/connect/:code` with `Accept: text/html` and gets a `302` redirect to `/#pair=<code>`—no cookie is set and the pairing code is not consumed;
2. The client requests the same URL again; as long as `Accept` does not contain `text/html`, it is handled as an API call (the official form is `Accept: application/json`) and returns `{ "token": "..." }`;
3. Put the token in the password slot of `Authorization: Basic base64(opencode:<token>)` for all subsequent API calls. The username is strictly validated as `opencode`; anything else gets a `401`.

```bash
BASE="http://127.0.0.1:4096"

# 1. Request a 5-minute one-time pairing code with the server password
CODE=$(curl -sS -u "opencode:${OPENCODE_PASSWORD}" -X POST "$BASE/api/pair" | jq -r '.code')

# 2. Redeem it for a token (send Accept: application/json; a header containing text/html gets a 302 redirect)
TOKEN=$(curl -sS -H "Accept: application/json" "$BASE/auth/connect/$CODE" | jq -r '.token')

# 3. Then use the token in place of the password
curl -sS -u "opencode:${TOKEN}" "$BASE/api/info" | jq .
```

A pairing code can be redeemed only once; an expired or already-used code returns `401` with the message `Pairing link expired or already used`. The token's signing key derives from the server password, so changing the password invalidates all tokens.
:::

### 2. Passing the Working Directory (Location)

An OpenCode server is a multi-project process—a single running instance can serve multiple repositories simultaneously. Every route guarded by `LocationMiddleware` (such as Agent, Model, Provider, Skill, MCP, Config, Command, FileSystem, VCS, RPC, Shell, PTY, Form, and the Permission list) resolves the target working directory for each request in strict **highest-to-lowest precedence**:

1. **Query parameter `location[directory]`**: e.g., `?location[directory]=%2Fhome%2Fuser%2Fmy-app`
2. **HTTP header `x-opencode-directory`**: e.g., `-H "x-opencode-directory: /home/user/my-app"` (the server automatically applies `decodeURIComponent`)
3. **Default fallback**: If neither is provided, falls back to the server process's current working directory (`process.cwd()`)

```bash
# Approach A: Pass the directory via header (cleanest in scripts)
curl -s -u "opencode:${OPENCODE_PASSWORD}" \
  -H "x-opencode-directory: /path/to/my-project" \
  http://127.0.0.1:4096/api/agent

# Approach B: Pass via the location[directory] query parameter (URL-encoded)
curl -s -u "opencode:${OPENCODE_PASSWORD}" \
  --get --data-urlencode "location[directory]=/path/to/my-project" \
  http://127.0.0.1:4096/api/agent
```

::: tip 💡 You Don't Need to Repeat `x-opencode-directory` on Session Endpoints
- When creating a session (`POST /api/session`), pass `location: { directory: "/path/to/my-project" }` in the JSON body to specify the directory;
- When listing sessions (`GET /api/session`), filter by directory with `?directory=/path/to/my-project`;
- When calling `prompt`, `command`, `shell`, `permission/:requestID/reply`, or other endpoints on an existing session, `SessionLocationMiddleware` resolves the session's bound directory directly from `sessionID`—no directory header required.
:::

---

## Core Endpoint Groups Overview

`packages/protocol/src/api.ts` organizes all server routes into domain-specific groups. The most commonly used groups for day-to-day integrations are:

| Group | Path Prefix | Typical Use Cases |
| --- | --- | --- |
| Server & Location | `/api/info`, `/api/pair`, `/auth/connect/:code`, `/api/location` | Health checks, pairing login, directory resolution, and config hot-reload |
| Sessions & Messages | `/api/session/*` | Creating, paginating, forking, moving, and deleting sessions; prompting, reading messages, diffs, and reverts |
| Permissions & Forms | `/api/permission/*`, `/api/form`, `/api/session/:sessionID/form/*` | Approving pending permissions, managing saved allowlists, and answering interactive forms |
| Capabilities & Config | `/api/agent`, `/api/model`, `/api/provider`, `/api/skill`, `/api/mcp`, `/api/config`, `/api/command`, `/api/plugin` | Discovering available Agents, models, Skills, MCP servers, config sources, and plugins |
| Auth & Credentials | `/api/integration/*`, `/api/credential/*` | Initiating Key / OAuth / Command integration sign-ins and managing stored credentials |
| Workspace & Terminal | `/api/fs/*`, `/api/vcs/*`, `/api/worktree/*`, `/api/shell/*`, `/api/pty/*`, `/api/project/*` | Reading, writing, and searching files; Git status and diffs; worktrees; Shell and PTY WebSockets |
| Event Stream & RPC | `/api/event`, `/api/rpc/:rpcID/:method` | Global real-time SSE stream and invoking custom plugin RPC methods |
| Experimental Extensions | `/api/experimental/*`, `/api/debug/*` | `experimental.session.wait`, session import/export, stateless generation (text/image/video/speech/decisions), Automation, Artifact, Job, Blob, Machine, Feature Flags, and more |

---

## 1. Server and Location API

| Method | Path | Operation ID | Description |
| --- | --- | --- | --- |
| `GET` | `/api/info` | `server.info` | Returns `version`, `pid`, `hostname`, `urls`, `paths.tmp`, and `capabilities`; returns `503` + `Retry-After: 1` while starting up |
| `POST` | `/api/pair` | `server.pair` | Generates a 5-minute one-time pairing code `{ code, expires_in }` |
| `GET` | `/auth/connect/:code` | `server.connect` | Redeems a pairing code. A browser sending `Accept: text/html` gets a `302` to `/#pair=<code>` (no cookie is set and the pairing code is not consumed); an API client whose `Accept` lacks `text/html` (officially `Accept: application/json`) gets `{ token }`, usable directly as the Basic Auth password |
| `GET` | `/api/location` | `location.get` | Resolves the requested directory and its project metadata (`directory`, `project`) |
| `POST` | `/api/location/reload` | `location.reload` | Disposes and rebuilds all loaded locations and reloads configuration (`204`) |

::: tip `v2.7.0` removed `experimental.location.scratch`
`POST /api/experimental/location/scratch`, added in `v2.6` to create a scratch directory for project-less sessions, was removed in `v2.7.0` together with the `no_project` flag ([#75716](https://github.com/anomalyco/opencode/pull/75716)); the experimental Desktop Home folder setting takes over. Scripts still calling it now get a `404`, and the matching `client.experimental.location.scratch` is gone from the SDK.
:::

::: details The `server.connect` Description in `/openapi.json` Hasn't Caught Up
In the `v2.6.4` spec file, the `server.connect` description still reads "Browsers receive a session cookie and a redirect to the web app". This is a stale comment; the actual behavior is defined by the server handler: browsers are only redirected—no cookie is involved anymore.
:::

---

## 2. Sessions and Messages API (Core)

### Session Lifecycle and Control

| Method | Path | Operation ID | Key Parameters / Response |
| --- | --- | --- | --- |
| `GET` | `/api/session` | `session.list` | query: `limit` (default 50), `order` (`asc\|desc`), `search`, `parentID`, `archived`, `directory`, `subpath`, `cursor`; returns `{ data, cursor }` |
| `POST` | `/api/session` | `session.create` | body: `{ id?, parentID?, title?, agent?, model?, location?: { directory }, metadata?, permissions? }`; supplying `id` enables idempotent retries |
| `GET` | `/api/session/active` | `session.active` | Returns a map of sessions currently running in this process: `{ data: Record<sessionID, { type: "running" }> }` |
| `GET` | `/api/session/:sessionID` | `session.get` | Returns full session details (cost, token counts, state timeline, `outcome`, `revert`, etc.) |
| `PATCH` | `/api/session/:sessionID` | `session.update` | body: `{ title?, metadata?, permissions?, archived? }`; returns `204` |
| `DELETE` | `/api/session/:sessionID` | `session.remove` | Deletes the session and all child sessions; returns `204` |
| `POST` | `/api/session/:sessionID/fork` | `session.fork` | body: `{ before?: messageID }`; omits `before` to clone the entire history into a child session |
| `POST` | `/api/session/:sessionID/move` | `session.move` | body: `{ directory, delivery?: "steer" \| "queue" }`; changes the session's working directory (`204`) |
| `POST` | `/api/session/:sessionID/agent` | `session.switchAgent` | body: `{ agent }`; switches the Agent for subsequent steps (`204`) |
| `POST` | `/api/session/:sessionID/model` | `session.switchModel` | body: `{ model: { providerID, id, variant? } }`; switches the model for subsequent steps (`204`) |
| `POST` | `/api/session/:sessionID/compact` | `session.compact` | body: `{ id?, delivery? }`; queues context compaction, defaulting to `steer` priority |
| `POST` | `/api/session/:sessionID/interrupt` | `session.interrupt` | query: `resume=true\|false`; interrupts the currently running Agent and returns `{ interrupted: boolean }` |
| `GET` | `/api/session/:sessionID/diff` | `session.diff` | query: `from?`, `to?`, `context?`; returns structured per-turn file diffs |

### `/btw` Side Threads (Experimental, `v2.7.0`)

A one-off `/btw` question maps to three experimental server endpoints. They are always registered and depend on no flag; the `side_threads` experiment only decides whether the TUI's `/btw` command routes through them (when it is off, `/btw` stays a one-off answer that never enters history, while calling `side.create` directly still creates a thread).

| Method | Path | Operation ID | Description |
| --- | --- | --- | --- |
| `POST` | `/api/experimental/session/:sessionID/side` | `experimental.session.side.create` | body: `{ question }`; forks the session's current context into a `/btw` side thread prompted with the question and returns `{ data: PublicSessionInfo }` once the question is queued. The thread blocks `edit` tools (`shell` follows the session's rules) and can hand work back to the main session |
| `GET` | `/api/experimental/session/:sessionID/side` | `experimental.session.side.list` | Returns the session's `/btw` side threads (newest first) |
| `GET` | `/api/experimental/session/:sessionID/side/metadata` | `experimental.session.side.metadata` | For a `/btw` thread returns `{ data: { mainSessionID, agent?, model? } \| null }`; an ordinary session or fork returns `null` |

### Sending Prompts, Commands, Shell, and Reading Messages

| Method | Path | Operation ID | Key Parameters / Notes |
| --- | --- | --- | --- |
| `POST` | `/api/session/:sessionID/prompt` | `session.prompt` | body: `{ text, files?, agents?, skills?, id?, metadata?, delivery?: "steer" \| "queue", resume? }`; **returns immediately after enqueueing** `{ data: Session.Inbox.User }` |
| `POST` | `/api/session/:sessionID/command` | `session.command` | body: `{ name, text, files?, agents?, skills?, delivery? }`; invokes a registered slash command (`204`) |
| `POST` | `/api/session/:sessionID/shell` | `session.shell` | body: `{ command, id? }`; runs a single shell command in the session directory (`204`) |
| `POST` | `/api/session/:sessionID/synthetic` | `session.synthetic` | body: `{ text, description?, id?, metadata?, delivery?, resume? }`; injects a synthetic notification visible to the model |
| `GET` | `/api/session/:sessionID/message` | `session.message.list` | query: `limit` (`1`–`200`), `order` (`asc\|desc`), `cursor`, `type`; cursor-paginated read of delivered messages |
| `GET` | `/api/session/:sessionID/message/:messageID` | `session.message.get` | Reads a single message by ID |
| `GET` | `/api/session/:sessionID/context` | `session.context` | Reads active context messages since the most recent compaction |
| `GET` / `PATCH` / `DELETE` | `/api/session/:sessionID/inbox[/:inboxID]` | `session.inbox.*` | Inspects queued inbox messages not yet delivered to the model, toggles `steer`/`queue`, or cancels pending items |

::: warning ⚠️ `POST /api/session/:sessionID/prompt` Enqueues Asynchronously
Unlike the legacy `v1` synchronous `/session/:id/message` endpoint, `v2.6.4`'s `POST /api/session/:sessionID/prompt` writes the message to the inbox, triggers the Agent, and **returns immediately** without waiting for completion. To collect the final response, use one of two patterns:
1. Call the experimental wait endpoint `POST /api/experimental/session/:sessionID/wait` to block until the session becomes idle, then read `GET /api/session/:sessionID/message`;
2. Subscribe to the `GET /api/event` SSE stream to receive `session.text.delta` chunks and `session.execution.succeeded` / `failed` / `interrupted` terminal events in real time.
:::

### Revert and Experimental Session Extensions

Since `v2.5.1`, the legacy `/revert` and `/unrevert` endpoints have been upgraded to a more controllable three-stage state machine (stage → clear or commit), while wait, export, import, stats, and persistent event logs live under `/api/experimental/session/*`:

| Method | Path | Operation ID | Description |
| --- | --- | --- | --- |
| `POST` | `/api/session/:sessionID/revert/stage` | `session.revert.stage` | body: `{ messageID, files?: boolean }`; stages a revert boundary and optionally rolls back files (returns `409` if the session is running) |
| `DELETE` | `/api/session/:sessionID/revert` | `session.revert.clear` | Clears a staged revert and restores the previous state (`204`) |
| `POST` | `/api/session/:sessionID/revert/commit` | `session.revert.commit` | Permanently commits a staged revert (`204`) |
| `POST` | `/api/experimental/session/:sessionID/wait` | `experimental.session.wait` | Blocks until the session finishes executing; returns `204` immediately if already idle |
| `GET` | `/api/experimental/session/:sessionID/export` | `experimental.session.export` | query: `sanitize=true\|false`; exports the full session as JSON |
| `POST` | `/api/experimental/session/import` | `experimental.session.import` | body: `{ info, messages, location? }`; imports a session record (compatible with earlier export formats) |
| `GET` | `/api/experimental/session/stats` | `experimental.session.stats` | query: `from?`, `to?`, `project?`, `timezone?`, `tools?`; aggregates usage metrics and tool reliability stats |
| `GET` | `/api/experimental/session/:sessionID/log` | `experimental.session.log` | query: `after?` (sequence number), `follow=true\|false`; reads and optionally follows the session's persisted SSE event log |
| `GET` | `/api/experimental/session/:sessionID/asset` | `experimental.session.asset` | New in `v2.6`: paginates the media and documents in a session by `type` (`image` / `video` / `audio` / documents), `messageID`, and `cursor`; gated by the `session_asset` flag and returns `503` when it is off |

### End-to-End `curl` Walkthrough: Create Session → Prompt → Wait → Read Reply

```bash
BASE="http://127.0.0.1:4096"
AUTH="opencode:${OPENCODE_PASSWORD}"

# 1. Create a session
SESSION_ID=$(curl -sS -u "$AUTH" -X POST "$BASE/api/session" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "API Quick Inspection",
    "agent": "plan",
    "location": { "directory": "/path/to/my-project" }
  }' | jq -r '.data.id')

echo "Created session: $SESSION_ID"

# 2. Send a prompt (returns immediately after enqueueing)
curl -sS -u "$AUTH" -X POST "$BASE/api/session/$SESSION_ID/prompt" \
  -H "Content-Type: application/json" \
  -d '{ "text": "Summarize the directory structure of this project in 3 sentences." }' | jq .

# 3. Block until the session finishes executing (returns 204)
curl -sS -u "$AUTH" -X POST "$BASE/api/experimental/session/$SESSION_ID/wait"

# 4. Read the latest assistant message (filter type=assistant, descending order, limit 1)
curl -sS -u "$AUTH" \
  "$BASE/api/session/$SESSION_ID/message?type=assistant&order=desc&limit=1" | jq '.data[0]'
```

---

<AdInArticle />

## 3. Agent, Model, Skill, MCP, Config, and Command Discovery

All read and management endpoints below run through `LocationMiddleware` and accept either the `location[directory]` query parameter or the `x-opencode-directory` header to target a project directory:

| Domain | Methods & Paths | Operation ID | Description |
| --- | --- | --- | --- |
| Agent | `GET /api/agent`, `GET /api/agent/:agentID` | `agent.list`, `agent.get` | List all registered Agents or inspect a single Agent |
| Model | `GET /api/model`, `GET /api/model/default` | `model.list`, `model.default` | List available models (optional `types` query param, defaults to `chat`; `speech` was added in `v2.6`, alongside `transcription`, `image`, `video`, and others) or fetch the default model |
| Provider | `GET /api/provider`, `GET /api/provider/:providerID` | `provider.list`, `provider.get` | Inspect active AI providers and endpoint statuses |
| Skill | `GET /api/skill` | `skill.list` | List Skills registered for the directory (experimental file read: `GET /api/experimental/skill/:skillID/file/*`) |
| MCP | `GET /api/mcp`, `GET /api/mcp/resource` | `mcp.list`, `mcp.resource.catalog` | Inspect MCP server statuses and their exposed resource catalog |
| MCP Runtime | `PUT`/`DELETE /api/experimental/mcp/:server`, `POST .../connect`, `POST .../disconnect` | `experimental.mcp.*` | Dynamically add, remove, connect, or disconnect MCP servers at runtime |
| Config | `GET /api/config`, `GET /api/config/shell`, `PATCH /api/experimental/config` | `config.get`, `config.shells`, `experimental.config.update` | List configuration sources in precedence order, inspect available shells, or patch supported global config fields |
| Command | `GET /api/command` | `command.list` | List all registered slash commands in the current directory |
| Plugin | `GET /api/plugin`, `GET /api/plugin/gui?id=…`, `POST /api/plugin/check`, `POST /api/plugin/update` | `plugin.list`, `plugin.gui`, `plugin.check`, `plugin.update` | Inspect enabled plugins, check for updates, and update package plugins; `plugin.gui` returns the GUI plugin manifest descriptor (see below) |
| Integration / Credential | `GET /api/integration`, `POST /api/integration/:integrationID/connect/{key,oauth,external,command}`, `/api/credential` | `integration.*`, `credential.*` | Discover integration login methods and manage stored credentials |

### Fetch GUI plugin files with `plugin.gui` (v2.6.6) {#gui-bundle}

`GET /api/plugin/gui?id=…` requires an `id`. First call `GET /api/plugin` for the target project and select a plugin from `data[]` with `state.status` set to `active` and `features.gui` set to `true`. Use the same working directory for both requests. If no matching active GUI plugin exists there, the server returns `404 PluginNotFoundError`.

Since `v2.6.0`, `data` contains `directory`, `manifest`, `revision`, and `options` by default. Local Desktop reads files from `data.directory`. As of `v2.6.6`, Web and Desktop clients connected to a remote server can add `include=files` to receive a `data.files` array. Each entry contains a `path` relative to the folder containing `plugin.toml` and UTF-8 text in `content`.

This example reuses `BASE` and `AUTH` from above and assumes you are in the project root on the server machine. For a remote server, set `DIR` to the absolute project path on that server.

```bash
DIR=$(pwd)
curl -fsS -u "$AUTH" -G "$BASE/api/plugin" --data-urlencode "location[directory]=$DIR" \
  | jq -r '.data[] | select(.state.status == "active" and .features.gui == true) | .id'

# Replace my-plugin with an ID printed above
PLUGIN_ID="my-plugin"
curl -fsS -u "$AUTH" -G "$BASE/api/plugin/gui" \
  --data-urlencode "location[directory]=$DIR" --data-urlencode "id=$PLUGIN_ID" \
  --data-urlencode "include=files" \
  | jq '.data | {revision, filesError, paths: [.files[]?.path]}'
```

- **On a repeat request**, keep `include=files` and pass the `data.revision` from a successful file download as `revision`. It incorporates the file contents and differs from the descriptor-only revision. A match still returns `200` and the descriptor, omitting only `data.files` so the client can reuse its cache.
- **For missing files**, check `data.filesError` first. Each GUI plugin folder allows up to 512 files, 2 MiB per file and 16 MiB total. Exceeding any of these limits sets this field. The server scans from the root (depth 0) through depth 15. It skips deeper folders, symlinks pointing outside the folder, and non-UTF-8 files.

### `v2.6.4`: Weak `ETag` and `304 Not Modified` on Catalog Endpoints

Since `v2.6.4`, the eight JSON catalog endpoints listed below support `If-None-Match`. The server calculates the validator before compression, so gzip does not affect the `ETag`.

| Item | `v2.6.4` Rule |
| --- | --- |
| Endpoints covered | `GET` / `HEAD` on `/api/config`, `/api/config/shell`, `/api/model`, `/api/provider`, `/api/agent`, `/api/skill`, `/api/project`, `/api/location` |
| When it is generated | Status `200`, a JSON content type (`application/json` or `+json`), and a buffered body no larger than **2 MiB**; responses that already carry their own `ETag`, are already compressed, or declare `no-store` are left alone |
| Response headers | `ETag: W/"<base64url sha256>"` (a weak validator), `Cache-Control: no-cache`, `Vary: Accept-Encoding, Authorization, X-OpenCode-Directory` |
| Cache hit | The request carries `If-None-Match` and matches under RFC 9110 weak comparison (weak or strong syntax, `*`, and comma-separated lists are all accepted); a hit returns `304` with an empty body, echoes `ETag` / `Cache-Control` / `Vary` back as-is, and skips compression |
| Cross-origin | CORS exposes `ETag` and `Vary` through `Access-Control-Expose-Headers` so browser-side scripts can read them |
| Scope | The `ETag` follows the working directory: the same endpoint under a different `x-opencode-directory` yields a different validator |

```bash
BASE="http://127.0.0.1:4096"
AUTH="opencode:${OPENCODE_PASSWORD}"

# First request: save the response headers and extract the weak ETag from them
curl -sS -u "$AUTH" -D headers.txt -o /dev/null "$BASE/api/agent"
ETAG=$(grep -i '^etag:' headers.txt | cut -d' ' -f2 | tr -d '\r')

# Revisit with If-None-Match: 304 with no response body if nothing changed
curl -sS -u "$AUTH" -o /dev/null -w '%{http_code}\n' \
  -H "If-None-Match: $ETAG" "$BASE/api/agent"
# You should see: 304
```

The bandwidth-saving client pattern: store the response body and `ETag` the first time, send `If-None-Match` on every later request, keep using the local copy on `304`, and replace it only on `200`. The `v2.6.4` desktop app does exactly this itself (its native conditional-request cache holds up to 64 entries and 4 MiB in total), while OpenCode Web leaves the job to the browser's HTTP cache.

---

## 4. Permission Approvals and Forms API

When an Agent triggers a sensitive action that needs human confirmation (such as writing files or running commands) or asks the user a structured form question, clients close the loop through these endpoints:

| Method | Path | Operation ID | Description |
| --- | --- | --- | --- |
| `GET` | `/api/permission/request` | `permission.request.list` | List all pending permission requests for a working directory |
| `GET` | `/api/session/:sessionID/permission` | `session.permission.list` | List pending permission requests for a specific session |
| `GET` | `/api/session/:sessionID/permission/:requestID` | `session.permission.get` | Inspect a single pending permission request |
| `POST` | `/api/session/:sessionID/permission/:requestID/reply` | `session.permission.reply` | Reply to a permission request; body: `{ decision: "once" \| "always" \| "reject", message? }`, returns `204` |
| `GET` / `PATCH` / `DELETE` | `/api/permission/saved[/:id]` | `permission.saved.*` | List, update, or delete persisted allowlist rules |
| `GET` | `/api/form` | `form.list` | List pending interactive forms for a working directory |
| `GET` / `POST` | `/api/session/:sessionID/form` | `session.form.list` / `.create` | List or create session forms (replaces legacy `/question`) |
| `POST` | `/api/session/:sessionID/form/:formID/reply` | `session.form.reply` | Submit form answers (`204`) |
| `DELETE` | `/api/session/:sessionID/form/:formID` | `session.form.cancel` | Cancel a pending form with optional `?message=...` reason (`204`) |

**Example: Approve a pending permission request** (note that the field name is `decision`, not legacy `response` or `reply`):

```bash
curl -sS -u "opencode:${OPENCODE_PASSWORD}" \
  -X POST "http://127.0.0.1:4096/api/session/${SESSION_ID}/permission/${REQUEST_ID}/reply" \
  -H "Content-Type: application/json" \
  -d '{ "decision": "once" }'
```

---

## 5. Files, VCS, Worktree, Shell, and PTY API

| Domain | Core Endpoints | Description |
| --- | --- | --- |
| FileSystem | `GET /api/fs/list`, `GET /api/fs/find`, `GET /api/fs/read/*` | List directories, fuzzy-find files, and stream file contents (supports `ETag`, `Last-Modified`, and single-range `Range`); experimental write/watch live at `/api/experimental/fs/{write,watch}` |
| Version Control (VCS) | `GET /api/vcs`, `/api/vcs/status`, `/api/vcs/branch`, `/api/vcs/diff`, `/api/vcs/base`, `POST /api/vcs/init` | Query branches, working-tree status, diffs (`mode=working\|branch\|committed`), and initialize repositories |
| Worktree | `GET` / `POST` / `DELETE /api/worktree`, `POST /api/worktree/refresh` | Manage project-level Git worktrees (see [5.25 Git Worktree](/en/5-advanced/25-git-worktree)) |
| Shell | `GET /POST /api/shell`, `GET /api/shell/:id/output`, `DELETE /api/shell/:id` | Run non-interactive commands in a target directory and page through combined output by byte cursor |
| PTY Terminal | `GET` / `POST /api/pty`, `POST /api/pty/:ptyID/connect-token`, `GET /api/pty/:ptyID/connect` | Create pseudo-terminals; before opening a browser WebSocket, call `connect-token` with `x-opencode-ticket: 1` to obtain a one-time `?ticket=...` |
| Persistent Terminal | `GET /api/experimental/persistent-pty/:ptyID/connect` | Since `v2.6`, the server sends a `{"type":"keepalive"}` text message every 20 seconds while the connection is idle, preventing reverse proxies from dropping quiet terminals on read timeout |
| Blob Object Storage | `GET` / `POST /api/experimental/blob`, `GET .../:blobID/content`, `PATCH` / `DELETE .../:blobID` | Binary storage for session media and generated videos; since `v2.6`, `DELETE` returns `409 Conflict` while the Blob is still referenced by a session |
| Project / WebSearch | `GET /api/project`, `PATCH /api/project/:projectID`, `GET /api/websearch/provider`, `POST /api/websearch` | Manage the project registry and invoke web search providers |

---

## 6. SSE Event Stream and Plugin RPC

### Global Event Stream: `GET /api/event`

`GET /api/event` (Operation ID: `event.subscribe`) streams native bus events and plugin RPC events across all working directories.

- **Filter by event type**: Pass repeated `types` query parameters to subscribe only to events you care about (for example, `?types=permission.asked&types=session.execution.succeeded`); omit `types` to receive all events.
- **Initial frame and wire format**: Immediately upon connecting, the server sends a `server.connected` event carrying a random `data.stream` ID. Every event is emitted as a standard `data: <JSON>\n\n` SSE frame with the event name in the JSON object's `type` field (no separate `event:` line is sent).
- **Keepalive heartbeats and buffering headers**: The server sends a `: heartbeat\n\n` comment every 15 seconds and sets `Cache-Control: no-cache, no-transform` and `X-Accel-Buffering: no` by default.
- **gzip compression (since `v2.6.4`)**: When the client lists `gzip` **explicitly** in `Accept-Encoding` (`*` on its own, `br` only, or `gzip;q=0` don't count), the event stream is transmitted gzip-compressed (`Content-Encoding: gzip`) and every frame is flushed immediately—events are never buffered to pad out a compression block; `Vary: Accept-Encoding` and `Cache-Control: no-transform` are kept as usual. Clients that don't declare gzip still receive an uncompressed text stream.
- **Ephemeral delivery contract (Important)**: Each subscriber has an in-memory buffer of `4096` events; slow consumers overflow and disconnect, and events missed while disconnected are **not** replayed. If you need replayable, persisted events for a single session, use `GET /api/experimental/session/:sessionID/log?after=<seq>&follow=true` instead.

```bash
# Subscribe only to permission requests and session execution completion events
curl -N -u "opencode:${OPENCODE_PASSWORD}" \
  "http://127.0.0.1:4096/api/event?types=permission.asked&types=session.execution.succeeded"
```

Example stream output:

```text
data: {"id":"evt_01...","type":"server.connected","data":{"stream":"550e8400-..."}}

: heartbeat

data: {"id":"evt_01...","type":"permission.asked","data":{"id":"per_01...","sessionID":"ses_01...","action":"bash","resources":["npm test"]}}
```

The `curl -N` command above sends no `Accept-Encoding` by default, so it still receives plain-text frames; add `--compressed` to have curl decompress the stream as it arrives.

::: tip 💡 Two `v2.6.4` Connection-Layer Improvements
- **Longer keep-alive**: The idle HTTP connection timeout rises from 5 seconds to **60 seconds** (request-header timeout: 65 seconds), and responses carry `Connection: keep-alive` and `Keep-Alive: timeout=60`. Bun and Node both default to 5 seconds, so connections passing through a relay or TLS used to re-handshake constantly; now that scripts can reuse connections (a single HTTP client with keep-alive enabled), most reconnects disappear.
- **Real-time streams can be compressed too**: `/api/event`'s `no-transform` used to make the generic compression middleware skip it; `v2.6.4` instead compresses each frame individually with `Z_SYNC_FLUSH` when the client explicitly asks for gzip (see the source comments), saving bandwidth without buffering events.
:::

Common high-frequency event types:

| `type` | When It Fires |
| --- | --- |
| `server.connected` | First event on a new SSE connection; carries the `stream` ID |
| `session.created` / `session.deleted` / `session.forked` | A session is created, deleted, or forked |
| `session.execution.started` / `succeeded` / `failed` / `interrupted` | Session execution begins or reaches a terminal state |
| `session.text.delta` / `session.reasoning.delta` | Incremental text or reasoning output chunks |
| `session.tool.called` / `session.tool.success` / `session.tool.failed` | A tool invocation starts, succeeds, or fails |
| `permission.asked` / `permission.replied` | A permission request is raised or answered |
| `experimental.job.updated` | A background Job (script, image generation, video generation, etc.) changes status or progress |
| `rpc.<event-name>` | Custom events emitted by plugins via RPC |

### Plugin RPC: `POST /api/rpc/:rpcID/:method`

If the server has loaded plugins that register custom RPC handlers, external clients can invoke those methods through a single uniform endpoint:

```bash
curl -sS -u "opencode:${OPENCODE_PASSWORD}" \
  -X POST "http://127.0.0.1:4096/api/rpc/my-plugin/ping" \
  -H "Content-Type: application/json" \
  -H "x-opencode-directory: /path/to/my-project" \
  -d '{ "input": { "echo": "hello" } }'

# Successful response:
# {"output": ...}
```

Plugin business errors return HTTP `400` (`_tag: "RpcError"`), while internal plugin exceptions or output validation failures return HTTP `500` (`_tag: "RpcInternalError"`).

### New in v2.6: Experimental Speech Synthesis and Transcription (`v2.6.4` Extends Transcription)

`v2.6` adds two endpoints to the stateless generation group. Both resolve models and credentials from the server's **base configuration** (the global config directory), so they are unaffected by `x-opencode-directory`, and `model` is required (unlike `/generate/text`). Start by looking up the available models:

```bash
# List speech synthesis / transcription models
opencode api get "/api/model?types=speech"
opencode api get "/api/model?types=transcription"
```

**Speech synthesis `POST /api/experimental/generate/speech`** (Operation ID: `experimental.generate.speech`)

| Field | Required | Description |
| --- | --- | --- |
| `model` | Yes | `{ providerID, id, variant? }`, a model of type `speech` (the official `v2.6` changelog lists xAI and OpenCode as the providers) |
| `text` | Yes | The text to read aloud; supports inline emotion tags such as `[laughs]` |
| `voice` | No | The provider's voice name or voice ID |
| `format` | No | `mp3` (default), `wav`, `pcm`, `opus`, `aac`, `flac` |
| `speed` | No | Speech rate; `1` is normal |
| `language` / `instructions` | No | Language (e.g. `en`) and instructions describing how the text should be read (available on models that support instructions) |

```bash
BASE="http://127.0.0.1:4096"
AUTH="opencode:${OPENCODE_PASSWORD}"

# On success, streams the audio bytes directly; Content-Type depends on the format (audio/mpeg for mp3), with Cache-Control: no-store
curl -sS -u "$AUTH" -X POST "$BASE/api/experimental/generate/speech" \
  -H "Content-Type: application/json" \
  -d '{
    "model": { "providerID": "<providerID>", "id": "<speech-model-id>" },
    "text": "Hello, this is an OpenCode speech synthesis test.",
    "format": "mp3"
  }' --output speech.mp3
```

**Speech transcription `POST /api/experimental/generate/transcription`** (Operation ID: `experimental.generate.transcription`)

| Field | Required | Description |
| --- | --- | --- |
| `model` | Yes | `{ providerID, id, variant? }`, a model of type `transcription`; since `v2.6.4` it can also be a chat model with audio input (`variant` is allowed here too) |
| `audio` | Yes | `{ data: <base64>, mime, name? }`, e.g. `audio/wav`, `audio/mpeg`, `audio/webm`; `mime` must be `audio/…` |
| `images` | No | New in `v2.6.4`: an array of `[{ data: <base64>, mime }]` (`mime` must be `image/…`) that supplies visual context for the transcription; returns `400` outright if the model doesn't accept image input (field `images`) |
| `language` | No | The audio language (e.g. `en`); auto-detected by the model when omitted |
| `prompt` | No | Context that helps recognition, such as names or terminology |
| `timestamps` | No | `segment` or `word`, returning segment-level or per-word timestamps; only dedicated transcription models support it—passing it on the chat-model path returns `400` (field `timestamps`) |

```bash
# Inline the audio as base64; returns { data: { text, language?, duration?, segments?, words?, cost?, tokens? } }
curl -sS -u "$AUTH" -X POST "$BASE/api/experimental/generate/transcription" \
  -H "Content-Type: application/json" \
  -d '{
    "model": { "providerID": "<providerID>", "id": "<transcription-model-id>" },
    "audio": { "data": "<base64 audio>", "mime": "audio/wav" },
    "language": "zh",
    "timestamps": "segment"
  }' | jq .
```

**The `v2.6.4` extension: three kinds of models can transcribe**

| Model | How the Source Code Detects It | `timestamps` | `images` |
| --- | --- | --- | --- |
| Dedicated transcription model | Type is `transcription`, and the implementation package is `@opencode/ai/protocols/*` or ends with `/transcriptions` | Supported (errors outright if the model lacks it) | Not supported (`400`) |
| Transcription model routed through `chat-completions` | Type is `transcription`, but the implementation package is neither of the above | Not supported (`400`) | Not supported (`400`) |
| Chat model with audio input | Not a transcription model, but enabled and declared to accept audio input | Not supported (`400`) | Allowed if the model also supports image input |

The first thing an incoming request hits is upfront validation: the audio data must not be empty, `audio.mime` must be `audio/…`, and image data must not be empty—anything else returns `InvalidRequestError` (`400`) immediately. On the chat-model path the server adds a system prompt saying "transcribe verbatim only; do not answer any questions in the audio"; if the provider finishes with `content-filter`, the endpoint returns `ProviderRequestError` (with `reason` set to `content_filter`) and does not make another request.

```bash
# v2.6.4: transcribe with an audio-capable chat model, pass a variant, and attach a screenshot as visual context
curl -sS -u "$AUTH" -X POST "$BASE/api/experimental/generate/transcription" \
  -H "Content-Type: application/json" \
  -d '{
    "model": { "providerID": "<providerID>", "id": "<chat-model-id>", "variant": "<variant-id>" },
    "audio": { "data": "<base64 audio>", "mime": "audio/webm" },
    "images": [{ "data": "<base64 image>", "mime": "image/png" }],
    "prompt": "The recording mentions Fjord and Lumen"
  }' | jq .
```

Both endpoints are stateless: the server stores no audio or text. They are experimental and carry no cross-minor-version compatibility guarantee.

### Other Experimental Endpoints at a Glance

`/api/experimental/*` and `/api/debug/*` expose several advanced experimental endpoints (without cross-minor compatibility guarantees):

- **Stateless generation**: `POST /api/experimental/generate/text`, `POST /api/experimental/generate/image`, `POST /api/experimental/generate/video` (plus `GET .../video/:id`), and `POST /api/experimental/generate/decisions` (see [5.10c SDK V2](/en/5-advanced/10c-sdk-v2) for detailed examples)
- **Automations and background jobs**: `/api/experimental/automation/*` (`v2.6` adds `PATCH /api/experimental/automation/:automationID` for in-place edits that keep the ID and run state), `/api/experimental/job/*` (including `POST /api/experimental/job/:id/cancel`)
- **Interactive Artifacts and persistent PTYs**: `/api/experimental/artifacts/*`, `/api/experimental/persistent-pty/*`
- **Feature flags, usage limits, and diagnostics**: `GET /api/experimental/flag`, `GET /api/experimental/usage/limits`, `POST /api/debug/heap-dump`, `GET`/`DELETE /api/debug/location`

---

## 7. Calling APIs Directly from the CLI with `opencode api`

For everyday debugging or lightweight shell scripts, you **don't need to assemble `curl -u` credentials and server URLs by hand**. OpenCode `v2.6.4` includes the `opencode api` subcommand, which discovers your local background service automatically (or targets a remote server via `--server <url>`) and injects authentication headers for you.

### Two Invocation Syntaxes

```bash
# Style 1: HTTP method + path (curl-like, most direct)
opencode api get /api/info
opencode api get /api/experimental/flag
opencode api post /api/session -d '{"title":"Quick test"}'
opencode api patch /api/session/ses_01... -d '{"title":"Updated title"}'

# Style 2: OpenAPI Operation ID + --param (reads /openapi.json to resolve path and query params)
opencode api server.info
opencode api session.get --param sessionID=ses_01...
opencode api agent.list --param 'location[directory]=/path/to/my-project'
```

### All Options and Behavior Details

| Option | Short | Description |
| --- | --- | --- |
| `<operation \| method path>` | — | Either a single OpenAPI `operationId`, or a method + path pair such as `get /api/...` |
| `--data <body>` | `-d` | Request payload; automatically sets `Content-Type` to `application/json` unless overridden via `-H` |
| `--header <name:value>` | `-H` | Add custom request headers (up to 100), e.g., `-H "x-opencode-directory:/path/to/app"` |
| `--param <key=value>` | — | Used with `operationId` only: fills path placeholders first (errors if a required path parameter is missing), then turns remaining pairs into query parameters |
| `--server <url>` / `--standalone` | — | Target a specific remote server, or spin up an ephemeral private server |

Handy tips:

- **Debug SSE streams directly**: `opencode api` flushes chunks to stdout as they arrive and cancels reading immediately when the downstream pipe closes, so you can safely inspect just the initial frame:
  ```bash
  opencode api get /api/event | head -1
  ```
- **Script-friendly error handling**: On any non-2xx response, the CLI prints the response body, writes `HTTP <status> <statusText>` to stderr, and exits with status `1`—ideal for CI scripts running under `set -e`.
- **No trailing newline when stdout is not a TTY (since `v2.7.0`)**: The CLI only appends a newline when the body does not end in `\\n` **and** stdout is a terminal. Redirected to a file or piped, the body is written byte for byte, so `opencode api get "/api/fs/read?path=..." > a.png` downloads binary data without an extra byte and downstream tools such as `jq` or `sha256sum` never see a stray newline ([#75796](https://github.com/anomalyco/opencode/pull/75796)).

---

## Choosing the Right Interface: HTTP API vs SDK V2 vs CLI Automation

Once you know the server contract, you don't always have to write raw `fetch` or `curl` calls. Pick the least-effort entry point for your kind of integration:

| Your Use Case | Recommended Entry Point | Learn More |
| --- | --- | --- |
| One-off scripts, Git hooks, CI/CD pipelines | `opencode run --format json` / `opencode api` | [5.24 CLI Automation](/en/5-advanced/24-cli-automation) |
| TypeScript / JavaScript app talking to a remote server | `@opencode/client` (auto-generated from `/api/*`, zero Effect dependencies) | [5.10c SDK V2](/en/5-advanced/10c-sdk-v2) |
| In-process zero-port embedding in Node, Bun, or Cloudflare DO | `@opencode/sdk` (runs the full route graph in-process) | [5.10c SDK V2](/en/5-advanced/10c-sdk-v2) |
| Python, Go, Rust, or third-party gateway integrations | `/api/*` + generate a client from `GET /openapi.json` | This lesson + `/openapi.json` |

---

## Checkpoint ✅

- [ ] Fetch the OpenAPI spec with `opencode api get /openapi.json` or `curl` with Basic Auth
- [ ] Redeem a pairing code for a token with `Accept: application/json` and reach `/api/info` with `Authorization: Basic`
- [ ] Tell when to use the `location[directory]` query, the `x-opencode-directory` header, and `location.directory` inside `POST /api/session`
- [ ] Run the full `curl` loop: create session → enqueue `prompt` → `experimental/session/:sessionID/wait` → read `message`
- [ ] Know that permission approvals use `POST /api/session/:sessionID/permission/:requestID/reply` with the `decision` field
- [ ] Verify SSE connectivity with `opencode api get /api/event | head -1`
- [ ] Know the three small `v2.6` changes: persistent terminals send a keepalive every 20 seconds, deleting a referenced Blob returns `409`, and `plugin.gui` returns local paths
- [ ] Use `If-None-Match` to get a `304` from catalog endpoints when nothing has changed, and know that the SSE stream is compressed when `gzip` is explicitly requested

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Requesting `/doc` returns HTML instead of Swagger UI | `/doc` was removed; non-`/api/*` paths fall back to the Web UI | Use `GET /openapi.json` to retrieve the OpenAPI 3.1 spec |
| Calling `/session`, `/event`, or `/global/health` returns 404 or Web HTML | Legacy `v1` paths were removed | Switch to `/api/session`, `/api/event`, and `/api/info` |
| Scripts carrying the old `opencode_session` cookie all get `401` after upgrading | Since `v2.6`, the server no longer accepts the pairing cookie | Switch to `Authorization: Basic` with username `opencode`; use the pairing token as the password |
| A script requests the pairing link but gets `302` to `/#pair=...` and no token | The request's `Accept` header contains `text/html`, so it is treated as a browser | Request again with `-H "Accept: application/json"` |
| `401` even though the password is correct, because the username is wrong or empty | Since `v2.6`, the username is strictly validated against `config.username` | Always write `opencode:<password-or-token>` |
| `POST /api/session/:sessionID/prompt` returns immediately with no AI reply yet | `prompt` enqueues asynchronously and does not block for completion | Call `POST /api/experimental/session/:sessionID/wait` or subscribe to `GET /api/event`, then read `GET /api/session/:sessionID/message` |
| Permission reply fails with `400` validation error | Used legacy field name `response` / `reply` or an old path | Call `POST /api/session/:sessionID/permission/:requestID/reply` with body `{ "decision": "once" \| "always" \| "reject" }` |
| `/api/agent` or `/api/fs/list` returns data for the wrong directory | No directory was specified, so the server fell back to `process.cwd()` | Send the `x-opencode-directory` header or `location[directory]` query parameter |
| SSE stream disconnects after running for a while | Slow consumer exceeded the `4096`-event buffer, or a reverse proxy buffered/timed out the stream | Consume events asynchronously with reconnect logic, disable proxy buffering and extend timeouts, or use `/api/experimental/session/:sessionID/log` for per-session replay |
| Terminals behind a reverse proxy drop after idling for a while | The proxy closes the data-less WebSocket on read timeout | Upgrade to `v2.6` or later (sends a `keepalive` frame every 20 seconds while idle), or raise the proxy's read timeout |
| `DELETE /api/experimental/blob/:blobID` returns `409 Conflict` | The Blob is still referenced by a session, so the server refuses to delete it | Delete or clean up the session content referencing it first, then retry |
| `generate/speech` or `generate/transcription` reports that the model doesn't exist | `model` is required on both endpoints, and only models of type `speech` / `transcription` are accepted | Look up the real ID with `/api/model?types=speech` (or `transcription`) before calling |
| Desktop GUI plugins fail to load after `v2.6` | `plugin.gui` no longer returns `code`; old Electron / legacy GUI plugins must migrate to Psychoscript | Convert the plugin to `plugin.toml` + `.js` per the official guide, or wait for the plugin author to update |
| `opencode api session.get` fails with `Missing path parameter: sessionID` | Required path placeholder omitted when invoking by `operationId` | Add `--param sessionID=ses_...` |
| Requesting `/api/model` with `If-None-Match` returns `304` but no data | By convention, `304` has no response body—this is the normal result of a cache hit | Keep using the previously cached body; drop `If-None-Match` when you need fresh data |
| The SSE stream output is a pile of gibberish | The client explicitly requested `gzip`, so the server compressed the event stream per the new `v2.6.4` behavior | Use an SSE-capable client that decompresses automatically; add `--compressed` when debugging with `curl` |
| A browser script can't read the `ETag` response header | CORS doesn't expose custom headers by default | Since `v2.6.4`, CORS exposes `ETag` and `Vary`; confirm the server has been upgraded and the request carries an allowed cross-origin origin |
| Transcription endpoint reports `does not support image context` or `does not support ... timestamps` | `images` or `timestamps` was passed to a model that doesn't support it | Only pass `timestamps` to dedicated transcription models; only pass `images` to chat models that also support image input |
| Transcription endpoint reports `is a chat model without audio input, not a transcription model` | A chat model without audio input was used as a transcription model | Switch to a chat model that declares audio input, or use a model of type `transcription` |

---

## Lesson Summary

You learned:

1. The main HTTP endpoints under `/api/*` and the OpenAPI 3.1 specification at `GET /openapi.json`
2. **Auth and directory scoping**: Basic Auth uses the fixed username `opencode` (`auth_token` is also supported); since `v2.6`, pairing no longer issues a cookie—instead you redeem a token with `Accept: application/json` and send it via Basic Auth; location-scoped routes check `location[directory]` first, then `x-opencode-directory`
3. **Core endpoint workflows**: Sessions (async `prompt` + `wait` + cursor-paginated `message` + three-stage `revert`), permissions (`decision`), forms, capability catalogs (Agent/Model/Skill/MCP/Config), and plugin RPC
4. **`v2.6` server updates**: 20-second keepalives on persistent terminal WebSockets, `409` on Blob deletion, conditional file downloads via `plugin.gui` in `v2.6.6`, and the experimental speech synthesis/transcription endpoints (`v2.6.4` transcription supports audio-capable chat models, `model.variant`, and optional `images`)
5. **Event streams and CLI debugging**: Subscribing to `GET /api/event` for live SSE updates (15-second heartbeats, 4096-event queue limit), and using `opencode api` to skip manual auth header assembly
6. **`v2.6.4` connection layer and caching**: HTTP keep-alive raised from 5 seconds to 60 seconds (request-header timeout 65 seconds); per-frame gzip on `/api/event` when the client explicitly asks for it; `GET` / `HEAD` on the 8 JSON catalog endpoints carry a weak `ETag`, and an `If-None-Match` hit returns `304` (2 MiB cap, CORS exposes `ETag` / `Vary`)

---

## Related Resources

- [5.9a Remote Mode Basics](/en/5-advanced/09a-remote-basics) - Server startup, background service, cookie-free remote pairing, and secure networking
- [5.10c SDK V2](/en/5-advanced/10c-sdk-v2) - Complete guide to `@opencode/client`, `@opencode/sdk`, and `@opencode/ai`
- [5.24 CLI Automation](/en/5-advanced/24-cli-automation) - `opencode run`, `opencode api`, and CI/CD integration
- [CLI Command Reference](/en/appendix/cli) - Complete CLI flags and environment variables

---

## Next Lesson Preview

> Up next, jump straight into **[5.10c SDK V2: Inside the OpenCode v2 Programmatic Ecosystem](/en/5-advanced/10c-sdk-v2)** (if you are maintaining a legacy v1 project, see [5.10a SDK Basics](/en/5-advanced/10a-sdk-basics)).
>
> You'll learn:
> - How responsibilities split across `@opencode/sdk` (in-process embedding), `@opencode/client` (remote HTTP), and `@opencode/ai` (direct model calls)
> - Strongly typed session, permission, and SSE subscription workflows
> - Using the experimental image generation, speech synthesis, and decisions generation APIs

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.6.4` (commit `a448ad5c1c124f63b3395a2099a9f19269282247`). The GUI plugin API was checked against `v2.6.6`.

| Feature | File Path | Lines |
| --- | --- | --- |
| OpenAPI `/openapi.json` route and server router assembly | [`packages/server/src/routes.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/routes.ts#L260-L285) | 260-285 |
| Complete HTTP API group registry | [`packages/protocol/src/api.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/api.ts#L169-L211) | 169-211 |
| Basic Auth, `auth_token`, and the non-browser challenge header (no cookie reads since `v2.6`) | [`packages/server/src/middleware/authorization.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/middleware/authorization.ts#L56-L147) | 20-21, 56-83, 96-147 |
| Strict `config.username` validation and pairing token signing and verification | [`packages/server/src/auth.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/auth.ts#L43-L65) | 43-65 |
| URL sensitive query parameter redaction (`auth_token`, `ticket`) | [`packages/server/src/request-tracing.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/request-tracing.ts#L11-L15) | 11-15 |
| Working directory resolution precedence (`location[directory]` > `x-opencode-directory` > `cwd`) | [`packages/server/src/location.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/location.ts#L73-L86) | 73-86 |
| Middleware resolving session working directory by `sessionID` | [`packages/server/src/middleware/session-location.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/middleware/session-location.ts#L16-L30) | 16-30 |
| Server (`/api/info`, `/api/pair`, `/auth/connect/:code`) contract | [`packages/protocol/src/groups/server.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/server.ts#L43-L81) | 43-81 |
| `/auth/connect/:code` handling: `302` to `/#pair=<code>` for browsers, `{ token }` for APIs | [`packages/server/src/handlers/server.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/handlers/server.ts#L24-L58) | 24-58 |
| Location (`/api/location`, `/api/location/reload`) contract (`v2.7.0`, `location.scratch` removed) | [`packages/protocol/src/groups/location.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/protocol/src/groups/location.ts#L37-L67) | 37-67 |
| The three `/btw` side-thread endpoints (`side.create` / `side.list` / `side.metadata`) (`v2.7.0`) | [`packages/protocol/src/groups/session.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/protocol/src/groups/session.ts#L319-L371) / [`packages/server/src/handlers/session.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/server/src/handlers/session.ts#L277-L311) | 319-371 / 277-311 |
| `opencode api` skips the trailing newline when stdout is not a TTY (`v2.7.0`) | [`packages/cli/src/commands/handlers/api.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/cli/src/commands/handlers/api.ts#L43-L73) | 43-73 |
| Full Session routes (list, create, Prompt, Command, Fork, Revert, Wait, Export/Import, Asset, Form) | [`packages/protocol/src/groups/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/session.ts#L145-L1015) | 145-1015 (`session.asset`: 626-668) |
| Cursor-paginated session message routes | [`packages/protocol/src/groups/message.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/message.ts#L23-L124) | 23-124 |
| Prompt input schema (`text`, `files`, `agents`, `skills`) | [`packages/schema/src/prompt-input.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/prompt-input.ts#L9-L33) | 9-33 |
| Permission requests, approval reply (`decision`), and saved rules routes | [`packages/protocol/src/groups/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/permission.ts#L18-L164) | 18-164 |
| `Permission.Reply` enum (`once`/`always`/`reject`) | [`packages/schema/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/permission.ts#L42-L43) | 42-43 |
| Agent / Model / Provider / Skill / MCP / Config / Command routes | [`packages/protocol/src/groups/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/agent.ts#L8-L39) | 8-39 (plus sibling `model.ts`, `provider.ts`, `skill.ts`, `mcp.ts`, `config.ts`, `command.ts`) |
| `plugin.list` and `plugin.gui` parameters | [`packages/protocol/src/groups/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/protocol/src/groups/plugin.ts#L11-L44) | 11-44 |
| `{ location, data }` response envelope | [`packages/schema/src/location.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/schema/src/location.ts#L34-L36) | 34-36 |
| GUI files, descriptors, and plugin state | [`packages/schema/src/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/schema/src/plugin.ts#L33-L71) | 33-71 |
| `plugin.gui` handler and `PluginNotFoundError` | [`packages/server/src/handlers/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/server/src/handlers/plugin.ts#L16-L29) | 16-29 |
| `include=files` and conditional `revision` | [`packages/core/src/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/plugin.ts#L55-L72) | 55-72 |
| GUI file selection and size limits | [`packages/core/src/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/plugin.ts#L318-L417) | 318-417 |
| FileSystem (`/api/fs/*`) and VCS / Worktree / PTY / Shell routes | [`packages/protocol/src/groups/fs.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/fs.ts#L35-L138) | 35-138 (plus sibling `vcs.ts`, `worktree.ts`, `pty.ts`, `shell.ts`) |
| Persistent terminal WebSocket 20-second keepalive frame | [`packages/server/src/handlers/persistent-pty.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/handlers/persistent-pty.ts#L310-L333) | 310-333; [`pty-socket.ts:7-27`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/handlers/pty-socket.ts#L7-L27) |
| Blob deletion returning `409 Conflict` while referenced by a session | [`packages/protocol/src/groups/blob.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/blob.ts#L121-L131) | 121-131; [`handlers/blob.ts:103-113`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/handlers/blob.ts#L103-L113) |
| Experimental speech synthesis and transcription contract (`v2.6.4` updated the transcription endpoint description) | [`packages/protocol/src/groups/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/generate.ts#L73-L103) | 73-103 |
| Speech synthesis (streaming audio) and transcription handlers | [`packages/server/src/handlers/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/handlers/generate.ts#L66-L85) | 66-85; [`30-35`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/handlers/generate.ts#L30-L35) |
| `SpeechRequest` / `TranscriptionRequest` / `TranscriptionResult` schema (transcription requests gain an optional `images` in `v2.6.4`) | [`packages/schema/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/generate.ts#L172-L242) | 172-242 |
| `v2.6.4` chat-model transcription path `transcribeWithLanguageModel` (`timestamps` / `images` validation, system prompt, `content-filter` error) | [`packages/core/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/generate.ts#L304-L400) | 304-400 |
| `transcription` entry point: upfront audio / image validation and the three-way model dispatch | [`packages/core/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/generate.ts#L402-L470) | 402-470 |
| Model resolution and audio format mapping `speechTypes` for speech synthesis | [`packages/core/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/generate.ts#L472-L506) / [`L78-L85`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/generate.ts#L78-L85) | 472-506, 78-85 |
| `Model.supportsAudio()` / `Model.supportsImage()` (capability checks on the transcription path) | [`packages/core/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/model.ts#L430-L436) | 430-436 |
| SSE event stream (`/api/event`) contract, 15-second heartbeat, `no-cache, no-transform`, and 4096 queue cap | [`packages/protocol/src/groups/event.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/event.ts#L63-L83) | 63-83; [`handlers/event.ts:8-43`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/handlers/event.ts#L8-L43); [`event-feed.ts:8-70`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/event-feed.ts#L8-L70) |
| Per-frame gzip on `/api/event`: `acceptsExplicitGzip()` and the `compressEventStream` middleware (source comments cite `Z_SYNC_FLUSH`) | [`packages/server/src/process.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/process.ts#L58-L116) | 58-116 |
| HTTP keep-alive of 60 seconds and request-header timeout of 65 seconds (`server.keepAliveTimeout` / `server.headersTimeout`) | [`packages/server/src/process.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/process.ts#L257-L274) | 257-274 |
| Middleware mount order: `compressEventStream` → `etagMiddleware` → `compression()` → `cors({ exposedHeaders: ["etag", "vary"] })` | [`packages/server/src/process.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/process.ts#L151-L165) | 151-165 |
| Weak `ETag` / `304` for JSON catalog endpoints: `CACHEABLE_PATHS` (8 endpoints), `MAX_ETAG_BYTES = 2 MiB`, `Vary` merging, and `If-None-Match` weak comparison | [`packages/server/src/middleware/etag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/middleware/etag.ts#L5-L18) / [`L37-L60`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/middleware/etag.ts#L37-L60) / [`L80-L115`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/middleware/etag.ts#L80-L115) | 5-18, 37-60, 80-115 |
| ETag behavior tests: weak matching, `HEAD`, skip conditions, directory isolation, validator stability across gzip, CORS exposed headers | [`packages/server/test/etag.test.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/test/etag.test.ts#L27-L116) / [`L118-L207`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/test/etag.test.ts#L118-L207) | 27-116, 118-207 |
| SSE gzip assertions (compress only on explicit `gzip`, `no-transform` preserved) and the `Keep-Alive: timeout=60` test | [`packages/server/test/process.test.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/test/process.test.ts#L94-L149) / [`L371-L410`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/test/process.test.ts#L371-L410) | 94-149, 371-410 |
| Desktop native conditional-request cache (`MAX_ENTRIES = 64`, `MAX_TOTAL_BYTES = 4 << 20`) | [`packages/desktop/crates/opencode-kit/src/client/etag_cache.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-kit/src/client/etag_cache.rs#L14-L15) | 14-15 |
| `v2.6.4` changelog: transcription endpoint extension, keep-alive, SSE gzip, catalog endpoint `ETag` | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L22-L25) | 22-25 |
| Plugin RPC (`/api/rpc/:rpcID/:method`) contract and handler | [`packages/protocol/src/groups/rpc.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/rpc.ts#L12-L30) | 12-30; [`handlers/rpc.ts:7-31`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/server/src/handlers/rpc.ts#L7-L31) |
| `opencode api` CLI command definition and request parsing / streaming output implementation | [`packages/cli/src/commands/handlers/api.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/handlers/api.ts#L18-L106) | 18-106; [`commands.ts:133-149`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/commands.ts#L133-L149) |
| Standard HTTP error type definitions | [`packages/protocol/src/errors.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/errors.ts#L5-L120) | 5-120 |

**Key Constants and Functions**:
- `AUTH_TOKEN_QUERY = "auth_token"`: Name of the URL query parameter used for authentication
- `WWW_AUTHENTICATE = 'Basic realm="Secure Area"'`: The challenge header, sent only to non-browser clients and page navigations
- `requestRef()`: Resolves working directory by `location[directory]` > `x-opencode-directory` > `process.cwd()`
- `EventFeed.SubscriberCapacity = 4_096`: In-memory buffer cap for a single SSE subscriber
- `EventFeed.frame()`: Encodes an event as a `data: <JSON>\n\n` SSE frame
- `keepalive: { frame: '{"type":"keepalive"}', interval: "20 seconds" }`: WebSocket keepalive sent while a persistent terminal is idle
- `resolveOperation()` / `rawRequest()`: `opencode api` entry points that resolve the two request forms, `operationId` and `method path`
- `MAX_ETAG_BYTES = 2 * 1024 * 1024`: Size cap (2 MiB) for JSON catalog response bodies eligible for weak `ETag` / `304`
- `CACHEABLE_PATHS`: The 8 catalog endpoints that carry a weak `ETag` (`/api/config`, `/api/config/shell`, `/api/model`, `/api/provider`, `/api/agent`, `/api/skill`, `/api/project`, `/api/location`)
- `VARY_HEADERS = ["Accept-Encoding", "Authorization", "X-OpenCode-Directory"]`: The three request headers merged into `Vary` on catalog endpoint responses
- `server.keepAliveTimeout = 60_000` / `server.headersTimeout = 65_000`: The `v2.6.4` HTTP idle-connection and request-header timeouts
- `acceptsExplicitGzip()` / `compressEventStream`: Compress `/api/event` only when the client explicitly lists `gzip` (q greater than 0)
- `transcribeWithLanguageModel()`: The `v2.6.4` chat-model transcription path, responsible for `timestamps` / `images` validation, the system prompt, and the `content-filter` error

</details>
