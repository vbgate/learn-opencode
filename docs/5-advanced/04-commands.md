---
title: "5.4 快捷命令"
subtitle: "自定义斜杠命令与提示词模板"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.4"
duration: "18 分钟"
practice: "15 分钟"
level: "进阶"
description: "掌握 OpenCode v2 自定义斜杠命令：用 .opencode/commands/*.md 或 opencode.json 的复数 commands 字段定义一键任务，熟练使用 $ARGUMENTS、$1/$2、Shell 输出注入、subagent 子会话与内置命令覆盖规则。"
tags:
  - "命令"
  - "快捷命令"
  - "commands"
  - "subagent"
prerequisite:
  - "5.2a Agent 快速入门"
---

# 5.4 快捷命令

> **一句话总结**：自定义斜杠命令，用 `/命令名` 一键触发带参数、Shell 输出、指定 Agent/模型甚至独立子会话的常用任务。本课对齐 OpenCode `v2.5.1` 源码。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/04-commands-notes.mini.webp" alt="快捷命令学霸笔记" data-zoom-src="/images/5-advanced/04-commands-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 用 Markdown 文件或 `opencode.json(c)` 的复数 `commands` 字段创建自定义斜杠命令
- 熟练使用 `$ARGUMENTS`、`$1`/`$2` 位置参数、无占位符自动追加、`` !`cmd` `` Shell 输出注入与调用时 `@file` 文件附件
- 配置 `agent`、`model`（含 `#variant` 推理变体）与 `subagent` 后台子会话
- 分清哪些 Core 服务端内置命令可以同名覆盖，哪些 TUI 本地命令不可覆盖

---

## 你现在的困境

- 代码审查、写 Commit 消息、跑测试分析这类高频操作，每次都要手打一大段提示词
- 从 v1 升级到 `v2.5.1` 后，不确定 JSON 里该写 `"command"` 还是 `"commands"`，也不确定 `subtask` 和 `subagent` 有什么区别
- 试着建了 `.opencode/commands/help.md` 想覆盖 `/help`，或者在模板里写了 `@src/main.ts`，却发现效果跟预期不一样

---

## 什么时候用这一招

- 当你需要：把团队或个人高频提示词固化成 `/命令名`，一键反复调用
- 而且不想：每次复制粘贴长提示词，或者让临时小任务把主对话上下文弄乱

---

## 命令文件位置与加载规则

OpenCode 服务端（`ConfigCommandPlugin`）会自动扫描各配置目录下的 `command/**/*.md` 和 `commands/**/*.md`（单复数目录都支持，且支持嵌套子目录、隐藏文件和符号链接；新项目推荐统一放在复数 `commands/` 下）：

| 位置 | 作用范围 | 优先级 | 说明 |
| --- | --- | --- | --- |
| `~/.config/opencode/{command,commands}/**/*.md` | 全局 | 低 | 所有项目共享（遵循 `$XDG_CONFIG_HOME`） |
| `.opencode/{command,commands}/**/*.md` | 当前项目及祖先目录 | 中 | 沿当前目录向上扫描，越靠近当前目录越优先 |
| `/etc/opencode/`（Linux）、`/Library/Application Support/opencode/`（macOS）、`C:\ProgramData\opencode\`（Windows）下的 `command/` 或 `commands/` | 系统托管 | 高 | 组织或机器级托管配置，优先级最高 |

::: tip 💡 热重载，改完即生效
OpenCode 会实时监听 `command/` 与 `commands/` 目录变更（100ms 防抖）。新建、修改、重命名或删除 `.md` 文件后无需重启，马上就能在 `/` 补全菜单里看到最新结果；必要时也可以在 TUI 输入 `/reload` 手动刷新。
:::

### 嵌套目录命名规则

命令名由文件相对于 `command/` 或 `commands/` 的路径决定，去掉前导目录名和末尾 `.md` 后缀，跨平台统一转为 `/` 分隔：

```text
.opencode/
└── commands/
    ├── review-file.md      → /review-file
    ├── git/
    │   ├── commit.md       → /git/commit
    │   └── changelog.md    → /git/changelog
    └── test/
        └── coverage.md     → /test/coverage
