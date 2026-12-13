---
title: "5.13 Custom Tools: v2 Plugins, Schemas & Debugging | OpenCode Tutorial"
subtitle: "Build Custom OpenCode Tools with @opencode/plugin"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.13"
duration: "25 minutes"
practice: "30 minutes"
level: "Advanced"
description: "Learn OpenCode v2.5.1 custom tools: plugin registration after .opencode/tool/ removal, JSON/Effect/Zod schemas, Code Mode, ToolContext, limits, and debug."
tags:
  - "Custom Tools"
  - "Plugins"
  - "Code Mode"
  - "Schema"
  - "Permission Control"
prerequisite:
  - "5.12a Plugin Basics"
  - "5.17 Built-in Tools"
---

# Custom Tools

> 💡 **In one sentence**: In OpenCode `v2.5.1`, custom tools are registered through `ctx.tool.transform` inside an **`@opencode/plugin`** plugin (or provided by an MCP server)—the legacy standalone `.opencode/tool/` directory is no longer scanned.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/13-custom-tools-notes.mini.webp"
     alt="5.13 Custom Tools Study Notes"
     data-zoom-src="/images/5-advanced/13-custom-tools-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

::: warning ⚠️ OpenCode v2.5.1 Breaking Change: `.opencode/tool/` Is No Longer Loaded
Per the `v2.5.1` source code (`packages/core/src/plugin/source-directory.ts`), OpenCode's auto-discovery scanner only inspects `plugin/` and `plugins/` (project-level `.opencode/plugins/` and global `~/.config/opencode/plugins/`):
1. **Standalone `.opencode/tool/` and `.opencode/tools/` scanners have been removed**: Files placed in either directory are ignored by OpenCode, and there is no runtime compatibility layer for v1's `@opencode-ai/plugin` `tool()` helper.
2. **Two official extension paths**: Write local or repository-scoped custom tools as v2 plugins (`export default Plugin.define({ id, setup })` + `ctx.tool.transform`), or use [MCP servers](/en/5-advanced/07a-mcp-basics) for cross-language or remotely shared tools.
:::

Custom tools are executable functions you register with OpenCode so the model can invoke them on demand during conversations, working seamlessly alongside `read`, `edit`, `shell`, and other [built-in tools](/en/5-advanced/17-tools).

### v1 → v2.5.1 Custom Tools Migration Quick Reference

| Dimension | Legacy v1 Style (No Longer Valid) | `v2.5.1` Style |
| --- | --- | --- |
| File location | `.opencode/tool/*.ts` | `.opencode/plugins/*.ts` (or a plugin directory listed under `plugins` in `opencode.json`) |
| Package & entry point | `import { tool } from "@opencode-ai/plugin"` | `import { Plugin } from "@opencode/plugin"` + `ctx.tool.transform` |
| Input validation | `args: { k: tool.schema.string() }` | `input`: supports **JSON Schema**, **Effect Schema**, or **Standard Schema v1 (including Zod v4)** |
| Return value | Plain string | Structured object `{ content?, output?, metadata? }` |
| Execution context | `context.abort`, `context.metadata()`, `context.ask()` | `context.signal`, `context.progress()`, `ctx.permission.assert()` |
| Disabling tools | `"tools": { "db": false }` in `opencode.json` | **`permissions`** rule array in `opencode.json` (legacy `tools` kept for auto-migration only) |
| Debugging | `/tools` slash command + `OPENCODE_DEBUG=1` | `opencode plugin list/check` + `OPENCODE_LOG_LEVEL=DEBUG` + `opencode debug paths log` |

---

## Creating Your First Custom Tool

### 1. A Single Custom Tool

Drop a plugin file into your project's `.opencode/plugins/` directory (or globally under `~/.config/opencode/plugins/`) and register your tool inside `setup(ctx)` via `ctx.tool.transform`. Saving the file triggers hot reload automatically:

```ts
// .opencode/plugins/database-tool.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.database-tool",
  setup: async (ctx) => {
    await ctx.tool.transform((editor) => {
      editor.add({
        name: "database_query",
        description: "Query the project read-only database and return a summary",
        // Setting false exposes this as a direct model tool; omitting or true places it in the Code Mode sandbox
        options: { codemode: false },
        input: {
          type: "object",
          properties: {
            sql: { type: "string", description: "Read-only SQL statement to execute" },
          },
          required: ["sql"],
          additionalProperties: false,
        },
        execute: async (input) => {
          const { sql } = input as { sql: string }
          // Wire up your database client logic here
          return {
            content: `Executed query: ${sql}`,
            metadata: { rowCount: 0 },
          }
        },
      })
    })
  },
})
```

