---
title: "opencode.json & cli.json Configuration Reference (OpenCode v2)"
description: "Complete OpenCode v2 config reference for opencode.json and cli.json: providers, models, MCP servers, permissions, custom gateway discovery, and v1-to-v2 key mapping."
---

# OpenCode Configuration Reference

> This reference is aligned with **OpenCode `v2.6.3`** source code and covers both the server/project main configuration `opencode.json` (`.jsonc` supported) and the global terminal/TUI preference file `~/.config/opencode/cli.json`.
>
> Both configuration files support **hot reload** on save—no restart required. To force a manual reload, run `/reload` inside the TUI or execute `opencode reload` in your terminal.

## 📝 Study Notes

Core takeaways from this reference:

<img src="/images/appendix/config-ref-notes.mini.webp"
     alt="OpenCode Configuration Options Reference Study Notes"
     data-zoom-src="/images/appendix/config-ref-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## Configuration File Locations and Priority

OpenCode v2 splits configuration into two files with distinct responsibilities:

| Config File | Schema URL | Scope | Purpose |
| --- | --- | --- | --- |
| `opencode.json` / `opencode.jsonc` | `https://opencode.ai/config.json` | Global + layered project overrides + managed policies | Server and project settings: models, providers, agents, permissions, MCP, plugins, compaction, automations, and more |
| `~/.config/opencode/cli.json` | `https://opencode.ai/v2/cli.json` | Global only (no project-level `cli.json`) | Terminal and TUI preferences: theme, keybinds, thinking/tool collapse verbosity, alert sounds, diff view, tab bar, etc. |

### Main Config `opencode.json(c)` Loading Priority

Sources are loaded in the following order, **from lowest to highest priority** (later entries override earlier ones; when both `.json` and `.jsonc` exist in the same directory, `.json` is loaded first, followed by `.jsonc`):

| Priority | Source | Description |
| --- | --- | --- |
| 1 (lowest) | Console workspace configuration | Integration configuration pulled from `GET /api/v2/config` after signing in to OpenCode Console; contains only allowlisted keys (`providers`, `model`, `agents`, `mcp`, `policies`, etc.); the `policies` it carries rank second only to managed policies |
| 2 | Remote `.well-known/opencode` | Organization defaults fetched using signed-in integration credentials; retains the last cached copy if refresh fails |
| 3 | `~/.config/opencode/opencode.json(c)` | Global user configuration (global config directory can be overridden via `OPENCODE_CONFIG_DIR`) |
| 4 | Explicit config file | Path specified by the `OPENCODE_CONFIG` environment variable (or the programmatic `file` option) |
| 5 | Layered direct `opencode.json(c)` | Discovered downward from the filesystem root to the current working directory; closer to cwd takes higher priority |
| 6 | Layered `.opencode/opencode.json(c)` | Any config inside a `.opencode/` directory takes precedence over direct `opencode.json(c)` at the same or parent levels |
| 7 | Personal project overlay (optional) | Reads `~/.config/opencode/project/<project-id>/` when `experimental.project_overlay` is enabled |
| 8 | `OPENCODE_CONFIG_CONTENT` | Inline JSON/JSONC string provided via environment variable |
| 9 (highest) | Managed config: system directory / macOS MDM preferences / Windows Group Policy | Deployed by enterprise administrators; overrides all local settings. Among the three, Group Policy outranks MDM preferences, and MDM preferences outrank the system directory; the `policies` they carry are locked in first, and project files cannot bypass them |

**Managed Configuration Directory Locations**:

| Platform | Managed Config Directory | Platform-Specific Source |
| --- | --- | --- |
| macOS | `/Library/Application Support/opencode` | MDM plist: `/Library/Managed Preferences/[<user>/]ai.opencode.managed.plist`; the user-level file is looked up first, then the machine-level one |
| Windows | `<system-drive>\ProgramData\opencode` (pinned to the OS installation drive; ignores the `%ProgramData%` environment variable to prevent bypass) | Group Policy: the `Config` string value (a JSON document) under the registry key `HKLM\SOFTWARE\Policies\opencode`, read through the 64-bit view |
| Linux | `/etc/opencode` | None |

Windows Group Policy is a new source in `v2.6.3`: the Bun build reads the registry directly through `RegGetValueW` in `advapi32.dll`, while the Node build falls back to invoking `reg.exe` (non-ASCII characters may not be read accurately). When a custom system directory is specified (the programmatic option `Config.Options.system`, a boolean or a directory path), only that directory is read, and MDM preferences and Group Policy are skipped.

::: tip Variable Substitution & Configuration Diagnostics
- Main config files support `{env:VAR}` environment variable substitution and `{file:path}` file content substitution (supports `~/` and relative paths; missing targets expand to an empty string instead of breaking config loading).
- Run `opencode debug config` in your terminal at any time to inspect the normalized effective configuration and its sources for the current directory (sensitive values are automatically redacted).
:::

---

## v2 Native Top-Level Keys vs. v1 Auto-Compatibility

OpenCode v2 includes a built-in configuration normalizer (`ConfigNormalize.normalize`) that automatically maps common legacy v1 keys in `opencode.json` to v2 native structures. Existing v1 configs continue to run without a rewrite, though **new configurations should always use v2 native keys**.

