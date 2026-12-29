---
title: "认识 Agent 与后台 Subagents：让多个 AI 专家并行协作"
subtitle: "Primary 主代理、只读 Explore、异步并发子代理与会话导航全解"
course: OpenCode 中文实战课
stage: 第三阶段
lesson: "3.2"
duration: 15 分钟
practice: 15 分钟
level: 新手
description: "掌握 OpenCode v2 内置 Agent 与异步后台 Subagents：用 Shift+Tab 切换 Build/Plan 主代理，用 @explore 与 @general 并行拆解调研和编码任务，并用快捷键在父子会话间自由穿梭。"
tags:
  - Agent
  - 子代理
  - Subagent
  - 并行协作
prerequisite:
  - 3.1 Plan vs Build
---

# 认识 Agent 与后台 Subagents：你的专属 AI 团队

> 💡 **一句话总结**：在 OpenCode v2 里，Agent 是分工明确的 AI 专家团队——用 <kbd>Shift</kbd>+<kbd>Tab</kbd> 切换主代理（`Build` / `Plan`），用 `@explore` / `@general` 或主代理自动派发**后台异步子代理（Subagents）**并行干活，不阻塞主对话。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/3-workflow/agents-notes.mini.webp"
     alt="认识 Agent：你的专属团队学霸笔记"
     data-zoom-src="/images/3-workflow/agents-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 分清 **Primary Agent（主代理）**、**Subagent（子代理）** 与后台隐藏内部 Agent 的职责与权限边界
- 熟练用 <kbd>Shift</kbd>+<kbd>Tab</kbd> 和 `<leader>a` 切换与查看 Agent
- 掌握 OpenCode v2 的**后台异步 Subagent 机制**：一次派发多个并行子代理、不阻塞主会话、还能给运行中或已结束的子代理追加指令
- 用方向键与 <kbd>Ctrl</kbd>+<kbd>D</kbd> 快速查看、切入或中断任意子会话

---

## 你现在的困境

- 一直只和一个默认 AI 单线程聊天，大仓库一分析就是几分钟，上下文很快被搜索日志塞爆
- 听说过 `Plan`、`Explore`、`General`，但不清楚它们默认能改哪些文件、不能碰哪些文件
- 看了旧版教程还在按 <kbd>Tab</kbd> 切 Agent，或者不知道子代理已经在后台跑起来了怎么看进度

---

## 🎒 开始前的准备

- [ ] 完成了 [3.1 Plan vs Build](./01-plan-build)
- [ ] 准备好一个包含多个目录的真实代码仓库（方便实测 `@explore` 和并行子代理）

---

## 核心架构：OpenCode v2 的 Agent 分工

OpenCode v2 将 Agent 分为三类：面向你直接对话的 **Primary Agent**、负责分包干活的 **Subagent**，以及完全在幕后自动运转的 **Hidden 内部 Agent**。

### 内置可见 Agent 权限与定位一览

| Agent | 模式（`mode`） | 定位与专长 | 默认权限边界（源码核对） |
| --- | --- | --- | --- |
| **Build** | `primary`（默认） | 全能主力开发者：读代码、改文件、跑命令、派发子代理 | 按你的全局/项目权限执行所有工具，允许 `question` 主动提问 |
| **Plan** | `primary` | 只读规划与架构师：分析代码、讨论方案、先对齐再动手 | 明确 `edit: deny` 禁止改业务代码、默认 `opencode_api: deny`（`v2.7.0` 起）；仅当你明确要求落盘方案时，才允许写入 `~/.opencode/plan/*`，且不会让子代理代改文件 |
| **Explore** | `subagent` | 只读代码库侦察兵：跨目录并行检索、快速给结论而非贴整文件 | 仅允许 `read` / `glob` / `grep` / `execute`（`v2.7.0` 起默认允许，用于 Code Mode `fetch()`，仍受 `webfetch` 权限控制）/ `websearch` / 只读 `shell`（读取 `*.env` 会弹窗确认，`*.env.example` 直接放行）；明确 `subagent: deny` 禁止套娃，禁止任何写文件操作 |
| **General** | `subagent` | 通用多步骤执行者：复杂调研、并行分包任务、独立模块改动 | 具备通用执行能力，但默认 `question: deny`（不直接打断用户提问，由主代理统筹沟通） |

