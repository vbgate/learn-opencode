---
title: "Project Initialization & Slimming AGENTS.md: Help AI Truly Understand Your Repo"
subtitle: "Generate concise rules with /init, lazy-load subdirectory instructions, and prevent context rot"
course: "OpenCode Practical Course"
stage: "Stage 3"
lesson: "3.3"
duration: "12 min"
practice: "15 min"
level: "Beginner"
description: "Learn OpenCode v2.6.7 /init in-place updates, AGENTS.md lookup and subdirectory lazy-loading, 100ms diff hot-reload, plus how to slim bloated legacy rules and prevent context rot."
tags:
  - "Initialization"
  - "AGENTS.md"
  - "Project Rules"
  - "Context Engineering"
prerequisite:
  - "3.2 Understanding Agents"
---

# Project Initialization: Let AI Understand Your Project

> 💡 **One-liner**: Use `/init` to produce a **high-signal** `AGENTS.md`, rely on subdirectory lazy-loading, and stop feeding strong models bloated legacy rules that make them slower and worse.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/3-workflow/init-notes.mini.webp"
     alt="Project Initialization: Let AI Understand Your Project - Notes"
     data-zoom-src="/images/3-workflow/init-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## What You'll Be Able to Do

- Run `/init` to create a crisp `AGENTS.md` or **slim and reconcile** an existing overgrown rules file in place
- Understand `v2.6.7` instruction priority, **subdirectory lazy discovery**, **diff-based hot reload**, and the `512 KiB` per-file cap
- Avoid the two biggest real-world failure modes: **bloated legacy rules hurting strong models** and **blindly pressing Yes into context rot**

---

## Your Current Struggle

- Re-explaining your stack, test commands, and directory boundaries at the start of every session
- Inheriting hundreds of lines of old `AGENTS.md` / `Skill` boilerplate that make modern frontier models slower, rigid, or contradictory
- Pressing Yes through ten rounds of small tweaks until the AI starts forgetting earlier requirements and breaking unrelated code

---

## 🎒 Prerequisites

- [ ] Completed [3.2 Understanding Agents](./02-agents)
- [ ] Have a real project directory and launched `opencode` from the repository root

---

## Core Concept

### How v2.6.7 Discovers and Updates Rules (Source-Verified)

OpenCode `v2.6.7` discovers and merges instruction files in four layers:

| Layer | Path | Notes |
| --- | --- | --- |
| **Global rules** | `~/.config/opencode/AGENTS.md` (falls back to `~/.claude/CLAUDE.md` if absent) | Personal preferences across repos; follows `$OPENCODE_CONFIG_DIR` when set |
| **Project & ancestor rules** | Walks upward from launch directory to repo root; prefers `AGENTS.md` per directory and falls back to `CLAUDE.md` only when absent | Shared team facts and verification commands |
| **Configured `instructions`** | Entries in `opencode.json` (relative paths, globs, absolute paths, `~/`, `http(s)://` URLs) | Remote URLs fetch only on config load (5 s timeout) and retain the last good copy on failure |
| **Subdirectory lazy discovery** | When the agent reads a file inside a subdirectory or `cd`s into it, OpenCode automatically walks upward and injects that subdirectory's `AGENTS.md` | **No need to cram every package's rules into the root file**—injected only when touched |

::: tip Three Easy-to-Miss v2.6.7 Engineering Details
1. **No restart needed after editing `AGENTS.md`**: A `100ms`-debounced file watcher reloads edits and injects only the **unified diff** (`renderUpdate`) into the active session.
2. **Compaction won't duplicate rules**: `/compact` explicitly excludes `AGENTS.md` content from summaries because the current file is re-injected cleanly.
3. **Oversized files are skipped**: Any single instruction file larger than `512 KiB` (`MAX_BYTES`) is ignored so huge docs don't crowd out conversation history.
:::

---

## Follow Along

### Step 1: Run `/init` in the Project Root

```bash
cd ~/your-project
opencode
```

Enter `/init` manually in the TUI prompt (there is no default keybind). You can also pass focus instructions:

```text
/init Focus on the exact lint -> typecheck -> test order and monorepo package boundaries; delete stale claims
```

