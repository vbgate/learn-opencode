---
title: "5.7a MCP 基础"
subtitle: "连接外部服务入门"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.7a"
duration: "20 分钟"
practice: "15 分钟"
level: "进阶"
description: "学习 OpenCode v2.6.3 MCP 配置：本地与远程服务器 Schema、企业 identity 令牌、默认启用的 MCP Server Skills、404 重启自愈与 30 天工具缓存，以及 MCP Apps 沙盒视图。"
tags:
  - "MCP"
  - "扩展"
  - "外部工具"
  - "OpenCode v2"
prerequisite:
  - "5.1 配置全解"
---

# 5.7a MCP 基础

> 💡 **一句话总结**：通过 MCP（Model Context Protocol）连接外部服务，让 AI 能调用数据库、搜索引擎、监控平台等任意工具。OpenCode `v2.6.3` 默认开启了 MCP Server Skills 和企业身份令牌，并内置断线自动重连、30 天工具缓存与资源列表降噪。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/07a-mcp-basics-notes.mini.webp" alt="MCP基础学霸笔记" data-zoom-src="/images/5-advanced/07a-mcp-basics-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 理解 MCP 协议的作用、架构与能力协商边界
- 用 `opencode mcp add` 或标准 v2 配置 Schema 接入本地与远程 MCP 服务器
- 读懂 5 种连接状态，排查超时、路径与鉴权问题
- 理解 `v2.4.5` 引入的断线自愈与 30 天工具列表持久化缓存机制，以及 `v2.6.3` 对远程服务器重启（404）的处理
- 用默认可用的 `identities` 企业身份给远程 MCP 服务器带上 Bearer Token
- 了解 `v2.6.3` 默认启用的 MCP Server Skills（`<server>:<skill>`）和实验性的 MCP Apps

---

## 你现在的困境

- AI 只能读写本地文件，查不了 Sentry 报错、官方文档库或业务数据库
- 配了一堆 MCP 后，每次开新会话都要干等十几秒才能开工
- 某个 MCP 进程中途崩了或网络抖了一下，工具就突然消失，只能重启 OpenCode
- 听说过 MCP，但不确定 OpenCode v2 的配置字段和旧版有什么差别

---

## 什么是 MCP

**MCP（Model Context Protocol）** 是一种开放协议，用来统一 AI 客户端与外部工具服务的通信方式。你可以把它当成 AI 世界的「USB-C 接口」：只要服务按 MCP 协议封装好，OpenCode 就能直接接上并用起来。

**核心角色**：

- **MCP 服务器**：提供工具、资源或提示词的本地子进程或远程 HTTP 服务
- **MCP 工具**：服务器暴露给模型的具体能力（如查库、搜文档、提 Issue）
- **MCP 客户端**：OpenCode 内置的连接与调度引擎

**工作流程**：

```text
用户提问 → OpenCode → AI 决定调用 MCP 工具 → MCP 服务器执行 → 返回结果给 AI
```

### 上下文提醒

- OpenCode v2 默认通过 Code Mode 按需检索和调用 MCP 工具，相比把所有工具定义一股脑塞进上下文省了很多 Token，但仍然只建议启用真正需要的 MCP 服务器。
- 如果你为某个工具极多的服务器显式关闭了 `codemode: false`，它的全部工具 Schema 会直接进入上下文，Token 消耗会明显增加。

---

## 配置文件位置

OpenCode 会在多个位置发现 `opencode.json` 或 `opencode.jsonc`，**后加载的会覆盖先加载的同名配置**（优先级从低到高）：

| 加载顺序 | 位置 | 用途 |
| --- | --- | --- |
| 1（最低） | `~/.config/opencode/opencode.json(c)` | 全局配置，所有项目共享 |
| 2 | `./opencode.json(c)` | 项目根目录配置 |
| 3（最高，常用） | `./.opencode/opencode.json(c)` | 项目 `.opencode` 目录配置（推荐） |

> 此外还支持企业受管配置目录与 `OPENCODE_CONFIG_CONTENT` 覆盖，完整合并顺序可参考 [5.1a 配置基础](./01a-config-basics)。

::: tip 为什么推荐 `.opencode/opencode.json`？
它放在 `.opencode/` 目录下更整洁，方便和自定义 Agents、Commands、Skills 一起管理，优先级也高于项目根目录的 `opencode.json`。
:::

---

## 快速添加：`opencode mcp add`

不想手敲 JSON？可以直接用 CLI 命令把服务器写进配置文件的 `mcp.servers.<name>` 下。

**添加本地 MCP 服务器**（命令和参数写在 `--` 后面）：

