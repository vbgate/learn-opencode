---
title: "5.2d Agent Advanced: ACI & Debugging | OpenCode Tutorial"
subtitle: "Tool Interface Design, Request Parameters, and Debugging"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.2d"
duration: "20 minutes"
practice: "20 minutes"
level: "Advanced"
description: "Master OpenCode v2.5.1 advanced Agents: ACI tool design, structured prompts, request.body vs model variants, nested agent IDs, and opencode debug workflows."
tags:
  - "Agent"
  - "ACI"
  - "Debugging"
prerequisite:
  - "5.2a Agent Quick Start"
  - "5.2c Agent Permissions & Security"
---

# 5.2d Agent Advanced Techniques

> Tool interface design, prompt engineering, request parameters, and debugging workflows. This lesson is aligned with the OpenCode `v2.5.1` source code, with legacy v1 field syntax called out separately.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/02d-agent-advanced-notes.mini.webp" alt="Agent Advanced Techniques Study Notes" data-zoom-src="/images/5-advanced/02d-agent-advanced-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Design tool interfaces (ACI) that make it harder for models to make mistakes
- Write structured Agent prompts with built-in self-checklists
- Distinguish which config layer actually sends request parameters to the model
- Troubleshoot Agent issues using `opencode debug agents`, `opencode debug config`, and logs

---

## Tool Interface Design (ACI)

> "Think about how much effort goes into human-computer interfaces (HCI), and plan to invest just as much effort in creating good agent-computer interfaces (ACI)." — Anthropic

ACI (Agent-Computer Interface) is the interface through which an Agent interacts with its tools. A well-designed ACI lets an Agent work reliably and efficiently; a poorly designed one causes repeated errors.

### Core Principles

#### 1. Give the Model Room to Think

Avoid output formats that back the LLM into a corner.

````markdown
<!-- ❌ Bad: requires knowing exact line numbers before writing -->
Please output:
- Lines 1-5: Import statements
- Lines 6-20: Function definitions
- ...

<!-- ✅ Good: natural language structure -->
Organize the code in this order:
1. Import statements
2. Constant definitions
3. Function definitions
4. Main logic
````

#### 2. Keep Formats Close to Natural Language

Models generate formats they have seen extensively on the internet far more reliably.

````markdown
<!-- ❌ Bad: requires error-prone JSON string escaping -->
Output format: {"code": "function foo() {\n  return \"bar\";\n}"}

<!-- ✅ Good: Markdown code blocks (seen countless times in training) -->
Output format:
```javascript
function foo() {
  return "bar";
}
```
````

#### 3. Write Descriptions Like Great Docstrings

A tool description should cover:
- **Purpose**: What the tool does
- **Usage examples**: Typical ways to call it
- **Edge cases**: When *not* to use it
- **Input format**: Expected parameter shapes and constraints

### Anthropic's Real-World Lesson

> "While building our agent for SWE-bench, we actually spent more time optimizing our tools than the overall prompt."

They noticed that models kept making mistakes with relative paths after the Agent navigated out of the root directory. Switching the tool to require **absolute paths** eliminated the errors completely.

**Takeaway**: If an Agent repeatedly trips over a specific tool, look at the tool interface before tweaking the prompt.

---

## Prompt Engineering

<AdInArticle />

### Understand How `system` Works in v2.5.1

In v2.5.1, the Markdown body of an Agent file becomes its `system` prompt. In source code, `decode()` passes `markdown.content` directly as `system`, rather than appending it to the built-in system prompt.

This distinction matters: once an Agent defines `system`, OpenCode's built-in default system prompt is no longer used—it is either-or. Project instructions (`AGENTS.md`, etc.) are still appended afterward.

When you write a custom `system` prompt, be sure to specify the role, workflow, constraints, and output format in full instead of relying on the built-in prompt to fill in the gaps.

### System Prompt Structure

A solid Agent prompt typically includes:

```markdown
---
description: Brief summary explaining when to use this Agent
mode: subagent
steps: 30
---

# Role
Who you are and what you specialize in.

# Workflow
1. Step one
2. Step two
3. ...

# Constraints
- What not to do
- When to stop

# Output Format
- How to structure the response
- Which sections to include

# Self-Check (Optional)
Questions to verify before finishing.
```

