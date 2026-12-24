---
title: "免费模型与 OpenCode Go：0 配置上手"
subtitle: "无需登录，开箱即用"
course: OpenCode 中文实战课
stage: 第一阶段
lesson: "1.4a"
duration: 8 分钟
practice: 3 分钟
level: 新手
description: 学习使用 OpenCode v2 内置免费模型，无需注册和 API Key 即可开始第一次对话，并了解通过 /connect 升级 OpenCode Go 与 OpenCode Zen 的完整流程。
tags:
  - 模型
  - 免费
  - OpenCode Go
  - OpenCode Zen
prerequisite:
  - 1.2 安装
---

# 免费模型与 OpenCode Go

> 适合：你想 **0 成本、0 配置** 先跑通 OpenCode 的第一次对话，再决定后续要不要升级 OpenCode Go 或接入国内模型。

::: tip ⚡ 10 秒直接跑起来（不用注册、不用填 Key）
1. 在项目目录打开终端，直接运行 `opencode`
2. 输入 `/models`，选带 `Free` 标识的模型（国内推荐优先试 `opencode/deepseek-v4.1-flash-free`）
3. 直接发第一句话开始写代码。**免费额度用完或写大项目卡限时**，一步对照切换：[DeepSeek / 智谱 / MiniMax 费用实测对比](./04k-model-comparison) · [智谱 GLM 编程套餐](./04c-zhipu) · [MiniMax M Plan](./04d-minimax) · [DeepSeek 按量接入](./04b-deepseek)
:::

安装 OpenCode 后，哪怕不注册账号、不填 API Key，它也会自动开启内置的免费模型通道（`opencode` 提供商，自动以匿名 `public` 模式加载 `$0` 免费模型），装完就能直接开聊。

---

## 在哪里查看当前可用的免费模型？

先输入 `/models`，以当前列表和额度提示为准。下表保留 `v2.5.1` 时的例子，免费池可能轮换。准备付费时，可用[同一道题对比三家模型的实际成本](./04k-model-comparison)。

OpenCode 未登录时会自动隐藏付费模型，只展示免费对话模型，并优先把稳定的默认免费模型排在前面，避免新模型上线打乱默认体验：

| 模型 ID | 显示名称 | 上下文 / 最大输出 | 特点 |
|---------|---------|------------------|------|
| `opencode/big-pickle` | Big Pickle | 200K / 32K | 默认首选之一，支持推理，开箱稳定 |
| `opencode/deepseek-v4.1-flash-free` | DeepSeek V4.1 Flash Free | 200K / 32K | 默认首选之一，支持推理，中文响应快 |
| `opencode/mimo-v2.6-flash-free` | MiMo-V2.6-Flash Free | 200K / 32K | 支持推理，轻量高速 |
| `opencode/hy4-flash-free` | Hy4 flash Free | 1M / 64K | 支持推理，超长上下文 |
| `opencode/nemotron-3.5-super-vl-free` | Nemotron 3.5 Super VL Free | 1M / 128K | 支持推理，长上下文与多模态 |
| `opencode/nemotron-3.5-lightning-free` | Nemotron 3.5 Lightning Free | 262K / 262K | 支持推理，输出上限高 |
| `opencode/flint-40b-free` | Flint 40B Free | 262K / 64K | 支持推理，轻快实用 |

此外，OpenCode 还会不定期轮换一批限时预览/测试模型（如 `*-alpha-free`、`subq-savant-1.4-free` 等）。

::: warning 旧版免费模型变动说明
如果你之前看过旧教程，下面这些早期免费模型在 OpenCode v2.5.1 中已经**下线归档或转为付费**，`/models` 默认不再推荐：

- `glm-4.7-free`、`glm-5-free`、`minimax-m2.1-free`、`minimax-m2.5-free`、`kimi-k2.5-free`：已标记为 `deprecated`（已下线）
- `minimax-m2.7-free`：已下线（`minimax-m2.7` 为付费模型）
- `gpt-5-nano`：已不再免费（已转为按量计费）

免费模型池会持续动态更新，实际可用列表一律以终端里 `/models` 的实时结果为准。
:::

::: tip 免费额度说明
内置免费模型带有每日/IP 级别的用量限额，适合新手体验和轻度日常使用。如果团队或企业环境需要关闭内置免费模型，可以设置环境变量 `OPENCODE_DISABLE_FREE_MODELS=true`。
:::

---

## 跟我做：3 步跑通免费对话

### 第 1 步：启动 OpenCode

在终端里进入任意项目目录并启动：

```bash
opencode
```

首次启动且未连接任何付费提供商时，OpenCode 会自动启用免费模型，无需任何配置。

> 国内网络如果出现加载超时，建议先完成 [1.3 网络配置](./03-network)。

---

<AdInArticle />

### 第 2 步：选择免费模型

在输入框中输入：

```text
/models
```

在免费模型列表里任选一个即可，新手推荐优先试试：

- `opencode/deepseek-v4.1-flash-free`（中文对话和写代码都很顺手）
- `opencode/big-pickle`（官方默认首选）

::: tip 如何快速识别免费模型？
在 `/models` 列表里，免费模型通常带有 `-free` 后缀，或价格栏直接显示 `Free`。
:::

---

### 第 3 步：发送第一句话

```text
你好，请简单介绍一下你自己
```

**你应该看到**：AI 在终端里流式输出回复。到这一步，你就已经跑通了「安装 → 选模型 → 对话」的完整闭环。

---

## 检查点 ✅

- [ ] 输入 `/models` 能看到带 `Free` 标识的内置免费模型
- [ ] 选择 `opencode/deepseek-v4.1-flash-free` 或 `opencode/big-pickle` 后，发送消息能正常收到回复

