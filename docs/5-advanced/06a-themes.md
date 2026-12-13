---
title: "5.6a 主题系统"
subtitle: "定制 TUI 与 Desktop 的视觉体验"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.6a"
duration: "15 分钟"
practice: "15 分钟"
level: "进阶"
description: "学习 OpenCode v2.5.1 主题系统：在 cli.json 配置 34 款 TUI 内置静态主题与自适应 system 主题、编写 v2/v1 自定义主题 JSON，并衔接 Desktop 47 款 WCAG 2.2 主题色板。"
tags:
  - "主题"
  - "外观"
  - "TUI"
  - "Desktop"
prerequisite:
  - "5.1 配置全解"
---

# 5.6a 主题系统

> 34 款 TUI 内置静态主题 + 终端自适应 `system` 主题随意切换，桌面端还自带 47 款 WCAG 2.2 校准主题色板（已对齐 OpenCode `v2.5.1`）。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/06a-themes-notes.mini.webp" alt="主题系统学霸笔记" data-zoom-src="/images/5-advanced/06a-themes-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 用 `/themes`、命令面板或 `/settings` 实时预览并切换 TUI 主题与明暗模式
- 在 `~/.config/opencode/cli.json` 中配置默认主题、滚动、Diff 布局与光标外观，并理清从 v1 `tui.json` 的迁移方式
- 理解自定义主题文件的存放路径与加载优先级，按 v2 色阶 Schema 或兼容的 v1 格式编写专属主题
- 配合外部编辑器编写长提示词，并衔接 OpenCode Desktop 的 47 款 WCAG 2.2 主题色板与三角色字体设置

---

## 终端要求

TUI 主题需要终端支持 **truecolor（24 位真彩色）**：

```bash
# 检查终端是否开启 truecolor
echo $COLORTERM  # 应输出 truecolor 或 24bit

# 如未输出，可添加到 ~/.zshrc 或 ~/.bashrc
export COLORTERM=truecolor
```

**兼容性说明**：

- 支持：iTerm2、Alacritty、Kitty、Windows Terminal、GNOME Terminal（新版）
- 不支持 truecolor 时，颜色会降级为 256 色近似值

---

## 切换主题与明暗模式

在 OpenCode `v2.5.1` 的 TUI 中，有三种入口可以实时预览和切换主题：

1. **斜杠命令（最直接）**：在输入框输入 `/themes`（注意末尾带 `s`，`/theme` 不存在），弹出可搜索的主题选择器。
2. **命令面板**：按 <kbd>Ctrl</kbd>+<kbd>P</kbd> 打开命令面板，搜索 **Switch theme**（`theme.switch`）即可打开同一个主题选择器；命令面板同时索引了内置设置项，搜索 **Theme** 或 **Color mode** 能直接跳转到设置面板对应条目。
3. **内置设置面板**：输入 `/settings` 打开设置弹窗，在 **Appearance** 分类下直接修改 **Theme**（`theme.name`）和 **Color mode**（`theme.mode`：`system` / `dark` / `light`）。

另外两条明暗模式命令**只走快捷键、不出现在命令面板里**，默认均未绑定按键，需要时在 `cli.json` 的 `keybinds` 中自行绑定：

- `theme.switch_mode`（Switch to light/dark mode）：在当前主题支持的深色 / 浅色模式间切换
- `theme.mode.lock`（Lock / Unlock theme mode）：锁定当前明暗模式（写入 `theme.mode`），或解锁恢复跟随终端（写回 `"system"`）

打开主题选择器后，直接键入关键词过滤或用方向键上下移动，**整个界面会实时预览**；满意按 <kbd>Enter</kbd> 确认并自动写入 `cli.json`，不满意按 <kbd>Esc</kbd> 立刻还原。

::: tip 💡 注意 v2 快捷键变化
在 OpenCode `v2.5.1` 中，旧版用于打开主题列表的 `<leader>t`（`Ctrl+X` → `T`）已让位给持久化终端面板 **`terminal.toggle`**；`theme.switch`、`theme.switch_mode`、`theme.mode.lock` 默认均为 `"none"`（未绑定快捷键）。

