---
title: "OpenCode SDK Tutorial: @opencode/client & @opencode/sdk"
subtitle: "Control OpenCode Programmatically with @opencode/client and @opencode/sdk"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.10a"
duration: "25 minutes"
practice: "30 minutes"
level: "Advanced"
description: "Build with the OpenCode v2 SDK: connect remotely via @opencode/client or embed @opencode/sdk in-process, with examples for sessions, SSE streaming, errors, and v1 migration."
tags:
  - "SDK"
  - "Client"
  - "Programming Interface"
  - "Automation"
prerequisite:
  - "5.1 Configuration Guide"
  - "5.9 Remote Development"
---

# 5.10a SDK Basics

> **In one sentence**: Connect to an OpenCode Server over HTTP/SSE with `@opencode/client`, or embed the full runtime directly inside your Node/Bun process with `@opencode/sdk` to build automation scripts and custom integrations with minimal setup.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/10a-sdk-basics-notes.mini.webp"
     alt="5.10a SDK Basics Study Notes"
     data-zoom-src="/images/5-advanced/10a-sdk-basics-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

::: warning ⚠️ Version Boundary (v2.5.1 Architecture Changes)
The legacy `v1` monolithic package `@opencode-ai/sdk`—along with `createOpencode()`, `createOpencodeClient()`, `createOpencodeTui()`, and nested `{ path, body }` request objects—has been completely redesigned in OpenCode v2 and split into focused public packages:
- **`@opencode/client`**: Remote HTTP/SSE client (`OpenCode.make({ baseUrl, headers })`) with zero Effect dependencies, built to connect to a local or remote `opencode serve` instance.
- **`@opencode/sdk`**: In-process embedded host runtime (`await OpenCode.create()`) with no listening port and zero network overhead.

