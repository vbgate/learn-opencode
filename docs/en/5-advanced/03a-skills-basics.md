---
title: "5.3a Skill Basics: Format & Permissions"
subtitle: "Encapsulating Reusable Domain Knowledge"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.3a"
duration: "22 minutes"
practice: "25 minutes"
level: "Advanced"
description: "Learn OpenCode v2 Skills: progressive disclosure, SKILL.md format, search paths, same-name precedence, permissions, MCP Server Skills, AGENTS.md vs Skills."
tags:
  - "Skill"
  - "Progressive Disclosure"
prerequisite:
  - "5.2 Custom Agents"
---

# 5.3a Skill Basics

> A Skill is a package of specialized knowledge that loads **on demand**, defined in `SKILL.md`. Agents automatically discover and load Skills based on task semantics. This lesson is aligned with the OpenCode `v2.6.3` source code.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/03a-skills-basics-notes.mini.webp" alt="Skill Basics Study Notes" data-zoom-src="/images/5-advanced/03a-skills-basics-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Understand the core design philosophy behind Skills (progressive disclosure)
- Create `SKILL.md` files and directory structures that conform to the OpenCode `v2.6.3` specification
- Explain the load order of each Skill directory and which Skill wins when two share the same name
- Precisely control Skill access with the ordered `permissions` rule array
- Use MCP Server Skills (`<server>:<skill>`), on by default in `v2.6.3`, with no experimental flag required
- Distinguish when to use Skills and when to use `AGENTS.md` / `CLAUDE.md`

---

## Why You Need Skills

### Your Current Challenge

```text
User: Help me query revenue data from our data warehouse

AI: I suggest this SQL query...
SELECT * FROM revenue WHERE date > '2024-01-01'
```

The AI offers a generic SQL pattern, but it doesn't know:
- What your table schemas look like
- How your company defines "revenue"
- That test accounts must be excluded
- Which summary table to use

**Root cause**: Every new conversation starts from scratch for the AI, with none of your team's expertise.

### How Skills Solve It

```text
User: Help me query revenue data from our data warehouse

AI: [Automatically calls skill({ id: "sql-analysis" })]
I'll query the revenue data for you. Per your data guidelines:
- Use the monthly_revenue summary table
- Exclude test accounts (account != 'Test')
- Calculate revenue as ARR (monthly * 12)

SELECT ...
```

Skills package your expertise as resources that Agents can call on demand.

---

## Core Design Philosophy of Skills

### Progressive Disclosure

Rather than stuffing everything into the context, Skills **load in layers**:

```text
┌───────────────────────────────────────────────────────────────────────────────┐
│ Layer 1: id + name + description (~100 words)                                 │
│ → Always visible in <available_skills> to decide whether to load              │
├───────────────────────────────────────────────────────────────────────────────┤
│ Layer 2: SKILL.md body                                                        │
│ → Loaded via the skill tool on match; includes main instructions and file list│
├───────────────────────────────────────────────────────────────────────────────┤
│ Layer 3: Detailed docs or scripts in companion directories such as references/│
│ → Read or executed on demand only when specific details are needed            │
└───────────────────────────────────────────────────────────────────────────────┘
```

**Why this design?**

The context window is a precious resource. Cramming all of your expertise into it leads to:
- Excessive token consumption
- Diluted model attention
- Irrelevant content interfering with the output

Progressive disclosure makes the model load only what the current task actually needs.

### Skill vs `AGENTS.md` / `CLAUDE.md`

| Feature | `AGENTS.md` / `CLAUDE.md` | Skill |
| --- | --- | --- |
| **When it loads** | Always loaded into the context | Loaded only when a task matches or on explicit invocation |
| **Scope** | Current project (or global instructions) | Reusable across projects; supports distribution via remote URLs |
| **Content type** | Plain Markdown | Markdown + companion docs + resource files such as scripts |
| **Typical use** | Project coding conventions, local commands, directory conventions | Specialized domain knowledge, multi-step workflows |

**Rule of thumb**:
- Project-specific, always-on conventions (code style, branch naming, build commands) → `AGENTS.md` / `CLAUDE.md`
- Reusable expertise (data analysis workflows, audit standards, release checklists) → Skill

---

## Skill Directory Structure

### Basic Structure

```text
.opencode/
└── skills/
    └── code-review/
        └── SKILL.md      # Skill definition file (must be uppercase)
```

