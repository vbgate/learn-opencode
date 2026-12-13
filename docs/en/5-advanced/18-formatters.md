---
title: "5.18 Code Formatters: v2 Auto-Formatting & 26 Built-in Tools | OpenCode Tutorial"
subtitle: "Automatic Code Formatting Configuration"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.18"
duration: "12 minutes"
practice: "5 minutes"
level: "Advanced"
description: "Learn to enable and configure OpenCode v2.5.1's 26 built-in code formatters: opt-in default, matching priority, multi-layer config merging, custom extensions."
tags:
  - "Formatting"
  - "Code Style"
  - "Prettier"
  - "oxfmt"
  - "Biome"
prerequisite:
  - "5.1a Configuration Basics"
---

# Code Formatters

> Aligned with OpenCode `v2.5.1`: the formatter subsystem carried over to v2 intact and has grown to 26 built-in tools, but **the default behavior has changed from automatically enabled to explicitly enabled (opt-in)**. At the same time, `oxfmt` has officially graduated to stable.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/formatters-notes.mini.webp" 
     alt="5.18 Code Formatters Study Notes" 
     data-zoom-src="/images/5-advanced/formatters-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

::: warning ⚠️ Must-Read Before Upgrading from v1 to v2.5.1
In OpenCode v1, the built-in formatters were on by default even without a `formatter` field. As of **`v2.5.1`**, omitting `formatter` (or setting it to `false`) means **they are all off**.

To enable built-in automatic formatting, you must explicitly write `"formatter": true` or `"formatter": { ... }` in `opencode.json(c)`. In addition, `oxfmt` no longer needs the old `OPENCODE_EXPERIMENTAL_OXFMT` environment variable, and it now sits ahead of both `prettier` and `biome` in the matching order.
:::

---

## Quick Start

Formatters are server/project configuration. Configure them in the global `~/.config/opencode/opencode.json(c)`, the project-root `opencode.json(c)`, or `.opencode/opencode.json(c)` (**not** in `cli.json`, which only governs the terminal UI).

