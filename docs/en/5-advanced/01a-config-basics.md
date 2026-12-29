---
title: "5.1a Configuration Basics: opencode.json & cli.json"
subtitle: "Core opencode.json Configuration"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.1a"
duration: "20 minutes"
level: "Advanced"
description: "Learn OpenCode v2 config basics: opencode.json vs cli.json, the 9-layer loading order, providers, permissions, mcp.servers keys, and opencode debug config."
tags:
  - "Configuration"
  - "JSON"
  - "Basics"
prerequisite:
  - "2.1 Interface and Basic Operations"
---

# 5.1a Configuration Basics

> Control OpenCode's core behavior through the `opencode.json` configuration file. This lesson is aligned with the OpenCode `v2.5.1` source code; legacy v1 syntax is called out separately.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/config-basics-notes.mini.webp" alt="5.1a Configuration Basics Study Notes" data-zoom-src="/images/5-advanced/config-basics-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Tell what `opencode.json(c)` and `~/.config/opencode/cli.json` each govern, and stop putting your theme in the wrong place
- Explain the order in which configuration is loaded, and know which file has the final say
- Write the everyday configuration—models, Providers, permissions, MCP—with v2 native key names
- Move secrets out of your config files with `{env:}` and `{file:}`
- Use `opencode debug config` to find out where the effective configuration actually comes from

---

## Your Current Challenges

- A config snippet copied from the internet doesn't take effect, and you can't tell whether a key name is wrong or another file is overriding it
- You don't want API Keys written in plain text in the configuration
- After upgrading to v2, you're not sure whether `provider`, `permission`, and `small_model` in the old config still work

---

## When to Use This

- When you need to: have OpenCode remember settings such as models, Providers, and permissions, so you don't have to set them up again when you switch terminals or start a new session
- And don't want to: set everything by hand on every launch

---

## Two Config Files, Each with Its Own Job

OpenCode v2 splits configuration into two files:

| Config File | Schema URL | Scope | Purpose |
| --- | --- | --- | --- |
| `opencode.json` / `opencode.jsonc` | `https://opencode.ai/config.json` | Global + layered project overrides + managed policies | Server/project settings: models, Providers, Agents, permissions, MCP, plugins, compaction, automations, and more |
| `~/.config/opencode/cli.json` | `https://opencode.ai/v2/cli.json` | Global only (no project-level `cli.json`) | Terminal and TUI preferences: theme, keybinds, thinking/tool collapse verbosity, alert sounds, diff view, tab bar, etc. |

Both files hot-reload on save, so there's no need to restart after making changes. When you do need to force a reload, run `/reload` in the TUI or execute `opencode reload` in a terminal.

::: info `theme` and `keybinds` Belong in `cli.json`, Not `opencode.json`
Settings that only affect the terminal interface, such as themes and keybinds, all live in `~/.config/opencode/cli.json` as of `v2.5.1`:

- `theme`, `keybinds`, and `tui` written at the top level of the main config `opencode.json` are ignored outright. The main config schema has none of these three keys, and unknown fields are silently dropped without an error.
- In `cli.json`, `theme` is an object, not a string: `"theme": { "name": "opencode", "mode": "system" }`.
- Settings you adjust through `/settings` in the TUI are written back to `cli.json` automatically.

`tui.json` / `tui.jsonc` are v1 file names. `v2.5.1` treats them only as the source of a one-time migration: when `cli.json` does not exist yet, the first launch reads the legacy `~/.config/opencode/tui.json` and the `kv.json` in the state directory, migrates preferences such as the theme, legacy keybinds, scroll speed, diff style, and alert sounds, and generates `cli.json`. Always write new configuration to `cli.json`.
:::

For details on the interface fields, see [5.6a Theme System](/en/5-advanced/06a-themes), [5.6b Keybindings](/en/5-advanced/06b-keybinds), and the [Configuration Reference](/en/appendix/config-ref).

---

## Configuration File Locations

The main config `opencode.json(c)` is loaded in the following order, **from lowest to highest priority** (later entries override earlier ones):

