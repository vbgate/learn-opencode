---
title: "Understanding Agents & Background Subagents: Parallel AI Collaboration"
subtitle: "Primary Agents, read-only Explore, async Subagents, and session navigation"
course: "OpenCode Practical Course"
stage: "Stage 3"
lesson: "3.2"
duration: "15 minutes"
practice: "15 minutes"
level: "Beginner"
description: "Master OpenCode v2 built-in Agents and async background Subagents: switch Build/Plan with Shift+Tab, run parallel @explore and @general tasks, and navigate or interrupt child sessions."
tags:
  - "Agent"
  - "Subagent"
  - "Parallel Collaboration"
prerequisite:
  - "3.1 Plan vs Build"
---

# Understanding Agents & Background Subagents: Your Dedicated AI Team

> 💡 **TL;DR**: In OpenCode v2, Agents are specialized teammates—press <kbd>Shift</kbd>+<kbd>Tab</kbd> to switch Primary Agents (`Build` / `Plan`), and dispatch `@explore` or `@general` as **asynchronous background Subagents** that work in parallel without blocking your main chat.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/3-workflow/agents-notes.mini.webp"
     alt="Understanding Agents: Your Dedicated Team - Course Notes"
     data-zoom-src="/images/3-workflow/agents-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## What You'll Be Able to Do

- Tell apart **Primary Agents**, **Subagents**, and hidden internal system Agents—and know their exact permission boundaries
- Switch and inspect Agents cleanly with <kbd>Shift</kbd>+<kbd>Tab</kbd> and `<leader>a`
- Use OpenCode v2's **asynchronous background Subagent model**: launch parallel workers, keep chatting without blocking, and send follow-ups to existing subagents
- Navigate between parent/child sessions and interrupt a specific subagent with arrow keys and <kbd>Ctrl</kbd>+<kbd>D</kbd>

---

## Your Current Challenge

- You only ever chat with one AI sequentially, so broad codebase searches flood your main context window with thousands of lines of noise
- You've heard of `Plan`, `Explore`, and `General`, but aren't sure what files each one is allowed to touch
- Older guides told you to press `Tab` to switch Agents, or didn't explain how to inspect and control background subagents in v2

---

## 🎒 Before You Start

- [ ] Completed [3.1 Plan vs Build](./01-plan-build)
- [ ] Have a multi-directory project ready so you can test `@explore` and parallel subagents on real code

---

## Core Architecture: Built-In Agents in OpenCode v2

OpenCode v2 organizes Agents into three layers: **Primary Agents** you talk to directly, **Subagents** that handle delegated work in isolated child sessions, and **Hidden internal Agents** that run automatically behind the scenes.

### Built-In Visible Agents & Default Permissions

| Agent | Mode | Role & Specialty | Default Permission Boundary (Verified in Source) |
| --- | --- | --- | --- |
| **Build** | `primary` (default) | Full-stack builder: reads/edits code, runs shell commands, delegates subagents | Executes tools per your global/project permissions; `question: allow` |
| **Plan** | `primary` | Read-only architect: analyzes code, clarifies requirements, aligns on a plan before editing | Explicit `edit: deny` on project files and `opencode_api: deny` by default (since `v2.7.0`); only allowed to write under `~/.opencode/plan/*` when you explicitly ask to save a plan, and will not delegate edits to subagents |
| **Explore** | `subagent` | Read-only codebase scout: parallel search across directories, returns concise answers + paths | Allows only `read`, `glob`, `grep`, `execute` (enabled by default since `v2.7.0` for Code Mode `fetch()`, still gated by `webfetch`), `websearch`, and read-only `shell` (asks on `*.env`, allows `*.env.example`); explicit `subagent: deny` (no nested spawning) and zero file writes |
| **General** | `subagent` | Multi-step parallel worker: deep research, independent scoped tasks, parallel work units | General execution capability, with `question: deny` so it doesn't interrupt you directly while the parent coordinates |

::: tip 💡 Why Offloading Search to `@explore` Protects Your Context
If `Build` runs 15 `grep` and `read` calls directly in your main session, tens of thousands of tokens of raw search output stay pinned in your primary context—slowing down responses and burning budget.

When you delegate broad discovery to **`Explore`**, it searches inside a clean child session and returns only the **distilled answer and exact absolute file paths** to your main thread.
:::

::: details 🔧 3 Hidden Internal Agents (Automatic, No Manual Call Needed)
`packages/core/src/plugin/agent.ts` also registers three `hidden: true` internal Agents:

| Agent | Purpose | Default Permissions |
| --- | --- | --- |
| **compaction** | Automatically compresses conversation history near the context limit | Internal compaction |
| **title** | Generates a concise 3–5 word session title from your messages | `* : deny` (text-only) |
| **summary** | Produces a 2–3 sentence PR-style summary of completed changes | `* : deny` (text-only) |
:::

