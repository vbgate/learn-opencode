---
title: "LSP & Code Intelligence: v2.5.1 Status & Alternatives | OpenCode Tutorial"
subtitle: "LSP Code Intelligence"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.19"
duration: "22 minutes"
practice: "15 minutes"
level: "Advanced"
description: "Learn OpenCode v2.5.1 LSP status: no built-in language servers, lsp tool, or diagnostics; legacy lsp config and env vars; typecheck, lint, LSP MCP, IDE and ACP."
tags:
  - "LSP"
  - "Language Server"
  - "Code Intelligence"
  - "Symbol Navigation"
prerequisite:
  - "5.1a Configuration Basics"
---

# LSP & Code Intelligence

> Aligned with OpenCode `v2.5.1`: v2 does not run built-in language servers, provides no `lsp` tool, and produces no LSP diagnostics. This lesson first clarifies what is gone and how legacy configuration behaves, then gives you three practical ways to bring code intelligence back.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/lsp-notes.mini.webp" 
     alt="5.19 LSP Server Study Notes" 
     data-zoom-src="/images/5-advanced/lsp-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

::: info 🎯 Lesson Objectives
- Explain what v1 LSP features are gone in `v2.5.1` and what still remains
- Tell whether leftover `lsp` config entries and environment variables are silently ignored or trigger a warning in v2
- Use your project's own typecheck and lint commands so the AI catches its own mistakes after editing code
- Connect an LSP MCP server—or work inside your editor via ACP—when you need go-to-definition and find-references
:::

---

## Quick Summary: Where v1 LSP Went in v2.5.1

| v1 Behavior / Config | v2.5.1 Status | What to Do Now |
| --- | --- | --- |
| 30+ built-in language servers launched automatically by file extension | Gone; v2 does not launch any language servers | Use your project's own lint, typecheck, or compile commands |
| 9 operations on the `lsp` tool (go to definition, find references, etc.) | No `lsp` tool | Connect an LSP MCP server, or navigate symbols in your editor |
| Automatic LSP diagnostics returned after writing a file | Only runs configured formatters after writes | Instruct the AI in `AGENTS.md` to run typecheck after edits |
| `"lsp": { ... }` configuration | Still accepted and preserved, with no runtime effect | Keeping it causes no error; removing it changes nothing |
| `OPENCODE_DISABLE_LSP_DOWNLOAD` | No longer read | No replacement, and no longer needed |
| `OPENCODE_EXPERIMENTAL_LSP_TY`, `OPENCODE_EXPERIMENTAL_LSP_TOOL` | No longer read | No replacement |
| `lsp` permission action | Not a v2 permission action | Rules are preserved without error, but never match any tool |
| `opencode debug lsp` | Subcommand removed | `opencode debug` now only has `agents`, `config`, `heap-dump`, and `paths` |
| Desktop Settings → LSPs page | Still present, displays config only | Showing "Enabled in config" does not mean a server is running |

---

## Your Current Challenges

- You followed an older tutorial and configured `lsp` in `opencode.json`, yet the AI still can't spot type errors after editing code
- You ask the AI to "find all references to this function," and it falls back to `grep`, pulling in unrelated variables with the same name
- After upgrading to v2, `opencode debug lsp` no longer works, leaving you unsure whether LSP is broken

---

## Why LSP Works Differently in v2

Bottom line: your config isn't broken, and you didn't miss a switch. OpenCode `v2.5.1` has no LSP runtime in core, so there is no way to enable built-in LSP.

Three things you can verify in the source code:

1. **No runtime.** `packages/core/src` in `v2.5.1` has no `lsp` directory, and the built-in tool list has no `lsp` tool. The legacy v1 core package was deleted outright and split into independent packages.
2. **Hooks are in place, waiting for the runtime.** The `edit` tool, the `write` tool, and the file-mutation module each leave a one-line TODO reading: *"Add LSP notification and diagnostics after LSP runtime exists"*. Right now, writing a file only runs formatters.
3. **Official position.** The migration guide states it plainly: v2 accepts and preserves `lsp` configuration, but does not run language servers, expose LSP tools, or generate LSP diagnostics; workflows that relied on them should switch to your project's own lint, typecheck, or compile commands.

