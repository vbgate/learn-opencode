---
title: 版本更新与升级：日常更新与 v1 升 v2
subtitle: 掌握 /update、opencode upgrade、通道隔离与桌面端更新机制
course: OpenCode 中文实战课
stage: 第一阶段
lesson: "1.5"
duration: 5 分钟
practice: 3 分钟
level: 新手
description: 了解 OpenCode v1.19+ 与 v2.5.1 真实更新机制：使用 /update 和 opencode upgrade 日常升级、v1 通道隔离与 --major 升 v2 路径、Desktop 后台下载提示以及 update 策略配置。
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
- 掌握从 OpenCode 1.x 安全升级到 v2 的标准路径（含 `v1.19.2+` 通道隔离与 `--major`）
- 按需调整更新策略（仅通知 / 自动安装 / 关闭检查）

---

## 你现在的困境

- 看到界面提示有新版本，不知道该输什么命令更新
- 还在用旧版 OpenCode 1.x，担心直接升级会把配置或环境搞乱
- 想回退到某个指定版本，或者在离线/内网环境关闭更新检查

---

## 什么时候用这一招

- **日常小版本更新**：在 TUI 看到更新提示时输入 `/update`，或在终端跑 `opencode upgrade`
- **从 v1 跨大版本升到 v2**：老用户确认升级到 `v1.19.6` 后执行 `opencode upgrade --major`
- **桌面端用户**：等桌面端后台下载完成后点击提示重启，或在设置里手动检查

---

## 🎒 开始前的准备

> 确保你已经完成以下事项：

- [x] 已安装 OpenCode（[1.2 安装](/1-start/02-install)）

---

## 核心思路

从 OpenCode `v1.19+` 到 `v2.5.1`，更新机制已经从早期的「后台静默覆盖」改为更可控的分场景策略：

| 使用形态 | 默认行为 | 怎么触发安装 |
|---------|---------|-------------|
| **CLI / TUI（终端版）** | 启动时及每 10 分钟检查一次更新服务，**默认仅通知（`notify`），不会在后台偷偷替换程序** | 在 TUI 输入 `/update`，或在终端运行 `opencode upgrade` |
| **OpenCode Desktop（桌面端）** | 启动时及每 10 分钟检查更新，发现新版本后**后台静默下载**，完成后弹窗提示 | 点击提示中的「重启（安装并重启）」，或选择「稍后」 |
| **1.x 跨版本升 v2** | `v1.19.2+` 彻底隔离 1.x 与 2.x 通道，普通 `opencode upgrade` 不会误升 2.x | 显式运行 `opencode upgrade --major`（早于 `v1.19.2` 需先升到 `1.19.6`） |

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
<AdInArticle />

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
●  From 2.5.0 → 2.5.1
◇  Upgrade complete
│
└  Done
```

**升级或降级到指定版本（`v` 前缀可写可不写）：**

```bash
opencode upgrade 2.5.1
# 或
opencode upgrade v2.5.1
```

**指定安装方式（`--method` / `-m`）：**

正常情况下 `opencode upgrade` 会自动识别你是怎么安装的；如果你装了多份或想显式指定方式，可以加上 `--method`：

```bash
opencode upgrade --method npm
```

OpenCode `v2.5.1` 支持的安装方式包括：`curl`、`npm`、`pnpm`、`bun`、`yarn`、`vp`（Vite+）、`brew`、`winget`。

::: info 用 Volta 或 mise 安装的用户注意
如果你的 `@opencode/cli` 是通过 **Volta** 或 **mise** 托管的 npm 全局包，因为这些工具会自己维护版本记录，`opencode upgrade` 不会直接覆写它，而是会明确打印出对应的更新命令（如 `volta install @opencode/cli@...` 或 `mise use -g npm:@opencode/cli@...`），复制执行即可。
:::

---

### 第 3 步：OpenCode 1.x 老用户升级到 v2（通道隔离与 `--major`）

从 `v1.19.2` 起，OpenCode 把 **1.x** 和 **2.x** 的更新通道完全隔离开来：

- 1.x 用户的普通 `opencode upgrade` 只会查询 npm `opencode-ai` 下的 1.x 补丁版本，**不会把 1.x 静默升到 2.x**。
- 在 `v1.19.2+` 里直接运行 `opencode upgrade 2.5.1` 也会被拦截，提示改用 `--major`。

如果你当前还在用 OpenCode 1.x，按这两步平滑升到 v2：

**1. 先检查当前版本**

```bash
opencode --version
```

- 如果版本**早于 `1.19.2`**，先显式升级到 1.x 过渡最新版（不要直接跑不带参数的 `opencode upgrade`）：

```bash
opencode upgrade 1.19.6
```

**2. 升级到 OpenCode v2**

确认已经在 `v1.19.6` 后，执行大版本升级命令：

```bash
opencode upgrade --major
```

这条命令会自动检测你当前的安装方式，把旧的 v1 切换到 v2（例如自动卸载旧包 `opencode-ai` 并安装 `@opencode/cli`，或运行 `https://opencode.ai/v2/install`，或从 `anomalyco/tap/opencode` 切换到 `anomalyco/tap/opencode-v2`）。其中 `npm`、`pnpm`、`bun`、`yarn`、`brew` 在安装失败时会自动回滚恢复 1.x；`scoop` 和 `choco` 暂不支持 `--major` 自动迁移，需要按 [1.2 安装](/1-start/02-install) 手动安装 v2。

> 升级到 v2 之后，后续 `2.x` 小版本更新就恢复使用普通的 `/update` 或 `opencode upgrade` 了。

---

### 第 4 步：OpenCode Desktop 桌面端的更新方式

如果你使用的是 **OpenCode Desktop** 桌面端，更新体验更省心：

