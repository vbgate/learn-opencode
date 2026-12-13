---
title: "LSP 与代码智能：OpenCode v2.5.1 现状与替代方案 | OpenCode 教程"
subtitle: "LSP 代码智能"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.19"
duration: "22 分钟"
practice: "15 分钟"
level: "进阶"
description: "对照 OpenCode v2.5.1 源码讲清 LSP 现状：v2 不再运行内置语言服务器，也没有 lsp 工具和诊断；旧 lsp 配置和 OPENCODE_DISABLE_LSP_DOWNLOAD 会怎样；用 typecheck、lint、LSP MCP Server、IDE 与 ACP 把代码智能接回来。"
tags:
  - "LSP"
  - "语言服务器"
  - "代码智能"
  - "符号跳转"
prerequisite:
  - "5.1a 配置基础"
---

# LSP 与代码智能

> 对齐 OpenCode `v2.5.1`：v2 不运行内置语言服务器，没有 `lsp` 工具，也不产生 LSP 诊断。本课先讲清哪些没了、旧配置会怎样，再给出三套把“代码智能”接回来的做法。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/lsp-notes.mini.webp" 
     alt="5.19 LSP 服务器学霸笔记" 
     data-zoom-src="/images/5-advanced/lsp-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

::: info 🎯 本课目标
- 说出 v1 的 LSP 能力在 `v2.5.1` 里没了什么、还剩什么
- 判断自己留下的 `lsp` 配置和环境变量在 v2 里是被静默忽略，还是会报警
- 用项目自带的 typecheck、lint 命令，让 AI 改完代码自己发现错误
- 需要跳转定义、查找引用时，接一个 LSP MCP Server，或者回到编辑器里做
:::

---

## 先看结论：v1 的 LSP 在 v2.5.1 的去向

| v1 写法 | v2.5.1 状态 | 现在怎么做 |
| --- | --- | --- |
| 内置 30 多个语言服务器，按文件扩展名启动 | 没有了，v2 不启动任何语言服务器 | 用项目自己的 lint、typecheck 或编译命令 |
| `lsp` 工具的 9 种操作（跳转定义、查找引用等） | 没有 `lsp` 工具 | 接 LSP MCP Server，或在编辑器里跳转 |
| 写入文件后自动返回 LSP 诊断 | 写入后只跑 formatter（配置了的话） | 在 `AGENTS.md` 里要求改完跑 typecheck |
| `"lsp": { ... }` 配置 | 仍然接受并保留，没有运行效果 | 留着不报错，删了也不影响 |
| `OPENCODE_DISABLE_LSP_DOWNLOAD` | 不再读取 | 没有替代，也不再需要 |
| `OPENCODE_EXPERIMENTAL_LSP_TY`、`OPENCODE_EXPERIMENTAL_LSP_TOOL` | 不再读取 | 没有替代 |
| 权限里的 `lsp` 动作 | 不是 v2 的权限动作 | 规则留着不会报错，但匹配不到任何工具 |
| `opencode debug lsp` | 子命令已移除 | `opencode debug` 只剩 `agents`、`config`、`heap-dump`、`paths` |
| Desktop 设置里的 LSPs 页 | 还在，只展示配置 | 显示“Enabled in config”不代表服务器在运行 |

---

## 你现在的困境

- 照着旧教程在 `opencode.json` 里配好了 `lsp`，AI 改完代码还是不知道哪里类型不对
- 让 AI“找一下这个函数的所有引用”，它只能 grep，同名变量全被翻出来
- 升级到 v2 后 `opencode debug lsp` 敲不出来，不知道 LSP 是不是坏了

---

## 为什么 v2 里 LSP 不一样了

先说结论：不是配置写错了，也没有哪个开关忘了打开。`v2.5.1` 的 core 里没有 LSP 运行时，所以没有任何办法把内置 LSP 打开。

源码里能核对到三件事：

1. **没有运行时。** `v2.5.1` 的 `packages/core/src` 下没有 `lsp` 目录，内置工具清单里也没有 `lsp` 这个工具。v1 的旧核心包已经整体删除，拆成了多个独立包。
2. **钩子留着，等运行时。** `edit` 工具、`write` 工具和文件写入模块各留了一行 TODO，原话是 “Add LSP notification and diagnostics after LSP runtime exists”。现在写完文件只会跑 formatter。
3. **官方口径。** 迁移文档写得很直接：v2 接受并保留 `lsp` 配置，但不运行语言服务器、不提供 LSP 工具、不产生 LSP 诊断；依赖这些能力的工作流，改用项目自己的 lint、typecheck 或编译命令。

