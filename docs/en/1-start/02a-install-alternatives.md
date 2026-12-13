---
title: "Alternative Installation Methods"
subtitle: "Other options beyond the official script"
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.2a"
duration: "5 min"
level: "Beginner"
description: "Learn alternative ways to install OpenCode v2: Homebrew, npm/pnpm/bun/yarn/Vite+, Arch Linux, mise, Nix, Docker, manual downloads, and script flags."
tags:
  - "Installation"
  - "npm"
  - "Homebrew"
  - "Docker"
prerequisite:
  - "1.2 Installation"
---

# Alternative Installation Methods

> The official `curl -fsSL https://opencode.ai/v2/install | bash` script doesn't fit your setup? This guide covers every alternative installation channel and advanced script option for OpenCode v2 (verified against `v2.5.1`).

::: warning Watch Out for OpenCode v1 vs. v2 Package Names
OpenCode v2 uses different package and formula names from legacy v1. Make sure you install the v2 names:

- **npm / pnpm / bun / yarn / Vite+**: the v2 package is **`@opencode/cli`** (legacy v1 was `opencode-ai`—do not install it)
- **Official Homebrew Tap**: the v2 formula is **`anomalyco/tap/opencode-v2`** (legacy v1 was `anomalyco/tap/opencode`)
- **Official one-line script**: the v2 URL is **`https://opencode.ai/v2/install`**
:::

---

## When to Use This Page

- Your network connection to the official install script is unreliable and you want an npm registry mirror or a package manager
- You prefer managing CLI tools centrally with Homebrew, npm, pnpm, bun, mise, or Nix
- You are on Windows without Git Bash and want to install directly via a package manager
- You want to try OpenCode inside Docker or run OpenCode Server in a container

---

## macOS / Linux

### Homebrew (Recommended)

```bash
# Recommended: official Tap, always tracks the latest OpenCode v2 release
brew install anomalyco/tap/opencode-v2

# Or Homebrew Core (updates slightly slower; choose one or the other)
brew install opencode
```

::: warning Avoid Installing Legacy v1 by Mistake
`anomalyco/tap/opencode` is the legacy OpenCode 1.x formula. In the official Tap, OpenCode v2 is named **`anomalyco/tap/opencode-v2`** (the CLI command you run in your terminal is still `opencode`). It conflicts with Homebrew Core's `opencode` formula, so install only one of the two.
:::

### npm / pnpm / bun / yarn / Vite+

During installation, `@opencode/cli` runs a `postinstall` script to select and link the native binary matching your OS and CPU architecture.

::: code-group

```bash [npm]
npm install -g @opencode/cli@latest
```

```bash [pnpm]
# pnpm blocks build scripts by default; explicitly allow @opencode/cli postinstall
pnpm add -g --allow-build=@opencode/cli @opencode/cli@latest
```

```bash [bun]
# bun requires --trust to allow the postinstall script
bun install -g --trust @opencode/cli@latest
```

```bash [yarn]
yarn global add @opencode/cli@latest
```

```bash [Vite+]
vp install -g @opencode/cli@latest
```

:::

::: tip Why Do pnpm and bun Require Extra Flags?
`@opencode/cli` is a cross-platform wrapper package that relies on `postinstall` to link the platform-specific native binary (such as `darwin-arm64`, `linux-x64`, or `windows-x64`) to your global command. If install scripts are blocked, running `opencode` will fail with `postinstall script was not run`. Vite+ (`vp`) needs no extra flags. Legacy v1 used the package name `opencode-ai`—do not install that package.
:::

### Arch Linux

```bash
# Official Arch Linux repository (run `opencode --version` afterward to verify it is 2.x)
sudo pacman -S opencode

# Official AUR package (automatically synced by the OpenCode v2.5.1 release workflow)
paru -S opencode-beta
```

