---
title: "5.11a 企业认证集成"
subtitle: "对接自有统一认证与组织默认配置"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.11a"
duration: "36 分钟"
practice: "40 分钟"
level: "进阶"
description: "对齐 OpenCode v2：通过环境变量与托管配置（含 Windows 组策略）、/.well-known/opencode 发现与 10 分钟轮询刷新、默认启用的 identities 公司统一登录，以及 @opencode/plugin 认证插件，对接企业统一认证与组织默认配置。"
tags:
  - "企业"
  - "认证"
  - "配置"
  - "插件"
prerequisite:
  - "5.1a 配置基础"
  - "5.11 企业版功能"
---

# 企业认证集成

> 💡 **一句话总结**：把公司统一登录拿到的 Token 接进 OpenCode，让团队不用手填 Key，默认就能走内网模型干活。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/enterprise-auth-notes.mini.webp"
     alt="5.11a 企业认证集成学霸笔记"
     data-zoom-src="/images/5-advanced/enterprise-auth-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

你可以把这节课当成一件事：**让 OpenCode 在公司内网“开箱即用”**。

在 OpenCode `v2.6.3` 中，企业认证接入有 4 条路径（从最省事到最灵活）：

1. **方式 A（环境变量 + 托管配置）**：你们自己注入 Token，用复数 `providers.<id>` 配置内网网关，配合系统级托管配置目录、MDM 或 Windows 组策略和 `policies` 控制可用范围。
2. **方式 B（`/.well-known/opencode`）**：通过 `opencode auth login <url>` 执行 `auth.command` 获取并保存凭据到 SQLite 数据库，启动时加载 `config` / `remote_config`，并由后台每 10 分钟自动轮询 `wellknown.refresh()` 同步配置变更。
3. **方式 C（认证插件）**：需要 OAuth、自动刷新、撤销登录态或动态改写请求时，用 `@opencode/plugin` 的 `ctx.integration.transform` 注册自定义认证方法。
4. **方式 D（`identities` 公司统一登录）**：`v2.6.3` 默认启用，不再需要实验开关。在配置里声明一个 `oidc` 或 `command` 身份，让 Provider 和远程 MCP 服务器用 `identity` 引用它，令牌自动获取并续期。

::: tip 💡 本课怎么读最快
- 先看“三种接入方式对比图”，选你们团队最像的那条路
- 然后直接跳到对应步骤：方式 A（环境变量）/ 方式 B（well-known）/ 方式 C（插件认证）/ 方式 D（identities）
:::

## 学完你能做什么

- 把公司统一认证的 Token 接进 OpenCode，团队不用每人手填 Key
- 用系统级托管配置与 `policies` 统一管控内网 Provider（替代旧版 `disabled_providers`）
- 用 `/.well-known/opencode` 给团队下发默认配置，并用 `opencode auth` 系列命令管理 SQLite 凭据
- 用默认启用的 `identities` 接入 OIDC 登录或取 Token 命令，并让 LiteLLM、Kong 等网关引用它
- 分清楚：什么时候用环境变量就够了，什么时候用 well-known，什么时候用 `identities`，什么时候必须写 `@opencode/plugin` 认证插件

<img src="/images/5-advanced/11a-auth-3ways.mini.webp"
     alt="三种接入方式对比"
     data-zoom-src="/images/5-advanced/11a-auth-3ways.webp" width="1200" height="669" decoding="async" loading="lazy" />

---

## 你现在的困境

- 公司有统一认证（SSO/统一网关），但 OpenCode 默认按 Provider Key 配置
- 让每个同学自己复制粘贴 Token：麻烦、易过期、也容易泄漏
- 你希望团队机器一跑 OpenCode，就自动带上公司凭据，并且默认只用内网模型

---

## 什么时候用这一招

- 你们能用一条命令获取 Token（例如 `corpctl token`、`sso login --print-token`）
- 你们有一个内部域名能提供 `https://<host>/.well-known/opencode`
- 你们有 OpenID Connect 身份提供商（Okta、Entra ID、Keycloak 等），希望员工用浏览器登录一次
- 你希望把“默认模型、内网 Provider、禁用外网 Provider 策略”集中管理

---

## 🎒 开始前的准备

- [ ] 读过 [5.1a 配置基础](./01a-config-basics) 与 [5.5 权限系统](./05-permissions)
- [ ] 准备一个内部域名，例如 `https://ai.company.internal`
- [ ] 准备一个获取 Token 的命令（推荐非交互：直接输出 Token 到 stdout，不依赖 stdin 交互）

