---
title: "全局提示词"
subtitle: "让 AI 记住你的工作习惯"
course: "OpenCode 中文实战课"
stage: "第二阶段"
lesson: "2.4"
duration: "14 分钟"
practice: "15 分钟"
level: "新手"
description: "学习 OpenCode v2.5.1 规则文件机制：用 AGENTS.md、CLAUDE.md、子目录就近发现和 opencode.json 的 instructions 让 AI 永久记住你的偏好，支持实时热加载。"
tags:
  - "规则"
  - "提示词"
  - "个性化"
  - "日常使用"
prerequisite:
  - "2.1 界面与操作"
---

# 全局提示词

> 💡 **一句话总结**：创建一个 `AGENTS.md` 规则文件，AI 每次对话都会自动遵守，不用反复说“用中文回复”。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/2-daily/04-global-rules-notes.mini.webp"
     alt="全局提示词学霸笔记"
     data-zoom-src="/images/2-daily/04-global-rules-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 让 AI 永久记住“用中文回复”和你的沟通习惯
- 设置你的编码规范（缩进、命名风格、测试要求等）
- 按全局、项目根、子目录和 `opencode.json` 分层管理规则
- 了解规则文件的实时热加载与环境变量开关，避免踩坑

---

## 你现在的困境

- 每次新对话都要重复“请用简体中文回复”
- AI 总是忘记你偏好的代码风格和工程约束
- 项目有特定规范，AI 改代码时经常走偏
- Monorepo 里前端和后端规范不同，很难一套规则管到底

---

## 什么时候用这一招

- 当你需要让 AI 长期遵守固定偏好、团队规范或项目禁区
- 而且不想每次开新对话都重新交代一遍

---

## 🎒 开始前的准备

> 确保你已经完成以下事项：

- [ ] 完成了 [2.1 界面与操作](./01-interface)
- [ ] 能正常在 OpenCode 里和 AI 对话

---

## 核心思路

### 什么是“规则文件”？

规则文件就是一个普通的 Markdown 文件（标准文件名是 **`AGENTS.md`**），里面写着你希望 AI 遵守的约定。OpenCode 会自动发现并把这些规则注入给模型。

**好处**：
- 不用每次对话重复交代
- 规则可以分模块写清楚，直接用 Markdown 标题和列表组织
- 项目里的 `AGENTS.md` 可以提交到 Git，全团队共享同一套 AI 规范

### 规则修改后是热加载的！

::: warning ⚡ 重要知识点
无论是修改 `AGENTS.md` / `CLAUDE.md` 本身，还是修改 `opencode.json` 里的 `instructions` 条目，保存后都会**自动热加载**，不需要重启 OpenCode，也不需要新建会话！
:::

OpenCode `v2.5.1` 内置了文件监听（100ms 防抖）和增量更新机制：

| 你做了什么 | 是否需要重启 / 开新会话 | 生效机制 |
| --- | --- | --- |
| 修改 `AGENTS.md` / `CLAUDE.md` 内容 | ❌ 不需要 | 文件监听自动重扫，下一条消息以增量 diff 通知模型 |
| 修改 `opencode.json` 的 `instructions` 列表 | ❌ 不需要 | 配置监听触发重配并重载，下一条消息自动生效 |
| 修改远程 URL 指向的在线规则内容 | ⚠️ 配置重载时才重新拉取 | 远程 URL 仅在配置加载或重载时抓取（单条超时 5 秒） |

::: details 🔍 为什么改了规则不会浪费 Token 缓存？
`v2.5.1` 通过 `InstructionState` 按内容哈希追踪规则变化。中途改规则时，OpenCode 不会直接篡改会话开头的系统提示词前缀（那样会击穿模型的 Prompt Cache），而是在下一轮发消息时只追加一条精简的增量 diff 通知（或新增/移除通知），既立刻生效又省钱。
:::

### 规则的四种来源与支持的文件名

OpenCode `v2.5.1` 支持从以下四个层面发现和加载规则：

| 来源 | 路径 / 写法 | 适用场景 |
| --- | --- | --- |
| **全局规则** | `~/.config/opencode/AGENTS.md`（或 `$OPENCODE_CONFIG_DIR/AGENTS.md`），缺失时回退 `~/.claude/CLAUDE.md` | 所有项目通用的个人偏好 |
| **项目规则（启动向上发现）** | 从当前目录逐级向上到项目根目录的 `AGENTS.md`（同目录无 `AGENTS.md` 时回退 `CLAUDE.md`） | 整个项目的公共规范与当前目录规范 |
| **子目录规则（读取时就近发现）** | AI 用 `read` 读取子目录文件时，自动向上扫描沿途子目录的 `AGENTS.md` / `CLAUDE.md` | Monorepo 里不同子包各自的专属规则 |
| **配置文件显式引用** | `opencode.json` 中的 `instructions` 数组（本地路径、Glob、HTTP/HTTPS URL） | 复用外部规范、Cursor 规则或团队在线文档 |

