---
title: "Git Worktree: Parallel Branch Development | OpenCode Tutorial"
subtitle: "Stop stashing—run multiple branches from one repository"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.25"
duration: "22 minutes"
practice: "25 minutes"
level: "Advanced"
description: "Learn Git Worktree to check out multiple branches in one repo, skip stash conflicts, and run parallel AI sessions with /worktrees, Desktop, and --worktree."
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
- Start OpenCode sessions directly inside a worktree via the TUI's `/worktrees` or Desktop's New Session screen
- Have AI create, list, and delete worktrees on its own from a single prompt
- Know how a worktree nested inside the main repository loads local plugins
- Understand how worktrees compare to `stash` and `clone`, and pick the right approach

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
When you run `git worktree add` by hand, the convention is to place the worktree in a **sibling directory** (`../project-branch`), which keeps the directory structure readable at a glance.

❌ Not recommended: `git worktree add ./hotfix`  
✅ Recommended: `git worktree add ../my-project-hotfix`

Placing it inside the project works too—OpenCode itself supports this "nested worktree" setup; it just takes two small extra steps. See "Worktrees Nested Inside the Main Repository" below.
:::

---

### Step 3: Work Inside the Worktree

**Why**  
Work in an isolated development environment where nothing interferes with anything else.

```bash
# Switch to the new directory
cd ../my-project-hotfix

# You are now on the hotfix/login branch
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
Confirm your list of working trees.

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
Running `git worktree add` manually works just fine. Handing management over to OpenCode adds four advantages: directories are registered in your project inventory, startup scripts run automatically right after creation, you can switch and clean up from the UI, and AI can manage worktrees directly. `v2.6.3` offers three entry points—pick the one that fits your interface.

::: warning `/workspaces` from v1 Tutorials Has Been Renamed
The `v2.6.3` source has no `/workspaces` command and no longer reads the `OPENCODE_EXPERIMENTAL_WORKSPACES` environment variable (both survive only in v1 docs). In the terminal, the equivalent is `/worktrees`—no experimental flag required.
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

Desktop's New Session screen ships with its own worktree picker. Below the input box sits a location row: the project name button, a branch button with a branch icon, and the directory path on the right. In `v2.6.3`, clicking the branch button opens the current project's worktree list directly—no need to pick a project first. This entry point appears only for Git projects.

**A. Pick an Existing Worktree—or Create a New One**

1. Open a **New Session** tab and select a Git project
2. Below the input box, to the right of the project name, click the button with the branch icon showing the current branch name (for example, `main`)
3. Pick a destination from the list that pops up

**You should see**: a list under the `Worktrees` section heading, with a search box (`Search worktrees`) at the top and three kinds of entries from top to bottom:

| List Entry | Meaning |
| --- | --- |
| Project name, with the primary checkout path on the line below | The primary checkout—the project's original directory |
| `New worktree`, with the description `Creates isolated copy from current checkout` | Creates a new worktree when you send the first message |
| Each worktree's directory name, with the full path on the line below | An existing worktree |

Choosing the primary checkout or an existing worktree updates the path on the right, and the session runs in the selected directory.

| Action | macOS | Windows / Linux | Name in the UI |
| --- | --- | --- | --- |
| Open the worktree list | <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>O</kbd> | <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>O</kbd> | Choose worktree |
| Choose the base branch | <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>B</kbd> | <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>B</kbd> | Choose base branch |
| Cycle through session locations | <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>L</kbd> | <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>L</kbd> | Cycle session location |

These three shortcuts work only while you are on the New Session page and the current project is a Git repository; they do nothing while the settings window or the project switcher is open. `Cycle session location` goes in this order: primary checkout → `New worktree` → the most recently used existing worktree (if it is still in the list) → back to the primary checkout.

**B. After Choosing New Worktree, Pick a Base Branch**

After you select `New worktree` in the list, the directory is not created yet; the branch button turns into a base branch selector that reads `from main`. It inherits the primary checkout's current branch by default. When the primary checkout has no branch name (for example, in detached HEAD state), the button shows `No branch` before you choose.

Click it or press <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>B</kbd> to change the selection. In the small panel that pops up:

- The first row is `Use main checkout`: go back to the primary checkout without creating anything
- Below it are the branches, with a check mark after the selected one
- There is a search box at the top of the panel (`Search branches`). The server returns at most 50 branches per query, so type a keyword to filter when you have many branches

Use the up and down arrows to select, Enter to confirm, and `Esc` to close and return focus to the input box. Pick the branch, then send your first message.

::: details Pressing Cmd+Opt+B Before Choosing New Worktree
This opens the branch search list (the Branches step of the project switcher, which also accepts a keyword filter). Selecting a branch there immediately turns the current new session into a new worktree based on that branch, and the branch button changes to `from <branch-name>`.
:::

**C. What Happens When You Send the First Message**

1. OpenCode calls `POST /api/worktree` (with `projectID`, `from`, and an optional `branch`), and the server runs `git worktree add --detach -- <directory> <base>`, creating the new directory at the base commit. The base is the branch chosen in the base branch selector; when none was chosen, the primary checkout's current `HEAD` is used
2. The project's Worktree startup script runs inside the new directory (if configured—see below). The server waits for the script to finish before responding, so this step can take up to 10 minutes on the Desktop side
3. The session is created inside the new directory

::: warning New Worktrees Are Detached HEAD—No Branch Name
`v2.6.3` creates worktrees with `--detach`, so the new directory sits on the base commit and no branch is created automatically. To put your changes on a named branch, create one once you are inside:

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
In `v2.6.3`, `packages/core/src/worktree.ts` and the `worktree/` directory handle Git worktrees (create, remove, discover) with a single built-in `git` strategy. `packages/core/src/workspace.ts` manages something completely separate: logical workspaces hosted by environment providers (create, connect, suspend on idle, destroy). The v1 workspace adapters and `control-plane/` directory no longer exist in v2.
:::

---

## Worktree Configuration in `v2.6.3`

### Only One Config Option: `worktree.directory`

```jsonc
{
  // Parent directory for new worktrees. Relative paths resolve from the primary checkout; ~/ is supported
  "worktree": { "directory": "../.worktrees" }
}
```

- When unset, OpenCode stores worktrees under its data directory: `<data-dir>/worktree/<first-6-chars-of-project-id>/<name>`
- Leaving the name blank generates a random one; naming collisions automatically try `-2`, `-3`, ... up to `-10`, returning an error if all are taken
- This directory governs worktrees OpenCode creates itself (whether from Desktop, the TUI, `opencode run --worktree`, or the Agent tools). Directories you create by hand with `git worktree add` are not bound by it and are still recognized after a refresh

### Configure a "Worktree Startup Script" for a Project

A worktree is a fresh checkout, so `node_modules` and `.env` do not carry over. In Desktop, you can give each project a startup script that runs automatically every time a worktree is created. You'll find it under **Settings › Projects › click the project row (or `...` at the end of the row › Edit) › General › Worktree startup script**—for example:

```bash
cp "$OPENCODE_WORKTREE_BASE/.env" .   # Copy .env from the primary directory
bun install                           # Install dependencies
```

- The script executes inside the new worktree directory, wrapped in `bash -lc` on non-Windows systems
- `$OPENCODE_WORKTREE_BASE` is the primary checkout directory; `$OPENCODE_WORKTREE_PATH` is the newly created worktree directory. The settings page lists these two lines as well
- If the script fails, OpenCode removes the just-created worktree and the creation is treated as failed

### Desktop Preference: Start New Sessions in a Worktree by Default

In `v2.6.3`, **Settings › Preferences** splits the former single "Default environment" row into two adjacent rows:

| Setting | Options | Default |
| --- | --- | --- |
| **New sessions start in** | `Current project` / `Default directory` | `Current project` |
| **Worktree** | `Default worktree` (use the primary checkout) / `New worktree` / `Last used` | `Default worktree` |

- The `Worktree` row appears only when the row above is set to `Current project`
- To isolate every new session automatically, set `Worktree` to `New worktree`; to pick up wherever the last session on this project ran, choose `Last used`
- When upgrading from an older version, only those who explicitly chose `New worktree` before keep that setting; everyone else falls back to `Default worktree`

::: tip The Little Dot You See on First Use
On a New Session page where no worktree has been chosen yet, a small dot sits next to the branch button; hovering over it shows `Isolate sessions with worktrees` (each session gets its own checkout). Once you've picked a worktree once, this hint no longer appears.
:::

---

## Worktrees Nested Inside the Main Repository: Which Local Plugin Wins

When `worktree.directory` is a relative path, it resolves against the project's primary checkout. Set it to `./.worktrees`, for example, and the worktrees OpenCode creates land inside the main repository's directory.

Nested worktrees have one special trait: OpenCode treats the main repository's `.opencode/` as a parent configuration root and inherits it (in the words of the source comment, a worktree nested inside the main checkout inherits the main checkout's `.opencode` root as an ancestor). `v2.6.3` sets a single rule for this case:

- A local plugin at the **same path** under the worktree's own `.opencode/` takes priority; the main repository's copy at that path is skipped
- Plugins at **other paths** in the main repository are inherited as usual, unaffected
- The rule only covers local plugins auto-discovered under `.opencode/`; plugins written explicitly via the `plugin` field in a config file are not involved

For example:

| Main repo `.opencode/plugins/` | Worktree `.opencode/plugins/` | Effective inside the worktree |
| --- | --- | --- |
| `foo`, `bar` | `foo` (modified) | `foo` from the worktree, `bar` from the main repo |
| `foo`, `bar` | No matching names | Both `foo` and `bar` from the main repo |

When the worktree lives outside the main repository's directory (for example, in the default data directory or a sibling directory), the rule does not apply, because there is no nested inheritance.

::: tip Two Things to Do When Placing Worktrees Inside the Project
- Remember to add the directory to `.gitignore`, or it will keep showing up in `git status`
- The main repository's `.opencode/` is still read. To swap in your own version of a plugin inside the worktree, drop a copy at the same path under the worktree's `.opencode/`
:::

---

## Cleanup: What Gets Deleted vs. What Stays

| Entry Point | Behavior |
| --- | --- |
| <kbd>Ctrl</kbd>+<kbd>D</kbd> in TUI `/worktrees` | Deletes strategy-backed worktrees, including OpenCode-created ones and external Git worktrees discovered on refresh; the project's primary directory and subdirectory rows cannot be deleted. Fails first if uncommitted changes exist, then force-deletes after a second confirmation |
| Desktop: **Settings › Worktrees** | Filter by project; each row shows the directory, linked session count, and last active time, with a delete button at the end of the row for removing them one by one |
| Desktop single delete: `Delete "<name>"?` | The dialog first inspects the worktree's git status and sessions; only once the check completes does the **Delete worktree** button become clickable. Clicking it force-deletes, and any unmerged changes listed in the dialog are lost as well. If the check fails, click Retry to run it again |
| Desktop bulk: **Delete worktrees without sessions** | Removes only worktrees with no linked sessions; skips any with unmerged changes, currently in use, or whose primary directory is missing so status can't be verified |
| Desktop bulk: **Delete all worktrees** | Targets everything under the current filter; skips any with unmerged changes, linked sessions, currently in use, or unverifiable status |
| Agent's `worktree_remove` | Requires edit permission confirmation |

Three things to keep in mind:
- Deleting a worktree never deletes session history. Desktop's confirmation dialog tells you so directly: `Linked sessions will remain, but their working directory will no longer exist.` Reopening those sessions in the TUI shows `Session location unavailable`; choose `Choose directory` to move one to another directory, or recreate a worktree on the spot
- The single-delete confirmation dialog lists the issues the check found, such as `Unmerged changes will be lost.`; if the primary directory is already gone, it says the status can't be checked and the directory's contents will be removed entirely
- Worktrees skipped by a bulk delete each raise a `Failed to delete worktree` notice explaining why, such as `The active worktree cannot be deleted.`; directories wiped with `rm -rf` drop out of the TUI list after refreshing with <kbd>Ctrl</kbd>+<kbd>R</kbd>

### Closing a Project Closes Its Worktree Tabs Too

In **Settings › Projects**, click `...` on a project and choose **Close**. OpenCode closes every tab for that project on the current server—including session tabs running inside any of its worktree directories—and folds the project out of the active list. No files or sessions are deleted, and the project returns to the list automatically the next time you use it. See [OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app) for full details.

---

## Checklist ✅

- [ ] Understand what a worktree is and why it beats `stash` or `clone`
- [ ] Create a new worktree with `git worktree add`
- [ ] Inspect all working trees with `git worktree list`
- [ ] Remove a worktree with `git worktree remove`
- [ ] Create a worktree and start a session inside it via TUI `/worktrees` or Desktop's New Session screen
- [ ] Remember that new worktrees are in detached HEAD state and need a manual `git switch -c`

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

### ⚠️ Think Twice Before Placing Worktree Directories Inside the Project

```bash
# Inside the project: works, but you have to handle ignore rules
git worktree add ./hotfix branch-name

