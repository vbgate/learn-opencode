---
title: "OpenCode 怎么更新与升级：/update、opencode upgrade 与 v1 升 v2"
subtitle: 掌握 /update、opencode upgrade、通道隔离与桌面端更新机制
course: OpenCode 中文实战课
stage: 第一阶段
lesson: "1.5"
duration: 5 分钟
practice: 3 分钟
level: 新手
description: "一步学会 OpenCode 更新与跨版本升级：使用 /update 与 opencode upgrade 日常更新、v1 通道隔离与 --major 升 v2、桌面端差量更新及自动更新策略配置。"
tags:
  - 更新
  - 升级
  - 维护
prerequisite:
  - 1.2 安装
---

# 版本更新与升级：日常更新与 v1 升 v2

## 学完你能做什么

- 搞清楚 OpenCode CLI/TUI 与 Desktop 桌面端各自的真实更新机制
- 在 TUI 里用 `/update` 或在终端里用 `opencode upgrade` 完成日常版本更新
- 掌握从 OpenCode 1.x 安全升级到 v2 的标准路径（v1 的通道隔离与 `--major`）
- 按需调整更新策略（仅通知 / 自动安装 / 关闭检查）

---

## 你现在的困境

- 看到界面提示有新版本，不知道该输什么命令更新
- 还在用旧版 OpenCode 1.x，担心直接升级会把配置或环境搞乱
- 想回退到某个指定版本，或者在离线/内网环境关闭更新检查

---

## 什么时候用这一招

- **日常小版本更新**：在 TUI 看到更新提示时输入 `/update`，或在终端跑 `opencode upgrade`
- **从 v1 跨大版本升到 v2**：在 1.x 里执行 `opencode upgrade --major`，或卸载 1.x 后重新安装 v2
- **桌面端用户**：等后台下载完成后点 **Restart Now**，或在设置里手动检查

---

## 🎒 开始前的准备

> 确保你已经完成以下事项：

- [x] 已安装 OpenCode（[1.2 安装](/1-start/02-install)）

---

## 核心思路

从 OpenCode `v1.19+` 到 `v2.6.3`，更新机制已经从早期的「后台静默覆盖」改为更可控的分场景策略：

| 使用形态 | 默认行为 | 怎么触发安装 |
| --- | --- | --- |
| **CLI / TUI（终端版）** | 启动时及每 10 分钟检查一次更新服务，**默认仅通知（`notify`），不会在后台偷偷替换程序** | 在 TUI 输入 `/update`，或在终端运行 `opencode upgrade` |
| **OpenCode Desktop（桌面端）** | 启动时及每 10 分钟检查更新，发现新版本后**在后台下载**（优先用二进制差量包），完成后提示 | 点提示里的 **Restart Now**（安装并重启），或选 **Later** |
| **1.x 升 v2** | v1 的 `opencode upgrade` 只在 1.x 内升级，跨大版本要显式执行 `--major` | 在 v1 里运行 `opencode upgrade --major` |

---

## 跟我做

### 第 1 步：在 TUI 内用 `/update` 手动触发更新（最顺手）

日常打开 `opencode` 干活时，OpenCode 会在启动时以及运行期间每 10 分钟检查一次是否有新版本。默认情况下它只做提示，不会打断当前会话。

想立即检查或更新时：

1. 在 TUI 对话框里输入 `/update` 并按回车。
2. 如果有可用新版本，会弹出 **Update available** 对话框。
3. 用左右方向键或 `Tab` 选中 **Update** 并按回车开始安装（不想现在更新就选 **Skip**）。
4. 安装完成后，弹窗会提示 **Restart**。按回车关闭当前窗口，再重新运行 `opencode` 即可进入新版本。

::: tip 更新后首次启动看到过渡条？
如果更新完 CLI 后，后台常驻服务还是旧版本，下次运行 `opencode` 时会自动把后台服务平滑切换到新版本，底部会出现简短的更新进度条，等几秒完成即可，会话数据不会丢失。
:::