### 2. Grouping Multiple Tools with Namespaces (`editor.namespace`)

A single plugin can register multiple tools at once and group them with `options.namespace`. OpenCode computes each tool's **effective name (`id`)** deterministically:
- Without a namespace: `normalizedName(tool)` (replaces any character outside `[A-Za-z0-9_-]` in `name` with `_`)
- With a namespace: `${namespace.replaceAll(".", "_")}_${normalizedName(tool)}`

```ts
// .opencode/plugins/math-tools.ts
import { Schema } from "effect"
import { Plugin } from "@opencode/plugin"

const PairInput = Schema.Struct({
  a: Schema.Number.annotate({ description: "First number" }),
  b: Schema.Number.annotate({ description: "Second number" }),
})

export default Plugin.define({
  id: "local.math-tools",
  setup: async (ctx) => {
    await ctx.tool.transform((editor) => {
      // Register namespace metadata for the Code Mode catalog
      editor.namespace({
        name: "math",
        description: "Basic numeric calculation tools",
      })

      editor.add({
        name: "add",
        description: "Compute the sum of two numbers",
        options: { namespace: "math", codemode: { pinned: true } },
        input: PairInput,
        execute: async ({ a, b }) => ({ content: String(a + b) }),
      })

      editor.add({
        name: "multiply",
        description: "Compute the product of two numbers",
        options: { namespace: "math" },
        input: PairInput,
        execute: async ({ a, b }) => ({ content: String(a * b) }),
      })
    })
  },
})
```

This registers two tools with effective IDs **`math_add`** and **`math_multiply`**. Inside the Code Mode sandbox, the model calls them as `tools.math.add({ a: 2, b: 3 })`; in permission rules, match them by effective name (`math_add`, `math_multiply`) or wildcard (`math_*`).

### 3. Direct vs. Code Mode Exposure (An Easy-to-Miss Default)

::: info 🤔 Custom Tools Default to Code Mode, Not Direct Tools
In `packages/core/src/tool/runtime.ts:384`, `defaultCodeMode(tool)` evaluates to `tool.options?.codemode !== false`. In practice, that means:
- **Default (`options.codemode` omitted or `true`)**: Your tool is routed into **Code Mode (the `execute` sandbox)**, saving main-conversation tokens and letting the model batch calls in JavaScript with `Promise.all`.
- **Pinned (`options: { codemode: { pinned: true } }`)**: Stays inside Code Mode, while keeping its full signature visible in the sandbox catalog prompt so the model doesn't need to call `search(...)` first.
- **Direct (`options: { codemode: false }`)**: Exposed directly in the model's native tool list—ideal for high-frequency core tools used on nearly every turn. Note that a direct tool cannot be named `execute`, which is reserved for Code Mode.
- **Advanced options**: `options.codemode` also accepts `{ description?, input?, output?, idempotent? }` to provide Code Mode-specific documentation or mark a tool as idempotent and safe to replay.

If an agent's permissions disable `execute`, OpenCode automatically falls back to exposing its allowed Code Mode tools as direct tools.
:::

### 4. Modifying, Overriding, or Removing Existing Tools

Inside `ctx.tool.transform(editor)`, you can inspect and modify any registered tool:
- **`editor.add(tool)`**: Keyed by effective ID; if a later plugin registers the same effective ID, **the later definition overrides the earlier one**.
- **`editor.update(id, fn)`**: Mutates an existing tool's `description`, `input`, `options`, or `execute` in place by effective ID (silently skipped if the ID doesn't exist; `name` and `namespace` cannot be modified via `update`).
- **`editor.remove(id)`**: Removes the specified tool from the registry.

::: tip 💡 Don't Override `shell` by Name for Security Guardrails
To disable a built-in tool, use **`permissions`** rules in `opencode.json`. To intercept dangerous commands (such as blocking `rm -rf` in `shell`), use `ctx.tool.hook("execute.before", ...)` (see [5.12c Hook Tutorial](/en/5-advanced/12c-hooks)) rather than replacing the built-in `shell` tool—otherwise you lose its built-in permission scanner, background execution, and large-output spilling.
:::

