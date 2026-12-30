---
title: "5.5 权限管控"
subtitle: "v2 权限规则与托管策略配置"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.5"
duration: "20 分钟"
practice: "15 分钟"
level: "进阶"
description: "掌握 OpenCode v2 权限管控：用 permissions 有序规则数组控制 shell、edit、read 与 MCP 工具，吃透 --auto 边界与 policies 托管策略，并用 opencode api permission.saved.list 审计、撤销 Always allow 已保存授权。"
tags:
  - "权限"
  - "安全"
  - "permissions"
  - "policies"
  - "external_directory"
prerequisite:
  - "5.1a 配置基础"
  - "5.1b 配置进阶"
---

# 5.5 权限管控

> 💡 **一句话总结**：用 `permissions` 规则数组管住日常工具操作，用 `policies` 划出不可绕过的组织安全底线。本课对齐 OpenCode `v2.5.1` 源码。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/05-permissions-notes.mini.webp" alt="权限管控学霸笔记" data-zoom-src="/images/5-advanced/05-permissions-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 用 v2 原生复数 `permissions` 有序规则数组编写全局与细粒度规则
- 分清常用权限动作名（`shell`、`edit`、`read`、`subagent`、`external_directory`、`artifact_publish`、MCP 工具）与通配符规则
- 说清规则的匹配顺序、多资源聚合规则以及项目级持久化授权的工作方式
- 用 `opencode api permission.saved.list` 审计误点「始终允许」留下的持久规则，并用 `DELETE /api/permission/saved/<id>` 撤销或 `PATCH` 收紧
- 搞懂 `--auto` / `autoaccept` 在 TUI 与非交互 `opencode run` 里的真实权限边界
- 用最高优先级的 `policies` 约束 Provider、工具、MCP、Skill、插件和自动批准行为
- 顺利把旧版 v1 `permission` / `tools` 写法过渡到 v2

---

## 你现在的困境

- 担心 AI 直接跑 `rm -rf`、`git push --force` 或误读密钥文件
- 想把只读命令放行，但每次确认又太打断节奏
- 用 `opencode run --auto` 跑脚本或 CI，不确定哪些高危操作会不会被顺手放行
- 从 v1 升级到 `v2.5.1` 后，分不清该写单数 `permission` 还是复数 `permissions`，或者写了 `bash` 却匹配不到命令

---

## 什么时候用这一招

- 当你需要：给不同工具、文件路径和命令画清操作边界，或在团队与 CI 环境里强制执行安全策略
- 而且不想：靠「口头在提示词里嘱咐 AI 别乱改」来碰运气

---

## 权限决策与规则模型

### 三种效果（`effect`）

每条权限规则的决策结果只有三种：

| 效果 | 说明 |
| --- | --- |
| `allow` | 直接放行，不打断 |
| `ask` | 暂停并弹出审批，由用户决定 `once`、`always` 或 `reject` |
| `deny` | 直接拒绝，工具调用失败；若整个动作对所有资源都被拒绝，工具会直接从模型工具列表中隐藏 |

### 原生语法：复数 `permissions` 有序规则数组

在 `opencode.json(c)` 中，v2 原生配置键是**复数 `permissions`**，值是一个有序的规则对象数组，每条规则固定包含三个必填字段：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git *", "effect": "allow" },
    { "action": "shell", "resource": "git push *", "effect": "ask" },
    { "action": "shell", "resource": "rm -rf *", "effect": "deny" }
  ]
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `action` | string | 工具或权限动作名（如 `read`、`edit`、`shell`、`subagent`、`external_directory`、`artifact_publish`、MCP 工具名，或通配符 `*`） |
| `resource` | string | 资源匹配模式（文件路径、Shell 命令文本、URL、子代理 ID 等，支持 `*` 与 `?`） |
| `effect` | `"allow"` \| `"ask"` \| `"deny"` | 命中后的执行策略 |

::: info 🤔 为什么 v2 从对象改成了规则数组？
权限匹配依赖**书写顺序**。JSON 对象在规范层面并不保证键序稳定，跨工具序列化时可能打乱顺序；改成有序数组后，每条规则的位置明确且唯一，多层配置之间也能直接按加载顺序拼接。
:::

### 匹配优先级：后匹配覆盖先匹配

OpenCode 对 `permissions` 规则数组求值时，从后往前找**最后一条同时匹配 `action` 和 `resource` 的规则**（Last-Match-Wins）：

1. **常见写法**：宽泛的默认规则（`"resource": "*"`）写在**前面**，具体的例外规则写在**后面**。
2. **未命中兜底**：如果规则列表里一条都没匹配上，结果默认为 `ask`。
3. **多资源聚合**：当单次调用同时检查多个资源（比如串联命令 `git status && rm -rf tmp`，或 `patch` 一次改多个文件）时，先分别求值，再按 **`deny > ask > allow`** 取最严的结果——只要其中一个资源命中 `deny`，整次调用直接拒绝。

拿上面那段配置举个例子，执行 `git push origin main`：
- 命中 `{ action: "shell", resource: "*", effect: "ask" }`
- 命中 `{ action: "shell", resource: "git *", effect: "allow" }`
- 命中 `{ action: "shell", resource: "git push *", effect: "ask" }`（最后一条）
- 最终结果：**`ask`**。

### 多层权限与策略的生效顺序

一份权限请求在运行时会经过多层规则的联合判定，从低优先级到高优先级如下：

```text
1. 默认规则（Agent.Info.default：*: allow，.env 读操作为 ask）
       ↓ 追加覆盖
2. 内置 Agent 规则（如 Plan 禁止编辑 ~/.opencode/plan/* 以外路径）
       ↓ 追加覆盖
3. 全局与项目顶层 permissions（按 9 层配置顺序拼接，项目在全局之后）
       ↓ 追加覆盖
4. Agent 专属 agents.<name>.permissions
       ↓ 追加覆盖
5. 会话级 session.permissions（运行时附着规则）
       ↓ 仅对 ask 兜底（fallback）
6. 项目级已保存授权（点击 Always allow 落入 SQLite，绝不覆盖 deny）
       ↓ 最高优先级强约束
7. 托管策略 policies（受管目录/MDM > 组织集成 > 远程 > 全局 > 项目）
```

> 关于主配置的 9 层发现与加载顺序，详见 [5.1a 配置基础](/5-advanced/01a-config-basics) 和 [5.1b 配置进阶](/5-advanced/01b-config-advanced)。

### 通配符、路径展开与大小写规则

