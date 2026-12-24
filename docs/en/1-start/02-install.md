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
Installing opencode version: 2.6.3
■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■ 100%
Successfully added opencode to $PATH in ~/.zshrc

OpenCode includes free models, to start:
```

At the end, the script prints three hints: `exec $SHELL` (reload `PATH`, or just open a new terminal), `cd` into your project directory, and run `opencode`, along with a link to the docs at `https://opencode.ai/docs`.
:::

The script auto-detects your OS and CPU architecture (x64 / arm64 on macOS, Linux, and Windows Git Bash), installs the executable to `~/.opencode/bin/opencode` (along with a compatibility command `opencode2`), and writes that directory to your shell config file (such as `~/.zshrc`, `~/.bashrc`, or `~/.config/fish/config.fish`). When you don't pass `--version`, the script reads the latest version number and package scope from `https://opencode.ai/update/api/latest/cli/npm`, then pulls the matching platform package `@opencode/cli-<target>` from the npm registry—so the default install is always the current latest release.

::: details Two Subtleties in Architecture Detection
- **Apple Silicon Mac**: even if your terminal is running under Rosetta and `uname -m` reports x86_64, the script switches over and installs the arm64 build
- **Windows ARM64**: Git Bash / MSYS2 identify themselves as x64 on ARM64 machines; the script detects this and installs the arm64 build instead
:::

::: tip Useful Install Script Options
- Install a specific version: `curl -fsSL https://opencode.ai/v2/install | bash -s -- --version 2.6.3`
- Skip modifying shell config files: `curl -fsSL https://opencode.ai/v2/install | bash -s -- --no-modify-path`
- Need a different npm mirror (for example, on mainland China networks)? Set the `NPM_CONFIG_REGISTRY` environment variable before running the command.
:::

---

### Why an Install Might Fail #1: Your CPU Is Too Old

OpenCode runs on Bun under the hood, which imposes a hard floor on x86-64 CPUs. Starting with `v2.6.3`, both the official install script and the npm package's `postinstall` step run this check up front and exit with an error right away if your CPU doesn't make the cut—rather than letting the install finish and crash later at launch.

