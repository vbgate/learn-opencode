---
title: "OpenCode 接入通义千问（阿里云百炼）：按量 API、Coding Plan 与 Token Plan 全指南"
subtitle: "分清 6 个内置阿里云 Provider、3 个环境变量与最新 Qwen 4 模型"
course: OpenCode 中文实战课
stage: 第一阶段
lesson: "1.4i"
duration: 10 分钟
practice: 5 分钟
level: 新手
description: "手把手教你把阿里云百炼（DashScope）按量 API、Alibaba Coding Plan 编程套餐与 Token Plan 接入 OpenCode v2，分清 alibaba-cn 等 6 个内置 Provider、环境变量与 qwen4-max 等主力模型。"
tags:
  - 模型
  - 通义千问
  - 阿里云
  - DashScope
  - Coding Plan
prerequisite:
  - 1.2 安装
---

# 连接通义千问（阿里云百炼 / Coding Plan / Token Plan）

> 💡 **一句话总结**：OpenCode `v2.6.7` 已内置 **3 大类共 6 个阿里云 Provider**（中国大陆 / 国际版一一对应），既能用 **百炼按量 API** 调全量 112 个模型（含 `qwen4-max` 与百炼托管的 DeepSeek / GLM / Kimi / MiniMax），也原生支持 **Alibaba Coding Plan** 与 **Alibaba Token Plan**，国内直连免代理。

---

## 学完你能做什么

- 分清阿里云在 OpenCode v2 里的 **3 套计费入口**（按量 API / Coding Plan / Token Plan）以及各自的 Provider ID 与环境变量
- 选对中国大陆（`*-cn`）与国际版端点，避免填错 Key 导致认证失败或超时
- 选对 `qwen4-max`、`qwen4-35b-a3b`、`qwen3.7-plus` 等高性价比编程模型并跑通首次对话

---

## 先选对 Provider：3 套入口 × 2 个地域（最容易踩坑）

很多同学在阿里云买了 Coding Plan 或 Token Plan，却在 `/connect` 里选了普通 `Alibaba (China)`，结果一直报 Key 无效或扣了按量余额。请直接对照下表（核对 OpenCode `v2.6.7` 模型目录）：

| 计费方式 | 中国大陆 Provider ID | 国际版 Provider ID | 对应环境变量 | 收录模型数 | 适合人群 |
| --- | --- | --- | --- | ---: | --- |
| **百炼按量 API**（DashScope） | `alibaba-cn` | `alibaba` | `DASHSCOPE_API_KEY` | 112 / 104 | 想用全量模型（含最新 `qwen4-max`、`qwen4-35b-a3b` 与百炼托管的 DeepSeek / GLM / Kimi / MiniMax） |
| **Alibaba Coding Plan**（编程套餐） | `alibaba-coding-plan-cn` | `alibaba-coding-plan` | `ALIBABA_CODING_PLAN_API_KEY` | 6 | 购买了阿里云编程包月套餐，高频写代码固定预算 |
| **Alibaba Token Plan**（Token 资源包） | `alibaba-token-plan-cn` | `alibaba-token-plan` | `ALIBABA_TOKEN_PLAN_API_KEY` | 36 | 购买了 Token Plan 资源包，需要 `qwen4-max` / `qwen3.8-max` / `deepseek-v4.1-flash` 等 36 款主流模型 |

::: warning ⚠️ 三个环境变量互不通用！
- 普通百炼按量 Key 只能配给 `alibaba-cn` / `alibaba`（`DASHSCOPE_API_KEY`）
- Coding Plan 专属 Key 必须配给 `alibaba-coding-plan-cn` / `alibaba-coding-plan`（`ALIBABA_CODING_PLAN_API_KEY`）
- Token Plan 专属 Key 必须配给 `alibaba-token-plan-cn` / `alibaba-token-plan`（`ALIBABA_TOKEN_PLAN_API_KEY`）

同时，**中国大陆账号必须选带 `-cn` 后缀的 Provider**（端点 `dashscope.aliyuncs.com`），不要选无 `-cn` 的国际版（端点 `dashscope-intl.aliyuncs.com`）。
:::

---

## 🎒 开始前的准备

- [ ] 完成了 [1.2 安装](./02-install)，能在终端运行 `opencode`
- [ ] 已注册阿里云账号并完成实名认证

---

## 跟我做：5 分钟接入并跑通

### 第 1 步：在阿里云百炼控制台获取 API Key

