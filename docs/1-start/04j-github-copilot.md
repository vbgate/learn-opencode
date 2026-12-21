---
title: "连接 GitHub Copilot：Auto 分级路由与 Token 接入指南"
subtitle: 复用已有订阅
course: OpenCode 中文实战课
stage: 第一阶段
lesson: "1.4j"
duration: 15 分钟
practice: 5 分钟
level: 新手
description: "学习在 OpenCode v2.6.4 中连接 GitHub Copilot：支持 OAuth 设备码与 COPILOT_GITHUB_TOKEN 免交互连接，详解 Copilot Auto 智能选模与三大分级变体、v2.6.4 图像模型生图，以及 GPT-6.2 缓存与超长请求自动恢复机制。"
tags:
  - 模型
  - GitHub
  - Copilot
  - OAuth
  - Auto
prerequisite:
  - 1.2 安装
---

# 连接 GitHub Copilot

> 预计时间：10-15 分钟

如果你**已有 GitHub Copilot 资格**（包括 Copilot Free、个人 Pro / Pro+、Business 或 GitHub Enterprise 席位），可以直接在 OpenCode 中复用它来调用 Claude、GPT、Gemini、Grok 等模型，无需单独购买各家 API。

在 OpenCode `v2.6.4` 中，连接 GitHub Copilot 有两条路径：

| 接入方式 | 适用场景 | 是否需要浏览器 | 说明 |
|---------|---------|---------------|------|
| **方式 1：`/connect` OAuth 设备码登录（推荐）** | 个人电脑日常开发、多账号切换、GitHub Enterprise | ✅ 需要 | 通过设备码授权，凭证保存在本地 SQLite 凭证库 |
| **方式 2：`COPILOT_GITHUB_TOKEN` 环境变量（v2.4.0+ 识别，v2.5.0+ 完整发现）** | CI/CD、远程容器、无头服务器或脚本自动化 | ❌ 不需要 | 导出环境变量后自动识别；v2.5.0 起还会像 OAuth 登录一样加载完整 Copilot 模型列表 |

如果你还没有开通 Copilot（哪怕是免费的 Copilot Free 也可先去 GitHub 开通），建议先开通或参考 [1.4 总览](./04-connect) 选择其他模型路线。

---

## 学完你能做什么

- 通过 `/connect`（OAuth 设备码）或 `COPILOT_GITHUB_TOKEN` 环境变量连接 GitHub Copilot
- 使用 **Copilot Auto** 智能路由模型，按需切换 `efficiency`、`balance`、`intelligence` 三大分级变体并享受 Auto 折扣
- 了解 OpenCode `v2.5.1` 起针对 Copilot 的多协议分流、GPT-6.2 Prompt Caching 与 HTTP 408 超长请求自动恢复机制（`v2.6.4` 仍然生效）
- 了解 `v2.6.4` 起 Copilot 图像模型可以给 `generate_image` 用：模型从哪来、怎么路由、为什么不出现在聊天模型列表里
- 完成连接验证并管理多个 Copilot 账号

---

## 🎒 开始前的准备

::: warning 前置条件
- [ ] 完成了 [1.2 安装](./02-install)，能运行 `opencode`
- [ ] 拥有已开通 Copilot 的 GitHub 账号（Copilot Free / Pro / Pro+ / Business / Enterprise 均可）
- [ ] 终端能正常访问 `github.com` 及 Copilot API 端点（国内网络受限时先看 [1.3 网络配置](./03-network)）
:::

---

## 方式 1：通过 `/connect` 完成 OAuth 设备码登录（推荐）

OpenCode 对 GitHub Copilot 移除了通用的手动 API Key 表单，交互式登录统一采用官方 OAuth 设备码（Device Flow）方式，同时支持公有云 `GitHub.com` 和企业版 `GitHub Enterprise`（数据驻留或自托管）。

### 第 1 步：确认你的 Copilot 状态

访问 GitHub Copilot 设置页面确认账号已开通：

https://github.com/settings/copilot

在 OpenCode `v2.6.4` 中，授权完成后会自动请求 `/copilot_internal/user` 检查账号的 `chat_enabled` 状态和专属 API 端点：

