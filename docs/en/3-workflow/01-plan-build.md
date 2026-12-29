---
title: "Plan vs Build: Planning & Execution"
subtitle: "Two modes, two distinct workflows"
course: "OpenCode Practical Course"
stage: "Stage 3"
lesson: "3.1"
duration: "10 minutes"
practice: "15 minutes"
level: "Beginner"
description: "Understand OpenCode v2 Plan and Build Agents: switch via Shift+Tab or Cmd+., use ~/.opencode/plan/, configure v2 permissions, and chain /goal workflows."
tags:
  - "Plan"
  - "Build"
  - "Modes"
prerequisite:
  - "2.1 Interface & Basic Operations"
---

# Plan vs Build: Planning and Execution

> 💡 **In one sentence**: Plan Agent performs read-only analysis and discusses solutions directly in chat, while Build Agent executes with read-write access. Switch with <kbd>Shift</kbd>+<kbd>Tab</kbd> in the TUI, or <kbd>Cmd</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>.</kbd> in Desktop.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/3-workflow/plan-build-notes.mini.webp"
     alt="Plan vs Build: Planning and Execution Study Notes"
     data-zoom-src="/images/3-workflow/plan-build-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Understand the roles and permission boundaries of the two built-in Primary Agents: Plan and Build
- Master OpenCode v2 switching shortcuts: <kbd>Shift</kbd>+<kbd>Tab</kbd> in the TUI, and <kbd>Cmd</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>.</kbd> in Desktop
- Understand Plan mode's default "chat-first discussion" behavior and the `~/.opencode/plan/` plan-file storage rule
- Hand an approved plan smoothly to Build + `/goal` verification + concurrent background Subagents to drive complex tasks to completion

<!-- 📹 Demo slot: Mode switching demo -->
<!-- TODO: Demo GIF to be recorded -->
<!-- ![Plan vs Build Demo](/images/3-workflow/plan-build-demo.gif) -->

---

## Your Current Challenges

- The AI starts editing files right away, forcing rework when its approach misses the mark
- You want the AI to analyze first before touching code, but don't know how to lock down its write access
- Pressing `Tab` from older guides no longer switches modes, and you aren't sure what key replaced it
- Even after agreeing on a plan for a complex task, switching to Build still leaves you nudging the AI step by step to finish and run tests

---

## When to Use This

- When you need to: align on scope, trade-offs, and risks before letting the AI touch your codebase
- And you don't want: the AI modifying source files before you've signed off on the plan

---

## 🎒 Before You Start

> Make sure you have completed the following:

- [ ] Completed [2.1 Interface & Basic Operations](/en/2-daily/01-interface)
- [ ] Have a project directory containing source code

---

## Core Concepts

### What Are Plan and Build?

Plan and Build are OpenCode's two built-in **Primary Agents** (verified against `v2.5.1` source code).

- **Primary Agent**: The main assistant you converse with directly. Switch in the TUI with <kbd>Shift</kbd>+<kbd>Tab</kbd> (or `/agents`), and in Desktop with <kbd>Cmd</kbd>+<kbd>.</kbd> (macOS) / <kbd>Ctrl</kbd>+<kbd>.</kbd> (Windows/Linux) (or `/agent`).
- **Subagent**: Background specialist assistants dispatched on demand by the primary agent (such as `@explore` and `@general`); see [3.2 Understanding Agents](/en/3-workflow/02-agents).

| Agent | Type | Description |
| --- | --- | --- |
| **Build** | Primary | Default assistant with full read, write, and execution tool access—built for everyday development and implementation |
| **Plan** | Primary | Read-only planning assistant that discusses approaches in chat first and is blocked from modifying project source code |

### Permission System & Default Plan Behavior

Plan Agent protects your repository with a dual safeguard: **permission isolation + system instructions**.

