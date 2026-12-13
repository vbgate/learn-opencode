---
title: "5.17 内置工具：OpenCode v2 工具全景与权限管控 | OpenCode 教程"
subtitle: "OpenCode 内置工具详解"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.17"
duration: "20 分钟"
practice: "10 分钟"
level: "进阶"
description: "了解 OpenCode v2.5.1 全部内置工具、参数与触发条件。涵盖直连核心工具、Code Mode 工具集、按模型路由规则、permissions 权限配置，以及 v1 工具迁移对照。"
tags:
  - "内置工具"
  - "Code Mode"
  - "权限管控"
  - "shell"
  - "subagent"
prerequisite:
  - "5.1a 配置基础"
  - "5.5 权限管控"
---

# 内置工具

> 对齐 OpenCode `v2.5.1`：本课全面梳理 v2 内置工具的暴露机制、参数与行为细节、权限管控方式，以及相对 v1 的更名与移除清单。

## 课程笔记

工具是 LLM 在你的代码库和本机环境中干活的手脚。OpenCode `v2.5.1` 内置了一整套文件读写、命令执行、搜索、联网、多模态与工作区管理工具，你也可以通过 [自定义工具](/5-advanced/13-custom-tools) 或 [MCP 服务器](/5-advanced/07a-mcp-basics) 继续扩展。

::: info 🤔 v2 的两套工具暴露方式：直连 vs Code Mode
和 v1 把所有工具一次性塞进模型上下文不同，OpenCode v2 默认同时使用两条通道：

1. **直连工具（Direct）**：高频核心工具（如 `read`、`edit`、`write`/`patch`、`shell`、`glob`、`grep`、`webfetch`、`websearch`、`subagent`、`skill`、`question`）直接出现在模型原生工具列表中。
2. **Code Mode 工具（通过 `execute` 沙箱调用）**：辅助类内置工具（如 `opencode.*`、`automation.*`、`browser.*`、`generate_image`）与 MCP 工具默认收进 Code Mode。模型通过 `execute` 工具运行简短的 JavaScript，在沙箱里用 `search(...)` 检索并用 `tools.<namespace>.<tool>(...)` 调用，既省上下文 token，又支持 `Promise.all` 并行组合。

如果你在权限里拒绝了 `execute`，OpenCode 会自动把允许的 Code Mode 工具回退为直连工具；而开启实验开关 `full_codemode` 后，核心工具也会迁入 Code Mode，同时隐藏 `glob`、`grep`、`webfetch`。
:::

---

## 按模型路由与激活条件总览

并非所有内置工具在每次对话里都会同时出现。OpenCode 会按**模型策略**、**可用模型类型**、**顶层配置**和**特性开关**动态装配工具列表。

### 1. 默认直连核心工具

| 工具 | 说明 | 激活条件 |
| --- | --- | --- |
| `read` | 读取文本文件、目录、图片、PDF 与音视频 | 默认启用 |
| `edit` | 精确查找替换修改文件 | 默认启用；**GPT-5+ 系列模型自动隐藏**，改用 `patch` |
| `write` | 新建或覆写整个文件 | 默认启用；**GPT-5+ 系列模型自动隐藏**，改用 `patch` |
| `patch` | 应用多文件补丁（新增/修改/删除/移动） | **仅 GPT-5+ 系列模型启用**（`gpt-*` 且非 `gpt-4*`、非 `oss`），其他模型自动隐藏 |
| `shell` | 在项目环境执行终端命令（原 v1 `bash`） | 默认启用 |
| `glob` | 按通配模式查找文件路径 | 默认启用；开启 `full_codemode` 时隐藏 |
| `grep` | 用 ripgrep 搜索文件内容 | 默认启用；开启 `full_codemode` 时隐藏 |
| `webfetch` | 抓取网页文本、Markdown 或 HTML | 默认启用；开启 `full_codemode` 时隐藏 |
| `websearch` | 联网搜索（已转正） | 默认启用；顶层设 `"websearch": false` 时隐藏 |
| `subagent` | 在子会话后台运行专门 Agent（原 v1 `task`） | 默认启用 |
| `skill` | 按 ID 加载 Skill 指令与资源目录 | 默认启用 |
| `question` | 向用户发起结构化选项提问 | 默认启用（`general` 子代理默认禁用） |

