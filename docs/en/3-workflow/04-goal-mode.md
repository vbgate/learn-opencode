---
title: "Goal Mode (/goal) & Background Subagents | OpenCode Tutorial"
subtitle: "Drive complex tasks autonomously in OpenCode v2 with parallel subagents and evidence-based verification"
course: "OpenCode Practical Course"
stage: "Stage 3"
lesson: "3.4"
duration: "24 minutes"
practice: "25 minutes"
level: "Intermediate"
description: "Learn OpenCode v2 autonomous workflows: master /goal mode, 5 Reviewer verdicts, 6 safety guardrails, background Subagents, and timed-out shell handoff."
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

**`/goal` Mode**, **Concurrent Background Subagents by Default**, and **Automatic Shell Backgrounding on Timeout** are the three core capabilities built into OpenCode v2 (source-verified against `v2.5.1`) to solve long-running, multi-step engineering workflows. Hand over a single clear objective, and OpenCode can split work across parallel subagents, wait cleanly for slow test suites to finish, and let an independent Reviewer check real terminal output round after round until everything passes:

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
- Master the `120`-second foreground shell auto-background timeout, the real semantics of `timeout: 0`, manual backgrounding with `Ctrl+B`, and live tail logs + stop controls in the Desktop activity chip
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

- [ ] Upgraded to OpenCode `v2.3.1` or later—`v2.5.1+` recommended (the Desktop `/goal` floating chip requires `v2.4.0+`; see [1.5 Auto Update](/en/1-start/05-update))
- [ ] Completed [3.1 Plan vs Build](/en/3-workflow/01-plan-build), [3.2 Understanding Agents](/en/3-workflow/02-agents), and [3.3 Project Initialization](/en/3-workflow/03-init)
- [ ] Have a Git-tracked project repository handy so you can inspect diffs or roll back cleanly after the walkthrough

First, verify your installed OpenCode version:

```bash
# Confirm you are running v2.5.1 or later
opencode --version
```

**You should see**: `2.5.1` (or higher).

---

## Core Architecture: OpenCode v2's Autonomous "Iron Triangle"

In OpenCode v1, execution followed a synchronous single-turn model: the model stopped after every reply, invoking a subagent blocked the main thread, and any command running past 2 minutes was killed outright. Getting through a 15-minute engineering task meant constantly keeping the loop alive by hand.

OpenCode v2 replaces that execution engine with an **event-driven + background jobs + idle-hook** architecture, where three tightly integrated capabilities form an autonomous "iron triangle":

```text
                         ┌──────────────────────────────────────────────┐
                         │ 1. /goal Mode (introduced in v2.2.1)         │
                         │ Hooks into experimental.idle before idle     │
                         │ → Independent Reviewer verifies by evidence  │
                         └──────────────────────┬───────────────────────┘
                                                │
        Waits silently for direct child tasks ↙   ↘ Picks "wait" if a background shell runs
                                                │
                        ┌───────────────────────┴───────────────────────┐
                        ▼                                               ▼
┌──────────────────────────────────────────────┐ ┌──────────────────────────────────────────────┐
│ 2. Background Subagents (default in v2.3.0)  │ │ 3. Shell Auto-Background (default in v2.3.1) │
│ · Returns sessionID right away; non-blocking │ │ · Past 120s: moves to background, not killed │
│ · Dispatch multiple specialists in parallel  │ │ · Press Ctrl+B anytime to background early   │
│ · Auto-wakes parent via <background-result>  │ │ · Auto-reports exit via <background-result>  │
└──────────────────────────────────────────────┘ └──────────────────────────────────────────────┘
```

These three pieces mesh seamlessly thanks to a unified wake-up mechanism in the session engine:

1. **Non-blocking dispatch**: When the primary agent invokes `subagent`, it receives the child `sessionID` immediately. Likewise, a foreground `shell` command that runs past `120` seconds (or is backgrounded via `Ctrl+B`) hands off to the background immediately. The primary agent can move on to independent work—or end its turn cleanly if nothing else is ready.
2. **Automatic result delivery**: Whenever a subagent goes idle or a background shell exits, OpenCode wraps the outcome into a `<background-result ...>` message, delivers it to the parent session's inbox, and automatically wakes the parent session to continue.
3. **Idle-time Reviewer verification**: Just before the primary session goes completely idle, the runner triggers the `experimental.idle` hook and passes control to the `/goal` plugin. `/goal` first checks whether any direct background subagents, scripts, or media tasks are still running: if so, it yields silently without wasting a Reviewer call. Once every pending result comes back, it invokes the independent Reviewer to judge completion strictly from concrete evidence.

