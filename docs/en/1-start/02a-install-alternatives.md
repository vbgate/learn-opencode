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

> The official `curl -fsSL https://opencode.ai/v2/install | bash` script doesn't fit your setup? This guide collects every alternative installation channel and advanced script usage for OpenCode v2 (based on `v2.6.3`).

::: warning Watch Out for OpenCode v1 vs. v2 Package Names
OpenCode v2 uses different release names from legacy v1. Make sure you install the v2 names:

- **npm / pnpm / bun / yarn / Vite+**: the v2 package is **`@opencode/cli`** (legacy v1 is `opencode-ai`—do not install it by mistake)
- **Official Homebrew Tap**: the v2 formula is **`anomalyco/tap/opencode-v2`** (legacy v1 is `anomalyco/tap/opencode`)
- **Official one-line script**: the v2 URL is **`https://opencode.ai/v2/install`**
:::

---

## When to Use This Page

- Your connection to the official install script is unreliable and you'd rather use a China-based npm mirror or a package manager
- You prefer managing CLI tools centrally with Homebrew, npm, pnpm, bun, mise, Nix, and similar tools
- You are on Windows without Git Bash and want to install directly via a package manager
- You want to try OpenCode inside a Docker container, or run OpenCode Server in one

---

## macOS / Linux

### Homebrew (Recommended)

```bash
# Recommended: official Tap, always tracks the latest OpenCode v2 release
brew install anomalyco/tap/opencode-v2

# Or Homebrew Core (updates slightly slower; pick one or the other)
brew install opencode
```

::: warning Avoid Installing Legacy v1 by Mistake
`anomalyco/tap/opencode` is the legacy OpenCode 1.x formula. In the official Tap, OpenCode v2 is named **`anomalyco/tap/opencode-v2`** (the CLI command you run in your terminal is still `opencode`). It conflicts with Homebrew Core's `opencode` formula, so install only one of the two.
:::

### npm / pnpm / bun / yarn / Vite+

During installation, `@opencode/cli` runs a `postinstall` script that automatically selects and links the native binary for your OS and CPU architecture.

::: code-group

```bash [npm]
npm install -g @opencode/cli@latest
```

```bash [pnpm]
# pnpm blocks build scripts by default; you must allow @opencode/cli's postinstall
pnpm add -g --allow-build=@opencode/cli @opencode/cli@latest
```

```bash [bun]
# bun needs --trust to allow the postinstall script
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
`@opencode/cli` is a cross-platform wrapper package that relies on `postinstall` to link the platform-specific native binary (such as `darwin-arm64`, `linux-x64`, or `windows-x64`) to your global command. If install scripts are not allowed, running `opencode` fails with `postinstall script was not run`. Vite+ (`vp`) needs no extra flags. Legacy v1 used the npm package name `opencode-ai`—do not install it by mistake.
:::

::: warning The Install Fails on CPUs That Are Too Old
Starting with `v2.6.3`, `postinstall` checks the CPU first, just like the official script: x86-64 machines must support `SSE4.2` and `POPCNT` (Intel Nehalem / AMD Bulldozer or newer), and Intel Macs also need `AVX`—otherwise it fails with `This CPU is not supported` and aborts the install. Machines without `AVX2` aren't blocked: `postinstall` automatically switches to the `baseline` build. See [1.2 Installation](/en/1-start/02-install) for details.
:::

### Arch Linux

```bash
# Stable build from the official Arch repository (run opencode --version afterward to confirm it is 2.x)
sudo pacman -S opencode

# Officially maintained AUR package (synced automatically by the OpenCode v2.6.3 release workflow)
paru -S opencode-beta
```

::: info AUR Package Name Note
The AUR package maintained by the OpenCode v2.6.3 official release workflow is **`opencode-beta`** (it pulls the official prebuilt Linux package from npm—using the `baseline` build for x64—and installs both `/usr/bin/opencode` and the `opencode2` shim). If you previously used the community-maintained `opencode-bin`, note that it is not synced by the v2.6.3 official release script and may lag behind.
:::

### mise / Nix (Cross-Platform)

```bash
# mise (requires mise 2026.10.9 or newer; older versions install OpenCode v1)
mise use -g opencode