### 2. 默认启用的 Code Mode 工具集

| 命名空间 / 工具 | 说明 | 备注 |
| --- | --- | --- |
| `opencode.session.rename` / `interrupt` | 重命名或中断会话 | 默认启用 |
| `opencode.session.move` | 将会话切换到另一个目录 | 仅本地主机环境可用 |
| `opencode.worktree_create` / `worktree_list` / `worktree_remove` | 创建、列举、删除 Git Worktree | 仅本地主机环境可用；`worktree_remove` 复用 `edit` 权限 |
| `opencode.models` | 按类型（`chat`/`image`/`video`/`decision`）检索可用模型 | 默认启用 |
| `opencode.list_mcp_events` / `list_mcp_resources` / `read_mcp_resource` | 查询 MCP 推送事件与资源 | 默认启用 |
| `automation.create` / `list` / `pause` / `resume` / `delete` | 管理定时、Cron 与 MCP 事件自动化 | 顶层 `automations` 默认开启，设为 `false` 时注销 |
| `browser.*` | 驱动 OpenCode 桌面端内置浏览器 | 由内置 `@opencode/plugin-browser` 注册，权限动作统一为 `browser` |

### 3. 按可用模型自动注册（Code Mode）

| 工具 | 作用 | 自动注册条件 |
| --- | --- | --- |
| `generate_image` | 原生生成或编辑图片 | 已连接 Provider 含 `image` 模型，且未设 `experimental.image_generate: false` |
| `generate_video` | 原生生成视频 | 已连接 Provider 含 `video` 模型，且未设 `experimental.video_generate: false` |
| `classify` | 使用决策模型批量做结构化分类判断 | 已连接 Provider 含 `decision` 模型 |

### 4. 由特性开关控制的工具

这类工具在正式版默认关闭，需通过 `OPENCODE_FLAGS` 环境变量或 `opencode.json` 中的 `experimental` 字段开启。详细优先级与 opt-in 规则见 [实验性功能汇总](/appendix/experimental-features)。

| 工具 | 暴露方式 | 特性开关 | 说明 |
| --- | --- | --- | --- |
| `todowrite` | 直连 | `todo`（opt-in） | 更新会话待办清单 |
| `request_secret` | 直连 | `env_secrets`（opt-in） | 通过掩码只写界面向用户索取环境密钥 |
| `cancel` | 直连 | `full_codemode` | 取消运行中的后台任务或子代理 |
| `structured_output` | 直连 | `codemode_agents` | 仅由 Code Mode `agent()` 带 schema 派生的子会话可见 |
| `opencode.artifact_create` / `read` / `update` / `delete` | Code Mode | `artifacts` | 创建与管理交互式 HTML/静态产物 |
| `opencode.session.search` / `read` | Code Mode | `sqlite_fts` | 全文检索并读取历史会话内容 |
| `cd` 与 `machine.list` / `copy` / `move` / `forward` / `unforward` | Code Mode | `machines` | 跨机器切换路径、传文件与端口转发（`machine.*` 仅本机环境注册） |

---

## 配置与权限控制

### 配置文件边界：`opencode.json` vs `cli.json`

工具权限、输出截断、网络搜索、自动化与服务端特性开关都属于**服务端/项目配置**，应写在 `opencode.json(c)` 中（全局位于 `~/.config/opencode/opencode.json(c)`，项目内位于 `opencode.json(c)` 或 `.opencode/opencode.json(c)`）。

`~/.config/opencode/cli.json` 只负责终端和 TUI 界面偏好（如主题、快捷键、粘贴折叠、`rich_media`），**不要把工具权限或 `tool_output` 放进 `cli.json`**。修改 `opencode.json(c)` 后会自动热重载，不需要重启服务；如需手动强制刷新，可运行 `/reload`。

### 默认权限规则

并不是所有操作都「完全免确认」。在没有任何自定义规则时，OpenCode 的默认权限有几条内置安全护栏：

