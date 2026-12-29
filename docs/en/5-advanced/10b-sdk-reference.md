---
title: "5.10b API Reference: @opencode/client Modules & Events"
subtitle: "Complete @opencode/client v2.5.1 API Modules, Parameters, and Event Reference"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.10b"
duration: "35 minutes"
practice: "40 minutes"
level: "Advanced"
description: "Explore the complete OpenCode v2 @opencode/client API: 28 top-level modules (207 methods), 107 live events, core TypeScript types, and 46 error guards."
tags:
  - "SDK"
  - "Client"
  - "API"
  - "Reference"
prerequisite:
  - "5.10a SDK Basics"
---

# 5.10b API Reference

> **In one sentence**: OpenCode `v2.5.1`'s `@opencode/client` is generated directly from the authoritative `HttpApi` contract, exposing **28 top-level modules (27 stable modules + 22 experimental subgroups under `experimental`, totaling 207 endpoint methods)**, **107 real-time events**, and **46 business error type guards**.

---

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/10b-sdk-reference-notes.mini.webp"
     alt="5.10b API Reference Study Notes"
     data-zoom-src="/images/5-advanced/10b-sdk-reference-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

::: warning ⚠️ Version Boundary and Removed v1 Modules
This reference is strictly aligned with OpenCode **`v2.5.1`** `@opencode/client` (Promise root entry, `OpenCode.make(...)`). The embedded runtime `@opencode/sdk` shares the exact same method contract, except that `session` / `event` are recommended in plural form (`sessions` / `events`) and `plugin` is enhanced into a callable registration function.

Several legacy `v1` (`@opencode-ai/sdk`) modules and old signatures have been removed or reorganized in v2:
- **Removed modules**: `lsp`, `formatter`, `global`, `app`, `tui`, `path`, `tool`, `instance`, `find`, `auth`
- **Replacements**:
  - `find.files()` → `file.find()`; legacy `file.status()` → `vcs.status()`
  - `app.agents()` → `agent.list()`; `global.event()` → `event.subscribe()`
  - `auth.*` → `integration.*` (login flows) and `credential.*` (credential storage)
  - `postSessionIdPermissionsPermissionId()` → `permission.reply({ sessionID, requestID, decision })`
  - All `/api/experimental/*` routes are grouped under `client.experimental.*`
:::

---

## Calling Conventions and Return Value Rules

Before looking up individual modules, keep these 4 universal rules in mind—they cover almost every signature pattern:

1. **Flat inputs + optional `RequestOptions`**: Every method takes a single flat input object (path parameters, query parameters, and request body merged into one object) plus an optional second `RequestOptions` argument (`{ signal?, headers?, onActivity? }`).
2. **Direct returns on success, exceptions on failure**: The legacy `{ data, error }` wrapper is gone. Network and protocol errors throw `ClientError`; declared server business errors throw an `Error` with `_tag` (narrowable via `isXxxError` guards).
3. **Four return value shapes**:
   - **Auto-unwrapped single resources / direct lists**: Endpoints that return `{ data: T }` over the wire (such as `session.create`, `session.get`, `permission.list`, `credential.list`, `experimental.automation.*`) are automatically unwrapped by the code generator via `.then((v) => v.data)` and return `T` directly.
   - **Paginated lists keep their envelope**: `session.list`, `message.list`, and `experimental.blob.list` return `{ data, cursor: { previous?, next? } }`.
   - **Location-scoped endpoints keep their envelope**: `agent`, `model`, `provider`, `mcp`, `skill`, `command`, `file.list`/`find`, `vcs`, `pty`, `shell`, `permission.request.list`, `form.list`, and similar modules return `{ location: { directory }, data }`.
   - **Empty responses / binary / SSE**: `204` mutations return `void` (`undefined`); file and media reads return `Uint8Array`; `event.subscribe` and `experimental.session.log` return `AsyncIterable<T>`.
4. **Passing working directories**: Every location-scoped input accepts an optional `location: { directory }`, or you can set a global default directory via `OpenCode.make({ baseUrl, headers: { "x-opencode-directory": "..." } })`.

---

## API Module Overview (28 Top-Level Modules)

The `OpenCodeClient` returned by `OpenCode.make(options)` exposes all **28 top-level modules** (207 endpoint methods total) in `v2.5.1`:

| Module | Methods | Responsibility | Source Lines (`generated/client.ts`) |
| --- | --- | --- | --- |
| `server` | 3 | Server metadata, pairing code generation, and token redemption | `L554-576` |
| `location` | 2 | Resolve directory project info and reload configuration | `L577-601` |
| `agent` | 2 | List available agents and inspect agent details | `L602-627` |
| `plugin` | 4 | Plugin status, GUI bundles, update checks, and upgrades | `L628-679` |
| `session` | 34 | Session lifecycle, prompts, revert, forms, and inbox (core) | `L680-1132` |
| `message` | 1 | Cursor-paginated session message history | `L2369-2382` |
| `model` | 2 | List available models (filtered by type) and fetch default model | `L2383-2408` |
| `provider` | 2 | List active model providers and fetch provider details | `L2409-2434` |
| `integration` | 11 | Discover integrations and run Key / External / OAuth / Command auth flows | `L2435-2579` |
| `credential` | 5 | List, create, rename, activate, and remove stored credentials | `L2608-2666` |
| `mcp` | 2 | MCP server status and resource catalog (runtime mutations live in `experimental.mcp`) | `L2580-2607` |
| `permission` | 8 | Query/create permission requests, reply to approvals, manage saved allowlists | `L2712-2818` |
| `form` | 1 | List pending interactive forms for a directory | `L2698-2711` |
| `config` | 2 | Inspect layered config entries and available shells (updates live in `experimental.config`) | `L3286-3310` |
| `command` | 1 | List registered slash commands in the current directory | `L2858-2871` |
| `skill` | 1 | List registered skills (read skill assets via `experimental.skill.file`) | `L2872-2885` |
| `reference` | 1 | List external reference sources (local directories or Git repositories) | `L3068-3081` |
| `file` | 3 | Read file bytes (`Uint8Array`), list directories, and fuzzy-find files | `L2819-2857` |
| `vcs` | 6 | Git metadata, base branch, working status, branches, diffs, and repo init | `L3138-3219` |
| `worktree` | 4 | List, create, remove, and refresh Git worktrees | `L3082-3137` |
| `project` | 2 | List known projects and update project metadata | `L2667-2697` |
| `shell` | 5 | Create, inspect, read byte-cursor output, and remove non-interactive shell processes | `L3000-3067` |
| `pty` | 6 | Pseudo-terminal lifecycle management and one-time WebSocket `connect.token` | `L2915-2999` |
| `rpc` | 1 + fn | Custom plugin RPC (callable as typed proxy `client.rpc(def)` or raw `client.rpc.call`) | `L2886-2900` + `promise/rpc.ts` |
| `event` | 1 | Shared-connection SSE real-time event subscriber | `L2901-2914` + `shared-events.ts` |
| `websearch` | 2 | List web search providers and run web queries | `L3259-3285` |
| `debug` | 3 | Capture V8 heap dumps and list/evict loaded location instances | `L3220-3258` |
| `experimental` | 92 | 22 experimental subgroups (`automation`, `session.*`, `generate.*`, `artifacts`, `persistentPty`, `job`, `mcp`, `config`, etc.) | `L1133-2368` |

