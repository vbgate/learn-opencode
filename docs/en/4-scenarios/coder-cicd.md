---
title: "B4 CI/CD Integration: opencode run in GitHub Actions & GitLab CI | OpenCode Tutorial"
subtitle: "Using OpenCode in GitHub Actions, GitLab CI, and Local Pre-Checks"
course: "OpenCode Practical Course"
stage: "Stage 4"
lesson: "B4"
duration: "25 minutes"
practice: "30 minutes"
level: "Advanced"
description: "Learn OpenCode v2.5.1 CI/CD: run opencode run in GitHub Actions and GitLab CI with least-privilege permissions and fork PR secret isolation, plus local /review."
tags:
  - "CI/CD"
  - "GitHub Actions"
  - "GitLab CI"
  - "Automation"
prerequisite:
  - "B1 Daily Development"
---

# B4 CI/CD Integration

> 💡 **TL;DR**: In `v2.5.1`, `opencode github install`, the official GitHub Action, and `/oc` comment triggers are all gone. Pipelines now install `@opencode/cli` on the runner and run `opencode run --standalone`; local pre-checks and routine sweeps are left to `/review`, `--worktree`, and `/automation`.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/4-scenarios/coder-cicd-notes.mini.webp"
     alt="B4 CI/CD Integration Study Notes"
     data-zoom-src="/images/4-scenarios/coder-cicd-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Steer clear of the deprecated v1 GitHub integration commands and build CI/CD pipelines that actually work on OpenCode `v2.5.1`
- Write GitHub Actions workflows for automated review and controlled auto-fix, with least-privilege permissions and a security boundary around fork PRs
- Review Merge Request changes file by file in GitLab CI with `opencode run --archived -f "$file"`
- Shift the quality gate left to your own machine: cover pre-commit checks, isolated reviews, and scheduled sweeps with `/review`, `--worktree`, and `/automation`

---

## Your Current Challenges

- You follow an old tutorial and type `opencode github install` or `opencode pr 123`, and the terminal errors out with "command not found"
- You comment `/oc review` on a PR, and the pipeline doesn't react at all
- You want to hook OpenCode into GitHub Actions or GitLab CI, but worry that an external fork PR could steal your secrets, or that `--auto` opens up so much permission it wreaks havoc on the repository

---

## When to Use This

- Your team wants a first round of code review comments produced automatically whenever a PR / Merge Request is opened or updated
- You need to run doc sync, code cleanup, or build-fix tasks in bulk on a clean CI runner or in a throwaway container
- You want to vet the quality of your changes locally before pushing, or have a standing watch keep tabs on commits and errors for you

---

## 🎒 Before You Start