The simplest way to enable them is to set `formatter` to `true`; OpenCode then auto-detects all 26 built-in formatters based on project dependencies and the commands available on your machine:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "formatter": true
}
```

After you save the file, OpenCode's config watcher reloads the formatter list and clears the cached command-detection results automatically, so no server restart is needed; you can also run `/reload` to trigger the reload manually.

---

## Built-in Formatters (26, in Matching Order)

When the same file extension matches more than one formatter, OpenCode tries them strictly in the top-to-bottom order of the table below, and **the first one to run successfully takes effect immediately**.

| # | Formatter | Supported Extensions | Auto-Enable Condition | Command |
| --- | --- | --- | --- | --- |
| 1 | `gofmt` | `.go` | The `gofmt` command is available | `gofmt -w $FILE` |
| 2 | `mix` | `.ex`, `.exs`, `.eex`, `.heex`, `.leex`, `.neex`, `.sface` | The `mix` command is available | `mix format $FILE` |
| 3 | `oxfmt` | `.js`, `.jsx`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.mts`, `.cts` | The `package.json` found by walking up declares an `oxfmt` dependency and the executable is available (now stable) | `oxfmt $FILE` (with `BUN_BE_BUN=1`) |
| 4 | `prettier` | `.js`, `.jsx`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.mts`, `.cts`, `.html`, `.htm`, `.css`, `.scss`, `.sass`, `.less`, `.vue`, `.svelte`, `.json`, `.jsonc`, `.yaml`, `.yml`, `.toml`, `.xml`, `.md`, `.mdx`, `.graphql`, `.gql` | The `package.json` found by walking up declares a `prettier` dependency and the executable is available | `prettier --write $FILE` (with `BUN_BE_BUN=1`) |
| 5 | `biome` | Same as `prettier` (all 26 web extensions) | A `biome.json` or `biome.jsonc` is found by walking up, and the `@biomejs/biome` executable is available | `biome format --write $FILE` (with `BUN_BE_BUN=1`) |
| 6 | `zig` | `.zig`, `.zon` | The `zig` command is available | `zig fmt $FILE` |
| 7 | `clang-format` | `.c`, `.cc`, `.cpp`, `.cxx`, `.c++`, `.h`, `.hh`, `.hpp`, `.hxx`, `.h++`, `.ino`, `.C`, `.H` | A `.clang-format` file exists in an ancestor directory and `clang-format` is available | `clang-format -i $FILE` |
| 8 | `ktlint` | `.kt`, `.kts` | The `ktlint` command is available | `ktlint -F $FILE` |
| 9 | `ruff` | `.py`, `.pyi` | `ruff` is available, and either a `ruff.toml`/`.ruff.toml` exists, or `pyproject.toml` contains `[tool.ruff]`, or `requirements.txt`/`pyproject.toml`/`Pipfile` lists `ruff` | `ruff format $FILE` |
| 10 | `air` | `.R` | `air` is available and the first line of `air --help` contains both `R language` and `formatter` (to avoid clashing with Go's `air`) | `air format $FILE` |
| 11 | `uv` | `.py`, `.pyi` | `uv` is available and `uv format --help` exits with code 0 | `uv format -- $FILE` |
| 12 | `rubocop` | `.rb`, `.rake`, `.gemspec`, `.ru` | The `rubocop` command is available | `rubocop --autocorrect $FILE` |
| 13 | `standardrb` | `.rb`, `.rake`, `.gemspec`, `.ru` | The `standardrb` command is available | `standardrb --fix $FILE` |
| 14 | `htmlbeautifier` | `.erb`, `.html.erb` | The `htmlbeautifier` command is available | `htmlbeautifier $FILE` |
| 15 | `dart` | `.dart` | The `dart` command is available | `dart format $FILE` |
| 16 | `ocamlformat` | `.ml`, `.mli` | A `.ocamlformat` file exists in an ancestor directory and `ocamlformat` is available | `ocamlformat -i $FILE` |
| 17 | `terraform` | `.tf`, `.tfvars` | The `terraform` command is available | `terraform fmt $FILE` |
| 18 | `latexindent` | `.tex` | The `latexindent` command is available | `latexindent -w -s $FILE` |
| 19 | `gleam` | `.gleam` | The `gleam` command is available | `gleam format $FILE` |
| 20 | `shfmt` | `.sh`, `.bash` | The `shfmt` command is available | `shfmt -w $FILE` |
| 21 | `nixfmt` | `.nix` | The `nixfmt` command is available | `nixfmt $FILE` |
| 22 | `rustfmt` | `.rs` | The `rustfmt` command is available | `rustfmt $FILE` |
| 23 | `pint` | `.php` | The `composer.json` found by walking up lists `laravel/pint` under `require` or `require-dev` | `./vendor/bin/pint $FILE` |
| 24 | `ormolu` | `.hs` | The `ormolu` command is available | `ormolu -i $FILE` |
| 25 | `cljfmt` | `.clj`, `.cljs`, `.cljc`, `.edn` | The `cljfmt` command is available | `cljfmt fix --quiet $FILE` |
| 26 | `dfmt` | `.d` | The `dfmt` command is available | `dfmt -i $FILE` |

::: tip Mind the Order When One Language Has Multiple Formatters
- In JS/TS projects the priority order is **`oxfmt` → `prettier` → `biome`**. If the repository has both `oxfmt` and `prettier` installed, `oxfmt` runs first by default; to force `prettier` or `biome`, simply disable the tools ahead of it.
- In Python projects, **`ruff` comes before `uv`**; in Ruby projects, **`rubocop` comes before `standardrb`**.
:::

---

## How It Works
<AdInArticle />

When OpenCode modifies a file through its built-in write tools, it formats automatically following this flow:

1. **Entry points**: `write` and `edit` call `Formatter.file(target)` after `FileWrite.commit` flushes to disk, and the `patch` tool likewise calls `Formatter.file(target)` after batch-updating/adding files. The file's UTF-8 BOM is preserved automatically before and after the write. Files rewritten directly by a `shell` command do not trigger the built-in formatters.
2. **Local disk only**: formatters run as child processes of the OpenCode server, and the source checks `target.environment.local`. If you have the `machines` feature on and are editing files on a remote machine, or you are operating in a non-local sandbox environment, the formatters do not run (and they will not clobber a same-named path on your local machine by mistake either).
3. **Exact matching by extension**: `path.extname(filepath)` extracts the last extension segment, and matching is **case-sensitive** (`.ts` does not match `.TS`; the extension of `test.part.match` is `.match`, not `.part.match`; extension-less files such as `README` or `.env` have an empty string `""` as their extension).
4. **Sequential fallback, stop at the first success**: every formatter matching the extension is tried in turn. As soon as the first formatter exits with code `0`, the process ends and the formatted text is returned; if an earlier one errors or exits with a non-`0` code, OpenCode logs the error and moves on to the next formatter in the list.
5. **Command caching**: the first time a formatter is detected successfully, its resolved command array is cached; a config change that triggers a reload clears the cache automatically.

---

## Configuration in Detail

`formatter` can be either a boolean (`true` / `false`) or a configuration object keyed by formatter name (an empty `{}` turns on all built-in formatters just the same).

Each named formatter entry supports 4 optional fields:

| Property | Type | Description |
| --- | --- | --- |
| `disabled` | boolean | Set to `true` to disable this formatter; setting it to `false` in a higher layer re-enables an entry disabled at a lower layer |
| `command` | string[] | The formatting command as an array; `$FILE` is the placeholder for the absolute path of the target file |
| `environment` | Record\<string, string\> | Extra environment variables injected when spawning the formatter child process (the current process environment is inherited) |
| `extensions` | string[] | Array of file extensions to match (including the leading dot, e.g. `[".ts", ".tsx"]`) |

### Turning Formatters Off

Leave out the `formatter` field or set it explicitly to `false` to turn off every formatter (handy for overriding a global `"formatter": true` in project config):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "formatter": false
}
```

