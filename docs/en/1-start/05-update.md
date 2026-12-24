---
title: "Updating & Upgrading OpenCode: Daily Updates & v1 to v2"
subtitle: "Master /update, opencode upgrade, channel isolation, and the Desktop updater"
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.5"
duration: "5 min"
practice: "3 min"
level: "Beginner"
description: "Step-by-step OpenCode update and upgrade guide: /update, opencode upgrade, v1 channel isolation with --major to v2, Desktop delta updates, and update policies."
tags:
  - "Update"
  - "Upgrade"
  - "Maintenance"
prerequisite:
  - "1.2 Installation"
---

# Updating & Upgrading OpenCode: Daily Updates & v1 to v2

## What You'll Learn

- Understand how OpenCode CLI/TUI and the Desktop app each handle updates in practice
- Run routine version updates with `/update` in the TUI or `opencode upgrade` in the terminal
- Master the standard path for upgrading safely from OpenCode 1.x to v2 (v1 channel isolation and `--major`)
- Adjust the update policy as needed (notify only / auto-install / disable checks)

---

## Your Current Pain Points

- You see an update prompt in the UI but don't know which command to run
- You're still on legacy OpenCode 1.x and worry that upgrading outright will mess up your config or environment
- You want to roll back to a specific version, or turn off update checks in an offline / intranet environment

---

## When to Use This

- **Routine minor updates**: Type `/update` when you see an update prompt in the TUI, or run `opencode upgrade` in the terminal
- **Major upgrade from v1 to v2**: Run `opencode upgrade --major` from within 1.x, or uninstall 1.x and reinstall v2
- **Desktop users**: Wait for the background download to finish and click **Restart Now**, or check manually in Settings

---

## 🎒 Prerequisites

> Make sure you've completed the following:

- [x] OpenCode installed ([1.2 Installation](/en/1-start/02-install))

---

## Core Concepts

From OpenCode `v1.19+` through `v2.6.3`, the update mechanism has moved from the early "silent background overwrite" to more controllable, per-scenario policies:

| Client / Scenario | Default Behavior | How to Trigger an Install |
| --- | --- | --- |
| **CLI / TUI (Terminal)** | Checks the update service on startup and every 10 minutes; **defaults to notify-only (`notify`) and never silently replaces the binary in the background** | Type `/update` in the TUI, or run `opencode upgrade` in the terminal |
| **OpenCode Desktop** | Checks for updates on startup and every 10 minutes; when a new version is found it **downloads in the background** (preferring a binary delta patch) and prompts you once done | Click **Restart Now** in the prompt (install and restart), or choose **Later** |
| **1.x to v2** | v1's `opencode upgrade` only upgrades within 1.x; crossing the major version requires `--major` explicitly | Run `opencode upgrade --major` from within v1 |

---

## Follow Along

### Step 1: Trigger Updates Manually Inside the TUI with `/update` (Easiest)

While you work in `opencode` day to day, OpenCode checks for a new version on startup and every 10 minutes while running. By default it only notifies you and never interrupts the current session.

To check or update right away:

1. Type `/update` in the TUI prompt and press Enter.
2. If a newer version is available, the **Update available** dialog opens.
3. Use the left/right arrow keys or `Tab` to select **Update** and press Enter to begin installing (choose **Skip** if you'd rather not update now).
4. Once installation completes, the dialog prompts you to **Restart**. Press Enter to close the current window, then run `opencode` again to enter the new version.

::: tip See a Transition Bar on First Launch After Updating?
If the background service is still on the old version after you've updated the CLI, the next `opencode` run seamlessly switches the background service over to the new version. A brief update progress bar appears at the bottom—wait a few seconds for it to finish; no session data is lost.
:::

---

### Step 2: Run Routine Upgrades from the Terminal with `opencode upgrade`

If you haven't started the TUI yet, or want to target a specific version number, run `opencode upgrade` directly in the terminal (the alias `opencode update` also works):

**Upgrade to the latest minor release on your current channel:**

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
●  From 2.6.1 → 2.6.3
◇  Upgrade complete
│
└  Done
```

**Upgrade or downgrade to a specific version (the `v` prefix is optional):**

```bash
opencode upgrade 2.6.3
# Or
opencode upgrade v2.6.3
```

**Specify an installation method (`--method` / `-m`):**

Normally `opencode upgrade` detects how you installed OpenCode automatically; if you have multiple copies installed or want to pick a method explicitly, add `--method`:

```bash
opencode upgrade --method npm
```

OpenCode `v2.6.3` supports the following installation methods: `curl`, `npm`, `pnpm`, `bun`, `yarn`, `vp` (Vite+), `brew`, and `winget`.

::: info Note for Users Who Installed via Volta or mise
If your `@opencode/cli` is a global npm package managed by **Volta** or **mise**, those tools keep their own version records, so `opencode upgrade` won't overwrite it directly. Instead, it prints the exact update command to run (such as `volta install @opencode/cli@...` or `mise use -g npm:@opencode/cli@...`)—just copy and run it.
:::

---

### Step 3: Upgrading from OpenCode 1.x to v2

OpenCode 1 and 2 share the same `opencode` command and no longer install side by side by default. Per the `v2.6.3` official migration docs: if you installed v1 with a package manager, uninstall it first and then install v2; if you installed it with the official script, the v2 install script replaces the v1 binary in place. So the most direct route is simply to install again following [1.2 Installation](/en/1-start/02-install).

If you're still on OpenCode 1.x, you can also use its built-in major-version upgrade command:

```bash
opencode upgrade --major
```

The v1 CLI docs describe this command as "upgrade to OpenCode 2 and remove OpenCode 1". It switches you over based on the detected installation method:

- `curl`: runs the v2 install script and replaces `~/.opencode/bin/opencode` in place
- `npm` / `pnpm` / `bun` / `yarn`: uninstalls `opencode-ai` and installs `@opencode/cli`; if the install fails, it automatically reinstalls `opencode-ai`
- `brew`: uninstalls the old formula and installs `anomalyco/tap/opencode-v2`; rolls back on failure as well
- `scoop` / `choco`: no automatic migration; install v2 manually following [1.2 Installation](/en/1-start/02-install)

::: warning Don't Type a 2.x Version Number Directly on 1.x
Newer 1.x releases (`v1.19.6` is the reference version) separate the 1.x and 2.x update channels: a regular `opencode upgrade` only upgrades within 1.x, and explicitly typing a 2.x version number is blocked with a prompt to use `--major` instead. If your 1.x is too old, first run `opencode upgrade` to get to the latest 1.x, then run `--major`.
:::

> Once you're on v2, later `2.x` minor updates go back to the regular `/update` or `opencode upgrade`. For compatibility details on config, Agent, command, and Skill files, see the [Migration Guide](/en/appendix/migration).

---

<AdInArticle />

### Step 4: How OpenCode Desktop Updates Work

The `v2.6.3` Desktop app is a native Rust application that updates through its own built-in updater. Here's the whole pipeline:

| Stage | What Happens |
| --- | --- |
| Check | Checks once on startup, then every 10 minutes while running (on by default) |
| Download | When a new version is found, downloads it in the background without interrupting your current conversation. It prefers the binary delta patch (`ocpatch-v1`), transferring only the changed parts; if no delta patch matches the current version, it downloads the full package instead |
| Verify | Verifies the package size and SHA-256; on macOS it also requires Apple notarization and a matching signing team, and on Windows it verifies the Authenticode signature. If any step fails, it falls back to re-downloading the full package |
| Install | Once the download finishes, an **Update Ready** prompt appears—click **Restart Now** to install and restart immediately, or **Later** to postpone |

::: tip The "Delta" Label in the Download Prompt
While a delta patch is downloading, the progress prompt carries a `Delta` marker (formatted as `12 / 18 MB · Delta · 66%`), indicating that only the changed parts are being downloaded this time.
:::

**Manual check**: **Check for Updates…** in the app menu, or **Check now** under **Settings › Preferences › Updates**.

**Settings** (**Settings › Preferences › Updates**):

| Setting | Default | Description |
| --- | --- | --- |
| Check for updates automatically | On | Checks once on startup and every 10 minutes while running |
| Install updates on quit | Off | Automatically installs any downloaded update when you quit; available on macOS and Windows |
| Release notes | On | Shows a "What's New" popup after updating |
| Check for updates button | - | Becomes **Install and restart** when an update has been downloaded |

::: warning These Installation Methods Don't Use In-App Updates
| Installation Method | Update Behavior |
| --- | --- |
| Extracted `.tar.zst` archive, AppImage with write permission | In-app auto-update |
| `.deb` / `.rpm`, AppImage without write permission | Opens an external download page; install manually |
| Desktop installed via Nix | Updater is turned off entirely; upgrade together with Nix |
| Environment variable `OPENCODE_DISABLE_AUTOUPDATE` set (`1` or `true`) | Updater turned off |

When disabled, the Settings page shows **Updates unavailable** along with the message `This build is updated outside OpenCode, for example by your package manager.`
:::

::: details Desktop Update Channels: Only latest and dev Remain
The `v2.6.3` release process publishes only two Desktop channels: `latest` (the stable OpenCode release) and `dev` (the preview build OpenCode Dev, with version numbers shaped like `0.0.0-dev-<build-number>`). There is no longer a separate beta channel in the release workflow; the updater code only keeps compatibility recognition for old beta installs (such as the old bundle id and Linux package names) so existing installations transition over smoothly.
:::

---

### Step 5: Configure the CLI Update Policy (Optional)

If you want to change the CLI / TUI's default "notify-only" policy (for example, to turn checks off entirely on an intranet, or switch to automatic background installs), edit the global config file:

- **macOS / Linux**: `~/.config/opencode/opencode.json` (`opencode.jsonc` is also supported)
- **Windows**: `%USERPROFILE%\.config\opencode\opencode.json`

Set the `update` field in the config:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "update": "notify"
}
```

Three supported values:

| Value | Behavior |
| --- | --- |
| `"notify"` | **Default.** Checks for updates and notifies you of a new version; nothing installs until you run `/update` or `opencode upgrade` |
| `"auto"` | Automatically installs new versions in the background once detected; takes effect on the next restart |
| `"disable"` | Turns off automatic update checks and notifications |

::: tip Legacy Field Compatibility & Environment Variable
- OpenCode v2 remains backward-compatible with the v1 `autoupdate` field (`false` maps to `"disable"`, `"notify"` maps to `"notify"`, and `true` maps to `"auto"`); new configs should standardize on `update`.
- You can also temporarily disable automatic checks with an environment variable:
  ```bash
  export OPENCODE_DISABLE_AUTOUPDATE=true   # Both 1 and true take effect
  ```
:::

---

## Checkpoint ✅

> Check off the items below and you're good to go

- [ ] Know that CLI / TUI only notifies by default and never silently overwrites; use `/update` or `opencode upgrade` when you want to upgrade
- [ ] Know the two routes for 1.x users to move to v2: `opencode upgrade --major` from within 1.x, or uninstall and reinstall following lesson 1.2
- [ ] (Optional) Know that Desktop downloads updates in the background (preferring delta patches) and prompts you to restart, and where to configure the `update` policy

---

## Troubleshooting

### Issue 1: Update Check Times Out or Fails with a Network Error

**Symptom:**

Shows `Could not check for OpenCode updates` or a connection timeout.

**Cause:**

The CLI queries the update service (`https://opencode.ai/update/api/...`) and the corresponding package manager registry, which times out if the network is unreachable or no proxy is configured.

**Solution:**

1. Configure a network proxy (see [1.3 Network Configuration](/en/1-start/03-network))
2. Or update manually with the package manager you used to install (such as `npm install -g @opencode/cli@latest`)
3. In offline environments, set `"update"` to `"disable"` in `opencode.json`, or set `OPENCODE_DISABLE_AUTOUPDATE=true`

---

### Issue 2: Rolling Back to a Specific Older Version

**Scenario:**

The version you just upgraded to has a compatibility issue, and you want to temporarily go back to the previous `2.x` release.

**Solution:**

```bash
opencode upgrade 2.6.1
```

Just specify the target version you want to roll back to (downgrading and upgrading use the same command).

---

### Issue 3: Running `opencode upgrade 2.6.3` on 1.x Is Rejected

**Symptom:**

OpenCode reports that the version belongs to OpenCode 2 and asks you to use `opencode upgrade --major` instead.

**Cause:**

This is the 1.x channel-isolation protection: a regular `opencode upgrade` only upgrades within 1.x, preventing a cross-major upgrade from skipping the package rename (`opencode-ai` → `@opencode/cli`).

**Solution:**

Switch to `opencode upgrade --major` to complete the cross-major upgrade; if your 1.x is too old, first run `opencode upgrade` to get to the latest 1.x and then run `--major`, or simply uninstall and install v2 following [1.2 Installation](/en/1-start/02-install).

---

### Issue 4: Package Manager Reports Success, but `opencode --version` Still Shows an Old Version

**Cause:**

Your machine has multiple Node version managers (nvm / fnm / Volta / mise), or both a `curl` install (`~/.opencode/bin/opencode`) and a global `npm` install side by side, so the copy that got updated isn't the one first in your `PATH`.

**Solution:**

1. Run `which -a opencode` on macOS / Linux (`where opencode` on Windows) to confirm which path is actually being used.
2. Uninstall the extra old copies (such as leftover `opencode-ai`) and keep one as your primary install source.
3. If managed by Volta or mise, follow the terminal prompt and update with `volta install` or `mise use -g`.

---

### Issue 5: Desktop Settings Show "Updates unavailable"

**Cause:**

This Desktop install is managed by a package manager (typically Nix), or it was launched with `OPENCODE_DISABLE_AUTOUPDATE=1`, so the updater is turned off entirely.

**Solution:**

Upgrade Desktop with the corresponding package manager; to restore in-app updates, remove the environment variable or switch to the installer downloaded from the official website.

---

## Upgrading from OpenCode v1 to v2? Read the Migration Guide First

If you're moving from 1.x to OpenCode v2 (through `v2.6.3`), we strongly recommend reading the **[Migration Guide: Upgrading from OpenCode v1 to v2](/en/appendix/migration)** before and after upgrading. It covers:

- Five major new v2 capabilities and what carries over losslessly (session history, projects, and base config)
- Breaking-change checklists for plugins, MCP servers, and config fields
- A 3-minute post-upgrade verification checklist

---

## Lesson Summary

You learned how to:

1. Rely on the CLI / TUI's default notify-only behavior (no silent overwrites) and update day to day with `/update` in the TUI or `opencode upgrade` in the terminal
2. Use `opencode upgrade --major` (or uninstall and reinstall) to switch to v2, since OpenCode 1.x's `opencode upgrade` only upgrades within 1.x
3. Let OpenCode Desktop download updates in the background (preferring binary delta patches) and prompt you to restart, and toggle automatic checks and install-on-quit under **Settings › Preferences › Updates**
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
<summary><strong>Click to expand source locations (verified against OpenCode v2.6.3)</strong></summary>

> Baseline version: OpenCode `v2.6.3` (v1's `--major` is cross-checked against the v1 CLI docs kept in the repository)

| Feature | File Path | Lines |
| --- | --- | --- |
| `opencode upgrade` (alias `update`) command and option definitions | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/commands.ts#L95-L109) | 95-109 |
| `upgrade` command execution flow | [`packages/cli/src/commands/handlers/upgrade.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/upgrade.ts#L10-L50) | 10-50 |
| Supported installation `methods` and `installNames` | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L14-L16) / [`51-60`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L51-L60) | 14-16, 51-60 |
| Homebrew formula, WinGet, and Volta / mise management detection | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L162-L177) | 162-177 |
| `decodePolicy` (compatible with `autoupdate`) and the default `notify` policy | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L127-L142) / [`198-206`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L198-L206) | 127-142, 198-206 |
| Update service URL `https://opencode.ai/update/api/...` | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L315-L328) | 315-328 |
| `OPENCODE_DISABLE_AUTOUPDATE`, `policy === "disable"`, and the notify-only / auto-install branches | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L607-L635) / [`695-705`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L695-L705) | 607-635, 695-705 |
| Policy types and the `action()` decision | [`packages/cli/src/services/updater-action.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater-action.ts#L1-L14) | 1-14 |
| 10-minute periodic check after startup | [`packages/cli/src/commands/handlers/default.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/default.ts#L76-L100) | 76-100 |
| TUI `/update` slash command | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/app.tsx#L1115-L1125) | 1115-1125 |
| TUI update dialog (Update / Restart / Skip and result messages) | [`packages/tui/src/component/dialog-update.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-update.tsx#L43-L60) / [`84-128`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-update.tsx#L84-L128) | 43-60, 84-128 |
| `update` config option schema (`"disable" \| "notify" \| "auto"`) | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L40-L42) | 40-42 |
| Desktop updater entry points: button, app menu item, and the manual-check dialog | [`packages/desktop/apps/desktop/src/surfaces/updater.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/updater.rs#L58-L83) / [`153-246`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/updater.rs#L153-L246) | 58-83, 153-246 |
| Desktop `autoCheck` / `installOnQuit` preference sync and the 10-minute background re-check | [`packages/desktop/apps/desktop/src/surfaces/updater.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/updater.rs#L280-L332) / [`612-615`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/updater.rs#L612-L615) | 280-332, 612-615 |
| Settings › Preferences › Updates settings and labels | [`packages/desktop/apps/desktop/src/dialogs/settings/updater_fallback.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/dialogs/settings/updater_fallback.rs#L133-L258) | 133-258 |
| Update progress prompts (`Delta`, Update Ready, Restart Now, Later) | [`packages/desktop/apps/desktop/src/surfaces/updater_progress.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/updater_progress.rs#L284-L308) / [`346-386`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/updater_progress.rs#L346-L386) | 284-308, 346-386 |
| Updater disable conditions: `OPENCODE_DISABLE_AUTOUPDATE`, Nix installs | [`packages/desktop/features/updater/src/host.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/updater/src/host.rs#L228-L239) / [`322-338`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/updater/src/host.rs#L322-L338) / [`packages/desktop/features/updater/src/config.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/updater/src/config.rs#L102-L106) / [`135-164`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/updater/src/config.rs#L135-L164) | 228-239, 322-338 / 102-106, 135-164 |
| Update service URL and channel mapping (`latest` / `dev`, with `beta` compatibility retained) | [`packages/desktop/features/updater/src/config.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/updater/src/config.rs#L191-L216) / [`350-359`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/updater/src/config.rs#L350-L359) | 191-216, 350-359 |
| Beta compatibility mapping for Linux package names / WM class / URL scheme | [`packages/desktop/features/updater/src/config_os.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/updater/src/config_os.rs#L196-L233) / [`263-269`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/updater/src/config_os.rs#L263-L269) | 196-233, 263-269 |
| Release channels (`latest` and `dev` only), `.tar.zst` / `ocpatch-v1` delta updates, and update behavior per Linux package | [`packages/desktop/docs/releasing.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/docs/releasing.md#L9-L17) / [`32-48`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/docs/releasing.md#L32-L48) | 9-17, 32-48 |
| Release script accepts only the `latest` / `dev` channels | [`.github/release/publish-desktop.sh`](https://github.com/anomalyco/opencode/blob/v2.6.3/.github/release/publish-desktop.sh#L7-L17) | 7-17 |
| `update-delta`: the `ocpatch-v1` delta format and CLI | [`packages/desktop/crates/update-delta/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/update-delta/src/lib.rs#L1-L12) / [`packages/desktop/crates/update-delta/src/main.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/update-delta/src/main.rs#L41-L50) | 1-12 / 41-50 |
| macOS update package signing and notarization requirements (team `5NZ4Q7NXJ4`) | [`packages/desktop/apps/desktop/update-requirement.txt`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/update-requirement.txt#L1-L1) | 1 |
| v1's `opencode upgrade --major` and `--method` | [`services/site/src/docs/v1/content/cli.mdx`](https://github.com/anomalyco/opencode/blob/v2.6.3/services/site/src/docs/v1/content/cli.mdx#L698-L729) | 698-729 |
| Official v1 → v2 migration notes (uninstall package-manager-installed v1 first; the v2 script replaces the v1 binary in place) | [`services/site/src/docs/content/migrate-v1.mdx`](https://github.com/anomalyco/opencode/blob/v2.6.3/services/site/src/docs/content/migrate-v1.mdx#L6-L44) | 6-44 |
| v2 install script's fallback to the legacy package name `@opencode-ai/cli-<target>` | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L236-L241) | 236-241 |

> The actual implementation of 1.x channel isolation and `--major` (uninstall, install, rollback on failure) exists only in the v1 source (`packages/opencode/src/cli/cmd/upgrade.ts` and `packages/opencode/src/installation/index.ts` at tag `v1.19.6`). v2 removed the entire `packages/opencode/` package and the `v2.6.3` tree has no corresponding file, which is why this entry links only to the v1 CLI docs kept in the repository.

**Key constants**:
- `DEFAULT_SERVICE_URL = "https://opencode.ai/update"`: the Desktop update service URL
- `MAC_SIGNING_TEAM = "5NZ4Q7NXJ4"`: the signing team required for macOS update packages
- `FORMAT_NAME = "ocpatch-v1"`: the format identifier of the binary delta patch

**Key functions**:
- `check` / `run`: the two entry points of the CLI update service (`run` only returns the result under `notify`, and installs directly under `auto`)
- `check_with_dialog()`: Desktop's manual check, which shows native dialogs or progress prompts stage by stage
- `sync_auto_check_pref()` / `sync_install_on_quit_pref()`: sync the Settings page toggles to the updater

</details>