- [ ] OpenCode `v2.5.1` is installed (confirm the version with `opencode --version`), and you've completed [B1 Developer Daily](/en/4-scenarios/coder-daily)
- [ ] GitHub CLI is installed and signed in locally (`gh auth status` succeeds; it's used for local `/review` and for posting comments)
- [ ] You have a model provider's API key ready (for example, `ANTHROPIC_API_KEY`) and know how to add it as a secret variable in GitHub Secrets or GitLab CI Variables

---

## Core Concepts

<AdInArticle />

OpenCode `v2.5.1` no longer ships GitHub / GitLab as closed black-box plugins. Instead, it boils everything down to a set of general-purpose, transparent building blocks:

```text
  Workflow Stage                      Recommended Combo                           Use Case
  ------------------------------------------------------------------------------------------------------------------------------
  GitHub Actions review               @opencode/cli + opencode run --standalone   Read-only PR diff review, posted by gh
  Controlled pipeline auto-fix        opencode run --standalone --auto            Isolated manual/scheduled/trusted-branch fixes
  GitLab CI MR review                 @opencode/cli + opencode run --archived -f  File-by-file review of MR changes
  Local pre-commit check & PR review  TUI /review + --worktree                    Local full-file review; main branch untouched
  Local scheduled & event sweeps      /automation                                 Weekday briefings, MCP alert event triggers
```

### Pitfalls First: These v1 Entry Points Are All Removed in v2.5.1

If you've read CI tutorials for older versions of OpenCode, start by crossing the four dead entry points below off your list:

| v1 Approach | v2.5.1 Status | What to Do Now |
| --- | --- | --- |
| `opencode github install` | Removed (as of v2.0.0) | Write your own workflow in `.github/workflows/` that invokes `opencode run` |
| `uses: anomalyco/opencode/github@latest` | Official Action deleted (as of v2.2.0) | Install `@opencode/cli` in a standard Actions step, or run the official install script |
| Commenting `/oc` or `/opencode` on a PR/Issue | No built-in trigger | If you need comment triggers, hand-write an `issue_comment` workflow and verify collaborator permissions yourself |
| `opencode pr <PR-number>` | Removed (as of v2.0.0) | Use `gh pr checkout <PR-number>` (or pair it with `--worktree`) |

::: warning ⚠️ `opencode run` Does Not Parse Slash Commands
Never write `opencode run "/review 123"` in a CI script!

In the `v2.5.1` source, `opencode run` goes through the ordinary message interface `session.prompt`, so it doesn't parse slash commands such as `/review` or `/automation` (slash commands go through `session.command` only inside the TUI input box). In a pipeline, just write the review criteria and output format as a clear prompt.
:::

---

## Follow Along

### Walkthrough 1: Automated PR Review in GitHub Actions (Least Privilege)

There are two official ways to install OpenCode v2 in GitHub Actions; pick either one:

- **Option A (npm, the easiest)**: `npm install --global @opencode/cli` (note that the v2 package name carries the `@opencode/` scope; the old v1 package name won't get you v2).
- **Option B (official install script, no Node required)**: `curl -fsSL https://opencode.ai/v2/install | bash -s -- --no-modify-path`. The script installs into `$HOME/.opencode/bin`, and when it detects `GITHUB_ACTIONS=true` it automatically appends that directory to `$GITHUB_PATH`, so later steps can use `opencode` directly.

Here is a ready-to-deploy read-only review workflow (save it as `.github/workflows/opencode-review.yml`):

```yaml
# .github/workflows/opencode-review.yml
name: opencode-review

on:
  pull_request:
    types: [opened, synchronize, reopened]

permissions:             # Least privilege: read-only access to code + write access for PR comments only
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
          gh pr diff "$PR_NUMBER" | opencode run --standalone --archived \
            --agent plan \
            --model anthropic/claude-sonnet-5-5 \
            "You are a code reviewer. Below is the diff for a pull request. Look for potential bugs and security risks first, then check whether existing behavior could break, and give actionable suggestions for changes. Respond in English." \
            > review.md
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          PR_NUMBER: ${{ github.event.pull_request.number }}
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}

      - name: Post the review
        run: |
          if [ -s review.md ]; then
            gh pr comment "$PR_NUMBER" --body-file review.md
          fi
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          PR_NUMBER: ${{ github.event.pull_request.number }}
```

A breakdown of the key pieces:

| Setting | Purpose |
| --- | --- |
| `--standalone` | Starts a temporary private server for this step alone; it runs as a child process that inherits the step's secrets directly and exits automatically when done, leaving no background process behind |
| `--archived` | Archives the session right away, so repeated CI runs don't stuff the session list full |
| `--agent plan` | Selects the read-only built-in Plan Agent, preventing the review step from accidentally modifying repository files |
| `--model <provider/model>` | The runner doesn't have your machine's global config, so the model must be specified explicitly (swap in the model you use and replace the API key variable name in `env` to match) |
| `> review.md` | `opencode run` writes the model's response body to stdout and tool logs and step headers to stderr, so the redirect captures a clean review report |
| `if [ -s review.md ]` | Prevents posting an empty comment when the model outputs nothing |

**You should see**: once `ANTHROPIC_API_KEY` (or your other model key) is configured under the repository's **Settings > Secrets and variables > Actions**, open a new PR from a branch inside the repository; the Actions log prints the progress steps, and a review comment posted by `github-actions[bot]` lands on the PR.

::: danger 🔒 The Fork PR Secret Security Boundary
1. **Don't switch `pull_request` to `pull_request_target` and then check out the PR's code**: under the `pull_request` event, PRs from external forks get no access to repository secrets and receive a read-only token, by design, as GitHub's way of protecting secrets. If you force `pull_request_target` to check out untrusted fork code and pass in an API key, a malicious PR can steal the key through test scripts, build configuration, or prompt injection.
2. **The right way to review external contributors' PRs**: switch to the `issue_comment` event so a repository maintainer triggers the run manually with a comment after confirming the code is harmless, and verify in the first step with `actions/github-script` that the commenter is an `admin` or `write` collaborator on the repository. For the complete YAML with the permission check, see [5.14 GitHub Integration](/en/5-advanced/14-github).
3. **Grant only minimal `permissions`**: never take the lazy route with `permissions: write-all`, and never stuff secrets unrelated to the current step into `env`.
:::

### Walkthrough 2: When Should You Add `--auto` to a Pipeline?

When `opencode run` runs non-interactively, nobody is sitting at the screen to click "Allow":

- **Without `--auto` (the default)**: for any operation that needs permission approval (writing files or cross-directory access, for example), OpenCode denies it automatically and feeds the rejection back to the model, which suits **purely read-only review or analysis**.
- **With `--auto`**: permission requests that aren't explicitly hit by a `deny` rule (and don't require mandatory manual confirmation) are approved automatically, letting the model edit files and run tests directly on the runner.

::: warning ⚠️ One Hard Line: Never Add `--auto` When Reviewing Untrusted PRs
A PR's code and diff are untrusted input that may hide prompt-injection text. Use `opencode run --standalone --auto` in CI only when all three of the following conditions hold:
1. The trigger is trusted (a `workflow_dispatch` manual run, a `schedule` maintenance job, or a protected internal branch);
2. The task runs in a throwaway CI runner / container / dedicated worktree;
3. The workflow's `permissions` have been tightened to the minimum.
:::

Here is an example of a controlled automation task **triggered manually or on a schedule** (the official install script + `--standalone --auto` sweep a trusted main branch and summarize issues; creating an issue takes nothing more than `issues: write`):

```yaml
# .github/workflows/opencode-weekly-check.yml
name: opencode-weekly-check

on:
  schedule:
    - cron: "0 9 * * 1" # Every Monday at 09:00 UTC
  workflow_dispatch:    # Also allows manual runs from the Actions page

permissions:
  contents: read
  issues: write

jobs:
  weekly-audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6

      - name: Install OpenCode
        run: curl -fsSL https://opencode.ai/v2/install | bash -s -- --no-modify-path

      - name: Run automated check
        run: |
          opencode run --standalone --auto --archived \
            --model anthropic/claude-sonnet-5-5 \
            "Run the project's tests and type checks, and look into recently added TODOs and potential risks. If there are failures that must be followed up on or high-risk issues, write up the reproduction steps and open an issue with gh issue create." \
            > report.md
          cat report.md
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
```

**You should see**: after you click **Run workflow** on the GitHub Actions page, OpenCode automatically runs the check commands on an isolated runner and prints a summary report, calling `gh issue create` to open an issue only when it finds a real problem.

### Walkthrough 3: File-by-File Merge Request Review in GitLab CI

If your team is on GitLab, you likewise need no third-party black-box plugin: install `@opencode/cli` right in `.gitlab-ci.yml` and use `-f` (`--file`) to attach the source files changed in the Merge Request directly to `opencode run`:

```yaml
# .gitlab-ci.yml
ai-review:
  stage: test
  image: node:20
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
  variables:
    GIT_DEPTH: 0 # Diffing against the target branch baseline requires the full commit history
  script:
    - npm i -g @opencode/cli@latest
    - |
      git diff --name-only "$CI_MERGE_REQUEST_DIFF_BASE_SHA...HEAD" | head -n 10 | while IFS= read -r file; do
        [ -f "$file" ] || continue
        echo "=== Reviewing: $file ==="
        opencode run --standalone --archived --agent plan \
          --model anthropic/claude-sonnet-5-5 \
          -f "$file" \
          "Review the quality of the changes in this file, focusing on: 1) Potential bugs and edge cases 2) Security risks 3) Maintainability suggestions. Keep the output concise and in English."
      done
```

A few practical details:
- **Where to store secrets**: add the model provider key (such as `ANTHROPIC_API_KEY`) under the GitLab project's **Settings > CI/CD > Variables**; tick **Masked** to keep it out of the logs, and decide whether to tick **Protected** based on your branch protection policy.
- **Skip deleted files and cap the workload**: `[ -f "$file" ] || continue` skips files deleted by the MR, and `head -n 10` keeps a huge refactor from burning through your quota in one go. In addition, a single `opencode run` command accepts at most `100` `-f` files, and no file may exceed `10 MiB`.
- **Consistent with the GitHub setup**: when a downstream script needs to parse structured results, add `--format json` and the output becomes newline-delimited JSON events (see [5.24 CLI Automation](/en/5-advanced/24-cli-automation) for details).

### Walkthrough 4: Shifting the Gate Left — Local `/review` + `--worktree` + `/automation`

The CI pipeline is the last gate: expensive, and slow to give feedback. Work the following three moves into your daily development, and most problems get eliminated before you ever push:

#### 1. Before Committing and When Reviewing PRs: Local `/review`

Start `opencode` in the repository root and use the built-in slash command `/review` right in the TUI input box:

```text
/review          # By default, reviews all uncommitted local changes (git diff / --cached / status)
/review main     # Reviews all commits on the current branch relative to main
/review 123      # Reviews GitHub PR #123 (calls gh pr view and gh pr diff automatically)
```

What sets `/review` apart from simply pasting a diff and asking AI about it: its built-in prompt requires the model to fetch the diff first and then **read every complete file the changes touch**, reporting only bugs and risks related to this change, with no pleasantries. When reviewing someone else's PR and you don't want the model touching files, switch to the read-only `Plan` Agent before running `/review`.

#### 2. Without Interrupting Your Work: Isolated Review and Auto-Fix with `--worktree`

When you're halfway through the code on your branch and suddenly need to review a PR or run a round of automated fix scripts, there's no need for `git stash`:

```bash
# Option 1: check the PR out into a separate worktree with gh, then go in and use /review to read the PR's latest files in full
gh pr checkout 123 --worktree ../my-project-pr-123
cd ../my-project-pr-123 && opencode

# Option 2: have OpenCode create a new worktree directly and run a one-off auto-fix script
opencode run --worktree=ci-style-fix --auto \
  "Fix the lint errors under the src directory and run the tests, without changing the business logic"
```

Remember two rules for `--worktree` (see [5.25 Git Worktree](/en/5-advanced/25-git-worktree) for the full walkthrough):
- The name must be attached to the flag with `=`: `--worktree=ci-style-fix`. Written as `--worktree ci-style-fix "task"`, `ci-style-fix` is treated as prompt text;
- `--worktree` can only start a new session, so it can't be combined with `-c` / `--continue` or `-s` / `--session`.

#### 3. Routine Local Sweeps and Event Response: `/automation`

Not every periodic check needs to live in remote GitHub Actions or the system `crontab`. For routine sweeps on a developer's machine or an always-on server (summarizing the last 24 hours of commits before the workday begins, running a local build health check on a cron schedule, or listening for failure events pushed by a CI / monitoring MCP server and analyzing the logs automatically), just type `/automation` in an OpenCode session to create a persistent scheduled or event-driven task:

```text
/automation Every weekday at 9 a.m., check the last 24 hours of git commits and the local test status, and give me a 5-line briefing. Time zone: Asia/Shanghai
```

See [3.5 Automations](/en/3-workflow/05-automations) for trigger types (`at` / `every` / `cron` / `event`), zero-token sentinel scripts, and safety switches.

---

## Checkpoint ✅

- [ ] Confirm that `opencode --help` no longer lists the `github` and `pr` subcommands, and stop applying the defunct v1 commands
- [ ] Be able to install OpenCode on a CI runner with `npm install --global @opencode/cli` or the official v2 script
- [ ] Configure minimal `permissions`, an explicit `--model`, and `--standalone` in a GitHub Actions workflow, and understand why `pull_request_target` and `--auto` must never be used on untrusted fork PRs
- [ ] Know how to review MR changes in GitLab CI with `opencode run --archived -f "$file"`
- [ ] Use `/review` locally for pre-commit checks, and know when to bring in `--worktree` and `/automation`

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| `opencode github install` fails with `No directory or command named "github"` | `opencode github` and `opencode pr` were removed in v2 | Switch to a standard workflow + `opencode run --standalone` |
| Running `opencode run "/review 123"` in CI doesn't follow the review template | `opencode run` goes through `session.prompt` and doesn't parse slash commands | Write the review requirements directly as message text; save `/review` for the local TUI |
| The CI log reports that no usable model was found | The runner doesn't have your machine's global config file | Add `--model <provider/model>` to `opencode run` explicitly |
| PRs from external forks don't trigger the workflow or lack the API key | Fork PRs can't access secrets under `pull_request`; this is a security mechanism | Leave things as they are, or switch to an `issue_comment` workflow with collaborator permission checks; never blindly switch to `pull_request_target` |
| In a non-interactive script, AI reports `permission requested ... auto-rejecting` | Non-interactive mode denies permission requests that weren't pre-authorized, by default | Use `--agent plan` for pure review; add `--auto` only when files genuinely must be modified automatically in an isolated environment |
| `gh pr comment` reports insufficient permission | The workflow's `permissions` lack write access | Add `pull-requests: write` to the workflow explicitly |
| In GitLab CI, `-f "$file"` errors with `File not found` or exceeds the limit | The MR deleted that file, or the file is over `10 MiB` | Add `[ -f "$file" ] \|\| continue` before the loop, and filter out large files if necessary |
| The directory created by `--worktree ci-fix` has a random name | The optional value of `--worktree` must be attached with `=` | Rewrite it as `--worktree=ci-fix` |

---

## Lesson Summary

1. **v1 cleanup**: `v2.5.1` has removed `opencode github install`, `opencode pr`, the official `anomalyco/opencode/github` Action, and the built-in `/oc` comment trigger.
2. **Remote pipelines**: GitHub Actions and GitLab CI alike install `@opencode/cli` (or use the official v2 install script) and execute `opencode run --standalone --archived --model ...`, paired with minimal `permissions` and strict fork PR secret isolation; no `--auto` for reviewing untrusted PRs.
3. **Local loop**: use `/review` + `--worktree` for pre-commit checks and everyday PR reviews, and leave scheduled local sweeps and MCP event listening to `/automation`, stopping problems before they reach CI.

---

## Further Reading

- [5.14 GitHub Integration](/en/5-advanced/14-github) - The comment-triggered workflow with collaborator checks, the GitHub MCP server, and a complete guide to connecting Copilot
- [5.24 CLI Automation](/en/5-advanced/24-cli-automation) - Every `opencode run` option, parsing `--format json` events, `opencode serve`, and remote connections
- [5.25 Git Worktree](/en/5-advanced/25-git-worktree) - Parallel development across branches and `--worktree` in practice
- [3.5 Automations](/en/3-workflow/05-automations) - `/automation` scheduling, cron, and MCP event-watching workflows
- [5.5 Permission Control](/en/5-advanced/05-permissions) - Fine-grained `permissions` rules and the `--auto` security boundary
- [CLI Command Reference](/en/appendix/cli) - A quick reference for every OpenCode `v2.5.1` command-line option

---

## Next Lesson Preview

> Up next: **[B5 Dedicated Development Agents](/en/4-scenarios/coder-agents)**.
>
> You'll learn:
> - How to create dedicated Code Reviewer, Security Auditor, and Test Writer Agents
> - How to codify your team's review standards into reusable configuration and invoke them directly with `--agent`, locally and in CI

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Feature | File Path | Lines |
| --- | --- | --- |
| `opencode run`'s full option set and the `--auto` definition (the command table no longer has `github`/`pr`) | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L420-L471) | 49-59, 420-471 |
| Error message shown when running a removed subcommand | [`packages/cli/src/commands/handlers/default.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/default.ts#L21-L36) | 21-36 |
| The `run` handler, server connection, and passing the permission switch | [`packages/cli/src/commands/handlers/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/run.ts#L6-L44) | 6-44 |
| `--standalone` private child-process server (inherits the current environment variables) | [`packages/cli/src/services/standalone.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/standalone.ts#L17-L32) | 17-32 |
| `--worktree` mutual-exclusion check and stdin/message merging | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L59-L78) | 59-78 |
| `-f`/`--file` attached-file limits (100 files, 10 MiB each) | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L163-L195) | 163-195 |
| Default permission denial in non-interactive mode and the `--auto` approval condition | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L97-L113) | 97-113 |
| `opencode run` calls `session.prompt` (no slash-command parsing) | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L211-L225) | 211-225 |
| Separating the assistant's reply (stdout) from progress information (stderr) | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L407-L411) | 407-411 |
| `--worktree[=name]` requires the value to be attached with `=` | [`packages/cli/src/framework/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/framework/flag.ts#L3-L12) | 3-12 |
| The v2 CLI's npm package name, `@opencode/cli` | [`packages/cli/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/package.json#L1-L10) | 1-10 |
| Official install script's `--no-modify-path` and `$GITHUB_PATH` write | [`install`](https://github.com/anomalyco/opencode/blob/v2.5.1/install#L12-L29) | 12-29, 70-71, 521-524 |
| Built-in `/review` command registration | [`packages/core/src/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command.ts#L29-L47) | 29-47 |
| The `/review` prompt (uncommitted changes/commits/branch/PR and reading complete files) | [`packages/core/src/plugin/command/review.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command/review.txt#L9-L40) | 9-40 |
| Built-in `/automation` slash command registration | [`packages/core/src/tool/plugin/automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/automation.ts#L164-L179) | 164-179 |
| CI setup in the official v2 docs | [`services/site/src/docs/content/cli/commands.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/cli/commands.mdx#L16-L33) | 16-33 |

**Key Constants and Functions**:
- `ATTACH_FILE_MAX_BYTES = 10 * 1024 * 1024`: per-file size cap for a single `opencode run -f` attachment (10 MiB, at most 100 files)
- `replyPermission()`: the permission handler for non-interactive runs; it denies automatically by default, and with `--auto` it approves a request automatically once, provided the request isn't a mandatory confirmation
- `optionalValue()`: parses `--worktree[=name]`, requiring an optional value to be attached to the flag with `=` so that subsequent message text isn't swallowed by mistake

</details>