::: info 🤔 What Are Stop-hooks and `<background-result>`?
- **Stop-hook (`experimental.idle`)**: Think of `/goal` as a quality inspector standing beside the checkout clock. Every time the AI decides "I'm done, time to clock out," it has to pass inspection first—if everything checks out, it stops; if anything is missing, the inspector issues a rework order and sends the AI back in.
- **`<background-result>`**: A structured system notification (`kind="subagent"` or `kind="shell"`) generated automatically by OpenCode when a background subagent goes idle or a background shell finishes. Because it wakes the parent session directly, the primary agent never needs to `sleep` or poll.
:::

---

## 1. Deep Dive into `/goal`: An Evidence-Only Autonomous Engine

### What Is `/goal`?

**`/goal`** is OpenCode's built-in goal-driven plugin (plugin ID `opencode.goal`, introduced in `v2.2.1`). It binds an explicit objective to the current session, invokes an independent Reviewer against real tool outputs before each turn ends, and keeps driving the agent forward until the goal is verified by evidence, blocked on human input, or paused automatically by a safety guardrail.

Keep four easily overlooked baseline behaviors in mind:

- **Strictly scoped to the current session**: Goals are persisted per `session:<sessionID>`. **Neither child subagent sessions nor forked sessions inherit the parent's `/goal`**, preventing subagents from trapping themselves in autonomous loops.
- **Outer quote stripping**: `/goal "Fix all type errors"`, `/goal “Fix all type errors”`, and `/goal Fix all type errors` behave identically—matching straight or curly outer quotes are stripped automatically.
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
5. **Prompt-cache-friendly reminder after compaction**: Once older history is compacted, the original objective may fall out of the active window. `/goal` uses the `context` hook to inject a `<system-update>` goal reminder—deliberately placed at **index 1 right after the compaction summary**, rather than at the tail of the conversation—so the cache prefix stays stable instead of busting Prompt Cache on every step.

The Reviewer must return exactly one of **5 verdicts**:

| Verdict (`verdict`) | When It Triggers | What OpenCode Does Next | Resulting Goal State |
| --- | --- | --- | --- |
| **`done`** | Concrete evidence in the conversation confirms the **entire objective** is satisfied (when in doubt, `done` is forbidden—must return `continue`) | Ends the autonomous loop and records verification evidence in `reason` | `complete` (achieved) |
| **`continue`** | Work remains incomplete, errors remain unfixed, or verification evidence is missing; includes `reason` and optional `next_step` | Increments `rounds + 1`, runs stall detection, and injects a **timeline-hidden continuation prompt** directing the agent to execute `next_step` | Remains `active` |
| **`blocked`** | Progress requires a human decision, secret/credential, manual action, or the goal is objectively impossible (slow progress alone is not blocked) | Stops auto-continuation and records why human input is needed in `reason` | `paused` |
| **`paused`** | Your latest user message explicitly asked to stop, pause, or abandon the goal | Respects your intent and halts the loop | `paused` |
| **`wait`** | **Available only when the current session itself has a running background shell**, and the goal truly depends on its result (explicitly forbidden from waiting on persistent services like dev servers) | Does not advance rounds or change state; waits for that shell to exit and deliver `<background-result>` before re-evaluating | Remains `active` |

::: tip 💡 Why Don't You See the Automatic "Please Continue" Prompts in Chat?
Continuation messages are sent as `synthetic` messages that deliberately omit `description`, keeping the conversation timeline clean instead of flooding it with boilerplate nudges. To see what `/goal` is doing and read the Reviewer's latest note, check the TUI footer indicator or the Desktop chip above the composer.
:::

### 6 Safety Guardrails: Autonomous Without Running Wild

Handing a task to an autonomous loop naturally raises two fears: "What if it gets stuck in an infinite loop and burns through my quota?" and "What if it silently resumes modifying code after a reboot?" OpenCode hard-codes 6 guardrails directly in `packages/core/src/plugin/goal.ts`:

| Guardrail | Source Constant / Rule | Consequence & Protection Intent |
| --- | --- | --- |
| **1. Objective length cap** | `MAX_OBJECTIVE = 4_000` chars | Immediately rejects oversized `/goal` objectives so massive prompts don't bloat context |
| **2. Maximum continuation rounds** | `MAX_ROUNDS = 50` rounds | Caps any single cycle at `50` automatic continuations before pausing (`Reached the limit of 50 rounds`); once you verify it's on track, `/goal resume` starts a fresh budget |
| **3. Consecutive stall detection** | `MAX_STALLS = 3` rounds | Increments the stall counter if the Reviewer's `reason` (normalized for case and extra whitespace) repeats verbatim from the prior round **or** the agent made zero tool calls since the last kickoff/continuation (`usedTools()` is `false`); resets to `0` on real progress, and pauses automatically after `3` consecutive stalls (`Not making progress: ...`) |
| **4. Background wait watchdog** | `WAIT_LIMIT = 30 minutes` | Starts a 30-minute countdown whenever an `active` goal sits idle waiting on background work; pauses automatically if a hung subagent or stuck command leaves the entire session tree inactive for 30 minutes. Conversely, any active step in any descendant subagent refreshes the timer up the parent chain—so legitimately working long subagents are never killed prematurely |
| **5. Auto-pause across server restarts** | Unique `boot` UUID generated per startup | When the server shuts down, an active goal stays marked `active` in storage, but on startup scan and idle hooks any goal whose `goal.boot !== current process boot` is immediately paused (`The server restarted while the goal was active`) so it never resumes unattended until you explicitly run `/goal resume` |
| **6. Instant pause on interruption or error** | Watches execution & evaluation outcomes | Manually interrupting execution (`Esc` / Stop button), hitting a session execution error, or receiving two consecutive invalid JSON responses / exceptions from the Reviewer pauses the goal immediately |

### Status & Controls in TUI and Desktop

Both TUI and Desktop stay synchronized in real time over the unified `opencode.goal` RPC (`get` and `changed` events). Pause a goal in TUI, and the Desktop chip updates its state instantly.

#### Viewing & Controlling Goals in TUI

On the right side of the prompt footer—right next to the background activity counts—TUI renders the live goal indicator:

```text
↓ 2 subagents · 1 shell · ◎ goal · 38.4k (19%) · $0.42        ctrl+p commands
                          ▲
            Click here to open the Goal dialog
```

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

Desktop's built-in Goal GUI plugin floats a dedicated chip above the composer (in the same dedicated floating lane as the background activity chip, without shifting the chat timeline):

