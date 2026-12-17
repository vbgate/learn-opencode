---
title: "备用安装方式"
subtitle: "官方脚本之外的其他选择"
course: "OpenCode 中文实战课"
stage: "第一阶段"
lesson: "1.2a"
duration: "5 分钟"
level: "新手"
description: "OpenCode v2 多种安装方式：Homebrew、npm/pnpm/bun/yarn/Vite+、Arch Linux、mise、Nix、Docker、手动下载及官方 v2 安装脚本高级参数。"
tags:
  - "安装"
  - "npm"
  - "Homebrew"
  - "Docker"
prerequisite:
  - "1.2 安装"
---

# 备用安装方式

> 官方脚本 `curl -fsSL https://opencode.ai/v2/install | bash` 不适合你？这里整理了 OpenCode v2（基于 `v2.6.3`）的所有备用安装渠道与脚本高级用法。

::: warning 注意区分 OpenCode v1 与 v2 的包名
OpenCode v2 的发布名称和旧版 v1 不同，安装时请认准 v2 名称：

- **npm / pnpm / bun / yarn / Vite+**：v2 包名是 **`@opencode/cli`**（旧版 v1 是 `opencode-ai`，不要装错）
- **Homebrew 官方 Tap**：v2 Formula 是 **`anomalyco/tap/opencode-v2`**（旧版 v1 是 `anomalyco/tap/opencode`）
- **官方一键脚本**：v2 地址是 **`https://opencode.ai/v2/install`**
:::

---

## 什么时候用这一页

- 官方安装脚本网络不稳定，想走国内 npm 镜像或包管理器
- 你习惯用 Homebrew、npm、pnpm、bun、mise、Nix 等工具统一管理命令行软件
- Windows 环境没有 Git Bash，想直接通过包管理器安装
- 你想用 Docker 容器尝鲜，或把 OpenCode Server 跑在容器里

---

## macOS / Linux

### Homebrew（推荐）

```bash
# 推荐：官方 Tap，始终紧跟最新 OpenCode v2 版本
brew install anomalyco/tap/opencode-v2

# 或 Homebrew Core 官方仓库（更新节奏略慢，与上面二选一）
brew install opencode
```

::: warning 注意不要装成 v1
`anomalyco/tap/opencode` 是旧版 OpenCode 1.x 的 Formula，OpenCode v2 在官方 Tap 里的名称是 **`anomalyco/tap/opencode-v2`**（安装后的终端命令依然是 `opencode`）。它与 Homebrew Core 的 `opencode` 互斥，装其中一个即可。
:::

### npm / pnpm / bun / yarn / Vite+

`@opencode/cli` 会在安装时通过 `postinstall` 脚本自动选择并链接对应系统和 CPU 架构的原生二进制文件。

::: code-group

```bash [npm]
npm install -g @opencode/cli@latest
```

```bash [pnpm]
# pnpm 默认拦截构建脚本，必须放行 @opencode/cli 的 postinstall
pnpm add -g --allow-build=@opencode/cli @opencode/cli@latest
```

```bash [bun]
# bun 需加 --trust 放行 postinstall
bun install -g --trust @opencode/cli@latest
```

```bash [yarn]
yarn global add @opencode/cli@latest
```

```bash [Vite+]
vp install -g @opencode/cli@latest
```

:::

::: tip 为什么 pnpm 和 bun 要加额外参数？
`@opencode/cli` 是跨平台包装包，靠 `postinstall` 把对应平台（如 `darwin-arm64`、`linux-x64`、`windows-x64`）的原生二进制链接到全局命令。如果不放行安装脚本，运行 `opencode` 时会提示 `postinstall script was not run`。Vite+（`vp`）无需额外参数。旧版 v1 的 npm 包名为 `opencode-ai`，切勿装错。
:::

::: warning CPU 不够新会装不上
`v2.6.3` 起，`postinstall` 和官方脚本一样会先检查 CPU：x86-64 机器要支持 `SSE4.2` 和 `POPCNT`（Intel Nehalem / AMD Bulldozer 及以上），Intel Mac 还要有 `AVX`，否则直接报 `This CPU is not supported` 并终止安装。没有 `AVX2` 的机器不受影响，`postinstall` 会自动换成 `baseline` 构建。详见 [1.2 安装](./02-install)。
:::

### Arch Linux

