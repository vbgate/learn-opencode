---
title: "5.1b Advanced Configuration: Merge Rules & v2 Keys"
subtitle: "Complete opencode.json Reference"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.1b"
duration: "24 minutes"
level: "Advanced"
description: "Master OpenCode v2 advanced config: merge rules, agents, providers (discovery, realtime, context caps), mcp.servers, plugins, managed and Console config."
tags:
  - "Configuration"
  - "JSON"
  - "Advanced"
prerequisite:
  - "5.1a Configuration Basics"
---

# 5.1b Advanced Configuration

> Master OpenCode's advanced configuration to build a fully customized development environment. This lesson is aligned with the OpenCode `v2.6.3` source code and assumes you have already read [5.1a Configuration Basics](/en/5-advanced/01a-config-basics).

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/config-advanced-notes.mini.webp" alt="5.1b Advanced Configuration Study Notes" data-zoom-src="/images/5-advanced/config-advanced-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Explain, when multiple config layers merge, which fields are overridden, which are concatenated, and which are deep-merged
- Write advanced configuration for `agents`, `providers`, and `mcp.servers`
- Use `policies` and `plugin.use` to control where plugins and Providers may come from
- Tell `experimental` switches apart from the TUI feature flags in `cli.json`
- Take a v1 config and work out which fields no longer work and what to replace them with

---

## Your Current Challenges

- The same setting is defined both globally and in the project, and the result isn't what you expected
- You want to configure timeouts or OAuth for an MCP server, or let several directories share one connection
- You want to restrict loading to company-approved plugins
- You want to know which fields in a v1 config no longer take effect in `v2.6.3`

---

## When to Use This

- When you need to: take full control of OpenCode's behavior and manage configuration across multiple projects
- And don't want to: be constrained by the defaults, or step on old fields after an upgrade

---

## Interface Configuration

### `cli.json`: The Only File the Terminal UI Reads

All terminal interaction and TUI appearance preferences live in the single global `~/.config/opencode/cli.json`:

- There is only the global one; there is no project level. v2 no longer reads a `tui.json` inside a project, and interface fields must not be written into `opencode.json` either.
- Its location follows `XDG_CONFIG_HOME` and can be changed with `OPENCODE_CONFIG_DIR`.
- At load time the file is read first, then the environment variable `OPENCODE_CLI_CONFIG_CONTENT` (inline JSON) is deep-merged on top.
- Settings you adjust through `/settings` in the TUI (or `Ctrl+P` → Open settings) are written back automatically.

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "theme": {
    "name": "opencode",
    "mode": "system"
  },
  "session": {
    "verbosity": "low",      // Granularity for collapsing/expanding tool calls and thinking activity: low | medium | high
    "thinking": "hide",      // Collapse or expand model thinking blocks by default: hide | show
    "grouping": "auto",      // Whether to merge consecutive read/search tool calls automatically: auto | none
    "tps": true
  },
  "attention": {
    "notifications": true,   // Send system notifications when confirmation is needed or work completes
    "sound": true,           // Play alert sounds
    "volume": 0.4,           // Volume, 0 ~ 1
    "sound_pack": "opencode.default"
  },
  "diffs": {
    "view": "auto",
    "wrap": "word"
  },
  "scroll": {
    "speed": 3,
    "acceleration": false
  },
  "cursor": {
    "style": "block",
    "blinking": true
  },
  "keybinds": {
    "leader": "ctrl+x",
    "session.new": "<leader>n"
  }
}
```

### Session Display `session`

| Field | Type | Description | Default |
| --- | --- | --- | --- |
| `session.verbosity` | `"low"` / `"medium"` / `"high"` | Conversation activity display granularity. `low` collapses consecutive tool calls and thinking into a single summary; `medium` keeps the groups without wrapping them in an outer roll-up summary; `high` expands exploration (`read`/`glob`/`grep`/`webfetch`/`websearch`) and instruction groups by default | `"low"` |
| `session.thinking` | `"hide"` / `"show"` | Whether model thinking (Reasoning) is expanded by default | `"hide"` |
| `session.grouping` | `"auto"` / `"none"` | Merge adjacent exploration tool calls automatically, or show every call on its own | `"auto"` |
| `session.image_preview` | boolean | Whether image attachments and tool output images are previewed inline in the transcript | `false` (`true` when `rich_media` is enabled) |
| `session.tps` | boolean | Show tokens generated per second (Tokens/sec) during streaming output | `true` |
| `session.new_location` | `"launch"` / `"inherit"` | Whether a new session starts in the TUI launch directory or inherits the directory of the current active session | `"launch"` |
| `session.permissions` | `"prompt"` / `"autoaccept"` | Ask for each permission request, or approve them automatically | `"prompt"` |

### Other Common `cli.json` Fields

| Field Group | Core Fields | Description & Defaults |
| --- | --- | --- |
| `theme` | `name`, `mode` (`"system"` / `"dark"` / `"light"`) | Theme name (default `"opencode"`; choose `"opencode-classic"` for the legacy palette—see the [Theme List](/en/5-advanced/06a-themes)) and color mode |
| `keybinds` | Dot-separated command IDs | v2 keybind mapping; see the next section |
| `leader` | `timeout` (positive integer, milliseconds) | How long to wait for the next key after the leader key is pressed; default `2000` |
| `scroll` | `speed` (`>= 0.001`), `acceleration` (boolean) | Mouse wheel scroll step (default `3`) and inertial acceleration toggle (default `false`) |
| `diffs` | `source`, `view` (`"auto"` / `"split"` / `"unified"`), `wrap` (`"word"` / `"none"`), `tree`, `single`, `fullscreen` | Diff viewer layout, wrapping, file tree, and single-file mode |
| `tabs` | `mode` (`"auto"` / `"on"` / `"off"`), `scope` (`"cwd"` / `"global"`), `layout`, `indicators` | Session tab bar toggle and layout (the legacy key `tabs.enabled` remains compatible) |
| `prompt` | `editor`, `paste` (`"compact"` / `"full"`), `image_preview`, `hints` | Editor context attachment, collapsed summaries for large pastes, image previews, and footer shortcut hints |
| `terminal` | `title` (boolean), `copy` (`"manual"` / `"select"`) | Terminal window title sync and copy-on-select (default `"manual"` on Windows, `"select"` on other platforms) |
| `cursor` | `style` (`"block"` / `"underline"` / `"line"` / `"default"`), `blinking` (boolean) | Cursor shape (default `"block"`) and blinking (default `true`; no effect when `style` is `"default"`) |
| `experimental` | Boolean key-value pairs | TUI-side feature flags, such as `rich_media`; see below |
| `plugins` | Array of strings or `{ package, options }` | TUI-only external plugins and disable directives |
| Top-level toggles | `animations`, `highlights`, `mouse` | Animations toggle (runtime default `true`), release highlights notifications (default `true`), and terminal mouse capture (default `true`) |

For the full field list (`attention.sounds`, `mini`, `debug`, etc.), see the [Configuration Reference](/en/appendix/config-ref).

### Keybindings: Dot-Separated Command IDs

v2 keybind command IDs use dot-separated naming across the board, written under `keybinds` in `cli.json`:

```jsonc
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "keybinds": {
    "leader": "ctrl+x",
    "session.new": "<leader>n",
    "session.compact": "<leader>c",
    "model.list": "<leader>m",
    "agent.list": "<leader>a",
    "session.interrupt": "escape"
  }
}
```

A value can be a single binding string, a comma-separated list of multiple bindings, an array, or an object carrying `preventDefault`; setting it to `"none"` or `false` disables the binding.

| Command ID | Default Keys | Function |
| --- | --- | --- |
| `leader` | `ctrl+x` | Leader prefix key |
| `app.exit` | `ctrl+c,ctrl+d,<leader>q` | Exit the application |
| `command.palette.show` | `ctrl+p,ctrl+shift+p,super+k` | Command palette |
| `session.new` | `<leader>n` | New session |
| `session.list` | `<leader>l` | Session list |
| `session.interrupt` | `escape` | Interrupt the current operation |
| `session.compact` | `<leader>c` | Compact the session |
| `session.background` | `ctrl+b` | Move a blocking tool to the background |
| `model.list` | `<leader>m` | Model list |
| `agent.list` | `<leader>a` | Agent list |
| `agent.cycle` | `shift+tab` | Switch Agent |
| `session.undo` | `<leader>u` | Undo message |
| `session.redo` | `<leader>r` | Redo message |
| `input.submit` | `return` | Send message |
| `input.newline` | `shift+return,ctrl+return,alt+return,ctrl+j` | Insert newline |
| `diff.open` | `none` | Open the Diff viewer (unbound by default) |
| `prompt.skills` | `none` | Open the Skill picker (unbound by default) |
| `opencode.settings` | `none` | Open settings (`/settings` works as well) |

For the full list, see the [Keyboard Shortcuts Reference](/en/appendix/keybinds); for the tutorial, see [5.6b Keybindings](/en/5-advanced/06b-keybinds).

### Migrating the Legacy `tui.json`

`tui.json` / `tui.jsonc` are v1 file names. `v2.6.3` no longer reads them as configuration; it reads the `tui.json` in the global directory only once, during migration, so stop treating them as the recommended way to configure things:

- When `cli.json` does not exist yet: the first launch reads the legacy `~/.config/opencode/tui.json` and the `kv.json` in the state directory, migrates the theme, legacy underscore keybinds, `scroll_speed`, `diff_style`, `attention`, and thinking and grouping preferences over, and generates `cli.json`.
- When `cli.json` already exists: startup normalizes it in place, migrating the legacy `terminal.copy_on_select` to `terminal.copy` and renaming any leftover legacy underscore keybind names to v2 dot-separated names.

For the theme part, see [5.6a Theme System](/en/5-advanced/06a-themes).

---

## Multi-Layer Merging: Who Has the Final Say

The layers you deal with most often, from lowest to highest priority, are: global `~/.config/opencode/opencode.json(c)` → direct project `opencode.json(c)` → project `.opencode/opencode.json(c)` → environment variables and inline content (`OPENCODE_CONFIG`, `OPENCODE_CONFIG_CONTENT`) → managed policies. For the complete 9-layer order, see [5.1a Configuration Basics](/en/5-advanced/01a-config-basics).

The hard part isn't the order—it's that **keys of different types merge in different ways**:

| Key | Merge Behavior |
| --- | --- |
| Scalars or whole values such as `model`, `default_agent`, `shell`, `timezone`, `automations`, `warming`, `websearch`, `tool_output`, and `snapshots` | Replaced whole. The last document that defines the key is taken; there is no field-by-field merging |
| `compaction`, `media.image` | Overridden field by field. Fields not written at a higher layer keep the lower layer's value |
| `permissions` | The rule arrays from every layer are **concatenated** in load order. The last match wins, so project rules come after global rules |
| `policies` | The direction is reversed. The earlier a layer loads, the higher its priority: managed policies > integration-injected > global > project |
| `agents.<id>` | Overridden field by field. `permissions` is appended after the global rules; `disabled: true` removes the Agent outright |
| `providers.<id>` | Overridden field by field. `settings` and `body` are deep-merged; `headers` are merged key by key, case-insensitively; `discovery` is taken whole from the last document that defines it |
| `mcp.servers.<name>` | **Replaced whole.** When a higher layer defines a server with the same name, the lower layer's entire definition is discarded |
| `mcp.timeout` | Overridden item by item: `startup`, `catalog`, `execution` |
| `formatter` | A boolean resets all the layers before it; an object merges by name (see below) |
| `commands.<name>`, `references.<name>` | Overridden by name |
| `instructions`, `plugins`, `watcher.ignore` | **Concatenated** across layers. `instructions` is de-duplicated; in `plugins`, `-package-name` removes a plugin loaded earlier |
| Feature flags under `experimental` | Taken as one block. Only the highest-priority document that defines `experimental` counts; it is not merged key by key with the other layers |

### An Example

Global `~/.config/opencode/opencode.jsonc`:

```jsonc
{
  "model": "anthropic/claude-sonnet-4-6",
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" }
  ],
  "agents": {
    "reviewer": { "description": "Code review", "mode": "subagent", "steps": 10 }
  },
  "providers": {
    "anthropic": {
      "settings": { "apiKey": "{env:ANTHROPIC_API_KEY}", "timeout": 600000 }
    }
  },
  "mcp": {
    "servers": {
      "docs": { "type": "remote", "url": "https://mcp.example.com/mcp", "codemode": false }
    }
  }
}
```

Project `.opencode/opencode.jsonc`:

```jsonc
{
  "permissions": [
    { "action": "shell", "resource": "git *", "effect": "allow" }
  ],
  "agents": {
    "reviewer": { "model": "anthropic/claude-haiku-4-5" }
  },
  "providers": {
    "anthropic": {
      "settings": { "baseURL": "https://gw.example.com/anthropic" }
    }
  },
  "mcp": {
    "servers": {
      "docs": { "type": "remote", "url": "https://mcp.example.com/mcp" }
    }
  }
}
```

The merged result:

| Field | Final Result | Why |
| --- | --- | --- |
| `model` | `anthropic/claude-sonnet-4-6` | Not written in the project, so the global value is kept |
| `permissions` | 3 rules, with `git *` allowed | The arrays are concatenated, and project rules come last |
| `agents.reviewer` | Both `steps: 10` and `model` are present | Overridden field by field |
| `providers.anthropic.settings` | `apiKey`, `timeout`, and `baseURL` are all present | Deep merge |
| `mcp.servers.docs.codemode` | Back to the default `true` | The whole server definition was replaced by the project, so the global `false` is gone |

To confirm the actual result, use `opencode debug config` to view each layer's raw content; see [5.22 Debugging & Diagnostics](/en/5-advanced/22-debugging).

### Managed Configuration and Enterprise Distribution

Beyond the local files above, `v2.6.3` also has three kinds of configuration delivered by an administrator or an organization:

| Source | Location | When Loaded |
| --- | --- | --- |
| Managed config directory | macOS `/Library/Application Support/opencode`, Linux `/etc/opencode`, Windows `<system-drive>\ProgramData\opencode` | Whenever the directory exists |
| macOS MDM preferences | `/Library/Managed Preferences/[<user>/]ai.opencode.managed.plist`; the user-level file is looked up first, then the machine-level one | macOS only |
| Windows Group Policy | The `Config` string value (a JSON document) under the registry key `HKLM\SOFTWARE\Policies\opencode`, read through the 64-bit view | Windows only |

Three rules:

1. **For regular settings, they sit at the top**: the three sources' regular settings are loaded after `OPENCODE_CONFIG_CONTENT` and override all local configuration. Among the three, Group Policy outranks MDM preferences, and MDM preferences outrank the managed config directory.
2. **For policies, they are just as authoritative**: the `policies` carried by the three sources are split out and loaded first, so under the "earliest loaded wins" rule they take precedence over every local policy—project files cannot get around them.
3. **A custom system directory skips the last two**: `Config.Options.system` is a programmatic option (not a command-line flag). When set to a directory path, only that directory is read, and MDM preferences and Group Policy are skipped; when set to `false`, none of the three are read.

Windows Group Policy is new in `v2.6.3`: the Bun build reads the registry directly through `RegGetValueW` in `advapi32.dll`; the Node build falls back to invoking `reg.exe`, where non-ASCII characters may not be read accurately. Only administrators can write to HKLM.

### Console Workspace Configuration

After you sign in to OpenCode Console and connect a workspace, OpenCode pulls the workspace configuration from `GET /api/v2/config` and merges it in as a standalone "integration document":

- **What it can carry**: only allowlisted keys—`providers`, `model`, `default_agent`, `agents`, `mcp`, `compaction`, `tool_output`, `media`, `warming`, `policies`, and `websearch`. Keys that could execute programs or loosen permissions on this machine (`plugins`, `commands`, `shell`, `permissions`, etc.) are kept out.
- **What gets stripped**: `apiKey`, `authToken`, `accessToken`, and `env` are removed from Provider settings so that the Console connection's own credentials are used uniformly; the default model may only reference a Provider defined by the document itself; `allow` rules inside Agents are dropped; and only remote MCP servers are kept.
- **Priority**: its settings load before the global configuration, so both user and project configuration can override them; its `policies` come right after the managed policies, which are the only ones that can outrank it. Even when an `integration.use` policy rejects the document, the policies inside it are kept.
- **Refresh**: projects in the same workspace share one cache, refreshed after 5 minutes by default; switching credentials, disconnecting, or a 404 replaces the whole document.

---

## Behavior Configuration

### Compaction Configuration

Controls context compaction behavior:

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
| `background` | Pre-generate a summary in the background as usage approaches the threshold. Summaries that go unused still cost tokens | `true` |
| `buffer` | Headroom reserved before compaction is triggered: a percentage string or a token count | `15%` of the window (at least `16,000` tokens when the window is ≥ 32k) |
| `keep.tokens` | Token budget of recent conversation kept when compacting | `15000` |

The legacy fields `compaction.prune` and `compaction.tail_turns` have been removed. See [5.20 Context Compaction](/en/5-advanced/20-compaction) for details.

### Watcher Configuration

Ignore patterns for the file watcher:

```json
{
  "watcher": {
    "ignore": ["node_modules/**", "dist/**", ".git/**", "*.log"]
  }
}
```

Use glob syntax to exclude noisy directories and reduce file-watching overhead. Across configuration layers, `ignore` entries are concatenated.

### Instructions Configuration

Specify additional instruction files that take effect alongside `AGENTS.md`:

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

Glob patterns and URLs are supported. Relative paths are resolved upward from the current directory to the project root; when no project is discovered, they are resolved relative to the global config directory. Across configuration layers, the `instructions` from each layer are merged and de-duplicated.

### References Configuration

Use `references` to give a project extra local directory or Git repository context:

```jsonc
{
  "references": {
    "design-system": {
      "path": "../design-system",
      "description": "Team component library and design guidelines"
    },
    "upstream": {
      "repository": "https://github.com/example/upstream.git",
      "branch": "main",
      "description": "Upstream implementation reference",
      "hidden": true
    }
  }
}
```

Local references use `path`; Git references use `repository` and may specify `branch`. References that carry a `description` are added to the system context; `hidden: true` only hides them from `@` autocomplete. Relative `path` values are resolved from the directory containing the configuration file. The legacy singular key `reference` is deprecated; use `references`.

### Server Settings Don't Belong in the Configuration

The v1 top-level `server` (`port`, `hostname`, `mdns`, `cors`, etc.) is skipped during normalization in `v2.6.3`. There are now two ways to set it:

```bash
# Foreground server: use command-line arguments
opencode serve --port 4096 --hostname 0.0.0.0 --cors http://localhost:5173

