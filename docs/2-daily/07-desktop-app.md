---
title: "OpenCode Desktop 与内置浏览器：桌面工作台实战"
subtitle: "从 Rust 原生工作台、内置浏览器到持久化终端，一套打通 OpenCode v2.6 桌面端"
course: "OpenCode 中文实战课"
stage: "第二阶段"
lesson: "2.7"
adPlacement: article-only
duration: "25 分钟"
practice: "25 分钟"
level: "新手"
description: "学会使用 OpenCode v2.6 桌面端：分清 Rust 原生 Desktop 与 TUI 的分工，用 Tabs、Sidebar 与 Home 管理会话，导入登录态让 Agent 操控内置浏览器，用好 Ghostty-VT 持久化终端、Hex 语音听写、Context 面板与自定义主题。"
tags:
  - "OpenCode Desktop"
  - "内置浏览器"
  - "持久化终端"
  - "桌面端"
  - "主题"
  - "快捷键"
  - "Rust"
  - "Psychoscript 插件"
prerequisite:
  - "2.1 界面与基础操作"
  - "2.3 常用快捷键推荐"
---

# OpenCode Desktop 与内置浏览器

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/2-daily/desktop-app-notes.mini.webp"
     alt="OpenCode Desktop 与内置浏览器学霸笔记"
     data-zoom-src="/images/2-daily/desktop-app-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

> 💡 **一句话总结**：`v2.6` 起 OpenCode Desktop 是一个用 Rust 写的原生应用，启动不再拉起 Chromium。它把对话、按需加载的内置浏览器、重启不断线的持久终端和多项目管理装进了同一个工作台。

写代码或做运营时，你是不是经常在 4 个窗口之间来回切：终端里问 AI、Chrome 里看已登录的后台页面、另一个终端里盯构建日志、编辑器里翻 Diff？一不小心把服务重启了，终端日志全没了；想让 AI 帮你看一眼登录后的页面，还得手动截一堆图贴进去。

**OpenCode Desktop** 就是为解决这个问题准备的图形化工作台。从 `v2.6.0` 起，它改为用 Rust 从头重写的原生应用。Desktop 与终端版 TUI 共享同一套本地或远程服务，但额外自带 **Built-in Browser（内置浏览器）**、**持久化同步终端**、**独立设置窗**、**47 款内置主题**，以及实验性的 **Psychoscript GUI 插件**体系。

本课会带你从零跑通桌面端高频工作流，老手也能挖到不少能省下切换成本的机制和快捷键。

<AdInArticle />

---

## 学完你能做什么

- 说清 `v2.6` 的 Desktop 和以前的 Electron 版差在哪：系统要求、更新方式、环境变量各自怎么变
- 判断什么时候用 OpenCode Desktop、什么时候用 TUI，以及怎么让两者连同一套服务并行配合
- 用 Tabs、Sidebar 和 Home 三种视角管理十几个会话，把标签拖成独立窗口，找回误关的标签和窗口
- 一键从 Chrome、Edge、Firefox 或 Safari 导入登录态、浏览历史与扩展，让 Agent 直接读取和操作你已登录的网页
- 在会话里打开重启不丢历史、能自定义改名的持久化终端（现在是原生 Ghostty-VT），并把终端输出划选引用给 AI
- 用熟 8 个高频招式：独立设置窗、主题与自定义主题 JSON、全服会话搜索、Question 键盘快答、标签找回与撤销、Hex 语音听写、Context 面板、引用直发

---

## 你现在的困境

- 只用过命令行版 TUI，不知道桌面端除了「能用鼠标点」之外到底强在哪里
- 想让 AI 调试本地前端或查看公司内网/已登录后台页面，但每次都要自己截图、复制控制台报错，来回折腾
- 跑着 `npm run dev` 或日志 tail 的终端，关掉窗口或升级 OpenCode 就断了，还得重新开一遍
- 同时开了十几个会话标签和项目，找历史对话像大海捞针，关项目时还得手动一个个关标签

---

## 什么时候用这一招

- 当你需要：一边和 AI 聊需求，一边在右侧实时看网页预览、点选页面元素提修改意见、盯终端输出、审代码 Diff
- 而且不想：在终端、独立浏览器、日志窗口和多个编辑器之间反复 `Alt+Tab` 切来切去

---

## 🎒 开始前的准备

- [ ] 已安装 OpenCode Desktop（还没装请看 [1.2 安装](../1-start/02-install) 的桌面版章节）。`v2.6` 起的系统要求：**macOS 13.0+、Windows 10 1803+、Linux `glibc 2.31+`**
- [ ] 要体验本课全部功能，建议将 Desktop 和所连接的服务端都升级到 `v2.7.0` 或更高版本（参见 [1.5 版本更新](../1-start/05-update)）。桌面更新通道只剩 **OpenCode**（`latest`）和 **OpenCode Dev**（`dev`），旧的 `beta` 通道已经退役
- [ ] 至少完成了一个模型的连接配置（参见 [1.4 连接模型](../1-start/04-connect)）
- [ ] 熟悉基本对话与快捷键概念（参见 [2.1 界面与基础操作](./01-interface)、[2.3 常用快捷键推荐](./03-shortcuts)）

::: tip 💡 第一次启动会后台下载浏览器引擎
内置浏览器不再随安装包一起分发。只要启用了 `browser` 插件，Desktop 启动后不久会在后台下载约 **134–186 MB** 的浏览器引擎（Windows 和 macOS 在按流量计费或低电量连接下会暂停，Linux 不暂停）。不用干等：第一次按打开浏览器的快捷键时，面板会显示下载进度。完全用不到内置浏览器的话，看下文「内置浏览器的 4 道安全护栏」把它关掉。
:::

在 **Settings › About（关于）** 查看桌面端版本。要检查 CLI 版本，在对应机器上运行以下命令。

```bash
# 查看当前 OpenCode 版本
opencode --version
```

---

## 核心思路：一张图看懂 Desktop 工作台

很多人第一次打开 OpenCode Desktop，会以为它是「另一个独立的 AI 工具」。不是的。

OpenCode v2 采用的是 **Client / Server 架构**：不管你用终端 TUI 还是用 Desktop，背后连的都是同一个 OpenCode Server（本地自带或远程服务器）。所以你在 TUI 里开的会话、跑的持久终端、切换的模型，在 Desktop 里打开就能无缝接上。