```bash
# Arch 官方仓库稳定版（装完请用 opencode --version 确认是 2.x）
sudo pacman -S opencode

# AUR 官方维护包（由 OpenCode v2.6.3 官方发布流程自动同步）
paru -S opencode-beta
```

::: info AUR 包名说明
OpenCode v2.6.3 官方发布工作流维护的 AUR 包名为 **`opencode-beta`**（从 npm 拉取官方 Linux 预编译包，x64 用的是 `baseline` 构建，同时安装 `/usr/bin/opencode` 与 `opencode2` 垫片）。如果你之前用过社区维护的 `opencode-bin`，它并非 v2.6.3 官方发布脚本同步，更新节奏可能滞后。
:::

### mise / Nix（跨平台）

```bash
# mise（要求 mise 2026.10.9 及以上版本；旧版会装到 OpenCode v1）
mise use -g opencode

# 如果本地 mise 版本较旧，可直接指定 npm 后端安装 v2
mise use -g npm:@opencode/cli@latest

# Nix：命令行版（仓库根目录 flake.nix 的默认包）
nix run github:anomalyco/opencode

# Nix：原生桌面端（Rust 实现，内置一份 CLI）
nix run github:anomalyco/opencode#desktop
```

::: info Nix 包在 v2.6.3 的三个要点
- **CLI 是纯命令行构建**：`nix/opencode.nix` 构建时加了 `--skip-web-ui`，不带内置 Web UI；装完同样有 `opencode2` 兼容命令和 shell 补全。
- **桌面端换了推导**：`nix/desktop.nix` 改为用 `rustPlatform.buildRustPackage` 直接构建原生 Rust 桌面端 `opencode-desktop`，并把 CLI 作为 sidecar 一起装进去；旧的 `nix/electron.nix` 已删除。flake 输出里 `desktop` 和 `opencode-desktop` 指向同一个包。
- **支持平台与应用内更新**：flake 只覆盖 `x86_64-linux`、`aarch64-linux`、`aarch64-darwin`；用 Nix 装的桌面端不会启用应用内更新，跟随 Nix 一起升级。
:::

---

## Windows

<AdInArticle />

::: info Windows 安装渠道说明
按照 OpenCode v2.6.3 官方说明，OpenCode v2 **暂不直接维护 Windows 社区包管理器**（官方 WinGet 清单 `Anomaly.OpenCode` 也处于等待审核、暂未自动提交状态）。Windows 用户最稳妥的是用 **`npm` / `pnpm` / `bun`** 安装 `@opencode/cli@latest`，或在 **Git Bash** 里运行官方一键脚本。
:::

### npm / pnpm / bun（Windows 推荐）

打开 PowerShell 或 Windows 终端，任选其一运行：

```powershell
# npm（最通用）
npm install -g @opencode/cli@latest

# pnpm（需放行安装脚本）
pnpm add -g --allow-build=@opencode/cli @opencode/cli@latest

# bun（需加 --trust）
bun install -g --trust @opencode/cli@latest
```

如果你已经装了 **Git for Windows**，也可以在 **Git Bash** 里运行官方一键脚本：

```bash
curl -fsSL https://opencode.ai/v2/install | bash
```

### Scoop（第三方社区维护）

Scoop 中的 `extras/opencode` 由社区维护，版本可能落后于官方 v2，安装后务必运行 `opencode --version` 核对是否为 `2.x.x`：

```powershell
scoop bucket add extras
scoop install extras/opencode
```

::: details 没装过 Scoop？
**按顺序逐条运行**以下命令：

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

```powershell
Invoke-RestMethod -Uri https://get.scoop.sh | Invoke-Expression
```

```powershell
scoop install git
```

如果你的 PowerShell 是以**管理员身份**运行的，安装 Scoop 时需要改用：

```powershell
iex "& {$(irm get.scoop.sh)} -RunAsAdmin"
```
:::

### Chocolatey（第三方社区维护）

同样为社区维护源（需要管理员权限运行 PowerShell），装完记得核对 `opencode --version`：

```powershell
choco install opencode
```

### mise（Windows）

```powershell
# 需 mise 2026.10.9+，否则会装到 v1
mise use -g opencode

# 或显式通过 npm 后端安装 v2
mise use -g npm:@opencode/cli@latest
```

---

## Docker（尝鲜或服务端部署）

