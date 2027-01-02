---
title: "5.3a Skill 基础"
subtitle: "封装可复用的专业知识"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.3a"
duration: "22 分钟"
practice: "25 分钟"
level: "进阶"
description: "学习 OpenCode v2 Skill 基础：掌握渐进式披露模型、SKILL.md 格式与发现目录、同名优先级、skills 数组配置、permissions 权限规则、默认启用的 MCP Server Skills，以及 Skill 与 AGENTS.md/CLAUDE.md 的分工。"
tags:
  - "Skill"
  - "渐进式披露"
prerequisite:
  - "5.2 自定义 Agent"
---

# 5.3a Skill 基础

> Skill 是一套**按需加载**的专业知识包，通过 `SKILL.md` 定义，Agent 根据任务语义自动发现并加载。本课对齐 OpenCode `v2.6.3` 源码。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/03a-skills-basics-notes.mini.webp" alt="Skill 基础学霸笔记" data-zoom-src="/images/5-advanced/03a-skills-basics-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 理解 Skill 的核心设计理念（渐进式披露）
- 创建符合 OpenCode `v2.6.3` 规范的 `SKILL.md` 文件与目录结构
- 说清各个 Skill 目录的加载顺序，以及同名 Skill 谁生效
- 用 `permissions` 有序规则数组精确控制 Skill 权限
- 使用 `v2.6.3` 默认启用的 MCP Server Skills（`<server>:<skill>`），不再需要任何实验开关
- 区分 Skill 和 `AGENTS.md` / `CLAUDE.md` 的使用场景

---

## 为什么需要 Skill

### 你现在的困境

```text
用户：帮我查询数据仓库的收入数据

AI：我建议用这个 SQL 查询...
SELECT * FROM revenue WHERE date > '2024-01-01'
```

AI 给出的是通用 SQL 模式，但它不知道：
- 你们的表结构是什么
- 「收入」在公司里是怎么定义的
- 必须排除测试账户
- 应该用哪个汇总表

**问题根源**：AI 每次新对话都是从零开始，没有你团队的专业知识。

### Skill 如何解决

```text
用户：帮我查询数据仓库的收入数据

AI：[自动调用 skill({ id: "sql-analysis" })]
我来帮你查询收入数据。根据你们的数据规范：
- 使用 monthly_revenue 汇总表
- 排除测试账户 (account != 'Test')
- 收入按 ARR 计算 (monthly * 12)

SELECT ...
```

Skill 把你的专业知识封装成 Agent 可以按需调用的资源。

---

## Skill 的核心设计理念

### 渐进式披露（Progressive Disclosure）

Skill 不是把所有内容塞进上下文，而是**分层加载**：

```text
┌─────────────────────────────────────────────────────────┐
│ 第一层：id + name + description（~100 词）               │
│ → 始终在 <available_skills> 中可见，用于判断是否需要加载 │
├─────────────────────────────────────────────────────────┤
│ 第二层：SKILL.md 正文                                    │
│ → 任务匹配时通过 skill 工具加载，包含主要指令与文件清单  │
├─────────────────────────────────────────────────────────┤
│ 第三层：references/ 等附属目录中的详细文档或脚本         │
│ → 仅在需要具体细节时按需读取或执行                       │
└─────────────────────────────────────────────────────────┘
```

**为什么这样设计？**

上下文窗口是宝贵资源。如果把所有专业知识都塞进去，会导致：
- Token 消耗过大
- 模型注意力分散
- 不相关内容干扰输出

渐进式披露让模型只加载当前任务真正需要的内容。

### Skill vs `AGENTS.md` / `CLAUDE.md`

| 特性 | `AGENTS.md` / `CLAUDE.md` | Skill |
| --- | --- | --- |
| **加载时机** | 始终加载到上下文 | 仅在任务匹配或显式调用时加载 |
| **适用范围** | 当前项目（或全局指令） | 可跨项目复用、支持远程 URL 分发 |
| **内容类型** | 纯 Markdown | Markdown + 附属文档 + 脚本等资源文件 |
| **典型用途** | 项目编码规范、本地命令、目录约定 | 专业领域知识、多步骤工作流程 |

