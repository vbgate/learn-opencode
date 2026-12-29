---
title: "AI's Basic Tools: File Read, Write, Edit, Search & Shell Commands"
subtitle: "AI's Basic Tools"
course: "OpenCode Practical Course"
stage: "Stage 2"
lesson: "2.1c"
duration: "22 minutes"
practice: "15 minutes"
level: "Beginner"
description: "Learn OpenCode v2 built-in tools: read, write, edit, patch, shell, glob, grep, webfetch, websearch. Roles, limits, sharper prompts, and errors at a glance."
tags:
  - "Tools"
  - "File Operations"
  - "Search"
  - "Command Execution"
  - "shell"
prerequisite:
  - "2.1 Interface & Basic Operations"
---

# AI's Basic Tools

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/2-daily/basic-tools-notes.mini.webp" 
     alt="AI's Basic Tools Study Notes" 
     data-zoom-src="/images/2-daily/basic-tools-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

::: warning 📖 You Don't Need to Memorize Any Parameters
This lesson is about **which tools AI uses behind the scenes to get your work done**, not about you calling these tools by hand.

Just talk in natural language ("tweak this file for me", "search for all the TODOs", "look up how to fix this error"), and AI picks the most suitable tool on its own.

**So why learn about them?** Once you know where AI's capabilities end, you can:
- Write more precise prompts (for example, knowing you can have AI read a directory, search code, or look up docs online directly)
- Keep calm when something errors or gets truncated (when AI says "results truncated" or "multiple matches found", you'll know how to help it narrow things down)
- Stop AI from taking detours (for example, don't let it hack at files by chaining `cat` and `sed` through `shell`)
:::

---

## What You'll Learn

::: info 🎯 Learning Outcomes
- Tell apart the built-in tools you'll run into most often day to day in OpenCode `v2.5.1`: `read`, `write`, `edit`/`patch`, `shell`, `glob`, `grep`, `webfetch`, and `websearch`
- See at a glance what messages like "file truncated, more pages", "multiple matches found", or "command moved to the background" actually mean
- Understand why dedicated file tools are safer and less hassle than running raw `shell` commands
- Know which situations call for [5.17 Built-in Tools](/en/5-advanced/17-tools) or [2.1d Multimodal Conversations & Interactive Publishing](/en/2-daily/01d-images)
:::

---

## Your Current Challenges

You already know how to chat with AI, but after a few days questions like these tend to pop up:

- "When AI reads a file with thousands of lines, will it miss the code further down?"
- "Will AI mess up my Windows line endings when it edits code, or change the wrong spot?"
- "Why is the terminal tool called `shell` now, when older tutorials say `bash`? And what if a long-running command hangs?"
- "Can AI search on its own to find which files use a function, or to look up a newly released API?"

The answers to all of these lie in AI's built-in tools. Spend a few minutes learning how they divide the work and where their limits are, and directing AI afterwards gets much smoother.

---

## When to Read This Lesson

- You're curious about how AI actually reads and writes files, searches code, and runs commands behind the scenes
- You've seen tool-call records for `shell`, `read`, `edit`, `patch`, `grep`, `glob`, and the like, and want to know what each one does
- You've hit messages such as "output truncated", "multiple matches found", or "cannot read binary file" and want to know how to handle them
- You're upgrading from OpenCode v1 to `v2.5.1` and want a quick rundown of tool renames and behavior changes

---

## 🎒 Before You Start

- [ ] Completed [2.1 Interface & Basic Operations](/en/2-daily/01-interface)
- [ ] Have a working project directory (any code repository or docs folder will do)
- [ ] OpenCode `v2.5.1` is installed and can chat with AI normally

---

## Core Concepts

In OpenCode `v2.5.1`, the tools AI works with most day to day fall into the **5 groups of high-frequency direct tools** below (9 tools in total, provisioned automatically according to the model):

| Group | Tools | What They Do | Analogy |
| --- | --- | --- | --- |
| Reading | **read** | Reads text files, directories, images, PDFs, and audio/video | Opening a file or folder |
| Writing & editing | **write** / **edit** / **patch** | Create/overwrite files, precisely replace fragments, or apply multi-file patches in bulk | Save As / Find and Replace / bulk patching |
| Running commands | **shell** (formerly `bash`) | Runs terminal commands in the project environment, with background support | Typing commands in a terminal |
| Searching locally | **glob** / **grep** | Find paths by filename pattern / search code by content | Searching file names / global text search |
| Looking things up online | **webfetch** / **websearch** | Fetch a given web page / search the web directly for up-to-date information | Opening a web page / using a search engine |

You don't need to memorize a single tool name or parameter. Just talk normally, and AI will combine and call them on its own.

::: info 🤔 What Other Built-in Tools Are There?
Beyond the reading/writing, search, command, and web tools above, the default direct-tool list in OpenCode `v2.5.1` also includes 3 collaboration and interaction tools:

| Tool | Purpose | Further Reading |
| --- | --- | --- |
| **subagent** (formerly `task`) | Spawns dedicated subagents in the background (such as `explore` and `general`) to work in parallel | [Agent Permissions & Security](/en/5-advanced/02c-agent-permissions) |
| **skill** | Loads packaged expert workflows and instruction sets on demand | [Skill Basics](/en/5-advanced/03a-skills-basics) |
| **question** | Pops up a single- or multiple-choice card to confirm with you when a requirement is ambiguous | [5.17 Built-in Tools](/en/5-advanced/17-tools) |

On top of those, worktree management, scheduled automations (`automation.*`), the desktop app's built-in browser, native image/video generation (`generate_image`/`generate_video`), and MCP tools are tucked away by default in the **Code Mode (`execute`)** channel and called on demand, so they don't eat into your everyday context. For the full tool list, the per-model routing rules, and permission configuration, go straight to [5.17 Built-in Tools](/en/5-advanced/17-tools).
:::

::: tip Core Principle: Each Tool Has Its Own Job
As far as possible, don't let AI run `cat`, `sed`, `find`, or `grep` through `shell` to read, write, or search files. The dedicated file tools come with permission checks, paginated truncation, line-ending fidelity, and auto-formatting; command strings cobbled together in `shell` have none of these protections.
:::

---

## Follow Along

### Step 1: Have AI Read Files and Directories (`read`)

**Why**
`read` is the most-used fundamental tool in AI's kit. Whether it's analyzing source code, inspecting a config file, or browsing the directory structure, this is the tool that brings content into view. In `v2.5.1`, `read` natively reads directories and returns them page by page, taking over from the `list` tool that v1 removed.

Try typing this in OpenCode:

```text
Take a look at what's in package.json and then show me which files are in the src directory
```

**You should see**: AI uses `read` on `package.json` and again on the `src` directory, then sums up the results for you.

::: details 📦 What the read Tool Can and Can't Do
**Parameters**:
- `path`: file or directory path (v2 uses `path` in place of the old parameter name `filePath`; relative paths, absolute paths, and `skill://` virtual URIs are all supported)
- `offset`: the line or directory entry to start reading from (1-based; when reading a text file, a negative value is also accepted and counts back from the end of the file, while directories don't accept negative values)
- `limit`: the maximum number of lines or entries to read (`2000` is both the default and the cap)

**Per-page and overlong-line protection**:
- A single read returns at most **`2000` lines** or **`50 KiB`** (it truncates at whichever limit is hit first). Each text line is prefixed with `<line number>: `, and when the output is too long the end carries the note `[Output truncated. Continue reading with offset: ...]`; AI fetches the next page automatically.
- If one line by itself exceeds `50 KiB` (minified JSON or JS on a single line, for example), `read` won't blow up the context with the whole line; it shows only an excerpt of the first **`2000` characters**.

**Directory reads**:
- When given a directory path, or when you mention one as `@directory-name`, `read` lists the entries page by page, subdirectories first and then by name in ascending order; past one page, it likewise gives the starting position of the next page.

**Multimodal file support**:
- `read` sniffs the file type from the magic bytes in the header (not just the extension) and supports images (PNG, JPEG, GIF, WebP; SVG is not included), PDFs, and mainstream audio/video formats (WAV, MP3, AIFF, AAC, OGG, FLAC, M4A, MP4, MPEG, MOV, AVI, FLV, WebM, WMV, 3GP), with a per-file cap of **`20 MiB`**.
- Other binary files, such as archives and executables, are stopped with the message `Cannot read binary file`. The next lesson, [2.1d Multimodal Conversations & Interactive Publishing](/en/2-daily/01d-images), goes into detail on pasting screenshots, analyzing audio/video, and native image generation.

**Smart correction and automatic instruction-file loading**:
- Misspell a filename (`packge.json`, for example) and `read` suggests up to 3 similar names from the same directory or the nearest existing parent directory, matched by case, shared stem, substring, and spelling distance.
- After a file is read successfully, OpenCode also walks up the tree to discover nearby `AGENTS.md` or `CLAUDE.md` instruction files and loads them automatically.
:::

### Step 2: Have AI Create or Overwrite a File (`write`)

**Why**
When a new file is needed, or a small file has to be rewritten in one go, AI calls the `write` tool.

```text
Create a hello.txt in the project root with the content "Hello OpenCode"
```

**You should see**: AI calls `write` to create `hello.txt` and reports that the write succeeded.

::: details 📦 write Tool Parameters and Behavior
- **Parameters**: `path` (the target file path, replacing the old `filePath`) and `content` (the complete file content).
- **Handy details**: missing parent directories are created automatically, and when an existing file is overwritten its original UTF-8 BOM is preserved.
- **Permissions and preview**: a diff preview is generated before the write and the `edit` permission is checked (if the path lies outside the current workspace, an `external_directory` approval is triggered first).
- **Auto-formatting**: once the write completes, the [code formatters](/en/5-advanced/18-formatters) you've enabled (Prettier, gofmt, and so on) run automatically.
:::

::: tip 💡 Good Habit: Have AI Read an Existing File Before Changing It
`v2.5.1` has removed the v1-era hard rule that you must call `read` before writing or you'd get a `must read first` error. Even so, when it comes to actually changing an existing file, reminding AI to read first and then edit is still a good habit: it keeps AI from overwriting existing code from memory. If only a few lines are changing, AI prefers `edit`, which is up next.
:::

<AdInArticle />

### Step 3: Have AI Edit Files Precisely (`edit` and `patch`)

**Why**
When it comes to changing existing code, `edit` is the workhorse. It doesn't rely on fragile line addressing like "change line 18"; instead, it pinpoints the location by finding the original fragment `oldString` and replacing it with `newString`.

```text
Change "Hello OpenCode" in hello.txt to "Hello World"
```

**You should see**: AI calls `edit`, completes the replacement with `oldString: "Hello OpenCode"` and `newString: "Hello World"`, and shows the diff of the change in the interface.

::: details 📦 edit's Three-Tier Matching and Line-Ending Fidelity
**Parameters**:
- `path`: path of the file to modify (replaces the old `filePath`)
- `oldString`: the original text to find and replace (must not be empty and must differ from `newString`)
- `newString`: the new text that replaces it
- `replaceAll`: whether to replace every match in the file; defaults to `false` (the match must be unique)

**Three-tier matching strategy (streamlined and reworked in v2.5.1)**:
1. **Exact match**: an exact search is performed first on a unified LF view.
2. **Typographic-character tolerance**: if that misses, it retries after automatically ignoring curly quotes (`‘’“”`), the different dashes (`–—−`), and special space variants.
3. **Trailing-whitespace tolerance**: if it still misses, it matches line by line while ignoring extra whitespace at the end of each line.

**Line-ending fidelity (LF / CRLF stay intact)**:
Whether the original file uses Linux LF line endings, Windows CRLF, or a mix of the two, `edit` automatically preserves the original newline style for each matched region when it writes back. Only when `oldString` and `newString` differ by nothing but `\r` does it change the newline characters themselves, byte for byte.

**Smart hints when a match fails**:
If `oldString` isn't found and the file is readable at that moment, `edit` checks whether `newString` is already in the file (guarding against duplicate edits), or hands AI up to 12 of the closest lines in the file along with their line numbers, so it can get the edit right in one go. The enabled [code formatters](/en/5-advanced/18-formatters) are likewise triggered automatically once the write is done.
:::

**What if you hit "multiple matches"?**

When `oldString` appears more than once in the same file and `replaceAll` isn't `true`, `edit` refuses to guess and errors out:

```text
Found 3 matches for oldString, but expected exactly one.
Add more surrounding context to make oldString unique, or set replaceAll to true to replace every occurrence.
```

No need to panic when you see this. AI usually corrects itself right away: either it includes a few more lines of context to pin down a unique location, or, when a bulk rename is truly intended, it adds `replaceAll: true`.

::: info 🤔 What About Changing Many Files at Once? `patch` and the Removed `multiedit`
The `multiedit` tool from OpenCode v1 is gone in v2. Besides calling `edit` several times or using `replaceAll: true`, OpenCode now ships a built-in **`patch`** tool (parameter: `patchText`) that applies add, modify, delete, and move operations across multiple files.

In `v2.5.1`, OpenCode switches automatically based on the model, so there's nothing to manage by hand:
- With **GPT-5+ series models**, OpenCode automatically enables `patch` and hides `edit`/`write`;
- With **other models** (Claude, Gemini, GLM, MiniMax, DeepSeek, and so on), it enables `edit`/`write` and hides `patch`.

Whichever of `write`, `edit`, or `patch` the model uses, all of them are governed by the **`edit` permission**.
:::

### Step 4: Have AI Run Commands (`shell`, formerly `bash`)

**Why**
Running unit tests, installing dependencies, checking `git status`, executing build scripts: anything that needs a terminal goes to the **`shell`** tool.

In OpenCode v2, this tool was officially renamed from v1's `bash` to **`shell`** (if you have older config files or permission rules that say `bash`, they remain backward compatible and are mapped to `shell` automatically at load time).

```text
Run git status for me
```

**You should see**: AI calls the `shell` tool to run `git status` and lays out the current state of changes in the repository.

::: details 📦 shell Tool Parameters and How It Runs
| Parameter | Required | Description |
| --- | --- | --- |
| `command` | Yes | The shell command string to execute |
| `workdir` | No | Working directory; defaults to the current session directory |
| `timeout` | No | Timeout in milliseconds; defaults to `120000` (2 minutes) |
| `background` | No | Set to `true` to run in the background immediately (good for dev servers and long-running builds); no need to append `&`, and the session is notified automatically when it finishes |

Compared with v1's `bash`, `shell` drops the mandatory `description` parameter and adds native `background` support.

**Timeout and output protection**:
- **A timeout doesn't waste the run**: after the default 2-minute timeout, **a foreground command automatically moves to the background and keeps running**, reporting its `shellID` and output log path, and the session is notified automatically when it finishes; only commands that were started with `background: true` are stopped when they time out.
- **Large output spills to disk automatically**: when a command's output exceeds the default threshold (`2000` lines or `50 KiB`, adjustable via `tool_output` in `opencode.json`), OpenCode saves the full output to `tool-output/` (kept for 7 days by default) and returns only a truncated preview plus the full file path to AI.
- **Environment injection**: the `OPENCODE_SESSION_ID` environment variable is injected automatically at execution time.

**Security and permission boundaries**:
- The built-in **portable shell scanner** statically breaks down subcommands and directory arguments (no longer relying on `tree-sitter-bash`); as soon as a command touches a directory outside the current project, it triggers an `external_directory` approval.
- For commands that can't be analyzed statically because they contain dynamic constructs such as `eval`: if you've configured any `deny` rule for `shell`, OpenCode refuses to run them outright; with no `deny` rule configured, they still trigger the wildcard external-directory check, and the approval can't be saved as a permanent allow.
- By default, ordinary commands inside the project don't pop up a prompt for every single one; you're only stopped for confirmation when an operation crosses the workspace boundary or hits your custom `ask`/`deny` rules. See [5.5 Permission Control](/en/5-advanced/05-permissions) for how to write permission rules.
:::

::: danger 🚫 Don't Let AI Use shell for File Operations
This is the most common place things go off track day to day: `shell` is for running commands, not for standing in for the read/write and search tools.

| ❌ Don't Do This | ✅ Do This Instead |
| --- | --- |
| Reading a file with `cat` | Use the `read` tool |
| Writing a file with `echo > file` | Use the `write` tool |
| Changing a file with `sed` / `perl` | Use the `edit` (or `patch`) tool |
| Finding files with `find` | Use the `glob` tool |
| Searching content with `grep` / `rg` | Use the `grep` tool |

The dedicated tools have fine-grained permission checks, line-ending fidelity, paginated results, and auto-formatting; bypassing those protections with raw `shell` makes it all too easy to damage files by accident.
:::

### Step 5: Have AI Search the Codebase (`glob` and `grep`)

**Why**
Once a project has dozens or hundreds of files, there's no way AI can read them all. `glob` and `grep` are both powered by the fast `ripgrep` under the hood; one finds file names, the other searches file contents.

**Find files by name (`glob`)**:

```text
Find all the test files in the project
```

**You should see**: AI calls `glob` (with something like `pattern: "**/*.test.ts"`) and quickly returns a list of matching file paths.

**Search file contents (`grep`)**:

```text
Find every place console.log is used under the src directory
```

**You should see**: AI calls `grep` and returns the matching file paths, line numbers, and a preview of each matching line.

| What You Want to Do | What AI Will Use | Example Prompt |
| --- | --- | --- |
| Find where a function is called | `grep` | "Search for every place that calls `getUserData`" |
| Find where files of a certain kind live | `glob` | "Find all the config files in the project" |
| Find an exact match for a string containing special symbols | `grep` (`literal: true`) | "Search for the literal string `process.env.API_URL`" |
| List a directory's structure | `read` (directory mode) or `glob` | "List all the `.tsx` files under `src/components`" |

::: details 📦 glob and grep: Parameters, Ordering, and Limits
**`glob` parameters**:
- `pattern` (required): wildcard pattern, such as `"**/*.ts"` or `"src/**/*.tsx"`
- `path` (optional): starting directory; defaults to the current directory
- `hidden` (optional): whether to include hidden files and directories; defaults to `false`
- `limit` (optional): maximum number of files to return; defaults to `100`

**`grep` parameters**:
- `pattern` (required): regular expression or plain text (must not be empty)
- `path` (optional): file or directory to search; defaults to the current directory
- `include` (optional): glob filter on file names, such as `"*.{ts,tsx}"`
- `literal` (optional): when set to `true`, matches exact plain text instead of a regular expression; defaults to `false`
- `caseSensitive` (optional): whether matching is case-sensitive; defaults to `true`
- `limit` (optional): maximum number of matching lines to return; defaults to `100`

**Practical limits (v2.5.1 behavior)**:
- **Default cap and timeout**: `glob` and `grep` return at most **`100` results** by default (`DEFAULT_SEARCH_LIMIT`), and a single search times out after **`30` seconds** (`DEFAULT_SEARCH_TIMEOUT_MS`). When results exceed the cap, a truncation note appears at the end.
- **Result order**: both take the first `limit` results in the order `ripgrep` streams through the files, and **no longer re-sort by file modification time**.
- **Ignore rules**: the underlying `ripgrep` respects `.gitignore` by default and excludes `.git/**` (which is why `node_modules/` and `dist/` don't flood the results). To search a directory that `.gitignore` excludes, add an `.ignore` file in the project root to let it through.
- **Overlong lines and the byte budget**: when `grep` hits a line longer than `2000` characters, it cuts out a window centered on the first match; the total output is also protected by a `50 KiB` budget (`tool_output.max_bytes`).
:::

::: tip How to Help AI When Search Results Are Truncated
Just narrow the scope in your prompt:
- Name a subdirectory: "search only under the `src/auth` directory"
- Name a file extension: "look only at `.ts` and `.tsx` files"
- Have it search for plain text or a more specific keyword, or, if needed, ask it to raise `limit`
:::

### Step 6: Have AI Fetch Web Pages and Search the Web (`webfetch` and `websearch`)

**Why**
When a freshly upgraded third-party library throws errors, the official docs need checking, or real-time information is required, AI doesn't have to guess from stale memory; it can use `webfetch` and `websearch` directly.

```text
Search the web for the latest gotchas around the VitePress cleanUrls setting
```

**You should see**: AI calls `websearch` to find relevant pages and, when needed, calls `webfetch` to pull the official docs as Markdown and read them for you.

::: details 📦 What webfetch and websearch Can and Can't Do
**`webfetch` (fetches a given URL)**:
- Parameters: `url` (must be `http://` or `https://`; embedding a username and password in the URL is not allowed), `format` (`markdown` by default / `text` / `html`), and `timeout` (`30` seconds by default, `120` seconds at most).
- Only text-type responses are supported (HTML, Markdown, plain text, JSON, XML, and so on), capped at **`5 MiB`**; images on a page or binary files are rejected outright.
- It follows redirects manually, up to **`10` hops**, re-checking the `webfetch` deny rules at every hop so that a redirect can't be used to slip past them.

**`websearch` (web search, now a stable feature)**:
- In `v2.5.1`, `websearch` has graduated from an experimental feature to a **built-in tool that's on by default**, and it **no longer requires** setting `OPENCODE_ENABLE_EXA` as older tutorials did.
- It takes a single parameter, `query`. If no search provider has been chosen in `opencode.json` yet, a confirmation card pops up the first time it's triggered, letting you allow it (rotating randomly through the built-in providers), pick a specific provider, or turn web search off.
- See [5.23 Web Search & Fetch](/en/5-advanced/23-web-search) for detailed configuration.
:::

---

## Tool Collaboration: How AI Chains Tools Together

In real coding work, AI automatically chains several tools into a pipeline. Here are 3 high-frequency everyday scenarios:

**Scenario 1: Renaming a function in bulk**

```text
You: Rename every getUserData in the project to fetchUserInfo, and run the tests while you're at it

AI's workflow:
1. grep searches for "getUserData" → finds every occurrence
2. read pulls in the context of the affected files to check for name collisions
3. edit (with replaceAll: true) or patch performs the replacement, and formatting is triggered automatically
4. shell runs the test command to verify the change passes
```

**Scenario 2: Tracking down an unfamiliar error**

```text
You: After login it doesn't redirect to the home page. Help me look into it

AI's workflow:
1. glob finds the files related to login and routing
2. grep searches for "login", "redirect", or "navigate"
3. read goes through the core logic files to reconstruct the execution path
4. Pinpoints the root cause, using websearch / webfetch to check routing differences between framework versions if needed
```

**Scenario 3: Adopting an unfamiliar new library**

```text
You: Add a new feature from a certain library to the current project, following the latest official docs

AI's workflow:
1. websearch searches for the latest doc page
2. webfetch pulls the doc page as Markdown to study the usage in depth
3. read checks package.json and the project's entry file
4. shell installs the dependency, write / edit adds the code, and a build runs to verify
```

---

## Checkpoint ✅

> Move on once you can tick every item

- [ ] Know that `read` reads files (2000 lines / 50 KiB per page) as well as directories and images/PDFs/audio/video, and that there's no longer a separate `list` tool
- [ ] Know that `write` / `edit` take a `path` parameter, that GPT-5+ series models automatically switch to `patch` for multi-file edits, and that all three share the `edit` permission
- [ ] Know that the terminal tool was renamed to `shell` in v2 (the `bash` in old configs still works), that the default timeout is 2 minutes, and that foreground commands automatically move to the background
- [ ] Know not to let AI use `cat` / `sed` / `find` inside `shell` in place of the dedicated file tools
- [ ] Know that `glob` searches file names and `grep` searches contents (each capped at 100 results with a 30-second timeout by default), and that `websearch` is now stable and can go online directly

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| AI reports `File not found` | The file path is wrong or misspelled | `read` offers up to 3 similar file names; check the path and tell AI the right one |
| AI reports `Found N matches for oldString` | The `edit` target fragment appears more than once in the file | A normal safety stop; AI will add more context or switch to `replaceAll: true` |
| AI reports `Could not find oldString` | The file contents no longer match what AI remembers (say, the indentation differs) | `edit` automatically attaches a hint with the closest lines, or have AI `read` the latest contents first and then edit |
| `Output truncated` appears, or the output is cut off | The file exceeds 2000 lines / 50 KiB, or the `shell` output exceeds the limit | A normal protection mechanism: when reading a file, AI pages through with `offset`; the command's full output has been saved to disk and AI can look at it as needed |
| A long-running command reports moving to the background after 2 minutes | `shell` times out after 2 minutes by default, and a foreground command that times out automatically moves to the background and keeps running | Don't run it again; wait for the automatic notification when the background run finishes, or remind AI to raise `timeout` from the start / use background mode |
| `glob` or `grep` can't find files in `dist/` or `build/` | The underlying `ripgrep` respects `.gitignore` by default | This is normal noise reduction; if you really need to search there, put an `.ignore` file in the project root with `!dist/` to let it through |
| AI fails to fetch a web image link or reports `webfetch` unavailable | Starting in `v2.7.0`, the standalone `webfetch` tool was removed and moved to Code Mode `fetch()` (still gated by the `webfetch` permission; custom agents that deny `execute` must allow it to fetch URLs directly), and text page fetches do not ingest images | Drag local images straight into the conversation or read them with `read` (see [2.1d Multimodal Conversations & Interactive Publishing](/en/2-daily/01d-images)); see [5.5 Permissions & Security](/en/5-advanced/05-permissions) for `execute` / `webfetch` rules |
| AI takes shortcuts with `cat` or `sed` on files | The prompt leans too heavily on terminal command-line style | Tell it directly: "use the `read` / `edit` tools, not `shell`" |

---

## Lesson Summary

The core tools you'll use most day to day in OpenCode `v2.5.1`:

| Tool | Purpose | What to Remember |
| --- | --- | --- |
| `read` | Reads files, directories, and multimodal media | 2000 lines / 50 KiB per page; supports paginated directories and images/PDFs/audio/video (20 MiB cap); replaces the old `list` |
| `write` | Creates or overwrites files | Takes `path`; creates parent directories automatically, keeps the BOM, and auto-formats after writing |
| `edit` / `patch` | Precise replacement / bulk multi-file patches | `edit` has three-tier tolerance and line-ending fidelity; GPT-5+ switches to `patch` automatically; the old `multiedit` is removed |
| `shell` (formerly `bash`) | Runs terminal commands | Moves to the background after the default 2-minute timeout; native `background`; the old permission name `bash` remains backward compatible |
| `glob` | Searches file names by wildcard pattern | Powered by `ripgrep`; capped at 100 results by default, hidden files not included |
| `grep` | Searches file contents by regex or plain text | Powered by `ripgrep`; supports `literal` plain-text matching; capped at 100 results with a 50 KiB budget by default |
| Code Mode `fetch()` / `websearch` | Fetches web pages / searches the web | `websearch` is now stable and needs no `OPENCODE_ENABLE_EXA`; starting in `v2.7.0`, standalone `webfetch` moved into Code Mode `fetch()` (still gated by the `webfetch` permission) |

Remember three practical habits:
1. **Dedicated tools over `shell`**: leave reading, writing, editing, and searching to the dedicated tools; the terminal is only for running commands.
2. **Truncation and blocking are protections**: large files are paginated automatically, multiple matches are refused rather than guessed at, and timed-out commands move to the background; no need to panic when you see these messages.
3. **Go to the advanced course to dig into tools and permissions**: the complete built-in tool landscape, the Code Mode sandbox channel, and fine-grained `permissions` rules are all in [5.17 Built-in Tools](/en/5-advanced/17-tools).

---

## Next Lesson Preview

> Up next: **[2.1d Multimodal Conversations & Interactive Publishing](/en/2-daily/01d-images)**.
>
> You'll learn:
> - How to paste screenshots straight to AI for debugging, plus Linux clipboard setup for image pasting
> - How to reference local images, PDFs, and audio/video files for AI to analyze, plus the recovery mechanism that keeps media from exceeding limits
> - How to draw directly with the native `generate_image` and publish browsable web pages in one click with interactive Artifacts

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Feature | File Path | Lines |
| --- | --- | --- |
| Master registry of built-in tools and plugins | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/internal.ts#L214-L289) | 214-289 |
| Per-model routing policy (GPT-5+ switches to `patch`) | [`packages/core/src/tool/model-policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/model-policy.ts#L1-L38) | 1-38 |
| `read` tool definition, parameters, and description | [`packages/core/src/tool/plugin/read.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/read.ts#L18-L44) | 18-44 |
| `read` missing-path handling and similar-filename suggestions | [`packages/core/src/tool/plugin/read.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/read.ts#L282-L333) | 282-333 |
| `read` pagination, overlong-line excerpt, and media constants | [`packages/core/src/tool/read-filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/read-filesystem.ts#L12-L21) | 12-21 |
| `read` directory pagination and sorting implementation | [`packages/core/src/tool/read-filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/read-filesystem.ts#L357-L373) | 357-373 |
| Media magic-byte sniffing and supported audio/video formats | [`packages/core/src/mime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mime.ts#L9-L76) | 9-76 |
| `write` tool definition and parameters | [`packages/core/src/tool/plugin/write.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/write.ts#L15-L68) | 15-68 |
| Unified write pipeline (permissions, BOM, formatting) | [`packages/core/src/file-write.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-write.ts#L62-L102) | 62-102 |
| `edit` tool definition and parameters | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/edit.ts#L19-L35) | 19-35 |
| `edit` three-tier matching and line-ending fidelity implementation | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/edit.ts#L43-L204) | 43-204 |
| `edit` context hint on a failed match (`missHint`) | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/edit.ts#L215-L257) | 215-257 |
| `edit` not-found and multiple-match errors | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/edit.ts#L351-L368) | 351-368 |
| `patch` multi-file patch tool definition | [`packages/core/src/tool/plugin/patch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/patch.ts#L20-L76) | 20-76 |
| `shell` tool definition, parameters, and default timeout | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L81) | 33-81 |
| Portable shell permission scanner | [`packages/core/src/shell/permissions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/shell/permissions.ts#L9-L63) | 9-63 |
| Generic output truncation and on-disk retention period constants | [`packages/core/src/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool-output.ts#L13-L16) | 13-16 |
| `glob` tool definition and truncated output | [`packages/core/src/tool/plugin/glob.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/glob.ts#L16-L43) | 16-43 |
| `grep` tool definition and byte-budget truncation | [`packages/core/src/tool/plugin/grep.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/grep.ts#L17-L75) | 17-75 |
| `ripgrep` underlying execution and `MAX_LINE_CHARS` | [`packages/core/src/ripgrep.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/ripgrep.ts#L212-L323) | 21-22, 212-323 |
| Search default cap and 30-second timeout constants | [`packages/core/src/filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/filesystem.ts#L68-L85) | 68-85 |
| Search timeout and truncation wrapper (`bounded`) | [`packages/core/src/tool/search.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/search.ts#L22-L34) | 22-34 |
| `webfetch` parameters, 5 MiB limit, and redirect validation | [`packages/core/src/tool/plugin/webfetch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/webfetch.ts#L13-L107) | 13-107 |
| `websearch` parameters and interactive provider selection | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/websearch.ts#L13-L155) | 13-155 |
| Compatibility mapping for v1 tool and permission names (`bash` → `shell`) | [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L29-L41) | 29-41 |
| Default Agent permission rules (`.env` ask protection) | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L61) | 48-61 |

**Key Constants**:
- `MAX_READ_LINES = 2_000` / `MAX_READ_BYTES = 50 * 1024` / `EXCERPT_CHARS = 2_000`: per-page and overlong-single-line excerpt caps for `read`
- `MAX_MEDIA_INGEST_BYTES = 20 * 1024 * 1024`: 20 MiB per-media-file cap for `read`
- `DEFAULT_TIMEOUT_MS = 120_000`: default 2-minute timeout for `shell`
- `ToolOutput.MAX_LINES = 2_000` / `ToolOutput.MAX_BYTES = 50 * 1024` / `ToolOutput.RETENTION = 7d`: generic tool-output truncation and on-disk retention period
- `DEFAULT_SEARCH_LIMIT = 100` / `DEFAULT_SEARCH_TIMEOUT_MS = 30_000`: default result count and 30-second timeout for `glob` and `grep`
- `Ripgrep.MAX_LINE_CHARS = 2_000`: per-line preview window length for `grep`
- `MAX_RESPONSE_BYTES = 5 * 1024 * 1024` / `MAX_REDIRECTS = 10`: response body cap and maximum redirect count for `webfetch`

**Key Functions**:
- `matchView()` / `withRegionEndings()`: `edit`'s three-tier matching (exact → typographic-character tolerance → trailing-whitespace tolerance) and LF/CRLF line-ending fidelity
- `missHint()`: when `edit` finds no match, checks whether the change is already applied or returns the closest context
- `ShellPermissions.requests()`: portable static command scanning and external-directory permission checks for `shell`
- `ConfigMigrateV1.normalizeAction()`: maps the v1 permission actions `bash`, `task`, and `write`/`patch`/`apply_patch` to their v2 action names for compatibility

</details>