In `v2.6.7`, the built-in `/init` prompt follows one strict rule: **"Every line should answer: 'Would an agent likely miss this without help?' If not, leave it out. When in doubt, omit."**

When `/init` runs, OpenCode:
- Trusts **executable sources of truth** (`package.json`, `pyproject.toml`, CI workflows, lockfiles, Makefiles) over prose whenever docs and scripts conflict;
- Reconciles existing instruction files (`AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, etc.);
- Improves an existing `AGENTS.md` **in place**—keeping verified guidance and removing fluff or stale claims rather than rewriting blindly.

<AdInArticle />

### Step 2: Review and Keep Only Non-Obvious Hard Facts

A strong `AGENTS.md` stays short and focuses on four concrete areas:

```markdown title="AGENTS.md"
# Orders Service

## Verification Commands (Run in Order)
- Single test: `pnpm --filter @app/orders test -- path/to/file.test.ts`
- Full check: `pnpm lint && pnpm typecheck && pnpm test`

## Package Boundaries & Gotchas
- After editing `packages/schema/`, run `pnpm codegen`; never hand-edit `generated/`
- Integration tests require local Redis (`127.0.0.1:6379`); see `.env.example` for CI env vars

## Change Discipline
- Touch only files directly required by the task; do not reformat unrelated files
- List impacted callers before modifying database migrations or public API fields
```

For global rule precedence and disabling `CLAUDE.md` fallback, see [2.4 Global Rules Configuration](/en/2-daily/04-global-rules).

---

## Why Does a Thicker Rules File Make Strong Models Worse?

One of the most common regressions teams hit after upgrading to late-2026 frontier models (such as `gpt-6.3-astra`, `DeepSeek V4 Pro`, or `GLM-5.4`) is **carrying over hundreds of lines of defensive rules and overlapping Skills originally written to babysit weaker models**.

Frontier models follow instructions very literally—for example, `v2.6.7`'s system prompts for `gpt-6.2` / `gpt-6.3` strictly defer to `AGENTS.md` and `SKILL.md` for subagent delegation. When those files are packed with stale workarounds, contradictory bans, or generic advice, you burn tokens on every turn and trap the model in hesitation loops.

### Audit Checklist: What to Cut vs. What to Keep

| Cut or Move Out | Keep Concise in `AGENTS.md` |
| --- | --- |
| Generic coding advice ("write clean maintainable code", "follow SOLID") | **Exact non-obvious commands** (single-file test runner, required `lint -> typecheck -> test` order) |
| Exhaustive directory trees (go stale fast; the agent can `glob` faster) | **Counter-intuitive repo conventions** (generated folders never to edit, read-only mirror repos) |
| Legacy workarounds for old bugs or frameworks you migrated away from | **Setup prerequisites & gotchas** (required local daemons, env vars that switch test vs. prod) |
| Long norms that only apply to one sub-package | **Split into `packages/<name>/AGENTS.md`** so `v2.6.7` lazy-loads them on demand |

::: tip 30-Second In-Place Diet
Run `/init` with an explicit pruning constraint:
```text
/init Audit the existing AGENTS.md against the real codebase and scripts. Delete stale claims, generic advice, and full directory trees. Keep only verification commands, package boundaries, and real gotchas under 60 lines.
```
:::

### Three Habits to Prevent "Blindly Pressing Yes" and Context Rot

Most "the AI got dumber after 10 rounds" complaints are **context rot** plus **missing verification gates**, not a sudden model drop:

1. **Align scope in `Plan` before running `Build`**: For non-trivial tasks, press `Shift+Tab` to switch to `Plan` first. Confirm **which files will change, which stay untouched, and which command verifies success**, then switch back to `Build`.
2. **Pin verification commands in `AGENTS.md`**: Giving the agent exact `lint -> typecheck -> test` commands lets it self-correct instead of making you eyeball ten rounds of regressions.
3. **Reset after 3 failed patch rounds**: Once a single tweak fails to converge after 3 retries, the transcript is polluted with bad diffs and dead ends. Distill the **root cause + reproduction** into 5 clean lines and run `/undo` or `/new`—a fresh session usually nails it in one turn.

---

## Advanced: Monorepos & `opencode.json` External Instructions

### Prefer Subdirectory `AGENTS.md` in Monorepos

In `v2.6.7`, placing frontend rules in `packages/web/AGENTS.md` and backend rules in `packages/api/AGENTS.md` keeps context lean: backend-only sessions never load frontend rules, and reading any file under `packages/web/` automatically lazy-loads its `AGENTS.md`.

### Use `opencode.json` `instructions` Only for Always-On Shared Docs

When a team standard or remote policy must apply unconditionally regardless of which file is read, add it to `instructions` in `opencode.json`:

```json title="opencode.json"
{
  "$schema": "https://opencode.ai/config.json",
  "instructions": [
    "CONTRIBUTING.md",
    "~/team-rules/security-baseline.md",
    "https://example.com/company-coding-standards.md"
  ]
}
```

### Link Long Specs Instead of Inlining Them

For detailed playbooks (API error codes, migration SOPs), keep a one-line pointer in `AGENTS.md` so the agent reads the full doc only when relevant:

```markdown title="AGENTS.md"
## Reference Docs (Read on Demand — Do Not Preload)
- REST API error codes & pagination: `docs/api-standards.md`
- Database migration & rollback checklist: `docs/db-migration.md`
```

---

## Checklist ✅

- [ ] `/init` generated or pruned a clean, verified `AGENTS.md`
- [ ] `AGENTS.md` states exact verification commands (unit test / lint / typecheck) and off-limits directories
- [ ] No generic filler or full file trees bloat the root file; package-specific rules live in subdirectories
- [ ] Asking in a fresh session "Which verification commands should run after editing code here?" matches `AGENTS.md`

---

## Common Pitfalls

| Issue | Cause | Solution |
| --- | --- | --- |
| AI ignores project rules | Launched outside the repo, or both `AGENTS.md` and `CLAUDE.md` exist while rules sit only in `CLAUDE.md` | Check launch directory; `AGENTS.md` suppresses same-directory `CLAUDE.md` fallback |
| Edited `AGENTS.md`—need to restart? | Assuming instructions are cached for the whole session | `v2.6.7` hot-reloads after a `100ms` debounce and sends only the diff |
| Huge rules file seems ignored | Exceeds the `512 KiB` per-file cap (`MAX_BYTES`) | Split into subdirectory `AGENTS.md` files or keep on-demand doc pointers |
| Edits keep regressing after 8–10 turns | Context rot from failed diffs in long threads | Summarize the root cause, `/undo` or `/new` for a clean context, and align in `Plan` (`Shift+Tab`) |

---

## Lesson Summary

1. `/init` focuses strictly on **high-signal facts an agent would otherwise miss** and can prune stale `AGENTS.md` files in place.
2. `v2.6.7` combines global/project rules with **subdirectory lazy-loading**, **diff-based hot reload**, compaction deduplication, and a `512 KiB` safety cap.
3. For strong modern models, slim down legacy rules periodically, align boundaries in `Plan`, pin verification commands, and start fresh with `/new` instead of fighting context rot.

<details>
<summary>OpenCode v2.6.7 source references</summary>

- [Built-in `/init` prompt (high-signal & in-place pruning rules)](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/command/initialize.txt)
- [Instruction fallback order & diff hot-reload `renderUpdate`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/instruction-discovery.ts#L127-L159)
- [Global/configured instruction watcher & 5 s remote URL timeout](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/config/plugin/instruction.ts#L165-L245)
- [Subdirectory lazy discovery & `MAX_BYTES = 512 KiB` cap](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/session/instructions.ts#L22-L185)
- [Excluding `AGENTS.md` from compaction summaries](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/session/compaction.ts#L245-L266)

</details>

---

## Next Lesson Preview

> Enter Stage 4 [Scenario Practice] and pick the track that matches your workflow:
> - ✍️ Content Creator → [A1 Writing Workflow](/en/4-scenarios/writer-workflow)
> - 💻 Developer → [B1 Development Daily](/en/4-scenarios/coder-daily)
> - 📊 Productivity Enthusiast → [C1 File Organization](/en/4-scenarios/office-files)
