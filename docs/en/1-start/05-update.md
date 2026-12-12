---
title: "Updating & Upgrading OpenCode: Daily Updates & v1 to v2"
subtitle: "Master /update, opencode upgrade, channel isolation, and Desktop updates"
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.5"
duration: "5 min"
practice: "3 min"
level: "Beginner"
description: "Learn how OpenCode v1.19+ and v2.5.1 handle updates: /update, opencode upgrade, v1-to-v2 channel isolation with --major, Desktop updates, and update policies."
tags:
  - "Update"
  - "Upgrade"
  - "Maintenance"
prerequisite:
  - "1.2 Installation"
---

# Updating & Upgrading OpenCode: Daily Updates & v1 to v2

## What You'll Learn

- Understand how OpenCode CLI/TUI and OpenCode Desktop each handle updates under the hood
- Run routine updates using `/update` inside the TUI or `opencode upgrade` from the terminal
- Follow the safe upgrade path from OpenCode 1.x to v2 (including `v1.19.2+` channel isolation and `--major`)
- Customize the CLI update policy (notify only / auto-install / disable checks)

---

## Your Current Pain Points

- You see an update notification in the UI, but aren't sure what command to run
- You're still running OpenCode 1.x and worried that upgrading directly might break your config or setup
- You want to roll back to a specific version, or turn off update checks in an offline/air-gapped environment

---

## When to Use This

- **Routine minor/patch updates**: Type `/update` when prompted in the TUI, or run `opencode upgrade` in your terminal
- **Major upgrade from v1 to v2**: Confirm you've upgraded to `v1.19.6`, then run `opencode upgrade --major`
- **Desktop users**: Wait for the background download to finish and click **Restart** when prompted, or check manually in Settings

---

## 🎒 Prerequisites

> Make sure you've completed the following:

- [x] OpenCode installed ([1.2 Installation](/en/1-start/02-install))

---

## Core Concepts

From OpenCode `v1.19+` through `v2.5.1`, the update mechanism moved from early "silent background overwrites" to predictable, scenario-specific policies:

| Client / Scenario | Default Behavior | How to Trigger an Install |
| --- | --- | --- |
| **CLI / TUI (Terminal)** | Checks the update service on startup and every 10 minutes; **defaults to notify-only (`notify`) and never silently replaces the binary** | Type `/update` in the TUI, or run `opencode upgrade` in your terminal |
| **OpenCode Desktop** | Checks on startup and every 10 minutes, **downloads new versions silently in the background**, and displays a dialog when ready | Click **Restart** (**Install and restart**) in the prompt, or choose **Later** |
| **1.x to v2 Major Upgrade** | `v1.19.2+` strictly isolates the 1.x and 2.x channels; a regular `opencode upgrade` will never accidentally jump to 2.x | Run `opencode upgrade --major` explicitly (versions older than `v1.19.2` must upgrade to `1.19.6` first) |

---

## Follow Along

### Step 1: Trigger Updates Manually Inside the TUI with `/update` (Easiest)

While you work inside `opencode`, OpenCode checks for updates on startup and every 10 minutes in the background. By default, it only notifies you and never interrupts your active session.

To check or install an update right away:

