---
title: "5.12a Plugin Basics"
subtitle: "OpenCode v2 Plugin Contract, Security Policies, and Desktop Extensions"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.12a"
duration: "25 minutes"
practice: "25 minutes"
level: "Advanced"
description: "Learn OpenCode v2.5.1 plugins: { id, setup } / { id, effect } contracts, npm & local config, strict v2.5.0 plugin.use policies, and Desktop GUI plugins."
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
     data-zoom-src="/images/5-advanced/plugins-basics-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

::: warning ⚠️ OpenCode v2 Breaking Changes
This lesson is pinned strictly to OpenCode **`v2.5.1`** source code. If you are upgrading from `v1.x`, pay attention to two core changes:
1. **Legacy v1 plugins no longer run as-is**: The v1 `@opencode-ai/plugin` named-function export (returning a `{ event, "tool.execute.before" }` hooks object) fails validation in the v2 loader and must be migrated to v2's `export default Plugin.define({ id, setup })` (or `{ id, effect }`) contract.
2. **Updated config field and CLI commands**: The native v2 configuration field is `plugins` (supporting `{ package, options }` objects and `-<target>` disables, while the legacy `plugin` field is still auto-normalized for compatibility). CLI management commands are `opencode plugin add / list / check / update / remove`.
:::

## What You'll Learn

- Install and manage plugins via `opencode.json`'s `plugins` field, CLI commands, and local plugin directories
- Write your first plugin following the OpenCode v2 contract (`{ id, setup }` or `{ id, effect }`), and know how to migrate legacy v1 plugins
- Understand the tightened `v2.5.0` `plugin.use` security policy and build bypass-proof team or enterprise plugin allowlists
- Get to know Desktop GUI Plugins (`@opencode/plugin/gui`) and one-click update checks in Desktop `Settings › Extensions`
- Diagnose plugin loading failures using `opencode plugin list` and `--standalone --print-logs`

---

## What Are Plugins?

In OpenCode v2, plugins aren't just for community extensions—**OpenCode's own tools, commands, model catalog, and policy engine are also organized as built-in plugins**. A complete plugin package can expose up to four entry points as needed:

- **Server plugin** (`./server` or root `.`): Registers custom tools, commands, model/provider transforms, and runtime hooks
- **TUI plugin** (`./tui`, built with `@opencode/plugin/tui`): Extends terminal interface interactions
- **RPC contract** (`./rpc`, built with `@opencode/plugin/rpc`): Establishes strongly typed communication between server and UI
- **Desktop GUI plugin** (`./gui-experimental`, built with `@opencode/plugin/gui`): Extends desktop windows and Electron main-process capabilities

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

Declare package specs under **`plugins`** in `opencode.json`. Entries can be plain strings, `{ package, options }` objects, or `-`-prefixed entries that disable inherited or auto-discovered plugins:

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

When an npm or Git package plugin is installed for the first time, OpenCode caches the package and its dependencies under the `npm/` subdirectory of its cache folder (for example, `~/.cache/opencode/npm/` by default). Version-pinned packages never upgrade silently on their own—you can check and upgrade them explicitly anytime via `opencode plugin check` / `opencode plugin update` or Desktop Settings.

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
When explicitly listing a local plugin in `opencode.json`'s `plugins` array, **the path must point to a plugin directory—not directly to a single `.js` or `.ts` file**. If the loader encounters a file path, it logs the warning `"configured plugin path must be a directory"` and skips loading it.

Entry-point resolution inside the directory (`Host.resolve`):
- If the directory contains a `package.json` declaring `name` and `exports`, OpenCode resolves the server entry from `./server` (preferred) or `.`, and resolves the remaining targets from `./tui`, `./rpc`, and `./gui-experimental`.
- Without `exports`, OpenCode falls back to conventional filenames in the directory root (such as `server.ts` / `index.ts`, `tui.ts`, `rpc.ts`, and `gui-experimental.cjs`).
:::

| ❌ Incorrect (Legacy v1 Habit) | ✅ Correct (`v2.5.1`) |
| --- | --- |
| `"/home/user/my-plugin/dist/index.js"` | `"/home/user/my-plugin"` (directory containing `package.json` or `index.js`) |
| `"./plugins/my-plugin.ts"` (inside the `plugins` array) | Place in `.opencode/plugins/my-plugin.ts` for auto-discovery, or put inside a directory and reference `"./my-plugin"` |

---

## Loading Order and Deduplication

`PluginSupervisor` activates plugins in three fixed phases:

1. **Built-in pre plugins (`pre`)**: Core foundations including agents, commands, skills, providers, and built-in tools
2. **External plugins**: Scans global and project plugin directories (`plugin/`, `plugins/`) first, then applies `plugins` arrays in config document order (so an explicit `"-id"` entry can disable an auto-discovered plugin, though it cannot disable protected policy enforcers or the official Console connector plugin)
3. **Built-in post plugins (`post`)**: Config watchers, dynamic provider loaders, and security policy enforcement (`ConfigPolicyPlugin`)

**Deduplication rules**:
- Plugins are uniquely identified by their declared **`id`**. If a later plugin collides with an already active `id`, OpenCode keeps the first instance and marks the duplicate as failed—preventing double activation from taking down built-in plugins.
- Local directory plugins enable file watching and automatically hot-reload when you save changes.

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

### Overview of `ctx` (`Plugin.Context`)

The context passed to `setup(ctx)` is organized into clean domain namespaces:

| Domain / Property | Purpose |
| --- | --- |
| `ctx.location` / `ctx.app` / `ctx.options` | Current working directory / workspace / project metadata, app metadata, and `options` passed to this plugin from config |
| `ctx.event` | `subscribe({ types? })` to consume the public server event stream (`AsyncIterable`) |
| `ctx.session` | Session CRUD, prompt/synthetic messages, dynamic `instructions.entry.*`, and `hook(...)` for session-level hooks |
| `ctx.tool` | `transform` to register/modify tools, `reload`, `list`, and `hook("execute.before" \| "execute.after", ...)` |
| `ctx.permission` | `hook("evaluate", ...)` to influence permission decisions, `assert` to enforce checks, and `list` / `get` / `reply` |
| `ctx.shell` | `hook("create.before", ...)` to rewrite command, working directory, timeout, or environment variables before spawning a shell |
| `ctx.agent` / `ctx.command` / `ctx.skill` / `ctx.mcp` / `ctx.model` / `ctx.provider` | Read, `transform`, and `reload` each domain's registry |
| `ctx.storage` | Persistent key-value store scoped to the current plugin `id` (`get` / `set` / `remove` / `scan`) |
| `ctx.rpc` / `ctx.worktree` / `ctx.vcs` / `ctx.websearch` | Portable RPC registration/invocation, Git worktree, and VCS extensions |
| `ctx.experimental` | Experimental APIs: `generate` (without `video`), `artifact`, `automation`, `push`, and `terminal` |

### Legacy v1 Plugin → v2 Contract Migration Quick Reference

| Dimension | Legacy v1 Style (No Longer Valid) | `v2.5.1` Style |
| --- | --- | --- |
| Package | `@opencode-ai/plugin` | `@opencode/plugin` (or `@opencode/plugin/effect`) |
| Export shape | Named async function returning a hooks dictionary | Must use `export default Plugin.define({ id, setup })` or `{ id, effect }` |
| Extra named exports | Crashed with `fn is not a function` | Helper exports are allowed (the loader validates `default` only) |
| Registering hooks | Returning `"tool.execute.before": fn` in the hooks object | Calling `await ctx.tool.hook("execute.before", fn)` inside `setup(ctx)` |
| Subscribing to events | Returning `event: async ({ event }) => ...` | Iterating `ctx.event.subscribe({ types: [...] })` inside `setup(ctx)` |
| Unload cleanup | No unified teardown hook | Return `() => void \| Promise<void>` from `setup`, or call `dispose()` on registration handles |

---

## Practical Examples (`v2.5.1` Style)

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
        throw new Error(`Security policy: reading sensitive file is prohibited (${target})`)
      }
    })
  },
})
```

---

## `v2.5.0` Security Hardening: Mastering `plugin.use` Policies

In team and enterprise environments, asking engineers "please only install approved plugins" isn't enough. OpenCode lets you govern which plugins may load using `action: "plugin.use"` rules inside **`policies`** (also compatible with legacy `experimental.policies`) and enterprise-managed policies. Rules evaluate on a **last-match-wins (`findLast`)** basis, and system/organization policies take precedence over repository configs—a project's `opencode.json` cannot re-enable a plugin blocked by the organization.

In **`v2.5.0`**, OpenCode closed a set of real-world bypass vectors against `plugin.use` (see `packages/core/src/plugin/module.ts` and `packages/util/src/npm.ts`). Master these **4 ironclad rules** to write policies that hold up in production:

1. **Validated against the real npm package name, normalized path, or canonical Git/URL source**
   - Local absolute paths are normalized with `path.resolve()` first to neutralize `..` traversal (for example, `/opt/plugins/../../tmp/evil` resolves to `/tmp/evil` before matching).
   - Non-absolute specs are parsed by `Npm.installs()` (powered by `npm-package-arg`) to extract the real installation target: a standard package `@acme/approved@1.2.3` resolves to `@acme/approved`; local `file:/tmp/evil` resolves to its real path; Git/URL specs keep npm's protocol-prefixed canonical form (such as `git+https://github.com/acme/repo.git` or `github:acme/repo`).