- 默认 Agent 规则允许大多数操作（`action: "*"`、`resource: "*"`、`effect: "allow"`），但读取 `*.env` 与 `*.env.*` 默认会触发 `ask` 确认（`*.env.example` 除外，默认 `allow`）。
- 文件读写、搜索或 `shell` 命令触及当前工作区外的路径时，会触发 `external_directory` 审批。
- 内置 `Plan` Agent 禁止修改 `~/.opencode/plan/*` 之外的文件；内置 `Explore` 子代理默认仅允许只读搜索相关工具。
- `artifact_publish` 属于显式授权动作，即便配置了通配 `allow` 也会先询问用户，除非显式命名该动作。

### 全局与按 Agent 配置（v2 原生写法）

在 `v2.5.1` 中，推荐使用顶层 **`permissions`**（复数）和 **`agents.<name>.permissions`** 规则数组控制工具开关与细粒度边界。规则按顺序求值，**最后一条匹配的规则生效**：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  // 全局权限规则：按顺序求值，最后匹配者生效
  "permissions": [
    { "action": "webfetch", "resource": "*", "effect": "allow" },
    { "action": "shell", "resource": "rm *", "effect": "deny" },
    { "action": "generate_image", "resource": "*", "effect": "deny" }
  ],
  // 按 Agent 覆盖权限
  "agents": {
    "plan": {
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" },
        { "action": "shell", "resource": "*", "effect": "ask" }
      ]
    }
  }
}
```

几个容易踩坑的权限动作映射：

- **`edit` 覆盖四种写操作**：`edit`、`write`、`patch` 以及 `opencode_worktree_remove` 共用 `action: "edit"`。禁止 `edit` 会同时把它们从模型工具清单中过滤掉。
- **Code Mode 命名空间工具的动作名**：扁平化为 `<namespace>_<tool>`（`.` 替换为 `_`），例如 `automation_create`、`opencode_session_move`；而 `browser.*` 全部统一使用 `action: "browser"`。
- **关闭 Code Mode**：如果配置 `{ "action": "execute", "resource": "*", "effect": "deny" }`，工具快照会自动把其余允许的 Code Mode 工具回退为直连工具。
- **组织/企业级强约束**：顶层 `policies`（如 `tool.use`、`experimental.tool.auto`、`experimental.permission.save`）可施加不可被普通保存授权绕过的硬策略，详见 [5.5 权限管控](/5-advanced/05-permissions)。

::: tip v1 的 `tools` 与 `permission` 写法仍兼容吗？
兼容。如果你手里还有 v1 时代的 `"tools": { "bash": false, "write": false }` 或 `"permission": { ... }` 配置，`v2.5.1` 加载时会自动转换为 `permissions` 规则数组，并把旧工具名映射为新动作名：`bash` → `shell`、`task` → `subagent`、`write`/`patch`/`apply_patch` → `edit`、`experimental_image_generate` → `generate_image`、`experimental_video_generate` → `generate_video`。但新写配置建议直接使用 v2 原生 `permissions`，避免混用造成优先级困惑。
:::

### 调整全局输出截断阈值：`tool_output`

当工具返回超长文本时，OpenCode 会把完整内容落盘到受管目录（`tool-output/`，默认保留 7 天），只把截断预览返回给模型。你可以在 `opencode.json` 中调整默认阈值（默认 2000 行 / 51200 字节即 50 KiB）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "tool_output": {
    "max_lines": 3000,
    "max_bytes": 81920
  }
}
```

---

## 核心内置工具详解

### shell（原 bash）

在项目或指定工作目录中执行终端命令，并返回合并后的标准输出与标准错误。

::: details AI 调用参数与运行机制

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `command` | string | 是 | 要执行的 shell 命令字符串 |
| `workdir` | string | 否 | 工作目录，默认当前会话工作目录 |
| `timeout` | number | 否 | 超时毫秒数，默认 `120000`（2 分钟）。超时后前台命令自动转入后台，后台命令会被终止 |
| `background` | boolean | 否 | 设为 `true` 时立即后台运行并返回 `shellID`，结束后自动通知，无需加 `&` |

