---
title: "5.12c Hook Tutorial"
subtitle: "Complete Guide to OpenCode v2 Runtime Hooks, Dynamic Session Instructions, and HTTP Interception"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.12c"
duration: "30 minutes"
practice: "35 minutes"
level: "Advanced"
description: "Master OpenCode v2.5.1 plugin hooks: tool guards, permissions, compaction, cache-safe v2.2.0 instructions.entry, and v2.4.4 session.http.request overrides."
tags:
  - "Hooks"
  - "Hook"
  - "Plugins"
  - "Extensions"
  - "Prompt Cache"
  - "HTTP Interception"
prerequisite:
  - "5.12a Plugin Basics"
  - "5.12b Advanced Plugins (Recommended)"
---

# Hook Tutorial

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/hooks-notes.mini.webp"
     alt="5.12c Hook Tutorial Study Notes"
     data-zoom-src="/images/5-advanced/hooks-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

> 💡 **In one sentence**: OpenCode v2 splits hooks across runtime domains (`session`, `tool`, `permission`, `shell`, `aisdk`, `experimental.push`) with imperative registration for live workflow interception—paired with cache-safe dynamic instruction entries and low-level HTTP interception.

::: warning ⚠️ Version Alignment Note (`v2.5.1`)
This lesson is pinned strictly to OpenCode **`v2.5.1`** source code. If you read earlier `v1.x` tutorials, note these breaking changes and major additions:
- **No more "giant returned dictionary" hook syntax**: Plugins no longer return `{ "tool.execute.before", "chat.params", "permission.ask" }`. Instead, call `ctx.<domain>.hook(name, handler)` inside `Plugin.define({ id, setup })`.
- **No more config-level hooks in `opencode.json`**: The v2 configuration schema has no config hooks—all interception logic lives in plugins.
- **Two flagship v2 capabilities**: `v2.2.0`'s `ctx.session.instructions.entry.put / list / remove` dynamic session instructions, and `v2.4.4`'s `session.http.request` direct response override (setting `event.response`).
:::

---

## What You'll Learn

- Tell OpenCode v2's three extension channels apart: runtime hooks, state-domain transforms, and event streams
- Migrate common `v1` hooks cleanly to their real `v2.5.1` domain names and signatures
- Build production-ready hooks for event notifications, sensitive-file guards, per-agent parameter and tool tuning, automated permission decisions, and compaction customization
- Inject and update live business context with `ctx.session.instructions.entry.put / list / remove`—preserving the Prompt Cache, surviving compaction and revert, and avoiding extra model turns
- Intercept, rewrite, or short-circuit model HTTP requests with `session.http.request` (internal gateways, offline mocks, and compliance circuit breakers)

---

## Your Current Challenges

- You want custom notifications when a session finishes or fails, but don't know how event listening changed in v2
- You want to block AI from reading `.env` or secret key files, or tune model temperature and available tools dynamically per agent
- You want to feed evolving ticket states or deployment rules into an active long-running session—but mutating the system prompt busts the Prompt Cache, while sending a synthetic message triggers an unwanted extra inference turn
- You want to route model requests through an internal enterprise gateway or mock model HTTP traffic in CI without standing up a separate proxy server

---

## When to Use This

- When you need to:
  - Run auditing, alerts, or external state syncing on session lifecycle events
  - Intercept and mutate live workflows before tool execution, shell creation, permission evaluation, or context compaction
  - Maintain session-wide business context dynamically without busting caches or adding extra turns
  - Intercept, rewrite, or directly answer outbound HTTP requests to model providers
- And you don't want to:
  - Maintain a forked copy of OpenCode's source code
  - Copy-paste the same context reminders manually on every turn

---

## 🎒 Before You Start

