---
title: "5.15 GitLab Integration: CI/CD & Duo | OpenCode Tutorial"
subtitle: "Using OpenCode in GitLab CI/CD and GitLab Duo"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.15"
duration: "20 minutes"
practice: "25 minutes"
level: "Advanced"
description: "Learn OpenCode v2.5.1 GitLab integration: run @opencode/cli in GitLab CI/CD and Duo with opencode run --standalone, plan agent, permissions, and fork safety."
tags:
  - "GitLab"
  - "CI/CD"
  - "Automation"
prerequisite:
  - "5.14 GitHub Integration"
  - "5.5 Permission Control"
---

# GitLab Integration

> Aligned with OpenCode `v2.5.1`: whether you use GitHub Actions or GitLab CI, OpenCode v2 no longer depends on platform-specific install commands or legacy `auth.json`. Both run uniformly via `@opencode/cli` + `opencode run --standalone` on your CI Runner.

OpenCode integrates into GitLab workflows through standard GitLab CI/CD pipelines or GitLab Duo, pairing with GitLab's official `glab` CLI to read MR and Issue context and post review comments back.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/gitlab-notes.mini.webp"
     alt="5.15 GitLab Integration Study Notes"
     data-zoom-src="/images/5-advanced/gitlab-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

## Comparison with GitHub Integration (v2.5.1)

In `v2.5.1`, CI integration for GitHub and GitLab follows the exact same pattern; only the platform CLI and trigger mechanism differ:

| Dimension | GitHub Actions | GitLab CI/CD |
| --- | --- | --- |
| Package | `npm install --global @opencode/cli` | `npm install --global @opencode/cli` |
| Core Command | `opencode run --standalone` | `opencode run --standalone` |
| Auth Injection | Provider env vars (e.g., `ANTHROPIC_API_KEY`) or `opencode auth import` | Provider env vars (e.g., `ANTHROPIC_API_KEY`) or `opencode auth import` |
| Platform CLI | `gh` (GitHub CLI) | `glab` (GitLab CLI) |
| Trigger | `pull_request` / `issue_comment` workflow | `merge_request_event` pipeline or GitLab Duo `@opencode` |

::: tip 💡 Recommendation
OpenCode usage is identical on both platforms. If you've already read [5.14 GitHub Integration](/en/5-advanced/14-github) or [B4 CI/CD Integration](/en/4-scenarios/coder-cicd), swap `gh` for `glab` and GitHub Secrets for GitLab CI/CD Variables to migrate directly.
:::

---

## GitLab CI/CD Pipeline Walkthrough

<AdInArticle />

### Step 1: Configure CI/CD Authentication Variables

In `v2.5.1`, OpenCode stores credentials in a SQLite database (`opencode.db`) and **no longer uses legacy `OPENCODE_AUTH_JSON` or manually created `~/.local/share/opencode/auth.json` files**. On a GitLab Runner, choose between two standard authentication methods:

1. **Method 1 (Recommended): Inject provider API keys as environment variables**
   - Go to your project's **Settings** > **CI/CD** > **Variables**
   - Add the environment variable for your model provider, such as `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, or `OPENCODE_API_KEY`
   - Add `GITLAB_TOKEN` (with at least the `api` scope) so `glab` or `curl` can post review notes
   - Check **Masked and hidden**, and enable **Protected** as appropriate

2. **Method 2: Import credentials with `opencode auth export / import`**
   - Locally, run `opencode auth export anthropic > cred.json` to export the credential JSON
   - In GitLab CI/CD Variables, add a **File**-type variable (for example, `OPENCODE_CRED_FILE`) with **Masked and hidden** enabled
   - In your pipeline script, run `opencode auth import "$OPENCODE_CRED_FILE"` to load the credential into the Runner's SQLite database

::: danger 🚨 Fork MR Secret Isolation Rule
Merge Requests opened from external fork repositories can carry a modified `.gitlab-ci.yml` or untrusted project scripts. **Never** expose high-privilege API keys or a write-capable `GITLAB_TOKEN` to untrusted fork MR pipelines:
- Mark sensitive variables as **Protected** so they are only injected on protected branches or maintainer-approved pipelines
- Or restrict automatic triggering via `rules` to internal MRs from the same project (`$CI_MERGE_REQUEST_SOURCE_PROJECT_ID == $CI_PROJECT_ID`)
:::

### Step 2: Enforce Read-Only Permissions in the Repository (Recommended)

For automated MR reviews, the safest setup combines two layers:
1. Pass the read-only `--agent plan` flag on the command line
2. Explicitly deny `shell` and `edit` using the plural `permissions` rule array in your repository's `opencode.json` (aligned with [5.5 Permission Control](/en/5-advanced/05-permissions))

```jsonc
// opencode.json (minimal read-only permissions for CI reviews)
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    { "permission": "read", "pattern": "*", "action": "allow" },
    { "permission": "grep", "pattern": "*", "action": "allow" },
    { "permission": "glob", "pattern": "*", "action": "allow" },
    { "permission": "edit", "pattern": "*", "action": "deny" },
    { "permission": "shell", "pattern": "*", "action": "deny" }
  ]
}
```

::: warning ⚠️ Safety Boundary of `--auto`
In non-interactive mode, OpenCode denies any permission request that would normally require human approval. Pass `--auto` **only** when you explicitly want the pipeline to modify files or execute commands. For pure MR review jobs, **do not** pass `--auto`—combining `--agent plan` with read-only `permissions` keeps the job safely read-only.
:::

### Step 3: Write `.gitlab-ci.yml` for Automated MR Reviews

Here is a standard `.gitlab-ci.yml` example built on `v2.5.1` `@opencode/cli`:

```yaml
# .gitlab-ci.yml
stages:
  - review

opencode-mr-review:
  stage: review
  image: node:22-slim
  rules:
    # Trigger only on internal MRs to keep sensitive variables isolated from external fork MRs
    - if: '$CI_PIPELINE_SOURCE == "merge_request_event" && $CI_MERGE_REQUEST_SOURCE_PROJECT_ID == $CI_PROJECT_ID'
  before_script:
    - apt-get update -qq && apt-get install -y -qq git curl
    - npm install --global @opencode/cli
  script:
    - git fetch origin "$CI_MERGE_REQUEST_TARGET_BRANCH_NAME"
    - |
      git diff "origin/${CI_MERGE_REQUEST_TARGET_BRANCH_NAME}...HEAD" | \
      opencode run --standalone \
        --agent plan \
        --model anthropic/claude-sonnet-4-5 \
        "You are a code reviewer. Below is the diff for a Merge Request. Focus on bugs, security risks, and breaking changes, and output a concise review." \
        > review.md
    - |
      if [ -s review.md ]; then
        curl --silent --show-error --fail \
          --request POST \
          --header "PRIVATE-TOKEN: ${GITLAB_TOKEN}" \
          --data-urlencode "body=$(cat review.md)" \
          "${CI_API_V4_URL}/projects/${CI_PROJECT_ID}/merge_requests/${CI_MERGE_REQUEST_IID}/notes"
      fi
  artifacts:
    when: always
    paths:
      - review.md
    expire_in: 7 days