**安全与运行机制**：
- **内置可移植扫描器（Portable shell scanner）**：不再依赖 `tree-sitter-bash`，静态解析命令中的子命令前缀（例如 `git status`、`docker ps`、`npm run` 等二词前缀，避免误放行整个 `docker`）与目录参数。
- **不可静态分析命令防护**：如果命令包含 `eval` 等动态执行写法导致扫描器无法分析，且当前策略配置了任何 `shell` 的 `deny` 规则，OpenCode 会直接报错拒绝执行；未配置 `deny` 规则时，也会触发通配 `external_directory` 检查且不允许保存为永久放行规则。
- **环境变量注入**：自动注入 `OPENCODE_SESSION_ID`。
- **大输出落盘**：完整输出写入后台文件，超限时返回截断尾部并附带 `fullOutputPath`。
- 在 `full_codemode` 模式下，Code Mode 里的 `shell` 工具省略了 `timeout` 和 `background` 参数，命令会一直运行到退出。

:::

### read

读取本地文件、目录、媒体文件，或读取 `skill://` 虚拟 URI 中的 Skill 资源。

::: details AI 调用参数与限制

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `path` | string | 是 | 文件或目录路径（支持相对路径、绝对路径或 `skill://` URI） |
| `offset` | number | 否 | 起始行号或目录条目序号（从 1 开始）；读取文本文件时支持负数从尾部倒数，目录不支持负数 |
| `limit` | number | 否 | 最多读取行数或条目数，默认并上限 `2000` |

**文本与目录规则**：
- 单页上限：`2000` 行（`MAX_READ_LINES`）或 `50 KiB`（`MAX_READ_BYTES`），文本每行带 `<行号>: ` 前缀。
- 超长单行保护：若单行本身超过 `50 KiB`，不会整行塞进上下文，而是返回前 `2000` 个字符的摘要（`EXCERPT_CHARS`）。
- 读取目录时按页返回条目列表，超过一页会给出下一页起始位置 `next`。
- **智能纠错**：路径不存在时，会在父目录或同目录按忽略大小写、同词干、子串与拼写近似度搜索相似名称并给出建议。

**多媒体支持**：
- 通过文件头魔数嗅探而非仅凭扩展名判断，支持图片（PNG、JPEG、GIF、WebP，不含 SVG）、PDF 以及主流音视频格式（WAV、MP3、AIFF、AAC、OGG、FLAC、M4A、MP4、MPEG、MOV、AVI、FLV、WebM、WMV、3GP）。
- 单个媒体文件上限 `20 MiB`（`MAX_MEDIA_INGEST_BYTES`），其他二进制文件会返回 `BinaryFileError`。

:::

### edit

通过查找并替换文本片段修改已有文件，权限动作归属 `edit`。

::: details AI 调用参数与匹配策略

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `path` | string | 是 | 要编辑的文件路径（相对或绝对路径） |
| `oldString` | string | 是 | 要查找替换的原始文本（不能为空，也不能与 `newString` 相同） |
| `newString` | string | 是 | 替换后的新文本 |
| `replaceAll` | boolean | 否 | 是否替换全部匹配，默认 `false`（此时必须唯一匹配） |

**v2.5.1 匹配与写入机制**：
- **三层匹配策略**：先在 LF 视图下做精确匹配；未命中时忽略排版引号、破折号与特殊空格变体再试；仍未命中则忽略每行尾空白逐行匹配。
- **换行符保真**：自动保留原文件的 LF / CRLF 换行风格（即使是混合换行符的文件也按匹配区域对齐保留）；只有当 `oldString` 与 `newString` 仅差 `\r` 时，才按精确字节修改换行符本身。
- **不再强制前置 `read`**：`v2.5.1` 移除了编辑前必须先调用 `read` 的硬性限制；写入前仍会生成 diff 预览并校验 `edit` 与外部目录权限。
- **写入后格式化**：写入成功并保留 UTF-8 BOM 后，会自动触发已启用的 [代码格式化器](/5-advanced/18-formatters)。提示：`v2.5.1` 源码中 `edit`/`write` 写入后的 LSP 诊断联动仍处于待接入状态。

:::

### write

创建新文件或整文件覆写已有文件，权限动作归属 `edit`。

::: details AI 调用参数与行为

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `path` | string | 是 | 目标文件路径（相对或绝对路径） |
| `content` | string | 是 | 完整文件内容 |

