---
title: 5.7b MCP 进阶
subtitle: 连接池、OAuth、事件推送与权限管理
course: OpenCode 中文实战课
stage: 第五阶段
lesson: "5.7b"
duration: 24 分钟
practice: 20 分钟
level: 进阶
description: 掌握 OpenCode v2 MCP 进阶实战：涵盖跨目录连接池、OAuth 认证、MCP Push Events 与 /automation 联动、Code Mode 编排、工具权限管理与常用服务配置。
tags:
  - MCP
  - 连接池
  - OAuth
  - 权限管理
  - 事件推送
  - OpenCode v2
prerequisite:
  - 5.7a MCP 基础
  - 5.5 权限管控
---

# 5.7b MCP 进阶

> 💡 **一句话总结**：在 OpenCode v2.5.1 中配好跨项目连接池、OAuth 认证、MCP 事件推送联动 `/automation`、工具权限与 Code Mode 编排，让多项目协作又快又稳。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/07b-mcp-advanced-notes.mini.webp" alt="MCP进阶学霸笔记" data-zoom-src="/images/5-advanced/07b-mcp-advanced-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 配置 **MCP 跨项目/跨目录连接池**，避免同时开多个仓库或 Worktree 时产生几十上百条重复连接
- 用 `opencode mcp auth` 或 `/mcps` 完成远程 MCP 的 OAuth 认证与凭据管理
- 用 `opencode.list_mcp_events` 发现 MCP 推送事件，并在 `/automation` 中搭起事件驱动工作流
- 按全局或按 Agent 精细管控 MCP 工具权限与 Code Mode 暴露方式
- 配置 Sentry、Context7、Postgres 等常用 MCP 服务

---

## 跨项目/跨目录连接池（v2.2.6 / v2.5.0）

同时打开五六个代码仓库或 Git Worktree 时，如果每个目录都连了相同的几个远程 MCP（比如 GitHub、Linear、Sentry），传统逐目录独立建连会一口气拉起几十甚至上百条长连接，不仅拖慢启动、占用内存，还很容易把远程网关打到限流。

OpenCode 在 `v2.2.6` 引入共享连接池基础，并在 **`v2.5.0`** 正式默认启用远程 MCP 连接池（`McpPool`）。

```text
未启用连接池：
  项目 A ─▶ 独立连接 1 ─┐
  项目 B ─▶ 独立连接 2 ─┼─▶ 同一个远程 MCP 服务器（重复握手、容易限流）
  项目 C ─▶ 独立连接 3 ─┘

启用连接池（v2.5.0 远程默认）：
  项目 A ─┐
  项目 B ─┼─▶ McpPool 单一共享连接 ─▶ 远程 MCP 服务器
  项目 C ─┘   （最后一个目录关闭后自动释放）
```

### 远程 MCP 与本地 MCP 的默认策略对比

| 维度 | 远程 MCP（`type: "remote"`） | 本地 MCP（`type: "local"`） |
|------|----------------------------|----------------------------|
| **`pool` 默认值** | **`true`**（v2.5.0 起默认跨目录共享） | **`false`**（默认每目录各自启子进程） |
| **协议要求** | 需协商到 MCP **`2026-07-28`** 协议（默认 `protocol: "auto"` 自动探测） | 同样需要 `2026-07-28` 协议；`legacy` 永不共享 |
| **额外条件** | 未启用企业 `identity` 令牌（使用 `identity` 时出于账号隔离永不池化） | 必须运行在宿主机本地环境，且**必须配置固定 `cwd`** |
| **降级行为** | 旧协议或服务端拒绝共享握手（如强制需要 `roots`）时自动降级为私有连接 | 未设固定 `cwd` 时各目录键不同，记日志告警并回退逐目录运行 |

### 1. 远程 MCP：默认共享，按需用 `"pool": false` 退回独立连接

在 `v2.5.0+` 中，只要多个目录里的远程 MCP 配置拥有完全相同的行为指纹（URL、请求头指纹、OAuth 配置、当前激活凭据 ID、超时、协议、`codemode` 等；服务器别名可以不同），并且服务端支持 `2026-07-28` 协议，OpenCode 就会自动复用同一条底层连接。最后一个持有该连接的目录关闭时，连接自动关闭释放。