---

## 免费额度用完后怎么办？OpenCode Go 与 OpenCode Zen

当你把当天的免费额度用完时，OpenCode 会提示重置时间，并引导你通过 `/connect` 升级或切换模型。根据你的付费习惯和网络环境，有三条主流升级路线：

### 路线 1：OpenCode Go（海外 / 国际支付新手首选）

[OpenCode Go](https://opencode.ai/go) 是官方推出的低成本订阅（$10/月），把主流开源和高性价比模型打包进固定月费额度，覆盖 `glm-5.4`、`glm-5.3`、`minimax-m4`、`minimax-m3.1-flash`、`deepseek-v4-pro`、`deepseek-v4.1-flash`、`kimi-k3.1-pro`、`qwen4-max`、`qwen3.8-flash` 等热门编码模型。

**接入流程（v2.5.1 统一入口）**：

1. 在 OpenCode 界面输入 `/connect`（或在终端运行 `opencode auth login`）
2. 选择 **OpenCode**（OpenCode Go 直接复用你的 OpenCode 账号连接，无需单独再配一个 Go 连接）
3. 选择 **OpenCode account**，按提示在浏览器里完成设备码（Device Flow）OAuth 授权；如果你使用的是服务账号密钥，也可以选择 **API key (service account)**

::: tip 连接后的优先展示行为
完成 `/connect` 连接后，只要你的账号已开通 OpenCode Go，OpenCode 会在 `/models` 选择器里**自动把 OpenCode Go 分组排在最前面优先展示**（排在 OpenCode 按量付费和其他提供商之前），方便你直接选用订阅内的模型。随时可以用 `/usage` 查看 OpenCode Go 的当前剩余额度。
:::

### 路线 2：OpenCode Zen / OpenCode Console（按量用旗舰模型）

如果你还想按量调用 Claude、GPT、Gemini 等旗舰闭源模型，可以在 [OpenCode Zen](https://opencode.ai/zen) 充值余额。它同样通过 `/connect` → **OpenCode** 接入，不需要额外换一套配置，也能用 `/usage` 统一查看预算和重置时间。

### 路线 3：国内直连模型（免代理、人民币直付）

如果你在国内开发、不想折腾国际信用卡或代理，免费体验跑通后可以直接切到国内厂商官方 API / 订阅套餐：

- [1.4d 连接 MiniMax](./04d-minimax)（代码能力强、性价比高）
- [1.4c 连接智谱 GLM](./04c-zhipu)（国内直连稳定）
- [1.4b 连接 DeepSeek](./04b-deepseek)（按量极便宜）
- [1.4i 连接通义千问](./04i-alibaba)（阿里云生态）

---

## 常见问题

| 现象 | 原因 | 解决 |
|-----|------|------|
| `/models` 里看不到任何免费模型 | 网络不通、版本过旧，或设置了禁用环境变量 | 检查网络（必要时配 [1.3 网络配置](./03-network)），运行 `opencode upgrade` 更新，确认未设置 `OPENCODE_DISABLE_FREE_MODELS=true` |
| 提示 `Free usage limit reached` | 触发了当天的免费额度上限 | 按提示等待重置时间、换一个模型，或执行 `/connect` 接入 OpenCode Go / 其他提供商 |
| `/connect` 里找不到单独的 `OpenCode Go` 选项 | OpenCode v2.5.1 中 Go 统一通过 `OpenCode` 账号登录挂载 | 直接在 `/connect` 中选择 **OpenCode** 登录账号即可，登录成功后 `/models` 会自动优先展示 OpenCode Go |
| 免费模型响应偏慢 | 免费公共池高峰期负载较高 | 切换到 `deepseek-v4.1-flash-free` 等轻量模型，或接入自有账号/国产直连模型 |

---

## 下一步

- 回到 [1.4 连接模型总览](./04-connect) 选择适合你的主力模型路线
- 或直接进入 [2.1 界面与基础操作](../2-daily/01-interface) 开始学习日常使用

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
|------|---------|------|
| 未登录自动启用内置免费模型与过滤付费模型 | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/opencode.ts#L478-L504) | 478-504 |
| OpenCode 账号设备码 OAuth 与 API Key 认证方式 | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/opencode.ts#L104-L181) | 104-181 |
| 未登录默认首选免费模型排序（`PREFERRED_FREE`）与 `OPENCODE_DISABLE_FREE_MODELS` | [`packages/core/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model.ts#L275-L279) / [`#L400-L415`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model.ts#L400-L415) | 275-279, 400-415 |
| TUI `/models` 连接后优先展示 OpenCode Go | [`packages/tui/src/component/model-options.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/model-options.tsx#L17-L36) | 17-36 |
| App 端提供商与模型分组排序（OpenCode Go 置顶） | [`packages/app/src/providers/catalog/order.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/providers/catalog/order.ts#L1-L14) | 1-14 |
| `/connect` 与 `opencode auth login` 统一通过 OpenCode 连接 Go | [`packages/tui/src/component/dialog-integration.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-integration.tsx#L71-L81) | 71-81 |
| OpenCode Go 订阅引导提示与免费限额提示 | [`packages/tui/src/component/dialog-go-upsell.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-go-upsell.tsx#L155-L175) | 155-175 |

**关键常量与环境变量**：
- `OPENCODE_DISABLE_FREE_MODELS`：设为 `true` 或 `1` 时禁用 `opencode` / `opencode-go` 下的免费模型
- `OPENCODE_API_KEY`：OpenCode Console / Zen 的服务账号环境变量
- `PREFERRED_FREE`：未登录状态下的首选免费模型列表（优先 `big-pickle`、`deepseek-v4.1-flash-free`）

</details>
