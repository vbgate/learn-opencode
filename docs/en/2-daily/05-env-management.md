---
title: "AI Environment: Models, Stats & Auth | OpenCode Tutorial"
subtitle: "Take Control of Models, Costs, and Credentials"
course: "OpenCode Practical Course"
stage: "Stage 2"
lesson: "2.5"
duration: "10 minutes"
practice: "5 minutes"
level: "Beginner"
description: "Learn OpenCode v2.5.1 CLI management: list models with opencode models, inspect costs with opencode stats, manage credentials via opencode auth, and reload."
tags:
  - "CLI"
  - "Statistics"
  - "Model Management"
  - "Billing"
prerequisite:
  - "1.4 Connect Models"
---

# Managing Your AI Environment

> This lesson is aligned with OpenCode `v2.5.1`. Flags for these commands changed substantially from v1, so legacy behaviors are called out separately.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/2-daily/env-management-notes.mini.webp" alt="Managing Your AI Environment Study Notes" data-zoom-src="/images/2-daily/env-management-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- 👀 List available models quickly without launching the TUI
- 💰 See how many tokens you've consumed, how much you've spent, and which model costs the most
- 🔑 Inspect connected accounts, switch between them, and log out when needed
- 🔄 Refresh the model catalog when newly configured models don't appear right away

---

## 1. View Available Models

Once you have configured multiple providers (such as Zhipu and Claude) or added a new API key, the first question is usually: "Which models can I actually use right now?"

### Terminal Command: `opencode models`

Run directly in your terminal:

```bash
opencode models
```

You'll see a list like this:

```text
anthropic/claude-haiku-4-5
anthropic/claude-sonnet-5-5
zhipuai-coding-plan/glm-5.3
zhipuai-coding-plan/glm-5.4
...
```

Each line is a **model ID** (`provider/model-name`), sorted alphabetically. The exact entries depend on which providers you have connected.

::: warning Three Legacy v1 Flags Were Removed in v2.5.1
`opencode models` now takes no subcommand arguments or flags (only global `--standalone` and `--server`) and prints model IDs only.

| Legacy v1 Usage | Status in v2.5.1 | Use Instead |
| --- | --- | --- |
| `opencode models anthropic` | Does not accept a provider argument | `opencode models \| grep ^anthropic/` |
| `opencode models --verbose` | `--verbose` removed | Query full fields with `opencode api get` (below) |
| `opencode models --refresh` | `--refresh` removed | See "What If New Models Don't Show Up?" |
:::

### Filter to One Provider

Too many models to scan? Pipe through `grep`:

```bash
# Show Anthropic models only
opencode models | grep ^anthropic/
```

### Check Model Pricing

The v2.5.1 CLI no longer prints pricing directly. When you need full metadata such as `cost` and `limit`, query the server's model endpoint:

```bash
opencode api get "/api/model?location[directory]=$PWD"
```

This returns a JSON array with one entry per model, including `cost`, `limit`, `capabilities`, and `variants`.

### What If New Models Don't Show Up?

::: tip 💡 Why don't I see a model right after adding my key?
In v2.5.1, the model catalog is maintained by the background service behind a shared cache (fresh for 10 minutes by default; switching accounts forces a refresh). Right after editing config or adding a credential, the cached list may not have updated yet.
:::

Since `opencode models` has no `--refresh` flag, use these steps from lightest to heaviest:

```bash
# 1. Reload configuration without restarting the service (prints "Configuration reloaded" on success)
opencode reload

# 2. If that still doesn't pick up changes, restart the background service
opencode service restart
```

If you are already inside the TUI, running `/reload` does the same thing.

### Key Step: Set Your Favorite Model as Default

Once you've found the model ID you want (for example, `zhipuai-coding-plan/glm-5.4`), you shouldn't have to pass it manually every time.

Note that the root `opencode` command in v2.5.1 has **no** `--model` flag—default models are configured in `opencode.json`. Open `~/.config/opencode/opencode.json` (or place it in the project root for a project-level override; `opencode.jsonc` is also supported):

```json
{
  "model": "zhipuai-coding-plan/glm-5.4"
}
```

From then on, running `opencode` starts new sessions with that model by default. For a one-off run with a different model, use the `run` subcommand:

```bash
opencode run -m zhipuai-coding-plan/glm-5.4 "Explain this repository"
```

---

## 2. Check Your Bill: View Usage Statistics

"How much have I spent coding this year?" "Do I use Claude or GLM more?"

### Terminal Command: `opencode stats`

```bash
opencode stats
```

