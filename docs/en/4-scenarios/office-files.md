---
title: "C1 File Organization: Batch Rename, Archive & Search"
subtitle: "Batch Renaming, Categorized Archiving, and Content Search"
course: "OpenCode Practical Course"
stage: "Stage 4"
lesson: "C1"
duration: "15 minutes"
practice: "20 minutes"
level: "Beginner"
description: "Learn to organize files with OpenCode v2.5.1: batch rename, archive, search text, read PDFs/images, preview in Plan mode, set permissions, and use /automation."
tags:
  - "Files"
  - "Organization"
  - "Batch Processing"
  - "Office Productivity"
prerequisite:
  - "2.1 Interface & Basic Operations"
---

# C1 File Organization

> 💡 **TL;DR**: Hand your messy Downloads folder over to OpenCode—preview the change plan first, then batch rename, categorize and archive, search file contents in seconds, and put recurring cleanup on a schedule.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/4-scenarios/office-files-notes.mini.webp"
     alt="C1 File Organization Study Notes"
     data-zoom-src="/images/4-scenarios/office-files-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Take full inventory of a cluttered folder, then batch rename and archive files using clear rules
- Find documents containing a specific keyword in seconds—and let AI directly inspect PDF invoices and screenshots
- Build the safety habit of pressing `Shift+Tab` to switch into `plan` mode, reviewing the exact change list before touching any files
- Lock down directory boundaries with the `permissions` rule array to prevent accidental deletion, out-of-scope access, and secret leaks
- Drag and drop files straight into OpenCode Desktop, and hand routine folder cleanup over to `/automation`

---

## Your Current Struggles

- Your Downloads folder is overflowing with files like `WeChat_Image_2026...`, `Contract_Final_v3_Confirmed.pdf`, and `New Folder (2)`, forcing you to dig through everything whenever you need a file
- You have a hundred event photos or reimbursement invoices to rename consistently, and hitting F2 one by one is painfully slow
- You remember saving a document mentioning "travel reimbursement" somewhere on your machine, but have no idea what it's named or which subfolder it's buried in

---

## When to Use This Approach

- When you need to: tidy up a Downloads directory, project asset library, digital invoice archive, or client delivery bundle
- And you don't want to: rename and drag files around manually one by one, or memorize complex command-line scripts

---

## 🎒 Before You Start

> Make sure you have completed the following:

- [ ] Completed [2.1 Interface & Basic Operations](/en/2-daily/01-interface)
- [ ] Prepared a folder to organize (if you're practicing for the first time, strongly consider copying files into a test folder first)
- [ ] (Optional) Installed the graphical [2.7 OpenCode Desktop App](/en/2-daily/07-desktop-app), so you can drag and drop files without using the command line

---

## Core Concept

### The Three-Step Safe Organization Method

No matter how chaotic a folder is, sticking to this golden rule keeps you safe:

```text
1. Audit & draft a list in Plan mode (Shift+Tab) → 2. Review the rules yourself → 3. Batch execute in Build mode
```

You don't need to memorize tool parameters—just describe what you want in plain language. Behind the scenes in OpenCode `v2.5.1`, the AI automatically coordinates these four built-in tools:

| Tool | What It Does | Key Limits to Know |
| --- | --- | --- |
| `read` | Reads file contents and **lists directories** | `v2.5.1` removed the old `list` tool—`read` now lists directories natively with pagination (up to 2,000 entries per page). Text reads cap at 2,000 lines / 50 KiB per call (1-based line numbers), and `read` can directly inspect PNG/JPG/GIF/WebP images and PDF files up to 20 MiB. |
| `glob` | Finds files by filename pattern (e.g., `**/*.pdf`) | Powered by ripgrep; returns up to 100 matches by default (adjustable via `limit`) and skips hidden files starting with `.` by default. |
| `grep` | Searches file contents by keyword or regex | Also powered by ripgrep; supports filtering extensions via `include`, returning up to 100 matches by default. |
| `shell` | Runs batch rename, move, and archive commands | Replaces the v1 `bash` tool; supports `workdir` to set the working directory, defaults to a 2-minute timeout (automatically moving long-running commands to the background and notifying you when done), and caps output preview at 2,000 lines / 50 KiB while saving full logs to disk. |

::: tip 💡 Two Comfortable Ways to Get Started
- **Terminal (TUI)**: Run `opencode ~/Downloads` to open the target folder immediately. Type `!` at the start of the input box to enter Shell mode for a quick command, or `@` to reference a file directly in the conversation.
- **Desktop App (Desktop)**: Prefer not to type paths? Open the folder directly in [OpenCode Desktop](/en/2-daily/07-desktop-app), or **drag and drop** loose PDF invoices, screenshots, or documents right into the composer. Images and PDFs are analyzed inline, while plain text and data files are passed automatically as local path attachments for AI tools to process.
:::

### Common Organization Tasks

| Task | Typical Example |
| --- | --- |
| Batch renaming | Rename photos by capture/modified date; name invoices as `Date_Vendor_Amount` |
| Categorized archiving | Sort files automatically into folders for images, documents, PDF invoices, spreadsheets, and archives |
| Content search | Locate every document or PDF that mentions a specific client or expense claim number |
| Deduplication cleanup | Identify duplicate files with `(1)` suffixes or identical content (always preview a list before deleting) |

---

## Follow Along

### Step 1: Audit the Folder First (Look, Don't Touch)

<AdInArticle />

**Why**  
Without knowing what unusual filenames exist or how deeply subfolders are nested, letting AI make changes immediately can miss files or trigger name collisions.

Navigate to your target folder in the terminal and start OpenCode (or open the folder directly in OpenCode Desktop):

```bash
cd ~/Downloads/cleanup-test  # Replace with the folder you want to organize
opencode
```

Or launch directly against the folder path in one command:

```bash
opencode ~/Downloads/cleanup-test
```

::: info 🤔 Press `Shift+Tab` to Switch to `plan` Mode Before Touching Anything
In OpenCode `v2.5.1`, the default shortcut to cycle primary agents (`build` ↔ `plan`) is **`Shift+Tab`** (note: no longer `Tab` as in v1).

Once in `plan` mode, a system-level guardrail **prevents the AI from modifying or overwriting any file in your working folder** (it is only permitted to write plan documents under `~/.opencode/plan/`). You can let it inspect directories and propose cleanup plans with complete peace of mind.
:::

Verify that the bottom status bar or input indicator shows **Plan**, then send:

```text
Audit the current directory and all subdirectories:
1. List the main file type breakdown (images, PDFs, office docs, spreadsheets, archives, etc.)
2. Point out messy filenames or suspected duplicates
3. Propose an organization plan by "date + type"—do not modify any files yet
```

The AI automatically uses `read` to list directories and `glob` to group files by extension.

**What you should see**: A clear "folder health report" and a step-by-step cleanup proposal, with zero changes made to the original files.

::: tip 💡 What if the folder contains hundreds of PDFs or images?
`glob` returns at most 100 paths by default. If you see that results were truncated, simply tell the AI: "Audit one subdirectory at a time, or narrow the scope to the `invoices/` subfolder." It will inspect everything in batches without missing later files.
:::

---

### Step 2: Batch Rename (Verify the Mapping Table First, Then Execute)

**Why**  
Consistent naming lets you spot the right file at a glance when sorted by name, instead of double-clicking each one to check its contents.

#### 2.1 Generate a "Rename Mapping Table" in `plan` Mode

```text
Prepare a renaming plan for all images (jpg, png, webp) in this directory using these rules:
- Format: Photo_YYYYMMDD_NNN.ext
- Use the file's last modified date
- Zero-pad the sequence number to 3 digits starting at 001
- If the target filename already exists, append _2 at the end instead of overwriting

Requirement: Output only the "Old Filename → New Filename" mapping table first, and wait for my review before executing.
```

**What you should see**: The AI prints a complete old-to-new mapping table. Scan the date format, sequence padding, and extensions; once everything looks right, move to the next step.

#### 2.2 Switch Back to `build` Mode and Execute

Press **`Shift+Tab`** once to switch back to **`build`** mode, then tell the AI:

```text
The mapping table looks good—execute the batch rename using those rules.
Run a script via shell in the current directory and save the rename mapping to rename_log.txt so I can roll back if anything goes wrong.
```

The AI invokes `shell` (automatically targeting the current folder via `workdir`, without chaining `cd` commands) to finish the batch rename.

::: warning ⚠️ Safety Guardrail: Lock Down Risky Operations with `permissions`
If you regularly use OpenCode to tidy up important files, add `permissions` safety rules to your project or global `opencode.json`.

OpenCode `v2.5.1` uses the top-level plural **`permissions`** ordered rule array (replacing legacy `"permission": { ... }`). Rules are evaluated **top to bottom, with later matching rules overriding earlier ones**:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    // Prompt for confirmation before writing or modifying any file
    { "action": "edit", "resource": "*", "effect": "ask" },
    // Prompt before running shell commands such as batch renames or moves
    { "action": "shell", "resource": "*", "effect": "ask" },
    // Block direct rm deletion commands to prevent irreversible data loss
    { "action": "shell", "resource": "rm *", "effect": "deny" },
    // Require approval before accessing directories outside the current folder
    { "action": "external_directory", "resource": "*", "effect": "ask" }
  ]
}
```

Two `v2.5.1` security details are worth noting:
1. **Cross-directory approval (`external_directory`)**: In `v2.5.1`, the built-in default baseline starts with `* -> allow`, so paths outside the workspace aren't blocked automatically. Adding `{ "action": "external_directory", "resource": "*", "effect": "ask" }` ensures OpenCode immediately prompts you if the AI tries to read, write, or switch to a path outside the folder you're organizing.
2. **Built-in `.env` secret protection**: Even with zero custom configuration, `v2.5.1` prompts with `ask` by default before reading `*.env` and `*.env.*` (only allowing `*.env.example` automatically), preventing stray credential files in the folder from being quietly pulled into context.

For full permission syntax and "Always Allow" rules, see [5.5 Permission Control](/en/5-advanced/05-permissions).
:::

---

### Step 3: Categorize and Archive by Rules

**Why**  
Filing scattered files into predictable subfolders makes future lookups effortless.

Preview in `plan` mode first, or explicitly ask the AI to "show the plan before moving anything":

```text
Sort loose files in the current directory into subfolders by type (show me the categorization list first and wait for my confirmation before moving):
- Images (jpg, jpeg, png, gif, webp) → 01_Images/
- Digital invoices & PDFs (pdf) → 02_PDF_Docs/
- Office documents (doc, docx, ppt, pptx, txt, md) → 03_Office_Docs/
- Spreadsheets & data (xls, xlsx, csv, json) → 04_Data/
- Archives (zip, rar, 7z) → 05_Archives/
- Everything else → 99_Unsorted/