| v2 Native Key (Recommended) | Legacy v1 Key (Auto-Mapped) | Normalization Rules |
| --- | --- | --- |
| `providers` | `provider` | `options` automatically splits into `settings` / `headers` / `body`; `setCacheKey` moves to `compatibility.supportsPromptCacheKey`; `npm` moves to `package` |
| `agents` | `agent` / `mode` | `prompt` → `system`, `disable` → `disabled`, `temperature`/`top_p`/`options` → `request.body`; `small_model` automatically migrates to `agents.title.model` |
| `permissions` | `permission` / `tools` | Object maps expand into ordered rule arrays; legacy tool names map `bash` → `shell`, `task` → `subagent`, `write`/`patch`/`apply_patch` → `edit`, `experimental_image_generate` → `generate_image`, `experimental_video_generate` → `generate_video` |
| `plugins` | `plugin` | Array entries accept strings or `{ package, options }`; v1 tuples `[pkg, opts]` automatically convert to objects |
| `commands` | `command` | Fields remain largely identical; `subtask` maps for compatibility to `subagent` |
| `mcp.servers` / `mcp.timeout` | `mcp.<name>` / `experimental.mcp_timeout` | Flat server definitions move under `mcp.servers`; `enabled` inverts to `disabled`; single-number `mcp.timeout` and per-server `timeout` expand into `startup`/`catalog`/`execution`; `experimental.mcp_timeout` maps only to `catalog` and `execution` |
| `update` | `autoupdate` | `false` → `"disable"`, `"notify"` → `"notify"`, `true` → `"auto"` |
| `snapshots` | `snapshot` | Boolean value mapped as-is |
| `media` | `attachment` | Media configuration object mapped as-is |
| `references` | `reference` | External context reference map merged as-is |
| `skills` (`string[]`) | `skills: { paths, urls }` | `paths` and `urls` in the v1 object automatically flatten into a single array |
| `policies` | `enabled_providers` / `disabled_providers` / `experimental.policies` | Provider allowlists/denylists convert to `provider.use` rules and merge into top-level `policies` |
| `compaction.buffer` | `compaction.reserved` | Compaction buffer space mapped as-is (v2 adds percentage string support) |
| `compaction.keep.tokens` | `compaction.preserve_recent_tokens` | Recent-context token budget preserved during compaction, mapped as-is |

::: info Which Key Wins When Both Old and New Appear in the Same File?
If both a legacy v1 key and its v2 native counterpart appear in the same config file with conflicting values, the **v2 native key wins**, and a `conflict`-level normalization diagnostic is written to the server log. For full upgrade details, see the [OpenCode Migration Guide](/en/appendix/migration).
:::

---

## Top-Level Configuration (`opencode.json`)

### Basic and Runtime Settings

| Field | Type | Description | Default |
| --- | --- | --- | --- |
| `$schema` | string | JSON Schema URL; set to `"https://opencode.ai/config.json"` for editor autocompletion | - |
| `shell` | string | Default shell executable path for the terminal and `shell` tool | System default shell |
| `username` | string | Reserved username field (kept and validated in the config schema only in `v2.6.3`; not read at runtime yet) | - |
| `timezone` | string | IANA timezone for scheduled tasks and automations, e.g., `"Asia/Shanghai"` or `"America/Los_Angeles"` | Server local timezone |
| `update` | `"disable"` \| `"notify"` \| `"auto"` | Update policy: disabled, notify only, or install updates automatically | - |
| `snapshots` | boolean | Whether to enable Git snapshots powering `/undo` and revert operations | Enabled |
| `automations` | boolean | Whether to enable `/automation` jobs (schedules, cron, and connected MCP events triggering prompts, Code Mode, or shell commands). Set to `false` to disable globally. See [Automations](/en/3-workflow/05-automations) | `true` |
| `warming` | boolean \| object | Whether to send lightweight keep-alive requests to keep Prompt Cache warm for recently active sessions. Object supports `prompt`, `interval` (`"auto"` or duration like `"4 minutes"`), and `duration` (default `"30 minutes"`) | `false` |
| `websearch` | `false` \| `{ provider: "random" \| string }` | Web search backend selection; `"random"` reuses a random provider until rate-limited then rotates; `false` disables web search | - |

### Model and Agent Entry Points

| Field | Type | Description | Default |
| --- | --- | --- | --- |
| `model` | string \| object | Default model. Supports shorthand `"provider/model"` or `"provider/model#variant"`, or an object `{ "providerID": "...", "model": "...", "variant": "..." }` | - |
| `default_agent` | string | Primary Agent launched by default when none is specified | `"build"` |

### Media, Tool Output, and Workspace

| Field | Type | Description | Default |
| --- | --- | --- | --- |
| `media.image` | object | Image preprocessing options: `auto_resize` (boolean), `max_width` / `max_height` / `max_base64_bytes` (positive integers) | - |
| `tool_output` | object | Long tool output truncation thresholds: `max_lines` (positive integer), `max_bytes` (positive integer) | `2000` lines / `51200` bytes (50 KiB) |
| `worktree.directory` | string | Parent directory for local Git worktrees (relative paths resolve from the main repository root) | - |
| `instructions` | string[] | Additional global instruction file paths or URLs | `[]` |
| `skills` | string[] | Additional local paths or URLs to discover Skills from | `[]` |
| `references` | `Record<string, string \| Git \| Local>` | Read-only external context sources (local directories or Git repos) that agents can consult on demand | - |
| `identities` | `Record<string, Oidc \| Command>` | Enterprise identity providers (OIDC login or command-based token retrieval) referenced by providers and remote MCP servers via `identity`; available by default since `v2.6.3`, no flag needed | - |

---

## Global CLI & TUI Preferences (`~/.config/opencode/cli.json`)

In OpenCode v2, all terminal interaction and TUI appearance preferences live in a single global file—**`~/.config/opencode/cli.json`** (respects `XDG_CONFIG_HOME` and can be overridden with `OPENCODE_CONFIG_DIR`). OpenCode no longer reads project-level `tui.json`, and interface settings must not be placed in `opencode.json`.

Changes made through `/settings` in the TUI (or `Ctrl+P` → **Open settings**) are automatically written back to `cli.json`.

```jsonc
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "theme": {
    "name": "opencode",
    "mode": "system"
  },
  "session": {
    "verbosity": "low",      // Collapse/expand granularity for tool calls & thinking: low | medium | high
    "thinking": "hide",      // Collapse or expand model reasoning blocks by default: hide | show
    "grouping": "auto",      // Automatically group consecutive read/search tool calls: auto | none
    "tps": true
  },
  "attention": {
    "notifications": true,   // Send OS desktop notifications when attention is needed or work completes
    "sound": true,           // Play alert sounds
    "volume": 0.4,           // Volume from 0 to 1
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
    "session.new": "<leader>n",
    "session.toggle.thinking": "<leader>h" // Bind any unused key (<leader>t toggles the terminal panel by default)
  }
}
```

### Session Display (`session`)

