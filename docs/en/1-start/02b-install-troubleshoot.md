---
title: "OpenCode install errors on Windows, macOS and Linux"
subtitle: "Fix install errors and cleanly uninstall OpenCode v2"
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.2b"
duration: "10 min"
level: "Beginner"
description: "Check which OpenCode executable runs, fix PATH and command not found errors, and troubleshoot timeouts or skipped postinstall scripts."
tags:
  - "Installation"
  - "Troubleshooting"
  - "Debugging"
  - "Uninstall"
prerequisite:
  - "1.2 Installation"
---

# How to troubleshoot an OpenCode installation

> Stuck during installation, or want to wipe everything and reinstall cleanly? This guide walks through common OpenCode v2 issues by symptom (verified against `v2.5.1`).

---

## Check which copy of OpenCode is running

On macOS or Linux, run these commands in your terminal.

```bash
type -a opencode
opencode --version
```

On Windows, use PowerShell.

```powershell
Get-Command opencode -All | Select-Object CommandType, Source
opencode --version
```

| Result | Next step |
| --- | --- |
| No command found | Check PATH below. If the download failed, start with [network setup](./03-network). |
| Several paths and a 1.x version | Note which installer owns each copy and check the [upgrade channel](../appendix/migration) before reinstalling. |
| Version 2.x, but sending a message fails | The executable runs. Check [model access](./04-connect) and [prompt errors](../appendix/troubleshoot#prompt-failed). |

## Issue 1: `command not found` / `'opencode' is not recognized`

**Symptoms:**

```bash
zsh: command not found: opencode
# Or on Windows
'opencode' is not recognized as an internal or external command
```

**Troubleshooting Steps:**

### 1. Confirm You Restarted Your Terminal

Don't just open a new tab—close the entire terminal window and open a fresh one (or run `exec $SHELL` on macOS / Linux to reload your shell).

### 2. Check Where OpenCode Was Installed

**macOS / Linux (official script install):**

```bash
ls -la ~/.opencode/bin/opencode
```

If the file exists, OpenCode is already installed—your `PATH` just hasn't taken effect yet.

**Check whether `PATH` includes the install directory:**

```bash
echo $PATH | tr ':' '\n' | grep opencode
```

If nothing is printed, add it manually using the steps below.

### 3. Manually Add to PATH

**macOS / Linux (zsh):**

```bash
echo 'export PATH="$HOME/.opencode/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

**macOS / Linux (bash):**

```bash
echo 'export PATH="$HOME/.opencode/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

**macOS / Linux (fish):**

```fish
fish_add_path $HOME/.opencode/bin
```

**Windows (npm / Git Bash / Scoop):**

- If you installed via `npm install -g @opencode/cli@latest`, run `npm prefix -g` to locate your global directory, make sure it is included in your system `Path` environment variable, and restart PowerShell.
- If you ran the official script inside Git Bash, the executable is at `%USERPROFILE%\.opencode\bin\opencode.exe`.
- Scoop configures `Path` automatically—just restart your terminal if it hasn't taken effect.

::: tip Still Seeing Legacy `1.x.x`?
If `opencode --version` prints `1.x.x`, both v1 and v2 are installed on your machine and the older binary appears earlier in `PATH`. Run `which -a opencode` (macOS / Linux) or `Get-Command -All opencode` (Windows PowerShell) to locate the legacy binary and remove it under "Issue 8" below, or read [1.5 Updating & Upgrading OpenCode](/en/1-start/05-update) and the [v1 to v2 Migration Guide](/en/appendix/migration).
:::

---

## Issue 2: Network Error / Download Timeout

**Symptoms:**

```text
curl: (7) Failed to connect to opencode.ai port 443
# Or
Failed to fetch version information
# Or
Error: connect ETIMEDOUT
```

**Troubleshooting Steps:**

### 1. Confirm Your Local Network Is Working

```bash
curl -I https://www.google.com
```

If general internet requests also fail (or `https://www.baidu.com` fails in mainland China), troubleshoot your local network or Wi-Fi first.

### 2. Switch to an npm Registry Mirror

The official OpenCode v2 install script (`https://opencode.ai/v2/install`) queries `opencode.ai` for the latest version number, then downloads the platform-specific `@opencode/cli-<target>` package from the npm registry (**it no longer downloads from GitHub Releases**).

If pulling from the default npm registry is slow (for example, in mainland China or behind a restricted network), set `NPM_CONFIG_REGISTRY` to a mirror and pin the version directly:

```bash
NPM_CONFIG_REGISTRY=https://registry.npmmirror.com curl -fsSL https://opencode.ai/v2/install | bash -s -- --version 2.5.1
```

### 3. Check Whether You Need a Proxy

On corporate or campus networks, if requests to `opencode.ai` or the registry time out, configure your proxy following [1.3 Network Configuration](/en/1-start/03-network).

### 4. Switch to a Package Manager (v2 Package Names)

- **npm / pnpm / bun** (supports custom npm mirrors across all platforms):
  ```bash
  # npm
  npm install -g @opencode/cli@latest

  # pnpm (must allow postinstall)
  pnpm add -g --allow-build=@opencode/cli @opencode/cli@latest

  # bun (must add --trust)
  bun install -g --trust @opencode/cli@latest
  ```
- **Homebrew** (macOS / Linux):
  ```bash
  brew install anomalyco/tap/opencode-v2
  ```

Do not install the legacy v1 package `opencode-ai` or the legacy formula `anomalyco/tap/opencode`. See [1.2a Alternative Installation Methods](/en/1-start/02a-install-alternatives) for more channels.

---

## Issue 3: GitHub API Rate Limiting

**Symptoms:**

```text
error: rate limit exceeded
```

**Cause:**

GitHub limits anonymous API requests to 60 per hour. Because the official OpenCode v2 install script and `npm` installation now pull from the npm registry, you normally won't hit this limit. However, manually pulling from GitHub Releases or using third-party installers that query the GitHub API can still trigger rate limiting.

**Solutions:**

1. Switch to the official v2 install script (`https://opencode.ai/v2/install`), `npm install -g @opencode/cli@latest`, or `brew install anomalyco/tap/opencode-v2`
2. Or wait an hour and retry

---

<AdInArticle />

## Issue 4: Missing `tar` or `postinstall script was not run`

### Case A: Install Script Reports Missing `tar`

**Symptoms:**

```text
Error: 'tar' is required but not installed.
```

The OpenCode v2 install script downloads a `.tgz` archive and relies on system `tar` to extract it (it no longer requires `unzip`; `unzip` is only needed if you manually extract `.zip` archives from GitHub Releases).

**Solution:**

```bash
# macOS (usually pre-installed; install Command Line Tools if missing)
xcode-select --install

# Ubuntu / Debian
sudo apt update && sudo apt install -y tar

# CentOS / RHEL / Rocky
sudo yum install -y tar
```

### Case B: `postinstall` Did Not Run After pnpm / bun Install

**Symptoms:**

```text
Error: @opencode/cli's postinstall script was not run.
This occurs when installation scripts are disabled.
```

**Cause:**

`@opencode/cli` relies on its `postinstall` script to link the native binary for your operating system, and both pnpm and bun block package install scripts by default.

**Solution:**

Reinstall with the flag that allows the install script to run:

```bash
# pnpm
pnpm add -g --allow-build=@opencode/cli @opencode/cli@latest

# bun
bun install -g --trust @opencode/cli@latest
```

---

## Issue 5: Windows Execution Policy Restriction

**Symptoms (when running PowerShell scripts or installing community Scoop):**

```text
Running scripts is disabled on this system
```

**Solutions:**

1. **Simplest fix**: Install via `npm install -g @opencode/cli@latest` instead—no execution policy changes needed.
2. If you do need to run PowerShell scripts, allow local scripts once:
   ```powershell
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
   ```
3. If corporate Group Policy prohibits changing the execution policy, download the Windows archive directly from GitHub Releases and extract it manually.

---

## Issue 6: Locating the Binary and Data Directories

Find the active executable path:

```bash
# macOS / Linux (-a shows whether multiple v1/v2 copies exist)
which -a opencode

# Windows PowerShell
Get-Command -All opencode | Select-Object Source
```

If `opencode` is already runnable, print every local OpenCode v2 directory (database `opencode.db`, config, cache, state, logs, etc.) in one command:

```bash
opencode debug paths
```

---

## Issue 7: macOS Desktop App Won't Launch

**Symptoms:**

Double-clicking `OpenCode.app` does nothing, or macOS displays a dialog saying the app "cannot be opened because the developer cannot be verified."

**Cause:**

Official OpenCode Desktop builds are signed and notarized by Apple and normally launch without warning. If an incomplete download, unofficial mirror, or local build triggered macOS quarantine, first verify that your installer came from [opencode.ai/download](https://opencode.ai/download), then clear the quarantine attribute:

```bash
xattr -cr /Applications/OpenCode.app
```

Double-click `OpenCode.app` again to launch it.

::: tip Tip
`xattr -cr` simply clears the macOS quarantine flag to tell macOS that you trust the application. You only need to run it once.
:::

---

## Issue 8: Clean Uninstall and Reinstall

OpenCode v2.5.1 includes a built-in **`opencode uninstall`** command. Preview what it will touch before confirming:

```bash
# Preview services to stop and directories to remove (makes no changes)
opencode uninstall --dry-run

# Run uninstall with interactive confirmation
opencode uninstall

# Skip confirmation in non-interactive environments
opencode uninstall --force
```

::: info What Does `opencode uninstall` Remove vs. Keep?
When you run `opencode uninstall`, OpenCode automatically performs the following steps:

1. Detects your installation method (`curl`, `npm`, `pnpm`, `bun`, `yarn`, `vp`, `brew`, or `winget`)
2. Stops all registered background services and persistent terminals
3. **Deletes only the global cache directory** `~/.cache/opencode` (shared across versions)
4. Runs the package manager uninstall command (`npm` / `pnpm` / `bun` / `yarn` / `vp` / `winget`); for official script (`curl`) installs, prints a final `rm` command for you to delete the binary manually (and cleans up `.opencode/bin` `PATH` entries in shell configs as needed)

**Preserved untouched**: your session database (`~/.local/share/opencode/opencode.db`), global config (`~/.config/opencode`), and state directory (`~/.local/state/opencode`). In addition, **Homebrew installations are not removed automatically by `opencode uninstall`**—run `brew uninstall` manually as shown below.
:::

### Manual Uninstall by Install Method (OpenCode v2)

If the `opencode` binary is broken or you installed via Homebrew, uninstall directly for your channel:

**Official one-line script (macOS / Linux / Git Bash):**

```bash
# Remove the binary directory (including opencode and the opencode2 shim)
rm -rf ~/.opencode/bin
```

**Homebrew (macOS / Linux):**

```bash
# Official Tap v2 (recommended channel)
brew uninstall opencode-v2

# If installed from Homebrew Core
brew uninstall opencode
```

**npm / pnpm / bun / yarn / Vite+ (v2 package `@opencode/cli`):**

```bash
# npm
npm uninstall -g @opencode/cli

# pnpm
pnpm remove -g @opencode/cli

# bun
bun remove -g @opencode/cli

# yarn
yarn global remove @opencode/cli

# Vite+
vp uninstall -g @opencode/cli
```

**Scoop / Chocolatey (if installed from a community repo):**

```powershell
# Scoop
scoop uninstall opencode

# Chocolatey
choco uninstall opencode
```

::: warning Upgraded from OpenCode v1? Clean Up Legacy Packages Too
If you previously installed OpenCode 1.x, the legacy `opencode-ai` package or old Homebrew formula may still be on your system. Remove it to prevent command conflicts:

```bash
# Run whichever command matches how you installed v1
npm uninstall -g opencode-ai
pnpm remove -g opencode-ai
bun remove -g opencode-ai
yarn global remove opencode-ai
brew uninstall anomalyco/tap/opencode
```
:::

### Completely Wipe All Local Config and Data (Use with Caution)

Only run this step if you want a full factory reset that erases all history and settings. First, review the four standard XDG directories used by OpenCode v2 (run `opencode debug paths` to confirm exact paths on your machine):

| Directory Type | Default Path (XDG Across All Platforms) | Contents |
| --- | --- | --- |
| Data (`data`) | `~/.local/share/opencode` | SQLite database **`opencode.db`** (all session history and saved credentials), logs `log/`, work repos `repos/` |
| Config (`config`) | `~/.config/opencode` | Global `opencode.json` / `opencode.jsonc`, terminal settings `cli.json`, global Agents / Skills / Commands |
| Cache (`cache`) | `~/.cache/opencode` | Runtime caches and helper binaries `bin/` |
| State (`state`) | `~/.local/state/opencode` | Background service registry `service.json`, lock files, etc. |

::: danger Think Twice Before Deleting the Data Directory
Deleting `~/.local/share/opencode` **permanently erases all chat history and saved API keys / OAuth credentials inside `opencode.db`**. If you want to keep your credentials for a reinstall or a new machine, back them up first with `opencode auth export > auth-backup.json`.
:::

```bash
# Once you are sure you no longer need your history or credentials, wipe all directories
rm -rf ~/.config/opencode
rm -rf ~/.local/share/opencode
rm -rf ~/.cache/opencode
rm -rf ~/.local/state/opencode
```

---

## Still Stuck?

1. Check this site's full [Troubleshooting Handbook](/en/appendix/troubleshoot)
2. Read the [Official Troubleshooting Documentation](https://opencode.ai/docs/troubleshooting/)
3. Search your error message or open an issue on [GitHub Issues](https://github.com/anomalyco/opencode/issues)

---

## Next Steps

Once the issue is resolved, return to [1.2 Installation](/en/1-start/02-install) and verify that `opencode --version` outputs `2.x.x`.

::: tip Still Need Help?
[Join the community](/en/community) to connect with 2,000+ fellow learners and get real-time help.
:::

---

## Appendix: Source Code References

<details>
<summary><strong>Click to expand source locations (verified against OpenCode v2.5.1)</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| `opencode uninstall` command definition (`--dry-run`, `--force`) | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L110-L123) | 110-123 |
| Complete `opencode uninstall` logic (stop services, clear cache only, preserve data/config/state, clean PATH) | [`packages/cli/src/commands/handlers/uninstall.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/uninstall.ts#L14-L161) | 14-161 |
| Auto-detection and package manager uninstall commands (`npm`/`pnpm`/`bun`/`yarn`/`vp`/`winget`; `brew` skipped) | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L254-L313) | 254-313 |
| `opencode debug paths` global directory output command | [`packages/cli/src/commands/handlers/debug/paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L1-L23) | 1-23 |
| XDG root paths (`data`, `cache`, `config`, `state`) and `opencode.db` path resolution | [`packages/util/src/global-roots.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/global-roots.ts#L1-L19) / [`packages/cli/src/database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/database-path.ts#L1-L13) | 1-19 / 1-13 |
| Install script `tar`-only dependency and `NPM_CONFIG_REGISTRY` mirror logic | [`install`](https://github.com/anomalyco/opencode/blob/v2.5.1/install#L173-L239) | 173-239 |
| `@opencode/cli` error message when `postinstall` was not executed | [`packages/cli/script/pack.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/script/pack.ts#L62-L71) | 62-71 |

</details>