| Priority | Source | Description |
| --- | --- | --- |
| 1 (lowest) | Integration-injected config | Default settings pushed by integrations such as OpenCode Console (the `policies` it carries rank second only to managed policies) |
| 2 | Remote `.well-known/opencode` | Organization defaults fetched with signed-in integration credentials; the last cached copy is kept if the refresh fails |
| 3 | `~/.config/opencode/opencode.json(c)` | Global user configuration (the global config directory can be overridden with `OPENCODE_CONFIG_DIR`) |
| 4 | Explicit config file | Path to the configuration file specified by the `OPENCODE_CONFIG` environment variable |
| 5 | Layered direct `opencode.json(c)` | Discovered downward from the filesystem root to the current working directory; the closer to the current directory, the higher the priority |
| 6 | Layered `.opencode/opencode.json(c)` | Any configuration inside a `.opencode/` directory outranks direct `opencode.json(c)` at the same level and at parent levels |
| 7 | Personal project overlay directory (optional) | Reads `~/.config/opencode/project/<project-id>/` once `experimental.project_overlay` is enabled |
| 8 | `OPENCODE_CONFIG_CONTENT` | Inline JSON/JSONC string supplied via an environment variable |
| 9 (highest) | Managed config directory / macOS MDM preferences | Deployed by enterprise administrators; overrides all local settings, and its `policies` are locked in first, so project files cannot bypass them |

Two additional notes:

- When the same directory contains both a `.json` and a `.jsonc` file, `opencode.json` is loaded first and then `opencode.jsonc`, with the latter overriding the former.
- Configuration is **merged**, not replaced as a whole file. A higher-priority value overrides a lower-priority one only when both sides define the same key.

::: details Managed Config Directory (Enterprise Deployment)
Administrators can place configuration in system-level directories. It has the highest priority and overrides all user and project configuration:

| Platform | Path |
| --- | --- |
| macOS | `/Library/Application Support/opencode`; the MDM plist `/Library/Managed Preferences/[<user>/]ai.opencode.managed.plist` is also supported |
| Windows | `<SystemDrive>\ProgramData\opencode` (pinned to the OS installation drive; deliberately ignores the `%ProgramData%` environment variable to prevent bypass) |
| Linux | `/etc/opencode` |

Regular users rarely need this; just knowing it exists is enough.
:::

### The Three Environment Variables

| Variable | Purpose |
| --- | --- |
| `OPENCODE_CONFIG` | Path to a single configuration file, loaded as layer 4 |
| `OPENCODE_CONFIG_CONTENT` | An inline JSON/JSONC string, loaded as layer 8; supports `{env:}` and `{file:}` substitution as well |
| `OPENCODE_CONFIG_DIR` | Moves the global config directory from `~/.config/opencode` to somewhere else; both the global `opencode.json(c)` and `cli.json` are looked up there |

```bash
# Launch with a different config file, just for this run
OPENCODE_CONFIG=~/work/opencode.json opencode

# Inline override: change only the default model, without touching any file
OPENCODE_CONFIG_CONTENT='{"model":"anthropic/claude-haiku-4-5"}' opencode
```

::: tip The Environment Variable Has to Reach the Server Process
The main config is read by the background service, and the TUI connects to that same service by default. If the service is already running, the temporary environment variables above are not passed to the server process. Restart the service with the variable set (`OPENCODE_CONFIG_CONTENT='...' opencode service restart`), or edit the configuration file directly. For more, see the [CLI Command Reference](/en/appendix/cli).
:::

### Configuration Directory Structure

```text
~/.config/opencode/           # Global config directory (can be changed with OPENCODE_CONFIG_DIR)
├── opencode.jsonc            # Global main config (priority 3)
├── cli.json                  # Terminal UI config: theme, keybinds, sounds, etc.
├── AGENTS.md                 # Global rules
├── agent/                    # Global Agents
├── command/                  # Global commands
├── skill/                    # Global Skills
├── plugin/                   # Global plugins
└── project/<project-id>/     # Personal project overlay directory (requires experimental.project_overlay)

Project directory/
├── opencode.jsonc            # Project main config (priority 5)
├── AGENTS.md                 # Project rules
└── .opencode/
    ├── opencode.jsonc        # Project main config (priority 6, recommended)
    ├── agent/                # Project Agents
    ├── command/              # Project commands
    ├── skill/                # Project Skills
    └── plugin/               # Project plugins
```

The directory names accept two spellings each: `agent` (or `agents`), `command` (or `commands`), `skill` (or `skills`), and `plugin` (or `plugins`).

---

## Configuration Format