| 规则特性 | 行为说明 |
| --- | --- |
| `*` | 匹配零个或多个任意字符（包含换行符） |
| `?` | 匹配正好一个字符 |
| 尾部 ` *`（空格 + 星号） | 编译为可选参数后缀 `( .*)?`，因此 `"git *"` 既匹配 `"git status"`，也匹配不带参数的 `"git"` |
| 路径分隔符 | 匹配前统一把 `\` 归一化为 `/`，同一份规则可跨平台使用 |
| `~` 与 `$HOME` 展开 | 仅对路径类动作（`read`、`edit`、`external_directory`）自动展开为主目录；`shell` 规则是原始命令文本，不会自动展开 |
| 大小写敏感度 | `read`、`edit`、`external_directory` 在 macOS 和 Windows 上默认忽略大小写（防止 `.ENV` 绕过 `*.env`），Linux 及 POSIX 沙箱保持大小写敏感 |

---

## v1 旧写法兼容说明（`permission` / `tools`）

如果你手里还有 OpenCode v1 时代的配置，不用立刻推倒重写：`v2.5.1` 的配置规范化器会自动兼容旧写法，并在同一份文件里按 **`tools` → `permission` → `permissions`** 的顺序拼接（原生 `permissions` 排在最后，优先级最高）：

```jsonc
// v1 旧写法（仍兼容，加载时自动转换）
{
  "permission": {
    "edit": "ask",
    "bash": {
      "*": "ask",
      "git *": "allow"
    }
  }
}
```

会自动展开为等价的 v2 原生规则数组：

```jsonc
// v2 原生写法（推荐）
{
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git *", "effect": "allow" }
  ]
}
```

兼容转换时，旧工具名会自动映射到 v2 动作名：

| v1 工具 / 权限名 | v2 动作名 | 说明 |
| --- | --- | --- |
| `bash` | `shell` | 终端命令执行 |
| `task` | `subagent` | 派生子代理 |
| `write`、`patch`、`apply_patch` | `edit` | 所有文件修改统一归入 `edit` |
| `experimental_image_generate` | `generate_image` | 原生生图工具 |
| `experimental_video_generate` | `generate_video` | 原生生视频工具 |

::: warning 写原生 `permissions` 数组时，务必使用 v2 新动作名
`bash` → `shell`、`task` → `subagent`、`write`/`patch` → `edit` 这类改名**只发生在旧键 `permission` / `tools` 的迁移过程中**（原生 `permissions` 仅对旧媒体工具名 `experimental_image_generate` / `experimental_video_generate` 做重命名）。如果你在 `permissions` 数组里写了 `"action": "bash"`，它匹配不到任何工具。

另外，v1 的环境变量 `OPENCODE_PERMISSION` 在 `v2.5.1` 中已不再读取；需要命令行临时覆盖权限时，改用 `OPENCODE_CONFIG_CONTENT='{"permissions":[...]}'`。
:::

---

## 常用权限动作（`action`）清单

在 `v2.5.1` 中，所有权限动作都统一写成 `{ "action": "...", "resource": "...", "effect": "..." }`，不再像 v1 那样区分「支持对象语法」和「仅支持简单语法」。

### 核心内置工具动作

| `action` | 涵盖范围 | `resource` 匹配内容 | 备注 |
| --- | --- | --- | --- |
| `read` | `read` 工具（文件、目录、媒体、Skill 资源） | 项目内相对路径、项目外绝对路径或 `skill://...` | 默认 `*.env` / `*.env.*` 为 `ask`，`*.env.example` 为 `allow` |
| `edit` | `edit`、`write`、`patch` 与 `opencode_worktree_create` / `worktree_remove` | 项目内相对路径或项目外绝对路径 | 禁止 `edit` 会同时限制文件写入与工作树增删（`v2.7.0` 起 `worktree_create` 亦校验 `edit`） |
| `shell` | `shell` 工具（原 `bash`） | 静态扫描拆分后的单条子命令文本 | 触发目录切换时还会先校验 `external_directory` |
| `glob` | `glob` 工具 | 传入的 glob `pattern` | - |
| `grep` | `grep` 工具 | 传入的检索 `pattern` | - |
| `webfetch` | Code Mode `fetch()` 外部网页抓取与媒体 URL 读取（独立 `webfetch` 工具已于 `v2.7.0` 移除） | 完整 URL | 每次 HTTP 重定向跳转都会重新校验 `deny` 规则；自定义 Agent 若拒绝 `execute` 将无法直接抓取 URL |
| `websearch` | `websearch` 工具 | 搜索查询词 `query` | 顶层设 `"websearch": false` 可彻底关闭 |
| `subagent` | `subagent` 工具（原 `task`） | 目标子代理 ID（如 `explore`、`general`） | 被 `deny` 的子代理会从工具描述的可用列表中移除 |
| `skill` | `skill` 工具（及读取 `skill://` 资源） | Skill ID（MCP 来源 Skill 同时校验 `<id>` 与 `<id>@<version>`） | 被 `deny` 的 Skill 会从 `<available_skills>` 中隐藏 |
| `question` | `question` 工具 | `"*"` | 内置 `general` 子代理默认拒绝 |

### 安全边界、产物与扩展动作

| `action` | 涵盖范围 | `resource` 匹配内容 | 备注 |
| --- | --- | --- | --- |
| `external_directory` | 访问项目工作区之外的本地目录或远端机器路径 | 目标目录 glob（如 `/tmp/*`） | 见下方「外部目录访问控制」一节 |
| `artifact_publish` | 发布交互式静态产物（`opencode.artifact_*`） | `<destination>:<visibility>` | **显式授权动作**：不吃 `action: "*"` 的 `allow`，必须显式指名放行 |
| `execute` | Code Mode JavaScript 沙箱入口 | `"*"` | 设为全 `deny` 时，允许的 Code Mode 工具会自动回退为直连工具；内置 `explore` 于 `v2.7.0` 起默认允许 `execute` |
| `opencode_api` | Code Mode 通过 `fetch("opencode:///api/...")` 调用白名单 OpenCode API（`v2.7.0` 新增） | 路由模式（如 `POST /api/session`） | 独立于 `shell` 规则；内置 `plan` 默认拒绝；跨目录请求同时校验 `external_directory`；锁定型自定义 Agent 建议显式配置 |
| `browser` | 桌面端内置浏览器全部 `browser.*` 工具 | 浏览器操作资源 | 默认受插件保护关闭，仅桌面端附加标签页后按会话放行 |
| `generate_image` / `generate_video` | 原生生图、生视频工具 | 模型引用（如 `google/gemini-3-pro-image`） | 指定输出路径落盘时还会校验 `edit` 与 `external_directory` |
| `<namespace>_<tool>` | Code Mode 命名空间内置工具 | 各工具自定义资源（如 `opencode_read_mcp_resource` 匹配 `<server>:<uri>`） | 命名空间里的 `.` 统一替换为 `_`，例如 `automation_create`、`opencode_list_mcp_events` |
| `<server>_<tool>` | MCP 服务器暴露的外部工具 | `"*"` | 服务器名和工具名中的非 `[a-zA-Z0-9_-]` 字符统一替换为 `_`；可用 `github_*` 管控整台 MCP 服务器 |
| `todowrite` | 待办清单工具（实验性 opt-in） | `"*"` | 仅在开启 `todo` 特性开关后注册 |

