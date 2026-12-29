---
title: "Model Providers List: 75+ Supported"
description: "Explore 75+ model providers in OpenCode v2: Zen/Go, Chinese and global models, cloud platforms, enterprise gateways, model discovery, and local runtimes."
---

# Model Provider List

> Powered by the built-in `@opencode/ai` adapter layer and the Models.dev catalog, OpenCode `v2.6.3` supports 75+ model providers out of the box.

---

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/appendix/providers-notes.mini.webp"
     alt="Model Provider List Study Notes"
     data-zoom-src="/images/appendix/providers-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## Configuration

Adding a provider takes two steps:

1. Run `/connect` (or `opencode auth login` from the CLI) to add an API key or complete OAuth authorization. OpenCode stores all credentials centrally in a local SQLite database `opencode.db` (by default in the `credential` table at `~/.local/share/opencode/opencode.db`; the legacy v1 `auth.json` is no longer used).
2. Configure the provider under the top-level `"providers"` (plural) key in `opencode.json` (optional—use this to customize `baseURL`, request headers, model lists, or reasoning `variants`).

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
| `claude-sonnet-4-6` / `claude-sonnet-5` | Balanced edition (recommended as your daily workhorse) |
| `claude-opus-4-6` / `claude-opus-5` | Most capable flagship models |
| `claude-haiku-4-5` | High-speed, low-cost model |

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
| `gpt-6.3-astra` / `gpt-6.3-astra-fast` | Astra series; `-fast` is the faster edition, and `gpt-6.3-astra` also has a `persistent` variant |
| `gpt-5.4` / `gpt-5.5` | Flagship multimodal and coding models |
| `gpt-5.4-mini` | Fast, cost-effective edition |
| `o3` / `o4-mini` | Reasoning model series |

**Configuration**:
```bash
/connect  # Search for OpenAI: API Key, or Sign in with ChatGPT (ChatGPT / Codex subscription)
```

