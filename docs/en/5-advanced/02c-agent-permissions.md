---
title: "5.2c Agent Permissions & Security"
subtitle: "Precisely Control What Each Agent Can Do"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.2c"
duration: "25 minutes"
practice: "20 minutes"
level: "Advanced"
description: "Master OpenCode v2 Agent permissions: agents.<name>.permissions rules, Plan/General/Explore boundaries, subagent_depth, and cross-session tool gating."
tags:
  - "Agent"
  - "Permissions"
  - "Security"
  - "subagent"
prerequisite:
  - "5.2a Agent Quick Start"
  - "5.5 Permission Control"
---

# 5.2c Agent Permissions & Security

> Precisely control which tools each Agent can call, which files it can modify, and which subagents it can spawn. This lesson is aligned with the OpenCode `v2.6.3` source code; the built-in Agent matrix, the `plan` rules, and the permission assertions for session and cross-session tools have been updated to `v2.7.0`.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/02c-agent-permissions-notes.mini.webp" alt="Agent Permissions and Security Study Notes" data-zoom-src="/images/5-advanced/02c-agent-permissions-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Explain the assembly order of Agent permission rules and avoid accidentally overriding built-in Agents with global rules
- Configure Agent permissions with the `agents.<name>.permissions` rule array in `opencode.json` and native YAML frontmatter in `.md` files
- Understand the true permission boundaries of the built-in `build`, `plan`, `general`, and `explore` Agents (including the mechanism by which `plan` is allowed to write only under `~/.opencode/plan/*`)
- Write fine-grained Agent-level rules for `edit`, `shell`, `skill`, `subagent`, `question`, `execute`, and more
- Master `subagent` permission inheritance and the nesting depth limit set by `experimental.subagent_depth`
- Directly reuse `v2.6.3`-standard templates for a read-only review Agent, a restricted deployment Agent, and team security orchestration
- Tell which session tools go through permission assertions since `v2.7.0` (`opencode_session_*`), which are registered purely by runtime environment, and why rules must use the underscore action name

---

## Agent Permission Assembly Order and Hierarchy

In OpenCode `v2.6.3`, every Agent's effective permissions form an ordered rule array (`Permission.Ruleset`) assembled by **appending** multiple layers in sequence. Evaluation follows **last-match-wins** (`PermissionPolicy.matchLast`), and when a single call touches multiple resources, results aggregate by `deny > ask > allow`:

```text
1. Default baseline: Agent.Info.default
   (*: allow; read *.env / *.env.*: ask; read *.env.example: allow)
       ↓ appended
2. Built-in Agent rules (AgentPlugin / PlanPlugin)
       ↓ appended
3. All global and project-level top-level permissions (concatenated in 9-layer config order)
       ↓ appended
4. Agent-specific agents.<name>.permissions (JSON and Markdown files appended in discovery order)
       ↓ appended
5. Session-level session.permissions (rules attached at runtime; child sessions inherit the parent's layer by default)
       ↓ settles ask only (fallback)
6. Project-level saved approvals (PermissionSaved; never overrides deny)
       ↓ highest-priority hard constraint
7. Managed policies (tool.use / experimental.tool.auto / experimental.permission.save)
```

::: info How `ask` Is Settled in Unattended Runs
`v2.6.3` adds a layer of unattended rules (`Permission.Unattended`). Scheduled-task checks and automation runs that nobody answers inject a dedicated set of rules for settling `ask`: any request they do not allow is denied outright, while the `deny` rules in your config still take effect first. For example, when an automation check starts a subagent and the decision lands on `ask`, it is handled as a denial.
:::

::: warning Watch Out for How Top-Level `permissions` Overrides Built-in Agents
When loading configuration, `ConfigAgentPlugin` first appends every document's **top-level `permissions`** to the end of the rule list of every existing Agent (including `build`, `plan`, `explore`, and `general`), and only then applies each Agent's own `agents.<name>.permissions`.

That means: **do not casually add a broad `{ "action": "edit", "resource": "*", "effect": "allow" }` to top-level `permissions`**, or you will override the built-in `edit: deny` on `plan` and `explore` as well! Top-level `permissions` is the place for tightening shared guardrails; write loosening rules for the specific Agent only (for example `agents.build.permissions`).
:::

---

## Configuring Agent Permissions in `opencode.json`

Native v2 uses the plural key **`agents.<name>.permissions`**, whose value is an ordered array of `{ action, resource, effect }` rules:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "code-reviewer": {
      "description": "Read-only code review subagent; must not modify files",
      "mode": "subagent",
      "model": "anthropic/claude-sonnet-4-6",
      "system": "You are a strict code reviewer. Analyze issues only and never modify any files.",
      "steps": 15,
      "color": "#3B82F6",
      "request": {
        "body": {
          "temperature": 0.2
        }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "git diff *", "effect": "allow" },
        { "action": "shell", "resource": "git log *", "effect": "allow" },
        { "action": "webfetch", "resource": "*", "effect": "deny" }
      ]
    }
  }
}
```

### Agent Configuration Fields Quick Reference (`packages/schema/src/config/agent.ts`)

| Field | Type | Description |
| --- | --- | --- |
| `description` | string | Short summary shown in the Agent switcher and the `subagent` available list |
| `mode` | `"primary"` \| `"subagent"` \| `"all"` | Primary Agent, subagent, or usable in both roles |
| `model` | string \| object | Dedicated model, accepting `"provider/model#variant"` or `{ providerID, model, variant }` |
| `system` | string | System prompt instructions (replaces v1 `prompt`) |
| `request` | `{ headers?, body? }` | Extra request headers and body parameters (replaces v1 `temperature` / `top_p` / `options`; in `v2.6.3` it is kept in the schema only and not sent with the request yet—to pass parameters through, configure the model/variant `body`, see [5.2d Agent Advanced](/en/5-advanced/02d-agent-advanced)) |
| `steps` | positive integer | Maximum autonomous iteration steps (replaces v1 `maxSteps`) |
| `color` | `#RRGGBB` | 6-digit hexadecimal color; invalid legacy theme color names are ignored and do not break the whole Agent |
| `hidden` | boolean | Whether to hide the Agent from `@` autocomplete and the `subagent` tool list |
| `disabled` | boolean | Set to `true` to disable and remove the Agent, including built-in Agents (replaces v1 `disable`) |
| `permissions` | `Permission.Rule[]` | Agent-specific permission rule array appended after global `permissions` |