# Background service: write it into the service configuration; takes effect on the next start
opencode service set hostname 0.0.0.0
opencode service set port 4096
```

The configurable keys for the background service are `disabled`, `remote`, `hostname`, `port`, `password`, `cors`, and `env`. The `opencode web` command has been removed; pointing a browser at the same port that `opencode serve` listens on gives you the web interface. See the [CLI Command Reference](/en/appendix/cli) for details.

### Sharing Has Been Removed

The `/share` command is gone, and the session sharing service has been shut down. The `share` and `enterprise` fields are still accepted by the schema (the legacy key `autoshare` is converted to `share`), but nothing reads them at runtime; leaving them in place raises no error and has no effect. To export a session transcript, use `opencode session export`.

### Other Top-Level Keys at a Glance

| Field | Type | Description | Default |
| --- | --- | --- | --- |
| `shell` | string | Path to the shell executable used by default by the terminal and the `shell` tool | System default shell |
| `timezone` | string | IANA timezone used by scheduled tasks and scheduling, e.g. `"Asia/Shanghai"` | Server local timezone |
| `update` | `"disable"` / `"notify"` / `"auto"` | Update policy: disabled, notify only, or install updates automatically; read only from global config | `"notify"` |
| `snapshots` | boolean | Whether to enable the Git snapshot mechanism used for `/undo` and reverting | Enabled |
| `automations` | boolean | Whether to enable `/automation` automations. Set to `false` to turn them off globally; see [Automations](/en/3-workflow/05-automations) | `true` |
| `warming` | boolean or object | Whether to keep the Prompt Cache warm for recently active sessions with lightweight keep-alive requests | `false` |
| `media.image` | object | Image preprocessing settings: `auto_resize`, `max_width`, `max_height`, `max_base64_bytes` | - |
| `tool_output` | object | Truncation thresholds for long tool output: `max_lines`, `max_bytes` | `2000` lines / `51200` bytes (50 KiB) |
| `worktree.directory` | string | Parent directory for creating local Git worktrees (relative paths are resolved from the main repository root) | - |
| `skills` | string[] | Additional local paths or URLs to discover Skills from | `[]` |
| `identities` | object | Enterprise identity sources (OIDC login or command-line token retrieval), referenced by Providers and remote MCP servers through `identity`; available by default since `v2.6.3`, no flag needed | - |

---

## Feature Configuration

### Provider Configuration

Configure AI Provider endpoints, request parameters, retry timeouts, certificates, and custom models. The v2 key name is `providers` (plural):

```jsonc
{
  "providers": {
    "anthropic": {
      "settings": {
        "apiKey": "{env:ANTHROPIC_API_KEY}",
        "timeout": 600000,
        "cache": {
          "ttl": "1h"
        }
      },
      "headers": {
        "X-Custom-Header": "value"
      },
      "models": {
        "claude-sonnet-4-6": {
          "disabled": false,
          "limit": {
            "context": 200000,
            "output": 64000
          }
        }
      }
    }
  }
}
```

#### Provider-Level Fields

| Field | Type | Description |
| --- | --- | --- |
| `name` | string | Provider display name |
| `canonical` | string | Inherits the default configuration and model catalog of another built-in Provider |
| `env` | string[] | List of environment variable names checked to auto-detect the API Key |
| `package` | string | Adapter package name (e.g. `@opencode/ai/providers/openai-compatible` or `aisdk:@ai-sdk/...`) |
| `compatibility` | object | Default compatibility capability overrides for all models under this Provider (model-level `compatibility` can override them individually) |
| `settings` | object | Provider runtime parameters (`apiKey`, `baseURL`, `timeout`, etc.); other unknown keys are passed through to the underlying Provider adapter |
| `headers` | `Record<string, string>` | Custom HTTP headers attached to every request |
| `body` | `Record<string, Json>` | Extra fields merged into the request JSON body |
| `identity` | string | References an identity ID from the top-level `identities`, sending its token as `Authorization: Bearer` (available by default since `v2.6.3`; no flag needed) |
| `discovery` | `{ format, path? }` | Discovers models dynamically from the gateway's model list; see "Gateway Model Discovery `discovery`" below |
| `models` | `Record<string, ModelConfig>` | Overrides or adds model configuration by model ID (supports `modelID`, `type`, `family`, `name`, `releaseDate`, `package`, `compatibility`, `realtime`, `settings`, `headers`, `body`, `capabilities`, `variants`, `cost`, `limit`, `disabled`) |

To give a model its own endpoint, write `models.<model-id>.settings.baseURL`. When a Provider-level `baseURL` is configured, it replaces the endpoint of every model in the catalog; model-level `settings` are applied afterwards and still win.

#### Gateway Model Discovery `discovery`

A custom Provider doesn't have to list its models one by one; use `discovery` to have OpenCode read the gateway's own model list:

```jsonc
{
  "providers": {
    "company": {
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": { "baseURL": "https://gateway.example.com/v1" },
      "identity": "acme",
      "discovery": { "format": "openai" }
    }
  }
}
```

| `format` | What Is Read | Default Location When `path` Is Omitted |
| --- | --- | --- |
| `openai` | Model IDs (following `has_more` and `last_id` pagination) | The baseURL path plus `/models` |
| `openrouter` | Besides model IDs: context and output limits, input modalities, tool and reasoning support, and pricing | The baseURL path plus `/models` |
| `litellm` | LiteLLM's model info; falls back to the plain list when the key cannot read model info | The baseURL path with a trailing `/v1` removed, plus `/v1/model/info` |

`path` is the path of the model list on the baseURL **host**—it is not appended to the baseURL, and it cannot point at another host. Taking `"baseURL": "https://gw.example.com/openai/v1"` as an example:

| `discovery` | Actual Request |
| --- | --- |
| `{ "format": "openai" }` | `https://gw.example.com/openai/v1/models` |
| `{ "format": "litellm" }` | `https://gw.example.com/openai/v1/model/info` |
| `{ "format": "openai", "path": "/models" }` | `https://gw.example.com/models` |

Key points:

- Discovery requests authenticate the same way as chat: the `identity` token first, then the key saved in `/connect`, an `env` variable, or `settings.apiKey`, and they carry the Provider's `headers`.
- Information the gateway does not report is filled in from models.dev by model ID (with or without the `provider/` prefix); pricing is not filled in, because the gateway may bill differently.
- Entries you write under `models` take precedence over discovered values.
- The list refreshes every 10 minutes, and also whenever the configuration, a key, or the login state changes; if the gateway is down, the last list is kept in use.

The built-in `litellm`, `kong`, `portkey`, and `bifrost` Providers discover their models themselves and ignore `discovery`. Of these, `litellm` and `kong` are available by default, while `portkey` and `bifrost` still require their respective experimental flags to be enabled.

<AdInArticle />

#### Realtime Models `realtime`

`models.<id>.realtime` declares how a realtime (voice) model is connected: `protocol` (such as `openai-realtime` or `gemini-live`), optional `transports` (`webrtc`, `websocket`), and `auth` (`ephemeral`, `none`, `direct`). Models without `realtime` do not appear in the voice model list.

#### Model Context Limits and the Built-in Cap Plugins

A model's usable window is the smaller of `limit.input` and `limit.context`; if only one of them is set, that one is used. In configuration, `limit` is overridden field by field—`context`, `input`, and `output` are each independent.

`v2.6.3` ships two built-in plugins that apply default caps to some models:

| Plugin ID | Scope | Cap |
| --- | --- | --- |
| `opencode.provider.claude-context-caps` | Models whose `family` starts with `claude`, from any Provider | When the window exceeds 432,000, `limit.context` is capped at 432,000 |
| `opencode.provider.openai-context-caps` | OpenAI models accessed through a ChatGPT or legacy Codex login: models before Astra and GPT-6.1 | Input cap of 272,000 |
| Same as above | GPT-6.1 and newer models (Sol and Terra using an API key directly also count) | Input cap of 500,000 |
| Same as above | GPT models on other Providers | The context length corresponding to the first price increase in the catalog |

Both plugins act only on models whose window **exceeds** the cap; models whose window is already smaller are left as is.

::: tip To opt out of a cap entirely, disable the corresponding plugin
Turn the built-in plugin off with a `-` prefix in `plugins`; other plugins are unaffected:

```jsonc
{
  "plugins": ["-opencode.provider.openai-context-caps"]
}
```

The same goes for the Claude cap: write `"-opencode.provider.claude-context-caps"`. These two IDs are not on the protected list and can be removed; `opencode.provider.opencode` (the Console connection) and `opencode.config.policy` (policy enforcement) cannot.
:::

Going by the registration order in the source code, values you write explicitly under `models.<id>.limit` are applied after the cap plugins above (the source comment reads: "Keep explicit model overrides in their late registration position, after external model transforms"). So when you widen the window for a single model, write `limit` directly and set `input` and `context` together: raising only `context` leaves the window stuck at the original `input`.

::: warning Removed v1 Provider Fields
v1's `whitelist`, `blacklist`, and `id` are no longer supported in v2 (safely skipped during normalization). To disable an individual model, use `models.<id>.disabled: true` instead; to govern access to an entire Provider, use a `provider.use` rule under top-level `policies`.
:::

