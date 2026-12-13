---
title: "5.3c Skill Patterns: MCP & Distribution | OpenCode Tutorial"
subtitle: "MCP Collaboration, Workflow Patterns & Distribution"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.3c"
duration: "25 minutes"
practice: "30 minutes"
level: "Advanced"
description: "Master OpenCode v2.5.1 Skill patterns: MCP collaboration, five workflow patterns, local and remote skills array distribution, and permissions guardrails."
tags:
  - "Skill"
  - "MCP"
  - "Workflow Patterns"
  - "Distribution"
prerequisite:
  - "5.3b Advanced Skills"
  - "5.7a MCP Basics"
---

# 5.3c Skill Advanced Patterns

> This lesson dives into advanced Skill applications—collaborating with MCP, designing five proven workflow patterns, and distributing Skills cleanly—so you can build enterprise-grade knowledge packages. This lesson is aligned with the OpenCode `v2.5.1` source code.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/skills-patterns-notes.mini.webp" 
     alt="Skill Advanced Patterns Study Notes" 
     data-zoom-src="/images/5-advanced/skills-patterns-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Understand how Skills and MCP work together (the kitchen vs. recipe model)
- Design five workflow patterns: sequential orchestration, multi-MCP coordination, iterative optimization, context-aware tool selection, and domain intelligence
- Pick the right Skill architecture for your use case category
- Distribute and share Skills via local directories, the `skills` array (extra paths / remote URLs), and Git repositories
- Combine Skills and MCP tool calls with the `permissions` rule array to enforce safety guardrails

---

## Your Current Challenges

You already know how to author a Skill, but real-world usage quickly surfaces harder problems:

```text
Scenario 1: Your company runs 5 MCP servers (Notion, Linear, Slack, Drive, GitHub)

User: Help me spin up a new project

AI: [Called Notion MCP, but forgot to create Linear issues or notify Slack]
```

```text
Scenario 2: Your Skill only handles single-step actions

User: Generate a report and keep refining it until it passes our quality bar

AI: I can generate the report, but what does "refining it" mean here?
```

```text
Scenario 3: Your team wants to share Skills

Developer A: I pushed the Skill to GitHub
Developer B: How do I load it? Do I have to download it manually every time?
```

**Root Cause**: A Skill is more than a static knowledge pack—it's a **workflow orchestrator**. To unlock its full value, you need to pair it with MCP and structure multi-step execution patterns explicitly.

---

## When to Use This

- You run multiple MCP servers that need coordination to complete complex workflows
- You need repeatable, multi-step, or iterative quality-control workflows
- You want to distribute and maintain Skills across a team or community

---

## 🎒 Prerequisites

- [ ] Completed [5.3b Advanced Skills](/en/5-advanced/03b-skills-advanced)
- [ ] Reviewed [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics)
- [ ] Have a working MCP server ready for hands-on practice

---

## Core Concepts

### Skill + MCP: Kitchen and Recipe

Think of the relationship between MCP and Skills as a professional kitchen:

```text
┌─────────────────────────────────────────────────────────────────────┐
│                      Professional Kitchen (MCP)                     │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌───────────────┐  │
│  │ Stove      │  │ Fridge     │  │ Knives     │  │ Spice Rack    │  │
│  │ (Tools)    │  │ (Data)     │  │ (Actions)  │  │ (Resources)   │  │
│  └────────────┘  └────────────┘  └────────────┘  └───────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                                   ↓
┌─────────────────────────────────────────────────────────────────────┐
│                           Recipe (Skill)                            │
│                                                                     │
│  "Kung Pao Chicken"                                                 │
│  1. Take 200g of chicken from the fridge                            │
│  2. Dice with knives                                                │
│  3. Heat the stove to high, add oil...                              │
│  4. Add spices: Sichuan peppercorns, dried chilies...               │
└─────────────────────────────────────────────────────────────────────┘
```

**MCP provides**:
- Connections to external services (Notion, Linear, GitHub...)
- Live data access
- Tool invocation capabilities

**Skills provide**:
- Best practices for using those tools
- Multi-step workflow orchestration
- Specialized domain knowledge

**MCP without Skills** is like having a stocked kitchen with no recipes—the model can see every tool available, but doesn't know how your team expects them to be combined.

### Three Use Case Categories

In practice, Skills fall into three main categories:

| Category | Characteristics | Skill Focus |
| --- | --- | --- |
| **1. Document / Asset Creation** | Output quality comes first | Embed style guides, templates, and quality checklists |
| **2. Workflow Automation** | Multi-step consistency | Explicit step ordering, validation gates, error handling |
| **3. MCP Enhancement** | Better tool orchestration | Coordinate MCP calls and embed domain rules |