Desktop 真正多出来的，是围绕「单屏并行协作」设计的三栏工作台：

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ [Home] [搜索] [Automations] [会话标签 1] [会话标签 2] [+]              │ ← 顶部：Home 入口 + 多标签条
├─────────────┬─────────────────────────────────────┬──────────────────────┤
│             │ 会话标题 · 模型/Agent · Context 用量  │ [Diff] [浏览器] [终端+]│ ← 右侧面板标签条
│  侧栏        │                                     ├──────────────────────┤
│  (Side 标签  │  对话时间线                          │  内置浏览器 / 持久化终端 │
│   或 Sidebar │  · AI 回复 & 划选引用                │  / 代码 Diff 审阅       │
│   列表:      │  · Question 键盘快答                │  / 文件预览             │
│   Pinned/    ├─────────────────────────────────────┤                       │
│   Recent)    │  > 输入框 (@文件 / 附件 / 语音听写)   │  (可直接圈选元素发给 AI) │
└─────────────┴─────────────────────────────────────┴──────────────────────┘
```

记住这个分工，后面所有操作就顺理成章了：

1. **左边和顶部**管「切换」：Home、多会话标签、Sidebar 列表、全服搜索、Automations 自动化面板
2. **中间**管「沟通」：对话时间线、输入框、引用批注、Agent 提问交互
3. **右边**管「现场」：代码 Diff 审阅、内置浏览器、文件查看器、持久化终端

---

## 一、先搞清楚：v2.6+ 的 Desktop 换了底座

::: tip 🆕 `v2.7.0` 桌面端与 Web 重点升级
- **Markdown 表格自适应排版**：自动平衡列宽、窄列优雅溢出带柔和渐隐，拖放分栏时实时重排。
- **超长输入自动折叠与大粘贴转附件**：长用户提示词默认折叠为 **`Read more`**；粘贴超过 **16 KiB** 或 **200 行**的文本会自动转为文本附件，输入框不再卡顿；Web 端亦支持直接粘贴非图片文件。
- **GPU 崩溃自动回退 CPU 渲染**：连续遇到 GPU 启动崩溃时自动切至 CPU 渲染器并给出恢复提示，兼顾流畅度与兼容性。
- **交互与底层安全**：扁平化项目切换器、支持中键关闭草稿或快速隐藏会话、Markdown 预览与 Media 面板保留滚动位置；TLS 切至 `aws-lc-rs`（支持 P-521 根证书）并升级内置浏览器引擎。
:::

### Electron 已经成为历史

`v2.6.0` 是桌面端最大的一次改动：OpenCode Desktop 和 `opencode serve` 内嵌的 Web UI 一起告别 Electron 与 SolidJS，改成用 Rust 在 [Rune](https://github.com/anomalyco/rune) 上从零重写。渲染走原生 GPU（Metal、DX12、Vulkan）或 CPU，同一套应用还能编译成 WebAssembly 跑在浏览器里。

| 维度 | `v2.5.1` 及更早 | `v2.6.3` |
| --- | --- | --- |
| 界面技术 | Electron + SolidJS，内嵌 Chromium | Rust + Rune 原生应用，无 DOM |
| 启动 | 拉起 Chromium | 启动不拉起任何 Chromium；内置浏览器引擎按需下载 |
| 资源占用 | Electron 常驻开销 | 官方口径：Windows 任务管理器下 UI 内存低至 CPU 渲染约 40 MB、GPU 渲染约 90 MB（不含独立的 `opencode` 服务端进程） |
| 安装包体积 | 整包携带 Chromium | 官方口径：缩小最多 40% |
| 更新方式 | 每次下载完整应用 | 应用已校验的二进制差分；可写的 Linux AppImage 和解压式 `.tar.zst` 安装可以原地更新 |
| 嵌入式 Web UI | Electron 渲染 | `opencode serve` 内嵌同一套应用的 WebAssembly 版本 |
| 系统要求 | 较旧系统可用 | macOS 13.0+ / Windows 10 1803+ / Linux `glibc 2.31+` |
| 发布通道 | `latest` / `beta` / `dev` | 只剩 `latest` 与 `dev`，`beta` 通道退役 |

升级可以放心：设置、标签页、草稿、面板、插件和服务器配置都会从 `v2.5.1` 自动迁移。

::: info 🤔 差分更新是什么？
以前的桌面更新每次都要把整个应用重新下载一遍。差分更新只下载「旧版本到新版本之间变化的那部分」，在本机套用补丁重建成新版本，重建过程中逐个文件校验大小和 SHA-256，再走一遍操作系统的代码签名校验。任何一步不过，就自动退回去下载完整包。格式名叫 `ocpatch-v1`。
:::

### 环境变量与启动参数：6 个旧变量已删除

如果你的启动脚本或团队文档里写过这些变量，升级后会静默失效：

| 已删除（`v2.6.0`） | 现在改用 |
| --- | --- |
| `OPENCODE_DESKTOP_DISABLE_PROTOCOL_REGISTRATION`、`OPENCODE_DESKTOP_REMOTE_DEBUGGING_PORT`、`OPENCODE_DESKTOP_TEST_ROOT`、`OPENCODE_DESKTOP_USER_DATA` | 无替代，相关调试与测试入口随 Electron 一起移除 |
| `OPENCODE_DISABLE_EMBEDDED_WEB_UI` | 无替代 |
| `OPENCODE_TEST_ONBOARDING` | 无替代 |
| （原本就没有统一开关） | `OPENCODE_DISABLE_AUTOUPDATE=1`：关闭桌面自动更新 |
| （原本就没有） | `OPENCODE_NO_LOCAL_SERVER=1` 或启动参数 `--no-local-server`：本次会话强制只用远程服务器，不启动本地「This computer」服务 |
| （原本就没有） | 启动参数 `--read-only`：窗口只读，只能看不能操作 |

::: tip 💡 只想连远程服务器？
`OPENCODE_NO_LOCAL_SERVER` 和 `--no-local-server` 只影响本次会话，不会改写保存的设置。设置页的服务器列表会显示「Disabled for this session by --no-local-server or OPENCODE_NO_LOCAL_SERVER」。
:::

### 什么时候用 Desktop，什么时候用 TUI？

| 维度 | 终端版（TUI） | 桌面端（Desktop） |
| --- | --- | --- |
| 启动与资源占用 | 极快，纯终端低内存，SSH 远程机器直接跑 | Rust 原生应用，启动不拉 Chromium，功能全 |
| 内置浏览器 | ❌ 不支持（桌面端专属） | ✅ 独立沙箱引擎，支持导入登录态/历史/扩展与 Agent 操控 |
| 持久化同步终端 | ✅ 支持连接同一套持久终端 | ✅ 原生 Ghostty-VT 渲染，侧边或底部多终端标签，双击重命名 |
| 多标签与多项目 | 单终端窗口内切换会话标签 | ✅ 顶部标签 / 侧边标签 / Sidebar 列表，标签可拖成独立窗口，Home 按天列出全部会话 |
| 代码 Diff 与批注 | 终端内文本展示 | ✅ 图形化 Diff、划选复制、行内批注 |
| 设置与主题 | 终端配色主题（`cli.json`） | ✅ Pop-out 独立设置窗、47 款主题、自定义主题 JSON、GPU/CPU 渲染可选 |
| 提醒与状态反馈 | 终端内状态提示 | ✅ 系统通知、可操作的通知横幅、任务栏和 Dock 未读徽标 |

什么时候推荐用桌面端：

- **做前端 / 全栈 / 网页相关任务**：代码在中间改，右侧内置浏览器实时预览，AI 自己点按钮、抓控制台报错、跑 Lighthouse 审计。
- **同时盯多个项目或长任务**：开一排会话标签，切去干别的事，系统通知会告诉你哪个会话在等你点权限或回答问题。
- **频繁审 Diff、做文字/文档批注**：图形化 Diff 里划选几行代码就能写批注，比纯命令行舒服得多。
- **喜欢鼠标 + 快捷键混合操作**：搜索主题、管理工作区、检查插件更新、导入浏览器登录态都能可视化完成。

### 导航：Tabs、整合版 Sidebar 与回归的 Home

`v2.6.0` 删掉了旧版侧栏和 Inbox 布局，**`v2.6.4`** 进一步将分散的导航设置收拢到 **Settings › Preferences › Navigation**：直接在顶部 **Tabs** 和左侧 **Sidebar** 之间切换。

| 导航模式 | 界面形态 | 适合场景 |
| --- | --- | --- |
| **Tabs（默认，顶部）** | 像浏览器一样在顶部横排展示会话标签，没有左侧栏 | 常规宽屏、习惯浏览器多标签操作 |
| **Sidebar（整合版侧栏）** | 默认按最近活动平铺会话。通过 **List options** 调整排序和分组，也可以创建跨窗口共享的自定义分区（sections） | 常开几十个会话、需要按项目或状态管理 |

**按项目整理会话**（`v2.6.5` 起）。打开侧栏的 **List options**，先选 **Sort**，再选 **Group by › Project**。两种排序会影响右键菜单里的批量操作。

| 排序 | 列表内容 | 右键点击项目标题 |
| --- | --- | --- |
| **Recent**（默认） | 按最近活动列出会话，也可改选 **Group by › Status**，按未读、运行中、最近分组 | 用 **Hide all** 批量隐藏会话，之后可展开侧栏底部的 **Hidden** 查看 |
| **Manual** | 只列出打开的标签页，拖动即可排序 | 关闭该项目打开的标签页，保留会话历史 |

两种模式下，把鼠标移到项目标题上，点击 **+** 就能在该项目新建会话。有未读会话时，右键菜单还会显示 **Mark all as read**。置顶的会话也可以拖动排序。

从 `v2.6.6` 起，**Recent** 的 **List options** 移到了第一个自动分组的标题上，例如 **Projects**。**Pinned** 和 **Projects** 都可以折叠，缩进线指示分组层级，**Show on row** 更名为 **Show**。

`v2.6.4` 用 **Hide** 取代了 **Archive**，并移除了自动归档。隐藏时长可选 1 小时、4 小时、1 天、1 周、直到回复或永久。统一模型选择器（收藏、最近、完整目录）也从这个版本起默认启用。

`v2.6.3` 还把 **Home** 视图带了回来（`v2.6.0` 曾短暂拿掉）：

- 顶部标签布局下，Home 按钮在标题栏；Sidebar 布局下，Home 在侧栏里。
- Home 按天列出**每台服务器上所有项目的会话**，连了多台服务器时按服务器分组，点一下服务器就只看它的会话。
- **Settings 搬到了 Home**：侧栏和标题栏不再有设置按钮，但 `Cmd+,` / `Ctrl+,` 照常直接打开设置。
- `Cmd+B`（macOS）或 `Alt+Home`（Windows / Linux）随时回到 Home。

::: tip 💡 老司机的选择：TUI 和 Desktop 同时开
不用二选一。两者连的是同一台 OpenCode Server，完全可以同时开着：
- 写代码、看网页、审 Diff 用 **Desktop**
- 临时在别的终端窗口敲命令、跑脚本用 **TUI**

你在 TUI 或另一台设备上切换当前会话的模型或 Agent 后，Desktop 输入框上的选择器都会跟着更新。
:::

### 查看宽表格、内联预览 HTML、导出 Markdown 与无障碍模式

- **文件预览与内联 HTML**（`v2.6.5` → `v2.6.7`）。打开 Markdown 或 HTML 文件，切到渲染预览，点击工具栏的 **Full width** 让内容铺满文件面板（跨重启保留）。从 **`v2.6.7`** 起，本地 `.html` / `.htm` 文件可以直接在 **Files** 面板中**内联预览**——桌面端支持实时 CSS、JS、静态资源与链接跳转，OpenCode Web 提供静态预览，同时保留 **Open in browser**。
- **Media 面板**（`v2.6.6` → `v2.6.7`）。浏览整个会话时，向下滚动即可按批加载（每批最多 48 项），向上滚动复用已加载内容；`v2.6.7` 进一步支持在实验性 **Media** 标签页中内联播放音视频（Linux 音频支持播放/停止）。
- **Markdown 会话导出与模型卡片**（`v2.6.7` 起）。Desktop 与 OpenCode Web 支持通过 **Export → Markdown / JSON** 或命令面板 **Export session as Markdown** 导出完整会话（`/export` 保持 JSON）；在模型选择器中悬停或方向键高亮模型时会显示**模型详情卡片**（Provider、上下文长度与能力）；已登录的 MCP 服务器支持在 `MCPs` 与 **Settings → Extensions → MCPs** 中点击 **`⋯ → Sign out`** 确认登出。
- **屏幕阅读器与统一搜索**（`v2.6.7` 起）。新增 **Settings → Appearance → Screen reader**（`Auto` 默认 / `On` / `Off`），提供原生浏览模式与思考/停止语音提示；另可在 **Settings → Experimental → Unified search** 按需开启跨会话/命令/项目的统一搜索。

---

## 二、内置浏览器（Built-in Browser）：登录态共享 + Agent 直接操控网页

从 `v2.4.0` 开始，OpenCode Desktop 有了内置浏览器。`v2.6.0` 起它运行在一个**独立的沙箱引擎**里（macOS、Windows、Linux 三平台都支持 H.264、AAC 与 HEVC 播放），不再依赖 Electron 内嵌的 Chromium。它最爽的地方不是「能打开网页」，而是把**你的登录态**和 **AI 的手脚**接通了。

::: info 🤔 什么是「持久化共享 Profile」？
普通自动化脚本（比如默认启动的 Playwright）每次打开都是一个空白无痕窗口，所有网站都要重新扫码、输密码、过二步验证。

OpenCode Desktop 的内置浏览器在底层维护了一个全应用共享的持久化 Profile（桌面端固定放在应用数据目录的 `browser-profile` 下）：
- **跨会话共享**：你在会话 A 里登录了 GitHub、Jira 或公司内网后台，在会话 B 里点开链接依然是已登录状态。
- **重启保留**：关掉 Desktop 再打开，Cookie 和扩展都还在，每个会话上次打开的浏览器标签页也会恢复。
- **旧登录态自动搬家**：从 `v2.5.1` 升级上来时，浏览器引擎第一次就绪、而且新 Profile 还是空的，OpenCode 会静默导入旧 Electron 版 OpenCode 里的 Cookie。这一步是惰性的：不在启动时跑，也不会为了迁移去拉起浏览器引擎。
- **独立于系统浏览器**：在 OpenCode 里清理浏览数据不会动你原本 Chrome / Edge / Safari 里的任何数据。
:::

### 跟我做 第 1 步：打开内置浏览器并导入登录态与浏览历史

**为什么**  
先把自己常用浏览器的登录态和历史带进来，后面点对话里的链接或者让 AI 帮你看后台页面，都不用反复登录。

**怎么做**

1. 在任意会话中，按 <kbd>Ctrl</kbd>+<kbd>Cmd</kbd>+<kbd>B</kbd>（macOS）或 <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>B</kbd>（Windows / Linux），或者点击右侧面板标签条的 `+` 按钮选择 **Browser（浏览器）**。
2. 第一次打开内置浏览器时，新标签页上会出现一条引导 **Bring your sign-ins and history from…**，直接点 **Import** 一键导入最近活跃的浏览器，也可以点 **Choose sites to import** 精挑细选，或者 **Not now** 先跳过。
3. 如果当时跳过了，随时按 <kbd>Cmd</kbd>+<kbd>,</kbd>（Windows / Linux 为 <kbd>Ctrl</kbd>+<kbd>,</kbd>）打开设置，进入 **Browser（浏览器）** 页面，在 **Import from another browser** 区域点击对应浏览器右侧的 **Import**。

```text
Settings › Browser（浏览器）
├── Import from another browser     ← 自动检测本机已安装浏览器与多 Profile
│   ├── Google Chrome (Profile 1)   [ Import ]
│   ├── Microsoft Edge              [ Import ]
│   └── Safari / Firefox / Arc ...  [ Import ]
├── Extensions                      ← 管理与安装浏览器扩展
├── Sound                           ← 声音
│   ├── Mute pages the agent opens   (Agent 打开的页面默认静音)
│   └── Mute tabs you can't see       (看不见的标签页静音播放)
└── Advanced ▸                      ← 展开高级项
    ├── Share sign-ins with remote servers  (默认关闭，仅对信任远程服务开启)
    ├── Open browser automatically          (Agent 打开页面时自动展示)
    ├── Import cookie file                  (支持 cookies.txt 或 JSON)
    ├── Site permissions                    (摄像头/麦克风/定位/通知/剪贴板授权管理)
    └── Browser data                        (查看 Cookie 数量 / Clear browsing data)
