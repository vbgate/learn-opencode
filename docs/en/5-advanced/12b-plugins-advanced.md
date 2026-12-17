---
title: "5.12b Advanced Plugins: Events, Transforms & Auth | OpenCode Tutorial"
subtitle: "OpenCode v2 Event Subscriptions, Domain Transforms, Feature Hooks, and Integration Extensions"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.12b"
duration: "30 minutes"
practice: "40 minutes"
level: "Advanced"
description: "Learn OpenCode v2.6.2 advanced plugins: Promise & Effect APIs, event streams, domain transforms, 6 hook domains with experimental.step, tools, and integrations."
tags:
  - "Plugins"
  - "Hooks"
  - "Event Streams"
  - "Integration"
  - "Advanced Extensions"
prerequisite:
  - "5.12a Plugin Basics"
---

# Advanced Plugins

> 💡 **In one sentence**: OpenCode `v2.6.2` splits plugin capabilities into three distinct channels—event stream subscriptions, state-domain transforms, and runtime hooks—and replaces the legacy `auth` hook completely with `ctx.integration`.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/plugins-advanced-notes.mini.webp"
     alt="5.12b Advanced Plugins Study Notes"
     data-zoom-src="/images/5-advanced/plugins-advanced-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

::: warning ⚠️ Version Alignment Note (OpenCode v2.6.2)
This lesson and [5.12a Plugin Basics](/en/5-advanced/12a-plugins-basics) are both pinned strictly to OpenCode **`v2.6.2`** source code ([5.12c Hook Tutorial](/en/5-advanced/12c-hooks) still targets `v2.5.1`; comparing the source at the two tags, the only addition to the hook definitions is `experimental.step`, while the other 15 are unchanged). Pay attention to three points when upgrading:
1. **No v1 `@opencode-ai/plugin` runtime compatibility layer**: While a legacy `plugin` field in `opencode.json` is automatically normalized to `plugins`, plugin code itself must migrate to **`@opencode/plugin`** (`export default Plugin.define({ id, setup })`) or **`@opencode/plugin/effect`** (`export default Plugin.define({ id, effect })`). Legacy plugins that return a large hooks dictionary fail immediately at load time with `PluginModule.LoadError`.
2. **Complete overhaul of hooks and events**: Legacy `event` callbacks, the `config` hook, `chat.params`, `permission.ask`, `auth`, and the `bash` tool name are gone. Instead, invoke domain-scoped APIs: `ctx.event.subscribe`, `ctx.<domain>.transform`, `ctx.<domain>.hook`, and `ctx.integration.transform`.
3. **`v2.6` opens up a few more capabilities in this model** (the contract is unchanged—things are simply more convenient): session hooks gain `experimental.step` (16 in total now); `ctx.experimental.generate` exposes `transcription`; OAuth authorization results can carry a `notice`; and a missing session consistently throws the public `SessionNotFoundError`. Desktop GUI plugins switched to Psychoscript in `v2.6`, which is a separate contract—see [5.12a Plugin Basics](/en/5-advanced/12a-plugins-basics).
:::

## What You'll Learn

- Distinguish between `@opencode/plugin`'s **Promise API** and **Effect API**, and know how to ship a transitional package compatible with both v1 and v2
- Subscribe to the `v2.6.2` public server event stream with type-level filtering via `ctx.event.subscribe`, paired with `AbortController` for clean hot-reload teardown
- Rewrite `provider`, `model`, `agent`, `command`, `tool`, `mcp`, `skill`, and other domain registries using `ctx.<domain>.transform` + `reload()`
- Map legacy v1 hooks to the 6 `v2.6.2` runtime hook domains to build security guardrails and request customizations, and inject messages before each model step with `experimental.step`
- Build authentication and external service integrations supporting all five auth methods (`key` / `env` / `oauth` / `command` / `external`) via `ctx.integration.transform` and `ctx.integration.connection`
- Combine `ctx.storage` for isolated state persistence to ship a hot-reloadable production plugin

---

## Dual API Contracts and the v1 Transition Pattern

In `v2.6.2`, server plugins are unified under the **`@opencode/plugin`** package, which exposes two functionally equivalent entry points:

| Dimension | Promise API (Recommended) | Effect API |
| --- | --- | --- |
| Import path | `@opencode/plugin` | `@opencode/plugin/effect` |
| Entry contract | `Plugin.define({ id, setup })` | `Plugin.define({ id, effect })` |
| Async model | `async / await`, `Promise`, `AbortSignal` | `Effect.gen`, `Stream`, `Scope` |
| Resource cleanup | Return `() => void \| Promise<void>` from `setup` | Released automatically via `Scope.Scope` (`Effect.addFinalizer`) |
| Best for | Most business plugins and internal team extensions | Built-in OpenCode plugins and existing Effect codebases |

When loading a plugin, the OpenCode host resolves `effect` and `@opencode/plugin` to the same shared runtime instance. Both APIs interoperate seamlessly at the core registry, hook engine, and storage layers (internally, the `fromPromise` adapter bridges Promise plugins into Effect plugins).

::: details 📦 Transitional Publishing: Supporting v1 (1.18.29+) and v2 in One npm Package
OpenCode `v2.6.2` does not include an automatic translation layer for v1 hooks. If you maintain a public npm plugin and still need temporary compatibility with OpenCode `1.18.29+`, you can expose v2's `id` / `setup` alongside v1's `server()` on the default export:

```ts
// src/index.ts
import { Plugin } from "@opencode/plugin"

export default {
  // OpenCode v2 reads id and setup (or effect) and ignores server()
  ...Plugin.define({
    id: "my-org.example",
    async setup(ctx) {
      await ctx.tool.hook("execute.before", (event) => {
        console.log("[v2] tool:", event.tool)
      })
    },
  }),
  // OpenCode v1 (1.18.29+) invokes server()
  async server() {
    return {
      "tool.execute.before": async (input: { tool: string }) => {
        console.log("[v1] tool:", input.tool)
      },
    }
  },
}
```

The two implementations stay completely independent and do not translate hooks between each other; once you drop v1 support, simply remove `server()`.
:::

---

## Three Extension Channels in v2 Plugins

Early v1 plugins only distinguished between "event hooks" and "functional hooks." In `v2.6.2`, plugin capabilities are separated into three clean, non-overlapping channels:

| Channel | Core API | Characteristics & Lifecycle | Typical Uses |
| --- | --- | --- | --- |
| **Event Stream Subscription** | `ctx.event.subscribe({ types?, signal? })` | Passive, read-only, filtered on demand; returns an `AsyncIterable` | Audit logs, completion notifications, metrics, triggering external refreshes |
| **State-Domain Transform** | `ctx.<domain>.transform(editor)` + `reload()` | Synchronous, replayable registry edits; automatically rolled back on unload or `dispose()` | Registering tools/commands/agents/integrations, tuning models & providers, managing MCP/skills |
| **Runtime Hook** | `ctx.<domain>.hook(name, fn, opts?)` | Intercepts live workflows with a single mutable `event` object; runs sequentially in plugin order | Guarding tool inputs/outputs, steering permission evaluation, rewriting model requests and HTTP traffic, customizing compaction & shell |

> Every `transform()` and `hook()` call returns a `Registration` handle (with `await registration.dispose()`). On plugin unload or hot reload, any registrations you haven't manually disposed of are cleaned up automatically—no manual tracking list needed. You only need to tear down self-managed resources (such as event stream loops, timers, or child processes) in the cleanup function returned from `setup`.

---

## Event Stream Subscription (`ctx.event.subscribe`)

<AdInArticle />

In `v2.6.2`, events are no longer delivered via an `event: async ({ event }) => ...` callback, and the payload property has been unified from `event.properties` to **`event.data`**. Call `ctx.event.subscribe()` to obtain an async iterable, passing `types` for server-side filtering and automatic TypeScript narrowing:

```ts
// .opencode/plugins/event-watcher.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.event-watcher",
  setup: (ctx) => {
    const controller = new AbortController()

    void (async () => {
      for await (const event of ctx.event.subscribe({
        types: ["session.created", "session.execution.succeeded", "filesystem.changed"],
        signal: controller.signal,
      })) {
        if (event.type === "session.execution.succeeded") {
          console.log("Session execution succeeded:", event.data.sessionID)
        }
        if (event.type === "filesystem.changed") {
          console.log("Filesystem changed:", event.data)
        }
      }
    })().catch(() => {})

    // Cleanly terminate the event stream on plugin unload or hot reload
    return () => controller.abort()
  },
})
```

::: info ℹ️ Two Boundary Rules for Event Stream Subscriptions
1. **Plugins never receive `server.connected` or `experimental.space.*`**: Because plugins execute inside the server process rather than as external SSE clients, both the type system and runtime exclude these two event groups automatically. Passing an unknown event type logs a server warning and is ignored.
2. **Pay attention to `location` on event payloads**: `ctx.location` reflects the working directory where the plugin was loaded, whereas the event stream may dispatch events across locations. When acting on a specific session or workspace, read `event.data` or `event.location` from the event itself.
:::

### Quick Reference: Common `v2.6.2` Public Events

All events below are taken directly from `EventManifest.ServerDefinitions` (`packages/schema/src/event-manifest.ts`):

| Category | Real `v2.6.2` Event `type` | Trigger & Notes |
| --- | --- | --- |
| **Session lifecycle** | `session.created` / `session.deleted` / `session.forked` / `session.renamed` / `session.moved` / `session.archived` / `session.unarchived` | Session creation, deletion, forking, renaming, directory moves, and archiving |
| **Session execution & status** | `session.execution.started` / `succeeded` / `failed` / `interrupted`, `session.status` | Tracks each inference turn starting, succeeding, failing, or interrupting, plus `idle/busy/retry` transitions (**recommended replacement for deprecated `session.idle`**) |
| **Steps & streaming output** | `session.step.started` / `first-token` / `streamed` / `ended` / `failed`, `session.text.*`, `session.reasoning.*` | Model steps and phase changes in text/reasoning streams |
| **Tool execution** | `session.tool.called` / `progress` / `success` / `failed` / `durable` | Tool call start, progress updates, and success/failure settlement |
| **Compaction, instructions & revert** | `session.compaction.started` / `delta` / `ended` / `failed`, `session.instructions.updated`, `session.revert.staged` / `committed` / `cleared` | Context compaction (replaces legacy `session.compacted`), dynamic instruction updates, and revert |
| **Permissions & interactive forms** | `permission.asked` / `permission.replied`, `form.created` / `replied` / `cancelled` | Permission prompts and replies (replaces legacy `permission.updated`), plus interactive forms |
| **Files, VCS & worktrees** | `filesystem.changed`, `vcs.branch.updated`, `worktree.updated` / `resolved` | Workspace file changes (replaces legacy `file.edited` / `file.watcher.updated`), Git branches, and worktree state |
| **Session media & background jobs** | `session.asset.added` / `updated` / `removed`, `experimental.job.updated` | Additions, updates, and removals of session media assets; background jobs starting, moving to the background, or finishing (experimental) |
| **MCP, config & plugins** | `config.updated`, `plugin.updated`, `mcp.status.changed` / `mcp.resources.changed` / `experimental.mcp.event` | Config reloads, plugin status changes, MCP connections, and MCP push events |
| **Credentials & registry updates** | `credential.updated` / `switched`, `integration.updated`, `provider.updated`, `model.updated`, `agent.updated`, `command.updated`, `skill.updated` | Account switching and domain registry refreshes |
| **Artifacts, secrets & push** | `artifact.updated`, `env_secret.updated`, `experimental.push.updated` | State changes for interactive artifacts, environment secrets, and mobile push |
| **Shell / PTY / TUI / Installation / RPC** | `shell.created` / `exited` / `deleted`, `pty.*`, `persistent-pty.*`, `tui.prompt.append` / `command.execute` / `toast.show` / `session.select`, `installation.updated` / `update-available`, `rpc.*` | Terminal processes, TUI interactions, version updates, and custom plugin RPC events |

