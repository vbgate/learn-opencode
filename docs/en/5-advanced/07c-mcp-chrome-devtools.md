---
title: "5.7c Chrome DevTools MCP: Browser Debug | OpenCode Tutorial"
subtitle: "Hands-on with Chrome DevTools MCP"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.7c"
duration: "18 minutes"
practice: "20 minutes"
level: "Advanced"
description: "Learn to set up Chrome DevTools MCP in OpenCode v2.5.1 with mcp.servers, staged timeouts, Code Mode, and permissions to debug your logged-in Chrome browser."
tags:
  - "MCP"
  - "Chrome"
  - "Debugging"
  - "Browser"
  - "OpenCode v2"
prerequisite:
  - "5.7a MCP Basics"
---

# 5.7c Chrome DevTools MCP in Practice

> 💡 **TL;DR**: Connect AI directly to your Chrome browser to reuse your logged-in session for debugging web pages, inspecting Network and Console data, manipulating the DOM, and running performance analysis.

---

## What You'll Learn

- Configure Chrome DevTools MCP and staged `timeout` settings using the OpenCode `v2.5.1` `mcp.servers.<name>` schema
- Connect AI to your active Chrome session and debug authenticated pages without signing in again
- Verify and troubleshoot server connections with `opencode mcp add`, `opencode mcp list`, and the TUI's `/status` and `/mcps` commands
- Understand how `v2.5.1`'s default Code Mode saves substantial context tokens across dozens of browser tools
- Separate read-only diagnostics from click/input actions using the plural `permissions` rule array

---

## Your Current Challenges

- You want AI to help debug a web page, but you're stuck taking screenshots, copying error logs, and pasting HTML back and forth
- Authenticated admin panels or app screens are inaccessible to AI—and switching tools means juggling cookies all over again
- Even after spotting a failing request or broken element in DevTools, you still have to manually copy the details for AI to read
- Chrome is already running, yet MCP keeps failing with a missing `chrome-beta` error

---

## What Is Chrome DevTools MCP?

**Chrome DevTools MCP** is Google's official browser MCP server. Once connected to OpenCode, it solves three things at once:

1. **Attaches directly to your active Chrome browser**
2. **Reuses your existing logged-in session**
3. **Hands Console, Network, DOM, and Performance data from DevTools straight to AI**

### How It Differs from Traditional Browser Automation

| Dimension | Chrome DevTools MCP | Puppeteer / Playwright / Selenium |
| --- | --- | --- |
| Login state | Reuses your current browser directly | Usually requires managing cookies or tokens yourself |
| Browser instance | Connects to your already open Chrome | Typically launches a separate instance |
| Element targeting | `uid` (accessibility tree) | CSS / XPath selectors |
| Debugging perspective | Closer to reading page semantics | Closer to querying DOM nodes |

::: info What is `uid`?
Here, `uid` is a temporary identifier from the page snapshot's accessibility tree (a11y tree)—not a CSS selector.

Its advantage is that it doesn't break when fragile class names change. The trade-off is equally clear: **a `uid` can change as soon as the page reloads, so never hardcode it.**
:::

```text
┌─────────────────────────────────────────────────────────────┐
│                    Chrome DevTools MCP                      │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   Your Browser ◄─────────► MCP Server ◄────────► OpenCode   │
│   (logged-in)               (local)             (AI Agent)  │
│                                                             │
│   ✓ No need to sign in again                                │
│   ✓ Access to your active session                           │
│   ✓ Full DevTools capabilities                              │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Typical Use Cases

| Scenario | Traditional Approach | With MCP |
| --- | --- | --- |
| Debugging logged-in pages | Screenshots + copied code | AI accesses your logged-in session directly |
| Analyzing network requests | Manually copying headers and response bodies | AI reads the Network panel directly |
| Inspecting DOM structure | Copying HTML and styles by hand | AI inspects and interacts with elements directly |
| Performance analysis | Exporting reports for AI to review | AI runs traces and Lighthouse audits directly |

---

## Prerequisites

::: tip Remember this one rule up front
Use **Chrome 144+** (the latest stable **Chrome 146+** is recommended) and pass `--channel=stable` explicitly—never `beta`. If you browse with stable Chrome, configure the stable channel.
:::

### Step 1: Verify Your Chrome Version

Visit the [Chrome download page](https://www.google.com/chrome/) to install or update to the latest stable release.

Type `chrome://version` in Chrome's address bar and confirm your version is ≥ 144 (146+ recommended).