# If your local mise version is older, install v2 directly via the npm backend
mise use -g npm:@opencode/cli@latest

# Nix: CLI (the default package of the flake.nix at the repository root)
nix run github:anomalyco/opencode

# Nix: native Desktop app (written in Rust, with a bundled CLI)
nix run github:anomalyco/opencode#desktop
```

::: info Three Things to Know About the Nix Packages in v2.6.3
- **The CLI is a pure terminal build**: `nix/opencode.nix` is built with `--skip-web-ui` and ships without the built-in Web UI; you still get the `opencode2` compatibility command and shell completions.
- **Desktop has a new derivation**: `nix/desktop.nix` now uses `rustPlatform.buildRustPackage` to build the native Rust Desktop app `opencode-desktop` directly and installs the CLI alongside it as a sidecar; the old `nix/electron.nix` has been removed. In the flake outputs, `desktop` and `opencode-desktop` point to the same package.
- **Supported platforms and in-app updates**: the flake only covers `x86_64-linux`, `aarch64-linux`, and `aarch64-darwin`; a Desktop app installed via Nix does not enable in-app updates and upgrades together with Nix.
:::

---

## Windows

<AdInArticle />

::: info Windows Installation Channels Note
Per the OpenCode v2.6.3 official documentation, OpenCode v2 **does not yet directly maintain Windows community package managers** (the official WinGet manifest `Anomaly.OpenCode` is also pending review and is not yet auto-submitted). The most reliable ways to install on Windows are **`npm` / `pnpm` / `bun`** with `@opencode/cli@latest`, or running the official one-line script inside **Git Bash**.
:::

### npm / pnpm / bun (Recommended for Windows)

Open PowerShell or Windows Terminal and run any of the following:

```powershell
# npm (most universal)
npm install -g @opencode/cli@latest

# pnpm (you must allow install scripts)
pnpm add -g --allow-build=@opencode/cli @opencode/cli@latest

# bun (add --trust)
bun install -g --trust @opencode/cli@latest
```

If you already have **Git for Windows** installed, you can also run the official one-line script in **Git Bash**:

```bash
curl -fsSL https://opencode.ai/v2/install | bash
```

### Scoop (Third-Party Community-Maintained)

The `extras/opencode` manifest in Scoop is maintained by the community and may lag behind official v2 releases. After installing, be sure to run `opencode --version` to verify you received `2.x.x`:

```powershell
scoop bucket add extras
scoop install extras/opencode
```

::: details Haven't Installed Scoop?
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

Chocolatey is also a community-maintained source (run PowerShell as Administrator). Remember to verify `opencode --version` after installing:

```powershell
choco install opencode
```

### mise (Windows)

```powershell
# Requires mise 2026.10.9+; otherwise you'll get v1
mise use -g opencode

# Or install v2 explicitly through the npm backend
mise use -g npm:@opencode/cli@latest
```

---

## Docker (Try It Out or Deploy as a Server)

Every OpenCode v2 release pushes a multi-architecture Alpine image (`linux/amd64` and `linux/arm64`) to `ghcr.io/anomalyco/opencode`. **You must specify an explicit version tag** (such as `:2.6.3`; the v2.6.3 release script only pushes versioned tags and does not push an unversioned `:latest`).

### Try It in an Interactive Terminal

The container's default `ENTRYPOINT` is `opencode`. Mount your current project directory to launch the TUI directly:

```bash
docker run -it --rm \
  -v "$PWD":/workspace -w /workspace \
  ghcr.io/anomalyco/opencode:2.6.3