```text
┌──────────────────────────┐  ┌─────────────────────┐
│ ● 2 subagents · 1 shell  │  │ ◎ Following goal    │  ← Floating chip row
└──────────────────────────┘  └─────────────────────┘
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
- **Recursion depth guardrail**: By default, `experimental.subagent_depth = 1`—meaning `primary session → subagent` is allowed, preventing runaway nested subagent chains. If your workflow genuinely requires multi-level delegation, raise the cap in `opencode.json`:

```jsonc title="opencode.json"
{
  "experimental": {
    "subagent_depth": 2   // Allow two levels: primary session → subagent → grandchild subagent (default: 1)
  }
}
```

### Inspecting and Stopping Background Subagents in TUI & Desktop

With two or three subagents running concurrently, you never have to guess what they're doing—jump into live transcripts or stop an individual subagent anytime:

| Client | Where to See Active Count | How to Inspect Live Output | How to Stop a Specific Subagent |
| --- | --- | --- | --- |
| **TUI** | Status bar below the prompt, e.g. `↓ 2 subagents · 1 shell` | Press `↓` (Down arrow) to open the bottom **Subagents** tab, select an entry with `↑`/`↓`, and press `Enter` to enter the child session (`Ctrl+A` toggles active/historical subagents; `←`/`→` switches between `Subagents` and `Shell`) | Select the subagent in the **Subagents** tab and press `Ctrl+D` to stop it and all of its background work |
| **Desktop** | **Activity chip** above the composer (e.g., `2 subagents`) | Click the chip to expand the list; hover or highlight a row with the keyboard to inspect its model and reasoning effort alongside its live elapsed timer; click any row to jump directly into that child session | Hover the row and click the `×` button on the right, or highlight it with the keyboard and press `Delete` / `Backspace` |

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

In `packages/core/src/tool/plugin/shell.ts`, foreground commands default to **`DEFAULT_TIMEOUT_MS = 120,000` ms (120 seconds)**. When a foreground command is still running at the timeout mark:

1. **The process keeps running**: Rather than sending a kill signal, OpenCode calls `jobs.background()` to promote it into a background job and clears the underlying execution timeout.
2. **The conversation unblocks immediately**: The tool returns the `shellID`, `pid`, and `fullOutputPath` (where complete output streams to disk) along with an explicit instruction to the model: "The command is still running in the background—**do not launch a duplicate copy or poll the output file**; work on non-overlapping tasks or end your turn, and you will be notified when it completes."
3. **Automatic delivery on exit**: Once the command exits, OpenCode captures its exit code (or terminating signal) and a trimmed summary preserving both head and tail (while keeping the full log at `fullOutputPath`), then delivers `<background-result kind="shell" ...>` back to the session to wake the AI.

### 2. Understand the True Semantics of `timeout: 0` (Key `v2.3.1` Change)

Many developers assume `timeout: 0` always means "never time out." In OpenCode `v2.3.1+`, **foreground commands and explicit background commands treat `timeout` completely differently**:

| Invocation Mode | `timeout` Value | Actual Behavior |
| --- | --- | --- |
| **Foreground command** (`background: true` not set) | Omitted, or `0` | Falls back to the default **`120` seconds**; if still running at 120s, **moves to the background automatically** and runs until natural exit (preventing infinite foreground hangs) |
| **Foreground command** | Positive integer (e.g., `30000`) | Waits `30` seconds in the foreground; if still running, **moves to the background automatically** |
| **Explicit background command** (`background: true`) | Omitted, or `0` | Returns immediately; runs in the background with **no timeout limit** until exit |
| **Explicit background command** (`background: true`) | Positive integer (e.g., `60000`) | Returns immediately, **but is forcibly stopped when 60 seconds expire**! |
| **Shell inside `/automation`** | Any timeout | Because no interactive session exists to receive background callbacks, **terminates immediately and errors** instead of moving to the background |

### 3. Don't Wait 120 Seconds: Press `Ctrl+B` Anytime to Background Manually

If you already know a `pnpm build` or full integration test run is going to take 4 minutes, you don't have to sit through the full 120-second wait:

- **TUI**: Once a foreground shell has been running for **3 seconds** (`BACKGROUND_TOOL_HINT_DELAY = 3_000`), TUI displays `Press ctrl+b to move running work to the background`. As long as the prompt input is focused (and no autocomplete menu is open), press **`Ctrl+B`** to move it to the background immediately.
- **Desktop**: As soon as a blocking foreground command starts running, a clickable **Move to background** button with a `Ctrl+B` keycap hint appears immediately at the bottom of the timeline. Click the button or press **`Ctrl+B`** to background it losslessly.

The running process stays intact, OpenCode notifies the primary agent so it can continue other work, and the final result still arrives automatically when the command exits.

### 4. View Live Tail Logs & Stop Commands in Desktop and TUI

Once a command is running in the background, you can inspect its live output anytime—and stop it immediately if it hangs or goes off track:

#### Desktop Activity Chip (Most Visual)

Above the composer (left-aligned by default; configure via **Settings › General › Background activity** to `Left`, `Center`, `Right`, or `Hidden`), Desktop displays a live activity chip:

```text
┌───────────────────────────┐
│ ⟳ 1 subagent · 1 shell    │   ← Click to expand list
└───────────────────────────┘
```

1. **Expand the running list**: View every active subagent, Code Mode script, and Shell command with a live ticking elapsed timer (`12s`, `1m 05s`).
2. **Inspect live tail logs in place**: Click any Shell row to switch the panel in place to the **live tail log view**:
   - Automatically strips ANSI terminal escape codes and stays pinned to the bottom, displaying the latest **14 lines** (`TAIL_LINES = 14`);
   - The header shows the command string, elapsed time, and a top-right **Stop** button;
   - Once the command exits or is stopped, the top-right status updates in place to `Exited with code 0`, `Stopped`, or `Timed out`; click the top-left `←` arrow to return to the activity list.
3. **Quick-stop from the list**: Without even opening the log view, hover any Shell row and click the `×` icon on the right—or highlight it with the keyboard and press `Delete` / `Backspace`—to terminate it immediately.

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
- `◎ goal` in the **TUI** footer, or the floating `◎ Following goal` chip above the **Desktop** composer.
- The primary agent quickly dispatching multiple `subagent` calls (such as two `@explore` agents), each returning a `sessionID` immediately without blocking on the first call.

### Step 3: Monitor Parallel Subagents and Watch a Slow Test Move to the Background

**Why**  
"Autonomous execution" does not mean flying blind. Watching live subagent progress and background test logs gives you visibility and lets you catch drift early.

1. **Observe parallel subagents**:
   - In **Desktop**, click the activity chip above the composer (e.g., `2 subagents`) to inspect each subagent's agent type, task summary, active model, and elapsed timer; click any row to jump directly into its child session.
   - In **TUI**, watch for `↓ 2 subagents` in the footer, press `↓` to open the Picker, press `Enter` to enter a child session, and press `↑` (`session.parent`) inside the child session to jump straight back to the parent.
2. **Watch slow tests auto-background**:
   - When the primary agent runs the full test suite (e.g., `pnpm test` or `pytest`), any run exceeding `120` seconds moves automatically into the **Shell** section of the activity chip. To try it early without waiting 2 minutes, wait 3 seconds in TUI for the prompt hint (or look for the bottom button in Desktop) and press **`Ctrl+B`**.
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
- [ ] Understand the difference between the `120`-second foreground timeout and `timeout: 0`, know how to background early with `Ctrl+B`, and can view 14-line live tail logs and stop commands in Desktop's activity chip

---

## Common Pitfalls & Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| AI says "I'm all done," yet `/goal` refuses to mark `done` and keeps looping | The Reviewer accepts only tool outputs and command results visible in the transcript—verbal claims don't count as evidence | Include concrete verification commands in your goal so the agent runs them and leaves passing output in the conversation |
| `/goal` pauses automatically after 3 rounds with `Not making progress` | Triggered the `MAX_STALLS = 3` stall guardrail (3 consecutive rounds with zero tool calls, or identical Reviewer gap reasons) | Open the chip or run `/goal` to read `reason`, provide a concrete debugging hint or grant missing permissions, then run `/goal resume` |
| After rebooting or upgrading OpenCode, my active `/goal` stopped | Safety guardrail: the new server detects a changed `boot` UUID and intentionally marks pre-restart `active` goals as `paused` to prevent unattended runs | Verify workspace files and background task status, then run `/goal resume` (or click **Resume** in Desktop) |
| After two background subagents finished, one overwrote the other's changes | Both subagents edited the same file (such as a shared `index.ts`, `types.ts`, or `package.json`) | Enforce disjoint directory write ownership and reserve shared entry points for the main session; for large parallel work on overlapping core files, use [5.25 Git Worktree](/en/5-advanced/25-git-worktree) |
| Passed `background: true` and `timeout: 60000` to a background shell, and it got killed after 1 minute | On explicit `background: true` calls, a positive `timeout` means **stop the process when time expires**, not auto-background | Omit `timeout` (or pass `0`) on long-running explicit background commands so they exit naturally—or run in the foreground and let the 120s timeout hand them off losslessly |
| A subagent tried to spawn another subagent and failed with `Subagent depth limit reached (1)` | `experimental.subagent_depth` defaults to `1` to prevent runaway recursive delegation | In most workflows, keep delegation flat from the primary session; if multi-tier delegation is truly required, set `"experimental": { "subagent_depth": 2 }` in `opencode.json` |
| The background activity chip isn't visible above the Desktop composer | **Background activity** may be set to `Hidden`, or all background jobs have already completed | Open **Settings › General › Background activity** and confirm it isn't set to `Hidden` (default is `Left`) |

---

## Lesson Summary

You learned:

1. **The v2 autonomous "iron triangle"**: `/goal` drives evidence-based completion via the `experimental.idle` hook, concurrent background Subagents let the main session orchestrate parallel specialists, and timed-out shell auto-backgrounding keeps slow builds and full test suites alive—all synchronized seamlessly through `<background-result>` wakeups.
2. **`/goal` mode and its 6 guardrails**: You mastered the 4 control subcommands, the independent Reviewer's evidence-only rule and 5 verdict states, plus all 6 safety guardrails (`MAX_OBJECTIVE = 4,000`, `MAX_ROUNDS = 50`, `MAX_STALLS = 3`, `WAIT_LIMIT = 30` minutes, auto-pause on server restart, and instant pause on interruption/error).
3. **Practical background Subagent discipline**: Parallelize reads freely, isolate writes by disjoint directory ownership, keep shared entry points in the main session, and inspect or cancel individual subagents anytime from TUI (`↓` Picker) or the Desktop activity chip.
4. **Timed-out shells and `Ctrl+B`**: You clarified the boundary between the default `120`-second auto-background timeout and `timeout: 0`, learned to background slow commands early with `Ctrl+B`, and practiced reading 14-line live tail logs and stopping jobs in place from the Desktop activity chip.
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
- [OpenCode v2.2.1 Release](https://github.com/anomalyco/opencode/releases/tag/v2.2.1) / [v2.3.0](https://github.com/anomalyco/opencode/releases/tag/v2.3.0) & [v2.3.1 Release](https://github.com/anomalyco/opencode/releases/tag/v2.3.1) / [v2.5.1 Release](https://github.com/anomalyco/opencode/releases/tag/v2.5.1) — Trace the release history of `/goal`, concurrent background subagents, and timed-out shell auto-backgrounding

---

## Next Lesson Preview

> `/goal` shines when you're at your desk handing off a complex objective to run to completion. What if you want AI to **run a daily 9:00 AM health check automatically**, or **wake up and take action whenever an external MCP server pushes an event**?
>
> Next up (syllabus **3.5 Automations: Scheduled & Event-Driven `/automation`**) walks you through unattended workflows powered by one-off timers, cron schedules, and MCP push events. Until then, put your new workflow to work on a real codebase in [B2 Refactoring & Testing](/en/4-scenarios/coder-refactor)!

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (all links are pinned to exact line numbers on the `v2.5.1` tag)

| Feature | File Path | Lines |
| --- | --- | --- |
| `/goal` core constants (length / rounds / stalls / wait limits) & per-process `boot` UUID | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal.ts#L16-L39) | 16-39 |
| Goal state persistence, CAS overwrite protection `replace()`, tool-progress check `usedTools()`, & independent Reviewer `judge()` | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal.ts#L44-L140) | 44-140 |
| `idle()` verification loop (restart pause, background wait, 5 verdicts, overflow auto-compaction, stall detection, hidden continuation) | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal.ts#L142-L224) | 142-224 |
| Cache-preserving post-compaction goal reminder (`context` hook inserted at index 1) | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal.ts#L226-L243) | 226-243 |
| 30-minute wait watchdog `watch()`, child-activity renewal `touch()`, & startup scan for cross-restart goals | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal.ts#L245-L349) | 245-349 |
| `/goal` command parsing (`<objective>` / `pause` / `resume` / `clear`, auto-title, outer quote stripping) | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal.ts#L351-L501) | 351-501 |
| Four built-in `/goal` prompts (kickoff / judge / continuation / post-compaction reminder) | [`kickoff.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal/kickoff.txt#L1-L13) · [`judge.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal/judge.txt#L1-L20) · [`continuation.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal/continuation.txt#L1-L13) · [`reminder.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal/reminder.txt#L1-L9) | Full files |
| `Goal.State` schema & `opencode.goal` RPC contract definition | [`packages/schema/src/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/goal.ts#L7-L46) | 7-46 |
| Runner logic triggering the `experimental.idle` hook before a session goes idle | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/llm.ts#L201-L214) | 201-214 |
| TUI footer `GoalStatus` & `GoalDialog` (`p` / `r` / `x` keyboard controls) | [`packages/tui/src/feature-plugins/prompt/goal.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/prompt/goal.tsx#L16-L211) | 16-211 |
| TUI Prompt Footer (combined background activity counts, Goal status, & tokens/cost) | [`packages/tui/src/feature-plugins/prompt/footer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/prompt/footer.tsx#L17-L138) | 17-138 |
| Desktop Goal chip plugin (`Following goal` / `Goal paused` / `Goal reached` & popover actions) | [`packages/gui-plugins/src/goal/renderer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/goal/renderer.tsx#L25-L285) | 25-285 |
| Desktop Goal client state machine (15s timeout, double-click guard, exponential backoff) & English copy | [`machine.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/goal/machine.ts#L3-L219) · [`i18n/en.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/goal/i18n/en.ts#L1-L12) | 3-219 / 1-12 |
| `subagent` tool default background dispatch, no-polling guidance, & `sessionID` follow-ups | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/subagent.ts#L17-L195) | 17-195 |
| `experimental.subagent_depth` default depth `1` enforcement & `SubagentJob` startup | [`subagent-depth.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/subagent-depth.ts#L9-L21) · [`subagent-job.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/subagent-job.ts#L17-L45) | 9-21 / 17-45 |
| Subagent idle-report outbox, parent-session `steer` wakeup, & running-work summary assembly | [`subagent-report.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/execution/subagent-report.ts#L90-L230) · [`subagent-completion.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/subagent-completion.ts#L45-L95) | 90-230 / 45-95 |
| `<background-result>` tag rendering & session-tree active background job accounting | [`background-result.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/background-result.ts#L3-L5) · [`background.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/background.ts#L35-L84) | 3-5 / 35-84 |
| Shell default 120s timeout, `timeout: 0` fallback, foreground auto-backgrounding, & cross-restart `reattach()` | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L79) · [`L155-L227`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L155-L227) · [`L312-L338`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L312-L338) · [`L488-L502`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L488-L502) · [`L680-L719`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L680-L719) | 33-719 |
| `<background-result kind="shell">` notification formatting & exit code reporting | [`packages/core/src/shell/result.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/shell/result.ts#L54-L100) | 54-100 |
| `Ctrl+B` manual backgrounding backend logic & TUI / Desktop keybindings | [`session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session.ts#L556-L577) · [`keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L131-L143) · [`use-session-commands.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/commands/use-session-commands.tsx#L578-L583) | 556-577 / 131-143 / 578-583 |
| Desktop background activity chip, 14-line live `ShellTail` log view, & stop controls | [`packages/app/src/session/composer/activity-chips.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/composer/activity-chips.tsx#L129-L579) | 129-579 |
| TUI bottom `SubagentsTab` & `ShellTab` panel controls & output dialog | [`subagents-tab.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/composer/subagents-tab.tsx#L143-L202) · [`shell-tab.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/composer/shell-tab.tsx#L64-L111) · [`dialog-shell-output.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-shell-output.tsx#L15-L65) | 143-202 / 64-111 / 15-65 |

**Key Constants**:
- `MAX_OBJECTIVE = 4_000`: Maximum character length for a single `/goal` objective
- `MAX_ROUNDS = 50`: Maximum automatic continuation rounds per goal cycle (or after `/goal resume`)
- `MAX_STALLS = 3`: Consecutive zero-tool rounds or identical verdict reasons before auto-pausing
- `WAIT_LIMIT = Duration.minutes(30)`: Maximum wait duration (30 minutes) when an active goal waits on background work with zero step activity across the session tree
- `DEFAULT_TIMEOUT_MS = 2 * 60 * 1_000`: Default foreground `shell` timeout (120 seconds); auto-backgrounds instead of killing the process
- `BACKGROUND_TOOL_HINT_DELAY = 3_000`: Delay (3 seconds) before TUI displays the `Ctrl+B` manual backgrounding hint for a running foreground shell
- `TAIL_LINES = 14`: Number of latest output lines shown in the Desktop activity chip's inline shell tail view
- `GOAL_SNAPSHOT_TIMEOUT_MS = 15_000` / `GOAL_COMMAND_TIMEOUT_MS = 15_000`: Desktop Goal plugin snapshot fetch and command action timeouts (15 seconds)

**Key Functions**:
- `GoalPlugin.idle()` / `GoalPlugin.judge()`: Checks active background tasks and restart state before session idle, invokes the independent Reviewer for a 5-state JSON verdict, and decides whether to continue, wait, complete, or pause
- `GoalPlugin.watch()` / `GoalPlugin.touch()`: Maintains the 30-minute wait watchdog and resets the countdown whenever any descendant subagent actively runs a step
- `SubagentJob.start()` / `SubagentCompletion.deliver()`: Runs subagents as background jobs and wraps idle outcomes into `<background-result kind="subagent">` to wake the parent session
- `ShellTool.reattach()` / `Session.background()`: Reattaches daemon-managed background shells across server restarts and moves blocking foreground tools to the background via `Ctrl+B`
- `BackgroundResult.render()`: Renders `<background-result ...>` notification tags uniformly for parent sessions to consume

</details>