2. **npm aliases are checked by real target package name—no wrapper spoofing**
   - For alias specs like `@acme/approved@npm:evil-pkg` or `my-alias@npm:opencode-acme-cli`, the policy engine unwraps the actual target after `npm:` (`evil-pkg` / `opencode-acme-cli`) before checking policies. If the underlying package isn't allowlisted—or matches a `deny` rule—it is blocked immediately.
3. **Under `deny *`, wildcard `allow` rules no longer match Git / URL sources**
   - For protocol-prefixed (`:`) non-local Git/URL specs, **any `allow` pattern containing `*` or `?` wildcards (other than a bare `*`) will never match**—because URL wildcards are notoriously easy to bypass via subdomains or crafted paths.
   - Writing `allow: "git+https://*.corp.com/*"` or `allow: "git+https://github.com/acme/rep?.git"` after `deny *` has **no effect**. To permit a Git/URL plugin, you must specify the **exact full source URL**.
   - Meanwhile, `deny` rules match against both the resolved canonical target and the raw configured spec, so blocklisting raw URLs continues to work as expected.
4. **Whenever any `plugin.use` `deny` rule exists, unparseable specs are always blocked**
   - If a plugin spec cannot even be parsed by `npm-package-arg` (for instance, `@acme/approved@bad tag`), `Npm.installs()` returns `undefined`. As long as the policy list contains at least one rule with `action: "plugin.use"` and `effect: "deny"`, OpenCode unconditionally rejects the plugin (`{ blocked: true }`).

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

Here is how this allowlist evaluates concrete plugin specs:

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

## Desktop Extensions: Desktop GUI Plugins and One-Click Update Checks

OpenCode v2 plugins extend not only the server and terminal, but also the OpenCode Desktop UI directly:

- **Desktop GUI Plugins (`@opencode/plugin/gui`)**: A plugin can export a desktop extension through `./gui-experimental` (a prebuilt CommonJS bundle) using `Plugin.define({ setup(ctx), main(ctx) })` from `@opencode/plugin/gui`. `setup(ctx)` registers commands, sidebar panels, and settings pages inside the Solid reactive desktop window, while `main(ctx)` registers background services and persistent storage in the Electron main process. Keep in mind that `setup(ctx)` **must be synchronous** and return an optional cleanup function—never mark it `async`; place asynchronous work in `main(ctx)` or reactive primitives instead.
- **One-Click Update Checks in `Settings › Extensions`**: Open **Settings › Extensions › Plugins** in OpenCode Desktop to view both server plugins and local GUI plugins in one list. Whenever any npm/Git package plugins are installed, a **Check for updates** button appears in the top-right corner so you can inspect and upgrade plugins immediately (in addition to the automatic 24-hour background check cycle).

To explore the full OpenCode Desktop workbench, built-in browser, and GUI plugin experience, see [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app).

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| `Plugin must export a default definition with an id and an effect or setup function.` | Still using a v1 named function export, or missing `id` / `setup` | Switch to `export default Plugin.define({ id, setup })` from `@opencode/plugin` |
| `configured plugin path must be a directory` | Listed a single `.js` / `.ts` file inside `opencode.json`'s `plugins` array | Point to the plugin's root directory, or place the single file in `.opencode/plugins/` for auto-discovery |
| Local plugin edits don't take effect or fail with an `effect` instance mismatch | Bundled `effect` into the plugin artifact | List `effect` in `peerDependencies` and mark it external in your bundler config |
| Certain plugins are silently skipped and absent from the active list | Blocked by a `plugin.use` `deny` rule in `policies` (alias, URL wildcard, or unparseable spec) | Inspect status with `opencode plugin list` and verify the real package name or exact Git URL in your policy |
| Only one of two plugins activates | Both plugins declared the same `id` | Give every plugin a globally unique `id` (recommended format: `org.plugin-name`) |
| `opencode plugin install` command not found | CLI subcommands were renamed in v2 | Use `opencode plugin add <package>` and `opencode plugin update` instead |

### Debugging Plugin Loading

