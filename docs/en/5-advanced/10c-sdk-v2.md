---
title: "OpenCode v2 SDK, Client & @opencode/ai Guide | OpenCode Tutorial"
subtitle: "Complete Guide to OpenCode v2 SDK, Client, and @opencode/ai"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.10c"
duration: "35 minutes"
practice: "40 minutes"
level: "Advanced"
description: "Learn OpenCode v2.6.2's SDK, client, and the reworked @opencode/ai: AIError.*, layerFetch, await using, image and decisions APIs, plus migration tips."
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

> **In one sentence**: OpenCode v2 splits its programmatic stack into three well-scoped public packages—`@opencode/sdk` embeds the full runtime in-process, `@opencode/client` handles remote HTTP communication, and `@opencode/ai` calls multi-provider models directly—with all three root entry points unified on a Promise-first API.

::: warning ⚠️ Version Boundary (Important)
Earlier `v1.x` releases shipped two coexisting entry points (`@opencode-ai/sdk` and `@opencode-ai/sdk/v2`) and split endpoints across two layers (`client.session` and `client.v2.session`). OpenCode v2 completely redesigned the package architecture, npm scope (now `@opencode/*`), and HTTP contract.

This lesson is pinned strictly to OpenCode **`v2.6.2`** source code:
- Since **`v2.2.0`**, the root entry point of `@opencode/ai` is a Promise API, the Effect API lives at `@opencode/ai/effect`, and both `@opencode/ai/promise` and the wildcard subpath export (`./*`) have been removed.
- **`v2.6` shipped a batch of breaking changes to `@opencode/ai`** (relative to the previous published release, `2.5.1`): error classes were consolidated under `AIError.*`, Effect Layers were renamed (`AI.fetchLayer` → `AI.layerFetch`, etc.), and `ai.object`, the `./internal` export, and `openaiCompatibleResponses` were removed. If you are upgrading from `2.5.1`, read the "v2.6 Breaking Changes at a Glance" section below first.
- `@opencode/client` is now a public package rather than an internal private package; `v2.6` added endpoints for speech synthesis, transcription, automation updates, session media assets, and more.
- Legacy v1 usage applies only when maintaining older integrations—see [5.10a SDK Basics](/en/5-advanced/10a-sdk-basics) and [5.10b API Reference](/en/5-advanced/10b-sdk-reference).
:::

---

## What You'll Learn

- Distinguish the roles and selection boundaries of `@opencode/sdk`, `@opencode/client`, and `@opencode/ai`
- Embed OpenCode in-process in Node or Bun with zero network overhead using `@opencode/sdk`, and configure per-session isolated plugin instances
- Connect to a local background service or remote OpenCode Server with `@opencode/client` to manage sessions, permissions, and event streams
- Master the correct import paths for `@opencode/ai` (Promise root entry) and `@opencode/ai/effect` (Effect subpath entry)
- Write code against the new `v2.6` contract: narrow errors with `AIError.*`, provide Layers with `AI.layerFetch`, and release clients automatically with `await using`
- Call the experimental image generation (`image`) and decisions generation (`decisions`) APIs
- Smoothly migrate legacy `@opencode-ai/sdk/v2` and `2.5.1` `@opencode/ai` code to `v2.6.2`

---

## The Three v2 Core Packages at a Glance

If you previously worked with `v1.x`'s `@opencode-ai/sdk/v2`, the first thing that trips people up is that the package names have changed and the responsibilities are now cleanly split. Each package owns its own concern today, with zero functional overlap:

```text
Your application code
├── Run the full OpenCode runtime in-process (no port, zero network hops)
│     └─► @opencode/sdk              (Promise root / ./effect / ./workerd)
│
├── Talk over HTTP/SSE to a local background service or remote OpenCode Server
│     └─► @opencode/client           (Promise root / ./service / ./effect / ./solid)
│
└── Bypass sessions and agent loops to call each provider's LLMs directly via Schema
      └─► @opencode/ai               (Promise root / ./effect / ./providers)
```

| Package | Role | Root Entry (`.`) Style | Effect Entry | Typical Use Cases |
| --- | --- | --- | --- | --- |
| `@opencode/sdk` | In-process embedded host | Promise | `@opencode/sdk/effect` | CI/CD scripts, server-embedded agents, Cloudflare Durable Objects |
| `@opencode/client` | Remote HTTP/SSE client | Promise (zero Effect dependencies) | `@opencode/client/effect` | Web/Desktop frontends, custom CLIs, connecting to a remote `opencode serve` |
| `@opencode/ai` | Schema-first model calling layer | Promise (since `v2.2.0`) | `@opencode/ai/effect` | One-shot text, custom tool loops, direct image/decisions/embedding calls |

::: info 🤔 Why Do All Three Packages Standardize on Promises at the Root?
OpenCode's core runtime is written in Effect, but the vast majority of external scripts, web apps, and automation pipelines are standard `async/await` codebases. Since `@opencode/ai` was adjusted in `v2.2.0`, every package's root entry exposes standard Promises and `AsyncIterable` streams with no Effect dependency required. If your project already runs on Effect, simply append `/effect` to any package name to get the native Effect API with zero adapter overhead.
:::

---

## 1. `@opencode/ai`: Entry Redesign, v2.6 Breaking Changes, and Direct Multimodal Calls

### Entry Points and Export Manifest (v2.6.2)

In `v2.1.x` and earlier, `@opencode/ai` exported the Effect API from its root, placed the Promise API at `@opencode/ai/promise`, and exposed a broad `./*` wildcard export in `package.json`. Since **`v2.2.0`**, the export contract has been tightened to an explicit allowlist:

| Change | Legacy (v2.1.x & Earlier) | v2.6.2 Correct Usage |
| --- | --- | --- |
| Promise API | `import { ai } from "@opencode/ai/promise"` | `import { ai } from "@opencode/ai"` |
| Effect API | `import { ai, AI } from "@opencode/ai"` | `import { ai, AI } from "@opencode/ai/effect"` |
| Internal / arbitrary subpaths | `@opencode/ai/xxx` (relied on the `./*` wildcard) | ❌ Removed; use only subpaths explicitly exported in `package.json` |
| Provider imports | Mixed internal paths | `import { openai } from "@opencode/ai/providers"` or `@opencode/ai/providers/<name>` |

