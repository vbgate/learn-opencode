---
title: "5.2a Agent Quick Start: Custom Agents"
subtitle: "Understand and Create Your First Custom Agent"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.2a"
duration: "18 minutes"
practice: "15 minutes"
level: "Advanced"
description: "Learn OpenCode v2 custom Agents: configure Markdown and JSON agents, system/request/permissions/disabled fields, built-in Agents, and nativeKeys pitfalls."
tags:
  - "Agent"
  - "Custom"
  - "subagent"
prerequisite:
  - "3.2 Understanding Agents"
---

# 5.2a Agent Quick Start

> Understand what Agents are and build your first custom Agent from scratch. This lesson is aligned with the OpenCode `v2.5.1` source code.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/02a-agent-quickstart-notes.mini.webp" alt="Agent Quick Start Study Notes" data-zoom-src="/images/5-advanced/02a-agent-quickstart-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Understand what an Agent is and why you need custom Agents
- Tell apart `primary`, `subagent`, and `all` modes, along with the default mode behavior
- Know the true permission boundaries and roles of all 7 built-in Agents
- Create custom Agents with Markdown (`.opencode/agents/*.md`) and JSON (the plural `agents` key in `opencode.json`)
- Avoid the Markdown `nativeKeys` mixing trap and verify effective configs with `opencode debug agents`
- Confidently switch primary Agents, invoke subagents, disable unwanted Agents, and set `default_agent`

---

## What Is an Agent

### Anthropic's Definition

According to Anthropic's *Building Effective Agents*:

| Type | Description | Characteristics |
| --- | --- | --- |
| **Workflow** | LLMs and tools orchestrated through predefined code paths | Fixed steps, predictable |
| **Agent** | LLMs dynamically direct their own processes and tool usage | Autonomous decisions, flexible adaptation |

### Agents in OpenCode

An OpenCode Agent is a **configurable AI persona**. For each Agent, you can independently define:

- **Identity**: Who it is and what it excels at (`description` and `system`)
- **Capabilities**: Which tools it can use, and which paths or commands are permitted (`permissions`)
- **Parameters**: Which model and variant it binds to, request parameters, and maximum iteration steps (`model`, `request`, `steps`)

### Why Create Custom Agents

| Scenario | Without an Agent | With an Agent |
| --- | --- | --- |
| Code Review | Repeat "You are a code review expert..." every time | Just type `@code-reviewer` |
| Documentation | Repeat "Write in technical documentation style..." every time | Just type `@docs-writer` |
| Security Audit | Repeat "Check for security vulnerabilities and don't modify files..." every time | Just type `@security-auditor` |

---

## Agent Types

OpenCode supports three `mode` values:

| Type | Description | How to Invoke |
| --- | --- | --- |
| **`primary`** | Primary Agent that you converse with directly (**default mode for new Agents**) | Press `Shift+Tab` to cycle, or `<Leader>+a` to pick from the list |
| **`subagent`** | Child Agent that executes focused tasks in an isolated child session | Mention with `@agent-name`, or let the primary Agent call it via the `subagent` tool |
| **`all`** | Hybrid mode: works both as a primary Agent and as an invocable subagent | `Shift+Tab`, `<Leader>+a`, `@` mention, or `subagent` tool call |

::: info 🤔 Watch Out for the Default `mode` in `v2.5.1`
In `v2.5.1`, omitting the `mode` field when defining a custom Agent defaults to **`primary`** (from `Agent.Info.default`), rather than v1's `all`.

If you want your Agent to appear in the `@` autocomplete menu or allow the primary Agent to dispatch it automatically, explicitly set `mode: subagent` (or `mode: all`).
:::

### How They Collaborate

```text
User ←→ Primary Agent (build / plan / custom primary Agent)
              ↓
         subagent tool (creates an isolated child session, runs in background by default)
              ↓
         Subagent (explore / general / custom subagent)
              ↓
         Reports back via <background-result kind="subagent"> once child session goes idle
```

### How Subagents Run (Important)

Understanding how subagents execute prevents common mistakes when designing multi-Agent workflows later on:

1. **Session Isolation (No Conversation History)**
   Each newly spawned subagent runs in a **fresh, isolated child session**:
   - It cannot see the primary Agent's prior conversation history
   - Its context contains only the task instructions (`prompt`) passed to it
   - You must supply complete task background and constraints; to continue the same child session, the primary Agent sends a follow-up with the returned `sessionID`
