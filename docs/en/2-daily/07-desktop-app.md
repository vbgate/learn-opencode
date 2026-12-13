---
title: "OpenCode Desktop & Built-in Browser | OpenCode Tutorial"
subtitle: "Master the OpenCode v2 desktop workbench: built-in browser, persistent synced terminals, and multi-tab power workflows"
course: "OpenCode Practical Course"
stage: "Stage 2"
lesson: "2.7"
duration: "25 minutes"
practice: "25 minutes"
level: "Beginner"
description: "Learn the OpenCode v2 Desktop workbench: compare Desktop vs TUI, import browser sign-ins for agent control, run persistent terminals, themes, and GUI plugins."
tags:
  - "OpenCode Desktop"
  - "Built-in Browser"
  - "Persistent Terminal"
  - "Desktop App"
  - "Themes"
  - "Keyboard Shortcuts"
  - "GUI Plugins"
prerequisite:
  - "2.1 Interface and Basic Operations"
  - "2.3 Essential Keyboard Shortcuts"
---

# OpenCode Desktop & Built-in Browser

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/2-daily/desktop-app-notes.mini.webp"
     alt="OpenCode Desktop and Built-in Browser Study Notes"
     data-zoom-src="/images/2-daily/desktop-app-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

> 💡 **In one sentence**: OpenCode Desktop isn't just a GUI wrapper around a terminal—it brings chat, a signed-in built-in browser, restart-resilient persistent terminals, and multi-project management together inside one unified workbench.

When you write code or run ops workflows, do you find yourself constantly juggling four windows: asking AI in a terminal, checking a signed-in dashboard in Chrome, watching build logs in another terminal, and reviewing diffs in your editor? Restart the server once and your terminal logs vanish; want the AI to inspect a page behind login and you're stuck taking screenshots and pasting them by hand.

**OpenCode Desktop** is the graphical workbench built to eliminate that context-switching tax. In OpenCode v2 (source-verified against `v2.5.1`), Desktop shares the exact same local or remote server as the terminal TUI, while adding a **Built-in Browser**, **persistent synced terminals**, a **pop-out Settings window**, **47 WCAG 2.2–calibrated themes**, and a full **GUI plugin ecosystem**.

This lesson walks you end-to-end through the highest-leverage desktop workflows—and even seasoned TUI users will pick up under-the-hood mechanics and shortcuts that cut daily window-switching overhead dramatically.

---

## What You'll Learn

- Decide when to use OpenCode Desktop vs. the TUI, and run both side by side against the same server
- Import sign-ins, browsing history, and extensions from Chrome, Edge, Firefox, or Safari in one click so agents can read and interact with your authenticated web pages directly
- Open persistent terminals inside any session that survive restarts, keep custom names, and sync live across the TUI and multiple windows
- Master 6 high-frequency productivity workflows: pop-out Settings, 5-color swatch theme search, server-wide session title search, fast keyboard answers in the New question UI, layered sidebar/tab shortcuts, and direct send from quote popups
- Tell `Settings › Projects` and `Settings › Worktrees` apart, and close a project along with all of its open tabs in one clean action
- Navigate the Desktop GUI plugin ecosystem, check for plugin updates in Settings, and understand what third-party GUI plugins can extend

---

## Your Current Challenges

- You've only used the CLI/TUI and aren't sure what Desktop gives you beyond "clicking with a mouse"
- You want AI to debug a local frontend app or inspect an internal/authenticated admin panel, without endlessly taking screenshots and copying console errors by hand
- Terminals running `npm run dev` or tailing logs die whenever you close a window or upgrade OpenCode, forcing you to restart everything
- With a dozen session tabs and multiple projects open, finding an old conversation feels like digging for a needle in a haystack—and closing a project means manually closing every tab one by one

---

## When to Use This

- **When you need**: Chat on the left, live webpage preview, click-to-annotate UI elements, streaming terminal output, and visual code diffs all visible in a single workspace
- **And you don't want**: To constantly press `Alt+Tab` between a terminal, a separate browser, log windows, and multiple editors

---

## 🎒 Before You Start

- [ ] Installed OpenCode Desktop (see the Desktop section in [1.2 Installation](/en/1-start/02-install); available for macOS, Windows, and Linux)
- [ ] Upgraded to OpenCode `v2.5.1` or later (see [1.5 Auto-Update](/en/1-start/05-update) for upgrade instructions)
- [ ] Connected at least one model provider (see [1.4 Connect a Model](/en/1-start/04-connect))
- [ ] Familiar with basic prompting and shortcuts (see [2.1 Interface and Basic Operations](/en/2-daily/01-interface) and [2.3 Essential Keyboard Shortcuts](/en/2-daily/03-shortcuts))

Confirm your CLI and server are running `v2.5.1+`:

```bash
# Check the installed OpenCode version
opencode --version
```

**You should see**: `2.5.1` or higher. Inside OpenCode Desktop, you can also verify the desktop app version under **Settings › About**.

---

## Core Architecture: The Desktop Workbench at a Glance

Many people open OpenCode Desktop for the first time assuming it's a separate AI tool from the terminal client. It isn't.

OpenCode v2 uses a **Client / Server architecture**: whether you're in the terminal TUI or OpenCode Desktop, both connect to the same OpenCode Server (either the local managed server or a remote server). Sessions you open, persistent terminals you spawn, and models you select in the TUI carry over seamlessly when you open Desktop.

What Desktop adds is a three-pane workbench designed for single-screen parallel collaboration:

```text
┌────────────────────────────────────────────────────────────────────────────┐
│ [Home] [Session 1] [Session 2] [Session 3] [+]         [Search] [Settings] │ ← Titlebar tab strip
├─────────────┬───────────────────────────────┬──────────────────────────────┤
│             │ Title · Branch · Model/Agent  │ [Diff] [Browser] [Files] [+] │ ← Right sidebar tab strip
│  Sidebar    │                               ├──────────────────────────────┤
│  (Optional  │  Conversation Timeline        │                              │
│   Side tabs │  · AI replies & quotes        │  Built-in Browser /          │
│   / Projects│  · New question UI            │  Persistent Terminals /      │
│   / Pinned  │                               │  Code Diff Review / Files    │
│   / Inbox)  ├───────────────────────────────┤                              │
│             │  > Composer (@file / ! / img) │  (Click elements to comment) │
└─────────────┴───────────────────────────────┴──────────────────────────────┘
```

Keep this three-zone layout in mind and everything else falls into place:

1. **Left & top** handle **navigation**: projects, multi-session tabs, server-wide search, and the Automations panel
2. **Center** handles **communication**: the conversation timeline, composer, quote annotations, and interactive agent questions
3. **Right** handles **live workspace surfaces**: code diff review, built-in browser, file viewer, and persistent terminals

---

## 1. OpenCode Desktop vs. TUI: When to Use Each and How They Work Together

### Desktop vs. TUI at a Glance

Here is a practical comparison based on `v2.5.1`:

| Dimension | Terminal (TUI) | Desktop App |
| --- | --- | --- |
| Startup & footprint | Instant launch, minimal memory, runs directly over SSH | Electron GUI app—feature-rich with a larger memory footprint |
| Built-in browser | ❌ Not available (Desktop-exclusive) | ✅ Embedded Chromium with sign-in/history/extension import and agent control |
| Persistent synced terminals | ✅ Connects to the same persistent terminals | ✅ Multi-tab terminal sidebar with `ghostty-web` rendering and double-click rename |
| Multi-tab & multi-project | Session switching inside a single terminal window | ✅ Three layouts: Top tabs, Side tabs, and Inbox |
| Code diff & annotations | Plain-text diff output in terminal | ✅ Visual diffs, native text selection copy, and floating **Add comment** annotations |
| Multimodal & visual workflows | Image references and multimodal models | ✅ Pasting images inserts inline `@filename` mentions; click-to-annotate webpage elements |
| Settings & themes | Terminal color themes (`cli.json`) | ✅ Pop-out Settings window, 5-color swatch search, 47 WCAG 2.2 themes |
| Alerts & status feedback | Opt-in notifications via `cli.json` | ✅ Native OS notifications, Windows taskbar progress bar, and unread badge/flash alerts |

### When Desktop Shines

- **Frontend, full-stack, and web tasks**: Edit code in the center pane while watching live previews in the built-in browser on the right, letting the AI click buttons, inspect console errors, and run Lighthouse audits directly.
- **Monitoring multiple projects or long-running tasks**: Keep a row of session tabs open while you work elsewhere—native OS notifications or the Windows taskbar indicator alert you the moment a session needs permission approval or an answer.
- **Heavy diff reviews and inline feedback**: Highlight a few lines in a graphical diff and click the floating **Add comment** button—far smoother than reviewing large patches in plain text.
- **Hybrid mouse + keyboard workflows**: Searching themes, pruning Git worktrees, checking plugin updates, and importing browser sign-ins all happen in a clean visual flow.

### 3 Multi-Tab & Sidebar Layouts

Open **Settings › Preferences** and switch the **Interface layout** to fit your display and habits:

| Layout Mode | How It Looks | Best For |
| --- | --- | --- |
| **Top tabs (`horizontal`, default)** | Horizontal browser-style session tabs along the top bar | Standard widescreen displays and browser-style tab workflows |
| **Side tabs (`vertical`)** | Vertical session tab list in the left sidebar with pinning and project grouping | Ultrawide displays, Arc / VS Code sidebar fans, or keeping 10+ sessions open |
| **Inbox (`inbox`)** | Hides the tab bar and surfaces sessions in an action-oriented feed | Concurrent multitasking when you only care about what's waiting for your reply |

::: tip 💡 Power-User Setup: Run TUI and Desktop Together
You don't have to pick one. Both connect to the exact same OpenCode Server, so you can keep both open simultaneously:
- Use **Desktop** for coding, live web previews, and diff reviews
- Use **TUI** in another terminal window for quick commands or scripts

Starting in `v2.5.1`, Desktop also ships two major multi-tab and multi-client upgrades:
1. **No more quadratic overhead in the titlebar tab strip**: Keeping dozens of session tabs open no longer slows down tab re-renders.
2. **Real-time cross-client model selector sync**: `v2.5.1` adds live model selector sync alongside the existing agent selector sync. Switch the active model or agent for a session in the TUI or on another device, and Desktop's composer pickers update automatically.
:::

---

## 2. Built-in Browser: Shared Sign-ins + Direct Agent Web Control

Introduced in `v2.4.0`, OpenCode Desktop embeds an Electron native-view Chromium browser. Its real breakthrough isn't merely rendering web pages—it's connecting **your authenticated sessions** directly to **the AI agent's hands**.

::: info 🤔 What Is a "Persistent Shared Profile"?
Standard browser automation (like a default Playwright launch) opens a fresh, empty incognito window every run—forcing you to scan QR codes, re-enter passwords, and redo 2FA on every site.

OpenCode Desktop's built-in browser maintains a single app-wide persistent partition (`persist:opencode-browser`) stored in the app's local data directory:
- **Shared across sessions**: Sign in to GitHub, Jira, or an internal admin portal in Session A, and links you open in Session B are already signed in.
- **Survives restarts**: Quit and reopen Desktop and your cookies, extensions, and each session's open browser tabs restore automatically (the renderer also pre-caches tab titles and favicons for the 50 most recent sessions so they appear immediately on launch).
- **Isolated from your system browsers**: Clearing browsing data inside OpenCode never touches anything in Chrome, Edge, Firefox, or Safari.
:::

### Step 1: Open the Built-in Browser and Import Sign-ins & History

**Why**  
Bring over sign-ins and history from your everyday browser up front so links from conversations—and pages your agent inspects—open already authenticated.

**How**

1. In any session, press <kbd>Ctrl</kbd>+<kbd>Cmd</kbd>+<kbd>B</kbd> (macOS) or <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>B</kbd> (Windows / Linux), or click `+` on the right-sidebar tab strip and choose **Browser**.
2. The first time you open the built-in browser, the new-tab screen shows a **Bring your sign-ins and history** onboarding card with your most recently active browser first. Click **Import** for a one-click import, or **Choose sites to import** to pick specific domains.
3. If you dismissed the onboarding card, press <kbd>Cmd</kbd>+<kbd>,</kbd> (<kbd>Ctrl</kbd>+<kbd>,</kbd> on Windows / Linux) anytime, open **Browser** on the left, and click **Import** next to a browser under **Import from another browser**.

```text
Settings › Browser
├── Import from another browser     ← Auto-detects installed browsers & multiple profiles
│   ├── Google Chrome (Profile 1)   [ Import ]
│   ├── Microsoft Edge              [ Import ]
│   └── Safari / Firefox / Arc ...  [ Import ]
├── Extensions                      ← Manage & install browser extensions [ + Add ]
├── Open links in                   ← Choose OpenCode (built-in browser) or Default browser
└── Advanced ▸                      ← Expand advanced controls
    ├── Share sign-ins with remote servers  (Off by default; enable only for trusted remotes)
    ├── Open browser automatically          (On by default; shows pane when agent opens a page)
    ├── Import cookie file                  (Supports cookies.txt or JSON)
    ├── Site permissions                    (Camera / mic / location / notifications / clipboard)
    └── Browser data                        (Cookie count / Clear browsing data)
```

In the import dialog, you have granular control over three things:
- **Browser profile**: If Chrome has separate "Work" and "Personal" profiles, import only the Work profile.
- **Include**: Select **Sign-ins** and/or **Browsing history**.
- **Sites**: Choose **All sites**, or switch to **Only sites I choose** and search to import only specific domains (such as `github.com` or your internal staging dashboard) that you want agents to access.

**Which browsers are supported?** (Verified directly against the `v2.5.1` source list)

