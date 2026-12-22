---
title: "5.12a Plugin Basics"
subtitle: "OpenCode v2 Plugin Contract, Security Policies, and Desktop Extensions"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.12a"
duration: "30 minutes"
practice: "30 minutes"
level: "Advanced"
description: "Learn OpenCode v2.6.6 plugin setup, v1 migration, plugin.use policies, and zero-build JS/TS/JSX GUI plugins for Desktop and Web."
tags:
  - "Plugins"
  - "Hooks"
  - "Extensions"
  - "Security Policies"
  - "GUI Plugins"
prerequisite:
  - "5.1 Configuration Complete Guide"
---

# Plugin Basics

> 💡 **In one sentence**: OpenCode v2 unifies plugins around a declarative module contract with an explicit `id`, extending the server, TUI, and desktop app by domain via `setup` or `effect` while guarding installation boundaries with `plugin.use` policies.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/plugins-basics-notes.mini.webp"
     alt="5.12a Plugin Basics Study Notes"
     data-zoom-src="/images/5-advanced/plugins-basics-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

::: warning ⚠️ OpenCode v2 Breaking Changes
This lesson covers OpenCode `v2.6.4`, the discovery changes in `v2.6.5`, and Web and remote loading in `v2.6.6`. If you are upgrading from `v1.x`, pay attention to two core changes:
1. **Legacy v1 plugins no longer run as-is**: The v1 `@opencode-ai/plugin` named-function export (returning a `{ event, "tool.execute.before" }` hooks object) fails validation in the v2 loader and must be migrated to v2's `export default Plugin.define({ id, setup })` (or `{ id, effect }`) contract.
2. **Updated config field and CLI commands**: The native v2 configuration field is `plugins` (supporting `options` objects and `-<target>` disables, while the legacy `plugin` field is still auto-normalized for compatibility). CLI management commands are `opencode plugin add / list / check / update / remove`.

If you are upgrading from `v2.5.x`, watch out for a third change as well:
3. **`v2.6`: Desktop GUI plugins switched wholesale to Psychoscript**: The old `@opencode/plugin/gui*` (the Electron + SolidJS runtime) has been deleted from the source tree, and the new contract is a "`plugin.toml` manifest + zero-build source". How you write, debug, and publish GUI plugins has all changed—see the "Desktop Extensions: Psychoscript GUI Plugins" section below. Server and TUI plugins are unaffected.

If you are upgrading from `v2.6.3`, watch out for a fourth change as well:
4. **`v2.6.4`: The GUI plugin SDK expanded substantially (contract bumped to 1.22)**: The entry point is no longer limited to CommonJS `.js`—`.jsx` / `.ts` / `.tsx` are equally zero-build; there is 1 new contribution point (`AddMentionProvider`), 4 new slots, 2 new host menus, 9 new `ui.*` nodes (`canvas` / `chart` / `shader`, etc.), plus the `Shaders` service, a cross-plugin registry, and a restricted `Commands.Run`. As of `v2.6.6`, OpenCode Web and Desktop connected to a remote server also support experimental GUI plugins.
:::

## What You'll Learn

- Install and manage plugins via `opencode.json`'s `plugins` field, CLI commands, and local plugin directories
- Write your first plugin following the OpenCode v2 contract (`{ id, setup }` or `{ id, effect }`), and know how to migrate legacy v1 plugins
- Understand the tightened `v2.5.0` `plugin.use` security policy and build bypass-proof team or enterprise plugin allowlists
- Read and understand the `v2.6` Psychoscript GUI plugin model: `plugin.toml`, `defineWindow`, 20 contribution points, 19 named slots, and 6 host menus
- Build UIs with `v2.6.4`'s zero-build TypeScript / JSX entry points, plus `ui.canvas` / `ui.chart` / `ui.shader` and 6 new controls
- Use the cross-plugin registry (`Contracts`), the 64 MiB isolated storage, and the capability-tiered `Commands.Run`, and know what each of the 14 capabilities governs
- Hot-reload GUI plugins live with `--plugin-hot` and debug them through the inline JS REPL in the Plugin Inspector
- Diagnose plugin loading failures using `opencode plugin list` and `--standalone --print-logs`

---

## What Are Plugins?

In OpenCode v2, plugins aren't just for community developers—**OpenCode's own tools, commands, model catalog, and policy system are also organized as built-in plugins**. A complete plugin package can provide four kinds of entry points as needed:

- **Server plugin** (`./server` or the root entry `.`): Registers custom tools, commands, model/provider transforms, and runtime hooks
- **TUI plugin** (`./tui`, built with `@opencode/plugin/tui`): Extends terminal UI interactions
- **RPC contract** (`./rpc`, built with `@opencode/plugin/rpc`): Establishes strongly typed communication between the server and the UI
- **GUI plugins** (`./gui-experimental`, Psychoscript) use a `plugin.toml` manifest and zero-build `.js` / `.jsx` / `.ts` / `.tsx` source files to extend panels, dialogs, commands, and slots in Desktop and Web clients