1. Type `/update` in the TUI prompt and press Enter.
2. If a newer version is available, the **Update available** dialog opens.
3. Use the left/right arrow keys or `Tab` to select **Update** and press Enter to begin installing (choose **Skip** if you'd rather wait).
4. Once installation completes, the dialog prompts you to **Restart**. Press Enter to close the current window, then run `opencode` again to launch the new version.

::: tip See a Brief Progress Bar on First Launch After Updating?
If the background service is still running the previous version after a CLI update, the next `opencode` launch seamlessly transitions it to the new version. A brief update progress bar appears at the bottom for a few seconds, and no session data is lost.
:::

---

### Step 2: Run Daily Upgrades from the Terminal with `opencode upgrade`
<AdInArticle />

If you haven't started the TUI yet—or want to target a specific version—run `opencode upgrade` directly in your terminal (its alias `opencode update` works identically):

**Upgrade to the latest release on your current channel:**

```bash
opencode upgrade
# Or use the equivalent alias
opencode update
```

**You'll see:**

```text
┌  Upgrade
│
●  Using method: curl
●  From 2.5.0 → 2.5.1
◇  Upgrade complete
│
└  Done
```

**Upgrade or downgrade to a specific version (the `v` prefix is optional):**

```bash
opencode upgrade 2.5.1
# Or
opencode upgrade v2.5.1
```

**Specify an installation method (`--method` / `-m`):**

Normally `opencode upgrade` detects how you installed OpenCode automatically. If you have multiple copies installed or want to pick a method explicitly, pass `--method`:

```bash
opencode upgrade --method npm
```

OpenCode `v2.5.1` supports the following installation methods: `curl`, `npm`, `pnpm`, `bun`, `yarn`, `vp` (Vite+), `brew`, and `winget`.

::: info Note for Volta and mise Users
If your `@opencode/cli` global package is managed by **Volta** or **mise**, those managers track package versions themselves. Instead of overwriting the installation directly, `opencode upgrade` prints the exact command to run (such as `volta install @opencode/cli@...` or `mise use -g npm:@opencode/cli@...`)—just copy and execute it.
:::

---

### Step 3: Upgrading from OpenCode 1.x to v2 (Channel Isolation & `--major`)

Starting in `v1.19.2`, OpenCode completely isolates the **1.x** and **2.x** update channels:

- On 1.x, a regular `opencode upgrade` only checks npm's `opencode-ai` package for 1.x patches and **will never silently upgrade 1.x to 2.x**.
- Running `opencode upgrade 2.5.1` directly on `v1.19.2+` is also blocked and prompts you to use `--major` instead.

If you're still on OpenCode 1.x, follow these two steps for a smooth upgrade to v2:

**1. Check your current version first**

```bash
opencode --version
```

- If your version is **earlier than `1.19.2`**, explicitly upgrade to the latest 1.x transition release first (do **not** run a bare `opencode upgrade`):

```bash
opencode upgrade 1.19.6
```

**2. Upgrade to OpenCode v2**

Once you've confirmed you are on `v1.19.6`, run the major upgrade command:

```bash
opencode upgrade --major
```

This command detects your current installation method and switches you from v1 to v2 automatically (for example, uninstalling `opencode-ai` and installing `@opencode/cli`, running `https://opencode.ai/v2/install`, or switching from `anomalyco/tap/opencode` to `anomalyco/tap/opencode-v2`). For `npm`, `pnpm`, `bun`, `yarn`, and `brew`, it automatically rolls back to 1.x if installation fails. `scoop` and `choco` do not currently support automatic `--major` migration—follow [1.2 Installation](/en/1-start/02-install) to install v2 manually.

> Once you're on v2, future `2.x` updates go right back to standard `/update` or `opencode upgrade`.

---

### Step 4: How OpenCode Desktop Updates Work

If you use **OpenCode Desktop**, updates are even more effortless:

- **OpenCode v2 Desktop**: Automatically checks for updates on launch and every 10 minutes while running. When a new version is found, it **downloads silently in the background** without interrupting your conversation. Once downloaded, an **Update Ready** dialog prompts you to click **Restart** (install and restart immediately) or **Later** to restart when you're free.
- **Desktop Update Settings**: Open **Settings › Updates**, where you can:
  - Click **Check now** to trigger a manual check
  - Toggle **Check for updates automatically** (on by default)
  - Toggle **Install updates on quit** (off by default; when enabled, downloaded updates install automatically when you quit the app)
  - Toggle **Release notes** to choose whether "What's New" popups appear after updates
- **OpenCode 1.x Desktop (`v1.19.6+`)**: Downloads the OpenCode 2.0 installer in the background as well, then presents a 2.0 upgrade card letting you restart and upgrade immediately, install on quit, or defer until later.

::: tip Desktop Installed via a Linux Distro Package Manager
If you installed OpenCode Desktop through a distribution package manager such as AUR (which removes the bundled `app-update.yml`), in-app auto-updating is disabled automatically—let your package manager handle updates instead.
:::

---

### Step 5: Configure the CLI Update Policy (Optional)

If you want to change the CLI/TUI default notify-only policy (such as disabling update checks in an air-gapped network or enabling automatic background installs), edit your global config file:

- **macOS / Linux**: `~/.config/opencode/opencode.json` (`opencode.jsonc` is also supported)
- **Windows**: `%USERPROFILE%\.config\opencode\opencode.json`

Set the `update` field:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "update": "notify"
}
```

Three supported values:

| Value | Behavior |
| --- | --- |
| `"notify"` | **Default.** Checks for updates and shows a notification; waits until you run `/update` or `opencode upgrade` to install |
| `"auto"` | Automatically installs new versions in the background; takes effect on the next restart |
| `"disable"` | Disables automatic update checks and notifications |

::: tip Legacy Field Compatibility & Environment Variable
- OpenCode v2 remains backward-compatible with the v1 `autoupdate` field (`false` maps to `"disable"`, `"notify"` maps to `"notify"`, and `true` maps to `"auto"`), though new configs should standardize on `update`.
- You can also disable automatic checks temporarily with an environment variable:
  ```bash
  export OPENCODE_DISABLE_AUTOUPDATE=true   # Both 1 and true take effect
  ```
:::

---

## Checkpoint ✅

> Check off these items to make sure you have the essentials down

- [ ] Know that CLI / TUI notifies by default without silently overwriting the binary, and use `/update` or `opencode upgrade` when ready to update
- [ ] Know the safe 1.x → v2 upgrade path: `opencode upgrade 1.19.6` → `opencode upgrade --major`
- [ ] (Optional) Know that Desktop downloads updates in the background and prompts to restart, and how to configure the `update` policy

---

## Troubleshooting

### Issue 1: Update Check Times Out or Fails with a Network Error

**Symptom:**

Shows `Could not check for OpenCode updates` or a connection timeout.

**Cause:**
The CLI queries the update service (`https://opencode.ai/update/api/...`) and your package manager registry, which times out if the network is unreachable or no proxy is configured.