> 💡 **v1 Compatibility Note**: The legacy singular keys `agent` / `mode`, along with the nested `permission` objects and `tools` boolean maps, are still auto-converted by `ConfigNormalize` (`bash` → `shell`, `task` → `subagent`, `write`/`patch`/`apply_patch` → `edit`). But when you write native `agents.<name>.permissions` arrays directly, you **must use the v2 action names such as `shell`, `subagent`, and `edit`**; `bash` or `task` will not match any tool.

---

## Markdown Agent Frontmatter Permission Syntax

Place `.md` files in the global `~/.config/opencode/agents/` (or `agent/`) or the project `.opencode/agents/` (or `agent/`) to define custom Agents (nested subdirectories are supported, so `agents/team/helper.md` gets the ID `team/helper`; files placed under `mode/` or `modes/` are forced to `mode: "primary"`).

### 1. Native v2 Frontmatter (Recommended)

The Markdown body automatically becomes the `system` instructions, and the YAML frontmatter takes the plural **`permissions`** array directly (block-style list or inline array syntax):

```markdown
<!-- .opencode/agents/code-reviewer.md -->
---
description: Read-only code review subagent
mode: subagent
model: anthropic/claude-sonnet-4-6
steps: 15
request:
  body:
    temperature: 0.2
permissions:
  - action: edit
    resource: "*"
    effect: deny
  - action: shell
    resource: "*"
    effect: deny
  - action: shell
    resource: "git status *"
    effect: allow
  - action: shell
    resource: "git diff *"
    effect: allow
  - action: shell
    resource: "git log *"
    effect: allow
  - action: webfetch
    resource: "*"
    effect: deny
---

You are a senior code reviewer. Check for logic bugs, edge cases, and security vulnerabilities, report findings with file paths and line numbers, and never modify any files.
```

All supported keys in native frontmatter: `name` (explicit Agent ID), `variant` (automatically joined onto a string `model` as `model#variant`), plus every `ConfigAgent.Info` field (`model`, `request`, `system`, `description`, `mode`, `hidden`, `color`, `steps`, `disabled`, `permissions`).

### 2. Auto-Detection Boundary Between v2 and v1 Frontmatter (Easy to Trip Over)

When `ConfigAgentPlugin` parses Markdown frontmatter, it checks whether the file contains any of these **4 v2-native keys** (`nativeKeys`):

- `permissions`
- `request`
- `system`
- `disabled`

The routing logic works as follows:

| Frontmatter Contents | Parsing Pipeline | Actual Behavior |
| --- | --- | --- |
| Contains **none** of the 4 keys above, and uses v1 keys like `permission`, `tools`, `temperature`, `disable` | **v1 compatibility pipeline** (`ConfigAgentV1` → `migrateAgent`) | All legacy keys migrate cleanly (preserving `permission` key order, mapping `bash`→`shell` and `tools`, and moving `temperature` into `request.body`) |
| Contains **any 1 or more** of the 4 keys above (for example, `permissions`) | **v2 native pipeline** (`ConfigAgent.Info`) | Parsed strictly against the v2 Schema; **any v1 keys mixed into the same file (`permission`, `tools`, `temperature`, `top_p`, `maxSteps`) are dropped with a warning log** |

::: danger Never Mix `permissions` with `tools` or `temperature` in the Same `.md` File
As soon as frontmatter includes `permissions` (or `request` / `system` / `disabled`), OpenCode treats the entire file as pure v2 and silently drops any legacy `tools: { shell: false }` or `temperature: 0.2` alongside it.

When migrating an older Markdown Agent, convert everything in one pass: move `permission` / `tools` to `permissions`, move `temperature` / `top_p` under `request.body`, and rename `disable` to `disabled`.
:::

---

## Built-in Agent Permission Matrix

OpenCode `v2.7.0` ships with 4 visible built-in Agents (plus 3 hidden internal Agents), each configured by core plugins (the table below was verified against the `v2.7.0` source):

| Capability / Action | `build` (primary) | `plan` (primary) | `general` (subagent) | `explore` (subagent) |
| --- | --- | --- | --- | --- |
| `read` (reading code) | ✅ `allow` (`.env` `ask`) | ✅ `allow` (`.env` `ask`) | ✅ `allow` (`.env` `ask`) | ✅ `allow` (`.env` `ask`) |
| `edit` (`edit`/`write`/`patch`) | ✅ `allow` | ⚠️ **Allowed only under `~/.opencode/plan/*`; `deny` everywhere else** | ✅ `allow` | ❌ `deny` |
| `shell` (terminal commands) | ✅ `allow` | ✅ `allow` (read-only by prompt constraint) | ✅ `allow` | ✅ `allow` (read-only by prompt constraint) |
| `glob` / `grep` | ✅ `allow` | ✅ `allow` | ✅ `allow` | ✅ `allow` |
| `webfetch` (Code Mode `fetch()`) / `websearch` | ✅ `allow` | ✅ `allow` | ✅ `allow` | ✅ `allow` |
| `subagent` (spawning subagents) | ✅ `allow` | ✅ `allow` | ✅ `allow` (no longer denied by default since `v2.6.0`; still subject to the depth limit) | ❌ `deny` |
| `question` (asking the user) | ✅ `allow` | ✅ `allow` | ❌ `deny` | ❌ `deny` |
| `execute` (Code Mode sandbox) | ✅ `allow` | ✅ `allow` | ✅ `allow` | ✅ `allow` (allowed by default since `v2.7.0` for `fetch()`; no longer requires `full_codemode`) |
| `opencode_api` (Code Mode calls to `opencode:///api/...`) | ✅ `allow` | ❌ **`deny`** (since `v2.7.0`) | ✅ `allow` | ❌ `deny` (starts from `*: deny`) |
| `skill` / MCP tools | ✅ `allow` | ✅ `allow` | ✅ `allow` | ❌ `deny` (starts from `*: deny`; nested tools each check their own permission) |
| `external_directory` | ✅ `allow` | ✅ `allow` | ✅ `allow` | ✅ `allow` |

