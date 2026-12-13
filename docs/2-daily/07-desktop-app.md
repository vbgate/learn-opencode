---
title: OpenCode Desktop 与内置浏览器：桌面工作台实战
subtitle: 从内置浏览器、持久化同步终端到多标签高频操作，一套打通 OpenCode v2 桌面端
course: OpenCode 中文实战课
stage: 第二阶段
lesson: "2.7"
duration: 25 分钟
practice: 25 分钟
level: 新手
description: 学会使用 OpenCode v2 桌面端工作台：对比 Desktop 与 TUI 分工、用内置浏览器导入 Chrome/Edge/Firefox/Safari 登录态与扩展让 Agent 直接操控页面、配置重启不丢历史的持久化同步终端，以及独立设置窗、主题色板、全服搜索和 GUI 插件生态。
tags:
  - OpenCode Desktop
  - 内置浏览器
  - 持久化终端
  - 桌面端
  - 主题
  - 快捷键
  - GUI 插件
prerequisite:
  - 2.1 界面与基础操作
  - 2.3 常用快捷键推荐
---

# OpenCode Desktop 与内置浏览器

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/2-daily/desktop-app-notes.mini.webp"
     alt="OpenCode Desktop 与内置浏览器学霸笔记"
     data-zoom-src="/images/2-daily/desktop-app-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

> 💡 **一句话总结**：OpenCode Desktop 不是把终端套了层壳，它把对话、带登录态的内置浏览器、重启不断线的持久终端和多项目管理装进了同一个工作台。

写代码或做运营时，你是不是经常在 4 个窗口之间来回切：终端里问 AI、Chrome 里看已登录的后台页面、另一个终端里盯构建日志、编辑器里翻 Diff？一不小心把服务重启了，终端日志全没了；想让 AI 帮你看一眼登录后的页面，还得手动截一堆图贴进去。

**OpenCode Desktop** 就是为解决这个问题准备的图形化工作台。在 OpenCode v2（本文基于 `v2.5.1` 源码实测）中，Desktop 与终端版 TUI 共享同一套本地或远程服务，但额外自带 **Built-in Browser（内置浏览器）**、**持久化同步终端**、**独立设置窗**、**47 款 WCAG 2.2 校准主题** 以及完整的 **GUI 插件体系**。

本课会带你从零跑通桌面端高频工作流，老手也能挖出不少能直接省下切换成本的底层机制和快捷键。

---

## 学完你能做什么

- 判断什么时候用 OpenCode Desktop、什么时候用 TUI，以及怎么让两者连同一套服务并行配合
- 一键从 Chrome、Edge、Firefox 或 Safari 导入登录态、浏览历史与扩展，让 Agent 直接读取和操作你已登录的网页
- 在会话里打开重启不丢历史、支持自定义重命名、还能在 TUI 与多窗口间实时同步的持久化终端
- 用熟 6 个高频效率招式：独立设置窗、5 色色板主题搜索、全服会话标题搜索、新版 Question UI 键盘快答、侧边栏/标签栏快捷键、引用弹窗直接发送
- 分清 `Settings › Projects（项目）` 与 `Settings › Worktrees（工作区）`，清理项目时同步收掉所有相关标签页
- 看懂桌面端 GUI 插件生态，知道怎么在设置里检查更新插件，以及未来可以扩展哪些界面能力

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

- [ ] 已安装 OpenCode Desktop（还没装请看 [1.2 安装](../1-start/02-install) 的桌面版章节，支持 macOS、Windows、Linux）
- [ ] 已升级到 OpenCode `v2.5.1` 或更高版本（老版本升级请看 [1.5 版本更新](../1-start/05-update)）
- [ ] 至少完成了一个模型的连接配置（参见 [1.4 连接模型](../1-start/04-connect)）
- [ ] 熟悉基本对话与快捷键概念（参见 [2.1 界面与基础操作](./01-interface)、[2.3 常用快捷键推荐](./03-shortcuts)）

验证 CLI 与服务端版本是否为 `v2.5.1+`：

```bash
# 查看当前 OpenCode 版本
opencode --version
```

**你应该看到**：输出 `2.5.1` 或更高版本号。打开 OpenCode Desktop 后，也可以在 **Settings › About（关于）** 里确认桌面端版本。

---

## 核心思路：一张图看懂 Desktop 工作台

很多人第一次打开 OpenCode Desktop，会以为它是「另一个独立的 AI 工具」。不是的。

OpenCode v2 采用的是 **Client / Server 架构**：不管你用终端 TUI 还是用 Desktop，背后连的都是同一个 OpenCode Server（本地自带或远程服务器）。所以你在 TUI 里开的会话、跑的持久终端、切换的模型，在 Desktop 里打开就能无缝接上。

