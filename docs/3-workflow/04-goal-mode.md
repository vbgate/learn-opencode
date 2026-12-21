---
title: "目标驱动与后台并发：/goal 与后台 Subagents"
subtitle: "让 OpenCode v2 自主推进复杂任务、并发拆活并自动验收"
course: "OpenCode 中文实战课"
stage: "第三阶段"
lesson: "3.4"
duration: "24 分钟"
practice: "25 分钟"
level: "进阶"
description: "学会用 OpenCode v2 自主推进复杂任务：掌握 /goal 目标模式、独立 Reviewer 五态验收与 6 重安全刹车，驾驭默认两层的后台并发 Subagents 与超时 Shell 自动转后台，并跑通重构、补测试与验收的端到端实战。"
tags:
  - "goal"
  - "目标模式"
  - "Subagent"
  - "后台并发"
  - "Shell 超时转后台"
  - "OpenCode v2"
prerequisite:
  - "3.1 Plan vs Build"
  - "3.2 认识 Agent"
  - "3.3 项目初始化"
---

# 目标驱动与后台并发：`/goal` 与后台 Subagents

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/3-workflow/goal-mode-notes.mini.webp"
     alt="目标驱动与后台并发学霸笔记"
     data-zoom-src="/images/3-workflow/goal-mode-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

> 💡 **一句话总结**：在 OpenCode v2 里，`/goal` 负责盯进度和验收，后台 Subagents 负责并发拆活，超时 Shell 自动转后台负责兜住长耗时构建测试，三者配合让 AI 从「问一句动一下」变成「交个目标就能自主推进到底」。

改一个跨 10 个文件的模块，你是不是经常干着「监工」的活？AI 刚改完前 3 个文件就停下来问你「要不要继续」；你让它顺手跑个全量测试，结果测试跑到 2 分钟被强行掐断；你想同时让它查调用点、写代码、补单测，它却只能排队一个一个等。

**`/goal` 目标模式**、**默认后台并发 Subagents** 与 **超时 Shell 自动转后台**，是 OpenCode v2（本文基于 `v2.6.3` 源码核验）为解决「长链路复杂任务」打造的三件核心武器。只要一句话下达清晰目标，OpenCode 就能自己拆分子任务并发推进、等长耗时测试跑完、并由独立 Reviewer 对照真实终端输出反复把关，直到全部达标才收工：

```text
/goal 把 src/utils/ 下零散的日期格式化函数统一收敛到 src/lib/date.ts，更新全项目引用，补齐时区和非法输入单测，并确保 pnpm typecheck && pnpm test 全部通过
```

本课会带你弄清楚这套机制的底层分工、控制面板与安全刹车，再亲手跑通一次完整的重构与验收实战。

---

## 学完你能做什么

- 看懂 `/goal`、后台并发 Subagents 与超时 Shell 转后台如何组合成 v2 的自主推进闭环
- 熟练使用 `/goal <objective> | pause | resume | clear` 控制目标生命周期，并在 TUI 与 Desktop 中随时查看和接管
- 理解独立 Reviewer 的「只认实证」规则、`done / continue / blocked / paused / wait` 5 种判定状态以及 6 重防失控刹车机制
- 合理拆分并行后台 Subagents，做到多路提速又避免多人同时改烂同一个文件
- 摸透前台 Shell 默认 `120` 秒、最长 10 分钟的超时转后台，`timeout: 0` 真实含义，`Ctrl+B` 手动转后台，以及在 Desktop 活动胶囊实时看日志和停命令的方法
- 清楚哪些任务绝不该开 `/goal`，并用 6 条实用技巧把 Token 消耗控在合理范围

---

## 你现在的困境

- 面对需要改多处代码、跑测试、修报错的复杂任务，你得守在屏幕前不停敲「继续」「把报错修掉再跑一遍」
- 派出去一个子代理查代码，主会话就被卡死干等，什么也干不了
- 全量测试、编译或 Docker 构建经常超过 2 分钟，超时直接被杀，前功尽弃
- 想放手让 AI 自己多跑几轮，又怕它原地死循环把 API 额度一夜烧穿，或者电脑重启后偷偷乱改代码

---

## 什么时候用这一招

- 当你需要：把一件**边界清晰、有明确验收命令**的中大型任务交给 OpenCode 自主推进（比如模块重构、补齐测试覆盖、批量迁移 API、修一串类型报错）
- 而且不想：每跑完一小步就被迫人工催一次，或者被慢构建卡住整个对话节奏

---

## 🎒 开始前的准备

- [ ] 已升级到 OpenCode `v2.3.1` 或更高版本，推荐使用 `v2.6.3+`（Desktop 的 `/goal` 悬浮胶囊需 `v2.4.0+`；升级方法见 [1.5 版本更新](../1-start/05-update)）
- [ ] 已学完 [3.1 Plan vs Build](./01-plan-build)、[3.2 认识 Agent](./02-agents) 和 [3.3 项目初始化](./03-init)
- [ ] 手头有一个用 Git 管理的项目仓库（方便实操后审查 Diff 或一键回滚）

先确认当前 OpenCode 版本：

```bash
# 确认当前版本为 v2.6.3 或更高
opencode --version
```

**你应该看到**：输出 `2.6.3`（或更高版本）。

---

## 核心思路：OpenCode v2 自主推进的「铁三角」

在 OpenCode v1 时代，AI 默认是「单轮同步」工作模式：模型回答完就停，调用子代理会堵住主线程，命令跑超 2 分钟直接强杀。想让它做完一件 15 分钟的工程活，只能靠你不断手动续命。

OpenCode v2 把底层执行引擎换成了**事件驱动 + 后台任务 + 空闲钩子**架构，三个关键能力环环相扣，组成了自主推进的「铁三角」：

```text
                         ┌──────────────────────────────────────────┐
                         │  1. /goal 目标模式 (v2.2.1 引入)          │
                         │  挂在会话空闲前的 experimental.idle 钩子   │
                         │  → 独立 Reviewer 凭实证决定继续/等待/完成  │
                         └────────────────────┬─────────────────────┘
                                              │
                   等待直接子任务完成不空判 ↙   ↘ 遇到后台 Shell 可选 "wait"
                                              │
        ┌─────────────────────────────────────┴─────────────────────────────────────┐
        ▼                                                                           ▼
┌──────────────────────────────────────────┐   ┌──────────────────────────────────────────┐
│ 2. 后台并发 Subagents (v2.3.0 默认开启)   │   │ 3. 超时 Shell 自动转后台 (v2.3.1 默认开启) │
│ · 调用立即返回 sessionID，主会话不卡住    │   │ · 前台默认 120s，最长 10 分钟后转后台     │
│ · 可同时派发多个子代理并行干活            │   │ · 也可随时按 Ctrl+B 手动提前送入后台      │
│ · 空闲后自动发 <background-result> 唤醒  │   │ · 结束后自动发 <background-result> 回传  │
└──────────────────────────────────────────┘   └──────────────────────────────────────────┘
```

这三者之所以能严丝合缝地配合，核心在于会话引擎的一套统一唤醒机制：

1. **派活不阻塞**：主 Agent 调用 `subagent` 会立刻拿到子会话 ID；前台 `shell` 命令跑过等待时限（默认 `120` 秒，最长 10 分钟），或者你按了 `Ctrl+B`，也会转入后台。主 Agent 可以接着处理不依赖它的任务，没活可干时直接结束本轮。
2. **完事自动回传**：无论是子代理进入空闲，还是后台 Shell 执行退出，系统都会自动把结果包装成 `<background-result ...>` 消息塞进父会话收件箱，并主动唤醒父会话继续推进。
3. **空闲才拉 Reviewer 验收**：每当主会话准备彻底停下来（进入空闲前），运行器会触发 `experimental.idle` 钩子把控制权交给 `/goal` 插件。此时 `/goal` 先扫一眼当前有没有正在跑的直接子代理/脚本/媒体任务：如果有，它直接安静退让，绝不浪费一次 Reviewer 调用；等所有结果回齐，再请 Reviewer 对照真实证据做最终裁决。

::: info 🤔 什么是 Stop-hook 和 `<background-result>`？
- **Stop-hook（空闲拦截钩子）**：可以把 `/goal` 理解成守在「收工打卡机」旁的质检员。AI 每次觉得「我干完了，准备下班」时，都得先经过它检查；合格放行，漏项就发一张返工单把 AI 叫回去继续干。
- **`<background-result>`（后台回传通知）**：后台子代理或 Shell 跑完后，OpenCode 自动生成的一段结构化系统消息（`kind="subagent"` 或 `kind="shell"`），直接送到主会话里把 AI 叫醒，所以主 Agent 完全不需要靠 `sleep` 死等。
:::