To disable a specific built-in formatter (for example, both `oxfmt` and `prettier` are installed but you only want `prettier`):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "formatter": {
    "oxfmt": {
      "disabled": true
    }
  }
}
```

### Overriding Built-in Formatters or Adding Custom Ones

When overriding a built-in formatter, **if you change only `extensions` or `environment` and provide no `command`, the built-in command-detection logic is reused automatically**; the moment you write `command`, your specified command runs directly instead. When adding a formatter that is not in the built-in list, you must provide both `command` and `extensions`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "formatter": {
    "prettier": {
      "command": ["npx", "prettier", "--write", "$FILE"],
      "environment": {
        "NODE_ENV": "development"
      },
      "extensions": [".js", ".ts", ".jsx", ".tsx"]
    },
    "custom-markdown-formatter": {
      "command": ["deno", "fmt", "$FILE"],
      "extensions": [".md"]
    }
  }
}
```

The **`$FILE` placeholder** in the command array is replaced, at execution time, with the absolute path of the file being written.

### Multi-Layer Config Merge Rules

OpenCode reads configuration in order from lowest to highest priority (global `~/.config/opencode/opencode.json(c)` → project `opencode.json(c)` → project `.opencode/opencode.json(c)`), and it follows four clear rules when merging `formatter`:

1. **A boolean resets the lower layers**: any layer that sets `formatter` to `true` or `false` wipes out every custom formatter previously configured at lower layers.
2. **Object layers stack by name**: a higher-layer object adding formatters does not erase the other formatters from lower layers; fields left unspecified in a same-named entry keep inheriting from the lower layer or the built-in default.
3. **Environments merge, arrays are replaced**: for a same-named entry, `environment` is shallow-merged key by key, while `command` and `extensions`, once provided at a higher layer, replace the lower-layer arrays wholesale.
4. **Re-enabling must be explicit**: when a lower layer sets `"disabled": true`, overriding only `command` at a higher layer does not bring the formatter back; you must explicitly write `"disabled": false`.

---

## v1 → v2.5.1 Migration and Advanced Alternatives

### Migration Table