**选择原则**：
- 项目特定的常驻规范（代码风格、分支命名、构建命令） → `AGENTS.md` / `CLAUDE.md`
- 可复用的专业知识（数据分析流程、审计规范、发布清单） → Skill

---

## Skill 目录结构

### 基础结构

```text
.opencode/
└── skills/
    └── code-review/
        └── SKILL.md      # 技能定义文件（必须大写）
```

> OpenCode `v2.6.3` 同时支持单数 `skill/` 和复数 `skills/` 目录；如果在 Skill 根目录（`depth === 0`）直接放置 `<id>.md` 单文件，也会被识别为 Skill（以文件名作为 `id`）。

### 推荐的完整结构

```text
.opencode/
└── skills/
    └── sql-analysis/
        ├── SKILL.md              # 主文件：工作流程和关键逻辑
        └── references/           # 详细文档（按需加载）
            ├── finance.md        # 财务表结构
            ├── product.md        # 产品表结构
            └── examples.md       # 查询示例
```

**原则**：`SKILL.md` 保持精简，详细内容放到 `references/`，模型需要时再读取。

### OpenCode `v2.6.3` 搜索位置

| 位置 | 作用范围 | 说明 |
| --- | --- | --- |
| `.opencode/skills/<name>/SKILL.md`（及 `.opencode/skill/`） | 当前项目 | 项目专属技能，从当前目录向上逐级遍历到文件系统根目录，每一层的 `.opencode` 都会被收集 |
| `~/.config/opencode/skills/<name>/SKILL.md`（及 `skill/`） | 全局 | 所有项目可用 |
| `$OPENCODE_CONFIG_DIR/skills/`（及 `skill/`） | 自定义目录 | 通过环境变量指定的额外配置目录 |
| `.claude/skills/<name>/SKILL.md`、`.agents/skills/<name>/SKILL.md` | 当前项目 | Claude / Agents 兼容目录 |
| `~/.claude/skills/<name>/SKILL.md`、`~/.agents/skills/<name>/SKILL.md` | 全局 | Claude / Agents 兼容目录 |
| `opencode.json` 中的 `skills` 数组 | 配置指定 | 直接混合配置本地目录路径与 `http(s)://` 远程 URL |
| 已连接的 MCP 服务器 | 随服务器 | `v2.6.3` 默认启用，技能 ID 形如 `<server>:<skill>`，见下文 |

> OpenCode `v2.6.3` 内置文件监听（防抖 100ms），修改或新增 `SKILL.md` 保存后会自动热重载，无需重启。

### 同名 Skill 的优先级

多个来源出现相同 `id` 时，规则是**后加载的覆盖先加载的**：加载器用 `Map` 按 `id` 去重，排在后面的来源会盖住前面的。来源从低到高依次是：

| 顺序 | 来源 | 说明 |
| --- | --- | --- |
| 1（最低） | 内置 `opencode`、`report` | 由内部插件最先注册，所以本地同名 Skill 可以覆盖它们 |
| 2 | `.claude/skills`、`.agents/skills` | 兼容插件先于主加载器运行 |
| 3 | `~/.config/opencode/skill(s)` | 全局层 |
| 4 | 项目各级 `.opencode/skill(s)` | 祖先目录在前，当前目录在后，所以当前项目优先 |
| 5 | 系统配置目录 | `/etc/opencode`、`/Library/Application Support/opencode`、`C:\ProgramData\opencode`，属于企业托管层，在自动发现的目录之中排在最后 |
| 6（最高） | `skills` 数组中的目录或 URL | 排在所有自动发现的目录之后，并按数组顺序靠后的优先 |

MCP Server Skills 是唯一的例外：它**从不覆盖**已经存在的 `id`，重名时以本地 Skill 为准。

### 在 `opencode.json` 中添加额外路径或远程 URL

`v2.6.3` 的顶层 `skills` 字段是一个字符串数组（`string[]`），可以同时放本地目录和远程 Skill 索引 URL：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "skills": [
    "~/my-skills",
    "../shared-skills",
    "https://your-company.com/.well-known/skills/"
  ]
}
```

- 本地路径支持 `~/` 展开（相对用户主目录）与相对当前项目目录的路径。
- 以 `http://` 或 `https://` 开头的条目会自动按远程索引协议拉取并缓存到 `~/.cache/opencode/skills/`（详见 [5.3c Skill 高级模式](./03c-skills-patterns)）。

