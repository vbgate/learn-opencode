---
title: "5.3a Skill Basics: Format & Permissions | OpenCode Tutorial"
subtitle: "Encapsulating Reusable Domain Knowledge"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.3a"
duration: "20 minutes"
practice: "25 minutes"
level: "Advanced"
description: "Learn OpenCode v2.5.1 Skill basics: progressive disclosure, SKILL.md format, discovery paths, the skills array, permissions rules, and AGENTS.md vs Skills."
tags:
  - "Skill"
  - "Progressive Disclosure"
prerequisite:
  - "5.2 Custom Agents"
---

# 5.3a Skill Basics

> A Skill is an **on-demand** package of specialized domain knowledge defined in `SKILL.md`. Agents automatically discover and load Skills based on task semantics. This lesson is aligned with the OpenCode `v2.5.1` source code.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/03a-skills-basics-notes.mini.webp" alt="Skill Basics Study Notes" data-zoom-src="/images/5-advanced/03a-skills-basics-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Understand the core design philosophy behind Skills (progressive disclosure)
- Create `SKILL.md` files and directory structures compliant with OpenCode `v2.5.1`
- Precisely control Skill access using the ordered `permissions` rule array
- Distinguish when to use a Skill versus `AGENTS.md` / `CLAUDE.md`

---

## Why You Need Skills

### Your Current Challenge

```text
User: Help me query revenue data from our data warehouse

AI: I suggest running this SQL query...
SELECT * FROM revenue WHERE date > '2024-01-01'
```

The AI gives you generic SQL, because it doesn't know:
- What your table schemas look like
- How your company defines "revenue"
- That test accounts must be excluded
- Which summary table you should query

**Root Cause**: Every new session starts from scratch—the AI doesn't carry your team's domain knowledge.

### How Skills Solve It

```text
User: Help me query revenue data from our data warehouse

AI: [Automatically calls skill({ id: "sql-analysis" })]
I'll query the revenue data for you. Following your data guidelines:
- Use the monthly_revenue summary table
- Exclude test accounts (account != 'Test')
- Calculate revenue as ARR (monthly * 12)

SELECT ...
```

Skills package your specialized knowledge into modular resources that Agents can load on demand.

---

## Core Design Philosophy

### Progressive Disclosure

Instead of cramming everything into the context window up front, Skills use **layered loading**:

```text
┌─────────────────────────────────────────────────────────────────────┐
│ Layer 1: id + name + description (~100 words)                       │
│ → Always visible in <available_skills> to decide whether to load    │
├─────────────────────────────────────────────────────────────────────┤
│ Layer 2: SKILL.md body                                              │
│ → Loaded via the skill tool on match; holds core workflow & files   │
├─────────────────────────────────────────────────────────────────────┤
│ Layer 3: Detailed docs or scripts in references/ and subfolders     │
│ → Read or executed on demand only when specific details are needed  │
└─────────────────────────────────────────────────────────────────────┘
```

**Why this design?**

The context window is a finite, valuable resource. Dumping all your domain knowledge into every prompt causes:
- Excessive token consumption
- Diluted model attention
- Irrelevant details interfering with output quality

Progressive disclosure ensures the model loads only what the current task actually requires.

### Skill vs `AGENTS.md` / `CLAUDE.md`

| Feature | `AGENTS.md` / `CLAUDE.md` | Skill |
| --- | --- | --- |
| **When Loaded** | Always loaded into context | Loaded only when a task matches or explicitly invoked |
| **Scope** | Current project (or global instructions) | Reusable across projects; supports remote URL distribution |
| **Content Type** | Plain Markdown | Markdown + supporting docs + scripts and other assets |
| **Typical Use** | Project coding conventions, local commands, directory rules | Specialized domain knowledge, multi-step workflows |

**Rule of thumb**:
- Always-on project conventions (code style, branch naming, build commands) → `AGENTS.md` / `CLAUDE.md`
- Reusable specialized expertise (data analysis workflows, audit standards, release checklists) → Skill

---

## Skill Directory Structure

### Basic Structure

```text
.opencode/
└── skills/
    └── code-review/
        └── SKILL.md      # Skill definition file (must be uppercase)
```