如果你明确希望某个远程 MCP 按项目目录各自保持独立连接（例如服务端按连接维护会话态），显式设为 `"pool": false` 即可：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "my-stateful-remote": {
        "type": "remote",
        "url": "https://mcp.example.com/mcp",
        "pool": false // 退回逐目录独立连接
      }
    }
  }
}
```

::: info 旧版服务器会自动兼容吗？
会的。当远程服务器只支持 `2025-11-25` 及以前的旧协议，或者在共享握手时拒绝无 `roots` 的客户端，OpenCode 会把该配置指纹标记为不可共享，自动透明回退到当前目录的私有连接，后续同进程内再次打开也不会重复探测。如果你已经确认它是老协议服务，也可以直接写 `"protocol": "legacy"` 跳过探测。
:::

### 2. 本地 MCP：默认独立，如何开启共享连接池

本地 MCP 子进程经常会读写当前工作目录，因此 OpenCode 默认保持 `"pool": false`，每个目录起自己的进程。

如果你有**无状态、跨项目通用**的本地 MCP（如通用查询工具或公共知识检索），希望多个项目复用同一个本地进程，需要同时配置两项：

1. 显式开启 `"pool": true`
2. 设置**固定的 `"cwd"`**（绝对路径或 `~`）

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "shared-local-tools": {
        "type": "local",
        "command": ["npx", "-y", "my-stateless-mcp"],
        "cwd": "~",    // 固定工作目录，保证多项目算出相同的共享池键
        "pool": true   // 开启宿主机跨目录共享
      }
    }
  }
}
```

::: warning 别漏掉固定的 `cwd`
本地连接池的共享键包含解析后的 `cwd`。如果你只写了 `"pool": true` 却没设 `cwd`，每个项目都会解析成自己的目录路径，共享键永远对不上，OpenCode 会在日志中提示 `mcp pool ignored: local server has no fixed cwd`，最终还是每个目录各启一个进程。另外，运行在隔离沙箱 workspace 里的本地 MCP 也不会跨环境共享。
:::

---

## OAuth 认证

远程 MCP 服务器默认支持 OAuth 2.1 认证流程：

1. 连接收到 401 响应时标记为 `needs_auth`，等待用户触发登录
2. 客户端注册按以下优先级自动选择：
   - 配置了 `oauth.client_id`：直接使用静态预注册客户端
   - 未配置 `oauth.redirect_uri`、服务器支持 CIMD（Client ID Metadata Document）且允许公开客户端：直接使用 OpenCode 的公开客户端元数据（`https://opencode.ai/oauth/opencode/client.json`），无需动态注册
   - 否则：走**动态客户端注册（RFC 7591 DCR）**
3. 登录完成后，Token 按 `服务器名 + URL` 的独立集成 ID 存储在本地 SQLite 全局凭据库（`~/.local/share/opencode/opencode.db`，文件权限 `0o600`），多进程加锁自动刷新（到期前 30 秒主动续期），**认证完成后自动触发重连，无需重启 OpenCode**

### 自动认证

大多数现代远程 MCP 无需填写任何 `oauth` 字段：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "my-oauth-server": {
        "type": "remote",
        "url": "https://mcp.example.com/mcp"
      }
    }
  }
}
```

### 预注册客户端

如果服务器不支持 CIMD 或动态注册，或者你需要指定回调端口、Scope 或自定义授权元数据地址，在 `oauth` 中按 v2 蛇形字段配置：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "my-oauth-server": {
        "type": "remote",
        "url": "https://mcp.example.com/mcp",
        "oauth": {
          "client_id": "{env:MY_MCP_CLIENT_ID}",
          "client_secret": "{env:MY_MCP_CLIENT_SECRET}",
          "scope": "tools:read tools:execute",
          "callback_port": 19876,
          "redirect_uri": "http://127.0.0.1:19876/callback",
          "auth_server_metadata_url": "https://auth.example.com/.well-known/oauth-authorization-server"
        }
      }
    }
  }
}
```