# Less to worry about: a sibling directory
git worktree add ../project-hotfix branch-name
```

Placing it inside can lead to:
- Tangled Git ignore rules (remember to add the directory to `.gitignore`)
- Broken paths in tooling scripts
- A nagging sense that it "doesn't belong to this project"

If you use `worktree.directory` to have OpenCode create worktrees inside the project, see "Worktrees Nested Inside the Main Repository" above for the plugin-loading rules.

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
| No branch button in Desktop's New Session screen | The currently selected project is not a Git project | Run `git init` first, or switch to another project |
| <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>O</kbd> does nothing in Desktop | The shortcut only works on the New Session page and only when the project is a Git repository | Go back to the New Session tab and try again; close the settings window first if it's open |
| Can't find the `Worktree` row in Desktop preferences | It only appears when `New sessions start in` is set to `Current project` | Change the row above to `Current project` |
| The **Delete worktree** button in Desktop's delete dialog is grayed out | The check is still running (`Checking for unmerged changes…`); the button becomes clickable once it completes, or turns into Retry if the check fails | Wait a few seconds and click again, or click Retry to re-run the check |
| `git status` shows detached HEAD in a new worktree | OpenCode creates worktrees with `git worktree add --detach` | Run `git switch -c <branch-name>` |
| `delete` is grayed out on a row in the TUI | That row is the project's primary directory or a session subdirectory—or it's a manually created worktree whose strategy hasn't been picked up by a refresh yet | Press <kbd>Ctrl</kbd>+<kbd>R</kbd> to refresh; the primary directory should never be deleted from here anyway |
| New worktree is missing `.env` or dependencies | A worktree is a fresh checkout and doesn't include files you placed by hand | Configure a Worktree startup script |
| Old session won't open after its worktree is deleted | Session history is intact, but the directory is gone | Select `Choose directory` at the prompt to move it elsewhere, or recreate the worktree |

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
| Start new sessions in a worktree by default | Desktop: Settings › Preferences › Worktree set to `New worktree` |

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
| **Nested worktree** | When created inside the main repository's directory, a local plugin at the same path under the worktree's own `.opencode/` takes priority |

---

## Related Lessons

- [OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app) — Projects & Worktrees settings pages, preferences, and built-in browser
- [/goal & Background Subagents](/en/3-workflow/04-goal-mode) — Use worktrees for physical isolation during long-running tasks and concurrent writes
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

> Baseline version: OpenCode `v2.6.3`

| Feature | File Path | Lines |
| --- | --- | --- |
| `worktree.directory` config schema | [`packages/schema/src/config/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/worktree.ts#L5-L10) | 5-10 |
| Top-level `worktree` config binding | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L114-L116) | 114-116 |
| `~/` and relative path resolution (against the primary checkout) | [`packages/core/src/config/plugin/observers.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/observers.ts#L144-L165) | 144-165 |
| Local plugin shadowing for nested worktrees (`shadowNestedWorktree`) | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/source.ts#L201-L249) | 201-249 |
| Strategy interface, default directory, and built-in strategy registration | [`packages/core/src/worktree/strategies.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/worktree/strategies.ts#L15-L68) | 15-68 |
| Built-in `git` strategy (create, remove, list) | [`packages/core/src/worktree/git.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/worktree/git.ts#L10-L39) | 10-39 |
| `git worktree add --detach` / `remove` / `list --porcelain` | [`packages/core/src/git.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/git.ts#L1399-L1444) | 1399-1444 |
| Worktree inventory CRUD | [`packages/core/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/worktree.ts#L139-L191) | 139-191 |
| Creation flow, startup script, and environment variables | [`packages/core/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/worktree.ts#L209-L268) | 209-268 |
| Removal flow and forced deletion | [`packages/core/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/worktree.ts#L270-L307) | 270-307 |
| Rediscovery and pruning stale records | [`packages/core/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/worktree.ts#L309-L365) | 309-365 |
| Create and remove input types | [`packages/schema/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/worktree.ts#L11-L27) | 11-27 |
| Project `commands.start` | [`packages/schema/src/project.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/project.ts#L26-L31) | 26-31 |
| `worktree_create` / `worktree_list` / `worktree_remove` tools (registered only in local environments) | [`packages/core/src/tool/plugin/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/opencode.ts#L146-L148) / [`188-246`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/opencode.ts#L188-L246) | 146-148, 188-246 |
| `opencode run --worktree` flag definition | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/commands.ts#L442-L445) | 442-445 |
| `--worktree` value requires `=` separator | [`packages/cli/src/framework/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/framework/flag.ts#L3-L12) | 3-12 |
| `--worktree` mutual exclusion with `--continue` / `--session` | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/run/run.ts#L60-L62) | 60-62 |
| Creating the worktree and printing `worktree <directory>` | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/run/run.ts#L89-L100) / [`packages/cli/src/session-target.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/session-target.ts#L135-L159) | 89-100, 135-159 |
| TUI `/worktrees` command | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/index.tsx#L714-L723) | 714-723 |
| TUI Open dialog and Worktrees dialog keybinds | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L112-L112) / [`277-281`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L277-L281) | 112, 277-281 |
| TUI Worktrees dialog: list, delete confirmation, create, and move | [`packages/tui/src/component/dialog-workspaces.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-workspaces.tsx#L126-L200) / [`226-319`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-workspaces.tsx#L226-L319) / [`373-403`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-workspaces.tsx#L373-L403) | 126-200, 226-319, 373-403 |
| TUI naming dialog (`Tab` generates a random name) | [`packages/tui/src/component/dialog-worktree-name.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-worktree-name.tsx#L6-L23) | 6-23 |
| TUI Open dialog: Show project worktrees and `ctrl+n` | [`packages/tui/src/component/dialog-open.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-open.tsx#L383-L418) | 383-418 |
| TUI worktree creation: create, deferred from Home until the first message, immediate in session with navigation | [`packages/tui/src/component/prompt/move.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/move.tsx#L30-L62) / [`64-113`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/move.tsx#L64-L113) / [`134-144`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/move.tsx#L134-L144) / [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/index.tsx#L1393-L1401) | 30-62, 64-113, 134-144, 1393-1401 |
| Recovery when the session directory is missing | [`packages/tui/src/routes/session/location-missing.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/location-missing.tsx#L14-L81) | 14-81 |
| Branch label on session tabs | [`packages/tui/src/context/session-tabs-model.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/context/session-tabs-model.ts#L14-L22) | 14-22 |
| Location row on Desktop's New Session page (project button, branch button, directory) | [`packages/desktop/apps/desktop/src/shell/view/draft_location.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/draft_location.rs#L53-L103) | 53-103 |
| Desktop entry shown only for Git projects (command registration condition) | [`packages/desktop/apps/desktop/src/workspace/lifecycle/new_worktree.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/lifecycle/new_worktree.rs#L363-L402) | 363-402 |
| Shortcuts `mod+alt+o` / `mod+alt+b` / `mod+alt+l` | [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L322-L326) | 322-326 |
| Shortcut activation conditions and the cycle order | [`packages/desktop/features/workspace-tools/src/new_worktree/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/workspace-tools/src/new_worktree/mod.rs#L294-L340) | 294-340 |
| Three row types in the worktree list (primary checkout, New worktree, existing worktrees) | [`packages/desktop/features/switcher/src/project/servers.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/switcher/src/project/servers.rs#L155-L180) | 155-180 |
| Branch button opens the current project's worktree list directly | [`packages/desktop/features/switcher/src/project/branches.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/switcher/src/project/branches.rs#L89-L111) / [`packages/desktop/apps/desktop/src/shell/view/draft_location.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/draft_location.rs#L85-L98) | 89-111, 85-98 |
| Choosing New worktree: registers the draft and carries the base branch | [`packages/desktop/features/switcher/src/project/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/switcher/src/project/mod.rs#L494-L502) / [`566-576`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/switcher/src/project/mod.rs#L566-L576) | 494-502, 566-576 |
| Base branch selector (`from <branch>`, `Use main checkout`, search, up to 50 branches per query) | [`packages/desktop/features/workspace-tools/src/new_worktree/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/workspace-tools/src/new_worktree/mod.rs#L176-L181) / [`556-578`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/workspace-tools/src/new_worktree/mod.rs#L556-L578) / [`642-737`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/workspace-tools/src/new_worktree/mod.rs#L642-L737) | 176-181, 556-578, 642-737 |
| Creating the worktree on the first message (`POST /api/worktree`, up to a 10-minute wait) | [`packages/desktop/features/workspace-tools/src/new_worktree/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/workspace-tools/src/new_worktree/mod.rs#L390-L403) / [`packages/desktop/crates/opencode-kit/src/client.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-kit/src/client.rs#L676-L700) | 390-403, 676-700 |
| Preferences: the `New sessions start in` and `Worktree` rows | [`packages/desktop/features/settings/src/pages/general.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/general.rs#L107-L125) / [`packages/desktop/features/settings/src/prefs.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/prefs.rs#L93-L112) | 107-125, 93-112 |
| New drafts pick their destination from preferences | [`packages/desktop/apps/desktop/src/workspace/lifecycle/new_worktree.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/lifecycle/new_worktree.rs#L93-L100) / [`packages/desktop/features/workspace-tools/src/new_worktree/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/workspace-tools/src/new_worktree/mod.rs#L367-L381) | 93-100, 367-381 |
| Worktree onboarding dot (disappears after the first selection) | [`packages/desktop/apps/desktop/src/shell/view/draft_location.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/draft_location.rs#L15-L18) / [`265-290`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/draft_location.rs#L265-L290) | 15-18, 265-290 |
| Settings › Worktrees page: project filter, bulk delete menu, per-row info, and delete button | [`packages/desktop/features/settings/src/pages/worktrees.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/worktrees.rs#L61-L67) / [`136-200`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/worktrees.rs#L136-L200) / [`207-300`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/worktrees.rs#L207-L300) | 61-67, 136-200, 207-300 |
| Deletion state machine: single confirmation, per-item checks and skips in bulk | [`packages/desktop/features/settings/src/pages/worktrees/delete.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/worktrees/delete.rs#L1-L65) / [`165-227`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/worktrees/delete.rs#L165-L227) / [`packages/desktop/features/settings/src/jobs.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/jobs.rs#L521-L540) | 1-65, 165-227 / 521-540 |
| Delete confirmation dialog (single and bulk) | [`packages/desktop/features/settings/src/pages/worktrees/dialog.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/worktrees/dialog.rs#L36-L103) | 36-103 |
| Pre-delete inspection (git status, linked sessions, whether the primary checkout exists) | [`packages/desktop/features/settings/src/pages/worktrees/inspect.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/worktrees/inspect.rs#L11-L51) | 11-51 |
| Close in the project menu, closing all tabs and collapsing the project | [`packages/desktop/features/settings/src/pages/project/menu.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/project/menu.rs#L20-L33) / [`68`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/project/menu.rs#L68-L68) / [`packages/desktop/apps/desktop/src/workspace/projects.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/projects.rs#L383-L405) / [`packages/desktop/features/projects/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/projects/src/lib.rs#L319-L352) | 20-33, 68 / 383-405 / 319-352 |
| Worktree startup script input, description, and the two environment variable hints | [`packages/desktop/features/settings/src/pages/project.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/project.rs#L332-L342) / [`384-388`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/project.rs#L384-L388) | 332-342, 384-388 |
| UI copy (English) | [`packages/desktop/crates/opencode-i18n/locales/official/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/official/en.json#L1724-L1757) / [`2196-2267`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/official/en.json#L2194-L2265) / [`3031-3042`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/official/en.json#L3029-L3040) | 1724-1757, 2194-2265, 3029-3040 |
| UI copy (Chinese) | [`packages/desktop/crates/opencode-i18n/locales/official/zh.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/official/zh.json#L950-L981) / [`1310-1378`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/official/zh.json#L1310-L1378) | 950-981, 1310-1378 |
| Preferences copy: `New sessions start in` / `Worktree` (en / zh) | [`packages/desktop/crates/opencode-i18n/locales/rune/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/rune/en.json#L500-L512) / [`packages/desktop/crates/opencode-i18n/locales/rune/zh.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/rune/zh.json#L392-L404) | 500-512, 392-404 |
| `workspace` vs. `worktree` as separate concepts | [`packages/core/src/workspace.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/workspace.ts#L112-L149) / [`packages/core/src/workspace/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/workspace/provider.ts#L22-L65) | 112-149, 22-65 |
| HTTP endpoints (list / create / remove / refresh) | [`packages/core/src/plugin/skill/opencode/api/worktree.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/skill/opencode/api/worktree.md) | Full file |

**Key constants**:
- Default directory `path.join(global.data, "worktree", project.id.slice(0, 6))`: parent directory for new worktrees when `worktree.directory` is unset
- Strategy ID `git`: the only built-in worktree strategy in `v2.6.3`
- Collision suffix up to `-10`: fails outright once that is exceeded
- Shortcuts `mod+alt+o` / `mod+alt+b` / `mod+alt+l`: the three location shortcuts on Desktop's New Session page

**Key functions**:
- `Worktree.create()`: creates the directory, registers it in the inventory, and runs the startup script
- `Worktree.remove()`: removes via the registered strategy; when the repo cannot be found, only forced removal wipes the directory
- `Worktree.refresh()`: rediscovers worktrees via `git worktree list --porcelain` and prunes records whose directories no longer exist
- `shadowNestedWorktree()`: inside a nested worktree, drops the main repository plugins shadowed by same-path plugins in the worktree
- `close_project()`: closes the tabs for a project and all sessions under its worktree directories

</details>