### 嵌套目录支持

OpenCode 支持嵌套的 Skill 目录，最大扫描深度为 6 层（`MAX_DEPTH = 6`），会自动跳过隐藏目录（`.` 开头）和 `node_modules` 等忽略目录：

```text
.opencode/
└── skills/
    └── audit/
        └── security/
            └── SKILL.md    # id 为目录名 security，name 可在 frontmatter 中覆盖
```

### 项目 `references` 不是 Skill 的 `references/`

Skill 内的 `references/` 只是该 Skill 自己约定的资料目录。`opencode.json` 顶层的 `references` 是另一项能力：它把本地目录或 Git 仓库注册为项目外部上下文：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "references": {
    "backend": {
      "path": "../backend",
      "description": "后端服务源码"
    },
    "design-system": {
      "repository": "https://github.com/example/design-system.git",
      "branch": "main",
      "description": "组件与设计规范",
      "hidden": true
    }
  }
}
```

- 本地项使用 `path`；Git 项使用 `repository`，可选 `branch`。
- `description` 存在时，该 reference 会列入系统上下文；`hidden: true` 只把它从补全列表中隐藏。

### 内置 Skill：`opencode` 与 `report`

`v2.6.3` 默认注册了两个内置 Skill（源码见 `packages/core/src/plugin/skill.ts`）：
- **`opencode`**：用于解答 OpenCode 自身使用、配置、V1→V2 迁移、插件与 SDK 开发等问题。
- **`report`**：用于收集运行环境诊断信息，并配合 GitHub CLI 提交 OpenCode Issue / Bug。

你可以在本地用同名目录覆盖内置 Skill。

### 来自 MCP 服务器的 Skill（`v2.6.3` 默认启用）

除了本地目录和远程索引，已连接的 MCP 服务器也能提供 Skill。只要服务器实现了 MCP Skills 扩展（`io.modelcontextprotocol/skills`），OpenCode 就会把它列出的技能注册成 `<server>:<skill>`，例如 `team:deploy`。

::: warning `v2.6.3` 起不需要任何开关
`v2.5.1` 及更早版本要设置 `experimental.mcp_skills: true` 或环境变量 `OPENCODE_FLAGS=mcp_skills` 才会启用。从 `v2.6.0` 起 MCP Server Skills 默认启用，`mcp_skills` 这个 flag 已从源码中删除，再写这两项配置不会有任何效果。
:::

它和本地 Skill 的差别：

| 对比项 | 本地 Skill | MCP Server Skill |
| --- | --- | --- |
| ID 来源 | 目录名或文件名 | `<server>:<name>`；同一服务器有同名技能时用路径段区分，如 `docs:billing.refunds` |
| 文件位置 | 磁盘目录 | 只存在于注册表，路径形如 `skill://<id>/<file>`，用 `read` 工具读取 |
| 读取时机 | 保存后热重载 | 连接时只取清单，用到某个技能或文件时才向服务器读取，并校验大小与摘要 |
| 权限资源 | `id` | `id` 以及 `<id>@<version>`；文件一变版本就变 |
| 同名冲突 | 后加载的覆盖先加载的 | 从不覆盖已存在的 Skill |

加载 MCP 技能时，`SKILL.md` 正文前面会多一行来源提示：`This skill comes from MCP server "<server>", not from this machine.`

