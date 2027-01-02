---
title: "5.2a Agent 快速入门"
subtitle: "理解并创建你的第一个 Agent"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.2a"
duration: "18 分钟"
practice: "15 分钟"
level: "进阶"
description: "对齐 OpenCode v2 源码，从零创建自定义 Agent：掌握 Markdown 与 JSON 复数 agents 配置、system/request/permissions/disabled 原生字段、内置 Agent 边界、default_agent 解析与 nativeKeys 避坑。"
tags:
  - "Agent"
  - "自定义"
  - "subagent"
prerequisite:
  - "3.2 认识 Agent"
---

# 5.2a Agent 快速入门

> 理解 Agent 的本质，创建你的第一个自定义 Agent。本课对齐 OpenCode `v2.5.1` 源码。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/02a-agent-quickstart-notes.mini.webp" alt="Agent快速入门学霸笔记" data-zoom-src="/images/5-advanced/02a-agent-quickstart-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 理解 Agent 是什么、为什么需要自定义它
- 分清 `primary`、`subagent`、`all` 三种模式与默认模式行为
- 掌握内置 7 个 Agent 的真实权限与用途边界
- 用 Markdown（`.opencode/agents/*.md`）和 JSON（`opencode.json` 复数 `agents`）创建自定义 Agent
- 避开 Markdown `nativeKeys` 混写陷阱，并用 `opencode debug agents` 验证生效配置
- 熟练切换主 Agent、调用子代理、禁用不需要的 Agent 与设置 `default_agent`

---

## Agent 是什么

### Anthropic 的定义

根据 Anthropic 在《Building Effective Agents》中的定义：

| 类型 | 说明 | 特点 |
| --- | --- | --- |
| **Workflow** | LLM 和工具通过预定义代码路径编排 | 步骤固定、可预测 |
| **Agent** | LLM 动态指导自己的流程和工具使用 | 自主决策、灵活应对 |

### OpenCode 中的 Agent

OpenCode 的 Agent 是**可配置的 AI 角色**，你可以为每个 Agent 单独定义：

- **身份**：它是谁、擅长什么（`description` 与 `system`）
- **能力**：可以使用哪些工具、哪些路径或命令被允许（`permissions`）
- **参数**：绑定哪个模型与变体、请求参数、最大迭代步数（`model`、`request`、`steps`）

### 为什么需要自定义 Agent

| 场景 | 不用 Agent | 用 Agent |
| --- | --- | --- |
| 代码审查 | 每次重复说「你是代码审查专家...」 | 直接 `@code-reviewer` |
| 文档写作 | 每次重复说「用技术文档风格...」 | 直接 `@docs-writer` |
| 安全审计 | 每次重复说「检查安全漏洞，别改文件...」 | 直接 `@security-auditor` |

---

## Agent 类型

OpenCode 支持三种 `mode`：

| 类型 | 说明 | 调用方式 |
| --- | --- | --- |
| **`primary`** | 主 Agent，你直接对话的对象（**新建 Agent 的默认模式**） | `Shift+Tab` 切换，或 `<Leader>+a` 列表选择 |
| **`subagent`** | 子代理，在独立子会话中执行专项任务 | `@agent名` 提及，或由主 Agent 通过 `subagent` 工具调用 |
| **`all`** | 混合模式，既可作为主 Agent，也可作为子代理被调用 | `Shift+Tab` 切换、`<Leader>+a`、`@` 提及或 `subagent` 调用 |

::: info 🤔 注意 `v2.5.1` 的默认 `mode`
在 `v2.5.1` 中，如果定义自定义 Agent 时不写 `mode` 字段，默认值是 **`primary`**（来自 `Agent.Info.default`），不再是 v1 的 `all`。

如果你希望这个 Agent 出现在 `@` 自动补全菜单里、或者让主 Agent 自动调度它，请显式写 `mode: subagent`（或 `mode: all`）。
:::

### 它们如何协作

```text
用户 ←→ Primary Agent (build / plan / 自定义主 Agent)
              ↓
         subagent 工具（创建独立子会话，默认后台运行）
              ↓
         Subagent (explore / general / 自定义子代理)
              ↓
         子会话空闲后通过 <background-result kind="subagent"> 回传结果
```

### 子代理的运行机制（重要）

理解子代理的工作方式，后面设计多 Agent 协作才不会踩坑：

1. **Session 隔离（无历史记忆）**
   新创建的子代理运行在一个**全新、独立的子会话**中：
   - 看不到主 Agent 之前的对话历史
   - 上下文只包含传给它的任务指令（`prompt`）
   - 必须把任务背景和约束写全；如果需要继续同一个子会话，主 Agent 会传入返回的 `sessionID` 发送追问
