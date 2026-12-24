---
title: "OpenCode 自动化脚本与定时任务：自定义命令与 /automation 实战"
subtitle: "解放重复劳动"
course: "OpenCode 中文实战课"
stage: "第四阶段"
lesson: "C4"
duration: "20 分钟"
practice: "25 分钟"
level: "进阶"
description: "用 OpenCode 编写可测试的办公自动化脚本、自定义命令与原生 /automation 定时任务，结合 opencode run 与 MCP 自动完成重复办公流程。"
tags:
  - 自动化
  - 脚本
  - 定时任务
prerequisite:
  - C1 文件整理
---

# C4 自动化脚本

> 💡 **一句话总结**：把重复流程写成"命令 + 脚本 + 定时自动化"，一键复用、定时自跑。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/4-scenarios/office-automation-notes.mini.webp"
     alt="C4 自动化脚本学霸笔记"
     data-zoom-src="/images/4-scenarios/office-automation-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 识别可自动化的重复任务
- 把任务固化为可复用的"自定义命令"
- 让 AI 帮你生成并迭代可测试的脚本
- 用 `opencode run` 或内置自动化（Automation）让任务定时运行

---

## 你现在的困境

- 每天都在做重复的工作，浪费时间
- 想写脚本自动化，但不会编程
- 想"一键执行"，但每次都要重新描述需求

---

## 什么时候用这一招

- 当你需要：让电脑自动完成重复任务
- 而且不想：每天手动做同样的事情

---

## 🎒 开始前的准备

> 确保你已经完成以下事项：

- [ ] 完成了 [C1 文件整理](./office-files)
- [ ] 有一个想自动化的重复任务

---

## 核心思路

### 识别自动化机会

| 特征 | 示例 |
| --- | --- |
| 重复执行 | 每天整理发票文件 |
| 规则明确 | 按月份归档 |
| 耗时但简单 | 批量重命名 |
| 容易出错 | 手工复制/粘贴、漏步骤 |

### 自动化层次

```
手动操作 → 一键命令 → 脚本化 → 原生定时自动化 / CLI 调度
```

### 可用工具/功能（OpenCode v2.5.1）

| 工具/功能 | 用途 | 关键说明 |
| --- | --- | --- |
| 自定义命令（`commands`） | 把提示词模板固化为 `/命令名` | 支持 `.opencode/commands/*.md`（兼容 `.opencode/command/`）或 `opencode.json` 中的 `commands` |
| 命令参数 | 给命令传参 | 支持 `$ARGUMENTS`、`$1`、`$2`… 占位符 |
| 命令嵌入 shell 输出 | 把 ``!`cmd` `` 输出注入到 prompt | 在项目根目录执行并替换结果；注意 `v2.5.1` 的 `evaluateTemplate()` **不再展开静态 `@path` 语法** |
| 原生定时自动化（Automation） | 定时、按间隔、按 Cron 或按 MCP 事件自动运行 | 默认开启（`automations: true`），支持 `prompt` / `shell` / `code` 三类动作，不必全靠 `crontab` |
| `opencode run` | 非交互运行（便于脚本化/流水线） | 支持 `--standalone`、`-m provider/model`、`--format json`、`--archived`、`--auto` 等参数 |
| `permissions` 规则 | 给自动化脚本放行安全命令 | 顶层复数 `permissions` 有序规则数组，按 `action: "shell"` 等精细放行 |
| `/compact` | 压缩会话，减少冗余工具输出 | 保持长自动化调试会话轻量 |

---

## 跟我做

### 第 1 步：描述你的重复任务（先要"规则"，再要"执行"）

**为什么**
自动化最怕"规则不清"。你要先把流程说成机器能执行的规则。

```
我每天都要做这些重复工作：
1. 把下载目录里的发票 PDF 移动到 财务/发票/ 目录
2. 按月份创建子目录（如 2026-01/）
3. 重命名为「发票_日期_金额.pdf」格式

请先做两件事：
A) 把规则写清楚（日期来源、金额来源、冲突如何处理）
B) 给一个"先预览、后执行"的方案
```

### 第 2 步：把流程固化成"自定义命令"

**为什么**
你不想每次都重写一大段提示词。

#### 方法一：用 Markdown 命令文件（推荐）

命令文件位置：

- 项目级：`.opencode/commands/`（兼容旧目录 `.opencode/command/`）
- 全局：`~/.config/opencode/commands/`（兼容 `~/.config/opencode/command/`）