At `v2.6.2`, `packages/ai/package.json` explicitly exports these core subpaths:

- `.`: Promise-first API (`ai`, `AI.make`, `tool`, `Api`, `Provider`, `AIError`, `Message`, `Media`, `WebSocket`, etc.)
- `./effect`: Effect-native API (isomorphic `ai`, `AI` Layers, `tool`, `ToolRuntime`, `WebSocket.layer`, etc.)
- `./providers` and `./providers/<provider>[/<capability>]`: 38 provider functions plus capability-specific entry points (such as `./providers/openai/images`, `./providers/openai/decisions`, and `./providers/anthropic`)
- `./apis`: 11 reusable wire APIs (`ChatCompletions`, `Responses`, `Messages`, `Gemini`, `Interactions`, `Converse`, `CohereChat`, `MistralChat`, `OpenAIImages`, `OpenAIEmbeddings`, `SystemOne`) for assembling custom providers via `Provider.make(...)`
- `./testing` (`TestLLM`, `TestAI`) and `./experimental` (`Extraction` and `Realtime`, Effect only)

::: danger ❌ Entry Points That No Longer Exist as of `v2.6`
- `@opencode/ai/internal`: removed with no replacement entry point—switch to the public exports listed above.
- `@opencode/ai/providers/openai-compatible-responses` and the `openaiCompatibleResponses` function: removed. Use `openaiCompatible({ baseURL }).model(id, { api: "responses" })` instead, or import `@opencode/ai/providers/openai-compatible/responses`.
:::

### v2.6 Breaking Changes at a Glance (Required Reading When Upgrading from 2.5.1)

`packages/ai/CHANGELOG.md` marks every breaking adjustment relative to `2.5.1` as **Breaking**. These are the ones most likely to trip you up during an upgrade:

| Migration Area | 2.5.1 Usage | v2.6.2 Usage |
| --- | --- | --- |
| Error classes | Standalone top-level classes such as `RateLimitError`, `TransportError`, and `AnswerCutOffError` | All consolidated as static members of `AIError`: `new AIError({ reason: new AIError.RateLimit({ message }) })`, then narrow on `error.reason._tag` |
| Error tags | `ContentPolicy` / `ProviderInternal` / `UnknownProvider` / `Transport` / `InvalidProviderOutput` / `UnsupportedOperation` / `AnswerCutOff` | Now `ContentFilter` / `Provider` / `Network` / `InvalidOutput` / `Unsupported` / `Incomplete` (`ProviderInternal` and `UnknownProvider` merged into `Provider`, distinguished by `problem: "internal" \| "incomplete-stream" \| "unknown"`); `ProviderConfiguration`, `ContextOverflow`, `PayloadTooLarge`, `MediaLimit`, and `InvalidReasoning` became standalone reasons |
| Effect Layers | `AI.fetchLayer`, `AI.middleware`, `TestLLM.testLayer` | `AI.layerFetch`, `AI.layerMiddleware`, `TestLLM.layer` |
| `Provider` import | `import { Provider } from "@opencode/ai/providers"` | `import { Provider } from "@opencode/ai"` or `"@opencode/ai/effect"` |
| `LanguageModel` | Usable as both a value and a type | Type-only export (`import type`); models are always created through a provider function (`openai().model(id)`) or the `model` export of a provider path, and every provider path also exports `Settings` |
| `Media.Asset` | Carried instance I/O methods such as `.bytes()` | Plain record; read and write through `ai.bytes` / `ai.base64` / `ai.dataUrl` / `ai.chunks` / `ai.materialize` / `ai.file` / `ai.write` instead |
| `ai.text` input | Accepted `tools` or a prebuilt `LLMRequest` | Accepts plain input only; use `ai.generate` / `ai.stream` / `ai.loop` when you need `tools` or a prebuilt request |
| `ai.text` result | Returned text even when the finish reason was not `stop` | Any finish reason other than `stop` throws an `AIError` (`Incomplete`); `error.reason.finish` explains why and `error.partial` holds the content that already arrived |
| String tool results | Encoded as JSON by default | `Message.tool(...)` and `ToolResultValue.make(...)` default to `{ type: "text" }` encoding |
| `TextPart.make` | Positional arguments only (text first) | Now also accepts an object argument, `TextPart.make({ text: "..." })`; `TextPart.make("...")` still works |
| Disposed clients | No validation | Calling any method on a `dispose()`d `AI.make(...)` client throws an `AIError` (`InvalidRequest`: `"client is disposed"`) |

**Removed and requiring rewrites**:

- **Structured output**: `ai.object`, the `schema` option on `generate` / `stream` / `loop`, and `ObjectResponse` are all gone. The common replacement is to declare your output schema as a tool's `output` and run a tool loop with `ai.loop` to obtain a validated structured result.
- **Legacy error and type aliases**: `error.details`, `AIErrorDetails`, `AIErrorKind`, the various `*ModelOptions`, `ToolOutput`, `CollectResult`, `ToolSettlement`, `LanguageModelInput`, and `LanguageModelNativeOptions` were deleted—use `ModelOptions`, `NativeOptionsOf`, `Collected`, and `ToolResultValue` instead.
- **Local validation**: duplicate tool names among siblings in `ai.request` (including within a namespace) and invalid media parameters (image `n <= 0`, video `duration <= 0`, speech `speed <= 0`, transcription `speakers <= 0`, empty embedding `values`, embedding `dimensions <= 0`) now throw an `AIError` (`InvalidRequest`) locally without ever sending a request.

### Basic Usage via the Promise Root Entry

The default `ai` singleton runs directly on `globalThis.fetch`—you don't need to bootstrap or tear down a runtime manually. `ai.file` and `ai.write` lazily load `node:fs/promises` on first use, so there is no need to configure an Effect `FileSystem` layer:

