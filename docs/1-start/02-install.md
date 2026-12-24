---
title: 怎么安装 OpenCode：macOS / Windows / Linux 5 分钟一键安装
subtitle: 一键安装到本地
course: OpenCode 中文实战课
stage: 第一阶段
lesson: "1.2"
duration: 5 分钟
practice: 5 分钟
level: 新手
description: 怎么安装 OpenCode？手把手教你用一键安装脚本或 npm / Homebrew 在 macOS、Windows、Linux 上 5 分钟装好 OpenCode 并验证 opencode --version，附常见安装报错排查。
tags:
  - 安装
  - macOS
  - Windows
  - Linux
prerequisite:
  - 1.1 这是什么
---

# 安装：5 分钟搞定

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/1-start/install-notes.mini.webp" 
     alt="安装：5 分钟搞定学霸笔记" 
     data-zoom-src="/images/1-start/install-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 在终端输入 `opencode --version`，看到版本号

---

## 核心思路

安装 OpenCode 就三步：

1. 运行安装命令
2. 重启终端（让 PATH 生效）
3. 验证安装

---

## 跟我做

OpenCode v2 提供三种主流安装方式，任选其一即可：

- **macOS / Linux**：首选官方一键脚本或 Homebrew
- **Windows**：首选 `npm` / `pnpm` / `bun` 安装 `@opencode/cli`，或在 Git Bash 中运行官方脚本
- **偏好图形界面**：直接下载 **OpenCode Desktop** 桌面端

::: warning 注意区分 v1 与 v2 包名
OpenCode v2 的 npm 包名已从旧版 v1 的 `opencode-ai` 改为 **`@opencode/cli`**，一键安装脚本地址也更新为 `https://opencode.ai/v2/install`。新装用户请直接使用下面任意一种 v2 命令，不要再安装旧包名 `opencode-ai`。
:::

### 方式一：官方一键脚本（macOS / Linux 推荐）

复制下面这行命令，粘贴到终端，按回车：

```bash
curl -fsSL https://opencode.ai/v2/install | bash
```

::: details 你会看到什么（成功的情况）
```text
Installing opencode version: 2.6.3
■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■ 100%
Successfully added opencode to $PATH in ~/.zshrc

OpenCode includes free models, to start:
```

最后脚本会给出三条提示：`exec $SHELL`（重载 PATH，或者开个新终端）、`cd` 到你的项目目录、运行 `opencode`，并附上文档地址 `https://opencode.ai/docs`。
:::

脚本会自动检测你的系统与 CPU 架构（支持 macOS、Linux、Windows Git Bash 的 x64 / arm64），把可执行文件装到 `~/.opencode/bin/opencode`（同时生成兼容命令 `opencode2`），并把该目录写入你的 Shell 配置文件（如 `~/.zshrc`、`~/.bashrc` 或 `~/.config/fish/config.fish`）。不带 `--version` 时，脚本从 `https://opencode.ai/update/api/latest/cli/npm` 读取最新版本号和包作用域，再去 npm registry 拉对应平台的 `@opencode/cli-<target>` 包，所以默认装的就是当前最新版。

::: details 架构识别的两个小细节
- **Apple Silicon Mac**：哪怕终端跑在 Rosetta 下、`uname -m` 报的是 x86_64，脚本也会改装 arm64 版
- **Windows ARM64**：Git Bash / MSYS2 在 ARM64 机器上会把自己报成 x64，脚本会识别出来并改装 arm64 版
:::

::: tip 安装脚本常用选项
- 安装指定版本：`curl -fsSL https://opencode.ai/v2/install | bash -s -- --version 2.6.3`
- 不自动修改 Shell 配置：`curl -fsSL https://opencode.ai/v2/install | bash -s -- --no-modify-path`
- 国内网络需要换 npm 镜像源时，可在执行前设置环境变量 `NPM_CONFIG_REGISTRY`。
:::

---

### 装不上的第一种可能：CPU 太老

OpenCode 底层靠 Bun 运行，对 x86-64 CPU 有一条硬门槛。从 `v2.6.3` 起，官方安装脚本和 npm 包的 `postinstall` 都会先做检查，不达标直接报错退出，不会等你装完、启动时才崩。