- 自动创建缺失的父目录，覆写时自动保留原有 UTF-8 BOM。
- 写入前生成 diff 预览并走 `edit` 权限校验（跨工作区时先校验 `external_directory`）。
- 写入完成后自动触发已启用的 [代码格式化器](/5-advanced/18-formatters)。局部修改已有文件时，AI 会优先选用 `edit`。

:::

### patch

使用补丁语法一次性对多个文件执行新增、修改、删除或移动操作，权限动作归属 `edit`。

::: details AI 调用参数与路由规则

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `patchText` | string | 是 | 包裹在 `*** Begin Patch` 与 `*** End Patch` 之间的完整补丁文本 |

- 支持 `*** Add File:`、`*** Delete File:`、`*** Update File:`（可附带 `*** Move to:` 重命名/移动）。
- **按模型自动切换**：`packages/core/src/tool/model-policy.ts` 为 GPT-5+ 系列模型自动启用 `patch` 并隐藏 `edit`/`write`；其他模型则使用 `edit`/`write` 并隐藏 `patch`。
- 应用补丁时会对涉及的所有路径加锁、逐项校验权限，并对每个新增/修改文件触发已启用的 [代码格式化器](/5-advanced/18-formatters)。

:::

### glob

按 glob 通配模式查找匹配的文件路径，底层使用 `ripgrep`。

::: details AI 调用参数与模式速查

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `pattern` | string | 是 | Glob 模式，如 `"**/*.ts"`、`"src/**/*.tsx"` |
| `path` | string | 否 | 搜索起始目录（相对路径），默认当前目录 |
| `hidden` | boolean | 否 | 是否包含隐藏文件与目录，默认 `false` |
| `limit` | number | 否 | 返回结果条数上限，默认 `100` |

| 模式 | 说明 | 示例 |
| --- | --- | --- |
| `*` | 匹配任意字符（不含 `/`） | `*.ts` |
| `**` | 匹配任意目录层级 | `src/**/*.ts` |
| `?` | 匹配单个字符 | `file?.ts` |
| `[abc]` | 匹配指定字符集 | `file[123].ts` |
| `{a,b}` | 匹配多个候选模式 | `*.{ts,tsx}` |

:::

### grep

使用 `ripgrep` 在文件内容中按正则或纯文本检索，返回匹配文件路径、行号与行预览。

::: details AI 调用参数与限制

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `pattern` | string | 是 | 正则表达式或纯文本（不能为空） |
| `path` | string | 否 | 搜索的文件或目录，默认当前目录 |
| `include` | string | 否 | 文件名过滤 glob，如 `"*.{ts,tsx}"` |
| `literal` | boolean | 否 | 设为 `true` 时按精确纯文本匹配而非正则，默认 `false` |
| `caseSensitive` | boolean | 否 | 是否区分大小写，默认 `true` |
| `limit` | number | 否 | 最大返回匹配行数，默认 `100` |

**截断保护**：
- 单行超过 `2000` 个字符（`MAX_LINE_CHARS`）时，围绕首个匹配位置截取窗口预览，避免整行压缩代码刷屏。
- 总输出受 `50 KiB` 字节预算保护，超出时在末尾提示缩小 `path` 或 `pattern`。

:::

### webfetch

以只读方式抓取指定 HTTP/HTTPS 网页内容，并转换为 Markdown、纯文本或原始 HTML。

::: details AI 调用参数与限制

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `url` | string | 是 | 以 `http://` 或 `https://` 开头的网址（禁止在 URL 中内嵌用户名/密码） |
| `format` | string | 否 | 返回格式：`markdown`（默认）、`text`、`html` |
| `timeout` | number | 否 | 超时秒数，默认 `30` 秒，上限 `120` 秒 |

**v2.5.1 安全与内容限制**：
- **仅支持文本内容**：接受 `text/*`、JSON、XML、JavaScript 等文本 MIME 类型；遇到图片或二进制文件会直接报错拒绝（与 v1 不同，`v2.5.1` 的 `webfetch` 不再将网页图片转为 base64 附件）。
- **手动跟踪重定向**：最多跟踪 `10` 次跳转（`MAX_REDIRECTS`），且每一跳目标 URL 都会重新校验 `webfetch` 的 `deny` 规则，防止被 302 绕过黑名单。
- 响应体大小上限 `5 MiB`（`MAX_RESPONSE_BYTES`）；遇到 Cloudflare 挑战时会自动降级 User-Agent 重试一次。

