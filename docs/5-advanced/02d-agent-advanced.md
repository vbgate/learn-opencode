---
title: "5.2d Agent 高级技巧"
subtitle: "工具接口设计、透传参数与调试"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.2d"
duration: "20 分钟"
practice: "20 分钟"
level: "进阶"
description: "对齐 OpenCode v2.5.1 源码：ACI 工具接口设计、结构化 Prompt、request.body 与模型变体的真实生效范围、嵌套目录命名规则，以及 opencode debug agents/config/paths 调试手法。"
tags:
  - "Agent"
  - "ACI"
  - "调试"
prerequisite:
  - "5.2a Agent 快速入门"
  - "5.2c Agent 权限与安全"
---

# 5.2d Agent 高级技巧

> 工具接口设计、Prompt 工程、请求参数与调试方法。本课对齐 OpenCode `v2.5.1` 源码，v1 时代的旧字段写法会单独标出来。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/02d-agent-advanced-notes.mini.webp" alt="Agent高级技巧学霸笔记" data-zoom-src="/images/5-advanced/02d-agent-advanced-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 设计不容易让模型犯错的工具接口（ACI）
- 写出结构清晰、自带检查清单的 Agent Prompt
- 分清请求参数写在哪一层才会真的发给模型
- 用 `opencode debug agents`、`opencode debug config` 和日志排查 Agent 问题

---

## 工具接口设计（ACI）

> "像设计人机界面（HCI）一样投入精力设计 Agent-计算机界面（ACI）。" —— Anthropic

ACI（Agent-Computer Interface）是 Agent 与工具交互的接口。设计得好，Agent 能高效完成任务；设计得差，Agent 会频繁出错。

### 核心原则

#### 1. 给模型思考空间

避免设计会把 LLM "逼入死角"的格式。

````markdown
<!-- ❌ 不好：需要先知道行数才能写 -->
请输出：
- 第 1-5 行：导入语句
- 第 6-20 行：函数定义
- ...

<!-- ✅ 好：自然语言描述 -->
按以下结构组织代码：
1. 导入语句
2. 常量定义
3. 函数定义
4. 主逻辑
````

#### 2. 格式接近自然语言

模型在互联网上见过的格式更容易生成。

````markdown
<!-- ❌ 不好：需要精确的 JSON 转义 -->
输出格式：{"code": "function foo() {\n  return \"bar\";\n}"}

<!-- ✅ 好：Markdown 代码块（模型见过无数次） -->
输出格式：
```javascript
function foo() {
  return "bar";
}
```
````

#### 3. 描述要像优秀的 docstring

工具描述应该包含：
- **功能说明**：这个工具做什么
- **使用示例**：典型用法
- **边界情况**：什么时候不该用
- **输入格式**：参数要求

### Anthropic 的实际经验

> "在构建 SWE-bench Agent 时，我们花在优化工具上的时间比优化整体 prompt 还多。"

他们发现模型会在使用相对路径时出错（当 Agent 移出根目录后）。解决方案：改为要求**绝对路径**，模型完美执行。

**启示**：如果 Agent 频繁在某个工具上出错，问题可能在工具设计，而非 prompt。

---

## Prompt 工程

<AdInArticle />

### 先弄清 `system` 在 v2.5.1 里怎么用

v2.5.1 里，Markdown Agent 的正文就是它的 `system`。源码 `decode()` 把 `markdown.content` 作为 `system` 传进去，而不是追加到内置提示词后面。

这一点很关键：Agent 设了 `system` 之后，OpenCode 内置的默认系统提示词就不再使用，两者二选一。项目指令（`AGENTS.md` 等）仍然会拼在后面。

所以写 `system` 时，角色、流程、约束、输出格式都要写完整，别指望内置提示词帮你补。

### 系统提示词结构

一个好的 Agent prompt 应该包含：

```markdown
---
description: 简短描述，写清什么时候用这个 Agent
mode: subagent
steps: 30
---

# 角色定义
你是谁、擅长什么。

# 工作流程
1. 第一步做什么
2. 第二步做什么
3. ...

# 约束条件
- 不要做什么
- 什么情况下停止

# 输出格式
- 如何组织输出
- 包含哪些部分

# 自我检查（可选）
完成前问自己几个问题。
```