::: info 🤔 支持哪些文件名？`CLAUDE.md` 和 `AGENTS.md` 同时存在怎么办？
OpenCode `v2.5.1` 仅识别两个规则文件名：**`AGENTS.md`**（优先）和 **`CLAUDE.md`**（兼容 Claude Code）。旧版已废弃的 `CONTEXT.md` 在 `v2.5.1` 中不再支持。

**同目录回退规则（容易误解）**：
- 在同一个目录里，只要存在 `AGENTS.md`，OpenCode 就**不会**再读取该目录的 `CLAUDE.md`。
- 全局层级也一样：`~/.claude/CLAUDE.md` 只是 `~/.config/opencode/AGENTS.md` 不存在时的**替代方案**，不会和全局 `AGENTS.md` 同时加载。
:::

### 规则合并顺序

不同来源的规则会按以下顺序合并在一起，后加载的会**补充**（而非删除）前面的内容，同一文件路径自动去重：

```text
1. 全局规则（~/.config/opencode/AGENTS.md，缺失时回退 ~/.claude/CLAUDE.md）
2. 项目规则（从当前工作目录向上逐级到项目根目录，每级优先 AGENTS.md，缺失回退 CLAUDE.md）
3. opencode.json 中 instructions 字段显式指定的文件 / Glob / 远程 URL
4. 会话进行中：AI 读取某个子目录文件时，按需追加沿途子目录的 AGENTS.md / CLAUDE.md
```

::: tip 💡 规则文件有体积上限
单个规则文件超过 **512 KB** 会被 OpenCode 自动跳过，防止超大文件挤占对话上下文。规则越精炼，AI 遵守得越准。
:::

---

## 跟我做

<AdInArticle />

::: tip 💡 核心理念
**不用离开 OpenCode**！直接让 AI 帮你创建和修改规则文件，是最省事的做法。
:::

### 第 1 步：让 AI 帮你创建全局规则

**为什么**  
既然已经在用 OpenCode，直接把你的想法告诉它，让它替你建好目录和文件。

在 OpenCode 输入框里输入：

```text
帮我创建全局规则文件 ~/.config/opencode/AGENTS.md，内容是：

始终使用简体中文回复
```

**你应该看到**：AI 会调用文件工具检查目录、创建 `~/.config/opencode/AGENTS.md` 并写入规则。

::: details 📦 AI 会做什么？
AI 会自动完成：
1. 检查 `~/.config/opencode/` 目录是否存在，不存在则自动创建
2. 写入 `AGENTS.md`
3. 向你反馈写入路径和结果

如果你之前通过 `OPENCODE_CONFIG_DIR` 改过全局配置目录，就把路径换成 `$OPENCODE_CONFIG_DIR/AGENTS.md`。
:::

### 第 2 步：验证规则生效

**为什么**  
确认 OpenCode 已经读到并应用了你的规则。

不用重启、不用开新会话，直接在当前对话里输入 `hello`。

**你应该看到**：AI 用简体中文回复你。

::: tip 💡 规则立即生效
因为文件监听器会在保存后自动重扫，下一条消息就会带着新规则的增量更新发给模型。
:::

::: details 📦 验证技巧
你可以直接问 AI：“你现在遵守哪些规则文件？”或者查看会话里的规则加载提示，确认目标路径在列。
:::

### 第 3 步：完善你的全局规则

**为什么**  
一条规则能解决的痛点有限，把你最常重复的沟通风格、代码习惯和工作边界都写进去。

在 OpenCode 里继续说：

```text
帮我更新全局规则文件 ~/.config/opencode/AGENTS.md，改成：

## 语言和风格

- 始终使用简体中文回复
- 直接回答问题，不要客套话
- 代码注释也用中文

## 代码规范

- 使用 2 空格缩进
- 变量名用驼峰命名（camelCase）
- 函数名用动词开头（如 getUserById）

## 工作习惯

- 修改代码前先阅读相关文件
- 不确定时先问，不要猜测
- 每次只做最小必要的修改
```

**你应该看到**：AI 更新了 `~/.config/opencode/AGENTS.md`，并在接下来的对话里开始遵守这些约束。

