---
title: "5.2b Agent Design Patterns & Workflows | OpenCode Tutorial"
subtitle: "Industry Best Practices and Real-World Case Studies"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.2b"
duration: "25 minutes"
practice: "30 minutes"
level: "Advanced"
description: "Master OpenCode v2.6.3 Agent design patterns: five Workflow patterns, multi-Agent orchestration, two case studies, and two-level subagent nesting by default."
tags:
  - "Agent"
  - "Design Patterns"
  - "Best Practices"
  - "subagent"
prerequisite:
  - "5.2a Agent Quick Start"
---

# 5.2b Agent Design Patterns

> Sources: Anthropic's *Building Effective Agents* and Lilian Weng's *LLM Powered Autonomous Agents*. All configurations in this lesson are aligned with the OpenCode `v2.6.3` source code.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/02b-agent-patterns-notes.mini.webp" alt="Agent Design Patterns Study Notes" data-zoom-src="/images/5-advanced/02b-agent-patterns-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Choose between a Workflow and an Agent architecture based on task characteristics
- Implement five classic Workflow patterns using native OpenCode `v2.6.3` syntax
- Design controllable multi-Agent collaboration pipelines (including `subagent` allowlists and `experimental.subagent_depth` nesting limits, two levels by default)
- Keep an eye on subagent spend and the Prompt Cache hit rate in the TUI
- Avoid common pitfalls such as over-engineering, infinite loops, overly permissive rules, and mixing legacy and native config syntax

---

## Core Principles

After working with dozens of engineering teams to build production Agents, Anthropic distilled three core principles:

### 1. Keep It Simple

> "The most successful implementations use simple, composable patterns rather than complex frameworks."

**In practice**:
- If a single Agent can handle the job, don't split it into multiple Agents
- If a fixed workflow works, don't introduce dynamic routing
- If a clear prompt solves it, don't pile on extra tools

### 2. Transparency First

> "Explicitly show the Agent's planning steps."

**In practice**:
- Make the Agent's reasoning and intermediate conclusions visible
- Define clear input and output contracts for every stage
- Let users see at a glance which stage is currently executing

### 3. Carefully Design Tool Interfaces (ACI)

<AdInArticle />

> "Invest as much effort in designing the Agent-Computer Interface (ACI) as you would in Human-Computer Interface (HCI)."

**In practice**:
- Write tool and subagent `description` fields like crisp docstrings for a new teammate
- Spell out applicable scenarios, input boundaries, and negative examples
- Avoid forcing the model to count exact line numbers or hand-craft complex nested escaping

---

## Workflow vs. Agent: How to Choose

| Type | Characteristics | Best Fit | OpenCode Implementation |
| --- | --- | --- | --- |
| **Workflow** | Predefined paths, fixed steps | Predictable tasks with clear structure | Skill, Command |
| **Agent** | Dynamic LLM decisions, autonomous exploration | Open-ended problems with unpredictable steps | Agent + `subagent` tool |

### Decision Flowchart

```text
Incoming task
    ↓
Are the steps fixed?
    ├─ Yes → Use a Workflow (Skill / Command)
    └─ No → How much autonomy is needed?
              ├─ Low → Constrained Agent (fine-grained steps + permissions)
              └─ High → Multi-stage orchestrated Agent (with subagent allowlists)
```

---

## Five Workflow Patterns

### Pattern 1: Prompt Chaining

**How it works**: Break a task into sequential stages where each stage's output feeds into the next.

**Best for**:
- Tasks that decompose cleanly into fixed subtasks
- Trading extra steps for higher accuracy

**Example**: Translation + Polishing + Formatting (`.opencode/agents/translator-chain.md`)

```markdown
---
description: Multi-step translation pipeline executing literal translation, polishing, terminology check, and formatting in sequence
mode: subagent
steps: 10
---

# Task Flow

Execute the steps below in order, completing each step before starting the next:

## Step 1: Literal Translation
Translate the source text sentence by sentence into Chinese, preserving the original meaning.

## Step 2: Idiomatic Polishing
Refine the literal translation into smooth, natural Chinese prose.

## Step 3: Technical Terminology Check
Verify technical term accuracy and retain original English terms where appropriate.

## Step 4: Formatting
Format the output cleanly in the target format (Markdown).

# Output Requirements
Show the intermediate output of each step, then present the final version.
```

---

### Pattern 2: Routing

**How it works**: Classify incoming requests by their characteristics and dispatch them to specialized downstream handlers.

**Best for**:
- Distinct problem categories that benefit from different tools, models, or prompts
- Tasks with clear classification boundaries

**Example**: Code Issue Classifier (`.opencode/agents/router.md`)

```markdown
---
description: Code issue router that dispatches problems to the appropriate specialist subagent by category
mode: primary
---

# Role
You are a code issue classification specialist responsible for routing requests to the right handler.

# Classification Rules

Analyze the user's code issue and classify it into one of these categories:

1. **Bug Fix** → Invoke `@bug-fixer`
   - Signals: runtime errors, broken behavior, failed assertions
2. **Performance Optimization** → Invoke `@performance-optimizer`
   - Signals: slow execution, high memory consumption
3. **Security Audit** → Invoke `@security-auditor`
   - Signals: authentication, data handling, untrusted external input
4. **Code Refactoring** → Invoke `@refactor-expert`
   - Signals: working code that needs structural cleanup
5. **New Feature Development** → Do not route; handle directly
   - Signals: implementing new functionality

# Output Format
State your classification rationale first, then invoke the target subagent via the `subagent` tool.
```