---

## 一、`/goal` 目标模式全解：只认实证的自主推进引擎

### 什么是 `/goal`？

**`/goal`** 是 OpenCode 内置的目标驱动插件（插件 ID 为 `opencode.goal`，于 `v2.2.1` 推出）。它为当前会话绑定一个明确目标，在每轮对话即将结束时唤醒独立 Reviewer 检查真实工具输出，自动驱动 Agent 持续推进，直到目标被证据验证达成、遇到必须人工决策的阻塞，或触发安全上限自动暂停。

几个容易忽略的基础特性先记住：

- **仅作用于当前会话**：目标按 `session:<sessionID>` 独立存储，**子代理会话和 Fork 出来的分支会话都不会继承父会话的 `/goal`**，避免子代理自己陷入无限循环。
- **支持中英文引号**：`/goal "修完所有类型报错"`、`/goal “修完所有类型报错”` 和 `/goal 修完所有类型报错` 效果完全等价，系统会自动剥掉外层配对引号。
- **自动起标题**：如果这是个刚开的新会话（还没有自定义标题），`/goal` 会自动截取目标前 `60` 个字符作为会话标题。
- **支持携带附件**：输入 `/goal` 时你一样可以 `@文件`、指定 `@agent` 或带入 Skill；不带附件时，时间线只会显示一条精简的 `Goal: ...` 通知行（最多展示 `120` 字符），不会把内部启动提示词刷满屏。

### `/goal` 完整命令语法

| 命令 | 作用 | 行为细节 |
| --- | --- | --- |
| `/goal <目标描述>` | 开启新目标（覆盖同会话旧目标） | 长度上限 `4,000` 字符；初始化 `rounds = 0`、`maxRounds = 50`，并发送开工指令让 Agent 立刻动手 |
| `/goal` | 查看当前目标状态 | 不带参数时返回当前状态（`Goal active` / `Goal paused` / `Goal achieved`）、目标文本、最近一次判定原因和用法提示 |
| `/goal pause` | 暂停当前运行中的目标 | 立刻把状态置为 `paused`（原因记为 `Paused by the user`）；**用户命令优先级最高**，哪怕 Reviewer 正在评审中也会让位于你的暂停指令 |
| `/goal resume` | 恢复已暂停的目标 | 重新激活目标、绑定当前服务进程，并**把轮数计数重置为 `1`（开启新一轮 50 轮预算）**，自动向 Agent 发送续跑指令 |
| `/goal clear` | 彻底清除当前会话的目标 | 删除该会话存储的目标记录，TUI 底部图标和 Desktop 胶囊同步消失 |

> 子命令 `pause`、`resume`、`clear` 不区分大小写，输入 `/goal PAUSE` 同样生效。

### 独立 Reviewer 验收机制与 5 种判定状态

每次主会话做完一轮工作准备进入空闲，而且名下没有直接运行的后台 Subagent、图片/视频生成或 Code Mode 脚本时，`/goal` 插件就会调用一次独立的评审请求（`ctx.session.generate`），让模型临时切换身份：

1. **严禁越界干活**：评审提示词第一句就划清界限：不再扮演助手，不继续干活，不调用任何工具，只输出单行 JSON 裁决。
2. **口说无凭，只认实证**：不管助手在上一轮嘴上说得多笃定（「我已经修好了，测试应该能过」），Reviewer 被明确要求**只信对话里真实可见的工具结果、命令输出和文件内容**。拿不出实证就不算完成。
3. **防提示词注入隔离**：用户写进 `/goal` 的目标会被转义后包在 `<untrusted_objective>...</untrusted_objective>` 标签里，Reviewer 会把对话内容和目标都当作「待检查的数据」，忽略里面任何试图诱导它直接判 `done` 的文字。
4. **遇上下文溢出自动压缩重试**：如果会话太长导致 Reviewer 请求触发 `context-overflow`，插件会自动触发一次会话压缩（`ctx.session.compact`）再重评（同一轮最多自动压缩一次；若压缩后依然溢出则直接安全暂停）。
5. **压缩后不破坏 Prompt 缓存**：历史被压缩后，原始目标可能不在当前窗口里了。`/goal` 会在下一步开始前检查压缩之后的上下文，找不到目标就补一条 `<system-update>` 目标提醒。`v2.6.3` 起这条提醒是**写进历史的持久消息**，压缩后只补一次，位置从此固定。后面的每一步、每次 Reviewer 评审和再次压缩看到的前缀都一样，缓存断点不会跟着每一步往后挪，也就不会每轮都按未缓存输入重新计费。

Reviewer 只能输出以下 **5 种判定状态**之一：

| 判定 (`verdict`) | 触发条件 | 系统接下来的动作 | 目标最终状态 |
| --- | --- | --- | --- |
| **`done`** | 对话中的真实证据表明**整个目标**已全部满足（拿不准时禁止判 `done`，必须选 `continue`） | 结束循环，记录验收依据到 `reason` | `complete`（已达成） |
| **`continue`** | 还有遗漏、报错未修或缺少验证证据，附带 `reason` 与可选 `next_step` | 推进轮数 `rounds + 1`，通过停滞检测后注入一条**对时间线隐藏的续推消息**让 Agent 按 `next_step` 接着干 | 保持 `active` |
| **`blocked`** | 缺少只有人能提供的决策、密钥、人工操作，或目标客观上无法达成（进展慢不算阻塞） | 停止续推，把需要你介入的原因记入 `reason` | `paused`（已暂停） |
| **`paused`** | 你在最新一条消息里明确要求停止、暂停或放弃当前目标 | 尊重你的意图停止循环 | `paused`（已暂停） |
| **`wait`** | **仅当当前会话自身有后台 Shell 仍在运行时才开放**，且目标结果确实依赖该命令输出（明确禁止等待 dev server 这类常驻服务） | 本次不推进轮数、不改状态，静候该后台 Shell 跑完发回 `<background-result>` 后再次评审 | 保持 `active` |

::: tip 💡 为什么看不到每轮自动续推的那句「请继续」？
续推消息以 `synthetic` 方式发送且刻意省略 `description`，不会在对话时间线里刷屏占位。你想知道 `/goal` 现在跑到哪一步、Reviewer 上次怎么点评的，看 TUI 底部状态或 Desktop 输入框上方胶囊就行。
:::

::: info 🤔 等 CI、PR 或 Slack 回复，而不是等自己的命令？
`wait` 这个判定只认当前会话自己的后台 Shell。要等的是外部事件（GitHub PR 的检查结果、Actions 运行、Slack 线程回复、MCP 事件），就用 `console_watch.watch` 工具：事件变化时它会带着更新唤醒会话，`/goal` 的循环接着往下走。

`v2.6.3` 把两条规则写进了工具描述：

- **重复监听同一目标，更新而不新建。** 对同一个目标再次调用 `watch`，会更新已有的那条监听、返回它的 ID 并续期。
- **`unattended: true` 立即生效。** 对已有的监听传 `unattended: true` 会马上应用，并且一直留在那条监听上。后面再调用时不传或传 `false`，都改不掉已有的设置。`unattended` 适合无人值守的路由型会话，它的更新不受「用户上次提问后最多唤醒 20 次」的限制，但 10 分钟内仍最多 5 次。

`console_watch.*` 要同时满足三个条件才出现：连上 OpenCode Console、Console 下发的配置说工作区启用了事件监听、`console_watches` 开关打开。
:::

### 6 重安全刹车机制：放手也不怕失控

把任务交给 AI 自主循环，你最担心的肯定是「万一卡死循环烧光额度怎么办」或者「重启电脑后它自己又接着改代码怎么办」。OpenCode 在 `packages/core/src/plugin/goal.ts` 里直接写死了 6 道硬核刹车：