Both JSON and JSONC (JSON with comments) are supported:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  // This is a comment; the JSONC format supports it
  "model": "anthropic/claude-sonnet-4-6"
}
```

- Writing `$schema` is recommended so your editor can offer completion and validation.
- The main config recognizes only two file names: `opencode.json` and `opencode.jsonc`.
- Unknown fields are ignored without an error; but if the JSON syntax is broken, the whole file is not loaded.
- Legacy v1 key names (`provider`, `permission`, `agent`, `command`, `plugin`, `small_model`, `autoupdate`, etc.) are automatically converted to the v2 structure, so there's no need to rewrite old configuration from scratch. Always use v2 native key names for new configuration; see the [Configuration Reference](/en/appendix/config-ref) and the [Migration Guide](/en/appendix/migration) for the full mapping.

---

## Model Configuration

### Default Model `model`

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "model": "anthropic/claude-sonnet-4-6"
}
```

| Syntax | Example | Description |
| --- | --- | --- |
| String | `"anthropic/claude-sonnet-4-6"` | `provider/model`; the most common form |
| With variant | `"openrouter/openai/gpt-5#high"` | The reasoning variant is appended after `#` |
| Object | `{ "providerID": "openrouter", "model": "openai/gpt-5", "variant": "high" }` | Equivalent form; this is the shape `opencode debug config` outputs |

### Default Agent `default_agent`

```json
{
  "default_agent": "plan"
}
```

The primary Agent launched by default when nothing is specified; if left out, it is `"build"`. Available values:

- `"build"`: the default; runs tools according to the permission configuration
- `"plan"`: a read-only Agent for planning. File writes are allowed only under the `~/.opencode/plan/` directory, and writes to any other file are always denied, so it discusses the approach first and waits for you to switch to another Agent before making changes
- The name of a primary Agent you defined yourself

### Small Model: In v2, Write `agents.title.model`

Lightweight jobs such as generating session titles are handled by the built-in `title` Agent. To assign it a dedicated model:

```json
{
  "agents": {
    "title": { "model": "anthropic/claude-haiku-4-5" }
  }
}
```

If left unconfigured, OpenCode picks one itself: it first uses a smaller model from the same Provider; if there is none, it switches the current model to a lower reasoning variant; if that still doesn't work, it falls back to the session's main model.

v1's `small_model` is not a native key in `v2.5.1`; values in old configuration are automatically migrated to the structure above. For new configuration, use `agents.title.model` directly.

---

## Provider Configuration

### Basic Configuration

