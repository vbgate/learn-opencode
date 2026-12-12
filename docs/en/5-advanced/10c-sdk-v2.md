---
title: "OpenCode v2 SDK, Client & @opencode/ai Guide | OpenCode Tutorial"
subtitle: "Complete Guide to OpenCode v2 SDK, Client, and @opencode/ai"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.10c"
duration: "30 minutes"
practice: "40 minutes"
level: "Advanced"
description: "Learn OpenCode v2.5.1's three public packages: in-process @opencode/sdk, remote @opencode/client, and Promise-first @opencode/ai, plus image/decisions APIs."
tags:
  - "SDK"
  - "Client"
  - "AI SDK"
  - "V2"
  - "API"
prerequisite:
  - "5.10a SDK Basics"
  - "5.10b API Reference"
---

# 5.10c SDK V2: Inside the OpenCode v2 Programmatic Ecosystem

> **In one sentence**: OpenCode v2 splits its programmatic stack into three well-scoped public packages—`@opencode/sdk` for embedding the full runtime in-process, `@opencode/client` for remote HTTP communication, and `@opencode/ai` for direct multi-provider model calls—all unified around Promise-first root entry points.

::: warning ⚠️ Version Boundary (Important)
Earlier `v1.x` releases shipped two coexisting entry points (`@opencode-ai/sdk` and `@opencode-ai/sdk/v2`) and split endpoints across two layers (`client.session` and `client.v2.session`). OpenCode v2 completely redesigned the package architecture, npm scope (now `@opencode/*`), and HTTP contract.

This lesson is pinned strictly to OpenCode **`v2.5.1`** source code:
- Starting in **`v2.2.0`**, the root entry point of `@opencode/ai` switched to a Promise API. The Effect API moved to `@opencode/ai/effect`, while `@opencode/ai/promise` and wildcard subpath exports (`./*`) were removed.
- `@opencode/client` is now a public package rather than an internal private package.
- Legacy v1 usage applies only when maintaining older integrations—see [5.10a SDK Basics](/en/5-advanced/10a-sdk-basics) and [5.10b API Reference](/en/5-advanced/10b-sdk-reference).
:::

---

## What You'll Learn

- Distinguish the roles and selection boundaries of `@opencode/sdk`, `@opencode/client`, and `@opencode/ai`
- Embed OpenCode in-process in Node or Bun with zero network overhead using `@opencode/sdk`, and configure per-session isolated plugin instances
- Connect to a local background service or remote OpenCode Server with `@opencode/client` to manage sessions, permissions, and event streams
- Use the correct import paths for `@opencode/ai` (Promise root entry) and `@opencode/ai/effect` (Effect subpath entry)
- Call the experimental image generation (`image`) and decisions generation (`decisions`) APIs
- Smoothly migrate legacy `@opencode-ai/sdk/v2` and pre-`v2.2.0` `@opencode/ai` code to `v2.5.1`

---

## The Three v2 Core Packages at a Glance

If you previously worked with `v1.x`'s `@opencode-ai/sdk/v2`, the biggest surprise is that both package names and responsibilities have been cleanly separated. Each package now owns a distinct concern with zero functional overlap:

```text
Your application code
├── Run the full OpenCode runtime in-process (no port, zero network hops)
│     └─► @opencode/sdk              (Promise root / ./effect / ./workerd)
│
├── Talk over HTTP/SSE to a local background service or remote OpenCode Server
│     └─► @opencode/client           (Promise root / ./service / ./effect / ./solid)
│
└── Bypass sessions and agent loops to call multi-provider LLMs directly with schemas
      └─► @opencode/ai               (Promise root / ./effect / ./providers)
```