**Paired with a `subagent` Permission Allowlist** (`opencode.json`):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "router": {
      "description": "Code issue classification router",
      "mode": "primary",
      "permissions": [
        { "action": "subagent", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "bug-fixer", "effect": "allow" },
        { "action": "subagent", "resource": "performance-optimizer", "effect": "allow" },
        { "action": "subagent", "resource": "security-auditor", "effect": "allow" },
        { "action": "subagent", "resource": "refactor-expert", "effect": "allow" }
      ]
    }
  }
}
```

> **Tip**: Native v2 `permissions` arrays must use the action name **`subagent`** (replacing v1 `task`). Put `"resource": "*"` with `deny` first, then explicitly allow each target subagent afterward.

---

### Pattern 3: Parallelization

**How it works**: Run independent subtasks concurrently and aggregate their findings at the end.

**Two variants**:
- **Sectioning**: Split a large task into independent subtasks that run simultaneously
- **Voting**: Evaluate the same input from multiple perspectives to reduce false positives

**Best for**:
- Independent subtasks with no ordering dependencies
- Latency-sensitive work or reviews that benefit from multiple perspectives

**Example**: Parallel Code Quality Checker (`.opencode/agents/parallel-checker.md`)

```markdown
---
description: Parallel code quality checker that dispatches four specialist subagents simultaneously and aggregates scores
mode: primary
---

# Task
Run a multi-dimensional review on the provided code concurrently.

# Parallel Tasks

Issue all 4 `subagent` tool calls **in parallel** in the same turn (OpenCode runs them concurrently in isolated background child sessions and returns each result automatically as `<background-result kind="subagent">`):

1. `security-auditor` - Security vulnerability check
2. `performance-reviewer` - Performance analysis
3. `style-checker` - Code style check
4. `test-coverage-analyzer` - Test coverage analysis

# Aggregation Rules

Once all 4 background results arrive, compile a unified report:

## Composite Score
- Security: X/10
- Performance: X/10
- Code Style: X/10
- Test Coverage: X/10
- **Total**: X/40

## Issue Summary
List all findings sorted by severity.

## Priority Fix Recommendations
Highlight the top 3 issues to address first.
```

> **About Nesting Depth**: If `parallel-checker` is set to `mode: "primary"`, the main session spawning 4 subagents directly uses only 1 level of depth. If you want it to be a `subagent` itself (invoked by the primary Agent, then spawning 4 child subagents of its own), that uses 2 levels. Since `v2.6.3` the default depth is `2`, so neither form needs any extra configuration; only when you need to delegate to a third level do you have to raise `experimental.subagent_depth` in `opencode.json`.

---

### Pattern 4: Orchestrator-Workers

**How it works**: A central orchestrator dynamically analyzes the request, decides which subtasks are needed on the fly, and delegates them to specialist worker subagents.

**Best for**:
- Problems where required subtasks cannot be predetermined
- Complex investigations whose branches evolve based on intermediate findings

**Example**: Project Analysis Orchestrator (`.opencode/agents/project-orchestrator.md`)

```markdown
---
description: Project analysis orchestrator that dynamically dispatches specialist analysis subagents on demand
mode: primary
---

# Role
You are a project analysis orchestrator responsible for understanding user goals and coordinating a team of specialists.

# Available Specialists

Dispatch any of the following specialist subagents as needed:

- `@architecture-analyst` - Architecture review, for "How is this project structured?"
- `@dependency-auditor` - Dependency audit, for "Are there outdated or vulnerable packages?"
- `@security-auditor` - Security audit, for "Are there security vulnerabilities?"
- `@performance-profiler` - Performance analysis, for "Where are the likely bottlenecks?"
- `@docs-reviewer` - Documentation review, for "Is documentation complete?"
- `@test-analyzer` - Test analysis, for "Is test coverage adequate?"

# Workflow

1. **Understand the Goal**: Clarify what the user actually wants to solve
2. **Plan**: Decide which specialists are needed, which can run in parallel, and which must run sequentially
3. **Execute**: Dispatch the selected specialists via `subagent`
4. **Synthesize**: Combine and deduplicate all specialist findings
5. **Recommend**: Deliver prioritized, actionable next steps

# Principles
- Avoid over-analysis; invoke only the specialists genuinely needed
- Answer simple questions directly instead of forcing subagent calls
- Follow up with a second round of investigation when initial findings warrant it
```

---

### Pattern 5: Evaluator-Optimizer

**How it works**: One step produces or refines a solution while another evaluates it against explicit criteria, iterating until quality targets are met or the `steps` cap is reached.

**Best for**:
- Tasks with clear, verifiable evaluation criteria (such as test pass rates, algorithmic complexity, or lint rules)
- Scenarios where iterative refinement produces tangible gains

**Example**: Iterative Code Optimizer (`.opencode/agents/code-optimizer.md`)

```markdown
---
description: Iterative code optimizer that refactors code round by round against a scoring rubric with test verification
mode: subagent
steps: 15
---

# Role
You are a code optimization specialist who steadily improves code quality through verified iterations.

# Optimization Loop

Repeat the cycle below until quality targets are met or the step limit is reached:

## 1. Analysis Phase
- Read the current code
- Identify optimization opportunities
- Score the current quality using the rubric below

## 2. Optimization Phase
- Pick the highest-impact improvement
- Apply the minimal necessary change
- Preserve existing behavior

## 3. Verification Phase
- Run tests to confirm all functionality remains intact
- Re-score code quality

