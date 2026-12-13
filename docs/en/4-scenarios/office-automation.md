---
title: "C4 Automation Scripts: Custom Commands & /automation"
subtitle: "Eliminate Repetitive Work for Good"
course: "OpenCode Practical Course"
stage: "Stage 4"
lesson: "C4"
duration: "20 minutes"
practice: "25 minutes"
level: "Advanced"
description: "Learn to automate repetitive tasks in OpenCode v2.5.1 with custom commands, testable scripts, native /automation, opencode run, permissions, and MCP servers."
tags:
  - "Automation"
  - "Scripts"
  - "Scheduled Tasks"
prerequisite:
  - "C1 File Organization"
---

# C4 Automation Scripts

> 💡 **TL;DR**: Package repetitive routines into "custom commands + testable scripts + scheduled automations" so you can trigger them in one click—or let them run on autopilot.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/4-scenarios/office-automation-notes.mini.webp"
     alt="C4 Automation Scripts Study Notes"
     data-zoom-src="/images/4-scenarios/office-automation-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Spot repetitive tasks that are strong candidates for automation
- Turn recurring workflows into reusable custom commands
- Have AI generate and iterate on testable, `--dry-run`-ready scripts
- Run tasks on a schedule or in pipelines with built-in Automations or `opencode run`

---

## Your Current Struggles

- Spending time every day on the exact same mechanical steps
- Wanting to automate tasks with scripts, without knowing how to code them from scratch
- Wanting one-click execution instead of retyping the same multi-line instructions every time

---

## When to Use This Approach

- When you need: your computer to handle recurring tasks automatically
- And you don't want to: repeat the exact same manual steps every single day

---

## 🎒 Before You Start

> Make sure you have completed the following:

- [ ] Completed [C1 File Organization](/en/4-scenarios/office-files)
- [ ] Picked one repetitive task you want to automate

---

## Core Concepts

### Spotting Automation Opportunities

| Trait | Example |
| --- | --- |
| Repeated regularly | Organizing invoice PDFs every day |
| Clear, explicit rules | Archiving files into monthly folders |
| Tedious yet straightforward | Batch-renaming files |
| Prone to human error | Manual copy/pasting or skipping steps |

### Automation Progression

```text
Manual Steps → One-Click Command → Reusable Script → Native Automation / CLI Scheduling
```

### Available Tools & Features (OpenCode v2.5.1)

| Tool / Feature | Purpose | Key Notes |
| --- | --- | --- |
| Custom commands (`commands`) | Save reusable prompt templates as `/command-name` | Defined in `.opencode/commands/*.md` (backward-compatible with `.opencode/command/`) or under top-level `commands` in `opencode.json` |
| Command arguments | Pass dynamic inputs to a command | Supports `$ARGUMENTS`, `$1`, `$2`, and so on |
| Shell output embedding | Inject ``!`cmd` `` output directly into a prompt | Executes in the project root and substitutes stdout; note that `evaluateTemplate()` in `v2.5.1` **no longer expands static `@path` syntax** |
| Native Automations (`/automation`) | Trigger tasks at a set time, on an interval, on a Cron schedule, or via MCP events | Enabled by default (`automations: true`); supports `prompt`, `shell`, and `code` actions without having to wrangle system `crontab` |
| `opencode run` | Non-interactive execution for scripts and pipelines | Supports `--standalone`, `-m provider/model`, `--format json`, `--archived`, `--auto`, and more |
| `permissions` rules | Whitelist safe commands for automated scripts | Top-level plural `permissions` ordered rule array allowing fine-grained rules such as `action: "shell"` |
| `/compact` | Compress session history and trim verbose tool output | Keeps long script-debugging sessions lean and focused |

---

## Follow Along

<AdInArticle />

### Step 1: Describe Your Repetitive Task (Define Rules First, Execute Second)

**Why**  
The #1 failure mode in automation is vague rules. Turn your routine into unambiguous, machine-executable logic before writing a single line of code.

```text
I do these repetitive tasks every day:
1. Move invoice PDFs from my Downloads folder into Finance/Invoices/
2. Create monthly subfolders (such as 2026-01/)
3. Rename each file using the pattern "Invoice_Date_Amount.pdf"

Do two things first:
A) Spell out the exact rules (where date and amount come from, and how to handle naming conflicts)
B) Propose a "preview first, execute second" workflow
```