> 📝 **相对 v1 已移除的动作**：`v2.5.1` 已移除 `list`、`todoread`、`codesearch`、`lsp`、`plan_enter`、`plan_exit` 工具；`doom_loop` 在核心运行时也无自动触发逻辑。全部内置工具明细见 [5.17 内置工具](/5-advanced/17-tools)。

### 控制 MCP 工具权限示例

假设你在 `mcp.servers` 中配置了名为 `github` 的服务器，想允许只读查询但每次写操作前确认，同时彻底禁用删库工具：

```jsonc
{
  "permissions": [
    { "action": "github_*", "resource": "*", "effect": "ask" },
    { "action": "github_get_*", "resource": "*", "effect": "allow" },
    { "action": "github_list_*", "resource": "*", "effect": "allow" },
    { "action": "github_delete_*", "resource": "*", "effect": "deny" }
  ]
}
```

如果想从根源上禁用某台 MCP 服务器的连接（连目录都不拉取），直接在顶层 `policies` 中配置 `mcp.use` 即可，见下文「托管策略 `policies`」。

---

## 默认规则与外部目录访问控制

### 开箱默认规则

每个 Agent 在加载用户配置之前，起点规则都来自 `Agent.Info.default`：

```jsonc
// 源码默认基线（packages/schema/src/agent.ts）
[
  { "action": "*", "resource": "*", "effect": "allow" },
  { "action": "read", "resource": "*.env", "effect": "ask" },
  { "action": "read", "resource": "*.env.*", "effect": "ask" },
  { "action": "read", "resource": "*.env.example", "effect": "allow" }
]
```

在这条基线之上，OpenCode `v2.5.1` 自带几道默认护栏：

1. **`.env` 读取询问**：读取 `*.env` 或 `*.env.*` 文件会先弹窗询问（`ask`），而不是直接拒绝；示例文件 `*.env.example` 允许直接读取。
2. **`artifact_publish` 强制显式授权**：`artifact_publish` 属于源码中的 `explicitActions`。就算命中了前面的 `{ "action": "*", "resource": "*", "effect": "allow" }`，也不会自动放行，必须有显式指名 `"action": "artifact_publish"` 的 `allow` 规则（或用户点击「始终允许」保存对应目标）才免询问。
3. **内置 Agent 各自约束**：`plan` 禁止编辑 `~/.opencode/plan/*` 之外的文件；`general` 禁用 `question` 与 `subagent`；`explore` 只放行读、搜、只读 Shell 与外部目录查询。完整矩阵与定制细节见 [5.2c Agent 权限与安全](/5-advanced/02c-agent-permissions)。
4. **内置浏览器默认关闭**：`BrowserPlugin` 在配置加载后追加拒绝规则，避免未附加浏览器的会话擅自操控桌面浏览器。

### 外部目录访问控制（`external_directory`）

当 `read`、`edit`、`write`、`patch`、`shell`（如 `cd ..` 或访问外部工作目录）以及图片/视频落盘触及**当前工作目录和项目 Git 根目录之外的路径**时，`FileAccess` 会先发起一条 `action: "external_directory"` 权限检查，资源为目标目录的 `<dir>/*`（若目标是文件则取其父目录）。

::: tip 注意 v2.5.1 的默认行为变化
在 v1 中，内置默认规则把 `external_directory` 设成了 `ask`。在 `v2.5.1` 中，因为 `Agent.Info.default` 起点是 `{ action: "*", resource: "*", effect: "allow" }` 且未额外追加 `external_directory: ask`，所以**开箱默认不会对项目外目录弹窗拦截**。

如果你希望恢复「访问项目外目录先询问」或「严禁跨出项目目录」的安全习惯，只需在 `permissions` 中显式加上规则：
:::

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    // 默认访问项目外目录先询问
    { "action": "external_directory", "resource": "*", "effect": "ask" },
    // 允许常用外部目录（支持 ~ 和 $HOME 自动展开）
    { "action": "external_directory", "resource": "/tmp/*", "effect": "allow" },
    { "action": "external_directory", "resource": "~/shared-docs/*", "effect": "allow" },
    // 系统敏感目录直接拒绝
    { "action": "external_directory", "resource": "/etc/*", "effect": "deny" },
    { "action": "external_directory", "resource": "~/.ssh/*", "effect": "deny" }
  ]
}
```

---

## Shell 命令静态扫描与匹配机制

`v2.5.1` 内置了全新的**可移植 Shell 扫描器（Portable Shell Scanner）**，同时支持 POSIX / Bash / Zsh 与 PowerShell，不再依赖 v1 的 `tree-sitter-bash` 与旧版 Arity 前缀表。

### 1. 规则匹配时看什么

运行 `shell` 命令前，扫描器会把复合命令（`&&`、`||`、`;`、管道 `|`、命令替换等）拆成独立子命令，逐条检查权限：

- **命令内容**：每条子命令的完整文本作为 `shell` 动作的 `resource` 去匹配规则。例如执行 `git status --short && npm run test`，会同时对 `git status --short` 和 `npm run test` 求值，只要其中一条是 `deny` 就整体拦截。
- **目录参数**：`cd`、`chdir`、`pushd`、`Set-Location` 等切换目录命令的目标路径会被提取出来，先走 `external_directory` 权限校验。

### 2. 点击「始终允许」时保存什么前缀

当你对一条 `shell` 请求选择 `always` 时，OpenCode 不会盲目放行整条 `docker *` 或整个 `git *`，而是通过 `ShellParse.prefix()` 自动生成安全前缀：

| 类别 | 常见程序举例 | 执行的命令 | 点击 `always` 保存的模式 |
| --- | --- | --- | --- |
| 默认 1 词 | `rm`、`cat`、`curl`、`chmod` | `rm -rf dist` | `rm *` |
| 2 词程序（`TWO_WORD`） | `git`、`docker`、`npm`、`pnpm`、`yarn`、`bun`、`cargo`、`go`、`kubectl`、`terraform`、`brew`、`pip`、`python` | `git status --short`<br>`docker ps -a` | `git status *`<br>`docker ps *` |
| 3 词子命令（`THREE_PAIR`） | `npm run`、`pnpm run`、`yarn run`、`bun run`、`docker compose`、`git config`、`git remote`、`git stash`、`kubectl rollout`、`cargo run`、`terraform workspace` | `npm run test`<br>`docker compose up -d` | `npm run test *`<br>`docker compose up *` |
| 3 词程序（`THREE_WORD`） | `aws`、`az`、`doctl`、`gcloud`、`gh`、`sfdx` | `gh pr view 42` | `gh pr view *` |

### 3. 不可静态分析命令防护（防 `eval` 绕过）

如果一条命令使用了 `eval` 或其他动态拼接写法，导致扫描器无法在执行前静态拆分出子命令：

- **只要当前策略里存在任意一条 `shell` 的 `deny` 规则**：OpenCode 会直接报错（`UnverifiableError`）拒绝执行，防止通过 `eval` 绕过你的禁止规则。
- **即使没有任何 `shell` 的 `deny` 规则**：也会额外强制检查 `external_directory: ["*"]` 与 `shell: [原始命令]`，且**不允许保存为 `always` 规则**（只能单次审批）。

### 实用 `shell` 权限配置示例

```jsonc
{
  "permissions": [
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git status *", "effect": "allow" },
    { "action": "shell", "resource": "git diff *", "effect": "allow" },
    { "action": "shell", "resource": "git log *", "effect": "allow" },
    { "action": "shell", "resource": "npm run test *", "effect": "allow" },
    { "action": "shell", "resource": "npm run lint *", "effect": "allow" },
    { "action": "shell", "resource": "rm -rf *", "effect": "deny" },
    { "action": "shell", "resource": "sudo *", "effect": "deny" }
  ]
}
```

> 💡 别忘了尾部 ` *` 的特性：`"git status *"` 既能匹配 `git status`，也能匹配 `git status --short`。

<AdInArticle />

---

## 审批决策：`once` / `always` / `reject`

当请求最终判定为 `ask` 时，界面会弹出审批卡片，提供三种回复决策（`Permission.Reply`）：

| 决策 | 实际行为 | 作用范围 |
| --- | --- | --- |
| `once` | 仅批准当前这一次调用 | 仅本次调用，不写入数据库 |
| `always` | 批准本次调用，并把工具建议的 `save` 模式写入项目 SQLite `permission` 表；同时自动放行队列中其余已满足新规则的非强制（非 `required`）请求 | **整个当前项目跨会话持久生效** |
| `reject` | 拒绝本次调用，并连带拒绝同一助手消息批次内的其余待审批请求 | 仅当前步骤/批次 |

### `always` 的真实持久化边界

和 v1「仅当前会话有效」不同，`v2.5.1` 的 `always` 会通过 `PermissionSaved` **按项目持久化到 SQLite 数据库**，重开会话依然生效。同时它有两重安全护栏：

1. **按工具收缩保存粒度**：
   - `shell` 只保存安全命令前缀（如 `git status *`）；不可静态分析的命令没有 `save` 字段，无法点「始终允许」。
   - `webfetch` 通过 `Permission.site()` 只保存目标站点来源（如 `https://docs.example.com` 与 `https://docs.example.com/*`），不会因为放行一篇文章就放开整个互联网。
   - MCP 来源的 `skill` 保存带版本号的 `<id>@<version>`，远程 Skill 一旦更新版本就会重新请求确认。
   - `external_directory` 保存目标外部目录 glob（若该路径位于另一个项目根目录内，则保存那个外部项目根的 `*`）。