| Package | Role | Root Entry (`.`) Style | Effect Entry | Typical Use Cases |
| --- | --- | --- | --- | --- |
| `@opencode/sdk` | In-process embedded host | Promise | `@opencode/sdk/effect` | CI/CD scripts, server-embedded agents, Cloudflare Durable Objects |
| `@opencode/client` | Remote HTTP/SSE client | Promise (zero Effect dependencies) | `@opencode/client/effect` | Web/Desktop UIs, custom CLIs, connecting to remote `opencode serve` |
| `@opencode/ai` | Schema-first model calling layer | Promise (since `v2.2.0`) | `@opencode/ai/effect` | One-shot text/structured output, custom tool loops, direct image/decisions/embedding calls |

::: info 🤔 Why Do All Three Packages Standardize on Promises at the Root?
OpenCode's core runtime is written in Effect, but the vast majority of external scripts, web apps, and automation pipelines are standard `async/await` codebases. After `@opencode/ai` moved its Promise API to the root in `v2.2.0`, every package's root entry exposes standard Promises and `AsyncIterable` streams with no Effect dependency required. If your project already runs on Effect, simply append `/effect` to any package name to get the native Effect API with zero adapter overhead.
:::

---

## 1. `@opencode/ai`: v2.2.0 Entry Redesign and Direct Multimodal Calls

### v2.2.0 Breaking Changes at a Glance

In `v2.1.x` and earlier, `@opencode/ai` exported the Effect API from its root, placed the Promise API at `@opencode/ai/promise`, and exposed a broad `./*` wildcard export in `package.json`. Starting in **`v2.2.0`**, the export contract was tightened to an explicit allowlist:

| Change | Legacy (`v2.1.x` & Earlier) | `v2.5.1` Correct Usage |
| --- | --- | --- |
| Promise API | `import { ai } from "@opencode/ai/promise"` | `import { ai } from "@opencode/ai"` |
| Effect API | `import { ai, AI } from "@opencode/ai"` | `import { ai, AI } from "@opencode/ai/effect"` |
| Internal / arbitrary subpaths | `@opencode/ai/xxx` (relied on `./*` wildcard) | ❌ Removed; use only subpaths explicitly exported in `package.json` |
| Provider imports | Mixed internal paths | `import { openai } from "@opencode/ai/providers"` or `@opencode/ai/providers/<name>` |

At `v2.5.1`, `packages/ai/package.json` explicitly exports these core subpaths:

- `.`: Promise-first API (`ai`, `AI.make`, `tool`, `Media`, `Api`, `Provider`, `AIError`, `Message`, and more)
- `./effect`: Effect-native API (isomorphic `ai`, `AI` Layer, `tool`, `ToolRuntime`, and more)
- `./providers` and `./providers/<provider>[/<capability>]`: Model provider and capability-specific entry points (such as `./providers/openai/images`, `./providers/openai/decisions`, `./providers/anthropic`)
- `./apis`, `./testing`, `./experimental` (`Extraction` and `Realtime`), `./internal`

### Basic Usage via the Promise Root Entry

The default `ai` singleton runs directly on `globalThis.fetch`—you don't need to bootstrap or tear down a runtime manually. `ai.file` and `ai.write` lazily load `node:fs/promises` on first use without requiring an Effect `FileSystem` layer:

```typescript
import { ai, AI, AIError, Message } from "@opencode/ai"
import { openai } from "@opencode/ai/providers"

const provider = openai({ apiKey: process.env.OPENAI_API_KEY })
const model = provider.model("gpt-4o-mini")

// 1. Get plain text directly (throws AIError on length truncation or content moderation)
const answer = await ai.text({ model, prompt: "Introduce OpenCode in one sentence." })
console.log(answer)

// 2. Get the full response (including message, usage, and finish metadata)
const response = await ai.generate({ model, prompt: "List 3 refactoring principles." })
console.log(Message.text(response.message), response.usage?.totalTokens, response.finish.reason)

// 3. Stream output (AsyncIterable<StreamEvent>)
for await (const event of ai.stream({ model, prompt: "Write quicksort pseudocode." })) {
  if (event.type === "text-delta") process.stdout.write(event.text)
}

// 4. Create an isolated instance with AI.make when you need custom fetch or shared middleware
const custom = AI.make({
  middleware: async (request, next) => {
    request.headers.set("x-team", "platform")
    return next(request)
  },
})
try {
  await custom.text({ model, prompt: "Ping" })
} finally {
  await custom.dispose()
}
```