| v1 Habit | Behavior in v2.5.1 | Recommended Action |
| --- | --- | --- |
| Leaving out `formatter` and expecting automatic formatting | Off by default; nothing runs at all | Add `"formatter": true` to the global or project `opencode.json(c)` |
| Setting `OPENCODE_EXPERIMENTAL_OXFMT=1` | The environment variable is no longer read, and `oxfmt` is now stable | Delete the old variable; all you need is `"formatter": true` and an `oxfmt` entry in `package.json` |
| Having both `prettier` and `biome`/`oxfmt` installed | Strict `oxfmt` → `prettier` → `biome` order, stopping at the first success | Set `"disabled": true` on the formatters you do not want |
| Expecting automatic formatting on a remote machine | Server-side formatters do not run in non-local environments | Use the project script or `AGENTS.md` convention below instead |

### When the Built-in Formatters Are Not Enough

The built-in formatters are designed around one idea: "run one lightweight, silent formatting command after each write" (stdout/stderr is not returned to the model). If your team needs a fuller quality gate (for example `eslint --fix` + type checking + formatting, or something that must also work on remote machines), combine the two approaches below:

1. **Agree on a shared check command in `AGENTS.md`**: tell the AI to run the project's own script through the `shell` tool after finishing a batch of changes (for example `pnpm format && pnpm lint` or `cargo fmt --check`). All error output flows straight back into the conversation, and the AI cleans it up automatically.
2. **Hook into custom post-processing with a plugin**: to run a team-specific pipeline automatically after every `edit`/`write`/`patch`, have a plugin listen for the `tool.execute.after` hook. See [5.12c Hook Tutorial](/en/5-advanced/12c-hooks) for details.

---

## Common Pitfalls

- **The dependency is in `package.json`, but formatting never fires**: first confirm that `opencode.json(c)` explicitly sets `"formatter": true` or an object, then confirm the corresponding tool is actually installed under `node_modules/.bin/` (`prettier`/`oxfmt`/`@biomejs/biome` must resolve to an executable).
- **A custom command has no effect**: check that the arguments in `command` include `$FILE`, and that `extensions` carries the leading dot (write `".ts"`, not `"ts"`, and mind the case).
- **Compound extensions never match**: `path.extname("a.d.ts")` returns `.ts`, not `.d.ts`, so `".d.ts"` in `extensions` will never hit; write `".ts"` instead, or let the formatter's own configuration do the filtering.

---

## Related Resources

- [5.17 Built-in Tools](/en/5-advanced/17-tools) - The `edit`, `write`, and `patch` tools that trigger formatters
- [5.19 LSP Code Intelligence](/en/5-advanced/19-lsp) - Code intelligence support
- [5.12c Hook Tutorial](/en/5-advanced/12c-hooks) - Customize tool post-processing with plugin hooks
- [Configuration Reference](/en/appendix/config-ref) - Complete `opencode.json` configuration options
- [Experimental Features Overview](/en/appendix/experimental-features) - Migration notes for v1 experimental environment variables

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| Formatter core service, local-disk check, and sequential fallback execution | [`packages/core/src/formatter.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/formatter.ts#L28-L98) | 28-98 |
| Definitions and matching order of the 26 built-in formatters | [`packages/core/src/formatter/builtins.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/formatter/builtins.ts#L69-L244) | 69-244 |
| `formatter` config loading, opt-in check, and multi-layer merging | [`packages/core/src/config/plugin/formatter.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/formatter.ts#L17-L76) | 17-76 |
| `formatter` config schema definition | [`packages/schema/src/config/formatter.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/formatter.ts#L6-L13) | 6-13 |
| `write` / `edit` calling the formatter after a write | [`packages/core/src/file-write.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-write.ts#L82-L89) | 82-89 |
| `patch` calling the formatter after applying | [`packages/core/src/tool/plugin/patch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/patch.ts#L261-L279) | 261-279 |

**Key Constants and Functions**:
- `WEB_EXTENSIONS`: defines the 26 web extensions supported by both `prettier` and `biome`
- `Formatter.file(target)`: only when `target.environment.local === true`, runs the matching formatters sequentially by extension and returns `true` as soon as the first one exits with code `0`
- `ConfigFormatterPlugin` (`resolve()`): returns `undefined` when nothing is configured (off by default); a boolean resets the lower layers, and object layers merge by name

</details>