### Step 2: Enable Remote Debugging

1. Open Chrome
2. Enter this URL in the address bar:
   ```text
   chrome://inspect/#remote-debugging
   ```
3. Click **Enable** to turn on remote debugging

The page looks roughly like this:

<img src="/images/mcp-chrome-remote-debugging.webp" alt="Chrome remote debugging toggle page" width="1600" height="784" loading="lazy" decoding="async" />

**You should see**:

```text
┌─────────────────────────────────────────────────────────────┐
│  Remote debugging                                           │
│                                                             │
│  [✓] Discover network targets                               │
│                                                             │
│  Remote debugging is enabled                                │
│                                                             │
│  When MCP servers request a debugging session, Chrome       │
│  will show a permission dialog.                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Configure the MCP Server (v2.5.1 Spec)

In OpenCode `v2.5.1`, every MCP server lives under **`mcp.servers.<name>`**, the toggle key is **`disabled`** (defaults to `false`, replacing legacy `enabled: true`), and timeouts use a staged object: **`timeout: { startup, catalog, execution }`**.

### Option 1: Edit the Config File Manually

Edit the global config `~/.config/opencode/opencode.json` (shared across all projects) or your project's `./.opencode/opencode.json`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    // Optional: default staged timeouts for all MCP servers (in milliseconds)
    "timeout": {
      "startup": 30000,      // Connection & handshake timeout, default 30000 (raise to 60000 if first npx download is slow)
      "catalog": 30000,      // tools/list catalog fetch timeout, default 30000
      "execution": 43200000  // Single tool call execution timeout, default 12 hours
    },
    "servers": {
      "chrome-devtools": {
        "type": "local",
        "command": ["npx", "-y", "chrome-devtools-mcp@latest", "--autoConnect", "--channel=stable"],
        "disabled": false,
        // Optionally override timeouts for this server (takes precedence over top-level mcp.timeout)
        "timeout": {
          "startup": 60000
        }
      }
    }
  }
}
```

**Parameter Reference**:

| Parameter | Description |
| --- | --- |
| `--autoConnect` | Automatically attaches to the currently active Chrome instance |
| `--channel=stable` | Explicitly targets stable Chrome so it doesn't fail looking for `chrome-beta` |
| `disabled` | Set to `true` to disable the server temporarily; defaults to `false` |
| `timeout.startup` | Increase this (e.g., to `60000` ms) if the first `npx` download or browser attach is slow to prevent handshake timeouts |

### Option 2: Add with `opencode mcp add`

Prefer not to edit JSON by hand? Use the CLI to write `chrome-devtools` straight into `mcp.servers` (place the local command and arguments after `--`):

```bash
# Write to global config ~/.config/opencode/opencode.json
opencode mcp add chrome-devtools --global -- npx -y chrome-devtools-mcp@latest --autoConnect --channel=stable

# Omit --global to write to project config (checks opencode.json → .opencode/opencode.json; creates ./opencode.json if none exists)
opencode mcp add chrome-devtools -- npx -y chrome-devtools-mcp@latest --autoConnect --channel=stable
```

**You should see**:

```text
MCP server "chrome-devtools" added to /home/you/.config/opencode/opencode.json
```