- 如果账号尚未开通 Copilot，OpenCode 会直接拦截登录并提示前往 `https://github.com/features/copilot/plans` 开通 Copilot Free，或联系组织管理员分配席位。
- 如果你从个人版升级为商业版/企业版，OpenCode 每次刷新都会重读账号最新的 API 端点，无需手动改地址。

---

### 第 2 步：启动连接并选择部署类型

启动 OpenCode：

```bash
opencode
```

在输入框中输入：

```text
/connect
```

在 Popular 列表中找到并选择 **GitHub Copilot**（也可以直接在终端运行 `opencode auth login github-copilot`）。

接下来 OpenCode 会让你选择 GitHub 部署类型（`Select GitHub deployment type`）：

- **GitHub.com**（Public）：绝大多数个人与组织用户选这一项
- **GitHub Enterprise**（Data residency or self-hosted）：企业独立域名或自托管实例选这一项，随后按提示输入企业域名或完整 URL（例如 `company.ghe.com` 或 `https://company.ghe.com`）

---

### 第 3 步：完成浏览器设备码授权

选好部署类型后，OpenCode 会向 GitHub 请求设备码并在界面上显示授权链接和验证码：

```text
https://github.com/login/device
Enter code: XXXX-XXXX
Waiting for authorization…
```

**操作步骤**：

1. 按 `c` 键一键复制设备码（OpenCode 会自动提取类似 `XXXX-XXXX` 的验证码到剪贴板）
2. 按 `Enter` 键（旧界面布局为 `o` 键）在默认浏览器中打开授权页面；如果终端无法拉起浏览器，手动复制链接打开即可
3. 在浏览器中粘贴设备码，点击「Authorize」完成授权

::: info 凭证存在哪里？
OpenCode v2 将 OAuth 凭证持久化保存在本地 SQLite 数据库（默认位于数据目录的 `opencode.db`，运行 `opencode debug paths` 可查看 `db` 路径），不再使用旧版 v1 的 `~/.local/share/opencode/auth.json`。你可以放心在 `/connect` 中管理多个 Copilot 账号并随时切换。
:::

**你应该看到**：浏览器点击确认后几秒内，OpenCode 弹出 `Connected GitHub Copilot` 成功提示，并自动拉取你账号下的实时模型列表。

---

## 方式 2：使用 `COPILOT_GITHUB_TOKEN` 环境变量连接（v2.4.0+ 识别，v2.5.0+ 完整发现）

如果你在 CI/CD 流水线、Docker 容器或远程服务器上运行 OpenCode，不方便走浏览器 OAuth 流程，可以直接通过环境变量接入。

::: info 🤔 为什么是 `COPILOT_GITHUB_TOKEN` 而不是 `GITHUB_TOKEN`？
很多开发环境和 GitHub Actions 都会默认注入 `GITHUB_TOKEN`，但那个 Token 通常只用于 Git 读写或 API 调用，并不具备 Copilot 访问权限。因此 OpenCode `v2.6.4` 刻意不读取通用的 `GITHUB_TOKEN`，而是与 GitHub Copilot CLI 保持一致，只认专属环境变量 `COPILOT_GITHUB_TOKEN`。
:::

在终端中导出环境变量（或写入 `~/.zshrc` / `~/.bashrc`）：

```bash
export COPILOT_GITHUB_TOKEN="你的 Copilot Token"
```

这个环境变量从 **OpenCode v2.4.0** 起就被注册为 Copilot 的连接方式，但直到 v2.4.6，账号发现流程仍只对 OAuth 登录生效。从 **OpenCode v2.5.0** 开始，使用 `COPILOT_GITHUB_TOKEN` 连接时，OpenCode 才会像 OAuth 登录一样完整执行账号发现流程：

1. 自动携带该 Token 查询 `/copilot_internal/user`，解析你当前套餐对应的 API 端点
2. 自动拉取账号实时可用的完整 `/models` 模型列表（v2.4.x 只用内置目录，不会拉取你账号的实时列表）
3. 自动同步 `/meta` 里的 Copilot Auto 分级变体配置

