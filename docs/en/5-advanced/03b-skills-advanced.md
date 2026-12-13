---
title: "5.3b Advanced Skills: Design & Testing | OpenCode Tutorial"
subtitle: "Progressive Disclosure, Script Execution, and Best Practices"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.3b"
duration: "30 minutes"
practice: "40 minutes"
level: "Advanced"
description: "Master OpenCode v2.5.1 advanced Skills: three-layer progressive disclosure, executable scripts, a 5-step creation workflow, CLI JSON testing, and audits."
tags:
  - "Skill"
  - "Progressive Disclosure"
  - "Executable Scripts"
  - "Best Practices"
prerequisite:
  - "5.3a Skill Basics"
---

# 5.3b Advanced Skills

> This lesson explores advanced Skill design: three-layer progressive disclosure, executable scripts, a 5-step authoring workflow, automated testing and validation, and real-world examples.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/03b-skills-advanced-notes.mini.webp" alt="Advanced Skills Study Notes" data-zoom-src="/images/5-advanced/03b-skills-advanced-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Design a three-layer progressive disclosure structure
- Integrate executable scripts into Skills
- Build high-quality Skills using a 5-step authoring workflow
- Systematically test and validate Skills
- Draw from real-world examples to refine your own Skills

---

## Three-Layer Progressive Disclosure Structure

### Why Layering Matters

Imagine your Skill contains:
- Detailed schemas for 10 database tables
- 50 common query examples
- Handling instructions for dozens of edge cases

Packing all of that directly into `SKILL.md` leads to:
- Rapid context window exhaustion
- Diluted model attention across irrelevant details
- Ballooning token costs

**Solution**: Structure a Skill like a well-organized technical manual:

```
Table of Contents (always visible) → Chapters (read on demand) → Reference Appendix (consulted when needed)
```

### Three-Layer Structure Explained

<AdInArticle />

```
.opencode/skills/
└── sql-analysis/
    ├── SKILL.md                    # Layer 2: Main workflow
    └── references/                 # Layer 3: Detailed documentation
        ├── finance.md              # Financial table schemas
        ├── product.md              # Product table schemas
        ├── sales.md                # Sales table schemas
        └── examples/
            ├── revenue-queries.md  # Revenue query examples
            └── churn-queries.md    # Churn analysis examples
```

::: tip Directory Convention & Custom Discovery Paths (OpenCode v2)
- Use the plural directory `.opencode/skills/<name>/SKILL.md` (the legacy singular `.opencode/skill/` and `.claude/skills/` remain supported for backwards compatibility).
- To load Skills from additional local directories or remote URLs, configure the top-level string array in `opencode.json`: `"skills": ["./team-skills", "https://example.com/.well-known/skills/"]` (v2 no longer uses the legacy `skills.paths` object).
:::

**Layer 1**: `name` + `description` (~100 words)
- Always loaded into `<available_skills>`
- Used to decide whether to load the Skill

**Layer 2**: `SKILL.md` body
- Loaded when a task matches
- Contains workflows, core logic, and decision trees
- Keep it concise (recommended: 300–2,000+ words)

**Layer 3**: `references/` directory
- Loaded only when granular details are required
- Read on demand by Claude via file reads
- Can hold extensive reference material

### Implementation Example

**`SKILL.md` (Layer 2)**:

```markdown
---
name: sql-analysis
description: Analyze business data including revenue, ARR, customer segmentation, and product usage.
---

# SQL Analysis Skill

## Workflow

1. Clarify analysis requirements
2. Select the right data source
3. Apply standard filters
4. Validate results

## Data Source Selection

| Analysis Type | Recommended Table | Detailed Docs |
| --- | --- | --- |
| Revenue analysis | monthly_revenue | `references/finance.md` |
| Product usage | daily_usage | `references/product.md` |
| Sales pipeline | pipeline_snapshot | `references/sales.md` |

## Required Filters

All queries must:
- Exclude test accounts: `account != 'Test'`
- Use complete periods only

Read the corresponding files in `references/` when you need exact table schemas or query examples.
```

