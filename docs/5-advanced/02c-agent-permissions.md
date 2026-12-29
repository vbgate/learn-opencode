---
title: "5.2c Agent 权限与安全"
subtitle: "精确控制每个 Agent 能做什么"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.2c"
duration: "25 分钟"
practice: "20 分钟"
level: "进阶"
description: "掌握 OpenCode v2 Agent 级权限与安全隔离：配置 agents.<name>.permissions 规则数组与 Markdown frontmatter，理解内置 Plan/Explore/General 权限边界、subagent 继承与 experimental.subagent_depth（默认 2），弄清跨会话工具的门控，附只读审查、受限部署与团队安全模板。"
tags:
  - "Agent"
  - "权限"
  - "安全"
  - "subagent"
prerequisite:
  - "5.2a Agent 快速入门"
  - "5.5 权限管控"
---

# 5.2c Agent 权限与安全

> 精确控制每个 Agent 可以调用哪些工具、修改哪些文件、派生哪些子代理。本课对齐 OpenCode `v2.6.3` 源码；内置 Agent 权限矩阵、`plan` 规则与会话/跨会话工具的权限断言已按 `v2.7.0` 更新。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/02c-agent-permissions-notes.mini.webp" alt="Agent权限与安全学霸笔记" data-zoom-src="/images/5-advanced/02c-agent-permissions-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 说清 Agent 权限规则的装配顺序，避开全局规则意外覆盖内置 Agent 的坑
- 在 `opencode.json` 用 `agents.<name>.permissions` 规则数组、在 `.md` 文件用原生 YAML frontmatter 配置 Agent 权限
- 掌握内置 `build`、`plan`、`general`、`explore` 的真实权限边界（含 `plan` 只允许写 `~/.opencode/plan/*` 的机制）
- 配置 `edit`、`shell`、`skill`、`subagent`、`question`、`execute` 等 Agent 级精细权限
- 吃透 `subagent` 权限继承逻辑与 `experimental.subagent_depth` 嵌套深度限制
- 直接复用 `v2.6.3` 标准的只读审查 Agent、受限部署 Agent 与团队安全编排模板
- 分清哪些会话工具在 `v2.7.0` 起走权限断言（`opencode_session_*`）、哪些只按运行环境注册，以及规则里为什么必须写下划线 action 名

---

## Agent 权限装配顺序与层级

在 OpenCode `v2.6.3` 中，每个 Agent 的最终权限是一个有序规则数组（`Permission.Ruleset`），由多条来源依次**追加拼接**而成；求值时遵循**后匹配覆盖先匹配**（`PermissionPolicy.matchLast`），同一条调用涉及多个资源时按 `deny > ask > allow` 聚合：

```text
1. 默认基线 Agent.Info.default
   （*: allow；read *.env / *.env.*: ask；read *.env.example: allow）
       ↓ 追加
2. 内置 Agent 规则（AgentPlugin / PlanPlugin）
       ↓ 追加
3. 全部全局与项目级顶层 permissions（按 9 层配置顺序拼接）
       ↓ 追加
4. Agent 专属 agents.<name>.permissions（JSON 与 Markdown 文件按发现顺序追加）
       ↓ 追加
5. 会话级 session.permissions（运行时附着规则；子会话默认继承父会话该层）
       ↓ 仅结算 ask（fallback）
6. 项目级已保存授权（PermissionSaved，绝不覆盖 deny）
       ↓ 最高优先级强约束
7. 托管策略 policies（tool.use / experimental.tool.auto / experimental.permission.save）
```

::: info 无人值守时怎么结算 `ask`
`v2.6.3` 多了一层无人值守规则（`Permission.Unattended`）。定时任务的检查、没人应答的自动化运行会注入一组专门结算 `ask` 的规则：它们不允许的请求直接拒绝，配置里的 `deny` 仍然最先生效。例如自动化检查要启动子代理时，一旦落到 `ask` 就按拒绝处理。
:::

::: warning 留意顶层 `permissions` 与内置 Agent 的覆盖顺序
`ConfigAgentPlugin` 在加载配置时，会先把所有文档的**顶层 `permissions`** 统一追加到已存在的每个 Agent（包括 `build`、`plan`、`explore`、`general`）的规则末尾，然后再应用各 `agents.<name>.permissions`。

这意味着：**不要在顶层 `permissions` 里随手写宽泛的 `{ "action": "edit", "resource": "*", "effect": "allow" }`**，否则会顺带把 `plan` 和 `explore` 内置的 `edit: deny` 给覆盖掉！顶层适合写收紧型公共护栏，放宽类规则请精准写给具体 Agent（例如 `agents.build.permissions`）。
:::

---

## 在 `opencode.json` 中配置 Agent 权限

v2 原生使用复数键 **`agents.<name>.permissions`**，值是 `{ action, resource, effect }` 有序规则数组：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "code-reviewer": {
      "description": "只读代码审查子代理，禁止改文件",
      "mode": "subagent",
      "model": "anthropic/claude-sonnet-4-6",
      "system": "你是严格的代码审查员，只分析问题，不修改任何文件。",
      "steps": 15,
      "color": "#3B82F6",
      "request": {
        "body": {
          "temperature": 0.2
        }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "git diff *", "effect": "allow" },
        { "action": "shell", "resource": "git log *", "effect": "allow" },
        { "action": "webfetch", "resource": "*", "effect": "deny" }
      ]
    }
  }
}
```

### Agent 配置字段速查（`packages/schema/src/config/agent.ts`）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `description` | string | Agent 简介，显示在切换列表与 `subagent` 可用清单中 |
| `mode` | `"primary"` \| `"subagent"` \| `"all"` | 主 Agent、子代理或两者皆可 |
| `model` | string \| object | 专属模型，支持 `"provider/model#variant"` 或 `{ providerID, model, variant }` |
| `system` | string | System Prompt 指令（替代 v1 `prompt`） |
| `request` | `{ headers?, body? }` | 附加请求头与请求体参数（替代 v1 `temperature` / `top_p` / `options`；`v2.6.3` 仅保留 Schema 暂未随请求发送，实际透传请配在模型/变体 `body`，详见 [5.2d Agent 高级技巧](/5-advanced/02d-agent-advanced)） |
| `steps` | 正整数 | 最大自动迭代步数（替代 v1 `maxSteps`） |
| `color` | `#RRGGBB` | 6 位十六进制颜色；不合法旧主题色名会被忽略，不会导致整个 Agent 失效 |
| `hidden` | boolean | 是否从 `@` 补全与 `subagent` 工具列表中隐藏 |
| `disabled` | boolean | 设为 `true` 可禁用并移除该 Agent，包括内置 Agent（替代 v1 `disable`） |
| `permissions` | `Permission.Rule[]` | 该 Agent 专属权限规则数组，追加在全局 `permissions` 之后 |

