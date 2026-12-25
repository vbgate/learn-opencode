---
title: "OpenCode 接入 OpenAI：ChatGPT 订阅、Codex 设备码、API Key 与 Persistent 变体"
subtitle: "v2.6.7 原生 WebSocket 传输、设备码远程登录与最新模型实操"
course: OpenCode 中文实战课
stage: 第一阶段
lesson: "1.4h"
duration: 10 分钟
practice: 5 分钟
level: 新手
description: "手把手教你通过 ChatGPT 订阅（浏览器 OAuth / 远程 SSH 设备码）或 OPENAI_API_KEY 在 OpenCode v2 中接入 OpenAI 最新模型（gpt-6.3-astra、gpt-6.2-sol、gpt-6.1-terra 等），并掌握 Persistent 持久化变体与代理排障。"
tags:
  - 模型
  - OpenAI
  - ChatGPT
  - Codex
  - Responses API
prerequisite:
  - 1.2 安装
  - 1.3 网络配置
---

# 连接 OpenAI（ChatGPT 订阅 / API Key）

> 💡 **一句话总结**：在 OpenCode v2 中，你可以用 **ChatGPT Plus / Pro 订阅**（支持本机浏览器 OAuth 和远程服务器设备码两种登录）或 **OpenAI API Key** 接入最新 `gpt-6.x` 系列模型，默认走 WebSocket 传输，并可在长任务里开启 `Persistent` 变体。

::: warning 国内用户网络前置
访问 OpenAI 认证与 API 端点（`auth.openai.com`、`chatgpt.com`、`api.openai.com`）需要稳定代理，请先完成 [1.3 网络配置](./03-network)。

如果不想折腾海外网络，国内直连推荐优先看 [智谱 GLM](./04c-zhipu)、[MiniMax](./04d-minimax)、[DeepSeek](./04b-deepseek) 或 [阿里云百炼 / 通义千问](./04i-alibaba)。
:::

---

## 学完你能做什么

- 根据环境选对 OpenAI 登录方式：本机浏览器 OAuth、SSH 远程设备码（Device Code）或 `OPENAI_API_KEY`
- 分清 ChatGPT 订阅账号与 API Key 各自可见的模型清单与配额机制
- 在复杂长任务中开启 `v2.6.7` 支持的 **`Persistent` 变体**，避免模型中途提前收尾
- 排查本地 OAuth 回调端口（`1455` / `1457`）占用、代理超时和自定义 `baseURL` 兼容性问题

---

## 三种接入方式对比

| 接入方式 | 适合谁 | 走哪条后端 | 关键差异 |
| --- | --- | --- | --- |
| **ChatGPT 订阅（浏览器登录）** | 本机开发、已有 ChatGPT Plus / Pro | `https://chatgpt.com/backend-api/codex`（自动启用 `zstd` 压缩与 `remote_compaction_v2`） | 用订阅额度，不另扣 API 余额；只开放 Codex 订阅白名单模型，本地费用统计记为 `$0` |
| **ChatGPT 订阅（设备码登录）** | SSH 远端机、容器、无桌面 Linux | 同上，授权地址 `https://auth.openai.com/codex/device` | 无需在远端开浏览器，终端显示设备码后在任意手机/电脑浏览器输入即可完成授权 |
| **OpenAI API Key** | 需完整 75 个 API 模型或按量计费 | `https://api.openai.com`（支持自配 `baseURL`） | 开放完整 OpenAI API 目录（含老版本与企业自定义端点），按 Token 实耗计费 |

---

## 方式一：ChatGPT 订阅登录（本机 & SSH 远程）

### 🎒 开始前的准备

- [ ] 已安装 OpenCode v2（能运行 `opencode --version`）
- [ ] 已配好可用代理（参考 [1.3 网络配置](./03-network)）
- [ ] 拥有有效 ChatGPT 订阅账号

### 本机浏览器 OAuth 登录

1. 启动 OpenCode 并输入 `/connect`，选择 **OpenAI**。
2. 选择浏览器登录项（源码对应 `Codex browser (legacy)` / ChatGPT OAuth 入口）。
3. OpenCode 会在本机启动临时回调监听（默认端口 **`1455`**，若被占用会自动回退到 **`1457`**），并在浏览器打开 OpenAI 授权页。
4. 登录 ChatGPT 并点击同意，浏览器提示授权成功后自动回到终端。