想在每个新版本首次加载前确认一次，可以加这条规则（放在更宽的 `skill` 允许规则之后）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [{ "action": "skill", "resource": "*@sha256:*", "effect": "ask" }]
}
```

MCP 服务器本身怎么配置，见 [5.7a MCP 基础](./07a-mcp-basics)。

---

<AdInArticle />

## SKILL.md 格式

### Frontmatter 字段说明

```yaml
---
name: sql-analysis
description: 用于分析业务数据：收入、ARR、客户分群、产品使用、销售管道。提供表结构、指标定义、必需过滤器和查询模式。
---
```

| 字段 | 必需 | 说明 |
| --- | --- | --- |
| `name` | 否（建议填写） | 显示名称；缺省时自动回退为目录名（或单文件名） |
| `description` | 否（**自动触发必填**） | 触发条件描述；**未填写 `description` 时不会出现在 `<available_skills>` 自动触发列表中** |
| `disable-model-invocation` | 否 | 设为 `true` 时禁止模型自动触发（仅支持用户显式调用） |
| `metadata` | 否 | 自定义键值对，支持 `metadata["opencode/autoinvoke"]: false` 控制自动调用 |

> Skill 的调用标识 `id` 由文件路径决定：目录形式 `<dir>/SKILL.md` 取目录名，根目录单文件 `<id>.md` 取文件名（不含 `.md`）。

::: warning frontmatter 的值不要「以引号开头再接文本」
`description: "Ship it" checklist` 这种写法在 YAML 里是非法的，而 OpenCode 的自动修复恰好跳过以引号开头的值，结果**整个 Skill 被静默丢弃**：`/skills` 里没有它，默认级别的日志里也没有任何提示（上游 [#77504](https://github.com/anomalyco/opencode/issues/77504)，`v2.7.0` 未修复）。要保留引号就整体用单引号包住：`description: '"Ship it" checklist'`；或者干脆把引号挪到值中间。从 Claude Code 等其他 Agent 复制来的文件尤其要检查这一条。
:::

### name / 目录名命名规范

建议统一使用小写字母、数字和单连字符（kebab-case），保持跨平台和跨工具兼容：

```text
✓ code-review
✓ sql-analysis
✓ git-release
✗ Code_Review    ← 不要用大写和下划线
✗ sql--analysis  ← 不要用连续横杠
✗ -review        ← 不要以横杠开头
```

正则参考：`^[a-z0-9]+(-[a-z0-9]+)*$`

### description 写法（决定自动触发的关键）

`description` 是决定模型是否自动调用该 Skill 的核心依据。模型通过语义理解（而非死板关键词匹配）来判断当前任务是否需要加载某个 Skill。

**差的写法**：
```yaml
description: 帮助处理文档
```
问题：太模糊，AI 无法判断何时触发。

**好的写法**：
```yaml
description: |
  从 PDF 中提取表格并转换为 CSV 格式，用于数据分析工作流。
  适用：填写 PDF 表单、批量处理 PDF 文档、提取 PDF 内嵌数据。
  不适用：简单 PDF 查看、基本格式转换、PDF 编辑。
```

**description 写作模板**：
```yaml
description: |
  [一句话说明核心能力]
  提供：[该 Skill 包含的资源，如表结构、公式、模板]
  适用：[触发场景1]、[触发场景2]、[触发场景3]
  不适用：[边界场景1]、[边界场景2]
```

**description 四要素**：
1. **具体能力**：能做什么（提取表格、转换格式）
2. **提供资源**：包含什么（表结构、公式、模板）
3. **触发场景**：什么时候用（批量处理、表单填写）
4. **边界限制**：什么时候不用（简单查看）

### 完整示例

```markdown
---
name: sql-analysis
description: |
  用于分析业务数据：收入趋势、ARR 计算、客户分群、产品使用、销售管道。
  提供：公司表结构、指标定义公式、标准过滤器、常用查询模板。
  适用：需要写 SQL 分析业务数据、理解公司指标定义、查询数据仓库。
  不适用：数据库管理、DDL 操作、性能调优、通用 SQL 教学。
---

# SQL 分析技能

## 快速工作流程

当用户请求数据分析时：

1. **明确需求**
   - 什么时间范围？（默认当年）
   - 哪个客户分群？
   - 这个分析用于什么决策？

2. **检查现有看板**
   - 查看 `references/dashboards.md` 是否有现成报表
   - 如果有，优先引导用户使用

3. **确定数据源**
   - 优先使用汇总表而非原始事件数据
   - 查询前确认表有必需字段

4. **执行分析**
   - 应用必需过滤器（排除测试账户等）
   - 用已知基准验证结果

## 标准查询过滤器

所有收入查询必须：
- 排除测试账户：`WHERE account != 'Test'`
- 只用完整周期：`WHERE month <= DATE_TRUNC(CURRENT_DATE(), MONTH)`

## ARR 计算方式

- 月收入转 ARR：`monthly_revenue * 12`
- 7 日运行率：`rolling_7d * 52`

## 详细文档