> 所有 `oauth` 子字段均可选，按需填写即可；v1 的驼峰键名（如 `clientId`）仅在旧版扁平写法 `mcp.<name>` 中由兼容层自动迁移支持，使用 v2 的 `mcp.servers.<name>` 结构时请统一使用蛇形键名（写 `clientId` 会被忽略）。

### 管理命令与 TUI 面板

OpenCode `v2.5.1` 的 CLI 提供了 4 个 `mcp` 子命令：

```bash
# 查看当前目录所有 MCP 服务器及连接状态
opencode mcp list

# 触发远程 MCP 服务器的 OAuth 登录（不传名称时打开交互选择器）
opencode mcp auth my-oauth-server

# 移除指定服务器存储的 OAuth 凭据
opencode mcp logout my-oauth-server

# 快速往配置文件写入本地或远程 MCP 服务器
opencode mcp add my-server --url https://mcp.example.com/mcp
```

在 TUI 对话中也可以直接输入 `/mcps` 查看状态、一键重连或登录；在 Desktop 应用里则可在设置的 **Extensions → MCPs**（中文界面为 **扩展 → MCP**）子标签页完成登录和开关控制。

### 服务器状态图标

`opencode mcp list` 输出中的状态图标与含义：

| 图标 | 状态 | 说明 |
|------|------|------|
| `✓` | `connected` | 已连接，工具可用 |
| `○` | `pending` / `disabled` | 正在连接，或已禁用（`disabled: true`） |
| `⚠` | `needs authentication` | 需要 OAuth 登录或凭据已失效 |
| `✗` | `failed: <原因>` | 连接失败或已断线，附带错误详情 |

**示例输出**：

```text
✓ context7         connected
○ disabled-server  disabled
✗ failed-server    failed: Connection timeout
✓ filesystem       connected
⚠ sentry           needs authentication
```

### 网关请求头与 OAuth 同时使用

如果网关要求额外的请求头，而 MCP 服务器仍需 OAuth 登录，请保持 OAuth 开启，把网关要求的请求头写入 `mcp.servers.<name>.headers`。从 `v2.6.5` 起，OpenCode 只在与 MCP 服务器同源（协议、主机和端口都相同）的 OAuth 请求中附加这些头。遇到同名请求头时，以 OAuth 请求自身的值为准。

例如，服务器地址是 `https://mcp.example.com/mcp` 时，向 `https://mcp.example.com/token` 换取令牌会带上网关请求头，向 `https://auth.example.com/token` 发出的请求则不会。

### 禁用 OAuth

