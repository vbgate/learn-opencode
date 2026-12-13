---
title: "模型提供商列表"
description: "OpenCode v2 支持的 75+ 模型提供商完整列表与配置参考，涵盖 OpenCode Zen/Go、国产模型、国际主流、云平台、聚合网关与本地模型"
---

# 模型提供商列表

> OpenCode v2 基于内置 `@opencode/ai` 适配层与 Models.dev 目录，支持 75+ 模型提供商开箱即用。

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

<AdInArticle />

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
| `gpt-5.4` / `gpt-5.5` | 旗舰多模态与编程模型 |
| `gpt-5.4-mini` | 高性价比快速版 |
| `o3` / `o4-mini` | 推理模型系列 |

**配置方式**：
```bash
/connect  # 搜索 OpenAI
```

**获取 API Key**：[platform.openai.com](https://platform.openai.com)

---

### Google Gemini

支持通过 Google AI Studio（`google`）或 Vertex AI（`google-vertex`）使用。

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

**核心配置字段（OpenCode v2 Schema）**：
- `providers` - 顶层复数键，映射提供商 ID 到配置对象
- `package` - 适配器包名，OpenAI 兼容接口使用内置 `@opencode/ai/providers/openai-compatible`（Anthropic 兼容可用 `@opencode/ai/providers/anthropic-compatible`）
- `name` - UI 显示名称
- `settings` - 提供商级选项，如 `baseURL`、`apiKey`（可选，建议优先用 `/connect` 存入 `opencode.db`）、`timeout`、`tls`、`cache`、`transport`、`encoding` 等
- `headers` / `body` - 附加到每个请求的自定义 HTTP 头与请求体覆盖字段
- `models` - 可用模型映射，支持 `name`、`limit.context` / `limit.output`、`cost`、`capabilities` 与 `variants`（数组形式，为同一模型定义多档推理变体）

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

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| Provider 配置 Schema（`package` / `settings` / `headers` / `models` / `variants`） | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L1-L132) | 1-132 |
| Provider 运行时选项（`timeout` / `cache` / `transport` / `tls`） | [`packages/schema/src/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/provider.ts#L70-L116) | 70-116 |
| 内置 `@opencode/ai/providers/*` 适配器映射 | [`packages/core/src/aisdk-native.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/aisdk-native.ts#L125-L185) | 125-185 |
| SQLite 数据库路径解析（`opencode.db`） | [`packages/cli/src/database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/database-path.ts#L1-L13) | 1-13 |
| 凭证表定义（`credential`） | [`packages/core/src/credential/sql.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/credential/sql.ts#L1-L25) | 1-25 |

</details>