创建 `.opencode/commands/organize-invoices.md`：

```markdown
---
description: 整理发票（归档 + 重命名）
agent: build
model: anthropic/claude-sonnet-4-5
---

请把 $1 目录中的发票 PDF 整理到 $2：

要求：
1. 先输出"将要执行的操作清单"（移动/重命名），不要直接执行
2. 我确认后再执行

提示：今天日期是 !`date +%Y-%m-%d`
```

运行命令：

```text
/organize-invoices ~/Downloads ~/Documents/财务/发票
```

> 说明：
> - 命令文件的正文就是模板，`$1`、`$2` 会按参数顺序替换，`$ARGUMENTS` 代表全部参数。
> - ``!`date +%Y-%m-%d` `` 会在项目根目录执行 shell 命令，并把输出拼进提示词。
> - 注意：`v2.5.1` 的 `evaluateTemplate()` 不再展开模板里的静态 `@path/to/file`；如果命令需要读取某个规则文件，直接在正文写明文件路径让 AI 用 `read` 工具读取即可。

<AdInArticle />

#### 方法二：在 `opencode.json` 里用 JSONC 配置命令

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "commands": {
    "organize-invoices": {
      "template": "请把 $1 目录中的发票 PDF 整理到 $2：\n\n要求：\n1. 先输出操作清单（移动/重命名），不要直接执行\n2. 我确认后再执行\n",
      "description": "整理发票（归档 + 重命名）",
      "agent": "build",
      "model": "anthropic/claude-sonnet-4-5",
      "subagent": true
    }
  }
}
```

### 第 3 步：把"脚本"交给 AI 生成，但要求可测试

**为什么**
自动化脚本最怕"一次写完就直接跑"。你要能测试、能复用、能迭代。

```
根据刚才的规则，帮我创建一个脚本 scripts/organize_invoices.py：
1. 扫描源目录找 PDF
2. 解析日期/金额（如果解析不到也要给策略）
3. 生成目标目录结构
4. 输出详细日志（每个文件怎么处理）

要求：
- 把"预览模式（--dry-run）"和"执行模式"都做出来
- 给我一条最小可运行命令
```

### 第 4 步：让任务定时自跑（原生 Automation 或 CLI）

**为什么**
以前想定时跑脚本，只能折腾系统 `crontab` 或计划任务。在 OpenCode `v2.5.1` 中，你既可以用内置的定时自动化，也可以用 `opencode run` 接到外部流水线。

#### 方案 A：直接用 OpenCode 原生 `/automation`（推荐）

`v2.5.1` 内置了 `/automation` 命令与自动化工具（默认开启 `automations: true`），支持一次性定时（`at`）、固定间隔（`every`）、Cron 表达式（`cron`）以及 MCP 事件触发（`event`），动作可以直接跑 `shell` 命令、发 `prompt` 或执行 Code Mode 脚本。

输入 `/automation` 不带参数可以查看当前项目的所有自动化任务；想新建任务时直接描述即可：

```text
/automation 每周五下午 17:00（cron: "0 17 * * 5"）用 shell 运行 python3 scripts/organize_invoices.py --dry-run，并把结果汇报给我
```

不需要记复杂的 `crontab` 语法，AI 会调用内置 `automation` 工具创建并管理任务，随时可以用 `/automation 暂停 ...` 或 `/automation 删除 ...` 调整。

#### 方案 B：用 `opencode run` 做脚本化调用（适合 CI / 外部调度）

如果你需要把 OpenCode 集成到 Shell 脚本、GitHub Actions 或已有调度系统里，可以用非交互命令：

```bash
# 独立实例运行，指定模型、JSON 输出，并归档会话避免刷屏会话列表
opencode run --standalone \
  -m anthropic/claude-sonnet-4-5 \
  --format json \
  --archived \
  "请检查 scripts/organize_invoices.py 的参数设计，并给出改进建议"
```

常用脚本化参数（`v2.5.1`）：
- `--standalone`：为本次命令启动独立私有服务，不依赖后台守护进程
- `-m provider/model`：显式指定模型（支持 `#variant` 后缀）
- `--format json`：输出结构化 JSON，方便下游脚本用 `jq` 解析
- `--archived`：将本次会话标记为归档，不污染日常会话列表
- `--auto`：自动批准未被显式拒绝的权限（无人值守时慎用，建议配合下方 `permissions` 白名单）
- `-f <path>`：附加文件一起发送给模型