::: info Why isn't it an interactive wizard?
In OpenCode `v2.5.1`, `opencode mcp add` requires passing `<name>` along with either `--url <url>` or `-- <command...>` directly as arguments (it is no longer an interactive prompt wizard). Running it without a command exits with an error asking for the missing arguments.
:::

---

## Code Mode and Context Token Savings (Enabled by Default in v2.5.1)

Chrome DevTools MCP ships with two to three dozen browser and performance tools. Previously, loading every tool's schema into the prompt ate a large chunk of your context window before you even started working.

In OpenCode `v2.5.1`, both local and remote MCP servers default to **`"codemode": true`**:

- **Orchestrated in the `execute` sandbox by default**: All `chrome-devtools` tools are tucked into the `tools["chrome-devtools"]` namespace inside the Code Mode catalog instead of crowding the model's top-level tool list. When needed, AI calls `search()` to look up signatures and chains "switch tab → take snapshot → click → wait for load" inside a single `execute` script—saving tokens and cutting round trips.
- **Permissions still apply to every call**: Whenever a sandbox script invokes a browser tool, the core engine still enforces permission rules against the original action name **`chrome-devtools_<tool_name>`** (such as `chrome-devtools_click`), so your security policies are never bypassed.
- **Switch back to direct exposure when needed**: If you're pairing OpenCode with a smaller model that struggles with JS orchestration, or you want every tool visible in the top-level tool list, explicitly add **`"codemode": false`** under `chrome-devtools` (at the cost of noticeably higher context token usage):

```jsonc
{
  "mcp": {
    "servers": {
      "chrome-devtools": {
        "type": "local",
        "command": ["npx", "-y", "chrome-devtools-mcp@latest", "--autoConnect", "--channel=stable"],
        "codemode": false
      }
    }
  }
}
```

---

## Fine-Grained Browser Access with `permissions`