> 📝 **Three hidden built-in Agents**: `title` and `summary` both configure `{ action: "*", resource: "*", effect: "deny" }` (plain text generation with no tool access); `compaction` inherits the default rules (without an extra `question` rule).

::: warning `general` Can Now Spawn Subagents; the Official Docs Have Not Caught Up
In `v2.5.1`, `general` denied both `question` and `subagent`. Since `v2.6.0`, the only extra rule left on `general` in the source is `question: deny`, and `subagent` is back to the default allow. The official docs shipped with the `v2.6.3` tag, `permissions.mdx` and `agents.mdx`, still say that "General can no longer start subagents". That description lags behind the source code—trust the source.

To keep the old restriction, add the rule yourself:

```jsonc
{
  "agents": {
    "general": {
      "permissions": [{ "action": "subagent", "resource": "*", "effect": "deny" }]
    }
  }
}
```
:::

### Deep Dive: How the `plan` Agent Protects Your Code

`PlanPlugin` (`packages/core/src/plugin/plan.ts`) injects four targeted rules for `plan`:

```jsonc
// Rules appended by PlanPlugin (illustrative, v2.7.0)
[
  { "action": "question", "resource": "*", "effect": "allow" },
  { "action": "edit", "resource": "*", "effect": "deny" },
  { "action": "edit", "resource": "~/.opencode/plan/*", "effect": "allow" },
  { "action": "opencode_api", "resource": "*", "effect": "deny" }
]
```

There are also four changes here that are easy to confuse with v1:

1. **Allows writes only inside `~/.opencode/plan/`**: Plan files can only be written under `~/.opencode/plan/*` in your home directory. Any `edit`, `write`, or `patch` against source files in the project is rejected, and the `execute.after` hook returns a clear error: `Cannot use <tool> to modify files outside the Plan directory`.
2. **`plan_enter` and `plan_exit` have been removed**: `v2.6.3` no longer provides either tool. To enter `Plan` mode or switch back to `Build`, switch manually with `Shift+Tab` (`agent.cycle`) or `<leader>a` (`agent.list`).
3. **`plan` does not deny `shell` at the permission layer by default**: Although `plan`'s prompt tells it not to modify code, it still inherits `shell: allow` at the permission layer. If you need to **hard-block `plan` from modifying files through the shell**, add a read-only shell allowlist to `agents.plan.permissions` in `opencode.json`:

```jsonc
{
  "agents": {
    "plan": {
      "permissions": [
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "git status *", "effect": "allow" },
        { "action": "shell", "resource": "git diff *", "effect": "allow" },
        { "action": "shell", "resource": "git log *", "effect": "allow" }
      ]
    }
  }
}
```

4. **`plan` denies `opencode_api` by default since `v2.7.0`**: Code Mode requests to `fetch("opencode:///api/...")` go through the new `opencode_api` permission (the resource looks like `POST /api/session`), and `plan` denies it outright, so the planning phase cannot create sessions, change config, or trigger commands through the API. Other Agents (including `build`) inherit `*: allow`; if you write `*: deny` for a custom Agent, remember to allow `opencode_api` separately if it needs to call the API from Code Mode.

---

<AdInArticle />

## Fine-Grained Agent-Level Control for Core Tools

### 1. `edit` Permission: Covers All File Modifications and Worktree Removal

`action: "edit"` governs `edit`, `write`, `patch`, and `opencode_worktree_remove` together. Setting `edit` to global `deny` hides all four tools from that Agent's tool list.

Restrict a documentation-only Agent to modifying only the documentation directory:

```jsonc
{
  "agents": {
    "docs-writer": {
      "description": "Subagent allowed only to write and edit documentation",
      "mode": "subagent",
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "edit", "resource": "docs/*", "effect": "allow" },
        { "action": "edit", "resource": "*.md", "effect": "allow" },
        { "action": "shell", "resource": "*", "effect": "deny" }
      ]
    }
  }
}
```

### 2. `shell` Permission: Subcommand Matching via the Portable Scanner

`shell` permissions match each individual subcommand extracted by the scanner (for example, `git status --short && rm -rf tmp` is checked as `git status --short` and `rm -rf tmp` separately).

Two ironclad security rules:
- **Prefer default-deny + explicit allow**: For restricted Agents, start with `{ "action": "shell", "resource": "*", "effect": "deny" }`, then allowlist only the read-only or test commands they need.
- **Automatic `eval` bypass protection**: As soon as an Agent's ruleset contains any `shell` `deny` rule, any dynamic command the scanner cannot statically analyze (such as `eval`) fails immediately with `UnverifiableError`.

### 3. `skill` Permission: Hiding and Isolating Specialized Skills

Whenever a Skill ID evaluates to `deny` for the active Agent, `Skill.available` strips it from the `<available_skills>` list in the system prompt so the model never sees or loads it:

```jsonc
{
  "agents": {
    "docs-writer": {
      "mode": "subagent",
      "permissions": [
        { "action": "skill", "resource": "*", "effect": "deny" },
        { "action": "skill", "resource": "docs-*", "effect": "allow" },
        { "action": "skill", "resource": "translator", "effect": "allow" }
      ]
    }
  }
}
```

> 📝 Skills delivered from remote MCP servers are checked against both `<id>` and `<id>@<version>` before execution, preventing a remote from silently tampering with content and reusing an old approval.