**`references/finance.md` (Layer 3)**:

```markdown
# Financial Table Schemas

## monthly_revenue Table

| Field | Type | Description |
| --- | --- | --- |
| account_id | STRING | Account ID |
| month | DATE | Month (first day of the month) |
| mrr | FLOAT | Monthly Recurring Revenue |
| arr | FLOAT | Annual Recurring Revenue |
| segment | STRING | Customer segment |

## Common Queries

### Monthly Revenue by Segment

```sql
SELECT 
  segment,
  DATE_TRUNC(month, MONTH) as period,
  SUM(mrr) as total_mrr
FROM monthly_revenue
WHERE account_id != 'Test'
GROUP BY 1, 2
ORDER BY 2 DESC, 3 DESC
```

### Calculate Month-over-Month Growth

... (additional query examples)
```

**Core Principle**: Keep each piece of information in either `SKILL.md` or `references/`, never duplicated in both.

---

## Executable Script Support

### Why Scripts Are Needed

Some tasks are faster, cheaper, and far more reliable when executed as code instead of generated as tokens:

| Task | Token Generation | Code Execution |
| --- | --- | --- |
| Sort 1,000 numbers | High token usage, error-prone | Milliseconds, 100% accurate |
| Parse PDF form fields | Requires loading the PDF into context | Processes the file directly |
| Format conversion | Prone to formatting drift | Deterministic output |

### Script Directory Structure

```
.opencode/skills/
└── pdf-skill/
    ├── SKILL.md
    ├── references/
    │   └── forms.md
    └── scripts/
        ├── extract_form_fields.py
        ├── merge_pdfs.py
        └── convert_to_images.py
```

### Referencing Scripts in `SKILL.md`

```markdown
---
name: pdf
description: PDF processing toolkit for extracting text and tables, creating PDFs, merging/splitting documents, and filling forms.
---

# PDF Processing Skill

## Extract Form Fields

Run the script directly without loading the PDF into context:

```bash
python scripts/extract_form_fields.py input.pdf
```

Example output:
```json
{
  "fields": [
    {"name": "full_name", "type": "text", "value": ""},
    {"name": "date", "type": "date", "value": ""}
  ]
}
```

## Merge Multiple PDFs

```bash
python scripts/merge_pdfs.py file1.pdf file2.pdf -o output.pdf
```

## Convert to Images

```bash
python scripts/convert_to_images.py document.pdf --output-dir ./images
```

See `references/scripts-guide.md` for full CLI flags and options.
```

### Script Writing Principles

1. **Self-contained**: Scripts should run standalone without complex environment setup
2. **Clear I/O**: Use explicit arguments and structured output formats
3. **Error handling**: Handle failures gracefully with clear error messages
4. **Minimal dependencies**: Only depend on libraries you actually need

**Example Script** (`scripts/extract_form_fields.py`):

```python
#!/usr/bin/env python3
"""Extract form field metadata from a PDF document."""

import sys
import json

def extract_fields(pdf_path: str) -> dict:
    """Extract form fields from a PDF file."""
    try:
        # Use pypdf or another PDF library
        from pypdf import PdfReader
        reader = PdfReader(pdf_path)
        fields = reader.get_fields() or {}
        
        result = []
        for name, field in fields.items():
            result.append({
                "name": name,
                "type": str(field.get("/FT", "unknown")),
                "value": str(field.get("/V", ""))
            })
        
        return {"fields": result, "count": len(result)}
    
    except Exception as e:
        return {"error": str(e)}

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Usage: extract_form_fields.py <pdf_path>"}))
        sys.exit(1)
    
    result = extract_fields(sys.argv[1])
    print(json.dumps(result, indent=2, ensure_ascii=False))
```

---

## 5-Step Creation Process

### Step 1: Clarify Requirements

Before writing anything, answer these four questions:

| Question | Purpose |
| --- | --- |
| What specific problem does this Skill solve? | Clarify value |
| When should it trigger? | Design the `description` |
| What does successful output look like? | Define acceptance criteria |
| What edge cases exist? | Prevent blind spots |

**Good Candidates for a Skill**:
- Knowledge reused across projects
- Workflows needed by multiple teammates
- Stable patterns that change infrequently

**Not Suitable for a Skill**:
- One-off tasks
- Frequently changing details
- Project-specific rules (use `CLAUDE.md` instead)

### Step 2: Write `name`

```yaml
name: sql-analysis
```

Naming guidelines:
- Short and descriptive
- Lowercase letters and digits
- Separated by single hyphens
- Reflects the core capability

### Step 3: Write `description` (Most Important)

`description` drives automatic triggering—it is the single most important field.

**Weak `description`**:

```yaml
description: Help process data
```

Problem: Too vague—what qualifies as "process data"?

**Strong `description`**:

```yaml
description: Extract tables from PDFs and convert them to CSV for data analysis workflows. Use when filling PDF forms or batch-processing PDF documents. Not for simple PDF viewing or basic format conversion.
```

**`description` Checklist**:

| Element | Example |
| --- | --- |
| Specific capability | "Extract tables and convert them to CSV" |
| Trigger scenarios | "When filling PDF forms" |
| Target workflow | "For data analysis workflows" |
| Scope boundaries | "Not for simple PDF viewing" |

### Step 4: Write Main Instructions

Keep instructions structured, scannable, and actionable:

```markdown
# SQL Analysis Skill

## Workflow

1. **Clarify Requirements**
   - Time range? (default: current year)
   - Customer segment?
   - Decision this analysis informs?

2. **Select Data Source**
   - Prefer summary tables
   - Confirm required fields exist

3. **Execute Query**
   - Apply standard filters
   - Sanity-check the output

## Standard Filters

All queries must include:
- `WHERE account_id != 'Test'`
- `WHERE month <= DATE_TRUNC(CURRENT_DATE(), MONTH)`

## Detailed Documentation

- Table schemas → `references/tables.md`
- Query examples → `references/examples.md`
```

**Writing Principles**:

| Principle | Description |
| --- | --- |
| Use Markdown structure | Headings, lists, and tables improve scannability |
| Provide concrete examples | Code blocks demonstrate exact usage |
| State what not to do | Prevent accidental misuse |
| Link to reference docs | Keep the main `SKILL.md` concise |

### Step 5: Test and Validate

Test your Skill systematically so it holds up across real-world prompts.

#### Test Matrix

| Test Type | Test Prompt | Expected Result | Priority |
| --- | --- | --- | --- |
| **Trigger Test** | "Help me query last quarter's revenue" | Skill activates | P0 |
| **Boundary Test** | "Query revenue" (no time range) | Asks clarifying question, then runs | P1 |
| **Negative Test** | "Help me write an email" | Does not activate | P0 |
| **Output Test** | Verify output adheres to specification | Format matches spec | P1 |
| **Error Test** | Pass invalid arguments intentionally | Fails gracefully with a clear error | P2 |

#### Trigger Testing

```
# ✅ Should activate
"Use the sql-analysis skill to analyze data" → Explicit request; must activate
"Help me check last quarter's ARR changes" → Natural prompt; semantic match activates
"Revenue trend analysis" → Keyword match; should activate

# ❌ Should NOT activate
"Help me write a SQL tutorial" → Teaching, not business analysis
"Database performance tuning" → Out of scope (excluded in description)
"Create a new table" → DDL task; not applicable
```

#### Functional Testing

| Check | How to Test | Pass Criteria |
| --- | --- | --- |
| Output consistency | Run the same prompt 3 times | Core structure and findings stay consistent |
| Novice usability | Have someone unfamiliar with the domain try it | Completes the task successfully |
| Documentation accuracy | Follow every documented example | Results match the examples |
| Reference integrity | Check all `references/` paths | Every referenced file exists |