> 💡 **v1 兼容提醒**：旧的单数键 `agent` / `mode` 以及内部的 `permission` 对象和 `tools` 布尔表仍会被 `ConfigNormalize` 自动转换（`bash` → `shell`、`task` → `subagent`、`write`/`patch`/`apply_patch` → `edit`）。但直接写原生 `agents.<name>.permissions` 数组时，**必须使用 `shell`、`subagent`、`edit` 等 v2 动作名**，写 `bash` 或 `task` 匹配不到任何工具。

---

## Markdown Agent Frontmatter 权限写法

把 `.md` 文件放进全局 `~/.config/opencode/agents/`（或 `agent/`）或项目 `.opencode/agents/`（或 `agent/`）即可定义自定义 Agent（支持嵌套子目录，如 `agents/team/helper.md` 的 ID 为 `team/helper`；放在 `mode/` 或 `modes/` 下的文件会强制设 `mode: "primary"`）。

### 1. v2 原生 Frontmatter（推荐）

正文自动成为 `system` 指令，YAML frontmatter 中直接写复数 **`permissions`** 数组（支持块级列表或行内数组写法）：

```markdown
<!-- .opencode/agents/code-reviewer.md -->
---
description: 只读代码审查子代理
mode: subagent
model: anthropic/claude-sonnet-4-6
steps: 15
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
  - action: shell
    resource: "git status *"
    effect: allow
  - action: shell
    resource: "git diff *"
    effect: allow
  - action: shell
    resource: "git log *"
    effect: allow
  - action: webfetch
    resource: "*"
    effect: deny
---

你是资深代码审查员。检查逻辑漏洞、边界条件与安全隐患，输出带文件路径与行号的审查意见，不修改任何文件。
```

原生 frontmatter 支持的全部键：`name`（显式指定 Agent ID）、`variant`（与字符串 `model` 自动拼接为 `model#variant`），以及 `ConfigAgent.Info` 的所有字段（`model`、`request`、`system`、`description`、`mode`、`hidden`、`color`、`steps`、`disabled`、`permissions`）。

### 2. v2 与 v1 Frontmatter 的自动识别边界（极易踩坑）

`ConfigAgentPlugin` 解析 Markdown frontmatter 时，会检查文件里是否出现了这 **4 个 v2 专属键**（`nativeKeys`）：

- `permissions`
- `request`
- `system`
- `disabled`

判定逻辑如下：

| Frontmatter 情况 | 解析通道 | 实际效果 |
| --- | --- | --- |
| **不含**以上任意 4 个键，且含 `permission`、`tools`、`temperature`、`disable` 等 v1 键 | **v1 兼容通道**（`ConfigAgentV1` → `migrateAgent`） | 旧写法全部正常迁移（含 `permission` 键序保留、`bash`→`shell`、`tools` 映射、`temperature` 迁入 `request.body`） |
| **包含**以上任意 1 个或多个键（例如写了 `permissions`） | **v2 原生通道**（`ConfigAgent.Info`） | 严格按 v2 Schema 解析；**同文件里混写的 `permission`、`tools`、`temperature`、`top_p`、`maxSteps` 等 v1 字段会被直接忽略并输出警告日志** |

::: danger 不要在同一个 `.md` 文件里混写 `permissions` 和 `tools` / `temperature`
一旦 frontmatter 中出现了 `permissions`（或 `request` / `system` / `disabled`），OpenCode 就会把它当成纯 v2 文件读取，旁边顺手写的 `tools: { shell: false }` 或 `temperature: 0.2` 会被静默丢弃。

迁移旧 Markdown Agent 时，请一次性把 `permission` / `tools` 改成 `permissions`，把 `temperature` / `top_p` 挪进 `request.body`，把 `disable` 改成 `disabled`。
:::

---

## 内置 Agent 的真实权限矩阵

OpenCode `v2.7.0` 内置了 4 个常用可见 Agent（以及 3 个隐藏内部 Agent），各自权限均由源码插件定义（下表已按 `v2.7.0` 源码核对）：

| 能力 / 动作 | `build`（primary） | `plan`（primary） | `general`（subagent） | `explore`（subagent） |
| --- | --- | --- | --- | --- |
| `read`（代码读取） | ✅ `allow`（`.env` `ask`） | ✅ `allow`（`.env` `ask`） | ✅ `allow`（`.env` `ask`） | ✅ `allow`（`.env` `ask`） |
| `edit`（`edit`/`write`/`patch`） | ✅ `allow` | ⚠️ **仅 `~/.opencode/plan/*` 允许，其余一律 `deny`** | ✅ `allow` | ❌ `deny` |
| `shell`（终端命令） | ✅ `allow` | ✅ `allow`（提示词约束只读） | ✅ `allow` | ✅ `allow`（提示词约束只读） |
| `glob` / `grep` | ✅ `allow` | ✅ `allow` | ✅ `allow` | ✅ `allow` |
| `webfetch`（Code Mode `fetch()`）/ `websearch` | ✅ `allow` | ✅ `allow` | ✅ `allow` | ✅ `allow` |
| `subagent`（派生子代理） | ✅ `allow` | ✅ `allow` | ✅ `allow`（`v2.6.0` 起不再默认拒绝，仍受深度限制） | ❌ `deny` |
| `question`（向用户提问） | ✅ `allow` | ✅ `allow` | ❌ `deny` | ❌ `deny` |
| `execute`（Code Mode 沙箱） | ✅ `allow` | ✅ `allow` | ✅ `allow` | ✅ `allow`（`v2.7.0` 起默认放行，用于 `fetch()`；不再要求 `full_codemode`） |
| `opencode_api`（Code Mode 调 `opencode:///api/...`） | ✅ `allow` | ❌ **`deny`**（`v2.7.0` 起） | ✅ `allow` | ❌ `deny`（起点 `*: deny`） |
| `skill` / MCP 工具 | ✅ `allow` | ✅ `allow` | ✅ `allow` | ❌ `deny`（起点 `*: deny`，嵌套工具各自校验权限） |
| `external_directory` | ✅ `allow` | ✅ `allow` | ✅ `allow` | ✅ `allow` |