::: info ℹ️ 这里的“Token”指什么？
OpenCode 的 Provider 最终需要的通常是一段字符串：API Key、Bearer Token 或网关签发的临时凭据。

这节课的目标是：把这段字符串通过环境变量、well-known、`identities` 或自定义插件安全交给 OpenCode，让内网 Provider 自动读到它。
:::

---

## 核心思路

OpenCode `v2.6.3` 把凭据与集成抽象成了 `Integration` + `Credential` 体系，所有已保存的凭据统一持久化在 SQLite 数据库中（可通过 `opencode debug paths db` 查看路径，不再使用旧版明文 `auth.json`）。

针对企业内网，有 4 种常见对接方式：

1. **环境变量 + 系统托管配置**：由本机/K8s/CI 注入环境变量，`opencode.json` 用 `providers.<id>` 声明内网网关；需要强制禁用外网 Provider 时，在系统级托管目录、MDM 或组策略部署 `policies`。
2. **well-known 组织发现**：执行 `opencode auth login <url>` 后，OpenCode 请求 `<url>/.well-known/opencode`，运行 `auth.command` 保存凭据，并加载 `config` / `remote_config`。服务端启动后会按 **10 分钟** 间隔轮询 `wellknown.refresh()`，发现 manifest 变化时自动触发配置重载。
3. **自定义认证插件**：通过 `@opencode/plugin` 的 `ctx.integration.transform` 注册 `key`、`env`、`oauth`、`command` 或 `external` 认证方法，其中 `oauth` 原生支持 `authorize`、`refresh` 与 `revoke`。
4. **`identities` 公司统一登录**：在顶层 `identities` 里定义「怎么拿令牌」（`oidc` 浏览器登录，或 `command` 命令），Provider 和远程 MCP 服务器用 `identity` 字段引用。这是 `v2.6.3` 的推荐做法，默认启用。

::: info 🤔 什么是 well-known？
`/.well-known/` 是约定俗成的“固定目录”，常用来放服务发现信息。OpenCode 在企业场景约定了 `/.well-known/opencode`，返回一个 JSON Manifest，包含三个可选字段：

- `auth`：告诉 OpenCode 用什么命令拿到 Token（`auth.command`），以及把 Token 映射到哪个变量名（`auth.env`）
- `config`：直接内嵌的组织默认配置
- `remote_config`：可选，使用 `{ "url": "...", "headers": { ... } }` 指向独立配置 JSON；URL 和 header 值支持 `{env:VAR}` 变量替换，拉取到的配置会叠加在内嵌 `config` 之后

注意：OpenCode 会直接运行 `auth.command`，且会拉取并合并 `config` / `remote_config`。只应把 `/.well-known/opencode` 部署在可控、可信的内网域名上。
:::

::: details 📦 系统托管配置路径与策略优先级
在 `v2.6.3` 中，OpenCode 支持平台级系统托管目录（`ConfigDiscovery.systemDirectory()`）：

