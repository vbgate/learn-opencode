---
title: "5.6a Theme System: TUI & Desktop Themes | OpenCode Tutorial"
subtitle: "Customize Your Visual Experience Across TUI and Desktop"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.6a"
duration: "15 minutes"
practice: "15 minutes"
level: "Advanced"
description: "Learn OpenCode v2.5.1 themes: configure 34 TUI themes and adaptive system mode in cli.json, build v2/v1 custom themes, and use 47 Desktop WCAG 2.2 themes."
tags:
  - "Themes"
  - "Appearance"
  - "TUI"
  - "Desktop"
prerequisite:
  - "5.1 Configuration Guide"
---

# 5.6a Theme System

> Switch freely among 34 built-in static TUI themes plus an adaptive `system` theme, alongside 47 WCAG 2.2–calibrated theme palettes in OpenCode Desktop (aligned with OpenCode `v2.5.1`).

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/06a-themes-notes.mini.webp" alt="Theme System Study Notes" data-zoom-src="/images/5-advanced/06a-themes-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Preview and switch TUI themes and light/dark color modes in real time using `/themes`, the command palette, or `/settings`
- Configure your default theme, scrolling behavior, diff layout, and cursor appearance in `~/.config/opencode/cli.json`, and understand how legacy v1 `tui.json` settings migrate
- Master custom theme storage paths and loading priority, and build your own theme using either the native v2 color-scale Schema or the v1-compatible format
- Pair an external editor for long prompts, and connect smoothly with OpenCode Desktop's 47 WCAG 2.2 theme palettes and three-role font settings

---

## Terminal Requirements

TUI themes require terminal support for **truecolor (24-bit color)**:

```bash
# Check whether truecolor is enabled in your terminal
echo $COLORTERM  # Should output truecolor or 24bit

# If nothing is printed, add this to ~/.zshrc or ~/.bashrc
export COLORTERM=truecolor
```

**Compatibility notes**:

- Supported: iTerm2, Alacritty, Kitty, Windows Terminal, GNOME Terminal (modern versions)
- Without truecolor support, colors fall back to 256-color approximations

---

## Switching Themes and Color Modes

In the OpenCode `v2.5.1` TUI, there are three ways to preview and switch themes live:

1. **Slash command (fastest)**: Type `/themes` in the input box (note the trailing `s`—`/theme` does not exist) to open a searchable theme picker.
2. **Command palette**: Press <kbd>Ctrl</kbd>+<kbd>P</kbd> to open the command palette and search for **Switch theme** (`theme.switch`) to launch the same picker. The palette also indexes built-in settings, so searching **Theme** or **Color mode** jumps directly to those entries in the settings modal.
3. **Built-in settings modal**: Run `/settings` to open the settings dialog, then adjust **Theme** (`theme.name`) and **Color mode** (`theme.mode`: `system` / `dark` / `light`) directly under **Appearance**.

Two additional color-mode commands are **keybind-only and do not appear in the command palette**; both are unbound by default and can be configured under `keybinds` in `cli.json`:

- `theme.switch_mode` (Switch to light/dark mode): Toggles between dark and light mode for the active theme (when supported)
- `theme.mode.lock` (Lock / Unlock theme mode): Locks the current color mode (writes to `theme.mode`), or unlocks it to follow the terminal again (resets to `"system"`)

Once the theme picker is open, type keywords to filter or move up and down with the arrow keys—**the entire interface previews in real time**. Press <kbd>Enter</kbd> to confirm and persist the choice to `cli.json`, or press <kbd>Esc</kbd> to revert immediately.

::: tip 💡 Watch Out for the v2 Keybind Change
In OpenCode `v2.5.1`, the legacy theme-picker shortcut `<leader>t` (`Ctrl+X` → `T`) has been reassigned to the persistent terminal panel **`terminal.toggle`**. Meanwhile, `theme.switch`, `theme.switch_mode`, and `theme.mode.lock` all default to `"none"` (unbound).

If you prefer one-key theme switching, bind `theme.switch` to a conflict-free shortcut under `keybinds` in `~/.config/opencode/cli.json` (for example, `"alt+t"` or `"<leader>T"`). See [5.6b Keybindings](/en/5-advanced/06b-keybinds) and the [Keyboard Shortcuts Reference](/en/appendix/keybinds) for full keybinding customization.
:::

---

## Built-in TUI Themes

The OpenCode `v2.5.1` TUI ships with **34 static themes** (2 native v2 themes + 32 classic built-in themes), plus the dynamically generated `system` theme that adapts to your terminal palette—**35 entries** in total.