```bash
# 写入当前项目配置（自动查找或创建 opencode.json）
opencode mcp add filesystem -- npx -y @modelcontextprotocol/server-filesystem /path/to/allowed/dir

# 带环境变量并写入全局配置 ~/.config/opencode/opencode.json
opencode mcp add postgres --env POSTGRES_CONNECTION_STRING="{env:DATABASE_URL}" --global -- npx -y @modelcontextprotocol/server-postgres
```

**添加远程 MCP 服务器**（用 `--url` 指定地址）：

```bash
# 远程免鉴权或 OAuth 服务器
opencode mcp add context7 --url https://mcp.context7.com/mcp

# 带自定义请求头
opencode mcp add my-remote --url https://mcp.example.com/mcp --header Authorization="Bearer {env:MY_API_KEY}"
```

**命令参数规则**：

- `--url` 和 `-- <command...>` 二选一，不能同时传。
- `--env KEY=VALUE` 仅用于本地服务器；`--header NAME=VALUE` 仅用于远程服务器。
- 不加 `--global` 时，命令会按 `opencode.json` → `opencode.jsonc` → `.opencode/opencode.json` → `.opencode/opencode.jsonc` 的顺序优先写入当前目录里已存在的配置，都不存在时默认新建 `./opencode.json`。

**你应该看到**：

```text
MCP server "filesystem" added to /path/to/project/opencode.json
```

---

## v2.6.3 配置结构总览

在 OpenCode `v2.6.3` 的标准 Schema 中，所有 MCP 服务器都写在顶层 `mcp.servers` 下，还可以配一份同级的 `mcp.timeout` 作为所有服务器的默认超时（各服务器可单独覆盖）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    // 可选：所有 MCP 服务器的默认分阶段超时（毫秒）
    "timeout": {
      "startup": 30000,      // 建立连接与握手超时，默认 30000（30 秒）
      "catalog": 30000,      // 拉取 tools/list、prompts/list 等目录超时，默认 30000
      "execution": 43200000  // 单次工具/提示词执行超时，默认 12 小时
    },
    "servers": {
      "my-local-mcp": { /* 本地服务器配置 */ },
      "my-remote-mcp": { /* 远程服务器配置 */ }
    }
  }
}
```

::: info 兼容旧版 v1 写法吗？
OpenCode v2 的配置归一化层仍兼容 v1 的扁平写法（在顶层 `mcp.<name>` 下写 `enabled: false`、单数字 `timeout` 或驼峰 `clientId`）；但如果你改用了 v2 的 `mcp.servers.<name>` 结构，请统一按本页的 v2 标准字段（如 `disabled`、`client_id`）书写，避免旧字段名被忽略。
:::

---

## 本地 MCP 服务器

本地 MCP 服务器作为子进程运行在你的机器上（或在对应的工作空间环境里），通过标准输入输出（stdio）通信。

### 配置方式

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "my-local-mcp": {
        "type": "local",
        "command": ["npx", "-y", "@modelcontextprotocol/server-everything"],
        "disabled": false,
        "environment": {
          "MY_ENV_VAR": "value",
          "API_TOKEN": "{env:MY_SECRET_TOKEN}" // 支持从环境变量替换
        }
      }
    }
  }
}
```

### 配置选项

<AdInArticle />

| 选项 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `type` | `"local"` | ✓ | - | 固定为 `"local"` |
| `command` | `string[]` | ✓ | - | 启动命令与参数数组，例如 `["npx", "-y", "xxx"]` |
| `cwd` | `string` |  | 当前 workspace 目录 | 子进程工作目录；支持 `~`，相对路径基于当前 workspace 目录解析 |
| `environment` | `Record<string, string>` |  | `{}` | 额外注入的环境变量键值对，启动时会合并当前运行环境的环境变量 |
| `disabled` | `boolean` |  | `false` | 设为 `true` 禁用该服务器（v2 启用/禁用开关） |
| `codemode` | `boolean` |  | `true` | 是否通过 Code Mode 暴露该服务器工具；设 `false` 直接向模型暴露独立工具 |
| `timeout` | `TimeoutConfig` |  | 见上方总览 | 分阶段超时对象 `{ startup?, catalog?, execution? }`（单位毫秒） |
| `protocol` | `"auto" \| "legacy" \| "2026-07-28"` |  | `"auto"` | 协议协商模式：`"auto"` 先探测 `2026-07-28` 失败则回退 `legacy` |
| `pool` | `boolean` |  | `false` | 是否跨目录共享同一子进程；本地默认关闭，详见 [5.7b MCP 进阶](./07b-mcp-advanced) |