The commit history matches this timeline: after the v2 rewrite, the TUI's LSP panel was removed on 2026-07-31, and the LSP section in Desktop session details was removed on 2026-11-03.

The source only carries TODOs, and there is no commitment as to when an LSP runtime will come back. Don't build your workflow around it—use the alternatives below instead.

---

## What LSP Is and What It Did for AI in v1

::: info 🤔 What Is LSP?
LSP (Language Server Protocol) is a standard protocol created by Microsoft for communication between editors and language servers. Features like "Go to Definition" and "Find References" in VS Code are powered by LSP under the hood.

OpenCode v1 ran language servers itself so the AI could directly ask where a symbol was defined, what referenced it, and what its type was.
:::

### LSP vs. Plain-Text Search

| Dimension | Plain-Text Search (`grep`) | LSP Code Intelligence |
| --- | --- | --- |
| Search method | String matching | Semantic symbol matching |
| Accuracy | False positives on same-name identifiers | Exact locations |
| Scope | Unaware of scope and imports | Understands scope and import graphs |
| Type info | None | Full type signatures |

This table explains both symptoms you see in v2. Finding references feels coarser because semantic matching is missing; meanwhile, type errors can be recovered with a typechecker because the compiler already has full type information.

### What Replaces the 9 v1 LSP Operations

::: details Reference mapping for the 9 legacy v1 LSP operations

| v1 Operation | Purpose | v2.5.1 Equivalent |
| --- | --- | --- |
| `goToDefinition` | Jump to symbol definition | Jump in your editor, or use an LSP MCP server's `definition` tool |
| `findReferences` | Find all symbol references | Find references in your editor, or use an LSP MCP server's `references` tool; otherwise `grep` for the symbol name |
| `hover` | View type signature and docs | Hover in your editor, or use an LSP MCP server's `hover` tool |
| `documentSymbol` | List symbols in a file | Have the AI `read` the file and summarize its structure |
| `workspaceSymbol` | Search symbols across the project | Combine `grep` and `glob` |
| `goToImplementation` | Jump to interface implementations | Jump in your editor, or use an LSP MCP server's `references` tool |
| `prepareCallHierarchy` | Prepare call hierarchy | Search function names with `grep` (text-level only) |
| `incomingCalls` | Find callers of a function | Same as above |
| `outgoingCalls` | Find functions called by a function | Same as above |

Diagnostics were never part of those 9 operations—v1 attached them automatically after file writes. In v2, replace them with typecheck, lint, or compile commands (see Alternative 1 below).

:::

---

## What Happens to Legacy Config in v2.5.1

| What You Left Behind | v2.5.1 Behavior | Warning Logged? |
| --- | --- | --- |
| `"lsp": false` or `"lsp": true` | Preserved as-is | No |
| Valid entries such as `"lsp": { "typescript": { "disabled": true } }` | Preserved as-is | No |
| Custom server entries with `command`, `extensions`, `env`, `initialization` | Preserved if well-formed | No |
| Malformed entries (e.g., `command` as a string instead of a string array) | That entry is skipped; other config loads normally | Yes (`WARN` level) |

Key details:

- **Valid config is completely silent.** It neither errors out nor counts as an unsupported field—it is parsed, carried forward as-is, and never consumed by anything at runtime.
- **Malformed entries are skipped with a warning.** The log records a `WARN` entry: `configuration normalization diagnostic`, with `kind` set to `invalid`, `action` set to `skipped malformed recognized value`, and `path` pointing to `$.lsp.<name>`.
- **The schema still exists.** `lsp` accepts either a `boolean` or a map from server name to `{ disabled: true }` or `{ command, extensions?, disabled?, env?, initialization? }`.
- **The `lsp` permission action matches nothing.** Any rule targeting `lsp` is kept untouched, and the official permissions documentation explicitly notes that `lsp` is not a v2 permission action.
- **Desktop's LSPs page only reads config.** Under Project Settings → Extensions → LSPs, the status labels read "Enabled in config" and "Disabled in config"—reflecting configuration state, not a live server process.

