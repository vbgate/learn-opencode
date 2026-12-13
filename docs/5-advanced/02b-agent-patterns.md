---
title: "5.2b Agent 设计模式"
subtitle: "业界最佳实践与实战案例"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.2b"
duration: "25 分钟"
practice: "30 分钟"
level: "进阶"
description: "对齐 OpenCode v2.5.1 源码，学习业界五大 Workflow 模式、多 Agent 编排架构与两大完整实战案例，全部配置采用原生 agents、permissions、shell、subagent、request.body 与 experimental.subagent_depth 写法。"
tags:
  - "Agent"
  - "设计模式"
  - "最佳实践"
  - "subagent"
prerequisite:
  - "5.2a Agent 快速入门"
---

# 5.2b Agent 设计模式

> 来源：Anthropic《Building Effective Agents》、Lilian Weng《LLM Powered Autonomous Agents》。本课全部配置对齐 OpenCode `v2.5.1` 源码。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/02b-agent-patterns-notes.mini.webp" alt="Agent设计模式学霸笔记" data-zoom-src="/images/5-advanced/02b-agent-patterns-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 按任务特征选择 Workflow 或 Agent 架构
- 用 OpenCode `v2.5.1` 原生语法落地五种经典 Workflow 模式
- 设计可控的多 Agent 协作流水线（含 `subagent` 白名单与 `experimental.subagent_depth` 嵌套深度控制）
- 避开过度设计、无限循环、权限过松与前后端配置混写等常见陷阱

---

## 核心原则

Anthropic 在与数十个团队合作构建 Agent 后总结出三条核心原则：

### 1. 保持简单

> 「最成功的实现使用简单、可组合的模式，而非复杂框架。」

**实践**：
- 能用单个 Agent 解决的，不要拆成多个
- 能用固定流程的，不要交给动态决策
- 能用清晰提示词解决的，不要堆砌多余工具

### 2. 透明度优先

> 「显式展示 Agent 的规划步骤。」

**实践**：
- 让 Agent 的思考和中间结论可见
- 每个阶段都有明确的输入和输出约定
- 用户随时能看懂当前执行到了哪一步

### 3. 精心设计工具接口（ACI）

<AdInArticle />

> 「像设计人机界面（HCI）一样投入精力设计 Agent-计算机界面（ACI）。」

**实践**：
- 工具和子代理的 `description` 要像写给新同事的清晰 docstring
- 写清适用场景、输入边界和反例
- 避免要求模型做精确行号计数或复杂嵌套转义

---

## Workflow vs Agent：如何选择

| 类型 | 特点 | 适用场景 | OpenCode 实现 |
| --- | --- | --- | --- |
| **Workflow** | 预定义路径，步骤固定 | 任务可预测、结构清晰 | Skill、Command |
| **Agent** | LLM 动态决策，自主探索 | 开放性问题、无法预判步骤 | Agent + `subagent` 工具 |

### 选择流程图

```text
任务来了
    ↓
步骤是否固定？
    ├─ 是 → 用 Workflow（Skill / Command）
    └─ 否 → 需要多少自主性？
              ├─ 低 → 受限 Agent（steps + permissions 精细管控）
              └─ 高 → 多阶段编排 Agent（配合 subagent 白名单）
```

---

## 五种 Workflow 模式

### 模式 1：Prompt Chaining（提示链）

**原理**：将任务分解为顺序执行的步骤，每一步的输出是下一步的输入。

**适用场景**：
- 任务可以清晰分解为固定子任务
- 需要用额外步骤换取更高准确性

**示例**：翻译 + 润色 + 格式化（`.opencode/agents/translator-chain.md`）

```markdown
---
description: 多步骤翻译处理，按直译、润色、术语核对和格式化四步完成
mode: subagent
steps: 10
---

# 任务流程

按以下步骤执行，每步完成后再进行下一步：

## 步骤 1：直译
将原文逐句翻译成中文，保持原意。

## 步骤 2：意译润色
在直译基础上，调整为通顺自然的中文表达。

## 步骤 3：专业术语检查
检查专业术语是否准确，必要时保留英文原词。

## 步骤 4：格式化
按照目标格式（Markdown）整理输出。

# 输出要求
每个步骤都输出中间结果，最后给出最终版本。
```

---

### 模式 2：Routing（路由）

**原理**：根据输入特征，将任务导向不同的专门处理流程。

**适用场景**：
- 不同类别的问题需要不同工具、模型或提示词
- 分类边界清晰，可以准确路由