Because Chrome DevTools MCP attaches to your **real, logged-in browser**, use `v2.5.1`'s plural **`permissions`** rule array to separate read-only diagnostics from clicks, form input, and script execution (rules are evaluated in order and **the last matching rule wins**; see [5.5 Permission Control](/en/5-advanced/05-permissions)):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "chrome-devtools": {
        "type": "local",
        "command": ["npx", "-y", "chrome-devtools-mcp@latest", "--autoConnect", "--channel=stable"],
        "disabled": false
      }
    }
  },
  "permissions": [
    // 1. Catch-all rule: prompt for confirmation on all chrome-devtools tools by default
    { "action": "chrome-devtools_*", "resource": "*", "effect": "ask" },
    // 2. Allow read-only inspection tools automatically for smoother debugging
    { "action": "chrome-devtools_list_pages", "resource": "*", "effect": "allow" },
    { "action": "chrome-devtools_take_snapshot", "resource": "*", "effect": "allow" },
    { "action": "chrome-devtools_take_screenshot", "resource": "*", "effect": "allow" },
    { "action": "chrome-devtools_list_network_requests", "resource": "*", "effect": "allow" },
    { "action": "chrome-devtools_get_network_request", "resource": "*", "effect": "allow" },
    { "action": "chrome-devtools_list_console_messages", "resource": "*", "effect": "allow" },
    { "action": "chrome-devtools_get_console_message", "resource": "*", "effect": "allow" }
  ]
}
```

If you want to block browser automation globally and grant access only to a dedicated Agent (such as `frontend-debugger`), change the top-level catch-all to `deny` and add an `allow` entry under `agents.<name>.permissions` (see [5.7b Advanced MCP](/en/5-advanced/07b-mcp-advanced) for examples).

---

## Verify the Connection

### Option 1: Run `opencode mcp list` in the Terminal

```bash
opencode mcp list
```

**You should see**:

```text
✓ chrome-devtools  connected
```

Status icon legend: `✓` means `connected`, `○` means `pending` or `disabled`, `✗` means `failed: <reason>`, and `⚠` means `needs authentication`.

### Option 2: Check `/status` or `/mcps` in the TUI

- Run **`/status`** (or press the default shortcut <kbd>Ctrl</kbd>+<kbd>X</kbd>, release, then press <kbd>S</kbd>): Opens the status modal showing every MCP server's connection state and error details for the current directory.
- Run **`/mcps`**: Opens the interactive MCP manager where you can press <kbd>Space</kbd> to toggle a server on/off, inspect failure reasons, or trigger a reconnect.

### Test It in OpenCode

OpenCode watches your config files and reloads MCP servers automatically on save—you don't need to restart after normal edits. Just type in chat:

```text
List all currently open browser tabs
```

You don't need to say `use chrome-devtools`. Speak naturally; OpenCode discovers and calls the browser tools on its own when needed.

**On the first connection**, Chrome displays a permission dialog:

```text
┌─────────────────────────────────────────────────────────────┐
│  Chrome                                                     │
│                                                             │
│  "chrome-devtools-mcp" wants to start a remote debugging    │
│  session with Chrome.                                       │
│                                                             │
│  [Allow]  [Block]                                           │
└─────────────────────────────────────────────────────────────┘
```

Click **Allow** to grant access.

Once connected, Chrome displays this banner across the top of the window:

```text
┌─────────────────────────────────────────────────────────────┐
│  Chrome is being controlled by automated test software.     │
└─────────────────────────────────────────────────────────────┘
```

::: tip Still can't connect or seeing an old error after editing config?
Open `/mcps` in the TUI and press <kbd>Space</kbd> to disconnect and reconnect. If an old `chrome-beta` error persists, a stale subprocess is likely still alive—quit OpenCode completely and reopen it.
:::

---

## What This MCP Can Actually Do

Don't think of it as just "giving AI a browser." Its real strengths break down into three categories.

### Operate Pages Directly

- Open URLs, switch tabs, navigate back/forward, and reload
- Take screenshots, read page snapshots, click, type, and press keys
- Upload files, handle browser dialogs, and drag elements

This is the most obvious automation layer: anything you'd click by hand, AI can perform for you.

### Read Live Debugging Data Directly

- Inspect console errors
- Inspect network requests and responses
- Read DOM structure and the accessibility tree
- Run Lighthouse audits
- Record performance traces and analyze LCP / INP / CLS
- Capture heap memory snapshots

This shines for frontend debugging. Instead of taking screenshots, copying stack traces, and exporting HAR files, AI inspects the live page directly.

### Reuse Your Current Browser's Logged-In State

- No need to extract or pass cookies
- No need to log in again
- No need to maintain separate tokens or sessions
- Almost any page you can view in your browser, AI can work with immediately

This is the real game changer. For most browser workflows, the hard part isn't "clicking a button"—it's getting past login and into the real authenticated page state.

Previously, you had to scrape cookies, handle expired sessions, fight 2FA and anti-bot checks, and copy page state back to AI. Now the workflow flips: **you sign in normally, and AI picks up right inside your browser.**

### Most Practical Scenarios

- **Debugging logged-in pages**: Admin panels, dashboards, member portals, and authenticated workspaces
- **Troubleshooting frontend bugs**: Inspecting Network, Console, Elements, and Performance
- **Content operations**: Publishing posts, curating timelines, gathering research, and generating Markdown digests
- **Forms and back-office tasks**: Repetitive form entry, batch data input, and file uploads
- **Site audits**: Screenshots, performance checks, and visual regression sweeps
- **Using web apps as workflow nodes**: Asking an in-page AI assistant first, then acting on its answer automatically

### Going One Step Further: End-to-End Workflows

The real leverage comes from chaining actions together (and with Code Mode, running the whole sequence smoothly inside a single `execute` script):

1. Open a page
2. Read the current page state
3. Decide the next action
4. Click or type
5. Read the updated state
6. Continue the loop or output a report

### Real-World Cases Verified in Practice

| Case | Actual Result | Capabilities Used |
| --- | --- | --- |
| Connect to active Chrome | Listed 28 open tabs | `list_pages` |
| Read the current page | Retrieved full page snapshot | `take_snapshot` |
| Post on X | Published a test post successfully | Navigation, clicking, typing |
| Curate X timeline | Captured 14 posts and wrote `x_timeline.md` | Navigation, waiting, snapshots, file writing |
| Ask Grok and follow accounts | Asked Grok for AI practitioners to follow, then followed them | Multi-step browser automation |

### Four Troubleshooting Takeaways to Remember

| Symptom | What to Do |
| --- | --- |
| `chrome-beta` not found | Never configure beta; add `--channel=stable` explicitly |
| "Chrome is already open" but won't connect | Confirm the open Chrome matches the configured release channel (Stable vs. Beta) |
| Same old error persists after editing config | Toggle disconnect/reconnect in `/mcps`, or restart OpenCode to clear stale processes |
| `list_pages` succeeds | Follow up with `take_snapshot` or a screenshot to confirm full page read/write access |

---

## Practical Examples

<AdInArticle />

### Example 1: List Open Browser Tabs

```text
List all currently open tabs
```

AI calls the `list_pages` tool on `chrome-devtools` (permission action `chrome-devtools_list_pages`; in Code Mode, `tools["chrome-devtools"].list_pages()`), returning output like:

```json
[
  { "pageId": 1, "title": "OpenCode Tutorial", "url": "https://learnopencode.com" },
  { "pageId": 2, "title": "GitHub", "url": "https://github.com" }
]
```

### Example 2: Screenshot the Current Page

```text
Take a screenshot of the current page
```

AI invokes `take_screenshot` (permission action `chrome-devtools_take_screenshot`) and returns the captured image.

### Example 3: Publish a Post Directly on X

A prompt verified in a live run:

```text
On the X home page, publish a post that says: This message was sent by OpenCode via MCP
```

Result: the post went live. This isn't read-only browsing—AI can drive your currently logged-in browser end to end.

::: warning Throttle Automated Actions Deliberately
AI doesn't naturally move at "human speed." Rapid-fire posting, liking, following, clicking, or form submission can easily trip platform anti-abuse defenses.

State the pacing explicitly in your prompt:

```text
Go slowly and mimic a real person's pace. Wait 2-3 seconds between each step, and don't click rapidly in succession.
```

For stricter platforms, be even more conservative:

```text
Keep this interaction as human-like as possible. Wait after each page update before proceeding, and pause 3-5 seconds after every click.
```
:::

### Example 4: Analyze a Network Request

Select a request in Chrome DevTools' Network panel, then ask AI:

```text
I selected a failed API request—help me figure out why it failed
```

Or make the question even more targeted:

```text
I selected a 401 request in the Network panel. Check whether the issue is with cookies, the Authorization header, or CORS.
```

### Example 5: Inspect a Page Element

Select an element in the Elements panel when troubleshooting unclickable buttons, overridden CSS rules, or broken spacing:

```text
I selected a button element—check what's wrong with its CSS styles
```

### Example 6: Execute JavaScript

```text
Run console.log('Hello from OpenCode') on the current page
```

### Example 7: Debug an Authenticated Page

```text
Check whether the login state on the current page looks healthy
```

Many bugs only reproduce behind authentication with real production data and permissions. Letting AI inspect the live browser beats screenshots and hand-typed descriptions every time.

### Example 8: Digest a Timeline into Markdown

```text
Organize the Following timeline on my X tab into a Markdown file
```

AI gathers the timeline entries and writes them to `x_timeline.md`—great for research, industry monitoring, and curating excerpts.

### Example 9: Chain an In-Browser AI into a Workflow

A multi-step sequence:

1. Open Grok inside X
2. Ask it to recommend several AI industry accounts worth following
3. Navigate to and follow each recommended account

This illustrates how Chrome DevTools MCP turns any web page itself into an automated workflow node.

---

## Common Tool Quick Reference

Chrome DevTools MCP exposes a large catalog, but memorizing these high-frequency tools covers most day-to-day work:

| Tool | Function |
| --- | --- |
| `list_pages` | List all open browser tabs |
| `select_page` | Switch focus to a specific tab |
| `navigate_page` | Navigate to a URL / go back / go forward / reload |
| `take_snapshot` | Capture a page snapshot (accessibility tree) |
| `take_screenshot` | Capture a screenshot of the page or an element |
| `click` | Click an element |
| `fill` | Fill a form input |
| `type_text` | Type text |
| `press_key` | Press a keyboard key or shortcut |
| `hover` | Hover over an element |
| `evaluate_script` | Run JavaScript in the page |
| `list_network_requests` | List recorded network requests |
| `get_network_request` | Retrieve details for a specific request |
| `list_console_messages` | List console log entries |
| `lighthouse_audit` | Run a Lighthouse audit |
| `performance_start_trace` | Start recording a performance trace |
| `performance_stop_trace` | Stop recording a performance trace |

For richer end-to-end workflows, this second set is equally handy:

| Tool | When to Use It |
| --- | --- |
| `new_page` | Open a new tab for search, sign-in, or redirect testing |
| `close_page` | Close tabs to keep long sessions tidy |
| `wait_for` | Wait for a page load, button appearance, or async result |
| `drag` | Interact with drag-and-drop upload zones, sortable lists, or sliders |
| `fill_form` | Populate multiple form fields in one call instead of repeating `fill` |
| `handle_dialog` | Accept or dismiss `alert`, `confirm`, and `prompt` dialogs |
| `upload_file` | Upload images, PDFs, or attachments through file inputs |
| `emulate` | Emulate mobile devices, throttled networks, geolocation, or light/dark mode |
| `get_console_message` | Inspect the full payload of a specific console error |
| `performance_analyze_insight` | Drill into a specific insight after recording a performance trace |
| `take_memory_snapshot` | Capture a heap snapshot when investigating suspected memory leaks |

They fall neatly into three buckets:

- **Flow control**: `new_page`, `close_page`, `wait_for`
- **Complex interactions**: `drag`, `fill_form`, `handle_dialog`, `upload_file`
- **Deep diagnostics**: `emulate`, `get_console_message`, `performance_analyze_insight`, `take_memory_snapshot`

::: details Why do permission names use the `chrome-devtools_` prefix while Code Mode uses `tools["chrome-devtools"]`?
OpenCode `v2.5.1` splits MCP tool naming into two layers:

- **Permission action names and direct tool names**: `{normalized_server_name}_{normalized_tool_name}` (characters outside letters, digits, underscores, and hyphens are replaced with `_`). Because the server is named `chrome-devtools` in `mcp.servers`, its permission action names are `chrome-devtools_list_pages`, `chrome-devtools_take_snapshot`, and so on—always use this format in `permissions` rules.
- **Code Mode sandbox call path**: Mounted under the `tools` object by server namespace. Because `chrome-devtools` contains a hyphen, sandbox scripts call `await tools["chrome-devtools"].list_pages()`, while the engine still checks the `chrome-devtools_list_pages` permission under the hood.
:::

---

## Other Startup Modes

Beyond `--autoConnect`, Chrome DevTools MCP supports two alternative connection modes:

### Mode 1: Dedicated User Profile (Clean Environment)

Leave your everyday browser untouched and let MCP launch a fresh Chrome instance with a temporary profile directory:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "chrome-devtools": {
        "type": "local",
        "command": ["npx", "-y", "chrome-devtools-mcp@latest"],
        "disabled": false
      }
    }
  }
}
```