For community plugin examples, see [Ecosystem](/en/appendix/ecosystem#plugins).

---

## Using and Managing Plugins

OpenCode loads plugins from three sources: auto-discovered plugin directories, npm/Git packages listed in config, and local development directories.

### 1. Auto-Discovery from Local Plugin Directories

Drop `.ts` / `.js` single files or plugin subdirectories into the conventional directories and OpenCode discovers and loads them automatically on startup:

| Directory | Scope | Notes |
| --- | --- | --- |
| `.opencode/plugin/` or `.opencode/plugins/` | Project-level | Supports single files (`.ts` / `.js`), plugin directories, and symlinks pointing to either |
| `~/.config/opencode/plugin/` or `~/.config/opencode/plugins/` | Global | Same rules—both singular and plural directory names are scanned |

### 2. Loading from npm or Git Packages

<AdInArticle />

Declare package specs under **`plugins`** in `opencode.json`. Entries can be plain strings, objects carrying `options`, or `-`-prefixed entries that disable inherited or auto-discovered plugins:

```jsonc
// opencode.json
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": [
    "opencode-wakatime",
    "@my-org/custom-plugin@1.2.0",
    {
      "package": "@my-org/review-helper",
      "options": {
        "strict": true
      }
    },
    "-unwanted-plugin-id" // Prefix with "-" to disable an inherited or auto-discovered plugin
  ]
}
```

> Compatibility note: If you still have the v1 syntax `"plugin": ["pkg", ["pkg-b", { "foo": 1 }]]`, OpenCode's config normalization layer (`packages/core/src/config/normalize.ts`) automatically merges and converts `plugin` into the standard `plugins` array. For new configurations, use `plugins` directly.

For an even smoother workflow, manage global plugins directly with the CLI:

```bash
# Install an npm or Git plugin and save it to global config
opencode plugin add @my-org/custom-plugin

# Inspect loaded plugins (add --builtin to include built-in server plugins)
opencode plugin list
opencode plugin list --builtin

# Check whether installed package plugins have newer versions
opencode plugin check

# Update a specific outdated package plugin, or omit the target to update all
opencode plugin update
opencode plugin update @my-org/custom-plugin

# Remove a plugin from global config
opencode plugin remove @my-org/custom-plugin
```

When an npm or Git package plugin is installed for the first time, OpenCode caches the package and its dependencies under the `npm/` subdirectory of its cache folder (for example, `~/.cache/opencode/npm/` by default). Version-pinned packages never upgrade silently on their own—you can check and upgrade them explicitly anytime via `opencode plugin check` / `opencode plugin update`.

::: tip 💡 Three Details of `plugin add` (Verified Unchanged in `v2.6.4`)
1. **Older versions are replaced automatically**: If the global config already contains the same package (for example, `@acme/plugin@1.0.0`), running `plugin add @acme/plugin@1.1.0` again replaces that entry in place instead of appending a second one.
2. **Where it is written depends on the entry points**: Packages with a server entry point or GUI parts are written to the global `opencode.json`, which is also where the desktop app reads GUI plugins from; only packages with nothing but TUI parts are written to the TUI's own config.
3. **Entry-point check**: A package with no server, GUI, or TUI entry point fails outright with `Plugin package has no server, GUI, or TUI entrypoint`.
:::

### 3. Loading from a Local Directory (Development Mode)

While developing a plugin locally, add its **local directory path** to `plugins` in `opencode.json` (absolute paths, `./` or `../` paths relative to the config file directory, and `file://` URLs are all supported):

```jsonc
// opencode.json
{
  "plugins": [
    "./local-plugins/my-plugin",
    "/home/user/my-plugins/custom-tool"
  ]
}
```

::: warning ⚠️ Key Change from v1: Configured Paths Must Point to Directories
When explicitly listing a local plugin in `opencode.json`'s `plugins` array, **the path must point to a plugin directory—not directly to a single `.js` or `.ts` file**. If the validation logic encounters a file path, it logs the warning `"configured plugin path must be a directory"` and skips loading it.

Entry-point resolution inside the directory (`Host.resolve`):
- If the directory contains a `package.json` declaring `name` and `exports`, OpenCode resolves the server entry from `./server` (preferred) or `.`, and resolves the remaining parts from `./tui`, `./rpc`, and `./gui-experimental`.
- Without `exports`, OpenCode falls back to conventional filenames in the directory root (such as `server.ts` / `index.ts`, `tui.ts`, `rpc.ts`, and `plugin.toml`). The old `gui-experimental.cjs` / `gui-experimental.js` files are still recognized, but they only produce a "no longer supported" warning.
:::

| ❌ Incorrect (Legacy v1 Habit) | ✅ Correct (v2.6.4) |
| --- | --- |
| `"/home/user/my-plugin/dist/index.js"` | `"/home/user/my-plugin"` (directory containing `package.json` or `index.js`) |
| `"./plugins/my-plugin.ts"` (inside the `plugins` array) | Place in `.opencode/plugins/my-plugin.ts` for auto-discovery, or put it inside a directory and reference `"./my-plugin"` |

---

## Loading Order and Deduplication

`PluginSupervisor` activates plugins in three fixed phases:

1. **Built-in pre plugins (`pre`)**: Core capabilities such as agents, commands, skills, providers, and built-in tools
2. **External plugins**: Scans global and project plugin directories (`plugin/`, `plugins/`) first, then applies `plugins` arrays in config document order (so an explicit `"-id"` entry can disable an auto-discovered plugin, though it cannot disable protected policy enforcers or the official Console connector plugin)
3. **Built-in post plugins (`post`)**: Config watchers, dynamic provider loaders, the security policy (`ConfigPolicyPlugin`), and more

**Deduplication rules**:
- Plugins are uniquely identified by their declared **`id`**. If a later plugin collides with an already active `id`, OpenCode keeps the first-loaded instance and marks the later one as failed (`Duplicate plugin ID`), preventing duplicate activation from taking down the whole batch of built-in plugins.
- Local directory plugins enable file watching and automatically reload when you save changes.
- **Nested Git worktrees prefer their own local plugins**: When your worktree lives inside the main checkout directory (for example, `.worktrees/feature/`), the main checkout's `.opencode/` is scanned as a parent directory as well. If an auto-discovered plugin sits at the same relative path as one under the worktree's own `.opencode/`, the main checkout's copy is discarded so that the worktree's local plugin takes effect.

---

## The OpenCode v2 Plugin Contract

The OpenCode v2 server plugin package is **`@opencode/plugin`** (replacing `@opencode-ai/plugin`). The loader validates the module's **default export (`export default`)** against a strict schema and accepts only two valid shapes:

1. **Promise contract (recommended for most developers)**: `{ id: string, setup: (ctx) => Promise<Cleanup | void> | Cleanup | void }`, using `Plugin.define` from `@opencode/plugin`
2. **Effect contract (for Effect codebases and built-in capabilities)**: `{ id: string, effect: (ctx) => Effect.Effect<void, never, Scope.Scope> }`, using `Plugin.define` from `@opencode/plugin/effect`

If the default export matches neither shape, the loader immediately fails with `PluginModule.LoadError`:

```text
Plugin must export a default definition with an id and an effect or setup function.
```

### Basic Promise Plugin Structure

```ts
// .opencode/plugins/example.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "my-org.example",
  setup: async (ctx) => {
    // 1. Inspect options passed from config and the current working directory
    console.log("Plugin started:", ctx.location.directory, ctx.options)

    // 2. Register capabilities via domain hook() / transform() APIs
    const registration = await ctx.tool.hook("execute.before", (event) => {
      // Interception logic before tool execution
    })

    // 3. Optional: return a sync or async cleanup function, awaited automatically on unload/reload
    return async () => {
      await registration.dispose()
    }
  },
})
```

### Basic Effect Plugin Structure

```ts
// .opencode/plugins/example-effect.ts
import { Effect } from "effect"
import { Plugin } from "@opencode/plugin/effect"

export default Plugin.define({
  id: "my-org.example-effect",
  effect: (ctx) =>
    Effect.gen(function* () {
      yield* ctx.provider.transform((editor) => {
        editor.update("example", (provider) => {
          provider.name = "Example Provider"
        })
      })
    }),
})
```

::: tip 💡 Bundling & Publishing Rule for `effect`
When loading server and TUI plugins, the OpenCode CLI resolves `effect`, `effect/*`, and `@opencode/plugin` to the host's own runtime instance so fibers, loggers, and `Schema` share internal state. When publishing an npm plugin, declare `"effect": "^4.0.0"` in `peerDependencies` (and `devDependencies` for local development), and mark `effect` as external in your bundler—never bundle it into your output.
:::

### Overview of `ctx` (Plugin.Context)

The context passed to `setup(ctx)` is organized by domain. Here are the members you'll use most often:

| Domain / Property | Purpose |
| --- | --- |
| `ctx.location` / `ctx.app` / `ctx.options` | Current working directory / workspace / project metadata, app metadata, and `options` passed to this plugin from config |
| `ctx.event` | `subscribe({ types? })` to consume the public server event stream (`AsyncIterable`) |
| `ctx.session` | Session CRUD, sending messages / synthetic messages, dynamic `instructions.entry.*` entries, and `hook(...)` for session-level hooks |
| `ctx.tool` | `transform` to register/modify tools, `reload`, `list`, and `hook("execute.before" \| "execute.after", ...)` |
| `ctx.permission` | `hook("evaluate", ...)` to influence permission decisions, `assert` to enforce checks, and `list/get/reply` |
| `ctx.shell` | `hook("create.before", ...)` to rewrite command, working directory, timeout, or environment variables before spawning a shell |
| `ctx.agent` / `ctx.command` / `ctx.skill` / `ctx.mcp` / `ctx.model` / `ctx.provider` | Read, `transform`, and `reload` each domain's registry |
| `ctx.storage` | Persistent key-value store scoped to the current plugin `id` (`get` / `set` / `remove` / `scan`) |
| `ctx.rpc` / `ctx.worktree` / `ctx.vcs` / `ctx.websearch` | Portable RPC registration/invocation, Git worktree, and VCS extensions |
| `ctx.credential` / `ctx.plugin` | Activate credentials (`activate`) and list the current plugins (`list`) |
| `ctx.experimental` | Experimental capabilities: `generate` (without `video` or `speech`, but including `transcription`), `artifact`, `automation` (`create` / `list` / `delete`), `push`, and `terminal` |
| `ctx.generate` | Deprecated; use `ctx.experimental.generate.text` instead |

### Legacy v1 Plugin → v2 Contract Migration Quick Reference

| Dimension | Legacy v1 Style (No Longer Valid) | v2.6.4 Style |
| --- | --- | --- |
| Package | `@opencode-ai/plugin` | `@opencode/plugin` (or `@opencode/plugin/effect`) |
| Export shape | Named async function returning a hooks dictionary | Must use `export default Plugin.define({ id, setup })` or `{ id, effect }` |
| Extra named exports | Crashed with `fn is not a function` | Helper exports are allowed (the loader validates `default` only) |
| Registering hooks | Returning `"tool.execute.before": fn` in the hooks object | Calling `await ctx.tool.hook("execute.before", fn)` inside `setup(ctx)` |
| Subscribing to events | Returning `event: async ({ event }) => ...` | Iterating `ctx.event.subscribe({ types: [...] })` inside `setup(ctx)` |
| Unload cleanup | No unified teardown hook | Return `() => void \| Promise<void>` from `setup`, or call `dispose()` on registration handles |

---

## Practical Examples (v2.6.4 Style)

### Example 1: Send a System Notification When a Session Completes

```ts
// .opencode/plugins/notification.ts
import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { Plugin } from "@opencode/plugin"

const execFileAsync = promisify(execFile)

export default Plugin.define({
  id: "local.notification",
  setup: (ctx) => {
    const controller = new AbortController()

    // Consume the event stream in the background and exit cleanly via `signal` on unload
    void (async () => {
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

> If you use OpenCode Desktop, built-in system notifications are already included—you don't need a custom script.

### Example 2: Block Reads of Sensitive `.env` Files

Throwing an error inside `ctx.tool.hook("execute.before", ...)` is automatically wrapped by the Promise adapter into a `Tool.Error`, blocking only that single tool call and feeding the reason back to the model without crashing the session:

```ts
// .opencode/plugins/env-protection.ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "local.env-protection",
  setup: async (ctx) => {
    await ctx.tool.hook("execute.before", (event) => {
      if (event.tool !== "read") return
      const input = event.input as { path?: string } | undefined
      const target = String(input?.path ?? "")
      if (target.includes(".env")) {
        throw new Error(`Security policy: reading the sensitive file ${target} is prohibited`)
      }
    })
  },
})
```

---

## v2.5.0 Security Hardening: Mastering `plugin.use` Policies

In team and enterprise environments, "reminding colleagues not to install random plugins" is far from enough. OpenCode lets you govern which plugins may load using `action: "plugin.use"` rules inside **`policies`** (the legacy path `experimental.policies` is still accepted) and enterprise-managed policies. Rules evaluate on a **last-match-wins (`findLast`)** basis, and system/organization-level policies take precedence over project repository configs—an `opencode.json` inside a repository cannot re-enable a plugin the organization has banned.

In **`v2.5.0`**, OpenCode closed off a batch of bypass techniques targeting `plugin.use` (see `packages/core/src/plugin/module.ts` and `packages/util/src/npm.ts`). Understand these **4 ironclad rules** to write policies that are truly bypass-proof:

1. **Validated against the real npm package name, a normalized path, or the exact Git/URL source**
    - Local absolute paths are normalized with `path.resolve()` first to neutralize `..` traversal (for example, `/opt/plugins/../../tmp/evil` resolves to `/tmp/evil` before matching).
    - Non-absolute specs are parsed by `Npm.installs()` (powered by `npm-package-arg`) to extract the real installation target: a standard package `@acme/approved@1.2.3` resolves to `@acme/approved`; local `file:/tmp/evil` resolves to its real path; Git/URL specs keep npm's protocol-prefixed canonical form (such as `git+https://github.com/acme/repo.git` or `github:acme/repo`).