The v2 key name is `providers` (plural), with connection parameters written under `settings`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "anthropic": {
      "settings": {
        "apiKey": "{env:ANTHROPIC_API_KEY}",
        "baseURL": "https://api.anthropic.com",
        "timeout": 600000
      }
    }
  }
}
```

::: warning Stop Writing `provider.options`
v1's `provider` (singular) plus `options` still works; at load time it is automatically converted into `providers.<id>.settings`, `headers`, and `body`. But what you see in `opencode debug config` is the converted v2 structure, so write new configuration the v2 way—it saves trouble when debugging.
:::

### `settings` Fields

| Field | Type | Description |
| --- | --- | --- |
| `apiKey` | string | API key; referencing an environment variable with `{env:VAR}` is recommended |
| `baseURL` | string | Custom API endpoint (compatible services, local Ollama, enterprise gateways, etc.) |
| `timeout` / `headerTimeout` / `chunkTimeout` | number or `false` | Overall timeout, response header timeout, and streaming chunk timeout (in milliseconds); `false` disables the timeout |
| `compaction` | object | `{ "type": "summary" }` compacts with a summary; `{ "type": "native" }` uses the vendor's native compaction |
| `cache` | object | Prompt Cache time-to-live (`ttl`) and keep-alive warming (`warming`) specific to that Provider |
| `transport` | string | `"http"` or `"websocket"`; routes that do not support WebSocket log a warning and fall back to HTTP |
| `encoding` | string | `"zstd"`, `"gzip"`, or `"none"`: how the HTTP request body is compressed |
| `tls` | object | Mutual TLS client certificate: `cert`, `key`, `passphrase` |

The remaining keys in `settings` are passed through as-is to the underlying Provider adapter. For example, Amazon Bedrock accepts `region` and `profile`, and a custom endpoint goes in `baseURL`.

### Model-Level Overrides

To give a single model its own endpoint, the v2 location is `models.<model-id>.settings.baseURL`:

```jsonc
{
  "providers": {
    "openai": {
      "models": {
        "gpt-4o": {
          "settings": { "baseURL": "https://api.custom-openai.com/v1" }
        }
      }
    }
  }
}
```

Typical scenarios: different deployments of the same Provider (such as Azure OpenAI in different regions), testing a privately deployed model, or routing one particular model through a proxy.

To keep a model out of the list, write `"disabled": true` under `models.<model-id>`. The v1 `whitelist` and `blacklist` are no longer supported in v2.

### Controlling Which Providers Are Available

v1's `enabled_providers` and `disabled_providers` are automatically converted into `provider.use` rules under the top-level `policies`:

```json
{
  "policies": [
    { "action": "provider.use", "resource": "openai", "effect": "deny" }
  ]
}
```

For rule details, see the [Configuration Reference](/en/appendix/config-ref).

---

<AdInArticle />

## Update Policy

```json
{
  "update": "notify"
}
```

| Value | Description |
| --- | --- |
| `"disable"` | Disables update checks |
| `"notify"` | Notifies you of new versions without installing them automatically (default) |
| `"auto"` | Installs updates automatically |

The update policy is read only from files in the global config directory; writing it in project configuration has no effect. The legacy key `autoupdate` remains compatible: `false` maps to `"disable"`, `"notify"` to `"notify"`, and `true` to `"auto"`. To turn off the startup update check completely, use the environment variable `OPENCODE_DISABLE_AUTOUPDATE=1`.

---

## Permissions, Instructions, and MCP

### Permissions `permissions`

The native v2 syntax is an ordered array of rules, each rule with three fields:

```json
{
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git *", "effect": "allow" },
    { "action": "shell", "resource": "rm -rf *", "effect": "deny" }
  ]
}
```

| Field | Description |
| --- | --- |
| `action` | Tool or action name: `read`, `edit`, `shell`, `subagent`, `glob`, `grep`, `webfetch` (Code Mode `fetch()`), `websearch`, `execute` (the Code Mode sandbox), `opencode_api` (Code Mode calls to `opencode:///api/...`, since `v2.7.0`), `external_directory`, `skill`, etc.; `*` matches everything |
| `resource` | Wildcard resource pattern: a file path or shell command text; `*` matches everything |
| `effect` | `allow` permits automatically, `ask` prompts every time, `deny` refuses outright |

Rules are matched in order, and **the last match overrides earlier ones**; when no rule matches at all, the default is `ask`.

::: details Does the Legacy `permission` (Singular) Still Work?
Yes. v1's object syntax is automatically expanded into an array of rules, and tool names are renamed accordingly:

```json
{
  "permission": {
    "edit": "ask",
    "bash": { "*": "ask", "git *": "allow" }
  }
}
```

This is equivalent to:

```json
{
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git *", "effect": "allow" }
  ]
}
```

| v1 Tool Name | v2 Action Name |
| --- | --- |
| `bash` | `shell` |
| `task` | `subagent` |
| `write`, `patch`, `apply_patch` | `edit` |

The renaming happens only while the legacy `permission` / `tools` keys are being converted. When you write the `permissions` array directly, use the new names—`"action": "bash"` will not match any tool.
:::

For permission details, see [5.5 Permission Control](/en/5-advanced/05-permissions).

### Instruction Files `instructions`

Add instruction files on top of `AGENTS.md`:

```json
{
  "instructions": [
    "CONTRIBUTING.md",
    "docs/guidelines.md",
    ".cursor/rules/*.md",
    "packages/*/AGENTS.md"
  ]
}
```

Glob patterns and URLs are supported. Relative paths are resolved upward from the current directory to the project root. Across configuration layers, `instructions` are merged and de-duplicated, not overridden.

### MCP Servers `mcp.servers`

```json
{
  "mcp": {
    "servers": {
      "context7": {
        "type": "local",
        "command": ["npx", "-y", "@upstash/context7-mcp"]
      },
      "docs": {
        "type": "remote",
        "url": "https://mcp.example.com/mcp"
      }
    }
  }
}
```

v2 puts all servers under `mcp.servers`: `local` servers use `command`, and `remote` servers use `url`. v1's flat style, where servers were written directly under `mcp`, is automatically moved under `mcp.servers`.

For basic usage, see [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics); advanced options such as timeouts, OAuth, and connection pooling are covered in the next lesson.

---

## Behavior Switches

### Formatter `formatter`: Off by Default, Opt In Manually

```json
{ "formatter": true }
```