### Using the Effect Subpath (`@opencode/ai/effect`)

In Effect codebases, switch the import path to `@opencode/ai/effect`. The method names and namespaces mirror the Promise API while returning `Effect` and `Stream` values:

```typescript
import { Effect } from "effect"
import { ai, AI, Message } from "@opencode/ai/effect"
import { openai } from "@opencode/ai/providers"

const provider = openai({ apiKey: process.env.OPENAI_API_KEY })

const program = Effect.gen(function* () {
  const response = yield* ai.generate({
    model: provider.model("gpt-4o-mini"),
    system: "Keep responses concise.",
    prompt: "Explain how Prompt Caching works.",
    maxTokens: 120,
  })
  console.log(Message.text(response.message))
})

await Effect.runPromise(program.pipe(Effect.provide(AI.fetchLayer)))
```

---

## 2. `@opencode/sdk`: In-Process Embedded Host

`@opencode/sdk` runs OpenCode Server's full HTTP route graph directly inside your process memory—**it opens no local port and incurs zero network overhead**. Its return values, error type (`ClientError`), request signatures, and `AsyncIterable` event streams match `@opencode/client`.

### Export Paths at a Glance

| Import Path | Purpose |
| --- | --- |
| `@opencode/sdk` | Promise-based embedded host (`OpenCode.create`, `Tool`, `ClientError`, `OpenCodeEvent`) |
| `@opencode/sdk/effect` | Effect-native embedded host (`OpenCode.create`, `OpenCode.layer`, `WorkspaceDriver`, etc.) |
| `@opencode/sdk/environment` / `/effect` | Custom execution environment drivers (file and command execution isolation) |
| `@opencode/sdk/workerd` / `/effect` | Dedicated Cloudflare Durable Object runtime (`OpenCodeWorkerd.create`, `fetch`, `alarm`) |

### Basic Usage

```typescript
import { OpenCode } from "@opencode/sdk"

// Supports automatic disposal via `await using`, or call `await opencode.close()` in `finally`
await using opencode = await OpenCode.create({
  database: { path: "./sessions.db" }, // Defaults to an in-memory database (`:memory:`) when omitted
  log: {
    level: "warn",
    emit: (entry) => console.error(entry.message, entry.attributes, entry.cause),
  },
})

// Create a session: prefer `opencode.sessions` (legacy alias `opencode.session` is deprecated)
const session = await opencode.sessions.create({
  location: { directory: "/path/to/my-project" },
  title: "Automated code audit",
})

// Send a prompt (flat parameters—no nested `body` wrapper)
await opencode.sessions.prompt({
  sessionID: session.id,
  text: "Inspect src/ for any unhandled Promise rejections.",
})

// Wait until the session becomes idle
await opencode.experimental.session.wait({ sessionID: session.id })
```

::: tip 🔌 Dynamic Plugin Registration & Per-Session Plugin Isolation
- **Global host plugins**: Pass Promise plugins at startup via `OpenCode.create({ plugins: [myPlugin] })`, or register them afterward with `await opencode.plugin(myPlugin)` (note that `opencode.plugin` is callable as a function to register a plugin while also exposing `list` / `check` / `update` / `gui` methods).
- **Per-session plugin selection (`instances`)**: When a single working directory serves multiple external threads or tenants concurrently (such as separate Slack threads), pass `instances: { key(session), configure(key) }`. `key` must synchronously derive a stable identifier from `session.metadata`, and `configure` builds a dedicated plugin set per `(key, location)` on cache misses—automatically reconstructing the right plugins from the persisted database after restarts.
:::

### Cloudflare Workerd Embedded Entry

Inside a Cloudflare Durable Object, use `@opencode/sdk/workerd` to maintain a single long-lived host per DO instance instead of instantiating a new host on every request:

```typescript
import { OpenCodeWorkerd } from "@opencode/sdk/workerd"
import myPlugin from "./my-plugin"

export class OpenCodeDO {
  private readonly opencode: Promise<OpenCodeWorkerd.Interface>

  constructor(state: DurableObjectState) {
    this.opencode = state.blockConcurrencyWhile(() =>
      OpenCodeWorkerd.create({
        storage: state.storage,
        config: { default_agent: "build" },
        plugins: [myPlugin],
      }),
    )
  }

  async fetch() {
    const opencode = await this.opencode
    return Response.json(await opencode.server.info())
  }

  async alarm() {
    const opencode = await this.opencode
    await opencode.alarm()
  }
}
```

---

## 3. `@opencode/client`: The Public Remote HTTP Client

Unlike earlier releases, `@opencode/client` is a **public package** in `v2.5.1`, code-generated directly from OpenCode's authoritative Effect `HttpApi` contract. Every endpoint lives under `/api/*`, **eliminating the legacy two-layer split between `client.session` and `client.v2.session`**.

### Export Paths at a Glance

| Import Path | Characteristics & Purpose |
| --- | --- |
| `@opencode/client` (same as `./promise`) | Zero-Effect-dependency Promise client built on `fetch`; exports `OpenCode.make`, `ClientError`, `OpenCodeEvent` |
| `@opencode/client/service` | Local background service discovery and lifecycle management (`discover`, `ensure`, `stop`, `headers`) with no Effect dependency |
| `@opencode/client/effect` | Effect-native HTTP client that re-exports canonical `@opencode/schema` types (`Session.ID`, `Location.Ref`, `Prompt`, etc.); browser-bundleable |
| `@opencode/client/solid` | SolidJS reactive connection and state bindings (used by the Desktop and Web UIs) |
| `@opencode/client/mcp` | MCP client helpers |

### Creating a Remote Client

You can connect directly to a known `baseUrl`, or use `@opencode/client/service` to auto-discover or start the local `opencode serve --service` background daemon:

```typescript
import { OpenCode } from "@opencode/client"
import { ensure, headers } from "@opencode/client/service"

// Option A: Connect to a known remote or local server URL
const remote = OpenCode.make({
  baseUrl: "http://localhost:4096",
  headers: { authorization: "Basic ..." }, // Optional: pass when auth is enabled
})

// Option B: Automatically reuse or launch the local background service
const endpoint = await ensure()
const local = OpenCode.make({
  baseUrl: endpoint.url,
  headers: headers(endpoint),
})
```

### Core Namespaces Quick Reference

The client returned by `OpenCode.make(...)` covers all standard HTTP groups on OpenCode Server. Here are the modules you'll use most often:

| Module | Representative Methods | Description |
| --- | --- | --- |
| `session` | `list` / `create` / `get` / `remove` / `fork` / `prompt` / `command` / `synthetic` / `shell` / `compact` / `interrupt` / `switchModel` / `switchAgent` / `context` / `diff` / `revert.*` / `inbox.*` / `form.*` | Full session lifecycle and control (flat namespace, no `v2.` prefix) |
| `message` | `list({ sessionID, limit?, order?, cursor?, type? })` | Cursor-paginated session message history |
| `permission` | `request.list` / `list` / `get` / `reply` / `saved.*` | Permission inspection, approval responses, and persistent allowlist management |
| `event` | `subscribe({ types? })` | Shared SSE event stream (`AsyncIterable<OpenCodeEvent>`) |
| `plugin` | `list` / `gui` / `check` / `update` | Inspect active plugins, check for updates, and trigger package plugin upgrades |
| `worktree` | `list` / `create` / `remove` / `refresh` | Git worktree management (for daily workflows, see [5.25 Git Worktree](/en/5-advanced/25-git-worktree)) |
| `experimental` | `session.*` / `generate.*` / `voice.*` / `mcp.*` / `file.*` / `config.*` / `usage.*` | Experimental capability suite (`wait`, dynamic instruction entries, image/video/decisions generation, etc.) |
| Other core domains | `server`, `location`, `agent`, `model`, `provider`, `integration`, `mcp`, `credential`, `project`, `form`, `file`, `command`, `skill`, `rpc`, `pty`, `shell`, `reference`, `vcs`, `websearch`, `config` | Server configuration and workspace capabilities |