> 📝 **三个隐藏内置 Agent**：`title` 与 `summary` 均配置了 `{ action: "*", resource: "*", effect: "deny" }`（纯文本生成，不调用任何工具）；`compaction` 沿用默认规则（不含额外 `question` 规则）。

::: warning `general` 现在可以派生子代理，官方文档还没跟上
`v2.5.1` 的 `general` 同时拒绝 `question` 和 `subagent`。从 `v2.6.0` 起，源码里 `general` 只剩 `question: deny` 这一条附加规则，`subagent` 回到默认的允许。`v2.6.3` tag 自带的官方文档 `permissions.mdx` 和 `agents.mdx` 仍写着「General 不能再启动子代理」，那是滞后于源码的描述，以源码为准。

需要保留旧的限制时，自己补一条规则：

```jsonc
{
  "agents": {
    "general": {
      "permissions": [{ "action": "subagent", "resource": "*", "effect": "deny" }]
    }
  }
}
```
:::

### 深入看 `plan` Agent 的权限保护

`PlanPlugin`（`packages/core/src/plugin/plan.ts`）为 `plan` 注入了四条精准规则：

```jsonc
// PlanPlugin 内置追加规则示意（v2.7.0）
[
  { "action": "question", "resource": "*", "effect": "allow" },
  { "action": "edit", "resource": "*", "effect": "deny" },
  { "action": "edit", "resource": "~/.opencode/plan/*", "effect": "allow" },
  { "action": "opencode_api", "resource": "*", "effect": "deny" }
]
```

它还有四个容易和 v1 混淆的变化：

1. **只放行 `~/.opencode/plan/`**：计划文件只允许写在用户主目录的 `~/.opencode/plan/*` 下；对项目内任何源码调用 `edit`、`write`、`patch` 都会被拒绝，并通过 `execute.after` Hook 返回清晰提示 `Cannot use <tool> to modify files outside the Plan directory`。
2. **`plan_enter` 与 `plan_exit` 已移除**：`v2.6.3` 不再提供这两个工具。进入 `Plan` 模式或切回 `Build`，直接按 `Shift+Tab`（`agent.cycle`）或 `<leader>a`（`agent.list`）手动切换。
3. **`plan` 默认未在权限层禁用 `shell`**：虽然 `plan` 的提示词要求它不要改代码，但权限层默认仍继承 `shell: allow`。如果你需要**硬性禁止 `plan` 通过 Shell 改文件**，建议在 `opencode.json` 给 `agents.plan.permissions` 加一层只读 Shell 白名单：

```jsonc
{
  "agents": {
    "plan": {
      "permissions": [
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "git status *", "effect": "allow" },
        { "action": "shell", "resource": "git diff *", "effect": "allow" },
        { "action": "shell", "resource": "git log *", "effect": "allow" }
      ]
    }
  }
}
```

4. **`v2.7.0` 起 `plan` 默认禁用 `opencode_api`**：Code Mode 里 `fetch("opencode:///api/...")` 调 OpenCode 自身 API 的请求走的是新权限 `opencode_api`（resource 形如 `POST /api/session`），`plan` 对它整体 `deny`，所以规划阶段不会借 API 新建会话、改配置或触发命令。其他 Agent（含 `build`）默认继承 `*: allow`；如果你给自定义 Agent 写了 `*: deny`，记得单独放行 `opencode_api` 才能在 Code Mode 里调 API。

---

<AdInArticle />

## 核心工具的 Agent 级精细控制

### 1. `edit` 权限：覆盖全部文件修改与 Worktree 删除

`action: "edit"` 统一管控 `edit`、`write`、`patch` 以及 `opencode_worktree_remove`。把 `edit` 设为全局 `deny` 后，这四个工具会直接从该 Agent 的可用工具列表中隐藏。

为文档专用 Agent 限定只能改文档目录：

```jsonc
{
  "agents": {
    "docs-writer": {
      "description": "只允许编写和修改文档的子代理",
      "mode": "subagent",
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "edit", "resource": "docs/*", "effect": "allow" },
        { "action": "edit", "resource": "*.md", "effect": "allow" },
        { "action": "shell", "resource": "*", "effect": "deny" }
      ]
    }
  }
}
```

### 2. `shell` 权限：基于可移植扫描器的子命令匹配

`shell` 权限匹配的是扫描器拆分后的每条子命令文本（例如 `git status --short && rm -rf tmp` 会分别校验 `git status --short` 与 `rm -rf tmp`）。

两条安全铁律：
- **优先「默认拒绝 + 显式放行」**：对受限 Agent 先写 `{ "action": "shell", "resource": "*", "effect": "deny" }`，再逐条放行允许的只读或测试命令。
- **自动防 `eval` 绕过**：只要该 Agent 的规则中存在任意一条 `shell` 的 `deny` 规则，任何扫描器无法静态分析的动态命令（如 `eval`）都会直接报错（`UnverifiableError`）拒绝执行。

### 3. `skill` 权限：隐藏并隔离专业技能

当某个 Skill ID 对当前 Agent 判定为 `deny` 时，`Skill.available` 会直接把它从系统提示词的 `<available_skills>` 清单中过滤掉，模型看不到也不会主动加载：

```jsonc
{
  "agents": {
    "docs-writer": {
      "mode": "subagent",
      "permissions": [
        { "action": "skill", "resource": "*", "effect": "deny" },
        { "action": "skill", "resource": "docs-*", "effect": "allow" },
        { "action": "skill", "resource": "translator", "effect": "allow" }
      ]
    }
  }
}
```