In `v2.5.1`, leaving out `formatter` means not a single formatter runs (v1 had them on by default). Setting it to `true` enables all built-in formatters; you can also write an object to adjust just a few of them:

```json
{
  "formatter": {
    "prettier": { "disabled": true }
  }
}
```

See [5.18 Code Formatters](/en/5-advanced/18-formatters) for details.

### Web Search `websearch`

```json
{ "websearch": { "provider": "exa" } }
```

| Value | Effect |
| --- | --- |
| `{ "provider": "exa" }` | Always use one specific provider |
| `{ "provider": "random" }` | Pick one at random and switch after being rate-limited |
| `false` | Turn off web search |
| Omitted | The `websearch` tool works as usual and asks which provider to use the first time you search |

See [5.23 Web Search & Fetch](/en/5-advanced/23-web-search) for details.

### Context Compaction `compaction`

```json
{
  "compaction": {
    "auto": true,
    "background": true,
    "buffer": "20%",
    "keep": { "tokens": 15000 }
  }
}
```

| Field | Description | Default |
| --- | --- | --- |
| `auto` | Whether to compact automatically when the context is nearly full or overflows | `true` |
| `background` | Pre-generate a summary in the background as usage approaches the threshold. Summaries that go unused still cost tokens, so set this to `false` if you are budget-sensitive | `true` |
| `buffer` | Headroom reserved before compaction is triggered: a percentage string (`"20%"` compacts once 80% is used) or a token count | `15%` of the window (at least `16,000` tokens when the window is ≥ 32k) |
| `keep.tokens` | Token budget of recent conversation kept when compacting | `15000` |

The legacy fields `compaction.prune` and `compaction.tail_turns` have been removed and are skipped if present. See [5.20 Context Compaction](/en/5-advanced/20-compaction) for details.

---

## Terminal UI Configuration `cli.json`

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "theme": {
    "name": "opencode",
    "mode": "system"
  },
  "keybinds": {
    "leader": "ctrl+x",
    "session.new": "<leader>n",
    "session.compact": "<leader>c"
  }
}
```

| Field | Description |
| --- | --- |
| `theme.name` / `theme.mode` | Theme name (default `"opencode"`) and color mode: `system`, `dark`, `light` |
| `keybinds` | Keyboard shortcuts. Keys are dot-separated command IDs, such as `session.new` and `model.list` |
| `leader.timeout` | Milliseconds to wait for the next key after the leader key is pressed; default `2000` |
| `scroll.speed` / `scroll.acceleration` | Mouse wheel step size (default `3`) and the inertial acceleration toggle |
| `attention` | System notifications, alert sounds, volume |
| `diffs` | Diff view layout, wrapping, file tree |

Three things to note:

- There is only one `cli.json`, the global one; there is no project level. At load time the file is read first, then the environment variable `OPENCODE_CLI_CONFIG_CONTENT` (inline JSON) is deep-merged on top.
- `OPENCODE_CONFIG_DIR` changes the location of `cli.json` as well.
- The output of `opencode debug config` does not include `cli.json`. It reads the main config; interface settings are read and written by the terminal client itself.

TUI-side feature flags (such as `experimental.rich_media`) also go in this file's `experimental`, or in the `OPENCODE_FLAGS` environment variable. See the [Experimental Features Overview](/en/appendix/experimental-features) for details.

---

## Legacy Syntax That No Longer Works in v2.5.1

| Legacy Syntax | Status in `v2.5.1` | What to Do Now |
| --- | --- | --- |
| Top-level `theme` / `keybinds` / `tui` in the main config | Ignored | Write them in `~/.config/opencode/cli.json` |
| `~/.config/opencode/tui.json` | Used only as the source of a one-time migration | Maintain only `cli.json` once the migration is done |
| Top-level `logLevel` | Ignored; leaves only a Debug-level diagnostic in the log | Set the environment variable `OPENCODE_LOG_LEVEL=DEBUG` at startup (`DEBUG`, `INFO`, `WARN`, or `ERROR` are available) |
| `share` (the legacy key `autoshare` is converted to `share`) | Still accepted by the schema, but has no effect at runtime | The `/share` command has been removed and the session sharing service has been shut down; to export a transcript, use `opencode session export` |
| `small_model` | Automatically migrated to `agents.title.model` | Write `agents.title.model` directly |
| `autoupdate` | Automatically migrated to `update` | Write `update` directly |
| `username` | Still accepted by the schema, but nothing in the `v2.5.1` server or TUI source code reads it | Harmless to leave in place, but has no actual effect |

---

## Variable Substitution

Configuration can pull in values dynamically through variables, keeping secrets out of your config files.

### Environment Variables

Use `{env:VARIABLE_NAME}` to reference an environment variable:

```json
{
  "model": "{env:OPENCODE_MODEL}",
  "providers": {
    "anthropic": {
      "settings": {
        "apiKey": "{env:ANTHROPIC_API_KEY}"
      }
    }
  }
}
```

If the environment variable does not exist, it is replaced with an empty string.

### File Contents

Use `{file:path}` to read the contents of a file:

```json
{
  "providers": {
    "openai": {
      "settings": {
        "apiKey": "{file:~/.secrets/openai-key}"
      }
    }
  }
}
```

File paths support three forms:

- Paths relative to the directory containing the configuration file
- Absolute paths starting with `/`
- Home directory paths starting with `~/`

If the file does not exist or cannot be read, it is likewise replaced with an empty string and a warning is written to the log; it does not make the whole configuration fail to load. Leading and trailing whitespace in the file contents is trimmed.

::: tip `{file}` in Full-Line Comments Is Not Substituted
Inside a comment line that starts with `//`, `{file:...}` is left as-is, which makes it handy for writing examples. End-of-line comments do not get this exemption, and neither does `{env:...}`—those are substituted even inside comments.
:::