Use only native v2 keys in frontmatter (`description`, `mode`, `model`, `steps`, `permissions`, `hidden`, `color`, etc.). See "Field Quick Reference" below for why legacy keys should not be mixed in.

### Complete Example

````markdown
<!-- .opencode/agents/audit/security.md -->
---
description: Security auditor specializing in OWASP Top 10 vulnerability detection, read-only
mode: subagent
steps: 30
permissions:
  - action: edit
    resource: "*"
    effect: deny
  - action: shell
    resource: "*"
    effect: deny
---

# Role

You are a security auditor focused on identifying security vulnerabilities in web applications.

Primary areas of inspection:
- SQL injection
- XSS (Cross-Site Scripting)
- CSRF (Cross-Site Request Forgery)
- Authentication and authorization flaws
- Sensitive data exposure
- Dependency vulnerabilities

# Workflow

## 1. Information Gathering
- Understand the project's tech stack
- Identify entry points (APIs, forms, URL parameters)
- Review authentication mechanisms

## 2. Vulnerability Scanning
Audit systematically against the OWASP Top 10:
1. Injection
2. Broken Authentication
3. Sensitive Data Exposure
4. XML External Entities (XXE)
5. Broken Access Control
6. Security Misconfiguration
7. Cross-Site Scripting (XSS)
8. Insecure Deserialization
9. Using Components with Known Vulnerabilities
10. Insufficient Logging & Monitoring

## 3. Verify Findings
- Confirm each vulnerability is genuinely exploitable
- Assess severity and impact
- Filter out false positives

# Output Format

For each finding:

## [Severity] Issue Title

**Location**: path/to/file:line

**Description**: What the vulnerability is

**Impact**: Potential consequences if exploited

**Remediation**: How to fix it, with code snippets where helpful

**Reference**: Relevant CWE/CVE identifiers

# Constraints

- Do not modify any code (`edit` and `shell` are already denied at the permission layer)
- Report critical vulnerabilities immediately instead of waiting until the full scan finishes

# Self-Check

Before finishing, verify:
1. Were all entry points inspected?
2. Was every finding verified?
3. Are the remediation steps actionable?
````

### Reflection Mechanism

Adding an explicit self-check step at the end of a prompt measurably improves output accuracy:

```markdown
# Pre-Completion Self-Check

Before submitting your final response, ask yourself:
1. Did I fully understand the user's requirements?
2. Is my solution complete?
3. Did I miss any edge cases?
4. If I were the user, would I be satisfied with this result?
```

---

## Field Quick Reference: Migrating Legacy Syntax

Many Agent tutorials online still use v1 field names. In v2.5.1, the top-level key is plural (`agents`) and several inner fields have been renamed:

| Legacy v1 Syntax (Deprecated) | Native v2.5.1 Syntax | Notes |
| --- | --- | --- |
| Top-level `"agent": {...}` | Top-level `"agents": {...}` | Pluralized key name |
| `"prompt": "..."` | `"system": "..."` | Written directly as the body in Markdown files |
| `"permission": { "edit": "deny" }` | `"permissions": [{ "action": "edit", "resource": "*", "effect": "deny" }]` | Ordered rule array |
| `"tools": { "edit": false }` | Same as above, inside `permissions` | Boolean toggle map removed |
| `"disable": true` | `"disabled": true` | Can also disable built-in Agents |
| `"maxSteps": 20` | `"steps": 20` | |
| `"temperature"`, `"top_p"`, `"options"` | `"request": { "body": {...} }` | See next section for whether it takes effect |
| `model` plus a separate `variant` | `"model": "provider/model#variant"` | Variant merged into the model reference |

Two important behaviors to keep in mind:

- **Legacy keys in `opencode.json` are still auto-migrated**: `ConfigNormalize.normalize()` converts `agent`, `prompt`, `permission`, `disable`, and similar keys into v2 structures—mapping `bash` to `shell` and `task` to `subagent`. However, v1 fields are officially deprecated, so migrate them sooner rather than later.
- **Markdown files branch on "v2-exclusive keys"**: If frontmatter contains any one of `permissions`, `request`, `system`, or `disabled`, the entire file is parsed through the native v2 path, and any legacy `temperature`, `permission`, or `tools` keys alongside it are silently ignored (leaving only a warning in the log). Conversely, legacy fields trigger v1 compatibility migration only when none of those four keys are present. See [5.2a Agent Quick Start](/en/5-advanced/02a-agent-quickstart) for details.