| Field | Type | Description | Default |
| --- | --- | --- | --- |
| `session.verbosity` | `"low"` \| `"medium"` \| `"high"` | Conversation activity granularity. `low` collapses consecutive tool calls and reasoning into a single summary; `medium` keeps inner groups without an outer roll-up summary; `high` expands exploration (`read`/`glob`/`grep`/`webfetch`/`websearch`) and instruction groups by default | `"low"` |
| `session.thinking` | `"hide"` \| `"show"` | Whether to expand model reasoning blocks by default | `"hide"` |
| `session.grouping` | `"auto"` \| `"none"` | Automatically group adjacent exploration tool calls or show every call individually | `"auto"` |
| `session.sidebar` | `"auto"` \| `"hide"` | Sidebar visibility policy (`auto` displays when terminal width permits) | `"auto"` |
| `session.scrollbar` | boolean | Whether to show the transcript scrollbar | `false` |
| `session.submit_scroll` | `"bottom"` \| `"keep"` | Auto-scroll to the latest message on submit or keep the current viewport position | `"bottom"` |
| `session.markdown` | `"rendered"` \| `"source"` | Render Markdown formatting or show raw Markdown syntax | `"rendered"` |
| `session.image_preview` | boolean | Whether to render inline previews for image attachments and tool output images | `false` (`true` when `rich_media` is enabled) |
| `session.tps` | boolean | Show streaming generation throughput in tokens per second (Tokens/sec) | `true` |
| `session.new_location` | `"launch"` \| `"inherit"` | Start new sessions in the TUI launch directory or inherit the active session's directory | `"launch"` |
| `session.permissions` | `"prompt"` \| `"autoaccept"` | Prompt for each permission request or auto-accept | `"prompt"` |

### Notifications & Sound Alerts (`attention`)

| Field | Type | Description | Default |
| --- | --- | --- | --- |
| `attention.notifications` | boolean | Send desktop notifications on questions, permission prompts, errors, or task completion | `false` |
| `attention.sound` | boolean | Whether to play alert sounds | `false` |
| `attention.volume` | number (`0` – `1`) | Alert sound volume | `0.4` |
| `attention.sound_pack` | string | Active sound pack ID | `"opencode.default"` |
| `attention.sounds` | `Record<Event, string>` | Per-event custom audio file paths; supported event keys: `default`, `question`, `permission`, `error`, `done`, `subagent_done` | `{}` |

### Other Common `cli.json` Fields

| Group | Core Fields | Description & Defaults |
| --- | --- | --- |
| `theme` | `name`, `mode` (`"system" \| "dark" \| "light"`) | Theme name (default `"opencode"`; choose `"opencode-classic"` for the legacy palette—see [Theme List](/en/5-advanced/06a-themes)) and color mode |
| `keybinds` | `Record<CommandID, Binding>` | v2 keybind overrides using dot-separated command IDs (see Keyboard Shortcuts section below) |
| `leader` | `timeout` (positive integer ms) | Time to wait for the follow-up key after pressing the leader key; default `2000` |
| `scroll` | `speed` (`>= 0.001`), `acceleration` (boolean) | Mouse wheel scroll step (default `3`) and inertial acceleration toggle (default `false`) |
| `diffs` | `source` (`"branch" \| ... \| "turn"`), `view` (`"auto" \| "split" \| "unified"`), `wrap` (`"word" \| "none"`), `tree`, `single`, `fullscreen` | Diff viewer layout, wrapping, file tree, and single-file mode |
| `tabs` | `mode` (`"auto" \| "on" \| "off"`), `scope` (`"cwd" \| "global"`), `layout` (`"horizontal" \| "vertical"`), `indicators` (`"status" \| "numbers"`) | Session tab bar toggle and layout (legacy key `tabs.enabled` remains compatible) |
| `prompt` | `editor`, `paste` (`"compact" \| "full"`), `image_preview`, `hints` | Editor context attachment, large paste summary collapsing, image previews, and footer shortcut hints |
| `terminal` | `title` (boolean), `copy` (`"manual" \| "select"`) | Terminal window title syncing and copy-on-select (defaults to `"manual"` on Windows, `"select"` on other platforms) |
| `cursor` | `style` (`"block" \| "underline" \| "line" \| "default"`), `blinking` (boolean) | Cursor shape (default `"block"`) and blink (default `true`; ignored when `style` is `"default"`) |
| `mini` | `thinking`, `tools`, `shell_output`, `turn_summary`, `footer`, `splash`, `work_spinner`, `mono`, `replay`, `replay_limit` | Appearance and history replay preferences dedicated to `opencode mini` minimal mode |
| `debug` | `devtools`, `timing`, `turn_tokens` (`boolean \| "verbose"`) | TUI debug bar, first-frame timing, and per-turn token diagnostics |
| `plugins` | `(string \| { package, options })[]` | External TUI-only plugins and disable directives |
| Top-level toggles | `animations` (boolean), `highlights` (boolean), `mouse` (boolean) | Animations toggle (defaults to `true` at runtime; displays as `off` in `/settings` when unset), release highlights notifications (default `true`), terminal mouse capture (default `true`) |

### Keyboard Shortcuts (`cli.json` → `keybinds`)

v2 keybind command IDs use **dot-separated naming**. Values accept a single binding string (e.g., `"<leader>n"`), comma-separated bindings, an array of bindings, an object with `preventDefault`, or `"none"` / `false` to disable.

Common command IDs (see the [Keyboard Shortcuts Reference](/en/appendix/keybinds) for the full list):

- `leader`: Prefix key (default `"ctrl+x"`)
- `app.exit`: Exit application (default `"ctrl+c,ctrl+d,<leader>q"`)
- `command.palette.show`: Open command palette (default `"ctrl+p,ctrl+shift+p,super+k"`)
- `opencode.settings`: Open settings modal (default `"none"`; also accessible via `/settings`)
- `session.new` / `session.list`: New session (`"<leader>n"`) / Session list (`"<leader>l"`)
- `model.list` / `agent.list`: Switch model (`"<leader>m"`) / Switch Agent (`"<leader>a"`)
- `session.toggle.thinking` / `session.verbosity.cycle`: Toggle thinking visibility / Cycle activity verbosity
- `input.submit` / `input.newline`: Submit message (`"return"`) / Insert newline (`"shift+return,ctrl+return,alt+return,ctrl+j"`)