> **变量替换技巧**：配置中的任何字符串值都支持 `{env:VAR_NAME}`（读取环境变量）和 `{file:./path/to/secret.txt}`（读取文件内容并自动去除首尾空白），不用把敏感密钥明文提交进仓库。

未设置 `cwd` 时，本地 MCP 进程直接使用当前 workspace 目录；设置相对路径时，OpenCode 会以 workspace 目录为基准解析；绝对路径或 `~` 开头路径会直接展开使用：

```jsonc
{
  "mcp": {
    "servers": {
      "project-tools": {
        "type": "local",
        "command": ["npx", "-y", "my-project-mcp"],
        "cwd": "tools/mcp"
      }
    }
  }
}
```

### Roots 与能力协商

MCP `2026-07-28` 协议已经废弃了 `roots` 客户端能力。在 OpenCode `v2.6.3` 中：

- **非共享（私有）连接**：为兼容旧版服务器，OpenCode 仍会声明 `roots` 客户端能力；服务器调用 `roots/list` 时，OpenCode 返回当前目录对应的 `file://` URI。
- **跨目录共享连接池**：因为同一连接服务于多个目录，不再声明 `roots`；如果某个旧服务器强依赖 `roots` 并拒绝共享握手，OpenCode 会自动降级为该目录的私有连接。

服务器能提供哪些能力由它自己声明的 `capabilities` 决定。例如只有声明 `tools` 才会拉取工具列表，声明 `resources` 才会提供资源读取，声明 `io.modelcontextprotocol/events` 才支持事件推送。不要把「连接成功」等同于服务器支持所有 MCP 能力。

### 使用方式

配置保存后，OpenCode 会监听配置文件变更并自动重载 MCP，无需手动重启。在对话里直接让 AI 用它即可：

```text
用 my-local-mcp 工具帮我把 3 和 4 相加
```

---

## 远程 MCP 服务器

远程 MCP 服务器通过 Streamable HTTP 协议连接，适合接入官方托管的 SaaS 服务（如 Sentry、Context7、Linear 等）。

### 配置方式

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "my-remote-mcp": {
        "type": "remote",
        "url": "https://mcp.example.com/mcp",
        "disabled": false,
        "headers": {
          "Authorization": "Bearer {env:MY_API_KEY}"
        },
        "oauth": false
      }
    }
  }
}
```

### 配置选项

| 选项 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `type` | `"remote"` | ✓ | - | 固定为 `"remote"` |
| `url` | `string` | ✓ | - | 远程 MCP 服务器端点 URL（必须带 `http://` 或 `https://`） |
| `headers` | `Record<string, string>` |  | - | 自定义 HTTP 请求头，支持 `{env:VAR}` 与 `{file:path}` |
| `oauth` | `OAuthConfig \| false` |  | 自动启用 | OAuth 客户端配置（`client_id`、`client_secret`、`scope`、`callback_port`、`redirect_uri`、`auth_server_metadata_url`），设 `false` 禁用 OAuth |
| `identity` | `string` |  | - | 引用顶层 `identities` 中的企业身份名，以发送 Bearer Token（`v2.6.3` 起默认可用，无需实验开关） |
| `disabled` | `boolean` |  | `false` | 设为 `true` 禁用该服务器 |
| `codemode` | `boolean` |  | `true` | 是否通过 Code Mode 暴露工具；设 `false` 直接暴露 |
| `timeout` | `TimeoutConfig` |  | 见上方总览 | 分阶段超时 `{ startup?, catalog?, execution? }` |
| `protocol` | `"auto" \| "legacy" \| "2026-07-28"` |  | `"auto"` | 协议协商策略 |
| `pool` | `boolean` |  | `true` | 远程服务器在 `2026-07-28` 协议下默认跨目录共享连接，详见 [5.7b MCP 进阶](./07b-mcp-advanced) |

### 用企业身份发 Bearer Token（`identity`）

不想把长期有效的 Token 写进 `headers`？可以让远程服务器引用顶层 `identities` 里的一条身份，OpenCode 会在每次请求时用该身份拿到的令牌发送 `Authorization: Bearer <token>`：

```jsonc
{
  "identities": {
    "corp-sso": {
      "type": "command",                // 执行一条命令来获取令牌；也可以用 "oidc" 走浏览器登录
      "name": "Acme SSO",
      "command": ["corp-auth", "token"] // 输出裸令牌，或含 "token" 字段的 JSON
    }
  },
  "mcp": {
    "servers": {
      "my-remote-mcp": {
        "type": "remote",
        "url": "https://mcp.example.com/mcp",
        "identity": "corp-sso"          // 不再配 headers，也不走该服务器自己的 OAuth
      }
    }
  }
}
```

