---
title: "5.11 企业版功能与安全治理"
subtitle: "团队与企业级安全治理"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.11"
duration: "22 分钟"
level: "进阶"
description: "了解 OpenCode v2 的企业级安全治理体系：顶层 policies 策略、permissions 权限、系统目录/MDM/Windows 组策略托管配置、Console 工作区下发、公司统一登录 identities 与 LiteLLM/Kong/Portkey/Bifrost 企业网关。"
tags:
  - "企业"
  - "团队"
  - "安全治理"
prerequisite:
  - "5.1 配置全解"
---

# 5.11 企业版功能与安全治理

> 💡 **一句话总结**：掌握 OpenCode `v2.6.3` 的企业级安全治理、策略管控与中央配置下发机制，安全地在团队和内网环境中推广落地。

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
- 说出 `v2.6.3` 的三种操作系统级托管来源：系统目录、macOS MDM、Windows 组策略
- 理解 Console 工作区下发配置的优先级和安全边界
- 用默认启用的 `identities` 接公司统一登录，分清 LiteLLM、Kong、Portkey、Bifrost 四个网关 Provider 的状态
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

OpenCode 核心是开源的，默认在本地运行，不向官方服务器存储你的源码或上下文。在 OpenCode `v2.6.3` 中，团队与企业治理主要通过以下能力组合落地：

| 能力维度 | 开源本地使用 | 团队 / 企业治理 |
| --- | --- | --- |
| 核心编码与 Agent 能力 | ✅ | ✅ |
| 本地处理（不存储代码到官方） | ✅ | ✅ |
| 顶层 `policies` 访问策略管控 | ✅（本地配置） | ✅（支持组织级下发，优先级高于用户/项目配置） |
| `permissions` 工具权限控制 | ✅ | ✅ |
| `/.well-known/opencode` 中央配置与认证 | 手动配置 | ✅（统一认证 + 10 分钟热刷新） |
| 操作系统级托管配置（系统目录 / MDM / 组策略） | 手动配置 | ✅（优先级最高，用户无法覆盖） |
| Console 工作区下发配置 | 需登录 | ✅（约 5 分钟自动刷新） |
| 公司统一登录 `identities` | 手动配置 | ✅（`v2.6.3` 默认启用） |
| 企业网关 Provider（LiteLLM / Kong 默认，Portkey / Bifrost 实验） | 手动配置 | ✅ |
| 内部 AI 网关强制路由 | 手动配置 | ✅（配合 `provider.use` 策略锁死） |
| 私有 NPM 注册表（`.npmrc`） | ✅ | ✅ |

---

## 数据安全与会话分享变更

<AdInArticle />

### 数据处理边界

**OpenCode 不存储你的代码或上下文数据。** 所有会话记录保存在本地 SQLite 数据库（`opencode.db`）中，模型请求直接发往你配置的 AI 提供商或企业内部 AI 网关。

### 关于旧版 `/share` 网页分享

在 OpenCode v2（`v2.6.3`）中，**旧版公开网页分享功能已移除**，不再需要像 v1 那样为了防泄密而在 `opencode.json` 中强制补写 `"share": "disabled"`。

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

## 核心治理手段三：操作系统级托管配置

`/.well-known/opencode` 适合「下发默认值」，但强制性的规则要放在用户和仓库都改不了的地方。`v2.6.3` 的配置加载顺序从低到高是：用户与项目配置 → `OPENCODE_CONFIG_CONTENT` → 托管配置。托管配置有三个来源，**排在后面的覆盖前面的**：

| 平台 | 托管来源 | 位置 / 形式 |
| --- | --- | --- |
| macOS / Linux / Windows | 系统配置目录 | `/Library/Application Support/opencode/opencode.json`、`/etc/opencode/opencode.json`、`C:\ProgramData\opencode\opencode.json` |
| macOS | MDM 托管偏好 | `/Library/Managed Preferences/<user>/ai.opencode.managed.plist`，不存在时回退到 `/Library/Managed Preferences/ai.opencode.managed.plist` |
| Windows | 组策略（GPO） | 注册表 `HKLM\SOFTWARE\Policies\opencode` 下的 `Config` 字符串值 |