### 第 4 步：（可选）创建项目规则与子目录规则

**为什么**  
技术栈、测试命令、目录规范因项目而异，写在项目里既不会污染别的项目，也能提交给团队成员共用。

在项目目录启动 OpenCode，然后说：

```text
帮我在项目根目录创建 AGENTS.md，内容是：

# 项目规则

## 技术栈
- 前端：React + TypeScript
- 后端：NestJS
- 数据库：PostgreSQL

## 常用命令
- 本地开发：pnpm dev
- 单测：pnpm test -- <file>
- 类型检查：pnpm typecheck

## 代码规范
- 遵循项目 ESLint 配置
- 组件文件用 PascalCase 命名
- API 路由用 kebab-case
```

如果你维护的是 Monorepo，还可以给特定子目录单独放一份 `AGENTS.md`（例如 `packages/web/AGENTS.md`）。当 AI 读取 `packages/web/` 下的代码时，OpenCode 会**自动就近发现并注入**这份子目录规则，不需要把所有子包的细节都堆到根目录。

**你应该看到**：在这个项目里，AI 同时遵守全局规则和项目规则；读到子目录文件时，还会自动加载子目录里的专属规则。

### 第 5 步：（可选）用 `/init` 自动生成或优化项目规则

**为什么**  
面对一个不熟悉的新项目或老仓库，自己手写规则容易漏掉关键命令和坑点，让 `/init` 先替你做一次体检最省力。

在 OpenCode 输入：

```text
/init
```

**你应该看到**：AI 会先读取项目里的 `README`、构建/测试/Lint/类型检查配置、CI 工作流和已有规则（包括 `AGENTS.md`、`CLAUDE.md`、`.cursor/rules/`、`.cursorrules`、`.github/copilot-instructions.md`），然后生成一份紧凑、高信号的 `AGENTS.md`（如果根目录已有 `AGENTS.md`，会在原有基础上就地精简与修正，而不是盲目重写）。

::: info 🤔 `/init` 会怎么写规则？
在 `v2.5.1` 中，`/init` 遵循“只写 AI 容易踩坑的高信号事实”原则：
- 优先记录精确的开发/单测/构建命令与执行顺序
- 记录多包边界、代码生成、环境依赖等非显而易见的约定
- 主动剔除泛泛而谈的编程常识和冗长目录树
- 只有在仓库里实在查不到重要约定（比如团队分支或发布规范）时，才会用 `question` 工具集中问你一次

如果你想给 `/init` 指定侧重点，还可以直接带参数，例如：`/init 重点整理前后端联调和测试命令`。
:::

---

## 实用规则示例与反模式

以下模板来自真实开发实践，可以按需裁剪后放进你的 `AGENTS.md`：

### 通用开发规则

```markdown
## 沟通风格

- 结论先行，直接输出代码或方案，省去“好的”“抱歉”“我明白了”等客套话
- 除非明确要求，否则不要重复贴大段修改总结

## 求真原则（禁止瞎猜）

- 不确定或信息不足时先查证源码/文档，再提问澄清
- 对环境、配置、源码和行为下结论必须有证据（命令输出或文件路径）
- 回答里把“已验证的事实”和“推测/假设”分开写
```

### 代码质量规则

```markdown
## 代码质量原则

- 优先保证可读性，做最小必要改动
- 禁止用 `eslint-disable` 或 `@ts-ignore` 掩盖错误
- 禁止使用 `any` 类型，必须给出明确类型定义
- 删除未使用的死代码，不要只注释掉

## 复用优先

- 写新逻辑前先搜项目里是否已有现成实现
- 优先复用已有组件和工具函数，不重复造轮子
```

### 工作流程与子代理规则

```markdown
## 执行规范

- 非平凡任务先列简要方案，再动手改代码
- 修改前先读取相关文件，修改后自行跑测试或构建验证

## 子代理调度策略

- 需要跨目录大范围调研或并行处理独立子任务时，优先调用 `subagent` 工具交给合适子代理（如 `explore`）
- 简单单文件定位直接用 `grep` / `glob` / `read`，避免过度派发增加延迟
```

::: tip 💡 工具名别写旧版
在 OpenCode `v2.5.1` 中，派发子代理的内置工具名是 **`subagent`**（旧版 v1 曾称 `Task`）。如果在规则里点名约束工具，记得使用 v2 的准确工具名（如 `subagent`、`shell`、`read`、`edit`），AI 才不会对不上号。
:::

