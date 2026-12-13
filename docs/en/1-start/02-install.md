---
title: "Install OpenCode v2: Setup in 5 Minutes"
subtitle: "Install OpenCode v2 locally in one command"
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.2"
duration: "5 min"
practice: "5 min"
level: "Beginner"
description: "Learn to install OpenCode v2 in 5 minutes on macOS, Windows, and Linux using the official v2 script, @opencode/cli, Homebrew Tap, or OpenCode Desktop."
tags:
  - "Installation"
  - "macOS"
  - "Windows"
  - "Linux"
prerequisite:
  - "1.1 What is OpenCode"
---

# Install OpenCode v2: Setup in 5 Minutes

## 📝 Study Notes

Key takeaways from this lesson:

<img src="/images/1-start/install-notes.mini.webp"
     alt="Install OpenCode v2 in 5 Minutes - Study Notes"
     data-zoom-src="/images/1-start/install-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Run `opencode --version` in your terminal and see the version number

---

## Core Idea

Installing OpenCode takes just three steps:

1. Run the install command
2. Restart your terminal (so `PATH` changes take effect)
3. Verify the installation

---

## Follow Along
<AdInArticle />

OpenCode v2 offers three primary installation methods—pick whichever fits your environment:

- **macOS / Linux**: Use the official one-line install script or Homebrew
- **Windows**: Install `@opencode/cli` with `npm` / `pnpm` / `bun`, or run the official script in Git Bash
- **Prefer a GUI**: Download **OpenCode Desktop** directly

::: warning Watch Out for v1 vs. v2 Package Names
In OpenCode v2, the npm package name changed from legacy v1 `opencode-ai` to **`@opencode/cli`**, and the one-line install script URL moved to `https://opencode.ai/v2/install`. For fresh installs, use any of the v2 commands below—do not install the old `opencode-ai` package.
:::

### Option 1: Official Install Script (Recommended for macOS / Linux)

Copy the command below, paste it into your terminal, and press Enter:

```bash
curl -fsSL https://opencode.ai/v2/install | bash
```

::: details What You'll See (On Success)
```text
Installing opencode version: 2.5.1
■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■ 100%
Successfully added opencode to $PATH in ~/.zshrc

OpenCode includes free models, to start:

exec $SHELL   # Reload PATH (or open a new terminal)
cd <project>  # Open directory
opencode      # Run command

For more information visit https://opencode.ai/docs
```
:::

The script automatically detects your OS and CPU architecture (supporting x64 and arm64 on macOS, Linux, and Windows Git Bash), installs the binary to `~/.opencode/bin/opencode` (along with a compatibility shim named `opencode2`), and adds that directory to your shell configuration file (such as `~/.zshrc`, `~/.bashrc`, or `~/.config/fish/config.fish`).

::: tip Useful Install Script Options
- Install a specific version: `curl -fsSL https://opencode.ai/v2/install | bash -s -- --version 2.5.1`
- Skip modifying shell config files: `curl -fsSL https://opencode.ai/v2/install | bash -s -- --no-modify-path`
- Need a custom npm registry mirror (for example, in mainland China or behind a corporate proxy)? Set the `NPM_CONFIG_REGISTRY` environment variable before running the script—under the hood, it downloads the platform-specific binary package from the npm registry.
:::

---

### Option 2: Package Managers (Cross-Platform / Recommended for Windows)

If you already have Node.js, Bun, or Homebrew installed, you can install OpenCode v2 directly through your package manager (**package name: `@opencode/cli`**):

**npm / pnpm / bun / yarn (macOS / Linux / Windows):**

```bash
# npm (most universal across Windows / macOS / Linux)
npm install -g @opencode/cli@latest

# pnpm (explicitly allow the package's install script)
pnpm add -g --allow-build=@opencode/cli @opencode/cli@latest

# bun
bun install -g --trust @opencode/cli@latest

# yarn
yarn global add @opencode/cli@latest
```

**Homebrew (macOS / Linux):**

```bash
# Recommended: official tap, always tracks the latest v2 release
brew install anomalyco/tap/opencode-v2

# Or Homebrew Core (updates slightly slower)
brew install opencode
```

::: info Why Is the Homebrew Tap Formula Named `opencode-v2`?
To avoid conflicting with the legacy OpenCode 1.x formula (`anomalyco/tap/opencode`), OpenCode v2 ships in the official tap as `anomalyco/tap/opencode-v2` (the CLI command you run in your terminal is still `opencode`). It conflicts with Homebrew Core's `opencode` formula, so install only one of the two.
:::

---

### Notes for Windows Users

On Windows, the simplest approach is to open **PowerShell** or **Windows Terminal** and install `@opencode/cli` with `npm`, `pnpm`, or `bun`:

```powershell
npm install -g @opencode/cli@latest
```

If you have **Git for Windows** installed, you can also run the official one-line script directly in **Git Bash**:

```bash
curl -fsSL https://opencode.ai/v2/install | bash
```

::: tip Other Installation Methods (Docker / Nix / Arch / Scoop, etc.)
If you prefer installing via Docker, Nix, Arch Linux, mise, or Scoop, see [1.2a Alternative Installation Methods](/en/1-start/02a-install-alternatives). Keep in mind that some third-party community repositories lag behind official releases—run `opencode --version` afterward to verify you installed a `2.x` version.
:::

---

### Restart Your Terminal

**Why restart?**

After installing with the one-line script, your `PATH` environment variable is updated, but your current terminal window is still using the old configuration. Restarting loads the new `PATH` so it recognizes the `opencode` command.

**How to restart:**

1. Close your current terminal window (click the close button, or press `Cmd+Q` / `Alt+F4`)
2. Open a new terminal window