2. **`fallback` 语义**：已保存授权只用于结算原本会 `ask` 的请求，**绝不会覆盖任何 `deny` 规则**；如果托管策略 `policies` 对该资源配置了 `experimental.permission.save: deny`，OpenCode 会隐藏「始终允许」并忽略之前保存过的记录。

### 已保存授权是「隐藏的一层」：先搞清它盖住了什么

把 `fallback` 的源码语义（`packages/core/src/permission/policy.ts` 的 `evaluateRule`）翻译成人话只有一句：

> **凡是落到 `ask` 的请求——无论是你显式写的 `ask` 规则，还是没写规则时的默认 `ask`——都会先去查当前项目已保存的授权，命中就直接 `allow`。只有 `deny` 与 `allow` 不会被改写。**

也就是说：**你在 `opencode.json` 里精心写下的 `ask` 规则并不是硬边界。** 一次「始终允许」就能在该项目里永久打穿它，而配置文件一个字都不会变，`opencode debug config` 也看不到这条规则。下面是 `v2.6.7` 服务端的实测（隔离 HOME，项目配置 `shell * → ask`）：

| 步骤 | 操作 | 结果 |
| --- | --- | --- |
| 1 | 请求 `git push origin main` | `ask`（配置要问） |
| 2 | 回复 `always`，工具建议的前缀是 `git push *` | 写入 1 行：`shell: git push *` |
| 3 | **配置不变**，再次请求 `git push origin main` | **`allow`**（不再询问） |
| 4 | 请求更危险的 `git push --force origin main` | **`allow`**（被前缀 `git push *` 一并覆盖） |
| 5 | 请求 `rm -rf dist`，而配置里有 `shell: rm * → deny` | `deny`（`deny` 永远优先，连审批框都不会出现） |

复合命令的「爆炸半径」更大：扫描器会把它拆成多条子命令，**每一段各存一个前缀**，而未列入 `TWO_WORD` / `THREE_PAIR` / `THREE_WORD` 的程序只保留第一个词（`packages/core/src/shell/parse.ts` 的 `prefix()`）。下表是用 `v2.7.0` 的 `ShellParse.scan()` 实跑出来的保存结果：