| 你的机器 | 最低要求 | 大概是哪一代 |
| --- | --- | --- |
| Linux x86-64 | 支持 `SSE4.2` 和 `POPCNT` | Intel Nehalem（第一代酷睿 i3/i5/i7）、AMD Bulldozer 及以上 |
| Intel Mac | 支持 `SSE4.2`、`POPCNT`，另外还要 `AVX` | Intel Sandy Bridge 及以上 |
| Windows x64 | 同样需要 `SSE4.2` 和 `POPCNT`（脚本不做这项拦截） | 建议 Nehalem / Bulldozer 及以上 |
| Apple Silicon、ARM64 的 Linux / Windows | 无额外要求 | 都可以 |

::: warning 老机器会看到什么
不满足时安装会直接失败，并打印类似这样的提示：

```text
This CPU is not supported: OpenCode needs an x86-64 CPU with SSE4.2 and POPCNT (Intel Nehalem, AMD Bulldozer or newer).
```

以前没有这道检查，这类机器要到启动那一刻才报 `Illegal instruction`，更难排查。Core 2、Athlon II、Phenom II 这些更老的 CPU 没有可用构建，官方也不提供。
:::

**自己检查一下（可选）**：

```bash
# Linux：应能看到 sse4_2 和 popcnt
grep -o -w -E 'sse4_2|popcnt|avx|avx2' /proc/cpuinfo | sort -u

# macOS：Intel 机器看这几项是不是 1
sysctl hw.optional.sse4_2 hw.optional.avx1_0 hw.optional.avx2_0
```

**`baseline` 是什么？** x64 CPU 如果不支持 `AVX2`，OpenCode 会改用 `baseline` 构建。这个选择是自动的：安装脚本和 npm 包都会自己判断，你不用管。

---

### 方式二：通过包管理器安装（全平台 / Windows 推荐）

如果你本地已经装了 Node.js、Bun 或 Homebrew，也可以直接用包管理器安装 OpenCode v2（**包名为 `@opencode/cli`**）：

**npm / pnpm / bun / yarn（macOS / Linux / Windows 通用）：**

```bash
# npm（Windows / macOS / Linux 最通用）
npm install -g @opencode/cli@latest

# pnpm（需放行包的安装脚本）
pnpm add -g --allow-build=@opencode/cli @opencode/cli@latest

# bun
bun install -g --trust @opencode/cli@latest

# yarn
yarn global add @opencode/cli@latest
```

**Homebrew（macOS / Linux）：**

```bash
# 推荐：官方 Tap，始终紧跟最新 v2 版本
brew install anomalyco/tap/opencode-v2

# 或 Homebrew Core 官方仓库（更新节奏略慢）
brew install opencode
```

::: info 为什么 Homebrew Tap 叫 `opencode-v2`？
为了避免和旧版 OpenCode 1.x 的 `anomalyco/tap/opencode` 冲突，OpenCode v2 在官方 Tap 里的 Formula 名称是 `anomalyco/tap/opencode-v2`（安装后的终端命令仍然是 `opencode`）。它和 Homebrew Core 的 `opencode` 互斥，装其中一个即可。
:::

---

<AdInArticle />

### Windows 用户补充说明

Windows 上最省心的是打开 **PowerShell** 或 **终端**，直接用上面的 `npm` / `pnpm` / `bun` 安装 `@opencode/cli`：

```powershell
npm install -g @opencode/cli@latest
```

如果你电脑里装了 **Git for Windows**，也可以在 **Git Bash** 里直接运行官方一键脚本：

```bash
curl -fsSL https://opencode.ai/v2/install | bash
```

::: tip 其他安装方式（Docker / Nix / Arch / Scoop 等）
如果你想通过 Docker、Nix、Arch Linux、mise 或 Scoop 等方式安装，请看 [1.2a 备用安装方式](./02a-install-alternatives)。注意部分第三方社区源更新可能慢于官方渠道，装完记得用 `opencode --version` 核对是否为 `2.x` 版本。
:::

---

### 重启终端

**为什么要重启？**

通过一键脚本安装后，脚本修改了环境变量（PATH），但当前终端窗口还在用旧的配置。重启终端后才能识别 `opencode` 命令。

**怎么重启：**

1. 关闭当前终端窗口（直接点叉，或者按 `Cmd+Q` / `Alt+F4`）
2. 重新打开终端

::: details 不想关窗口？
在 macOS / Linux 上可以直接重载当前 Shell：

```bash
exec $SHELL
```

或者手动加载对应配置文件：

```bash
# zsh
source ~/.zshrc

# bash
source ~/.bashrc
```