```

在弹出的导入窗口里，你可以精细控制三件事：
- **From（来源）**：如果 Chrome 有「工作」和「个人」两个 Profile，可以只导工作那个。
- **Include（包含）**：勾选 **Sign-ins（登录态）** 和/或 **Browsing history（浏览历史）**。
- **Sites（站点）**：选 **All sites（全部站点）**，或者切到 **Only sites I choose（仅选择指定站点）**，通过搜索框只导入 `github.com`、公司内网域名等几个你放心让 AI 协作的站点。

**支持哪些浏览器？**（直接核对 `v2.6.3` 源码清单，共 15 款）

| 操作系统 | 支持自动识别导入的浏览器 |
| --- | --- |
| **macOS** | Google Chrome、Microsoft Edge、Safari、Firefox、Arc、Brave、Dia、Comet、Vivaldi、Opera、Chromium、Helium、Zen、LibreWolf、Floorp |
| **Windows** | Google Chrome、Microsoft Edge、Firefox、Brave、Arc、Vivaldi、Opera、Chromium、Helium、Zen、LibreWolf、Floorp |
| **Linux** | Google Chrome、Microsoft Edge、Firefox（含 Snap 版）、Brave、Vivaldi、Opera、Chromium、Helium、Zen、LibreWolf、Floorp |

如果你的浏览器不在列表里，或者你只想从插件/Playwright 导出单个站点的 Cookie，可以展开 **Settings › Browser › Advanced**，用 **Import cookie file** 导入 `cookies.txt` 或 JSON 格式文件。

**你应该看到**：导入完成后，对应浏览器行提示「Imported sign-ins and history from Google Chrome」（若仅勾选登录态则为「Imported sign-ins from …」；用 Cookie 文件导入时会显示具体 Cookie 条数，如「Imported 42 cookies」）。

::: warning ⚠️ 不同系统的三个权限提醒（避坑必看）
1. **macOS 导入 Chrome / Edge / Arc 等 Chromium 系浏览器**：系统会弹出钥匙串密码确认窗。**请点「允许（Allow）」，不要点「始终允许（Always Allow）」**，避免其他应用也能静默读取你的浏览器加密密钥。
2. **macOS 导入 Safari**：macOS 保护了 Safari 数据目录，需要先在「系统设置 › 隐私与安全性 › 完全磁盘访问权限（Full Disk Access）」里给 OpenCode 打开开关。
3. **Windows 导入 Chrome / Edge**：Windows 上 Chromium 运行时会独占锁定 Cookie 数据库。如果提示 `Quit Chrome and try again`，先彻底退出那个浏览器（含托盘图标），再点一次导入即可。
:::

### 跟我做 第 2 步：给内置浏览器安装扩展

**为什么**  
平时查文档离不开广告拦截、React DevTools、JSON 格式化或者密码管理器？内置浏览器支持直接装 Chromium 扩展。

**怎么做**

1. 进入 **Settings › Browser（浏览器） › Extensions**，点击添加。
2. 弹窗提供 3 种安装途径：
    - **贴商店链接**：直接粘贴 Chrome Web Store 或 Edge Add-ons 的扩展页面链接。
    - **从本机 Chromium 浏览器复制**：下拉选择 Chrome / Edge / Brave 等 Profile，直接勾选你已经装过的扩展。
    - **本地文件夹加载**：点底部的 **Load from folder**，加载你正在开发的未打包扩展目录。
3. 点击添加后，OpenCode 会先展示**权限与兼容性审查页**：明确列出扩展能访问哪些站点、是否读取 Cookie/剪贴板；存在兼容限制时会明确标注（`Partly supported` 部分支持，或 `Not supported` 不支持），确认信任后再装入。

**你应该看到**：扩展出现在 **Extensions** 列表中，带独立的启用开关和删除按钮，并在当前会话的内置浏览器中生效。

### 跟我做 第 3 步：让 Agent 直接读写你的已登录页面

**为什么**  
当你打开 OpenCode Desktop 会话时，桌面端会自动挂载到当前会话，向 AI 暴露 `@opencode/plugin-browser` 插件提供的 `browser` 命名空间工具（通过 Code Mode 调用）和内置 `browser` Skill。你不用再自己手动截图、复制 DOM 或贴 Network 报错了。

**Agent 实际能用内置浏览器做什么？**（`v2.6.3` 共 44 个 `browser.*` 操作）

| 能力分组 | 核心工具（`browser.*`） | 典型实战用法 |
| --- | --- | --- |
| **标签与本地预览** | `tabs.open`、`tabs.list`、`tabs.focus`、`tabs.close` | 打开网页 URL，或传入 `path` 直接在桌面端预览工作区里的 HTML / 文档文件 |
| **导航与框架** | `navigate`、`back`、`forward`、`reload`、`stop`、`frames` | 跳转路由、切换 iframe、刷新验证热更新结果 |
| **观测与截图** | `snapshot`、`find`、`evaluate`、`wait`、`screenshot` | 抓取页面结构树和元素 `@ref`、等异步接口渲染完成、截图查看视觉排版（标签页在后台也能截图，包括整页长图 `fullPage: true`；在 macOS 上需先把 OpenCode 窗口从最小化恢复） |
| **页面交互** | `click`、`hover`、`drag`、`fill`、`fill_form`、`select`、`check`、`press`、`scroll`、`dialog` | 填写表单、点击按钮、勾选复选框、处理 `alert/confirm` 弹窗，完成端到端复现 |
| **文件收发** | `files.upload`、`files.drop`、`files.list`、`files.get` | 上传服务端本地文件到网页，或取回浏览器下载/导出的文件（单次传输上限 5 MiB） |
| **诊断与排错** | `console`、`network.list`、`network.get` | 直接拉取 Console 报错和失败的 HTTP 请求/响应体，不用你手工复制 |
| **性能与内存** | `trace.start/stop/analyze`、`cpu.start/stop/analyze`、`heap.snapshot/summary/query/object/compare` | 录制渲染 Trace、采集 CPU Profile、对比堆内存快照查泄漏 |
| **质量审计** | `lighthouse` | 一键跑页面无障碍（Accessibility）、SEO 与最佳实践审计 |

**动手试一次双向协作**：

1. 在对话里直接对 AI 说：

```text
请用内置浏览器打开 http://localhost:5173，帮我检查 Console 有没有报错，顺便截个图看看首屏布局有没有错位。
```

2. 当内置浏览器打开页面后，如果你想指着页面上某个具体按钮让 AI 改样式，按 <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>C</kbd>（Windows / Linux 为 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>C</kbd>）开启**网页元素批注模式**（命令面板里叫 Comment on part of the browser page）。
3. 鼠标点中目标按钮，在浮出的评论框里写下「把这个按钮间距拉大一点，颜色改成主色」，回车加入会话或直接发送。

**你应该看到**：输入框上方出现一条带网页图标的批注芯片，它不仅带上了你的文字，还把该元素的 CSS 选择器和实时浏览器 `@ref` 一起传给了 AI，AI 能精准定位到页面上的那个 DOM 节点。

### 点击链接去哪儿？默认行为在 v2.6 反过来了

这是老用户最容易踩的一个变化：

| 操作 | `v2.6.4` 的默认结果 |
| --- | --- |
| 普通点击对话里的网页链接 | 打开**系统默认浏览器**（可在 **Settings › Browser › Open links in** 调整） |
| 按住 <kbd>Shift</kbd> 点击 | 在 **OpenCode 内置浏览器**打开 |
| 右键链接，选 **Open in OpenCode's browser** | 在 **OpenCode 内置浏览器**打开 |
| 右键链接，选 **Open link** 或 **Copy link** | 系统浏览器打开 / 复制链接 |
| 按住 `Ctrl` / `Cmd` / `Alt` 点击，或中键点击 | 系统默认浏览器 |
| Agent 或插件打开的链接 | 仍然走内置浏览器 |

注：`v2.6.0` ～ `v2.6.3` 曾移除 **Settings › Browser › Open links in**，**`v2.6.4` 已恢复该设置项**（默认值仍为系统默认浏览器）。内置浏览器只能打开网页：当前是会话页面（不是 Home 或窄窗口布局）、浏览器引擎可用时，Shift 点击才会进内置浏览器。

### 内置浏览器快捷键

在内置浏览器面板获得焦点时，下面这些快捷键和 Chrome 的习惯一致：

| 操作 | macOS | Windows / Linux |
| --- | --- | --- |
| 打开内置浏览器 | `Ctrl+Cmd+B` | `Ctrl+Alt+B` |
| 新建浏览器标签页 | `Cmd+T` | `Ctrl+T` |
| 关闭当前浏览器标签页 | `Cmd+W` | `Ctrl+W` |
| 聚焦地址栏 | `Cmd+L` | `Ctrl+L` |
| 刷新页面 | `Cmd+R` 或 `F5` | `Ctrl+R` 或 `F5` |
| 忽略缓存强刷 | `Cmd+Alt+R` | `Ctrl+F5` |
| 页内查找 / 下一个 / 上一个 | `Cmd+F` / `Cmd+G` / `Cmd+Shift+G` | `Ctrl+F` / `Ctrl+G`（或 `F3`） / `Ctrl+Shift+G`（或 `Shift+F3`） |
| 圈选网页元素并批注 | `Cmd+Shift+C` | `Ctrl+Shift+C` |
| 临时改用系统默认浏览器打开对话链接 | `Shift+点击链接` | `Shift+点击链接` |

### 声音：Agent 打开的页面默认静音

有声音的标签页，标签上会出现**扬声器徽标**，点一下即可静音或取消静音。命令面板里还有三条命令：**Mute all browser tabs**（全部静音）、**Unmute all browser tabs**（全部取消静音）、**Go to the browser tab playing audio**（跳到正在出声的标签页）。

**Settings › Browser › Sound** 里有两个开关：

- **Mute pages the agent opens**：Agent 打开的页面默认静音，想听就去那个标签页点扬声器。
- **Mute tabs you can't see**：看不见的标签页照样播放，只是不出声。

::: warning 🔒 内置浏览器的 4 道安全护栏
1. **远程服务器默认不共享你的登录态**：当你连接远程 OpenCode Server 时，内置浏览器会通过安全隧道走**远程服务器的网络**（所以你能在桌面直接打开远端服务器上的 `localhost:8000`，不用暴露公网端口），但使用独立分区的登录态，**默认关闭登录态共享**。只有在 **Settings › Browser › Advanced** 手动打开 **Share sign-ins with remote servers** 后，才会把 Cookie 共享给你信任的远程服务器。
2. **浏览器跑在系统级沙箱里**：浏览器引擎是独立进程，并要求 Chromium 的系统沙箱可用（Linux 上启动前会先探测用户命名空间或 setuid 沙箱，两者都用不了时 Chromium 会直接中止启动，而不是降级到无沙箱运行）。Agent 的按键会拒绝剪贴板和原生菜单快捷键，Agent 驱动的标签页里网页写入剪贴板也会被拒绝，防止网页诱导窃取你的剪贴板。
3. **Passkey 保护**：macOS 与 Linux 端内置浏览器不支持 Passkey / 安全密钥登录，页面一请求就直接拒绝（需改用其他登录方式或从系统浏览器导入登录态）；Windows 端支持系统 Passkey，但只要标签页被 Agent 接管，就永久切到拒绝模式，此时可按 `Ctrl+T` 新开一个干净标签页自己登录。
4. **随时完全禁用**：如果你所在团队或项目不需要 Agent 操控浏览器，在 `opencode.json` 中加上一行即可全局关闭，Desktop 也不再下载浏览器引擎：

```jsonc
// opencode.json
{
  "plugins": ["-opencode.browser"] // 禁用内置浏览器服务端插件
}
```
:::

---

## 三、持久化同步终端（Persistent Terminals）：重启不断、跨端同步

以前用各类 IDE 或聊天工具的内置终端，最烦的是「一刷新、一重启，里面跑着的 `dev server` 和满屏报错日志全没了」。从 `v2.2.4` 开始，OpenCode 引入了全新的持久化终端架构，把这个问题解掉了；`v2.6.0` 又把桌面端的终端模拟器换成了原生 **Ghostty-VT**。

::: info 🤔 为什么重启 OpenCode 后终端和日志还在？
OpenCode 把终端进程交给了独立的轻量守护进程 `opencode-pty`（`PersistentPty` 服务，运行数据默认存在 `<state>/pty`），而不是绑在某一个前端窗口上：
1. **按会话绑定**：每个终端创建时都以 `sessionID` 作为分组（`group_id`），属于这个会话的资产；只有当你删除整个会话时，OpenCode 才会自动清理它的终端。
2. **服务重启交接（Handoff）**：当你升级或重启 OpenCode Server 时，守护进程会通过交接票据把正在运行的 Shell 进程原地保留下来，客户端重连后按 `output_head` / `output_tail` 偏移量自动回放之前的滚动历史。
3. **多端主从同步**：无论是多个 Desktop 窗口，还是 Desktop 和终端 TUI 同时打开同一个会话，大家订阅的都是同一批服务端事件（`persistent-pty.added / updated / removed`），输出实时同步，谁操作谁接管控制权。
:::

### 跟我做：在会话里用好持久化终端

**第 1 步：打开和新建持久终端**

**为什么**  
在会话右侧面板直接开终端，跑测试、起本地服务、盯日志，不用切去 iTerm / Windows Terminal。

**怎么做**

- 按 `` Ctrl+` ``（或在输入框敲 `/terminal`）：切换显示/隐藏当前会话的终端；如果这个会话还没建过终端，会自动为你创建一个。
- 按 <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>T</kbd>（或点面板的 `+` → **Terminal**）：在当前会话里再开一个新的终端标签页（比如一个跑前端、一个跑后端）。
- 焦点在终端里时，按 <kbd>Cmd</kbd>+<kbd>W</kbd>（Windows / Linux 为 <kbd>Ctrl</kbd>+<kbd>W</kbd>）关闭当前终端标签页。