- **macOS**：`/Library/Application Support/opencode/`，以及 MDM 托管偏好 `/Library/Managed Preferences/<user>/ai.opencode.managed.plist` 或 `/Library/Managed Preferences/ai.opencode.managed.plist`
- **Linux**：`/etc/opencode/`
- **Windows**：`C:\ProgramData\opencode\`（取 Windows 所在盘符，不依赖可被篡改的 `%ProgramData%` 环境变量）；`v2.6.3` 起还可以用组策略，把配置写进注册表 `HKLM\SOFTWARE\Policies\opencode` 的 `Config` 字符串值

三个托管来源的优先级从低到高是：系统目录 → MDM → 组策略。

对于 `policies` 策略声明，先加载的托管策略优先于用户和项目配置（`ConfigPolicyPlugin` 会按策略声明校验 `provider.use`、`integration.use`、`mcp.use`、`skill.use`、`websearch.use`）。因此：
- `wellknown.config` 适合做“团队默认开箱体验”
- 强制禁用外网 Provider 或指定账号，应通过系统托管目录、MDM 或组策略下发 `policies`
:::

---

## 跟我做

### 第 1 步：先选你要用的接入方式

**为什么**  
选对方式，后面就不会走冤枉路。

| 你们的现状 | 选哪种 |
| --- | --- |
| 已经有固定 Key（或能在 K8s/CI 里直接注入 Token），想配合系统目录管策略 | 方式 A：环境变量 + 托管配置 |
| 能用一条命令输出 Token，且想把默认配置统一下发并定期同步 | 方式 B：well-known |
| 必须走 OAuth、自动刷新短期 Token、撤销登录态或动态改写请求 | 方式 C：认证插件 |
| 有 OpenID Connect 身份提供商，或已有一条取 Token 的命令，想让网关和 MCP 共用同一份登录 | 方式 D：`identities` |

### 第 2 步（方式 A）：环境变量 + 托管配置（最省事）

**为什么**  
如果你们已经能把 Token 放到环境变量里（本机 / K8s / CI），OpenCode 不需要任何额外登录步骤。

1. 在 `opencode.json` 中使用 `v2.6.3` 复数 `providers.<id>` 配置内网网关，并通过 `env` 声明读取哪个环境变量、`settings.baseURL` 指定网关地址：

```jsonc
// opencode.json（或系统托管目录 /etc/opencode/opencode.json）
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "corp-gateway": {
      "name": "Company AI Gateway",
      "env": ["COMPANY_AI_TOKEN"],
      "package": "@ai-sdk/openai-compatible",
      "settings": {
        "baseURL": "https://ai-gateway.company.internal/v1"
      },
      "models": {
        "qwen2.5-72b": {
          "name": "Qwen 2.5 72B",
          "capabilities": {
            "tools": true,
            "temperature": true,
            "reasoning": { "supported": true }
          },
          "limit": { "context": 128000, "output": 8192 }
        }
      }
    }
  },
  "model": "corp-gateway/qwen2.5-72b"
}
```

2. 如需强制只允许内网 Provider、禁用其他外网 Provider，在系统托管目录的 `opencode.json` 中加入 `policies`（替代 v1 的 `disabled_providers`）：

```jsonc
// /etc/opencode/opencode.json 或 /Library/Application Support/opencode/opencode.json
{
  "policies": [
    { "action": "provider.use", "resource": "corp-gateway", "effect": "allow" },
    { "action": "provider.use", "resource": "*", "effect": "deny" }
  ]
}
```

3. 运行前注入环境变量并验证：

::: code-group
```bash [macOS/Linux]
export COMPANY_AI_TOKEN="<your-token>"
opencode run --standalone --model corp-gateway/qwen2.5-72b "ping"
```

```powershell [Windows PowerShell]
$env:COMPANY_AI_TOKEN = "<your-token>"
opencode run --standalone --model corp-gateway/qwen2.5-72b "ping"
```
:::

**你应该看到**：`opencode run` 能返回内网模型的正常输出。

::: tip 💡 适合 K8s/CI
把 `COMPANY_AI_TOKEN` 做成 K8s Secret 或 CI Secret 注入即可，不需要每个人在本机交互登录。
:::

### 第 3 步（方式 B）：用 well-known 做“统一登录 + 下发组织配置”

**为什么**  
well-known 把“拿 Token + 下发默认配置”集中到一个组织入口：`https://<host>/.well-known/opencode`。

::: warning ⚠️ 配置刷新 vs Token 续期的边界
- **配置会自动轮询刷新**：在 `v2.6.3` 中，只要本机注册了 well-known 源，OpenCode 后台会每 **10 分钟** 自动执行一次 `wellknown.refresh()` 检查远程 manifest 变更，并在变化时重载配置；如果远程暂时不可达，会自动回退到上次缓存的 manifest 和配置。
- **Token 不会自动续期**：`auth.command` 只在执行 `opencode auth login <url>` 时运行一次并将结果写入 SQLite 数据库。如果你们的 Token 是短期过期的（例如 1 小时失效），请走方式 C 或方式 D，用插件的 OAuth `refresh` 回调或 `oidc` 身份实现自动续期。
:::

<img src="/images/5-advanced/11a-auth-wellknown-flow.mini.webp"
     alt="well-known 工作流"
     data-zoom-src="/images/5-advanced/11a-auth-wellknown-flow.webp" width="1200" height="669" decoding="async" loading="lazy" />

<AdInArticle />

#### 3.1 准备 `/.well-known/opencode` 响应

**为什么**  
`opencode auth login <url>` 的行为由这个 JSON 驱动：它告诉 OpenCode 用什么命令获取 Token、把 Token 映射到哪个变量名，以及要下发哪些组织默认配置。

下面是一个对齐 `v2.6.3` 配置格式的最小示例（部署在 `https://ai.company.internal/.well-known/opencode`）：

