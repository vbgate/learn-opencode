---
title: "Git Basics: First Commit & GitHub Sync | OpenCode Tutorial"
subtitle: "A minimal working Git loop for first-time users"
course: "OpenCode Practical Course"
stage: "Stage 2"
lesson: "2.6"
adPlacement: article-only
duration: "16 minutes"
practice: "20 minutes"
level: "Beginner"
description: "Learn the minimal Git loop—init, commit, branch, and GitHub sync—plus OpenCode v2.5.1 shell tools, permissions, /undo snapshots, /diff, /review, and worktrees."
tags:
  - "Git"
  - "GitHub"
  - "Version Control"
  - "Beginner"
prerequisite:
  - "2.1 Interface & Basic Operations"
---

# Git Basics: Your First Commit and Sync to GitHub

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/2-daily/git-basics-notes.mini.webp"
     alt="Git Basics: Your First Commit and Sync to GitHub Study Notes"
     data-zoom-src="/images/2-daily/git-basics-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Turn a regular folder into a Git repository (with commits and browsable history)
- Read `git status`, tell which changes will be committed, and decide what belongs in `.gitignore`
- Push code to GitHub and sync using either direct solo pushes or a branch + Pull Request workflow
- Ask OpenCode in one sentence to review and commit safely, backed by `permissions` rules to prevent accidental pushes and secret leaks
- Understand the core OpenCode `v2.5.1` features powered by Git (project identification, `/undo` / `/redo` snapshots, `/diff`, `/review`, and worktree isolation)

---

## Your Current Challenges

- You break a file and want to jump back to "it worked two minutes ago," but only have manual copy-paste backups
- People tell you to "open a PR"—you know it matters, yet you don't know where to start
- You feel uneasy letting OpenCode edit your code: worried the AI might change too much at once, leave you unsure how to roll back, or accidentally push a `.env` file

<AdInArticle />

---

## When to Use This

- Whenever you start a project you intend to maintain seriously—even a small personal utility
- Whenever you need to sync local code to GitHub or collaborate with teammates
- Whenever you want OpenCode's full rollback (`/undo` / `/redo`) and code review (`/diff` / `/review`) capabilities

---

## 🎒 Before You Start

- [ ] A local project folder (a brand-new folder works fine)
- [ ] Git installed (use the commands below if not)
- [ ] A GitHub account with permission to create an empty repository

First, check that Git is available:

```bash
git --version
```

If you see `command not found` or a missing-command error, install Git for your OS:

::: code-group

```bash [macOS (Homebrew)]
brew install git
```

```bash [Ubuntu/Debian]
sudo apt update && sudo apt install -y git
```

```powershell [Windows (winget)]
winget install --id Git.Git -e
```

:::

---

## Core Concepts

At its core, Git does three things:

1. **Record snapshots**: Save the current state of your code under a descriptive message (a commit)
2. **Compare changes**: Inspect exactly which lines changed at any time
3. **Sync and collaborate**: Push your commits to a remote host (GitHub) and pull updates from others

The single most important mental model is this three-stage flow:

```text
Working Tree
  |  git add
  v
Staging Area (Index)
  |  git commit
  v
Commit History (Commits)
```

::: info 🤔 What Do These Three Terms Mean?

- **Working Tree**: The folder you are actively editing (the files visible on disk)
- **Staging Area (Index)**: The changes you have selected to include in the next commit (not saved to history yet)
- **Commit**: A permanent checkpoint you can always return to; every commit should explain what changed and why

:::

::: details What's the Difference Between Git and GitHub?

- **Git**: The version control system running locally on your computer.
- **GitHub**: A web platform that hosts Git repositories—so you can back up local repos remotely or open Pull Requests to collaborate with others.

:::

Next, you'll run through the **minimal loop**: initialize a repository → make your first commit → push to GitHub.

From there, your day-to-day workflow follows one of two paths:

| Your Situation | Recommended Approach | Key Terms to Remember |
| --- | --- | --- |
| Working solo (personal project / utility) | Commit and push directly on `main` (no branches or PRs required) | `status → diff → commit → push` |
| Collaborating (team / CI / code review) | Branch + Pull Request | `branch → PR → merge → pull` |

