---
title: "C3 Learning Programming with AI: Hands-On Coding Tutor"
subtitle: "Turn AI into Your Personal Programming Tutor"
course: "OpenCode Practical Course"
stage: "Stage 4"
lesson: "C3"
duration: "20 minutes"
practice: "25 minutes"
level: "Beginner"
description: "Learn programming from scratch with OpenCode v2.5.1: switch plan/build with Shift+Tab, run code via shell, review with @file, and reuse learning skills."
tags:
  - "Learning"
  - "Programming"
  - "Tutorial"
prerequisite:
  - "2.1 Interface & Basic Operations"
---

# C3 Learning Programming with AI

> 💡 **TL;DR**: Turn AI into your personal programming tutor—learn from scratch by asking, coding, and building hands-on.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/4-scenarios/office-learn-notes.mini.webp"
     alt="C3 Learning Programming with AI Study Notes"
     data-zoom-src="/images/4-scenarios/office-learn-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Pick up a new programming language with AI guidance
- Have AI break down how code actually works
- Build and complete practical mini-projects
- Develop effective habits for learning to code

---

## Your Current Struggles

- You want to learn programming, but have no idea where to start
- Tutorials make sense while reading, yet you freeze the moment you try to write code yourself
- You get stuck on errors with nobody around to ask

---

## When to Use This Approach

- When you need: a patient, interactive tutor to guide you from zero programming experience
- And you don't want to: nod off halfway through dry passive tutorials

---

## 🎒 Before You Start

> Make sure you have completed the following:

- [ ] Completed [2.1 Interface & Basic Operations](/en/2-daily/01-interface)
- [ ] Brought a curious, hands-on mindset

---

## Core Concepts

### Why Learn Programming with AI

| Traditional Learning | AI-Assisted Learning |
| --- | --- |
| Watch tutorials and take passive notes | Ask questions as you go and get instant answers |
| Search forums whenever you get stuck | Ask AI directly to explain the concept or error |
| No feedback on practice exercises | Immediate AI code review and suggestions |
| Fixed syllabus pace | Learn entirely at your own pace |

### Learning Loop

```text
Concept Learning → Hands-On Practice → Troubleshooting → Project Building
```

### Available Tools & Commands (OpenCode v2.5.1)

| Tool / Command | Purpose | Key Notes |
| --- | --- | --- |
| `Shift+Tab` | Switch between `plan` (read-only discussion) and `build` (writing code) | Use `plan` to explore concepts first, then switch to `build` for hands-on exercises |
| `@explore` subagent | Quickly explore codebases, locate files, and trace implementations | Built-in read-only subagent that you can invoke manually via `@explore` |
| `read` / `shell` tools | Read source files / run practice scripts | In v2, file and directory browsing is handled by `read`, `glob`, and `grep`; command execution is named `shell` |
| `skill` tool | Load reusable learning templates (`SKILL.md`) | Supports `.opencode/skills/<name>/SKILL.md` (also compatible with `.opencode/skill/` and `.claude/skills/`) |
| `/editor` | Draft long prompts or multi-line code in an external editor | Opens the editor configured in your `EDITOR` environment variable |
| `/models` | Switch between models | Use a cost-effective model for basic explanations and switch to a stronger reasoning model for tough debugging |
| `websearch` / `webfetch` | Look up official docs and API usage | Ask AI to search the web or fetch documentation pages whenever you need up-to-date library references |

::: tip Tips
- In the TUI, type `@path/to/file` to reference a file directly and have AI review your code line by line.
- The legacy v1 standalone `codesearch` tool (formerly gated by `OPENCODE_ENABLE_EXA`) and the experimental `lsp` tool (`OPENCODE_EXPERIMENTAL_LSP_TOOL`) have been removed in OpenCode `v2.5.1`. Use `@explore`, `grep`, and `read` to inspect local code, and `websearch` / `webfetch` to check external documentation.
:::

---

## Follow Along

### Step 1: Choose a Language to Learn

**Why**  
Let AI evaluate your goals and point you to the best starting line.

#### Use `@explore` to Size Up an Open-Source Project

If you prefer learning by reading real open-source repositories, switch to `plan` mode and ask `@explore` for a quick map first:

```text
@explore Analyze this project at "quick" thoroughness:
1. Primary language and framework
2. Directory structure (entry points and core modules)
3. The top 3 files a beginner should read first
```

#### Ask AI for a Beginner Recommendation

```text
I have zero programming background and want to learn coding to boost my productivity at work. Please help me compare:
1. Which is the best starting language for me: Python, JavaScript, or Go?
2. Key strengths and typical use cases of each language
3. A recommended step-by-step learning path
```

### Step 2: Learn Your First Concept

<AdInArticle />

**Why**  
Start from the fundamentals and build up one concept at a time.

Assuming you picked Python:

```text
I'm starting to learn Python. Please teach me from the very basics:
1. What is a variable?
2. Give me a simple, concrete example
3. Give me a short hands-on exercise to try
```

### Step 3: Write Code Hands-On

**Why**  
Programming is a skill you only build by writing and running real code.

#### Use `/editor` for Multi-Line Code or Long Questions

Whenever you want to paste a longer code snippet or draft a detailed question, run:

```text
/editor
```

> `/editor` launches the editor set in your `EDITOR` environment variable. Save and close the editor, and its contents automatically populate the prompt input box.

#### Press `Shift+Tab` to Switch to Build Mode and Create a Practice File

```text
Create a practice file learn/01_hello.py that:
- Prints "Hello, World!"
- Stores my name in a variable
- Prints a personalized welcome message

Once created, show me how to run it using the shell tool.
```