2. **npm aliases are checked by real package name, so wrapper packages can't sneak through**
    - For alias specs like `@acme/approved@npm:evil-pkg` or `my-alias@npm:opencode-acme-cli`, the policy engine unwraps the actual target package name after `npm:` (`evil-pkg` / `opencode-acme-cli`) before checking policies. If the underlying package isn't allowlisted—or matches a `deny` rule—it is blocked immediately.
3. **Under `deny *`, wildcard `allow` rules no longer match Git / URL sources**
    - For protocol-prefixed (`:`) non-local Git/URL specs, **any `allow` pattern containing `*` or `?` wildcards (other than a bare `*`) will never match**—because URL wildcards are notoriously easy to bypass via subdomains or crafted paths.
    - Writing `allow: "git+https://*.corp.com/*"` or `allow: "git+https://github.com/acme/rep?.git"` after `deny *` has **no effect**. To permit a Git/URL plugin, you must specify the **exact full source**.
    - Meanwhile, `deny` rules match against both the resolved canonical target and the raw spec as written in config, so blocklisting by raw URL continues to work as expected.
4. **Whenever any `plugin.use` `deny` rule exists, unparseable specs are always blocked**
    - If a plugin spec cannot even be parsed by `npm-package-arg` (for instance, `@acme/approved@bad tag`), `Npm.installs()` returns `undefined`. As long as the policy list contains at least one rule with `action: "plugin.use"` and `effect: "deny"`, OpenCode unconditionally rejects the plugin (`{ blocked: true }`)—it is never allowed through.

### Recommended Configuration: Team Plugin Allowlist

```jsonc
// `policies` inside system-level config or enterprise-managed policy
{
  "policies": [
    // Step 1: Deny all plugins by default
    { "action": "plugin.use", "resource": "*", "effect": "deny" },
    // Step 2: Allow audited npm packages (covers pinned versions like @acme/approved@1.2.3 automatically)
    { "action": "plugin.use", "resource": "@acme/approved", "effect": "allow" },
    { "action": "plugin.use", "resource": "acme-*", "effect": "allow" },
    // Step 3: Git sources must be exact full URLs—never use * or ?
    { "action": "plugin.use", "resource": "git+https://github.com/acme/repo.git", "effect": "allow" },
    // Step 4: Allow a controlled local directory
    { "action": "plugin.use", "resource": "/opt/plugins/*", "effect": "allow" }
  ]
}
```

Here is how this allowlist evaluates concrete plugin specs at a glance:

| Attempted Plugin Spec | Resolved Target | Outcome | Reason |
| --- | --- | --- | --- |
| `@acme/approved@1.2.3` | `@acme/approved` | ✅ Allowed | Matches exact package allowlist |
| `alias@npm:@acme/approved@1.2.3` | `@acme/approved` | ✅ Allowed | Alias resolves to an allowlisted real package |
| `@acme/approved@npm:evil-pkg` | `evil-pkg` | ❌ Blocked | Real target package behind alias is not allowlisted |
| `@acme/approved@file:/tmp/evil` | `/tmp/evil` | ❌ Blocked | Resolves to an unapproved local path |
| `/opt/plugins/../../tmp/evil` | `/tmp/evil` | ❌ Blocked | `path.resolve()` neutralizes `..` traversal |
| `git+https://github.com/acme/repo.git` | `git+https://github.com/acme/repo.git` | ✅ Allowed | Exact match on Git source |
| `git+https://github.com/acme/repx.git` (even with `rep?.git` allowed) | `git+https://github.com/acme/repx.git` | ❌ Blocked | Git/URL sources reject `allow` rules containing `*` or `?` |
| `@acme/approved@bad tag` | `undefined` (unparseable) | ❌ Blocked | Unparseable specs are always denied when any `deny` rule exists |

For enterprise-managed configuration and organization-wide policy distribution, see [5.11 Enterprise Features](/en/5-advanced/11-enterprise).

---

## Desktop Extensions: Psychoscript GUI Plugins

OpenCode v2 plugins don't just run on the server and in the terminal—they can also extend the OpenCode Desktop UI directly. **`v2.6` is the dividing line**: the desktop app moved from Electron + SolidJS to a Rust implementation, and the way GUI plugins are written changed wholesale with it. `v2.6.4` then adds a major layer on top of that contract: zero-build TypeScript / JSX, new slots, new menus, new controls, and a cross-plugin registry (the contract went from 1.21 to 1.22).

### Where Did the Old Contract Go?

| Dimension | `v2.5.x` and Earlier (Removed) | `v2.6.4`–`v2.6.6` |
| --- | --- | --- |
| Runtime | Electron window + SolidJS reactive environment | Psychoscript scripting runtime built into the Rust desktop app |
| Imports | `@opencode/plugin/gui`, `@opencode/plugin/gui/*` | `@opencode/plugin/gui-experimental/*` (ships only editor declarations such as `opencode.d.ts`, `types/*`, `tsconfig.json`, and `plugin.schema.json`; at runtime the host provides `@opencode/plugin` and `@opencode/ui`) |
| Plugin definition | `Plugin.define({ setup(ctx), main(ctx) })`, requiring a prebuilt CommonJS artifact | `plugin.toml` manifest + `plugin.defineWindow(...)`, zero build step—`.js` / `.jsx` / `.ts` / `.tsx` source is loaded directly |
| Source location | `packages/plugin/src/gui/`, `packages/gui-plugins/` | `packages/desktop/plugins/` and `packages/desktop/crates/opencode-plugin-spec/` |

For old artifacts, the loader has just one thing to say: `legacy Electron .cjs GUI bundle is no longer supported; migrate to Psychoscript plugin.toml`. It only logs a warning and does not load them; server and TUI entry points keep working as usual.

### Your First Psychoscript Plugin

A plugin is just a folder: a `plugin.toml` plus one or more source files—no compilation required. Let's walk through it first with the most common CommonJS `.js` style; the TypeScript / JSX entry points added in `v2.6.4` are covered later.

```text
my-gui-plugin/
  plugin.toml
  init.js        # window half: runs once per window
  app.js         # app half (optional): runs once per process
```

```toml
#:schema ../node_modules/@opencode/plugin/gui-experimental/plugin.schema.json
id = "session-stats"        # Lowercase letters, digits, and hyphens; used as the prefix for command and contract ids
name = "Session stats"
version = "1.0.0"
contract = "1.0"            # Target contract version; the v2.6.4 host implements 1.22, and 1.0 runs on every 1.x host
description = "A session's tokens, spend and last 20 tool calls"
```

```js
// init.js
const plugin = require("@opencode/plugin")
const ui = require("@opencode/ui")

module.exports = plugin.defineWindow((ctx) => {
  const Layout = ctx.GetService("Layout")

  ctx.AddCommand({
    id: "open",
    title: "Session stats: Toggle panel",
    bind: "mod+shift+s",
    slash: { name: "stats" },
    run: () => {
      Layout.TogglePanel("main")
    },
  })

  ctx.AddPanel({
    id: "main",
    title: "Session stats",
    render: (view, props) => {
      return ui.text(`Session ${props.sessionId}`, { color: "text-weak" })
    },
  })
})
```

| Half | How It Is Defined | How Often It Runs | What Belongs There |
| --- | --- | --- | --- |
| Window | `plugin.defineWindow((ctx) => {...})` in `init.js` | Once per window | UI: panels, pills, dialogs, commands |
| App | `plugin.defineApp((ctx) => {...})` in `app.js`, declared with `app = "app.js"` in `plugin.toml` | Once per process, before all window halves | Processes, server sources, menubar items, shared state |