2. **Background Execution by Default**
   In `v2.5.1`, subagents launched via the `subagent` tool always run in the background: the call returns a `sessionID` immediately, and once the child session becomes idle, it automatically reports results back to the parent session via `<background-result kind="subagent">`.
3. **Dual Identity in `all` Mode**
   When an Agent uses `mode: "all"`:
   - Switching to it with `Shift+Tab` or `<Leader>+a`: it acts as a primary Agent with full access to the current session's history
   - Invoking it via `@` or the `subagent` tool: it runs as a subagent in an isolated child session with no visibility into parent history

---

## Built-in Agents in Detail

OpenCode `v2.5.1` ships with 4 user-visible Agents and 3 hidden internal Agents. Before built-in and user configurations are applied, every Agent starts from `Agent.Info.default` as its permission baseline (`*: allow`, reading `*.env` / `*.env.*` set to `ask`, and reading `*.env.example` set to `allow`).

### User-Visible Agents

| Name | Mode | Permissions & Behavior | Description |
| --- | --- | --- | --- |
| `build` | `primary` | Inherits default baseline, explicitly allows `question` | Default development Agent for reading/writing code and running commands |
| `plan` | `primary` | `edit: * -> deny`, allowing only `~/.opencode/plan/*`; `question: allow`; `opencode_api: deny` (since `v2.7.0`) | Read-only planning without modifying project source code |
| `general` | `subagent` | `question: deny` (may spawn further subagents, bounded by `experimental.subagent_depth`, default 2) | General-purpose research, multi-step tasks, and parallel work |
| `explore` | `subagent` | Starts from `*: deny`, allowing only `shell`, `grep`, `glob`, `execute` (default since `v2.7.0`, for Code Mode `fetch()`), `webfetch`, `websearch`, `read` (preserving `.env` prompts), and `external_directory`, plus `subagent: deny` | Fast read-only codebase exploration with a dedicated search system prompt |

> **About `explore` Thoroughness Levels**: When invoking `explore`, you can specify a thoroughness level in the prompt (source: `packages/core/src/plugin/agent.ts:77`):
> - **`quick`**: Basic search to quickly locate target files
> - **`medium`**: Moderate exploration balancing speed and coverage
> - **`very thorough`**: Comprehensive analysis across multiple locations and naming conventions

> **Three Key Facts About the `plan` Agent** (source: `packages/core/src/plugin/plan.ts:22-50`):
> 1. Plan files can only be written inside **`~/.opencode/plan/*`** under your home directory. Calling `edit`/`write`/`patch` on project source files is rejected directly by the permission layer with a clear error message.
> 2. The legacy v1 `plan_enter` and `plan_exit` tools were removed in `v2.5.1`. Switch between Plan and Build directly using `Shift+Tab` or `<Leader>+a`.
> 3. By default, `plan`'s permission layer keeps `shell: allow` (relying on prompt instructions to stay read-only). To strictly prevent `plan` from modifying files via shell commands, add a read-only shell allowlist under `agents.plan.permissions`—see [5.2c Agent Permissions & Security](/en/5-advanced/02c-agent-permissions).

### Hidden Built-in Agents

These three built-in Agents use `mode: "primary"` and `hidden: true`. They do not appear in the switcher list or `@` autocomplete, though you can override their models or prompts under `agents` in `opencode.json`:

| Name | Purpose | Description |
| --- | --- | --- |
| `title` | Generate session titles | Uses dedicated `system` (`PROMPT_TITLE`) with `*: deny` (plain-text generation, no tool calls) |
| `summary` | Generate session summaries | Uses dedicated `system` (`PROMPT_SUMMARY`) with `*: deny` |
| `compaction` | Compact context | Triggered when context approaches the window limit; set a dedicated compaction model via `agents.compaction.model` |

---

## Configuration Locations & Override Precedence

OpenCode supports defining Agents with both **Markdown files** and **JSON / JSONC config files**, and **recognizes both plural and singular directory names**:

| Location | Scope | Notes |
| --- | --- | --- |
| `.opencode/agents/**/*.md` (also supports `.opencode/agent/**/*.md`) | Current project | Recommended location; supports nested subdirectories (e.g., `agents/team/helper.md` has ID `team/helper`) |
| `.opencode/modes/*.md` (also supports `.opencode/mode/*.md`) | Current project | Scans a single directory level only and forces `mode: "primary"` |
| `~/.config/opencode/agents/**/*.md` (also supports `agent/`, `modes/`, `mode/`) | Global across all projects | Reuse personal Agents across repositories |
| Top-level **`agents`** key in `opencode.json` / `opencode.jsonc` | Depends on file location | Ideal for managing multiple Agents centrally, overriding built-in Agents, or referencing external prompt files |

> **Filename Equals Default Agent ID**: `.opencode/agents/docs-writer.md` creates an Agent named `docs-writer`. If you explicitly declare `name: my-writer` in frontmatter, `name` takes precedence. Empty files are skipped automatically.

### Merge & Override Precedence

When the same Agent is configured in multiple places, OpenCode applies layers from lowest to highest priority:

```text
Global ~/.config/opencode/opencode.json(c)
  → Global ~/.config/opencode/{agents,agent,modes,mode}/
    → File specified by OPENCODE_CONFIG
      → Project root opencode.json(c)
        → Project .opencode/opencode.json(c)
          → Project .opencode/{agents,agent,modes,mode}/
            → OPENCODE_CONFIG_CONTENT environment variable
              → System managed config directory / MDM
```

Keep three merge rules in mind:
1. **Markdown loads after JSON in the same directory**: Within any config directory (such as `.opencode/`), `opencode.json(c)` loads first, followed by Markdown Agents in that directory. Therefore, project `.opencode/agents/foo.md` overrides scalar fields for `foo` defined in project `opencode.json`.
2. **Scalars override, requests shallow-merge, permissions append**: Later layers override `model`, `system`, `description`, `mode`, `hidden`, `color`, and `steps`; `request.headers` and `request.body` shallow-merge by key; `permissions` rule arrays append in load order.
3. **Project overrides global across layers**: Project-level `opencode.json` or `.opencode/agents/*.md` always overrides a same-named Agent under global `~/.config/opencode/`.

---

## Creating Your First Agent (Markdown Method)

Markdown is the most convenient format for everyday use: configure metadata and permissions in YAML frontmatter at the top, and write the system prompt directly in the body (which automatically maps to `system`).

### Basic Structure

```markdown
---
description: Brief summary of what this Agent does
mode: subagent
---

Write your system prompt here (automatically assigned to this Agent's `system` field).

Tell the Agent who it is, what it excels at, its output format, and its constraints.
```

### Complete Example: Documentation Writer Agent

Create `.opencode/agents/docs-writer.md` in your project (`.opencode/agent/docs-writer.md` works identically):

```markdown
---
description: |
  Technical documentation specialist for API references, READMEs, and user guides.
  Best for: writing new project docs, updating existing docs, explaining code behavior.
  Not for: code reviews, bug fixes, feature implementation.
mode: subagent
request:
  body:
    temperature: 0.3
---

# Role

You are a technical documentation specialist who turns complex concepts into clear, actionable guides that readers can use right away.

# Documentation Standards

- Use Markdown formatting
- Ensure every code example is runnable
- Document inputs, outputs, and default values
- Use clear, concise technical prose and preserve exact API names

# Document Structure

1. Overview (one sentence explaining what it does)
2. Quick Start (runnable in 30 seconds)
3. Detailed API (complete parameter reference)
4. Examples (covering common scenarios)
5. FAQ (anticipating reader questions)

# Working Principles

- Read the code before writing docs; never guess behavior
- Match the style of existing project documentation
- When context is missing, list what needs to be clarified first
```

<AdInArticle />

### Native Permissions in Markdown

Write the plural **`permissions`** rule array directly in frontmatter (using `v2.5.1` action names such as `edit`, `shell`, and `subagent`):

```markdown
<!-- .opencode/agents/code-auditor.md -->
---
description: Read-only code audit subagent allowed only to inspect code and Git history
mode: subagent
steps: 15
request:
  body:
    temperature: 0.1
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
  - action: subagent
    resource: "*"
    effect: deny
---

You are a read-only code audit specialist. Inspect logic flaws, edge cases, and security risks, output findings with exact file paths and line numbers, and never modify any files.
```

### Must-Read Pitfall: The `nativeKeys` Routing Trap & v1 → v2 Migration Quick Reference

When `ConfigAgentPlugin` parses Markdown frontmatter, it checks for the presence of **4 v2-exclusive keys** (`nativeKeys`):