Windows 的系统目录取自 Windows 所在盘符（`C:\ProgramData\opencode`），故意不读 `%ProgramData%` 环境变量，因为启动 OpenCode 的进程可以随意改它。

### Windows 组策略（`v2.6.3` 新增）

Windows 以前只有 `C:\ProgramData\opencode` 这个系统目录，而默认任何用户都能往里面写文件。`v2.6.3` 新增了组策略通道：

- **键与值**：`HKLM\SOFTWARE\Policies\opencode` 下的 `Config` 字符串值（`REG_SZ`），内容就是一份完整的 OpenCode 配置 JSON，格式和 `opencode.json` 相同。
- **读取方式**：OpenCode 通过 `advapi32.dll` 的 `RegGetValueW` 读取，固定使用 **64 位注册表视图**。值不存在时直接跳过，读取失败只记一条警告，不影响启动。
- **为什么更安全**：`HKLM` 只有管理员能写，普通用户没法靠改文件绕过策略。
- **优先级**：组策略排在 MDM 和系统目录之后，三者之中优先级最高。

用 64 位 PowerShell 写入一个「只允许内网网关」的策略（生产环境请用 Intune 或组策略管理控制台下发）：

```powershell
New-Item -Path "HKLM:\SOFTWARE\Policies\opencode" -Force | Out-Null
New-ItemProperty -Path "HKLM:\SOFTWARE\Policies\opencode" -Name "Config" -PropertyType String -Force -Value '{"$schema":"https://opencode.ai/config.json","policies":[{"action":"provider.use","resource":"*","effect":"deny"},{"action":"provider.use","resource":"company-gateway","effect":"allow"}]}'
```

::: warning 托管配置里不要用 `{env:VAR}` 和 `{file:...}`
环境变量和家目录由用户自己控制。写在托管配置里的变量替换，等于把最终取值的决定权交还给用户。
:::

---

## 核心治理手段四：Console 工作区托管配置

除了自己托管文件和域名，OpenCode Console 的工作区也能下发配置。成员在 `/connect` 里登录组织的 Console 账号后，OpenCode 会拉取工作区配置（`GET /api/v2/config`），合并成一个「集成配置文档」。`v2.6.3` 的规则是：

- **设置低于用户，策略高于用户**：工作区下发的普通设置排在用户和项目配置之下（用户可以覆盖，比如换默认模型）；它带的 `policies` 排在用户和项目策略之上，仓库里的 `allow` 解不开组织的 `deny`。
- **低于本机托管配置**：MDM、组策略和系统目录的策略仍然压过工作区策略，所以本机托管文件应当作为基线。
- **只接收白名单字段**：`providers`、`model`、`default_agent`、`agents`、`mcp`（仅远程服务器）、`policies`、`compaction`、`tool_output`、`media`、`warming`、`websearch`。插件、本地命令、`shell`、`permissions` 永远到不了本机，Agent 里的 `allow` 权限规则会被丢弃。
- **凭据不落地**：工作区 `providers` 里的 `env` 和 `apiKey`、`authToken`、`accessToken` 会被剥离，只能使用这次登录的凭据。
- **断线不掉策略**：拉取失败时继续沿用上一次的配置，避免「网络一抖组织策略就失效」。正常情况下约 5 分钟刷新一次。
- **不可被本地关闭**：`opencode.provider.opencode`（Console 连接）和 `opencode.config.policy`（策略执行）这两个内置插件，不能通过 `plugins` 里的 `-id` 写法移除。

被工作区策略拦截时，报错会写明来源：`Blocked by <组织名>'s policy`。

要让成员**只能**使用你们的 Console 工作区，可以在托管配置里加（把 `<组织 ID>` 换成工作区的 organization ID）：

```jsonc
{
  "policies": [
    { "action": "integration.connect", "resource": "*", "effect": "deny" },
    { "action": "integration.connect", "resource": "opencode", "effect": "allow" },
    { "action": "integration.use", "resource": "*", "effect": "deny" },
    { "action": "integration.use", "resource": "opencode#<组织 ID>", "effect": "allow" }
  ]
}
```

---

## 企业网关与公司统一登录

