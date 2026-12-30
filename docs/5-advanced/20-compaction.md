---
title: "5.20 上下文压缩"
subtitle: "智能管理超长对话"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.20"
duration: "22 分钟"
level: "进阶"
description: "学习 OpenCode 上下文压缩：看懂 Context 百分比与自动触发阈值，了解 v2.6 起 Claude 与 GPT 模型的默认上限，用 compaction 配置控制压缩时机和保留量，理解后台无感压缩、空闲压缩与媒体瘦身恢复，用好 /compact 命令。"
tags:
  - "上下文"
  - "压缩"
  - "模型配置"
prerequisite:
  - "5.1a 配置基础"
  - "2.1 界面与基础操作"
---

# 5.20 上下文压缩

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/compaction-notes.mini.webp" 
     alt="上下文压缩学霸笔记" 
     data-zoom-src="/images/5-advanced/compaction-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

> 当对话太长时，OpenCode 会自动压缩历史消息，腾出空间继续对话。

::: info 本文对应的版本
文中的阈值、配置项和快捷键都按 OpenCode `v2.6.3` 源码核对过。v1 时代的 `compaction.prune`、`compaction.reserved` 写法和两个环境变量已经有了变化，迁移方法见下文「高级配置」。
:::

## 学完你能做什么

- 理解什么是上下文压缩，以及它为什么必须存在
- 看懂 TUI 上的 "Context X% used" 是怎么算的，和真正的触发阈值差在哪
- 学会在合适的时机用 `/compact`，并看懂它的效果
- 说清 `v2.6` 起 Claude 1M 模型和直连 OpenAI 的 GPT 模型默认上限是多少、为什么这样定，以及怎么退出
- 用 `compaction.buffer`、`keep.tokens` 控制「什么时候压」和「留多少原文」
- 知道后台压缩什么时候提前干活，关掉它能省什么、又会失去什么
- 看懂「先裁剪旧附件、再压缩」的自动恢复顺序
- 自定义模型的上下文窗口大小

---

## 你现在的困境

- 对话进行到一半，突然报错 `context_length_exceeded`
- 不知道 TUI 右侧的 "Context 85% used" 是怎么算出来的
- 想手动清理历史消息，但怕丢失重要上下文
- 同样的模型，为什么别人能用更长的对话？
- 用 1M 窗口的 Claude 模型，才三十多万 token 就自动压缩了？
- 快满的时候每发一条消息都要等半分钟，卡在 "Compaction" 上
- 贴了几张截图，模型直接报 413 或者请求超时，对话续不上

---

## 什么时候用这一招

- 当你需要：长时间 debug 或重构，对话积累了大量历史记录
- 而且不想：因为上下文超限而被迫重启对话
- 模型报错：`context_length_exceeded`，或者 HTTP 413 时

---

## 核心思路

### 什么是 Context Window？

每个 LLM 模型都有一个**上下文窗口（Context Window）**，限制了模型一次能"看到"的最大 token 数量。超过这个限制，模型就无法处理新的请求。

**核心概念**：
- **Context**: 上下文窗口总大小
- **Input tokens**: 发送给模型的文本（用户消息 + 系统提示 + 工具调用结果）
- **Output tokens**: 模型生成的回复
- **Cache tokens**: 使用 Prompt Caching 时缓存的 token

### 压缩做了什么？

OpenCode 的压缩只有一个核心动作：**把旧对话换成一份数量小得多的摘要**。拆开看是三步：

1. **Summarize（总结）**：把对话连同一段固定的摘要提示发给模型，产出一份分节摘要，固定的小节有 `Objective`、`Requirements`、`Decisions`、`Work State`、`Next Move`、`Relevant Files`、`Important Context`
2. **Keep（保留）**：最新的 `keep` 个 token（默认 15,000）不进摘要，原文留在摘要旁边，模型仍然逐字看得到你刚说的话
3. **Checkpoint（存档）**：摘要和保留的原文合成一条 `compaction` 消息。之后每次请求都以它开头，后面只跟新消息：

```text
<conversation-checkpoint>
  <summary>……结构化摘要……</summary>
  <recent-context>……最近几轮原文……</recent-context>
</conversation-checkpoint>
[之后的新消息]
```

::: warning v1 的「Prune 裁剪」已经没有了
旧版教程里的「保留最近 40,000 tokens 工具输出」裁剪步骤，以及 `compaction.prune` 开关，在 v2.6.3 里都不存在。`prune` 写进配置会被忽略，并提示 `omitted unsupported legacy setting`。
:::

::: details 模型支持「原生压缩」时走另一条路
当模型的 `compaction` 设置是 `{ "type": "native" }` 时，OpenCode 不写摘要，而是调用厂商自己的压缩能力，拿回一段上下文窗口。TUI 里这一行显示为 `Provider compaction`，下文的后台摘要对它也不生效。
:::

---

## 原理深度解析

### Context 百分比如何计算？

TUI 右侧显示的 "Context X% used" 计算公式：

```text
tokens = input + output + reasoning + cache.read + cache.write
百分比 = round(tokens / model.limit.context × 100)
```

**包含的 token 类型**：
- `input`: 输入给模型的 token
- `output`: 模型输出的 token
- `reasoning`: 推理模型的思考过程（如 Claude Thinking）
- `cache.read`: 从缓存读取的 token
- `cache.write`: 写入缓存的 token

这几个数取自**最近一次压缩之后的最后一条带用量信息的 AI 回复**，所以刚压缩完时侧栏里的 token 数和百分比会暂时消失，等下一条 AI 回复后才重新出现。

::: tip 百分比不等于「还剩多少才压缩」
侧栏百分比按模型的 `context` 窗口算，自动压缩的阈值却按「输入窗口」算：`min(limit.input, limit.context)`。两个值不一样的模型，侧栏数字会骗人。比如 GPT-5.2 标称 `context` 400,000、`input` 272,000，侧栏才显示约 58% 时自动压缩就已经触发了。
:::

### 自动压缩什么时候触发？

判断逻辑在 `packages/core/src/session/compaction.ts` 的 `calculateCeiling()` 和 `due()` 里：