Start with `opencode plugin list` to inspect active and failed plugins in the current workspace. When you need full server-side loading logs, remember that in `v2.5.1` server logs require combining `--standalone` and `--print-logs`:

```bash
# View plugin status (including failure reasons and reference numbers)
opencode plugin list

# Run an ephemeral standalone server with full logs to diagnose plugin issues
opencode run "test" --standalone --print-logs 2>&1 | grep -i plugin
```

---

## Lesson Summary

You learned:

1. How to install and manage plugins via `opencode.json`'s `plugins` field, auto-discovery directories (`plugin/`, `plugins/`), and the `opencode plugin` CLI
2. How to write plugins under the OpenCode v2 contract (`export default Plugin.define({ id, setup })` or `{ id, effect }`) and migrate legacy v1 plugins
3. The 4 ironclad rules of `v2.5.0`'s hardened `plugin.use` security policy that block alias spoofing, path traversal, and URL wildcard bypasses
4. How Desktop GUI Plugins (`@opencode/plugin/gui`) and one-click update checks in `Settings › Extensions` work

---

## Next Steps

- [5.12b Advanced Plugins](/en/5-advanced/12b-plugins-advanced) — Dive deeper into domain transforms, hot reloading, and plugin architecture
- [5.12c Hook Tutorial](/en/5-advanced/12c-hooks) — Master every `v2.5.1` runtime hook, `instructions.entry`, and `session.http.request`
- [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app) — Experience the desktop workbench and GUI plugin management

---

## Appendix: Source Reference

<details>
<summary><strong>Click to expand source locations</strong></summary>

> Target version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| `plugin.use` security policy checks and `matches` logic | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/module.ts#L47-L75) | 47-75 |
| v2 plugin default-export Schema (`{ id, effect }` / `{ id, setup }`) | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/module.ts#L97-L110) | 97-110 |
| Server plugin and `./gui-experimental` loading logic | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/module.ts#L117-L202) | 117-202 |
| `Npm.installs()` real package name and alias resolution | [`packages/util/src/npm.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/npm.ts#L71-L89) | 71-89 |
| npm plugin cache directory (`<cache>/npm/`) | [`packages/util/src/npm.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/npm.ts#L200-L200) | 200 |
| `plugins` config schema (string or `{ package, options }`) | [`packages/schema/src/config/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/plugin.ts#L6-L14) | 6-14 |
| Legacy `plugin` to `plugins` config normalization | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L207-L212) | 207-212 |
| `policies` config normalization (compatible with `experimental.policies`) | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L449-L494) | 449-494 |
| `plugin.use` policy action definition | [`packages/schema/src/config/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/policy.ts#L21-L43) | 21-43 |
| Local plugin directory scanning (`plugin/` and `plugins/`) | [`packages/core/src/plugin/source-directory.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/source-directory.ts#L7-L33) | 7-33 |
| Directory-only check for configured local plugins and `-target` parsing | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/source.ts#L117-L161) | 117-161 |
| Four plugin entry-point resolvers (`server` / `tui` / `rpc` / `gui-experimental`) | [`packages/plugin/src/host.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/host.ts#L13-L65) | 13-65 |
| `@opencode/plugin` export path manifest | [`packages/plugin/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/package.json#L15-L32) | 15-32 |
| Promise plugin `Context` and `Plugin.define` | [`packages/plugin/src/promise/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/plugin.ts#L28-L76) | 28-76 |
| Effect plugin `Context` and `Plugin.define` | [`packages/plugin/src/effect/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/effect/plugin.ts#L28-L74) | 28-74 |
| Desktop GUI plugin `Plugin.define` (`setup` / `main`) | [`packages/plugin/src/gui/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/gui/plugin.ts#L26-L103) | 26-103 |
| `Settings › Extensions › Plugins` Check for updates button | [`packages/app/src/settings/providers/extensions.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/providers/extensions.tsx#L338-L362) | 338-362 |
| Package plugin 24-hour check and update service | [`packages/core/src/plugin/update.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/update.ts#L9-L86) | 9-86 |
| CLI `opencode plugin` subcommand definitions | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L302-L348) | 302-348 |

**Key Constants and Functions**:
- `PluginModule.make()`: Enforces `plugin.use` policy checks and loads server/GUI plugins
- `Npm.installs(pkg)`: Uses `npm-package-arg` to resolve the real installed package name, local path, or canonical Git/URL source
- `Plugin.define()`: Builds a v2-compliant Promise, Effect, or GUI plugin definition object
- `PluginUpdate.interval = 24 * 60 * 60 * 1_000`: Default package plugin update-check interval (24 hours)

</details>
