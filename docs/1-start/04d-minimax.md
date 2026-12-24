---
title: "OpenCode 接入 MiniMax M Plan 与按量 API"
subtitle: "在 Token Plan 入口选择 MiniMax M4 或 M3.1 Flash"
course: OpenCode 中文实战课
stage: 第一阶段
lesson: "1.4d"
duration: 10 分钟
practice: 5 分钟
level: 新手
description: "在 OpenCode 中连接 MiniMax M Plan，区分国内和海外入口、套餐密钥与按量 API Key，核对 M4 和 M3.1 Flash 的完整模型 ID。"
tags:
  - 模型
  - MiniMax
  - M Plan
  - Token Plan
  - API Key
prerequisite:
  - 1.2 安装
---

# OpenCode 接入 MiniMax M Plan 与按量 API

[MiniMax 国内订阅说明](https://platform.minimax.cn/docs/m-plan/intro)使用 **M Plan** 这个名称。在 [OpenCode v2.6.6 的模型目录](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/models-dev/snapshot.txt)里，国内套餐入口显示为 **MiniMax Token Plan (minimax.cn)**。搜索 `MiniMax` 即可找到相关入口。

::: tip 💡 准备开通 MiniMax M Plan 国内编程套餐？
- **高频写代码推荐订阅**：通过 [MiniMax M Plan 开通入口（含本站邀请码）](https://platform.minimaxi.com/subscribe/token-plan?code=2OOzWR9jAE&source=link)查看档位与优惠（链接沿用旧域名，活动资格与价格以官方结算页为准；开通后在 OpenCode 中选 `MiniMax Token Plan (minimax.cn)` 即可使用 `MiniMax-M4` / `MiniMax-M3.1-Flash`）。
- **低频试用选按量**：先看[三家国内模型按量费用对比](./04k-model-comparison)，按下方步骤用普通 API Key 接入。
:::

## 第 1 步　按账号地区和付费方式选入口

| 账号与付费方式 | OpenCode 中的名称 | 提供商 ID |
| --- | --- | --- |
| 国内订阅 | MiniMax Token Plan (minimax.cn) | `minimax-cn-coding-plan` |
| 国内按量 | MiniMax (minimax.cn) | `minimax-cn` |
| 海外订阅 | MiniMax Token Plan (minimax.io) | `minimax-coding-plan` |
| 海外按量 | MiniMax (minimax.io) | `minimax` |

- **已有国内订阅**。在 [M Plan 控制台](https://platform.minimax.cn/console/plan)获取用于第三方工具的套餐 API Key。先看周额度，以及你的档位和模型是否另有 5 小时限制。
- **想先按量试用**。在开放平台创建普通 API Key，查看[按量价格](https://platform.minimax.cn/docs/pricing/overview)。先用小任务核对花费，再决定是否订阅。
- **准备购买国内套餐**。可以使用[教程站推荐链接（含邀请码）](https://platform.minimaxi.com/subscribe/token-plan?code=2OOzWR9jAE&source=link)。链接沿用旧域名，活动资格、价格和优惠以厂商结算页为准。

<details>
<summary>旧版 Token Plan 控制台截图</summary>

截图仅供辨认密钥区域。新版控制台的菜单名称和位置可能有变化。

<img src="/images/1-start/minimax-token-plan.webp" alt="旧版 MiniMax Token Plan 控制台中的 API Key 区域" width="1600" height="1055" decoding="async" loading="lazy" />

</details>

## 第 2 步　连接 MiniMax

完成[安装](./02-install)后运行 `opencode`，输入 `/connect`，选中对应的提供商。只在密钥输入框粘贴 API Key。

如果更喜欢在系统终端登录，可改用以下命令。国内套餐用户直接使用此 ID，其他用户按上表替换。

```bash
opencode auth login minimax-cn-coding-plan
```

登录后，在终端运行以下命令检查可用模型。

```bash
opencode models
```

## 第 3 步　选模型并验证

回到 OpenCode 输入 `/models`。以国内套餐为例，`v2.6.6` 目录中的对话模型包括以下两项。

| 完整模型 ID | 可以用来试什么 |
| --- | --- |
| `minimax-cn-coding-plan/MiniMax-M3.1-Flash` | 解释一段报错，核对修复步骤 |
| `minimax-cn-coding-plan/MiniMax-M4` | 修改一个函数，检查边界条件 |

如果你沿用旧版 `MiniMax-M2.7` 配置，请先从本机清单复制当前可用的 ID，保留原始大小写。按量入口的前缀为 `minimax-cn/`。

先记录控制台的剩余额度或余额，再发送下面这条短消息。本次调用会消耗额度或余额。

```text
把 90 分钟换算成小时，只输出数字。
```

预期结果是 `1.5`。等待控制台用量更新，核对实际扣减的项目。

## 常见问题

| 现象 | 建议操作 |
| --- | --- |
| 搜不到 M Plan | 在 `/connect` 搜索 `MiniMax` 或在终端按提供商 ID 登录。旧版目录的名称可能不同 |
| 登录成功但模型不可用 | 核对密钥签发地区、套餐权限和模型 ID，检查旧配置是否仍指向 M2.7 |
| 显示用量超限 | 查看每周和短时额度的剩余量与重置时间，确认是否有额外计费选项 |
| 订阅后仍有按量费用 | 检查当前模型前缀和密钥类型，核对是否有其他任务同时使用按量 API |

求助时只提供 OpenCode 版本、模型 ID 和脱敏后的报错摘要，不要发送 API Key、配置文件或控制台截图。

## 下一步

继续[对比国内模型费用](./04k-model-comparison)，或回到[模型连接总览](./04-connect)修改默认模型。命令实现见 [OpenCode 登录流程](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/cli/src/commands/handlers/auth/login.ts#L43-L79)和[模型列表](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/cli/src/commands/handlers/models.ts#L18-L23)。