**你应该看到**：面板出现一个由 Ghostty-VT 渲染的交互式终端，启动目录自动落在当前会话的项目目录或 Worktree 里。`v2.6.3` 起，从 Desktop 打开的持久终端会使用你配置的 `shell`，不再一律回退到 `$SHELL`。

**第 2 步：自定义重命名（重启也不会被覆盖）**

**为什么**  
开三四个终端后，全叫 `Terminal 1`、`Terminal 2` 根本分不清哪个跑着数据库、哪个在跑构建。

**怎么做**

1. **双击**终端标签页的标题文字，或者**右键**标签页选择重命名。
2. 输入清晰的名字（例如 `web-dev` 或 `pytest-watch`），按回车保存；想改回 Shell 自己上报的标题，把输入框清空后回车即可，按 `Esc` 放弃修改。

**你应该看到**：标签标题变成你起的名字。因为 OpenCode 在守护进程里把用户自定义的 `user_title` 和 Shell 动态上报的进程标题分开保存，就算你在里面切目录、跑新命令，甚至重启了服务，你起的名字依然稳稳保留。

**第 3 步：跨端同步 + 划选终端输出直接 Quote 给 AI**

**怎么做**

1. 在 Desktop 终端里跑一条报错的测试命令。
2. 直接用鼠标在终端里**划选报错堆栈**，会浮出引用操作条，点击 **Quote**（引用）并写一句批注。
3. 如果你同时在命令行里用 TUI 打开了这个会话，切换到终端面板，你会看到**一模一样的实时输出和滚动历史**。

**你应该看到**：选中的报错片段以引用芯片的形式挂到输入框上方，直接发送就能让 AI 顺着报错修代码。

::: tip 💡 终端也能按自己的习惯调
**Settings › General › Terminal placement** 决定终端开在侧面还是底部。**Settings › General › Use Option as Meta in the terminal**（macOS）让 Option 键当作 Meta，方便 Shell 里的词快捷键。**Settings › Shortcuts › Terminal leader key** 开启后，快捷键直接透传给终端，想用 OpenCode 的快捷键先按一下 Leader 键。Windows 上还可以打开命令标记（Mark commands），按命令在终端里跳转。
:::

---

## 四、高频桌面交互效率技巧（8 招提速）

桌面端在 `v2.6` 换了底座之后，操作习惯基本延续，还多了几样新东西。下面 8 招练熟，日常操作几乎可以不碰鼠标。

### 4.1 独立设置窗（Pop-out Settings）与跨窗实时同步

想边调设置边看效果，可以把设置页弹成一个独立窗口：

| 操作 | macOS | Windows / Linux | 效果 |
| --- | --- | --- | --- |
| 打开页内设置 | `Cmd+,` | `Ctrl+,` | 在当前主窗口内打开 Settings |
| 弹出独立设置窗 | `Cmd+Shift+,` | `Ctrl+Shift+,` | 把当前设置页弹出成 `980×720` 的独立窗口 |

独立设置窗全局只有一个：重复按快捷键不会越开越多，而是直接聚焦已有的窗口并跳到对应设置页。在设置窗里改主题、调字体、改快捷键，其余打开的窗口会立刻同步，把它拖到副屏对照着调配色最顺手。

### 4.2 主题：47 款内置 + 自定义主题 JSON

在 **Settings › Appearance（外观） › Theme（主题）** 点击主题选择器：

- **5 色色板一眼看懂配色**：每款主题前有一条 5 段色带，分别是侧栏、主舞台、浮层卡片、主色和强调色。
- **搜索 + 实时预览**：打字即可按名称过滤；鼠标悬停或用方向键选中某一项，整个窗口会实时预览新配色，满意了按 `Enter`，不满意按 `Esc` 还原。
- **47 款内置主题**：默认主题叫 OpenCode（id `oc-2`），其余 46 款按字母排列，每款都带浅色和深色两套。
- **自定义主题（`v2.6.3`）**：把主题 JSON 文件放进 `~/.config/opencode/themes/`（或 `$OPENCODE_CONFIG_DIR/themes/`），或者当前项目的 `.opencode/themes/`，它就会出现在主题列表里。文件里写 `name` 和 `light` / `dark` 两组颜色 token，没写的 token 沿用默认主题；同 id 时项目主题覆盖用户主题。

三处字体也能分别设置：界面字体（默认 Inter）、代码字体（默认 OpenMono）、终端字体（默认 OpenMono）。同一页的 **Renderer** 可以选 `Automatic`、`GPU` 或 `CPU` 渲染。

### 4.3 Home、全服会话搜索与深链接

会话一多，翻列表找「上周改支付回调那次对话」太费劲：

1. 按 <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd>（Windows / Linux 为 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd>）打开会话搜索；已经在 Home 时，直接按 <kbd>Cmd</kbd>+<kbd>F</kbd> / <kbd>Ctrl</kbd>+<kbd>F</kbd> 聚焦 Home 里的搜索框。
2. 输入标题关键词：Home 列表本身最多显示 64 条，搜不到更旧的会话时，它会转去问服务器（每个目录、活跃与归档各最多取 50 条），所以几周前的旧会话也能搜出来。
3. 搜索框会按当前选中的项目及其 Worktree 目录过滤；在 Home 左侧点别的项目，搜索范围跟着切。

::: tip 🚀 两个跨服直达技巧
1. **直接粘贴 Session ID**：在搜索框里粘贴一串会话 ID（如 `ses_...`），OpenCode 会向服务器查询这个 ID，找到就排在结果最前面，跨项目跨服务器都好使。
2. **用 `opencode://` 深链接做书签或发给同事**：Desktop 注册了 3 类深链接协议（`dev` 通道的应用用 `opencode-rune://`）：
    - `opencode://session/<sessionID>`：直接跳到指定会话（先找本机服务，再找其他已连接的服务器）
    - `opencode://open-project?directory=/path/to/project`：弹窗确认后把指定目录作为项目打开
    - `opencode://new-session?directory=/path/to/project&prompt=...`：打开目录并新建会话，把预设提示词填进输入框（不自动发送，等你检查）
:::

### 4.4 Question UI 键盘快答

当 Agent 在动手前向你抛出 1 到多个澄清问题（单选、多选或补充说明）时，输入框会直接变成答题面板，双手不离键盘几秒答完。`v2.6.1` 起它是唯一的提问界面，设置里不再有切回旧版的开关。