```

**同目录层覆盖规则**：在同一个配置目录内，`opencode.json(c)` 中的内联命令会先加载，该目录的 `command(s)/**/*.md` 后加载。因此如果两边定义了同名命令，以 Markdown 文件为准。

---

## 两种配置方式

### 方式一：Markdown 文件（推荐）

创建 `.opencode/commands/test.md`：

```markdown
---
description: "运行测试并分析失败用例"
agent: "build"
model: "anthropic/claude-sonnet-4-6#high"
---

运行完整的测试套件，总结失败的测试用例，并给出最小改动修复方案。
```

保存后在输入框直接输入 `/test` 即可调用。

### 方式二：JSON / JSONC 配置

在 `opencode.json` 或 `opencode.jsonc` 顶层使用**复数键名 `"commands"`**：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "commands": {
    // 键名就是斜杠命令名
    "test": {
      // JSON 配置中 template 为必填字段
      "template": "运行完整的测试套件，总结失败的测试用例，并给出最小改动修复方案。",
      "description": "运行测试并分析失败用例",
      "agent": "build",
      "model": "anthropic/claude-sonnet-4-6#high",
      "subagent": false
    }
  }
}
```

::: info 🔄 v1 配置兼容性提醒
OpenCode `v2.5.1` 仍自动兼容归一化旧版顶层单数 `"command"` 与旧字段 `"subtask"`，但新配置请统一写复数 **`"commands"`** 与 **`"subagent"`**。同一命令名同时出现在 `"command"` 和 `"commands"` 时，以 `"commands"` 为准；更多迁移差异见 [迁移指南](/appendix/migration)。
:::

> **怎么选**：多行长提示词优先用 Markdown 文件（好读好维护、不用转义换行符）；短小命令或需要集中分发给团队时适合写进 `opencode.jsonc`。

---

## 配置选项详解

`ConfigCommand.Info` Schema 定义了自定义命令的全部可用字段：

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `template` | `string` | 是（Markdown 正文即模板） | 发送给模型的提示词模板 |
| `description` | `string` | 否 | 显示在 `/` 补全菜单和命令列表中的简短说明 |
| `agent` | `string` | 否 | 指定执行该命令的 Agent ID（如 `plan`、`build` 或自定义 Agent） |
| `model` | `string` 或对象 | 否 | 覆盖模型及推理变体，支持 `"provider/model"`、`"provider/model#variant"` 或 `{ providerID, model, variant? }` |
| `subagent` | `boolean` | 否 | **v2 推荐**。控制是否派生独立子 Agent 会话运行，不污染主上下文 |
| `subtask` | `boolean` | 否 | `subagent` 的**已废弃兼容别名**；两者同时出现时 `subagent` 优先生效 |

### `agent` 与 `model` 的交互规则

- **内联运行（不派生子会话）**：如果配置了 `agent`，OpenCode 会先把当前会话切换到该 Agent；如果配置了 `model`（或所选 `agent` 自带默认 `model`），会同步切换当前会话模型，然后把展开后的模板作为提示词发进当前会话。
- **子会话运行**：主会话的当前 Agent、模型和消息上下文都**保持不变**，只把 `agent` 和 `model`（未填时回退到所选 `agent` 模型，再回退到父会话模型）应用到新创建的子会话上。
- **Markdown 旧 `variant` 兼容**：在 `.md` Frontmatter 里若沿用了旧写法 `model: anthropic/claude-sonnet-4-6` 搭配独立 `variant: high`，解析器会自动拼接为 `anthropic/claude-sonnet-4-6#high`；如果 `model` 里已经带了 `#variant`，则以内嵌值为准。

### `subagent` 三种取值的精确行为

| 配置写法 | 实际执行方式 |
| --- | --- |
| `subagent: true` | **强制后台子会话**：即使 `agent` 是 `primary` 模式（如 `build`），也派生独立子会话运行；完成后把结果回传主会话，不污染主上下文 |
| `subagent: false` | **强制当前会话内联运行**：即使所选 `agent` 的 `mode` 为 `subagent`（或旧配置里写了 `subtask: true`），也留在当前会话执行 |
| 省略（未设置） | **跟随 Agent 模式**：所选 `agent` 的 `mode` 为 `"subagent"` 时派生子会话，否则在当前会话内联运行 |