---

## The v2 Leap: Asynchronous Background Subagents & Depth Caps

Instead of blocking the entire session while a child agent runs, OpenCode v2's `subagent` tool runs **asynchronously in the background**:

1. **Non-blocking launch**: Calling `subagent` immediately returns `status: "running"` and a `sessionID`, allowing the primary agent to fan out 2–3 non-overlapping subagents in parallel or keep working with you.
2. **Automatic join & result delivery (always on in `v2.7.0`)**: Subagents wait for their background work to finish before reporting back (mark long-running shells such as dev servers with `persistent: true` to keep them alive afterward), then OpenCode delivers `<background-result kind="subagent">` straight into the parent session—no polling or manual `sleep` needed.
3. **Follow-ups on existing subagents**: The primary agent can send follow-up instructions or course corrections to a running or completed subagent by passing its `sessionID`, preserving all of its accumulated context.
4. **Default nesting depth cap of `2`**: `subagent-depth.ts` enforces `experimental.subagent_depth` (default `2`) to prevent runaway recursive spawning, while `Explore` explicitly forbids spawning subagents at all.

---

<AdInArticle />

## Follow Along: From Single-Thread Chat to Multi-Agent Flow

### Step 1: Check and Switch Your Primary Agent (`Shift+Tab`)

Check the status bar below the prompt input—it defaults to `Build`.

- Press **`Shift+Tab`** (`agent.cycle`) to cycle between `Build` and `Plan`.
- Press **`<leader>a`** (default `Ctrl+X`, then `a`) to open the full Agent list showing Primary Agents, Subagents, and any custom Agents you've defined.

::: warning ⚠️ Keybinding Change from v1
In OpenCode v2, cycling Primary Agents defaults to **`Shift+Tab`** (`agent.cycle`), not plain `Tab`. You can rebind it under `keybinds` in `~/.config/opencode/cli.json`.
:::

### Step 2: Run a Zero-Noise Codebase Audit with `@explore`

Inside any project directory, send:

```text
@explore Trace this project's authentication flow: where requests enter, where tokens are verified, and which files enforce permissions. Return concise findings with exact file paths.
```

**What you should see**: `Explore` runs parallel `glob` / `grep` / `read` calls in an isolated child session and hands back a clean summary with absolute file paths—without modifying any file.

### Step 3: Fan Out Parallel Background Subagents

For multi-angle investigations, ask the primary agent to dispatch non-overlapping subagents at once:

```text
We're about to refactor the billing module. Launch two background subagents in parallel:
1. Use explore to locate every file that calls the payment gateway or verifies webhooks
2. Use explore to map existing billing tests and list uncovered edge cases
Once both report back, combine their findings into a refactoring risk checklist.
```

**What you should see**: Both subagents launch immediately in parallel, appear in the subagent picker, and automatically deliver their results back to the parent session when done.

### Step 4: Navigate or Interrupt Subagent Sessions

OpenCode v2 binds direct arrow keys and picker shortcuts for inspecting running or completed child sessions:

| Shortcut | Command ID | Action |
| --- | --- | --- |
| <kbd>↓</kbd> | `session.child.first` | Toggle the Subagent Picker |
| <kbd>↑</kbd> / <kbd>↓</kbd> (in picker) | `composer.subagent.up` / `down` | Browse between subagents |
| <kbd>Enter</kbd> (in picker) | `composer.subagent.select` | Jump into the selected subagent's live transcript |
| <kbd>Ctrl</kbd>+<kbd>D</kbd> (in picker) | `composer.subagent.interrupt` | Interrupt a stuck or off-track subagent without stopping the parent |
| <kbd>→</kbd> / <kbd>←</kbd> | `session.child.next` / `previous` | Move to the next / previous sibling child session |
| <kbd>↑</kbd> | `session.parent` | Jump straight back to the parent session |

---

## 3 Copy-Paste Real-World Collaboration Recipes

### Recipe 1: Plan-Then-Build Safety Loop for Risky Refactors

1. Press `Shift+Tab` to switch to **Plan**:
   ```text
   I want to add per-route rate limiting to our API. Do not edit any files yet—read the router and middleware, then propose a design, edge cases, and a verification plan.
   ```
2. If you want the agreed design saved to disk, explicitly ask it to write the plan file (`Plan` saves under `~/.opencode/plan/`).
3. Press `Shift+Tab` back to **Build** and say: *"Implement the plan above step by step and run the test suite."*

### Recipe 2: Mix Models Per Subagent (Fast Search + Deep Review)