### Native v2 and Adaptive Themes (3)

| Theme ID | Style | Notes |
| --- | --- | --- |
| `opencode` | Brand-new v2 default theme with neutral grays and blue accents, supporting both dark and light modes | Legacy transitional name `opencode2` automatically maps to this theme |
| `opencode-classic` | Preserved classic OpenCode v1 theme: purple accents with orange interactive elements in dark mode; orange accents with blue interactive elements in light mode | Switch back anytime if you miss the classic palette |
| `system` | Adapts to your terminal's 16-color ANSI palette and default foreground/background colors | Falls back to a custom `system.json` or `opencode` if the terminal palette cannot be probed |

### Classic Built-in Themes (32)

The 32 static themes below are bundled with OpenCode and automatically mapped to the v2 token system at load time, ready out of the box:

| Theme ID | Style | Theme ID | Style |
| --- | --- | --- | --- |
| `aura` | Dark, neon purple tones | `material` | Material Design palette |
| `ayu` | Ayu style | `matrix` | Classic hacker green |
| `carbonfox` | Nightfox Carbonfox dark | `mercury` | Minimalist silver-gray |
| `catppuccin` | Catppuccin Mocha soft pastels | `monokai` | Classic high-saturation Monokai |
| `catppuccin-frappe` | Catppuccin Frappe variant | `nightowl` | Night Owl eye-friendly dark |
| `catppuccin-macchiato` | Catppuccin Macchiato variant | `nord` | Cool Nordic tones |
| `cobalt2` | Cobalt2 cobalt blue | `one-dark` | Atom One Dark style |
| `cursor` | Cursor editor style | `orng` | OpenCode orange variant |
| `dracula` | Dracula dark purple-pink | `osaka-jade` | Dark jade green tones |
| `everforest` | Everforest natural eye-friendly green | `palenight` | Palenight dark purple-blue |
| `flexoki` | Flexoki soft ink tones | `rosepine` | Rose Pine dark rose |
| `github` | GitHub style | `solarized` | Classic Solarized palette |
| `gruvbox` | Gruvbox retro warm tones | `synthwave84` | Synthwave '84 retro neon |
| `kanagawa` | Japanese ink-wash Kanagawa | `tokyonight` | Tokyo Night dark blue-purple |
| `lucent-orng` | OpenCode bright orange tones | `vercel` | Vercel high-contrast black & white |
| `vesper` | Vesper soft low-saturation | `zenburn` | Zenburn low-contrast eye-friendly |

---

## How the `system` Theme Works

`system` is built for users who don't want to maintain two separate color schemes and want the TUI to blend straight into their terminal:

- **Non-blocking probe after the first frame**: After rendering the first frame, the TUI queries the terminal for its 16-color ANSI palette and default foreground/background colors, then caches the result locally so subsequent launches apply it immediately without flashing.
- **Automatic dark/light detection and 12-step grayscale**: Infers `dark` or `light` from terminal background luminance and generates a 12-step grayscale ramp along with subtle diff overlay backgrounds anchored to your terminal background.
- **Preserves native terminal background**: The primary `background` uses a transparent color (`alpha = 0`), letting your terminal's native background color or translucent blur show through cleanly.
- **Dynamic tracking with terminal mode changes**: Whenever your terminal sends a light/dark mode change notification (`\x1b[?997;1n` / `\x1b[?997;2n`) or the process receives `SIGUSR2`, OpenCode re-probes the palette and refreshes immediately.

If you connect from an older terminal that doesn't support palette queries, selecting `system` automatically falls back to a custom `system.json` (if one exists) or the built-in `opencode` theme.

---

## Configuring the Default Theme (`cli.json`) and v1 Migration

<AdInArticle />