OpenCode v2 每个版本都会向 `ghcr.io/anomalyco/opencode` 推送多架构 Alpine 镜像（支持 `linux/amd64` 和 `linux/arm64`），**必须显式指定版本号标签**（如 `:2.6.3`；v2.6.3 发布脚本只推送版本标签，不推送无版本号的 `:latest`）。

### 交互式终端尝鲜

容器默认入口点（`ENTRYPOINT`）是 `opencode`，直接挂载当前项目目录就能启动 TUI：

```bash
docker run -it --rm \
  -v "$PWD":/workspace -w /workspace \
  ghcr.io/anomalyco/opencode:2.6.3
```

### 容器化运行服务端（持久化数据）

如果你想在 Docker 里长期运行 OpenCode 服务端并保留历史会话和配置，需要传入 `serve --hostname 0.0.0.0 --port 4096` 并挂载数据与配置目录：

```bash
docker run -d --name opencode -p 4096:4096 \
  -e OPENCODE_PASSWORD="your-strong-password" \
  -e ANTHROPIC_API_KEY \
  -v opencode-data:/root/.local/share/opencode \
  -v opencode-config:/root/.config/opencode \
  -v "$PWD":/workspace -w /workspace \
  ghcr.io/anomalyco/opencode:2.6.3 serve --hostname 0.0.0.0 --port 4096
```

::: warning 容器使用注意事项
- 容器内默认无法访问宿主机文件，挂载 `-v "$PWD":/workspace -w /workspace` 后才能读写项目代码。
- 长期使用时务必挂载 `/root/.local/share/opencode`（存放 `opencode.db` 会话与凭据）和 `/root/.config/opencode`（存放全局配置），否则容器删除后数据会一并清空。
- 对新手来说配置挂载略麻烦，日常本机使用建议优先选一键脚本或包管理器。
:::

---

## 手动下载二进制包

