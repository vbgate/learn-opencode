---
title: "5.12a Plugin Basics"
subtitle: "OpenCode v2 Plugin Contract, Security Policies, and Desktop Extensions"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.12a"
duration: "30 minutes"
practice: "30 minutes"
level: "Advanced"
description: "Learn OpenCode v2.6.2 plugins: { id, setup } / { id, effect } contracts, v1 migration, local & npm config, plugin.use policies, and Psychoscript GUI plugins."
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
This lesson is pinned strictly to OpenCode **`v2.6.2`** source code. If you are upgrading from `v1.x`, pay attention to two core changes:
1. **Legacy v1 plugins no longer run as-is**: The v1 `@opencode-ai/plugin` named-function export (returning a `{ event, "tool.execute.before" }` hooks object) fails validation in the v2 loader and must be migrated to v2's `export default Plugin.define({ id, setup })` (or `{ id, effect }`) contract.
2. **Updated config field and CLI commands**: The native v2 configuration field is `plugins` (supporting `options` objects and `-<target>` disables, while the legacy `plugin` field is still auto-normalized for compatibility). CLI management commands are `opencode plugin add / list / check / update / remove`.

If you are upgrading from `v2.5.x`, watch out for a third change as well:
3. **`v2.6`: Desktop GUI plugins switched wholesale to Psychoscript**: The old `@opencode/plugin/gui*` (the Electron + SolidJS runtime) has been deleted from the source tree, and the new contract is a "`plugin.toml` manifest + plain `.js`". How you write, debug, and publish GUI plugins has all changed—see the "Desktop Extensions: Psychoscript GUI Plugins" section below. Server and TUI plugins are unaffected.
:::

## What You'll Learn

- Install and manage plugins via `opencode.json`'s `plugins` field, CLI commands, and local plugin directories
- Write your first plugin following the OpenCode v2 contract (`{ id, setup }` or `{ id, effect }`), and know how to migrate legacy v1 plugins
- Understand the tightened `v2.5.0` `plugin.use` security policy and build bypass-proof team or enterprise plugin allowlists
- Read and understand the `v2.6` Psychoscript GUI plugin model: `plugin.toml`, `defineWindow`, 19 contribution points, and 15 named slots
- Hot-reload GUI plugins live with `--plugin-hot` and debug them through the inline JS REPL in the Plugin Inspector
- Diagnose plugin loading failures using `opencode plugin list` and `--standalone --print-logs`

---

## What Are Plugins?

In OpenCode v2, plugins aren't just for community developers—**OpenCode's own tools, commands, model catalog, and policy system are also organized as built-in plugins**. A complete plugin package can provide four kinds of entry points as needed:

- **Server plugin** (`./server` or the root entry `.`): Registers custom tools, commands, model/provider transforms, and runtime hooks
- **TUI plugin** (`./tui`, built with `@opencode/plugin/tui`): Extends terminal UI interactions
- **RPC contract** (`./rpc`, built with `@opencode/plugin/rpc`): Establishes strongly typed communication between the server and the UI
- **Desktop GUI plugin** (`./gui-experimental`, Psychoscript): A `plugin.toml` manifest plus a set of CommonJS `.js` files, loaded directly by OpenCode Desktop's scripting runtime to extend desktop panels, dialogs, commands, and slots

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

::: tip 💡 Three Details of `plugin add` in `v2.6.2`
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

| ❌ Incorrect (Legacy v1 Habit) | ✅ Correct (v2.6.2) |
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

| Dimension | Legacy v1 Style (No Longer Valid) | v2.6.2 Style |
| --- | --- | --- |
| Package | `@opencode-ai/plugin` | `@opencode/plugin` (or `@opencode/plugin/effect`) |
| Export shape | Named async function returning a hooks dictionary | Must use `export default Plugin.define({ id, setup })` or `{ id, effect }` |
| Extra named exports | Crashed with `fn is not a function` | Helper exports are allowed (the loader validates `default` only) |
| Registering hooks | Returning `"tool.execute.before": fn` in the hooks object | Calling `await ctx.tool.hook("execute.before", fn)` inside `setup(ctx)` |
| Subscribing to events | Returning `event: async ({ event }) => ...` | Iterating `ctx.event.subscribe({ types: [...] })` inside `setup(ctx)` |
| Unload cleanup | No unified teardown hook | Return `() => void \| Promise<void>` from `setup`, or call `dispose()` on registration handles |