`v2.6.3` 中 `identity` 默认可用，不再需要 `OPENCODE_FLAGS=identities` 或 `experimental.identities: true`。两个附带规则：

- 配了 `identity` 的服务器不参与跨目录连接池（同名身份在不同目录可能对应不同账号），也不会把工具清单写入跨重启缓存。
- 身份定义变化时（比如换了 `command`），OpenCode 会自动重新登记该服务器的登录入口，正在等待登录的服务器会立刻重试。

OIDC 与 command 两种身份的完整写法见 [5.11a 企业认证集成](./11a-enterprise-auth)。

---

## 连接状态

OpenCode `v2.6.3` 中，每个 MCP 服务器有 **5 种**标准连接状态：

| 状态 | 图标 | 说明 |
| --- | --- | --- |
| `connected` | `✓` | 已连接，工具可正常调用 |
| `pending` | `○` | 正在建立连接或等待握手完成 |
| `disabled` | `○` | 配置中 `disabled: true`，或在交互面板手动断开 |
| `failed` | `✗` | 连接失败或已断线，附带错误详情 |
| `needs_auth` | `⚠` | 需要完成 OAuth 登录或凭据已失效 |

**查看状态的方法**：

```bash
# 在终端列出当前目录所有 MCP 服务器及状态
opencode mcp list
```

如果在 TUI 对话界面中，可以直接输入 `/mcps` 打开管理弹窗，一键查看详情、重连或触发 OAuth 登录；在 Desktop 应用里则可在设置的 **Extensions → MCPs**（中文界面为 **扩展 → MCP**）子标签页查看。

---

## 断线自愈与 30 天工具列表缓存（v2.4.5+）

用过早期版本的同学可能遇到过两个烦人问题：一是配了五六个 MCP 后，每次打开新会话都要卡着等所有服务器握手完；二是某个远程服务临时抖动断线，工具立刻从 AI 视野里消失。

从 OpenCode `v2.4.5` 开始，内核引入了 **MCP 弹性恢复（Resilience）与持久化缓存机制**，直接把这两个痛点解决掉了。

### 1. 断线不丢工具，下次调用自动重连

```text
已连接并缓存工具 ─▶ 服务器意外断线 ─▶ 工具仍保留在 AI 可用列表
                                              │
                                              ▼
成功返回结果 ◀─ 自动按需重连(指数退避 1s→10s) ◀─ AI 下次调用该工具
```

- **保留可用工具**：当一个已连接的 MCP 服务器意外退出或网络中断时，OpenCode 不会立刻清空它的工具，而是保留最后一次拉取到的工具清单与 `instructions`。对 AI 来说，工具依然可见，不会因为一次偶发抖动就以为能力没了。
- **按需自动重连**：当 AI 下一次真正调用该服务器的工具时，OpenCode 会先检查连接状态并自动发起重连。如果暂时连不上，重连会按指数退避节流（`1s → 2s → 4s → 8s`，上限 `10s`），避免把刚重启的服务打垮。
- **冷启动异步重试**：如果某个服务器从启动起就没连上（且不是配置错误、需要登录，或远程地址首次请求就被 404/410 明确拒绝），OpenCode 会在后续对话步骤中按 `2s → 8s → 32s → 128s → 512s → 2048s` 最多异步重试 6 次。
- **远程服务器重启不再掉工具（`v2.6.3`）**：只要某个远程服务器在本次运行中成功连接过一次，之后它重启导致旧地址回 `404`，OpenCode 会把它当成「服务端重启、忘了旧会话」，继续重连并保留工具清单与缓存。只有本地命令不存在，或从未连上过的远程地址首次启动就返回 404/410，才会立刻停止重试并清掉失效缓存。
- **会话过期透明重连**：传统（legacy）HTTP 会话里，服务端重启后不再认识旧的 `Mcp-Session-Id`，会对旧会话回 `404`（或 `400 Server not initialized`）。OpenCode 识别到这类响应后会重建连接，并在新连接上重试刚才的请求，你不会有感知。
- **有副作用的调用不盲目重发**：如果工具调用发出后响应流中途断开、服务端可能已经执行过操作，OpenCode 不会偷偷重复执行，而是如实向 AI 报错提醒先核查状态。

### 2. 30 天工具列表持久化缓存，新会话秒开工

