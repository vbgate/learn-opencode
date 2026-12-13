---
title: "5.8b ACP 协议"
subtitle: "在 Zed、JetBrains、Neovim 等编辑器中接入 OpenCode"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.8b"
duration: "15 分钟"
practice: "20 分钟"
level: "进阶"
description: "通过 ACP（Agent Client Protocol）在 Zed、JetBrains IDE 与 Neovim 中接入 OpenCode v2.5.1：了解 opencode acp 架构与 --login 参数、主流编辑器配置以及协议完整能力边界。"
tags:
  - "ACP"
  - "Zed"
  - "JetBrains"
  - "Neovim"
prerequisite:
  - "5.8a VS Code 扩展"
---

# 5.8b ACP 协议

> **一句话总结**：通过开放的 ACP 协议，把 OpenCode `v2.5.1` 直接接入 Zed、JetBrains IDE 和 Neovim，在熟悉的编辑器里流式调用会话、工具、权限审批与斜杠命令。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/08b-acp-notes.mini.webp" alt="ACP协议学霸笔记" data-zoom-src="/images/5-advanced/08b-acp-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 理解 ACP 协议和 `opencode acp` 在 `v2.5.1` 下的运行机制与真实命令参数
- 在 Zed、JetBrains IDE 和 Neovim（Avante.nvim / CodeCompanion.nvim）中正确配置 OpenCode
- 分清 ACP 协议已支持的全部核心能力（权限审批、表单提问、模型/推理深度/Agent 切换、MCP、会话重放、压缩等）与 TUI 专属功能边界

---

## 什么是 ACP

**ACP**（Agent Client Protocol）是一个开放协议，用来标准化代码编辑器和 AI 编程代理之间的通信，让不同编辑器只需实现同一套客户端，就能接入各种 AI Agent。