---

## Practical Examples (v2.6.2 Style)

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

OpenCode v2 plugins don't just run on the server and in the terminal—they can also extend the OpenCode Desktop UI directly. **`v2.6` is the dividing line**: the desktop app moved from Electron + SolidJS to a Rust implementation, and the way GUI plugins are written changed wholesale with it.

### Where Did the Old Contract Go?

| Dimension | `v2.5.x` and Earlier (Removed) | `v2.6.2` (Current) |
| --- | --- | --- |
| Runtime | Electron window + SolidJS reactive environment | Psychoscript scripting runtime built into the Rust desktop app |
| Imports | `@opencode/plugin/gui`, `@opencode/plugin/gui/*` | `@opencode/plugin/gui-experimental/*` (ships only editor declarations such as `opencode.d.ts`, `types/*`, `tsconfig.json`, and `plugin.schema.json`; at runtime the host provides `@opencode/plugin` and `@opencode/ui`) |
| Plugin definition | `Plugin.define({ setup(ctx), main(ctx) })`, requiring a prebuilt CommonJS artifact | `plugin.toml` manifest + `module.exports = plugin.defineWindow(...)`, zero build step—`.js` source is loaded directly |
| Source location | `packages/plugin/src/gui/`, `packages/gui-plugins/` | `packages/desktop/plugins/` and `packages/desktop/crates/opencode-plugin-spec/` |

For old artifacts, the loader has just one thing to say: `legacy Electron .cjs GUI bundle is no longer supported; migrate to Psychoscript plugin.toml`. It only logs a warning and does not load them; server and TUI entry points keep working as usual.

### Your First Psychoscript Plugin

A plugin is just a folder: a `plugin.toml` plus one or more CommonJS `.js` files—no compilation required.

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
contract = "1.0"            # Target contract version; the v2.6.2 host implements 1.21, and 1.0 runs on every 1.x host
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

- **CommonJS only**: Use `require("./foo")` / `module.exports = ...`; don't write ESM `import` / `export`.
- **`ctx.GetService("Name")`** fetches host services (`Layout`, `Server`, `I18n`, `Store`, etc.); every `ctx.Add*` call is a contribution point that the host retracts automatically when the corresponding half unloads.
- **Render callbacks must be synchronous**: Inside `render` / `label` / `show` / `match`, only read cached data—put asynchronous work in `async` handlers or in a `task`.
- **Want type hints**: Drop a `tsconfig.json` into the plugin directory containing only `{ "extends": "@opencode/plugin/gui-experimental/tsconfig.json" }`, and `@opencode/plugin` and `@opencode/ui` will resolve to Psychoscript's declaration files.

### 19 Contribution Points and 15 Named Slots

| Contribution Point | `ctx.Add*` | Half | Purpose |
| --- | --- | --- | --- |
| `command` | `AddCommand` | window | Command-palette command, optionally with a shortcut and slash command |
| `panel` | `AddPanel` | window | Panel tab in the session sidebar |
| `setting` | `AddSetting` | window | A single settings row in Settings › Plugins |
| `settingsPage` | `AddSettingsPage` | window | A full settings page, or a section on a host settings page |
| `menuItem` | `AddMenuItem` | window | An item in a host menu |
| `menubarItem` | `AddMenubarItem` | app | An item in the app menubar |
| `linkHandler` | `AddLinkHandler` | window | Matches and opens local links |
| `titlebarItem` | `AddTitlebarItem` | window | Pill at the end of the titlebar |
| `composerPill` | `AddComposerPill` | window | Pill above the session composer |
| `codeBlock` | `AddCodeBlock` | window | Renders fenced code blocks for certain languages |
| `codeBlockAction` | `AddCodeBlockAction` | window | Button next to a code block's Copy button |
| `slot` | `AddSlot` | window | Fills one named slot in the shell |
| `theme` | `AddTheme` | window | A new color theme |
| `fileViewer` | `AddFileViewer` | window | Views files with certain extensions |
| `serverSource` | `AddServerSource` | window, app | A server source (put it in the app half so all windows share it) |
| `dialog` | `AddDialog` | window | Modal dialog, opened with `Dialog.Open` |
| `popover` | `AddPopover` | window | Popover, opened with `Popover.Open` or `ui.flyoutRow` |
| `mcpTool` | `AddMcpTool` | window, app | Adds tools to the app's built-in client MCP server |
| `window` | `AddWindow` | window | Floating or auxiliary window, managed through the `Windows` service (since contract 1.14) |