> 📝 来自远程 MCP 服务器的 Skill 在执行前会同时校验 `<id>` 与 `<id>@<version>`，防止远端静默篡改内容后沿用旧授权。

### 4. `question` 与 `execute`（Code Mode）权限

- **`question`**：内置 `general` 子代理默认禁用 `question` 以免后台任务频繁弹框打扰。如果你创建了需要和用户交互确认的自定义子代理，可显式加上 `{ "action": "question", "resource": "*", "effect": "allow" }`。
- **`execute`**：给高安全 Agent 加上 `{ "action": "execute", "resource": "*", "effect": "deny" }` 可以关闭 Code Mode 脚本沙箱（若该 Agent 仍允许某些辅助或 MCP 工具，它们会自动回退为直连工具）。

---

## `subagent` 权限、继承与嵌套深度

### 1. 控制 Agent 可以调用哪些子代理

v2 的子代理工具及权限动作名是 **`subagent`**（原 v1 `task`），`resource` 匹配目标子代理的 ID（支持 `*` / `?` 通配符）。

当目标子代理被 `deny` 时：
1. 它会从 `subagent` 工具描述的 `Available subagents:` 清单中被过滤掉；
2. 即使模型强行传入该名称，运行时 `permission.assert` 也会直接拒绝。

> 注意：用户自己在输入框用 `@agent-name` 调用不受 `subagent` 工具权限限制，`subagent` 权限只约束 Agent 自动派生子代理。

```jsonc
{
  "agents": {
    "orchestrator": {
      "description": "受控编排主代理，仅允许调度指定子代理",
      "mode": "primary",
      "permissions": [
        { "action": "subagent", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "explore", "effect": "allow" },
        { "action": "subagent", "resource": "code-reviewer", "effect": "allow" },
        { "action": "subagent", "resource": "docs-*", "effect": "allow" }
      ]
    }
  }
}
```

### 2. `subagent` 工具参数与后台执行机制

在 `v2.6.3` 中，子代理**默认始终在后台运行**，不再需要旧版 `OPENCODE_EXPERIMENTAL_BACKGROUND_SUBAGENTS` 环境变量或 `background` 参数。调用立即返回 `sessionID`，子代理进入空闲时通过 `<background-result kind="subagent">` 自动把结果回传给父会话。

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `agent` | string | 是 | 子代理 ID（不能是 `mode: "primary"` 的 Agent） |
| `description` | string | 是 | 3 到 5 个词的任务标签，作为子会话标题 |
| `prompt` | string | 是 | 交给子代理的完整任务指令（子会话独立上下文，看不到父会话历史） |
| `model` | string | 否 | 可选覆盖模型，格式 `"providerID/modelID"` 或 `"providerID/modelID#variant"`（须为 chat 模型） |
| `sessionID` | string | 否 | 向已有子代理（运行中或已结束）追加指令；省略则新建子会话（替代 v1 `task_id`） |

### 3. 子代理权限继承的真实逻辑

相比 v1 的专用过滤文件，`v2.6.3` 的子代理权限模型非常清晰，记住下面三条即可：

1. **基础能力看子代理自身**：子会话执行工具时，读取的是**目标子代理自己的 `agent.permissions`**（默认规则 + 内置规则 + 全局 `permissions` + 该子代理专属 `agents.<id>.permissions`），**不会自动复制父 Agent 的 `agent.permissions`**。
2. **会话级规则沿会话树继承**：`Session.create` 创建子会话时执行 `permissions: input.permissions ?? parent?.permissions`，因此附着在父会话上的**会话级 `session.permissions`**（例如通过 API/SDK 或客户端附加的会话级约束）会自动继承给所有后代子会话。
3. **自定义子代理不会自动追加 `subagent: deny`**：内置 `explore` 不能继续调子代理，是因为 `AgentPlugin` 在它的定义里显式写了 `{ action: "subagent", resource: "*", effect: "deny" }`。内置 `general` 在 `v2.6.3` 里没有这条规则，可以派生子代理。自定义 `subagent` 默认也没有这条规则（但仍受下面的嵌套深度限制）。

### 4. 嵌套深度控制：`experimental.subagent_depth`

子代理能套娃几层，由 **`experimental.subagent_depth`** 控制（非负整数）。`v2.6.3` 的默认值是 **`2`**，两层嵌套开箱即用：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "experimental": {
    "subagent_depth": 3
  }
}
```

| 取值 | 效果 |
| --- | --- |
| `0` | 连主会话也禁止派生任何子代理 |
| `1` | 主会话可派生 1 层子代理；子代理无法再派生孙代理（`v2.5.1` 的默认值） |
| `2`（默认） | 允许「主会话 → 子代理 → 孙代理」两层嵌套；孙代理不能再往下派生 |
| `3` | 再多一层，依此类推 |

三点必踩坑提醒：

- **不要再写顶层 `subagent_depth`**：v1 的顶层 `subagent_depth` 在 `v2.6.3` 规范化时会被直接跳过（`unsupported`），必须写在 `experimental.subagent_depth` 下。
- **到上限直接报错**：`subagent` 工具返回 `Subagent depth limit reached (2). Increase "experimental.subagent_depth" to allow nested subagents.`，不会悄悄降级。
- **深度和权限是两道闸**：内置 `general` 默认能派生子代理，但派到第二层就到了默认深度；`explore` 在权限层就被拒绝。要让 `explore` 也能派生，得在 `agents.explore.permissions` 里显式放行；想收紧 `general`，补一条 `{ "action": "subagent", "resource": "*", "effect": "deny" }`。

### 5. 跨会话工具：本地环境注册 + 深度限制 + 权限断言（`v2.7.0` 起）

有两个工具能让一个会话去操作另一个独立会话：

| 工具 | 作用 | 权限 action（`v2.7.0`） | resource |
| --- | --- | --- | --- |
| `opencode.session.create` | 在一个已存在的目录里新建独立会话，可以带第一条提示词 | `opencode_session_create` | 目标目录的绝对路径 |
| `opencode.session.prompt` | 给另一个独立会话发指令，可以立即插入，也可以排队等它当前的工作做完 | `opencode_session_prompt` | 目标 `sessionID` |

关于它们的门控，源码里写得很清楚：

- **不受实验开关控制**：`experimental.session_tools` 已废弃，没有任何代码读取它。
- **只在本地环境注册**：非本地环境（workspace 沙箱等）看不到这两个工具。
- **`v2.7.0` 起有权限断言**（[#77048](https://github.com/anomalyco/opencode/pull/77048)）：两个工具执行前都会 `permission.assert`，action 名就是注册表里的下划线 ID（`opencode_session_create` / `opencode_session_prompt`）。`v2.6.3` 及之前版本没有这一步，旧文章里「写了 `deny` 规则没反应」的说法已经过期。断言带 `save: ["*"]`，弹窗里选「Always allow」会保存成通配规则。
- **`session.create` 先过 `external_directory`**：目标目录在项目之外（且不是本项目的 worktree）时，会先弹 `external_directory` 授权，再走 `opencode_session_create` 断言；目录不存在则报 `Directory does not exist: <dir>`。
- **受深度限制**：调用方会话到了 `subagent_depth` 上限就报 `Subagent depth limit reached (2), so this session can't reach other sessions.`，这一步在权限断言之前。
- **自带的安全约束**：指定的 Agent 必须能独立运行（隐藏 Agent 和 `subagent` 模式的 Agent 不行）；带限制的会话新建出来的会话带着同样的 `session.permissions`。