Desktop 真正多出来的，是围绕「单屏并行协作」设计的三栏工作台：

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ [Home]  [会话标签 1] [会话标签 2] [会话标签 3] [+]        [搜索] [设置]    │ ← 标题栏多标签条
├─────────────┬─────────────────────────────┬──────────────────────────────┤
│             │  会话标题 · 分支 · 模型/Agent │ [Diff] [浏览器] [文件] [终端+]│ ← 右侧边栏多标签条
│  侧边栏      │                             ├──────────────────────────────┤
│  (可选竖排   │  对话时间线                  │                              │
│   标签/项目/ │  · AI 回复 & 划选引用        │  内置浏览器 / 持久化终端      │
│   置顶/收件箱)│  · 新版 Question 键盘快答   │  / 代码 Diff 审阅 / 文件预览  │
│             ├─────────────────────────────┤                              │
│             │  > 输入框 (@文件 / 附件 / !) │  (可直接圈选元素发给 AI)      │
└─────────────┴─────────────────────────────┴──────────────────────────────┘
```

记住这个分工，后面所有操作就顺理成章了：

1. **左边和顶部**管「切换」：项目、多会话标签、全服搜索、Automations 自动化面板
2. **中间**管「沟通」：对话时间线、输入框、引用批注、Agent 提问交互
3. **右边**管「现场」：代码 Diff 审阅、内置浏览器、文件查看器、持久化终端

---

## 一、OpenCode Desktop vs TUI：怎么选、怎么配合

### 什么时候用 Desktop，什么时候用 TUI？

先看一张实打实的对比表（所有能力均按 `v2.5.1` 现状整理）：

| 维度 | 终端版（TUI） | 桌面端（Desktop） |
|------|---------------|-------------------|
| 启动与资源占用 | 极快，纯终端低内存，SSH 远程机器直接跑 | Electron 图形应用，功能全但略占内存 |
| 内置浏览器 | ❌ 不支持（桌面端专属） | ✅ 内置 Chromium，支持导入登录态/历史/扩展与 Agent 操控 |
| 持久化同步终端 | ✅ 支持连接同一套持久终端 | ✅ 侧边栏多终端标签，支持 `ghostty-web` 渲染与双击重命名 |
| 多标签与多项目 | 单终端窗口会话切换 | ✅ 顶部水平标签 / 侧边栏竖排标签 / 收件箱三种布局 |
| 代码 Diff 与批注 | 终端内文本展示 | ✅ 图形化 Diff、原生划选复制、浮窗 **Add comment** 批注 |
| 多模态与视觉交互 | 支持图片引用与多模态模型 | ✅ 粘贴图片自动插入 `@filename` 内联标签、网页圈选元素批注 |
| 独立设置窗与主题 | 终端配色主题（`cli.json`） | ✅ Pop-out 独立设置窗、5 色色板搜索、47 款 WCAG 2.2 主题 |
| 提醒与状态反馈 | 可在 `cli.json` 手动开启通知 | ✅ 原生系统通知、Windows 任务栏进度与未读闪烁提醒 |

### 什么时候推荐用桌面端？

- **做前端 / 全栈 / 网页相关任务**：代码在中间改，右侧内置浏览器实时预览，AI 自己点按钮、抓控制台报错、跑 Lighthouse 审计。
- **同时盯多个项目或长任务**：开一排会话标签，切去干别的事，Windows 任务栏图标或系统通知会告诉你哪个会话在等你点权限或回答问题。
- **频繁审 Diff、做文字/文档批注**：图形化 Diff 里划选几行代码就能浮出 **Add comment** 写批注，比纯命令行舒服得多。
- **喜欢鼠标 + 快捷键混合操作**：搜索主题、管理工作区、检查插件更新、导入浏览器登录态都能可视化一步搞定。

### 3 种多标签与侧边栏布局

打开 **Settings › Preferences（偏好设置）**，在界面模式设置里可以根据你的屏幕习惯切换三种标签布局：

| 布局模式 | 界面形态 | 适合场景 |
|----------|----------|----------|
| **顶部标签（`horizontal`，默认）** | 像浏览器一样在顶部横排展示会话标签 | 常规宽屏、习惯浏览器多标签操作 |
| **侧边栏标签（`vertical`）** | 把打开的会话标签竖排收进左侧栏，支持置顶和项目分组 | 超宽屏、习惯 Arc / VS Code 侧边栏工作流、常开 10+ 个标签 |
| **收件箱（`inbox`）** | 隐藏标签栏，以待办/消息流视角聚焦需要你处理的会话 | 多任务并发、只关心「谁在等我回复」 |

::: tip 💡 老司机的选择：TUI 和 Desktop 同时开
不用二选一。两者连的是同一台 OpenCode Server，完全可以同时开着：
- 写代码、看网页、审 Diff 用 **Desktop**
- 临时在别的终端窗口敲命令、跑脚本用 **TUI**

从 `v2.5.1` 起，Desktop 还带来了两项多标签/多端硬优化：
1. **标题栏多标签条渲染去二次方开销**：同时开几十个会话标签也不再互相拖慢重绘。
2. **跨客户端模型选择器实时同步**：`v2.5.1` 补齐了跨客户端模型选择器实时同步，与既有的 Agent 选择器同步一起保持多端状态一致。你在 TUI 或另一台设备上切换当前会话的模型或 Agent 后，Desktop 输入框上的选择器都会自动更新。
:::

---

## 二、内置浏览器（Built-in Browser）：登录态共享 + Agent 直接操控网页

从 `v2.4.0` 开始，OpenCode Desktop 内置了一套基于 Electron 原生视图的 Chromium 浏览器。它最爽的地方不是「能打开网页」，而是把**你的登录态**和 **AI 的手脚**接通了。

::: info 🤔 什么是「持久化共享 Profile」？
普通自动化脚本（比如默认启动的 Playwright）每次打开都是一个空白无痕窗口，所有网站都要重新扫码、输密码、过二步验证。

OpenCode Desktop 的内置浏览器在底层维护了一个全应用共享的持久化分区（`persist:opencode-browser`），存在应用本地数据目录里：
- **跨会话共享**：你在会话 A 里登录了 GitHub、Jira 或公司内网后台，在会话 B 里点开链接依然是已登录状态。
- **重启保留**：关掉 Desktop 再打开，不仅 Cookie 和扩展都在，每个会话上次打开的浏览器标签页也会自动恢复（渲染端还会额外缓存最近 50 个会话的标签标题与图标，启动时可秒显）。
- **独立于系统浏览器**：在 OpenCode 里清理浏览数据不会动你原本 Chrome / Edge / Safari 里的任何数据。
:::

### 跟我做 第 1 步：打开内置浏览器并导入登录态与浏览历史

**为什么**  
先把自己常用浏览器的登录态和历史带进来，后面点对话里的链接或者让 AI 帮你看后台页面，都不用反复登录。

**怎么做**

1. 在任意会话中，按 <kbd>Ctrl</kbd>+<kbd>Cmd</kbd>+<kbd>B</kbd>（macOS）或 <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>B</kbd>（Windows / Linux），或者点击右侧边栏标签条的 `+` 按钮选择 **Browser（浏览器）**。
2. 第一次打开内置浏览器时，新标签页上会出现一张引导卡片 **Bring your sign-ins and history**，自动排在最前面的是你最近活跃的浏览器，可以直接点 **Import** 一键导入，也可以点 **Choose sites to import** 精挑细选。
3. 如果当时点掉了引导，随时按 <kbd>Cmd</kbd>+<kbd>,</kbd>（Windows / Linux 为 <kbd>Ctrl</kbd>+<kbd>,</kbd>）打开设置，进入左侧 **Browser（浏览器）** 页面，在 **Import from another browser** 区域点击对应浏览器右侧的 **Import**。

```text
Settings › Browser（浏览器）
├── Import from another browser     ← 自动检测本机已安装浏览器与多 Profile
│   ├── Google Chrome (Profile 1)   [ Import ]
│   ├── Microsoft Edge              [ Import ]
│   └── Safari / Firefox / Arc ...  [ Import ]
├── Extensions                      ← 管理与安装浏览器扩展 [ + Add ]
├── Open links in OpenCode          ← 开关：对话链接在内置浏览器打开
└── Advanced ▸                      ← 展开高级项
    ├── Share sign-ins with remote servers  (默认关闭，仅对信任远程服务开启)
    ├── Open browser automatically          (默认开启，Agent 打开页面时自动展示)
    ├── Import cookie file                  (支持 cookies.txt 或 JSON)
    ├── Site permissions                    (摄像头/麦克风/定位/通知/剪贴板授权管理)
    └── Browser data                        (查看 Cookie 数量 / Clear browsing data)
