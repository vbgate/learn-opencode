---
title: "GitHub Integration: PR Reviews with /review & Actions | OpenCode Tutorial"
subtitle: "Review PRs with /review, opencode run, and gh"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.14"
duration: "20 minutes"
practice: "25 minutes"
level: "Advanced"
description: "Learn OpenCode v2.5.1 GitHub integration: built-in /review, opencode run in GitHub Actions, gh CLI, GitHub MCP, and a v1-to-v2 migration guide."
tags:
  - "GitHub"
  - "CI/CD"
  - "Automation"
prerequisite:
  - "5.9 Remote Development"
---

# GitHub Integration

> Aligned with OpenCode `v2.5.1`: `opencode github`, `opencode pr`, and the official `anomalyco/opencode/github` Action are gone. Working with GitHub now comes down to three tools: the built-in `/review` command, `opencode run`, and GitHub's own `gh` CLI and MCP server.

In `v2.5.1`, **GitHub integration** is no longer a standalone module. Instead, it breaks down into composable capabilities: use the built-in `/review` command for PR reviews, `opencode run` for automation, and `gh` or GitHub's MCP server for reading issues and posting comments. If you're migrating from v1, check the mapping table below first, then jump straight to the workflow you need.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/github-notes.mini.webp"
     alt="5.14 GitHub Integration Study Notes"
     data-zoom-src="/images/5-advanced/github-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

## What You'll Learn

- Know what happened to v1's `opencode github`, `opencode pr`, and official Action in `v2.5.1`
- Review a PR locally with `/review` and understand which commands it runs under the hood
- Combine `gh` and `opencode run` to review PRs from the command line or scripts
- Write a GitHub Actions workflow that automatically reviews pull requests and posts the results back as a comment
- Connect GitHub's official remote MCP server to OpenCode

## Your Current Challenges

- You followed an older guide, ran `opencode github install`, and got `No directory or command named "github"`
- You commented `/oc fix this` on a PR and nothing happened
- You want AI to review pull requests, but you're not sure where to start

## When to Use This

- A teammate sends over a PR and you want a second opinion
- Your team wants every newly opened or updated PR to go through an automated review pass
- You want the model to read issues, inspect PRs, and post comments directly instead of stitching commands together by hand

## v1 → v2.5.1: Where Did Everything Go?

