---
title: "B6 内网/离线部署"
subtitle: "让 OpenCode 在无外网环境正常运行"
course: "OpenCode 中文实战课"
stage: "第四阶段"
lesson: "4.B6"
duration: "25 分钟"
practice: "15 分钟"
level: "进阶"
description: "配置 OpenCode v2 在企业内网或离线环境运行，关闭外网模型拉取与自动更新，接入内部 AI 网关、代理与自签证书。"
tags:
  - 内网
  - 离线
  - 企业
  - 部署
prerequisite:
  - 1.4 连接模型
  - 5.1 配置全解
---

# 内网/离线部署

> 💡 **一句话总结**：关掉模型在线拉取与自动更新，配好内部 AI 网关（或 Ollama）与企业代理/证书，让 OpenCode 在纯内网稳定运行。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/4-scenarios/coder-intranet-notes.mini.webp"
     alt="B6 内网/离线部署学霸笔记"
     data-zoom-src="/images/4-scenarios/coder-intranet-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 在完全无外网的环境稳定运行 OpenCode `v2.5.1`
- 理解 v2 内置模型快照与 `OPENCODE_MODELS_PATH` / `OPENCODE_MODELS_URL` 的离线加载机制
- 用 v2 `providers.<id>` 规范接入公司内部 AI 网关或本地 Ollama / vLLM
- 配置企业 HTTP 代理、内网自签 CA 证书与双向 TLS（mTLS）
- 排查内网启动超时、401/403、证书校验失败等常见问题

---

## 你现在的困境

- 公司内网不能访问外网，担心 OpenCode 启动时卡在拉取模型列表或检查更新
- 网上搜到的都是旧版 v1 环境变量，不确定在 `v2.5.1` 里哪些还有效
- 想接入公司内部的 OpenAI 兼容网关（或 vLLM / Ollama），但不知道 v2 的 `providers` 怎么写
- 内网网关用了公司自签 HTTPS 证书或强制走企业代理，请求直接报错

---

## 什么时候用这一招

- 企业内网环境，机器不能访问外网
- 安全合规要求，不允许任何代码或数据出内网
- 离线开发环境（无网机房、保密研发网）
- CI/CD 环境，想加速启动、避免外网抖动

---

## 🎒 开始前的准备

- [ ] 有一个可用的内部 AI 网关（OpenAI 兼容接口）或本地 Ollama / vLLM
- [ ] 了解 [1.4 连接模型](../1-start/04-connect) 的基本配置方式
- [ ] （可选）如使用源码构建版而非官方发行包，确认本地已安装 ripgrep：`rg --version`（官方发行包已内置 `rg`）

---

## 核心思路

相比旧版 v1，OpenCode `v2.5.1` 对内网环境友好得多：
1. **已内置模型目录离线快照**：二进制内直接打包了 `models-dev` 快照，即使完全断网且不手动下载 `models.json`，关闭在线拉取后也能直接回退到内置快照；缓存也改存内部 KV 数据库，不再依赖旧版 `~/.cache/opencode/models.json` 固定路径。
2. **默认启动不再自动执行 `bun add @opencode-ai/plugin`**：旧版 v1 中“启动卡死在默认插件安装”的问题已在 v2 架构中消除；只有当你在配置里显式声明了外部 npm 插件或需要按需安装的外部 Provider SDK 包时，才会触发 `npm.add()`。

### `v2.5.1` 真实有效的内网环境变量