```

在弹出的导入窗口里，你可以精细控制三件事：
- **选 Profile**：如果 Chrome 有「工作」和「个人」两个配置，可以只导工作那个。
- **选内容**：勾选 **Sign-ins（登录态）** 和/或 **Browsing history（浏览历史）**。
- **选站点**：选 **All sites（全部站点）**，或者切到 **Only sites I choose（仅选择指定站点）**，通过搜索框只导入 `github.com`、公司内网域名等几个你放心让 AI 协作的站点。

**支持哪些浏览器？**（直接核对 `v2.5.1` 源码清单）

| 操作系统 | 支持自动识别导入的浏览器 |
|----------|--------------------------|
| **macOS** | Google Chrome、Microsoft Edge、Safari、Firefox、Arc、Brave、Vivaldi、Opera、Chromium、Helium、Dia、Comet、Zen、LibreWolf、Floorp |
| **Windows** | Google Chrome、Microsoft Edge、Firefox、Brave、Arc、Vivaldi、Opera、Chromium、Helium、Zen、LibreWolf、Floorp |
| **Linux** | Google Chrome、Microsoft Edge、Firefox（含 Snap 版）、Brave、Vivaldi、Opera、Chromium、Helium、Zen、LibreWolf、Floorp |

如果你的浏览器不在列表里，或者你只想从插件/Playwright 导出单个站点的 Cookie，可以展开 **Settings › Browser › Advanced**，用 **Import cookie file** 导入 `cookies.txt` 或 JSON 格式文件。

**你应该看到**：引导条/卡片或对应浏览器行提示「Imported sign-ins and history from Google Chrome」（若仅勾选登录态则为「Imported sign-ins from ...」；仅使用 Cookie 文件导入时会显示具体 Cookie 条数）；在浏览器面板内完成导入后，当前页面会自动刷新并进入已登录状态。

::: warning ⚠️ 不同系统的三个权限提醒（避坑必看）
1. **macOS 导入 Chrome / Edge / Arc 等 Chromium 系浏览器**：系统会弹出钥匙串密码确认窗（程序名显示为 `security`）。**请点「允许（Allow）」，不要点「始终允许（Always Allow）」**，避免其他应用也能静默读取你的浏览器加密密钥。
2. **macOS 导入 Safari**：macOS 保护了 Safari 数据目录，需要先在「系统设置 › 隐私与安全性 › 完全磁盘访问权限（Full Disk Access）」里给 OpenCode 打开开关。
3. **Windows 导入 Chrome / Edge**：Windows 上 Chromium 运行时会独占锁定 Cookie 数据库。如果提示 `Quit Chrome and try again`，先彻底退出那个浏览器（含托盘图标），再点一次导入即可。
:::

### 跟我做 第 2 步：给内置浏览器安装扩展

**为什么**  
平时查文档离不开广告拦截、React DevTools、JSON 格式化或者密码管理器？内置浏览器支持直接装 Chromium 扩展。

**怎么做**

1. 进入 **Settings › Browser（浏览器） › Extensions**，点击 **+ Add**。
2. 弹窗提供 3 种安装途径：
   - **贴商店链接**：直接粘贴 Chrome Web Store 或 Edge Add-ons 的扩展页面链接。
   - **从本机 Chromium 浏览器复制**：下拉选择 Chrome / Edge / Brave / Arc 等 Profile，直接勾选你已经装过的扩展。
   - **本地文件夹加载**：点底部的 **Load from folder**，加载你正在开发的未打包扩展目录。
3. 点击添加后，OpenCode 会先展示**权限与兼容性审查页**：明确列出扩展能访问哪些站点、是否读取 Cookie/剪贴板；若存在兼容限制还会明确标注兼容性结论（`Partly supported` 部分支持，或 `Not supported` 不支持；悬停可查看缺失的浏览器能力），确认信任后再装入。

**你应该看到**：扩展出现在 **Extensions** 列表中，带独立的启用开关和删除按钮，并在当前会话的内置浏览器中生效。

### 跟我做 第 3 步：让 Agent 直接读写你的已登录页面

**为什么**  
当你打开 OpenCode Desktop 会话时，桌面端会自动通过 RPC 挂载到当前会话，向 AI 暴露 `@opencode/plugin-browser` 提供的 `browser` 命名空间工具（通过 Code Mode 调用）和内置 `browser` Skill。你不用再自己手动截图、复制 DOM 或贴 Network 报错了。

**Agent 实际能用内置浏览器做什么？**

| 能力分组 | 核心工具（`browser.*`） | 典型实战用法 |
|----------|--------------------------|--------------|
| **标签与本地预览** | `tabs.open`、`tabs.list`、`tabs.focus`、`tabs.close` | 打开网页 URL，或传入 `path` 直接在桌面端预览工作区里的 HTML / 文档文件 |
| **导航与框架** | `navigate`、`back`、`forward`、`reload`、`stop`、`frames` | 跳转路由、切换 iframe、刷新验证热更新结果 |
| **观测与截图** | `snapshot`、`find`、`evaluate`、`wait`、`screenshot` | 抓取页面结构树和元素 `@ref`、等异步接口渲染完成、截图查看视觉排版（标签页在后台也能截图，包括整页长图 `fullPage: true`；在 macOS 上需确保 OpenCode 窗口未最小化或隐藏） |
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

2. 当内置浏览器打开页面后，如果你想指着页面上某个具体按钮让 AI 改样式，按 <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>C</kbd>（Windows / Linux 为 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>C</kbd>）开启**网页元素批注模式**。
3. 鼠标点中目标按钮，在浮出的评论框里写下「把这个按钮间距拉大一点，颜色改成主色」，回车加入会话或直接发送。

**你应该看到**：输入框上方出现一条带网页图标的批注芯片，它不仅带上了你的文字，还把该元素的 CSS 选择器和实时浏览器 `@ref` 一起传给了 AI，AI 能精准定位到页面上的那个 DOM 节点。

### 内置浏览器快捷键与安全边界

在内置浏览器面板获得焦点时，下面这些快捷键直接和 Chrome 习惯一致：

| 操作 | macOS | Windows / Linux |
|------|-------|-----------------|
| 打开内置浏览器 | `Ctrl+Cmd+B` | `Ctrl+Alt+B` |
| 新建浏览器标签页 | `Cmd+T` | `Ctrl+T` |
| 关闭当前浏览器标签页 | `Cmd+W` | `Ctrl+W` |
| 聚焦地址栏 | `Cmd+L` | `Ctrl+L` |
| 刷新页面 | `Cmd+R` 或 `F5` | `Ctrl+R` 或 `F5` |
| 忽略缓存强刷 | `Cmd+Opt+R` | `Ctrl+F5` |
| 页内查找 / 下一个 / 上一个 | `Cmd+F` / `Cmd+G` / `Cmd+Shift+G` | `Ctrl+F` / `Ctrl+G`（或 `F3`） / `Ctrl+Shift+G`（或 `Shift+F3`） |
| 圈选网页元素并批注 | `Cmd+Shift+C` | `Ctrl+Shift+C` |
| 临时改用系统默认浏览器打开对话链接 | `Shift+点击链接` | `Shift+点击链接` |

::: warning 🔒 内置浏览器的 4 道安全护栏
1. **远程服务器默认不共享你的登录态**：当你连接远程 OpenCode Server 时，内置浏览器会通过安全隧道走**远程服务器的网络**（所以你能在桌面直接打开远端服务器上的 `localhost:8000`，不用暴露公网端口！），但会使用独立隔离分区，**默认关闭登录态共享**。只有在 **Settings › Browser › Advanced** 手动打开 **Share sign-ins with remote servers** 后，才会把 Cookie 同步给信任的远程服务器。
2. **禁止 Agent 用剪贴板快捷键**：通过 CDP 发送的 Agent 按键会主动拦截 `Cmd/Ctrl+C/V/X` 和右键菜单快捷键，防止网页诱导窃取剪贴板。
3. **Passkey 保护**：macOS 与 Linux 端内置浏览器暂不支持 Passkey / 安全密钥登录（需改用其他登录方式或从系统浏览器导入登录态）；Windows 端支持系统 Passkey，但凡是 Agent 接触过的标签页会自动关闭 Passkey，此时可按 `Ctrl+T` 新开一个干净标签页自己登录。
4. **随时完全禁用**：如果你所在团队或项目不需要 Agent 操控浏览器，在 `opencode.json` 中加上一行即可全局关闭：

```jsonc
// opencode.json
{
  "plugins": ["-opencode.browser"] // 禁用内置浏览器服务端插件
}
```
:::

---

## 三、持久化同步终端（Persistent Terminals）：重启不断、跨端同步

以前用各类 IDE 或聊天工具的内置终端，最烦的是「一刷新、一重启，里面跑着的 `dev server` 和满屏报错日志全没了」。从 `v2.2.4` 开始，OpenCode 引入了全新的持久化终端架构，把这个问题彻底解掉了。

::: info 🤔 为什么重启 OpenCode 后终端和日志还在？
OpenCode 把终端进程交给了独立的轻量守护进程 `opencode-pty`（`PersistentPty` 服务，运行数据默认存在 `<state>/pty`），而不是绑在某一个前端窗口上：
1. **按会话绑定**：每个终端创建时都以 `sessionID` 作为分组（`group_id`），属于这个会话的资产；只有当你删除整个会话时，OpenCode 才会自动清理它的终端。
2. **服务重启交接（Handoff）**：当你升级或重启 OpenCode Server 时，守护进程会通过交接票据把正在运行的 Shell 进程原地保留下来，客户端重连后按 `output_head` / `output_tail` 偏移量自动回放之前的 scrollback 滚动历史。
3. **多端主从同步（Controller / Observer）**：无论是多个 Desktop 窗口，还是 Desktop 和终端 TUI 同时打开同一个会话，大家订阅的都是同一批服务端事件（`persistent-pty.added / updated / removed`），输出实时同步，谁操作谁接管控制权。
:::

### 跟我做：在会话里用好持久化终端

**第 1 步：打开和新建持久终端**

**为什么**  
在会话右侧边栏直接开终端，跑测试、起本地服务、盯日志，不用切去 iTerm / Windows Terminal。

**怎么做**

- 按 `` Ctrl+` ``（或在输入框敲 `/terminal`）：切换显示/隐藏当前会话的终端；如果这个会话还没建过终端，会自动为你创建一个。
- 按 <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>T</kbd>（或点侧边栏 `+` → **Terminal**）：在当前会话里再开一个新的终端标签页（比如一个跑前端、一个跑后端）。
- 焦点在终端里时，按 <kbd>Cmd</kbd>+<kbd>W</kbd>（Windows / Linux 为 <kbd>Ctrl</kbd>+<kbd>W</kbd>）关闭当前终端标签页。