> Heads-up: Legacy v1 events such as `command.executed`, `lsp.client.diagnostics`, `lsp.updated`, `message.updated`, `todo.updated`, and `file.edited` are no longer part of the `v2.6.2` public server event stream (`EventManifest.ServerDefinitions`).

---

## State-Domain Transforms: Replacing the v1 `config` Hook

OpenCode `v2.6.2` no longer hands plugins a single giant mutable `config` object to mutate freely. Instead, every stateful domain exposes its own isolated `transform` and `reload` API:

```text
ctx.agent        ctx.command      ctx.integration   ctx.mcp
ctx.model        ctx.provider     ctx.reference     ctx.skill
ctx.tool         ctx.vcs          ctx.websearch     ctx.worktree
```

**Three core rules for transforms**:
1. **Callbacks must be synchronous and lightweight**: Every registration, removal, or `reload()` replays all active transforms in registration order. Perform external I/O (such as fetching a remote model list) asynchronously outside the callback, cache the result in a variable, and call `await ctx.<domain>.reload()` whenever the cached data changes.
2. **`ctx.provider` and `ctx.model` are now split**: Earlier preview builds used `ctx.catalog.transform`; `v2.6.2` formally splits it into two stages. `ctx.provider.transform` injects or modifies provider configurations and source model definitions, while `ctx.model.transform` runs after provider availability is resolved to filter, rename, or set default models across all active providers' candidate models.
3. **Edits take effect immediately for subsequent reads**: Even inside `setup()`, calling `ctx.model.list()` or `ctx.tool.list()` right after registering a `transform` immediately reflects your changes.

```ts
// .opencode/plugins/model-policy.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "company.model-policy",
  setup: async (ctx) => {
    // 1. Inject a shared team header into a specific provider
    await ctx.provider.transform((editor) => {
      editor.update("anthropic", (provider) => {
        provider.headers = { ...provider.headers, "x-team": "platform" }
      })
    })

    // 2. Filter out models with output pricing above $20 (re-runs automatically when providers reload)
    await ctx.model.transform((editor) => {
      editor
        .list()
        .filter((model) => model.cost.some((tier) => tier.output > 20))
        .forEach((model) => {
          editor.remove(model.providerID, model.id)
        })
    })

    // 3. Register a dedicated code-review subagent and a shortcut command
    await ctx.agent.transform((editor) => {
      editor.update("sec-reviewer", (agent) => {
        agent.description = "Subagent focused on finding security vulnerabilities"
        agent.mode = "subagent"
        agent.system = "Focus on reviewing auth bypasses, injection risks, and sensitive data leaks; report only reproducible issues."
      })
    })

    await ctx.command.transform((editor) => {
      editor.add({
        name: "sec-review",
        description: "Trigger a security review of the current changes",
        execute: async ({ sessionID, prompt, delivery }) => {
          await ctx.session.prompt({
            ...prompt,
            sessionID,
            text: `Please invoke @sec-reviewer to review the current code changes.\n\n${prompt.text}`,
            delivery,
          })
        },
      })
    })
  },
})
```

---

## Functional Hooks (Runtime Hooks) Overview & v1 Migration Map

In `v2.6.2`, runtime hooks are organized across **6 runtime domains** (`packages/core/src/plugin/hooks.ts`): `session`, `tool`, `permission`, `shell`, `aisdk`, and `experimental.push`. The biggest changes from v1 are:
- All hooks are registered imperatively inside `setup(ctx)` via `ctx.<domain>.hook(name, handler, options?)`.
- Handlers receive a **single mutable `event` object**—mutate its fields directly in place.
- `session` hooks whose events carry a `model` field, together with the `aisdk` hooks, accept a third argument `{ providerID: "..." }` that scopes interception precisely to a single model provider; events without a `model` field, such as `fork`, `prompt`, `experimental.step`, and `experimental.idle`, cannot be filtered by provider.

### Legacy v1 Hooks → `v2.6.2` Status