你可以用下面命令验证环境变量是否已被识别：

```bash
opencode auth list
```

**你应该看到**：输出列表中包含 `GitHub Copilot`，来源列显示 `COPILOT_GITHUB_TOKEN`，类型为 `environment`。

---

## 选择模型与 Copilot Auto 三大分级变体（v2.2.7 / v2.5.0）

连接成功后，在 OpenCode 中输入：

```text
/models
```

OpenCode 会结合你账号实时返回的 `/models` 接口动态生成模型列表（不同订阅等级、组织策略与地区可见的模型不同）。当前 `v2.6.4` 内置目录（33 个聊天模型）覆盖了主流多厂商模型家族，例如：

| 模型家族 | 常见示例（以你账号 `/models` 实时返回为准） | 底层自动路由协议 |
|---------|------------------------------------------|----------------|
| **Copilot Auto** | `Auto`（模型 ID：`github-copilot/auto`） | 由 `/auto` 路由器动态分派 |
| **Claude 系列** | `claude-sonnet-5.5`、`claude-opus-5.5`、`claude-sonnet-4.6`、`claude-haiku-4.5` | `/v1/messages`（Anthropic 协议） |
| **GPT 系列** | `gpt-6.2-sol`、`gpt-6.2-astra`、`gpt-6-luna`、`gpt-5.3-codex` | `/responses`（OpenAI Responses 协议） |
| **Gemini / 其他** | `gemini-4-hydrogen`、`gemini-3.8-flash`、`grok-4.7`、`kimi-k3`、`mai-code-2` | `/chat/completions` 或 `/responses` |

::: tip 两个省心的默认优化
1. **自动隐藏冲突别名**：`gpt-5-chat-latest` 仅限 Chat 接口，会与 Copilot 的 GPT-5 Responses 路由冲突，OpenCode `v2.6.4` 会自动在 Copilot 目录下将其隐藏。
2. **会话标题免费生成**：当你未单独给 `title` Agent 指定模型时，OpenCode 会自动调用 Copilot 免费的 `gpt-4o-mini` 工具路径生成会话标题，不消耗高级模型配额。
:::

<AdInArticle />

### 使用 Copilot Auto 与三大分级变体

::: info 🤔 什么是 Copilot Auto？
**Auto**（`github-copilot/auto`）是 OpenCode v2.2.7 引入、v2.5.0 增强的虚拟路由模型。只要你账号的 `/models` 列表中存在支持 Auto 池的模型（标记了 `auto: true` 或 `billing.auto_discount`），模型选择器里就会自动出现 **Auto**。

选中 **Auto** 后，OpenCode 会把当前对话消息（以及是否包含图片）提交给 Copilot 路由接口 `POST <baseURL>/auto`，由服务端为本会话挑选底层模型并返回专属的 `Copilot-Session-Token` 请求头，让你直接享受 **Copilot Auto 折扣**。模型选择器只显示账号 `/models` 标记了 `model_picker_enabled: true` 的模型（策略为 `disabled` 的会被直接过滤），所以不同套餐能选到的模型不一样；如果你的账号可选项很少（例如部分 Copilot Free 账号），`Auto` 往往就是开箱即用的入口。
:::

从 **OpenCode v2.5.0** 起，选中 `Auto` 后会进一步弹出变体选择器（`Select variant`），你可以按任务难度在默认模式和**三大分级变体**之间切换：

| 变体 ID（源码精确名） | 说明 | 适用场景 | CLI / 配置写法 |
|---------------------|------|---------|---------------|
| `Default`（不传 `tier`） | 交给 Copilot 路由器默认自动选模 | 日常混合问答与开发 | `github-copilot/auto` |
| `efficiency` | 效率优先档位 | 简单问答、快速改小段代码、节省额度 | `github-copilot/auto#efficiency` |
| `balance` | 均衡档位 | 日常功能开发、代码审查、性价比均衡 | `github-copilot/auto#balance` |
| `intelligence` | 智能优先档位 | 复杂架构设计、疑难 Bug 排查、长链路推理 | `github-copilot/auto#intelligence` |