如果你处于受限网络环境，或者想离线部署，可以直接从 [GitHub Releases](https://github.com/anomalyco/opencode/releases) 下载对应平台的压缩包（页面附带 `SHA256SUMS` 校验文件）。v2.6.3 官方列出的文件如下：

| 平台 | 标准构建 | `baseline` 构建 |
| --- | --- | --- |
| macOS | `opencode-darwin-arm64.zip`、`opencode-darwin-x64.zip` | `opencode-darwin-x64-baseline.zip` |
| Windows | `opencode-windows-arm64.zip`、`opencode-windows-x64.zip` | `opencode-windows-x64-baseline.zip` |
| Linux（glibc） | `opencode-linux-arm64.tar.gz`、`opencode-linux-x64.tar.gz` | `opencode-linux-x64-baseline.tar.gz` |
| Linux（musl，如 Alpine） | `opencode-linux-arm64-musl.tar.gz`、`opencode-linux-x64-musl.tar.gz` | `opencode-linux-x64-baseline-musl.tar.gz` |

- `baseline` 构建给「x64 但不支持 `AVX2`」的 CPU 用
- 手动下载没有 CPU 检查。x86-64 机器先确认满足 [1.2 安装](./02-install) 里说的 `SSE4.2` + `POPCNT`（Intel Mac 还要 `AVX`），否则启动会报 `Illegal instruction`
- 拿不准选哪个时，用官方脚本或 npm 安装更省心，它们会自动判断

解压后把 `opencode`（Windows 为 `opencode.exe`）放到任意 PATH 目录，或配合下面脚本的 `--binary` 参数完成安装。

---

## 安装脚本高级参数

官方 v2 安装脚本（`https://opencode.ai/v2/install`）支持以下真实参数：

```bash
# 查看所有选项与帮助信息
curl -fsSL https://opencode.ai/v2/install | bash -s -- --help

# 安装指定版本（支持 -v 或 --version，版本号可带或不带前缀 v）
curl -fsSL https://opencode.ai/v2/install | bash -s -- --version 2.6.3

# 不修改 Shell 配置文件（不自动写入 ~/.zshrc、.bashrc 等）
curl -fsSL https://opencode.ai/v2/install | bash -s -- --no-modify-path

# 从本地已下载的二进制文件安装（支持 -b 或 --binary）
./install --binary /path/to/opencode
```

**下载之前，脚本自己会做这三项判断**：

| 检查 | 结果 |
| --- | --- |
| CPU 指令集 | Linux x86-64 缺 `SSE4.2` 或 `POPCNT`、Intel Mac 缺 `AVX` 时，直接报 `This CPU is not supported` 并退出 |
| 是否支持 `AVX2` | 不支持时自动改用 `baseline` 包 |
| 是否 musl 环境 | Alpine 等 musl 系统自动改用 `-musl` 包 |

**实用环境变量**：

```bash
# 国内网络换 npm 镜像源加速拉取平台包
NPM_CONFIG_REGISTRY=https://registry.npmmirror.com curl -fsSL https://opencode.ai/v2/install | bash

# 通过 VERSION 环境变量指定版本（与 --version 等价）
VERSION=2.6.3 curl -fsSL https://opencode.ai/v2/install | bash
```

如果系统临时目录 `/tmp` 空间不足导致下载报错，还可以在执行前设置 `TMPDIR=/path/to/temp` 改用其他临时目录。

### 自定义二进制位置

官方脚本默认把可执行文件装到 `$HOME/.opencode/bin/opencode`（Windows 下为 `opencode.exe`），并同时创建兼容垫片 `opencode2`（Windows 为 `opencode2.cmd`）。如果你希望装到系统全局目录，安装后手动移动即可：

```bash
# 安装后移动到 /usr/local/bin
sudo mv ~/.opencode/bin/opencode /usr/local/bin/opencode
```

---

## 各渠道安装位置汇总

| 安装方式 | 二进制位置 | 全局配置位置 | 数据与数据库位置 |
| --- | --- | --- | --- |
| 官方一键脚本 | `~/.opencode/bin/opencode` | `~/.config/opencode/opencode.json` | `~/.local/share/opencode/opencode.db` |
| npm / pnpm / bun / yarn / Vite+ | 全局 `node_modules` 对应 bin 目录 | 同上 | 同上 |
| Homebrew（`opencode-v2`） | `/opt/homebrew/bin/opencode` 或 `/usr/local/bin/opencode` | 同上 | 同上 |
| Arch Linux（pacman / AUR） | `/usr/bin/opencode` | 同上 | 同上 |
| Scoop（社区源） | `~/scoop/apps/opencode/current/opencode.exe` | 同上 | 同上 |
| Chocolatey（社区源） | `C:\ProgramData\chocolatey\bin\opencode.exe` | 同上 | 同上 |

::: tip 一键查看本机所有路径
装好后运行 `opencode debug paths`，可以直接打印本机实际的 `db`、`data`、`config`、`cache`、`state`、`log` 等完整路径。
:::

---

## 没有 PATH 怎么启动？

如果输入 `opencode` 提示找不到命令，说明安装目录还没加进 `PATH`，可以先用绝对路径直接启动验证：

### Windows

```powershell
# PowerShell（Git Bash 官方脚本安装）
$env:USERPROFILE\.opencode\bin\opencode.exe --version

# npm 全局安装（查看 npm 全局 bin 目录）
npm prefix -g

# Scoop 安装（社区源）
$env:USERPROFILE\scoop\apps\opencode\current\opencode.exe --version

# Chocolatey 安装（社区源）
C:\ProgramData\chocolatey\bin\opencode.exe --version
```

```cmd
:: CMD（官方脚本安装）
%USERPROFILE%\.opencode\bin\opencode.exe --version
```

### macOS / Linux

```bash
# 官方脚本安装
~/.opencode/bin/opencode --version

# 不认 ~ 的场景写绝对路径（$HOME 就是你的用户目录）
"$HOME/.opencode/bin/opencode" --version
```

::: tip 建议
长期使用还是把安装目录加到 `PATH` 更顺手，具体操作看 [1.2b 装不上怎么办？](./02b-install-troubleshoot) 的「手动添加到 PATH」部分。
:::

---

## 下一步

安装完成后，回到 [1.2 安装](./02-install) 的「验证安装」步骤，确认 `opencode --version` 正常输出 `2.x.x` 版本号。

如果安装过程中报错，请继续看 [1.2b 装不上怎么办？](./02b-install-troubleshoot)。

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置（基于 OpenCode v2.6.3）</strong></summary>

> 基准版本：OpenCode `v2.6.3`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| v2 一键安装脚本参数（`--version`、`--binary`、`--no-modify-path`） | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L12-L68) | 12-68 |
| 架构 / musl / `baseline` 判定与 CPU 最低指令集检查 | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L81-L183) | 81-183 |
| `NPM_CONFIG_REGISTRY` 解析、版本查询与平台包下载 | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L198-L258) | 198-258 |
| 本地 `--binary` 安装、`opencode2` 垫片与 Shell 配置写入 | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L373-L539) | 373-539 |
| CLI npm 包名 `@opencode/cli` 与入口定义 | [`packages/cli/package.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/package.json#L1-L13) | 1-13 |
| `@opencode/cli` 打包、`postinstall` 占位提示与 `opencode2` 入口 | [`packages/cli/script/pack.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/script/pack.ts#L89-L121) | 89-121 |
| `postinstall` 的平台包选择与 CPU 检查 | [`packages/cli/script/postinstall.mjs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/script/postinstall.mjs#L85-L108) / [`172-198`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/script/postinstall.mjs#L172-L198) | 85-108, 172-198 |
| Nix CLI 推导（`--skip-web-ui` 构建、`opencode2`、补全） | [`nix/opencode.nix`](https://github.com/anomalyco/opencode/blob/v2.6.3/nix/opencode.nix#L55-L114) | 55-114 |
| Nix 原生桌面端推导（`rustPlatform.buildRustPackage`、内置 CLI sidecar） | [`nix/desktop.nix`](https://github.com/anomalyco/opencode/blob/v2.6.3/nix/desktop.nix#L352-L366) / [`462-477`](https://github.com/anomalyco/opencode/blob/v2.6.3/nix/desktop.nix#L462-L477) / [`522-533`](https://github.com/anomalyco/opencode/blob/v2.6.3/nix/desktop.nix#L522-L533) | 352-366, 462-477, 522-533 |
| flake 输出：`default` / `opencode` / `desktop` / `opencode-desktop` 与支持平台 | [`flake.nix`](https://github.com/anomalyco/opencode/blob/v2.6.3/flake.nix#L11-L15) / [`54-76`](https://github.com/anomalyco/opencode/blob/v2.6.3/flake.nix#L54-L76) | 11-15, 54-76 |
| Homebrew Tap `anomalyco/tap/opencode-v2` 渲染模板 | [`.github/release/render-homebrew.sh`](https://github.com/anomalyco/opencode/blob/v2.6.3/.github/release/render-homebrew.sh#L1-L47) | 1-47 |
| AUR `opencode-beta` PKGBUILD 渲染脚本（x64 取 `baseline` 包） | [`.github/release/render-aur.sh`](https://github.com/anomalyco/opencode/blob/v2.6.3/.github/release/render-aur.sh#L1-L47) | 1-47 |
| Docker 多架构镜像（Alpine、`ENTRYPOINT`、`opencode2`）与只推送版本标签 | [`packages/cli/Dockerfile`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/Dockerfile#L1-L16) / [`packages/cli/package.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/package.json#L22-L22) / [`.github/release/publish-docker.sh`](https://github.com/anomalyco/opencode/blob/v2.6.3/.github/release/publish-docker.sh#L1-L10) | 1-16 / 22 / 1-10 |
| WinGet 清单渲染说明（暂停自动提交） | [`.github/release/render-winget.sh`](https://github.com/anomalyco/opencode/blob/v2.6.3/.github/release/render-winget.sh#L1-L46) | 1-46 |
| `serve` 的 `--hostname` / `--port` 参数与 `opencode debug paths` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/commands.ts#L150-L188) / [`634-650`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/commands.ts#L634-L650) | 150-188, 634-650 |
| 官方安装命令（含 mise、Nix、AUR） | [`README.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/README.md#L46-L60) | 46-60 |
| mise 版本要求、Windows 包管理器说明、独立二进制下载表、Docker 版本标签、系统要求 | [`services/site/src/docs/content/index.mdx`](https://github.com/anomalyco/opencode/blob/v2.6.3/services/site/src/docs/content/index.mdx#L9-L78) | 9-78 |

**关键常量**：
- `DEFAULT_NPM_REGISTRY = "https://registry.npmjs.org"`：没设 `NPM_CONFIG_REGISTRY` 时用的 npm 源
- `name=opencode-beta`：AUR 官方维护包名（`.github/release/render-aur.sh`）

**关键函数**：
- `resolve_npm_registry()`：校验 `NPM_CONFIG_REGISTRY`，非法值回退官方源
- `missingCpuFeatures()`：npm 包 `postinstall` 里的 CPU 检查，返回缺失的指令集说明

</details>