:::

### websearch

联网搜索实时资料，已从 v1 实验功能转正为默认内置工具。

::: details AI 调用参数与提供商配置

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `query` | string | 是 | 搜索查询词 |

- **无需 `OPENCODE_ENABLE_EXA`**：在 `opencode.json` 用顶层 `websearch` 配置提供商（内置支持 `exa`、`firecrawl`、`parallel`、`tavily`、`tinyfish`，或设为 `"random"` 随机轮换并在限流时切换）；设为 `false` 可彻底关闭。
- 未配置时，首次触发 `websearch` 会弹出交互表单让你选择允许（随机）、指定提供商或禁用。详细配置见 [5.23 Web 搜索](/5-advanced/23-web-search)。

:::

### subagent（原 task）

在独立子会话中派生专门 Agent 执行调研或并行子任务。

::: details AI 调用参数与后台机制

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `agent` | string | 是 | 要调用的子代理名称（如 `explore`、`general` 或自定义 subagent） |
| `description` | string | 是 | 3 到 5 个词的简短任务标签，用于界面展示 |
| `prompt` | string | 是 | 交给子代理的完整任务说明 |
| `model` | string | 否 | 仅在用户明确指定模型或变体时填写，格式 `"providerID/modelID"` 或 `"providerID/modelID#variant"` |
| `sessionID` | string | 否 | 向已有子代理（运行中或已结束）追加指令；省略则新建子会话 |

- **默认全程后台运行**：调用后立刻返回 `sessionID`，子代理进入空闲或完成新一轮工作时通过 `<background-result kind="subagent">` 自动通知主会话。
- **嵌套深度限制**：由 `experimental.subagent_depth` 控制，默认 `1`（主 Agent 可派生一层子代理，子代理不能继续套娃），详见 [3.4 目标驱动与后台并发](/3-workflow/04-goal-mode)。

:::

### skill

按需把指定 Skill 的指令正文与附属文件目录加载进当前对话上下文。

::: details AI 调用参数

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | string | 是 | 可用 Skill 的 ID（或用户显式提到的 Skill 标识） |

- 执行前会校验 `skill` 权限，支持本地目录 Skill 以及通过 MCP 扩展提供的虚拟 Skill（`skill://` 资源）。

:::

### question

在需求模糊或面临架构取舍时，向用户弹出结构化单选/多选卡片并等待答复。

::: details AI 调用参数与交互特性

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `questions` | array | 是 | 问题数组（至少 1 项），每项包含 `header`、`question`、`options`（`label`/`description`）及可选的 `multiple: true` |

- 界面会自动附带自由输入项（Type your own answer），支持多个问题间来回切换后统一提交。
- 主 Agent（`build`、`plan`）默认允许使用 `question`，内置 `general` 子代理默认禁用该工具。

:::

### 其他内置工具速览

- **原生生图与生视频（`generate_image`、`generate_video`）**：连上含图像/视频模型的 Provider 后自动在 Code Mode 中可用，后台异步执行并回报结果路径；用法见 [2.1d 多模态对话与交互式发布](/2-daily/01d-images)。
- **自动化任务（`automation.*`）**：创建、列举、暂停、恢复和删除定时、Cron 或 MCP 事件触发任务；用法见 [3.5 自动化任务](/3-workflow/05-automations)。
- **工作区与会话管理（`opencode.*`）**：包括 `worktree_create` / `worktree_list` / `worktree_remove`、`opencode.session.rename` / `move` / `interrupt`、`opencode.models` 及 MCP 资源/事件读取；Worktree 实战见 [5.25 Git Worktree](/5-advanced/25-git-worktree)。
- **桌面端内置浏览器（`browser.*`）**：在 OpenCode 桌面应用中打开网页或本地文件、操作标签页与读取页面状态。
- **实验性按需工具**：`todowrite`（`todo`）、`request_secret`（`env_secrets`）、`opencode.artifact_*`（`artifacts`）、`opencode.session.search`/`read`（`sqlite_fts`）、`cancel`（`full_codemode`）、`cd`/`machine.*`（`machines`），全部开关细节见 [实验性功能汇总](/appendix/experimental-features)。

