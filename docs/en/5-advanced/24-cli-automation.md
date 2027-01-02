---
title: "CLI Automation: Run OpenCode in Scripts"
subtitle: "CLI Automation"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.24"
duration: "30 minutes"
practice: "30 minutes"
level: "Advanced"
description: "Learn OpenCode v2 CLI automation: opencode run flags, opencode serve password protection, --server remote access, opencode api, acp, session, stats, CI/CD."
tags:
  - "CLI"
  - "Automation"
  - "CI/CD"
  - "Remote Access"
prerequisite:
  - "5.1a Configuration Basics"
  - "2.2 Managing Sessions"
---

# CLI Automation: Run OpenCode in Scripts

> 💡 **TL;DR**: Use `opencode run` in scripts, `opencode serve` to host an external server, `--server <url>` to connect to another server, and `opencode --help` whenever you need to look up other commands.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/24-cli-automation-notes.mini.webp"
     alt="CLI Automation Study Notes"
     data-zoom-src="/images/5-advanced/24-cli-automation-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Invoke OpenCode from shell scripts without manual intervention
- Launch a password-protected server and connect from a browser or another machine
- Embed OpenCode into CI/CD pipelines for automated code review
- Run one-off tasks inside a clean Git worktree without messing up your current branch

---

## Your Current Challenges

- Opening the TUI and typing commands by hand every time is far too much repetitive work
- You want to run OpenCode on a server, but there's no graphical interface
- You want AI to review code automatically in CI/CD, but don't know how to wire it up
- Your team wants to connect to the same shared OpenCode instance

---

## When to Use This

- **Script Automation**: Batch-processing multiple projects and scheduled jobs
- **CI/CD Integration**: Code review, auto-fix, and documentation generation
- **Remote Development**: Running on a server while connecting from a local terminal or browser
- **Team Collaboration**: Sharing a single OpenCode instance for collaborative editing

---

## 🎒 Before You Start

- [ ] Completed [5.1a Configuration Basics](/en/5-advanced/01a-config-basics)
- [ ] Able to launch the TUI by running `opencode` in your terminal
- [ ] Comfortable with basic shell commands (`cd`, `echo`, pipes)

---

## Core Concepts

Every command and flag in this lesson is aligned with OpenCode `v2.5.1`. For the exhaustive flag table, see the [CLI Command Reference](/en/appendix/cli); here we focus on what matters most for automation.

```
┌──────────────────────────────────────────────────────────────────────┐
│                     OpenCode v2.5.1 Usage Modes                      │
├──────────────────────────────────────────────────────────────────────┤
│ Interactive (requires a terminal)                                    │
│   opencode             TUI, suited to everyday development           │
│   opencode mini        Minimal UI for continuous chat & shell work   │
│                                                                      │
│ Non-interactive (scripts, CI/CD)                                     │
│   opencode run         Execute a single task and exit                │
│                                                                      │
│ Server                                                               │
│   opencode serve       Start foreground API + Web UI server          │
│   opencode service     Manage background service (default: TUI etc.) │
│   --server <url>       Point TUI, run, session, etc. at a server     │
│   opencode pair        Print a one-time pairing link (browser / App) │
│   opencode api         Send a single request to a running server     │
│   opencode acp         ACP protocol server (for editor use)          │
└──────────────────────────────────────────────────────────────────────┘
```

**Key Differences**:

| Mode | Command | Characteristics |
| --- | --- | --- |
| TUI | `opencode` | Interactive; suited to hands-on use |
| Mini | `opencode mini` | Minimal interactive UI for continuous chat and shell workflows |
| Run | `opencode run` | Non-interactive; exits once the task finishes |
| Serve | `opencode serve` | Foreground server exposing both API and Web UI on the same port |

### Minimal Interactive Mode: opencode mini

`opencode mini` is the entry point for the minimal interactive interface. Do not write `opencode run --mini`: `opencode run` is strictly a non-interactive command that runs a single task and exits, and `--mini` is not a TUI launch flag either.

```bash
# Launch the minimal interactive UI
opencode mini

# Continue the most recent session; replays history by default and re-replays on terminal resize
opencode mini -c

# Continue a session without replaying history
opencode mini -c --no-replay
```

`opencode mini` requires a real terminal, so it can't be put into scripts. The remaining options: `-s <id>` specifies the session, `--fork` forks first before continuing when used with `-c` or `-s`, `--replay-limit <N>` limits the number of replayed items (default 200), `-m` specifies the model, and `--agent` specifies the Agent.