**你应该看到**：右侧面板出现带 OpenMono 字体渲染的交互式终端（基于 `ghostty-web`），且启动目录自动落在当前会话的项目目录或 Worktree 里。

**第 2 步：自定义重命名（重启也不会被覆盖）**

**为什么**  
开三四个终端后，全叫 `Terminal 1`、`Terminal 2` 根本分不清哪个跑着数据库、哪个在跑构建。

**怎么做**

1. **双击**终端标签页的标题文字，或者**右键**标签页选择 **Rename（重命名）**。
2. 输入清晰的名字（例如 `web-dev` 或 `pytest-watch`），按回车保存。

**你应该看到**：标签标题变成你起的名字。因为 OpenCode 在守护进程里把用户自定义的 `user_title` 和 Shell 动态上报的进程标题分开保存，就算你在里面切目录、跑新命令，甚至重启了服务，你起的名字依然稳稳保留。

**第 3 步：跨端同步 + 划选终端输出直接 Quote 给 AI**

**怎么做**

1. 在 Desktop 终端里跑一条报错的测试命令。
2. 直接用鼠标在终端里**划选报错堆栈**，会浮出引用操作条，点击 **Quote（引用）**（默认同时打开批注编辑弹窗；按住 `Option` / `Alt` 点击则直接引用不写批注）。
3. 如果你同时在命令行里用 TUI 打开了这个会话，切换到终端面板，你会看到**一模一样的实时输出和滚动历史**。

**你应该看到**：选中的报错片段以终端引用芯片的形式挂到输入框上方，直接按回车就能让 AI 顺着报错修代码。

---

## 四、高频桌面交互效率技巧（6 招提速）

桌面端从 `v2.2` 一路打磨到 `v2.5.1`，藏着一堆顺手的效率细节。这 6 招练熟之后，日常操作几乎可以不碰鼠标。

### 4.1 独立设置窗（Pop-out Settings）与跨窗实时同步

以前改完设置要退回对话、看效果不对再点进设置，来回切页面很打断思路。从 `v2.4.4` 起，Desktop 支持把设置页直接弹出成独立窗口：

| 操作 | macOS | Windows / Linux | 效果 |
|------|-------|-----------------|------|
| 打开页内设置 | `Cmd+,` | `Ctrl+,` | 在当前主窗口内打开 Settings |
| 弹出独立设置窗 | `Cmd+Shift+,` | `Ctrl+Shift+,` | 把当前设置页（含所选服务器上下文）弹出成 `980×720` 独立窗口 |

**底层怎么做到跨窗秒同步？**  
当你在这个独立设置窗里改主题、调字体、改快捷键或开实验功能时，主进程执行 `StorageUpdate` 后会立刻向其他所有打开的 `BrowserWindow` 广播 `StorageChanged` 事件。这意味着你可以把独立设置窗拖到副屏，左边调配色、调布局，右边主窗口实时变化，完全不用刷新。重复按 `Cmd+Shift+,` 也不会弹出多个重复窗口，而是直接聚焦并跳转已有的设置窗。

### 4.2 5 色色板主题搜索、11 款新主题与 OpenMono 字体

在 **Settings › Appearance（外观） › Theme（主题）** 点击主题选择器，体验比旧版下拉框好一大截：

- **5 色色板（Theme Swatch）一眼看懂配色**：每款主题前都有一块 5 色色条，分别对应 `sidebar`（侧栏背景）、`stage`（主对话舞台）、`surface`（浮层卡片）、`primary`（主色）、`accent`（强调色），而且每个色板都做了最小 `3.2` 对比度保底。
- **关键词检索 + 无痛实时预览**：直接打字就能按主题名或 ID 过滤；鼠标滑过或者用 `↑` / `↓` / `Home` / `End` 选中某一项，**整个软件会实时预览新配色**；满意了按 `Enter` 确认，不满意按 `Esc` 瞬间还原，零试错成本。
- **47 款内置主题与 WCAG 2.2 对比度校准**：
  - `v2.4.3` 一口气新增了 **11 款精选主题**：`Modus`、`Alabaster`、`VS Code`、`Cyberdream`、`Poimandres`、`Oxocarbon`、`Sakura`、`Espresso`、`Witch Hazel`、`E-Ink`、`Dune`。
  - 加上原本的 35 款非默认主题全部按 **WCAG 2.2** 对比度与层级规范重新校准，连同默认主题 `OC-2`，总计 47 款开箱即用，全都兼顾浅色和深色模式。