- **Module syntax depends on the file extension**: `.js` is CommonJS only (`require("./foo")` / `module.exports = ...`; don't write ESM `import` / `export`); `.ts` / `.tsx` can use either ESM `import` / `export default` (transpiled by the host for its own module loader at load time) or CommonJS.
- **`ctx.GetService("Name")`** fetches host services (`Layout`, `Server`, `I18n`, `Store`, etc.); every `ctx.Add*` call is a contribution point that the host retracts automatically when the corresponding half unloads.
- **Render callbacks must be synchronous**: Inside `render` / `label` / `show` / `match`, only read cached data—put asynchronous work in `async` handlers or in a `task`.
- **Want type hints**: Drop a `tsconfig.json` into the plugin directory containing only `{ "extends": "@opencode/plugin/gui-experimental/tsconfig.json" }`, and `@opencode/plugin` and `@opencode/ui` will resolve to Psychoscript's declaration files.

### 20 Contribution Points, 19 Named Slots, and 6 Host Menus

In the `v2.6.4` contract there are 20 kinds of `ctx.Add*` (19 in `v2.6.3`); the ones marked "since contract 1.22" are the new additions:

| Contribution Point | `ctx.Add*` | Half | Purpose |
| --- | --- | --- | --- |
| `command` | `AddCommand` | window | Command-palette command, optionally with a shortcut and slash command |
| `panel` | `AddPanel` | window | Panel tab in the session sidebar |
| `setting` | `AddSetting` | window | A single settings row in Settings › Plugins |
| `settingsPage` | `AddSettingsPage` | window | A full settings page, or a section on a host settings page |
| `menuItem` | `AddMenuItem` | window | An item in a host menu (can attach to any of the 6 menus below) |
| `menubarItem` | `AddMenubarItem` | app | An item in the app menubar |
| `linkHandler` | `AddLinkHandler` | window | Matches and opens local links |
| `titlebarItem` | `AddTitlebarItem` | window | Pill at the end of the titlebar |
| `composerPill` | `AddComposerPill` | window | Pill above the session composer |
| `codeBlock` | `AddCodeBlock` | window | Renders fenced code blocks for certain languages |
| `codeBlockAction` | `AddCodeBlockAction` | window | Button next to a code block's Copy button |
| `slot` | `AddSlot` | window | Fills one named slot in the shell |
| `theme` | `AddTheme` | window | A new color theme |
| `fileViewer` | `AddFileViewer` | window | Views files with certain extensions |
| `serverSource` | `AddServerSource` | window, app | A server source (put it in the app half so all windows share it); third-party plugins must declare the `servers` capability |
| `dialog` | `AddDialog` | window | Modal dialog, opened with `Dialog.Open` |
| `popover` | `AddPopover` | window | Popover, opened with `Popover.Open` or `ui.flyoutRow` |
| `mcpTool` | `AddMcpTool` | window, app | Adds tools to the app's built-in client MCP server |
| `window` | `AddWindow` | window | Floating or auxiliary window, managed through the `Windows` service (since contract 1.14; requires the `windows` capability) |
| `mentionProvider` | `AddMentionProvider` | window | Custom `@` mention source in the composer (since contract 1.22) |

The new `mentionProvider` is used like this: `ctx.AddMentionProvider({ id, label, icon?, prefix?, query })`. `query(text, context)` must return matches synchronously; all providers combined may return at most 32 items, there is a 500 ms time budget between consecutive callbacks, and results are cached for 500 ms keyed by context.

Named slots grew from 15 to 19:

| `SlotName` | Location |
| --- | --- |
| `window.top` | Full-width bar above the main window body (since contract 1.22) |
| `window.bottom` | Full-width bar below the window content and above toasts |
| `window.right` | Full-height column at the end side of the window content (since contract 1.17) |
| `window.overlay` | Full overlay covering the window shell (splash screens, HUDs, etc.; since contract 1.14) |
| `titlebar.end` | The whole group area at the end of the titlebar, present in both the Top-Tabs and Side-Tabs layouts (since contract 1.22) |
| `composer.before` | Directly above the composer in the session and draft routes (since contract 1.22) |
| `composer.toolbar` | Inside the composer toolbar, before the spacer (since contract 1.22) |
| `session.header` | At the end of the session header, before the usage numbers |
| `session.location.menu` | Rows in the session's project and location menu |
| `session.panel.end` | Action area after the sidebar tabs |
| `session.panel.new` | Top of the sidebar's New tab, before the launcher |
| `session.panel.new.list` | Below the New tab launcher, before Recently closed |
| `session.message.footer` | Below each assistant message in the timeline (since contract 1.14) |
| `session.message.menu` | Custom rows appended to the message actions menu (since contract 1.14) |
| `home.main` | Above the session list in the Home view (since contract 1.14) |
| `new-session.composer.after` | Directly below the new-session composer (since contract 1.14) |
| `sidebar.section` | Custom section in the left navigation sidebar (since contract 1.14) |
| `sidebar.header` | Compact action area in the left sidebar header (since contract 1.15) |
| `sidebar.footer` | Below the session list in the left sidebar, above titlebar items (since contract 1.21) |

`v2.6.4` also wires up 4 slots that previously existed only in the contract without ever being rendered (`session.location.menu`, `session.panel.end`, `session.panel.new`, `session.panel.new.list`) plus the `server.row` menu, so filling them now actually shows up on screen.

There are 6 host menus in total (the `menu` field of `AddMenuItem`):

| `MenuName` | Location |
| --- | --- |
| `session.panel` | The `+` menu before the sidebar tabs, and the New tab view |
| `server.add` | The Add server menu in Settings › Servers |
| `server.row` | The menu on each server row in Settings › Servers; `run` receives that row's server key |
| `session.message` | The actions and context menu of timeline messages (since contract 1.14); the callback receives the message id and a context object |
| `session.row` | The session context menu: sidebar, horizontal tab strip, Home, and header (since contract 1.22); the callback receives the session id |
| `composer.add` | The composer's `+` add menu, appended after the built-in items (since contract 1.22) |

::: tip 💡 Keep Titlebar Pills from "Wandering" into the Sidebar
When you switch to the Side-Tabs layout, titlebar items move to the bottom of the sidebar by default. To keep one in the top titlebar, add `alwaysInTitlebar: true` to its `AddTitlebarItem` spec (since contract 1.22).
:::

### New in v2.6.4: Zero-Build TypeScript / JSX

The entry point is no longer limited to `.js`. At load time, the `v2.6.4` desktop app handles `.ts` / `.jsx` / `.tsx` directly with an embedded transpiler, so development needs no build step at all:

| Item | Loading rules |
| --- | --- |
| Entry file | `entry` / `app` in `plugin.toml` may be `.js` / `.jsx` / `.ts` / `.tsx`; when `entry` is omitted the lookup falls back through `init.js` → `init.ts` → `init.tsx` → `init.jsx` |
| Module syntax | `.js` uses CommonJS; `.ts` / `.tsx` can use ESM `import` / `export default` or CommonJS; `.d.ts` declaration files are never loaded as modules |
| JSX | JSX in `.tsx` is lowered to `__rune_jsx` / `__rune_frag` calls; inline elements are `ui.*` nodes (such as `<row>` and `<text>`), and you can also write function components that return a `UiNode` |
| Bundled assets | Besides source files and `plugin.toml`, the host also reads `*.json`, `*.html`, `*.css`, `*.wgsl`, and `*.svg` under `icons/` up to 3 levels deep; files inside hidden directories are skipped |
| Size and bundling | Each GUI plugin folder can contain up to 512 included files, 2 MiB per file and 16 MiB total. When bundling third-party npm packages with `esbuild`, emit `cjs` targeting ES2021 and mark `@opencode/*` and `@rune/*` as external. |
| Web (`wasm32`) and remote servers | Since `v2.6.6`, OpenCode Web and Desktop connected to a remote server can fetch third-party GUI plugins via `GET /api/plugin/gui?id=…&include=files`. Custom WGSL shaders still require Desktop. |

The scaffold shipped in the repository generates all three entry-point kinds directly (`init.ts` by default); once generated, follow the printed instructions to launch:

```bash
# Run from the packages/desktop directory of the OpenCode repository
# --ts (default) generates init.ts, --tsx generates init.tsx, --js generates init.js
bun scripts/new-plugin.mjs my-plugin --tsx

# Run it in development mode once generated (dev directories need no trust confirmation)
opencode-desktop --plugin-dir ./local-plugins/my-plugin --plugin-hot
```

> 💡 Starting in **`v2.6.7`**, the server watches local plugins' `./gui-experimental` folders for edits so remote Desktop and OpenCode Web clients reload updated GUI plugins without restarting.

Here is what `init.tsx` looks like (excerpted and simplified from the scaffold template):

```tsx
import plugin from "@opencode/plugin"

interface StatBadgeProps {
  label: string
  value: string
  tone?: Tone
}

// A function component returning a UiNode can be used directly as a JSX tag
function StatBadge({ label, value, tone = "accent" }: StatBadgeProps): UiNode {
  const accent: Color = tone === "success" ? "status-success" : "text-interactive"
  return (
    <row px={8} py={4} gap={6} radius={6} align="center" fill="surface-1" border="border-weak" borderWidth={1}>
      <text size={11} color="text-weak">{label}</text>
      <text size={11} weight="semibold" mono color={accent}>{value}</text>
    </row>
  )
}

export default plugin.defineWindow((ctx) => {
  // Same as init.js: ctx.AddPanel / ctx.AddCommand ...
})
```

### New in v2.6.4: 9 New `ui.*` Nodes

The total node count grew from 54 to 63, and all 9 new ones are marked "since contract 1.22":

| Node | Purpose | Key Fields & Limits |
| --- | --- | --- |
| `ui.canvas` | 2D vector canvas, drawn directly in the GPU batching pass with no offscreen bitmap allocated | `viewBox`, `shapes` (at most 2,048 draw commands; complexity budget 16,384, where `path` costs `max(8, d.len / 8)` and `arc` costs 32); `onPointerDown` / `onPointerMove` / `onPointerUp` / `onScroll` |
| `ui.chart` | Line chart, bar chart, or sparkline | `kind` is `line`, `bar` (draws `series[0]` only), or `sparkline`; up to 16 `series`; `onHover` fires for `line` and `bar` only |
| `ui.shader` | Applies a color filter or WGSL shader to a subtree | `filter` (`ColorMatrix`) needs no capability and works on both desktop and Web; `shader` is desktop-only and requires the `shaders` capability |
| `ui.progressBar` | Progress bar | `value` / `max` (default 100); `indeterminate` is a 30 fps back-and-forth sweep; five `tone` values |
| `ui.tabs` | Tabs | `items` (up to 64), `value`; `variant` is `pill` (default) or `underline` |
| `ui.collapsible` | Collapsible panel | `title`, with controlled `open`; optional `icon` and `badge`, and `onToggle` passes back `{ open }` |
| `ui.slider` | Slider | `value` / `min` / `max` / `step`; `showValue` displays the value; `onChange` passes back `{ numberValue, committed }` |
| `ui.table` | Table (controlled) | Sorting is managed by the caller (`sortKey` / `sortDir`); at most 64 columns / 2,000 rows; optional `stickyHeader`, `onSort`, `onRowPress` |
| `ui.tree` | Tree list | `items` / `selectedId` / `expandedIds`; depth 32 and 2,000 visible nodes; `onSelect`, `onToggle` |

Here is a ring progress indicator drawn with `ui.canvas` (from the official docs):

```js
ui.canvas(
  {
    w: 120,
    h: 120,
    viewBox: [100, 100],
    shapes: [
      { kind: "circle", center: [50, 50], radius: 40, stroke: "border-weak", strokeWidth: 8 },
      { kind: "arc", center: [50, 50], radius: 40, startAngle: -1.57, endAngle: 2.1, stroke: "status-success", strokeWidth: 8, cap: "round" },
      { kind: "path", d: "M 34 52 L 45 63 L 66 39", stroke: "text-strong", strokeWidth: 5, cap: "round" },
    ],
    onPointerDown: view.Handler((ev) => console.log(ev.nx, ev.ny)),
  },
  [ui.text("78%", { size: 18, weight: "semibold" })],
)
```

The same update also added new properties to existing nodes: `showLabels` on `ui.segmented`, `spin` on `ui.icon`, `stickyTop` and `onFileDrop` on `ui.frame`, and `onPaste` on `ui.field`; `Popover.Open` can also be positioned by coordinates via `{ x, y, offset }`.

::: details WGSL Shaders and Color Filters (the `Shaders` Service)
Custom WGSL fragment shaders are desktop-only and require declaring the high-impact `shaders` capability; `ColorMatrix` color filters work on both desktop and Web—attaching one to `content` / `sidebar` / `timeline` needs no capability at all, and only attaching one to the entire `window` requires `shaders`.

| `Shaders` Method | Behavior & Limits |
| --- | --- |
| `Create(source, entryPoint?)` / `Load(relPath, entryPoint?)` | Registers a piece of WGSL (source up to 64 KiB, `entryPoint` defaults to `fs_main`, at most 16 per plugin); `Load` reads a `.wgsl` file from the plugin directory. Returns `null` on the Web |
| `Status(id)` | Asynchronous compile status: `pending` / `ready` / `failed` / `missing` |
| `SetWindowShader(target, spec)` | Attaches a shader to `window` / `content` / `sidebar` / `timeline`; within the same region the one with the highest `order` takes effect; keep static shaders at `clock: false` (the default) so the window stays idle |
| `SetWindowFilter(target, filter, order?)` | Attaches a `ColorMatrix` filter with zero extra layers; multiple filters stack in ascending `order`; `filter.matrix` must contain exactly 20 finite numbers |
| `Uniforms(values?)` / `SetUniforms(id, values, offset?)` | Active uniform blocks (64 floats each, at most 64 blocks per plugin); updating them does not rebuild the view |
| `Release(id)` / `ReleaseUniforms(id)` | Releases a shader or uniform block; the host also reclaims them automatically on reload, deactivation, or window close |
:::

### Cross-Plugin Registry, 64 MiB Isolated Storage, and a Restricted `Commands.Run`

`v2.6.4` adds the following capabilities to GUI plugins for making multiple plugins work together and for shipping safely, all declared in contract 1.22:

**1. Cross-Plugin Registry (the `Contracts` Service)**

| Method | Contract | Behavior |
| --- | --- | --- |
| `Contracts.Provide(id, value)` | Since 1.0 | Provides a value under `<plugin>` or `<plugin>.<name>`; values provided from the app half are visible to the whole process, while those provided from a window half are visible only to that window |
| `Contracts.Use(id)` | Since 1.0 | Follows a contract provided by another plugin and returns a `Live<any>`; `Contracts.Use("browser")` gets the desktop's built-in browser contract (requires the `embeds` capability) |
| `Contracts.Register(registryId, item)` | Since 1.22 | Appends a data snapshot to an open N-to-1 registry (the caller receives a copy); returns a `Contribution` that is withdrawn automatically on `Withdraw()`, hot reload, or VM collection |
| `Contracts.List(registryId)` | Since 1.22 | Returns all active entries of that registry in registration order; reactive dependencies are recorded during rendering |
| `Contracts.RegistryChanged(registryId)` | Since 1.22 | A signal that fires when entries are added to or removed from the registry |

At most 256 active registries, 1,024 entries in total, and 128 entries per plugin; entries written from a window half are visible only in that window, while entries written from the app half are visible to all windows. Plugins can only provide contracts under their own id prefix.

**2. 64 MiB Isolated Storage (`App.*Data*Async`)**

`App.ReadDataFileAsync` / `ReadDataBytesAsync` / `WriteDataFileAsync` / `ListDataDirAsync` / `DeleteDataFileAsync` strictly confine reads and writes to the plugin's own data directory `PluginDataDir()` (`<data>/plugin-data/<id>`), or to `TempDir()` when passed `{ temp: true }`. Because paths cannot escape that directory (with symlink checks), this group of methods **requires no capability declaration at all**; the persistent and temp roots share a combined 64 MiB quota, writes are serialized per plugin, and exceeding the quota fails with `plugin data quota (64 MiB combined) exceeded`. Desktop only.

**3. Restricted `Commands.Run`**

`Commands.Run(commandId, input?)` is tiered by plugin tier:

| Command to Run | Third-Party Plugins (Installed / from Packages) | Built-in, `--plugin-dir` Dev Directories, and `plugins-override/` Layers |
| --- | --- | --- |
| Its own registered commands | Yes, with `input` allowed | Yes |
| The host's non-destructive UI / navigation commands (allowlisted, e.g. `session.new`, `settings`, `quick.open`, `terminal.toggle`) | Yes, but without `input` | Yes |
| `session.undo`, `session.redo`, `session.compact`, `prompt.stop` | Requires the `server-write` capability, and no `input` | Yes |
| Other host commands or another plugin's commands | Rejected with an error | Yes |

Returns `false` when the command does not exist or is disabled.

**4. The Capability List Grows to 14**

`v2.6.4` adds two capabilities: `server-rpc` (for calling `Server.RpcAsync`; for backward compatibility with older plugins, declaring `server-write` implicitly includes it) and `shaders` (for compiling and running WGSL fragment shaders and applying filters to the entire window; a high-impact capability). The complete list: `process`, `network`, `workspace-write`, `terminal`, `server-write`, `server-rpc`, `servers`, `secrets`, `embeds`, `windows`, `microphone`, `clipboard-read`, `power`, `shaders`.

### Installing, Hot Reloading, and Debugging

| What You Want to Do | How to Do It |
| --- | --- |
| Run a local plugin folder temporarily | `opencode-desktop --plugin-dir <folder>` (can point to a single plugin or a directory holding many plugins); takes effect for that launch only, with no confirmation needed |
| Make code changes take effect immediately | Debug builds watch and reload on save by default; release builds need `--plugin-hot`: `opencode-desktop --live --plugin-dir ./plugins --plugin-hot` |
| Install as a permanent plugin | Place it in `<data>/plugins/<id>/` (`%APPDATA%\rune-opencode` on Windows, `~/Library/Application Support/rune-opencode` on macOS, XDG-compliant on Linux); since `v2.6.4`, the host also scans `$OPENCODE_CONFIG_DIR/plugins/` (`~/.config/opencode/plugins/` when that variable is unset) and `rune-opencode/plugins/` one level above the data directory; all of these count as "installed" plugins and likewise require trust confirmation on first run. You can also use `opencode plugin add <npm package>` to install a package that exports `./gui-experimental` |
| Override a built-in plugin | Place it in `<config>/plugins-override/<id>/` to replace the built-in plugin with the same id; you are asked on first run |
| See where each plugin loads from and what it contributes | `opencode-desktop --plugin-index` |
| Reload or disable manually | Every plugin in **Settings › Extensions › Plugins** has a Reload button and a toggle |
| Inspect logs and evaluate expressions in a plugin's VM | Open the **Plugin Inspector**: it shows status, memory and VM metrics, Logs & Errors, and an inline JS REPL |

::: info 🤔 Where Do You Open the Plugin Inspector From?
The Inspect button sits on every plugin row in **Settings › Extensions › Plugins** and is a development-mode control: it is always shown on non-stable builds; on stable builds the Inspect button only appears after you open the debug panel via the **View › Toggle Developer Tools** menu (that menu item toggles the knobs debug panel, and the build must include the `knobs` feature). Once open, the REPL evaluates expressions inside that plugin's running VM; if the plugin isn't running, it prompts you to Reload or enable it first.
:::

::: warning ⚠️ Trust and Capabilities Are Deny-by-Default for Third-Party Plugins
Before a third-party plugin runs for the first time—installed (`User` tier), loaded from a package (`Package` tier), or overriding a built-in plugin of the same name—the desktop app prompts `Enable plugin "<name>"?` and lists its source and the capabilities it requests; built-in plugins and dev directories passed via `--plugin-dir` need no confirmation. `capabilities = [...]` in `plugin.toml` must declare every privileged capability the plugin uses—undeclared calls fail outright (built-in plugins, dev directories, and `plugins-override/` layers get all capabilities by default)—and the built-in management interfaces (`Updater`, `Plugins.UpdateAsync`, `Plugins.CheckUpdatesAsync`) are open to built-in plugins only. Your "yes" is bound to the content of the plugin's files: the desktop app remembers their SHA-256 hashes, and whenever the files change (including a reload after you edit them), you are asked again.
:::

### How Desktop and Web Load `./gui-experimental`

The server identifies the GUI entry through the `gui` field in `Host.Entrypoints`.

```ts
type GuiEntrypoint =
  | { format: "psychoscript"; manifest: string } // file URL of plugin.toml
  | { format: "legacy-cjs"; file: string }       // legacy .cjs / .js artifact, warning only
```

- **npm packages** declare `"./gui-experimental": "./gui/plugin.toml"` in the `exports` map of `package.json`. The folder name `gui/` is an example. Keep the source and assets needed by clients inside the folder containing `plugin.toml`.
- **Local directories**: Without `exports`, lookup falls back to conventional filenames in the root—`plugin.toml` first, and only then the legacy `gui-experimental.cjs` / `gui-experimental.js`.
- **The API `id`** comes from `data[]` in `GET /api/plugin`. A server entry defines its own ID. GUI-only packages use the package name or, for unnamed local packages, the directory name. This value may differ from the GUI ID in `plugin.toml`.

Desktop and Web use the same project directory for the following requests.

```text
opencode serve (local sidecar / remote server)
   │  GET /api/plugin           Client selects entries with features.gui = true and state.status = active
   │  GET /api/plugin/gui?id=…  Local Desktop reads files from data.directory
   │  GET /api/plugin/gui?id=…&include=files  Web and remote Desktop read data.files
   ▼
OpenCode Desktop / OpenCode Web (v2.6.6+)
   │  Track plugin trust separately for each server
   └─► Ask for approval on first use of a third-party package and when its content hash (SHA-256) changes
```

**If a project plugin is missing, switch to a session or draft in that project.** Since `v2.6.5`, Desktop checks the default directory and up to 64 project directories drawn from the current session or draft and tabs running tasks. An idle background tab alone does not trigger discovery.

**Loading third-party GUI plugins on Web or over a remote connection requires `v2.6.6` or later on both the client and server.** The host server’s package plugins stay loaded when you switch servers. If both servers supply a package plugin with the same GUI ID, the active server’s version takes precedence. Check **Settings → Extensions → Plugins** for the selected server’s packages. See the [HTTP API reference](./09b-remote-api#gui-bundle) for a file download and caching example.

To explore the full OpenCode Desktop workbench and built-in browser experience, see [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app).

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| `Plugin must export a default definition with an id and an effect or setup function.` | Still using a v1 named function export, or missing `id` / `setup` | Switch to `export default Plugin.define({ id, setup })` (from `@opencode/plugin`) |
| `configured plugin path must be a directory` | Listed a single `.js`/`.ts` file path in `opencode.json`'s `plugins` | Point to the plugin's root directory, or drop the single file into `.opencode/plugins/` for auto-discovery |
| `legacy Electron .cjs GUI bundle is no longer supported` | The plugin still exports the legacy `gui-experimental.cjs` / `.js` artifact | Migrate to a Psychoscript plugin with `plugin.toml` + `defineWindow`; `opencode plugin add` prints the same hint in the terminal |
| `ignoring invalid ./gui-experimental export` | The package declares `./gui-experimental` but it cannot be resolved, or the target is neither `plugin.toml` nor `.cjs`/`.js` | Point `exports["./gui-experimental"]` at the real `plugin.toml` |
| A GUI plugin is missing from Desktop or Web | The project is idle, a different server is selected, or trust approval is pending | Switch to a session in the project and check **Settings → Extensions → Plugins**. For Web or remote connections, check both sides are on `v2.6.6+`. |
| Passing `--plugin-hot` to the `opencode` CLI reports an unknown argument | It is not a CLI flag but a launch argument of the `opencode-desktop` binary | Use `opencode-desktop --live --plugin-dir ./plugins --plugin-hot` instead (debug builds watch and reload on save even without it) |
| Privileged calls in a GUI plugin fail outright | Third-party plugins are deny-by-default and the corresponding capability was not declared | Declare each capability under `capabilities` in `plugin.toml` |
| Local plugin edits don't take effect or fail with an `effect` instance mismatch | Bundled `effect` into the plugin artifact | List `effect` in `peerDependencies` and mark it external in your build config |
| Certain plugins are silently skipped and missing from the running list | Matched a `plugin.use` `deny` rule in `policies` (alias, URL wildcard, or unparseable spec) | Verify status with `opencode plugin list` and check the real package name or exact Git URL in your policy |
| Only one of two plugins takes effect | Both plugins declared the same `id` | Use unique IDs. A GUI manifest ID starts with a lowercase letter and contains only lowercase letters, digits, and hyphens, for example `org-session-stats`. |
| A plugin you never added shows up inside a worktree | The worktree is nested inside the main checkout, so the main checkout's `.opencode/` is scanned as a parent directory | To use your own version in the worktree, put a plugin at the same relative path under its `.opencode/`; the main checkout's copy is then discarded automatically |
| `opencode plugin install` command not found | CLI subcommands were renamed in v2 | Use `opencode plugin add <package>` and `opencode plugin update` instead |
| Web is missing a `.ts` / `.tsx` entry point or asset | A size or file count limit was exceeded, or the server skipped the file | Request `GET /api/plugin/gui?id=…&include=files` and check `data.filesError`. If no error appears, check the relative paths in `data.files`. The server skips non-UTF-8 files, symlinks pointing outside the folder, and directories beyond the depth limit. |
| Logs show `Commands.Run: plugin "..." may only run its own commands, allowlisted non-destructive UI commands, or (with server-write) session-mutating commands without input` | A third-party plugin tried to run a host command outside the allowlist, another plugin's command, or passed `input` to a host command | Only run your own commands; to call `session.undo` / `session.redo` / `session.compact` / `prompt.stop`, declare `server-write` first and do not pass `input` |
| Writing a file fails with `plugin data quota (64 MiB combined) exceeded` | The persistent and temp directories used by `App.*Data*Async` exceed 64 MiB combined | Clean up old files under `PluginDataDir()`, or switch to `Store` |
| `Shaders.Create` returns `null`, or the call is rejected outright | Running on the Web build, the `shaders` capability is not declared, or the WGSL exceeds 64 KiB or there are more than 16 shaders | WGSL shaders are desktop-only; declare `shaders` in `plugin.toml` and check the size and count. If you only need color adjustments, use `SetWindowFilter` (attached to `content` / `sidebar` / `timeline`), which needs no capability |
| `.html` / `.css` / `.wgsl` files in the plugin directory aren't loaded | The files sit in a hidden directory, or the SVGs are not within 3 levels under `icons/` | The host only reads files of the conventional types: move them out of hidden directories, and put SVGs under `icons/` |

### Debugging Plugin Loading

Start with `opencode plugin list` to inspect active and failed plugins in the current workspace. When you need full server-side loading logs, remember that in `v2.6.4` server logs require combining `--standalone` with `--print-logs`:

```bash
# View plugin status (including failure reasons and reference numbers)
opencode plugin list

# Run an ephemeral standalone server with full logs to diagnose plugin issues
opencode run "test" --standalone --print-logs 2>&1 | grep -i plugin
```

---

## Lesson Summary

You learned:

1. How to install and manage plugins via `opencode.json`'s `plugins` field, auto-discovery directories (`plugin/`, `plugins/`), and the `opencode plugin` CLI, including `plugin add`'s automatic replacement of older versions and nested worktrees preferring their own local plugins
2. How to write plugins under the OpenCode v2 contract (`export default Plugin.define({ id, setup })` or `{ id, effect }`) and migrate legacy v1 plugins
3. The 4 core rules of the `v2.5.0`-hardened `plugin.use` security policy that block alias, path traversal, and URL wildcard bypasses
4. How to develop GUI plugins with `plugin.toml` and `defineWindow`, export the `./gui-experimental` entry, and check loading in Desktop and Web
5. How to use the new `v2.6.4`–`v2.6.6` capabilities: zero-build `.jsx` / `.ts` / `.tsx` entry points, 9 new nodes including `ui.canvas` / `ui.chart` / `ui.shader`, the `Contracts` cross-plugin registry, 64 MiB isolated storage, and the capability-tiered `Commands.Run` (14 capabilities in total)

---

## Next Steps

- [5.12b Advanced Plugins](/en/5-advanced/12b-plugins-advanced) — Dive deeper into plugin domain transforms, hot reloading, and architecture design
- [5.12c Hook Tutorial](/en/5-advanced/12c-hooks) — Master the full set of v2.5.1 runtime hooks, `instructions.entry`, and `session.http.request`
- [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app) — Experience the desktop workbench and GUI plugin management

---

## Appendix: Source Reference

<details>
<summary><strong>Click to expand source locations</strong></summary>

> Target version: OpenCode `v2.6.4` (commit `a448ad5c1c124f63b3395a2099a9f19269282247`). Discovery changes were checked against `v2.6.5` and remote loading against `v2.6.6`.

| Feature | File Path | Lines |
| --- | --- | --- |
| `plugin.use` security policy checks and `matches` logic | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/module.ts#L48-L76) | 48-76 |
| v2 plugin default-export Schema (`{ id, effect }` / `{ id, setup }`) and `LoadError` | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/module.ts#L96-L116) | 96-116 |
| Plugin loading: server entry and the `./gui-experimental` descriptor | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/module.ts#L118-L188) | 118-188 |
| `loadGui`: warning only for legacy `.cjs`, plus `plugin.toml` validation and watching | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/module.ts#L190-L251) | 190-251 |
| `loadServer` and default-export validation | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/module.ts#L253-L271) | 253-271 |
| `Npm.installs()` real installed package name and alias resolution | [`packages/util/src/npm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/util/src/npm.ts#L76-L89) | 76-89 |
| npm plugin cache directory (`<cache>/npm/`) | [`packages/util/src/npm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/util/src/npm.ts#L200) | 200 |
| `plugins` config schema (string or `{ package, options }`) | [`packages/schema/src/config/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/config/plugin.ts#L6-L14) | 6-14 |
| Legacy `plugin` to `plugins` config normalization | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/config/normalize.ts#L207-L212) | 207-212 |
| `policies` config normalization (compatible with `experimental.policies`) | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/config/normalize.ts#L449-L494) | 449-494 |
| `plugin.use` policy action definition | [`packages/schema/src/config/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/config/policy.ts#L24-L37) | 24-37 |
| Local plugin directory scanning (`plugin/` and `plugins/`) | [`packages/core/src/plugin/source-directory.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/source-directory.ts#L7-L33) | 7-33 |
| Configured local plugins must be directories, `-target` handling, and GUI-only directories still being listed | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/config/plugin/source.ts#L118-L207) | 118-207 |
| Nested Git worktree shadowing (worktree-local plugins win) | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/config/plugin/source.ts#L209-L249) | 209-249 |
| Four-entry-point resolution and the `GuiEntrypoint` type | [`packages/plugin/src/host.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/plugin/src/host.ts#L14-L74) | 14-74 |
| `resolveGui` / `classifyGui` (distinguishing `plugin.toml` from legacy-cjs) | [`packages/plugin/src/host.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/plugin/src/host.ts#L95-L149) | 95-149 |
| `@opencode/plugin` export path manifest (including `./gui-experimental/*`) | [`packages/plugin/package.json`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/plugin/package.json#L14-L25) | 14-25 |
| What `@opencode/plugin/gui-experimental/*` is for | [`packages/plugin/README.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/plugin/README.md#L9-L32) | 9-32 |
| Sync source for the generated declaration files | [`packages/plugin/script/sync-gui-types.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/plugin/script/sync-gui-types.ts#L6-L10) | 6-10 |
| Promise plugin `Context` and `Plugin.define` | [`packages/plugin/src/promise/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/plugin/src/promise/plugin.ts#L28-L79) | 28-79 |
| Effect plugin `Context` and `Plugin.define` | [`packages/plugin/src/effect/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/plugin/src/effect/plugin.ts#L28-L77) | 28-77 |
| `opencode plugin add`: installation, entry-point detection, and the legacy GUI warning | [`packages/cli/src/commands/handlers/plugin/add.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/handlers/plugin/add.ts#L14-L68) | 14-68 |
| `writePluginConfig`: in-place replacement of an older version of the same package | [`packages/cli/src/commands/handlers/plugin/add.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/handlers/plugin/add.ts#L70-L115) | 70-115 |
| CLI `opencode plugin` subcommand definitions | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/commands.ts#L302-L348) | 302-348 |
| `--print-logs` and `--standalone` global flags | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/commands.ts#L8-L20) | 8-20 |
| Package plugin 24-hour check and update service | [`packages/core/src/plugin/update.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/update.ts#L9-L89) | 9-89 |
| `v2.6.4` changelog: GUI plugin SDK expansion (entry points, slots, menus, 9 nodes, registries, storage, commands) | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L49-L51) / [`L101`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L101) | 49-51, 101 |
| Single source of truth for the plugin contract: `contract = "1.22"`, 20 contribution points, 44 services, 63 nodes | [`contract.json`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/contract.json#L3) / [`2989-3010`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/contract.json#L2989-L3010) / [`3432`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/contract.json#L3432) / [`3454-3518`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/contract.json#L3454-L3518) | 3, 2989-3010, 3432, 3454-3518 |
| Guide to writing Psychoscript plugins: structure, hot reloading, installation, and SHA-256 trust | [`writing-a-plugin.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/writing-a-plugin.md#L1-L220) | 1-220 |
| Zero-build TypeScript / JSX and the bundling checklist (`--ts` / `--tsx`, 2 MiB, ES2021) | [`writing-a-plugin.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/writing-a-plugin.md#L222-L237) | 222-237 |
| 19 slots, 6 menus, 14 capabilities, the `ui.canvas` example, and the new controls | [`writing-a-plugin.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/writing-a-plugin.md#L239-L293) | 239-293 |
| WGSL shaders, `ColorMatrix` filters, and the various limits | [`writing-a-plugin.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/writing-a-plugin.md#L295-L330) | 295-330 |
| `require("@opencode/plugin")`: `defineWindow` / `defineApp` / `contract` | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L20-L27) | 20-27 |
| Contribution point list (20 kinds of `ctx.Add*`, including `AddMentionProvider`) | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L113-L138) | 113-138 |
| `Contracts` service: `Provide` / `Use` / `Register` / `List` / `RegistryChanged` | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L229-L241) | 229-241 |
| Tiering rules for `Commands.Run` | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L352-L360) | 352-360 |
| `App` service: `PluginDataDir` and the `*Data*Async` isolated storage | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L375-L410) | 375-410 |
| `Shaders` service (`Create` / `Load` / `SetWindowShader` / `SetWindowFilter`, etc.) | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L774-L789) | 774-789 |
| Full UI node table (63 nodes) | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L801-L870) | 801-870 |
| `MenuName` host menus (6, including the `session.row` and `composer.add` added in 1.22) | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L1054-L1065) | 1054-1065 |
| `SlotName` named slots (19, including the 4 added in 1.22) | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L1081-L1105) | 1081-1105 |
| `Capability` list (14 items, including `server-rpc` and `shaders`) | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L1885-L1904) | 1885-1904 |
| `UiShaderProps` / `UiCanvasProps` | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L2588-L2619) | 2588-2619 |
| Props for `progressBar` / `tabs` / `collapsible` / `slider` / `table` / `tree` / `chart` | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L2937-L3102) | 2937-3102 |
| `MentionProviderSpec` (32-item cap, 500 ms budget and cache) and `TitlebarItemSpec.alwaysInTitlebar` | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L4826-L4848) | 4826-4848 |
| `plugin.toml` field reference (`entry` / `app` / `capabilities`) | [`api.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L5987-L6014) | 5987-6014 |
| `plugin.schema.json`: `entry` / `app` accept only `.js` / `.jsx` / `.ts` / `.tsx`, and `capabilities` enumerates 14 items | [`plugin.schema.json`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/plugins/plugin.schema.json#L37-L47) / [`L76-L99`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/plugins/plugin.schema.json#L76-L99) | 37-47, 76-99 |
| Plugin `tsconfig.json`: `jsxFactory` is `__rune_jsx`, and `include` covers `.jsx` / `.ts` / `.tsx` | [`tsconfig.json`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/plugins/tsconfig.json#L1-L33) | 1-33 |
| `defineWindow` / `defineApp` and `PluginLibrary` | [`opencode.d.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/plugins/opencode.d.ts#L14451-L14458) | 14451-14458 |
| `Add*` methods on `WindowContext` (including `AddMentionProvider`) | [`opencode.d.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/plugins/opencode.d.ts#L14001-L14047) | 14001-14047 |
| `__rune_jsx` / `__rune_frag` and the ambient `JSX` types (inline elements include `canvas` / `shader` / `chart`, etc.) | [`opencode.d.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/plugins/opencode.d.ts#L14545-L14552) / [`L14554-L14634`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/plugins/opencode.d.ts#L14554-L14634) | 14545-14552, 14554-14634 |
| Entry resolution: defaults to `init.js`, falling back through `init.ts` → `init.tsx` → `init.jsx` | [`sources.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/sources.rs#L633-L647) / [`L671-L676`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/sources.rs#L671-L676) | 633-647, 671-676 |
| `is_script()` (`.js` / `.jsx` / `.ts` / `.tsx`, skipping `.d.ts`) and `kept()` (JSON / HTML / CSS / WGSL / `icons/` SVG) | [`sources.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/sources.rs#L582-L610) | 582-610 |
| `content_hash()`: the SHA-256 of files that trust confirmation binds to | [`sources.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/sources.rs#L714-L728) | 714-728 |
| Extensions watched for hot reload (`.js` / `.jsx` / `.ts` / `.tsx` / `.toml` / `.json` / `.svg`) | [`hot.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/hot.rs#L63) | 63 |
| Capability bitmask (14 bits), per-tier expansion, and privileged-tier determination | [`capabilities.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/capabilities.rs#L19-L37) / [`L55-L66`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/capabilities.rs#L55-L66) / [`L98-L106`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/capabilities.rs#L98-L106) | 19-37, 55-66, 98-106 |
| `Tier`: `Override` / `User` / `Package` require trust; `Dev` / `Bundled` do not | [`sources.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/sources.rs#L16-L29) | 16-29 |
| Registry limits: 256 registries / 1,024 entries / 128 entries per plugin | [`registries.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-plugin-runtime/src/contracts/registries.rs#L15-L17) | 15-17 |
| 64 MiB isolated storage: module docs, `MAX_PLUGIN_DATA_BYTES = 64 << 20`, and the quota check | [`data_fs.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/services/app/data_fs.rs#L1-L4) / [`L26`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/services/app/data_fs.rs#L26) / [`L198-L218`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/services/app/data_fs.rs#L198-L218) | 1-4, 26, 198-218 |
| `@` mention providers: `MAX_ITEMS = 32`, `CACHE_TTL_MS = 500` | [`mentions.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/services/mentions.rs#L1-L22) | 1-22 |
| Shader limits: `MAX_WGSL_BYTES = 65_536`, 16 shaders per plugin, 64 uniform blocks | [`shaders.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/services/shaders.rs#L36-L41) | 36-41 |
| `Commands.Run`: the non-destructive command allowlist and the 4 commands requiring `server-write` | [`ui_bindings.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/services/ui_bindings.rs#L441-L529) | 441-529 |
| `Plugin.GuiBundle` (`files` / `filesError` added in `v2.6.6`) and `Plugin.Features` | [`packages/schema/src/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/schema/src/plugin.ts#L28-L57) | 28-57 |
| `GET /api/plugin/gui` endpoint definition (`include=files` and `revision` added in `v2.6.6`) | [`packages/protocol/src/groups/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/protocol/src/groups/plugin.ts#L23-L45) | 23-45 |
| `v2.6.6` server-side GUI bundle reader and 512 files / 2 MiB / 16 MiB / depth 16 caps | [`packages/core/src/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/plugin.ts#L57-L72) / [`L318-L406`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/plugin.ts#L318-L406) | 57-72, 318-406 |
| Desktop & `wasm32` Web per-server local/remote GUI plugin loading | [`sidecar.rs`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/apps/desktop/src/plugin_host/runtime/sidecar.rs#L1-L18) | 1-18 |
| Package entry points and server plugin IDs | [`host.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/plugin/src/host.ts#L48-L126) | 48-126 |
| GUI manifest ID format | [`plugin.schema.json`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/plugins/plugin.schema.json#L13-L18) | 13-18 |
| Project discovery scope in `v2.6.5` | [`adapter.rs`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/desktop/apps/desktop/src/plugin_host/runtime/sources_host/adapter.rs#L223-L302) | 223-302 |
| Per-server discovery in up to 64 active project directories | [`fetch.rs`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/apps/desktop/src/plugin_host/runtime/sidecar/fetch.rs#L357-L417) | 357-417 |
| Package plugin ID precedence | [`sidecar.rs`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/apps/desktop/src/plugin_host/runtime/sidecar.rs#L440-L449) | 440-449 |
| Package filtering by server in Settings | [`view.rs`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/apps/desktop/src/plugin_host/ui/view.rs#L108-L131) | 108-131 |
| Psychoscript compiler in Web builds | [`Cargo.toml`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/apps/desktop/Cargo.toml#L104-L108) | 104-108 |
| Local folder limits | [`sources.rs`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/crates/opencode-plugin-runtime/src/sources.rs#L436-L451) | 436-451 |
| Per-server trust records | [`memory.rs`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/crates/opencode-plugin-runtime/src/sources/memory.rs#L15-L23) | 15-23 |
| Local plugin scan roots (`--plugin-dir`, `plugins-override`, `<data>/plugins`, `$OPENCODE_CONFIG_DIR/plugins`, `~/.config/opencode/plugins`) | [`runtime/sources.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/runtime/sources.rs#L265-L302) | 265-302 |
| Desktop `--plugin-hot` hot-reload switch | [`boot/watch.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/runtime/boot/watch.rs#L59-L61) | 59-61 |
| First-run trust confirmation (re-asked whenever the SHA-256 changes) | [`trust.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/runtime/trust.rs#L1-L5) / [`en.json`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-i18n/locales/rune/en.json#L788) | 1-5, 788 |
| Official plugin scaffold: `--ts` / `--tsx` / `--js` and the `init.ts` / `init.tsx` templates | [`new-plugin.mjs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/scripts/new-plugin.mjs#L50-L60) / [`L184-L193`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/scripts/new-plugin.mjs#L184-L193) / [`L426-L470`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/scripts/new-plugin.mjs#L426-L470) | 50-60, 184-193, 426-470 |
| Desktop hot-reload launch-argument example | [`packages/desktop/docs/fast-builds.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/docs/fast-builds.md#L9-L18) | 9-18 |
| Reload button, toggle, and Inspect button in Settings › Extensions › Plugins | [`view.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/ui/view.rs#L176-L237) | 176-237 |
| The Inspect button is shown only in development mode (stable builds need the debug panel first) | [`view.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/ui/view.rs#L12-L23) | 12-23 |
| Plugin Inspector and the inline JS REPL | [`inspector.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/ui/inspector.rs#L1-L99) | 1-99 |
| View › Toggle Developer Tools menu item | [`menubar.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/shell/menus/menubar.rs#L305-L321) | 305-321 |
| That menu item toggles the debug panel | [`app_menu.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/shell/menus/app_menu.rs#L398-L400) | 398-400 |
| Desktop built-in `Plugins` service (checking for and installing package plugin updates; built-in tiers only) | [`plugins.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/plugin_host/services/plugins.rs#L51-L83) | 51-83 |

**Key Constants and Functions**:
- `PluginModule.make()`: Enforces `plugin.use` policy checks and loads server/GUI plugins
- `Npm.installs(pkg)`: Uses `npm-package-arg` to resolve the real installed package name, local path, or canonical Git/URL source
- `Plugin.define()`: Builds a v2-compliant Promise / Effect plugin definition object
- `Host.resolve(target)`: Resolves the four entry kinds `server` / `tui` / `rpc` / `gui`; `gui` is `{ format: "psychoscript", manifest }` or `{ format: "legacy-cjs", file }`
- `plugin.defineWindow` / `plugin.defineApp`: Define the window half and app half of a Psychoscript GUI plugin
- `PluginUpdate.interval = 24 * 60 * 60 * 1_000`: Default package plugin update-check interval (24 hours)
- `CapabilitySet.ALL = (1 << 14) - 1`: `v2.6.4` has 14 capabilities in total; `is_privileged_tier()` identifies the three privileged tiers `Bundled` / `Dev` / `Override`
- `MAX_PLUGIN_DATA_BYTES = 64 << 20`: Per-plugin quota for `App.*Data*Async` across the persistent and temp directories combined
- `MAX_REGISTRIES = 256` / `MAX_TOTAL_ENTRIES = 1024` / `MAX_ENTRIES_PER_OWNER = 128`: Cross-plugin registry limits
- `MAX_WGSL_BYTES = 65_536` / `MAX_SHADERS_PER_PLUGIN = 16` / `MAX_UNIFORMS_PER_PLUGIN = 64`: `Shaders` service limits
- `DEFAULT_ENTRIES = [init.js, init.ts, init.tsx, init.jsx]`: Entry fallback order when `entry` is omitted
- `is_safe_public_command()` / `is_mutating_public_command()`: The command lists that `Commands.Run` allows for third-party plugins and those that require `server-write`
- `content_hash()`: The SHA-256 over every file that participates in the run; trust confirmation binds to it

</details>