### Mode 2: Connect to a Remote Debugging Port

Close Chrome first, then launch it with a dedicated profile and remote debugging port for stronger isolation:

```bash
# macOS
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222 --user-data-dir=/tmp/chrome-profile

# Linux
google-chrome --remote-debugging-port=9222 --user-data-dir=/tmp/chrome-profile

# Windows
"C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir=%TEMP%\chrome-profile
```

Then point `opencode.json` at `127.0.0.1:9222`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "chrome-devtools": {
        "type": "local",
        "command": ["npx", "-y", "chrome-devtools-mcp@latest", "--browser-url=http://127.0.0.1:9222"],
        "disabled": false
      }
    }
  }
}
```

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Cannot find `DevToolsActivePort for chrome-beta` | The server tried to attach to the Chrome Beta profile directory | Add `--channel=stable` explicitly to the command arguments |
| Still looks for beta after updating config | A stale MCP subprocess hasn't exited yet | Disconnect and reconnect in `/mcps`, or restart OpenCode |
| Connection times out (`failed`) | Remote debugging isn't enabled, or the first `npx` download exceeded the 30s default | Enable it at `chrome://inspect/#remote-debugging`; raise `timeout.startup` (e.g., `60000`) or preinstall with `npm i -g chrome-devtools-mcp` |
| Permission dialog never pops up | Chrome version is too old | Upgrade to Chrome 144+ (latest stable 146+ recommended) |
| Disconnects immediately after attaching | Another debugging client is holding the session | Close other DevTools remote connections |
| `chrome-devtools_*` doesn't show in the top-level tool list | `v2.5.1` enables Code Mode by default, placing tools inside the `execute` catalog | Normal behavior—and much cheaper on tokens; add `"codemode": false` only if you specifically need direct exposure |
| Adding `enabled: true` under `mcp.servers` is ignored | `v2.5.1`'s `mcp.servers` schema uses `disabled` instead of `enabled` | Switch to `"disabled": false` (or omit it—servers are enabled by default) |
| Automated web actions trigger platform rate limits | AI clicks or types too rapidly | Add to your prompt: "Wait 2-5 seconds between steps and mimic human interaction" |