如果远程服务器只用 API Key 或自定义请求头认证，无需 OAuth 登录，可以显式关闭 OAuth。

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "my-api-key-server": {
        "type": "remote",
        "url": "https://mcp.example.com/mcp",
        "oauth": false,
        "headers": {
          "Authorization": "Bearer {env:MY_API_KEY}"
        }
      }
    }
  }
}
```

---

## MCP 事件推送（Push Events）与自动化联动

以前想让 AI 在外部系统出事时第一时间介入（例如 CI 构建失败、监控告警、仓库收到新 PR），只能靠定时轮询，既浪费请求又有延迟。

在 OpenCode `v2.5.1` 中，只要远程或本地 MCP 服务器协商到 `2026-07-28` 协议并声明了 **MCP Events 扩展**（`io.modelcontextprotocol/events`，实验性扩展），OpenCode 就可以直接订阅服务器的主动推送事件流，并与内置的 `/automation` 调度引擎无缝联动。

### 1. 用 `opencode.list_mcp_events` 发现可监听事件

OpenCode 内置了 `opencode.list_mcp_events` 工具（权限动作 `opencode_list_mcp_events`）。你只要在对话里问一句：

```text
帮我看看 github 这个 MCP 服务器支持哪些可以监听的推送事件
```

AI 会调用 `opencode.list_mcp_events({ server: "github" })`，工具会自动**筛选支持 `push` 或 `poll` 投递模式的事件**（`v2.7.0` 起自动化优先走 `push` 推送，服务器只提供 `poll` 时回退到轮询；仅支持 `webhook` 的事件需要外部回调，不会列出），并返回每个事件的完整定义：

- `server`：配置的 MCP 服务器名
- `event`：事件名称
- `description`：事件用途说明
- `args`：订阅过滤参数的 JSON Schema（例如仓库名、分支名、环境名）
- `data`：每次推送携带载荷的 JSON Schema

### 2. 在 `/automation` 中监听 MCP 事件触发

摸清事件名称和过滤参数后，直接用 `/automation` 就能建一条事件驱动的值班任务：

```text
/automation 监听 github MCP 的 workflow_failed 事件（过滤仓库 my-org/my-app，分支 main），每次触发时分析失败日志并把根因发回当前会话
```

底层执行时有几条关键机制帮你兜底：

- **显式授权**：事件型自动化必须在本地会话里创建，并弹出 **`opencode_watch_mcp_event`** 权限审批（按服务器名维度授权）。
- **断线续传与去重**：事件流带心跳检测和断线指数退避重连，持久化最后成功处理的游标（`cursor`），并记住最近 100 条 `eventId` 防止回放重复触发。
- **没有 push 就回退轮询（`v2.7.0`）**：事件监听优先订阅服务器的 `events/stream` 推送流；服务器对某个事件只声明了 `poll` 投递时，调度器自动改走 `events/poll` 轮询并沿用同一套游标，`list_mcp_events` 也会把这些事件一并列出来（[#75813](https://github.com/anomalyco/opencode/pull/75813)）。
- **可接零 Token 哨兵脚本**：如果你只关心特定级别的事件，可以在 `/automation` 里搭配 `code` 动作，先在沙箱脚本里检查 `input.event.data`，命中条件才返回 `send` 唤醒 AI。

> 想了解 `event` 触发器的完整字段、32 KiB 载荷保护、防提示词注入隔离以及 CI/告警联动实战模板，请看专门的课程：[自动化任务：`/automation` 定时与事件触发](/3-workflow/05-automations)。

---

<AdInArticle />

## 工具权限管理

MCP 工具的权限动作名统一使用 `{归一化服务器名}_{归一化工具名}` 格式（非字母、数字、下划线、连字符的字符会替换为下划线）。

### 全局禁用

在 `opencode.json` 顶层的 `permissions` 数组中配置（规则按顺序匹配，**最后匹配的规则生效**）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "my-mcp-foo": {
        "type": "local",
        "command": ["bun", "x", "my-mcp-command-foo"]
      },
      "my-mcp-bar": {
        "type": "local",
        "command": ["bun", "x", "my-mcp-command-bar"]
      }
    }
  },
  "permissions": [
    { "action": "my-mcp-foo_*", "resource": "*", "effect": "deny" }
  ]
}
```

用通配符批量禁用多个 MCP 前缀：

```jsonc
{
  "permissions": [
    { "action": "my-mcp*", "resource": "*", "effect": "deny" }
  ]
}
```

### 按 Agent 启用

全局禁用后，只在指定 Agent 的 `permissions` 里放行（v2 顶层键名为复数 `agents`）：

```jsonc
{
  "mcp": {
    "servers": {
      "my-mcp": {
        "type": "local",
        "command": ["bun", "x", "my-mcp-command"]
      }
    }
  },
  "permissions": [
    { "action": "my-mcp*", "resource": "*", "effect": "deny" }
  ],
  "agents": {
    "my-agent": {
      "permissions": [
        { "action": "my-mcp*", "resource": "*", "effect": "allow" }
      ]
    }
  }
}
```

> 如果你的老项目还在用 v1 的单数 `"permission": { "my-mcp*": "deny" }` 与 `"agent"` 写法，OpenCode v2 的归一化层依然兼容，但新项目建议统一使用上面标准的 `permissions` 数组与 `agents` 结构。

### 通配符规则

- `*` 匹配零个或多个任意字符
- `?` 匹配正好一个字符
- 其他字符按字面匹配

---

## 在规则文件中集成

在 `AGENTS.md` 或 `.opencode/agents/*.md` 中写明什么时候优先用哪个 MCP：

```markdown
## MCP 使用规则

当需要查询第三方库文档时，优先使用 `context7` MCP 工具。

当不确定某个开源框架的写法时，使用 `gh_grep` 搜索真实代码示例。
```

这样 AI 会按约定主动调用对应 MCP，不用你每次提问都重复提醒。