::: tip ⚠️ Note on `@deprecated` Top-Level Aliases Retained in `v2.5.1`
To ease migration for existing callers, `generated/client.ts:3312-3408` temporarily keeps 26 `@deprecated` legacy aliases (including top-level `generate`, `voice`, `migration`, `usage`, and several experimental methods mirrored under `session`/`mcp`/`file`/`config`/`integration`). The source explicitly marks them for **removal in the next minor release**. Always call `client.experimental.*` in new code.
:::

---

## Session Management (34 Stable Methods)

`session` is the central domain module. Below are all 34 stable methods (experimental session methods such as `wait`, `export`, `import`, `stats`, and `log` live under `experimental.session.*` later in this reference).

### 1. Lifecycle and Metadata

| Method | Core Input | Return Type | Description |
| --- | --- | --- | --- |
| `session.list(input?)` | `{ limit?, order?, search?, parentID?, archived?, directory?, project?, subpath?, cursor? }` | `{ data: SessionInfo[], cursor }` | List matching sessions with cursor pagination |
| `session.create(input?)` | `{ id?, parentID?, title?, agent?, model?, location?, metadata?, permissions? }` | `SessionInfo` | Create a new session (pass `id` for idempotent retries) |
| `session.active()` | None | `Record<SessionID, { type: "running" }>` | Return a map of sessions currently executing |
| `session.get(input)` | `{ sessionID }` | `SessionInfo` | Fetch session details (including cumulative `cost`, `tokens`, `outcome`, and `revert`) |
| `session.update(input)` | `{ sessionID, title?, metadata?, permissions?, archived? }` | `void` | Update title, metadata, permission rules, or archive state |
| `session.remove(input)` | `{ sessionID }` | `void` | Delete a session and all of its child sessions |
| `session.fork(input)` | `{ sessionID, before? }` | `SessionInfo` | Fork a child session at an optional `before` message boundary |
| `session.move(input)` | `{ sessionID, directory, delivery? }` | `void` | Switch the session's working directory (`delivery`: `"steer" \| "queue"`) |
| `session.switchAgent(input)` | `{ sessionID, agent }` | `void` | Switch the active agent for subsequent turns |
| `session.switchModel(input)` | `{ sessionID, model: { providerID, id, variant? } }` | `void` | Switch the active model and optional variant for subsequent turns |
| `session.environment(input)` | `{ sessionID, variables: Record<string, string> }` | `void` | Set session-scoped environment variable overrides |
| `session.view(input)` | `{ sessionID, idle }` | `void` | Mark the session's viewed/read cursor |

### 2. Input Delivery, Execution Control, and Inbox

| Method | Core Input | Return Type | Description |
| --- | --- | --- | --- |
| `session.prompt(input)` | `{ sessionID, text, files?, agents?, skills?, id?, metadata?, delivery?, resume? }` | `SessionInboxUser` | **Asynchronously enqueue** a user prompt and start the agent; returns immediately |
| `session.command(input)` | `{ sessionID, name, text, files?, agents?, skills?, delivery? }` | `void` | Invoke a named slash command |
| `session.synthetic(input)` | `{ sessionID, text, description?, id?, metadata?, delivery?, resume? }` | `SessionInboxSynthetic` | Inject a model-visible synthetic message |
| `session.shell(input)` | `{ sessionID, command, id? }` | `void` | Execute a single shell command within session context |
| `session.compact(input)` | `{ sessionID, id?, delivery? }` | `SessionInboxCompaction` | Queue context compaction (defaults to `steer` priority) |
| `session.generate(input)` | `{ sessionID, prompt }` | `{ text, tokens, cost }` | Run a one-shot text generation reusing the session's context and config |
| `session.interrupt(input)` | `{ sessionID, resume? }` | `{ interrupted: boolean }` | Interrupt an active session run |
| `session.background(input)` | `{ sessionID }` | `void` | Move the current execution into the background |
| `session.inbox.list(input)` | `{ sessionID }` | `SessionInboxItem[]` | Inspect queued inbox items not yet delivered to the model |
| `session.inbox.update(input)` | `{ sessionID, inboxID, delivery }` | `void` | Update delivery mode (`"steer" \| "queue"`) for a pending inbox item |
| `session.inbox.cancel(input)` | `{ sessionID, inboxID }` | `void` | Cancel an undelivered inbox item |

### 3. Context, Diffs, Single Messages, Three-Stage Revert, and Session Forms

| Method | Core Input | Return Type | Description |
| --- | --- | --- | --- |
| `session.context(input)` | `{ sessionID }` | `SessionMessageInfo[]` | Fetch active context messages since the latest compaction |
| `session.diff(input)` | `{ sessionID, from?, to?, context? }` | `FileDiffInfo[]` | Retrieve file diff patches produced by the session |
| `session.message.get(input)` | `{ sessionID, messageID }` | `SessionMessageInfo` | Fetch a single message by `messageID` |
| `session.revert.stage(input)` | `{ sessionID, messageID, files? }` | `SessionRevert` | Stage a revert boundary and optionally restore files (throws `SessionBusyError` if running) |
| `session.revert.clear(input)` | `{ sessionID }` | `void` | Clear a staged revert and restore the previous state |
| `session.revert.commit(input)` | `{ sessionID }` | `void` | Permanently commit a staged revert |
| `session.form.list(input)` | `{ sessionID }` | `FormInfo[]` | List pending structured interactive forms for a session |
| `session.form.create(input)` | `{ sessionID, title, fields, id?, metadata? }` | `FormInfo` | Create a pending interactive form for the user to fill out |
| `session.form.get(input)` | `{ sessionID, formID }` | `FormInfo` | Fetch a single form definition |
| `session.form.reply(input)` | `{ sessionID, formID, answer }` | `void` | Submit form answers (`Record<string, FormValue>`) |
| `session.form.cancel(input)` | `{ sessionID, formID, message? }` | `void` | Cancel a pending form with an optional reason |

### Example: Monitoring Token Costs and Tool Calls

In `v2.5.1`, assistant messages (`msg.type === "assistant"`) unify text, reasoning, and tool calls inside `msg.content`, attaching per-message `cost` and `tokens`. Meanwhile, `SessionInfo` tracks cumulative `cost` and `tokens` across the whole session:

```typescript
// Fetch the latest 20 messages and inspect per-message costs and tool execution states
const page = await client.message.list({ sessionID, limit: 20, order: "desc" })

for (const msg of page.data) {
  if (msg.type !== "assistant") continue
  console.log(`Message ${msg.id} cost: $${msg.cost ?? 0}, finish reason: ${msg.finish}`)

  for (const part of msg.content) {
    if (part.type !== "tool") continue
    const { state } = part
    switch (state.status) {
      case "streaming":
        console.log(`  [Streaming args] ${part.name}: ${state.input.length} chars`)
        break
      case "running":
        console.log(`  [Running] ${part.name}`, state.input)
        break
      case "completed":
        console.log(`  [Completed] ${part.name}, elapsed ${(part.time.completed ?? 0) - (part.time.ran ?? 0)}ms`)
        break
      case "error":
        console.log(`  [Failed] ${part.name}: ${state.error.message}`)
        break
    }
  }
}
```

### Example: Three-Stage Revert (Replacing Legacy `revert`/`unrevert`)