| `SlotName` | Location |
| --- | --- |
| `window.bottom` | Full-width bar below the window content and above toasts |
| `window.right` | Full-height column at the end side of the window content (since contract 1.17) |
| `window.overlay` | Full overlay covering the window shell (splash screens, HUDs, etc.; since contract 1.14) |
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

### Installing, Hot Reloading, and Debugging

| What You Want to Do | How to Do It |
| --- | --- |
| Run a local plugin folder temporarily | `opencode-desktop --plugin-dir <folder>` (can point to a single plugin or a directory holding many plugins); takes effect for that launch only, with no confirmation needed |
| Make code changes take effect immediately | Debug builds watch and reload on save by default; release builds need `--plugin-hot`: `opencode-desktop --live --plugin-dir ./plugins --plugin-hot` |
| Install as a permanent plugin | Place it in `<data>/plugins/<id>/` (`%APPDATA%\rune-opencode` on Windows, `~/Library/Application Support/rune-opencode` on macOS, XDG-compliant on Linux); or use `opencode plugin add <npm package>` to install a package that exports `./gui-experimental` |
| See where each plugin loads from and what it contributes | `opencode-desktop --plugin-index` |
| Reload or disable manually | Every plugin in **Settings › Extensions › Plugins** has a Reload button and a toggle |
| Inspect logs and evaluate expressions in a plugin's VM | Open the **Plugin Inspector**: it shows status, memory and VM metrics, Logs & Errors, and an inline JS REPL |

::: info 🤔 Where Do You Open the Plugin Inspector From?
The Inspect button sits on every plugin row in **Settings › Extensions › Plugins** and is a development-mode control: it is always shown on non-stable builds; on stable builds the Inspect button only appears after you open the debug panel via the **View › Toggle Developer Tools** menu (that menu item toggles the knobs debug panel, and the build must include the `knobs` feature). Once open, the REPL evaluates expressions inside that plugin's running VM; if the plugin isn't running, it prompts you to Reload or enable it first.
:::

::: warning ⚠️ Trust and Capabilities Are Deny-by-Default for Third-Party Plugins
Before a third-party plugin runs for the first time—whether it was installed, loaded from a package, or it overrides a built-in plugin of the same name—the desktop app asks `Enable plugin "<name>"?` and lists its source and the capabilities it requests. `capabilities = [...]` in `plugin.toml` must declare every privileged capability the plugin uses—undeclared calls fail outright—and the built-in management interfaces (`Updater`, `Plugins.UpdateAsync`, `Plugins.CheckUpdatesAsync`) are open to built-in plugins only. Whenever the plugin's files change (including a reload after you edit them), you are asked again.
:::

### How Packages Reach the Desktop: The `./gui-experimental` Entry

`v2.6.2` formally brings the GUI entry into plugin entry-point resolution. The `gui` field of `Host.Entrypoints` is now:

```ts
type GuiEntrypoint =
  | { format: "psychoscript"; manifest: string } // file URL of plugin.toml
  | { format: "legacy-cjs"; file: string }       // legacy .cjs / .js artifact, warning only
```

- **npm packages**: Declare `"./gui-experimental"` under `exports` in `package.json` and point it at `plugin.toml`. If it is declared but cannot be resolved, you get an `ignoring invalid ./gui-experimental export` warning; if it is not declared, the package is treated as having no GUI part.
- **Local directories**: Without `exports`, lookup falls back to conventional filenames in the root—`plugin.toml` first, and only then the legacy `gui-experimental.cjs` / `gui-experimental.js`.
- **GUI-only packages are still listed by the server**: Their `id` is the package name and `features.gui` is `true`, which is how the desktop app and TUI can discover their other parts.

Here is the chain by which the desktop app discovers and loads package plugins:

```text
opencode serve (local sidecar)
   │  GET /api/plugin            List plugins with features.gui === true that are active
   │  GET /api/plugin/gui?id=…   Return Plugin.GuiBundle { directory, manifest, revision, options }
   ▼
OpenCode Desktop (native build)
   │  Read plugin.toml and *.js under directory from the local disk
   └─► Ask for trust on first run, then hot-reload on save
```

Note that `directory` and `manifest` are both **absolute paths on the local machine**, so this chain only works with a local sidecar: the `wasm32` build is a no-op implementation, and when connected to a remote server the desktop app only logs an "unsupported" diagnostic—it never fetches `/api/plugin/gui` from the remote.