> OpenCode `v2.5.1` supports both singular `skill/` and plural `skills/` directories. If you place a single `<id>.md` file directly in the Skill root directory (`depth === 0`), it is also recognized as a Skill with its filename as the `id`.

### Recommended Full Structure

```text
.opencode/
└── skills/
    └── sql-analysis/
        ├── SKILL.md              # Main file: workflow and key logic
        └── references/           # Detailed documentation (loaded on demand)
            ├── finance.md        # Finance table schemas
            ├── product.md        # Product table schemas
            └── examples.md       # Query examples
```

**Guideline**: Keep `SKILL.md` concise and place detailed material inside `references/` so the model reads it only when needed.

### OpenCode `v2.5.1` Search Locations

| Location | Scope | Description |
| --- | --- | --- |
| `.opencode/skills/<name>/SKILL.md` (and `.opencode/skill/`) | Current project | Project-specific skills, traversed upward to the Git root |
| `~/.config/opencode/skills/<name>/SKILL.md` (and `skill/`) | Global | Available across all projects |
| `$OPENCODE_CONFIG_DIR/skills/` (and `skill/`) | Custom directory | Additional config directory set via environment variable |
| `.claude/skills/<name>/SKILL.md`, `.agents/skills/<name>/SKILL.md` | Current project | Claude / Agents compatibility directories |
| `~/.claude/skills/<name>/SKILL.md`, `~/.agents/skills/<name>/SKILL.md` | Global | Claude / Agents compatibility directories |
| `skills` array in `opencode.json` | Config-specified | Mix local directory paths and remote `http(s)://` URLs directly |

> OpenCode `v2.5.1` includes built-in file watching (100ms debounce). Whenever you add or edit a `SKILL.md` file and save it, OpenCode automatically hot-reloads without a restart.

### Adding Extra Paths or Remote URLs in `opencode.json`

In `v2.5.1`, the top-level `skills` field is a string array (`string[]`) that accepts both local directories and remote Skill index URLs:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "skills": [
    "~/my-skills",
    "../shared-skills",
    "https://your-company.com/.well-known/skills/"
  ]
}
```

- Local paths support `~/` expansion (relative to your home directory) and paths relative to the current project directory.
- Entries starting with `http://` or `https://` are automatically fetched via the remote index protocol and cached under `~/.cache/opencode/skills/` (see [5.3c Skill Advanced Patterns](/en/5-advanced/03c-skills-patterns)).

### Nested Directory Support

OpenCode supports nested Skill directories up to a maximum scan depth of 6 levels (`MAX_DEPTH = 6`), automatically skipping hidden directories (names starting with `.`) and ignored directories such as `node_modules`:

```text
.opencode/
└── skills/
    └── audit/
        └── security/
            └── SKILL.md    # id is the directory name "security"; name can be overridden in frontmatter
```

### Project `references` Are Not a Skill's `references/`