### 4. `question` and `execute` (Code Mode) Permissions

- **`question`**: The built-in `general` subagent denies `question` by default so background work does not keep interrupting you with prompts. If you build a custom subagent that needs interactive confirmation from the user, explicitly add `{ "action": "question", "resource": "*", "effect": "allow" }`.
- **`execute`**: Adding `{ "action": "execute", "resource": "*", "effect": "deny" }` to a high-security Agent disables the Code Mode scripting sandbox (any helper or MCP tools still allowed for that Agent automatically fall back to direct tools).

---

## `subagent` Permissions, Inheritance, and Nesting Depth

### 1. Controlling Which Subagents an Agent Can Invoke

In v2, the subagent tool and its permission action name is **`subagent`** (formerly v1 `task`), and `resource` matches the target subagent's ID (supporting the `*` and `?` wildcards).

When a target subagent is set to `deny`:
1. It is filtered out of the `Available subagents:` list in the `subagent` tool description.
2. Even if the model forces that name through, `permission.assert` rejects it at runtime.

> Note: Invoking a subagent manually from the input box with `@agent-name` is not restricted by `subagent` tool permissions; `subagent` permissions govern only subagents that Agents spawn automatically.

```jsonc
{
  "agents": {
    "orchestrator": {
      "description": "Controlled orchestrator primary Agent allowed to delegate only to the named subagents",
      "mode": "primary",
      "permissions": [
        { "action": "subagent", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "explore", "effect": "allow" },
        { "action": "subagent", "resource": "code-reviewer", "effect": "allow" },
        { "action": "subagent", "resource": "docs-*", "effect": "allow" }
      ]
    }
  }
}
```

### 2. `subagent` Tool Parameters and Background Execution

In `v2.6.3`, subagents **always run in the background by default**; the legacy `OPENCODE_EXPERIMENTAL_BACKGROUND_SUBAGENTS` environment variable and the `background` parameter are no longer needed. The call returns a `sessionID` immediately, and whenever the subagent goes idle, its result is delivered back to the parent session via `<background-result kind="subagent">`.

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `agent` | string | Yes | Subagent ID (cannot be an Agent with `mode: "primary"`) |
| `description` | string | Yes | 3–5 word task label used as the child session title |
| `prompt` | string | Yes | Complete task instructions for the subagent (the child session has its own context and cannot see the parent session's history) |
| `model` | string | No | Optional model override in the format `"providerID/modelID"` or `"providerID/modelID#variant"` (must be a chat model) |
| `sessionID` | string | No | Sends a follow-up instruction to an existing subagent (running or finished); omit to create a new child session (replaces v1 `task_id`) |

### 3. How Subagent Permission Inheritance Actually Works

Compared to v1's dedicated filter file, the `v2.6.3` subagent permission model is very clear—just remember these three rules:

1. **Base capabilities come from the subagent itself**: When a child session invokes tools, it evaluates the **target subagent's own `agent.permissions`** (default rules + built-in rules + global `permissions` + that subagent's own `agents.<id>.permissions`); it **does not automatically copy the parent Agent's `agent.permissions`**.
2. **Session-level rules inherit down the session tree**: When `Session.create` creates a child session, it runs `permissions: input.permissions ?? parent?.permissions`, so any **session-level `session.permissions`** attached to the parent session (for example, session-level constraints added via the API/SDK or a client) are automatically inherited by all descendant sessions.
3. **Custom subagents do not get an implicit `subagent: deny`**: The built-in `explore` cannot call further subagents because `AgentPlugin` explicitly writes `{ action: "subagent", resource: "*", effect: "deny" }` in its definition. The built-in `general` has no such rule in `v2.6.3` and can spawn subagents. Custom `subagent` Agents do not get this rule by default either (though they are still governed by the nesting depth limit below).

### 4. Nesting Depth Control: `experimental.subagent_depth`

How many levels deep subagents may nest is controlled by **`experimental.subagent_depth`** (a non-negative integer). The default in `v2.6.3` is **`2`**, so two levels of nesting work out of the box:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "experimental": {
    "subagent_depth": 3
  }
}
```

| Value | Effect |
| --- | --- |
| `0` | Even the main session is forbidden from spawning any subagent |
| `1` | The main session can spawn 1 level of subagents; those subagents cannot spawn grandchild subagents (the `v2.5.1` default) |
| `2` (default) | Allows two levels of nesting: main session → subagent → grandchild subagent; the grandchildren cannot spawn any further |
| `3` | One more level, and so on |

Three pitfalls you are bound to run into:

- **Do not use top-level `subagent_depth`**: The legacy v1 top-level `subagent_depth` is skipped outright (`unsupported`) during `v2.6.3` normalization. It must live under `experimental.subagent_depth`.
- **Hitting the limit fails outright**: The `subagent` tool returns `Subagent depth limit reached (2). Increase "experimental.subagent_depth" to allow nested subagents.` rather than silently degrading.
- **Depth and permissions are two separate gates**: The built-in `general` can spawn subagents by default, but spawning down to the second level already hits the default depth; `explore` is rejected at the permission layer. To let `explore` spawn subagents as well, allow it explicitly in `agents.explore.permissions`; to tighten `general`, add a `{ "action": "subagent", "resource": "*", "effect": "deny" }` rule.

### 5. Cross-Session Tools: Local-Only Registration + Depth Limit + Permission Assertion (since `v2.7.0`)

Two tools let one session act on another independent session:

| Tool | Purpose | Permission action (`v2.7.0`) | Resource |
| --- | --- | --- | --- |
| `opencode.session.create` | Creates an independent session in an existing directory, optionally with a first prompt | `opencode_session_create` | Absolute path of the target directory |
| `opencode.session.prompt` | Sends an instruction to another independent session, either immediately or queued until its current work finishes | `opencode_session_prompt` | Target `sessionID` |

Their gating is spelled out clearly in the source:

- **Not controlled by any experimental flag**: `experimental.session_tools` is deprecated, and no code reads it.
- **Registered only in local environments**: Non-local environments (such as workspace sandboxes) never see these two tools.
- **Permission assertion since `v2.7.0`** ([#77048](https://github.com/anomalyco/opencode/pull/77048)): Both tools now call `permission.assert` before executing, and the action name is the underscore registry ID (`opencode_session_create` / `opencode_session_prompt`). `v2.6.3` and earlier had no such step, so older write-ups claiming "a `deny` rule has no effect" are out of date. The assertion carries `save: ["*"]`, so choosing "Always allow" in the prompt saves a wildcard rule.
- **`session.create` checks `external_directory` first**: When the target directory is outside the project (and not one of this project's worktrees), OpenCode prompts for `external_directory` approval before the `opencode_session_create` assertion; a missing directory fails with `Directory does not exist: <dir>`.
- **Subject to the depth limit**: Once the calling session reaches the `subagent_depth` limit, it fails with `Subagent depth limit reached (2), so this session can't reach other sessions.`—this check runs before the permission assertion.
- **Built-in safety constraints**: The specified Agent must be able to run on its own (hidden Agents and Agents in `subagent` mode do not qualify); and a session that carries restrictions creates new sessions with the same `session.permissions`.