::: tip 💡 Where OpenCode Fits In
You don't need to memorize a mountain of Git flags. A much more practical workflow is:

1. Let OpenCode run `git status` / `git diff` through its built-in **`shell`** tool and give you a plain-language summary of your changes
2. Once everything looks right, have it draft a commit message and execute `add` / `commit` / `push`
:::

---

## Follow Along

::: tip 💡 You Can Run These Commands Right Inside OpenCode
Press `!` at the start of OpenCode's TUI input box to switch into **Shell mode** and run local terminal commands directly (for example, type `git status`; press `Esc`, `Backspace` at column 0, or `Ctrl+C` on an empty prompt to return to normal chat mode). If you prefer using a separate terminal window, that works just as well.
:::

### Step 1: Introduce Yourself to Git (One-Time Setup)

**Why**  
Every commit records an author name and email; without them configured, your first `git commit` will fail.

```bash
git config --global user.name "Your Name"
git config --global user.email "your@email.com"

# Verify your settings
git config --global --get user.name
git config --global --get user.email
```

**You should see**: The last two commands print the name and email you just configured.

::: warning ⚠️ Note for Work Projects
On a company machine, use your work email; for personal projects, use the email address linked to your GitHub account.
:::

### Step 2: Create a Repository (Choose `init` or `clone`)

**Why**  
Without a `.git` directory, Git has no history to track—and OpenCode cannot recognize a Git project or enable file snapshots (`snapshots`).

::: code-group

```bash [I have a local folder (recommended for beginners)]
# Navigate to your project directory
cd /path/to/your/project

# Initialize a Git repository
git init
```

```bash [I'm cloning an existing repo from GitHub]
git clone https://github.com/<owner>/<repo>.git
cd <repo>
```

:::

**You should see**: `git init` reports that it initialized an empty repository; `git clone` downloads the remote repository into a local folder.

Next, add a `.gitignore` file to keep dependencies, build artifacts, logs, and secrets out of your commits:

```gitignore
# Dependencies and build outputs
node_modules/
dist/
build/

# Logs
*.log

# Local environment variables (never commit these)
.env
.env.local

# OS and editor noise
.DS_Store
.idea/
```

::: tip 💡 Don't Want to Write It Yourself? Let OpenCode Pick What to Ignore

With one prompt, OpenCode can inspect your project structure and `git status` to generate or complete `.gitignore`:

```text
Check which files don't need to be committed and add them to .gitignore.

Requirements:
1) Run git status and git diff first (inspect only—do not commit or push)
2) Create or update .gitignore only, then show its full contents and explain why each entry should be ignored
3) If you spot .env files, keys, tokens, or other sensitive files, stop and warn me first
```

OpenCode `v2.5.1` also protects sensitive environment files out of the box: its built-in default `permissions` set reading `*.env` and `*.env.*` to **`ask`** (prompting for your approval every time the AI attempts to read them), while only `*.env.example` defaults to `allow`.
:::

::: warning ⚠️ A Classic `.gitignore` Beginner Trap
`.gitignore` only applies to files **not yet tracked by Git**.

If you have already committed a file, adding it to `.gitignore` later will not remove it from the repository. The right fix is to untrack it from Git (while keeping your local copy on disk) and commit that change:

```bash
git rm --cached <file>
git commit -m "chore: stop tracking <file>"
```

If you accidentally committed an API key, password, or token, don't stop at `rm --cached`—immediately revoke and regenerate the credential on the service provider's dashboard.
:::

::: warning ⚠️ Don't Overwrite an Existing `.gitignore`
If a framework scaffold already generated a `.gitignore` for your project, append to it as needed instead of replacing the entire file.
:::

### Step 3: Make Your First Commit

**Why**  
Your first commit is "Save Point 0." From this moment on, you can always inspect subsequent diffs and return to a clean baseline.

```bash
# Inspect current repository state
git status

# Stage changes for commit (for an initial commit, staging everything is typical)
git add .

# Record the commit
git commit -m "init"
```

**You should see**: Running `git status` again changes from red untracked/modified entries to `working tree clean`.