```text
window = min(limit.input, limit.context)      # 输入窗口
余量   = max(floor(window × 15%), 至少 16,000)  # 没配 buffer 时
阈值   = window - 余量
触发   = measured + estimated ≥ 阈值
```

- `measured`：上一条 AI 回复里厂商实际报告的用量（`input + cache.read + cache.write + output + reasoning`）
- `estimated`：那之后新增、厂商还没见过的消息，由 OpenCode 本地估算
- 16,000 的保底只在窗口不小于 32,000 时生效

**示例计算**：

| 模型 | window | 余量 | 阈值 |
| --- | --- | --- | --- |
| Claude Opus 4.5（200,000） | 200,000 | max(30,000, 16,000) = 30,000 | **170,000** |
| GPT-5.2（context 400,000，input 272,000） | 272,000 | max(40,800, 16,000) = 40,800 | **231,200** |
| 小窗口模型（100,000） | 100,000 | max(15,000, 16,000) = 16,000 | **84,000** |

**三种触发方式**：

| 触发方式 | 什么时候 | 做什么 |
| --- | --- | --- |
| `auto` | 每次准备发请求前，用量到了阈值 | 正常压缩；手里有后台写好的摘要就直接换入 |
| `overflow` | 厂商把请求拒了：上下文超长，或请求体过大且裁掉附件后仍不行 | 立刻压缩：对话改写成纯文本，初始预算先压到被拒请求估算大小的 85%；摘要请求还被拒的话，再以被拒的那次为基准按 85%、70%、50%、35% 逐次缩小，最多 4 次 |
| `manual` | 你执行 `/compact` | 正常压缩，不看阈值 |

::: warning 关掉自动压缩后，超限也不会自救
`compaction.auto` 设为 `false` 后，只有 `manual` 能触发压缩，`overflow` 也被一并关掉。上下文溢出时会直接报错，要你手动 `/compact` 后再重发。
:::

**为什么要留余量？** 源码注释给了两个原因：余量是「压缩前的最后一条回复」和「写摘要这次请求本身」共用的空间；15% 的比例还能吸收一步跳过阈值的尖峰（真实会话里，p99 一步就能涨约 22k token），让整段对话原样重发、继续命中 prompt cache。

窗口大小未知的模型（目录里既没有 `context` 也没有 `input`）阈值为无穷大，永远不会自动触发，只有厂商拒收后才会压缩。真到了那一步，摘要请求会按 200,000 的假定窗口（`UNKNOWN_WINDOW`）来定目标大小。

### v2.6 起：长上下文模型默认提前收口

`v2.6.0` 之前，1M 窗口的 Claude 模型要到约 850,000 token 才自动压缩。但 Claude 每一步都会把整段对话重发一遍，Anthropic 按全部 token 计费：一个放到 850k 的会话，每步付出的上下文约等于一个在 367k 附近压缩过的会话的两倍。Anthropic 自己给这些模型的默认值也是在 367k 压缩。于是 OpenCode 用两个内置插件，把默认上限对齐到了官方：

| 模型 | 默认上限 | 自动压缩阈值 | 依据 |
| --- | --- | --- | --- |
| 窗口大于 432k 的 Claude 模型（所有 Provider，含 Claude Agent 订阅） | `context` = `432,000` | **`367,200`** | 内置插件 `opencode.provider.claude-context-caps` |
| 直连 OpenAI API Key 的 GPT-6.1+ Sol / Terra | `input` = `500,000` | **`425,000`** | 内置插件 `opencode.provider.openai-context-caps` |
| 更早的 Sol / Terra（如 GPT-6 Sol、GPT-5.6 Sol）和所有 Astra | `input` = `272,000` | **`231,200`** | 同上 |
| 其他按量计费的 GPT 模型（如 GPT-5.4、GPT-5.5，任何 Provider） | 目录里第一个涨价阶梯点（`v2.6.3` 快照里是 `272,000`） | **`231,200`** | 同上 |

阈值仍然是「上限减去 15% 余量」：432,000 × 85% = 367,200，500,000 × 85% = 425,000。三点说明：

- **Claude 的收口只改 `context`**：目录里没写 `input` 的 Claude 模型，输入窗口就等于 432,000；某个模型自带不大于 432,000 的 `input` 时，插件不会碰它。
- **OpenAI 的收口同时写 `input` 和 `context`**（`context` 压到 `input + output` 以内）。用 ChatGPT / Codex 登录的订阅用户同样按「6.1 前后」分 272k 和 500k。
- **提前压缩省的是每步重发的钱**：GPT-6.1+ Sol 直连 API 时，272k 以上仍按长上下文费率计费。

**怎么退出默认上限**：在 `plugins` 里按 id 禁用对应的内置插件，模型目录里的原始窗口重新生效：

```jsonc
// opencode.json
{
  // 按需写一个或两个
  "plugins": ["-opencode.provider.claude-context-caps", "-opencode.provider.openai-context-caps"]
}
```

也可以手动给模型配 `limit`（写法见下文「自定义模型上下文限制」）：收口只在模型窗口大于默认上限时才改写，所以你配的窗口不超过默认上限时（比如想让某个模型更早压缩）会原样保留。想把窗口放大到超过默认上限，只能禁用对应插件。

### 压缩流程详解

#### 第 1 步：到期检查

每次准备发请求前，runner 先估算当前用量。没到阈值就照常发，到了就进入压缩。如果手里有一份后台写好的摘要，并且它描述的还是当前这段对话，就直接换入，最多等它写完。

#### 第 2 步：选模型，发摘要请求

- 摘要默认用当前对话的模型；如果给内置的 `compaction` Agent 配了 `model`，就用那个（写法见下文「给摘要换个便宜模型」）
- 请求尽量原样发送整段对话，这样能复用 prompt cache；窗口装不下时只发保留部分之前的历史
- 摘要提示要求模型按固定模板输出，不许调用工具。回复里一个模板标题都没有时会先提醒一次，再不合格才算压缩失败

#### 第 3 步：对话太大，连摘要请求都被拒

OpenCode 把对话改写成一段纯文本记录（不含媒体和思考过程），并且**从最旧的轮次开始逐级缩短**：先把各轮依次降到第 1 级，仍然放不下，再从最旧的轮次开始升到第 2 级，以此类推：