So there are now three ways to restrict them: write permission rules (using the underscore action name), lower `experimental.subagent_depth`, or avoid running in a local environment.

```jsonc
{
  "permissions": [
    { "action": "opencode_session_create", "resource": "*", "effect": "deny" },
    { "action": "opencode_session_prompt", "resource": "*", "effect": "ask" }
  ]
}
```

::: details Why Write `opencode_session_create` Instead of `opencode.session.create` in Rules?
The tool's ID in the registry swaps the namespace dot for an underscore (`opencode_session_create`), the `permission.assert` call uses that same action name, and rule matching does not translate between dots and underscores. A rule written with the dotted name never matches any permission check; a rule written with the underscore name hits both the runtime assertion and the tool-list filter (a tool with a blanket `deny` is hidden from that Agent's tool list).
:::

The other tools in the same namespace also gained permission assertions in `v2.7.0`: `opencode.session.rename` (`opencode_session_rename`, resource is the target `sessionID`), `opencode.session.move` (`opencode_session_move`, resource is the target directory, with `external_directory` approval required first when moving outside the project), and `opencode.session.interrupt` (`opencode_session_interrupt`, resource is the target `sessionID`); `opencode.worktree_create` / `opencode.worktree_remove` reuse the `edit` permission. Only the read-only `opencode.worktree_list` and `opencode.models` make no assertion. `opencode.session.search` / `opencode.session.read` are still gated solely by the `sqlite_fts` flag.

---

## Production Templates: `v2.6.3` Least-Privilege Configurations

All three templates below use native `v2.6.3` syntax and can be copied straight into your project's `.opencode/opencode.jsonc` or `.opencode/agents/` and tweaked as needed.

### Template 1: Read-Only Code Review Agent (`code-reviewer`)

Start from `*: deny`, selectively allow read-only tools, and **re-apply `.env` protection** (remember: adding `read: * -> allow` after `*: deny` overrides the default `.env` prompt rule, so you must explicitly restore it!):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "code-reviewer": {
      "description": "Read-only code review subagent: inspects bugs and security risks and never modifies files",
      "mode": "subagent",
      "steps": 15,
      "request": {
        "body": { "temperature": 0.2 }
      },
      "system": "You are a strict code reviewer. Read source code and Git history only, report risks with file paths and line numbers, and never try to modify files.",
      "permissions": [
        { "action": "*", "resource": "*", "effect": "deny" },
        { "action": "read", "resource": "*", "effect": "allow" },
        { "action": "read", "resource": "*.env", "effect": "deny" },
        { "action": "read", "resource": "*.env.*", "effect": "deny" },
        { "action": "read", "resource": "*.env.example", "effect": "allow" },
        { "action": "glob", "resource": "*", "effect": "allow" },
        { "action": "grep", "resource": "*", "effect": "allow" },
        { "action": "shell", "resource": "git status *", "effect": "allow" },
        { "action": "shell", "resource": "git diff *", "effect": "allow" },
        { "action": "shell", "resource": "git log *", "effect": "allow" }
      ]
    }
  }
}
```

### Template 2: Restricted Deployment Agent (`safe-deployer`)

Reading, running tests, and building are allowed; push and publish commands require manual confirmation every time; destructive commands are hard-blocked. Pair it with top-level `policies` so neither `--auto` nor "Always allow" can bypass release confirmation:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "safe-deployer": {
      "description": "Restricted release assistant: runs checks and builds; push and publish require manual confirmation every time",
      "mode": "primary",
      "permissions": [
        { "action": "external_directory", "resource": "*", "effect": "deny" },
        { "action": "read", "resource": "*.env", "effect": "deny" },
        { "action": "read", "resource": "*.env.*", "effect": "deny" },
        { "action": "read", "resource": "*.env.example", "effect": "allow" },
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "edit", "resource": "CHANGELOG.md", "effect": "ask" },
        { "action": "edit", "resource": "package.json", "effect": "ask" },
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "git status *", "effect": "allow" },
        { "action": "shell", "resource": "git diff *", "effect": "allow" },
        { "action": "shell", "resource": "pnpm test *", "effect": "allow" },
        { "action": "shell", "resource": "pnpm run build *", "effect": "allow" },
        { "action": "shell", "resource": "git tag *", "effect": "ask" },
        { "action": "shell", "resource": "git push *", "effect": "ask" },
        { "action": "shell", "resource": "npm publish *", "effect": "ask" },
        { "action": "shell", "resource": "git push --force*", "effect": "deny" },
        { "action": "shell", "resource": "rm -rf *", "effect": "deny" },
        { "action": "shell", "resource": "sudo *", "effect": "deny" }
      ]
    }
  },
  "policies": [
    { "action": "experimental.tool.auto", "resource": "shell:git push *", "effect": "deny" },
    { "action": "experimental.tool.auto", "resource": "shell:npm publish *", "effect": "deny" },
    { "action": "experimental.permission.save", "resource": "shell:git push *", "effect": "deny" },
    { "action": "experimental.permission.save", "resource": "shell:npm publish *", "effect": "deny" }
  ]
}
```