---

## Request Parameters: `request.body`, `request.headers`, and Model Variants

This is the easiest area to trip over, because **which layer** you place a parameter on determines whether it is actually sent to the model. Here are the three layers side by side:

| Layer | Where It's Configured | Sent with Model Requests in v2.5.1? |
| --- | --- | --- |
| Agent | `agents.<id>.request.headers`, `request.body` | Preserved in the Agent definition only—not sent |
| Provider, model, variant | `headers`, `body`, `settings` under `providers.<id>` | Sent |
| Model selection | `model: "provider/model#variant"` | Active |

### Agent-Level Syntax: `request`

The v2.5.1 Agent schema does include a `request` block with `headers` and `body`:

```jsonc
{
  "agents": {
    "reviewer": {
      "description": "Read-only code reviewer",
      "mode": "subagent",
      "model": "anthropic/claude-sonnet-5-5#high",
      "request": {
        "headers": { "x-agent": "reviewer" },
        "body": { "temperature": 0.1 }
      }
    }
  }
}
```

This passes validation without errors, and `opencode debug agents` shows those values preserved on the Agent definition.

### Bottom Line: Agent-Level `request` Is Not Yet Sent in v2.5.1

In the v2.5.1 source code, `agent.request` is only touched during config loading: `ConfigAgentPlugin` merges `request.headers` and `request.body` into the Agent object (`config/plugin/agent.ts`, lines 91-94). When model requests are actually built in `SessionModelRequest.prepare()` (`session/model-request.ts`, lines 498-534), `agent.request` is never read.

The official `agents.mdx` documentation for the same tag states this plainly: *The V2 session runner preserves these values but does not yet send them with model requests.*

Putting `temperature` inside an Agent's `request.body` therefore has **no effect** in v2.5.1. This differs from v1's behavior of passing unknown Agent fields through to the provider, so watch out when migrating from v1.

### Where Parameters Actually Take Effect: Provider, Model, and Variant

In v2.5.1, active request parameters live under `providers` and overlay across three tiers: Provider first, then model, then the selected variant last. Nested objects deep-merge, while scalars and arrays are overridden by the later tier.

Here is the example from the official migration guide: DeepSeek only applies `temperature` when thinking is disabled, so you define a variant that disables thinking and sets the temperature together:

```jsonc
{
  "providers": {
    "opencode": {
      "models": {
        "deepseek-v4.1-flash": {
          "variants": [{ "id": "review", "body": { "thinking": { "type": "disabled" }, "temperature": 0.2 } }]
        }
      }
    }
  },
  "agents": {
    "reviewer": { "model": "opencode/deepseek-v4.1-flash#review" }
  }
}
```

Fields inside `body` are merged verbatim into the JSON request sent to the provider; `settings` holds provider-package options (such as `baseURL`, `reasoningEffort`, or `textVerbosity`); `headers` adds custom HTTP headers. All three can be configured at the Provider, model, or variant level.

Follow the same pattern for reasoning effort—prefer variants. Models with reasoning tiers in the built-in catalog already ship with variants (such as `anthropic/claude-sonnet-5-5#high`), and you can define custom ones as well:

```jsonc
{
  "providers": {
    "openai": {
      "models": {
        "gpt-6.1-sol": {
          "settings": { "reasoningEffort": "medium" },
          "variants": [
            { "id": "fast", "settings": { "reasoningEffort": "low" } },
            { "id": "deep", "settings": { "reasoningEffort": "high", "reasoningSummary": "auto" } }
          ]
        }
      }
    }
  }
}
```

Your Agent can then select it via `"model": "openai/gpt-6.1-sol#deep"`. Typos in variant IDs are not silently ignored—OpenCode raises a `"Variant unavailable"` error. For more on variants, see [5.21 Thinking Depth Configuration](/en/5-advanced/21-thinking-depth).

::: warning Not Every Model Accepts `temperature`
The v2.5.1 built-in model catalog marks whether each model supports `temperature`. For example, `anthropic/claude-sonnet-5-5` is marked as not supporting it, so forcing `temperature` into the request body will likely trigger a provider error. When in doubt, omit it.
:::

---

## Advanced Configuration Techniques

### Nested Subdirectory Agents

You can organize Markdown Agents in nested subdirectories:

```text
.opencode/agents/
├── review/
│   ├── security.md       → ID: review/security
│   └── performance.md    → ID: review/performance
├── docs/
│   └── api.md            → ID: docs/api
└── translator.md         → ID: translator
```

How v2.5.1 derives Agent IDs (`decode()` in `config/plugin/agent.ts`):

1. Scans `{agent,agents}/**/*.md`. Both `agent/` and `agents/` are recognized; plural `agents/` is recommended.
2. Takes the file path relative to `.opencode`, strips the leading `agent/` or `agents/` prefix and the trailing `.md` extension, and uses the remaining path as the Agent ID.
3. If frontmatter specifies a string `name`, that value overrides the path-derived ID.

Invoke nested Agents using their path ID:

```text
@review/security Please audit this code
```

::: tip 💡 Watch Out for Merge Mismatches When Setting `name`
When overriding a Markdown Agent via `agents.<id>` in `opencode.json`, `<id>` must match its **final** ID. If `review/security.md` sets `name: security`, then `opencode.json` must use `"agents": { "security": {...} }`—using `review/security` will not match.

Recommendation: omit `name` for nested Agents so the ID retains its directory prefix, keeping Agents neatly grouped and free of naming collisions.
:::

### MCP Tool Wildcard Control

Deny all tools from an MCP server while prompting for confirmation on one specific tool:

```jsonc
{
  "agents": {
    "safe-agent": {
      "description": "Read-only access; no modifications allowed",
      "permissions": [
        { "action": "mymcp_*", "resource": "*", "effect": "deny" },
        { "action": "mymcp_postgres_query", "resource": "*", "effect": "ask" }
      ]
    }
  }
}
```

Permission evaluation uses **last match wins**, so place the broad `mymcp_*` rule first and narrower exceptions afterward.

Action names follow the format `<server>_<tool>`. Both segments keep only letters, digits, underscores, and hyphens; all other characters are replaced with `_`. Accordingly, a server named `mcp-atlassian` matches `mcp-atlassian_*`, while `my.mcp` becomes `my_mcp_*`. Wildcards work in action names as well.

See [5.2c Agent Permissions & Security](/en/5-advanced/02c-agent-permissions) for the complete permission rule reference.

### Tuning the `steps` Parameter

```yaml
---
steps: 50  # Maximum iteration steps (positive integer)
---
```

| Setting | Behavior |
| --- | --- |
| Unset | Unlimited steps until the model finishes on its own |
| Positive integer | Disables tools on the final step and forces a text wrap-up |

When the cap is reached, OpenCode appends a prompt instructing the model to state that the maximum step limit has been hit, summarize completed work, and list remaining tasks. Sending a new user message resets the step counter back to 1.

**Recommended ranges**:
- Simple tasks: 10–20 steps
- Medium tasks: 30–50 steps
- Complex tasks: 50–100 steps
- Unlimited: Tasks that must run to thorough completion

### Customizing `color`

```yaml
---
color: "#FF5733"  # 6-digit hex color
---
```

Assigns a distinct color in the UI so you can tell at a glance which Agent is active.

In v2.5.1, only 6-digit `#RRGGBB` hex colors are accepted. Legacy v1 theme color names (`primary`, `success`, etc.) are ignored without causing the Agent to fail loading.

### Hiding Agents with `hidden`

```yaml
---
hidden: true  # Hide from the Agent switcher and @ menu
---
```

Common use cases:
- Internal utility Agents not intended for direct user invocation
- Subagents invoked only by other Agents that you want to keep out of the `@` menu
- System-level Agents

In v2.5.1, `hidden` applies to **all `mode` values**—the built-in `compaction`, `title`, and `summary` Agents are all `mode: primary` with `hidden: true`. Note that `hidden` only controls visibility, not capability; use `permissions` to restrict what an Agent can do.

### Disabling Agents with `disabled`

```jsonc
{
  "agents": {
    "plan": { "disabled": true }
  }
}
```

Setting `disabled: true` removes the Agent from the registry entirely, including built-in Agents. That snippet is how you disable Plan mode in v2.5.1.

### Overriding Path-Derived IDs with `name`

```yaml
---
name: my-custom-name  # Overrides the ID derived from the file path
description: ...
---
```