需要表结构和查询模式时，参考：
- **收入与财务** → `references/finance.md`
- **产品使用** → `references/product.md`
- **销售管道** → `references/sales.md`
```

注意：`SKILL.md` 只保留工作流程和关键逻辑，详细的表结构放到 `references/` 目录中。

---

## Skill 如何被发现和加载

### 发现机制

OpenCode 会通过 `SkillInstructions` 将当前权限允许且开启自动触发的 Skill 汇总到系统指令的 `<available_skills>` 块中：

```xml
<available_skills>
  <skill>
    <id>sql-analysis</id>
    <name>sql-analysis</name>
    <description>用于分析业务数据：收入、ARR、客户分群...</description>
  </skill>
  <skill>
    <id>code-review</id>
    <name>code-review</name>
    <description>执行代码审查，检查规范、Bug、性能和安全</description>
  </skill>
</available_skills>
```

### 加载机制

当用户发送消息时，模型根据语义判断是否需要加载某个 Skill，并调用 `skill` 工具（参数为 `id`）：

```text
用户消息：帮我分析上季度的收入数据

AI 判断：这是数据分析任务，与 sql-analysis Skill 匹配

AI 调用：skill({ id: "sql-analysis" })

结果：SKILL.md 内容及目录文件采样加载到上下文
```

### 加载后的输出

```xml
<skill_content name="sql-analysis">
# Skill: sql-analysis

[SKILL.md 的内容]

Base directory for this skill: /path/to/.opencode/skills/sql-analysis
Relative paths in this skill (e.g., scripts/, reference/) are relative to this base directory.
Note: file list is sampled.

<skill_files>
<file>/path/to/.opencode/skills/sql-analysis/references/finance.md</file>
<file>/path/to/.opencode/skills/sql-analysis/references/product.md</file>
</skill_files>
</skill_content>
```

`Base directory for this skill` 和 `<skill_files>`（最多采样列出 10 个附属文件）让模型准确知道如何用 `read` 工具按需读取 `references/` 中的相对路径文件。

---

## 权限配置

OpenCode `v2.6.3` 统一使用复数 **`permissions`** 有序规则数组控制 Skill 权限，求值遵循**后匹配覆盖先匹配**（宽泛规则放前，具体例外放后）。详细权限体系见 [5.5 权限管控](./05-permissions) 和 [5.2c Agent 权限与安全](./02c-agent-permissions)。

### 全局权限

在 `opencode.json` 中配置顶层 `permissions`：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    { "action": "skill", "resource": "*", "effect": "allow" },
    { "action": "skill", "resource": "internal-*", "effect": "deny" },
    { "action": "skill", "resource": "experimental-*", "effect": "ask" },
    { "action": "skill", "resource": "pr-review", "effect": "allow" }
  ]
}
```

| `effect` 值 | 行为 |
| --- | --- |
| `allow` | Skill 立即加载，不弹窗 |
| `ask` | 加载前弹出审批提示，由用户确认 |
| `deny` | Skill 从 `<available_skills>` 隐藏，直接拒绝加载 |

> `resource` 匹配 Skill 的 `id`，支持通配符 `*` 和 `?`（例如 `internal-*` 匹配 `internal-docs`、`internal-tools`）。MCP 技能的 `id` 带冒号，要匹配它就原样写，例如 `"resource": "team:deploy"`。

### 按 Agent 覆盖权限

**在 Markdown Agent 中**（`.opencode/agents/<name>.md`）：

```yaml
---
description: 文档处理专用 Agent
permissions:
  - action: skill
    resource: "*"
    effect: deny
  - action: skill
    resource: "docs-*"
    effect: allow
---
```

**在 `opencode.json` 中**（复数键 `agents.<name>.permissions`）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "plan": {
      "permissions": [
        { "action": "skill", "resource": "internal-*", "effect": "allow" }
      ]
    }
  }
}
```

### 禁用 Skill 工具

对于不需要 Skill 的 Agent，直接把 `action: "skill"` 的所有资源设为 `deny` 即可：

**Markdown 方式**：

```yaml
---
permissions:
  - action: skill
    resource: "*"
    effect: deny
---
```

**JSON 方式**：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "plan": {
      "permissions": [
        { "action": "skill", "resource": "*", "effect": "deny" }
      ]
    }
  }
}
```