```typescript
import { ai, AI, AIError, Message } from "@opencode/ai"
import { openai } from "@opencode/ai/providers"

const provider = openai({ apiKey: process.env.OPENAI_API_KEY })
const model = provider.model("gpt-4o-mini")

// 1. Get plain text directly. Accepts plain input only (no tools); throws AIError on length truncation or content filtering
const answer = await ai.text({ model, prompt: "Introduce OpenCode in one sentence." })
console.log(answer)

// 2. Get the full response (including message, usage, and finish)
const response = await ai.generate({ model, prompt: "List 3 refactoring principles." })
console.log(Message.text(response.message), response.usage?.totalTokens, response.finish.reason)

// 3. Stream output (AsyncIterable<StreamEvent>)
for await (const event of ai.stream({ model, prompt: "Write quicksort pseudocode." })) {
  if (event.type === "text-delta") process.stdout.write(event.text)
}

// 4. Use AI.make to build an isolated client when you need a custom fetch, shared request middleware, or WebSocket
//    Since v2.6 the client implements Symbol.asyncDispose, so `await using` releases it automatically when it leaves scope
await using custom = AI.make({
  middleware: async (request, next) => {
    request.headers.set("x-team", "platform")
    return next(request)
  },
})
const pong = await custom.text({ model, prompt: "Ping" })
```

::: tip 💡 `AI.make`: Three Ways to Isolate a Client
All three options on `AI.make({ fetch, middleware, webSocket })` are optional: `fetch` takes over every request and download the client issues; `middleware` runs as the outermost wrapper for all requests (a per-call `middleware` is wrapped inside it); and `webSocket: true` gives the client a dedicated connection pool that is closed together on `dispose()`. The default `ai` singleton has no `dispose`—it creates its runtime on demand and holds no resources that need releasing.
:::

### The Unified Error Model: `AIError.*`

Since `v2.6`, every failure is the same `AIError`—only the `reason` differs. `reason` is a plain-data union tagged with `_tag`, with 17 variants in total: `RateLimit`, `QuotaExceeded`, `ContextOverflow`, `PayloadTooLarge`, `MediaLimit`, `InvalidReasoning`, `InvalidRequest`, `Authentication`, `ContentFilter`, `Provider`, `InvalidOutput`, `Timeout`, `Network`, `Unsupported`, `ProviderConfiguration`, `Incomplete`, and `JobIncomplete`. `AIError` also exposes `status`, `code`, `retryAfterMs`, and `isRetryable` at the top level, so you don't have to dig into `reason` every time:

```typescript
import { AI, AIError, isContextOverflow, isRetryable } from "@opencode/ai"
import { openai } from "@opencode/ai/providers"

const ai = AI.make()
const model = openai().model("gpt-4o-mini")

const describe = (error: unknown) => {
  if (!(error instanceof AIError)) throw error
  switch (error.reason._tag) {
    case "RateLimit":
      return `Rate limited, retry after ${error.reason.retryAfterMs ?? 1000}ms`
    case "InvalidRequest":
      return `Request rejected: ${error.reason.http?.status} ${error.reason.code}`
    case "Incomplete":
      // Reached when ai.text is truncated by maxTokens; partial holds the content that already arrived
      return `Output incomplete (${error.reason.finish.reason}), received so far: ${error.partial?.text ?? ""}`
    default:
      return error.reason._tag
  }
}

const text = await ai
  .text({ model, prompt: "Write a very long poem.", maxTokens: 16 })
  .catch(describe)
console.log(text)

// Both helpers accept unknown: they return false for anything that is not an AIError
const judge = (error: unknown) => ({ retry: isRetryable(error), overflow: isContextOverflow(error) })
```

`isRetryable(error)` and `isContextOverflow(error)` are two helper functions exported with the package: the former answers "could resending the request as-is possibly succeed?", while the latter tells you whether the context window was exceeded. The `AIError` in `@opencode/ai` and `@opencode/ai/effect` is the same runtime class, so `instanceof` works across both entry points.

### New Capabilities at a Glance: `Api.make`, Async Tools, `videoRead()`, and Pooled WebSocket

**`Api.make`: plug in a custom language API with one function**. For services or protocols `@opencode/ai` doesn't natively support, a single `async *stream` wraps them into a language API that you hand to `Provider.make` to expose a model. Requests go through the client's `fetch`, so timeouts, TLS, middleware, and error classification all apply:

```typescript
import { Api, Provider, StreamEvent } from "@opencode/ai"

const completions = Api.make({
  name: "plain-completions",
  kind: "language",
  // The last event must be finish; a thrown failed Response is classified just like the built-in APIs
  async *stream(request, { fetch, apiKey }) {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: request.model.id, messages: [] /* build as needed */ }),
    })
    if (!response.ok) throw response
    const body = await response.json()
    yield StreamEvent.textDelta({ id: "text-0", text: body.choices[0].message.content })
    yield StreamEvent.finish({ reason: "stop" })
  },
})

const custom = Provider.make({
  id: "custom",
  auth: Provider.apiKey("OPENAI_API_KEY"),
  apis: { language: completions },
})
```

**Async tools for OpenAI Responses**. Once a tool is marked `async: true`, you can return a placeholder result with `running: true` so the model keeps going, then supply the final result in a later request under the same call ID. Only models that declare `capabilities.tools.async` (such as the GPT-6 series in the built-in catalog) run truly asynchronously; other protocols fold the final result back into an ordinary call:

```typescript
import { Schema } from "effect"
import { Message, tool } from "@opencode/ai"

const weather = tool({
  name: "get_weather",
  description: "Look up the weather for a city; the result arrives later",
  input: Schema.Struct({ city: Schema.String }),
  async: true,
})

// call comes from the previous response: Message.toolCalls(response.message)[0]
// First turn: tell the model "lookup in progress" so it can move on to other work
Message.tool({ id: call.id, name: call.name, result: "Started.", resultType: "text", running: true })
// Later: supply the final result under the same call.id
Message.tool({ id: call.id, name: call.name, result: "22°C and clear", resultType: "text" })
```

**Promise tools now receive `context.signal`**. Since `v2.6`, `ToolRuntime.dispatch` passes a `signal` to the Promise executor of `tool({ execute })`, and that signal aborts when the call is interrupted. Read `context.signal` inside `execute(input, context)` and pass it to `fetch` and similar calls to get cooperative cancellation.