1. 访问阿里云百炼控制台（中国大陆）：https://bailian.console.aliyun.com
2. 按提示开通百炼模型服务（如使用 Coding Plan / Token Plan，进入对应套餐管理页生成专属 API Key）。
3. 进入 [API-KEY 管理页](https://bailian.console.aliyun.com/#/api-key) 创建密钥并**立刻复制保存**（只展示一次，切勿提交到 Git）。

### 第 2 步：在 OpenCode 中用 `/connect` 连接

启动 OpenCode：

```bash
opencode
```

输入 `/connect`，按你购买的计费类型搜索并选择：

- **按量计费**：选 `Alibaba (China)`（`alibaba-cn`）
- **Coding Plan 套餐**：选 `Alibaba Coding Plan (China)`（`alibaba-coding-plan-cn`）
- **Token Plan 资源包**：选 `Alibaba Token Plan (China)`（`alibaba-token-plan-cn`）

粘贴对应 API Key 回车确认，看到连接成功提示即可。

---

<AdInArticle />

### 第 3 步：选对主力模型并验证（核对 `v2.6.7` 目录）

输入 `/models`，按你的 Provider 挑选推荐模型：

#### 1. 百炼按量（`alibaba-cn`）与 Token Plan（`alibaba-token-plan-cn`）主力推荐

| 场景 | 推荐模型 ID | 上下文 / 最大输出 | 特点 |
| --- | --- | --- | --- |
| 复杂架构与深度编码 | `qwen4-max` | 1M / 262K | 通义最新旗舰，支持 `none`/`low`/`high`/`xhigh` 多档推理强度 |
| 高性价比日常开发 | `qwen4-35b-a3b`（按量）/ `qwen3.8-flash` | 1M / 262K（131K） | 响应极快、支持思考预算调节，适合日常改代码与查错 |
| 百炼一站式多模型切换 | `deepseek-v4.1-flash`、`glm-5.4`、`kimi-k3.1-pro`、`MiniMax/MiniMax-M4` | 1M / 131K–1M | 用同一个百炼账号即可横向切换多家国产旗舰模型 |

#### 2. 编程套餐（`alibaba-coding-plan-cn`）收录模型

`alibaba-coding-plan-cn` 内置 6 款编程主力模型，全部支持工具调用与推理：
- `qwen3.7-plus`（1M / 131K，首选）
- `qwen3.6-plus`、`qwen3.5-plus`（1M / 65K）
- `MiniMax-M2.5`、`glm-5`、`kimi-k2.5`

选好模型后发一句验证消息：

```text
请检查当前目录的文件结构，用 3 句话总结这是一个什么项目
```

能正常调用工具读取目录并回复，即说明接入成功。

---

## 环境变量与 `opencode.json` 进阶配置

### 使用环境变量（适合脚本、CI 或不想交互录入）

```bash
# 按量 API（alibaba-cn）
export DASHSCOPE_API_KEY="sk-xxx"

# Coding Plan（alibaba-coding-plan-cn）
export ALIBABA_CODING_PLAN_API_KEY="sk-sp-xxx"

# Token Plan（alibaba-token-plan-cn）
export ALIBABA_TOKEN_PLAN_API_KEY="sk-xxx"
```

### 在 `opencode.json` 中固定默认模型或自定义 `baseURL`

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "model": "alibaba-cn/qwen4-max",
  "providers": {
    "alibaba-cn": {
      "settings": {
        "baseURL": "https://dashscope.aliyuncs.com/compatible-mode/v1"
      }
    }
  }
}
```

---

## 检查点 ✅

- [ ] 已按实际计费方式选对 `alibaba-cn` / `alibaba-coding-plan-cn` / `alibaba-token-plan-cn`
- [ ] 在 `/models` 里能看到对应套餐或按量目录下的 Qwen 模型
- [ ] 发消息能正常调用读取工具并返回结果

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 买了 Coding Plan 却提示 `API key invalid` 或扣了按量费 | 把 Coding Plan Key 填进了普通 `alibaba-cn` | 在 `/connect` 里改选 `Alibaba Coding Plan (China)`（`alibaba-coding-plan-cn`） |
| 报连接超时或认证失败 | 中国大陆账号误选了无 `-cn` 的国际版 `alibaba` | 改为带 `-cn` 后缀的中国大陆 Provider |
| `/models` 里看不到 `qwen4-max` 或新套餐入口 | OpenCode 版本过旧，内置快照滞后 | 执行 `opencode upgrade` 升级到最新 v2 版本，或跑一次 `opencode reload` |
| 部分生图/视频模型无法用来对话写代码 | 误选了 `wan3.0-video`、`qwen-image-2.0`、`qwen-vl-ocr` 等专用模型 | 写代码请选 `qwen4-max`、`qwen4-35b-a3b`、`qwen3.7-plus` 等带工具调用能力的对话模型 |
| 提示未开通或需实名认证 | 阿里云百炼要求先实名认证并勾选服务协议 | 前往百炼控制台完成实名与服务开通后重试 |

---

## 下一步

- 想对比国内几家模型实际写同一道题的花费？看 [1.4k 国内模型实测费用对比](./04k-model-comparison)
- 回到 [1.4 连接模型总览](./04-connect) 或继续 [2.1 界面与基础操作](../2-daily/01-interface)

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置（OpenCode v2.6.7）</strong></summary>

> 基准版本：OpenCode `v2.6.7`

| 功能 | 文件路径 | 说明 |
| --- | --- | --- |
| 6 个阿里云内置 Provider 与环境变量、完整模型清单 | [`packages/core/src/models-dev/snapshot.txt`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/models-dev/snapshot.txt) | 包含 `alibaba` / `alibaba-cn`（`DASHSCOPE_API_KEY`）、`alibaba-coding-plan` / `alibaba-coding-plan-cn`（`ALIBABA_CODING_PLAN_API_KEY`）、`alibaba-token-plan` / `alibaba-token-plan-cn`（`ALIBABA_TOKEN_PLAN_API_KEY`） |

</details>