::: warning ⚠️ Watch Out for Deprecated Top-Level Aliases
In the `v2.5.1` generated client, top-level `client.generate.*`, `client.voice.*`, `client.session.wait`, and `client.session.instructions` exist only as `@deprecated` compatibility aliases and are marked in source for removal in the next minor release. Always call them via `client.experimental.*` in new code (for example, `client.experimental.session.wait` and `client.experimental.generate.image`).
:::

### Permission Approvals and Forms (`v2.5.1` Field Alignment)

Legacy `v1` code used `response` or `reply` as the permission reply field. In `v2.5.1`, this is standardized on **`decision`**, and both `sessionID` and `requestID` are required:

```typescript
// List all pending permission requests for a working directory
const pending = await local.permission.request.list({
  location: { directory: "/path/to/my-project" },
})

for (const req of pending.data) {
  console.log(`[${req.sessionID}] ${req.action}: ${req.resources.join(", ")}`)

  // Reply to a permission request: decision is "once" | "always" | "reject"
  if (req.action === "read") {
    await local.permission.reply({
      sessionID: req.sessionID,
      requestID: req.id,
      decision: "always",
    })
  }
}
```

---

## 4. Experimental Generation APIs: Images and Decisions

OpenCode `v2.5.1` exposes stateless generation endpoints on both the **Server/Client side** (`client.experimental.generate.*`) and the **direct model side** (`@opencode/ai`)—creating no session, adding nothing to conversation history, and running no tool loop:

- **Via `client.experimental.generate.*` (or `opencode.experimental.generate.*`)**: Reuses the provider credentials, model catalog, and enterprise policies already configured on OpenCode Server.
- **Via `@opencode/ai`**: Your application manages its own API keys and calls provider endpoints directly without needing an OpenCode Server.

### Image Generation

#### Option A: Via `@opencode/client` / `@opencode/sdk`

`POST /api/experimental/generate/image` accepts `model` and `prompt`, plus optional reference/edit base `images`, count `n`, aspect ratio `aspect`, and quality tier `resolution` (`"1K" | "2K" | "4K"`, etc.):

```typescript
import { writeFile } from "node:fs/promises"

const result = await local.experimental.generate.image({
  model: { providerID: "openai", id: "gpt-image-2" },
  prompt: "Flat vector illustration of a coastal lighthouse in a clean blue-and-white palette",
  aspect: "16:9",
  resolution: "1K",
  n: 1,
})

// Returns { images: [{ type: "image", data: base64, mime, name? }], cost?, tokens?, native? }
const first = result.images[0]
if (first) {
  await writeFile("./lighthouse.png", Buffer.from(first.data, "base64"))
}
```

#### Option B: Direct Call via `@opencode/ai`

```typescript
import { ai } from "@opencode/ai"
import { openai } from "@opencode/ai/providers"

const provider = openai({ apiKey: process.env.OPENAI_API_KEY })

const generated = await ai.image.generate({
  model: provider.image("gpt-image-2"),
  prompt: "A robot tending a rooftop garden",
  aspect: "1:1",
  resolution: "1K",
})

// Write the returned Media.Asset directly to disk; ai.bytes / ai.base64 / ai.dataUrl are also available
await ai.write(generated.images[0], "./garden.png")
```

> The same namespace also provides text generation (`experimental.generate.text`) and asynchronous video generation (`experimental.generate.video.create` / `.get`). Note that video generation is currently available only on the server and client—`ctx.experimental.generate` inside plugin contexts does not include `video`.

### Decisions Generation