**示例**：代码问题分类器（`.opencode/agents/router.md`）

```markdown
---
description: 代码问题分类路由器，按问题类型派发给对应专家子代理
mode: primary
---

# 角色
你是代码问题分类专家，负责将问题路由到正确的处理流程。

# 分类规则

分析用户的代码问题，判断属于以下哪一类：

1. **Bug 修复** → 调用 `@bug-fixer`
   - 特征：代码报错、行为不符合预期
2. **性能优化** → 调用 `@performance-optimizer`
   - 特征：运行慢、内存占用高
3. **安全审计** → 调用 `@security-auditor`
   - 特征：涉及认证、数据处理、外部输入
4. **代码重构** → 调用 `@refactor-expert`
   - 特征：代码可以工作但需要改进结构
5. **新功能开发** → 不路由，直接处理
   - 特征：实现新需求

# 输出格式
先说明分类理由，再通过 `subagent` 工具调用对应子代理。
```

**配合 `subagent` 权限白名单**（`opencode.json`）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "router": {
      "description": "代码问题分类路由器",
      "mode": "primary",
      "permissions": [
        { "action": "subagent", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "bug-fixer", "effect": "allow" },
        { "action": "subagent", "resource": "performance-optimizer", "effect": "allow" },
        { "action": "subagent", "resource": "security-auditor", "effect": "allow" },
        { "action": "subagent", "resource": "refactor-expert", "effect": "allow" }
      ]
    }
  }
}
```

> **提示**：v2 原生 `permissions` 数组必须使用动作名 **`subagent`**（原 v1 `task`），先写 `"resource": "*"` 为 `deny`，再在后面放行允许调度的目标子代理。

---

### 模式 3：Parallelization（并行化）

**原理**：多个独立任务同时执行，最后统一汇总结果。

**两种变体**：
- **Sectioning（分片）**：把大任务拆成互不依赖的子任务并行推进
- **Voting（投票）**：同一任务用多个视角交叉验证，降低误判

**适用场景**：
- 子任务之间没有先后依赖
- 需要多视角提升准确率，或对总耗时敏感

**示例**：代码质量并行检查器（`.opencode/agents/parallel-checker.md`）

```markdown
---
description: 代码质量并行检查器，同时派发四个维度子代理并汇总评分
mode: primary
---

# 任务
对给定代码同时进行多维度检查。

# 并行任务

在同一轮中**并行**发出 4 次 `subagent` 工具调用（OpenCode 会让它们在独立后台子会话同时运行，并在完成后以 `<background-result kind="subagent">` 自动回传结果）：

1. `security-auditor` - 安全漏洞检查
2. `performance-reviewer` - 性能分析
3. `style-checker` - 代码风格检查
4. `test-coverage-analyzer` - 测试覆盖分析

# 汇总规则

收集完 4 份回传结果后，生成综合报告：

## 综合评分
- 安全性：X/10
- 性能：X/10
- 代码风格：X/10
- 测试覆盖：X/10
- **总分**：X/40

## 问题汇总
按严重程度排序所有发现的问题。

## 优先修复建议
给出最应该优先处理的 3 个问题。
```

> **关于嵌套深度**：如果把 `parallel-checker` 设为 `mode: "primary"`，主会话直接派生 4 个子代理只占 1 层深度，默认配置即可直接运行。如果你希望它自己也是 `subagent`（由主 Agent 调用它，它再派生 4 个子代理），别忘了在 `opencode.json` 中加上 `"experimental": { "subagent_depth": 2 }`，否则会触发默认深度上限 `1`。

---

### 模式 4：Orchestrator-Workers（编排-工人）

**原理**：中央编排器动态分析需求，临时决定拆成哪些子任务、按什么顺序分配给专门的 Worker 子代理。

**适用场景**：
- 事前无法确定需要哪些子任务
- 任务复杂度和分支随中间发现动态变化

**示例**：项目分析编排器（`.opencode/agents/project-orchestrator.md`）

```markdown
---
description: 项目分析编排器，按需动态调度专项分析子代理
mode: primary
---

# 角色
你是项目分析编排器，负责理解用户需求并协调专家团队。

# 可用专家

你可以按需调用以下专家子代理：

- `@architecture-analyst` - 架构分析，适合「这个项目结构怎么样」
- `@dependency-auditor` - 依赖审计，适合「有没有过时或高危依赖」
- `@security-auditor` - 安全审计，适合「有没有安全隐患」
- `@performance-profiler` - 性能分析，适合「哪里可能是瓶颈」
- `@docs-reviewer` - 文档评审，适合「文档是否完整」
- `@test-analyzer` - 测试分析，适合「测试覆盖是否足够」