The `subagent` tool accepts an optional `model` parameter (`providerID/modelID` or `providerID/modelID#variant`). When you explicitly want a fast low-cost model for broad search and a flagship reasoning model for auditing, name them in your prompt:

```text
Launch an explore subagent using opencode/deepseek-v4.1-flash-free to scan all TODOs across the repo;
in parallel, launch a general subagent on our current flagship model to audit src/auth/ for authorization bypass risks.
```

*(Unless you explicitly ask for a different model, subagents inherit your active session model.)*

### Recipe 3: Fresh-Eyes Code Review Subagent

After a long coding session, your main thread is full of implementation bias. Spin up an unbiased subagent that only reads `git diff`:

```text
@general Ignore our earlier discussion. Run git diff and review every change from scratch:
1. Look for null/race bugs, broken invariants, or missed edge cases
2. Flag unrelated edits or missing unit tests
Report only real issues with exact file paths and line numbers.
```

---

## Checkpoint ✅

- [ ] You can switch between `Build` and `Plan` with <kbd>Shift</kbd>+<kbd>Tab</kbd> and inspect all Agents with `<leader>a`
- [ ] You've run a read-only `@explore` lookup without cluttering your primary session
- [ ] You've launched 2 parallel background subagents and navigated between parent/child sessions with <kbd>↓</kbd> / <kbd>Enter</kbd> / <kbd>↑</kbd>
- [ ] You know how to interrupt a single misbehaving subagent with <kbd>Ctrl</kbd>+<kbd>D</kbd> in the picker

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Pressing `Tab` doesn't switch Agents | v2 changed the default Primary Agent cycle shortcut to `Shift+Tab` | Use `Shift+Tab` (or `<leader>a` for the Agent picker) |
| `@build` or `@plan` does nothing | `build` and `plan` are Primary Agents (`mode: primary`), not Subagents | Switch Primary Agents with `Shift+Tab`; use `@` for `explore`, `general`, or custom subagents |
| `Plan` refuses to edit source files | `Plan` enforces `edit: deny` outside `~/.opencode/plan/*` | Switch back to `Build` with `Shift+Tab` once the plan looks good |
| `Explore` refuses to edit files or spawn another subagent | `Explore` is strictly read-only and has `subagent: deny` | Hand edits back to `Build` or delegate scoped write tasks to `@general` |
| Want to stop one runaway subagent without aborting the main session | Canceling in the parent affects the main loop | Press `↓` to open the subagent picker, highlight the child, and press `Ctrl+D` |
| Nested subagent blocked at level 3 | Hit the default `experimental.subagent_depth` limit (`2`) | Fan out flatly in parallel instead, or raise `experimental.subagent_depth` in `opencode.json` if genuinely needed |

---

## Lesson Summary

1. **Primary Agents steer, Subagents parallelize**: Toggle `Build` / `Plan` with `Shift+Tab`, and fan out `Explore` (read-only search) and `General` (multi-step execution) in async background child sessions.
2. **Context isolation is the superpower**: Keep heavy searching and unbiased code review in child sessions so your main context stays sharp and affordable.
3. **Go deeper**: Ready for automated goal-and-reviewer loops? Continue to [3.4 Goal Mode & Background Agents](./04-goal-mode). Want to build custom specialist Agents? See [5.2a Agent Quickstart](../5-advanced/02a-agent-quickstart).

---

## Next Lesson Preview

> Next, we'll use `/init` to generate a high-signal `AGENTS.md` so `Build`, `Plan`, and every Subagent immediately understand your project conventions and architecture.
>
> Next lesson: **[3.3 Project Initialization](./03-init)**.

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations (OpenCode v2.6.7)</strong></summary>

> Baseline version: OpenCode `v2.6.7`

| Feature | File Path | Lines |
| --- | --- | --- |
| Built-in `Build` / `General` / `Explore` and hidden `Compaction` / `Title` / `Summary` definitions & permissions | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/agent.ts#L62-L125) | 62-125 |
| `Plan` Primary Agent read-only enforcement & `~/.opencode/plan` directory | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/plan.ts#L11-L45) | 11-45 |
| `subagent` async background launch, `model` override, and `sessionID` follow-up schema | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/tool/plugin/subagent.ts#L21-L60) | 21-60 |
| Max subagent nesting depth (`experimental.subagent_depth`, default `2`) | [`packages/core/src/session/subagent-depth.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/session/subagent-depth.ts#L7-L23) | 7-23 |
| TUI Agent switching (`shift+tab` / `<leader>a`) and subagent picker/interrupt keybinds | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/tui/src/config/keybind.ts#L140-L180) / [`L251-L254`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/tui/src/config/keybind.ts#L251-L254) | 140-180, 251-254 |

</details>
