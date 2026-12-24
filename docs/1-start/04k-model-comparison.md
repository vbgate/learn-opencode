---
title: "OpenCode 国内模型怎么选？DeepSeek、MiniMax 与智谱 GLM 费用对比"
subtitle: "按任务、预算和用量选择免费模型、按量 API 或编程套餐"
course: "OpenCode 中文实战课"
stage: "第一阶段"
lesson: "1.4k"
duration: "10 分钟"
practice: "5 分钟"
level: "新手"
description: "对比 DeepSeek Flash、V4 Pro、MiniMax M4、M3.1 Flash 与智谱 GLM-5.4、5.3 Flash 的人民币 API 费用。用同一道题测试模型，核对 OpenCode 模型 ID、套餐额度和实际账单。"
tags:
  - OpenCode
  - 模型选择
  - DeepSeek
  - MiniMax
  - 智谱
---

# OpenCode 国内模型怎么选？DeepSeek、MiniMax 与智谱 GLM 费用对比

如果你只想跑通第一条消息，先用[内置免费模型](./04a-free-models)。已经在写代码了，可以用下表挑两个候选，再拿同一个任务比较**一次做对要花多少钱**。已有套餐的读者先查剩余额度，避免重复付费。

## 按任务选模型

| 你要做什么 | 可以先试 | 验收时看什么 |
| --- | --- | --- |
| 解释报错、改一条校验规则、整理中文表格 | [DeepSeek Flash](./04b-deepseek)、[GLM-5.3-Flash](./04c-zhipu) | 是否抓住错误原因，输出格式是否符合要求 |
| 看界面截图、定位表单布局问题 | [MiniMax M3.1 Flash](./04d-minimax)、[GLM-5.4](./04c-zhipu) | 先确认所选入口支持图片，再看模型能否指出具体控件和位置 |
| 跨文件改动、处理多个边界条件 | [DeepSeek V4 Pro](./04b-deepseek)、[MiniMax M4](./04d-minimax)、[GLM-5.4](./04c-zhipu) | 测试是否通过，有没有无关改动，需要返工几轮 |

这是试用顺序建议。下面的价格来自厂商公开价目表，任务通过率和耗时留给你在自己的环境里测。

## 同样的用量，三家 API 各要多少钱？

以中国大陆按量 API 为例。假设一次任务**累计**用了 20,000 个未命中缓存的输入 Token、2,000 个输出 Token。表中不含订阅费、缓存读写、工具和其他附加费。单价单位为元 / 百万 Token，末列单位为元。

| 按量模型 ID | 输入单价 | 输出单价 | 示例任务费用 |
| --- | ---: | ---: | ---: |
| `zhipuai/glm-5.3-flash` | 0.8 | 2.8 | 0.0216 |
| `deepseek/deepseek-flash` | 1 / 2 | 4 / 8 | 0.028 / 0.056 |
| `minimax-cn/MiniMax-M3.1-Flash` | 1 | 4 | 0.028 |
| `deepseek/deepseek-v4-pro` | 4.5 / 9 | 13.5 / 27 | 0.117 / 0.234 |
| `minimax-cn/MiniMax-M4` | 5 | 20 | 0.14 |
| `zhipuai/glm-5.4` | 8 | 28 | 0.216 |

例如 MiniMax M4 的示例费用为 `(20000 × 5 + 2000 × 20) ÷ 1000000 = 0.14` 元。DeepSeek 两个数依次为空闲价、高峰价。按北京时间，周一至周五的 09:00–12:00、14:00–18:00 为高峰，中国法定节假日除外。