| 按键 | 作用 |
| --- | --- |
| 数字键 <kbd>1</kbd> ～ <kbd>9</kbd> | **单选题**：选中并立刻跳到下一题（最后一题直接提交）；**多选题**：切换勾选该选项；按到选项数 +1 的数字（或在最后一项按 <kbd>↓</kbd>）会落进自定义回答输入框 |
| <kbd>↑</kbd> / <kbd>↓</kbd> | 上下移动选项高亮 |
| <kbd>Space</kbd> | 勾选 / 取消当前高亮选项 |
| 直接输入字符 | 题目允许自定义回答时，自动把焦点切入自定义文本框，直接开写 |
| <kbd>Enter</kbd> 或 <kbd>Cmd+Enter</kbd> / <kbd>Ctrl+Enter</kbd> | 进入下一题，或在最后一题提交全部回答 |
| <kbd>Cmd+[</kbd>（macOS）/ <kbd>Alt+←</kbd>（Win/Linux） | 返回上一题修改答案 |
| <kbd>Esc</kbd> | 在自定义输入框里：退出输入框；否则取消本次提问 |

另外三个细节：

- **800ms 到达防误触**：问题刚弹出来的 800 毫秒内，提交键（`Enter`、`Cmd/Ctrl+Enter` 和单选题的数字直提）不生效，除非你先在面板里移动过高亮或点过它。防止你正在打字时顺手把按键当成答案发出去。
- **题干支持 Markdown 渲染**：代码块、列表和加粗都能清晰排版。
- **提交前自动校验**：最后一题点提交前会检查每道题，哪题漏答就自动跳回那一题。

### 4.5 标签页：分层关闭、拖出成窗、找回与撤销

多标签开多了，最容易按错的就是 `Cmd+W`（本来只想关右侧的文件预览，结果把整个会话关掉了）。OpenCode Desktop 为此做了**分层关闭设计**：

```text
按下 Cmd+W (Win/Linux: Ctrl+W)
├── 右侧面板（文件 / Diff / 浏览器 / 终端）当前有打开的标签
│   └── 优先关闭右侧当前激活的「面板标签页」（会话本身不受影响）
└── 右侧面板没有可关的标签
    └── 关闭当前「会话标签页」

无论面板是否打开，想一步关闭整个会话标签页：
└── 按 Cmd+Alt+W (Win/Linux: Ctrl+Alt+W)
```

关错了有好几条退路，`v2.6` 还给标签加了「拖出成窗」：

| 你想做什么 | 怎么做 | 保留多久 |
| --- | --- | --- |
| 恢复刚关掉的标签 | `Cmd+Shift+T` / `Ctrl+Shift+T`，放回原来的位置 | 会话标签的关闭记录会持久保存；带内容的草稿标签（含附件）保留 **7 天** |
| 从一堆关掉的标签里挑 | **Search recently closed**：`Ctrl+H`（macOS 未绑定，用命令面板搜），最多列 10 条 | 同上 |
| 撤销关掉的窗口 | 关窗后的提示条上点 **Undo** | 提示条显示 **8 秒** |
| 找回更早关掉的窗口 | 命令面板搜 **Reopen closed window** | 保留最近 **10 个**窗口（含标签、面板和未发送草稿），**7 天**内有效 |
| 把标签变成独立窗口 | 在 Tabs 模式下把标签往标签条外拖 | 窗口里只剩一个标签时也能拖，前提是还有别的窗口开着 |
| 把标签挪到另一个窗口 | 拖到那个窗口的标签条上松手 | 直接并入对方标签条 |

想批量清理？在**会话标签**或**右侧面板标签**上点鼠标**右键**：**Close tab（关闭标签页）**、**Close other tabs（关闭其他标签页）**、**Close tabs to the right / below（关闭右侧 / 下方标签页）**。

把 Desktop 最高频的一组快捷键收成速查表（`v2.6.3` 默认值），贴在手边随时查：

| 类别 | 功能 | macOS | Windows / Linux |
| --- | --- | --- | --- |
| **全局面板** | 命令面板 | `Cmd+K` 或 `Cmd+Shift+P` | `Ctrl+K` 或 `Ctrl+Shift+P` |
| **全局面板** | 打开设置 / 弹出独立设置窗 | `Cmd+,` / `Cmd+Shift+,` | `Ctrl+,` / `Ctrl+Shift+,` |
| **全局面板** | 打开 Home | `Cmd+B` | `Alt+Home` |
| **全局面板** | 显示 / 隐藏侧栏（Side 标签或 Sidebar 布局下） | `Cmd+Shift+B` | `Ctrl+Shift+B` |
| **全局面板** | 切换右侧 Review 面板 | `Cmd+Alt+B` 或 `Cmd+Shift+R` | `Ctrl+Shift+R` |
| **全局面板** | 切换底部面板 | `Cmd+J` | `Ctrl+J` |
| **标签操作** | 新建会话标签 | `Cmd+T` 或 `Cmd+N` | `Ctrl+T` 或 `Ctrl+N` |
| **标签操作** | 关闭当前标签（面板标签优先） | `Cmd+W` | `Ctrl+W` |
| **标签操作** | 直接关闭整个会话标签 | `Cmd+Alt+W` | `Ctrl+Alt+W` |
| **标签操作** | 恢复最近关闭的标签 | `Cmd+Shift+T` | `Ctrl+Shift+T` |
| **标签操作** | 搜索最近关闭的标签 | 未绑定 | `Ctrl+H` |
| **标签操作** | 切换上 / 下一个标签 | `Cmd+Alt+←` / `Cmd+Alt+→`（也可 `Cmd+Shift+[` / `]`，`Ctrl+Shift+Tab` / `Ctrl+Tab`） | `Ctrl+Shift+Tab` / `Ctrl+Tab`（也可 `Ctrl+Alt+←` / `→`） |
| **标签操作** | 切换上 / 下一个会话 | `Alt+↑` / `Alt+↓` | `Alt+↑` / `Alt+↓` |
| **标签操作** | 直达第 1 ～ 9 个标签 | `Cmd+1` ～ `Cmd+9` | `Ctrl+1` ～ `Ctrl+9` |
| **搜索跳转** | 会话搜索 | `Cmd+Shift+F` | `Ctrl+Shift+F` |
| **搜索跳转** | 跳转历史提问（Jump to message） | `Cmd+Alt+G` | `Ctrl+Alt+G` |
| **搜索跳转** | 快速打开项目文件 | `Cmd+P` | `Ctrl+P` |
| **输入与环境** | 选项目 / 选 Worktree 位置 / 选分支 | `Cmd+Shift+O` / `Cmd+Alt+O` / `Cmd+Alt+B` | `Ctrl+Shift+O` / `Ctrl+Alt+O` / `Ctrl+Alt+B` |
| **输入与环境** | 切换 Shell 命令模式 | `Cmd+Shift+X` | `Ctrl+Shift+X` |
| **输入与环境** | 语音听写 | `Cmd+Shift+M` | `Ctrl+Shift+M` |
| **输入与环境** | 聚焦输入框 / 停止 | `Ctrl+L` / `Esc`（macOS 也可 `Ctrl+G`） | `Ctrl+L` / `Esc` |
| **终端** | 切换终端 / 新建终端 | `` Ctrl+` `` / `Ctrl+Alt+T` | `` Ctrl+` `` / `Ctrl+Alt+T` |

> 💡 从 `v2.6.3` 起，在 **Settings › Shortcuts** 打开 **Record keys**，按下组合键就能查到对应命令。`v2.6.5` 还为 Linux 增加了 **File › Quit** 和 `Ctrl+Q`。

**如何改成按 Enter 换行？**

桌面端提示词输入框默认按 `Enter` 发送、`Shift+Enter` 换行。从 `v2.6.5` 起，**Settings › Shortcuts › Prompt** 允许重绑 5 个动作，包括普通发送、切换发送方式、插到队首、发送后保留滚动位置和换行。

1. 点击 **Send prompt** 旁的快捷键，按下 `Cmd+Enter`（macOS）或 `Ctrl+Enter`（Windows / Linux）。
2. 默认情况下，这组键已分配给 **Send the other way (steer or queue)**。出现冲突提示时，选 **Replace** 将这组键转给普通发送。
3. 点击 **Insert newline** 旁的快捷键，按下 `Enter`。
4. 回到会话输入框，输入第一行后按 `Enter`。光标应该移到下一行，写完后用刚设置的组合键发送。

### 4.6 Hex 语音听写：按住说话，松手出字

懒得打长提示词时，可以直接说：

1. 确认本机装了 Hex（本地语音听写应用，转写在本机完成）。
2. 按 <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>M</kbd>（Windows / Linux 为 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>M</kbd>）开始听写，再按一次结束；或者按住不放超过 0.3 秒，松手即停。
3. 听写过程中，已识别的文字会实时显示在输入框上方；结束后落到输入框里光标所在位置，可以继续编辑。

**你应该看到**：输入框工具栏出现麦克风按钮，旁边是停止键；按 `Esc` 丢弃本次听写。没装 Hex 时，麦克风按钮不显示，快捷键也没反应；Windows 上如果装了 Hex 但没在运行，按下快捷键会自动把它拉起来。

### 4.7 Context 面板：看清上下文都被谁占了

`v2.6.0` 重做了 **Context** 面板。点会话标题右侧的用量圆环即可打开：

- **Map（用量地图）**：按比例画出当前上下文窗口的构成，点某一块可以只看它。
- **增长条**：切换看「随时间新增」「累计增长」和「缓存命中率」，上面标出自动压缩的触发点。
- **Ledger（来源明细）**：系统提示、工具 Schema、AGENTS.md、Skill、消息、思考、图片、子代理等逐项列出 token 数。
- **Raw（原始上下文）**：逐条查看真正发给模型的消息；**Export session JSON** 可以把整个会话导出成 JSON。

想弄懂这些数字和压缩阈值的关系，看 [5.20 上下文压缩](../5-advanced/20-compaction)。

### 4.8 引用弹窗直接发送（Quote Popup Direct Send）

写长提示词写到一半，突然看到 AI 上一条回复里有句话逻辑不对，或者 Diff 里有两行代码想立刻让它改掉，又不想清空输入框里写了一半的草稿？

1. 在 AI 回复、代码 Diff、文件查看器或持久化终端里划选一段文字，点 **Quote（引用）** 或 **Add comment（添加批注）**。
2. 点击输入框上方生成的引用芯片，会弹出紧凑的批注编辑弹窗（里面同样支持 `@文件名` 引用其他文件）：
    - 按 <kbd>Enter</kbd>：只保存批注到芯片上，留着跟主输入框草稿一起发。
    - 按 <kbd>Cmd</kbd>+<kbd>Enter</kbd>（Windows / Linux 为 <kbd>Ctrl</kbd>+<kbd>Enter</kbd>）：**立刻单独发送这一条引用批注**，主输入框里的草稿、其他附件和其他引用都原封不动。

---

## 五、项目与工作区管理（Projects & Worktrees）

很多同学会疑惑：**Projects（项目）** 和 **Worktrees（中文界面显示为「工作区」）** 有什么区别？各管一层，配合起来特别顺手。

### 1. 关闭项目：同步收掉所有标签页

在 Home 左侧的项目行上打开菜单，能看到 **New session、Import session、Edit project、Reveal in…、Clear notifications** 和 **Close**。最实用的是 **Close（关闭）**：

1. 点 **Close** 后，OpenCode 会在同一次操作里**找出并关闭属于该项目的全部已开标签页**（包括它下面各个 Git Worktree 目录的会话），然后把项目从列表里收起。
2. 这个「关闭」**不会删除硬盘上的代码文件，也不会删除历史会话**。项目只是退回到 **Settings › Projects** 里折叠的 **Other projects（其他项目）**，哪天需要了再打开即可。

### 2. Settings › Worktrees（工作区）：巡检与安全清理 Git Worktree

如果你经常并行开多个分支让 AI 干活（详解见 [5.25 Git Worktree](../5-advanced/25-git-worktree)），时间长了硬盘上会攒不少临时 Worktree 目录。打开 **Settings › Worktrees（工作区）** 一站式大扫除：

- **全局视图**：按项目筛选查看所有由 OpenCode 创建的 Git Worktree，每一行标出**关联会话数**和**最后活跃时间**。
- **批量清理**：除了逐个删除，还能一键 **Delete worktrees without sessions（删除没有会话的工作树）** 或 **Delete all worktrees（删除所有工作区）**。
- **内置安全防呆检查**：批量删除时逐个检查，处于**活跃状态**、**仍关联会话**或**有未提交 / 未合并改动**的 Worktree 会被跳过并给出提示，不会误删你的心血。

### 3. 新会话从哪里开始

`v2.6` 把以前笼统的「默认工作区目标」拆成了 **Settings › General（通用）** 里的两项：

| 设置 | 选项 | 含义 |
| --- | --- | --- |
| **New sessions start in（新会话起点）** | Current project / Default directory | 新会话落在当前项目，还是服务端启动时的目录 |
| **Worktree（工作区）** | Default worktree / Last used / New worktree | 新会话用项目主检出目录、沿用该项目上次会话的位置，或每次新开一个独立 Git Worktree |

---

## 六、桌面端插件生态：Psychoscript GUI 插件（实验性）

你可能没想到：这节课讲过的**内置浏览器**、**持久化终端**、**文件查看器**、**代码 Diff 审阅**、**Context 面板**、**会话 Details**、**应用更新器**，在 `v2.6.3` 的 Desktop 源码里全是基于同一套契约写出来的 **18 个内置 Psychoscript JS 插件**。

这意味着桌面端的扩展能力不是事后打的补丁，而是整个应用的一等架构。`v2.6.0` 起，第三方插件也能用同一套契约写界面，而且**实验性**开放：

| 要点 | 内容 |
| --- | --- |
| 写法 | 打开 npm 包的 `package.json`，在 `exports` 中声明 `"./gui-experimental": "./gui/plugin.toml"`，其中 `gui/` 是示例目录名。本地目录未声明 `exports` 时，清单直接放在根目录。`v2.6.0` 支持免构建的 `.js`，`v2.6.4` 起还支持 `.jsx`、`.ts`、`.tsx` 及嵌套 SVG、HTML、CSS、WGSL 资源 |
| 能力 | 基础提供 19 个贡献点、15+ 命名插槽与 43+ 宿主服务；`v2.6.4` 进一步新增 `ui.canvas` / `ui.chart` / `ui.shader`（WGSL 着色器与颜色滤镜）等 9 种 UI 节点、跨插件注册表（`Contracts`）、64 MiB 隔离存储与受限命令执行 |
| 安装与授权 | `opencode plugin add` 安装；第三方插件默认拒绝一切特权能力，清单里声明 `capabilities` 后逐项审批；`v2.6.6` 起 OpenCode Web 与 Desktop 连接远程 `opencode serve` 同样支持运行第三方实验性 GUI 插件（按服务器隔离，**Settings › Extensions › Plugins** 按当前服务器过滤） |
| 调试 | 以图形界面启动调试版时，Desktop 默认监听本地插件目录。正式版可用 `opencode-desktop --live --plugin-dir ./plugins --plugin-hot` 启动，保存本地插件时自动重载。用 **View › Toggle Developer Tools** 打开 **Plugin Inspector** 和内联 JS REPL |
| 兼容性 | 旧的 Electron / 旧版 GUI 插件需要改写后才能用；导入路径从 `@opencode/plugin/gui*` 改为 `@opencode/plugin/gui-experimental/*`。`server` 和 `tui` 入口不受影响 |

在 **Settings › Extensions（扩展）** 里仍然可以集中管理：**MCPs** 开关与登录、**Plugins** 的 **Check for updates** 与逐个 **Update**、**Skills** 清单。

`v2.6.3` 还在 **Settings › Experimental** 恢复了 **MCP Apps** 开关（`io.modelcontextprotocol/ui` 前端支持，走 `mcp_apps` flag）。想自己写插件可以延伸阅读 [5.12a 插件基础](../5-advanced/12a-plugins-basics) 和 [5.12b 插件进阶](../5-advanced/12b-plugins-advanced)。

---

## 检查点 ✅

> 建议按顺序亲手做完这 5 项；哪一步卡住了，直接回对应章节复查。

- [ ] 打开 OpenCode Desktop，在 **Settings › Preferences** 里切换 Top 标签、Side 标签和 Sidebar 列表，并用 `Cmd+B` / `Alt+Home` 回到 Home
- [ ] 用 `Ctrl+Cmd+B`（macOS）或 `Ctrl+Alt+B`（Win/Linux）打开内置浏览器（首次需等引擎下载完成），从常用浏览器导入至少 1 个站点的登录态，重启 Desktop 后验证登录态仍在
- [ ] 在对话里让 Agent 用内置浏览器打开一个页面，用 `Cmd+Shift+C` / `Ctrl+Shift+C` 圈选一个页面元素发回会话；再对比普通点击和 `Shift+点击` 一个网页链接的区别
- [ ] 用 `` Ctrl+` `` 打开持久化终端，双击标签页改成自定义名字，在里面跑一条命令后划选输出 Quote 到输入框
- [ ] 分别试一遍：`Cmd+Shift+,` / `Ctrl+Shift+,` 弹出独立设置窗、在 **Appearance › Theme** 用方向键实时预览新主题、用 `Cmd+Shift+F` / `Ctrl+Shift+F` 搜一次旧会话标题、按 `Cmd+Shift+M` / `Ctrl+Shift+M` 做一次语音听写

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 第一次打开内置浏览器，面板一直在下载 | `v2.6` 起浏览器引擎不随安装包分发，首次使用要下载约 134–186 MB | 等下载完成即可；流量紧张可以错开，或按上文「内置浏览器的 4 道安全护栏」禁用 `browser` 插件 |
| 点击对话里的网页链接，跳到了系统浏览器 | `v2.6` 起默认用系统浏览器打开 | 按住 `Shift` 点击、右键选 **Open in OpenCode's browser**，或在 `v2.6.4+` 的 **Settings › Browser › Open links in** 里切换 |
| 升级后找不到 Inbox 布局或旧侧栏 | `v2.6.0` 移除了旧版侧栏、Inbox 布局和旧标签分组 | 在 `v2.6.4+` 的 **Settings › Preferences › Navigation** 选 **Tabs** 或 **Sidebar**（可用 **List options** 按项目/状态分组）；看全部会话用 Home |
| 启动脚本里的 `OPENCODE_DISABLE_EMBEDDED_WEB_UI` 等变量不生效 | 这 6 个变量（4 个 `OPENCODE_DESKTOP_*`、`OPENCODE_DISABLE_EMBEDDED_WEB_UI`、`OPENCODE_TEST_ONBOARDING`）在 `v2.6.0` 已删除 | 关更新用 `OPENCODE_DISABLE_AUTOUPDATE`，只用远程服务器用 `OPENCODE_NO_LOCAL_SERVER` 或 `--no-local-server` |
| 升级后内置浏览器里网站都是未登录 | Electron Cookie 迁移是惰性的：引擎第一次就绪且新 Profile 为空时才执行，系统钥匙串拒绝静默读取时不会弹窗 | 在 **Settings › Browser** 手动点一次 **Import**（列表里能看到旧版 OpenCode） |
| macOS 导入 Safari 登录态报 `Access was denied` | macOS 系统保护了 Safari Cookie 目录 | 在「系统设置 › 隐私与安全性 › 完全磁盘访问权限」勾选 OpenCode，重启后再导 |
| Windows 导入 Chrome / Edge 失败提示先退出浏览器 | Chromium 在 Windows 上运行期间会独占锁住 Cookie 数据库 | 彻底退出 Chrome/Edge（包括右下角托盘进程），再重新点 Import |
| 连上远程 OpenCode Server 后，内置浏览器里网站都是未登录状态 | 安全设计：远程服务器页面使用独立分区，默认关闭登录态共享 | 只对你完全信任的服务器，在 **Settings › Browser › Advanced** 开启 **Share sign-ins with remote servers** |
| 在内置浏览器里无法用 Passkey / 安全密钥登录 | macOS / Linux 端直接拒绝 Passkey；Windows 端只要标签页被 Agent 接管就永久关闭 Passkey | Windows 端可按 `Ctrl+T` 新开一个干净标签页登录；macOS / Linux 端请改用其他登录方式，或先在系统浏览器登录后导入该站点登录态 |
| Agent 打开的页面没有声音 | 默认设置：Agent 打开的页面静音 | 点该标签页上的扬声器徽标取消静音，或关掉 **Settings › Browser › Sound** 里的对应开关 |
| 按 `Cmd+W` / `Ctrl+W` 没关掉会话，反而把右侧浏览器或 Diff 关了 | 分层设计：右侧面板有标签时 `Cmd+W` 优先关面板标签 | 想一步关闭整个会话标签，按 `Cmd+Alt+W`（Win/Linux 为 `Ctrl+Alt+W`）；误关了按 `Cmd+Shift+T` / `Ctrl+Shift+T` 恢复 |
| 按 `Cmd+Shift+B` 没反应 | 默认的 Top 标签布局没有左侧栏 | 先把 **Settings › Preferences › Layout** 切到 Side 或 Sidebar |
| 按 `Cmd+Shift+M` 没反应，也找不到麦克风按钮 | 本机没有安装 Hex | 安装 Hex 后重试；没有 Hex 时听写功能整体隐藏 |
| 想用引用弹窗只发一条批注，按 `Enter` 却只是保存没发出去 | 在批注编辑弹窗里 `Enter` 是保存批注 | 按 `Cmd+Enter`（Win/Linux 为 `Ctrl+Enter`）即可单独发送该条引用，且保留主输入框草稿 |
| 删 Worktree 时提示跳过 | 目标 Worktree 处于活跃状态、仍关联会话，或存在未提交 / 未合并改动 | 先切出该目录、处理完未提交代码再删，避免误丢改动 |
| 权限确认条容易误点成「Always allow」而非「Allow once」 | `v2.6` 起 Desktop / Web 的权限拆分按钮以「Always allow」为主按钮，「Allow once」收在下拉菜单里（上游 [#72109](https://github.com/anomalyco/opencode/issues/72109) 与 PR #73250 截至 `v2.7.0` 仍未合并） | 审批高危命令前先展开下拉确认选 **Allow once**；已误点就用 `opencode api permission.saved.list` 查看、`opencode api delete /api/permission/saved/<psv_id>` 撤销（它覆盖你在 `opencode.json` 里写的 `ask`）；并在 `permissions` 规则数组里按最小权限预先固化策略（参见 [5.5 权限控制](/5-advanced/05-permissions#审计与撤销-opencode-api-permission-saved)） |
| Linux 桌面端报 `No compatible browser engine is available` | Arch / CachyOS 等发行版包提前从新 tag 构建，与线上稳定版引擎清单修订号短暂错配（上游 [#74651](https://github.com/anomalyco/opencode/issues/74651)） | 暂不需要内置浏览器时可在 `opencode.json` 加 `"plugins": ["-opencode.browser"]`，或改用官方 Release 安装包，详见[故障排除第 8 节](/appendix/troubleshoot#desktop-browser-engine-mismatch) |

---

## 本课小结

你学会了：

1. **v2.6 换了底座**：Desktop 和嵌入式 Web UI 告别 Electron / SolidJS，改为 Rust + Rune 原生应用，启动不拉 Chromium，支持差分更新和 AppImage 原地更新；系统要求提高到 macOS 13.0+ / Windows 10 1803+ / Linux `glibc 2.31+`，`beta` 通道退役，6 个旧环境变量删除。
2. **Desktop 与 TUI 分工配合**：两者共享同一套后端，Desktop 凭借三栏工作台、Tabs / Sidebar / Home 三种导航和标签拖出成窗，特别适合多任务和视觉协作。
3. **内置浏览器闭环**：独立沙箱引擎按需下载，自动迁移旧 Electron Cookie，共享登录态和扩展；Agent 通过 `@opencode/plugin-browser` 的 44 个操作读取控制台 / 网络、操控页面、跑 Lighthouse；链接默认用系统浏览器打开，`Shift+点击` 才进内置浏览器。
4. **持久化同步终端**：原生 Ghostty-VT 渲染，由 `opencode-pty` 守护进程绑定会话生命周期，重启不丢进程和滚动历史，自定义名称持久化，并实时同步到 TUI 和其他窗口。
5. **8 招高频提速**：独立设置窗跨窗同步、47 款主题与自定义主题 JSON、Home 与全服会话搜索、Question 键盘快答、标签拖出成窗与找回撤销、Hex 语音听写、Context 面板、引用弹窗直发。
6. **项目与插件生态**：关闭项目同步收掉全部关联标签，在 **Settings › Worktrees** 安全清理，内置面板全是 Psychoscript 插件，第三方也能用 `plugin.toml` + `.js` 实验性扩展桌面端。

---

## 相关课程

- [1.2 安装：5 分钟搞定](../1-start/02-install) - 获取并安装 OpenCode Desktop
- [2.2 管理对话](./02-sessions) - 会话归档、切换、回滚与后台无感压缩
- [2.3 常用快捷键推荐](./03-shortcuts) - TUI 与日常高频快捷键速查
- [3.5 自动化任务](../3-workflow/05-automations) - 用桌面端 Automations 工作台集中巡检定时任务
- [5.6a 主题配色](../5-advanced/06a-themes) - 进一步自定义 OpenCode 配色与主题文件
- [5.12a 插件基础](../5-advanced/12a-plugins-basics) - 了解 OpenCode 插件结构与扩展开发
- [5.20 上下文压缩](../5-advanced/20-compaction) - 看懂 Context 面板里自动压缩触发点的来历
- [5.25 Git Worktree](../5-advanced/25-git-worktree) - 多分支并行开发与 Worktree 深入玩法
- [OpenCode v2.6 更新日志](../changelog/v2.6) / [OpenCode v2.5 更新日志](../changelog/v2.5) - 查看桌面端从 Electron 到 Rune 的演进全记录

---

## 下一课预告

> 第二阶段到这里就全部打通了！接下来我们进入第三阶段，学习 **[3.1 Plan vs Build：规划与执行](../3-workflow/01-plan-build)**。
>
> 你会学到：
> - 什么时候先让 AI 只读规划（Plan），什么时候放手让它改代码（Build）
> - 用一个 `Tab` 键在「先想清楚」和「动手执行」之间切换
> - 怎么配合 Desktop 的 Diff 审阅和内置浏览器，把复杂任务拆稳落地

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 本课以 OpenCode `v2.6.3` 为基准，后续功能的源码链接指向对应版本的标签。

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| Rust / Rune 重写、资源占用、安装包缩小与 `v2.5.1` 自动迁移 | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L119-L119) · [`#L233-L235`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L233-L235) | 119, 233-235 |
| 系统要求、浏览器引擎后台下载、环境变量删除、`beta` 通道退役 | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L136-L142) | 136-142 |
| `v2.6.3`：Home 回归、自定义主题、实验开关恢复、Record keys | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L9-L14) · [`#L40-L43`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L40-L43) · [`#L65`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L65-L65) | 9-14, 40-43, 65 |
| `v2.6.4` 整合版侧栏、隐藏会话与统一模型选择器 | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L44-L48) | 44-48 |
| `v2.6.5` 提示词快捷键、侧栏操作和 Linux 退出快捷键 | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.5/CHANGELOG.md#L46-L52) | 46-52 |
| `v2.6.5` 发送、换行的默认按键与快捷键冲突处理 | [`mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L353-L359) · [`conflicts.rs`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/desktop/features/settings/src/pages/shortcuts/conflicts.rs#L159-L194) | 353-359, 159-194 |
| `v2.6.5` 侧栏分组与项目右键菜单 | [`new_navigation.rs`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/desktop/features/settings/src/new_navigation.rs#L16-L57) · [`project_head.rs`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/desktop/apps/desktop/src/shell/view/sidebar/project_head.rs#L83-L103) | 16-57, 83-103 |
| `v2.6.5` Markdown 和 HTML 预览宽度偏好 | [`markdown.rs`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/desktop/features/files/src/markdown.rs#L51-L85) | 51-85 |
| `v2.6.6` 远程 GUI 插件、Media 与侧栏标题 | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.6/CHANGELOG.md#L23-L25) | 23-25 |
| `v2.6.6` GUI 插件导出与本地热重载 | [`host.test.ts`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/plugin/test/host.test.ts#L156-L178) · [`fast-builds.md`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/docs/fast-builds.md#L9-L17) | 156-178, 9-17 |
| `v2.6.6` Media 分批加载和按需显示缩略图 | [`init.js`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/plugins/media/init.js#L63-L76) · [`panel.js`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/desktop/plugins/media/panel.js#L238-L270) | 63-76, 238-270 |
| 启动不拉 Chromium、Ghostty-VT、按需浏览器引擎、`--plugin-hot` | [`packages/desktop/README.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/README.md#L33-L60) | 33-60 |
| 四层架构与内置 Psychoscript 插件 | [`packages/desktop/ARCHITECTURE.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/ARCHITECTURE.md#L5-L13) · [`#L50-L60`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/ARCHITECTURE.md#L50-L60) · [`#L81-L99`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/ARCHITECTURE.md#L81-L99) | 5-13, 50-60, 81-99 |
| macOS 最低版本 13.0（`LSMinimumSystemVersion`） | [`packages/desktop/.cargo/config.toml`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/.cargo/config.toml#L48-L53) | 48-53 |
| Linux 构建目标 `glibc 2.31` | [`packages/desktop/scripts/setup-linux-zig-cc.sh`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/scripts/setup-linux-zig-cc.sh#L2-L12) · [`packages/desktop/docs/releasing.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/docs/releasing.md#L40-L40) | 2-12, 40 |
| Windows 10 1803+（AF_UNIX） | [`packages/desktop/crates/browser-pane/Cargo.toml`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/browser-pane/Cargo.toml#L56-L58) | 56-58 |
| `OPENCODE_DISABLE_AUTOUPDATE` | [`packages/desktop/features/updater/src/config.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/updater/src/config.rs#L102-L106) | 102-106 |
| `--no-local-server` / `OPENCODE_NO_LOCAL_SERVER` | [`packages/desktop/apps/desktop/src/workspace/servers/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/servers/mod.rs#L95-L112) | 95-112 |
| `--read-only` 只读窗口 | [`packages/desktop/apps/desktop/src/app.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/app.rs#L492-L492) · [`packages/desktop/crates/opencode-i18n/locales/rune/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/rune/en.json#L318-L318) | 492, 318 |
| 发布通道（仅 `latest` / `dev`）、差分更新、AppImage 与 `.tar.zst` 原地更新 | [`packages/desktop/docs/releasing.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/docs/releasing.md#L11-L16) · [`#L32-L40`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/docs/releasing.md#L32-L40) | 11-16, 32-40 |
| `ocpatch-v1` 差分格式 | [`packages/desktop/crates/update-delta/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/update-delta/src/lib.rs#L1-L12) | 1-12 |
| 浏览器引擎后台按需下载（Launch / Urgent / Update） | [`packages/desktop/crates/browser-pane/src/prefetch/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/browser-pane/src/prefetch/mod.rs#L1-L31) | 1-31 |
| 浏览器引擎分发与专有编解码器（H.264 / HEVC） | [`packages/desktop/docs/releasing.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/docs/releasing.md#L52-L61) · [`#L78-L80`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/docs/releasing.md#L78-L80) | 52-61, 78-80 |
| Electron Cookie 惰性一次性迁移 | [`packages/desktop/apps/desktop/src/surfaces/browser/cookie_migration.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/browser/cookie_migration.rs#L1-L15) · [`packages/desktop/crates/browser-pane/src/cookies/electron.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/browser-pane/src/cookies/electron.rs#L1-L25) | 1-15, 1-25 |
| 浏览器持久化 Profile（`browser-profile`） | [`packages/desktop/apps/browser-engine/src/profile.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/browser-engine/src/profile.rs#L1-L7) | 1-7 |
| 内置浏览器标签页持久化与启动恢复 | [`packages/desktop/apps/desktop/src/surfaces/browser/persist.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/browser/persist.rs#L1-L7) | 1-7 |
| 新会话起点与 Worktree 选项所在页面 | [`packages/desktop/features/settings/src/pages/general.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/general.rs#L119-L120) | 119-120 |
| 15 款浏览器导入源清单（Windows / macOS / Linux） | [`packages/desktop/crates/browser-pane/src/cookies/sources.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/browser-pane/src/cookies/sources.rs#L104-L156) · [`#L159-L196`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/browser-pane/src/cookies/sources.rs#L159-L196) · [`#L198-L226`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/browser-pane/src/cookies/sources.rs#L198-L226) | 104-156, 159-196, 198-226 |
| `Settings › Browser` 页面结构（导入 / 扩展 / 声音 / Advanced） | [`packages/desktop/plugins/browser/settings.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/browser/settings.js#L137-L206) · [`#L251-L292`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/browser/settings.js#L251-L292) · [`#L323-L330`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/browser/settings.js#L323-L330) · [`#L428-L446`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/browser/settings.js#L428-L446) | 137-206, 251-292, 323-330, 428-446 |
| 导入、扩展、静音与失败提示文案 | [`packages/desktop/plugins/browser/locales/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/browser/locales/en.json#L159-L176) · [`#L267-L315`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/browser/locales/en.json#L267-L315) | 159-176, 267-315 |
| 打开浏览器、静音命令与面板内快捷键 | [`packages/desktop/plugins/browser/init.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/browser/init.js#L1665-L1745) · [`#L1748-L1834`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/browser/init.js#L1748-L1834) | 1665-1745, 1748-1834 |
| 链接打开策略（系统浏览器 / Shift 进内置浏览器） | [`packages/desktop/apps/desktop/src/surfaces/browser/links.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/browser/links.rs#L26-L37) · [`#L93-L104`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/browser/links.rs#L93-L104) · [`#L179-L181`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/browser/links.rs#L179-L181) | 26-37, 93-104, 179-181 |
| 网页链接右键菜单（Open link / Open in OpenCode's browser / Copy link） | [`packages/desktop/apps/desktop/src/surfaces/files/reply.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/files/reply.rs#L651-L673) · [`packages/desktop/crates/opencode-i18n/locales/rune/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/rune/en.json#L319-L321) | 651-673, 319-321 |
| Agent Code Mode `browser.*` 工具命名空间注册 | [`packages/plugin-browser/src/tools.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin-browser/src/tools.ts#L199-L226) | 199-226 |
| 44 个 `browser.*` 操作定义 | [`packages/plugin-browser/src/rpc.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin-browser/src/rpc.ts#L292-L680) | 292-680 |
| 文件传输 5 MiB 上限 | [`packages/plugin-browser/src/files.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin-browser/src/files.ts#L42-L48) · [`#L167-L169`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin-browser/src/files.ts#L167-L169) | 42-48, 167-169 |
| 内置浏览器插件 id（`opencode.browser`） | [`packages/plugin-browser/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin-browser/src/index.ts#L6-L13) | 6-13 |
| Passkey 门禁（macOS / Linux 拒绝，Windows Agent 接管后拒绝） | [`packages/desktop/apps/browser-engine/src/passkeys.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/browser-engine/src/passkeys.rs#L1-L13) | 1-13 |
| 剪贴板写入门禁 | [`packages/desktop/apps/browser-engine/src/clipboard_gate.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/browser-engine/src/clipboard_gate.rs#L1-L26) | 1-26 |
| Chromium Linux 系统沙箱探测 | [`packages/desktop/apps/browser-engine/src/linux_sandbox.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/browser-engine/src/linux_sandbox.rs#L1-L17) | 1-17 |
| Ghostty-VT 终端表面 | [`packages/desktop/features/terminal-surface/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/terminal-surface/src/lib.rs#L1-L4) · [`rename.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/terminal-surface/src/rename.rs#L1-L9) | 1-4, 1-9 |
| 切换 / 新建终端命令与快捷键、`open_terminal` MCP 工具 | [`packages/desktop/plugins/terminal/init.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/terminal/init.js#L119-L183) | 119-183 |
| 持久化终端创建、重命名与 `handoff` | [`packages/core/src/persistent-pty/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/persistent-pty/index.ts#L225-L246) · [`#L282-L289`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/persistent-pty/index.ts#L282-L289) · [`#L351-L356`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/persistent-pty/index.ts#L351-L356) · [`daemon.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/persistent-pty/daemon.ts#L201-L201) | 225-246, 282-289, 351-356, 201 |
| 持久化终端事件定义（`persistent-pty.added / updated / removed`） | [`packages/schema/src/persistent-pty.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/persistent-pty.ts#L70-L72) | 70-72 |
| TUI 持久化终端实时同步订阅 | [`packages/tui/src/context/session-terminals.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/context/session-terminals.tsx#L57-L65) | 57-65 |
| 全部快捷键总表 | [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L185-L337) · [`#L486-L490`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L486-L490) · [`base.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/base.rs#L150-L175) | 185-337, 486-490, 150-175 |
| 导航设置：Tabs / Sidebar、Top / Side 与默认值 | [`packages/desktop/features/settings/src/new_navigation.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/new_navigation.rs#L16-L28) · [`packages/desktop/features/settings/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/lib.rs#L434-L439) | 16-28, 434-439 |
| Sidebar 列表的 Pinned / Recent 分段 | [`packages/desktop/apps/desktop/src/shell/navigation/list.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/navigation/list.rs#L443-L465) | 443-465 |
| Home：按天列会话、按服务器分组、Settings / Automations 入口 | [`packages/desktop/apps/desktop/src/shell/view/home.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/home.rs#L18-L45) · [`home/servers.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/home/servers.rs#L9-L23) · [`home/projects.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/home/projects.rs#L70-L80) | 18-45, 9-23, 70-80 |
| 标题栏与侧栏的 Home / 搜索 / Automations 按钮 | [`packages/desktop/apps/desktop/src/shell/view/titlebar.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/titlebar.rs#L136-L137) · [`#L200-L211`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/titlebar.rs#L200-L211) | 136-137, 200-211 |
| 标签拖出成窗 | [`packages/desktop/apps/desktop/src/workspace/windows/tear.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/windows/tear.rs#L1-L12) · [`#L232-L234`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/windows/tear.rs#L232-L234) | 1-12, 232-234 |
| 关闭窗口保留（最近 10 个，7 天）与恢复 | [`packages/desktop/apps/desktop/src/workspace/windows/reopen.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/windows/reopen.rs#L1-L12) · [`#L36-L38`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/windows/reopen.rs#L36-L38) | 1-12, 36-38 |
| 已关闭草稿标签保留 `DRAFT_DAYS = 7` | [`packages/desktop/apps/desktop/src/shell/tabs/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/tabs/mod.rs#L325-L333) | 325-333 |
| Recently closed 菜单（最多 10 条） | [`packages/desktop/apps/desktop/src/shell/tabs/recently_closed.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/tabs/recently_closed.rs#L1-L21) | 1-21 |
| 撤销提示条 `SECS = 8.0` | [`packages/desktop/apps/desktop/src/session/composer/undo.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/session/composer/undo.rs#L1-L19) | 1-19 |
| 独立设置窗：单例、默认 `980×720`、跨窗同步 | [`packages/desktop/apps/desktop/src/workspace/windows/open.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/windows/open.rs#L495-L527) · [`placement.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/windows/placement.rs#L425-L434) · [`settings_sync.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/windows/settings_sync.rs#L37-L52) | 495-527, 425-434, 37-52 |
| 47 款内置主题、5 段色板、搜索与实时预览 | [`packages/desktop/crates/opencode-ui/src/themes.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/themes.rs#L1-L22) · [`apps/desktop/assets/themes.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/assets/themes.json) · [`theme_swatch.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/theme_swatch.rs#L1-L23) · [`theme_picker.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/theme_picker.rs#L1-L3) | 1-22, 全文件, 1-23, 1-3 |
| 自定义主题 JSON 的发现与加载（`themes` 目录） | [`packages/desktop/apps/desktop/src/shell/appearance/custom_themes.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/appearance/custom_themes.rs#L1-L15) · [`#L320-L385`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/appearance/custom_themes.rs#L320-L385) | 1-15, 320-385 |
| 默认字体与渲染器选项 | [`packages/desktop/features/settings/src/types.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/types.rs#L72-L79) · [`#L270-L300`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/types.rs#L270-L300) | 72-79, 270-300 |
| Home 会话搜索与粘贴 Session ID 直达 | [`packages/desktop/features/workspace-tools/src/home_search.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/workspace-tools/src/home_search.rs#L1-L27) | 1-27 |
| 服务端标题搜索（每页 50 条） | [`packages/desktop/features/workspace-tools/src/remote_search.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/workspace-tools/src/remote_search.rs#L1-L22) | 1-22 |
| `opencode://` 深链接协议 | [`packages/desktop/apps/desktop/src/workspace/system/deep_links/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/system/deep_links/mod.rs#L1-L22) · [`parse.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/system/deep_links/parse.rs#L44-L64) | 1-22, 44-64 |
| Question 面板：800ms 防误触、按键分类与校验 | [`packages/desktop/crates/session-view/src/dock/question/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/session-view/src/dock/question/mod.rs#L24-L26) · [`#L440-L462`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/session-view/src/dock/question/mod.rs#L440-L462) · [`composer/inner.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/session-view/src/dock/question/composer/inner.rs#L345-L431) | 24-26, 440-462, 345-431 |
| Hex 语音听写 | [`packages/desktop/features/dictation/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/dictation/src/lib.rs#L1-L20) | 1-20 |
| Context 面板（Map / 增长条 / Ledger / Raw / 导出） | [`packages/desktop/plugins/context/plugin.toml`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/context/plugin.toml#L1-L7) · [`init.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/context/init.js#L1-L3) | 1-7, 1-3 |
| 引用批注 `Cmd/Ctrl+Enter` 单独发送 | [`packages/desktop/features/annotations/src/quote/editor.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/annotations/src/quote/editor.rs#L125-L134) · [`packages/desktop/apps/desktop/src/session/inbox/send.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/session/inbox/send.rs#L609-L624) | 125-134, 609-624 |
| 关闭项目并原子关闭其全部关联标签页 | [`packages/desktop/apps/desktop/src/workspace/projects.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/projects.rs#L383-L402) · [`packages/desktop/apps/desktop/src/shell/view/home/projects.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/home/projects.rs#L265-L281) | 383-402, 265-281 |
| Worktree 盘点与批量删除防呆 | [`packages/desktop/features/settings/src/pages/worktrees.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/worktrees.rs#L1-L5) · [`worktrees/delete.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/worktrees/delete.rs#L1-L6) | 1-5, 1-6 |
| 新会话起点与 Worktree 选项 | [`packages/desktop/crates/opencode-i18n/locales/rune/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/rune/en.json#L500-L512) | 500-512 |
| `Settings › Extensions` 扩展管理与插件检查更新 | [`packages/desktop/features/settings/src/pages/extensions.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/extensions.rs#L1-L5) | 1-5 |
| 会话 Details 弹层与 `Cmd+Shift+Y` | [`packages/desktop/plugins/details/init.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/details/init.js#L1-L7) · [`#L293-L298`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/details/init.js#L293-L298) | 1-7, 293-298 |
| Psychoscript 插件契约：15 个插槽、19 个贡献点 | [`packages/desktop/crates/opencode-plugin-spec/contract.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-plugin-spec/contract.json#L134-L150) · [`#L2654-L2673`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-plugin-spec/contract.json#L2654-L2673) · [`writing-a-plugin.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-plugin-spec/docs/writing-a-plugin.md#L1-L80) | 134-150, 2654-2673, 1-80 |
| `./gui-experimental` 入口（Psychoscript 清单或旧版 CJS 包） | [`packages/plugin/src/host.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/host.ts#L30-L33) | 30-33 |
| 实验开关：MCP Apps | [`packages/desktop/features/settings/src/pages/experimental.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/experimental.rs#L119-L133) · [`packages/desktop/apps/desktop/src/session/meta/flags.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/session/meta/flags.rs#L584-L584) | 119-133, 584 |
| 标签右键菜单（关闭其他 / 右侧 / 下方标签页） | [`packages/desktop/features/session-menu/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/session-menu/src/lib.rs#L283-L297) | 283-297 |

**关键常量**：
- `KEEP = 10`：可恢复的已关闭窗口数量上限
- `DRAFT_DAYS = 7`：带内容的草稿标签可恢复天数
- `SECS = 8.0`：撤销提示条显示的秒数
- `MAX_THEME_FILE_BYTES = 512 * 1024`：单个自定义主题文件的大小上限
- `ELECTRON_PARTITION_DIR = "opencode-browser"`：旧 Electron 版内置浏览器分区名，只用于读取旧 Cookie

**关键函数**：
- `no_local_server_override()`：判断 `--no-local-server` 或 `OPENCODE_NO_LOCAL_SERVER` 是否生效
- `read_electron_cookies_silent()`：只读、静默地读取旧 Electron 版 OpenCode 的 Cookie
- `route_web_or_app_link()`：决定一个链接走系统浏览器还是内置浏览器
- `close_project()`：在关闭项目时批量关闭该项目及所有 Worktree 的已开标签页
- `open_settings_window()`：创建或聚焦复用独立的 Pop-out Settings 窗口

</details>