### Loading `cli.json`, Overrides, and Automatic Legacy `tui.json` Migration

- **Loading order**: Reads `~/.config/opencode/cli.json`, then deep-merges inline JSON overrides from the `OPENCODE_CLI_CONFIG_CONTENT` environment variable.
- **v1 auto-migration**: When `cli.json` does not yet exist, OpenCode reads legacy `~/.config/opencode/tui.json` and `kv.json` from the state directory on first launch, migrating themes, legacy underscore keybinds, `scroll_speed`, `diff_style`, `attention`, thinking, and grouping preferences losslessly into a newly created `cli.json`.
- **In-place normalization**: If `cli.json` already exists, startup automatically migrates legacy `terminal.copy_on_select` to `terminal.copy` and renames any remaining underscore keybind IDs to v2 dot-separated names.

---

## Provider Configuration (`providers`)

Configure model provider endpoints, request options, timeouts, client certificates, and custom models.

**v2 key name**: `providers` (plural; automatically compatible with legacy singular `provider`)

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

<AdInArticle />

### Provider-Level Fields

| Field | Type | Description |
| --- | --- | --- |
| `name` | string | Provider display name |
| `canonical` | string | Inherit default settings and model catalog from another built-in provider |
| `env` | string[] | Environment variable names checked for automatic API key detection |
| `package` | string | Adapter package specifier (e.g., `@opencode/ai/providers/openai-compatible` or `aisdk:@ai-sdk/...`) |
| `compatibility` | object | Default compatibility capability overrides for all models under this provider (can be overridden per model via model-level `compatibility`) |
| `settings` | object | Provider runtime settings (see table below); additional unknown keys pass through to the underlying provider adapter |
| `headers` | `Record<string, string>` | Custom HTTP headers attached to every request |
| `body` | `Record<string, Json>` | Extra fields merged into the JSON request body |
| `identity` | string | References an identity ID from top-level `identities` to send its token as `Authorization: Bearer` (available by default since `v2.6.3`; no flag needed) |
| `discovery` | `{ format, path? }` | Discovers models dynamically from the gateway's model list; `format` is `"openai"`, `"openrouter"`, or `"litellm"`, and `path` is the path of the model list on the baseURL host. See [5.1b Advanced Configuration](/en/5-advanced/01b-config-advanced) |
| `models` | `Record<string, ModelConfig>` | Override or define models by ID (supports `modelID`, `type`, `family`, `name`, `releaseDate`, `package`, `compatibility`, `realtime`, `settings`, `headers`, `body`, `capabilities`, `variants`, `cost`, `limit`, `disabled`) |

`models.<id>.realtime` declares how a realtime (voice) model is connected: `protocol` (such as `openai-realtime` or `gemini-live`), optional `transports` (`webrtc`, `websocket`), and `auth` (`ephemeral`, `none`, `direct`).

### Model Window and Built-in Context Caps

A model's usable window is the smaller of `limit.input` and `limit.context`; in configuration, `limit` is overridden field by field. Raising only `limit.context` does not enlarge the window—write `limit.input` as well:

```jsonc
{
  "providers": {
    "openai": {
      "models": {
        "gpt-6.1-sol": { "limit": { "context": 1050000, "input": 1000000 } }
      }
    }
  }
}
```

`v2.6.3` ships two built-in plugins that apply default caps to some models; they act only on models whose window exceeds the threshold:

| Plugin ID | Scope | Cap |
| --- | --- | --- |
| `opencode.provider.claude-context-caps` | Models whose `family` starts with `claude`, from any Provider | When the window exceeds 432,000, `limit.context` is capped at 432,000 |
| `opencode.provider.openai-context-caps` | Signed in through ChatGPT or legacy Codex: models before Astra and GPT-6.1 | Input cap of 272,000 |
| Same as above | GPT-6.1 and newer models (Sol and Terra using an API key directly also count) | Input cap of 500,000 |
| Same as above | GPT models on other Providers | The context length corresponding to the first price increase in the catalog |

To opt out of a cap across all Providers, disable the corresponding plugin with a `-` prefix in `plugins`:

```jsonc
{
  "plugins": ["-opencode.provider.openai-context-caps"]
}
```

The same goes for Claude: write `"-opencode.provider.claude-context-caps"`. Going by the registration order in the source code, values you write explicitly under `models.<id>.limit` are applied after these cap plugins, so to widen the window for a single model you only need to write `limit`.

### Common `settings` Fields

| Field | Type | Description |
| --- | --- | --- |
| `apiKey` | string | API key; strongly recommended to reference an environment variable via `{env:VAR}` |
| `baseURL` | string | Custom API endpoint URL (compatible gateways, local Ollama, enterprise proxies, etc.) |
| `timeout` / `headerTimeout` / `chunkTimeout` | number \| `false` | Overall request timeout, response header timeout, and streaming chunk timeout in milliseconds; `false` disables the timeout |
| `compaction` | `{ type: "summary" \| "native" }` | Choose between summary-based compaction or provider-native compaction |
| `cache` | `{ ttl?: "5m" \| "1h" \| ..., warming?: boolean \| { interval?, duration? } }` | Prompt Cache TTL and provider-specific cache-warming settings (overrides top-level `warming`) |
| `transport` | `"http"` \| `"websocket"` | Transport protocol; routes that do not support WebSocket log a warning and fall back to HTTP |
| `encoding` | `"zstd"` \| `"gzip"` \| `"none"` | HTTP request body compression algorithm |
| `tls` | `{ cert, key, passphrase? }` | Mutual TLS (mTLS) client certificate (PEM text; recommended to pair with `{file:/path/to/client.pem}`) |

::: warning Removed v1 Provider Fields
Legacy v1 fields `whitelist`, `blacklist`, and `id` are no longer supported in v2 (safely skipped during normalization). To disable an individual model, use `models.<id>.disabled: true`; to govern access to an entire provider, use `provider.use` rules under top-level `policies`.
:::

---

## Agent Configuration (`agents`)

Define custom agents or override built-in agents (such as `build`, `plan`, `explore`, `title`, and `compaction`).