A `references/` folder inside a Skill is just a conventional directory for that Skill's own supporting material. The top-level `references` field in `opencode.json` is a separate feature that registers local directories or Git repositories as external project context:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "references": {
    "backend": {
      "path": "../backend",
      "description": "Backend service source code"
    },
    "design-system": {
      "repository": "https://github.com/example/design-system.git",
      "branch": "main",
      "description": "Component library and design standards",
      "hidden": true
    }
  }
}
```

- Local entries use `path`; Git entries use `repository` with an optional `branch`.
- When `description` is present, the reference is listed in system context; `hidden: true` only hides it from autocomplete lists.

### Built-in Skills: `opencode` and `report`

OpenCode `v2.5.1` registers two built-in Skills by default (see `packages/core/src/plugin/skill.ts`):
- **`opencode`**: Answers questions about using and configuring OpenCode itself, migrating from V1 to V2, and developing plugins or SDK integrations.
- **`report`**: Collects runtime environment diagnostics and files OpenCode issues or bug reports through the GitHub CLI.

You can override either built-in Skill by creating a local directory with the same name.

---

## SKILL.md Format

<AdInArticle />

### Frontmatter Fields

```yaml
---
name: sql-analysis
description: Analyze business data including revenue, ARR, customer segmentation, product usage, and sales pipeline. Provides table schemas, metric definitions, required filters, and query patterns.
---
```

| Field | Required | Description |
| --- | --- | --- |
| `name` | No (recommended) | Display name; defaults to the directory name (or filename for single-file Skills) if omitted |
| `description` | No (**required for auto-triggering**) | Trigger criteria description; **omitted from `<available_skills>` when missing, so the model will not auto-trigger it** |
| `disable-model-invocation` | No | Set to `true` to prevent automatic model triggering (explicit user invocation only) |
| `metadata` | No | Custom key-value pairs; supports `metadata["opencode/autoinvoke"]: false` to disable auto-invocation |

> A Skill's invocation identifier `id` is determined by its file path: the directory name for `<dir>/SKILL.md`, or the filename (without `.md`) for a root single-file Skill `<id>.md`.

### Naming Conventions for `name` and Directories

Use lowercase letters, digits, and single hyphens (`kebab-case`) consistently for cross-platform and cross-tool compatibility:

```text
✓ code-review
✓ sql-analysis
✓ git-release
✗ Code_Review    ← Avoid uppercase letters and underscores
✗ sql--analysis  ← Avoid consecutive hyphens
✗ -review        ← Do not start with a hyphen
```

Reference regex: `^[a-z0-9]+(-[a-z0-9]+)*$`

### Writing `description` (The Key to Auto-Triggering)

`description` is the primary signal the model uses to decide whether to invoke a Skill automatically. Models rely on semantic understanding—not rigid keyword matching—to judge whether the current task needs a Skill.

**Poor example**:
```yaml
description: Helps work with documents
```
Problem: Too vague—the AI cannot tell when to trigger it.

**Good example**:
```yaml
description: |
  Extract tables from PDFs and convert them to CSV for data analysis workflows.
  Use when: filling PDF forms, batch processing PDF documents, extracting embedded PDF data.
  Do not use for: simple PDF viewing, basic format conversion, or PDF editing.
```

**Template for `description`**:
```yaml
description: |
  [One sentence summarizing the core capability]
  Provides: [Resources included in this Skill, such as table schemas, formulas, templates]
  Use when: [trigger scenario 1], [trigger scenario 2], [trigger scenario 3]
  Do not use for: [boundary scenario 1], [boundary scenario 2]
```

**Four elements of a strong `description`**:
1. **Specific capability**: What it does (extract tables, convert formats)
2. **Provided resources**: What it includes (table schemas, formulas, templates)
3. **Trigger scenarios**: When to invoke it (batch processing, form filling)
4. **Boundary constraints**: When not to invoke it (simple viewing)

### Complete Example

```markdown
---
name: sql-analysis
description: |
  Analyze business data: revenue trends, ARR calculations, customer segmentation, product usage, and sales pipeline.
  Provides: company table schemas, metric formulas, standard filters, and common query templates.
  Use when: writing SQL for business analysis, looking up company metric definitions, or querying the data warehouse.
  Do not use for: database administration, DDL changes, query performance tuning, or general SQL tutorials.
---

# SQL Analysis Skill

## Quick Workflow

When a user requests data analysis:

1. **Clarify requirements**
   - What time range? (Default: current year)
   - Which customer segment?
   - What decision will this analysis inform?

2. **Check existing dashboards**
   - Look in `references/dashboards.md` for ready-made reports
   - If one exists, guide the user to it first

3. **Choose the data source**
   - Prefer summary tables over raw event logs
   - Verify the table contains all required columns before querying

4. **Run the analysis**
   - Apply mandatory filters (such as excluding test accounts)
   - Cross-check results against known baselines

## Standard Query Filters

All revenue queries must:
- Exclude test accounts: `WHERE account != 'Test'`
- Use complete periods only: `WHERE month <= DATE_TRUNC(CURRENT_DATE(), MONTH)`

## ARR Calculation

- Monthly revenue to ARR: `monthly_revenue * 12`
- 7-day run rate: `rolling_7d * 52`

## Detailed Documentation

