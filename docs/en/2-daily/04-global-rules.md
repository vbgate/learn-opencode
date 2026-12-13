---
title: "Global Rules: AGENTS.md & Hot Reload | OpenCode Tutorial"
subtitle: "Make the AI remember your coding habits and preferences"
course: "OpenCode Practical Course"
stage: "Stage 2"
lesson: "2.4"
duration: "14 minutes"
practice: "15 minutes"
level: "Beginner"
description: "Learn OpenCode v2.5.1 rule files: AGENTS.md, CLAUDE.md fallback, subdirectory discovery, opencode.json instructions, live hot reload, and env switches."
tags:
  - "Rules"
  - "Instructions"
  - "Personalization"
  - "Daily Use"
prerequisite:
  - "2.1 Interface & Basic Operations"
---

# Global Rules

> 💡 **TL;DR**: Create an `AGENTS.md` rule file so the AI automatically follows your conventions in every conversation—no more repeating your preferred language and style.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/2-daily/04-global-rules-notes.mini.webp"
     alt="Global Rules Study Notes"
     data-zoom-src="/images/2-daily/04-global-rules-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Make the AI permanently remember your preferred reply language and communication style
- Define your coding standards (indentation, naming conventions, testing requirements, and more)
- Layer rules cleanly across global config, project root, subdirectories, and `opencode.json`
- Understand live hot reloading and environment-variable switches to avoid common pitfalls

---

## Your Current Challenges

- Every new conversation starts with repeating "please reply in English" (or your preferred language)
- The AI keeps forgetting your preferred code style and engineering constraints
- Your project follows specific conventions, yet the AI frequently drifts off-pattern when editing code
- In a monorepo, frontend and backend follow different standards that are hard to manage with one blanket rule file

---

## When to Use This

- When you want the AI to consistently follow fixed personal preferences, team standards, or project guardrails
- And you don't want to repeat them every time you start a new conversation

---

## 🎒 Before You Start

> Make sure you have completed the following:

- [ ] Completed [2.1 Interface & Basic Operations](/en/2-daily/01-interface)
- [ ] Confirmed you can chat normally with the AI in OpenCode

---

## Core Concepts

### What Is a "Rule File"?

A rule file is simply a standard Markdown file (canonical filename: **`AGENTS.md`**) where you write down the conventions you want the AI to follow. OpenCode automatically discovers these files and injects them into the model context.

**Benefits**:
- No more repeating the same preferences in every conversation
- Easy to organize into clear sections using standard Markdown headings and bullet lists
- Project-level `AGENTS.md` files can be committed to Git so your entire team shares one set of AI conventions

### Rule Changes Hot-Reload Automatically!

::: warning ⚡ Key Takeaway
Whether you edit `AGENTS.md` / `CLAUDE.md` itself or update the `instructions` entries in `opencode.json`, changes **hot-reload automatically** as soon as you save—no restarting OpenCode and no starting a new session!
:::

OpenCode `v2.5.1` has built-in file watching (100ms debounce) and incremental updates:

| What You Changed | Need to Restart / Start a New Session? | How It Takes Effect |
| --- | --- | --- |
| Edit `AGENTS.md` / `CLAUDE.md` content | ❌ No | File watcher automatically re-scans; the next message delivers an incremental diff to the model |
| Edit the `instructions` list in `opencode.json` | ❌ No | Config watcher triggers reconfiguration and reload; active automatically on the next message |
| Update remote content behind a URL rule | ⚠️ Re-fetched only on config reload | Remote URLs are fetched only during config load or reload (5-second timeout per URL) |