**v2 key name**: `agents` (plural; automatically compatible with legacy `agent` and `mode`)

```jsonc
{
  "agents": {
    "code-reviewer": {
      "description": "Read-only code review subagent",
      "mode": "subagent",
      "model": "anthropic/claude-sonnet-4-6",
      "system": "You are a strict code reviewer...",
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
| `description` | string | Brief description displayed in the Agent picker |
| `mode` | `"primary"` \| `"subagent"` \| `"all"` | Agent role type |
| `model` | string \| object | Dedicated model for this agent (supports `"provider/model#variant"`) |
| `system` | string | System prompt persona instructions (replaces v1 `prompt`) |
| `request` | `{ headers?, body? }` | Extra request headers and body parameters (kept at the configuration layer only in `v2.6.3` and not yet sent with requests; to make them take effect, configure `providers.<id>.models.<m>.body` or `variants[].body`) |
| `steps` | positive integer | Maximum automatic iteration steps; once reached, the agent produces a final plain-text summary |
| `color` | `#RRGGBB` | UI badge color; v2 validates standard 6-digit hex values (unsupported legacy theme color names are ignored without breaking the agent) |
| `hidden` | boolean | Whether to hide this agent from `@` autocomplete and the switcher |
| `disabled` | boolean | Whether to disable this agent (replaces v1 `disable`) |
| `permissions` | `Permission.Rule[]` | Agent-specific permission rules (appended to and overriding global `permissions`) |

---

## Permissions (`permissions`) and Access Policies (`policies`)

### Tool Permission Rules (`permissions`)

**v2 key name**: `permissions` (ordered rule array where **later matches override earlier ones**; automatically compatible with legacy v1 `permission` object syntax).

Each rule requires three fields:
- `action`: Tool or action name, such as `"read"`, `"edit"`, `"shell"` (formerly `bash`), `"subagent"` (formerly `task`), `"glob"`, `"grep"`, `"webfetch"` (Code Mode `fetch()`), `"websearch"`, `"execute"` (the Code Mode sandbox), `"opencode_api"` (Code Mode calls to `opencode:///api/...`, since `v2.7.0`), `"external_directory"`, `"skill"`, `"artifact_publish"`, or `"*"`.
- `resource`: Glob pattern matching the target resource (file paths expand `~` and `$HOME`; shell rules match command text).
- `effect`: `"allow"` (auto-approve), `"ask"` (prompt every time), or `"deny"` (block outright).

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

### Access Policies (`policies`) & Strict `plugin.use` Security Rules (`v2.5.0+`)

Top-level `policies` (compatible with legacy `experimental.policies`, `enabled_providers`, and `disabled_providers`) provide organization- or user-level governance over providers, tools, MCP servers, skills, plugins, and remote access. Each statement uses `{ "action": "...", "resource": "...", "effect": "allow" | "deny" }`.

Supported `action` values (`packages/schema/src/config/policy.ts`):

| `action` | `resource` Target | Description |
| --- | --- | --- |
| `provider.use` | Provider ID (e.g., `openai`) | Allow or block specific model providers |
| `tool.use` | `<tool>:<input>` (e.g., `shell:git *`) | Organization-enforced tool access control |
| `mcp.use` | MCP server name | Allow or block connecting to specific MCP servers |
| `skill.use` | Skill ID | Allow or block loading specific Skills |
| `plugin.use` | Plugin target (package name, Git/URL, or absolute path) | Allow or block loading external plugins (**strict source validation enforced starting in `v2.5.0`**) |
| `websearch.use` | Web search provider ID (e.g., `opencode`, `exa`) | Restrict allowed web search backends |
| `integration.connect` / `integration.use` | Integration ID or `<integration>#<account>` | Control which integration accounts may connect and push resources |
| `experimental.tool.auto` | `<tool>:<input>` | `deny` disables auto-approval so every invocation requires confirmation |
| `experimental.permission.save` | `<tool>:<input>` | `deny` disables persistent "Always allow" grants |
| `experimental.server.pair` | `"*"` | `deny` disables device pairing, remote connections, and remote access tunnels |

::: danger `v2.5.0+` Strict `plugin.use` Validation Rules
Starting in `v2.5.0`, the server evaluates external plugins through strict `PluginModule` policy checks before loading them, preventing wildcard and alias bypasses:
1. **Resolve the true install target**: npm and Git specs are resolved through `Npm.installs` first; aliases such as `alias@npm:real-pkg` are validated against the real package name `real-pkg`; local paths run through `path.resolve` to eliminate `..` traversal.
2. **No wildcard `allow` for Git/URL sources**: For scheme-prefixed sources (such as `git+https://...` or `github:...`), **no `allow` rule containing `*` or `?` will match** other than a bare `"*"`. You must write the exact full source string to allow it.
3. **Dual matching for `deny`**: `deny` rules match against both the resolved true target and the raw string written in config.
4. **Unparseable specs are blocked unconditionally**: If a plugin declaration cannot be parsed by npm, the presence of **any** `plugin.use` `deny` rule in `policies` rejects that plugin immediately.
:::

```jsonc
{
  "policies": [
    { "action": "plugin.use", "resource": "*", "effect": "deny" },
    { "action": "plugin.use", "resource": "@acme/approved", "effect": "allow" },
    { "action": "plugin.use", "resource": "acme-*", "effect": "allow" },
    // Git / URL sources must specify the exact full string—never "git+https://*.corp.com/*"
    { "action": "plugin.use", "resource": "git+https://github.com/acme/repo.git", "effect": "allow" },
    { "action": "plugin.use", "resource": "/opt/plugins/*", "effect": "allow" }
  ]
}
```

---

## Context Compaction (`compaction`)

Controls automatic summarization when long conversations approach the model's context limit (see [Context Compaction](/en/5-advanced/20-compaction)).

```jsonc
{
  "compaction": {
    "auto": true,
    "background": true,
    "buffer": "20%",
    "keep": {
      "tokens": 15000
    }
  }
}
```