| Your Machine | Minimum Requirement | Roughly Which CPU Generation |
| --- | --- | --- |
| Linux x86-64 | `SSE4.2` and `POPCNT` support | Intel Nehalem (first-generation Core i3/i5/i7), AMD Bulldozer or newer |
| Intel Mac | `SSE4.2` and `POPCNT`, plus `AVX` | Intel Sandy Bridge or newer |
| Windows x64 | Also needs `SSE4.2` and `POPCNT` (the script doesn't enforce this check) | Nehalem / Bulldozer or newer recommended |
| Apple Silicon, ARM64 Linux / Windows | No additional requirements | All supported |

::: warning What Older Machines Will See
On machines that don't meet the bar, the install fails outright and prints a message like this:

```text
This CPU is not supported: OpenCode needs an x86-64 CPU with SSE4.2 and POPCNT (Intel Nehalem, AMD Bulldozer or newer).
```

Before this check existed, such machines only failed at launch with an `Illegal instruction` error, which was much harder to diagnose. Older CPUs such as Core 2, Athlon II, and Phenom II have no usable build, and none is officially provided.
:::

**Check it yourself (optional)**:

```bash
# Linux: you should see sse4_2 and popcnt
grep -o -w -E 'sse4_2|popcnt|avx|avx2' /proc/cpuinfo | sort -u

# macOS: on Intel machines, check that these report 1
sysctl hw.optional.sse4_2 hw.optional.avx1_0 hw.optional.avx2_0
```

**What is `baseline`?** If an x64 CPU lacks `AVX2`, OpenCode falls back to the `baseline` build instead. This selection is automatic: both the install script and the npm package detect it on their own, so there's nothing you need to do.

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

<AdInArticle />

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
2.6.3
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

If you prefer a graphical workbench, OpenCode v2 offers a completely rebuilt **OpenCode Desktop** app. It's written in native Rust, bundles its own copy of the CLI, and shares the same local or remote server as the terminal TUI (built-in browser, persistent terminals across restarts, multi-tab support, and a pop-out Settings window).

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

### Desktop Minimum System Requirements

| Platform | Requirement | Notes |
| --- | --- | --- |
| **macOS** | 13.0 or later | Installers are available for both Apple Silicon and Intel |
| **Linux** | glibc 2.31 or later | The AppImage must be made executable with `chmod +x` before it will launch |
| **Windows** | Windows 10 / 11 | Installers are available for both x64 and ARM64 |

The Desktop app bundles its own copy of the CLI, so the CPU floor described above applies to Desktop as well.

### Desktop vs. Terminal (TUI)

| Feature | Terminal (TUI) | Desktop App |
| --- | --- | --- |
| Interface | Command-line terminal | Graphical three-pane workbench |
| Built-in Browser | ❌ None | ✅ Import sign-ins/extensions; agents can drive pages directly |
| System Notifications | ✅ Supported (off by default) | ✅ Automatic alerts when tasks finish or need confirmation |
| Multi-Tab / Multi-Window | ✅ Session tab bar | ✅ Native tabs, pop-out Settings window, and multi-project switching |
| Setup Effort | Single command | Download and run your platform's installer |

::: tip Recommendation & Further Reading
We recommend installing both: use the terminal TUI for fast, keyboard-first coding and quick file edits, and switch to Desktop when you want to preview a webpage while keeping an eye on a long-running task. To get the most out of the built-in browser and persistent terminals, continue to [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app). To learn how Desktop updates itself, see [1.5 Updating & Upgrading OpenCode](/en/1-start/05-update).
:::

In the terminal TUI, you can enable system notifications in `~/.config/opencode/cli.json` by setting `"attention": { "notifications": true }` (and optionally `"sound": true` for audio alerts). Both are off by default.

---

## Lesson Summary

You learned how to:

1. Install OpenCode v2 using the official v2 script (`https://opencode.ai/v2/install`) or a package manager (`@opencode/cli` / `anomalyco/tap/opencode-v2`)
2. Verify your installation with `opencode --version`
3. Know the CPU floor for x86-64 machines: `SSE4.2` + `POPCNT` (plus `AVX` on Intel Macs)—the install script fails outright when a CPU doesn't meet it
4. Know where to download OpenCode Desktop, its minimum system requirements, and when to use it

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
<summary><strong>Click to expand source locations (verified against OpenCode v2.6.3)</strong></summary>

> Baseline version: OpenCode `v2.6.3`

| Feature | File Path | Lines |
| --- | --- | --- |
| v2 install script: argument parsing (`--version`, `--binary`, `--no-modify-path`) | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L12-L68) | 12-68 |
| OS / architecture detection (Rosetta, Windows ARM64), musl and `baseline` (AVX2) detection | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L81-L163) | 81-163 |
| Minimum CPU instruction-set check (`SSE4.2` + `POPCNT` / `AVX`) and error exit | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L165-L183) | 165-183 |
| Latest-version and platform-package resolution (`@opencode/cli-<target>`, `NPM_CONFIG_REGISTRY`) | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L198-L258) | 198-258 |
| Download and install, temp directory, `opencode2` shim, and PATH updates | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L373-L539) | 373-539 |
| The same CPU check in the npm package's `postinstall` | [`packages/cli/script/postinstall.mjs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/script/postinstall.mjs#L172-L198) | 172-198 |
| CLI package name `@opencode/cli` and binary entrypoints | [`packages/cli/package.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/package.json#L1-L13) | 1-13 |
| Official system requirements (CPU instruction sets, `baseline` explanation) | [`services/site/src/docs/content/index.mdx`](https://github.com/anomalyco/opencode/blob/v2.6.3/services/site/src/docs/content/index.mdx#L69-L78) | 69-78 |
| `Illegal instruction` troubleshooting commands | [`services/site/src/docs/content/troubleshooting.mdx`](https://github.com/anomalyco/opencode/blob/v2.6.3/services/site/src/docs/content/troubleshooting.mdx#L259-L276) | 259-276 |
| Homebrew Tap `opencode-v2` formula template | [`.github/release/render-homebrew.sh`](https://github.com/anomalyco/opencode/blob/v2.6.3/.github/release/render-homebrew.sh#L1-L47) | 1-47 |
| Official install commands, Desktop download table, and install directory | [`README.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/README.md#L46-L85) | 46-85 |
| Desktop installer and update package naming across platforms | [`packages/desktop/docs/releasing.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/docs/releasing.md#L19-L30) | 19-30 |
| Desktop minimum system requirements: macOS 13.0 / glibc 2.31 / Windows 10 and 11 | [`packages/desktop/apps/desktop/scripts/build-app.sh`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/scripts/build-app.sh#L711-L723) / [`.github/workflows/_build-desktop.yml`](https://github.com/anomalyco/opencode/blob/v2.6.3/.github/workflows/_build-desktop.yml#L133-L140) / [`packages/desktop/apps/desktop/assets/windows/app.manifest`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/assets/windows/app.manifest#L1-L5) | 711-723 / 133-140 / 1-5 |
| TUI `attention` system notification and sound config schema | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L100-L112) | 100-112 |

**Key constants**:
- Install directory `$HOME/.opencode/bin`: where the one-line script installs (`INSTALL_DIR`)
- `DEFAULT_NPM_REGISTRY = "https://registry.npmjs.org"`: the npm registry used when `NPM_CONFIG_REGISTRY` isn't set

**Key functions**:
- `install_legacy_shim()`: generates the compatibility command `opencode2` (`opencode2.cmd` on Windows)
- `missingCpuFeatures()`: the CPU check in the npm package's `postinstall`; returns a description of the missing instruction sets

</details>