Leaving old `lsp` config around won't break anything, but it can mislead teammates into thinking LSP is active. For clarity, either delete it or add a comment noting that it has no effect in v2.

---

<AdInArticle />

---

## Alternative 1: typecheck + lint

This is the path recommended by the official migration guide: replace LSP-dependent workflows with your project's own lint, typecheck, or build commands. Note that the command-execution tool was renamed from `bash` in v1 to `shell` in v2.

### Follow Along

**Step 1: Confirm your project has ready-to-run check scripts**

**Why**: The AI runs existing scripts from `package.json` or `Makefile`, so you don't have to teach it any toolchain flags.

```json
{
  "scripts": {
    "typecheck": "tsc --noEmit",
    "lint": "eslint ."
  }
}
```

**Step 2: Specify in `AGENTS.md` when to run them**

**Why**: Because v2 no longer runs automatic diagnostics after writing files, you need to tell the AI when to check. The official `AGENTS.md` docs use this exact pattern.

```md
# Project Conventions

- After editing TypeScript files, run `npm run typecheck` and fix any errors until it passes.
- Run `npm run lint` before committing.
```

**Step 3: Have the AI edit code and verify it runs the check**

```
You: Update formatDate in src/utils/date.ts to accept a timezone parameter
```

**You should see**: After modifying the file with `edit` or `write`, the AI invokes `shell` to run `npm run typecheck`, fixes any reported errors, and repeats until the check passes.

You can also ask for it directly:

```
You: Run typecheck and fix all errors
```

### Common Check Commands for Other Languages

These are standard toolchain commands for reference—use whatever scripts your project actually defines.

| Language | Check Commands |
| --- | --- |
| TypeScript / JavaScript | `tsc --noEmit`, `eslint .` |
| Python | `pyright`, `mypy .` |
| Go | `go build ./...`, `go vet ./...` |
| Rust | `cargo check` |
| Java (Maven) | `mvn -q compile` |

### Permissions

- The permission action for `shell` is `shell`, and its resource is the command string itself.
- Every Agent's default rule is `{ "action": "*", "resource": "*", "effect": "allow" }`, so running typecheck won't prompt for approval by default.
- If you set `shell` to `ask`, you can allowlist your check commands specifically. Rules are evaluated in order and the last match wins:

```jsonc
{
  "permissions": [
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "npm run typecheck *", "effect": "allow" },
    { "action": "shell", "resource": "npm run lint *", "effect": "allow" }
  ]
}
```

### Limits of This Approach

Typecheck and lint answer *"what's broken?"*, not *"where is this function defined?"* or *"what calls it?"*. For semantic navigation, see Alternatives 2 and 3.

---

## Alternative 2: LSP MCP Server

OpenCode doesn't run language servers itself, but it can connect to MCP servers. Community projects wrap a language server as MCP tools, giving the AI semantic go-to-definition and find-references again.

::: info 🤔 Good to Know First
MCP (Model Context Protocol) is a standard protocol for connecting external tools to AI assistants. OpenCode connects to MCP servers via `mcp.servers` in `opencode.json`, exposing their tools to the AI. See [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics) for an introduction.
:::

Take the open-source `mcp-language-server` project as an example. It launches a stdio language server and exposes six tools: `definition`, `references`, `diagnostics`, `hover`, `rename_symbol`, and `edit_file`. Note that this is a third-party project—described by its author as beta—not a built-in OpenCode feature.

**Step 1: Install the bridge and the language server**

```bash
# The bridge requires Go
go install github.com/isaacphi/mcp-language-server@latest

# Example for TypeScript: install the language server yourself
npm install -g typescript typescript-language-server
```

**Step 2: Register it in `opencode.json`**