> OpenCode `v2.6.3` supports both the singular `skill/` and the plural `skills/` directories. A single `<id>.md` file placed directly in the Skill root directory (`depth === 0`) is also recognized as a Skill, with its filename serving as the `id`.

### Recommended Full Structure

```text
.opencode/
└── skills/
    └── sql-analysis/
        ├── SKILL.md              # Main file: workflow and key logic
        └── references/           # Detailed docs (loaded on demand)
            ├── finance.md        # Finance table schemas
            ├── product.md        # Product table schemas
            └── examples.md       # Query examples
```

**Guideline**: Keep `SKILL.md` lean and put detailed material in `references/` for the model to read when needed.

### OpenCode `v2.6.3` Search Locations

| Location | Scope | Description |
| --- | --- | --- |
| `.opencode/skills/<name>/SKILL.md` (and `.opencode/skill/`) | Current project | Project-specific Skills; traversal goes upward from the current directory level by level all the way to the filesystem root, collecting the `.opencode` directory at every level |
| `~/.config/opencode/skills/<name>/SKILL.md` (and `skill/`) | Global | Available to all projects |
| `$OPENCODE_CONFIG_DIR/skills/` (and `skill/`) | Custom directory | An extra config directory specified through an environment variable |
| `.claude/skills/<name>/SKILL.md`, `.agents/skills/<name>/SKILL.md` | Current project | Claude / Agents compatibility directories |
| `~/.claude/skills/<name>/SKILL.md`, `~/.agents/skills/<name>/SKILL.md` | Global | Claude / Agents compatibility directories |
| `skills` array in `opencode.json` | Config-specified | Mix local directory paths and remote `http(s)://` URLs directly |
| Connected MCP servers | Depends on the server | On by default in `v2.6.3`; skill IDs take the form `<server>:<skill>`. See below |

> OpenCode `v2.6.3` has built-in file watching (100ms debounce). After you modify or add a `SKILL.md` and save, it hot-reloads automatically—no restart needed.

### Precedence of Same-Name Skills

When the same `id` appears in multiple sources, the rule is **later-loaded wins**: the loader deduplicates by `id` with a `Map`, so a source that comes later overrides an earlier one. From lowest to highest, the sources are:

| Order | Source | Description |
| --- | --- | --- |
| 1 (lowest) | Built-in `opencode` and `report` | Registered first by the internal plugin, so a local Skill with the same name can override them |
| 2 | `.claude/skills`, `.agents/skills` | The compatibility plugins run before the main loader |
| 3 | `~/.config/opencode/skill(s)` | The global layer |
| 4 | `.opencode/skill(s)` at each project level | Ancestor directories come first and the current directory last, so the current project takes precedence |
| 5 | System config directories | `/etc/opencode`, `/Library/Application Support/opencode`, `C:\ProgramData\opencode`; these form the enterprise-managed layer and come last among the auto-discovered directories |
| 6 (highest) | Directories or URLs in the `skills` array | Come after all auto-discovered directories, with later entries in the array taking precedence |

MCP Server Skills are the only exception: they **never override** an existing `id`; when names collide, the local Skill wins.

### Adding Extra Paths or Remote URLs in `opencode.json`

In `v2.6.3`, the top-level `skills` field is a string array (`string[]`) that accepts both local directories and remote Skill index URLs:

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