For table schemas and query patterns, refer to:
- **Revenue & Finance** → `references/finance.md`
- **Product Usage** → `references/product.md`
- **Sales Pipeline** → `references/sales.md`
```

Note: Keep only the workflow and core business rules in `SKILL.md`; place detailed table schemas inside `references/`.

---

## How Skills Are Discovered and Loaded

### Discovery Mechanism

OpenCode uses `SkillInstructions` to aggregate every Skill that is permitted by the active permission rules and enabled for auto-invocation into an `<available_skills>` block inside the system instructions:

```xml
<available_skills>
  <skill>
    <id>sql-analysis</id>
    <name>sql-analysis</name>
    <description>Analyze business data: revenue, ARR, customer segmentation...</description>
  </skill>
  <skill>
    <id>code-review</id>
    <name>code-review</name>
    <description>Perform code reviews covering conventions, bugs, performance, and security</description>
  </skill>
</available_skills>
```

### Loading Mechanism

When a user sends a message, the model semantically determines whether a Skill applies and invokes the `skill` tool with the `id` parameter:

```text
User message: Help me analyze last quarter's revenue data

AI decision: This is a data analysis task matching the sql-analysis Skill

AI call: skill({ id: "sql-analysis" })

Result: SKILL.md content and a sampled file list are loaded into context
```

### Output After Loading

```xml
<skill_content name="sql-analysis">
# Skill: sql-analysis

[Contents of SKILL.md]

Base directory for this skill: /path/to/.opencode/skills/sql-analysis
Relative paths in this skill (e.g., scripts/, reference/) are relative to this base directory.
Note: file list is sampled.

<skill_files>
<file>/path/to/.opencode/skills/sql-analysis/references/finance.md</file>
<file>/path/to/.opencode/skills/sql-analysis/references/product.md</file>
</skill_files>
</skill_content>
```

`Base directory for this skill` and `<skill_files>` (sampling up to 10 supporting files) tell the model exactly how to load relative-path files from `references/` on demand via the `read` tool.

---

## Permission Configuration

OpenCode `v2.5.1` uses the plural **`permissions`** ordered rule array to govern Skill access. Rules evaluate with **last-match-wins** semantics (place broad rules first and specific exceptions later). For the full permission model, see [5.5 Permission Control](/en/5-advanced/05-permissions) and [5.2c Agent Permissions & Security](/en/5-advanced/02c-agent-permissions).

### Global Permissions

Configure top-level `permissions` in `opencode.json`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    { "action": "skill", "resource": "*", "effect": "allow" },
    { "action": "skill", "resource": "internal-*", "effect": "deny" },
    { "action": "skill", "resource": "experimental-*", "effect": "ask" },
    { "action": "skill", "resource": "pr-review", "effect": "allow" }
  ]
}
```

| `effect` Value | Behavior |
| --- | --- |
| `allow` | Loads the Skill immediately without prompting |
| `ask` | Prompts the user for approval before loading |
| `deny` | Hides the Skill from `<available_skills>` and blocks loading |

> `resource` matches the Skill's `id` and supports `*` and `?` wildcards (for example, `internal-*` matches `internal-docs` and `internal-tools`).

### Overriding Permissions per Agent

**In a Markdown Agent** (`.opencode/agents/<name>.md`):

```yaml
---
description: Dedicated documentation Agent
permissions:
  - action: skill
    resource: "*"
    effect: deny
  - action: skill
    resource: "docs-*"
    effect: allow
---
```

**In `opencode.json`** (plural key `agents.<name>.permissions`):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "plan": {
      "permissions": [
        { "action": "skill", "resource": "internal-*", "effect": "allow" }
      ]
    }
  }
}
```

### Disabling the Skill Tool

For an Agent that should not use Skills at all, simply deny all resources for `action: "skill"`:

**Markdown approach**:

```yaml
---
permissions:
  - action: skill
    resource: "*"
    effect: deny
---
```

**JSON approach**:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "plan": {
      "permissions": [
        { "action": "skill", "resource": "*", "effect": "deny" }
      ]
    }
  }
}
```

With this rule in place, `Skill.available` filters out every Skill, so the Agent neither sees `<available_skills>` nor can invoke the `skill` tool.

---

## Simple Examples

### Translation Skill

```markdown title=".opencode/skills/translate/SKILL.md"
---
name: translate
description: Professional technical translation that preserves formatting and terminology. Use when translating technical docs, API references, and code comments.
---

# Translation Skill

## Translation Guidelines

1. Preserve the original formatting and paragraph structure
2. Keep proper nouns in the source language with annotations when helpful
3. Check the glossary for technical terminology
4. Proofread and polish after translating

## Output Format

Wrap the translated output in a code block, and annotate uncertain translations with the original text in parentheses.
```

