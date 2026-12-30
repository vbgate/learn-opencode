---
title: "OpenCode Desktop: Built-in Browser Guide"
subtitle: "From the Rust-native workbench and built-in browser to persistent terminals: one complete guide to the OpenCode v2.6 desktop app"
course: "OpenCode Practical Course"
stage: "Stage 2"
lesson: "2.7"
duration: "25 minutes"
practice: "25 minutes"
level: "Beginner"
description: "Learn OpenCode v2.6 Desktop: Rust-native Desktop vs TUI, Tabs/Sidebar/Home, agent-driven built-in browser, Ghostty-VT terminals, custom themes, and dictation."
tags:
  - "OpenCode Desktop"
  - "Built-in Browser"
  - "Persistent Terminal"
  - "Desktop App"
  - "Themes"
  - "Keyboard Shortcuts"
  - "Rust"
  - "Psychoscript Plugins"
prerequisite:
  - "2.1 Interface & Basic Operations"
  - "2.3 Essential Keyboard Shortcuts"
---

# OpenCode Desktop & Built-in Browser

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/2-daily/desktop-app-notes.mini.webp"
     alt="OpenCode Desktop and Built-in Browser Study Notes"
     data-zoom-src="/images/2-daily/desktop-app-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

> 💡 **In one sentence**: since `v2.6`, OpenCode Desktop has been a native app written in Rust, and launching it no longer spins up Chromium. It packs conversations, an on-demand built-in browser, persistent terminals that stay up across restarts, and multi-project management into a single workbench.

When you're writing code or running day-to-day operations, do you constantly find yourself switching between 4 windows: asking the AI in a terminal, checking a signed-in admin page in Chrome, watching build logs in another terminal, and paging through diffs in your editor? One slip and the service restarts, taking every terminal log with it; and if you want the AI to take a look at a page behind login, you have to screenshot it and paste in a pile of images by hand.

**OpenCode Desktop** is the graphical workbench built to solve exactly this problem. Starting with `v2.6.0`, it runs as a native application rewritten in Rust. Desktop and the terminal TUI share the same local or remote server, but Desktop additionally ships with a **Built-in Browser**, **persistent synced terminals**, a **pop-out Settings window**, **47 built-in themes**, and an experimental **Psychoscript GUI plugin** system.

This lesson walks you through the desktop app's high-frequency workflows from scratch, and even seasoned users will discover plenty of mechanisms and shortcuts that cut down on switching costs.

---

## What You'll Learn

- Explain exactly where the `v2.6` Desktop differs from the old Electron version: how the system requirements, update method, and environment variables each changed
- Decide when to use OpenCode Desktop and when to use the TUI, and how to connect both to the same server and run them side by side
- Manage a dozen-plus sessions through three views, Tabs, Sidebar, and Home; drag tabs out into standalone windows; and recover tabs and windows you closed by mistake
- Import sign-ins, browsing history, and extensions from Chrome, Edge, Firefox, or Safari in one click, so the agent can read and operate the web pages you're already signed in to
- Open persistent terminals inside a session that don't lose their history on restart and can be renamed (now rendered natively by Ghostty-VT), and drag-select terminal output to quote it to the AI
- Get comfortable with 8 high-frequency moves: the pop-out Settings window, themes and custom theme JSON, server-wide session search, keyboard-fast answers to questions, tab recovery and undo, Hex voice dictation, the Context panel, and direct send from quotes

---

## Your Current Challenges

- You've only ever used the command-line TUI and have no idea what the desktop app is really better at besides "being clickable with a mouse"
- You want the AI to debug a local frontend or look at your company intranet or a signed-in admin page, but every time you have to screenshot and copy console errors yourself, back and forth
- The terminal running `npm run dev` or tailing logs dies the moment you close the window or upgrade OpenCode, and you have to start it all over again
- You have a dozen session tabs and projects open at once, hunting down an old conversation is like finding a needle in a haystack, and closing a project means closing every tab one by one by hand

---

## When to Use This

- When you need to: discuss requirements with the AI while watching a live web preview on the right, clicking page elements to request changes, keeping an eye on terminal output, and reviewing code diffs
- And don't want to: keep pressing `Alt+Tab` to switch back and forth between a terminal, a separate browser, log windows, and multiple editors

---

## 🎒 Before You Start