Typing `!` at the beginning of the Mini prompt enters **Shell mode**—type a command and press Enter to execute it. Press <kbd>Esc</kbd> to exit, or press <kbd>Backspace</kbd> when the cursor is at the start of the input.

### v1 Command Migration Reference

The commands below, as written in the older tutorials, no longer apply in `v2.5.1`:

| v1 Syntax | v2.5.1 Equivalent |
| --- | --- |
| `opencode --mini` | `opencode mini` |
| `opencode web` | `opencode serve` (serves the Web UI on the same port) |
| `opencode attach <url>` | `opencode --server <url>`, with password in `OPENCODE_PASSWORD` |
| `opencode run --attach <url>` | `opencode run --server <url>` |
| `OPENCODE_SERVER_USERNAME` | Removed; the username is fixed to `opencode` |
| `OPENCODE_SERVER_PASSWORD` | Still works; recommended to switch to `OPENCODE_PASSWORD` |
| `opencode export`, `opencode import` | `opencode session export`, `opencode session import` |
| `opencode agent list` | `opencode debug agents` |
| `opencode serve --mdns`, `server` block in `opencode.json` | Removed; pass flags like `opencode serve --port` or configure via `opencode service set` |
| `opencode models <provider> --verbose --refresh` | `opencode models` takes no arguments; filter with `grep` |
| `opencode run --share`, `--port`, `--variant`, `--command` | Removed. Put the variant in the model argument: `-m provider/model#high` |
| `opencode pr` | Removed with no built-in replacement |

---

## Part 1: Non-Interactive Mode — opencode run

### 1.1 Basic Usage

`opencode run` is the most commonly used CLI command. It doesn't open the interactive interface; it runs the task and exits.

```bash
# Simplest usage
opencode run "List all TypeScript files in this project"

# You'll see:
# > build · <model-id>
#
# There are 12 TypeScript files in this project:
# - src/index.ts
# - src/utils.ts
# ...
```

The first line `> <Agent> · <Model ID>` is the step header. When piping or redirecting output, the AI's response text goes to stdout, while step headers, tool lines, and errors go to stderr—so appending `2>/dev/null` gives you clean response text only.

### 1.2 Complete List of Options

| Option | Description |
| --- | --- |
| `message...` | Message to send; reads from stdin when omitted |
| `-c, --continue` | Continue the most recent session in the current directory |
| `-s, --session <id>` | Target a specific session ID (creates it if it does not exist) |
| `--fork` | Fork before continuing; must be paired with `-c` or `-s` |
| `-w, --worktree[=name]` | Start a new session in a freshly created Git worktree; attach the name with `=` |
| `-m, --model <provider/model#variant>` | Specify a model, with optional reasoning variant after `#` |
| `--agent <name>` | Specify an Agent |
| `--format default\|json` | Output format (defaults to `default`; `json` emits newline-delimited JSON events) |
| `-f, --file <path>` | Attach files (repeatable, up to 100 files, max 10 MiB each) |
| `--title <text>` | Title for the new session; passing an empty string uses the first 50 characters of the message |
| `--archived` | Create the new session as archived so it stays out of the TUI session list |
| `--thinking` | Display reasoning/thinking blocks |
| `--auto` | Automatically approve permission requests that aren't explicitly denied |
| `--server <url>`, `--standalone` | Connect to a specific server, or spin up a private server for this invocation only |

### 1.3 A Few Rules That Are Easy to Trip Over

- The `--worktree` name must be attached to the flag with `=`: `--worktree=fix-login`. If you write `--worktree fix-login "task"`, `fix-login` is treated as the task. It can only start a new session, so using it together with `-c` or `-s` errors out immediately.
- `--fork` requires either `-c` or `-s`. When using `-s <id> --fork`, that session must already exist—otherwise it fails with `Session not found`.
- When you pass a message argument, stdin is appended afterwards as additional context; when you omit the message, stdin becomes the prompt itself.
- Nobody is around to answer prompts in non-interactive mode: permission requests are automatically denied unless you pass `--auto`; question prompts are canceled and the model proceeds with assumptions; any other interactive input request fails the run.
- Errors exit with code 1. `Ctrl+C` or `SIGTERM` cancels the current session and its background tasks, then waits for them to stop before exiting.
- If the background service is running, it is reused; if not, a private server is started temporarily, and no new background service is left behind when the run finishes.

### 1.4 Practical Examples

#### Example 1: Code Review Script