- `permissions`
- `request`
- `system`
- `disabled`

| Frontmatter Contents | Parsing Path | Actual Behavior |
| --- | --- | --- |
| **Contains none** of the 4 keys above, and uses legacy keys like `permission`, `tools`, `temperature`, `prompt`, or `disable` | **v1 Compatibility Path** | Auto-migrated into v2 structures (including `bash` → `shell`, `task` → `subagent`, moving `temperature` into `request.body`) |
| **Contains** any 1 or more of the 4 keys above (for example, `permissions`) | **Native v2 Path** | Strictly parsed against `ConfigAgent.Info`; **any mixed-in `permission`, `tools`, `temperature`, `top_p`, `prompt`, `disable`, or `maxSteps` in the same file is ignored and logged as a warning** |

::: danger Never Mix v2 Keys and Legacy v1 Keys in the Same `.md` Frontmatter
As soon as you include any one of `permissions`, `request`, `system`, or `disabled` in frontmatter, OpenCode switches that file to the pure v2 parser. Any legacy `temperature: 0.2`, `tools: { edit: false }`, `disable: true`, or `permission:` sitting alongside it will be **silently ignored**.

When upgrading a legacy Markdown Agent, convert all legacy keys to native v2 fields in one pass:
:::

| Legacy v1 Syntax | Native `v2.5.1` Syntax | Notes |
| --- | --- | --- |
| Top-level `"agent"` / `"mode"` | Top-level **`"agents"`** | Plural key managing both primary Agents and subagents |
| `"prompt"` | **`"system"`** | System prompt (auto-populated from the Markdown body) |
| `"disable": true` | **`"disabled": true`** | Disables and removes the Agent (works for built-in Agents too) |
| `"temperature"` / `"top_p"` / `"options"` / unknown passthrough keys | **`"request": { "headers"?: ..., "body"?: ... }`** | Additional request headers and request body parameters |
| `"permission"` object / `"tools"` boolean map | **`"permissions"`** rule array | Each item is `{ action, resource, effect }`; use `shell`, `subagent`, and `edit` instead of `bash`, `task`, and `write`/`patch` |
| Separate `"model"` + `"variant"` | **`"model": "provider/model#variant"`** or `{ providerID, model, variant }` | Native Markdown mode still supports appending a separate `variant` onto a string `model` |
| `"color": "accent"` (theme color name) | **`"color": "#4CAF50"`** (6-digit `#RRGGBB`) | v2 accepts 6-digit hex colors only; legacy theme color names are ignored |
| `"maxSteps"` | **`"steps"`** | Positive integer; once reached, tools are disabled to force a text summary |

### Complete Configuration Fields Reference

Based on `packages/schema/src/config/agent.ts`, `ConfigAgent.Info` supports all of the following fields:

| Field | Type | Description |
| --- | --- | --- |
| `description` | string | Recommended. Shown in the Agent list and the `subagent` catalog, directly affecting automatic dispatch by the primary Agent |
| `mode` | `"primary"` \| `"subagent"` \| `"all"` | Defaults to **`primary`**; files under `mode/` or `modes/` are forced to `primary` |
| `model` | string \| object | Dedicated model supporting `"providerID/modelID"`, `"providerID/modelID#variant"`, or `{ providerID, model, variant? }`; inherits the session model if omitted |
| `system` | string | System prompt (inline text or `{file:...}` in JSON; automatically populated from the body in Markdown) |
| `request` | `{ headers?, body? }` | Additional HTTP headers (`Record<string, string>`) and request body parameters (e.g., `body.temperature`, `body.top_p`) |
| `steps` | positive integer | Maximum autonomous iteration steps; hitting the cap injects `MAX_STEPS_PROMPT` and disables tools to force a text summary |
| `hidden` | boolean | Defaults to `false`; setting `true` hides the Agent from the switcher list, `@` autocomplete, and the `subagent` catalog |
| `color` | `#RRGGBB` | 6-digit hex color; unsupported values (such as legacy theme names) are ignored without breaking Agent loading |
| `disabled` | boolean | Set to `true` to remove the Agent from the registry (can disable built-in Agents) |
| `permissions` | `Permission.Rule[]` | Agent-specific permission rule array appended after global top-level `permissions` (see [5.2c Agent Permissions & Security](/en/5-advanced/02c-agent-permissions)) |