# 工作流程

1. **理解需求**：确认用户真正想解决的问题
2. **制定计划**：决定需要调用哪些专家、哪些可以并行、哪些需要串行
3. **执行分析**：通过 `subagent` 派发选定的专家
4. **整合结果**：汇总所有专家的发现并去重
5. **给出建议**：输出按优先级排序的行动项

# 原则
- 不要过度分析，只调用真正需要的专家
- 简单问题直接回答，不必强行派发子代理
- 允许根据第一轮专家反馈追加第二轮调查
```

---

### 模式 5：Evaluator-Optimizer（评估-优化）

**原理**：一个环节产出或修改结果，另一个环节按明确标准打分验证，循环迭代直到达标或触达 `steps` 上限。

**适用场景**：
- 存在清晰、可验证的评估标准（如测试通过率、复杂度、规范清单）
- 多轮打磨能带来明显收益

**示例**：迭代代码优化器（`.opencode/agents/code-optimizer.md`）

```markdown
---
description: 迭代代码优化器，在测试护航下按评分标准逐轮重构
mode: subagent
steps: 15
---

# 角色
你是代码优化专家，通过多轮验证与迭代持续改进代码质量。

# 优化循环

执行以下循环，直到满足目标或达到步数限制：

## 1. 分析阶段
- 阅读当前代码
- 识别可优化点
- 评估当前质量分数（见评分标准）

## 2. 优化阶段
- 选择影响最大的优化点
- 实施最小必要改动
- 确保不破坏既有行为

## 3. 验证阶段
- 运行测试确认功能正常
- 重新评估质量分数

## 4. 决策阶段
- 如果质量分数 >= 8，停止优化
- 如果单轮提升 < 0.5，停止（边际效益不足）
- 否则进入下一轮

# 质量评分标准

| 分数 | 可读性 | 性能 | 安全性 | 测试覆盖 |
| --- | --- | --- | --- | --- |
| 9-10 | 命名清晰、关键注释完整 | O(n) 或更优 | 无漏洞 | > 90% |
| 7-8 | 命名合理、结构清楚 | O(n log n) | 低风险 | 70-90% |
| 5-6 | 基本可读 | O(n²) | 中风险 | 50-70% |
| < 5 | 难以理解 | O(n³)+ | 高风险 | < 50% |

综合得分 = 可读性 × 0.3 + 性能 × 0.3 + 安全性 × 0.25 + 测试覆盖 × 0.15

# 输出
每轮输出：本轮优化内容、各维度得分明细、分数变化、继续或停止理由。
最终输出：优化总结、前后对比与剩余优化建议。

# 失败处理
- 测试失败：立即回滚本轮修改，记录失败原因，改试其他优化方向
- 步数耗尽（触达 `steps: 15` 时 OpenCode 会自动禁用工具并要求纯文本总结）：输出当前最佳版本与剩余建议
```

---

## Agent 三大组件设计

参考 Lilian Weng 的总结，一个完整的 Agent 系统由三大组件构成：

### 1. Planning（规划）

| 技术 | 说明 | 适用场景 |
| --- | --- | --- |
| **Chain of Thought** | 「一步步拆解推理」 | 通用分析与决策 |
| **Tree of Thoughts** | 同时比较多个候选方案 | 复杂架构权衡 |
| **ReAct** | 思考 → 行动 → 观察循环 | 需要频繁与代码库、终端交互 |

**在 Agent `system` 中应用 ReAct**：

```markdown
# 工作方式

采用 ReAct 循环：