::: details 🔍 Why Doesn't Editing Rules Bust Your Token Cache?
In `v2.5.1`, `InstructionState` tracks rule changes by content hash. When you edit a rule mid-session, OpenCode does not mutate the system-prompt prefix at the start of the conversation (which would invalidate the model's Prompt Cache). Instead, on the next turn it appends a compact incremental diff notice (or an added/removed notice)—giving you immediate updates while preserving cached tokens.
:::

### Four Rule Sources and Supported Filenames

OpenCode `v2.5.1` discovers and loads rules from four distinct layers:

| Source | Path / Syntax | Best For |
| --- | --- | --- |
| **Global rules** | `~/.config/opencode/AGENTS.md` (or `$OPENCODE_CONFIG_DIR/AGENTS.md`), falling back to `~/.claude/CLAUDE.md` if missing | Personal preferences applied across all projects |
| **Project rules (upward discovery at startup)** | `AGENTS.md` discovered walking upward from the current directory to the project root (falling back to `CLAUDE.md` in any directory without `AGENTS.md`) | Repository-wide standards and current-directory conventions |
| **Subdirectory rules (lazy discovery on read)** | When the AI uses the `read` tool on a file inside a subdirectory, OpenCode automatically walks upward through intermediate subdirectories to load their `AGENTS.md` / `CLAUDE.md` | Package-specific rules inside a monorepo |
| **Explicit config references** | The `instructions` array in `opencode.json` (local paths, globs, HTTP/HTTPS URLs) | Reusing external style guides, Cursor rules, or hosted team docs |

::: info 🤔 Which Filenames Are Supported? What If Both `CLAUDE.md` and `AGENTS.md` Exist?
OpenCode `v2.5.1` recognizes only two rule filenames: **`AGENTS.md`** (priority) and **`CLAUDE.md`** (for Claude Code compatibility). The legacy deprecated `CONTEXT.md` is no longer supported in `v2.5.1`.

**Same-directory fallback rule (easy to misread)**:
- Within the same directory, as soon as `AGENTS.md` exists, OpenCode will **not** read `CLAUDE.md` in that directory.
- The global level works the exact same way: `~/.claude/CLAUDE.md` is strictly a **fallback** when `~/.config/opencode/AGENTS.md` is absent—it is never loaded alongside a global `AGENTS.md`.
:::

### Rule Merge Order

Rules from different sources are combined in the order below. Later entries **supplement** (rather than delete) earlier ones, and duplicate file paths are automatically deduplicated:

```text
1. Global rules (~/.config/opencode/AGENTS.md, falling back to ~/.claude/CLAUDE.md if missing)
2. Project rules (walking upward from the current working directory to the project root; AGENTS.md first per directory, falling back to CLAUDE.md)
3. Files, globs, and remote URLs explicitly listed under instructions in opencode.json
4. Mid-session: when the AI reads a file in a subdirectory, AGENTS.md / CLAUDE.md files along the subdirectory path are appended on demand
```

::: tip 💡 Rule Files Have a Size Cap
Any single rule file exceeding **512 KB** is automatically skipped by OpenCode to prevent oversized files from crowding the conversation context. The more concise your rules are, the more reliably the AI follows them.
:::

---

## Follow Along

<AdInArticle />

::: tip 💡 Core Idea
**Don't leave OpenCode!** Asking the AI directly to create and update your rule files is the fastest, cleanest workflow.
:::

### Step 1: Have the AI Create Your Global Rules

**Why**  
Since you already have OpenCode open, simply describe what you want and let it create the directory and file for you.

Type this into OpenCode's input box:

```text
Create a global rule file at ~/.config/opencode/AGENTS.md with this content:

Always reply in English, even if I greet you in another language.
```

**You should see**: The AI invokes its file tools to verify the directory, create `~/.config/opencode/AGENTS.md`, and write your rule.

::: details 📦 What Does the AI Do?
The AI automatically handles everything:
1. Checks whether `~/.config/opencode/` exists and creates it if needed
2. Writes `AGENTS.md`
3. Reports the written file path and result back to you

If you previously moved your global config directory with `OPENCODE_CONFIG_DIR`, swap the path to `$OPENCODE_CONFIG_DIR/AGENTS.md`.
:::

### Step 2: Verify the Rules Are Active

**Why**  
Confirm that OpenCode has detected and applied your new rule.

Without restarting or opening a new session, type `bonjour` (or `hello`) right in the current conversation.

**You should see**: The AI replies to you in English.

::: tip 💡 Rules Take Effect Immediately
Because the file watcher automatically re-scans on save, your very next message sends the incremental rule update to the model.
:::

::: details 📦 Verification Tip
You can ask the AI directly: "Which rule files are you currently following?" or check the session's loaded-rules notice to confirm your file path is listed.
:::

### Step 3: Expand Your Global Rules

**Why**  
One line only solves a single annoyance—add the communication style, coding habits, and engineering boundaries you find yourself repeating most often.

Continue in OpenCode:

```text
Update my global rule file ~/.config/opencode/AGENTS.md to:

## Language & Style

- Always reply in English, even if I write in another language
- Answer questions directly—skip the pleasantries
- Write code comments in English as well

## Coding Standards

- Use 2-space indentation
- Use camelCase for variable names
- Start function names with verbs (e.g., getUserById)

## Work Habits

- Read relevant files before modifying code
- Ask when uncertain instead of guessing
- Make only the minimal necessary changes each time
```

**You should see**: The AI updates `~/.config/opencode/AGENTS.md` and begins following these constraints on subsequent messages.

### Step 4: (Optional) Create Project and Subdirectory Rules

**Why**  
Tech stacks, test commands, and folder conventions vary by repository. Putting them inside the project keeps other projects clean and lets your whole team share them through Git.

Start OpenCode in your project directory and say:

```text
Create AGENTS.md in the project root with this content:

# Project Rules

## Tech Stack
- Frontend: React + TypeScript
- Backend: NestJS
- Database: PostgreSQL

## Common Commands
- Local dev: pnpm dev
- Unit tests: pnpm test -- <file>
- Typecheck: pnpm typecheck

## Coding Standards
- Follow the project's ESLint config
- Use PascalCase for component filenames
- Use kebab-case for API routes
```

If you maintain a monorepo, you can also place dedicated `AGENTS.md` files inside specific subdirectories (for example, `packages/web/AGENTS.md`). Whenever the AI reads code under `packages/web/`, OpenCode **automatically discovers and injects** that subdirectory rule on demand—so you never have to cram every subpackage's details into the root file.

**You should see**: Inside this repository, the AI follows both your global rules and project rules; when it reads files in a subdirectory, it automatically layers on that subdirectory's dedicated rules as well.

### Step 5: (Optional) Auto-Generate or Refine Project Rules with `/init`

**Why**  
When jumping into an unfamiliar codebase or legacy repo, writing rules by hand makes it easy to miss key commands and gotchas. Running `/init` lets OpenCode audit the repo first.

In OpenCode, type:

```text
/init
```

**You should see**: The AI inspects your `README`, build/test/lint/typecheck configs, CI workflows, and existing rule files (including `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/`, `.cursorrules`, and `.github/copilot-instructions.md`), then produces a compact, high-signal `AGENTS.md`. If a root `AGENTS.md` already exists, `/init` tightens and corrects it in place instead of blindly rewriting it from scratch.

::: info 🤔 How Does `/init` Write Rules?
In `v2.5.1`, `/init` follows the principle of capturing only high-signal facts where an AI can easily stumble:
- Prioritizes exact dev, test, and build commands along with their execution order
- Documents non-obvious conventions such as multi-package boundaries, code generation steps, and environment dependencies
- Actively strips out generic programming platitudes and bloated directory trees
- Uses the `question` tool to ask you once—only when essential conventions (such as team branching or release practices) cannot be inferred from the repository

You can also pass arguments to focus `/init`, for example: `/init focus on frontend-backend integration and test commands`.
:::

---

## Practical Rule Examples & Anti-Patterns

The templates below come from real-world engineering workflows—trim them to fit your needs and drop them into `AGENTS.md`:

### General Development Rules

```markdown
## Communication Style

- Lead with the conclusion and output code or solutions directly—skip filler like "Sure", "Sorry", or "I understand"
- Do not paste long summaries of changes unless explicitly asked

## Evidence-First Principle (No Guessing)

- When uncertain or missing context, verify against source code or docs first, then ask clarifying questions
- Back up conclusions about environments, config, source code, and runtime behavior with evidence (command output or file paths)
- Clearly separate verified facts from assumptions or hypotheses in your responses
```

### Code Quality Rules

```markdown
## Code Quality Principles

- Prioritize readability and make the minimal necessary change
- Never silence errors with `eslint-disable` or `@ts-ignore`
- Never use the `any` type—define explicit types instead
- Delete unused dead code instead of leaving it commented out

## Reuse First

- Before writing new logic, search the codebase to see if an existing implementation already covers it
- Prefer reusing existing components and utility functions over reinventing the wheel
```

### Workflow & Subagent Rules

```markdown
## Execution Standards

- For non-trivial tasks, outline a brief plan before editing code
- Always read the relevant files before making changes, and run tests or builds afterward to verify

## Subagent Delegation Strategy

- For broad cross-directory research or independent parallel subtasks, prefer invoking the `subagent` tool with an appropriate subagent (such as `explore`)
- For quick single-file lookups, use `grep` / `glob` / `read` directly to avoid unnecessary delegation latency
```

::: tip 💡 Don't Use Legacy Tool Names
In OpenCode `v2.5.1`, the built-in tool for dispatching subagents is **`subagent`** (legacy v1 called it `Task`). Whenever your rules refer to tools by name, use accurate v2 tool names (`subagent`, `shell`, `read`, `edit`) so the AI matches them reliably.
:::

### Anti-Patterns: What Not to Put in Your Rules

| ❌ Weak Pattern (Anti-Pattern) | ✓ Effective Pattern (Recommended) | Why |
| --- | --- | --- |
| "Write clean, elegant, maintainable, high-quality code" | "Put unit tests in `*.test.ts`; run `pnpm typecheck` after every API change" | Vague slogans can't be verified; concrete commands and criteria are actionable |
| Dumping the entire directory tree and a 200-line product overview | Document only core entry points, non-obvious conventions, and sharp edges | Bloated rules dilute model attention and risk crossing the 512 KB skip limit |
| Putting "Always reply in English" in a shared repo's `AGENTS.md` | Keep personal language preferences in global `~/.config/opencode/AGENTS.md` | Repo rules should hold team-wide agreements without clashing with teammates' preferences |
| Hardcoding stale scripts or legacy v1 tool names (`Task` / `bash`) | Match current project scripts and v2 tool names (`subagent` / `shell`) | Outdated instructions force the AI into trial-and-error loops |

---

## Advanced Usage: `opencode.json` References & Environment Switches

### Reference Multiple External Rules with `instructions`

If your team's guidelines live across multiple files—or you want to reuse rules from other tools—load them together through the `instructions` array in `opencode.json`:

```json
{
  "instructions": [
    "CONTRIBUTING.md",
    "docs/coding-standards.md",
    ".cursor/rules/*.md",
    "~/my-rules/common.md",
    "https://example.com/team-ai-rules.md"
  ]
}
```

**Four formats supported in `v2.5.1`**:
- **Relative paths**: e.g., `"docs/coding-standards.md"` (walks upward from the current working directory to the project root; if project discovery is disabled, resolves relative to the global config directory)
- **Absolute and `~/` paths**: e.g., `"~/my-rules/common.md"` (automatically expands the home directory)
- **Glob patterns**: e.g., `".cursor/rules/*.md"` or `"~/notes/**/*.md"` (supports recursive wildcard matching)
- **Remote URLs**: e.g., `"https://example.com/team-ai-rules.md"` (supports `http://` and `https://` only; fetched in parallel during config load with a 5-second timeout per URL; on failure, OpenCode keeps the last cached content or skips that URL without blocking other rules)

::: tip 💡 Reusing Rules from Other Tools
Migrating from Cursor? Add `".cursor/rules/*.md"` straight into `instructions` to reuse your existing rules without rewriting a single line.
:::

### Common Environment Variable Switches

For shared machines, CI runners, or specialized directory layouts, `v2.5.1` provides these built-in environment switches:

| Environment Variable | Effect |
| --- | --- |
| `OPENCODE_CONFIG_DIR` | Overrides the global config directory; global rules are then loaded from `$OPENCODE_CONFIG_DIR/AGENTS.md` |
| `OPENCODE_DISABLE_CLAUDE_CODE=1` | Disables all Claude Code compatibility globally (turns off both `CLAUDE.md` and `.claude/` Skills discovery) |
| `OPENCODE_DISABLE_CLAUDE_CODE_PROMPT=1` | Disables only `CLAUDE.md` rule discovery (including `~/.claude/CLAUDE.md`) while keeping `.claude/` Skills active |
| `OPENCODE_CONFIG_PROJECT_DISABLE=1` | Disables project-level config and automatic project `AGENTS.md` discovery (supports legacy alias `OPENCODE_DISABLE_PROJECT_CONFIG=1`; explicit `instructions` in global `opencode.json` still apply) |

---

## Checkpoint ✅

> Verify every item before moving on

- [ ] Had the AI create `~/.config/opencode/AGENTS.md` (or `$OPENCODE_CONFIG_DIR/AGENTS.md`)
- [ ] Added at least one verifiable rule to the file (such as replying in your preferred language)
- [ ] Sent the next message in the same session and confirmed the rule hot-reloaded immediately

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Global rules aren't taking effect | Created `~/.opencode/AGENTS.md` by mistake, or `OPENCODE_CONFIG_DIR` is set | Verify the default path is `~/.config/opencode/AGENTS.md`; if `OPENCODE_CONFIG_DIR` is set, place it at `$OPENCODE_CONFIG_DIR/AGENTS.md` |
| `CLAUDE.md` isn't being read | A sibling `AGENTS.md` already exists in the same directory, or `OPENCODE_DISABLE_CLAUDE_CODE(_PROMPT)=1` is set | `AGENTS.md` takes priority and replaces `CLAUDE.md` in the same directory; merge rules into `AGENTS.md` if you need both |
| `CONTEXT.md` is ignored | `v2.5.1` removed automatic discovery of legacy `CONTEXT.md` | Rename it to `AGENTS.md`, or reference it explicitly in `opencode.json` under `instructions` |
| Very long rule file has no effect | Single file exceeded the 512 KB cap and was skipped, or verbose prose diluted model focus | Split and trim your rules down to high-signal constraints |
| Rules contradict each other | Global rules conflict with project-level rules | Make rules in your project root or subdirectory `AGENTS.md` explicit so they clearly refine general habits |
| Updated remote URL rule didn't apply | Remote URLs are fetched only on config load or reload—not watched live like local files | Trigger a config reload or start a new session; store frequently edited rules locally |

---

## Lesson Summary

You learned how to:

1. **Let the AI write your rules**: Describe your preferences right inside OpenCode and let it create and update `AGENTS.md`
2. **Rely on live hot reload**: Changes to `AGENTS.md` or `opencode.json` `instructions` take effect incrementally on the very next message without restarting or busting your Prompt Cache
3. **Use all four rule layers**: Global (`~/.config/opencode/AGENTS.md`), upward project discovery, lazy subdirectory discovery on `read`, and `opencode.json` `instructions`
4. **Understand filename precedence**: Only `AGENTS.md` (priority) and `CLAUDE.md` (same-directory fallback) are recognized; `CONTEXT.md` is no longer supported
5. **Leverage `/init` and env switches**: Bootstrap project conventions quickly with `/init`, and fine-tune compatibility with variables like `OPENCODE_DISABLE_CLAUDE_CODE_PROMPT`

---

## Want More?

- [3.3 Project Initialization (`/init`)](/en/3-workflow/03-init) - Deep dive into the full `/init` workflow
- [5.1b Advanced Configuration](/en/5-advanced/01b-config-advanced) - More advanced `opencode.json` patterns
- [Appendix / FAQ](/en/appendix/faq) - More answers on rules and personalization

---

## Next Lesson Preview

> Up next: **[2.5 Managing Your AI Environment](/en/2-daily/05-env-management)**.
>
> You'll learn how to:
> - Inspect your available model list
> - Track token consumption and costs
> - Manage provider credentials (login and logout)

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| Global/project/`instructions` discovery, file watching, remote URL fetching, and `config.updated` reload | [`packages/core/src/config/plugin/instruction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/instruction.ts#L47-L248) | 47-248 |
| Supported filenames (`AGENTS.md` / `CLAUDE.md`) and incremental diff rendering | [`packages/core/src/instruction-discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/instruction-discovery.ts#L127-L159) | 127-159 |
| File size cap `MAX_BYTES` (512 KB), upward traversal, and subdirectory discovery | [`packages/core/src/session/instructions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/instructions.ts#L22-L113) | 22-113 |
| Automatic lazy subdirectory rule discovery when reading files (`read` tool) | [`packages/core/src/tool/plugin/read.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/read.ts#L159-L173) | 159-173 |
| Cross-turn hash tracking and Prompt Cache-friendly incremental injection (`InstructionState`) | [`packages/core/src/session/instruction-state.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/instruction-state.ts#L21-L87) | 21-87 |
| Schema definition for `instructions` in `opencode.json` | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L102-L104) | 102-104 |
| `OPENCODE_CONFIG_DIR`, `OPENCODE_DISABLE_CLAUDE_CODE(_PROMPT)`, and project config disable switch | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L122-L140) | 122-140 |
| Built-in `/init` command registration and prompt template | [`packages/core/src/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command.ts#L29-L47) | 29-47 |

**Key Constants & Mechanisms**:
- `SessionInstructions.MAX_BYTES = 512 * 1024`: 512 KB per-file size limit; oversized rule files are skipped.
- `InstructionDiscovery.filenames()`: Returns `["AGENTS.md", "CLAUDE.md"]` when Claude compatibility is enabled, or `["AGENTS.md"]` when disabled; only the first matching file per directory is loaded.
- `ConfigInstructionPlugin`: Watches both candidate rule files (100ms debounce) and `config.updated` events to hot-reload rule files and `opencode.json` `instructions`; remote URLs are fetched in parallel inside `reconfigure()` (concurrency 4, 5-second timeout per URL).

</details>