::: info AUR Package Name Note
The AUR package maintained by the OpenCode v2.5.1 official release workflow is **`opencode-beta`** (it fetches the official prebuilt Linux package from npm and installs both `/usr/bin/opencode` and the `opencode2` shim). If you previously used the community-maintained `opencode-bin`, note that it is not synced by the v2.5.1 official release script and may lag behind.
:::

### mise / Nix (Cross-Platform)

```bash
# mise (requires mise 2026.10.9 or newer; older versions install OpenCode v1)
mise use -g opencode

# If your local mise version is older, install v2 explicitly via the npm backend
mise use -g npm:@opencode/cli@latest

# Nix (uses the officially maintained flake.nix at the repository root)
nix run github:anomalyco/opencode
```

---

## Windows

<AdInArticle />

::: info Windows Installation Channels Note
Per the OpenCode v2.5.1 official documentation, OpenCode v2 **does not directly maintain Windows community package managers** (the official WinGet manifest `Anomaly.OpenCode` is pending review and is not yet auto-submitted). The most reliable ways to install on Windows are **`npm` / `pnpm` / `bun`** with `@opencode/cli@latest`, or running the official one-line script inside **Git Bash**.
:::

### npm / pnpm / bun (Recommended for Windows)

Open PowerShell or Windows Terminal and run any of the following:

```powershell
# npm (most universal)
npm install -g @opencode/cli@latest

# pnpm (explicitly allow install scripts)
pnpm add -g --allow-build=@opencode/cli @opencode/cli@latest

# bun (add --trust)
bun install -g --trust @opencode/cli@latest
```

If you already have **Git for Windows** installed, you can also run the official one-line script in **Git Bash**:

```bash
curl -fsSL https://opencode.ai/v2/install | bash
```

### Scoop (Third-Party Community-Maintained)

The `extras/opencode` manifest in Scoop is maintained by the community and may lag behind official v2 releases. After installing, run `opencode --version` to verify you received `2.x.x`:

```powershell
scoop bucket add extras
scoop install extras/opencode
```

::: details Haven't installed Scoop?
Run the following commands **one by one in order**:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

```powershell
Invoke-RestMethod -Uri https://get.scoop.sh | Invoke-Expression
```

```powershell
scoop install git
```

If your PowerShell is running as **Administrator**, install Scoop with this command instead:

```powershell
iex "& {$(irm get.scoop.sh)} -RunAsAdmin"
```
:::

### Chocolatey (Third-Party Community-Maintained)

Chocolatey is also community-maintained (run PowerShell as Administrator). Verify `opencode --version` after installing:

```powershell
choco install opencode
```

### mise (Windows)

```powershell
# Requires mise 2026.10.9+; older versions install v1
mise use -g opencode

# Or install v2 explicitly through the npm backend
mise use -g npm:@opencode/cli@latest
```

---

## Docker (Try It Out or Run as a Server)

Every OpenCode v2 release publishes a multi-architecture Alpine image (`linux/amd64` and `linux/arm64`) to `ghcr.io/anomalyco/opencode`. **You must specify an explicit version tag** (such as `:2.5.1`; the v2.5.1 release script only pushes versioned tags and does not push an unversioned `:latest` tag).

### Interactive Terminal Trial

The container's default `ENTRYPOINT` is `opencode`. Mount your current project directory to launch the TUI directly:

```bash
docker run -it --rm \
  -v "$PWD":/workspace -w /workspace \
  ghcr.io/anomalyco/opencode:2.5.1
```

### Running a Persistent Server in Docker

To run OpenCode Server long-term in Docker while keeping your session history and configuration, pass `serve --hostname 0.0.0.0 --port 4096` and mount persistent data and config volumes:

```bash
docker run -d --name opencode -p 4096:4096 \
  -e OPENCODE_PASSWORD="your-strong-password" \
  -e ANTHROPIC_API_KEY \
  -v opencode-data:/root/.local/share/opencode \
  -v opencode-config:/root/.config/opencode \
  -v "$PWD":/workspace -w /workspace \
  ghcr.io/anomalyco/opencode:2.5.1 serve --hostname 0.0.0.0 --port 4096
```

