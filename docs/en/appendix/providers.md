---
title: "Model Providers List: 75+ Supported | OpenCode Tutorial"
description: "Explore 75+ model providers supported in OpenCode v2, including OpenCode Zen/Go, Chinese and global models, cloud platforms, gateways, and local runtimes."
---

# Model Provider List

> Powered by the built-in `@opencode/ai` adapter layer and the Models.dev catalog, OpenCode v2 supports 75+ model providers out of the box.

---

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/appendix/providers-notes.mini.webp"
     alt="Model Provider List Study Notes"
     data-zoom-src="/images/appendix/providers-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## Configuration

Adding a provider takes two steps:

1. Run `/connect` (or `opencode auth login` from the CLI) to add an API key or complete OAuth authorization. OpenCode stores credentials in a local SQLite database `opencode.db` (by default in the `credential` table at `~/.local/share/opencode/opencode.db`, replacing v1's legacy `auth.json`).
2. Configure the provider under the top-level `"providers"` (plural) key in `opencode.json` (optional—use this to customize `baseURL`, request headers, model lists, or `variants` reasoning presets).

---

## OpenCode Zen / OpenCode Go (Recommended for Beginners)

OpenCode offers two ready-to-use official hosted tiers so you don't have to set up international payment cards or juggle separate API keys across providers:

- **OpenCode Zen**: An officially curated and verified collection of coding models billed pay-as-you-go—ideal for quickly trying flagship models
- **OpenCode Go**: A subscription plan built for high-frequency daily coding with steady quota and low-latency routing

```bash
# 1. Run in the TUI
/connect

# 2. Select OpenCode (Zen / Go) and follow the prompts to complete browser auth or paste your API key

# 3. View and switch available models
/models
```

**Official Portal**: [opencode.ai/auth](https://opencode.ai/auth)

---

## Chinese Models

<AdInArticle />

### DeepSeek

Direct access from mainland China with strong price-performance.

| Model | Description |
| --- | --- |
| `deepseek-chat` | General chat and daily coding |
| `deepseek-reasoner` | Deep reasoning model |

**Setup Steps**:
```bash
# 1. Run /connect and search for DeepSeek
/connect

# 2. Enter your API key

# 3. Select a model
/models
```

**Get API Key**: [platform.deepseek.com](https://platform.deepseek.com)

---

### Moonshot AI

Kimi series models.

| Model | Description |
| --- | --- |
| `kimi-k2` / `kimi-k2.5` | Flagship Kimi coding and reasoning models |

**Setup Steps**:
```bash
/connect  # Search for Moonshot AI
```

**Get API Key**: [platform.moonshot.ai](https://platform.moonshot.ai)

---

### MiniMax

| Model | Description |
| --- | --- |
| `MiniMax-M3.1-Flash` / `MiniMax-M4` | Next-generation long-context coding and multimodal models |

**Setup Steps**:
```bash
/connect  # Search for MiniMax
```

**Get API Key**: [platform.minimax.io](https://platform.minimax.io)

---

### Z.AI (Zhipu)

Provides the GLM model family.

| Model | Description |
| --- | --- |
| `glm-5.3` / `glm-5.4` | Flagship GLM coding and reasoning models |

**Setup Steps**:
```bash
/connect  # Search for Z.AI
# If you subscribe to GLM Coding Plan, select Z.AI Coding Plan
```

**Get API Key**: [z.ai](https://z.ai/manage-apikey/apikey-list)

---

## Global Models

### Anthropic Claude

| Model | Description |
| --- | --- |
| `claude-sonnet-4-6` / `claude-sonnet-5` | Balanced flagship (recommended daily driver) |
| `claude-opus-4-6` / `claude-opus-5` | Most capable flagship model |
| `claude-haiku-4-5` | Fast, low-cost model |

**Configuration**:
```bash
/connect  # Select Anthropic

# Options:
# - Claude Pro/Max (browser authorization)
# - Create an API Key (generate a new key)
# - Manually enter API Key
```

**Get API Key**: [console.anthropic.com](https://console.anthropic.com)

---

### OpenAI

| Model | Description |
| --- | --- |
| `gpt-5.4` / `gpt-5.5` | Flagship multimodal and coding models |
| `gpt-5.4-mini` | Fast, cost-effective variant |
| `o3` / `o4-mini` | Reasoning model series |

**Configuration**:
```bash
/connect  # Search for OpenAI
```

**Get API Key**: [platform.openai.com](https://platform.openai.com)

---

### Google Gemini

Available via Google AI Studio (`google`) or Vertex AI (`google-vertex`).

| Model | Description |
| --- | --- |
| `gemini-2.5-flash` | High-speed multimodal |
| `gemini-2.5-pro` | Flagship long-context and reasoning |

**Configuration (Vertex AI)**:
```bash
# Set Google Cloud project ID (required)
export GOOGLE_CLOUD_PROJECT=your-project-id
# GCP_PROJECT or GCLOUD_PROJECT are also supported

# Set region (optional, defaults to us-east5)
export VERTEX_LOCATION=us-east5
# GOOGLE_CLOUD_LOCATION is also supported
```

> Google Vertex AI requires authentication via `gcloud auth application-default login` or a service account. OpenCode automatically picks up Application Default Credentials.

---

### xAI Grok

| Model | Description |
| --- | --- |
| `grok-3` / `grok-4` | Flagship models |
| `grok-3-mini` | Lightweight reasoning variant |

**Configuration**:
```bash
/connect  # Search for xAI
```

**Get API Key**: [console.x.ai](https://console.x.ai)

---

### Mistral

Open-weight model leader supporting Mistral Large, Codestral, and more.

| Model | Description |
| --- | --- |
| `mistral-large-latest` | Most capable |
| `mistral-small-latest` | Fast response |
| `codestral-latest` | Code-optimized |

```bash
/connect  # Search for Mistral
```

**Get API Key**: [console.mistral.ai](https://console.mistral.ai)

---

### Cohere

Enterprise NLP capabilities with Rerank and Embed support.

```bash
/connect  # Search for Cohere
```

**Get API Key**: [dashboard.cohere.com](https://dashboard.cohere.com)

---

### Perplexity

Built-in web search for real-time information retrieval.

```bash
/connect  # Search for Perplexity
```

**Get API Key**: [perplexity.ai/settings/api](https://www.perplexity.ai/settings/api)

> API key format: `pplx-...`

---

### GitHub Copilot

Use your Copilot subscription.

```bash
/connect  # Search for GitHub Copilot
# Visit github.com/login/device and enter the authorization code
```

> Some models require a Pro+ subscription, and certain models must be manually enabled in your GitHub Copilot settings.

---

## Cloud Platforms

### Amazon Bedrock

```bash
# Via environment variable
AWS_PROFILE=my-profile opencode

# Or via config file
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
/connect  # Search for Azure OpenAI
```

> - If you encounter an "I'm sorry, but I cannot assist" error, switch the content filter from `DefaultV2` to `Default`.
> - Azure OpenAI is configured via `/connect`, and credentials are stored automatically.

---

### Azure Cognitive Services

```bash
/connect  # Search for Azure Cognitive Services

# Set the resource name
export AZURE_COGNITIVE_SERVICES_RESOURCE_NAME=your-resource-name
```

---

### Cloudflare Workers AI

Cloudflare's edge network with low global latency.

```bash
/connect  # Search for Cloudflare Workers AI

# Or set environment variables
export CLOUDFLARE_API_KEY=your-api-token
export CLOUDFLARE_ACCOUNT_ID=your-account-id
```

**Get API Token**: [dash.cloudflare.com](https://dash.cloudflare.com) → My Profile → API Tokens

---

### GitLab

GitLab Duo Chat with deep GitLab integration.

```bash
/connect  # Search for GitLab

# Required for self-managed enterprise instances
export GITLAB_INSTANCE_URL=https://gitlab.company.com
```

**Get Token**: [gitlab.com](https://gitlab.com) → Settings → Access Tokens

> Token format: `glpat-...`

---

## Aggregation Platforms

### OpenRouter

Access 100+ models with a single API key.

```bash
/connect  # Search for OpenRouter
```

**Custom Model Routing**:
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

**Get API Key**: [openrouter.ai](https://openrouter.ai)

---

### Groq

Ultra-fast inference speeds.

```bash
/connect  # Search for Groq
```

**Get API Key**: [console.groq.com](https://console.groq.com)

---

### Cerebras

Ultra-fast inference with Qwen3 Coder 480B support.

```bash
/connect  # Search for Cerebras
```

**Get API Key**: [inference.cerebras.ai](https://inference.cerebras.ai)

---

### Fireworks AI

```bash
/connect  # Search for Fireworks AI
```

**Get API Key**: [app.fireworks.ai](https://app.fireworks.ai)

---

### Deep Infra

```bash
/connect  # Search for Deep Infra
```

**Get API Key**: [deepinfra.com/dash](https://deepinfra.com/dash)

---

### Together AI

```bash
/connect  # Search for Together AI
```

**Get API Key**: [api.together.ai](https://api.together.ai)

---

### Hugging Face

Access open-source models across 17+ inference providers.

```bash
/connect  # Search for Hugging Face
```

**Get Token**: [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens/new?ownUserPermissions=inference.serverless.write&tokenType=fineGrained)

---

### Baseten

```bash
/connect  # Search for Baseten
```

**Get API Key**: [app.baseten.co](https://app.baseten.co)

---

### Cortecs

Supports Kimi K2 Instruct.

```bash
/connect  # Search for Cortecs
```

**Get API Key**: [cortecs.ai](https://cortecs.ai)

---

### Nebius Token Factory

```bash
/connect  # Search for Nebius Token Factory
```

**Get API Key**: [tokenfactory.nebius.com](https://tokenfactory.nebius.com)

---

### IO.NET

Provides 17+ models.

```bash
/connect  # Search for IO.NET
```

**Get API Key**: [ai.io.net](https://ai.io.net)

---

### Venice AI

```bash
/connect  # Search for Venice AI
```

**Get API Key**: [venice.ai](https://venice.ai)

---

### OVHcloud AI Endpoints

```bash
/connect  # Search for OVHcloud AI Endpoints
```

**Get API Key**: [ovh.com/manager](https://ovh.com/manager) → Public Cloud → AI & Machine Learning → AI Endpoints

---

### SAP AI Core

Access 40+ models (OpenAI, Anthropic, Google, Amazon, Meta, and more).

```bash
/connect  # Search for SAP AI Core
```

Requires your Service Key JSON (containing `clientid`, `clientsecret`, `url`, and `serviceurls.AI_API_URL`).

---

### Cloudflare AI Gateway

Unified access to multiple providers through Cloudflare with consolidated billing.

```bash
# Set environment variables
export CLOUDFLARE_ACCOUNT_ID=your-account-id
export CLOUDFLARE_GATEWAY_ID=your-gateway-id

/connect  # Search for Cloudflare AI Gateway
```

---

### Vercel AI Gateway

Unified access to multiple providers through Vercel at provider cost with no markup.

```bash
/connect  # Search for Vercel AI Gateway
```

**Configure Routing Order**:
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

LLM observability platform offering logging, monitoring, and analytics.

```bash
/connect  # Search for Helicone
```

**Get API Key**: [helicone.ai](https://helicone.ai)

**Custom Headers**:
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
/connect  # Search for ZenMux
```

**Get API Key**: [zenmux.ai/settings/keys](https://zenmux.ai/settings/keys)

---

### Ollama Cloud

Hosted cloud Ollama service.

```bash
/connect  # Search for Ollama Cloud
```

> Pull the model metadata locally first: `ollama pull gpt-oss:20b-cloud`

**Get API Key**: [ollama.com](https://ollama.com) → Settings → Keys

---

## Local Models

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

> If tool calling doesn't work, try increasing Ollama's `num_ctx` to 16k–32k.

**Install**: [ollama.ai](https://ollama.ai)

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

**Install**: [lmstudio.ai](https://lmstudio.ai)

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

## Custom Providers

Add any OpenAI-compatible provider:

```bash
# 1. Run /connect and select Other
/connect

# 2. Enter a provider ID (e.g., myprovider)

# 3. Enter your API key (stored in local opencode.db)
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

**Core Configuration Fields (OpenCode v2 Schema)**:
- `providers` - Top-level plural key mapping provider IDs to their configuration objects
- `package` - Adapter package name; use the built-in `@opencode/ai/providers/openai-compatible` for OpenAI-compatible APIs (or `@opencode/ai/providers/anthropic-compatible` for Anthropic-compatible APIs)
- `name` - Display name in the UI
- `settings` - Provider-level options such as `baseURL`, `apiKey` (optional; prefer saving credentials to `opencode.db` via `/connect`), `timeout`, `tls`, `cache`, `transport`, and `encoding`
- `headers` / `body` - Custom HTTP headers and request body overrides attached to every request
- `models` - Available model map supporting `name`, `limit.context` / `limit.output`, `cost`, `capabilities`, and `variants` (an array defining multiple reasoning tiers for the same model)

---

## Custom Base URL

Set a custom endpoint for any built-in provider (for example, a corporate proxy gateway):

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

## Model Selection Guide

| Need | Recommendation | Why |
| --- | --- | --- |
| Out-of-the-box for beginners | OpenCode Zen / Go | Officially hosted—no juggling multiple cards or API keys |
| Easiest setup in China | DeepSeek / Z.AI / Moonshot | Direct domestic access with strong Chinese and coding capabilities |
| Strongest overall coding | Claude Sonnet / Opus | Reliable on complex multi-file refactors and tool calling |
| Long documents & multimodal | Gemini 2.5 Pro | Massive context window and native multimodal support |
| Fully offline | Ollama + Qwen3 Coder | All data stays completely on your machine |
| Multi-model switching | OpenRouter | Access 100+ models with a single API key |

---

## Troubleshooting

1. **Check authentication**: Run `opencode auth list` to inspect credentials stored in `opencode.db`.
2. **Custom provider issues**:
   - Confirm the provider ID entered in `/connect` matches the key under `providers` in `opencode.json`.
   - Verify you are using the v2 top-level `"providers"` (plural), `"package": "@opencode/ai/providers/openai-compatible"`, and `"settings": { "baseURL": "..." }`.
   - Check whether `settings.baseURL` includes `/v1` (required by most OpenAI-compatible endpoints).

---

## Related Resources

- [Connect a Model](/en/1-start/04-connect) - Setup tutorial
- [Configuration Reference](/en/appendix/config-ref) - Complete configuration file reference

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| Provider config schema (`package` / `settings` / `headers` / `models` / `variants`) | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L1-L132) | 1-132 |
| Provider runtime options (`timeout` / `cache` / `transport` / `tls`) | [`packages/schema/src/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/provider.ts#L70-L116) | 70-116 |
| Built-in `@opencode/ai/providers/*` adapter registry | [`packages/core/src/aisdk-native.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/aisdk-native.ts#L125-L185) | 125-185 |
| SQLite database path resolution (`opencode.db`) | [`packages/cli/src/database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/database-path.ts#L1-L13) | 1-13 |
| Credential table definition (`credential`) | [`packages/core/src/credential/sql.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/credential/sql.ts#L1-L25) | 1-25 |

</details>