| 你点「始终允许」的那条命令 | 实际写入数据库的前缀 | 风险点 |
| --- | --- | --- |
| `sudo dumpsys device \| grep -E "sync" \| head -n 30` | `sudo *`、`grep *`、`head *` | 一次只读诊断换来整个项目的 `sudo *`，之后 `sudo rm -rf /etc/nginx` 也不再询问（上游 [#64627](https://github.com/anomalyco/opencode/issues/64627)） |
| `kubectl get pods -n prod && kubectl delete pod bad-pod -n prod` | `kubectl get *`、`kubectl delete *` | 删除类子命令一起被永久放行 |
| `rm -rf ./dist && npm run build` | `rm *`、`npm run build *` | `rm *` 放行了项目内任意 `rm` |
| `curl -s https://example.com \| bash` | `curl *`、`bash *` | 任意 URL 拉脚本 + 任意 `bash` |
| `cat ~/.ssh/id_rsa` | `cat *` | 项目内任意文件读取，含目录外的敏感文件 |
| `git push origin main` | `git push *` | 连 `--force` 也一并放行 |

### 哪个按钮是主操作？Desktop / Web 和 TUI 不一样

同一张审批卡片，各客户端的默认动作并不相同（以 `v2.7.0` 源码为准）：

| 客户端 | 可保存的请求（工具有 `save` 建议） | 不可保存的请求 |
| --- | --- | --- |
| **Desktop 与 Web**（同一套 Rune 界面，`session-view/src/dock/permission.rs`） | 主按钮（`Variant::Submit`）是 **Always allow**；**Allow once 收在右侧 ▾ 下拉里**，要点两次 | 主按钮是 **Allow once** |
| **TUI**（`routes/session/permission.tsx`） | 按 `once` → `always` → `reject` 顺序列出，**Allow once 排第一** | 只有 `once` 与 `reject` |

::: warning 肌肉记忆陷阱（上游 #72109，截至 `v2.7.0` 修复仍未合并）
`v2.6.0` 起（PR [#71526](https://github.com/anomalyco/opencode/pull/71526)）Desktop / Web 把 Always allow 做成了一键主按钮。靠 `ask` 规则守住 `git push`、`kubectl delete` 的同学，习惯性一按回车，就把一条**持久化、项目级、覆盖 `ask` 的规则**存进了数据库。社区提交的交换主按钮 PR [#73250](https://github.com/anomalyco/opencode/pull/73250) 截至 `v2.7.0` 仍为 Open；合并之前，审批高危命令请先点 ▾ 选 **Allow once**。
:::

### 审计与撤销：`opencode api permission.saved.*`

截至 `v2.7.0`，TUI 与 Desktop **都没有**查看或撤销已保存授权的界面（上游 [#74037](https://github.com/anomalyco/opencode/issues/74037) 正在征集 Permission editor），官方文档也只说了一句「Review broad approvals and remove those no longer needed」。真正的入口是三个 HTTP 接口（`packages/protocol/src/groups/permission.ts`），用 `opencode api` 子命令直接调用即可：

```bash
# 1. 列出某个项目已保存的全部授权（务必带上项目绝对路径，原因见下）
opencode api permission.saved.list --param 'location[directory]=/abs/path/to/project'
# 等价写法：opencode api get '/api/permission/saved?location[directory]=/abs/path/to/project'

# 2. 撤销某一条（id 形如 psv_xxx，来自上一步）
opencode api delete /api/permission/saved/psv_2c4b7de39001vxjZb63abWXwUW
# 等价写法：opencode api permission.saved.remove --param id=psv_2c4b7de39001vxjZb63abWXwUW

# 3. 不想全撤、只想收紧：把 git push * 改成只放行 main 分支
opencode api patch /api/permission/saved/psv_2c4b4323c002UbbH6rEI4lqIsi \
  --data '{"resource":"git push origin main *"}'

# 也可以按项目 id 过滤：--param projectID=<id>（项目 id 与路径的对应见 opencode api get /api/project）
```

返回结构（实测 `v2.6.7`）：

```json
{
  "data": [
    {
      "id": "psv_2c4b7de39001vxjZb63abWXwUW",
      "projectID": "5ac5bfb2fad234bf5549f57c3c09867159c0210d",
      "action": "shell",
      "resource": "sudo *",
      "time": { "created": 1798596714041, "updated": 1798596714041 }
    }
  ]
}
```

实测要点：

- **持久到进程重启之后**：`time.created` 在 `opencode serve` 重启后依然存在，撤销前它会一直生效。
- **撤销立即生效**：删掉 `sudo *` 后，同一条 `sudo rm -rf /etc/nginx` 立刻回到 `ask`。
- **`PATCH` 用于收紧而非撤销**：把 `git push *` 改成 `git push origin main *` 后，`git push --force origin main` 重新需要确认，而 `git push origin main` 继续免询问。
- 服务器设置了密码时（显式 `--hostname` / `--port` 启动会打印 `server password`），需加 `OPENCODE_PASSWORD=<密码>`；连接指定服务用 `--server http://127.0.0.1:<port>`。
- **list 出来是空的？先检查 Location。** 不带 `location[directory]` 时接口查的是**服务器自己的默认目录**（后台服务由谁、在哪个目录启动就算哪里），与你终端所在位置无关——实测服务在别的目录启动后，不带参数的 `permission.saved.list` 对该项目返回 `{"data":[]}`，加上 `--param 'location[directory]=<项目绝对路径>'` 才列出真实记录。

#### 企业 / 共享机器：直接禁掉「始终允许」

多台开发机或 CI 跑同一个仓库时，与其事后撤销，不如用托管策略 `policies` 把保存行为关掉：按钮会直接消失，历史记录也会被忽略（`packages/core/src/managed-policy.ts` 的 `saveDenied`）：

```jsonc
{
  "policies": [
    // 对 shell 整体禁用保存；也可以只禁某个资源，如 "shell:sudo *"
    { "action": "experimental.permission.save", "resource": "shell:*", "effect": "deny" }
  ]
}
```

### 拒绝时的两种模式

- **直接拒绝（不填反馈）**：抛出 `Permission.DeclinedError`，直接中止当前轮次，模型不会继续在同一轮里换花样硬试。
- **拒绝并附带反馈**：抛出 `Permission.CorrectedError`，你的文字说明会作为工具错误返回给模型，模型会按你的要求调整方案后继续当前轮次。

---

## 自动批准模式（`--auto`）的真实边界

在命令行启动标准 TUI 或运行非交互任务时，可以使用公开参数 `--auto`：

```bash
# 标准 TUI 临时开启自动批准（不改写 cli.json）
opencode --auto

# 非交互脚本 / CI 任务开启自动批准
opencode run --auto "运行单元测试并修复失败用例"
```

此外，还有两点需要了解：
- **隐藏兼容别名**：CLI 同样接受 `--yolo` 与 `--dangerously-skip-permissions`，效果与 `--auto` 完全一致；新脚本请统一使用 `--auto`。`opencode mini` 不提供 `--auto` 参数。
- **TUI 持久设置**：在 `~/.config/opencode/cli.json` 中设置 `"session": { "permissions": "autoaccept" }`，可让 TUI 默认开启自动批准（命令行传入 `--auto` 时优先覆盖该设置，详见 [5.1b 配置进阶](/5-advanced/01b-config-advanced)）。

### 不同模式下的权限处理对照

| 请求类型 | `opencode run`（无 `--auto`） | `opencode run --auto` | TUI `opencode --auto` / `autoaccept` |
| --- | --- | --- | --- |
| 命中 `permissions` 的 `allow` | 直接执行 | 直接执行 | 直接执行 |
| 命中 `permissions` 的 `deny` 或 `policies` 的 `tool.use: deny` | **服务端直接拒绝** | **服务端直接拒绝** | **服务端直接拒绝** |
| 普通 `ask` 请求（如默认 `.env` 询问、配置了 `ask` 的命令） | **自动 `reject`**（附反馈让模型跳过） | **自动回复 `once` 放行**（不落库） | **自动回复 `once` 放行**（不落库） |
| 强制确认请求（`metadata.required = true`，来自 `policies` 的 `experimental.tool.auto: deny`） | **自动 `reject`** | **仍然自动 `reject`** | **仍然弹窗等待人工确认** |

::: warning 划重点：别把普通 `ask` 当成 `--auto` 下的硬护栏
看懂上面这张表能避开一个大坑：`--auto` 在客户端收到 `permission.asked` 事件时，判断条件是 **`input.auto && request.metadata?.required !== true`**。

这意味着：
- 你在 `permissions` 里写的**普通 `ask` 规则**（包括默认的 `*.env` 询问）在 `--auto` 下会被自动按 `once` 批准；
- 只有 **`deny` 规则**（`permissions` 或 `policies` 的 `tool.use`）会直接拒绝执行；
- 如果你想让某个操作在日常可确认、但在 `--auto` / `autoaccept` 下**绝不自动批准**，必须通过 `policies` 配置 **`experimental.tool.auto: deny`**！
:::

---

## 托管策略 `policies`：最高优先级安全护栏

当个人项目或企业团队需要「不可被本地 `opencode.json`、Agent 配置、`always` 缓存或 `--auto` 绕过」的强制策略时，使用顶层 **`policies`**。

### 为什么 `policies` 比 `permissions` 更强

1. **反向层序优先**：`permissions` 是越晚加载越优先（项目覆盖全局）；`policies` 恰恰相反，**越权威的层越优先**：
   **系统受管目录 / macOS MDM 偏好 > 组织集成下发策略（如 OpenCode Console）> 远程 `.well-known/opencode` > 全局配置 > 项目配置**。
   同一份配置文件内部，依然遵循「后匹配覆盖先匹配」（所以把通配 `deny` 放前面，具体 `allow` 放后面）。
2. **无法在仓库里关掉**：策略执行插件 `opencode.config.policy` 位于核心的 `guarded` 保护列表，项目配置写 `"-opencode.config.policy"` 不会生效。
3. **直接拦截工具与生态资源**：不仅能在工具执行时拦截 `tool.use`，还会在加载阶段直接移除被禁用的 Provider、MCP、Skill 和外部插件。

### `policies` 支持的 `action` 列表

每条策略格式为 `{ "action": "...", "resource": "...", "effect": "allow" | "deny" }`（仅支持 `allow` 和 `deny`）：

| `action` | `resource` 格式 | 说明 |
| --- | --- | --- |
| `provider.use` | Provider ID（如 `openai`、`anthropic`） | 允许或禁用模型提供商（v1 的 `enabled_providers` / `disabled_providers` 会自动转为该策略） |
| `tool.use` | `<tool>:<resource>`（如 `shell:rm -rf *`、`edit:.github/*`） | 组织级强制工具访问控制，优先级高于任何 `permissions` 与已保存授权 |
| `experimental.tool.auto` | `<tool>:<resource>` | `deny` 强制每次确认（标记 `required: true`），禁绝 `--auto`、`autoaccept` 与「始终允许」自动通过 |
| `experimental.permission.save` | `<tool>:<resource>` | `deny` 关闭「始终允许」并忽略已保存的授权记录（不改变原本已 `allow` 的调用） |
| `mcp.use` | MCP 服务器名称 | 允许或禁止连接指定 MCP 服务器 |
| `skill.use` | Skill ID | 允许或禁止加载指定 Skill |
| `plugin.use` | 插件包名、Git/URL 或绝对路径 | 允许或禁止加载外部插件（`v2.5.0+` 执行严格来源校验，详见 [5.1b 配置进阶](/5-advanced/01b-config-advanced)） |
| `websearch.use` | 搜索提供商 ID（如 `exa`、`tavily`） | 控制允许使用的联网搜索后端 |
| `integration.connect` / `integration.use` | 集成 ID 或 `<integration>#<account>` | 控制允许连接与下发资源的集成账号 |
| `experimental.server.pair` | `"*"` | `deny` 禁用设备配对、跨机连接与远端访问隧道 |

### 企业 / 团队级 `policies` 示例

```jsonc
// 建议放入系统受管配置目录（如 Linux /etc/opencode/opencode.jsonc、
// macOS /Library/Application Support/opencode/opencode.jsonc、
// Windows <系统盘>\ProgramData\opencode\opencode.jsonc）或全局配置
{
  "$schema": "https://opencode.ai/config.json",
  "policies": [
    // 1. 只允许公司审批通过的 Provider
    { "action": "provider.use", "resource": "*", "effect": "deny" },
    { "action": "provider.use", "resource": "anthropic", "effect": "allow" },
    { "action": "provider.use", "resource": "amazon-bedrock", "effect": "allow" },

    // 2. 硬性禁止危险 Shell 命令与直接改 CI 密钥配置
    { "action": "tool.use", "resource": "shell:rm -rf /*", "effect": "deny" },
    { "action": "tool.use", "resource": "shell:curl * | sh*", "effect": "deny" },

    // 3. 禁止对 git push 与 npm publish 自动批准（--auto 下会拒绝，TUI 下必须手点）
    { "action": "experimental.tool.auto", "resource": "shell:git push *", "effect": "deny" },
    { "action": "experimental.tool.auto", "resource": "shell:npm publish *", "effect": "deny" },

    // 4. 禁止把 .env 读取保存为“始终允许”
    { "action": "experimental.permission.save", "resource": "read:*.env*", "effect": "deny" },

    // 5. 外部插件白名单（v2.5.0+ 严格校验）
    { "action": "plugin.use", "resource": "*", "effect": "deny" },
    { "action": "plugin.use", "resource": "@acme/*", "effect": "allow" },

    // 6. 关闭远端配对隧道
    { "action": "experimental.server.pair", "resource": "*", "effect": "deny" }
  ]
}
```

> 📝 若在 `policies` 里配置了任意 `tool.use` 或 `experimental.tool.auto` 的 `shell:*` 拒绝规则，当模型尝试运行无法被扫描器静态分析的命令（如 `eval`）时，系统也会强制将其标记为 `required: true` 要求人工确认，防止借动态脚本绕过托管策略。

---

## 常见场景配置模板

### 1. 严格保护敏感文件与外部目录

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    // 禁止读取常见密钥与凭证文件
    { "action": "read", "resource": "*.env", "effect": "deny" },
    { "action": "read", "resource": "*.env.*", "effect": "deny" },
    { "action": "read", "resource": "*.env.example", "effect": "allow" },
    { "action": "read", "resource": "*.key", "effect": "deny" },
    { "action": "read", "resource": "*.pem", "effect": "deny" },
    { "action": "read", "resource": "credentials/*", "effect": "deny" },

    // 禁止越出项目目录，仅放行临时目录
    { "action": "external_directory", "resource": "*", "effect": "deny" },
    { "action": "external_directory", "resource": "/tmp/*", "effect": "allow" }
  ]
}
```

### 2. 日常开发半自动配置

放行常规代码读写与安全测试命令，高风险操作逐次确认：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git status *", "effect": "allow" },
    { "action": "shell", "resource": "git diff *", "effect": "allow" },
    { "action": "shell", "resource": "git log *", "effect": "allow" },
    { "action": "shell", "resource": "pnpm test *", "effect": "allow" },
    { "action": "shell", "resource": "pnpm run lint *", "effect": "allow" },
    { "action": "shell", "resource": "git push *", "effect": "ask" },
    { "action": "shell", "resource": "rm -rf *", "effect": "deny" },
    { "action": "external_directory", "resource": "*", "effect": "ask" }
  ]
}
```

### 3. CI / `opencode run --auto` 安全基线

在 CI 中使用 `opencode run --auto` 时，把不想被自动执行的写操作或发布命令明确写进 `tool.use: deny` 或 `experimental.tool.auto: deny`：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "allow" },
    { "action": "edit", "resource": ".github/workflows/*", "effect": "deny" },
    { "action": "shell", "resource": "*", "effect": "allow" },
    { "action": "shell", "resource": "git push *", "effect": "deny" },
    { "action": "shell", "resource": "npm publish *", "effect": "deny" }
  ],
  "policies": [
    { "action": "experimental.tool.auto", "resource": "artifact_publish:*", "effect": "deny" }
  ]
}
```

---

## 权限排查与踩坑提醒

配置行为和预期不一致时，按这两步直接查运行时真相：

```bash
# 1. 查看所有已加载的配置文档（从低优先级到高优先级），核对 permissions 与 policies
opencode debug config

