---
title: Plan vs Build：规划与执行
subtitle: 两种模式，两种用法
course: OpenCode 中文实战课
stage: 第三阶段
lesson: "3.1"
duration: 10 分钟
practice: 15 分钟
level: 新手
description: 理解 OpenCode v2 的 Plan Agent（只读分析与方案讨论）和 Build Agent（读写执行），掌握 Shift+Tab / Cmd+. 切换、~/.opencode/plan/ 落盘规则以及衔接 /goal 与后台 Subagents 的长链路工作流。
tags:
  - Plan
  - Build
  - 模式
prerequisite:
  - 2.1 界面与基础操作
---

# Plan vs Build：规划与执行

> 💡 **一句话总结**：Plan Agent 只读分析并直接在对话中讨论方案，Build Agent 读写执行。TUI 按 <kbd>Shift</kbd>+<kbd>Tab</kbd> 切换，Desktop 按 <kbd>Cmd</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>.</kbd> 切换。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/3-workflow/plan-build-notes.mini.webp"
     alt="Plan vs Build：规划与执行学霸笔记"
     data-zoom-src="/images/3-workflow/plan-build-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 理解 Plan 和 Build 两个内置 Primary Agents 的职责与权限边界
- 掌握 OpenCode v2 的切换快捷键：TUI 用 <kbd>Shift</kbd>+<kbd>Tab</kbd>，Desktop 用 <kbd>Cmd</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>.</kbd>
- 弄清 Plan 模式默认的「对话讨论优先」行为与 `~/.opencode/plan/` 计划落盘规则
- 学会把 Plan 定好的方案无缝交给 Build + `/goal` 目标验收 + 后台并发 Subagents 自动推进到底

<!-- 📹 演示位：模式切换演示 -->
<!-- TODO: 待录制演示 GIF -->
<!-- ![Plan vs Build 演示](/images/3-workflow/plan-build-demo.gif) -->

---

## 你现在的困境

- AI 一上来就改文件，有时候方向错了还要返工
- 想让 AI 先分析再动手，但不知道怎么锁住它的写入权限
- 按旧教程的 `Tab` 键发现切不了模式，不确定现在该按什么键
- 复杂任务方案聊明白了，切到 Build 后还得一步步催着 AI 做完并跑测试

---

## 什么时候用这一招

- 当你需要：先把改动范围和风险聊清楚，再放手让 AI 改代码
- 而且不想：AI 在你还没拍板时就直接动手修改项目源码

---

## 🎒 开始前的准备

> 确保你已经完成以下事项：

- [ ] 完成了 [2.1 界面与基础操作](../2-daily/01-interface)
- [ ] 有一个包含代码的项目目录

---

## 核心思路

### Plan 和 Build 是什么

Plan 和 Build 是 OpenCode 内置的两个 **Primary Agents**（主助手，基于 `v2.5.1` 源码核验）。

- **Primary Agent**：你可以直接对话的主助手。在 TUI 按 <kbd>Shift</kbd>+<kbd>Tab</kbd> 切换（或输入 `/agents`），在 Desktop 按 <kbd>Cmd</kbd>+<kbd>.</kbd>（macOS）/ <kbd>Ctrl</kbd>+<kbd>.</kbd>（Windows/Linux）切换（或输入 `/agent`）。
- **Subagent**：由主助手按需派发的后台专家助手（如 `@explore`、`@general`），详见 [3.2 认识 Agent](./02-agents)。

| Agent | 类型 | 说明 |
|-------|------|------|
| **Build** | Primary | 默认助手，拥有完整读写与执行工具权限，适合日常开发与实施 |
| **Plan** | Primary | 只读规划助手，先在对话中讨论方案，禁止修改项目源代码 |

### 权限系统与 Plan 默认行为

Plan Agent 通过**权限隔离 + 系统指令**双保险保护你的代码：

| 权限 / 能力 | Plan Agent | Build Agent |
|------------|-----------|------------|
| `edit`（涵盖 `edit` / `write` / `patch`） | 仅放行 `~/.opencode/plan/*`，其余全部 **`deny`** | `allow` |
| `shell`（执行系统命令） | 继承默认规则（可配合权限规则细化控制） | 继承默认规则 |
| `read`（含文件与目录）、`grep`、`glob`、`execute`（含 Code Mode `fetch()` 抓网页）、`websearch` | `allow`（读取 `.env` / `.env.*` 默认 `ask`，`.env.example` 为 `allow`） | 同左 |
| `opencode_api`（Code Mode 里 `fetch("opencode:///api/...")` 调 OpenCode 自身 API） | **`deny`**（`v2.7.0` 起默认） | 继承默认规则 |
| `question`（向你提问澄清） | `allow` | `allow` |