---

## Five Workflow Patterns

### Pattern 1: Sequential Workflow Orchestration

**Best for**: Multi-step processes that must execute in a strict order

**Structure example**:

```markdown
---
name: customer-onboarding
description: |
  End-to-end customer onboarding workflow handling account creation, payment setup, and subscription management.
  Use when the user says "onboard a new customer", "set up subscription", or "create customer account".
---

# Customer Onboarding Workflow

## Step 1: Create Account
Call MCP tool: `create_customer`
Parameters: name, email, company

## Step 2: Set Up Payment
Call MCP tool: `setup_payment_method`
Wait for: payment method verification

## Step 3: Create Subscription
Call MCP tool: `create_subscription`
Parameters: plan_id, customer_id (from Step 1)

## Step 4: Send Welcome Email
Call MCP tool: `send_email`
Template: welcome_email_template

## Failure Rollback
If any step fails:
1. Record the failure reason
2. Roll back any resources already created
3. Notify the administrator
```

**Key techniques**:
- Define step order explicitly
- State dependencies between steps (Step 3 consumes output from Step 1)
- Include rollback instructions for failures

---

### Pattern 2: Multi-MCP Coordination

**Best for**: Workflows spanning multiple external services

**Structure example**: Design-to-development handoff

```markdown
---
name: design-to-dev
description: Generate engineering tasks from design files. Use when the user mentions "design handoff" or "Figma to tasks".
---

# Design-to-Development Handoff

## Phase 1: Design Export (Figma MCP)

1. Export design assets from Figma
2. Generate the design specification document
3. Build an asset manifest

## Phase 2: Asset Storage (Drive MCP)

1. Create a project folder in Drive
2. Upload all exported assets
3. Generate shareable links

## Phase 3: Task Creation (Linear MCP)

1. Create engineering tasks
2. Attach the asset links to each task
3. Assign tasks to the engineering team

## Phase 4: Notification (Slack MCP)

1. Post a handoff summary in #engineering
2. Include the asset links and task references
```

**Key techniques**:
- Separate work into clear phases
- Define what data passes from one phase to the next
- Validate outputs before entering the next phase

---

### Pattern 3: Iterative Optimization

**Best for**: Deliverables whose quality improves across multiple refinement passes

**Structure example**: Report generation

```markdown
---
name: report-generator
description: Generate high-quality reports and iteratively refine them until they meet quality standards.
---

# Iterative Report Generation

## Initial Draft

1. Fetch data via MCP
2. Generate the first draft of the report
3. Save it to a temporary file

## Quality Check

Run the validation script via the `shell` tool: `python3 scripts/check_report.py`
Check for:
- Missing sections
- Inconsistent formatting
- Data validation errors

## Optimization Loop

Iterate up to 3 rounds; if checks still fail, output the remaining issues and hand off for manual confirmation:

1. Fix the identified issues
2. Regenerate the affected sections
3. Re-run `scripts/check_report.py` to verify

## Finalization

1. Apply final formatting
2. Generate an executive summary
3. Save the final version
```

**Key techniques**:
- Define objective quality standards
- Build an explicit refinement loop
- Set a clear maximum iteration count and exit condition

---

### Pattern 4: Context-Aware Tool Selection

**Best for**: Achieving the same goal using different tools depending on runtime context

**Structure example**: Smart file storage

```markdown
---
name: smart-storage
description: Automatically choose the best storage destination based on file type and purpose.
---

# Smart File Storage

## Decision Tree

1. Inspect the file type and size
2. Select the best destination:
   - Large files (>10MB) → Cloud Storage MCP
   - Collaborative documents → Notion / Docs MCP
   - Source code files → GitHub MCP
   - Temporary files → Local storage

## Execute Storage

Based on the decision:
- Invoke the matching MCP tool
- Apply service-specific metadata
- Generate an access link

## User Feedback

Explain why that storage destination was selected
```

**Key techniques**:
- Establish crisp decision criteria
- Provide fallback destinations
- Stay transparent with the user by explaining the choice

---

### Pattern 5: Domain Intelligence

**Best for**: Embedding specialized rules and judgment that go beyond raw tool access

**Structure example**: Financial compliance

```markdown
---
name: payment-compliance
description: Process payments with built-in compliance checks. Use for cross-border payments and high-value transactions.
---

# Compliant Payment Processing

## Pre-Processing (Compliance Check)

1. Fetch transaction details via MCP
2. Apply compliance rules:
   - Screen against sanctions lists
   - Verify the jurisdiction is permitted
   - Evaluate the risk tier
3. Record the compliance decision

## Processing

- Compliance passed: call the payment processing MCP tool, run fraud checks, and settle the transaction
- Compliance failed: flag for manual review and open a compliance case

## Audit Trail

- Log every compliance check
- Record processing decisions
- Generate an audit report
```