| 刹车项 | 源码常量 / 规则 | 触发后果与保护意图 |
| --- | --- | --- |
| **1. 目标长度上限** | `MAX_OBJECTIVE = 4_000` 字符 | 下达 `/goal` 时超长直接拒绝报错，防止巨型目标把上下文撑爆 |
| **2. 最大续推轮数** | `MAX_ROUNDS = 50` 轮 | 单个周期最多自动续推 `50` 轮，到顶自动暂停（`Reached the limit of 50 rounds`）；确认没跑偏可用 `/goal resume` 开启新预算 |
| **3. 连续停滞检测** | `MAX_STALLS = 3` 轮 | 每轮如果满足「Reviewer 给出的 `reason`（忽略大小写和多余空白后）与上一轮完全一致」**或**「回看历史，自上次开工/续推后既没有工具调用，也没有完成过一次压缩（`round()` 返回的 `progress` 为 `false`）」，停滞计数加 1（有实质进展自动归零）；连续 `3` 轮原地打转立刻自动暂停（`Not making progress: ...`） |
| **4. 后台等待看门狗** | `WAIT_LIMIT = 30 分钟` | 目标处于 `active` 且空闲等待后台工作时，启动 30 分钟倒计时；如果挂死的子代理或永不退出的命令让整个会话树 30 分钟毫无动静，自动暂停。反过来，只要任何下级子代理还在正常执行步骤，系统会沿父会话链自动刷新计时器，绝不误杀认真干活的耗时子代理 |
| **5. 进程重启自动暂停** | 每次启动生成独立 `boot` UUID | 服务关闭时目标保留 `active`，但新进程启动后扫描存储和触发空闲钩子时，只要发现 `goal.boot !== 当前进程 boot`，立刻自动暂停（`The server restarted while the goal was active`），绝不盲目自动复跑，等你确认后再 `/goal resume` |
| **6. 异常与人工打断即停** | 监听会话执行与评审结果 | 只要你手动中断执行（按 `Esc` / 停止按钮）、会话执行报错，或者 Reviewer 连续两次返回无效 JSON、发生异常，目标都会立刻自动暂停 |

### 在 TUI 与 Desktop 中的状态展示与控制

不管是终端还是桌面端，`/goal` 状态都通过统一的 `opencode.goal` RPC（`get` 与 `changed` 事件）实时同步。你在 TUI 里暂停，Desktop 上的胶囊会跟着马上变色。

#### 在 TUI 中查看与操作

Prompt 底部状态栏右侧（紧挨着后台活跃任务计数）会固定显示目标状态图标：

```text
↓ 2 subagents · 1 shell · ◎ goal · 38.4k (19%) · $0.42 · 81% cache · $0.12 sub        ctrl+p commands
                          ▲
            鼠标点击这里打开 Goal 详情弹窗
```

`v2.6.3` 的底栏在上下文和花费之后多了两段：`81% cache` 是最近一步的 Prompt Cache 命中率，`$0.12 sub` 是子代理的花费（会话树总花费减去本会话自身的部分）。终端太窄时，会先收起这两段，再收起上下文和花费。

三种状态样式一眼分清：

- **`◎ goal`**（中性灰）：目标进行中
- **`◎ goal paused`**（警告色）：目标已暂停（点击可看暂停原因）
- **`◎ goal met`**（绿色）：目标已验收达成

点击底部 `◎ goal ...` 打开 **Goal Dialog** 后，可以看到完整目标正文、状态（`Active` / `Paused` / `Met`）和最新一次 `reason`，并且支持纯键盘快捷控制：

| 快捷键 | 作用 |
| --- | --- |
| `p` | 暂停目标（仅 `Active` 时可用） |
| `r` | 恢复目标（仅 `Paused` 时可用） |
| `x` | 清除目标并关闭弹窗 |
| `↑` / `↓` 或 `k` / `j` | 上下滚动长目标文本（还支持 `PageUp` / `PageDown`、`Home` / `End`） |
| `Esc` | 关闭弹窗 |

#### 在 OpenCode Desktop 中查看与操作

Desktop 内置的 Goal 插件会在输入框上方的活动行里放一条专属胶囊，和后台活动胶囊并排，排在它和待办胶囊之后：

```text
┌───────────────────────────┐  ┌─────────────────────┐
│ ● 2 个子智能体 · 1 个 Shell │  │ ◎ Following goal    │  ← 悬浮胶囊行
└───────────────────────────┘  └─────────────────────┘
┌────────────────────────────────────────────────────────────────────────┐
│ > 随时可以直接发消息插话，或输入 /goal pause 暂停...                      │
└────────────────────────────────────────────────────────────────────────┘
```

- **胶囊三种状态**：`Following goal`（进行中，带主题强调色图标）、`Goal paused`（已暂停，警告色）、`Goal reached`（已达成，绿色）。
- **点击胶囊展开浮层面板**：直接展示完整目标、当前状态（`Active` / `Paused` / `Finished`）、Reviewer 最新点评或暂停原因，底部提供按钮：
  - 进行中：显示 **Pause**（暂停）和红色 **Clear**（清除）
  - 已暂停：显示 **Resume**（恢复）和红色 **Clear**（清除）
  - 已达成：只显示 **Dismiss**（收起胶囊，因为目标已结束不需要「停止」）
- **防误操作设计**：点击按钮期间会自动置灰防重复提交（15 秒命令超时保护），切走再切回会话时能无闪烁显示缓存状态并自动刷新。

---

<AdInArticle />

## 二、后台并发 Subagents（`v2.3.0` 起默认开启）：一人带一队并行推进

在 [3.2 认识 Agent](./02-agents) 里，你已经认识了 `Explore`（只读探索）和 `General`（通用多步执行）这两个内置子代理。从 `v2.3.0` 开始，OpenCode 彻底把所有 Subagent 改成了**默认且始终后台并发运行**。

### 后台 Subagent 是怎么工作的？

当主 Agent 调用 `subagent` 工具派发任务时，底层会发生 4 件事：

1. **秒返回不卡主线程**：系统创建一个独立上下文的子会话，以 `background: true` 启动后台作业，立刻向主 Agent 返回 `{ sessionID, status: "running" }`。
2. **禁止空等与轮询**：工具返回明确告诫主 Agent 不要 `sleep`、不要反复查询子代理进度，而是接着做不重叠的活，或者一口气再派几个并行子代理，自己手头没活就直接结束回复。
3. **空闲即刻回传唤醒**：子代理跑完一轮进入空闲（或出错/被取消）时，`SubagentReport` 会抓取它本轮最后的回复正文，打包成 `<background-result kind="subagent" sessionID="..." state="completed" description="...">` 注入父会话并自动唤醒主 Agent 汇总下一步。
4. **带着后台任务的二次汇报**：如果某个子代理回复完了，但它自己名下还有没跑完的后台 Shell，通知里的 `state` 会标成 `"running"`，正文末尾附上 `Background work still running:` 清单；等那些后台 Shell 跑完后，子代理会再次醒来处理并向父会话补发后续汇报。

还有两个实用的细节：

- **随时追加指令（Follow-up）**：主 Agent 只要把之前拿到的 `sessionID` 传回 `subagent` 工具，就能给**已完成甚至正在运行中**的子代理补充新要求（追发给运行中的子代理会直接汇入当前这轮执行），甚至可以在追问时切换它的 Agent 类型或模型。
- **防套娃深度限制**：`v2.6.3` 起 `experimental.subagent_depth` 默认是 `2`，也就是「主会话 → 子代理 → 孙代理」两层开箱即用，内置的 `general` 子代理也能再派生子代理（`explore` 是只读代理，仍然禁止派生）。孙代理不能再往下派。需要三层或更深时，在 `opencode.json` 里调高它：

```jsonc title="opencode.json"
{
  "experimental": {
    "subagent_depth": 3   // 允许「主会话 → 子代理 → 孙代理 → 曾孙代理」三层嵌套（默认为 2）
  }
}
```

### 在 TUI 与 Desktop 中旁观和中断后台子代理

并发跑着两三个子代理时，你不用干猜它们在干嘛，随时能切进去看实时输出或单独叫停某一个：

| 端 | 在哪看正在跑几个 | 怎么切进去旁观 | 怎么单独中断某一个 |
| --- | --- | --- | --- |
| **TUI** | 输入框下方状态行，例如 `↓ 2 subagents · 1 shell` | 按 `↓`（方向下键）打开底部面板的 **Subagents** 标签，用 `↑`/`↓` 选中后按 `Enter` 钻进子会话（`Ctrl+A` 可在活跃/历史子代理间切换；`←`/`→` 切换 `Subagents`/`Shell` 标签）。列表每行右侧显示该子代理的花费，嵌套的孙代理用树形前缀缩进 | 在 **Subagents** 标签选中该子代理，按 `Ctrl+D` 中断它及其名下所有后台任务 |
| **Desktop** | 输入框上方**活动胶囊**（如 `2 个子智能体`） | 点击胶囊展开列表，每一行显示子代理类型、任务摘要和实时耗时，并能显示所用模型的名称与档位，点击整行直接跳转到该子会话 | 鼠标移到该行，右侧耗时处换成 **Stop** 按钮：点一次变成红色 **Stop?**，再点一次才停止。键盘选中该行按 `Delete` / `Backspace` 也是这两步，按 `Esc` 或把鼠标移走可以取消 |