---

## v1 → v2.5.1 工具变更与移除对照

如果你从 OpenCode v1 升级过来，下面这张对照表能帮你快速对齐变化：

| v1 工具 / 配置 | v2.5.1 状态 | 替代方案 |
| --- | --- | --- |
| `bash` | 更名为 `shell` | 参数去掉必填 `description`，新增 `background`；旧权限名 `bash` 自动兼容映射 |
| `task` | 更名为 `subagent` | 默认后台运行并自动回传；旧权限名 `task` 自动兼容映射 |
| `apply_patch` | 统一为 `patch` | 自动提供给 GPT-5+ 系列模型；旧权限名 `apply_patch` 自动映射到 `edit` |
| `list` | 已移除 | 使用 `read`（原生支持目录分页）或 `glob` |
| `multiedit` | 已移除 | 同一文件改多处时多次调用 `edit`、`replaceAll: true` 或使用 `patch` |
| `batch`、`experimental.batch_tool` | 已移除 | 依靠模型原生并行工具调用，或在 Code Mode `execute` 里用 `Promise.all` |
| `codesearch`、`OPENCODE_ENABLE_EXA` | `codesearch` 已移除，环境变量不再读取 | 使用已转正的 `websearch`（顶层 `websearch` 字段配置提供商） |
| `lsp`、`OPENCODE_EXPERIMENTAL_LSP_TOOL` | 已移除，环境变量不再读取 | `v2.5.1` 暂无独立 `lsp` 工具 |
| `plan_enter`、`plan_exit`、`OPENCODE_EXPERIMENTAL_PLAN_MODE` | 已移除 | 直接切换内置只读 `Plan` Agent 即可 |
| `todoread`、`todowrite` | `todoread` 已移除；`todowrite` 改为 opt-in | 需通过 `OPENCODE_FLAGS=todo` 或 `experimental.todo: true` 开启 `todowrite` |
| 顶层 `tools` 布尔表 | 保留自动兼容迁移 | 新配置推荐使用原生 `permissions` 规则数组 |

---

## 搜索工具内部实现与使用技巧

### ripgrep 与 `.ignore` 规则

`grep` 和 `glob` 底层均由 `ripgrep` 驱动，默认遵守 `.gitignore`，因此 `node_modules/`、`dist/` 等被忽略的目录不会出现在默认结果中。

如果希望 AI 搜索某些被 `.gitignore` 排除的构建产物或目录，可以在项目根目录创建 `.ignore` 文件放行：

```text
!dist/
!build/
```

### 按场景选对工具

| 你想做什么 | AI 会优先调用的工具 |
| --- | --- |
| 按文件名或目录结构找文件 | `glob`（或 `read` 读取目录列表） |
| 在本地源码里查符号、字符串或正则 | `grep`（支持 `literal: true` 精确纯文本） |
| 查第三方库最新 API、报错或官方说明 | `websearch` 搜索 + `webfetch` 抓取文档页 |

### 应对默认 `100` 条结果上限

`grep` 和 `glob` 默认最多返回 `100` 条记录（`DEFAULT_SEARCH_LIMIT`）。当 AI 提示结果被截断时，可以：

- 要求 AI 收窄 `path`（例如只搜 `src/auth/`）或加 `include`（例如 `"*.ts"`）；
- 提醒 AI 传入更大的 `limit`，或用 `literal: true` 精准匹配关键字；
- 复杂多步检索可直接让 AI 在 `execute`（Code Mode）或 `shell` 中组合过滤。

---

## 相关资源

