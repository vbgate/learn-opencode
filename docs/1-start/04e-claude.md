---
title: "连接 Claude：Claude Agent 原生接入与 API Key 指南"
subtitle: "连接 Claude（Claude Agent / Anthropic）"
course: OpenCode 中文实战课
stage: 第一阶段
lesson: "1.4e"
duration: 15 分钟
practice: 5 分钟
level: 新手
description: 学习在 OpenCode v2.5.1 中接入 Claude 模型：原生支持通过 Claude Agent 直接复用本地 Claude Code 登录态，同时保留官方 Anthropic API Key 配置与模型选择指南。
tags:
  - 模型
  - Claude
  - Claude Agent
  - Anthropic
  - API Key
prerequisite:
  - 1.2 安装
  - 1.3 网络配置
---

# 连接 Claude（Claude Agent / Anthropic）

Claude 在复杂代码生成、架构重构和长上下文理解上表现很稳。在 OpenCode v2.5.1 中，连接官方 Claude 有两条路径：

| 接入方式 | 适用人群 | 计费方式 | 需不需要配 API Key |
|---------|---------|---------|-------------------|
| **方式 1：Claude Agent（推荐，v2.2.3+ 原生支持）** | 已有 Claude Pro / Max 订阅（或已配好本地 Claude Code） | 复用 Claude Code 订阅额度 | ❌ 不需要，直接复用 `claude auth login` 登录态 |
| **方式 2：Anthropic API Key** | 按量付费、团队共享 API、或远程无本地 CLI 环境 | Anthropic Console 按 Token 计费 | ✅ 需要 `sk-ant-...` API Key |

在国内网络环境下，使用这两种官方方式通常都需要先完成 [1.3 网络配置](./03-network)，否则可能出现连接超时。如果你使用的是国内第三方中转站，可以直接看下一课 [1.4f 第三方中转（Claude Code 兼容）](./04f-claudecode-relay)。

---

## 学完你能做什么

- 用 **Claude Agent** 直接复用本地 Claude Code 登录态（无需 API Key、无需第三方中转）
- 了解 OpenCode v2.5.1 在 Claude 订阅额度耗尽时的准确行为与重置时间提示
- 用官方 **Anthropic API Key**（环境变量或 `/connect`）接入 Claude
- 看懂当前 Claude 5.5 / 4.6 系列模型的区别并完成首次对话

---

## 🎒 开始前的准备

::: warning 前置条件
根据你选的方式准备其中一项即可：