| Permission / Capability | Plan Agent | Build Agent |
| --- | --- | --- |
| `edit` (covers `edit` / `write` / `patch`) | Allows only `~/.opencode/plan/*`; everything else is **`deny`** | `allow` |
| `shell` (execute system commands) | Inherits default rules (can be refined via permission rules) | Inherits default rules |
| `read` (files and directories), `grep`, `glob`, `execute` (incl. Code Mode `fetch()` for web pages), `websearch` | `allow` (reading `.env` / `.env.*` defaults to `ask`; `.env.example` is `allow`) | Same as Plan |
| `opencode_api` (`fetch("opencode:///api/...")` inside Code Mode to call OpenCode's own API) | **`deny`** (default since `v2.7.0`) | Inherits default rules |
| `question` (ask clarifying questions) | `allow` | `allow` |

::: warning ⚠️ Two Key Plan Mode Behaviors in OpenCode v2
1. **Chat-first by default—no automatic plan files**: v2's Plan system instructions explicitly instruct the AI to discuss the design directly in chat with you; it **will not create or update a plan file unless you explicitly ask**. When you do ask it to write the plan down, it may only write inside `~/.opencode/plan/`—it cannot modify any other file, nor ask a Subagent to edit files on its behalf.
2. **Manual switch required to exit Plan mode**: `v2.5.1` removed the legacy experimental `plan_exit` tool. If you tell the AI to "start editing code" while still in Plan mode, it will decline and remind you to switch agents manually (<kbd>Shift</kbd>+<kbd>Tab</kbd> in the TUI; <kbd>Cmd</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>.</kbd> in Desktop). Once you switch away, OpenCode automatically injects an exit instruction that lifts Plan restrictions.
:::

### When to Use Plan

- Mapping out an architecture change and blast radius across multiple modules before editing
- Exploring an unfamiliar codebase and tracing call chains
- Running code reviews where you want a hard guarantee that the AI won't modify repository files
- Iterating on design details in conversation before deciding whether to persist a plan document

### When to Use Build

- Requirements are clear and you're ready to build a feature or fix a bug directly
- You've finalized the plan in Plan mode and are switching back to write code and run tests
- Rapid prototyping and validation

### Mode Selection Quick Reference

| Your Need | Recommended Mode | Why |
| --- | --- | --- |
| Well-scoped feature or simple bug fix | Build | Impact is clear—editing directly is fastest |
| Refactoring a core module | Plan first, then Build | Lock down design and acceptance criteria before writing code |
| Learning a new codebase / code review | Plan | Permission layer blocks source edits for safe exploration |
| Complex multi-file overhaul | Plan → Build + `/goal` | Finalize the plan in Plan, then run `/goal` in Build to execute and verify end-to-end |

**Rule of thumb**: Still figuring things out → start in Plan to hash out the design; ready to implement → switch to Build and ship.

---

## Available Tools

Plan Agent and Build Agent share the same built-in toolset; the difference is that Plan's permission rules block source-file writes:

### Read-Only Tools (Available to Both Plan and Build)

| Tool | Description |
| --- | --- |
| `read` | Read file contents **or list directory entries** (v2 merges the legacy `list` capability into `read`) |
| `grep` | Search file contents by regex or literal text |
| `glob` | Find file paths using glob patterns |
| Code Mode `fetch()` | Fetch web page content (the standalone `webfetch` tool was removed in `v2.7.0`; use the standard `fetch()` inside an `execute` script) |
| `websearch` | Search the web for information |

### Write Tools (Full Project Access in Build; Restricted to `~/.opencode/plan/*` in Plan)

| Tool | Description |
| --- | --- |
| `write` | Create or overwrite a file |
| `edit` | Apply targeted in-place replacements inside a file |
| `patch` | Apply multi-file patches |

> At the permission layer, all three tools map to the `edit` action. Attempting to modify any file outside `~/.opencode/plan/` in Plan mode is immediately blocked with `Cannot use <tool> to modify files outside the Plan directory`.

### Execution & Collaboration Tools

| Tool | Description |
| --- | --- |
| `shell` | Execute system shell commands (v2 standard tool name; legacy `bash` entries in older configs map automatically) |
| `question` | Present structured multiple-choice prompts to clarify ambiguous requirements |
| `subagent` | Dispatch concurrent background subagents; Plan mode instructions forbid asking subagents to modify project files |

---

<AdInArticle />

## Configuration (Optional)

The default configuration works well out of the box. If you want to customize the model, request parameters, or permissions for `build` or `plan` in `opencode.jsonc`, use OpenCode v2's native schema (plural top-level `agents`, ordered `permissions` rule array, and model inference parameters under `request.body`):

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    // Build Agent configuration
    "build": {
      "mode": "primary",
      "model": "anthropic/claude-opus-4-6",
      "request": {
        "body": {
          "temperature": 0.3
        }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "allow" },
        { "action": "shell", "resource": "*", "effect": "allow" }
      ]
    },
    // Plan Agent configuration
    "plan": {
      "mode": "primary",
      "model": "anthropic/claude-opus-4-6",
      "request": {
        "body": {
          "temperature": 0.1
        }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "edit", "resource": "~/.opencode/plan/*", "effect": "allow" },
        { "action": "shell", "resource": "*", "effect": "allow" }
      ]
    }
  }
}
```

**Configuration options explained**:

- `agents.<id>.model`: The model to use—accepts `"provider/model"` or `"provider/model#variant"` shorthand, as well as the `{ providerID, model, variant }` object syntax
- `agents.<id>.request.body`: Parameters forwarded directly in the model request body (such as `temperature`; support depends on the specific model and provider)
- `agents.<id>.permissions`: An ordered array of permission rules evaluated **last-match-wins**; each rule specifies `action`, `resource`, and `effect` (`"allow"` / `"deny"` / `"ask"`). Leading `~/` in path-based actions (`edit`, `read`, `external_directory`) expands automatically to your home directory

> 💡 **Compatibility note**: OpenCode v2 still migrates legacy v1 fields (`agent`, `permission`, `temperature`, `bash`), but new configurations should use the native v2 format above. Changes hot-reload automatically on save—no need to restart OpenCode.

---

## Follow Along

### Step 1: Confirm Your Active Agent

**Why**  
Check which Primary Agent is currently active before sending a prompt.

Look at the status indicator beneath the input box—it shows `Build` by default.

### Step 2: Switch to Plan Agent

**Why**  
Lock down source-file writes before doing read-only analysis and planning.

- **TUI Terminal**: Press <kbd>Shift</kbd>+<kbd>Tab</kbd> until `Plan` appears below the input box (or run `/agents` to pick from the list).
- **Desktop App**: Press <kbd>Cmd</kbd>+<kbd>.</kbd> (macOS) or <kbd>Ctrl</kbd>+<kbd>.</kbd> (Windows/Linux), or run `/agent` (see [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app)).

### Step 3: Analyze Code and Discuss the Plan with Plan Agent

**Why**  
Experience read-only analysis and collaborative planning without risking edits to your repository.

Type:

```
@src/main.ts Analyze this file's structure, list every function and its responsibility, and propose a plan to add JSDoc comments and extract duplicated logic
```

**You should see**: The AI inspects the file using read-only tools like `read` and `grep`, then presents its plan directly in chat for your feedback—it will **not** automatically create files or edit source code.

If you want the finalized plan saved as a standalone Markdown document, follow up with:

```
The plan looks good—please save it to a plan file
```

Plan Agent will then write the plan to a file under `~/.opencode/plan/`.

### Step 4: Switch Back to Build Agent

**Why**  
Once the plan is finalized, switch back to execution mode so the AI can edit code.

- **TUI Terminal**: Press <kbd>Shift</kbd>+<kbd>Tab</kbd> again to switch back to `Build`.
- **Desktop App**: Press <kbd>Cmd</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>.</kbd> to return to `Build`.

### Step 5: Implement Changes with Build Agent

**Why**  
Put read-write mode to work and let the AI implement the plan you just approved.

Type:

```
Implement the approved plan above, then run type-checking and tests once the edits are complete
```

**You should see**: The AI uses `edit` / `write` to update the code and runs validation commands with `shell`. You can type `/diff` anytime to review every change.

### Step 6: Undo Changes (Optional)

**Why**  
If you aren't happy with the outcome, roll back the session and file patches in one step.

```
/undo
```

`/undo` reverts the current session to the previous user message and uses snapshots to restore any files modified after that point. If you undo too far, run `/redo` to restore them. File rollback relies on snapshots: setting `"snapshots": false` in `opencode.jsonc` disables file snapshots and file rollback, without disabling undo/redo for session messages themselves.

---

## Going Further: Drive Approved Plans to Completion with `/goal` and Background Subagents

For small tasks touching 1–2 files, switching back to Build and finishing in a single turn is plenty. For **long-running workflows**—like refactoring across 10 files, writing a full unit test suite, or hunting down tangled build failures—Build pairs naturally with two OpenCode v2 power tools:

### 1. Define Boundaries in Plan → Run `/goal` in Build to Execute and Verify Automatically

While in Plan mode, agree on both the implementation checklist and what "done" means (for example, `pnpm typecheck && pnpm test` passing cleanly). Once you switch back to Build, hand the objective directly to `/goal`:

```text
/goal Refactor the user authentication module according to the approved plan, add unit tests for error paths, and ensure pnpm typecheck && pnpm test pass completely
```

- `/goal` keeps driving work forward in the current session, with an independent Reviewer evaluating real terminal output after each round—continuing to fix issues automatically until every check passes.
- You can take back control anytime with `/goal pause`, `/goal resume`, or `/goal clear`.

For the full walkthrough—including the five Reviewer verdicts and spend-control guardrails—continue with [3.4 Goal-Driven Execution & Background Concurrency: `/goal` and Background Subagents](/en/3-workflow/04-goal-mode).

### 2. Parallelize Work with Concurrent Background Subagents

In OpenCode v2, the `subagent` tool **always runs concurrently in the background by default**. When executing a large plan in Build mode, your primary session can dispatch multiple non-overlapping subagents simultaneously (for instance, `@explore` tracing all call sites across the repo while `@general` writes unit tests for an isolated module). Your main session never blocks waiting—each subagent reports back automatically via `<background-result kind="subagent">`.

### 3. Hand Off Recurring Post-Release Checks to `/automation`

If you also want daily scheduled checks on build health or error logs—or automatic investigations triggered by MCP events—set up persistent timed or event-driven tasks with `/automation`. See [3.5 Automations: Scheduled & Event-Driven Workflows with `/automation`](/en/3-workflow/05-automations).

::: details What Happened to the Legacy TODO List (`todowrite`)?
In OpenCode `v2.5.1`, `todowrite` is classified as an `optInOnly` experimental feature and is **disabled by default across all builds** (it is only registered if you set `OPENCODE_FLAGS=todo` or enable `experimental.todo: true` in config). For tracking complex tasks day-to-day, prefer **Plan files + `/goal` verification**, which verifies that each step actually passes rather than just ticking checkboxes.
:::

---

## Checklist ✅

> Complete every item before continuing

- [ ] Can switch between Plan and Build using <kbd>Shift</kbd>+<kbd>Tab</kbd> in the TUI (or <kbd>Cmd</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>.</kbd> in Desktop)
- [ ] Understand that Plan discusses solutions in chat by default and only saves a plan file to `~/.opencode/plan/` when explicitly asked
- [ ] Confirmed Plan cannot modify project source files, while Build can execute code edits
- [ ] Know how to chain Plan → Build with `/goal` and concurrent background Subagents for complex, multi-step tasks

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| Pressing `Tab` doesn't toggle Plan and Build | v2 changed the default TUI `agent.cycle` keybind to `Shift+Tab` | Press <kbd>Shift</kbd>+<kbd>Tab</kbd> in the TUI, or <kbd>Cmd</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>.</kbd> in Desktop |
| Asked the AI to edit files, and it says you must switch agents first | You're still in Plan mode, and v2 does not auto-exit Plan | Manually switch back to Build, then ask it to implement |
| Finished planning in Plan mode, but no `.md` plan file was created | v2 Plan defaults to in-chat discussion without writing files automatically | Explicitly say "Please save the plan to a plan file"—it will be written to `~/.opencode/plan/` |
| Editing project source code in Plan mode fails with a permission error | Plan's `edit` permission only allows `~/.opencode/plan/*` | This is intentional safety isolation—switch back to Build to edit source files |
| AI edited the wrong files in Build mode | Build allows writing project files by default | Run `/undo` to roll back via snapshots, and start complex changes in Plan next time |

---

## Advanced Features (Good to Know)

### `steps`: Limit Automatic Iterations

Set `steps` to a positive integer to cap how many automatic iterations an Agent can take in a single turn. Once the limit is reached, OpenCode disables tools and prompts the AI to produce a plain-text summary (covering what's done, what remains, and suggested next steps). Because a single iteration can include multiple tool calls, `steps` caps model reasoning steps rather than total tool invocations.

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "plan": {
      "steps": 5 // Maximum of 5 automatic iterations
    }
  }
}
```

### Customize TUI Agent-Switching Shortcuts

In OpenCode v2, TUI client settings live in the global **`~/.config/opencode/cli.json`** (or `$XDG_CONFIG_HOME/opencode/cli.json`; project-level TUI configs are no longer used. If you still have a legacy `tui.json` with snake_case keys like `agent_cycle`, OpenCode automatically migrates it into `cli.json` and converts keys to dot notation on startup after upgrading).

If you prefer different keys for switching agents, override `agent.cycle` and `agent.cycle.reverse` in `cli.json`:

```jsonc title="~/.config/opencode/cli.json"
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "keybinds": {
    "agent.cycle": "shift+tab",      // Switch to next Primary Agent (v2 default)
    "agent.cycle.reverse": "none"    // Switch to previous Primary Agent (unbound by default)
  }
}
```

### Plan File Storage Location

Whenever you explicitly ask Plan Agent to save a plan file, it is stored under **`~/.opencode/plan/`** in your home directory (computed via `path.join(global.home, ".opencode", "plan")`, replacing the older split between project-level `.opencode/plans/` and the global data directory).

```bash
# View saved plan files
ls -la ~/.opencode/plan/
```

---

## Lesson Summary

You learned:

1. Plan and Build are OpenCode's two built-in Primary Agents—handling read-only planning and read-write execution respectively
2. v2 switching shortcuts: <kbd>Shift</kbd>+<kbd>Tab</kbd> in the TUI, and <kbd>Cmd</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>.</kbd> in Desktop
3. Plan discusses approaches in chat by default, only writes plan files to `~/.opencode/plan/` on explicit request, and requires a manual switch to return to Build
4. For complex, multi-step tasks, finalizing a design in Plan and switching to Build with `/goal`, concurrent background Subagents, and `/automation` lets OpenCode execute and verify end-to-end

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Line Numbers |
| --- | --- | --- |
| Agent service & default `build` selection logic | [`packages/core/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/agent.ts#L13-L110) | 13-110 |
| Built-in Build / Explore / General agent registration | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/agent.ts#L52-L95) | 52-95 |
| Plan Agent definition, chat-discussion instructions & `~/.opencode/plan` permissions | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L11-L50) | 11-50 |
| Default base agent permissions (`*` and `.env` rules) | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L62) | 48-62 |
| v2 `agents` & `snapshots` config schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L63-L75) / [`agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/agent.ts#L11-L26) | 63-75, 11-26 |
| v2 permission rule array schema (`Permission.Ruleset`) | [`packages/schema/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/permission.ts#L56-L67) | 56-67 |
| Agent config loading, `~/` path expansion & v1 migration | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L63-L132) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L29-L63) | 63-132, 29-63 |
| TUI default `agent.cycle` keybind (`shift+tab`) | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L177-L179) | 177-179 |
| Desktop default `agent.cycle` keybind (`mod+.`) | [`packages/app/src/composer/commands.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/composer/commands.tsx#L226-L242) | 226-242 |
| `cli.json` path, schema & legacy `tui.json` migration | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L31-L34) / [`schema.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/schema.ts#L4-L10) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/migrate.ts#L62-L116) | 31-34, 4-10, 62-116 |
| `steps` max-iteration check & plain-text wrap-up prompt | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/llm.ts#L307) / [`max-steps.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/max-steps.ts#L1-L16) | 307, 1-16 |
| `/undo` & `/redo` snapshot rollback implementation | [`packages/core/src/session/revert.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/revert.ts#L22-L84) / [`session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1310-L1354) | 22-84, 1310-1354 |
| Concurrent background `subagent` tool & default-off `todowrite` flag | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/subagent.ts#L17-L57) / [`flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/flag.ts#L11-L56) | 17-57, 11-56 |

**Plan Agent Permission Rules** (defined in `packages/core/src/plugin/plan.ts`):
```typescript
item.permissions.push({ action: "question", resource: "*", effect: "allow" })
item.permissions.push({ action: "edit", resource: "*", effect: "deny" })
item.permissions.push({ action: "edit", resource: path.join(directory, "*"), effect: "allow" })
// directory = path.join(global.home, ".opencode", "plan")
```

</details>

---

## Next Lesson Preview

> In the next lesson, we'll learn **[3.2 Understanding Agents](/en/3-workflow/02-agents)** and see how to team up with different specialist assistants to tackle complex work.