To explore the full OpenCode Desktop workbench and built-in browser experience, see [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app).

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| `Plugin must export a default definition with an id and an effect or setup function.` | Still using a v1 named function export, or missing `id` / `setup` | Switch to `export default Plugin.define({ id, setup })` (from `@opencode/plugin`) |
| `configured plugin path must be a directory` | Listed a single `.js`/`.ts` file path in `opencode.json`'s `plugins` | Point to the plugin's root directory, or drop the single file into `.opencode/plugins/` for auto-discovery |
| `legacy Electron .cjs GUI bundle is no longer supported` | The plugin still exports the legacy `gui-experimental.cjs` / `.js` artifact | Migrate to a Psychoscript plugin with `plugin.toml` + `defineWindow`; `opencode plugin add` prints the same hint in the terminal |
| `ignoring invalid ./gui-experimental export` | The package declares `./gui-experimental` but it cannot be resolved, or the target is neither `plugin.toml` nor `.cjs`/`.js` | Point `exports["./gui-experimental"]` at the real `plugin.toml` |
| Installed a package with a GUI part, but nothing shows up in the desktop app | The desktop app is connected to a remote server, or you are using a `wasm32` build | Package plugin GUIs load only from the local sidecar; switch back to a local server and check again |
| Passing `--plugin-hot` to the `opencode` CLI reports an unknown argument | It is not a CLI flag but a launch argument of the `opencode-desktop` binary | Use `opencode-desktop --live --plugin-dir ./plugins --plugin-hot` instead (debug builds watch and reload on save even without it) |
| Privileged calls in a GUI plugin fail outright | Third-party plugins are deny-by-default and the corresponding capability was not declared | Declare each capability under `capabilities` in `plugin.toml` |
| Local plugin edits don't take effect or fail with an `effect` instance mismatch | Bundled `effect` into the plugin artifact | List `effect` in `peerDependencies` and mark it external in your build config |
| Certain plugins are silently skipped and missing from the running list | Matched a `plugin.use` `deny` rule in `policies` (alias, URL wildcard, or unparseable spec) | Verify status with `opencode plugin list` and check the real package name or exact Git URL in your policy |
| Only one of two plugins takes effect | Both plugins declared the same `id` | Make sure every plugin's `id` is globally unique (`org.plugin-name` recommended) |
| A plugin you never added shows up inside a worktree | The worktree is nested inside the main checkout, so the main checkout's `.opencode/` is scanned as a parent directory | To use your own version in the worktree, put a plugin at the same relative path under its `.opencode/`; the main checkout's copy is then discarded automatically |
| `opencode plugin install` command not found | CLI subcommands were renamed in v2 | Use `opencode plugin add <package>` and `opencode plugin update` instead |

### Debugging Plugin Loading

Start with `opencode plugin list` to inspect active and failed plugins in the current workspace. When you need full server-side loading logs, remember that in v2.6.2 server logs require combining `--standalone` with `--print-logs`:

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
4. How to read and understand the `v2.6` Psychoscript GUI plugin model: the zero-build `plugin.toml` + `defineWindow` approach, 19 contribution points and 15 named slots, `--plugin-hot` hot reloading, Plugin Inspector debugging, and the boundary that the `./gui-experimental` entry loads only from a local sidecar

---

## Next Steps

- [5.12b Advanced Plugins](/en/5-advanced/12b-plugins-advanced) — Dive deeper into plugin domain transforms, hot reloading, and architecture design
- [5.12c Hook Tutorial](/en/5-advanced/12c-hooks) — Master the full set of v2.5.1 runtime hooks, `instructions.entry`, and `session.http.request`
- [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app) — Experience the desktop workbench and GUI plugin management

---

## Appendix: Source Reference

<details>
<summary><strong>Click to expand source locations</strong></summary>

> Target version: OpenCode `v2.6.2`