- **自动落盘 30 天**：每次连接成功或收到工具列表变更通知后，OpenCode 会把该服务器的工具定义与 `instructions` 写入本地 SQLite KV 存储（键前缀 `mcp/tools/`），有效期 **30 天**，过期记录由后台维护任务自动清理。
- **按配置指纹精准隔离**：缓存键由当前 workspaceID、URL 或启动命令、`cwd`、请求头或环境变量、以及当前 OAuth 凭据 ID 共同算出 SHA-256 指纹。你改了命令、换了环境变量或切了账号，都会自动命中新键，不会读串。而只改超时时间、`pool` 或协议选项这类不影响工具清单的字段，缓存照样命中。
- **秒级启动，不傻等**：新会话启动时，OpenCode 会先并行把缓存里的工具列表瞬间装入会话，同时在后台异步建立真实连接。已经有缓存的服务器**完全不会阻塞第一轮提问**；只有从未缓存过的全新服务器，首轮提问才会给它最多 **2 秒**（`STARTUP_GRACE_MS = 2000ms`）的启动宽限期。

::: info 安全边界提醒
使用企业 `identity` 令牌认证的远程 MCP 服务器不会把工具清单写入跨重启缓存，防止切换企业账号时误展示上一个账号的工具列表。
:::

---

## MCP Server Skills：服务器自带的技能（v2.6.3 默认启用）

从 `v2.6.0` 起，MCP Server Skills 不再需要实验开关。只要连接的服务器实现了 MCP Skills 扩展（`io.modelcontextprotocol/skills`），OpenCode 就会自动把它列出的技能注册成 `<server>:<skill>` 形式的 Skill，和本地 Skill 一样被模型发现和按需加载。

::: info 🤔 什么是 MCP Server Skills？
MCP Skills 是 MCP 的一个 beta 扩展：服务器把自己的技能文件（包括 `SKILL.md`）当作资源暴露出来，客户端按需读取。`v2.5.1` 及更早版本要设置 `OPENCODE_FLAGS=mcp_skills` 或 `experimental.mcp_skills: true` 才能用；`v2.6.3` 已默认启用，这两个配置项也已从源码移除，写了不会再起作用。
:::

几个值得知道的细节：

- **命名规则**：技能 ID 是 `<server>:<name>`，例如 `team:deploy`。同一服务器有同名技能时，用路径里不同的那几段（以 `.` 连接）区分，例如 `docs:billing.refunds` 和 `docs:support.refunds`。
- **按需读取**：连接时只拉取技能清单，不读文件。模型真正用到某个技能或它的某个文件时才向服务器读取，并逐个核对文件大小与摘要（digest）。
- **按版本授权**：每个技能带一个 `sha256:` 版本号（由服务器名、技能 URI 和全部文件的摘要算出），文件一变版本就变。`skill` 权限规则可以按版本号精确控制，例如 `{ "action": "skill", "resource": "*@sha256:*", "effect": "ask" }` 会在每个新版本首次加载时先问你。
- **文件用 `read` 工具读**：MCP 技能的文件路径形如 `skill://<id>/<file>`，用 `read` 工具读取。如果让模型用 `read_mcp_resource` 去读这种路径，OpenCode 会提示它改用 `read`。
- **随缓存预热**：技能清单会和工具清单一起写入上面说的 30 天本地缓存，新会话启动时立即可见。

想系统了解 Skill 的目录、优先级和写法，看 [5.3a Skill 基础](./03a-skills-basics)。

---

## MCP Apps：`ui://` 降噪与实验性交互视图

如果你用到了支持 **MCP Apps 扩展**（`io.modelcontextprotocol/ui`）的服务器，它会除了普通业务数据之外，额外通过 `ui://...` 地址提供 HTML 交互视图（MIME 类型为 `text/html;profile=mcp-app`），专门用来在 Desktop 客户端里渲染图表、表单等可视化卡片。

以前，模型调用 `list_mcp_resources` 查服务器有什么资源时，这些 `ui://` 前端视图页面也会混在结果里返回，既白白消耗上下文 Token，又容易误导模型去读取一堆 HTML 源码。

在 `v2.5.0` 剥离读取结果 `_meta` 的基础上，`v2.5.1` 进一步补齐了 `ui://` 列表过滤，形成两层自动降噪（`v2.6.3` 保持不变）：