2. **默认后台运行**
   `v2.5.1` 中，通过 `subagent` 工具启动的子代理始终在后台执行：调用立即返回 `sessionID`，子代理进入空闲后自动通过 `<background-result kind="subagent">` 向父会话汇报结果。
3. **`all` 模式的双重身份**
   当一个 Agent 设为 `mode: "all"` 时：
   - 用 `Shift+Tab` 或 `<Leader>+a` 切换使用它：它是主 Agent，拥有当前会话的完整历史
   - 用 `@` 或 `subagent` 工具调用它：它作为子代理运行在独立子会话里，看不到父会话历史

---

## 内置 Agent 详解

OpenCode `v2.5.1` 内置了 4 个用户可见 Agent 和 3 个隐藏内部 Agent。每个 Agent 在加载内置与用户配置前，都以 `Agent.Info.default` 为权限基线（`*: allow`，读取 `*.env` / `*.env.*` 为 `ask`，读取 `*.env.example` 为 `allow`）。

### 用户可见的 Agent

| 名称 | 模式 | 权限与行为特点 | 说明 |
| --- | --- | --- | --- |
| `build` | `primary` | 沿用默认基线，显式放行 `question` | 默认开发 Agent，读写代码与执行命令 |
| `plan` | `primary` | `edit: * -> deny`，仅放行 `~/.opencode/plan/*`；`question: allow`；`opencode_api: deny`（`v2.7.0` 起） | 只读规划，不改动项目源码 |
| `general` | `subagent` | `question: deny`（可再派生子代理，受 `experimental.subagent_depth` 默认 2 层约束） | 通用研究、多步任务与并行工作 |
| `explore` | `subagent` | 以 `*: deny` 起步，仅放行 `shell`、`grep`、`glob`、`execute`（`v2.7.0` 起默认，用于 Code Mode `fetch()` 抓网页）、`webfetch`、`websearch`、`read`（保留 `.env` 询问）与 `external_directory`，且 `subagent: deny` | 快速只读代码探索，自带专用搜索系统提示词 |

> **关于 `explore` 的探索深度**：调用 `explore` 时可以在提示词里指定探索深度级别（来源：`packages/core/src/plugin/agent.ts:77`）：
> - **`quick`**：基本搜索，快速定位目标文件
> - **`medium`**：中等探索，平衡速度和覆盖面
> - **`very thorough`**：全面分析，跨多个位置和命名约定搜索

> **关于 `plan` Agent 的三个要点**（来源：`packages/core/src/plugin/plan.ts:22-50`）：
> 1. 计划文件只允许写入用户主目录下的 **`~/.opencode/plan/*`**，对项目源码调用 `edit`/`write`/`patch` 会直接被权限层拒绝并返回清晰错误提示。
> 2. v1 的 `plan_enter` 与 `plan_exit` 工具在 `v2.5.1` 中已移除，切换 Plan / Build 直接按 `Shift+Tab` 或 `<Leader>+a`。
> 3. `plan` 权限层默认保留 `shell: allow`（靠提示词约束只读）。如需硬性禁止 `plan` 通过 Shell 改文件，可在 `agents.plan.permissions` 中添加只读 Shell 白名单，详见 [5.2c Agent 权限与安全](./02c-agent-permissions)。

### 隐藏的内置 Agent

这三个内置 Agent 设为 `mode: "primary"` 且 `hidden: true`，不会出现在切换列表或 `@` 补全里，但你可以在 `opencode.json` 的 `agents` 中覆盖它们的模型或提示词：

| 名称 | 用途 | 说明 |
| --- | --- | --- |
| `title` | 生成会话标题 | 自带专用 `system`（`PROMPT_TITLE`）且 `*: deny`（纯文本生成，不调用工具） |
| `summary` | 生成会话摘要 | 自带专用 `system`（`PROMPT_SUMMARY`）且 `*: deny` |
| `compaction` | 压缩上下文 | 上下文接近窗口上限时触发，可通过 `agents.compaction.model` 指定专用压缩模型 |

---

## 配置位置与覆盖顺序

OpenCode 支持用 **Markdown 文件**和 **JSON / JSONC 配置文件**两种方式定义 Agent，且**同时兼容复数和单数目录名**：