### 核心功课：如何合理拆分并发子任务避免文件冲突？

后台并发最爽的是省时间，最容易踩的坑是**两个子代理同时改同一个文件**，结果后写完的把先写完的改动覆盖掉，或者 `edit` 匹配失败来回返工。

牢记一条黄金原则：**只读任务随便并发，写入任务必须按文件路径物理隔离（Disjoint Write Ownership）。**

| 任务组合 | 能否安全并发？ | 原因与建议 |
| --- | --- | --- |
| 同时派 3 个 `@explore` 分别摸排路由、鉴权、数据库 Schema | ✅ **强烈推荐** | 纯只读搜索，零文件写入冲突，提速最明显 |
| 子代理 A 只改 `src/auth/**`，子代理 B 只改 `src/billing/**` | ✅ **安全** | 目录完全不重叠；提示词里明确写死「只许动自己目录，不要碰公共 types 文件」 |
| 主 Agent 改业务代码，子代理同时给已稳定的另一模块补写 `*.test.ts` | ✅ **安全** | 源文件与无关模块的测试文件互不干涉 |
| 两个子代理同时往 `src/index.ts` 或 `package.json` 加导出/依赖 | ❌ **极易冲突** | 同一文件并发写入会互相覆盖；共享入口文件交给主 Agent 最后统一收口 |
| 一个子代理重构某函数签名，另一个同时改该函数的调用方 | ❌ **容易返工** | 强前后依赖；先让主 Agent 定好新接口签名，再把各调用模块分片并发 |

当你指挥 OpenCode 并发拆活时，直接在提示词或 `/goal` 里写明「文件归属边界」最省心：

```text
请先并行派 2 个 @explore 分别找出项目中所有日期处理函数和现有单测配置；
等摸排完成后，由主会话先创建统一的 src/lib/date.ts 并确定导出签名，
再按目录拆分后台子代理并行迁移 src/orders/ 和 src/reports/，
注意每个子代理只修改自己负责的目录，公共导出文件由主会话最后统一更新。
```

::: tip 💡 两个大功能真的要同时改同一批核心文件怎么办？
这时候不要在同一个工作目录硬并发，直接用 **Git Worktree** 开出两份独立工作目录各跑各的会话，彻底杜绝文件踩踏。详见 [5.25 Git Worktree](../5-advanced/25-git-worktree)。
:::

---

## 三、超时 Shell 自动转后台（`v2.3.1` 默认开启）：慢构建不再被腰斩

做前端全量打包、Rust 编译、端到端测试（E2E）或者跑大仓库单元测试时，命令经常一跑就是 3～5 分钟。

在早先版本里，前台 Shell 跑到 `120` 秒超时会被直接强杀（SIGKILL），AI 只能傻眼重试。从 `v2.3.0` 引入实验开关、到 **`v2.3.1` 正式默认开启**，OpenCode 彻底改写了这套逻辑：

### 1. 超时不强杀：自动转后台并流式落盘

在 `packages/core/src/tool/plugin/shell.ts` 中，前台命令的默认等待时间是 **`DEFAULT_TIMEOUT_MS = 120,000` 毫秒（120 秒）**，另有一条硬上限 **`MAX_TIMEOUT_MS = 600,000` 毫秒（10 分钟）**：`timeout` 传得再大，也会被截到 10 分钟。当一条前台命令超过等待时间仍未结束时：

1. **进程照跑不停**：OpenCode 不会给进程发终止信号，而是调用 `jobs.background()` 把它转入后台作业，同时把底层进程超时清零。
2. **立刻释放对话**：工具调用马上返回 `shellID`、`pid` 和完整输出落盘路径 `fullOutputPath`，并明确告诉模型：「命令已转入后台继续运行，**不要再启动第二份副本，也不要反复轮询输出文件**；去干别的活，或者先结束本轮，跑完我会自动通知你。」
3. **完事自动回传**：命令真正退出后，系统自动收集退出码（或终止信号）和输出摘要（截断时首尾都保留，完整日志一直保存在 `fullOutputPath`），打包成 `<background-result kind="shell" ...>` 推送回会话唤醒 AI。

### 2. 务必分清 `timeout: 0` 的真实含义（`v2.3.1` 关键变化）

很多人会习惯性以为「传入 `timeout: 0` 就是永不超时」。在 OpenCode `v2.3.1+` 源码里，**前台命令和显式后台命令对 `timeout` 的处理完全不同**：

| 调用方式 | `timeout` 传入值 | 实际行为 |
| --- | --- | --- |
| **普通前台命令**（未设 `background: true`） | 不传，或传 `0` | 统一回退到默认 **`120` 秒**；到 120 秒仍未结束时**自动转入后台**继续跑到自然退出（避免前台无限卡死会话） |
| **普通前台命令** | 正整数（如 `30000`） | 前台等 `30` 秒；到点没完则**自动转入后台**继续跑 |
| **普通前台命令** | 大于 `600000`（10 分钟） | 被截到 **`10` 分钟**上限；到点同样自动转入后台 |
| **显式后台命令**（`background: true`） | 不传，或传 `0` | 立即返回，后台**无超时限制**一直运行到退出 |
| **显式后台命令**（`background: true`） | 正整数（如 `60000`） | 立即返回，但注意：**到达 `60` 秒后该后台命令会被强制停止（stopped）**！ |
| **自动化 `/automation` 里的 Shell** | 任意超时 | 因为没有交互会话接收后台回传，超时后会**直接终止并报错**，不转后台 |

### 3. 不必苦等 120 秒：随时按 `Ctrl+B` 手动送入后台

如果你一眼就看出刚启动的 `pnpm build` 或全量集成测试要跑 4 分钟，完全没必要干等 120 秒：

- **TUI**：前台 Shell 运行满 **3 秒**（`BACKGROUND_TOOL_HINT_DELAY = 3_000`）后，界面会提示 `Press ctrl+b to move running work to the background`。只要输入框处于聚焦状态（且未弹出补全菜单），按下 **`Ctrl+B`** 即可立即转后台。
- **Desktop**：只要有前台阻塞命令在跑，按 **`Ctrl+B`** 就能转后台。命令运行约 1 秒后，时间线底部还会淡入一个可点击的 **Move to background** 提示和 `Ctrl+B` 键帽，直接点它效果一样。

触发后，正在跑的前台命令会继续执行，系统同时向主 Agent 发送一条提示让它先忙别的，命令结束后照样自动回传结果。

### 4. 在 Desktop 活动胶囊与 TUI 查看实时日志并停止命令

后台命令跑起来以后，你可以随时查看它打印到哪了，发现卡死或跑错了直接一键叫停：

#### Desktop 活动胶囊（最直观）

在输入框上方（默认靠左，可在 **Settings › General** 里 **Timeline** 分区的 **后台活动（Background activity）** 调整为 `左侧`、`居中`、`右侧` 或 `隐藏`）会出现实时活动胶囊：

```text
┌─────────────────────────────┐
│ ⟳ 1 个子智能体 · 1 个 Shell  │   ← 点击展开列表
└─────────────────────────────┘
```

1. **展开查看列表**：列出所有正在运行的子代理、Code Mode 脚本和 Shell 命令，右侧实时跳动耗时（`12s`、`1m 05s`）。
2. **原地看实时尾日志**：点击某一条 Shell 行，面板会原地切换成 **实时尾日志视图**：
   - 自动剥离 ANSI 终端控制符，始终滚到最底部展示最新 **14 行**输出（`TAIL_LINES = 14`）；
   - 顶部显示命令行、已耗时和右上角 **停止（Stop）** 按钮；
   - 如果命令自己跑完了或被你点停了，右上角会原地变成 `已退出，退出代码 0`、`已停止` 或 `已超时`，点左上角 `←` 即可返回后台列表。
3. **列表快捷强停**：不用点进去，鼠标悬停在某条 Shell 行上，右侧的耗时会换成 **Stop** 按钮。点一次它变成红色 **Stop?**，再点一次才真正终止；键盘选中该行后按 `Delete` / `Backspace` 也是同样两步。手滑了就按 `Esc`，或者把鼠标移开、等 3 秒，这个确认都会自动取消。

#### TUI 底部 Shell 面板

1. 按 `↓` 打开底部 Picker，再按 `←` / `→` 切到 **Shell** 标签，就能看到当前会话所有运行中的后台命令。
2. 选中某条命令按 **`Enter`**，会弹出大号实时日志窗口（每秒自动刷新，最多追踪尾部 `64 KB` 输出）。
3. 选中某条命令按 **`Ctrl+D`**，立刻向该后台 Shell 发送终止指令（`Kill shell command`）。