### 反模式：哪些规则别往里塞？

| ❌ 低效写法（反模式） | ✓ 高效写法（推荐） | 原因 |
| --- | --- | --- |
| “请写出高质量、优雅、可维护的代码” | “单测放 `*.test.ts`，改完接口必须跑 `pnpm typecheck`” | 空泛口号 AI 无法验证，具体命令和标准才能落地 |
| 把整个目录树和 200 行业务介绍全贴进去 | 只写核心入口、非直观约定和容易踩坑的边界 | 规则太长会稀释注意力，甚至触发 512 KB 上限被跳过 |
| 在项目 `AGENTS.md` 里写“必须用中文回复” | 个人语言偏好放全局 `~/.config/opencode/AGENTS.md` | 团队仓库规则应只放项目共识，避免和同事习惯冲突 |
| 写死过时的命令或已废弃的旧工具名（如 `Task` / `bash`） | 对齐当前工程脚本与 v2 工具名（`subagent` / `shell`） | 过时指令会让 AI 反复试错 |

---

## 高级用法：`opencode.json` 引用与环境变量开关

### 用 `instructions` 引用多个外部规则

如果你的团队规范分散在多个文件，或者想复用其他工具的规则，可以在 `opencode.json` 里通过 `instructions` 数组统一引入：

```json
{
  "instructions": [
    "CONTRIBUTING.md",
    "docs/coding-standards.md",
    ".cursor/rules/*.md",
    "~/my-rules/common.md",
    "https://example.com/team-ai-rules.md"
  ]
}
```

**`v2.5.1` 支持的四种写法**：
- **相对路径**：如 `"docs/coding-standards.md"`（从当前工作目录向上查找到项目根目录；若禁用了项目发现，则相对全局配置目录查找）
- **绝对路径 / `~/` 路径**：如 `"~/my-rules/common.md"`（自动展开家目录）
- **Glob 模式**：如 `".cursor/rules/*.md"`、`"~/notes/**/*.md"`（支持目录通配）
- **远程 URL**：如 `"https://example.com/team-ai-rules.md"`（仅支持 `http://` 和 `https://`，配置加载时并行拉取，单条超时 5 秒；拉取失败会保留上次成功缓存或跳过该 URL，不会影响其他规则生效）

::: tip 💡 兼容其他工具的规则
如果你之前用过 Cursor，直接把 `".cursor/rules/*.md"` 加进 `instructions`，现有规范不用重写就能直接复用。
:::

### 常用环境变量开关

如果你在多人环境、CI 或特殊目录结构下需要精细控制规则加载，可以使用以下 `v2.5.1` 内置环境变量：

| 环境变量 | 作用 |
| --- | --- |
| `OPENCODE_CONFIG_DIR` | 指定自定义全局配置目录，全局规则随之变为 `$OPENCODE_CONFIG_DIR/AGENTS.md` |
| `OPENCODE_DISABLE_CLAUDE_CODE=1` | 全局禁用所有 Claude Code 兼容（同时关闭 `CLAUDE.md` 与 `.claude/` Skills 发现） |
| `OPENCODE_DISABLE_CLAUDE_CODE_PROMPT=1` | 仅关闭 `CLAUDE.md`（含 `~/.claude/CLAUDE.md`）规则兼容发现，保留 `.claude/` Skills |
| `OPENCODE_CONFIG_PROJECT_DISABLE=1` | 关闭项目级配置与项目级 `AGENTS.md` 自动发现（兼容旧别名 `OPENCODE_DISABLE_PROJECT_CONFIG=1`；全局 `opencode.json` 里显式配置的 `instructions` 依然生效） |

---

## 检查点 ✅

> 全部通过才能继续