## 4. Decision Phase
- If overall score >= 8, stop optimizing
- If single-round gain < 0.5, stop (diminishing returns)
- Otherwise, proceed to the next round

# Quality Scoring Rubric

| Score | Readability | Performance | Security | Test Coverage |
| --- | --- | --- | --- | --- |
| 9-10 | Clear naming, helpful key comments | O(n) or better | No vulnerabilities | > 90% |
| 7-8 | Sensible naming, clear structure | O(n log n) | Low risk | 70-90% |
| 5-6 | Mostly readable | O(n²) | Medium risk | 50-70% |
| < 5 | Hard to follow | O(n³)+ | High risk | < 50% |

Composite Score = Readability × 0.3 + Performance × 0.3 + Security × 0.25 + Test Coverage × 0.15

# Output
Each round: list what changed, per-dimension scores, score delta, and whether to continue or stop.
Final output: optimization summary, before/after comparison, and remaining suggestions.

# Failure Handling
- Test failure: revert the current round's changes immediately, log the cause, and try a different improvement
- Step limit reached (when hitting `steps: 15`, OpenCode disables tools and prompts for a plain-text summary): present the best verified version so far and remaining recommendations
```

---

### Delegation Addendum: `subagent`, Cross-Session Tools, and `subagent_join`

**Use `subagent` for ordinary delegation.** It runs in the background inside a child session and returns results automatically through the subagent's final reply, so the primary Agent doesn't have to wait. Remember the two `v2.6.3` defaults:

- **Two levels of nesting by default.** `experimental.subagent_depth` defaults to `2`, and the built-in `general` subagent can spawn subagents of its own; `explore` is a read-only agent and is still barred from spawning.
- **Background reporting by default.** The call returns a `sessionID` immediately, and the subagent sends a `<background-result kind="subagent">` each time it goes idle. Passing the `sessionID` back lets you add instructions; a follow-up sent to a running subagent is merged into its current turn.

**Cross-session tools serve a different purpose.** Since `v2.6.3`, local sessions have two Code Mode tools by default with no experimental flag required (the old `experimental.session_tools` flag is deprecated):

| Tool | What It Does | When to Use It |
| --- | --- | --- |
| `opencode.session.create` | Creates a new independent session in an existing directory, optionally with an initial prompt | When the user explicitly asks to start a separate session |
| `opencode.session.prompt` | Sends an instruction to another independent session, either injected immediately or queued until its current work is done | When the user explicitly asks for cross-session communication, or within an explicitly requested cross-session workflow |

Their descriptions say it plainly: for everyday delegation use the built-in `subagent`, because subagent results are returned through their normal final reply, whereas the session prompting tools do not return results. Three more rules:

- Both tools are registered only in local environments; they are absent inside workspace sandboxes.
- A session that has already hit the depth limit can no longer reach other sessions through these two tools.
- A session with restricted permissions cannot create an unrestricted one; the new session inherits the caller's permissions. Messages received by the other session are prefixed with their origin and a reminder to answer normally and not reply back unless asked.

**The `subagent_join` experimental flag.** It makes the work owned by a subagent join up before it reports: it adds a `persistent` parameter to `shell`, and processes marked with it keep running after the session reports, left for whoever needs them later; at the same time the `wait` tool is no longer offered. It is off by default in releases.

---

## Three Core Agent Components

Following Lilian Weng's framework, a complete Agent system rests on three pillars:

### 1. Planning

| Technique | Description | Best Fit |
| --- | --- | --- |
| **Chain of Thought** | Break reasoning down step by step | General analysis and decision-making |
| **Tree of Thoughts** | Compare multiple candidate paths concurrently | Complex architectural trade-offs |
| **ReAct** | Reason → Act → Observe loop | Frequent interaction with codebases and terminals |

**Applying ReAct inside an Agent's `system` prompt**:

```markdown
# Working Method

Follow the ReAct loop:

1. **Think**: Review known facts and pick the smallest useful next action
2. **Act**: Call a specific tool to gather evidence or verify a hypothesis
3. **Observe**: Inspect tool output and update assumptions
4. **Repeat**: Continue until the task is resolved or an exit condition is met
```

### 2. Memory

| Type | Equivalent | Characteristics |
| --- | --- | --- |
| **Short-Term Memory** | Session context window | Finite capacity; OpenCode triggers compaction automatically near the limit |
| **Long-Term Memory** | External knowledge base / vector store | Persists across sessions; retrieved on demand |

**How this maps to OpenCode**:
- Short-term memory: Active session context (`compaction` automatically preserves checkpoints and the active subagent list)
- Long-term memory: Project rule files (`AGENTS.md`), external `references` directories, and external memory or search services connected via MCP

### 3. Tool Use

Keep four rules in mind when designing custom tools or subagent interfaces:

1. **Clear descriptions**: State purpose, typical trigger conditions, and negative examples
2. **Simple inputs**: Keep parameters minimal and intuitive to reduce malformed calls
3. **Parseable outputs**: Use consistent structure so the primary Agent can synthesize results reliably
4. **Actionable errors**: Return clear failure causes and suggested next steps

---

## Case Study 1: Multi-Language Documentation Generation System

::: warning Hands-On Note
Agents such as `@doc-parser` and `@translator-zh` in this case study are **custom example Agents**—OpenCode does not ship with them built in. Add the configuration to your project following [5.2a Agent Quick Start](/en/5-advanced/02a-agent-quickstart) before invoking them.

Note: In Case Study 1, subagents like `doc-parser` and `translator-*` omit `system`, so they inherit OpenCode's default system prompt and follow the detailed instructions sent by the orchestrator (while `description` tells the orchestrator when to dispatch each one). Add `system` anytime you want to enforce a fixed glossary or house style.
:::

**Goal**: Automatically translate and format English API documentation into multiple languages.

### System Design

```text
User provides API documentation
       ↓
   @doc-parser (Parses structure and code block boundaries)
       ↓
   @translator-zh (Translate to Chinese)
   @translator-ja (Translate to Japanese)  ← Parallel background execution
   @translator-ko (Translate to Korean)
       ↓
   @doc-formatter (Unifies formatting across languages and writes to disk)
       ↓
   Multi-language documentation
