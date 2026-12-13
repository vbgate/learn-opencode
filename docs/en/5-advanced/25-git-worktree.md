---
title: "Git Worktree: Parallel Branch Development | OpenCode Tutorial"
subtitle: "Stop stashing—run multiple branches from one repository"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.25"
duration: "22 minutes"
practice: "25 minutes"
level: "Advanced"
description: "Learn Git Worktree to check out multiple branches at once, skip stash conflicts, and run parallel AI sessions with /worktrees, Desktop, and --worktree."
tags:
  - "Git"
  - "worktree"
  - "Parallel Development"
  - "Branch Management"
  - "Desktop"
prerequisite:
  - "2.2 Managing Sessions"
  - "Git Basics"
---

# Git Worktree: Parallel Branch Development

> 💡 **In one sentence**: `git worktree` lets you check out multiple branches from the same repository at the same time—switching branches is just `cd`, with no stashing required.

---

## What You'll Learn

- Switch to another branch for urgent work without interrupting your current task
- Develop multiple feature branches in parallel with zero interference
- Start OpenCode sessions directly inside a worktree via TUI `/worktrees` or Desktop's New Session screen
- Ask AI to create, list, and delete worktrees in a single prompt
- Understand how worktrees compare to `stash` and `clone`, and pick the right workflow

---

## The Problem

You are halfway through implementing a feature on `feature/new-api`. Suddenly:

- Production breaks and you need to jump onto `hotfix` immediately
- A teammate sends over a PR you need to run locally
- You want to compare an implementation detail against an older version

The traditional workaround:

```bash
git stash            # Stash work in progress
git checkout hotfix  # Switch branches
# ... fix the bug ...
git checkout feature # Switch back
git stash pop        # Reapply changes (and risk merge conflicts!)
```

**Problems**:
- `git stash pop` can trigger conflicts
- You lose mental context and pay the cost of rebuilding your state
- Every branch switch forces you to tear down and re-create your working state

---

## When to Use This

- When you need: to work on multiple branches at once
- And you don't want: constant stashing, branch-switching, and state recovery

---

## 🎒 Prerequisites

> Make sure you have the following ready:

- [ ] Familiarity with basic Git branch operations
- [ ] Git 2.5 or later (released in 2015, so nearly every machine already has it)

```bash
git --version
# git version 2.43.0 (ok)
```

---

## Core Concepts

### What Is Git Worktree?

**Git Worktree**, introduced in Git 2.5, allows a **single repository** to maintain **multiple working directories**, each checked out to a different branch.

```
# Traditional: one directory can check out only one branch at a time
my-project/        ← either main or feature, never both

# Worktrees: multiple directories running branches in parallel
my-project/        ← main branch
my-project-hotfix/ ← hotfix branch (separate directory)
my-project-review/ ← PR branch (separate directory)
```

### Why Is It Better Than the Alternatives?

| Comparison | git stash | git clone | git worktree |
| --- | --- | --- | --- |
| Disk usage | None | High (full duplicate) | Low (shared `.git`) |
| Parallel branches | ❌ Sequential | ✅ Parallel | ✅ Parallel |
| Context preservation | ❌ Lost | ✅ Independent | ✅ Independent |
| Sync cost | None | High (`fetch` separately) | Low (shared data) |
| Best for | Quick switches (a few minutes) | Full physical isolation | Ongoing parallel development |

### How It Works

When you run `git worktree add ../hotfix hotfix-branch`:

1. **Creates a directory**: `../hotfix/`
2. **Checks out the branch**: populates the directory with files from `hotfix-branch`
3. **Links back to the repo**: `.git` inside the new directory is a **file** pointing to the main repository

```bash
# In the primary repo, .git is a directory
ls -la project/.git
drwxr-xr-x  .git/

# In a worktree, .git is a file
ls -la ../hotfix/.git
-rw-r--r--  .git  # Contents: gitdir: /path/to/project/.git/worktrees/hotfix
```

All worktrees share one Git object database:
- Commits made in any worktree are immediately visible to all others
- Running `git fetch` once updates every worktree

---

## Follow Along

### Step 1: Inspect Current Worktrees

**Why**  
Check the repository's current working-tree layout.

```bash
cd your-project
git worktree list
```

**You should see**:

```
/path/to/your-project  abc1234 [main]
```