#### Auto 的路由粘性与精确回退逻辑

了解以下机制，可以避免你在切换档位或遇到服务波动时产生困惑：

1. **会话内固定模型，4 种情况才会重新路由**：
   路由器选定底层模型后，本会话会复用同一模型与 `Copilot-Session-Token`（直到 Token 过期前 5 分钟）。只有出现以下 4 种情况之一才会重新请求 `/auto`：
   - 会话 Token 临近过期（提前 5 分钟刷新）
   - 会话执行了上下文压缩（压缩请求本身继续用旧 Token，压缩完成后下一条消息重新路由）
   - 你主动切换了 Auto 分级变体（例如从 `efficiency` 切到 `intelligence`）
   - 你切换了当前激活的 GitHub Copilot 登录账号
2. **档位列表发现与旧部署兼容**：
   OpenCode 会请求 `GET <baseURL>/meta` 读取你账号实际启用的 `auto.tiers`。如果服务端部署较旧、`/meta` 返回 `404` / `405`，或 `/meta` 尚未加载完成，OpenCode 会回退展示标准三档 `["efficiency", "balance", "intelligence"]`。如果 `/meta` 明确显示某个档位在当前账号未启用，强行指定会直接提示 `Copilot Auto tier '<tier>' is not enabled for this account`。
3. **路由失败时的回退规则（显式档位 vs 默认模式不同）**：
   - 如果当前会话已有未过期、且档位与账号都没变的上一次路由缓存，优先沿用旧路由和旧 Token，并在下一条请求再重试 `/auto`。
   - 如果没有可用缓存，且你**显式指定了某个档位**（如 `efficiency` / `balance` / `intelligence`），路由失败时 OpenCode **不会静默降级**到其他模型，而是直接报错，防止在不知情的情况下用错档位额度：路由请求失败或超时，提示 `Copilot Auto could not select tier '<tier>'`；路由器选中的模型不在你账号的可用列表里，提示 `Copilot Auto tier '<tier>' selected an unavailable model`。
   - 如果没有可用缓存，且使用的是 **`Default`（未指定档位）**，OpenCode 会自动回退到模型池中首个标记了 `is_chat_fallback` 的模型；若没有，再回退到首个带 `billing.auto_discount` 的模型（5 分钟后重试路由）。

---

## v2.5.1 底层增强：GPT-6.2 缓存与超长请求自动恢复

从 OpenCode `v2.5.1` 起（`v2.6.4` 仍然如此），使用 GitHub Copilot 跑长会话和最新 GPT 模型时，以下三项底层改进会自动生效，无需手动配置：

1. **GPT-6.2 Prompt Caching 命中保障**：
   在 Open Responses 协议（`/responses`）中，OpenCode 会把系统提示词放在 `input` 数组首位作为 `role: "developer"` 消息发送，而不是顶层 `instructions` 字段，因为 GPT-6.2 系列模型不会缓存顶层 `instructions`。
2. **中途切换推理强度不破 Prompt Cache**：
   同步 Copilot 远端模型时，OpenCode 会保留内置目录的 `compatibility` 标记。对于声明支持 `capabilities.reasoning.updates` 的 Copilot GPT 模型（如 `gpt-6.2-sol`、`gpt-6-luna`），当你在对话中途调整思考深度（参考 [5.21 思考深度调节](/5-advanced/21-thinking-depth)）时，OpenCode 会冻结初始 `reasoning.effort` 并在消息流中插入 `configuration_update` 条目，避免整段历史缓存失效重算。
3. **Copilot 408 超长请求自动恢复与 PDF 能力校准**：
   - 当会话附带过多截图或上下文过大时，Copilot 网关可能返回 **HTTP 408** 及错误码 `user_request_timeout`（提示 `use a smaller request size`）。OpenCode v2.5.0+ 会将其精准归类为 `payload-too-large`（普通网络 408 仍按瞬时错误重试），在模型未开始输出前**先自动裁剪较早的内联媒体附件并重试**；若依然超出限制，再**自动触发上下文压缩并重试**（原理见 [5.20 上下文压缩](/5-advanced/20-compaction)）。
   - 对于仅走 `/chat/completions` 的模型（如 Gemini 系列），OpenCode v2.5.0+ 不再错误宣告 PDF 输入能力，只有走 `/v1/messages`（Claude）和 `/responses`（GPT-5/6 等）的 Copilot 模型才发送 PDF，避免网关直接报错拒绝。

