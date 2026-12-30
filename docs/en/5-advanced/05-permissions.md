---
title: "OpenCode Permissions, Policies & Auto / YOLO Mode"
subtitle: "v2 Permission Rules and Managed Policy Configuration"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.5"
duration: "20 minutes"
practice: "15 minutes"
level: "Advanced"
description: "Configure OpenCode permissions and auto-approval (--auto / --yolo): ordered rules for shell, edit, read, and MCP, non-bypassable policies, and how to audit or revoke saved Always-allow approvals."
tags:
  - "Permissions"
  - "Security"
  - "permissions"
  - "policies"
  - "external_directory"
prerequisite:
  - "5.1a Configuration Basics"
  - "5.1b Advanced Configuration"
---

# 5.5 Permission Control

> 💡 **One-line summary**: Use the `permissions` rule array to govern day-to-day tool calls, and use `policies` to set non-bypassable organizational guardrails. This lesson is aligned with the OpenCode `v2.5.1` source code.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/05-permissions-notes.mini.webp" alt="Permission Control Study Notes" data-zoom-src="/images/5-advanced/05-permissions-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Write global and fine-grained rules with the native v2 plural `permissions` ordered rule array
- Distinguish common permission actions (`shell`, `edit`, `read`, `subagent`, `external_directory`, `artifact_publish`, and MCP tools) and wildcard matching rules
- Explain rule evaluation precedence, multi-resource aggregation, and project-scoped persistent approvals
- Audit rules left behind by an accidental "Always allow" with `opencode api permission.saved.list`, then revoke (`DELETE /api/permission/saved/<id>`) or narrow (`PATCH`) them
- Understand the true permission boundaries of `--auto` / `autoaccept` in the TUI and non-interactive `opencode run`
- Enforce top-priority `policies` across Providers, tools, MCP servers, Skills, plugins, and automatic approvals
- Migrate legacy v1 `permission` / `tools` configurations cleanly to v2

---

## Your Current Challenges

- You worry about the AI running `rm -rf`, `git push --force`, or reading secret files directly
- You want read-only commands to run automatically without constant confirmation prompts interrupting your flow
- You run scripts or CI jobs with `opencode run --auto` and aren't sure which high-risk operations might slip through
- After upgrading from v1 to `v2.5.1`, you're unsure whether to write singular `permission` or plural `permissions`, or why a `bash` rule no longer matches commands

---

## When to Use This

- When you need to: draw clear boundaries across tools, file paths, and commands, or enforce security policies across a team and CI pipelines
- And don't want to: rely on telling the AI in a prompt "please don't break anything" and hoping for the best

---

## Permission Decisions and Rule Model

### Three Effects (`effect`)

Every permission rule resolves to one of three effects:

| Effect | Description |
| --- | --- |
| `allow` | Runs immediately without prompting |
| `ask` | Pauses and opens an approval prompt where you choose `once`, `always`, or `reject` |
| `deny` | Rejects the call outright; if an entire action is denied for all resources, that tool is hidden from the model's tool list |

### Native Syntax: Plural `permissions` Ordered Rule Array

In `opencode.json(c)`, the native v2 key is **plural `permissions`**. Its value is an ordered array of rule objects, each with three required fields:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git *", "effect": "allow" },
    { "action": "shell", "resource": "git push *", "effect": "ask" },
    { "action": "shell", "resource": "rm -rf *", "effect": "deny" }
  ]
}
```

| Field | Type | Description |
| --- | --- | --- |
| `action` | string | Tool or permission action name (such as `read`, `edit`, `shell`, `subagent`, `external_directory`, `artifact_publish`, an MCP tool name, or wildcard `*`) |
| `resource` | string | Resource pattern to match (file path, Shell command text, URL, subagent ID, etc.; supports `*` and `?`) |
| `effect` | `"allow"` \| `"ask"` \| `"deny"` | Policy applied when the rule matches |

::: info 🤔 Why Did v2 Switch from an Object to a Rule Array?
Permission evaluation depends on **definition order**. By specification, JSON objects do not guarantee stable key ordering across serializers and tooling. An ordered array makes every rule's position explicit and unambiguous, and allows multiple configuration layers to concatenate cleanly in load order.
:::

### Matching Priority: Last-Match-Wins

When evaluating a `permissions` rule array, OpenCode scans from the end backward and picks the **last rule that matches both `action` and `resource`** (Last-Match-Wins):

1. **Standard layout**: Put broad defaults (`"resource": "*"`) **first**, and specific overrides **after** them.
2. **Fallback on no match**: If no rule matches, the default outcome is `ask`.
3. **Multi-resource aggregation**: When a single call touches multiple resources (such as a chained command `git status && rm -rf tmp`, or a `patch` editing several files), each resource is evaluated independently and combined by **`deny > ask > allow`**—if any single resource hits `deny`, the entire call is rejected.

Using the configuration above, running `git push origin main` evaluates as follows:
- Matches `{ action: "shell", resource: "*", effect: "ask" }`
- Matches `{ action: "shell", resource: "git *", effect: "allow" }`
- Matches `{ action: "shell", resource: "git push *", effect: "ask" }` (last match)
- Final decision: **`ask`**.

### Precedence Across Permission and Policy Layers

At runtime, a permission request is resolved across multiple layers, from lowest to highest priority:

```text
1. Default baseline (Agent.Info.default: *: allow; reading .env is ask)
       ↓ appended override