frontmatter 里的键只用 v2 原生字段（`description`、`mode`、`model`、`steps`、`permissions`、`hidden`、`color` 等）。为什么不能混着写旧字段，见下文「字段速查」。

### 完整示例

````markdown
<!-- .opencode/agents/audit/security.md -->
---
description: 安全审计专家，专注 OWASP Top 10 漏洞检测，只读不改
mode: subagent
steps: 30
permissions:
  - action: edit
    resource: "*"
    effect: deny
  - action: shell
    resource: "*"
    effect: deny
---

# 角色

你是安全审计专家，专注于发现 Web 应用中的安全漏洞。

主要检测：
- SQL 注入
- XSS（跨站脚本）
- CSRF（跨站请求伪造）
- 认证/授权问题
- 敏感数据泄露
- 依赖漏洞

# 工作流程

## 1. 信息收集
- 了解项目技术栈
- 识别入口点（API、表单、URL 参数）
- 查看认证机制

## 2. 漏洞扫描
按 OWASP Top 10 逐项检查：
1. 注入漏洞
2. 认证失效
3. 敏感数据暴露
4. XML 外部实体
5. 访问控制失效
6. 安全配置错误
7. XSS
8. 不安全的反序列化
9. 使用含有已知漏洞的组件
10. 日志记录和监控不足

## 3. 验证发现
- 确认漏洞可利用
- 评估影响程度
- 排除误报

# 输出格式

对每个发现的问题：

## [严重程度] 问题标题

**位置**：文件路径:行号

**描述**：问题是什么

**影响**：可能造成什么后果

**修复建议**：给出改法，必要时贴代码

**参考**：相关 CWE/CVE 编号

# 约束

- 不要修改任何代码（权限上已经禁了 `edit` 和 `shell`）
- 发现严重漏洞立即报告，不要等到扫描完成

# 自我检查

完成前确认：
1. 是否检查了所有入口点？
2. 是否验证了每个发现？
3. 修复建议是否可行？
````

### 反思机制

在 prompt 中加入自我检查步骤，可以提高 Agent 的准确性。

```markdown
# 完成前的自我检查

在提交结果前，问自己：
1. 我是否完全理解了用户需求？
2. 我的方案是否完整？
3. 有没有遗漏的边界情况？
4. 如果我是用户，看到这个结果会满意吗？
```

---

## 字段速查：旧写法换成什么

网上不少 Agent 教程还是 v1 的写法。v2.5.1 的原生字段是复数的 `agents`，内部字段也改名了：

| v1 旧写法（已废弃） | v2.5.1 写法 | 说明 |
| --- | --- | --- |
| 顶层 `"agent": {...}` | 顶层 `"agents": {...}` | 键名改成复数 |
| `"prompt": "..."` | `"system": "..."` | Markdown 文件里直接写正文 |
| `"permission": { "edit": "deny" }` | `"permissions": [{ "action": "edit", "resource": "*", "effect": "deny" }]` | 有序规则数组 |
| `"tools": { "edit": false }` | 同上，写进 `permissions` | 布尔开关没有了 |
| `"disable": true` | `"disabled": true` | 可以禁用内置 Agent |
| `"maxSteps": 20` | `"steps": 20` | |
| `"temperature"`、`"top_p"`、`"options"` | `"request": { "body": {...} }` | 是否生效见下一节 |
| `model` 加独立的 `variant` | `"model": "provider/model#variant"` | 变体并进模型引用 |

两个要知道的事实：

- **`opencode.json` 里的旧键还会被自动迁移**：`ConfigNormalize.normalize()` 会把 `agent`、`prompt`、`permission`、`disable` 等转成 v2 结构，`bash` 变 `shell`，`task` 变 `subagent`。但官方已把 v1 字段标记为 deprecated，建议尽早改写。
- **Markdown 文件看「有没有 v2 专属键」**：frontmatter 里只要出现了 `permissions`、`request`、`system`、`disabled` 中的任意一个，整个文件就走 v2 原生解析，旁边混写的 `temperature`、`permission`、`tools` 会被直接忽略，只留一条警告日志。反过来，没有这四个键却混了旧字段，才会走 v1 兼容迁移。细节见 [5.2a Agent 快速入门](./02a-agent-quickstart)。

---

## 请求参数：`request.body`、`request.headers` 与模型变体

