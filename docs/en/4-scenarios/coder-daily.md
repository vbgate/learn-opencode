---
title: "B1 Everyday Engineering Workflow: Reading Code, Shipping Features & Fixing Bugs"
subtitle: "From @explore onboarding to Plan → Build → test gates → independent diff review"
course: "OpenCode Practical Course"
stage: "Stage 4"
lesson: "B1"
duration: "25 minutes"
practice: "25 minutes"
level: "Advanced"
description: "Master a reliable OpenCode v2 daily coding workflow: onboard fast with @explore, align architecture in Plan mode (Shift+Tab), ship features in verified small steps, fix bugs repro-first, and run unbiased @general git diff reviews."
tags:
  - "Development Workflow"
  - "Bug Fixing"
  - "Subagents"
  - "Engineering"
prerequisite:
  - "3.1 Plan vs Build"
  - "3.2 Understanding Agents"
---

# B1 Everyday Engineering Workflow

> 💡 **TL;DR**: Don't dump vague tickets into one giant chat—run **`@explore` discovery → `Plan` alignment → `Build` small verified steps → `/undo` snapshot safety net → fresh `@general` `git diff` review** to turn daily coding into a fast, reversible engineering loop.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/4-scenarios/coder-daily-notes.mini.webp"
     alt="B1 Developer Daily Notes"
     data-zoom-src="/images/4-scenarios/coder-daily-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## What You'll Be Able to Do

- Onboard onto an unfamiliar repo in 10 minutes with `@explore` without polluting your primary context window
- Use `Shift+Tab` to separate read-only architecture alignment (`Plan`) from small-step implementation (`Build`)
- Fix production bugs reliably with a **Repro-First loop** (failing test → minimal fix → green regression suite)
- Combine `@path#start-end`, Shell mode (`!`), `/undo` file snapshots, and unbiased `@general` diff reviews

---

## 🎒 Before You Start

- [ ] Completed [3.1 Plan vs Build](../3-workflow/01-plan-build) and [3.2 Understanding Agents & Background Subagents](../3-workflow/02-agents)
- [ ] Have a Git-initialized repository ready (`/undo` file rollback relies on Git and default `snapshots: true`)

---

## The OpenCode v2 Daily Engineering Loop

```text
1. @explore codebase map (isolated child context)
        ↓
2. Plan architecture & test criteria (Shift+Tab, read-only)
        ↓
3. Build in small verified steps (Shift+Tab, /undo anytime)
        ↓
4. Fresh @general subagent reviews git diff (zero confirmation bias)
```

### Daily High-Frequency Controls (Verified in `v2.6.7`)

| Action | How to Trigger | Engineering Purpose |
| --- | --- | --- |
| Pin exact code ranges | `@src/auth.ts#40-85` | Feed exact lines directly without manual copy-paste |
| Switch Primary Agent | <kbd>Shift</kbd>+<kbd>Tab</kbd> (`agent.cycle`) | Toggle between read-only `Plan` and executable `Build` |
| Parallel discovery / review | `@explore ...` / `@general ...` | Keep heavy searches and unbiased reviews in background child sessions (`↓` picker, `Ctrl+D` interrupt) |
| Run shell commands into context | Press `!` on empty input | Run `npm test` or `git diff --stat` and hand real output to the model |
| Instant rollback | `/undo` / `/redo` | Rewind both chat state and edited files to the previous user turn (requires Git & `snapshots` enabled) |

---

## Playbook 1: Onboard onto an Unfamiliar Repo in 10 Minutes

Avoid asking *"explain this whole repo"* in your main session—dozens of raw file reads will bloat your context permanently. Delegate broad mapping to **`@explore`** first, then inspect only the files you're actually modifying:

```text
@explore Map this repository's core architecture and return concise findings with exact paths:
1. Entrypoints, router registration, and configuration loading
2. Database and external API integration layer
3. Local dev, build, and test commands (verify from package.json / Makefile)
```

Then zoom into the exact flow you're touching:

```text
@src/services/order.ts @src/routes/order.ts
Trace the end-to-end "create order → reserve inventory → webhook callback" path and flag where transactions or idempotency keys are enforced.
```

---

<AdInArticle />

## Playbook 2: Ship a Feature (Lock Boundaries in `Plan`, Build Incrementally)

### Step 1: Switch to `Plan` (`Shift+Tab`) and Align Before Editing

```text
Feature: send a welcome email asynchronously after user signup—email failures must never block signup.
Do not edit any files yet. Inspect our auth and queue modules, then propose:
1. Exact files to modify or create
2. How this fits existing error handling, config loading, and logging conventions
3. Unit tests needed to prove both happy-path delivery and graceful degradation on failure
```