---

## 工具自动发现、Code Mode 与扩展上下文

### 工具命名与调用方式

MCP 工具在不同层有两种对应写法：

- **权限动作名 / 直接工具名**：`{服务器名}_{工具名}`（非法字符替换为 `_`）
  ```text
  filesystem 服务器的 read_file 工具 → filesystem_read_file
  context7   服务器的 search 工具    → context7_search
  ```
- **Code Mode 沙箱调用路径**：按服务器命名空间挂载在 `tools` 对象下：
  ```javascript
  await tools.context7.search({ ... })
  await tools["my-mcp"].query({ ... }) // 名称含连字符时用方括号写法
  ```

### 自动发现与动态更新

配置 MCP 服务器后，OpenCode 会自动完成工具发现：

1. 启动时先加载 30 天内缓存的工具列表（如有），后台异步建连并调用 `tools/list` 刷新
2. 服务端工具发生变化时发送 `notifications/tools/list_changed` 通知
3. OpenCode 自动重新拉取工具目录并防抖（100ms）刷新会话工具注册表，无需重启

### Code Mode 编排（v2 默认启用）

在 OpenCode `v2.5.1` 中，Code Mode **不再需要**设置旧版的 `OPENCODE_EXPERIMENTAL_CODE_MODE` 环境变量，而是**默认开启**。

- **默认行为（`"codemode": true`）**：MCP 工具不会逐个直接塞进模型的顶层工具定义，而是归入受限沙箱 `execute` 的工具目录中。模型先通过 `search()` 检索需要的工具，再在一次 `execute` 脚本里并发或串行编排多个 MCP 调用，大幅减少上下文 Token 占用。
- **权限仍然逐个校验**：沙箱代码无法访问任意本地程序或绕过权限；脚本内每次调用 MCP 工具仍会经过原工具名（如 `my-mcp_query`）的权限规则检查。
- **按服务器关闭 Code Mode**：如果你希望某个高频 MCP 的工具直接暴露给模型（不经过 `execute`），在该服务器下设 `"codemode": false` 即可：

```jsonc
{
  "mcp": {
    "servers": {
      "quick-lookup": {
        "type": "remote",
        "url": "https://mcp.example.com/mcp",
        "codemode": false // 直接暴露该服务器的独立工具
      }
    }
  }
}
```

> 另外，如果当前策略显式禁止了 `execute` 权限，所有可见的 MCP 工具也会自动回退为直接暴露模式，保证工具依然可用。对开启 Code Mode 的远程服务器，OpenCode 拨号时还会自动附加 `?codemode=false` 查询参数（自动跳过 Google Workspace、Zoho、Dropbox 和本机回环地址等拒绝未知参数的端点），让自带托管 Code Mode 的网关直接暴露原始工具给 OpenCode 统一编排。

### 服务器 `instructions`

MCP 服务器可以在握手初始化结果中返回 `instructions` 说明文档。OpenCode 会把它们按 `<mcp_instructions>` 块注入系统提示词；如果某个服务器的所有工具在当前 Agent 或会话权限下都被隐藏或禁用，它的 `instructions` 也不会注入，避免污染上下文。

### Resources 与 Templates

OpenCode 在 `opencode` 命名空间下内置了 **2 个** MCP 资源工具（默认通过 Code Mode 提供）：

| 工具 | 权限动作名 | 用途 |
|------|-----------|------|
| `list_mcp_resources` | `opencode_list_mcp_resources` | 一次同时返回指定服务器（或全部服务器）的 **`resources` 资源列表**与 **`templates` 资源模板列表**，并自动过滤 MCP Apps 的 `ui://` 视图资源 |
| `read_mcp_resource` | `opencode_read_mcp_resource` | 按 `server` 和精确 `uri` 读取完整资源；超长文本自动截断落盘，图片与 PDF 直接展示给模型，并自动剥离 UI 宿主专用 `_meta` |

如果资源来自 `templates`，模型只需先按占位符拼出完整 URI，再交给 `read_mcp_resource` 读取即可。

---

## 常用 MCP 推荐

### Sentry

连接 Sentry 监控平台，查询线上报错和问题：

