---
title: "5.2c Agent Permissions & Security | OpenCode Tutorial"
subtitle: "Precisely Control What Each Agent Can Do"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.2c"
duration: "25 minutes"
practice: "20 minutes"
level: "Advanced"
description: "Master OpenCode v2.5.1 Agent permissions: configure agents.<name>.permissions, Markdown frontmatter, Plan/Explore/General boundaries, and subagent_depth."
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

> Precisely control which tools each Agent can call, which files it can modify, and which subagents it can spawn. This lesson is aligned with the OpenCode `v2.5.1` source code.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/02c-agent-permissions-notes.mini.webp" alt="Agent Permissions and Security Study Notes" data-zoom-src="/images/5-advanced/02c-agent-permissions-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Explain the assembly order of Agent permission rules and avoid accidentally overriding built-in Agents with global rules
- Configure Agent permissions with the `agents.<name>.permissions` rule array in `opencode.json` and native YAML frontmatter in `.md` files
- Understand the true permission boundaries of built-in `build`, `plan`, `general`, and `explore` Agents (including how `plan` allows edits only under `~/.opencode/plan/*`)
- Write fine-grained Agent-level rules for `edit`, `shell`, `skill`, `subagent`, `question`, and `execute`
- Master `subagent` permission inheritance and nesting limits via `experimental.subagent_depth`
- Reuse production-ready `v2.5.1` templates for a read-only code reviewer, a restricted deployer, and team-wide multi-Agent orchestration

---

## Agent Permission Assembly Order and Hierarchy

In OpenCode `v2.5.1`, every Agent's effective permissions form an ordered rule array (`Permission.Ruleset`) assembled by **appending** multiple layers in sequence. Evaluation follows **last-match-wins** (`PermissionPolicy.matchLast`), and when a single call touches multiple resources, results aggregate by `deny > ask > allow`:

```text
1. Default baseline: Agent.Info.default
   (*: allow; read *.env / *.env.*: ask; read *.env.example: allow)
       ↓ appended
2. Built-in Agent rules (AgentPlugin / PlanPlugin)
       ↓ appended
3. All global and project top-level permissions (concatenated in 9-layer config order)
       ↓ appended
4. Agent-specific agents.<name>.permissions (JSON and Markdown files appended in discovery order)
       ↓ appended
5. Session-level session.permissions (attached at runtime; child sessions inherit parent's layer by default)
       ↓ settles ask only (fallback)
6. Project-level saved approvals (PermissionSaved; never overrides deny)
       ↓ top-priority hard guardrail
7. Managed policies (tool.use / experimental.tool.auto / experimental.permission.save)
```

::: warning Watch Out for How Top-Level `permissions` Overrides Built-in Agents
When loading configuration, `ConfigAgentPlugin` appends every document's **top-level `permissions`** to the end of every existing Agent's rule list (including `build`, `plan`, `explore`, and `general`) before applying each Agent's own `agents.<name>.permissions`.

That means: **do not casually add a broad `{ "action": "edit", "resource": "*", "effect": "allow" }` to top-level `permissions`**, or you will overwrite the built-in `edit: deny` guardrails on `plan` and `explore`! Reserve top-level `permissions` for tightening shared guardrails, and scope loosening rules to specific Agents (such as `agents.build.permissions`).
:::

---

## Configuring Agent Permissions in `opencode.json`

