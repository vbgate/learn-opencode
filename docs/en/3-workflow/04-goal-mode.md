---
title: "Goal Mode (/goal) & Background Subagents | OpenCode Tutorial"
subtitle: "Drive complex tasks autonomously in OpenCode v2 with parallel subagents and evidence-based verification"
course: "OpenCode Practical Course"
stage: "Stage 3"
lesson: "3.4"
duration: "24 minutes"
practice: "25 minutes"
level: "Intermediate"
description: "Learn OpenCode v2 autonomous workflows: master /goal mode, 5 Reviewer verdicts, 6 safety guardrails, two-level background subagents, and shell timeout handoff."
tags:
  - "goal"
  - "Goal Mode"
  - "Subagent"
  - "Background Concurrency"
  - "Shell Auto-Background"
  - "OpenCode v2"
prerequisite:
  - "3.1 Plan vs Build"
  - "3.2 Understanding Agents"
  - "3.3 Project Initialization"
---

# Goal-Driven Execution & Background Concurrency: `/goal` and Background Subagents

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/3-workflow/goal-mode-notes.mini.webp"
     alt="Goal Mode and Background Concurrency Study Notes"
     data-zoom-src="/images/3-workflow/goal-mode-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

> 💡 **In one sentence**: In OpenCode v2, `/goal` tracks progress and verifies completion, background Subagents split and run work in parallel, and timed-out shells automatically move to the background so long builds and tests finish uninterrupted—turning AI from a reactive one-step-at-a-time assistant into an autonomous execution loop.

Whenever you refactor a module spanning 10 files, do you end up playing "project supervisor"? The AI edits the first 3 files and stops to ask if it should keep going; you ask it to run the full test suite, and the command gets killed at the 2-minute mark; you want it to trace call sites, edit files, and add unit tests simultaneously, yet everything queues up one step at a time.

**`/goal` Mode**, **Concurrent Background Subagents by Default**, and **Automatic Shell Backgrounding on Timeout** are the three core capabilities built into OpenCode v2 (source-verified against `v2.6.3`) to solve long-running, multi-step engineering workflows. Hand over a single clear objective, and OpenCode can split work across parallel subagents, wait cleanly for slow test suites to finish, and let an independent Reviewer check real terminal output round after round until everything passes:

```text
/goal Consolidate scattered date-formatting helpers under src/utils/ into src/lib/date.ts, update all imports across the project, add unit tests covering timezones and invalid inputs, and ensure pnpm typecheck && pnpm test pass completely
```

In this lesson, you'll learn how these three pieces fit together under the hood, how to monitor and control them safely, and how to run an end-to-end refactor, test, and verification loop yourself.

---

## What You'll Learn

- Understand how `/goal`, concurrent background Subagents, and timed-out shell handoff form OpenCode v2's autonomous execution loop
- Master `/goal <objective> | pause | resume | clear` to manage goal lifecycles, and inspect or take over anytime in both TUI and Desktop
- Understand the independent Reviewer's evidence-only rule, its 5 verdicts (`done` / `continue` / `blocked` / `paused` / `wait`), and the 6 built-in safety guardrails
- Split parallel background Subagent workloads cleanly to speed up execution without agents overwriting each other's files
- Get a firm grip on the foreground shell auto-background timeout (`120` seconds by default, 10 minutes at most), the real semantics of `timeout: 0`, manual backgrounding with `Ctrl+B`, and how to watch live logs and stop commands in the Desktop activity chip
- Recognize tasks where you should never enable `/goal`, and apply 6 practical techniques to keep token costs under control

---

## Your Current Challenges

- On complex tasks involving multi-file edits, test runs, and iterative bug fixes, you have to sit by the terminal repeatedly typing "continue" or "fix the error and run it again"
- Dispatching a subagent to explore the codebase freezes the main conversation until it finishes
- Full test suites, builds, or Docker images often run past 2 minutes and get forcibly killed, wasting progress
- You want to let AI run multiple rounds autonomously, but worry about infinite loops burning through your API budget overnight—or resuming edits unexpectedly after a machine restart

---

## When to Use This

- **When you need**: To hand off a medium-to-large task with **clear boundaries and objective verification commands**—such as module refactors, test coverage expansion, bulk API migrations, or clearing a backlog of type errors
- **And you don't want**: To nudge the assistant manually after every small step or let slow builds stall your conversation

---

## 🎒 Before You Start

- [ ] Upgraded to OpenCode `v2.3.1` or later—`v2.6.3+` recommended (the Desktop `/goal` floating chip requires `v2.4.0+`; see [1.5 Auto Update](/en/1-start/05-update))
- [ ] Completed [3.1 Plan vs Build](/en/3-workflow/01-plan-build), [3.2 Understanding Agents](/en/3-workflow/02-agents), and [3.3 Project Initialization](/en/3-workflow/03-init)
- [ ] Have a Git-tracked project repository handy so you can inspect diffs or roll back cleanly after the walkthrough

First, verify your installed OpenCode version:

```bash
# Confirm you are running v2.6.3 or later
opencode --version
```

**You should see**: `2.6.3` (or higher).

---

## Core Architecture: OpenCode v2's Autonomous "Iron Triangle"

In OpenCode v1, execution followed a synchronous single-turn model: the model stopped after every reply, invoking a subagent blocked the main thread, and any command running past 2 minutes was killed outright. Getting through a 15-minute engineering task meant constantly keeping the loop alive by hand.

OpenCode v2 replaces that execution engine with an **event-driven + background jobs + idle-hook** architecture, where three tightly integrated capabilities form an autonomous "iron triangle":

```text
                            ┌────────────────────────────────────────────────────────────────────┐
                            │ 1. /goal Mode (introduced in v2.2.1)                               │
                            │ Hooks into experimental.idle before the session goes idle          │
                            │ → Independent Reviewer decides by evidence: continue / wait / done │
                            └────────────────────────────────────────────────────────────────────┘
                                                               │
  Waits for direct child tasks instead of judging on nothing ↙   ↘ May pick "wait" when a background shell is running
                                                               │
                                       ┌───────────────────────┬──────────────────────────────────┐
                                       ▼                                                          ▼
          ┌────────────────────────────────────────────────────────┐   ┌────────────────────────────────────────────────────┐
          │ 2. Background Subagents (default in v2.3.0)            │   │ 3. Auto-Background on Timeout (default in v2.3.1)  │
          │ · Returns sessionID at once; main session never blocks │   │ · Default 120s wait, 10 min cap, then background   │
          │ · Dispatch several subagents in parallel               │   │ · Or press Ctrl+B anytime to background early      │
          │ · Wakes parent via <background-result> when idle       │   │ · Reports result via <background-result> when done │
          └────────────────────────────────────────────────────────┘   └────────────────────────────────────────────────────┘
```

These three pieces mesh seamlessly thanks to a unified wake-up mechanism in the session engine:

1. **Non-blocking dispatch**: When the primary agent invokes `subagent`, it receives the child `sessionID` immediately. Likewise, a foreground `shell` command that runs past its wait limit (`120` seconds by default, 10 minutes at most)—or that you background with `Ctrl+B`—also moves to the background. The primary agent can then carry on with tasks that don't depend on it, or simply end its turn if nothing else is left to do.
2. **Automatic result delivery**: Whenever a subagent goes idle or a background shell exits, OpenCode wraps the outcome into a `<background-result ...>` message, delivers it to the parent session's inbox, and automatically wakes the parent session to continue.
3. **Idle-time Reviewer verification**: Just before the primary session goes completely idle, the runner triggers the `experimental.idle` hook and passes control to the `/goal` plugin. `/goal` first checks whether any direct background subagents, scripts, or media tasks are still running: if so, it yields silently without wasting a Reviewer call. Once every pending result comes back, it invokes the independent Reviewer to judge completion strictly from concrete evidence.

::: info 🤔 What Are Stop-hooks and `<background-result>`?
- **Stop-hook (idle interception hook)**: Think of `/goal` as a quality inspector stationed next to the clock-out machine. Every time the AI thinks "I'm done, heading home," it has to pass inspection first: if everything checks out, it is let through; if anything is missing, the inspector issues a rework slip and sends the AI back to keep working.
- **`<background-result>` (background completion notice)**: A structured system message (`kind="subagent"` or `kind="shell"`) that OpenCode generates automatically once a background subagent or shell finishes. It is delivered straight into the main session to wake the AI, so the primary agent never has to sit on `sleep` waiting for it.
:::