1. **列表自动过滤 `ui://`**：模型调用 `list_mcp_resources` 时，OpenCode 会自动剔除所有以 `ui://` 开头的资源与资源模板，只把真正面向模型的文档、记录等数据资源返回给 AI。
2. **读取剥离 UI 宿主元数据**：模型调用 `read_mcp_resource` 读取业务资源时，OpenCode 会自动剥离仅供 UI 宿主解析的 `_meta` 字段（例如页面 CSP 安全策略）。开启 `mcp_apps` 后，桌面端的 MCP App 视图读取自己的 `ui://` 资源走的是专用内部通道，不受这层过滤影响。

### 实验性：在桌面端渲染交互视图（`mcp_apps`）

`v2.6.3` 把 MCP Apps 的前端支持恢复为实验特性，由 `mcp_apps` 开关控制，**正式版默认关闭**。开启方式三选一：

```jsonc
// opencode.json
{
  "experimental": {
    "mcp_apps": true
  }
}
```

```bash
# 或者用环境变量
OPENCODE_FLAGS=mcp_apps opencode
```

桌面端也可以在 **Settings → Experimental** 里打开。开启后：

- **沙盒帧渲染**：服务器挂在工具上的交互视图（一个 HTML 页面）会在那次工具调用下方的沙盒 frame 里绘制，并能以当前会话的权限回调该服务器的工具。
- **App 专属工具对模型隐藏**：服务器可以在工具的 `_meta.ui.visibility` 里声明某个工具只给自己的 App 调用。这类工具不会出现在模型的工具列表里。
- **仍受权限管控**：视图读取非 `ui://` 资源、或调用工具时，和模型发起的调用走同一套权限检查，你拒绝后结果会回给视图而不是直接中断。

---

## v2.6.3 其它改进

- **工具描述不再截断**：注册 MCP 工具时，OpenCode 直接使用服务器给出的完整 `description`。`v2.5.1` 在把工具交给 Claude Agent（Claude Code 登录态直连）时会按 2048 字符截断描述，这个截断自 `v2.6.0` 起移除。
- **`read_mcp_resource` 文本与媒体并存**：一个资源里同时有文字和图片/PDF 时，模型现在能同时拿到文字说明和媒体附件。之前只要资源含媒体，文字部分就会被丢掉。
- **资源读取失败自动重试**：目录拉取和资源读取遇到瞬时故障时，会间隔 250ms、1s 再各试一次。
- **结构化错误优先**：工具返回 `isError` 且带有 `structuredContent` 时，如果处于 Code Mode 或没有文本内容，会把结构化内容作为错误信息交给模型。

---

## 快速开始示例

### 示例 1：本地测试服务器

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "everything": {
        "type": "local",
        "command": ["npx", "-y", "@modelcontextprotocol/server-everything"]
      }
    }
  }
}
```

测试使用：

```text
使用 everything MCP 工具帮我计算 3 + 4
```

### 示例 2：Context7 文档搜索

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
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

测试使用：

```text
用 context7 查询 React hooks 最佳实践
```

### 示例 3：Grep 代码搜索

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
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

测试使用：

```text
用 gh_grep 搜索如何在 Node.js 中实现 JWT 验证
```

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 改了配置没生效 | 写错了嵌套层级，或被更高优先级的 `.opencode/opencode.json` 覆盖 | 统一写在 `mcp.servers.<name>` 下，用 `opencode mcp list` 检查生效结果 |
| MCP 连接超时 | `timeout.startup` 偏短或网络慢 | 调大 `timeout.startup` / `timeout.catalog`（默认均为 30000ms） |
| 本地 MCP 启动失败 | 命令不存在、`command` 写成字符串或 `cwd` 路径错误 | 确认 `command` 是字符串数组（如 `["npx", "-y", "..."]`），检查 PATH 与 `cwd` |
| 远程 MCP 显示 `needs_auth` | 服务器需要 OAuth 登录，或 Token 已失效 | 运行 `opencode mcp auth <name>` 或在 TUI 中输入 `/mcps` 完成登录 |
| 远程 MCP 首次连接就 404/410 | URL 拼错或服务端端点已下线 | 核对完整 `https://...` URL。从未连上过的服务器被 404/410 拒绝会停止自动重试并清理缓存，修正配置后保存即重载 |
| 远程 MCP 用着用着报 404 | 服务端重启，忘了旧会话 | 不用管。只要之前连上过，OpenCode 会自动重连并保留工具清单 |
| 看不到 `<server>:<skill>` 技能 | 服务器没实现 MCP Skills 扩展，或没声明 `resources` 能力 | MCP Server Skills 已默认启用，不需要任何开关；确认服务器支持 `io.modelcontextprotocol/skills` |
| 用 `read_mcp_resource` 读 `skill://...` 被拒 | MCP 技能文件不是 MCP 资源 | 改用 `read` 工具读取同一路径 |
| 想临时关闭某个 MCP | 沿用了旧字段或在错误层级写开关 | 在该服务器对象下设置 `"disabled": true` |