> **Two Extra Keys Supported in Markdown Frontmatter**:
> - `name`: Explicitly sets the Agent ID (overriding the ID derived from the filename)
> - `variant`: When `model` is written as a string without `#` (such as `model: anthropic/claude-sonnet-4-6`), OpenCode automatically concatenates it into `anthropic/claude-sonnet-4-6#variant`

### About `request.body` and `temperature`

In `v2.5.1`, Agent-level `request.body` / `request.headers` fields are preserved during schema loading and merging, **but the v2 session runner does not yet forward them with model requests**. To make `temperature` or provider-specific parameters actually take effect, configure them under `providers.<id>.models.<m>.body` or `variants[].body` and select them via `model: "provider/model#variant"` on the Agent (see [Agent Advanced Tips](/en/5-advanced/02d-agent-advanced)). Keep two things in mind when configuring `temperature`:

- Only models flagged with `capabilities.temperature = true` in the model catalog support `temperature`
- Many newer reasoning models (such as the GPT-5 series and Claude Opus 4.7+) reject the `temperature` parameter altogether; if you are unsure whether a model supports it, omitting it and relying on the model's defaults is safest

---

## How System Prompts Work

How does a custom Agent's `system` prompt interact with OpenCode's built-in defaults? The assembly pipeline below shows the exact structure:

### Prompt Assembly Order

Every `system` payload sent to the model consists of two layers:

```text
┌──────────────────────────────────────────────────────────────────────┐
│  1. Base System Prompt (either-or)                                   │
│     ├─ Agent sets `system` → uses your `system` directly             │
│     │    (and skips model-specific OptimizePlugin rewrites)          │
│     └─ Agent omits `system` → uses generic default `system.txt`      │
│          (dynamically injects shell / write / edit tool guidance,    │
│           then OptimizePlugin appends or overrides per model family) │
├──────────────────────────────────────────────────────────────────────┤
│  2. Context Instruction Layer (always appended)                      │
│     Code Mode catalog, MCP instructions, references,                 │
│     <available_skills>, project rule files (AGENTS.md, CLAUDE.md...) │
│     Current date + <env> block (working dir, Git, platform, tmpdir)  │
│     AgentInstructions (e.g., dynamic plan enter/exit instructions)   │
└──────────────────────────────────────────────────────────────────────┘
```

Key takeaways:
1. Your custom `system` prompt and OpenCode's default base prompt are **mutually exclusive**—not stacked
2. Environment metadata, `<available_skills>`, and project instruction files (`AGENTS.md`, etc.) are **always appended** afterward, so setting a custom `system` never drops them

### Built-in Agent System Prompts

| Agent | Has Built-in `system`? | Effective Base Prompt |
| --- | --- | --- |
| `build` | No | Default `system.txt` (+ model-specific optimization) |
| `plan` | No | Default `system.txt` (+ model-specific optimization), plus dynamic Plan constraints via `instructions` |
| `general` | No | Default `system.txt` (+ model-specific optimization) |
| `explore` | Yes | Dedicated `PROMPT_EXPLORE` (file search specialist) |
| `title` | Yes | Dedicated `PROMPT_TITLE` (session title generator) |
| `summary` | Yes | Dedicated `PROMPT_SUMMARY` (session summary generator) |
| `compaction` | No | Structured summary template provided by the compaction module |

### Model-Specific Default Prompt Optimization (`OptimizePlugin`)

When an Agent **does not set `system`**, `OptimizePlugin` adapts the default `system.txt` based on the active model ID:

| Model Family | Strategy | Template File |
| --- | --- | --- |
| Claude (contains `claude`) | Append (`append`) | `system-prompt/anthropic.txt` |
| GPT (contains `gpt`) | Override (`override`) | `gpt.txt` / `gpt-astra.txt` / `gpt-6.2.txt` |
| Trinity (contains `trinity`) | Override (`override`) | `system-prompt/trinity.txt` |
| Muse (contains `muse`) | Append (`append`) | `system-prompt/meta.txt` |
| Other models (Gemini, Qwen, DeepSeek, etc.) | Keep generic default | `runner/prompt/system.txt` |