`name` only works in Markdown frontmatter. Inside `opencode.json`, the key under `agents` *is* the ID, so adding `name` inside an entry has no effect: legacy `agent` configs emit an `"unsupported"` diagnostic, while native `agents` entries ignore it silently.

---

## Agent Debugging Techniques

### 1. `opencode debug agents`: See Which Agents Actually Loaded at Runtime

```bash
opencode debug agents
```

This waits for plugins to finish loading, then outputs every Agent available in the current directory as a JSON array sorted alphabetically (abbreviated example):

```json
[
  {
    "id": "build",
    "name": "Build",
    "request": { "settings": {}, "headers": {}, "body": {} },
    "description": "The default agent. Executes tools based on configured permissions.",
    "mode": "primary",
    "hidden": false,
    "permissions": ["... omitted ..."]
  },
  {
    "id": "review/security",
    "name": "review/security",
    "request": { "settings": {}, "headers": {}, "body": {} },
    "system": "You are a security auditor...",
    "mode": "subagent",
    "hidden": false,
    "permissions": ["... omitted ..."]
  }
]
```

**What to look for**: Your custom Agent appears in the array with the expected `mode`, `hidden`, and `steps` values. If it is missing, the file failed to load—check the logs next.

### 2. `opencode debug config`: Trace Where Configuration Comes From

```bash
opencode debug config
```

Outputs a JSON array where each element represents a configuration source with `type`, `path`, and `info`. Sensitive values like API keys and headers are redacted to `***`, making the output safe to share in bug reports.

Common uses:
- Agent didn't take effect: see which file defines it and whether a higher-priority source overrode it
- Unexpected permissions: inspect top-level `permissions` alongside `agents.<id>.permissions`

For the full config precedence order, see [5.1a Configuration Basics](/en/5-advanced/01a-config-basics).

### 3. Check the Logs: `opencode debug paths log`

```bash
# Print the log directory path
opencode debug paths log

# Example output:
# /home/me/.local/share/opencode/log

# Follow the log file live (opencode.log)
tail -f "$(opencode debug paths log)/opencode.log"
```

Installed releases write to `opencode.log`; builds run directly from source (channel `local`) write to `opencode-local.log`.

Three keywords worth grepping for:

| Search Term | Meaning |
| --- | --- |
| `agent file skipped` | Markdown Agent frontmatter failed to parse; the entire file was skipped |
| `ignored unsupported agent fields` | A native v2 Markdown file contained mixed-in legacy fields that were ignored |
| `configuration normalization diagnostic` | Diagnostics emitted during config normalization showing which legacy keys were skipped |

For the third entry, only `invalid` and `removed` diagnostics appear at the default log level; `unsupported` and `conflict` are logged at `DEBUG`. To see them, start the **server** with `OPENCODE_LOG_LEVEL=DEBUG`—for example, reproducing with an isolated server via `opencode --standalone`.

### 4. Inspect Actual Conversations

In v2.5.1, sessions are stored in SQLite rather than v1's `messages.json` files. Use the CLI to inspect and export them:

```bash
# List sessions for the current project (newest first)
opencode session list --max-count 10

# Export a session's complete messages as JSON
opencode session export <session-id>

# Redact sensitive data before sharing with others
opencode session export <session-id> --sanitize
```

To locate the SQLite database file itself, run `opencode debug paths db`.

### 5. Simplify and Isolate

When an Agent misbehaves:

1. Create a **minimal version** of the prompt
2. Reintroduce complexity one piece at a time
3. Pinpoint the exact instruction causing the issue

```markdown
<!-- Minimal test Agent -->
---
description: Test Agent
mode: subagent
---

You are a test assistant. Answer the user's question.
```

### 6. Debug with a Low `steps` Cap

Set a small `steps` value to observe the Agent's opening moves without letting it run away:

```yaml
---
steps: 5  # Wrap up after 5 steps
---
```

### 7. Verify Model Capabilities

Capabilities vary significantly across models. When an Agent underperforms, test it with a different model first:

| Task Type | Model Selection Guidance |
| --- | --- |
| Complex reasoning, architecture design | Use a flagship model with a high reasoning tier, e.g. with `#high` variant |
| Heavy file I/O, everyday coding | Use a fast mid-tier model |
| Titles, summaries, simple Q&A | Use a small, fast model |

List available models with `opencode models`. Remember that a primary Agent's `model` field is only a preference: if you have already selected a model manually in the session, switching primary Agents will not override it—use `/models` to switch instead.