不过新手还是建议直接重开一个终端窗口，最稳妥。
:::

---

### 验证安装

输入：

```bash
opencode --version
```

**你应该看到：**

```text
2.6.3
```

版本号会随版本发布不断递增，只要能正常显示 `2.x.x` 版本号就说明 OpenCode v2 安装成功了。

::: tip 看到的还是 `1.x.x`？
说明你机器里装的是旧版 OpenCode v1（或者旧路径在 `PATH` 里排在前面）。可以先看 [1.5 版本更新与升级](./05-update) 或 [OpenCode v1 到 v2 迁移指南](/appendix/migration) 平滑切换到 v2。
:::

---

## 检查点 ✅

> 全部通过才能继续

- [ ] 终端输入 `opencode --version` 能看到 `2.x.x` 版本号
- [ ] 没有报 `command not found` 错误

---

## 遇到问题？

如果安装过程中遇到问题（找不到命令、网络超时、权限不足等），请看 [1.2b 装不上怎么办？](./02b-install-troubleshoot)

---

## 🚀 想立刻体验？（可选）

安装成功后，你可以直接启动 OpenCode 体验免费模型：

```bash
opencode
```

启动后，输入 `/models`，选择一个带 `-free` 后缀的免费模型，然后发送任意消息就能开始对话。

::: tip 提示
免费模型无需注册账号、无需 API Key，适合快速上手体验。详见 [1.4a 免费模型](./04a-free-models)。
:::

---

## 🖥️ 桌面版应用（OpenCode Desktop，可选）

如果你更喜欢图形化工作台，OpenCode v2 提供了全新升级的 **OpenCode Desktop** 桌面端。它是原生 Rust 实现，自带一份 CLI，和终端版 TUI 共享同一套本地或远程服务（内置浏览器、跨重启持久化终端、多标签页与独立设置窗）。

### 下载安装