提交记录也对得上：v2 重写之后，TUI 的 LSP 面板在 2026-07-31 被移除，Desktop 会话详情里的 LSP 区块在 2026-11-03 被移除。

源码只留了 TODO，LSP 运行时什么时候补回来没有承诺。别把工作流押在它上面，往下看替代方案。

---

## LSP 是什么，v1 里它替 AI 做了什么

::: info 🤔 什么是 LSP？
LSP（Language Server Protocol）是微软提出的一套标准协议，让编辑器和“语言服务器”通信。你在 VS Code 里用的“跳转到定义”“查找引用”，背后就是 LSP 在工作。

v1 的 OpenCode 自己跑语言服务器，AI 可以直接问它“这个符号在哪定义”“被谁引用”“类型是什么”。
:::

### LSP 和纯文本搜索的差别

| 对比项 | 纯文本搜索（grep） | LSP 代码智能 |
| --- | --- | --- |
| 搜索方式 | 字符串匹配 | 语义符号匹配 |
| 准确度 | 同名变量会误报 | 精确定位 |
| 作用域 | 不理解作用域和导入 | 理解作用域和导入关系 |
| 类型信息 | 没有 | 有完整的类型签名 |

这张表解释了两个现象。查找引用在 v2 里变“糙”了，因为少了语义匹配；类型错误可以靠 typecheck 补回来，因为编译器本来就有类型信息。

### v1 的 9 种操作，现在用什么顶

::: details v1 的 9 种 LSP 操作对照（历史参考）

| v1 操作 | 作用 | v2.5.1 的做法 |
| --- | --- | --- |
| `goToDefinition` | 跳到定义 | 在编辑器里跳转；或用 LSP MCP 的 `definition` |
| `findReferences` | 查找所有引用 | 在编辑器里查找引用；或用 LSP MCP 的 `references`；都没有时用 `grep` 搜符号名 |
| `hover` | 看类型签名和文档 | 在编辑器里悬停；或用 LSP MCP 的 `hover` |
| `documentSymbol` | 列出文件里的符号 | 让 AI `read` 文件后总结结构 |
| `workspaceSymbol` | 全项目搜符号 | `grep` 加 `glob` |
| `goToImplementation` | 跳到接口的实现 | 在编辑器里跳到实现；或用 LSP MCP 的 `references` |
| `prepareCallHierarchy` | 准备调用层级 | 用 `grep` 搜函数名，只能做到文本级 |
| `incomingCalls` | 谁调用了它 | 同上 |
| `outgoingCalls` | 它调用了谁 | 同上 |

诊断（diagnostics）不在那 9 种操作里，它是 v1 写文件后自动附带的。这一项在 v2 用 typecheck、lint 或编译命令补，见下面的方案一。

:::

---

## 旧配置在 v2.5.1 里会怎样

| 你留下的东西 | v2.5.1 的行为 | 会不会报警 |
| --- | --- | --- |
| `"lsp": false` 或 `"lsp": true` | 原样保留 | 不会 |
| `"lsp": { "typescript": { "disabled": true } }` 这类合法条目 | 原样保留 | 不会 |
| 自定义服务器的 `command`、`extensions`、`env`、`initialization` | 格式正确就保留 | 不会 |
| `command` 写成字符串而不是数组这类格式错误 | 这一条被跳过，其他配置照常加载 | 会，WARN 级 |

几个要点：

- **合法配置完全静默。** 它既不报错，也不算“不支持的字段”，就是被读进来再原样带着，没有任何东西去用它。
- **格式错误的条目会被跳过。** 日志里多一条 WARN：`configuration normalization diagnostic`，`kind` 是 `invalid`，`action` 是 `skipped malformed recognized value`，`path` 指向 `$.lsp.<名字>`。
- **Schema 还在。** `lsp` 可以是 `boolean`，也可以是“服务器名到 `{ disabled: true }` 或 `{ command, extensions?, disabled?, env?, initialization? }` 的映射”。
- **权限里的 `lsp` 动作匹配不到任何工具。** 这条规则会被原样保留，官方权限文档也写明了 `lsp` 不是 v2 的权限动作。
- **Desktop 的 LSPs 页只读配置。** 项目设置里 Extensions 下的 LSPs 标签页，状态文案是 “Enabled in config” 和 “Disabled in config”，说的是配置，不是运行状态。