With no flags, v2.5.1 aggregates usage for **the current year so far across all projects**. You'll see an overview paired with an activity calendar (illustrative example):

```text
opencode stats · 2026 so far · all projects

activity
        Oct Nov Dec
Mo ·░▒░▓░▒▓░░▒▒▓
Tu ░▒░▒▓▒▒▓▒░▒▓▓
We ░░▒▓▓▒▒▓▓▒▒▓▓
Th ▒▒▓▓▓▓▓▓▒▓▓█
Fr ▒▒▓▓▓▓▓█▒▓▓█
Sa ·░░▒░▒░▒░░▒▒
Su ··░░░░▒░░░▒

   less ·░▒▓█ more

948 sessions · 128 subagents
30.6k prompts · 61.1k steps · 1.2b tokens
98.5% tool success · 148 active days · best streak 12 days

opencode.ai
```

### All Flags

| Flag | Description |
| --- | --- |
| `--days <N>` | Last N days; both `0` and `1` mean "today" |
| `--year <YYYY>` | Specific calendar year |
| `--all` | All-time history |
| `--project <id>` | Filter by project; `.` means the current project |
| `--models` | Show per-model usage breakdown |
| `--tools` | Show tool reliability breakdown |
| `--cost` | Show cost and token breakdown |
| `--full` | Show all breakdown sections |
| `--limit <N>` | Number of rows per breakdown section (default `5`) |
| `--json` | Output as JSON for scripting |

`--days`, `--year`, and `--all` are mutually exclusive—you can only pass one of them at a time.

### Legacy v1 Comparison

| Legacy v1 Usage | Status in v2.5.1 | Use Instead |
| --- | --- | --- |
| `opencode stats --models 5` | `--models` is a boolean flag; it takes no number | `opencode stats --models --limit 5` |
| `opencode stats --tools 5` | `--tools` is a boolean flag showing tool reliability | `opencode stats --tools --limit 5` |
| `opencode stats --project ""` | v2.5.1 uses `.` for the current project; an empty string matches no project | `opencode stats --project "."` |
| Defaulted to all-time totals | Defaults to year-to-date ("so far") | Add `--all` for all-time history |
| `--days 1` meant the past 24 hours | Both `--days 0` and `--days 1` mean "today" | Use `--days 7` for the past 7 days |

### Key Metrics Explained

If you're just getting started, four numbers tell most of the story:

1. **sessions / subagents**: Total primary sessions and subagent child sessions.
2. **prompts / steps / tokens**: How many prompts you sent, how many model steps ran, and total tokens consumed.
3. **tool success**: Overall tool call success rate. If this drops noticeably, run `--tools` to see which tool is failing.
4. **active days / best streak**: Total active days and your longest consecutive daily streak.

The time window depends on the flag you pass: year-to-date by default, all-time with `--all`, or the last 7 days (including today) with `--days 7`.

### See How Much You Spent: `--cost`

```bash
opencode stats --cost
```

Sample output (illustrative numbers):

```text
2026 so far · all projects

COST & TOKENS
  cost                $1232.56
  input               530.6m
  output              9.9m
  reasoning           12.3m
  cache read          703m
  cache write         6.2m
  cached input        56.7%
```

- **cost**: Estimated spend in USD based on catalog model pricing. Subscription models priced at `0` in the catalog appear as `$0.00`.
- **input / output / reasoning**: Token counts split across input, output, and reasoning. Input volume is typically large and inexpensive; output volume is smaller and more expensive.
- **cache read / cache write**: Context cache read and write token volumes.
- **cached input**: Percentage of input tokens served from cache—the higher this ratio, the more cache hits are saving you.

### Find Your Biggest Token Consumers: `--models`

```bash
# Top 5 models by token usage (default)
opencode stats --models

# Show top 10
opencode stats --models --limit 10

# All-time breakdown
opencode stats --all --models
```

Sample output (illustrative numbers):

```text
MODELS
model                                 tokens       steps        cost
anthropic/claude-sonnet-5-5             1.1b       45.2k     $980.12
anthropic/claude-haiku-4-5              210m       12.8k       $0.00
zhipuai-coding-plan/glm-5.4            96.4m        5.1k       $0.00

+2 more models
```

This makes it obvious at a glance which models account for both high volume and high spend.

::: tip 💡 Cost-Saving Strategy
Route high-volume, repetitive work to subscription or lower-cost models, and reserve expensive pay-per-token models for your hardest problems. Checking this table periodically beats getting surprised by your end-of-month invoice.
:::

### Check Tool Reliability: `--tools`