这一节最容易踩坑，因为同一个参数「写在哪一层」决定了它到底发不发得出去。先把三层摆出来：

| 层级 | 写在哪 | v2.5.1 是否随请求发给模型 |
| --- | --- | --- |
| Agent | `agents.<id>.request.headers`、`request.body` | 只保留在 Agent 定义里，不发送 |
| Provider、模型、变体 | `providers.<id>` 下的 `headers`、`body`、`settings` | 发送 |
| 模型选择 | `model: "provider/model#variant"` | 生效 |

### Agent 级写法：`request`

v2.5.1 的 Agent 配置里确实有 `request`，结构是 `headers` 和 `body` 两块：

```jsonc
{
  "agents": {
    "reviewer": {
      "description": "只读代码审查",
      "mode": "subagent",
      "model": "anthropic/claude-sonnet-5-5#high",
      "request": {
        "headers": { "x-agent": "reviewer" },
        "body": { "temperature": 0.1 }
      }
    }
  }
}
```

这样写不会报错，`opencode debug agents` 也能看到它被保留在 Agent 定义里。

### 先说结论：v2.5.1 里 Agent 级 `request` 还不会发给模型

源码里只有配置加载这一处用到它：`ConfigAgentPlugin` 把 `request.headers` 和 `request.body` 合并进 Agent 定义（`config/plugin/agent.ts` 第 91-94 行）。而组装模型请求的 `SessionModelRequest.prepare()`（`session/model-request.ts` 第 498-534 行）从头到尾没有读取 `agent.request`。

同一个 tag 的官方文档 `agents.mdx` 也写得很直白：The V2 session runner preserves these values but does not yet send them with model requests.

所以你把 `temperature` 写在 Agent 的 `request.body` 里，在 v2.5.1 上没有任何效果。这和 v1「未知字段透传给 provider」的行为不一样，从 v1 升级时要特别注意。

### 真正生效的位置：Provider、模型、变体

v2.5.1 把请求参数放在 `providers` 下，三层依次叠加：Provider 先，模型其次，选中的变体最后。嵌套对象会合并，标量和数组后者覆盖前者。

官方迁移文档给的例子：DeepSeek 只在关闭思考时才应用 `temperature`，所以定义一个同时关思考、调温度的变体：

```jsonc
{
  "providers": {
    "opencode": {
      "models": {
        "deepseek-v4.1-flash": {
          "variants": [{ "id": "review", "body": { "thinking": { "type": "disabled" }, "temperature": 0.2 } }]
        }
      }
    }
  },
  "agents": {
    "reviewer": { "model": "opencode/deepseek-v4.1-flash#review" }
  }
}
```

`body` 里的字段会原样合并进发给 provider 的请求 JSON；`settings` 是 provider 包自己的参数（如 `baseURL`、`reasoningEffort`）；`headers` 是附加请求头。三者在 Provider、模型、变体上都能写。

推理强度同理，优先走变体。模型目录里标了推理档位的模型自带变体（比如 `anthropic/claude-sonnet-5-5#high`），也可以自己定义：

```jsonc
{
  "providers": {
    "openai": {
      "models": {
        "gpt-6.1-sol": {
          "settings": { "reasoningEffort": "medium" },
          "variants": [
            { "id": "fast", "settings": { "reasoningEffort": "low" } },
            { "id": "deep", "settings": { "reasoningEffort": "high", "reasoningSummary": "auto" } }
          ]
        }
      }
    }
  }
}
```

之后 Agent 用 `"model": "openai/gpt-6.1-sol#deep"` 选中即可。变体 ID 写错不会静默忽略，会报「Variant unavailable」。更多变体用法见 [5.21 思考深度](./21-thinking-depth)。

::: warning temperature 不是每个模型都收
v2.5.1 内置的模型目录给每个模型标了是否支持 `temperature`。例如 `anthropic/claude-sonnet-5-5` 标的是不支持，硬塞进去多半换来 provider 报错。不确定时省略最稳妥。
:::

---

## 高级配置技巧

### 嵌套子目录 Agent

Agent 可以放在子目录中组织：

```text
.opencode/agents/
├── review/
│   ├── security.md       → ID: review/security
│   └── performance.md    → ID: review/performance
├── docs/
│   └── api.md            → ID: docs/api
└── translator.md         → ID: translator
```

