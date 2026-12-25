---
title: "OpenCode、Claude Code、Codex CLI 与 DeepSeek Harness 怎么选？"
description: "对比 OpenCode v2、Claude Code、Codex CLI 与 DeepSeek Harness（dsh）的启动方式、多模型切换、项目规则复用与编辑器搭配。附同一道购物车修复实测清单，帮你快速做出选择。"
course: "OpenCode 中文实战课"
stage: "第一阶段"
lesson: "1.1a"
duration: "6 分钟"
level: "新手"
tags:
  - OpenCode
  - Claude Code
  - Codex CLI
  - DeepSeek Harness
---

# OpenCode、Claude Code、Codex CLI 与 DeepSeek Harness 怎么选？

**想在同一项目里随时切换不同厂商模型（含国产编程套餐与本地 Ollama），先试 OpenCode v2。** 如果你已经有 Claude Code、Codex 额度，或习惯用 DeepSeek Harness（`dsh`）的插件与轨迹回放工作流，先拿现有工具跑通下方同一道实测题，再决定是否增配。

先分清两件事：**工具（Harness / CLI）**负责读文件、改代码、跑命令和管权限；**模型**负责理解需求、推理和给出下一步操作。比如在 OpenCode 里接 OpenAI、DeepSeek 或智谱模型时，界面、快捷键和配置体系都保持不变。如果你已经选定 OpenCode、只想算模型账单和额度路由，可以直接看[国内模型费用对比与多模型省额度路由](./04k-model-comparison)。

## 四款主流终端 Agent 怎么选？

点击工具名查看安装或官方文档。实际额度和可用模型以你的账号与组织权限为准。