```bash
opencode stats --tools
```

Sample output (illustrative numbers):

```text
TOOL RELIABILITY
tool                                   calls       error         p50
read                                   21.1k       0.52%        12ms
bash                                   11.9k       1.10%        1.2s
edit                                    8.7k       0.31%        45ms
write                                   5.2k       0.84%        38ms
grep                                    3.7k       0.27%         9ms

50.6k finished calls · 128 unfinished
+2 more tools
```

Each row shows total calls, error rate, and median latency (`p50`). `read` usually takes the top spot, reflecting how much time the AI spends reading your codebase.

### Filter to the Current Project: `--project .`

```bash
opencode stats --project "."
```

The header changes from `all projects` to `current project`. `.` resolves to the project containing your current directory, or you can pass an explicit project ID.

::: info What Counts as a "Project"?
v2.5.1 no longer pools all non-Git folders into a single v1-style "global ledger." Instead, it derives project IDs like this:

- **Git repository**: Hashes the remote URL first; if there is no remote, uses the cached ID in the Git directory; if none exists, hashes the earliest root commit.
- **Plain folder** (no `.git`), or an empty Git repo with zero commits: Hashes the canonical folder path.

Plain folders are isolated projects out of the box—you don't need to run `git init` first. If you initialize Git and make a commit later, the project ID transitions to the commit/remote-based ID, and OpenCode automatically migrates existing sessions for that directory so none of your usage history is lost.
:::

### View Recent Days Only: `--days`

```bash
# Since local midnight today
opencode stats --days 0

# Last 7 days (including today)
opencode stats --days 7

# Models used in the current project over the last 7 days
opencode stats --days 7 --project "." --models
```

In v2.5.1, statistics filter by **message creation time**: only messages produced inside the requested window count toward tokens and cost, so `--days 7` reflects actual incremental usage over those 7 days.

---

## 3. Manage Identity: Credentials & Accounts

Over time, you may try several providers and add multiple keys. Here is how to see and manage what OpenCode currently has stored.

### List Stored Credentials

```bash
opencode auth list
```

This prints three columns: integration name, source, and type (illustrative example):

```text
Anthropic             default                     stored
Zhipu AI Coding Plan  ZHIPU_API_KEY               environment
```

- **Source**: The saved account label (`default` unless customized), or the name of the environment variable.
- **Type**: `stored` for saved credentials (API keys, OAuth tokens, etc.), or `environment` for keys picked up from environment variables.

For scripting, append `--format json`.

::: info Where Are Credentials Stored?
In v2.5.1, credentials live in OpenCode's SQLite database rather than v1's `auth.json`. Find the database path with:

```bash
opencode debug paths db
```

On Linux/macOS this is typically `~/.local/share/opencode/opencode.db`. Any legacy `auth.json` from v1 is imported once automatically during database migration; all subsequent changes go straight to SQLite.
:::

::: warning ⚠️ Security Notice
Credentials are stored as JSON text inside the database without additional encryption. Protect your machine and this database file, and never commit it to a public repository. Always manage credentials through `opencode auth` or `/connect` in the TUI—never edit the database manually.
:::

### The Full `auth` Subcommand Suite

In v2.5.1, `opencode auth` provides 6 subcommands:

| Command | Description |
| --- | --- |
| `opencode auth login [target]` | Connect an integration; opens an interactive picker if omitted. Use `--method` to select a login method (e.g. `--method key`) |
| `opencode auth list` | List all connected integrations |
| `opencode auth switch [target] [credential]` | Switch the active account for an integration |
| `opencode auth logout [target] [credential]` | Remove a saved account |
| `opencode auth export [target]` | Print credentials as JSON (**includes secret keys**) |
| `opencode auth import [file]` | Import output from `auth export`; reads from stdin if `file` is omitted |

```bash
# Connect Anthropic using an API key
opencode auth login anthropic --method key

# Switch to your work account when multiple accounts are saved for one provider
opencode auth switch anthropic work

# Remove an account you no longer need
opencode auth logout anthropic work

# Moving machines: export then import
opencode auth export anthropic > credentials.json
opencode auth import credentials.json
```

Three common points of confusion:

- **There is no `opencode auth account` subcommand**. `auth/account.ts` in the source tree is just a shared interactive account selector used by `switch` and `logout`.
- **`environment` entries cannot be logged out**. Because they come from environment variables, unset the variable in your shell/environment to disconnect them.
- **`opencode login` is a hidden alias for `opencode auth login`** and behaves identically.