```typescript
// 1. Stage a revert to a target message (files: true also restores file snapshots)
const staged = await client.session.revert.stage({
  sessionID,
  messageID: "msg_01...",
  files: true,
})
console.log("Affected files:", staged.files?.length ?? 0)

// 2a. Commit once verified
await client.session.revert.commit({ sessionID })

// 2b. Or discard the staged revert and restore the previous state
// await client.session.revert.clear({ sessionID })
```

---

## Message Pagination

| Method | Core Input | Return Type | Description |
| --- | --- | --- | --- |
| `message.list(input)` | `{ sessionID, limit?, order?, cursor?, type? }` | `{ data: SessionMessageInfo[], cursor: { previous?, next? } }` | Cursor-paginate delivered messages; `limit` range is `1`–`200` |

`type` filters across all 11 message kinds: `"user"`, `"assistant"`, `"synthetic"`, `"system"`, `"skill"`, `"shell"`, `"compaction"`, `"idle"`, `"agent-switched"`, `"model-switched"`, and `"location-switched"`.

```typescript
let cursor: string | undefined
do {
  const page = await client.message.list({ sessionID, limit: 50, order: "asc", cursor })
  for (const msg of page.data) {
    console.log(msg.id, msg.type)
  }
  cursor = page.cursor.next ?? undefined
} while (cursor)
```

---

## Permissions and Forms

The `permission` module combines pending request inspection, programmatic permission checks, approval replies, and persistent allowlist management (8 methods total):

| Method | Core Input | Return Type | Description |
| --- | --- | --- | --- |
| `permission.request.list(input?)` | `{ location? }` | `{ location, data: PermissionRequest[] }` | List pending permission requests across all sessions in a directory |
| `permission.list(input)` | `{ sessionID }` | `PermissionRequest[]` | List pending permission requests for a specific session |
| `permission.get(input)` | `{ sessionID, requestID }` | `PermissionRequest` | Fetch details for a single permission request |
| `permission.create(input)` | `{ sessionID, action, resources, id?, save?, metadata?, source?, agent? }` | `{ id, effect }` | Evaluate or create a permission policy request |
| `permission.reply(input)` | `{ sessionID, requestID, decision, message? }` | `void` | Reply to a permission request; `decision` is `"once" \| "always" \| "reject"` |
| `permission.saved.list(input?)` | `{ projectID? }` | `PermissionSavedInfo[]` | List persisted allowlist rules |
| `permission.saved.update(input)` | `{ id, action?, resource? }` | `PermissionSavedInfo` | Update an existing saved allowlist rule |
| `permission.saved.remove(input)` | `{ id }` | `void` | Delete a saved allowlist rule |
| `form.list(input?)` | `{ location? }` | `{ location, data: FormInfo[] }` | List all pending interactive forms for a directory |

```typescript
// List all pending permission requests in a project and auto-approve read actions
const { data: requests } = await client.permission.request.list({
  location: { directory: "/path/to/my-project" },
})

for (const req of requests) {
  if (req.action === "read") {
    await client.permission.reply({
      sessionID: req.sessionID,
      requestID: req.id,
      decision: "always",
    })
  }
}

// Review persisted allowlist rules for cleanup
const saved = await client.permission.saved.list()
for (const rule of saved) {
  console.log(`${rule.id}: ${rule.action} -> ${rule.resource}`)
}
```

---

## Models and Providers

| Method | Core Input | Return Type | Description |
| --- | --- | --- | --- |
| `model.list(input?)` | `{ location?, types? }` | `{ location, data: ModelInfo[] }` | List available models; `types` defaults to `["chat"]` and also supports `"decision" \| "image" \| "video" \| "realtime" \| "embedding" \| "transcription"` |
| `model.default(input?)` | `{ location? }` | `{ location, data: ModelInfo \| null }` | Fetch the resolved default chat model for the working directory |
| `provider.list(input?)` | `{ location? }` | `{ location, data: ProviderInfo[] }` | List all configured model providers and their active state |
| `provider.get(input)` | `{ providerID, location? }` | `{ location, data: ProviderInfo }` | Fetch details for a single model provider |

```typescript
const location = { directory: "/path/to/my-project" }

// Query the default chat model
const def = await client.model.default({ location })
console.log("Default model:", def.data ? `${def.data.providerID}/${def.data.id}` : "not configured")

// List both chat and image models
const { data: models } = await client.model.list({
  location,
  types: ["chat", "image"],
})
for (const m of models.filter((item) => item.enabled)) {
  console.log(`[${m.type ?? "chat"}] ${m.providerID}/${m.id} (${m.name})`)
}
```

---

## Agent, Command, Skill, and Reference Catalogs

These read-only modules expose every extension loaded for the target working directory:

| Method | Core Input | Return Type | Description |
| --- | --- | --- | --- |
| `agent.list(input?)` | `{ location? }` | `{ location, data: AgentInfo[] }` | List all registered agents (built-in and custom) |
| `agent.get(input)` | `{ agentID, location? }` | `{ location, data: AgentInfo }` | Fetch permissions, model, and prompt config for an agent |
| `command.list(input?)` | `{ location? }` | `{ location, data: CommandInfo[] }` | List all slash commands (`name`, `description`) |
| `skill.list(input?)` | `{ location? }` | `{ location, data: SkillInfo[] }` | List all available skills (`id`, `name`, `autoinvoke`, `path`, `content`) |
| `reference.list(input?)` | `{ location? }` | `{ location, data: ReferenceInfo[] }` | List configured external reference sources (local paths or Git repos) |

> To read bundled asset files inside a skill directory, call `client.experimental.skill.file({ skillID, path, location? })` (returns `Uint8Array`).

```typescript
const { data: skills } = await client.skill.list({ location: { directory: "/path/to/my-project" } })
for (const skill of skills) {
  console.log(`${skill.name} (${skill.id}): ${skill.description ?? "No description"}`)
}
```

---

## Config, Location, Server, Project, and Plugin

| Module & Method | Core Input | Return Type | Description |
| --- | --- | --- | --- |
| `config.get(input?)` | `{ location? }` | `ConfigEntry[]` | Return effective layered configuration entries in load precedence order |
| `config.shells()` | None | `ConfigShellOption[]` | List shells detected on the host along with their `acceptable` flags |
| `location.get(input?)` | `{ location? }` | `LocationPublicInfo` | Resolve directory path and owning project metadata |
| `location.reload()` | None | `void` | Rebuild all loaded directory instances and reload configuration files |
| `server.info()` | None | `ServerInfo` | Return server version, `pid`, `hostname`, `urls`, `paths.tmp`, and `capabilities` |
| `server.pair()` | None | `{ code, expires_in }` | Generate a one-time pairing code for remote browser or mobile login |
| `server.connect(input)` | `{ code }` | `{ token }` | Redeem a pairing code for a session token (usable as a Basic Auth password) |
| `project.list(input?)` | `{ archived? }` | `Project[]` | List known projects |
| `project.update(input)` | `{ projectID, canonical?, name?, icon?, commands? }` | `Project` | Update project display name, icon, or startup commands |
| `plugin.list(input?)` | `{ location? }` | `{ location, data: PluginInfo[] }` | List loaded plugins, capability flags, and active/failed status |
| `plugin.gui(input)` | `{ id, location? }` | `{ location, data: PluginGuiBundle }` | Fetch the frontend GUI bundle for a plugin |
| `plugin.check(input?)` | `{ target?, location? }` | `{ location, data: PluginUpdateCheck[] }` | Check whether package plugins have updates available |
| `plugin.update(input)` | `{ targets, location? }` | `void` | Trigger updates for specified package plugins |