### Permissions and Policies

#### Tool Permissions `permissions`

The key name in `v2.6.3` is `permissions` (plural). Its value is an ordered array of rules, and each rule has three required fields: `action`, `resource`, and `effect`.

```jsonc
{
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git *", "effect": "allow" },
    { "action": "shell", "resource": "rm -rf *", "effect": "deny" }
  ]
}
```

- `action`: the tool or action name, such as `"read"`, `"edit"`, `"shell"` (formerly `bash`), `"subagent"` (formerly `task`), `"glob"`, `"grep"`, `"webfetch"` (Code Mode `fetch()`), `"websearch"`, `"execute"` (the Code Mode sandbox), `"opencode_api"` (Code Mode calls to `opencode:///api/...`, since `v2.7.0`), `"external_directory"`, `"skill"`, `"artifact_publish"`, or `"*"`.
- `resource`: a wildcard resource pattern (file paths support `~` and `$HOME` expansion; shell rules match command text).
- `effect`: `"allow"` (permit automatically), `"ask"` (prompt every time), or `"deny"` (refuse outright).

v1's `permission` object syntax and the `tools` switches still work; they are automatically expanded into an array of rules at load time, and the legacy tool names are renamed as well (`bash` → `shell`, `task` → `subagent`, `write`/`patch`/`apply_patch` → `edit`). For detailed usage, see [5.5 Permission Control](/en/5-advanced/05-permissions).

#### Access Policies `policies`

Top-level `policies` let an organization or an individual govern access to Providers, tools, MCP, Skills, plugins, and remote connections in detail. Each statement takes the form `{ "action": "...", "resource": "...", "effect": "allow" | "deny" }`:

| `action` | What `resource` Matches | Description |
| --- | --- | --- |
| `provider.use` | Provider ID (e.g. `openai`) | Controls which model Providers may or may not be used |
| `tool.use` | `<tool>:<input>` (e.g. `shell:git *`) | Organization-enforced tool access control |
| `mcp.use` | MCP server name | Controls whether connecting to a given MCP server is allowed |
| `skill.use` | Skill ID | Controls whether loading a given Skill is allowed |
| `plugin.use` | Plugin target (package name, Git/URL, or absolute path) | Controls whether external plugins may be loaded (**strict source validation enforced since `v2.5.0`**) |
| `websearch.use` | Web search provider ID (e.g. `opencode`, `exa`) | Controls which search backends may be used |
| `integration.connect` / `integration.use` | Integration ID or `<integration>#<account>` | Controls which integration accounts may connect and deliver resources |
| `experimental.tool.auto` | `<tool>:<input>` | `deny` disables auto-approval; every call must be confirmed again |
| `experimental.permission.save` | `<tool>:<input>` | `deny` turns off persistent "Always allow" grants |
| `experimental.server.pair` | `"*"` | `deny` disables device pairing, remote connections, and remote access tunnels |

The legacy `enabled_providers`, `disabled_providers`, and `experimental.policies` still work and are merged automatically into top-level `policies`.

```jsonc
{
  "policies": [
    { "action": "plugin.use", "resource": "*", "effect": "deny" },
    { "action": "plugin.use", "resource": "@acme/approved", "effect": "allow" },
    { "action": "plugin.use", "resource": "acme-*", "effect": "allow" },
    // Git / URL sources must spell out the exact full source; "git+https://*.corp.com/*" will not work
    { "action": "plugin.use", "resource": "git+https://github.com/acme/repo.git", "effect": "allow" },
    { "action": "plugin.use", "resource": "/opt/plugins/*", "effect": "allow" }
  ]
}
```

::: danger Strict `plugin.use` Validation Rules in `v2.5.0+`
In `v2.5.0` and later, the server runs a strict policy evaluation before loading external plugins, closing off wildcard and alias bypasses:

1. **Resolve the real install target**: npm / Git declarations are resolved to their real installation source first; aliases such as `alias@npm:real-pkg` are validated against the real package name `real-pkg`; local paths go through `path.resolve` to eliminate `..`.
2. **No wildcard `allow` for Git / URL sources**: for sources with a protocol scheme (such as `git+https://...` or `github:...`), **no `allow` rule containing a `*` or `?` wildcard will match it**—apart from a bare `"*"`. You must write the exact, complete source string to allow it.
3. **`deny` matches twice**: `deny` rules are compared against both the resolved real target and the raw string as written in the configuration.
4. **Unresolvable specs are blocked outright**: if a plugin declaration cannot be resolved by npm, the plugin is rejected as long as the policies contain **any** `plugin.use` `deny` rule.
:::

### Agent Configuration

The v2 key name is `agents` (plural). You can define custom Agents or override built-in ones (such as `build`, `plan`, `explore`, `title`, and `compaction`):

```jsonc
{
  "agents": {
    "code-reviewer": {
      "description": "Read-only code review subagent",
      "mode": "subagent",
      "model": "anthropic/claude-sonnet-4-6",
      "system": "You are a strict code reviewer. Read only; never modify.",
      "steps": 15,
      "color": "#3B82F6",
      "request": {
        "body": {
          "temperature": 0.2
        }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" }
      ]
    }
  }
}
```

| Field | Type | Description |
| --- | --- | --- |
| `description` | string | A short description of the Agent, shown in the Agent picker |
| `mode` | `"primary"` / `"subagent"` / `"all"` | The Agent's role type |
| `model` | string or object | A dedicated model for this Agent (supports `"provider/model#variant"`) |
| `system` | string | System prompt persona instructions (replaces v1 `prompt`) |
| `request` | `{ headers?, body? }` | Extra request headers and request body parameters (such as `temperature` and `top_p`) |
| `steps` | positive integer | Maximum number of automatic iteration steps; once the limit is reached, the Agent outputs a final plain-text summary |
| `color` | `#RRGGBB` | Display color in the UI; v2 validates standard 6-digit hex color values (unsupported legacy theme color names are ignored and do not break the Agent) |
| `hidden` | boolean | Whether to hide this Agent from `@` autocomplete and the switcher |
| `disabled` | boolean | Whether to disable this Agent (replaces v1 `disable`) |
| `permissions` | rule array | Permission rules specific to this Agent, appended after the global `permissions` |

v1's `agent` (singular) and `mode` still work and are converted automatically at load time: `prompt` → `system`, `disable` → `disabled`, `temperature`/`top_p`/`options` → `request.body`, `permission` → `permissions`, and `maxSteps` → `steps`.

For detailed configuration, see [5.2 Custom Agents](/en/5-advanced/02a-agent-quickstart).

### Command Configuration

The v2 key name is `commands` (plural). Use it to define slash commands in the configuration file:

```jsonc
{
  "commands": {
    "test": {
      "template": "Run the tests and show any failures",
      "description": "Run tests",
      "agent": "build",
      "model": "anthropic/claude-sonnet-4-6"
    },
    "component": {
      "template": "Create a React component named $ARGUMENTS",
      "description": "Create a new component"
    }
  }
}
```

| Field | Type | Description |
| --- | --- | --- |
| `template` | string | Prompt template (required); supports variables such as `$ARGUMENTS` |
| `description` | string | Command description |
| `agent` | string | The Agent that runs the command |
| `model` | string or object | The model that runs the command |
| `subagent` | boolean | Whether to run as a Subagent (the legacy field `subtask` is kept as a deprecated alias) |

For detailed configuration, see [5.4 Slash Commands](/en/5-advanced/04-commands).

### Formatter Configuration

In `v2.6.3`, formatters are off by default and must be enabled explicitly:

```json
{ "formatter": true }
```

They can also be configured by name:

```jsonc
{
  "formatter": {
    "prettier": {
      "disabled": true
    },
    "custom-prettier": {
      "command": ["npx", "prettier", "--write", "$FILE"],
      "environment": {
        "NODE_ENV": "development"
      },
      "extensions": [".js", ".ts", ".jsx", ".tsx"]
    }
  }
}
```

Setting it to `false` disables formatting completely.

#### Multi-Layer Merge Rules

The layers of configuration are applied in order from lowest to highest, and `formatter` follows four rules when merging:

1. **A boolean resets the lower layers**: any layer that sets `formatter` to `true` or `false` wipes out every custom formatter previously configured at lower layers.
2. **Object layers stack by name**: a higher-layer object adding formatters does not erase other formatters from lower layers; fields left unspecified in a same-named entry keep inheriting from the lower layer or the built-in default.
3. **Environments merge, arrays are replaced**: for a same-named entry, `environment` is merged key by key, while `command` and `extensions`, once provided at a higher layer, replace the lower-layer arrays wholesale.
4. **Re-enabling must be explicit**: when a lower layer sets `"disabled": true`, overriding only `command` at a higher layer does not bring it back; you must explicitly write `"disabled": false`.

For detailed configuration, see [5.18 Code Formatters](/en/5-advanced/18-formatters).

### MCP Configuration

v2 puts all servers under `mcp.servers`:

```jsonc
{
  "mcp": {
    "timeout": {
      "startup": 30000,
      "catalog": 15000,
      "execution": 60000
    },
    "servers": {
      "github-remote": {
        "type": "remote",
        "url": "https://api.githubcopilot.com/mcp/",
        "pool": true
      },
      "stateful-remote": {
        "type": "remote",
        "url": "https://mcp.example.com/sse",
        "pool": false
      },
      "local-fs": {
        "type": "local",
        "command": ["npx", "-y", "@modelcontextprotocol/server-filesystem", "."],
        "pool": false
      }
    }
  }
}
```