---

## 本课小结

你学会了：

1. **MCP 协议**：让 AI 连接外部工具和服务的标准协议
2. **添加方式**：用 `opencode mcp add` 快速写入，或手写 `mcp.servers.<name>` v2 标准 Schema
3. **本地与远程配置**：分清 `type: "local"` 与 `type: "remote"` 字段、分阶段 `timeout`、环境变量 `{env:VAR}` 和 `disabled` 开关
4. **连接状态**：`connected`、`pending`、`disabled`、`failed`、`needs_auth` 5 种状态与 `/mcps`、`opencode mcp list` 查看方式
5. **弹性与提速（v2.4.5+）**：断线保留工具并按需自动重连，30 天工具列表持久化缓存让新会话秒开；`v2.6.3` 起远程服务器重启的 404 也会重连而不是掉工具
6. **企业身份（v2.6.3 默认启用）**：远程服务器用 `identity` 引用 `identities` 发 Bearer Token，不用再开实验开关
7. **MCP Server Skills（v2.6.3 默认启用）**：服务器列出的技能自动变成 `<server>:<skill>`，按需读取、按版本授权
8. **资源降噪（v2.5.1）**：自动过滤 MCP Apps 的 `ui://` 视图资源与宿主元数据，减少上下文干扰

---

## 下一步

- [5.7b MCP 进阶](./07b-mcp-advanced) — OAuth 认证、跨目录连接池、MCP 事件推送与 `/automation` 联动、权限管控与常用服务