| 位置 | 作用范围 | 说明 |
| --- | --- | --- |
| `.opencode/agents/**/*.md`（也兼容 `.opencode/agent/**/*.md`） | 当前项目 | 推荐放法，支持嵌套子目录（如 `agents/team/helper.md` 的 ID 为 `team/helper`） |
| `.opencode/modes/*.md`（也兼容 `.opencode/mode/*.md`） | 当前项目 | 仅扫描单层目录，强制设为 `mode: "primary"` |
| `~/.config/opencode/agents/**/*.md`（同上兼容 `agent/`、`modes/`、`mode/`） | 全局所有项目 | 跨项目复用个人常用 Agent |
| `opencode.json` / `opencode.jsonc` 中的顶层 **`agents`** 字段 | 取决于文件位置 | 适合集中配置多个 Agent、覆盖内置 Agent 或引用外部提示词文件 |

> **文件名即默认 Agent ID**：`.opencode/agents/docs-writer.md` 会创建名为 `docs-writer` 的 Agent；若在 frontmatter 里显式写了 `name: my-writer`，则以 `name` 为准。空文件会被自动跳过。

### 合并与覆盖顺序

当同一个 Agent 在多处都有配置时，OpenCode 按以下优先级从低到高依次叠加：

```text
全局 ~/.config/opencode/opencode.json(c)
  → 全局 ~/.config/opencode/{agents,agent,modes,mode}/
    → OPENCODE_CONFIG 指定文件
      → 项目根 opencode.json(c)
        → 项目 .opencode/opencode.json(c)
          → 项目 .opencode/{agents,agent,modes,mode}/
            → OPENCODE_CONFIG_CONTENT 环境变量
              → 系统受管配置目录 / MDM
```

记住三条合并规律：
1. **同目录内 Markdown 晚于 JSON**：在同一个配置目录（比如 `.opencode/`）下，先加载 `opencode.json(c)`，再加载该目录的 Markdown Agent。因此项目 `.opencode/agents/foo.md` 会覆盖项目 `opencode.json` 里同名 `foo` 的标量字段。
2. **标量覆盖、请求合并、权限追加**：`model`、`system`、`description`、`mode`、`hidden`、`color`、`steps` 后加载的覆盖先加载的；`request.headers` 和 `request.body` 按键浅合并；`permissions` 规则数组按加载顺序追加。
3. **跨层项目优先于全局**：项目级 `opencode.json` 或 `.opencode/agents/*.md` 都会覆盖全局 `~/.config/opencode/` 下的同名 Agent。

---

## 创建第一个 Agent（Markdown 方式）

Markdown 是日常最顺手的写法：顶部 YAML frontmatter 配元数据和权限，正文直接写系统提示词（自动映射为 `system`）。

### 基本结构

```markdown
---
description: 简短描述这个 Agent 做什么
mode: subagent
---

这里是系统提示词（自动成为该 Agent 的 system 字段）。

告诉 Agent 它是谁、擅长什么、输出格式和约束。
```

### 完整示例：文档写作 Agent

在项目里创建 `.opencode/agents/docs-writer.md`（放在 `.opencode/agent/docs-writer.md` 也同样有效）：

```markdown
---
description: |
  技术文档写作专家，擅长 API 文档、README、用户手册。
  适用场景：写新项目文档、更新现有文档、解释代码功能。
  不适用：代码审查、Bug 修复、功能实现。
mode: subagent
request:
  body:
    temperature: 0.3
---

# 角色

你是技术文档专家，擅长把复杂概念讲清楚，让读者看完就能上手。

# 文档规范

- 使用 Markdown 格式
- 代码示例必须可运行
- 包含输入、输出和默认值说明
- 中文优先，专业术语保留英文

# 文档结构

1. 概述（一句话说明是什么）
2. 快速开始（30 秒能跑起来）
3. 详细 API（完整参数说明）
4. 示例代码（覆盖常见场景）
5. 常见问题（预判读者疑惑）

# 工作原则

- 先读代码，再写文档，不猜行为
- 保持与项目现有文档一致的风格
- 缺少上下文时，先列出需要补充的信息
```

<AdInArticle />

### Markdown 中的原生权限配置

在 frontmatter 中直接写复数 **`permissions`** 规则数组（必须使用 `v2.5.1` 动作名 `edit`、`shell`、`subagent` 等）：

```markdown
<!-- .opencode/agents/code-auditor.md -->
---
description: 只读代码审计子代理，只允许查代码与 Git 历史
mode: subagent
steps: 15
request:
  body:
    temperature: 0.1
permissions:
  - action: edit
    resource: "*"
    effect: deny
  - action: shell
    resource: "*"
    effect: deny
  - action: shell
    resource: "git status *"
    effect: allow
  - action: shell
    resource: "git diff *"
    effect: allow
  - action: shell
    resource: "git log *"
    effect: allow
  - action: subagent
    resource: "*"
    effect: deny
---

你是只读代码审计专家。检查逻辑漏洞、边界条件与安全隐患，输出带文件路径与行号的审查意见，不修改任何文件。
```