```jsonc
{
  "auth": {
    "command": ["corpctl", "ai", "token", "--format=plain"],
    "env": "COMPANY_AI_TOKEN"
  },

  // 可选：把组织配置放在独立服务中，支持 {env:...} 变量替换
  "remote_config": {
    "url": "https://config.company.internal/opencode.json",
    "headers": {
      "Authorization": "Bearer {env:COMPANY_AI_TOKEN}"
    }
  },

  "config": {
    "$schema": "https://opencode.ai/config.json",
    "providers": {
      "corp-gateway": {
        "name": "Company AI Gateway",
        "package": "@ai-sdk/openai-compatible",
        "settings": {
          "baseURL": "https://ai-gateway.company.internal/v1",
          "apiKey": "{env:COMPANY_AI_TOKEN}"
        },
        "models": {
          "qwen2.5-72b": {
            "name": "Qwen 2.5 72B",
            "capabilities": {
              "tools": true,
              "temperature": true,
              "reasoning": { "supported": true }
            },
            "limit": { "context": 128000, "output": 8192 }
          }
        }
      }
    },
    "model": "corp-gateway/qwen2.5-72b"
  }
}
```

**你应该看到**：浏览器或 `curl` 访问 `https://ai.company.internal/.well-known/opencode` 能返回上面的 JSON。

::: warning ⚠️ 关键点
- `auth.command` 必须能在开发机或容器里运行，其 stdout 会被保存为凭据。
- `auth.env` 是配置变量替换名，用于替换配置中的 `{env:COMPANY_AI_TOKEN}`；它不会写入系统 shell 的 `process.env`。
:::

#### 3.2 用 `opencode auth login` 登录并管理 SQLite 凭据

**为什么**  
`opencode auth login <url>` 会先发现 `/.well-known/opencode`，再执行 `auth.command` 并把凭据持久化到 SQLite 数据库中。

```bash
# 1. 登录企业 well-known 源
opencode auth login https://ai.company.internal

# 2. 查看已连接的集成与凭据（支持 --format json）
opencode auth list
opencode auth list --format json

# 3. 同一集成有多个账号时切换激活账号
opencode auth switch https://ai.company.internal

# 4. 导出 / 导入凭据（适合受控迁移或 CI 注入，注意包含敏感密钥）
opencode auth export https://ai.company.internal > corp-cred.json
opencode auth import corp-cred.json
```

**你应该看到**：`opencode auth list` 列出 `https://ai.company.internal` 及其连接状态。

#### 3.3 验证组织默认配置已生效

```bash
opencode run --standalone --model corp-gateway/qwen2.5-72b "用 3 句话总结当前目录结构"
```

**你应该看到**：能正常返回模型输出；如配置有误，可通过 `opencode debug config` 检查各配置源的加载顺序。

### 第 4 步（方式 C）：用 `@opencode/plugin` 写认证插件（最灵活）

**为什么**  
当你们需要 OAuth 登录、自动刷新短期 Token、撤销登录态或动态校验凭据时，`v2.6.3` 提供了标准的 `@opencode/plugin` `ctx.integration.transform` 接口，取代了旧版 v1 的 `auth` 钩子。

在 `ctx.integration.transform` 中，你可以调用 `integrations.method.update(...)` 为指定 `integrationID` 注册以下 5 种认证方法：
- `oauth`：支持 `mode: "auto"`（本地回调）或 `mode: "code"`（手动粘贴授权码），并可提供 `refresh`（临近过期时自动刷新）与 `revoke`（登出时远程撤销）
- `key`：API Key 表单输入
- `env`：声明从哪些环境变量读取凭据
- `command`：执行本机命令获取凭据
- `external`：外部认证流程

#### 4.1 写一个 `v2.6.3` 认证插件骨架

把文件放到 `.opencode/plugins/corp-auth.ts`（或通过 `opencode.json` 的 `plugins` 字段引入）：

```ts
import { define } from "@opencode/plugin"

export default define({
  id: "corp.auth",
  async setup(ctx) {
    await ctx.integration.transform((integrations) => {
      integrations.update("corp-gateway", (integration) => {
        integration.name = "Company AI Gateway"
      })

      integrations.method.update({
        integrationID: "corp-gateway",
        method: {
          id: "corp-sso",
          type: "oauth",
          label: "Login with Company SSO",
        },
        async authorize() {
          return {
            url: "https://sso.company.internal/oauth/authorize?client_id=opencode",
            instructions: "在浏览器完成公司 SSO 登录，并粘贴返回的授权码",
            mode: "code",
            async callback(code) {
              // 用授权码换取公司网关的 access / refresh token
              return {
                type: "oauth",
                access: `<access-token-for-${code}>`,
                refresh: "<refresh-token>",
                expires: Date.now() + 3600 * 1000,
              }
            },
          }
        },
        async refresh(credential) {
          // OpenCode 会在 Token 临近过期（默认提前 5 分钟）时自动加锁调用 refresh
          return {
            ...credential,
            access: "<new-access-token>",
            expires: Date.now() + 3600 * 1000,
          }
        },
        async revoke(_credential) {
          // 可选：执行 opencode auth logout 时同步通知 SSO 撤销会话
        },
      })
    })
  },
})
```

