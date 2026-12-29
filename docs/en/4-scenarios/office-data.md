---
title: "C2 Data Processing: CSV/JSON Analysis, Cleaning & Reports"
subtitle: "CSV/JSON Analysis, Cleaning, and Report Generation"
course: "OpenCode Practical Course"
stage: "Stage 4"
lesson: "C2"
duration: "20 minutes"
practice: "25 minutes"
level: "Beginner"
description: "Learn to analyze CSV, JSON, and PDF statements in OpenCode v2: verify rules in Plan mode, run shell stats, build reports, set permissions, and /automation."
tags:
  - "Data"
  - "CSV"
  - "JSON"
  - "Reports"
  - "Office Productivity"
prerequisite:
  - "C1 File Organization"
---

# C2 Data Processing

> 💡 **TL;DR**: Stop wrestling with VLOOKUP and Python syntax—let OpenCode inspect CSV, JSON, and even PDF statements directly, run exact calculations via local scripts, filter records in one step, and generate readable reports.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/4-scenarios/office-data-notes.mini.webp"
     alt="C2 Data Processing Study Notes"
     data-zoom-src="/images/4-scenarios/office-data-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Quickly inspect unfamiliar CSV and JSON schemas to catch missing values, duplicate rows, and unit/definition mismatches
- Have AI write scripts for full-dataset statistics and conditional filtering—ending "LLM mental math" errors for good
- Hand PDF financial statements or dashboard screenshots straight to AI to extract structured line items
- Export Excel-friendly CSVs, clean JSON files, and presentation-ready Markdown or HTML reports in one pass
- Pair OpenCode Desktop drag-and-drop with `/automation` so recurring weekly and monthly reports generate on schedule

---

## Your Current Struggles

- You export a sales ledger or ops table with thousands of rows, and pivot tables or formulas break as soon as you edit them
- Your manager wants a monthly review report this afternoon, and just verifying metric definitions and formatting eats half the day
- Vendors send PDF statements or system screenshots, leaving you retyping rows into a spreadsheet by hand

---

## When to Use This Approach

- When you need to: clean tables quickly, compute metrics, convert formats, and deliver analysis reports
- And you don't want to: learn nested Excel formulas on the fly or hand-write Python scripts from scratch

---

## 🎒 Before You Start

> Make sure you have completed the following:

- [ ] Completed [C1 File Organization](/en/4-scenarios/office-files)
- [ ] Prepared a CSV or JSON data file (for example, an exported order table `sales.csv`)
- [ ] (Optional) Skimmed [2.1c AI's Basic Tools](/en/2-daily/01c-basic-tools) to see how file and script tools split the work

---

## Core Concept

### The Four-Step Safe Data Processing Workflow

```text
1. Inspect fields & metric definitions (Plan preview) → 2. Confirm calculation rules → 3. Run full-dataset scripts (Build) → 4. Export new files & reports
```

In OpenCode `v2.5.1`, the AI mainly relies on these four built-in tools behind the scenes when handling data. Knowing their boundaries helps you avoid miscalculations and silent truncation:

| Tool | Purpose | Key Limits (OpenCode `v2.5.1`) |
| --- | --- | --- |
| `read` | Reads CSV/JSON, directories, and multimodal files | Supports file and directory pagination with **1-based** `offset`, capped at **2,000 lines / 50 KiB** per call; also natively reads **PDFs and common images up to 20 MiB** (statements and table screenshots work out of the box). |
| `shell` | Runs Python / Node / CLI data processing scripts | Replaces the v1 `bash` tool; supports `workdir` to target a directory, defaults to a **2-minute** timeout (automatically moving long commands to the background and notifying you when done), and caps output preview at **2,000 lines / 50 KiB** while saving full results to disk. |
| `write` / `edit` | Writes filtered outputs, cleaning scripts, or Markdown/HTML reports | Governed uniformly under the `edit` permission; always export to new files instead of overwriting raw tables. |
| Code Mode `fetch()` (formerly `webfetch`) | Fetches public web pages or HTTP endpoints | Since `v2.7.0` the standalone `webfetch` tool is gone; use the standard `fetch()` inside an `execute` script instead: `http://` and `https://` only (URLs cannot contain embedded credentials), **30-second** default timeout, up to **20** redirects, and the raw `Response` is returned (no automatic Markdown conversion). |

::: tip 💡 Two Painless Ways to Feed Data to OpenCode
- **Terminal (TUI)**: Start `opencode` inside your data folder and type `@sales.csv` to reference the file. For large tables with tens of thousands of rows, let AI inspect the first 100 rows to confirm column names, then run a script via `shell` to compute across the entire file.
- **Desktop App (Desktop)**: Prefer not to type paths in the terminal? Open [OpenCode Desktop](/en/2-daily/07-desktop-app) and **drag and drop** `sales.csv`, `orders.json`, PDF statements, or Excel screenshots straight into the composer. Images and PDFs are parsed inline, while local CSV/JSON data files are attached as paths for AI tools to read—never stuffing tens of thousands of rows into the chat window and freezing the UI.
:::

### Common Office Data Tasks

| Task Type | Typical Examples |
| --- | --- |
| Data health check | Inspect total row count, column types, nulls, anomalous amounts, and duplicate orders |
| Statistical analysis | Total revenue, average order value, Top 10 products, and month-over-month trends |
| Conditional filtering | Extract high-value orders, specific regions, or date ranges and save to new tables |
| Format conversion | Convert CSV to JSON, merge multiple monthly sheets, or export UTF-8 BOM CSVs that open cleanly in Excel |
| Report generation | Produce structured Markdown monthly reports or single-file HTML dashboards with charts |

---

## Follow Along

### Step 1: Audit Data Structure and Align Metric Definitions

**Why**  
The most common data-analysis failure isn't arithmetic—it's AI guessing column names incorrectly or mixing up units (such as mistaking cents for whole currency units, or counting refunded orders as revenue).

Open your data folder in the terminal and launch OpenCode (or open the folder in Desktop and drag `sales.csv` in):

```bash
cd ~/data  # Replace with your data directory
opencode
```

Before running any analysis, press **`Shift+Tab`** to switch to **`plan`** mode (in `v2.5.1`, cycling primary agents defaults to `Shift+Tab`, not the legacy `Tab`). In `plan` mode, AI stays read-only and won't accidentally overwrite your raw spreadsheet.

Send your first prompt:

```text
@sales.csv Run a quick health check on this sales table first (read-only—do not modify any files):
1. How many rows are in the file (if it exceeds 2,000 lines and gets truncated, explain why and suggest counting accurately with a script)
2. List all columns (fields) and restate your understanding of each column's meaning and unit
3. Check for null values, inconsistent date formats, or clearly anomalous amounts
```

**What you should see**: The AI outputs a column overview, sample values, and any dirty-data findings, then confirms definitions with you (for example: "The `amount` column appears to be in whole currency units—should we exclude orders with status `refunded`?").

---

### Step 2: Run Exact Statistics (Scripted Math, Not AI Mental Math)

**Why**  
Once a table grows past a few dozen rows, asking an LLM to add numbers by eye easily skips rows or drifts off. The reliable workflow is having AI write a short script, execute it locally via `shell` for exact results, and then summarize the insights for you.

Once your definitions are aligned, press **`Shift+Tab`** to switch back to **`build`** mode and send:

```text
Definitions confirmed: amount is in whole currency units, and exclude "refunded" orders from calculations.
Write a script and run it via shell to compute exact full-dataset statistics on @sales.csv (do not sample or estimate):
1. Total revenue and valid order count
2. Average order value
3. Top 5 products by revenue
4. Monthly sales trend and month-over-month change
```

**What you should see**: The AI runs a local script to calculate exact figures to two decimal places and presents them in clean tables.

::: tip 💡 What if you received a PDF statement or dashboard screenshot?
If finance sent a PDF statement or back-office screenshot (up to 20 MiB), skip manual retyping: drag the file straight into the OpenCode Desktop input box, or in the terminal type `@march_statement.pdf Use read to extract the line items and organize them into clean_items.csv`. Once converted to CSV, it plugs directly into this entire analytics and reporting workflow.
:::

---

<AdInArticle />

### Step 3: Filter by Criteria and Export Safely

**Why**  
Business reviews often require slicing specific customer segments or high-value orders out of a master sheet to send to teammates for follow-up.

```text
Using a script on @sales.csv, filter the following records and save each set to a new file (never modify the original sales.csv):
1. Orders with revenue over 1,000 → high_value_orders.csv
2. Orders placed in January this year from Beijing customers → bj_jan_orders.csv
Print the row count and total amount of each new file so I can verify.
```

::: warning ⚠️ Protect Raw Data: Add Guardrails with `permissions`
When working with production financial sheets or customer records, add `v2.5.1`'s top-level plural **`permissions`** ordered rule array to your project's `opencode.json` (replacing legacy `"permission": { ... }`). Rules are evaluated **top to bottom, with later matching rules overriding earlier ones**:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    // Confirm before writing or modifying any file to protect raw tables
    { "action": "edit", "resource": "*", "effect": "ask" },
    // Review data-processing commands before shell executes them
    { "action": "shell", "resource": "*", "effect": "ask" },
    // Prevent scripts from reading or writing outside the current data folder
    { "action": "external_directory", "resource": "*", "effect": "ask" }
  ]
}
```

Two practical reminders:
1. **Cross-directory protection (`external_directory`)**: OpenCode `v2.5.1`'s built-in baseline starts with `* -> allow`. Adding `{ "action": "external_directory", "resource": "*", "effect": "ask" }` ensures a confirmation prompt whenever a script attempts to write outside your data folder or read files from another directory.
2. **Built-in `.env` secret protection**: If your data folder happens to hold a `.env` file with database credentials, OpenCode `v2.5.1` prompts with `ask` by default before reading `*.env` and `*.env.*` (only allowing template files like `*.env.example` automatically), so secrets won't silently enter context.

For full permission rule syntax, see [5.5 Permission Control](/en/5-advanced/05-permissions).
:::

---

### Step 4: Generate a Readable Report in One Shot

**Why**  
After crunching the numbers, you still need to drop them into a weekly update, monthly review, or team shareout. Having AI write a neatly formatted deliverable directly saves the most time.

```text
Based on the exact statistics we just calculated, generate a monthly sales report saved as monthly_report.md with this structure:

## Sales Overview
- Monthly total revenue, valid order count, and average order value
- Month-over-month growth rate

## Product Analysis
- Top 10 products by revenue (table including percentage share)
- Brief summary of top-performing categories

## Regional Analysis
- Revenue ranking table by region

## Anomalies & Actionable Recommendations
- List 3 concrete business observations backed by the data
```

::: tip 💡 Want visual charts ready to share with leadership?
If you'd like bar and line charts in your report, just add one follow-up prompt:

`Using these same statistics, generate a self-contained offline monthly_dashboard.html containing a monthly trend line chart and a category-share bar chart.`

Double-click `monthly_dashboard.html` afterward to view clean visual charts right in your browser—and grab crisp screenshots for your slide deck too.
:::

---

### Step 5: Multi-Format Conversion (Fixing Excel Garbled Characters)

**Why**  
Business teammates can't easily open system-exported JSON files, and double-clicking a plain UTF-8 CSV in Windows Excel often produces garbled text. One prompt solves both.

```text
Convert @sales.csv as follows (leave the original file untouched):
1. Export a cleanly structured JSON file saved as sales.json
2. Extract deduplicated customer records into customers_excel.csv using UTF-8 with BOM encoding so Windows Excel opens non-ASCII characters cleanly on double-click
```

---

## Advanced: Fetch Online Data, Reusable Scripts & Scheduled Reports

### 1) Fetch Public Web Data with Code Mode `fetch()`

Beyond local spreadsheets, you can have OpenCode pull tables or announcements directly from public web pages and convert them into structured datasets. Since `v2.7.0` the standalone `webfetch` tool has been removed, so the AI fetches the page with `fetch()` inside an `execute` script and then parses it:

```text
Read the public page at https://example.com/rates for me (replace with your target URL):
1. First summarize the content you retrieved
2. Extract the main data table, clean it up, and save it as online_data.csv
```

::: tip 💡 Key `fetch()` Limits (Know Before You Hit Them)
- Supports `http://` and `https://` links only, and rejects URLs with embedded credentials (such as `https://user:pass@...`).
- Returns raw HTML (the old `webfetch` `markdown`/`text`/`html` format parameters no longer exist); just have the AI extract the table in the script. For clean Markdown, connect an MCP server such as Firecrawl or Context7.
- Default timeout is **30 seconds** (extend it by passing an `AbortSignal` in the script), with up to **20** automatic redirects and no response body size cap. Authenticated back-office dashboards aren't a good fit for `fetch()`—export CSV/PDF from your browser first and drag it into OpenCode instead.
:::