::: details Don't Want to Close the Window?
On macOS or Linux, you can reload your current shell in place:

```bash
exec $SHELL
```

Or source your shell profile manually:

```bash
# zsh
source ~/.zshrc

# bash
source ~/.bashrc
```

For beginners, opening a fresh terminal window is still the most reliable option.
:::

---

### Verify the Installation

Run:

```bash
opencode --version
```

**You should see:**

```text
2.5.1
```

The exact version number will climb as new releases ship—as long as it prints a `2.x.x` version, OpenCode v2 is installed successfully.

::: tip Still Seeing `1.x.x`?
That means legacy OpenCode v1 is installed on your machine (or an older binary appears earlier in your `PATH`). See [1.5 Updating & Upgrading OpenCode](/en/1-start/05-update) or the [OpenCode v1 to v2 Migration Guide](/en/appendix/migration) to switch smoothly to v2.
:::

---

## Checkpoint ✅

> Pass every item below before moving on

- [ ] Running `opencode --version` in your terminal prints a `2.x.x` version number
- [ ] No `command not found` error

---

## Running Into Issues?

If you hit a snag during installation (command not found, network timeout, permission errors, etc.), see [1.2b Installation Troubleshooting](/en/1-start/02b-install-troubleshoot).

---

## 🚀 Want to Try It Right Away? (Optional)

Once installed, you can launch OpenCode right away to try the built-in free models:

```bash
opencode
```

After startup, type `/models`, pick a free model with the `-free` suffix, and send any message to start chatting.

::: tip Tip
Free models require no account registration and no API key—great for getting a feel for OpenCode right away. See [1.4a Free Models](/en/1-start/04a-free-models) for details.
:::

---

## 🖥️ Desktop App (OpenCode Desktop, Optional)

If you prefer a graphical workbench, OpenCode v2 ships a redesigned **OpenCode Desktop** app (with a built-in browser, persistent terminals across restarts, multi-tab management, and a pop-out Settings window—sharing the exact same local or remote server as the terminal TUI).

### Download and Install

Visit the official download page at **[opencode.ai/download](https://opencode.ai/download)** to grab the latest Desktop installer:

| Platform | Official Installer |
| --- | --- |
| **macOS (Apple Silicon)** | `opencode-desktop-mac-arm64.dmg` |
| **macOS (Intel)** | `opencode-desktop-mac-x64.dmg` |
| **Windows (x64 / ARM64)** | `opencode-desktop-win-x64.exe` / `opencode-desktop-win-arm64.exe` |
| **Linux (x64 / ARM64)** | `.deb`, `.rpm`, or `.AppImage` |

**Install via Homebrew Cask (macOS):**

```bash
brew install --cask opencode-desktop
```

### Desktop vs. Terminal (TUI)

| Feature | Terminal (TUI) | Desktop App |
| --- | --- | --- |
| Interface | Command-line terminal | Graphical three-pane workbench |
| Built-in Browser | ❌ None | ✅ Import sign-ins/extensions; agents can drive pages directly |
| System Notifications | ✅ Supported (off by default) | ✅ Automatic alerts when tasks finish or need confirmation |
| Multi-Tab / Multi-Window | ✅ Session tab bar | ✅ Native tabs, pop-out Settings window, and multi-project switching |
| Setup Effort | Single command | Download and run your platform's installer |

::: tip Recommendation & Further Reading
We recommend installing both: use the terminal TUI for fast, keyboard-first coding and quick edits, and switch to Desktop when you want live webpage previews alongside long-running tasks. To get the most out of the built-in browser and persistent terminals, continue to [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app).
:::

In the terminal TUI, you can enable system notifications in `~/.config/opencode/cli.json` by setting `"attention": { "notifications": true }` (and optionally `"sound": true` for audio alerts). Both are off by default.

---

## Lesson Summary

You learned how to:

1. Install OpenCode v2 using the official v2 script (`https://opencode.ai/v2/install`) or a package manager (`@opencode/cli` / `anomalyco/tap/opencode-v2`)
2. Verify your installation with `opencode --version`
3. Download OpenCode Desktop and decide when to use Desktop vs. the terminal TUI

---

## Next Lesson Preview

> In the next lesson, we'll configure your network so OpenCode can connect to AI services reliably.
>
> **Note for users in China**: If you plan to use domestic models such as Zhipu GLM or DeepSeek, you can skip the network setup lesson and jump straight to "Connect Models".

::: tip Need Help?
Stuck during installation? [Join the community](/en/community) to connect with 2,000+ fellow learners and get real-time answers.
:::

---

## Appendix: Source Code References

<details>
<summary><strong>Click to expand source locations (verified against OpenCode v2.5.1)</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| Official v2 install script (downloads `@opencode/cli-<target>`, updates `PATH`, creates `opencode2` shim) | [`install`](https://github.com/anomalyco/opencode/blob/v2.5.1/install#L1-L543) | 1-543 |
| CLI package name `@opencode/cli` and binary entrypoints | [`packages/cli/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/package.json#L1-L15) | 1-15 |
| Homebrew Tap `opencode-v2` formula template | [`.github/release/render-homebrew.sh`](https://github.com/anomalyco/opencode/blob/v2.5.1/.github/release/render-homebrew.sh#L1-L47) | 1-47 |
| Official install commands and Desktop download entry | [`README.md`](https://github.com/anomalyco/opencode/blob/v2.5.1/README.md#L38-L73) | 38-73 |
| Desktop installer artifact naming across platforms | [`.github/release/publish-desktop.sh`](https://github.com/anomalyco/opencode/blob/v2.5.1/.github/release/publish-desktop.sh#L1-L15) | 1-15 |
| TUI `attention` system notifications and sound config schema | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L100-L112) | 100-112 |

</details>