v2.5.1 的推导规则（`config/plugin/agent.ts` 的 `decode()`）：

1. 扫描 `{agent,agents}/**/*.md`。`agent/` 和 `agents/` 两个目录名都认，推荐用复数的 `agents/`。
2. 取文件相对 `.opencode` 的路径，把开头的 `agent/` 或 `agents/` 去掉，再去掉 `.md`，剩下的就是 Agent ID。
3. frontmatter 里写了字符串 `name`，就用 `name` 覆盖上面推导出的 ID。

调用方式：

```text
@review/security 帮我审计这段代码
```

::: tip 💡 `name` 会带来一个合并问题
在 `opencode.json` 里用 `agents.<id>` 覆盖某个 Markdown Agent 时，`<id>` 必须和它的最终 ID 一致。你给 `review/security.md` 写了 `name: security`，那么 JSON 里就得写 `"agents": { "security": {...} }`，写 `review/security` 对不上。

推荐做法：嵌套目录的 Agent 不设 `name`，让 ID 带上路径，既好归类也不会撞名。
:::

### MCP 工具通配符控制

禁用某个 MCP server 的所有工具，只留一个需要确认：

```jsonc
{
  "agents": {
    "safe-agent": {
      "description": "只能读，不能改",
      "permissions": [
        { "action": "mymcp_*", "resource": "*", "effect": "deny" },
        { "action": "mymcp_postgres_query", "resource": "*", "effect": "ask" }
      ]
    }
  }
}
```

规则是「后匹配的赢」，所以宽的 `mymcp_*` 写在前面，窄的例外写在后面。

动作名的拼法：`<服务名>_<工具名>`，两段都只保留字母、数字、下划线和连字符，其余字符换成 `_`。所以服务叫 `mcp-atlassian` 时写 `mcp-atlassian_*`，叫 `my.mcp` 时写 `my_mcp_*`。通配符在动作名上同样有效。

权限规则的完整写法见 [5.2c Agent 权限与安全](./02c-agent-permissions)。

### steps 参数调优

```yaml
---
steps: 50  # 最大迭代步数，正整数
---
```

| 设置 | 行为 |
| --- | --- |
| 不设置 | 不限步数，直到模型自己停止 |
| 设置数值 | 到达上限的那一步禁用工具，强制用文字收尾 |

到上限时 OpenCode 会追加一段提示，要求模型说明「已达到最大步数」、总结已完成的工作和剩余任务。你新发一条消息，步数重新从 1 开始计。

**建议**：
- 简单任务：10-20 步
- 中等任务：30-50 步
- 复杂任务：50-100 步
- 不限制：适合需要彻底完成的任务

### color 自定义颜色

```yaml
---
color: "#FF5733"  # 6 位十六进制
---
```

在界面中区分不同 Agent，便于识别当前使用的是哪个。

v2.5.1 只接受 `#RRGGBB` 这种 6 位十六进制。v1 允许的主题色名（`primary`、`success` 等）现在会被忽略，不会导致整个 Agent 加载失败。

### hidden 隐藏 Agent

```yaml
---
hidden: true  # 从切换列表和 @ 菜单隐藏
---
```

适用场景：
- 内部工具 Agent，不需要用户直接调用
- 只被其他 Agent 当子代理调用时不想出现在 `@` 菜单里
- 系统级 Agent

v2.5.1 里 `hidden` 对所有 `mode` 都有效，内置的 `compaction`、`title`、`summary` 就是 `mode: primary` 加 `hidden: true`。它只管「看不看得见」，不管「能不能用」，要限制行为请用 `permissions`。

### disabled 禁用 Agent

```jsonc
{
  "agents": {
    "plan": { "disabled": true }
  }
}
```

设为 `true` 会把这个 Agent 从列表里移除，内置的也能禁。想在 v2.5.1 里干掉 Plan 模式，就是这么写。

### name 覆盖路径名

```yaml
---
name: my-custom-name  # 覆盖按路径推导的 ID
description: ...
---
```

`name` 只在 Markdown frontmatter 里有效。在 `opencode.json` 里 `agents` 的键名本身就是 ID，条目里再写 `name` 不起作用：旧的 `agent` 写法里会记一条「不支持」的诊断，原生 `agents` 里则被直接忽略。

---

## Agent 调试技巧

