---
title: "Debugging & Diagnostics: opencode debug, Logs & Heap Dumps | OpenCode Tutorial"
subtitle: "Inspect runtime state with opencode debug, logs, and heap snapshots"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.22"
duration: "22 minutes"
practice: "20 minutes"
level: "Advanced"
description: "Learn OpenCode v2.5.1's four opencode debug subcommands (agents, config, heap-dump, paths), locate logs and DB, tune log levels, and migrate v1 debug commands."
tags:
  - "Debugging"
  - "Logs"
  - "Troubleshooting"
prerequisite:
  - "Command-Line Basics"
---

# 5.22 Debugging and Diagnostic Tools

> Aligned with OpenCode `v2.5.1`: `opencode debug` has only 4 subcommands. Legacy commands from older guides—`skill`, `lsp`, `file`, `rg`, `snapshot`, and `scrap`—have all been removed.

**`opencode debug`** is OpenCode's built-in troubleshooting command group. In `v2.5.1`, it consists of four subcommands—`agents`, `config`, `heap-dump`, and `paths`. Paired with the log file and `--print-logs`, they answer the three questions that come up most during troubleshooting: where configuration is coming from, what the server is doing, and where files live on disk.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/22-debugging-notes.mini.webp"
     alt="5.22 Debugging and Diagnostic Tools Study Notes"
     data-zoom-src="/images/5-advanced/22-debugging-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

## What You'll Learn

- Name the 4 `opencode debug` subcommands in `v2.5.1` and explain what each outputs
- Locate log files, the SQLite database, and configuration files in three commands
- Switch logging to `DEBUG` and stream server logs directly to your terminal
- Capture a heap snapshot from a running background server
- Translate legacy v1 debugging commands into their v2 equivalents

## Your Current Challenges

- Your config change didn't take effect, and you can't tell whether the file has a mistake or another config layer overrode it
- The UI only displays `Failed to send prompt`, while the actual details are buried on the server side
- You followed an older tutorial, ran `opencode debug skill`, and got `Unknown subcommand`

## When to Use This

- You edited `opencode.json`, Agents, MCP servers, or plugins and the runtime behavior doesn't match what you expected
- You're filing a bug report and need diagnostics such as version, session ID, and logs
- The server hangs or memory usage spikes and you need a snapshot of live state before restarting

## Quick Summary: Where v1 Commands Went in v2.5.1