#### 4.2 用 `opencode auth login` 走插件登录

```bash
opencode auth login corp-gateway --method corp-sso
```

**你应该看到**：终端输出 SSO 登录链接与提示，完成授权后凭据会自动写入 SQLite 数据库，后续过期前由 `Credential` 服务自动触发 `refresh` 续期。

### 第 5 步（方式 D）：用 `identities` 接公司统一登录（`v2.6.3` 默认启用）

**为什么**  
well-known 的 `auth.command` 只在登录时跑一次，短期 Token 过期后要重新登录。`identities` 把「拿令牌」变成配置里的一等公民：`oidc` 身份会自动续期，一次登录覆盖所有引用它的 Provider 和远程 MCP 服务器；`command` 身份则在你已有取 Token 工具时免去登录界面。

`v2.5.1` 及更早版本必须设置 `OPENCODE_FLAGS=identities` 或 `experimental.identities: true`。`v2.6.3` 已默认启用，这两个配置项从源码里删除了，再写不会有任何效果。

#### 5.1 定义身份并让网关引用它

**OIDC 身份**（推荐，令牌自动续期）：

```jsonc
// opencode.json 或系统托管目录的 opencode.json
{
  "$schema": "https://opencode.ai/config.json",
  "identities": {
    "acme": {
      "type": "oidc",
      "name": "Acme SSO",                                // 登录入口显示为 Sign in with Acme SSO
      "issuer": "https://acme.okta.com/oauth2/<auth-server-id>",
      "client_id": "<client-id>",
      "scope": "openid profile email offline_access",   // 带 offline_access 才能续期
      "callback_port": 51121                             // 身份提供商要求固定回调端口时才填
    }
  },
  "providers": {
    "litellm": { "identity": "acme", "settings": { "baseURL": "https://ai.company.example" } }
  },
  "mcp": {
    "servers": {
      "jira": { "type": "remote", "url": "https://mcp.company.example/jira", "identity": "acme" }
    }
  },
  "policies": [
    { "action": "provider.use", "resource": "*", "effect": "deny" },
    { "action": "provider.use", "resource": "litellm", "effect": "allow" }
  ]
}
```

**command 身份**（已有取 Token 工具时）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "identities": {
    "acme": {
      "type": "command",
      "name": "Acme SSO",
      // 在运行 OpenCode 的机器上直接执行，不经过 shell
      "command": ["acme-auth", "token", "--audience", "ai-gateway"]
    }
  },
  "providers": {
    "kong": {
      "identity": "acme",
      "settings": { "baseURL": "https://ai-gateway.company.example/v1" },
      "models": { "gpt-5.4": {}, "claude-sonnet-4-6": {} }
    }
  }
}
```

**字段速查**：

| 身份类型 | 字段 | 说明 |
| --- | --- | --- |
| 共用 | `type` / `name` | `oidc` 或 `command`；`name` 用在登录入口和报错信息里 |
| `oidc` | `issuer` | 必填。OpenCode 从它的 `/.well-known/openid-configuration` 读取各端点 |
| `oidc` | `client_id` | 必填。建议注册公有客户端（走 PKCE） |
| `oidc` | `client_secret` | 仅身份提供商要求时填写 |
| `oidc` | `scope` | 默认 `openid`；加 `offline_access` 才能续期 |
| `oidc` | `token` | `access`（默认）发 access token，`id` 发 ID token |
| `oidc` | `callback_port` / `redirect_uri` | 需要固定回调地址时填写，默认 `http://127.0.0.1:<port>/callback` |
| `command` | `command` | 程序与参数数组。输出裸令牌，或含 `token` 与可选 `expires_at`（ISO 8601 或 Unix 秒）的 JSON |

#### 5.2 登录并验证

```bash
opencode auth login litellm
opencode auth list
```

**你应该看到**：`/connect` 里 `litellm` 只提供 `Sign in with Acme SSO` 一个登录入口，登录后显示为 `alice@acme.com · Acme SSO`；`jira` 这个 MCP 服务器在 `/mcps` 里显示同一份登录。