**OpenAI video understanding**. `videoRead()` (from `@opencode/ai/providers/openai`) declares OpenAI's hosted `video_read` tool and pairs with `Media.ref("openai", fileID, "video/mp4")` to reference an uploaded video; it is available on the Responses protocol only.

**Pooled WebSocket**. OpenAI Responses can run over WebSocket, reusing one connection per session so that subsequent calls send only the new input:

```typescript
import { AI, Message, WebSocket } from "@opencode/ai"
import { openai } from "@opencode/ai/providers"

// Time units on the Promise entry are milliseconds; the pool outlives the client, so remember to call closeAll() when done
const pool = WebSocket.pool({ closeIdleAfter: 10 * 60_000, fallback: "never" })
await using ai = AI.make({ webSocket: pool })
const model = openai().model("gpt-4o-mini")

const first = await ai.generate(
  { model, messages: [Message.user("Remember the number 7 and reply only with ok")] },
  { webSocket: { session: "chat-123" } },
)
const second = await ai.generate(
  { model, messages: [Message.user("Remember the number 7 and reply only with ok"), first.message, Message.user("Which number did I ask you to remember?")] },
  { webSocket: { session: "chat-123", idleTimeout: 60_000 } },
)
await pool.close("chat-123") // or pool.closeAll()
```