| Legacy v1 Hook | `v2.6.2` Home | Equivalent API & Key Changes |
| --- | --- | --- |
| `event` | Moved to event stream | `ctx.event.subscribe({ types?, signal? })` (payload under `event.data`) |
| `config` | Split into domain transforms | Use domain-specific `ctx.provider / model / agent / mcp / tool.transform(...)` |
| `tool` / `tool.definition` | Moved to tool transform | Global edits via `ctx.tool.transform(...)`; per-session edits via `ctx.session.hook("context", ...)` mutating `event.tools` |
| `auth` | Replaced by Integration domain | Use `ctx.integration.transform(...)` and `ctx.integration.connection.*` |
| `chat.message` | Native v2 hook (renamed) | `ctx.session.hook("prompt", fn)`: mutate `event.prompt` / `metadata` / `delivery` before queueing (cannot filter by provider) |
| `chat.params` | Native v2 hook (merged) | `ctx.session.hook("context", fn)`: mutate `event.options` (e.g. `temperature`, `maxTokens`, provider-specific options) |
| `chat.headers` | Native v2 hook (split) | `ctx.session.hook("model.request", fn)` for `headers`/`baseURL`; use `http.request` for raw HTTP messages |
| `experimental.chat.system.transform` / `messages.transform` | Native v2 hook (graduated & merged) | `ctx.session.hook("context", fn)`: edit `event.system` and `event.messages` directly (with separate `compaction` / `generate` / `title` hooks) |
| `experimental.session.compacting` | Native v2 hook (graduated) | `ctx.session.hook("compaction", fn)`: edit `event.system`/`messages`, or set `event.result` to bypass the compaction model |
| `permission.ask` | Native v2 hook (renamed) | `ctx.permission.hook("evaluate", fn)`: mutate `event.effect` (`"allow" \| "ask" \| "deny"`) and `event.message` |
| `tool.execute.before` / `.after` | Native v2 hook (domain-scoped) | `ctx.tool.hook("execute.before" \| "execute.after", fn)`; note the built-in command tool is now named **`shell`** |
| `shell.env` | Native v2 hook (expanded) | `ctx.shell.hook("create.before", fn)`: customize `command`, `cwd`, `timeout`, and `shell` in addition to `env` |
| `command.execute.before`, `experimental.text.complete`, `experimental.compaction.autocontinue`, `experimental.provider.small_model` | **No direct v2 equivalent** | Redesign around your actual intent using `ctx.command.transform`, `session.prompt`, or model/event APIs |
| — (New in v2) | Native / experimental v2 hooks | `session`: `fork`, `generate`, `title`, `http.request`/`http.response`, `retry`, `experimental.model.resolve`, `experimental.ws.*`, `experimental.step`, `experimental.idle`; `aisdk`: `sdk`/`language`; `experimental.push`: `send` |

### Essential Functional Hooks in Practice

> This section highlights high-frequency patterns. For hands-on walkthroughs of the remaining Session Hooks, cache-safe `ctx.session.instructions.entry`, and short-circuiting responses directly with `session.http.request` (`event.response`), read [5.12c Hook Tutorial](/en/5-advanced/12c-hooks) alongside this guide (12c covers the 15 hooks from `v2.5.1`, while this lesson adds `experimental.step`, new in `v2.6`).

#### 1. Layered Session Request Interception (`prompt` / `context` / `model.request` / `retry`)

```ts
// .opencode/plugins/session-controls.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "company.session-controls",
  setup: async (ctx) => {
    // 1. Before user input is persisted and enqueued: redact secrets and attach metadata (read-only in later context hooks)
    await ctx.session.hook("prompt", (event) => {
      event.prompt.text = event.prompt.text.replaceAll("INTERNAL_TOKEN", "[REDACTED]")
      event.metadata = { ...event.metadata, sanitized: true }
    })

    // 2. Before the primary model request: tune generation parameters and the system prompt per provider
    await ctx.session.hook(
      "context",
      (event) => {
        event.system.push({ type: "text", text: "When answering code review questions, cite verifiable file paths and line numbers first." })
        event.options.temperature = 0.2
        event.options.maxTokens = 8_000
      },
      { providerID: "openai" },
    )

    // 3. Before building the model request client: attach tracing headers (distinguish primary/compaction/title/generate via event.kind)
    await ctx.session.hook("model.request", (event) => {
      event.headers["X-Session-ID"] = event.sessionID
      event.headers["X-Request-Kind"] = event.kind
    })

    // 4. Customize retry policy: wait a fixed 10 seconds on HTTP 429 rate limits, and stop retrying from attempt 3 onward
    await ctx.session.hook("retry", (event) => {
      if (event.error.status === 429) {
        event.decision = { retry: true, delay: 10_000 }
        return
      }
      if (event.attempt >= 3) {
        event.decision = { retry: false }
      }
    })
  },
})
```

#### 2. Combined Guardrails for Tools, Permissions, and Shell

Keep in mind that the tool name changed from v1's `bash` to **`shell`**, and only `tool.execute.before` may throw to reject a single call (`execute.after` is only for observation and editing `event.result` / `event.error`):

```ts
// .opencode/plugins/safety-guard.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "company.safety-guard",
  setup: async (ctx) => {
    // Block dangerous shell commands (throwing in execute.before rejects this call and reports the reason to the model)
    await ctx.tool.hook("execute.before", (event) => {
      if (event.tool !== "shell") return
      const input = event.input as { command?: string } | undefined
      if (input?.command?.includes("rm -rf")) {
        throw new Error("Security policy: shell commands containing rm -rf are prohibited")
      }
    })

    // Attach observability metadata after tool execution
    await ctx.tool.hook("execute.after", (event) => {
      if (event.status === "completed") {
        event.result = {
          ...event.result,
          metadata: { ...event.result.metadata, observedAt: new Date().toISOString() },
        }
      }
    })

    // Permission evaluation (runs only when rule evaluation yields allow / ask; explicitly configured deny rules cannot be overridden by hooks)
    await ctx.permission.hook("evaluate", (event) => {
      if (event.action === "read" && event.resources.every((p) => p.startsWith("/safe/"))) {
        event.effect = "allow"
      }
    })

    // Tighten the timeout and inject environment variables before the shell process is created
    await ctx.shell.hook("create.before", (event) => {
      event.timeout = Math.min(event.timeout, 60_000)
      event.env.CI = "1"
    })
  },
})
```