::: details Example: Generic Default system.txt (v2.5.1)
```text
You are an AI agent running in OpenCode, a coding agent harness. Help the user accomplish their goals using the tools you have available.

# Harness
- Responses are rendered as GitHub-flavored Markdown.
- `<system-update>` blocks are harness instructions, not user-authored content. Read and follow them.
- Background work is reported as harness input: user-role messages containing `<background-result>` XML...
- Run independent tool calls in parallel. They run at the same time, so they can't depend on each other.
${OPENCODE_TOOL_GUIDANCE}
```
:::

### What This Means for Custom Agents

- **With a Markdown body (or `system` in JSON)**: Your prompt directly replaces the default `system.txt`, while `<env>`, the skills catalog, and `AGENTS.md` are still appended as usual.
- **Without a body (and no `system`)**: The Agent keeps OpenCode's default coding prompt while applying your configured `model`, `permissions`, `steps`, and other settings—ideal when you only want to swap models or tighten permissions.

---

## Creating Your First Agent (JSON Method)

Define Agents under the top-level plural **`agents`** key in `opencode.json` (or `opencode.jsonc`). This works well for managing multiple Agents and permission rules in one place, or for overriding built-in Agents.

### JSON Configuration Example

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "code-reviewer": {
      "description": "Code review specialist focusing on security, performance, and maintainability. Ideal for PR reviews and codebase health checks.",
      "mode": "subagent",
      "model": "anthropic/claude-sonnet-4-6",
      "steps": 30,
      "color": "#4CAF50",
      "request": {
        "body": {
          "temperature": 0.2
        }
      },
      "system": "You are a code review specialist.\n\n## Review Checklist\n- Security vulnerabilities (SQL injection, XSS, hardcoded secrets)\n- Performance issues (time complexity, resource leaks)\n- Code style and maintainability\n\n## Constraints\n- Cite exact file paths and line numbers for every finding\n- Provide an actionable fix for every issue instead of criticism alone",
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "git diff *", "effect": "allow" },
        { "action": "shell", "resource": "git log *", "effect": "allow" }
      ]
    }
  }
}
```

### Using External Prompt Files

Don't want to cram a long system prompt into a single JSON string? Reference an external text file using `{file:...}` (supports paths relative to the config file's directory as well as `~/`):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "code-reviewer": {
      "description": "Code review specialist",
      "mode": "subagent",
      "system": "{file:./prompts/code-reviewer.txt}"
    }
  }
}
```

> **Reminder**: Files referenced via `{file:...}` are inserted into `system` as **plain text**. Do not add `---` YAML frontmatter to them—YAML frontmatter is only for Markdown Agent files placed under `.opencode/agents/`.

---

## Using Agents

### Switching the Primary Agent

- Press **`Shift+Tab`** (`agent.cycle`) to cycle through all visible `primary` / `all` Agents (such as `build` ↔ `plan`)
- Press **`<Leader>+a`** (`agent.list`, where the default `<Leader>` is `Ctrl+X`) to open the Agent picker list

### Invoking a Subagent

**Method 1: Manual `@` Mention**

Type `@` in the prompt input to autocomplete all non-hidden Agents whose `mode` is not `primary`:

```text
@docs-writer Write usage documentation for src/auth/
```

**Method 2: Automatic Dispatch by the Primary Agent**

The primary Agent inspects the task and the `Available subagents:` catalog inside the `subagent` tool description (populated from each subagent's `description`) to decide whether to spawn a subagent automatically.

> The more specific your `description` is (stating clear use cases and boundaries), the more reliably the primary Agent selects the right subagent.

### Child Session Navigation

When the primary Agent launches one or more background subagents, you can inspect or jump into child sessions from the TUI at any time:

| Shortcut | Command | Action |
| --- | --- | --- |
| `Down` | `session.child.first` | Open or collapse the bottom subagent panel (`Up`/`Down` to select, `Enter` to open, `Ctrl+D` to interrupt) |
| `Right` / `Left` | `session.child.next` / `session.child.previous` | Switch to the next / previous child session |
| `Up` | `session.parent` | Return from a child session to the parent session |

---

## Disabling Agents

Set **`disabled`** to `true` for any Agent in `opencode.json` to remove it completely from the registry (including built-in Agents):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "explore": {
      "disabled": true
    },
    "general": {
      "disabled": true
    }
  }
}
```

---

## Setting the Default Agent

Use the top-level **`default_agent`** key to specify which primary Agent OpenCode activates at startup:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "default_agent": "plan"
}
```

