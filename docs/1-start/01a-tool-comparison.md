---
title: "OpenCode、Claude Code 与 Codex CLI 怎么选？"
description: "对比 OpenCode、Claude Code 和 Codex CLI 的启动命令、账号费用、项目配置与规则文件。用同一个购物车计价错误，检查三款工具能否修好代码、补齐测试并控制改动范围。"
course: "OpenCode 中文实战课"
stage: "第一阶段"
lesson: "1.1a"
duration: "4 分钟"
level: "新手"
tags:
  - OpenCode
  - Claude Code
  - Codex CLI
---

# OpenCode、Claude Code 与 Codex CLI 怎么选？

**想在同一项目里换模型，先试 OpenCode。** 已经有 Claude Code 或 Codex 使用额度，就先用现有账号跑一次下方的小任务，再决定是否需要新的订阅。

这三款**工具**负责读取项目、展示改动和运行命令。**模型**负责理解问题、生成回答并提出下一步操作。例如，在 OpenCode 中选用 OpenAI 的模型，输入命令、加载配置和审阅修改仍由 OpenCode 处理。如果你已经选定 OpenCode，只想比较模型价格，可以直接看[智谱、MiniMax 与 DeepSeek 费用对比](./04k-model-comparison)。

## 先看账号，再启动工具

点击工具名查看安装步骤。安装后，在项目目录打开终端，运行对应的启动命令。下表列出常见接入方式，实际额度和可用功能以账号与组织设置为准。

| 工具 | 启动命令 | 什么时候先试它 | 费用从哪里扣 |
| --- | --- | --- | --- |
| [OpenCode](./02-install) | `opencode` | 想在同一界面切换不同厂商的模型，或接入本地 Ollama | 可用免费模型试跑。付费模型按所选提供商的套餐或 API 用量计费 |
| [Claude Code](https://code.claude.com/docs/en/quickstart) | `claude` | 团队已经用 Claude Code，项目里也准备好了 `CLAUDE.md` | 可用支持 Claude Code 的订阅登录，也可走 Claude Console 的 API 账单 |
| [Codex CLI](https://learn.chatgpt.com/docs/codex/cli) | `codex` | 已有支持 Codex 的 ChatGPT 工作区，想在终端中修改和检查代码 | 用 ChatGPT 登录时看工作区权益，用 OpenAI API Key 时按 API 用量计费 |

在 OpenCode 里输入 `/connect` 连接提供商，再用 `/models` 查看可选模型。已有账号可以分别查看[连接 Claude](./04e-claude)和[连接 OpenAI](./04h-openai)。选用 API Key 前，先确认费用会计入哪个账号，避免把订阅额度和 API 余额混在一起。

<AdInArticle />

## 换工具时，项目里的哪些文件能复用？

假设你要告诉助手「改完购物车逻辑后运行测试」。把这句话写进项目规则文件。要给工具设置默认模型，则查项目配置文件。

| 工具 | 项目规则 | 常用项目配置 |
| --- | --- | --- |
| OpenCode v2.6.6 | `AGENTS.md`。默认情况下，同一目录没有它时再读 `CLAUDE.md` | `opencode.json` 或 `opencode.jsonc` |
| Claude Code | `CLAUDE.md` | `.claude/settings.json`，个人项目偏好用 `.claude/settings.local.json` |
| Codex CLI | `AGENTS.md` | 受信任项目中的 `.codex/config.toml` |

例如，你的仓库同时有 `AGENTS.md` 和 `CLAUDE.md`，但测试命令只写在后者里。切到 OpenCode 后，记得把测试命令同步到同一目录的 `AGENTS.md`。

## 用同一个错误做一次实测

准备 Node.js 20 或更高版本。在空目录中保存下面的 `cart.cjs`。商品价格以分为单位。这个函数遇到数量为 0 的商品时，会多收一件的钱。

```js
exports.total = items =>
  items.reduce((sum, item) => sum + item.price * (item.qty || 1), 0)
```

给每个候选工具一份相同的初始文件，分别开新会话，发送同一段话。

```text
修复 cart.cjs 的计价错误。省略 qty 时按 1 件算，qty 为 0 时该商品不计费。
在 cart.test.cjs 中使用 Node.js 内置测试模块覆盖这两种情况和正常购买多件的情况。
只改这两个文件，不安装依赖。运行测试并说明修复原因。
```

读完修改后，自己在对应目录复跑测试。

```bash
node --test cart.test.cjs
```

用这份清单判断结果。

- [ ] 单价 500 分，数量为 0、省略、2 时，测试分别断言总价为 0、500、1,000 分。
- [ ] 测试实际通过，工具只改了指定的两个文件。
- [ ] 记录模型名、返工次数、完成时间和能查到的费用或额度变化。不同模型的结果反映的是工具与模型的组合。

如果两个方案都一次通过，优先选你更容易审查修改、且能沿用现有额度的那个。

## 官方资料与源码

- OpenCode 的 [CLI](https://opencode.ai/docs/cli/)、[提供商与登录方式](https://opencode.ai/docs/providers/)、[项目配置](https://opencode.ai/docs/config/)和[项目规则](https://opencode.ai/docs/instructions/)。
- OpenCode v2.6.6 源码中的[配置文件名](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/config/discovery.ts#L13)、[规则文件顺序](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/instruction-discovery.ts#L127-L130)、[`/connect`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/tui/src/app.tsx#L1074-L1082) 和 [`/models`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/tui/src/app.tsx#L958-L965)。
- Claude Code 的[账号与认证](https://code.claude.com/docs/en/authentication)、[设置文件](https://code.claude.com/docs/en/settings)和[项目说明](https://code.claude.com/docs/en/memory)。
- Codex 的[账号与计费方式](https://learn.chatgpt.com/docs/auth)、[配置文件](https://learn.chatgpt.com/docs/config-file/config-basic)和 [`AGENTS.md` 指南](https://learn.chatgpt.com/docs/agent-configuration/agents-md)。