| Feature | File Path | Lines |
| --- | --- | --- |
| `plugin.use` security policy checks and `matches` logic | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/core/src/plugin/module.ts#L48-L76) | 48-76 |
| v2 plugin default-export Schema (`{ id, effect }` / `{ id, setup }`) and `LoadError` | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/core/src/plugin/module.ts#L96-L116) | 96-116 |
| Plugin loading: server entry and the `./gui-experimental` descriptor | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/core/src/plugin/module.ts#L118-L188) | 118-188 |
| `loadGui`: warning only for legacy `.cjs`, plus `plugin.toml` validation and watching | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/core/src/plugin/module.ts#L190-L251) | 190-251 |
| `loadServer` and default-export validation | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/core/src/plugin/module.ts#L253-L271) | 253-271 |
| `Npm.installs()` real installed package name and alias resolution | [`packages/util/src/npm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/util/src/npm.ts#L76-L89) | 76-89 |
| npm plugin cache directory (`<cache>/npm/`) | [`packages/util/src/npm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/util/src/npm.ts#L200-L200) | 200 |
| `plugins` config schema (string or `{ package, options }`) | [`packages/schema/src/config/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/schema/src/config/plugin.ts#L6-L14) | 6-14 |
| Legacy `plugin` to `plugins` config normalization | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/core/src/config/normalize.ts#L207-L212) | 207-212 |
| `policies` config normalization (compatible with `experimental.policies`) | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/core/src/config/normalize.ts#L449-L494) | 449-494 |
| `plugin.use` policy action definition | [`packages/schema/src/config/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/schema/src/config/policy.ts#L24-L37) | 24-37 |
| Local plugin directory scanning (`plugin/` and `plugins/`) | [`packages/core/src/plugin/source-directory.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/core/src/plugin/source-directory.ts#L7-L33) | 7-33 |
| Configured local plugins must be directories, `-target` handling, and GUI-only directories still being listed | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/core/src/config/plugin/source.ts#L118-L207) | 118-207 |
| Nested Git worktree shadowing (worktree-local plugins win) | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/core/src/config/plugin/source.ts#L209-L249) | 209-249 |
| Four-entry-point resolution and the `GuiEntrypoint` type | [`packages/plugin/src/host.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/host.ts#L14-L74) | 14-74 |
| `resolveGui` / `classifyGui` (distinguishing `plugin.toml` from legacy-cjs) | [`packages/plugin/src/host.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/host.ts#L95-L149) | 95-149 |
| `@opencode/plugin` export path manifest (including `./gui-experimental/*`) | [`packages/plugin/package.json`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/package.json#L14-L25) | 14-25 |
| What `@opencode/plugin/gui-experimental/*` is for | [`packages/plugin/README.md`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/README.md#L9-L32) | 9-32 |
| Sync source for the generated declaration files | [`packages/plugin/script/sync-gui-types.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/script/sync-gui-types.ts#L6-L10) | 6-10 |
| Promise plugin `Context` and `Plugin.define` | [`packages/plugin/src/promise/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/promise/plugin.ts#L28-L79) | 28-79 |
| Effect plugin `Context` and `Plugin.define` | [`packages/plugin/src/effect/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/plugin/src/effect/plugin.ts#L28-L77) | 28-77 |
| `opencode plugin add`: installation, entry-point detection, and the legacy GUI warning | [`packages/cli/src/commands/handlers/plugin/add.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/cli/src/commands/handlers/plugin/add.ts#L14-L68) | 14-68 |
| `writePluginConfig`: in-place replacement of an older version of the same package | [`packages/cli/src/commands/handlers/plugin/add.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/cli/src/commands/handlers/plugin/add.ts#L70-L115) | 70-115 |
| CLI `opencode plugin` subcommand definitions | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/cli/src/commands/commands.ts#L302-L348) | 302-348 |
| `--print-logs` and `--standalone` global flags | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/cli/src/commands/commands.ts#L8-L20) | 8-20 |
| Package plugin 24-hour check and update service | [`packages/core/src/plugin/update.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/core/src/plugin/update.ts#L9-L89) | 9-89 |
| Guide to writing Psychoscript plugins (structure, hot reloading, installation, trust) | [`packages/desktop/crates/opencode-plugin-spec/docs/writing-a-plugin.md`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/desktop/crates/opencode-plugin-spec/docs/writing-a-plugin.md#L1-L217) | 1-217 |
| Contribution point list (19 kinds of `ctx.Add*`) | [`packages/desktop/crates/opencode-plugin-spec/docs/api.md`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L112-L137) | 112-137 |
| `SlotName` named slots (15) | [`packages/desktop/crates/opencode-plugin-spec/docs/api.md`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L1016-L1036) | 1016-1036 |
| `plugin.toml` field reference | [`packages/desktop/crates/opencode-plugin-spec/docs/api.md`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/desktop/crates/opencode-plugin-spec/docs/api.md#L5376-L5403) | 5376-5403 |
| `defineWindow` / `defineApp` and `PluginLibrary` | [`packages/desktop/plugins/opencode.d.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/desktop/plugins/opencode.d.ts#L11615-L11623) | 11615-11623 |
| `Add*` methods on `WindowContext` | [`packages/desktop/plugins/opencode.d.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/desktop/plugins/opencode.d.ts#L11112-L11284) | 11112-11284 |
| `Plugin.GuiBundle` and `Plugin.Features` | [`packages/schema/src/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/schema/src/plugin.ts#L24-L44) | 24-44 |
| `GET /api/plugin/gui` endpoint definition | [`packages/protocol/src/groups/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/protocol/src/groups/plugin.ts#L23-L41) | 23-41 |
| Desktop: package GUI plugins are discovered only from the local sidecar | [`packages/desktop/apps/desktop/src/plugin_host/runtime/sidecar.rs`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/desktop/apps/desktop/src/plugin_host/runtime/sidecar.rs#L1-L16) | 1-16 |
| Desktop: `/api/plugin/gui` is not fetched from remote servers | [`packages/desktop/apps/desktop/src/plugin_host/runtime/sidecar.rs`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/desktop/apps/desktop/src/plugin_host/runtime/sidecar.rs#L283-L312) | 283-312 |
| Desktop: reading the local plugin directory via `/api/plugin/gui` | [`packages/desktop/apps/desktop/src/plugin_host/runtime/sidecar/fetch.rs`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/desktop/apps/desktop/src/plugin_host/runtime/sidecar/fetch.rs#L155-L245) | 155-245 |
| Desktop `--plugin-hot` hot-reload switch | [`packages/desktop/apps/desktop/src/plugin_host/runtime/boot.rs`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/desktop/apps/desktop/src/plugin_host/runtime/boot.rs#L760-L764) | 760-764 |
| Desktop hot-reload launch-argument example | [`packages/desktop/docs/fast-builds.md`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/desktop/docs/fast-builds.md#L9-L18) | 9-18 |
| Reload button, toggle, and Inspect button in Settings › Extensions › Plugins | [`packages/desktop/apps/desktop/src/plugin_host/ui/view.rs`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/desktop/apps/desktop/src/plugin_host/ui/view.rs#L176-L237) | 176-237 |
| The Inspect button is shown only in development mode (stable builds need the debug panel first) | [`packages/desktop/apps/desktop/src/plugin_host/ui/view.rs`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/desktop/apps/desktop/src/plugin_host/ui/view.rs#L12-L23) | 12-23 |
| Plugin Inspector and the inline JS REPL | [`packages/desktop/apps/desktop/src/plugin_host/ui/inspector.rs`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/desktop/apps/desktop/src/plugin_host/ui/inspector.rs#L1-L99) | 1-99 |
| View › Toggle Developer Tools menu item | [`packages/desktop/apps/desktop/src/shell/menus/menubar.rs`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/desktop/apps/desktop/src/shell/menus/menubar.rs#L305-L321) | 305-321 |
| That menu item toggles the debug panel | [`packages/desktop/apps/desktop/src/shell/menus/app_menu.rs`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/desktop/apps/desktop/src/shell/menus/app_menu.rs#L398-L400) | 398-400 |
| Desktop built-in `Plugins` service (checking for and installing package plugin updates) | [`packages/desktop/apps/desktop/src/plugin_host/services/plugins.rs`](https://github.com/anomalyco/opencode/blob/v2.6.2/packages/desktop/apps/desktop/src/plugin_host/services/plugins.rs#L51-L83) | 51-83 |

**Key Constants and Functions**:
- `PluginModule.make()`: Enforces `plugin.use` policy checks and loads server/GUI plugins
- `Npm.installs(pkg)`: Uses `npm-package-arg` to resolve the real installed package name, local path, or canonical Git/URL source
- `Plugin.define()`: Builds a v2-compliant Promise / Effect plugin definition object
- `Host.resolve(target)`: Resolves the four entry kinds `server` / `tui` / `rpc` / `gui`; `gui` is `{ format: "psychoscript", manifest }` or `{ format: "legacy-cjs", file }`
- `plugin.defineWindow` / `plugin.defineApp`: Define the window half and app half of a Psychoscript GUI plugin
- `PluginUpdate.interval = 24 * 60 * 60 * 1_000`: Default package plugin update-check interval (24 hours)

</details>