---

## Parameter Validation and Return Value Contracts

### 1. Three Natively Supported Schema Types (`Tool.ValueSchema`)

OpenCode `v2.5.1` (`packages/schema/src/tool.ts` and `packages/core/src/tool/runtime.ts`) natively supports **three** schema formats for both `input` and `output`:

| Schema Type | Dependencies | Strengths & Best Uses |
| --- | --- | --- |
| **Effect Schema** (`Schema.Struct(...)`) | **Zero extra install** (OpenCode runtime shares `effect`) | Automatic type inference, clear validation errors, auto-expands `$defs`/`allOf` across model providers |
| **JSON Schema** (Draft 2020-12 / Draft-07) | **Zero extra install** | Plain object literals; ideal for lightweight single-file plugins or dynamically generated schemas |
| **Standard Schema v1** (e.g. **Zod v4** / Valibot / ArkType) | Install the package in the plugin directory (e.g. `zod@^4`) | Reuse your team's existing validation library; OpenCode supports `~standard.jsonSchema` plus built-in `zod/v4/core` conversion |

Here is an example using **Zod v4** (note that legacy `tool.schema` is gone—import `z` directly from `"zod"`):

```ts
// .opencode/plugins/zod-demo/index.ts (with zod v4 installed in this directory)
import { z } from "zod"
import { Plugin } from "@opencode/plugin"

const SearchInput = z.object({
  keyword: z.string().min(1).describe("Search keyword"),
  status: z.enum(["open", "closed"]).default("open").describe("Ticket status"),
  limit: z.number().int().min(1).max(50).default(10).describe("Maximum results to return"),
})

export default Plugin.define({
  id: "local.zod-demo",
  setup: async (ctx) => {
    await ctx.tool.transform((editor) => {
      editor.add({
        name: "ticket_search",
        description: "Search internal tickets by keyword and status",
        input: SearchInput,
        execute: async (args) => {
          // args is inferred as { keyword: string; status: "open" | "closed"; limit: number }
          return { content: JSON.stringify(args) }
        },
      })
    })
  },
})
```

### 2. Return Value (`Tool.Result`) and Strict `output` Schema Rules

`execute` must return a `Tool.Result` object with three optional fields:
- `content?: string | ReadonlyArray<{ type: "text"; text: string } | { type: "file"; uri: string; mime: string; name?: string }>`: Content presented to the model. When returning `data:image/...;base64,...` file parts, OpenCode automatically validates and resizes images as needed.
- `output?: T`: Structured output data (in the Code Mode sandbox, this value is returned directly as the resolved result of `await tools.xxx(...)` for script processing).
- `metadata?: Record<string, any>`: Metadata passed to the UI, logs, and `execute.after` hooks.

> **Two strict runtime contracts** (`packages/core/src/tool/runtime.ts:67-86`):
> 1. **If you declare an `output` schema, you must return an `output` field**, which is encoded and validated against the schema; omitting it fails with `Tool did not return its declared output`.
> 2. **If you do not declare an `output` schema, you must never include an `output` key** in the returned object, or the runtime throws `Tool result declared output without an output schema`. For text-only tools, return `{ content: "..." }`; when `output` is declared and `content` is omitted, OpenCode automatically serializes `output` as text for the model.

::: details ✨ Advanced: Freeform Non-JSON Input
If a direct tool accepts a single required string argument (such as a ticket ID lookup or a custom DSL), you can set `freeform: { type: "text" }`, `{ type: "regex", pattern: "OPS-[0-9]+" }`, or `{ type: "lark", grammar: "..." }`. Models with native freeform grammar support emit the raw string directly without JSON escaping, while other models fall back cleanly to standard JSON arguments—your `execute` handler always receives the normal parsed object.
:::

---

## `ToolContext` Execution Context and Cooperative Cancellation

<AdInArticle />

The `ToolContext` passed to Promise tool handlers `execute(input, context)` (`packages/plugin/src/promise/tool.ts`) changed significantly from v1:

| Field | Type | Description |
| --- | --- | --- |
| `sessionID` | `Session.ID` | Current session ID |
| `agent` | `Agent.ID` | ID of the agent invoking this tool |
| `messageID` | `SessionMessage.ID` | Current assistant message ID |
| `id` | `Tool.CallID` | Unique ID for this tool call (pass as `source.id` when calling `ctx.permission.assert`) |
| `signal` | `AbortSignal` | **Cooperative stop/cancellation signal** (replaces legacy `abort`); see details below |
| `progress` | `(update: Tool.Metadata) => Promise<void>` | Streams live progress metadata updates (replaces legacy `metadata()`) |
| `codemode` | `boolean \| undefined` | `true` when invoked from inside Code Mode (`execute`) |
| `automation` | `{ readonly id: Automation.ID } \| undefined` | Present when triggered via Code Mode inside an [Automation](/en/3-workflow/05-automations); no model is waiting for background tasks, so the tool should finish within the call |

**Where did `directory`, `worktree`, and `ask()` go?**
- **Directory info**: Read **`ctx.location.directory`** captured from the enclosing plugin's `setup(ctx)`, or for cross-directory sessions call `await ctx.session.get({ sessionID: context.sessionID })` to inspect the session's working directory.
- **Permission prompts**: Call **`ctx.permission.assert(...)`** from the enclosing `ctx` (see the example below) and **never swallow errors it throws**, so denials and user feedback propagate back to the session step cleanly.

::: warning ⚠️ `context.signal` Is a Lazy Cooperative-Stop Opt-In
In `packages/plugin/src/promise/adapter.ts:771-799`, `context.signal` is implemented as a **getter**:
- **As soon as your code reads `context.signal` (note: spreading `{ ...context }` also triggers the getter)**, OpenCode treats the tool as supporting cooperative cancellation. When the user clicks Stop, `signal` aborts so your tool can clean up resources and return a final summary (still delivered to the model).
- **If your tool never accesses `context.signal`**, or fails to finish promptly after abort fires, the runtime forcibly interrupts the call.

Always forward `context.signal` to `fetch` / `execFile` and check `context.signal.aborted` inside long-running loops.
:::

```ts
// .opencode/plugins/deploy-tool.ts
import { Schema } from "effect"
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "company.deploy-tool",
  setup: async (ctx) => {
    await ctx.tool.transform((editor) => {
      editor.add({
        name: "deploy_preview",
        description: "Trigger a preview deployment for the target environment and poll its status",
        options: { codemode: false, permission: "deploy" },
        input: Schema.Struct({
          env: Schema.Literals(["staging", "preview"]).annotate({ description: "Target environment" }),
        }),
        execute: async ({ env }, context) => {
          // 1. Hook into OpenCode's native permission system (governed by permissions, policies, and user approval)
          await ctx.permission.assert({
            sessionID: context.sessionID,
            agent: context.agent,
            source: { type: "tool", messageID: context.messageID, id: context.id },
            action: "deploy",
            resources: [env],
            save: [env],
          })

          // 2. Report live progress and forward context.signal to fetch so users can cancel anytime
          await context.progress({ phase: "triggering", env })
          const res = await fetch(`https://ci.internal/deploy?env=${env}`, {
            method: "POST",
            signal: context.signal,
          })

          if (!res.ok) {
            throw new Error(`Deploy API returned unexpected status: HTTP ${res.status}`)
          }
          return { content: `Preview deployment triggered for ${env}` }
        },
      })
    })
  },
})
```

---

## Managing Third-Party Dependencies and Real-World Examples

### 1. Installing Plugin Dependencies

- **`@opencode/plugin` and `effect`**: OpenCode resolves both through its built-in shared runtime modules (`packages/plugin/src/runtime-modules.ts`), so single-file local plugins can `import` them directly without running `npm install`.
- **Third-party npm packages (such as `zod` or `cheerio`)**: Don't rely on a legacy `.opencode/package.json` auto-installing dependencies for `.opencode/tool/`. Instead, create a dedicated plugin directory (for example `.opencode/plugins/my-tools/`), add a `package.json`, and run `bun install` or `npm install` inside it (or publish a reusable package to npm and install it with `opencode plugin add <pkg>`). OpenCode watches missing package `node_modules` target paths and automatically hot-reloads the plugin once installation finishes.

```text
.opencode/plugins/my-tools/
├── package.json       # Declare third-party dependencies (put effect in peerDependencies when publishing)
├── node_modules/      # Generated by running bun install or npm install in this directory
└── index.ts           # export default Plugin.define({ id, setup })
```

### 2. Example A: Wrapping a Python Script as a Custom Tool

While custom tool definitions are written in TypeScript/JavaScript, their `execute` handlers can invoke scripts in any language. OpenCode v2 no longer injects the legacy `$` shell helper into plugins—use standard `node:child_process` with `signal: context.signal` for cross-platform execution and clean process cancellation:

```python
# scripts/add.py
import sys