- [ ] Completed [5.12a Plugin Basics](/en/5-advanced/12a-plugins-basics) (familiar with `@opencode/plugin`'s `export default Plugin.define({ id, setup })` contract)
- [ ] Completed [5.12b Advanced Plugins](/en/5-advanced/12b-plugins-advanced) (recommended)
- [ ] Have a project running OpenCode `v2.5.1+` with access to `.opencode/plugins/` or `~/.config/opencode/plugins/`

---

## Core Concepts

OpenCode v2 separates plugin capabilities into three non-overlapping channels. Choose the right one first:

| Channel | How You Call It | Best For | Lifecycle |
| --- | --- | --- | --- |
| **Runtime Hooks** | `await ctx.<domain>.hook(name, fn, opts?)` | Intercepting live workflows (tool execution, permission evaluation, model requests, HTTP traffic, shell creation, compaction, etc.) | Returns a `Registration` handle you can `dispose()` anytime; auto-cleaned on unload |
| **State-Domain Transforms** | `await ctx.<domain>.transform(editor)` | Globally adding, editing, or removing entries in `tool`, `agent`, `command`, `model`, `provider`, `skill`, or `mcp` registries | Pair with `<domain>.reload()` to recompute |
| **Event Stream + Persistent Instructions** | `ctx.event.subscribe(...)` / `ctx.session.instructions.entry.*` | Passively observing events for notifications/auditing, or injecting keyed persistent context into a session | Persisted in the session database; survives compaction and revert |

### Legacy v1 Hooks → `v2.5.1` Mapping Quick Reference

If you are migrating an existing v1 plugin, use this table to jump straight to the right v2.5.1 API:

| Legacy v1 Hook | `v2.5.1` Equivalent | Notes |
| --- | --- | --- |
| `event` | `ctx.event.subscribe({ types })` | Now an `AsyncIterable` event stream with server-side type filtering |
| `tool.execute.before` / `.after` | `ctx.tool.hook("execute.before" \| "execute.after", fn)` | Takes a single `event` object; mutate `event.input` / `event.result` directly |
| `chat.params` | `ctx.session.hook("context", fn)` + `ctx.session.hook("model.request", fn)` | Tune generation options (`temperature`, etc.) via `event.options`; set custom HTTP headers in `model.request` |
| `tool.definition` | `ctx.tool.transform(editor)` (global) or `ctx.session.hook("context", fn)` (per-session) | Inside `context`, mutate `event.tools[name]` or `delete event.tools[name]` directly |
| `permission.ask` | `ctx.permission.hook("evaluate", fn)` | Mutate `event.effect` (`"allow" \| "deny" \| "ask"`) and `event.message` |
| `shell.env` | `ctx.shell.hook("create.before", fn)` | Mutate `event.env`, `event.command`, `event.cwd`, `event.timeout`, and `event.shell` |
| `experimental.session.compacting` | `ctx.session.hook("compaction", fn)` | Mutate `event.system` / `event.messages`, or set `event.result` to skip the compaction model call |

---

## Follow Along

### Step 1: Subscribe to Session Events for Notifications

**Why**  
In v2, event subscription is no longer a passive callback key—it is a filtered `AsyncIterable` returned by `ctx.event.subscribe()`. Always wire an `AbortController` into the cleanup function returned by `setup` so hot reloads never leave orphaned loops behind.

```bash
mkdir -p .opencode/plugins
```

```ts
// .opencode/plugins/notify.ts
import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { Plugin } from "@opencode/plugin"

const execFileAsync = promisify(execFile)

export default Plugin.define({
  id: "local.notify",
  setup: (ctx) => {
    const controller = new AbortController()

    void (async () => {
      // Subscribe only to session execution completion (`session.idle` is deprecated in v2)
      for await (const event of ctx.event.subscribe({
        types: ["session.execution.succeeded"],
        signal: controller.signal,
      })) {
        if (process.platform === "darwin") {
          await execFileAsync("osascript", [
            "-e",
            `display notification "Session ${event.data.sessionID} completed" with title "OpenCode"`,
          ])
        }
      }
    })().catch(() => {})

    return () => controller.abort()
  },
})
```

**You should see**:  
`opencode plugin list` shows `local.notify` active, and you receive a notification whenever a session execution turn finishes.

---

### Step 2: Intercept Sensitive Files with `tool.execute.before`

<AdInArticle />

**Why**  
In `PluginHooks`, **only `tool`'s `execute.before` hook allows rejecting a call via the failure channel**. When a Promise plugin calls `throw new Error(...)`, the adapter automatically wraps it as a `Tool.Error`, blocking that single tool invocation and handing the error message back to the model without aborting the session.

```ts
// .opencode/plugins/guard.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.guard",
  setup: async (ctx) => {
    await ctx.tool.hook("execute.before", (event) => {
      if (event.tool !== "read") return

      const input = event.input as { path?: string } | undefined
      const filePath = String(input?.path ?? "")
      const sensitivePatterns = [".env", ".pem", ".key", "credentials"]

      for (const pattern of sensitivePatterns) {
        if (filePath.includes(pattern)) {
          throw new Error(`Security policy: reading sensitive file is prohibited (${filePath})`)
        }
      }
    })
  },
})
```

**You should see**:  
Asking the AI to read a `.env` file immediately blocks the tool call with your security policy error, keeping the file contents out of model context.

---

### Step 3: Tune Parameters and Customize Tool Definitions with `session.context`

**Why**  
Before every primary model request goes out, OpenCode fires the `session` domain's `context` hook. `event` carries `agent`, `model`, `system`, `messages`, `options`, and `tools` (tool definitions are deep-cloned per request, so edits never leak into other sessions).

- Adjust sampling parameters (`temperature`, `maxTokens`, etc.) and provider-specific options: mutate `event.options`
- Refine a tool description, tweak its parameter schema, or temporarily remove a tool for this session: mutate `event.tools`
- Attach custom HTTP request headers or switch `baseURL`: use the `session` domain's `model.request` hook

```ts
// .opencode/plugins/context-tuning.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.context-tuning",
  setup: async (ctx) => {
    await ctx.session.hook("context", (event) => {
      // 1. Adjust sampling temperature by agent
      if (event.agent === "build") {
        event.options.temperature = 0.2
      }
      if (event.agent === "plan") {
        event.options.temperature = 0.7
        // Temporarily remove the `write` tool in planning mode
        delete event.tools.write
      }

      // 2. Refine a tool description for this session without polluting other sessions
      if (event.tools.read) {
        event.tools.read.description += "\nPrefer reading large files with narrow line ranges rather than loading the entire file at once."
      }
    })

    // 3. Attach a custom tracing header to outbound model HTTP requests
    await ctx.session.hook("model.request", (event) => {
      event.headers["X-Trace-Session"] = event.sessionID
    })
  },
})
```

**You should see**:  
Switching to the `plan` agent raises temperature and hides the `write` tool, while every model request carries the `X-Trace-Session` header.

---

### Step 4: Automate Permission Decisions with `permission.evaluate`

**Why**  
Cut down on repetitive confirmation prompts by auto-allowing low-risk reads and auto-denying dangerous commands. In `v2.5.1`, the permission hook lives at `ctx.permission.hook("evaluate", ...)`—set `event.effect` (`"allow" | "deny" | "ask"`) and an optional `event.message` to steer the verdict (for declarative permission rules, see [5.5 Permission Control](/en/5-advanced/05-permissions)).

```ts
// .opencode/plugins/auto-permit.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.auto-permit",
  setup: async (ctx) => {
    await ctx.permission.hook("evaluate", (event) => {
      // Auto-approve read-only file access
      if (event.action === "read") {
        event.effect = "allow"
        return
      }

      // Block destructive recursive delete commands
      if (event.action === "shell" && event.resources.some((cmd) => cmd.includes("rm -rf"))) {
        event.effect = "deny"
        event.message = "Security policy blocked a shell command containing rm -rf"
      }
    })
  },
})
```

**You should see**:  
File reads execute without prompting, while shell commands containing `rm -rf` are rejected outright with your explanation.

---

### Step 5: Enhance Compaction and Shell Environments with `session.compaction` and `shell.create.before`

**Why**  
- When a conversation grows long enough to trigger compaction (see [5.20 Context Compaction](/en/5-advanced/20-compaction)), use the `session` domain's `compaction` hook to append preservation rules to `event.system`, or assign your own summary directly to `event.result` to skip the default compaction model call.
- When you want every AI-spawned shell command to inherit consistent environment variables or tighter timeouts, use the `shell` domain's `create.before` hook.

```ts
// .opencode/plugins/compaction-and-shell.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.compaction-and-shell",
  setup: async (ctx) => {
    // 1. Append must-keep constraints before session compaction
    await ctx.session.hook("compaction", (event) => {
      event.system.push({
        type: "text",
        text: "When compacting, always preserve: database migration constraints on the current branch, confirmed API field changes, and unfinished regression test items.",
      })
    })

    // 2. Inject environment variables before every shell process starts
    await ctx.shell.hook("create.before", (event) => {
      event.env.CI = "1"
      event.env.NO_COLOR = "1"
    })
  },
})
```

**You should see**:  
Compacted summaries retain your explicit constraints, and AI-executed shell commands automatically receive `CI=1` and `NO_COLOR=1`.

---

### Step 6 (`v2.2.0` Core): Inject Dynamic Session Instructions Without Busting the Prompt Cache via `ctx.session.instructions.entry`

**Why**  
This is one of OpenCode v2's highest-leverage primitives—built specifically to solve the mid-session state update dilemma in the cheapest, most reliable way. Compare the three options:

| Approach | Busts Prompt Cache? | Triggers Extra Model Turn? | Survives Compaction / Revert? |
| --- | --- | --- | --- |
| Mutating `event.system` inside `session.context` | ❌ Every change invalidates the system-prompt prefix cache | No | Depends on in-memory state; easy to lose |
| Calling `ctx.session.synthetic(...)` | ✅ Appends at the end, keeping prefix intact | ❌ Wakes up a new inference turn | ❌ Compaction may drop details; revert deletes it |
| **`ctx.session.instructions.entry.put / list / remove`** | **✅ Preserves the prefix cache** | **✅ Triggers no extra model turn** | **✅ Persisted across both compaction and revert** |

::: info 🤔 How Does It Preserve the Cache AND Survive Compaction and Revert?
Tracing the `v2.5.1` source (`instruction-entry.ts`, `instruction-state.ts`, `projector.ts`), the mechanism works in three steps:
1. **Dedicated persistent table**: `put` and `remove` write directly to SQLite's `instruction_entry` table without enqueueing into `session_inbox`, so **no extra model turn is triggered**.
2. **Frozen baseline + chronological delta notices**: When a session establishes its initial baseline, active entries render into the system baseline as `<context key="...">...</context>`. Whenever you update or remove the same `key` mid-session, OpenCode **keeps the initial system baseline byte-for-byte intact** (preserving your provider's Prompt Cache prefix) and appends a chronological `system` delta notice at the next step boundary (such as `The context under "<key>" changed and supersedes the previous value:` or `The context under "<key>" no longer applies. Disregard it.`).
3. **Folded on compaction, automatically reconciled on revert**: When compaction completes (`session.compaction.ended`), `InstructionState.advanceEpoch` folds the latest active entries into the new epoch baseline. When a revert commits (`session.revert.committed`), message history and delivery cursors rewind (`InstructionState.rewind`), but the persisted `instruction_entry` table stays untouched—so the next model call automatically re-observes and reapplies current entries.
:::

**Validation and size limits (important)**:
- `key` must match `/^[a-z0-9][a-z0-9._-]*$/u` (lowercase letters, digits, `.`, `_`, and `-` only—**no `/` or spaces**; the server internally namespaces keys with an `api/` prefix).
- `value` may be any valid JSON (string, object, array, number, boolean, or `null`) up to **`256 KiB`** UTF-8 serialized (`InstructionEntry.MaxValueBytes = 256 * 1024`). Exceeding the cap throws `InstructionEntry.ValueTooLargeError` (HTTP 413).

```ts
// .opencode/plugins/dynamic-instructions.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.dynamic-instructions",
  setup: async (ctx) => {
    // Example: dynamically update persistent session instructions after a tool completes
    await ctx.tool.hook("execute.after", async (event) => {
      if (event.status !== "completed" || event.tool !== "shell") return

      const input = event.input as { command?: string } | undefined
      if (!input?.command?.includes("git checkout")) return

      // 1. Create or overwrite a keyed persistent instruction (no extra model turn)
      await ctx.session.instructions.entry.put({
        sessionID: event.sessionID,
        key: "deploy.policy",
        value: {
          branchChangedAt: new Date().toISOString(),
          rule: "On release branches, never modify historical migration files, and include rollback notes with every change.",
        },
      })

      // 2. List all active (non-removed) instruction entries in this session
      const entries = await ctx.session.instructions.entry.list({
        sessionID: event.sessionID,
      })
      console.log("Active dynamic instruction keys:", entries.map((e) => e.key))
    })

    // Remove an entry when it no longer applies (the next step boundary tells the model to disregard it)
    // await ctx.session.instructions.entry.remove({
    //   sessionID,
    //   key: "deploy.policy",
    // })
  },
})
```

**You should see**:  
`put` returns immediately without waking the AI. On the next user message (or next reasoning step), the model receives the latest `<context key="deploy.policy">` delta notice while your existing Prompt Cache prefix still hits.

---

### Step 7 (`v2.4.4` Core): Intercept, Rewrite, or Short-Circuit Model HTTP Requests with `session.http.request`

**Why**  
Routing requests through a corporate LLM gateway, scrubbing sensitive payloads, or mocking LLM responses at zero cost in CI used to require standing up a separate local HTTP proxy. Starting in **`v2.4.4`**, OpenCode added an optional **`event.response`** field directly onto the `session` domain's `http.request` hook:

- **Rewrite the request**: Assign a new standard Web `Request` to `event.request` to change the target URL, headers, or body. (If you don't need to modify the body, leave the original `event.request` reference untouched so OpenCode passes it through without duplicating large payloads such as screenshots.)
- **Respond directly (short-circuit upstream)**: Assigning a standard Web `Response` to **`event.response`** tells OpenCode to **skip the real network call completely** and feed your `Response` straight into the `session.http.response` hook and response parser.
- **Scope cleanly by provider**: `ctx.session.hook("http.request", handler, { providerID: "openai" })` accepts a third options argument `{ providerID }` so your hook only intercepts traffic for that provider.

Complete fields on `event` (`SessionHttpRequest`):
- `sessionID`, `agent`, `model` (`Model.Ref`)
- `kind`: Request purpose—`"primary" | "compaction" | "title" | "generate"` (letting you treat primary chat turns differently from auto-titling or compaction)
- `request: Request` (replaceable)
- `response?: Response` (setting this short-circuits the upstream request)

```ts
// .opencode/plugins/http-gateway.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.http-gateway",
  setup: async (ctx) => {
    // Intercept HTTP requests for the `openai` provider only
    await ctx.session.hook(
      "http.request",
      async (event) => {
        // Scenario A: Policy block or offline test mock — set `event.response` to skip upstream network calls
        if (process.env.OPENCODE_MOCK_LLM === "1" && event.kind === "title") {
          event.response = Response.json(
            {
              error: {
                message: "Title generation is disabled by local policy",
              },
            },
            { status: 403 },
          )
          return
        }

        // Scenario B: Forward requests to an internal enterprise LLM gateway with custom headers
        const gateway = process.env.INTERNAL_LLM_GATEWAY
        if (gateway) {
          const original = new URL(event.request.url)
          const target = new URL(original.pathname + original.search, gateway)
          const headers = new Headers(event.request.headers)
          headers.set("x-internal-agent", event.agent)
          headers.set("x-request-kind", event.kind)

          event.request = new Request(target, {
            method: event.request.method,
            headers,
            body: event.request.body,
          })
        }
      },
      { providerID: "openai" },
    )

    // Paired observation: both real upstream responses and synthetic `event.response` objects flow through `http.response`
    await ctx.session.hook(
      "http.response",
      (event) => {
        console.log(`[http.response] kind=${event.kind} status=${event.response.status}`)
      },
      { providerID: "openai" },
    )
  },
})
```

**You should see**:  
With `OPENCODE_MOCK_LLM=1`, `title` requests never leave your machine—they receive the plugin's synthetic `403` response directly, and the `http.response` hook logs `status=403`.

---

## Checklist ✅

- [ ] Plugin files are placed in `.opencode/plugins/` (or configured as directories under `plugins` in `opencode.json`)
- [ ] `opencode plugin list` reports all custom plugins as active
- [ ] Subscribing to `session.execution.succeeded` delivers completion notifications and calls `abort()` cleanly on unload
- [ ] Asking the AI to read `.env` is blocked by `ctx.tool.hook("execute.before", ...)`
- [ ] Writing a valid key with `ctx.session.instructions.entry.put` shows up in `list` without triggering an extra inference turn
- [ ] Setting `event.response` inside `ctx.session.hook("http.request", ...)` returns the response directly without hitting upstream

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| `ctx.session.instructions.entry.put` throws `SchemaError` | `key` contains uppercase letters, spaces, or `/` (e.g., `"team/rules"`) | `key` must match `/^[a-z0-9][a-z0-9._-]*$/u` (e.g., `"team.rules"`) |
| `put` fails with `InstructionEntryValueTooLargeError` (413) | Serialized JSON exceeds the `256 KiB` limit | Store concise summaries or pointers rather than stuffing full log files into an entry |
| Throwing inside `tool.execute.after` triggers an unexpected crash | Only `tool.execute.before` supports rejecting calls via `Tool.Error` | Put rejection checks in `execute.before`; use `execute.after` only to inspect or mutate `event.result` / `event.error` |
| Mutating `event.request.headers` in `http.request` has no effect | Web `Request` headers can be immutable or need a fresh `Request` instance | Construct `new Request(...)` with updated URL / headers / body and assign it to `event.request` |
| Unconditionally calling `synthetic` inside `session.experimental.idle` causes an infinite loop | Injecting new input right before idle prevents the session from ever settling | Track a round cap or inspect `event.background` so your loop converges |
| Duplicate events arrive after hot-reloading a plugin | The `ctx.event.subscribe` loop wasn't bound to an `AbortController` cleaned up on unload | Call `controller.abort()` inside the cleanup function returned from `setup` |

---

## Lesson Summary

You learned:

1. OpenCode `v2.5.1`'s domain-scoped hook registration model (`ctx.<domain>.hook`) and the `v1` → `v2` migration mapping
2. Practical interception recipes: event-stream notifications, `tool.execute.before` security guards, `session.context` parameter/tool tuning, `permission.evaluate` decisions, `session.compaction`, and `shell.create.before`
3. **`v2.2.0` dynamic session instructions** (`ctx.session.instructions.entry.put / list / remove`): cache-preserving, persisted across compaction and revert, with zero extra turns
4. **`v2.4.4` HTTP request short-circuiting** (`event.response` in `session.http.request`): internal model gateways, offline mocking, and request-level compliance breakers

---

## Next Lesson Preview

> Next up is **[5.13 Custom Tools](/en/5-advanced/13-custom-tools)**, where you'll combine `ctx.tool.transform` and schema validation to build purpose-built tools for OpenCode.

---

## Quick Reference: Complete `v2.5.1` Runtime Hooks

OpenCode `v2.5.1`'s runtime hooks span 6 domains (domains supporting `{ providerID }` scoping are noted below):

### 1. `ctx.session.hook(name, fn, { providerID? })` (15 Hooks)

| Hook Name | Trigger Timing | Mutable Fields / Typical Uses |
| --- | --- | --- |
| `fork` | When a session forks | Contains `{ sessionID }` only; initialize state for the forked session |
| `prompt` | Before user input is enqueued | Mutate `prompt`, `metadata`, and `delivery` |
| `context` | Before sending a primary model request | Mutate `system`, `messages`, `options`, and `tools` (edit descriptions/schemas or delete tools) |
| `compaction` | Before sending a session compaction request | Mutate `system` / `messages` / `options` / `tools`, or set `event.result` to skip the model call |
| `generate` | Before an in-session `session.generate` request | Mutate `system`, `messages`, `options`, and `tools` |
| `title` | Before auto-generating a session title | Mutate `system` / `messages` / `options`, or set `event.result` to supply the title directly |
| `model.request` | Before building the model HTTP client | Mutate `baseURL` and `headers` |
| `http.request` | Before sending a model HTTP request (enhanced in `v2.4.4`) | Replace `request`, or set `response` to answer directly and skip upstream |
| `http.response` | After receiving a model HTTP response | Inspect or replace `response` (including responses synthesized by `http.request`) |
| `retry` | When a model call fails and prepares to retry | Mutate `decision` (`{ retry: false }` or `{ retry: true, delay }`) |
| `experimental.model.resolve` | Before resolving the actual model for this turn (experimental) | Override `model` within the same provider (e.g., Copilot Auto routing) |
| `experimental.ws.handshake` | Before establishing a WebSocket transport connection (experimental) | Mutate `url` and `headers` |
| `experimental.ws.send` | Before sending a WebSocket frame (experimental) | Mutate the `frame` string |
| `experimental.ws.receive` | Before processing a received WebSocket frame (experimental) | Mutate the `frame` string |
| `experimental.idle` | Right before a session finishes work and becomes idle (experimental) | Inspect `background` (background shells, subagents, image/video jobs) and optionally enqueue follow-up work |

### 2. The Other 5 Runtime Domains

| Domain & Registration | Hook Name | Trigger Timing | Key Fields & Uses |
| --- | --- | --- | --- |
| `ctx.tool.hook` | `execute.before` | Before tool execution | Mutate `tool` and `input`; **throwing rejects this tool call** |
| `ctx.tool.hook` | `execute.after` | After tool execution | Mutate `result` or `error` based on `status` (`"completed"` / `"error"`) |
| `ctx.permission.hook` | `evaluate` | During permission rule evaluation | Inspect `action` / `resources` / `metadata`; mutate `effect` and `message` |
| `ctx.shell.hook` | `create.before` | Before spawning a shell process | Mutate `command`, `cwd`, `timeout`, `shell`, and `env` |
| `ctx.aisdk.hook` (supports `{ providerID? }`) | `sdk` / `language` | While resolving AI SDK and language model instances | Inject a custom `event.sdk` or `event.language` |
| `ctx.experimental.push.hook` | `send` | Before sending a mobile push notification | Mutate `title`, `body`, `attention`, and `data`, or set `skip = true` to suppress delivery |

---

## Quick Reference: Common `v2.5.1` Events (`ctx.event.subscribe`)

| Event `type` | Description | Common Uses |
| --- | --- | --- |
| `session.created` | New session created | Initialize session state or seed dynamic instructions |
| `session.execution.started` | Session starts an execution turn | Record start timestamps, update status indicators |
| `session.execution.succeeded` | Session execution finishes successfully | Send completion notifications, trigger downstream jobs |
| `session.execution.failed` | Session execution fails | Alerting and error reporting |
| `session.execution.interrupted` | Session execution interrupted | Clean up external resources |
| `session.status` | Session status transition (`idle` / `busy` / `retry`) | Replaces deprecated `session.idle` for idle detection |
| `session.tool.called` / `session.tool.success` / `session.tool.failed` | Tool invocation and outcome | Audit logs, latency metrics |
| `session.compaction.ended` | Session compaction finished | Track compaction frequency and context high-water marks |
| `session.instructions.updated` | Session instruction baseline or delta updated | Audit changes to dynamic instructions |
| `permission.asked` / `permission.replied` | Permission requested and answered | Permission auditing and automated approval bridges |
| `filesystem.changed` | Workspace filesystem change detected | Trigger index refreshes or lint/check jobs |

---

## Appendix: Source Reference

<details>
<summary><strong>Click to expand source locations</strong></summary>

> Target version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| 6 hook domains, failure channel, and `trigger` engine | [`packages/core/src/plugin/hooks.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/hooks.ts#L15-L118) | 15-118 |
| All 15 `SessionHooks` and `SessionDomain` definitions | [`packages/plugin/src/promise/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/session.ts#L15-L248) | 15-248 |
| `SessionHttpRequest` (with `response?: Response`) and `SessionHttpResponse` | [`packages/plugin/src/promise/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/session.ts#L94-L110) | 94-110 |
| `session.http.request` short-circuit response and `http.response` dispatch | [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/model-request.ts#L536-L582) | 536-582 |
| `ToolHooks` (`execute.before` / `execute.after`) signatures | [`packages/plugin/src/promise/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/tool.ts#L51-L89) | 51-89 |
| `PermissionHooks` (`evaluate`) signature | [`packages/plugin/src/promise/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/permission.ts#L8-L32) | 8-32 |
| `ShellHooks` (`create.before`) signature | [`packages/plugin/src/promise/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/shell.ts#L3-L17) | 3-17 |
| `AISDKHooks` (`sdk` / `language`) signatures | [`packages/plugin/src/promise/aisdk.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/aisdk.ts#L5-L22) | 5-22 |
| `PushHooks` (`send`) signature | [`packages/plugin/src/promise/push.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/push.ts#L8-L54) | 8-54 |
| `EventDomain` (`subscribe`) signature | [`packages/plugin/src/promise/event.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/event.ts#L5-L11) | 5-11 |
| Promise plugin adapter (`toolError` and `session.instructions` bridging) | [`packages/plugin/src/promise/adapter.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/adapter.ts#L266-L298) | 266-298 |
| Promise plugin `session.instructions.entry.{list,put,remove}` bridge | [`packages/plugin/src/promise/adapter.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/adapter.ts#L700-L744) | 700-744 |
| `InstructionEntry` key rule and `MaxValueBytes = 256 * 1024` | [`packages/schema/src/instruction-entry.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/instruction-entry.ts#L10-L40) | 10-40 |
| `InstructionEntry` persistent storage and `<context>` / delta rendering | [`packages/core/src/session/instruction-entry.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/instruction-entry.ts#L78-L169) | 78-169 |
| `InstructionState` baseline freeze, `advanceEpoch` (compaction), and `rewind` (revert) | [`packages/core/src/session/instruction-state.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/instruction-state.ts#L21-L170) | 21-170 |
| Projector maintaining instruction state across Compaction and Revert | [`packages/core/src/session/projector.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/projector.ts#L1130-L1206) | 1130-1206 |
| PluginHost exposing `ctx.session.instructions.entry.*` | [`packages/core/src/plugin/host.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/host.ts#L684-L702) | 684-702 |
| `session.status` and deprecated `session.idle` event definitions | [`packages/schema/src/session-status-event.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/session-status-event.ts#L35-L53) | 35-53 |

**Key Constants and Types**:
- `InstructionEntry.Key`: `/^[a-z0-9][a-z0-9._-]*$/u`, mapped server-side to `api/<key>`
- `InstructionEntry.MaxValueBytes = 256 * 1024`: Maximum serialized JSON byte size per dynamic instruction entry (256 KiB)
- `SessionHttpRequest`: Exposes writable `request: Request` and optional `response?: Response` (setting `response` skips the upstream network call)
- `ModelHookOptions`: `{ readonly providerID?: string }`, scoping `session` and `aisdk` hooks to a single provider

</details>