For step-by-step instructions on obtaining keys from each provider, see [1.4 Connect Models](/en/1-start/04-connect).

### Log Out / Delete a Credential

If an older key has leaked or expired:

```bash
opencode auth logout
```

Follow the prompts to choose the integration and then the account to remove—the currently active account is marked with `(active)`.

---

## 4. Equivalent Operations in the TUI

Everything above runs from the **terminal** outside the TUI. When you are already inside OpenCode, use these equivalent slash commands:

| Goal | Terminal Command | TUI Slash Command |
| --- | --- | --- |
| Switch model for current session | `opencode run -m <id>` (one-off run) | `/models` (or `Ctrl+X` then `m`) |
| Connect an account | `opencode auth login` | `/connect` (aliases: `/login`, `/auth`) |
| View usage overview | `opencode stats` | `/stats` |
| View subscription quota | None | `/usage` |
| Check MCP server status | `opencode mcp list` | `/status` (or `Ctrl+X` then `s`) |
| Reload configuration | `opencode reload` | `/reload` |
| Exit OpenCode | `Ctrl+C` | `/exit` (aliases: `/quit`, `/q`) |

::: info Don't Mix These Up
- `/models` doesn't just list models—it **switches** the active session's model immediately.
- `/stats` opens the year-to-date usage summary view; press `Esc` to return.
- `/usage` displays subscription plan limits (such as OpenCode Console), not your personal token bill.
- `/status` shows MCP server connection status, not token usage.
:::

See [Slash Commands Cheatsheet](/en/appendix/commands) for every slash command and [CLI Command Reference](/en/appendix/cli) for all CLI flags.

---

## Checklist ✅

- [ ] Run `opencode models` and confirm your configured models appear
- [ ] Run `opencode stats` to check your token usage (less than you expected?)
- [ ] Run `opencode stats --cost` to inspect your estimated spend
- [ ] Run `opencode stats --models --limit 5` to identify your top token-consuming models
- [ ] Run `opencode auth list` and clean up any old credentials you no longer need

---

## Next Lesson Preview