Native v2 configuration uses the plural key **`agents.<name>.permissions`**, taking an ordered array of `{ action, resource, effect }` rules:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "code-reviewer": {
      "description": "Read-only code review subagent; never modifies files",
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
| `request` | `{ headers?, body? }` | Extra request headers and body parameters (replaces v1 `temperature` / `top_p` / `options`; preserved in schema in `v2.5.1` without yet being forwarded—configure model/variant `body` to take effect, see [5.2d Agent Advanced Tips](/en/5-advanced/02d-agent-advanced)) |
| `steps` | positive integer | Maximum autonomous iteration steps (replaces v1 `maxSteps`) |
| `color` | `#RRGGBB` | 6-digit hex color; invalid legacy theme color names are ignored without breaking the Agent |
| `hidden` | boolean | Whether to hide the Agent from `@` autocomplete and the `subagent` tool list |
| `disabled` | boolean | Set to `true` to disable and remove the Agent, including built-in Agents (replaces v1 `disable`) |
| `permissions` | `Permission.Rule[]` | Agent-specific permission rule array appended after global `permissions` |

> 💡 **v1 Compatibility Note**: Legacy singular keys `agent` / `mode` along with nested `permission` objects and `tools` boolean maps are still auto-converted by `ConfigNormalize` (`bash` → `shell`, `task` → `subagent`, `write`/`patch`/`apply_patch` → `edit`). However, when writing native `agents.<name>.permissions` arrays directly, you **must use v2 action names (`shell`, `subagent`, `edit`)**—writing `bash` or `task` will not match any tool.

---

## Markdown Agent Frontmatter Permission Syntax

Place `.md` files in global `~/.config/opencode/agents/` (or `agent/`) or project `.opencode/agents/` (or `agent/`) to define custom Agents (nested subdirectories are supported, so `agents/team/helper.md` gets ID `team/helper`; files under `mode/` or `modes/` are forced to `mode: "primary"`).

### 1. Native v2 Frontmatter (Recommended)

The Markdown body automatically becomes `system`, and the YAML frontmatter takes the plural **`permissions`** array directly (block list or inline array syntax):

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

<AdInArticle />

OpenCode `v2.5.1` ships with 4 visible built-in Agents (plus 3 hidden internal Agents), each configured by core plugins:

| Capability / Action | `build` (primary) | `plan` (primary) | `general` (subagent) | `explore` (subagent) |
| --- | --- | --- | --- | --- |
| `read` (file reading) | ✅ `allow` (`.env` `ask`) | ✅ `allow` (`.env` `ask`) | ✅ `allow` (`.env` `ask`) | ✅ `allow` (`.env` `ask`) |
| `edit` (`edit`/`write`/`patch`) | ✅ `allow` | ⚠️ **Allowed only in `~/.opencode/plan/*`; everything else `deny`** | ✅ `allow` | ❌ `deny` |
| `shell` (terminal commands) | ✅ `allow` | ✅ `allow` (prompt-constrained to read-only) | ✅ `allow` | ✅ `allow` (prompt-constrained to read-only) |
| `glob` / `grep` | ✅ `allow` | ✅ `allow` | ✅ `allow` | ✅ `allow` |
| `webfetch` / `websearch` | ✅ `allow` | ✅ `allow` | ✅ `allow` | ✅ `allow` |
| `subagent` (spawning subagents) | ✅ `allow` | ✅ `allow` | ❌ `deny` | ❌ `deny` |
| `question` (asking the user) | ✅ `allow` | ✅ `allow` | ❌ `deny` | ❌ `deny` |
| `skill` / `execute` / MCP | ✅ `allow` | ✅ `allow` | ✅ `allow` | ❌ `deny` (starts from `*: deny`) |
| `external_directory` | ✅ `allow` | ✅ `allow` | ✅ `allow` | ✅ `allow` |

> 📝 **Three hidden built-in Agents**: `title` and `summary` both configure `{ action: "*", resource: "*", effect: "deny" }` (plain text generation with no tool access); `compaction` inherits the default rules (without extra `question` rules).

### Deep Dive: How the `plan` Agent Protects Your Code

`PlanPlugin` (`packages/core/src/plugin/plan.ts`) injects three targeted rules for `plan`:

```jsonc
// Rules appended by PlanPlugin
[
  { "action": "question", "resource": "*", "effect": "allow" },
  { "action": "edit", "resource": "*", "effect": "deny" },
  { "action": "edit", "resource": "~/.opencode/plan/*", "effect": "allow" }
]
```

Three changes compared to v1 are easy to overlook:

1. **Allows writes only inside `~/.opencode/plan/`**: Plan files can only be written under `~/.opencode/plan/*` in your home directory. Any `edit`, `write`, or `patch` against project source files is rejected, and the `execute.after` hook returns a clear error: `Cannot use <tool> to modify files outside the Plan directory`.
2. **`plan_enter` and `plan_exit` have been removed**: `v2.5.1` no longer includes either tool. Switch into `Plan` or back to `Build` manually with `Shift+Tab` (`agent.cycle`) or `<leader>a` (`agent.list`).
3. **`plan` does not deny `shell` at the permission layer by default**: Although `plan`'s prompt instructs it not to modify code, it still inherits `shell: allow`. If you want to **enforce read-only Shell access for `plan` at the permission layer**, add a Shell allowlist under `agents.plan.permissions` in `opencode.json`:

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

---

## Fine-Grained Agent-Level Control for Core Tools

### 1. `edit` Permission: Covers All File Modifications and Worktree Removal

`action: "edit"` governs `edit`, `write`, `patch`, and `opencode_worktree_remove` together. Setting `edit` to global `deny` hides all four tools from that Agent's tool list.

Restrict a dedicated documentation Agent to editing only docs and Markdown files:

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

`shell` permissions match each individual subcommand extracted by the scanner (for example, `git status --short && rm -rf tmp` evaluates `git status --short` and `rm -rf tmp` separately).

Two security rules of thumb:
- **Prefer default-deny + explicit allow**: For restricted Agents, start with `{ "action": "shell", "resource": "*", "effect": "deny" }`, then allowlist only the read-only or test commands they need.
- **Automatic `eval` bypass protection**: As soon as an Agent's ruleset contains any `shell` `deny` rule, any dynamic command the scanner cannot statically analyze (such as `eval`) fails immediately with `UnverifiableError`.

### 3. `skill` Permission: Hiding and Isolating Specialized Skills

Whenever a Skill ID evaluates to `deny` for the active Agent, `Skill.available` strips it from `<available_skills>` in the system prompt so the model never sees or loads it:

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

> 📝 Skills delivered from remote MCP servers are checked against both `<id>` and `<id>@<version>` before loading, preventing a silent remote update from reusing an older approval.

### 4. `question` and `execute` (Code Mode) Permissions

- **`question`**: The built-in `general` subagent denies `question` by default so background work doesn't keep interrupting you with prompts. If you build a custom subagent that should confirm ambiguities interactively, explicitly add `{ "action": "question", "resource": "*", "effect": "allow" }`.
- **`execute`**: Adding `{ "action": "execute", "resource": "*", "effect": "deny" }` to a high-security Agent disables the Code Mode JavaScript sandbox (any supporting or MCP tools still allowed for that Agent automatically fall back to direct tools).

---

## `subagent` Permissions, Inheritance, and Nesting Depth

### 1. Controlling Which Subagents an Agent Can Invoke

The v2 subagent tool and permission action name is **`subagent`** (formerly v1 `task`), and `resource` matches the target subagent ID (supporting `*` and `?` wildcards).

When a target subagent is set to `deny`:
1. It is filtered out of the `Available subagents:` list in the `subagent` tool description.
2. Even if the model tries to pass that ID directly, `permission.assert` blocks it at runtime.

> Note: Invoking a subagent manually from the input box with `@agent-name` is not restricted by `subagent` permissions—those rules govern only automatic subagent spawning by Agents.

```jsonc
{
  "agents": {
    "orchestrator": {
      "description": "Controlled primary orchestrator restricted to approved subagents",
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

In `v2.5.1`, subagents **always run in the background by default**—the legacy `OPENCODE_EXPERIMENTAL_BACKGROUND_SUBAGENTS` environment variable and `background` parameter are gone. Calling `subagent` immediately returns a `sessionID`, and whenever the child session goes idle, its result is delivered back to the parent session via `<background-result kind="subagent">`.

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `agent` | string | Yes | Target subagent ID (cannot be an Agent with `mode: "primary"`) |
| `description` | string | Yes | Short 3–5 word label used as the child session title |
| `prompt` | string | Yes | Complete task instructions for the subagent (child sessions have isolated context and cannot see parent history) |
| `model` | string | No | Optional model override formatted as `"providerID/modelID"` or `"providerID/modelID#variant"` (must be a chat model) |
| `sessionID` | string | No | Send a follow-up to an existing subagent (running or idle); omit to start a new child session (replaces v1 `task_id`) |

### 3. How Subagent Permission Inheritance Actually Works

Compared to v1's separate filter file, the `v2.5.1` subagent permission model comes down to three clear rules:

1. **Base capabilities come from the subagent itself**: When a child session invokes tools, it evaluates the **target subagent's own `agent.permissions`** (default baseline + built-in rules + global `permissions` + that subagent's `agents.<id>.permissions`). It **does not automatically copy the parent Agent's `agent.permissions`**.
2. **Session-level rules inherit down the session tree**: When `Session.create` creates a child session, it sets `permissions: input.permissions ?? parent?.permissions`, so any **session-level `session.permissions`** attached to the parent session (e.g., via SDK/API or client constraints) automatically propagate to all descendant sessions.
3. **Custom subagents do not get an implicit `subagent: deny`**: Built-in `general` and `explore` cannot spawn further subagents only because `AgentPlugin` explicitly defines `{ action: "subagent", resource: "*", effect: "deny" }` on them. Custom subagents do not receive that rule automatically (though they are still governed by the nesting depth limit below).

### 4. Nesting Depth Control: `experimental.subagent_depth`

How many levels deep subagents may nest is controlled by **`experimental.subagent_depth`** (a non-negative integer, defaulting to **`1`**):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "experimental": {
    "subagent_depth": 2
  }
}
```

| Value | Effect |
| --- | --- |
| `0` | Prevents even the primary session from spawning any subagent |
| `1` (default) | Primary session may spawn 1 level of subagents; subagents cannot spawn grandchild subagents |
| `2` | Allows two nesting levels: Primary session → Subagent → Grandchild subagent |

Two pitfalls to avoid:
- **Do not use top-level `subagent_depth`**: The legacy v1 top-level `subagent_depth` key is skipped (`unsupported`) during `v2.5.1` normalization. Place it under `experimental.subagent_depth`.
- **Raising depth still respects `subagent` permissions**: Even after setting `experimental.subagent_depth` to `2`, if you want the built-in `general` subagent to call `explore`, you must also allow `{ "action": "subagent", "resource": "explore", "effect": "allow" }` in `agents.general.permissions` to override `general`'s built-in `subagent: deny`.

---

## Production Templates: `v2.5.1` Least-Privilege Configurations

All three templates below use native `v2.5.1` syntax and can be copied straight into `.opencode/opencode.jsonc` or `.opencode/agents/` and tailored to your project.

### Template 1: Read-Only Code Review Agent (`code-reviewer`)

Start from `*: deny`, selectively allow read-only tools, and **re-apply `.env` protection** (remember: adding `read: * -> allow` after `*: deny` overrides the default `.env` prompt rule, so you must explicitly restore it!):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "code-reviewer": {
      "description": "Read-only code review subagent: inspects bugs and security risks without editing files",
      "mode": "subagent",
      "steps": 15,
      "request": {
        "body": { "temperature": 0.2 }
      },
      "system": "You are a strict code reviewer. Read source code and Git history only, report risks with file paths and line numbers, and never modify any files.",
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

Allows reading, testing, and building; requires manual confirmation for pushes and publishes; hard-blocks destructive commands; and pairs with top-level `policies` so neither `--auto` nor "Always allow" can skip release confirmation:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "safe-deployer": {
      "description": "Restricted release assistant: runs checks and builds, requires manual confirmation for push and publish",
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

Ready to commit to `.opencode/opencode.jsonc` for a shared team repository (deploy the managed `policies` section to the system managed config directory for strongest enforcement):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "experimental": {
    "subagent_depth": 1
  },
  // Keep top-level permissions strictly restrictive so plan/explore read-only boundaries stay intact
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
    // Harden built-in plan so it cannot run mutating Shell commands at the permission layer
    "plan": {
      "permissions": [
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "git status *", "effect": "allow" },
        { "action": "shell", "resource": "git diff *", "effect": "allow" },
        { "action": "shell", "resource": "git log *", "effect": "allow" }
      ]
    },
    // Primary orchestrator: decomposes tasks and delegates only to approved read-only and docs subagents
    "orchestrator": {
      "description": "Team task orchestration primary agent",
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

After editing Agent permissions, always verify the exact final rule order with these two debug commands:

```bash
# Inspect the final merged object for every Agent (including exact permissions array order)
opencode debug agents

# Inspect raw config documents across all layers to check overrides and v1 conversion
opencode debug config
```

### Common Pitfalls Reference

| Symptom | Cause | Solution |
| --- | --- | --- |
| Adding `edit: * -> allow` to top-level `permissions` suddenly lets `plan` edit project source files | Top-level `permissions` is appended after built-in Agent rules | Keep top-level `permissions` restrictive, and put loosening rules under `agents.build.permissions` |
| `bash` / `task` rules inside `agents.<name>.permissions` do nothing | Native `permissions` arrays do not remap legacy tool names | Rename them to `shell` and `subagent` |
| Mixing `permissions` with `tools` or `temperature` in a Markdown Agent causes the legacy keys to be ignored | Any presence of `permissions`, `request`, `system`, or `disabled` routes the file to the pure v2 parser and drops v1 keys | Migrate the entire file to v2 fields (`permissions`, `request.body`, `disabled`) |
| After `{ action: "*", resource: "*", effect: "deny" }` + `read: * -> allow`, `.env` files are read without prompting | The later `read: * -> allow` rule overrides the default `*.env: ask` rule | Re-add `*.env` / `*.env.*` rules after `read: * -> allow` |
| Setting top-level `"subagent_depth": 2` still hits the depth limit | Top-level `subagent_depth` is skipped in v2 | Move it to `"experimental": { "subagent_depth": 2 }` |
| With `experimental.subagent_depth: 2`, `general` still cannot invoke another subagent | `general` has a built-in `subagent: deny` rule | Explicitly allow the target subagents in `agents.general.permissions` |
| Restricting `subagent` permissions still lets users invoke `@some-agent` in the prompt box | `subagent` permissions govern only automatic tool calls by Agents | To disable an Agent completely, set `"disabled": true` under `agents.<name>` |
| Assuming a custom subagent automatically inherits the parent Agent's `edit: deny` | Child sessions inherit only parent `session.permissions`; base rules come from the subagent's own definition | Define complete least-privilege rules on each custom subagent, or enforce global hard blocks with `policies` |

---

## Relationship with 5.5 Permission Control

This lesson focuses on **Agent-level** permission configuration, Markdown frontmatter parsing, the built-in Agent matrix, and subagent isolation. For the global permission evaluation model, Portable Shell Scanner prefixes, `once`/`always`/`reject` persistence behavior, `--auto` boundaries, and the full list of `policies` actions, read [5.5 Permission Control](/en/5-advanced/05-permissions) alongside this lesson.

---

## Lesson Summary

You learned:

1. **Agent permission assembly order**: `Agent.Info.default` → built-in Agent rules → global and project top-level `permissions` → `agents.<name>.permissions` → `session.permissions`, plus project-scoped `PermissionSaved` (`fallback`) and top-priority `policies`
2. **Both configuration formats**: Plural `agents.<name>.permissions` rule arrays in `opencode.json`, and pure v2 frontmatter in Markdown Agents—never mix `permissions` with legacy `tools` or `temperature` in the same `.md` file
3. **True boundaries of built-in Agents**: `plan` permits edits only inside `~/.opencode/plan/*` (and `plan_enter`/`plan_exit` have been removed); `general` denies `question` and `subagent`; `explore` starts from `*: deny` and allows only exploration tools
4. **Subagent isolation and depth**: The `subagent` tool always runs in the background by default; child sessions use their own `agent.permissions` while inheriting parent `session.permissions`; nesting depth is controlled by `experimental.subagent_depth` (default `1`)
5. **Production templates and debugging**: Apply the read-only reviewer, restricted deployer, and team separation-of-duties templates directly, and verify final rule ordering with `opencode debug agents`

---

## Next Lesson Preview

> With Agent permissions locked down, next we'll explore [5.2d Agent Advanced Techniques](/en/5-advanced/02d-agent-advanced) to cover tool interface design, passthrough parameters, and Agent debugging workflows.

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Feature | File Path | Lines |
| --- | --- | --- |
| `ConfigAgent.Info` Schema (including `permissions`, `request`, `system`, `disabled`) | [`packages/schema/src/config/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/agent.ts#L9-L26) | 9-26 |
| `Agent.Info.default` default permission baseline (`*: allow` and `.env` rules) | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L61) | 48-61 |
| Built-in Agent definitions (`build`, `general`, `explore`, `compaction`, `title`, `summary`) | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/agent.ts#L52-L119) | 52-119 |
| Built-in `plan` Agent permissions (allowing edits only under `~/.opencode/plan/*`) and error-rewrite hook | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L22-L50) | 22-50 |
| Assembly order of global `permissions` and `agents.<id>.permissions`, plus `~`/`$HOME` expansion | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L63-L132) | 63-132 |
| Markdown Agent discovery directories, v2 `nativeKeys` check, and v1 compatibility fallback | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L22-L34) | 22-34, 147-195 |
| Markdown frontmatter fallback parsing and `variant` concatenation | [`packages/core/src/config/markdown.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/markdown.ts#L4-L30) | 4-30 |
| Legacy v1 Agent Schema (`permission`, `tools`, `temperature`, `maxSteps`) and migration function | [`packages/core/src/v1/config/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/agent.ts#L12-L69) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L19-L63) | 12-69 / 19-63 |
| `subagent` tool parameters, permission checks, child session creation, and `Available subagents:` filtering | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/subagent.ts#L30-L44) | 30-44, 89-156, 211-235 |
| Child session inheritance of parent `session.permissions` | [`packages/core/src/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session.ts#L333-L337) | 333-337 |
| Runtime merging of `agent.permissions` and `session.permissions` | [`packages/core/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission.ts#L229-L234) | 229-234 |
| `experimental.subagent_depth` Schema and nesting depth check | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/experimental.ts#L61-L63) / [`subagent-depth.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/subagent-depth.ts#L9-L21) | 61-63 / 9-21 |
| Deprecated top-level `subagent_depth` skipped during normalization | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L46) | 46 |
| `skill` permission filtering and MCP versioned authorization | [`packages/core/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/skill.ts#L87-L88) / [`instructions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/skill/instructions.ts#L61-L68) | 87-88, 330-335 / 61-68 |
| `edit`/`write`/`patch`/`worktree_remove` sharing `edit` permission and `execute` fallback | [`packages/core/src/file-write.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-write.ts#L68-L80) / [`tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L621-L642) | 68-80 / 621-642, 912-913 |
| `opencode debug agents` command implementation | [`packages/cli/src/commands/handlers/debug/agents.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/agents.ts#L10-L25) | 10-25 |

**Key Constants**:
- `nativeKeys = ["permissions", "request", "system", "disabled"]` (`core/src/config/plugin/agent.ts`): Keys that route a Markdown Agent to the native v2 parser
- `sourceDirectories = ["agent", "agents", "mode", "modes"]` (`core/src/config/plugin/agent.ts`): Subdirectories scanned automatically for Markdown Agents

**Key Functions**:
- `decode()` in `ConfigAgentPlugin`: Decides whether a Markdown Agent uses native v2 parsing or v1 compatibility migration
- `SubagentDepth.reached()`: Walks up the session tree via `parentID` to enforce `experimental.subagent_depth` (default `1`)
- `Skill.available()`: Filters out denied Skills based on the active permission ruleset

</details>