---

## 用 Copilot 的图像模型生图（`v2.6.4` 新增）

`v2.6.4` 起，GitHub Copilot 账号里的图像模型也能接到 OpenCode 原生的 `generate_image` 工具上（文生图；模型自己声明了编辑接口时还能图生图）。规则都写在 Copilot 插件和 `github-copilot/models.ts` 里：

| 问题 | `v2.6.4` 的规则 |
| --- | --- |
| 哪些模型算图像模型 | 账号 `/models` 实时返回里 `capabilities.type` 为 `image`、`policy.state` 不是 `disabled`、并且 `supported_endpoints` 含 `/v1/images/generations` |
| 有没有内置的图像模型 | 没有。`v2.6.4` 内置目录里 `github-copilot` 的 33 个模型全部是 `chat` 类型，图像模型只来自你账号的实时列表 |
| 能不能图生图 | `supported_endpoints` 同时含 `/v1/images/edits` 的模型才声明图片输入（`input: ["text", "image"]`），才能传参考图；否则只有 `["text"]` |
| 请求走哪条线 | `images` 路由：包为 `@opencode/ai/providers/openai-compatible/images`，`baseURL` 是 `<根地址>/v1`（Copilot 把 Images 接口挂在 `/v1` 下，`/responses`、`/chat/completions` 则在根路径） |
| 请求头 | 图像模型直接带上 `User-Agent` 与 `X-GitHub-Api-Version`，因为 `generate_image` 在会话之外运行、不经过 `http.request` 钩子；Bearer Token 由模型解析器补上 |
| 会不会出现在聊天选择器 | 不会。图像模型被构造成 `type: "image"`，模型服务按类型隔离非聊天模型；Auto 的路由池（`filter(isChat)`）和免费标题模型的挑选也都只认聊天模型 |

怎么用：在对话里直接说「用 Copilot 画一张 16:9 的…」，或者在 `opencode.json` 里把它固定成默认生图模型：

```json
{
  "experimental": {
    "image_generate": {
      "model": "github-copilot/<你的图像模型 ID>"
    }
  }
}
```

图像模型不会出现在聊天用的 `/models` 列表里。想确认账号有没有、模型 ID 是什么，可以让 AI「列出可用的生图模型」（它用 `models` 工具按 `type: "image"` 查），或者调用 `GET /api/model?types=image`。完整的生图参数（参考图、宽高比、分辨率、后台任务进度）见 [2.1d 多模态对话与交互式发布](/2-daily/01d-images)。

---

## 发送第一句话（验证成功）

在 `/models` 中选好 `Auto`（或任意具体模型），回到输入框发送：

```text
你好，请介绍一下你自己
```

**你应该看到**：模型正常流式输出回复，顶部状态栏显示你当前选中的 Copilot 模型（如果选的是 `Auto` 变体，也会显示对应变体档位）。

---

## 检查点 ✅