| v1 Approach | v2.5.1 Status | What to Do Now |
| --- | --- | --- |
| `opencode github install` | Removed as of v2.0.0 | Write your own workflow that invokes `opencode run` |
| `opencode github run --token --event` | Removed | No local event simulator; run `opencode run` directly locally |
| `opencode pr <PR-number>` | Removed | `gh pr checkout <PR-number>` |
| `uses: anomalyco/opencode/github@latest` | Action deleted from the repository as of v2.2.0 | See [Step 3](#_3-automated-reviews-with-github-actions) |
| Triggering via `/opencode` or `/oc` comments | No built-in entry point | Write your own `issue_comment` workflow |
| GitHub App, OIDC token exchange, `use_github_token`, Personal Access Tokens | Removed along with the Action | Use `GITHUB_TOKEN` directly inside your workflow |
| Action inputs `model`, `agent`, `prompt` | Removed | Map to `opencode run`'s `--model`, `--agent`, and prompt message |
| Action inputs `share`, `mentions` | Removed | No direct equivalent |
| Auto-creating branches `opencode/issue42-...`, Co-authored-by trailers, pushing back to forks | Removed | Define your own conventions in the workflow or prompt |
| None | New built-in `/review` command | See [Step 1](#_1-review-a-pr-locally-review) |

Both removals can be traced directly in the repository history: `opencode github` and `opencode pr` were deleted alongside the legacy v1 package in July 2026, and the official Action was removed separately in October 2026.

::: danger Verify Your Version First
```bash
opencode --version   # Prints opencode v2.5.1
opencode --help      # SUBCOMMANDS lists neither github nor pr
```
In `v2.5.1`, running `opencode github` treats `github` as a directory name and fails with `No directory or command named "github"`. Running `opencode pr 123` fails with `Unexpected positional argument: "123"`.
:::

## 🎒 Before You Start

- [ ] OpenCode `v2.5.1` installed: `opencode --version` prints `opencode v2.5.1`
- [ ] GitHub CLI installed and authenticated: `gh auth status` shows your logged-in account
- [ ] At least one model configured: `opencode models` lists available models
- [ ] If you plan to use GitHub Actions, you know how to add secrets under **Settings** > **Secrets and variables** > **Actions** in your repository

## Core Concepts

`v2.5.1` contains no dedicated "GitHub integration" codebase. Working with GitHub is built on three layers:

```text
  Entry Point              What Does the Work Behind the Scenes
  ----------------------------------------------------------------
  /review <PR-number>      Built-in command whose prompt instructs calling gh pr view and gh pr diff
  opencode run "…"         General-purpose runner: reads code, runs gh, edits files
  GitHub MCP server        Structured tools: read issues, inspect PRs, post comments
```

`gh` is the foundational layer. The `/review` prompt explicitly instructs the model to run `gh pr view` and `gh pr diff`, so start by installing and authenticating `gh`.

## Follow Along

### 1. Review a PR Locally: /review

::: info 🤔 What Is `/review`?
`/review` is a built-in OpenCode slash command, registered alongside `/init`. Type a command starting with `/` in the TUI prompt box and press Enter; OpenCode sends a built-in review prompt template to the model, passing whatever text follows `/review` into the prompt.
:::

```bash
gh auth status              # Confirm gh is logged in
gh pr checkout 123          # Check out PR #123 into the current directory
opencode                    # Launch OpenCode inside the repository
```

Type this in the prompt box and press Enter:

```text
/review 123
```

::: warning `gh pr checkout` switches the branch in your current directory
If you have uncommitted work in progress, use the approach in [Step 4](#_4-review-a-pr-in-a-worktree) to check the PR out into a separate directory instead.
:::

Why check it out first? After fetching the diff, `/review` reads the full contents of every modified file before drawing conclusions. If your local checkout is sitting on another branch, the model ends up reading the pre-change versions of those files.

In `v2.5.1`, the command description reads `review changes [commit|branch|pr], defaults to uncommitted`. Depending on the argument you pass, it reviews different targets:

| Argument You Pass | What It Reviews | Commands It Runs |
| --- | --- | --- |
| Nothing | Uncommitted local changes | `git diff`, `git diff --cached`, `git status --short` |
| Commit hash | That specific commit | `git show <hash>` |
| Branch name | Changes on the current branch relative to that branch | `git diff <branch>...HEAD` |
| PR URL or number | That pull request | `gh pr view <arg>`, `gh pr diff <arg>` |

**You should see**:

1. Following its prompt instructions, the Agent first runs `gh pr view 123` and `gh pr diff 123` to fetch PR metadata and the diff.
2. Next, it reads every touched file in full—the prompt explicitly warns that looking at the diff alone is not enough.
3. Finally, it outputs a review. The prompt enforces clear rules: if something is a bug, explain plainly why; label severity; comment only on the code changed in this PR rather than untouched legacy code; and skip filler pleasantries.

Two useful habits:

- Run a quick `/review` before committing—with no arguments, it reviews your uncommitted changes.
- When reviewing someone else's PR and you want to be sure nothing gets modified, switch to the read-only Plan agent before typing `/review`.

### 2. Command-Line Reviews: gh + opencode run

When you don't want to open the interactive UI—or when you're writing a script:

```bash
# Pipe the diff as additional context into opencode run
gh pr diff 123 | opencode run "Review this PR's changes: look for bugs first, check whether existing behavior could break, then suggest improvements."

# Read-only review: hand it to the read-only Plan agent
gh pr diff 123 | opencode run --agent plan "Review this diff and list potential issues"

# Save the result to a file
gh pr diff 123 | opencode run "Review this diff" > review.md
```

Three rules from `opencode run`'s implementation to keep in mind:

- When you pass a message argument, piped stdin is appended after the message as extra context. When you omit the message argument, piped stdin becomes the message itself.
- When output is redirected or piped, the assistant's reply goes to stdout while progress output such as tool calls and step headers goes to stderr—so `> review.md` captures only the reply itself. When you run it directly in a terminal, the reply and the other output are all displayed on screen together.
- Nobody is there to answer permission prompts. In non-interactive mode, permission requests are denied by default and the model receives a message that the request was rejected and to proceed. If you want it to edit files without stopping, pass `--auto`, which approves only requests that don't require manual confirmation.

::: details Want to Invoke `/review` Itself from a Script?
`opencode run "/review 123"` does **not** execute `/review`. `opencode run` sends that string verbatim as a regular prompt message—slash commands are parsed only inside the TUI prompt input.

Built-in commands go through a separate RPC endpoint, `session.command`, which you can call via `opencode api session.command`. The catch compared to `opencode run` is that it returns immediately once the message is queued instead of waiting for the model to finish. For scripts, writing your review instructions directly as the message—as shown above—is much simpler.
:::

### 3. Automated Reviews with GitHub Actions

<AdInArticle />

The CI pattern in the official `v2.5.1` docs revolves around a single command: `opencode run --standalone`. Add workflow permissions and a step to post the comment, and you have an automated PR reviewer.

**Auto-Review on PR Open or Update**

```yaml
# .github/workflows/opencode-review.yml
name: opencode-review

on:
  pull_request:
    types: [opened, synchronize, reopened]

permissions:          # Grant only the permissions this job needs
  contents: read
  pull-requests: write

jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v6

      - name: Install OpenCode
        run: npm install --global @opencode/cli

      - name: Review the pull request
        run: |
          gh pr diff "$PR_NUMBER" | opencode run --standalone \
            --model anthropic/claude-sonnet-5-5 \
            "You are a code reviewer. Below is the diff for a pull request. Look for bugs first, then check whether existing behavior could break. Respond in English." \
            > review.md
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          PR_NUMBER: ${{ github.event.pull_request.number }}
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}

      - name: Post the review
        run: gh pr comment "$PR_NUMBER" --body-file review.md
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          PR_NUMBER: ${{ github.event.pull_request.number }}
```

Why each piece is written this way:

| Line / Setting | Why |
| --- | --- |
| `npm install --global @opencode/cli` | This is the v2 npm package name; the legacy v1 package will not install v2 |
| `--standalone` | Starts a private server scoped to this job. It runs as a child process of `opencode run` and inherits the step's secrets. Without it, `opencode run` still spins up a temporary private server if no background service is running and shuts it down afterward |
| `--model <provider/model>` | Runners don't have your global config, so specify the model explicitly—swap in whichever model you use |
| `ANTHROPIC_API_KEY` | Your model provider's API key; replace with the environment variable name expected by your provider |
| `GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}` | Authenticates `gh`; GitHub-hosted runners come with `gh` preinstalled |
| `PR_NUMBER` | Pulls the PR number from the triggering event payload |
| `permissions` block | Reading code requires `contents: read`; posting a comment requires `pull-requests: write` |
| `> review.md` | Writes the assistant's reply to a file so the next step can post it as a comment |

**You should see**:

1. In the workflow run logs, the review step prints which tools the model called—that's progress output on stderr.
2. A new comment containing the review appears on the PR.
3. If the model outputs nothing at all, `review.md` will be empty. To guard against empty comments, check that the file is non-empty before posting: `if [ -s review.md ]; then gh pr comment "$PR_NUMBER" --body-file review.md; fi`.

::: warning Fork PRs Will Not Trigger This Workflow
On `pull_request` events, runs triggered by forks do not receive repository secrets and get a read-only token. As a result, this workflow only reviews PRs opened from branches within the same repository. To review PRs from external contributors, use the comment-triggered workflow below.
:::

**Comment-Triggered Reviews with Author Permission Checks**

This replaces v1's "comment `/oc` to trigger" flow. The crucial difference is that you must enforce authorization yourself: `issue_comment` runs have access to secrets and a writable token, yet anyone who can comment on a PR can trigger the event.

```yaml
# .github/workflows/opencode-review-comment.yml
name: opencode-review-on-comment

on:
  issue_comment:
    types: [created]

permissions:
  contents: read
  pull-requests: write

jobs:
  review:
    # Respond only to comments on PRs that start with /review
    if: >
      github.event.issue.pull_request &&
      startsWith(github.event.comment.body, '/review')
    runs-on: ubuntu-latest
    steps:
      - name: Check permission
        id: check
        uses: actions/github-script@v7
        with:
          result-encoding: string
          script: |
            const { data } = await github.rest.repos.getCollaboratorPermissionLevel({
              owner: context.repo.owner,
              repo: context.repo.repo,
              username: context.actor,
            });
            return ['admin', 'write'].includes(data.permission) ? 'true' : 'false';

      - name: Checkout repository
        if: steps.check.outputs.result == 'true'
        uses: actions/checkout@v6

      - name: Check out the pull request
        if: steps.check.outputs.result == 'true'
        run: gh pr checkout "$PR_NUMBER"
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          PR_NUMBER: ${{ github.event.issue.number }}

      - name: Install OpenCode
        if: steps.check.outputs.result == 'true'
        run: npm install --global @opencode/cli

      - name: Review the pull request
        if: steps.check.outputs.result == 'true'
        run: |
          opencode run --standalone \
            --model anthropic/claude-sonnet-5-5 \
            "You are a code reviewer. Review all changes on the current branch relative to the target branch: look for bugs first, then check whether existing behavior could break. Respond in English." \
            > review.md
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}

      - name: Post the review
        if: steps.check.outputs.result == 'true'
        run: gh pr comment "$PR_NUMBER" --body-file review.md
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          PR_NUMBER: ${{ github.event.issue.number }}
```

Two key differences from the previous workflow:

- **Check permission**: Verifies whether the comment author holds `admin` or `write` permission on the repository. The v1 Action built this check in; now you add it explicitly. Every subsequent step is gated with `if` on its result, skipping the rest of the job if unauthorized.
- **Check out the pull request**: `issue_comment` doesn't check out the PR's code automatically, so `gh pr checkout` fetches the PR branch first, ensuring the model reads the post-change files.

Notice we don't pipe a diff into the prompt here—instead, we ask the model to review the current branch's changes relative to the target branch, since all files are already in the workspace.

::: danger Three Security Rules
- **Always check who triggered the workflow.** Without it, any stranger who comments `/review` can run AI using your secrets.
- **Follow least privilege.** Never grant `permissions: write-all` to this job, and never pass unrelated secrets into the step.
- **Never add `--auto` to a review job.** PR content is untrusted input, and a diff can hide prompt-injection instructions aimed at the model. Likewise, never switch the trigger to `pull_request_target` just to expose secrets while checking out PR code.
:::

**Scheduled Tasks**

Jobs without PR context rely entirely on the prompt to spell out the work. What used to be the v1 Action's `prompt` input is now simply the message argument:

```yaml
name: opencode-weekly

on:
  schedule:
    - cron: "0 9 * * 1" # Every Monday at 09:00 UTC
  workflow_dispatch:    # Also runnable manually from the Actions tab

permissions:
  contents: read
  issues: write

jobs:
  triage:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - run: npm install --global @opencode/cli
      - run: |
          opencode run --standalone \
            --model anthropic/claude-sonnet-5-5 \
            "Scan the repository for TODO comments and write a summary. If you find anything worth following up on, open an issue with gh issue create." \
            > summary.md
          cat summary.md
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
```

**You should see**: The summary prints in the workflow run logs. Anything worth tracking becomes a new GitHub issue—creating issues requires `issues: write` plus `GH_TOKEN` passed into the standalone server step.

In v1, `schedule` and `workflow_dispatch` events required the `prompt` input for the exact same reason: there is no comment to pull instructions from, so the task has to live in the prompt itself.

### 4. Review a PR in a Worktree

`gh pr checkout` has a built-in option to check a PR out into a separate directory without touching your current branch:

```bash
gh pr checkout 123 --worktree ../my-project-pr-123
cd ../my-project-pr-123
opencode
```

**You should see**: The command exits without errors, and `git worktree list` shows the new directory. Launch OpenCode inside it and run `/review 123`. Now the local files match the PR state, so `/review` gets accurate context when reading full files.

Remember to clean it up once you're done: `git worktree remove ../my-project-pr-123`.

You can also let OpenCode create a worktree for you:

```bash
opencode run --worktree=review-123 "Fetch PR #123's branch and review its changes against the main branch"
```

`--worktree` (short flag `-w`) creates a new worktree from the current project and starts a fresh session inside it. Three rules apply:

- The name must be attached with `=`. If you write `--worktree review-123 "task"`, `review-123` gets treated as part of the prompt and the worktree receives a random name.
- It always starts a new session—combining it with `--continue` or `--session` fails immediately.
- The CLI only accepts a worktree name, not a base branch. The new worktree starts from the current commit rather than the PR branch, which is why the prompt above tells the model to fetch it.

For more on worktrees, see [Git Worktree](/en/5-advanced/25-git-worktree).

### 5. Connect GitHub as an MCP Server

::: info 🤔 What Is an MCP Server?
MCP (Model Context Protocol) is a standard protocol that lets models call external tools. Once you connect an MCP server, the model gains a structured set of tools it can invoke. If you're new to it, start with [MCP Basics](/en/5-advanced/07a-mcp-basics).
:::

If you'd rather let the model use structured tools to read issues, inspect PRs, and post comments—instead of composing `gh` commands—connect GitHub's official remote MCP server:

```bash
opencode mcp add github --url https://api.githubcopilot.com/mcp/
opencode mcp list
```

**You should see**:

1. The first command prints `MCP server "github" added to <config-file-path>`. It prefers an existing `opencode.json` or `opencode.jsonc` in the current directory (including the same-named files under `.opencode/`) and only creates a new `opencode.json` if neither exists; with `--global`, it writes into the global config directory.
2. In the second command's output, the `github` row starts out as `⚠ github  needs authentication`. Remote MCP servers default to OAuth login.

Complete authentication:

```bash
opencode mcp auth github
```

Or run `/mcps` inside the TUI and select `github` to authorize. Afterward, `opencode mcp list` updates the row to `✓ github  connected`.

Here is what `opencode mcp add` writes to your config:

```json
{
  "mcp": {
    "servers": {
      "github": { "type": "remote", "url": "https://api.githubcopilot.com/mcp/" }
    }
  }
}
```

Server entries live under `mcp.servers`—that is the v2 config path. If you prefer a Personal Access Token over OAuth, update the entry as shown below and store the token in an environment variable:

```jsonc
{
  "mcp": {
    "servers": {
      "github": {
        "type": "remote",
        "url": "https://api.githubcopilot.com/mcp/",
        "oauth": false, // Authenticate this server with a token only
        "headers": { "Authorization": "Bearer {env:GITHUB_PAT}" }
      }
    }
  }
}
```

Three notes:

- Refer to GitHub's official `github/github-mcp-server` repository for the canonical endpoint and available capabilities. OpenCode `v2.5.1`'s source code only implements generic remote MCP support—there is no GitHub-specific MCP code baked in.
- MCP tool definitions consume model context, so only enable servers you actually use.
- You only need one of `gh` or MCP. Note that `/review` uses `gh`.

### 6. Use GitHub Copilot Models

If you have a Copilot subscription, your GitHub account can also act as a model provider:

```bash
opencode auth login github-copilot
```

See [Connect GitHub Copilot](/en/1-start/04j-github-copilot) for the full setup walkthrough. One detail relevant to this lesson: in `v2.5.1`, Copilot reads tokens exclusively from the dedicated `COPILOT_GITHUB_TOKEN` variable and ignores the general-purpose `GITHUB_TOKEN`. That means setting `GH_TOKEN` or `GITHUB_TOKEN` for `gh` inside a workflow will not interfere with Copilot authentication.

### 7. Desktop: Built-In Browser Recognizes PRs

The Desktop app's built-in browser lists links that appeared in your sessions on its New Tab page. GitHub PR links get two extra touches: a status icon (open, draft, merged, or closed) and the PR title.

Because it queries GitHub's public API without sending your credentials, this only applies to public repositories. Links to private-repository PRs still open normally—they just won't show a status icon or title.

## Command Quick Reference

| What You Want to Do | Command |
| --- | --- |
| Review the currently checked-out PR | Type `/review <PR-number>` in the TUI |
| Review uncommitted local changes | Type `/review` in the TUI |
| Review a PR diff from the command line | `gh pr diff <PR-number> \| opencode run "review instructions"` |
| Run a read-only review | Add `--agent plan` |
| Check a PR out into a separate directory | `gh pr checkout <PR-number> --worktree <dir>` |
| Let OpenCode create its own worktree | `opencode run --worktree=<name> "task"` |
| Run a single task in CI | `opencode run --standalone --model <provider/model> "task"` |
| Post a comment on a PR | `gh pr comment <PR-number> --body-file review.md` |
| Add GitHub's remote MCP server | `opencode mcp add github --url https://api.githubcopilot.com/mcp/` |
| Complete OAuth login for an MCP server | `opencode mcp auth github` |
| Connect GitHub Copilot | `opencode auth login github-copilot` |

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| `No directory or command named "github"` | `opencode github` was removed, so `github` is parsed as a directory name | Switch to the v2.5.1 equivalents in the table above |
| `Unexpected positional argument: "123"` | `opencode pr` was removed, so `pr` is parsed as a directory name and `123` as an extra argument | Use `gh pr checkout 123` |
| `/review 123` says `gh` cannot be found | GitHub CLI isn't installed or isn't logged in | Run `gh auth login`, then confirm with `gh auth status` |
| `/review` reports file contents don't match the PR | The PR branch isn't checked out locally, so it's reading older files | Run `gh pr checkout` first, or review inside a worktree |
| `opencode run "/review 123"` doesn't run the command | `run` does not parse slash commands | Pass your review instructions directly as the message |
| CI reports no model available | Runners don't have your global configuration | Pass `--model <provider/model>` |
| CI reports a missing or invalid API key | The secret wasn't passed to the step, or the variable name is wrong | Check the provider's expected env var under `env:` |
| PRs from forks aren't being reviewed | `pull_request` runs from forks don't receive secrets | Use the comment-triggered workflow with permission checks |
| Comment isn't posted and `gh` reports missing permissions | The workflow lacks write permission | Add `pull-requests: write` under `permissions`, and verify repository Actions settings allow read/write |
| Strangers can trigger AI by commenting | `issue_comment` runs have access to secrets | Always add a collaborator permission check |
| `opencode mcp add` asks for `--url` or a command | Neither the remote nor local syntax was provided | Use `--url` for remote servers, or put the local command after `--` |
| `opencode mcp list` shows `needs authentication` | Remote MCP servers default to OAuth and haven't been authorized yet | Run `opencode mcp auth github`, or authorize via `/mcps` in the TUI |
| `--worktree` creates a randomly named directory | Values must be attached with `=` | Write `--worktree=<name>` |

## Checkpoint ✅

- [ ] `opencode --help` lists neither `github` nor `pr` under `SUBCOMMANDS`
- [ ] `gh auth status` shows you're logged in
- [ ] Typing `/review <PR-number>` in the TUI runs `gh pr view` and `gh pr diff`
- [ ] `gh pr diff <PR-number> | opencode run "review instructions"` prints review feedback in your terminal
- [ ] `opencode mcp list` shows `✓` next to `github`

## Lesson Summary

1. `v2.5.1` has no `opencode github`, no `opencode pr`, and no official GitHub Action. Commenting `/oc` or `/opencode` no longer triggers anything out of the box.
2. PR reviews start with the built-in `/review` command. It relies on `gh` to pull PR details and diffs, so install and authenticate `gh` first—and ideally check out the PR locally.
3. Automation runs through `opencode run --standalone`. Leave posting comments and creating issues to `gh` inside your workflow so the model stays focused on reviewing.
4. When authoring your own workflows, restore the two safeguards the v1 Action handled for you: verify who is allowed to trigger the run, and grant only the minimum permissions required.

## Next Lesson Preview

> Up next: **[5.15 GitLab Integration](/en/5-advanced/15-gitlab)**.

## Related Lessons

- [Git Worktree](/en/5-advanced/25-git-worktree) - Work on PR branches in a separate directory without interrupting your current task
- [MCP Basics](/en/5-advanced/07a-mcp-basics) - Remote MCP servers, OAuth login, and timeout configuration
- [Connect GitHub Copilot](/en/1-start/04j-github-copilot) - Use Copilot models through your GitHub account
- [Permission Control](/en/5-advanced/05-permissions) - How to write permission rules
- [Slash Commands](/en/5-advanced/04-commands) - Build your own custom slash commands like `/review`
- [5.16 Session Sharing](/en/5-advanced/16-share) - Share a session with others
- [CLI Reference](/en/appendix/cli) - Complete flag reference for `opencode run` and `opencode mcp`
- [Debugging and Diagnostic Tools](/en/5-advanced/22-debugging) - Inspect logs and active configuration when `opencode run` doesn't behave as expected

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`). Legacy v1 command references are taken from the v1 docs retained at the same tag for comparison only. For `gh` usage, refer to the [GitHub CLI manual](https://cli.github.com/manual/gh_pr_checkout) rather than the OpenCode source tree.

| Feature | File Path | Lines |
| --- | --- | --- |
| Complete v2 command table (no `github` or `pr`) | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L94-L651) | 94-651 |
| Command-to-handler dispatch map | [`packages/cli/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/index.ts#L54-L116) | 54-116 |
| Subcommands list in help output | [`help/opencode.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli-rs/crates/cli/tests/fixtures/cli/help/opencode.txt#L26-L44) | 26-44 |
| Source of `No directory or command named "..."` | [`default.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/default.ts#L21-L36) | 21-36 |
| Registration of built-in `/init` and `/review` commands | [`packages/core/src/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command.ts#L29-L47) | 29-47, 100-104 |
| Full `/review` prompt text | [`review.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command/review.txt#L1-L100) | 1-100 |
| How `/review` chooses its target and which two `gh` commands run for PRs | [`review.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command/review.txt#L9-L27) | 9-27 |
| `/review` instructions: read full files, comment only on changes, skip pleasantries | [`review.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command/review.txt#L32-L100) | 32-39, 64-78, 93-100 |
| TUI dispatches slash commands to `session.command` | [`prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1491-L1504) | 1491-1504 |
| Definitions of `session.prompt` and `session.command` endpoints | [`packages/protocol/src/groups/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/session.ts#L383-L438) | 383-438 |
| All flags for `opencode run` | [`help/run.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli-rs/crates/cli/tests/fixtures/cli/help/run.txt#L10-L22) / [`commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L420-L471) | 10-22 / 420-471 |
| `run` invokes `session.prompt`, not `session.command` | [`noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L211-L225) | 211-225 |
| How piped stdin and message arguments are merged | [`run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L59-L78) | 59-78, 148-152 |
| Non-interactive permission requests denied by default; `--auto` approves | [`noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L97-L113) / [`handlers/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/run.ts#L34) | 97-113 / 34 |
| Non-interactive questions are canceled; other input requests fail the run | [`noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L115-L141) | 115-141 |
| Replies go to stdout only when stdout is not a terminal; progress output always goes to stderr | [`noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L407-L411) / [`ui.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/ui.ts#L10-L12) | 407-411 / 10-12 |
| Newline-delimited events for `--format json` | [`noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L367-L371) | 367-371 |
| `run` reuses a running server or spawns a private one without leaving a daemon | [`handlers/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/run.ts#L6-L14) / [`server-connection.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/server-connection.ts#L27-L66) | 6-14 / 27-66 |
| Private server runs as a child process inheriting environment variables | [`standalone.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/standalone.ts#L17-L32) | 17-32 |
| Read-only Plan agent | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L11-L37) | 11-37 |
| `--worktree[=name]` requires `=` attachment | [`flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/framework/flag.ts#L3-L12) / [`run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L59-L62) | 3-12 / 59-62 |
| `--worktree` accepts a name only, not a base branch | [`session-target.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/session-target.ts#L135-L159) | 135-159 |
| Worktree creation: random names and numeric suffixes on collision | [`packages/core/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/worktree.ts#L209-L268) | 209-268 |
| `mcp` subcommands: `add`, `list`, `auth`, `logout` | [`commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L258-L301) | 258-301 |
| `mcp add`: `--url` for remote servers, written under `mcp.servers` | [`mcp/add.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/add.ts#L12-L68) | 12-68 |
| Status icons in `mcp list` | [`mcp/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/list.ts#L9-L50) | 9-50 |
| `headers` and `oauth` fields for remote MCP servers | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L57-L76) | 57-76 |
| Copilot reads `COPILOT_GITHUB_TOKEN` exclusively | [`github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/github-copilot.ts#L296-L305) | 296-305 |
| Copilot in the auth login provider list | [`auth/login.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/login.ts#L21-L30) | 21-30 |
| Desktop built-in browser detects GitHub PR URLs | [`github-pr.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/github-pr.ts#L72-L112) | 72-112 |
| Unauthenticated public API fetch for PR state and title | [`github-pr.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/github-pr.ts#L114-L181) | 114-181 |
| Four PR status icons and colors | [`pr-status-icon.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/pr-status-icon.tsx#L4-L16) / [`new-tab.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/new-tab.tsx#L133-L158) | 4-16 / 133-158 |
| Official v2 docs CI example | [`commands.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/cli/commands.mdx#L16-L33) | 16-33 |
| Official v2 MCP docs: default OAuth, `headers`, `oauth: false` | [`mcp-servers.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/mcp-servers.mdx#L10-L27) / [`same file`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/mcp-servers.mdx#L135-L190) | 10-27 / 135-190 |
| v2 npm package name `@opencode/cli` | [`packages/cli/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/package.json#L1-L9) | 1-9 |
| Legacy v1 `github`, `pr`, `--pure` syntax (historical comparison) | [`v1/content/cli.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/v1/content/cli.mdx#L195-L231) / [`same file`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/v1/content/cli.mdx#L575-L582) / [`same file`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/v1/content/cli.mdx#L733-L744) | 195-231 / 575-582 / 733-744 |
| Legacy v1 GitHub Action documentation (historical comparison) | [`v1/content/github.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/v1/content/github.mdx) | Full file |
| Commit removing `opencode github` and `opencode pr` | [44b6938b](https://github.com/anomalyco/opencode/commit/44b6938b2ad2895bdd89d5d5cf753fb01ca8e3dd) | As of v2.0.0 |
| Commit removing the official GitHub Action | [1743d1a2](https://github.com/anomalyco/opencode/commit/1743d1a24e2356b3f631d3d384f44cb9d8359add) | As of v2.2.0 |

**Key Functions & Prompts**:
- `append(template, input)`: Replaces `$ARGUMENTS` in the template with your input if present, otherwise appends your input to the end of the template
- `PROMPT_REVIEW`: The `/review` prompt that defines how the four review targets are resolved and what the output must look like
- `replyPermission()`: Where `opencode run` handles permission requests, with `--auto` deciding whether to approve or deny

</details>