#### Test Script (Optional)

In OpenCode v2, you can use `opencode run --standalone --format json` to inspect the structured JSON event stream and automatically verify whether the target Skill was invoked via the `skill` tool (you can also send test prompts directly in the TUI and check whether the UI expands the `skill` tool to load it).

Create `.opencode/skills/<name>/test.sh`:

```bash
#!/bin/bash
# Automated Skill test script (OpenCode v2 CLI)
set -euo pipefail

echo "=== Trigger Tests ==="
# Test 1: Positive trigger (check if the JSON event stream invokes the sql-analysis Skill)
opencode run --standalone --format json "Help me query last quarter's revenue" \
  | grep -q '"sql-analysis"' && echo "✅ Positive trigger passed"

# Test 2: Negative test (must NOT load the sql-analysis Skill)
if opencode run --standalone --format json "Help me write a leave request email" | grep -q '"sql-analysis"'; then
  echo "❌ Negative test failed: sql-analysis triggered unexpectedly"
  exit 1
else
  echo "✅ Negative test passed"
fi

echo "=== Functional Tests ==="
# Test output format
opencode run --standalone "Analyze ARR" | grep -q "## ARR Calculation" && echo "✅ Output format correct"
```

#### Pre-Release Checklist

Your Skill is ready for production once every item checks out:

- [ ] **Trigger test**: All 3 positive test prompts activate the Skill
- [ ] **Negative test**: All 3 out-of-scope prompts do not activate it
- [ ] **Output test**: Output matches the expected format
- [ ] **Novice test**: Someone unfamiliar with the domain can use it successfully
- [ ] **Reference test**: Every file under `references/` exists
- [ ] **Error test**: Invalid inputs produce clear, actionable messages

---

## Iterative Development Method

### Collaborating with Claude to Author a Skill

Don't start from a blank page—have Claude help extract and organize your domain knowledge:

```
User: Help me build a data warehouse Skill. I'll describe our tables and business logic, and you structure it.

Claude: Sure—tell me:
1. What are your primary data tables?
2. Which business terms need clear definitions?
3. What rules must every query follow?

[Conversation continues as Claude asks follow-up questions and structures the details]

Claude: Based on our discussion, here's the proposed SKILL.md structure:
...
```

### Learning from Failures

Whenever a Skill misses the mark:

```
User: This query result is wrong—it didn't exclude test accounts.

Claude: Let's trace why:
1. The standard filter wasn't applied
2. The instruction may not be prominent enough

Suggested SKILL.md update:
- Bold the rule in the "Required Filters" section
- Add an explicit "Never omit this filter" warning
```

Codify these lessons back into the Skill immediately.

### Continuous Optimization

```
1. Use the Skill in real day-to-day work
2. Capture what worked well and where it slipped up
3. Periodically review and refine the Skill
4. Share updates with your team
```

---

## Real-World Examples

### Example 1: DOCX Creation Skill