这一节只讲「有什么、默认开不开」。具体的配置步骤和身份字段见 [5.11a 企业认证集成](/5-advanced/11a-enterprise-auth)，网关的字段细节见 [模型提供商附录](/appendix/providers)。

### 公司统一登录 `identities` 默认启用

`identities` 用来定义「怎么拿到公司签发的令牌」，有两种：

- `oidc`：走 OpenID Connect 浏览器登录，`/connect` 里会出现一个 `Sign in with <身份名>` 的登录入口。一次登录覆盖所有引用它的 Provider 和远程 MCP 服务器，令牌过期前自动续期。
- `command`：执行一条本机命令，输出裸令牌或含 `token` 字段的 JSON，不需要登录界面。

`v2.5.1` 及更早版本必须设置 `OPENCODE_FLAGS=identities` 或 `experimental.identities: true`。`v2.6.0` 起 `identities` 已默认启用；`v2.6.7` 进一步将 `identity_status` 转正为默认行为——引用了 `oidc` 身份但还没人登录的 Provider 会直接被标记为「需要登录」，`/connect` 和桌面端会主动提示，无需再配置实验开关。

若团队同时接入多个独立的 LiteLLM 网关，`v2.6.7` 新增可选开关 `experimental.litellm_gateways`，支持为每个命名网关分别提供独立的浏览器登录和模型目录。

### 企业网关 Provider

::: tip 🔌 LiteLLM 无需额外安装第三方插件
很多读者会搜索「OpenCode LiteLLM plugin」，但在 OpenCode v2（`v2.6.0+`）中，**LiteLLM 已是默认启用的内置 Provider 插件（`opencode.provider.litellm`）**，无需安装任何 npm 插件：直接配置 `LITELLM_API_KEY` + `LITELLM_BASE_URL`，或在 `/connect` 里选择 **Sign in with LiteLLM**（支持 LiteLLM `v1.99.0+` 的 `/.well-known/litellm-cli-auth` 浏览器 PKCE 登录）；多网关场景可开启 `experimental.litellm_gateways`（`v2.6.7`）。
:::

| 网关 | Provider ID | `v2.6.3` 状态 | 识别的环境变量 | 开启方式 |
| --- | --- | --- | --- | --- |
| LiteLLM | `litellm` | 默认启用 | `LITELLM_API_KEY`（或 `LITELLM_PROXY_API_KEY`）、`LITELLM_BASE_URL`（或 `LITELLM_PROXY_URL`） | 无需开关。`v2.5.1` 需要的 `litellm` flag 已移除 |
| Kong AI Gateway | `kong` | 默认启用 | `KONG_API_KEY`、`KONG_BASE_URL` | 无需开关 |
| Portkey | `portkey` | 实验 | `PORTKEY_API_KEY`、`PORTKEY_BASE_URL` | `OPENCODE_FLAGS=portkey` 或 `experimental.portkey: true` |
| Bifrost | `bifrost` | 实验 | `BIFROST_API_KEY`、`BIFROST_BASE_URL` | `OPENCODE_FLAGS=bifrost` 或 `experimental.bifrost: true` |

四个网关都通过 `@opencode/ai/providers/openai-compatible` 调用，也都支持用 `identity` 引用公司身份来发令牌。

### 自定义网关的动态模型发现

