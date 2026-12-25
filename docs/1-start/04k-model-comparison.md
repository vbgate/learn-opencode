---
title: "OpenCode 模型费用对比与多模型省额度路由实战"
subtitle: "按任务与预算选国内模型、用 opencode stats 查烧钱源头、按 Agent 分层路由"
course: "OpenCode 中文实战课"
stage: "第一阶段"
lesson: "1.4k"
duration: "12 分钟"
practice: "5 分钟"
level: "新手"
description: "对比 DeepSeek Flash、V4 Pro、MiniMax M4、M3.1 Flash 与智谱 GLM-5.4、5.3 Flash 的按量费用，并用 OpenCode v2.6.7 的 agents 模型路由与 opencode stats 解决周额度提前见底问题。"
tags:
  - OpenCode
  - 模型选择
  - DeepSeek
  - MiniMax
  - 智谱
  - 额度控制
---

# OpenCode 模型费用对比与多模型省额度路由实战

如果你只想跑通第一条消息，先用[内置免费模型](./04a-free-models)。已经在高强度写代码了，真正拉开差距的不是「谁最便宜」，而是两件事：**同一道题一次做对要花多少钱**，以及**如何把贵模型留给架构和疑难排错，别让搜代码、起标题和压缩会话把周额度提前烧光**。

## 按任务选模型

| 你要做什么 | 可以先试 | 验收时看什么 |
| --- | --- | --- |
| 搜代码、解释报错、改一条校验规则、起会话标题 | [DeepSeek Flash](./04b-deepseek)、[GLM-5.3-Flash](./04c-zhipu) | 是否抓住错误原因，输出格式是否符合要求 |
| 看界面截图、定位表单布局问题 | [MiniMax M3.1 Flash](./04d-minimax)、[GLM-5.4](./04c-zhipu) | 先确认所选入口支持图片，再看模型能否指出具体控件和位置 |
| 跨文件改动、处理多个边界条件 | [DeepSeek V4 Pro](./04b-deepseek)、[MiniMax M4](./04d-minimax)、[GLM-5.4](./04c-zhipu) | 测试是否通过，有没有无关改动，需要返工几轮 |

这是试用顺序建议。下面的价格来自厂商公开价目表，任务通过率和耗时留给你在自己的环境里实测。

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

---

## 周额度老提前见底？用多模型分层路由把钱花在刀刃上

很多重度用户（尤其是同时用海外旗舰订阅或国产 Coding Plan 的开发者）最头疼的问题，不是模型不够强，而是**周三就把一周的旗舰额度刷爆了**。原因往往是「一刀切」：连 `@explore` 满仓库搜文件、后台自动生成会话标题（`title`）和长对话压缩摘要（`compaction`）都在消耗最贵的旗舰模型。

在 OpenCode `v2.6.7` 里，你可以直接在 `opencode.json` 中通过 `agents.<id>.model` 给不同内置 Agent 绑定不同模型（支持 `"provider/model"` 与 `"provider/model#variant"` 写法）：

```json title="opencode.json"
{
  "$schema": "https://opencode.ai/config.json",
  "model": "openai/gpt-6.3-astra",
  "agents": {
    "plan": {
      "model": "openai/gpt-6.3-astra#high"
    },
    "explore": {
      "model": "deepseek/deepseek-flash"
    },
    "title": {
      "model": "zhipuai/glm-5.3-flash"
    },
    "compaction": {
      "model": "deepseek/deepseek-flash"
    }
  }
}
```

<AdInArticle />

这套配置做了三层分工：
- **架构规划（`plan`）与主开发（默认 `model`）**：用你最信任的旗舰模型（可按需带 `#high` 等推理档位），保证一次做对、少返工。
- **只读搜代码（`explore`）**：把大量读文件、找定义、查引用的脏活分流给低价高速模型（如 `deepseek/deepseek-flash`、`zhipuai/glm-5.3-flash` 或内置免费池），不占主订阅额度。
- **杂项后台任务（`title`、`compaction`）**：v2 中用 `agents.title.model` 替代了旧版 `small_model`，把标题生成和上下文压缩彻底从贵模型里剥离。

### 查清额度到底烧在哪，并无缝切备用入口

1. **每周跑一次用量体检**：
   ```bash
   # 查看近 7 天各模型调用与费用分布
   opencode stats --days 7 --models --cost

   # 只看当前项目（.）的消耗与工具可靠性
   opencode stats --project . --models --tools --cost
   ```
2. **主订阅撞墙时的零中断切换**：
   - 在当前会话里直接输入 `/models`，无缝切到备用套餐或按量模型（如从 `openai/` 切到 `deepseek/`、`zhipuai-coding-plan/` 或 `alibaba-coding-plan-cn/`），**现有上下文与任务进度不会丢失**。
   - 切完后如果只是收尾或补单测，小模型完全够用；等主订阅 5 小时或每周窗口刷新后，再 `/models` 切回即可。

## 按预算选付费方式

- **预算 0 元**。在 `/models` 里查找标为免费的模型。免费池会轮换，遇到额度限制可以稍后再试。
- **每月预算 10 元左右**。先用按量 API 做一周记录。按上表的用量，100 次 DeepSeek Flash 任务约 2.8～5.6 元。长会话、多次重试或读取大量文件会改变这个结果。
- **每天多轮使用**。用上个月的实际 API 账单与套餐续订价对比。比如按量花了 40 元，若某套餐续订价为 60 元，且完成的任务数量与质量相同，继续按量每月可省 20 元。这个例子中的 60 元是假设值。

[智谱 GLM Coding Plan](https://docs.bigmodel.cn/cn/coding-plan/overview) 有 5 小时和每周积分上限（完整配置与开通入口见[智谱接入教程](./04c-zhipu)）。[MiniMax M Plan](https://platform.minimax.cn/docs/m-plan/intro) 的限制取决于档位和模型（完整配置与开通入口见[MiniMax 接入教程](./04d-minimax)）。如果用阿里云百炼套餐，注意 `alibaba-coding-plan-cn/` 与 `alibaba-token-plan-cn/` 的前缀区分，详见[连接阿里百炼](./04i-alibaba)。已有订阅时，检查模型前缀是否为 `zhipuai-coding-plan/` 或 `minimax-cn-coding-plan/`，普通前缀默认走按量余额。

## 用同一道题测两款模型

先在一个没有私密文件的空目录运行以下命令，检查已连接的模型和完整 ID：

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
<summary>OpenCode v2.6.7 源码依据</summary>

- [内置模型清单](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/models-dev/snapshot.txt)与[目录动态刷新](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/models-dev.ts)
- [模型选择语法 `provider/model#variant` 与 Agent 配置 Schema](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/schema/src/config/model.ts)
- [内置 `build` / `explore` / `title` / `compaction` Agent 定义](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/agent.ts#L54-L127)与 [`small_model` 迁移至 `agents.title.model`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/config/normalize.ts#L138-L156)
- [`opencode stats` 参数（`--days` / `--project` / `--models` / `--tools` / `--cost`）](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/cli/src/commands/commands.ts#L353-L385)

</details>