价格核对日期为 2026 年 12 月 20 日。使用前请复查 [DeepSeek 定价](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)、[MiniMax 定价](https://platform.minimax.cn/docs/pricing/overview)和[智谱定价](https://docs.bigmodel.cn/cn/guide/start/pricing)。同一条指令在不同模型上可能产生不同的上下文、推理和工具调用成本。

<AdInArticle />

## 按预算选付费方式

- **预算 0 元**。在 `/models` 里查找标为免费的模型。免费池会轮换，遇到额度限制可以稍后再试。
- **每月预算 10 元左右**。先用按量 API 做一周记录。按上表的用量，100 次 DeepSeek Flash 任务约 2.8～5.6 元。长会话、多次重试或读取大量文件会改变这个结果。
- **每天多轮使用**。用上个月的实际 API 账单与套餐续订价对比。比如按量花了 40 元，若某套餐续订价为 60 元，且完成的任务数量与质量相同，继续按量每月可省 20 元。这个例子中的 60 元是假设值。

[智谱 GLM Coding Plan](https://docs.bigmodel.cn/cn/coding-plan/overview) 有 5 小时和每周积分上限（完整配置与开通入口见[智谱接入教程](./04c-zhipu)）。[MiniMax M Plan](https://platform.minimax.cn/docs/m-plan/intro) 的限制取决于档位和模型（完整配置与开通入口见[MiniMax 接入教程](./04d-minimax)）。购买前要看忙碌时段的额度能否支持你完成一项任务，还要确认是否允许额外付费。已有订阅时，检查模型前缀是否为 `zhipuai-coding-plan/` 或 `minimax-cn-coding-plan/`。上表的普通 API 前缀适用于按量入口。

## 用同一道题测两款模型

先在一个没有私密文件的空目录运行以下命令，检查已连接的模型和完整 ID。

```bash
opencode --version
opencode models
```

在 OpenCode 里用 `/models` 选第一个模型，新开会话粘贴下方题目。再用另一个模型的新会话重复，保持 Agent、工具和输入一致。**付费模型每次调用都会消耗余额或额度**，只测已开通的候选即可。

```text
不调用工具。每行格式为订单号,状态,金额（元）。只统计 paid，
同一订单号只计首次出现的 paid 记录。只输出一行 JSON，
字段 count 为有效订单数，total 为总金额，ids 为按首次计入顺序排列的订单号数组。
B,paid,12
A,pending,3
B,paid,24
C,refunded,7
A,paid,9
```

习惯终端操作时也可以用以下 Bash 命令完成相同测试。把题目粘贴到两次运行共用的 `task.txt`，每次将 `model` 换成已连接的完整 ID。不要追加 `--continue`。

```bash
model='deepseek/deepseek-flash'
opencode run --model "$model" < task.txt
```

**验收答案**为 `{"count":2,"total":21,"ids":["B","A"]}`。字段顺序可以不同。依次检查能否作为纯 JSON 解析、是否按首次付款去重、金额是否正确、订单号顺序是否正确。

| 模型与入口 | 首次通过几项（共 4 项） | 返工次数 | 总耗时 | 账单增量或套餐消耗 |
| --- | --- | --- | --- | --- |
| 候选 A | 待测 | 待测 | 待测 | 待测 |
| 候选 B | 待测 | 待测 | 待测 | 待测 |

用 `opencode stats --days 0 --models --cost` 辅助查看当天的汇总，再去厂商后台核对测试前后的用量差。账单可能延迟，测试期间尽量暂停其他任务。对比时将重试也计入总成本。把示例换成你常做的、已去除私密信息的任务，再决定是否长期付费。

## 常见问题

### 套餐还有额度，为什么扣了余额？

先检查当前模型 ID 的提供商前缀和密钥来源。例如 `minimax-cn/MiniMax-M4` 走普通 API 入口，`minimax-cn-coding-plan/MiniMax-M4` 走国内套餐入口。用 `/connect` 选择对应提供商，再用 `/models` 选同一入口下的模型。

### 我看不到表中的模型，怎么排查？

先看本机 `opencode models` 的输出，再核对账号地区、套餐权限和模型名称。求助时只提供版本号、所选模型 ID 和去掉隐私信息的错误摘要。不要发送密钥、请求头、原始日志或完整配置。参见[连接模型](./04-connect)和[故障排查](../appendix/troubleshoot)。

<details>
<summary>OpenCode v2.6.6 源码依据</summary>

- [内置模型清单](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/models-dev/snapshot.txt)与[目录动态刷新](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/plugin/models-dev.ts#L65-L92)
- [免费模型入口](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/plugin/provider/opencode.ts#L499-L522)与[模型 ID 输出](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/cli/src/commands/handlers/models.ts#L18-L23)
- [统计参数](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/cli/src/commands/commands.ts#L349-L382)、[模型选择参数](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/cli/src/commands/commands.ts#L420-L450)和[从标准输入读取题目](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/cli/src/run/run.ts#L59-L77)

</details>