几个值得记住的行为：

- **令牌续期**：`oidc` 令牌在过期前 30 秒自动刷新。`command` 令牌用到 `expires_at` 为止，没给 `expires_at` 时 5 分钟后重跑命令；命令要在 60 秒内结束，输出不能超过 1 MiB。
- **引用方式**：`providers.<id>.identity` 和 `mcp.servers.<name>.identity` 把令牌作为 `Authorization: Bearer <token>` 发送，替代原来保存的 Key 或该服务器自己的 OAuth。
- **自定义请求头**：网关不从 `Authorization` 读令牌时，在 `headers` 里写 `{identity:<id>}`，例如 `"x-portkey-api-key": "{identity:acme}"`。同时仍要在 `identity` 里指明该身份，`/connect` 才会提供登录；这时令牌只出现在这个请求头里。
- **登出即全部失效**：在任一处移除登录，所有引用该身份的 Provider 和 MCP 服务器一起登出；未重新登录前请求会报 `Sign in to Acme SSO in /connect.`

#### 5.3 提前提示需要登录（`v2.6.7` 起默认启用）

在 `v2.6.3`～`v2.6.6` 中，提前检测 OIDC 登录状态需要开启 `experimental.identity_status`。从 **`v2.6.7`** 起该能力已正式转正并移除实验开关：引用了 `oidc` 身份的 Provider 在没人登录时会自动标记为「需要登录」，`/connect` 和桌面端会主动提示登录，不再等到第一次请求才报错。

此外，`v2.6.7` 还为内置 LiteLLM 补齐了三项企业网关增强：自动从 `models.dev` 补全模型元数据（保留已有覆盖）、从 `/v1/model/info` 读取 `reasoning_effort_levels` 与 `default_reasoning_effort`，以及通过 `experimental.litellm_gateways` 为多个命名网关提供独立登录和独立目录。

#### 5.4 企业网关 Provider

| 网关 | Provider ID | `v2.6.3` 状态 | 模型来源 |
| --- | --- | --- | --- |
| LiteLLM | `litellm` | 默认启用 | 列出当前登录用户所在团队可用的模型；也支持 LiteLLM 自己的浏览器登录 |
| Kong AI Gateway | `kong` | 默认启用 | Kong 本身不列模型。路由把 `GET <route>/models` 转到 OpenAI 风格列表时才会自动发现，否则在 `models` 里手写 |
| Portkey | `portkey` | 实验（`experimental.portkey: true`） | 从 Portkey Model Catalog 读取 API Key 可用的模型，限制、能力、价格来自 models.dev |
| Bifrost | `bifrost` | 实验（`experimental.bifrost: true`） | 从网关读取虚拟密钥可用的模型，模型名形如 `<provider>/<model>` |

自定义的 OpenAI 兼容网关可以配 `discovery` 自动读取模型列表。字段细节见 [模型提供商附录](/appendix/providers)，治理视角见 [5.11 企业版功能](./11-enterprise)。

---

## 检查点 ✅