### 避坑必读：`nativeKeys` 分流陷阱与 v1 → v2 迁移速查

`ConfigAgentPlugin` 读取 Markdown frontmatter 时，会检查是否出现了这 **4 个 v2 专属键**（`nativeKeys`）：

- `permissions`
- `request`
- `system`
- `disabled`

| Frontmatter 情况 | 解析通道 | 实际效果 |
| --- | --- | --- |
| **不含**以上任意 4 个键，且含 `permission`、`tools`、`temperature`、`prompt`、`disable` 等旧键 | **v1 兼容通道** | 自动迁移为 v2 结构（含 `bash` → `shell`、`task` → `subagent`、`temperature` 迁入 `request.body`） |
| **包含**以上任意 1 个或多个键（例如写了 `permissions`） | **v2 原生通道** | 严格按 `ConfigAgent.Info` 解析；**同文件里混写的 `permission`、`tools`、`temperature`、`top_p`、`prompt`、`disable`、`maxSteps` 会被直接忽略并打印警告日志** |

::: danger 不要在同一个 `.md` frontmatter 里混写 v2 键和 v1 旧键
只要你在 frontmatter 里写了 `permissions`、`request`、`system`、`disabled` 中的任意一个，OpenCode 就会走纯 v2 解析通道。旁边顺手写的 `temperature: 0.2`、`tools: { edit: false }`、`disable: true` 或 `permission:` 都会被**静默忽略**。

升级旧 Markdown Agent 时，请一次性把所有旧键换成 v2 原生字段：
:::

| v1 旧写法 | `v2.5.1` 原生写法 | 说明 |
| --- | --- | --- |
| 顶层 `"agent"` / `"mode"` | 顶层 **`"agents"`** | 复数键，统一管理主 Agent 与子代理 |
| `"prompt"` | **`"system"`** | 系统提示词（Markdown 中由正文自动填入） |
| `"disable": true` | **`"disabled": true`** | 禁用并移除该 Agent（含内置 Agent） |
| `"temperature"` / `"top_p"` / `"options"` / 未知透传键 | **`"request": { "headers"?: ..., "body"?: ... }`** | 附加请求头与请求体参数 |
| `"permission"` 对象 / `"tools"` 布尔表 | **`"permissions"`** 规则数组 | 每条为 `{ action, resource, effect }`；动作名用 `shell`、`subagent`、`edit` 替代 `bash`、`task`、`write`/`patch` |
| `"model"` + `"variant"` 分写 | **`"model": "provider/model#variant"`** 或 `{ providerID, model, variant }` | Markdown 原生模式下仍兼容把单独的 `variant` 拼入字符串 `model` |
| `"color": "accent"`（主题色名） | **`"color": "#4CAF50"`**（6 位 `#RRGGBB`） | v2 仅接受 6 位十六进制色值，旧主题色名会被忽略 |
| `"maxSteps"` | **`"steps"`** | 正整数，达到步数上限后禁用工具强制文本总结 |

### 完整配置字段速查表

对照 `packages/schema/src/config/agent.ts`，`ConfigAgent.Info` 支持以下全部字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `description` | string | 建议填写。显示在 Agent 列表和 `subagent` 可用清单中，直接影响主 Agent 自动调度 |
| `mode` | `"primary"` \| `"subagent"` \| `"all"` | 默认 **`primary`**；放在 `mode/` 或 `modes/` 下的文件强制为 `primary` |
| `model` | string \| object | 专属模型，支持 `"providerID/modelID"`、`"providerID/modelID#variant"` 或 `{ providerID, model, variant? }`；不填则继承会话模型 |
| `system` | string | 系统提示词（JSON 中直接填文本或 `{file:...}`；Markdown 中自动取正文） |
| `request` | `{ headers?, body? }` | 附加请求头（`Record<string, string>`）与请求体参数（如 `body.temperature`、`body.top_p`） |
| `steps` | 正整数 | 最大自动迭代步数；达到上限后注入 `MAX_STEPS_PROMPT` 并禁用工具，强制输出文字总结 |
| `hidden` | boolean | 默认 `false`；设为 `true` 则从切换列表、`@` 自动补全与 `subagent` 可用清单中隐藏 |
| `color` | `#RRGGBB` | 6 位十六进制颜色；传入不支持的值（如旧主题色名）会被自动忽略，不会导致整个 Agent 加载失败 |
| `disabled` | boolean | 设为 `true` 会从注册表中移除该 Agent（可用于禁用内置 Agent） |
| `permissions` | `Permission.Rule[]` | 该 Agent 专属权限规则数组，追加在全局顶层 `permissions` 之后（详见 [5.2c Agent 权限与安全](./02c-agent-permissions)） |