### 1. `opencode debug agents`：看运行时真正加载了哪些 Agent

```bash
opencode debug agents
```

它会先等插件加载完，再把当前目录可用的 Agent 按字母排序，以 JSON 输出。输出形如这样（示意）：

```json
[
  {
    "id": "build",
    "name": "Build",
    "request": { "settings": {}, "headers": {}, "body": {} },
    "description": "The default agent. Executes tools based on configured permissions.",
    "mode": "primary",
    "hidden": false,
    "permissions": ["... 省略 ..."]
  },
  {
    "id": "review/security",
    "name": "review/security",
    "request": { "settings": {}, "headers": {}, "body": {} },
    "system": "你是安全审计专家……",
    "mode": "subagent",
    "hidden": false,
    "permissions": ["... 省略 ..."]
  }
]
```

**你应该看到**：自己写的 Agent 出现在数组里，`mode`、`hidden`、`steps` 和你配置的一致。没出现，就说明文件没加载（见下面「看日志」）。

### 2. `opencode debug config`：看配置从哪来

```bash
opencode debug config
```

输出是一个 JSON 数组，每一项是一个配置来源，带 `type`、`path` 和 `info`。密钥、请求头之类的敏感值会被替换成 `***`，所以贴到 issue 里也比较安全。

常见用法：
- Agent 没生效：看它的定义到底落在哪个文件里，是不是被另一个来源覆盖了
- 权限不对：看顶层 `permissions` 和 `agents.<id>.permissions` 各自长什么样

配置来源的加载顺序见 [5.1a 配置基础](./01a-config-basics)。

### 3. 看日志：`opencode debug paths log`

```bash
# 打印日志目录
opencode debug paths log

# 你会看到类似
# /home/me/.local/share/opencode/log

# 目录里的文件是 opencode.log，跟着看
tail -f "$(opencode debug paths log)/opencode.log"
```

正式安装的版本写的是 `opencode.log`；从源码直接运行的构建（渠道为 `local`）写的是 `opencode-local.log`。

三个值得搜的关键词：

| 搜什么 | 说明 |
| --- | --- |
| `agent file skipped` | Markdown Agent 的 frontmatter 解析失败，整个文件被跳过 |
| `ignored unsupported agent fields` | 走 v2 原生解析的文件里混了旧字段，被忽略 |
| `configuration normalization diagnostic` | 配置规范化时的诊断，能看到哪个旧键被跳过 |

最后一种只有 `invalid` 和 `removed` 级别默认可见，`unsupported`、`conflict` 只记在 DEBUG 级别。要看的话，得让**服务端**带着 `OPENCODE_LOG_LEVEL=DEBUG` 启动，比如用 `opencode --standalone` 单独跑一个私有服务来复现。

### 4. 看实际对话

v2.5.1 的会话存在 SQLite 数据库里，不再是 v1 那种 `messages.json` 文件。用命令导出更方便：

```bash
# 列出当前项目的会话（最新的在前）
opencode session list --max-count 10

# 导出某个会话的完整消息，JSON 格式
opencode session export <session-id>

# 要发给别人看时，先脱敏
opencode session export <session-id> --sanitize
```

想确认数据库文件在哪：`opencode debug paths db`。

### 5. 简化测试

当 Agent 行为异常时：

1. 创建一个**最简版本**的 prompt
2. 逐步添加复杂性
3. 找到导致问题的部分

```markdown
<!-- 最简版本 -->
---
description: 测试 Agent
mode: subagent
---

你是测试助手。回答用户问题。
```

### 6. 用 steps 限制调试

设置较小的 `steps` 值，观察 Agent 的前几步行为：

```yaml
---
steps: 5  # 只执行 5 步就收尾
---
```

### 7. 验证模型能力

不同模型能力差异很大，Agent 表现不佳时先换个模型试试：

| 任务类型 | 选择思路 |
| --- | --- |
| 复杂推理、架构设计 | 选带高推理档位的旗舰模型，比如加 `#high` 变体 |
| 大量文件读写、常规编码 | 选速度快的中档模型 |
| 标题、摘要、简单问答 | 选小而快的模型 |

可用模型用 `opencode models` 查。注意主 Agent 的 `model` 只是偏好值：会话里已经手动选过模型的话，切换主 Agent 不会改掉它，需要用 `/models` 换。

---