- [ ] `opencode auth list` 或 `/connect` 中能看到 `GitHub Copilot` 已连接（`stored` 或 `environment`）
- [ ] `/models` 里能看到账号实时同步的 Copilot 模型（以及支持的 `Auto` 与分级变体）
- [ ] 知道账号里的 Copilot 图像模型可以直接给 `generate_image` 用，并且不会出现在聊天用的 `/models` 列表里
- [ ] 发送第一句话能正常收到 AI 回复，没有报错

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
|-----|------|------|
| 提示 `not signed up for GitHub Copilot` 或 `does not have GitHub Copilot access` | 账号未开通 Copilot 或组织未分配席位 | 访问 `https://github.com/features/copilot/plans` 开通 Copilot Free/付费版，或联系组织管理员分配席位后重连 |
| 配置了 `GITHUB_TOKEN` 但 Copilot 仍未连接 | OpenCode 刻意不读取通用 `GITHUB_TOKEN` | 改用专属环境变量 `COPILOT_GITHUB_TOKEN`，再用 `opencode auth list` 确认 |
| 提示 `Copilot Auto tier '...' is not enabled for this account` | 当前套餐或组织策略未启用该 Auto 档位 | 在 `/models` 重新选择 `Auto`，改选 `Default` 或账号实际已启用的档位 |
| 指定某 Auto 档位时报 `Copilot Auto could not select tier '...'` 或 `Copilot Auto tier '...' selected an unavailable model` | 前者是 `/auto` 路由请求失败或超时，后者是路由器选中的模型不在当前账号的可用模型里；显式档位都不会静默降级 | 稍后重试、切换为 `Default`，或直接指定具体模型（如 `claude-sonnet-5.5` / `gpt-6.2-sol`） |
| `/models` 中找不到某个高级模型 | 订阅等级不够，或组织后台禁用了该模型策略 | 在 GitHub Copilot 设置中检查模型策略，或升级订阅 / 改用 `Auto` |
| 已登录 Copilot，AI 却说没有可用的生图模型 | 账号 `/models` 里没有图像模型，或该模型的策略被禁用；内置目录也不带 Copilot 图像模型 | 让 AI「列出可用的生图模型」（按 `type: "image"` 查），或调 `GET /api/model?types=image` 确认 |
| 想用参考图改图，AI 却说模型不接受输入图片 | 该图像模型的 `supported_endpoints` 不含 `/v1/images/edits`，只声明了文本输入 | 换成声明了编辑接口的模型，或只做文生图 |
| GitHub Enterprise 连接失败 | 企业版选成了 `GitHub.com`，或域名填写有误 | 重新运行 `/connect`，选择 `GitHub Enterprise` 并填写正确域名（如 `company.ghe.com`） |
| 授权页面显示设备码无效 | 设备码超过有效期 | 重新执行 `/connect` 或 `opencode auth login github-copilot` 获取新设备码并及时授权 |

---

## 多账号管理与重新授权

如果 Token 失效、需要切换个人/公司两个 Copilot 账号，或者要彻底登出，可以用以下方式管理：

**方式一：TUI 内管理（支持多账号）**

输入 `/connect` 并选择 **GitHub Copilot**，已连接时会进入账号管理界面：

- 选择 **Add account**：追加登录另一个 Copilot 账号（例如同时挂一个 GitHub.com 和一个 GitHub Enterprise）
- 选中已有账号回车：切换当前激活的账号
- 使用底部快捷键重命名（`rename`）或移除账号（`remove account`）

**方式二：终端命令行**

```bash
# 重新登录或追加账号
opencode auth login github-copilot

# 查看当前已连接的所有集成与环境变量来源
opencode auth list

# 登出并移除已保存的 Copilot 凭证
opencode auth logout github-copilot
```

---

## 下一步

- 回到 [1.4 总览](./04-connect) 选择下一条路线，或进入 [2.1 界面与基础操作](../2-daily/01-interface)