2. Built-in Agent rules (e.g., Plan denies edits outside ~/.opencode/plan/*)
       ↓ appended override
3. Global and project top-level permissions (concatenated in 9-layer config order; project after global)
       ↓ appended override
4. Agent-specific agents.<name>.permissions
       ↓ appended override
5. Session-level session.permissions (attached at runtime)
       ↓ fallback for ask only
6. Project-level saved approvals (stored in SQLite when clicking Always allow; never overrides deny)
       ↓ top-priority hard guardrail
7. Managed policies (Managed dir/MDM > Organization integrations > Remote > Global > Project)
```

> For the 9-layer discovery and loading order of the main configuration file, see [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) and [5.1b Advanced Configuration](/en/5-advanced/01b-config-advanced).

### Wildcards, Path Expansion, and Case Sensitivity

| Feature | Behavior |
| --- | --- |
| `*` | Matches zero or more arbitrary characters (including newlines) |
| `?` | Matches exactly one character |
| Trailing ` *` (space + asterisk) | Compiled as an optional argument suffix `( .*)?`, so `"git *"` matches both `"git status"` and bare `"git"` |
| Path separators | `\` is normalized to `/` before matching, making rules portable across platforms |
| `~` and `$HOME` expansion | Expanded to the home directory only for path-based actions (`read`, `edit`, `external_directory`); `shell` rules match raw command text and are not expanded |
| Case sensitivity | `read`, `edit`, and `external_directory` are case-insensitive by default on macOS and Windows (preventing `.ENV` from bypassing `*.env`), and remain case-sensitive on Linux and POSIX sandboxes |

---

## Backward Compatibility with v1 Syntax (`permission` / `tools`)

If you still have OpenCode v1 configs, you do not need to rewrite everything on day one. The `v2.5.1` config normalizer accepts legacy syntax and concatenates rules within the same file in **`tools` → `permission` → `permissions`** order (native `permissions` comes last and takes highest priority):

```jsonc
// Legacy v1 syntax (still accepted and auto-converted on load)
{
  "permission": {
    "edit": "ask",
    "bash": {
      "*": "ask",
      "git *": "allow"
    }
  }
}
```

This automatically expands into the equivalent native v2 rule array:

```jsonc
// Native v2 syntax (recommended)
{
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git *", "effect": "allow" }
  ]
}
```

During compatibility conversion, legacy tool names are automatically mapped to v2 action names:

| v1 Tool / Permission Name | v2 Action Name | Description |
| --- | --- | --- |
| `bash` | `shell` | Terminal command execution |
| `task` | `subagent` | Spawning subagents |
| `write`, `patch`, `apply_patch` | `edit` | All file modifications are consolidated under `edit` |
| `experimental_image_generate` | `generate_image` | Built-in image generation tool |
| `experimental_video_generate` | `generate_video` | Built-in video generation tool |

::: warning Always Use v2 Action Names Inside Native `permissions` Arrays
Action renames such as `bash` → `shell`, `task` → `subagent`, and `write`/`patch` → `edit` **only run when migrating legacy `permission` / `tools` keys** (native `permissions` only renames the legacy media tools `experimental_image_generate` / `experimental_video_generate`). Writing `"action": "bash"` inside a native `permissions` array will not match any tool.

In addition, the legacy v1 environment variable `OPENCODE_PERMISSION` is no longer read in `v2.5.1`. To override permissions temporarily from the command line, use `OPENCODE_CONFIG_CONTENT='{"permissions":[...]}'` instead.
:::

---

## Common Permission Actions (`action`)

In `v2.5.1`, every permission action uses the uniform `{ "action": "...", "resource": "...", "effect": "..." }` format—there is no longer a split between "object syntax" and "simple syntax" as in v1.

### Core Built-in Tool Actions

| `action` | Scope | `resource` Value Matched | Notes |
| --- | --- | --- | --- |
| `read` | `read` tool (files, directories, media, Skill resources) | Project-relative path, external absolute path, or `skill://...` | Defaults to `ask` for `*.env` / `*.env.*`, and `allow` for `*.env.example` |
| `edit` | `edit`, `write`, `patch`, `opencode_worktree_create`, and `opencode_worktree_remove` | Project-relative path or external absolute path | Denying `edit` blocks file writes and worktree creation/removal (`worktree_create` checks `edit` since `v2.7.0`) |
| `shell` | `shell` tool (formerly `bash`) | Individual subcommand text after static scanning | Directory changes also trigger an `external_directory` check first |
| `glob` | `glob` tool | Passed glob `pattern` | - |
| `grep` | `grep` tool | Passed search `pattern` | - |
| `webfetch` | Code Mode `fetch()` for external URLs and media URL reads (standalone `webfetch` tool removed in `v2.7.0`) | Full URL | `deny` rules are re-evaluated on every HTTP redirect; custom agents that deny `execute` must allow it to fetch URLs directly |
| `websearch` | `websearch` tool | Search `query` string | Set top-level `"websearch": false` to disable completely |
| `subagent` | `subagent` tool (formerly `task`) | Target subagent ID (e.g., `explore`, `general`) | Denied subagents are removed from the tool description's available list |
| `skill` | `skill` tool (and reading `skill://` resources) | Skill ID (MCP-sourced Skills check both `<id>` and `<id>@<version>`) | Denied Skills are hidden from `<available_skills>` |
| `question` | `question` tool | `"*"` | Denied by default for the built-in `general` subagent |

### Security Boundary, Artifact, and Extension Actions

| `action` | Scope | `resource` Value Matched | Notes |
| --- | --- | --- | --- |
| `external_directory` | Accessing local directories or remote machine paths outside the project workspace | Target directory glob (e.g., `/tmp/*`) | See "External Directory Access Control" below |
| `artifact_publish` | Publishing interactive static artifacts (`opencode.artifact_*`) | `<destination>:<visibility>` | **Explicit-authorization action**: ignores wildcard `action: "*"` allows; must be allowed explicitly |
| `execute` | Code Mode JavaScript sandbox entry point | `"*"` | When fully set to `deny`, permitted Code Mode tools automatically fall back to direct tools; built-in `explore` allows `execute` by default since `v2.7.0` |
| `opencode_api` | Code Mode `fetch("opencode:///api/...")` calls to allowlisted OpenCode API routes (new in `v2.7.0`) | Route pattern (e.g., `POST /api/session`) | Separate from `shell` rules; denied by default on built-in `plan`; cross-directory requests also check `external_directory`; add explicit rules for locked-down custom agents |
| `browser` | All built-in desktop browser `browser.*` tools | Browser operation resource | Disabled by default via plugin guard; allowed per session only when a desktop tab is attached |
| `generate_image` / `generate_video` | Built-in image and video generation tools | Model reference (e.g., `google/gemini-3-pro-image`) | Writing output to a specified path also checks `edit` and `external_directory` |
| `<namespace>_<tool>` | Code Mode namespaced built-in tools | Tool-specific resource (e.g., `opencode_read_mcp_resource` matches `<server>:<uri>`) | Dots `.` in the namespace become `_`, such as `automation_create` or `opencode_list_mcp_events` |
| `<server>_<tool>` | External tools exposed by MCP servers | `"*"` | Characters outside `[a-zA-Z0-9_-]` in server and tool names become `_`; use `github_*` to target an entire MCP server |
| `todowrite` | Todo list tool (experimental opt-in) | `"*"` | Registered only when the `todo` feature flag is enabled |

> 📝 **Actions removed since v1**: `v2.5.1` removed `list`, `todoread`, `codesearch`, `lsp`, `plan_enter`, and `plan_exit`, and `doom_loop` no longer has an automatic runtime trigger in core. For the complete catalog of built-in tools, see [5.17 Built-in Tools](/en/5-advanced/17-tools).

### Example: Controlling MCP Tool Permissions

Suppose you configured an MCP server named `github` under `mcp.servers`. To allow read-only queries, ask before mutations, and block delete tools outright:

```jsonc
{
  "permissions": [
    { "action": "github_*", "resource": "*", "effect": "ask" },
    { "action": "github_get_*", "resource": "*", "effect": "allow" },
    { "action": "github_list_*", "resource": "*", "effect": "allow" },
    { "action": "github_delete_*", "resource": "*", "effect": "deny" }
  ]
}
```

If you want to stop OpenCode from connecting to a specific MCP server altogether (without even fetching its tool catalog), configure `mcp.use` under top-level `policies`—see "Managed Policies (`policies`)" below.

---

## Default Rules and External Directory Access Control

### Out-of-the-Box Default Rules

Before any user configuration loads, every Agent starts from the baseline in `Agent.Info.default`:

```jsonc
// Built-in default baseline (packages/schema/src/agent.ts)
[
  { "action": "*", "resource": "*", "effect": "allow" },
  { "action": "read", "resource": "*.env", "effect": "ask" },
  { "action": "read", "resource": "*.env.*", "effect": "ask" },
  { "action": "read", "resource": "*.env.example", "effect": "allow" }
]
```

On top of that baseline, OpenCode `v2.5.1` applies several built-in guardrails:

1. **`.env` read prompts**: Reading `*.env` or `*.env.*` prompts for confirmation (`ask`) rather than denying outright; example files matching `*.env.example` are allowed directly.
2. **Explicit authorization for `artifact_publish`**: `artifact_publish` belongs to `explicitActions` in core. Even if an earlier rule matches `{ "action": "*", "resource": "*", "effect": "allow" }`, publishing will not auto-approve unless an explicit `"action": "artifact_publish"` allow rule exists (or the user saves that target with "Always allow").
3. **Built-in Agent restrictions**: `plan` denies edits outside `~/.opencode/plan/*`; `general` denies `question` and `subagent`; `explore` allows only read, search, read-only Shell, and external directory lookups. See [5.2c Agent Permissions & Security](/en/5-advanced/02c-agent-permissions) for the full matrix and customization details.
4. **Built-in browser disabled by default**: `BrowserPlugin` appends a deny rule after config loading so sessions without an attached browser tab cannot drive the desktop browser.

### External Directory Access Control (`external_directory`)

Whenever `read`, `edit`, `write`, `patch`, `shell` (such as `cd ..` or targeting an external working directory), or image/video file output touches a path **outside the current working directory and project Git root**, `FileAccess` runs an `action: "external_directory"` permission check against `<dir>/*` (using the parent directory if the target is a file).

::: tip Note the Default Behavior Change in v2.5.1
In v1, the built-in default rules set `external_directory` to `ask`. In `v2.5.1`, because `Agent.Info.default` starts with `{ action: "*", resource: "*", effect: "allow" }` and does not append an `external_directory: ask` rule, **external directory access does not prompt by default out of the box**.

If you want to restore "ask before accessing directories outside the project" or block external access completely, add explicit rules under `permissions`:
:::

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    // Prompt by default before accessing directories outside the project
    { "action": "external_directory", "resource": "*", "effect": "ask" },
    // Allow common external directories (~ and $HOME expand automatically)
    { "action": "external_directory", "resource": "/tmp/*", "effect": "allow" },
    { "action": "external_directory", "resource": "~/shared-docs/*", "effect": "allow" },
    // Block sensitive system directories outright
    { "action": "external_directory", "resource": "/etc/*", "effect": "deny" },
    { "action": "external_directory", "resource": "~/.ssh/*", "effect": "deny" }
  ]
}
```

---

## Shell Command Static Scanning and Matching

`v2.5.1` ships a brand-new **Portable Shell Scanner** supporting POSIX / Bash / Zsh and PowerShell, replacing v1's `tree-sitter-bash` parser and legacy Arity prefix table.

### 1. What Rule Matching Inspects

Before executing a `shell` command, the scanner splits compound commands (`&&`, `||`, `;`, pipes `|`, command substitutions, etc.) into individual subcommands and checks each one:

- **Command text**: Each subcommand's full text is matched as the `resource` of the `shell` action. For example, `git status --short && npm run test` evaluates both `git status --short` and `npm run test`; if either matches `deny`, the whole command is blocked.
- **Directory arguments**: Target paths passed to directory-changing commands (`cd`, `chdir`, `pushd`, `Set-Location`) are extracted and checked against `external_directory` first.

### 2. What Prefix "Always Allow" Saves

When you select `always` on a `shell` prompt, OpenCode does not blindly whitelist all of `docker *` or `git *`. Instead, `ShellParse.prefix()` derives a scoped safe prefix:

| Category | Example Programs | Executed Command | Saved Pattern on `always` |
| --- | --- | --- | --- |
| Default 1-word | `rm`, `cat`, `curl`, `chmod` | `rm -rf dist` | `rm *` |
| 2-word programs (`TWO_WORD`) | `git`, `docker`, `npm`, `pnpm`, `yarn`, `bun`, `cargo`, `go`, `kubectl`, `terraform`, `brew`, `pip`, `python` | `git status --short`<br>`docker ps -a` | `git status *`<br>`docker ps *` |
| 3-word subcommands (`THREE_PAIR`) | `npm run`, `pnpm run`, `yarn run`, `bun run`, `docker compose`, `git config`, `git remote`, `git stash`, `kubectl rollout`, `cargo run`, `terraform workspace` | `npm run test`<br>`docker compose up -d` | `npm run test *`<br>`docker compose up *` |
| 3-word programs (`THREE_WORD`) | `aws`, `az`, `doctl`, `gcloud`, `gh`, `sfdx` | `gh pr view 42` | `gh pr view *` |

### 3. Protection Against Unverifiable Commands (Preventing `eval` Bypass)

If a command uses `eval` or other dynamic constructs that the scanner cannot statically split before execution:

- **If your active rules contain any `shell` `deny` rule**: OpenCode immediately fails with `UnverifiableError` and refuses to run the command, preventing `eval` from bypassing your deny rules.
- **Even if no `shell` `deny` rule exists**: OpenCode forces checks against `external_directory: ["*"]` and `shell: [raw command]`, and **disables saving an `always` rule** (single-use approval only).

### Practical `shell` Permission Example

```jsonc
{
  "permissions": [
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git status *", "effect": "allow" },
    { "action": "shell", "resource": "git diff *", "effect": "allow" },
    { "action": "shell", "resource": "git log *", "effect": "allow" },
    { "action": "shell", "resource": "npm run test *", "effect": "allow" },
    { "action": "shell", "resource": "npm run lint *", "effect": "allow" },
    { "action": "shell", "resource": "rm -rf *", "effect": "deny" },
    { "action": "shell", "resource": "sudo *", "effect": "deny" }
  ]
}
```

> 💡 Remember the trailing ` *` rule: `"git status *"` matches both `git status` and `git status --short`.

<AdInArticle />

---

## Approval Decisions: `once` / `always` / `reject`

When a request resolves to `ask`, the UI displays an approval prompt with three reply options (`Permission.Reply`):

| Decision | Behavior | Scope |
| --- | --- | --- |
| `once` | Approves only this single invocation | Current call only; not written to the database |
| `always` | Approves this call and saves the tool's suggested `save` pattern into the project SQLite `permission` table; also auto-approves other queued non-mandatory (non-`required`) requests that match the new rule | **Persists across sessions for the current project** |
| `reject` | Rejects this call and cascades the rejection to all other pending approval requests in the same assistant message batch | Current step / batch only |

### True Persistence Boundaries of `always`

Unlike v1—where `always` applied only to the current session—`v2.5.1` persists `always` decisions **per project in SQLite** via `PermissionSaved`, so they carry over to future sessions. Two built-in guardrails keep this safe:

1. **Tool-scoped save granularity**:
   - `shell` saves only a safe command prefix (such as `git status *`); unverifiable commands have no `save` pattern, so "Always allow" is unavailable.
   - `webfetch` uses `Permission.site()` to save only the target origin (e.g., `https://docs.example.com` and `https://docs.example.com/*`), so approving one page never opens up the entire web.
   - MCP-sourced `skill` saves a versioned `<id>@<version>` pattern, ensuring a remote Skill version update triggers a fresh confirmation.
   - `external_directory` saves the target external directory glob (or the external project root's `*` if the path belongs to another project).
2. **`fallback` semantics**: Saved approvals only settle requests that would otherwise resolve to `ask`—they **never override any `deny` rule**. If managed `policies` sets `experimental.permission.save: deny` for that resource, OpenCode hides "Always allow" and ignores any previously saved records.

### Saved Approvals Are a Hidden Layer: Know What They Override

The `fallback` semantics in `packages/core/src/permission/policy.ts` (`evaluateRule`) boil down to one sentence:

> **Any request that resolves to `ask`—whether from an explicit `ask` rule you wrote or the default when no rule matches—is first checked against the project's saved approvals. A match becomes `allow`. Only `deny` and `allow` are left untouched.**

In other words: **the `ask` rules you carefully wrote in `opencode.json` are not a hard boundary.** A single "Always allow" punches a permanent hole through them for that project, while the config file stays byte-for-byte identical and `opencode debug config` shows nothing. Here is a lab run against the `v2.6.7` server (isolated HOME, project config `shell * → ask`):

| Step | Action | Result |
| --- | --- | --- |
| 1 | Request `git push origin main` | `ask` (config asks) |
| 2 | Reply `always`; the tool proposed the prefix `git push *` | 1 row written: `shell: git push *` |
| 3 | **Same config**, request `git push origin main` again | **`allow`** (no prompt) |
| 4 | Request the more dangerous `git push --force origin main` | **`allow`** (covered by the `git push *` prefix) |
| 5 | Request `rm -rf dist` while config has `shell: rm * → deny` | `deny` (`deny` always wins; no prompt is even created) |

Compound commands have a larger blast radius: the scanner splits them into sub-commands and **saves one prefix per segment**, keeping only the first word for any program not listed in `TWO_WORD` / `THREE_PAIR` / `THREE_WORD` (`prefix()` in `packages/core/src/shell/parse.ts`). The table below is the real output of `ShellParse.scan()` on `v2.7.0`:

| The command you clicked "Always allow" on | Prefixes actually written to the database | Why it hurts |
| --- | --- | --- |
| `sudo dumpsys device \| grep -E "sync" \| head -n 30` | `sudo *`, `grep *`, `head *` | One read-only diagnostic buys `sudo *` for the whole project; `sudo rm -rf /etc/nginx` stops asking too (upstream [#64627](https://github.com/anomalyco/opencode/issues/64627)) |
| `kubectl get pods -n prod && kubectl delete pod bad-pod -n prod` | `kubectl get *`, `kubectl delete *` | The mutating verb is permanently approved alongside the read |
| `rm -rf ./dist && npm run build` | `rm *`, `npm run build *` | `rm *` approves every `rm` in the project |
| `curl -s https://example.com \| bash` | `curl *`, `bash *` | Any URL piped into any `bash` |
| `cat ~/.ssh/id_rsa` | `cat *` | Reads any file, including sensitive files outside the project |
| `git push origin main` | `git push *` | `--force` is covered as well |

### Which Button Is the Primary Action? Desktop / Web vs. TUI

The same approval card has a different default per client (per the `v2.7.0` source):

| Client | Saveable request (tool proposed `save` patterns) | Non-saveable request |
| --- | --- | --- |
| **Desktop and Web** (the same Rune UI, `session-view/src/dock/permission.rs`) | The main button (`Variant::Submit`) is **Always allow**; **Allow once is tucked into the ▾ menu on the right**, two clicks away | The main button is **Allow once** |
| **TUI** (`routes/session/permission.tsx`) | Options are listed `once` → `always` → `reject`, so **Allow once comes first** | Only `once` and `reject` |

::: warning The muscle-memory trap (upstream #72109; fix not merged as of `v2.7.0`)
Since `v2.6.0` (PR [#71526](https://github.com/anomalyco/opencode/pull/71526)), Desktop / Web make Always allow the one-click primary button. If you rely on `ask` rules to guard `git push` or `kubectl delete`, one habitual Enter stores a **durable, project-scoped rule that overrides `ask`** in the database. The community PR that swaps the buttons, [#73250](https://github.com/anomalyco/opencode/pull/73250), was still open at `v2.7.0`; until it lands, open the ▾ menu and pick **Allow once** for anything risky.
:::

### Audit and Revoke: `opencode api permission.saved.*`

As of `v2.7.0`, neither the TUI nor Desktop has a screen to list or revoke saved approvals (upstream [#74037](https://github.com/anomalyco/opencode/issues/74037) is the open Permission-editor request), and the official docs only say "Review broad approvals and remove those no longer needed." The actual entry points are three HTTP routes (`packages/protocol/src/groups/permission.ts`), reachable straight from the `opencode api` subcommand:

```bash
# 1. List every saved approval for a project (always pass the absolute path; see the note below)
opencode api permission.saved.list --param 'location[directory]=/abs/path/to/project'
# Equivalent: opencode api get '/api/permission/saved?location[directory]=/abs/path/to/project'

# 2. Revoke one row (ids look like psv_xxx; take it from step 1)
opencode api delete /api/permission/saved/psv_2c4b7de39001vxjZb63abWXwUW
# Equivalent: opencode api permission.saved.remove --param id=psv_2c4b7de39001vxjZb63abWXwUW

# 3. Narrow instead of revoke: turn git push * into main-branch-only
opencode api patch /api/permission/saved/psv_2c4b4323c002UbbH6rEI4lqIsi \
  --data '{"resource":"git push origin main *"}'

# Or filter by project id: --param projectID=<id> (map ids to paths with opencode api get /api/project)
```

Response shape (captured on `v2.6.7`):

```json
{
  "data": [
    {
      "id": "psv_2c4b7de39001vxjZb63abWXwUW",
      "projectID": "5ac5bfb2fad234bf5549f57c3c09867159c0210d",
      "action": "shell",
      "resource": "sudo *",
      "time": { "created": 1798596714041, "updated": 1798596714041 }
    }
  ]
}
```

What the lab confirmed:

- **It survives a server restart**: `time.created` was still there after `opencode serve` was killed and restarted, and the rule kept applying until revoked.
- **Revocation is immediate**: after deleting `sudo *`, the very same `sudo rm -rf /etc/nginx` went back to `ask`.
- **Use `PATCH` to narrow, not just to revoke**: changing `git push *` to `git push origin main *` made `git push --force origin main` prompt again while `git push origin main` stayed silent.
- If the server has a password (an explicit `--hostname` / `--port` start prints `server password`), export `OPENCODE_PASSWORD=<password>`; target a specific server with `--server http://127.0.0.1:<port>`.
- **Empty list? Check the Location first.** Without `location[directory]` the route queries the **server's own default directory** (wherever, and by whomever, the background service was started), regardless of your terminal's cwd. In the lab, with the server started in another directory, a bare `permission.saved.list` returned `{"data":[]}` for the project; adding `--param 'location[directory]=<absolute project path>'` listed the real rows.

#### Enterprise / shared machines: disable "Always allow" up front

When several dev machines or CI runners share one repo, prevent the problem instead of cleaning up after it: a managed `policies` rule removes the button and makes OpenCode ignore existing records (`saveDenied` in `packages/core/src/managed-policy.ts`):

```jsonc
{
  "policies": [
    // Deny saving for all of shell; narrow it to one resource with e.g. "shell:sudo *"
    { "action": "experimental.permission.save", "resource": "shell:*", "effect": "deny" }
  ]
}
```

### Two Rejection Modes

- **Reject without feedback**: Throws `Permission.DeclinedError` and halts the current turn immediately so the model does not keep retrying workarounds in the same turn.
- **Reject with feedback**: Throws `Permission.CorrectedError`, returning your explanation as a tool error so the model can adjust its approach and continue the current turn.

---

## Real Boundaries of Automatic Approval Mode (`--auto`)

Both the standard TUI and non-interactive `run` command expose the public `--auto` flag:

```bash
# Temporarily enable automatic approval in the standard TUI (does not modify cli.json)
opencode --auto

# Enable automatic approval in a non-interactive script or CI task
opencode run --auto "Run unit tests and fix failing test cases"
```

Two additional details to keep in mind:
- **Hidden compatibility aliases**: The CLI also accepts `--yolo` and `--dangerously-skip-permissions` with identical behavior to `--auto`; standardize on `--auto` in new scripts. `opencode mini` does not expose `--auto`.
- **Persistent TUI setting**: Setting `"session": { "permissions": "autoaccept" }` in `~/.config/opencode/cli.json` enables automatic approval by default in the TUI (passing `--auto` on the CLI overrides this setting; see [5.1b Advanced Configuration](/en/5-advanced/01b-config-advanced)).

### Permission Handling Across Modes

| Request Type | `opencode run` (no `--auto`) | `opencode run --auto` | TUI `opencode --auto` / `autoaccept` |
| --- | --- | --- | --- |
| Matches `allow` in `permissions` | Runs immediately | Runs immediately | Runs immediately |
| Matches `deny` in `permissions` or `tool.use: deny` in `policies` | **Denied on the server** | **Denied on the server** | **Denied on the server** |
| Regular `ask` request (e.g., default `.env` prompt or commands configured as `ask`) | **Auto-`reject`** (with feedback telling the model to skip) | **Auto-approved with `once`** (not saved to DB) | **Auto-approved with `once`** (not saved to DB) |
| Mandatory confirmation request (`metadata.required = true`, from `policies` `experimental.tool.auto: deny`) | **Auto-`reject`** | **Still auto-`reject`** | **Still prompts for manual confirmation** |

::: warning Key Takeaway: Don't Treat Regular `ask` as a Hard Guardrail Under `--auto`
Understanding the table above prevents a major surprise: when a client receives a `permission.asked` event under `--auto`, the condition is **`input.auto && request.metadata?.required !== true`**.

That means:
- **Regular `ask` rules** in `permissions` (including the default `*.env` prompt) are automatically approved via `once` under `--auto`.
- Only **`deny` rules** (`permissions` or `policies` `tool.use`) block execution outright.
- If you want an operation to allow interactive confirmation day to day while **never auto-approving** under `--auto` or `autoaccept`, you must configure **`experimental.tool.auto: deny`** in `policies`!
:::

---

## Managed Policies (`policies`): Top-Priority Security Guardrails

When a personal project or enterprise team needs hard rules that cannot be bypassed by a local `opencode.json`, Agent settings, `always` approvals, or `--auto`, use top-level **`policies`**.

### Why `policies` Is Stronger Than `permissions`

1. **Reverse layer precedence**: While `permissions` gives higher priority to later-loaded layers (project overrides global), `policies` works in the opposite direction—**more authoritative layers always win**:
   **System managed directory / macOS MDM preferences > Organization integration policies (e.g., OpenCode Console) > Remote `.well-known/opencode` > Global config > Project config**.
   Within a single config file, last-match-wins still applies (put broad `deny` rules first and specific `allow` rules after).
2. **Cannot be disabled from a repo**: The policy enforcement plugin `opencode.config.policy` is in core's `guarded` set, so writing `"-opencode.config.policy"` in project config has no effect.
3. **Blocks tools and ecosystem resources at the source**: Beyond intercepting `tool.use` at runtime, `policies` strips disallowed Providers, MCP servers, Skills, and external plugins during load time.

### Supported `policies` Actions

Every policy statement uses `{ "action": "...", "resource": "...", "effect": "allow" | "deny" }` (only `allow` and `deny` are supported):

| `action` | `resource` Format | Description |
| --- | --- | --- |
| `provider.use` | Provider ID (e.g., `openai`, `anthropic`) | Allows or blocks model Providers (v1 `enabled_providers` / `disabled_providers` map here automatically) |
| `tool.use` | `<tool>:<resource>` (e.g., `shell:rm -rf *`, `edit:.github/*`) | Organization-level mandatory tool access control; overrides all `permissions` and saved approvals |
| `experimental.tool.auto` | `<tool>:<resource>` | `deny` enforces manual confirmation (`required: true`), blocking `--auto`, `autoaccept`, and "Always allow" |
| `experimental.permission.save` | `<tool>:<resource>` | `deny` disables "Always allow" and ignores previously saved approvals (does not alter calls that are already `allow`) |
| `mcp.use` | MCP server name | Allows or blocks connecting to a given MCP server |
| `skill.use` | Skill ID | Allows or blocks loading a given Skill |
| `plugin.use` | Plugin package name, Git/URL, or absolute path | Allows or blocks external plugins (`v2.5.0+` enforces strict origin checks; see [5.1b Advanced Configuration](/en/5-advanced/01b-config-advanced)) |
| `websearch.use` | Search provider ID (e.g., `exa`, `tavily`) | Controls which web search backends may be used |
| `integration.connect` / `integration.use` | Integration ID or `<integration>#<account>` | Controls which integration accounts may connect and deliver resources |
| `experimental.server.pair` | `"*"` | `deny` disables device pairing, cross-machine connections, and remote access tunnels |

### Enterprise / Team `policies` Example

```jsonc
// Recommended location: system managed config directory
// (Linux: /etc/opencode/opencode.jsonc,
//  macOS: /Library/Application Support/opencode/opencode.jsonc,
//  Windows: <SystemDrive>\ProgramData\opencode\opencode.jsonc) or global config
{
  "$schema": "https://opencode.ai/config.json",
  "policies": [
    // 1. Allow only company-approved Providers
    { "action": "provider.use", "resource": "*", "effect": "deny" },
    { "action": "provider.use", "resource": "anthropic", "effect": "allow" },
    { "action": "provider.use", "resource": "amazon-bedrock", "effect": "allow" },

    // 2. Hard-block dangerous Shell commands
    { "action": "tool.use", "resource": "shell:rm -rf /*", "effect": "deny" },
    { "action": "tool.use", "resource": "shell:curl * | sh*", "effect": "deny" },

    // 3. Block auto-approval for git push and npm publish (rejected under --auto, manual click required in TUI)
    { "action": "experimental.tool.auto", "resource": "shell:git push *", "effect": "deny" },
    { "action": "experimental.tool.auto", "resource": "shell:npm publish *", "effect": "deny" },

    // 4. Prevent saving .env reads as "Always allow"
    { "action": "experimental.permission.save", "resource": "read:*.env*", "effect": "deny" },

    // 5. External plugin allowlist (strict origin enforcement in v2.5.0+)
    { "action": "plugin.use", "resource": "*", "effect": "deny" },
    { "action": "plugin.use", "resource": "@acme/*", "effect": "allow" },

    // 6. Disable remote pairing tunnels
    { "action": "experimental.server.pair", "resource": "*", "effect": "deny" }
  ]
}
```

> 📝 Whenever `policies` defines any `deny` rule for `shell:*` under `tool.use` or `experimental.tool.auto`, any command the scanner cannot analyze statically (such as `eval`) is also forced to `required: true` so dynamic scripts cannot slip past managed policies.

---

## Common Scenario Templates

### 1. Strict Protection for Sensitive Files and External Directories

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    // Deny reading common secret and credential files
    { "action": "read", "resource": "*.env", "effect": "deny" },
    { "action": "read", "resource": "*.env.*", "effect": "deny" },
    { "action": "read", "resource": "*.env.example", "effect": "allow" },
    { "action": "read", "resource": "*.key", "effect": "deny" },
    { "action": "read", "resource": "*.pem", "effect": "deny" },
    { "action": "read", "resource": "credentials/*", "effect": "deny" },

    // Block leaving the project directory, allowing only /tmp
    { "action": "external_directory", "resource": "*", "effect": "deny" },
    { "action": "external_directory", "resource": "/tmp/*", "effect": "allow" }
  ]
}
```

### 2. Semi-Automated Everyday Development

Allow normal code reads/edits and safe test commands, while confirming higher-risk operations each time:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git status *", "effect": "allow" },
    { "action": "shell", "resource": "git diff *", "effect": "allow" },
    { "action": "shell", "resource": "git log *", "effect": "allow" },
    { "action": "shell", "resource": "pnpm test *", "effect": "allow" },
    { "action": "shell", "resource": "pnpm run lint *", "effect": "allow" },
    { "action": "shell", "resource": "git push *", "effect": "ask" },
    { "action": "shell", "resource": "rm -rf *", "effect": "deny" },
    { "action": "external_directory", "resource": "*", "effect": "ask" }
  ]
}
```

### 3. CI / `opencode run --auto` Security Baseline

When running `opencode run --auto` in CI, put every write or publish command that must never execute automatically into `tool.use: deny` or `experimental.tool.auto: deny`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "allow" },
    { "action": "edit", "resource": ".github/workflows/*", "effect": "deny" },
    { "action": "shell", "resource": "*", "effect": "allow" },
    { "action": "shell", "resource": "git push *", "effect": "deny" },
    { "action": "shell", "resource": "npm publish *", "effect": "deny" }
  ],
  "policies": [
    { "action": "experimental.tool.auto", "resource": "artifact_publish:*", "effect": "deny" }
  ]
}
```

---

## Troubleshooting and Common Pitfalls

Whenever runtime behavior doesn't match what you expect, inspect the actual resolved state with these two commands:

```bash
# 1. List all loaded config documents (lowest to highest priority) to inspect permissions and policies
opencode debug config

# 2. Inspect the final merged permissions rule array for every Agent
opencode debug agents
```

If legacy fields were skipped during loading, locate the log directory with `opencode debug paths log` and search `opencode.log` for `configuration normalization diagnostic`. See [5.22 Debugging and Diagnostic Tools](/en/5-advanced/22-debugging) for details.

### Common Pitfalls Reference

| Symptom | Cause | Solution |
| --- | --- | --- |
| `bash` / `task` rules inside `permissions` have no effect | Automatic tool-name remapping only runs when migrating legacy `permission` / `tools` keys | Use `shell`, `subagent`, and `edit` in native `permissions` arrays |
| A specific rule is shadowed by a broad rule | Last-match-wins—the rules are in reverse order | Put `"resource": "*"` first and specific rules after it |
| Accessing files outside the project no longer prompts | `v2.5.1` defaults start from `*: allow` and no longer default `external_directory` to `ask` | Explicitly add `{ "action": "external_directory", "resource": "*", "effect": "ask" }` |
| `git push *` is set to `ask` in `permissions`, yet `opencode run --auto` still runs it | `--auto` auto-approves regular `ask` requests and only stops on `deny` or `required: true` | Add `{ "action": "experimental.tool.auto", "resource": "shell:git push *", "effect": "deny" }` under `policies`, or use `deny` directly |
| Publishing an artifact still prompts even with `*: allow` | `artifact_publish` is in `explicitActions` and ignores wildcard allows | Add an explicit `"action": "artifact_publish"` allow rule |
| Commands containing `eval` fail immediately | Whenever any `shell` `deny` rule exists, the scanner blocks unverifiable commands | Rewrite as static commands without `eval` or dynamic shell construction |
| Clicked "Always allow" once; new sessions stopped asking even though `opencode.json` says `ask` | `always` persists per project in SQLite and settles (overrides) your explicit `ask` rules as a `fallback` layer; neither the config file nor `opencode debug config` shows it | Audit with `opencode api permission.saved.list`, revoke with `opencode api delete /api/permission/saved/<psv_id>`; to block persistence for a resource, add `experimental.permission.save: deny` under `policies` |
| A slip of the mouse in Desktop permanently approved a dangerous command | Since `v2.6.0` the Desktop / Web primary button is Always allow and Allow once sits in the ▾ menu (upstream #72109) | Revoke immediately with the commands above; open the ▾ menu and pick Allow once before approving anything risky |
| Setting `OPENCODE_PERMISSION` has no effect | That environment variable was removed in v2 | Use `OPENCODE_CONFIG_CONTENT='{"permissions":[...]}'` or a config file instead |
| Edits to `opencode.json` don't seem to apply | Hot reload is enabled, but invalid JSON causes the entire file to be skipped | Run `opencode debug config` to verify the file loaded, and run `/reload` if needed |

---

## Lesson Summary

You learned:

1. **Native v2 permission model**: The plural `permissions` ordered rule array `{ action, resource, effect }`, evaluated with **last-match-wins** and `deny > ask > allow` multi-resource aggregation
2. **Real action names and wildcards**: `shell`, `edit`, `read`, `subagent`, `external_directory`, `artifact_publish` (explicit authorization), `execute`, `browser`, and `<server>_<tool>` MCP tools, plus trailing ` *` and platform path case rules
3. **Built-in defaults and external directories**: Out-of-the-box protection for `*.env` / `*.env.*` (default `ask`, `*.env.example` allowed) and explicit tightening of `external_directory` when needed
4. **Portable Shell scanner**: Splits compound commands, extracts directory arguments, generates safe `always` prefixes via `TWO_WORD`/`THREE_PAIR`/`THREE_WORD`, and blocks unverifiable `eval` bypasses
5. **Approvals and `--auto` boundaries**: `once` for single calls, `always` persisted per project in SQLite (`fallback` never overrides `deny`), `reject` with or without feedback; `--auto` never bypasses `deny` or `policies` `experimental.tool.auto: deny`
6. **Managed `policies`**: Top-priority reverse-layer guardrails locking down Providers, tools, MCP servers, Skills, plugins, auto-approval, and remote pairing

---

## Related Resources

- [5.2c Agent Permissions & Security](/en/5-advanced/02c-agent-permissions) — Agent-level `agents.<name>.permissions`, Markdown frontmatter, and `plan` / `subagent` isolation
- [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) — 9-layer main config loading order and `opencode debug config`
- [5.1b Advanced Configuration](/en/5-advanced/01b-config-advanced) — Multi-layer merge rules and strict `plugin.use` enforcement
- [5.17 Built-in Tools](/en/5-advanced/17-tools) — Complete built-in tool parameters and Code Mode routing
- [Configuration Reference](/en/appendix/config-ref) — Complete reference for top-level settings and `policies`

---

## Next Lesson Preview

> In the next lesson, we'll explore the [5.6a Theme System](/en/5-advanced/06a-themes) to switch among 34 built-in TUI themes, configure adaptive `system` mode, and build custom palettes in `~/.config/opencode/cli.json`.

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Feature | File Path | Lines |
| --- | --- | --- |
| `Permission.Effect`, `Rule`, `Ruleset`, and `Reply` Schema | [`packages/schema/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/permission.ts#L42-L67) | 42-67 |
| Default Agent rules (`*: allow` and `.env` prompt protection) | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L61) | 48-61 |
| Rule matching order (`matchLast`), `fallback`, `evaluateAll`, and `explicitActions` | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission/policy.ts#L58-L148) | 58-148 |
| Path-based actions (`pathActions`) and cross-platform case sensitivity | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission/policy.ts#L10-L43) | 10-43 |
| Wildcard matching (`*`, `?`, and trailing ` *`) | [`packages/core/src/util/wildcard.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/util/wildcard.ts#L4-L15) | 4-15 |
| Runtime permission evaluation, `policies` precedence, and `once`/`always`/`reject` handling | [`packages/core/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission.ts#L217-L294) | 217-294, 392-454 |
| `webfetch` origin-scoped save pattern (`Permission.site`) | [`packages/core/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission.ts#L145-L149) | 145-149 |
| Project-scoped persistent approvals (`PermissionSaved` and SQLite table) | [`packages/core/src/permission/saved.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission/saved.ts#L58-L83) / [`sql.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission/sql.ts#L7-L20) | 58-83 / 7-20 |
| Saved approvals settle `ask` as a `fallback` (override explicit `ask`, never `deny` / `allow`) | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/permission/policy.ts#L122-L157) / [`permission.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/permission.ts#L345-L356) | `v2.7.0` 122-126, 153-157 / 345-356 |
| `PermissionSaved.list` / `add` / `update` / `remove` | [`packages/core/src/permission/saved.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/permission/saved.ts#L58-L112) | `v2.7.0` 58-112 |
| Audit / revoke / narrow routes `GET`·`PATCH`·`DELETE /api/permission/saved` | [`packages/protocol/src/groups/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/protocol/src/groups/permission.ts#L43-L90) | `v2.7.0` 43-90 |
| `opencode api` subcommand (operation ID or `method path`, `--param`, `--data`) | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/cli/src/commands/commands.ts#L133-L147) / [`handlers/api.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/cli/src/commands/handlers/api.ts#L18-L49) | `v2.7.0` 133-147 / 18-49 |
| One saved prefix per compound-command segment (`prefix()` keeps only the first word by default) | [`packages/core/src/shell/parse.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/shell/parse.ts#L219-L236) / [`permissions.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/shell/permissions.ts#L52-L62) | `v2.7.0` 219-236, 639-644 / 52-62 |
| `experimental.permission.save` → `saveDenied()` hides the button and ignores past records | [`packages/core/src/managed-policy.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/managed-policy.ts#L103-L116) | `v2.7.0` 103-116 |
| Desktop / Web primary button is Always allow; Allow once lives in the ▾ menu | [`packages/desktop/crates/session-view/src/dock/permission.rs`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/desktop/crates/session-view/src/dock/permission.rs#L700-L711) / [`apps/desktop/src/session/timeline/permission/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/desktop/apps/desktop/src/session/timeline/permission/mod.rs#L146-L152) | `v2.7.0` 700-711 / 146-152 |
| TUI approval option order `once` → `always` → `reject` | [`packages/tui/src/routes/session/permission.tsx`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/tui/src/routes/session/permission.tsx#L251-L258) | `v2.7.0` 251-258 |
| Direct rejection ending the turn vs. rejection with feedback continuing | [`packages/core/src/session/runner/step.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/step.ts#L352-L361) | 352-361, 412-417 |
| External directory resolution and `external_directory` authorization boundary | [`packages/core/src/file-access.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-access.ts#L248-L336) | 248-336 |
| `~` / `$HOME` expansion restricted to path-based actions | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L111-L132) | 111-132 |
| Portable Shell scanner and safe prefixes (`TWO_WORD`/`THREE_PAIR`/`THREE_WORD`) | [`packages/core/src/shell/parse.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/shell/parse.ts#L33-L145) | 33-145, 212-239, 638-643 |
| Unverifiable command protection (`UnverifiableError`) | [`packages/core/src/shell/permissions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/shell/permissions.ts#L9-L63) | 9-63 |
| `artifact_publish` explicit-authorization check | [`packages/core/src/tool/plugin/artifact.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/artifact.ts#L188-L198) | 188-198 |
| MCP tool naming (`<server>_<tool>`) and permission checks | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L28-L30) / [`runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/runtime.ts#L377-L382) | 28-30, 105-111 / 377-382 |
| Hiding fully denied tools from snapshots and `execute` fallback | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L621-L642) | 621-642, 912-913 |
| CLI `--auto` / `--yolo` / `--dangerously-skip-permissions` flag definitions | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L49-L59) | 49-59, 77, 469 |
| `opencode run --auto` permission handling and `required` boundary | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L97-L113) | 97-113 |
| TUI `--auto` / `autoaccept` auto-approval and `required` confirmation prompt | [`packages/tui/src/context/permission.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/context/permission.tsx#L13-L15) / [`session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L229-L231) | 13-15 / 229-231, 309-325 |
| `policies` Schema definition | [`packages/schema/src/config/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/policy.ts#L24-L66) | 24-66 |
| `policies` reverse layer precedence and `tool.use` / `experimental.tool.auto` / `saveDenied` | [`packages/core/src/managed-policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/managed-policy.ts#L10-L100) | 10-100 |
| Priority loading of managed policies and `ConfigPolicyPlugin` protection | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L340-L367) / [`internal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/internal.ts#L291-L293) | 340-367 / 291-293 |
| Policy enforcement for `provider.use` / `websearch.use` / `mcp.use` / `skill.use` | [`packages/core/src/config/plugin/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/policy.ts#L55-L96) | 55-96 |
| Strict origin verification for `plugin.use` | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/module.ts#L47-L75) | 47-75 |
| Legacy v1 `permission` / `tools` normalization and tool-name remapping | [`packages/core/src/v1/config/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/permission.ts#L5-L42) / [`normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L195-L205) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L29-L41) | 5-42 / 195-205, 562-611 / 29-41 |

**Key Constants**:
- `pathActions = ["external_directory", "read", "edit"]` (`core/src/permission/policy.ts`): Actions that support `~`/`$HOME` expansion and platform path case-sensitivity rules
- `explicitActions = ["artifact_publish"]` (`core/src/permission/policy.ts`): Actions that do not accept wildcard `allow` rules and require explicit action-level authorization
- `guarded = new Set([OpencodePlugin.id, ConfigPolicyPlugin.Plugin.id])` (`core/src/plugin/internal.ts`): Core policy plugins that repository configuration cannot disable

**Key Functions**:
- `PermissionPolicy.evaluate()` / `evaluateAll()`: Executes last-match-wins evaluation and `deny > ask > allow` multi-resource aggregation
- `ManagedPolicy.statements()` / `toolPolicy()`: Collects managed policies in reverse layer order and enforces top-priority `tool.use` and `experimental.tool.auto` verdicts
- `ShellPermissions.requests()` / `ShellParse.scan()`: Statically parses Shell subcommands, extracts external directory arguments, and blocks unverifiable commands

</details>