### Template 3: Team Security Orchestration Template (Multi-Agent Separation of Duties + Managed Policies)

Ready to commit to the repository's `.opencode/opencode.jsonc` and share with the whole team (for the managed `policies`, having ops deploy them to the managed directory at the same time is recommended):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "experimental": {
    // Defaults to 2; this team template tightens it to 1 level
    "subagent_depth": 1
  },
  // Keep only tightening guardrails at the top level so they do not override plan/explore read-only limits
  "permissions": [
    { "action": "external_directory", "resource": "*", "effect": "ask" },
    { "action": "read", "resource": "*.env", "effect": "deny" },
    { "action": "read", "resource": "*.env.*", "effect": "deny" },
    { "action": "read", "resource": "*.env.example", "effect": "allow" },
    { "action": "read", "resource": "*.pem", "effect": "deny" },
    { "action": "read", "resource": "*.key", "effect": "deny" },
    { "action": "shell", "resource": "rm -rf /*", "effect": "deny" },
    { "action": "shell", "resource": "git push --force*", "effect": "deny" }
  ],
  "agents": {
    // Harden the built-in plan so it cannot run mutating shell commands at the permission layer either
    "plan": {
      "permissions": [
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "git status *", "effect": "allow" },
        { "action": "shell", "resource": "git diff *", "effect": "allow" },
        { "action": "shell", "resource": "git log *", "effect": "allow" }
      ]
    },
    // Primary orchestrator: breaks down tasks and delegates only to approved read-only and docs subagents
    "orchestrator": {
      "description": "Team task orchestration primary Agent",
      "mode": "primary",
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "ask" },
        { "action": "subagent", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "explore", "effect": "allow" },
        { "action": "subagent", "resource": "code-reviewer", "effect": "allow" },
        { "action": "subagent", "resource": "docs-writer", "effect": "allow" }
      ]
    },
    "code-reviewer": {
      "description": "Read-only security and code review subagent",
      "mode": "subagent",
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "git diff *", "effect": "allow" },
        { "action": "shell", "resource": "git log *", "effect": "allow" },
        { "action": "subagent", "resource": "*", "effect": "deny" }
      ]
    },
    "docs-writer": {
      "description": "Documentation subagent restricted to docs/ and Markdown files",
      "mode": "subagent",
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "edit", "resource": "docs/*", "effect": "allow" },
        { "action": "edit", "resource": "*.md", "effect": "allow" },
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "*", "effect": "deny" }
      ]
    }
  },
  "policies": [
    { "action": "tool.use", "resource": "shell:curl * | sh*", "effect": "deny" },
    { "action": "experimental.tool.auto", "resource": "shell:git push *", "effect": "deny" },
    { "action": "plugin.use", "resource": "*", "effect": "deny" },
    { "action": "plugin.use", "resource": "@acme/*", "effect": "allow" }
  ]
}
```

---

## Debugging and Common Pitfalls

After writing Agent permissions, strongly consider verifying the effective rule order directly with these two debug commands:

```bash
# Inspect the final merged object of every Agent (including the exact order of its permissions array)
opencode debug agents