::: tip 💡 为什么把搜索丢给 `@explore` 能省大量上下文？
如果让主代理 `Build` 自己在主会话里连续跑 15 次 `grep` 和 `read`，上万行中间结果会永久留在主上下文里，导致后续写代码变笨、变贵。

把广域检索交给 **`Explore` 子代理** 后，它在独立的子会话里翻完几十个文件，最后只把**精炼结论与绝对路径**带回主会话，主会话上下文依然干干净净。
:::

::: details 🔧 3 个隐藏的内部 Agent（自动触发，无需手动调用）
源码 `packages/core/src/plugin/agent.ts` 还内置了 3 个 `hidden: true` 的系统级 Agent，全自动在后台服务：

| Agent | 作用 | 默认权限 |
| --- | --- | --- |
| **compaction** | 上下文接近上限时自动压缩历史消息 | 内部压缩专用 |
| **title** | 根据首条或近期消息自动生成 3–5 词会话标题 | `* : deny`（纯文本生成） |
| **summary** | 生成 PR 风格 2–3 句会话摘要 | `* : deny`（纯文本生成） |
:::

---

## v2 核心跃迁：异步后台 Subagents 与防套娃上限

相比早期“派一个子代理就得傻等它跑完”的同步阻塞模式，OpenCode v2 的 `subagent` 工具采用**异步后台并发机制**：

1. **派发即返回，不阻塞主对话**：主代理调用 `subagent` 工具后会立刻收到 `status: "running"` 和该子代理的 `sessionID`，可以同时启动 2–3 个互不重叠的子代理并行工作，或继续与你推进其他任务。
2. **完成后自动汇合并唤醒回传（`v2.7.0` 转正）**：子代理在向父会话汇报前会自动等待自己启动的后台命令和任务结束（如需让 dev server 等常驻进程在汇报后继续存活，可标记 `persistent: true`），完成后系统自动投递 `<background-result kind="subagent">` 结果消息，不需要轮询或手写 `sleep`。
3. **支持对已有子代理追问**：主代理（或你指示主代理）可以带着原来的 `sessionID` 给正在运行或已经完成的子代理发送追问或调整方向，无需从头冷启动。
4. **默认最大嵌套深度为 `2`**：源码 `subagent-depth.ts` 通过 `experimental.subagent_depth` 控制嵌套上限（默认 `2` 层），防止 Agent 无限套娃烧 Token；且 `Explore` 显式禁止再派发子代理。

---

<AdInArticle />

## 跟我做：从单人对话升级到多 Agent 协作

### 第 1 步：确认并切换主代理（`Shift+Tab`）

看输入区下方的状态栏，默认显示 `Build`。

- 按 **`Shift+Tab`**（`agent.cycle`）在 `Build` 和 `Plan` 之间循环切换。
- 按 **`<leader>a`**（默认 `Ctrl+X` 后按 `a`）打开完整 Agent 列表，可一览所有主代理、子代理与你自定义的 Agent。

::: warning ⚠️ 从 v1 迁移注意快捷键变化
OpenCode v2 中切换主代理的默认快捷键是 **`Shift+Tab`**（`agent.cycle`），不再是旧版的单个 `Tab`。如需修改，可在 `~/.config/opencode/cli.json` 的 `keybinds` 中自定义。
:::

### 第 2 步：用 `@explore` 给代码库做一次零污染体检

在任意项目目录下输入：

```text
@explore 梳理这个项目的认证鉴权链路：入口在哪、Token 在哪校验、权限拦截在哪个文件，直接给我结论和精确文件路径。
```