**Key techniques**:
- Apply domain rules before taking action
- Enforce compliance ahead of execution
- Maintain a complete audit trail

### Coordinating with `permissions` to Control Risk

When a Skill orchestrates multiple external MCP tools or `shell` scripts, add guardrails in `opencode.json` using the plural **`permissions`** ordered rule array (see [5.5 Permission Control](/en/5-advanced/05-permissions) and [5.2c Agent Permissions & Security](/en/5-advanced/02c-agent-permissions)):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    { "action": "skill", "resource": "payment-compliance", "effect": "ask" },
    { "action": "shell", "resource": "python3 scripts/check_report.py*", "effect": "allow" }
  ]
}
```

---

## Distribution & Sharing

OpenCode `v2.5.1` natively supports multiple Skill distribution channels, from local directories to remote registries.

### OpenCode `v2.5.1` Skill Discovery Sources

OpenCode loads Skills from the following sources (for duplicate `id`s, later-loaded entries override earlier ones):

```text
┌────────────────────────────────────────────────────────────────────────────────┐
│ 1. OpenCode config directories (Global → Custom OPENCODE_CONFIG_DIR → Project) │
│    ~/.config/opencode/{skill,skills}/**/SKILL.md (or root *.md)                │
│    .opencode/{skill,skills}/**/SKILL.md (or root *.md)                         │
├────────────────────────────────────────────────────────────────────────────────┤
│ 2. Top-level skills array in config (in declared order)                        │
│    - Local paths (supports ~/ expansion and project-relative paths)            │
│    - Remote http(s):// URLs (fetches index.json; ~/.cache/opencode/skills/)    │
├────────────────────────────────────────────────────────────────────────────────┤
│ 3. Claude / Agents compatibility directories (CompatibilityPlugin)             │
│    ~/.claude/skills/, ~/.agents/skills/                                        │
│    .claude/skills/, .agents/skills/                                            │
└────────────────────────────────────────────────────────────────────────────────┘
```

### Method 1: Local Directory Placement

The simplest option is placing Skills directly in standard directories:

| Directory | Scope | Description |
| --- | --- | --- |
| `.opencode/skills/<name>/SKILL.md` (and `skill/`) | Current project | Project-specific |
| `~/.config/opencode/skills/<name>/SKILL.md` (and `skill/`) | Global | Available across all projects |

### Method 2: Configure Extra Local Paths in `opencode.json`

Specify additional Skill directories in the top-level `skills` array of `opencode.json`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "skills": [
    "~/my-skills",           // Home directory path (~ expands automatically)
    "../shared-skills",      // Relative to the current project directory
    "/opt/company-skills"    // Absolute path
  ]
}
```

**Best for**:
- Team-shared Skill libraries (on a NAS or shared filesystem)
- Reusing the same set of Skills across multiple projects

### Method 3: Remote URL Discovery (Recommended for Teams & Community)

Put `http://` or `https://` URLs directly into the same `skills` array, and OpenCode automatically fetches and caches them using the `SkillDiscovery` protocol:

**Configuration**:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "skills": [
    "https://your-company.com/.well-known/skills/"
  ]
}
```

**Server-side `index.json` format**:

```json
{
  "skills": [
    {
      "name": "project-setup",
      "version": "1.2.0",
      "files": [
        "SKILL.md",
        "references/templates.md",
        "references/checklist.md"
      ]
    },
    {
      "name": "code-review",
      "version": "1.0.0",
      "files": [
        "SKILL.md"
      ]
    }
  ]
}
```

- `name`: Skill name (must be a safe path segment with no `/`, `..`, etc.).
- `version` (optional): Version string. When `version` is specified, OpenCode writes `.opencode-version` into the cache directory and performs an atomic replacement refresh whenever the remote version changes.
- `files`: List of relative file paths. It must include `SKILL.md` or `<name>.md`, and every file must share the same origin as the index.

**Server directory layout**:

```text
https://your-company.com/.well-known/skills/
├── index.json              # Skill index
├── project-setup/
│   ├── SKILL.md
│   └── references/
│       ├── templates.md
│       └── checklist.md
└── code-review/
    └── SKILL.md