### Brand Guidelines Skill

```markdown title=".opencode/skills/brand-guidelines/SKILL.md"
---
name: brand-guidelines
description: Apply official company brand colors and typography standards when creating documents, presentations, or UI designs that require the company's visual identity.
---

# Brand Guidelines Skill

## Colors

**Primary Colors**:
- Dark: `#141413` - Primary text and dark backgrounds
- Light: `#faf9f5` - Light backgrounds and text on dark surfaces
- Medium Gray: `#b0aea5` - Secondary UI elements

**Accent Colors**:
- Orange: `#d97757` - Primary accent
- Blue: `#6a9bcc` - Secondary accent
- Green: `#788c5d` - Tertiary accent

## Typography

- **Headings**: Poppins (fallback: Arial)
- **Body**: Lora (fallback: Georgia)

## Application Rules

- Use Poppins for headings (24pt and above)
- Use Lora for body copy
- Choose contrasting text colors automatically based on the background
```

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Skill won't load | Wrong casing on `SKILL.md` | Directory-based Skills must use uppercase `SKILL.md` (root single-file Skills use `<id>.md`) |
| Skill never auto-triggers | Missing `description` or `disable-model-invocation: true` is set | Add a clear `description` and verify auto-invocation isn't disabled |
| Task matches but doesn't trigger | `description` is too vague | Add concrete capabilities, trigger scenarios, and clear boundaries |
| Duplicate Skill `id` conflict | Same `id` defined in multiple places | Later-loaded entries override earlier ones; check directory and `skills` array order |
| Access denied | A `deny` rule matched in `permissions` | Review rule ordering in global `permissions` and `agents.<name>.permissions` |
| Skill directory not recognized | Nested deeper than 6 levels or inside a hidden directory | Keep depth within 6 levels and avoid subdirectories starting with `.` |

---

## Lesson Summary

You've learned:

1. **Core Skill philosophy**: Progressive disclosure and on-demand loading
2. **Directory layout and discovery**: `skills/<id>/SKILL.md` (plus `skill/` and root `<id>.md`) + `references/`, and the top-level `skills` array in `opencode.json`
3. **`SKILL.md` format**: `description` controls automatic triggering, while `disable-model-invocation` disables auto-invocation
4. **Writing `description`**: Specific capability + provided resources + trigger scenarios + boundary constraints
5. **Permission control**: Ordered `permissions` rule array + `agents.<name>.permissions` + wildcards
6. **Skill vs `AGENTS.md` / `CLAUDE.md`**: On-demand loading versus always-loaded context

---

## Next Lesson Preview

> Next, we'll explore advanced Skill techniques: three-layer progressive disclosure, executable scripts, a structured creation workflow, validation testing, and real-world examples.

[Continue Learning: 5.3b Advanced Skills](/en/5-advanced/03b-skills-advanced)

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| Skill directory & config loading, hot reload, `.claude`/`.agents` compatibility | [`packages/core/src/config/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/skill.ts#L71-L290) | 71-290 |
| Skill directory scanning (`MAX_DEPTH = 6`, single-file & `SKILL.md`) | [`packages/core/src/config/plugin/skill-scan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/skill-scan.ts#L7-L46) | 7-46 |
| `SKILL.md` frontmatter parsing & `autoinvoke` rules | [`packages/core/src/config/plugin/skill-file.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/skill-file.ts#L10-L62) | 10-62 |
| `<available_skills>` system instruction generation & permission filtering | [`packages/core/src/skill/instructions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/skill/instructions.ts#L16-L80) | 16-80 |
| `skill` tool definition, `id` parameter & permission checks | [`packages/core/src/tool/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/skill.ts#L10-L73) | 10-73 |
| `<skill_content>` output format & supporting file sampling | [`packages/core/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/skill.ts#L87-L184) | 87-184 |
| Built-in `opencode` and `report` Skill registration | [`packages/core/src/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/skill.ts#L28-L62) | 28-62 |
| Top-level `skills` and `references` schema in `opencode.json` | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L96-L107) | 96-107 |

</details>