---

<AdInArticle />

## 提示词模板语法

自定义命令执行时，服务端 `evaluateTemplate()` 会依次完成**参数替换**与 **Shell 命令求值**两步处理。

### 1. `$ARGUMENTS`：全部原始参数

把命令名后面的完整文本原样填入模板：

```markdown
---
description: "创建 React 组件"
---

创建一个名为 $ARGUMENTS 的 React 组件，包含 TypeScript 类型定义和基础单元测试。
```

输入 `/component Button --with-stories` 时，`$ARGUMENTS` 会被替换为 `Button --with-stories`。

### 2. `$1`、`$2`、`$3`...：位置参数

按空白拆分输入参数，支持用单引号或双引号包裹带空格的参数（也会把 `[Image N]` 图片占位符当作完整单个参数）：

```markdown
---
description: "在指定目录生成代码文件"
---

在目录 $2 中创建名为 $1 的文件，需求说明：$3
```

调用方式：

```text
/create-file auth.ts src/middleware "JWT 校验中间件，支持白名单路由"
```

替换结果：

- `$1` → `auth.ts`
- `$2` → `src/middleware`
- `$3` → `JWT 校验中间件，支持白名单路由`

::: warning ⚠️ 末位占位符会自动吸收剩余参数
模板中**序号最大的占位符**会拼接接收该位置及之后的所有剩余参数。例如模板只写了 `$1` 和 `$2`，输入 `/cmd alpha beta gamma` 时：
- `$1` → `alpha`
- `$2` → `beta gamma`

超出实际参数个数的位置占位符（例如只传了 1 个参数却写了 `$2`）会被替换为空字符串。
:::

### 3. 无占位符自动追加

如果你的模板正文里既没有 `$ARGUMENTS`，也没有 `$1`、`$2` 等位置占位符，但调用命令时后面跟了额外文字，OpenCode 不会丢弃你的输入，而是自动在模板末尾空一行追加它：

```markdown
---
description: "解释代码逻辑"
---

请用通俗中文逐步解释下面内容的核心逻辑和边界条件。
```

调用 `/explain 这个正则为什么能匹配带引号的参数` 时，最终发给模型的提示词就是模板正文加上空行后的补充说明。

### 4. `` !`command` ``：嵌入 Shell 命令输出

用反引号配合感叹号（`` !`命令` ``），可以在发送给模型前先执行本机 Shell 命令，并把合并后的 stdout 与 stderr 输出直接插进模板：

```markdown
---
description: "审查最近 10 次提交"
---

最近的 Git 提交记录：
!`git log --oneline -10`

请梳理这些提交的改动脉络，指出潜在回归风险。
```

**执行规则**：

- 执行目录为当前会话的工作目录，使用配置文件解析出的 Shell（详见 [5.1a 配置基础](/5-advanced/01a-config-basics)）。
- 一条模板里有多个 `` !`...` `` 时，默认最多并发执行 2 条，按模板顺序回填输出。
- 参数替换（`$ARGUMENTS` / `$1`）发生在 Shell 执行之前；如果 Shell 命令进程启动失败，整个快捷命令会报错中断。

### 5. `@file` 文件引用（v2.5.1 关键变化）

::: warning ⚠️ 不要在模板正文里静态写 `@path` 或 `@$1`
在 OpenCode `v2.5.1` 中，服务端命令模板解析器 `evaluateTemplate()` **只处理 `$ARGUMENTS`、`$N` 和 `` !`command` ``**，不再自动把模板正文里静态写死的 `@src/foo.ts` 展开成文件附件。
:::

正确附带文件的两种方式：

1. **调用命令时在输入框用 `@` 补全附加文件（推荐）**：
   在 TUI 或 Desktop 输入框输入 `/review-file @src/components/Button.tsx` 并选中补全项。客户端会把该文件作为附件（`files`）连同斜杠命令一起提交给服务端，服务端直接把文件内容（支持文本、图片、PDF 及目录列表，单附件上限 20 MiB）一并送给模型。