如果你习惯一键切主题，可以在 `~/.config/opencode/cli.json` 的 `keybinds` 里给 `theme.switch` 绑一个不冲突的键（例如 `"alt+t"` 或 `"<leader>T"`），完整键位定制见 [5.6b 快捷键](/5-advanced/06b-keybinds) 与 [快捷键速查表](/appendix/keybinds)。
:::

---

## TUI 内置主题清单

OpenCode `v2.5.1` TUI 共内置 **34 款静态主题**（2 款 v2 原生主题 + 32 款经典内置主题），再加上根据终端配色动态生成的 `system` 主题，列表中共 **35 项**。

### v2 原生与自适应主题（3 款）

| 主题 ID | 风格说明 | 备注 |
| --- | --- | --- |
| `opencode` | v2 全新默认主题，中性灰阶搭配蓝色强调色，支持深 / 浅双模式 | 原过渡名 `opencode2` 自动映射到此主题 |
| `opencode-classic` | 保留下来的原 v1 经典 OpenCode 主题：深色模式紫色强调 + 橙色交互，浅色模式橙色强调 + 蓝色交互 | 怀念旧版配色时可随时切回 |
| `system` | 自适应当前终端的 16 色 ANSI 调色板与默认前景 / 背景色 | 探测不到终端调色板时回退自定义 `system.json` 或 `opencode` |

### 经典内置主题（32 款）

以下 32 款静态主题由 OpenCode 内置并在加载时自动映射到 v2 Token 体系，开箱即用：

| 主题 ID | 风格 | 主题 ID | 风格 |
| --- | --- | --- | --- |
| `aura` | 暗色，霓虹紫调 | `material` | Material Design 配色 |
| `ayu` | Ayu 风格 | `matrix` | 经典黑客绿 |
| `carbonfox` | Nightfox Carbonfox 暗色 | `mercury` | 银灰极简风 |
| `catppuccin` | Catppuccin Mocha 柔和粉调 | `monokai` | 经典 Monokai 高饱和配色 |
| `catppuccin-frappe` | Catppuccin Frappe 变体 | `nightowl` | Night Owl 夜间护眼 |
| `catppuccin-macchiato` | Catppuccin Macchiato 变体 | `nord` | 北欧冷色调 |
| `cobalt2` | Cobalt2 钴蓝调 | `one-dark` | Atom One Dark 风格 |
| `cursor` | Cursor 编辑器风格 | `orng` | OpenCode 橙色变体 |
| `dracula` | Dracula 紫粉暗色 | `osaka-jade` | 翡翠绿暗色调 |
| `everforest` | Everforest 自然护眼绿 | `palenight` | Palenight 紫蓝暗色 |
| `flexoki` | Flexoki 柔和墨水调 | `rosepine` | Rose Pine 玫瑰暗色 |
| `github` | GitHub 风格 | `solarized` | 经典 Solarized 配色 |
| `gruvbox` | Gruvbox 复古暖调 | `synthwave84` | Synthwave '84 复古霓虹 |
| `kanagawa` | 日式水墨 Kanagawa | `tokyonight` | Tokyo Night 蓝紫暗色 |
| `lucent-orng` | OpenCode 明亮橙色调 | `vercel` | Vercel 黑白高对比风 |
| `vesper` | Vesper 柔和低饱和 | `zenburn` | Zenburn 低对比度护眼 |

---

## System 主题原理

`system` 是专为「不想额外配两套颜色、希望 TUI 直接融入终端」准备的自适应主题：

- **首帧后无阻塞探测**：TUI 在首帧渲染后向终端查询 16 色 ANSI 调色板和默认前景 / 背景色，并把探测结果缓存到本地存储，下次启动能立即套用而不闪烁。
- **自动推导明暗与 12 级灰度**：根据终端背景亮度自动判断 `dark` / `light`，并围绕终端背景生成 12 级灰度与柔和的 Diff 叠加底色。
- **保留终端原生背景**：主背景 `background` 使用透明色（`alpha = 0`），直接透出你的终端背景色或透明毛玻璃效果。
- **跟随终端动态切换**：当终端上报明暗模式切换通知（`\x1b[?997;1n` / `\x1b[?997;2n`）或进程收到 `SIGUSR2` 信号时，OpenCode 会重新探测调色板并即时刷新。