::: info 🔄 服务重启了，后台 Shell 会不会丢？
在本地模式下，OpenCode 通过进程守护程序（process daemon）托管 Shell。服务端优雅重启时，运行中的后台命令会被交接保留，新进程启动后通过 `ShellTool.reattach` 重新挂回监听，跑完后照样把结果回传给原会话。不过别忘了：如果你同时开着 `/goal`，目标循环在重启后出于安全会自动变成 `paused`，需要你检查完现场后手动 `/goal resume`。
:::

---

## 四、跟我做：用 `/goal` + 后台 Subagents 端到端跑通「重构 + 补测试 + 验收」

光看原理不过瘾，我们现在用一套真实开发任务走一遍全流程。

在开工前，先学会最决定成败的一件事：**怎么写一条好 `/goal`**。因为 Reviewer 只认实证，目标写得含糊，AI 要么瞎忙活，要么反复被判停滞；把「改动范围 + 约束条件 + 验收命令」写清楚，往往 1～3 轮就能漂漂亮亮一次过。

| ❌ 模糊的目标（容易跑偏或烧 Token） | ✓ 清晰可验收的目标（Reviewer 一眼可判） |
| --- | --- |
| `/goal 重构一下 utils 里的代码，顺便加点测试` | `/goal 把 src/utils/date.ts 和 src/utils/formatTime.ts 合并到 src/lib/date.ts 并统一导出，更新全项目引用，为时区与非法输入补齐单元测试，确保 npm run typecheck && npm test 全部通过且无新增 lint 警告` |
| `/goal 把接口性能优化一下` | `/goal 优化 src/api/orders.ts 的 N+1 查询问题，改用批量查询，保留原有响应结构不变，补充集成测试覆盖分页与空列表场景，最后展示 pnpm test orders 通过结果` |

接下来我们一步一步跑通一次端到端演练。你可以直接用在自己手头的 TypeScript / JavaScript / Python 项目里（把命令替换成你项目的测试与检查命令即可）。

### 第 1 步：切出独立 Git 分支，留好后悔药

**为什么**  
开启 `/goal` 后 AI 会连续多轮自动改文件。开工前建一个干净的临时分支，万一方向不满意，一条 `git reset` 就能零成本回到起点。

```bash
# 确保工作区干净，切出独立重构分支
git status
git checkout -b refactor/goal-demo
```

**你应该看到**：终端提示 `Switched to a new branch 'refactor/goal-demo'`，且工作区没有未提交改动。

### 第 2 步：下达带并发策略与验收标准的 `/goal`

**为什么**  
一条好目标要同时交给主 Agent 三样信息：**最终要改什么**、**怎么安全并发拆活**、**怎么用命令自证完成**。

在项目根目录启动 OpenCode（TUI 或 Desktop 均可），确保处于 **Build** 模式（TUI 按 `Shift+Tab` 切换，Desktop 按 `Cmd+.` / `Ctrl+.` 切换），输入：

```text
/goal 重构项目中的日期与金额格式化工具函数：
1. 先并行派只读探索子代理摸排现有调用点与测试配置；
2. 将零散实现收敛到统一模块，按互不重叠的业务目录拆分后台子代理并行迁移调用方（公共导出文件由主会话最后统一修改）；
3. 为边界输入（null/undefined/非法格式/跨时区）补齐单元测试；
4. 完成后运行项目的类型检查和全量测试，并在回复中展示完整通过结果，确保 0 失败、0 类型错误。
```

**你应该看到**：
- 时间线里出现一行精简的 `Goal: 重构项目中的日期与金额格式化工具函数...` 通知。
- **TUI** 底部亮起 `◎ goal`；**Desktop** 输入框上方浮出 `◎ Following goal` 胶囊。
- 主 Agent 很快连续发起多个 `subagent` 调用（例如 2 个 `@explore`），并且调用后立刻返回 `sessionID`，没有停在第一个调用上干等。

### 第 3 步：实时围观并发进度与后台慢测试

**为什么**  
「自主推进」不等于「蒙眼不管」。学会在运行过程中看子代理进度和后台测试尾日志，心里更有底，也能第一时间发现跑偏。

1. **看子代理并发**：
   - 在 **Desktop** 点输入框上方的活动胶囊（显示如 `2 个子智能体`），你可以看到每个子代理的 Agent 类型、任务摘要、所用模型和实时耗时；点任意一行即可切进子会话看它在搜哪些文件。
   - 在 **TUI** 看底部提示 `↓ 2 subagents`，按 `↓` 打开 Picker，用 `Enter` 钻进子会话旁观，看完在子会话里按 `↑`（`session.parent`）直接回到主会话。
2. **体验慢测试转后台**：
   - 当主 Agent 最后跑全量测试（例如 `pnpm test` 或 `pytest`）时，如果它跑超过 `120` 秒，会自动转入后台并显示在活动胶囊的 **Shell** 分组里；如果你想提前体验，在 TUI 等命令跑满 3 秒看到提示（或在 Desktop 看到底部按钮）后，直接按 **`Ctrl+B`** 手动送入后台。
   - 在 **Desktop** 活动胶囊里点这条运行中的 Shell，实时盯住最新 14 行测试日志滚动；或者在 **TUI** 按 `↓` → `→` 切到 **Shell** 标签按 `Enter` 看弹窗日志。

**你应该看到**：
- 测试还在跑的时候，如果主 Agent 暂时没别的事干，它会安静进入等待，Reviewer 收到运行中 Shell 清单后会返回 `wait` 而不是误判失败；
- 测试一结束，`<background-result kind="shell">` 自动唤醒主会话继续收尾。

### 第 4 步：体验中途刹车改需求，再见证 Reviewer 闭环验收

**为什么**  
实战中最常见的场景不是一帆风顺，而是跑到一半你突然想起一个补充要求，或者第一轮有漏掉的边缘用例。这里顺手练熟「暂停 → 插话 → 恢复」的标准动作。

1. **中途插话纠偏**：
   - 假设你在子会话或 Diff 里看到它忘了兼容旧函数别名，先点击 **Desktop** 的 `Following goal` 胶囊 → 点 **Pause**（或在 **TUI** 输入 `/goal pause`，也可以点击底部 `◎ goal` 后按 `p`）。
   - 胶囊立刻变成警告色的 `Goal paused`（TUI 显示 `◎ goal paused`）。
   - 发一条普通消息补充指令，比如：`保留原 formatDate 导出名作为薄封装，标记 @deprecated，避免破坏外部引用。`
   - 等它改完或直接输入 `/goal resume`（或在面板点 **Resume**），目标重新激活并继续推进。
2. **观察 Reviewer 实证把关**：
   - 如果某轮 Agent 改完代码就口头总结「已全部重构完毕」却忘了重跑 `typecheck`，你会发现会话没有停下来，Reviewer 会返回 `continue` 并指出缺少类型检查实证，自动把 Agent 叫回去补跑命令；
   - 直到类型检查与全部单元测试都输出明确的通过结果，Reviewer 才会给出 `done`。

**你应该看到**：
- **Desktop** 胶囊变为绿色 **`Goal reached`**，点开能看到 Reviewer 写下的验收依据（例如哪些测试和检查命令已通过）；
- **TUI** 底部变为绿色 **`◎ goal met`**，点开 Dialog 能看到 `Met` 和验收说明。

### 第 5 步：复核改动并收尾清理

**为什么**  
就算 Reviewer 判了 `done`，最终往主分支合代码前，你依然是最后一道把关人。

```bash
# 盘点所有改动文件，快速抽查 Diff
git status
git diff --stat
```

确认代码改动和新增单测都符合预期后，清除会话目标状态：

- **TUI**：输入 `/goal clear`（或点 `◎ goal met` 按 `x`）
- **Desktop**：点击 `Goal reached` 胶囊，点 **Dismiss** 收起胶囊

**你应该看到**：胶囊 / 底部 `◎ goal met` 消失，你的分支已经具备一套干净、经过实证测试通过的重构提交。

---

## 五、避坑指南：什么时候绝不该用 `/goal` & 防烧 Token 技巧

`/goal` 很强，但它不是日常聊天的默认替代品。用错了场景，反而既慢又费钱。

### 5 类不该开 `/goal` 的场景