::: warning ⚠️ OpenCode v2 Plan 模式的两条关键行为
1. **默认先在对话里讨论，不主动落盘**：v2 的 Plan 系统指令明确要求 AI 直接在对话中与你讨论方案；**除非你明确要求**，否则不会创建或更新计划文件。当你明确让它把方案写下来时，只允许写入 `~/.opencode/plan/` 目录，不能修改其他文件，也不能让 Subagent 去改。
2. **手动切换才退出 Plan**：v2.5.1 已移除旧版实验性的 `plan_exit` 工具。在 Plan 模式下如果你直接让它「开始改代码」，它会拒绝动手并提醒你手动切换 Agent（TUI 按 <kbd>Shift</kbd>+<kbd>Tab</kbd>，Desktop 按 <kbd>Cmd</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>.</kbd>）。切走后，系统会自动注入退出指令解除 Plan 限制。
:::

### 什么时候用 Plan

- 改造跨多个模块的核心逻辑前，先理清方案和影响面
- 理解陌生代码库、梳理调用链路
- 做代码审查，确保 AI 绝对不会顺手改动仓库文件
- 想在聊天里反复推敲设计细节，再决定是否落盘保存

### 什么时候用 Build

- 需求已经明确，直接写新功能或修 Bug
- 方案在 Plan 里聊透了，切回来正式改代码并跑测试
- 快速原型验证

### 模式选择速查表

| 你的需求 | 推荐模式 | 原因 |
|---------|---------|------|
| 写明确的小功能 / 修简单 Bug | Build | 影响面清晰，直接改效率最高 |
| 重构核心模块 | 先 Plan 后 Build | 先锁定方案和验收标准，再切 Build 实施 |
| 学习新代码库 / 代码审查 | Plan | 权限层禁止改源码，安全探索 |
| 跨多文件复杂改造 | Plan → Build + `/goal` | Plan 定方案，切 Build 用 `/goal` 跑到底并自动验收 |

**简单口诀**：没想清楚 → 先 Plan 聊方案；拍板了 → 切 Build 动手干。

---

## 可用工具

Plan Agent 和 Build Agent 共享一套内置工具，差别在于写入权限受 Plan 规则拦截：

### 只读工具（Plan 和 Build 都可用）

| 工具 | 说明 |
|------|------|
| `read` | 读取文件内容**或列出目录条目**（v2 已合并旧版 `list` 能力） |
| `grep` | 按正则或字面量搜索文件内容 |
| `glob` | 按通配符模式查找文件路径 |
| Code Mode `fetch()` | 抓取网页内容（`v2.7.0` 起独立 `webfetch` 工具已移除，在 `execute` 脚本里用标准 `fetch()`） |
| `websearch` | 联网检索信息 |

### 写入工具（Build 默认全项目可用，Plan 仅限 `~/.opencode/plan/*`）

| 工具 | 说明 |
|------|------|
| `write` | 创建或覆盖文件 |
| `edit` | 局部精确替换文件内容 |
| `patch` | 应用多处文件补丁 |

> 以上三个工具在权限层都归属 `edit` 动作。在 Plan 模式下若尝试修改 `~/.opencode/plan/` 之外的文件，会被直接拦截并提示 `Cannot use <tool> to modify files outside the Plan directory`。

### 执行与协作工具

| 工具 | 说明 |
|------|------|
| `shell` | 执行系统 Shell 命令（v2 标准工具名；旧配置里的 `bash` 会自动兼容映射） |
| `question` | 在需求不明确时向你弹出结构化选项提问 |
| `subagent` | 派发后台并发子代理；Plan 模式指令禁止让子代理修改项目文件 |

---

<AdInArticle />

## 配置说明（可选）