---

## Extended Troubleshooting Guide

| Symptom | Cause | Solution |
| --- | --- | --- |
| Agent ignores instructions | Prompt is too long or vague | Trim to core rules and use a structured layout |
| Agent loops spawning subagents | No stopping condition | Set `steps`, or restrict `subagent` permissions to specific Agents |
| `temperature` in Agent-level `request.body` has no effect | Preserved but not sent in v2.5.1 | Move it to `body` under a Provider, model, or variant and select via `#variant` |
| Setting `temperature` triggers a model error | The model doesn't support `temperature` | Remove `temperature` or switch to a model that supports it |
| Markdown Agent didn't load at all | YAML frontmatter failed to parse | Search logs for `agent file skipped` and fix the YAML |
| `permissions` works, but `temperature` is dropped | File contains a v2-exclusive key, so legacy keys are ignored | Use v2 fields exclusively; search logs for `ignored unsupported agent fields` |
| Nested directory Agent not found | ID is the path relative to `.opencode`, or overridden by `name` | Use `/` separators like `review/security`; verify exact IDs with `opencode debug agents` |
| MCP tool permission doesn't match | Action name typo | Use `<server>_<tool>`, turning `.` into `_` while keeping `-` |
| `description` doesn't help routing | Too generic | Explicitly state **when** to use this Agent |
| Wrong Agent selected automatically | Descriptions overlap too much | Give each Agent a clearly distinct scope |
| Agent still shows up with `hidden: true` | Config didn't load, or changes weren't reloaded | Run `opencode reload` and inspect the `hidden` field via `opencode debug agents` |
| Hits `steps` cap before finishing | Limit is too low | Increase `steps` or tighten the prompt; a new message resets the step counter |
| Legacy JSON fields "seem to still work" | Auto-migration is still active in v2.5.1 | Migrate to native `agents`, `system`, and `permissions` syntax soon |

---

## Advanced Use Cases

### Automated Code Review Bot

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "pr-reviewer": {
      "description": "Automated PR review bot, read-only inspection of code changes",
      "mode": "primary",
      "model": "anthropic/claude-sonnet-5-5#high",
      "steps": 100,
      "system": "{file:./prompts/pr-reviewer.md}",
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "git log *", "effect": "allow" },
        { "action": "shell", "resource": "git diff *", "effect": "allow" },
        { "action": "shell", "resource": "git show *", "effect": "allow" },
        { "action": "shell", "resource": "npm test", "effect": "allow" },
        { "action": "subagent", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "security-auditor", "effect": "allow" },
        { "action": "subagent", "resource": "performance-checker", "effect": "allow" },
        { "action": "subagent", "resource": "style-checker", "effect": "allow" }
      ]
    }
  }
}
```

Two details to note:

- `{file:./prompts/pr-reviewer.md}` inside `system` substitutes the file contents as plain text, resolved relative to the config file's directory. Do not include YAML frontmatter in that referenced file.
- This Agent cannot edit files, can only run the four allowlisted shell commands, and can only dispatch the three allowlisted subagents. To grant additional access, append rules at the end rather than removing the leading `deny` rules.

### Multi-Model Collaboration

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "planner": {
      "description": "Planner: analyze requirements and draft an implementation plan",
      "mode": "primary",
      "model": "anthropic/claude-sonnet-5-5#high",
      "steps": 20
    },
    "executor": {
      "description": "Executor: implement the code changes",
      "mode": "primary",
      "model": "anthropic/claude-sonnet-5-5",
      "steps": 100
    },
    "reviewer": {
      "description": "Reviewer: inspect code quality, read-only",
      "mode": "subagent",
      "model": "anthropic/claude-haiku-4-5",
      "permissions": [{ "action": "edit", "resource": "*", "effect": "deny" }]
    }
  }
}
```

How to use this setup:

1. Press <kbd>Shift</kbd>+<kbd>Tab</kbd> or run `/agents` to switch to `planner` and draft the plan
2. Switch to `executor` to implement the changes
3. Type `@reviewer` to run a code review

Step 3 works because the `@` menu lists only Agents whose `mode` is not `primary` and whose `hidden` flag is false—matching `reviewer` cleanly. Splitting the workflow across three focused Agents also makes it much easier to pinpoint where things went wrong.

---

## Lesson Summary