| 场景 | 为什么不该用 `/goal` | 更好的做法 |
| --- | --- | --- |
| **1. 一句话能答完的小改动**（改个文案、查个配置项、解释一段报错） | 每轮结束还要多花一次独立 Reviewer 调用，纯属增加延迟和 Token 消耗 | 直接普通对话解决 |
| **2. 需求本身还没想清楚的探索期** | 目标模棱两可时，AI 自主推进 10 轮很可能按错误假设改了一堆文件 | 先切到 **Plan 模式**（TUI 按 `Shift+Tab`，Desktop 按 `Cmd+.` / `Ctrl+.`）在对话里聊透方案（参见 [3.1 Plan vs Build](./01-plan-build)），定案后再切 Build 开 `/goal` |
| **3. 只有主观标准的审美类任务**（如「把页面改得更大气高级」） | Reviewer 只认客观证据，没法靠终端输出判断「够不够高级」，容易连触发 3 次停滞暂停或草率判 `done` | 改成人工分步迭代，或把需求拆成客观验收项（如字号、对比度、响应断点、Lighthouse 跑分） |
| **4. 每两步就需要人工点确认/输验证码/外部审批的流程** | 刚跑半步就会触发 `blocked` 暂停，和普通对话没有区别 | 正常交互式推进，或等外部前置条件准备好再开 `/goal` |
| **5. 不可逆高风险操作**（删库迁移、直接推生产分支、改线上密钥） | 自动循环中一旦判断偏差，破坏面会被快速放大 | 人工步步把关，并配合权限规则锁死危险命令（参见 [5.5 权限管理](../5-advanced/05-permissions)） |

### 6 招防烧 Token 与防跑偏技巧

1. **先 Plan 后 `/goal`，少走 80% 弯路**  
   先把复杂需求在 `Plan` 模式讨论清楚；如需留存文档，可明确要求 Plan Agent 把方案写入 `~/.opencode/plan/` 目录（Plan 模式默认只在对话中讨论，仅在你明确要求时才允许写入 `~/.opencode/plan/`）。确认方案没问题再切 `Build`，输入 `/goal 严格按刚才确认的方案（或 ~/.opencode/plan/xxx.md）执行并确保全部测试通过`。有蓝图兜底，往往 2～4 轮就收官。
2. **把验收命令直接写进 `/goal`**  
   明确写出 `pnpm typecheck && pnpm test`、`pytest tests/billing/` 这类可机检命令。Reviewer 看到命令输出 `exit code 0` 就能果断放行，不会因为怀疑「是不是还有没测到的地方」反复打回 `continue`。
3. **跑测试先定向、最后再全量**  
   在目标里提醒 AI：「修改过程中只跑相关模块的定向单测，全部改完后再跑一次全量构建和测试」。避免每改一小步就跑 3 分钟全量测试并把上万行日志塞进上下文。
4. **控制单批并发子代理数量在 2～4 个**  
   每个子代理都有独立上下文和系统提示词开销。2～4 个职责清晰的并行子代理性价比最高；同时开七八个去改关联紧密的文件，不仅 Token 翻倍，文件冲突后的返工更烧钱。
5. **盯紧状态栏花费，苗头不对立刻 `Pause`**  
   TUI 底部栏实时显示当前上下文占比和累计美元花费，Desktop 随时能点胶囊暂停。看到它连续两轮在同一个报错上绕圈，不要等它撞上 `MAX_STALLS = 3` 或 `MAX_ROUNDS = 50`，马上按 `p` 或点 **Pause** 给一条点拨再 **Resume**，往往 1 句话能省下几十轮试错。
6. **在目标里管好开发服务器生命周期**  
   如果验收过程需要启动本地服务（如 `npm run dev`）做接口探测，务必在目标里加一句「验证结束后关闭启动的本地服务进程」。虽然 Reviewer 已被规则禁止等待 dev server，但主动清理常驻进程可以避免后台残留占用端口和内存。

---

## 检查点 ✅

> 全部勾上，说明你已经真正掌握了 OpenCode v2 的自主推进工作流：

- [ ] 能脱口说出 v2 自主推进「铁三角」各自的职责（`/goal`、后台 Subagents、超时 Shell 转后台）
- [ ] 能熟练执行 `/goal <objective>`、`/goal pause`、`/goal resume`、`/goal clear`，并在 TUI 或 Desktop 面板里查看 Reviewer 的判定原因
- [ ] 知道 `/goal` 的 5 种判定状态（`done` / `continue` / `blocked` / `paused` / `wait`）和 6 重安全刹车（`4,000` 字、`50` 轮、`3` 次停滞、`30` 分钟等待、重启自动暂停、打断即停）
- [ ] 知道怎么拆分并发子代理才能避免文件冲突，以及怎么在 TUI（`↓` + `Enter`/`Ctrl+D`）或 Desktop 活动胶囊中查看和终止后台子代理
- [ ] 清楚前台 Shell 默认 `120` 秒、最长 10 分钟的超时转后台和 `timeout: 0` 的区别，会用 `Ctrl+B` 手动转后台，并会在 Desktop 活动胶囊查看 14 行实时尾日志和停止命令

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| AI 明明说「已经完成了」，`/goal` 却不判 `done` 一直让它继续 | Reviewer 只认对话里真实可见的工具输出和命令结果，口头宣称不算证据 | 在目标里写明具体验收命令，让 Agent 实打实跑一遍并把通过输出留在对话里 |
| `/goal` 跑了 3 轮突然自动暂停，提示 `Not making progress` | 触发了 `MAX_STALLS = 3` 防空转刹车（连续 3 轮未调用任何工具，或 Reviewer 给出完全相同的缺口原因） | 点开胶囊或运行 `/goal` 看 `reason`，给一条具体的排障线索或补齐缺失权限后 `/goal resume` |
| 电脑重启或升级 OpenCode 后，原来的 `/goal` 怎么停住了 | 安全机制：新服务端进程检测到 `boot` UUID 变化，故意自动将跨重启遗留的 `active` 目标置为 `paused`，防止无人值守盲跑 | 检查当前代码和后台任务状态确认无误后，执行 `/goal resume`（或点 Desktop 的 **Resume**）即可接着推进 |
| 两个后台子代理并发干完活后，发现前面写的改动被覆盖了 | 两个子代理被分配修改了同一个文件（如共享的 `index.ts`、`types.ts` 或 `package.json`） | 按目录做物理写隔离，共享入口文件留给主会话统一收口；大规模并行改同批核心文件请配合 [5.25 Git Worktree](../5-advanced/25-git-worktree) |
| 给后台 Shell 传了 `background: true` 和 `timeout: 60000`，结果 1 分钟后命令被杀掉了 | 对显式 `background: true` 的命令而言，正数 `timeout` 的语义是**到点停止进程**，而不是转后台 | 长耗时后台命令不要设 `timeout`（或传 `0`），让它跑完自然退出；或普通前台执行，等超 120 秒自动无损转后台 |
| 派出的子代理想再往下派一层，结果报错 `Subagent depth limit reached (2)` | `experimental.subagent_depth` 默认为 `2`，只允许「主会话 → 子代理 → 孙代理」两层，防止无限套娃 | 两层以内开箱即用，`general` 子代理也能派生子代理。确需三层或更深时，在 `opencode.json` 设置 `"experimental": { "subagent_depth": 3 }` |
| Desktop 输入框上方看不到后台活动胶囊 | 可能在设置里把「后台活动」关成了「隐藏」，或当前所有后台任务都已结束 | 前往 **Settings › General › Timeline › 后台活动（Background activity）** 确认未设为 `隐藏`（默认在 `左侧`） |

---

## 本课小结

你学会了：

1. **v2 自主推进铁三角**：`/goal` 靠 `experimental.idle` 钩子把控验收闭环，后台并发 Subagents 让主会话同时指挥多路专家，超时 Shell 自动转后台保证慢构建和全量测试不被强杀，三者通过 `<background-result>` 自动唤醒无缝咬合。
2. **`/goal` 目标模式与 6 重刹车**：掌握了 4 个控制子命令、独立 Reviewer 的「只认实证」规则与 5 种判定状态，以及 `MAX_OBJECTIVE = 4,000`、`MAX_ROUNDS = 50`、`MAX_STALLS = 3`、`WAIT_LIMIT = 30` 分钟、进程重启自动暂停和异常即停 6 道护栏。
3. **后台并发 Subagents 实战心法**：读操作放心并发，写操作按目录隔离，共享文件主会话统一收口；随时在 TUI（`↓` Picker）和 Desktop 活动胶囊里旁观或单独中断。
4. **超时 Shell 与 `Ctrl+B`**：弄清了默认 `120` 秒、最长 10 分钟的转后台规则与 `timeout: 0` 的边界差异，学会用 `Ctrl+B` 随时提速转后台，以及在 Desktop 活动胶囊原地看最新 14 行实时尾日志并两步确认终止。
5. **用对场景、控好成本**：避开 5 类不适合 `/goal` 的场景，用「先 Plan 后 Goal + 机检验收命令 + 盯费率及时 Pause」把自主推进的投入产出比拉满。