Starting in OpenCode v2, all CLI/TUI interface settings live in **`~/.config/opencode/cli.json`** (replacing v1's `tui.json` / `tui.jsonc`), with JSONC comment and trailing-comma support.

The path follows the XDG specification (`$XDG_CONFIG_HOME/opencode/cli.json`). You can also override the configuration directory with `OPENCODE_CONFIG_DIR`, or inject runtime JSON overrides merged on top via `OPENCODE_CLI_CONFIG_CONTENT`.

### Setting the Theme and Color Mode in `cli.json`

In `v2.5.1`, `theme` has upgraded from a plain string to an **object**, letting you specify both the theme name and the color mode together:

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "theme": {
    "name": "tokyonight", // Theme name; set to "system" to adapt to your terminal
    "mode": "system"      // "system" (default, follows terminal) | "dark" | "light"
  }
}
```

No restart is needed after saving: the TUI includes a built-in file watcher (which also tracks symlink target directories), so any change to `cli.json` hot-reloads automatically.

::: info 🔄 Migrating from v1 `tui.json` / `opencode.json`
- **Automatic migration**: If `~/.config/opencode/cli.json` does not exist yet, launching OpenCode v2 automatically reads the legacy `tui.json` in the same directory along with `~/.local/state/opencode/kv.json`, converts those settings, and writes `cli.json`:
  - `theme` in `tui.json` (or `theme` in `kv.json`) → `theme.name`
  - `theme_mode_lock` in `kv.json` → `theme.mode`
  - `scroll_speed` / `scroll_acceleration.enabled` → `scroll.speed` / `scroll.acceleration`
  - `diff_style: "stacked"` → `diffs.view: "unified"`
- **Legacy paths are no longer read**: At runtime, v2 only reads `cli.json`. It no longer reads `tui.json` / `tui.jsonc`, nor does it read `theme` or `tui.theme` from the server config `opencode.json`.
:::

---

## Custom Themes

### Storage Paths and Loading Priority

Custom theme files use the `.json` extension (regular files or symlinks), and the theme ID is the filename without `.json`. Loading priority runs from **lowest to highest** (later entries override earlier ones):

1. **Built-in static themes**: The 34 built-in themes (`DEFAULT_THEMES` + `opencode` + `opencode-classic`)
2. **Global theme directory**: `~/.config/opencode/themes/*.json` (respects `$XDG_CONFIG_HOME` or `OPENCODE_CONFIG_DIR`)
3. **Project `.opencode/themes/*.json` along the directory tree**: Scanned downward from the filesystem root to the current working directory—**the closer to the current directory, the later it loads and the higher its priority**
4. **Dynamically generated `system` theme**: When the terminal returns a usable palette, the generated `system` theme takes precedence over a custom `system.json`

A file with the same name directly overrides the built-in theme. For example, saving a custom file to `~/.config/opencode/themes/tokyonight.json` lets you tweak the built-in `tokyonight` theme.

```bash
# Create a user-global theme
mkdir -p ~/.config/opencode/themes
vim ~/.config/opencode/themes/my-theme.json

# Or create a project-specific theme
mkdir -p .opencode/themes
vim .opencode/themes/my-theme.json
```

::: tip 💡 Hot Refresh and Fault Tolerance
- After editing an existing custom theme JSON file, send a `SIGUSR2` signal to the running OpenCode TUI process to rescan theme files without exiting your session.
- If a custom theme JSON has an invalid field or references a missing color, the TUI won't crash—it displays an error toast (`Failed to load theme: <name>`) and automatically falls back to `opencode`.
:::

### Two Valid Schemas for Custom Themes

The `v2.5.1` theme loader recognizes two formats (both use `"$schema": "https://opencode.ai/theme.json"`):

- **Native v2 format (recommended)**: Top-level `base` plus at least one mode (`light` and/or `dark`), built around 9-step color scales and semantic tokens for full control over dialog surfaces, find highlights, and interactive button states.
- **v1-compatible format (lightweight quick start)**: Top-level `theme` (plus optional `defs`), automatically converted into v2 tokens at load time by `@opencode/theme/tui` so legacy theme files keep working with zero edits.

### Option 1: Native v2 Theme Schema (Recommended)

v2 themes place shared token mappings inside `base` and mode-specific color scales inside `light` / `dark` (you can define a single mode or both):

- **Color value syntax**: Supports Hex (`#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`), `"transparent"`, and `$` path references (such as `"$hue.neutral.100"`, `"$text.base"`, `"$background.raised.base"`).
- **Required color scales (`hue`)**: Define any custom color families inside `light` / `dark` (each family has 9 Hex stops from `100` to `900`), and **always provide three semantic hues**: `accent`, `interactive`, and `neutral` (which can alias another family via `"$hue.blue"`).
- **Shared tokens (`base`)**:
  - `categorical`: Non-empty array of hue names (e.g., `["blue", "purple", "green", "orange", "red"]`); the 1st colors `@Agent` mentions and the 2nd colors `/Skill` mentions
  - `text`: `base`, `muted`, optional `faint` / `selection`, plus `action.{primary,secondary,destructive}`, `formfield`, and `feedback.{error,warning,success,info}`
  - `background`: `base`, optional `selection`, `raised.{base,high,max}`, plus `action`, `formfield`, and `feedback`
  - State token keys: `action.*` and `formfield` support `base` along with optional `$hovered`, `$focused`, `$pressed`, `$selected`, and `$disabled`
  - `border.base`, `scrollbar.base`
  - `diff`: `text.{added,removed,context,hunkHeader}`, `background.{added,removed,context}`, `highlight.{added,removed}`, `lineNumber.{text,background.{added,removed}}`
  - `find` (optional): In-session search highlights `text.current` and `background.{match,current}` (falls back to `raised.max` and the focused primary color when omitted)
  - `syntax` (9 entries): `comment`, `keyword`, `function`, `variable`, `string`, `number`, `type`, `operator`, `punctuation` (Hex or `$hue.<name>.<step>` only)
  - `markdown` (14 entries): `text`, `heading`, `link`, `linkText`, `code`, `blockQuote`, `emphasis`, `strong`, `horizontalRule`, `listItem`, `listEnumeration`, `image`, `imageText`, `codeBlock` (Hex or `$hue.<name>.<step>` only)
  - `@dialog` (optional): Scoped overrides for dialog surfaces, which may also nest `@footer` to override the dialog footer bar

**Minimal yet structurally complete v2 dark theme skeleton** (in practice, the fastest workflow is copying `packages/tui/src/theme/assets/v2/opencode.json` from the source and editing its colors):

```jsonc
{
  "$schema": "https://opencode.ai/theme.json",
  "base": {
    "categorical": ["blue", "green", "red"],
    "text": {
      "base": "$hue.neutral.100",
      "muted": "$hue.neutral.300",
      "action": {
        "primary": { "base": "$text.base", "$focused": "$text.base", "$selected": "$hue.interactive.400", "$disabled": "$text.muted" },
        "secondary": { "base": "$text.muted", "$hovered": "$text.base" },
        "destructive": { "base": "$hue.neutral.900", "$disabled": "$text.muted" }
      },
      "formfield": { "base": "$text.base", "$focused": "$hue.interactive.400", "$disabled": "$text.muted" },
      "feedback": {
        "error": { "base": "$hue.red.400" },
        "warning": { "base": "#f5a742" },
        "success": { "base": "$hue.green.400" },
        "info": { "base": "$hue.blue.400" }
      }
    },
    "background": {
      "base": "$hue.neutral.900",
      "raised": { "base": "$hue.neutral.700", "high": "$hue.neutral.600", "max": "$hue.neutral.500" },
      "action": {
        "primary": { "base": "transparent", "$hovered": "$hue.neutral.700", "$focused": "$hue.interactive.600" },
        "secondary": { "base": "transparent" },
        "destructive": { "base": "$hue.red.400" }
      },
      "formfield": { "base": "$background.base" },
      "feedback": {
        "error": { "base": "$background.base" },
        "warning": { "base": "$background.base" },
        "success": { "base": "$background.base" },
        "info": { "base": "$background.base" }
      }
    },
    "border": { "base": "#484848" },
    "scrollbar": { "base": "#606060" },
    "diff": {
      "text": { "added": "#4fd6be", "removed": "#c53b53", "context": "#828bb8", "hunkHeader": "#828bb8" },
      "background": { "added": "#20303b", "removed": "#37222c", "context": "$hue.neutral.700" },
      "highlight": { "added": "#b8db87", "removed": "#e26a75" },
      "lineNumber": { "text": "#8f8f8f", "background": { "added": "#1b2b34", "removed": "#2d1f26" } }
    },
    "syntax": {
      "comment": "#808080", "keyword": "#9d7cd8", "function": "#fab283",
      "variable": "#e06c75", "string": "#7fd88f", "number": "#f5a742",
      "type": "#e5c07b", "operator": "#56b6c2", "punctuation": "#eeeeee"
    },
    "markdown": {
      "text": "#eeeeee", "heading": "#9d7cd8", "link": "#fab283", "linkText": "#56b6c2",
      "code": "#7fd88f", "blockQuote": "#e5c07b", "emphasis": "#e5c07b", "strong": "#f5a742",
      "horizontalRule": "#808080", "listItem": "#fab283", "listEnumeration": "#56b6c2",
      "image": "#fab283", "imageText": "#56b6c2", "codeBlock": "#eeeeee"
    }
  },
  "dark": {
    "hue": {
      "gray": {
        "100": "#ffffff", "200": "#b0b0b0", "300": "#808080", "400": "#444444", "500": "#303030",
        "600": "#202020", "700": "#141414", "800": "#101010", "900": "#080808"
      },
      "blue": {
        "100": "#f1f4ff", "200": "#93a2b7", "300": "#6d7a8d", "400": "#7699fe", "500": "#426097",
        "600": "#23344b", "700": "#162333", "800": "#0d1621", "900": "#050a12"
      },
      "red": {
        "100": "#fff2f2", "200": "#b09492", "300": "#90706f", "400": "#ef6c6c", "500": "#90494a",
        "600": "#4a2e2e", "700": "#2e1f1f", "800": "#1a1313", "900": "#0d0909"
      },
      "green": {
        "100": "#f1f1f1", "200": "#c5cfc5", "300": "#8f9c8f", "400": "#9ee77a", "500": "#499049",
        "600": "#2c422c", "700": "#1f2e1f", "800": "#131a13", "900": "#090d09"
      },
      "accent": "$hue.blue",
      "interactive": "$hue.blue",
      "neutral": "$hue.gray"
    }
  }
}
```

### Option 2: v1-Compatible Theme Format (Quick Tweaks / Legacy Themes)

If you just want to put together a quick palette or already have a v1 theme JSON file, the classic `defs` + `theme` format remains fully supported:

```jsonc
{
  "$schema": "https://opencode.ai/theme.json",
  "defs": {
    "nord0": "#2E3440",
    "nord4": "#D8DEE9",
    "nord8": "#88C0D0",
    "nord11": "#BF616A",
    "nord14": "#A3BE8C"
  },
  "theme": {
    "primary": { "dark": "nord8", "light": "#5E81AC" },
    "secondary": "#81A1C1",
    "accent": "nord8",
    "error": "nord11",
    "warning": "#EBCB8B",
    "success": "nord14",
    "info": "nord8",
    "text": { "dark": "nord4", "light": "nord0" },
    "textMuted": "#7B88A1",
    "background": { "dark": "nord0", "light": "#ECEFF4" }
    // ... remaining required properties
  }
}
```

**Supported color values in the v1-compatible format**:

| Format | Example | Description |
| --- | --- | --- |
| Hex | `"#ffffff"` | Standard hexadecimal color |
| ANSI | `3` | 0–255 ANSI color code |
| Reference | `"nord8"` | References a color defined in `defs` or in the same file's `theme` object |
| Dark/Light variant | `{"dark": "#000", "light": "#fff"}` | Separate values for dark and light modes (single values are also allowed—objects are not mandatory) |
| Transparent / None | `"none"` or `"transparent"` | Uses the terminal's default background (transparent) |

::: details View complete v1-compatible property list
Per the v1 type definition, every property except the three optional ones (`selectedListItemText`, `backgroundMenu`, and `thinkingOpacity`) is required—make sure each resolves to a valid color (the v2 converter reads these keys one by one):

- **Base colors**: `primary`, `secondary`, `accent`, `error`, `warning`, `success`, `info`
- **Text & backgrounds**: `text`, `textMuted`, `background`, `backgroundPanel`, `backgroundElement`, optional `selectedListItemText`, optional `backgroundMenu`, optional `thinkingOpacity` (default `0.6`)
- **Borders**: `border`, `borderActive`, `borderSubtle`
- **Diff view**: `diffAdded`, `diffRemoved`, `diffContext`, `diffHunkHeader`, `diffHighlightAdded`, `diffHighlightRemoved`, `diffAddedBg`, `diffRemovedBg`, `diffContextBg`, `diffLineNumber`, `diffAddedLineNumberBg`, `diffRemovedLineNumberBg`
- **Markdown rendering**: `markdownText`, `markdownHeading`, `markdownLink`, `markdownLinkText`, `markdownCode`, `markdownBlockQuote`, `markdownEmph`, `markdownStrong`, `markdownHorizontalRule`, `markdownListItem`, `markdownListEnumeration`, `markdownImage`, `markdownImageText`, `markdownCodeBlock`
- **Syntax highlighting**: `syntaxComment`, `syntaxKeyword`, `syntaxFunction`, `syntaxVariable`, `syntaxString`, `syntaxNumber`, `syntaxType`, `syntaxOperator`, `syntaxPunctuation`
:::

---

## TUI Scrolling, Diff Styles, and Appearance Settings

Alongside `theme`, TUI scrolling feel and diff layout also use nested objects at the top level of `~/.config/opencode/cli.json` in `v2.5.1`. You can adjust `theme`, `animations`, `scroll.*`, and `diffs.view` / `wrap` / `tree` / `single` visually inside `/settings`; `diffs.fullscreen`, `diffs.source`, and `cursor` are configured by editing `cli.json` directly:

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "theme": {
    "name": "opencode",
    "mode": "system"
  },
  // Scroll behavior (replaces v1 scroll_speed / scroll_acceleration)
  "scroll": {
    "speed": 3,           // Lines per scroll wheel step; default 3, minimum 0.001
    "acceleration": false // When true, enables macOS-style scroll acceleration and overrides speed
  },
  // Diff display behavior (replaces v1 diff_style)
  "diffs": {
    "view": "auto",       // "auto" (adapts to width) | "split" | "unified"
    "wrap": "word",       // "word" (word wrap) | "none"
    "tree": true,         // Show left file tree
    "single": false,      // When true, display only one file patch at a time
    "source": "branch"    // Default diff source: "branch" | "committed" | "working" | "turn"
  },
  // UI animations and terminal cursor appearance
  "animations": false,
  "cursor": {
    "style": "block",     // "block" | "underline" | "line" | "default"
    "blinking": true      // Ignored when style is "default" (keeps native terminal setting)
  }
}
```

**Common appearance settings quick reference**:

| Field Path | Type | Default | Description |
| --- | --- | --- | --- |
| `theme.name` | `string` | `"opencode"` | Active TUI theme name |
| `theme.mode` | `"system"` \| `"dark"` \| `"light"` | `"system"` | Color mode; `"system"` follows the terminal |
| `scroll.speed` | `number` | `3` | Scroll step distance (minimum `0.001`) |
| `scroll.acceleration` | `boolean` | `false` | Enables macOS-style scroll acceleration; ignores `scroll.speed` when enabled |
| `diffs.view` | `"auto"` \| `"split"` \| `"unified"` | `"auto"` | Diff layout (legacy `diff_style: "stacked"` maps to `"unified"`) |
| `diffs.wrap` | `"word"` \| `"none"` | `"word"` | Long-line wrapping mode in diffs |
| `diffs.tree` | `boolean` | `true` | Whether to display the diff file tree |
| `diffs.single` | `boolean` | `false` | Whether to show only the currently selected file's patch at a time |
| `diffs.fullscreen` | `boolean` | `false` | Whether to open the diff panel in fullscreen (remembers your last toggle) |
| `diffs.source` | `"branch"` \| `"committed"` \| `"working"` \| `"turn"` | `"branch"` | Default source when opening the Diff Viewer |
| `animations` | `boolean` | `false` | Whether to enable UI transitions and loading animations |
| `cursor.style` | `"block"` \| `"underline"` \| `"line"` \| `"default"` | `"block"` | Cursor shape in the input area |
| `cursor.blinking` | `boolean` | `true` | Whether the cursor blinks (ignored when `style` is `"default"`) |

---

## Connecting to OpenCode Desktop: 47 WCAG 2.2 Theme Palettes

If you also work in **OpenCode Desktop**, its theme system is independent of the terminal's `cli.json` and tailored for a graphical workbench (see [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app) for the full walkthrough):

- **Visual picker & pop-out Settings window**: Press <kbd>Cmd</kbd>+<kbd>,</kbd> (<kbd>Ctrl</kbd>+<kbd>,</kbd> on Windows/Linux) to open **Settings › Appearance**, or press <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>,</kbd> (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>,</kbd>) to pop Settings out into a standalone window so you can watch the main workspace update live as you tune colors.
- **47 WCAG 2.2–calibrated themes**: Anchored on the default theme `OC-2` (displayed in the UI as `OpenCode`), including 35 calibrated classic themes plus 11 newly curated themes (`Modus`, `Alabaster`, `VS Code`, `Cyberdream`, `Poimandres`, `Oxocarbon`, `Sakura`, `Espresso`, `Witch Hazel`, `E-Ink`, `Dune`)—every single one supporting both dark and light modes.
- **5-color Theme Swatch + live search preview**: Each theme displays a 5-color preview strip (`sidebar` / `stage` / `surface` / `primary` / `accent`) with a minimum `3.2` contrast floor. Type to filter and step through results with the arrow keys for instant live previews; press `Enter` to confirm or `Esc` to revert.
- **Independent three-role fonts**: Set separate fonts for the UI (default `Inter`), code blocks (default `OpenMono`), and built-in terminal (default `OpenMono` with bundled Nerd Font icons).
- **Desktop custom theme extensions**: To distribute a custom team theme to Desktop users, inject themes conforming to the `https://opencode.ai/desktop-theme.json` Schema via the `Theme` extension point in the GUI Plugin SDK (`@opencode/plugin/gui`), which automatically generates 5-color swatches (see [5.12a Plugin Basics](/en/5-advanced/12a-plugins-basics) to get started).

---

## External Editor Setup

When drafting long prompts in the TUI, you can open your preferred external editor with a single command. OpenCode checks environment variables in **`$VISUAL` → `$EDITOR`** order:

```bash
# Add one of these to ~/.zshrc or ~/.bashrc
export VISUAL="code --wait"    # VS Code
export VISUAL="cursor --wait"  # Cursor
export EDITOR="vim"            # Vim
export EDITOR="nano"           # Nano
```

Open the external editor from the TUI:

- Run the `/editor` slash command
- Or press the default shortcut: <kbd>Ctrl</kbd>+<kbd>X</kbd> → release → <kbd>E</kbd> (`prompt.editor`)

> **Note**: GUI editors like VS Code and Cursor must include the `--wait` flag; otherwise the command returns immediately and OpenCode won't receive the text you just wrote.

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Colors look washed out or noticeably off | Terminal does not have 24-bit truecolor enabled | Check `echo $COLORTERM` and add `export COLORTERM=truecolor` to your shell config |
| Pressing `Ctrl+X` → `T` opens the terminal instead of themes | In `v2.5.1`, `<leader>t` was reassigned to `terminal.toggle` | Use `/themes` to switch themes, or bind a custom key to `theme.switch` in `cli.json` |
| `/theme` reports command not found | The slash command is plural | Use `/themes` |
| Editing `theme` in `tui.json` or `opencode.json` has no effect | The v2 TUI only reads `cli.json`, and `theme` is now an object | Write `"theme": { "name": "..." }` in `~/.config/opencode/cli.json` |
| Custom theme fails to load or shows an error toast | Wrong directory, missing `.json` extension, or missing required Schema fields | Place it in `~/.config/opencode/themes/` or `.opencode/themes/`, and verify fields/references against the v2 or v1 Schema |
| Edits to a custom theme file don't appear in the TUI | Theme files are scanned at startup rather than continuously polled | Send `SIGUSR2` to the TUI process to hot-reload, or restart the TUI |
| `/editor` won't open or returns blank immediately | `$VISUAL` / `$EDITOR` is unset, or a GUI editor is missing `--wait` | Set `export VISUAL="code --wait"` or `export EDITOR="vim"` |
| Changing `scroll.speed` has no effect | `scroll.acceleration: true` is also enabled | Set `scroll.acceleration` to `false` so `scroll.speed` takes effect |

---

## Lesson Summary

You learned how to:

1. Switch among 34 built-in static TUI themes and the adaptive `system` theme via `/themes`, the command palette, and `/settings`
2. Configure `theme`, `scroll`, `diffs`, and `cursor` as structured objects in `~/.config/opencode/cli.json`, and understand automatic migration from v1 `tui.json`
3. Manage custom theme storage paths, loading priority, and both the native v2 color-scale Schema and v1-compatible format
4. Pair TUI appearance settings with OpenCode Desktop's 47 WCAG 2.2 theme palettes, three-role fonts, and `$VISUAL` / `$EDITOR` external editor workflows

---

## Related Lessons

- [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app) - Deep dive into 47 WCAG 2.2 theme palettes, pop-out Settings, and the built-in browser
- [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) - Understand the separation of responsibilities between `opencode.json` and `cli.json`
- [5.6b Keybindings](/en/5-advanced/06b-keybinds) - Customize `theme.switch` and 250+ TUI keybindings
- [Keyboard Shortcuts Reference](/en/appendix/keybinds) - Complete printable reference for TUI and Desktop shortcuts
- [5.12a Plugin Basics](/en/5-advanced/12a-plugins-basics) - Inject custom themes into Desktop through GUI plugins

---

## Next Lesson Preview

> In the next lesson, you'll master keyboard shortcut customization: learn OpenCode v2.5.1's dot-notation key names and craft a conflict-free layout.

→ [5.6b Keybindings](/en/5-advanced/06b-keybinds)

---

## Appendix: Source Reference

<details>
<summary><strong>Click to expand source locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| `cli.json` path loading, environment overrides, and migration entry point | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L26-L81) | 26-81 |
| `cli.json` JSON Schema URL definition | [`packages/cli/src/config/schema.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/schema.ts#L4-L10) | 4-10 |
| Automatic `tui.json` / `kv.json` to `cli.json` migration logic | [`packages/cli/src/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/migrate.ts#L160-L258) | 160-258 |
| `OPENCODE_CONFIG_DIR` global config directory override | [`packages/cli/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/index.ts#L159-L166) | 159-166 |
| XDG global config and state root definitions | [`packages/util/src/global-roots.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/global-roots.ts#L4-L19) | 4-19 |
| TUI `theme` / `scroll` / `diffs` / `cursor` Schema and live file hot-reload | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L61-L131) / [`#L375-L401`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L375-L401) | 61-131, 375-401 |
| TUI `/themes`, color-mode toggle, lock, and `/settings` command registration | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1070-L1080) / [`#L1155-L1185`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1155-L1185) | 1070-1080, 1155-1185 |
| TUI theme picker and live preview modal | [`packages/tui/src/component/dialog-theme-list.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-theme-list.tsx#L7-L55) | 7-55 |
| TUI `/settings` appearance, diff, and scroll setting defaults | [`packages/tui/src/component/dialog-config.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-config.tsx#L30-L51) / [`#L204-L263`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-config.tsx#L204-L263) | 30-51, 204-263 |
| Built-in TUI theme merge priority and v2/v1 parser entry point | [`packages/tui/src/theme/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/theme/index.ts#L28-L100) | 28-100 |
| 32 classic built-in themes manifest (`DEFAULT_THEMES`) | [`packages/tui/src/theme/v1.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/theme/v1.ts#L37-L70) | 37-70 |
| Custom theme directory discovery and root-to-cwd precedence ordering | [`packages/tui/src/theme/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/theme/discovery.ts#L4-L21) / [`packages/tui/src/util/config-directories.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/util/config-directories.ts#L4-L45) | 4-21, 4-45 |
| Adaptive `system` theme and 12-step grayscale generation | [`packages/tui/src/theme/system.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/theme/system.ts#L4-L99) | 4-99 |
| Terminal palette probing, color-mode notifications, `SIGUSR2` refresh, and fallback | [`packages/tui/src/context/theme.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/context/theme.tsx#L76-L84) / [`#L141-L242`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/context/theme.tsx#L141-L242) / [`#L287-L327`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/context/theme.tsx#L287-L327) | 76-84, 141-242, 287-327 |
| Theme load-failure toast notification | [`packages/tui/src/component/theme-error-toast.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/theme-error-toast.tsx#L5-L20) | 5-20 |
| Complete native v2 TUI theme Schema | [`packages/theme/src/tui/schema.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/theme/src/tui/schema.ts#L1-L325) | 1-325 |
| v1-compatible theme JSON type definitions | [`packages/theme/src/tui/v1.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/theme/src/tui/v1.ts#L3-L76) | 3-76 |
| TUI scroll speed and acceleration override logic | [`packages/tui/src/util/scroll.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/util/scroll.ts#L20-L29) | 20-29 |
| External editor `$VISUAL` / `$EDITOR` launcher implementation | [`packages/tui/src/editor.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/editor.ts#L14-L39) | 14-39 |
| Desktop 47 built-in theme registry and 5-color swatch contrast rules | [`packages/ui/src/theme/context.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ui/src/theme/context.tsx#L54-L127) / [`packages/ui/src/theme/swatch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ui/src/theme/swatch.ts#L6-L332) | 54-127, 6-332 |
| Desktop theme JSON Schema and searchable swatch picker | [`packages/ui/src/theme/desktop-theme.schema.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ui/src/theme/desktop-theme.schema.json#L1-L30) / [`packages/app/src/settings/appearance/theme-picker.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/appearance/theme-picker.tsx#L30-L223) | 1-30, 30-223 |

**Key Constants and Functions**:
- `SchemaURL = "https://opencode.ai/v2/cli.json"`: Schema URL for the v2 CLI configuration file
- `DEFAULT_THEMES`: Registry of 32 classic built-in static TUI themes (supplemented by native v2 `opencode`, `opencode-classic`, and dynamic `system`)
- `discoverThemes()` / `configDirectories()`: Scans custom themes in order from the global config directory followed by `.opencode/themes/` walking from root to the current directory
- `generateSystem()`: Builds a 12-step grayscale ramp and adaptive `system` theme from the terminal's 16-color ANSI palette
- `getScrollAcceleration()`: Returns `MacOSScrollAccel` when `scroll.acceleration` is enabled, otherwise scrolls by `scroll.speed` (default `3`)

</details>