| Field | Type | Description | Default |
| --- | --- | --- | --- |
| `auto` | boolean | Automatically compact when context nears capacity or overflows | `true` |
| `background` | boolean | Pre-generate a summary in the background as usage approaches the auto-compaction threshold so the next prompt doesn't stall. Note: unused background summaries still consume tokens; set to `false` if budget-sensitive | `true` |
| `buffer` | `"1%"` – `"99%"` \| non-negative integer | Headroom reserved below the model's context window before triggering auto-compaction. Accepts a percentage string (e.g., `"20%"` triggers at 80% utilization; decimals like `"12.5%"` are supported) or an exact token count. Compatible with legacy `reserved` | `15%` of window (at least `16,000` tokens when window ≥ 32k) |
| `keep.tokens` | non-negative integer | Recent conversation token budget preserved during compaction. Compatible with legacy `preserve_recent_tokens` | `15000` |

> Legacy fields `compaction.prune` and `compaction.tail_turns` were removed in v2 and are safely skipped if present in your config file.

---

## MCP Server Configuration (`mcp`)

Configure local and remote Model Context Protocol servers (see [MCP Basics](/en/5-advanced/07a-mcp-basics) for setup guides).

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

### Global & Per-Server MCP Fields

| Field | Applies To | Type | Description | Default |
| --- | --- | --- | --- | --- |
| `mcp.timeout` | Global / per-server | `{ startup?, catalog?, execution? }` | Stage-specific timeouts (in ms) for connection startup, tool catalog discovery, and tool execution; single-number shorthand remains compatible | `startup`/`catalog`: `30000` (30s), `execution`: `43200000` (12h) |
| `type` | Required | `"local"` \| `"remote"` | Local child process or remote HTTP/SSE server | - |
| `command` / `cwd` / `environment` | `local` | `string[]` / `string` / `Record<string, string>` | Launch command, working directory (relative paths resolve against the workspace), and environment variables | - |
| `url` / `headers` / `oauth` / `identity` | `remote` | string / Record / object \| `false` / string | Remote endpoint URL, custom headers, OAuth config (`false` to disable), or an identity ID from `identities` | - |
| `disabled` | Both | boolean | Whether to disable this MCP server | `false` |
| `codemode` | Both | boolean | Whether to expose this server's tools through Code Mode | `true` |
| `protocol` | Both | `"auto"` \| `"legacy"` \| `"2026-07-28"` | MCP protocol version negotiation strategy | `"auto"` |
| `pool` | Both | boolean | **Connection pooling toggle (`v2.5.0+`)**: shares a single connection across all directories with identical configuration. Only active when negotiating the `2026-07-28` protocol (`"legacy"` is never pooled) and no `identity` is configured; local servers also require running in the local host environment | **Remote: `true`**; **Local: `false`** |

---

## Commands (`commands`) and Plugins (`plugins`)

### Custom Slash Commands (`commands`)

**v2 key name**: `commands` (plural; automatically compatible with legacy `command`)

```jsonc
{
  "commands": {
    "commit": {
      "template": "Generate a concise commit message for these changes:\n$ARGUMENTS",
      "description": "Generate a conventional Git commit message",
      "agent": "build",
      "subagent": false
    }
  }
}
```

| Field | Type | Description |
| --- | --- | --- |
| `template` | string | Prompt template (required); supports variables such as `$ARGUMENTS` |
| `description` | string | Command description |
| `agent` | string | Agent used to run this command |
| `model` | string \| object | Model used to run this command |
| `subagent` | boolean | Whether to run as a subagent (legacy `subtask` remains as a deprecated alias) |

### Plugin List (`plugins`)

**v2 key name**: `plugins` (plural; automatically compatible with legacy `plugin`). See [Plugin Basics](/en/5-advanced/12a-plugins-basics) and [Hooks](/en/5-advanced/12c-hooks).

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

Supports npm package specifiers (including `@latest`, semver ranges, and Git sources), local plugin directory paths, `{ package, options }` objects, and `-`-prefixed disable directives.

---

## Experimental Features (`experimental`)