---

## 1. Deep Dive into `/goal`: An Evidence-Only Autonomous Engine

### What Is `/goal`?

**`/goal`** is OpenCode's built-in goal-driven plugin (plugin ID `opencode.goal`, introduced in `v2.2.1`). It binds an explicit objective to the current session, invokes an independent Reviewer against real tool outputs before each turn ends, and keeps driving the agent forward until the goal is verified by evidence, blocked on human input, or paused automatically by a safety guardrail.

Keep four easily overlooked baseline behaviors in mind:

- **Strictly scoped to the current session**: Goals are persisted per `session:<sessionID>`. **Neither child subagent sessions nor forked sessions inherit the parent's `/goal`**, preventing subagents from trapping themselves in autonomous loops.
- **Straight and curly quotes both work**: `/goal "Fix all type errors"`, `/goal “Fix all type errors”`, and `/goal Fix all type errors` behave identically—the system strips matching outer quotes automatically.
- **Automatic session title**: On a brand-new session without a custom title, `/goal` automatically sets the session title from the first `60` characters of your objective.
- **Full attachment support**: You can include `@file` mentions, `@agent` targets, or Skills in a `/goal` message just like a normal prompt. When sent without attachments, the timeline displays a single compact `Goal: ...` notice (up to `120` characters) instead of cluttering chat with the internal kickoff prompt.

### Complete `/goal` Command Syntax

| Command | Purpose | Behavior Details |
| --- | --- | --- |
| `/goal <objective>` | Start a new goal (replaces any existing goal in this session) | Max length `4,000` characters; initializes `rounds = 0`, `maxRounds = 50`, and dispatches the kickoff prompt so the agent starts immediately |
| `/goal` | Inspect the current goal state | With no arguments, reports current status (`Goal active` / `Goal paused` / `Goal achieved`), objective text, last verdict reason, and usage hints |
| `/goal pause` | Pause an active goal | Immediately transitions state to `paused` (reason: `Paused by the user`); **user commands take top priority** and override an in-flight Reviewer evaluation |
| `/goal resume` | Resume a paused goal | Reactivates the goal, rebinds it to the current server process, **resets the round counter to `1` (granting a fresh 50-round budget)**, and prompts the agent to continue |
| `/goal clear` | Permanently clear the session's goal | Deletes the persisted goal record; both the TUI footer indicator and Desktop chip disappear immediately |

> Subcommands `pause`, `resume`, and `clear` are case-insensitive—`/goal PAUSE` works identically.

### Independent Reviewer Verification & the 5 Verdict States

Whenever the primary session finishes a round and is about to go idle—with no direct background subagents, image/video generation jobs, or Code Mode scripts still running—the `/goal` plugin issues a separate evaluation call (`ctx.session.generate`) that temporarily switches the model into Reviewer mode:

1. **Zero side effects**: The opening line of the Reviewer prompt sets a hard boundary—stop acting as an assistant, do no work, invoke no tools, and emit only a single-line JSON verdict.
2. **Evidence only—never trust verbal claims**: No matter how confidently the assistant summarizes its work ("I've fixed everything and tests should pass"), the Reviewer is explicitly instructed to **trust only tool results, command outputs, and file contents actually visible in the conversation**. Without concrete proof, the task is not done.
3. **Prompt-injection isolation**: Your `/goal` objective is escaped and wrapped in `<untrusted_objective>...</untrusted_objective>` tags. The Reviewer treats both the transcript and the objective as untrusted data to inspect, ignoring any embedded text trying to coax it into returning `done`.
4. **Auto-compaction and retry on context overflow**: If a long session causes the Reviewer request to hit `context-overflow`, the plugin automatically triggers session compaction (`ctx.session.compact`) and re-evaluates (at most once per round; if it still overflows afterward, the goal pauses safely).
5. **Prompt cache survives compaction**: Once history has been compacted, the original objective may no longer be in the current window. Before the next step starts, `/goal` inspects the post-compaction context and, if the objective is missing, adds a `<system-update>` goal reminder. Since `v2.6.3` that reminder is a **persistent message written into history**—it is added only once after compaction and stays in a fixed position from then on. Every subsequent step, Reviewer evaluation, and further compaction sees the same prefix, so the cache breakpoint stops sliding forward with each step and you are no longer billed for uncached input on every round.

The Reviewer must return exactly one of **5 verdicts**:

| Verdict (`verdict`) | When It Triggers | What OpenCode Does Next | Resulting Goal State |
| --- | --- | --- | --- |
| **`done`** | Concrete evidence in the conversation confirms the **entire objective** is satisfied (when in doubt, `done` is forbidden—must return `continue`) | Ends the autonomous loop and records verification evidence in `reason` | `complete` (achieved) |
| **`continue`** | Work remains incomplete, errors remain unfixed, or verification evidence is missing; includes `reason` and optional `next_step` | Advances the round counter to `rounds + 1`; once stall detection passes, injects a **continuation message hidden from the timeline** so the agent carries on with `next_step` | Remains `active` |
| **`blocked`** | Progress requires a human decision, secret/credential, manual action, or the goal is objectively impossible (slow progress alone is not blocked) | Stops auto-continuation and records why human input is needed in `reason` | `paused` |
| **`paused`** | Your latest user message explicitly asked to stop, pause, or abandon the goal | Respects your intent and halts the loop | `paused` |
| **`wait`** | **Available only when the current session itself has a running background shell**, and the goal truly depends on its result (explicitly forbidden from waiting on persistent services like dev servers) | Does not advance rounds or change state; waits for that shell to exit and deliver `<background-result>` before re-evaluating | Remains `active` |

::: tip 💡 Why Don't You See the Automatic "Please Continue" Prompts in Chat?
Continuation messages are sent as `synthetic` messages that deliberately omit `description`, keeping the conversation timeline clean instead of flooding it with boilerplate nudges. To see what `/goal` is doing and read the Reviewer's latest note, check the TUI footer indicator or the Desktop chip above the composer.
:::

::: info 🤔 Waiting on CI, a PR, or a Slack Reply Instead of Your Own Command?
The `wait` verdict only recognizes background shells owned by the current session. To wait on external events (GitHub PR check results, Actions runs, Slack thread replies, MCP events), use the `console_watch.watch` tool: when the event changes, it wakes the session with the update and the `/goal` loop carries on.

`v2.6.3` spells out two rules in the tool description:

- **Watching the same target again updates the existing watch instead of creating a new one.** Calling `watch` on the same target updates the existing watch, returns its ID, and renews its expiry.
- **`unattended: true` takes effect immediately.** Passing `unattended: true` to an existing watch applies it right away, and it stays on that watch. Later calls that omit it or pass `false` cannot clear the setting. `unattended` is meant for unattended, routing-style sessions: its updates are not subject to the "at most 20 wake-ups after the user's last prompt" limit, but are still capped at 5 per 10 minutes.

`console_watch.*` appears only when three conditions are met at once: you are connected to OpenCode Console, the configuration delivered by Console says event watching is enabled for the workspace, and the `console_watches` flag is on.
:::

### 6 Safety Guardrails: Autonomous Without Running Wild

Handing a task to an autonomous loop naturally raises two fears: "What if it gets stuck in an infinite loop and burns through my quota?" and "What if it silently resumes modifying code after a reboot?" OpenCode hard-codes 6 guardrails directly in `packages/core/src/plugin/goal.ts`:

| Guardrail | Source Constant / Rule | Consequence & Protection Intent |
| --- | --- | --- |
| **1. Objective length cap** | `MAX_OBJECTIVE = 4_000` chars | Immediately rejects oversized `/goal` objectives so massive prompts don't bloat context |
| **2. Maximum continuation rounds** | `MAX_ROUNDS = 50` rounds | Caps any single cycle at `50` automatic continuations before pausing (`Reached the limit of 50 rounds`); once you verify it's on track, `/goal resume` starts a fresh budget |
| **3. Consecutive stall detection** | `MAX_STALLS = 3` rounds | The stall counter increments whenever either "the Reviewer's `reason` (ignoring case and extra whitespace) is identical to the previous round's" **or** "a look back through the history finds neither a tool call nor a completed compaction since the last kickoff/continuation (`round()` returns `progress` as `false`)" holds; any real progress resets it to zero; `3` consecutive rounds of spinning in place trigger an immediate auto-pause (`Not making progress: ...`) |
| **4. Background wait watchdog** | `WAIT_LIMIT = 30 minutes` | Starts a 30-minute countdown whenever an `active` goal sits idle waiting on background work; pauses automatically if a hung subagent or stuck command leaves the entire session tree inactive for 30 minutes. Conversely, any active step in any descendant subagent refreshes the timer up the parent chain—so legitimately working long subagents are never killed prematurely |
| **5. Auto-pause across server restarts** | Unique `boot` UUID generated per startup | When the server shuts down, an active goal stays marked `active` in storage, but on startup scan and idle hooks any goal whose `goal.boot !== current process boot` is immediately paused (`The server restarted while the goal was active`) so it never resumes unattended until you explicitly run `/goal resume` |
| **6. Instant pause on interruption or error** | Watches execution & evaluation outcomes | Manually interrupting execution (`Esc` / Stop button), hitting a session execution error, or receiving two consecutive invalid JSON responses / exceptions from the Reviewer pauses the goal immediately |

### Status & Controls in TUI and Desktop

Both TUI and Desktop stay synchronized in real time over the unified `opencode.goal` RPC (`get` and `changed` events). Pause a goal in TUI, and the Desktop chip updates its state instantly.

#### Viewing & Controlling Goals in TUI

On the right side of the prompt footer—right next to the background activity counts—TUI renders the live goal indicator:

```text
↓ 2 subagents · 1 shell · ◎ goal · 38.4k (19%) · $0.42 · 81% cache · $0.12 sub        ctrl+p commands
                          ▲
            Click here to open the Goal dialog
```