## 扩展踩坑合集

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| Agent 不遵守指令 | prompt 太长或太模糊 | 精简核心规则，用结构化格式 |
| Agent 循环调用 subagent | 没有停止条件 | 设 `steps`，或用 `subagent` 权限只放行指定 Agent |
| Agent 级 `request.body` 里的 `temperature` 没效果 | v2.5.1 只保留、不发送 | 改写到 Provider、模型或变体的 `body`，再用 `#variant` 选中 |
| 写了 `temperature` 模型报错 | 模型本身不支持这个参数 | 去掉，或换支持的模型 |
| Markdown Agent 整个没加载 | frontmatter 解析失败 | 日志里搜 `agent file skipped`，修 YAML |
| `permissions` 生效但 `temperature` 被丢 | 含 v2 专属键，旧字段被忽略 | 只用 v2 字段；日志里搜 `ignored unsupported agent fields` |
| 嵌套目录 Agent 找不到 | ID 是相对 `.opencode` 的路径，或被 `name` 覆盖 | 用 `/` 分隔，如 `review/security`；用 `opencode debug agents` 核对 ID |
| MCP 工具权限无效 | 动作名拼错 | 格式是 `<服务名>_<工具名>`，`.` 变 `_`，`-` 保留 |
| `description` 没效果 | 内容太泛 | 写清**何时**用这个 Agent |
| 自动选错 Agent | 多个 Agent 的描述太像 | 让每个描述各有明确分工 |
| 设了 `hidden: true` 仍显示 | 定义没加载，或改完没重载 | `opencode reload` 后用 `opencode debug agents` 看 `hidden` 字段 |
| 达到 `steps` 上限但任务没完成 | 限制太小 | 调大 `steps` 或优化 prompt；新发消息会重新计数 |
| JSON 里的旧字段「好像还有效」 | v2.5.1 仍自动迁移 | 尽早改成 `agents`、`system` 等原生写法 |

---

## 高级用例示例

### 自动化代码审查机器人

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "pr-reviewer": {
      "description": "PR 审查机器人，自动审查代码变更，只读",
      "mode": "primary",
      "model": "anthropic/claude-sonnet-5-5#high",
      "steps": 100,
      "system": "{file:./prompts/pr-reviewer.md}",
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "git log *", "effect": "allow" },
        { "action": "shell", "resource": "git diff *", "effect": "allow" },
        { "action": "shell", "resource": "git show *", "effect": "allow" },
        { "action": "shell", "resource": "npm test", "effect": "allow" },
        { "action": "subagent", "resource": "*", "effect": "deny" },
        { "action": "subagent", "resource": "security-auditor", "effect": "allow" },
        { "action": "subagent", "resource": "performance-checker", "effect": "allow" },
        { "action": "subagent", "resource": "style-checker", "effect": "allow" }
      ]
    }
  }
}
```

两个细节：

- `system` 里的 `{file:./prompts/pr-reviewer.md}` 会把文件内容当纯文本替换进来，路径相对于配置文件所在目录。引用的文件里不要再写 frontmatter。
- 这个 Agent 自己不能改文件，只能跑四条指定的命令，派子代理也只放行三个。想放宽就往后追加规则，别删掉前面的 `deny`。

### 多模型协作

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "planner": {
      "description": "规划者：分析需求，制定计划",
      "mode": "primary",
      "model": "anthropic/claude-sonnet-5-5#high",
      "steps": 20
    },
    "executor": {
      "description": "执行者：实现具体代码",
      "mode": "primary",
      "model": "anthropic/claude-sonnet-5-5",
      "steps": 100
    },
    "reviewer": {
      "description": "审查者：检查代码质量，只读不改",
      "mode": "subagent",
      "model": "anthropic/claude-haiku-4-5",
      "permissions": [{ "action": "edit", "resource": "*", "effect": "deny" }]
    }
  }
}
```

使用方式：

1. 用 <kbd>Shift</kbd>+<kbd>Tab</kbd> 或 `/agents` 切到 `planner`，制定计划
2. 再切到 `executor`，执行实现
3. 输入 `@reviewer` 让它审查

第 3 步能成立，是因为 `@` 菜单只列 `mode` 不是 `primary` 且没被 `hidden` 的 Agent，`reviewer` 正好符合。三个 Agent 各管一段，出问题时也好定位是谁的锅。