2. **模板里直接写路径或传路径参数，让 Agent 调 `read` 工具读**：
   如果命令要固定检查某个路径（或接收纯文本路径参数 `$1`），直接写清晰的文件路径指引即可，例如：

```markdown
---
description: "审查指定路径的组件代码"
agent: "plan"
---

请先读取 $1（如果我已通过 @ 附加文件，则直接基于附件内容），检查以下问题：
1. 边界条件与空值处理
2. 性能隐患与重复渲染
3. 命名规范与可维护性
```

---

## 完整实战示例

### 示例一：文件代码审查（`.opencode/commands/review-file.md`）

```markdown
---
description: "审查指定文件的代码质量与边界条件"
agent: "plan"
---

请仔细审查目标代码（优先查看随消息附带的文件；若仅提供路径 `$ARGUMENTS`，请先使用 `read` 工具读取）：

重点关注：
1. 潜在 Bug 与边界条件
2. 并发、错误处理与安全隐患
3. 性能问题与可维护性建议
```

调用方式（两种都行）：

```text
/review-file @src/auth/callback.ts
/review-file src/auth/callback.ts 重点看超时和重试逻辑
```

### 示例二：智能 Commit 消息（`.opencode/commands/git/commit.md`）

演示嵌套目录命令名 `/git/commit` 搭配 Shell 输出注入：

```markdown
---
description: "根据暂存区变更生成 Commit 消息"
---

请根据以下暂存区变更生成 1 条简洁的 Commit 消息：

!`git diff --staged`

要求：
- 遵循 Conventional Commits 规范（feat / fix / refactor / docs / chore）
- 标题控制在 50 字符以内
- 正文简要说明"为什么这样改"，而不是逐行复述代码
```

调用方式：`/git/commit`

### 示例三：不污染主上下文的后台翻译（`.opencode/commands/translate.md`）

演示 v2 推荐的 `subagent: true`：

```markdown
---
description: "在独立子会话中将技术文本译为自然中文"
subagent: true
---

请将以下技术文档翻译为自然、准确的中文，保留代码标识符与专业术语原文：

$ARGUMENTS
```

调用方式：`/translate Streaming tool calls over stdio using newline-delimited JSON`

执行时会自动派生后台子会话，既不切换当前会话的 Agent/模型，也不会把翻译过程留在主对话历史里。

---

## 覆盖内置命令：哪些能改，哪些不能改

OpenCode `v2.5.1` 的斜杠命令明确分成**两层**，能否用自定义命令同名覆盖取决于它注册在哪一层：

### 1. 可以同名覆盖：Core 服务端内置命令（4 个）与 MCP Prompt

因为 `ConfigCommandPlugin` 位于内部插件加载的 `post` 阶段（晚于 `pre` 阶段的内置命令插件），你创建的同名自定义命令可以覆盖以下服务端命令：

| 内置命令 | 默认功能 | 相关教程 |
| --- | --- | --- |
| `/init` | 分析仓库配置与入口代码，创建或更新 `AGENTS.md` | [3.3 项目初始化](/3-workflow/03-init) |
| `/review` | 审查未提交变更，或指定的 commit / 分支 / PR | [斜杠命令速查表](/appendix/commands) |
| `/goal` | 目标驱动循环模式，持续推进直到 Reviewer 验收通过 | [3.4 目标驱动](/3-workflow/04-goal-mode) |
| `/automation` | 创建、列出、暂停、恢复或删除定时 / Cron / MCP 事件自动化任务 | [3.5 自动化任务](/3-workflow/05-automations) |
| `/<server>:<prompt>` | 已连接 MCP 服务器暴露的动态 Prompt 命令 | [5.7a MCP 基础](/5-advanced/07a-mcp-basics) |

### 2. 不可覆盖：TUI 本地客户端命令

像 `/new`、`/clear`、`/sessions`、`/models`、`/variants`、`/agents`、`/themes`、`/settings`、`/compact`、`/undo`、`/redo`、`/export`、`/btw`、`/diff`、`/help`、`/exit` 等 **39 个 TUI 本地命令**在客户端提交前就被本地拦截执行，**无法**通过 `.opencode/commands/help.md` 这类自定义命令覆盖。