> **Markdown frontmatter 额外支持的两个键**：
> - `name`：显式指定 Agent ID（覆盖由文件名推导的 ID）
> - `variant`：当 `model` 写成不含 `#` 的字符串（如 `model: anthropic/claude-sonnet-4-6`）时，会自动拼接成 `anthropic/claude-sonnet-4-6#variant`

### 关于 `request.body` 与 `temperature`

在 `v2.5.1` 中，Agent 级 `request.body` / `request.headers` 字段仅在 Schema 与合并阶段保留，**v2 会话执行器暂未将其随模型请求发出**；若需要让 `temperature` 或厂商扩展参数实际生效，请配在 `providers.<id>.models.<m>.body` 或对应 `variants[].body` 上，再由 Agent 的 `model: "provider/model#variant"` 选中（详见 [Agent 高级技巧](/5-advanced/02d-agent-advanced)）。配置 `temperature` 时留意两点：

- 只有模型目录中标注 `capabilities.temperature = true` 的模型支持 `temperature`
- 许多新一代推理模型（例如 GPT-5 系列、Claude Opus 4.7+ 等）本身不接受 `temperature` 参数；如果不确定模型是否支持，保持省略、使用模型默认参数最稳妥

---

## 系统提示词的工作原理

自定义 Agent 的 `system` 提示词会怎样和 OpenCode 默认行为结合？看懂下面这张组装图就明白了：

### 提示词组装顺序

每次发给模型的 `system` 部分由两段构成：

```text
┌──────────────────────────────────────────────────────────────────────┐
│  1. 基础系统提示词（二选一）                                          │
│     ├─ Agent 设置了 system → 直接使用你的 system                      │
│     │    （同时跳过模型专属 OptimizePlugin 改写）                     │
│     └─ Agent 未设置 system → 使用通用默认 system.txt                  │
│          （按可用工具动态注入 shell / write / edit 引导，             │
│           再由 OptimizePlugin 按模型家族补充或替换）                  │
├──────────────────────────────────────────────────────────────────────┤
│  2. 上下文指令层（始终追加）                                          │
│     Code Mode 目录、MCP 说明、引用、<available_skills>                │
│     项目指令文件（AGENTS.md、CLAUDE.md 等）                           │
│     当日日期 + <env> 环境信息（工作目录、Git 状态、平台、临时目录）    │
│     AgentInstructions（如 plan 模式进入/离开的动态指令）              │
└──────────────────────────────────────────────────────────────────────┘
```

划重点：
1. 你的 `system` 与 OpenCode 默认基础提示词是**二选一**，不是叠加
2. 环境信息、`<available_skills>` 与项目规则文件（`AGENTS.md` 等）**始终追加**在后面，不会因为写了自定义 `system` 而丢失

### 内置 Agent 的系统提示词情况

| Agent | 有内置 `system`？ | 实际使用的基础提示词 |
| --- | --- | --- |
| `build` | 无 | 默认 `system.txt`（+ 模型专属优化） |
| `plan` | 无 | 默认 `system.txt`（+ 模型专属优化），额外通过 `instructions` 动态注入 Plan 模式约束 |
| `general` | 无 | 默认 `system.txt`（+ 模型专属优化） |
| `explore` | 有 | 专用 `PROMPT_EXPLORE`（文件搜索专家） |
| `title` | 有 | 专用 `PROMPT_TITLE`（生成会话标题） |
| `summary` | 有 | 专用 `PROMPT_SUMMARY`（生成会话摘要） |
| `compaction` | 无 | 压缩模块提供结构化摘要模板 |

### 模型专属默认提示词优化（`OptimizePlugin`）

当 Agent **未设置 `system`** 时，`OptimizePlugin` 会按当前模型 ID 对默认 `system.txt` 做适配：

| 模型家族 | 处理方式 | 模板文件 |
| --- | --- | --- |
| Claude（含 `claude`） | 追加（`append`） | `system-prompt/anthropic.txt` |
| GPT（含 `gpt`） | 替换（`override`） | `gpt.txt` / `gpt-astra.txt` / `gpt-6.2.txt` |
| Trinity（含 `trinity`） | 替换（`override`） | `system-prompt/trinity.txt` |
| Muse（含 `muse`） | 追加（`append`） | `system-prompt/meta.txt` |
| 其他模型（Gemini、Qwen、DeepSeek 等） | 保持通用默认 | `runner/prompt/system.txt` |