| 环境变量 | 作用 | 推荐值 |
| --- | --- | --- |
| `OPENCODE_DISABLE_MODELS_FETCH` | 禁止在线拉取 `models.dev` 模型列表（离线必设） | `true` |
| `OPENCODE_MODELS_PATH` | 指定本地模型列表文件路径（可选；支持 v2 及旧版 v1 `/api.json` 格式） | `/path/to/models.json` |
| `OPENCODE_MODELS_URL` | 指定内网模型目录镜像地址（不要同时设 `DISABLE_MODELS_FETCH=true`） | `https://models-mirror.company.internal` |
| `OPENCODE_DISABLE_AUTOUPDATE` | 禁止自动检查更新（离线必设） | `true` |
| `OPENCODE_DISABLE_FREE_MODELS` | 禁用免费模型列表，避免误选外网免费模型 | `true` |
| `OPENCODE_DISABLE_PROJECT_CONFIG` | 禁止扫描项目级 `.opencode/` 配置（别名 `OPENCODE_CONFIG_PROJECT_DISABLE`） | `true`（按需） |
| `OPENCODE_DISABLE_CLAUDE_CODE` | 禁止加载 `.claude/` 兼容技能与提示词 | `true`（按需） |

::: info 📖 旧版 v1 环境变量变更说明
如果你之前用过 v1，以下 4 个旧变量在 `v2.5.1` 源码中**已移除**，无需再配置：
- `OPENCODE_DISABLE_DEFAULT_PLUGINS`（v2 不再启动时拉取默认 npm 插件）
- `OPENCODE_DISABLE_LSP_DOWNLOAD`
- `OPENCODE_DISABLE_EXTERNAL_SKILLS`
- `OPENCODE_DISABLE_SHARE`
:::

::: warning ⚠️ 配置文件也要检查
即使设置了环境变量，也请确保 `opencode.json` 中**没有**指向外网的配置：
- 不要在 `instructions` 或 `skills` 中填 `https://...` 外网地址
- 不要在 `plugins` 中填需要从公网 npm registry 下载的包名（除非已配好内网 npm 镜像）
- 不要在 `mcp.servers` 中填无法访问的外网远程 MCP URL
:::

---

<AdInArticle />

## 跟我做

### 第 1 步：配置离线环境变量

**为什么**
关闭在线模型拉取与自动更新检查，确保启动阶段零外网请求。

::: code-group
```bash [macOS/Linux - 临时生效]
export OPENCODE_DISABLE_MODELS_FETCH=true
export OPENCODE_DISABLE_AUTOUPDATE=true
export OPENCODE_DISABLE_FREE_MODELS=true
```

```bash [macOS/Linux - 永久生效]
cat >> ~/.zshrc << 'EOF'
# OpenCode v2 内网离线配置
export OPENCODE_DISABLE_MODELS_FETCH=true
export OPENCODE_DISABLE_AUTOUPDATE=true
export OPENCODE_DISABLE_FREE_MODELS=true
EOF

source ~/.zshrc
```

```powershell [Windows PowerShell - 临时生效]
$env:OPENCODE_DISABLE_MODELS_FETCH = "true"
$env:OPENCODE_DISABLE_AUTOUPDATE = "true"
$env:OPENCODE_DISABLE_FREE_MODELS = "true"
```
:::

::: tip 💡 需要自定义模型列表文件或内网镜像？
- **完全离线 + 自定义模型清单**：在外网机器下载 `curl -o models.json https://models.dev/api.json` 拷入内网，再追加 `export OPENCODE_MODELS_PATH=/path/to/models.json`（v2 会自动兼容转换 v1 `/api.json` 格式）。
- **内网镜像模式**：如果公司内网搭建了镜像，设置 `export OPENCODE_MODELS_URL=https://models-mirror.company.internal` 且**不要**设置 `OPENCODE_DISABLE_MODELS_FETCH=true`（若镜像只提供 `/api.json`，v2 在 404 时会自动回退）。
- 如果只需要用你自己配置的内部网关模型，不设 `OPENCODE_MODELS_PATH` 也能直接用内置快照启动。
:::

### 第 2 步：配置内部 AI 网关（`providers`）

**为什么**
禁用外网后，需要告诉 OpenCode 内部网关的地址、认证方式和模型能力。