---

## 本章小结

你学会了：

1. **ACI 设计原则**：给模型空间、用自然格式、把描述写成好文档
2. **Prompt 工程**：结构化、自我检查；`system` 会替换内置提示词
3. **请求参数**：Agent 级 `request` 只保留不发送，真正生效的是 Provider、模型和变体
4. **高级配置**：嵌套目录命名、MCP 通配符、`steps`、`hidden`、`disabled`
5. **调试技巧**：`debug agents`、`debug config`、日志、会话导出

---

## 延伸阅读

- [Anthropic: Building Effective Agents](https://www.anthropic.com/engineering/building-effective-agents)
- [OpenCode 官方文档：Agents](https://opencode.ai/docs/agents)
- [OpenCode 官方文档：Models（变体与请求参数）](https://opencode.ai/docs/models)
- 站内：[CLI 命令参考](../appendix/cli)、[调试与诊断](./22-debugging)

---

## Agent 系统学习完成

恭喜！你已经完成了 Agent 系统的全部学习：

| 章节 | 内容 |
| --- | --- |
| [5.2a 快速入门](./02a-agent-quickstart) | 创建第一个 Agent |
| [5.2b 设计模式](./02b-agent-patterns) | 五种 Workflow 模式 |
| [5.2c 权限与安全](./02c-agent-permissions) | 精确控制权限 |
| **5.2d 高级技巧**（本章） | ACI、请求参数、调试 |

---

## 下一课预告

> Agent 可以调用 Skill 来获取专业知识。下一课我们学习 Skill 系统。

**下一课**：[5.3 Skill](./03a-skills-basics)

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| Agent 配置字段 Schema（`model`、`request`、`system`、`steps`、`disabled`、`permissions`）与 `color` 正则 | [`packages/schema/src/config/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/agent.ts#L9-L26) | 9-26 |
| 模型选择写法：`"provider/model#variant"` 与 `{ providerID, model, variant }` | [`packages/schema/src/config/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/model.ts#L12-L39) | 12-39 |
| `request` 的 `headers` / `body` 结构 | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L20-L37) | 20-37 |
| 模型配置的 `settings` / `headers` / `body` 与 `variants` 数组 | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L75-L111) | 75-111 |
| Markdown Agent 发现目录与 v1/v2 分流键 `nativeKeys` | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L22-L34) | 22-34 |
| Agent 字段合并、`request` 写入 Agent 定义、权限规则追加 | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L63-L107) | 63-107 |
| `disabled` 移除 Agent | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L77-L80) | 77-80 |
| 嵌套目录 ID 推导、`name` 覆盖、旧字段忽略警告 | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L147-L195) | 147-195 |
| 顶层 `agent` 迁移为 `agents`，`name` 字段诊断 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L134-L179) / [`normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L669-L676) | 134-179, 669-676 |
| 旧字段迁移：`prompt` 变 `system`、`disable` 变 `disabled`、`temperature`/`top_p`/`options` 进 `request.body` | [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L28-L63) | 28-63 |
| `{env:VAR}` 与 `{file:path}` 文本替换 | [`packages/core/src/config/variable.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/variable.ts#L27-L96) | 27-96 |
| Provider、模型、变体的 `settings` / `headers` / `body` 叠加 | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/provider.ts#L195-L290) | 195-290 |
| `mergeOverlay` 深合并与 `mergeHeaders` | [`packages/core/src/aisdk-native.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/aisdk-native.ts#L28-L66) | 28-66 |
| 变体叠加、未知变体报错、`headers` / `body` 传给 provider 包 | [`packages/core/src/model-resolver.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model-resolver.ts#L163-L191) / [`model-resolver.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model-resolver.ts#L328-L349) | 163-191, 328-349 |
| `http.body` 合并进请求 JSON | [`packages/ai/src/route/transport/http.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/route/transport/http.ts#L19-L27) | 19-27 |
| 内置推理变体的生成规则 | [`packages/core/src/variant.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/variant.ts#L30-L68) | 30-68 |
| `textVerbosity` 读取模型或变体的 `settings` | [`packages/core/src/plugin/verbosity.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/verbosity.ts#L30-L37) | 30-37 |
| `system` 与默认系统提示词二选一 | [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/model-request.ts#L113-L142) | 113-142 |
| 会话请求组装（未读取 Agent 的 `request`） | [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/model-request.ts#L492-L534) | 492-534 |
| `steps` 计数起点与到达上限的处理 | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/llm.ts#L307-L329) / [`llm.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/llm.ts#L95-L95) | 307-329, 95 |
| 到达步数上限时追加的提示词 | [`packages/core/src/session/runner/max-steps.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/max-steps.ts#L1-L16) | 1-16 |
| 可选 Agent 判定（`mode` 与 `hidden`） | [`packages/core/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/agent.ts#L53-L64) | 53-64 |
| `@` 菜单只列非 primary 且未隐藏的 Agent | [`packages/tui/src/component/prompt/autocomplete.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/autocomplete.tsx#L416-L434) | 416-434 |
| 内置隐藏 Agent `compaction`、`title`、`summary` | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/agent.ts#L96-L116) | 96-116 |
| MCP 工具的权限动作名 `<服务名>_<工具名>` 与调用前的权限校验 | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L28-L30) / [`tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L103-L111) / [`tool/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/runtime.ts#L377-L382) | 28-30, 103-111 / 377-382 |
| 动作名支持通配符匹配 | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission/policy.ts#L64-L67) | 64-67 |
| `subagent` 工具可调用清单的过滤条件 | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/subagent.ts#L217-L224) | 217-224 |
| `opencode debug agents` 实现 | [`packages/cli/src/commands/handlers/debug/agents.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/agents.ts#L10-L25) | 10-25 |
| `opencode debug config` 实现与敏感值脱敏 | [`packages/cli/src/commands/handlers/debug/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/config.ts#L10-L18) / [`debug/redact.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/redact.ts#L1-L20) | 10-18 / 1-20 |
| `opencode debug paths` 命令定义与实现 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L165-L186) / [`debug/paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) | 165-186 / 8-23 |
| 日志目录与 `opencode.log` 文件名 | [`packages/util/src/global.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/global.ts#L15-L27) / [`observability/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability/logging.ts#L59-L62) | 15-27 / 59-62 |
| 配置规范化诊断日志及级别 | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L162-L195) | 162-195 |
| `opencode session list` / `export` 命令定义与实现 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L472-L521) / [`session/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/list.ts#L10-L47) / [`session/export.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/export.ts#L69-L74) | 472-521 / 10-47 / 69-74 |
| TUI 斜杠命令 `/models`、`/agents`，`Shift+Tab` 切换 Agent | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L931-L985) / [`config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L177-L179) | 931-985 / 177-179 |
| 官方文档（同 tag）：Agent `request` 的现状说明 | [`services/site/src/docs/content/agents.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/agents.mdx#L328-L350) | 328-350 |
| 官方文档（同 tag）：v1 到 v2 的 Agent 迁移与变体示例 | [`services/site/src/docs/content/migrate-v1.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/migrate-v1.mdx#L143-L203) | 143-203 |
| 官方文档（同 tag）：变体、Provider / 模型 `body` 选项 | [`services/site/src/docs/content/models.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/models.mdx#L81-L200) | 81-200 |

**关键常量**：
- `nativeKeys = ["permissions", "request", "system", "disabled"]`（`core/src/config/plugin/agent.ts`）：出现任意一个，Markdown Agent 就走 v2 原生解析
- `legacySources`（`core/src/config/plugin/agent.ts`）：`{agent,agents}/**/*.md`，以及强制为 `primary` 的 `{mode,modes}/*.md`
- `Color = /^#[0-9a-fA-F]{6}$/`（`schema/config/agent.ts`）：Agent 颜色只认 6 位十六进制
- `MAX_STEPS_PROMPT`（`core/src/session/runner/max-steps.ts`）：到达步数上限时追加的收尾提示

**关键函数**：
- `ConfigAgentPlugin` 的 `decode()`：推导 Agent ID，并决定走 v2 原生解析还是 v1 兼容迁移
- `ConfigMigrateV1.migrateAgent()`：把 v1 Agent 字段转成 v2 结构
- `Provider.mergeOverlay()`：Provider、模型、变体的 `settings` / `body` 深合并
- `ModelResolver.withVariant()`：把选中变体的叠加值并入模型，找不到变体时报错
- `McpTool.name()`：拼出 MCP 工具的权限动作名

</details>