| 级别 | 缩短方式 |
| --- | --- |
| 1 | 工具输出截断，只留首尾各 1,000 字符（共 2,000） |
| 2 | 去掉工具输出，工具入参也截断 |
| 3 | 只留用户说的话（同样截断） |
| 4 | 整轮省略（最新一轮永远不会被省略） |

#### 第 4 步：生成 Checkpoint

- 摘要写进一条 `compaction` 消息，并用 `metadata.keepID` 记下从哪条消息开始保留原文
- 之后加载历史时只从这条 checkpoint 开始读，保留部分的原文按 `keepID` 现场拼回去
- 数据库里的旧消息一条都没删

**重要澄清**（容易误解）：

| 场景 | 能否看到原始对话 |
| --- | --- |
| 用户翻页查看 | ✅ 能（数据库未删除） |
| 发送给模型 | ❌ 不能（checkpoint 之前的原文不再发送） |

压缩**不删除数据库**中的历史消息，只影响**发送给模型的上下文**。你随时可以往上翻页查看完整历史。

### 后台压缩：让下一条消息不再卡住

`compaction.background` 从 v2.3.1 起默认开启。

::: info 🤔 什么是后台压缩？
写一份摘要要 30–60 秒。到了阈值才开始写，你发完消息就只能干等。后台压缩把这一步提前：快到阈值时先在后台把摘要写好存着，真到期时直接换入。
:::

**什么时候开工**（源码里的 `precompute()`）：

| 条件 | 说明 |
| --- | --- |
| 距离阈值不到 60,000 token | 常量 `PRECOMPUTE_LEAD`。小窗口上这个提前量最多是本轮剩余空间的一半 |
| 时机是「准备发请求前」或「一轮对话刚结束」 | 会话空闲时开工，摘要有时间写完 |
| 最新一条回复的缓存还新鲜 | 默认 5 分钟的缓存寿命只剩不到 30 秒就不开工；刚切换过模型也不开工 |

**为什么默认开着**：后台摘要只总结「厂商刚处理过的那部分对话」，读的是 prompt cache。摘要写好后先不换入，因为立刻换入会改写请求前缀，让之后每一步的缓存全部失效。

**哪些摘要会白写**：

| 情况 | 结果 |
| --- | --- |
| 摘要之后又新增了太多内容（超过压缩预算的 40%） | 丢掉，按最新历史重写 |
| 历史变了：撤销或回退消息、中间已经压缩过一次 | 作废 |
| 切换到走原生压缩的模型 | 作废 |
| 自上次压缩以来累计失败 2 次 | 到下一次压缩前不再开工 |
| 会话在到期前就结束了 | 没人用得上这份摘要 |

**成本权衡**：

| | 开着（默认） | 关掉 |
| --- | --- | --- |
| 到阈值那一下 | 几乎不等，最多等后台摘要收尾 | 现场等 30–60 秒 |
| Token | 用得上的那份不亏：摘要请求本来就要读一遍对话，而且读的是缓存。亏的是白写的那些，**写完就计费，没用上也要付钱** | 只在真正压缩时付一次 |
| 适合 | 长会话、包月订阅、怕卡顿 | 按量计费、会话偏短、习惯快满时直接开新会话 |

想关掉，在配置里写：

```jsonc
{
  "compaction": {
    "background": false   // 不再后台提前写摘要
  }
}
```

**你应该看到**：关掉后，用量到阈值时 TUI 会重新出现带转圈的 `Compaction` 分隔行，表示正在现场写摘要；开着的时候这一行通常很快就结束。

::: details 已移除：`v2.6.0`～`v2.6.6` 曾短暂提供 `idle_compaction` 实验（`v2.6.7` 移除）
`v2.6.0`～`v2.6.6` 曾提供 opt-in 实验开关 `idle_compaction`，用于在输入不少于 200,000 token 的空闲会话缓存即将过期前预生成摘要。**该实验已在 `v2.6.7` 正式移除**，不再提供或读取该开关；常规后台压缩（`compaction.background`）仍默认生效。
:::

::: details 压缩检查点如何保留后台任务与子代理（`v2.7.0` 默认开启）
从 `v2.7.0` 起，原先的 `compaction_jobs` 实验项已**转正默认开启**（不再需要 `OPENCODE_FLAGS=compaction_jobs` 或 `experimental.compaction_jobs`）。压缩时，`compaction-background.ts` 会把本会话仍在运行的后台任务（最多 20 个，shell 命令截到 200 字符）写进 checkpoint 的 `<background-work>` 块，`compaction-subagents.ts` 则把活跃子代理写进 `<subagents>` 块，确保压缩后 Agent 仍清楚有哪些后台任务尚未结束；此外，手动中断会话也会同步停止正在进行的后台压缩。真正提前写摘要的代码在 `compaction.ts` 的 `precompute()` 里。
:::

<AdInArticle />

### 附件太多太大？先裁媒体，再压缩

v2.4.6 加入了一道比压缩更轻的恢复。

::: info 🤔 这和压缩有什么关系？
截图、PDF、音视频是内联在请求体里的，几张高清图就能让请求体先于上下文窗口撑爆。这种报错靠压缩来解决太重了，先裁掉最旧的附件往往就够了。
:::

**恢复顺序**（只在模型还没开始输出时触发）：

```text
厂商在模型开口前拒收了请求
├─ media-limit（附件数量超限）或 payload-too-large（请求体过大）
│    → 先试着裁媒体：从报错里学新上限，把最旧的内联媒体换成占位提示后重发
│        ├─ 成功 → 继续对话（单步最多重试 4 次）
│        └─ 没有可裁的了，或者本步已重试满 4 次
│             ├─ payload-too-large → 转交压缩
│             └─ media-limit → 这一轮直接报错
└─ context-overflow（上下文超长）→ 直接转交压缩

压缩请求自己也被拒 → 改发不带任何媒体的纯文本对话记录
压缩完成 → 清掉本会话临时学到的媒体上限
```

哪些报错算「请求体过大」：HTTP 413、错误码 `request_too_large`、`payload too large` 这类文字。GitHub Copilot 还有一种情况：请求体大到它读不完时，会回 HTTP 408（错误码 `user_request_timeout`）并提示 `use a smaller request size`，OpenCode 把这两个信号中的任何一个都识别为「请求体过大」。

