---
title: "OpenCode Session Export & Sharing: /export & session import"
subtitle: "Why /share was removed and how to export Markdown/JSON or collaborate in OpenCode v2"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.16"
duration: "15 minutes"
practice: "15 minutes"
level: "Advanced"
description: "How to export and share OpenCode v2 sessions after /share and opncd.ai removal: step-by-step guide to /export, session export/import, and serve/pair collaboration."
tags:
  - "Session Sharing"
  - "Session Export"
  - "Team Collaboration"
  - "Migration"
prerequisite:
  - "2.2 Managing Sessions"
  - "5.1a Configuration Basics"
---

# 5.16 Session Sharing & Export

> 💡 **In one sentence**: OpenCode `v2.5.1` has removed `/share` public-link sharing; for team collaboration, switch to one of three approaches instead: **`/export` for readable exports**, **`opencode session export`/`import` for complete handoffs**, and **`opencode serve` + `opencode pair` for real-time access**.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/share-notes.mini.webp"
     alt="5.16 Session Sharing Study Notes"
     data-zoom-src="/images/5-advanced/share-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Understand the real status of `/share`, `opncd.ai` links, and the sharing fields in `opencode.json` in OpenCode `v2.5.1`
- Export a Markdown transcript or a JSON session archive with the TUI `/export` or the Desktop `/export`
- Hand a whole session to a colleague with `opencode session export` / `import` so they can reproduce and continue it, and use `--sanitize` correctly
- Use `opencode serve` and `opencode pair` to let LAN or remote devices access the same sessions in real time

---

## v1 → v2.5.1: Current State and Migration Reference

If you upgraded from OpenCode v1, or followed a `/share` guide in an older tutorial, start by noting three facts verified against the `v2.5.1` source code:

1. **Public-link sharing has been removed**: The TUI no longer provides the `/share` and `/unshare` commands, the old public page service at `opncd.ai/s/<share-id>` has been shut down, and the CLI's `opencode run --share` has been removed as well. The `session.share` and `session.unshare` key names in `cli.json` are kept only for configuration compatibility—both default to `"none"`, and their descriptions are marked `Deprecated: session sharing was removed`.
2. **`share` / `enterprise.url` in `opencode.json` has no effect at runtime**: The `v2.5.1` config schema and normalizer still accept `share` (`"manual"` / `"auto"` / `"disabled"`), `enterprise.url`, and the even older `autoshare` field, so that legacy project config files don't fail validation after upgrading; but no runtime logic on the server or the client reads these two fields anymore.
3. **Conversations stay local in SQLite by default**: All session records are stored in `~/.local/share/opencode/opencode.db` (confirm with `opencode debug paths db`) and are never uploaded automatically to an external public page. The `share_url` column retained in the database's `session` table exists only for automatic v1 data migration compatibility.

::: info 🔄 v1 → v2.5.1 Sharing Capability Migration Table
| v1 Approach | v2.5.1 Status | Recommended Replacement in v2.5.1 |
| --- | --- | --- |
| TUI `/share` generating an `opncd.ai/s/<id>` link | Removed | Use `/export` to export a Markdown file to send as a document, or export JSON for a colleague to import |
| TUI `/unshare` to cancel public sharing | Removed | Nothing to do—local sessions never generate public links |
| `opencode export` / `opencode import` | Merged into the `session` subcommand | `opencode session export [id]` / `opencode session import <file>` |
| `opencode run --share` | Removed | Archive to JSON afterwards with `opencode session export <id>` |
| `share`, `enterprise.url`, and `autoshare` in `opencode.json` | Kept for schema-compatible parsing only; no effect at runtime | Pass local export files instead, or use `opencode serve` + `opencode pair` for real-time access |
| `session.share` / `session.unshare` in `cli.json` | Deprecated (default `"none"`) | Use `session.export` (default `<leader>x`), `session.copy`, and `session.copy.id` instead |
:::

---

## Choosing Among the Three Collaboration Approaches

With the centralized public links gone, team collaboration and conversation archiving are actually easier to keep under control. Just pick the approach that matches what you actually need:

| What You Want to Do | Recommended Approach | Advantages | Best For |
| --- | --- | --- | --- |
| Send something for colleagues to read, or paste it into a PR / docs / Lark | **Approach 1: TUI `/export` (Markdown)** | Optionally keep or hide thinking blocks and tool calls; supports one-click copy to the clipboard | Code review records, post-mortems, knowledge base archiving |
| Let a colleague restore the full context and carry on the conversation / fork it | **Approach 2: CLI `session export` + `import` (JSON)** | Restores all settled messages and usage statistics in full; imports from a local file or an intranet URL | Cross-machine migration, handing off a complex troubleshooting session, filing a sanitized issue upstream |
| Access from a phone or tablet, or have the team connect to the same dev machine | **Approach 3: `opencode serve` + `opencode pair`** | Browsers or a remote TUI share the same sessions in real time; one-time pairing codes expire after 5 minutes | Collaborating on a remote dev machine, checking task progress across devices in real time |

---

## Approach 1: One-Click Export in the TUI and Desktop (`/export`)

### Exporting Markdown or JSON in the TUI

In any active session, type `/export` and press Enter, or use the default shortcut <kbd>Ctrl</kbd>+<kbd>X</kbd> → release → <kbd>X</kbd> (`session.export` in `cli.json`).

You'll see the `Export session` options dialog:

| Option | Values | Default | Description |
| --- | --- | --- | --- |
| `Format` | `markdown` / `json` | `markdown` | Export as human-readable Markdown, or as JSON that can be imported again |
| `Location` | `project` / `temp` | `project` | Save to the current working directory, or to the system temp directory (`tmpdir()`) |
| `Thinking` (Markdown only) | `include` / `exclude` | `include` | Whether to include the AI's reasoning blocks (rendered as `_Thinking:_`) |
| `Tools` (Markdown only) | `include` / `exclude` | `include` | Whether to include tool call names, JSON arguments, and outputs |
| `Sanitize` (JSON only) | `on` / `off` | `off` | When on, sanitizes the entire JSON content (see the caveats below) |

Keys:

- <kbd>↑</kbd> / <kbd>↓</kbd> move the selected row
- <kbd>←</kbd> / <kbd>→</kbd> or <kbd>Space</kbd> switch the value of the current row
- <kbd>Enter</kbd> saves to a file at `session-<random UUID>.md` or `session-<random UUID>.json`; the `Session exported` dialog then appears, and pressing <kbd>c</kbd> there copies the saved path
- <kbd>c</kbd> copies the exported content straight to the system clipboard without writing to disk

**Illustrative structure of the exported Markdown**:

````markdown
# Fix login callback timeout

**Session ID:** ses_7Kd2Qx...
**Created:** 2026/12/13 14:10:05
**Updated:** 2026/12/13 14:32:18

---

## User

Help me look into the intermittent OAuth callback timeouts

---

## Assistant

_Thinking:_

First, check the timeout settings in the callback route...

**Tool: read**

**Input:**
```json
{
  "filePath": "src/auth/callback.ts"
}
```

(tool output)

Found it—line 42 is missing a request timeout limit...
````

### Three Quick Copy Actions in the TUI

If you just want to quickly copy something to send to a colleague, there's no need to go through the full export dialog:

- **Copy the last reply**: Type `/copy`, or press <kbd>Ctrl</kbd>+<kbd>X</kbd> → release → <kbd>Y</kbd> (`messages.copy`), to copy the most recent assistant text reply directly.
- **Copy the full Markdown transcript**: Press <kbd>Ctrl</kbd>+<kbd>P</kbd> to open the command palette and run **Copy session transcript** (`session.copy`; unbound by default—you can bind it yourself in `cli.json`).
- **Copy the current session ID**: Run **Copy session ID** (`session.copy.id`) from the command palette, handy for pasting straight into CLI commands.

### Exporting in OpenCode Desktop / Web

If you're using the desktop app or OpenCode Web (see [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app)), starting in `v2.6.7` you can export sessions as either **Markdown** or **JSON**:

- Use **Export → Markdown** from the menu, or run **Export session as Markdown** from the command palette, to export a readable transcript.
- Use **Export → JSON**, or type `/export` in the composer (`/export` continues to export JSON), to save a standard JSON archive (`<session title>.json`) that is fully interoperable with `opencode session import`.

---

<AdInArticle />

## Approach 2: CLI Export and Import (Reproducing a Full Session for a Colleague)

When you need to hand an entire troubleshooting session over to a colleague, or move a conversation from your work machine to your home machine and carry on, `opencode session export` and `opencode session import` are the simplest option. For more on day-to-day session management, read this alongside [2.2 Managing Sessions](/en/2-daily/02-sessions).

### Step 1: Find the Session ID

```bash
# List the 10 most recent top-level sessions of the current project (three tab-separated columns: ID, title, update time; no header)
opencode session list -n 10

# Sample output:
# ses_7Kd2Qx9mP1  Fix login callback timeout    2026/12/13 14:32:18
# ses_9Qm4Zt2kL8  Refactor order state machine  2026/12/12 18:05:41
```

You can also add `--format json` to make the output easier to parse in scripts.

### Step 2: Export the Session as JSON

```bash
# Export a specific session ID to a JSON file (ideal for sending to a colleague to fully restore and continue)
opencode session export ses_7Kd2Qx9mP1 > review-session.json

# In an interactive terminal you can omit the ID; a searchable list pops up to choose from
opencode session export > review-session.json

# Sanitized export (only for filing bug issues / structural debugging; see the notes below)
opencode session export ses_7Kd2Qx9mP1 --sanitize > bug-report.json
```

> When running `opencode session export` in a non-interactive environment (such as a CI script or a pipe), you must pass a session ID explicitly; otherwise it fails with `Pass a session ID when running without an interactive terminal`.

### Step 3: A Colleague Imports and Restores the Session

Send `review-session.json` to your colleague via your intranet file transfer, as a temporary Git attachment, or through an internal link, and have them run:

```bash
# Import from a local JSON file into the current project directory
opencode session import review-session.json

# Import into a specific project directory
opencode session import review-session.json --directory ~/projects/myapp

# You can also pass a reachable JSON file URL directly
opencode session import https://intranet.example.com/sessions/review-session.json
```

**You should see**:

```text
Imported session: ses_7Kd2Qx9mP1
```

Once the import finishes, your colleague can launch the TUI straight into this session, find it through `/sessions`, or even use `/fork` to branch off their own experimental copy from a specific message:

```bash
# Open the session you just imported directly
opencode -s ses_7Kd2Qx9mP1
```

### Key Mechanics of Import and Export

- **Idempotent re-import protection**: If the same session ID already exists on the target machine, the server returns HTTP `409` and the CLI prints `Session already exists` and exits normally; if message IDs conflict, no truncated session is written either.
- **Compatible with exports from earlier versions**: The import endpoint explicitly supports JSON archives exported by earlier releases, so old backups can still be imported directly.
- **Parent/child session import order**: If the export is a child session with a `parentID`, the parent session must be imported first; otherwise the import reports that the parent session cannot be found.
- **Only settled messages are exported**: Assistant messages still streaming, as well as Shell / Compaction tasks that haven't finished, are filtered out automatically, so the exported JSON is always structurally complete.
- **Scriptable through the HTTP API**: Under the hood these map to the experimental endpoints `GET /api/experimental/session/:sessionID/export?sanitize=true|false` and `POST /api/experimental/session/import`, which you can plug into a team archiving pipeline with `opencode api` or the SDK.

::: warning ⚠️ Understand What `--sanitize` / `Sanitize: on` Really Does
`--sanitize` is not "replace only the API keys and keep the conversation text". According to the `v2.5.1` source (`packages/core/src/session/transfer.ts`), enabling `sanitize` performs **full-content sanitization**:

- Session titles, working directory paths, user message bodies, AI text and thinking content, Shell commands and outputs, tool call inputs and returned text, compaction summaries, and metadata are all replaced with `[redacted:<kind>:<id>]` placeholders
- The `data` field of inline attachments is cleared to an empty string
- What remains are session IDs, timestamps, message types, model/Agent IDs, token and cost statistics, and the skeleton of tool calls

**Rule of thumb**:
- **Handing off to a colleague / they need to see the full context and carry on** → use plain JSON (without `--sanitize`) or Markdown, and check for keys, tokens, or other sensitive data before sending.
- **Filing a bug report upstream / reporting a rendering or parsing problem** → add `--sanitize` to avoid leaking private code and conversation content entirely.
:::

---

## Approach 3: Real-Time Collaboration and Cross-Device Access (`opencode serve` and `opencode pair`)

If you'd rather not keep exporting files, and instead want to view and continue the same sessions in real time from a browser, phone, tablet, or a remote dev machine shared by the team, use OpenCode `v2.5.1`'s server and pairing capabilities. For the complete network and service configuration, continue with [5.9a Remote Mode Basics](/en/5-advanced/09a-remote-basics) and the [CLI Command Reference](/en/appendix/cli).

### Method A: Start `opencode serve` So Colleagues or Another Device Can Connect

In `v2.5.1`, `opencode serve` **serves both the HTTP API and the Web UI** (the old `opencode web` has been merged in):

```bash
# Set a strong password and allow LAN/intranet access (the port defaults to 4096 and increments automatically if taken)
export OPENCODE_PASSWORD="replace-with-strong-password"
opencode serve --hostname 0.0.0.0 --port 4096
```

After startup, the terminal prints:

```text
server listening on http://0.0.0.0:4096
```

If `OPENCODE_PASSWORD` isn't set, a random password is generated on every launch and printed as `server password <random password>`; the username is fixed to `opencode` (the old `OPENCODE_SERVER_USERNAME` has been removed).

If you'd rather use the persistent background service (the one the TUI connects to by default), you can change the background service configuration directly:

```bash
# Make the background service listen on all interfaces (the change stops the service automatically and takes effect on the next start)
opencode service set hostname 0.0.0.0

# View the automatically generated password of the background service
opencode service get password

# Bring the background service back up and print its address
opencode service start
```

Team members and other devices have two ways to connect:

```bash
# Way 1: Open http://<server-ip>:4096 directly in a browser (log in with the username opencode + the password)

# Way 2: Connect remotely with the TUI in a local terminal (replaces the old opencode attach)
OPENCODE_PASSWORD="replace-with-strong-password" opencode --server http://<server-ip>:4096
```

### Method B: Generate a One-Time Pairing Link with `opencode pair`

When you don't want to copy an IP address and password by hand, generate a one-time pairing link or QR code instead. Run `opencode pair` on the command line, or type `/pair` (alias `/web`) in the TUI:

```bash
# Print a one-time pairing link for the current background service (a QR code is also printed in the terminal when a LAN-reachable address exists)
opencode pair

# To specify an external reverse proxy or domain address
opencode pair --url https://opencode.internal.example.com

# To connect across the public internet through an encrypted remote tunnel (this exposes the service to the internet and requires confirmation the first time; add --yes in a non-interactive terminal)
opencode pair --remote
```

**Pairing security mechanics**:

- The pairing link has the format `<server-url>/auth/connect/<code>`
- Each pairing code **can be consumed only once** and **expires automatically after 5 minutes (300 seconds)**
- If the background service listens only on a loopback address (`127.0.0.1` / `localhost` / `[::1]`), `opencode pair` won't force the port open; instead it prints an SSH port-forwarding hint of the form `ssh -L <port>:127.0.0.1:<port> <host>`. For cross-machine access, prefer an SSH tunnel or an intranet VPN

---

## Privacy and Security Recommendations