```bash
#!/bin/bash
# code-review.sh - Automatically review changes on the current branch

# Get the list of changed files
CHANGED_FILES=$(git diff --name-only main)

# Exit early if there are no changes
if [ -z "$CHANGED_FILES" ]; then
  echo "No changes found"
  exit 0
fi

# Review each file; --archived keeps these runs out of the TUI session list
for file in $CHANGED_FILES; do
  echo "Reviewing: $file"
  opencode run --archived -f "$file" \
    "Review the code quality of this file, focusing on: 1) Potential bugs 2) Performance issues 3) Code style"
done
```

#### Example 2: Reading from stdin

```bash
# Piped input
cat error.log | opencode run "Analyze this error log and identify the root cause"

# Combine with git diff
git diff main | opencode run "Check these changes for potential issues"
```

#### Example 3: JSON Output Format (for Script Parsing)

```bash
opencode run --format json "List all TODO comments" > events.jsonl

# One JSON object per line. A text event looks like this (values illustrative):
# {"type":"text","timestamp":1797000000000,"sessionID":"ses_…","part":{"id":"prt_…","sessionID":"ses_…","messageID":"msg_…","type":"text","text":"Found 5 TODOs…","time":{"start":1797000000000,"end":1797000000123}}}

# Extract only the AI's text output
opencode run --format json "List all TODO comments" | jq -r 'select(.type == "text") | .part.text'
```

Common event types:

| `type` | Meaning |
| --- | --- |
| `step_start`, `step_finish` | Start and end of one reasoning step; the end carries token usage and cost |
| `text`, `reasoning` | AI response text and thinking blocks (`reasoning` requires `--thinking`) |
| `tool_use` | Tool invocation with input, output, and status |
| `background_wait` | Waiting on background tasks |
| `retry` | Retrying after a failed request |
| `error` | An error occurred; the run ends with exit code 1 |

#### Example 4: Running a One-Off Task in a Git Worktree

```bash
opencode run --worktree=fix-login "Fix the login validation bug"

# You'll see (on stderr):
# worktree <path-to-new-worktree>
```

The task runs in the new worktree, so your current branch is unaffected. For creating, viewing, and cleaning up worktrees, see [Git Worktree](/en/5-advanced/25-git-worktree).

---

## Part 2: Server Mode

### 2.1 Two Ways to Run a Server

v2.5.1 offers two ways to run a server—pick whichever suits your needs:

- **Foreground server**: `opencode serve`. You start it yourself and read its logs yourself—ideal for running long-term on a server.
- **Background service**: The service that the TUI, `opencode auth`, and similar commands connect to by default. It is launched automatically the first time it is needed and is managed with `opencode service`. (`opencode run` only reuses a background service that is already running; when none is running, it uses a private server—see Section 1.3.)

::: info 🤔 When Do You Need to Start a Server Yourself?
- **Shared Sessions**: Team members connecting to the same OpenCode instance
- **Remote Development**: Running on a remote server while connecting from a local terminal
- **Browser Use**: Start it on the same machine and work through the Web UI in your browser
:::

<AdInArticle />

### 2.2 Starting a Foreground Server

```bash
opencode serve

# You'll see:
# server listening on http://127.0.0.1:4096
# server password <random-password>
```

Open `http://127.0.0.1:4096` in your browser to access the Web UI: the username is always `opencode`, and the password is printed on the second line.

- By default it listens only on `127.0.0.1`. If you don't specify a port, it starts at 4096 and moves up if that one is taken.
- The second line appears only when `OPENCODE_PASSWORD` is not set; the password is randomly generated on each launch.

::: warning ⚠️ Security Notice
In v2.5.1, the v1 rule that "no password set means no authentication" no longer holds: the server always requires a password. When exposing it to the outside world, set a fixed password and spell out the listen address:

```bash
export OPENCODE_PASSWORD=your-secure-password
opencode serve --hostname 0.0.0.0 --port 4096
```

- The password is read only from an environment variable: `OPENCODE_PASSWORD`. The old name `OPENCODE_SERVER_PASSWORD` still works, at a lower priority.
- The username is fixed to `opencode`; `OPENCODE_SERVER_USERNAME` no longer exists.
- Basic authentication doesn't encrypt traffic itself. For access across the public internet, use HTTPS or SSH port forwarding.
:::

### 2.3 Server Options

| Option | Description |
| --- | --- |
| `--hostname <host>` | Bind address (defaults to `127.0.0.1`) |
| `--port <port>` | Listen port, 0 to 65535; starts at 4096 and increments if omitted |
| `--cors <origin>` | Additional allowed CORS origins (repeatable) |
| `--service` | Run in background-service mode |
| `--stdio` | Stdio mode: emits one `{"url": ...}` line to stdout when ready and exits when stdin closes |