### Step 2: Codify the Workflow as a Custom Command

**Why**  
You shouldn't have to rewrite a long prompt every time you want to run the same workflow.

#### Method 1: Markdown Command Files (Recommended)

Command file directories:

- Project-level: `.opencode/commands/` (backward-compatible with `.opencode/command/`)
- Global: `~/.config/opencode/commands/` (backward-compatible with `~/.config/opencode/command/`)

Create `.opencode/commands/organize-invoices.md`:

```markdown
---
description: Organize invoices (archive + rename)
agent: build
model: anthropic/claude-sonnet-4-5
---

Organize invoice PDFs from $1 into $2:

Requirements:
1. First print a clear list of planned operations (moves and renames) without executing anything
2. Proceed only after I confirm

Hint: Today's date is !`date +%Y-%m-%d`
```

Invoke the command in the TUI:

```text
/organize-invoices ~/Downloads ~/Documents/Finance/Invoices
```

> Notes:
> - The Markdown body is the prompt template: `$1` and `$2` are replaced positionally, while `$ARGUMENTS` expands to all passed arguments.
> - ``!`date +%Y-%m-%d` `` runs the shell command in the project root and injects its output into the prompt.
> - Heads-up: `evaluateTemplate()` in `v2.5.1` no longer expands static `@path/to/file` references inside command templates. If a command needs to inspect a rules file, mention the file path in the prompt body so AI reads it with the `read` tool.

#### Method 2: JSONC Configuration in `opencode.json`

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "commands": {
    "organize-invoices": {
      "template": "Organize invoice PDFs from $1 into $2:\n\nRequirements:\n1. First print a list of planned operations (moves and renames) without executing anything\n2. Proceed only after I confirm\n",
      "description": "Organize invoices (archive + rename)",
      "agent": "build",
      "model": "anthropic/claude-sonnet-4-5",
      "subagent": true
    }
  }
}
```

### Step 3: Have AI Generate a Testable Script

**Why**  
The riskiest habit with automation scripts is "write once and run live." Make sure every script is testable, reusable, and easy to iterate on.

```text
Based on the rules we agreed on, create scripts/organize_invoices.py that:
1. Scans the source directory for PDF files
2. Extracts the date and amount (with a fallback strategy when parsing fails)
3. Creates the target monthly directory structure
4. Prints clear logs explaining how each file is handled

Requirements:
- Implement both a preview mode (--dry-run) and an execute mode
- Give me a minimal runnable command to test it
```

### Step 4: Put the Task on a Schedule (Native Automation or CLI)

**Why**  
Previously, scheduling scripts meant fighting with system `crontab` or OS task schedulers. In OpenCode `v2.5.1`, you can use built-in scheduled automations directly—or wire `opencode run` into external pipelines.

#### Option A: Use OpenCode's Native `/automation` (Recommended)

`v2.5.1` ships with a built-in `/automation` command and automation engine (enabled by default via `automations: true`). It supports one-off schedules (`at`), fixed intervals (`every`), Cron expressions (`cron`), and MCP push events (`event`), and each trigger can run a `shell` command, send a `prompt`, or execute a Code Mode `code` script.

Run `/automation` with no arguments to inspect all active automations in the current project. To create a new one, describe it in plain language:

```text
/automation Every Friday at 17:00 (cron: "0 17 * * 5"), run `python3 scripts/organize_invoices.py --dry-run` via shell and report the results to me
```

No need to memorize tricky `crontab` syntax—AI invokes the built-in `automation` tool to register and manage the job, and you can adjust it anytime with prompts like `/automation pause ...` or `/automation delete ...`.

#### Option B: Scripted Calls with `opencode run` (Best for CI & External Schedulers)

When you want to plug OpenCode into shell scripts, GitHub Actions, or an existing job scheduler, use the non-interactive CLI command:

```bash
# Run an isolated private instance with an explicit model, JSON output, and an archived session
opencode run --standalone \
  -m anthropic/claude-sonnet-4-5 \
  --format json \
  --archived \
  "Review the CLI argument design of scripts/organize_invoices.py and suggest improvements"
```

Common scripting flags (`v2.5.1`):
- `--standalone`: starts an isolated private server for this invocation without relying on a background daemon
- `-m provider/model`: explicitly selects the model (supports `#variant` suffixes)
- `--format json`: emits structured JSON events for downstream tools such as `jq`
- `--archived`: marks the session as archived so automated runs don't clutter your daily session list
- `--auto`: automatically approves permissions not explicitly denied (use cautiously in unattended runs, and pair with the `permissions` whitelist below)
- `-f <path>`: attaches one or more files to the prompt