::: tip 遇到问题？
MCP 配置卡住了？[加入社群](/community)，和 2000+ 同路人一起交流，实时答疑。
:::

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.6.3`（tag `v2.6.3`，发布于 2026-12-17）。所有行号都可以用 `git -C opencode show v2.6.3:<路径>` 逐行核对。

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| Config.MCP 顶层 Schema 入口 | [`packages/schema/src/config/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/mcp.ts#L7-L22) | 7-22 |
| Local / Remote / OAuth / Timeout / Protocol / Status Schema | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/mcp.ts#L7-L100) | 7-100 |
| 远程服务器 `identity` 字段（引用 `identities` 发 Bearer Token） | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/mcp.ts#L62-L65) | 62-65 |
| MCP Apps 扩展标识与 MIME 定义 | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/mcp.ts#L181-L184) | 181-184 |
| OIDC / Command 身份 Schema | [`packages/schema/src/config/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/identity.ts#L13-L50) | 13-50 |
| 实验开关注册表（`mcp_apps` 仍在，`mcp_skills` / `identities` 已移除） | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/flag.ts#L10-L67) | 10-67 |
| `experimental.<key>` 由注册表生成 | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L20-L31) | 20-31 |
| Flag 解析（`OPENCODE_FLAGS`、发布版默认关闭） | [`packages/core/src/flag/resolve.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/flag/resolve.ts#L13-L65) | 13-65 |
| 全局 `mcp.timeout` 与 `mcp.servers` 配置合并 | [`packages/core/src/config/plugin/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/mcp.ts#L39-L56) | 39-56 |
| v2 MCP 配置归一化与 v1 兼容迁移 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L273-L387) | 273-387 |
| `{env:VAR}` 与 `{file:path}` 变量替换 | [`packages/core/src/config/variable.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/variable.ts#L27-L96) | 27-96 |
| `opencode mcp add` CLI 实现 | [`packages/cli/src/commands/handlers/mcp/add.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/mcp/add.ts#L10-L68) | 10-68 |
| 本地 MCP `cwd` 解析与子进程环境变量继承 | [`packages/core/src/mcp/stdio.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/stdio.ts#L21-L115) | 21-115 |
| 默认分阶段超时常量 | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/client.ts#L79-L83) | 79-83 |
| 客户端能力声明（`roots`、skills 与 `ui` 扩展）与 `roots/list` 处理 | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/client.ts#L446-L483) | 446-483 |
| 瞬时故障重试（250ms、1s 各一次）与 `read` 助手 | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/client.ts#L422-L434) / [`L675-L680`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/client.ts#L682-L687) | 422-434, 682-687 |
| MCP Skills 客户端（服务器声明 `resources` 能力时创建） | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/client.ts#L763-L765) / [`L852-L883`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/client.ts#L859-L890) | 763-765, 859-890 |
| 会话过期判定（404，或 400 `Server not initialized`） | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/client.ts#L538-L575) | 538-575 |
| `missing()`：404 / 410 视为服务器不存在 | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/client.ts#L1150-L1156) | 1150-1156 |
| 会话过期后重建连接并在新连接上重试请求 | [`packages/core/src/mcp/connection.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/connection.ts#L213-L266) | 213-266 |
| `connected` 标记：连上过之后 404 视为重启 | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L130-L132) / [`L942-L988`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L942-L988) | 130-132, 942-988 |
| 会话过期事件（保留快照） | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L995-L1004) | 995-1004 |
| `identity` 引用不再判断实验开关；用身份的服务器不进连接池 | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L904-L916) | 904-916 |
| 身份定义变化时重新登记登录入口 `reregister` | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L1110-L1121) / [`L1288-L1296`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L1288-L1296) | 1110-1121, 1288-1296 |
| 技能无条件启用（`skills: true`）与 `MCP.skills()` | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L1048-L1057) / [`L1552-L1558`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L1552-L1558) | 1048-1057, 1552-1558 |
| 断线退避重试与 30 天工具列表缓存（`SAVED_TTL_MS` / `savedKey` / `prune`） | [`packages/core/src/mcp/resilience.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/resilience.ts#L24-L141) | 24-141 |
| 启动缓存预载（含技能清单）、`revive`、保存与断线保留快照 | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L699-L826) | 699-826 |
| `awaitStartup` 的 2 秒宽限期与丢失回复不重发 | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L1416-L1479) | 1416-1479 |
| 跨目录连接池（含过期缓存清理任务 `maintenance`） | [`packages/core/src/mcp/pool.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/pool.ts#L50-L63) / [`L191-L197`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/pool.ts#L191-L197) | 50-63, 191-197 |
| MCP Server Skills 注册为 `<server>:<skill>`、同名的区分规则 | [`packages/core/src/plugin/mcp-skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/mcp-skill.ts#L15-L138) / [`L217-L238`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/mcp-skill.ts#L217-L238) | 15-138, 217-238 |
| 技能版本授权（`<id>@<version>`）与来源提示 | [`packages/core/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/skill.ts#L330-L341) | 330-341 |
| 无条件加载的内部插件（MCP Skills、identities、网关发现） | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L294-L300) | 294-300 |
| `list_mcp_resources` 过滤 `ui://`；`read_mcp_resource` 拦截 `skill://` 路径并保留文本与媒体 | [`packages/core/src/tool/plugin/mcp-resource.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/mcp-resource.ts#L49-L111) | 49-111 |
| MCP 工具注册（完整 `description`、App 专属工具隐藏）与 `appView` | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/mcp.ts#L74-L100) / [`L283-L292`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/mcp.ts#L283-L292) | 74-100, 283-292 |
| MCP App 视图读取资源与回调工具（`appResource` / `appCall`） | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/mcp.ts#L222-L270) | 222-270 |
| 工具描述 2048 字符截断已删除（改为原样传 `tool.description`） | [`packages/core/src/plugin/provider/claude-agent/tools/server.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/claude-agent/tools/server.ts#L16-L25) | 16-25 |

**关键常量**：
- `DEFAULT_STARTUP_TIMEOUT = 30_000` / `DEFAULT_CATALOG_TIMEOUT = 30_000` / `DEFAULT_EXECUTION_TIMEOUT = 12 * 60 * 60 * 1_000`：默认三阶段超时
- `STARTUP_GRACE_MS = 2_000`：无缓存服务器首次启动时的最大等待宽限期
- `SAVED_PREFIX = "mcp/tools/"`、`SAVED_TTL_MS = 30 * 24 * 60 * 60 * 1000`：工具与技能清单本地持久化缓存键前缀与 30 天过期时长
- `BACKOFF_MS = 1_000`、`MAX_BACKOFF_MS = 10_000`、`COLD_START_BACKOFF_MS = 2_000`、`COLD_START_RETRIES = 6`：断线按需重连与冷启动重试退避参数

**关键函数**：
- `McpResilience.savedKey()` / `McpResilience.prune()`：计算配置指纹缓存键并清理超期缓存
- `Mcp.awaitStartup()` / `revive()` / `drop()`：首轮启动宽限、断线保留快照与按需自愈重连
- `recover()` / `recovering()`（`connection.ts`）：会话过期后重建连接，并在新连接上重试原请求
- `McpSkillPlugin`（`plugin/mcp-skill.ts`）：把服务器列出的技能注册为 `<server>:<skill>`
- `appView()`（`tool/mcp.ts`）：解析工具的 MCP Apps 视图地址与调用可见性

</details>