### SSH / 远端服务器设备码登录（无浏览器必看）

如果你在远程 Linux 服务器、Docker 容器或云服务器里跑 OpenCode，无法打开本机 `localhost:1455` 回调，直接在 `/connect` → **OpenAI** 里选择 **`Codex device code (legacy)`**：

1. 终端会给出授权网址 `https://auth.openai.com/codex/device` 和一组一次性设备码（`Enter code: XXXX-XXXX`）。
2. 在你本地电脑或手机的浏览器打开该链接、登录 ChatGPT 并输入设备码。
3. 终端自动轮询完成换票并保存凭据到 SQLite，之后自动续期。

---

## 方式二：API Key 按量接入

没有 ChatGPT 订阅，或需要调用完整 API 模型 / 团队统一中转网关时，使用 API Key：

1. 前往 [OpenAI Platform API Keys](https://platform.openai.com/api-keys) 创建新密钥并立刻复制保存（只展示一次），同时在 [Billing](https://platform.openai.com/settings/organization/billing) 确保账户有余额。
2. 在 OpenCode 里执行 `/connect` → **OpenAI** → 输入 API Key；或直接通过环境变量注入：

```bash
export OPENAI_API_KEY="sk-xxxxxxxxxxxxxxxxxxxxxxxx"
opencode
```

---

<AdInArticle />

## 模型选择指南（核对 OpenCode `v2.6.7` 目录）

连接成功后运行 `/models`（如刚开通新权限未刷新，可在终端跑一次 `opencode reload`）。OpenCode `v2.6.7` 内置目录与 Codex 订阅列表包含以下主力模型（均支持 **1.05M 上下文 / 128K 输出** 与多档推理强度 `low`–`max`）：

| 模型 ID | 订阅可用 | 推理档位 | 适用场景 |
| --- | :---: | --- | --- |
| `openai/gpt-6.3-astra` | ✅ | `low` ～ `max` + **`persistent`** | 当前旗舰主力，复杂架构设计、长链路工程任务与深度调试 |
| `openai/gpt-6.2-sol` | ✅ | `low` ～ `max` | 综合编码与日常主力，速度与质量均衡 |
| `openai/gpt-6.2-astra` | ✅ | `low` ～ `max` | 复杂推理与多文件重构 |
| `openai/gpt-6.1-terra` | ✅ | `none` / `low` ～ `max` | 高吞吐日常开发、文档与轻量问答 |
| `openai/gpt-6-luna` / `gpt-5.6-luna` | ✅ | `low` ～ `max` | 轻量日常编码与快速修改 |
| `openai/gpt-image-2` | ✅ | 图像生成 / 编辑 | 配合多模态工作流生成与修改图片 |

::: tip 💡 为什么用 ChatGPT 订阅登录后看不到某些老模型或 Pro 模型？
源码 `packages/core/src/plugin/provider/openai.ts` 会按 `models.dev` 下发的 `openai-codex` 订阅白名单过滤模型：ChatGPT 账号后端不接受 `gpt-5.5` 及更老模型，也会隐藏 `pro` 专属推理模式模型。这是官方订阅后端的硬限制；如需完整 75 个模型，请改用 API Key 方式接入。
:::

---

## 进阶实战：开启 `Persistent` 持久化变体（`v2.6.7` 重点）

做跨多个文件、需要“写完 → 跑测试 → 修报错 → 再复验”的大型工程任务时，普通模式下模型有时改完第一步就礼貌停下等你回复。

在 `v2.6.7` 中，OpenCode 为支持的 OpenAI Responses API 模型（如 `gpt-6.3-astra`）提供了 **`persistent` 变体**：

- **如何开启**：选中 `openai/gpt-6.3-astra` 后，反复按 <kbd>Ctrl</kbd>+<kbd>T</kbd> 切换变体直到状态栏显示 `persistent`（或在 `/models` / 配置中指定 `openai/gpt-6.3-astra#persistent`）。
- **底层机制**：开启后内置插件 `opencode.provider.openai.persistent-reminders` 会注入持久执行指令，促使模型在结束回合前自问“如果用户回一句‘继续’，下一步该做什么来验证或完善结果”，持续推进到目标验收通过或确实需要你决策为止，同时严格尊重你的暂停与停止指令。

### 推荐高产 Prompt 写法

```text
@src/routes/user.ts @src/middleware/auth.ts

给用户路由补齐细粒度权限校验：
1. 先分析现有中间件和路由约定，不要破坏已有接口签名
2. 实现校验逻辑并补充正常/越权/未登录三类单元测试
3. 跑完测试并确认全部通过后再向我汇报改动摘要
```

---

## 自定义 `baseURL` 与传输层配置（企业/中转必看）

如果你通过自建 OpenAI 兼容网关接入 OpenAI，可在 `opencode.json` 中显式配置 `providers.openai`：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "openai": {
      "settings": {
        "baseURL": "https://your-openai-proxy.example.com/v1",
        "transport": "http" // 若中转网关不支持 WebSocket，切回 http 即可
      }
    }
  }
}
```

*(源码细节：默认 `transport` 为 `"websocket"`；使用自定义 `baseURL` 时，OpenCode 会自动关闭 ChatGPT 专属的 `zstd` 压缩头，避免普通反代无法解压请求体。)*

---

## 检查点 ✅

- [ ] 已通过 ChatGPT 订阅（浏览器或设备码）或 `OPENAI_API_KEY` 完成连接
- [ ] 在 `/models` 中能看到 `openai/gpt-6.3-astra` 等主力模型并收到正常回复
- [ ] 知道长任务可以用 <kbd>Ctrl</kbd>+<kbd>T</kbd> 切换 `persistent` 变体

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 报错 `OpenAI browser login needs local port 1455 or 1457` | 本地 `1455` 和 `1457` 端口同时被其他进程占满 | 释放占用端口，或直接改选 `Codex device code (legacy)` 设备码登录 |
| 远程 SSH 里浏览器授权打不开 `localhost:1455` | 远端服务器没有本地浏览器或未做端口转发 | 不要用浏览器登录，改选 `Codex device code (legacy)` 在本地浏览器输码即可 |
| 自定义中转网关报 WebSocket 升级失败或 400 | 代理/网关只转发 HTTP SSE，不支持 WebSocket | 在 `opencode.json` 给 `providers.openai.settings` 加上 `"transport": "http"` |
| `connection timeout` / 授权页打不开 | 代理未生效或节点被风控 | 检查终端 `HTTPS_PROXY` 配置并切换干净节点，参考 [1.3 网络配置](./03-network) |
| `insufficient_quota` | API 平台账号未绑卡或余额耗尽 | 前往 OpenAI Platform Billing 充值，或改用 ChatGPT 订阅登录 |

---

## 下一步

- 回到 [1.4 连接模型总览](./04-connect) 对比其他模型路线
- 或进入 [2.1 界面与基础操作](../2-daily/01-interface) 与 [5.21 思考深度与推理变体](../5-advanced/21-thinking-depth)

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置（OpenCode v2.6.7）</strong></summary>

> 基准版本：OpenCode `v2.6.7`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| ChatGPT OAuth 本地端口（`1455` / `1457`）、Codex 端点与拒绝列表 | [`packages/core/src/plugin/provider/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/provider/openai.ts#L24-L44) | 24-44 |
| 浏览器 OAuth 登录与端口占用回退逻辑 | [`packages/core/src/plugin/provider/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/provider/openai.ts#L62-L165) | 62-165 |
| 远程 SSH 设备码登录（`https://auth.openai.com/codex/device`） | [`packages/core/src/plugin/provider/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/provider/openai.ts#L188-L246) | 188-246 |
| `Persistent` 变体指令与持久化提醒插件（`opencode.provider.openai.persistent-reminders`） | [`packages/core/src/plugin/provider/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/provider/openai.ts#L250-L295) / [`L422-L434`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/provider/openai.ts#L422-L434) | 250-295, 422-434 |
| 默认 `websocket` 传输、ChatGPT `zstd` 压缩与订阅白名单过滤 | [`packages/core/src/plugin/provider/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/provider/openai.ts#L395-L455) | 395-455 |
| 订阅模型动态跟踪（`openai-codex` / `openai-chatgpt`）与上下文上限控制 | [`packages/core/src/plugin/provider/openai-subscription-models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/provider/openai-subscription-models.ts#L18-L45) / [`openai-context-caps.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/provider/openai-context-caps.ts#L21-L42) | 18-45 / 21-42 |

</details>