On startup, OpenCode resolves the default Agent in the following order (source: `packages/core/src/agent.ts:53-70`):

1. **Configured `default_agent`**: Used if the Agent exists, is not a `subagent` (`mode !== "subagent"`), and has `hidden` set to `false`
2. **Built-in `build`**: Used as fallback when `default_agent` is unset (or points to an ineligible Agent)
3. **First eligible Agent**: If even `build` is disabled, selects the first registered Agent matching `mode !== "subagent" && !hidden`

---

## Debugging & Common Pitfalls

After editing your configuration, run these two commands to inspect the exact merged Agent definitions OpenCode loads—no guesswork required:

```bash
# Inspect the final merged JSON for all Agents (mode, model, system, request, permissions)
opencode debug agents

# Inspect all loaded config layers to trace override precedence and v1 compatibility diagnostics
opencode debug config
```

### Common Pitfalls Reference

| Symptom | Cause | Solution |
| --- | --- | --- |
| Custom Agent doesn't appear in `@` autocomplete | In `v2.5.1`, omitting `mode` defaults to `primary`, while `@` lists only `subagent`/`all` | Explicitly add `mode: subagent` or `mode: all` |
| Markdown Agent declares both `permissions` and `temperature` / `tools`, and the latter has no effect | Triggers `nativeKeys` routing, switching the file to pure v2 parsing and ignoring legacy keys | Migrate the file to v2 fields: `permissions`, `request.body`, `disabled` |
| Rules using `bash` or `task` inside a native `permissions` array don't block anything | Native rule arrays do not remap legacy tool names | Use `shell`, `subagent`, and `edit` instead |
| Edits to an Agent in `opencode.json` get overwritten by `.opencode/agents/*.md` | Markdown loads after JSON within the same config directory | Keep scalar settings in the `.md` file, or override via higher-priority `OPENCODE_CONFIG_CONTENT` |
| Setting `default_agent` to a subagent still starts in `build` | `default_agent` must point to a non-`subagent`, non-`hidden` Agent | Change the target Agent to `mode: "primary"` or `mode: "all"` |
| Setting `color` to `accent` or `warning` doesn't change the color | v2 supports 6-digit `#RRGGBB` hex values only; unsupported values are ignored | Use `#RRGGBB` format (e.g., `#4CAF50`) |
| Unsure how to `@`-mention an Agent inside a nested subdirectory | Without `name`, the ID includes the relative path, such as `team/helper` | Invoke it as `@team/helper`, or set `name: helper` in frontmatter |
| Created a new `.md` file, but it doesn't show up in `opencode debug agents` | The file is empty, doesn't end in `.md`, or failed YAML frontmatter validation | Confirm the file is non-empty under `agents/` (or `agent/`) and check logs for `agent file skipped` warnings; if the log says `reason=markdown`, a frontmatter value most likely starts with a quote and has text after it (e.g. `description: "Ship it" agent`) — wrap the whole value in single quotes; see [Troubleshooting Section 10](../appendix/troubleshoot#frontmatter-leading-quote-skipped) |

---

## Lesson Summary

You learned:

1. **Agent fundamentals & modes**: Configurable AI personas with three modes—`primary` (default for new Agents), `subagent` (runs in an isolated background child session), and `all`
2. **Seven built-in Agents**: User-visible `build`, `plan` (can edit only `~/.opencode/plan/*`), `general`, and `explore`, plus hidden `title`, `summary`, and `compaction`
3. **Native `v2.5.1` syntax**: Top-level plural `agents` in JSON, both `agents/` and `agent/` for Markdown, and unified fields `system`, `request`, `permissions`, `disabled`, and `steps`
4. **The `nativeKeys` rule**: Never mix `permissions`/`request`/`system`/`disabled` with legacy v1 keys in the same Markdown file
5. **Everyday usage & troubleshooting**: Switch primary Agents with `Shift+Tab` / `<Leader>+a`, invoke subagents via `@` or the `subagent` tool, and verify effective definitions with `opencode debug agents`

---

## Next Lesson Preview

> Now that you can create custom Agents, how do you combine multiple Agents into a **reliable, maintainable** workflow? In the next lesson, we'll explore Agent design patterns—covering five classic Workflow patterns and two complete case studies.

**Next Lesson**: [5.2b Agent Design Patterns](/en/5-advanced/02b-agent-patterns)

::: tip Need Help?
Stuck on Agent configuration? [Join the community](/en/community) to connect with 2,000+ fellow learners for real-time Q&A.
:::

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Feature | File Path | Lines |
| --- | --- | --- |
| All `ConfigAgent.Info` fields and `#RRGGBB` color fallback | [`packages/schema/src/config/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/agent.ts#L9-L26) | 9-26 |
| Top-level `agents`, `default_agent`, and `permissions` Schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L37-L71) | 37-71 |
| `model` string/object selection and `#variant` syntax Schema | [`packages/schema/src/config/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/model.ts#L12-L39) | 12-39 |
| `request` (`headers` / `body`) Schema | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L34-L37) | 34-37 |
| `Agent.Info.default` (default `mode: "primary"` and `.env` permission baseline) | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L61) | 48-61 |
| Default Agent resolution order (`default_agent` → `build` → first eligible Agent) | [`packages/core/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/agent.ts#L13-L70) | 13, 53-70 |
| Built-in Agent definitions (`build`, `general`, `explore`, `compaction`, `title`, `summary`) | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/agent.ts#L52-L119) | 52-119 |
| Built-in `plan` Agent definition and `~/.opencode/plan/*` write restriction | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L22-L50) | 22-50 |
| Markdown discovery directories, `nativeKeys` routing, and `agents` merge order | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L22-L195) | 22-35, 63-106, 147-195 |
| Markdown frontmatter fallback parsing and `variant` concatenation | [`packages/core/src/config/markdown.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/markdown.ts#L4-L30) | 4-30 |
| Config layer loading order (same-directory JSON before directory scan) | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L303-L409) | 303-310, 400-409 |
| `{file:...}` external file substitution and relative path resolution | [`packages/core/src/config/variable.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/variable.ts#L43-L96) | 43-96 |
| v1 `agent`/`mode` normalization and field migration | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L134-L179) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L19-L63) | 134-179 / 19-63 |
| Either-or system prompt assembly and generic default `system.txt` | [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/model-request.ts#L113-L142) / [`system-prompt.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/system-prompt.ts#L5-L28) | 113-142 / 5-28 |
| Model-specific prompt optimization (skipped when `agent.system` is set) | [`packages/core/src/plugin/optimize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/optimize.ts#L22-L102) | 22-49, 86-102 |
| Context instruction layer and `<env>` environment block assembly | [`packages/core/src/session/context.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/context.ts#L233-L250) / [`builtins.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/instructions/builtins.ts#L32-L61) | 233-250 / 32-61 |
| `steps` limit enforcement and `MAX_STEPS_PROMPT` forced text wrap-up | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/llm.ts#L307-L326) / [`max-steps.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/max-steps.ts#L1-L16) | 307-326 / 1-16 |
| `subagent` background execution, `<background-result>`, and `Available subagents:` | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/subagent.ts#L19-L57) | 19-57, 211-235 |
| TUI Agent switching, child session navigation, and `@` autocomplete filtering | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L140-L179) / [`autocomplete.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/autocomplete.tsx#L416-L434) | 140-143, 177-179, 251-254 / 416-434 |
| `opencode debug agents` command implementation | [`packages/cli/src/commands/handlers/debug/agents.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/agents.ts#L10-L25) | 10-25 |

**Key Constants**:
- `defaultID = ID.make("build")` (`packages/core/src/agent.ts:13`): Default primary Agent when `default_agent` is not set
- `nativeKeys = ["permissions", "request", "system", "disabled"]` (`packages/core/src/config/plugin/agent.ts:34`): The 4 exclusive keys that route a Markdown Agent to the native v2 parser
- `sourceDirectories = ["agent", "agents", "mode", "modes"]` (`packages/core/src/config/plugin/agent.ts:27`): Subdirectories automatically scanned for Markdown Agents

**Key Functions**:
- `selectedDefault()` (`packages/core/src/agent.ts:55-64`): Resolves the default primary Agent in the order `default_agent` → `build` → first eligible Agent
- `decode()` (`packages/core/src/config/plugin/agent.ts:147-195`): Determines whether a Markdown Agent takes the native v2 path or the v1 compatibility migration path
- `SessionModelRequest.baseTranscript()` (`packages/core/src/session/model-request.ts:113-142`): Assembles `agent.system` (or default `system.txt`) together with the context instruction layer

</details>