| 工具 | 启动方式 | 什么时候先试它 | 费用与模型边界 |
| --- | --- | --- | --- |
| [OpenCode v2](./02-install) | `opencode`（另提供桌面端与 `cli-rs` 原生预览） | 想在一个界面里切换多家模型、同时兼顾国产套餐 / 免费池 / Ollama，或需要按 Agent 分层路由省额度 | 内置免费池可零成本试跑；付费按所接提供商的订阅套餐或 API 用量计费 |
| [Claude Code](https://code.claude.com/docs/en/quickstart) | `claude` | 团队已经统一使用 Claude 订阅与 `CLAUDE.md` 工作流，看重官方深度集成 | 使用支持 Claude Code 的订阅登录，或走 Claude Console 按量 API |
| [Codex CLI](https://learn.chatgpt.com/docs/codex/cli) | `codex` | 已有带 Codex 权益的 ChatGPT 工作区，习惯直接在终端跑任务并审查 Diff | ChatGPT 登录消耗工作区额度；OpenAI API Key 按量计费 |
| [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) | `npx @deepseek-ai/dsh web`（`dsh`） | 想要 MIT 开源、基于 Cordis 全插件化架构的 Agent 运行时，重视 Web Trajectory 轨迹查看/回放与分叉 | 本身开源免费，通过适配器接入 DeepSeek V4 / V4.1-Flash 及其他主流 API 或本地模型 |

在 OpenCode 里输入 `/connect` 绑定提供商，再用 `/models` 随时切换模型；已有海外账号可看[连接 Claude](./04e-claude) 和[连接 OpenAI](./04h-openai)。使用 API Key 前务必确认扣款入口，避免把包月套餐额度和按量余额混在一起。

::: warning 为什么有老用户觉得 OpenCode「落后了」？
不少早期用户一直停留在 `v1.x`：在 v1 里直接执行 `opencode upgrade` **只会停在 1.x 分支内更新，不会自动跨到 v2**。

如果你还在 1.x，请按 [1.5 版本更新与 v1 升 v2](./05-update) 运行 `opencode upgrade --major`（或全新安装 v2）。OpenCode `v2.6.7` 已重构核心架构，提供原生桌面端、内置浏览器插件、Git Worktree 并行工作区、异步后台 Subagent 以及持续演进的 Rust 原生 `cli-rs` 预览版。
:::

<AdInArticle />

## 终端 Agent 和编辑器怎么搭配？

很多开发者已经不再把「写代码界面」和「AI Agent 引擎」绑死在同一个商业 IDE 里，而是采用**编辑器负责阅读与审 Diff + CLI Agent 负责执行与测试**的解耦组合：

- **VS Code**：生态最全，可配合 OpenCode 官方扩展直接在侧栏和终端联动，详见 [5.8a VS Code 集成](../5-advanced/08a-ide-vscode)。
- **RSCode / Zed**：如果你嫌 Electron 编辑器占内存、打开大仓库慢，可以把开源 Rust 原生编辑器（如基于 GPUI 重写 VS Code 界面的 RSCode，或 Zed）当日常看代码工具，在内置终端里直接跑 `opencode`。
- **OpenCode Desktop**：不想自己拼装终端和浏览器预览时，直接用官方桌面端一站式看 Diff、管理多会话和 Worktree，详见 [2.7 桌面端使用指南](../2-daily/07-desktop-app)。

## 换工具时，项目里的哪些文件能复用？

把「改完代码必须跑哪些测试」写进项目规则文件；默认模型和权限则放在项目配置文件里。

| 工具 | 项目规则 | 常用项目配置 |
| --- | --- | --- |
| OpenCode `v2.6.7` | `AGENTS.md`（同目录没有时默认自动回退读取 `CLAUDE.md`；读子目录文件时自动按需懒加载该子目录的 `AGENTS.md`） | `opencode.json` 或 `opencode.jsonc` |
| Claude Code | `CLAUDE.md` | `.claude/settings.json`，个人覆盖用 `.claude/settings.local.json` |
| Codex CLI | `AGENTS.md` | 受信任项目中的 `.codex/config.toml` |
| DeepSeek Harness | 通过插件/上下文配置加载项目规则（可复用仓库 `AGENTS.md`） | 插件与运行配置（支持 Web UI 与 CLI） |

如果仓库里同时存在 `AGENTS.md` 和 `CLAUDE.md`，但测试命令只写在后者，切到 OpenCode 或 Codex CLI 后记得把关键命令同步到同一目录的 `AGENTS.md`（只保留高信号规则，别堆大段套话，写法见 [3.3 项目初始化与 AGENTS.md 瘦身指南](../3-workflow/03-init)）。

## 用同一个错误做一次实测

准备 Node.js 20 或更高版本。在空目录中保存下面的 `cart.cjs`（价格单位为分）。该函数在商品数量为 `0` 时会错误地多收一件的钱：

```js
exports.total = items =>
  items.reduce((sum, item) => sum + item.price * (item.qty || 1), 0)
```

给每个候选工具一份相同的初始文件，分别开新会话，发送同一段话：

```text
修复 cart.cjs 的计价错误。省略 qty 时按 1 件算，qty 为 0 时该商品不计费。
在 cart.test.cjs 中使用 Node.js 内置测试模块覆盖这两种情况和正常购买多件的情况。
只改这两个文件，不安装依赖。运行测试并说明修复原因。
```

读完修改后，自己在对应目录复跑测试：

```bash
node --test cart.test.cjs
```

用这份清单判断结果：

- [ ] 单价 500 分，数量为 0、省略、2 时，测试分别断言总价为 0、500、1,000 分。
- [ ] 测试实际通过，工具只改了指定的两个文件，没有擅自改格式或装依赖。
- [ ] 记录模型名、返工次数、完成时间和能查到的费用或额度变化（可用 `opencode stats --days 0 --models --cost` 对照）。

如果两个工具都一次通过，优先选**你最容易审查 Diff、能复用现有模型额度、且换模型不被绑定**的那个。

## 官方资料与源码

- OpenCode 的 [CLI](https://opencode.ai/docs/cli/)、[提供商与登录方式](https://opencode.ai/docs/providers/)、[项目配置](https://opencode.ai/docs/config/)和[项目规则](https://opencode.ai/docs/instructions/)。
- OpenCode `v2.6.7` 源码中的[配置文件名](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/config/discovery.ts#L13)、[规则文件回退顺序](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/instruction-discovery.ts#L127-L130)、[子目录规则懒加载](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/session/instructions.ts#L121-L185)与[`/models`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/tui/src/app.tsx)。
- Claude Code 的[账号与认证](https://code.claude.com/docs/en/authentication)、[设置文件](https://code.claude.com/docs/en/settings)和[项目说明](https://code.claude.com/docs/en/memory)。
- Codex 的[账号与计费方式](https://learn.chatgpt.com/docs/auth)、[配置文件](https://learn.chatgpt.com/docs/config-file/config-basic)和 [`AGENTS.md` 指南](https://learn.chatgpt.com/docs/agent-configuration/agents-md)。
- DeepSeek Harness 开源仓库：[deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness)。