这段配置留着没有坏处，但会让后来的人误以为 LSP 在工作。想干净一点就删掉，或者在旁边记一句它在 v2 里不生效。

---

<AdInArticle />

---

## 替代方案一：typecheck 加 lint

官方迁移文档给的就是这条路：把依赖 LSP 的工作流换成项目自己的 lint、typecheck 或编译命令。OpenCode 里跑命令的工具在 v2 叫 `shell`，v1 里叫 `bash`，改名了。

### 跟我做

**第 1 步：确认项目里有现成的检查脚本**

**为什么**：AI 跑的是 `package.json`、`Makefile` 里已有的脚本，你不需要教它工具链参数。

```json
{
  "scripts": {
    "typecheck": "tsc --noEmit",
    "lint": "eslint ."
  }
}
```

**第 2 步：在 `AGENTS.md` 里写明什么时候跑**

**为什么**：v2 不再在写文件后自动做诊断，得由你告诉 AI。官方文档的 `AGENTS.md` 示例就是这种写法。

```md
# 项目约定

- 改完 TypeScript 文件后运行 `npm run typecheck`，有报错就修到通过。
- 提交前运行 `npm run lint`。
```

**第 3 步：让 AI 改代码，看它有没有自己跑检查**

```
你：把 src/utils/date.ts 里的 formatDate 改成支持时区参数
```

**你应该看到**：AI 用 `edit` 或 `write` 改完文件后，接着调用 `shell` 执行 `npm run typecheck`，有报错就继续改，直到通过。

也可以直接点名：

```
你：跑一下 typecheck，把报错都修掉
```

### 其他语言的常用检查命令

下面是各工具链自己的命令，写成示例。以你项目实际的脚本为准。

| 语言 | 检查命令 |
| --- | --- |
| TypeScript / JavaScript | `tsc --noEmit`、`eslint .` |
| Python | `pyright`、`mypy .` |
| Go | `go build ./...`、`go vet ./...` |
| Rust | `cargo check` |
| Java（Maven） | `mvn -q compile` |

### 权限

- `shell` 的权限动作就是 `shell`，资源是命令本身。
- 每个 Agent 的默认规则是 `{ "action": "*", "resource": "*", "effect": "allow" }`，所以默认情况下跑 typecheck 不会弹确认。
- 如果你给 `shell` 配了 `ask`，可以给检查命令单独放行。规则按顺序匹配，后匹配的赢：

```jsonc
{
  "permissions": [
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "npm run typecheck *", "effect": "allow" },
    { "action": "shell", "resource": "npm run lint *", "effect": "allow" }
  ]
}
```

### 这条路的边界

typecheck 和 lint 只回答“哪里错了”，回答不了“这个函数在哪定义”“被谁引用”。要后两种能力，看方案二和方案三。

---

## 替代方案二：LSP MCP Server

OpenCode 自己不跑语言服务器，但可以连 MCP 服务器。社区有把语言服务器包成 MCP 工具的项目，接进来之后 AI 又能做语义级的跳转和引用查找。

::: info 🤔 这需要先知道
MCP（Model Context Protocol）是给 AI 助手接外部工具的标准协议。OpenCode 通过 `opencode.json` 的 `mcp.servers` 连接 MCP 服务器，服务器的工具会变成 AI 能调用的工具。入门看 [5.7a MCP 基础](/5-advanced/07a-mcp-basics)。
:::

以开源项目 `mcp-language-server` 为例。它启动一个走 stdio 的语言服务器，再把 `definition`、`references`、`diagnostics`、`hover`、`rename_symbol`、`edit_file` 六个工具暴露出来。它是第三方项目，作者自称 beta，不是 OpenCode 的内置功能。

**第 1 步：安装桥接程序和语言服务器**

```bash
# 桥接程序需要 Go
go install github.com/isaacphi/mcp-language-server@latest

# 以 TypeScript 为例，语言服务器自己装
npm install -g typescript typescript-language-server
```

**第 2 步：写进 `opencode.json`**

