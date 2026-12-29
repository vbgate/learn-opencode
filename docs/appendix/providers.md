---
title: "模型提供商列表"
description: "OpenCode v2 支持的 75+ 模型提供商完整列表与配置参考：OpenCode Zen/Go、国产模型、国际主流、云平台、聚合网关、企业网关（LiteLLM/Kong/Portkey/Bifrost）与动态模型发现、本地模型"
---

# 模型提供商列表

> OpenCode `v2.6.3` 基于内置 `@opencode/ai` 适配层与 Models.dev 目录，支持 75+ 模型提供商开箱即用。

---

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/appendix/providers-notes.mini.webp"
     alt="模型提供商列表学霸笔记"
     data-zoom-src="/images/appendix/providers-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 配置方式

添加提供商需要两步：

1. 使用 `/connect` 命令（或 CLI 的 `opencode auth login`）添加 API Key 或 OAuth 授权。凭证由 OpenCode 统一保存在本地 SQLite 数据库 `opencode.db`（默认位于 `~/.local/share/opencode/opencode.db` 的 `credential` 表中，不再使用旧版 v1 的 `auth.json`）
2. 在 `opencode.json` 的顶层 `"providers"`（复数）中配置提供商（可选，用于自定义 `baseURL`、请求头、模型列表或 `variants` 推理变体）

---

## OpenCode Zen / OpenCode Go（推荐新手）

OpenCode 官方提供两档开箱即用的托管入口，免去逐个申请海外信用卡与 API Key 的麻烦：

- **OpenCode Zen**：官方精选并验证过的编程模型集合，按量计费，适合快速体验多款旗舰模型
- **OpenCode Go**：面向高频日常编码的订阅套餐，提供稳定的额度与低延迟路由

```bash
# 1. 在 TUI 中运行
/connect

# 2. 选择 OpenCode（Zen / Go），按提示完成浏览器授权或填入 API Key

# 3. 查看并切换可用模型
/models
```