::: warning Container Usage Notes
- By default, a container cannot access host files. Mount `-v "$PWD":/workspace -w /workspace` so OpenCode can read and edit your project code.
- For long-term usage, mount `/root/.local/share/opencode` (stores `opencode.db` sessions and credentials) and `/root/.config/opencode` (stores global config)—otherwise removing the container deletes all data.
- Volume mounts add friction for beginners. For everyday local use, prefer the official install script or a native package manager.
:::

---

## Manual Binary Download

If you are in a restricted network environment or need an offline deployment, download the archive for your platform directly from [GitHub Releases](https://github.com/anomalyco/opencode/releases) (each release includes a `SHA256SUMS` checksum file):

- **macOS**: `opencode-darwin-arm64.zip` (Apple Silicon), `opencode-darwin-x64.zip` / `baseline` (Intel)
- **Windows**: `opencode-windows-x64.zip`, `opencode-windows-arm64.zip` (use `baseline` on older CPUs)
- **Linux**: `opencode-linux-x64.tar.gz`, `opencode-linux-arm64.tar.gz` (use the `-musl` suffix on Alpine/musl systems, and `-baseline` on older CPUs without AVX2)

Extract the archive and place `opencode` (`opencode.exe` on Windows) into any directory in your `PATH`, or install it with the script's `--binary` flag shown below.

---

## Install Script Advanced Options

The official v2 install script (`https://opencode.ai/v2/install`) supports the following flags:

```bash
# Show all available options and help output
curl -fsSL https://opencode.ai/v2/install | bash -s -- --help

# Install a specific version (-v or --version; leading 'v' is optional)
curl -fsSL https://opencode.ai/v2/install | bash -s -- --version 2.5.1

# Skip modifying shell config files (do not edit ~/.zshrc, ~/.bashrc, etc.)
curl -fsSL https://opencode.ai/v2/install | bash -s -- --no-modify-path

# Install from a locally downloaded binary (-b or --binary)
./install --binary /path/to/opencode
```

**Useful environment variables:**

```bash
# Use a custom npm registry mirror (e.g. faster downloads in mainland China)
NPM_CONFIG_REGISTRY=https://registry.npmmirror.com curl -fsSL https://opencode.ai/v2/install | bash

# Specify a version via the VERSION environment variable (equivalent to --version)
VERSION=2.5.1 curl -fsSL https://opencode.ai/v2/install | bash
```

If `/tmp` is low on disk space and causes download errors, set `TMPDIR=/path/to/temp` before running the script to use a different temporary directory.

### Customizing the Binary Location

By default, the official script installs the binary to `$HOME/.opencode/bin/opencode` (`opencode.exe` on Windows) and creates a compatibility shim named `opencode2` (`opencode2.cmd` on Windows). If you want it in a system-wide directory, move it after installation:

```bash
# Move to /usr/local/bin after installation
sudo mv ~/.opencode/bin/opencode /usr/local/bin/opencode
```

---

## Installation Locations Summary

| Method | Binary Location | Global Config Location | Data & Database Location |
| --- | --- | --- | --- |
| Official One-Line Script | `~/.opencode/bin/opencode` | `~/.config/opencode/opencode.json` | `~/.local/share/opencode/opencode.db` |
| npm / pnpm / bun / yarn / Vite+ | Global `node_modules` bin directory | Same as above | Same as above |
| Homebrew (`opencode-v2`) | `/opt/homebrew/bin/opencode` or `/usr/local/bin/opencode` | Same as above | Same as above |
| Arch Linux (pacman / AUR) | `/usr/bin/opencode` | Same as above | Same as above |
| Scoop (Community) | `~/scoop/apps/opencode/current/opencode.exe` | Same as above | Same as above |
| Chocolatey (Community) | `C:\ProgramData\chocolatey\bin\opencode.exe` | Same as above | Same as above |

::: tip Inspect All Local Paths in One Command
Once installed, run `opencode debug paths` to print the exact `db`, `data`, `config`, `cache`, `state`, and `log` paths on your machine.
:::

---

## Launching Without PATH Configured

If running `opencode` fails with a command-not-found error, the install directory isn't in your `PATH` yet. You can verify the binary immediately using its full path:

### Windows

```powershell
# PowerShell (installed via Git Bash official script)
$env:USERPROFILE\.opencode\bin\opencode.exe --version

# Global npm install (print the global npm prefix directory)
npm prefix -g

# Scoop install (community bucket)
$env:USERPROFILE\scoop\apps\opencode\current\opencode.exe --version

# Chocolatey install (community package)
C:\ProgramData\chocolatey\bin\opencode.exe --version
```

```cmd
:: CMD (installed via official script)
%USERPROFILE%\.opencode\bin\opencode.exe --version
```

### macOS / Linux

```bash
# Installed via official script
~/.opencode/bin/opencode --version

# Or using the expanded path
/Users/<username>/.opencode/bin/opencode --version    # macOS
/home/<username>/.opencode/bin/opencode --version     # Linux
```

::: tip Recommendation
For everyday use, adding the install directory to `PATH` is much more convenient. Follow the "Manually Add to PATH" section in [1.2b Installation Troubleshooting](/en/1-start/02b-install-troubleshoot).
:::

---

## Next Steps

After installing, return to the "Verify the Installation" step in [1.2 Installation](/en/1-start/02-install) to confirm `opencode --version` outputs a `2.x.x` version number.

If you run into errors during installation, continue to [1.2b Installation Troubleshooting](/en/1-start/02b-install-troubleshoot).

---

## Appendix: Source Code References

<details>
<summary><strong>Click to expand source locations (verified against OpenCode v2.5.1)</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| v2 one-line install script flags (`--version`, `--binary`, `--no-modify-path`) and `NPM_CONFIG_REGISTRY` parsing | [`install`](https://github.com/anomalyco/opencode/blob/v2.5.1/install#L12-L71) | 12-71 |
| Install script npm registry download logic, local `--binary` install, and `opencode2` shim | [`install`](https://github.com/anomalyco/opencode/blob/v2.5.1/install#L195-L426) | 195-426 |
| CLI npm package name `@opencode/cli` and binary entrypoints | [`packages/cli/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/package.json#L1-L22) | 1-22 |
| `@opencode/cli` packaging and `postinstall` script error message | [`packages/cli/script/pack.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/script/pack.ts#L60-L92) | 60-92 |
| Homebrew Tap `anomalyco/tap/opencode-v2` formula render template | [`.github/release/render-homebrew.sh`](https://github.com/anomalyco/opencode/blob/v2.5.1/.github/release/render-homebrew.sh#L1-L47) | 1-47 |
| AUR `opencode-beta` PKGBUILD render script | [`.github/release/render-aur.sh`](https://github.com/anomalyco/opencode/blob/v2.5.1/.github/release/render-aur.sh#L1-L47) | 1-47 |
| Docker multi-arch Dockerfile and versioned tag publish script | [`packages/cli/Dockerfile`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/Dockerfile#L1-L16) / [`.github/release/publish-docker.sh`](https://github.com/anomalyco/opencode/blob/v2.5.1/.github/release/publish-docker.sh#L1-L10) | 1-16 / 1-10 |
| WinGet manifest render notes (not yet auto-submitted) | [`.github/release/render-winget.sh`](https://github.com/anomalyco/opencode/blob/v2.5.1/.github/release/render-winget.sh#L1-L45) | 1-45 |
| Official install commands and mise / Docker / standalone binary docs | [`README.md`](https://github.com/anomalyco/opencode/blob/v2.5.1/README.md#L46-L84) / [`services/site/src/docs/content/index.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/index.mdx#L9-L68) | 46-84 / 9-68 |

</details>