**Why**: `--workspace` requires your project's absolute path, which is cleaner to manage in config than on the command line.

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "lsp-typescript": {
        "type": "local",
        "command": [
          "mcp-language-server",
          "--workspace", "/abs/path/to/your/project",
          "--lsp", "typescript-language-server",
          "--", "--stdio"
        ]
      }
    }
  }
}
```

Arguments after `--` are passed straight through to the language server.

**You should see**: After saving the config, OpenCode connects to the server automatically, giving the AI tools like `definition`, `references`, and `diagnostics`. Ask it to *"use LSP to find everywhere formatDate is referenced"*, and it will call `references` instead of falling back to `grep`.

By default, MCP tools are called through Code Mode's `execute`. To expose them directly in the model's tool list, add `"codemode": false` to the server entry.

### Permissions

MCP tool permission actions follow the `<server-name>_<tool-name>` naming pattern with resource `*`—for example, `lsp-typescript_rename_symbol`. Because renames and bulk edits modify files directly inside the MCP server process, OpenCode gates them solely through that permission rule. If you don't want the AI to use them, deny them:

```jsonc
{
  "permissions": [
    { "action": "lsp-typescript_rename_symbol", "resource": "*", "effect": "deny" },
    { "action": "lsp-typescript_edit_file", "resource": "*", "effect": "deny" }
  ]
}
```

### Caveats

- Each instance handles one language server and one workspace—add separate entries for multi-language repositories.
- MCP tool definitions consume model context, so only attach servers you actually use.
- To inspect diagnostics after an edit, ask the AI to run `diagnostics`.

---

## Alternative 3: Your Editor + ACP

The fastest place for go-to-definition and find-references is still your editor. In `v2.5.1`, `opencode acp` launches OpenCode as an ACP (Agent Client Protocol) agent so editors like Zed can drive it directly.

```text
Editor (built-in language servers: go-to-definition, references, diagnostics)
              ↕  ACP