---

### 第 2 步：用终端命令 `opencode upgrade` 日常升级

如果你还没启动 TUI，或者想指定某个具体版本号，直接在终端运行 `opencode upgrade`（也可以使用别名 `opencode update`）：

**升级到当前通道的最新小版本：**

```bash
opencode upgrade
# 或使用等价别名
opencode update
```

**你会看到：**

```text
┌  Upgrade
│
●  Using method: curl
●  From 2.6.1 → 2.6.3
◇  Upgrade complete
│
└  Done
```

**升级或降级到指定版本（`v` 前缀可写可不写）：**

```bash
opencode upgrade 2.6.3
# 或
opencode upgrade v2.6.3
```

**指定安装方式（`--method` / `-m`）：**

正常情况下 `opencode upgrade` 会自动识别你是怎么安装的；如果你装了多份或想显式指定方式，可以加上 `--method`：

```bash
opencode upgrade --method npm
```

OpenCode `v2.6.3` 支持的安装方式包括：`curl`、`npm`、`pnpm`、`bun`、`yarn`、`vp`（Vite+）、`brew`、`winget`。

::: info 用 Volta 或 mise 安装的用户注意
如果你的 `@opencode/cli` 是通过 **Volta** 或 **mise** 托管的 npm 全局包，因为这些工具会自己维护版本记录，`opencode upgrade` 不会直接覆写它，而是会明确打印出对应的更新命令（如 `volta install @opencode/cli@...` 或 `mise use -g npm:@opencode/cli@...`），复制执行即可。
:::

---

### 第 3 步：OpenCode 1.x 老用户升级到 v2

OpenCode 1 和 2 用的是同一个 `opencode` 命令，默认不再并排安装。`v2.6.3` 官方迁移文档的说法是：用包管理器装的 v1，先卸载再装 v2；用官方脚本装的，v2 的安装脚本会直接替换掉 v1 的二进制。所以最直接的路子就是按 [1.2 安装](/1-start/02-install) 重新装一遍。

如果你还在 OpenCode 1.x 里，也可以用它自带的大版本升级命令：

```bash
opencode upgrade --major
```

这条命令在 v1 的 CLI 文档里写的是「升级到 OpenCode 2 并移除 OpenCode 1」，会按检测到的安装方式来切换：

- `curl`：运行 v2 安装脚本，原地替换 `~/.opencode/bin/opencode`
- `npm` / `pnpm` / `bun` / `yarn`：卸载 `opencode-ai`，安装 `@opencode/cli`；装失败会自动把 `opencode-ai` 装回去
- `brew`：卸载旧 Formula，安装 `anomalyco/tap/opencode-v2`；失败同样回滚
- `scoop` / `choco`：不支持自动迁移，按 [1.2 安装](/1-start/02-install) 手动安装 v2

::: warning 在 1.x 里别直接写 2.x 版本号
较新的 1.x（以 `v1.19.6` 为准）把 1.x 和 2.x 的更新通道分开了：普通的 `opencode upgrade` 只在 1.x 内升级，显式写 2.x 版本号会被拦下并提示改用 `--major`。版本太旧的 1.x 先用 `opencode upgrade` 升到 1.x 最新版，再执行 `--major`。
:::

> 升级到 v2 之后，后续 `2.x` 小版本更新就恢复使用普通的 `/update` 或 `opencode upgrade` 了。配置、Agent、命令、Skill 这些文件的兼容情况见 [迁移指南](/appendix/migration)。

---

<AdInArticle />

### 第 4 步：OpenCode Desktop 桌面端的更新方式

`v2.6.3` 的桌面端是原生 Rust 应用，更新走自带的更新器，整条链路是这样的：