`--service` and `--stdio` are mutually exclusive.

```bash
# Listen on all network interfaces (accessible over LAN)
opencode serve --hostname 0.0.0.0

# Bind to a specific port
opencode serve --port 8080
```

### 2.4 Managing the Background Service

```bash
opencode service status                 # Print the background service URL, or "stopped"
opencode service start                  # Start the service and print its URL
opencode service restart
opencode service stop

opencode service get password           # Read the background service password
opencode service set hostname 0.0.0.0   # Allow LAN devices to connect
opencode service set env HTTPS_PROXY http://proxy:8080   # Set an env var for the service
```

Configurable keys are `disabled`, `remote`, `hostname`, `port`, `password`, `cors`, and `env`. Changing `hostname`, `port`, `password`, `cors`, or `env` stops the background service first; it starts with the new configuration the next time it is used. The background service doesn't necessarily inherit the environment variables from your shell, so for settings like proxies use `service set env`.

### 2.5 Connecting to a Server: --server

```bash
# Connect a local TUI to a server on another machine on your LAN
OPENCODE_PASSWORD=xxx opencode --server http://192.168.1.100:4096

# Non-interactive commands work the exact same way
OPENCODE_PASSWORD=xxx opencode run --server http://192.168.1.100:4096 "Analyze this project's architecture"
OPENCODE_PASSWORD=xxx opencode session list --server http://192.168.1.100:4096
```

- `--server` can omit the protocol: loopback addresses are treated as `http://`, and other hosts as `https://`. Since `opencode serve` itself speaks HTTP, you have to write `http://` explicitly when connecting to it.
- `--server` and `--standalone` can't be used together. `--standalone` means the command doesn't connect to the background service and instead uses a private server for this invocation only.
- Only commands that need to connect to a server accept `--server`: the TUI, `run`, `mini`, `api`, `session`, `auth`, `models`, `stats`, and so on. `serve`, `service`, `pair`, `acp`, and `upgrade` don't support it.
- Connections are authenticated by password, so `OPENCODE_PASSWORD` must match on both sides.

Connection errors state the cause right in the message:

| Error | Cause |
| --- | --- |
| `Server at <url> requires a password; set OPENCODE_PASSWORD` | The client didn't send a password |
| `Server at <url> rejected the password` | Wrong password |
| `Could not reach server at <url>: <reason>` | The service isn't running, or the network is unreachable |
| `Server at <url> did not provide a compatible V2 health response` | Wrong address—what you connected to isn't a v2 server |

### 2.6 Connecting a Browser or App: opencode pair

```bash
opencode pair

# You'll see:
#   Open a link to connect. Links work once and expire in 5 minutes.
#
#   http://<server-address>/auth/connect/<pairing-code>
```

The browser or app that opens the link receives a pairing credential; as long as the server password doesn't change, there's no need to log in again.

- Links are single-use and expire after 5 minutes.
- `--remote` pairs over a remote tunnel, which exposes your server to the public internet; in non-interactive terminals, you must also pass `--yes`.
- `--url <url>` specifies the external address used in the pairing link; it cannot be combined with `--remote`.

---

## Part 3: CI/CD Integration

### 3.1 GitHub Actions Example

```yaml
# .github/workflows/ai-review.yml
name: AI Code Review

on:
  pull_request:
    types: [opened, synchronize]

jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0    # Full git history is required to diff against main

      - name: Install OpenCode
        run: curl -fsSL https://opencode.ai/v2/install | bash -s -- --no-modify-path

      - name: AI Review
        env:
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
        run: |
          # Cap at the first 10 changed files
          FILES=$(git diff --name-only origin/main...HEAD | head -10)

          for file in $FILES; do
            echo "Reviewing: $file"
            opencode run --archived --title "AI Review: $file" -f "$file" \
              "Act as a code reviewer and review the changes in this file. Focus on:
                1. Potential bugs or security issues
                2. Code readability and maintainability
                3. Whether it follows best practices

                Output format:
                - Pass
                - Suggested improvements
                - Must fix"
          done
```

The install script's `--no-modify-path` flag means it won't modify your shell configuration files. It installs into `$HOME/.opencode/bin`; in GitHub Actions, the script writes that directory to `$GITHUB_PATH` automatically, so later steps can use `opencode` directly.

### 3.2 GitLab CI Example