| Operating System | Auto-Detected Browsers for Import |
| --- | --- |
| **macOS** | Google Chrome, Microsoft Edge, Safari, Firefox, Arc, Brave, Vivaldi, Opera, Chromium, Helium, Dia, Comet, Zen, LibreWolf, Floorp |
| **Windows** | Google Chrome, Microsoft Edge, Firefox, Brave, Arc, Vivaldi, Opera, Chromium, Helium, Zen, LibreWolf, Floorp |
| **Linux** | Google Chrome, Microsoft Edge, Firefox (including Snap), Brave, Vivaldi, Opera, Chromium, Helium, Zen, LibreWolf, Floorp |

If your browser isn't listed—or you prefer importing cookies for a single site exported from a browser extension or Playwright—expand **Settings › Browser › Advanced** and use **Import cookie file** (`cookies.txt` or JSON).

**You should see**: The onboarding banner/card or browser row displays `Imported sign-ins and history from Google Chrome` (or `Imported sign-ins from ...` when importing sign-ins only; exact cookie counts are shown only for cookie file imports). When triggered from inside the browser pane, the current page automatically reloads into your signed-in state.

::: warning ⚠️ Three OS-Specific Permission Gotchas
1. **macOS importing from Chromium-based browsers (Chrome, Edge, Arc, etc.)**: macOS pops up a Keychain password prompt (identifying the requester as `security`). **Choose "Allow", NOT "Always Allow"**—choosing Always Allow lets any other app read your browser encryption key silently.
2. **macOS importing from Safari**: macOS restricts access to Safari's data directory. Grant OpenCode access under **System Settings › Privacy & Security › Full Disk Access** first.
3. **Windows importing from Chrome / Edge**: Chromium holds an exclusive lock on its cookie database while running on Windows. If you see `Quit Chrome and try again.`, fully exit that browser (including its system tray icon) and click **Import** again.
:::

### Step 2: Install Extensions in the Built-in Browser

**Why**  
Rely on an ad blocker, React DevTools, a JSON formatter, or a password manager while browsing docs and apps? The built-in browser supports Chromium extensions directly.

**How**

1. Go to **Settings › Browser › Extensions** and click **+ Add**.
2. The dialog offers three installation sources:
   - **Store link**: Paste a Chrome Web Store or Edge Add-ons extension URL.
   - **Copy from a local Chromium browser**: Select a Chrome, Edge, Brave, or Arc profile from the dropdown and pick extensions you already have installed.
   - **Unpacked local folder**: Click **Load from folder** at the bottom to load an extension you're actively developing.
3. Before installation completes, OpenCode displays a **permissions and compatibility review**: it lists which sites the extension can access and whether it reads cookies or the clipboard. If any browser APIs are limited, it flags the status explicitly (`Partly supported` or `Not supported`; hover to inspect missing capabilities). Confirm that you trust the extension to finish installing.

**You should see**: The extension appears under **Extensions** with its own enable/disable toggle and remove button, and takes effect immediately in the active session's built-in browser.

### Step 3: Let the Agent Read and Control Your Signed-in Pages

**Why**  
Whenever you open a session in OpenCode Desktop, the app mounts over RPC to expose `@opencode/plugin-browser`'s `browser` namespace tools (invoked via Code Mode) and the built-in `browser` Skill. No more taking screenshots, copying DOM trees, or pasting Network errors manually.

**What can the agent actually do with the built-in browser?**