```

### Running the Server in a Container (Persistent Data)

To run the OpenCode server long-term in Docker while keeping your session history and configuration, pass `serve --hostname 0.0.0.0 --port 4096` and mount the data and config directories:

```bash
docker run -d --name opencode -p 4096:4096 \
  -e OPENCODE_PASSWORD="your-strong-password" \
  -e ANTHROPIC_API_KEY \
  -v opencode-data:/root/.local/share/opencode \
  -v opencode-config:/root/.config/opencode \
  -v "$PWD":/workspace -w /workspace \
  ghcr.io/anomalyco/opencode:2.6.3 serve --hostname 0.0.0.0 --port 4096
```

::: warning Container Usage Notes
- By default, a container cannot access host files. Mount `-v "$PWD":/workspace -w /workspace` to read and write your project code.
- For long-term use, be sure to mount `/root/.local/share/opencode` (stores the `opencode.db` sessions and credentials) and `/root/.config/opencode` (stores the global config)—otherwise the data is wiped when the container is removed.
- Volume mounts add some friction for beginners. For everyday local use, prefer the one-line script or a package manager.
:::

---

## Manual Binary Download

If you are in a restricted network environment or need an offline deployment, download the archive for your platform directly from [GitHub Releases](https://github.com/anomalyco/opencode/releases) (each release includes a `SHA256SUMS` checksum file). The files officially listed for v2.6.3 are:

| Platform | Standard Build | `baseline` Build |
| --- | --- | --- |
| macOS | `opencode-darwin-arm64.zip`, `opencode-darwin-x64.zip` | `opencode-darwin-x64-baseline.zip` |
| Windows | `opencode-windows-arm64.zip`, `opencode-windows-x64.zip` | `opencode-windows-x64-baseline.zip` |
| Linux (glibc) | `opencode-linux-arm64.tar.gz`, `opencode-linux-x64.tar.gz` | `opencode-linux-x64-baseline.tar.gz` |
| Linux (musl, e.g. Alpine) | `opencode-linux-arm64-musl.tar.gz`, `opencode-linux-x64-musl.tar.gz` | `opencode-linux-x64-baseline-musl.tar.gz` |

- The `baseline` build is for CPUs that are x64 but lack `AVX2`
- Manual downloads skip the CPU check. On an x86-64 machine, first confirm you meet the `SSE4.2` + `POPCNT` requirement described in [1.2 Installation](/en/1-start/02-install) (plus `AVX` on Intel Macs)—otherwise startup fails with `Illegal instruction`
- Not sure which one to pick? Installing via the official script or npm is less hassle—they decide for you automatically

Extract the archive and place `opencode` (`opencode.exe` on Windows) into any directory on your `PATH`, or install it with the `--binary` flag of the script below.

---

## Install Script Advanced Options

The official v2 install script (`https://opencode.ai/v2/install`) supports the following real flags:

```bash
# Show all options and help text
curl -fsSL https://opencode.ai/v2/install | bash -s -- --help

# Install a specific version (-v or --version; the version number may or may not carry the leading v)
curl -fsSL https://opencode.ai/v2/install | bash -s -- --version 2.6.3

# Skip modifying shell config files (do not write to ~/.zshrc, .bashrc, etc.)
curl -fsSL https://opencode.ai/v2/install | bash -s -- --no-modify-path

# Install from an already-downloaded local binary (-b or --binary)
./install --binary /path/to/opencode
```

**Before downloading anything, the script makes these three checks automatically**:

| Check | Outcome |
| --- | --- |
| CPU instruction set | If a Linux x86-64 machine lacks `SSE4.2` or `POPCNT`, or an Intel Mac lacks `AVX`, it fails immediately with `This CPU is not supported` and exits |
| `AVX2` support | If unsupported, it automatically switches to the `baseline` package |
| musl environment | On musl systems such as Alpine, it automatically switches to the `-musl` package |

**Useful environment variables**:

```bash
# Switch to an npm mirror to speed up platform-package downloads on China-based networks
NPM_CONFIG_REGISTRY=https://registry.npmmirror.com curl -fsSL https://opencode.ai/v2/install | bash

# Specify a version via the VERSION environment variable (equivalent to --version)
VERSION=2.6.3 curl -fsSL https://opencode.ai/v2/install | bash
```