1. **Check for sensitive content before any plain export**: JSON and Markdown exported without `--sanitize` keep prompts, AI replies, and file contents read by tools in full (for example `.env`, tokens in config files, intranet domain names). Do a quick search before sending them anywhere.
2. **Prefer `--sanitize` for public troubleshooting**: When posting to a GitHub issue or a public community, use `opencode session export <id> --sanitize` so that only the structure is kept and no content leaks.
3. **Lock both doors for remote access**: When changing `hostname` to `0.0.0.0` or enabling `opencode pair --remote`, always use a strong `OPENCODE_PASSWORD` (and don't leak the terminal password in screenshots); for intranet collaboration, prefer SSH port forwarding or a private mesh network (such as Tailscale).
4. **Enterprise compliance note**: By default, `v2.5.1` has no publicly hosted sharing pages at all—every session and credential lives in the local SQLite database. If a legacy project's `opencode.json` still contains `"share": "disabled"` or `"enterprise": { "url": "..." }`, there's no need to worry about upgrade errors, but they no longer control sharing behavior; for enterprise unified authentication and policy control, see [5.11 Enterprise Features](/en/5-advanced/11-enterprise) and [5.11a Enterprise Authentication Integration](/en/5-advanced/11a-enterprise-auth).

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Can't find `/share` and `/unshare` in the TUI | `v2.5.1` removed public-link sharing | Export Markdown / JSON with `/export`, or hand the session to a colleague with `opencode session export/import` |
| Set `"share": "auto"` in `opencode.json` but no link was generated | `share` and `enterprise.url` are kept for schema compatibility only and have no effect at runtime | Pass local export files instead, or use `opencode serve` + `opencode pair` |
| Importing an old `opncd.ai` link with `opencode session import` fails | The old public sharing service has been shut down; the endpoint only accepts exported session JSON | Have the other party export the JSON with `opencode session export` first, then import that |
| After sending a `--sanitize` export to a colleague, all they see is `[redacted:...]` | `sanitize` redacts titles, bodies, paths, and tool outputs into placeholders | For colleague handoffs, use a plain export without `--sanitize`; `--sanitize` is reserved for sanitized bug reports |
| The import prints `Session already exists` | The local database already contains the same session ID | This isn't an error—just open the existing session with `/sessions` or `opencode -s <id>` |
| Running `opencode export` says the command doesn't exist | v2 merged it into the `session` subcommand | Use `opencode session export` and `opencode session import` instead |
| Running `opencode pair` says the background service is required | `opencode service` has been set to `disabled` | Run `opencode service unset disabled` first, then `opencode pair` |

---

## Lesson Summary

1. **Know where things stand**: `v2.5.1` has removed `/share`, `/unshare`, and `opncd.ai` public links; `share` / `enterprise.url` in `opencode.json` are kept for schema compatibility only and have no effect at runtime.
2. **Reading and documentation**: Export Markdown with the TUI `/export` (shortcut `<leader>x`), or copy quickly with `/copy` or `Copy session transcript` in the command palette.
3. **Complete handoffs and backups**: Reproduce a session fully across machines with `opencode session export` + `opencode session import` (or the Desktop `/export`); turn on `--sanitize` only when filing a public issue.
4. **Real-time multi-device collaboration**: Host the API and Web UI with `opencode serve`, and connect securely with `opencode --server <url>` plus `opencode pair` / `/pair`, whose one-time codes are valid for 5 minutes.

---

## Related Lessons

- [2.2 Managing Sessions](/en/2-daily/02-sessions) - Creating, switching, renaming, undoing, forking, and everyday import/export in practice
- [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app) - Sharing the same background service in the desktop app, and `/export` export
- [5.9a Remote Mode Basics](/en/5-advanced/09a-remote-basics) - Remote server deployment, port forwarding, and network configuration
- [5.11 Enterprise Features](/en/5-advanced/11-enterprise) - Data security and deployment for teams and enterprise environments
- [CLI Command Reference](/en/appendix/cli) - Full arguments for `opencode session`, `serve`, `pair`, and `service`
- [Slash Commands Cheatsheet](/en/appendix/commands) - Every built-in slash command actually available in `v2.5.1`, plus the v1 change reference

---

## Next Lesson Preview

> Up next: **[5.17 Built-in Tools](/en/5-advanced/17-tools)**, a systematic look at how OpenCode's core built-in tools—file read/write, search, Shell, sub-Agents, and more—work, and where their permission boundaries lie.

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Feature | File Path | Lines |
| --- | --- | --- |
| `share` and `enterprise.url` in `opencode.json` kept as schema definitions only | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L43-L52) | 43-52 |
| Compatible normalization of `autoshare`, `share`, and `enterprise` (no runtime reader) | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L80-L100) / [`#L228-L249`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L228-L249) | 80-100, 228-249 |
| Deprecated keybind declarations for TUI `session.share` / `session.unshare` | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L127-L129) | 127-129 |
| Migration compatibility for the legacy `session_share` / `session_unshare` key names | [`packages/tui/src/config/v1/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/v1/keybind.ts#L101-L102) / [`#L303-L304`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/v1/keybind.ts#L303-L304) | 101-102, 303-304 |
| TUI implementation of `/export`, `session.copy`, `session.copy.id`, and `/copy` | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1464-L1580) | 1464-1580 |
| TUI Markdown export format generator `formatSessionTranscript()` | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L3981-L4011) | 3981-4011 |
| TUI export options dialog (Format / Location / Thinking / Tools / Sanitize) | [`packages/tui/src/ui/dialog-export-options.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/ui/dialog-export-options.tsx#L39-L137) | 39-137 |
| TUI export result dialog and the `c` key for copying the path | [`packages/tui/src/ui/dialog-export-result.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/ui/dialog-export-result.tsx#L9-L79) | 9-79 |
| Desktop / Web `/export` command and JSON download/save implementation | [`packages/app/src/session/commands/use-session-commands.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/commands/use-session-commands.tsx#L592-L601) / [`packages/app/src/session/commands/export.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/commands/export.ts#L52-L89) | 592-601, 52-89 |
| Server-side session export, import, idempotent conflict checks, and full `sanitize()` redaction | [`packages/core/src/session/transfer.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/transfer.ts#L67-L115) / [`#L223-L392`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/transfer.ts#L223-L392) | 67-115, 223-392 |
| Export/import experimental HTTP API protocol definitions | [`packages/protocol/src/groups/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/session.ts#L230-L264) | 230-264 |
| Server-side HTTP handler (409 conflict and the sanitize query parameter) | [`packages/server/src/handlers/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/handlers/session.ts#L147-L190) | 147-190 |
| CLI argument definitions for `opencode session` / `pair` / `serve` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L472-L521) / [`#L615-L650`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L615-L650) | 472-521, 615-650 |
| CLI `opencode session export` implementation | [`packages/cli/src/commands/handlers/session/export.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/export.ts#L11-L84) | 11-84 |
| CLI `opencode session import` implementation (local file and URL, `Session already exists`) | [`packages/cli/src/commands/handlers/session/import.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/import.ts#L11-L59) | 11-59 |
| CLI `opencode pair` (QR code, SSH port-forwarding hint, and `--remote` confirmation) | [`packages/cli/src/commands/handlers/pair.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/pair.ts#L13-L120) | 13-120 |
| TUI `/pair` (alias `/web`) dialog and pairing code display | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1100-L1108) / [`packages/tui/src/component/dialog-pair.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-pair.tsx#L11-L87) | 1100-1108, 11-87 |
| Server-side 5-minute TTL and one-time consumption of pairing codes | [`packages/server/src/pairing.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/pairing.ts#L7-L31) | 7-31 |

**Key Constants and Functions**:
- `TTL = Duration.minutes(5)`: Server-side pairing code expiry; invalidated once consumed (`ServerPairing.consume()`)
- `SessionTransfer.Service`: Core server-side service for session export/import; on import it checks for session ID and message ID conflicts
- `sanitize()` / `redact()`: The full-field redaction implementation used when `--sanitize` or the TUI's `Sanitize: on` is enabled, producing `[redacted:<kind>:<id>]` placeholders
- `formatSessionTranscript()`: The template rendering function used when the TUI `/export` selects the Markdown format

</details>