---

## Security Notes

::: warning Authorization Prompt
Every time an MCP server requests a debugging session, Chrome displays an authorization dialog. AI gains browser access only after you click **Allow**.

While a session is active, Chrome displays the banner "Chrome is being controlled by automated test software." at the top of the window.
:::

1. **Approve only trusted MCP servers**: Never click Allow on connection prompts from unfamiliar sources
2. **Pair with `permissions` least privilege**: Set the `chrome-devtools_*` catch-all to `ask` and `allow` only read-only diagnostic tools so AI can't accidentally click delete or submit buttons
3. **Disconnect when finished**: Toggle the server off in `/mcps`, or close OpenCode / restart Chrome
4. **Be cautious with sensitive accounts**: Once attached to your daily Chrome profile, AI can access every signed-in tab and admin dashboard

---

## Lesson Summary

You learned:

1. **Chrome DevTools MCP**: Reuses your active, logged-in Chrome session and brings live DevTools data directly to AI
2. **Prerequisites**: Chrome 144+ (146+ recommended) with remote debugging enabled at `chrome://inspect/#remote-debugging`
3. **v2.5.1 standard config**: Configure `command`, `disabled`, and staged `timeout` under `mcp.servers.chrome-devtools`, or add it in one command via `opencode mcp add chrome-devtools --global -- ...`
4. **Code Mode and permissions**: Keep default Code Mode on to save tokens across dozens of browser tools, and split read-only vs. write actions with the plural `permissions` array
5. **Verification and troubleshooting**: Monitor live status with `opencode mcp list` plus TUI `/status` and `/mcps`; add `--channel=stable` to resolve `chrome-beta` errors

