---
title: "OpenCode 安装失败怎么办？排查 command not found、PATH 和下载超时"
subtitle: "安装问题排查与卸载指南"
course: "OpenCode 中文实战课"
stage: "第一阶段"
lesson: "1.2b"
duration: "10 分钟"
level: "新手"
description: "安装后找不到 opencode 命令？用 PowerShell 或终端确认实际执行路径，按症状排查 PATH、下载超时、postinstall 和旧版冲突。"
tags:
  - "安装"
  - "排错"
  - "故障排除"
  - "卸载"
prerequisite:
  - "1.2 安装"
---

# OpenCode 安装失败怎么办？

> 安装过程卡住了，或者想彻底卸掉重装？这里按常见症状整理了 OpenCode v2（基于 `v2.5.1`）的系统排查步骤。

---

## 先确认终端找到的是哪一份 OpenCode

在 macOS 或 Linux 的终端执行下面两条命令。

```bash
type -a opencode
opencode --version
```

Windows 用户请打开 PowerShell。

```powershell
Get-Command opencode -All | Select-Object CommandType, Source
opencode --version
```

| 结果 | 下一步 |
| --- | --- |
| 第一条找不到命令 | 先看下方的 PATH 排查。安装器若已报下载失败，直接查看[网络配置](./03-network) |
| 列出多个位置，版本仍是 1.x | 记录路径和安装方式，按[迁移指南](../appendix/migration)检查升级通道，避免反复安装 |
| 版本是 2.x，发送消息才失败 | 安装已可用。继续检查[模型连接](./04-connect)或[发送失败](../appendix/troubleshoot#prompt-failed) |

## 问题 1：`command not found` / `opencode 不是内部或外部命令`

**症状：**

```bash
zsh: command not found: opencode
# 或 Windows 上
'opencode' is not recognized as an internal or external command
```

**排查步骤：**

### 1. 确认重启了终端

不是新建一个标签页，而是把整个终端窗口彻底关掉再重新打开（或者在 macOS / Linux 下运行 `exec $SHELL` 重载 Shell）。

### 2. 检查 OpenCode 装在哪了

**macOS / Linux（官方脚本安装）：**

```bash
ls -la ~/.opencode/bin/opencode
```

如果文件存在，说明已经装好了，只是 `PATH` 没生效。

**查看 `PATH` 是否包含安装目录：**

```bash
echo $PATH | tr ':' '\n' | grep opencode
```

如果没有输出，按下面步骤手动添加。

### 3. 手动添加到 PATH

**macOS / Linux (zsh)：**

```bash
echo 'export PATH="$HOME/.opencode/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

**macOS / Linux (bash)：**

```bash
echo 'export PATH="$HOME/.opencode/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

**macOS / Linux (fish)：**

```fish
fish_add_path $HOME/.opencode/bin
```

**Windows（npm / Git Bash / Scoop 安装）：**

- 如果用 `npm install -g @opencode/cli@latest` 安装，运行 `npm prefix -g` 查看全局目录，确保该目录已加入系统环境变量 `Path`，然后重启 PowerShell。
- 如果在 Git Bash 里运行了官方脚本，可执行文件位于 `%USERPROFILE%\.opencode\bin\opencode.exe`。
- Scoop 会自动配置 `Path`，没生效时重启终端即可。

::: tip 看到的还是旧版 `1.x.x`？
如果 `opencode --version` 显示 `1.x.x`，说明机器里同时装了 v1 和 v2，且旧路径在 `PATH` 中排在前面。运行 `which -a opencode`（macOS / Linux）或 `Get-Command -All opencode`（Windows PowerShell）找出旧二进制位置并按下方「问题 8」卸载旧版，或参考 [1.5 版本更新与升级](./05-update) 与 [v1 到 v2 迁移指南](/appendix/migration)。
:::

---

## 问题 2：网络错误 / 下载超时

<AdInArticle />

**症状：**

```text
curl: (7) Failed to connect to opencode.ai port 443
# 或
Failed to fetch version information
# 或
Error: connect ETIMEDOUT
```

**排查步骤：**

### 1. 确认本机网络正常

```bash
curl -I https://www.baidu.com
```

如果连百度都打不开，先排查本地网络或 Wi-Fi。

### 2. 国内网络换 npm 镜像源

OpenCode v2 官方一键脚本（`https://opencode.ai/v2/install`）先向 `opencode.ai` 查询最新版本号，再从 npm registry 拉取对应平台的 `@opencode/cli-<target>` 安装包（**不再走 GitHub Releases**）。

国内拉取 npm 包较慢时，可以直接指定国内镜像源和具体版本号：

```bash
NPM_CONFIG_REGISTRY=https://registry.npmmirror.com curl -fsSL https://opencode.ai/v2/install | bash -s -- --version 2.5.1
```

### 3. 检查是否需要配置代理

在公司或校园网环境下，如果访问 `opencode.ai` 或官方镜像超时，请按 [1.3 网络配置](./03-network) 配置代理。

### 4. 改用包管理器安装（v2 包名）

- **npm / pnpm / bun 安装**（支持国内 npm 镜像，全平台通用）：
  ```bash
  # npm
  npm install -g @opencode/cli@latest

  # pnpm（需放行 postinstall）
  pnpm add -g --allow-build=@opencode/cli @opencode/cli@latest

  # bun（需加 --trust）
  bun install -g --trust @opencode/cli@latest
  ```
- **Homebrew 安装**（macOS / Linux）：
  ```bash
  brew install anomalyco/tap/opencode-v2
  ```

注意不要再安装旧版 v1 包名 `opencode-ai` 或旧 Formula `anomalyco/tap/opencode`。更多渠道见 [1.2a 备用安装方式](./02a-install-alternatives)。

---

## 问题 3：GitHub API 限流

**症状：**

```text
error: rate limit exceeded
```

**原因：**

GitHub API 对匿名请求限制为 60 次/小时。OpenCode v2 官方脚本和 `npm` 安装已经改走 npm registry，通常不会碰到这个问题；但通过 GitHub Releases 手动拉取或使用部分调用 GitHub API 的第三方安装器时，仍可能触发限流。

**解决方案：**

1. 改用官方 v2 一键脚本（`https://opencode.ai/v2/install`）或 `npm install -g @opencode/cli@latest`、`brew install anomalyco/tap/opencode-v2`
2. 或者等待一小时后重试

---

## 问题 4：提示缺少 `tar`，或报错 `postinstall script was not run`

### 情况 A：一键脚本提示缺少 `tar`

**症状：**

```text
Error: 'tar' is required but not installed.
```

OpenCode v2 一键脚本下载 `.tgz` 压缩包，解压依赖系统自带的 `tar`（不再依赖 `unzip`；只有手动解压 GitHub Releases 的 `.zip` 包时才需要 `unzip`）。

**解决方案：**

```bash
# macOS（一般自带；若缺少可装命令行工具）
xcode-select --install

# Ubuntu / Debian
sudo apt update && sudo apt install -y tar

# CentOS / RHEL / Rocky
sudo yum install -y tar
```

### 情况 B：pnpm / bun 安装后提示 `postinstall` 未执行

**症状：**

```text
Error: @opencode/cli's postinstall script was not run.
This occurs when installation scripts are disabled.
```

**原因：**

`@opencode/cli` 依赖 `postinstall` 脚本自动链接对应操作系统的原生二进制，pnpm 与 bun 默认拦截包安装脚本。

**解决方案：**

重新带上放行参数安装即可：

```bash
# pnpm
pnpm add -g --allow-build=@opencode/cli @opencode/cli@latest

# bun
bun install -g --trust @opencode/cli@latest
```

---

## 问题 5：Windows 执行策略限制

**症状（运行 PowerShell 脚本或安装社区 Scoop 时）：**

```text
Running scripts is disabled on this system
```

**解决方案：**

1. **最省心**：直接改用 `npm install -g @opencode/cli@latest`，不需要改执行策略。
2. 如果确实需要运行 PowerShell 脚本，执行一次放行命令即可：
   ```powershell
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
   ```
3. 如果公司组策略禁止修改执行策略，也可以从 GitHub Releases 直接下载 Windows 压缩包解压使用。

---

## 问题 6：想定位二进制文件与数据目录在哪

查看当前生效的可执行文件路径：

```bash
# macOS / Linux（加 -a 可以查出是否存在 v1/v2 多个副本）
which -a opencode

# Windows PowerShell
Get-Command -All opencode | Select-Object Source
```

如果 `opencode` 已经能运行，还可以一键打印 OpenCode v2 的全部本地目录（包括数据库 `opencode.db`、配置、缓存、状态、日志等）：

```bash
opencode debug paths
```

---

## 问题 7：macOS 桌面应用无法启动

**症状：**

双击 `OpenCode.app` 没反应，或者弹出「无法打开，因为无法验证开发者」提示。

**原因：**

官方发布的 OpenCode Desktop 已经过 Apple 签名与公证，通常不会触发拦截。如果因网络中断下载不完整、从非官方镜像下载或本地自编译导致触发隔离属性，先确认安装包来自 [opencode.ai/download](https://opencode.ai/download)，再执行以下命令解除隔离：

```bash
xattr -cr /Applications/OpenCode.app
```

执行后重新双击打开即可。

::: tip 提示
`xattr -cr` 只会清除应用的隔离属性（quarantine flag），告诉 macOS 你信任这个应用，执行一次就行。
:::

---

## 问题 8：想干净卸载重装

OpenCode v2.5.1 内置了 **`opencode uninstall`** 命令，建议先预览再卸载：

```bash
# 先预览将停止的服务与要删除的目录（不会实际改动任何文件）
opencode uninstall --dry-run

# 交互确认后执行卸载
opencode uninstall

# 非交互环境跳过确认
opencode uninstall --force
```

::: info `opencode uninstall` 具体会删什么、保留什么？
运行 `opencode uninstall` 时，OpenCode 会自动完成以下动作：

1. 检测当前安装方式（支持 `curl`、`npm`、`pnpm`、`bun`、`yarn`、`vp`、`brew`、`winget`）
2. 停止所有已注册的后台服务与持久化终端
3. **只删除全局缓存目录** `~/.cache/opencode`（各版本共享）
4. 自动执行包管理器卸载命令（`npm` / `pnpm` / `bun` / `yarn` / `vp` / `winget`）；若是官方脚本（`curl`）安装，会在最后打印一行手动删除二进制的 `rm` 命令（并按需清理 Shell 配置中的 `.opencode/bin` PATH 条目）

**不会删除**：你的会话数据库（`~/.local/share/opencode/opencode.db`）、全局配置（`~/.config/opencode`）与状态目录（`~/.local/state/opencode`）。另外，**Homebrew 安装不会被 `opencode uninstall` 自动移除**，需手动运行下方 `brew uninstall` 命令。
:::

### 按安装方式手动卸载（OpenCode v2）

如果 `opencode` 命令已经损坏无法运行，或你是用 Homebrew 安装的，直接按对应渠道卸载：

**官方一键脚本（macOS / Linux / Git Bash）：**

```bash
# 删除二进制目录（包含 opencode 与 opencode2 垫片）
rm -rf ~/.opencode/bin
```

**Homebrew（macOS / Linux）：**

```bash
# 官方 Tap v2（推荐渠道）
brew uninstall opencode-v2

# 如果装的是 Homebrew Core 仓库版
brew uninstall opencode
```

**npm / pnpm / bun / yarn / Vite+（v2 包名 `@opencode/cli`）：**

```bash
# npm
npm uninstall -g @opencode/cli

# pnpm
pnpm remove -g @opencode/cli

# bun
bun remove -g @opencode/cli

# yarn
yarn global remove @opencode/cli

# Vite+
vp uninstall -g @opencode/cli
```

**Scoop / Chocolatey（如曾通过社区源安装）：**

```powershell
# Scoop
scoop uninstall opencode

# Chocolatey
choco uninstall opencode
```

::: warning 从 OpenCode v1 升上来的老用户：记得顺手清理旧包
如果你早年装过 OpenCode 1.x，机器上可能还留着旧包名 `opencode-ai` 或旧 Homebrew Formula，建议一并卸掉避免命令冲突：

```bash
# 按你当初安装 v1 的方式选对应一条
npm uninstall -g opencode-ai
pnpm remove -g opencode-ai
bun remove -g opencode-ai
yarn global remove opencode-ai
brew uninstall anomalyco/tap/opencode
```
:::

### 彻底清空所有本地配置与数据（慎用）

只有在你想「恢复出厂设置」、彻底抹除历史记录和配置时才执行这一步。先了解 OpenCode v2 的 4 个标准 XDG 目录（可用 `opencode debug paths` 核对本机真实路径）：

| 目录类型 | 默认路径（所有平台遵循 XDG 规范） | 存放内容 |
| --- | --- | --- |
| 数据目录（`data`） | `~/.local/share/opencode` | SQLite 数据库 **`opencode.db`**（含所有历史会话与已保存凭据）、日志 `log/`、工作仓库 `repos/` |
| 配置目录（`config`） | `~/.config/opencode` | 全局 `opencode.json` / `opencode.jsonc`、终端设置 `cli.json`、全局 Agent / Skill / 命令 |
| 缓存目录（`cache`） | `~/.cache/opencode` | 运行时缓存与辅助二进制 `bin/` |
| 状态目录（`state`） | `~/.local/state/opencode` | 后台服务注册信息 `service.json`、文件锁等 |

::: danger 删除数据目录前请三思
删除 `~/.local/share/opencode` 会**永久抹除 `opencode.db` 里的全部聊天记录和已保存 API Key / OAuth 凭据**。如果只想保留凭据换机或重装，先运行 `opencode auth export > auth-backup.json` 导出备份。
:::

```bash
# 确认不再需要历史会话和凭据后，彻底清空全部目录
rm -rf ~/.config/opencode
rm -rf ~/.local/share/opencode
rm -rf ~/.cache/opencode
rm -rf ~/.local/state/opencode
```

---

## 还是搞不定？

1. 查看本教程站更完整的 [故障排除手册](/appendix/troubleshoot)
2. 查看 [官方故障排除文档](https://opencode.ai/docs/troubleshooting/)
3. 在 [GitHub Issues](https://github.com/anomalyco/opencode/issues) 搜索报错关键词或提交 Issue

---

## 下一步

问题解决后，回到 [1.2 安装](./02-install) 验证 `opencode --version` 是否正常输出 `2.x.x`。

::: tip 还是搞不定？
[加入社群](/community)，和 2000+ 同路人一起交流，实时答疑。
:::

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置（基于 OpenCode v2.5.1）</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `opencode uninstall` 命令定义（`--dry-run`、`--force`） | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L110-L123) | 110-123 |
| `opencode uninstall` 完整卸载逻辑（停止服务、仅删缓存、保留数据/配置/状态、清理 PATH） | [`packages/cli/src/commands/handlers/uninstall.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/uninstall.ts#L14-L161) | 14-161 |
| 各包管理器自动检测与卸载命令（`npm`/`pnpm`/`bun`/`yarn`/`vp`/`winget`，`brew` 跳过自动卸载） | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L254-L313) | 254-313 |
| `opencode debug paths` 全局目录输出命令 | [`packages/cli/src/commands/handlers/debug/paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L1-L23) | 1-23 |
| XDG 根目录（`data`、`cache`、`config`、`state`）与 `opencode.db` 路径解析 | [`packages/util/src/global-roots.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/global-roots.ts#L1-L19) / [`packages/cli/src/database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/database-path.ts#L1-L13) | 1-19 / 1-13 |
| 一键脚本仅依赖 `tar` 与 `NPM_CONFIG_REGISTRY` 镜像源逻辑 | [`install`](https://github.com/anomalyco/opencode/blob/v2.5.1/install#L173-L239) | 173-239 |
| `@opencode/cli` 未运行 `postinstall` 时的错误提示 | [`packages/cli/script/pack.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/script/pack.ts#L62-L71) | 62-71 |

</details>