#### Global and Per-Server MCP Fields

| Field | Applies To | Type | Description | Default |
| --- | --- | --- | --- | --- |
| `mcp.timeout` | Global / per-server | `{ startup?, catalog?, execution? }` | Stage-specific timeouts (in milliseconds) for connection setup, fetching the tool catalog, and tool execution; the single-number shorthand remains compatible | - |
| `type` | Required | `"local"` / `"remote"` | Local subprocess or remote HTTP/SSE server | - |
| `command` / `cwd` / `environment` | `local` | `string[]` / `string` / `Record<string, string>` | Launch command, working directory (relative paths are resolved against the workspace), and environment variables | - |
| `url` / `headers` / `oauth` / `identity` | `remote` | string / Record / object or `false` / string | Remote endpoint, custom headers, OAuth configuration (`false` turns it off), or an identity ID referenced from `identities` | - |
| `disabled` | Both | boolean | Whether to disable this MCP server | `false` |
| `codemode` | Both | boolean | Whether to expose this server's tools through Code Mode | `true` |
| `protocol` | Both | `"auto"` / `"legacy"` / `"2026-07-28"` | MCP protocol version negotiation strategy | `"auto"` |
| `pool` | Both | boolean | **Connection pooling toggle (`v2.5.0+`)**: shares a single connection across all directories whose configuration is exactly identical. Only takes effect when the `2026-07-28` protocol is negotiated (`"legacy"` is never pooled) and no `identity` is configured; local servers must additionally run in the local host environment | **Remote: `true` by default**; **Local: `false` by default** |

When `timeout` is omitted, `startup` and `catalog` default to `30000` milliseconds each, and `execution` defaults to 12 hours. A `timeout` written on an individual server overrides the same-named stage of the global `mcp.timeout`.

A remote server's `oauth` uses snake_case key names. The native `v2.6.3` syntax is as follows (camelCase spellings from v1 such as `clientId` are converted only inside the old flat `mcp.<name>` structure):

```jsonc
{
  "mcp": {
    "servers": {
      "sentry": {
        "type": "remote",
        "url": "https://mcp.sentry.dev/mcp",
        "headers": {
          "Authorization": "Bearer your-token"
        },
        "oauth": {
          "client_id": "xxx",
          "client_secret": "{env:MCP_CLIENT_SECRET}",
          "scope": "read write"
        }
      }
    }
  }
}
```

Setting `oauth` to `false` disables automatic OAuth detection. OAuth also supports `callback_port`, `redirect_uri`, and `auth_server_metadata_url`.

Watch out when merging: `mcp.servers.<name>` is replaced whole, so when a higher layer rewrites a server with the same name, the `pool`, `codemode`, and `timeout` written at the lower layer are all lost.

For basic usage, see [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics); for advanced usage, see [5.7b Advanced MCP](/en/5-advanced/07b-mcp-advanced).

### Plugin Configuration

The v2 key name is `plugins` (plural). Use it to load npm plugins or local plugins, or to turn built-in plugins on and off with directives:

```jsonc
{
  "plugins": [
    "opencode-helicone-session",
    {
      "package": "./.opencode/plugins/my-plugin",
      "options": { "debug": true }
    },
    "-opencode.some-builtin"
  ]
}
```

| Syntax | Description |
| --- | --- |
| String | npm package name (including `@latest`, semver ranges, and Git sources) |
| `{ "package": "...", "options": {...} }` | A plugin with configuration. `package` can be a package name or a local plugin directory |
| `"-package-name"` | Disable directive; removes a plugin loaded earlier (including auto-discovered ones) |

- Relative paths for local plugins (`./`, `../`) are resolved from the directory containing the configuration file; absolute paths must be directories, and a single file is skipped.
- `.ts` and `.js` files and subdirectories inside the `plugin/` and `plugins/` subdirectories of each configuration directory (such as `.opencode/plugin/`) are discovered automatically and need not be written into the configuration.
- A Git worktree nested inside the main repository's directory also treats the main repository's `.opencode` as a parent configuration directory. When an auto-discovered plugin has the same path on both sides, the one in the current worktree wins and the main repository's copy is dropped (new in `v2.6.3`). Entries written explicitly under `plugins` are not affected by this rule.
- Pure TUI plugins go in `plugins` in `cli.json`; `opencode plugin add` routes them to the right file automatically.

Loading of external plugins is subject to the strict `plugin.use` validation in `policies`; see the "Access Policies `policies`" section above for the rules.

For detailed configuration, see [5.12a Plugin Basics](/en/5-advanced/12a-plugins-basics).

### LSP Configuration

The `lsp` key is still accepted by the schema and preserved in `v2.6.3` (`false`, or per-name configuration of `disabled`, `command`, `extensions`, `env`, and `initialization`), but v2 no longer runs any language servers, and nothing reads it at runtime. There is no `lsp` tool or LSP diagnostics in `v2` either.

For the current status and alternatives (typecheck, lint, LSP MCP Server), see [5.19 LSP Code Intelligence](/en/5-advanced/19-lsp).

---

## Experimental Features and Feature Flags

`experimental` controls preview and optional capabilities; **its interface and default states may change from version to version**:

```jsonc
{
  "experimental": {
    "artifacts": true,
    "image_generate": {
      "model": "google/gemini-3-pro-image"
    },
    "subagent_depth": 3,
    "location_idle_timeout": "60 minutes"
  }
}
```

### Frequently Used `experimental` Fields

| Field | Type | Description | Default |
| --- | --- | --- | --- |
| `artifacts` | boolean | Enables the experimental interactive static artifact publishing capability (provides tools such as `artifact_create`, `artifact_read`, `artifact_update`, and `artifact_delete`) | Off in stable releases |
| `image_generate` | boolean or `{ model? }` | Configures the native image generation tool `generate_image`. Provided automatically when a connected Provider offers image generation models; pass `{ "model": "providerID/modelID" }` to set the default image model, or set it to `false` to turn it off | Auto (enabled when an image model is available) |
| `video_generate` | boolean or `{ model?, duration? }` | Configures the native video generation tool `generate_video`; used the same way as `image_generate`. `duration` is the default video length (in seconds, a positive integer) and only takes effect alongside the `model` set in the same place: it applies only when the Agent passed no duration and is using exactly that model. Aspect ratio and resolution are not configuration options; they are tool arguments | Auto (enabled when a video model is available) |
| `subagent_depth` | non-negative integer | Maximum nesting depth for Subagent calls (replaces the removed top-level `subagent_depth`). The default is two levels: main session → Subagent → grandchild Subagent | `2` |
| `location_idle_timeout` | duration string or `false` | How long a directory can go without session activity before its service is unloaded; `false` means never unload | `"60 minutes"` |
| `part_rows` | boolean | Writes each assistant part as its own row in the `session_part` table instead of rewriting the whole message on every event | `true` |
| `machine_relays` | string[] or `false` | Custom Iroh Relay URL list used by remote Machine connections; `false` or `[]` disables relays (direct UDP only); takes effect after a service restart | Public relays |
| `all_flags` | boolean | Enables all feature flags except `optInOnly` ones (equivalent to `OPENCODE_FLAGS=all`); individual settings take precedence over `all_flags` | Unset (setting it to `false` turns nothing off) |
| `session_tools` | boolean | Deprecated—no code reads it. The cross-session tools `opencode.session.create` / `opencode.session.prompt` are always available in local sessions | - |

The `mcp_skills`, `identities`, and `litellm` flags have been removed from the registry, and the corresponding features are available by default. `identities` (together with `providers.<id>.identity`), `litellm`, and `kong` no longer need an experimental flag, and neither does `mcp_skills`. For the complete list of 29 flags, see the [Experimental Features Overview](/en/appendix/experimental-features).

### Feature Flag Precedence

The flags in the registry (`artifacts`, `mcp_apps`, `project_overlay`, `session_asset`, etc.—29 in total) can be set either as `experimental.<flag-name>` or with the environment variable `OPENCODE_FLAGS=flag1,-flag2`:

| Priority | Source | Description |
| --- | --- | --- |
| 1 | `OPENCODE_FLAGS` | `<flag-name>` or `-<flag-name>`, then `all` |
| 2 | `experimental.<flag-name>` | Taken from the highest-priority configuration that defines `experimental` |
| 3 | `experimental.all_flags: true` | Equivalent to `OPENCODE_FLAGS=all`; setting it to `false` turns nothing off |
| 4 | Build default | Enabled in local and dev builds, disabled in stable releases |

Three exceptions:

- **Opt-in flags**: `todo` and `model_speeds` are not covered by `all` or `all_flags`; they must be named explicitly in `OPENCODE_FLAGS` or `experimental.<flag-name>` (former opt-in flags `codemode_wait`, `env_secrets`, and `idle_compaction` were removed in `v2.6.7`).
- **Local builds only**: `opencode_api` is disabled in stable releases no matter how you set it.
- **TUI interface flags**: `rich_media` is read by the TUI itself and looks only at `OPENCODE_FLAGS` and the `experimental` object in `cli.json`, never at `opencode.json`.