**你应该看到**：`Explore` 在独立子会话里并行调用 `glob` / `grep` / `read`，最后返回带绝对路径的精炼摘要，完全不改动任何文件。

### 第 3 步：一次拉起多个后台子代理并行干活

遇到需要同时从多个角度调研的复杂需求，直接让主代理并行拆包给 `Explore` / `General`：

```text
准备重构订单支付模块，请并行启动两个后台子代理分别调研，互不重叠：
1. 用 explore 找出所有调用支付网关和回调验签的文件路径
2. 用 explore 梳理现有订单测试覆盖了哪些边界场景、缺哪些单测
等它们都回传后，汇总成一份重构风险清单给我。
```

**你应该看到**：主代理立刻连续拉起两个后台子代理并显示在子代理状态栏中，两者并发执行，完成后自动汇总回传到主对话。

### 第 4 步：在父子会话之间自由穿梭与中断

当有子代理在后台或已运行完毕时，OpenCode v2 提供了直接的方向键与选择器操作：

| 快捷键 | 命令 ID | 作用 |
| --- | --- | --- |
| <kbd>↓</kbd> | `session.child.first` | 打开 / 收起子代理选择器（Subagent Picker） |
| <kbd>↑</kbd> / <kbd>↓</kbd>（选择器内） | `composer.subagent.up` / `down` | 上下浏览不同子代理 |
| <kbd>Enter</kbd>（选择器内） | `composer.subagent.select` | 切入查看该子代理的完整思考与工具过程 |
| <kbd>Ctrl</kbd>+<kbd>D</kbd>（选择器内） | `composer.subagent.interrupt` | 立刻中断跑偏或卡住的指定子代理 |
| <kbd>→</kbd> / <kbd>←</kbd> | `session.child.next` / `previous` | 在相邻兄弟子会话之间切换 |
| <kbd>↑</kbd> | `session.parent` | 一键跳回父会话 |

---

## 3 个直接能抄走的真实协作配方

### 配方 1：大改动前的“先 Plan 后 Build”防翻车流

1. 按 `Shift+Tab` 切到 **Plan**，把需求说清：
   ```text
   我要给 API 层加上统一的请求限流。先别改代码，帮我读完路由和中间件后列出改动方案、边界风险和验证步骤。
   ```
2. 方案讨论满意后，如果希望落盘留档，可以明确告诉它“把这份方案保存到计划文件”（Plan 会写进 `~/.opencode/plan/`）。
3. 再按 `Shift+Tab` 切回 **Build**，一句“按上面的方案逐步实现并跑完测试”即可稳稳落地。

### 配方 2：给不同子代理按需指定模型（省钱又高质）

OpenCode v2 的 `subagent` 工具支持 `model` 参数（格式 `providerID/modelID` 或 `providerID/modelID#variant`）。当你明确想用便宜高速模型做广域搜索、用顶级推理模型做审查时，可以直接在提示词里点名：

```text
请用 opencode/deepseek-v4.1-flash-free 启动一个 explore 子代理扫描全仓 TODO 注释；
同时用当前主模型启动一个 general 子代理，重点审计 src/auth/ 下的越权风险。
```

*(提示：除非你明确指定，主代理默认会自动沿用当前会话模型，不会擅自乱切模型。)*

### 配方 3：独立子代理代码审查（避开“自己审自己”盲区）

在主会话写完一大段代码后，主对话里已经充满实现偏见。直接派一个全新的 `@explore` 或 `@general` 子代理只看 `git diff` 做挑刺审查：

```text
@general 不要看我们刚才的讨论，直接运行 git diff 审查本次所有改动：
1. 有没有空指针、并发竞争或边界漏判
2. 有没有误改不相关文件或漏掉对应单测
只列真正需要修的问题和行号。
```

---

## 检查点 ✅