# Inspect the raw config files at every layer to troubleshoot overrides and v1 conversion results
opencode debug config
```

### Common Pitfalls Reference

| Symptom | Cause | Solution |
| --- | --- | --- |
| You added `edit: * -> allow` to top-level `permissions`, and now `plan` can edit project source files too | Top-level `permissions` is appended after the built-in Agent rules | Keep top-level `permissions` to tightening rules only, and move loosening rules to `agents.build.permissions` |
| `bash` / `task` rules inside `agents.<name>.permissions` have no effect | Native `permissions` arrays do not rewrite legacy tool names | Rename them to `shell` and `subagent` |
| A Markdown Agent sets both `permissions` and `tools` / `temperature`, and the latter have no effect | As soon as any of `permissions`, `request`, `system`, or `disabled` appears, the whole file is parsed as v2 and legacy keys are ignored | Switch everything to v2 fields (`permissions`, `request.body`, `disabled`) |
| After `{ action: "*", resource: "*", effect: "deny" }` you add `read: * -> allow`, and `.env` files are now read without a prompt | The later `read: * -> allow` overrides the default `*.env: ask` rule | Re-add the `*.env` / `*.env.*` rules after `read: * -> allow` |
| You set top-level `"subagent_depth": 2` but still hit the depth limit | Top-level `subagent_depth` is skipped in v2 | Move it under `experimental` (the default is already 2, so check whether it is simply in the wrong place) |
| A subagent spawned by `general` cannot spawn further subagents | The default depth is 2, and the grandchild level is already the limit | Raise `experimental.subagent_depth` |
| You raised the depth for `explore` but it still fails to spawn subagents | The built-in `explore` rules include `subagent: deny` | Explicitly allow the intended subagents in `agents.explore.permissions` |
| You designed your orchestration around "`general` cannot spawn subagents" | The official `permissions.mdx` lags behind the source; `general` has been allowed since `v2.6.0` | If you want the old restriction back, add `subagent: deny` in `agents.general.permissions` |
| A `deny` rule for `opencode.session.create` has no effect | The rule uses the dotted name `opencode.session.create`; both the permission assertion and the tool-list filter match the underscore ID (and the assertion only exists since `v2.7.0`—older versions bypass permissions entirely) | Rewrite it as `{ "action": "opencode_session_create", "resource": "*", "effect": "deny" }`; to restrict by depth or environment instead, lower `experimental.subagent_depth` or do not run in a local environment |
| You restricted `subagent` permissions, but users can still invoke `@some-agent` from the prompt box | `subagent` permissions govern only automatic tool calls by Agents | To disable an Agent completely, set `"disabled": true` under `agents.<name>` |
| You assumed a custom subagent automatically inherits the parent Agent's `edit: deny` | Child sessions inherit only the parent's session-level `session.permissions`; base permissions come from the subagent's own definition | Write complete least-privilege rules for each custom subagent, or apply global hard constraints with `policies` |

---

## Relationship with 5.5 Permission Control

This lesson focuses on **Agent-level** permission configuration, Markdown frontmatter parsing, the built-in Agent matrix, and subagent isolation. For the global permission evaluation model, the portable Shell scanner prefixes, the persistence behavior of `once`/`always`/`reject`, the boundaries of `--auto`, and the full list of `policies` actions, read [5.5 Permission Control](/en/5-advanced/05-permissions) alongside this lesson.

---

## Lesson Summary

You learned:

1. **Agent permission assembly order**: `Agent.Info.default` → built-in Agent rules → global and project top-level `permissions` → `agents.<name>.permissions` → `session.permissions`, plus project-level `PermissionSaved` (`fallback`) and top-priority `policies`
2. **Two configuration formats**: the plural `agents.<name>.permissions` rule array in `opencode.json`, and pure v2 frontmatter for Markdown Agents—never mix `permissions` with the legacy `tools`/`temperature` keys in the same `.md` file
3. **True boundaries of built-in Agents**: `plan` may edit only under `~/.opencode/plan/*` (and `plan_enter`/`plan_exit` have been removed); `general` disables only `question` and can spawn subagents since `v2.6.0`; `explore` starts from `*: deny`, allows only exploration tools, and explicitly denies `subagent`
4. **Subagent isolation and depth**: the `subagent` tool always runs in the background by default; child sessions use their own `agent.permissions` and inherit the parent's `session.permissions`; nesting depth is controlled by `experimental.subagent_depth` (default `2`)
5. **Cross-session and session tools**: `opencode.session.create` / `prompt` / `rename` / `move` / `interrupt` all go through permission assertions since `v2.7.0` (the action is the underscore ID, e.g. `opencode_session_prompt`); `create` / `move` additionally need `external_directory` when leaving the project, and `create` / `prompt` are still registered only in local environments and limited by `subagent_depth`
6. **Templates and debugging**: apply the read-only review, restricted deployment, and team separation-of-duties templates directly, and verify the final rule order with `opencode debug agents`

---

## Next Lesson Preview

> With Agent permissions configured, the next lesson covers [5.2d Agent Advanced](/en/5-advanced/02d-agent-advanced): tool interface design, passthrough parameters, and Agent debugging techniques.

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.6.3` (commit `af61279cc079a90a911258eea4d20790a4ad2ac7`); rows marked `v2.7.0` were re-verified against `v2.7.0` (commit `0bca64a044`).

| Feature | File Path | Lines |
| --- | --- | --- |
| `ConfigAgent.Info` Schema (including `permissions`, `request`, `system`, `disabled`) | [`packages/schema/src/config/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/agent.ts#L9-L27) | 9-27 |
| `Agent.Info.default` default permission baseline (`*: allow` and the `.env` rules) | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/agent.ts#L48-L61) | 48-61 |
| Built-in Agent definitions (`build`, `general`, `explore`, `compaction`, `title`, `summary`) (`v2.7.0`) | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/agent.ts#L52-L117) | 52-117 |
| `build`: the default primary Agent; allows `question` (`v2.7.0`) | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/agent.ts#L56-L61) | 56-61 |
| `general`: denies only `question`; no `subagent: deny` (`v2.7.0`) | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/agent.ts#L63-L69) | 63-69 |
| `explore`: starts from `*: deny`, explicitly denies `subagent`, and allows `execute` by default since `v2.7.0` | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/agent.ts#L71-L92) | 71-92 |
| Built-in `plan` Agent's four permission rules (including `opencode_api: deny`) and the error-rewriting hook (`v2.7.0`) | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/plan.ts#L33-L36) / [`40-50`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/plan.ts#L40-L50) | 33-36 / 40-50 |
| `opencode_api` assertion for Code Mode `opencode://` requests (resource is `METHOD /path`) (`v2.7.0`) | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L316-L325) | 316-325 |
| Allowlist of API routes callable through `opencode://` and the allowed HTTP methods (`v2.7.0`) | [`packages/core/src/codemode/api.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/api.ts#L32-L90) | 32-90 |
| Assembly order of global `permissions` and `agents.<id>.permissions` | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/agent.ts#L63-L107) | 63-107 |
| Expansion of `~` / `$HOME` in permission rules | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/agent.ts#L111-L132) | 111-132 |
| Markdown Agent discovery directories, the v2 `nativeKeys` check, and the v1 compatibility fallback | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/agent.ts#L22-L34) / [`147-195`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/agent.ts#L147-L195) | 22-34 / 147-195 |
| Markdown frontmatter tolerance and `variant` concatenation | [`packages/core/src/config/markdown.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/markdown.ts#L4-L30) | 4-30 |
| The v1 Agent Schema (`permission`, `tools`, `temperature`, `maxSteps`) and the migration function | [`packages/core/src/v1/config/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/v1/config/agent.ts#L12-L69) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/v1/config/migrate.ts#L29-L63) | 12-69 / 29-63 |
| `subagent` tool parameters and background execution notes | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L36-L68) | 36-68 |
| `subagent` permission check and the `primary`-mode rejection | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L110-L121) | 110-121 |
| Depth limit error of the `subagent` tool | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L101-L109) | 101-109 |
| Child session creation and `Available subagents:` filtering | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L160-L180) / [`235-262`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L235-L262) | 160-180 / 235-262 |
| Child sessions inherit the parent's `session.permissions` | [`packages/core/src/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session.ts#L348-L351) | 348-351 |
| Runtime merge of `agent.permissions` and `session.permissions` | [`packages/core/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/permission.ts#L235-L240) | 235-240 |
| Permission evaluation: configured `deny` takes effect first; saved approvals settle only `ask` | [`packages/core/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/permission.ts#L254-L263) | 254-263 |
| Last-match-wins and `deny > ask > allow` aggregation | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/permission/policy.ts#L104-L148) | 104-148 |
| The unattended rules `Permission.Unattended` | [`packages/core/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/permission.ts#L68-L74) / [`273-299`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/permission.ts#L273-L299) | 68-74 / 273-299 |
| Automation checks apply the unattended rules when starting a subagent | [`packages/core/src/automation.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/automation.ts#L374-L389) | 374-389 |
| `experimental.subagent_depth` Schema (default `2`) | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L68-L70) | 68-70 |
| `SubagentDepth.reached()`: walks the session tree up through `parentID` | [`packages/core/src/session/subagent-depth.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/subagent-depth.ts#L8-L22) | 8-22 |
| Top-level `subagent_depth` is deprecated and skipped | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L46) | 46 |
| `session_tools` is deprecated | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L17-L19) | 17-19 |
| Cross-session tools are registered only in local environments (`v2.7.0`) | [`packages/core/src/tool/plugin/cross-session.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/cross-session.ts#L91-L93) | 91-93 |
| Depth check and error for cross-session tools (`v2.7.0`) | [`packages/core/src/tool/plugin/cross-session.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/cross-session.ts#L77-L86) | 77-86 |
| `opencode.session.create`: `external_directory` first when leaving the project, then the `opencode_session_create` assertion; directory, Agent, and permission-inheritance constraints (`v2.7.0`) | [`packages/core/src/tool/plugin/cross-session.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/cross-session.ts#L102-L151) | 102-151 |
| `opencode.session.prompt`: asserts `opencode_session_prompt` (`v2.7.0`) | [`packages/core/src/tool/plugin/cross-session.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/cross-session.ts#L167-L191) | 167-191 |
| Test for cross-session tools being rejected by depth (default `2`) (`v2.7.0`) | [`packages/core/test/tool-cross-session.test.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/test/tool-cross-session.test.ts#L114-L135) | 114-135 |
| Tool registry IDs swap namespace dots for underscores (`v2.7.0`) | [`packages/core/src/tool/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/runtime.ts#L468) | 468 |
| Rule matching compares actions exactly and does not translate between dots and underscores (`v2.7.0`) | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/permission/policy.ts#L128-L139) | 128-139 |
| A blanket `deny` action filters the tool out of the catalog (`isActionDenied`) (`v2.7.0`) | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool.ts#L637-L646) / [`policy.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/permission/policy.ts#L221-L224) | 637-646 / 221-224 |
| `opencode.session.rename` (asserts `opencode_session_rename`) and `opencode.session.move` (`external_directory` first when leaving the project, then asserts `opencode_session_move`) (`v2.7.0`) | [`packages/core/src/tool/plugin/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/opencode.ts#L126-L200) | 126-200 |
| `opencode.session.interrupt`: asserts `opencode_session_interrupt` (`v2.7.0`) | [`packages/core/src/tool/plugin/session-interrupt.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/session-interrupt.ts#L35-L58) | 35-58 |
| `opencode.worktree_create` / `worktree_remove` reuse the `edit` permission (`v2.7.0`) | [`packages/core/src/tool/plugin/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/opencode.ts#L201-L223) / [`239-271`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/opencode.ts#L239-L271) | 201-223 / 239-271 |
| `opencode.session.search` / `read` gated by `sqlite_fts`, no permission assertion (`v2.7.0`) | [`packages/core/src/tool/plugin/session-search.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/session-search.ts#L66-L99) | 66-99 |
| `skill` permission filtering and MCP versioned authorization | [`packages/core/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/skill.ts#L87-L88) / [`330-335`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/skill.ts#L330-L335) / [`instructions.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/skill/instructions.ts#L61-L68) | 87-88, 330-335 / 61-68 |
| `edit`/`write`/`patch`/`worktree_remove` share the `edit` permission | [`packages/core/src/file-write.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/file-write.ts#L68-L80) / [`opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/opencode.ts#L217-L246) | 68-80 / 217-246 |
| Tools with `deny` are hidden from the list; tools fall back to direct calls when `execute` is denied | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool.ts#L620-L646) / [`809-816`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool.ts#L809-L816) | 620-646 / 809-816 |
| Implementation of the `opencode debug agents` command | [`packages/cli/src/commands/handlers/debug/agents.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/debug/agents.ts#L10-L25) | 10-25 |
| The official docs still say `general` cannot spawn subagents (lags behind the source) | [`permissions.mdx`](https://github.com/anomalyco/opencode/blob/v2.6.3/services/site/src/docs/content/permissions.mdx#L235) / [`agents.mdx`](https://github.com/anomalyco/opencode/blob/v2.6.3/services/site/src/docs/content/agents.mdx#L147) | 235 / 147 |

**Key Constants**:
- `nativeKeys = ["permissions", "request", "system", "disabled"]` (`core/src/config/plugin/agent.ts`): the keys that route a Markdown Agent to native v2 parsing
- `sourceDirectories = ["agent", "agents", "mode", "modes"]` (`core/src/config/plugin/agent.ts`): subdirectories scanned automatically for Markdown Agents

**Key Functions**:
- `decode()` in `ConfigAgentPlugin`: decides whether a Markdown Agent goes through native v2 parsing or v1 compatibility migration
- `SubagentDepth.reached()`: walks up the session tree through `parentID` to check whether the `experimental.subagent_depth` limit (default `2`) has been reached
- `Skill.available()`: filters out Skills with `deny` according to the currently effective permission policy
- `Permission.evaluateInput()`: checks the configured rules first, where `deny` takes effect immediately; `ask` is then settled in turn by managed policies, saved approvals, and the unattended rules

</details>