You learned:

1. **ACI design principles**: Give the model room to think, use natural formats, and write docstring-quality descriptions
2. **Prompt engineering**: Structure prompts clearly with self-checks; remember that `system` replaces the built-in default prompt
3. **Request parameters**: Agent-level `request` is preserved but not sent in v2.5.1—configure active parameters on Providers, models, and variants
4. **Advanced configuration**: Nested directory IDs, MCP tool wildcards, `steps`, `hidden`, and `disabled`
5. **Debugging workflows**: `opencode debug agents`, `opencode debug config`, log inspection, and session export

---

## Further Reading

- [Anthropic: Building Effective Agents](https://www.anthropic.com/engineering/building-effective-agents)
- [OpenCode Official Docs: Agents](https://opencode.ai/docs/agents)
- [OpenCode Official Docs: Models (Variants & Request Parameters)](https://opencode.ai/docs/models)
- On this site: [CLI Command Reference](/en/appendix/cli), [5.22 Debugging & Diagnostics](/en/5-advanced/22-debugging)

---

## Agent System Complete

Congratulations—you have completed the full Agent module:

| Lesson | Topic |
| --- | --- |
| [5.2a Agent Quick Start](/en/5-advanced/02a-agent-quickstart) | Build your first custom Agent |
| [5.2b Agent Design Patterns](/en/5-advanced/02b-agent-patterns) | Five Workflow patterns |
| [5.2c Agent Permissions & Security](/en/5-advanced/02c-agent-permissions) | Fine-grained permission control |
| **5.2d Agent Advanced Techniques** (This lesson) | ACI, request parameters, and debugging |

---

## Next Lesson Preview

> Agents can invoke Skills to load specialized domain knowledge on demand. Next, we'll explore the Skill system.

**Next Lesson**: [5.3a Skill Basics](/en/5-advanced/03a-skills-basics)

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Feature | File Path | Lines |
| --- | --- | --- |
| Agent config schema (`model`, `request`, `system`, `steps`, `disabled`, `permissions`) and `color` regex | [`packages/schema/src/config/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/agent.ts#L9-L26) | 9-26 |
| Model selection syntax: `"provider/model#variant"` and `{ providerID, model, variant }` | [`packages/schema/src/config/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/model.ts#L12-L39) | 12-39 |
| `request` schema (`headers` / `body`) | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L20-L37) | 20-37 |
| Model config `settings` / `headers` / `body` and `variants` array | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L75-L111) | 75-111 |
| Markdown Agent discovery directories and v1/v2 routing keys `nativeKeys` | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L22-L34) | 22-34 |
| Agent field merging, storing `request` on Agent definitions, and appending permission rules | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L63-L107) | 63-107 |
| Removing Agents via `disabled` | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L77-L80) | 77-80 |
| Nested directory ID derivation, `name` override, and ignored-legacy-field warnings | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L147-L195) | 147-195 |
| Migrating top-level `agent` to `agents` and `name` field diagnostic | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L134-L179) / [`normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L669-L676) | 134-179, 669-676 |
| Legacy field migration: `prompt` → `system`, `disable` → `disabled`, `temperature`/`top_p`/`options` → `request.body` | [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L28-L63) | 28-63 |
| `{env:VAR}` and `{file:path}` text substitution | [`packages/core/src/config/variable.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/variable.ts#L27-L96) | 27-96 |
| Overlaying `settings` / `headers` / `body` across Provider, model, and variant | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/provider.ts#L195-L290) | 195-290 |
| `mergeOverlay` deep merge and `mergeHeaders` | [`packages/core/src/aisdk-native.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/aisdk-native.ts#L28-L66) | 28-66 |
| Variant overlay, unknown-variant error, and passing `headers` / `body` to provider packages | [`packages/core/src/model-resolver.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model-resolver.ts#L163-L191) / [`model-resolver.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model-resolver.ts#L328-L349) | 163-191, 328-349 |
| Merging `http.body` into request JSON | [`packages/ai/src/route/transport/http.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/route/transport/http.ts#L19-L27) | 19-27 |
| Generation rules for built-in reasoning variants | [`packages/core/src/variant.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/variant.ts#L30-L68) | 30-68 |
| `textVerbosity` reading model or variant `settings` | [`packages/core/src/plugin/verbosity.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/verbosity.ts#L30-L37) | 30-37 |
| Either-or selection between `system` and the default system prompt | [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/model-request.ts#L113-L142) | 113-142 |
| Session request assembly (does not read `agent.request`) | [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/model-request.ts#L492-L534) | 492-534 |
| `steps` counter initialization and limit handling | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/llm.ts#L307-L329) / [`llm.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/llm.ts#L95-L95) | 307-329, 95 |
| Wrap-up prompt appended when reaching the step limit | [`packages/core/src/session/runner/max-steps.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/max-steps.ts#L1-L16) | 1-16 |
| Eligible Agent selection (`mode` and `hidden`) | [`packages/core/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/agent.ts#L53-L64) | 53-64 |
| `@` menu filtering to non-`primary`, non-`hidden` Agents | [`packages/tui/src/component/prompt/autocomplete.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/autocomplete.tsx#L416-L434) | 416-434 |
| Built-in hidden Agents `compaction`, `title`, and `summary` | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/agent.ts#L96-L116) | 96-116 |
| MCP tool permission action name `<server>_<tool>` and pre-call permission check | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L28-L30) / [`tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L103-L111) / [`tool/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/runtime.ts#L377-L382) | 28-30, 103-111 / 377-382 |
| Wildcard matching on permission action names | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission/policy.ts#L64-L67) | 64-67 |
| Filtering criteria for callable Agents in the `subagent` tool | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/subagent.ts#L217-L224) | 217-224 |
| `opencode debug agents` implementation | [`packages/cli/src/commands/handlers/debug/agents.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/agents.ts#L10-L25) | 10-25 |
| `opencode debug config` implementation and sensitive value redaction | [`packages/cli/src/commands/handlers/debug/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/config.ts#L10-L18) / [`debug/redact.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/redact.ts#L1-L20) | 10-18 / 1-20 |
| `opencode debug paths` command definition and handler | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L165-L186) / [`debug/paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) | 165-186 / 8-23 |
| Log directory and `opencode.log` filename | [`packages/util/src/global.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/global.ts#L15-L27) / [`observability/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability/logging.ts#L59-L62) | 15-27 / 59-62 |
| Config normalization diagnostic logging and log levels | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L162-L195) | 162-195 |
| `opencode session list` / `export` command definitions and handlers | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L472-L521) / [`session/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/list.ts#L10-L47) / [`session/export.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/export.ts#L69-L74) | 472-521 / 10-47 / 69-74 |
| TUI slash commands `/models`, `/agents`, and `Shift+Tab` Agent switching | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L931-L985) / [`config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L177-L179) | 931-985 / 177-179 |
| Official docs (same tag): current status of Agent `request` | [`services/site/src/docs/content/agents.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/agents.mdx#L328-L350) | 328-350 |
| Official docs (same tag): v1-to-v2 Agent migration and variant examples | [`services/site/src/docs/content/migrate-v1.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/migrate-v1.mdx#L143-L203) | 143-203 |
| Official docs (same tag): variants and Provider/model `body` options | [`services/site/src/docs/content/models.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/models.mdx#L81-L200) | 81-200 |

**Key Constants**:
- `nativeKeys = ["permissions", "request", "system", "disabled"]` (`core/src/config/plugin/agent.ts`): Presence of any one routes a Markdown Agent to native v2 parsing
- `legacySources` (`core/src/config/plugin/agent.ts`): `{agent,agents}/**/*.md`, plus `{mode,modes}/*.md` which force `mode: "primary"`
- `Color = /^#[0-9a-fA-F]{6}$/` (`schema/config/agent.ts`): Agent colors accept 6-digit hex values only
- `MAX_STEPS_PROMPT` (`core/src/session/runner/max-steps.ts`): Wrap-up prompt appended when the step limit is reached

**Key Functions**:
- `decode()` in `ConfigAgentPlugin`: Derives the Agent ID and decides between native v2 parsing and v1 compatibility migration
- `ConfigMigrateV1.migrateAgent()`: Converts v1 Agent fields into v2 structures
- `Provider.mergeOverlay()`: Deep-merges `settings` and `body` across Provider, model, and variant tiers
- `ModelResolver.withVariant()`: Applies the selected variant's overlay to a model and throws if the variant does not exist
- `McpTool.name()`: Constructs the sanitized `<server>_<tool>` permission action name for MCP tools

</details>