# 2. 查看每个 Agent 最终合并后的完整 permissions 规则数组
opencode debug agents
```

如果旧配置里有被跳过的字段，可先用 `opencode debug paths log` 找到日志目录，在 `opencode.log` 中搜索 `configuration normalization diagnostic`。详见 [5.22 调试与诊断工具](/5-advanced/22-debugging)。

### 常见踩坑对照

| 现象 | 原因 | 解决方法 |
| --- | --- | --- |
| `permissions` 里写了 `bash` / `task` 规则完全不生效 | 工具名自动改写只发生在旧键 `permission`/`tools` 迁移时 | 原生 `permissions` 数组必须用 `shell`、`subagent`、`edit` |
| 具体规则被通用规则盖掉 | 后匹配覆盖先匹配，顺序写反了 | 把 `"resource": "*"` 放前面，具体规则放后面 |
| 访问项目外文件不再弹出确认框 | `v2.5.1` 默认规则起点为 `*: allow`，未默认把 `external_directory` 设为 `ask` | 显式追加 `{ "action": "external_directory", "resource": "*", "effect": "ask" }` |
| 设了 `permissions` 里 `git push *` 为 `ask`，结果 `opencode run --auto` 还是放行了 | `--auto` 会自动批准普通 `ask`，只拦 `deny` 和 `required: true` | 在 `policies` 中加 `{ "action": "experimental.tool.auto", "resource": "shell:git push *", "effect": "deny" }` 或直接 `deny` |
| 写了 `*: allow`，发布产物仍每次弹窗 | `artifact_publish` 属于 `explicitActions`，不吃通配符放行 | 显式写出 `"action": "artifact_publish"` 的 `allow` 规则 |
| 含 `eval` 的命令直接报错被拦 | 配置了任意 `shell` `deny` 规则时，扫描器拒绝不可静态分析命令 | 改写为静态命令，避免 `eval` 等动态拼接 |
| 之前点过一次「始终允许」，新会话居然也没再问，`opencode.json` 里明明写的是 `ask` | `always` 按项目持久化到 SQLite，并以 `fallback` 形式结算（覆盖）你显式写的 `ask` 规则；配置文件与 `opencode debug config` 都看不到它 | `opencode api permission.saved.list` 审计，`opencode api delete /api/permission/saved/<psv_id>` 撤销；要禁止持久化，用 `policies` 配置 `experimental.permission.save: deny` |
| Desktop 里手一滑就把高危命令「始终允许」了 | `v2.6.0` 起 Desktop / Web 的主按钮是 Always allow，Allow once 在 ▾ 菜单里（上游 #72109） | 立刻用上面的命令撤销；审批高危命令前先点 ▾ 选 Allow once |
| 设了 `OPENCODE_PERMISSION` 环境变量没效果 | 该变量在 v2 已移除 | 改用 `OPENCODE_CONFIG_CONTENT='{"permissions":[...]}'` 或写入配置文件 |
| 改了 `opencode.json` 担心没生效 | 主配置支持热重载，但 JSON 语法错误会导致整份文件跳过 | 运行 `opencode debug config` 校验文件是否在列表中，必要时执行 `/reload` |

---

## 本课小结

你学会了：

1. **v2 原生权限模型**：复数 `permissions` 有序规则数组 `{ action, resource, effect }`，遵循**后匹配覆盖先匹配**，多资源按 `deny > ask > allow` 聚合
2. **真实动作名与通配符**：`shell`、`edit`、`read`、`subagent`、`external_directory`、`artifact_publish`（显式授权）、`execute`、`browser` 及 `<server>_<tool>` MCP 工具名，以及尾部 ` *` 与路径大小写规则
3. **内置默认与外部目录**：开箱保护 `*.env` / `*.env.*`（默认 `ask`，`*.env.example` 为 `allow`），按需显式收紧 `external_directory`
4. **Shell 可移植扫描器**：拆分复合命令、提取目录参数、按 `TWO_WORD`/`THREE_PAIR`/`THREE_WORD` 生成 `always` 安全前缀、拦截不可验证的 `eval`
5. **审批与 `--auto` 边界**：`once` 单次放行、`always` 项目级持久化（`fallback` 不覆盖 `deny`）、`reject` 区分直接停轮与反馈纠偏；`--auto` 不越过 `deny` 与 `policies` 的 `experimental.tool.auto: deny`
6. **托管策略 `policies`**：反向层序最高优先级，统一锁住 Provider、工具、MCP、Skill、插件、自动批准与远程配对

---

## 相关资源

- [5.2c Agent 权限与安全](/5-advanced/02c-agent-permissions) - Agent 级 `agents.<name>.permissions`、Markdown frontmatter、`plan` 与 `subagent` 隔离
- [5.1a 配置基础](/5-advanced/01a-config-basics) - 主配置 9 层加载顺序与 `opencode debug config`
- [5.1b 配置进阶](/5-advanced/01b-config-advanced) - 多层合并规则与 `plugin.use` 严格校验
- [5.17 内置工具](/5-advanced/17-tools) - 全部内置工具参数与 Code Mode 路由
- [配置详解](/appendix/config-ref) - 顶层配置与 `policies` 完整参考

---

## 下一课预告

> 下一课我们学习 [5.6a 主题系统](./06a-themes)，了解如何在 `~/.config/opencode/cli.json` 里切换 34 款 TUI 内置主题、配置自适应 `system` 模式与自定义配色。

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `Permission.Effect`、`Rule`、`Ruleset`、`Reply` Schema | [`packages/schema/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/permission.ts#L42-L67) | 42-67 |
| 默认 Agent 规则（`*: allow` 与 `.env` 询问保护） | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L61) | 48-61 |
| 规则匹配顺序（`matchLast`）、`fallback`、`evaluateAll` 与 `explicitActions` | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission/policy.ts#L58-L148) | 58-148 |
| 路径类动作（`pathActions`）与跨平台大小写敏感度 | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission/policy.ts#L10-L43) | 10-43 |
| 通配符匹配（`*`、`?` 与尾部 ` *`） | [`packages/core/src/util/wildcard.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/util/wildcard.ts#L4-L15) | 4-15 |
| 运行时权限评估、`policies` 优先级、`once`/`always`/`reject` 处理 | [`packages/core/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission.ts#L217-L294) | 217-294, 392-454 |
| `webfetch` 站点级保存模式（`Permission.site`） | [`packages/core/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission.ts#L145-L149) | 145-149 |
| 项目级持久化授权（`PermissionSaved` 与 SQLite 表） | [`packages/core/src/permission/saved.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission/saved.ts#L58-L83) / [`sql.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission/sql.ts#L7-L20) | 58-83 / 7-20 |
| 已保存授权以 `fallback` 结算 `ask`（覆盖显式 `ask`，不改写 `deny` / `allow`） | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/permission/policy.ts#L122-L157) / [`permission.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/permission.ts#L345-L356) | `v2.7.0` 122-126, 153-157 / 345-356 |
| `PermissionSaved.list` / `add` / `update` / `remove` | [`packages/core/src/permission/saved.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/permission/saved.ts#L58-L112) | `v2.7.0` 58-112 |
| 审计 / 撤销 / 收紧接口 `GET`·`PATCH`·`DELETE /api/permission/saved` | [`packages/protocol/src/groups/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/protocol/src/groups/permission.ts#L43-L90) | `v2.7.0` 43-90 |
| `opencode api` 子命令（operationId 或 `method path`、`--param`、`--data`） | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/cli/src/commands/commands.ts#L133-L147) / [`handlers/api.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/cli/src/commands/handlers/api.ts#L18-L49) | `v2.7.0` 133-147 / 18-49 |
| 复合命令逐段保存前缀（`prefix()` 默认只留第一个词） | [`packages/core/src/shell/parse.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/shell/parse.ts#L219-L236) / [`permissions.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/shell/permissions.ts#L52-L62) | `v2.7.0` 219-236, 639-644 / 52-62 |
| `experimental.permission.save` → `saveDenied()` 隐藏按钮并忽略历史记录 | [`packages/core/src/managed-policy.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/managed-policy.ts#L103-L116) | `v2.7.0` 103-116 |
| Desktop / Web 主按钮为 Always allow，Allow once 在 ▾ 菜单 | [`packages/desktop/crates/session-view/src/dock/permission.rs`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/desktop/crates/session-view/src/dock/permission.rs#L700-L711) / [`apps/desktop/src/session/timeline/permission/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/desktop/apps/desktop/src/session/timeline/permission/mod.rs#L146-L152) | `v2.7.0` 700-711 / 146-152 |
| TUI 审批选项顺序 `once` → `always` → `reject` | [`packages/tui/src/routes/session/permission.tsx`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/tui/src/routes/session/permission.tsx#L251-L258) | `v2.7.0` 251-258 |
| 直接拒绝终止轮次 vs 附带反馈继续 | [`packages/core/src/session/runner/step.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/step.ts#L352-L361) | 352-361, 412-417 |
| 外部目录解析与 `external_directory` 授权边界 | [`packages/core/src/file-access.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-access.ts#L248-L336) | 248-336 |
| `~` / `$HOME` 仅对路径类动作展开 | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L111-L132) | 111-132 |
| Portable Shell 扫描器、安全前缀（`TWO_WORD`/`THREE_PAIR`/`THREE_WORD`） | [`packages/core/src/shell/parse.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/shell/parse.ts#L33-L145) | 33-145, 212-239, 638-643 |
| 不可静态分析命令防护（`UnverifiableError`） | [`packages/core/src/shell/permissions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/shell/permissions.ts#L9-L63) | 9-63 |
| `artifact_publish` 显式授权检查 | [`packages/core/src/tool/plugin/artifact.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/artifact.ts#L188-L198) | 188-198 |
| MCP 工具命名（`<server>_<tool>`）与权限检查 | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L28-L30) / [`runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/runtime.ts#L377-L382) | 28-30, 105-111 / 377-382 |
| 全量 `deny` 工具从快照中隐藏与 `execute` 回退 | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L621-L642) | 621-642, 912-913 |
| CLI `--auto` / `--yolo` / `--dangerously-skip-permissions` 参数定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L49-L59) | 49-59, 77, 469 |
| `opencode run --auto` 权限处理与 `required` 边界 | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L97-L113) | 97-113 |
| TUI `--auto` / `autoaccept` 自动批准与 `required` 弹窗 | [`packages/tui/src/context/permission.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/context/permission.tsx#L13-L15) / [`session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L229-L231) | 13-15 / 229-231, 309-325 |
| `policies` Schema 定义 | [`packages/schema/src/config/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/policy.ts#L24-L66) | 24-66 |
| `policies` 反向层序与 `tool.use` / `experimental.tool.auto` / `saveDenied` | [`packages/core/src/managed-policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/managed-policy.ts#L10-L100) | 10-100 |
| 受管策略优先加载与 `ConfigPolicyPlugin` 保护 | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L340-L367) / [`internal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/internal.ts#L291-L293) | 340-367 / 291-293 |
| `provider.use` / `websearch.use` / `mcp.use` / `skill.use` 策略执行 | [`packages/core/src/config/plugin/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/policy.ts#L55-L96) | 55-96 |
| `plugin.use` 严格来源校验 | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/module.ts#L47-L75) | 47-75 |
| v1 `permission` / `tools` 兼容规范化与旧工具名映射 | [`packages/core/src/v1/config/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/permission.ts#L5-L42) / [`normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L195-L205) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L29-L41) | 5-42 / 195-205, 562-611 / 29-41 |

**关键常量**：
- `pathActions = ["external_directory", "read", "edit"]`（`core/src/permission/policy.ts`）：支持 `~`/`$HOME` 展开与平台路径大小写规则的动作集合
- `explicitActions = ["artifact_publish"]`（`core/src/permission/policy.ts`）：不接受通配符 `allow`、必须显式指名放行的动作集合
- `guarded = new Set([OpencodePlugin.id, ConfigPolicyPlugin.Plugin.id])`（`core/src/plugin/internal.ts`）：禁止被仓库配置关闭的核心策略插件集合

**关键函数**：
- `PermissionPolicy.evaluate()` / `evaluateAll()`：执行后匹配优先求值与 `deny > ask > allow` 多资源聚合
- `ManagedPolicy.statements()` / `toolPolicy()`：按反向层序收集托管策略，执行 `tool.use` 与 `experimental.tool.auto` 最高优先级裁决
- `ShellPermissions.requests()` / `ShellParse.scan()`：静态解析 Shell 子命令、提取外部目录参数并阻断不可验证命令

</details>