配置后，所有 Skill 都会被 `Skill.available` 过滤掉，该 Agent 既看不到 `<available_skills>` 列表，也无法调用 `skill` 工具。

---

## 简单示例

### 翻译技能

```markdown title=".opencode/skills/translate/SKILL.md"
---
name: translate
description: 专业翻译，保留格式和术语。用于翻译技术文档、API 文档、代码注释。
---

# 翻译技能

## 翻译规范

1. 保持原文格式和段落结构
2. 专有名词保留原文并标注
3. 技术术语查阅术语表
4. 翻译后进行通读润色

## 输出格式

翻译结果用代码块包裹，对于不确定的翻译用括号标注原文。
```

### 品牌指南技能

```markdown title=".opencode/skills/brand-guidelines/SKILL.md"
---
name: brand-guidelines
description: 应用公司官方品牌色和排版规范。用于创建需要公司视觉风格的文档、演示文稿、界面设计。
---

# 品牌规范技能

## 颜色

**主色**：
- 深色：`#141413` - 主要文字和深色背景
- 浅色：`#faf9f5` - 浅色背景和深色上的文字
- 中灰：`#b0aea5` - 次要元素

**强调色**：
- 橙色：`#d97757` - 主强调色
- 蓝色：`#6a9bcc` - 次强调色
- 绿色：`#788c5d` - 第三强调色

## 字体

- **标题**：Poppins（备选 Arial）
- **正文**：Lora（备选 Georgia）

## 应用规则

- 标题（24pt 及以上）使用 Poppins
- 正文使用 Lora
- 根据背景智能选择文字颜色
```

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| Skill 加载不了 | `SKILL.md` 大小写不对 | 目录形式必须全大写 `SKILL.md`（根目录单文件支持 `<id>.md`） |
| Skill 没报错却不出现在 `/skills` 里，日志默认也看不到 | frontmatter 里某个值**以引号开头**且后面还有文本（如 `description: "Ship it" checklist`），YAML 非法、自动修复又跳过了它，整个文件被静默丢弃（上游 [#77504](https://github.com/anomalyco/opencode/issues/77504)，`v2.7.0` 未修复） | 整体用单引号包裹：`description: '"Ship it" checklist'`，或改成多行块标量；用 `OPENCODE_LOG_LEVEL=DEBUG opencode --standalone --print-logs debug agents` 跑一遍再 `grep skipped`，找出被跳过的文件，详见[故障排除第 10 节](../appendix/troubleshoot#frontmatter-leading-quote-skipped) |
| Skill 不自动触发 | 缺少 `description` 或设了 `disable-model-invocation: true` | 补充清晰的 `description`，检查是否关闭了自动触发 |
| 任务匹配但不触发 | `description` 太模糊 | 增加具体能力、触发场景、边界描述 |
| 同名 Skill 冲突 | 多处定义相同 `id` | 后加载的覆盖先加载的，按上面的优先级表检查各目录与 `skills` 数组顺序 |
| 被拒绝访问 | `permissions` 中命中了 `deny` | 检查全局 `permissions` 与 `agents.<name>.permissions` 规则顺序 |
| Skill 目录不识别 | 嵌套超过 6 层或放在隐藏目录 | 控制深度在 6 层以内，避免 `.` 开头的子目录 |
| 配了 `mcp_skills` 却看不到效果 | `v2.6.3` 已删除该 flag，MCP Server Skills 默认启用 | 去掉 `experimental.mcp_skills` 和 `OPENCODE_FLAGS=mcp_skills`；仍然看不到时确认服务器支持 `io.modelcontextprotocol/skills` 并声明了 `resources` 能力 |
| 用 `read_mcp_resource` 读 MCP 技能文件被拒 | `skill://` 路径不是 MCP 资源 | 改用 `read` 工具读取同一路径 |

---

## 本课小结

你学会了：