If the system temp directory `/tmp` runs low on space and causes download errors, you can also set `TMPDIR=/path/to/temp` before running the script to use a different temp directory.

### Customizing the Binary Location

By default, the official script installs the executable to `$HOME/.opencode/bin/opencode` (`opencode.exe` on Windows) and also creates a compatibility shim named `opencode2` (`opencode2.cmd` on Windows). If you want it in a system-wide directory, just move it after installation:

```bash
# Move to /usr/local/bin after installation
sudo mv ~/.opencode/bin/opencode /usr/local/bin/opencode
```

---

## Installation Locations Summary

| Method | Binary Location | Global Config Location | Data & Database Location |
| --- | --- | --- | --- |
| Official One-Line Script | `~/.opencode/bin/opencode` | `~/.config/opencode/opencode.json` | `~/.local/share/opencode/opencode.db` |
| npm / pnpm / bun / yarn / Vite+ | The bin directory of your global `node_modules` | Same as above | Same as above |
| Homebrew (`opencode-v2`) | `/opt/homebrew/bin/opencode` or `/usr/local/bin/opencode` | Same as above | Same as above |
| Arch Linux (pacman / AUR) | `/usr/bin/opencode` | Same as above | Same as above |
| Scoop (community source) | `~/scoop/apps/opencode/current/opencode.exe` | Same as above | Same as above |
| Chocolatey (community source) | `C:\ProgramData\chocolatey\bin\opencode.exe` | Same as above | Same as above |

::: tip Inspect All Local Paths in One Command
Once installed, run `opencode debug paths` to print the exact `db`, `data`, `config`, `cache`, `state`, `log`, and other paths on your machine.
:::

---

## Launching Without PATH Configured?

If typing `opencode` gives you a command-not-found error, the install directory isn't in your `PATH` yet. Launch it with its full path to verify the install first:

### Windows

```powershell
# PowerShell (installed via the official script in Git Bash)
$env:USERPROFILE\.opencode\bin\opencode.exe --version

# Global npm install (print npm's global bin directory)
npm prefix -g

# Scoop install (community source)
$env:USERPROFILE\scoop\apps\opencode\current\opencode.exe --version

# Chocolatey install (community source)
C:\ProgramData\chocolatey\bin\opencode.exe --version
```

```cmd
:: CMD (installed via the official script)
%USERPROFILE%\.opencode\bin\opencode.exe --version
```

### macOS / Linux

```bash
# Installed via the official script
~/.opencode/bin/opencode --version

# If ~ isn't recognized, use the absolute path ($HOME is your home directory)
"$HOME/.opencode/bin/opencode" --version
```

::: tip Recommendation
For long-term use, adding the install directory to `PATH` is much more convenient. Follow the "Manually Add to PATH" section in [1.2b Installation Troubleshooting](/en/1-start/02b-install-troubleshoot).
:::

---

## Next Steps

After installing, return to the "Verify the Installation" step in [1.2 Installation](/en/1-start/02-install) to confirm `opencode --version` outputs a `2.x.x` version number.

If you run into errors during installation, continue to [1.2b Installation Troubleshooting](/en/1-start/02b-install-troubleshoot).

---

## Appendix: Source Code References

<details>
<summary><strong>Click to expand source locations (verified against OpenCode v2.6.3)</strong></summary>

> Baseline version: OpenCode `v2.6.3`