- **走方式 1（Claude Agent）**：本地已安装 [Claude Code](https://code.claude.com/docs/en/setup)（要求版本 `≥ 2.1.248`，建议保持最新），并拥有可用的 Claude 订阅或 Claude Code 账号
- **走方式 2（Anthropic API Key）**：在 [console.anthropic.com](https://console.anthropic.com) 注册账号并创建 API Key
- **网络环境**：终端能正常访问 Anthropic 服务（国内环境参考 [1.3 网络配置](./03-network)）
:::

---

## 方式 1：通过 Claude Agent 原生接入 Claude Code 登录态（推荐）

从 **OpenCode v2.2.3+** 开始，OpenCode 内置了 **Claude Agent** 提供商，可以直接调用你本机的 `claude` CLI 并复用它的登录态。

::: info 🤔 Claude Agent 的工作原理是什么？
你不需要把任何订阅 Token 复制进 OpenCode。登录态和凭据完全归本地 `claude` CLI 自己保管，OpenCode 只记录「你启用了 Claude Agent」并自动同步你账号下可用的模型列表与推理强度档位（`low` / `medium` / `high` / `xhigh` / `max`）。
:::

### 第 1 步：安装并更新 Claude Code

如果本机还没装 Claude Code，先按 [Claude Code 官方安装文档](https://code.claude.com/docs/en/setup) 完成安装；如果以前装过旧版本，建议先升级一下：

```bash
# 检查版本（OpenCode v2.5.1 要求 Claude Code >= 2.1.248）
claude --version

# 版本偏旧时执行升级
claude update
```

> 提示：Claude Code `2.1.248+` 才支持所需的提示词直传能力，`2.1.257+` 还会自动探测每个模型的精确上下文窗口大小。

### 第 2 步：在终端登录 Claude Code

在终端执行登录命令：

```bash
claude auth login
```

按提示在浏览器中登录你的 Claude 账号并完成授权。

### 第 3 步：在 OpenCode 中连接 Claude Agent

你有两种连接入口（任选其一）：

**在 OpenCode 界面里连接（推荐）**：

1. 启动 `opencode`，输入 `/connect`
2. 在 Popular 列表中选择 **Claude Agent**
3. 选择 **Claude Code login (claude auth login)** 并回车确认

**或者直接在终端命令行连接**：

```bash
opencode auth login claude-agent
```

**你应该看到**：连接成功后，OpenCode 会自动探测你本地 `claude` 账号下可用的模型列表并缓存下来（后续启动无需重复等待）。

### 第 4 步：选择模型并开始对话

在 OpenCode 里输入：

```text
/models
```

在 **Claude Agent** 分组下选择任意可用模型（前缀为 `claude-agent/...`），发送一句话验证：

```text
帮我写一个简单的 HTTP 服务器
```

::: tip v2.5.1 额度耗尽行为：直接提示重置时间，不傻等重试
如果你用 Claude Pro / Max 订阅跑重活时触发了 5 小时窗口或周额度上限，OpenCode v2.5.1 会把该错误识别为**类型化配额耗尽错误（`provider.quota`）**：

- **不会自动陷入无意义的重试循环**（因为订阅限额往往要等几小时甚至更久）
- **直接在错误提示里给出你的本地时区重置时间**（形如 `Resets at ...`）

看到重置时间提示后，直接按 `/models` 切到其他可用模型就能继续工作。
:::

::: details 进阶：多 Claude 账号目录自动轮换
如果你本地通过不同的 `CLAUDE_CONFIG_DIR` 目录登录了多个 Claude Code 账号，可以在 `~/.config/opencode/opencode.json` 中为 `claude-agent` 配置目录列表：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "claude-agent": {
      "settings": {
        "configDir": ["~/.claude-work", "~/.claude-personal"]
      }
    }
  }
}
```

当其中一个账号在尚未输出任何回复前触发订阅限额时，OpenCode 会自动切换到列表里的下一个账号目录重试。
:::

---

<AdInArticle />

## 方式 2：使用官方 Anthropic API Key

如果你使用按量付费（Pay-as-you-go）的 Anthropic API、团队共享 API 额度，或者运行在无法安装本地 `claude` CLI 的远程服务器上，使用官方 API Key 最稳妥。

### 第 1 步：获取 Anthropic API Key

1. 打开 [console.anthropic.com](https://console.anthropic.com) 并登录
2. 点击 **API Keys** → **Create Key**
3. 复制生成的 API Key（格式：`sk-ant-...`）

::: warning 安全提示
- API Key 只在创建时完整显示一次，请立即妥善保存
- 不要把 API Key 提交到 Git 仓库
- 建议在控制台设置月度消费上限并定期轮换 Key
:::

### 第 2 步：配置到 OpenCode（二选一）

#### 选项 A：使用环境变量

::: code-group

```bash [macOS/Linux（临时）]
export ANTHROPIC_API_KEY=sk-ant-api03-your-key-here
opencode
```

```bash [macOS/Linux（永久）]
# 添加到 ~/.zshrc（或 ~/.bashrc）
echo 'export ANTHROPIC_API_KEY=sk-ant-api03-your-key-here' >> ~/.zshrc
source ~/.zshrc
opencode
```

```powershell [Windows（临时）]
$env:ANTHROPIC_API_KEY="sk-ant-api03-your-key-here"
opencode
```

```powershell [Windows（永久）]
[System.Environment]::SetEnvironmentVariable("ANTHROPIC_API_KEY", "sk-ant-api03-your-key-here", "User")
```

:::

#### 选项 B：使用 `/connect` 或 `opencode auth login` 保存凭证

在 OpenCode 内输入 `/connect` → 选择 **Anthropic** → 粘贴 API Key；或者在终端运行：

```bash
opencode auth login anthropic
```

粘贴 API Key 并回车，看到 `Done` 即表示保存成功。

::: details 凭证存储在哪里？（OpenCode v2）
OpenCode v2 将通过 `/connect` 或 `opencode auth login` 保存的凭证写入本地 SQLite 数据库，而不是旧版 v1 的 `auth.json`。你可以用 `opencode debug paths db` 查看数据库路径，用 `opencode auth export` / `opencode auth import` 备份或迁移凭证。
:::

### 第 3 步：验证配置并查看可用模型

验证已连接的提供商：

```bash
opencode auth list
```

**你应该看到**类似按列展示的连接记录（也支持 `opencode auth list --format json`）：

```text
Claude Agent   Claude Code login (claude auth login)   stored
Anthropic      ANTHROPIC_API_KEY                       environment
```

查看当前所有可用模型 ID：

```bash
opencode models
```

**你应该看到**包含 `anthropic/...` 或 `claude-agent/...` 的模型列表。如果想查看每个模型的价格、上下文窗口和支持的多模态/推理能力，在 OpenCode 界面中输入 `/models` 即可实时查看详情。

---

## Claude 模型选择指南（基于 OpenCode v2.5.1 目录）

官方 `anthropic` 提供商在 OpenCode v2.5.1 中内置的主要活跃模型如下（全部支持推理与工具调用）：

| 模型名称 | 模型 ID（`anthropic/...`） | 上下文 / 最大输出 | 定位与适用场景 |
|---------|---------------------------|------------------|---------------|
| Claude Sonnet 5.5 | `claude-sonnet-5-5` | 1M / 128K | **日常主力推荐**：速度、代码质量与成本最均衡 |
| Claude Opus 5.5 | `claude-opus-5-5` | 1M / 128K | **重度复杂任务**：大型重构、系统架构设计与深度排查 |
| Claude Haiku 5.5 | `claude-haiku-5-5` | 1M / 128K | **极速低成本**：简单问答、快速改小文件、批量处理 |
| Claude Sonnet 4.6 | `claude-sonnet-4-6` | 1M / 128K | 稳定 4.x 系列主力，适合习惯 4.6 风格的团队 |
| Claude Opus 4.6 | `claude-opus-4-6` | 1M / 128K | 稳定 4.x 系列旗舰 |
| Claude Haiku 4.5 | `claude-haiku-4-5` | 200K / 64K | 4.x 系列轻量模型 |

::: tip 说明
- 早期教程常见的 `claude-3-5-sonnet`、`claude-3-7-sonnet`、`claude-opus-4-5` 等旧模型已退出 OpenCode v2.5.1 默认活跃列表。
- 如果你走 **Claude Agent** 方式，实际可见的模型 ID 由你本地 `claude` 账号权限动态探测生成，一切以 `/models` 列表为准。
:::

---

## 检查点 ✅

完成配置后，确认以下项目：

- [ ] 运行 `opencode auth list` 能看到 `Claude Agent` 或 `Anthropic`
- [ ] 在 OpenCode 中输入 `/models` 能看到对应 Claude 模型
- [ ] 发送一条消息能正常收到 Claude 的流式回复

---

## 踩坑提醒

### Claude Agent 提示 `Claude Code is not installed` 或版本过旧

- **原因**：本机未安装 `claude` CLI，未加入 `PATH`，或版本低于 `2.1.248`。
- **解决**：
  1. 在终端运行 `which claude`（Windows 用 `where claude`）确认可执行文件在 `PATH` 中
  2. 运行 `claude update` 升级到最新版本
  3. 重新在 OpenCode 中连接或运行 `/reload`

### Claude Agent 提示 `Claude Code is not logged in`

- **原因**：本地 Claude Code 尚未登录，或登录会话已失效。
- **解决**：在终端运行 `claude auth login` 重新完成授权即可，无需重新配置 OpenCode。

### 远程环境里找不到 Claude Agent

- **原因**：Claude Agent 需要启动本机的 `claude` 进程，因此 OpenCode 会在远程无本地进程环境下自动跳过它。
- **解决**：远程/容器环境请改用方式 2（`ANTHROPIC_API_KEY`）或 OpenCode Zen。

### API Key 报 `Authentication failed` / 网络超时

- **原因**：API Key 填错、余额不足，或网络无法直连 Anthropic。
- **解决**：
  1. 确认 Key 以 `sk-ant-` 开头且 Anthropic 控制台余额充足
  2. 国内网络请先按 [1.3 网络配置](./03-network) 配置好终端代理（`HTTP_PROXY` / `HTTPS_PROXY`）

---

## 本课小结

这节课你学会了两种接入官方 Claude 的方式：

1. **Claude Agent（v2.2.3+ 原生支持）**：安装 Claude Code → `claude auth login` → `/connect` 选 **Claude Agent**，零中转复用订阅，并在 v2.5.1 额度用尽时直接获知本地重置时间
2. **Anthropic API Key**：通过 `ANTHROPIC_API_KEY` 或 `opencode auth login anthropic` 接入按量付费 API
3. **验证与选型**：用 `opencode auth list`、`opencode models` 和 `/models` 检查连接与挑选主力模型

---

## 下一课预告

> 如果你手头只有国内第三方中转商的 `baseURL` 和 `API Key`，下一课学习 **[第三方中转（Claude Code 兼容）](./04f-claudecode-relay)**。
>
> 你会学到：
> - 如何在 `opencode.json` 中为第三方中转配置独立 provider
> - v2.5.1 原生配置键与旧版写法的兼容关系
> - 同时配置多个中转商并按需切换

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
|------|---------|------|
| Claude Agent 集成注册与 `claude-login` 认证方式 | [`packages/core/src/plugin/provider/claude-agent/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/integration.ts#L11-L62) | 11-62 |
| Claude Agent 提供商定义、模型缓存与变体映射 | [`packages/core/src/plugin/provider/claude-agent/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/provider.ts#L13-L178) | 13-178 |
| Claude Agent 本地环境检查与插件入口 | [`packages/core/src/plugin/provider/claude-agent/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/index.ts#L20-L70) | 20-70 |
| Claude Code 最低版本校验（`2.1.248`）与上下文探测（`2.1.257`） | [`packages/core/src/plugin/provider/claude-agent/claude/probe.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/claude/probe.ts#L21-L120) | 21-120 |
| 订阅额度耗尽解析与本地重置时间提示 | [`packages/core/src/plugin/provider/claude-agent/language-model/claude-agent-error.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/language-model/claude-agent-error.ts#L18-L58) | 18-58 |
| 配额耗尽转为 `QuotaExceededError`（不自动重试） | [`packages/core/src/plugin/provider/claude-agent/language-model/convert-claude-stream.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/language-model/convert-claude-stream.ts#L25-L37) | 25-37 |
| 多 `configDir` 账号限额自动轮换 | [`packages/core/src/plugin/provider/claude-agent/claude/accounts.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/claude/accounts.ts#L25-L67) | 25-67 |
| 内置 Anthropic 提供商驱动注册 | [`packages/core/src/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/provider.ts#L52-L53) | 52-53 |
| CLI `opencode auth list` 与 `opencode models` 实现 | [`packages/cli/src/commands/handlers/auth/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/list.ts#L19-L51) / [`models.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/models.ts#L10-L25) | 19-51, 10-25 |

**关键常量与配置**：
- `ClaudeProvider.ID` = `"claude-agent"`；认证方式 ID：`claude-login`
- `MINIMUM_VERSION = "2.1.248"`：Claude Code 最低兼容版本；`CONTEXT_DISCOVERY_VERSION = "2.1.257"`
- Anthropic 环境变量：`ANTHROPIC_API_KEY`（集成 ID：`anthropic`）

</details>