如果你连着不支持调色板查询的旧终端，选择 `system` 时会自动回退到自定义的 `system.json`（若存在）或内置的 `opencode` 主题。

---

## 配置默认主题（`cli.json`）与 v1 迁移

<AdInArticle />

从 OpenCode v2 开始，所有 CLI / TUI 界面配置统一保存在 **`~/.config/opencode/cli.json`**（取代 v1 时代的 `tui.json` / `tui.jsonc`），支持 JSONC 注释与尾逗号。

路径遵循 XDG 规范（`$XDG_CONFIG_HOME/opencode/cli.json`），也可以通过环境变量 `OPENCODE_CONFIG_DIR` 覆盖配置目录，或通过 `OPENCODE_CLI_CONFIG_CONTENT` 注入 JSON 内容进行运行时覆盖合并。

### 在 `cli.json` 中设置主题与明暗模式

在 v2.5.1 中，`theme` 从旧版纯字符串升级为**对象结构**，可同时指定主题名与明暗模式：

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "theme": {
    "name": "tokyonight", // 主题名称，设为 "system" 则自适应终端
    "mode": "system"      // "system"（默认，跟随终端）| "dark" | "light"
  }
}
```

保存文件后无需重启 OpenCode：TUI 内置了文件监听（同时跟踪软链接目标目录），`cli.json` 一旦改动就会自动热重载。

::: info 🔄 从 v1 的 `tui.json` / `opencode.json` 迁移
- **自动迁移**：如果 `~/.config/opencode/cli.json` 尚不存在，启动 OpenCode v2 会自动读取同目录下的旧版 `tui.json` 以及状态目录（`~/.local/state/opencode/kv.json`），把旧版设置转换并生成 `cli.json`：
  - `tui.json` 的 `theme`（或 `kv.json` 的 `theme`） → `theme.name`
  - `kv.json` 的 `theme_mode_lock` → `theme.mode`
  - `scroll_speed` / `scroll_acceleration.enabled` → `scroll.speed` / `scroll.acceleration`
  - `diff_style: "stacked"` → `diffs.view: "unified"`
- **不再读取旧位置**：v2 运行期只认 `cli.json`，不再读取 `tui.json` / `tui.jsonc`，也不会从服务端主配置 `opencode.json` 里读取 `theme` 或 `tui.theme`。
:::

---

## 自定义主题

### 存放路径与加载优先级

自定义主题文件为 `.json`（支持普通文件或符号链接），主题 ID 就是去掉 `.json` 后的文件名。加载优先级**从低到高**（后加载覆盖先加载）：

1. **内置静态主题**：34 套内置主题（`DEFAULT_THEMES` + `opencode` + `opencode-classic`）
2. **全局主题目录**：`~/.config/opencode/themes/*.json`（受 `$XDG_CONFIG_HOME` 或 `OPENCODE_CONFIG_DIR` 影响）
3. **沿途项目 `.opencode/themes/*.json`**：从文件系统根目录逐层扫描到当前工作目录，**越靠近当前目录越后加载、优先级越高**
4. **终端动态生成的 `system` 主题**：终端成功返回可用调色板时，生成的 `system` 主题优先级高于自定义 `system.json`

同名文件会直接覆盖内置主题，例如把自定义文件保存为 `~/.config/opencode/themes/tokyonight.json` 就能微调内置的 `tokyonight`。

```bash
# 创建用户全局主题
mkdir -p ~/.config/opencode/themes
vim ~/.config/opencode/themes/my-theme.json

# 或创建项目专属主题
mkdir -p .opencode/themes
vim .opencode/themes/my-theme.json
```

::: tip 💡 热刷新与容错保护
- 修改已有自定义主题 JSON 后，向正在运行的 OpenCode TUI 进程发送 `SIGUSR2` 信号即可重新扫描主题文件，无需退出会话。
- 如果自定义主题 JSON 写错字段或引用了不存在的颜色，TUI 不会崩溃，而是弹出错误提示 `Failed to load theme: <name>` 并自动回退到 `opencode`。
:::

### 自定义主题的两种合法 Schema

`v2.5.1` 的主题加载器同时识别两套格式（均使用 `"$schema": "https://opencode.ai/theme.json"`）：

- **v2 原生格式（推荐）**：顶层包含 `base` 与至少一个模式（`light` 和 / 或 `dark`），基于 9 级色阶与语义 Token，能完整控制弹窗表面、查找高亮、按钮交互状态。
- **v1 兼容格式（轻量上手）**：顶层包含 `theme`（以及可选的 `defs`），加载时由 `@opencode/theme/tui` 自动转换为 v2 Token，老主题文件零修改即可继续使用。

### 方式一：v2 原生主题 Schema（推荐）

v2 主题把「共享结构」放进 `base`，把「不同明暗模式的色阶」放进 `light` / `dark`（可只写单模式，也可以双模式都写）：

- **颜色值写法**：支持 Hex（`#rgb`、`#rgba`、`#rrggbb`、`#rrggbbaa`）、`"transparent"`，以及 `$` 路径引用（如 `"$hue.neutral.100"`、`"$text.base"`、`"$background.raised.base"`）。
- **必填色阶（`hue`）**：在 `light` / `dark` 中定义任意自定义色系（每个色系包含 `100` ～ `900` 共 9 档 Hex 颜色），且**必须提供三个语义色**：`accent`、`interactive`、`neutral`（可直接用 `"$hue.blue"` 别名指向某个色系）。
- **共享 Token（`base`）**：
  - `categorical`：非空色系名数组（如 `["blue", "purple", "green", "orange", "red"]`），第 1 个色系给 `@Agent` 引用着色，第 2 个给 `/Skill` 引用着色
  - `text`：`base`、`muted`、可选 `faint` / `selection`，以及 `action.{primary,secondary,destructive}`、`formfield`、`feedback.{error,warning,success,info}`
  - `background`：`base`、可选 `selection`、`raised.{base,high,max}`，以及 `action`、`formfield`、`feedback`
  - 状态色键名：`action.*` 与 `formfield` 内部支持 `base` 及可选 `$hovered`、`$focused`、`$pressed`、`$selected`、`$disabled`
  - `border.base`、`scrollbar.base`
  - `diff`：`text.{added,removed,context,hunkHeader}`、`background.{added,removed,context}`、`highlight.{added,removed}`、`lineNumber.{text,background.{added,removed}}`
  - `find`（可选）：会话内查找高亮 `text.current`、`background.{match,current}`（省略时自动回退到 `raised.max` 与聚焦主色）
  - `syntax`（9 项）：`comment`、`keyword`、`function`、`variable`、`string`、`number`、`type`、`operator`、`punctuation`（仅允许 Hex 或 `$hue.<name>.<step>`）
  - `markdown`（14 项）：`text`、`heading`、`link`、`linkText`、`code`、`blockQuote`、`emphasis`、`strong`、`horizontalRule`、`listItem`、`listEnumeration`、`image`、`imageText`、`codeBlock`（仅允许 Hex 或 `$hue.<name>.<step>`）
  - `@dialog`（可选）：针对弹窗表面的局部覆盖，内部还可嵌套 `@footer` 覆盖弹窗底部栏

**精简但结构完整的 v2 暗色主题骨架**（实际使用时可复制源码中的 `packages/tui/src/theme/assets/v2/opencode.json` 在其上改色最省事）：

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

### 方式二：v1 兼容主题格式（快速改色 / 迁移老主题）

如果你只想快速配一套主题，或者手里已有 v1 版本的主题 JSON，直接沿用 `defs` + `theme` 格式依然完全受支持：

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
    // ... 其余必填属性
  }
}
```

**v1 兼容格式支持的颜色值**：

| 格式 | 示例 | 说明 |
| --- | --- | --- |
| Hex | `"#ffffff"` | 标准十六进制颜色 |
| ANSI | `3` | 0–255 ANSI 颜色码 |
| 引用 | `"nord8"` | 引用 `defs` 或同文件 `theme` 中定义的颜色 |
| 明暗变体 | `{"dark": "#000", "light": "#fff"}` | 深色 / 浅色模式分别设置（不强制每个属性都写对象，单色也可） |
| 透明 / 无色 | `"none"` 或 `"transparent"` | 使用终端默认背景（透明） |

::: details 查看 v1 兼容格式完整属性清单
按 v1 类型定义，除 `selectedListItemText`、`backgroundMenu`、`thinkingOpacity` 三个可选项外，其余属性都是必填项，请全部提供可解析值（迁移时会逐个读取这些键）：

- **基础色**：`primary`、`secondary`、`accent`、`error`、`warning`、`success`、`info`
- **文字与背景**：`text`、`textMuted`、`background`、`backgroundPanel`、`backgroundElement`、可选 `selectedListItemText`、可选 `backgroundMenu`、可选 `thinkingOpacity`（默认 `0.6`）
- **边框**：`border`、`borderActive`、`borderSubtle`
- **Diff 视图**：`diffAdded`、`diffRemoved`、`diffContext`、`diffHunkHeader`、`diffHighlightAdded`、`diffHighlightRemoved`、`diffAddedBg`、`diffRemovedBg`、`diffContextBg`、`diffLineNumber`、`diffAddedLineNumberBg`、`diffRemovedLineNumberBg`
- **Markdown 渲染**：`markdownText`、`markdownHeading`、`markdownLink`、`markdownLinkText`、`markdownCode`、`markdownBlockQuote`、`markdownEmph`、`markdownStrong`、`markdownHorizontalRule`、`markdownListItem`、`markdownListEnumeration`、`markdownImage`、`markdownImageText`、`markdownCodeBlock`
- **语法高亮**：`syntaxComment`、`syntaxKeyword`、`syntaxFunction`、`syntaxVariable`、`syntaxString`、`syntaxNumber`、`syntaxType`、`syntaxOperator`、`syntaxPunctuation`
:::

---

## TUI 滚动、Diff 样式与外观配置

除了 `theme`，TUI 的滚动手感和 Diff 排版在 v2.5.1 中也一并采用嵌套对象，写在 `~/.config/opencode/cli.json` 顶层。其中 `theme`、`animations`、`scroll.*`、`diffs.view` / `wrap` / `tree` / `single` 也可以在 `/settings` 设置面板里可视化调整；`diffs.fullscreen`、`diffs.source` 与 `cursor` 仅支持手写 `cli.json`：

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "theme": {
    "name": "opencode",
    "mode": "system"
  },
  // 滚动行为（取代 v1 的 scroll_speed / scroll_acceleration）
  "scroll": {
    "speed": 3,           // 每次滚轮步进距离，默认 3，最小 0.001
    "acceleration": false // true 时启用 macOS 风格滚动加速，并覆盖 speed
  },
  // Diff 展示行为（取代 v1 的 diff_style）
  "diffs": {
    "view": "auto",       // "auto"（按宽度自适应）| "split" | "unified"
    "wrap": "word",       // "word"（自动换行）| "none"
    "tree": true,         // 是否显示左侧文件树
    "single": false,      // true 时一次只看单个文件 patch
    "source": "branch"    // 默认 diff 来源："branch" | "committed" | "working" | "turn"
  },
  // 界面动画与终端光标外观
  "animations": false,
  "cursor": {
    "style": "block",     // "block" | "underline" | "line" | "default"
    "blinking": true      // style 为 "default" 时不生效，保留终端原生设置
  }
}
```

**常用外观参数速查**：

| 字段路径 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `theme.name` | `string` | `"opencode"` | 当前 TUI 主题名称 |
| `theme.mode` | `"system"` \| `"dark"` \| `"light"` | `"system"` | 配色明暗模式；`"system"` 跟随终端 |
| `scroll.speed` | `number` | `3` | 滚动步进距离（最小 `0.001`） |
| `scroll.acceleration` | `boolean` | `false` | 启用后使用 macOS 风格滚动加速，忽略 `scroll.speed` |
| `diffs.view` | `"auto"` \| `"split"` \| `"unified"` | `"auto"` | Diff 排版方式（旧 `diff_style: "stacked"` 对应 `"unified"`） |
| `diffs.wrap` | `"word"` \| `"none"` | `"word"` | Diff 长行换行方式 |
| `diffs.tree` | `boolean` | `true` | 是否显示 Diff 文件树 |
| `diffs.single` | `boolean` | `false` | 是否一次只显示当前选中文件的 patch |
| `diffs.fullscreen` | `boolean` | `false` | 是否全屏打开 Diff 面板（会记住上次切换状态） |
| `diffs.source` | `"branch"` \| `"committed"` \| `"working"` \| `"turn"` | `"branch"` | 打开 Diff Viewer 时的默认来源 |
| `animations` | `boolean` | `false` | 是否开启界面过渡与加载动画 |
| `cursor.style` | `"block"` \| `"underline"` \| `"line"` \| `"default"` | `"block"` | 输入区光标形状 |
| `cursor.blinking` | `boolean` | `true` | 光标是否闪烁（`style` 为 `"default"` 时忽略） |

---

## 衔接 OpenCode Desktop：47 款 WCAG 2.2 主题色板

如果你同时使用桌面端 **OpenCode Desktop**，它的主题体系独立于终端的 `cli.json`，拥有更适合图形工作台的外观体验（完整实战见 [2.7 OpenCode Desktop 桌面端实战](/2-daily/07-desktop-app)）：

- **可视化入口与独立设置窗**：按 <kbd>Cmd</kbd>+<kbd>,</kbd>（Windows / Linux 为 <kbd>Ctrl</kbd>+<kbd>,</kbd>）打开 **Settings › Appearance（外观）**，或按 <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>,</kbd>（<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>,</kbd>）把设置页弹出成独立窗口，一边调配色一边看主窗口实时刷新。
- **47 款 WCAG 2.2 校准主题**：以默认主题 `OC-2`（界面显示名 `OpenCode`）为基准，包含 35 款校准后的经典主题以及新增的 11 款精选主题（`Modus`、`Alabaster`、`VS Code`、`Cyberdream`、`Poimandres`、`Oxocarbon`、`Sakura`、`Espresso`、`Witch Hazel`、`E-Ink`、`Dune`），全部兼顾深色与浅色模式。
- **5 色色板（Theme Swatch）+ 实时搜索预览**：每款主题前自带 `sidebar` / `stage` / `surface` / `primary` / `accent` 五色色条（满足最小 `3.2` 对比度保底），输入关键词过滤并用方向键上下浏览即可即时预览，`Enter` 确认、`Esc` 还原。
- **三角色独立字体**：可分别为 UI（默认 `Inter`）、代码区（默认 `OpenMono`）和内置终端（默认 `OpenMono`，内置 Nerd Font 图标）指定字体。
- **Desktop 自定义主题扩展**：需要向桌面端分发团队专属配色时，可通过 GUI 插件 SDK（`@opencode/plugin/gui`）的 `Theme` 扩展点注入符合 `https://opencode.ai/desktop-theme.json` Schema 的主题，自动生成 5 色色板（扩展开发入门见 [5.12a 插件基础](/5-advanced/12a-plugins-basics)）。

---

## 外部编辑器设置

在 TUI 里写大段提示词时，可以一键调起你习惯的外部编辑器。OpenCode 会按 **`$VISUAL` → `$EDITOR`** 的顺序读取环境变量：

```bash
# 添加到 ~/.zshrc 或 ~/.bashrc（按需选一行）
export VISUAL="code --wait"    # VS Code
export VISUAL="cursor --wait"  # Cursor
export EDITOR="vim"            # Vim
export EDITOR="nano"           # Nano
```

在 TUI 中打开外部编辑器：

- 输入斜杠命令 `/editor`
- 或按默认快捷键：<kbd>Ctrl</kbd>+<kbd>X</kbd> → 松开 → <kbd>E</kbd>（`prompt.editor`）

> **注意**：VS Code、Cursor 等 GUI 编辑器必须带 `--wait` 参数，否则命令会立刻返回，OpenCode 读不到你刚编辑的内容。

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 颜色发灰或明显偏色 | 终端未启用 24 位 truecolor | 检查 `echo $COLORTERM`，在 shell 配置里加上 `export COLORTERM=truecolor` |
| 按 `Ctrl+X` → `T` 打开了终端而不是主题列表 | v2.5.1 中 `<leader>t` 已改为 `terminal.toggle` | 用 `/themes` 切换主题，或在 `cli.json` 里为 `theme.switch` 单独绑定快捷键 |
| `/theme` 提示命令不存在 | 斜杠命令是复数 | 使用 `/themes` |
| 改了 `tui.json` 或 `opencode.json` 里的 `theme` 不生效 | v2 TUI 只读取 `cli.json`，且 `theme` 已改为对象结构 | 在 `~/.config/opencode/cli.json` 中写 `"theme": { "name": "..." }` |
| 自定义主题没加载或弹出错误提示 | 路径不对、文件名不是 `.json`，或 Schema 缺少必填字段 | 放到 `~/.config/opencode/themes/` 或 `.opencode/themes/`，对照 v2/v1 Schema 检查字段名与引用 |
| 改了自定义主题文件但 TUI 里没变化 | 主题文件列表在启动时扫描，不会自动轮询 | 给 TUI 进程发送 `SIGUSR2` 信号热刷新，或重启 TUI |
| `/editor` 打不开或立刻空白返回 | 未设置 `$VISUAL` / `$EDITOR`，或 GUI 编辑器漏了 `--wait` | 设置 `export VISUAL="code --wait"` 或 `export EDITOR="vim"` |
| 调整 `scroll.speed` 没效果 | 同时开启了 `scroll.acceleration: true` | 关闭 `scroll.acceleration` 后 `scroll.speed` 才会生效 |

---

## 本课小结

你学会了：

1. 用 `/themes`、命令面板和 `/settings` 切换 34 款 TUI 内置静态主题与自适应 `system` 主题
2. 在 `~/.config/opencode/cli.json` 中用对象格式配置 `theme`、`scroll`、`diffs` 与 `cursor`，并理解从 v1 `tui.json` 的自动迁移机制
3. 掌握自定义主题的存放路径、加载优先级，以及 v2 原生色阶 Schema 与 v1 兼容格式的写法
4. 了解 OpenCode Desktop 47 款 WCAG 2.2 主题色板、三角色字体与外部编辑器 `$VISUAL` / `$EDITOR` 配置

---

## 相关课程

- [2.7 OpenCode Desktop 桌面端实战](/2-daily/07-desktop-app) - 47 款 WCAG 2.2 主题色板、独立设置窗与内置浏览器详解
- [5.1 配置基础](/5-advanced/01a-config-basics) - 理解 `opencode.json` 与 `cli.json` 的职责分工
- [5.6b 快捷键](/5-advanced/06b-keybinds) - 自定义 `theme.switch` 与 250+ TUI 快捷键
- [快捷键速查表](/appendix/keybinds) - TUI 与 Desktop 快捷键完整速查
- [5.12a 插件基础](/5-advanced/12a-plugins-basics) - 通过 GUI 插件向桌面端注入自定义主题

---

## 下一课预告

> 下一课我们学习快捷键定制：学会 OpenCode v2.5.1 的点号键名写法，配出一套不打架的键位。

→ [5.6b 快捷键](/5-advanced/06b-keybinds)

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `cli.json` 路径加载、环境变量覆盖与迁移入口 | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L26-L81) | 26-81 |
| `cli.json` JSON Schema URL 定义 | [`packages/cli/src/config/schema.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/schema.ts#L4-L10) | 4-10 |
| `tui.json` / `kv.json` 到 `cli.json` 自动迁移逻辑 | [`packages/cli/src/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/migrate.ts#L160-L258) | 160-258 |
| `OPENCODE_CONFIG_DIR` 覆盖全局配置目录 | [`packages/cli/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/index.ts#L159-L166) | 159-166 |
| XDG 全局配置与状态根目录定义 | [`packages/util/src/global-roots.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/global-roots.ts#L4-L19) | 4-19 |
| TUI `theme` / `scroll` / `diffs` / `cursor` Schema 与文件热重载 | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L61-L131) / [`#L375-L401`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L375-L401) | 61-131, 375-401 |
| TUI `/themes`、明暗切换、锁定与 `/settings` 命令注册 | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1070-L1080) / [`#L1155-L1185`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1155-L1185) | 1070-1080, 1155-1185 |
| TUI 主题选择器与实时预览弹窗 | [`packages/tui/src/component/dialog-theme-list.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-theme-list.tsx#L7-L55) | 7-55 |
| TUI `/settings` 外观、Diff 与滚动设置项默认值 | [`packages/tui/src/component/dialog-config.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-config.tsx#L30-L51) / [`#L204-L263`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-config.tsx#L204-L263) | 30-51, 204-263 |
| TUI 内置主题合并优先级与 v2/v1 解析入口 | [`packages/tui/src/theme/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/theme/index.ts#L28-L100) | 28-100 |
| 32 款内置经典主题清单 `DEFAULT_THEMES` | [`packages/tui/src/theme/v1.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/theme/v1.ts#L37-L70) | 37-70 |
| 自定义主题目录扫描与从根到当前目录的优先级排序 | [`packages/tui/src/theme/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/theme/discovery.ts#L4-L21) / [`packages/tui/src/util/config-directories.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/util/config-directories.ts#L4-L45) | 4-21, 4-45 |
| `system` 自适应主题与 12 级灰度生成 | [`packages/tui/src/theme/system.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/theme/system.ts#L4-L99) | 4-99 |
| 终端调色板探测、明暗模式切换通知、`SIGUSR2` 刷新与错误回退 | [`packages/tui/src/context/theme.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/context/theme.tsx#L76-L84) / [`#L141-L242`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/context/theme.tsx#L141-L242) / [`#L287-L327`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/context/theme.tsx#L287-L327) | 76-84, 141-242, 287-327 |
| 主题加载失败 Toast 提示 | [`packages/tui/src/component/theme-error-toast.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/theme-error-toast.tsx#L5-L20) | 5-20 |
| v2 原生 TUI 主题完整 Schema | [`packages/theme/src/tui/schema.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/theme/src/tui/schema.ts#L1-L325) | 1-325 |
| v1 兼容主题 JSON 类型定义 | [`packages/theme/src/tui/v1.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/theme/src/tui/v1.ts#L3-L76) | 3-76 |
| TUI 滚动速度与加速覆盖逻辑 | [`packages/tui/src/util/scroll.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/util/scroll.ts#L20-L29) | 20-29 |
| 外部编辑器 `$VISUAL` / `$EDITOR` 启动实现 | [`packages/tui/src/editor.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/editor.ts#L14-L39) | 14-39 |
| Desktop 47 款内置主题清单与 5 色色板对比度约束 | [`packages/ui/src/theme/context.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ui/src/theme/context.tsx#L54-L127) / [`packages/ui/src/theme/swatch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ui/src/theme/swatch.ts#L6-L332) | 54-127, 6-332 |
| Desktop 主题 JSON Schema 与可搜索色板选择器 | [`packages/ui/src/theme/desktop-theme.schema.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ui/src/theme/desktop-theme.schema.json#L1-L30) / [`packages/app/src/settings/appearance/theme-picker.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/appearance/theme-picker.tsx#L30-L223) | 1-30, 30-223 |

**关键常量与函数**：
- `SchemaURL = "https://opencode.ai/v2/cli.json"`：v2 CLI 配置文件 Schema URL
- `DEFAULT_THEMES`：TUI 32 款经典静态内置主题映射（另加 v2 原生 `opencode`、`opencode-classic` 与动态 `system`）
- `discoverThemes()` / `configDirectories()`：按「全局目录 → 根到当前目录沿途 `.opencode/themes/`」顺序扫描自定义主题
- `generateSystem()`：基于终端 16 色 ANSI 调色板生成 12 级灰度与自适应 `system` 主题
- `getScrollAcceleration()`：启用 `scroll.acceleration` 时返回 `MacOSScrollAccel`，否则按 `scroll.speed`（默认 `3`）滚动

</details>