So to play video inline or use picture-in-picture in the TUI, enable it like this:

```jsonc
// ~/.config/opencode/cli.json
{
  "experimental": {
    "rich_media": true
  }
}
```

```bash
OPENCODE_FLAGS=rich_media opencode
```

`all_flags` in `cli.json` takes part in the TUI-side resolution as well, so the TUI and the server can end up with different flag states.

For the conditions under which `OPENCODE_FLAGS` and configuration files take effect for server-side flags, see the [Experimental Features Overview](/en/appendix/experimental-features).

::: tip About Hooks (Event Hooks)
The Hook feature is implemented through the **plugin system**, not `experimental` configuration. See [5.12c Hook Tutorial](/en/5-advanced/12c-hooks) for details.
:::

---

## v1 → v2.6.3: Common Fields That Stopped Working

OpenCode v2 has a built-in configuration normalizer, so there's no need to rewrite old configuration from scratch. When old and new keys appear in the same file with conflicting values, **the v2 native key wins** and a `conflict`-level diagnostic is recorded in the server log.

### Automatically Compatible Key Names

| v1 Syntax | Handling in `v2.6.3` | Recommended Syntax |
| --- | --- | --- |
| `provider` (singular) + `options` | Automatically split into `settings`, `headers`, and `body`; `setCacheKey` moves to `compatibility.supportsPromptCacheKey` | `providers.<id>.settings` |
| `provider.<id>.models.<m>.provider.api` | Migrated automatically | `providers.<id>.models.<m>.settings.baseURL` |
| `small_model` | Migrated automatically | `agents.title.model` |
| `agent` / `mode` | Migrated automatically | `agents` |
| Agent `prompt` / `disable` / `maxSteps` | Migrated automatically | `system` / `disabled` / `steps` |
| `permission` / `tools` | Object maps automatically expand into an ordered rule array | `permissions` |
| `command` | `subtask` maps to `subagent` for compatibility | `commands` |
| `plugin` | v1 tuples `[pkg, opts]` automatically convert to objects | `plugins` |
| `mcp.<name>` (flat) | Automatically moved under `mcp.servers`; `enabled` maps to `disabled` with its value inverted | `mcp.servers.<name>` |
| `experimental.mcp_timeout` | Maps only to `catalog` and `execution` | `mcp.timeout` |
| `enabled_providers` / `disabled_providers` | Automatically converted to `provider.use` policies | `policies` |
| `autoupdate` | `false` → `"disable"`, `"notify"` → `"notify"`, `true` → `"auto"` | `update` |
| `snapshot` / `attachment` / `reference` | Mapped as-is | `snapshots` / `media` / `references` |
| `skills: { paths, urls }` | Automatically merged and flattened into an array | `skills: string[]` |
| `compaction.reserved` / `preserve_recent_tokens` | Mapped as-is (`buffer` adds the percentage syntax) | `compaction.buffer` / `compaction.keep.tokens` |

### Removed or Inactive Fields

Leftover copies of the following fields **will not block OpenCode from starting**, but you should know their true status:

| Legacy Field | Actual Status in `v2.6.3` | Replacement |
| --- | --- | --- |
| `share` / `autoshare` | **Still accepted by the schema but inactive at runtime**: the session sharing service was shut down in `v1.19.1`; `v2.6.3` keeps parsing it only for compatibility with old files, and the server has no code that reads it | Sharing is retired; to export a transcript, use `opencode session export` |
| `enterprise` (`enterprise.url`) | **Still accepted by the schema but inactive at runtime**: formerly the address of the enterprise sharing service; the v2 runtime no longer has any consumer | GitHub Enterprise access is now set up in `/connect` by choosing GitHub Copilot's Enterprise option |
| `logLevel` (top-level) | Skipped during normalization (`unsupported`) | Use the environment variable `OPENCODE_LOG_LEVEL=DEBUG\|INFO\|WARN\|ERROR` |
| `server` (top-level) | Skipped during normalization (`unsupported`) | Use `opencode serve --port ... --hostname ...` or `opencode service set` to manage the background service |
| `subagent_depth` (top-level) | Skipped during normalization (`unsupported`) | Moved to `experimental.subagent_depth` |
| `layout` (top-level) | Skipped during normalization (`unsupported`) | Removed |
| `theme` / `keybinds` / `tui` (top level of the main config) | Ignored in the main config | All moved to the global `~/.config/opencode/cli.json` |
| `~/.config/opencode/tui.json` | Used only as the source of a one-time migration | `~/.config/opencode/cli.json` |
| `compaction.prune`, `compaction.tail_turns` | Skipped during normalization (`unsupported`) | Use `compaction.buffer` and `compaction.keep.tokens` |
| `experimental.automations`, `experimental.schedules` | Removed; prints a `removed` warning | Use top-level `automations` (enabled by default) |
| `experimental.batch_tool`, `openTelemetry`, `disable_paste_summary`, `continue_loop_on_deny`, `primary_tools` | Skipped during normalization (`unsupported`) | Paste summaries are now controlled with `prompt.paste: "full"` in `cli.json`; the rest are removed |
| `experimental.portable_shell_scanner`, `experimental.codemode_vm` | Deprecated (parsed and ignored) | The shell safety scanner and the Code Mode VM are now always built in and enabled |
| `experimental.session_tools` | Deprecated (parsed and ignored); nothing reads it | No need to write it: `opencode.session.create` / `opencode.session.prompt` are always available in local sessions |
| `experimental.mcp_skills`, `experimental.identities`, `experimental.litellm` | Removed from the registry; writing them again has no effect | No need to write them: MCP Skills, enterprise identities, and LiteLLM are available by default |
| `experimental.policies` | Deprecated | Top-level `policies`; old values are merged in automatically |
| `provider.<id>.whitelist` / `blacklist` / `id` | Skipped during normalization (`unsupported`) | Use `providers.<id>.models.<model>.disabled` or `policies` |
| `provider.<id>.models.<m>.release_date` / `attachment` / `reasoning` / `temperature` / `experimental` | Skipped during normalization (`unsupported`) | Use the v2 model schema fields `releaseDate`, `capabilities`, and `request`/`body` |
| `lsp` | Still accepted by the schema and preserved, with no runtime effect | v2 does not run language servers; for alternatives, see [5.19 LSP Code Intelligence](/en/5-advanced/19-lsp) |

To find out exactly which keys in an old configuration were skipped: first run `opencode debug paths log` to locate the log directory, then search `opencode.log` for `configuration normalization diagnostic` to pin them down one by one. If you run into problems, see the [Troubleshooting Guide](/en/appendix/troubleshoot).

---

## Complete Configuration Example