---

## 进阶：扩展功能

### 用 `permissions` 给自动化脚本配最小权限

在 `opencode.json` 中，权限配置使用顶层复数 `permissions` 有序规则数组。你可以只放行预览命令，对真正移动文件保持询问：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    {
      "action": "shell",
      "resource": "python3 scripts/organize_invoices.py --dry-run*",
      "effect": "allow"
    },
    {
      "action": "shell",
      "resource": "rm -rf *",
      "effect": "deny"
    }
  ]
}
```

### 使用 MCP 服务器（可选）

MCP 让 OpenCode 引入外部工具（如数据库、飞书/钉钉、日历等）。推荐直接用 CLI 添加，避免手改破坏其他配置：

```bash
opencode mcp add mcp_everything -- npx -y @modelcontextprotocol/server-everything
opencode mcp list
```

如需手写配置，在 `opencode.json` 的 `mcp.servers` 下定义即可（详见 [5.7a MCP 基础](../5-advanced/07a-mcp-basics)）。

::: tip 技巧
- MCP 工具过多会占用上下文窗口，不常用的 server 建议按需启用。
- 长会话调试脚本时，随时输入 `/compact` 压缩历史上下文，省 token 也减少干扰。
:::

### 配置里的 `{env:...}` 变量替换

在 `opencode.json` 中配置 Provider 密钥时，使用顶层复数 `providers` 与 `settings.apiKey`：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "anthropic": {
      "settings": {
        "apiKey": "{env:ANTHROPIC_API_KEY}"
      }
    }
  },
  "model": "anthropic/claude-sonnet-4-5"
}
```

---

## 检查点 ✅

> 全部通过才能继续

- [ ] 识别了一个可自动化的任务
- [ ] 把流程固化成了一个自定义命令（`.opencode/commands/*.md` 或 `commands` 配置）
- [ ] 生成了可测试（支持 `--dry-run`）的脚本
- [ ] 知道如何用原生定时自动化或 `opencode run --standalone` 触发任务

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 自定义命令执行后"像没生效" | 把模板写在 frontmatter 而不是正文 | 命令文件正文内容才是模板 |
| 命令模板里的 `@file.txt` 没展开 | `v2.5.1` 的 `evaluateTemplate()` 不再展开静态 `@path` | 在正文直接写明路径，让 AI 用 `read` 工具读取 |
| 命令里 ``!`cmd` `` 输出不符合预期 | 命令在项目根目录执行 | 把路径写成相对项目根，或在模板里明确目录 |
| `providers` 的 `apiKey` 不生效 | 写成了旧版单数 `provider.<id>.options.apiKey` 或顶层 `apiKey` | 按 v2 Schema 放到 `providers.<id>.settings.apiKey` |

---

## 本课小结

你学会了：

1. 识别可自动化的重复任务
2. 用自定义命令（`.opencode/commands/*.md`）把流程固化
3. 让 AI 生成带 `--dry-run` 的可测试脚本，并用 `permissions` 管住权限边界
4. 用内置定时自动化或 `opencode run --standalone` 把任务跑起来

🎉 **恭喜你完成了效率提升线全部课程！**

---

## 下一步建议

- 想学更多定制技巧？→ [第五阶段：深度定制](/5-advanced/)
- 想试试其他场景？→ [内容创作线](/4-scenarios/writer-workflow) 或 [程序员线](/4-scenarios/coder-daily)

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 自定义命令模板求值（`$ARGUMENTS` / `$1` / ``!`cmd` ``，无 `@path` 展开） | [`packages/core/src/config/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/command.ts#L168-L215) | 168-215 |
| `opencode run` CLI 参数（`--standalone` / `-m` / `--format` / `--archived` / `--auto`） | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L420-L470) | 420-470 |
| 原生定时自动化引擎（`at` / `every` / `cron` / `event`） | [`packages/core/src/automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/automation.ts#L1-L55) | 1-55 |
| 顶层配置 Schema（`automations` / `permissions` / `commands` / `providers` / `mcp`） | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L60-L125) | 60-125 |
| `/compact` 会话压缩命令 | [`packages/tui/src/mini/footer.command.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/mini/footer.command.tsx#L448-L456) | 448-456 |

</details>