| Feature | File Path | Lines |
| --- | --- | --- |
| v2 one-line install script flags (`--version`, `--binary`, `--no-modify-path`) | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L12-L68) | 12-68 |
| Architecture / musl / `baseline` detection and the minimum CPU instruction-set check | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L81-L183) | 81-183 |
| `NPM_CONFIG_REGISTRY` parsing, version lookup, and platform-package download | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L198-L258) | 198-258 |
| Local `--binary` install, `opencode2` shim, and shell config updates | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L373-L539) | 373-539 |
| CLI npm package name `@opencode/cli` and entrypoint definitions | [`packages/cli/package.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/package.json#L1-L13) | 1-13 |
| `@opencode/cli` packaging, `postinstall` placeholder message, and the `opencode2` entrypoint | [`packages/cli/script/pack.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/script/pack.ts#L89-L121) | 89-121 |
| `postinstall` platform-package selection and CPU check | [`packages/cli/script/postinstall.mjs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/script/postinstall.mjs#L85-L108) / [`172-198`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/script/postinstall.mjs#L172-L198) | 85-108, 172-198 |
| Nix CLI derivation (`--skip-web-ui` build, `opencode2`, completions) | [`nix/opencode.nix`](https://github.com/anomalyco/opencode/blob/v2.6.3/nix/opencode.nix#L55-L114) | 55-114 |
| Nix native Desktop derivation (`rustPlatform.buildRustPackage`, bundled CLI sidecar) | [`nix/desktop.nix`](https://github.com/anomalyco/opencode/blob/v2.6.3/nix/desktop.nix#L352-L366) / [`462-477`](https://github.com/anomalyco/opencode/blob/v2.6.3/nix/desktop.nix#L462-L477) / [`522-533`](https://github.com/anomalyco/opencode/blob/v2.6.3/nix/desktop.nix#L522-L533) | 352-366, 462-477, 522-533 |
| flake outputs: `default` / `opencode` / `desktop` / `opencode-desktop` and supported platforms | [`flake.nix`](https://github.com/anomalyco/opencode/blob/v2.6.3/flake.nix#L11-L15) / [`54-76`](https://github.com/anomalyco/opencode/blob/v2.6.3/flake.nix#L54-L76) | 11-15, 54-76 |
| Homebrew Tap `anomalyco/tap/opencode-v2` render template | [`.github/release/render-homebrew.sh`](https://github.com/anomalyco/opencode/blob/v2.6.3/.github/release/render-homebrew.sh#L1-L47) | 1-47 |
| AUR `opencode-beta` PKGBUILD render script (x64 pulls the `baseline` package) | [`.github/release/render-aur.sh`](https://github.com/anomalyco/opencode/blob/v2.6.3/.github/release/render-aur.sh#L1-L47) | 1-47 |
| Docker multi-architecture image (Alpine, `ENTRYPOINT`, `opencode2`) and versioned-tag-only publishing | [`packages/cli/Dockerfile`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/Dockerfile#L1-L16) / [`packages/cli/package.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/package.json#L22-L22) / [`.github/release/publish-docker.sh`](https://github.com/anomalyco/opencode/blob/v2.6.3/.github/release/publish-docker.sh#L1-L10) | 1-16 / 22 / 1-10 |
| WinGet manifest render notes (auto-submission paused) | [`.github/release/render-winget.sh`](https://github.com/anomalyco/opencode/blob/v2.6.3/.github/release/render-winget.sh#L1-L46) | 1-46 |
| `serve` `--hostname` / `--port` flags and `opencode debug paths` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/commands.ts#L150-L188) / [`634-650`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/commands.ts#L634-L650) | 150-188, 634-650 |
| Official install commands (including mise, Nix, AUR) | [`README.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/README.md#L46-L60) | 46-60 |
| mise version requirement, Windows package manager notes, standalone binary download table, Docker version tags, system requirements | [`services/site/src/docs/content/index.mdx`](https://github.com/anomalyco/opencode/blob/v2.6.3/services/site/src/docs/content/index.mdx#L9-L78) | 9-78 |

**Key constants**:
- `DEFAULT_NPM_REGISTRY = "https://registry.npmjs.org"`: the npm registry used when `NPM_CONFIG_REGISTRY` isn't set
- `name=opencode-beta`: the officially maintained AUR package name (`.github/release/render-aur.sh`)

**Key functions**:
- `resolve_npm_registry()`: validates `NPM_CONFIG_REGISTRY`; falls back to the official registry on invalid values
- `missingCpuFeatures()`: the CPU check in the npm package's `postinstall`; returns a description of the missing instruction sets

</details>