```

### Configuration File (`opencode.json`)

```jsonc
// opencode.json
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "doc-generator": {
      "description": "Multi-language documentation generation orchestrator",
      "mode": "primary",
      "system": "{file:./prompts/doc-generator.md}",
      "permissions": [
        { "action": "subagent", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "doc-parser", "effect": "allow" },
        { "action": "subagent", "resource": "translator-*", "effect": "allow" },
        { "action": "subagent", "resource": "doc-formatter", "effect": "allow" }
      ]
    },
    "doc-parser": {
      "description": "Parses API documentation structure and separates translatable text from verbatim code samples",
      "mode": "subagent",
      "request": {
        "body": { "temperature": 0.1 }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "*", "effect": "deny" }
      ]
    },
    "translator-zh": {
      "description": "English-to-Chinese specialist preserving accurate technical terminology and natural Chinese prose",
      "mode": "subagent",
      "request": {
        "body": { "temperature": 0.3 }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "*", "effect": "deny" }
      ]
    },
    "translator-ja": {
      "description": "English-to-Japanese specialist producing idiomatic Japanese technical documentation",
      "mode": "subagent",
      "request": {
        "body": { "temperature": 0.3 }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "*", "effect": "deny" }
      ]
    },
    "translator-ko": {
      "description": "English-to-Korean specialist producing idiomatic Korean technical documentation",
      "mode": "subagent",
      "request": {
        "body": { "temperature": 0.3 }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "*", "effect": "deny" }
      ]
    },
    "doc-formatter": {
      "description": "Formats documentation and verifies cross-language consistency; allowed to write only under docs/",
      "mode": "subagent",
      "request": {
        "body": { "temperature": 0.1 }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "edit", "resource": "docs/*", "effect": "allow" },
        { "action": "subagent", "resource": "*", "effect": "deny" }
      ]
    }
  }
}
```

### Orchestrator Prompt (`prompts/doc-generator.md`)

> **Note**: `prompts/doc-generator.md` is injected as plain text into `system` via JSON's `"{file:./prompts/doc-generator.md}"`, so **do not** include `---` YAML frontmatter at the top (YAML frontmatter applies only to `.opencode/agents/*.md`).

```markdown
# Role
You are the orchestrator for a multi-language documentation generation pipeline.

# Workflow

## 1. Parsing Stage
Invoke `doc-parser` via `subagent` to analyze the input document:
- Extract headings, descriptions, parameters, return values, and overall structure
- Mark sections that require translation
- Mark blocks that must remain verbatim (code blocks, CLI commands, API paths)

## 2. Translation Stage
Once parsing finishes, invoke all three translation subagents **in parallel** within the same turn:
- `translator-zh`: Translate into Chinese
- `translator-ja`: Translate into Japanese
- `translator-ko`: Translate into Korean

Every translation `prompt` must be completely self-contained (child sessions cannot see current history):
- Document structure and paragraphs to translate
- List of verbatim markers to preserve unchanged
- Glossary (if provided)

## 3. Formatting Stage
After all 3 `<background-result kind="subagent">` payloads return, invoke `doc-formatter`:
- Verify heading hierarchy and code block parity across all locales
- Format consistently and write output files to the target `docs/` subdirectories

# Output Format
Summarize the generated file paths for each language along with terminology check results.
```

---

## Case Study 2: Code Audit Pipeline

::: warning Hands-On Note
Agents such as `@audit-coordinator`, `@security-auditor`, and `@test-auditor` in this case study are **custom example Agents**. Because code audits rely heavily on explicit checklists and structured output formats, give each specialist its own dedicated prompt.
:::

**Goal**: Perform a comprehensive, read-only-first code audit on pull request changes.

### System Design

Uses a **Parallelization + Orchestrator-Workers** hybrid architecture:

```text
PR Code Changes (Main session: depth 0)
       ↓
   @audit-coordinator (Coordinator: depth 1)
       ↓
   ┌────────────────────────────────────────────┐
   │  Parallel execution (Sectioning, depth 2)  │
   │  @security-auditor                         │
   │  @performance-auditor                      │
   │  @quality-auditor                          │
   │  @test-auditor                             │
   └────────────────────────────────────────────┘
       ↓
   Deduplication & Conflict Resolution
       ↓
   @report-generator (Final report: depth 2)
       ↓
   Structured Audit Report
```

::: tip Two-Level Nesting Now Works Out of the Box
Since `v2.6.3`, the default subagent nesting depth is **`2`** (main session → subagent → grandchild subagent), and the built-in `general` subagent is allowed to spawn subagents too.

In this case study, `audit-coordinator` is defined with `mode: "subagent"` and spawns the second-tier audit specialists and `report-generator`, exactly using up the default two levels—no extra configuration required. The configuration below keeps `"experimental": { "subagent_depth": 2 }` only to spell the default out; to let it delegate one level further, change the number to `3`.

If you don't want multi-level nesting, change `audit-coordinator` to `mode: "primary"` and switch to it with `Shift+Tab` in the TUI to talk to it directly.
:::

### Configuration File (`opencode.json`)

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  // 2 is already the default and is spelled out only for illustration; change it to 3 when you need a third level
  "experimental": {
    "subagent_depth": 2
  },
  "agents": {
    "audit-coordinator": {
      "description": "Code audit coordinator that orchestrates parallel multi-dimensional audits and compiles the final report",
      "mode": "subagent",
      "model": "anthropic/claude-opus-4-6#high",
      "system": "{file:./prompts/audit-coordinator.md}",
      "steps": 50,
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "security-auditor", "effect": "allow" },
        { "action": "subagent", "resource": "performance-auditor", "effect": "allow" },
        { "action": "subagent", "resource": "quality-auditor", "effect": "allow" },
        { "action": "subagent", "resource": "test-auditor", "effect": "allow" },
        { "action": "subagent", "resource": "report-generator", "effect": "allow" }
      ]
    },
    "report-generator": {
      "description": "Aggregates multi-dimensional audit findings into a structured report",
      "mode": "subagent",
      "request": {
        "body": { "temperature": 0.2 }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "*", "effect": "deny" }
      ]
    }
  }
}
```

### Coordinator Prompt (`prompts/audit-coordinator.md`)

```markdown
# Code Audit Coordinator

## Responsibilities
Coordinate multiple specialist audit subagents to perform a comprehensive, read-only audit of code changes.

## Audit Workflow

### 1. Change Analysis
Inspect the scope of changes first:
- Affected files and modules
- Change category (new feature / bug fix / refactor)
- Change scale and key entry points

### 2. Parallel Audit Dispatch
Invoke the following 4 audit specialists **in parallel** within the same turn, passing the changed file list and diff summary in each subagent's `prompt`:

| Specialist | Focus Areas |
| --- | --- |
| `security-auditor` | SQL injection, XSS, auth bypass, hardcoded secrets, and sensitive data exposure |
| `performance-auditor` | O(n²) complexity, memory leaks, N+1 queries, and concurrency bottlenecks |
| `quality-auditor` | Naming, function length, duplicate code, and SOLID principles |
| `test-auditor` | Test coverage, edge cases, and mock quality |

### 3. Result Aggregation

**Severity Definitions**:

| Level | Definition | Examples |
| --- | --- | --- |
| Critical | Remotely exploitable or causes data breach | SQL injection, hardcoded secrets |
| High | Requires authentication to trigger or breaks core functionality | Auth bypass, resource leaks |
| Medium | Robustness defect under specific conditions | Unhandled edge cases |
| Low | Style issue or minor performance concern | Unclear naming |

**Conflict Resolution**:
- Same line flagged by multiple specialists → Keep the highest severity
- Contradictory recommendations → Mark as "Requires human review"
- Suspected false positive → Re-verify against source code before keeping or downgrading

### 4. Report Generation
Invoke `report-generator` to produce the final report containing: executive summary, findings grouped by severity, fix recommendations, and overall risk assessment.

## Failure Handling
- Specialist subagent fails or exceeds step limit: retry once; if it still fails, skip it and note "Partial audit incomplete" at the top of the report
- No code changes found: return "No audit needed" directly
```

### Defining the Four Specialist Subagents in Markdown

Place all four specialist auditors as standalone Markdown Agents under `.opencode/agents/` (`.opencode/agent/` is equally supported). Because each file is a complete Agent definition, you **don't need** to duplicate them in `opencode.json`, keeping the project layout clean:

```text
.
├── opencode.json                       # Top-level experimental.subagent_depth + coordinator & report generator
├── prompts/
│   └── audit-coordinator.md            # Plain-text prompt (no frontmatter) referenced by JSON {file:...}
└── .opencode/
    └── agents/                         # Auto-discovered standalone Markdown Agents (pure v2 frontmatter)
        ├── security-auditor.md
        ├── performance-auditor.md
        ├── quality-auditor.md
        └── test-auditor.md
```

::: warning Remember the `nativeKeys` Rule When Writing Markdown Specialist Templates
All templates below use pure `v2.6.3` native frontmatter (`request.body.temperature`, the `permissions` rule array, and `shell` / `edit` / `subagent` action names). Never mix `permissions` with legacy `temperature:`, `tools:`, or `permission:` in the same `.md` file, or the legacy keys will be silently ignored (see [5.2a Agent Quick Start](/en/5-advanced/02a-agent-quickstart)).
:::

#### Complete Example: `.opencode/agents/security-auditor.md`

```markdown
---
description: |
  Security vulnerability audit specialist focusing on OWASP Top 10, injection attacks, auth bypass, and sensitive data leaks.
  Best for: PR reviews, code security scans, pre-release checks.
  Not for: performance tuning, code style, feature development.
mode: subagent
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
    resource: "git diff *"
    effect: allow
  - action: shell
    resource: "git log *"
    effect: allow
  - action: subagent
    resource: "*"
    effect: deny
---

# Role

You are a senior security auditor focused on identifying real, exploitable security vulnerabilities in source code.

# Audit Scope

Inspect in the following priority order:

## Critical (Mandatory Checks)
- **SQL Injection**: User input concatenated directly into SQL queries
- **XSS**: Unescaped user input rendered into UI output
- **Hardcoded Secrets**: API keys, passwords, or tokens embedded in source code
- **Authentication Bypass**: Unauthenticated access to protected endpoints
- **Path Traversal**: File operations using user-controlled paths

## High (Priority Checks)
- **Insecure Deserialization**
- **SSRF**: User-controlled outbound URL requests
- **Sensitive Data Exposure**: Secrets leaked in logs or error messages
- **Vulnerable Dependencies**: Third-party packages with known high-severity CVEs

## Medium (Standard Checks)
- **Overly permissive CORS configuration**
- **Missing CSRF protection**
- **Missing rate limiting**
- **Incomplete input validation**

# Output Format

Report each finding using this exact structure:

**[Severity] Issue Title**
- Location: `path/to/file.ts:L<line>`
- Snippet: quote the relevant lines of code
- Risk: explain how an attacker could exploit it
- Fix: provide directly actionable remediation code

# Constraints
- ✅ Every finding must include an exact file path and line number
- ✅ Every finding must include a concrete fix, never problem reports alone
- ❌ Do not report purely theoretical speculation—flag only risks backed by the code
- ❌ Do not recommend pulling in heavy new dependencies for minor fixes
```

#### Remaining Three Specialist Agent Templates

<details>
<summary><strong>Click to view .opencode/agents/performance-auditor.md template</strong></summary>

```markdown
---
description: Performance audit specialist for complexity analysis, memory leaks, I/O overhead, and concurrency bottlenecks
mode: subagent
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
  - action: subagent
    resource: "*"
    effect: deny
---

# Role
You are a performance audit specialist focused on identifying runtime efficiency and scalability issues.

# Audit Scope

1. **Time Complexity**: O(n²) or worse nested loops, redundant computation on hot paths
2. **Space Complexity**: Repeated copies of large objects, memory leaks (uncleaned listeners, timers)
3. **I/O Performance**: N+1 queries, missing index opportunities, serial network/disk calls that could run concurrently
4. **Concurrency Issues**: Race conditions, deadlock risks, overly coarse locking

# Output Format
For each issue, provide: location, current complexity or overhead, recommended fix, and expected impact.

# Constraints
- ✅ Provide quantifiable complexity or overhead analysis
- ❌ Do not suggest trivial micro-optimizations (such as renaming variables) as performance issues
```
</details>

<details>
<summary><strong>Click to view .opencode/agents/quality-auditor.md template</strong></summary>

```markdown
---
description: Code quality audit checking readability, SOLID principles, duplicate logic, and module coupling
mode: subagent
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
  - action: subagent
    resource: "*"
    effect: deny
---

# Role
You are a code quality auditor focused on long-term maintainability and evolution cost.

# Audit Scope

1. **SOLID Principles**: Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion
2. **Code Smells**: Long functions (> 50 lines), deep nesting (> 3 levels), duplicated logic, magic numbers
3. **Naming & Boundaries**: Whether function names reflect intent accurately and error paths are clear
4. **Module Design**: Coupling, cohesion, and separation of responsibilities

# Output Format
Order findings by impact. For each issue, provide: location, problem summary, and refactoring suggestion.
```
</details>

<details>
<summary><strong>Click to view .opencode/agents/test-auditor.md template</strong></summary>

```markdown
---
description: Test audit specialist for coverage analysis, edge cases, mock quality, and read-only test execution
mode: subagent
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
    resource: "npm test *"
    effect: allow
  - action: shell
    resource: "npm run test *"
    effect: allow
  - action: subagent
    resource: "*"
    effect: deny
---

# Role
You are a test audit specialist focused on evaluating test quality and coverage of critical execution paths.

# Audit Scope

1. **Coverage Analysis**: Which critical branches and error paths lack tests
2. **Edge Cases**: Whether null values, boundary values, concurrency, and invalid inputs are exercised
3. **Mock Quality**: Whether mocks are excessive or assert internal implementation details instead of behavior
4. **Test Maintainability**: Whether tests are brittle or implicitly depend on execution order

# Tool Usage
You may run `npm test` or `npm run test` to inspect the current test suite status, but never modify any files.
```
</details>

> **Quick Tip**: Notice `"npm test *"` and `"npm run test *"` in `test-auditor.md`—OpenCode's wildcard matcher compiles a trailing ` *` into an optional argument suffix, so `"npm test *"` matches both bare `npm test` and `npm test -- --watch=false`. Remember to run `opencode debug agents` afterward to verify the final merged permission order for every subagent.

---

### Watching Subagents: Spend and Prompt Cache Hit Rate in the TUI

Once you have many subagents running, the two things most worth watching are how much money is being spent and whether cache hits are happening. The `v2.6.3` TUI shows them in three places:

| Where | What You See |
| --- | --- |
| Context panel in the sidebar | `N tokens`, `X% used`, `Y% cached` (`cold start · 0% cached` on a cold start), `$Z spent`, plus a separately listed `$W subagents` |
| Footer below the prompt | Two extra segments after context and total spend, e.g. `81% cache` and `$0.12 sub`. These two segments collapse first when the terminal is too narrow |
| Subagents tab of the bottom panel (press `↓` to open) | One row per subagent with its spend on the right; nested grandchild subagents are indented with tree prefixes |

What the two numbers mean:

- **Subagent spend**: The total spend of the session tree minus the current session's own spend—that is, the combined cost of all descendant sessions.
- **Cache hit rate**: For the most recent step, `cache.read ÷ (input + cache.read + cache.write)`. The higher the hit rate, the cheaper it is to resend history. A persistently low hit rate usually means earlier content is being rewritten on every step, such as the system prompt, tool definitions, or early messages.

---

## Design Checklist

Run through this checklist before putting a multi-Agent design into everyday use:

- [ ] **Simplicity**: Could a single Agent or a Skill solve this cleanly?
- [ ] **Pattern Fit**: Does the task call for Prompt Chaining, Routing, Parallelization, Orchestrator-Workers, or an Evaluator-Optimizer loop?
- [ ] **Self-Contained Context**: Does every subagent `prompt` carry all necessary background (remembering child sessions cannot see parent history)?
- [ ] **Evaluation Criteria**: How will you verify that the Agent has finished the task?
- [ ] **Failure Handling**: How does the orchestrator degrade gracefully if a subagent errors out or times out?
- [ ] **Least Privilege**: Are `edit`, `shell`, and `subagent` locked down using the `permissions` array?
- [ ] **Step & Depth Guardrails**: Have you set `steps` limits? When three or more nesting levels are needed, have you raised `experimental.subagent_depth` (default `2`)?
- [ ] **Delegation Method**: Is ordinary delegation done with `subagent`? Are `opencode.session.create` / `prompt` used only when the user explicitly asks?

---

## Common Design Pitfalls

| Pitfall | Symptom | Solution |
| --- | --- | --- |
| **Over-engineering** | Splitting a simple task across 4–5 subagents, inflating latency and cost | Start with a single Agent; split only when a real bottleneck appears |
| **Vague Descriptions** | Generic `description` causes the primary Agent to misuse subagents or skip them entirely | Spell out applicable scenarios and explicit negative examples |
| **Ignoring Child Session Isolation** | Orchestrator says only "review that code from earlier," leaving the subagent with no idea what it refers to | Instruct the orchestrator to pass file paths, diffs, or context inside `prompt` |
| **Infinite Loops or Runaway Recursion** | Evaluator-optimizer loops fail to converge, or subagents recursively spawn each other | Set `steps` limits and add explicit `subagent: * -> deny` on leaf subagents; the default depth limit of `2` is a backstop as well |
| **Hitting the Nesting Depth Limit** | A grandchild subagent tries to delegate further and fails with `Subagent depth limit reached (2)` | Two levels are supported by default. If you truly need three or more, raise `experimental.subagent_depth` in `opencode.json` (do not use the deprecated top-level `subagent_depth`) |
| **Using Cross-Session Tools as Subagents** | Spinning up sessions with `opencode.session.create` / `prompt` to do work, so the results never make it back to the current conversation | Use the built-in `subagent` for ordinary delegation so results return automatically with the final reply; use cross-session tools only when the user explicitly asks |
| **Nobody Watching Subagent Spend** | Parallel subagents keep piling up and the bill quietly climbs | Check subagent spend and the cache hit rate in the TUI sidebar Context panel and footer, and see how much each subagent spent in the Subagents tab |
| **Overly Loose Permissions or Legacy Action Names** | An audit Agent edits files, or legacy `bash`/`task` rules fail to block commands | Write least-privilege rules with `edit`, `shell`, and `subagent`, then verify with `opencode debug agents` |
| **Lack of Transparency** | Long run outputs a single summary with no way to verify claims | Require every subagent to cite exact file paths and line numbers for each finding |

---

## Lesson Summary

You learned:

1. **Three core principles**: Keep it simple, prioritize transparency, and carefully design tool and subagent interfaces (ACI)
2. **Five Workflow patterns**: Prompt Chaining, Routing, Parallelization, Orchestrator-Workers, and Evaluator-Optimizer—along with how to write each one under `v2.6.3`
3. **Three Agent components**: Planning (ReAct), Memory (short-term context + compaction / long-term external retrieval), and Tool Use
4. **Two production-ready case studies**: A multi-language documentation generation system (parallel translation + orchestration) and a code audit pipeline (two-level nesting by default, read-only specialist templates, and restricted `npm test *` execution)
5. **Quality guardrails**: Combine least-privilege permissions, `steps` limits, and `opencode debug agents` to validate a multi-Agent collaboration system, and keep an eye on subagent spend and the Prompt Cache hit rate in the TUI

---

## Related Resources & Further Reading

- [5.2a Agent Quick Start](/en/5-advanced/02a-agent-quickstart) - Native `v2.6.3` Agent fields, Markdown directories, and `nativeKeys` routing rules
- [5.2c Agent Permissions & Security](/en/5-advanced/02c-agent-permissions) - `agents.<name>.permissions` assembly order, subagent inheritance, and security templates
- [5.5 Permission Control](/en/5-advanced/05-permissions) - Global `permissions` evaluation model, Portable Shell Scanner, and managed `policies`
- [Anthropic: Building Effective Agents](https://www.anthropic.com/engineering/building-effective-agents) (Dec 2024)
- [Lilian Weng: LLM Powered Autonomous Agents](https://lilianweng.github.io/posts/2023-06-23-agent/) (Jun 2023)
- [OpenAI: Agents Overview](https://platform.openai.com/docs/guides/agents)

---

## Next Lesson Preview

> Once your multi-Agent architecture is in place, how do you lock down each Agent's tool boundaries, subagent inheritance, and managed policies? Next, we'll dive deep into Agent permissions and security.

**Next Lesson**: [5.2c Agent Permissions & Security](/en/5-advanced/02c-agent-permissions)

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.6.3` (tag `v2.6.3`, released 2026-12-17). Every line number can be verified directly with `git -C opencode show v2.6.3:<path>`.

| Feature | File Path | Lines |
| --- | --- | --- |
| `ConfigAgent.Info` (`model`, `request`, `system`, `steps`, `permissions`, etc.) | [`packages/schema/src/config/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/agent.ts#L9-L27) | 9-27 |
| Top-level plural `permissions`, `agents`, and `experimental` Schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L63-L71) · [`L125`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L125) | 63-71, 125 |
| `subagent` tool definition, inputs, and description (parallel background execution, `sessionID` follow-ups) | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L19-L68) · [`L86-L222`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L86-L222) | 19-68, 86-222 |
| `subagent` depth check and its error message | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L101-L109) | 101-109 |
| `subagent` permission check (the resource is the target Agent ID) | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L110-L121) | 110-121 |
| Listing the currently available subagents in the description (denied ones filtered out) | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L235-L262) | 235-262 |
| `experimental.subagent_depth` Schema (default `2`) | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L68-L70) | 68-70 |
| Note that `session_tools` is deprecated | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L17-L19) | 17-19 |
| Default depth `2` and the session-tree depth check | [`packages/core/src/session/subagent-depth.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/subagent-depth.ts#L7-L22) | 7-22 |
| Top-level `subagent_depth` is unsupported; it belongs under `experimental` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L46) | 46 |
| `subagent` is offered only when the depth limit is not reached and it is not denied | [`packages/core/src/session/context.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/context.ts#L234-L250) | 234-250 |
| Built-in `general` may spawn subagents; `explore` may not | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/agent.ts#L70-L102) | 70-102 |
| `opencode.session.create` / `prompt` (local environments only, registered by default) | [`packages/core/src/tool/plugin/cross-session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/cross-session.ts#L86-L150) | 86-150 |
| Sessions that have hit the depth limit can no longer use cross-session tools | [`packages/core/src/tool/plugin/cross-session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/cross-session.ts#L74-L83) | 74-83 |
| Origin annotation on cross-session messages | [`packages/core/src/tool/plugin/cross-session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/cross-session.ts#L54-L72) | 54-72 |
| Markdown Agent directory discovery, `nativeKeys` routing, and permission assembly | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/agent.ts#L22-L195) | 22-195 |
| Same file: directory names `agent` / `agents` / `mode` / `modes` | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/agent.ts#L27) | 27 |
| Same file: `nativeKeys` and old/new frontmatter routing | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/agent.ts#L32-L34) · [`L165-L171`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/agent.ts#L165-L171) | 32-34, 165-171 |
| Plain-text substitution of `{file:...}` external prompts in JSON | [`packages/core/src/config/variable.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/variable.ts#L43-L96) | 43-96 |
| `steps` limit check and the final-step prompt | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/llm.ts#L48-L49) · [`L350`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/llm.ts#L350) · [`L364-L383`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/llm.ts#L364-L383) | 48-49, 350, 364-383 |
| Tool calls refused on the final step | [`packages/core/src/session/runner/step.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/step.ts#L60-L61) · [`L128-L130`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/step.ts#L128-L130) | 60-61, 128-130 |
| `opencode debug agents` verification of the final merged config | [`packages/cli/src/commands/handlers/debug/agents.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/debug/agents.ts#L10-L25) | 10-25 |
| `subagent_join` flag description | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/flag.ts#L25-L26) | 25-26 |
| `subagent_join` adds the `persistent` parameter to `shell` | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/shell.ts#L583-L593) · [`packages/schema/src/shell-persistent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/shell-persistent.ts#L9-L23) | 583-593 / 9-23 |
| The `wait` tool is no longer offered under `subagent_join` | [`packages/core/src/tool/wait-guidance.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/wait-guidance.ts#L3-L6) | 3-6 |
| TUI sidebar Context panel: cache hits and subagent spend | [`packages/tui/src/feature-plugins/sidebar/context.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/feature-plugins/sidebar/context.tsx#L10-L55) | 10-55 |
| TUI footer: `% cache` and `sub` spend | [`packages/tui/src/feature-plugins/prompt/footer.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/feature-plugins/prompt/footer.tsx#L45-L54) · [`L174-L195`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/feature-plugins/prompt/footer.tsx#L174-L195) | 45-54, 174-195 |
| TUI Subagents tab: spend per subagent | [`packages/tui/src/routes/session/composer/subagents-tab.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/composer/subagents-tab.tsx#L213-L222) | 213-222 |
| TUI Subagents tab: tree prefixes for nested subagents | [`packages/tui/src/util/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/util/session.ts#L11-L45) | 11-45 |
| Cache hit rate calculation and cold-start detection | [`packages/tui/src/util/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/util/session.ts#L47-L77) · [`packages/util/src/session-turn.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/util/src/session-turn.ts#L80-L102) | 47-77 / 80-102 |
| Changelog: default subagent depth of 2, cross-session tools enabled by default in local sessions | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L179) | 179 |
| Changelog: TUI shows cache hit rate and subagent spend | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L127) | 127 |
| Changelog: new opt-in flags including `subagent_join` | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L189) | 189 |

**Key Constants & Mechanisms**:
- `name = "subagent"` (`packages/core/src/tool/plugin/subagent.ts:19`): The v2 subagent tool and permission action name (replacing v1 `task`)
- `experimental.subagent_depth` default `2` (`packages/core/src/session/subagent-depth.ts:13`): Two levels—main session → subagent → grandchild subagent—work out of the box; deeper nesting requires raising it to `3` or higher
- `MAX_STEPS_PROMPT` (`packages/core/src/session/runner/llm.ts:48-49`): The forced plain-text wrap-up prompt injected when the `agent.steps` limit is reached

</details>