| v1 Syntax | v2.5.1 Status | What to Do Now |
| --- | --- | --- |
| `opencode debug config` | Kept, output changed | Lists each config source as an array rather than a single merged object |
| `opencode debug paths` | Kept, optional argument added | `opencode debug paths [name]`, where `name` can be any of 10 keys such as `log` or `db` |
| `opencode debug agent <name>` | Renamed and simplified | `opencode debug agents` lists all Agents; `--tool` manual tool execution was removed |
| `opencode debug skill`, `scrap`, `info`, `startup` | Removed | No identically named replacement; for Skills see [Step 5](#_5-v2-replacements-for-removed-commands) |
| `opencode debug file ...`, `opencode debug rg ...` | Removed | Use `ls`, `cat`, and `rg` directly |
| `opencode debug lsp ...` | Removed | `v2.5.1` does not run language servers; use your project's own linter and typechecker |
| `opencode debug snapshot ...` | Removed | No direct replacement |
| `opencode db path`, `opencode db [query]` | Removed | Use `opencode debug paths db` for the database path |
| `--pure`, `OPENCODE_PURE` | Removed | Diagnose plugin issues with `opencode plugin list` and `opencode plugin check` |
| `logLevel` in config | Ignored (Debug-level diagnostic only) | Set the `OPENCODE_LOG_LEVEL` environment variable at startup |
| `tui.json`, `tui.jsonc` | Replaced by `cli.json` | Terminal UI settings live in `~/.config/opencode/cli.json` |
| None | Added `opencode debug heap-dump` | Capture a heap snapshot from a running server |

Running a nonexistent subcommand produces an immediate error in `v2.5.1`:

```bash
$ opencode debug skill
```

```text
ERROR
  Unknown subcommand "skill" for "opencode debug"
```

The terminal also prints help for `opencode debug`, showing those exact 4 entries under `SUBCOMMANDS`.

## 🎒 Before You Start

- [ ] OpenCode `v2.5.1` installed: `opencode --version` prints `opencode v2.5.1`
- [ ] Comfortable running terminal commands and inspecting file paths
- [ ] Know where your `opencode.json` lives—if not, read [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) first

## Core Concepts

v2 uses a client-server architecture. Interfaces like the TUI and `opencode run` are clients, while a shared background server owns sessions, plugins, permissions, and model requests. The first step in troubleshooting is figuring out whether an issue sits in the client, the server, or a specific project.

```text
  opencode (TUI) / opencode run        Client: UI and user input only
        |
        | HTTP
        v
  Background server (separate process) Sessions, plugins, permissions, model calls

  Both write to the same log file: ~/.local/share/opencode/log/opencode.log
```

The 4 subcommands split cleanly into two groups based on whether they talk to the server:

| Subcommand | Connects to Server? | Question It Answers |
| --- | --- | --- |
| `opencode debug paths` | No (purely local) | Where are files stored? |
| `opencode debug config` | Yes | Which files are supplying configuration? |
| `opencode debug agents` | Yes (waits for plugins to finish loading) | Which Agents are actually registered at runtime? |
| `opencode debug heap-dump` | Yes (targets an already-running server only) | What is in the server's memory right now? |

## Follow Along

### 1. Confirm the Server Is Alive

```bash
# Prints the background server URL if running, or "stopped" otherwise
opencode service status

# Inspect server version and PID
opencode api get /api/info
```

**You should see** (for the second command, illustrative):

```json
{
  "version": "2.5.1",
  "pid": 48213,
  "urls": ["http://127.0.0.1:49374"],
  "paths": { "tmp": "/tmp/opencode" }
}
```

- The port in `urls` depends on the release channel. Background servers on the `latest`, `beta`, `dev`, and `next` channels default to `49374`; other channels and Windows differ, so go by the actual output.
- `status` prints `stopped`: run `opencode service start`, or simply launch `opencode`.
- Server is running but stuck: run `opencode service restart` (or `/restart` inside the TUI).
- `version` doesn't match your CLI: the next time you open the TUI, the client prints `Restarting background server (version mismatch)...` and swaps in a matching version. If you don't want to wait, run `opencode service restart` manually.

::: warning `opencode api` May Start the Server
If no server is running, `opencode api` will launch the background service automatically. If you only want to check file paths, skip ahead to `opencode debug paths`, which never contacts the server.
:::

### 2. opencode debug paths: Find Where Files Live

```bash
opencode debug paths
```

**You should see** (on Linux and macOS, with `me` replaced by your username):

```text
home       /home/me
data       /home/me/.local/share/opencode
cache      /home/me/.cache/opencode
config     /home/me/.config/opencode
state      /home/me/.local/state/opencode
tmp        /tmp/opencode
bin        /home/me/.cache/opencode/bin
log        /home/me/.local/share/opencode/log
repos      /home/me/.local/share/opencode/repos
db         /home/me/.local/share/opencode/opencode.db
```

Need a single path for a shell command or script? Pass the key name directly to print just that path:

```bash
opencode debug paths log     # Log directory
opencode debug paths db      # SQLite database file
opencode debug paths config  # Config directory
```

There are 10 valid keys in total: `db`, `home`, `data`, `config`, `cache`, `state`, `tmp`, `bin`, `log`, and `repos`.

| Key | Default Location | What Lives Here |
| --- | --- | --- |
| `home` | User home directory | Plan mode plan files live under `.opencode/plan/` inside it |
| `data` | `~/.local/share/opencode` | Parent directory for the database and logs |
| `cache` | `~/.cache/opencode` | Caches (safe to clear) |
| `config` | `~/.config/opencode` | `opencode.json`, `cli.json`, and service `service.json` |
| `state` | `~/.local/state/opencode` | Service registration `service.json` and lock files |
| `tmp` | `opencode` under the OS temp dir | Temporary files |
| `bin` | `~/.cache/opencode/bin` | Auto-downloaded binaries such as ripgrep |
| `log` | `~/.local/share/opencode/log` | Log files |
| `repos` | `~/.local/share/opencode/repos` | Cached Git repositories from `references` config |
| `db` | `~/.local/share/opencode/opencode.db` | SQLite database |

Three details worth noting:

- Root directories honor XDG variables: `XDG_DATA_HOME`, `XDG_CACHE_HOME`, `XDG_CONFIG_HOME`, and `XDG_STATE_HOME`. Setting `OPENCODE_CONFIG_DIR` overrides only `config`.
- The database filename defaults to `opencode.db`. Release channels `latest`, `beta`, `dev`, `next`, and `prod` all share that name, while other channels (such as a self-built `local` build) include the channel suffix as `opencode-<channel>.db`. Set `OPENCODE_DISABLE_CHANNEL_DB=1` to always use `opencode.db`, or set `OPENCODE_DB` to specify a custom filename or path directly.
- On Windows, replace `~` with `%USERPROFILE%`—for example, logs live at `%USERPROFILE%\.local\share\opencode\log\opencode.log`.

### 3. opencode debug config: Trace Where Config Comes From

This command changed the most between v1 and v2. Where v1 printed a single merged object, `v2.5.1` prints an array in which every element represents a configuration source.

```bash
opencode debug config
```

**You should see** (illustrative, with most fields omitted):

```json
[
  {
    "type": "document",
    "path": "/home/me/.config/opencode/opencode.json",
    "info": {
      "$schema": "https://opencode.ai/config.json",
      "model": { "providerID": "anthropic", "model": "claude-sonnet-5-5" },
      "permissions": [{ "action": "read", "resource": "*.env", "effect": "ask" }],
      "mcp": {
        "servers": { "docs": { "type": "remote", "url": "https://mcp.example.com/mcp" } }
      },
      "providers": { "acme": { "settings": { "apiKey": "***" } } }
    }
  },
  { "type": "directory", "path": "/home/me/project" }
]
```

How to read this output:

| What You See | Meaning |
| --- | --- |
| `type: "document"` | A configuration document; `path` points to its file on disk |
| `type: "directory"` | A directory participating in config discovery—listed even if it doesn't contain a config file yet |
| `info` | Only the fields explicitly set in that document; unset fields are omitted |
| `"***"` | A secret value redacted for output |

- A `document` without a `path` comes from a non-file source, such as inline content supplied via `OPENCODE_CONFIG_CONTENT`.
- Entries are ordered from lowest to highest precedence, so later documents override earlier ones for matching fields. Managed `policies` are the exception—they are separated out and placed at the front.
- Redaction happens only when printing this output. Keys containing `apiKey`, `secret`, `password`, `credential`, or `privateKey`, strings whose keys end in `token`, `authorization`, or `cookie`, every string inside `headers`, and URLs containing embedded credentials all render as `"***"`. OpenCode itself still reads the real values.

::: tip Finding Which Layer Overrode a Setting
If you suspect a setting is being overridden, scan the array from the end backward. For regular settings, the first document you encounter that defines the field is the one that wins.
:::

Three common misconceptions:

- **Can't find `theme` or `keybinds`**: Terminal UI settings live in `~/.config/opencode/cli.json`. They are read and written directly by the CLI client, not loaded by the background server, so they won't show up here.
- **`logLevel` in an old config file**: v2 ignores this field; only a Debug-level diagnostic is logged, which isn't visible at the default log level. Use the environment variable in Step 7 to change log levels.
- **`info.agents` only shows your custom Agents**: Built-in Agents aren't stored in config files—use the next command to see them.

### 4. opencode debug agents: Inspect Runtime Agents

```bash
opencode debug agents
```

**You should see** (excerpt: only `build` and `plan` kept, with `request` and similar fields omitted and `permissions` trimmed to the key rule):

```json
[
  {
    "id": "build",
    "name": "Build",
    "description": "The default agent. Executes tools based on configured permissions.",
    "mode": "primary",
    "hidden": false,
    "permissions": [{ "action": "*", "resource": "*", "effect": "allow" }]
  },
  {
    "id": "plan",
    "name": "Plan",
    "description": "Read-only agent for exploring the codebase and planning work before implementation.",
    "mode": "primary",
    "hidden": false,
    "permissions": [{ "action": "edit", "resource": "*", "effect": "deny" }]
  }
]
```

| Field | Meaning |
| --- | --- |
| `id`, `name` | Identifier and display name |
| `mode` | `primary` can act as the main Agent; `subagent` can only be invoked by another Agent; `all` supports both |
| `hidden` | Entries marked `true` are omitted from the Agent switcher |
| `permissions` | Ordered array of `{ action, resource, effect }` rules |
| `system`, `instructions` | Prompt definitions |
| `model`, `steps` | Optional fields; omitted when unset |

`v2.5.1` ships with 7 built-in Agents, all visible in the output by default:

| `id` | `name` | `mode` | `hidden` | Purpose |
| --- | --- | --- | --- | --- |
| `build` | Build | `primary` | No | Default Agent |
| `plan` | Plan | `primary` | No | Read-only; denies all edits outside `~/.opencode/plan/` |
| `general` | General | `subagent` | No | General-purpose subagent |
| `explore` | Explore | `subagent` | No | Read-only codebase search |
| `compaction` | Compaction | `primary` | Yes | Used during context compaction |
| `title` | Title | `primary` | Yes | Generates session titles |
| `summary` | Summary | `primary` | Yes | Writes session summaries |

- Results are sorted by `id` and reflect the Agents active in the **current directory**.
- The command waits for plugins to finish loading before listing Agents, so plugin-registered Agents appear too. This step waits for at most about 5 seconds and proceeds as soon as the plugin list (including built-in plugins) is ready—this is normal.
- Division of labor with `debug config`: `info.agents` in `debug config` shows what your config files *declared*; `debug agents` shows what is actually *registered at runtime*.

### 5. v2 Replacements for Removed Commands

Several v1 debug subcommands are gone, but most of the same information is available through `opencode api`, which calls the server's HTTP endpoints directly via `opencode api <operation>`:

| What You Want to Check | How to Do It in v2.5.1 |
| --- | --- |
| List loaded Skills | `opencode api skill.list --param "location[directory]=$PWD"` |
| Inspect a single Agent's full definition | `opencode api agent.get --param agentID=plan` |
| List registered slash commands | `opencode api command.list` |
| List files, read files, search code | Use `ls`, `cat`, and `rg` directly |
| Code diagnostics | `v2.5.1` does not run language servers; use your project's own linter and typechecker |

::: warning Remember to Pass the Directory
Without a location parameter, `opencode api` queries the **server process's own working directory**, not your terminal's current directory. The two are often different, so include `--param "location[directory]=$PWD"` whenever you want results for your current project—the same applies to the other two `opencode api` commands in the table.
:::

All three endpoints wrap their response one level deeper than `opencode debug agents`: the top-level object is `{ "location": ..., "data": ... }`, with the actual payload under `data`. Pipe through `jq` to pull out just Skill names and paths:

```bash
opencode api skill.list --param "location[directory]=$PWD" | jq -r '.data[] | [.name, .path] | @tsv'
```

**You should see**: One Skill per line. For file-based Skills, `path` is the absolute path to `SKILL.md`; built-in Skills use a `skill://<name>/SKILL.md` URI.

There is no `v2.5.1` replacement for v1's `--tool` flag (manually executing one of an Agent's tools).