For support ticket triage, content moderation, or risk scoring, prompting a chat model to output JSON and parsing it manually is brittle and gives you no probability distribution over alternatives. OpenCode `v2.5.1` provides a dedicated **Decisions Generation API** that evaluates three strongly typed question kinds against the same input (supporting `text`, `json`, and media parts such as images) in a single call:

| Question Type (`type`) | Answer Payload | Typical Use Cases |
| --- | --- | --- |
| `predicate` | Yes/no `probability` (0–1), optionally bounded with `criteria: { true, false }` | Refund request detection, sensitive-data screening |
| `choice` | Selected `choice` plus per-option `probabilities` | Ticket routing by team, intent classification |
| `score` | Ordinal `score` across `levels`, per-level probabilities, and `confidence` | Urgency tiering, content quality scoring |

#### Option A: Via `@opencode/client` / `@opencode/sdk`

```typescript
const decision = await local.experimental.generate.decisions({
  model: { providerID: "opencode", id: "jev-1.14" },
  input: [
    { type: "text", text: "My order was charged twice. Please refund the duplicate charge right away." },
    { type: "json", value: { orderId: "ORD-9021", amount: 199 } },
  ],
  questions: [
    {
      name: "refund",
      type: "predicate",
      instructions: "Is the customer requesting a refund?",
    },
    {
      name: "department",
      type: "choice",
      instructions: "Which team should handle this ticket?",
      choices: [
        { value: "billing", description: "Billing and refunds" },
        { value: "technical", description: "Technical issues" },
      ],
    },
    {
      name: "urgency",
      type: "score",
      instructions: "How urgent is this issue?",
      levels: [
        { label: "Can wait in queue" },
        { label: "Needs timely response" },
        { label: "Revenue-blocking, handle immediately" },
      ],
    },
  ],
})

// `answers` are returned in the same order as `questions`
for (const ans of decision.answers) {
  console.log(ans.name, ans.type, ans)
}
```

#### Option B: Direct Call via `@opencode/ai`

```typescript
import { ai } from "@opencode/ai"
import { opencode } from "@opencode/ai/providers"

const response = await ai.decision.generate({
  model: opencode({ apiKey: process.env.OPENCODE_API_KEY }).decision("jev-1.14"),
  input: [{ type: "text", text: "I was charged twice. Please refund the duplicate payment." }],
  questions: [
    { name: "refund", type: "predicate", instructions: "Is the customer asking for a refund?" },
  ],
})

console.log(response.answers)
```

---

## Complete Example: Building an In-Process Automation Assistant with `@opencode/sdk`

The following script demonstrates a full end-to-end loop with `@opencode/sdk`: spin up an embedded host, create a session, send a task, auto-approve read-only permissions via event subscription, wait for completion, and inspect token usage and cost:

```typescript
import { OpenCode } from "@opencode/sdk"

async function runTask(directory: string, task: string) {
  await using opencode = await OpenCode.create()

  // 1. Create a session
  const session = await opencode.sessions.create({
    location: { directory },
    title: task.slice(0, 50),
    agent: "build",
  })

  // 2. Subscribe to permission prompts and auto-approve read-only actions
  const controller = new AbortController()
  const watcher = (async () => {
    for await (const event of opencode.events.subscribe({
      types: ["permission.asked"],
      signal: controller.signal,
    })) {
      if (event.data.sessionID !== session.id) continue
      if (event.data.action === "read" || event.data.action === "grep") {
        await opencode.permission.reply({
          sessionID: session.id,
          requestID: event.data.id,
          decision: "always",
        })
      }
    }
  })().catch(() => {})

  try {
    // 3. Send the task prompt
    await opencode.sessions.prompt({
      sessionID: session.id,
      text: task,
    })

    // 4. Wait for the session to finish (experimental API lives under `experimental.session`)
    await opencode.experimental.session.wait({ sessionID: session.id })
  } finally {
    controller.abort()
    await watcher
  }

  // 5. Read the latest assistant message along with token and cost metrics
  const page = await opencode.message.list({ sessionID: session.id, limit: 20, order: "desc" })
  const assistant = page.data.find((msg) => msg.type === "assistant")

  if (assistant) {
    console.log(`Cost: $${assistant.cost ?? 0}`)
    if (assistant.tokens) {
      console.log(`Tokens: input ${assistant.tokens.input} / output ${assistant.tokens.output}`)
    }
  }

  return assistant
}

await runTask("/path/to/my-project", "Analyze the project layout and summarize core module responsibilities")
```