Main config `.opencode/opencode.jsonc`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",

  // === Model ===
  "model": "anthropic/claude-sonnet-4-6",
  "default_agent": "build",
  "agents": {
    "title": { "model": "anthropic/claude-haiku-4-5" },
    "code-reviewer": {
      "description": "Read-only code review subagent",
      "mode": "subagent",
      "system": "You are a strict code reviewer. Read only; never modify.",
      "steps": 15,
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" }
      ]
    }
  },

  // === Provider ===
  "providers": {
    "anthropic": {
      "settings": {
        "apiKey": "{env:ANTHROPIC_API_KEY}",
        "timeout": 600000
      }
    }
  },

  // === Permissions and policies ===
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git *", "effect": "allow" }
  ],
  "policies": [
    { "action": "plugin.use", "resource": "*", "effect": "deny" },
    { "action": "plugin.use", "resource": "@acme/approved", "effect": "allow" }
  ],

  // === Commands ===
  "commands": {
    "test": {
      "template": "Run the tests and show any failures",
      "description": "Run tests"
    }
  },

  // === Formatter ===
  "formatter": true,

  // === MCP ===
  "mcp": {
    "timeout": { "startup": 30000, "execution": 120000 },
    "servers": {
      "context7": {
        "type": "local",
        "command": ["npx", "-y", "@upstash/context7-mcp"],
        "pool": false
      },
      "github-remote": {
        "type": "remote",
        "url": "https://api.githubcopilot.com/mcp/",
        "pool": true
      }
    }
  },

  // === Behavior ===
  "compaction": {
    "auto": true,
    "background": true,
    "buffer": "20%"
  },
  "watcher": {
    "ignore": ["node_modules/**", "dist/**"]
  },
  "instructions": ["CONTRIBUTING.md"]
}
```

Interface configuration `~/.config/opencode/cli.json`:

```jsonc
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "theme": {
    "name": "opencode",
    "mode": "dark"
  },
  "diffs": {
    "view": "auto"
  },
  "scroll": {
    "speed": 3
  },
  "keybinds": {
    "leader": "ctrl+x",
    "session.new": "<leader>n"
  }
}
```

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| `theme` / `keybinds` / `tui` written in the main config | Wrong config file | Move them to `~/.config/opencode/cli.json` |
| Still maintaining `tui.json` | v1 file name | Once `cli.json` has been generated, edit only `cli.json` |
| Keybind names written as `session_new` | v1 underscore key names | Use dot-separated command IDs in `cli.json`, such as `session.new` |
| `theme` written as a string | In `cli.json`, `theme` is an object | Write it as `{ "name": "...", "mode": "..." }` |
| Legacy singular keys used | v1 syntax | Still auto-compatible; use `providers`, `permissions`, `agents`, `commands`, and `plugins` in new configuration |
| `bash` in `permissions` has no effect | Renaming happens only during the conversion of v1 keys | Write `shell` directly in the array |
| The project's MCP config "lost" a few fields | `mcp.servers.<name>` is replaced whole | Write all of that server's fields in the higher layer |
| Global `experimental` switches overridden by the project | Feature flags are taken as one block | Put the flags you want in the highest-priority configuration that defines `experimental` |
| Turning on `rich_media` in `opencode.json` does nothing | TUI switches ignore the main config | Write it into `experimental` in `cli.json`, or use `OPENCODE_FLAGS` |
| `server` and `logLevel` have no effect | Skipped during normalization | Use `opencode serve` arguments or `opencode service set`; use `OPENCODE_LOG_LEVEL` for the log level |
| A formatter disabled at a lower layer didn't come back | It must be declared explicitly | Write `"disabled": false` at the higher layer |
| baseURL has no effect | Wrong location | Provider level: `settings.baseURL`; model level: `models.<id>.settings.baseURL` |
| Custom LSP doesn't start | v2 doesn't run language servers | See [5.19 LSP Code Intelligence](/en/5-advanced/19-lsp) |

---

## Configuration Key Quick Reference

| Setting | v2 Native Key | Legacy v1 Key (Auto-Compatible) |
| --- | --- | --- |
| Provider | `providers` | `provider` |
| Permission | `permissions` | `permission` / `tools` |
| Agent | `agents` | `agent` / `mode` |
| Command | `commands` | `command` |
| Plugin | `plugins` | `plugin` |
| MCP | `mcp.servers` / `mcp.timeout` | `mcp.<name>` / `experimental.mcp_timeout` |
| Formatter | `formatter` | Same name |
| Compaction | `compaction.buffer` / `compaction.keep.tokens` | `compaction.reserved` / `compaction.preserve_recent_tokens` |
| Small model | `agents.title.model` | `small_model` |
| Update policy | `update` | `autoupdate` |
| Snapshots | `snapshots` | `snapshot` |
| Media | `media` | `attachment` |
| External context | `references` | `reference` |
| Access policies | `policies` | `enabled_providers` / `disabled_providers` / `experimental.policies` |
| Theme and keybindings | `theme`, `keybinds` in `~/.config/opencode/cli.json` | `theme` / `keybinds` / `tui` in the main config, `tui.json` |

Always use v2 native key names for new configuration. The output of `opencode debug config` is likewise the normalized v2 structure.

---

## Lesson Summary

You learned:

1. Where `cli.json` sits: one global file only, `theme` is an object, keybinds use dot-separated command IDs, and `tui.json` serves only as a migration source
2. Multi-layer merging: scalars are replaced whole, `permissions` are concatenated with the last match winning, `policies` are prioritized in reverse, `agents` are overridden field by field, `providers` are deep-merged, and `mcp.servers` is replaced whole
3. Feature configuration: `providers` (including `discovery` for gateway model discovery, `realtime`, and the context cap plugins), `permissions` and `policies`, `agents`, `commands`, `formatter`, `mcp.servers` (`pool`, `codemode`, `timeout`, `oauth`), and `plugins` with `plugin.use`
4. The precedence of `experimental` switches, and that TUI switches such as `rich_media` must be written in `cli.json` or set with `OPENCODE_FLAGS`
5. The key mapping from v1 to `v2.6.3` and the list of fields that no longer work
6. Managed configuration and enterprise distribution: how the managed directory, macOS MDM, and Windows Group Policy rank against each other, and what the Console workspace configuration can carry and where it sits in the layer order

---

## Related Resources

- [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) - Loading order and core fields
- [Configuration Reference](/en/appendix/config-ref) - Complete field reference
- [Experimental Features Overview](/en/appendix/experimental-features) - `OPENCODE_FLAGS` and the `experimental` field
- [CLI Command Reference](/en/appendix/cli) - `opencode serve`, `opencode service`, `opencode debug`
- [Migration Guide](/en/appendix/migration) - v1 upgrade details
- [Keyboard Shortcuts Reference](/en/appendix/keybinds) - Complete list of dot-separated command IDs
- [5.2 Custom Agents](/en/5-advanced/02a-agent-quickstart) - Agent configuration in detail
- [5.4 Slash Commands](/en/5-advanced/04-commands) - Command configuration in detail
- [5.5 Permission Control](/en/5-advanced/05-permissions) - Permission configuration in detail
- [5.6a Theme System](/en/5-advanced/06a-themes), [5.6b Keybindings](/en/5-advanced/06b-keybinds) - Interface configuration
- [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics), [5.7b Advanced MCP](/en/5-advanced/07b-mcp-advanced) - MCP configuration in detail
- [5.12a Plugin Basics](/en/5-advanced/12a-plugins-basics), [5.12c Hook Tutorial](/en/5-advanced/12c-hooks) - Plugins and Hooks
- [5.18 Code Formatters](/en/5-advanced/18-formatters), [5.19 LSP Code Intelligence](/en/5-advanced/19-lsp), [5.20 Context Compaction](/en/5-advanced/20-compaction) - In-depth topics
- [5.22 Debugging & Diagnostics](/en/5-advanced/22-debugging) - Troubleshooting configuration with `opencode debug config`

---

## Next Lesson Preview

> In the next lesson, [5.2 Custom Agents](/en/5-advanced/02a-agent-quickstart), we'll put this lesson's `agents` configuration to work: create a dedicated Agent from scratch, write its `system` persona, pair it with `permissions`, and then have it call Subagents as needed.

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.6.3` (commit `af61279cc079a90a911258eea4d20790a4ad2ac7`)