---

## 相关课程

- [2.2 管理对话](../2-daily/02-sessions) - 了解会话管理与 `v2.3.1` 起默认开启的后台无感上下文压缩
- [2.7 OpenCode Desktop 与内置浏览器](../2-daily/07-desktop-app) - 深入使用桌面端三栏工作台、持久化终端与内置浏览器联调
- [3.1 Plan vs Build](./01-plan-build) - 用「先 Plan 后 `/goal`」组合拳稳妥落地大需求
- [3.2 认识 Agent](./02-agents) - 熟悉 `Build`、`Plan`、`Explore`、`General` 的分工与会话导航
- [4.B2 重构与测试](../4-scenarios/coder-refactor) - 程序员视角的代码重构与测试补全实战案例
- [5.20 上下文压缩](../5-advanced/20-compaction) - 弄清长会话与 `/goal` 多轮推进下的压缩与 Prompt 缓存机制
- [5.25 Git Worktree](../5-advanced/25-git-worktree) - 需要多路并行修改同一批核心文件时的分支级物理隔离方案
- [OpenCode v2.2 更新日志](../changelog/v2.2) / [OpenCode v2.3 更新日志](../changelog/v2.3) / [OpenCode v2.5 更新日志](../changelog/v2.5) / [OpenCode v2.6 更新日志](../changelog/v2.6) - 回顾 `/goal`、后台并发与超时转后台的版本演进

---

## 下一课预告