**What you should see**: AI uses the `write` tool to generate `learn/01_hello.py`, then walks you through running it (or requests permission to run `python3 learn/01_hello.py` via the `shell` tool).

### Step 4: Debug Errors as They Happen

**Why**  
Whenever you hit a wall, bring the exact error straight to AI.

```text
I ran my code and hit this error:
SyntaxError: invalid syntax

What does this mean, and how do I fix it?
```

### Step 5: Build a Small Practice Project

**Why**  
Real retention happens when you combine concepts inside a working project.

```text
I've learned variables, conditionals, and loops. Suggest a fitting practice project that:
- Has moderate difficulty
- Uses the concepts I've learned so far
- Solves a genuinely useful task

Then guide me through building it step by step.
```

---

## Learning Tips

### Ask Effective Questions

```text
# ❌ Vague question
Why doesn't this code work?

# ✅ Specific question
This code throws an IndexError. I expected it to print the first item in the list,
but it failed instead. Here is the code:
print(my_list[1])
```

### Have AI Review Your Code (Reference Files with `@`)

```text
@learn/my_code.py Please review this file:
1. Are there any bugs?
2. What can be simplified or improved?
3. Does it follow Python best practices?
```

---

## Checkpoint ✅

> Complete all items below before moving on:

- [ ] Used AI to decide which programming language to learn
- [ ] Practiced switching between `plan` and `build` modes with `Shift+Tab`
- [ ] Learned at least one core concept, then wrote and ran code yourself
- [ ] Completed a small hands-on exercise

---

## Common Pitfalls

| Symptom | Cause | How to Fix It |
| --- | --- | --- |
| Explanations go over your head | The response is too jargon-heavy | Explicitly ask AI to "explain in plain beginner terms + give a concrete example + give a small exercise" |
| Exercises feel overwhelming | Skipped foundational steps | Step back to the simplest concept and build up gradually |
| Pressing `Tab` doesn't switch modes | In v2, the default shortcut for cycling agents changed to `Shift+Tab` | Press `Shift+Tab` to toggle between `plan` and `build` |
| Can't find `lsp` or `codesearch` from older tutorials | Both legacy tools were removed in `v2.5.1` | Use `read`, `grep`, and `@explore` for local code, and `websearch` for external docs |

---

## Advanced: Explore More Features

### 1) `websearch`: Look Up Current API & Library Usage

When you encounter an unfamiliar third-party or standard library module, ask AI to fetch current official documentation and examples directly:

```text
Use websearch to look up common Python pathlib file-operation examples, then give me 3 beginner exercises.
```

### 2) `skill`: Turn Your Learning Style into a Reusable Template

You can capture your preferred tutoring workflow in a Skill so every new topic follows the exact teaching style that works best for you.

**Create `.opencode/skills/python-basics/SKILL.md`**:

```markdown
---
name: python-basics
description: Beginner-friendly Python fundamentals tutor
---

## What I do

- Explain Python fundamentals using everyday analogies
- Include 1 short example and 1 hands-on exercise after every explanation
- Help debug common mistakes step by step—give hints first instead of revealing the full solution right away

## When to use me

Use when learning Python basic syntax, data types, and control flow.
```

OpenCode automatically discovers `SKILL.md` files in the following directories:

- `.opencode/skills/<name>/SKILL.md` (compatible with `.opencode/skill/<name>/SKILL.md`)
- `~/.config/opencode/skills/<name>/SKILL.md` (compatible with `~/.config/opencode/skill/<name>/SKILL.md`)
- `.claude/skills/<name>/SKILL.md` and `~/.claude/skills/<name>/SKILL.md`

### 3) Config Variable Substitution (`{env:...}` / `{file:...}`)

If you configure custom models or API keys in `opencode.json`, reference secrets with `{env:VAR}` or `{file:path}` instead of hardcoding plaintext credentials:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "openai": {
      "settings": {
        "apiKey": "{env:OPENAI_API_KEY}"
      }
    }
  }
}
```

> For complete configuration details, see [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) and [5.19 LSP Servers](/en/5-advanced/19-lsp).

---

## Lesson Summary

You learned how to:

1. Map out a programming learning path with AI and switch between `plan` and `build` modes using `Shift+Tab`
2. Learn interactively by asking questions and practicing code with `read`, `shell`, and `/editor`
3. Reference files with `@path/to/file` for code reviews and encode reusable tutoring preferences with `skill`
4. Lock in new concepts by building practical mini-projects

---

## Next Lesson Preview

> Up next: **[C4 Automation Scripts](/en/4-scenarios/office-automation)** — have AI write scripts and set up native scheduled automations to eliminate repetitive manual work for good.

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| `Shift+Tab` agent-cycling keybind (`agent.cycle`) | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L175-L182) | 175-182 |
| `/models` model-switching prompt | [`packages/tui/src/component/usage.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/usage.tsx#L295-L310) | 295-310 |
| `/editor` command entry point | [`packages/tui/src/mini/footer.command.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/mini/footer.command.tsx#L418-L426) | 418-426 |
| `shell` tool implementation | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L1-L40) | 1-40 |
| `read` tool implementation | [`packages/core/src/tool/plugin/read.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/read.ts#L1-L40) | 1-40 |
| `skill` directory scanning (`skill/` and `skills/`) | [`packages/core/src/config/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/skill.ts#L120-L132) | 120-132 |
| Top-level `providers` configuration schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L115-L125) | 115-125 |

</details>