默认配置已经足够日常使用。如果你想在 `opencode.jsonc` 中为 `build` 或 `plan` 定制模型、请求参数或权限，请使用 OpenCode v2 原生字段（顶层为复数 `agents`，权限为有序规则数组 `permissions`，模型推理参数放在 `request.body`）：

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    // Build Agent 配置
    "build": {
      "mode": "primary",
      "model": "anthropic/claude-opus-4-6",
      "request": {
        "body": {
          "temperature": 0.3
        }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "allow" },
        { "action": "shell", "resource": "*", "effect": "allow" }
      ]
    },
    // Plan Agent 配置
    "plan": {
      "mode": "primary",
      "model": "anthropic/claude-opus-4-6",
      "request": {
        "body": {
          "temperature": 0.1
        }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "edit", "resource": "~/.opencode/plan/*", "effect": "allow" },
        { "action": "shell", "resource": "*", "effect": "allow" }
      ]
    }
  }
}
```

**配置项说明**：

- `agents.<id>.model`：使用的模型，支持 `"provider/model"` 或 `"provider/model#variant"` 简写，也支持 `{ providerID, model, variant }` 对象写法
- `agents.<id>.request.body`：透传给模型请求体的参数（如 `temperature`；是否支持取决于具体模型与 Provider）
- `agents.<id>.permissions`：有序权限规则数组，采用**后匹配覆盖前匹配**（last-match-wins）；每条包含 `action`、`resource`、`effect`（`"allow"` / `"deny"` / `"ask"`）。路径类动作（`edit`、`read`、`external_directory`）中的 `~/` 会自动展开为用户主目录

> 💡 **兼容性提示**：如果你有旧版 v1 的 `agent`、`permission`、`temperature`、`bash` 写法，v2 仍保留兼容迁移逻辑，但新配置推荐直接写上面这套 v2 原生格式。修改保存后会热重载生效，无需重启 OpenCode。

---

## 跟我做

### 第 1 步：确认当前 Agent

**为什么**  
先看清现在使用的是哪个主助手。

看输入框下方的状态提示，默认会显示 `Build`。

### 第 2 步：切换到 Plan Agent

**为什么**  
锁住源码写入权限，准备做只读分析与方案讨论。

- **TUI 终端**：按 <kbd>Shift</kbd>+<kbd>Tab</kbd>，直到输入框下方显示 `Plan`（也可以输入 `/agents` 从列表选择）。
- **Desktop 桌面端**：按 <kbd>Cmd</kbd>+<kbd>.</kbd>（macOS）或 <kbd>Ctrl</kbd>+<kbd>.</kbd>（Windows / Linux），或输入 `/agent`（详见 [2.7 OpenCode Desktop 与内置浏览器](/2-daily/07-desktop-app)）。

### 第 3 步：用 Plan Agent 分析代码并讨论方案

**为什么**  
体验只读分析和直接对话定方案，AI 不会动你的项目代码。

输入：

```
@src/main.ts 分析这个文件的结构，列出所有函数和职责，并给出补充 JSDoc 和拆分重复逻辑的改造方案
```

**你应该看到**：AI 用 `read` / `grep` 等只读工具分析代码，并在对话里直接给出方案和你确认细节，**不会**自动建文件或改源码。

如果你希望把最终定稿保存成独立的 Markdown 计划文档，再补充一句：

```
方案没问题，请保存到计划文件里
```

这时 Plan Agent 会把计划写入 `~/.opencode/plan/` 下的文件。

### 第 4 步：切回 Build Agent

**为什么**  
方案敲定了，切回执行模式让 AI 正式改代码。

- **TUI 终端**：再按一次 <kbd>Shift</kbd>+<kbd>Tab</kbd>，切换回 `Build`。
- **Desktop 桌面端**：按 <kbd>Cmd</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>.</kbd> 切回 `Build`。

### 第 5 步：用 Build Agent 实施改动

**为什么**  
体验读写模式，AI 按刚才定好的方案修改项目文件。

输入：

```
按刚才确认的方案开始实施，改完后帮我跑一遍类型检查和测试
```

**你应该看到**：AI 调用 `edit` / `write` 修改代码，并用 `shell` 运行校验命令；你可以随时输入 `/diff` 审阅全部改动。

### 第 6 步：撤销更改（可选）

**为什么**  
如果实施结果不满意，可以一键回滚会话与文件补丁。

```
/undo
```

`/undo` 会将当前会话暂存回滚到上一条用户消息，并利用快照恢复该消息之后被改动的文件；如果撤销过头，用 `/redo` 即可恢复。文件恢复依赖快照功能：在 `opencode.jsonc` 中设置 `"snapshots": false` 会关闭文件快照与文件回滚，但不会关闭会话消息本身的 undo/redo。

---

## 进阶衔接：Plan 定方案后，用 `/goal` 与后台 Subagents 推进到底

对于只改 1–2 个文件的小任务，切回 Build 后普通对话一轮就能结束。但如果面对跨 10 个文件重构、补齐全套单测、排查复杂构建报错这类**长链路任务**，切回 Build 后可以顺手接上 OpenCode v2 的两件重武器：

### 1. Plan 定边界 → Build 跑 `/goal` 自动推进与验收

在 Plan 模式下，把改造清单和「什么算彻底完成」（如 `pnpm typecheck && pnpm test` 全部通过）一起敲定。切回 Build 后，直接把目标交给 `/goal`：

```text
/goal 按刚才确认的方案重构用户认证模块，补齐异常路径单元测试，并确保 pnpm typecheck && pnpm test 全部通过
```

- `/goal` 会在当前会话持续推进，每轮由独立的 Reviewer 对照真实终端输出做验收判断，不达标就自动继续修，直到全部验证通过才停手。
- 随时可以用 `/goal pause`、`/goal resume`、`/goal clear` 接管节奏。

完整用法、五态判定与防烧钱刹车机制，请继续阅读 [3.4 目标驱动与后台并发：/goal 与后台 Subagents](/3-workflow/04-goal-mode)。

### 2. 后台并发 Subagents 拆活提速

在 OpenCode v2 中，`subagent` 工具默认**全部在后台并发运行**。切回 Build 实施大方案时，主会话可以同时派出多个互不重叠的子代理（例如一路 `@explore` 核查全仓调用点、另一路 `@general` 并行写独立模块的单元测试），主会话无需干等，子代理完成后会自动回传 `<background-result kind="subagent">` 结果汇总。

### 3. 上线后的周期性巡检交给 `/automation`

如果改完代码后还需要每天定时巡检构建状态、报错日志，或在收到 MCP 事件时自动触发分析，可以直接用 `/automation` 创建持久化定时或事件任务，详见 [3.5 自动化任务：/automation 定时与事件触发](/3-workflow/05-automations)。

::: details 关于旧版常见的 TODO 清单（todowrite）
在 OpenCode `v2.5.1` 中，`todowrite` 工具被归为 `optInOnly` 实验特性，**所有构建默认关闭**（需通过 `OPENCODE_FLAGS=todo` 或在配置中开启 `experimental.todo: true` 才会注册）。日常跟踪复杂任务进度，推荐直接使用 **Plan 方案文件 + `/goal` 目标验收**，比纯待办清单更能保证每一步落地并验证通过。
:::

---

## 检查点 ✅

> 全部通过才能继续

- [ ] 能在 TUI 用 <kbd>Shift</kbd>+<kbd>Tab</kbd>（或 Desktop 用 <kbd>Cmd</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>.</kbd>）在 Plan 与 Build 之间切换
- [ ] 知道 Plan 默认在对话中讨论方案，仅当你明确要求时才会把计划写入 `~/.opencode/plan/`
- [ ] 确认 Plan 无法修改项目源码，切回 Build 后才能执行代码改动
- [ ] 知道长链路任务在 Plan 定完方案后，切 Build 可衔接 `/goal` 与后台并发 Subagents 自动推进

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
|-----|-----|------|
| 按 `Tab` 没法在 Plan 和 Build 间切换 | v2 已将 TUI 默认 `agent.cycle` 改为 `Shift+Tab` | TUI 改按 <kbd>Shift</kbd>+<kbd>Tab</kbd>；Desktop 按 <kbd>Cmd</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>.</kbd> |
| 让 AI 改文件，它说必须先切换 Agent | 当前停留在 Plan 模式，v2 不会自动切出 Plan | 手动切换回 Build 后再让它执行 |
| Plan 模式下 AI 聊完方案没生成 `.md` 文件 | v2 Plan 默认只对话讨论，不主动落盘 | 明确告诉它「请把方案保存到计划文件」，文件会写入 `~/.opencode/plan/` |
| 在 Plan 模式下想改项目源码报错 | Plan 的 `edit` 权限只放行 `~/.opencode/plan/*` | 这是安全隔离设计，切回 Build 再改代码 |
| AI 在 Build 下改错了文件 | Build 默认允许写入项目文件 | 输入 `/undo` 借助快照回滚，复杂改动下次先走 Plan |

---

## 高级功能（了解即可）

### `steps`：限制自动迭代步数

可以用正整数限制单个 Agent 一轮最多自动迭代多少步。达到上限后，OpenCode 会禁用工具并强制 AI 输出纯文本总结（说明已完成内容、剩余事项和下一步建议）。一次迭代可能包含多个工具调用，因此它限制的是模型推理步数，而不是工具调用总次数。

```jsonc title="opencode.jsonc"
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "plan": {
      "steps": 5 // 最多 5 次自动迭代
    }
  }
}
```

### 自定义 TUI 切换快捷键

在 OpenCode v2 中，TUI 客户端配置统一存放在全局 **`~/.config/opencode/cli.json`**（或 `$XDG_CONFIG_HOME/opencode/cli.json`，不再使用项目级 TUI 配置；如果你还留着旧版 `tui.json` 和 snake_case 键名如 `agent_cycle`，升级启动时会自动迁移进 `cli.json` 并转换为点号命名）。

如果你仍习惯用别的按键切换 Agent，可以在 `cli.json` 中覆盖 `agent.cycle` 与 `agent.cycle.reverse`：

```jsonc title="~/.config/opencode/cli.json"
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "keybinds": {
    "agent.cycle": "shift+tab",      // 切换到下一个主 Agent（v2 默认值）
    "agent.cycle.reverse": "none"    // 切换到上一个主 Agent（默认未绑定）
  }
}
```

### 计划文件存储位置

当你明确要求 Plan Agent 保存计划文件时，它统一保存在用户主目录下的 **`~/.opencode/plan/`**（由 `path.join(global.home, ".opencode", "plan")` 计算，不再区分项目级 `.opencode/plans/` 与全局数据目录）。

```bash
# 查看已保存的计划文件
ls -la ~/.opencode/plan/
```

---

## 本课小结

你学会了：

1. Plan 和 Build 是 OpenCode 内置的两个 Primary Agents，分别负责只读规划与读写执行
2. v2 切换快捷键：TUI 用 <kbd>Shift</kbd>+<kbd>Tab</kbd>，Desktop 用 <kbd>Cmd</kbd>+<kbd>.</kbd> / <kbd>Ctrl</kbd>+<kbd>.</kbd>
3. Plan 默认直接在对话里讨论方案，只有你明确要求才会把计划落盘到 `~/.opencode/plan/`，且切回 Build 需由你手动触发
4. 复杂长链路任务在 Plan 定好方案后，切 Build 配合 `/goal`、后台并发 Subagents 和 `/automation` 可以一路自动推进并验收

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
|-----|---------|------|
| Agent 服务与默认 `build` 选择逻辑 | [`packages/core/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/agent.ts#L13-L110) | 13-110 |
| Build / Explore / General 内置 Agent 注册 | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/agent.ts#L52-L95) | 52-95 |
| Plan Agent 定义、对话讨论指令与 `~/.opencode/plan` 权限 | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L11-L50) | 11-50 |
| Agent 默认基础权限（`*` 与 `.env` 规则） | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L62) | 48-62 |
| v2 `agents` 与 `snapshots` 配置 Schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L63-L75) / [`agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/agent.ts#L11-L26) | 63-75, 11-26 |
| v2 权限规则数组 Schema（`Permission.Ruleset`） | [`packages/schema/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/permission.ts#L56-L67) | 56-67 |
| Agent 配置加载、路径 `~/` 展开与 v1 迁移 | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L63-L132) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L29-L63) | 63-132, 29-63 |
| TUI `agent.cycle` 默认键位（`shift+tab`） | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L177-L179) | 177-179 |
| Desktop `agent.cycle` 默认键位（`mod+.`） | [`packages/app/src/composer/commands.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/composer/commands.tsx#L226-L242) | 226-242 |
| `cli.json` 路径、Schema 与旧 `tui.json` 迁移 | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L31-L34) / [`schema.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/schema.ts#L4-L10) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/migrate.ts#L62-L116) | 31-34, 4-10, 62-116 |
| `steps` 最大步数检查与纯文本收尾提示 | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/llm.ts#L307) / [`max-steps.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/max-steps.ts#L1-L16) | 307, 1-16 |
| `/undo` 与 `/redo` 快照回滚实现 | [`packages/core/src/session/revert.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/revert.ts#L22-L84) / [`session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1310-L1354) | 22-84, 1310-1354 |
| 后台并发 `subagent` 工具与 `todowrite` 默认关闭标志 | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/subagent.ts#L17-L57) / [`flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/flag.ts#L11-L56) | 17-57, 11-56 |

**Plan Agent 权限规则**（`packages/core/src/plugin/plan.ts` 源码定义）：
```typescript
item.permissions.push({ action: "question", resource: "*", effect: "allow" })
item.permissions.push({ action: "edit", resource: "*", effect: "deny" })
item.permissions.push({ action: "edit", resource: path.join(directory, "*"), effect: "allow" })
// directory = path.join(global.home, ".opencode", "plan")
```

</details>

---

## 下一课预告

> 下一课我们学习 **[3.2 认识 Agent](./02-agents)**，学会调用不同专家助手协同完成复杂任务。