前往官方下载页 **[opencode.ai/download](https://opencode.ai/download)** 获取最新桌面端安装包：

| 平台 | 官方安装包文件 |
| --- | --- |
| **macOS (Apple Silicon)** | `opencode-desktop-mac-arm64.dmg` |
| **macOS (Intel)** | `opencode-desktop-mac-x64.dmg` |
| **Windows (x64 / ARM64)** | `opencode-desktop-win-x64.exe` / `opencode-desktop-win-arm64.exe` |
| **Linux (x64 / ARM64)** | `.deb`、`.rpm` 或 `.AppImage` |

**macOS Homebrew Cask 安装**：

```bash
brew install --cask opencode-desktop
```

### 桌面端最低系统要求

| 平台 | 要求 | 备注 |
| --- | --- | --- |
| **macOS** | 13.0 及以上 | Apple Silicon 和 Intel 都有安装包 |
| **Linux** | glibc 2.31 及以上 | AppImage 下载后要先 `chmod +x` 才能启动 |
| **Windows** | Windows 10 / 11 | x64 和 ARM64 都有安装包 |

桌面端里自带一份命令行程序，所以上面那条 CPU 门槛对桌面端同样适用。

### 桌面版 vs 终端版

| 特性 | 终端版 (TUI) | 桌面版 (Desktop) |
| --- | --- | --- |
| 界面 | 终端命令行 | 图形三栏工作台 |
| 内置浏览器 | ❌ 无 | ✅ 支持导入登录态/扩展，Agent 可直接驱动页面 |
| 系统通知 | ✅ 支持（默认关闭） | ✅ 任务完成与需要确认时自动提醒 |
| 多标签 / 多窗口 | ✅ 支持会话标签栏 | ✅ 原生多标签、独立设置窗与多项目切换 |
| 安装复杂度 | 一行命令搞定 | 下载对应平台安装包即可 |

::: tip 建议与进阶阅读
推荐两个都装：写代码、快速改文件用终端版 TUI（启动快、全键盘流），需要一边预览网页一边盯长任务时切到桌面版。想把内置浏览器和持久终端用透，可以继续看 [2.7 OpenCode Desktop 与内置浏览器](/2-daily/07-desktop-app)。桌面端怎么更新，见 [1.5 版本更新与升级](./05-update)。
:::

终端版可在 `~/.config/opencode/cli.json` 中设置 `"attention": { "notifications": true }` 开启系统通知（也可同时设置 `"sound": true` 开启提示音），默认均关闭。

---

## 本课小结

你学会了：

1. 用官方 v2 脚本（`https://opencode.ai/v2/install`）或包管理器（`@opencode/cli` / `anomalyco/tap/opencode-v2`）安装 OpenCode v2
2. 通过 `opencode --version` 验证安装是否成功
3. 知道 x86-64 机器的 CPU 门槛：`SSE4.2` + `POPCNT`（Intel Mac 还要 `AVX`），不达标安装脚本会直接报错
4. 了解 OpenCode Desktop 桌面端下载入口、最低系统要求与适用场景

---

## 下一课预告

> 下一课我们配置网络，让 OpenCode 能连上 AI 服务。
>
> **国内用户注意**：如果你打算用智谱、DeepSeek 等国产模型，可以跳过网络配置那一课，直接去「连接模型」。

::: tip 遇到问题？
安装过程中卡住了？[加入社群](/community)，和 2000+ 同路人一起交流，实时答疑。
:::

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置（基于 OpenCode v2.6.3）</strong></summary>

> 基准版本：OpenCode `v2.6.3`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| v2 一键安装脚本：参数解析（`--version`、`--binary`、`--no-modify-path`） | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L12-L68) | 12-68 |
| 系统 / 架构识别（Rosetta、Windows ARM64）、musl 与 `baseline`（AVX2）判定 | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L81-L163) | 81-163 |
| CPU 最低指令集检查（`SSE4.2` + `POPCNT` / `AVX`）与报错退出 | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L165-L183) | 165-183 |
| 最新版本与平台包解析（`@opencode/cli-<target>`、`NPM_CONFIG_REGISTRY`） | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L198-L258) | 198-258 |
| 下载安装、临时目录、`opencode2` 垫片与 PATH 写入 | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L373-L539) | 373-539 |
| npm 包 `postinstall` 里的同一道 CPU 检查 | [`packages/cli/script/postinstall.mjs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/script/postinstall.mjs#L172-L198) | 172-198 |
| CLI 包名 `@opencode/cli` 与可执行入口 | [`packages/cli/package.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/package.json#L1-L13) | 1-13 |
| 官方系统要求（CPU 指令集、`baseline` 说明） | [`services/site/src/docs/content/index.mdx`](https://github.com/anomalyco/opencode/blob/v2.6.3/services/site/src/docs/content/index.mdx#L69-L78) | 69-78 |
| `Illegal instruction` 排查命令 | [`services/site/src/docs/content/troubleshooting.mdx`](https://github.com/anomalyco/opencode/blob/v2.6.3/services/site/src/docs/content/troubleshooting.mdx#L259-L276) | 259-276 |
| Homebrew Tap `opencode-v2` Formula 生成模板 | [`.github/release/render-homebrew.sh`](https://github.com/anomalyco/opencode/blob/v2.6.3/.github/release/render-homebrew.sh#L1-L47) | 1-47 |
| 官方安装命令、Desktop 下载表与安装目录 | [`README.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/README.md#L46-L85) | 46-85 |
| Desktop 各平台安装包与更新包命名 | [`packages/desktop/docs/releasing.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/docs/releasing.md#L19-L30) | 19-30 |
| Desktop 最低系统要求：macOS 13.0 / glibc 2.31 / Windows 10 与 11 | [`packages/desktop/apps/desktop/scripts/build-app.sh`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/scripts/build-app.sh#L711-L723) / [`.github/workflows/_build-desktop.yml`](https://github.com/anomalyco/opencode/blob/v2.6.3/.github/workflows/_build-desktop.yml#L133-L140) / [`packages/desktop/apps/desktop/assets/windows/app.manifest`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/assets/windows/app.manifest#L1-L5) | 711-723 / 133-140 / 1-5 |
| TUI `attention` 系统通知与声音配置 Schema | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L100-L112) | 100-112 |

**关键常量**：
- 安装目录 `$HOME/.opencode/bin`：一键脚本的安装位置（`INSTALL_DIR`）
- `DEFAULT_NPM_REGISTRY = "https://registry.npmjs.org"`：没设 `NPM_CONFIG_REGISTRY` 时用的 npm 源

**关键函数**：
- `install_legacy_shim()`：生成兼容命令 `opencode2`（Windows 为 `opencode2.cmd`）
- `missingCpuFeatures()`：npm 包 `postinstall` 里的 CPU 检查，返回缺失的指令集说明

</details>