| Feature | File Path | Lines |
| --- | --- | --- |
| `cli.json` schema URL and legacy `tabs.enabled` compatibility | [`packages/cli/src/config/schema.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/schema.ts#L4-L18) | 4-18 |
| `cli.json` path, `OPENCODE_CLI_CONFIG_CONTENT`, reading and merging | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/config.ts#L26-L70) | 26-70 |
| Deep merge implementation | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/config.ts#L121-L143) | 121-143 |
| TUI interface preference schema (`theme`, `session`, `attention`, `diffs`, `experimental`) | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L70-L263) | 70-263 |
| TUI default value resolution | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L295-L347) | 295-347 |
| Dot-separated keybind definitions and the disable value | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L28-L313) | 28-313 |
| Default keys for the command palette | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L57) | 57 |
| `cli.json` in-place normalization (`copy_on_select`, legacy key renaming) | [`packages/cli/src/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/migrate.ts#L37-L98) | 37-98 |
| Legacy `tui.json` and `kv.json` migration to `cli.json` | [`packages/cli/src/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/migrate.ts#L100-L116) | 100-116 |
| Migration field mapping | [`packages/cli/src/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/migrate.ts#L160-L258) | 160-258 |
| Whole-value replacement: `Config.latest` | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L34-L37) | 34-37 |
| Managed settings load last; MDM and Group Policy outrank the system directory | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L362-L388) | 362-388 |
| Final entry order and `project_overlay` | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L423-L446) | 423-446 |
| The integration document (Console configuration) loads right after the managed policies | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L389-L431) | 389-431 |
| `integration.use` can only be denied by managed policies; a rejected document keeps its policies | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L262-L277) | 262-277 |
| `.well-known/opencode` remote configuration; the last result is kept when a refresh fails | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L208-L245) | 208-245 |
| Managed directory, MDM plist path, and Group Policy registry key | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L30-L69) | 30-69 |
| A custom system directory skips MDM and Group Policy | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L155-L165) | 155-165 |
| Reading the Group Policy `Config` value: Bun uses `RegGetValueW` with the 64-bit view | [`packages/core/src/config/host.bun.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/host.bun.ts#L26-L56) | 26-56 |
| The Node build falls back to `reg.exe` | [`packages/core/src/config/host.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/host.ts#L15-L40) | 15-40 |
| Tests for reading the Windows registry (run only in Windows CI) | [`packages/core/test/config/config.test.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/test/config/config.test.ts#L486-L511) | 486-511 |
| The integration document accepts only allowlisted keys | [`packages/core/src/config/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/integration.ts#L66-L98) | 66-98 |
| Integration document sanitization: strip credentials and `allow`, keep only remote MCP | [`packages/core/src/config/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/integration.ts#L131-L213) | 131-213 |
| Console fetches `GET /api/v2/config` and hands it to Config | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L331-L358) / [`661-693`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L661-L693) | 331-358 / 661-693 |
| Console configuration is cached per workspace and refreshed every 5 minutes by default | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L38) / [`247-313`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L247-L313) | 38, 247-313 |
| `permissions` concatenation and `default_agent` | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/agent.ts#L63-L72) | 63-72 |
| `agents.<id>` field-by-field override, `disabled`, and `permissions` append | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/agent.ts#L74-L106) | 74-106 |
| Permission matching: last match wins, default `ask` | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/permission/policy.ts#L104-L135) | 104-135 |
| `policies` reverse priority (earliest loaded wins) | [`packages/core/src/managed-policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/managed-policy.ts#L10-L43) | 10-43 |
| Merge behavior for `compaction`, `watcher.ignore`, `websearch`, etc. | [`packages/core/src/config/plugin/observers.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/observers.ts#L69-L142) | 69-142 |
| `providers` field-by-field override and deep merge | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/provider.ts#L192-L219) | 192-219 |
| Provider-level model seeding and `limit` merging | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/provider.ts#L60-L103) | 60-103 |
| Model-level overrides are registered later, including field-by-field merging of `realtime` and `limit` | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/provider.ts#L105-L154) / [`221-256`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/provider.ts#L221-L256) | 105-154 / 221-256 |
| `mergeOverlay` and `mergeHeaders` | [`packages/core/src/aisdk-native.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/aisdk-native.ts#L28-L66) | 28-66 |
| The `Discovery` schema and the three `format` values | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L75-L89) | 75-89 |
| Model `limit` and `realtime` fields | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L54-L58) / [`101`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L101) | 54-58 / 101 |
| Provider schema (`identity`, `discovery`, `models`) | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L130-L145) | 130-145 |
| The `Realtime` structure: `protocol`, `transports`, `auth` | [`packages/schema/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/model.ts#L121-L133) | 121-133 |
| Model discovery: `path` relative to the baseURL host, and default paths | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L395-L403) | 395-403 |
| The model discovery plugin and parsing for the three `format` values | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L150-L151) / [`406-459`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L406-L459) | 150-151 / 406-459 |
| Model discovery refreshes every 10 minutes | [`packages/core/src/shared-cache.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/shared-cache.ts#L9) | 9 |
| Claude context cap plugin: 432,000 | [`packages/core/src/plugin/provider/claude-context-caps.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/claude-context-caps.ts#L6-L26) | 6-26 |
| OpenAI context cap plugin: 272,000 / 500,000 | [`packages/core/src/plugin/provider/openai-context-caps.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai-context-caps.ts#L14-L51) / [`74-81`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai-context-caps.ts#L74-L81) | 14-51 / 74-81 |
| Caps apply only to models whose window exceeds the threshold (test) | [`packages/core/test/plugin/provider-openai-context-caps.test.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/test/plugin/provider-openai-context-caps.test.ts#L149-L184) | 149-184 |
| The window is the smaller of `limit.input` and `limit.context` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L1381-L1382) | 1381-1382 |
| Cap plugins are in the `pre` group, configuration plugins in the `post` group | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L226-L305) / [`provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider.ts#L41-L79) | 226-305 / 41-79 |
| Plugins are activated one by one in list order | [`packages/core/src/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin.ts#L104-L199) | 104-199 |
| `-plugin-id` removes built-in plugins except protected IDs | [`packages/core/src/plugin/supervisor.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/supervisor.ts#L34-L40) / [`internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L309) | 34-40 / 309 |
| `mcp.servers` whole replacement and `mcp.timeout` item-by-item override | [`packages/core/src/config/plugin/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/mcp.ts#L39-L56) | 39-56 |
| MCP server fields (`pool`, `codemode`, `timeout`, `oauth`, `protocol`) | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/mcp.ts#L7-L76) | 7-76 |
| Connection pool defaults (remote `true`, local `false`) | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L913-L916) | 913-916 |
| MCP timeout defaults | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/client.ts#L79-L81) | 79-81 |
| `oauth: false` skips auto-detection | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L601) | 601 |
| `formatter` boolean reset and object merge | [`packages/core/src/config/plugin/formatter.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/formatter.ts#L29-L76) | 29-76 |
| Formatter schema | [`packages/schema/src/config/formatter.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/formatter.ts#L6-L13) | 6-13 |
| Plugin parsing (strings, objects, `-package-name`) | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/source.ts#L118-L125) | 118-125 |
| Plugin path resolution, and the order of auto-discovery vs. explicit configuration | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/source.ts#L132-L166) | 132-166 |
| In a nested worktree, the current worktree's auto-discovered plugins win | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/source.ts#L201-L249) | 201-249 |
| Auto-discovered plugin directory names | [`packages/core/src/plugin/source-directory.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/source-directory.ts#L7-L33) | 7-33 |
| Plugin schema | [`packages/schema/src/config/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/plugin.ts#L6-L14) | 6-14 |
| Policy `action` list and statement format | [`packages/schema/src/config/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/policy.ts#L24-L43) | 24-43 |
| `plugin.use` strict source validation | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/module.ts#L47-L75) | 47-75 |
| Agent schema | [`packages/schema/src/config/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/agent.ts#L9-L27) | 9-27 |
| Command schema | [`packages/schema/src/config/command.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/command.ts#L7-L14) | 7-14 |
| Commands overridden by name | [`packages/core/src/config/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/command.ts#L51-L57) | 51-57 |
| Reference schema | [`packages/schema/src/config/reference.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/reference.ts#L6-L22) | 6-22 |
| `instructions` merge and de-duplication, relative path resolution | [`packages/core/src/config/plugin/instruction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/instruction.ts#L105-L176) | 105-176 |
| Compaction schema | [`packages/schema/src/config/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/compaction.ts#L6-L27) | 6-27 |
| Compaction reserved constants and runtime defaults | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L156-L164) / [`304-312`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L304-L312) | 156-164 / 304-312 |
| Experimental features schema | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L10-L86) | 10-86 |
| Feature flag registry, `ui`, `optInOnly`, `localOnly` | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/flag.ts#L10-L78) | 10-78 |
| Flag precedence resolution | [`packages/core/src/flag/resolve.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/flag/resolve.ts#L33-L66) | 33-66 |
| TUI-side read of `rich_media` | [`packages/tui/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/flag.ts#L11-L29) | 11-29 |
| LSP schema | [`packages/schema/src/config/lsp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/lsp.ts#L6-L19) | 6-19 |
| Normalizing `formatter` / `lsp` (boolean, or an object keyed by name) | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L544-L560) | 544-560 |
| Skipped legacy top-level and `experimental` fields | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L46-L53) | 46-53 |
| `experimental` parses only the keys the schema knows; the rest are ignored | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L496-L527) | 496-527 |
| Main entry point for automatic v1 key conversion | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L58-L255) | 58-255 |
| Skipped fields such as `compaction.prune`, and the buffer migration | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L389-L447) | 389-447 |
| `enabled_providers` etc. converted to `policies` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L449-L494) | 449-494 |
| Removed items such as `experimental.automations` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L509-L516) | 509-516 |
| v1 Agent / Command / MCP / Provider migration functions | [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/v1/config/migrate.ts#L29-L195) | 29-195 |
| `update` policy loading and the `"notify"` default | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L127-L142) / [`198-206`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L198-L206) | 127-142 / 198-206 |
| `serve` address, port, and CORS | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/server-process.ts#L102-L123) / [`commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/commands.ts#L634-L645) | 102-123 / 634-645 |
| Configurable background service keys | [`packages/cli/src/services/service-config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/service-config.ts#L16-L29) | 16-29 |
| `share` still in the schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L43-L52) | 43-52 |
| Session sharing removed | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L127-L129) | 127-129 |
| Main config top-level schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L27-L126) | 27-126 |
| `tool_output` default thresholds | [`packages/core/src/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool-output.ts#L13-L16) | 13-16 |
| `opencode debug config` output and redaction | [`packages/cli/src/commands/handlers/debug/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/debug/config.ts#L10-L18) | 10-18 |

**Key Constants and Defaults**:
- `unsupportedTopLevel = ["logLevel", "server", "subagent_depth", "layout"]` (`core/src/config/normalize.ts`): legacy top-level fields skipped during normalization
- `unsupportedExperimental` (`core/src/config/normalize.ts`): `disable_paste_summary`, `batch_tool`, `openTelemetry`, `primary_tools`, `continue_loop_on_deny`
- `registryKey = "HKLM\\SOFTWARE\\Policies\\opencode"` (`core/src/config/discovery.ts`): the registry key for Windows Group Policy; its `Config` string value is a JSON document
- Runtime check for the connection pool default (`core/src/mcp/index.ts`): `config.type === "remote" ? config.pool !== false : config.pool === true && environment.local === true`, i.e. remote servers share by default, while local servers must opt in explicitly and must run in the local host environment
- `DEFAULT_STARTUP_TIMEOUT = 30_000`, `DEFAULT_CATALOG_TIMEOUT = 30_000`, `DEFAULT_EXECUTION_TIMEOUT = 12 * 60 * 60 * 1_000` (`core/src/mcp/client.ts`)
- `context = 432_000` (`core/src/plugin/provider/claude-context-caps.ts`); `legacyInput = 272_000`, `currentInput = 500_000` (`core/src/plugin/provider/openai-context-caps.ts`)
- `LeaderDefault = "ctrl+x"` (`tui/src/config/keybind.ts`)

**Key Functions**:
- `Config.latest(entries, key)`: implements whole-value replacement by returning the last document that defines the key
- `ManagedPolicy.statements(entries)`: expands documents in reverse order into a list of policies, so earlier-loaded policies win
- `ConfigHost.registryConfig()`: reads the Windows Group Policy `Config` value; returns `undefined` when nothing is deployed
- `ConfigIntegration.make()`: turns the remote configuration into an integration document containing only allowlisted keys
- `FlagResolve.resolve()`: resolves flags in the order `OPENCODE_FLAGS` → `experimental.<key>` → `all_flags` → build default
- `ConfigNormalize.normalize(input)`: converts v1 key names to the v2 structure and emits diagnostics
- `SessionCompaction.inputWindow(limit)`: takes the smaller of `limit.input` and `limit.context` as the model window

</details>