Check the commit log:

```bash
git log --oneline -5
```

**You should see**: A single line with a short commit hash followed by `init`.

### Step 4: Push Your Local Repo to GitHub (First Sync)

**Why**  
Git history lives only on your local drive by default; pushing to GitHub gives you an off-site backup and a collaboration hub.

1. Create a new empty repository on GitHub (leave README and `.gitignore` unchecked so the repo stays completely empty).
2. Confirm your current local branch name:

```bash
git branch --show-current
```

If it prints `master`, rename it to the modern default `main`:

```bash
git branch -M main
```

3. Link the remote repository and push `main` for the first time:

```bash
git remote -v

# If you created the repo with git init: add origin
# If you used git clone: origin usually exists already—skip this line
git remote add origin https://github.com/<owner>/<repo>.git

# Make sure you're on main, then push
git checkout main
git push -u origin main
```

**You should see**: Refreshing your GitHub repository page displays the `main` branch and the files you just committed.

::: warning ⚠️ If `git push` Prompts for a Password and Fails
GitHub no longer accepts account passwords for Git pushes. Choose one of these two options:

- **HTTPS**: Enter a **Personal Access Token (PAT)** in place of your password
- **SSH**: Add your machine's SSH public key to your GitHub account

This is GitHub authentication setup—unrelated to OpenCode—so follow GitHub's prompts to finish configuring it.
:::

### Step 5: Commit Safely with OpenCode in One Sentence (Solo Daily Rhythm)

**Why**  
When maintaining a project solo, the steadiest rhythm is saving a clean checkpoint and pushing whenever you finish a small feature. Handing the mechanics to OpenCode saves you from typing repetitive commands and wrestling with commit wording.

The quickest one-liner:

```text
Summarize these changes, commit, and push.
```

::: tip 🛡️ Recommended Safer Prompt (Avoid "Blind Pushes")
To inspect every change before it leaves your machine, use this prompt instead:

```text
Check git status and git diff first, summarize the changes, and propose a commit message;
wait for my confirmation before running git add, commit, and push.

Note: If you find .env files, secrets, tokens, or large build artifacts, stop and warn me first.
```
:::

**You should see**:
- OpenCode calls its built-in **`shell`** tool to run `git status` / `git diff`
- It prints a summary and suggested commit message, then waits for your confirmation before committing and pushing
- Once pushed, your latest commit appears immediately on GitHub

::: details 🔒 Advanced Hardening: Gate High-Risk Git Commands with `permissions` in `opencode.json`
If you want a hard guardrail so the AI can never run `git push` or destructive commands without stopping first, add a `v2.5.1` **`permissions` rules array** (where later matching rules override earlier ones) to your project or global `opencode.json`:

```json
{
  "permissions": [
    { "action": "shell", "resource": "git push*", "effect": "ask" },
    { "action": "shell", "resource": "git reset --hard*", "effect": "deny" }
  ]
}
```

With these rules active, every time the AI attempts `git push` through the `shell` tool, OpenCode pops up an approval prompt—while `git reset --hard` is blocked outright. See [5.5 Permission Control](/en/5-advanced/05-permissions) for the complete rule syntax.
:::

::: details Collaboration Workflow (Optional): Branch + PR
When a repository enforces `main` branch protection or your team requires CI checks and code review before merging, follow the Branch + Pull Request path:

```bash
# Cut a feature branch and commit
git checkout -b feature/first-change
git add -A
git commit -m "feat: first change"
git push -u origin feature/first-change
```

Then open a Pull Request on GitHub with `main` as the base branch and `feature/first-change` as the compare branch. Once reviewed and merged, sync your local checkout.
:::

### Step 6: Keep Your Local Repo Synced with GitHub

**Why**  
Whenever the remote repo receives new commits—whether you pushed from another computer, merged a PR in the browser, or a teammate landed code—pulling keeps your local branch current and prevents painful conflicts later.

Build two simple habits:
- `pull` before starting work
- `commit + push` before wrapping up

```bash
git checkout main
git pull
```

If you used the PR workflow, you can clean up your merged local branch afterward:

```bash
git branch -d feature/first-change
```