- **OpenCode v2 Desktop**：应用启动时以及运行期间每 10 分钟自动检查更新，发现新版本后会在**后台静默下载**（不打断当前对话）。下载就绪后会弹出「更新已就绪」提示，你可以点 **重启**（立即安装并重启），也可以点 **稍后** 等空了再重启。
- **桌面端更新设置**：打开 **设置 › 更新（Updates）**，你可以：
  - 点击 **立即检查** 手动触发一次检查
  - 开关 **自动检查更新**（默认开启）
  - 开关 **退出时自动安装已下载的更新**（默认关闭；开启后关闭应用时会自动完成安装）
  - 开关更新后是否弹出「新功能」发行说明
- **OpenCode 1.x Desktop（`v1.19.6+`）**：同样会在后台下载 OpenCode 2.0 安装包，下载完成后弹出 2.0 升级卡片，让你自主选择立即重启升级、退出时安装或稍后。

::: tip Linux 发行版包管理器安装的桌面端
如果你是通过 AUR 等发行版包管理器安装的桌面端（移除了内置 `app-update.yml`），应用内自动更新会自动禁用，交给对应的包管理器统一更新即可。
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
|-------|---------|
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
- [ ] 知道 1.x 老用户升级 v2 的安全顺序：`opencode upgrade 1.19.6` → `opencode upgrade --major`
- [ ] （可选）知道桌面端会自动后台下载并提示重启，以及如何配置 `update` 策略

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
opencode upgrade 2.5.0
```

指定想回退的目标版本号即可（降级和升级用的是同一条命令）。

---

### 问题 3：1.x 执行 `opencode upgrade 2.5.1` 报错被拒

**现象：**
提示该版本属于 OpenCode 2，要求改用 `opencode upgrade --major`。

**原因：**
这是 `v1.19.2+` 的通道隔离保护，防止跨大版本升级时漏掉包名切换（`opencode-ai` → `@opencode/cli`）。

**解决：**
改用 `opencode upgrade --major` 完成跨大版本切换；如果是更早的 1.x 版本，先运行 `opencode upgrade 1.19.6` 再执行 `opencode upgrade --major`。

---

### 问题 4：包管理器提示升级成功，但 `opencode --version` 还是旧版本

**原因：**
机器上装了多个 Node 版本管理器（nvm / fnm / Volta / mise），或者同时存在 `curl`（`~/.opencode/bin/opencode`）和 `npm` 全局安装两份副本，更新的并不是 `PATH` 里排第一的那份。

**解决：**
1. 在 macOS / Linux 运行 `which -a opencode`（Windows 运行 `where opencode`），确认当前真正生效的路径。
2. 卸载多余的旧副本（如残留的 `opencode-ai`），保留一份作为主力安装源。
3. 如果由 Volta 或 mise 托管，直接按终端提示使用 `volta install` 或 `mise use -g` 更新。

---

## 从 OpenCode v1 升级到 v2？先看迁移指南

如果你正在从 1.x 迁移到 OpenCode v2（至 `v2.5.1`），强烈建议升级前后读一遍 **[迁移指南：从 OpenCode v1 升级到 v2](/appendix/migration)**，里面整理了：

- v2 五大核心新能力与无损保留项（历史会话、项目与基础配置）
- 插件、MCP、配置文件字段等破坏性变更避坑清单
- 升级后 3 分钟自检清单

---

## 本课小结

你学会了：

1. CLI / TUI 默认仅通知不静默覆盖，日常用 TUI 里的 `/update` 或终端里的 `opencode upgrade` 更新
2. OpenCode 1.x 通过 `v1.19.2+` 通道隔离保护不会误升 v2，老用户按 `opencode upgrade 1.19.6` → `opencode upgrade --major` 平滑升级
3. OpenCode Desktop 默认后台下载更新并弹窗提示重启，可在设置中调整检查和退出安装开关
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
<summary><strong>点击展开查看源码位置（基于 OpenCode v2.5.1 与 v1.19.6）</strong></summary>

> 基准版本：OpenCode `v2.5.1`（v1 升级路径对照 `v1.19.6`）

| 功能 | 文件路径 | 行号 |
|-----|---------|------|
| `opencode upgrade`（别名 `update`）命令与参数定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L95-L109) | 95-109 |
| `upgrade` 命令执行流程 | [`packages/cli/src/commands/handlers/upgrade.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/upgrade.ts#L10-L50) | 10-50 |
| 更新服务核心（`methods`、`decodePolicy` 默认 `notify`、`OPENCODE_DISABLE_AUTOUPDATE`、Volta/mise 检测） | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L14-L206) | 14-206 |
| 启动后每 10 分钟定时检查与 `/update` 接入 | [`packages/cli/src/commands/handlers/default.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/default.ts#L80-L155) | 80-155 |
| TUI `/update` 斜杠命令与更新弹窗 | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1089-L1099)、[`packages/tui/src/component/dialog-update.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-update.tsx#L43-L143) | 1089-1099 / 43-143 |
| `update` 配置项 Schema（`"disable" \| "notify" \| "auto"`） | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L40-L42) | 40-42 |
| Desktop 桌面端自动检查、后台下载与 `installOnQuit` 偏好 | [`packages/gui-plugins/src/updater/main.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/updater/main.ts#L12-L108)、[`packages/gui-plugins/src/updater/machine.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/updater/machine.ts#L204-L222) | 12-108 / 204-222 |
| v1.19.6 1.x/2.x 通道隔离与 `opencode upgrade --major` 实现 | [`packages/opencode/src/cli/cmd/upgrade.ts`](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/cli/cmd/upgrade.ts#L7-L105)、[`packages/opencode/src/installation/index.ts`](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/installation/index.ts#L46-L220) | 7-105 / 46-220 |

</details>