> To mutate supported global configuration fields at runtime (`shell`, `agents.<name>.model`, `experimental.mcp_apps`), call `client.experimental.config.update(...)`. `Config.Patch` currently accepts only these three fields; `env_secrets` was removed in `v2.6.7` and is no longer part of the patchable set.

---

<AdInArticle />

## MCP Server Management

The stable `mcp` namespace handles read-only status and resource discovery; dynamic add/remove, connect/disconnect, and MCP App calls live under `experimental.mcp`:

| Method | Core Input | Return Type | Description |
| --- | --- | --- | --- |
| `mcp.list(input?)` | `{ location? }` | `{ location, data: McpServer[] }` | Inspect live status for each MCP server (`connected`/`pending`/`disabled`/`failed`/`needs_auth`) |
| `mcp.resource.catalog(input?)` | `{ location? }` | `{ location, data: McpResourceCatalog }` | List resources and resource templates exposed by connected MCP servers |
| `experimental.mcp.add(input)` | `{ server, config, location? }` | `void` | Dynamically register a local (`type: "local"`) or remote (`type: "remote"`) MCP server |
| `experimental.mcp.remove(input)` | `{ server, location? }` | `void` | Remove a dynamically added MCP server |
| `experimental.mcp.connect(input)` | `{ server, location? }` | `void` | Connect to a specified MCP server |
| `experimental.mcp.disconnect(input)` | `{ server, location? }` | `void` | Disconnect from a specified MCP server |
| `experimental.mcp.app.resource(input)` | `{ server, uri, location? }` | `{ location, data: McpResourceContent }` | Read an MCP App resource payload |
| `experimental.mcp.app.call(input)` | `{ server, name, arguments?, location? }` | `{ location, data: McpAppCallResult }` | Invoke an MCP App tool directly |
| `experimental.mcp.client.token(input)` | `{ location? }` | `{ location, data: PtyTicketConnectToken }` | Issue a one-time ticket for client-side MCP connection |

```typescript
// Inspect all MCP server states
const { data: servers } = await client.mcp.list({ location: { directory: "/path/to/my-project" } })
for (const srv of servers) {
  console.log(`${srv.name}: ${srv.status.status}`)
}

// Register and connect a local MCP server at runtime
await client.experimental.mcp.add({
  server: "my-local-mcp",
  config: {
    type: "local",
    command: ["node", "mcp-server.js"],
  },
})
await client.experimental.mcp.connect({ server: "my-local-mcp" })
```

---

## Integrations and Credentials

`v2.5.1` replaces legacy `auth` with `integration` (discovering login methods and driving authentication flows) and `credential` (CRUD and active-account switching):

| Method | Core Input | Return Type | Description |
| --- | --- | --- | --- |
| `integration.list(input?)` | `{ location? }` | `{ location, data: IntegrationInfo[] }` | List all available integrations and their connection status |
| `integration.get(input)` | `{ integrationID, location? }` | `{ location, data: IntegrationInfo }` | Inspect supported auth methods for an integration (Key / OAuth / Command / External / Env) |
| `integration.connect.key(input)` | `{ integrationID, key, label?, answer?, location? }` | `void` | Connect an integration using an API key |
| `integration.connect.external(input)` | `{ integrationID, methodID, label?, answer?, location? }` | `void` | Bind an externally provided authentication method |
| `integration.oauth.connect(input)` | `{ integrationID, methodID, label?, answer?, location? }` | `{ location, data: IntegrationAttempt }` | Start an OAuth login flow (returns authorization URL / device code and `attemptID`) |
| `integration.oauth.status(input)` | `{ integrationID, attemptID, location? }` | `{ location, data: IntegrationAttemptStatus }` | Poll OAuth login progress |
| `integration.oauth.complete(input)` | `{ integrationID, attemptID, code, location? }` | `void` | Submit a manual authorization code to complete OAuth |
| `integration.oauth.cancel(input)` | `{ integrationID, attemptID, location? }` | `void` | Cancel an in-progress OAuth attempt |
| `integration.command.connect` / `.status` / `.cancel` | `{ integrationID, methodID \| attemptID, location? }` | `IntegrationCommandAttempt*` | Start, poll, or cancel a command-based login flow |
| `credential.list()` | None | `CredentialEntry[]` | List all stored credentials |
| `credential.create(input)` | `{ integrationID, value, id?, label?, activate? }` | `CredentialEntry` | Store a `key`, `oauth`, or `external` credential directly |
| `credential.update(input)` | `{ credentialID, label }` | `void` | Rename a credential's label |
| `credential.activate(input)` | `{ credentialID }` | `void` | Set the specified credential as active |
| `credential.remove(input)` | `{ credentialID }` | `void` | Delete a stored credential |

---

## Filesystem, VCS, and Worktree

### 1. Filesystem (`file`: Read/List/Find Stable; Write/Watch Experimental)

| Method | Core Input | Return Type | Description |
| --- | --- | --- | --- |
| `file.list(input?)` | `{ location?, path? }` | `{ location, data: FileSystemEntry[] }` | List files and directories under a relative path |
| `file.find(input)` | `{ query, location?, type?, limit? }` | `{ location, data: FileSystemEntry[] }` | Fuzzy-find files or directories by name (`type`: `"file" \| "directory"`) |
| `file.read(input)` | `{ path, location? }` | `Uint8Array` | Stream raw file bytes (supports `ETag` and single-range `Range` headers) |
| `experimental.file.write(input)` | `{ path, payload, location? }` | `{ location, data: { path } }` | Write a binary `Uint8Array` or `Blob` payload to disk |
| `experimental.file.watch(input)` / `.unwatch(input)` | `{ path, location? }` | `void` | Subscribe to or unsubscribe from filesystem change events for a path |

### 2. Version Control (`vcs`, 6 Methods)

| Method | Core Input | Return Type | Description |
| --- | --- | --- | --- |
| `vcs.get(input?)` | `{ location? }` | `{ location, data: VcsInfo }` | Fetch VCS type, current branch, and default branch |
| `vcs.base(input?)` | `{ location? }` | `{ location, data: VcsBase \| null }` | Fetch the comparison baseline (`reflog` or `default`) for the current branch |
| `vcs.status(input?)` | `{ location? }` | `{ location, data: VcsFileStatus[] }` | List modified workspace files and line addition/deletion stats (replaces legacy `file.status()`) |
| `vcs.branch.list(input?)` | `{ location?, limit? }` | `{ location, data: string[] }` | List local Git branch names |
| `vcs.diff(input)` | `{ mode, location?, base?, context?, untracked? }` | `{ location, data: FileDiffInfo[] }` | Retrieve full diff patches for `mode: "working" \| "branch" \| "committed"` |
| `vcs.init(input?)` | `{ location?, branch? }` | `void` | Initialize a Git repository in the directory |

### 3. Multi-Branch Worktrees (`worktree`, 4 Methods)

For day-to-day multi-branch workflows, see [5.25 Git Worktree](/en/5-advanced/25-git-worktree). The client exposes:

| Method | Core Input | Return Type | Description |
| --- | --- | --- | --- |
| `worktree.list(input)` | `{ projectID }` | `WorktreeDirectory[]` | List all worktree directories and strategies for a project |
| `worktree.create(input)` | `{ projectID, from?, branch?, directory?, name? }` | `{ directory }` | Create an isolated worktree from a branch or ref |
| `worktree.remove(input)` | `{ projectID, directory, force }` | `void` | Remove a worktree (`force: true` discards uncommitted changes) |
| `worktree.refresh(input)` | `{ projectID }` | `void` | Rescan and sync on-disk worktree state |

```typescript
// Inspect project worktrees and create an isolated directory for a feature branch
const [project] = await client.project.list()
if (project) {
  const created = await client.worktree.create({
    projectID: project.id,
    name: "feat-sdk-audit",
    branch: "feat/sdk-audit",
  })
  console.log("New worktree path:", created.directory)
}
```

---

## Shell, PTY, RPC, WebSearch, and Debug

### 1. Shell (Non-Interactive Processes) and PTY (Pseudo-Terminals)

| Method | Core Input | Return Type | Description |
| --- | --- | --- | --- |
| `shell.list(input?)` | `{ location? }` | `{ location, data: ShellInfo1[] }` | List running or completed shell processes |
| `shell.create(input)` | `{ command, location?, cwd?, timeout?, metadata? }` | `{ location, data: ShellInfo1 }` | Start a non-interactive shell command |
| `shell.get(input)` | `{ id, location? }` | `{ location, data: ShellInfo1 }` | Inspect process status, exit code, and elapsed time |
| `shell.output(input)` | `{ id, location?, cursor?, limit? }` | `{ location, data: { output, cursor, size, truncated } }` | Read merged output incrementally by byte cursor |
| `shell.remove(input)` | `{ id, location? }` | `void` | Terminate and clean up a shell process record |
| `pty.list(input?)` | `{ location? }` | `{ location, data: Pty[] }` | List pseudo-terminal sessions in the directory |
| `pty.create(input?)` | `{ location?, command?, args?, cwd?, title?, env? }` | `{ location, data: Pty }` | Create a PTY (uses configured default shell if `command` is omitted) |
| `pty.get(input)` / `.update(input)` / `.remove(input)` | `{ ptyID, location?, title?, size? }` | `{ location, data: Pty }` / `void` | Inspect, resize (`rows`/`cols`), or close a PTY |
| `pty.connect.token(input)` | `{ ptyID, location? }` | `{ location, data: { ticket, expires_in } }` | Mint a one-time ticket for browser WebSocket PTY connections |

```typescript
// Create a PTY (uses the default shell when command is omitted) and resize it
const { data: term } = await client.pty.create({
  location: { directory: "/path/to/my-project" },
  title: "Build monitor terminal",
})
await client.pty.update({
  ptyID: term.id,
  size: { rows: 30, cols: 120 },
})
```

### 2. RPC (Custom Plugin Remote Procedure Calls), WebSearch, and Debug

- **Typed plugin RPC**: `client.rpc` acts both as a low-level method `client.rpc.call({ rpcID, method, input?, location? })` and as a factory accepting a plugin's `Rpc.PortableDefinition` (`const myRpc = client.rpc(def)`), returning a strongly typed client proxy with `myRpc.events.subscribe(name)` and `myRpc.events.on(name, handler)`.
- **Web search**: `websearch.providers({ location? })` lists configured search engines, and `websearch.query({ query, providerID?, location? })` returns structured search results.
- **Debugging tools**: `debug.heapDump({ directory? })` captures a V8 heap snapshot; `debug.location.list()` lists cached directory instances in memory; `debug.location.evict({ location? })` evicts a cached directory instance.

---

## Shared Real-Time Event Stream

`client.event.subscribe(options?)` is backed by `SharedEvents` (`packages/client/src/shared-events.ts`), giving you four built-in guarantees over raw HTTP SSE:

1. **Single shared connection across subscribers**: Any number of concurrent `event.subscribe()` loops on the same `client` share a single `GET /api/event` connection, which closes automatically when the last subscriber exits.
2. **Reconnect state resynchronization**: Even when a `types` filter array is passed, `server.connected` always passes through so callers can refresh state after reconnects.
3. **Backpressure and frame-size protection**: Each subscriber's in-memory buffer is capped at `4096` events (slow consumers fail fast rather than leaking memory), and individual SSE frames are capped at `16 MiB` (throwing `ClientError("SseEventTooLarge")` if exceeded).
4. **Keepalive activity callbacks**: Provide `onActivity` to observe every incoming frame, including the server's 15-second `: heartbeat` keepalive comments.

```typescript
const controller = new AbortController()
for await (const event of client.event.subscribe({
  types: ["session.text.delta", "permission.asked", "worktree.updated"],
  signal: controller.signal,
})) {
  if (event.type === "server.connected") {
    console.log("Connected to event stream:", event.data.stream)
  } else if (event.type === "session.text.delta") {
    process.stdout.write(event.data.delta)
  }
}
```

---

## Experimental Namespace (22 Subgroups, 92 Methods)

Every endpoint under `/api/experimental/*` is mounted beneath `client.experimental.*` and **does not guarantee compatibility across minor versions**.

### Featured Module: `experimental.automation` (Scheduled and Event-Driven Automation)

The automation module triggers prompts, Code Mode scripts, or shell commands on a one-time timestamp (`at`), fixed interval (`every`), cron schedule (`cron`), or MCP push event (`event`):

| Method | Core Input | Return Type | Description |
| --- | --- | --- | --- |
| `experimental.automation.create(input)` | `{ name, trigger, action, sessionID?, directory?, expires? }` | `AutomationInfo` | Create an automation job |
| `experimental.automation.list(input?)` | `{ sessionID?, directory? }` | `AutomationInfo[]` | List created automation jobs |
| `experimental.automation.get(input)` | `{ automationID }` | `AutomationInfo` | Inspect job details and last run outcome |
| `experimental.automation.pause(input)` | `{ automationID }` | `AutomationInfo` | Pause scheduling |
| `experimental.automation.resume(input)` | `{ automationID }` | `AutomationInfo` | Resume scheduling |
| `experimental.automation.run(input)` | `{ automationID }` | `AutomationInfo` | Trigger an immediate manual run |
| `experimental.automation.delete(input)` | `{ automationID }` | `void` | Delete an automation job |

```typescript
// Schedule a weekday 9:00 AM dependency audit automation
const job = await client.experimental.automation.create({
  name: "Daily dependency security audit",
  directory: "/path/to/my-project",
  trigger: { type: "cron", cron: "0 9 * * 1-5", tz: "Asia/Shanghai" },
  action: {
    type: "shell",
    command: "npm audit --audit-level=high",
  },
})
console.log("Next scheduled run:", job.nextDueAt ? new Date(job.nextDueAt).toISOString() : "pending")
```

### Quick Reference for the Remaining 21 Experimental Subgroups

