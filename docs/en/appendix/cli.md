---
title: "OpenCode CLI Command Reference: v2.5.1 | OpenCode Tutorial"
description: "Master the OpenCode v2.5.1 CLI: all subcommands, global options, the v1 to v2.5.1 command migration table, environment variables, and GitHub source links."
---

# CLI Command Reference

> Complete reference for all `opencode` CLI commands and options, aligned with OpenCode `v2.5.1`.

## 📝 Study Notes

Core takeaways from this reference:

<img src="/images/appendix/cli-notes.mini.webp"
     alt="OpenCode CLI Command Reference Study Notes"
     data-zoom-src="/images/appendix/cli-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## Command Overview

| Command | Description |
| --- | --- |
| `opencode [directory]` | Launch the interactive TUI (default command) |
| `opencode mini` | Launch the compact Mini interactive interface |
| `opencode run` | Execute a one-shot task non-interactively |
| `opencode serve` | Start the API and Web server |
| `opencode api` | Send a single HTTP request to a running server |
| `opencode acp` | Start the ACP (Agent Client Protocol) server |
| `opencode pair` | Print a one-time pairing link to connect a browser or app |
| `opencode auth` | Manage integrations and credentials |
| `opencode models` | List available models |
| `opencode mcp` | Manage MCP servers |
| `opencode plugin` | Manage plugins |
| `opencode session` | Manage sessions |
| `opencode stats` | View usage statistics |
| `opencode service` | Manage the background service |
| `opencode debug` | Debugging and troubleshooting utilities |
| `opencode machine` | Manage remote machines (requires the `machines` feature flag) |
| `opencode reload` | Reload configuration |
| `opencode upgrade` (alias `update`) | Upgrade to the latest or a specific version |
| `opencode uninstall` | Uninstall OpenCode |

### v1 to v2.5.1 Command Migration

The following commands and flags from older tutorials no longer apply in `v2.5.1`:

| v1 Usage | v2.5.1 Equivalent |
| --- | --- |
| `opencode --mini` | `opencode mini` |
| `opencode web`, `opencode attach <url>` | Use `opencode serve` for the server; connect with `opencode --server <url>` or `opencode mini --server <url>` |
| `opencode export`, `opencode import` | `opencode session export`, `opencode session import` |
| `opencode agent list`, `opencode agent create` | `opencode debug agents` (read-only list; `create` was removed) |
| `opencode github`, `opencode pr` | Removed |
| `opencode run --attach <url>` | Use `opencode run --server <url>` to connect to an existing server |
| `opencode run --port` | Removed. Use `--standalone` for a private server (random port); to pick a specific port, run `opencode serve --port` first and connect with `--server` |
| `opencode run --variant high` | Append the variant to the model argument: `-m provider/model#high` |
| `opencode run --command <name>`, `--share` | Removed |
| `opencode auth ls`, `opencode mcp ls` | `opencode auth list`, `opencode mcp list` (no `ls` alias) |
| `opencode mcp debug <name>`, `opencode mcp auth list` | Removed |
| `opencode uninstall --keep-config`, `--keep-data` | Removed: uninstalling now preserves session data, config, and state by default |

---

## Global Options

| Option | Description | Applies To |
| --- | --- | --- |
| `--help` / `-h` | Show help | All commands |
| `--version` / `-v` | Show version number | All commands |
| `--log-level <level>` | Minimum log level: `all`, `trace`, `debug`, `info`, `warn`, `warning`, `error`, `fatal`, `none` | All commands |
| `--completions <shell>` | Print shell completion script: `bash`, `zsh`, `fish`, `powershell`, `sh`, `pwsh` | All commands |
| `--wizard` | Run the command in wizard mode | All commands |
| `--print-logs` | Print logs to stderr (equivalent to setting `OPENCODE_PRINT_LOGS=1`). Background service logs are only emitted when `--standalone` is also used | All commands (can appear before or after the subcommand) |
| `--standalone` | Use a private server for this invocation instead of the background service | Default command and subcommands that support it |
| `--server <url>` | Connect to the specified server instead of the background service | Same as above |

`--server` and `--standalone` are mutually exclusive. You can omit the scheme in `--server`: loopback addresses (`localhost`, `127.0.0.1`, etc.) default to `http://`, while other hosts default to `https://`. Make sure `OPENCODE_PASSWORD` is set when connecting; otherwise you will see `Server at <url> requires a password; set OPENCODE_PASSWORD`.

Subcommands that support `--standalone` and `--server`: `api`, `auth`, `mcp list/auth/logout`, `plugin list/check/update`, `models`, `stats`, `mini`, `run`, `session`, `reload`, `debug agents`, and `debug config`. `debug heap-dump` supports `--server` only. Although `machine` help lists `--standalone`, at runtime it only accepts `--server` or the background service and rejects `--standalone` with an error.

---

## Core Commands

### opencode

Launch the interactive TUI. Running `opencode` without a subcommand invokes this command.

```bash
opencode [directory]
```

By default, it connects to the local background service and starts one if it is not running (printing `Starting background server...`). If the running background service version does not match the current CLI, it is automatically replaced and restarted.

**Arguments & Options**:

| Option | Short | Description |
| --- | --- | --- |
| `directory` | | Directory to start in. If the argument is neither a directory nor a subcommand, help is displayed and an error is raised |
| `--continue` | `-c` | Continue the last session |
| `--session <id>` | `-s` | Session ID to continue; creates a new session with this ID if it does not exist |
| `--prompt <text>` | `-p` | Initial prompt sent automatically on startup |
| `--auto` | | Automatically approve permission requests that are not explicitly denied (dangerous) |

**Examples**:

```bash
# Start in the current directory
opencode

# Start in a specific directory with an initial prompt
opencode ~/projects/demo --prompt "Analyze the code structure of this project"

# Continue the last session
opencode -c

# Connect to a server on another machine
OPENCODE_PASSWORD=xxx opencode --server https://10.20.30.40:4096
```

`--auto` applies to the TUI. The target version still accepts the hidden `--yolo` and `--dangerously-skip-permissions` as compatibility aliases; use the public `--auto` flag directly. Anything matched by a rule configured as `deny` is still refused.

---

### opencode mini

Launch the compact Mini interactive interface. Mini is invoked as `opencode mini`, not `opencode run --mini`.

```bash
opencode mini
```

**Options**:

| Option | Short | Description |
| --- | --- | --- |
| `--continue` | `-c` | Continue the last session |
| `--session <id>` | `-s` | Session ID to continue; creates a new session if it does not exist |
| `--fork` | | Must be paired with `-c` or `-s`: fork the session before continuing. With `-s <id> --fork`, the session must already exist |
| `--replay` / `--no-replay` | | Whether to replay history when continuing a session or resizing the terminal (enabled by default) |
| `--replay-limit <N>` | | Maximum number of recent messages to replay (default `200`; must be a positive integer) |
| `--model <provider/model>` | `-m` | Model to use |
| `--agent <name>` | | Agent to use |
| `--prompt <text>` | `-p` | Initial prompt on startup |

**Examples**:

```bash
# Launch Mini and continue the last session (history replayed by default)
opencode mini -c

# Continue without replaying history
opencode mini -c --no-replay

# Replay only the last 50 messages
opencode mini -c --replay-limit 50
```

Type `!` at the beginning of the Mini input box to enter Shell mode. Press <kbd>Esc</kbd> to exit, or press <kbd>Backspace</kbd> when the cursor is at the start of the input. Submitting a shell command also exits Shell mode automatically.

---

### opencode run

Execute a single task non-interactively—ideal for scripts and CI/CD. Exits when finished without entering an interactive UI.

```bash
opencode run [message..]
```

**Options**:

| Option | Short | Description |
| --- | --- | --- |
| `--continue` | `-c` | Continue the last session |
| `--session <id>` | `-s` | Session ID to use; creates a new session if it does not exist |
| `--fork` | | Must be paired with `-c` or `-s`: fork the session before continuing. With `-s <id> --fork`, the session must already exist |
| `--worktree[=name]` | `-w` | Start a new session in a newly created git worktree, optionally with a custom name |
| `--model <provider/model#variant>` | `-m` | Model to use, with the reasoning variant appended after `#` |
| `--agent <name>` | | Agent to use |
| `--format default\|json` | | Output format (`default` by default; `json` emits newline-delimited JSON events) |
| `--file <path>` | `-f` | Attach a file; repeatable (up to 100 files, max 10 MiB each) |
| `--title <text>` | | Title for the new session |
| `--archived` | | Create the new session as archived so it stays out of the session list (ideal for scripts and CI) |
| `--thinking` | | Display thinking blocks |
| `--auto` | | Automatically approve permission requests that are not explicitly denied (dangerous) |

**Examples**:

```bash
# Basic usage
opencode run "Fix the type errors in src/main.ts"

# Specify a model and reasoning variant
opencode run -m "openrouter/openai/gpt-5#high" "Review this code"

# Attach files
opencode run -f src/main.ts -f package.json "Analyze this project"

# Continue the previous session
opencode run -c "What else needs to be done?"

# Run a one-off task in a new worktree
opencode run --worktree=fix-login "Fix the login validation bug"

# JSON output for scripting
opencode run --format json "List all TypeScript files"

# Create as archived to keep the session list clean
opencode run --archived --title "CI review" "Review the diff"

# Pipe input via stdin
git diff main | opencode run "Check these changes for potential issues"

# Connect to an already running server (use the same password on both sides)
OPENCODE_PASSWORD=your-password opencode serve --port 4096    # in another terminal
OPENCODE_PASSWORD=your-password opencode run --server http://127.0.0.1:4096 "Explain async/await"

# Automatically approve permission prompts
opencode run --auto "Run the test suite and fix any failures"
```

**Common pitfalls**:

- The `--worktree` name must be attached with `=`. If you write `--worktree fix-login "task"`, `fix-login` is treated as part of the prompt and the worktree gets a random name. `--worktree` only starts a new session and errors if combined with `-c` or `-s`.
- `--fork` must be paired with `-c` or `-s`. When using `-s <id> --fork`, the target session must already exist; otherwise it fails with `Session not found`.
- When `message` arguments are provided, stdin is appended as additional context; when `message` is omitted, stdin becomes the prompt itself.
- In non-interactive mode, nobody is there to answer prompts: permission requests are denied by default unless `--auto` is passed; question prompts are cancelled so the model proceeds with assumptions; other input requests fail the run.
- If the background service is already running, `run` reuses it; otherwise it spawns a temporary private server and exits without leaving a new background service behind.