The `v2.6.3` footer adds two segments after context and cost: `81% cache` is the Prompt Cache hit rate for the most recent step, and `$0.12 sub` is subagent spend (the total cost of the session tree minus the current session's own share). When the terminal is too narrow, these two segments collapse first, followed by context and cost.

Three visual states tell you everything at a glance:

- **`◎ goal`** (muted neutral): Goal is active
- **`◎ goal paused`** (warning): Goal is paused (click to inspect the pause reason)
- **`◎ goal met`** (green): Goal verified and achieved

Clicking `◎ goal ...` opens the **Goal Dialog**, showing the full objective text, status (`Active` / `Paused` / `Met`), and the latest `reason`, with full keyboard control:

| Shortcut | Action |
| --- | --- |
| `p` | Pause the goal (available when `Active`) |
| `r` | Resume the goal (available when `Paused`) |
| `x` | Clear the goal and close the dialog |
| `↑` / `↓` or `k` / `j` | Scroll long objectives (also supports `PageUp` / `PageDown`, `Home` / `End`) |
| `Esc` | Close the dialog |

#### Viewing & Controlling Goals in OpenCode Desktop

Desktop's built-in Goal plugin places a dedicated chip in the row above the composer, side by side with the background activity chip and positioned after it and the to-do chip:

```text
┌───────────────────────────┐  ┌─────────────────────┐
│ ● 2 subagents · 1 shell   │  │ ◎ Following goal    │  ← Chip row above the composer
└───────────────────────────┘  └─────────────────────┘
┌────────────────────────────────────────────────────────────────────────┐
│ > Send a message anytime to steer, or type /goal pause to pause...     │
└────────────────────────────────────────────────────────────────────────┘
```

- **Three chip states**: `Following goal` (active, accented icon), `Goal paused` (warning), and `Goal reached` (green).
- **Click the chip to open the popover**: Displays the complete objective, current status (`Active` / `Paused` / `Finished`), the Reviewer's latest note or pause reason, and contextual action buttons at the bottom:
  - Active: **Pause** and red **Clear**
  - Paused: **Resume** and red **Clear**
  - Reached: **Dismiss** only (since the goal is already finished and doesn't need stopping)
- **Built-in anti-double-submit protection**: Action buttons disable while a command is in flight (protected by a 15-second command timeout), and switching away and back to the session renders the cached state flicker-free while refreshing in the background.

---

## 2. Concurrent Background Subagents (Default Since `v2.3.0`): Run a Parallel Specialist Team

In [3.2 Understanding Agents](/en/3-workflow/02-agents), you met the two built-in subagents: `Explore` (read-only codebase search) and `General` (general-purpose multi-step execution). Starting with `v2.3.0`, OpenCode switched all subagents to run **concurrently in the background by default—always**.

### How Background Subagents Work

When the primary agent calls the `subagent` tool, four things happen under the hood:

1. **Instant return, zero main-thread blocking**: OpenCode spawns a child session with isolated context as a background job (`background: true`) and immediately returns `{ sessionID, status: "running" }` to the primary agent.
2. **No sleeping or polling**: The tool explicitly instructs the primary agent not to `sleep` or poll for progress—instead, it should continue non-overlapping work, launch additional parallel subagents, or end its turn cleanly if nothing else is actionable.
3. **Automatic report & wake on idle**: When a subagent finishes its turn and goes idle (or fails/is cancelled), `SubagentReport` extracts its final assistant reply, wraps it in `<background-result kind="subagent" sessionID="..." state="completed" description="...">`, injects it into the parent session, and wakes the primary agent automatically.
4. **Follow-up reports when background work lingers**: If a subagent finishes replying while its own background shell commands are still running, the report arrives with `state="running"` and a `Background work still running:` summary appended; once those shells exit, the subagent wakes again to process them and delivers a follow-up report to the parent.

Two more practical capabilities worth knowing:

- **Follow-up instructions anytime**: By passing a previously returned `sessionID` back to the `subagent` tool, the primary agent can send follow-up instructions to a **finished or still-running** subagent (a follow-up to a running subagent joins its active run) and can even switch its Agent type or model along the way.
- **Nesting depth guardrail**: Since `v2.6.3`, `experimental.subagent_depth` defaults to `2`, so two levels—primary session → subagent → grandchild subagent—work out of the box, and the built-in `general` subagent can spawn subagents of its own (`explore` is read-only and still may not spawn any). Grandchild subagents cannot delegate any further. If you need three levels or more, raise it in `opencode.json`:

```jsonc title="opencode.json"
{
  "experimental": {
    "subagent_depth": 3   // Allow three nested levels: primary session → subagent → grandchild subagent → great-grandchild subagent (default: 2)
  }
}
```

### Inspecting and Stopping Background Subagents in TUI & Desktop

With two or three subagents running concurrently, you never have to guess what they're doing—jump into live transcripts or stop an individual subagent anytime:

| Client | Where to See Active Count | How to Inspect Live Output | How to Stop a Specific Subagent |
| --- | --- | --- | --- |
| **TUI** | Status line below the prompt, e.g. `↓ 2 subagents · 1 shell` | Press `↓` (Down arrow) to open the bottom panel's **Subagents** tab, select an entry with `↑`/`↓`, and press `Enter` to drill into the child session (`Ctrl+A` toggles between active and historical subagents; `←`/`→` switches between the `Subagents` and `Shell` tabs). The right side of each row shows that subagent's spend, and nested grandchild subagents are indented with tree prefixes | Select the subagent in the **Subagents** tab and press `Ctrl+D` to stop it along with all of its background tasks |
| **Desktop** | **Activity chip** above the composer (e.g., `2 subagents`) | Click the chip to expand the list; each row shows the subagent's type, a task summary, and its live elapsed time, and can display the name and variant of the model in use; click a row to jump straight into that child session | Hover the row and the elapsed time on the right is replaced by a **Stop** button: click once and it turns into a red **Stop?**, click a second time to actually stop it. With the row selected by keyboard, `Delete` / `Backspace` follow the same two steps; press `Esc` or move the mouse away to cancel |

### Key Discipline: Splitting Parallel Tasks Without File Conflicts

The biggest win of background concurrency is speed; the easiest trap is letting **two subagents edit the same file at the same time**, causing one edit to clobber the other or triggering repeated `edit` mismatch rework.

Remember one golden rule: **Parallelize read-only tasks freely; enforce strict Disjoint Write Ownership for all write tasks.**

| Task Combination | Safe to Parallelize? | Why & Best Practice |
| --- | --- | --- |
| Dispatch 3 `@explore` subagents to map routing, auth, and DB schemas simultaneously | ✅ **Highly recommended** | Pure read-only exploration—zero write conflict and maximum speedup |
| Subagent A edits only `src/auth/**`, Subagent B edits only `src/billing/**` | ✅ **Safe** | Disjoint directory boundaries; explicitly instruct each agent to stay inside its directory and leave shared type files untouched |
| Primary agent updates production code while a subagent writes `*.test.ts` for an already stable module | ✅ **Safe** | Source files and unrelated module test files never overlap |
| Two subagents concurrently adding exports or dependencies to `src/index.ts` or `package.json` | ❌ **High conflict risk** | Concurrent writes to one file overwrite each other; let the primary agent reconcile shared barrel/manifest files at the end |
| One subagent refactors a function signature while another updates its callers | ❌ **Prone to rework** | Hard sequential dependency; have the primary agent finalize the new signature first, then fan out caller migrations by directory |

When instructing OpenCode to fan out parallel work, spelling out explicit file ownership right in your prompt or `/goal` saves the most headaches:

```text
First dispatch 2 @explore subagents in parallel to locate all date-handling helpers and map the existing test setup.
Once exploration completes, have the main session create src/lib/date.ts and finalize its exported signatures,
then dispatch background subagents by directory to migrate src/orders/ and src/reports/ in parallel.
Each subagent must edit only its assigned directory; the main session will update shared entry-point exports at the end.
```

::: tip 💡 What If Two Major Features Genuinely Need to Edit the Same Core Files?
Don't force parallel edits inside a single working tree. Spin up separate working directories with **Git Worktree** so each session operates in complete branch-level isolation. See [5.25 Git Worktree](/en/5-advanced/25-git-worktree).
:::

---

## 3. Timed-Out Shells Auto-Background (Default Since `v2.3.1`): Never Lose a Slow Build Again

Full frontend bundles, Rust compilations, E2E test suites, and large monorepo test runs routinely take 3 to 5 minutes.

In earlier versions, any foreground shell command exceeding `120` seconds was forcibly killed (`SIGKILL`), leaving the AI to retry from scratch. Introduced as an experimental flag in `v2.3.0` and **enabled by default in `v2.3.1`**, OpenCode completely redesigned timeout handling:

### 1. Auto-Background Instead of Force-Killing, With Streaming Log Capture

In `packages/core/src/tool/plugin/shell.ts`, foreground commands wait **`DEFAULT_TIMEOUT_MS = 120,000` ms (120 seconds) by default**, with a hard cap of **`MAX_TIMEOUT_MS = 600,000` ms (10 minutes)**: however large a `timeout` you pass, it is clamped to 10 minutes. When a foreground command is still running at its wait limit:

1. **The process keeps running**: Rather than sending a kill signal, OpenCode calls `jobs.background()` to promote it into a background job and clears the underlying execution timeout.
2. **The conversation unblocks immediately**: The tool returns the `shellID`, `pid`, and `fullOutputPath` (where complete output streams to disk) along with an explicit instruction to the model: "The command is still running in the background—**do not launch a duplicate copy or poll the output file**; work on non-overlapping tasks or end your turn, and you will be notified when it completes."
3. **Automatic delivery on exit**: Once the command exits, OpenCode captures its exit code (or terminating signal) and a trimmed summary preserving both head and tail (while keeping the full log at `fullOutputPath`), then delivers `<background-result kind="shell" ...>` back to the session to wake the AI.

### 2. Understand the True Semantics of `timeout: 0` (Key `v2.3.1` Change)

Many developers assume `timeout: 0` always means "never time out." In OpenCode `v2.3.1+`, **foreground commands and explicit background commands treat `timeout` completely differently**:

| Invocation Mode | `timeout` Value | Actual Behavior |
| --- | --- | --- |
| **Plain foreground command** (`background: true` not set) | Omitted, or `0` | Falls back to the default **`120` seconds**; if still running at 120s, **moves to the background automatically** and runs until natural exit (preventing infinite foreground hangs) |
| **Plain foreground command** | Positive integer (e.g., `30000`) | Waits `30` seconds in the foreground; if still running when time is up, **moves to the background automatically** |
| **Plain foreground command** | Greater than `600000` (10 minutes) | Clamped to the **`10`-minute** cap; moves to the background automatically when that is reached too |
| **Explicit background command** (`background: true`) | Omitted, or `0` | Returns immediately; runs in the background with **no timeout limit** until exit |
| **Explicit background command** (`background: true`) | Positive integer (e.g., `60000`) | Returns immediately, but beware: **the background command is forcibly stopped once `60` seconds are up**! |
| **Shell inside an `/automation`** | Any timeout | Because no interactive session exists to receive background callbacks, **terminates and errors directly** when the timeout hits instead of moving to the background |

### 3. Don't Wait 120 Seconds: Press `Ctrl+B` Anytime to Background Manually

If you already know a `pnpm build` or full integration test run is going to take 4 minutes, you don't have to sit through the full 120-second wait:

- **TUI**: Once a foreground shell has been running for **3 seconds** (`BACKGROUND_TOOL_HINT_DELAY = 3_000`), TUI displays `Press ctrl+b to move running work to the background`. As long as the prompt input is focused (and no autocomplete menu is open), press **`Ctrl+B`** to move it to the background immediately.
- **Desktop**: Whenever a blocking foreground command is running, pressing **`Ctrl+B`** moves it to the background. About 1 second after the command starts, a clickable **Move to background** hint and a `Ctrl+B` keycap also fade in at the bottom of the timeline; clicking it does the same thing.

Once triggered, the running foreground command keeps executing while the system sends the primary agent a hint to get on with something else; the result is still delivered automatically when the command exits.

### 4. View Live Logs & Stop Commands in the Desktop Activity Chip and TUI

Once a command is running in the background, you can inspect its live output anytime—and stop it immediately if it hangs or goes off track:

#### Desktop Activity Chip (Most Visual)

Above the composer (left-aligned by default; you can change **Background activity** in the **Timeline** section of **Settings › General** to `Left`, `Center`, `Right`, or `Hidden`), Desktop displays a live activity chip:

```text
┌───────────────────────────┐
│ ⟳ 1 subagent · 1 shell    │   ← Click to expand list
└───────────────────────────┘
```

1. **Expand the running list**: View every active subagent, Code Mode script, and Shell command with a live ticking elapsed timer (`12s`, `1m 05s`).
2. **Inspect live tail logs in place**: Click any Shell row to switch the panel in place to the **live tail log view**:
   - Automatically strips ANSI terminal escape codes and stays pinned to the bottom, displaying the latest **14 lines** (`TAIL_LINES = 14`);
   - The header shows the command string, elapsed time, and a top-right **Stop** button;
   - Once the command exits on its own or you stop it, the top-right status updates in place to `Exited with code 0`, `Stopped`, or `Timed out`; click the top-left `←` to go back to the background list.
3. **Quick stop from the list**: Without even opening it, hover a Shell row and the elapsed time on the right is replaced by a **Stop** button. Click once and it turns into a red **Stop?**; click a second time to actually terminate. With the row selected by keyboard, `Delete` / `Backspace` follow the same two steps. If you slipped, press `Esc`, or move the mouse away and wait 3 seconds—the confirmation cancels itself either way.

#### TUI Bottom Shell Panel

1. Press `↓` to open the bottom Picker, then press `←` / `→` to switch to the **Shell** tab to list all running background commands for the current session.
2. Highlight a command and press **`Enter`** to open the full live-output dialog (auto-refreshes every second, tailing up to `64 KB` of output).
3. Highlight a command and press **`Ctrl+D`** to terminate it immediately (`Kill shell command`).

::: info 🔄 Do Background Shells Survive a Server Restart?
In local mode, OpenCode runs shell commands through a process daemon. During a graceful server restart, live background commands are handed over intact; the new server reattaches via `ShellTool.reattach` and still delivers completion results back to the original session. Just remember: if `/goal` was also active, the goal loop intentionally transitions to `paused` across restarts for safety until you review state and run `/goal resume`.
:::

---

## 4. Follow Along: End-to-End "Refactor + Add Tests + Verify" with `/goal` & Background Subagents

Theory only gets you so far—let's run a realistic engineering task from start to finish.

Before kicking off, master the single skill that makes or breaks autonomous runs: **writing a sharp `/goal`**. Because the Reviewer trusts only concrete evidence, vague goals lead to aimless edits or stall pauses; specifying **scope + constraints + verification commands** up front typically gets you a clean pass in 1 to 3 rounds.

| ❌ Vague Goal (Drifts or Burns Tokens) | ✓ Concrete, Verifiable Goal (Reviewer Can Judge Instantly) |
| --- | --- |
| `/goal Refactor the code in utils and add some tests` | `/goal Consolidate src/utils/date.ts and src/utils/formatTime.ts into src/lib/date.ts with unified exports, update all project references, add unit tests covering timezones and invalid inputs, and confirm npm run typecheck && npm test pass with zero new lint warnings` |
| `/goal Improve API performance` | `/goal Fix the N+1 query in src/api/orders.ts using batch queries while preserving the exact response schema, add integration tests covering pagination and empty lists, and show passing output from pnpm test orders` |

Follow the 5 steps below in any TypeScript, JavaScript, or Python repository (swap in your own project's typecheck and test commands).

### Step 1: Cut an Isolated Git Branch as Your Safety Net

**Why**  
With `/goal` enabled, OpenCode will modify files across multiple consecutive rounds. Starting on a clean temporary branch guarantees you can inspect the full diff—or undo everything cleanly with `git reset`—at zero risk.

```bash
# Verify a clean working tree and create an isolated refactor branch
git status
git checkout -b refactor/goal-demo
```

**You should see**: `Switched to a new branch 'refactor/goal-demo'` with no uncommitted changes.

### Step 2: Launch a `/goal` With Concurrency Boundaries and Acceptance Criteria

**Why**  
A strong goal gives the primary agent three things up front: **what to change**, **how to fan out safely in parallel**, and **which commands prove completion**.

Start OpenCode in your project root (TUI or Desktop), confirm you are in **Build** mode (TUI: `Shift+Tab`; Desktop: `Cmd+.` / `Ctrl+.`), and run:

```text
/goal Refactor the project's date and currency formatting utilities:
1. First dispatch read-only explore subagents in parallel to map all current call sites and test configuration;
2. Consolidate scattered implementations into a unified module, then split background subagents across disjoint feature directories to migrate callers in parallel (keep shared entry-point export edits in the main session at the end);
3. Add unit tests covering edge cases (null/undefined, malformed inputs, cross-timezone behavior);
4. Run the project's typecheck and full test suite, and present complete passing output with 0 failures and 0 type errors.
```

**You should see**:
- A compact `Goal: Refactor the project's date and currency formatting utilities...` notice in the timeline.
- `◎ goal` lights up in the **TUI** footer; the `◎ Following goal` chip appears above the **Desktop** composer.
- The primary agent quickly dispatching multiple `subagent` calls (such as two `@explore` agents), each returning a `sessionID` immediately without blocking on the first call.

### Step 3: Monitor Parallel Subagents and Watch a Slow Test Move to the Background

**Why**  
"Autonomous execution" does not mean flying blind. Watching live subagent progress and background test logs gives you visibility and lets you catch drift early.

1. **Observe parallel subagents**:
   - In **Desktop**, click the activity chip above the composer (it reads something like `2 subagents`) to see each subagent's agent type, task summary, model in use, and live elapsed time; click any row to switch into that child session and see which files it is searching.
   - In **TUI**, watch for `↓ 2 subagents` in the footer, press `↓` to open the Picker, press `Enter` to enter a child session, and press `↑` (`session.parent`) inside the child session to jump straight back to the parent.
2. **Watch slow tests auto-background**:
   - When the primary agent finally runs the full test suite (e.g., `pnpm test` or `pytest`), any run that exceeds `120` seconds moves to the background automatically and shows up in the **Shell** group of the activity chip; to try it early, wait until the command has run for 3 seconds in TUI and the hint appears (or spot the button at the bottom in Desktop), then press **`Ctrl+B`** to send it to the background yourself.
   - In **Desktop**, click that running Shell inside the activity chip to watch the latest 14 lines of test output scroll live; in **TUI**, press `↓` → `→` to switch to the **Shell** tab and press `Enter` to open the log viewer.

**You should see**:
- While tests are still running and no other tasks remain, the primary agent rests quietly and the Reviewer—seeing the active background shell—returns `wait` instead of falsely failing the run.
- As soon as the test command finishes, `<background-result kind="shell">` wakes the primary session automatically to wrap up.

### Step 4: Pause Mid-Flight to Steer, Then Watch the Reviewer Verify Completion

**Why**  
Real work rarely goes in a straight line—halfway through, you remember a backward-compatibility requirement or an extra edge case. Practice the standard **Pause → Steer → Resume** loop right here.

1. **Pause and steer mid-flight**:
   - Suppose you notice in a diff or child session that it dropped a legacy alias. In **Desktop**, click the `Following goal` chip → **Pause** (or in **TUI**, type `/goal pause`, or click `◎ goal` and press `p`).
   - The chip immediately switches to warning-colored `Goal paused` (`◎ goal paused` in TUI).
   - Send a normal message with your adjustment, for example: `Keep the original formatDate export as a thin @deprecated wrapper so external callers don't break.`
   - Once it applies the tweak—or right away—run `/goal resume` (or click **Resume** in the popover) to reactivate the loop.
2. **Watch the Reviewer enforce evidence**:
   - If the agent finishes editing and verbally announces "All refactoring is complete" without re-running `typecheck`, notice that the session does **not** stop: the Reviewer returns `continue` citing missing typecheck proof and automatically sends the agent back to run it.
   - Only after both typechecking and the full test suite produce clear passing output in the conversation does the Reviewer return `done`.

**You should see**:
- The **Desktop** chip turns green **`Goal reached`**; clicking it displays the Reviewer's acceptance evidence (which checks and tests passed).
- The **TUI** footer turns green **`◎ goal met`**; clicking it opens the Dialog showing `Met` and the verification summary.

### Step 5: Audit Your Diff and Clean Up

**Why**  
Even after the Reviewer returns `done`, you remain the final gatekeeper before anything merges into your main branch.

```bash
# Review every modified file and spot-check the diff
git status
git diff --stat
```

Once the code changes and new unit tests look solid, clear the session's goal state:

- **TUI**: Run `/goal clear` (or click `◎ goal met` and press `x`)
- **Desktop**: Click the `Goal reached` chip and click **Dismiss**

**You should see**: The chip (or the TUI footer's `◎ goal met` indicator) disappears, leaving your branch with a clean, evidence-verified refactor ready to commit.

---

## 5. Pitfalls & Cost Control: When NOT to Use `/goal` & 6 Token-Saving Tips

`/goal` is powerful, but it is not a drop-in replacement for everyday chat. Using it in the wrong scenario adds latency and wastes tokens.

### 5 Scenarios Where You Should NOT Enable `/goal`

| Scenario | Why `/goal` Hurts Here | Better Approach |
| --- | --- | --- |
| **1. Quick single-turn asks** (copy edits, looking up a config key, explaining an error) | Adds an extra independent Reviewer model call at the end of every turn—pure latency and token overhead | Use regular chat |
| **2. Ambiguous exploratory work where requirements aren't settled yet** | With fuzzy goals, an autonomous loop can run 10 rounds modifying dozens of files on the wrong assumptions | Switch to **Plan mode** (TUI: `Shift+Tab`; Desktop: `Cmd+.` / `Ctrl+.`) to nail down the design first (see [3.1 Plan vs Build](/en/3-workflow/01-plan-build)), then switch to Build and start `/goal` |
| **3. Purely subjective aesthetic tasks** (e.g., "make this page look more polished and premium") | The Reviewer relies on objective evidence and can't verify "looks premium" from terminal output—leading to 3-stall pauses or premature `done` verdicts | Iterate interactively, or convert requirements into objective checks (type scale, contrast ratios, responsive breakpoints, Lighthouse scores) |
| **4. Workflows requiring human approval, 2FA/CAPTCHAs, or external sign-off every two steps** | Hits `blocked` almost immediately, behaving no differently from regular chat | Work interactively, or wait until external prerequisites are ready before enabling `/goal` |
| **5. Irreversible high-risk operations** (destructive DB migrations, direct production pushes, rotating live secrets) | Any misjudgment inside an autonomous loop amplifies blast radius rapidly | Step through manually and lock down dangerous commands with permission rules (see [5.5 Permissions](/en/5-advanced/05-permissions)) |

### 6 Practical Tips to Control Token Spend and Prevent Drift

1. **Plan first, `/goal` second—cut 80% of wasted turns**  
   Work through complex requirements in `Plan` mode first. If you want a persisted spec file, explicitly ask the Plan agent to write the plan into `~/.opencode/plan/` (Plan mode discusses in chat by default and writes to `~/.opencode/plan/` only when you ask). Once the blueprint is solid, switch to `Build` and run `/goal Execute the approved plan (or ~/.opencode/plan/xxx.md) strictly and verify all tests pass`. With a concrete blueprint, most tasks wrap up in 2–4 rounds.
2. **Put machine-verifiable commands directly in `/goal`**  
   Specify exact commands like `pnpm typecheck && pnpm test` or `pytest tests/billing/`. Seeing `exit code 0` lets the Reviewer approve decisively instead of sending extra `continue` rounds out of caution.
3. **Run targeted tests while iterating, full suite only at the end**  
   Tell the agent in your objective: "During edits, run only targeted unit tests for the touched module; run the full build and test suite once at the end." This avoids running a 3-minute test suite and dumping tens of thousands of log lines into context after every small edit.
4. **Keep parallel subagent batches to 2–4 agents**  
   Every subagent carries its own context window and system prompt overhead. Two to four well-scoped parallel subagents hit the sweet spot; spawning seven or eight on tightly coupled code doubles token spend and risks expensive conflict rework.
5. **Watch the status-bar cost and hit `Pause` early**  
   The TUI footer shows live context percentage and cumulative USD cost, and Desktop lets you pause with one click. If you see the agent circling the same error twice, don't wait for `MAX_STALLS = 3` or `MAX_ROUNDS = 50`—press `p` or click **Pause**, drop a one-line hint, and **Resume**. One sentence of guidance routinely saves dozens of trial-and-error rounds.
6. **Specify dev-server cleanup in the goal**  
   If verification needs a local server (like `npm run dev`) to probe endpoints, add "Shut down any local server process started for verification before finishing." Even though Reviewer rules already forbid waiting on dev servers, cleaning up explicitly prevents orphaned processes from holding ports and memory.

---

## Checkpoint ✅

> Check off every item to confirm you've mastered OpenCode v2's autonomous workflow:

- [ ] Can explain the exact role of each piece in v2's autonomous "iron triangle" (`/goal`, background Subagents, timed-out shell auto-backgrounding)
- [ ] Comfortable running `/goal <objective>`, `/goal pause`, `/goal resume`, and `/goal clear`, and inspecting Reviewer verdict reasons in TUI or Desktop
- [ ] Know all 5 `/goal` Reviewer verdicts (`done` / `continue` / `blocked` / `paused` / `wait`) and all 6 safety guardrails (`4,000` chars, `50` rounds, `3` stalls, `30`-minute wait, auto-pause on restart, instant pause on interruption/error)
- [ ] Know how to partition parallel subagent writes to prevent file conflicts, and how to inspect or stop background subagents in TUI (`↓` + `Enter`/`Ctrl+D`) or Desktop's activity chip
- [ ] Understand the foreground shell auto-background timeout (`120` seconds by default, 10 minutes at most) versus `timeout: 0`, know how to background early with `Ctrl+B`, and can view 14-line live tail logs and stop commands in Desktop's activity chip

---

## Common Pitfalls & Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| AI says "I'm all done," yet `/goal` refuses to mark `done` and keeps looping | The Reviewer accepts only tool outputs and command results visible in the transcript—verbal claims don't count as evidence | Include concrete verification commands in your goal so the agent runs them and leaves passing output in the conversation |
| `/goal` pauses automatically after 3 rounds with `Not making progress` | Triggered the `MAX_STALLS = 3` stall guardrail (3 consecutive rounds with zero tool calls, or identical Reviewer gap reasons) | Open the chip or run `/goal` to read `reason`, provide a concrete debugging hint or grant missing permissions, then run `/goal resume` |
| After rebooting or upgrading OpenCode, my active `/goal` stopped | Safety guardrail: the new server detects a changed `boot` UUID and intentionally marks pre-restart `active` goals as `paused` to prevent unattended runs | Verify workspace files and background task status, then run `/goal resume` (or click **Resume** in Desktop) |
| After two background subagents finished, one overwrote the other's changes | Both subagents edited the same file (such as a shared `index.ts`, `types.ts`, or `package.json`) | Enforce disjoint directory write ownership and reserve shared entry points for the main session; for large parallel work on overlapping core files, use [5.25 Git Worktree](/en/5-advanced/25-git-worktree) |
| Passed `background: true` and `timeout: 60000` to a background shell, and it got killed after 1 minute | On explicit `background: true` calls, a positive `timeout` means **stop the process when time expires**, not auto-background | Omit `timeout` (or pass `0`) on long-running explicit background commands so they exit naturally—or run in the foreground and let the 120s timeout hand them off losslessly |
| A dispatched subagent tried to delegate one level further and failed with `Subagent depth limit reached (2)` | `experimental.subagent_depth` defaults to `2`, allowing only two levels—primary session → subagent → grandchild subagent—to prevent infinite nesting | Up to two levels work out of the box, and the `general` subagent can spawn subagents too. If you truly need three levels or more, set `"experimental": { "subagent_depth": 3 }` in `opencode.json` |
| The background activity chip isn't visible above the Desktop composer | **Background activity** may be set to `Hidden` in Settings, or all current background tasks have already finished | Go to **Settings › General › Timeline › Background activity** and confirm it isn't set to `Hidden` (the default is `Left`) |

---

## Lesson Summary

You learned:

1. **The v2 autonomous "iron triangle"**: `/goal` drives evidence-based completion via the `experimental.idle` hook, concurrent background Subagents let the main session orchestrate parallel specialists, and timed-out shell auto-backgrounding keeps slow builds and full test suites alive—all synchronized seamlessly through `<background-result>` wakeups.
2. **`/goal` mode and its 6 guardrails**: You mastered the 4 control subcommands, the independent Reviewer's evidence-only rule and 5 verdict states, plus all 6 safety guardrails (`MAX_OBJECTIVE = 4,000`, `MAX_ROUNDS = 50`, `MAX_STALLS = 3`, `WAIT_LIMIT = 30` minutes, auto-pause on server restart, and instant pause on interruption/error).
3. **Practical background Subagent discipline**: Parallelize reads freely, isolate writes by disjoint directory ownership, keep shared entry points in the main session, and inspect or cancel individual subagents anytime from TUI (`↓` Picker) or the Desktop activity chip.
4. **Timed-out shells and `Ctrl+B`**: You clarified the auto-background rule (`120` seconds by default, 10 minutes at most) and the boundary with `timeout: 0`, learned to speed things up by backgrounding with `Ctrl+B` anytime, and practiced reading the latest 14 lines of live tail log in place in the Desktop activity chip and stopping commands with a two-step confirmation.
5. **Right-sizing scope and controlling cost**: Avoid the 5 anti-patterns for `/goal`, and combine **Plan first → `/goal` second + machine-verifiable commands + watching cost and pausing early** to maximize autonomous ROI.

---

## Related Lessons

- [2.2 Managing Sessions](/en/2-daily/02-sessions) — Learn session management and background context compaction enabled by default since `v2.3.1`
- [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app) — Dive deeper into the desktop three-pane workbench, persistent synced terminals, and built-in browser debugging
- [3.1 Plan vs Build](/en/3-workflow/01-plan-build) — Combine "Plan first, `/goal` second" to land large changes safely
- [3.2 Understanding Agents](/en/3-workflow/02-agents) — Master the roles of `Build`, `Plan`, `Explore`, and `General` plus parent/child session navigation
- [4.B2 Refactoring & Testing](/en/4-scenarios/coder-refactor) — Hands-on developer guide to safe refactoring and automated test generation
- [5.20 Context Compaction](/en/5-advanced/20-compaction) — Understand compaction and Prompt Cache mechanics across long sessions and multi-round `/goal` loops
- [5.25 Git Worktree](/en/5-advanced/25-git-worktree) — Branch-level workspace isolation when parallel tasks must modify overlapping core files
- [OpenCode v2.2.0 Release](https://github.com/anomalyco/opencode/releases/tag/v2.2.0) / [v2.3.0 Release](https://github.com/anomalyco/opencode/releases/tag/v2.3.0) / [v2.5.0 Release](https://github.com/anomalyco/opencode/releases/tag/v2.5.0) / [v2.6.0 Release](https://github.com/anomalyco/opencode/releases/tag/v2.6.0) — Trace the release history of `/goal`, background concurrency, and timeout auto-backgrounding

---

## Next Lesson Preview

> `/goal` shines when you're at your desk handing off a complex objective to run to completion. What if you want AI to **run a daily 9:00 AM health check automatically**, or **wake up and take action whenever an external MCP server pushes an event**?
>
> Next up (syllabus **3.5 Automations: Scheduled & Event-Driven `/automation`**) walks you through unattended workflows powered by one-off timers, cron schedules, and MCP push events. Until then, put your new workflow to work on a real codebase in [B2 Refactoring & Testing](/en/4-scenarios/coder-refactor)!

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.6.3` (tag `v2.6.3`, released 2026-12-17). All links are pinned to exact line numbers on the `v2.6.3` tag; verify any line with `git -C opencode show v2.6.3:<path>`. The Desktop entries point to the native desktop app in `v2.6.3` (`packages/desktop/`); the source directory of the old Electron desktop app has been removed entirely at this tag.

| Feature | File Path | Lines |
| --- | --- | --- |
| `/goal` core constants (length / rounds / stalls / wait limit) & the process `boot` identifier | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L22-L37) | 22-37 |
| Goal state read/write, the RPC `get` and `changed` events, CAS overwrite protection `replace()`, `settle()` | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L56-L98) | 56-98 |
| `round()`: walks back through history to find the start of the current round, decides whether progress was made, and collects user messages | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L112-L143) | 112-143 |
| Independent Reviewer `judge()`: evidence only, one retry on an invalid verdict, overflow detection | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L145-L189) | 145-189 |
| `idle()` verification loop (restart pause, only this session's own background tasks, 5 verdicts, auto-compaction on overflow, stall detection, hidden continuation) | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L193-L263) | 193-263 |
| `experimental.idle` hook registration and pause-on-error | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L265-L276) | 265-276 |
| Adding one persistent goal reminder after compaction to keep the prefix stable (`experimental.step` hook) | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L278-L298) | 278-298 |
| 30-minute wait watchdog `watch()` / subagent-activity renewal `touch()` | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L300-L338) | 300-338 |
| Execution and step events: stop on manual interruption, stop on failure, step renewal | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L340-L389) | 340-389 |
| Startup scan that pauses goals left over from before a restart | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L391-L414) | 391-414 |
| `/goal` command parsing (`<objective>` / `pause` / `resume` / `clear`, auto-title, quote stripping) | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L416-L498) | 416-498 |
| Helper functions: `sameReason()`, `objectiveBlock()`, `parseVerdict()`, `unquote()` | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L526-L554) | 526-554 |
| The four built-in `/goal` prompts (kickoff / judge / continuation / compaction reminder) | [`kickoff.txt`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal/kickoff.txt#L1-L13) · [`judge.txt`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal/judge.txt#L1-L18) · [`continuation.txt`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal/continuation.txt#L1-L13) · [`reminder.txt`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal/reminder.txt#L1-L9) | Full files |
| `Goal.State` data structure & `opencode.goal` RPC contract definition | [`packages/schema/src/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/goal.ts#L7-L46) | 7-46 |
| Runner logic that triggers the `experimental.idle` hook before a session goes idle | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/llm.ts#L205-L218) | 205-218 |
| `recordStep()`: output from the `experimental.step` hook is written straight into history and does not count as a prompt | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/llm.ts#L269-L281) | 269-281 |
| TUI footer `GoalStatus` & `GoalDialog` (`p` / `r` / `x` keyboard controls) | [`packages/tui/src/feature-plugins/prompt/goal.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/feature-plugins/prompt/goal.tsx#L16-L211) | 16-211 |
| TUI Prompt Footer: background task counts, Goal status, tokens/cost, cache hit rate, and subagent spend | [`packages/tui/src/feature-plugins/prompt/footer.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/feature-plugins/prompt/footer.tsx#L17-L151) | 17-151 |
| TUI Footer layout: collapses cache and subagent spend first when width runs out | [`packages/tui/src/feature-plugins/prompt/footer.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/feature-plugins/prompt/footer.tsx#L174-L195) | 174-195 |
| Cache hit rate formula `cacheHitPercent()` | [`packages/util/src/session-turn.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/util/src/session-turn.ts#L80-L102) | 80-102 |
| TUI sidebar Context panel: cache hits and subagent spend | [`packages/tui/src/feature-plugins/sidebar/context.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/feature-plugins/sidebar/context.tsx#L10-L55) | 10-55 |
| Desktop Goal plugin: the chip's three views (color and icon) | [`packages/desktop/plugins/goal/init.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/goal/init.js#L13-L17) | 13-17 |
| Desktop Goal plugin: registering the chip and popover panel above the composer (Pause / Resume / Clear / Dismiss) | [`packages/desktop/plugins/goal/init.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/goal/init.js#L285-L364) | 285-364 |
| Desktop Goal plugin: the clear-goal command | [`packages/desktop/plugins/goal/init.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/goal/init.js#L366-L398) | 366-398 |
| Desktop Goal state machine: 15-second timeout, retry interval, double-click guard | [`packages/desktop/plugins/goal/machine.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/goal/machine.js#L7-L18) · [`L335-L343`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/goal/machine.js#L335-L343) | 7-18 / 335-343 |
| Desktop Goal state machine: keeps the cache when you switch away, shows it first and then refreshes when you switch back | [`packages/desktop/plugins/goal/machine.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/goal/machine.js#L112-L131) | 112-131 |
| Desktop Goal copy table (`Following goal` / `Goal paused` / `Goal reached`, etc.) & plugin manifest | [`locales/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/goal/locales/en.json#L1-L15) · [`plugin.toml`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/goal/plugin.toml#L1-L6) | 1-15 / 1-6 |
| The chip row above the Desktop composer: activity chip, to-do chip, then plugin chips | [`packages/desktop/apps/desktop/src/shell/view/session.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/session.rs#L536-L567) | 536-567 |
| `subagent` tool definition, inputs, and description (including the text under `subagent_join`) | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L19-L68) | 19-68 |
| `subagent` default background dispatch, depth check, `sessionID` follow-ups | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L86-L222) | 86-222 |
| Listing the currently available subagents in the `subagent` description | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L235-L262) | 235-262 |
| `experimental.subagent_depth` default depth `2` check | [`packages/core/src/session/subagent-depth.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/subagent-depth.ts#L7-L22) | 7-22 |
| `subagent_depth` config schema ("Defaults to 2") | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L68-L70) | 68-70 |
| Built-in `general` can spawn subagents; `explore` may not | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/agent.ts#L70-L102) | 70-102 |
| `SubagentJob` background job startup (`background: true`) | [`packages/core/src/session/subagent-job.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/subagent-job.ts#L56-L90) | 56-90 |
| Subagent idle report: delivered to the parent session's inbox, which then wakes the parent | [`packages/core/src/session/execution/subagent-report.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/execution/subagent-report.ts#L181-L248) | 181-248 |
| `<background-result kind="subagent">` wrapper & the `Background work still running` list | [`packages/core/src/session/subagent-completion.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/subagent-completion.ts#L76-L108) | 76-108 |
| `<background-result>` tag rendering | [`packages/core/src/session/background-result.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/background-result.ts#L3-L5) | 3-5 |
| `outstanding()`: counting unfinished background work across the session tree | [`packages/core/src/session/background.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/background.ts#L42-L93) | 42-93 |
| `console_watch.watch`: description update (a repeated target updates the existing watch, `unattended` takes effect immediately) | [`packages/core/src/plugin/provider/opencode-watches.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode-watches.ts#L297-L355) | 297-355 |
| `console_watch` wake limits (5 per 10 minutes, 20 per prompt) | [`packages/core/src/plugin/provider/opencode-watches.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode-watches.ts#L36-L44) | 36-44 |
| When Console event watching is enabled | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L359-L364) | 359-364 |
| Shell constants: 2-minute default, 10-minute foreground wait cap | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/shell.ts#L35-L40) | 35-40 |
| Shell `timeout` parameter description and input | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/shell.ts#L92-L105) | 92-105 |
| Timeout resolution: foreground clamped to 10 minutes, background stopped at the deadline, automations never move to the background | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/shell.ts#L583-L606) | 583-606 |
| Foreground timeout auto-backgrounding, with the process timeout cleared | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/shell.ts#L798-L837) | 798-837 |
| Cross-restart reattach `reattach()` | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/shell.ts#L399-L432) | 399-432 |
| `notify()` after a background command ends | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/shell.ts#L249-L299) | 249-299 |
| `<background-result kind="shell">` notification wrapper & exit code format | [`packages/core/src/shell/result.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/shell/result.ts#L54-L107) | 54-107 |
| `Ctrl+B` backend logic: `Session.background()` | [`packages/core/src/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session.ts#L572-L593) | 572-593 |
| TUI keybinds: `ctrl+b`, `↓` to pick a subagent, `↑` back to the parent session, `ctrl+d` to stop | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L131-L143) · [`L251-L258`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L251-L258) | 131-143 / 251-258 |
| The TUI `Ctrl+B` hint shown 3 seconds into a foreground command | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/index.tsx#L2262-L2302) · [`L167`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/index.tsx#L167) | 2262-2302 / 167 |
| Desktop Move to background: `Ctrl+B`, 1-second hint delay | [`packages/desktop/apps/desktop/src/shell/appearance/background.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/appearance/background.rs#L26-L37) · [`L220-L263`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/appearance/background.rs#L220-L263) | 26-37 / 220-263 |
| Desktop keybinding for Move to background | [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L269) | 269 |
| Desktop activity chip labels, the running-list state machine, and the stop timeout | [`packages/desktop/features/subagents/src/activity.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/subagents/src/activity.rs#L12-L61) | 12-61 |
| The model name and variant a Desktop subagent row can display | [`packages/desktop/features/subagents/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/subagents/src/lib.rs#L43-L60) | 43-60 |
| Desktop background list rows, the `Stop?` two-step confirmation, `Delete` / `Backspace` | [`packages/desktop/features/subagents/src/shells/view.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/subagents/src/shells/view.rs#L28-L115) | 28-115 |
| Desktop Stop button copy and disabled state | [`packages/desktop/features/subagents/src/shells/view.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/subagents/src/shells/view.rs#L305-L364) | 305-364 |
| Desktop Shell detail panel: back, Stop, end states | [`packages/desktop/features/subagents/src/shells/view.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/subagents/src/shells/view.rs#L219-L245) · [`L383-L391`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/subagents/src/shells/view.rs#L383-L391) | 219-245 / 383-391 |
| Desktop live tail log: strips ANSI, takes the last 14 lines | [`packages/desktop/features/subagents/src/shells/view.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/subagents/src/shells/view.rs#L449-L465) | 449-465 |
| Desktop shell output tailing: reads every second, keeps the last 64 KiB | [`packages/desktop/features/subagents/src/shells/tail.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/subagents/src/shells/tail.rs#L6-L15) | 6-15 |
| Desktop setting for the background activity position (Timeline section of the General page) | [`packages/desktop/features/settings/src/pages/timeline.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/timeline.rs#L67-L88) | 67-88 |
| The four background activity values, default `Left` | [`packages/desktop/features/settings/src/prefs.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/prefs.rs#L167-L170) | 167-170 |
| English copy for the Desktop background activity setting | [`official/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/official/en.json#L2222-L2240) | 2222-2240 |
| English copy for the Desktop activity chip and Shell panel | [`official/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/official/en.json#L1632-L1650) | 1632-1650 |
| TUI bottom `SubagentsTab`: keybinds, spend, and stopping | [`packages/tui/src/routes/session/composer/subagents-tab.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/composer/subagents-tab.tsx#L125-L222) | 125-222 |
| Tree prefixes in the TUI Subagents list (nested subagent indentation) | [`packages/tui/src/util/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/util/session.ts#L11-L45) | 11-45 |
| TUI bottom `ShellTab` panel controls | [`packages/tui/src/routes/session/composer/shell-tab.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/composer/shell-tab.tsx#L64-L111) | 64-111 |
| TUI shell log dialog: refreshes every second, tails the last 64 KB | [`packages/tui/src/component/dialog-shell-output.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-shell-output.tsx#L15-L70) | 15-70 |
| Changelog: `watch` description update, stable `/goal` reminder prefix | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L23-L24) | 23-24 |
| Changelog: 10-minute foreground `shell` wait cap, default subagent depth of 2 | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L159-L161) · [`L170`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L179) | 159-161 / 179 |

**Key Constants**:
- `MAX_OBJECTIVE = 4_000`: Maximum character length for a single `/goal` objective
- `MAX_ROUNDS = 50`: Maximum automatic continuation rounds per goal cycle (or after `/goal resume`)
- `MAX_STALLS = 3`: Stall threshold—consecutive rounds without progress or with a repeated verdict reason—that triggers an automatic pause
- `WAIT_LIMIT = Duration.minutes(30)`: Longest wait (30 minutes) while an active goal waits on background work and no step activity occurs anywhere in the session tree
- `DEFAULT_TIMEOUT_MS = 2 * 60 * 1_000`: Default foreground `shell` wait (120 seconds); on expiry the command moves to the background instead of being killed
- `MAX_TIMEOUT_MS = 10 * 60 * 1_000`: Hard cap on the foreground `shell` wait (10 minutes)
- `BACKGROUND_TOOL_HINT_DELAY = 3_000`: TUI shows the `Ctrl+B` backgrounding hint once a foreground shell has run for 3 seconds
- `HINT_DELAY_MS = 1000`: Desktop fades in the Move to background hint 1 second after a blocking foreground command starts
- `TAIL_LINES = 14`: Number of latest output lines shown in the inline Shell tail panel of the Desktop activity chip
- `ARM_MS = 3000`: How long the Desktop list waits for a second confirming press after the first press on Stop
- `machine.SNAPSHOT_TIMEOUT = 15` / `machine.COMMAND_TIMEOUT = 15`: Timeouts (15 seconds) for the Desktop Goal plugin to fetch a snapshot and to run a button command

**Key Functions**:
- `GoalPlugin.idle()` / `GoalPlugin.judge()`: Checks background tasks and restart state before the session goes idle, calls the independent Reviewer for a five-state JSON verdict, and decides whether to continue, wait, complete, or pause
- `GoalPlugin.round()`: Finds the start of the current round in history, reports whether the round had a tool call or a completed compaction (`progress`), and what the user said during the round
- `GoalPlugin.watch()` / `GoalPlugin.touch()`: Maintains the 30-minute wait watchdog and resets the countdown whenever any descendant subagent runs a step
- `SubagentJob.start()` / `SubagentCompletion.deliver()`: Runs the subagent as a background job and, when it goes idle, wraps the result in `<background-result kind="subagent">` to wake the parent session
- `ShellTool.reattach()` / `Session.background()`: Reattaches daemon-managed background shells after a server restart, and moves a blocking foreground tool to the background on `Ctrl+B`
- `BackgroundResult.render()`: Renders the `<background-result ...>` delivery tag uniformly for the main session to consume

</details>