被裁掉的附件，模型看到的是一段占位文字，比如图片会变成：

```text
[This image was removed to reduce the request size and is no longer visible. Do not make claims about its contents from memory. If needed, retrieve it again with an available tool or ask the user to attach it again.]
```

所以裁剪之后模型不会凭记忆瞎编图片内容，它会重新读文件，或者请你再贴一次。

**你应该看到**：用 `opencode --standalone --print-logs` 启动后重贴大批附件，日志里会出现 `provider rejected request media; trimming older media and retrying`；走到压缩时是 `provider rejected the request as too long; compacting`。

默认的媒体预算（图片 25 MiB 触发、裁到 15 MiB 等）和手动处理办法，在 [2.1d 多模态对话](/2-daily/01d-images) 里有完整表格。

---

## 主流模型上下文窗口

### 数据来源

`v2.6.3` 的模型目录默认从 `https://models.opencode.ai/experimental/v2.0/api.json`（带 `type`、`include` 查询参数）拉取（源码 `packages/core/src/models-dev.ts`），每 5 分钟检查一次，内容没变就不重新加载；安装包里还内置了一份快照 `packages/core/src/models-dev/snapshot.txt` 作为兜底。

### 常用模型列表

> 目录数值取自 `v2.6.3` 内置快照；「生效窗口」是经过 `v2.6` 默认收口之后、真正用来判断压缩的 `min(input, context)`，阈值按上面的公式算。线上目录随时会更新，以你本机为准。

| 模型 | Provider | 目录里的 context / input | 生效窗口 | 自动压缩阈值 |
| --- | --- | --- | --- | --- |
| Claude Opus 4.5 | Anthropic | 200,000 / - | 200,000 | 170,000 |
| Claude Sonnet 4.6 | Anthropic | 1,000,000 / - | 432,000（`v2.6` 默认收口） | 367,200 |
| Gemini 3.8 Flash | Google | 1,048,576 / - | 1,048,576 | 891,290 |
| GPT-5.2 | OpenAI | 400,000 / 272,000 | 272,000 | 231,200 |
| GPT-5.4 | OpenAI（直连 API Key） | 1,050,000 / 922,000 | 272,000（`v2.6` 默认收口） | 231,200 |
| GPT-6.1 Sol | OpenAI（直连 API Key） | 1,050,000 / 922,000 | 500,000（`v2.6` 默认收口） | 425,000 |
| GPT-6.3 Astra | OpenAI（直连 API Key） | 1,050,000 / 922,000 | 272,000（`v2.6` 默认收口） | 231,200 |
| GLM-5.4 | ZhipuAI Coding Plan | 1,000,000 / - | 1,000,000 | 850,000 |
| DeepSeek V4 Pro | DeepSeek | 1,048,576 / - | 1,048,576 | 891,290 |

**关键发现**：
- 没被收口的模型，阈值大多在窗口的 85% 左右，因为 15% 的余量远高于 16,000 的保底
- OpenAI 系列的 `input` 小于 `context`，压缩比侧栏百分比更早：GPT-5.2 在侧栏约 58% 时就触发；GPT-5.4 直连 API 收口后同样约 58%；GPT-6.1 Sol 约 68%
- `v2.6` 的收口让长窗口模型的阈值明显提前：Claude Sonnet 4.6 从 850,000 降到 367,200，侧栏百分比仍按收口后的 432,000 来算
- 窗口小于约 107,000 的模型会吃到 16,000 的保底余量，压缩比 85% 还要早一点

---

## 跟我做

### 第 1 步：查看当前 Context 用量

在 TUI 右侧边栏，找到 Context 区域：

```
Context
145,234 tokens
73% used
```

这表示最后一条 AI 回复时，对话占用了 145,234 个 token，相当于模型 `context` 窗口的 73%。

**你应该看到**：
- 同样是 145,234 token，换到 GPT-5.2 上只显示约 36%，但离它的阈值 231,200 已经不远
- 换到 Claude Sonnet 4.6 上显示约 34%：侧栏按收口后的 432,000 来算，离它的阈值 367,200 也不远了
- 换到 Gemini 3.8 Flash 上只有约 14%

### 第 2 步：手动触发压缩

当你觉得对话太长，想手动压缩时：

**方式 1：斜杠命令**（TUI 和 Desktop 通用）

```
/compact
```

TUI 里 `/compact` 用你在输入框中选中的模型来写摘要，没另选就是会话当前的模型；Desktop 的命令面板里它叫「Compact session / 压缩会话」。

**方式 2：TUI 快捷键** `<leader>c`

v2.6.3 的 Leader 键默认是 <kbd>Ctrl</kbd>+<kbd>X</kbd>，完整操作分三步：

```
┌──────────────────────────────────────────────────────────────┐
│  第 1 步          第 2 步          第 3 步                    │
│  按下 Ctrl+X  →   松开所有键   →   按下 c                    │
│                                                              │
│  关键：第 2 步必须松开，不是同时按住三个键                   │
└──────────────────────────────────────────────────────────────┘
```

**你应该看到**：

| 时机 | 界面 |
| --- | --- |
| 会话正忙时执行 | 先出现 `◇ Compaction queued`，等当前这一步跑完、下一次模型调用前就开始，排在已排队的消息前面 |
| 开始压缩 | 出现一条带转圈符号的 `Compaction` 分隔行，摘要边生成边流式显示 |
| 压缩完成 | 分隔行变成 `Compaction · 145.2K in · 3.2K out` |

`in` 是摘要请求读入的 token（`input + cache.read + cache.write`），`out` 是写出的（`output + reasoning`），数字用 K、M 缩写。如果换入了后台摘要，这里显示的是几次请求的合计。

::: tip 💡 摘要太长？打开 Fold compactions 折叠开关（`v2.6` 新增，默认关闭）
一份压缩摘要可能占好几屏，把前后的对话挤出视野。在 `cli.json` 里写上 `"experimental": { "compaction_fold": true }`（或从 DevTools 调试栏的 Experiments 里打开 **Fold compactions**），已完成的压缩就只显示成一行，前面带 `+` 或 `−`，点这一行才展开摘要。TUI 的详细程度（Verbosity）设为 High 时，摘要默认是展开的。
:::