> **v1 变更提醒**：旧版中的 `/details`、`/share`、`/unshare`、`/summarize` 在 `v2.5.1` 均已移除；完整的 43 个内置斜杠命令清单（含别名、快捷键与跨端差异）请直接查阅 [斜杠命令速查表](/appendix/commands)。其中 `/undo` 与 `/redo` 在 Git 仓库中会同步通过快照回滚或恢复文件改动，若主配置设置了 `"snapshots": false`（v2 复数键名），则只回退会话消息而不还原文件。

### 覆盖示例：定制团队专属的 `/review`

创建 `.opencode/commands/review.md` 来替换默认的 `/review` 提示词：

```markdown
---
description: "按团队规范审查当前变更"
agent: "plan"
---

请检查当前未提交的 Git 变更：

!`git status --short`
!`git diff`

按团队 Code Review 清单逐条核对：
1. 是否有未处理的异步错误或边界空值
2. 接口改动是否同步更新了类型定义与测试
3. 是否引入了硬编码密钥或调试日志

如果有额外重点，请优先关注：$ARGUMENTS
```

保存后运行 `/review` 就会使用团队自定义版本，项目级覆盖全局级，删除该文件后立即恢复内置 `/review`。

---

## 踩坑提醒

| 现象 | 原因 | 解决方法 |
| --- | --- | --- |
| `/` 补全里看不到新命令 | 文件没放在 `command/` 或 `commands/` 下，或 Frontmatter YAML 语法报错被跳过 | 确认路径是 `.opencode/commands/xxx.md`；含冒号的值**整体**用引号包裹（`description: "Deploy: step by step"`），但不要写成以引号开头再接裸文本（如 `argument-hint: "<task>" [--session]`，整个文件会被静默跳过，详见[故障排除第 10 节](../appendix/troubleshoot#frontmatter-leading-quote-skipped)）；日志里搜 `command file skipped` 可定位，保存后会自动热重载 |
| 自定义 `/help`、`/new` 不生效 | TUI 本地命令优先级高于服务端自定义命令，不可覆盖 | 换一个不冲突的名字（如 `/project-help`）；仅 `/init`、`/review`、`/goal`、`/automation` 与 MCP Prompt 可覆盖 |
| 模板里的 `@src/a.ts` 没自动读文件 | `v2.5.1` 模板解析器不解析静态 `@path` | 调用时在输入框用 `@` 补全附加文件，或在模板里让 Agent 调 `read` 读取 `$1` |
| `$2` 把后面好几个词都吸进去了 | 模板里序号最大的占位符默认吸收剩余全部参数 | 需要精确切分时再补 `$3`，或者改用 `$ARGUMENTS` 整体传入 |
| JSON 配置校验报错 | 缺少必填字段 `template`，或沿用了错误结构 | 确认顶层用 `"commands"`，每条命令必须包含字符串字段 `"template"` |
| `subagent` 没起子会话或意外起了子会话 | 未注意 `subagent` 与目标 Agent `mode` 的组合规则 | 明确写 `subagent: true`（强制子会话）或 `subagent: false`（强制当前会话，并覆盖旧 `subtask`） |
| `` !`cmd` `` 执行报错 | 命令不在 PATH 或在当前工作目录执行失败 | 先在项目根目录终端手动跑通该命令，再写入模板 |

---

## 相关资源

- [斜杠命令速查表](/appendix/commands) - OpenCode v2.5.1 全部 43 个内置命令、别名与跨端差异
- [5.1a 配置基础](/5-advanced/01a-config-basics) - 9 层配置优先级、JSONC 写法与热重载机制
- [5.2a Agent 快速入门](/5-advanced/02a-agent-quickstart) - 创建可搭配快捷命令使用的专属 Agent
- [迁移指南](/appendix/migration) - 从 v1 `command`/`subtask` 迁移到 v2 `commands`/`subagent`

---

## 本课小结

你学会了：

1. 在 `.opencode/commands/**/*.md`（支持单复数目录和嵌套路径）或 `opencode.jsonc` 顶层 `"commands"` 中定义快捷命令，并享受保存即热重载
2. 用 `description`、`agent`、`model`（支持 `#variant`）和 `subagent` 控制命令的执行角色、模型与上下文隔离
3. 用 `$ARGUMENTS`、`$1`/`$2`、无占位符自动追加、`` !`cmd` `` Shell 输出注入和调用时 `@file` 附件构造高复用模板
4. 区分可覆盖的 Core 服务端内置命令（`/init`、`/review`、`/goal`、`/automation`、MCP Prompt）与不可覆盖的 TUI 本地命令

---

## 下一课预告

> 下一课我们学习 **[5.5 权限管控](./05-permissions)**，用 v2 原生 `permissions` 规则数组和 `policies` 托管策略给 AI 划清安全边界。

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 顶层配置 Schema 的复数 `commands` 定义 | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L99-L101) | 99-101 |
| `ConfigCommand.Info` 全部字段（`template`、`description`、`agent`、`model`、`subagent`、废弃别名 `subtask`） | [`packages/schema/src/config/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/command.ts#L7-L14) | 7-14 |
| `model` 字段格式（`provider/model#variant` 与结构化对象） | [`packages/schema/src/config/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/model.ts#L12-L39) | 12-39 |
| 自定义命令加载、目录扫描 `{command,commands}/**/*.md`、子会话派生与 `evaluateTemplate()` 模板求值 | [`packages/core/src/config/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/command.ts#L24-L224) | 24-224 |
| 命令目录变更监听与 100ms 防抖热重载 | [`packages/core/src/config/plugin/entry-observer.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/entry-observer.ts#L37-L83) | 37-83 |
| Markdown Frontmatter 解析与旧 `variant` 拼接（`joinLegacyVariant`） | [`packages/core/src/config/markdown.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/markdown.ts#L4-L30) | 4-30 |
| 旧版 `command` 键归一化合并到 `commands` 与 v1 `subtask` 迁移 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L119-L132) / [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L65-L73) | 119-132, 65-73 |
| 全局、项目向上扫描与系统托管目录发现及合并顺序 | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/discovery.ts#L28-L39) / [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L303-L427) | 28-39, 303-427 |
| 服务端命令注册表与 `parseArguments()` 带引号参数解析 | [`packages/core/src/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/command.ts#L53-L110) | 53-110 |
| 会话命令调用入口与 `@file` 附件随提示词物化 | [`packages/core/src/session/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/command.ts#L11-L38) / [`packages/core/src/session/prompt.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/prompt.ts#L34-L91) | 11-38, 34-91 |
| Core 内置 `/init`、`/review`、`/goal`、`/automation` 与 MCP Prompt 注册 | [`packages/core/src/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command.ts#L29-L97) / [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal.ts#L351-L375) / [`packages/core/src/tool/plugin/automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/automation.ts#L164-L179) | 29-97, 351-375, 164-179 |
| 内部插件 `pre`/`post` 阶段顺序（`ConfigCommandPlugin` 可覆盖 Core 内置命令） | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/internal.ts#L214-L289) | 214-289 |
| TUI 本地命令优先拦截与带附件提交服务端命令 | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1301-L1319) / [`#L1491-L1508`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1491-L1508) | 1301-1319, 1491-1508 |
| `/undo` 与 `/redo` 会话快照回滚与恢复实现 | [`packages/core/src/session/revert.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/revert.ts#L22-L84) | 22-84 |

**关键函数与常量**：
- `sourceDirectories = ["command", "commands"]`：单复数命令目录扫描与监听清单
- `evaluateTemplate()`：依次执行 `$ARGUMENTS`/`$N` 末位聚合替换、无占位符自动追加与 `` !`cmd` ``（最大并发 2）Shell 输出注入
- `Command.parseArguments()`：按空白拆参并保留引号内容与 `[Image N]` 占位符
- `ConfigMarkdown.joinLegacyVariant()`：自动合并 Markdown Frontmatter 中旧的独立 `variant` 字段到 `model`

</details>