```

OpenCode will:
1. Request `<url>/index.json`
2. Concurrently download each Skill's files (with exponential backoff retries and path safety checks)
3. Cache them under `~/.cache/opencode/skills/<url-hash>/<name>/`

**Best for**:
- Internal enterprise Skill catalogs
- Open-source community Skill distribution
- Regularly updated Skill collections

### Method 4: Git Repository Sharing

Combine a Git repository with local path entries in `skills`:

**Step 1**: Create a Skill repository

```text
my-skills/
├── README.md               # Documentation for humans
├── skills/
│   ├── project-setup/
│   │   └── SKILL.md
│   └── code-review/
│       └── SKILL.md
└── examples/
    └── screenshots/
```

**Step 2**: Team members clone the repo and reference it in `opencode.json`

```bash
# Clone to a fixed location
git clone https://github.com/yourcompany/opencode-skills.git ~/opencode-skills
```

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "skills": [
    "~/opencode-skills/skills"
  ]
}
```

**Step 3**: Update Skills

```bash
cd ~/opencode-skills
git pull
```

> Because OpenCode includes built-in file watching, updated files hot-reload automatically right after `git pull`.

### Comparing Distribution Methods

| Method | Best For | Pros | Cons |
| --- | --- | --- | --- |
| **Local directory** | Solo workflows | Simple and direct | Hard to share |
| **Extra paths** | Team sharing (NAS) | Configure once, reuse everywhere | Requires a shared filesystem |
| **Remote URL** | Enterprise / community | Automatic caching, atomic updates via `version` | Requires hosting an HTTP endpoint |
| **Git repository** | Open source / teams | Full version control, easy collaboration | Requires running `git pull` to update |

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Remote Skill fails to download | Invalid `index.json` schema or missing `SKILL.md` | Verify JSON matches `{ skills: [{ name, version?, files }] }` and all files are same-origin with the index |
| Updated remote Skill doesn't refresh | Missing or unchanged `version` field | Add and increment `version` for that Skill in `index.json` to trigger a refresh |
| Skill doesn't show up | Misconfigured `skills` entry | Confirm the top-level key is a `skills: [...]` string array (not legacy `{ paths, urls }`) |
| Duplicate Skill `id` conflict | Same `id` defined in multiple places | Later-loaded entries override earlier ones; audit the discovery source order |
| Skill loads, but MCP calls fail | MCP server isn't connected | Check your `mcp` configuration in `opencode.json` |
| Multiple MCP calls run out of order | No explicit step numbering | Use explicit "Step 1/2/3" ordering and spell out dependencies |
| Iterative optimization loops endlessly | Missing termination condition | Add a "max N iterations" cap or a concrete quality threshold |

---

## Lesson Summary

You've learned:

1. **Skill + MCP collaboration**: MCP is the kitchen (providing tools), while a Skill is the recipe (guiding how to use them)
2. **Three use case categories**: Document/asset creation, workflow automation, and MCP enhancement
3. **Five workflow patterns**:
   - Sequential orchestration: fixed steps with explicit dependency passing
   - Multi-MCP coordination: cross-service orchestration split into clear phases
   - Iterative optimization: quality check loops with explicit stop conditions
   - Context-aware tool selection: decision trees with transparent reasoning
   - Domain intelligence: compliance first, full audit trails
4. **OpenCode `v2.5.1` distribution methods**: Local directories, the `skills` array (extra paths / remote URLs), and Git repositories

---

## Further Reading

- [5.3a Skill Basics](/en/5-advanced/03a-skills-basics)
- [5.5 Permission Control](/en/5-advanced/05-permissions)
- [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics)

---

## Next Lesson Preview

> Next, we'll learn how to build custom slash commands to trigger recurring workflows with a single command.

[Continue Learning: 5.4 Slash Commands](/en/5-advanced/04-commands)

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| Skill source resolution (directories / paths / URLs), hot reload & compatibility plugin | [`packages/core/src/config/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/skill.ts#L116-L290) | 116-290 |
| Recursive Skill directory scan (`MAX_DEPTH = 6`) | [`packages/core/src/config/plugin/skill-scan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/skill-scan.ts#L7-L46) | 7-46 |
| Remote Skill index fetching, safety validation & atomic `version` cache | [`packages/core/src/skill/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/skill/discovery.ts#L16-L200) | 16-200 |
| Core Skill service, `skill://` virtual URIs & permission filtering | [`packages/core/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/skill.ts#L87-L184) | 87-184 |
| `skill` tool invocation & permission assertions | [`packages/core/src/tool/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/skill.ts#L10-L73) | 10-73 |
| Top-level `skills` config schema in `opencode.json` | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L96-L98) | 96-98 |
| Skill data structures & Source union types | [`packages/schema/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/skill.ts#L14-L68) | 14-68 |

**Key Configuration Schema**:

```typescript
// packages/schema/src/config.ts
skills?: string[] // Mix local directory paths and remote http(s):// URLs
```

</details>