### 第 3 步：观察压缩效果

刚压缩完时，侧栏里的 token 数和百分比会先消失。再发一条消息，收到回复后它们重新出现：

```
Context
45,678 tokens
23% used
```

对比压缩前的 73%，token 使用量少了一大截。

**你应该看到**：
- 分隔行下方是一份分节摘要（`Objective`、`Work State`、`Next Move`……）
- 最近几轮对话的原文还在，默认保留 15,000 token
- 继续对话时，模型基于摘要和最近原文接着干

---

## 检查点 ✅

- [ ] 理解 Context 百分比的计算公式，知道它按 `context` 算、阈值按 `min(input, context)` 算
- [ ] 能手动触发 `/compact`，认出 `Compaction` 分隔行和用量
- [ ] 压缩后再发一条消息，Context 百分比明显下降
- [ ] 能写出 `compaction.buffer` 和 `keep.tokens`，并说出生效范围
- [ ] 知道 `compaction.background: false` 关的是什么、代价是什么
- [ ] 模型能基于摘要继续对话

---

## 高级配置

### v2.6.3 的 compaction 配置项

`compaction` 下面只有 4 个字段：

| 字段 | 类型 | 默认值 | 作用 |
| --- | --- | --- | --- |
| `auto` | boolean | `true` | 自动压缩开关。`false` 时只有 `/compact` 能压缩，超限报错也不会自动救回 |
| `background` | boolean | `true` | 接近阈值时在后台提前写摘要 |
| `buffer` | `"1%"` 到 `"99%"` 的百分比，或非负整数 | 不填：留出窗口的 15%，且至少 16,000 | 触发压缩前留出的余量，可以写窗口百分比，也可以写 token 数 |
| `keep.tokens` | 非负整数 | `15000` | 摘要旁边原样保留的最近对话量 |

一份完整的示例：

```jsonc
{
  "compaction": {
    "auto": true,                 // 保持自动压缩
    "background": false,          // 关掉后台提前写摘要
    "buffer": "20%",              // 窗口用到 80% 就压缩
    "keep": { "tokens": 20000 }   // 摘要旁多留一点原文
  }
}
```

**关于 `buffer` 的几个细节**：
- 百分比可以带小数，比如 `12.5%`
- 写成 token 数时，如果余量大于等于整个窗口（比如按大模型的数值配到了小模型上），这条设置会被忽略，退回默认的余量规则（窗口的 15%，窗口不小于 32,000 时至少 16,000）
- 调大 `buffer`：压缩更早、更安全，代价是可用上下文变少；调小则相反
- 非法值会被跳过，按默认值处理

### 配置文件写在哪

v2.6.3 按下面的顺序加载配置，后面的覆盖前面的（同一目录里 `opencode.json` 先于 `opencode.jsonc` 加载）：

| 位置 | 说明 |
| --- | --- |
| 集成注入的配置与远程 `.well-known/opencode` | 由登录的集成或组织下发，优先级最低 |
| `~/.config/opencode/opencode.json[c]` | 全局配置（目录可用 `OPENCODE_CONFIG_DIR` 改） |
| `OPENCODE_CONFIG` 指向的文件 | 显式指定的单个文件 |
| 当前目录及上级目录里的 `opencode.json[c]` | 越靠近当前目录优先级越高 |
| 各级 `.opencode/` 目录里的 `opencode.json[c]` | 项目级，排在上面所有文件之后 |
| `~/.config/opencode/project/<项目 ID>/` | 个人项目覆盖目录，需要开启 `project_overlay` 实验开关 |
| `OPENCODE_CONFIG_CONTENT` | 内联 JSON 字符串，仅次于系统托管配置 |
| 系统级托管配置：系统目录（Linux 上是 `/etc/opencode`）、macOS MDM 托管偏好、Windows 组策略注册表 `HKLM\SOFTWARE\Policies\opencode` | 由管理员维护，排在最后，覆盖以上所有；MDM 与组策略高于系统目录（组策略读取为 `v2.6.0` 新增） |

### 旧配置怎么迁移

| 旧写法 | v2.6.3 的处理 |
| --- | --- |
| `compaction.reserved: 30000` | 自动当成 `buffer`；两个都写且值不同时以 `buffer` 为准，并提示冲突 |
| `compaction.preserve_recent_tokens` | 自动当成 `keep.tokens` |
| `compaction.prune` | 不再支持，加载时被忽略并提示 `omitted unsupported legacy setting` |
| `compaction.tail_turns` | 同上 |
| 环境变量 `OPENCODE_DISABLE_AUTOCOMPACT` | v2 源码不再读取，改用 `"auto": false` |
| 环境变量 `OPENCODE_DISABLE_PRUNE` | v2 源码不再读取；裁剪步骤本身已经移除 |

### 关掉自动压缩

```jsonc
{
  "compaction": { "auto": false }   // 只有手动 /compact 才压缩
}
```

注意两点：
- `/compact` 照常可用
- 上下文溢出时 OpenCode 不再自动压缩，会直接把错误显示出来，需要你先手动 `/compact` 再重发

### 给摘要换个便宜模型

摘要不必用最贵的模型。给内置的 `compaction` Agent 指定一个模型即可：

```jsonc
{
  "agents": {
    // 写法是 provider/model，需要的话再加 #variant
    "compaction": { "model": "zhipuai-coding-plan/glm-5.3-flash" }
  }
}
```

摘要必须按固定模板输出，太弱的模型可能一个模板标题都写不出来：OpenCode 会先提醒一次，仍然不合格就算压缩失败。

### 自定义模型上下文限制

如果你想修改某个模型的 context 或 output 限制（例如，想提前触发压缩）。v2.6.3 的 provider 配置键是 `providers`，旧键 `provider` 仍然兼容：

```jsonc
{
  "providers": {
    "openai": {
      "models": {
        "gpt-5.2": {
          // 三个都是可选的整数
          "limit": { "context": 100000, "output": 10000 }
        }
      }
    }
  }
}
```