### 6. Reading Logs

```bash
# Last 100 lines
tail -n 100 "$(opencode debug paths log)/opencode.log"

# Follow logs live as you reproduce an issue
tail -f "$(opencode debug paths log)/opencode.log"
```

**You should see**: Structured log lines formatted like this (illustrative):

```text
timestamp=2026-12-09T08:00:00.000Z level=Info run=8fc3b1d5 message="cli starting" version=2.5.1 channel=latest role=cli
```

- Every line starts with `timestamp`, `level`, and `run`, followed by `message` and structured fields.
- `run` is a unique ID assigned when that process started, and `role` identifies the source: `role=server` covers server-side activity (sessions, model calls, plugins, permissions), while `role=cli` comes from the CLI client itself.

Three handy filters:

```bash
LOG="$(opencode debug paths log)/opencode.log"

grep 'role=server' "$LOG" | tail -n 50   # Server events only
grep 'run=8fc3b1d5' "$LOG"               # A single process run
grep 'level=Error' "$LOG" | tail -n 50   # Errors only
```

Three rules govern the log file itself:

- Every `opencode` process on the machine appends to the same single file—OpenCode no longer creates dozens of timestamped files.
- Once the file exceeds 50 MiB, an hourly check trims the oldest entries in place down to roughly 25 MiB. Copy out evidence early if you need to keep it.
- Installed builds write to `opencode.log`. Only source builds on the `local` channel write to `opencode-local.log`.