**官方入口**：[opencode.ai/auth](https://opencode.ai/auth)

---

## 国产模型

### DeepSeek（深度求索）

国内直连，性价比高。

| 模型 | 说明 |
| --- | --- |
| `deepseek-chat` | 通用对话与日常编码 |
| `deepseek-reasoner` | 深度推理模型 |

**配置步骤**：
```bash
# 1. 运行 /connect，搜索 DeepSeek
/connect

# 2. 输入 API Key

# 3. 选择模型
/models
```

**获取 API Key**：[platform.deepseek.com](https://platform.deepseek.com)

---

### Moonshot AI（月之暗面）

Kimi 系列模型。

| 模型 | 说明 |
| --- | --- |
| `kimi-k2` / `kimi-k2.5` | Kimi 旗舰编程与推理模型 |

**配置步骤**：
```bash
/connect  # 搜索 Moonshot AI
```

**获取 API Key**：[platform.moonshot.ai](https://platform.moonshot.ai)

---

### MiniMax

| 模型 | 说明 |
| --- | --- |
| `MiniMax-M3.1-Flash` / `MiniMax-M4` | 新一代长上下文编程与多模态模型 |

**配置步骤**：
```bash
/connect  # 搜索 MiniMax
```

**获取 API Key**：[platform.minimax.io](https://platform.minimax.io)

---

### Z.AI（智谱）

提供 GLM 系列模型。

| 模型 | 说明 |
| --- | --- |
| `glm-5.3` / `glm-5.4` | GLM 旗舰编码与推理模型 |

**配置步骤**：
```bash
/connect  # 搜索 Z.AI
# 如果订阅了 GLM Coding Plan，选择 Z.AI Coding Plan
```

**获取 API Key**：[z.ai](https://z.ai/manage-apikey/apikey-list)

---

## 国际模型

### Anthropic Claude

| 模型 | 说明 |
| --- | --- |
| `claude-sonnet-4-6` / `claude-sonnet-5` | 平衡版（日常主力推荐） |
| `claude-opus-4-6` / `claude-opus-5` | 旗舰最强模型 |
| `claude-haiku-4-5` | 高速低成本模型 |

**配置方式**：
```bash
/connect  # 选择 Anthropic

# 可选：
# - Claude Pro/Max（浏览器授权）
# - Create an API Key（创建新 Key）
# - Manually enter API Key（手动输入）
```

**获取 API Key**：[console.anthropic.com](https://console.anthropic.com)

---

### OpenAI

| 模型 | 说明 |
| --- | --- |
| `gpt-6.3-astra` / `gpt-6.3-astra-fast` | Astra 系列，`-fast` 为快速版；`gpt-6.3-astra` 另有 `persistent` 变体 |
| `gpt-5.4` / `gpt-5.5` | 旗舰多模态与编程模型 |
| `gpt-5.4-mini` | 高性价比快速版 |
| `o3` / `o4-mini` | 推理模型系列 |

**配置方式**：
```bash
/connect  # 搜索 OpenAI：API Key，或 Sign in with ChatGPT（ChatGPT / Codex 订阅）
```

**获取 API Key**：[platform.openai.com](https://platform.openai.com)

**GPT-6.3 Astra 的 `persistent` 变体（`v2.6.3`）**

通过 OpenAI API Key 或 ChatGPT / Codex 登录使用 `gpt-6.3-astra` 时，模型选择器里会多出一个 `persistent` 变体，写作 `openai/gpt-6.3-astra#persistent`。切换变体的方式见 [思考深度与推理变体配置](/5-advanced/21-thinking-depth)。

- **变体做了什么**：关闭推理档位（`reasoningEffort: "disabled"`），并要求带回加密的推理内容（`include: ["reasoning.encrypted_content"]`）。
- **持久模式**：选中后，会话会收到一段持久模式指令：在遵守你给出的时间限制、范围、暂停和停止请求的前提下，把任务推进到可验证的结果，结束前先想一遍「如果用户说继续，还能做什么」。切回普通变体时指令自动移除。
- **截止时间提醒**：每一步都会带上一个 24 小时的任务预算和截止时间（每 12 小时续期），以及当前时间提醒，所以它知道还剩多少时间可用。

---

### Google Gemini

使用 **Google AI Ultra** 订阅时，在 `/connect` 里选择 **Google AI Ultra plan**。从 `v2.6.5` 起，如果你没有指定默认模型且 Gemini Helium 可用，OpenCode 会将 `google-ai-plan/gemini-helium` 设为新会话的默认模型。在 TUI 中登录该订阅后，界面会优先选中 Gemini Helium，并在模型支持时选择 `high` 思考强度。

使用 **Google AI Studio** 的密钥时，选择 **Gemini API key**（`google`）。使用 **Vertex AI** 时，提供商 ID 为 `google-vertex`。下表列出这两种 API 接入方式的模型示例。

| 模型 | 说明 |
| --- | --- |
| `gemini-2.5-flash` | 高速多模态 |
| `gemini-2.5-pro` | 旗舰长上下文与推理 |

**配置方式（Vertex AI）**：
```bash
# 设置 Google Cloud 项目 ID（必需）
export GOOGLE_CLOUD_PROJECT=your-project-id
# 或使用 GCP_PROJECT / GCLOUD_PROJECT 也可

# 设置区域（可选，默认 us-east5）
export VERTEX_LOCATION=us-east5
# 或使用 GOOGLE_CLOUD_LOCATION 也可
```

> Google Vertex AI 需要通过 `gcloud auth application-default login` 或服务账号配置认证，OpenCode 会自动使用 Application Default Credentials。

---

### xAI Grok

| 模型 | 说明 |
| --- | --- |
| `grok-3` / `grok-4` | 旗舰模型 |
| `grok-3-mini` | 轻量推理版 |

**配置方式**：
```bash
/connect  # 搜索 xAI
```

**获取 API Key**：[console.x.ai](https://console.x.ai)

---

### Mistral

开源模型领导者，支持 Mistral Large、Codestral 等。

| 模型 | 说明 |
| --- | --- |
| `mistral-large-latest` | 最强能力 |
| `mistral-small-latest` | 快速响应 |
| `codestral-latest` | 代码优化 |

```bash
/connect  # 搜索 Mistral
```

**获取 API Key**：[console.mistral.ai](https://console.mistral.ai)

---

### Cohere

企业级 NLP 能力，支持 Rerank、Embed。

```bash
/connect  # 搜索 Cohere
```

**获取 API Key**：[dashboard.cohere.com](https://dashboard.cohere.com)

---

### Perplexity

集成搜索能力，实时信息获取。

```bash
/connect  # 搜索 Perplexity
```

**获取 API Key**：[perplexity.ai/settings/api](https://www.perplexity.ai/settings/api)

> API Key 格式：`pplx-...`

---

### GitHub Copilot

使用 Copilot 订阅。

```bash
/connect  # 搜索 GitHub Copilot
# 访问 github.com/login/device 输入代码授权
```

> 部分模型需要 Pro+ 订阅，某些模型需在 GitHub Copilot 设置中手动启用。

---

## 云平台

### Amazon Bedrock

```bash
# 环境变量方式
AWS_PROFILE=my-profile opencode

# 或配置文件
```

```json title="opencode.json"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "amazon-bedrock": {
      "settings": {
        "region": "us-east-1",
        "profile": "my-aws-profile"
      }
    }
  }
}
```

---

### Azure OpenAI

```bash
/connect  # 搜索 Azure OpenAI
```

> - 如遇 "I'm sorry, but I cannot assist" 错误，将内容过滤器从 DefaultV2 改为 Default。
> - Azure OpenAI 通过 `/connect` 配置，认证信息会自动存储。

---

### Azure Cognitive Services

```bash
/connect  # 搜索 Azure Cognitive Services

# 设置资源名
export AZURE_COGNITIVE_SERVICES_RESOURCE_NAME=your-resource-name
```

---

### Cloudflare Workers AI

Cloudflare 边缘网络，全球低延迟。

```bash
/connect  # 搜索 Cloudflare Workers AI

# 或设置环境变量
export CLOUDFLARE_API_KEY=your-api-token
export CLOUDFLARE_ACCOUNT_ID=your-account-id
```

**获取 API Token**：[dash.cloudflare.com](https://dash.cloudflare.com) → My Profile → API Tokens

---

### GitLab

GitLab Duo Chat，与 GitLab 深度集成。

```bash
/connect  # 搜索 GitLab

# 企业版实例需设置
export GITLAB_INSTANCE_URL=https://gitlab.company.com
```

**获取 Token**：[gitlab.com](https://gitlab.com) → Settings → Access Tokens

> Token 格式：`glpat-...`

---

## 聚合平台

### OpenRouter

一个 API Key 访问 100+ 模型。

```bash
/connect  # 搜索 OpenRouter
```

**自定义模型路由**：
```json title="opencode.json"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "openrouter": {
      "models": {
        "moonshotai/kimi-k2": {
          "settings": {
            "provider": {
              "order": ["baseten"],
              "allow_fallbacks": false
            }
          }
        }
      }
    }
  }
}
```

**获取 API Key**：[openrouter.ai](https://openrouter.ai)

---

### Groq

超快推理速度。

```bash
/connect  # 搜索 Groq
```

**获取 API Key**：[console.groq.com](https://console.groq.com)

---

<AdInArticle />

### Cerebras

超快推理，支持 Qwen3 Coder 480B。

```bash
/connect  # 搜索 Cerebras
```

**获取 API Key**：[inference.cerebras.ai](https://inference.cerebras.ai)

---

### Fireworks AI

```bash
/connect  # 搜索 Fireworks AI
```

**获取 API Key**：[app.fireworks.ai](https://app.fireworks.ai)

---

### Deep Infra

```bash
/connect  # 搜索 Deep Infra
```

**获取 API Key**：[deepinfra.com/dash](https://deepinfra.com/dash)

---

### Together AI

```bash
/connect  # 搜索 Together AI
```

**获取 API Key**：[api.together.ai](https://api.together.ai)

---

### Hugging Face

访问 17+ 提供商的开源模型。

```bash
/connect  # 搜索 Hugging Face
```

**获取 Token**：[huggingface.co/settings/tokens](https://huggingface.co/settings/tokens/new?ownUserPermissions=inference.serverless.write&tokenType=fineGrained)

---

### Baseten

```bash
/connect  # 搜索 Baseten
```

**获取 API Key**：[app.baseten.co](https://app.baseten.co)

---

### Cortecs

支持 Kimi K2 Instruct。

```bash
/connect  # 搜索 Cortecs
```

**获取 API Key**：[cortecs.ai](https://cortecs.ai)

---

### Nebius Token Factory

```bash
/connect  # 搜索 Nebius Token Factory
```

**获取 API Key**：[tokenfactory.nebius.com](https://tokenfactory.nebius.com)

---

### IO.NET

提供 17+ 模型。

```bash
/connect  # 搜索 IO.NET
```

**获取 API Key**：[ai.io.net](https://ai.io.net)

---

### Venice AI

```bash
/connect  # 搜索 Venice AI
```

**获取 API Key**：[venice.ai](https://venice.ai)

---

### OVHcloud AI Endpoints

```bash
/connect  # 搜索 OVHcloud AI Endpoints
```

**获取 API Key**：[ovh.com/manager](https://ovh.com/manager) → Public Cloud → AI & Machine Learning → AI Endpoints

---

### SAP AI Core

访问 40+ 模型（OpenAI、Anthropic、Google、Amazon、Meta 等）。

```bash
/connect  # 搜索 SAP AI Core
```

需要输入 Service Key JSON（包含 `clientid`、`clientsecret`、`url`、`serviceurls.AI_API_URL`）。

---

### Cloudflare AI Gateway

通过 Cloudflare 统一访问多个提供商，支持统一计费。

```bash
# 设置环境变量
export CLOUDFLARE_ACCOUNT_ID=your-account-id
export CLOUDFLARE_GATEWAY_ID=your-gateway-id

/connect  # 搜索 Cloudflare AI Gateway
```

---

### Vercel AI Gateway

通过 Vercel 统一访问多个提供商，按成本定价无加价。

```bash
/connect  # 搜索 Vercel AI Gateway
```

**配置路由顺序**：
```json title="opencode.json"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "vercel": {
      "models": {
        "anthropic/claude-sonnet-4": {
          "settings": {
            "order": ["anthropic", "vertex"]
          }
        }
      }
    }
  }
}
```

---

### Helicone

LLM 可观测平台，提供日志、监控和分析。

```bash
/connect  # 搜索 Helicone
```

**获取 API Key**：[helicone.ai](https://helicone.ai)

**自定义请求头**：
```json title="opencode.json"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "helicone": {
      "package": "@opencode/ai/providers/openai-compatible",
      "name": "Helicone",
      "settings": {
        "baseURL": "https://ai-gateway.helicone.ai"
      },
      "headers": {
        "Helicone-Cache-Enabled": "true",
        "Helicone-User-Id": "opencode"
      }
    }
  }
}
```

---

### ZenMux

```bash
/connect  # 搜索 ZenMux
```

**获取 API Key**：[zenmux.ai/settings/keys](https://zenmux.ai/settings/keys)

---

### Ollama Cloud

云端 Ollama 服务。

```bash
/connect  # 搜索 Ollama Cloud
```

> 使用前需先本地拉取模型信息：`ollama pull gpt-oss:20b-cloud`

**获取 API Key**：[ollama.com](https://ollama.com) → Settings → Keys

---

## 企业网关与公司统一登录

`v2.6.3` 把两类企业入口做成了默认能力：公司统一登录（`identities`）和 AI 网关 Provider。

### 公司统一登录 `identities`

在顶层 `identities` 里定义「怎么拿令牌」，再让 Provider 用 `identity` 引用它：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "identities": {
    "acme": {
      "type": "oidc",
      "name": "Acme SSO",
      "issuer": "https://acme.okta.com/oauth2/<auth-server-id>",
      "client_id": "<client-id>",
      "scope": "openid profile email offline_access"
    }
  },
  "providers": {
    "litellm": { "identity": "acme", "settings": { "baseURL": "https://ai.company.example" } }
  }
}
```

- `type: "oidc"`：浏览器登录，`/connect` 里显示 `Sign in with Acme SSO`，令牌自动续期。字段：`issuer`、`client_id`（必填），`client_secret`、`scope`、`token`（`access` 或 `id`）、`callback_port`、`redirect_uri`（可选）。
- `type: "command"`：执行一条输出令牌的命令，例如 `"command": ["acme-auth", "token"]`，不需要登录界面。
- `providers.<id>.identity` 默认把令牌作为 `Authorization: Bearer` 发送。网关从别的请求头读取时，在 `headers` 里写 `"{identity:<id>}"`。

`v2.5.1` 及更早版本需要 `OPENCODE_FLAGS=identities` 或 `experimental.identities: true`；`v2.6.3` 已默认启用，这两项不再需要。完整步骤见 [5.11a 企业认证集成](/5-advanced/11a-enterprise-auth)。

### 网关 Provider

| 网关 | Provider ID | `v2.6.3` 状态 | 要点 |
| --- | --- | --- | --- |
| LiteLLM | `litellm`（及任意 `"canonical": "litellm"` 命名网关） | 默认启用 | 环境变量 `LITELLM_API_KEY`（或 `LITELLM_PROXY_API_KEY`）、`LITELLM_BASE_URL`（或 `LITELLM_PROXY_URL`）；支持 LiteLLM 自己的浏览器登录（需 LiteLLM v1.99.0 及以上）和 `identity`；`v2.7.0` 起多命名 LiteLLM 网关已转正默认开启，可在 `providers` 下以 `"canonical": "litellm"` 同时接入多台独立登录与模型目录的 LiteLLM 代理 |
| Kong AI Gateway | `kong` | 默认启用 | 环境变量 `KONG_API_KEY`、`KONG_BASE_URL`；API Key 通过 `apikey` 请求头发送；Kong 本身不列模型，路由把 `GET <route>/models` 转到 OpenAI 风格列表时才会自动发现，否则在 `models` 里手写 |
| Portkey | `portkey` | 实验 | `experimental.portkey: true` 或 `OPENCODE_FLAGS=portkey`；环境变量 `PORTKEY_API_KEY`、`PORTKEY_BASE_URL`（自托管网关）；从 Model Catalog 读取 API Key 可用的模型 |
| Bifrost | `bifrost` | 实验 | `experimental.bifrost: true` 或 `OPENCODE_FLAGS=bifrost`；环境变量 `BIFROST_API_KEY`（虚拟密钥）、`BIFROST_BASE_URL`；模型名形如 `<provider>/<model>` |

LiteLLM 在 `v2.5.1` 需要 `litellm` 实验 flag，Kong、Portkey、Bifrost 当时还不存在。`v2.6.3` 里 LiteLLM 与 Kong 默认启用，`v2.7.0` 进一步将多命名 LiteLLM 网关（原 `litellm_gateways`）转正默认开启，同时自定义 Provider/模型的 `headers` 现在会覆盖默认的鉴权头与 `content-type`；Portkey 与 Bifrost 默认关闭（正式版），需要上面的开关。四个网关都通过 `@opencode/ai/providers/openai-compatible` 调用。

### 自定义网关：动态模型发现 `discovery`

其它 OpenAI 兼容网关继续用自定义 Provider。在 `v2.6.3` 中，可配置 `providers.<id>.discovery`，让 OpenCode 直接从网关的模型列表读取模型：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "company-gateway": {
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": { "baseURL": "https://ai-gateway.company.internal/v1" },
      "discovery": { "format": "openrouter", "path": "/api/models" }
    }
  }
}
```

| 字段 | 说明 |
| --- | --- |
| `discovery.format` | 必填。`openai` 只读模型 ID；`openrouter` 还读上下文上限、输入模态、工具与推理支持、价格；`litellm` 读 LiteLLM 的 `/v1/model/info` |
| `discovery.path` | 可选。列表在 `settings.baseURL` 主机上的路径（以 `/` 开头），不是拼在 baseURL 路径后面。默认是 baseURL 路径加 `/models`，`litellm` 为去掉末尾 `/v1` 的路径加 `/v1/model/info` |

发现到的模型会带上网关报告的限制、能力和价格，模型 ID 在 models.dev 有记录时再补上名称和系列。清单约每 10 分钟刷新一次，配置或登录状态变化时也会立即刷新。`litellm`、`kong`、`portkey`、`bifrost` 这四个内置网关在各自的插件里发现模型，不使用 `discovery`。

::: tip 网关同时提供对话和图片模型时
`openai` 格式只读 ID。假设网关返回两个自定义 ID，`demo-chat` 和 `demo-painter`。即使后者标了 `"output_modalities": ["image"]`，只在 `models` 中写入 `demo-chat`，`opencode models --standalone` 仍可能列出两者。

要保留动态发现，可在该 Provider 下设置 `"models": { "demo-painter": { "disabled": true } }`，只排除这个已知 ID。要固定列表，移除各层配置中该自定义 Provider 的 `discovery`，再在 `models` 中列出需要的模型。参见 [OpenCode #72222](https://github.com/anomalyco/opencode/issues/72222)。
:::

---

## 本地模型

### Ollama

```json title="opencode.json"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "ollama": {
      "package": "@opencode/ai/providers/openai-compatible",
      "name": "Ollama (local)",
      "settings": {
        "baseURL": "http://localhost:11434/v1"
      },
      "models": {
        "qwen3-coder:30b": {
          "name": "Qwen3 Coder 30B (local)"
        }
      }
    }
  }
}
```

> 如果工具调用不工作，尝试增加 Ollama 的 `num_ctx`，建议 16k-32k。

**安装**：[ollama.ai](https://ollama.ai)

---

### LM Studio

```json title="opencode.json"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "lmstudio": {
      "package": "@opencode/ai/providers/openai-compatible",
      "name": "LM Studio (local)",
      "settings": {
        "baseURL": "http://127.0.0.1:1234/v1"
      },
      "models": {
        "google/gemma-3n-e4b": {
          "name": "Gemma 3n-e4b (local)"
        }
      }
    }
  }
}
```

**安装**：[lmstudio.ai](https://lmstudio.ai)

---

### llama.cpp

```json title="opencode.json"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "llama.cpp": {
      "package": "@opencode/ai/providers/openai-compatible",
      "name": "llama-server (local)",
      "settings": {
        "baseURL": "http://127.0.0.1:8080/v1"
      },
      "models": {
        "qwen3-coder:a3b": {
          "name": "Qwen3-Coder: a3b-30b (local)",
          "limit": {
            "context": 128000,
            "output": 65536
          }
        }
      }
    }
  }
}
```

---

## 自定义提供商

添加任何 OpenAI 兼容的提供商：

```bash
# 1. 运行 /connect，选择 Other
/connect

# 2. 输入提供商 ID（如 myprovider）

# 3. 输入 API Key（存入本地 opencode.db）
```

```json title="opencode.json"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "myprovider": {
      "package": "@opencode/ai/providers/openai-compatible",
      "name": "My Provider",
      "settings": {
        "baseURL": "https://api.myprovider.com/v1",
        "timeout": 300000
      },
      "headers": {
        "X-Custom-Source": "opencode"
      },
      "models": {
        "my-model": {
          "name": "My Model",
          "limit": {
            "context": 200000,
            "output": 65536
          },
          "variants": [
            {
              "id": "high",
              "settings": {
                "reasoningEffort": "high"
              }
            }
          ]
        }
      }
    }
  }
}
```

**核心配置字段（OpenCode v2.6.3 Schema）**：
- `providers` - 顶层复数键，映射提供商 ID 到配置对象
- `package` - 适配器包名，OpenAI 兼容接口使用内置 `@opencode/ai/providers/openai-compatible`（Anthropic 兼容可用 `@opencode/ai/providers/anthropic-compatible`）
- `name` - UI 显示名称
- `settings` - 提供商级选项，如 `baseURL`、`apiKey`（可选，建议优先用 `/connect` 存入 `opencode.db`）、`timeout`、`tls`、`cache`、`transport`、`encoding` 等
- `headers` / `body` - 附加到每个请求的自定义 HTTP 头与请求体覆盖字段
- `models` - 可用模型映射，支持 `name`、`limit.context` / `limit.output`、`cost`、`capabilities` 与 `variants`（数组形式，为同一模型定义多档推理变体）
- `models.<id>.realtime` - 把模型标记为实时语音模型：`protocol`（如 `openai-realtime`、`openai-live`、`xai-realtime`、`gemini-live`）、可选 `transports`（`webrtc` / `websocket`）与 `auth`（`ephemeral` 默认 / `none` / `direct`）
- `identity` - 引用顶层 `identities` 中的身份，用它的令牌发 `Authorization: Bearer`（`v2.6.3` 起默认可用，不需要 `identities` flag）
- `discovery` - 从网关的模型列表自动发现模型：`format`（`openai` / `openrouter` / `litellm`）与可选 `path`，见上文「企业网关与公司统一登录」

---

## 自定义 Base URL

为任何内置提供商设置自定义端点（如企业代理网关）：

```json title="opencode.json"
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "anthropic": {
      "settings": {
        "baseURL": "https://my-proxy.com/v1"
      }
    }
  }
}
```

---

## 上下文上限：内置的 Claude 与 OpenAI 限制

`v2.6.3` 默认带两个内置插件，会把部分模型的上下文窗口压到官方推荐的默认值，到点提前自动压缩，避免「窗口能用，但每一步都更贵」：

| 插件 ID | 作用范围 | 效果 |
| --- | --- | --- |
| `opencode.provider.claude-context-caps` | `family` 以 `claude` 开头、窗口超过 432k 的模型（所有 Provider，含 Claude Agent 订阅） | `limit.context` 封顶 `432,000`，自动压缩约在 367k 开始 |
| `opencode.provider.openai-context-caps` | OpenAI Provider：ChatGPT / Codex 登录时的全部模型，以及 API Key 下的 GPT Sol、Terra 系列 | 输入上限封顶：GPT-6.1 及以后为 `500,000`，更早的版本与所有 Astra 型号为 `272,000` |

此外，任何 Provider 上按量计费的 GPT 模型，只要 models.dev 目录里有涨价档位，输入上限会取第一个涨价档位的尺寸。

想用模型的完整窗口，在 `plugins` 里用 `-` 前缀移除对应插件：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["-opencode.provider.claude-context-caps", "-opencode.provider.openai-context-caps"]
}
```

::: warning 取消上限的代价是费用和速度
以 Claude 的 1M 窗口为例，会话长到 850k 才压缩时，每一步重发的 Token 大约是 367k 附近压缩的两倍。
:::

---

## 模型选择指南

| 需求 | 推荐 | 理由 |
| --- | --- | --- |
| 新手开箱即用 | OpenCode Zen / Go | 官方托管，免去多平台办卡与 Key 管理 |
| 国内使用最简单 | DeepSeek / Z.AI / Moonshot | 国内直连，中文与编程能力强 |
| 综合编码能力最强 | Claude Sonnet / Opus | 复杂多文件重构与工具调用表现稳定 |
| 长文档与多模态 | Gemini 2.5 Pro | 超长上下文与原生多模态 |
| 完全离线 | Ollama + Qwen3 Coder | 数据完全留在本地 |
| 多模型切换 | OpenRouter | 一个 Key 访问上百款模型 |

---

## 故障排查

1. **检查认证**：运行 `opencode auth list` 查看已存储在 `opencode.db` 中的凭证
2. **自定义提供商问题**：
   - 确保 `/connect` 中的提供商 ID 与 `opencode.json` 中 `providers` 下的键名一致
   - 确认使用了 v2 顶层 `"providers"`（复数）、`"package": "@opencode/ai/providers/openai-compatible"` 与 `"settings": { "baseURL": "..." }`
   - 检查 `settings.baseURL` 是否包含 `/v1`（多数 OpenAI 兼容服务需要）

---

## 相关资源

- [连接模型](/1-start/04-connect) - 配置教程
- [配置选项参考](/appendix/config-ref) - 配置文件详解

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.6.3`（tag `v2.6.3`，发布于 2026-12-17）。Google AI Ultra 登录和默认模型按 `v2.6.5` 核对。

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| Google AI Ultra 默认模型与 TUI 登录后选型（`v2.6.5`） | [`packages/core/src/plugin/provider/google-ai-plan.ts`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/core/src/plugin/provider/google-ai-plan.ts#L167-L171) / [`packages/tui/src/component/dialog-model.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/tui/src/component/dialog-model.tsx#L19-L35) | 167-171 / 19-35 |
| Provider 配置 Schema（`package` / `settings` / `headers` / `models` / `variants` / `identity` / `discovery` / `realtime`） | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L1-L145) | 1-145 |
| Provider 运行时选项（`timeout` / `cache` / `transport` / `tls`） | [`packages/schema/src/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/provider.ts#L70-L103) | 70-103 |
| 内置 `@opencode/ai/providers/*` 适配器映射 | [`packages/core/src/aisdk-native.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/aisdk-native.ts#L117-L181) | 117-181 |
| Provider 插件总注册表 | [`packages/core/src/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider.ts#L41-L79) | 41-79 |
| SQLite 数据库路径解析（`opencode.db`） | [`packages/cli/src/database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/database-path.ts#L1-L13) | 1-13 |
| 凭证表定义（`credential`） | [`packages/core/src/credential/sql.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/credential/sql.ts#L1-L14) | 1-14 |
| 实验开关注册表（`portkey` / `bifrost` 仍在，`litellm` / `identities` 已移除） | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/flag.ts#L10-L67) | 10-67 |
| `identities` Schema（OIDC 与 Command 身份） | [`packages/schema/src/config/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/identity.ts#L6-L50) | 6-50 |
| LiteLLM Provider（默认启用，环境变量与浏览器登录） | [`packages/core/src/plugin/provider/litellm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/litellm.ts#L27-L35) / [`L112-L114`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/litellm.ts#L112-L114) | 27-35, 112-114 |
| Kong AI Gateway Provider（默认启用，`apikey` 请求头，`GET <route>/models` 发现模型） | [`packages/core/src/plugin/provider/kong.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/kong.ts#L22-L31) / [`L88-L90`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/kong.ts#L88-L90) / [`L385-L414`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/kong.ts#L385-L414) | 22-31, 88-90, 385-414 |
| Portkey Provider（`portkey` 开关，自托管网关 URL） | [`packages/core/src/plugin/provider/portkey.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/portkey.ts#L22-L37) / [`L74-L85`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/portkey.ts#L74-L85) | 22-37, 74-85 |
| Bifrost Provider（`bifrost` 开关，`x-bf-vk` 虚拟密钥） | [`packages/core/src/plugin/provider/bifrost.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/bifrost.ts#L23-L44) / [`L107-L110`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/bifrost.ts#L107-L110) | 23-44, 107-110 |
| 网关模型发现插件（读取自定义 Provider 的 `discovery`） | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L162-L201) / [`L339-L391`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L339-L391) | 162-201, 339-391 |
| 模型列表地址 `listURL` 与三种格式的 `fetchModels` | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L395-L457) | 395-457 |
| 内置网关在自己的插件里发现模型，不使用 `discovery` | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L23-L24) | 23-24 |
| GPT-6.3 Astra 追加 `persistent` 变体 | [`packages/core/src/plugin/provider/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai.ts#L419-L437) | 419-437 |
| 持久模式会话指令的写入与移除 | [`packages/core/src/plugin/provider/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai.ts#L486-L505) | 486-505 |
| 任务预算、截止时间与当前时间提醒插件 | [`packages/core/src/plugin/provider/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai.ts#L249-L279) / [`L281-L370`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai.ts#L281-L370) | 249-279, 281-370 |
| ChatGPT 登录可用模型清单（含 `gpt-6.3-astra` / `gpt-6.3-astra-fast`） | [`packages/core/src/plugin/provider/chatgpt.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/chatgpt.ts#L36-L60) | 36-60 |
| Claude 上下文上限插件（封顶 `432,000`） | [`packages/core/src/plugin/provider/claude-context-caps.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/claude-context-caps.ts#L6-L26) | 6-26 |
| OpenAI 上下文上限插件（`272,000` / `500,000`，按量模型取第一个涨价档位） | [`packages/core/src/plugin/provider/openai-context-caps.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai-context-caps.ts#L11-L81) | 11-81 |
| `plugins` 中以 `-id` 移除插件 | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/source.ts#L118-L125) | 118-125 |
| 不可被 `plugins` 移除的内置插件（不含两个上下文上限插件） | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L307-L309) | 307-309 |
| `models.<id>.realtime` 写入模型 | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/provider.ts#L244-L249) | 244-249 |
| Realtime Schema 与内置实时语音引擎 | [`packages/schema/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/model.ts#L121-L133) / [`packages/ai/src/experimental/realtime.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/experimental/realtime.ts#L43-L49) | 121-133, 43-49 |

</details>