**示例场景**：
- 原始 GPT-5.2：输入窗口 272,000，阈值 231,200
- 自定义后：输入窗口 100,000，阈值 84,000（余量取 16,000 的保底值）
- 效果：在对话更早期就触发压缩，避免超限

**为什么这样做？**
- 某些模型在高 context 使用率时性能下降
- 你希望更早压缩，保留更多生成空间
- 节省 API 成本（更少的 token 输入）

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 侧栏才 58% 就压缩了 | 模型的 `input` 窗口小于 `context`（如 GPT-5.2、GPT-5.4），阈值按 `input` 算 | 属于正常现象；想晚点压就调小 `buffer` |
| 明明是 1M 窗口的 Claude 模型，才 36 万多 token 就压缩了 | `v2.6.0` 起大于 432k 的 Claude 模型默认收口到 432,000，对齐 Anthropic 的默认值 | 属于预期行为，长会话反而更省钱；想用满窗口见上文「v2.6 起：长上下文模型默认提前收口」 |
| 直连 OpenAI API 时 GPT-5.4 或 GPT-6.1 Sol 才 23 万多就压缩，比以前早很多 | 同样是 `v2.6` 的默认收口：GPT-6.1+ Sol/Terra 为 500k，其余取第一个涨价阶梯点 | 同上，可用 `"-opencode.provider.openai-context-caps"` 退出 |
| 压缩后模型记不住细节 | 保留的原文太少（默认 15,000 token），或摘要漏了要点 | 调大 `keep.tokens`，或压缩后手动补一句关键信息 |
| 压缩了还是超限 | 余量太小，或摘要请求本身被拒 | 调大 `buffer`；摘要请求会自动按 85%、70%、50%、35% 逐级缩小，四级都被拒才会失败 |
| 小窗口本地模型反复出现 `Nothing to compact yet`，回合中止或空回复 | `limit.input − buffer` 的阈值低于系统提示 + 工具定义的大小，窗口里没有可压缩的对话 | 调小 `buffer` 与 `keep.tokens`、提高 `limit.input`，或单次任务设 `auto: false`；见下文专节 |
| 压缩刚完成，Context 里的 token 和百分比不见了 | 侧栏只统计最近一次压缩之后的 AI 回复用量 | 再发一条消息，新数值就会出现 |
| Context 百分比显示不正确 | 模型目录数据过期 | 等下一次目录刷新（每 5 分钟一次），或重启 OpenCode |
| 设了 `auto: false`，超限时直接报错 | 关掉自动压缩后，溢出恢复也一并关闭 | 手动 `/compact` 后重发，或重新打开 `auto` |
| 账单里多出几次摘要请求 | 后台摘要白写了 | 设 `"background": false` |
| 贴图多时报 413 或 Copilot 408 | 请求体过大，不是上下文超长 | 通常会自动裁旧附件重试，仍不行会自动压缩，详见 [2.1d](/2-daily/01d-images) |
| `prune`、`reserved` 写了没反应 | 旧字段：`prune` 已移除，`reserved` 已改名 `buffer` | 按上面的迁移表改写 |

### 小窗口本地模型：`Nothing to compact yet` 反复触发甚至中止回合

用 Ollama / llama.cpp 跑 24k～32k 的小模型，尤其是**无界面的 agent worker**（每个任务一个新会话、整段上下文一次性塞进去）时，会碰到一条看似自相矛盾的报错：

```text
level=WARN  message="background compaction failed" cause="...compaction.unavailable...Nothing to compact yet"
level=ERROR message="Failed to drain Session" cause="Session.StepFailedError: Nothing to compact yet"
```

**原因**：自动压缩的阈值是 `limit.input − buffer`。比如 `limit.input = 24000`、`buffer = 15000`，阈值只剩 9,000 token，而系统提示 + 全部工具定义本身就占 5,000～8,000——第一条消息刚发出去就「到阈值」，可窗口里**没有可压缩的对话**；当压缩器找不到任何可摘要的文本时，就直接抛出 `compaction.unavailable: Nothing to compact yet`（`NOTHING_TO_COMPACT`，`packages/core/src/session/compaction.ts`）。两种典型后果：整轮直接中止、没有任何回复；或每 50 秒左右反复触发一次压缩，最后以一条**空的** assistant 消息收尾（`finish: "stop"`，`content: []`），界面不报错。

**处理**（第 1 条为报告者实测有效的组合，其余按源码推导）：

1. **换更大的窗口 + 百分比余量**：把 `limit` 提到 `context: 49152`、`input: 32000`、`output: 16000`，并把 `compaction.buffer` 设成百分比 `"15%"`，让阈值随窗口缩放（#69634 报告者用这组配置彻底消失）；
2. 没法换模型时，把 `buffer` 调小到窗口的 8%～10%，或直接给 token 数（如 `"buffer": 3000`），让阈值落在「系统提示之后仍有对话可压」的位置；
3. 同时调小 `keep.tokens`：默认 15,000 不会随阈值自动收缩，小窗口下等于把整段对话都当成「保留尾部」；
4. 无人值守、单次任务、不需要多轮记忆的 worker 直接关掉自动压缩：`"compaction": { "auto": false }`（`auto` 关闭后只有手动 `/compact` 会压缩，超限直接报错），由任务脚本自己控制上下文长度。

```jsonc
{
  "compaction": { "auto": true, "buffer": 3000, "keep": { "tokens": 2000 } }
}
```