创建或编辑 `~/.config/opencode/opencode.json`：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",

  // 用 policies 限制只允许使用内部网关（可选）
  "policies": [
    { "action": "provider.use", "resource": "corp-gateway", "effect": "allow" },
    { "action": "provider.use", "resource": "*", "effect": "deny" }
  ],

  // v2 使用顶层复数 providers
  "providers": {
    "corp-gateway": {
      "name": "公司 AI 网关",
      "env": ["CORP_AI_TOKEN"],
      // 务必使用内置包，避免触发公网 npm 下载
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": {
        "baseURL": "https://ai-gateway.company.internal/v1"
      },
      "models": {
        "qwen2.5-72b": {
          "name": "Qwen 2.5 72B",
          "capabilities": {
            "tools": true,
            "reasoning": { "supported": true }
          },
          "limit": { "context": 128000, "output": 8192 }
        },
        "glm-4": {
          "name": "GLM-4",
          "capabilities": {
            "tools": true
          },
          "limit": { "context": 128000, "output": 4096 }
        }
      }
    }
  },

  // 默认使用内部模型
  "model": "corp-gateway/qwen2.5-72b"
}
```

::: tip 💡 如果用本地 Ollama / vLLM
把 `settings.baseURL` 改成 `http://127.0.0.1:11434/v1`（Ollama）或 `http://127.0.0.1:8000/v1`（vLLM），参考 [1.4g Ollama 配置](../1-start/04g-ollama)。
:::

### 第 3 步：配置企业代理与自签证书（按需）

**为什么**
企业内网常见两类网络策略：必须通过代理访问特定网段，或内部网关使用公司私有 CA / 双向 TLS（mTLS）。

#### 1) HTTP/HTTPS 代理

```bash
export HTTPS_PROXY="http://proxy.company.internal:8080"
export NO_PROXY="127.0.0.1,localhost,::1,.company.internal"
```

如果使用 OpenCode 后台服务，也可以直接为后台服务写入环境变量：

```bash
opencode service set env HTTPS_PROXY http://proxy.company.internal:8080
opencode service set env NO_PROXY 127.0.0.1,localhost,::1,.company.internal
```

> 说明：OpenCode CLI 启动时会自动将 `127.0.0.1,localhost,::1` 并入 `NO_PROXY`，避免本地服务通信误走代理。

#### 2) 公司自签 CA 证书与双向 TLS（mTLS）

- **信任公司根证书**：在运行环境中设置 `NODE_EXTRA_CA_CERTS=/path/to/company-ca.pem`（或 `SSL_CERT_FILE`）。
- **网关要求客户端证书（mTLS）**：`v2.5.1` 原生支持在 `providers.<id>.settings.tls` 中配置，并用 `{file:...}` 读取 PEM 文件：

```jsonc
{
  "providers": {
    "corp-gateway": {
      "settings": {
        "baseURL": "https://ai-gateway.company.internal/v1",
        "tls": {
          "cert": "{file:/etc/ssl/corp/client.pem}",
          "key": "{file:/etc/ssl/corp/client.key}"
        }
      }
    }
  }
}
```

### 第 4 步：设置 API Token 并验证

```bash
export CORP_AI_TOKEN="your-internal-token"

# 使用 --standalone 独立启动服务并输出日志到 stderr，便于直接排障
OPENCODE_LOG_LEVEL=DEBUG opencode run --standalone -m corp-gateway/qwen2.5-72b "1+1=?" --print-logs
```

**你应该看到**：
- 没有任何外网连接超时错误
- 模型正常返回结果（例如 `2`）

---

## 检查点 ✅

> 全部通过才能继续；任一项失败，回到对应步骤重来

- [ ] 已设置 `OPENCODE_DISABLE_MODELS_FETCH=true` 与 `OPENCODE_DISABLE_AUTOUPDATE=true`（用 `env | grep OPENCODE` 检查）
- [ ] `opencode.json` 使用 v2 的 `providers.<id>.settings.baseURL` 配置了内部网关
- [ ] `CORP_AI_TOKEN` 已导出且有效
- [ ] `opencode run --standalone -m corp-gateway/qwen2.5-72b "1+1=?" --print-logs` 正常返回结果
- [ ] （可选）本地已安装 ripgrep（`rg --version` 正常输出）

---