A single line means only the default working directory exists.

---

### Step 2: Create a New Worktree

**Why**  
Work on another branch without disturbing your current edits.

Suppose you are on `main` and need to patch a bug on `hotfix/login`:

```bash
# Syntax: git worktree add <path> <branch>
git worktree add ../my-project-hotfix hotfix/login
```

**You should see**:

```
Preparing worktree (checking out 'hotfix/login')
HEAD is now at abc1234 Fix login validation
```

::: tip Recommended directory layout
Place manual worktrees in a **sibling directory** (`../project-branch`), not inside the project itself.

❌ Avoid: `git worktree add ./hotfix`  
✅ Recommended: `git worktree add ../my-project-hotfix`
:::

---

### Step 3: Work Inside the Worktree

**Why**  
Use an isolated development environment that never collides with your primary checkout.

```bash
# Switch to the new directory
cd ../my-project-hotfix

# You are now on hotfix/login
git branch
# * hotfix/login

# Develop and commit as usual
git add .
git commit -m "Fix login validation bug"
git push
```

Meanwhile, your **original directory** remains completely untouched:

```bash
cd ../your-project
git status
# Still exactly where you left it, uncommitted edits intact
```

---

### Step 4: List All Worktrees

**Why**  
Verify all active working trees.

```bash
git worktree list
```

**You should see**:

```
/path/to/your-project       abc1234 [main]
/path/to/my-project-hotfix  def5678 [hotfix/login]
```

---

### Step 5: Remove a Worktree

**Why**  
Clean up once the task is done so stale worktrees don't pile up.

```bash
# Return to the primary directory
cd /path/to/your-project

# Remove the worktree
git worktree remove ../my-project-hotfix
```

**You should see**: the directory disappears, and `git worktree list` is back to a single line.

If uncommitted changes remain inside, force removal:

```bash
git worktree remove --force ../my-project-hotfix
```

---

### Step 6: Let OpenCode Manage Worktrees

**Why**  
Running `git worktree add` manually works just fine. Handing management over to OpenCode adds four advantages: directories are registered in your project inventory, startup scripts run automatically right after creation, you can switch and clean up from the UI, and AI can manage worktrees directly. `v2.5.1` offers three entry points—pick the one that fits your interface.

::: warning `/workspaces` from v1 Tutorials Has Been Renamed
`v2.5.1` no longer has a `/workspaces` command and no longer reads the `OPENCODE_EXPERIMENTAL_WORKSPACES` environment variable (both remain only in v1 docs). In the terminal, use `/worktrees`—no experimental flag required.
:::

#### Entry Point 1: Terminal TUI `/worktrees`

In any session, type:

```
/worktrees
```

**You should see**: a dialog titled `Worktrees` listing the project's primary directory and every registered worktree, with your current location pinned at the top.

| Key | Action | Description |
| --- | --- | --- |
| <kbd>Ctrl</kbd>+<kbd>A</kbd> | new | Create a worktree. Enter a name, leave blank for a random name, or press <kbd>Tab</kbd> to generate one. When opened from Home, creation waits until you send your first message and the new session lands inside it; when opened inside an active session, it creates immediately and jumps to Home in the new directory |
| <kbd>Ctrl</kbd>+<kbd>M</kbd> | move | Move the current session to the selected directory (shown only when opened inside a session) |
| <kbd>Ctrl</kbd>+<kbd>D</kbd> | delete | Delete the selected worktree (press twice to confirm) |
| <kbd>Ctrl</kbd>+<kbd>R</kbd> | refresh | Re-run `git worktree list` to synchronize the latest state |

Three important details:
- Opening the dialog triggers a refresh automatically, so worktrees you created manually in Step 2 show up too
- Only strategy-backed worktrees can be deleted: those created by OpenCode, plus Git worktrees discovered during refresh (including ones created manually via `git worktree add`). The project's primary checkout row and session subdirectory rows cannot be deleted
- If a worktree contains uncommitted changes, the first deletion attempt fails and prompts `Delete worktree? This worktree has file changes. Do you want to delete it anyway?`; select `delete` to force removal