---

## Related Resources

- [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics) — v2 schema, automatic disconnect recovery, and 30-day tool-list caching
- [5.7b Advanced MCP](/en/5-advanced/07b-mcp-advanced) — Cross-directory connection pooling, OAuth authentication, push events, and permission control
- [5.5 Permission Control](/en/5-advanced/05-permissions) — Complete guide to the `permissions` rule array and security policies
- [Official Chrome DevTools MCP Documentation](https://developer.chrome.com/blog/chrome-devtools-mcp-debug-your-browser-session)
- [Chrome DevTools MCP GitHub](https://github.com/ChromeDevTools/chrome-devtools-mcp)

---

## Next Lesson Preview

> Up next: **[5.8a VS Code Extension](/en/5-advanced/08a-ide-vscode)** — bring OpenCode seamlessly into your daily editor.

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| Top-level `Config.MCP` schema (`mcp.timeout` and `mcp.servers`) | [`packages/schema/src/config/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/mcp.ts#L7-L22) | 7-22 |
| `TimeoutConfig`, `LocalConfig` (`command`/`cwd`/`disabled`/`codemode`), and 5 connection `Status` schemas | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L7-L100) | 7-100 |
| `config.updated` hot-reload and global `mcp.timeout` / `mcp.servers` merging | [`packages/core/src/config/plugin/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/mcp.ts#L24-L56) | 24-56 |
| Default three-stage timeout constants and client `capabilities` / `roots/list` negotiation | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/client.ts#L78-L80) / [`L445-L478`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/client.ts#L445-L478) | 78-80, 445-478 |
| Local MCP subprocess `cwd` resolution and stdio process-group management | [`packages/core/src/mcp/stdio.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/stdio.ts#L43-L85) | 43-85 |
| MCP tool naming (`{server_name}_{tool_name}`), default Code Mode registration, and `permission.assert` checks | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L28-L30) / [`L88-L119`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L88-L119) | 28-30, 88-119 |
| `normalizedName()`, `effectiveName()`, and `defaultCodeMode()` rules | [`packages/core/src/tool/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/runtime.ts#L377-L384) | 377-384 |
| Default Code Mode tool catalog collection and direct-exposure fallback when `execute` is denied | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L619-L645) / [`L912-L913`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L912-L913) | 619-645, 912-913 |
| Server `instructions` injection into `<mcp_instructions>` based on tool visibility | [`packages/core/src/mcp/instructions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/instructions.ts#L19-L31) / [`L70-L103`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/instructions.ts#L70-L103) | 19-31, 70-103 |
| `opencode mcp add` writing `mcp.servers.<name>` | [`packages/cli/src/commands/handlers/mcp/add.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/add.ts#L10-L68) | 10-68 |
| `opencode mcp list` single-line output and status icons | [`packages/cli/src/commands/handlers/mcp/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/list.ts#L9-L50) | 9-50 |
| TUI `/mcps` and `/status` entry points and connection status modals | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L995-L1003) / [`L1080-L1088`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1080-L1088) / [`packages/tui/src/component/dialog-status.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-status.tsx#L6-L50) / [`packages/tui/src/component/dialog-mcp.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-mcp.tsx#L20-L63) | 995-1003, 1080-1088; 6-50; 20-63 |
| Plural `permissions` rule array schema (`action` / `resource` / `effect`) | [`packages/schema/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/permission.ts#L56-L64) | 56-64 |

**Key Constants**:
- `DEFAULT_STARTUP_TIMEOUT = 30_000` / `DEFAULT_CATALOG_TIMEOUT = 30_000` / `DEFAULT_EXECUTION_TIMEOUT = 12 * 60 * 60 * 1_000`: Default three-stage timeouts (in milliseconds)

**Key Functions**:
- `McpTool.name()` / `McpTool.namespace()`: Generates the permission action name `{server_name}_{tool_name}` and the Code Mode namespace
- `McpStdio.resolveCwd()`: Resolves the local MCP subprocess working directory relative to the workspace
- `ConfigMCPPlugin.register()`: Listens for `config.updated` to hot-reload MCP servers on config save

</details>