- Local paths support `~/` expansion (relative to the user's home directory) and paths relative to the current project directory.
- Entries starting with `http://` or `https://` are automatically fetched via the remote index protocol and cached under `~/.cache/opencode/skills/` (see [5.3c Skill Advanced Patterns](/en/5-advanced/03c-skills-patterns) for details).

### Nested Directory Support

OpenCode supports nested Skill directories with a maximum scan depth of 6 levels (`MAX_DEPTH = 6`), automatically skipping hidden directories (names starting with `.`) and ignored directories such as `node_modules`:

```text
.opencode/
└── skills/
    └── audit/
        └── security/
            └── SKILL.md    # id is the directory name "security"; name can be overridden in frontmatter
```

### Project `references` Are Not a Skill's `references/`

The `references/` directory inside a Skill is merely a materials folder that the Skill defines for itself. The top-level `references` in `opencode.json` is a different feature: it registers local directories or Git repositories as external project context:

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
      "description": "Components and design standards",
      "hidden": true
    }
  }
}
```

- Local entries use `path`; Git entries use `repository` with an optional `branch`.
- When `description` is present, the reference is listed in the system context; `hidden: true` only hides it from the completion list.

### Built-in Skills: `opencode` and `report`

`v2.6.3` registers two built-in Skills by default (see the source at `packages/core/src/plugin/skill.ts`):
- **`opencode`**: Answers questions about using and configuring OpenCode itself, migrating from V1 to V2, and plugin and SDK development.
- **`report`**: Collects runtime environment diagnostics and files OpenCode issues / bugs through the GitHub CLI.

You can override a built-in Skill with a local directory of the same name.

### Skills from MCP Servers (On by Default in `v2.6.3`)

Besides local directories and remote indexes, connected MCP servers can provide Skills too. As long as a server implements the MCP Skills extension (`io.modelcontextprotocol/skills`), OpenCode registers the skills it lists as `<server>:<skill>`, for example `team:deploy`.

::: warning No flag required as of `v2.6.3`
In `v2.5.1` and earlier, you had to set `experimental.mcp_skills: true` or the environment variable `OPENCODE_FLAGS=mcp_skills` to enable it. Since `v2.6.0`, MCP Server Skills are on by default and the `mcp_skills` flag has been deleted from the source code; writing either setting no longer has any effect.
:::

How it differs from a local Skill:

| Comparison | Local Skill | MCP Server Skill |
| --- | --- | --- |
| ID source | Directory name or filename | `<server>:<name>`; when the same server has skills with the same name, path segments tell them apart, e.g. `docs:billing.refunds` |
| File location | On-disk directory | Exists only in the registry; paths look like `skill://<id>/<file>` and are read with the `read` tool |
| When it's read | Hot-reloaded after saving | Only the catalog is fetched at connection time; a skill or file is fetched from the server only when used, with its size and digest verified |
| Permission resource | `id` | `id` as well as `<id>@<version>`; any file change produces a new version |
| Same-name conflict | Later-loaded overrides earlier | Never overrides an existing Skill |

When an MCP skill is loaded, a source hint line is added in front of the `SKILL.md` body: `This skill comes from MCP server "<server>", not from this machine.`

To get a confirmation prompt the first time each new version is loaded, add this rule (after any broader `skill` allow rule):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [{ "action": "skill", "resource": "*@sha256:*", "effect": "ask" }]
}
```

For how to configure the MCP servers themselves, see [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics).

---

<AdInArticle />

## SKILL.md Format

### Frontmatter Fields

```yaml
---
name: sql-analysis
description: Analyze business data including revenue, ARR, customer segmentation, product usage, and sales pipeline. Provides table schemas, metric definitions, required filters, and query patterns.
---
```

| Field | Required | Description |
| --- | --- | --- |
| `name` | No (recommended) | Display name; falls back to the directory name (or the single file's name) when omitted |
| `description` | No (**required for auto-triggering**) | Trigger-condition description; **without a `description`, the Skill never appears in the `<available_skills>` auto-trigger list** |
| `disable-model-invocation` | No | Set to `true` to stop the model from triggering it automatically (explicit user invocation only) |
| `metadata` | No | Custom key-value pairs; supports `metadata["opencode/autoinvoke"]: false` to control auto-invocation |

> A Skill's invocation identifier `id` is derived from its file path: the directory name for the directory form `<dir>/SKILL.md`, or the filename (without `.md`) for a single file `<id>.md` in the root directory.

::: warning Never start a frontmatter value with a quote and then keep going
`description: "Ship it" checklist` is invalid YAML, and OpenCode's auto-repair step skips values that begin with a quote, so the **entire Skill is silently dropped**: it's absent from `/skills` and the default log level says nothing at all (upstream [#77504](https://github.com/anomalyco/opencode/issues/77504), unfixed in `v2.7.0`). To keep the quotes, wrap the whole value in single quotes: `description: '"Ship it" checklist'` — or move the quotes into the middle of the value. Check this especially carefully for files copied from Claude Code or other agents.
:::

### Naming Conventions for `name` and Directories

Stick to lowercase letters, digits, and single hyphens (kebab-case) for cross-platform and cross-tool compatibility:

```text
✓ code-review
✓ sql-analysis
✓ git-release
✗ Code_Review    ← No uppercase letters or underscores
✗ sql--analysis  ← No consecutive hyphens
✗ -review        ← Do not start with a hyphen
```

Reference regex: `^[a-z0-9]+(-[a-z0-9]+)*$`

### Writing `description` (The Key to Auto-Triggering)

`description` is the core factor that determines whether the model invokes a Skill automatically. The model uses semantic understanding (not rigid keyword matching) to judge whether the current task needs a given Skill.

**Poor example**:
```yaml
description: Helps with documents
```
Problem: Too vague—the AI can't tell when to trigger it.

**Good example**:
```yaml
description: |
  Extract tables from PDFs and convert them to CSV for data analysis workflows.
  Use when: filling in PDF forms, batch processing PDF documents, extracting data embedded in PDFs.
  Do not use for: simple PDF viewing, basic format conversion, PDF editing.