`experimental` controls preview and optional capabilities whose **interfaces and default states may change across versions**.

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
| `artifacts` | boolean | Enables experimental interactive static artifact publishing (provides `artifact_create`, `artifact_read`, `artifact_update`, `artifact_delete`, etc.) | Off in stable releases |
| `image_generate` | boolean \| `{ model?: string \| object }` | Configures the native `generate_image` tool. Automatically enabled when a connected provider offers image-generation models; pass `{ "model": "providerID/modelID" }` to set the default model, or `false` to disable | Auto (enabled when an image model is available) |
| `video_generate` | boolean \| `{ model?: string \| object, duration?: number }` | Configures the native `generate_video` tool; same usage as `image_generate`. `duration` is the default video length (in seconds, a positive integer) and only takes effect alongside the `model` set in the same place. Aspect ratio and resolution are tool arguments, not configuration options | Auto (enabled when a video model is available) |
| `subagent_depth` | non-negative integer | Maximum nesting depth for subagent invocations (replaces the removed top-level `subagent_depth`). The default is two levels: main session → Subagent → grandchild Subagent | `2` |
| `location_idle_timeout` | duration string \| `false` | How long an idle directory stays loaded before its services are unloaded; `false` never unloads | `"60 minutes"` |
| `part_rows` | boolean | Persists each assistant part in its own `session_part` database row instead of rewriting the full message on every event | `true` |
| `machine_relays` | string[] \| `false` | Custom Iroh Relay URLs for remote Machine connections; `false` or `[]` disables relays (direct UDP only); requires a service restart | Public relays |
| `all_flags` | boolean | Enables (`true`) all feature flags except `optInOnly` ones (equivalent to `OPENCODE_FLAGS=all`); individual flag settings take precedence over `all_flags`; setting it to `false` turns nothing off | Unset (each flag's own default applies) |
| `session_tools` | boolean | Deprecated—no code reads it. The cross-session tools `opencode.session.create` / `opencode.session.prompt` are always available in local sessions | - |

### Feature Flags (`ConfigFlag.registry`)

The registry contains 26 flags in total (`v2.6.7`), controlled via `experimental.<flag>: true/false` or the environment variable `OPENCODE_FLAGS=flag1,-flag2`. Of these, `todo` and `model_speeds` are **opt-in only**: they are not enabled automatically even with `all_flags: true` (`env_secrets`, `idle_compaction`, and `codemode_wait` were removed in `v2.6.7`, and `identity_status` graduated). For the complete list, see the [Experimental Features Overview](/en/appendix/experimental-features).

| Flag Name | Description |
| --- | --- |
| `mcp_apps` | Render interactive MCP Apps views (`io.modelcontextprotocol/ui` extension) in the desktop app |
| `litellm_gateways` | Connect named LiteLLM gateways separately with their own browser sign-ins and model catalogs (added in `v2.6.7`) |
| `full_codemode` / `codemode_repl` / `codemode_agents` | Full Code Mode, persistent cross-call REPL, and in-script `agent()`/`llm()` orchestration |
| `subagent_join` / `codemode_shell_timeout` | Joining Subagents' work before reporting, and the `shell` timeout parameter inside Code Mode |
| `project_overlay` | Load personal project override configs from `~/.config/opencode/project/<project-id>/` |
| `home_memory` | Enable a global cross-project workspace (`memory/`, `docs/`, `scripts/`) |
| `sqlite_fts` | Build background full-text search indexes for sessions and expose `opencode.session.search` / `read` |
| `rich_media` | Display and attach video inline in the TUI with fullscreen and picture-in-picture viewing (configure in `~/.config/opencode/cli.json` or `OPENCODE_FLAGS` for TUI) |
| `portkey` / `bifrost` | Offers Portkey and Bifrost in `/connect` and loads their respective models |
| `todo` | Enable the experimental `todowrite` tool (opt-in only) |

The `mcp_skills`, `identities`, and `litellm` flags have been removed from the registry: MCP Skills, enterprise identities (including `providers.<id>.identity`), and LiteLLM are available by default, and so is `kong`.

---

## Other Configuration Options

### `watcher` (File Watcher)

```json
"watcher": {
  "ignore": ["node_modules/**", ".git/**"]
}
```

### `formatter` (Code Formatters)

Set to `false` to disable built-in formatters, or override per formatter (`disabled`, `command`, `environment`, `extensions`). See [Formatters](/en/5-advanced/18-formatters).

### `lsp` (Language Servers)

Set to `false` to disable built-in LSP servers, or configure per server with `{ disabled: true }` or `{ command, extensions?, env?, initialization?, disabled? }`. See [LSP Integration](/en/5-advanced/19-lsp).

---

## Removed or Inactive Legacy v1 Fields (Safe-Ignore Reference)

If your upgraded config still contains any of the following legacy v1 fields, **they will not block OpenCode from starting**, but you should know their actual runtime status and v2 replacements:

| Legacy Field | Actual Status in `v2.6.3` | Replacement |
| --- | --- | --- |
| `share` / `autoshare` | **Accepted by schema, no-op at runtime**: the session sharing service was sunset in `v1.19.1`; `v2.6.3` only parses these keys for backwards compatibility with zero server-side consumers | Session sharing is retired; export transcripts with `opencode session export` |
| `enterprise` (`enterprise.url`) | **Accepted by schema, no-op at runtime**: previously pointed to an enterprise share server; unused by the v2 runtime | Connect GitHub Enterprise via `/connect` → GitHub Copilot's Enterprise option |
| `logLevel` (top-level) | Skipped during normalization (`unsupported`) | Use environment variable `OPENCODE_LOG_LEVEL=DEBUG\|INFO\|WARN\|ERROR` |
| `server` (top-level) | Skipped during normalization (`unsupported`) | Use `opencode serve --port ... --hostname ...` or `opencode service set` to manage the background server |
| `subagent_depth` (top-level) | Skipped during normalization (`unsupported`) | Moved to `experimental.subagent_depth` |
| `layout` (top-level) | Skipped during normalization (`unsupported`) | Removed |
| `theme` / `keybinds` / `tui` (top-level in main config) | Ignored in main config | Move all TUI preferences to global `~/.config/opencode/cli.json` |
| `compaction.prune`, `compaction.tail_turns` | Skipped during normalization (`unsupported`) | Use `compaction.buffer` and `compaction.keep.tokens` |
| `experimental.automations`, `experimental.schedules` | Removed with a `removed` warning | Use top-level `automations` (enabled by default) |
| `experimental.batch_tool`, `openTelemetry`, `disable_paste_summary`, `continue_loop_on_deny`, `primary_tools` | Skipped during normalization (`unsupported`) | Control paste collapsing via `prompt.paste: "full"` in `cli.json`; the rest are removed |
| `experimental.portable_shell_scanner`, `experimental.codemode_vm` | Deprecated (parsed and ignored) | The shell safety scanner and the Code Mode VM are now always built in and enabled |
| `provider.<id>.whitelist` / `blacklist` / `id` | Skipped during normalization (`unsupported`) | Use `providers.<id>.models.<model>.disabled` or `policies` |
| `provider.<id>.models.<m>.release_date` / `attachment` / `reasoning` / `temperature` / `experimental` | Skipped during normalization (`unsupported`) | Use v2 model schema fields `releaseDate`, `capabilities`, and `request`/`body` |
| `experimental.session_tools` | Deprecated (parsed and ignored); nothing reads it | No need to write it: `opencode.session.create` / `opencode.session.prompt` are always available in local sessions |
| `experimental.mcp_skills`, `experimental.identities`, `experimental.litellm` | Removed from the registry; writing them again has no effect | No need to write them: MCP Skills, enterprise identities, and LiteLLM are available by default |

> Want to see exactly which legacy keys were skipped in your config? Run `opencode debug paths log` to locate the log directory and search `opencode.log` for `configuration normalization diagnostic`. If you run into issues, check [Troubleshooting](/en/appendix/troubleshoot).

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.6.3` (commit `af61279cc079a90a911258eea4d20790a4ad2ac7`)

| Configuration Area | File Path | Lines |
| --- | --- | --- |
| Main config top-level schema (`automations`/`update`/`share`/`policies`) | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L27-L126) | 27-126 |
| v1 → v2 config auto-normalization and deprecated-field diagnostics | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L46-L53) / [`58-255`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L58-L255) / [`389-527`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L389-L527) | 46-53 / 58-255 / 389-527 |
| `experimental` parses only the keys the schema knows; the rest are ignored | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L496-L527) | 496-527 |
| v1 migration helpers (action renames, Provider/MCP/Agent conversion) | [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/v1/config/migrate.ts#L29-L195) | 29-195 |
| Managed directory, MDM plist path, and Group Policy registry key | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L30-L69) | 30-69 |
| A custom system directory skips MDM and Group Policy | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L155-L165) | 155-165 |
| Configuration discovery: walking upward from the current directory through the layers | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L81-L192) | 81-192 |
| Loading order: managed settings load last, managed policies load first | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L362-L446) | 362-446 |
| The Console integration document loads right after the managed policies | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L262-L277) / [`389-431`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L389-L431) | 262-277 / 389-431 |
| `.well-known/opencode` remote configuration; the last result is kept when a refresh fails | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L208-L245) | 208-245 |
| Integration document allowlist and sanitization | [`packages/core/src/config/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/integration.ts#L66-L98) / [`131-213`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/integration.ts#L131-L213) | 66-98 / 131-213 |
| Console fetches `GET /api/v2/config` and hands it to Config | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L331-L358) / [`661-693`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L661-L693) | 331-358 / 661-693 |
| Reading Group Policy: Bun uses `RegGetValueW`, Node uses `reg.exe` | [`packages/core/src/config/host.bun.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/host.bun.ts#L26-L56) / [`host.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/host.ts#L15-L40) | 26-56 / 15-40 |
| Tests for reading the Windows registry (run only in Windows CI) | [`packages/core/test/config/config.test.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/test/config/config.test.ts#L486-L511) | 486-511 |
| Configuration options passed in at runtime (`OPENCODE_CONFIG`, `OPENCODE_CONFIG_CONTENT`, etc.) | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/server-process.ts#L123-L135) | 123-135 |
| Variable substitution `{env:...}` and `{file:...}` | [`packages/core/src/config/variable.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/variable.ts#L34-L96) | 34-96 |
| `cli.json` schema, loading, and legacy `tui.json` migration | [`packages/cli/src/config/schema.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/schema.ts#L1-L18) / [`config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/config.ts#L26-L119) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/migrate.ts#L37-L258) | 1-18 / 26-119 / 37-258 |
| TUI interface preference schema (`session.verbosity` / `attention` / `diffs` / `mini`) | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L70-L347) | 70-347 |
| TUI dot-separated keybind definitions | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L41-L313) | 41-313 |
| Compaction configuration schema | [`packages/schema/src/config/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/compaction.ts#L6-L27) | 6-27 |
| Compaction reserved constants and runtime defaults (`auto`, `keep`, `background`) | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L156-L164) / [`304-312`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L304-L312) | 156-164 / 304-312 |
| The model window is the smaller of `limit.input` and `limit.context` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L1381-L1382) | 1381-1382 |
| Tool output truncation default thresholds (`tool_output`) | [`packages/core/src/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool-output.ts#L13-L16) | 13-16 |
| MCP configuration schema | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/mcp.ts#L7-L76) | 7-76 |
| `pool` connection pooling defaults | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L913-L916) | 913-916 |
| Policy `policies` schema | [`packages/schema/src/config/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/policy.ts#L24-L66) | 24-66 |
| `plugin.use` strict source validation | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/module.ts#L47-L75) | 47-75 |
| Experimental features schema | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L10-L86) | 10-86 |
| Feature Flag registry, `ui`, `optInOnly`, `localOnly` | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/flag.ts#L10-L78) | 10-78 |
| Provider schema: `limit`, `discovery`, `realtime`, `identity` | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L54-L145) | 54-145 |
| Path resolution and default locations for gateway model discovery | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L395-L403) | 395-403 |
| Claude context cap plugin: 432,000 | [`packages/core/src/plugin/provider/claude-context-caps.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/claude-context-caps.ts#L6-L26) | 6-26 |
| OpenAI context cap plugin: 272,000 / 500,000 | [`packages/core/src/plugin/provider/openai-context-caps.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai-context-caps.ts#L14-L51) / [`74-81`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai-context-caps.ts#L74-L81) | 14-51 / 74-81 |
| Cap plugins are in the `pre` group, configuration plugins in the `post` group | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L226-L305) | 226-305 |
| `-plugin-id` removes built-in plugins except protected IDs | [`packages/core/src/plugin/supervisor.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/supervisor.ts#L34-L40) / [`internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L309) | 34-40 / 309 |
| Agent schema | [`packages/schema/src/config/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/agent.ts#L9-L27) | 9-27 |
| Command schema | [`packages/schema/src/config/command.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/command.ts#L7-L14) | 7-14 |
| Permission schema | [`packages/schema/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/permission.ts#L56-L67) | 56-67 |
| Identity schema (two kinds: OIDC and command) | [`packages/schema/src/config/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/identity.ts#L13-L49) | 13-49 |

**Key Constants & Defaults**:
- `SchemaURL = "https://opencode.ai/v2/cli.json"` (`cli/src/config/schema.ts`): global CLI/TUI configuration schema
- `unsupportedTopLevel = ["logLevel", "server", "subagent_depth", "layout"]` (`normalize.ts`): legacy top-level fields skipped during normalization
- `registryKey = "HKLM\\SOFTWARE\\Policies\\opencode"` (`core/src/config/discovery.ts`): the registry key for Windows Group Policy; its `Config` string value is a JSON document
- Runtime check for the connection pool default (`core/src/mcp/index.ts`): `config.type === "remote" ? config.pool !== false : config.pool === true && environment.local === true`
- `compaction` runtime defaults: `auto = true`, `background = true`, `keep = 15_000`, `RESERVE_SHARE = 0.15`, `RESERVE_MIN = 16_000` (`packages/core/src/session/compaction.ts`)
- `tool_output` defaults: `MAX_LINES = 2000`, `MAX_BYTES = 50 * 1024` (`packages/core/src/tool-output.ts`)
- `context = 432_000` (`claude-context-caps.ts`); `legacyInput = 272_000`, `currentInput = 500_000` (`openai-context-caps.ts`)

</details>