> Next, we'll learn **[2.6 Git Basics](/en/2-daily/06-git-basics)**.
>
> You'll learn how to:
> - Use commits to create reliable save points you can return to
> - Sync your local repository to GitHub
> - Understand why Git makes certain undo and rollback workflows far more dependable

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Feature | File Path | Lines |
| --- | --- | --- |
| `opencode models` command definition (no flags/args) and handler | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L349-L352) / [`handlers/models.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/models.ts#L10-L25) | 349-352 / 10-25 |
| Root command flags (no `--model`), plus `-m` on `run` and `mini` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L73-L93) / [`commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L410-L450) | 73-93 / 410-450 |
| `opencode api` raw HTTP requests (method + path) | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L133-L149) / [`handlers/api.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/api.ts#L80-L94) | 133-149 / 80-94 |
| Server directory resolution via `location[directory]` or headers | [`packages/server/src/location.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/location.ts#L57-L65) | 57-65 |
| `opencode reload` definition, CLI handler, and server endpoint | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L564-L567) / [`handlers/reload.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/reload.ts#L9-L20) / [`packages/server/src/handlers/location.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/handlers/location.ts#L22-L24) | 564-567 / 9-20 / 22-24 |
| Shared cache for model catalog (10-minute freshness default; forced refresh on account switch) | [`packages/core/src/shared-cache.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/shared-cache.ts#L9-L9) / [`packages/core/src/plugin/provider/refresh.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/refresh.ts#L41-L99) | 9 / 41-99 |
| Top-level `model` config normalization and default model assignment | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L223-L226) / [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/provider.ts#L109-L117) | 223-226 / 109-117 |
| Complete `opencode stats` flag definitions | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L353-L383) | 353-383 |
| `opencode stats` flag mutual exclusivity, project filtering, and request dispatch | [`packages/cli/src/commands/handlers/stats.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/stats.ts#L12-L56) | 12-56 |
| Overview rendering and default time range (year-to-date) | [`packages/cli/src/commands/handlers/stats.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/stats.ts#L92-L160) | 92-160 |
| Rendering of cost, model, and tool reliability breakdown sections | [`packages/cli/src/commands/handlers/stats.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/stats.ts#L193-L274) | 193-274 |
| Usage aggregation logic (filtering by message creation timestamp) | [`packages/core/src/session/stats.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/stats.ts#L81-L186) / [`stats.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/stats.ts#L309-L346) | 81-186 / 309-346 |
| Stats response schema | [`packages/schema/src/session-stats.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/session-stats.ts#L51-L67) | 51-67 |
| Project ID resolution (remote URL, cache, root commit, directory hash) | [`packages/core/src/project.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/project.ts#L146-L146) / [`project.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/project.ts#L330-L396) / [`project.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/project.ts#L439-L482) | 146 / 330-396 / 439-482 |
| Session migration when project ownership changes | [`packages/core/src/session/projector.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/projector.ts#L911-L955) | 911-955 |
| `opencode auth` subcommand definitions and hidden `opencode login` alias | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L189-L257) | 189-257 |
| `auth list` output formatting | [`packages/cli/src/commands/handlers/auth/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/list.ts#L19-L51) | 19-51 |
| `auth login` flow | [`packages/cli/src/commands/handlers/auth/login.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/login.ts#L43-L137) | 43-137 |
| `auth logout` and `auth switch` | [`packages/cli/src/commands/handlers/auth/logout.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/logout.ts#L19-L39) / [`auth/switch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/switch.ts#L19-L39) | 19-39 / 19-39 |
| Shared account selector (not a subcommand); `environment` credentials cannot be logged out | [`packages/cli/src/commands/handlers/auth/account.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/account.ts#L7-L74) | 7-74 |
| `auth export` and `auth import` | [`packages/cli/src/commands/handlers/auth/export.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/export.ts#L10-L23) / [`auth/import.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/import.ts#L13-L52) | 10-23 / 13-52 |
| `credential` table schema and read/write operations (SQLite) | [`packages/core/src/credential/sql.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/credential/sql.ts#L5-L14) / [`packages/core/src/credential.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/credential.ts#L191-L244) | 5-14 / 191-244 |
| One-time import of legacy `auth.json` during database migration | [`packages/core/src/database/migration/20260805200742_import_legacy_credentials.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/database/migration/20260805200742_import_legacy_credentials.ts#L34-L42) | 34-42 |
| Database path resolution and `opencode debug paths` | [`packages/cli/src/database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/database-path.ts#L4-L13) / [`packages/cli/src/commands/handlers/debug/paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) | 4-13 / 8-23 |
| TUI slash commands `/models` and `/usage` | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L931-L994) | 931-994 |
| TUI slash commands `/connect` and `/status` | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1047-L1088) | 1047-1088 |
| TUI slash commands `/reload` and `/exit` | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1130-L1145) / [`app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1204-L1210) | 1130-1145 / 1204-1210 |
| TUI `/stats` view (year-to-date) and command registration | [`packages/tui/src/feature-plugins/system/stats.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/system/stats.tsx#L140-L215) | 140-215 |
| TUI `/status` dialog (MCP server status) | [`packages/tui/src/component/dialog-status.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-status.tsx#L6-L49) | 6-49 |
| TUI `/usage` (Console plan limits), Leader key, and keybinds | [`packages/tui/src/component/usage.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/usage.tsx#L28-L61) / [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L41-L48) / [`keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L103-L103) / [`keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L169-L169) | 28-61 / 41-48 / 103 / 169 |
| Official docs (same tag): `auth` account management and credential storage | [`services/site/src/docs/content/cli/providers.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/cli/providers.mdx#L112-L142) | 112-142 |
| Official docs (same tag): `auth`, `models`, `stats`, and `reload` command reference | [`services/site/src/docs/content/cli/commands.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/cli/commands.mdx#L171-L234) / [`commands.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/cli/commands.mdx#L330-L372) / [`commands.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/cli/commands.mdx#L497-L503) | 171-234 / 330-372 / 497-503 |

**Key Constants**:
- `interval = Duration.minutes(10)` (`packages/core/src/shared-cache.ts`): Default freshness period for the shared cache (including the model list)
- `"stored"` / `"environment"` (`packages/cli/src/commands/handlers/auth/list.ts`): The two credential source types shown by `auth list`
- `LeaderDefault = "ctrl+x"` (`packages/tui/src/config/keybind.ts`): Default TUI Leader key

**Key Functions**:
- `statsRange()`: Translates `--days`, `--year`, and `--all` into a date range and report header
- `renderStats()`: Outputs the activity calendar, summary metrics, and `--cost`, `--models`, and `--tools` breakdowns in order
- `SessionStats.get()`: Aggregates sessions, tokens, costs, and tool calls within the message creation time window
- `gitDiscover()` / `directoryID()`: Resolves project IDs for Git repos and plain directories
- `chooseIntegration()` / `chooseCredential()`: Shared interactive account selector used by `auth switch` and `auth logout`

</details>