**You should see**: `git log --oneline -5` now includes the latest commit merged on GitHub.

---

## Why Does OpenCode Strongly Recommend Git?

In OpenCode `v2.5.1`, as soon as your workspace is a Git repository, these everyday capabilities unlock automatically:

| OpenCode Capability | How It Uses Git Under the Hood | How You Use It Day to Day |
| --- | --- | --- |
| **Reliable project identification** | Walks upward from the current directory for `.git`, generating a project ID primarily from the normalized Git remote URL (falling back to a cached ID or the first root commit) | Session history, project settings, and workspace switching always stay cleanly grouped |
| **`/undo` and `/redo` rollback** | `snapshots` are enabled by default, maintaining an isolated internal Git snapshot repo under `~/.local/share/opencode/snapshot/` without polluting your `git log` or staging area | If the AI edits the wrong thing, run `/undo` to restore files in one command; run `/redo` if you change your mind |
| **`/diff` changes panel** | Uses the Git VCS adapter to read live working-tree status and file diffs | Run `/diff` in the TUI to visually inspect current uncommitted changes in a file-tree diff viewer |
| **`/review` one-command code review** | Built-in review command that pairs `git diff` / `git status` (or `gh pr diff`) with full codebase context | Run `/review` for uncommitted edits, or `/review <commit\|branch\|pr>` to review a specific target |
| **Worktree parallel isolation** | Uses Git Worktrees to create isolated working directories and branches inside the same repo so tasks never collide | Manage them via `/worktrees` in the TUI, or launch an isolated CLI session with `opencode run --worktree[=name] "task"` |

