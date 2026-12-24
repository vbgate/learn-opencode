---
title: "OpenCode 接入智谱 GLM Coding Plan 与按量 API"
subtitle: "认清两种入口，核对模型和套餐用量"
course: OpenCode 中文实战课
stage: 第一阶段
lesson: "1.4c"
duration: 10 分钟
practice: 5 分钟
level: 新手
description: "在 OpenCode 中选择 Zhipu AI Coding Plan 或普通 API，连接 GLM-5.4、GLM-5.3-Flash，排查模型缺失、密钥错误和套餐扣费问题。"
tags:
  - 模型
  - 智谱
  - GLM Coding Plan
  - API Key
prerequisite:
  - 1.2 安装
---

# OpenCode 接入智谱 GLM Coding Plan 与按量 API

已经订阅了智谱编程套餐，先在 `/connect` 里找 **Zhipu AI Coding Plan**。如果你只想按量试几次，选 **Zhipu AI**，先看[模型费用对比](./04k-model-comparison)。

::: tip 💡 准备开通智谱 GLM Coding Plan？
- **高频写代码推荐套餐**：通过[智谱 GLM Coding Plan 开通入口（含本站邀请码）](https://www.bigmodel.cn/glm-coding?ic=PNSI6JU6FP)查看最新档位与优惠（价格与活动以智谱官方结算页为准；开通后在 OpenCode 中选 `Zhipu AI Coding Plan` 即可使用 `glm-5.4` / `glm-5.3-flash`）。
- **低频试用选按量**：直接看[三家国内模型按量费用对比](./04k-model-comparison)，再按下方步骤用普通 API Key 接入。
:::

## 第 1 步　确认密钥来自哪个入口

本文使用智谱中国大陆平台。下表按 [OpenCode v2.6.6 模型目录](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/models-dev/snapshot.txt)列出示例。Z.AI 国际平台有独立入口。

| 你使用的服务 | 提供商 | 完整模型 ID 示例 |
| --- | --- | --- |
| GLM Coding Plan | `Zhipu AI Coding Plan` | `zhipuai-coding-plan/glm-5.4` |
| 普通按量 API | `Zhipu AI` | `zhipuai/glm-5.3-flash` |

- **已有套餐**。按照[智谱官方 OpenCode 接入指南](https://docs.bigmodel.cn/cn/coding-plan/tool/opencode)，个人版在「个人编程套餐 → 套餐概览」中创建 API Key，团队成员在「团队编程套餐 → 我的套餐」中创建。
- **还在比较套餐**。先看[官方额度说明](https://docs.bigmodel.cn/cn/coding-plan/overview)。个人版有 5 小时和每周两种积分上限，模型、时段和缓存命中都会影响消耗。亦可使用[教程站推荐链接（含邀请码）](https://www.bigmodel.cn/glm-coding?ic=PNSI6JU6FP)，价格与优惠以结算页为准。
- **按量付费**。在[智谱开放平台](https://open.bigmodel.cn)创建普通 API Key，核对[按量单价](https://docs.bigmodel.cn/cn/guide/start/pricing)和余额。

## 第 2 步　连接提供商

完成[安装](./02-install)后，在终端启动 `opencode`，输入 `/connect`，选择上表对应的提供商。只在密钥输入框粘贴 API Key。

也可以直接在终端登录套餐入口。已通过 `/connect` 连接的读者可跳过这条命令。

```bash
opencode auth login zhipuai-coding-plan
```

按量用户把命令末尾的 ID 换成 `zhipuai`。登录后，在系统终端运行以下命令查看本机可选模型。

```bash
opencode models
```

## 第 3 步　选择模型并验证用量

回到 OpenCode，输入 `/models`，在目标提供商下选择模型。`v2.6.6` 的套餐清单列出 `glm-5.4`、`glm-5.3` 和 `glm-5.3-flash`。旧教程中的 `glm-5` 属于不同的型号，具体可用项以本机清单和账号权限为准。

记录厂商后台的当前用量，然后发送一条短消息。这次调用会消耗积分或余额。

```text
只输出 17 加 25 的结果。
```

收到 `42` 后再检查厂商后台。套餐用户看积分变化，按量用户看费用明细。账单可能延迟，等待记录更新后再判断是否走对入口。

## 常见问题

| 现象 | 先做什么 |
| --- | --- |
| 订阅了套餐却消耗普通余额 | 核对所选模型是否以 `zhipuai-coding-plan/` 开头。自定义配置还需核对是否使用官方指南中的 Coding 专用端点 |
| `API key invalid` | 核对个人版、团队版或普通 API 的密钥来源，在对应入口重新登录 |
| 找不到某个 GLM 型号 | 用 `opencode --version` 和 `opencode models` 核对版本和完整 ID，再检查套餐权限 |
| 积分还有剩余但请求受限 | 分别检查 5 小时和每周剩余额度，以及服务端返回的限流说明 |

求助时提供版本、模型 ID 和脱敏报错即可。不要分享 API Key、请求头或完整配置。

<details>
<summary>旧版 GLM-5 课程笔记</summary>

这张图保留旧版操作示意。型号和价格请以当前平台页面为准。

<img src="/images/1-start/zhipu-notes.mini.webp" alt="旧版智谱 GLM-5 接入笔记" data-zoom-src="/images/1-start/zhipu-notes.webp" width="1200" height="669" decoding="async" loading="lazy" />

</details>

## 下一步

参照[国内模型对比](./04k-model-comparison)测试成本，或回到[模型连接总览](./04-connect)设置默认模型。需要核对命令时，查看 [OpenCode 登录实现](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/cli/src/commands/handlers/auth/login.ts#L43-L79)和[模型列表实现](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/cli/src/commands/handlers/models.ts#L18-L23)。