### 2) Turn Your Analysis Flow into a Reusable Script with `shell`

Running the exact same cleaning and statistical workflow every month? Don't retype the prompt every cycle—let AI package the entire pipeline into a reusable script:

```text
Package the cleaning, statistical analysis, and monthly_report.md generation steps into a script called generate_report.py that accepts any new CSV path as input, then test-run it via shell to verify the output matches.
```

Next month, when the new table lands, just ask AI to run the script via `shell`. If processing hundreds of thousands of rows exceeds the default 2-minute foreground timeout, `v2.5.1`'s `shell` automatically moves the task to the background and notifies you once it finishes—no need to sit waiting or launch a duplicate run.

### 3) Put Weekly & Monthly Reports on Autopilot with `/automation`

If you drop a freshly exported sales CSV into the same folder every Monday morning, set up a recurring watcher using OpenCode `v2.5.1`'s built-in `/automation` command:

```text
/automation Every Monday at 9:00 AM, check for the most recently modified sales CSV in the current directory, run generate_report.py to update weekly_sales_brief.md, and summarize 3 key changes for me. Timezone Asia/Shanghai
```

Run `/automation` with no arguments anytime to list the current project's scheduled jobs, or pause, resume, and trigger test runs from the **Automations** view in OpenCode Desktop. For full configuration and safety guardrails, see [3.5 Automations](/en/3-workflow/05-automations) and [C4 Automation Scripts](/en/4-scenarios/office-automation).

---

## Checklist ✅

> Complete all items below before moving on:

- [ ] Used `Shift+Tab` to switch to `plan` mode for a data health check and metric alignment
- [ ] Had AI write and run a script via `shell` for exact full-dataset statistics (not sampling or mental math)
- [ ] Filtered records and exported them to new files without overwriting the original table (and verified clean display in Excel)
- [ ] Generated at least one readable Markdown report (or interactive HTML dashboard)
- [ ] Understand `permissions` guardrails, the limits of Code Mode `fetch()` (formerly `webfetch`), and how to schedule recurring reports with `/automation`

---

## Common Pitfalls

| Symptom | Cause | How to Fix It |
| --- | --- | --- |
| Computed totals don't match Excel | File exceeded `read`'s per-call cap (2,000 lines / 50 KiB), so AI only saw the top section and estimated by eye | Explicitly instruct AI to "inspect the columns first, then write a script and run full calculations via `shell`"; when paging through large files manually, remember `read`'s `offset` is 1-based |
| Metric logic was wrong (e.g., refunds counted toward revenue) | Skipped confirming column names, units, and filter conditions upfront | Press `Shift+Tab` into `plan` mode first, have AI restate every column's meaning and formula, then switch back to `build` to execute |
| Exported CSV opens with garbled text in Excel | Plain UTF-8 without BOM is frequently misdetected by Windows Excel | Specify "save using UTF-8 with BOM encoding" in your prompt |
| The raw data file was accidentally overwritten | Didn't require exporting to a new file and had no write confirmation enabled | State "save to a new file, never modify the original" in your prompt, and set `edit` to `ask` in `permissions` |
| The AI won't fetch pages, or says `webfetch` is unavailable | The standalone `webfetch` tool was removed in `v2.7.0`; the URL isn't `http/https`, includes credentials, requires login, or a custom agent has an explicit `execute: deny` | For public pages, have the AI read them with `fetch()` in a script; make sure the URL is complete and credential-free; agents with `execute: deny` need `execute` allowed again; for authenticated portals, export CSV/PDF from your browser and drag it into Desktop instead |

---

## Lesson Summary

You learned how to:

1. Follow the safe data workflow: `Shift+Tab` into `plan` to verify definitions → run full-dataset scripts in `build` → export new tables and reports
2. Combine `read` (1-based pagination + native PDF/image reading), `shell`, `write`/`edit`, and Code Mode `fetch()` (formerly `webfetch`) effectively
3. Protect raw datasets, cross-directory boundaries, and `.env` secrets using the `permissions` rule array
4. Pair Desktop drag-and-drop with `/automation` to turn weekly and monthly reporting into a hands-off routine

---

## Next Lesson Preview

> Next up: **[C3 Learning Programming with AI](/en/4-scenarios/office-learn)** — turn OpenCode into your personal programming tutor and understand how code works while building hands-on mini-projects.

---

## Related Lessons

- [2.1c AI's Basic Tools](/en/2-daily/01c-basic-tools) — Deep dive into the capabilities and limits of `read`, `shell`, and Code Mode `fetch()`
- [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app) — Drag and drop CSVs, PDFs, and screenshots straight into the composer
- [3.5 Automations](/en/3-workflow/05-automations) — Schedule recurring weekly and monthly reports with `/automation`
- [5.5 Permission Control](/en/5-advanced/05-permissions) — Master ordered `permissions` rules and safety guardrails

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations (OpenCode v2.5.1)</strong></summary>

> Baseline version: OpenCode `v2.5.1` (verified against exact git tag)

| Feature | Source File | Lines |
| --- | --- | --- |
| `read` tool parameters (1-based `offset`, `limit` default/cap 2,000) | [`packages/core/src/tool/plugin/read.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/read.ts#L18-L43) | 18-43 |
| `read` thresholds (2,000 lines / 50 KiB / 20 MiB PDF and image media) | [`packages/core/src/tool/read-filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/read-filesystem.ts#L12-L21) | 12-21 |
| Code Mode `fetch()`: protocol validation, credential rejection, `webfetch` permission assertion, 30-second default timeout (`v2.7.0`; the former `webfetch` tool was removed) | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L18-L139) | 18-139 |
| `fetch()` up to 20 redirects with hop-by-hop deny checks | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L91-L152) | 91-152 |
| `shell` tool parameters (`workdir`, default 2-minute timeout, auto-backgrounding) | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L79) | 33-79 |
| Tool and `shell` output truncation (2,000 lines / 50 KiB, full output persisted to disk) | [`packages/core/src/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool-output.ts#L13-L15) / [`shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/shell.ts#L877-L881) | 13-15, 877-881 |
| `write` tool registration and `edit` permission mapping | [`packages/core/src/tool/plugin/write.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/write.ts#L15-L55) | 15-55 |
| Top-level plural `permissions` config and `{ action, resource, effect }` schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L63-L65) / [`permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/permission.ts#L56-L67) | 63-65, 56-67 |
| Default permission baseline (`* -> allow`, `*.env` / `*.env.*` default `ask`) | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L62) | 48-62 |
| `external_directory` cross-directory approval boundary | [`packages/core/src/file-access.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-access.ts#L54-L65) | 54-65 |
| `plan` mode read-only guardrail and `Shift+Tab` keybind | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L22-L48) / [`keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L177-L179) | 22-48, 177-179 |
| TUI `@` file references, Desktop drag-and-drop attachments, and `/automation` command | [`packages/tui/src/prompt/display.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/prompt/display.ts#L22-L31) / [`attachments.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/composer/attachments/attachments.ts#L86-L96) / [`automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/automation.ts#L164-L180) | 22-31, 86-96, 164-180 |

**Key Constants**:
- `MAX_READ_LINES = 2_000` / `MAX_READ_BYTES = 50 * 1024` / `MAX_MEDIA_INGEST_BYTES = 20 * 1024 * 1024`: per-call text read and media ingestion limits for `read`
- `TIMEOUT_MS = 30_000` / `MAX_REDIRECTS = 20`: default timeout and redirect cap for Code Mode `fetch()` (`v2.7.0`)
- `DEFAULT_TIMEOUT_MS = 120_000`: default foreground timeout for `shell` (2 minutes), after which commands automatically move to the background
- `"agent.cycle": "shift+tab"`: default shortcut for cycling primary agents (`build` ↔ `plan`)

</details>