- 官网：[agentclientprotocol.com](https://agentclientprotocol.com)
- 支持的编辑器列表：[ACP 进度报告](https://zed.dev/blog/acp-progress-report#available-now)

### `v2.5.1` 工作原理

```text
编辑器 ←→ JSON-RPC (nd-JSON / stdio) ←→ opencode acp ←→ 私有本地 Server (Standalone)
```

1. 编辑器启动 `opencode acp` 作为子进程，通过 stdin/stdout 以 **nd-JSON**（newline-delimited JSON）收发 JSON-RPC 请求与流式通知。
2. `opencode acp` 启动时会设置 `OPENCODE_CLIENT=acp`，并在内部通过 `Standalone.start()` 拉起一个仅供本次 ACP 进程使用的私有本地服务端（`opencode serve --stdio --port 0`，监听随机本机端口）。
3. 私有服务端通过 stdin 管道与 `opencode acp` 绑定生命周期：当编辑器关闭进程时，私有服务端自动退出，既不占固定端口，也不会和本机其他 OpenCode 服务冲突。

---

## 启动命令与真实参数

正常情况下由编辑器自动拉起，你也可以在终端测试它的帮助信息或触发登录：

```bash
opencode acp
```

### `v2.5.1` 命令参数一览

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `--login` | 专属选项 | 不启动 ACP 服务器，改为运行 `opencode auth login`（供支持终端认证的 ACP 客户端在未登录时调起） |
| `--print-logs` | 全局选项 | 将日志打印到 stderr（等价于设置 `OPENCODE_PRINT_LOGS=1`），方便在编辑器排障面板查看 |
| `--log-level <level>` | 全局选项 | 调整日志级别（如 `debug`、`info`、`warn`、`error`） |

::: warning ⚠️ v1 → v2.5.1 参数变更提醒
如果你在旧版文档里见过 `opencode acp --cwd /path --port 4096 --hostname 0.0.0.0`，注意在 `v2.5.1` 中**这些参数都已移除**，而且也不接受 `--server` 或 `--standalone`：
- **工作目录不再用 `--cwd` 传递**：由编辑器在调用 `session/new`、`session/load`、`session/resume`、`session/fork`、`session/list` 时通过协议里的 `cwd`（以及可选的 `additionalDirectories`）字段传入，单个 ACP 进程可同时服务多个目录。
- **端口和主机名无需手动配置**：`opencode acp` 始终内部拉起随机端口的私有 Standalone 服务，只通过 stdio 与编辑器通信。
- 过渡版本曾提过的 `opencode acp-next` 命令也不存在，统一使用 `opencode acp`。
:::

---

## Zed 配置

OpenCode 仓库早期曾捆绑过独立的 Zed 扩展，现已移除。在 `v2.5.1` 中直接通过 [Zed](https://zed.dev) 原生的 `agent_servers` 配置启动 `opencode acp` 即可。

添加到 `~/.config/zed/settings.json`：

```json
{
  "agent_servers": {
    "OpenCode": {
      "command": "opencode",
      "args": ["acp"]
    }
  }
}
```

> 如果你的 `opencode` 安装在非系统默认 PATH（如 nvm、fnm 或自定义目录），把 `"command"` 改成 `which opencode` 查到的绝对路径即可；排障时可以在 `"args"` 里临时加上 `"--print-logs"`。

### 使用方式

<AdInArticle />

1. 打开 Zed 命令面板
2. 执行 `agent: new thread`
3. 在 Agent 下拉菜单中选择 **OpenCode**

### 绑定快捷键（可选）

编辑 Zed 的 `keymap.json`：

```json
[
  {
    "bindings": {
      "cmd-alt-o": [
        "agent::NewExternalAgentThread",
        {
          "agent": {
            "custom": {
              "name": "OpenCode",
              "command": {
                "command": "opencode",
                "args": ["acp"]
              }
            }
          }
        }
      ]
    }
  }
]
```

---

## JetBrains IDE 配置

支持 IntelliJ IDEA、WebStorm、PyCharm、GoLand 等支持 ACP 的 JetBrains IDE。

参考 [JetBrains ACP 官方文档](https://www.jetbrains.com/help/ai-assistant/acp.html)，在配置目录创建或编辑 `acp.json`：

```json
{
  "agent_servers": {
    "OpenCode": {
      "command": "/absolute/path/bin/opencode",
      "args": ["acp"]
    }
  }
}
```

> **注意**：JetBrains GUI 进程通常不加载终端 Shell 的完整 `PATH`，这里请务必填写 `opencode` 的**绝对路径**。

### 查找 `opencode` 路径

```bash
# macOS / Linux
which opencode

# Windows (PowerShell / CMD)
where opencode
```

### 使用方式

重启或刷新 AI Assistant 配置后，在 AI Chat 的代理选择器中选中 **OpenCode** 即可开始对话。

---

## Neovim 配置

### Avante.nvim

添加到 [Avante.nvim](https://github.com/yetone/avante.nvim) 配置：

```lua
{
  acp_providers = {
    ["opencode"] = {
      command = "opencode",
      args = { "acp" },
    },
  },
}
```

如果已经在终端通过 `opencode auth login` 登录过提供商，凭证统一保存在本地 SQLite 数据库中，`opencode acp` 会自动复用；仅在需要额外注入或覆盖环境变量时再配置 `env`：

```lua
{
  acp_providers = {
    ["opencode"] = {
      command = "opencode",
      args = { "acp" },
      env = {
        OPENCODE_API_KEY = os.getenv("OPENCODE_API_KEY"),
      },
    },
  },
}
```

### CodeCompanion.nvim

添加到 [CodeCompanion.nvim](https://github.com/olimorris/codecompanion.nvim) 配置（具体 adapter 选项以插件最新版本文档为准）：

```lua
require("codecompanion").setup({
  strategies = {
    chat = {
      adapter = "opencode",
    },
  },
})
```

如需指定环境变量或覆盖默认模型，请参考 [CodeCompanion 适配器文档](https://codecompanion.olimorris.dev/configuration/adapters#environment-variables-setting-an-api-key)。

---

## `v2.5.1` ACP 支持的能力与边界

OpenCode `v2.5.1` 的 ACP 适配层位于 `packages/cli/src/acp/`，已经覆盖核心编程工作流：

### 已支持的核心能力

| 能力类别 | `v2.5.1` 实际支持内容 |
| --- | --- |
| **会话管理** | `session/new`、`session/load`（含完整消息、思考块、工具与 Diff 历史重放）、`session/list`、`session/resume`、`session/fork`、`session/close`、`session/delete`；关闭从未发送过提示的空会话时会自动清理 |
| **多目录工作区** | 会话请求支持 `additionalDirectories`，自动为合法的额外绝对路径授予 `external_directory` 权限规则（不支持含 `*`/`?` 的路径） |
| **多模态与流式输出** | 支持文本、嵌入上下文（`embeddedContext`）、图片（base64 或 URI）与文件链接（`file://` / `zed://`）；流式推送正文、思考过程（`agent_thought_chunk`）、工具调用状态与完成 Diff，以及每轮 Token 用量和含子代理在内的总费用 |
| **运行中转向与取消** | 支持 `session/cancel` 取消当前轮次，并扩展支持 `_session/steering` 在运行中途向活跃轮次注入补充指令 |
| **权限审批交互** | 拦截工具权限请求并转发给编辑器，支持 `once`（仅本次允许）、`always`（总是允许，规则允许持久化时出现）和 `reject`（拒绝），编辑类工具附带变更 Diff 预览 |
| **表单问答（Elicitation）** | 当客户端声明 `elicitation.form` 能力时，把 `question` 工具等非敏感交互表单转为编辑器内表单（自动拦截密码、Token、API Key 等凭据类字段）；不支持表单的客户端自动温和取消，让模型基于合理假设继续 |
| **配置项动态切换** | 通过 `session/set_config_option` 实时切换三项配置：`model`（模型 `provider/model`）、`effort`（推理变体 / 思考深度，类别 `thought_level`）、`mode`（主 Agent，显示为 Session Mode，同时兼容 `session/set_mode`） |
| **斜杠命令与 Skill** | 通过 `available_commands_update` 自动同步服务端命令（Core 内置 `/init`、`/review`、`/goal`、`/automation`、MCP Prompt、自定义命令）、ACP 内置 `/compact`，以及未与命令重名的 Skill（在 ACP 中可直接用 `/<skill-id>` 触发） |
| **上下文压缩** | 支持输入 `/compact` 手动压缩及自动压缩事件推送；支持 `session.compaction` 能力的客户端会收到标准 `compaction_update` / `compaction_summary_chunk`，其他客户端通过 `session_info_update` 的 `_meta["opencode/compaction"]` 透传 |
| **子会话更新** | 声明 `_meta["opencode/child-session-updates"]` 的客户端接收独立 `opencode/session/child_update` 子会话流；普通客户端把同轮次子代理工具调用合并投影到当前会话 |
| **客户端 MCP 服务器** | 支持在创建/加载/恢复会话时动态注册客户端传入的 **stdio**（本地）和 **HTTP**（远程）MCP 服务器 |
| **终端认证** | `initialize` 声明 `opencode-login` 认证方式，配合 `opencode acp --login` 或 `opencode auth login` 在客户端未登录时拉起授权 |

### 权限与项目配置说明

在编辑器里通过 ACP 使用 OpenCode 时，依然完全复用你的 `opencode.json(c)` 配置（包含复数顶层键 `permissions`、`agents`、`commands`、`mcp`、`policies` 等，详见 [5.5 权限管控](/5-advanced/05-permissions) 和 [5.4 快捷命令](/5-advanced/04-commands)）。

### 不支持的功能与限制

不要把 TUI 本地交互命令列表等同于 ACP 可用命令列表：

- **不支持 TUI 本地斜杠命令**：`/undo`、`/redo`、`/themes`、`/settings`、`/export`、`/btw`、`/terminal`、`/diff` 等属于 TUI 前端能力，在 ACP 模式下不可用。需要撤销文件修改时，请直接使用编辑器自带的撤销（Undo）或 Git 工具；需要压缩长上下文则可以直接使用 ACP 原生支持的 `/compact`。
- **客户端 MCP 不支持旧 `sse` 传输**：ACP 声明 `mcpCapabilities: { http: true, sse: false }`，仅接受 stdio 和 Streamable HTTP 类型的 MCP 服务器，传入 `sse` 类型会返回参数错误（常规 MCP 配置仍可写在 `opencode.json(c)` 的 `mcp.servers` 中，详见 [5.7a MCP 基础](/5-advanced/07a-mcp-basics)）。
- **不支持旧版启动参数**：不要在编辑器配置里给 `opencode acp` 传 `--cwd`、`--port`、`--hostname`、`--server` 或 `--standalone`。

---

## 踩坑提醒

| 现象 | 原因 | 解决方法 |
| --- | --- | --- |
| 启动直接报错提示未知参数 `--cwd` / `--port` | 沿用了旧版 v1 教程里的参数写法 | 删除 `--cwd`/`--port`/`--hostname`，只保留 `args: ["acp"]` |
| JetBrains / Zed 找不到 `opencode` | GUI 编辑器没有读取终端 Shell 的 `PATH` | 用 `which opencode`（Windows 用 `where opencode`）查出绝对路径填进配置 |
| 编辑器提示未登录或缺少可用模型 | 尚未认证任何模型提供商 | 在终端运行 `opencode auth login`（或 `opencode acp --login`）完成登录 |
| 传入 MCP 服务器时报 `Only stdio and HTTP MCP servers are supported` | 编辑器向 ACP 传入了 `sse` 类型的 MCP 配置 | 改用 `http`（Streamable HTTP）或 `stdio` 类型，或改写进 `opencode.json(c)` |
| 输入 `/undo`、`/redo` 或 `/themes` 没反应 | 这些是 TUI 专用本地命令，ACP 协议不提供 | 撤销代码用编辑器自身撤销或 Git；压缩上下文可用 `/compact` |
| 不清楚 ACP 卡在哪里 | 默认不向 stderr 打日志 | 在编辑器 `args` 中临时加上 `"--print-logs"`，或设置 `OPENCODE_LOG_LEVEL=DEBUG` 查看日志 |

---

## 相关资源

- [5.8a VS Code 扩展](./08a-ide-vscode) - VS Code / Cursor 扩展集成
- [CLI 命令参考](/appendix/cli) - `opencode` 完整子命令与全局选项
- [斜杠命令速查表](/appendix/commands) - 区分 TUI 本地命令与 Core 服务端命令
- [5.4 快捷命令](/5-advanced/04-commands) - 编写在 TUI 与 ACP 中通用的自定义斜杠命令
- [ACP 官网](https://agentclientprotocol.com) - Agent Client Protocol 协议规范

---

## 本课小结

你学会了：

1. ACP 协议的工作链路：编辑器经 stdio nd-JSON 连接 `opencode acp`，底层由私有 Standalone 服务提供支持
2. `v2.5.1` 下 `opencode acp` 仅保留 `--login`（以及全局 `--print-logs` / `--log-level`），旧版 `--cwd` / `--port` / `--hostname` 已移除
3. 在 Zed、JetBrains IDE（需绝对路径）和 Neovim（Avante.nvim / CodeCompanion.nvim）中的正确配置方式
4. ACP 在会话重放、权限审批、表单问答、模型/推理深度/Agent 切换、`/compact` 压缩、子会话更新和 stdio/HTTP MCP 方面的完整支持与边界

---

## 下一课预告

> 下一课我们学习 **[5.9a 远程模式基础](./09a-remote-basics)**，把 OpenCode 跑在远程服务器或后台常驻服务上，并通过终端、浏览器或 App 跨设备连接。

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `opencode acp` CLI 规范（仅 `--login` 专属参数）与全局 `--print-logs` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L8-L13) / [`#L124-L132`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L124-L132) / [`packages/cli/src/framework/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/framework/runtime.ts#L84-L90) | 8-13, 124-132, 84-90 |
| `opencode acp` 入口、`--login` 分流、私有 Standalone 服务启动与 stdio nd-JSON 桥接 | [`packages/cli/src/commands/handlers/acp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/acp.ts#L13-L59) / [`packages/cli/src/services/standalone.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/standalone.ts#L17-L63) | 13-59, 17-63 |
| ACP JSON-RPC 方法注册（会话生命周期、配置项、提示、取消与 `_session/steering`） | [`packages/cli/src/acp/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/agent.ts#L26-L138) | 26-138 |
| `initialize` 能力声明（`mcpCapabilities`、`promptCapabilities`、`sessionCapabilities`、`authMethods`）与会话方法实现 | [`packages/cli/src/acp/service.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/service.ts#L130-L297) | 130-297 |
| 客户端扩展能力解析（`childSessionUpdates`、`formElicitation`、`compaction`） | [`packages/cli/src/acp/capabilities.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/capabilities.ts#L3-L15) | 3-15 |
| ACP 配置项（`model`、`effort`、`mode`）与 `availableCommands` 构建 | [`packages/cli/src/acp/config-option.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/config-option.ts#L22-L105) | 22-105 |
| ACP 内置 `/compact` 命令、服务端命令与 Skill 目录聚合 | [`packages/cli/src/acp/catalog.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/catalog.ts#L11-L24) / [`#L150-L187`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/catalog.ts#L150-L187) | 11-24, 150-187 |
| 提示词预处理（图片、资源链接、`zed://` 协议、斜杠命令与 `/skill` 检测） | [`packages/cli/src/acp/prompt.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/prompt.ts#L24-L63) / [`packages/cli/src/acp/content.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/content.ts#L16-L70) | 24-63, 16-70 |
| 权限审批交互（`once`/`always`/`reject`）与编辑类工具 Diff 预览/完成回填 | [`packages/cli/src/acp/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/permission.ts#L39-L120) | 39-120 |
| 表单问答（Elicitation）Schema 转换与敏感凭据字段过滤 | [`packages/cli/src/acp/elicitation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/elicitation.ts#L19-L122) | 19-122 |
| 上下文压缩事件流映射（标准 `compaction_update` 与 `_meta["opencode/compaction"]` 降级） | [`packages/cli/src/acp/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/compaction.ts#L39-L136) | 39-136 |
| `session/load` 历史消息、思考块、工具调用、Diff 与压缩记录重放 | [`packages/cli/src/acp/replay.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/replay.ts#L15-L129) | 15-129 |
| 会话附着、客户端 stdio/HTTP MCP 动态注册、工具映射、额外目录授权与子会话更新 | [`packages/cli/src/acp/sessions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/sessions.ts#L164-L239) / [`packages/cli/src/acp/directories.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/directories.ts#L16-L77) / [`packages/cli/src/acp/child.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/child.ts#L3-L68) / [`packages/cli/src/acp/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/tool.ts#L16-L149) | 164-239, 16-77, 3-68, 16-149 |
| 轮次执行、后台任务接管、Token/子代理费用上报与事件翻译状态机 | [`packages/cli/src/acp/turn.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/turn.ts#L264-L478) / [`packages/cli/src/acp/translate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/acp/translate.ts#L98-L448) | 264-478, 98-448 |

**关键函数与常量**：
- `Standalone.start()`：启动带 lease pipe 的私有本地服务端（`opencode serve --stdio --port 0`）
- `ACPCatalog.builtinCommands`：ACP 内置命令表（仅注册 `/compact` 触发会话压缩）
- `ACPPermission.ask()` / `withCompletedDiffs()`：把权限审批与工具变更 Diff 桥接到编辑器
- `ACPElicitation.requestedSchema()`：在客户端支持表单时将 `question` 等安全表单转为 ACP Elicitation Schema
- `ACPCompaction.apply()` / `ACPReplay.history()`：处理压缩进度通知与会话加载历史重放

</details>