- [ ] OpenCode Desktop is installed (if you haven't yet, see the desktop section of [1.2 Installation: Done in 5 Minutes](/en/1-start/02-install)). System requirements since `v2.6`: **macOS 13.0+, Windows 10 1803+, Linux `glibc 2.31+`**
- [ ] To try all the features in this lesson, upgrade both Desktop and your server to `v2.7.0` or later (see [1.5 Updating & Upgrading OpenCode](../1-start/05-update)). The two desktop update channels are **OpenCode** (`latest`) and **OpenCode Dev** (`dev`). The `beta` channel has been retired.
- [ ] You have connected and configured at least one model (see [1.4 Connect a Model](/en/1-start/04-connect))
- [ ] You are familiar with the basics of conversations and shortcuts (see [2.1 Interface & Basic Operations](/en/2-daily/01-interface) and [2.3 Essential Keyboard Shortcuts](/en/2-daily/03-shortcuts))

::: tip 💡 The browser engine downloads in the background on first launch
The built-in browser no longer ships with the installer. As long as the `browser` plugin is enabled, Desktop starts downloading the roughly **134–186 MB** browser engine in the background shortly after launch (Windows and macOS pause the download on metered or low-battery connections; Linux does not). No need to sit and wait: the first time you press the shortcut that opens the browser, the panel shows the download progress. If you have no use at all for the built-in browser, see "The 4 security guardrails of the built-in browser" below to turn it off.
:::

Check your Desktop version under **Settings › About**. To check the CLI version on a given machine, run this command there.

```bash
# Check the installed OpenCode version
opencode --version
```

---

## Core Idea: The Desktop Workbench in One Diagram

Many people open OpenCode Desktop for the first time and assume it's "another standalone AI tool". It isn't.

OpenCode v2 uses a **Client / Server architecture**: whether you're using the terminal TUI or Desktop, what's behind it is the same OpenCode Server (bundled locally or on a remote machine). So the sessions you opened, the persistent terminals you ran, and the models you switched to in the TUI connect seamlessly the moment you open Desktop.

What Desktop really adds is a three-pane workbench designed around "parallel collaboration on a single screen":

```text
┌────────────────────────────────────────────────────────────────────────────────────────────┐
│ [Home] [Search] [Automations] [Session tab 1] [Session tab 2] [+]                          │ ← Top: Home entry + multi-tab strip
├─────────────┬───────────────────────────────────────────────┬──────────────────────────────┤
│             │ Session title · Model/Agent · Context usage   │ [Diff] [Browser] [Terminal+] │ ← Right-side panel tab strip
│ Sidebar     │                                               ├──────────────────────────────┤
│ (Side tabs  │ Conversation timeline                         │ Built-in Browser /           │
│ or Sidebar  │ · AI replies & quoted selections              │ Persistent Terminals /       │
│ list:       │ · Keyboard-fast answers to questions          │ Code Diff review /           │
│ Pinned/     ├───────────────────────────────────────────────┤ File preview                 │
│ Recent)     │ > Input box (@file / attachments / dictation) │                              │
│             │                                               │ (Select elements for the AI) │
└─────────────┴───────────────────────────────────────────────┴──────────────────────────────┘
```

Keep this division of labor in mind, and every operation that follows falls naturally into place:

1. **Left and top** handle "switching": Home, multi-session tabs, the Sidebar list, server-wide search, and the Automations panel
2. **Center** handles "communicating": the conversation timeline, the input box, quote annotations, and interactive agent questions
3. **Right** handles the "live view": code Diff review, the built-in browser, the file viewer, and persistent terminals

---

## 1. Get This Straight First: v2.6+ Replaced the Desktop's Foundation

::: tip 🆕 Key Desktop & Web Upgrades in `v2.7.0`
- **Adaptive Markdown tables**: balanced column sizing, clean breakout past narrow prose columns with soft edge fades, and live reflow as you resize panes.
- **Long-prompt folding & large-paste attachments**: long user prompts fold behind **`Read more`** by default, and pastes over **16 KiB** or **200 lines** attach as text files to keep the composer responsive; OpenCode Web also supports pasting non-image files.
- **Automatic CPU renderer fallback**: after repeated GPU launch crashes, Desktop automatically falls back to the CPU renderer with a recovery notice.
- **Navigation & TLS**: flattened project switcher, middle-click to close drafts or quick-hide sessions, preserved scroll positions in Markdown preview and Media panels, `aws-lc-rs` TLS with P-521 root CA support, and an updated embedded browser engine.
:::

### Electron Is Now History

`v2.6.0` is the biggest change the desktop app has ever seen: OpenCode Desktop and the Web UI embedded in `opencode serve` say goodbye to Electron and SolidJS together and are rewritten from scratch in Rust on top of [Rune](https://github.com/anomalyco/rune). Rendering goes through the native GPU (Metal, DX12, Vulkan) or the CPU, and the very same app can also be compiled to WebAssembly and run in a browser.

| Dimension | `v2.5.1` and earlier | `v2.6.3` |
| --- | --- | --- |
| UI technology | Electron + SolidJS with embedded Chromium | Native Rust + Rune app, no DOM |
| Startup | Spins up Chromium | No Chromium at startup; the built-in browser engine is downloaded on demand |
| Resource usage | Electron's constant overhead | Official figures: under Windows Task Manager, UI memory as low as about 40 MB with CPU rendering and about 90 MB with GPU rendering (excluding the separate `opencode` server process) |
| Installer size | Bundles Chromium in the package | Official figures: up to 40% smaller |
| Update method | Downloads the full app every time | Applies verified binary deltas; writable Linux AppImages and extracted `.tar.zst` installs can update in place |
| Embedded Web UI | Rendered by Electron | `opencode serve` embeds the WebAssembly build of the same app |
| System requirements | Older systems worked | macOS 13.0+ / Windows 10 1803+ / Linux `glibc 2.31+` |
| Release channels | `latest` / `beta` / `dev` | Only `latest` and `dev` remain; the `beta` channel is retired |

You can upgrade with confidence: settings, tabs, drafts, panels, plugins, and server configurations all migrate automatically from `v2.5.1`.

::: info 🤔 What is a delta update?
Desktop updates used to re-download the entire app every single time. A delta update downloads only "the part that changed between the old version and the new one", applies the patch locally to rebuild the new version, verifies the size and SHA-256 of every file one by one during the rebuild, and then goes through the operating system's code-signing check once more. If any step fails, it automatically falls back to downloading the full package. The format is named `ocpatch-v1`.
:::

### Environment Variables & Launch Flags: 6 Old Variables Have Been Removed

If your launch scripts or team docs ever used any of these variables, they will fail silently after the upgrade:

| Removed (`v2.6.0`) | What to use now |
| --- | --- |
| `OPENCODE_DESKTOP_DISABLE_PROTOCOL_REGISTRATION`, `OPENCODE_DESKTOP_REMOTE_DEBUGGING_PORT`, `OPENCODE_DESKTOP_TEST_ROOT`, `OPENCODE_DESKTOP_USER_DATA` | No replacement; the related debugging and testing entry points were removed along with Electron |
| `OPENCODE_DISABLE_EMBEDDED_WEB_UI` | No replacement |
| `OPENCODE_TEST_ONBOARDING` | No replacement |
| (There was never a unified switch) | `OPENCODE_DISABLE_AUTOUPDATE=1`: turns off desktop auto-update |
| (Never existed before) | `OPENCODE_NO_LOCAL_SERVER=1` or the launch flag `--no-local-server`: forces this session to use remote servers only and skips starting the local "This computer" server |
| (Never existed before) | Launch flag `--read-only`: makes the window read-only (you can look but not touch) |

::: tip 💡 Only want to connect to a remote server?
`OPENCODE_NO_LOCAL_SERVER` and `--no-local-server` affect only the current session and never rewrite your saved settings. The server list on the settings page shows "Disabled for this session by --no-local-server or OPENCODE_NO_LOCAL_SERVER".
:::

### When to Use Desktop, and When to Use the TUI?

| Dimension | Terminal (TUI) | Desktop |
| --- | --- | --- |
| Startup & resource usage | Extremely fast, low memory in a pure terminal, runs directly over SSH on remote machines | Native Rust app, no Chromium at startup, the full feature set |
| Built-in browser | ❌ Not supported (Desktop-exclusive) | ✅ Standalone sandboxed engine; supports importing sign-ins/history/extensions and agent control |
| Persistent synced terminals | ✅ Can connect to the same set of persistent terminals | ✅ Native Ghostty-VT rendering, multiple terminal tabs on the side or at the bottom, double-click to rename |
| Multi-tab & multi-project | Switch session tabs within a single terminal window | ✅ Top tabs / side tabs / Sidebar list, tabs can be dragged out into standalone windows, Home lists all sessions by day |
| Code diffs & annotations | Text display inside the terminal | ✅ Graphical Diff, drag-select and copy, inline comments |
| Settings & themes | Terminal color themes (`cli.json`) | ✅ Pop-out Settings window, 47 themes, custom theme JSON, a choice of GPU/CPU rendering |
| Notifications & status feedback | Status hints inside the terminal | ✅ System notifications, actionable notification banners, unread badges on the taskbar and Dock |

The desktop app is the recommended choice in these cases:

- **Frontend / full-stack / web-related work**: edit code in the middle while the built-in browser on the right previews it live, and the AI clicks buttons, grabs console errors, and runs Lighthouse audits on its own.
- **Keeping an eye on several projects or long-running tasks at once**: open a row of session tabs, switch away to do something else, and system notifications tell you which session is waiting for you to approve a permission or answer a question.
- **Reviewing diffs frequently, or annotating text/documents**: in the graphical Diff, select a few lines of code and write a comment, far more comfortable than the plain command line.
- **You like mixing the mouse with keyboard shortcuts**: searching themes, managing worktrees, checking for plugin updates, and importing browser sign-ins can all be done visually.

### Navigation: Tabs, the Consolidated Sidebar, and the Return of Home

`v2.6.0` removed the old sidebar and the Inbox layout, and **`v2.6.4`** consolidates navigation into **Settings › Preferences › Navigation**, where you pick top **Tabs** or the left **Sidebar**.

| Navigation mode | What it looks like | Best for |
| --- | --- | --- |
| **Tabs** (default, top) | Session tabs laid out horizontally across the top, like a browser, with no left sidebar | Standard widescreen setups and people used to browser-style multi-tabbing |
| **Sidebar** | A flat list of sessions ordered by recent activity. Use **List options** to sort and group them, or create custom sections shared across windows | Keeping dozens of sessions open and organizing them by project or status |

**Group sessions by project** (`v2.6.5` and later). Open **List options** in the sidebar, choose a **Sort** order, then select **Group by › Project**. The sort order determines which bulk actions appear in the project menu.

| Sort order | What you see | Project header context menu |
| --- | --- | --- |
| **Recent** (default) | Sessions by most recent activity. You can also use **Group by › Status** for Unread, Running, and Recent groups | Select **Hide all** to hide the sessions. Expand **Hidden** at the bottom of the sidebar to see them again |
| **Manual** | Only open tabs, which you can drag to reorder | Close the project's open tabs and keep the session history |

In either mode, hover over a project header and click **+** to start a session in that project. When the group has unread sessions, its context menu also offers **Mark all as read**. You can drag pinned sessions to reorder them.

Starting in `v2.6.6`, look for **List options** on the first automatic group header, such as **Projects**, when sorting by **Recent**. You can collapse **Pinned** and **Projects**. A vertical line shows how rows are grouped, and **Show on row** is now called **Show**.

`v2.6.4` replaced **Archive** with **Hide** and removed automatic archiving. Hide sessions for 1 hour, 4 hours, 1 day, 1 week, until a reply arrives, or forever. This release also enabled the unified model picker (Favorites, Recent, and the full catalog) by default.

`v2.6.3` also brought the **Home** view back (it was briefly removed in `v2.6.0`):

- With the top-tabs layout, the Home button is in the title bar; with the Sidebar layout, Home is in the sidebar.
- Home lists **sessions from every project on every server** by day; when you're connected to several servers, they're grouped by server, and clicking a server shows only its sessions.
- **Settings moved into Home**: the sidebar and title bar no longer have a settings button, but `Cmd+,` / `Ctrl+,` still opens Settings directly.
- `Cmd+B` (macOS) or `Alt+Home` (Windows / Linux) takes you back to Home at any time.

::: tip 💡 The power-user move: keep the TUI and Desktop open at the same time
You don't have to pick one. Both connect to the same OpenCode Server, so you can perfectly well keep both open:
- Use **Desktop** for writing code, viewing web pages, and reviewing diffs
- Use the **TUI** to type a command or run a script in another terminal window on the fly

After you switch the current session's model or agent from the TUI or another device, the selector above the Desktop input box updates to match.
:::

### File Previews, Inline HTML, Markdown Export & Accessibility

- **File previews & inline HTML** (`v2.6.5` → `v2.6.7`). Open a Markdown or HTML file, switch to the rendered preview, and click **Full width** in the toolbar to fill the file panel (persists across restarts). Starting in **`v2.6.7`**, local `.html` and `.htm` files preview **inline inside `Files`**—with live CSS, JS, assets, and links on Desktop, and static preview on OpenCode Web, while keeping **Open in browser**.
- **Media panel** (`v2.6.6` → `v2.6.7`). Scroll down to load up to 48 items per batch with lazy thumbnail loading; `v2.6.7` adds inline audio and video playback in the experimental **Media** tab (Linux audio is play/stop only).
- **Markdown export, model cards & MCP Sign out** (`v2.6.7`). Desktop and OpenCode Web support **Export → Markdown / JSON** and **Export session as Markdown** from the command palette (`/export` stays JSON); hovering or arrow-key highlighting a model shows a **model details card** (`Provider`, `Context`, capabilities); signed-in MCP servers add **`⋯ → Sign out`** with confirmation in `MCPs` and **Settings → Extensions → MCPs**.
- **Screen-reader mode & Unified search** (`v2.6.7`). Configure **Settings → Appearance → Screen reader** (`Auto` default, `On`, `Off`) for native browse mode and thinking/stopping cues, and opt into **Settings → Experimental → Unified search** to search sessions, commands, and projects together.

---

## 2. Built-in Browser: Shared Sign-ins + the Agent Operates Web Pages Directly

OpenCode Desktop has had a built-in browser since `v2.4.0`. Since `v2.6.0`, it runs in a **standalone sandboxed engine** (with H.264, AAC, and HEVC playback supported on all three platforms, macOS, Windows, and Linux) and no longer depends on the Chromium embedded in Electron. Its best part isn't "being able to open web pages", it's that it connects **your sign-ins** to **the AI's hands**.

::: info 🤔 What is a "persistent shared profile"?
An ordinary automation script (such as a default Playwright launch) opens a blank incognito window every time, so every site makes you scan a QR code, enter a password, and pass two-factor verification all over again.

Under the hood, the OpenCode Desktop built-in browser maintains one persistent profile shared across the entire app (on the desktop it always lives in the `browser-profile` directory under the app data directory):
- **Shared across sessions**: sign in to GitHub, Jira, or your company's internal admin site in session A, and the links you open in session B are still signed in.
- **Survives restarts**: close Desktop and open it again, and your cookies and extensions are still there; the browser tabs each session had open last time are restored too.
- **Old sign-ins migrate automatically**: when you upgrade from `v2.5.1`, once the browser engine is ready for the first time and the new profile is still empty, OpenCode silently imports the cookies from the old Electron-based OpenCode. This step is lazy: it doesn't run at startup, and it never launches the browser engine just to perform the migration.
- **Independent of the system browser**: clearing browsing data inside OpenCode never touches anything in your existing Chrome / Edge / Safari.
:::

### Follow Along, Step 1: Open the Built-in Browser and Import Sign-ins & Browsing History

**Why**  
Bring your everyday browser's sign-ins and history in first, and from then on, whether you click a link in the conversation or ask the AI to check an admin page for you, there's no need to sign in over and over.

**How**

1. In any session, press <kbd>Ctrl</kbd>+<kbd>Cmd</kbd>+<kbd>B</kbd> (macOS) or <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>B</kbd> (Windows / Linux), or click the `+` button on the right-side panel tab strip and choose **Browser**.
2. The first time you open the built-in browser, the new tab page shows a prompt, **Bring your sign-ins and history from…**. Click **Import** to import from your most recently active browser in one click, click **Choose sites to import** to hand-pick, or click **Not now** to skip it for now.
3. If you skipped it then, press <kbd>Cmd</kbd>+<kbd>,</kbd> (<kbd>Ctrl</kbd>+<kbd>,</kbd> on Windows / Linux) at any time to open Settings, go to the **Browser** page, and in the **Import from another browser** area click **Import** to the right of the browser you want.

```text
Settings › Browser
├── Import from another browser     ← Auto-detects installed browsers and multiple profiles
│   ├── Google Chrome (Profile 1)   [ Import ]
│   ├── Microsoft Edge              [ Import ]
│   └── Safari / Firefox / Arc ...  [ Import ]
├── Extensions                      ← Manage and install browser extensions
├── Sound
│   ├── Mute pages the agent opens   (Pages opened by the agent are muted by default)
│   └── Mute tabs you can't see       (Tabs you can't see keep playing, just silently)
└── Advanced ▸                      ← Expand the advanced options
    ├── Share sign-ins with remote servers  (Off by default; enable only for trusted remote servers)
    ├── Open browser automatically          (Shows automatically when the agent opens a page)
    ├── Import cookie file                  (Supports cookies.txt or JSON)
    ├── Site permissions                    (Manage camera/microphone/location/notification/clipboard permissions)
    └── Browser data                        (View the cookie count / Clear browsing data)
```

In the import dialog that pops up, you can fine-tune three things:
- **From**: if Chrome has a "Work" profile and a "Personal" profile, you can import only the work one.
- **Include**: check **Sign-ins** and/or **Browsing history**.
- **Sites**: choose **All sites**, or switch to **Only sites I choose** and use the search box to import only the few sites you're comfortable letting the AI work on, such as `github.com` or your company's intranet domain.

**Which browsers are supported?** (checked directly against the `v2.6.3` source list, 15 in total)

| Operating system | Browsers supported for automatic detection and import |
| --- | --- |
| **macOS** | Google Chrome, Microsoft Edge, Safari, Firefox, Arc, Brave, Dia, Comet, Vivaldi, Opera, Chromium, Helium, Zen, LibreWolf, Floorp |
| **Windows** | Google Chrome, Microsoft Edge, Firefox, Brave, Arc, Vivaldi, Opera, Chromium, Helium, Zen, LibreWolf, Floorp |
| **Linux** | Google Chrome, Microsoft Edge, Firefox (including the Snap build), Brave, Vivaldi, Opera, Chromium, Helium, Zen, LibreWolf, Floorp |

If your browser isn't on the list, or you only want to import a single site's cookies, exported from an extension or Playwright, expand **Settings › Browser › Advanced** and use **Import cookie file** to import a `cookies.txt` or JSON file.

**You should see**: once the import completes, the row for that browser shows "Imported sign-ins and history from Google Chrome" (or "Imported sign-ins from …" if you checked sign-ins only; when importing from a cookie file, it shows the exact number of cookies, such as "Imported 42 cookies").

::: warning ⚠️ Three permission reminders by OS (a must-read to avoid the traps)
1. **Importing Chrome / Edge / Arc and other Chromium-family browsers on macOS**: the system pops up a Keychain password confirmation dialog. **Click "Allow", not "Always Allow"**, to prevent other apps from silently reading your browser's encryption key as well.
2. **Importing Safari on macOS**: macOS protects Safari's data directory, so you first need to turn on the switch for OpenCode under "System Settings › Privacy & Security › Full Disk Access".
3. **Importing Chrome / Edge on Windows**: on Windows, Chromium takes an exclusive lock on the cookie database while it's running. If you see `Quit Chrome and try again`, completely quit that browser first (including the tray icon), then click import once more.
:::

### Follow Along, Step 2: Install Extensions for the Built-in Browser

**Why**  
Can't look up documentation without an ad blocker, React DevTools, a JSON formatter, or a password manager? The built-in browser lets you install Chromium extensions directly.

**How**

1. Go to **Settings › Browser › Extensions** and click add.
2. The dialog offers 3 ways to install:
    - **Paste a store link**: paste the link to the extension's page on the Chrome Web Store or Edge Add-ons.
    - **Copy from a local Chromium browser**: pick a Chrome / Edge / Brave profile from the drop-down and check the extensions you've already installed.
    - **Load from a local folder**: click **Load from folder** at the bottom to load the unpacked extension directory you're developing.
3. After you click add, OpenCode first shows a **permission and compatibility review page**: it lists clearly which sites the extension can access and whether it reads cookies/clipboard; where compatibility limits exist, they're explicitly marked (`Partly supported` or `Not supported`). Install it only after you've confirmed you trust it.

**You should see**: the extension appears in the **Extensions** list with its own enable toggle and delete button, and takes effect in the current session's built-in browser.

### Follow Along, Step 3: Let the Agent Read and Write Your Signed-in Pages Directly

**Why**  
When you open an OpenCode Desktop session, the desktop app automatically attaches to the current session and exposes to the AI the `browser` namespace tools provided by the `@opencode/plugin-browser` plugin (called through Code Mode) along with the built-in `browser` Skill. You no longer have to take screenshots, copy the DOM, or paste Network errors yourself.

**What can the agent actually do with the built-in browser?** (44 `browser.*` operations in `v2.6.3`)

| Capability group | Core tools (`browser.*`) | Typical real-world use |
| --- | --- | --- |
| **Tabs & local preview** | `tabs.open`, `tabs.list`, `tabs.focus`, `tabs.close` | Open a web URL, or pass a `path` to preview an HTML / document file from the workspace right in the desktop app |
| **Navigation & frames** | `navigate`, `back`, `forward`, `reload`, `stop`, `frames` | Jump between routes, switch iframes, refresh to verify hot-reload results |
| **Observation & screenshots** | `snapshot`, `find`, `evaluate`, `wait`, `screenshot` | Grab the page's structure tree and element `@ref`s, wait for async APIs to finish rendering, take screenshots to check the visual layout (background tabs can be captured too, including full-page screenshots with `fullPage: true`; on macOS, restore the minimized OpenCode window first) |
| **Page interaction** | `click`, `hover`, `drag`, `fill`, `fill_form`, `select`, `check`, `press`, `scroll`, `dialog` | Fill in forms, click buttons, check checkboxes, and handle `alert/confirm` dialogs to reproduce issues end to end |
| **File transfer** | `files.upload`, `files.drop`, `files.list`, `files.get` | Upload files from the server's local disk to a web page, or retrieve files the browser downloaded/exported (5 MiB limit per transfer) |
| **Diagnostics & debugging** | `console`, `network.list`, `network.get` | Pull console errors and failed HTTP request/response bodies directly, with no manual copying |
| **Performance & memory** | `trace.start/stop/analyze`, `cpu.start/stop/analyze`, `heap.snapshot/summary/query/object/compare` | Record rendering traces, capture CPU profiles, and compare heap snapshots to hunt for leaks |
| **Quality audits** | `lighthouse` | Run accessibility, SEO, and best-practice audits on a page in one go |

**Try a two-way collaboration for yourself**:

1. Say this to the AI directly in the conversation:

```text
Open http://localhost:5173 in the built-in browser, check whether the Console has any errors, and take a screenshot to see whether the above-the-fold layout is misaligned.
```

2. Once the built-in browser has opened the page, if you want to point at a specific button and have the AI change its style, press <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>C</kbd> (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>C</kbd> on Windows / Linux) to turn on **web element annotation mode** (called Comment on part of the browser page in the command palette).
3. Click the target button, type "Give this button a bit more spacing and switch the color to the primary color" in the comment box that pops up, and press Enter to add it to the session or send it straight away.

**You should see**: an annotation chip with a web icon appears above the input box. It carries not only your text but also the element's CSS selector and a live browser `@ref`, passing them all to the AI, so the AI can pinpoint that exact DOM node on the page.

<AdInArticle />

### Where Do Clicked Links Go? The Default Flipped in v2.6

This is the change that catches existing users off guard most easily:

| Action | Default result in `v2.6.4` |
| --- | --- |
| Plain click on a web link in the conversation | Opens in the **system default browser** (configurable via **Settings › Browser › Open links in**) |
| <kbd>Shift</kbd> + click | Opens in the **OpenCode built-in browser** |
| Right-click the link and choose **Open in OpenCode's browser** | Opens in the **OpenCode built-in browser** |
| Right-click the link and choose **Open link** or **Copy link** | Opens in the system browser / copies the link |
| `Ctrl` / `Cmd` / `Alt` + click, or middle-click | System default browser |
| Links opened by the agent or a plugin | Still go to the built-in browser |

Note: **Settings › Browser › Open links in** was removed in `v2.6.0`–`v2.6.3` and **restored in `v2.6.4`** (still defaulting to your system default browser). The built-in browser can only open web pages: Shift-click lands in the built-in browser only when you're on a session page (not Home or a narrow-window layout) and the browser engine is available.

### Built-in Browser Shortcuts

When the built-in browser panel has focus, these shortcuts follow Chrome's conventions:

| Action | macOS | Windows / Linux |
| --- | --- | --- |
| Open the built-in browser | `Ctrl+Cmd+B` | `Ctrl+Alt+B` |
| New browser tab | `Cmd+T` | `Ctrl+T` |
| Close the current browser tab | `Cmd+W` | `Ctrl+W` |
| Focus the address bar | `Cmd+L` | `Ctrl+L` |
| Refresh the page | `Cmd+R` or `F5` | `Ctrl+R` or `F5` |
| Hard refresh, ignoring the cache | `Cmd+Alt+R` | `Ctrl+F5` |
| Find in page / next / previous | `Cmd+F` / `Cmd+G` / `Cmd+Shift+G` | `Ctrl+F` / `Ctrl+G` (or `F3`) / `Ctrl+Shift+G` (or `Shift+F3`) |
| Pick a page element and annotate it | `Cmd+Shift+C` | `Ctrl+Shift+C` |
| Open a conversation link in the system default browser, just this once | `Shift+click the link` | `Shift+click the link` |

### Sound: Pages Opened by the Agent Are Muted by Default

Tabs that are playing audio show a **speaker badge** on the tab; click it to mute or unmute. The command palette also has three commands: **Mute all browser tabs**, **Unmute all browser tabs**, and **Go to the browser tab playing audio**.

**Settings › Browser › Sound** has two toggles:

- **Mute pages the agent opens**: pages the agent opens are muted by default; if you want to hear one, go to that tab and click the speaker.
- **Mute tabs you can't see**: tabs you can't see keep playing, just without sound.

::: warning 🔒 The 4 security guardrails of the built-in browser
1. **Remote servers don't get your sign-ins by default**: when you connect to a remote OpenCode Server, the built-in browser routes through a secure tunnel over **the remote server's network** (which is why you can open `localhost:8000` on the remote server right from the desktop without exposing a public port), but it uses sign-ins from an isolated partition and **sign-in sharing is off by default**. Only after you manually turn on **Share sign-ins with remote servers** under **Settings › Browser › Advanced** are cookies shared with the remote servers you trust.
2. **The browser runs in an OS-level sandbox**: the browser engine is a separate process and requires Chromium's system sandbox to be available (on Linux it probes for a user-namespace or setuid sandbox before launch; if neither is usable, Chromium aborts the launch outright instead of falling back to running without a sandbox). Agent key presses reject clipboard and native menu shortcuts, and in agent-driven tabs, writes to the clipboard by web pages are rejected too, preventing a page from tricking the agent into stealing your clipboard.
3. **Passkey protection**: the built-in browser on macOS and Linux doesn't support Passkey / security key sign-in, and any page request is rejected outright (use another sign-in method or import sign-ins from the system browser); Windows supports system Passkeys, but as soon as a tab is taken over by the agent it switches to reject mode permanently, at which point you can press `Ctrl+T` to open a clean tab and sign in yourself.
4. **Disable it completely at any time**: if your team or project doesn't need the agent to control a browser, add one line to `opencode.json` to turn it off globally, and Desktop stops downloading the browser engine too:

```jsonc
// opencode.json
{
  "plugins": ["-opencode.browser"] // Disable the built-in browser server-side plugin
}
```
:::

---

## 3. Persistent Synced Terminals: Uninterrupted by Restarts, Synced Across Clients

The most annoying thing about the built-in terminals in all kinds of IDEs and chat tools is that "one refresh, one restart, and the `dev server` running inside along with a screen full of error logs are all gone". Starting with `v2.2.4`, OpenCode introduced a brand-new persistent terminal architecture that solved this problem; `v2.6.0` then swapped the desktop terminal emulator for native **Ghostty-VT**.

::: info 🤔 Why are the terminals and logs still there after restarting OpenCode?
OpenCode hands terminal processes over to a separate lightweight daemon, `opencode-pty` (the `PersistentPty` service; runtime data is stored in `<state>/pty` by default), instead of tying them to any one frontend window:
1. **Bound to the session**: every terminal is created with the `sessionID` as its group (`group_id`), making it an asset of that session; only when you delete the entire session does OpenCode automatically clean up its terminals.
2. **Server restart handoff**: when you upgrade or restart the OpenCode Server, the daemon uses handoff tickets to keep the running shell processes in place, and after the client reconnects it automatically replays the previous scrollback using the `output_head` / `output_tail` offsets.
3. **Multi-client master/replica sync**: whether it's several Desktop windows or Desktop and the terminal TUI opening the same session at the same time, everyone subscribes to the same set of server events (`persistent-pty.added / updated / removed`); output syncs in real time, and whoever acts takes over control.
:::

### Follow Along: Use Persistent Terminals Well Inside a Session

**Step 1: Open and create persistent terminals**

**Why**  
Open a terminal directly in the session's right-side panel to run tests, start a local server, or watch logs, with no need to switch to iTerm / Windows Terminal.

**How**

- Press `` Ctrl+` `` (or type `/terminal` in the input box): show or hide the current session's terminal; if this session has never had a terminal, one is created for you automatically.
- Press <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>T</kbd> (or click the panel's `+` → **Terminal**): open another new terminal tab in the current session (for example, one running the frontend and one running the backend).
- When the focus is in the terminal, press <kbd>Cmd</kbd>+<kbd>W</kbd> (<kbd>Ctrl</kbd>+<kbd>W</kbd> on Windows / Linux) to close the current terminal tab.

**You should see**: an interactive terminal rendered by Ghostty-VT appears in the panel, with its startup directory automatically set to the current session's project directory or worktree. Since `v2.6.3`, persistent terminals opened from Desktop use the `shell` you configured instead of always falling back to `$SHELL`.

**Step 2: Custom renaming (restarts won't overwrite it either)**

**Why**  
After you open three or four terminals, all called `Terminal 1`, `Terminal 2`, and so on, there's no telling which one is running the database and which one is running the build.

**How**

1. **Double-click** the title text of the terminal tab, or **right-click** the tab and choose rename.
2. Type a clear name (for example `web-dev` or `pytest-watch`) and press Enter to save; to change back to the title the shell reports on its own, just clear the input box and press Enter, or press `Esc` to abandon the change.

**You should see**: the tab title changes to the name you gave it. Because OpenCode stores the user-defined `user_title` separately from the process title the shell reports dynamically, inside the daemon, the name you gave it stays firmly in place whether you change directories, run new commands, or even restart the server.

**Step 3: Cross-client sync + drag-select terminal output and Quote it straight to the AI**

**How**

1. Run a failing test command in the Desktop terminal.
2. **Drag-select the error stack trace** in the terminal with the mouse; a quote action bar pops up. Click **Quote** and write a short comment.
3. If you also have this session open in the TUI on the command line at the same time, switch to the terminal panel and you'll see **exactly the same live output and scrollback**.

**You should see**: the selected error snippet is attached above the input box as a quote chip; send it as is and the AI can fix the code by following the error.

::: tip 💡 The terminal can be tuned to your own habits too
**Settings › General › Terminal placement** decides whether the terminal opens on the side or at the bottom. **Settings › General › Use Option as Meta in the terminal** (macOS) makes the Option key act as Meta, handy for word-level shortcuts in the shell. With **Settings › Shortcuts › Terminal leader key** turned on, shortcuts pass straight through to the terminal; to use an OpenCode shortcut, press the Leader key first. On Windows you can also turn on command marks (Mark commands) to jump between commands in the terminal.
:::

---

## 4. High-Frequency Desktop Interaction Tricks (8 Speed Boosts)

After the desktop app replaced its foundation in `v2.6`, its interaction habits largely carried over, with a few new additions. Master the 8 tricks below and you can go through daily work almost without touching the mouse.

### 4.1 Pop-out Settings Window & Live Cross-Window Sync

To tweak settings and watch the effect at the same time, pop the settings page out into a standalone window:

| Action | macOS | Windows / Linux | Effect |
| --- | --- | --- | --- |
| Open Settings in the current window | `Cmd+,` | `Ctrl+,` | Opens Settings inside the current main window |
| Pop out the Settings window | `Cmd+Shift+,` | `Ctrl+Shift+,` | Pops the current settings page out into a standalone `980×720` window |

There is only one pop-out Settings window globally: pressing the shortcut repeatedly doesn't open more and more of them; it simply focuses the existing window and jumps to the corresponding settings page. Change the theme, adjust fonts, or remap shortcuts in the Settings window, and every other open window syncs instantly; dragging it onto a second monitor and tuning your color scheme against it is the handiest way to work.

### 4.2 Themes: 47 Built-in + Custom Theme JSON

Under **Settings › Appearance › Theme**, click the theme picker:

- **A 5-color swatch shows you the palette at a glance**: each theme has a 5-segment color strip in front of it, representing the sidebar, the main stage, floating cards, the primary color, and the accent color.
- **Search + live preview**: type to filter by name; hover with the mouse or highlight an item with the arrow keys, and the whole window previews the new palette live. Press `Enter` if you're happy with it, or `Esc` to revert if not.
- **47 built-in themes**: the default theme is called OpenCode (id `oc-2`); the other 46 are arranged alphabetically, and each comes in a light and a dark version.
- **Custom themes (`v2.6.3`)**: put a theme JSON file into `~/.config/opencode/themes/` (or `$OPENCODE_CONFIG_DIR/themes/`), or into the current project's `.opencode/themes/`, and it shows up in the theme list. The file contains `name` and two sets of color tokens, `light` / `dark`; tokens you leave out inherit from the default theme, and when ids collide, a project theme overrides a user theme.

The three fonts can be set separately as well: the interface font (Inter by default), the code font (OpenMono by default), and the terminal font (OpenMono by default). On the same page, **Renderer** lets you choose `Automatic`, `GPU`, or `CPU` rendering.

### 4.3 Home, Server-Wide Session Search, and Deep Links

Once sessions pile up, scrolling through the list to find "that conversation where I fixed the payment callback last week" is a slog:

1. Press <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd> (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd> on Windows / Linux) to open session search; if you're already on Home, just press <kbd>Cmd</kbd>+<kbd>F</kbd> / <kbd>Ctrl</kbd>+<kbd>F</kbd> to focus the search box in Home.
2. Type a title keyword: the Home list itself shows at most 64 entries, and when it can't find an older session it asks the server instead (fetching up to 50 active and 50 archived per directory), which is why sessions from a few weeks ago can still be found.
3. The search box filters by the currently selected project and its worktree directories; click a different project on the left of Home and the search scope switches along with it.

::: tip 🚀 Two tricks for jumping straight across servers
1. **Paste a Session ID directly**: paste a session ID (such as `ses_...`) into the search box, and OpenCode queries the server for that ID; if it's found, it's ranked at the very top of the results, and it works across projects and across servers.
2. **Use `opencode://` deep links as bookmarks or to send to colleagues**: Desktop registers 3 kinds of deep-link protocols (apps on the `dev` channel use `opencode-rune://`):
    - `opencode://session/<sessionID>`: jump straight to the specified session (it looks on the local server first, then on the other connected servers)
    - `opencode://open-project?directory=/path/to/project`: opens the specified directory as a project after a confirmation dialog
    - `opencode://new-session?directory=/path/to/project&prompt=...`: opens the directory and creates a new session, filling the preset prompt into the input box (it isn't sent automatically; it waits for you to check it)
:::

### 4.4 Keyboard-Fast Answers in the Question UI

When the agent throws one or more clarifying questions at you before getting to work (single-choice, multiple-choice, or free-form), the input box turns straight into an answer panel, and you can finish answering in seconds without taking your hands off the keyboard. Since `v2.6.1` it is the only question interface, and Settings no longer has a switch to go back to the old version.

| Key | Effect |
| --- | --- |
| Number keys <kbd>1</kbd> to <kbd>9</kbd> | **Single-choice questions**: select and jump straight to the next question (the last question submits directly); **multiple-choice questions**: toggle that option on or off; pressing the number equal to the option count + 1 (or pressing <kbd>↓</kbd> on the last item) drops you into the custom-answer input box |
| <kbd>↑</kbd> / <kbd>↓</kbd> | Move the option highlight up / down |
| <kbd>Space</kbd> | Check / uncheck the currently highlighted option |
| Type any character | If the question allows a custom answer, focus jumps to the custom text box automatically so you can start writing |
| <kbd>Enter</kbd> or <kbd>Cmd+Enter</kbd> / <kbd>Ctrl+Enter</kbd> | Go to the next question, or submit all answers on the last question |
| <kbd>Cmd+[</kbd> (macOS) / <kbd>Alt+←</kbd> (Win/Linux) | Go back to the previous question to change your answer |
| <kbd>Esc</kbd> | Inside the custom input box: leave the input box; otherwise cancel this question |

Three more details:

- **800ms mistype guard**: for the first 800 milliseconds after a question pops up, the submit keys (`Enter`, `Cmd/Ctrl+Enter`, and the number-key direct submit for single-choice questions) don't work, unless you've already moved the highlight in the panel or clicked it. It stops you from firing off a keystroke as an answer while you're in the middle of typing.
- **Question text supports Markdown rendering**: code blocks, lists, and bold text are all laid out cleanly.
- **Automatic validation before submitting**: before submitting on the last question, every question is checked, and if any question was missed, you're automatically taken back to it.

### 4.5 Tabs: Layered Close, Tear Off into a Window, Recover, and Undo

With lots of tabs open, the easiest mistake is hitting `Cmd+W` (you only meant to close the file preview on the right, and ended up closing the entire session). OpenCode Desktop built a **layered close design** for exactly this:

```text
Press Cmd+W (Win/Linux: Ctrl+W)
├── The right-side panel (File / Diff / Browser / Terminal) currently has an open tab
│   └── Close the active "panel tab" on the right first (the session itself is unaffected)
└── The right-side panel has no tab left to close
    └── Close the current "session tab"

Regardless of whether a panel is open, to close the entire session tab in one step:
└── Press Cmd+Alt+W (Win/Linux: Ctrl+Alt+W)
```

There are several ways back when you close the wrong thing, and `v2.6` also added "tear off into a window" for tabs:

| What you want to do | How | How long it's kept |
| --- | --- | --- |
| Restore a tab you just closed | `Cmd+Shift+T` / `Ctrl+Shift+T`; it goes back to its original position | Close records for session tabs are persisted; draft tabs with content (attachments included) are kept for **7 days** |
| Pick from a pile of closed tabs | **Search recently closed**: `Ctrl+H` (unbound on macOS; search for it in the command palette), lists up to 10 | Same as above |
| Undo a closed window | Click **Undo** on the banner shown after the window closes | The banner stays visible for **8 seconds** |
| Recover a window closed earlier | Search **Reopen closed window** in the command palette | The most recent **10** windows are kept (including tabs, panels, and unsent drafts), valid for **7 days** |
| Turn a tab into a standalone window | In Tabs mode, drag the tab off the tab strip | You can drag even when only one tab is left in the window, as long as another window is open |
| Move a tab to another window | Drag it onto that window's tab strip and release | It merges straight into the other tab strip |

Want to clean up in bulk? **Right-click** a **session tab** or a **right-side panel tab**: **Close tab**, **Close other tabs**, **Close tabs to the right / below**.

Here is the most frequently used set of Desktop shortcuts as a cheat sheet (`v2.6.3` defaults); keep it at hand for quick lookup:

| Category | Function | macOS | Windows / Linux |
| --- | --- | --- | --- |
| **Global panels** | Command palette | `Cmd+K` or `Cmd+Shift+P` | `Ctrl+K` or `Ctrl+Shift+P` |
| **Global panels** | Open Settings / pop out the Settings window | `Cmd+,` / `Cmd+Shift+,` | `Ctrl+,` / `Ctrl+Shift+,` |
| **Global panels** | Open Home | `Cmd+B` | `Alt+Home` |
| **Global panels** | Show / hide the sidebar (in the Side tabs or Sidebar layout) | `Cmd+Shift+B` | `Ctrl+Shift+B` |
| **Global panels** | Toggle the right-side Review panel | `Cmd+Alt+B` or `Cmd+Shift+R` | `Ctrl+Shift+R` |
| **Global panels** | Toggle the bottom panel | `Cmd+J` | `Ctrl+J` |
| **Tab actions** | New session tab | `Cmd+T` or `Cmd+N` | `Ctrl+T` or `Ctrl+N` |
| **Tab actions** | Close the current tab (panel tab first) | `Cmd+W` | `Ctrl+W` |
| **Tab actions** | Close the entire session tab directly | `Cmd+Alt+W` | `Ctrl+Alt+W` |
| **Tab actions** | Restore the most recently closed tab | `Cmd+Shift+T` | `Ctrl+Shift+T` |
| **Tab actions** | Search recently closed tabs | Not bound | `Ctrl+H` |
| **Tab actions** | Switch to the previous / next tab | `Cmd+Alt+←` / `Cmd+Alt+→` (also `Cmd+Shift+[` / `]`, `Ctrl+Shift+Tab` / `Ctrl+Tab`) | `Ctrl+Shift+Tab` / `Ctrl+Tab` (also `Ctrl+Alt+←` / `→`) |
| **Tab actions** | Switch to the previous / next session | `Alt+↑` / `Alt+↓` | `Alt+↑` / `Alt+↓` |
| **Tab actions** | Jump straight to tabs 1–9 | `Cmd+1` to `Cmd+9` | `Ctrl+1` to `Ctrl+9` |
| **Search & jump** | Session search | `Cmd+Shift+F` | `Ctrl+Shift+F` |
| **Search & jump** | Jump to message | `Cmd+Alt+G` | `Ctrl+Alt+G` |
| **Search & jump** | Quick-open a project file | `Cmd+P` | `Ctrl+P` |
| **Input & environment** | Pick project / pick worktree location / pick branch | `Cmd+Shift+O` / `Cmd+Alt+O` / `Cmd+Alt+B` | `Ctrl+Shift+O` / `Ctrl+Alt+O` / `Ctrl+Alt+B` |
| **Input & environment** | Toggle shell command mode | `Cmd+Shift+X` | `Ctrl+Shift+X` |
| **Input & environment** | Voice dictation | `Cmd+Shift+M` | `Ctrl+Shift+M` |
| **Input & environment** | Focus the input box / stop | `Ctrl+L` / `Esc` (`Ctrl+G` also works on macOS) | `Ctrl+L` / `Esc` |
| **Terminal** | Toggle terminal / new terminal | `` Ctrl+` `` / `Ctrl+Alt+T` | `` Ctrl+` `` / `Ctrl+Alt+T` |

> 💡 Starting in `v2.6.3`, turn on **Record keys** under **Settings › Shortcuts** and press a key combination to look up its command. `v2.6.5` also added **File › Quit** and `Ctrl+Q` on Linux.

**How can I use Enter for a new line?**

In the Desktop prompt box, `Enter` sends the prompt and `Shift+Enter` inserts a new line by default. Starting in `v2.6.5`, you can rebind five actions under **Settings › Shortcuts › Prompt**. These cover sending, switching between steering and queuing, queuing first, sending without scrolling to the bottom, and inserting a new line.

1. Click the shortcut next to **Send prompt**, then press `Cmd+Enter` on macOS or `Ctrl+Enter` on Windows or Linux.
2. By default, **Send the other way (steer or queue)** already uses that combination. When the conflict appears, choose **Replace** to assign it to **Send prompt**.
3. Click the shortcut next to **Insert newline** and press `Enter`.
4. Return to the prompt box, type a line, and press `Enter`. The cursor should move to the next line. Use your new key combination to send the finished prompt.

### 4.6 Hex Voice Dictation: Hold to Speak, Release to Get Text

When you can't be bothered to type a long prompt, you can simply say it:

1. Make sure Hex is installed on this machine (a local voice dictation app; transcription is done locally).
2. Press <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>M</kbd> (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>M</kbd> on Windows / Linux) to start dictating, and press it again to finish; or hold it down for more than 0.3 seconds and release to stop.
3. During dictation, the recognized text is displayed live above the input box; when you finish, it lands in the input box at the cursor position, where you can keep editing it.

**You should see**: a microphone button appears in the input box toolbar with a stop button beside it; press `Esc` to discard this dictation. Without Hex installed, the microphone button isn't shown and the shortcut does nothing; on Windows, if Hex is installed but not running, pressing the shortcut launches it automatically.

### 4.7 Context Panel: See Exactly What's Taking Up Your Context

`v2.6.0` rebuilt the **Context** panel. Click the usage ring to the right of the session title to open it:

- **Map**: draws the composition of the current context window to scale; click a block to view only that part.
- **Growth strip**: switch between "Added over time", "Cumulative growth", and "Cache hit rate", with the auto-compaction trigger points marked on it.
- **Ledger**: lists token counts item by item for the system prompt, tool schemas, AGENTS.md, Skills, messages, thinking, images, subagents, and more.
- **Raw**: view, message by message, what is actually sent to the model; **Export session JSON** exports the entire session as JSON.

To understand how these numbers relate to the compaction thresholds, see [5.20 Context Compaction](/en/5-advanced/20-compaction).

### 4.8 Quote Popup Direct Send

You're halfway through writing a long prompt when you suddenly notice that a sentence in the AI's last reply is logically off, or there are two lines of code in a diff you want changed right away, but you don't want to clear the half-written draft in your input box?

1. Select a piece of text in an AI reply, a code diff, the file viewer, or a persistent terminal, and click **Quote** or **Add comment**.
2. Click the quote chip generated above the input box, and a compact comment editor pops up (`@filename` references to other files work here too):
    - Press <kbd>Enter</kbd>: only saves the comment onto the chip, to be sent later together with the main input box draft.
    - Press <kbd>Cmd</kbd>+<kbd>Enter</kbd> (<kbd>Ctrl</kbd>+<kbd>Enter</kbd> on Windows / Linux): **sends this one quoted comment immediately, on its own**, while the draft in the main input box, other attachments, and other quotes all stay exactly as they were.

---

## 5. Managing Projects & Worktrees

Many readers wonder: what's the difference between **Projects** and **Worktrees**? Each manages one layer, and they work especially well together.

### 1. Closing a Project: Takes All Its Tabs Down with It

Open the menu on a project row on the left of Home and you'll see **New session**, **Import session**, **Edit project**, **Reveal in…**, **Clear notifications**, and **Close**. The most useful is **Close**:

1. After you click **Close**, OpenCode **finds and closes every open tab that belongs to that project in the same operation** (including sessions in each of its Git worktree directories), and then collapses the project in the list.
2. This "close" **neither deletes the code files on disk nor deletes past sessions**. The project merely moves back into the collapsed **Other projects** section of **Settings › Projects**; open it again whenever you need it.

### 2. Settings › Worktrees: Inspect and Safely Clean Up Git Worktrees

If you often open several branches in parallel and let the AI do the work (see [5.25 Git Worktree](/en/5-advanced/25-git-worktree) for details), temporary worktree directories will pile up on your disk over time. Open **Settings › Worktrees** for a one-stop cleanup:

- **Global view**: filter by project to see every Git worktree created by OpenCode, with each row showing the **number of linked sessions** and the **last active time**.
- **Bulk cleanup**: besides deleting them one by one, you can also click **Delete worktrees without sessions** or **Delete all worktrees** to do it in one go.
- **Built-in foolproofing checks**: during a bulk delete each one is checked, and any worktree that is **active**, **still linked to sessions**, or **has uncommitted / unmerged changes** is skipped with a notice, so your hard work never gets deleted by mistake.

### 3. Where New Sessions Start

`v2.6` split the old, catch-all "default workspace target" into two settings under **Settings › General**:

| Setting | Options | Meaning |
| --- | --- | --- |
| **New sessions start in** | Current project / Default directory | Whether a new session lands in the current project or in the directory the server was started from |
| **Worktree** | Default worktree / Last used / New worktree | Whether a new session uses the project's main checkout directory, follows where that project's last session was, or spins up a separate new Git worktree each time |

---

## 6. The Desktop Plugin Ecosystem: Psychoscript GUI Plugins (Experimental)

You may not have expected this: the **built-in browser**, **persistent terminals**, **file viewer**, **code Diff review**, **Context panel**, **session Details**, and **app updater** covered in this lesson are all, in the `v2.6.3` Desktop source code, **18 built-in Psychoscript JS plugins** written against the same contract.

That means the desktop app's extensibility isn't a patch applied after the fact but a first-class part of the whole app's architecture. Since `v2.6.0`, third-party plugins can write UIs with the same contract too, available as an **experimental** feature:

| Point | Details |
| --- | --- |
| How to write one | In an npm package, add `"./gui-experimental": "./gui/plugin.toml"` to the `exports` map in `package.json`. The folder name `gui/` is an example. In a local directory without `exports`, place the manifest at the root. Version `v2.6.0` introduced `.js` support without a build step. Version `v2.6.4` added `.jsx`, `.ts`, `.tsx`, and nested SVG, HTML, CSS, and WGSL assets |
| Capabilities | Starts with 19 contribution points, 15+ named slots, and 43+ host services; `v2.6.4` adds 9 new UI nodes (including `ui.canvas`, `ui.chart`, and `ui.shader` for WGSL shaders and color filters), cross-plugin registries (`Contracts`), confined 64 MiB storage, and scoped command permissions |
| Installation & authorization | Install with `opencode plugin add`; third-party plugins are denied all privileged capabilities by default, and each one is approved individually after being declared under `capabilities` in the manifest; since `v2.6.6`, third-party experimental GUI plugins also run in OpenCode Web and against remote `opencode serve` servers in Desktop (isolated per server, with **Settings › Extensions › Plugins** filtered to the selected server) |
| Debugging | Non-headless debug builds watch local plugin directories by default. With a release build, run `opencode-desktop --live --plugin-dir ./plugins --plugin-hot` to reload local plugins on save. Open **View › Toggle Developer Tools** for the **Plugin Inspector** and an inline JS REPL |
| Compatibility | Old Electron / legacy GUI plugins must be rewritten before they work; import paths change from `@opencode/plugin/gui*` to `@opencode/plugin/gui-experimental/*`. The `server` and `tui` entry points are unaffected |

**Settings › Extensions** is still the place to manage everything in one spot: **MCPs** toggles and sign-ins, **Check for updates** and per-plugin **Update** for **Plugins**, and the **Skills** list.

`v2.6.3` also restored the **MCP Apps** toggle under **Settings › Experimental** (frontend support for `io.modelcontextprotocol/ui`, gated by the `mcp_apps` flag). To write your own plugins, continue with [5.12a Plugin Basics](/en/5-advanced/12a-plugins-basics) and [5.12b Advanced Plugins](/en/5-advanced/12b-plugins-advanced).

---

## Checkpoint ✅

> Work through these 5 items yourself, in order; if a step trips you up, go straight back to the matching section to review it.

- [ ] Open OpenCode Desktop, switch between Top tabs, Side tabs, and the Sidebar list under **Settings › Preferences**, and use `Cmd+B` / `Alt+Home` to get back to Home
- [ ] Open the built-in browser with `Ctrl+Cmd+B` (macOS) or `Ctrl+Alt+B` (Win/Linux) (the first time, wait for the engine to finish downloading), import sign-ins for at least 1 site from your everyday browser, and verify the sign-in is still there after restarting Desktop
- [ ] Ask the agent in the conversation to open a page in the built-in browser, pick a page element with `Cmd+Shift+C` / `Ctrl+Shift+C` and send it back to the session; then compare the difference between a plain click and a `Shift+click` on a web link
- [ ] Open a persistent terminal with `` Ctrl+` ``, double-click the tab to change it to a custom name, run a command in it, and drag-select some output to Quote into the input box
- [ ] Try each of these: pop out the Settings window with `Cmd+Shift+,` / `Ctrl+Shift+,`, live-preview a new theme with the arrow keys under **Appearance › Theme**, search once for an old session title with `Cmd+Shift+F` / `Ctrl+Shift+F`, and dictate once with `Cmd+Shift+M` / `Ctrl+Shift+M`

---

## Common Pitfalls & Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| The panel keeps downloading the first time you open the built-in browser | Since `v2.6` the browser engine no longer ships with the installer; the first use downloads about 134–186 MB | Just wait for the download to finish; if you're tight on data, do it at another time, or disable the `browser` plugin as described in "The 4 security guardrails of the built-in browser" above |
| Clicking a web link in the conversation jumps to the system browser | Since `v2.6` links open in the system browser by default | Hold `Shift` while clicking, right-click and choose **Open in OpenCode's browser**, or adjust **Settings › Browser › Open links in** in `v2.6.4+` |
| After upgrading, the Inbox layout or the old sidebar is gone | `v2.6.0` removed the old sidebar, the Inbox layout, and the old tab groups | Pick **Tabs** or **Sidebar** under **Settings › Preferences › Navigation** in `v2.6.4+` (use **List options** for project/status grouping); use Home to see all sessions |
| Variables like `OPENCODE_DISABLE_EMBEDDED_WEB_UI` in your launch scripts no longer work | These 6 variables (4 `OPENCODE_DESKTOP_*`, `OPENCODE_DISABLE_EMBEDDED_WEB_UI`, `OPENCODE_TEST_ONBOARDING`) were removed in `v2.6.0` | Use `OPENCODE_DISABLE_AUTOUPDATE` to turn off updates, and `OPENCODE_NO_LOCAL_SERVER` or `--no-local-server` to use remote servers only |
| After upgrading, sites in the built-in browser are all logged out | The Electron cookie migration is lazy: it only runs the first time the engine is ready and the new profile is empty, and if the system keychain refuses silent access, no dialog appears | Click **Import** once manually under **Settings › Browser** (the old OpenCode appears in the list) |
| Importing Safari sign-ins on macOS fails with `Access was denied` | macOS system protection covers Safari's cookie directory | Enable OpenCode under "System Settings › Privacy & Security › Full Disk Access", restart, and import again |
| Importing Chrome / Edge on Windows fails and asks you to quit the browser first | Chromium holds an exclusive lock on the cookie database while running on Windows | Fully quit Chrome/Edge (including the tray process in the bottom-right corner), then click Import again |
| After connecting to a remote OpenCode Server, sites in the built-in browser are all logged out | By design for safety: pages on remote servers use an isolated partition, and sign-in sharing is off by default | Only for servers you fully trust, turn on **Share sign-ins with remote servers** under **Settings › Browser › Advanced** |
| Can't sign in with a Passkey / security key in the built-in browser | macOS / Linux reject Passkeys outright; on Windows, Passkeys are permanently disabled as soon as a tab is taken over by the agent | On Windows, press `Ctrl+T` to open a clean tab and sign in; on macOS / Linux, use another sign-in method, or sign in with the system browser first and then import that site's sign-ins |
| Pages opened by the agent have no sound | Default setting: pages opened by the agent are muted | Click the speaker badge on that tab to unmute, or turn off the corresponding toggle under **Settings › Browser › Sound** |
| Pressing `Cmd+W` / `Ctrl+W` didn't close the session but closed the browser or Diff on the right instead | Layered design: when the right-side panel has tabs, `Cmd+W` closes the panel tab first | To close the whole session tab in one step, press `Cmd+Alt+W` (`Ctrl+Alt+W` on Win/Linux); if you closed something by mistake, press `Cmd+Shift+T` / `Ctrl+Shift+T` to restore it |
| Pressing `Cmd+Shift+B` does nothing | The default Top tabs layout has no left sidebar | First switch **Settings › Preferences › Layout** to Side or Sidebar |
| Pressing `Cmd+Shift+M` does nothing, and there's no microphone button | Hex isn't installed on this machine | Install Hex and try again; without Hex, the dictation feature is hidden entirely |
| Wanted to send just one comment from the quote popup, but pressing `Enter` only saved it without sending | In the comment editor popup, `Enter` saves the comment | Press `Cmd+Enter` (`Ctrl+Enter` on Win/Linux) to send that quote on its own while keeping the main input box draft |
| Deleting a worktree says it was skipped | The target worktree is active, still linked to sessions, or has uncommitted / unmerged changes | Switch out of that directory and deal with the uncommitted code before deleting, so you don't lose changes by accident |
| Easy to click "Always allow" instead of "Allow once" on Desktop permission prompts | Since `v2.6` the Desktop / Web split button makes "Always allow" the primary action and hides "Allow once" in the dropdown (upstream [#72109](https://github.com/anomalyco/opencode/issues/72109) and PR #73250 were still unmerged at `v2.7.0`) | Expand the chevron to pick **Allow once** on sensitive commands; if you slipped, audit with `opencode api permission.saved.list` and revoke with `opencode api delete /api/permission/saved/<psv_id>` (it overrides the `ask` you wrote in `opencode.json`); lock in least-privilege rules via `permissions` (see [5.5 Permissions](/en/5-advanced/05-permissions#audit-and-revoke-opencode-api-permission-saved)) |
| Linux Desktop shows `No compatible browser engine is available` | Distro packages (e.g., Arch / CachyOS) built from a fresh tag can temporarily outpace the stable engine feed revision (upstream [#74651](https://github.com/anomalyco/opencode/issues/74651)) | Add `"plugins": ["-opencode.browser"]` in `opencode.json` if you don't need the browser right now, or switch to the official release installer; see [Troubleshooting §8](/en/appendix/troubleshoot#desktop-browser-engine-mismatch) |

---

## Lesson Summary

You learned:

1. **v2.6 replaced the foundation**: Desktop and the embedded Web UI left Electron / SolidJS behind for a native Rust + Rune app that launches without Chromium and supports delta updates and in-place AppImage updates; system requirements rose to macOS 13.0+ / Windows 10 1803+ / Linux `glibc 2.31+`, the `beta` channel was retired, and 6 old environment variables were removed.
2. **Desktop and the TUI working in tandem**: both share the same backend, and Desktop, with its three-pane workbench, Tabs / Sidebar / Home navigation, and tabs that tear off into windows, is especially suited to multitasking and visual collaboration.
3. **The built-in browser, end to end**: a standalone sandboxed engine downloaded on demand, automatic migration of old Electron cookies, and shared sign-ins and extensions; the agent reads the console / network, operates pages, and runs Lighthouse through the 44 operations of `@opencode/plugin-browser`; links open in the system browser by default, and only `Shift+click` opens them in the built-in browser.
4. **Persistent synced terminals**: rendered natively by Ghostty-VT, bound to the session lifecycle by the `opencode-pty` daemon, surviving restarts with processes and scrollback intact, keeping custom names persistently, and syncing in real time to the TUI and other windows.
5. **8 high-frequency speed boosts**: the pop-out Settings window with cross-window sync, 47 themes and custom theme JSON, Home and server-wide session search, keyboard-fast answers to questions, tabs that tear off into windows plus recovery and undo, Hex voice dictation, the Context panel, and direct send from the quote popup.
6. **Projects and the plugin ecosystem**: closing a project takes all its linked tabs down with it, **Settings › Worktrees** handles safe cleanup, every built-in panel is a Psychoscript plugin, and third parties can extend the desktop app experimentally with `plugin.toml` + `.js`.

---

## Related Lessons

- [1.2 Installation: Done in 5 Minutes](/en/1-start/02-install) - Get and install OpenCode Desktop
- [2.2 Managing Sessions](/en/2-daily/02-sessions) - Archive, switch, roll back, and use background context compaction
- [2.3 Essential Keyboard Shortcuts](/en/2-daily/03-shortcuts) - Quick reference for TUI and everyday high-frequency shortcuts
- [3.5 Automations](/en/3-workflow/05-automations) - Inspect scheduled jobs in one place from the desktop Automations workbench
- [5.6a Theme System](/en/5-advanced/06a-themes) - Customize OpenCode colors and theme files further
- [5.12a Plugin Basics](/en/5-advanced/12a-plugins-basics) - Understand OpenCode plugin structure and extension development
- [5.20 Context Compaction](/en/5-advanced/20-compaction) - Understand where the auto-compaction trigger points in the Context panel come from
- [5.25 Git Worktree](/en/5-advanced/25-git-worktree) - Parallel multi-branch development and worktrees in depth
- [OpenCode v2.6 Release Notes](https://github.com/anomalyco/opencode/releases/tag/v2.6.0) / [OpenCode v2.5 Release Notes](https://github.com/anomalyco/opencode/releases/tag/v2.5.1) - The complete record of the desktop app's evolution from Electron to Rune

---

## Next Lesson Preview

> That's Stage 2 fully completed! Next we move on to Stage 3 with **[3.1 Plan vs Build: Planning & Execution](/en/3-workflow/01-plan-build)**.
>
> You'll learn:
> - When to have the AI plan in read-only mode (Plan) first, and when to let it loose on your code (Build)
> - How a single `Tab` key switches between "think it through first" and "get hands-on"
> - How to combine Desktop's Diff review and the built-in browser to break complex tasks down and land them solidly

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> This lesson uses OpenCode `v2.6.3` as a baseline. Links for later changes point to the corresponding release tags.

| Feature | File Path | Lines |
| --- | --- | --- |
| Rust / Rune rewrite, resource usage, smaller installer, and automatic migration from `v2.5.1` | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L119-L119) · [`#L233-L235`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L233-L235) | 119, 233-235 |
| System requirements, background browser engine download, environment variable removal, and the `beta` channel retirement | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L136-L142) | 136-142 |
| `v2.6.3`: Home returns, custom themes, experimental toggles restored, Record keys | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L9-L14) · [`#L40-L43`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L40-L43) · [`#L65`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L65-L65) | 9-14, 40-43, 65 |
| `v2.6.4` Sidebar, Hide, and the unified model picker | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L44-L48) | 44-48 |
| `v2.6.5` Prompt shortcuts, sidebar actions, and Quit on Linux | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.5/CHANGELOG.md#L46-L52) | 46-52 |
| `v2.6.5` Prompt defaults and shortcut conflict resolution | [`mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L353-L359) · [`conflicts.rs`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/desktop/features/settings/src/pages/shortcuts/conflicts.rs#L159-L194) | 353-359, 159-194 |
| `v2.6.5` Sidebar grouping and the project context menu | [`new_navigation.rs`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/desktop/features/settings/src/new_navigation.rs#L16-L57) · [`project_head.rs`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/desktop/apps/desktop/src/shell/view/sidebar/project_head.rs#L83-L103) | 16-57, 83-103 |
| `v2.6.5` Preview width for Markdown and HTML | [`markdown.rs`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/desktop/features/files/src/markdown.rs#L51-L85) | 51-85 |
| `v2.6.6` Remote GUI plugins, Media, and sidebar headers | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.6/CHANGELOG.md#L23-L25) | 23-25 |
| `v2.6.6` GUI plugin export and local hot reload | [`host.test.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/plugin/test/host.test.ts#L156-L178) · [`fast-builds.md`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/docs/fast-builds.md#L9-L17) | 156-178, 9-17 |
| `v2.6.6` Media pagination and on-demand thumbnail loading | [`init.js`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/plugins/media/init.js#L63-L76) · [`panel.js`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/plugins/media/panel.js#L238-L270) | 63-76, 238-270 |
| No Chromium at startup, Ghostty-VT, on-demand browser engine, `--plugin-hot` | [`packages/desktop/README.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/README.md#L33-L60) | 33-60 |
| Four-layer architecture and built-in Psychoscript plugins | [`packages/desktop/ARCHITECTURE.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/ARCHITECTURE.md#L5-L13) · [`#L50-L60`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/ARCHITECTURE.md#L50-L60) · [`#L81-L99`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/ARCHITECTURE.md#L81-L99) | 5-13, 50-60, 81-99 |
| macOS minimum version 13.0 (`LSMinimumSystemVersion`) | [`packages/desktop/.cargo/config.toml`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/.cargo/config.toml#L48-L53) | 48-53 |
| Linux build target `glibc 2.31` | [`packages/desktop/scripts/setup-linux-zig-cc.sh`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/scripts/setup-linux-zig-cc.sh#L2-L12) · [`packages/desktop/docs/releasing.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/docs/releasing.md#L40-L40) | 2-12, 40 |
| Windows 10 1803+ (AF_UNIX) | [`packages/desktop/crates/browser-pane/Cargo.toml`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/browser-pane/Cargo.toml#L56-L58) | 56-58 |
| `OPENCODE_DISABLE_AUTOUPDATE` | [`packages/desktop/features/updater/src/config.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/updater/src/config.rs#L102-L106) | 102-106 |
| `--no-local-server` / `OPENCODE_NO_LOCAL_SERVER` | [`packages/desktop/apps/desktop/src/workspace/servers/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/servers/mod.rs#L95-L112) | 95-112 |
| `--read-only` read-only window | [`packages/desktop/apps/desktop/src/app.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/app.rs#L492-L492) · [`packages/desktop/crates/opencode-i18n/locales/rune/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/rune/en.json#L318-L318) | 492, 318 |
| Release channels (`latest` / `dev` only), delta updates, in-place AppImage and `.tar.zst` updates | [`packages/desktop/docs/releasing.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/docs/releasing.md#L11-L16) · [`#L32-L40`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/docs/releasing.md#L32-L40) | 11-16, 32-40 |
| `ocpatch-v1` delta format | [`packages/desktop/crates/update-delta/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/update-delta/src/lib.rs#L1-L12) | 1-12 |
| Background on-demand browser engine download (Launch / Urgent / Update) | [`packages/desktop/crates/browser-pane/src/prefetch/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/browser-pane/src/prefetch/mod.rs#L1-L31) | 1-31 |
| Browser engine distribution and proprietary codecs (H.264 / HEVC) | [`packages/desktop/docs/releasing.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/docs/releasing.md#L52-L61) · [`#L78-L80`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/docs/releasing.md#L78-L80) | 52-61, 78-80 |
| Lazy one-time Electron cookie migration | [`packages/desktop/apps/desktop/src/surfaces/browser/cookie_migration.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/browser/cookie_migration.rs#L1-L15) · [`packages/desktop/crates/browser-pane/src/cookies/electron.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/browser-pane/src/cookies/electron.rs#L1-L25) | 1-15, 1-25 |
| Persistent browser profile (`browser-profile`) | [`packages/desktop/apps/browser-engine/src/profile.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/browser-engine/src/profile.rs#L1-L7) | 1-7 |
| Built-in browser tab persistence and restore at launch | [`packages/desktop/apps/desktop/src/surfaces/browser/persist.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/browser/persist.rs#L1-L7) | 1-7 |
| Page where the new-session start and Worktree options live | [`packages/desktop/features/settings/src/pages/general.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/general.rs#L119-L120) | 119-120 |
| Import source list for 15 browsers (Windows / macOS / Linux) | [`packages/desktop/crates/browser-pane/src/cookies/sources.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/browser-pane/src/cookies/sources.rs#L104-L156) · [`#L159-L196`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/browser-pane/src/cookies/sources.rs#L159-L196) · [`#L198-L226`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/browser-pane/src/cookies/sources.rs#L198-L226) | 104-156, 159-196, 198-226 |
| `Settings › Browser` page structure (Import / Extensions / Sound / Advanced) | [`packages/desktop/plugins/browser/settings.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/browser/settings.js#L137-L206) · [`#L251-L292`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/browser/settings.js#L251-L292) · [`#L323-L330`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/browser/settings.js#L323-L330) · [`#L428-L446`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/browser/settings.js#L428-L446) | 137-206, 251-292, 323-330, 428-446 |
| UI strings for import, extensions, mute, and failure notices | [`packages/desktop/plugins/browser/locales/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/browser/locales/en.json#L159-L176) · [`#L267-L315`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/browser/locales/en.json#L267-L315) | 159-176, 267-315 |
| Open browser, mute commands, and in-panel shortcuts | [`packages/desktop/plugins/browser/init.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/browser/init.js#L1665-L1745) · [`#L1748-L1834`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/browser/init.js#L1748-L1834) | 1665-1745, 1748-1834 |
| Link-opening policy (system browser / Shift opens in the built-in browser) | [`packages/desktop/apps/desktop/src/surfaces/browser/links.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/browser/links.rs#L26-L37) · [`#L93-L104`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/browser/links.rs#L93-L104) · [`#L179-L181`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/browser/links.rs#L179-L181) | 26-37, 93-104, 179-181 |
| Web link context menu (Open link / Open in OpenCode's browser / Copy link) | [`packages/desktop/apps/desktop/src/surfaces/files/reply.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/files/reply.rs#L651-L673) · [`packages/desktop/crates/opencode-i18n/locales/rune/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/rune/en.json#L319-L321) | 651-673, 319-321 |
| Agent Code Mode `browser.*` tool namespace registration | [`packages/plugin-browser/src/tools.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin-browser/src/tools.ts#L199-L226) | 199-226 |
| Definitions of the 44 `browser.*` operations | [`packages/plugin-browser/src/rpc.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin-browser/src/rpc.ts#L292-L680) | 292-680 |
| 5 MiB file transfer limit | [`packages/plugin-browser/src/files.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin-browser/src/files.ts#L42-L48) · [`#L167-L169`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin-browser/src/files.ts#L167-L169) | 42-48, 167-169 |
| Built-in browser plugin id (`opencode.browser`) | [`packages/plugin-browser/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin-browser/src/index.ts#L6-L13) | 6-13 |
| Passkey gate (rejected on macOS / Linux; rejected on Windows once the agent takes over) | [`packages/desktop/apps/browser-engine/src/passkeys.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/browser-engine/src/passkeys.rs#L1-L13) | 1-13 |
| Clipboard write gate | [`packages/desktop/apps/browser-engine/src/clipboard_gate.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/browser-engine/src/clipboard_gate.rs#L1-L26) | 1-26 |
| Chromium Linux system sandbox detection | [`packages/desktop/apps/browser-engine/src/linux_sandbox.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/browser-engine/src/linux_sandbox.rs#L1-L17) | 1-17 |
| Ghostty-VT terminal surface | [`packages/desktop/features/terminal-surface/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/terminal-surface/src/lib.rs#L1-L4) · [`rename.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/terminal-surface/src/rename.rs#L1-L9) | 1-4, 1-9 |
| Toggle / new terminal commands and shortcuts, `open_terminal` MCP tool | [`packages/desktop/plugins/terminal/init.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/terminal/init.js#L119-L183) | 119-183 |
| Persistent terminal creation, rename, and `handoff` | [`packages/core/src/persistent-pty/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/persistent-pty/index.ts#L225-L246) · [`#L282-L289`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/persistent-pty/index.ts#L282-L289) · [`#L351-L356`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/persistent-pty/index.ts#L351-L356) · [`daemon.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/persistent-pty/daemon.ts#L201-L201) | 225-246, 282-289, 351-356, 201 |
| Persistent terminal event definitions (`persistent-pty.added / updated / removed`) | [`packages/schema/src/persistent-pty.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/persistent-pty.ts#L70-L72) | 70-72 |
| TUI live sync subscription for persistent terminals | [`packages/tui/src/context/session-terminals.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/context/session-terminals.tsx#L57-L65) | 57-65 |
| Complete shortcut table | [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L185-L337) · [`#L486-L490`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L486-L490) · [`base.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/base.rs#L150-L175) | 185-337, 486-490, 150-175 |
| Navigation settings: Tabs / Sidebar, Top / Side, and defaults | [`packages/desktop/features/settings/src/new_navigation.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/new_navigation.rs#L16-L28) · [`packages/desktop/features/settings/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/lib.rs#L434-L439) | 16-28, 434-439 |
| Pinned / Recent sections of the Sidebar list | [`packages/desktop/apps/desktop/src/shell/navigation/list.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/navigation/list.rs#L443-L465) | 443-465 |
| Home: sessions by day, grouping by server, Settings / Automations entries | [`packages/desktop/apps/desktop/src/shell/view/home.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/home.rs#L18-L45) · [`home/servers.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/home/servers.rs#L9-L23) · [`home/projects.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/home/projects.rs#L70-L80) | 18-45, 9-23, 70-80 |
| Home / Search / Automations buttons in the title bar and sidebar | [`packages/desktop/apps/desktop/src/shell/view/titlebar.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/titlebar.rs#L136-L137) · [`#L200-L211`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/titlebar.rs#L200-L211) | 136-137, 200-211 |
| Tearing a tab off into a window | [`packages/desktop/apps/desktop/src/workspace/windows/tear.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/windows/tear.rs#L1-L12) · [`#L232-L234`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/windows/tear.rs#L232-L234) | 1-12, 232-234 |
| Closed-window retention (last 10, 7 days) and restore | [`packages/desktop/apps/desktop/src/workspace/windows/reopen.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/windows/reopen.rs#L1-L12) · [`#L36-L38`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/windows/reopen.rs#L36-L38) | 1-12, 36-38 |
| Closed draft tab retention `DRAFT_DAYS = 7` | [`packages/desktop/apps/desktop/src/shell/tabs/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/tabs/mod.rs#L325-L333) | 325-333 |
| Recently closed menu (up to 10 entries) | [`packages/desktop/apps/desktop/src/shell/tabs/recently_closed.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/tabs/recently_closed.rs#L1-L21) | 1-21 |
| Undo banner `SECS = 8.0` | [`packages/desktop/apps/desktop/src/session/composer/undo.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/session/composer/undo.rs#L1-L19) | 1-19 |
| Pop-out Settings window: singleton, default `980×720`, cross-window sync | [`packages/desktop/apps/desktop/src/workspace/windows/open.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/windows/open.rs#L495-L527) · [`placement.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/windows/placement.rs#L425-L434) · [`settings_sync.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/windows/settings_sync.rs#L37-L52) | 495-527, 425-434, 37-52 |
| 47 built-in themes, 5-segment swatch, search and live preview | [`packages/desktop/crates/opencode-ui/src/themes.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/themes.rs#L1-L22) · [`apps/desktop/assets/themes.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/assets/themes.json) · [`theme_swatch.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/theme_swatch.rs#L1-L23) · [`theme_picker.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/theme_picker.rs#L1-L3) | 1-22, whole file, 1-23, 1-3 |
| Discovery and loading of custom theme JSON (`themes` directory) | [`packages/desktop/apps/desktop/src/shell/appearance/custom_themes.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/appearance/custom_themes.rs#L1-L15) · [`#L320-L385`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/appearance/custom_themes.rs#L320-L385) | 1-15, 320-385 |
| Default fonts and renderer options | [`packages/desktop/features/settings/src/types.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/types.rs#L72-L79) · [`#L270-L300`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/types.rs#L270-L300) | 72-79, 270-300 |
| Home session search and direct jump from a pasted Session ID | [`packages/desktop/features/workspace-tools/src/home_search.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/workspace-tools/src/home_search.rs#L1-L27) | 1-27 |
| Server-side title search (50 per page) | [`packages/desktop/features/workspace-tools/src/remote_search.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/workspace-tools/src/remote_search.rs#L1-L22) | 1-22 |
| `opencode://` deep-link protocol | [`packages/desktop/apps/desktop/src/workspace/system/deep_links/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/system/deep_links/mod.rs#L1-L22) · [`parse.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/system/deep_links/parse.rs#L44-L64) | 1-22, 44-64 |
| Question panel: 800ms mistype guard, key classification, and validation | [`packages/desktop/crates/session-view/src/dock/question/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/session-view/src/dock/question/mod.rs#L24-L26) · [`#L440-L462`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/session-view/src/dock/question/mod.rs#L440-L462) · [`composer/inner.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/session-view/src/dock/question/composer/inner.rs#L345-L431) | 24-26, 440-462, 345-431 |
| Hex voice dictation | [`packages/desktop/features/dictation/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/dictation/src/lib.rs#L1-L20) | 1-20 |
| Context panel (Map / growth strip / Ledger / Raw / export) | [`packages/desktop/plugins/context/plugin.toml`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/context/plugin.toml#L1-L7) · [`init.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/context/init.js#L1-L3) | 1-7, 1-3 |
| Quote comment `Cmd/Ctrl+Enter` direct send | [`packages/desktop/features/annotations/src/quote/editor.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/annotations/src/quote/editor.rs#L125-L134) · [`packages/desktop/apps/desktop/src/session/inbox/send.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/session/inbox/send.rs#L609-L624) | 125-134, 609-624 |
| Closing a project and atomically closing all its linked tabs | [`packages/desktop/apps/desktop/src/workspace/projects.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/projects.rs#L383-L402) · [`packages/desktop/apps/desktop/src/shell/view/home/projects.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/home/projects.rs#L265-L281) | 383-402, 265-281 |
| Worktree inventory and bulk-delete safeguards | [`packages/desktop/features/settings/src/pages/worktrees.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/worktrees.rs#L1-L5) · [`worktrees/delete.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/worktrees/delete.rs#L1-L6) | 1-5, 1-6 |
| New-session start and Worktree options | [`packages/desktop/crates/opencode-i18n/locales/rune/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/rune/en.json#L500-L512) | 500-512 |
| `Settings › Extensions` extension management and plugin update checks | [`packages/desktop/features/settings/src/pages/extensions.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/extensions.rs#L1-L5) | 1-5 |
| Session Details popover and `Cmd+Shift+Y` | [`packages/desktop/plugins/details/init.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/details/init.js#L1-L7) · [`#L293-L298`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/details/init.js#L293-L298) | 1-7, 293-298 |
| Psychoscript plugin contract: 15 slots, 19 contribution points | [`packages/desktop/crates/opencode-plugin-spec/contract.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-plugin-spec/contract.json#L134-L150) · [`#L2654-L2673`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-plugin-spec/contract.json#L2654-L2673) · [`writing-a-plugin.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-plugin-spec/docs/writing-a-plugin.md#L1-L80) | 134-150, 2654-2673, 1-80 |
| `./gui-experimental` entry (Psychoscript manifest or legacy CJS package) | [`packages/plugin/src/host.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/host.ts#L30-L33) | 30-33 |
| Experimental toggles: MCP Apps | [`packages/desktop/features/settings/src/pages/experimental.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/experimental.rs#L119-L133) · [`packages/desktop/apps/desktop/src/session/meta/flags.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/session/meta/flags.rs#L584-L584) | 119-133, 584 |
| Tab context menu (close other / right / below tabs) | [`packages/desktop/features/session-menu/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/session-menu/src/lib.rs#L283-L297) | 283-297 |

**Key Constants**:
- `KEEP = 10`: maximum number of closed windows that can be restored
- `DRAFT_DAYS = 7`: number of days a draft tab with content can be restored
- `SECS = 8.0`: number of seconds the undo banner stays visible
- `MAX_THEME_FILE_BYTES = 512 * 1024`: maximum size of a single custom theme file
- `ELECTRON_PARTITION_DIR = "opencode-browser"`: partition name of the built-in browser in the old Electron-based version, used only to read old cookies

**Key Functions**:
- `no_local_server_override()`: determines whether `--no-local-server` or `OPENCODE_NO_LOCAL_SERVER` is in effect
- `read_electron_cookies_silent()`: reads the cookies of the old Electron-based OpenCode, read-only and silently
- `route_web_or_app_link()`: decides whether a link goes to the system browser or the built-in browser
- `close_project()`: batch-closes the open tabs of a project and all of its worktrees when the project is closed
- `open_settings_window()`: creates, focuses, or reuses the standalone pop-out Settings window

</details>