```yaml
# .gitlab-ci.yml
ai-review:
  stage: test
  image: node:20
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
  variables:
    GIT_DEPTH: 0    # Full git history is required to diff against the target branch
  script:
    - npm i -g @opencode/cli@latest
    - |
      git diff --name-only $CI_MERGE_REQUEST_DIFF_BASE_SHA...HEAD | while read file; do
        opencode run --archived -f "$file" "Review code: $file"
      done
```

### 3.3 Automation Script Template

```bash
#!/bin/bash
# auto-fix.sh - Fix code style issues under src/ in an isolated worktree

set -e

# --auto approves operations that require permission, so run it inside a worktree and leave your current branch alone
opencode run --auto --worktree=style-fix \
  "Fix code style issues under the src directory without changing the functional logic. Focus on:
    1. Variable naming conventions
    2. Indentation and formatting
    3. Removing unused imports"

# You'll see the new worktree path (on stderr): worktree <path>
# Go in, review the changes, and commit only if everything looks right
```

::: danger ⚠️ Risks of `--auto`
`--auto` automatically approves every permission request that isn't explicitly denied. Don't add it casually in your machine's main working directory: if you do use it, put it in a throwaway environment such as a worktree, a container, or CI.
:::

---

## Part 4: Quick Reference for Other Commands

### 4.1 opencode api: Send Requests to the Server

```bash
# Fetch the OpenAPI spec to discover available operation IDs
opencode api get /openapi.json

# Inspect which feature flags are enabled on the server
opencode api get /api/experimental/flag

# "HTTP method + path" syntax; -d sends a request body (JSON by default)
opencode api patch /api/session/ses_7Kd2Qx… -d '{"title":"New title"}'
```

It supports `--server <url>`, so it can also call remote servers. Failed requests exit with code 1.

### 4.2 opencode acp: The Protocol Server for Editors

```bash
opencode acp
```

Speaks newline-delimited JSON (nd-JSON) over stdin/stdout so ACP-compatible editors can integrate with OpenCode—see [ACP Protocol](/en/5-advanced/08b-acp) for editor setup. Running `opencode acp --login` executes the login flow instead of starting the protocol server.

### 4.3 Session Management: opencode session

```bash
opencode session list                 # List top-level sessions for the current project, newest first
opencode session list -n 10           # Limit to the 10 most recent sessions
opencode session list --format json   # JSON output for scripts

opencode session export ses_7Kd2Qx… > backup.json     # Export session
opencode session export ses_7Kd2Qx… --sanitize        # Export with sensitive data redacted
opencode session import backup.json                   # Import session
opencode session delete ses_7Kd2Qx…                   # Delete session and its child sessions
```

For detailed usage, see [2.2 Managing Sessions](/en/2-daily/02-sessions).

### 4.4 Listing Models, Agents, and Usage Stats

```bash
# List available models, one providerID/modelID per line
opencode models

# Filter to a single provider
opencode models | grep ^anthropic/

# List currently available Agents (JSON)
opencode debug agents

# View usage statistics
opencode stats
opencode stats --days 7                       # Last 7 days
opencode stats --project . --models           # Per-model breakdown for the current project
opencode stats --json > stats.json            # JSON output for scripts
```

For `stats`, `--days`, `--year`, and `--all` are mutually exclusive; omitting all three shows year-to-date usage.

### 4.5 Authentication, MCP, and Plugins

```bash
opencode auth login          # Connect an integration (provider account)
opencode auth list           # List authenticated integrations
opencode auth switch         # Switch the active account

opencode mcp list            # List MCP servers and their status
opencode mcp add docs -- npx -y <mcp-package>   # Add a local MCP server

opencode plugin list         # List configured plugins
```

Besides `auth login`, credentials such as API keys can also be supplied directly through environment variables, which is how it's usually done in CI.

### 4.6 Debugging, Paths, and Upgrades

```bash
opencode debug config        # List every config source and its contents (secrets redacted)
opencode debug paths         # Print data, config, cache, and log directories
opencode debug paths db      # Print only the database file path

opencode reload              # Ask the server to reload configuration
opencode upgrade             # Upgrade to the latest version
opencode upgrade v2.5.1      # Upgrade or roll back to a specific version
opencode uninstall --dry-run # Preview what will be removed; uninstall preserves session data and config by default
```

To look up where the database is, use `opencode debug paths db`; v2.5.1 has no `db` subcommand.

---

## Part 5: Tying In with Other New v2.5.1 Features

CLI automation is a good fit for tasks where you "explain it once, and it runs and exits". Three other v2.5.1 capabilities each address a different need:

| What You Need | Use This | Learn More |
| --- | --- | --- |
| Hand a goal to the AI and let it push forward autonomously until a Reviewer accepts it | `/goal <objective>` | [/goal Goal Mode](/en/3-workflow/04-goal-mode) |
| Work automatically at a set time, on a Cron schedule, or on an MCP event | `/automation ...` | [Automations](/en/3-workflow/05-automations) |
| Run a task in a separate Git worktree without touching your current branch | `opencode run --worktree=<name> "<task>"` | [Git Worktree](/en/5-advanced/25-git-worktree) |

`/goal` and `/automation` are slash commands used in the session input box, not arguments to `opencode run`. To run tasks on a schedule, look at `/automation` first—you don't necessarily have to write your own crontab to call `opencode run`.

---

## Practice Exercise: Separating Script Verification from AI Summarization

When wiring AI into an automation pipeline, draw one clear boundary: **deterministic scripts verify the rules and own the exit code, while the AI only summarizes failures for humans—never letting an AI explanation turn a failing check into a pass**.

Try this read-only exercise against any public static site you maintain (for example, `https://example.com/feed.xml` and `https://example.com/sitemap.xml`):

1. **Deterministic script check**: Use any XML parser (Python, PowerShell, or Node) to fetch the public RSS feed and sitemap, verifying that every RSS entry has a non-empty, unique `guid` and `link`, and that every RSS link appears in the sitemap (the sitemap may contain more URLs than the RSS feed). Print structured counts and any failing URLs, and return a **non-zero exit code** on failure.
2. **Read-only AI summary**: Pipe the report and exit code into `opencode run` (**without `--auto`**, so write/shell permission prompts are denied by default, and with `--archived` so sessions don't clutter your list), then exit with the script's original exit code:

```bash
#!/bin/bash
set -u

report=$(python3 scripts/check-rss-sitemap.py https://example.com/feed.xml https://example.com/sitemap.xml)
status=$?

if [ "$status" -ne 0 ]; then
  printf 'exit_code=%d\n%s\n' "$status" "$report" \
    | opencode run --archived "Summarize the failures and suggested triage order from the check output below. Do not modify any files."
fi

exit "$status"
```

This combines human-friendly AI triage with a CI gate that stays 100% governed by deterministic exit codes.

---

## Checkpoint ✅

- [ ] Run a one-off task with `opencode run` and extract results with `--format json`
- [ ] Start a server with `opencode serve` and pin a fixed password via `OPENCODE_PASSWORD`
- [ ] Connect to a server on another machine using `opencode --server <url>`
- [ ] Check on the background service with `opencode service status` and `opencode service get password`
- [ ] Manage sessions with `opencode session list`, `session export`, and `session import`
- [ ] Run an isolated task inside a worktree using `opencode run --worktree=<name>`

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Errors after writing `opencode web`, `opencode --mini`, or `opencode attach` | These are v1 syntax, removed in v2.5.1 | Rewrite them according to the v1 command migration table above |
| Setting `OPENCODE_SERVER_USERNAME` has no effect | v2.5.1 doesn't read this variable | The username is fixed to `opencode`; set only `OPENCODE_PASSWORD` |
| Don't know the password after startup | `OPENCODE_PASSWORD` isn't set, so the password is randomly generated | Look at the `server password` line in the output, or set `OPENCODE_PASSWORD` |
| Connection fails with `requires a password` or `rejected the password` | No password was sent, or the password is wrong | Use the same `OPENCODE_PASSWORD` on both sides |
| Connection fails with `Could not reach server` | The service isn't running, or the network/firewall is blocking it | First confirm `opencode serve` is running, or check the background service with `opencode service status` |
| `--worktree fix` treats `fix` as the task | The value of `--worktree` must be attached with `=` | Write `--worktree=fix` |
| `--fork` errors out | Used without `-c` or `-s`, or the session given to `-s` doesn't exist | Add `-c`, or switch to an existing session ID |
| `opencode run` keeps waiting | The AI is running a long-running task, or waiting on a background task | Add a timeout in the script: `timeout 600 opencode run ...` |
| The AI stops working partway through | Permission requests are automatically denied in non-interactive mode | Once you've confirmed it's safe, add `--auto`, or allow the corresponding permissions in config |
| A script runs `run --session <id>` and every permission request in that same session in Desktop gets rejected (`This non-interactive run cannot ask the user for permission`) | Non-interactive `run` takes over permission requests per **session**: while it's alive it answers requests from every client in that session — rejecting by default, approving with `--auto` (upstream [#77563](https://github.com/anomalyco/opencode/issues/77563)) | Never attach `run --session` to a session that's open in Desktop or the TUI: give the script its own session (add `--archived` to keep the list clean), or pre-authorize the permissions in config — see [Troubleshooting Section 11](../appendix/troubleshoot#run-session-shared-auto-reject) |
| JSON output fails to parse | Output is newline-delimited JSON events, not a single JSON object | Parse it line by line, or stream it through `jq` |
| Sessions from CI runs crowd the list | Every run creates a new session | Add `--archived` to `opencode run` |

---

## Lesson Summary

You learned how to:

1. **Non-Interactive Mode**: Call OpenCode in scripts with `opencode run`; `--format json` makes the output easy to parse
2. **Server Mode**: `opencode serve` serves both the API and the Web UI on the same port, and v2.5.1 servers always have a password
3. **Connecting and Pairing**: Connect to a server with `--server <url>`, and pair a browser or app with `opencode pair`
4. **Background Service**: Check the status and change settings with `opencode service`
5. **CI/CD Integration**: Embed OpenCode in automated workflows and control side effects with `--archived`, `--worktree`, and `--auto`
6. **Other Commands**: `api`, `acp`, `session`, `models`, `stats`, `debug`, `upgrade`, and more

---

## Next Lesson Preview

> Up next: **[5.25 Git Worktree: Parallel Branch Development](/en/5-advanced/25-git-worktree)**.
>
> You'll learn:
> - Check out multiple branches from one repo at once and say goodbye to constant stashing
> - Start sessions inside a worktree with the TUI's `/worktrees` and Desktop's New Session screen
> - Run AI tasks in parallel across worktrees with `opencode run --worktree`

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Feature | File Path | Lines |
| --- | --- | --- |
| Complete command tree: subcommands, flags, and aliases | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L73-L654) | 73-654 |
| Global options `--print-logs`, `--standalone`, `--server` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L8-L47) | 8-47 |
| `--auto` and hidden compatibility aliases | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L49-L59) | 49-59 |
| Default command (TUI) flags `-c`, `-s`, `-p` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L73-L93) | 73-93 |
| Definitions of `upgrade`, `uninstall`, `acp`, `api`, `debug`, `auth`, `mcp`, `plugin` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L95-L348) | 95-348 |
| Definitions of `models`, `stats`, `mini`, `run` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L349-L471) | 349-471 |
| Definitions of `session`, `service`, `reload`, `machine`, `pair`, `serve` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L472-L650) | 472-650 |
| Command-to-handler dispatch map (no `web`, `attach`, or `pr`) | [`packages/cli/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/index.ts#L54-L116) | 54-116 |
| `--worktree[=name]` value requires `=` attachment | [`packages/cli/src/framework/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/framework/flag.ts#L3-L12) | 3-12 |
| `run`: `--fork` / `--worktree` mutual exclusion and stdin rules | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L59-L78) | 59-78 |
| `run`: worktree, title, archived, model, and Agent handling | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L80-L146) | 80-146 |
| `run`: file attachment size limit and text inlining | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L163-L195) | 163-195 |
| `run`: JSON error output and exit code | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L224-L238) | 224-238 |
| Non-interactive permission and question handling | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L54-L58) | 54-58, 97-141 |
| Background task waiting and cancellation | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L184-L209) | 184-209, 260-288 |
| Exit code derived from final session outcome | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L313-L330) | 313-330 |
| `--format json` newline-delimited events and text payload schema | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L360-L467) | 360-467 |
| Step header `> Agent · Model` | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L499-L504) | 499-504 |
| Step headers, tool lines, and errors written to stderr | [`packages/cli/src/run/ui.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/ui.ts#L10-L25) | 10-25 |
| `-s <id> --fork` validation and forking | [`packages/cli/src/session-target.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/session-target.ts#L98-L133) | 98-133 |
| Worktree creation for `--worktree` | [`packages/cli/src/session-target.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/session-target.ts#L135-L159) | 135-159 |
| `run` reuses background service without spawning a persistent one | [`packages/cli/src/commands/handlers/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/run.ts#L6-L44) | 6-44 |
| `serve` modes and mutual exclusion | [`packages/cli/src/commands/handlers/serve.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/serve.ts#L6-L17) | 6-17 |
| `serve` default host, port, and password | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L69-L97) | 69-97 |
| `serve` startup log output | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L226-L228) | 226-228 |
| Port auto-increment starting at 4096 | [`packages/server/src/process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/process.ts#L182-L189) | 182-189 |
| Server always requires password with fixed username | [`packages/server/src/process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/process.ts#L222-L250) | 222-250 |
| Username validation | [`packages/server/src/auth.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/auth.ts#L20-L49) | 20-23, 39-49 |
| `serve` co-hosts the Web UI | [`packages/cli/src/services/web-ui.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/web-ui.ts#L7-L33) | 7-33 |
| `OPENCODE_PASSWORD` and legacy fallback | [`packages/cli/src/env.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/env.ts#L7-L13) | 7-13 |
| `--server` and `--standalone` parsing and mutual exclusion | [`packages/cli/src/services/server-connection.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/server-connection.ts#L27-L66) | 27-66 |
| Four connection error messages | [`packages/cli/src/services/server-connection.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/server-connection.ts#L101-L116) | 101-116 |
| Scheme inference when `--server` omits protocol | [`packages/cli/src/services/service-urls.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/service-urls.ts#L11-L22) | 11-22 |
| Standalone private server launch | [`packages/cli/src/services/standalone.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/standalone.ts#L17-L32) | 17-32 |
| Background service config keys and default port | [`packages/cli/src/services/service-config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/service-config.ts#L16-L29) | 16-29, 41, 56-70 |
| `service set` stops service before writing config | [`packages/cli/src/services/service-config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/service-config.ts#L288-L350) | 288-350 |
| `service get password` | [`packages/cli/src/services/service-config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/service-config.ts#L222-L231) | 222-231, 275-277 |
| `service status` prints URL or `stopped` | [`packages/cli/src/commands/handlers/service/status.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/service/status.ts#L8-L14) | 8-14 |
| `service start` prints URL | [`packages/cli/src/commands/handlers/service/start.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/service/start.ts#L8-L14) | 8-14 |
| `--server` and `--standalone` attached only to server-connected commands | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L30-L30) | 30, 133-135, 384-422, 634-650 |
| `pair` output and remote confirmation | [`packages/cli/src/commands/handlers/pair.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/pair.ts#L13-L74) | 13-74, 94-120 |
| Pairing code 5-minute TTL and single-use enforcement | [`packages/server/src/pairing.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/pairing.ts#L7-L31) | 7-31 |
| Two request syntaxes for `api` | [`packages/cli/src/commands/handlers/api.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/api.ts#L18-L49) | 18-49, 70-94 |
| `acp` nd-JSON transport and `--login` | [`packages/cli/src/commands/handlers/acp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/acp.ts#L13-L59) | 13-59 |
| `mini` entry point and replay defaults | [`packages/cli/src/commands/handlers/mini.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mini.ts#L9-L45) | 9-45 |
| `mini` TTY requirement and `--fork` / `--replay-limit` checks | [`packages/cli/src/mini.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/mini.ts#L185-L202) | 185-202 |
| Entering and exiting Mini Shell mode | [`packages/tui/src/mini/footer.prompt.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/mini/footer.prompt.tsx#L1244-L1281) | 1244-1281, 1410-1421 |
| `models` output format | [`packages/cli/src/commands/handlers/models.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/models.ts#L10-L25) | 10-25 |
| `stats` flag mutual exclusion and time windows | [`packages/cli/src/commands/handlers/stats.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/stats.ts#L12-L56) | 12-56, 141-160 |
| `debug agents` and `debug paths` | [`packages/cli/src/commands/handlers/debug/agents.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/agents.ts#L10-L25) | 10-25 |
| `debug paths` output | [`packages/cli/src/commands/handlers/debug/paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) | 8-23 |
| `reload` | [`packages/cli/src/commands/handlers/reload.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/reload.ts#L9-L20) | 9-20 |
| `upgrade` | [`packages/cli/src/commands/handlers/upgrade.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/upgrade.ts#L10-L50) | 10-50 |
| Supported installation methods list | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L14-L16) | 14-16 |
| `uninstall` preserves session data and config | [`packages/cli/src/commands/handlers/uninstall.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/uninstall.ts#L14-L118) | 14-118 |
| Install script options, install directory, and the automatic `$GITHUB_PATH` write in GitHub Actions | [`install`](https://github.com/anomalyco/opencode/blob/v2.5.1/install#L12-L29) | 12-29, 70, 521-524 |
| Installation commands and install directory notes | [`README.md`](https://github.com/anomalyco/opencode/blob/v2.5.1/README.md#L46-L60) | 46-60, 81-83 |
| Built-in Agents: `build` and `plan` | [`README.md`](https://github.com/anomalyco/opencode/blob/v2.5.1/README.md#L85-L96) | 85-96 |
| `/goal` command | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal.ts#L351-L355) | 351-355 |

</details>