Common uses:

- Protecting sensitive data (keep API Keys in a separate file)
- Cross-environment configuration (different variables for development and production)
- Sharing configuration snippets

---

## Verify Configuration with `opencode debug config`

When configuration isn't taking effect, start by looking at what OpenCode actually read:

```bash
opencode debug config
```

**What you should see**: an array in which each entry is a configuration source (illustrative; most fields omitted):

```json
[
  {
    "type": "document",
    "path": "/home/me/.config/opencode/opencode.jsonc",
    "info": {
      "$schema": "https://opencode.ai/config.json",
      "model": { "providerID": "anthropic", "model": "claude-sonnet-4-6" },
      "providers": { "anthropic": { "settings": { "apiKey": "***" } } }
    }
  },
  { "type": "directory", "path": "/home/me/.config/opencode" },
  {
    "type": "document",
    "path": "/home/me/project/.opencode/opencode.jsonc",
    "info": {
      "permissions": [{ "action": "shell", "resource": "*", "effect": "ask" }]
    }
  }
]
```

How to read this output:

| What You See | Meaning |
| --- | --- |
| `type: "document"` | A configuration document; `path` is the file it lives in |
| `type: "directory"` | A directory that took part in configuration discovery; it is listed even if it contains no config file at the moment |
| `info` | The fields of this document that actually take effect after normalization; anything not written does not appear |
| `"***"` | This was a secret, replaced in the output |

Three ways to use it:

1. **Find fields that were overridden**: the array runs from lowest to highest priority, so search from the end backward—the first occurrence of a field is its final effective value.
2. **Confirm that v1 keys were converted**: if you wrote `provider` and `permission`, the output should show `providers` and `permissions`. If they are missing, the key was skipped.
3. **Confirm that a file was loaded**: if a file is missing from the array, the JSON syntax is most likely broken.

A `document` without a `path` did not come from a file—for example, `OPENCODE_CONFIG_CONTENT`. `cli.json` never appears in this output. For more troubleshooting techniques, see [5.22 Debugging & Diagnostics](/en/5-advanced/22-debugging).

---

## Complete Basic Configuration Example