> 上游状态：[#69634](https://github.com/anomalyco/opencode/issues/69634) 截至 `v2.7.0` 仍为 Open（2026-12-29 仍有人在 `2.6.7` 复现），尚无修复 PR 合并；`v2.7.0` 已合并的 [#72456](https://github.com/anomalyco/opencode/pull/72456) 只修复了「小 `buffer` 把摘要输出截断」，与这里的触发阈值问题无关。

### 压缩摘要质量不高

摘要提示是固定的，里面明确要求保留精确的文件路径、符号、命令和错误字符串，所以这些通常不会丢，丢的往往是过程性细节。如果你发现压缩质量不好：

1. **检查原始对话质量**：过于分散的对话难以总结
2. **手动补充摘要**：压缩后手动输入 "总结补充：..."
3. **换个模型**：默认用当前对话的模型，可以给 `compaction` Agent 单独配一个

### 压缩后忘记上下文

压缩后的摘要虽然结构化，但无法包含所有细节。如果你发现模型忘记重要信息：

1. **手动补充**：在压缩后输入关键信息的总结
2. **调大保留量**：把 `keep.tokens` 调大，让更多最近原文留在摘要旁边
3. **重启对话**：从头开始，但会丢失所有历史
4. **接管摘要**：进阶做法是用插件注册 `compaction` 钩子，改写摘要请求甚至直接提供摘要，Hook 的写法见 [5.12c Hook 教程](/5-advanced/12c-hooks)

---

## 本课小结

你学会了：

1. **Context 百分比**：`(input + output + reasoning + cache.read + cache.write) / limit.context`，取自最后一条 AI 回复
2. **自动压缩阈值**：`min(input, context)` 减去「窗口的 15%，且至少 16,000」，所以侧栏百分比和真实阈值可能对不上
3. **压缩产物**：一份结构化摘要加上最近 `keep` 个 token 的原文，合成一条 checkpoint；数据库不删
4. **三种触发**：`auto`、`overflow`、`manual`；关掉 `auto` 后只剩手动
5. **后台压缩**（v2.3.1 起默认开）：距阈值 60,000 token 内提前写摘要，白写的照样计费，`"background": false` 可关
6. **媒体瘦身**（v2.4.6 起）：附件超限或请求体过大先裁旧附件，单步最多 4 次，再回退到压缩
7. **配置项**：`auto`、`background`、`buffer`、`keep.tokens`；`reserved`、`preserve_recent_tokens` 自动迁移，`prune` 已移除
8. **自定义模型限制**：在 `providers.<id>.models.<model>.limit` 中覆盖 `context`、`input`、`output`
9. **v2.6 默认上限**：大于 432k 的 Claude 模型上限 `432,000`、约 `367,200` 触发压缩；直连 OpenAI 的 GPT-6.1+ Sol/Terra 上限 `500,000`，更早的 Sol/Terra 和 Astra 为 `272,000`，其他按量计费 GPT 模型取第一个涨价阶梯点。用 `"-opencode.provider.claude-context-caps"` / `"-opencode.provider.openai-context-caps"` 退出；手动配置的 `limit` 不超过默认上限时同样会被保留
10. **TUI 折叠开关**：TUI 的 Fold compactions 实验（默认关闭）可将已完成的压缩折成一行（`v2.6.0`～`v2.6.6` 曾有的 `idle_compaction` 实验已在 `v2.6.7` 移除）

---

## 下一课预告

> 下一课我们学习 **[5.21 思考深度配置](./21-thinking-depth)**。
>
> 你会学到：
> - 为单个模型设置思考预算
> - 用变体机制控制推理深度
> - 用 <kbd>Ctrl</kbd>+<kbd>T</kbd> 快速切换

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.6.3`（所有链接均绑定至 `v2.6.3` tag 精确行号）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 压缩配置 Schema（`auto` / `background` / `keep` / `buffer`） | [`packages/schema/src/config/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/compaction.ts#L6-L27) | 6-27 |
| 旧字段迁移（`reserved`、`preserve_recent_tokens`、`prune`） | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L389-L447) | 389-447 |
| 配置写入运行时设置 | [`packages/core/src/config/plugin/observers.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/observers.ts#L72-L82) | 72-82 |
| 默认设置（`auto`、`keep` 15,000、`background`） | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L304-L312) | 304-312 |
| 阈值计算 `calculateCeiling()` / `inputWindow()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L1359-L1367) · [`#L1381-L1382`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L1381-L1382) | 1359-1367, 1381-1382 |
| 用量估算 `estimatePrompt()` / `promptTokens` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L1322-L1352) · [`#L1172-L1173`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L1172-L1173) | 1322-1352, 1172-1173 |
| 到期判断 `due()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L596-L605) | 596-605 |
| 三种触发类型与压缩入口 `compact()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L74-L79) · [`#L382-L423`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L382-L423) | 74-79, 382-423 |
| 后台摘要 `precompute()` 与 `startSummary()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L425-L455) · [`#L486-L556`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L486-L556) | 425-455, 486-556 |
| 换入后台摘要 `usePrecomputed()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L564-L594) | 564-594 |
| `idle_compaction`：触发条件 `idleAnchor()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L338-L354) | 338-354 |
| `idle_compaction`：时间窗 `idleWindow()`、`prepareIdle()` 与冷恢复 `resume()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L356-L380) · [`#L457-L484`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L457-L484) | 356-380, 457-484 |
| `idle_compaction` 标志定义与说明 | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/flag.ts#L40-L41) | 40-41 |
| 一轮结束时触发空闲摘要、下一条提示前换入 | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/llm.ts#L453-L460) · [`#L224-L228`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/llm.ts#L224-L228) | 453-460, 224-228 |
| 关键常量（`SHRINK_STEPS`、`RESERVE_SHARE`、`RESERVE_MIN`、`UNKNOWN_WINDOW`、`PRECOMPUTE_LEAD` 等） | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L152-L203) | 152-203 |
| 摘要模板与规则 | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L205-L245) | 205-245 |
| 摘要模型选择 `selectModel()`（未知窗口按 `UNKNOWN_WINDOW` 定目标） | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L315-L335) | 315-335 |
| 摘要请求 `summarize()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L627-L711) | 627-711 |
| 原生压缩 `compactNatively()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L725-L765) | 725-765 |
| 拒收后的发送与降级 `deliver()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L780-L872) | 780-872 |
| 逐级缩短对话 `flattenAndDropOldest()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L886-L954) | 886-954 |
| Claude 默认上限 432,000（`opencode.provider.claude-context-caps`） | [`packages/core/src/plugin/provider/claude-context-caps.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/claude-context-caps.ts#L6-L26) | 6-26 |
| OpenAI 默认上限 500,000 / 272,000 与阶梯涨价点（`opencode.provider.openai-context-caps`） | [`packages/core/src/plugin/provider/openai-context-caps.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai-context-caps.ts#L14-L81) | 14-81 |
| 按 id 禁用内置插件（`plugins` 里的 `-id`） | [`packages/core/src/plugin/supervisor.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/supervisor.ts#L34-L40) · [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L307-L309) | 34-40, 307-309 |
| 媒体裁剪恢复与溢出转压缩 | [`packages/core/src/session/runner/step.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/step.ts#L253-L280) | 253-280 |
| 发请求前的自动压缩检查与 `MAX_MEDIA_RECOVERIES = 4` | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/llm.ts#L46-L46) · [`#L320-L349`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/llm.ts#L320-L349) | 46, 320-349 |
| 报错分类（`media-limit`、`payload-too-large`、Copilot 408） | [`packages/ai/src/provider-error.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/provider-error.ts#L51-L79) · [`#L242-L289`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/provider-error.ts#L242-L289) | 51-79, 242-289 |
| 媒体上限的学习与清空 | [`packages/core/src/session/media-limit.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/media-limit.ts#L125-L163) | 125-163 |
| 默认媒体预算与 `boundMedia()` | [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/model-request.ts#L53-L60) · [`#L375-L409`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/model-request.ts#L375-L409) | 53-60, 375-409 |
| checkpoint 的渲染格式 | [`packages/core/src/session/runner/to-llm-message.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/to-llm-message.ts#L401-L440) | 401-440 |
| 历史只从最新 checkpoint 读起 | [`packages/core/src/session/history.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/history.ts#L240-L298) | 240-298 |
| checkpoint 里的后台任务列表（`compaction_jobs` 开关） | [`packages/core/src/session/compaction-background.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction-background.ts#L10-L55) | 10-55 |
| checkpoint 里的子代理列表 | [`packages/core/src/session/compaction-subagents.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction-subagents.ts#L1-L30) | 1-30 |
| 隐藏的 Compaction Agent | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/agent.ts#L104-L108) | 104-108 |
| Agent 配置 Schema 与覆盖逻辑 | [`packages/schema/src/config/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/agent.ts#L11-L27) · [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/agent.ts#L74-L106) | 11-27, 74-106 |
| 模型目录来源、5 分钟刷新与内置快照 | [`packages/core/src/models-dev.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/models-dev.ts#L900-L903) · [`#L1066-L1066`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/models-dev.ts#L1066-L1066) · [`#L1215-L1266`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/models-dev.ts#L1215-L1266) | 900-903, 1066, 1215-1266 |
| 内置模型快照 | [`packages/core/src/models-dev/snapshot.txt`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/models-dev/snapshot.txt) | 全文件 |
| 模型 `limit` 覆盖（`context` / `input` / `output`） | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L54-L58) · [`#L127-L127`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L127-L127) · [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/provider.ts#L93-L98) | 54-58, 127, 93-98 |
| 配置加载顺序 | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L362-L445) | 362-445 |
| 托管配置来源（macOS MDM、Windows 组策略） | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L18-L21) · [`#L69-L69`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L69-L69) | 18-21, 69 |
| TUI Context 百分比 | [`packages/tui/src/feature-plugins/sidebar/context.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/feature-plugins/sidebar/context.tsx#L10-L45) · [`packages/tui/src/util/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/util/session.ts#L47-L76) | 10-45, 47-76 |
| TUI `/compact` 命令与 Leader 键 | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/index.tsx#L1394-L1417) · [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L41-L41) · [`#L132-L132`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L132-L132) | 1394-1417, 41, 132 |
| TUI 压缩分隔行（含折叠）与排队提示 | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/index.tsx#L2566-L2647) · [`#L2683-L2694`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/index.tsx#L2683-L2694) | 2566-2647, 2683-2694 |
| TUI Fold compactions 实验开关 | [`packages/tui/src/component/dialog-experiments.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-experiments.tsx#L44-L48) · [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L430-L434) | 44-48, 430-434 |
| Desktop `/compact` 命令 | [`packages/desktop/apps/desktop/src/shell/commands/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/commands/mod.rs#L316-L321) | 316-321 |

**关键常量**：
- `RESERVE_SHARE = 0.15`：未配置 `buffer` 时留出的窗口比例
- `RESERVE_MIN = 16_000`：余量的保底值（窗口不小于 32,000 时生效）
- `UNKNOWN_WINDOW = 200_000`：模型窗口未知时，摘要请求按它来定目标大小（`v2.6.3`）
- `PRECOMPUTE_LEAD = 60_000`：距阈值多少 token 时开始写后台摘要
- `PRECOMPUTED_TAIL_SHARE = 0.4`：摘要之后的新增内容超过预算的这个比例就作废重写
- `PRECOMPUTE_MAX_FAILURES = 2`：自上次压缩以来累计失败几次后暂停后台摘要
- `context = 432_000`：Claude 模型的默认上限（`claude-context-caps.ts`）
- `currentInput = 500_000` / `legacyInput = 272_000`：OpenAI 模型的两档默认输入上限（`openai-context-caps.ts`）
- `200_000`：`idle_compaction` 要求的最后一条回复最少输入 token（`idleAnchor()`）
- `SHRINK_STEPS = [0.85, 0.7, 0.5, 0.35]`：摘要请求被拒后逐次缩小的目标比例（溢出压缩的初始预算也取首项 0.85）
- `MAX_MEDIA_RECOVERIES = 4`：单步最多裁剪媒体重试次数

**关键函数**：
- `calculateCeiling(limit, buffer)`：算出自动压缩的阈值
- `inputWindow(limit)`：输入窗口 `min(input, context)`，两个上限插件都用它判断是否收口
- `due(context, ceiling, estimate)`：判断用量是否到了阈值
- `precompute()` / `startSummary()`：在后台提前写摘要并暂存
- `idleAnchor()` / `idleWindow()` / `resume()`：`idle_compaction` 的条件判断、时间窗与冷恢复换入
- `usePrecomputed()`：到期时换入后台摘要，不合适就丢弃
- `cap()` / `standardInput()`：OpenAI 上限插件里按型号选 500k / 272k，或取目录里第一个涨价阶梯点
- `boundMedia()`：按默认和学到的上限，把最旧的内联媒体换成占位提示
- `recordCountFailure()` / `recordPayloadFailure()`：从厂商的拒收报错里学出媒体数量和字节上限

</details>