所以要限制它们现在有三条路：写权限规则（action 用下划线 ID）、调小 `experimental.subagent_depth`，或者不在本地环境里跑。

```jsonc
{
  "permissions": [
    { "action": "opencode_session_create", "resource": "*", "effect": "deny" },
    { "action": "opencode_session_prompt", "resource": "*", "effect": "ask" }
  ]
}
```

::: details 为什么规则里要写 `opencode_session_create` 而不是 `opencode.session.create`？
工具在注册表里的 ID 把命名空间点号换成了下划线（`opencode_session_create`），`permission.assert` 用的 action 名与之相同，而规则匹配不做点号与下划线的互换。用点号名写的规则匹配不到任何权限检查；写下划线名则同时命中运行时断言与工具清单过滤（被整体 `deny` 的工具会直接从该 Agent 的可用工具列表里隐藏）。
:::

同命名空间里的其他工具在 `v2.7.0` 也都接上了权限断言：`opencode.session.rename`（`opencode_session_rename`，resource 为目标 `sessionID`）、`opencode.session.move`（`opencode_session_move`，resource 为目标目录，搬到项目之外时先要 `external_directory` 授权）、`opencode.session.interrupt`（`opencode_session_interrupt`，resource 为目标 `sessionID`）；`opencode.worktree_create` / `opencode.worktree_remove` 复用 `edit` 权限。只有只读的 `opencode.worktree_list` 与 `opencode.models` 不做断言。`opencode.session.search` / `opencode.session.read` 仍只受 `sqlite_fts` 开关控制。

---

## 实战模板：`v2.6.3` 最小权限配置

下面三套模板全部采用 `v2.6.3` 原生语法，可直接复制到项目的 `.opencode/opencode.jsonc` 或 `.opencode/agents/` 中按需微调。

### 模板 1：只读代码审查 Agent（`code-reviewer`）

先用 `*: deny` 归零，再精确放行只读工具，并**重新补上 `.env` 保护**（别忘了：在 `*: deny` 之后写 `read: * -> allow` 会覆盖默认规则里的 `.env` 询问，必须显式补回！）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "code-reviewer": {
      "description": "只读代码审查子代理：检查缺陷与安全隐患，绝不改文件",
      "mode": "subagent",
      "steps": 15,
      "request": {
        "body": { "temperature": 0.2 }
      },
      "system": "你是严格的代码审查员。只阅读源码与 Git 历史，输出带文件路径和行号的风险清单，不尝试修改文件。",
      "permissions": [
        { "action": "*", "resource": "*", "effect": "deny" },
        { "action": "read", "resource": "*", "effect": "allow" },
        { "action": "read", "resource": "*.env", "effect": "deny" },
        { "action": "read", "resource": "*.env.*", "effect": "deny" },
        { "action": "read", "resource": "*.env.example", "effect": "allow" },
        { "action": "glob", "resource": "*", "effect": "allow" },
        { "action": "grep", "resource": "*", "effect": "allow" },
        { "action": "shell", "resource": "git status *", "effect": "allow" },
        { "action": "shell", "resource": "git diff *", "effect": "allow" },
        { "action": "shell", "resource": "git log *", "effect": "allow" }
      ]
    }
  }
}
```

### 模板 2：受限部署 Agent（`safe-deployer`）

允许读取、跑测试和构建，推送与发布命令必须逐次人工确认，破坏性命令硬性禁止；再配合顶层 `policies` 防止 `--auto` 或「始终允许」绕过发布确认：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "safe-deployer": {
      "description": "受限发布助手：可跑检查与构建，推送和发布需人工逐次确认",
      "mode": "primary",
      "permissions": [
        { "action": "external_directory", "resource": "*", "effect": "deny" },
        { "action": "read", "resource": "*.env", "effect": "deny" },
        { "action": "read", "resource": "*.env.*", "effect": "deny" },
        { "action": "read", "resource": "*.env.example", "effect": "allow" },
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "edit", "resource": "CHANGELOG.md", "effect": "ask" },
        { "action": "edit", "resource": "package.json", "effect": "ask" },
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "git status *", "effect": "allow" },
        { "action": "shell", "resource": "git diff *", "effect": "allow" },
        { "action": "shell", "resource": "pnpm test *", "effect": "allow" },
        { "action": "shell", "resource": "pnpm run build *", "effect": "allow" },
        { "action": "shell", "resource": "git tag *", "effect": "ask" },
        { "action": "shell", "resource": "git push *", "effect": "ask" },
        { "action": "shell", "resource": "npm publish *", "effect": "ask" },
        { "action": "shell", "resource": "git push --force*", "effect": "deny" },
        { "action": "shell", "resource": "rm -rf *", "effect": "deny" },
        { "action": "shell", "resource": "sudo *", "effect": "deny" }
      ]
    }
  },
  "policies": [
    { "action": "experimental.tool.auto", "resource": "shell:git push *", "effect": "deny" },
    { "action": "experimental.tool.auto", "resource": "shell:npm publish *", "effect": "deny" },
    { "action": "experimental.permission.save", "resource": "shell:git push *", "effect": "deny" },
    { "action": "experimental.permission.save", "resource": "shell:npm publish *", "effect": "deny" }
  ]
}
```