opencode acp (edit code, run commands, invoke tools)
```

- On the editor side, go-to-definition and find-references come from the editor's own language servers and are completely unaffected by v2 removing built-in LSP.
- On the OpenCode side, there is still no built-in LSP, so post-edit checks continue to rely on Alternative 1.
- For Zed setup and the full ACP capability list, see [5.8b ACP Protocol](/en/5-advanced/08b-acp). For VS Code and other editors, see [5.8a VS Code Extension](/en/5-advanced/08a-ide-vscode).

---

## How to Choose Between the Three

| What You Need | Best Option |
| --- | --- |
| Automatically catch type and lint errors after edits | Alternative 1—lowest overhead, officially recommended |
| Let the AI perform semantic find-references and go-to-definition | Alternative 2—connect an LSP MCP server |
| Navigate symbols yourself while the AI edits code | Alternative 3—use ACP inside your editor |

These three options complement each other. A common setup is Alternative 1 as your baseline, adding Alternative 2 or 3 as needed.

---

## Checkpoint ✅

- [ ] Know that `v2.5.1` does not run language servers and provides no `lsp` tool or LSP diagnostics
- [ ] Know that valid `lsp` config is preserved silently, while malformed entries log a `WARN` diagnostic
- [ ] Know that `OPENCODE_DISABLE_LSP_DOWNLOAD` and `OPENCODE_EXPERIMENTAL_LSP_TY` are no longer read
- [ ] Added a "run typecheck after edits" instruction to `AGENTS.md` and watched the AI follow it
- [ ] Know both options for semantic find-references: an LSP MCP server or your editor

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Configured `lsp`, but AI behavior didn't change at all | v2 does not run language servers | Remove the config and use typecheck and lint instead |
| Log shows `configuration normalization diagnostic` with `path` under `$.lsp` | An LSP entry is malformed (e.g., `command` is not a string array) | Fix or delete that entry |
| Set `OPENCODE_DISABLE_LSP_DOWNLOAD=true` with no effect | `v2.5.1` does not read this variable | Delete it—no replacement is needed |
| `opencode debug lsp` doesn't exist | `debug` only has 4 subcommands now | See [5.22 Debugging & Diagnostics](/en/5-advanced/22-debugging) for troubleshooting |
| Added an `lsp` permission rule, but nothing matches | `lsp` is not a v2 permission action | Delete it and use `shell` rules to control check commands |
| Desktop's LSPs page shows `Enabled in config` | That page only reads your config file | It does not mean a language server is running |
| AI doesn't run checks after editing code | Nothing told it to | Specify the check commands in `AGENTS.md` |
| Typecheck moves to the background mid-run | Foreground `shell` commands default to a 2-minute timeout before backgrounding | Ask the AI to pass a larger `timeout` to `shell`, or narrow the check scope |

---

## Lesson Summary

| Key Point | Takeaway |
| --- | --- |
| v2.5.1 status | No language servers run, no `lsp` tool, no LSP diagnostics; writes only run formatters |
| Legacy config | Valid `lsp` config is preserved silently with no runtime effect; malformed entries are skipped with a `WARN` |
| Legacy env vars | `OPENCODE_DISABLE_LSP_DOWNLOAD` and `OPENCODE_EXPERIMENTAL_LSP_TY` are no longer read |
| Alternative 1 | Document check commands in `AGENTS.md` so the AI runs typecheck and lint via `shell` |
| Alternative 2 | Connect an LSP MCP server under `mcp.servers` to restore definitions, references, and diagnostics |
| Alternative 3 | Let your editor's built-in LSP handle navigation while `opencode acp` handles edits and commands |

---

## Next Lesson Preview

> Up next: **[Context Compaction](/en/5-advanced/20-compaction)**.
>
> You'll learn:
> - How context compaction is triggered
> - What the Context percentage means
> - How to trigger compaction manually
> - How compaction affects conversation quality

---

## Related Lessons

- [5.8b ACP Protocol](/en/5-advanced/08b-acp) - Using OpenCode inside Zed and other ACP-compatible editors
- [5.8a VS Code Extension](/en/5-advanced/08a-ide-vscode) - Using OpenCode in VS Code, Cursor, and similar editors
- [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics) - Complete `mcp.servers` configuration guide
- [5.18 Code Formatters](/en/5-advanced/18-formatters) - The step that still runs automatically after file writes in v2
- [5.17 Built-in Tools](/en/5-advanced/17-tools) - Complete overview of built-in tools
- [5.22 Debugging & Diagnostics](/en/5-advanced/22-debugging) - Which `opencode debug` subcommands exist in v2.5.1
- [Configuration Reference](/en/appendix/config-ref) - Full configuration options

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (tag `v2.5.1`, released 2026-12-09). Every line number can be verified directly with `git -C opencode show v2.5.1:<path>`.

| Feature | File Path | Lines |
| --- | --- | --- |
| Official statement: v2 preserves `lsp` config, but runs no language servers and provides no LSP tools or diagnostics | [`migrate-v1.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/migrate-v1.mdx#L450-L456) | 450-456 |
| Official statement: `lsp` is not a v2 Core permission action | [`permissions.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/permissions.mdx#L143) | 143 |
| `lsp` config schema still present (`Disabled`, `Server`, `Entry`, `Info`) | [`packages/schema/src/config/lsp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/lsp.ts#L6-L19) | 6-19 |
| `lsp` field and description on `Config.Info` | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L81-L83) | 81-83 |
| `lsp` config normalization: booleans and valid entries preserved as-is | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L539-L560) | 539-560 |
| Normalization entry point calling `normalizeSelection("lsp", ...)` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L220-L221) | 220-221 |
| Malformed values emit an `invalid` diagnostic (`skipped malformed recognized value`) | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L864-L866) | 864-866 |
| Diagnostic log levels: `invalid` and `removed` log at `WARN` | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L174-L185) | 174-185 |
| Test: malformed LSP entry skipped while empty map is preserved | [`packages/core/test/config/normalization.test.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/test/config/normalization.test.ts#L402-L415) | 402-415 |
| Post-`edit` LSP diagnostics TODO | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/edit.ts#L271-L274) | 271-274 |
| Post-`write` LSP diagnostics TODO | [`packages/core/src/tool/plugin/write.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/write.ts#L28-L31) | 28-31 |
| Post-file-mutation LSP notification TODO | [`packages/core/src/file-mutation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-mutation.ts#L186-L191) | 186-191 |
| File writes only run formatters | [`packages/core/src/file-write.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-write.ts#L82-L89) | 82-89 |
| Built-in plugin manifest: no `lsp` tool plugin | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/internal.ts#L232-L264) | 232-264 |
| Tool snapshot: fully denied tools are not sent to the model | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L630-L642) | 630-642 |
| Flag registry (no LSP flags) | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/flag.ts#L10-L50) | 10-50 |
| Flag sources: `OPENCODE_FLAGS` and `experimental.<key>` | [`packages/core/src/flag/resolve.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/flag/resolve.ts#L13-L32) | 13-32 |
| `lsp.updated` event defined only in schema | [`packages/schema/src/lsp-event.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/lsp-event.ts#L5-L7) | 5-7 |
| v1 permission action migration map (`bash` → `shell`, no `lsp` mapping) | [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L28-L41) | 28-41 |
| `opencode debug` defines only 4 subcommands | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L150-L188) | 150-188 |
| Desktop LSPs page reads config only | [`packages/app/src/settings/workspaces/project-lsp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/workspaces/project-lsp.ts#L5-L31) | 5-31 |
| Desktop LSPs page pulls data from the config endpoint | [`packages/app/src/settings/workspaces/project-extensions.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/workspaces/project-extensions.tsx#L164-L175) | 164-175 |
| Desktop copy: `Enabled in config`, `Disabled in config` | [`packages/app/src/runtime/i18n/en.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/en.ts#L1461-L1466) | 1461-1466 |
| Leftover `lsp` tool row rendering code in TUI | [`packages/tui/src/mini/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/mini/tool.ts#L1063-L1072) | 1063-1072 |
| `shell` tool name and default timeout | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L34) | 33-34 |
| `shell` parameter schema (`command`, `workdir`, `timeout`, `background`) | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L66-L79) | 66-79 |
| Default Agent permissions (`*` allow plus `.env` ask) | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L61) | 48-61 |
| Official `AGENTS.md` example: run typecheck after editing TypeScript | [`instructions.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/instructions.mdx#L8-L14) | 8-14 |
| Local MCP server schema (`environment`, `codemode`) | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L26-L43) | 26-43 |
| All MCP servers grouped under `mcp.servers` | [`packages/schema/src/config/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/mcp.ts#L19-L22) | 19-22 |
| MCP tool permission action naming (`<server-name>_<tool-name>`) | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L25-L30) | 25-30 |
| Permission assertion before executing an MCP tool | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L103-L111) | 103-111 |
| `opencode acp` command definition | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L124-L125) | 124-125 |
| Official ACP docs: using OpenCode in Zed via ACP | [`acp.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/cli/acp.mdx#L6-L18) | 6-18 |
| Official MCP config syntax (`mcp.servers`, `codemode: false`) | [`mcp-servers.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/mcp-servers.mdx#L29-L61) | 29-61 |
| v1 historical reference: built-in LSP and `OPENCODE_DISABLE_LSP_DOWNLOAD` | [`v1/content/lsp.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/v1/content/lsp.mdx#L51-L55) | 51-55 |
| v1 historical reference: experimental `lsp` tool | [`v1/content/tools.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/v1/content/tools.mdx#L154-L160) | 154-160 |

**Key Facts**:
- `ConfigLSP.Info`: `boolean`, or a map from server name to `Entry`, where `Entry` is `{ disabled: true }` or `{ command, extensions?, disabled?, env?, initialization? }`
- `normalizeSelection("lsp", ...)`: writes valid values into normalized config as-is; skips malformed entries and emits an `invalid` diagnostic
- In `v2.5.1`, `packages/core/src` has no `lsp` directory, and `packages/protocol/src/groups/` has no LSP API group
- `LspEvent.Updated` (`lsp.updated`) appears only in schema and event lists; nothing in core, server, plugin, sdk, or client publishes it
- Commit history (traceable from `v2.5.1`): 2026-07-31 `refactor(tui): remove placeholder LSP panel`, 2026-11-03 `chore(app): remove LSP section from session details`

**Alternative 1 Constants**:
- `DEFAULT_TIMEOUT_MS = 2 * 60 * 1_000`: default timeout for foreground `shell` commands, which move to the background once it elapses

</details>