1. **Skill 的核心理念**：渐进式披露，按需加载
2. **目录结构与发现**：`skills/<id>/SKILL.md`（也支持 `skill/` 与根目录 `<id>.md`）+ `references/`，以及 `opencode.json` 顶层 `skills` 数组
3. **同名优先级**：后加载的覆盖先加载的；从低到高依次是内置 → 兼容目录 → 全局 → 项目 → 系统配置目录 → `skills` 数组
4. **SKILL.md 格式**：`description` 决定自动触发，`disable-model-invocation` 可关闭自动调用
5. **description 写法**：具体能力 + 提供资源 + 触发场景 + 边界限制
6. **权限控制**：`permissions` 有序规则数组 + `agents.<name>.permissions` + 通配符
7. **MCP Server Skills**：`v2.6.3` 默认启用，技能 ID 为 `<server>:<skill>`，无需 `mcp_skills` 开关，按版本授权
8. **Skill vs `AGENTS.md` / `CLAUDE.md`**：按需加载 vs 始终加载

---

## 下一课预告

> 下一课我们将深入 Skill 进阶用法：渐进式披露的三层结构、可执行脚本、创建流程、测试验证和真实案例。

[继续学习：5.3b Skill 进阶](./03b-skills-advanced)

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.6.3`（tag `v2.6.3`，发布于 2026-12-17）。所有行号都可以用 `git -C opencode show v2.6.3:<路径>` 逐行核对。

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| Skill 来源解析（`skill` / `skills` 目录、远程 URL、`~/` 展开） | [`packages/core/src/config/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/skill.ts#L116-L142) | 116-142 |
| Skill 目录扫描与读取、热重载（防抖 100ms） | [`packages/core/src/config/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/skill.ts#L25-L69) / [`L144-L185`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/skill.ts#L144-L185) | 25-69, 144-185 |
| 同名覆盖：按 `id` 用 `Map` 去重，后加载的覆盖先加载的 | [`packages/core/src/config/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/skill.ts#L187-L228) | 187-228 |
| `.claude` / `.agents` 兼容目录加载 | [`packages/core/src/config/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/skill.ts#L232-L290) | 232-290 |
| Skill 目录扫描（`MAX_DEPTH = 6`、单文件与 `SKILL.md`、跳过隐藏目录） | [`packages/core/src/config/plugin/skill-scan.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/skill-scan.ts#L7-L46) | 7-46 |
| `SKILL.md` Frontmatter 解析与 `autoinvoke` 规则 | [`packages/core/src/config/plugin/skill-file.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/skill-file.ts#L10-L62) | 10-62 |
| `<available_skills>` 系统指令生成与权限过滤 | [`packages/core/src/skill/instructions.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/skill/instructions.ts#L16-L80) | 16-80 |
| `skill` 工具定义、入参 `id` 与权限校验 | [`packages/core/src/tool/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/skill.ts#L10-L73) | 10-73 |
| `<skill_content>` 输出格式与附属文件采样 | [`packages/core/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/skill.ts#L87-L184) | 87-184 |
| 虚拟 Skill 文件（`skill://` 路径）与 `read` 支持 | [`packages/core/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/skill.ts#L90-L126) / [`L306-L317`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/skill.ts#L306-L317) | 90-126, 306-317 |
| 技能按版本授权（`<id>@<version>`）与 MCP 来源提示 | [`packages/core/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/skill.ts#L330-L341) | 330-341 |
| 内置 `opencode` 与 `report` Skill 注册 | [`packages/core/src/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/skill.ts#L28-L62) | 28-62 |
| `opencode.json` 顶层 `skills` 与 `references` Schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L96-L107) | 96-107 |
| 配置目录发现顺序（系统、全局、项目逐级向上） | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L81-L193) | 81-193 |
| 向上遍历直到文件系统根目录 | [`packages/util/src/fs-util.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/util/src/fs-util.ts#L149-L172) | 149-172 |
| MCP Server Skills 注册为 `<server>:<skill>`、同名的区分规则 | [`packages/core/src/plugin/mcp-skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/mcp-skill.ts#L15-L138) / [`L217-L238`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/mcp-skill.ts#L217-L238) | 15-138, 217-238 |
| MCP 技能无条件启用（`skills: true`） | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L1048-L1057) | 1048-1057 |
| 内部插件加载顺序（内置 Skill 在 `pre`，配置与 MCP 技能在 `post`） | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L226-L305) | 226-305 |
| `read_mcp_resource` 对 `skill://` 路径的拦截提示 | [`packages/core/src/tool/plugin/mcp-resource.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/mcp-resource.ts#L74-L80) | 74-80 |

</details>