**为什么**：`--workspace` 要填项目的绝对路径，直接写配置比敲命令行清楚。

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "lsp-typescript": {
        "type": "local",
        "command": [
          "mcp-language-server",
          "--workspace", "/abs/path/to/your/project",
          "--lsp", "typescript-language-server",
          "--", "--stdio"
        ]
      }
    }
  }
}
```

`--` 后面的参数会原样传给语言服务器。

**你应该看到**：保存配置后 OpenCode 自动连上这个服务器，AI 多了 `definition`、`references`、`diagnostics` 等工具。对它说“用 LSP 查一下 formatDate 被哪些地方引用”，它会走 `references`，而不是 `grep`。

默认情况下 MCP 工具通过 Code Mode 的 `execute` 调用。想把它们直接列给模型，给这个服务器加一行 `"codemode": false`。

### 权限

MCP 工具的权限动作是 `<服务器名>_<工具名>`，资源是 `*`，比如 `lsp-typescript_rename_symbol`。重命名和批量编辑是 MCP 服务器进程自己改文件，OpenCode 只按这一条权限放行。不想让 AI 用，就 deny 掉：

```jsonc
{
  "permissions": [
    { "action": "lsp-typescript_rename_symbol", "resource": "*", "effect": "deny" },
    { "action": "lsp-typescript_edit_file", "resource": "*", "effect": "deny" }
  ]
}
```

### 注意

- 一个实例只管一个语言服务器和一个工作区，多语言项目就多配几个。
- MCP 工具会占模型上下文，只接你真用得上的。
- 想在改完代码后看诊断，可以对 AI 说“跑一下 `diagnostics`”。

---

## 替代方案三：编辑器和 ACP

跳转定义、查找引用最高效的地方其实是编辑器。`v2.5.1` 的 `opencode acp` 把 OpenCode 作为 ACP（Agent Client Protocol）的 agent 启动，Zed 这类编辑器可以直接用它。

```text
编辑器（自带语言服务器：跳转、引用、诊断）
              ↕  ACP