其它 OpenAI 兼容网关继续用自定义 Provider。`v2.6.3` 新增 `providers.<id>.discovery`，让 OpenCode 直接从网关的模型列表读取模型，不用再手写 `models`：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "company-gateway": {
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": { "baseURL": "https://ai-gateway.company.internal/v1" },
      "discovery": { "format": "openai" }
    }
  }
}
```

| `format` | 读取内容 | 默认列表地址 |
| --- | --- | --- |
| `openai` | 只有模型 ID | `<baseURL 路径>/models` |
| `openrouter` | 模型 ID、上下文上限、输入模态、工具与推理支持、价格 | `<baseURL 路径>/models` |
| `litellm` | LiteLLM 的 `/v1/model/info`（部署、上游模型、能力与成本） | `<baseURL 路径去掉末尾 /v1>/v1/model/info` |

可选的 `path` 用来指定列表路径（如 `/v1/models`）。它是 `settings.baseURL` **主机根下的路径**，不会拼在 baseURL 的路径后面；指向其它主机的路径会被忽略，凭据不会发到别处。模型清单约每 10 分钟刷新一次，配置或登录状态变化时也会立即刷新。`litellm`、`kong`、`portkey`、`bifrost` 这四个内置网关在各自的插件里发现模型，不使用 `discovery`。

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
| 员工在项目里私自配了外部 API Key 绕过网关 | 未配置组织级 `provider.use` 策略 | 通过托管配置或 `/.well-known/opencode` 下发 `policies`，默认 `deny *` 仅 `allow` 内部网关 |
| Windows 用户自己往 `C:\ProgramData\opencode` 放了 `opencode.jsonc` 或 `plugins` | 系统目录默认任何用户可写 | 改用组策略 `HKLM\SOFTWARE\Policies\opencode` 下发，或收紧该目录的 ACL |
| 组策略写了却不生效 | 用 32 位工具写进了 `WOW6432Node`，或 `Config` 值不是合法 JSON | 用 64 位工具写入；用 `opencode debug config` 查看是否加载了该来源 |
| 配了 `OPENCODE_FLAGS=identities` 或 `litellm` 却没有效果 | `v2.6.3` 已删除这两个 flag，功能默认启用 | 去掉这两项配置；功能不工作时检查 `identities` 定义或网关地址 |
| `providers.litellm.discovery` 写了没反应 | 四个内置网关不走通用模型发现 | 内置网关自动发现模型；`discovery` 只用于自定义 Provider |
| Console 策略和本机系统文件冲突 | 本机托管配置优先级更高 | 把系统文件当作基线，冲突时以系统文件为准 |
| 内网环境下安装插件失败 | 未配置私有 NPM 注册表认证 | 先执行 `npm login` 或在 `~/.npmrc` 配置私有源与 Token |

---

## 本课小结

1. OpenCode 默认本地运行，不向官方存储源码；v2 已移除旧版公开网页分享，不再需要把 `"share": "disabled"` 当成必配项
2. 企业安全治理的核心是顶层 **`policies`**（如 `provider.use`、`tool.use`、`mcp.use`、`skill.use`、`plugin.use`）与 **`permissions`**
3. 通过 **`/.well-known/opencode`** 可实现组织级认证、中央配置与高优先级策略下发
4. **操作系统级托管**有三个来源：系统目录、macOS MDM、Windows 组策略（`v2.6.3` 新增，读 64 位注册表视图的 `Config` 值），优先级最高
5. **Console 工作区**下发的设置低于用户配置，策略高于用户配置，但低于本机托管配置；只接收白名单字段
6. **公司统一登录** `identities` 在 `v2.6.3` 默认启用；LiteLLM 与 Kong 默认启用，Portkey 与 Bifrost 是实验开关；自定义网关可用 `discovery` 动态发现模型
7. 私有 NPM 注册表通过标准 `~/.npmrc` 自动生效

---

## 下一课预告

> 下一课我们把“企业环境最容易卡的那一步”补齐：怎么通过 `/.well-known/opencode` 把公司的统一认证和中央配置接进 OpenCode，做到自动拿 Token、10 分钟热刷新策略。
>
> 下一课：**[5.11a 企业认证集成](/5-advanced/11a-enterprise-auth)**。

::: tip 🏢 正在推进企业级安全治理或团队落地？
如果你的团队正在规划 OpenCode 托管策略（`policies`）、SSO/OIDC 统一认证、企业 AI 网关接入或内部培训，欢迎前往 [社群与企业落地交流](/community#enterprise) 联系沟通。
:::

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.6.3`（tag `v2.6.3`，发布于 2026-12-17）。所有行号都可以用 `git -C opencode show v2.6.3:<路径>` 逐行核对。

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 顶层配置 Schema（`share` / `enterprise` / `permissions` / `policies`） | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L43-L68) | 43-68 |
| `identities` 顶层字段（已去掉「需要 identities flag」的说明） | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L121-L124) | 121-124 |
| `policies` 动作清单与 Statement Schema | [`packages/schema/src/config/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/policy.ts#L8-L43) | 8-43 |
| 远端配置白名单字段与集成文档（策略高于用户，设置低于用户） | [`packages/core/src/config/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/integration.ts#L66-L98) / [`L131-L213`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/integration.ts#L131-L213) | 66-98, 131-213 |
| 托管策略先于用户策略评估（含「被组织策略拦截」提示文案） | [`packages/core/src/managed-policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/managed-policy.ts#L10-L43) | 10-43 |
| 策略运行时评估插件（`provider.use` / `websearch.use` / `mcp.use` / `skill.use`） | [`packages/core/src/config/plugin/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/policy.ts#L14-L98) | 14-98 |
| 配置源清单与系统目录、MDM plist、组策略键的定义 | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L15-L69) | 15-69 |
| 配置源发现（Windows 启用 `registry`） | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L155-L193) | 155-193 |
| 通过 `advapi32.dll` `RegGetValueW` 读取 64 位注册表视图的 `Config` 值 | [`packages/core/src/config/host.bun.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/host.bun.ts#L26-L56) | 26-56 |
| 读取 Windows 自身目录（不信任 `%SystemRoot%`） | [`packages/core/src/config/host.bun.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/host.bun.ts#L5-L24) | 5-24 |
| 配置加载顺序：托管策略最先，集成文档次之，托管设置最后 | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L362-L446) | 362-446 |
| 读取 MDM plist 与组策略的 `Config` 值 | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L279-L323) | 279-323 |
| 只有托管策略能扣下集成文档（`integration.use`） | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L262-L277) | 262-277 |
| Console 插件：拉取 `GET /api/v2/config` 并合并为集成文档 | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L331-L362) / [`L661-L690`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L661-L690) | 331-362, 661-690 |
| Console 配置约 5 分钟轮询、失败时沿用上次配置 | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L36-L39) / [`L316-L329`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L316-L329) | 36-39, 316-329 |
| Console 插件与策略插件不可被 `plugins` 移除 | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L307-L309) | 307-309 |
| 实验开关注册表（`identity_status`、`portkey`、`bifrost`；无 `identities` / `litellm`） | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/flag.ts#L10-L67) | 10-67 |
| 身份配置插件（无条件加载，仅 `identity_status` 受开关控制） | [`packages/core/src/config/plugin/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/identity.ts#L12-L58) | 12-58 |
| LiteLLM Provider（无 flag 判断） | [`packages/core/src/plugin/provider/litellm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/litellm.ts#L27-L35) / [`L112-L114`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/litellm.ts#L112-L114) | 27-35, 112-114 |
| Kong AI Gateway Provider（无 flag 判断） | [`packages/core/src/plugin/provider/kong.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/kong.ts#L22-L31) / [`L88-L90`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/kong.ts#L88-L90) | 22-31, 88-90 |
| Portkey Provider（`portkey` 开关） | [`packages/core/src/plugin/provider/portkey.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/portkey.ts#L22-L37) / [`L82-L85`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/portkey.ts#L82-L85) | 22-37, 82-85 |
| Bifrost Provider（`bifrost` 开关） | [`packages/core/src/plugin/provider/bifrost.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/bifrost.ts#L23-L44) / [`L107-L110`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/bifrost.ts#L107-L110) | 23-44, 107-110 |
| `discovery` 字段与三种格式 Schema | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L75-L89) / [`L141-L143`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L141-L143) | 75-89, 141-143 |
| 网关模型发现插件（读取自定义 Provider 的 `discovery`） | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L162-L201) | 162-201 |
| 模型列表地址 `listURL` 与三种格式的 `fetchModels` | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L395-L457) | 395-457 |
| 内置网关在自己的插件里发现模型，不使用 `discovery` | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L23-L24) | 23-24 |
| 模型清单周期刷新（`SharedCache.interval` = 10 分钟） | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L312-L337) / [`packages/core/src/shared-cache.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/shared-cache.ts#L9) | 312-337, 9 |
| `/.well-known/opencode` 清单解析与远端配置拉取 | [`packages/core/src/wellknown.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/wellknown.ts#L1-L90) | 1-90 |

</details>