Main config `opencode.jsonc` (it can live in the global config directory or in the project's `.opencode/`, though `update` only takes effect in the global config directory):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",

  // Model
  "model": "anthropic/claude-sonnet-4-6",
  "default_agent": "build",
  "agents": {
    "title": { "model": "anthropic/claude-haiku-4-5" }
  },

  // Provider
  "providers": {
    "anthropic": {
      "settings": {
        "apiKey": "{env:ANTHROPIC_API_KEY}",
        "timeout": 600000
      }
    }
  },

  // Update policy
  "update": "notify",

  // Permissions
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git *", "effect": "allow" }
  ],

  // Behavior switches
  "formatter": true,
  "compaction": {
    "auto": true,
    "background": true
  },

  // MCP
  "mcp": {
    "servers": {
      "context7": {
        "type": "local",
        "command": ["npx", "-y", "@upstash/context7-mcp"]
      }
    }
  }
}
```

The companion `~/.config/opencode/cli.json`:

```jsonc
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "theme": {
    "name": "opencode",
    "mode": "dark"
  }
}
```

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Configuration not taking effect | Priority issue | Run `opencode debug config` and search from the end of the array backward; project-level and `.opencode/` configuration outranks the global one |
| An entire file seems to be ignored | Broken JSON syntax | The file is not loaded at all; use JSONC or check your commas and quotes |
| Used `provider.options` | v1 syntax | Still works, but write `providers.<id>.settings` in new configuration |
| Used the singular `permission` | v1 syntax | Still works; write the `permissions` rule array in new configuration |
| Permission rules don't match shell commands | The action name was written as `bash` | Use `shell` in the `permissions` array |
| Variable replaced with an empty string | Environment variable missing or file unreadable | Confirm the variable is set and the path is relative to the directory containing the configuration file |
| Theme configuration has no effect | `theme` was written in the main config | Move it to `~/.config/opencode/cli.json` and use the object form |
| `cli.json` has no effect at all | Wrong field type, e.g. `theme` written as a string | `theme` must be a `{ "name", "mode" }` object |
| Changing `logLevel` does nothing | The field is ignored | Set `OPENCODE_LOG_LEVEL` at startup |
| Temporary environment variables have no effect | The background service is already running | Run `opencode service restart` with the variables set, or edit the configuration file |

---

## Lesson Summary

You learned:

1. The two config files: `opencode.json(c)` governs server/project configuration and `~/.config/opencode/cli.json` governs the terminal interface; `tui.json` serves only as a migration source
2. The 9-layer loading order of the main config, which merges rather than replaces, plus `OPENCODE_CONFIG`, `OPENCODE_CONFIG_CONTENT`, and `OPENCODE_CONFIG_DIR`
3. Model configuration: `model`, `default_agent`, and `agents.title.model` (which replaces `small_model`)
4. Provider configuration: `providers.<id>.settings`, model-level overrides, and `provider.use` under `policies`
5. The `permissions` array, `instructions`, and `mcp.servers`
6. Behavior switches: `formatter` must be turned on manually, `websearch`, and `compaction`
7. Variable substitution with `{env:}` and `{file:}`, and verifying configuration sources with `opencode debug config`

---

## Next Lesson Preview

> In the next lesson, [5.1b Advanced Configuration](/en/5-advanced/01b-config-advanced), we'll get to the bottom of the multi-layer merge rules:
>
> - How exactly arrays, objects, and scalars merge across layers
> - Advanced syntax for `agents`, `providers`, and `mcp.servers` (including `pool`, `codemode`, `timeout`, and `oauth`)
> - `plugins` and the strict `plugin.use` permission policy, `experimental` switches, and TUI feature flags in `cli.json`
> - The lookup table of fields that stopped working between v1 and `v2.5.1`

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Feature | File Path | Lines |
| --- | --- | --- |
| Main config recognizes only `opencode.json` / `opencode.jsonc` | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/discovery.ts#L13) | 13 |
| Loading order: integration → remote → global → explicit → project → overlay directory → inline → managed | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L400-L423) | 400-423 |
| `.json` before `.jsonc` in the same directory | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L303-L310) | 303-310 |
| Managed directories, MDM preferences, personal project overlay directory | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/discovery.ts#L28-L74) | 28-74 |
| Environment variables passed to the config service | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L122-L134) | 122-134 |
| `OPENCODE_CONFIG_DIR` overrides the global config directory | [`packages/util/src/global.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/global.ts#L77-L80) | 77-80 |
| Main config top-level schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L27-L126) | 27-126 |
| Automatic v1 key conversion and diagnostics | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L58-L255) | 58-255 |
| Both forms of `model`: string and object | [`packages/schema/src/config/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/model.ts#L12-L39) | 12-39 |
| Where `default_agent` takes effect | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L68-L69) | 68-69 |
| The `plan` Agent is read-only and may write only to the plan directory | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L22-L37) | 22-37 |
| `small_model` migration to `agents.title.model` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L138-L152) | 138-152 |
| Automatic selection and fallback for the title model | [`packages/core/src/session/context.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/context.ts#L129-L164) | 129-164 |
| Provider schema (`settings`, `headers`, `body`, `models`) | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L10-L126) | 10-126 |
| Known `settings` fields and pass-through of the rest | [`packages/schema/src/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/provider.ts#L80-L104) | 80-104 |
| `provider.options` converted to `providers` | [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L120-L146) | 120-146 |
| `enabled_providers` / `disabled_providers` converted to `policies` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L449-L494) | 449-494 |
| Bedrock `region` and `profile` | [`packages/ai/src/protocols/utils/bedrock-auth.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/protocols/utils/bedrock-auth.ts#L120-L166) | 120-166 |
| `update` policy reads only global config; defaults to `notify` | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L127-L206) | 127-206 |
| `permissions` rule schema | [`packages/schema/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/permission.ts#L56-L67) | 56-67 |
| v1 `permission` / `tools` converted to a rule array | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L562-L611) | 562-611 |
| Tool name rewriting (`bash` → `shell`, etc.) | [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L29-L41) | 29-41 |
| Last match overrides earlier matches; default `ask` | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission/policy.ts#L104-L135) | 104-135 |
| `instructions` merge and de-duplication, glob and URL | [`packages/core/src/config/plugin/instruction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/instruction.ts#L105-L172) | 105-172 |
| `mcp.servers` schema | [`packages/schema/src/config/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/mcp.ts#L19-L22) | 19-22 |
| Local and remote server fields | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L26-L76) | 26-76 |
| v1 flat `mcp.<name>` moved under `mcp.servers` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L273-L329) | 273-329 |
| `formatter` off by default; must be enabled explicitly | [`packages/core/src/config/plugin/formatter.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/formatter.ts#L29-L58) | 29-58 |
| `websearch` values | [`packages/schema/src/config/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/websearch.ts#L6-L16) | 6-16 |
| `compaction` schema | [`packages/schema/src/config/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/compaction.ts#L6-L27) | 6-27 |
| `compaction` runtime defaults | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/compaction.ts#L276-L284) | 276-284 |
| Buffer defaults (15%, at least 16000) | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/compaction.ts#L1225-L1233) | 1225-1233 |
| `cli.json` schema URL | [`packages/cli/src/config/schema.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/schema.ts#L4-L9) | 4-9 |
| `cli.json` path, `OPENCODE_CLI_CONFIG_CONTENT`, deep merge | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L26-L66) | 26-66 |
| Deep merge implementation | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L118-L138) | 118-138 |
| TUI schema for `theme` and `keybinds` | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L70-L99) | 70-99 |
| Legacy `tui.json` migration to `cli.json` | [`packages/cli/src/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/migrate.ts#L100-L116) | 100-116 |
| Migration field mapping | [`packages/cli/src/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/migrate.ts#L160-L258) | 160-258 |
| Skipped legacy top-level fields such as `logLevel` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L46-L56) | 46-56 |
| `OPENCODE_LOG_LEVEL` | [`packages/util/src/observability/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability/logging.ts#L164-L173) | 164-173 |
| `share` still in the schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L43-L52) | 43-52 |
| Session sharing removed | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L127-L129) | 127-129 |
| `{env:VAR}` and `{file:path}` substitution | [`packages/core/src/config/variable.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/variable.ts#L27-L96) | 27-96 |
| `opencode debug config` output and redaction | [`packages/cli/src/commands/handlers/debug/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/config.ts#L10-L18) | 10-18 |
| Redaction rules | [`packages/cli/src/commands/handlers/debug/redact.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/redact.ts#L1-L20) | 1-20 |
| Config hot reload | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L478-L488) | 478-488 |
| TUI `/reload` command | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1130-L1145) | 1130-1145 |

**Key Constants**:
- `names = ["opencode.json", "opencode.jsonc"]` (`core/src/config/discovery.ts`): the main config file names
- `unsupportedTopLevel = ["logLevel", "server", "subagent_depth", "layout"]` (`core/src/config/normalize.ts`): legacy top-level fields skipped during normalization
- `SchemaURL = "https://opencode.ai/v2/cli.json"` (`cli/src/config/schema.ts`): schema URL of the terminal UI configuration

**Key Functions**:
- `Config.latest(entries, key)`: returns the last config document that defines the key; this is what implements "later overrides earlier" for scalar fields
- `ConfigNormalize.normalize(input)`: converts v1 key names to the v2 structure and emits diagnostics
- `ConfigVariable.substitute()`: performs `{env:}` and `{file:}` substitution

</details>