```

**`description` template**:
```yaml
description: |
  [One sentence describing the core capability]
  Provides: [Resources the Skill includes, such as table schemas, formulas, templates]
  Use when: [trigger scenario 1], [trigger scenario 2], [trigger scenario 3]
  Do not use for: [boundary scenario 1], [boundary scenario 2]
```

**Four elements of a `description`**:
1. **Specific capability**: What it can do (extract tables, convert formats)
2. **Provided resources**: What it includes (table schemas, formulas, templates)
3. **Trigger scenarios**: When to use it (batch processing, form filling)
4. **Boundary constraints**: When not to use it (simple viewing)

### Complete Example

```markdown
---
name: sql-analysis
description: |
  Analyze business data: revenue trends, ARR calculations, customer segmentation, product usage, and sales pipeline.
  Provides: company table schemas, metric definition formulas, standard filters, and common query templates.
  Use when: writing SQL to analyze business data, understanding company metric definitions, querying the data warehouse.
  Do not use for: database administration, DDL operations, performance tuning, general SQL teaching.
---

# SQL Analysis Skill

## Quick Workflow

When the user requests data analysis:

1. **Clarify the requirements**
   - What time range? (Default: the current year)
   - Which customer segment?
   - What decision is this analysis for?

2. **Check existing dashboards**
   - Look in `references/dashboards.md` for a ready-made report
   - If one exists, guide the user to it first

3. **Choose the data source**
   - Prefer summary tables over raw event data
   - Confirm the table has the required columns before querying

4. **Run the analysis**
   - Apply the required filters (such as excluding test accounts)
   - Verify the results against known baselines

## Standard Query Filters

All revenue queries must:
- Exclude test accounts: `WHERE account != 'Test'`
- Use complete periods only: `WHERE month <= DATE_TRUNC(CURRENT_DATE(), MONTH)`

## ARR Calculation

- Monthly revenue to ARR: `monthly_revenue * 12`
- 7-day run rate: `rolling_7d * 52`

## Detailed Documentation

When you need table schemas and query patterns, refer to:
- **Revenue & Finance** → `references/finance.md`
- **Product Usage** → `references/product.md`
- **Sales Pipeline** → `references/sales.md`
```

Note: Keep only the workflow and key logic in `SKILL.md`; put the detailed table schemas in the `references/` directory.

---

## How Skills Are Discovered and Loaded

### Discovery Mechanism

OpenCode uses `SkillInstructions` to aggregate every Skill that the current permissions allow and that has auto-triggering enabled into an `<available_skills>` block in the system instructions:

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

When the user sends a message, the model judges semantically whether a Skill needs to be loaded and calls the `skill` tool (with `id` as the parameter):

```text
User message: Help me analyze last quarter's revenue data

AI decision: This is a data analysis task that matches the sql-analysis Skill

AI call: skill({ id: "sql-analysis" })

Result: The SKILL.md content and a sample of the directory's files are loaded into context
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

`Base directory for this skill` and `<skill_files>` (a sampled list of at most 10 supporting files) tell the model exactly how to read the relative-path files in `references/` on demand with the `read` tool.

---

## Permission Configuration

OpenCode `v2.6.3` uniformly uses the plural **`permissions`** ordered rule array to control Skill access, evaluated with **last-match-wins** semantics (broad rules first, specific exceptions later). For the full permission model, see [5.5 Permission Control](/en/5-advanced/05-permissions) and [5.2c Agent Permissions & Security](/en/5-advanced/02c-agent-permissions).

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
| `allow` | Loads the Skill immediately, without a prompt |
| `ask` | Prompts for approval before loading; the user confirms |
| `deny` | Hides the Skill from `<available_skills>` and refuses to load it |