**Solution:**
1. Configure a network proxy (see [1.3 Network Configuration](/en/1-start/03-network))
2. Or update manually with the package manager you used to install (such as `npm install -g @opencode/cli@latest`)
3. In offline environments, set `"update": "disable"` in `opencode.json` or export `OPENCODE_DISABLE_AUTOUPDATE=true`

---

### Issue 2: Rolling Back to a Specific Older Version

**Scenario:**
You ran into a compatibility issue after upgrading and want to temporarily roll back to the previous `2.x` release.

**Solution:**

```bash
opencode upgrade 2.5.0
```

Specify the target version you want to restore—downgrading and upgrading use the exact same command.

---

### Issue 3: Running `opencode upgrade 2.5.1` on 1.x Is Rejected

**Symptom:**
OpenCode reports that the requested version belongs to OpenCode 2 and tells you to run `opencode upgrade --major`.

**Cause:**
This is the `v1.19.2+` channel-isolation protection, preventing cross-major upgrades from skipping the package rename (`opencode-ai` → `@opencode/cli`).

**Solution:**
Run `opencode upgrade --major` to complete the cross-major switch. If you're on an older 1.x version, run `opencode upgrade 1.19.6` first and then `opencode upgrade --major`.

---

### Issue 4: Package Manager Reports Success, but `opencode --version` Still Shows an Old Version