| Capability Group | Core Tools (`browser.*`) | Practical Use Cases |
| --- | --- | --- |
| **Tabs & local preview** | `tabs.open`, `tabs.list`, `tabs.focus`, `tabs.close` | Open a URL, or pass a workspace file `path` to preview local HTML / documents directly in Desktop |
| **Navigation & frames** | `navigate`, `back`, `forward`, `reload`, `stop`, `frames` | Switch routes, inspect nested iframes, or reload to verify hot module updates |
| **Inspection & capture** | `snapshot`, `find`, `evaluate`, `wait`, `screenshot` | Capture accessibility/DOM snapshots with `@ref` IDs, wait for async renders, and take screenshots for visual layout checks (works even on background tabs, including `fullPage: true`; on macOS, make sure the OpenCode window isn't minimized or hidden) |
| **Page interaction** | `click`, `hover`, `drag`, `fill`, `fill_form`, `select`, `check`, `press`, `scroll`, `dialog` | Fill forms, click controls, toggle checkboxes, and handle `alert`/`confirm` dialogs to reproduce bugs end to end |
| **File transfer** | `files.upload`, `files.drop`, `files.list`, `files.get` | Upload files from the server workspace to a webpage, or retrieve files downloaded/exported in the browser (5 MiB limit per transfer) |
| **Diagnostics & debugging** | `console`, `network.list`, `network.get` | Pull console errors and failed HTTP requests/response bodies directly—zero manual copy-pasting |
| **Performance & memory** | `trace.start/stop/analyze`, `cpu.start/stop/analyze`, `heap.snapshot/summary/query/object/compare` | Record rendering traces, capture CPU profiles, and diff heap snapshots to track down memory leaks |
| **Quality audits** | `lighthouse` | Run one-step Accessibility, SEO, and Best Practices audits |

**Try a live two-way loop**:

1. Send a prompt in your session:

```text
Open http://localhost:5173 in the built-in browser, check the Console for any errors, and take a screenshot to verify the above-the-fold layout has no alignment issues.
```

2. Once the page loads in the built-in browser, if you want to point at a specific button and ask for a style tweak, press <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>C</kbd> (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>C</kbd> on Windows / Linux) to enter **element annotation mode**.
3. Click the target button, type `"Increase the spacing on this button and switch it to the primary color"` in the floating comment box, and press Enter to attach it—or send it right away.

**You should see**: A webpage annotation chip appears above the composer. Alongside your note, it passes the element's CSS selector and live browser `@ref` to the AI so it can pinpoint the exact DOM node immediately.

### Built-in Browser Shortcuts & Security Guardrails

When the built-in browser pane has focus, familiar Chrome-style shortcuts work out of the box:

| Action | macOS | Windows / Linux |
| --- | --- | --- |
| Open built-in browser | `Ctrl+Cmd+B` | `Ctrl+Alt+B` |
| Open new browser tab | `Cmd+T` | `Ctrl+T` |
| Close active browser tab | `Cmd+W` | `Ctrl+W` |
| Focus address bar | `Cmd+L` | `Ctrl+L` |
| Reload page | `Cmd+R` or `F5` | `Ctrl+R` or `F5` |
| Hard reload (bypass cache) | `Cmd+Opt+R` | `Ctrl+F5` |
| Find in page / Next / Previous | `Cmd+F` / `Cmd+G` / `Cmd+Shift+G` | `Ctrl+F` / `Ctrl+G` (or `F3`) / `Ctrl+Shift+G` (or `Shift+F3`) |
| Pick and annotate a webpage element | `Cmd+Shift+C` | `Ctrl+Shift+C` |
| Open a chat link in your default system browser | `Shift+Click link` | `Shift+Click link` |

::: warning 🔒 Four Built-in Browser Security Guardrails
1. **Remote servers do not get your sign-ins by default**: When you connect to a remote OpenCode Server, the built-in browser tunnels traffic through the **remote server's network** (letting you open a remote `localhost:8000` right on your desktop without exposing public ports!), but runs inside an isolated partition with **sign-in sharing off by default**. Cookies sync only if you explicitly enable **Share sign-ins with remote servers** under **Settings › Browser › Advanced** for servers you fully trust.
2. **Agent clipboard shortcuts are blocked**: Keyboard events sent by agents over CDP actively intercept `Cmd/Ctrl+C/V/X` and context-menu shortcuts so untrusted web pages cannot trick an agent into exfiltrating your clipboard.
3. **Passkey protection**: On macOS and Linux, the built-in browser does not currently support Passkey / security-key sign-in (use an alternative sign-in method or import sign-ins from your system browser). On Windows, OS Passkeys are supported, but any tab an agent has touched automatically disables Passkeys—press `Ctrl+T` to open a clean tab and sign in yourself.
4. **Disable globally anytime**: If your team or project forbids agent browser control, add a single entry in `opencode.json`:

```jsonc
// opencode.json
{
  "plugins": ["-opencode.browser"] // Disable the built-in browser server plugin
}
```
:::

---

## 3. Persistent Synced Terminals: Survive Restarts, Sync Everywhere

The biggest frustration with embedded terminals in IDEs and chat apps has always been fragility: reload a window or restart the app, and your running `dev server` and scrollback logs disappear. Since `v2.2.4`, OpenCode's persistent terminal architecture solves this completely.

::: info 🤔 Why Do Terminals and Logs Survive OpenCode Restarts?
Instead of tying shells to a frontend window, OpenCode delegates terminal processes to an independent lightweight daemon, `opencode-pty` (the `PersistentPty` service, storing runtime state under `<state>/pty`):
1. **Bound to the session**: Every terminal is created with `sessionID` as its `group_id`, making it a session-owned asset. OpenCode cleans up a session's terminals automatically only when you delete that session.
2. **Restart handoff**: When you upgrade or restart OpenCode Server, the daemon preserves live shell processes in place using a handoff ticket. Reconnecting clients replay scrollback history seamlessly using `output_head` / `output_tail` offsets.
3. **Multi-client Controller / Observer sync**: Whether multiple Desktop windows—or Desktop and the terminal TUI—have the same session open, all clients subscribe to the same server events (`persistent-pty.added / updated / removed`). Output streams in real time, and whichever client types takes active control.
:::

### Hands-On: Master Persistent Terminals Inside a Session

**Step 1: Open and spawn persistent terminals**

**Why**  
Run test suites, start dev servers, and watch logs right inside the session's right sidebar—no need to bounce over to iTerm or Windows Terminal.

**How**

- Press `` Ctrl+` `` (or type `/terminal` in the composer) to toggle the session's terminal pane; if the session has no terminal yet, one is created automatically.
- Press <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>T</kbd> (or click `+` in the right sidebar → **Terminal**) to open an additional terminal tab in the same session (for example, one for frontend and one for backend).
- While focus is inside a terminal, press <kbd>Cmd</kbd>+<kbd>W</kbd> (<kbd>Ctrl</kbd>+<kbd>W</kbd> on Windows / Linux) to close that terminal tab.

**You should see**: An interactive terminal rendered with `ghostty-web` and the OpenMono font appears on the right, automatically starting in the current session's project directory or Git worktree.

**Step 2: Set custom names that restarts never overwrite**

**Why**  
Once three or four terminals are open, `Terminal 1` and `Terminal 2` give you no clue which tab is running the database and which is watching your build.

**How**

1. **Double-click** a terminal tab's title, or **right-click** the tab and choose **Rename**.
2. Type a descriptive name (such as `web-dev` or `pytest-watch`) and press Enter.

**You should see**: The tab updates to your custom label. Because the daemon persists your `user_title` separately from the dynamic title reported by the shell process, changing directories, running new commands, or even restarting the server will never clobber your name.

**Step 3: Sync across clients and quote terminal output directly to AI**

**How**

1. Run a failing test command inside a Desktop terminal.
2. **Highlight the error stack trace** with your mouse. A floating quote toolbar appears—click **Quote** (by default this also opens the comment editor; hold `Option` / `Alt` while clicking to quote without a comment).
3. If you also open the same session in the TUI, switch to its terminal panel and you'll see the **exact same live output and scrollback history**.

**You should see**: The highlighted error snippet attaches above the composer as a terminal quote chip—hit Enter and the AI can jump straight to fixing the failure.

---

## 4. Six High-Frequency Desktop Productivity Tricks

From `v2.2` through `v2.5.1`, Desktop has accumulated a set of ergonomic power features. Once these 6 workflows become muscle memory, you'll barely need to reach for the mouse.

### 4.1 Pop-out Settings Window & Cross-Window Live Sync

Toggling back and forth between Settings and your chat window just to see how a tweak looks breaks focus. Since `v2.4.4`, Desktop lets you pop Settings out into its own dedicated window:

| Action | macOS | Windows / Linux | Effect |
| --- | --- | --- | --- |
| Open inline Settings | `Cmd+,` | `Ctrl+,` | Opens Settings inside the active main window |
| Open pop-out Settings window | `Cmd+Shift+,` | `Ctrl+Shift+,` | Opens the current Settings page (preserving the selected server context) in a standalone `980×720` window |

**How does instant cross-window sync work under the hood?**  
Whenever you change a theme, font, shortcut, or experimental flag in the pop-out window, the main process executes `StorageUpdate` and immediately broadcasts a `StorageChanged` event to every other open `BrowserWindow`. Park the Settings window on a second monitor, dial in your colors or layout on the left, and watch the main workbench update live on the right—no refresh required. Pressing `Cmd+Shift+,` again focuses and navigates the existing single-instance Settings window rather than spawning duplicates.

### 4.2 5-Color Swatch Theme Picker, 11 New Themes & OpenMono

Open **Settings › Appearance › Theme** to try the upgraded theme selector:

- **5-color swatches at a glance**: Every theme displays a 5-color strip representing `sidebar`, `stage` (main conversation area), `surface` (elevated cards), `primary`, and `accent`, each validated against a minimum `3.2` contrast floor.
- **Instant search + live preview**: Type to filter by theme name or ID; hover with the mouse or move with `↑` / `↓` / `Home` / `End` and **the entire app previews the theme live**. Press `Enter` to commit or `Esc` to revert cleanly with zero trial-and-error friction.
- **47 built-in themes calibrated to WCAG 2.2**:
  - `v2.4.3` introduced **11 curated themes**: `Modus`, `Alabaster`, `VS Code`, `Cyberdream`, `Poimandres`, `Oxocarbon`, `Sakura`, `Espresso`, `Witch Hazel`, `E-Ink`, and `Dune`.
  - Together with all 35 prior non-default themes recalibrated to **WCAG 2.2** contrast and surface-hierarchy standards—plus the default `OC-2` theme—you get 47 out-of-the-box themes across both light and dark modes.
- **Three independent font roles + OpenMono by default**: On the same **Appearance** page, configure the **UI font** (default `Inter`), **Code font** (default `OpenMono`), and **Terminal font** (default `OpenMono`) separately. `OpenMono` ships with built-in Nerd Font icons and ligatures turned off, so Git status glyphs and terminal symbols render cleanly without manual font patching.

### 4.3 Server-Wide Session Title Search (Home Search) & Deep Links

Once you've accumulated dozens of sessions, scrolling to find "last week's payment webhook fix" wastes time. Starting in `v2.5.0`, Desktop's Home search performs **server-wide session title search**:

1. Press <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd> (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd> on Windows / Linux) from anywhere to invoke session search—or press <kbd>Cmd</kbd>+<kbd>F</kbd> (<kbd>Ctrl</kbd>+<kbd>F</kbd> on Windows / Linux) while already on Home to focus the search box directly.
2. Type a title keyword: instead of filtering only your dozen most recently opened entries, Desktop queries the server across every matching session (up to 50 results per page) and paginates **active sessions** and **archived sessions** independently so archived items never push active sessions out of the top 50.
3. If you have a project selected in the left sidebar, search scopes automatically to that project and all of its Git worktrees.

::: tip 🚀 Two Hidden Cross-Server Jump Tricks
1. **Paste a Session ID directly**: Paste any session ID (such as `ses_...`) into Home search or the Command Palette (`Cmd+K` / `Cmd+Shift+P`), and OpenCode resolves and jumps straight to that session across projects and servers.
2. **Bookmark or share `opencode://` deep links**: Desktop natively registers three deep-link protocols:
   - `opencode://session/<sessionID>`: Jump directly to a specific session (checks the local server first, then other connected servers)
   - `opencode://open-project?directory=/path/to/project`: Prompts for confirmation, then opens the directory as a project and starts a new session
   - `opencode://new-session?directory=/path/to/project&prompt=...`: Opens the directory and pre-fills the composer with a prompt (without auto-sending, so you can review it first)
:::

### 4.4 Fast Keyboard Answers in the New Question UI

When an agent asks one or more clarifying questions (single-choice, multi-choice, or free-text follow-ups) before making edits, the **New question UI** (enabled by default since `v2.4.5`) lets you answer in seconds without touching the mouse:

| Key | Action |
| --- | --- |
| Number keys <kbd>1</kbd>–<kbd>9</kbd> | **Single-select**: selects the option and advances immediately (or submits on the last question); **Multi-select**: toggles that option |
| <kbd>↑</kbd> / <kbd>↓</kbd> (or <kbd>Home</kbd> / <kbd>End</kbd>) | Move highlight up/down; pressing <kbd>↓</kbd> past the last option drops smoothly into the custom answer field |
| <kbd>Space</kbd> | Toggle the currently highlighted option |
| Typing letters or symbols directly | When custom answers are allowed, automatically moves focus into the text input so you can start typing right away (when using a CJK IME in composition mode, press <kbd>↓</kbd> or click the text field first) |
| <kbd>Enter</kbd> or <kbd>Cmd+Enter</kbd> / <kbd>Ctrl+Enter</kbd> | Advance to the next question, or submit all answers on the final question |
| <kbd>Cmd+[</kbd> (macOS) / <kbd>Alt+←</kbd> (Win/Linux) | Go back to the previous question to revise an answer |
| <kbd>Esc</kbd> | Cancel the current question prompt |

Three thoughtful details baked into the New question UI:
- **800ms arrival mistype guard**: If a question pops up mid-keystroke while you're typing a follow-up message, the UI checks inter-keystroke timing (`TYPING_PAUSE_MS = 800` ms) and discards trailing keystrokes until you pause—preventing stray characters or `Cmd+Enter` from submitting unintended answers.
- **Markdown in question prompts**: Code blocks, bullet lists, and bold text render cleanly inside question stems.
- **Pre-submit validation**: Before submitting the final question, OpenCode checks required answers and min/max selection rules, jumping straight back to any incomplete question with a clear prompt.

Prefer the classic question dock? You can switch **New question UI** off under **Settings › Experimental**.

### 4.5 Sidebar & Tab Bar Shortcuts Cheatsheet

With many tabs open, the most common accidental keystroke is pressing `Cmd+W` to close a right-hand file preview—only to close the whole session instead. OpenCode Desktop prevents that with **layered close behavior**:

```text
Press Cmd+W (Win/Linux: Ctrl+W)
├── Right sidebar (Files / Diff / Browser / Terminal) is open
│   └── Closes the active right-sidebar panel tab first (session stays open)
└── Right sidebar is closed
    └── Closes the active session tab

Want to close the entire session tab regardless of sidebar state?
└── Press Opt+Cmd+W (Win/Linux: Ctrl+Alt+W)
```

Closed a tab by mistake? Press <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>T</kbd> (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>T</kbd> on Windows / Linux) to restore it immediately in its exact original position.

Need to clean up in bulk? **Right-click** any **top session tab**, **vertical sidebar tab**, or **right-sidebar panel tab** (browser/diff/file tabs; persistent terminal tabs show **Rename / Close** only) for quick batch actions:
- **Close tab**
- **Close other tabs**
- **Close tabs to the right** (shown as **Close tabs below** in Side tabs / vertical mode)

Keep this cheatsheet of the highest-frequency Desktop shortcuts close at hand:

| Category | Action | macOS | Windows / Linux |
| --- | --- | --- | --- |
| **Global panels** | Command Palette (`Search everything`) | `Cmd+K` or `Cmd+Shift+P` | `Ctrl+K` or `Ctrl+Shift+P` |
| **Global panels** | Open Settings / Pop-out Settings window | `Cmd+,` / `Cmd+Shift+,` | `Ctrl+,` / `Ctrl+Shift+,` |
| **Global panels** | Toggle left sidebar | `Cmd+Shift+B` | `Ctrl+Shift+B` |
| **Global panels** | Toggle right panel (Diff / Files / Browser / Terminal) | `Cmd+Shift+R` | `Ctrl+Shift+R` |
| **Tabs** | New session tab | `Cmd+T` or `Cmd+N` | `Ctrl+T` or `Ctrl+N` |
| **Tabs** | Close active tab (right sidebar first) | `Cmd+W` | `Ctrl+W` |
| **Tabs** | Close entire session tab directly | `Opt+Cmd+W` | `Ctrl+Alt+W` |
| **Tabs** | Reopen last closed tab | `Cmd+Shift+T` | `Ctrl+Shift+T` |
| **Tabs** | Switch to previous / next session tab | `Opt+↑` / `Opt+↓` | `Alt+↑` / `Alt+↓` |
| **Tabs** | Jump directly to tabs 1–9 | `Cmd+1` – `Cmd+9` | `Ctrl+1` – `Ctrl+9` |
| **Search & jump** | Server-wide session title search | `Cmd+Shift+F` | `Ctrl+Shift+F` |
| **Search & jump** | Jump to an earlier user prompt in the session (`Jump to message`) | `Cmd+Opt+G` | `Ctrl+Alt+G` |
| **Search & jump** | Quick-open project file | `Cmd+P` | `Ctrl+P` |
| **Composer & env** | Switch Worktree / Switch base branch (on new session) | `Cmd+Opt+O` / `Cmd+Opt+B` | `Ctrl+Alt+O` / `Ctrl+Alt+B` |
| **Composer & env** | Toggle shell command mode | `Cmd+Shift+X` | `Ctrl+Shift+X` |
| **Composer & env** | Focus composer / Stop generation (interrupting before the AI outputs text or calls tools—when the composer is empty with no attached context or queued messages—restores your just-sent prompt back into the composer) | `Ctrl+L` / `Esc` | `Ctrl+L` / `Esc` |

> 💡 Every shortcut can be customized to your preference under **Settings › Shortcuts**.

### 4.6 Quote Popup Direct Send

Halfway through drafting a long prompt when you spot a flaw in the AI's last reply—or two lines in a diff you want fixed immediately—without losing your half-written draft?

1. Highlight text in an AI reply, code diff, file viewer, or persistent terminal, then click **Quote** or **Add comment**.
2. Click the generated quote chip above the composer to open the compact `QuoteCommentEditor` popup.
3. Write your note (it supports `@filename` mentions too!):
   - Press <kbd>Enter</kbd> to save the comment onto the chip so it goes out together with your main draft later.
   - Press <kbd>Cmd</kbd>+<kbd>Enter</kbd> (<kbd>Ctrl</kbd>+<kbd>Enter</kbd> on Windows / Linux) to **send only this quote annotation right away** (steering or queuing according to your settings if the AI is currently running)—while keeping your main composer draft and all other quote chips completely intact.

---

## 5. Project & Worktree Management (`Projects` & `Worktrees`)

Users often wonder about the difference between **Projects** and **Worktrees** in Settings. In `v2.5.1`, what used to be grouped loosely under "Workspaces" is cleanly split into these two dedicated pages (both implemented under `packages/app/src/settings/workspaces/`), each handling one layer cleanly.

### 5.1 Settings › Projects: Closing a Project Closes All Its Tabs

Open **Settings › Projects** to view every project registered on the active server. You can search, add directories (`+ Add project`), rename inline, reveal in Finder/File Explorer, or drill into an individual project to configure its general settings, worktrees, and extensions.

The most useful daily detail is **closing a project**:

1. Click the `...` menu button on the right side of a project and choose **Close**.
2. OpenCode executes `closeProject()`: in a single atomic step, it **finds and closes every open tab on that server belonging to the project (including all of its Git worktree branches)**, then removes the project from the active list.
3. Don't worry—closing a project **never deletes files on disk or deletes session history**. The project simply moves down into the collapsed **Other projects** section, where one click brings it right back whenever you need it.

### 5.2 Settings › Worktrees: Inspect & Safely Clean Up Git Worktrees

If you regularly spin up parallel branches for AI tasks (covered in depth in [5.25 Git Worktree](/en/5-advanced/25-git-worktree)), temporary worktree directories pile up over time. **Settings › Worktrees** gives you a safe, one-stop cleanup console:

- **Global view**: Filter by project to inspect every Git worktree created by OpenCode, with **linked session count** and **last active session** timestamp on every row.
- **Bulk cleanup**: Beyond deleting individually, use **Delete worktrees without sessions** or **Delete all worktrees** for one-click housekeeping.
- **Built-in safety guards**: Before removing anything in bulk, OpenCode checks each Git worktree's status:
  - Currently **active worktrees** are blocked and skipped so you never pull the rug out from under yourself.
  - Dirty worktrees with **uncommitted or unmerged changes** are protected automatically so you don't lose work.
  - If an unsent draft tab was pointing at a deleted worktree, it automatically falls back to the project's root directory instead of breaking.

### 5.3 Set the Default Environment for New Sessions

Under **Settings › Preferences › Default environment**, choose where every new session starts by default:
- **Last used per project**: Remembers your last choice separately for each project
- **Local directory**: Always starts directly in the project's main directory
- **New worktree**: Automatically spins up a clean, isolated Git worktree for every new session

---

## 6. Desktop GUI Plugin Ecosystem Preview

Here's a detail that surprises many users: almost every major desktop surface we just walked through—the **built-in browser**, **persistent terminals**, **file viewer**, **code diff reviewer**, **context stats**, **`/goal` panel**, **`/btw` side Q&A**, **SSH / WSL remote connections**, **Office document preview**, and **app updater**—is built as one of **16 built-in GUI plugins** on top of the exact same `@opencode/plugin/gui` SDK.

Desktop extensibility isn't an afterthought bolted onto the side—it's the core architecture of the app.

### 6.1 Manage & Update Plugins in Settings › Extensions

Open **Settings › Extensions** to manage the entire extension stack across three top tabs:

- **MCPs**: Inspect and toggle MCP servers for the active location, click failed servers to inspect error details, and run one-click OAuth **Sign in** where required.
- **Plugins**: Lists all third-party plugins:
  - Click **Check for updates** at the top; when a newer version is available, an inline **Update** button appears on the plugin row for one-click upgrades (introduced in `v2.3.1`).
  - For plugins running on Desktop's built-in server that ship a desktop UI bundle (`./gui-experimental`), each row provides an **independent desktop UI toggle** and a **Reload** button. If a plugin declares via its `os` field that it doesn't support your operating system, OpenCode clearly explains why it's unavailable without disrupting the app.
- **Skills**: View every Skill currently loaded from the active workspace and your global config.

### 6.2 What Third-Party GUI Plugins Can Add to Desktop

Using the `@opencode/plugin/gui` SDK, community and internal team plugins in `v2.5.1` can register native capabilities across these extension points (to build your own plugins, see [5.12a Plugin Basics](/en/5-advanced/12a-plugins-basics) and [5.12b Plugins Advanced](/en/5-advanced/12b-plugins-advanced)):

| Extension Point (Registry) | What It Enables |
| --- | --- |
| **`Theme`** | Inject custom color themes directly into **Settings › Appearance › Theme** (compatible with `https://opencode.ai/desktop-theme.json`), complete with auto-generated 5-color swatches |
| **`CodeBlock` / `CodeBlockAction`** | Take over rendering for specific fenced languages (e.g., interactive `mermaid` diagrams or `csv` tables), or add custom action buttons next to Copy (such as "Run in terminal") |
| **`Panel` / `MenuItem`** | Register draggable, closable right-sidebar panel tabs and add entries to the `+` launcher menu or server management menu |
| **`SettingsPage`** | Add standalone Settings pages or inject rows into **Preferences** / **Servers**, automatically indexed by Settings search |
| **`Command` / `TitlebarItem` / `Slot` / `ComposerPill`** | Register Command Palette entries and shortcuts, and mount status components in the titlebar, window footer, session header slots, or activity pills above the composer |
| **`Server` / `LinkHandler`** | Plug in custom remote server sources (just like the built-in SSH / WSL plugins), or intercept click handling for custom link schemes |

---

## Checkpoint ✅

> Work through these 5 quick checks in order; if anything trips you up, jump back to the matching section above.

- [ ] Launch OpenCode Desktop and try switching between **Top tabs** and **Side tabs** under **Settings › Preferences**
- [ ] Open the built-in browser with `Ctrl+Cmd+B` (macOS) or `Ctrl+Alt+B` (Win/Linux), import sign-ins for at least one site from your everyday browser, and confirm both the sign-in and open tabs survive a Desktop restart
- [ ] Ask the agent to open a webpage or local HTML file in the built-in browser, then use `Cmd+Shift+C` / `Ctrl+Shift+C` to pick and annotate an element back into your session
- [ ] Open a persistent terminal with `` Ctrl+` ``, double-click the tab to rename it, run a command, and highlight output to **Quote** it into the composer
- [ ] Try all three power moves: pop out Settings with `Cmd+Shift+,` / `Ctrl+Shift+,`, live-preview themes with search + arrow keys in **Appearance › Theme**, and search an older session title across the whole server with `Cmd+Shift+F` / `Ctrl+Shift+F`

---

## Common Pitfalls & Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| Importing Safari sign-ins on macOS fails with `Access was denied` | macOS protects Safari's cookie directory | Enable OpenCode under **System Settings › Privacy & Security › Full Disk Access**, restart OpenCode, and retry |
| Importing Chrome / Edge on Windows asks you to quit the browser | Chromium locks its cookie database exclusively while running on Windows | Fully quit Chrome/Edge (including any system tray background process) and click **Import** again |
| Sites show as logged out in the built-in browser when connected to a remote OpenCode Server | By design, remote server sessions use an isolated partition with sign-in sharing turned off | For servers you fully trust only, enable **Share sign-ins with remote servers** under **Settings › Browser › Advanced** |
| Can't sign in with a Passkey / security key in the built-in browser | On macOS and Linux, Electron lacks a WebAuthn prompt so all tabs reject Passkeys; on Windows, the security guardrail disables Passkeys in any tab an agent has touched | On Windows, press `Ctrl+T` to open a fresh clean tab and sign in; on macOS / Linux, use another sign-in method or sign in using your system browser and import that site's sign-in |
| Pressing `Cmd+W` / `Ctrl+W` closed the right-side browser or Diff instead of the session | Layered close behavior: when the right sidebar is open, `Cmd+W` closes its active panel tab first | Press `Opt+Cmd+W` (`Ctrl+Alt+W` on Win/Linux) to close the entire session tab in one step; press `Cmd+Shift+T` / `Ctrl+Shift+T` to undo an accidental close |
| Pressed `Enter` in the quote popup expecting to send it, but it only saved the note | Inside `QuoteCommentEditor`, `Enter` saves the annotation onto the chip | Press `Cmd+Enter` (`Ctrl+Enter` on Win/Linux) to send that quote annotation immediately while keeping your main composer draft intact |
| Deleting a Worktree is blocked or skipped | The target worktree is currently active or contains uncommitted/unmerged changes | Switch out of that directory and commit, merge, or discard pending changes before deleting |

---

## Lesson Summary

You learned:

1. **Desktop & TUI working in tandem**: Both clients connect to the same server. Desktop adds a three-pane workbench, three tab layouts, and `v2.5.1`'s fast multi-tab rendering and cross-client model/agent selector sync—making it ideal for visual and multi-project workflows.
2. **End-to-end built-in browser workflow**: Shared `persist:opencode-browser` sign-ins and extensions let chat links open already authenticated, give agents direct console/network/interaction/Lighthouse access via `@opencode/plugin-browser`, and let you annotate live DOM elements back with `Cmd+Shift+C`.
3. **Persistent synced terminals**: Managed by the `opencode-pty` daemon and bound to each session's lifecycle, terminals survive restarts with full scrollback, keep custom `user_title` labels, and sync live with the TUI and other windows.
4. **Six productivity accelerators**: Pop-out Settings with live cross-window sync, 5-color swatch search across 47 WCAG 2.2 themes + OpenMono, server-wide session title search & `opencode://` deep links, keyboard-first New question UI, layered tab shortcuts, and `Cmd/Ctrl+Enter` direct send from quote popups.
5. **Clean project/worktree housekeeping & GUI plugins**: Close a project and all its linked tabs atomically in `Settings › Projects`, safely prune unused worktrees in `Settings › Worktrees`, and update or manage desktop GUI plugins in `Settings › Extensions`.

---

## Related Lessons

- [1.2 Installation: Done in 5 Minutes](/en/1-start/02-install) — Download and install OpenCode Desktop
- [2.2 Managing Sessions](/en/2-daily/02-sessions) — Archive, switch, roll back, and use background context compaction
- [2.3 Essential Keyboard Shortcuts](/en/2-daily/03-shortcuts) — Quick reference for TUI and everyday shortcuts
- [5.6a Theme System](/en/5-advanced/06a-themes) — Dive deeper into customizing OpenCode themes and color tokens
- [5.12a Plugin Basics](/en/5-advanced/12a-plugins-basics) — Understand OpenCode plugin architecture and extension development
- [5.25 Git Worktree](/en/5-advanced/25-git-worktree) — Parallel multi-branch workflows with Git worktrees
- [OpenCode v2.4.0](https://github.com/anomalyco/opencode/releases/tag/v2.4.0) / [v2.4.6](https://github.com/anomalyco/opencode/releases/tag/v2.4.6) & [v2.5.0](https://github.com/anomalyco/opencode/releases/tag/v2.5.0) / [v2.5.1 Releases](https://github.com/anomalyco/opencode/releases/tag/v2.5.1) — Trace the full release history of the built-in browser and Desktop workbench evolution

---

## Next Lesson Preview

> That wraps up Stage 2! Next, you'll step into Stage 3 with **[3.1 Plan vs Build: Permissions and Workflow](/en/3-workflow/01-plan-build)**.
>
> You'll learn:
> - When to start in read-only planning (**Plan**) vs. giving the AI write access (**Build**)
> - How a single `Tab` key toggles cleanly between thinking first and executing changes
> - How to combine Plan/Build with Desktop's diff review and built-in browser to land complex changes safely

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (all links are pinned to exact line numbers on the `v2.5.1` tag)

| Feature | File Path | Lines |
| --- | --- | --- |
| Built-in browser persistent partition & remote sign-in isolation | [`packages/gui-plugins/src/browser/profile/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/profile/index.ts#L48-L125) | 48-125 |
| Cross-platform import source list (Chrome, Edge, Firefox, Safari, etc.) | [`packages/gui-plugins/src/browser/profile/sources.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/profile/sources.ts#L60-L135) | 60-135 |
| Main-process persistent browser tab restoration (unlimited per session) | [`packages/gui-plugins/src/browser/restore.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/restore.ts#L37-L77) | 37-77 |
| Sidebar browser tab title/icon instant-display cache (last 50 sessions) | [`packages/gui-plugins/src/browser/saved-tabs.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/saved-tabs.ts#L18-L87) | 18-87 |
| Built-in browser shortcuts, element annotation, & Settings page registration | [`packages/gui-plugins/src/browser/renderer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/renderer.tsx#L47-L516) | 47-516 |
| `Settings › Browser` import, extensions, & advanced options UI | [`packages/gui-plugins/src/browser/settings.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/settings.tsx#L37-L315) | 37-315 |
| Agent Code Mode `browser.*` tool namespace registration | [`packages/plugin-browser/src/tools.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin-browser/src/tools.ts#L199-L225) | 199-225 |
| Persistent terminal daemon service (session binding, rename, `handoff`) | [`packages/core/src/persistent-pty/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/persistent-pty/index.ts#L225-L428) | 225-428 |
| Desktop terminal toggle shortcut & create/close/rename implementation | [`packages/gui-plugins/src/terminal/renderer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/terminal/renderer.tsx#L82-L223) | 82-223 |
| Terminal tab double-click & right-click inline rename | [`packages/gui-plugins/src/terminal/label.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/terminal/label.tsx#L11-L71) | 11-71 |
| TUI live persistent terminal sync subscription | [`packages/tui/src/context/session-terminals.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/context/session-terminals.tsx#L56-L114) | 56-114 |
| Open Settings (`mod+comma`) & pop-out Settings (`mod+shift+comma`) | [`packages/app/src/settings/command.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/command.tsx#L6-L58) | 6-58 |
| Pop-out Settings window creation, single-instance reuse, & window state | [`packages/desktop/src/main/windows/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/desktop/src/main/windows/index.ts#L278-L353) | 278-353 |
| Cross-window storage change broadcast (`StorageChanged`) | [`packages/desktop/src/main/ipc-handlers/storage.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/desktop/src/main/ipc-handlers/storage.ts#L16-L28) | 16-28 |
| 5-color swatches & minimum contrast floor for 47 built-in themes | [`packages/ui/src/theme/swatch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ui/src/theme/swatch.ts#L6-L332) | 6-332 |
| Searchable theme swatch picker & keyboard live preview | [`packages/app/src/settings/appearance/theme-picker.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/appearance/theme-picker.tsx#L30-L223) | 30-223 |
| Default fonts (`OpenMono`/`Inter`), layouts, & New question UI default flag | [`packages/app/src/settings/model.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/model.tsx#L61-L613) | 61-613 |
| Server-wide session title search & separate active/archived pagination | [`packages/app/src/home/sessions/queries.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/home/sessions/queries.ts#L12-L51) | 12-51 |
| `opencode://` deep-link protocol parser | [`packages/app/src/shell/deep-links/machine.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/shell/deep-links/machine.ts#L107-L123) | 107-123 |
| New question UI keyboard answering, 800ms mistype guard, & submit validation | [`packages/app/src/session/requests/session-question-dock-classic.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/requests/session-question-dock-classic.tsx#L29-L710) | 29-710 |
| Session tab close/force-close/reopen & global search shortcuts | [`packages/app/src/shell/titlebar/titlebar.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/shell/titlebar/titlebar.tsx#L540-L604) | 540-604 |
| Layered sidebar close (`file.close`), restore, & Jump to message | [`packages/app/src/session/commands/use-session-commands.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/commands/use-session-commands.tsx#L638-L759) | 638-759 |
| Horizontal/vertical session tab right-click "Close other/right/below tabs" menu | [`packages/app/src/shell/titlebar/tab-nav.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/shell/titlebar/tab-nav.tsx#L44-L64) | 44-64 |
| Right-sidebar panel tab right-click "Close other/right tabs" menu | [`packages/app/src/runtime/plugin/side-region.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/plugin/side-region.tsx#L377-L405) | 377-405 |
| Quote popup `Cmd/Ctrl+Enter` direct send without clearing composer draft | [`packages/app/src/composer/editor/quote-comment.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/composer/editor/quote-comment.tsx#L109-L180) | 109-180 |
| Closing a project and atomically closing all linked tabs | [`packages/app/src/shell/tabs/project-sessions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/shell/tabs/project-sessions.ts#L61-L88) | 61-88 |
| Worktree inventory, dirty-state precheck, & bulk deletion | [`packages/app/src/settings/workspaces/workspaces.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/workspaces/workspaces.tsx#L208-L377) | 208-377 |
| Registry of all 16 built-in GUI plugins | [`packages/gui-plugins/src/renderer.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/renderer.ts#L40-L58) | 40-58 |
| Public GUI plugin extension point definitions (`@opencode/plugin/gui`) | [`packages/plugin/src/gui/registries.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/gui/registries.ts#L29-L1101) | 29-1101 |
| `Settings › Extensions` management & plugin update checks | [`packages/app/src/settings/providers/extensions.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/providers/extensions.tsx#L203-L379) | 203-379 |

**Key Constants**:
- `PARTITION = "persist:opencode-browser"`: Shared persistent partition name for Desktop's built-in browser
- `MAX_SESSIONS = 50`: Maximum number of recent sessions whose browser tab titles/icons are pre-cached for instant sidebar display on launch (main-process tab restoration itself has no such cap)
- `HOME_SESSION_SEARCH_LIMIT = 50`: Per-page result cap for server-wide session title search
- `TYPING_PAUSE_MS = 800`: Typing mistype-guard window (ms) when the New question UI appears
- `MIN_SWATCH_CONTRAST = 3.2`: Minimum contrast threshold for 5-color theme swatches
- `monoDefault = "OpenMono"` / `terminalDefault = "OpenMono"`: Default fonts for code blocks and built-in terminals
- `DEFAULT_PALETTE_KEYBIND = "mod+k,mod+shift+p"`: Default Command Palette shortcuts

**Key Functions**:
- `createBrowserProfile()`: Initializes the built-in browser persistent partition, cookie change listeners, extension runtime, and remote-server sign-in isolation links
- `PersistentPty.create()` / `rename()` / `handoff()`: Creates session-bound persistent terminals, stores custom `user_title` separately, and issues process handoff tickets before server restarts
- `openSettings()`: Creates or focuses/reuses the standalone Pop-out Settings window and navigates to the target settings page
- `searchHomeSessions()`: Queries the server by session title with independent pagination for active and archived sessions
- `closeProject()`: Batch-closes all open tabs belonging to a project and all of its Git worktrees when closing the project

</details>