### 7. Adjusting Log Levels

Three mechanisms are easy to mix up—start by separating which process each one controls:

| Mechanism | Process Affected | Accepted Values |
| --- | --- | --- |
| `OPENCODE_LOG_LEVEL=DEBUG` | Any process that sees it at startup (both server and CLI) | `DEBUG`, `INFO`, `WARN`, `ERROR` (case-insensitive; default `INFO`) |
| `--print-logs` | Current CLI process | Flag; equivalent to setting `OPENCODE_PRINT_LOGS=1` |
| `--log-level <level>` | Current CLI process | `all`, `trace`, `debug`, `info`, `warn`, `warning`, `error`, `fatal`, `none` |

**Scenario 1: Quick One-Off Reproduction**

```bash
OPENCODE_LOG_LEVEL=DEBUG opencode --print-logs --standalone
```

This combination does three things:

1. `OPENCODE_LOG_LEVEL=DEBUG` lowers the minimum log level to `DEBUG` when the process starts.
2. `--standalone` skips the shared background service and launches a private server for this command alone. Because it's a child process of the CLI, it inherits the environment variable.
3. `--print-logs` mirrors logs to stderr—and in standalone mode, the private server's stderr is attached to your terminal too.

That's what `--print-logs`'s help note ("server logs require --standalone") means: when connected to the shared background service, server logs go only to the log file. Note also that `--server` and `--standalone` are mutually exclusive.

**Scenario 2: Persistent `DEBUG` Logging on the Background Service**

Because the background service runs as a separate process, it does not pick up variables you `export` later in your shell. Write the variable into the service's own configuration and start it:

```bash
opencode service set env OPENCODE_LOG_LEVEL DEBUG
opencode service start

# Restore the default when done troubleshooting
opencode service unset env OPENCODE_LOG_LEVEL
opencode service start
```

::: warning What Does Not Work in v2.5.1
- Putting `"logLevel": "DEBUG"` in `opencode.json`: v2 ignores this field; only a Debug-level diagnostic is logged, which isn't visible at the default log level.
- `--pure`: removed—the CLI rejects it with `Unrecognized flag: --pure in command opencode`.
- `OPENCODE_LOG`: does not exist—only `OPENCODE_LOG_LEVEL` and `OPENCODE_PRINT_LOGS` are recognized.
- Probing whether a flag still exists with `opencode --pure --version`: `--version` prints the version and exits immediately, so mistakes in any other arguments on the same line go unreported.
:::

### 8. opencode debug heap-dump: Capture a Heap Snapshot

When server memory grows out of control or you suspect a leak, capture a heap snapshot before restarting.

```bash
opencode debug heap-dump
```

**You should see**: Once the snapshot finishes writing, the command prints the resulting file path, for example:

```text
/home/me/.local/share/opencode/log/heap-48213-2026-12-09T080000000Z.heapsnapshot
```

Files are named `heap-<pid>-<timestamp>.heapsnapshot`. To save somewhere else, pass `--directory` (created automatically if it doesn't exist):

```bash
opencode debug heap-dump --directory ./snapshots
```

Four rules to keep in mind:

- It only captures an **already-running** server—it will never start, replace, or restart one for you. If no background service is running, it fails with `No background server is running. Pass --server <url> to capture a server started another way.`
- It accepts `--server <url>`, not `--standalone`—there is nothing worth profiling in a freshly spawned server.
- Relative paths passed to `--directory` are resolved against your terminal's current working directory. When targeting a remote server, the path is on that remote machine.
- The server pauses briefly while writing the snapshot, and memory usage temporarily spikes.

::: danger Snapshots May Contain Secrets
Heap snapshots can contain prompts, file contents, and credentials. Files are written with owner-only permissions—never share them publicly.
:::

On macOS and Linux, you can also signal the process directly:

```bash
PID="$(opencode api get /api/info | jq .pid)"

kill -SIGUSR1 "$PID"   # Heap snapshot (same filename pattern as above)
kill -SIGPROF "$PID"   # 10-second CPU profile written as cpu-<pid>-<timestamp>.cpuprofile
```

Wait until the log shows `heap snapshot written` or `CPU profile written` before opening the file—that log entry includes the full path. Signal-based capture is not available on Windows; use `opencode debug heap-dump` for heap snapshots instead. Both file formats open directly in Chrome DevTools' Memory and Performance panels.

### 9. In-TUI Troubleshooting Commands

You don't have to leave the TUI to run basic diagnostics. Type these slash commands into the prompt box:

| Command | Purpose | What You'll See |
| --- | --- | --- |
| `/debug` | Gather environment details for a bug report | Debug modal: Version, Date, OS, Terminal, Session ID, Model |
| `/status` | Inspect MCP server connections | Status modal with one row per server |
| `/restart` | Restart the background service | Shows `Restarting service…`, then `Service restarted` |
| `/reload` | Reload configuration | `Configuration reloaded` |
| `/settings` | Adjust UI behavior | Settings modal; see [Troubleshooting](/en/appendix/troubleshoot) for details |

In the `/debug` modal, the Version line reads `<version> (<channel>)`, where `<channel>` reflects your build. Press <kbd>c</kbd> (or <kbd>Enter</kbd> in older UI versions) to copy every field to your clipboard—you'll see `Debug info copied to clipboard`. Hit this before opening an issue.

`/restart` only appears in the command list when you're connected to the background service.

### 10. Desktop Troubleshooting Tools

The Desktop app bundles its own server, and its desktop logs are stored separately from server logs. Both diagnostic actions live in the Command Palette (command names shown as they appear in the English UI):

| Command | Result |
| --- | --- |
| **Export logs** | Creates `opencode-debug-<timestamp>.zip` in your Downloads folder and reveals it in your file manager |
| **Capture heap snapshots** | Creates an `opencode-heap-<timestamp>` folder in your Downloads folder, with a **Show in folder** link in the toast |

The **Export logs** archive contains four items:

- `desktop/`: Desktop app logs from the last 24 hours. Logs are grouped into one folder per launch and retained for 7 days.
- `server-1/` (and occasionally `server-2/`): Server-side logs, including `opencode.log`.
- `crashpad/`: Crash dumps.
- `manifest.json`: Version, platform, and paths for each of the folders above.

Each individual file is capped at its last 50 MiB; any truncated files are recorded under `truncated` in `manifest.json`.

**Capture heap snapshots** captures every part of the app separately—Desktop's bundled server, each window, and the main process—plus a `memory.json` summary showing where memory is allocated. `manifest.json` is written last and records any capture that failed.

## Command Quick Reference

| Command | Purpose | Notes |
| --- | --- | --- |
| `opencode debug paths [name]` | Print all global paths or a single key | Does not contact the server; `name` takes any of 10 keys (`log`, `db`, etc.) |
| `opencode debug config` | List configuration sources | Outputs an array with secrets redacted as `***` |
| `opencode debug agents` | List runtime Agents | Waits for plugins to finish loading |
| `opencode debug heap-dump [--directory <dir>]` | Capture a heap snapshot from a running server | Only targets an already-running server |
| `opencode service status` | Print the background service URL | Prints `stopped` if not running |
| `opencode api get /api/info` | Show server version and PID | May start the background service |
| `opencode api skill.list --param "location[directory]=$PWD"` | List Skills loaded for the current directory | Items are under `data`; omitting directory queries the server's cwd |
| `opencode api agent.get --param agentID=<id>` | Inspect one Agent's definition | `id` such as `plan`; when querying Agents for the current directory, pass `location[directory]` as well |
| `OPENCODE_LOG_LEVEL=DEBUG opencode --print-logs --standalone` | Reproduce an issue with a private server and live logs | `--server` and `--standalone` are mutually exclusive |
| `opencode service set env OPENCODE_LOG_LEVEL DEBUG` | Enable `DEBUG` logging on the background service | Follow with `opencode service start` |

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| `Unknown subcommand "skill" for "opencode debug"` | Legacy v1 subcommands were removed in `v2.5.1` | Use the v2.5.1 equivalents from the table above |
| `Unrecognized flag: --pure` | `--pure` was removed | Use `opencode plugin list` and `opencode plugin check` for plugin issues |
| `theme` and `keybinds` are missing from `debug config` | Terminal UI settings live in `cli.json` and aren't part of server config | Open `~/.config/opencode/cli.json` directly |
| `debug config` outputs an array instead of an object | v2 lists configuration sources rather than a merged object | Scan from the end of the array backward for duplicate keys |
| Secrets in config show up as `***` | Output is automatically redacted | Intentional—OpenCode still reads the real values |
| `debug agents` pauses for a second or two | It waits for plugins to finish loading | Normal behavior |
| `debug heap-dump` fails with `No background server is running` | It only captures an already-running server | Run `opencode service start` first, or pass `--server <url>` |
| `--print-logs` doesn't show server logs when using the background service | The server is a separate process | Add `--standalone`, or `tail -f` the log file directly |
| Setting `OPENCODE_LOG_LEVEL=DEBUG` didn't change server log verbosity | The service was already running before you set the variable, and its environment variables no longer change once it has started | Run `opencode service set env OPENCODE_LOG_LEVEL DEBUG`, then `opencode service start` |
| Older log entries disappeared | Logs exceeding 50 MiB are trimmed down to ~25 MiB | Copy the log file out promptly after reproducing an issue |
| `opencode api skill.list` doesn't match your current directory | Without a directory parameter, it queries the server process's cwd | Add `--param "location[directory]=$PWD"` |
| `opencode db path` doesn't work | The `db` command was removed | Use `opencode debug paths db` |

## Checkpoint ✅

- [ ] `opencode debug --help` lists only `agents`, `config`, `heap-dump`, and `paths` under `SUBCOMMANDS`
- [ ] `opencode debug paths log` prints your log directory
- [ ] `opencode debug config` outputs an array with secrets redacted as `***`
- [ ] `opencode debug agents` includes `build` and `plan`
- [ ] `OPENCODE_LOG_LEVEL=DEBUG opencode --print-logs --standalone` streams logs to your terminal

## Lesson Summary

1. In `v2.5.1`, `opencode debug` has only 4 subcommands: `agents`, `config`, `heap-dump`, and `paths`. `skill`, `lsp`, `file`, `rg`, `snapshot`, `scrap`, `db`, and `--pure` are all gone.
2. `debug config` lists configuration sources rather than a merged object. To find out which layer wins for a given setting, scan the array from the end backward.
3. Logs live in a single shared `opencode.log` file across all processes. Control log verbosity with `OPENCODE_LOG_LEVEL`; setting `logLevel` in your config file has no effect.
4. Because the background service runs as an independent process, viewing its logs in the terminal or changing its log level requires either `--standalone` for a private server or `opencode service set env`.

When something goes wrong, run through this checklist in order: `opencode service status`, `opencode debug config`, and `opencode debug paths log` to inspect the logs. For symptom-by-symptom fixes, see [Troubleshooting](/en/appendix/troubleshoot), and for every CLI command see the [CLI Reference](/en/appendix/cli).

## Next Lesson Preview

> Up next: **[5.23 Web Search & Fetch](/en/5-advanced/23-web-search)**.

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`). Legacy v1 command lists are drawn from the v1 documentation retained at the same tag for comparison only.

| Feature | File Path | Lines |
| --- | --- | --- |
| `debug` command tree (4 subcommands only) | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L150-L188) | 150-188 |
| `debug` subcommand-to-handler dispatch map | [`packages/cli/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/index.ts#L69-L74) | 69-74 |
| `debug` help output (subcommands list) | [`debug.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli-rs/crates/cli/tests/fixtures/cli/help/debug.txt#L1-L19) | 1-19 |
| Exact error messages for unknown subcommands and invalid `name` | [`errors.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli-rs/crates/cli/tests/fixtures/cli/errors.json#L4) | 4, 6, 70 |
| `debug agents`: waits for plugins to finish loading, sorted by `id`; waits at most ~5 seconds and proceeds once the plugin list is non-empty | [`debug/agents.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/agents.ts#L10-L25) / [`plugin-startup.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/plugin-startup.ts#L6-L13) | 10-25 / 6-13 |
| `debug config`: fetches config entries and redacts secrets | [`debug/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/config.ts#L10-L18) / [`debug/redact.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/redact.ts#L1-L20) | 10-18 / 1-20 |
| Config endpoint returns documents and discovery directories from lowest to highest precedence | [`packages/protocol/src/groups/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/config.ts#L8-L21) | 8-21 |
| Config entry schema: `document` and `directory` | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L142-L156) | 142-156 |
| Config entry ordering, with managed policies separated at the front | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L400-L423) | 340-365, 400-423 |
| `logLevel` accepted-but-unsupported handling | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L45-L46) / [`migrate-v1.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/migrate-v1.mdx#L469-L474) | 45-46 / 469-474 |
| Agent output schema fields | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L23-L45) | 23-45 |
| Built-in Agents: Build, General, Explore, Compaction, Title, Summary | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/agent.ts#L52-L118) | 52-118 |
| Built-in read-only Plan Agent | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L11-L37) | 11-37 |
| `debug paths` formatting and optional `name` argument | [`debug/paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) / [`commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L165-L186) | 8-23 / 165-186 |
| Definitions and ordering of the 10 global paths | [`packages/util/src/global.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/global.ts#L12-L27) | 12-27, 47-61, 79 |
| XDG root resolution for global paths | [`packages/util/src/global-roots.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/global-roots.ts#L4-L18) | 4-18 |
| Database filename rules | [`packages/cli/src/database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/database-path.ts#L4-L13) | 4-13 |
| `debug heap-dump`: running server only, `--directory` resolution | [`debug/heap-dump.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/heap-dump.ts#L12-L63) | 12-63 |
| Server heap-snapshot and location-debug handlers | [`packages/server/src/handlers/debug.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/handlers/debug.ts#L15-L56) / [`packages/protocol/src/groups/debug.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/debug.ts#L8-L53) | 15-56 / 8-53 |
| Snapshot filename, owner-only permissions, and log entries | [`packages/util/src/heap-snapshot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/heap-snapshot.ts#L15-L42) | 15-42 |
| `SIGUSR1` heap snapshot handler (disabled on Windows) | [`packages/cli/src/heap.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/heap.ts#L5-L26) | 5-26 |
| `SIGPROF` 10-second CPU profile sampler | [`packages/cli/src/cpu-profile.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/cpu-profile.ts#L8-L31) | 8-31, 58 |
| Log filename, 50 MiB limit, and 25 MiB trim target | [`packages/util/src/observability/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability/logging.ts#L6-L62) | 6-14, 59-62 |
| In-place log trimming | [`packages/util/src/observability/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability/logging.ts#L86-L124) | 86-124 |
| Log line format | [`packages/util/src/observability/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability/logging.ts#L16-L57) | 16-57 |
| stderr logging switch and four `OPENCODE_LOG_LEVEL` values | [`packages/util/src/observability/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability/logging.ts#L159-L177) | 159-177 |
| Installed builds write `opencode.log`; only the `local` channel writes `opencode-local.log` | [`packages/util/src/observability.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability.ts#L20-L49) | 20-49 |
| `--print-logs` sets `OPENCODE_PRINT_LOGS=1` | [`packages/cli/src/framework/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/framework/runtime.ts#L84-L104) / [`commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L8-L13) | 84-104 / 8-13 |
| Standalone server inherits env vars and pipes stderr with `--print-logs` | [`packages/cli/src/services/standalone.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/standalone.ts#L17-L32) | 17-32 |
| `--server` and `--standalone` mutual exclusion | [`packages/cli/src/services/server-connection.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/server-connection.ts#L27-L66) | 27-66 |
| Framework global options, including `--log-level` values | [`help/opencode.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli-rs/crates/cli/tests/fixtures/cli/help/opencode.txt#L18-L24) | 18-24 |
| `--version` takes effect first; errors in other arguments on the same line are no longer reported | [`parse.rs`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli-rs/crates/cli/src/parse.rs#L54-L76) | 54-76 |
| `service status`: prints URL when running, or `stopped` | [`service/status.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/service/status.ts#L8-L14) | 8-14 |
| `/api/info` response fields | [`packages/protocol/src/groups/server.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/server.ts#L5-L21) | 5-21 |
| The background server's default port depends on the release channel; `latest` and other such channels use `49374` | [`service-config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/service-config.ts#L56-L70) / [`server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L72-L73) | 56-70 / 72-73 |
| Two `opencode api` invocation styles; extra `--param` flags become query params | [`api.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/api.ts#L18-L49) / [`api.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/api.ts#L96-L106) | 18-49 / 96-106 |
| How the server resolves target directory: query param, header, then server cwd | [`packages/server/src/location.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/location.ts#L57-L65) | 57-65 |
| `skill.list`, `agent.get`, and `command.list` endpoints | [`skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/skill.ts#L10-L21) / [`agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/agent.ts#L24-L38) / [`command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/command.ts#L10) | 10-21 / 24-38 / 10 |
| Skill response fields and built-in `skill://<name>/` URI | [`packages/schema/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/skill.ts#L26-L36) / [`packages/core/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/skill.ts#L90) | 26-36 / 90 |
| `{ location, data }` envelope returned by `opencode api` | [`packages/schema/src/location.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/location.ts#L34-L36) | 34-36 |
| TUI restarts background server on version mismatch | [`default.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/default.ts#L48-L58) | 48-58 |
| TUI `/settings`, `/status`, and `/debug` commands | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1070-L1088) / [`app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1146-L1154) | 1070-1088, 1146-1154 |
| TUI `/restart`, `/reload`, and toast messages | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1109-L1145) | 1109-1145 |
| `/debug` modal fields and clipboard copy | [`packages/tui/src/component/dialog-debug.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-debug.tsx#L13-L90) | 13-90 |
| `/status` modal | [`packages/tui/src/component/dialog-status.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-status.tsx#L6-L50) | 6-50 |
| Terminal UI config file `cli.json` | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L26-L34) / [`migrate-v1.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/migrate-v1.mdx#L563-L576) | 26-34 / 563-576 |
| v2 does not run language servers | [`migrate-v1.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/migrate-v1.mdx#L450-L456) | 450-456 |
| Desktop **Export logs** command | [`packages/app/src/shell/commands/desktop.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/shell/commands/desktop.tsx#L5-L27) | 5-27 |
| Desktop log directory, 7-day retention, and zip export | [`packages/desktop/src/main/native/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/desktop/src/main/native/logging.ts#L239-L297) | 33-39, 239-297 |
| Server log folders inside Desktop export | [`packages/desktop/src/main/native/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/desktop/src/main/native/logging.ts#L350-L354) | 350-354 |
| Desktop **Capture heap snapshots** command, plus the `opencode-heap-<timestamp>` folder in your Downloads directory | [`en.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/debug/i18n/en.ts#L5-L11) / [`contract.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/debug/contract.ts#L8-L25) / [`main.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/debug/main.ts#L73) | 5-11 / 8-25 / 73, 226 |
| Official v2 troubleshooting docs: logs, heap snapshots, signals, service files | [`troubleshooting.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/troubleshooting.mdx#L93-L257) | 93-113, 145-230, 232-257 |
| Once the background service has started, it cannot see variables you `export` in your terminal afterward; write them into its config with `service set env` | [`service-contender.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/service-contender.ts#L24-L29) / [`troubleshooting.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/troubleshooting.mdx#L136-L143) | 24-29 / 136-143 |
| Legacy v1 `debug`, `db`, `github`, `pr`, and global flags (historical comparison) | [`v1/content/cli.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/v1/content/cli.mdx#L585-L676) / [`same file`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/v1/content/cli.mdx#L733-L744) | 585-676 / 733-744 |

**Key Constants**:
- `LOG_MAX_BYTES = 50 MiB`, `LOG_KEEP_BYTES = 25 MiB`, `LOG_TRIM_INTERVAL = "1 hour"`: trim thresholds and check interval for the shared log file
- `MAX_LOG_AGE_DAYS = 7`, `EXPORT_WINDOW = 24 hours`, `MAX_EXPORT_FILE_SIZE = 50 MiB`: retention period and export limits for Desktop logs

</details>