- [ ] 让 AI 创建了 `~/.config/opencode/AGENTS.md`（或 `$OPENCODE_CONFIG_DIR/AGENTS.md`）
- [ ] 文件中至少写了一条可验证的规则（如简体中文回复）
- [ ] 在当前会话发下一条消息，确认规则已经热加载生效

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 全局规则没生效 | 路径写成了 `~/.opencode/AGENTS.md`，或设置了 `OPENCODE_CONFIG_DIR` | 确认默认路径是 `~/.config/opencode/AGENTS.md`；设了环境变量则放 `$OPENCODE_CONFIG_DIR/AGENTS.md` |
| `CLAUDE.md` 没被读取 | 同目录已存在 `AGENTS.md`，或开启了 `OPENCODE_DISABLE_CLAUDE_CODE(_PROMPT)=1` | 同目录 `AGENTS.md` 优先级更高会替代 `CLAUDE.md`；需要合并就把规则整合进 `AGENTS.md` |
| `CONTEXT.md` 不生效 | `v2.5.1` 已移除对旧版 `CONTEXT.md` 的自动发现 | 重命名为 `AGENTS.md`，或在 `opencode.json` 的 `instructions` 里显式引入 |
| 超长规则完全没生效 | 单个规则文件超过 512 KB 上限被跳过，或规则太啰嗦导致模型注意力分散 | 拆分并精简规则，只保留高信号约束 |
| 规则冲突 | 全局规则与项目规则口径相反 | 在项目根目录或子目录的 `AGENTS.md` 里写得更具体，明确覆盖通用约定 |
| 远程 URL 规则更新了但没生效 | 远程 URL 仅在配置加载或重载时抓取，不会像本地文件那样被实时监听 | 触发配置重载或重开会话；高频变动的规则建议放本地文件 |

---

## 本课小结

你学会了：

1. **直接让 AI 写规则**：在 OpenCode 里直接口述需求，让它创建和更新 `AGENTS.md`
2. **实时热加载**：修改 `AGENTS.md` 或 `opencode.json` 的 `instructions` 后，下一条消息增量生效，不用重启也不破坏缓存
3. **四层规则体系**：全局（`~/.config/opencode/AGENTS.md`）、项目向上发现、子目录读取时就近发现，以及 `opencode.json` 的 `instructions`
4. **同名优先级**：仅支持 `AGENTS.md`（优先）和 `CLAUDE.md`（同目录缺失时回退），不再支持 `CONTEXT.md`
5. **`/init` 与环境变量**：用 `/init` 快速提炼项目规范，必要时用 `OPENCODE_DISABLE_CLAUDE_CODE_PROMPT` 等变量精确控制兼容行为

---

## 想要更多？

- [3.3 项目初始化 /init](../3-workflow/03-init) - 深入了解 `/init` 的完整工作流
- [5.1b 配置进阶](../5-advanced/01b-config-advanced) - 更多 `opencode.json` 高级用法
- [附录/常见问题](../appendix/faq) - 更多规则与偏好相关答疑

---

## 下一课预告

> 下一课我们学习 **[2.5 环境管理](./05-env-management)**。
>
> 你会学到：
> - 如何查看可用模型列表
> - 统计你的 Token 消耗和账单
> - 管理你的身份凭证（登录/登出）

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 全局/项目/`instructions` 规则发现、监听、远程 URL 抓取与 `config.updated` 重载 | [`packages/core/src/config/plugin/instruction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/instruction.ts#L47-L248) | 47-248 |
| 支持的文件名（`AGENTS.md` / `CLAUDE.md`）与变更增量 diff 渲染 | [`packages/core/src/instruction-discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/instruction-discovery.ts#L127-L159) | 127-159 |
| 规则大小上限 `MAX_BYTES`（512 KB）、向上查找与子目录就近发现 | [`packages/core/src/session/instructions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/instructions.ts#L22-L113) | 22-113 |
| 读取文件时自动触发沿途子目录规则发现（`read` 工具） | [`packages/core/src/tool/plugin/read.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/read.ts#L159-L173) | 159-173 |
| 跨轮次哈希追踪与 Prompt Cache 友好增量注入（`InstructionState`） | [`packages/core/src/session/instruction-state.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/instruction-state.ts#L21-L87) | 21-87 |
| `opencode.json` 的 `instructions` 字段 Schema 定义 | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L102-L104) | 102-104 |
| `OPENCODE_CONFIG_DIR`、`OPENCODE_DISABLE_CLAUDE_CODE(_PROMPT)` 与项目配置禁用开关 | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L122-L140) | 122-140 |
| 内置 `/init` 命令注册与提示词模板 | [`packages/core/src/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command.ts#L29-L47) | 29-47 |

**关键常量与机制**：
- `SessionInstructions.MAX_BYTES = 512 * 1024`：单个规则文件上限 512 KB，超限跳过。
- `InstructionDiscovery.filenames()`：返回 `["AGENTS.md", "CLAUDE.md"]`（启用 Claude 兼容时）或 `["AGENTS.md"]`（禁用时），同目录只取第一个命中的文件。
- `ConfigInstructionPlugin`：同时监听候选规则文件（100ms 防抖）与 `config.updated` 事件，实现规则文件与 `opencode.json` `instructions` 双热加载；远程 URL 在 `reconfigure()` 中并行抓取（并发 4，单条超时 5 秒）。

</details>