Resolve ambiguities (SMTP config reuse, retry policy, logging level) while still read-only.

### Step 2: Switch to `Build` (`Shift+Tab`) and Ship Verified Steps

For changes spanning 3+ files, split foundation work from wiring:

```text
Implement the agreed plan in two steps:
Step 1: Create src/services/email.ts and src/services/email.test.ts (mock SMTP transport; cover success, timeout, and missing config). Run the test file and stop to report once green.
```

Once Step 1 is green, wire it in:

```text
Step 2: Wire async email dispatch into the success path of register() in @src/controllers/auth.ts so delivery errors log a warning without failing the 201 response. Add an integration test and run the full test suite.
```

::: tip 💡 Don't Patch on Top of a Bad Turn—Use `/undo`
If an edit drifts off-spec or pulls in an unwanted dependency, don't spend 4 turns arguing over the broken diff. Run **`/undo`** to roll back both the conversation and file patches cleanly, tighten your constraint, and re-run once.
:::

---

## Playbook 3: Repro-First Bug Fixing (Never Guess-Patch)

The fastest way to break production is pasting half an error and accepting a speculative fix. Always run a **Repro-First** sequence:

### Step 1: Give Real Evidence & Rank Root Causes in `Plan`

Use `!` to capture live command/test output into the chat, then ask `Plan` to rank hypotheses:

```text
Bug report: after login succeeds, the UI stays stuck on a loading spinner until a manual page refresh.
Files: @src/hooks/useAuth.ts @src/api/session.ts
Repro: login returns HTTP 200 and immediately triggers a route transition.

Do not edit yet—rank the top 2–3 root-cause hypotheses with exact line references and how to verify each.
```

### Step 2: Switch to `Build`, Write a Failing Repro Test First, Then Fix

```text
For hypothesis #1 (unmounted state / missed isLoading reset on redirect):
1. Add a test in @src/hooks/useAuth.test.ts that reliably reproduces the bug and run it to confirm it fails (red)
2. Apply the smallest targeted fix without refactoring unrelated code
3. Re-run this test and the full suite to confirm everything passes (green)
```

Watching a test go **red → green** proves you fixed the actual root cause and permanently prevents regressions.

---

## Playbook 4: Fresh-Eyes `git diff` Review Before Committing

After 15 turns of implementing a feature, your primary thread is biased toward its own code. Launch an independent `@general` subagent with zero prior context:

```text
@general Ignore our earlier discussion. Run git diff and audit every change from scratch:
1. Check for null/race bugs, unhandled promise rejections, resource leaks, and auth bypasses
2. Flag broken public signatures, unnecessary dependencies, or missing tests
3. Report only real defects grouped by Severity/Suggestion with exact file paths and line numbers
```

---

## When to Level Up to `/goal` or `Git Worktree`

- **Well-defined multi-step ticket with automated test criteria**: Use [3.4 Goal Mode & Background Agents](../3-workflow/04-goal-mode) so an independent Reviewer verifies completion end-to-end.
- **Two independent tasks at once (e.g., hotfix + feature)**: Avoid `git stash` juggling—spin up isolated branches with [5.25 Git Worktree](../5-advanced/25-git-worktree).

---

## Checkpoint ✅

- [ ] Mapped an unfamiliar repo using `@explore` without bloating your primary session
- [ ] Completed a `Plan` → `Build` → test-gate feature cycle with `Shift+Tab`
- [ ] Fixed a bug using a red → green reproduction test
- [ ] Audited your own `git diff` with an independent `@general` subagent before committing

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| AI edits 8 files immediately on a vague prompt | Prompted directly in `Build` mode | Switch to `Plan` (`Shift+Tab`) first to agree on scope |
| `/undo` rewinds chat but leaves files unchanged | Not a Git repo, or `"snapshots": false` in `opencode.json` | Initialize Git and keep `snapshots` enabled |
| Fixing one bug introduces two regressions | Speculative fix + drive-by refactors without a repro test | Require a failing repro test first and constrain edits to the minimal fix |
| Responses degrade after 30 turns | Main context filled with raw search/log dumps | Offload search to `@explore`; start a fresh `/new` session per ticket (or `/compact`) |

---

## Next Lesson Preview

> Next in **B2 Refactoring & Testing**, learn how to wrap legacy code in characterization tests first, refactor safely in small verified steps, and systematically cover edge cases.
>
> Next lesson: **[B2 Refactoring & Testing](./coder-refactor)**.