| 环节 | 做了什么 |
| --- | --- |
| 检查 | 启动时查一次，运行期间每 10 分钟再查一次（默认开启） |
| 下载 | 发现有新版本后在后台下载，不打断当前对话。优先下载二进制差量包（`ocpatch-v1`），只传变化的部分；没有能匹配当前版本的差量包，就下载完整包 |
| 校验 | 校验包的大小和 SHA-256；macOS 上还要求通过 Apple 公证、签名团队匹配，Windows 上校验 Authenticode 签名。任何一步失败都会退回重新下载完整包 |
| 安装 | 下载完成后弹出 **Update Ready** 提示，点 **Restart Now** 立即安装并重启，点 **Later** 稍后再说 |

::: tip 下载提示里的 Delta 字样
下载差量包时，进度提示会带上 `Delta` 标记（形如 `12 / 18 MB · Delta · 66%`），说明这次只下载了变化的部分。
:::

**手动检查**：应用菜单里的 **Check for Updates…**（中文界面「检查更新…」），或者 **Settings › Preferences › Updates** 里的 **Check now**（「立即检查」）。

**设置项**（**Settings › Preferences › Updates**，中文界面叫「更新」）：

| 设置项 | 默认 | 说明 |
| --- | --- | --- |
| Check for updates automatically | 开 | 启动时和运行期间每 10 分钟检查一次 |
| Install updates on quit | 关 | 退出时自动装好已下载的更新；macOS 和 Windows 上提供 |
| Release notes | 开 | 更新后弹出「新功能」说明 |
| Check for updates 按钮 | - | 有已下载的更新时变成 **Install and restart**（「安装并重启」） |

::: warning 这些安装方式不走应用内更新
| 安装方式 | 更新行为 |
| --- | --- |
| 解压的 `.tar.zst` 包、有写权限的 AppImage | 应用内自动更新 |
| `.deb` / `.rpm`、没有写权限的 AppImage | 跳转外部下载页，手动安装 |
| Nix 安装的桌面端 | 更新器直接关闭，跟着 Nix 一起升级 |
| 设置了环境变量 `OPENCODE_DISABLE_AUTOUPDATE`（`1` 或 `true`） | 更新器关闭 |

被关闭时，设置页会显示 **Updates unavailable**，并提示 `This build is updated outside OpenCode, for example by your package manager.`
:::

::: details 桌面端的更新通道：只剩 latest 和 dev
`v2.6.3` 的发布流程只发两个桌面端通道：`latest`（正式版 OpenCode）和 `dev`（预览版 OpenCode Dev，版本号形如 `0.0.0-dev-<构建号>`）。发布工作流里已经没有单独的 beta 通道；更新器代码里只保留了对旧 beta 安装的兼容识别（比如旧的 bundle id 和 Linux 包名），方便老安装平滑切过来。
:::

---

### 第 5 步：配置 CLI 更新策略（可选）

如果你想修改 CLI / TUI 默认的「仅通知」策略（比如在内网彻底关掉检查，或改为自动后台安装），可以编辑全局配置文件：

- **macOS / Linux**：`~/.config/opencode/opencode.json`（也支持 `opencode.jsonc`）
- **Windows**：`%USERPROFILE%\.config\opencode\opencode.json`

在配置里设置 `update` 字段：

```json
{
  "$schema": "https://opencode.ai/config.json",
  "update": "notify"
}
```

三种可选值：

| 配置值 | 行为说明 |
| --- | --- |
| `"notify"` | **默认**。检查更新并提示新版本，等你执行 `/update` 或 `opencode upgrade` 才安装 |
| `"auto"` | 检查到新版本后在后台自动安装，下次重启生效 |
| `"disable"` | 关闭自动更新检查与通知 |

::: tip 兼容旧字段与环境变量
- OpenCode v2 仍然向后兼容 v1 的 `autoupdate` 字段（`false` 对应 `"disable"`，`"notify"` 对应 `"notify"`，`true` 对应 `"auto"`），新配置建议统一改用 `update`。
- 也可以通过环境变量临时关闭自动检查：
  ```bash
  export OPENCODE_DISABLE_AUTOUPDATE=true   # 设为 1 或 true 均生效
  ```
:::

---

## 检查点 ✅

> 核对下面几项，心里有底就够了