**Cause:**
Your machine has multiple Node version managers (nvm / fnm / Volta / mise), or both a `curl` install (`~/.opencode/bin/opencode`) and a global `npm` install side by side—so the copy you updated isn't first in your `PATH`.

**Solution:**
1. Run `which -a opencode` on macOS/Linux (or `where opencode` on Windows) to see which binary takes precedence.
2. Uninstall duplicate legacy copies (such as leftover `opencode-ai` packages) and keep one primary install method.
3. If managed by Volta or mise, follow the terminal output and update with `volta install` or `mise use -g`.

---

## Upgrading from OpenCode v1 to v2? Read the Migration Guide First

If you're moving from 1.x to OpenCode v2 (through `v2.5.1`), we strongly recommend reading the **[Migration Guide: Upgrading from OpenCode v1 to v2](/en/appendix/migration)** before and after upgrading. It covers:

- Five major new v2 capabilities and what carries over losslessly (session history, projects, and base config)
- Breaking-change checklists for plugins, MCP servers, and config fields
- A 3-minute post-upgrade verification checklist

---

## Lesson Summary

You learned how to:

1. Rely on CLI / TUI's default notify-only behavior (no silent overwrites) and update day to day with `/update` in the TUI or `opencode upgrade` in the terminal
2. Follow the safe `opencode upgrade 1.19.6` → `opencode upgrade --major` sequence backed by `v1.19.2+` channel isolation to upgrade from 1.x to v2
3. Manage OpenCode Desktop's background downloads, restart prompts, auto-check setting, and install-on-quit toggle
4. Control update behavior with the `update` field in `opencode.json` (`"notify"` / `"auto"` / `"disable"`) or `OPENCODE_DISABLE_AUTOUPDATE`

---

## Next Lesson Preview

> In the next lesson, we'll cover **[2.1 Interface & Basic Operations](/en/2-daily/01-interface)** and start putting OpenCode to real work.
>
> You'll learn:
> - Navigating the TUI interface
> - Referencing files with `@`
> - Running shell commands with `!`
> - Using `/` slash commands

---

## Appendix: Source Code References

<details>
<summary><strong>Click to expand source locations (verified against OpenCode v2.5.1 & v1.19.6)</strong></summary>

> Baseline version: OpenCode `v2.5.1` (with v1 upgrade path verified against `v1.19.6`)

| Feature | File Path | Lines |
| --- | --- | --- |
| `opencode upgrade` (alias `update`) command and option definitions | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L95-L109) | 95-109 |
| `upgrade` command execution flow | [`packages/cli/src/commands/handlers/upgrade.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/upgrade.ts#L10-L50) | 10-50 |
| Core updater service (`methods`, `decodePolicy` default `notify`, `OPENCODE_DISABLE_AUTOUPDATE`, Volta/mise detection) | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L14-L206) | 14-206 |
| Startup + 10-minute periodic update check and `/update` wiring | [`packages/cli/src/commands/handlers/default.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/default.ts#L80-L155) | 80-155 |
| TUI `/update` slash command and update dialog | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1089-L1099), [`packages/tui/src/component/dialog-update.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-update.tsx#L43-L143) | 1089-1099 / 43-143 |
| `update` config option schema (`"disable" \| "notify" \| "auto"`) | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L40-L42) | 40-42 |
| Desktop automatic check, background download, and `installOnQuit` preference | [`packages/gui-plugins/src/updater/main.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/updater/main.ts#L12-L108), [`packages/gui-plugins/src/updater/machine.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/updater/machine.ts#L204-L222) | 12-108 / 204-222 |
| v1.19.6 1.x/2.x channel isolation and `opencode upgrade --major` implementation | [`packages/opencode/src/cli/cmd/upgrade.ts`](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/cli/cmd/upgrade.ts#L7-L105), [`packages/opencode/src/installation/index.ts`](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/installation/index.ts#L46-L220) | 7-105 / 46-220 |

</details>