| Subgroup | Methods | Full Method List | Purpose |
| --- | --- | --- | --- |
| `experimental.session` | 11 | `stats`, `import`, `export`, `skill`, `wait`, `contextUsage`, `contextRaw`, `instructions.entry.{list,put,remove}`, `log` | Wait for idle, import/export sessions, usage stats, context breakdown, dynamic instructions, and persistent SSE log replay |
| `experimental.generate` | 5 | `text`, `image`, `video.create`, `video.get`, `decisions` | Stateless text, image, async video, and probabilistic decision generation (see [5.10c](/en/5-advanced/10c-sdk-v2)) |
| `experimental.voice` | 2 | `models`, `session` | Query real-time voice models and establish WebRTC / WebSocket voice sessions |
| `experimental.mcp` | 7 | `add`, `remove`, `connect`, `disconnect`, `app.resource`, `app.call`, `client.token` | Runtime MCP server management and MCP App invocations |
| `experimental.file` | 3 | `write`, `watch`, `unwatch` | Binary file writes and directory change watchers |
| `experimental.skill` | 1 | `file` | Read binary asset files inside a skill directory (`Uint8Array`) |
| `experimental.persistentPty` | 10 | `read`, `list`, `create`, `shutdown`, `handoff`, `get`, `update`, `snapshot`, `remove`, `connectToken` | Persistent session terminals surviving server restarts |
| `experimental.artifacts` | 7 | `providers`, `list`, `create`, `get`, `update`, `delete`, `view` | Publish, manage, and preview interactive static/HTML artifacts |
| `experimental.blob` | 6 | `list`, `create`, `get`, `content`, `update`, `remove` | Session-associated media and binary large object (Blob) storage |
| `experimental.media` | 1 | `get` | Fetch raw bytes for a media reference (`media:<hash>`) by 64-char hex hash |
| `experimental.secret` | 3 | `list`, `set`, `remove` | Manage global or project-scoped encrypted environment secrets (Env Secrets) |
| `experimental.job` | 2 | `list`, `cancel` | Inspect or cancel background async jobs (`shell`/`subagent`/`image`/`video`/`codemode`) |
| `experimental.machine` | 7 | `list`, `add`, `remove`, `update`, `file.ticket`, `file.read`, `file.list` | Pair, update, and browse files on remote worker machines |
| `experimental.push` | 9 | `get`, `device.{register,remove,update}`, `device.session.{set,remove}`, `session.{set,remove}`, `settings.set` | iOS / Android push device registration and per-session mute settings |
| `experimental.space` | 5 | `write`, `sync`, `subscribe`, `unsubscribe`, `reset` | Cross-client synchronized key-value collaboration spaces (Space) |
| `experimental.browser` | 1 | `tunnel` | Check built-in browser tunnel availability |
| `experimental.integration` | 1 | `wellknown.add` | Dynamically register an enterprise well-known remote config source |
| `experimental.migration` | 1 | `v1.status` | Inspect local v1 → v2 data migration progress |
| `experimental.usage` | 1 | `limits` | Query model/plan quota utilization and reset times |
| `experimental.flag` | 1 | `get` | Query active feature flags for the working directory |
| `experimental.config` | 1 | `update` | Dynamically update supported global config fields |

---

## Utilities and Subpath Exports

In addition to the default Promise root `@opencode/client`, `packages/client/package.json` exposes these utility entry points:

- **`@opencode/client/service`**: Exports `discover`, `ensure`, `stop`, `headers`, `fallback`, and the `Service` namespace to manage local `opencode serve --service` with zero Effect dependencies.
- **`withMediaRefs(client)` / `mediaHashFromUri(uri)`** (exported from the root entry): When the server has `experimental.media_blob` enabled, wrapped `message.list`, `session.message.get`, and `session.inbox.list` calls attach `X-OpenCode-Capabilities: experimental-media-uri` so responses carry lightweight `media:<hash>` references that you fetch on demand via `client.experimental.media.get({ hash })`.
- **`@opencode/client/effect`**: Effect-native HTTP client that re-exports canonical `@opencode/schema` data types (`Session.ID`, `Location.Ref`, `Prompt`, etc.), ideal for Effect codebases and browser bundles.
- **`@opencode/client/solid`** / **`@opencode/client/mcp`**: SolidJS reactive bindings and MCP client helpers.

---

## Complete Event Types Reference

In `v2.5.1`, `OpenCodeEvent` (the `V2Event` union) contains **107 event members** (the always-forwarded `server.connected`, wildcard plugin events `rpc.*`, 3 Space sync events, and 102 named domain events). Every event envelope shares the uniform shape `{ id, created, type, location?, durable?, data }`.

### 1. Server and Connection Events (2)

| Event `type` | Description | Key `data` Fields |
| --- | --- | --- |
| `server.connected` | Initial frame emitted upon SSE connect (always bypasses `types` filters) | `stream?` |
| `rpc.<pluginID>.<event>` | Real-time event emitted by a plugin over custom RPC | Plugin-defined payload |

### 2. Session Lifecycle and Metadata Events (15)

| Event `type` | Description | Key `data` Fields |
| --- | --- | --- |
| `session.created` | Session created | `sessionID`, `projectID`, `location`, `parentID?` |
| `session.deleted` | Session deleted | `sessionID` |
| `session.forked` | Session forked | `sessionID`, `parentID`, `boundary` |
| `session.renamed` | Session title updated | `sessionID`, `title` |
| `session.moved` | Session working directory changed | `sessionID`, `location`, `projectID`, `subpath?` |
| `session.agent.selected` | Active agent changed | `sessionID`, `agent`, `previous?` |
| `session.model.selected` | Active model changed | `sessionID`, `model`, `previous?` |
| `session.metadata.updated` | Custom session metadata updated | `sessionID`, `metadata` |
| `session.permissions` | Session-level permission rules updated | `sessionID`, `permissions` |
| `session.viewed` | Session viewed/read marker updated | `sessionID`, `idle` |
| `session.archived` / `session.unarchived` | Session archived or unarchived | `sessionID` |
| `session.usage.updated` | Cumulative cost and token counters updated | `sessionID`, `cost`, `tokens` |
| `session.status` / `session.idle` | Session status updated or transitioned to idle | `sessionID` (`session.status` also carries `status`) |

### 3. Inbox, Execution Control, Steps, and Compaction/Revert Events (26)

| Event `type` | Description | Key `data` Fields |
| --- | --- | --- |
| `session.inbox.enqueued` / `delivered` / `cancelled` / `delivery.changed` | Inbox item enqueued, delivered, cancelled, or reprioritized | `sessionID`, `inboxID` (plus `item` / `delivery`) |
| `session.execution.started` / `succeeded` | Session execution started or succeeded | `sessionID` |
| `session.execution.failed` | Session execution failed | `sessionID`, `error: SessionStructuredError` |
| `session.execution.interrupted` | Session execution interrupted | `sessionID`, `reason` (`user`/`shutdown`/`superseded`/`inactivity`) |
| `session.step.started` / `first-token` / `streamed` / `ended` / `failed` | Single model inference step start, TTFT, streaming completion, end, or failure | `sessionID`, `assistantMessageID` (plus `finish`/`error`) |
| `session.retry.scheduled` | Model request scheduled for automatic backoff retry | `sessionID`, `assistantMessageID`, `attempt`, `at`, `error` |
| `session.compaction.started` / `delta` / `ended` / `failed` | Context compaction start, summary delta, completion, or failure | `sessionID`, `reason: "auto" \| "manual"` (plus `text`/`error`) |
| `session.revert.staged` / `cleared` / `committed` | Three-stage revert staged, cleared, or committed | `sessionID` (plus `revert` / `to`) |
| `session.instructions.updated` | Dynamic instruction entries changed | `sessionID`, `delta` |
| `session.synthetic` / `session.skill.activated` | Synthetic message injected or skill activated | `sessionID` (plus `text`/`id`/`name`) |
| `session.shell.started` / `session.shell.ended` | In-session shell command started or finished | `sessionID`, `shell` (`ended` includes `output`) |

