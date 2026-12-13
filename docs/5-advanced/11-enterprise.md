---
title: "5.11 企业版功能与安全治理"
subtitle: "团队与企业级安全治理"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.11"
duration: "15 分钟"
level: "进阶"
description: "了解 OpenCode v2 的企业级安全治理体系：顶层 policies 策略、permissions 权限、/.well-known/opencode 中央配置与内部 AI 网关管控。"
tags:
  - "企业"
  - "团队"
  - "安全治理"
prerequisite:
  - "5.1 配置全解"
---

# 5.11 企业版功能与安全治理

> 💡 **一句话总结**：掌握 OpenCode v2 的企业级安全治理、策略管控与中央配置下发机制，安全地在团队和内网环境中推广落地。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/enterprise-notes.mini.webp"
     alt="5.11 企业版功能学霸笔记"
     data-zoom-src="/images/5-advanced/enterprise-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 分清 OpenCode 开源版与企业级治理能力的关系
- 使用 v2 顶层 `policies` 与 `permissions` 锁定内部 AI 网关与工具边界
- 了解 `/.well-known/opencode` 中央配置下发与私有 NPM 注册表配置
- 避开旧版 v1 遗留配置（如 `"share": "disabled"`）的过时做法

---

## 你现在的困境

- 个人用 OpenCode 很顺手，想在团队或公司内部推广
- 安全团队追问：代码会不会上传到第三方？员工会不会私自连外部免费模型？
- 网上搜到的教程还在写旧版 `"share": "disabled"` 和 `"enterprise.url"`，不知道 v2 真正该怎么配

---

## 什么时候用这一招

- 当你需要：确保代码与对话数据不离开企业信任的 AI 网关或内网环境
- 而且需要：通过中央策略统一限制可用的模型提供商、MCP 服务、Skill 与插件

---

## 开源版 vs 企业级治理能力

OpenCode 核心是开源的，默认在本地运行，不向官方服务器存储你的源码或上下文。在 OpenCode v2 中，团队与企业治理主要通过以下能力组合落地：

| 能力维度 | 开源本地使用 | 团队 / 企业治理 |
| --- | --- | --- |
| 核心编码与 Agent 能力 | ✅ | ✅ |
| 本地处理（不存储代码到官方） | ✅ | ✅ |
| 顶层 `policies` 访问策略管控 | ✅（本地配置） | ✅（支持组织级下发，优先级高于用户/项目配置） |
| `permissions` 工具权限控制 | ✅ | ✅ |
| `/.well-known/opencode` 中央配置与认证 | 手动配置 | ✅（统一认证 + 10 分钟热刷新） |
| 内部 AI 网关强制路由 | 手动配置 | ✅（配合 `provider.use` 策略锁死） |
| 私有 NPM 注册表（`.npmrc`） | ✅ | ✅ |

---

## 数据安全与会话分享变更

<AdInArticle />

### 数据处理边界

**OpenCode 不存储你的代码或上下文数据。** 所有会话记录保存在本地 SQLite 数据库（`opencode.db`）中，模型请求直接发往你配置的 AI 提供商或企业内部 AI 网关。

### 关于旧版 `/share` 网页分享

在 OpenCode v2（`v2.5.1`）中，**旧版公开网页分享功能已移除**，不再需要像 v1 那样为了防泄密而在 `opencode.json` 中强制补写 `"share": "disabled"`。

- 虽然 `share` 与 `enterprise.url` 在 Schema（`packages/schema/src/config.ts`）中仍作为历史兼容字段保留，但已不再是当前企业安全治理的核心配置项。
- 如果团队需要归档或流转会话记录，推荐使用本地导出（`opencode export`）或接入企业自建文档/工单系统。

### 代码所有权

**你和你的组织拥有 OpenCode 生成的所有代码。** 没有任何额外许可限制或所有权声明。

---

## 核心治理手段一：顶层 `policies` 策略引擎

在 OpenCode v2 中，真正用于企业安全合规的核心配置是顶层 **`policies`**（已取代旧版 `experimental.policies` 与 `enabled_providers`/`disabled_providers`）。

`policies` 是一个有序规则数组，每条规则包含 `action`、`resource` 和 `effect`（`"allow"` 或 `"deny"`），按顺序评估：

| `action` | 管控对象（`resource` 格式） | 典型企业用途 |
| --- | --- | --- |
| `provider.use` | 提供商 ID（如 `openai`、`company-gateway`、`*`） | 禁止直连外部公有云模型，只放行企业内部 AI 网关 |
| `tool.use` | `<工具名>:<输入模式>`（如 `shell:rm *`） | 禁止特定高危命令或工具调用 |
| `mcp.use` | MCP 服务器名称 | 只允许接入公司审计通过的内部 MCP 服务 |
| `skill.use` | Skill ID | 禁止加载未经审计的外部 Skill |
| `plugin.use` | 插件目标 | 禁止加载第三方不可信插件 |
| `websearch.use` | 联网搜索提供商 ID（如 `opencode`、`exa`） | 在涉密项目中关闭外网搜索 |
| `integration.connect` / `integration.use` | 集成 ID 或 `<integration>#<account>` | 控制允许连接的账号与集成来源 |
| `experimental.server.pair` | `*` | 设为 `deny` 时关闭远程配对与远程访问隧道 |