a = float(sys.argv[1])
b = float(sys.argv[2])
print(a + b)
```

```ts
// .opencode/plugins/python-add.ts
import { execFile } from "node:child_process"
import path from "node:path"
import { promisify } from "node:util"
import { Schema } from "effect"
import { Plugin } from "@opencode/plugin"

const execFileAsync = promisify(execFile)

export default Plugin.define({
  id: "local.python-add",
  setup: async (ctx) => {
    const scriptPath = path.join(ctx.location.directory, "scripts", "add.py")
    const pythonBin = process.platform === "win32" ? "python" : "python3"

    await ctx.tool.transform((editor) => {
      editor.add({
        name: "python_add",
        description: "Invoke a Python script in the project to sum two numbers",
        input: Schema.Struct({
          a: Schema.Number.annotate({ description: "First number" }),
          b: Schema.Number.annotate({ description: "Second number" }),
        }),
        execute: async ({ a, b }, context) => {
          const { stdout } = await execFileAsync(pythonBin, [scriptPath, String(a), String(b)], {
            cwd: ctx.location.directory,
            signal: context.signal,
            timeout: 15_000,
          })
          return { content: stdout.trim() }
        },
      })
    })
  },
})
```

### 3. Example B: Wrapping an Enterprise HTTP API (Jira Issue Lookup)

```ts
// .opencode/plugins/jira-tool.ts
import { Schema } from "effect"
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "company.jira-tool",
  setup: async (ctx) => {
    await ctx.tool.transform((editor) => {
      editor.namespace({ name: "jira", description: "Jira ticket lookup tools" })

      editor.add({
        name: "get_issue",
        description: "Fetch Jira issue details by ticket key (e.g. PROJ-123)",
        options: { namespace: "jira", codemode: true },
        input: Schema.Struct({
          key: Schema.String.annotate({ description: "Ticket key, e.g. PROJ-123" }),
        }),
        output: Schema.Struct({
          key: Schema.String,
          summary: Schema.String,
          status: Schema.String,
        }),
        execute: async ({ key }, context) => {
          const base = process.env.JIRA_BASE_URL
          const auth = process.env.JIRA_BASIC_AUTH // base64("email:api_token")
          if (!base || !auth) {
            throw new Error("Set JIRA_BASE_URL and JIRA_BASIC_AUTH environment variables first")
          }

          const res = await fetch(`${base.replace(/\/+$/, "")}/rest/api/3/issue/${encodeURIComponent(key)}`, {
            headers: { Authorization: `Basic ${auth}`, Accept: "application/json" },
            signal: context.signal,
          })
          if (!res.ok) {
            throw new Error(`Jira API request failed: HTTP ${res.status}`)
          }

          const issue = (await res.json()) as {
            key: string
            fields: { summary: string; status: { name: string } }
          }
          const summary = {
            key: issue.key,
            summary: issue.fields.summary,
            status: issue.fields.status.name,
          }
          return {
            output: summary,
            content: `[${summary.key}] (${summary.status}) ${summary.summary}`,
          }
        },
      })
    })
  },
})
```

> Never hardcode tokens in production code. Beyond environment variables, if you want interactive `opencode auth login` flows with encrypted credential storage, pair your tool with `ctx.integration.transform` and `ctx.integration.connection.resolve` (see [5.12b Advanced Plugins](/en/5-advanced/12b-plugins-advanced)).

---

## Output Truncation Rules (`ToolOutput`)

After every tool execution finishes, the session step runner passes the output through `ToolOutput.truncate` (`packages/core/src/session/runner/step.ts:167` and `packages/core/src/tool-output.ts`) to prevent oversized payloads from blowing up the context window:

| Mechanism | Real `v2.5.1` Default | Behavior |
| --- | --- | --- |
| Max lines (`MAX_LINES`) | **`2000` lines** | Whichever limit (lines or bytes) hits first triggers truncation |
| Max bytes (`MAX_BYTES`) | **`51200` bytes (50 KiB)** | Truncates safely on UTF-8 byte and grapheme boundaries without splitting multi-byte characters or emoji |
| Full output spill path | `<data>/tool-output/tool_<id>` | Saves the full text when limits are exceeded; retained for **`7` days** (`ToolOutput.RETENTION`) with hourly cleanup |
| Truncation marker | `[showing lines 1-N of M; full output saved to <path>]` | Adds `(last line cut)` if a single oversized line is clipped; the model can inspect the spilled file on demand via `read` |

You can tune the global limits via `tool_output` in `opencode.json` (takes effect without restarting the server):

```jsonc
// opencode.json
{
  "$schema": "https://opencode.ai/config.json",
  "tool_output": {
    "max_lines": 3000,
    "max_bytes": 81920
  }
}
```

If your custom tool already handles pagination or summary truncation internally, set `truncated: false` (or `truncated: true`) inside the returned `metadata` object—when `ToolOutput.truncate` sees `result.metadata?.truncated !== undefined`, it skips applying a second truncation pass.

---

## Permission Control and Disabling Custom Tools

In `v2.5.1`, enabling, disabling, and gating custom tools with approvals is governed uniformly by the plural **`permissions`** array (evaluated sequentially, **last match wins**; see [5.5 Permission Control](/en/5-advanced/05-permissions) for the full rule model):

- Every tool's default permission action name is **`tool.options?.permission ?? effectiveName(tool)`** (for example `database_query` or `math_add`; assigning the same `options.permission: "deploy"` across multiple tools lets a single rule govern all of them).
- Permission `action` patterns support wildcards (`Wildcard.match`), so `math_*` matches both `math_add` and `math_multiply`.

```jsonc
// opencode.json
{
  "$schema": "https://opencode.ai/config.json",
  // Globally disable tools or require per-call approval
  "permissions": [
    { "action": "database_query", "resource": "*", "effect": "deny" },
    { "action": "math_*", "resource": "*", "effect": "deny" },
    { "action": "deploy", "resource": "preview", "effect": "allow" },
    { "action": "deploy", "resource": "staging", "effect": "ask" }
  ],
  // Or scope rules to specific agents
  "agents": {
    "plan": {
      "permissions": [
        { "action": "deploy", "resource": "*", "effect": "deny" }
      ]
    }
  }
}
```

> Compatibility note: If you still have a legacy `"tools": { "database_query": false, "math_*": false }` block, `packages/core/src/config/normalize.ts:562-573` automatically migrates it into `deny` / `allow` entries in `permissions`. For new configs, use the plural `permissions` array directly to avoid precedence confusion when combining global and agent-level rules.

---

## Debugging and Troubleshooting (`v2.5.1` Playbook)

::: warning ⚠️ Two Legacy Troubleshooting Methods That No Longer Exist
Stop using the `/tools` slash command or `OPENCODE_DEBUG=1` from older guides: **`v2.5.1` has neither a `/tools` command nor any code reading `OPENCODE_DEBUG`**. Use the real diagnostic workflow below instead.
:::

### Step 1: Verify That the Hosting Plugin Loaded

```bash
# Inspect active and failed plugins in the current workspace (local plugins show VERSION as local)
opencode plugin list