You can also reach this list from the **Open** dialog: press <kbd>Ctrl</kbd>+<kbd>O</kbd>, highlight a project, press <kbd>→</kbd> (**Show project worktrees**), then press <kbd>Ctrl</kbd>+<kbd>N</kbd> (**New worktree**). Enter a name (or leave blank for a random one) and press Enter—it creates immediately and switches into the new directory.

#### Entry Point 2: Desktop New Session Screen

Desktop's New Session screen includes a native worktree picker. Starting in `v2.2.2`, clicking the branch button opens the current project's worktree list directly without picking a project first; `v2.2.5` added dedicated keyboard shortcuts. This control appears only for Git projects.

**A. Pick an existing worktree—or create a new one**

1. Open a **New Session** tab and select a Git project
2. Below the input box, to the right of the project name, click the button with the branch icon showing the active branch (such as `main`)
3. Choose a destination from the dropdown

**You should see** three sections from top to bottom:

| Item | Meaning |
| --- | --- |
| Project name | Primary checkout—the project's original directory |
| `New worktree` | Creates a new worktree when you send the first message |
| Individual directory names | Existing worktrees |

Choosing the primary checkout or an existing worktree updates the path displayed on the right below the composer, and the session runs in that directory. Choosing `New worktree` hides the path temporarily until you send your first message and the new directory is created.

| Action | macOS | Windows / Linux | Command Palette Name |
| --- | --- | --- | --- |
| Open worktree selector | <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>O</kbd> | <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>O</kbd> | Choose worktree |
| Choose base branch | <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>B</kbd> | <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>B</kbd> | Choose base branch |
| Cycle session location | <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>L</kbd> | <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>L</kbd> | Cycle session location |

**B. After choosing `New worktree`, pick a base branch**

Once you select `New worktree`, the branch button turns into a base branch selector. By default it inherits the primary checkout's current branch, showing `from main`; it displays `Choose base branch` only when the primary checkout has no branch name (for example, detached HEAD). Click it or press <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>B</kbd> to change the base—the first entry is `Use main checkout` (returns to the primary checkout without creating a worktree), followed by filterable branch names. This shortcut is active only while the base branch selector is visible. Pick your branch, then send your first message.

**C. What happens when you send your first message**

1. OpenCode runs `git worktree add --detach -- <directory> <base>`, creating the new directory at the base commit. The base is the branch chosen in the base branch selector; when no branch is supplied (such as a detached primary checkout, or via TUI, CLI, or Agent entry points), it uses the current `HEAD`
2. Runs the project's **Worktree startup script** inside the new directory (if configured—see below)
3. Creates the session inside the new directory

::: warning New Worktrees Start in Detached HEAD State (No Branch Name)
`v2.5.1` creates worktrees with `--detach`, so the new directory sits on the base commit without creating a branch automatically. If you want your commits on a named branch, create one once inside:

```bash
git switch -c feature/my-task
```
:::

#### Entry Point 3: CLI `--worktree`

To run a one-off task inside a clean worktree from a script or CI job, pass `--worktree` (short form `-w`) to `opencode run`:

```bash
# Worktree with a random name
opencode run --worktree "Fix the login validation bug"

# Worktree with an explicit name
opencode run --worktree=fix-login "Fix the login validation bug"
```

**You should see**: a line reading `worktree <new-directory-path>` printed first before the task begins.

- The name **must** be attached with `=`: `--worktree=fix-login`. If you write `--worktree fix-login "task"`, `fix-login` is parsed as part of the prompt text and the worktree gets a random name
- `--worktree` can only start a new session; combining it with `--continue` or `--session` exits immediately with an error
- If you invoke the command from a project subdirectory, the matching subdirectory inside the new worktree is preserved as the session directory

For more `opencode run` scripting patterns, see [CLI Automation](/en/5-advanced/24-cli-automation).

#### Let AI Handle It Directly

You can also ask inside a session:

```
Create a worktree named fix-login, fix the login bug inside it, and delete it when done
```