```jsonc
{
  "mcp": {
    "servers": {
      "sentry": {
        "type": "remote",
        "url": "https://mcp.sentry.dev/mcp",
        "oauth": {}
      }
    }
  }
}
```

首次使用完成 OAuth 登录：

```bash
opencode mcp auth sentry
```

使用示例：

```text
用 sentry 查看最近未解决的错误
```

### Context7

搜索各类开源库和框架的最新文档：

```jsonc
{
  "mcp": {
    "servers": {
      "context7": {
        "type": "remote",
        "url": "https://mcp.context7.com/mcp"
      }
    }
  }
}
```

配置 API Key 获取更高速率限制：

```jsonc
{
  "mcp": {
    "servers": {
      "context7": {
        "type": "remote",
        "url": "https://mcp.context7.com/mcp",
        "oauth": false,
        "headers": {
          "CONTEXT7_API_KEY": "{env:CONTEXT7_API_KEY}"
        }
      }
    }
  }
}
```

使用示例：

```text
用 context7 查询 Cloudflare Worker 如何缓存 JSON 响应
```

### Grep by Vercel

搜索 GitHub 上的真实代码片段：

```jsonc
{
  "mcp": {
    "servers": {
      "gh_grep": {
        "type": "remote",
        "url": "https://mcp.grep.app"
      }
    }
  }
}
```

使用示例：

```text
用 gh_grep 搜索 SST 框架中如何配置自定义域名
```

### Filesystem

本地文件系统操作（指定允许访问的目录）：

```jsonc
{
  "mcp": {
    "servers": {
      "filesystem": {
        "type": "local",
        "command": [
          "npx", "-y", "@modelcontextprotocol/server-filesystem",
          "/path/to/allowed/directory"
        ]
      }
    }
  }
}
```

### Postgres

直接查询 PostgreSQL 数据库：

```jsonc
{
  "mcp": {
    "servers": {
      "postgres": {
        "type": "local",
        "command": ["npx", "-y", "@modelcontextprotocol/server-postgres"],
        "environment": {
          "POSTGRES_CONNECTION_STRING": "{env:DATABASE_URL}"
        }
      }
    }
  }
}
```

### Puppeteer

浏览器自动化和网页抓取：

```jsonc
{
  "mcp": {
    "servers": {
      "puppeteer": {
        "type": "local",
        "command": ["npx", "-y", "@modelcontextprotocol/server-puppeteer"]
      }
    }
  }
}
```

### Memory

持久化键值图谱存储：

```jsonc
{
  "mcp": {
    "servers": {
      "memory": {
        "type": "local",
        "command": ["npx", "-y", "@modelcontextprotocol/server-memory"]
      }
    }
  }
}
```

### SQLite

轻量级本地数据库操作：

```jsonc
{
  "mcp": {
    "servers": {
      "sqlite": {
        "type": "local",
        "command": ["npx", "-y", "@modelcontextprotocol/server-sqlite", "/path/to/database.db"]
      }
    }
  }
}
```

### Slack

与 Slack 工作空间交互：