The hidden `--yolo` and `--dangerously-skip-permissions` are equivalent to `--auto` in the target version; do not use them in new scripts.

---

### opencode serve

Start the API and Web server. Opening the same port in a browser serves the Web UI.

```bash
opencode serve
```

**Options**:

| Option | Description |
| --- | --- |
| `--hostname <host>` | Bind address (default `127.0.0.1`) |
| `--port <port>` | Bind port (`0`–`65535`). If omitted, starts at `4096` and increments if already in use |
| `--cors <origin>` | Additional allowed CORS origin; repeatable |
| `--service` | Run in background service mode (used internally by `opencode service start`) |
| `--stdio` | Run in stdio mode: prints one line of JSON `{"url": ...}` to stdout when ready, and exits when stdin closes (used by `--standalone` private servers) |

`--service` and `--stdio` are mutually exclusive.

**Examples**:

```bash
# Start with defaults
opencode serve

# Specify a port and allow remote access
opencode serve --port 4096 --hostname 0.0.0.0
```

On startup, you will see output similar to:

```text
server listening on http://127.0.0.1:4096
server password <random-password>
```

The second line only appears when `OPENCODE_PASSWORD` (or the legacy `OPENCODE_SERVER_PASSWORD`) is not set; a random password is generated on each startup.

---

### opencode api

Send a single HTTP request to a running server without manually assembling authentication headers.

```bash
opencode api <operation | method path>
```

**Arguments & Options**:

| Argument / Option | Short | Description |
| --- | --- | --- |
| `operation` | | OpenAPI operation ID, or `<HTTP method> <path>` |
| `--data <body>` | `-d` | Request body (sent as JSON by default) |
| `--header name:value` | `-H` | Request header (up to 100 headers) |
| `--param key=value` | | OpenAPI path or query parameter |

**Examples**:

```bash
# Inspect enabled feature flags on the server
opencode api get /api/experimental/flag

# Fetch the OpenAPI spec to discover operation IDs
opencode api get /openapi.json

# Subscribe to the event stream (it never ends on its own; pipe to head to grab the first event)
opencode api get /api/event | head -1
```

---

### opencode acp

Start the ACP (Agent Client Protocol) server, communicating over stdin/stdout using newline-delimited JSON (nd-JSON) for ACP-compatible editors.

```bash
opencode acp
```

**Options**:

| Option | Description |
| --- | --- |
| `--login` | Run `auth login` instead of starting the server |

---

### opencode pair

Print a one-time link to connect a browser or app to the local server. Each link can only be used once and expires after 5 minutes.

```bash
opencode pair
```

**Options**:

| Option | Short | Description |
| --- | --- | --- |
| `--url <url>` | | External HTTP(S) URL to embed in the pairing link |
| `--remote` | | Pair through a remote tunnel (exposes the server to the public internet) |
| `--yes` | `-y` | Skip the confirmation prompt the first time `--remote` is enabled (required in non-interactive terminals) |

**Examples**:

```bash
# Pair on the local network
opencode pair

# Pair over a remote tunnel
opencode pair --remote --yes
```

`--remote` and `--url` are mutually exclusive. When neither is passed and the background service is listening on a loopback address (`localhost`, `127.0.0.1`, `[::1]`), the CLI also prints an `ssh -L` port-forwarding hint so you can open the link from your own machine. To allow direct access from other devices on your network, run `opencode service set hostname 0.0.0.0`.

---

## Management Commands

<AdInArticle />

### opencode auth

Manage integrations and credentials. Credentials are stored by the server in its database rather than in `auth.json`.

```bash
opencode auth <subcommand>
```

| Subcommand | Description |
| --- | --- |
| `list` | List authenticated integrations (`--format default\|json`) |
| `login [target]` | Connect an integration. `target` can be an integration ID, name, or well-known provider URL |
| `logout [target] [credential]` | Log out of an account |
| `export [target]` | Print credentials (including secrets) as JSON to stdout |
| `import [file]` | Import output from `auth export`; reads from stdin if `file` is omitted |
| `switch [target] [credential]` | Switch the active account for an integration |

`login` options: `--method <id>` selects the login method (`key` for API key); `--answer key=value` pre-fills login form fields (repeatable). The API key itself is not accepted via `--answer`—it is entered hidden in the terminal, so the `key` method requires an interactive terminal.

**Examples**:

```bash
# Interactively choose an integration to connect
opencode auth login

# Connect a specific integration
opencode auth login anthropic

# Log in with an API key
opencode auth login openai --method key

# List authenticated integrations
opencode auth list

# Switch accounts for an integration
opencode auth switch anthropic
```

The hidden `opencode login` command is an alias for `auth login`.

---

### opencode models

List currently available models, one `providerID/modelID` per line.

```bash
opencode models
```

**Examples**:

```bash
# List all available models
opencode models

# Filter by provider
opencode models | grep ^anthropic/
```

---

### opencode mcp

Manage MCP servers.

```bash
opencode mcp <subcommand>
```

| Subcommand | Description |
| --- | --- |
| `list` | List MCP servers and their status (`✓` connected, `⚠` auth required, `✗` failed, `○` other such as disabled) |
| `add <name>` | Add an MCP server and write it to config |
| `auth [name]` | Authenticate with a remote MCP server that supports OAuth |
| `logout <name>` | Remove OAuth credentials for an MCP server |

`add` options: `--url <url>` for a remote server URL; `--header name=value` for remote HTTP headers; `--env name=value` for local server environment variables; `--global` to write to global config instead of project config. Put the local server command after `--` so its own flags are not parsed by `opencode`.

**Examples**:

```bash
# List MCP servers
opencode mcp list

# Add a local server
opencode mcp add docs -- npx -y <mcp-package>

# Add a remote server
opencode mcp add my-remote --url https://example.com/mcp

# Authenticate via OAuth
opencode mcp auth my-remote

# Remove OAuth credentials
opencode mcp logout my-remote
```

Provide either `--url` or a command, not both. `--header` is only valid with remote servers (`--url`), and `--env` is only valid with local commands; mixing them returns an error.

---

### opencode plugin

Manage plugins.

```bash
opencode plugin <subcommand>
```

| Subcommand | Description |
| --- | --- |
| `list` | List plugins (`--builtin` includes built-in plugins) |
| `add <package>` | Install a plugin and add it to config: plugins with a Server or GUI entry are written to global `opencode.json`; TUI-only plugins are written to `cli.json` |
| `check [target]` | Check for plugin updates |
| `update [target]` | Update plugins; omit `target` to update all outdated plugins |
| `remove <package>` | Remove a plugin from config |

`<package>` can be an npm package name or a Git repository URL.

**Examples**:

```bash
# List plugins
opencode plugin list

# Install a plugin
opencode plugin add <npm-package-or-git-repo>

# Check and update
opencode plugin check
opencode plugin update
```

---

### opencode session

Manage sessions.

```bash
opencode session <subcommand>
```

| Subcommand | Description |
| --- | --- |
| `list` | List top-level sessions for the current project, newest first |
| `delete <sessionID>` | Delete a session and its child sessions |
| `export [session]` | Export session data as JSON; prompts interactively if ID is omitted |
| `import <file>` | Import a session from a JSON file or URL |

**Options**:

| Subcommand | Option | Short | Description |
| --- | --- | --- | --- |
| `list` | `--max-count <N>` | `-n` | Limit to the most recent N sessions (default `100`) |
| `list` | `--format table\|json` | | Output format (default `table`) |
| `export` | `--sanitize` | | Redact sensitive data in conversation history and files |
| `import` | `--directory <dir>` | | Target directory for the imported session (default: current directory) |

**Examples**:

```bash
# List sessions
opencode session list

# List the 10 most recent sessions
opencode session list -n 10

# Output as JSON
opencode session list --format json

# Export with sensitive data redacted
opencode session export ses_abc123 --sanitize > backup.json

# Import from file; prints "Session already exists" if the ID already exists
opencode session import backup.json
```

---

### opencode stats

View usage statistics.

```bash
opencode stats
```

**Options**:

| Option | Description |
| --- | --- |
| `--days <N>` | Last N days (`0` means today) |
| `--year <YYYY>` | Specific calendar year |
| `--all` | All-time history |
| `--project <id>` | Filter by project (`.` means the current project) |
| `--models` | Show per-model breakdown |
| `--tools` | Show tool reliability breakdown |
| `--cost` | Show cost and token breakdown |
| `--full` | Show all breakdown sections |
| `--limit <N>` | Number of rows per breakdown section (default `5`) |
| `--json` | Output as JSON |

`--days`, `--year`, and `--all` are mutually exclusive.

**Examples**:

```bash
# View summary stats
opencode stats

# View the last 7 days
opencode stats --days 7

# Top 5 models used in the current project
opencode stats --project . --models --limit 5
```

---

### opencode service

Manage the background service. TUI, `run`, `auth`, and other commands connect to it by default.

```bash
opencode service <subcommand>
```

| Subcommand | Description |
| --- | --- |
| `start` | Start the background service and print its URL |
| `stop` | Stop the background service |
| `restart` | Restart the background service and print its URL |
| `status` | Show status: prints the URL if running, otherwise `stopped` |
| `get [key] [name]` | Read service config; without arguments prints all config while masking the password and `remote.route` |
| `set <key> <value> [env-value]` | Write service config |
| `unset <key> [name]` | Remove a service config entry |

Configurable `key` values: `disabled`, `remote`, `hostname`, `port`, `password`, `cors`, `env`. Changing `remote`, `hostname`, `port`, `password`, `cors`, or `env` stops the running service so it restarts with the new config on next use; setting `disabled` to `true` also stops the service.

**Examples**:

```bash
# Check status
opencode service status

# Change the listening port
opencode service set port 4096

# Allow LAN devices to connect
opencode service set hostname 0.0.0.0

# Set an environment variable for the background service (it may not inherit your shell env)
opencode service set env HTTPS_PROXY http://proxy:8080
opencode service unset env HTTPS_PROXY

# Read the current password
opencode service get password
```

---

### opencode debug

Debugging and troubleshooting tools.

```bash
opencode debug <subcommand>
```

| Subcommand | Description |
| --- | --- |
| `config` | List each configuration source and its contents as JSON (secrets redacted) |
| `paths [name]` | Show global paths: data, config, cache, state, etc. |
| `agents` | List currently available agents as JSON |
| `heap-dump` | Ask the running server to write a heap snapshot and print its path (`--directory <dir>` sets the output directory) |

`paths` accepts an optional name to print a single path: `db`, `home`, `data`, `config`, `cache`, `state`, `tmp`, `bin`, `log`, `repos`.

**Examples**:

```bash
# Inspect the effective configuration
opencode debug config

# Show all global paths
opencode debug paths

# Show only the log directory
opencode debug paths log
```

`debug config` reads from the main configuration service; UI settings from `cli.json` are not included in its output.

---

### opencode machine

Manage remote machines so tools can operate on files and processes on another machine. This is an experimental feature gated by the `machines` feature flag: enabled by default in local and dev builds, disabled by default in release builds.

The flag takes effect on the server side, so it must be set somewhere the server can read. The recommended approach is to enable it in global `opencode.json` and then restart the background service:

```jsonc
// ~/.config/opencode/opencode.json
{
  "experimental": { "machines": true }
}
```

```bash
opencode service restart
opencode machine list
```

You can also use an environment variable, provided it is present in the background service process: if the background service is not running yet, `OPENCODE_FLAGS=machines opencode machine list` works directly; if it is already running, run `opencode service set env OPENCODE_FLAGS machines` followed by `opencode service restart`.

`machine` only connects to the background service or a server specified via `--server`; it does not accept `--standalone`.

```bash
opencode machine <subcommand>
```

| Subcommand | Description |
| --- | --- |
| `add <name>` | Add a machine and print a one-time join string (`--url <url>` for the external URL, `--replace` to replace keys for an already paired machine) |
| `list` | List machines |
| `remove <name>` | Remove a machine |
| `update [name]` | Update the worker on a machine (`--all` updates all online machines, `--to <version>` targets a specific version, `--force` stops running commands immediately, `--wait` waits until the machine reconnects) |

---

### opencode reload

Tell the server to reload its configuration. Prints `Configuration reloaded` on success.

```bash
opencode reload
```

---

### opencode upgrade

Upgrade to the latest or a specific version. `update` is an alias.

```bash
opencode upgrade [target]
```

**Options**:

| Option | Short | Description |
| --- | --- | --- |
| `--method <method>` | `-m` | Installation method: `curl`, `npm`, `pnpm`, `bun`, `yarn`, `vp`, `brew`, `winget` |

**Examples**:

```bash
# Upgrade to the latest version
opencode upgrade

# Upgrade or downgrade to a specific version (leading "v" is optional)
opencode upgrade v2.5.1
```

If `--method` is omitted, the installation method is auto-detected. To disable automatic update checks on startup, set `OPENCODE_DISABLE_AUTOUPDATE=1`.

---

### opencode uninstall

Uninstall OpenCode. Session data, configuration, and state are preserved by default—this only clears caches, stops the background service, and runs the package manager's uninstall command.

```bash
opencode uninstall
```

**Options**:

| Option | Short | Description |
| --- | --- | --- |
| `--dry-run` | | Only show what would be removed |
| `--force` | `-f` | Skip the confirmation prompt |

**Examples**:

```bash
# Preview what will be removed
opencode uninstall --dry-run

# Confirm and uninstall
opencode uninstall
```

---

## Environment Variables

### Configuration & Startup

| Variable | Type | Description |
| --- | --- | --- |
| `OPENCODE_CONFIG` | string | Path to a configuration file |
| `OPENCODE_CONFIG_DIR` | string | Path to a configuration directory |
| `OPENCODE_CONFIG_CONTENT` | string | Inline JSON configuration; supports `{env:...}` and `{file:...}` variable substitution |
| `OPENCODE_CONFIG_PROJECT_DISABLE` | boolean | Skip loading project configuration. Legacy alias `OPENCODE_DISABLE_PROJECT_CONFIG` still works |
| `OPENCODE_DISABLE_CLAUDE_CODE` | boolean | Do not read the Skills in `.claude` or `CLAUDE.md` |
| `OPENCODE_DISABLE_CLAUDE_CODE_SKILLS` | boolean | Disable `.claude` Skills only |
| `OPENCODE_DISABLE_CLAUDE_CODE_PROMPT` | boolean | Disable `CLAUDE.md` instructions only |
| `OPENCODE_FLAGS` | string | Feature flags, comma-separated; `-key` disables a flag, `all` enables all non-opt-in flags. See [Experimental Features](/en/appendix/experimental-features) |
| `OPENCODE_DISABLE_AUTOUPDATE` | boolean | Disable automatic update checks (`1` or `true`) |
| `OPENCODE_GIT_BASH_PATH` | string | Path to Git Bash on Windows; used by the upgrade script and the shell tool |