This lesson is aligned strictly with OpenCode **`v2.5.1`** source code. If you are maintaining legacy v1 code, jump to the [v1 → v2.5.1 Migration Table](#migrating-from-v1-opencode-ai-sdk-to-v2-5-1) at the end of this page.
:::

---

## What You'll Learn

- Choose between `@opencode/client` and `@opencode/sdk` for your use case and install the right package
- Integrate with OpenCode in 3 ways: connect directly to a remote server, auto-launch a local background service, or embed zero-port in-process
- Complete the core session loop: create sessions, enqueue prompts, wait for completion, and read paginated replies and costs
- Subscribe to the shared SSE event stream to stream live text output and auto-approve permissions
- Handle `ClientError` and server business error guards cleanly, and release SSE streams and embedded host resources properly

---

## Your Current Challenges

- You want to invoke OpenCode from a Node/TypeScript backend service or CI script
- You need to review dozens of files in batch instead of typing prompts one by one in the terminal
- You want to intercept tool calls and permission prompts so you can wire approvals into your own workflow or bot
- You've seen older docs online and aren't sure which package or entry point to install for `v2.5.1`

---

## SDK Architecture Overview and Package Selection

OpenCode v2's programmatic ecosystem decouples remote communication from in-process embedding into two Promise-first packages with nearly identical interfaces, backed by the same `/api/*` contract and event types:

```text
┌───────────────────────────────────────────────────────────────────┐
│                         Your Application                          │
├─────────────────────────────────┬─────────────────────────────────┤
│       @opencode/client          │          @opencode/sdk          │
│  OpenCode.make({ baseUrl })     │    await OpenCode.create()      │
│  + @opencode/client/service     │  (Full route graph in-process)  │
└────────────────┬────────────────┴────────────────┬────────────────┘
                 │ HTTP /api/* + SSE /api/event    │ In-memory calls (no port)
                 ▼                                 ▼
┌─────────────────────────────────┐ ┌───────────────────────────────┐
│  Local/Remote opencode serve    │ │  In-Process OpenCode Runtime  │
│  (Port 4096, Basic Auth req.)   │ │  (In-memory DB, SQLite opt.)  │
└─────────────────────────────────┘ └───────────────────────────────┘
```

Not sure which one to pick? Use this matrix:

| Dimension | `@opencode/client` | `@opencode/sdk` |
| --- | --- | --- |
| Role | Remote HTTP / SSE client | Full in-process embedded runtime |
| Entry point | `OpenCode.make({ baseUrl, headers })` | `await OpenCode.create(options)` |
| Runtime dependencies | Standard `fetch` only; **zero Effect runtime dependencies** (browser-ready) | Includes the full `@opencode/core` and `@opencode/server` engines |
| Networking & ports | Connects to a running `opencode serve` (local or across machines) | No listening port, zero network hops; shares process lifecycle with the host |
| Typical use cases | Web/Desktop UIs, custom CLIs, connecting to a shared remote server | Standalone automation scripts, CI/CD pipelines, backend-embedded agents |

::: info 🤔 There's Also a Third Package: `@opencode/ai`
If you don't need session history, tool loops, or workspace permissions and just want to call multiple LLM providers directly with a unified schema (text, streaming, images, or decisions), use `@opencode/ai`. For the architecture across all three core packages, per-session plugin isolation, and Cloudflare Workerd deployment, see [5.10c SDK V2](/en/5-advanced/10c-sdk-v2).
:::

---

## 🎒 Prerequisites

- **Runtime**: Node.js 20+ (includes built-in `fetch` and `AbortSignal.timeout`) or Bun 1.2+
- **TypeScript**: 5.2+ (if you plan to use `await using` explicit resource management)
- **Model credentials**: At least one model provider configured locally (for example, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, or an active OpenCode login)

Install the package that matches your integration style (pick one, or install both across separate modules):

```bash
# Option 1: Connect to a running OpenCode Server (lightweight; works in browser or backend)
npm install @opencode/client

# Option 2: Embed the full OpenCode runtime directly in a Node / Bun process
npm install @opencode/sdk
```

> If you use `pnpm` or `bun`, replace `npm install` with `pnpm add` or `bun add`.

---

## Three Ways to Connect and Launch

### Option 1: Connect to a Running Server (`@opencode/client`)

Once `opencode serve` is running locally or on a remote host (see [5.9a Remote Mode Basics](/en/5-advanced/09a-remote-basics)), pass `baseUrl` and a Basic Auth header to `OpenCode.make()`.

```typescript
import { OpenCode } from "@opencode/client"

// The server username is fixed to "opencode"; the password comes from OPENCODE_PASSWORD / OPENCODE_SERVER_PASSWORD
const password = process.env.OPENCODE_PASSWORD ?? ""
const auth = Buffer.from(`opencode:${password}`).toString("base64")

const client = OpenCode.make({
  baseUrl: "http://127.0.0.1:4096",
  headers: {
    authorization: `Basic ${auth}`,
  },
})

// Verify connectivity by querying server metadata
const info = await client.server.info()
console.log(`Connected to OpenCode v${info.version} (PID: ${info.pid})`)
```

**Expected output**:

```text
Connected to OpenCode v2.5.1 (PID: 41820)
```

::: details Encoding Basic Auth in Browsers or Edge Runtimes
Browsers and Cloudflare Workers do not provide Node's `Buffer`. Use `btoa()` instead:

```typescript
const auth = btoa(`opencode:${password}`)
```
:::

#### `ClientOptions` Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `baseUrl` | `string` | Yes | Base URL of the OpenCode Server (supports path prefixes such as `https://dev.example.com/opencode`) |
| `headers` | `RequestInit["headers"]` | No | Default headers attached to every request (e.g., `authorization`, `x-opencode-directory`) |
| `fetch` | `typeof globalThis.fetch` | No | Custom `fetch` implementation for proxies, request logging, or unit tests |

::: tip 💡 How Do You Target Multiple Project Directories?
OpenCode Server is a multi-project process—one server instance can operate on multiple repositories simultaneously. `@opencode/client` does not take a dedicated `directory` init option; instead, you supply the directory flexibly per scope:
- **Global default directory**: Set a default header in `OpenCode.make({ baseUrl, headers: { "x-opencode-directory": "/path/to/repo" } })`.
- **Per-request override**: Pass `location: { directory: "/path/to/other-repo" }` to location-scoped calls (such as `client.file.list({ location: { directory } })`).
- **Session-bound directory**: Call `client.session.create({ location: { directory } })`; subsequent prompts and permission approvals on that session automatically resolve its bound directory on the server.
:::

---

### Option 2: Auto-Discover or Start the Local Background Service (`@opencode/client/service`)

For local scripts and developer tools, starting `opencode serve` manually and copying passwords every time gets tedious fast. The `@opencode/client/service` subpath handles this automatically: it reads `service.json` from the XDG state directory, reuses any healthy, version-compatible local background service, or launches `opencode serve --service` on demand and builds the Basic Auth header for you.

```typescript
import { OpenCode } from "@opencode/client"
import { discover, ensure, headers } from "@opencode/client/service"

// Probe only without launching: returns undefined if no service is running
const existing = await discover()
console.log("Existing background service:", existing?.url ?? "not running")

// Ensure the local background service is running (launches if absent, replaces smoothly if version mismatches)
const endpoint = await ensure({
  onStart: (reason, previousVersion) => {
    console.log(`Starting local service (reason: ${reason}, previous version: ${previousVersion ?? "none"})`)
  },
})

// Attach the local service's Basic Auth header automatically
const client = OpenCode.make({
  baseUrl: endpoint.url,
  headers: headers(endpoint),
})

const info = await client.server.info()
console.log(`Ready: ${endpoint.url} (v${info.version})`)
```

Core functions exported by `@opencode/client/service`:

| Function | Description |
| --- | --- |
| `discover(options?)` | Checks whether a registered local service is ready and version-compatible; returns `Endpoint \| undefined` |
| `ensure(options?)` | Reuses or auto-starts local `opencode serve --service`; supports `version`, `command`, `env`, and `onStart` options |
| `headers(endpoint)` | Builds `{ authorization: "Basic ..." }` request headers from `endpoint.auth` |
| `stop(options?)` | Stops the registered local background service (optional `pty: "handoff" \| "clear"` controls persistent terminals) |

---

### Option 3: In-Process Zero-Port Embedding (`@opencode/sdk`)

When you want a script or backend service to be completely self-contained—no child processes, no open ports, and no passwords to manage—use `OpenCode.create()` from `@opencode/sdk`. It executes the complete OpenCode server route graph directly in process memory and exposes a Promise API that mirrors `@opencode/client`.

```typescript
import { OpenCode } from "@opencode/sdk"

// Uses an in-memory database (:memory:) by default; pass a SQLite file path to persist sessions across restarts
const opencode = await OpenCode.create({
  database: { path: "./sessions.db" },
  log: {
    level: "warn",
    emit: (entry) => console.error(`[${entry.level}] ${entry.message}`, entry.attributes ?? ""),
  },
})

try {
  // Note: @opencode/sdk recommends the plural properties `sessions` and `events`
  const session = await opencode.sessions.create({
    location: { directory: process.cwd() },
    title: "Embedded quick test",
  })
  console.log(`Session created: ${session.id}`)
} finally {
  // Release in-memory routes, background schedulers, and plugin scopes so the process exits cleanly
  await opencode.close()
}
```

If your project enables TypeScript 5.2+ explicit resource management, you can simplify cleanup with `await using`, which invokes `Symbol.asyncDispose` automatically when leaving scope:

```typescript
import { OpenCode } from "@opencode/sdk"

await using opencode = await OpenCode.create()
const info = await opencode.server.info()
console.log(`Embedded runtime version: ${info.version}`)
// close() is called automatically when leaving this scope
```

#### Common `OpenCode.create(options)` Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `database` | `{ path?: string }` | `{ path: ":memory:" }` | SQLite database path; stays in memory if omitted |
| `config` | `{ directory?, project?, claude?, file?, content? }` | Auto-discovered | Controls config loading, or injects raw config text via `content` |
| `log` | `{ level?: LogLevel; emit: (entry) => void }` | Silent | Receives structured logs (`trace` through `fatal`) from the embedded host |
| `plugins` | `ReadonlyArray<Plugin.Plugin>` | `[]` | Global Promise plugins registered at startup (or register later via `await opencode.plugin(p)`) |
| `instances` | `{ key(session), configure(key) }` | None | Dynamically isolates plugin instances by session metadata (multi-tenant/bot threads; see [5.10c](/en/5-advanced/10c-sdk-v2)) |
| `events` | `{ persist?: boolean }` | Enabled | Controls whether session event logs are persisted |
| `fetch` | `typeof globalThis.fetch` | `globalThis.fetch` | Overrides the underlying `fetch` OpenCode uses for LLM providers and remote MCP servers |

::: warning ⚠️ Mind One Naming Difference Between `@opencode/client` and `@opencode/sdk`
- On **`@opencode/client`**, the session and event modules are singular: `client.session.*` and `client.event.subscribe()`.
- On **`@opencode/sdk`**, use the plural properties **`opencode.sessions.*`** and **`opencode.events.subscribe()`**. The singular `opencode.session` and `opencode.event` aliases are marked `@deprecated` in `v2.5.1` and scheduled for removal in the next minor release.
:::

---

## Core Workflows: Step by Step

The four steps below walk through the most common programmatic tasks using `@opencode/client`'s `client`. If you are using `@opencode/sdk`, simply swap `client.session` / `client.event` for `opencode.sessions` / `opencode.events`.

### Step 1: Create and Manage Sessions

One of the biggest ergonomic improvements in the v2 client is **flat parameter passing**: there are no nested `{ path, body, query }` wrappers anymore. In addition, single-resource endpoints automatically unwrap their response object, so you no longer need to write `res.data!.id`.

```typescript
// 1. Create a new session bound to a project directory (returns SessionInfo directly)
const session = await client.session.create({
  location: { directory: "/path/to/my-project" },
  title: "API performance audit",
  agent: "plan",
})
console.log("New session ID:", session.id)

// 2. List sessions for that directory with cursor pagination (returns { data: SessionInfo[], cursor })
const list = await client.session.list({
  directory: "/path/to/my-project",
  limit: 10,
  order: "desc",
})
console.log(`Found ${list.data.length} sessions, next cursor:`, list.cursor.next ?? "none")

// 3. Fetch a single session's details (returns SessionInfo directly, including cumulative cost and tokens)
const detail = await client.session.get({ sessionID: session.id })
console.log(`Title: ${detail.title}, cumulative cost: $${detail.cost}`)

// 4. Update the session title or archive state (204 No Content, returns undefined)
await client.session.update({
  sessionID: session.id,
  title: "API performance audit (completed)",
})

// 5. Delete the session and all child sessions (204 No Content)
await client.session.remove({ sessionID: session.id })
```

**Expected output**:

```text
New session ID: ses_01j...
Found 1 sessions, next cursor: none
Title: API performance audit, cumulative cost: $0
```

---

<AdInArticle />

### Step 2: Send Prompts and Read Replies

::: warning ⚠️ `session.prompt()` Enqueues Asynchronously
In `v2.5.1`, `client.session.prompt()` writes your message to the session inbox, kicks off the agent, and **returns the inbox entry (`SessionInboxUser`) immediately**—it **does not block** until the AI finishes generating.

To get the final AI response, use one of two standard patterns:
1. **Scripts and batch jobs**: Call `client.experimental.session.wait({ sessionID })` to wait until the session becomes idle, then read replies with `client.message.list({ sessionID })`.
2. **Interactive or streaming apps**: Subscribe to `client.event.subscribe()` in parallel to receive streaming deltas and terminal execution events (see Step 3).
:::

```typescript
// 1. Create a session
const session = await client.session.create({
  location: { directory: "/path/to/my-project" },
  title: "Inspect project entry point",
})

// 2. Enqueue a prompt (optional delivery: "steer" | "queue" controls mid-run steering vs. queuing)
const queued = await client.session.prompt({
  sessionID: session.id,
  text: "Read package.json and summarize the tech stack and npm scripts in 3 sentences.",
})
console.log("Enqueued inbox message ID:", queued.id)

// 3. Wait for this session turn to finish
await client.experimental.session.wait({ sessionID: session.id })

// 4. Fetch the latest assistant message in descending order (filtered by type: "assistant")
const page = await client.message.list({
  sessionID: session.id,
  type: "assistant",
  order: "desc",
  limit: 1,
})

const assistant = page.data[0]
if (assistant && assistant.type === "assistant") {
  // Concatenate text parts from the assistant message
  const text = assistant.content
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("")

  console.log("AI reply:\n", text)
  console.log(`Cost: $${assistant.cost ?? 0}`)
  if (assistant.tokens) {
    console.log(`Tokens: input ${assistant.tokens.input} / output ${assistant.tokens.output}`)
  }
}
```

**Why it's designed this way**: Separating prompt delivery from waiting and observation lets your application handle permission approvals, render streaming tokens, cancel runs via `session.interrupt()`, or steer an active agent mid-flight with `delivery: "steer"`.

---

### Step 3: Subscribe to the Live SSE Event Stream and Auto-Approve Permissions

`client.event.subscribe()` returns a standard `AsyncIterable<OpenCodeEvent>`. Internally, `@opencode/client` **multiplexes all concurrent `subscribe()` loops over a single shared SSE connection** (with a `4096`-event in-memory queue cap per subscriber; the underlying connection closes automatically when the last subscriber exits).

Here is how to stream text live, log tool calls, and auto-approve read-only permission requests:

```typescript
const controller = new AbortController()

// Start listening to events in the background
const streamTask = (async () => {
  for await (const event of client.event.subscribe({
    types: [
      "session.text.delta",
      "session.tool.called",
      "permission.asked",
      "session.execution.succeeded",
      "session.execution.failed",
      "session.execution.interrupted",
    ],
    signal: controller.signal,
    onActivity: () => {
      // Fires on every incoming frame, including 15-second heartbeats—useful for custom stall watchdogs
    },
  })) {
    // Note: server.connected always passes through even when `types` is set, so callers can resync after reconnects
    if (event.type === "server.connected") {
      console.log("SSE connected, stream:", event.data.stream)
      continue
    }

    if (event.data.sessionID !== session.id) continue

    switch (event.type) {
      case "session.text.delta":
        process.stdout.write(event.data.delta)
        break

      case "session.tool.called":
        console.log(`\n[Tool called] id=${event.data.id}`)
        break

      case "permission.asked":
        // Auto-approve read-only actions; reject or escalate anything else
        if (event.data.action === "read" || event.data.action === "grep") {
          await client.permission.reply({
            sessionID: event.data.sessionID,
            requestID: event.data.id,
            decision: "always", // "once" | "always" | "reject"
          })
        } else {
          await client.permission.reply({
            sessionID: event.data.sessionID,
            requestID: event.data.id,
            decision: "reject",
            message: "Non-read-only operations are disabled in automation mode",
          })
        }
        break

      case "session.execution.succeeded":
        console.log("\n[Execution succeeded]")
        controller.abort()
        break

      case "session.execution.failed":
        console.error("\n[Execution failed]", event.data.error.message)
        controller.abort()
        break

      case "session.execution.interrupted":
        console.warn("\n[Execution interrupted]", event.data.reason)
        controller.abort()
        break
    }
  }
})()

// Trigger the task and wait for the event loop to finish
await client.session.prompt({
  sessionID: session.id,
  text: "List all exported functions under src and explain what each one does.",
})
await streamTask
```

Quick reference for the highest-frequency events:

| Event `type` | When It Fires | Key `event.data` Fields |
| --- | --- | --- |
| `server.connected` | First frame after establishing SSE (always passes through) | `stream?` |
| `session.text.delta` | Streaming text chunk from the assistant | `sessionID`, `assistantMessageID`, `delta` |
| `session.reasoning.delta` | Streaming reasoning/thinking chunk | `sessionID`, `assistantMessageID`, `delta` |
| `session.tool.called` / `success` / `failed` | Tool invocation triggered, succeeded, or failed | `sessionID`, `id`, `input` / `content` / `error` |
| `permission.asked` | A pending permission approval request is created | `id`, `sessionID`, `action`, `resources` |
| `session.execution.started` / `succeeded` / `failed` / `interrupted` | Session execution starts or reaches a terminal state | `sessionID` (`error` on failure, `reason` on interruption) |
| `session.status` / `session.idle` | Session status updates or transitions to idle | `sessionID`, `status` |

> For the complete list of all 107 event types, see [5.10b API Reference](/en/5-advanced/10b-sdk-reference#complete-event-types-reference).

---

### Step 4: Quick File, Git, and Shell Operations

Beyond sessions and messages, the client includes built-in APIs for reading workspace files, inspecting Git changes, and running non-interactive shell commands:

```typescript
const location = { directory: "/path/to/my-project" }

// 1. List directory entries (returns { location, data: FileSystemEntry[] })
const entries = await client.file.list({ location, path: "src" })
console.log("Entries in src:", entries.data.map((e) => `${e.type}:${e.path}`))

// 2. Fuzzy-find files
const tsFiles = await client.file.find({ location, query: ".ts", type: "file", limit: 20 })
console.log("Matched files:", tsFiles.data.map((e) => e.path))

// 3. Read file contents (returns Uint8Array—decode as UTF-8 or write raw bytes)
const bytes = await client.file.read({ location, path: "package.json" })
const pkgText = new TextDecoder().decode(bytes)
console.log("package.json length:", pkgText.length)

// 4. Query uncommitted Git status (replaces legacy file.status())
const gitStatus = await client.vcs.status({ location })
for (const item of gitStatus.data) {
  console.log(`${item.status}: ${item.file} (+${item.additions}/-${item.deletions})`)
}

// 5. Run a non-interactive shell command in the workspace and read its output
const proc = await client.shell.create({ location, command: "git rev-parse --short HEAD" })
const out = await client.shell.output({ location, id: proc.data.id })
console.log("Current commit:", out.data.output.trim())
```

---

## TypeScript Type Support

Both `@opencode/client` and `@opencode/sdk` ship complete `.d.ts` declarations—no separate `@types/*` packages needed. Import client types, domain models, and module-level interfaces directly as needed:

```typescript
import type {
  // Client and configuration types
  OpenCodeClient,
  ClientOptions,
  RequestOptions,
  OpenCodeEvent,

  // Module interface types (handy when passing sub-APIs into helper functions)
  SessionApi,
  EventApi,
  ModelApi,

  // Core domain data models
  SessionInfo,
  SessionMessageInfo,
  SessionMessageAssistant,
  SessionStructuredError,
  PermissionRequest,
  PermissionReply,
  AgentInfo,
  ModelInfo,
  ProviderInfo,
  McpServer,
  SkillInfo,
  FileDiffInfo,
} from "@opencode/client"
```

When writing reusable helpers, type parameters with `SessionApi` or `OpenCodeClient` so your IDE provides full field autocomplete and exhaustive narrowing across the event union.

---

## Error Handling and Resource Cleanup

Unlike legacy v1, which returned `{ data, error }` tuples, OpenCode `v2.5.1`'s Promise client follows standard JavaScript exception semantics: **successful calls return values directly, and failures throw**. Thrown errors fall into two cleanly distinguishable categories.

### 1. Distinguish Transport Errors from Server Business Errors

- **Client transport / protocol errors**: Throw an instance of `ClientError`, classified into 5 `err.reason` values:

| `ClientError.reason` | Meaning | Common Causes |
| --- | --- | --- |
| `"Transport"` | Network or underlying `fetch` failure | Server not running, connection refused, or request cancelled via `AbortSignal` |
| `"UnexpectedStatus"` | Undeclared HTTP status code returned | Reverse proxy `502`/`504` or unhandled server `500` |
| `"UnsupportedContentType"` | Response `Content-Type` header did not match expectations | Wrong path returned an HTML page instead of JSON or `text/event-stream` |
| `"MalformedResponse"` | JSON parsing failed or body was empty | Proxy truncated response or returned invalid JSON |
| `"SseEventTooLarge"` | Single SSE event exceeded the 16 MiB buffer limit | Extremely large payload or corrupted frame |

- **Declared server business errors**: The server returns a JSON error payload containing `_tag`. The client automatically converts it into a standard `Error` preserving its fields and exports 46 runtime type guards (such as `isUnauthorizedError`, `isSessionNotFoundError`, `isSessionBusyError`, `isInvalidRequestError`, `isPermissionNotFoundError`, and more):

```typescript
import {
  ClientError,
  isInvalidRequestError,
  isSessionBusyError,
  isSessionNotFoundError,
  isUnauthorizedError,
} from "@opencode/client"

try {
  await client.session.get({ sessionID: "ses_not_exists" })
} catch (error) {
  if (isSessionNotFoundError(error)) {
    console.error(`Session not found: ${error.sessionID}`)
  } else if (isUnauthorizedError(error)) {
    console.error("Authentication failed—check OPENCODE_PASSWORD")
  } else if (isSessionBusyError(error)) {
    console.error("Session is currently busy—wait for idle or interrupt it first")
  } else if (isInvalidRequestError(error)) {
    console.error(`Invalid request parameters: ${error.message}`)
  } else if (error instanceof ClientError) {
    console.error(`Client transport/protocol error [${error.reason}]: ${error.message}`)
  } else {
    throw error
  }
}
```

### 2. Request Timeouts and Cancellation (`RequestOptions`)

Every API method accepts an optional second `RequestOptions` argument to attach a per-request timeout signal or override headers:

```typescript
// Add a 5-second timeout and override the working directory header for a single call
const agents = await client.agent.list(undefined, {
  signal: AbortSignal.timeout(5_000),
  headers: { "x-opencode-directory": "/path/to/another-repo" },
})
```

### 3. Resource Cleanup (Preventing Hanging Processes)

Two cleanup habits prevent almost every hanging automation script:

1. **Abort SSE event streams**: Always pass an `AbortController` to `event.subscribe({ signal: controller.signal })` and call `controller.abort()` once the task completes so the underlying long-lived HTTP connection closes immediately.
2. **Close the embedded host**: When using `@opencode/sdk`, the host manages a database handle, background automation schedulers, and plugin scopes. Always use `await using opencode = await OpenCode.create()` or call `await opencode.close()` in a `finally` block—otherwise your Node/Bun process will stay alive after your script finishes.

---

## Hands-On Example: Batch TypeScript Code Review

The complete script below spins up an in-process embedded OpenCode host with `@opencode/sdk`, scans a directory for `.ts` files, streams review findings live, auto-approves only read-only `read` / `grep` / `glob` permissions, and prints total cost and token usage before releasing all resources:

```typescript
import { OpenCode } from "@opencode/sdk"
import { ClientError, isSessionBusyError } from "@opencode/client"

async function batchCodeReview(projectDir: string, subdir = "src") {
  await using opencode = await OpenCode.create({
    log: {
      level: "error",
      emit: (entry) => console.error(`[sdk:${entry.level}]`, entry.message),
    },
  })

  // 1. Find TypeScript files under the target directory
  const found = await opencode.file.find({
    location: { directory: projectDir },
    query: `${subdir}/`,
    type: "file",
    limit: 20,
  })
  const tsFiles = found.data.map((item) => item.path).filter((p) => p.endsWith(".ts"))

  if (tsFiles.length === 0) {
    console.log(`No .ts files found under ${subdir}/`)
    return
  }
  console.log(`Found ${tsFiles.length} TypeScript files; starting review...`)

  // 2. Create a read-only review session (explicitly targeting the plan agent)
  const session = await opencode.sessions.create({
    location: { directory: projectDir },
    title: `Batch code review - ${subdir}`,
    agent: "plan",
  })

  // 3. Listen to streaming text output and permission requests in the background
  const controller = new AbortController()
  const watcher = (async () => {
    for await (const event of opencode.events.subscribe({
      types: ["session.text.delta", "permission.asked", "session.execution.failed"],
      signal: controller.signal,
    })) {
      if (event.type === "server.connected") continue
      if (event.data.sessionID !== session.id) continue

      if (event.type === "session.text.delta") {
        process.stdout.write(event.data.delta)
      } else if (event.type === "permission.asked") {
        const allowReadOnly = ["read", "grep", "glob"].includes(event.data.action)
        await opencode.permission.reply({
          sessionID: session.id,
          requestID: event.data.id,
          decision: allowReadOnly ? "always" : "reject",
          message: allowReadOnly ? undefined : "Code review script only allows read-only inspection",
        })
      } else if (event.type === "session.execution.failed") {
        console.error("\n[Model execution failed]", event.data.error.message)
      }
    }
  })().catch((err) => {
    if (!(err instanceof ClientError && err.reason === "Transport")) console.error(err)
  })

  try {
    // 4. Submit review prompts file by file and wait for each turn to complete
    for (const file of tsFiles) {
      console.log(`\n\n=== Reviewing file: ${file} ===\n`)
      await opencode.sessions.prompt({
        sessionID: session.id,
        text: `Read ${file} and flag potential bugs, unhandled exceptions, and type-safety risks. List concise recommendations ordered by severity without modifying any files.`,
      })
      await opencode.experimental.session.wait({ sessionID: session.id })
    }
  } catch (error) {
    if (isSessionBusyError(error)) {
      console.error("Previous review turn has not finished yet")
    } else {
      throw error
    }
  } finally {
    controller.abort()
    await watcher
  }

  // 5. Read cumulative session cost and token stats
  const summary = await opencode.sessions.get({ sessionID: session.id })
  console.log("\n\n=== Review Complete ===")
  console.log(`Total cost: $${summary.cost.toFixed(4)}`)
  console.log(
    `Total tokens: input ${summary.tokens.input} / output ${summary.tokens.output} / cache read ${summary.tokens.cache.read}`,
  )
}

await batchCodeReview(process.cwd(), "src")
```

---

## Migrating from v1 `@opencode-ai/sdk` to v2.5.1

If you have legacy v1 integrations, use this table to migrate them cleanly to `v2.5.1`:

| Dimension | Legacy v1 (`@opencode-ai/sdk`, deprecated) | `v2.5.1` Equivalent |
| --- | --- | --- |
| Remote client | `createOpencodeClient({ baseUrl, directory })` | `import { OpenCode } from "@opencode/client"` → `OpenCode.make({ baseUrl, headers })` |
| Auto-manage local server | `createOpencode({ port, config })` | `import { ensure, headers } from "@opencode/client/service"`, or embed in-process via `await OpenCode.create()` |
| In-process embedding | Not available (required spawning a child process) | `import { OpenCode } from "@opencode/sdk"` → `await OpenCode.create()` + `await opencode.close()` |
| Launch TUI | `createOpencodeTui(...)` | Removed from SDK; invoke the `opencode` CLI directly for terminal UI |
| Parameter shape | Nested `{ path, query, body }` | Flat parameters everywhere, e.g., `client.session.get({ sessionID })` |
| Return values & errors | Returned `{ data, error }`, needed `throwOnError` | Returns values directly (single resources auto-unwrapped); throws `ClientError` or `_tag` business errors |
| Sending prompts | `session.prompt()` blocked until AI replied | `session.prompt()` enqueues asynchronously and returns immediately; pair with `experimental.session.wait()` or `event.subscribe()` |
| Reading message history | `client.session.messages({ path: { id } })` | `client.message.list({ sessionID, limit?, order?, cursor?, type? })` |
| Deleting / aborting sessions | `session.delete()` / `session.abort()` | `session.remove()` / `session.interrupt()` |
| Permission replies | `postSessionIdPermissionsPermissionId({ body: { response } })` | `client.permission.reply({ sessionID, requestID, decision })` |
| Files & Git status | `find.files()`, `file.status()` | `file.find()`, `vcs.status()` |
| Shell tool & permission name | Legacy tool name deprecated | Standardized on `shell` for both tool and permission action (non-interactive module `client.shell.*`) |
| Auth management module | `client.auth.*` | Split into `client.integration.*` (login flows) and `client.credential.*` (credential storage) |

---

## Checkpoint ✅

- [ ] Tell when to install `@opencode/client` (remote/local server) vs. `@opencode/sdk` (zero-port in-process embedding)
- [ ] Successfully call `client.server.info()` or `await OpenCode.create()` and print the runtime version
- [ ] Run the full chain: `session.create` → `session.prompt` → `experimental.session.wait` → `message.list`
- [ ] Stream live text with `event.subscribe({ types, signal })` and answer `permission.asked` using `decision`
- [ ] Distinguish transport vs. business errors with `ClientError` and guards like `isSessionNotFoundError`, and clean up both the host and SSE streams

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| `ClientError: Transport` (connection refused) | Target `opencode serve` isn't running or the port is wrong | Start `opencode serve`, use `ensure()` from `@opencode/client/service` for local scripts, or switch to `@opencode/sdk` |
| `UnauthorizedError` (401) | `v2.5.1` always enforces Basic Auth; header missing or password mismatch | Pass `headers: { authorization: "Basic " + ... }` with fixed username `opencode` |
| `session.prompt()` returns immediately with no AI reply | `prompt` enqueues asynchronously without waiting for generation | Follow with `experimental.session.wait({ sessionID })` or watch terminal events via `event.subscribe()` |
| `ClientError: UnsupportedContentType` | Request hit a non-`/api/*` path and fell back to the Web UI HTML | Verify `baseUrl` points to the server root and avoid hand-building legacy v1 paths |
| Process hangs after finishing a `@opencode/sdk` script | Embedded host's background schedulers and database handle were not closed | Use `await using opencode = await OpenCode.create()` or call `await opencode.close()` in `finally` |
| Deprecation warning when calling `opencode.session` on `@opencode/sdk` | Singular `session` / `event` aliases are scheduled for removal in the next minor release | Switch to plural `opencode.sessions` and `opencode.events` |
| `file.read()` returns binary bytes/object instead of a string | `file.read()` returns raw `Uint8Array` bytes | Decode text files with `new TextDecoder().decode(bytes)` |

---

## Lesson Summary

You learned:

1. **Two-package architecture**: `@opencode/client` provides zero-Effect-dependency HTTP/SSE access to remote servers, while `@opencode/sdk` embeds the full runtime in-process with zero ports
2. **Three ways to connect**: `OpenCode.make({ baseUrl, headers })` for direct connections, `ensure()` from `@opencode/client/service` for local background services, and `await OpenCode.create()` for in-process embedding
3. **Core workflow loop**: Create sessions with flat parameters → enqueue async `prompt` + wait via `experimental.session.wait()` or stream via `event.subscribe()` → read replies and costs via `message.list()`
4. **Production hygiene**: Separate transport and domain errors with `ClientError` + `isXxxError` guards, cancel SSE with `AbortController`, and dispose embedded hosts with `await using` / `close()`

---

## Related Resources

- [5.10b API Reference](/en/5-advanced/10b-sdk-reference) - Complete reference for all 28 `@opencode/client` modules and 107 event types
- [5.10c SDK V2](/en/5-advanced/10c-sdk-v2) - Deep dive into `@opencode/sdk`, per-session `instances` plugin isolation, Workerd, and direct `@opencode/ai` calls
- [5.9a Remote Mode Basics](/en/5-advanced/09a-remote-basics) - Running `opencode serve`, background services, and authentication
- [5.9b HTTP API Reference](/en/5-advanced/09b-remote-api) - Underlying `/api/*` HTTP endpoints and debugging with `opencode api`
- [5.12a Plugin Basics](/en/5-advanced/12a-plugins-basics) - Building custom plugins for the embedded runtime

---

## Next Lesson Preview

> Up next is **[5.10b API Reference](/en/5-advanced/10b-sdk-reference)**.
>
> You'll learn:
> - Signatures and return value conventions for all 28 top-level `@opencode/client` modules (207 stable and experimental methods)
> - Practical patterns for `session`, `permission`, `model`, `provider`, `mcp`, `skill`, `worktree`, `vcs`, and `experimental.automation`
> - All 107 real-time event types and core TypeScript definitions

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Feature | File Path | Lines |
| --- | --- | --- |
| `@opencode/client` package metadata and public export map | [`packages/client/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/package.json#L1-L28) | 1-28 |
| `@opencode/client` Promise root exports (`OpenCode`, type aliases, `OpenCodeClient`) | [`packages/client/src/promise/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/index.ts#L1-L29) | 1-29 |
| `OpenCode.make()` composing shared `event` stream and typed `rpc` | [`packages/client/src/promise/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/client.ts#L1-L18) | 1-18 |
| `ClientOptions`, `RequestOptions`, request execution, and SSE error handling | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client.ts#L404-L552) | 404-552 |
| `ClientError` and its 5 `ClientErrorReason` values | [`packages/client/src/promise/generated/client-error.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client-error.ts#L1-L17) | 1-17 |
| Shared SSE subscriber (4096 queue cap, `server.connected` pass-through) | [`packages/client/src/shared-events.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/shared-events.ts#L1-L164) | 1-164 |
| `@opencode/client/service` local background service discovery and startup | [`packages/client/src/promise/service.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/service.ts#L18-L108) | 18-108 |
| Local service Basic Auth header builder `headers(endpoint)` | [`packages/client/src/service-probe.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/service-probe.ts#L95-L102) | 95-102 |
| `@opencode/sdk` package metadata and export paths | [`packages/sdk/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/sdk/package.json#L1-L25) | 1-25 |
| `@opencode/sdk` `OpenCode.create()`, `CreateOptions`, and `Interface` (`sessions`/`events`/`close`) | [`packages/sdk/src/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/sdk/src/opencode.ts#L1-L42) | 1-42 |
| Embedded host `AppOptions` (`database`/`config`/`events`/`fetch`) | [`packages/server/src/options.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/options.ts#L8-L55) | 8-55 |
| Declared server business error types and `isXxxError` runtime guards | [`packages/client/src/promise/generated/types.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/types.ts#L3553-L3903) | 3553-3903 |
| Built-in Shell tool name and permission action `shell` | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L35) | 33-35; [`permissions.ts:40-46`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/shell/permissions.ts#L40-L46) |

**Key Exports**:
- `OpenCode.make(options)` (`@opencode/client`): Creates a `fetch`-based remote client
- `ensure()` / `discover()` / `headers()` / `stop()` (`@opencode/client/service`): Manages local background service connections
- `OpenCode.create(options)` (`@opencode/sdk`): Creates an in-process embedded host supporting `close()` and `Symbol.asyncDispose`
- `ClientError` and guards like `isSessionNotFoundError()`: Distinguish transport failures from declared server business errors

</details>