```jsonc
{
  "mcp": {
    "servers": {
      "slack": {
        "type": "local",
        "command": ["npx", "-y", "@modelcontextprotocol/server-slack"],
        "environment": {
          "SLACK_BOT_TOKEN": "{env:SLACK_BOT_TOKEN}",
          "SLACK_TEAM_ID": "{env:SLACK_TEAM_ID}"
        }
      }
    }
  }
}
```

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
|-----|-----|-----|
| 本地 MCP 开启 `pool: true` 却还是每个目录各启一个 | 没配置固定的 `cwd`，各目录解析出的路径不同导致池键不一致 | 加上固定 `"cwd": "~"` 或固定绝对路径，且确保服务器支持 `2026-07-28` 协议 |
| 远程 MCP 想按项目目录独立建连 | v2.5.0 起远程 MCP 默认开启共享连接池 | 在该服务器下显式配置 `"pool": false` |
| `list_mcp_events` 报无事件可用 | 服务器未协商 `2026-07-28` 协议，或未实现 `io.modelcontextprotocol/events` 的 `push` / `poll` 投递（只有 `webhook` 的事件不会被列出） | 检查服务端是否支持 MCP Events 推送或轮询，且未强制设 `"protocol": "legacy"` |
| MCP 工具在顶层列表看不到，只看到 `execute` | v2 默认启用 Code Mode，工具收纳在 `execute` 沙箱目录里 | 正常现象，省 Token；如需直接暴露，给该服务器设 `"codemode": false` |
| MCP 工具完全不出现 | 全局 `permissions` 禁用了匹配规则，或设置了 `disabled: true` | 检查 `permissions` / `agents.<name>.permissions` 及 `disabled` 字段 |
| OAuth 认证失败或 Token 失效 | 凭据过期、服务器拒绝刷新或不支持动态注册 | 运行 `opencode mcp logout <name> && opencode mcp auth <name>`；不支持动态注册时在 `oauth` 中填 `client_id` |
| SSH/远程环境下浏览器无法自动打开 | 远程终端没有本机浏览器 | 复制终端给出的授权链接到本机浏览器打开，授权后可粘贴回调 URL 完成登录 |
| 认证后仍显示 `needs_auth` | 本地 SQLite 凭据库权限异常或授权服务器 Issuer 变更 | 检查 `~/.local/share/opencode/opencode.db` 读写权限，并重新运行 `opencode mcp auth <name>` |
| 命令或 URL 格式错误 | `command` 写成字符串，或 `url` 缺少协议前缀 | ❌ `"command": "npx xxx"` → ✓ `"command": ["npx", "-y", "xxx"]`；URL 必须带 `https://` 或 `http://` 协议前缀 |

---

## 本课小结

你学会了：

1. **跨目录连接池（v2.2.6 / v2.5.0）**：远程 MCP 默认共享单一连接（用 `"pool": false` 退出），本地 MCP 默认独立（配固定 `cwd` + `"pool": true` 开启共享）
2. **OAuth 认证与管理**：静态 `client_id` / CIMD / 动态注册三级策略，凭据落盘 SQLite，配合 `opencode mcp list/auth/logout` 与 `/mcps` 管理
3. **MCP 事件推送与自动化**：用 `opencode.list_mcp_events` 发现支持 `push` / `poll` 投递的事件，结合 `/automation` 实现事件驱动响应（无 push 时 `v2.7.0` 自动回退轮询）
4. **权限与 Code Mode**：用 v2 原生 `permissions` 管控 `{server}_{tool}` 动作，理解默认 Code Mode 编排与 `"codemode": false` 切换
5. **扩展上下文**：`instructions` 按工具可见性注入，以及 `list_mcp_resources` / `read_mcp_resource` 资源读取
6. **常用 MCP 服务**：Sentry、Context7、Grep、Postgres 等标准 v2 配置模板

---

## 相关资源