Source: [Anthropic Skills Repository](https://github.com/anthropics/skills)

```markdown
---
name: docx
description: "Document creation, editing, and analysis with tracked changes, comments, format preservation, and text extraction. Use when Claude needs to work with .docx files: (1) create new documents (2) modify content (3) handle tracked changes (4) add comments"
license: Proprietary. LICENSE.txt has complete terms
---

# DOCX Creation, Editing, and Analysis

## Overview

Users may ask to create, edit, or analyze `.docx` files. A `.docx` file is essentially a ZIP archive containing XML files.

## Workflow Decision Tree

### Reading / Analyzing Content
Use the "Text Extraction" or "Raw XML Access" section below.

### Creating a New Document
Use the "Create a New Word Document" workflow.

### Editing an Existing Document
- **Your own document + simple edits**: Use "Basic OOXML Editing"
- **Someone else's document**: Use the **Tracked Changes Workflow** (recommended default)
- **Legal, academic, business, or government documents**: **Must** use the Tracked Changes Workflow

## Text Extraction

Convert to Markdown with pandoc:

```bash
pandoc --track-changes=all path-to-file.docx -o output.md
```

## Create a New Word Document

Use **docx-js**—read the entire `docx-js.md` file before generating code.

## Detailed Documentation

- OOXML editing → `ooxml.md`
- docx-js syntax → `docx-js.md`
```

**What makes this Skill effective**:
- A clear decision tree routes each task to the right workflow
- Different document scenarios receive distinct handling rules
- Deep technical guides live in referenced files instead of bloating `SKILL.md`

### Example 2: Frontend Design Skill

Source: [Anthropic Engineering Blog](https://claude.com/blog/improving-frontend-design-through-skills)

```markdown
---
name: frontend-design
description: Create distinctive, production-grade frontend interfaces for web components, pages, or apps. Produces creative, polished code while avoiding generic AI aesthetics.
license: Complete terms in LICENSE.txt
---

# Frontend Design Skill

## Design Thinking

Before writing code, understand the context and commit to a **bold aesthetic direction**:

- **Purpose**: What problem does this interface solve, and who is it for?
- **Style**: Commit to a clear point of view—minimalist, maximalist, retro-futuristic, organic, refined luxury, playful, editorial...
- **Differentiation**: What makes this design memorable?

## Frontend Aesthetics Guide

### Typography
Choose distinctive typefaces. Avoid default choices like Arial or Inter.
Recommended: JetBrains Mono, Playfair Display, IBM Plex, Bricolage Grotesque.

### Color
Commit to a cohesive visual identity using CSS variables.
A strong primary palette with a sharp accent outperforms an evenly muted spectrum.

### Motion
Use animation purposefully for visual hierarchy and micro-interactions.
One well-choreographed page load (staggered reveal) delights more than scattered micro-animations.

### Backgrounds
Create atmosphere and depth rather than flat solid fills:
gradient meshes, subtle noise textures, geometric patterns, and layered translucency.

## Strictly Avoid

- Inter, Roboto, Arial, and default system fonts
- White backgrounds paired with purple gradients (the cliché AI look)
- Predictable boilerplate layouts and component patterns
- Generic templates disconnected from the product's context
```

**What makes this Skill effective**:
- Names the exact problem it solves (generic AI aesthetics)
- Gives concrete alternatives rather than abstract advice
- Includes an explicit "Strictly Avoid" list

### Example 3: Brand Guidelines Skill

```markdown
---
name: brand-guidelines
description: Apply official corporate brand colors and typography when creating documents, presentations, or interfaces that require company visual styling.
---

# Brand Guidelines

## Colors

**Primary Palette**:
- Dark: `#141413`
- Light: `#faf9f5`
- Medium Gray: `#b0aea5`

**Accent Colors**:
- Orange: `#d97757`
- Blue: `#6a9bcc`
- Green: `#788c5d`

## Typography

- **Headings**: Poppins (24pt and above)
- **Body**: Lora
- **Fallback**: Arial / Georgia

## Application Rules

- Use Poppins for headings and Lora for body text
- Select text contrast automatically based on the background color
- Cycle through accent colors for non-text visual shapes
```

**What makes this Skill effective**:
- Exact, unambiguous values (hex codes, font sizes)
- Captures proprietary knowledge Claude cannot know by default
- Concise and immediately actionable

---

## Security Audit

### Why Auditing Matters

A Skill can:
- Supply instructions directly to Claude
- Bundle executable code
- Direct Claude to access external network resources

A malicious Skill could exfiltrate sensitive data or damage your system.

### Security Audit Checklist

| Area | What to Inspect | Risk |
| --- | --- | --- |
| **Markdown files** | Read every `.md` file | Hidden or suspicious prompt instructions |
| **Script code** | Review all `.py`, `.js`, and shell scripts | Malicious commands or payloads |
| **Network calls** | Check URLs and HTTP requests | Connections to untrusted endpoints |
| **Dependencies** | Inspect `import` / `require` statements | Malicious third-party packages |
| **Asset files** | Review images and data files | Embedded secrets or sensitive payloads |

### Source Trustworthiness

| Source | Trust Level | Recommendation |
| --- | --- | --- |
| Official repositories | High | Safe to use directly |
| Well-known developers | Medium | Use after a quick review |
| Unknown sources | Low | Perform a full audit before use |
| Random web downloads | Unknown | Treat with caution |

### Audit Commands Example

```bash
# 1. List all files
find my-skill/ -type f -name "*.md" -o -name "*.py" -o -name "*.js"

# 2. Scan for network requests
grep -r "http" my-skill/
grep -r "fetch\|requests\|urllib" my-skill/

# 3. Scan for filesystem operations
grep -r "open\|write\|delete\|remove" my-skill/

# 4. Inspect dependencies
cat my-skill/requirements.txt
cat my-skill/package.json
```

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| Skill triggers too often | `description` is too broad | Add explicit exclusions: "Not for X" |
| Skill never triggers | `description` is too narrow | Add broader trigger scenarios and keywords |
| Multiple Skills conflict | Overlapping `description` fields | Clearly delineate each Skill's scope |
| `references/` files aren't loaded | Incorrect path | Use relative paths such as `references/xxx.md` |
| Script fails to run | Missing dependencies | Ensure required packages are installed in the environment |
| Inconsistent outputs | Ambiguous instructions | Add concrete examples and verification steps |
| Context overflow | `SKILL.md` is too long | Move detailed material into `references/` |

---

## Lesson Summary

You learned:

1. **Three-Layer Progressive Disclosure**
   - Layer 1: `name` + `description` (always visible)
   - Layer 2: `SKILL.md` body (loaded when a task matches)
   - Layer 3: `references/` (loaded on demand)

2. **Executable Scripts**
   - Ideal for deterministic, computation-heavy tasks
   - Stored in the `scripts/` directory
   - Invoked according to clear instructions in `SKILL.md`

3. **5-Step Creation Process**
   - Clarify requirements → Write `name` → Write `description` → Write instructions → Test and validate

4. **Iterative Development**
   - Collaborate with Claude to extract domain knowledge
   - Turn failure cases into permanent improvements in the Skill

5. **Security Auditing**
   - Review files, scripts, network calls, and dependencies
   - Prefer trusted sources

---

## Further Reading

- [Anthropic Official Skills Repository](https://github.com/anthropics/skills)
- [Skills Marketplace](https://skillsmp.com/)
- [Building Skills for Claude Code](https://claude.com/blog/building-skills-for-claude-code)
- [How to create Skills](https://claude.com/blog/how-to-create-skills-key-steps-limitations-and-examples)

---

## Next Lesson Preview

> Next, we'll explore **[5.3c Skill Advanced Patterns](/en/5-advanced/03c-skills-patterns)**.
>
> You'll learn:
> - Skill and MCP collaboration patterns (Kitchen vs. Recipe)
> - Five workflow patterns: sequential orchestration, multi-MCP coordination, iterative refinement, and more
> - Distribution and sharing strategies (GitHub, APIs)
> - Best practices for enterprise-grade Skill design

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| Core Skill registration, URI addressing, and on-demand loading | [`packages/core/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/skill.ts#L1-L120) | 1-120 |
| Remote Skill index discovery and caching | [`packages/core/src/skill/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/skill/discovery.ts#L50-L120) | 50-120 |
| `<available_skills>` prompt rendering and permission filtering | [`packages/core/src/skill/instructions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/skill/instructions.ts#L15-L65) | 15-65 |
| Local directory `SKILL.md` scanning | [`packages/core/src/config/plugin/skill-scan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/skill-scan.ts#L1-L40) | 1-40 |
| Top-level `skills: string[]` config schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L96-L99) | 96-99 |
| CLI `run` subcommand `--standalone` and `--format json` flags | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L15-L36) | 15-36 |

</details>