Boolean variables take effect when set to `1` or `true`.

### Logging & Debugging

| Variable | Type | Description |
| --- | --- | --- |
| `OPENCODE_LOG_LEVEL` | string | Minimum log level read at process startup: `DEBUG`, `INFO`, `WARN`, `ERROR` (default `INFO`) |
| `OPENCODE_PRINT_LOGS` | string | When set to `1`, prints logs to stderr (this is what `--print-logs` sets) |
| `OPENCODE_MODELS_URL` | string | Mirror URL for the model catalog (models.dev) |
| `OPENCODE_MODELS_PATH` | string | Path to a local model catalog file |
| `OPENCODE_DISABLE_MODELS_FETCH` | boolean | Do not fetch the model catalog over the network |
| `OPENCODE_DB` | string | Database filename or path. Defaults to `opencode.db` in the data directory; other release channels use `opencode-<channel>.db` |
| `OPENCODE_DISABLE_CHANNEL_DB` | boolean | Do not split database files by release channel |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | string | OpenTelemetry OTLP endpoint; enables log and trace export when set |
| `OTEL_EXPORTER_OTLP_HEADERS` | string | OTLP request headers |

### File Watching

| Variable | Type | Description |
| --- | --- | --- |
| `OPENCODE_FILEWATCHER_DISABLE` | boolean | Disable file watching. Legacy alias `OPENCODE_DISABLE_FILEWATCHER` still works |
| `OPENCODE_DISABLE_FFF` | boolean | Disable the `fff` file-search backend (enabled by default on non-Windows platforms) |

### Server Security

Used by `opencode serve` and clients connecting to a server:

| Variable | Type | Description |
| --- | --- | --- |
| `OPENCODE_PASSWORD` | string | Server password; also used by clients when connecting via `--server` |
| `OPENCODE_SERVER_PASSWORD` | string | Legacy name; still supported with lower priority than `OPENCODE_PASSWORD` |

::: tip v2.5.1 Always Requires a Password
The username is fixed to `opencode` (`OPENCODE_SERVER_USERNAME` has been removed). When running `opencode serve` in the foreground without a password set, a random password is generated and printed as `server password ...`. For the background service, a password is automatically generated and saved—inspect it with `opencode service get password`.
:::

**Example**:

```bash
# Set a fixed password for a foreground server
export OPENCODE_PASSWORD=your-secure-password
opencode serve --hostname 0.0.0.0
```

### Provider API Keys

Set provider API keys via their respective environment variables:

| Variable | Description |
| --- | --- |
| `OPENCODE_API_KEY` | API key for OpenCode-hosted models |
| `COPILOT_GITHUB_TOKEN` | Token for GitHub Copilot. Copilot reads only this variable and ignores `GITHUB_TOKEN` |
| `ANTHROPIC_API_KEY` | Anthropic API key |
| `OPENAI_API_KEY` | OpenAI API key |
| `DEEPSEEK_API_KEY` | DeepSeek API key |
| `GROQ_API_KEY` | Groq API key |

### Removed Variables

The following v1 environment variables are no longer read anywhere in the `v2.5.1` CLI or server source code—setting them has no effect:

| Removed | Replacement |
| --- | --- |
| `OPENCODE_EXPERIMENTAL` and all `OPENCODE_EXPERIMENTAL_*` | `OPENCODE_FLAGS=key1,-key2` or the `experimental` object in `opencode.json`; see [Experimental Features](/en/appendix/experimental-features) |
| `OPENCODE_ENABLE_EXA` | No flag needed. The `websearch` tool is registered by default; choose a provider via top-level `websearch` config |
| `OPENCODE_PERMISSION` | `permissions` in your config file |
| `OPENCODE_AUTO_SHARE` | `share` in your config file |
| `OPENCODE_DISABLE_AUTOCOMPACT` | `compaction.auto: false` in your config file |
| `OPENCODE_DISABLE_TERMINAL_TITLE` | `terminal.title: false` in `cli.json` |
| `OPENCODE_SERVER_USERNAME` | Username is fixed to `opencode` |
| `OPENCODE_DISABLE_LSP_DOWNLOAD` | No replacement; `v2.5.1` has no experimental LSP tool |
| `OPENCODE_DISABLE_DEFAULT_PLUGINS` | Enable/disable entries under top-level `plugins` config |
| `OPENCODE_DISABLE_PRUNE`, `OPENCODE_ENABLE_EXPERIMENTAL_MODELS` | No replacement |

---

## Related Resources

- [Configuration Reference](/en/appendix/config-ref) - Complete configuration file guide
- [Experimental Features](/en/appendix/experimental-features) - `OPENCODE_FLAGS` and the `experimental` field
- [Slash Commands Cheat Sheet](/en/appendix/commands) - In-TUI commands
- [Model Providers](/en/appendix/providers) - Available providers and models

## Source Code Reference