> `resource` matches the Skill's `id` and supports the `*` and `?` wildcards (for example, `internal-*` matches `internal-docs` and `internal-tools`). An MCP skill's `id` contains a colon; to match it, write it as-is, for example `"resource": "team:deploy"`.

### Overriding Permissions per Agent

**In a Markdown Agent** (`.opencode/agents/<name>.md`):

```yaml
---
description: Agent dedicated to document processing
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

For an Agent that doesn't need Skills, simply set `deny` for all resources of `action: "skill"`:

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

With this configured, `Skill.available` filters out every Skill, so the Agent neither sees the `<available_skills>` list nor can call the `skill` tool.

---

## Simple Examples

### Translation Skill

```markdown title=".opencode/skills/translate/SKILL.md"
---
name: translate
description: Professional translation that preserves formatting and terminology. Use when translating technical docs, API docs, and code comments.
---

# Translation Skill

## Translation Guidelines

1. Preserve the original formatting and paragraph structure
2. Keep proper nouns in the source language and annotate them
3. Look up technical terms in the glossary
4. Read through and polish after translating

## Output Format

Wrap the translation in a code block, and put the original text in parentheses for any translation you are unsure about.
```

### Brand Guidelines Skill

```markdown title=".opencode/skills/brand-guidelines/SKILL.md"
---
name: brand-guidelines
description: Apply the company's official brand colors and typography standards. Use when creating documents, presentations, or interface designs that need the company's visual style.
---

# Brand Guidelines Skill

## Colors

**Primary colors**:
- Dark: `#141413` - Primary text and dark backgrounds
- Light: `#faf9f5` - Light backgrounds and text on dark
- Medium gray: `#b0aea5` - Secondary elements

**Accent colors**:
- Orange: `#d97757` - Primary accent
- Blue: `#6a9bcc` - Secondary accent
- Green: `#788c5d` - Tertiary accent

## Typography

- **Headings**: Poppins (fallback: Arial)
- **Body**: Lora (fallback: Georgia)

## Application Rules

- Use Poppins for headings (24pt and above)
- Use Lora for body text
- Choose text colors intelligently based on the background
```

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Skill won't load | Wrong casing for `SKILL.md` | The directory form must use uppercase `SKILL.md` (single files in the root directory use `<id>.md`) |
| A skill vanished from `/skills` with no error, and nothing in the default log | A frontmatter value **starts with a quote** and has text after it (e.g. `description: "Ship it" checklist`): that's invalid YAML, the auto-repair step skips exactly this shape, and the whole file is silently dropped (upstream [#77504](https://github.com/anomalyco/opencode/issues/77504), unfixed in `v2.7.0`) | Wrap the entire value in single quotes: `description: '"Ship it" checklist'`, or use a multi-line block scalar; run `OPENCODE_LOG_LEVEL=DEBUG opencode --standalone --print-logs debug agents` and `grep skipped` to find the dropped file — see [Troubleshooting Section 10](../appendix/troubleshoot#frontmatter-leading-quote-skipped) |
| Skill doesn't auto-trigger | `description` is missing or `disable-model-invocation: true` is set | Add a clear `description` and check whether auto-triggering is turned off |
| Task matches but it doesn't trigger | `description` is too vague | Add specific capabilities, trigger scenarios, and boundary descriptions |
| Same-name Skill conflict | The same `id` is defined in multiple places | Later-loaded overrides earlier; check each directory and the `skills` array order against the precedence table above |
| Access denied | A `deny` rule matched in `permissions` | Check the rule order in global `permissions` and `agents.<name>.permissions` |
| Skill directory not recognized | Nested more than 6 levels deep or placed in a hidden directory | Keep the depth within 6 levels and avoid subdirectories starting with `.` |
| `mcp_skills` is configured but has no effect | `v2.6.3` has removed that flag; MCP Server Skills are on by default | Remove `experimental.mcp_skills` and `OPENCODE_FLAGS=mcp_skills`; if they still don't show up, confirm the server supports `io.modelcontextprotocol/skills` and declares the `resources` capability |
| Reading an MCP skill file with `read_mcp_resource` is rejected | `skill://` paths are not MCP resources | Read the same path with the `read` tool instead |

---

## Lesson Summary

You learned:

1. **Core Skill philosophy**: Progressive disclosure, loading on demand
2. **Directory structure and discovery**: `skills/<id>/SKILL.md` (`skill/` and root-level `<id>.md` are also supported) + `references/`, plus the top-level `skills` array in `opencode.json`
3. **Same-name precedence**: Later-loaded overrides earlier; from lowest to highest: built-in → compatibility directories → global → project → system config directories → `skills` array
4. **`SKILL.md` format**: `description` controls auto-triggering, and `disable-model-invocation` turns off auto-invocation
5. **Writing a `description`**: Specific capability + provided resources + trigger scenarios + boundary constraints
6. **Permission control**: The ordered `permissions` rule array + `agents.<name>.permissions` + wildcards
7. **MCP Server Skills**: On by default in `v2.6.3`, with skill IDs of `<server>:<skill>`, no `mcp_skills` flag needed, and per-version authorization
8. **Skill vs `AGENTS.md` / `CLAUDE.md`**: On-demand loading vs always loaded

---

## Next Lesson Preview

> Next, we'll go deeper into advanced Skill usage: the three-layer progressive disclosure structure, executable scripts, the creation workflow, validation testing, and real-world examples.

[Continue Learning: 5.3b Advanced Skills](/en/5-advanced/03b-skills-advanced)

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.6.3` (tag `v2.6.3`, released on 2026-12-17). Every line number can be verified with `git -C opencode show v2.6.3:<path>`.

| Feature | File Path | Lines |
| --- | --- | --- |
| Skill source resolution (`skill` / `skills` directories, remote URLs, `~/` expansion) | [`packages/core/src/config/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/skill.ts#L116-L142) | 116-142 |
| Skill directory scanning and reading, hot reload (100ms debounce) | [`packages/core/src/config/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/skill.ts#L25-L69) / [`L144-L185`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/skill.ts#L144-L185) | 25-69, 144-185 |
| Same-name override: deduplicated by `id` with a `Map`, later-loaded wins | [`packages/core/src/config/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/skill.ts#L187-L228) | 187-228 |
| Loading of `.claude` / `.agents` compatibility directories | [`packages/core/src/config/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/skill.ts#L232-L290) | 232-290 |
| Skill directory scanning (`MAX_DEPTH = 6`, single files and `SKILL.md`, hidden directories skipped) | [`packages/core/src/config/plugin/skill-scan.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/skill-scan.ts#L7-L46) | 7-46 |
| `SKILL.md` frontmatter parsing and `autoinvoke` rules | [`packages/core/src/config/plugin/skill-file.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/skill-file.ts#L10-L62) | 10-62 |
| `<available_skills>` system instruction generation and permission filtering | [`packages/core/src/skill/instructions.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/skill/instructions.ts#L16-L80) | 16-80 |
| `skill` tool definition, the `id` parameter, and permission checks | [`packages/core/src/tool/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/skill.ts#L10-L73) | 10-73 |
| `<skill_content>` output format and supporting-file sampling | [`packages/core/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/skill.ts#L87-L184) | 87-184 |
| Virtual Skill files (`skill://` paths) and `read` support | [`packages/core/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/skill.ts#L90-L126) / [`L306-L317`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/skill.ts#L306-L317) | 90-126, 306-317 |
| Per-version skill authorization (`<id>@<version>`) and the MCP source hint | [`packages/core/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/skill.ts#L330-L341) | 330-341 |
| Built-in `opencode` and `report` Skill registration | [`packages/core/src/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/skill.ts#L28-L62) | 28-62 |
| Top-level `skills` and `references` schemas in `opencode.json` | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L96-L107) | 96-107 |
| Config directory discovery order (system, global, then project directories walking upward) | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L81-L193) | 81-193 |
| Walking upward until the filesystem root | [`packages/util/src/fs-util.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/util/src/fs-util.ts#L149-L172) | 149-172 |
| MCP Server Skills registered as `<server>:<skill>` and the disambiguation rule for duplicate names | [`packages/core/src/plugin/mcp-skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/mcp-skill.ts#L15-L138) / [`L217-L238`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/mcp-skill.ts#L217-L238) | 15-138, 217-238 |
| MCP skills unconditionally enabled (`skills: true`) | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L1048-L1057) | 1048-1057 |
| Internal plugin load order (built-in Skills in `pre`, config and MCP skills in `post`) | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L226-L305) | 226-305 |
| The interception hint `read_mcp_resource` gives for `skill://` paths | [`packages/core/src/tool/plugin/mcp-resource.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/mcp-resource.ts#L74-L80) | 74-80 |

</details>