> `/goal` 解决的是「你坐在电脑前下达一个复杂目标，让 AI 一口气干到底」；那如果想让 AI **每天早上 9 点定时巡检**，或者**收到外部 MCP 事件推送后自动起床干活**呢？
>
> 下一课（课程大纲 **3.5 自动化任务：`/automation` 定时与事件触发**）会带你打通 Timer、Cron 与 MCP 事件触发的无人值守工作流。在那之前，你也可以先去 [B2 重构与测试](../4-scenarios/coder-refactor) 拿真项目练手！

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>
> 基准版本：OpenCode `v2.6.3`（tag `v2.6.3`，发布于 2026-12-17）。所有链接均绑定至 `v2.6.3` tag 精确行号，可用 `git -C opencode show v2.6.3:<路径>` 逐行核对。Desktop 部分指向 `v2.6.3` 的原生桌面端（`packages/desktop/`）；旧版 Electron 桌面端的源码目录在这个标签里已经整体删除。

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `/goal` 核心常量（长度/轮数/停滞/等待上限）与进程 `boot` 标识 | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L22-L37) | 22-37 |
| 目标状态读写、RPC `get` 与 `changed` 事件、CAS 防覆盖 `replace()`、`settle()` | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L56-L98) | 56-98 |
| `round()`：回看历史找本轮起点，判断有无进展、收集用户消息 | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L112-L143) | 112-143 |
| 独立 Reviewer `judge()`：只认实证、无效裁决重试一次、溢出识别 | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L145-L189) | 145-189 |
| `idle()` 空闲验收循环（重启暂停、只看本会话的后台任务、5 种判定、溢出自动压缩、停滞检测、隐藏续推） | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L193-L263) | 193-263 |
| `experimental.idle` 钩子注册与出错即暂停 | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L265-L276) | 265-276 |
| 压缩后补一条持久化的目标提醒，保持前缀稳定（`experimental.step` 钩子） | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L278-L298) | 278-298 |
| 30 分钟等待看门狗 `watch()` / 子代理活动续期 `touch()` | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L300-L338) | 300-338 |
| 执行与步骤事件：人工打断即停、失败即停、步骤续期 | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L340-L389) | 340-389 |
| 启动时扫描跨重启遗留的目标并暂停 | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L391-L414) | 391-414 |
| `/goal` 命令解析（`<objective>` / `pause` / `resume` / `clear`、自动标题、引号剥离） | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L416-L498) | 416-498 |
| 辅助函数：`sameReason()`、`objectiveBlock()`、`parseVerdict()`、`unquote()` | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal.ts#L526-L554) | 526-554 |
| `/goal` 四套内置提示词（开工 / 评审 / 续推 / 压缩提醒） | [`kickoff.txt`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal/kickoff.txt#L1-L13) · [`judge.txt`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal/judge.txt#L1-L18) · [`continuation.txt`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal/continuation.txt#L1-L13) · [`reminder.txt`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/goal/reminder.txt#L1-L9) | 全文 |
| `Goal.State` 数据结构与 `opencode.goal` RPC 契约定义 | [`packages/schema/src/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/goal.ts#L7-L46) | 7-46 |
| 会话空闲前触发 `experimental.idle` 钩子的运行器逻辑 | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/llm.ts#L205-L218) | 205-218 |
| `recordStep()`：`experimental.step` 钩子的输出直接写进历史，不算一次提问 | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/llm.ts#L269-L281) | 269-281 |
| TUI 底部 `GoalStatus` 与 `GoalDialog`（`p` / `r` / `x` 键盘控制） | [`packages/tui/src/feature-plugins/prompt/goal.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/feature-plugins/prompt/goal.tsx#L16-L211) | 16-211 |
| TUI Prompt Footer：后台任务计数、Goal 状态、Token/费用、缓存命中率与子代理花费 | [`packages/tui/src/feature-plugins/prompt/footer.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/feature-plugins/prompt/footer.tsx#L17-L151) | 17-151 |
| TUI Footer 排版：宽度不够时先收起缓存与子代理花费 | [`packages/tui/src/feature-plugins/prompt/footer.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/feature-plugins/prompt/footer.tsx#L174-L195) | 174-195 |
| 缓存命中率公式 `cacheHitPercent()` | [`packages/util/src/session-turn.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/util/src/session-turn.ts#L80-L102) | 80-102 |
| TUI 侧栏 Context 面板：缓存命中与子代理花费 | [`packages/tui/src/feature-plugins/sidebar/context.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/feature-plugins/sidebar/context.tsx#L10-L55) | 10-55 |
| Desktop Goal 插件：胶囊三种视图（颜色与图标） | [`packages/desktop/plugins/goal/init.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/goal/init.js#L13-L17) | 13-17 |
| Desktop Goal 插件：注册输入框上方的胶囊与浮层面板（Pause / Resume / Clear / Dismiss） | [`packages/desktop/plugins/goal/init.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/goal/init.js#L285-L364) | 285-364 |
| Desktop Goal 插件：清除目标命令 | [`packages/desktop/plugins/goal/init.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/goal/init.js#L366-L398) | 366-398 |
| Desktop Goal 状态机：15 秒超时、重试间隔、防连点 | [`packages/desktop/plugins/goal/machine.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/goal/machine.js#L7-L18) · [`L335-L343`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/goal/machine.js#L335-L343) | 7-18 / 335-343 |
| Desktop Goal 状态机：切走时保留缓存，切回时先显示再刷新 | [`packages/desktop/plugins/goal/machine.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/goal/machine.js#L112-L131) | 112-131 |
| Desktop Goal 文案表（`Following goal` / `Goal paused` / `Goal reached` 等）与插件清单 | [`locales/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/goal/locales/en.json#L1-L15) · [`plugin.toml`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/plugins/goal/plugin.toml#L1-L6) | 1-15 / 1-6 |
| Desktop 输入框上方的胶囊行：活动胶囊、待办胶囊，然后是插件胶囊 | [`packages/desktop/apps/desktop/src/shell/view/session.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/session.rs#L536-L567) | 536-567 |
| `subagent` 工具定义、入参与描述（含 `subagent_join` 下的说明） | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L19-L68) | 19-68 |
| `subagent` 默认后台派发、深度校验、`sessionID` 追发 | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L86-L222) | 86-222 |
| `subagent` 描述里列出当前可用的子代理 | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L235-L262) | 235-262 |
| `experimental.subagent_depth` 默认深度 `2` 校验 | [`packages/core/src/session/subagent-depth.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/subagent-depth.ts#L7-L22) | 7-22 |
| `subagent_depth` 配置 Schema（Defaults to 2） | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L68-L70) | 68-70 |
| 内置 `general` 可派生子代理，`explore` 禁止派生 | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/agent.ts#L70-L102) | 70-102 |
| `SubagentJob` 后台作业启动（`background: true`） | [`packages/core/src/session/subagent-job.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/subagent-job.ts#L56-L90) | 56-90 |
| 子代理空闲回传：投递到父会话收件箱并唤醒父会话 | [`packages/core/src/session/execution/subagent-report.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/execution/subagent-report.ts#L181-L248) | 181-248 |
| `<background-result kind="subagent">` 封装与 `Background work still running` 清单 | [`packages/core/src/session/subagent-completion.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/subagent-completion.ts#L76-L108) | 76-108 |
| `<background-result>` 标签渲染 | [`packages/core/src/session/background-result.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/background-result.ts#L3-L5) | 3-5 |
| 会话树未完结后台任务统计 `outstanding()` | [`packages/core/src/session/background.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/background.ts#L42-L93) | 42-93 |
| `console_watch.watch`：描述更新（重复目标更新现有监听、`unattended` 立即生效） | [`packages/core/src/plugin/provider/opencode-watches.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode-watches.ts#L297-L355) | 297-355 |
| `console_watch` 的唤醒限额（10 分钟 5 次、每次提问后 20 次） | [`packages/core/src/plugin/provider/opencode-watches.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode-watches.ts#L36-L44) | 36-44 |
| Console 事件监听什么时候启用 | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L359-L364) | 359-364 |
| Shell 常量：默认 2 分钟、前台等待上限 10 分钟 | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/shell.ts#L35-L40) | 35-40 |
| Shell `timeout` 参数说明与入参 | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/shell.ts#L92-L105) | 92-105 |
| 超时取值：前台截到 10 分钟、后台到点停止、自动化不转后台 | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/shell.ts#L583-L606) | 583-606 |
| 前台超时自动转后台，进程超时清零 | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/shell.ts#L798-L837) | 798-837 |
| 跨重启续接 `reattach()` | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/shell.ts#L399-L432) | 399-432 |
| 后台命令结束后的通知 `notify()` | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/shell.ts#L249-L299) | 249-299 |
| `<background-result kind="shell">` 通知封装与退出码格式 | [`packages/core/src/shell/result.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/shell/result.ts#L54-L107) | 54-107 |
| `Ctrl+B` 后端逻辑：`Session.background()` | [`packages/core/src/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session.ts#L572-L593) | 572-593 |
| TUI 快捷键：`ctrl+b`、`↓` 选子代理、`↑` 回父会话、`ctrl+d` 中断 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L131-L143) · [`L251-L258`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L251-L258) | 131-143 / 251-258 |
| TUI 前台命令运行 3 秒后的 `Ctrl+B` 提示 | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/index.tsx#L2262-L2302) · [`L167`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/index.tsx#L167) | 2262-2302 / 167 |
| Desktop 的 Move to background：`Ctrl+B`、提示延迟 1 秒 | [`packages/desktop/apps/desktop/src/shell/appearance/background.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/appearance/background.rs#L26-L37) · [`L220-L263`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/appearance/background.rs#L220-L263) | 26-37 / 220-263 |
| Desktop Move to background 的键位 | [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L269) | 269 |
| Desktop 活动胶囊标签、运行中清单状态机与停止超时 | [`packages/desktop/features/subagents/src/activity.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/subagents/src/activity.rs#L12-L61) | 12-61 |
| Desktop 子代理行可显示的模型名称与档位 | [`packages/desktop/features/subagents/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/subagents/src/lib.rs#L43-L60) | 43-60 |
| Desktop 后台列表的行、`Stop?` 两步确认、`Delete` / `Backspace` | [`packages/desktop/features/subagents/src/shells/view.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/subagents/src/shells/view.rs#L28-L115) | 28-115 |
| Desktop Stop 按钮文案与置灰 | [`packages/desktop/features/subagents/src/shells/view.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/subagents/src/shells/view.rs#L305-L364) | 305-364 |
| Desktop Shell 详情面板：返回、Stop、结束状态 | [`packages/desktop/features/subagents/src/shells/view.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/subagents/src/shells/view.rs#L219-L245) · [`L383-L391`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/subagents/src/shells/view.rs#L383-L391) | 219-245 / 383-391 |
| Desktop 实时尾日志：剥离 ANSI，取最后 14 行 | [`packages/desktop/features/subagents/src/shells/view.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/subagents/src/shells/view.rs#L449-L465) | 449-465 |
| Desktop Shell 输出跟随：每秒读取、保留最后 64 KiB | [`packages/desktop/features/subagents/src/shells/tail.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/subagents/src/shells/tail.rs#L6-L15) | 6-15 |
| Desktop 后台活动位置的设置项（General 页 Timeline 分区） | [`packages/desktop/features/settings/src/pages/timeline.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/timeline.rs#L67-L88) | 67-88 |
| 后台活动四个取值，默认 `Left` | [`packages/desktop/features/settings/src/prefs.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/prefs.rs#L167-L170) | 167-170 |
| Desktop 后台活动设置的英文文案 | [`official/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/official/en.json#L2222-L2240) | 2222-2240 |
| Desktop 活动胶囊与 Shell 面板的英文文案 | [`official/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/official/en.json#L1632-L1650) | 1632-1650 |
| TUI 底部 `SubagentsTab`：快捷键、花费与中断 | [`packages/tui/src/routes/session/composer/subagents-tab.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/composer/subagents-tab.tsx#L125-L222) | 125-222 |
| TUI Subagents 列表的树形前缀（嵌套子代理缩进） | [`packages/tui/src/util/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/util/session.ts#L11-L45) | 11-45 |
| TUI 底部 `ShellTab` 面板控制 | [`packages/tui/src/routes/session/composer/shell-tab.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/composer/shell-tab.tsx#L64-L111) | 64-111 |
| TUI Shell 日志弹窗：每秒刷新，追踪尾部 64 KB | [`packages/tui/src/component/dialog-shell-output.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-shell-output.tsx#L15-L70) | 15-70 |
| 变更记录：`watch` 描述更新、`/goal` 提醒前缀稳定 | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L23-L24) | 23-24 |
| 变更记录：前台 `shell` 等待上限 10 分钟、子代理默认深度 2 | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L159-L161) · [`L170`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L179) | 159-161 / 179 |

**关键常量**：
- `MAX_OBJECTIVE = 4_000`：单条 `/goal` 目标描述的最大字符数
- `MAX_ROUNDS = 50`：单个目标周期（或 `/goal resume` 后）的最大自动续推轮数
- `MAX_STALLS = 3`：连续无进展或判定原因重复，触发自动暂停的停滞阈值
- `WAIT_LIMIT = Duration.minutes(30)`：活跃目标等待后台工作且整棵会话树无任何步骤活动时的最长等待时间（30 分钟）
- `DEFAULT_TIMEOUT_MS = 2 * 60 * 1_000`：前台 `shell` 默认等待时间（120 秒），超期自动转后台而非终止
- `MAX_TIMEOUT_MS = 10 * 60 * 1_000`：前台 `shell` 等待时间的硬上限（10 分钟）
- `BACKGROUND_TOOL_HINT_DELAY = 3_000`：TUI 中前台 Shell 运行满 3 秒后弹出 `Ctrl+B` 转后台提示
- `HINT_DELAY_MS = 1000`：Desktop 中前台阻塞命令运行 1 秒后淡入 Move to background 提示
- `TAIL_LINES = 14`：Desktop 活动胶囊内联 Shell 尾日志面板展示的最新输出行数
- `ARM_MS = 3000`：Desktop 列表里第一次按 Stop 后等待第二次确认的时间
- `machine.SNAPSHOT_TIMEOUT = 15` / `machine.COMMAND_TIMEOUT = 15`：Desktop Goal 插件拉取快照与执行按钮命令的超时时间（15 秒）

**关键函数**：
- `GoalPlugin.idle()` / `GoalPlugin.judge()`：在会话进入空闲前检查后台任务与重启状态，调用独立 Reviewer 产出五态 JSON 裁决并决定继续、等待、完成或暂停
- `GoalPlugin.round()`：从历史里找回本轮的起点，报告本轮是否有工具调用或完成的压缩（`progress`），以及用户在本轮说过的话
- `GoalPlugin.watch()` / `GoalPlugin.touch()`：维护 30 分钟等待看门狗，并在任意后代子代理执行步骤时重置倒计时
- `SubagentJob.start()` / `SubagentCompletion.deliver()`：将子代理以后台作业运行，并在其进入空闲时封装 `<background-result kind="subagent">` 唤醒父会话
- `ShellTool.reattach()` / `Session.background()`：支持服务重启后重新挂接守护进程中的后台 Shell，以及按 `Ctrl+B` 手动把阻塞中的前台工具移至后台
- `BackgroundResult.render()`：统一生成 `<background-result ...>` 回传标签供主会话消费

</details>