- [ ] 知道 CLI / TUI 默认只通知不静默覆盖，需要时用 `/update` 或 `opencode upgrade` 升级
- [ ] 知道 1.x 老用户升 v2 的两条路：在 1.x 里 `opencode upgrade --major`，或卸载后按 1.2 重新安装
- [ ] （可选）知道桌面端会在后台下载（优先差量包）并提示重启，以及哪里配置 `update` 策略

---

## 踩坑提醒

### 问题 1：检查更新超时或网络报错

**现象：**

提示 `Could not check for OpenCode updates` 或连接超时。

**原因：**
CLI 会请求更新服务（`https://opencode.ai/update/api/...`）以及对应包管理器源，网络不通或未配置代理时会超时。

**解决：**
1. 配置网络代理（见 [1.3 网络配置](./03-network)）
2. 或直接用你安装时的包管理器手动更新（如 `npm install -g @opencode/cli@latest`）
3. 离线环境可将 `opencode.json` 中的 `"update"` 设为 `"disable"`，或设置 `OPENCODE_DISABLE_AUTOUPDATE=true`

---

### 问题 2：想回退到指定旧版本

**场景：**
刚升级的新版本遇到兼容性问题，想临时退回上一个 `2.x` 版本。

**解决：**

```bash
opencode upgrade 2.6.1
```

指定想回退的目标版本号即可（降级和升级用的是同一条命令）。

---

### 问题 3：1.x 执行 `opencode upgrade 2.6.3` 被拒

**现象：**
提示该版本属于 OpenCode 2，要求改用 `opencode upgrade --major`。

**原因：**
这是 1.x 的通道隔离保护：普通的 `opencode upgrade` 只在 1.x 内升级，防止跨大版本升级时漏掉包名切换（`opencode-ai` → `@opencode/cli`）。

**解决：**
改用 `opencode upgrade --major` 完成跨大版本切换；如果 1.x 版本太旧，先运行 `opencode upgrade` 升到 1.x 最新版再执行 `--major`，或者直接卸载后按 [1.2 安装](/1-start/02-install) 装 v2。

---

### 问题 4：包管理器提示升级成功，但 `opencode --version` 还是旧版本

**原因：**
机器上装了多个 Node 版本管理器（nvm / fnm / Volta / mise），或者同时存在 `curl`（`~/.opencode/bin/opencode`）和 `npm` 全局安装两份副本，更新的并不是 `PATH` 里排第一的那份。

**解决：**
1. 在 macOS / Linux 运行 `which -a opencode`（Windows 运行 `where opencode`），确认当前真正生效的路径。
2. 卸载多余的旧副本（如残留的 `opencode-ai`），保留一份作为主力安装源。
3. 如果由 Volta 或 mise 托管，直接按终端提示使用 `volta install` 或 `mise use -g` 更新。

---

### 问题 5：桌面端设置里显示 Updates unavailable

**原因：**
这份桌面端是由包管理器管理的（典型是 Nix），或者启动时带了 `OPENCODE_DISABLE_AUTOUPDATE=1`，更新器被整体关闭。

**解决：**
用对应的包管理器升级桌面端；想恢复应用内更新，就去掉这个环境变量，或换用官网下载的安装包。

---

## 从 OpenCode v1 升级到 v2？先看迁移指南

如果你正在从 1.x 迁移到 OpenCode v2（至 `v2.6.3`），强烈建议升级前后读一遍 **[迁移指南：从 OpenCode v1 升级到 v2](/appendix/migration)**，里面整理了：

- v2 五大核心新能力与无损保留项（历史会话、项目与基础配置）
- 插件、MCP、配置文件字段等破坏性变更避坑清单
- 升级后 3 分钟自检清单

---

## 本课小结

你学会了：