- [ ] 方式 A：在 `providers.<id>` 配置内网网关并注入环境变量后，`opencode run --standalone --model corp-gateway/...` 能跑通
- [ ] 方式 B：`https://<host>/.well-known/opencode` 能返回 JSON，`opencode auth login <url>` 与 `opencode auth list` 均正常
- [ ] 方式 C：加载 `@opencode/plugin` 插件后，`opencode auth login corp-gateway` 能走自定义 `oauth` 流程并保存凭据
- [ ] 方式 D：`identities` 里声明身份后，`opencode auth login litellm` 能走 `Sign in with Acme SSO`，且没有配置任何 `identities` 开关
- [ ] 团队默认模型已指向内网 Provider，且必要时通过系统托管目录、MDM 或组策略的 `policies` 限制外网 Provider

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 登录后在另一个终端里 `echo $COMPANY_AI_TOKEN` 没有值 | well-known 的 `auth.env` 只用于配置变量替换，不会写入系统 shell 的 `process.env` | 在 `providers.<id>.settings.apiKey` 中使用 `"{env:COMPANY_AI_TOKEN}"`，并用 `opencode run` 验证 |
| 照旧教程写 `provider` 或 `disabled_providers` 不生效 | v2 已改为复数 `providers` 与策略数组 `policies` | 改为 `providers.<id>`，并用 `policies` 中的 `provider.use` 控制允许/拒绝 |
| 找不到 `~/.local/share/opencode/auth.json` | v2 凭据已迁移至 SQLite 数据库 | 用 `opencode auth list` / `export` / `import` 管理凭据，用 `opencode debug paths db` 查看数据库路径 |
| 同一机器多个进程（`acp`、`serve --service`、TUI）共用一个 OAuth 登录，到期时一起掉线（`refresh token has already been used`） | 凭据刷新的跨进程文件锁放在 state 目录（`XDG_STATE_HOME`），各进程的 state 目录不一致时锁互不可见；或刷新中的进程在新 token 写回前退出 | 用 `opencode debug paths db` 和 `opencode debug paths state` 核对每个进程两条路径都一致，systemd / 容器 / cron 里统一环境变量；不要混用 v1 与 v2 二进制，详见[故障排除](../appendix/troubleshoot#oauth-refresh-lock) |
| `opencode auth login <url>` 报发现失败 | `/.well-known/opencode` 不可达、超时（15 秒）或返回非 JSON（如 SSO 登录页 HTML） | 先用 `curl -i https://<host>/.well-known/opencode` 验证返回状态码与 JSON 结构 |
| 远程 well-known 配置改了但本机没立刻生效 | 后台轮询间隔为 10 分钟 | 等待下一个 10 分钟周期，或重启服务 / 重新执行 `opencode auth login <url>` |
| 容器里能登录，本地不行（或反过来） | 根证书链或 `auth.command` 路径差异 | 确保容器和本机都安装公司根证书，且 `auth.command` 在两边都可执行 |
| 担心 well-known 不安全 | 远程 JSON 既能下发 `auth.command`，也能下发 `config` | 只部署在可信内网域名，限制访问权限，对返回内容做审计，必要时配合系统托管目录 `policies` 兜底 |
| 配了 `OPENCODE_FLAGS=identities` 还在纠结要不要留 | `v2.6.3` 已删除该 flag，`identities` 默认启用 | 直接删掉这项配置，功能不受影响 |
| `/connect` 里没出现 `Sign in with Acme SSO` | `identities.<id>` 的 `type` 不是 `oidc`，或 Provider 没写 `identity` | 只有 `oidc` 身份才提供登录入口；`command` 身份不需要登录，检查命令本身是否能输出令牌 |
| 登录后请求报 `Sign in to Acme SSO in /connect.` | 该身份的登录已登出，或登录已过期且无法续期 | 在 `/connect` 重新登录；长期无人登录时可用 `identity_status` 提前提示 |
| Windows 组策略不生效 | 用 32 位工具写进了 `WOW6432Node`，或 `Config` 值不是合法 JSON | OpenCode 读的是 64 位注册表视图，用 64 位工具或 Intune 下发，并用 `opencode debug config` 核对 |

---

## 本课小结

你学会了：

1. **环境变量 + 托管配置**：最省事，用 `providers.<id>` 与系统托管 `policies` 适配本机/K8s/CI；托管来源依次是系统目录、macOS MDM、Windows 组策略
2. **well-known**：适合团队统一登录与下发默认配置，凭据存 SQLite，配置每 10 分钟自动轮询刷新
3. **认证插件**：用 `@opencode/plugin` 的 `ctx.integration.transform` 实现 OAuth、自动刷新与撤销
4. **`identities` 公司统一登录**：`v2.6.3` 默认启用，`oidc` 身份自动续期、一次登录多处复用，`command` 身份免登录；LiteLLM 与 Kong 默认启用，Portkey 与 Bifrost 为实验开关

---

## 下一课预告

> 下一课我们会系统学习插件系统，了解除了认证之外，如何用插件扩展工具、拦截事件与定制工作流。
>
> 下一课：**[5.12a 插件基础](./12a-plugins-basics)**。

::: tip 🏢 需要推进 `/.well-known/opencode` 或企业 OIDC 统一认证落地？
如果团队在对接内部 IdP、MDM / Windows 组策略下发或私有 AI 网关集成时需要落地咨询与内训支持，欢迎前往 [社群与企业落地交流](/community#enterprise) 联系沟通。
:::

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.6.3`（tag `v2.6.3`，发布于 2026-12-17）。所有行号都可以用 `git -C opencode show v2.6.3:<路径>` 逐行核对。

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 系统托管配置目录（macOS/Linux/Windows）与 MDM plist 发现 | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L15-L69) | 15-69 |
| 配置源发现（Windows 启用组策略 `registry`） | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L155-L193) | 155-193 |
| 通过 `advapi32.dll` `RegGetValueW` 读取 64 位注册表视图的 `Config` 值 | [`packages/core/src/config/host.bun.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/host.bun.ts#L26-L56) | 26-56 |
| 配置加载顺序与 MDM plist、组策略的读取 | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L279-L323) / [`L362-L446`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L362-L446) | 279-323, 362-446 |
| `providers.<id>` 集成与 `key` / `env` 认证方法注册 | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/provider.ts#L26-L48) | 26-48 |
| `identity` 写入 Provider 的 `experimental.identity` | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/provider.ts#L65-L69) | 65-69 |
| `Config.Provider` Schema（`env`、`package`、`identity`、`discovery`、`models`） | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L130-L145) | 130-145 |
| `Config.Identity` Schema（OIDC 与 Command 身份、`token` 取值） | [`packages/schema/src/config/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/identity.ts#L6-L50) | 6-50 |
| 身份配置插件：无条件加载，仅 `identity_status` 受开关控制 | [`packages/core/src/config/plugin/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/identity.ts#L12-L58) | 12-58 |
| 身份服务：`Sign in with <name>` 登录入口与「需要登录」状态 | [`packages/core/src/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/identity.ts#L145-L198) | 145-198 |
| 身份服务：`Authorization: Bearer` 与 `{identity:<id>}` 请求头占位符 | [`packages/core/src/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/identity.ts#L64-L104) | 64-104 |
| 身份服务：`command` 身份的执行、缓存与超时（60 秒 / 5 分钟） | [`packages/core/src/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/identity.ts#L26-L50) / [`L286-L317`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/identity.ts#L286-L317) | 26-50, 286-317 |
| 托管策略 `policies`（`provider.use`、`integration.use` 等）生效逻辑 | [`packages/core/src/config/plugin/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/policy.ts#L27-L96) | 27-96 |
| `policies` Action 与 Statement Schema 定义 | [`packages/schema/src/config/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/policy.ts#L8-L43) | 8-43 |
| `/.well-known/opencode` Manifest 解析、缓存与 `refresh()` 实现 | [`packages/core/src/wellknown.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/wellknown.ts#L12-L176) | 12-176 |
| well-known 后台 10 分钟定时轮询与配置重载 | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L524-L555) | 524-555 |
| `opencode auth login <url>` 发现 well-known 与交互登录流程 | [`packages/cli/src/commands/handlers/auth/login.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/auth/login.ts#L61-L79) | 61-79 |
| `opencode auth list / logout / export / import / switch` CLI 定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/commands.ts#L189-L250) | 189-250 |
| SQLite 凭据持久化与 OAuth 提前 5 分钟加锁刷新 | [`packages/core/src/credential.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/credential.ts#L32-L61) | 32-61 |
| `@opencode/plugin` 的 `ctx.integration.transform` 与 5 种认证方法接口 | [`packages/plugin/src/promise/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/integration.ts#L10-L116) | 10-116 |
| 实验开关注册表（`identity_status` 仍在，`identities` 已移除） | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/flag.ts#L10-L67) | 10-67 |
| LiteLLM Provider（无 flag 判断） | [`packages/core/src/plugin/provider/litellm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/litellm.ts#L27-L35) / [`L112-L114`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/litellm.ts#L112-L114) | 27-35, 112-114 |
| Kong AI Gateway Provider（无 flag 判断，`GET <route>/models` 发现模型） | [`packages/core/src/plugin/provider/kong.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/kong.ts#L22-L31) / [`L88-L90`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/kong.ts#L88-L90) / [`L385-L414`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/kong.ts#L385-L414) | 22-31, 88-90, 385-414 |
| Portkey Provider（`portkey` 开关） | [`packages/core/src/plugin/provider/portkey.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/portkey.ts#L22-L37) / [`L82-L85`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/portkey.ts#L82-L85) | 22-37, 82-85 |
| Bifrost Provider（`bifrost` 开关） | [`packages/core/src/plugin/provider/bifrost.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/bifrost.ts#L23-L44) / [`L107-L110`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/bifrost.ts#L107-L110) | 23-44, 107-110 |
| `discovery` 字段与三种格式 Schema | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L75-L89) | 75-89 |
| 远程 MCP 服务器 `identity` 字段 | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/mcp.ts#L62-L65) | 62-65 |

**关键类型**：
- `WellKnown.Manifest`：`{ auth?: { command, env }, config?, remote_config?: { url, headers? } }`
- `IntegrationMethod`：`oauth` | `command` | `key` | `external` | `env`
- `ConfigIdentity.Info`：`oidc`（`issuer`、`client_id`、`scope`、`token` 等）| `command`（`command: string[]`）

</details>