---

## Advanced: Extending Your Automation

### Enforce Least Privilege with `permissions`

In `opencode.json`, permissions are configured as a top-level plural `permissions` ordered rule array. You can whitelist dry-run previews while keeping destructive or file-moving commands behind explicit prompts:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    {
      "action": "shell",
      "resource": "python3 scripts/organize_invoices.py --dry-run*",
      "effect": "allow"
    },
    {
      "action": "shell",
      "resource": "rm -rf *",
      "effect": "deny"
    }
  ]
}
```

### Connect MCP Servers (Optional)

MCP lets OpenCode integrate external tools—databases, team messaging platforms, calendars, and more. Add servers via the CLI so you don't risk breaking existing JSON config by hand:

```bash
opencode mcp add mcp_everything -- npx -y @modelcontextprotocol/server-everything
opencode mcp list
```

If you prefer editing config manually, declare servers under `mcp.servers` in `opencode.json` (see [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics)).

::: tip Tips
- Every enabled MCP tool consumes context window space—enable only the servers you actively need.
- During long script-debugging sessions, run `/compact` anytime to compress history, save tokens, and cut down on noise.
:::

### Reference Secrets with `{env:...}` Substitution

When configuring provider API keys in `opencode.json`, use top-level plural `providers` and `settings.apiKey`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "anthropic": {
      "settings": {
        "apiKey": "{env:ANTHROPIC_API_KEY}"
      }
    }
  },
  "model": "anthropic/claude-sonnet-4-5"
}
```

---

## Checkpoint ✅

> Complete all items below before moving on:

- [ ] Identified a concrete repetitive task worth automating
- [ ] Saved the workflow as a custom command (`.opencode/commands/*.md` or `commands` config)
- [ ] Generated a testable script that supports `--dry-run`
- [ ] Know how to trigger jobs with native `/automation` or `opencode run --standalone`

---

## Common Pitfalls

| Symptom | Cause | How to Fix It |
| --- | --- | --- |
| Custom command runs but seems to do nothing | Prompt template was placed in frontmatter instead of the Markdown body | Put the prompt template in the body of the command file |
| `@file.txt` inside a command template isn't expanded | `evaluateTemplate()` in `v2.5.1` no longer expands static `@path` references | State the file path explicitly in the prompt body so AI reads it via `read` |
| ``!`cmd` `` output doesn't match expectations | Embedded shell commands run in the project root directory | Use paths relative to the project root, or specify the target directory explicitly |
| Provider `apiKey` doesn't take effect | Used legacy singular `provider.<id>.options.apiKey` or a top-level `apiKey` | Place it under `providers.<id>.settings.apiKey` per the v2 schema |

---

## Lesson Summary

You learned how to:

1. Identify repetitive tasks well-suited for automation
2. Package recurring workflows into reusable custom commands (`.opencode/commands/*.md`)
3. Generate testable scripts with `--dry-run` and guard boundaries using `permissions`
4. Run tasks automatically via built-in `/automation` or `opencode run --standalone`

🎉 **Congratulations on completing the entire Productivity & Automation track!**

---

## Next Steps

- Ready to go deeper on customization? → [Stage 5: Deep Customization](/en/5-advanced/)
- Want to explore another track? → [Content Creation Track](/en/4-scenarios/writer-workflow) or [Developer Track](/en/4-scenarios/coder-daily)

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| Custom command template evaluation (`$ARGUMENTS` / `$1` / ``!`cmd` ``, no `@path` expansion) | [`packages/core/src/config/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/command.ts#L168-L215) | 168-215 |
| `opencode run` CLI flags (`--standalone` / `-m` / `--format` / `--archived` / `--auto`) | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L420-L470) | 420-470 |
| Native scheduled automation engine (`at` / `every` / `cron` / `event`) | [`packages/core/src/automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/automation.ts#L1-L55) | 1-55 |
| Top-level configuration schema (`automations` / `permissions` / `commands` / `providers` / `mcp`) | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L60-L125) | 60-125 |
| `/compact` session compaction command | [`packages/tui/src/mini/footer.command.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/mini/footer.command.tsx#L448-L456) | 448-456 |

</details>