::: info 🤔 How Does the Pool Rotate Connections by Default?
`WebSocket.pool({ rotateAfter, closeIdleAfter, fallback, onEvent, onHandshake, onSend, onReceive })`: `rotateAfter` defaults to 55 minutes (OpenAI's hard cap is 60 minutes); setting `closeIdleAfter` closes idle connections; the per-frame limit is 16 MiB; and on connection failure or close code `1009` it falls back to HTTP, while `fallback: "never"` means fail rather than fall back.
:::

### Using the Effect Subpath (`@opencode/ai/effect`)

In Effect codebases, switch the import path to `@opencode/ai/effect`. The method names and namespaces mirror the Promise API while returning `Effect` and `Stream` values. Note that the Layer is now named `AI.layerFetch`, and time parameters accept Effect's `Duration.Input`:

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

// Renamed in v2.6: AI.fetchLayer → AI.layerFetch
await Effect.runPromise(program.pipe(Effect.provide(AI.layerFetch)))
```

| Purpose | v2.6.2 Usage | Notes |
| --- | --- | --- |
| Default `fetch`-based Layer | `Effect.provide(AI.layerFetch)` | The built-in `fetch` HTTP layer; middleware and connection pools can be layered on top |
| Add global middleware | `AI.layerMiddleware(fn, base?)` | When `base` is omitted, it layers on top of `layerFetch` by default |
| Wrap middleware around a single call | `AI.withMiddleware(fn)(effectOrStream)` | Narrower scope; affects only that one call |
| WebSocket Layer | `Layer.mergeAll(AI.layerFetch, WebSocket.layer({ rotateAfter: "55 minutes" }))` | Provides the connection pool alongside the AI Layer; you can also call `WebSocket.pool(settings)` to get the pool object |
| Testing | `Effect.provide(TestLLM.layer())` | The former `TestLLM.testLayer` was renamed |

---

## 2. `@opencode/sdk`: In-Process Embedded Host

`@opencode/sdk` runs OpenCode Server's full HTTP route graph directly inside your process memory—**it opens no local port and incurs zero network overhead**. Its return values, error type (`ClientError`), request signatures, and `AsyncIterable` event streams match `@opencode/client`.

### Export Paths at a Glance

| Import Path | Purpose |
| --- | --- |
| `@opencode/sdk` | Promise-based embedded host (`OpenCode.create`, `Tool`, `ClientError`, `OpenCodeEvent`) |
| `@opencode/sdk/effect` | Effect-native embedded host (`OpenCode.create`, `OpenCode.layer`, `WorkspaceDriver`, etc.) |
| `@opencode/sdk/environment` and `/environment/effect` | Custom execution environment drivers (file and command execution isolation) |
| `@opencode/sdk/workerd` and `/workerd/effect` | Dedicated Cloudflare Durable Object runtime (`OpenCodeWorkerd.create`, `fetch`, `alarm`) |

### Basic Usage

```typescript
import { OpenCode } from "@opencode/sdk"

// Supports automatic cleanup via explicit await using, or call await opencode.close() in finally
await using opencode = await OpenCode.create({
  database: { path: "./sessions.db" }, // Defaults to the in-memory database :memory: when omitted
  log: {
    level: "warn",
    emit: (entry) => console.error(entry.message, entry.attributes, entry.cause),
  },
})

// Create a session: prefer opencode.sessions (the legacy alias opencode.session is deprecated)
const session = await opencode.sessions.create({
  location: { directory: "/path/to/my-project" },
  title: "Automated code audit",
})

// Send a prompt (flat parameters, no nested body wrapper)
await opencode.sessions.prompt({
  sessionID: session.id,
  text: "Inspect src/ for any unhandled Promise rejections.",
})

// Wait for the session to become idle
await opencode.experimental.session.wait({ sessionID: session.id })
```

::: tip 🔌 Dynamic Plugin Registration & Per-Session Plugin Isolation
- **Global host plugins**: Pass Promise plugins at startup via `OpenCode.create({ plugins: [myPlugin] })`, or register them afterward with `await opencode.plugin(myPlugin)` (note that `opencode.plugin` is callable as a function to register a plugin while also exposing `list` / `gui` / `check` / `update` methods).
- **Per-session plugin selection (`instances`)**: When a single working directory serves multiple external threads or tenants concurrently (such as separate Slack threads), pass `instances: { key(session), configure(key) }`. `key` must synchronously derive a stable identifier from `session.metadata`, and `configure` builds a dedicated plugin set per `(key, location)` on cache misses—automatically reconstructing the right plugins from the persisted database after restarts.
:::

### Cloudflare Workerd Embedded Entry

Inside a Cloudflare Durable Object, use `@opencode/sdk/workerd` to hold one long-lived host per DO instance instead of recreating it on every request:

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

Unlike earlier releases, `@opencode/client` is a **public package** in `v2.6.2`, code-generated directly from OpenCode's authoritative Effect `HttpApi` contract (`@opencode/protocol`). Every endpoint lives under `/api/*`, **eliminating the legacy two-layer split between `client.session` and `client.v2.session`**.

### Export Paths at a Glance

| Import Path | Characteristics & Purpose |
| --- | --- |
| `@opencode/client` (same as `./promise`) | Promise client built on `fetch` with zero Effect runtime dependency; exports `OpenCode.make`, `ClientError`, `OpenCodeEvent`, and `is*Error` type guards for each error |
| `@opencode/client/promise/api` | Grouped `*Api` interface types (`SessionApi`, `PluginApi`, etc.) |
| `@opencode/client/service` | Local background service discovery and lifecycle management (`discover`, `ensure`, `stop`, `headers`) with no Effect dependency |
| `@opencode/client/effect` | Effect-native HTTP client that re-exports canonical `@opencode/schema` types (`Session.ID`, `Location.Ref`, `Prompt`, etc.); browser-bundleable, with finer-grained `/effect/api` and `/effect/service` entry points |
| `@opencode/client/solid` | SolidJS reactive connection and data state bindings |
| `@opencode/client/mcp` | MCP client helpers |

### Creating a Remote Client

You can connect directly to a known `baseUrl`, or use `@opencode/client/service` to auto-discover or start the local `opencode serve --service` background service:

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

::: warning ⚠️ `stop()` Now Waits the Full 11.5 Seconds
Since `v2.6`, `stop()` sends `SIGTERM` first and then grants the server a full shutdown window: `shutdownDeadline = 10_000` plus `shutdownLogFlush = 1_500` for log flushing, polled every 50ms—only escalating to `SIGKILL` if the process still hasn't exited after 11.5 seconds in total (the old version waited just 5 seconds). This keeps the server's cleanup work from being cut short; if your script relies on "`stop()` returns quickly", budget for this time.
:::

### Core Namespaces Quick Reference

The client returned by `OpenCode.make(...)` covers all standard HTTP groups on OpenCode Server. Here are the modules you'll use most often:

| Module | Representative Methods | Description |
| --- | --- | --- |
| `session` | `list` / `create` / `get` / `remove` / `fork` / `update` / `move` / `prompt` / `generate` / `command` / `synthetic` / `shell` / `compact` / `interrupt` / `background` / `switchModel` / `switchAgent` / `context` / `diff` / `revert.*` / `inbox.*` / `form.*` | Full session lifecycle and control (all flat, no `v2.` prefix needed) |
| `message` | `list({ sessionID, limit?, order?, cursor?, type? })` | Cursor-paginated session message history |
| `permission` | `request.list` / `list` / `get` / `reply` / `create` / `saved.*` | Permission inspection, approval responses, and persistent allowlist management |
| `event` | `subscribe({ types? })` | Shared SSE event stream (`AsyncIterable<OpenCodeEvent>`) |
| `plugin` | `list` / `gui` / `check` / `update` | Inspect running plugins, read plugin GUI descriptors, and check for or trigger package plugin updates |
| `worktree` | `list` / `create` / `remove` / `refresh` | Git worktree management (for daily workflows, see [5.25 Git Worktree](/en/5-advanced/25-git-worktree)) |
| `experimental` | `session.*` / `generate.*` / `voice.*` / `mcp.*` / `file.*` / `automation.*` / `artifacts.*` / `job.*` / `machine.*` / `push.*` / `space.*` / `location.*` / `usage.*` / `config.*` | Experimental capability suite (including `wait`, dynamic instruction entries, image/video/decisions generation, etc.) |
| Other core domains | `server`, `location`, `agent`, `model`, `provider`, `integration`, `mcp`, `credential`, `project`, `form`, `file`, `command`, `skill`, `rpc`, `pty`, `shell`, `reference`, `vcs`, `websearch`, `config`, `debug` | The corresponding server configuration and workspace capabilities |

::: warning ⚠️ Watch Out for Deprecated Top-Level Aliases
In the `v2.6.2` generated client, top-level `client.generate.*`, `client.voice.*`, `client.session.wait`, and `client.session.instructions` exist only as `@deprecated` compatibility aliases and are explicitly marked in source for removal in the next minor release. Always call them via `client.experimental.*` in new code (for example, `client.experimental.session.wait` and `client.experimental.generate.image`).
:::

### New Endpoints in v2.6 at a Glance

| Method | HTTP | Key Parameters | Purpose |
| --- | --- | --- | --- |
| `experimental.generate.speech` | `POST /api/experimental/generate/speech` | `model`, `text`; optional `voice` / `format` / `speed` / `language` / `instructions` | Synthesizes speech from text; returns binary as a `Uint8Array` |
| `experimental.generate.transcription` | `POST /api/experimental/generate/transcription` | `model`, `audio: { data, mime, name? }`; optional `language` / `prompt` / `timestamps: "segment" \| "word"` | Transcribes audio; can return timestamped segments and words |
| `experimental.automation.update` | `PATCH /api/experimental/automation/{id}` | `automationID`; optional `name` / `trigger` / `action` / `expires` / `timeout` / `state` | Modifies an existing automation |
| `experimental.session.asset` | `GET /api/experimental/session/{id}/asset` | `sessionID`; optional `type` (image / video / audio / document), `order`, `source`, `limit`, `cursor`, etc. | Paginates the media assets produced in a session |
| `experimental.location.scratch` | `POST /api/experimental/location/scratch` | None | Creates a persistent working directory (a scratch location) for sessions without a project |
| `session.generate` | `POST /api/session/{id}/generate` | `sessionID`, `prompt`; newly optional `files` (`{ uri, source?, name?, description?, mention? }[]`) and `skills` (`{ id, mention? }[]`) | Generates one-off text from the current session context (not written to history; tokens and cost still count toward the session); can now attach files and skills |

```typescript
// Session media assets: filter by type and paginate in descending order
const assets = await local.experimental.session.asset({
  sessionID: "ses_xxx",
  type: ["image", "video"],
  order: "desc",
  limit: 50,
})

// Attach skills to a one-off generation
await local.session.generate({
  sessionID: "ses_xxx",
  prompt: "Review this change against the team guidelines",
  skills: [{ id: "code-review" }],
})
```

### Permission Approvals and Forms (v2.6.2 Field Alignment)

Legacy `v1` code used `response` or `reply` as the permission reply field. In `v2.6.2`, this is standardized on **`decision`**, and both `sessionID` and `requestID` are required:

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

::: tip 💡 Session Not Found? Use a Type Guard
The generated client exports an `is*Error` guard for every declared error, such as `isSessionNotFoundError(error)` (matching `_tag: "SessionNotFoundError"`). In scripts that delete sessions, run concurrently, or run for a long time, use it to tell "the session is gone" apart from an ordinary network error—it is far more reliable than matching error message strings.
:::

---

## 4. Experimental Generation APIs: Images and Decisions

OpenCode `v2.6.2` exposes stateless generation capabilities on both the **Server/Client side** (`client.experimental.generate.*`) and the **direct model side** (`@opencode/ai`)—creating no session, adding nothing to conversation history, and running no tool loop:

- **Via `client.experimental.generate.*` (or `opencode.experimental.generate.*`)**: Reuses the provider credentials, model catalog, and enterprise policies already configured on OpenCode Server.
- **Via `@opencode/ai`**: Your application manages its own API keys and calls provider endpoints directly without an OpenCode Server.

### Image Generation

#### Option A: Via `@opencode/client` / `@opencode/sdk`

`POST /api/experimental/generate/image` accepts `model` and `prompt`, plus optional reference images / base images for editing (`images`), count `n`, aspect ratio `aspect`, and quality tier `resolution` (`"1K" | "2K" | "4K"`, etc.):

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

// Since v2.6, Media.Asset is a plain record and bytes are always read through ai.* methods; ai.bytes / ai.base64 / ai.dataUrl / ai.chunks are also available
await ai.write(generated.images[0], "./garden.png")
```

> The same namespace also provides text generation (`experimental.generate.text`), speech synthesis (`speech`), transcription (`transcription`), and asynchronous video generation (`experimental.generate.video.create` / `.get`). Video jobs and streaming speech are currently server- and client-only—`ctx.experimental.generate` inside plugin contexts does not include `video` or `speech`.

### Decisions Generation

For ticket triage, content moderation, or risk scoring, the traditional approach is to prompt a chat model to output JSON and then parse it by hand—brittle, and it gives you no probability distribution over the options. OpenCode provides a dedicated **Decisions Generation API** that answers three strongly typed question kinds in one call against the same input (supporting `text`, `json`, and `file` parts carrying base64 media):

| Question Type (`type`) | Answer Payload | Typical Use Cases |
| --- | --- | --- |
| `predicate` | Yes/no `probability` (0–1), optionally bounded with `criteria: { true, false }` | Refund request detection, sensitive-data screening |
| `choice` | Selected `choice` plus per-option `probabilities` | Ticket routing by department, intent classification |
| `score` | `score` across ordered `levels`, per-level probabilities, and `confidence` | Urgency tiering, content quality scoring |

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

The following script demonstrates a full end-to-end loop with `@opencode/sdk`: spin up an embedded host → create a session → send a task → auto-approve read-only permissions → wait for completion → read cost and the reply:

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

## Legacy → v2.6.2 Migration Reference

If you are upgrading legacy `@opencode-ai/sdk/v2` or `v2.1.x` `@opencode/ai` integrations to `v2.6.2`, double-check these key changes:

| Migration Area | Legacy Usage | v2.6.2 Correct Usage |
| --- | --- | --- |
| Remote client package | `import { createOpencodeClient } from "@opencode-ai/sdk/v2"` | `import { OpenCode } from "@opencode/client"` + `OpenCode.make({ baseUrl })` |
| In-process embedded host | Subprocess-spawning `createOpencodeClient()` | `import { OpenCode } from "@opencode/sdk"` + `await OpenCode.create()` |
| `@opencode/ai` Promise entry | `import { ai } from "@opencode/ai/promise"` | `import { ai } from "@opencode/ai"` (since `v2.2.0`) |
| `@opencode/ai` Effect entry | `import { ai, AI } from "@opencode/ai"` | `import { ai, AI } from "@opencode/ai/effect"` (since `v2.2.0`) |
| `@opencode/ai` standalone error classes | `error instanceof RateLimitError` | `error instanceof AIError && error.reason._tag === "RateLimit"`, or `error.reason instanceof AIError.RateLimit` (since `v2.6`) |
| `@opencode/ai` Effect Layer | `Effect.provide(AI.fetchLayer)` | `Effect.provide(AI.layerFetch)` (since `v2.6`) |
| `@opencode/ai` structured output | `ai.object({ model, prompt, schema })` | Removed; put the schema in a tool's `output` and retrieve the result with `ai.loop` (since `v2.6`) |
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
| `Package subpath './internal' is not defined`, or `.../providers/openai-compatible-responses` doesn't exist | `v2.6` removed both exports | `./internal` has no replacement—switch to the public entry points; for a Responses-compatible endpoint use `openaiCompatible({ baseURL }).model(id, { api: "responses" })` |
| `AI.fetchLayer` is `undefined`, or `AI.middleware` throws "is not a function" | `v2.6` renamed the Effect Layers | Use `AI.layerFetch` / `AI.layerMiddleware`; rename `TestLLM.testLayer` to `TestLLM.layer` in tests |
| `ai.object is not a function` | Structured output was removed in `v2.6` | Declare the output schema as a tool's `output` and retrieve the validated result with `ai.loop` |
| Effect code receives a `Promise` instead of an `Effect` after upgrading | The `@opencode/ai` root entry switched to a Promise API | Change the import path to `@opencode/ai/effect` |
| Importing `LanguageModel` at runtime yields `undefined` | `LanguageModel` is a type-only export since `v2.6` | Switch to `import type`; create models through `openai().model(id)` or the `model` export of a provider path |
| `AIError` (`InvalidRequest`: `client is disposed`) | Called a method on an `AI.make(...)` client that was already `dispose()`d | Don't reuse the old client after its `await using` scope ends—create a new one with `AI.make()` |
| `ai.text` throws an `AIError` (`Incomplete`) | The model finished for a reason other than `stop`, such as `length` or `content-filter` | Take the content that already arrived from `error.partial`; if you need to inspect the finish reason yourself, switch to `ai.generate` and read `response.finish.reason` |
| Requests against a deleted session fail with error text you can't match on | The server returns a declared error carrying a `_tag` | Check with guards such as `isSessionNotFoundError(error)` instead of matching message strings |
| `client.v2` is `undefined` | Carrying over v1's two-layer `@opencode-ai/sdk/v2` hierarchy | `@opencode/client` is flat—call `client.session.*` and `client.experimental.*` directly |
| `permission.reply` fails validation | Missing `sessionID`, or used `reply` / `response` as the field name | Pass `{ sessionID, requestID, decision: "once" \| "always" \| "reject" }` |
| Process doesn't exit after `OpenCode.create()` | The in-memory host and background fibers were never released | Use `await using opencode = ...` or call `await opencode.close()` in `finally` |
| Deprecation warning when using `opencode.session` in the SDK | `session` / `event` on the SDK are slated for removal in the next minor release | Switch to the plural forms `opencode.sessions` and `opencode.events` |
| `stop()` takes over 11 seconds to return | Since `v2.6`, `stop()` gives the server a full 10-second shutdown deadline plus 1.5 seconds for log flushing | This is expected behavior that leaves the server enough time to clean up; don't assume `stop()` returns instantly in your scripts |

---

## Lesson Summary

You learned:

1. **The v2 three-package split**: `@opencode/sdk` for in-process embedding, `@opencode/client` as the public remote client, and `@opencode/ai` for direct multi-provider model calls
2. **Two major overhauls of `@opencode/ai`**: `v2.2.0` unified the root entry on a Promise API and moved the Effect API to `@opencode/ai/effect`; `v2.6` consolidated errors under `AIError.*`, renamed the Layers to `AI.layerFetch` / `AI.layerMiddleware`, moved `Provider` to the root entry, made `LanguageModel` a type-only export, restricted `ai.text` to plain input, and removed `ai.object` and `./internal`
3. **New `@opencode/ai` capabilities**: `await using` support in `AI.make`, custom language APIs via `Api.make`, async tools and `videoRead()` for OpenAI Responses, and pooled WebSocket connections
4. **Practical `@opencode/sdk` and `@opencode/client` usage**: `OpenCode.create` / `OpenCode.make`, flat `/api/*` modules, the `v2.6` speech, transcription, automation update, and session asset endpoints, plus per-session plugin isolation (`instances`) and the Workerd entry
5. **Experimental generation capabilities**: Image generation (`experimental.generate.image` / `ai.image.generate`) and decisions generation (`experimental.generate.decisions` / `ai.decision.generate`)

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

> Target version: OpenCode `v2.6.2`

| Feature | File Path | Lines |
| --- | --- | --- |
| `@opencode/ai` breaking changes overview (Changed / Removed) | [`packages/ai/CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/CHANGELOG.md#L33-L54) | 33-54 |
| `@opencode/ai` explicit exports manifest (no more `./internal`) | [`packages/ai/package.json`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/package.json#L21-L166) | 21-166 |
| Promise client `make`, `dispose`, and `Symbol.asyncDispose` | [`packages/ai/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/index.ts#L206-L492) | 206-492 |
| `AI.make`, `layerFetch` wiring, and root exports (`Api` / `Provider` / `AIError`) | [`packages/ai/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/index.ts#L494-L574) | 494-574 |
| `@opencode/ai/effect` entry (isomorphic `ai`, `Provider`, `ToolRuntime`) | [`packages/ai/src/effect.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/effect.ts#L11-L48) | 11-48 |
| Effect Layers: `layerFetch` / `layerMiddleware` / `withMiddleware` | [`packages/ai/src/ai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/ai.ts#L79-L106) | 79-106 |
| The `AIError` class and its 17 `AIError.*` static members | [`packages/ai/src/schema/errors.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/schema/errors.ts#L277-L372) | 277-372 |
| Individual reason definitions (`Provider.problem`, `Network`, `Incomplete`, etc.) | [`packages/ai/src/schema/errors.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/schema/errors.ts#L47-L275) | 47-275 |
| `isRetryable` / `isContextOverflow` helper functions | [`packages/ai/src/schema/errors.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/schema/errors.ts#L374-L379) | 374-379 |
| The Promise entry's `AIError` type (Effect-free) | [`packages/ai/src/promise-error.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/promise-error.ts#L33-L78) | 33-78 |
| `LanguageModel` is a type-only export | [`packages/ai/src/public.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/public.ts#L76-L100) | 76-100 |
| `Api.make` (Promise entry, `async *stream`) | [`packages/ai/src/promise-api.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/promise-api.ts#L46-L60) | 46-60 |
| The 11 reusable wire APIs | [`packages/ai/src/apis.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/apis.ts#L31-L43) | 31-43 |
| The 38 provider functions (no `Provider`, no `openaiCompatibleResponses`) | [`packages/ai/src/providers.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/providers.ts#L1-L38) | 1-38 |
| OpenAI `videoRead()` hosted tool | [`packages/ai/src/providers/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/providers/openai.ts#L54-L65) | 54-65 |
| The `openai()` provider function and its `Settings` / `model` exports | [`packages/ai/src/providers/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/providers/openai.ts#L77-L127) | 77-127 |
| Semantics of the tool `async: true` option | [`packages/ai/src/schema/tools.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/schema/tools.ts#L55-L60) | 55-60 |
| Async tool enablement conditions and result folding | [`packages/ai/src/async-tools.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/async-tools.ts#L17-L36) | 17-36 |
| `ToolRuntime.dispatch` forwards `context.signal` to Promise tools | [`packages/ai/src/tool-runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/tool-runtime.ts#L69-L85) | 69-85 |
| `ToolResultValue.make` (strings default to text) | [`packages/ai/src/schema/tools.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/schema/tools.ts#L30-L37) | 30-37 |
| `defaultToolResultValue`: strings become text, everything else JSON | [`packages/ai/src/utils/tool-result.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/utils/tool-result.ts#L3-L5) | 3-5 |
| The two argument forms of `TextPart.make` | [`packages/ai/src/schema/messages.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/schema/messages.ts#L60-L89) | 60-89 |
| The Promise connection pool `WebSocket.pool` | [`packages/ai/src/promise-websocket.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/promise-websocket.ts#L8-L12) | 8-12 |
| Pool `Settings` (`rotateAfter` / `closeIdleAfter` / `fallback` / hooks) | [`packages/ai/src/route/transport/websocket-pool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/route/transport/websocket-pool.ts#L54-L80) | 54-80 |
| Pool defaults (55-minute rotation, 30-minute idle) | [`packages/ai/src/route/transport/websocket-pool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/route/transport/websocket-pool.ts#L96-L100) | 96-100 |
| `Duration.Input` time parameters on the Effect entry | [`packages/ai/src/generation.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/generation.ts#L62-L72) | 62-72 |
| `TestLLM.layer` (formerly `testLayer`) | [`packages/ai/src/testing.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/src/testing.ts#L138-L142) | 138-142 |
| Official example: error narrowing and `Incomplete` | [`packages/ai/examples/errors/reasons.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/examples/errors/reasons.ts#L6-L27) | 6-27 |
| Official example: pooled WebSocket | [`packages/ai/examples/websocket/pool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/examples/websocket/pool.ts#L5-L29) | 5-29 |
| Official example: custom API with `Api.make` | [`packages/ai/examples/providers/custom-api.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/examples/providers/custom-api.ts#L5-L41) | 5-41 |
| Official example: async tools and `running` results | [`packages/ai/examples/tools/async-tools.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/ai/examples/tools/async-tools.ts#L7-L40) | 7-40 |
| `@opencode/sdk` exports and public package config | [`packages/sdk/package.json`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/sdk/package.json#L18-L25) | 18-25 |
| `@opencode/sdk` root exports | [`packages/sdk/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/sdk/src/index.ts#L1-L6) | 1-6 |
| `OpenCode.create`, `InstanceOptions`, and `Interface` | [`packages/sdk/src/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/sdk/src/opencode.ts#L11-L42) | 11-42 |
| `@opencode/sdk/effect` entry and `Interface` | [`packages/sdk/src/effect/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/sdk/src/effect/opencode.ts#L14-L62) | 14-62 |
| `@opencode/sdk/workerd` Durable Object entry | [`packages/sdk/src/workerd.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/sdk/src/workerd.ts#L16-L84) | 16-84 |
| `@opencode/client` public exports config | [`packages/client/package.json`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/package.json#L18-L28) | 18-28 |
| `@opencode/client` Promise root exports (including `is*Error` guards) | [`packages/client/src/promise/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/promise/index.ts#L3-L29) | 3-29 |
| `OpenCode.make` (shared event stream and RPC) | [`packages/client/src/promise/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/promise/client.ts#L8-L18) | 8-18 |
| `@opencode/client/effect` entry and Schema re-exports | [`packages/client/src/effect/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/effect/index.ts#L6-L54) | 6-54 |
| `discover` / `ensure` / `stop` in `@opencode/client/service` | [`packages/client/src/promise/service.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/promise/service.ts#L18-L173) | 18-173 |
| Shutdown deadline constants `shutdownDeadline` / `shutdownLogFlush` | [`packages/client/src/service.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/service.ts#L37-L41) | 37-41 |
| `stopPollAttempts` computed from the 11.5-second shutdown deadline | [`packages/client/src/service-timing.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/service-timing.ts#L14-L28) | 14-28 |
| `plugin.gui` endpoint (`GET /api/plugin/gui`) | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/promise/generated/client.ts#L637-L688) | 637-688 |
| `session.generate` (optional `files` / `skills`) | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/promise/generated/client.ts#L1009-L1020) | 1009-1020 |
| `experimental.session.asset` | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/promise/generated/client.ts#L1233-L1253) | 1233-1253 |
| `experimental.generate.*` (text/image/speech/transcription/video/decisions) | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/promise/generated/client.ts#L1308-L1426) | 1308-1426 |
| `experimental.automation.update` (`PATCH`) | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/promise/generated/client.ts#L1894-L1912) | 1894-1912 |
| `experimental.location.scratch` | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/promise/generated/client.ts#L2401-L2413) | 2401-2413 |
| `permission.*` (including `reply` using `decision`) | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/promise/generated/client.ts#L2815-L2921) | 2815-2921 |
| Deprecated top-level compatibility aliases (`generate` / `session.wait`, etc.) | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/promise/generated/client.ts#L3417-L3510) | 3417-3510 |
| `SessionGenerateInput` (`files` / `skills` fields) | [`packages/client/src/promise/generated/types.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/promise/generated/types.ts#L4292-L4312) | 4292-4312 |
| `PluginGuiBundle` and `PluginFeatures.gui` | [`packages/client/src/promise/generated/types.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/promise/generated/types.ts#L48-L57) | 48-57 |
| `isSessionNotFoundError` type guard | [`packages/client/src/promise/generated/types.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/promise/generated/types.ts#L3733-L3738) | 3733-3738 |
| Speech synthesis and transcription input types | [`packages/client/src/promise/generated/types.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/promise/generated/types.ts#L4768-L4788) | 4768-4788 |

**Key Exports**:
- `OpenCode.create()` (`@opencode/sdk`): Creates an in-process embedded host exposed via `sessions` / `events` / `plugin`, supporting `await using`
- `OpenCode.make()` (`@opencode/client`): Creates a zero-Effect `fetch`-based remote client targeting unified `/api/*` routes
- `AI.make()` / `ai` (`@opencode/ai`): Promise-first multi-provider model entry point with built-in `text`, `generate`, `stream`, `loop`, `image`, `decision`, `embedding`, `video`, `speech`, and `transcription`; clients from `AI.make` support `dispose()` and `await using`
- `AIError`: The single error class for all failures since `v2.6`; `reason._tag` distinguishes the 17 reasons

</details>