> Baseline: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Behavior | Source | Lines |
| --- | --- | --- |
| Complete command tree: subcommands, arguments, aliases | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L73-L654) | 73-654 |
| Global options `--print-logs`, `--standalone`, `--server` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L8-L47) | 8-47 |
| `--auto` and hidden compatibility aliases | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L49-L59) | 49-59 |
| Default command (TUI) arguments | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L73-L93) | 73-93 |
| `upgrade` (alias `update`) and `uninstall` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L95-L123) | 95-123 |
| `acp`, `api`, `debug` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L124-L188) | 124-188 |
| `auth` subcommands and hidden `login` alias | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L189-L257) | 189-257 |
| `mcp`, `plugin`, `models` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L258-L352) | 258-352 |
| `stats`, `mini` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L353-L419) | 353-419 |
| `run` arguments | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L420-L471) | 420-471 |
| `session`, `service`, `reload` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L472-L567) | 472-567 |
| `machine`, `pair`, `serve` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L568-L650) | 568-650 |
| Command-to-handler dispatch | [`packages/cli/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/index.ts#L54-L116) | 54-116 |
| Framework built-in global options (recorded from TypeScript CLI help output) | [`packages/cli-rs/crates/cli/tests/fixtures/cli/help/opencode.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli-rs/crates/cli/tests/fixtures/cli/help/opencode.txt#L18-L24) / [`run.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli-rs/crates/cli/tests/fixtures/cli/help/run.txt#L24-L32) | 18-24, 24-32 |
| `--worktree[=name]` must use `=` to attach the value | [`packages/cli/src/framework/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/framework/flag.ts#L3-L12) | 3-12 |
| Default command connects to background service and forwards `--auto` to TUI | [`packages/cli/src/commands/handlers/default.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/default.ts#L19-L173) | 19-173 |
| Mini replay defaults and config fallback | [`packages/cli/src/commands/handlers/mini.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mini.ts#L9-L45) | 9-45 |
| Mini Shell mode entry and exit | [`packages/tui/src/mini/footer.prompt.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/mini/footer.prompt.tsx#L1244-L1281) | 1244-1281, 1410-1421 |
| `run` reuses background service without leaving a new one | [`packages/cli/src/commands/handlers/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/run.ts#L6-L44) | 6-44 |
| `run` stdin rules, `--fork`/`--worktree` exclusivity, title & archived | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L59-L146) | 59-146 |
| `run` file attachments: 10 MiB limit, text inlining | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L163-L195) | 163-195 |
| `run` non-interactive permission and question handling | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L97-L141) | 97-141 |
| `--format json` newline-delimited event output | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L367-L371) | 367-371 |
| `serve` mode dispatch (default / `--service` / `--stdio`) and exclusivity | [`packages/cli/src/commands/handlers/serve.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/serve.ts#L6-L17) | 6-17 |
| `serve` default host, port, password, and startup output | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L69-L97) | 69-97, 226-228 |
| `serve` default port 4096, increments if already in use | [`packages/server/src/process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/process.ts#L182-L189) | 182-189 |
| `serve` also hosts the Web UI | [`packages/cli/src/services/web-ui.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/web-ui.ts#L7-L33) | 7-33 |
| `--server` / `--standalone` resolution and exclusivity | [`packages/cli/src/services/server-connection.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/server-connection.ts#L27-L66) | 27-66 |
| `--server` scheme inference when omitted | [`packages/cli/src/services/service-urls.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/service-urls.ts#L11-L22) | 11-22 |
| `OPENCODE_PASSWORD` and legacy fallback | [`packages/cli/src/env.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/env.ts#L7-L22) | 7-22 |
| `auth list` output | [`packages/cli/src/commands/handlers/auth/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/list.ts#L19-L51) | 19-51 |
| `auth login`: target resolution, well-known discovery, login methods | [`packages/cli/src/commands/handlers/auth/login.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/login.ts#L43-L137) | 43-137 |
| `auth logout` / `switch` | [`auth/logout.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/logout.ts#L19-L39) / [`auth/switch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/switch.ts#L19-L39) | 19-39 |
| `auth export` / `import` | [`auth/export.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/export.ts#L8-L31) / [`auth/import.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/import.ts#L11-L60) | 8-31, 11-60 |
| Database credential storage | [`packages/core/src/credential.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/credential.ts#L85-L220) | 85-220 |
| `models` output | [`packages/cli/src/commands/handlers/models.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/models.ts#L10-L25) | 10-25 |
| `mcp list` status icons | [`packages/cli/src/commands/handlers/mcp/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/list.ts#L9-L50) | 9-50 |
| `mcp add`: command after `--` and target config file | [`packages/cli/src/commands/handlers/mcp/add.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/add.ts#L10-L57) | 10-57 |
| `mcp auth` / `logout` | [`mcp/auth.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/auth.ts#L16-L75) / [`mcp/logout.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/logout.ts#L12-L37) | 16-75, 12-37 |
| `plugin list` table | [`packages/cli/src/commands/handlers/plugin/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/plugin/list.ts#L16-L99) | 16-99 |
| `plugin add` writes to global or TUI config | [`packages/cli/src/commands/handlers/plugin/add.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/plugin/add.ts#L14-L51) | 14-51 |
| `plugin check` / `update` / `remove` | [`plugin/check.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/plugin/check.ts#L7-L14) / [`plugin/update.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/plugin/update.ts#L8-L47) / [`plugin/remove.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/plugin/remove.ts#L11-L34) | 7-14, 8-47, 11-34 |
| `session list` default 100 items and pager | [`packages/cli/src/commands/handlers/session/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/list.ts#L10-L106) | 10-106 |
| `session export` / `import` | [`session/export.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/export.ts#L11-L84) / [`session/import.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/import.ts#L11-L59) | 11-84, 11-59 |
| `stats` flag exclusivity and time range | [`packages/cli/src/commands/handlers/stats.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/stats.ts#L12-L56) | 12-56, 141-160 |
| `service` configurable keys and read/write logic | [`packages/cli/src/services/service-config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/service-config.ts#L16-L29) | 16-29, 222-400 |
| `service start` / `stop` / `restart` / `status` | [`service/start.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/service/start.ts#L8-L14) / [`service/stop.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/service/stop.ts#L7-L13) / [`service/restart.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/service/restart.ts#L8-L17) / [`service/status.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/service/status.ts#L8-L14) | 8-14, 7-13, 8-17, 8-14 |
| `debug agents` / `config` | [`debug/agents.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/agents.ts#L10-L25) / [`debug/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/config.ts#L10-L18) | 10-25, 10-18 |
| `debug paths` output paths | [`packages/cli/src/commands/handlers/debug/paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) | 8-23 |
| `debug heap-dump` requires an already running server | [`packages/cli/src/commands/handlers/debug/heap-dump.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/heap-dump.ts#L12-L63) | 12-63 |
| `machine` requires the `machines` flag | [`packages/cli/src/commands/handlers/machine/common.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/machine/common.ts#L113-L116) | 113-116 |
| `machine update` target selection and `--wait` | [`packages/cli/src/commands/handlers/machine/update.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/machine/update.ts#L44-L167) | 44-119, 130-167 |
| `machine` rejects `--standalone` and requires background service or `--server` | [`packages/cli/src/commands/handlers/machine/common.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/machine/common.ts#L24-L37) | 24-37 |
| `machines` flag evaluated in server base config | [`packages/server/src/handlers/machine.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/handlers/machine.ts#L89-L96) | 89-96 |
| Newly spawned background service inherits current environment variables | [`packages/client/src/service-contender.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/service-contender.ts#L19-L29) | 19-29 |
| `-s <id> --fork` requires an existing session | [`packages/cli/src/session-target.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/session-target.ts#L106-L120) | 106-120 |
| Mini `--fork` and `--replay-limit` constraints | [`packages/cli/src/mini.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/mini.ts#L196-L202) | 196-202 |
| `pair` link generation, expiration, and remote confirmation | [`packages/cli/src/commands/handlers/pair.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/pair.ts#L13-L120) | 13-120 |
| Pairing code expires in 5 minutes and is single-use | [`packages/server/src/pairing.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/pairing.ts#L7-L31) | 7-31 |
| `auth login` API key requires an interactive terminal | [`packages/cli/src/commands/handlers/auth/form.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/form.ts#L12-L66) | 12-66 |
| `acp` nd-JSON communication and `--login` | [`packages/cli/src/commands/handlers/acp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/acp.ts#L13-L59) | 13-59 |
| `api` two request syntaxes | [`packages/cli/src/commands/handlers/api.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/api.ts#L18-L94) | 18-94 |
| `upgrade` installation method list | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L14-L16) | 14-16 |
| `OPENCODE_DISABLE_AUTOUPDATE` skips update checks | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L607-L635) | 607-635 |
| `OPENCODE_GIT_BASH_PATH` | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L238-L252) | 238-252 |
| `uninstall` preserves data and removes caches only | [`packages/cli/src/commands/handlers/uninstall.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/uninstall.ts#L14-L118) | 14-118 |
| Config, model catalog, and file watcher environment variables | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L113-L150) | 113-150 |
| `OPENCODE_CONFIG_DIR` | [`packages/util/src/global.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/global.ts#L79) / [`packages/cli/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/index.ts#L161-L163) | 79, 161-163 |
| `OPENCODE_CONFIG_CONTENT` and variable substitution | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L325-L338) | 325-338 |
| `OPENCODE_LOG_LEVEL`, `OPENCODE_PRINT_LOGS` | [`packages/util/src/observability/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability/logging.ts#L159-L173) | 159-173 |
| `--print-logs` sets environment variable | [`packages/cli/src/framework/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/framework/runtime.ts#L84-L104) | 84-104 |
| `OPENCODE_DB`, `OPENCODE_DISABLE_CHANNEL_DB` | [`packages/cli/src/database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/database-path.ts#L4-L13) | 4-13 |
| OTLP endpoint and headers | [`packages/util/src/observability.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability.ts#L20-L49) | 20-49 |
| `OPENCODE_FLAGS` format | [`packages/core/src/flag/resolve.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/flag/resolve.ts#L13-L19) | 13-19 |
| `COPILOT_GITHUB_TOKEN` | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/github-copilot.ts#L296-L305) | 296-305 |
| `OPENCODE_API_KEY` | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/opencode.ts#L478-L496) | 478-496 |