### 模板 3：团队安全编排模板（多 Agent 分权 + 托管策略）

适合提交到仓库 `.opencode/opencode.jsonc` 共享给全队（托管 `policies` 推荐由运维同步部署到受管目录）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "experimental": {
    // 默认 2；团队模板收紧为只允许 1 层
    "subagent_depth": 1
  },
  // 顶层只放收紧型公共护栏，避免覆盖 plan/explore 的只读限制
  "permissions": [
    { "action": "external_directory", "resource": "*", "effect": "ask" },
    { "action": "read", "resource": "*.env", "effect": "deny" },
    { "action": "read", "resource": "*.env.*", "effect": "deny" },
    { "action": "read", "resource": "*.env.example", "effect": "allow" },
    { "action": "read", "resource": "*.pem", "effect": "deny" },
    { "action": "read", "resource": "*.key", "effect": "deny" },
    { "action": "shell", "resource": "rm -rf /*", "effect": "deny" },
    { "action": "shell", "resource": "git push --force*", "effect": "deny" }
  ],
  "agents": {
    // 加固内置 plan，使其在权限层也不能跑修改类 Shell 命令
    "plan": {
      "permissions": [
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "git status *", "effect": "allow" },
        { "action": "shell", "resource": "git diff *", "effect": "allow" },
        { "action": "shell", "resource": "git log *", "effect": "allow" }
      ]
    },
    // 主编排 Agent：负责拆任务，只调度受审批的只读与文档子代理
    "orchestrator": {
      "description": "团队任务编排主代理",
      "mode": "primary",
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "ask" },
        { "action": "subagent", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "explore", "effect": "allow" },
        { "action": "subagent", "resource": "code-reviewer", "effect": "allow" },
        { "action": "subagent", "resource": "docs-writer", "effect": "allow" }
      ]
    },
    "code-reviewer": {
      "description": "只读安全与代码审查子代理",
      "mode": "subagent",
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "git diff *", "effect": "allow" },
        { "action": "shell", "resource": "git log *", "effect": "allow" },
        { "action": "subagent", "resource": "*", "effect": "deny" }
      ]
    },
    "docs-writer": {
      "description": "仅限 docs/ 与 Markdown 的文档子代理",
      "mode": "subagent",
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "edit", "resource": "docs/*", "effect": "allow" },
        { "action": "edit", "resource": "*.md", "effect": "allow" },
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "*", "effect": "deny" }
      ]
    }
  },
  "policies": [
    { "action": "tool.use", "resource": "shell:curl * | sh*", "effect": "deny" },
    { "action": "experimental.tool.auto", "resource": "shell:git push *", "effect": "deny" },
    { "action": "plugin.use", "resource": "*", "effect": "deny" },
    { "action": "plugin.use", "resource": "@acme/*", "effect": "allow" }
  ]
}
```

---

## 调试与踩坑提醒

写完 Agent 权限后，强烈建议用两条调试命令直接核对最终生效的规则顺序：

```bash
# 查看所有 Agent 最终合并后的完整对象（含 permissions 数组精确顺序）
opencode debug agents