**Get API Key**: [platform.openai.com](https://platform.openai.com)

**The `persistent` variant of GPT-6.3 Astra (`v2.6.3`)**

When you use `gpt-6.3-astra` through an OpenAI API key or a ChatGPT / Codex login, the model picker gains an extra `persistent` variant, written `openai/gpt-6.3-astra#persistent`. For how to switch variants, see [Thinking Depth and Reasoning Variants](/en/5-advanced/21-thinking-depth).

- **What the variant does**: Turns off the reasoning effort (`reasoningEffort: "disabled"`) and asks for the encrypted reasoning content to be sent back (`include: ["reasoning.encrypted_content"]`).
- **Persistent mode**: Once selected, the session receives a persistent-mode instruction: within the time limits, scope, and pause or stop requests you have given, push the task through to a verifiable result, and before wrapping up, think through "what else could be done if the user says continue". The instruction is removed automatically when you switch back to a regular variant.
- **Deadline reminders**: Every step carries a 24-hour task budget and deadline (renewed every 12 hours) plus a current-time reminder, so the model knows how much time is left.

---

### Google Gemini

**Google AI Ultra subscribers** can choose **Google AI Ultra plan** in `/connect`. From `v2.6.5`, OpenCode uses `google-ai-plan/gemini-helium` for new sessions if the model is available and you haven't set a default. When you sign in through the TUI, it selects Gemini Helium if available and uses the `high` reasoning variant if supported.

For **Google AI Studio**, choose **Gemini API key** (`google`). For **Vertex AI**, use `google-vertex`. The following are examples for these API providers.

| Model | Description |
| --- | --- |
| `gemini-2.5-flash` | High-speed multimodal |
| `gemini-2.5-pro` | Flagship long-context and reasoning |

**Configuration (Vertex AI)**:
```bash
# Set the Google Cloud project ID (required)
export GOOGLE_CLOUD_PROJECT=your-project-id
# GCP_PROJECT or GCLOUD_PROJECT are also supported

# Set the region (optional, defaults to us-east5)
export VERTEX_LOCATION=us-east5
# GOOGLE_CLOUD_LOCATION is also supported
```

> Google Vertex AI requires authentication via `gcloud auth application-default login` or a service account. OpenCode automatically picks up Application Default Credentials.

---

### xAI Grok

| Model | Description |
| --- | --- |
| `grok-3` / `grok-4` | Flagship models |
| `grok-3-mini` | Lightweight reasoning edition |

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

Built-in search for real-time information retrieval.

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

> Some models require a Pro+ subscription, and certain models must be enabled manually in your GitHub Copilot settings.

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

Cloudflare's edge network with low latency worldwide.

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

Ultra-fast inference.

```bash
/connect  # Search for Groq
```

**Get API Key**: [console.groq.com](https://console.groq.com)

---

### Cerebras

Ultra-fast inference with support for Qwen3 Coder 480B.

```bash
/connect  # Search for Cerebras
```

**Get API Key**: [inference.cerebras.ai](https://inference.cerebras.ai)

---

<AdInArticle />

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

Access open-source models from 17+ providers.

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

Offers 17+ models.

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

Requires you to enter a Service Key JSON (containing `clientid`, `clientsecret`, `url`, and `serviceurls.AI_API_URL`).

---

### Cloudflare AI Gateway

Unified access to multiple providers through Cloudflare, with consolidated billing.

```bash
# Set environment variables
export CLOUDFLARE_ACCOUNT_ID=your-account-id
export CLOUDFLARE_GATEWAY_ID=your-gateway-id

/connect  # Search for Cloudflare AI Gateway
```

---

### Vercel AI Gateway

Unified access to multiple providers through Vercel, priced at cost with no markup.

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

Hosted Ollama service in the cloud.

```bash
/connect  # Search for Ollama Cloud
```

> Pull the model information locally before use: `ollama pull gpt-oss:20b-cloud`

**Get API Key**: [ollama.com](https://ollama.com) → Settings → Keys

---

## Enterprise Gateways and Company Single Sign-On

`v2.6.3` turns two kinds of enterprise entry points into default capabilities: company single sign-on (`identities`) and AI gateway providers.

### Company Single Sign-On `identities`

Define how to obtain a token under the top-level `identities` key, then have providers reference it through `identity`:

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

- `type: "oidc"`: Browser login; `/connect` shows `Sign in with Acme SSO`, and the token renews automatically. Fields: `issuer` and `client_id` (required); `client_secret`, `scope`, `token` (`access` or `id`), `callback_port`, and `redirect_uri` (optional).
- `type: "command"`: Runs a command that prints a token, for example `"command": ["acme-auth", "token"]`; no login screen is needed.
- `providers.<id>.identity` sends the token as `Authorization: Bearer` by default. When the gateway reads it from a different request header, write `"{identity:<id>}"` in `headers`.

`v2.5.1` and earlier required `OPENCODE_FLAGS=identities` or `experimental.identities: true`; `v2.6.3` enables the feature by default, so neither is needed anymore. For the full walkthrough, see [5.11a Enterprise Authentication Integration](/en/5-advanced/11a-enterprise-auth).

### Gateway Providers

| Gateway | Provider ID | `v2.6.3` Status | Key Points |
| --- | --- | --- | --- |
| LiteLLM | `litellm` (or any named provider with `"canonical": "litellm"`) | Enabled by default | Environment variables `LITELLM_API_KEY` (or `LITELLM_PROXY_API_KEY`) and `LITELLM_BASE_URL` (or `LITELLM_PROXY_URL`); supports LiteLLM's own browser login (requires LiteLLM v1.99.0 or later) and `identity`; since `v2.7.0`, multiple named LiteLLM gateways are always enabled so each gateway with `"canonical": "litellm"` gets its own sign-in and model catalog |
| Kong AI Gateway | `kong` | Enabled by default | Environment variables `KONG_API_KEY` and `KONG_BASE_URL`; the API key is sent in the `apikey` request header; Kong does not list models itself, so they are discovered automatically only when a route forwards `GET <route>/models` to an OpenAI-style list—otherwise write them by hand under `models` |
| Portkey | `portkey` | Experimental | `experimental.portkey: true` or `OPENCODE_FLAGS=portkey`; environment variables `PORTKEY_API_KEY` and `PORTKEY_BASE_URL` (self-hosted gateway); reads the models available to the API key from the Model Catalog |
| Bifrost | `bifrost` | Experimental | `experimental.bifrost: true` or `OPENCODE_FLAGS=bifrost`; environment variables `BIFROST_API_KEY` (virtual key) and `BIFROST_BASE_URL`; model names have the form `<provider>/<model>` |

In `v2.5.1`, LiteLLM required the `litellm` experimental flag, and Kong, Portkey, and Bifrost did not exist yet. In `v2.6.3`, LiteLLM and Kong are enabled by default; in `v2.7.0`, multiple named LiteLLM gateways (`litellm_gateways`) also graduated to always-on, and custom provider/model `headers` now override default auth and `content-type` headers. Portkey and Bifrost are off by default (in stable releases) and need the switches above. All four gateways are called through `@opencode/ai/providers/openai-compatible`.

### Custom Gateways: Dynamic Model Discovery with `discovery`

Other OpenAI-compatible gateways keep using a custom provider. In `v2.6.3`, use `providers.<id>.discovery` to let OpenCode read models straight from the gateway's model list:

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

| Field | Description |
| --- | --- |
| `discovery.format` | Required. `openai` reads model IDs only; `openrouter` also reads context limits, input modalities, tool and reasoning support, and pricing; `litellm` reads LiteLLM's `/v1/model/info` |
| `discovery.path` | Optional. The path of the list on the `settings.baseURL` host (starting with `/`); it is not appended to the baseURL path. Defaults to the baseURL path plus `/models`; for `litellm`, the path with a trailing `/v1` removed plus `/v1/model/info` |

Discovered models carry the limits, capabilities, and prices reported by the gateway, and names and families are filled in when the model ID has an entry in models.dev. The list refreshes about every 10 minutes, and immediately as well when the configuration or the login state changes. The four built-in gateways `litellm`, `kong`, `portkey`, and `bifrost` discover their models in their own plugins and do not use `discovery`.

::: tip When a gateway lists both chat and image models
The `openai` format reads only IDs. Suppose the gateway returns two custom IDs, `demo-chat` and `demo-painter`. Even if the latter reports `"output_modalities": ["image"]` and you put only `demo-chat` in `models`, `opencode models --standalone` can still list both.

To keep discovery, set `"models": { "demo-painter": { "disabled": true } }` under that provider to exclude just that known ID. For a fixed list, remove `discovery` for this custom provider from every config layer and list the models you want in `models`. See [OpenCode #72222](https://github.com/anomalyco/opencode/issues/72222).
:::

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

> If tool calling doesn't work, try increasing Ollama's `num_ctx`; 16k–32k is recommended.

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

# 3. Enter your API key (stored in the local opencode.db)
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

**Core Configuration Fields (OpenCode v2.6.3 Schema)**:
- `providers` - Top-level plural key mapping provider IDs to their configuration objects
- `package` - Adapter package name; use the built-in `@opencode/ai/providers/openai-compatible` for OpenAI-compatible APIs (`@opencode/ai/providers/anthropic-compatible` is available for Anthropic-compatible APIs)
- `name` - Display name in the UI
- `settings` - Provider-level options such as `baseURL`, `apiKey` (optional; prefer saving it to `opencode.db` through `/connect`), `timeout`, `tls`, `cache`, `transport`, and `encoding`
- `headers` / `body` - Custom HTTP headers and request body override fields attached to every request
- `models` - Map of available models supporting `name`, `limit.context` / `limit.output`, `cost`, `capabilities`, and `variants` (an array that defines several tiers of reasoning variants for the same model)
- `models.<id>.realtime` - Marks the model as a realtime voice model: `protocol` (such as `openai-realtime`, `openai-live`, `xai-realtime`, or `gemini-live`), optional `transports` (`webrtc` / `websocket`), and `auth` (`ephemeral` by default / `none` / `direct`)
- `identity` - References an identity from the top-level `identities` and sends its token as `Authorization: Bearer` (available by default since `v2.6.3`; no `identities` flag needed)
- `discovery` - Discovers models automatically from the gateway's model list: `format` (`openai` / `openrouter` / `litellm`) and an optional `path`; see "Enterprise Gateways and Company Single Sign-On" above

---

## Custom Base URL

Set a custom endpoint for any built-in provider (such as a corporate proxy gateway):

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

## Context Limits: The Built-in Claude and OpenAI Caps

`v2.6.3` ships with two built-in plugins that press the context window of some models down to the officially recommended defaults, so auto-compaction kicks in ahead of time and you avoid a window that "works, but makes every step more expensive":

| Plugin ID | Scope | Effect |
| --- | --- | --- |
| `opencode.provider.claude-context-caps` | Models whose `family` starts with `claude` and whose window exceeds 432k (all providers, including Claude Agent subscriptions) | `limit.context` is capped at `432,000`, and auto-compaction starts at about 367k |
| `opencode.provider.openai-context-caps` | The OpenAI provider: all models when signed in through ChatGPT / Codex, plus the GPT Sol and Terra series under an API key | Input cap: `500,000` for GPT-6.1 and later, `272,000` for earlier versions and all Astra models |

In addition, for pay-as-you-go GPT models on any provider, as long as the models.dev catalog lists pricing step-up points, the input cap is taken from the first step-up point.

To use a model's full window, remove the corresponding plugin with a `-` prefix in `plugins`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["-opencode.provider.claude-context-caps", "-opencode.provider.openai-context-caps"]
}
```

::: warning The Price of Lifting the Caps Is Cost and Speed
Take Claude's 1M window as an example: when a session grows to 850k before compaction, the tokens resent on every step are roughly twice those of a session compacted at around 367k.
:::

---

## Model Selection Guide

| Need | Recommendation | Why |
| --- | --- | --- |
| Out-of-the-box for beginners | OpenCode Zen / Go | Officially hosted—no juggling multiple cards or API keys |
| Easiest to use in China | DeepSeek / Z.AI / Moonshot | Direct domestic access with strong Chinese and coding capabilities |
| Strongest overall coding | Claude Sonnet / Opus | Reliable on complex multi-file refactors and tool calling |
| Long documents and multimodal | Gemini 2.5 Pro | Huge context window and native multimodal support |
| Fully offline | Ollama + Qwen3 Coder | All data stays on your machine |
| Switching between models | OpenRouter | Access 100+ models with a single API key |

---

## Troubleshooting

1. **Check authentication**: Run `opencode auth list` to inspect the credentials stored in `opencode.db`.
2. **Custom provider issues**:
   - Make sure the provider ID entered in `/connect` matches the key under `providers` in `opencode.json`.
   - Confirm you are using the v2 top-level `"providers"` (plural), `"package": "@opencode/ai/providers/openai-compatible"`, and `"settings": { "baseURL": "..." }`.
   - Check whether `settings.baseURL` includes `/v1` (required by most OpenAI-compatible services).

---

## Related Resources

- [Connect a Model](/en/1-start/04-connect) - Setup tutorial
- [Configuration Reference](/en/appendix/config-ref) - Configuration file reference

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.6.3` (tag `v2.6.3`, released 2026-12-17). The Google AI Ultra sign-in and model defaults below use `v2.6.5`.

| Feature | File Path | Lines |
| --- | --- | --- |
| Google AI Ultra model defaults and TUI sign-in (`v2.6.5`) | [`packages/core/src/plugin/provider/google-ai-plan.ts`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/core/src/plugin/provider/google-ai-plan.ts#L167-L171) / [`packages/tui/src/component/dialog-model.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/tui/src/component/dialog-model.tsx#L19-L35) | 167-171 / 19-35 |
| Provider config schema (`package` / `settings` / `headers` / `models` / `variants` / `identity` / `discovery` / `realtime`) | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L1-L145) | 1-145 |
| Provider runtime options (`timeout` / `cache` / `transport` / `tls`) | [`packages/schema/src/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/provider.ts#L70-L103) | 70-103 |
| Built-in `@opencode/ai/providers/*` adapter mapping | [`packages/core/src/aisdk-native.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/aisdk-native.ts#L117-L181) | 117-181 |
| Master registry of provider plugins | [`packages/core/src/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider.ts#L41-L79) | 41-79 |
| SQLite database path resolution (`opencode.db`) | [`packages/cli/src/database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/database-path.ts#L1-L13) | 1-13 |
| Credential table definition (`credential`) | [`packages/core/src/credential/sql.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/credential/sql.ts#L1-L14) | 1-14 |
| Experimental flag registry (`portkey` / `bifrost` still present; `litellm` / `identities` removed) | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/flag.ts#L10-L67) | 10-67 |
| `identities` schema (OIDC and Command identities) | [`packages/schema/src/config/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/identity.ts#L6-L50) | 6-50 |
| LiteLLM provider (enabled by default; environment variables and browser login) | [`packages/core/src/plugin/provider/litellm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/litellm.ts#L27-L35) / [`L112-L114`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/litellm.ts#L112-L114) | 27-35, 112-114 |
| Kong AI Gateway provider (enabled by default; `apikey` request header; discovers models through `GET <route>/models`) | [`packages/core/src/plugin/provider/kong.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/kong.ts#L22-L31) / [`L88-L90`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/kong.ts#L88-L90) / [`L385-L414`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/kong.ts#L385-L414) | 22-31, 88-90, 385-414 |
| Portkey provider (`portkey` flag; self-hosted gateway URL) | [`packages/core/src/plugin/provider/portkey.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/portkey.ts#L22-L37) / [`L74-L85`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/portkey.ts#L74-L85) | 22-37, 74-85 |
| Bifrost provider (`bifrost` flag; `x-bf-vk` virtual key) | [`packages/core/src/plugin/provider/bifrost.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/bifrost.ts#L23-L44) / [`L107-L110`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/bifrost.ts#L107-L110) | 23-44, 107-110 |
| Gateway model discovery plugin (reads the `discovery` of custom providers) | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L162-L201) / [`L339-L391`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L339-L391) | 162-201, 339-391 |
| Model list URL `listURL` and `fetchModels` for the three formats | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L395-L457) | 395-457 |
| Built-in gateways discover models in their own plugins and do not use `discovery` | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L23-L24) | 23-24 |
| GPT-6.3 Astra appends the `persistent` variant | [`packages/core/src/plugin/provider/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai.ts#L419-L437) | 419-437 |
| Writing and removing the persistent-mode session instruction | [`packages/core/src/plugin/provider/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai.ts#L486-L505) | 486-505 |
| Task budget, deadline, and current-time reminder plugin | [`packages/core/src/plugin/provider/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai.ts#L249-L279) / [`L281-L370`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai.ts#L281-L370) | 249-279, 281-370 |
| Model list available through ChatGPT login (including `gpt-6.3-astra` / `gpt-6.3-astra-fast`) | [`packages/core/src/plugin/provider/chatgpt.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/chatgpt.ts#L36-L60) | 36-60 |
| Claude context cap plugin (capped at `432,000`) | [`packages/core/src/plugin/provider/claude-context-caps.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/claude-context-caps.ts#L6-L26) | 6-26 |
| OpenAI context cap plugin (`272,000` / `500,000`; pay-as-you-go models use the first pricing step-up point) | [`packages/core/src/plugin/provider/openai-context-caps.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai-context-caps.ts#L11-L81) | 11-81 |
| Removing a plugin with `-id` in `plugins` | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/source.ts#L118-L125) | 118-125 |
| Built-in plugins that cannot be removed through `plugins` (the two context cap plugins are not among them) | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L307-L309) | 307-309 |
| `models.<id>.realtime` written into the model | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/provider.ts#L244-L249) | 244-249 |
| Realtime schema and the built-in realtime voice engine | [`packages/schema/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/model.ts#L121-L133) / [`packages/ai/src/experimental/realtime.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/experimental/realtime.ts#L43-L49) | 121-133, 43-49 |

</details>