### 4. Text, Reasoning, and Tool-Call Streaming Events (14)

| Event `type` | Description | Key `data` Fields |
| --- | --- | --- |
| `session.text.started` / `delta` / `ended` | Assistant text block start, streaming delta, and end | `sessionID`, `assistantMessageID`, `ordinal`, `delta`/`text` |
| `session.reasoning.started` / `delta` / `ended` | Reasoning/thinking block start, streaming delta, and end | `sessionID`, `assistantMessageID`, `ordinal`, `delta`/`text` |
| `session.tool.input.started` / `delta` / `ended` | Tool argument streaming start, delta, and end | `sessionID`, `assistantMessageID`, `id`, `name`/`delta`/`text` |
| `session.tool.called` | Tool invocation dispatched | `sessionID`, `assistantMessageID`, `id`, `input`, `executed` |
| `session.tool.durable` / `session.tool.progress` | Durable intermediate tool state or live progress update | `sessionID`, `assistantMessageID`, `id`, `data`/`metadata` |
| `session.tool.success` / `session.tool.failed` | Tool execution succeeded or failed | `sessionID`, `assistantMessageID`, `id`, `content`/`error` |

### 5. Permission, Form, Terminal, and Background Job Events (16)

| Event `type` | Description | Key `data` Fields |
| --- | --- | --- |
| `permission.asked` / `permission.replied` | Permission requested or answered | `id`/`requestID`, `sessionID`, `action`, `resources` / `reply` |
| `form.created` / `form.replied` / `form.cancelled` | Interactive form created, submitted, or cancelled | `form` / `id`, `sessionID`, `answer` |
| `pty.created` / `updated` / `exited` / `deleted` | Ephemeral PTY lifecycle | `info: Pty` / `id`, `exitCode` |
| `persistent-pty.added` / `updated` / `removed` | Persistent terminal added, updated, or removed | `sessionID`, `terminal` / `ptyID` |
| `shell.created` / `shell.exited` / `shell.deleted` | Non-interactive shell process lifecycle | `info: ShellInfo` / `id`, `exit`, `status` |
| `experimental.job.updated` | Background async job state updated | `info: JobInfo` |

### 6. Location, Config, Filesystem, VCS, Worktree, MCP, TUI, and System Events (34)

| Category | Event `type` List | Description |
| --- | --- | --- |
| Credentials & catalog refreshes (12) | `location.shutdown`, `models-dev.refreshed`, `credential.updated`, `credential.switched`, `integration.updated`, `provider.updated`, `model.updated`, `agent.updated`, `plugin.updated`, `command.updated`, `config.updated`, `skill.updated` | Location unloaded or config/model/plugin/credential catalogs refreshed |
| Projects, files & VCS (6) | `project.updated`, `filesystem.changed`, `reference.updated`, `vcs.branch.updated`, `worktree.updated`, `worktree.resolved` | Project metadata, file changes, branch switches, and worktree state updates |
| MCP, search & extensions (6) | `mcp.status.changed`, `mcp.resources.changed`, `experimental.mcp.event`, `websearch.updated`, `artifact.updated`, `experimental.push.updated` | MCP connection/push events and artifact/push configuration updates (`env_secret.updated` was removed with `env_secrets` in `v2.6.7`) |
| Space sync (3) | `experimental.space.resync`, `experimental.space.updated`, `experimental.space.deleted` | Key-value Space sync events (subscribed via `experimental.space.subscribe`) |
| TUI & installation updates (6) | `tui.prompt.append`, `tui.command.execute`, `tui.toast.show`, `tui.session.select`, `installation.updated`, `installation.update-available` | Client UI bridge events and version upgrade notifications |

---

## Core TypeScript Type Definitions

All types below are exported directly from `@opencode/client` (matching `packages/client/src/promise/generated/types.ts`):

### Sessions, Messages, and Tool States

```typescript
export type SessionInfo = {
  id: string
  parentID?: string
  fork?: { sessionID: string; boundary: { type: "before" | "through"; messageID: string } }
  projectID: string
  agent?: string
  model?: { id: string; providerID: string; variant?: string }
  cost: number
  tokens: {
    input: number
    output: number
    reasoning: number
    cache: { read: number; write: number }
  }
  outcome?: "succeeded" | "failed" | "interrupted"
  time: { created: number; updated: number; busy?: number; idle?: number; viewed?: number; archived?: number }
  title?: string
  subpath?: string
  metadata?: Record<string, JsonValue>
  permissions?: Array<{ action: string; resource: string; effect: "allow" | "deny" | "ask" }>
  revert?: { messageID: string; partID?: string; snapshot?: string; files?: FileDiffInfo[] }
  location: { directory: string }
}

export type SessionMessageAssistant = {
  id: string
  type: "assistant"
  agent: string
  model: { id: string; providerID: string; variant?: string }
  content: Array<
    | { type: "text"; text: string }
    | { type: "reasoning"; text: string }
    | SessionMessageAssistantTool
  >
  time: { created: number; firstToken?: number; streamed?: number; completed?: number }
  finish?: "stop" | "length" | "tool-calls" | "content-filter" | "error" | "unknown"
  cost?: number
  tokens?: TokenUsageInfo
  error?: SessionStructuredError
}

export type SessionMessageAssistantTool = {
  type: "tool"
  id: string
  name: string
  executed?: boolean
  state:
    | { status: "streaming"; input: string }
    | { status: "running"; input: Record<string, JsonValue>; metadata: Record<string, JsonValue>; data?: JsonValue }
    | { status: "completed"; input: Record<string, JsonValue>; content: [ToolContent, ...ToolContent[]]; metadata?: Record<string, JsonValue> }
    | { status: "error"; input: Record<string, JsonValue>; error: SessionStructuredError; content?: [ToolContent, ...ToolContent[]] }
  time: { created: number; ran?: number; completed?: number }
}

export type SessionStructuredError = {
  type: string
  message: string
  status?: number
  response?: { body: string }
  retryAfterMs?: number
}
```

### Permissions, Agents, MCP, and File Diffs

```typescript
export type PermissionRequest = {
  id: string
  sessionID: string
  action: string // e.g., "read" | "edit" | "shell" | "webfetch"
  resources: string[]
  save?: string[]
  metadata?: Record<string, JsonValue>
  source?: { type: "tool"; messageID: string; id: string }
  message?: string
}

export type AgentInfo = {
  id: string
  name: string
  model?: { id: string; providerID: string; variant?: string }
  description?: string
  mode: "subagent" | "primary" | "all"
  hidden: boolean
  color?: string
  steps?: number
  permissions: Array<{ action: string; resource: string; effect: "allow" | "deny" | "ask" }>
}

export type McpServer = {
  name: string
  status:
    | { status: "connected" }
    | { status: "pending" }
    | { status: "disabled" }
    | { status: "failed"; error: string }
    | { status: "needs_auth"; error: string }
  title?: string
  integrationID?: string
}

export type FileDiffInfo = {
  file: string
  patch: string
  additions: number
  deletions: number
  status: "added" | "deleted" | "modified"
  more?: true
}
```

### Client Errors and 46 Server Business Error Guards

`@opencode/client` exports `ClientError` alongside 46 `isXxxError` runtime type guards (most commonly used below):