::: tip 遇到问题？
配置过程中卡住了？[加入社群](/community)，和 2000+ 同路人一起交流，实时答疑。
:::

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.6.4`（commit `a448ad5c1c124f63b3395a2099a9f19269282247`）

| 功能 | 文件路径 | 行号 |
|------|---------|------|
| OAuth 设备码登录流程（`GitHub.com` / `GitHub Enterprise`）与 `/copilot_internal/user` 校验 | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L59-L166) / [`#L546-L561`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L546-L561) | 59-166, 546-561 |
| 移除通用 `key` 方式、注册 `COPILOT_GITHUB_TOKEN` 环境变量与 `copilotToken()` 识别 | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L296-L305) / [`#L563-L567`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L563-L567) | 296-305, 563-567 |
| 账号端点、实时 `/models` 与 `/meta` 分级列表动态刷新（OAuth 登录与 env Token 连接共用同一流程） | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L184-L294) / [`credential-settings.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/credential-settings.ts#L8-L20) | 184-294, 8-20 |
| Auto 路由（`POST /auto`）、`Copilot-Session-Token`、重路由条件与精确回退逻辑 | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L367-L480) | 367-480 |
| 隐藏 `gpt-5-chat-latest` 与免费 `gpt-4o-mini` 会话标题工具调用 | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L358-L366) / [`#L484-L508`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L484-L508) / [`#L597-L599`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L597-L599) | 358-366, 484-508, 597-599 |
| `standardTiers`（`efficiency`/`balance`/`intelligence`）、`/meta` 发现与 `autoModel()` 构造 | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L67-L98) / [`#L173-L197`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L173-L197) | 67-98, 173-197 |
| 可用模型过滤（`policy` 为 `disabled` 直接剔除；图像模型与聊天模型分别判定）与选择器可见性（`model_picker_enabled`） | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L199-L216) / [`#L305`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L305) | 199-216, 305 |
| Auto 变体选择器（选中带变体的模型后自动弹出 `Select variant`，`Default` 项清空变体）与 `provider/model#variant` 引用解析 | [`dialog-model.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/dialog-model.tsx#L44-L57) / [`dialog-variant.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/dialog-variant.tsx#L12-L41) / [`packages/schema/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/model.ts#L32-L40) | 44-57, 12-41, 32-40 |
| 多协议分流（`/v1/messages`、`/responses`、`/chat/completions`，`v2.6.4` 新增 `images`）、保留 `compatibility` 与 Chat 禁 PDF | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L222-L339) | 222-339 |
| `v2.6.4` 图像模型判定 `usableImage()`（类型 `image`、含 `/v1/images/generations`、策略未禁用）与 `isChat()` | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L118-L120) / [`#L199-L206`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L199-L206) | 118-120, 199-206 |
| 图像模型构造：`type: "image"`、按 `/v1/images/edits` 声明图片输入、`enabled: true` 但不进聊天选择器 | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L256-L276) | 256-276 |
| `Endpoint` 新增 `images`、`PACKAGES.images` 与 `routeFor()` 给 Images / Messages 加 `/v1` 前缀 | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L314-L332) | 314-332 |
| 插件侧：图像模型合并 `imageHeaders`（`User-Agent`、`X-GitHub-Api-Version`），无实时列表时按 models.dev 类型回退 `images` 路由 | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L311-L323) / [`#L332-L350`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L332-L350) | 311-323, 332-350 |
| Auto 路由结果校验与回退池、标题模型候选都用 `isChat` 过滤 | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L419) / [`#L438-L440`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L438-L440) / [`#L494-L497`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L494-L497) | 419, 438-440, 494-497 |
| `v2.6.4` 更新日志：GitHub Copilot 图像模型支持 | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L29) | 29 |
| GPT-6.2 Prompt Caching（`role: "developer"`）与中途切换推理强度保缓存（冻结顶层 effort 并插入 `configuration_update`） | [`packages/ai/src/protocols/open-responses.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/protocols/open-responses.ts#L858-L869) / [`#L701`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/protocols/open-responses.ts#L701) / [`#L933-L947`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/protocols/open-responses.ts#L933-L947) / [`#L1713`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/protocols/open-responses.ts#L1713) / [`effort-updates.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/effort-updates.ts#L21-L26) | 858-869, 701, 933-947, 1713, 21-26 |
| `capabilities.reasoning.updates` 的来源：内置目录按 API 声明 `effort_updates`，经 `compatibility.supportsEffortUpdates` 映射为模型能力 | [`packages/core/src/models-dev.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/models-dev.ts#L490-L493) / [`model-resolver.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/model-resolver.ts#L325-L330) | 490-493, 325-330 |
| Copilot HTTP 408 `user_request_timeout` 分类为 `PayloadTooLarge`；普通 408 归为可重试的 `AIError.Provider`（`problem: "internal"`） | [`packages/ai/src/provider-error.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/provider-error.ts#L62-L63) / [`#L274-L279`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/provider-error.ts#L274-L279) / [`#L319-L330`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/provider-error.ts#L319-L330) / [`packages/ai/src/schema/errors.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/schema/errors.ts#L82-L89) / [`#L145-L155`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/schema/errors.ts#L145-L155) | 62-63, 274-279, 319-330, 82-89, 145-155 |
| `payload-too-large` 自动裁剪内联媒体并回退上下文压缩重试 | [`packages/core/src/session/runner/step.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/runner/step.ts#L253-L282) | 253-282 |
| SQLite 凭证库管理、数据库路径与 `/connect` TUI 设备码/多账号交互 | [`packages/core/src/credential.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/credential.ts#L36-L81) / [`database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/database-path.ts#L4-L13) / [`debug/paths.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) / [`dialog-integration.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/dialog-integration.tsx#L206-L356) / [`#L77`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/dialog-integration.tsx#L77) / [`#L798-L828`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/dialog-integration.tsx#L798-L828) / [`#L889`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/dialog-integration.tsx#L889) / [`#L1450`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/dialog-integration.tsx#L1450) | 36-81, 4-13, 8-23, 206-356, 77, 798-828, 889, 1450 |
| CLI `opencode auth list / login / logout` 命令定义、Copilot 归入 `Popular` 分组、`auth list` 的「集成 / 来源 / 类型」三列输出 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/commands.ts#L189-L218) / [`handlers/auth/login.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/handlers/auth/login.ts#L21-L30) / [`handlers/auth/list.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/handlers/auth/list.ts#L36-L50) | 189-218, 21-30, 36-50 |
| 内置 models.dev 目录里的 `github-copilot` 条目（名称、`env: ["COPILOT_GITHUB_TOKEN"]`、33 个模型全部是聊天模型及各自走的 API） | [`packages/core/src/models-dev/snapshot.txt`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/models-dev/snapshot.txt#L1) | 1（单行 JSON） |

**关键常量与函数**：
- `standardTiers = ["efficiency", "balance", "intelligence"]`：Copilot Auto 标准三级变体 ID（`/meta` 返回 404/405 或未就绪时的回退列表）
- `CopilotModels.auto` = `"auto"`：虚拟路由模型 ID（完整引用 `github-copilot/auto` 或 `github-copilot/auto#<tier>`）
- `COPILOT_GITHUB_TOKEN`：唯一识别的 Copilot 专属环境变量（不读取通用 `GITHUB_TOKEN`）
- `utilityTitleModels = ["gpt-4o-mini"]`：Copilot 免费会话标题工具模型
- `OAUTH_CODE = /[A-Z0-9]{4}-[A-Z0-9]{4,5}/`：TUI 从授权说明里提取设备码的正则，按 `c` 复制的就是这段验证码
- `copilotEntitlementError()` / `copilotToken()` / `routeFor()`：订阅资格校验、凭证解析（OAuth 取 `refresh`，env Token 以 `key` 形式到达）与协议路由核心函数
- `usableImage()` / `usableChat()` / `isChat()`：`v2.6.4` 把账号 `/models` 里的图像模型与聊天模型分开判定；`isChat()` 即 `capabilities.type !== "image"`，Auto 路由与标题生成只认它过滤后的聊天模型

**版本归属（按相邻 tag 对比核实）**：
- Auto 路由（`POST /auto`、`Copilot-Session-Token`、`auto_discount` 模型池）：v2.2.7 起出现，v2.2.6 尚无
- `COPILOT_GITHUB_TOKEN` 连接方式：v2.4.0 起注册；v2.4.0 ~ v2.4.6 账号发现仅对 OAuth 生效，v2.5.0 起随 `copilotToken()` 引入而走完整发现
- Auto 分级档位（`standardTiers`、`loadTiers` 读取 `/meta`）、408 `user_request_timeout` 分类、Chat 路由禁 PDF：v2.5.0 起出现，v2.4.2 尚无
- Copilot 图像模型（`usableImage()`、`images` 路由、`isChat` 过滤）：v2.6.4 起出现，v2.6.3 的 `models.ts` 里尚无 `usableImage`

</details>