opencode acp（改代码、跑命令、调工具）
```

- 编辑器那一侧的“跳转到定义”“查找引用”由编辑器自己的语言服务器提供，不受 v2 移除 LSP 的影响。
- OpenCode 这一侧照旧没有 LSP，改完代码的检查还是靠方案一。
- Zed 的配置写法和 ACP 的能力清单见 [5.8b ACP 协议](/5-advanced/08b-acp)，VS Code 等编辑器的用法见 [5.8a VS Code 扩展](/5-advanced/08a-ide-vscode)。

---

## 三种方案怎么选

| 你的需求 | 选哪个 |
| --- | --- |
| 改完代码自动发现类型和规范错误 | 方案一，成本最低，官方推荐 |
| 让 AI 做语义级的查找引用、跳转定义 | 方案二，接 LSP MCP Server |
| 你自己要跳转、看引用，AI 负责改 | 方案三，在编辑器里用 ACP |

三者不冲突。常见组合是方案一打底，再按需加方案二或方案三。

---

## 检查点 ✅

- [ ] 知道 `v2.5.1` 不运行语言服务器，也没有 `lsp` 工具和 LSP 诊断
- [ ] 知道合法的 `lsp` 配置会被原样保留且不报警，格式错误的条目才产生 WARN
- [ ] 知道 `OPENCODE_DISABLE_LSP_DOWNLOAD`、`OPENCODE_EXPERIMENTAL_LSP_TY` 已经不再读取
- [ ] 在 `AGENTS.md` 里写了一条“改完跑 typecheck”，并看到 AI 照做
- [ ] 知道需要查找引用时有 LSP MCP Server 和编辑器两条路

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 配了 `lsp`，AI 的行为没有任何变化 | v2 不运行语言服务器 | 删掉配置，改用 typecheck 和 lint |
| 日志出现 `configuration normalization diagnostic`，`path` 在 `$.lsp` 下 | 某个 LSP 条目格式不对，比如 `command` 不是字符串数组 | 修正或删除那一条 |
| 设了 `OPENCODE_DISABLE_LSP_DOWNLOAD=true`，没有任何效果 | `v2.5.1` 不读取这个变量 | 删掉，不需要替代 |
| `opencode debug lsp` 用不了 | `debug` 只剩 4 个子命令 | 排障看 [5.22 调试与诊断工具](/5-advanced/22-debugging) |
| 权限里写了 `lsp`，但没起作用 | `lsp` 不是 v2 的权限动作 | 删掉，改用 `shell` 规则管住检查命令 |
| Desktop 的 LSPs 页显示 Enabled in config | 那一页只读配置 | 不代表语言服务器在运行 |
| AI 改完代码不跑检查 | 没人要求它 | 在 `AGENTS.md` 里写明 |
| typecheck 跑到一半被挪到后台 | `shell` 前台默认 2 分钟超时，超时后转后台 | 让 AI 给 `shell` 传更大的 `timeout`，或缩小检查范围 |

---

## 本课小结

| 要点 | 内容 |
| --- | --- |
| v2.5.1 现状 | 不运行语言服务器，没有 `lsp` 工具，没有 LSP 诊断，写入后只跑 formatter |
| 旧配置 | 合法的 `lsp` 配置原样保留，不报警也不生效；格式错误的条目被跳过并记一条 WARN |
| 旧环境变量 | `OPENCODE_DISABLE_LSP_DOWNLOAD`、`OPENCODE_EXPERIMENTAL_LSP_TY` 不再读取 |
| 方案一 | `AGENTS.md` 写明检查命令，AI 用 `shell` 跑 typecheck 和 lint |
| 方案二 | 在 `mcp.servers` 里接 LSP MCP Server，找回定义、引用、诊断 |
| 方案三 | 编辑器自带的 LSP 负责跳转，`opencode acp` 负责干活 |

---

## 下一课预告

> 下一课我们学习 **[上下文压缩](/5-advanced/20-compaction)**。
>
> 你会学到：
> - 上下文压缩的触发机制
> - Context 百分比的含义
> - 如何手动触发压缩
> - 压缩对对话质量的影响

---

## 相关课程

- [5.8b ACP 协议](/5-advanced/08b-acp) - 在 Zed 等编辑器里使用 OpenCode
- [5.8a VS Code 扩展](/5-advanced/08a-ide-vscode) - 在 VS Code、Cursor 等编辑器里使用 OpenCode
- [5.7a MCP 基础](/5-advanced/07a-mcp-basics) - `mcp.servers` 的完整写法
- [5.18 代码格式化器](/5-advanced/18-formatters) - v2 里写入文件后会自动跑的那一步
- [5.17 内置工具](/5-advanced/17-tools) - 所有内置工具一览
- [5.22 调试与诊断工具](/5-advanced/22-debugging) - `opencode debug` 现有哪些子命令
- [配置参考](/appendix/config-ref) - 完整配置选项

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（tag `v2.5.1`，发布于 2026-12-09）。所有行号都可以用 `git -C opencode show v2.5.1:<路径>` 逐行核对。

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 官方口径：v2 保留 `lsp` 配置，但不运行语言服务器、不提供 LSP 工具和诊断 | [`migrate-v1.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/migrate-v1.mdx#L450-L456) | 450-456 |
| 官方口径：`lsp` 不是 v2 Core 的权限动作 | [`permissions.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/permissions.mdx#L143) | 143 |
| `lsp` 配置 Schema 仍在（`Disabled`、`Server`、`Entry`、`Info`） | [`packages/schema/src/config/lsp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/lsp.ts#L6-L19) | 6-19 |
| `Config.Info` 的 `lsp` 字段和描述 | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L81-L83) | 81-83 |
| `lsp` 配置归一化：布尔和合法条目原样保留 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L539-L560) | 539-560 |
| 归一化入口调用 `normalizeSelection("lsp", ...)` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L220-L221) | 220-221 |
| 非法值产生 `invalid` 诊断（`skipped malformed recognized value`） | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L864-L866) | 864-866 |
| 诊断的日志级别：`invalid` 和 `removed` 用 WARN | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L174-L185) | 174-185 |
| 测试：非法的 LSP 条目被跳过，空映射保留 | [`packages/core/test/config/normalization.test.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/test/config/normalization.test.ts#L402-L415) | 402-415 |
| `edit` 后的 LSP 诊断 TODO | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/edit.ts#L271-L274) | 271-274 |
| `write` 后的 LSP 诊断 TODO | [`packages/core/src/tool/plugin/write.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/write.ts#L28-L31) | 28-31 |
| 文件变更后通知 LSP 的 TODO | [`packages/core/src/file-mutation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-mutation.ts#L186-L191) | 186-191 |
| 写入后只跑 formatter | [`packages/core/src/file-write.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-write.ts#L82-L89) | 82-89 |
| 内置插件清单：工具插件里没有 `lsp` | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/internal.ts#L232-L264) | 232-264 |
| 工具快照：整项被 deny 的工具不发给模型 | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L630-L642) | 630-642 |
| Flag 注册表（没有 LSP 项） | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/flag.ts#L10-L50) | 10-50 |
| Flag 来源：`OPENCODE_FLAGS` 和 `experimental.<key>` | [`packages/core/src/flag/resolve.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/flag/resolve.ts#L13-L32) | 13-32 |
| `lsp.updated` 事件只在 Schema 里定义 | [`packages/schema/src/lsp-event.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/lsp-event.ts#L5-L7) | 5-7 |
| v1 权限动作迁移映射（`bash` 改 `shell`，没有 `lsp` 的映射） | [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L28-L41) | 28-41 |
| `opencode debug` 只有 4 个子命令 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L150-L188) | 150-188 |
| Desktop 的 LSPs 页只读配置 | [`packages/app/src/settings/workspaces/project-lsp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/workspaces/project-lsp.ts#L5-L31) | 5-31 |
| Desktop LSPs 页的数据来源是配置接口 | [`packages/app/src/settings/workspaces/project-extensions.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/workspaces/project-extensions.tsx#L164-L175) | 164-175 |
| Desktop 文案：Enabled in config、Disabled in config | [`packages/app/src/runtime/i18n/en.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/en.ts#L1461-L1466) | 1461-1466 |
| TUI 残留的 `lsp` 工具行渲染代码 | [`packages/tui/src/mini/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/mini/tool.ts#L1063-L1072) | 1063-1072 |
| `shell` 工具名和默认超时 | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L34) | 33-34 |
| `shell` 的参数 Schema（`command`、`workdir`、`timeout`、`background`） | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L66-L79) | 66-79 |
| Agent 默认权限（`*` allow 加 `.env` 的 ask） | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L61) | 48-61 |
| 官方 `AGENTS.md` 示例：改完 TypeScript 跑 typecheck | [`instructions.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/instructions.mdx#L8-L14) | 8-14 |
| MCP 本地服务器的 Schema（`environment`、`codemode`） | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L26-L43) | 26-43 |
| MCP 服务器统一放在 `mcp.servers` | [`packages/schema/src/config/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/mcp.ts#L19-L22) | 19-22 |
| MCP 工具的权限动作命名（`<服务器名>_<工具名>`） | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L25-L30) | 25-30 |
| MCP 工具执行前的权限断言 | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L103-L111) | 103-111 |
| `opencode acp` 命令定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L124-L125) | 124-125 |
| 官方 ACP 文档：Zed 通过 ACP 使用 OpenCode | [`acp.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/cli/acp.mdx#L6-L18) | 6-18 |
| 官方 MCP 配置写法（`mcp.servers`、`codemode: false`） | [`mcp-servers.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/mcp-servers.mdx#L29-L61) | 29-61 |
| v1 历史对照：内置 LSP 和 `OPENCODE_DISABLE_LSP_DOWNLOAD` | [`v1/content/lsp.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/v1/content/lsp.mdx#L51-L55) | 51-55 |
| v1 历史对照：实验性的 `lsp` 工具 | [`v1/content/tools.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/v1/content/tools.mdx#L154-L160) | 154-160 |

**关键事实**：
- `ConfigLSP.Info`：`boolean`，或“服务器名到 `Entry` 的映射”；`Entry` 是 `{ disabled: true }` 或 `{ command, extensions?, disabled?, env?, initialization? }`
- `normalizeSelection("lsp", ...)`：合法值原样写入归一化结果，非法条目跳过并产生 `invalid` 诊断
- `packages/core/src` 在 `v2.5.1` 没有 `lsp` 目录；`packages/protocol/src/groups/` 也没有 LSP 接口分组
- `LspEvent.Updated`（`lsp.updated`）只出现在 Schema 和事件清单里，core、server、plugin、sdk、client 都没有发布它的代码
- 提交记录（可从 `v2.5.1` 回溯）：2026-07-31 `refactor(tui): remove placeholder LSP panel`，2026-11-03 `chore(app): remove LSP section from session details`

**方案一的常量**：
- `DEFAULT_TIMEOUT_MS = 2 * 60 * 1_000`：`shell` 前台命令的默认超时，超时后转后台

</details>