OpenCode gives the agent three built-in tools: `worktree_create` (creates a worktree and returns its directory), `worktree_list` (lists the project's worktrees), and `worktree_remove` (deletes a worktree). Because deletion alters files on disk, it requests permission confirmation just like a file edit. These three tools are exposed only in local environments, and `worktree_create` requires a name.

**You should see**: calling `worktree_create` returns `Created worktree in <directory>.`; calling `worktree_remove` pops up an edit permission confirmation.

::: details In the Source Code, `workspace` and `worktree` Are Two Different Things
In `v2.5.1`, `packages/core/src/worktree.ts` and `worktree/` handle Git worktrees (create, remove, discover) with a single built-in `git` strategy. `packages/core/src/workspace.ts` manages something completely separate: logical workspaces hosted by environment providers (create, connect, suspend on idle, destroy). The v1 workspace adapters and `control-plane/` directory no longer exist in v2.
:::

---

## Worktree Configuration in `v2.5.1`

### Only One Config Option: `worktree.directory`

```jsonc
{
  // Parent directory for new worktrees. Relative paths resolve from the primary checkout; ~/ is supported
  "worktree": { "directory": "../.worktrees" }
}
```

- When unset, OpenCode stores worktrees under its data directory: `<data-dir>/worktree/<first-6-chars-of-project-id>/<name>`
- Leaving the name blank generates a random one; naming collisions automatically try `-2`, `-3`, ... up to `-10`, returning an error if all are taken
- The "sibling directory" guideline above is a convention for manual `git` commands. Because OpenCode tracks and cleans up its own worktrees, keeping them in the default location works fine too

### Configure a "Worktree Startup Script" for a Project

A worktree is a clean checkout, so untracked files like `node_modules` and `.env` do not carry over. In Desktop, you can configure a startup script per project under **Settings › Projects › select project › Worktree startup script**—for example:

```bash
cp "$OPENCODE_WORKTREE_BASE/.env" .   # Copy .env from the primary checkout
bun install                           # Install dependencies
```

- The script executes inside the new worktree directory (wrapped in `bash -lc` on non-Windows systems)
- `$OPENCODE_WORKTREE_BASE` is the primary checkout directory; `$OPENCODE_WORKTREE_PATH` is the newly created worktree directory
- If the script fails, OpenCode removes the newly created worktree and fails the creation step

### Desktop Preference: Always Start New Sessions in a New Worktree

To isolate every new session automatically, open **Settings › Preferences**, locate the General section, and set **Default environment** to `New worktree`. See [OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app) for full details.

---

## Cleanup: What Gets Deleted vs. What Stays

| Entry Point | Behavior |
| --- | --- |
| <kbd>Ctrl</kbd>+<kbd>D</kbd> in TUI `/worktrees` | Deletes strategy-backed worktrees, including OpenCode-created ones and external Git worktrees discovered on refresh; primary checkout and subdirectory rows cannot be deleted. Fails first if uncommitted changes exist, then force-deletes after a second confirmation |
| Desktop: **Settings › Worktrees** | Filter by project; each row shows linked session count and last active time, with individual delete buttons |
| Desktop bulk: **Delete worktrees without sessions** | Removes only worktrees with no linked sessions; preserves any with unmerged changes, currently in use, or whose primary directory is missing so status can't be verified |
| Desktop bulk: **Delete all worktrees** | Targets all worktrees matching the current filter; preserves any with unmerged changes, linked sessions, currently in use, or unverifiable status |
| Agent's `worktree_remove` | Requires edit permission confirmation |

Three things to keep in mind:
- Deleting a worktree never deletes session history. The session remains accessible, though its directory is gone; reopening it in TUI shows `Session location unavailable`, where **Choose directory** lets you relocate it or recreate a worktree on the spot
- In Desktop, if an unsent draft tab points to a deleted directory, removing that worktree automatically points the draft back to the project's primary directory
- Directories wiped manually with `rm -rf` drop out of the TUI list after refreshing with <kbd>Ctrl</kbd>+<kbd>R</kbd>

### Closing a Project Closes All of Its Worktree Tabs Together

Starting in `v2.5.0`, opening **Settings › Projects**, clicking `...` on a project, and choosing **Close** closes every tab belonging to that project on the active server—including session tabs running inside any of its worktree directories—and removes the project from the active list. Neither files nor sessions are deleted. See [OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app) for full details.

---

## Checklist ✅

- [ ] Understand what a worktree is and why it beats `stash` or `clone`
- [ ] Create a new worktree with `git worktree add`
- [ ] Inspect all active worktrees with `git worktree list`
- [ ] Remove a worktree cleanly with `git worktree remove`
- [ ] Create a worktree and start a session inside it via TUI `/worktrees` or Desktop's New Session screen
- [ ] Remember that new OpenCode worktrees start in detached HEAD state and require `git switch -c` for a named branch

---

## Advanced: Best Practices

### 1. Bare Repository Pattern

If you consistently juggle multiple worktrees, consider the **bare repository** layout:

```bash
# Clone as a bare repository (no working tree)
git clone --bare git@github.com:user/repo.git repo.git

cd repo.git

# Create worktrees (using branch names as directory names)
git worktree add main main
git worktree add ../feature feature-branch
git worktree add ../hotfix hotfix-branch
```

Directory structure:

```
code/
├── repo.git/       # Bare repo (.git data only)
│   └── main/       # worktree: main branch
├── feature/        # worktree: feature branch
└── hotfix/         # worktree: hotfix branch
```

**Advantages**:
- Every branch is a peer—no special "primary" vs. "secondary" checkout
- Clean layout where branch name = directory name
- One `fetch` refreshes every worktree

### 2. Naming Conventions

| Style | Example | Best For |
| --- | --- | --- |
| Project-branch | `my-project-hotfix` | Short-lived worktrees |
| Branch name directly | `feature/login` | Bare repository pattern |
| Project + purpose | `my-project-review` | Dedicated PR review worktree |

### 3. Clean Up Regularly

Make it a habit to remove a worktree right after its branch merges:

```bash
# Remove the worktree for a merged branch
git worktree remove ../feature-done
git branch -d feature-done

# Prune orphaned records (for example, after manually running rm -rf)
git worktree prune
```

### 4. Pair with Your IDE

Each worktree opens as a **standalone project**:

```bash
# VS Code
code ../my-project-hotfix

# IntelliJ
# Open → select the directory
```

Each branch keeps its own:
- Run configurations
- Breakpoints
- Open tabs

### 5. Run Long-Running Tasks Inside a Worktree

Run multi-turn autonomous workflows like `/goal` inside a dedicated worktree so your primary checkout stays spotless—if you don't like the result, just remove the worktree. When running parallel tasks that touch overlapping files, give each stream its own worktree so they never overwrite one another. See [/goal & Background Subagents](/en/3-workflow/04-goal-mode).

---

## Common Pitfalls

### ⚠️ The Same Branch Cannot Be Checked Out Twice

```bash
# Assuming main is already checked out in the primary directory
git worktree add ../another-main main
# fatal: 'main' is already checked out at '/path/to/project'
```

**Fix**: create a new branch:

```bash
git worktree add -b hotfix/from-main ../hotfix main
```

### ⚠️ Don't Place Worktree Directories Inside the Project

```bash
# ❌ Wrong: creates a directory inside the project
git worktree add ./hotfix branch-name

# ✅ Right: sibling directory
git worktree add ../project-hotfix branch-name
```

Nesting it inside leads to:
- Tangled `.gitignore` behavior
- Broken relative paths in tooling scripts
- Confusion over what belongs to the main checkout

### ⚠️ `node_modules` Is Duplicated

Every worktree is its own working directory, so dependencies must be **installed per worktree**:

```bash
cd ../project-hotfix
npm install  # or pnpm install
```

On large codebases, this is the main time overhead.

**Mitigations**:
- Set up a project Worktree startup script (above) to install automatically on creation
- Use pnpm's global content-addressable store (hard links save disk space)
- Configure a shared dependency cache directory

### ⚠️ `stash` Is Global

All worktrees share a single stash stack:

```bash
# Stash inside worktree A
git stash push -m "WIP feature"

# Visible from worktree B too
git stash list
```

That easily causes mix-ups. Recommendation: **if you use worktrees, avoid `git stash`**.

### ⚠️ OpenCode-Specific Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Typing `/workspaces` does nothing | Renamed to `/worktrees` in v2 | Use `/worktrees` |
| Setting `OPENCODE_EXPERIMENTAL_WORKSPACES=1` has no effect | v2 no longer reads this variable | Use `/worktrees` directly—no flag needed |
| No branch button in Desktop's New Session screen | The selected project is not a Git repository | Run `git init` or select a Git project |
| `git status` shows detached HEAD in a new worktree | OpenCode creates worktrees with `git worktree add --detach` | Run `git switch -c <branch-name>` |
| `delete` is disabled on a row in TUI `/worktrees` | That row is the primary checkout or a session subdirectory—or a manual worktree whose strategy hasn't been refreshed yet | Press <kbd>Ctrl</kbd>+<kbd>R</kbd> to refresh; the primary checkout is intentionally protected |
| New worktree is missing `.env` or dependencies | A worktree is a clean checkout and omits untracked local files | Configure a Worktree startup script |
| Old session won't open after deleting its worktree | Session history is intact, but its directory no longer exists | Select `Choose directory` at the prompt to move it or recreate the worktree |

---

## Real-World Scenarios

### Scenario 1: Urgent Bug Fix

```
You are building a feature on feature/new-api
→ Product: "Production is down!"
→ git worktree add ../hotfix hotfix/urgent
→ cd ../hotfix, patch, deploy
→ cd ../feature, pick up right where you left off
```

### Scenario 2: PR Review

```
Teammate: "Can you review this PR?"
→ git fetch origin
→ git worktree add ../review origin/their-branch
→ cd ../review, run tests, inspect code
→ Review complete, remove the worktree
```

### Scenario 3: Side-by-Side Comparison Testing

```
You want to compare old vs. new implementations
→ git worktree add ../old-version v1.0.0
→ git worktree add ../new-version v2.0.0
→ Run both directories side by side and compare results
```

---

## Command Cheat Sheet

| Command | Purpose |
| --- | --- |
| `git worktree add <path> <branch>` | Create a worktree |
| `git worktree add -b <new-branch> <path>` | Create a new branch and worktree |
| `git worktree list` | List all worktrees |
| `git worktree remove <path>` | Remove a worktree |
| `git worktree remove --force <path>` | Force removal with uncommitted changes |
| `git worktree prune` | Clean up orphaned records |
| `git worktree lock <path>` | Lock to prevent accidental removal |
| `git worktree move <path> <new-path>` | Move a worktree |

### OpenCode Worktree Quick Reference

| What You Want to Do | How |
| --- | --- |
| Create, switch, or delete worktrees in TUI | `/worktrees` |
| Open a project's worktrees from the TUI Open dialog | <kbd>Ctrl</kbd>+<kbd>O</kbd>, select project, press <kbd>→</kbd> |
| Choose a worktree in Desktop | <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>O</kbd> / <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>O</kbd> |
| Choose a base branch in Desktop | <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>B</kbd> / <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>B</kbd> |
| Run a CLI task inside a fresh worktree | `opencode run --worktree[=name] "task"` |
| Ask an agent to create a worktree | Ask in chat—the agent uses `worktree_create` |
| Bulk cleanup | Desktop: **Settings › Worktrees** |

---

## Lesson Summary

| Concept | Key Takeaway |
| --- | --- |
| **What it is** | One repository, multiple working directories, shared `.git` data |
| **What it solves** | High branch-switching cost, `stash` conflicts, and disk waste from extra clones |
| **When to use it** | Urgent hotfixes, parallel feature work, PR reviews, and comparison testing |
| **Best practices** | Bare repository layout, clear naming, and regular cleanup |
| **Configuration** | `worktree.directory` sets the parent folder; projects can define startup scripts |
| **OpenCode integration** | TUI `/worktrees`, Desktop New Session screen, `opencode run --worktree`, and agent `worktree_*` tools |

---

## Related Lessons

- [OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app) — Projects & Worktrees settings pages, Default environment, and built-in browser
- [/goal & Background Subagents](/en/3-workflow/04-goal-mode) — Isolate long-running tasks and concurrent file edits in dedicated worktrees
- [CLI Automation](/en/5-advanced/24-cli-automation) — Scripting workflows with `opencode run`
- [Managing Sessions](/en/2-daily/02-sessions) — Creating, switching, and compacting sessions

---

## Next Lesson

> Next, we'll explore **[Appendix: Experimental Features Overview](/en/appendix/experimental-features)**.
>
> You'll learn:
> - The complete list of experimental features
> - Which flags are worth enabling on demand
> - Environment variable configuration tips

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| `worktree.directory` config schema | [`packages/schema/src/config/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/worktree.ts#L5-L10) | 5-10 |
| Top-level `worktree` config binding | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L114-L116) | 114-116 |
| `~/` and relative path resolution | [`packages/core/src/config/plugin/observers.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/observers.ts#L137-L158) | 137-158 |
| Strategy interface, default directory, and built-in strategy registration | [`packages/core/src/worktree/strategies.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/worktree/strategies.ts#L15-L68) | 15-68 |
| Built-in `git` strategy (create, remove, list) | [`packages/core/src/worktree/git.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/worktree/git.ts#L10-L39) | 10-39 |
| `git worktree add --detach` / `remove` / `list --porcelain` | [`packages/core/src/git.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/git.ts#L1399-L1444) | 1399-1444 |
| Worktree inventory CRUD | [`packages/core/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/worktree.ts#L139-L191) | 139-191 |
| Creation flow, startup script, and environment variables | [`packages/core/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/worktree.ts#L209-L268) | 209-268 |
| Removal flow and forced deletion | [`packages/core/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/worktree.ts#L270-L307) | 270-307 |
| Rediscovery and pruning stale records | [`packages/core/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/worktree.ts#L309-L365) | 309-365 |
| Create and remove input schemas | [`packages/schema/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/worktree.ts#L11-L27) | 11-27 |
| Project `commands.start` schema | [`packages/schema/src/project.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/project.ts#L26-L31) | 26-31 |
| `worktree_create` / `worktree_list` / `worktree_remove` tools | [`packages/core/src/tool/plugin/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/opencode.ts#L188-L243) | 188-243 |
| `opencode run --worktree` flag definition | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L420-L445) | 420-445 |
| `--worktree` value requires `=` separator | [`packages/cli/src/framework/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/framework/flag.ts#L3-L12) | 3-12 |
| `--worktree` mutual exclusion with `--continue` / `--session` | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L59-L62) | 59-62 |
| Creating worktree and routing session to new directory | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L89-L100) / [`packages/cli/src/session-target.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/session-target.ts#L135-L159) | 89-100, 135-159 |
| TUI `/worktrees` command | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L713-L722) | 713-722 |
| TUI Open dialog and Worktrees dialog keybinds | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L112-L112) / [`277-281`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L277-L281) | 112, 277-281 |
| TUI Worktrees dialog: list, delete confirmation, create, and move | [`packages/tui/src/component/dialog-workspaces.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-workspaces.tsx#L126-L200) / [`226-319`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-workspaces.tsx#L226-L319) / [`373-403`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-workspaces.tsx#L373-L403) | 126-200, 226-319, 373-403 |
| TUI naming dialog (`Tab` generates random name) | [`packages/tui/src/component/dialog-worktree-name.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-worktree-name.tsx#L6-L23) | 6-23 |
| TUI Open dialog: Show project worktrees and `ctrl+n` | [`packages/tui/src/component/dialog-open.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-open.tsx#L383-L418) / [`449-480`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-open.tsx#L449-L480) | 383-418, 449-480 |
| TUI worktree creation: deferred from Home until first message, immediate in session | [`packages/tui/src/component/prompt/move.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/move.tsx#L30-L62) / [`64-113`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/move.tsx#L64-L113) / [`134-144`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/move.tsx#L134-L144) / [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1382-L1408) | 30-62, 64-113, 134-144, 1382-1408 |
| Recovery when session directory is missing | [`packages/tui/src/routes/session/location-missing.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/location-missing.tsx#L14-L81) | 14-81 |
| Branch label on session tabs | [`packages/tui/src/context/session-tabs-model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/context/session-tabs-model.ts#L14-L22) | 14-22 |
| Desktop entry shown only for Git projects | [`packages/app/src/new-session/view.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/view.tsx#L117-L128) | 117-128 |
| Choose worktree and `mod+alt+o` | [`packages/app/src/new-session/view.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/view.tsx#L197-L219) | 197-219 |
| Branch button and active branch label | [`packages/app/src/new-session/view.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/view.tsx#L264-L268) / [`308-377`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/view.tsx#L308-L377) | 264-268, 308-377 |
| Choose base branch and `mod+alt+b` | [`packages/app/src/new-session/workspace/selector.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/workspace/selector.tsx#L84-L92) | 84-92 |
| Base branch list (including Use main checkout) | [`packages/app/src/new-session/workspace/selector.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/workspace/selector.tsx#L116-L122) / [`180-222`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/workspace/selector.tsx#L180-L222) | 116-122, 180-222 |
| Cycle session location and `mod+alt+l` | [`packages/app/src/new-session/commands.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/commands.tsx#L42-L49) / [`packages/app/src/new-session/workspace/controller.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/workspace/controller.ts#L55-L61) | 42-49, 55-61 |
| Three destination categories in picker dialog | [`packages/app/src/new-session/location/dialog.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/location/dialog.tsx#L206-L231) / [`296-302`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/location/dialog.tsx#L296-L302) | 206-231, 296-302 |
| Creating worktree on first message | [`packages/app/src/new-session/composer-adapter.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/composer-adapter.ts#L163-L181) / [`packages/app/src/workspaces/create.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/workspaces/create.ts#L4-L23) | 163-181, 4-23 |
| Settings Projects / Worktrees pages | [`packages/app/src/settings/shell.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/shell.tsx#L50-L58) / [`77-81`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/shell.tsx#L77-L81) | 50-58, 77-81 |
| Worktrees page: pre-delete checks and bulk removal | [`packages/app/src/settings/workspaces/workspaces.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/workspaces/workspaces.tsx#L208-L280) | 208-280 |
| Worktrees page: draft tab fallback to primary directory after deletion | [`packages/app/src/settings/workspaces/workspaces.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/workspaces/workspaces.tsx#L362-L376) | 362-376 |
| Worktrees page: bulk deletion menu | [`packages/app/src/settings/workspaces/workspaces.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/workspaces/workspaces.tsx#L485-L508) | 485-508 |
| Closing a project (Close menu and closing all linked tabs) | [`packages/app/src/settings/workspaces/project-options.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/workspaces/project-options.tsx#L74-L82) / [`packages/app/src/shell/tabs/project-sessions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/shell/tabs/project-sessions.ts#L61-L88) | 74-82, 61-88 |
| Mapping tabs to projects (including worktree directories) | [`packages/app/src/shell/tabs/project-sessions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/shell/tabs/project-sessions.ts#L9-L24) | 9-24 |
| Default environment preference | [`packages/app/src/settings/general/general.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/general/general.tsx#L47-L72) | 47-72 |
| Worktree startup script input field | [`packages/app/src/settings/workspaces/project.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/workspaces/project.tsx#L170-L193) | 170-193 |
| UI copy (English) | [`packages/app/src/runtime/i18n/en.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/en.ts#L93-L93) / [`135-136`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/en.ts#L135-L136) / [`909-914`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/en.ts#L909-L914) / [`1759`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/en.ts#L1759-L1759) / [`1772-1807`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/en.ts#L1772-L1807) | 93, 135-136, 909-914, 1759, 1772-1807 |
| UI copy (Chinese) | [`packages/app/src/runtime/i18n/zh.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/zh.ts#L97-L97) / [`564`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/zh.ts#L564-L564) / [`613`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/zh.ts#L613-L613) / [`640`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/zh.ts#L640-L640) / [`896`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/zh.ts#L896-L896) / [`910`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/zh.ts#L910-L910) / [`1178`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/zh.ts#L1178-L1178) | 97, 564, 613, 640, 896, 910, 1178 |
| `workspace` vs. `worktree` as separate concepts | [`packages/core/src/workspace.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/workspace.ts#L112-L149) / [`packages/core/src/workspace/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/workspace/provider.ts#L22-L65) | 112-149, 22-65 |
| HTTP endpoints (list / create / remove / refresh) | [`packages/core/src/plugin/skill/opencode/api/worktree.md`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/skill/opencode/api/worktree.md) | Full file |

**Key constants**:
- Default directory `path.join(global.data, "worktree", project.id.slice(0, 6))`: parent directory for new worktrees when `worktree.directory` is unset
- Strategy ID `git`: the sole built-in worktree strategy in `v2.5.1`
- Collision suffix up to `-10`: fails if all suffixes are taken

**Key functions**:
- `Worktree.create()`: creates the directory, registers it in the inventory, and runs the startup script
- `Worktree.remove()`: removes via the registered strategy; when the repo cannot be found, only forced removal wipes the directory
- `Worktree.refresh()`: rediscovers worktrees via `git worktree list --porcelain` and prunes records whose directories no longer exist
- `closeProject()`: closes tabs for the project and all sessions inside its worktree directories

</details>