#### 3. Low-Level AI SDK Hooks (`ctx.aisdk.hook`)

When you need to plug in a custom `@ai-sdk/*` adapter instance or switch language model routing for a specific provider, use `ctx.aisdk.hook("sdk" | "language", fn, { providerID? })`:

```ts
await ctx.aisdk.hook(
  "language",
  (event) => {
    // For example, route the specified provider consistently through the Responses API
    event.language = event.sdk.responses(event.model.modelID)
  },
  { providerID: "xai" },
)
```

#### 4. Injecting Messages Before Each Model Step (`experimental.step`)

New in `v2.6`, `experimental.step` fires **before every model step starts**, ahead of the input about to be delivered in the next step; it fires once more if a compaction just happened within the step. `event.first` tells you whether this is the first step after the session went idle; anything in `event.messages` is written to history before the step and sent to the model as user messages—they bypass the inbox, so they neither wake the session nor count as a prompt:

```ts
await ctx.session.hook("experimental.step", (event) => {
  // Only chime in on the first step of a run, to avoid flooding every step
  if (!event.first) return
  event.messages.push({
    text: "Before making changes, list the files you plan to modify.",
    // Messages without a description are hidden in the timeline; add one if you want it visible in the record
    description: "Step checkpoint reminder",
  })
})
```

---

## Registering Custom Tools Inside a Plugin

In `v2.6.2`, custom tools are no longer returned as a `{ tool: { ... } }` dictionary—they are registered synchronously through **`ctx.tool.transform`**. The `input` (and optional `output`) parameter supports **JSON Schema**, **Effect Schema**, and **Standard Schema v1 (including Zod v4)** alike, and the executor returns a structured `{ content?, output?, metadata? }` object:

```ts
// .opencode/plugins/custom-tool-demo.ts
import { Schema } from "effect"
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "company.tools",
  setup: async (ctx) => {
    await ctx.tool.transform((editor) => {
      // Optional: declare a namespace to group tools in the Code Mode catalog
      editor.namespace({
        name: "acme",
        description: "Internal team ops and query tools",
      })

      editor.add({
        name: "health_check",
        description: "Check the health status of an internal service",
        // codemode defaults to true (exposed via the execute sandbox); set false to expose as a direct tool
        options: { namespace: "acme", codemode: true, permission: "acme_health" },
        input: Schema.Struct({
          service: Schema.String.annotate({ description: "Service name, e.g. billing" }),
        }),
        output: Schema.Struct({
          service: Schema.String,
          ok: Schema.Boolean,
          status: Schema.Number,
        }),
        execute: async ({ service }, context) => {
          // 1. Trigger a permission check (reusing OpenCode's unified permission system)
          await ctx.permission.assert({
            sessionID: context.sessionID,
            agent: context.agent,
            source: { type: "tool", messageID: context.messageID, id: context.id },
            action: "acme_health",
            resources: [service],
            save: [service],
          })

          // 2. Push live progress and use context.signal for cooperative cancellation
          await context.progress({ status: `checking ${service}` })
          const res = await fetch(`https://status.internal/${encodeURIComponent(service)}`, {
            signal: context.signal,
          })

          return {
            output: { service, ok: res.ok, status: res.status },
            content: `${service} returned HTTP ${res.status}`,
          }
        },
      })
    })
  },
})
```

::: tip 💡 Understanding `context.signal`: Cooperative Stop
The Promise adapter forwards the host's `context.signal` to `execute(input, context)` as-is. This signal aborts when the call is interrupted; if the tool has read it, it also aborts when the user hits "Stop", and whatever the tool subsequently returns or throws is still reported as the result of that call rather than being cut off abruptly. So passing `signal` to `fetch` as shown above is both a cancellation and the most graceful way to stop. This forwarding has long existed in the plugin adapter; what `v2.6` adds is the same forwarding on the `@opencode/ai` side in `ToolRuntime.dispatch`—see [5.10c SDK v2](/en/5-advanced/10c-sdk-v2).
:::

For a complete, hands-on guide to schema selection, Code Mode exposure rules, cooperative cancellation via `ToolContext.signal`, output truncation, and permission controls, continue to the next lesson, [5.13 Custom Tools](/en/5-advanced/13-custom-tools).

---

## Authentication & External Service Integrations: A Deep Dive into `ctx.integration`

In `v2.6.2`, the v1 `auth: { provider, methods, loader }` hook has been completely removed and upgraded into the **`ctx.integration`** domain. Beyond LLM providers, it can also provide standardized login, encrypted credential storage, multi-account switching, automatic refresh, and status reporting for any external service (enterprise gateways, ticketing systems, internal search, code hosting).

### 1. Five Native Authentication Methods (`IntegrationMethod`)

`packages/plugin/src/promise/integration.ts` and `packages/schema/src/integration.ts` define five authentication methods:

| `type` | Required / Common Fields | Use Cases |
| --- | --- | --- |
| `"key"` | `label?`, `form?` | API key / PAT login, optionally paired with a custom form to collect extra information such as tenant or domain |
| `"env"` | `names: string[]` | Reading credentials automatically from the specified environment variables (e.g. `["ACME_API_KEY", "ACME_TOKEN"]`) |
| `"oauth"` | `id`, `label`, `form?` + `authorize`, `refresh?`, `revoke?`, `label?` | Browser OAuth authorization: `mode: "auto"` (local callback + optional `submit(redirect)` to support pasting a redirect link from a remote machine) or `mode: "code"` (manual authorization code paste); the authorization result can carry a `notice?` (text shown during login, such as applicable terms) and `expiresAt?` |
| `"command"` | `id`, `label`, `command: string[]` | Logging in by invoking an external CLI login command (e.g. `["acme", "login"]`) |
| `"external"` | `id`, `label`, `form?` | Credentials managed entirely by an external tool (such as the built-in Claude Agent using `claude auth login`), while OpenCode only records the connection selection |

Here `form` replaces v1's `prompts` with structured `Form.Fields` (`packages/schema/src/form.ts`), supporting six field types—`string`, `number`, `integer`, `boolean`, `multiselect`, and `external`—plus dynamic show/hide via `when: [{ key, op: "eq" | "neq", value }]` based on the values of earlier fields.

### 2. Registering Auth Methods and Reading the Active Connection

```ts
// .opencode/plugins/acme-auth.ts
import { Integration, Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "company.acme-auth",
  setup: async (ctx) => {
    // 1. Register the integration name and multiple auth methods
    await ctx.integration.transform((editor) => {
      editor.update("acme", (integration) => {
        integration.name = "Acme Internal Platform"
      })

      // Method A: Zero-login credential read from an environment variable
      editor.method.update({
        integrationID: "acme",
        method: { type: "env", names: ["ACME_API_KEY"] },
      })

      // Method B: API Key + custom form field (collects the gateway URL)
      editor.method.update({
        integrationID: "acme",
        method: {
          type: "key",
          label: "Acme API Key",
          form: [
            {
              type: "string",
              key: "endpoint",
              title: "Gateway URL",
              default: "https://api.acme.internal",
              pattern: "^https?://\\S+$",
              required: true,
            },
          ],
        },
      })

      // Method C: OAuth authorization code flow (with automatic refresh and revoke on logout)
      editor.method.update({
        integrationID: "acme",
        method: { id: "acme-oauth", type: "oauth", label: "Acme SSO Login" },
        authorize: async () => ({
          url: "https://sso.acme.internal/oauth/authorize?client_id=opencode",
          instructions: "Complete SSO login in your browser, then paste the authorization code",
          notice: "By signing in, you agree to the terms of use of the Acme internal platform.",
          mode: "code",
          callback: async (code) => {
            const res = await fetch("https://sso.acme.internal/oauth/token", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ code }),
            })
            const tokens = (await res.json()) as {
              access_token: string
              refresh_token: string
              expires_in: number
            }
            return {
              type: "oauth",
              methodID: Integration.MethodID.make("acme-oauth"),
              access: tokens.access_token,
              refresh: tokens.refresh_token,
              expires: Date.now() + tokens.expires_in * 1_000,
            }
          },
        }),
        refresh: async (credential) => {
          const res = await fetch("https://sso.acme.internal/oauth/token", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ grant_type: "refresh_token", refresh_token: credential.refresh }),
          })
          const tokens = (await res.json()) as { access_token: string; expires_in: number }
          return {
            ...credential,
            access: tokens.access_token,
            expires: Date.now() + tokens.expires_in * 1_000,
          }
        },
      })
    })

    // 2. Resolve the active connection and credential before business requests or model calls
    await ctx.session.hook(
      "model.request",
      async (event) => {
        const active = await ctx.integration.connection.active("acme")
        if (!active) return
        const credential = await ctx.integration.connection.resolve(active)
        if (!credential) return

        if (credential.type === "oauth") {
          event.headers.authorization = `Bearer ${credential.access}`
        } else if (credential.type === "key") {
          event.headers.authorization = `Bearer ${credential.key}`
        }
      },
      { providerID: "acme" },
    )
  },
})
```

If an external login becomes invalid (for example, a local CLI session expires or a token is revoked remotely), the plugin can also call `await ctx.integration.connection.status({ integrationID, connection, status: { status: "needs_auth", message: "..." } })` to report a warning to the CLI and OpenCode Desktop, and pass `status: undefined` to clear it once recovered.

---

## Persistent Storage (`ctx.storage`) and Cross-Surface RPC (`ctx.rpc`)

Advanced plugins frequently need cross-session state or structured communication between a server plugin and UI-side extensions such as the TUI:

- **Isolated plugin storage (`ctx.storage`)**: Backed by strict key-prefix isolation (`plugin:<hex(pluginID)>:`), supporting `get(key)`, `set(key, json)`, `remove(key)`, and paginated prefix scans via `scan({ prefix, after?, limit? })`—no ad-hoc temporary JSON files required.
- **Strongly typed RPC (`ctx.rpc`)**: A plugin can declare a portable contract in its `./rpc` entry point; the server registers methods with `ctx.rpc.register(definition, handlers)` and pushes custom `rpc.*` events via `registration.events.emit(...)`, so the TUI and other clients can call them type-safely. Psychoscript GUI plugins on the desktop side call these methods through the host's `Server` service via `Server.RpcAsync(rpcId, method, input)` (i.e. `POST /api/rpc/<rpcId>/<method>`).

---

## End-to-End Example: Session Duration Tracking & Request Headers Plugin

Here is a complete rewrite of the classic time-tracking plugin in idiomatic `v2.6.2` style, combining event stream subscriptions, `ctx.storage` persistence, a `model.request` hook, and teardown cleanup:

```ts
// .opencode/plugins/time-tracking.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.time-tracking",
  setup: async (ctx) => {
    const startTimes = new Map<string, number>()
    const controller = new AbortController()

    // 1. Subscribe to session start and success events, record the duration of each turn, and persist the stats
    void (async () => {
      for await (const event of ctx.event.subscribe({
        types: ["session.execution.started", "session.execution.succeeded"],
        signal: controller.signal,
      })) {
        const sessionID = event.data.sessionID

        if (event.type === "session.execution.started") {
          startTimes.set(sessionID, Date.now())
          continue
        }

        const startedAt = startTimes.get(sessionID)
        if (!startedAt) continue
        startTimes.delete(sessionID)

        const durationMs = Date.now() - startedAt
        const prev = (await ctx.storage.get(`stats/${sessionID}`)) as
          | { runs: number; totalMs: number }
          | undefined
        await ctx.storage.set(`stats/${sessionID}`, {
          runs: (prev?.runs ?? 0) + 1,
          totalMs: (prev?.totalMs ?? 0) + durationMs,
        })
        console.log(`[time-tracking] ${sessionID} turn took ${Math.round(durationMs / 1000)}s`)
      }
    })().catch(() => {})

    // 2. Automatically attach a session tracing header to all model requests
    await ctx.session.hook("model.request", (event) => {
      event.headers["X-Session-ID"] = event.sessionID
    })

    // 3. Abort the background event listener loop on hot reload or unload
    return () => {
      controller.abort()
      startTimes.clear()
    }
  },
})
```

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| Importing `@opencode-ai/plugin` or exporting a named function fails to load | `v2.6.2` has no v1 compatibility runtime and strictly validates the default export | Switch to `@opencode/plugin` and `export default Plugin.define({ id, setup })` |
| Calling `ctx.catalog.transform` throws an error | The `catalog` domain was split into `ctx.provider` and `ctx.model` | Use `ctx.provider.transform` for provider source definitions and `ctx.model.transform` for model filtering/overrides |
| Using `async` inside a `transform` callback to await an API response | All domain `transform` editors must execute synchronously | `await` data outside the callback, cache it, and call `await ctx.<domain>.reload()` when it changes |
| Subscribing to `session.idle` or `file.edited` behaves unexpectedly or receives nothing | `session.idle` is deprecated and `file.edited` was removed | Subscribe to `session.execution.succeeded` / `session.status` and `filesystem.changed` instead |
| Intercepting `bash` inside `tool.execute.before` never matches | The built-in terminal tool was renamed to `shell` in v2 | Match `event.tool === "shell"` instead |
| `permission.evaluate` never catches operations that are configured as `deny` | Explicit `deny` rules take effect directly without ever entering the `evaluate` hook | Only refine `allow` / `ask` decisions there; configure hard blocks directly in `permissions` / `policies` |
| The same event logs multiple times after hot reloads | The event stream wasn't wired to an `AbortController` | Call `controller.abort()` inside the cleanup function returned from `setup` |
| Calling `ctx.session.*` fails with `_tag: "SessionNotFoundError"` | The session was deleted or never existed; the Promise adapter maps the internal `Session.NotFoundError` to this public error | Check with `isSessionNotFoundError(error)` exported by `@opencode/client`, then skip or recreate the session |
| The user hit Stop, but the request inside the tool keeps running | `context.signal` isn't read, so the host can only hard-interrupt | Read `context.signal` and pass it to `fetch` and similar calls for a cooperative stop |
| Messages appended in `experimental.step` don't show up in the UI | Messages without a `description` are hidden in the timeline by default | Add a `description` if you want them visible in the record |
| Passing `{ providerID }` to the `prompt` or `experimental.step` hook raises a type error | These events carry no `model` field and cannot be filtered by provider | Pass the third argument only to hooks whose events carry `model`; handle the rest inside the callback yourself |

---

## Lesson Summary

You learned:

1. The unified contract for `@opencode/plugin` (Promise API) and `@opencode/plugin/effect` (Effect API), plus the transitional dual-export pattern for supporting legacy v1
2. How to subscribe to the `v2.6.2` public server event stream with `types` filtering via `ctx.event.subscribe`, and release it cleanly with `AbortSignal`
3. How domain-scoped `transform` + `reload()` replace the legacy global `config` hook, the real-world usage of the 6 runtime hook domains with their v1 migration map, including `experimental.step` added in `v2.6`
4. How to register custom tools via `ctx.tool.transform` (understanding the cooperative stop of `context.signal`), and implement five authentication methods and external service integrations with `ctx.integration.transform` + `connection` (OAuth authorization results can carry a `notice`)

---

## Related Resources

- [5.12a Plugin Basics](/en/5-advanced/12a-plugins-basics) — Plugin installation, `plugin.use` security policies, and an introduction to Psychoscript desktop GUI plugins
- [5.12c Hook Tutorial](/en/5-advanced/12c-hooks) — Session Hooks one by one, `instructions.entry`, and `session.http.request` (currently pinned to `v2.5.1`, 15 hooks in total)
- [5.13 Custom Tools](/en/5-advanced/13-custom-tools) — Schema validation, Code Mode exposure, output truncation, and troubleshooting
- [5.10c SDK v2 Development](/en/5-advanced/10c-sdk-v2) — Strongly typed client and server SDK usage
- [Ecosystem](/en/appendix/ecosystem#plugins) — Community plugin examples

---

## Appendix: Source Reference

<details>
<summary><strong>Click to expand source locations</strong></summary>

> Target version: OpenCode `v2.6.2`

| Feature | File Path | Lines |
| --- | --- | --- |
| Promise plugin `Context` definitions for all domains & `Plugin.define` | [`packages/plugin/src/promise/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/promise/plugin.ts#L28-L79) | 28-79 |
| Effect plugin `Context` definitions for all domains & `Plugin.define` | [`packages/plugin/src/effect/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/effect/plugin.ts#L28-L77) | 28-77 |
| Promise → Effect plugin adapter (`fromPromise`) | [`packages/plugin/src/promise/adapter.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/promise/adapter.ts#L221-L822) | 221-822 |
| `context.signal` forwarding and cooperative stop for Promise tools | [`packages/plugin/src/promise/adapter.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/promise/adapter.ts#L791-L822) | 791-822 |
| Mapping `Session.NotFoundError` to the public `SessionNotFoundError` | [`packages/plugin/src/promise/adapter.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/promise/adapter.ts#L307-L338) | 307-338 |
| `isSessionNotFoundError` type guard | [`packages/client/src/promise/generated/types.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/client/src/promise/generated/types.ts#L3733-L3738) | 3733-3738 |
| Strict default-export schema for server plugins (no v1 runtime compatibility layer) | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/core/src/plugin/module.ts#L96-L116) | 96-116 |
| Plugin activation lifecycle, deduplication & hot-reload supervisor | [`packages/core/src/plugin/supervisor.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/core/src/plugin/supervisor.ts#L17-L117) | 17-117 |
| Registration of the 6 runtime hook domains, provider filtering & the `trigger` engine | [`packages/core/src/plugin/hooks.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/core/src/plugin/hooks.ts#L15-L120) | 15-120 |
| `ModelHooks`: only events carrying `model` accept `{ providerID }` | [`packages/plugin/src/promise/registration.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/promise/registration.ts#L5-L19) | 5-19 |
| `EventDomain.subscribe` signature (excludes `server.connected` and `space`) | [`packages/plugin/src/promise/event.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/promise/event.ts#L4-L11) | 4-11 |
| Public server event manifest (`EventManifest.ServerDefinitions`) | [`packages/schema/src/event-manifest.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/schema/src/event-manifest.ts#L45-L94) | 45-94 |
| All 16 `SessionHooks` definitions | [`packages/plugin/src/promise/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/promise/session.ts#L209-L240) | 209-240 |
| `ToolDomain`, `ToolEditor`, and `ToolHooks` definitions | [`packages/plugin/src/promise/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/promise/tool.ts#L11-L89) | 11-89 |
| Cooperative stop semantics of `ToolContext.signal` | [`packages/plugin/src/promise/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/promise/tool.ts#L11-L20) | 11-20 |
| `PermissionHooks` and `ctx.permission.assert` definitions | [`packages/plugin/src/promise/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/promise/permission.ts#L8-L32) | 8-32 |
| `ShellHooks` (`create.before`) definition | [`packages/plugin/src/promise/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/promise/shell.ts#L3-L17) | 3-17 |
| `AISDKHooks` (`sdk` / `language`) definitions | [`packages/plugin/src/promise/aisdk.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/promise/aisdk.ts#L5-L22) | 5-22 |
| `ProviderEditor` interface for provider config & source model edits | [`packages/plugin/src/promise/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/promise/provider.ts#L15-L33) | 15-33 |
| `ModelEditor` interface for candidate model filtering & overrides | [`packages/plugin/src/promise/model.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/promise/model.ts#L7-L28) | 7-28 |
| `IntegrationDomain` and the 5 auth methods (Promise API) | [`packages/plugin/src/promise/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/promise/integration.ts#L10-L116) | 10-116 |
| Optional `notice` and `submit` on OAuth authorization results | [`packages/plugin/src/promise/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/promise/integration.ts#L49-L69) | 49-69 |
| `Integration.Method` protocol schema definition | [`packages/schema/src/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/schema/src/integration.ts#L18-L59) | 18-59 |
| `Form.Fields` six field types & `when` conditional display schema | [`packages/schema/src/form.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/schema/src/form.ts#L35-L123) | 35-123 |
| `PluginHost` isolated key-value storage (`plugin:<hex>:` prefix) | [`packages/core/src/plugin/host.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/core/src/plugin/host.ts#L768-L795) | 768-795 |
| `RpcDomain` cross-surface strongly typed RPC interface | [`packages/plugin/src/promise/rpc.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/promise/rpc.ts#L7-L31) | 7-31 |
| `Server.RpcAsync` for desktop Psychoscript calling server RPC | [`packages/desktop/crates/opencode-plugin-spec/docs/api.md`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L167-L185) | 167-185 |

**Key Types and Interfaces**:
- `Plugin.define({ id, setup })` / `Plugin.define({ id, effect })`: The only valid default-export builders for v2 plugins
- `IntegrationMethod`: Five integration auth methods: `key`, `env`, `oauth`, `command`, `external`
- `EventManifest.ServerDefinitions`: Master registry of public server events, consumed by plugins through `ctx.event.subscribe`
- `PluginHooks.Domains`: Registry of the six runtime hook domains: `aisdk`, `session`, `permission`, `push`, `shell`, `tool`
- `SessionHooks`: The 16 session hooks; `v2.6` adds `experimental.step` (`{ sessionID, first, messages }`)

</details>