- [ ] 能用 <kbd>Shift</kbd>+<kbd>Tab</kbd> 在 `Build` 和 `Plan` 之间切换，并用 `<leader>a` 查看 Agent 列表
- [ ] 能用 `@explore` 完成一次只读代码库检索而不污染主上下文
- [ ] 实测过一次并行派发 2 个后台子代理，并能用 <kbd>↓</kbd> / <kbd>Enter</kbd> / <kbd>↑</kbd> 在父子会话间切换
- [ ] 知道子代理跑偏时在选择器里用 <kbd>Ctrl</kbd>+<kbd>D</kbd> 精准中断

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 按 `Tab` 没切换 Agent | v2 默认切换主代理的快捷键已改为 `Shift+Tab` | 改按 `Shift+Tab`，或用 `<leader>a` 打开列表选择 |
| `@build` / `@plan` 没反应 | `build` 和 `plan` 是主代理（`mode: primary`），不是子代理 | 主代理用 `Shift+Tab` 切换；`@` 用于调用 `explore`、`general` 或自定义 `subagent` |
| Plan 模式下让它改代码被拒 | `Plan` 内置 `edit: deny`，仅允许写 `~/.opencode/plan/*` | 确认方案后按 `Shift+Tab` 切回 `Build` 再执行改动 |
| `Explore` 拒绝帮我修文件或再调子代理 | `Explore` 是严格只读侦察 Agent，且配置了 `subagent: deny` | 改文件交回 `Build`，需要写文件的独立分包任务交给 `@general` |
| 子代理卡住想单独停掉，不想打断主会话 | 在主会话直接按中断会影响主流程 | 按 `↓` 打开子代理选择器，选中对应子代理后按 `Ctrl+D` 精准中断 |
| 子代理里再派子代理到第 3 层被拦 | 触发 `experimental.subagent_depth` 默认深度上限（`2`） | 尽量扁平并发派发；确需更深层级时在 `opencode.json` 调大 `experimental.subagent_depth` |

---

## 本课小结

1. **主代理控方向，子代理做并发**：`Build`（执行）与 `Plan`（只读规划）用 `Shift+Tab` 切换；`Explore`（只读检索）与 `General`（多步分包）在独立后台子会话里异步并发执行。
2. **隔离上下文是核心价值**：把重检索、独立审查交给子代理，主会话保持轻量清醒。
3. **进阶方向**：想让多 Agent 自动围绕目标闭环验收，继续看 [3.4 目标驱动与后台并发 `/goal`](./04-goal-mode)；想自定义专属岗位 Agent，直接看 [5.2a Agent 快速入门](../5-advanced/02a-agent-quickstart)。

---

## 下一课预告

> 下一课我们用 `/init` 给项目生成高质量的 `AGENTS.md`，让 `Build`、`Plan` 和每个子代理一进项目就懂你的代码规范与目录架构。
>
> 下一课：**[3.3 项目初始化](./03-init)**。

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置（OpenCode v2.6.7）</strong></summary>

> 基准版本：OpenCode `v2.6.7`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 内置 `Build` / `General` / `Explore` 与隐藏 `Compaction` / `Title` / `Summary` 定义及权限 | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/agent.ts#L62-L125) | 62-125 |
| `Plan` 主代理只读限制与 `~/.opencode/plan` 允许路径 | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/plan.ts#L11-L45) | 11-45 |
| `subagent` 异步后台派发、`model` 覆盖与 `sessionID` 追问 Schema | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/tool/plugin/subagent.ts#L21-L60) | 21-60 |
| 子代理最大嵌套深度（`experimental.subagent_depth`，默认 `2`） | [`packages/core/src/session/subagent-depth.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/session/subagent-depth.ts#L7-L23) | 7-23 |
| TUI Agent 切换（`shift+tab` / `<leader>a`）与子会话选择器/中断快捷键 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/tui/src/config/keybind.ts#L140-L180) / [`L251-L254`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/tui/src/config/keybind.ts#L251-L254) | 140-180, 251-254 |

</details>