## 踩坑提醒

| 现象 | 可能原因 | 解决 |
| --- | --- | --- |
| 提示 "model not found" | 模型 ID 与 `providers.<id>.models` 中的 key 不一致 | 检查 `-m <provider>/<model>` 与配置文件完全一致 |
| 调用模型返回 401/403 | Token 未导出或过期 | 检查 `CORP_AI_TOKEN` 是否正确且已 `export` |
| 报错 `UNABLE_TO_VERIFY_LEAF_SIGNATURE` | 内部网关使用公司自签证书 | 配置 `NODE_EXTRA_CA_CERTS=/path/to/company-ca.pem` |
| 外部插件/SDK 加载卡住 | 配置了 `@ai-sdk/...` 等外部 npm 包而非内置 `@opencode/ai/providers/openai-compatible` | 改用内置包，或配置内网 npm 镜像（`~/.bunfig.toml` / `.npmrc`） |
| `grep` 工具不可用 | 非官方发行包且内网未安装 `rg` | 安装 `ripgrep` 或通过 `OPENCODE_RIPGREP_PATH` 指定本地 `rg` 路径 |

### 外部插件/SDK 需要内网 npm 镜像时

如果你确实需要在内网安装第三方插件，请在 `~/.bunfig.toml` 中指向公司私有 npm 仓库：

```toml
[install]
registry = "http://npm-mirror.company.internal/"
```

---

## 本课小结

你学会了：

1. **核心离线开关**：`OPENCODE_DISABLE_MODELS_FETCH=true`、`OPENCODE_DISABLE_AUTOUPDATE=true`、`OPENCODE_DISABLE_FREE_MODELS=true`
2. **模型目录机制**：利用 v2 内置快照开箱即用，或按需使用 `OPENCODE_MODELS_PATH` / `OPENCODE_MODELS_URL`
3. **内部 Provider 配置**：用 v2 `providers.<id>`、`settings.baseURL`、`capabilities` 与 `policies` 接入内部网关
4. **企业网络适配**：配置 `HTTPS_PROXY`/`NO_PROXY`、自签 CA 与 `settings.tls`（mTLS）
5. **排障技巧**：用 `opencode run --standalone ... --print-logs` 直接查看服务端日志

---

## 下一课预告

> 如果你想更进一步，把认证也集中管理（让团队不用每人手动配 Token），可以学习 **[5.11a 企业认证集成](../5-advanced/11a-enterprise-auth)**。

::: tip 🏢 正在推进团队内网落地或企业内训？
如果你在公司内部推广 OpenCode 时遇到内网网关、合规策略、自签证书或团队上手培训问题，欢迎前往 [社群与企业落地交流](/community#enterprise) 联系沟通，也欢迎把本页直接收藏到团队内部 Wiki。
:::

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 模型列表与项目配置环境变量（`OPENCODE_MODELS_URL` / `OPENCODE_MODELS_PATH` / `OPENCODE_DISABLE_MODELS_FETCH` / `OPENCODE_DISABLE_PROJECT_CONFIG`） | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L117-L140) | 117-140 |
| 自动更新开关（`OPENCODE_DISABLE_AUTOUPDATE`） | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L605-L615) | 605-615 |
| 禁用免费模型开关（`OPENCODE_DISABLE_FREE_MODELS`） | [`packages/core/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model.ts#L140-L150) | 140-150 |
| 模型目录内置快照与缓存/镜像回退逻辑 | [`packages/core/src/models-dev.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/models-dev.ts#L955-L1070) | 955-1070 |
| `providers` 配置 Schema 与 `settings.tls`（mTLS）定义 | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L1-L130) | 1-130 |
| `Provider.Tls` 客户端证书 Schema | [`packages/schema/src/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/provider.ts#L80-L105) | 80-105 |
| CLI 自动合并本地 `NO_PROXY` | [`packages/cli/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/index.ts#L25-L34) | 25-34 |
| `--print-logs` 与 `--standalone` 全局参数 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L8-L20) | 8-20 |

</details>