### 示例：只允许使用企业内部 AI 网关

```jsonc
// opencode.json
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "company-gateway": {
      "package": "@opencode/ai/providers/openai-compatible",
      "name": "Company AI Gateway",
      "settings": {
        "baseURL": "https://ai-gateway.company.internal/v1"
      },
      "models": {
        "claude-sonnet": {
          "name": "Claude Sonnet (Internal)"
        }
      }
    }
  },
  "policies": [
    // 默认拒绝所有模型提供商
    { "action": "provider.use", "resource": "*", "effect": "deny" },
    // 仅放行企业内部网关
    { "action": "provider.use", "resource": "company-gateway", "effect": "allow" },
    // 关闭远程设备配对与隧道
    { "action": "experimental.server.pair", "resource": "*", "effect": "deny" }
  ]
}
```

配合顶层 `permissions` 规则，还可以进一步限制 Agent 对敏感目录的读写与 Shell 执行权限（详见 [5.1a 配置基础](/5-advanced/01a-config-basics) 与 [5.5 权限管控](/5-advanced/05-permissions)）。

---

## 核心治理手段二：`/.well-known/opencode` 中央配置

单靠让每个开发者手动改本地 `opencode.json` 很难做到全员一致。OpenCode v2 原生支持 **`/.well-known/opencode`** 协议，让企业可以通过统一域名下发：

- **`auth`**：对接公司 SSO / 内部脚本自动换取 Token
- **`config` / `remote_config`**：集中下发内部 AI 网关、`providers` 与组织级 `policies`

这套机制内置了清晰的安全边界（见 `packages/core/src/config/integration.ts`）：

1. **策略优先**：远端下发的 `policies` 优先级高于用户和项目本地配置，开发者无法在本地绕过公司安全策略
2. **权限隔离**：远端配置源**永远不能**加载任意插件、执行本地命令或修改高危本机配置

关于 `/.well-known/opencode` 的完整服务端配置、客户端接入命令以及 10 分钟后台热刷新机制，我们将在下一课 **[5.11a 企业认证集成](/5-advanced/11a-enterprise-auth)** 中手把手演示。

如果你的团队处于完全断网或严格隔离的内网环境，也可以直接参考 **[内网离线部署实战](/4-scenarios/coder-intranet)**。

---

## 私有 NPM 注册表

OpenCode 通过 Bun 原生支持 `.npmrc` 文件来访问企业私有 npm 注册表（如 JFrog Artifactory、Nexus、Verdaccio）。

**登录私有注册表：**

```bash
npm login --registry=https://your-company.jfrog.io/api/npm/npm-virtual/
```

这会在 `~/.npmrc` 中写入认证信息，OpenCode 加载插件或依赖时会自动复用。

**或手动配置 `~/.npmrc`：**

```ini
# ~/.npmrc
registry=https://your-company.jfrog.io/api/npm/npm-virtual/
//your-company.jfrog.io/api/npm/npm-virtual/:_authToken=${NPM_AUTH_TOKEN}
```

> ⚠️ **注意**：开发者需先完成私有注册表认证，再启动 OpenCode。

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 照旧教程配了 `"share": "disabled"` 却发现没有 `/share` 命令 | OpenCode v2 已移除旧版公开网页分享 | 无需依赖 `share` 字段，改用 `policies` 管控数据出口 |
| 员工在项目里私自配了外部 API Key 绕过网关 | 未配置组织级 `provider.use` 策略 | 通过 `/.well-known/opencode` 下发 `policies`，默认 `deny *` 仅 `allow` 内部网关 |
| 内网环境下安装插件失败 | 未配置私有 NPM 注册表认证 | 先执行 `npm login` 或在 `~/.npmrc` 配置私有源与 Token |

---

## 本课小结

1. OpenCode 默认本地运行，不向官方存储源码；v2 已移除旧版公开网页分享，不再需要把 `"share": "disabled"` 当成必配项
2. 企业安全治理的核心是顶层 **`policies`**（如 `provider.use`、`tool.use`、`mcp.use`、`skill.use`、`plugin.use`）与 **`permissions`**
3. 通过 **`/.well-known/opencode`** 可实现组织级认证、中央配置与高优先级策略下发
4. 私有 NPM 注册表通过标准 `~/.npmrc` 自动生效

---

## 下一课预告

> 下一课我们把“企业环境最容易卡的那一步”补齐：怎么通过 `/.well-known/opencode` 把公司的统一认证和中央配置接进 OpenCode，做到自动拿 Token、10 分钟热刷新策略。
>
> 下一课：**[5.11a 企业认证集成](/5-advanced/11a-enterprise-auth)**。

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 顶层配置 Schema（`policies` / `permissions` / `share` / `enterprise`） | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L43-L70) | 43-70 |
| `policies` 策略动作与结构定义（`provider.use` / `tool.use` 等） | [`packages/schema/src/config/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/policy.ts#L1-L45) | 1-45 |
| 远端配置安全边界与策略优先级 | [`packages/core/src/config/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/integration.ts#L35-L90) | 35-90 |
| 策略运行时评估插件 | [`packages/core/src/config/plugin/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/policy.ts#L25-L95) | 25-95 |
| `/.well-known/opencode` 清单解析与远端配置拉取 | [`packages/core/src/wellknown.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/wellknown.ts#L1-L90) | 1-90 |

</details>