- [5.5 权限管控](/5-advanced/05-permissions) - 细粒度权限规则、`--auto` 边界与 `policies`
- [5.7b MCP 进阶](/5-advanced/07b-mcp-advanced) - MCP 与 Code Mode 配合机制
- [5.13 自定义工具](/5-advanced/13-custom-tools) - 通过插件注册自己的工具
- [5.18 代码格式化器](/5-advanced/18-formatters) - `edit`/`write`/`patch` 写入后的自动格式化
- [5.23 Web 搜索](/5-advanced/23-web-search) - 配置 `websearch` 提供商与密钥
- [实验性功能汇总](/appendix/experimental-features) - 全部 22 个 `OPENCODE_FLAGS` 开关清单

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 内置工具插件总注册表 | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/internal.ts#L214-L289) | 214-289 |
| 工具快照、权限过滤与 Code Mode 路由 | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L619-L697) | 619-697 |
| `execute` 可用性判断 | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L911-L913) | 911-913 |
| 按模型隐藏与 `patch` 路由策略 | [`packages/core/src/tool/model-policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/model-policy.ts#L1-L38) | 1-38 |
| 默认 Code Mode 归属与命名规则 | [`packages/core/src/tool/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/runtime.ts#L377-L384) | 377-384 |
| `shell` 工具定义与超时/后台行为 | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L81) | 33-81 |
| Portable shell 权限扫描器 | [`packages/core/src/shell/permissions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/shell/permissions.ts#L9-L63) | 9-63 |
| `read` 工具与分页/媒体常量 | [`packages/core/src/tool/read-filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/read-filesystem.ts#L12-L21) | 12-21 |
| `edit` 工具与三层匹配策略 | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/edit.ts#L19-L35) | 19-35 |
| `edit` 视图匹配与行尾保真实现 | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/edit.ts#L176-L185) | 176-185 |
| `write` 工具定义 | [`packages/core/src/tool/plugin/write.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/write.ts#L15-L68) | 15-68 |
| `patch` 工具定义 | [`packages/core/src/tool/plugin/patch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/patch.ts#L20-L76) | 20-76 |
| `glob` 与 `grep` 搜索工具 | [`packages/core/src/tool/plugin/glob.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/glob.ts#L16-L29) | 16-29 |
| `grep` 参数与渲染截断 | [`packages/core/src/tool/plugin/grep.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/grep.ts#L17-L75) | 17-75 |
| `webfetch` 文本限制与重定向校验 | [`packages/core/src/tool/plugin/webfetch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/webfetch.ts#L13-L76) | 13-76 |
| `websearch` 工具定义 | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/websearch.ts#L13-L55) | 13-55 |
| `subagent` 工具定义 | [`packages/core/src/tool/plugin/subagent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/subagent.ts#L17-L57) | 17-57 |
| `skill` 工具定义 | [`packages/core/src/tool/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/skill.ts#L10-L45) | 10-45 |
| `question` 工具定义 | [`packages/core/src/tool/plugin/question.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/question.ts#L10-L61) | 10-61 |
| `todowrite` 实验工具与 `todo` 开关 | [`packages/core/src/tool/plugin/todo.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/todo.ts#L10-L58) | 10-58 |
| `opencode.*` 工作区与会话工具 | [`packages/core/src/tool/plugin/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/opencode.ts#L120-L252) | 120-252 |
| `browser.*` 桌面浏览器工具注册 | [`packages/plugin-browser/src/tools.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin-browser/src/tools.ts#L200-L224) | 200-224 |
| `tool_output` 输出截断默认常量 | [`packages/core/src/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool-output.ts#L13-L16) | 13-16 |
| 默认 Agent 权限（`.env` 询问规则） | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L61) | 48-61 |
| v1 `tools` 与旧工具名兼容迁移 | [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L29-L41) | 29-41 |

**关键常量**：
- `DEFAULT_TIMEOUT_MS = 120000`：`shell` 默认超时 2 分钟
- `MAX_READ_LINES = 2000` / `MAX_READ_BYTES = 51200` / `MAX_MEDIA_INGEST_BYTES = 20971520`：`read` 单页与媒体读取上限
- `DEFAULT_SEARCH_LIMIT = 100`：`glob` 与 `grep` 默认最大返回条数
- `MAX_RESPONSE_BYTES = 5242880` / `MAX_REDIRECTS = 10`：`webfetch` 响应体积与重定向上限
- `ToolOutput.MAX_LINES = 2000` / `ToolOutput.MAX_BYTES = 51200` / `ToolOutput.RETENTION = 7d`：通用工具输出截断与落盘保留期

</details>