```

Why each line is written this way:

| Pattern | Why |
| --- | --- |
| `npm install --global @opencode/cli` | The official `v2.5.1` npm package name; legacy `opencode-ai` does not install v2 |
| `opencode run --standalone` | Starts an isolated server dedicated to this job, picks up API keys from the current environment, and exits cleanly when done |
| `--agent plan` | Uses the built-in read-only Plan Agent so review runs cannot accidentally modify code |
| `> review.md` | `opencode run` writes the model response to stdout and diagnostic logs to stderr, so redirecting stdout captures clean Markdown output |

::: info 📦 About the Third-Party Community CI Component `nagyv/gitlab-opencode`
The community-maintained [nagyv/gitlab-opencode](https://gitlab.com/nagyv/gitlab-opencode) repository provides a packaged GitLab CI Component. Because it is a **third-party community solution**, check the [GitLab Component Catalog](https://gitlab.com/explore/catalog/nagyv/gitlab-opencode) before referencing it to verify that the version has migrated to OpenCode v2 (`@opencode/cli` and `opencode run --standalone`) rather than relying on legacy `OPENCODE_AUTH_JSON` / `auth.json` inputs.
:::

---

## GitLab Duo and `glab` CLI Integration

If you use the GitLab Duo Agent Platform, mention `@opencode` in an Issue or MR comment to trigger a Flow on your GitLab Runner, and pair it with [glab](https://gitlab.com/gitlab-org/cli) (GitLab's official CLI) to read and update Issues, MRs, and pipeline state.

::: tip Official Documentation
For GitLab Duo platform setup (service accounts, Flow triggers, and permissions), see the [GitLab Official Documentation](https://docs.gitlab.com/user/duo_agent_platform/agent_assistant/).
:::

<details>
<summary><strong>Click to expand a v2.5.1-aligned GitLab Duo Flow example</strong></summary>

```yaml
image: node:22-slim
commands:
  - npm install --global @opencode/cli
  - export GITLAB_TOKEN=$GITLAB_TOKEN_OPENCODE
  - apt-get update --quiet && apt-get install --yes curl git && rm --recursive --force /var/lib/apt/lists/*
  # Install glab and configure git author identity as needed
  - git config --global user.email "opencode@gitlab.com"
  - git config --global user.name "OpenCode"
  # Authentication works directly via ANTHROPIC_API_KEY; no manual auth.json needed
  # To allow editing repository files, pass --auto explicitly and run only on controlled branches
  - |
    opencode run --standalone --auto \
      --model anthropic/claude-sonnet-4-5 \
      "You are an AI assistant helping with GitLab operations.
      Context: $AI_FLOW_CONTEXT
      Task: $AI_FLOW_INPUT
      Event: $AI_FLOW_EVENT
      Use the authenticated glab CLI to inspect issues/MRs and post a concise summary note."
variables:
  - ANTHROPIC_API_KEY
  - GITLAB_TOKEN_OPENCODE
  - GITLAB_HOST
```

</details>

::: info Configuration Notes
- `$AI_FLOW_CONTEXT`, `$AI_FLOW_INPUT`, and `$AI_FLOW_EVENT` are context variables injected by GitLab Duo
- `$CI_PROJECT_PATH`, `$CI_API_V4_URL`, and `$CI_MERGE_REQUEST_IID` are predefined GitLab CI variables; see the [GitLab CI/CD Predefined Variables documentation](https://docs.gitlab.com/ee/ci/variables/predefined_variables.html) for the full reference
:::

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| Runner reports model not found or authentication failure | Provider API key env var is missing, or the job still writes legacy `auth.json` | Set `ANTHROPIC_API_KEY` (or your provider's env var) in GitLab CI/CD Variables, or load credentials with `opencode auth import` |
| `opencode run` stalls or denies tool permissions | In non-interactive mode, permissions requiring human confirmation are denied by default | Use `--agent plan` for review-only jobs; add `--auto` only when automated edits are intended, and constrain scope with the `permissions` array |
| Fork MRs fail to post review comments | Protected variables are not injected into unprotected fork pipelines | This is intentional for security; trigger automatically only on internal MRs, or have a maintainer run a controlled pipeline manually |
| `glab` or API comment call returns 401/403 | `GITLAB_TOKEN` lacks required scopes | Grant at least the `api` scope; add `write_repository` only if the job needs to push branches |
| Empty comment posted to the MR when `review.md` is empty | The model produced no output or the upstream request failed | Guard the POST request with `[ -s review.md ]` and inspect stderr in the job logs |

---

## Related Lessons

- [5.14 GitHub Integration](/en/5-advanced/14-github) — GitHub Actions and `/review` workflows
- [B4 CI/CD Integration](/en/4-scenarios/coder-cicd) — More CI pipeline patterns and permission boundaries
- [5.5 Permission Control](/en/5-advanced/05-permissions) — Configure the `permissions` rule array and read-only rules
- [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) — OpenCode `v2.5.1` configuration file format

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| `opencode run` non-interactive entry point, `--auto`, and standalone server resolution | [`packages/cli/src/commands/handlers/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/run.ts#L6-L44) | 6-44 |
| `opencode auth export / import / list / switch` CLI command definitions | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L189-L250) | 189-250 |
| `opencode auth export` SQLite credential export implementation | [`packages/cli/src/commands/handlers/auth/export.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/export.ts#L1-L40) | 1-40 |
| `opencode auth import` credential import implementation (file or stdin) | [`packages/cli/src/commands/handlers/auth/import.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/import.ts#L1-L45) | 1-45 |

</details>