| Error Category | Type / Guards | Typical HTTP Status |
| --- | --- | --- |
| Transport & protocol errors | `error instanceof ClientError` (inspect `error.reason`) | Network failure, undeclared status, unexpected Content-Type, SSE frame > 16 MiB |
| Auth & access control | `isUnauthorizedError`, `isForbiddenError`, `isServiceUnavailableError` | 401, 403, 503 |
| Request validation & cursors | `isInvalidRequestError`, `isInvalidCursorError`, `isConflictError` | 400, 409 |
| Sessions & messages | `isSessionNotFoundError`, `isSessionBusyError`, `isMessageNotFoundError` | 404, 409 |
| Capabilities & workspace | `isLocationNotFoundError`, `isAgentNotFoundError`, `isModelNotFoundError`, `isUnsupportedModelError`, `isProviderRequestError`, `isPermissionNotFoundError`, `isMcpServerNotFoundError`, `isSkillNotFoundError`, `isFileNotFoundError`, `isWorktreeError` | 400, 404, 502 |
| Forms, automation & RPC | `isFormNotFoundError`, `isFormInvalidAnswerError`, `isFormAlreadySettledError`, `isAutomationNotFoundError`, `isRpcError`, `isRpcInternalError` | 400, 404, 409, 500 |

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Accessing `client.lsp`, `client.formatter`, or `client.tui` returns `undefined` | Those legacy v1 modules were removed in v2 | Check the module overview table at the top and use the corresponding v2 module or event stream |
| Reading `.data.id` on `session.create()` returns `undefined` | Single-resource endpoints auto-unwrap and return `SessionInfo` directly | Access `session.id` directly; only paginated lists and location-scoped endpoints wrap `.data` |
| `permission.reply()` fails with a 400 validation error | Missing `sessionID` or using legacy field names `response` / `reply` | Pass `{ sessionID, requestID, decision: "once" \| "always" \| "reject" }` |
| `client.event.subscribe()` throws a queue overflow error | Blocking or slow serial work in the consumer backed up beyond `4096` events | Filter with `types` to subscribe only to needed events and offload heavy work asynchronously; use `experimental.session.log` for durable per-session replay |
| Calling `session.revert.stage()` throws `SessionBusyError` | Reverting is disallowed while the session is actively running | Call `session.interrupt({ sessionID })` or wait for `experimental.session.wait()` before staging a revert |
| Deprecation warnings on top-level `client.generate.*` or `client.session.wait()` | Those are temporary `@deprecated` aliases kept for migration | Switch to `client.experimental.generate.*` and `client.experimental.session.wait()` |

---

## Lesson Summary

You now have a complete reference for:

1. **Full module map**: All 28 top-level `@opencode/client` modules, 207 endpoint methods, and the four return value unwrapping rules
2. **Core domain APIs**: `session` (34 methods + three-stage revert), cursor-paginated `message`, `permission` (`decision` replies + saved allowlists), `model`/`provider`, `mcp`, `skill`, `worktree`, `vcs`, `shell`/`pty`, `rpc`, and `experimental.automation`
3. **Real-time events and types**: All 107 `V2Event` members over shared SSE connections, core TypeScript types, and `ClientError` + 46 server business error guards

---

## Next Lesson Preview

> Now that you know the full `@opencode/client` API surface, move on to **[5.10c SDK V2: Inside the OpenCode v2 Programmatic Ecosystem](/en/5-advanced/10c-sdk-v2)**.
>
> You'll learn:
> - How `@opencode/sdk`, `@opencode/client`, and `@opencode/ai` work together across real architectures
> - Per-session plugin isolation (`instances`) in `@opencode/sdk` and Cloudflare Durable Object deployment (`@opencode/sdk/workerd`)
> - Calling multi-provider LLMs directly via `@opencode/ai`, plus the experimental image and probabilistic decision APIs

---

## Related Resources

- [5.10a SDK Basics](/en/5-advanced/10a-sdk-basics) - Installation, connection modes, event streaming, and v1 migration guide
- [5.10c SDK V2](/en/5-advanced/10c-sdk-v2) - Deep dive into in-process plugin isolation, Workerd, and `@opencode/ai`
- [5.9b HTTP API Reference](/en/5-advanced/09b-remote-api) - Underlying `/api/*` HTTP contract, `/openapi.json`, and `opencode api`
- [5.25 Git Worktree Workflow](/en/5-advanced/25-git-worktree) - Multi-branch parallel development paired with the `worktree` API

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Feature | File Path | Lines |
| --- | --- | --- |
| `@opencode/client` public exports and subpath configuration | [`packages/client/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/package.json#L12-L28) | 12-28 |
| Promise root exports, `OpenCodeClient`, and `OpenCodeEvent` | [`packages/client/src/promise/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/index.ts#L1-L29) | 1-29 |
| `OpenCode.make()` composing shared events and typed RPC | [`packages/client/src/promise/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/client.ts#L1-L18) | 1-18 |
| Module-level API type aliases (`SessionApi`/`McpApi`/`WorktreeApi`, etc.) | [`packages/client/src/promise/api.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/api.ts#L1-L28) | 1-28 |
| Full generated implementation of 28 top-level modules and 207 methods | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client.ts#L553-L3311) | 553-3311 |
| List of 26 `@deprecated` compatibility aliases | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client.ts#L3312-L3409) | 3312-3409; [`protocol/src/client.ts:80-107`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/client.ts#L80-L107) |
| `experimental.automation.*` (7 automation endpoints) | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client.ts#L1780-L1867) | 1780-1867 |
| `permission.*` (`decision` replies and persisted allowlists) | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client.ts#L2712-L2818) | 2712-2818 |
| `worktree.*` and `vcs.*` implementations | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client.ts#L3082-L3219) | 3082-3219 |
| Strongly typed plugin RPC proxy and event listeners (`makeRpc`) | [`packages/client/src/promise/rpc.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/rpc.ts#L45-L125) | 45-125 |
| Media reference capability wrapper (`withMediaRefs`, `mediaHashFromUri`) | [`packages/client/src/promise/media.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/media.ts#L1-L57) | 1-57 |
| Shared SSE event connection manager (`SharedEvents`) | [`packages/client/src/shared-events.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/shared-events.ts#L1-L164) | 1-164 |
| All 107 `V2Event` union members and `EventSubscribeInput` | [`packages/client/src/promise/generated/types.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/types.ts#L3442-L3550) | 3442-3550; [`L5049-L5159`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/types.ts#L5049-L5159) |
| 46 business error definitions and `isXxxError` runtime guards | [`packages/client/src/promise/generated/types.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/types.ts#L3553-L3903) | 3553-3903 |
| `ClientError` and its 5 error reasons | [`packages/client/src/promise/generated/client-error.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client-error.ts#L1-L17) | 1-17 |
| `@opencode/client/service` background service lifecycle manager | [`packages/client/src/promise/service.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/service.ts#L18-L108) | 18-108 |
| Protocol group mapping and experimental namespace rules | [`packages/protocol/src/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/client.ts#L36-L127) | 36-127 |

**Key Constants and Types**:
- `maxSseEventBytes = 16 * 1024 * 1024`: Single-frame SSE decode buffer cap
- `capacity = 4_096`: Per-subscriber pending event queue cap in `SharedEvents`
- `OpenCodeClient` / `OpenCodeEvent`: Client instance type and full event union type
- `withMediaRefs()`: Enables `X-OpenCode-Capabilities: experimental-media-uri` for on-demand media retrieval

</details>