# 查看各层配置文件原文，排查覆盖与 v1 转换结果
opencode debug config
```

### 常见踩坑对照

| 现象 | 原因 | 解决方法 |
| --- | --- | --- |
| 在顶层 `permissions` 写了 `edit: * -> allow`，结果 `plan` 居然也能改项目源码了 | 顶层 `permissions` 追加在内置 Agent 规则之后 | 顶层只写收紧型规则，放宽规则改写到 `agents.build.permissions` |
| `agents.<name>.permissions` 里的 `bash` / `task` 规则无效 | 原生 `permissions` 数组不改写旧工具名 | 改成 `shell` 与 `subagent` |
| Markdown Agent 同时写了 `permissions` 和 `tools` / `temperature`，后者没生效 | 只要出现 `permissions`、`request`、`system`、`disabled` 之一，整份文件按 v2 解析并忽略旧键 | 统一改用 v2 字段（`permissions`、`request.body`、`disabled`） |
| 写完 `{ action: "*", resource: "*", effect: "deny" }` 再加 `read: * -> allow`，结果 `.env` 不弹窗直接被读了 | 后面的 `read: * -> allow` 盖掉了默认规则里的 `*.env: ask` | 在 `read: * -> allow` 后面重新补上 `*.env` / `*.env.*` 规则 |
| 顶层写了 `"subagent_depth": 2` 还是报深度超限 | 顶层 `subagent_depth` 在 v2 被跳过 | 移到 `experimental` 下（默认已是 2，确认是不是写错了位置） |
| `general` 派生的子代理不能再往下派生 | 默认深度是 2，孙代理已到上限 | 调大 `experimental.subagent_depth` |
| 给 `explore` 放开了深度却还是派生失败 | `explore` 内置规则带 `subagent: deny` | 在 `agents.explore.permissions` 里显式放行允许的子代理 |
| 按「`general` 不能派生子代理」设计编排 | 官方 `permissions.mdx` 滞后于源码，`v2.6.0` 起 `general` 已允许 | 需要旧限制就在 `agents.general.permissions` 里补 `subagent: deny` |
| 给 `opencode.session.create` 写了 `deny` 规则没反应 | 规则里用了点号名 `opencode.session.create`；权限断言与工具清单过滤匹配的都是下划线 ID（`v2.7.0` 起才有断言，旧版本根本不走权限） | 改写成 `{ "action": "opencode_session_create", "resource": "*", "effect": "deny" }`；仍想按深度/环境限制，可调小 `experimental.subagent_depth` 或不在本地环境运行 |
| 限制了 `subagent` 权限，但用户在对话框里 `@某代理` 仍能调用 | `subagent` 权限只约束 Agent 自动调用工具 | 需要彻底禁用某个 Agent 时，在 `agents.<name>` 中设 `"disabled": true` |
| 以为自定义子代理会自动继承父 Agent 的 `edit: deny` | 子会话只继承父会话级 `session.permissions`，基础权限看子代理自身定义 | 给自定义子代理单独写全最小权限，或使用 `policies` 施加全局硬约束 |

---

## 与 5.5 权限管控的关系

本课聚焦 **Agent 级别**的权限配置、Markdown frontmatter 解析、内置 Agent 矩阵与子代理隔离；关于全局权限求值模型、Shell 可移植扫描器前缀、`once`/`always`/`reject` 持久化行为、`--auto` 边界与 `policies` 全部动作清单，请配合阅读 [5.5 权限管控](./05-permissions)。

---

## 本课小结

你学会了：

1. **Agent 权限装配顺序**：`Agent.Info.default` → 内置 Agent 规则 → 全局与项目顶层 `permissions` → `agents.<name>.permissions` → `session.permissions`，外加项目级 `PermissionSaved`（`fallback`）与最高优先级 `policies`
2. **双形态配置**：`opencode.json` 用复数 `agents.<name>.permissions` 规则数组；Markdown Agent 推荐纯 v2 frontmatter，切勿在同一 `.md` 文件混写 `permissions` 与旧键 `tools`/`temperature`
3. **内置 Agent 真实边界**：`plan` 仅允许编辑 `~/.opencode/plan/*`（且已移除 `plan_enter`/`plan_exit`）；`general` 只禁用 `question`，`v2.6.0` 起可派生子代理；`explore` 以 `*: deny` 起步仅放行探索类工具，并显式拒绝 `subagent`
4. **子代理隔离与深度**：`subagent` 工具默认全程后台运行，子会话使用自身 `agent.permissions` 并继承父 `session.permissions`，嵌套深度由 `experimental.subagent_depth`（默认 `2`）控制
5. **跨会话与会话工具**：`opencode.session.create` / `prompt` / `rename` / `move` / `interrupt` 从 `v2.7.0` 起都走权限断言（action 为下划线 ID，如 `opencode_session_prompt`），其中 `create` / `move` 跨出项目还要 `external_directory`；`create` / `prompt` 仍只在本地环境注册并受 `subagent_depth` 限制
6. **落地模板与调试**：直接套用只读审查、受限部署和团队分权模板，并用 `opencode debug agents` 验证最终规则顺序

---

## 下一课预告

> 配置好 Agent 权限后，下一课我们学习 [5.2d Agent 高级技巧](./02d-agent-advanced)，探讨工具接口设计、透传参数与 Agent 调试方法。

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.6.3`（commit `af61279cc079a90a911258eea4d20790a4ad2ac7`）；标注 `v2.7.0` 的行已按 `v2.7.0`（commit `0bca64a044`）重新核对。

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `ConfigAgent.Info` Schema（含 `permissions`、`request`、`system`、`disabled`） | [`packages/schema/src/config/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/agent.ts#L9-L27) | 9-27 |
| `Agent.Info.default` 默认权限基线（`*: allow` 与 `.env` 规则） | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/agent.ts#L48-L61) | 48-61 |
| 内置 Agent 定义（`build`、`general`、`explore`、`compaction`、`title`、`summary`）（`v2.7.0`） | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/agent.ts#L52-L117) | 52-117 |
| `build`：默认主 Agent，放行 `question`（`v2.7.0`） | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/agent.ts#L56-L61) | 56-61 |
| `general`：只拒绝 `question`，没有 `subagent: deny`（`v2.7.0`） | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/agent.ts#L63-L69) | 63-69 |
| `explore`：`*: deny` 起步，显式拒绝 `subagent`，`v2.7.0` 起默认放行 `execute` | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/agent.ts#L71-L92) | 71-92 |
| 内置 `plan` Agent 四条权限（含 `opencode_api: deny`）与错误改写 Hook（`v2.7.0`） | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/plan.ts#L33-L36) / [`40-50`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/plan.ts#L40-L50) | 33-36 / 40-50 |
| Code Mode `opencode://` 请求的 `opencode_api` 断言（resource 为 `METHOD /path`）（`v2.7.0`） | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L316-L325) | 316-325 |
| `opencode://` 允许调用的 API 白名单与允许的 HTTP 方法（`v2.7.0`） | [`packages/core/src/codemode/api.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/api.ts#L32-L90) | 32-90 |
| 全局 `permissions` 与 `agents.<id>.permissions` 装配顺序 | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/agent.ts#L63-L107) | 63-107 |
| 权限规则里 `~` / `$HOME` 的展开 | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/agent.ts#L111-L132) | 111-132 |
| Markdown Agent 发现目录、v2 `nativeKeys` 判定与 v1 兼容回退 | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/agent.ts#L22-L34) / [`147-195`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/agent.ts#L147-L195) | 22-34 / 147-195 |
| Markdown frontmatter 容错与 `variant` 拼接 | [`packages/core/src/config/markdown.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/markdown.ts#L4-L30) | 4-30 |
| v1 Agent Schema（`permission`、`tools`、`temperature`、`maxSteps`）与迁移函数 | [`packages/core/src/v1/config/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/v1/config/agent.ts#L12-L69) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/v1/config/migrate.ts#L29-L63) | 12-69 / 29-63 |
| `subagent` 工具参数与后台执行说明 | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L36-L68) | 36-68 |
| `subagent` 权限校验与 `primary` 模式拒绝 | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L110-L121) | 110-121 |
| `subagent` 工具的深度上限报错 | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L101-L109) | 101-109 |
| 子会话创建与 `Available subagents:` 过滤 | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L160-L180) / [`235-262`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/subagent.ts#L235-L262) | 160-180 / 235-262 |
| 子会话继承父会话 `session.permissions` | [`packages/core/src/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session.ts#L348-L351) | 348-351 |
| 运行时合并 `agent.permissions` 与 `session.permissions` | [`packages/core/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/permission.ts#L235-L240) | 235-240 |
| 权限求值：配置的 `deny` 最先生效，已保存授权只结算 `ask` | [`packages/core/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/permission.ts#L254-L263) | 254-263 |
| 后匹配覆盖与 `deny > ask > allow` 聚合 | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/permission/policy.ts#L104-L148) | 104-148 |
| 无人值守规则 `Permission.Unattended` | [`packages/core/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/permission.ts#L68-L74) / [`273-299`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/permission.ts#L273-L299) | 68-74 / 273-299 |
| 自动化检查启动子代理时按无人值守规则处理 | [`packages/core/src/automation.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/automation.ts#L374-L389) | 374-389 |
| `experimental.subagent_depth` Schema（默认 `2`） | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L68-L70) | 68-70 |
| `SubagentDepth.reached()`：沿 `parentID` 回溯会话树 | [`packages/core/src/session/subagent-depth.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/subagent-depth.ts#L8-L22) | 8-22 |
| 顶层 `subagent_depth` 已废弃并跳过 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L46) | 46 |
| `session_tools` 已废弃 | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L17-L19) | 17-19 |
| 跨会话工具只在本地环境注册（`v2.7.0`） | [`packages/core/src/tool/plugin/cross-session.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/cross-session.ts#L91-L93) | 91-93 |
| 跨会话工具的深度检查与报错（`v2.7.0`） | [`packages/core/src/tool/plugin/cross-session.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/cross-session.ts#L77-L86) | 77-86 |
| `opencode.session.create`：项目外先过 `external_directory`，再断言 `opencode_session_create`；目录、Agent、权限继承约束（`v2.7.0`） | [`packages/core/src/tool/plugin/cross-session.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/cross-session.ts#L102-L151) | 102-151 |
| `opencode.session.prompt`：断言 `opencode_session_prompt`（`v2.7.0`） | [`packages/core/src/tool/plugin/cross-session.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/cross-session.ts#L167-L191) | 167-191 |
| 跨会话工具按深度拒绝的测试（默认 `2`）（`v2.7.0`） | [`packages/core/test/tool-cross-session.test.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/test/tool-cross-session.test.ts#L114-L135) | 114-135 |
| 工具注册 ID 把命名空间的点号换成下划线（`v2.7.0`） | [`packages/core/src/tool/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/runtime.ts#L468) | 468 |
| 规则匹配按 action 精确比对，不做点号与下划线互换（`v2.7.0`） | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/permission/policy.ts#L128-L139) | 128-139 |
| 整体 `deny` 的 action 会把工具从清单里过滤掉（`isActionDenied`）（`v2.7.0`） | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool.ts#L637-L646) / [`policy.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/permission/policy.ts#L221-L224) | 637-646 / 221-224 |
| `opencode.session.rename`（断言 `opencode_session_rename`）与 `opencode.session.move`（项目外需 `external_directory`，再断言 `opencode_session_move`）（`v2.7.0`） | [`packages/core/src/tool/plugin/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/opencode.ts#L126-L200) | 126-200 |
| `opencode.session.interrupt`：断言 `opencode_session_interrupt`（`v2.7.0`） | [`packages/core/src/tool/plugin/session-interrupt.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/session-interrupt.ts#L35-L58) | 35-58 |
| `opencode.worktree_create` / `worktree_remove` 复用 `edit` 权限（`v2.7.0`） | [`packages/core/src/tool/plugin/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/opencode.ts#L201-L223) / [`239-271`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/opencode.ts#L239-L271) | 201-223 / 239-271 |
| `opencode.session.search` / `read` 受 `sqlite_fts` 控制，不做权限断言（`v2.7.0`） | [`packages/core/src/tool/plugin/session-search.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/session-search.ts#L66-L99) | 66-99 |
| `skill` 权限过滤与 MCP 版本化授权 | [`packages/core/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/skill.ts#L87-L88) / [`330-335`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/skill.ts#L330-L335) / [`instructions.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/skill/instructions.ts#L61-L68) | 87-88, 330-335 / 61-68 |
| `edit`/`write`/`patch`/`worktree_remove` 共享 `edit` 权限 | [`packages/core/src/file-write.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/file-write.ts#L68-L80) / [`opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/opencode.ts#L217-L246) | 68-80 / 217-246 |
| 被 `deny` 的工具从清单隐藏，`execute` 被拒时回退直连工具 | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool.ts#L620-L646) / [`809-816`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool.ts#L809-L816) | 620-646 / 809-816 |
| `opencode debug agents` 命令实现 | [`packages/cli/src/commands/handlers/debug/agents.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/debug/agents.ts#L10-L25) | 10-25 |
| 官方文档仍写 `general` 不能派生子代理（滞后于源码） | [`permissions.mdx`](https://github.com/anomalyco/opencode/blob/v2.6.3/services/site/src/docs/content/permissions.mdx#L235) / [`agents.mdx`](https://github.com/anomalyco/opencode/blob/v2.6.3/services/site/src/docs/content/agents.mdx#L147) | 235 / 147 |

**关键常量**：
- `nativeKeys = ["permissions", "request", "system", "disabled"]`（`core/src/config/plugin/agent.ts`）：触发 Markdown Agent 走 v2 原生解析的识别键
- `sourceDirectories = ["agent", "agents", "mode", "modes"]`（`core/src/config/plugin/agent.ts`）：Markdown Agent 自动发现子目录

**关键函数**：
- `ConfigAgentPlugin` 中的 `decode()`：判定 Markdown Agent 走 v2 原生解析还是 v1 兼容迁移
- `SubagentDepth.reached()`：沿 `parentID` 向上回溯会话树，校验是否触达 `experimental.subagent_depth` 上限（默认 `2`）
- `Skill.available()`：按当前有效权限策略过滤掉被 `deny` 的 Skill
- `Permission.evaluateInput()`：先看配置规则，`deny` 直接生效；`ask` 再由托管策略、已保存授权和无人值守规则依次结算

</details>