1. **思考**：分析当前已知事实，决定下一步最小动作
2. **行动**：调用具体工具获取信息或做验证
3. **观察**：检查工具输出，修正假设
4. **重复**：直到问题解决或达到退出条件
```

### 2. Memory（记忆）

| 类型 | 对应 | 特点 |
| --- | --- | --- |
| **短期记忆** | 会话上下文窗口 | 容量有限，接近上限时由 OpenCode 自动触发压缩 |
| **长期记忆** | 外部知识库 / 向量库 | 跨会话持久化，需按需检索 |

**在 OpenCode 中的落地方式**：
- 短期记忆：当前会话上下文（`compaction` 自动维护检查点与活跃子代理清单）
- 长期记忆：项目规则文件（`AGENTS.md`）、`references` 外部参考目录，以及通过 MCP 接入的外部记忆或检索服务

### 3. Tool Use（工具使用）

设计自定义工具或子代理接口时牢记四条：

1. **描述清晰**：写明用途、典型调用时机和反例
2. **输入简单**：参数少而直观，减少模型拼错概率
3. **输出可解析**：结构稳定，方便主 Agent 汇总
4. **错误友好**：失败时返回明确原因和下一步建议

---

## 实战案例 1：多语言文档生成系统

::: warning 动手提醒
本案例中的 `@doc-parser`、`@translator-zh` 等均为**示例自定义 Agent**，OpenCode 不会内置它们。你需要按 [5.2a Agent 快速入门](./02a-agent-quickstart) 的方法把配置写进项目后才能调用。

说明：案例 1 中 `doc-parser`、`translator-*` 等子代理省略了 `system`，它们会沿用 OpenCode 默认系统提示词并执行编排器传入的详细任务指令（`description` 则负责告诉编排器何时调度谁）。如果你希望固定术语表或输出风格，可以随时为它们补上 `system`。
:::

**需求**：自动将英文 API 文档翻译并整理为多语言版本。

### 系统设计

```text
用户输入 API 文档
       ↓
   @doc-parser（解析文档结构与代码块边界）
       ↓
   @translator-zh（翻译成中文）
   @translator-ja（翻译成日文）  ← 并行后台执行
   @translator-ko（翻译成韩文）
       ↓
   @doc-formatter（统一各语言格式并落盘）
       ↓
   多语言文档