---

## Legacy → `v2.5.1` Migration Reference

If you are upgrading legacy `@opencode-ai/sdk/v2` or `v2.1.x` `@opencode/ai` integrations to `v2.5.1`, double-check these key changes:

| Migration Area | Legacy Usage | `v2.5.1` Correct Usage |
| --- | --- | --- |
| Remote client package | `import { createOpencodeClient } from "@opencode-ai/sdk/v2"` | `import { OpenCode } from "@opencode/client"` + `OpenCode.make({ baseUrl })` |
| In-process embedded host | Subprocess-spawning `createOpencode()` | `import { OpenCode } from "@opencode/sdk"` + `await OpenCode.create()` |
| `@opencode/ai` Promise entry | `import { ai } from "@opencode/ai/promise"` | `import { ai } from "@opencode/ai"` (since `v2.2.0`) |
| `@opencode/ai` Effect entry | `import { ai, AI } from "@opencode/ai"` | `import { ai, AI } from "@opencode/ai/effect"` (since `v2.2.0`) |
| Session control methods | Split across `client.session.*` and `client.v2.session.*` | Unified under `client.session.*` (prefer `opencode.sessions.*` in the SDK) |
| Wait for session idle | `client.v2.session.wait({ sessionID })` | `client.experimental.session.wait({ sessionID })` |
| Read message history | `client.session.messages({ sessionID })` | `client.message.list({ sessionID })` |
| Permission approval fields | `client.permission.reply({ requestID, reply })` | `client.permission.reply({ sessionID, requestID, decision })` |
| Assistant message discriminator | `msg.info.role === "assistant"` | `msg.type === "assistant"` |

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| `Package subpath './promise' is not defined` | Still importing `@opencode/ai/promise` after upgrading to `v2.2.0+` | Import the Promise API directly from `@opencode/ai` |
| Effect code receives a `Promise` instead of an `Effect` after upgrading | `@opencode/ai`'s root entry switched to Promises | Change the import path to `@opencode/ai/effect` |
| Importing `@opencode/ai/<internal-path>` fails | `v2.2.0` removed the `./*` wildcard export | Use only explicit entry points declared in `package.json` (`./providers/...`, `./effect`, `./experimental`, etc.) |
| `client.v2` is `undefined` | Carrying over v1's two-layer `@opencode-ai/sdk/v2` hierarchy | `@opencode/client` is flat—call `client.session.*` and `client.experimental.*` directly |
| `permission.reply` fails validation | Missing `sessionID`, or used `reply` / `response` as the field name | Pass `{ sessionID, requestID, decision: "once" \| "always" \| "reject" }` |
| Process hangs after `OpenCode.create()` | Embedded host and background fibers were never disposed | Use `await using opencode = ...` or call `await opencode.close()` in a `finally` block |
| Deprecation warning when accessing `opencode.session` in the SDK | Singular `session` / `event` aliases on the SDK are slated for removal in the next minor release | Switch to the plural properties `opencode.sessions` and `opencode.events` |

---

## Lesson Summary

You learned:

1. **v2 three-package separation**: `@opencode/sdk` for in-process embedding, `@opencode/client` as the public remote client, and `@opencode/ai` for direct multi-provider model calls
2. **`@opencode/ai` `v2.2.0` redesign**: Promise API promoted to the root entry, Effect API moved to `@opencode/ai/effect`, and `./promise` plus `./*` wildcards removed
3. **Practical `@opencode/sdk` and `@opencode/client` patterns**: `OpenCode.create` / `OpenCode.make`, flat `/api/*` namespaces, per-session plugin isolation (`instances`), and the Workerd entry point
4. **Experimental generation APIs**: Image generation (`experimental.generate.image` / `ai.image.generate`) and decisions generation (`experimental.generate.decisions` / `ai.decision.generate`)