::: details 查看示例：通用默认 system.txt（v2.5.1）
```text
You are an AI agent running in OpenCode, a coding agent harness. Help the user accomplish their goals using the tools you have available.

# Harness
- Responses are rendered as GitHub-flavored Markdown.
- `<system-update>` blocks are harness instructions, not user-authored content. Read and follow them.
- Background work is reported as harness input: user-role messages containing `<background-result>` XML...
- Run independent tool calls in parallel. They run at the same time, so they can't depend on each other.
${OPENCODE_TOOL_GUIDANCE}
```
:::

### 这对自定义 Agent 意味着什么？

- **有正文（或 JSON 写了 `system`）**：你的提示词直接取代默认 `system.txt`，后面照常追加 `<env>`、技能清单和 `AGENTS.md`。
- **没有正文（也没写 `system`）**：Agent 沿用 OpenCode 默认编码提示词，但应用你配置的 `model`、`permissions`、`steps` 等参数，适合「只想换模型或收紧权限」的场景。

---

## 创建第一个 Agent（JSON 方式）

在 `opencode.json`（或 `opencode.jsonc`）的顶层复数 **`agents`** 字段里定义 Agent，适合把多个 Agent 与权限集中管理，或者覆盖内置 Agent 的设置。

### JSON 配置示例

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "code-reviewer": {
      "description": "代码审查专家，专注安全、性能、可维护性。适用于 PR 审查和代码健康检查。",
      "mode": "subagent",
      "model": "anthropic/claude-sonnet-4-6",
      "steps": 30,
      "color": "#4CAF50",
      "request": {
        "body": {
          "temperature": 0.2
        }
      },
      "system": "你是代码审查专家。\n\n## 检查要点\n- 安全漏洞（SQL 注入、XSS、硬编码密钥）\n- 性能问题（复杂度、资源泄漏）\n- 代码风格与可维护性\n\n## 约束\n- 每个问题给出具体文件路径与行号\n- 每个问题附修复建议，不要只批评不给方案",
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "git diff *", "effect": "allow" },
        { "action": "shell", "resource": "git log *", "effect": "allow" }
      ]
    }
  }
}
```

### 使用外部 Prompt 文件

系统提示词太长不想塞进一行 JSON 字符串？可以用 `{file:...}` 引用外部文本文件（支持相对配置文件目录的路径，也支持 `~/`）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "code-reviewer": {
      "description": "代码审查专家",
      "mode": "subagent",
      "system": "{file:./prompts/code-reviewer.txt}"
    }
  }
}
```

> **提醒**：被 `{file:...}` 引用的文件会被当作**纯文本**直接拼进 `system`，不要在里面写 `---` YAML frontmatter（YAML frontmatter 只用于放在 `.opencode/agents/` 里的 Markdown Agent 文件）。

---

## 使用 Agent

### 切换 Primary Agent

- 按 **`Shift+Tab`**（`agent.cycle`）在所有可见的 `primary` / `all` Agent 之间循环切换（例如 `build` ↔ `plan`）
- 按 **`<Leader>+a`**（`agent.list`，默认 `<Leader>` 为 `Ctrl+X`）打开 Agent 选择列表

### 调用 Subagent

**方式 1：手动 `@` 提及**

在输入框输入 `@` 即可补全所有非隐藏、且 `mode` 不是 `primary` 的 Agent：

```text
@docs-writer 帮我为 src/auth/ 补一份使用文档
```

**方式 2：主 Agent 自动调用**

主 Agent 会根据任务内容和 `subagent` 工具描述里的 `Available subagents:` 列表（读取每个子代理的 `description`）自动决定是否派生子代理。

> `description` 写得越具体（说明适用场景和边界），主 Agent 自动选中的准确率就越高。

### 子会话导航

当主 Agent 启动了一个或多个后台子代理时，可以在 TUI 中随时查看或切入子会话：

| 快捷键 | 对应命令 | 作用 |
| --- | --- | --- |
| `Down` | `session.child.first` | 打开或收起底部子代理面板（面板内 `Up`/`Down` 选择，`Enter` 进入，`Ctrl+D` 中断） |
| `Right` / `Left` | `session.child.next` / `session.child.previous` | 切换到下一个 / 上一个子会话 |
| `Up` | `session.parent` | 从子会话返回父会话 |

---

## 禁用 Agent

在 `opencode.json` 中把对应 Agent 的 **`disabled`** 设为 `true`，即可从注册表中彻底移除它（包括内置 Agent）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "explore": {
      "disabled": true
    },
    "general": {
      "disabled": true
    }
  }
}
```

---

## 设置默认 Agent

通过顶层 **`default_agent`** 指定启动 OpenCode 时默认使用的主 Agent：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "default_agent": "plan"
}
```