1. CLI / TUI 默认仅通知不静默覆盖，日常用 TUI 里的 `/update` 或终端里的 `opencode upgrade` 更新
2. OpenCode 1.x 的 `opencode upgrade` 只在 1.x 内升级，老用户用 `opencode upgrade --major`（或卸载重装）切换到 v2
3. OpenCode Desktop 在后台下载更新（优先二进制差量包）并提示重启，可在 **Settings › Preferences › Updates** 里调整自动检查和退出时安装的开关
4. 通过 `opencode.json` 的 `update` 字段（`"notify"` / `"auto"` / `"disable"`）或 `OPENCODE_DISABLE_AUTOUPDATE` 控制更新行为

---

## 下一课预告

> 下一课我们学习 **[2.1 界面与基础操作](/2-daily/01-interface)**，开始真正使用 OpenCode。
>
> 你会学到：
> - 认识 TUI 界面
> - 使用 `@` 引用文件
> - 使用 `!` 执行命令
> - 使用 `/` 斜杠命令

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置（基于 OpenCode v2.6.3）</strong></summary>

> 基准版本：OpenCode `v2.6.3`（v1 的 `--major` 对照仓库内保留的 v1 CLI 文档）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `opencode upgrade`（别名 `update`）命令与参数定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/commands.ts#L95-L109) | 95-109 |
| `upgrade` 命令执行流程 | [`packages/cli/src/commands/handlers/upgrade.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/upgrade.ts#L10-L50) | 10-50 |
| 支持的安装方式 `methods` 与 `installNames` | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L14-L16) / [`51-60`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L51-L60) | 14-16, 51-60 |
| Homebrew Formula、WinGet、Volta / mise 托管检测 | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L162-L177) | 162-177 |
| `decodePolicy`（兼容 `autoupdate`）与默认策略 `notify` | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L127-L142) / [`198-206`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L198-L206) | 127-142, 198-206 |
| 更新服务地址 `https://opencode.ai/update/api/...` | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L315-L328) | 315-328 |
| `OPENCODE_DISABLE_AUTOUPDATE`、`policy === "disable"` 与仅通知 / 自动安装分支 | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L607-L635) / [`695-705`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L695-L705) | 607-635, 695-705 |
| 策略类型与 `action()` 判定 | [`packages/cli/src/services/updater-action.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater-action.ts#L1-L14) | 1-14 |
| 启动后每 10 分钟定时检查 | [`packages/cli/src/commands/handlers/default.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/default.ts#L76-L100) | 76-100 |
| TUI `/update` 斜杠命令 | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/app.tsx#L1115-L1125) | 1115-1125 |
| TUI 更新弹窗（Update / Restart / Skip 与结果文案） | [`packages/tui/src/component/dialog-update.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-update.tsx#L43-L60) / [`84-128`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-update.tsx#L84-L128) | 43-60, 84-128 |
| `update` 配置项 Schema（`"disable" \| "notify" \| "auto"`） | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L40-L42) | 40-42 |
| Desktop 更新器入口：按钮、应用菜单项与手动检查对话框 | [`packages/desktop/apps/desktop/src/surfaces/updater.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/updater.rs#L58-L83) / [`153-246`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/updater.rs#L153-L246) | 58-83, 153-246 |
| Desktop `autoCheck` / `installOnQuit` 偏好同步与 10 分钟后台复查 | [`packages/desktop/apps/desktop/src/surfaces/updater.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/updater.rs#L280-L332) / [`612-615`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/updater.rs#L612-L615) | 280-332, 612-615 |
| Settings › Preferences › Updates 各设置项与文案 | [`packages/desktop/apps/desktop/src/dialogs/settings/updater_fallback.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/dialogs/settings/updater_fallback.rs#L133-L258) | 133-258 |
| 更新进度提示（`Delta`、Update Ready、Restart Now、Later） | [`packages/desktop/apps/desktop/src/surfaces/updater_progress.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/updater_progress.rs#L284-L308) / [`346-386`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/updater_progress.rs#L346-L386) | 284-308, 346-386 |
| 更新器关闭条件：`OPENCODE_DISABLE_AUTOUPDATE`、Nix 安装 | [`packages/desktop/features/updater/src/host.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/updater/src/host.rs#L228-L239) / [`322-338`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/updater/src/host.rs#L322-L338) / [`packages/desktop/features/updater/src/config.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/updater/src/config.rs#L102-L106) / [`135-164`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/updater/src/config.rs#L135-L164) | 228-239, 322-338 / 102-106, 135-164 |
| 更新服务地址与通道映射（`latest` / `dev`，保留 `beta` 兼容） | [`packages/desktop/features/updater/src/config.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/updater/src/config.rs#L191-L216) / [`350-359`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/updater/src/config.rs#L350-L359) | 191-216, 350-359 |
| Linux 包名 / WM class / URL scheme 的 beta 兼容映射 | [`packages/desktop/features/updater/src/config_os.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/updater/src/config_os.rs#L196-L233) / [`263-269`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/updater/src/config_os.rs#L263-L269) | 196-233, 263-269 |
| 发布通道（仅 `latest` 与 `dev`）、`.tar.zst` / `ocpatch-v1` 差量更新、Linux 各包的更新方式 | [`packages/desktop/docs/releasing.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/docs/releasing.md#L9-L17) / [`32-48`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/docs/releasing.md#L32-L48) | 9-17, 32-48 |
| 发布脚本只接受 `latest` / `dev` 通道 | [`.github/release/publish-desktop.sh`](https://github.com/anomalyco/opencode/blob/v2.6.3/.github/release/publish-desktop.sh#L7-L17) | 7-17 |
| `update-delta`：`ocpatch-v1` 差量格式与 CLI | [`packages/desktop/crates/update-delta/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/update-delta/src/lib.rs#L1-L12) / [`packages/desktop/crates/update-delta/src/main.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/update-delta/src/main.rs#L41-L50) | 1-12 / 41-50 |
| macOS 更新包签名与公证要求（团队 `5NZ4Q7NXJ4`） | [`packages/desktop/apps/desktop/update-requirement.txt`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/update-requirement.txt#L1-L1) | 1 |
| v1 的 `opencode upgrade --major` 与 `--method` | [`services/site/src/docs/v1/content/cli.mdx`](https://github.com/anomalyco/opencode/blob/v2.6.3/services/site/src/docs/v1/content/cli.mdx#L698-L729) | 698-729 |
| v1 → v2 官方迁移说明（先卸载包管理器装的 v1；v2 脚本原地替换 v1 二进制） | [`services/site/src/docs/content/migrate-v1.mdx`](https://github.com/anomalyco/opencode/blob/v2.6.3/services/site/src/docs/content/migrate-v1.mdx#L6-L44) | 6-44 |
| v2 安装脚本对旧包名 `@opencode-ai/cli-<target>` 的回退 | [`install`](https://github.com/anomalyco/opencode/blob/v2.6.3/install#L236-L241) | 236-241 |

> 1.x 通道隔离和 `--major` 的具体实现（卸载、安装、失败回滚）只存在于 v1 源码（tag `v1.19.6` 的 `packages/opencode/src/cli/cmd/upgrade.ts` 与 `packages/opencode/src/installation/index.ts`）。v2 已删除整个 `packages/opencode/` 包，`v2.6.3` 树里没有对应文件，所以这一项只链接到仓库内保留的 v1 CLI 文档。

**关键常量**：
- `DEFAULT_SERVICE_URL = "https://opencode.ai/update"`：桌面端更新服务地址
- `MAC_SIGNING_TEAM = "5NZ4Q7NXJ4"`：macOS 更新包要求的签名团队
- `FORMAT_NAME = "ocpatch-v1"`：二进制差量包的格式标识

**关键函数**：
- `check` / `run`：CLI 更新服务的两个入口（`run` 在 `notify` 下只返回结果，`auto` 下直接安装）
- `check_with_dialog()`：桌面端的手动检查，按阶段弹原生对话框或进度提示
- `sync_auto_check_pref()` / `sync_install_on_quit_pref()`：把设置页的开关同步给更新器

</details>