---

## Related Resources

- [5.10a SDK Basics](/en/5-advanced/10a-sdk-basics) — Background on the legacy V1 SDK
- [5.10b API Reference](/en/5-advanced/10b-sdk-reference) — Legacy V1 API reference
- [5.12a Plugin Basics](/en/5-advanced/12a-plugins-basics) — Writing v2 plugins for `@opencode/sdk`
- [5.25 Git Worktree Workflow](/en/5-advanced/25-git-worktree) — Pairing the `worktree` API with isolated workspaces

---

## Appendix: Source Reference

<details>
<summary><strong>Click to expand source locations</strong></summary>

> Target version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| `@opencode/ai` explicit exports manifest | [`packages/ai/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/package.json#L19-L160) | 19-160 |
| `@opencode/ai` Promise root entry (`AI.make`, `ai`, `tool`) | [`packages/ai/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/index.ts#L59-L446) | 59-446 |
| `@opencode/ai/effect` Effect entry | [`packages/ai/src/effect.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/effect.ts#L9-L39) | 9-39 |
| `@opencode/ai/experimental` (`Extraction` / `Realtime`) | [`packages/ai/src/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/experimental.ts#L1-L23) | 1-23 |
| Image generation schemas and event definitions | [`packages/ai/src/image.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/image.ts#L37-L100) | 37-100 |
| Decisions generation question and probabilistic answer schemas | [`packages/ai/src/decision.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/decision.ts#L38-L100) | 38-100 |
| `@opencode/sdk` exports and public package config | [`packages/sdk/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/sdk/package.json#L12-L25) | 12-25 |
| `@opencode/sdk` root exports | [`packages/sdk/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/sdk/src/index.ts#L1-L6) | 1-6 |
| `OpenCode.create`, `InstanceOptions`, and `Interface` | [`packages/sdk/src/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/sdk/src/opencode.ts#L11-L42) | 11-42 |
| `@opencode/sdk/effect` entry and `Interface` | [`packages/sdk/src/effect/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/sdk/src/effect/opencode.ts#L14-L55) | 14-55 |
| `@opencode/sdk/workerd` Durable Object entry | [`packages/sdk/src/workerd.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/sdk/src/workerd.ts#L16-L45) | 16-45 |
| `@opencode/client` public exports config | [`packages/client/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/package.json#L12-L28) | 12-28 |
| `@opencode/client` Promise root export and `OpenCode.make` | [`packages/client/src/promise/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/client.ts#L8-L18) | 8-18 |
| `@opencode/client/service` local background service discovery and startup | [`packages/client/src/promise/service.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/service.ts#L18-L80) | 18-80 |
| `@opencode/client/effect` entry and Schema re-exports | [`packages/client/src/effect/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/effect/index.ts#L6-L54) | 6-54 |
| `experimental.generate.*` (`text` / `image` / `video` / `decisions`) | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client.ts#L1278-L1357) | 1278-1357 |
| `permission.*` (including `reply` using `decision`) | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client.ts#L2712-L2818) | 2712-2818 |
| Deprecated top-level compatibility aliases (`generate`, `session.wait`, etc.) | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client.ts#L3312-L3409) | 3312-3409 |

**Key Exports**:
- `OpenCode.create()` (`@opencode/sdk`): Creates an in-process embedded host exposed via `sessions` / `events` / `plugin`, supporting `await using`
- `OpenCode.make()` (`@opencode/client`): Creates a zero-Effect `fetch`-based remote client targeting unified `/api/*` routes
- `ai` / `AI.make()` (`@opencode/ai`): Promise-first multi-provider model entry point with built-in `text`, `generate`, `stream`, `loop`, `image`, `decision`, `embedding`, `video`, `speech`, and `transcription`

</details>