Rules:
1. Do not move rename_log.txt that we just created
2. If a file with the same name already exists in the destination folder, append a date suffix to the new filename—never overwrite
```

Once everything looks right, reply "Confirmed, proceed."

**What you should see**: Your root folder becomes spotless right away, with every file neatly organized into six numbered subfolders.

---

### Step 4: Search File Contents (Documents, PDFs, and Screenshots)

**Why**  
Forgetting a filename isn't a problem—as long as you remember roughly what's inside, AI can surface it in seconds.

#### Scenario A: Search keywords in plain text, Markdown, or CSV files

```text
Search the current directory and all subdirectories for every txt, md, and csv file containing "travel reimbursement", and list each file path along with the matching lines.
```

The AI calls `grep` to pinpoint matches by keyword, returning exact file paths and line numbers.

#### Scenario B: Find one specific file among stacks of PDF invoices or screenshots

In OpenCode `v2.5.1`, the `read` tool natively inspects **PDFs and common images up to 20 MiB**, so you don't need separate OCR software:

```text
Inspect the PDF invoices in 02_PDF_Docs/ and find those issued in March with an amount over $500. Summarize them in a table (filename, invoice date, vendor, amount).
```

If you're using **OpenCode Desktop**, you don't even have to type paths—just **drag and drop** a handful of PDF invoices or screenshots from your file manager straight into the input box, and ask the AI to inspect them and rename/archive them as `Date_Vendor_Amount`. For more image and PDF workflows, see [2.1d Multimodal Conversations & Interactive Publishing](/en/2-daily/01d-images).

---

### Step 5: Wrap Up with a Final Audit

**Why**  
Saving a brief summary lets you tell at a glance next month where everything ended up.

```text
Summarize the cleanup we just completed:
1. How many files were renamed
2. How many files were moved and archived, and how many files are now in each subfolder
3. Whether any unprocessed or unusual files need my manual review
Save this summary as cleanup_record.md
```

---

## Advanced: Put Cleanup on Autopilot

### 1) Schedule Regular Downloads Cleanup with `/automation`

If your Downloads folder turns back into a mess every Friday afternoon, you don't have to remember to type the same prompt every week. OpenCode `v2.5.1` includes built-in `/automation` scheduling—one plain-English sentence creates a recurring sweep:

```text
/automation Every Friday at 5:00 PM, scan files added to the current directory over the past 7 days, generate a cleanup proposal grouped by images, PDFs, documents, and spreadsheets, and remind me. Do not delete any files. Timezone Asia/Shanghai
```

Run `/automation` (with no arguments) anytime to check all scheduled tasks, or use the **Automations** panel in OpenCode Desktop to pause, resume, or trigger an immediate test run with one click. For full details, see [3.5 Automations](/en/3-workflow/05-automations) and [C4 Automation Scripts](/en/4-scenarios/office-automation).

### 2) Why Can't `glob` or `grep` Find Certain Files?

Both `glob` and `grep` rely on ripgrep under the hood, which brings two defaults that often surprise beginners:

1. **Respects `.gitignore` and skips `.git/`**: If you're organizing files inside a project directory with a `.gitignore`, ignored folders are skipped by `glob` and `grep` by default.
2. **`glob` skips hidden files by default**: Dotfiles and hidden directories (such as `.env` or `.DS_Store`) don't appear in `glob` results unless you explicitly tell the AI to include hidden files—or use `read` to list the directory directly.

If you genuinely want search tools to scan a directory excluded by `.gitignore` (such as `exports/`), create a `.ignore` file in the current directory to explicitly re-include it:

```text
!exports/
!archive/
```

---

## Checklist ✅

> Confirm you've checked off the items below before moving to the next lesson:

- [ ] Practiced pressing `Shift+Tab` to switch to `plan` mode to audit a folder and draft a cleanup proposal
- [ ] Completed a batch rename using the "review mapping table first, then switch to `build` to execute" workflow
- [ ] Completed a rule-based categorization and archive while preserving a cleanup log
- [ ] Searched file contents with `grep` and know that `read` or Desktop drag-and-drop can inspect PDFs and images directly
- [ ] Know how to use the `permissions` rule array to govern `shell`, `edit`, and `external_directory`

---

## Common Pitfalls

| Symptom | Cause | How to Fix It |
| --- | --- | --- |
| Files were accidentally changed or nearly deleted | Asked AI to "clean this up" directly in `build` mode | Before batch renaming, moving, or deleting, press `Shift+Tab` to switch to `plan` and inspect the change list; set `shell` to `ask` and `rm *` to `deny` in `permissions` |
| Renamed filenames came out inconsistent | Prompt omitted date source, zero-padding width, or collision behavior | Explicitly specify all four details in your prompt: format, date source, sequence width, and non-overwriting collision rule |
| `glob` or `grep` only shows part of the files | Both default to a maximum of 100 matches | Have AI inspect one subdirectory at a time, or narrow the target path and file extensions |
| Files exist in the folder, but search misses them | ripgrep respects `.gitignore` by default, and `glob` skips hidden files by default | Ask AI to list the directory with `read`, explicitly request hidden files, or add a `.ignore` file to allow specific folders |
| `shell` seems unresponsive mid-run | Processing a massive folder exceeded the default 2-minute timeout | Don't re-run it—in `v2.5.1`, a timed-out `shell` command automatically moves to the background and notifies you upon completion; never run the same rename script twice |
| A PDF or high-res scan fails to read | Single media file exceeds `read`'s 20 MiB limit | Split or compress large PDFs first, or have AI extract text page by page using a PDF utility via `shell` |

---

## Lesson Summary

You learned how to:

1. Safely organize folders with the three-step workflow: `Shift+Tab` into `plan` to preview → verify the list → execute in `build`
2. Use `read` (paginated directory listing + native PDF/image reading), `glob`, `grep`, and `shell` to audit, rename, archive, and search files
3. Lock down `edit`, `shell`, and `external_directory` boundaries with `v2.5.1`'s plural `permissions` rule array
4. Pair Desktop drag-and-drop with `/automation` to turn recurring file organization into an effortless routine

---

## Next Lesson Preview

> Next up: **[C2 Data Processing](/en/4-scenarios/office-data)** — use OpenCode to analyze CSV, JSON, and even PDF statements, automatically clean your data, and produce presentation-ready reports.

---

## Related Lessons

- [2.1c AI's Basic Tools](/en/2-daily/01c-basic-tools) — Understand the roles and limits of `read`, `shell`, `glob`, and `grep` at a glance
- [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app) — Open folders visually and drag-and-drop file attachments
- [3.5 Automations](/en/3-workflow/05-automations) — Build scheduled sweeps and reminders with `/automation`
- [5.5 Permission Control](/en/5-advanced/05-permissions) — Master the `permissions` rule array and safety guardrails

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations (OpenCode v2.5.1)</strong></summary>

> Baseline version: OpenCode `v2.5.1` (verified against exact git tag)

| Feature | Source File | Lines |
| --- | --- | --- |
| `read` tool parameters (files/directories, 1-based `offset`/`limit`) | [`packages/core/src/tool/plugin/read.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/read.ts#L18-L43) | 18-43 |
| `read` limits (2,000 lines / 50 KiB / 20 MiB media) and directory pagination | [`packages/core/src/tool/read-filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/read-filesystem.ts#L12-L21) / [`L357-L373`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/read-filesystem.ts#L357-L373) | 12-21, 357-373 |
| `glob` tool parameters (`hidden` defaults to `false`, `limit`) | [`packages/core/src/tool/plugin/glob.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/glob.ts#L16-L29) | 16-29 |
| `grep` tool parameters (`pattern`, `include`, `literal`, `limit`) | [`packages/core/src/tool/plugin/grep.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/grep.ts#L17-L40) | 17-40 |
| Default search result cap `DEFAULT_SEARCH_LIMIT = 100` | [`packages/core/src/filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/filesystem.ts#L68-L85) | 68-85 |
| ripgrep filter flags (`.gitignore`, hidden files, and `.git` exclusion) | [`packages/core/src/ripgrep.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/ripgrep.ts#L212-L283) | 212-283 |
| `shell` tool definition (`workdir`, default 2-minute timeout, auto-backgrounding) | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L79) | 33-79 |
| Tool output truncation thresholds (2,000 lines / 50 KiB, persisted on disk for 7 days) | [`packages/core/src/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool-output.ts#L13-L15) / [`shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/shell.ts#L877-L881) | 13-15, 877-881 |
| Top-level plural `permissions` config and `{ action, resource, effect }` schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L63-L65) / [`permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/permission.ts#L56-L67) | 63-65, 56-67 |
| Default permission baseline (`* -> allow`, `*.env` / `*.env.*` default `ask`) | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L62) | 48-62 |
| `external_directory` cross-directory approval boundary | [`packages/core/src/file-access.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-access.ts#L54-L65) / [`L300-L336`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-access.ts#L300-L336) | 54-65, 300-336 |
| `plan` mode read-only guardrail and `Shift+Tab` keybind | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L22-L48) / [`keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L177-L179) | 22-48, 177-179 |
| CLI directory launch argument and TUI `!` Shell mode | [`packages/cli/src/commands/handlers/default.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/default.ts#L19-L36) / [`prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1125-L1135) | 19-36, 1125-1135 |
| Desktop drag-and-drop attachments and `/automation` command | [`packages/app/src/composer/attachments/attachments.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/composer/attachments/attachments.ts#L86-L96) / [`automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/automation.ts#L164-L180) | 86-96, 164-180 |

**Key Constants**:
- `MAX_READ_LINES = 2_000` / `MAX_READ_BYTES = 50 * 1024` / `MAX_MEDIA_INGEST_BYTES = 20 * 1024 * 1024`: per-call text read and media ingestion limits for `read`
- `DEFAULT_SEARCH_LIMIT = 100`: default maximum result count for `glob` and `grep`
- `DEFAULT_TIMEOUT_MS = 120_000`: default foreground timeout for `shell` (2 minutes), after which commands automatically move to the background
- `"agent.cycle": "shift+tab"`: default shortcut for cycling primary agents (`build` ↔ `plan`)

</details>