- [5.7a MCP 基础](./07a-mcp-basics) — v2 Schema、断线自愈与 30 天工具列表缓存
- [自动化任务：`/automation` 定时与事件触发](/3-workflow/05-automations) — MCP Push Events 与定时自动化深度实战
- [5.1a 配置基础](./01a-config-basics) — 配置文件位置、优先级与变量替换
- [5.2a Agent 快速入门](./02a-agent-quickstart) — Agent 专属配置
- [5.5 权限管控](./05-permissions) — 详细权限规则与安全策略
- [官方 MCP 文档](https://opencode.ai/docs/mcp-servers/) — 英文原版

---

## 下一课预告

> 下一课学习 **[Chrome DevTools MCP](./07c-mcp-chrome-devtools)**。
>
> 你会学到：
> - 让 AI 直接连接你的 Chrome 浏览器
> - 调试已登录的页面（无需重新登录）
> - 在 DevTools 中选中元素/请求让 AI 分析
> - 使用浏览器截图、执行脚本等功能

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
|-----|---------|------|
| Config.MCP Schema 导出入口 | [`packages/schema/src/config/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/mcp.ts#L7-L22) | 7-22 |
| `Protocol`、`LocalConfig`（`pool` 默认 `false`）、`OAuthConfig`、`RemoteConfig`（`pool` 默认 `true`） | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L19-L76) | 19-76 |
| 连接池共享键 `key()`、拒绝/旧协议降级、引用计数释放与本地缺 `cwd` 告警 | [`packages/core/src/mcp/pool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/pool.ts#L50-L145) / [`L194-L334`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/pool.ts#L194-L334) / [`L432-L460`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/pool.ts#L432-L460) | 50-145, 194-334, 432-460 |
| 池化判定规则（远程默认共享、本地需显式 `pool: true` 且宿主机运行、`identity` 不共享） | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L904-L912) / [`L1007-L1033`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L1007-L1033) | 904-912, 1007-1033 |
| 事件流跟踪、游标续传与 `SEEN_EVENTS = 100` 去重 | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L186-L187) / [`L358-L431`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L358-L431) | 186-187, 358-431 |
| `opencode.list_mcp_events` 工具与 `push` / `poll` 事件过滤（`v2.7.0`） | [`packages/core/src/tool/plugin/mcp-events.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/mcp-events.ts#L33-L72) | 33-72 |
| MCP 事件流：优先 `events/stream` 推送、仅 `poll` 时回退 `events/poll`，以及无 push/poll 时的拒绝文案（`v2.7.0`） | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/mcp/client.ts#L350-L360) / [`827-L830`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/mcp/client.ts#L827-L830) / [`automation/event.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/automation/event.ts#L16-L18) | 350-360 / 827-830 / 16-18 |
| `/automation` 事件监听创建校验与 `opencode_watch_mcp_event` 权限审批 | [`packages/core/src/automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/automation.ts#L857-L887) / [`L1204-L1228`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/automation.ts#L1204-L1228) | 857-887, 1204-1228 |
| OAuth 集成注册、静态/CIMD/DCR 选择与 30 秒提前刷新 | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L589-L637) / [`packages/core/src/mcp/oauth.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/oauth.ts#L38-L48) / [`L624-L692`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/oauth.ts#L624-L692) | 589-637; 38-48, 624-692 |
| 同源 OAuth 请求头合并规则（`v2.6.5`） | [`packages/core/src/mcp/oauth.ts`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/core/src/mcp/oauth.ts#L67-L78) | 67-78 |
| 断线退避重试与 30 天工具列表缓存 | [`packages/core/src/mcp/resilience.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/resilience.ts#L24-L141) | 24-141 |
| MCP 工具命名、默认 Code Mode 注册与权限校验 | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L28-L30) / [`L88-L111`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L88-L111) | 28-30, 88-111 |
| Code Mode 默认启用与禁用 `execute` 时的直接暴露回退 | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L619-L645) / [`L912-L913`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L912-L913) | 619-645, 912-913 |
| 远程 `?codemode=false` 拨号与跳过白名单 | [`packages/core/src/mcp/target.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/target.ts#L58-L96) | 58-96 |
| `<mcp_instructions>` 按工具可见性过滤注入 | [`packages/core/src/mcp/instructions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/instructions.ts#L19-L31) / [`L70-L103`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/instructions.ts#L70-L103) | 19-31, 70-103 |
| `list_mcp_resources`（含 `templates` 且过滤 `ui://`）与 `read_mcp_resource` | [`packages/core/src/tool/plugin/mcp-resource.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/mcp-resource.ts#L19-L106) | 19-106 |
| `opencode mcp` 四个 CLI 子命令与状态图标定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L258-L301) / [`packages/cli/src/commands/handlers/mcp/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/list.ts#L28-L50) | 258-301; 28-50 |

**关键常量**：
- `CLIENT_METADATA_URL = "https://opencode.ai/oauth/opencode/client.json"`：CIMD 公开客户端元数据 URL
- `REFRESH_AHEAD = Duration.seconds(30)`：OAuth Token 到期前 30 秒主动续期窗口
- `SEEN_EVENTS = 100`、`MAX_CURSOR = 4096`：MCP 事件流去重窗口与游标长度上限

**关键函数**：
- `McpPool.key()`：计算跨目录连接池共享指纹，保证仅行为完全一致的连接复用
- `Mcp.followEvents()`：驱动 MCP 事件推送流自动重连、游标持久化续传与去重
- `McpTool.name()` / `McpTool.namespace()`：生成工具权限动作名与 Code Mode 命名空间

</details>