- **三角色独立字体 + OpenMono 默认体验**：在同一个 **Appearance（外观）** 页面，可以分别自定义 **UI 字体**（默认 `Inter`）、**代码字体**（默认 `OpenMono`）和 **终端字体**（默认 `OpenMono`）。`OpenMono` 内置了 Nerd Font 图标且关闭连字，终端里的 Git 状态图标和符号不用你自己折腾字体补丁就能正常显示。

### 4.3 全服会话标题搜索（Home Search）与深链接直达

会话一多，翻列表找「上周改支付回调那次对话」太费劲。从 `v2.5.0` 开始，Desktop 的首页搜索升级为**全服会话标题检索**：

1. 在任意页面按 <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd>（Windows / Linux 为 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd>）唤起会话搜索；如果你已经在 Home 首页，直接按 <kbd>Cmd</kbd>+<kbd>F</kbd>（Windows / Linux 为 <kbd>Ctrl</kbd>+<kbd>F</kbd>）就会聚焦搜索框。
2. 输入标题关键词：它不再只过滤你最近点开过的十几条记录，而是直接向服务器查询整个服务端的所有匹配会话（每页返回最多 50 条），并把**活跃会话**和**已归档会话**分开分页请求，确保归档记录不会把活跃会话挤出前 50 名。
3. 如果你在左侧选中了某个项目，搜索框会自动限定在该项目及其所有 Worktree 目录下精准查找。

::: tip 🚀 两个跨服直达隐藏技巧
1. **直接粘贴 Session ID**：无论是在 Home 搜索框，还是在命令面板（`Cmd+K` / `Cmd+Shift+P`）里，直接粘贴一串会话 ID（如 `ses_...`），OpenCode 会自动识别并精确直达该会话，跨项目跨服务器都好使。
2. **用 `opencode://` 深链接做书签或发给同事**：Desktop 原生注册了 3 类深链接协议：
   - `opencode://session/<sessionID>`：直接跳到指定会话（先找本机服务，再找其他已连接服务器）
   - `opencode://open-project?directory=/path/to/project`：弹窗确认后以项目形式打开指定目录并新建会话
   - `opencode://new-session?directory=/path/to/project&prompt=...`：打开目录并把预设提示词填进输入框（不自动发送，等你检查）
:::

### 4.4 新版 Question UI 键盘快答

当 Agent 在动手前向你抛出 1 到多个澄清问题（单选、多选或补充说明）时，`v2.4.5` 起默认启用的 **New question UI** 让你双手不离键盘几秒答完：