::: info 🤔 The Boundary Between `/undo` and `git reset` (Don't Confuse Them)
- `/undo` relies on OpenCode's internal `snapshots` (enabled by default; disable via `"snapshots": false` in `opencode.json`) and only reverts **working-tree files modified by the AI during this session**.
- It is **not** `git reset`—it never rewrites commits you already made with `git commit` or history you pushed with `git push`.
- If a mistake was already committed, the safest fix is creating a new commit to correct it; never casually force-push to rewrite history on a shared branch.
:::

::: tip 💡 Want to Work on Multiple Branches in Parallel Without Constant `git stash`?
Once you're comfortable with today's core loop, check out [5.25 Git Worktree: Parallel Branch Development](/en/5-advanced/25-git-worktree). Using `/worktrees` in the TUI, Desktop's new-session screen, or `opencode run --worktree=fix-login "task"` on the CLI (note the `=` syntax, and remember `--worktree` can only start a brand-new session—it cannot be combined with `--continue` or `--session`), you can run multiple AI sessions simultaneously across separate branch directories.
:::

---

## Checkpoint ✅

- [ ] `git status` reports `working tree clean`
- [ ] `git log --oneline -5` shows at least 1–2 commits
- [ ] `git remote -v` lists `origin` pointing to your GitHub repository
- [ ] Your GitHub repository displays the latest commit (or your PR if you followed the PR path)
- [ ] Running `git pull` succeeds without errors, reporting `Already up to date.` or fetching new commits cleanly

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| `git commit` fails with `Please tell me who you are` | Author name and email aren't set | Run `git config --global user.name` and `user.email` as shown in Step 1 |
| `git status` lists dozens of generated files and you hesitate to commit | Missing or incomplete `.gitignore` | Update `.gitignore` first, then re-verify the pending file list with `git status` |
| `git push` asks for a password and then fails | GitHub disabled password authentication for pushes | Switch to a PAT (HTTPS) or configure an SSH key |
| Remote default branch doesn't match local (`main` vs `master`) | Local repo initialized with a different default branch name | Run `git branch --show-current` to verify, then rename with `git branch -M main` before pushing |
| Accidentally committed `.env` | Missing `.gitignore`, or committed before adding it | Revoke and regenerate the secrets immediately on the provider dashboard, then run `git rm --cached .env` and scrub history |
| `git remote add origin` fails with `remote origin already exists` | Repository was downloaded via `git clone` | Skip adding `origin`; if you need to change its URL, use `git remote set-url origin <url>` |
| Checked README when creating the GitHub repo, so push fails with conflicts | Remote already has an initial commit and isn't empty | Easiest fix for beginners: recreate an empty repo; or run `git pull --rebase origin main` before pushing |
| Direct push to `main` is rejected | Branch protection is enabled on the repository | Switch to the Branch + PR workflow, or update the repository's branch protection rules |
| `/undo` doesn't restore files in a plain non-Git folder | OpenCode `snapshots` only activate inside Git repositories | Run `git init` and make an initial commit in the project root first |

---

## Lesson Summary

You learned:

1. **Git's core workflow**: Working Tree → Staging Area (`git add`) → Commit History (`git commit`) → Remote Sync (`git push` / `git pull`)
2. **Safe AI-assisted commits with OpenCode**: Using the `shell` tool to review `status` / `diff` before committing, reinforced by built-in `.env` prompts and custom `permissions` rules
3. **OpenCode's Git-powered ecosystem**: Stable project identification, non-invasive `/undo` / `/redo` snapshots, `/diff` review panel, `/review` audits, plus `/worktrees` and `opencode run --worktree` for isolated parallel work

---

## Next Lesson Preview

> Up next, we recommend **[B3 Documentation and Git Workflows](/en/4-scenarios/coder-docs-git)**, or diving deeper into **[5.25 Git Worktree](/en/5-advanced/25-git-worktree)**.
>
> In hands-on scenarios, you'll put today's Git fundamentals to work:
> - Have OpenCode summarize diffs and draft clean commit messages and PR descriptions automatically
> - Combine `/diff`, `/review`, and `/undo` / `/redo` to stay in full control of every AI edit
> - Advance multiple feature branches in parallel using Worktrees without interference

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| TUI prompt `!` prefix entering Shell mode and exit keybindings | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1124-L1167) | 1124-1167 |
| Built-in `shell` tool registration name and execution definition | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L79) | 33-79 |
| Default `permissions` rules array (`*.env` / `*.env.*` default to `ask`; `*.env.example` defaults to `allow`) | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L62) | 48-62 |
| Project identification: walk upward from `.git` / `.hg` and derive project ID from remote / root commit | [`packages/core/src/project.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/project.ts#L50-L66) | 50-66 |
| Git project ID resolution (remote URL priority, falling back to cached ID and first root commit) | [`packages/core/src/project.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/project.ts#L330-L396) | 330-396 |
| Git VCS adapter (`init`, branch queries, `status`, and `diff`) | [`packages/core/src/plugin/vcs/git.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/vcs/git.ts#L28-L119) | 28-119 |
| Snapshots active only in Git repos when `snapshots` is enabled, backed by an isolated internal snapshot repo | [`packages/core/src/snapshot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/snapshot.ts#L102-L160) | 102-160 |
| `Git.tree.restore` restoring files via a temporary index with `git checkout <tree>` and removing added files | [`packages/core/src/git.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/git.ts#L1125-L1180) | 1125-1180 |
| `SessionRevert.stage` / `clear` snapshot rollback behind `/undo` and `/redo` | [`packages/core/src/session/revert.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/revert.ts#L22-L76) | 22-76 |
| TUI `/undo`, `/redo`, and `/diff` command registration | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1310-L1354) | 1310-1354 |
| TUI `/diff` diff panel and full-screen viewer entry point | [`packages/tui/src/feature-plugins/system/diff-viewer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/system/diff-viewer.tsx#L1316-L1340) | 1316-1340 |
| Built-in `/review` code review command registration | [`packages/core/src/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command.ts#L29-L47) | 29-47 |
| `opencode run --worktree` flag definition and new-session exclusivity check | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L442-L445) | 442-445 |

**Key Config & Constraints**:
- `snapshots` (`packages/schema/src/config.ts#L72-L73` & `packages/core/src/config/plugin/observers.ts#L93-L102`): Enabled by default, effective only in local Git repositories to power `/undo` / `/redo` file snapshot recovery.
- `opencode run --worktree` (`packages/cli/src/run/run.ts#L61-L62`): Launches a fresh isolated session only; cannot be combined with `--continue` or `--session`.

</details>