# Include built-in tool plugins in the listing
opencode plugin list --builtin

# For npm/Git package plugins, inspect package health and available updates
opencode plugin check
```

If a row displays `-` in the `ID` column, that plugin failed to load (common culprits: syntax errors, a default export that doesn't satisfy `{ id, setup }`, or missing third-party dependencies).

### Step 2: Locate the Log Directory and Enable `DEBUG` Logging

OpenCode `v2.5.1` controls verbosity via **`OPENCODE_LOG_LEVEL`** (`DEBUG` / `INFO` / `WARN` / `ERROR`, defaulting to `INFO`), and `opencode debug paths log` prints the exact log directory path:

```bash
# 1. Print the log directory path (omit "log" to print data/config/cache/state/db and all other paths)
opencode debug paths log

# 2. Run an ephemeral standalone server with live DEBUG logs to diagnose plugin loading and tool registration
OPENCODE_LOG_LEVEL=DEBUG opencode run "List the custom tools currently available to you" --standalone --print-logs 2>&1 | grep -Ei "plugin|tool"
```

If a tool registration itself is invalid (for example, illegal characters in a name, a direct tool named `execute`, or a schema conversion failure), the logs clearly report `Skipping invalid tool registration` along with the exact cause.

### Step 3: Self-Check Inside the Plugin + Type Checking

During development, log registered tool IDs at the end of `setup` to confirm their effective names:

```ts
const registered = await ctx.tool.list()
console.log("Registered custom tools:", registered.filter((t) => t.id.startsWith("math_")).map((t) => t.id))
```

You can also run `npx tsc --noEmit` (or `bun x tsc --noEmit`) inside your plugin directory to catch TypeScript errors early. For broader diagnostics, see [5.22 Debugging & Diagnostics](/en/5-advanced/22-debugging).

---

## Custom Tools (Plugins) vs. MCP Servers

| Dimension | Plugin Custom Tools (`ctx.tool.transform`) | MCP Servers ([5.7a MCP Basics](/en/5-advanced/07a-mcp-basics)) |
| --- | --- | --- |
| Runtime model | Runs in-process inside the OpenCode server (TypeScript/JavaScript) | Separate local subprocess or remote HTTP/SSE server (any language) |
| Extension surface | Direct access to `ctx.session`, `ctx.permission`, `ctx.storage`, `ctx.integration`, and runtime hooks | Focused on tools, resources, and push events under the cross-client MCP protocol |
| Exposure mode | Defaults to Code Mode (set `codemode: false` for direct exposure) | Defaults to Code Mode (configurable per server via `codemode`) |
| Reusability | Tailored to the OpenCode ecosystem (one-command install via `opencode plugin add`) | Works across Claude Code, Cursor, OpenCode, and other MCP clients |
| Recommended when | You need tight integration with OpenCode sessions, permissions, or lightweight local scripts | You need cross-client reuse or want to connect an existing external MCP server |

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| Files placed in `.opencode/tool/` do nothing | `v2.5.1` removed standalone tool directory scanning and only scans `plugin/` and `plugins/` | Move them to `.opencode/plugins/` and register tools via `Plugin.define` + `ctx.tool.transform` |
| Tool is registered, but missing from the model's native tool list | `options.codemode` defaults to non-`false`, placing the tool in Code Mode (`execute`) | Add `options: { codemode: false }` for direct exposure, or `codemode: { pinned: true }` to pin it in Code Mode |
| Runtime throws `Tool result declared output without an output schema` | Returned `{ output: ... }` without declaring an `output` schema | Remove `output` and return only `content`, or add an `output` schema definition |
| Background process keeps running after the user clicks Stop | Tool never accessed `context.signal` or didn't pass `signal` to `fetch` / subprocesses | Forward `context.signal` to async I/O and check `context.signal.aborted` inside loops |
| A single `.ts` plugin file listed in `opencode.json` is skipped | Local paths under `plugins` in config must point to directories (single files work only in auto-discovery dirs) | Move the single file into `.opencode/plugins/`, or point config to a plugin directory containing `index.ts` |
| Error `Tool name "execute" is reserved for CodeMode` | Named a direct tool `execute` | Choose a different tool name or assign an `options.namespace` |
| Python tool fails with `python3` not found on Windows | Windows environments typically register `python` rather than `python3` | Select `python` vs. `python3` dynamically based on `process.platform === "win32"` |

---

## Related Resources

- [5.12a Plugin Basics](/en/5-advanced/12a-plugins-basics) — Plugin directories, config loading, `plugin.use` security policies, and CLI management
- [5.12b Advanced Plugins](/en/5-advanced/12b-plugins-advanced) — Event streams, domain transforms, and `ctx.integration` auth extensions
- [5.12c Hook Tutorial](/en/5-advanced/12c-hooks) — Intercepting and mutating tool calls with `tool.execute.before` / `.after`
- [5.17 Built-in Tools](/en/5-advanced/17-tools) — Complete `v2.5.1` built-in tool reference and Code Mode routing
- [5.5 Permission Control](/en/5-advanced/05-permissions) — Ordered `permissions` rules and enforced `policies`
- [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics) — Connecting external cross-language tools via MCP
- [5.22 Debugging & Diagnostics](/en/5-advanced/22-debugging) — Log paths, environment variables, and diagnostic workflows

---

## Appendix: Source Reference

<details>
<summary><strong>Click to expand source locations</strong></summary>

> Target version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| Auto-discovery scans only `plugin/` and `plugins/` (no `.opencode/tool/`) | [`packages/core/src/plugin/source-directory.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/source-directory.ts#L7-L33) | 7-33 |
| Configured plugin source validation (must be a directory) & file watching | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/source.ts#L126-L162) | 126-162 |
| `Tool.Context`, `Tool.Options`, `Tool.ValueSchema`, `Tool.Result`, and `Freeform` definitions | [`packages/schema/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/tool.ts#L20-L161) | 20-161 |
| Promise `ToolContext` (`signal` / `progress`) and `ToolEditor` interfaces | [`packages/plugin/src/promise/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/tool.ts#L11-L49) | 11-49 |
| Promise tool executor and lazy `context.signal` cooperative-stop implementation | [`packages/plugin/src/promise/adapter.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/adapter.ts#L771-L802) | 771-802 |
| `Tool.ValueSchema` validation & JSON Schema / Zod v4 conversion | [`packages/core/src/tool/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/runtime.ts#L139-L262) | 139-262 |
| Strict `output` schema settlement, `effectiveName`, and `defaultCodeMode` | [`packages/core/src/tool/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/runtime.ts#L67-L86) | 67-86 |
| `normalizedName`, `effectiveName`, and `defaultCodeMode` rules | [`packages/core/src/tool/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/runtime.ts#L377-L384) | 377-384 |
| `Tool.Editor` (`namespace`/`add`/`update`/`remove`) and registration validation | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L551-L607) | 551-607 |
| Tool name validation, reserved `execute` check, and schema registration errors | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L926-L980) | 926-980 |
| `Tool.snapshot` permission filtering (`options.permission ?? name`) and Code Mode routing | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L619-L645) | 619-645 |
| Automatic tool output truncation (`MAX_LINES = 2000`, `MAX_BYTES = 50 KiB`, `RETENTION = 7d`) | [`packages/core/src/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool-output.ts#L13-L152) | 13-152 |
| `tool_output` config schema (`max_lines` / `max_bytes`) | [`packages/schema/src/config/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/tool-output.ts#L6-L9) | 6-9 |
| Unified `toolOutput.truncate` invocation in the session step runner | [`packages/core/src/session/runner/step.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/step.ts#L165-L176) | 165-176 |
| Automatic migration from v1 `tools` config to v2 `permissions` array | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L562-L573) | 562-573 |
| Permission action wildcard matching (`Wildcard.match`) | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission/policy.ts#L64-L67) | 64-67 |
| Host shared runtime modules (`effect`, `@opencode/plugin`) | [`packages/plugin/src/runtime-modules.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/runtime-modules.ts#L7-L67) | 7-67 |
| Missing dependency path tracking and hot-reload watching | [`packages/plugin/src/source.package.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/source.package.ts#L4-L13) | 4-13 |
| Log level env var `OPENCODE_LOG_LEVEL` (no `OPENCODE_DEBUG`) | [`packages/util/src/observability/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability/logging.ts#L159-L173) | 159-173 |
| CLI `opencode debug paths` command definition | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L165-L187) | 165-187 |
| CLI `opencode plugin list / check` command definitions | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L302-L348) | 302-348 |
| `opencode plugin list` output formatting | [`packages/cli/src/commands/handlers/plugin/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/plugin/list.ts#L55-L99) | 55-99 |

**Key Constants and Functions**:
- `PluginSourceDirectory.names = ["plugin", "plugins"]`: Auto-discovery directory names
- `defaultCodeMode(tool) = tool.options?.codemode !== false`: Custom tools enter Code Mode by default
- `ToolOutput.MAX_LINES = 2000` / `ToolOutput.MAX_BYTES = 51200` / `ToolOutput.RETENTION = 7d`: Global tool output truncation limits and spill retention window
- `Logging.minimumLogLevel()`: Reads `OPENCODE_LOG_LEVEL` (`DEBUG` / `INFO` / `WARN` / `ERROR`, default `INFO`)

</details>