| 按键 | 作用 |
|------|------|
| 数字键 <kbd>1</kbd> ～ <kbd>9</kbd> | **单选题**：选中并立刻跳到下一题（最后一题直接提交）；**多选题**：切换勾选该选项 |
| <kbd>↑</kbd> / <kbd>↓</kbd>（或 <kbd>Home</kbd> / <kbd>End</kbd>） | 上下移动选项高亮；在最后一项继续按 <kbd>↓</kbd> 会顺滑落进自定义回答输入框 |
| <kbd>Space</kbd> | 勾选 / 取消当前高亮选项 |
| 直接输入英文或字符 | 当题目允许自定义回答时，自动把焦点切入自定义文本框，直接开写（使用中文输入法 IME 组合态时，需先按 <kbd>↓</kbd> 落入文本框或鼠标点击输入框） |
| <kbd>Enter</kbd> 或 <kbd>Cmd+Enter</kbd> / <kbd>Ctrl+Enter</kbd> | 进入下一题，或在最后一题提交全部回答 |
| <kbd>Cmd+[</kbd>（macOS）/ <kbd>Alt+←</kbd>（Win/Linux） | 返回上一题修改答案 |
| <kbd>Esc</kbd> | 取消本次提问 |

新版 Question UI 还藏着三个贴心细节：
- **800ms 到达防误触保护**：如果你正噼里啪啦打字准备插队发消息，突然弹出来一个问题，系统会检测连续按键间隔（`TYPING_PAUSE_MS = 800` ms），在停顿前丢弃连带敲下的按键，防止你不小心把草稿字符或 `Cmd+Enter` 当成答案发出去。
- **题干支持 Markdown 渲染**：代码块、列表和加粗都能清晰排版。
- **提交前自动校验**：最后一题点提交前会检查必填项与最少/最多勾选数量，缺了哪题会自动跳回那一题提示。

如果你更习惯经典提问样式，可以到 **Settings › Experimental（实验）** 里关闭 **New question UI**。

### 4.5 侧边栏与标签栏快捷键大全

多标签开多了，很多人最容易按错的就是 `Cmd+W`（本来只想关右侧的文件预览，结果把整个会话关掉了）。OpenCode Desktop 为此做了**分层关闭设计**：

```text
按下 Cmd+W (Win/Linux: Ctrl+W)
├── 右侧边栏（文件 / Diff / 浏览器 / 终端）处于打开状态
│   └── 优先关闭右侧当前激活的「侧边栏标签页」（会话本身不受影响）
└── 右侧边栏已关闭
    └── 关闭当前「会话标签页」

无论侧边栏是否打开，想一步关闭整个会话标签页：
└── 按 Opt+Cmd+W (Win/Linux: Ctrl+Alt+W)
```

手滑关错了？按 <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>T</kbd>（Windows / Linux 为 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>T</kbd>）立刻恢复刚刚关闭的标签页，还会精准放回它原来的位置。

想批量清理？在**顶部会话标签**、**竖排侧边栏标签**或**右侧边栏面板标签**（浏览器/Diff/文件标签；持久化终端标签右键仅显示 **Rename / Close**）上点鼠标**右键**，都能看到：
- **Close tab（关闭标签页）**
- **Close other tabs（关闭其他标签页）**
- **Close tabs to the right（关闭右侧标签页）**（竖排模式下为 **Close tabs below / 关闭下方标签页**）

把 Desktop 最高频的一组效率快捷键收成速查表，贴在手边随时查：

| 类别 | 功能 | macOS | Windows / Linux |
|------|------|-------|-----------------|
| **全局面板** | 命令面板（Search everything） | `Cmd+K` 或 `Cmd+Shift+P` | `Ctrl+K` 或 `Ctrl+Shift+P` |
| **全局面板** | 打开设置 / 弹出独立设置窗 | `Cmd+,` / `Cmd+Shift+,` | `Ctrl+,` / `Ctrl+Shift+,` |
| **全局面板** | 切换左侧边栏 | `Cmd+Shift+B` | `Ctrl+Shift+B` |
| **全局面板** | 切换右侧面板（Diff/文件/浏览器/终端） | `Cmd+Shift+R` | `Ctrl+Shift+R` |
| **标签操作** | 新建会话标签 | `Cmd+T` 或 `Cmd+N` | `Ctrl+T` 或 `Ctrl+N` |
| **标签操作** | 关闭当前标签（侧栏优先） | `Cmd+W` | `Ctrl+W` |
| **标签操作** | 直接关闭整个会话标签 | `Opt+Cmd+W` | `Ctrl+Alt+W` |
| **标签操作** | 恢复最近关闭的标签页 | `Cmd+Shift+T` | `Ctrl+Shift+T` |
| **标签操作** | 切换上 / 下一个会话标签 | `Opt+↑` / `Opt+↓` | `Alt+↑` / `Alt+↓` |
| **标签操作** | 直达第 1 ～ 9 个标签页 | `Cmd+1` ～ `Cmd+9` | `Ctrl+1` ～ `Ctrl+9` |
| **搜索跳转** | 全服会话标题搜索 | `Cmd+Shift+F` | `Ctrl+Shift+F` |
| **搜索跳转** | 跳转当前会话的历史提问（Jump to message） | `Cmd+Opt+G` | `Ctrl+Alt+G` |
| **搜索跳转** | 快速打开项目文件 | `Cmd+P` | `Ctrl+P` |
| **输入与环境** | 切换 Worktree / 切换基础分支（新建会话时） | `Cmd+Opt+O` / `Cmd+Opt+B` | `Ctrl+Alt+O` / `Ctrl+Alt+B` |
| **输入与环境** | 切换 Shell 命令模式 | `Cmd+Shift+X` | `Ctrl+Shift+X` |
| **输入与环境** | 聚焦输入框 / 停止生成（AI 尚未输出文本或调用工具前中断，且输入框为空、无附加上下文、无排队消息时，会把刚发消息退回输入框） | `Ctrl+L` / `Esc` | `Ctrl+L` / `Esc` |

> 💡 所有快捷键都支持在 **Settings › Shortcuts（快捷键）** 里按自己习惯重新录制修改。

### 4.6 引用弹窗直接发送（Quote Popup Direct Send）

写长 Prompt 写到一半，突然看到 AI 上一条回复里有句话逻辑不对，或者 Diff 里有两行代码想立刻让它改掉，又不想清空当前输入框里写了一半的大段草稿怎么办？

1. 在 AI 回复、代码 Diff、文件查看器或持久化终端里划选一段文字，点 **Quote（引用）** 或 **Add comment（添加批注）**。
2. 点击输入框上方生成的引用芯片，会弹出紧凑的引用编辑弹窗（`QuoteCommentEditor`）。
3. 写好你的意见（里面同样支持 `@文件名` 引用其他文件！）：
   - 按 <kbd>Enter</kbd>：只保存批注到芯片上，留着跟主输入框草稿一起发。
   - 按 <kbd>Cmd</kbd>+<kbd>Enter</kbd>（Windows / Linux 为 <kbd>Ctrl</kbd>+<kbd>Enter</kbd>）：**立刻单独发送这条引用批注**（如果 AI 正在运行，则会按你的设置执行插队 Steer 或排队 Queue），而且**主输入框里的其余草稿和其他引用芯片原封不动保留**！

---

## 五、项目与工作区管理（Projects & Worktrees）

很多同学在设置页里会疑惑：**Projects（项目）** 和 **Worktrees（中文界面显示为「工作区」）** 有什么区别？在 `v2.5.1` 里，原来笼统叫作 Workspaces 的管理能力被清晰拆成了这两页（源码均位于 `packages/app/src/settings/workspaces/`），各管一层，配合起来特别顺手。

### 1. Settings › Projects（项目）：关闭项目同步收掉所有标签页

打开 **Settings › Projects（项目）**，你能看到当前服务器上已添加的所有项目，支持搜索、添加新目录（`+ Add project`）、行内重命名、在访达/资源管理器中打开，也可以点进某个项目单独配置它的通用设置、Worktrees 和扩展。

最实用的一个细节是**关闭项目**：

1. 在目标项目右侧点击 `...` 更多按钮，选择 **Close（关闭）**。
2. OpenCode 会执行 `closeProject()`：在同一个原子操作里，**自动找出并关闭当前服务器上属于该项目（包括它下面所有 Git Worktree 分支）的全部已开标签页**，然后把项目从活跃列表里收起。
3. 放心，这个「关闭」**绝不会删除硬盘上的代码文件，也不会删除历史会话**。项目只是退回到下方折叠的 **Other projects（其他项目）** 里，哪天需要了点一下就能重新加回来。

### 2. Settings › Worktrees（工作区）：巡检与安全清理 Git Worktree

如果你经常并行开多个分支让 AI 干活（详解见 [5.25 Git Worktree](../5-advanced/25-git-worktree)），时间长了硬盘上会攒不少临时 Worktree 目录。打开 **Settings › Worktrees（工作区）** 就能一站式大扫除：

- **全局视图**：按项目筛选查看所有由 OpenCode 创建的 Git Worktree，每一行都清楚标出**关联会话数**和**最后活跃时间**。
- **批量清理**：除了逐个删除，还支持一键 **Delete worktrees without sessions（删除没有会话的工作树）** 或 **Delete all worktrees（删除所有工作区）**。
- **内置安全防呆检查**：批量删除前，OpenCode 会逐个检测 Git 工作区状态：
  - 正在使用的**活跃 Worktree** 会被拦截跳过，防止脚下抽梯子。
  - 有**未提交改动或未合并变更**的脏 Worktree 会被标记保护，不会误删你的心血。
  - 如果有未发送的草稿标签正指着被删除的 Worktree，删除完成后该草稿标签会自动切回项目主目录，不会变成死链。

### 3. 设定新会话的默认启动环境

在 **Settings › Preferences（偏好设置） › Default environment（默认环境）**，可以决定每次新建会话默认落脚在哪里：
- **Last used per project（各项目上次使用的位置）**：按项目记住你上次习惯
- **Local directory（本地目录）**：每次都直接在项目主目录开工
- **New worktree（新建工作区）**：每次新会话自动拉一个干净的独立 Git Worktree 隔离改动

---

## 六、桌面端 GUI 插件生态预览

你可能没想到：刚才整节课讲的**内置浏览器**、**持久化终端**、**文件查看器**、**代码 Diff 审阅**、**上下文统计**、**目标模式 `/goal` 面板**、**`/btw` 支线问答**、**SSH / WSL 远程连接**、**Office 文档预览**、**应用更新器**，在 OpenCode Desktop 源码里全都是基于同一套 `@opencode/plugin/gui` SDK 写出来的 **16 个内置 GUI 插件**！

这意味着桌面端的扩展能力不是事后打的补丁，而是整个应用的一等架构。

### 1. 在 Settings › Extensions（扩展）管理与一键更新插件

打开 **Settings › Extensions（扩展）**，顶部三个子标签把扩展生态收在了一处：

- **MCPs**：查看和开关当前位置的 MCP 服务器，连接失败可直接点开看报错详情，需要 OAuth 登录的直接一键 Sign in。
- **Plugins**：列出所有第三方插件：
  - 顶部提供 **Check for updates（检查更新）** 按钮，发现新版后对应插件行直接显示 **Update** 按钮，点一下即可完成升级（`v2.3.1` 引入）。
  - 对于运行在 Desktop 内置服务端且包含桌面界面包（`./gui-experimental`）的插件，每一行都带**独立桌面 UI 开关**和 **Reload（重载）** 按钮；如果某个插件声明了不支持当前操作系统（`os` 字段），也会明确显示不可用原因而不会拖垮主程序。
- **Skills**：查看当前目录和全局已加载的所有 Skill 清单。

### 2. 第三方 GUI 插件能给桌面端加上什么？

通过 `@opencode/plugin/gui` SDK，社区和团队插件可以在 `v2.5.1` 桌面端接入这些原生扩展点（想自己写插件可延伸阅读 [5.12a 插件基础](../5-advanced/12a-plugins-basics) 和 [5.12b 插件进阶](../5-advanced/12b-plugins-advanced)）：

| 扩展点（Registry） | 能做的事情 |
|--------------------|------------|
| **`Theme`** | 直接向 **Settings › Appearance › Theme** 注入自定义配色主题（兼容 `https://opencode.ai/desktop-theme.json`），自动生成 5 色色板 |
| **`CodeBlock` / `CodeBlockAction`** | 接管指定语言的代码块渲染（例如把 `mermaid` 渲染成交互流程图、把 `csv` 渲染成表格），或在复制按钮旁加上自定义操作按钮（如「在终端运行」） |
| **`Panel` / `MenuItem`** | 在会话右侧边栏注册全新的可拖拽/可关闭面板标签页，并在 `+` 菜单或服务器管理菜单增加入口 |
| **`SettingsPage`** | 增加独立设置页，或向 **Preferences / Servers** 注入设置行，并自动接入设置全局搜索 |
| **`Command` / `TitlebarItem` / `Slot` / `ComposerPill`** | 注册命令面板与快捷键、往标题栏/窗口底部与会话头部等插槽/输入框上方活动胶囊插入状态组件 |
| **`Server` / `LinkHandler`** | 接入自定义远程服务器源（类似内置 SSH / WSL 插件），或接管特定链接协议的点击打开行为 |

---

## 检查点 ✅

> 建议按顺序亲手做完这 5 项；哪一步卡住了，直接回对应章节复查。

- [ ] 成功打开 OpenCode Desktop，并在 **Settings › Preferences** 里体验了顶部标签与侧边栏竖排标签的切换
- [ ] 用 `Ctrl+Cmd+B`（macOS）或 `Ctrl+Alt+B`（Win/Linux）打开内置浏览器，从你常用的浏览器导入至少 1 个站点的登录态，并验证重启 Desktop 后登录态和标签页仍在
- [ ] 在对话里让 Agent 调用内置浏览器打开一个页面或本地 HTML，并用 `Cmd+Shift+C` / `Ctrl+Shift+C` 圈选一个页面元素发回会话
- [ ] 用 `` Ctrl+` `` 打开持久化终端，双击标签页改成自定义名字，在里面跑一条命令后尝试划选输出 Quote 到输入框
- [ ] 分别试一遍：`Cmd+Shift+,` / `Ctrl+Shift+,` 弹出独立设置窗、在 **Appearance › Theme** 用搜索框+方向键实时预览新主题、用 `Cmd+Shift+F` / `Ctrl+Shift+F` 全服搜一次旧会话标题

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
|------|------|------|
| macOS 导入 Safari 登录态报 `Access was denied` | macOS 系统保护了 Safari Cookie 目录 | 在「系统设置 › 隐私与安全性 › 完全磁盘访问权限」勾选 OpenCode，重启后再导 |
| Windows 导入 Chrome / Edge 失败提示先退出浏览器 | Chromium 在 Windows 上运行期间会独占锁住 Cookie 数据库 | 彻底退出 Chrome/Edge（包括右下角托盘进程），再重新点 Import |
| 连上远程 OpenCode Server 后，内置浏览器里网站都是未登录状态 | 安全设计：远程服务器页面使用独立隔离分区，默认关闭登录态共享 | 只对你完全信任的服务器，在 **Settings › Browser › Advanced** 开启 **Share sign-ins with remote servers** |
| 在内置浏览器里无法用 Passkey / 安全密钥登录 | macOS / Linux 端 Electron 无 WebAuthn 弹窗，所有标签页均拒绝 Passkey；Windows 端安全护栏会在 Agent 接触过的标签页自动禁用 Passkey | Windows 端可按 `Ctrl+T` 新开一个干净标签页登录；macOS / Linux 端请改用其他登录方式，或先在系统浏览器登录后导入该站点登录态 |
| 按 `Cmd+W` / `Ctrl+W` 没关掉会话，反而把右侧浏览器或 Diff 关了 | 分层设计：右侧边栏打开时 `Cmd+W` 优先关右侧面板标签 | 想一步关闭整个会话标签，按 `Opt+Cmd+W`（Win/Linux 为 `Ctrl+Alt+W`）；误关了按 `Cmd+Shift+T` / `Ctrl+Shift+T` 恢复 |
| 想用引用弹窗只发一条批注，按 `Enter` 却只是保存没发出去 | 在 `QuoteCommentEditor` 里 `Enter` 是保存批注 | 按 `Cmd+Enter`（Win/Linux 为 `Ctrl+Enter`）即可单独发送该条引用且保留主输入框草稿 |
| 删 Worktree 时按钮提示跳过或拦截 | 目标 Worktree 处于活跃状态或存在未提交/未合并改动 | 先切出该目录、处理完未提交代码再删，避免误丢改动 |

---

## 本课小结

你学会了：

1. **Desktop 与 TUI 分工配合**：两者共享同一套后端，Desktop 凭借三栏工作台、三种标签布局与 `v2.5.1` 的多标签性能优化、跨端选择器同步，特别适合多任务和视觉协作。
2. **内置浏览器闭环**：通过 `persist:opencode-browser` 共享登录态和扩展，既能让对话链接打开即登录，也能让 Agent 通过 `@opencode/plugin-browser` 读取控制台/网络、操控页面、跑 Lighthouse，你还能用 `Cmd+Shift+C` 圈选元素反向批注。
3. **持久化同步终端**：由 `opencode-pty` 守护进程绑定会话生命周期，重启不丢进程和 scrollback，自定义名称持久化保存，并实时同步到 TUI 和其他窗口。
4. **6 招高频提速**：独立设置窗跨窗同步、5 色色板搜索 47 款主题与 OpenMono 字体、全服会话标题搜索与深链接、新版 Question UI 键盘快答、分层标签快捷键、引用弹窗 `Cmd/Ctrl+Enter` 直发。
5. **项目与工作区清理 & 插件生态**：在 `Settings › Projects` 关闭项目同步收掉全部关联标签，在 `Settings › Worktrees` 安全清理无用 Worktree，并在 `Settings › Extensions` 一站式更新与管理桌面 GUI 插件。

---

## 相关课程

- [1.2 安装：5 分钟搞定](../1-start/02-install) - 获取并安装 OpenCode Desktop
- [2.2 管理对话](./02-sessions) - 会话归档、切换、回滚与后台无感压缩
- [2.3 常用快捷键推荐](./03-shortcuts) - TUI 与日常高频快捷键速查
- [5.6a 主题配色](../5-advanced/06a-themes) - 进一步自定义 OpenCode 配色与主题文件
- [5.12a 插件基础](../5-advanced/12a-plugins-basics) - 了解 OpenCode 插件结构与扩展开发
- [5.25 Git Worktree](../5-advanced/25-git-worktree) - 多分支并行开发与 Worktree 深入玩法
- [OpenCode v2.4 更新日志](../changelog/v2.4) / [OpenCode v2.5 更新日志](../changelog/v2.5) - 查看内置浏览器与桌面端演进全记录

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

> 基准版本：OpenCode `v2.5.1`（所有链接均绑定至 `v2.5.1` tag 精确行号）

| 功能 | 文件路径 | 行号 |
|-----|---------|------|
| 内置浏览器持久化分区与远程登录态隔离 | [`packages/gui-plugins/src/browser/profile/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/profile/index.ts#L48-L125) | 48-125 |
| Chrome/Edge/Firefox/Safari 等多平台导入源清单 | [`packages/gui-plugins/src/browser/profile/sources.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/profile/sources.ts#L60-L135) | 60-135 |
| 内置浏览器标签页主进程持久化恢复（按会话无上限） | [`packages/gui-plugins/src/browser/restore.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/restore.ts#L37-L77) | 37-77 |
| 内置浏览器侧栏标签标题/图标秒显缓存（最近 50 会话） | [`packages/gui-plugins/src/browser/saved-tabs.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/saved-tabs.ts#L18-L87) | 18-87 |
| 内置浏览器快捷键、元素批注与设置页注册 | [`packages/gui-plugins/src/browser/renderer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/renderer.tsx#L47-L516) | 47-516 |
| `Settings › Browser` 导入、扩展与高级选项界面 | [`packages/gui-plugins/src/browser/settings.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/settings.tsx#L37-L315) | 37-315 |
| Agent Code Mode `browser.*` 工具命名空间注册 | [`packages/plugin-browser/src/tools.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin-browser/src/tools.ts#L199-L225) | 199-225 |
| 持久化终端守护服务（会话绑定、重命名、`handoff`） | [`packages/core/src/persistent-pty/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/persistent-pty/index.ts#L225-L428) | 225-428 |
| 桌面端终端切换快捷键与新建/关闭/重命名实现 | [`packages/gui-plugins/src/terminal/renderer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/terminal/renderer.tsx#L82-L223) | 82-223 |
| 终端标签双击与右键行内重命名 | [`packages/gui-plugins/src/terminal/label.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/terminal/label.tsx#L11-L71) | 11-71 |
| TUI 持久化终端实时同步订阅 | [`packages/tui/src/context/session-terminals.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/context/session-terminals.tsx#L56-L114) | 56-114 |
| 打开设置（`mod+comma`）与弹出独立设置窗（`mod+shift+comma`） | [`packages/app/src/settings/command.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/command.tsx#L6-L58) | 6-58 |
| 独立设置窗创建、单实例复用与窗口状态 | [`packages/desktop/src/main/windows/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/desktop/src/main/windows/index.ts#L278-L353) | 278-353 |
| 跨窗口存储变更广播（`StorageChanged`） | [`packages/desktop/src/main/ipc-handlers/storage.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/desktop/src/main/ipc-handlers/storage.ts#L16-L28) | 16-28 |
| 47 款内置主题 5 色色板与最小对比度约束 | [`packages/ui/src/theme/swatch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ui/src/theme/swatch.ts#L6-L332) | 6-332 |
| 可搜索主题色板选择器与键盘实时预览 | [`packages/app/src/settings/appearance/theme-picker.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/appearance/theme-picker.tsx#L30-L223) | 30-223 |
| 默认字体（`OpenMono`/`Inter`）、布局与 Question UI 默认开关 | [`packages/app/src/settings/model.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/model.tsx#L61-L613) | 61-613 |
| 全服会话标题搜索与活跃/归档独立分页 | [`packages/app/src/home/sessions/queries.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/home/sessions/queries.ts#L12-L51) | 12-51 |
| `opencode://` 深链接协议解析 | [`packages/app/src/shell/deep-links/machine.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/shell/deep-links/machine.ts#L107-L123) | 107-123 |
| 新版 Question UI 键盘快答、800ms 防误触与提交校验 | [`packages/app/src/session/requests/session-question-dock-classic.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/requests/session-question-dock-classic.tsx#L29-L710) | 29-710 |
| 会话标签关闭/强关/恢复与全局搜索快捷键 | [`packages/app/src/shell/titlebar/titlebar.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/shell/titlebar/titlebar.tsx#L540-L604) | 540-604 |
| 侧边栏面板分层关闭（`file.close`）、恢复与 Jump to message | [`packages/app/src/session/commands/use-session-commands.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/commands/use-session-commands.tsx#L638-L759) | 638-759 |
| 水平/竖排会话标签右键「关闭其他/右侧/下方标签页」菜单 | [`packages/app/src/shell/titlebar/tab-nav.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/shell/titlebar/tab-nav.tsx#L44-L64) | 44-64 |
| 右侧边栏面板标签右键「关闭其他/右侧标签页」菜单 | [`packages/app/src/runtime/plugin/side-region.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/plugin/side-region.tsx#L377-L405) | 377-405 |
| 引用弹窗 `Cmd/Ctrl+Enter` 直接发送不清空草稿 | [`packages/app/src/composer/editor/quote-comment.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/composer/editor/quote-comment.tsx#L109-L180) | 109-180 |
| 关闭项目并原子关闭其全部关联标签页 | [`packages/app/src/shell/tabs/project-sessions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/shell/tabs/project-sessions.ts#L61-L88) | 61-88 |
| Worktree 盘点、脏状态预检与批量删除 | [`packages/app/src/settings/workspaces/workspaces.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/workspaces/workspaces.tsx#L208-L377) | 208-377 |
| 16 个内置 GUI 插件注册清单 | [`packages/gui-plugins/src/renderer.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/renderer.ts#L40-L58) | 40-58 |
| 公开 GUI 插件扩展点定义（`@opencode/plugin/gui`） | [`packages/plugin/src/gui/registries.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/gui/registries.ts#L29-L1101) | 29-1101 |
| `Settings › Extensions` 扩展管理与插件检查更新 | [`packages/app/src/settings/providers/extensions.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/providers/extensions.tsx#L203-L379) | 203-379 |

**关键常量**：
- `PARTITION = "persist:opencode-browser"`：Desktop 内置浏览器共享持久化分区名
- `MAX_SESSIONS = 50`：启动时侧栏秒显预缓存浏览器标签标题/图标的最大会话数（主进程标签恢复本身无此上限）
- `HOME_SESSION_SEARCH_LIMIT = 50`：全服会话标题搜索单页返回上限
- `TYPING_PAUSE_MS = 800`：新版 Question UI 弹出时的打字防误触窗口（毫秒）
- `MIN_SWATCH_CONTRAST = 3.2`：主题 5 色色板最小对比度阈值
- `monoDefault = "OpenMono"` / `terminalDefault = "OpenMono"`：代码区与内置终端默认字体
- `DEFAULT_PALETTE_KEYBIND = "mod+k,mod+shift+p"`：命令面板默认快捷键

**关键函数**：
- `createBrowserProfile()`：初始化内置浏览器持久化分区、Cookie 变更监听、扩展运行环境与远程服务器登录态隔离链接
- `PersistentPty.create()` / `rename()` / `handoff()`：按会话创建持久化终端、独立保存 `user_title`、并在服务重启前生成进程交接票据
- `openSettings()`：创建或聚焦复用独立的 Pop-out Settings 窗口并定位到目标设置页
- `searchHomeSessions()`：向服务端按标题分页查询活跃与已归档会话
- `closeProject()`：在关闭项目时批量关闭该项目及所有 Worktree 的已开标签页

</details>