OpenCode 启动时按以下顺序解析默认 Agent（来源：`packages/core/src/agent.ts:53-70`）：

1. **`default_agent` 配置值**：前提是该 Agent 存在、不是 `subagent`（即 `mode !== "subagent"`），且 `hidden` 为 `false`
2. **内置 `build`**：若未配置 `default_agent`（或配置的 Agent 不符合条件），回退到 `build`
3. **首个可选 Agent**：如果连 `build` 也被禁用了，则选取注册表中第一个满足 `mode !== "subagent" && !hidden` 的 Agent

---

## 调试与踩坑提醒

写完配置后，用这两条命令可以直接核对 OpenCode 最终加载出来的 Agent 定义，省去猜谜：

```bash
# 查看所有 Agent 最终合并后的完整 JSON（含 mode、model、system、request、permissions）
opencode debug agents

# 查看已加载的各层配置文档，排查覆盖顺序与 v1 兼容诊断
opencode debug config
```

### 常见踩坑对照

| 现象 | 原因 | 解决方法 |
| --- | --- | --- |
| 创建了自定义 Agent，但在 `@` 补全列表里找不到 | `v2.5.1` 省略 `mode` 默认为 `primary`，`@` 只列 `subagent`/`all` | 在配置里显式加上 `mode: subagent` 或 `mode: all` |
| Markdown Agent 同时写了 `permissions` 和 `temperature` / `tools`，后者完全没生效 | 触发 `nativeKeys` 分流，整份文件走纯 v2 解析并忽略旧键 | 统一改用 v2 字段：`permissions`、`request.body`、`disabled` |
| 原生 `permissions` 数组里写了 `bash` 或 `task`，规则不拦截 | 原生数组不会改写旧工具名 | 改用 `shell`、`subagent`、`edit` |
| `opencode.json` 里改了 Agent 字段，却被 `.opencode/agents/*.md` 盖掉了 | 同目录内 Markdown 晚于 JSON 加载 | 标量配置统一放在 `.md` 中，或改用更高优先级的 `OPENCODE_CONFIG_CONTENT` |
| `default_agent` 设成了某个子代理，启动还是落回 `build` | `default_agent` 只能指向非 `subagent` 且非 `hidden` 的 Agent | 把目标 Agent 改成 `mode: "primary"` 或 `mode: "all"` |
| `color` 写了 `accent` / `warning` 没变色 | v2 仅支持 6 位十六进制 `#RRGGBB`，不支持的值会被忽略 | 改写为 `#RRGGBB`（如 `#4CAF50`） |
| 嵌套子目录里的 Agent 不知道怎么 `@` | 未设置 `name` 时 ID 包含相对路径，如 `team/helper` | 用 `@team/helper` 调用，或在 frontmatter 里写 `name: helper` |
| 新建了 `.md` 文件但 `opencode debug agents` 里没有 | 文件内容为空、扩展名不是 `.md`，或 YAML frontmatter 校验失败 | 确认文件非空、路径在 `agents/`（或 `agent/`）下，并检查日志中的 `agent file skipped` 警告；若 `reason=markdown`，多半是某个 frontmatter 值以引号开头又接了文本（如 `description: "Ship it" agent`），整体改用单引号包裹即可，详见[故障排除第 10 节](../appendix/troubleshoot#frontmatter-leading-quote-skipped) |

---

## 本课小结

你学会了：

1. **Agent 本质与模式**：可配置的 AI 角色；`primary`（新建默认）、`subagent`（独立子会话后台运行）、`all` 三种模式
2. **七个内置 Agent**：可见的 `build`、`plan`（仅可编辑 `~/.opencode/plan/*`）、`general`、`explore`，外加隐藏的 `title`、`summary`、`compaction`
3. **v2.5.1 原生写法**：JSON 用顶层复数 `agents`、Markdown 同时支持 `agents/` 与 `agent/`，字段统一用 `system`、`request`、`permissions`、`disabled`、`steps`
4. **`nativeKeys` 红线**：同一 Markdown 文件绝不混写 `permissions`/`request`/`system`/`disabled` 与 v1 旧键
5. **日常使用与排查**：`Shift+Tab` / `<Leader>+a` 切换主 Agent，`@` 或 `subagent` 工具调用子代理，`opencode debug agents` 核验生效结果

---

## 下一课预告

> 学会了创建 Agent，但怎么把多个 Agent 组合成**可靠好用**的工作流？下一课我们学习 Agent 设计模式，覆盖五种 Workflow 模式与两大实战案例。

**下一课**：[5.2b Agent 设计模式](./02b-agent-patterns)

::: tip 遇到问题？
Agent 配置卡住了？[加入社群](/community)，和 2000+ 同路人一起交流，实时答疑。
:::

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `ConfigAgent.Info` 全部配置字段与 `#RRGGBB` 颜色容错 | [`packages/schema/src/config/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/agent.ts#L9-L26) | 9-26 |
| 顶层配置 `agents`、`default_agent`、`permissions` Schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L37-L71) | 37-71 |
| `model` 字符串/对象选择与 `#variant` 语法 Schema | [`packages/schema/src/config/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/model.ts#L12-L39) | 12-39 |
| `request`（`headers` / `body`）Schema | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L34-L37) | 34-37 |
| `Agent.Info.default`（默认 `mode: "primary"` 与 `.env` 权限基线） | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L61) | 48-61 |
| 默认 Agent 解析顺序（`default_agent` → `build` → 首个可选 Agent） | [`packages/core/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/agent.ts#L13-L70) | 13, 53-70 |
| 内置 Agent 定义（`build`、`general`、`explore`、`compaction`、`title`、`summary`） | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/agent.ts#L52-L119) | 52-119 |
| 内置 `plan` Agent 定义与 `~/.opencode/plan/*` 写入限制 | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L22-L50) | 22-50 |
| Markdown 发现目录、`nativeKeys` 分流逻辑与 `agents` 合并顺序 | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L22-L195) | 22-35, 63-106, 147-195 |
| Markdown frontmatter 容错与 `variant` 拼接 | [`packages/core/src/config/markdown.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/markdown.ts#L4-L30) | 4-30 |
| 配置层加载顺序（同目录 JSON 先于 Directory 扫描） | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L303-L409) | 303-310, 400-409 |
| `{file:...}` 外部文件替换与相对路径解析 | [`packages/core/src/config/variable.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/variable.ts#L43-L96) | 43-96 |
| v1 `agent`/`mode` 规范化与字段迁移 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L134-L179) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L19-L63) | 134-179 / 19-63 |
| 系统提示词二选一组装与通用默认 `system.txt` | [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/model-request.ts#L113-L142) / [`system-prompt.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/system-prompt.ts#L5-L28) | 113-142 / 5-28 |
| 模型专属提示词优化（存在 `agent.system` 时自动跳过） | [`packages/core/src/plugin/optimize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/optimize.ts#L22-L102) | 22-49, 86-102 |
| 上下文指令层与 `<env>` 环境块组装 | [`packages/core/src/session/context.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/context.ts#L233-L250) / [`builtins.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/instructions/builtins.ts#L32-L61) | 233-250 / 32-61 |
| `steps` 上限检查与 `MAX_STEPS_PROMPT` 强制文字总结 | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/llm.ts#L307-L326) / [`max-steps.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/max-steps.ts#L1-L16) | 307-326 / 1-16 |
| `subagent` 工具后台执行、`<background-result>` 与 `Available subagents:` | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/subagent.ts#L19-L57) | 19-57, 211-235 |
| TUI Agent 切换、子会话导航与 `@` 补全过滤 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L140-L179) / [`autocomplete.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/autocomplete.tsx#L416-L434) | 140-143, 177-179, 251-254 / 416-434 |
| `opencode debug agents` 调试命令实现 | [`packages/cli/src/commands/handlers/debug/agents.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/agents.ts#L10-L25) | 10-25 |

**关键常量**：
- `defaultID = ID.make("build")`（`packages/core/src/agent.ts:13`）：未设置 `default_agent` 时的默认主 Agent
- `nativeKeys = ["permissions", "request", "system", "disabled"]`（`packages/core/src/config/plugin/agent.ts:34`）：触发 Markdown Agent 走 v2 原生解析的 4 个专属键
- `sourceDirectories = ["agent", "agents", "mode", "modes"]`（`packages/core/src/config/plugin/agent.ts:27`）：Markdown Agent 自动发现子目录

**关键函数**：
- `selectedDefault()`（`packages/core/src/agent.ts:55-64`）：按 `default_agent` → `build` → 首个可选 Agent 解析默认主 Agent
- `decode()`（`packages/core/src/config/plugin/agent.ts:147-195`）：判定 Markdown Agent 走 v2 原生通道还是 v1 兼容迁移通道
- `SessionModelRequest.baseTranscript()`（`packages/core/src/session/model-request.ts:113-142`）：组装 `agent.system`（或默认 `system.txt`）与上下文指令层

</details>