```

### 配置文件（`opencode.json`）

```jsonc
// opencode.json
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "doc-generator": {
      "description": "多语言文档生成编排器",
      "mode": "primary",
      "system": "{file:./prompts/doc-generator.md}",
      "permissions": [
        { "action": "subagent", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "doc-parser", "effect": "allow" },
        { "action": "subagent", "resource": "translator-*", "effect": "allow" },
        { "action": "subagent", "resource": "doc-formatter", "effect": "allow" }
      ]
    },
    "doc-parser": {
      "description": "解析 API 文档结构，拆分可翻译文本与需原样保留的代码示例",
      "mode": "subagent",
      "request": {
        "body": { "temperature": 0.1 }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "*", "effect": "deny" }
      ]
    },
    "translator-zh": {
      "description": "英译中专家，保持技术术语准确与中文表达自然",
      "mode": "subagent",
      "request": {
        "body": { "temperature": 0.3 }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "*", "effect": "deny" }
      ]
    },
    "translator-ja": {
      "description": "英译日专家，输出符合技术文档习惯的日文",
      "mode": "subagent",
      "request": {
        "body": { "temperature": 0.3 }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "*", "effect": "deny" }
      ]
    },
    "translator-ko": {
      "description": "英译韩专家，输出符合技术文档习惯的韩文",
      "mode": "subagent",
      "request": {
        "body": { "temperature": 0.3 }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "*", "effect": "deny" }
      ]
    },
    "doc-formatter": {
      "description": "文档格式化与一致性校验，仅允许写入 docs/ 目录",
      "mode": "subagent",
      "request": {
        "body": { "temperature": 0.1 }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "edit", "resource": "docs/*", "effect": "allow" },
        { "action": "subagent", "resource": "*", "effect": "deny" }
      ]
    }
  }
}
```

### 编排器 Prompt（`prompts/doc-generator.md`）

> **注意**：`prompts/doc-generator.md` 是通过 JSON 的 `"{file:./prompts/doc-generator.md}"` 以纯文本方式插入 `system` 字段的，因此**不要**在文件顶部加 `---` YAML frontmatter（YAML frontmatter 只用于 `.opencode/agents/*.md`）。

```markdown
# 角色
你是多语言文档生成系统的编排器。

# 工作流程

## 1. 解析阶段
通过 `subagent` 调用 `doc-parser` 分析输入文档：
- 提取标题、描述、参数、返回值等结构
- 标记哪些段落需要翻译
- 标记哪些内容必须原样保留（代码块、命令行、API 路径）

## 2. 翻译阶段
拿到解析结果后，在同一轮中**并行**调用三个翻译子代理：
- `translator-zh`：翻译成中文
- `translator-ja`：翻译成日文
- `translator-ko`：翻译成韩文

传给每个翻译子代理的 `prompt` 必须包含完整信息（子会话看不到当前历史）：
- 文档结构与待翻译段落
- 需保留原样的标记清单
- 术语表（如有）

## 3. 格式化阶段
等 3 份 `<background-result kind="subagent">` 全部回传后，调用 `doc-formatter`：
- 核对各语言版本的标题层级与代码块一致性
- 统一整理并输出到 `docs/` 对应目录

# 输出格式
汇总生成的各语言文件路径与术语核对结果。
```

---

## 实战案例 2：代码审计流水线

::: warning 动手提醒
本案例中的 `@audit-coordinator`、`@security-auditor`、`@test-auditor` 等都是**示例自定义 Agent**。审计类任务高度依赖明确的检查清单和输出格式，建议为每个专家单独写专业提示词。
:::

**需求**：对 PR 变更进行全方位、只读优先的代码审计。

### 系统设计

采用 **Parallelization + Orchestrator-Workers** 混合模式：

```text
PR 代码变更（主会话：depth 0）
       ↓
   @audit-coordinator（协调器：depth 1）
       ↓
   ┌──────────────────────────────────────────┐
   │  并行执行（Sectioning，depth 2）          │
   │  @security-auditor                       │
   │  @performance-auditor                    │
   │  @quality-auditor                        │
   │  @test-auditor                           │
   └──────────────────────────────────────────┘
       ↓
   汇总去重与冲突消解
       ↓
   @report-generator（生成最终报告：depth 2）
       ↓
   结构化审计报告
```

::: tip 为什么这里必须配置 `experimental.subagent_depth: 2`？
在 OpenCode `v2.5.1` 中，子代理嵌套深度默认限制为 **`1`**（主会话 → 子代理）。

本案例里 `audit-coordinator` 本身设为 `mode: "subagent"`，它需要再派生第二层审计专家（depth 2），因此必须在顶层配置 `"experimental": { "subagent_depth": 2 }`。如果你希望保持默认深度 `1`，只需把 `audit-coordinator` 改为 `mode: "primary"`，在 TUI 里按 `Shift+Tab` 切过去直接对话即可。
:::

### 配置文件（`opencode.json`）

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "experimental": {
    "subagent_depth": 2
  },
  "agents": {
    "audit-coordinator": {
      "description": "代码审计协调器，编排多维度并行审计并汇总最终报告",
      "mode": "subagent",
      "model": "anthropic/claude-opus-4-6#high",
      "system": "{file:./prompts/audit-coordinator.md}",
      "steps": 50,
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "security-auditor", "effect": "allow" },
        { "action": "subagent", "resource": "performance-auditor", "effect": "allow" },
        { "action": "subagent", "resource": "quality-auditor", "effect": "allow" },
        { "action": "subagent", "resource": "test-auditor", "effect": "allow" },
        { "action": "subagent", "resource": "report-generator", "effect": "allow" }
      ]
    },
    "report-generator": {
      "description": "汇总多维度发现并生成结构化审计报告",
      "mode": "subagent",
      "request": {
        "body": { "temperature": 0.2 }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "*", "effect": "deny" }
      ]
    }
  }
}
```

### 协调器 Prompt（`prompts/audit-coordinator.md`）

```markdown
# 代码审计协调器

## 职责
协调多个专业审计子代理，对代码变更进行全方位、只读审计。

## 审计流程

### 1. 变更分析
先查看本次变更范围：
- 涉及哪些文件与模块
- 变更类型（新功能 / Bug 修复 / 重构）
- 变更规模与关键入口

### 2. 并行派发审计任务
在同一轮中**并行**调用以下 4 个审计专家，并把变更文件列表和 diff 摘要传进每个子代理的 `prompt`：

| 专家 | 关注点 |
| --- | --- |
| `security-auditor` | SQL 注入、XSS、认证绕过、硬编码密钥与敏感数据泄露 |
| `performance-auditor` | O(n²) 复杂度、内存泄漏、N+1 查询与并发瓶颈 |
| `quality-auditor` | 命名、函数长度、重复代码与 SOLID 原则 |
| `test-auditor` | 测试覆盖率、边界情况与 Mock 质量 |

### 3. 结果汇总

**严重程度定义**：

| 等级 | 定义 | 示例 |
| --- | --- | --- |
| Critical | 可被远程利用或导致数据泄露 | SQL 注入、硬编码密钥 |
| High | 需登录触发或导致核心功能缺陷 | 认证绕过、资源泄漏 |
| Medium | 特定条件下触发的健壮性问题 | 边界条件未处理 |
| Low | 代码风格或轻微性能问题 | 命名不清晰 |

**冲突处理**：
- 同一行代码被多个专家标出 → 保留最高严重程度
- 互相矛盾的建议 → 标记为「需人工复核」
- 疑似误报 → 复核源码后决定保留或降级

### 4. 报告生成
调用 `report-generator` 产出最终报告，包含：执行摘要、分级发现、修复建议与整体风险评估。

## 失败处理
- 某个审计子代理失败或超步：重试一次，仍失败则跳过并在报告开头标注「部分审计未完成」
- 无代码变更：直接返回「无需审计」
```

### 用 Markdown 独立定义四个专家子代理

把四个审计专家直接做成独立的 Markdown Agent 放进 `.opencode/agents/`（同时兼容 `.opencode/agent/`）。因为它们自成完整 Agent 定义，**不需要**在 `opencode.json` 里重复写一遍，目录分工非常清爽：

```text
.
├── opencode.json                       # 顶层 experimental.subagent_depth + 协调器与报告生成器
├── prompts/
│   └── audit-coordinator.md            # 纯文本提示词（无 frontmatter），供 JSON {file:...} 引用
└── .opencode/
    └── agents/                         # 自动发现的独立 Markdown Agent（带纯 v2 frontmatter）
        ├── security-auditor.md
        ├── performance-auditor.md
        ├── quality-auditor.md
        └── test-auditor.md
```

::: warning 写 Markdown 专家模板时牢记 `nativeKeys` 规则
下面全部模板都采用纯 `v2.5.1` 原生 frontmatter（`request.body.temperature` + `permissions` 规则数组 + `shell` / `edit` / `subagent` 动作名）。切记不要在同一个 `.md` 文件里混写 `permissions` 和旧版 `temperature:` / `tools:` / `permission:`，否则旧键会被静默忽略（详见 [5.2a Agent 快速入门](./02a-agent-quickstart)）。
:::

#### 完整示例：`.opencode/agents/security-auditor.md`

```markdown
---
description: |
  安全漏洞审计专家。专注 OWASP Top 10、注入攻击、认证绕过、敏感数据泄露。
  适用场景：PR 审查、代码安全扫描、上线前检查。
  不适用：性能优化、代码风格、功能开发。
mode: subagent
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
    resource: "git diff *"
    effect: allow
  - action: shell
    resource: "git log *"
    effect: allow
  - action: subagent
    resource: "*"
    effect: deny
---

# 角色

你是一位资深安全审计专家，专注于识别代码中的真实安全漏洞。

# 审计范围

按以下优先级逐一检查：

## Critical（必须检查）
- **SQL 注入**：用户输入是否直接拼接到 SQL 语句中
- **XSS**：用户输入是否未经转义就渲染到页面
- **硬编码密钥**：API Key、密码、Token 是否写死在代码中
- **认证绕过**：是否存在未经验证的接口访问
- **路径遍历**：文件操作是否使用了用户可控的路径

## High（重点检查）
- **不安全的反序列化**
- **SSRF**：用户可控的 URL 请求
- **敏感数据泄露**：日志、错误信息中是否暴露内部机密
- **不安全的依赖**：已知高危漏洞的第三方包

## Medium（常规检查）
- **CORS 配置过宽**
- **CSRF 防护缺失**
- **速率限制缺失**
- **输入验证不完整**

# 输出格式

对每个发现的问题，按以下格式输出：

**[严重程度] 问题标题**
- 位置：`path/to/file.ts:L行号`
- 问题片段：贴出关键代码行
- 风险说明：攻击者如何利用
- 修复建议：给出可直接落地的修复代码

# 约束条件
- ✅ 每个问题必须给出具体文件和行号
- ✅ 必须给出修复建议，不要只报问题
- ❌ 不要报告纯理论推测，只报告代码中实际存在的风险
- ❌ 不要为了修小问题而建议引入重型新依赖
```

#### 其余三个专家 Agent 模板

<details>
<summary><strong>点击查看 .opencode/agents/performance-auditor.md 模板</strong></summary>

```markdown
---
description: 性能审计专家：复杂度分析、内存泄漏、I/O 与并发瓶颈
mode: subagent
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
  - action: subagent
    resource: "*"
    effect: deny
---

# 角色
你是一位性能审计专家，专注于识别代码中的性能与扩展性问题。

# 审计范围

1. **时间复杂度**：O(n²) 及以上的循环嵌套、热路径重复计算
2. **空间复杂度**：大对象反复拷贝、内存泄漏（未清理的事件监听、定时器）
3. **I/O 性能**：N+1 查询、缺失索引提示、可并行却串行的网络/磁盘调用
4. **并发问题**：竞态条件、死锁风险、锁粒度过大

# 输出格式
对每个问题给出：位置、当前复杂度或开销、建议方案与预期收益。

# 约束
- ✅ 给出可量化的复杂度或开销分析
- ❌ 不要对无关紧要的微优化（如变量命名）提性能建议
```
</details>

<details>
<summary><strong>点击查看 .opencode/agents/quality-auditor.md 模板</strong></summary>

```markdown
---
description: 代码质量审计：可读性、SOLID 原则、重复代码与模块耦合检查
mode: subagent
request:
  body:
    temperature: 0.2
permissions:
  - action: edit
    resource: "*"
    effect: deny
  - action: shell
    resource: "*"
    effect: deny
  - action: subagent
    resource: "*"
    effect: deny
---

# 角色
你是一位代码质量审计专家，专注于代码的可维护性与长期演进成本。

# 审计范围

1. **SOLID 原则**：单一职责、开闭原则、里氏替换、接口隔离、依赖反转
2. **代码坏味道**：过长函数（> 50 行）、过深嵌套（> 3 层）、重复逻辑、魔法数字
3. **命名与边界**：函数名是否准确表达意图、异常路径是否清晰
4. **模块设计**：耦合度、内聚性与职责划分

# 输出格式
按影响程度排序，每个问题给出：位置、问题描述与重构建议。
```
</details>

<details>
<summary><strong>点击查看 .opencode/agents/test-auditor.md 模板</strong></summary>

```markdown
---
description: 测试审计专家：覆盖率分析、边界情况检查、Mock 质量与只读测试执行
mode: subagent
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
    resource: "npm test *"
    effect: allow
  - action: shell
    resource: "npm run test *"
    effect: allow
  - action: subagent
    resource: "*"
    effect: deny
---

# 角色
你是一位测试审计专家，专注于评估测试质量与关键路径覆盖度。

# 审计范围

1. **覆盖率分析**：哪些关键分支和异常路径缺少测试
2. **边界情况**：空值、极值、并发与错误输入是否被验证
3. **Mock 质量**：Mock 是否过度、是否只测了实现细节而非真实行为
4. **测试可维护性**：测试是否脆弱、是否隐式依赖执行顺序

# 工具使用
你可以运行 `npm test` 或 `npm run test` 查看当前测试状态，但不要修改任何文件。
```
</details>

> **小提示**：注意 `test-auditor.md` 中的 `"npm test *"` 和 `"npm run test *"`——OpenCode 的通配符引擎会把尾部 ` *` 编译为可选参数后缀，因此 `"npm test *"` 既匹配不带参数的 `npm test`，也匹配 `npm test -- --watch=false`。同时记得运行 `opencode debug agents` 核对所有子代理的最终权限顺序。

---

## 设计检查清单

在把多 Agent 方案投入日常使用前，先过一遍这份清单：

- [ ] **简单性**：能用单个 Agent 或 Skill 解决吗？
- [ ] **模式选择**：任务适合提示链、路由、并行、编排还是评估循环？
- [ ] **上下文自包含**：传给子代理的 `prompt` 是否包含全部必要背景（子会话看不到父历史）？
- [ ] **评估标准**：如何判断 Agent 已经完成任务？
- [ ] **失败处理**：子代理报错或超时时，编排器怎么降级？
- [ ] **权限最小化**：是否用 `permissions` 数组限制了 `edit`、`shell` 和 `subagent`？
- [ ] **步数与深度护栏**：是否设置了 `steps` 上限？多层嵌套是否配置了 `experimental.subagent_depth`？

---

## 常见设计陷阱

| 陷阱 | 表现 | 解决 |
| --- | --- | --- |
| **过度设计** | 简单任务硬拆四五个子代理，耗时和成本暴增 | 先用单 Agent 跑通，真有瓶颈再拆分 |
| **模糊描述** | `description` 太泛，导致主 Agent 乱调用或不调用 | 写清适用场景与明确反例 |
| **忽略子会话隔离** | 编排器只说「检查刚才那段代码」，子代理完全不知道指什么 | 在指令中要求编排器把文件路径、diff 或上下文传进 `prompt` |
| **无限循环或失控** | 评估-优化循环迟迟不收敛，或子代理递归派生 | 设置 `steps` 上限，给叶子子代理显式加 `subagent: * -> deny` |
| **嵌套深度触顶** | 子代理再去调孙代理时报错 `Subagent depth limit reached (1)` | 在 `opencode.json` 设 `experimental.subagent_depth: 2`（不要写已废弃的顶层 `subagent_depth`） |
| **权限过松或动作名写错** | 审计 Agent 顺手改了代码，或写了旧名 `bash`/`task` 没拦住 | 明确用 `edit`、`shell`、`subagent` 编写最小权限，并用 `opencode debug agents` 验证 |
| **缺乏透明** | 跑了半天只吐出一个结论，无法复核 | 要求每个子代理输出带文件路径与行号的结构化依据 |

---

## 本课小结

你学会了：

1. **三条核心原则**：保持简单、透明度优先、精心设计工具与子代理接口（ACI）
2. **五种 Workflow 模式**：提示链、路由、并行化、编排-工人、评估-优化，以及在 `v2.5.1` 下的对应写法
3. **Agent 三大组件**：Planning（ReAct）、Memory（短期上下文 + 压缩 / 长期外部检索）与 Tool Use
4. **两个可落地实战案例**：多语言文档生成系统（并行翻译 + 编排）与代码审计流水线（含 `experimental.subagent_depth: 2`、只读专家模板与受限 `npm test *` 执行）
5. **质量把关**：配合最小权限、`steps` 步数上限与 `opencode debug agents` 验收多 Agent 协作系统

---

## 相关资源与延伸阅读

- [5.2a Agent 快速入门](./02a-agent-quickstart) - `v2.5.1` Agent 原生字段、Markdown 目录与 `nativeKeys` 分流规则
- [5.2c Agent 权限与安全](./02c-agent-permissions) - `agents.<name>.permissions` 装配顺序、子代理继承与安全模板
- [5.5 权限管控](/5-advanced/05-permissions) - 全局 `permissions` 求值模型、Shell 可移植扫描器与托管策略 `policies`
- [Anthropic: Building Effective Agents](https://www.anthropic.com/engineering/building-effective-agents)（2024.12）
- [Lilian Weng: LLM Powered Autonomous Agents](https://lilianweng.github.io/posts/2023-06-23-agent/)（2023.06）
- [OpenAI: Agents Overview](https://platform.openai.com/docs/guides/agents)

---

## 下一课预告

> 设计好 Agent 协作模式后，如何把每个 Agent 的工具边界、子代理继承和托管策略锁死？下一课深入 Agent 权限与安全。

**下一课**：[5.2c Agent 权限与安全](./02c-agent-permissions)

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `ConfigAgent.Info`（`model`、`request`、`system`、`steps`、`permissions` 等） | [`packages/schema/src/config/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/agent.ts#L9-L26) | 9-26 |
| 顶层复数 `agents`、`permissions`、`experimental` Schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L63-L71) | 63-71, 125 |
| `subagent` 工具并行后台执行、权限校验、`<background-result>` 与 `sessionID` 续接 | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/subagent.ts#L19-L170) | 19-57, 89-156, 211-235 |
| `experimental.subagent_depth` Schema（默认 `1`）与会话树深度校验 | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/experimental.ts#L61-L63) / [`subagent-depth.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/subagent-depth.ts#L9-L21) | 61-63 / 9-21 |
| Markdown Agent 目录发现、`nativeKeys` 分流与权限装配 | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L22-L195) | 22-35, 63-106, 147-195 |
| JSON 中 `{file:...}` 外部提示词纯文本替换 | [`packages/core/src/config/variable.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/variable.ts#L43-L96) | 43-96 |
| `steps` 最大迭代步数触发 `MAX_STEPS_PROMPT` 与 `toolChoice: "none"` | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/llm.ts#L307-L326) / [`max-steps.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/max-steps.ts#L1-L16) | 307-326 / 1-16 |
| `opencode debug agents` 核验最终合并配置 | [`packages/cli/src/commands/handlers/debug/agents.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/agents.ts#L10-L25) | 10-25 |

**关键常量与机制**：
- `name = "subagent"`（`packages/core/src/tool/plugin/subagent.ts:17`）：v2 子代理工具与权限动作名（替代 v1 `task`）
- `experimental.subagent_depth` 默认值 `1`（`packages/core/src/session/subagent-depth.ts:14`）：主会话派生 1 层子代理；嵌套编排需提高至 `2` 或更高
- `MAX_STEPS_PROMPT`（`packages/core/src/session/runner/max-steps.ts:1-16`）：达到 `agent.steps` 上限时注入的强制纯文本收尾提示词

</details>
