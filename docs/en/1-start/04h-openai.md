---
title: "Connect OpenAI to OpenCode: ChatGPT Plan, Device Code, API Key & Persistent Variant"
subtitle: "Native WebSocket transport, headless SSH login, and v2.6.7 model guide"
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.4h"
duration: "10 minutes"
practice: "5 minutes"
level: "Beginner"
description: "Connect OpenAI to OpenCode v2 using ChatGPT Plus/Pro OAuth (browser or SSH device code) or OPENAI_API_KEY, pick flagship gpt-6.x models, enable the Persistent variant, and troubleshoot proxy/port issues."
tags:
  - "Model"
  - "OpenAI"
  - "ChatGPT"
  - "Codex"
  - "Responses API"
prerequisite:
  - "1.2 Installation"
  - "1.3 Network Configuration"
---

# Connect OpenAI (ChatGPT Subscription / API Key)

> 💡 **TL;DR**: OpenCode v2 lets you connect OpenAI via your **ChatGPT Plus / Pro subscription** (browser OAuth locally or headless Device Code over SSH) or a standard **`OPENAI_API_KEY`**, with WebSocket transport by default and the `Persistent` variant for long multi-step coding tasks.

::: warning Proxy Note for Restricted Networks
Connecting to `auth.openai.com`, `chatgpt.com`, or `api.openai.com` from restricted regions requires a proxy—complete [1.3 Network Configuration](./03-network) first, or use a local/regional model like [Ollama](./04g-ollama) or [DeepSeek](./04b-deepseek).
:::

---

## What You'll Learn

- Choose the right OpenAI auth flow: local browser OAuth, headless SSH device code, or `OPENAI_API_KEY`
- Understand which models are visible under ChatGPT subscription sign-in vs. API Key billing
- Turn on the **`Persistent` variant** (`v2.6.7`) so long engineering tasks run through to verified completion
- Fix common callback port conflicts (`1455` / `1457`), WebSocket proxy failures, and quota errors

---

## Three Ways to Connect

| Method | Best For | Backend Endpoint | Key Differences |
| --- | --- | --- | --- |
| **ChatGPT Plan (Browser OAuth)** | Local workstation with ChatGPT Plus / Pro | `https://chatgpt.com/backend-api/codex` (auto `zstd` compression + `remote_compaction_v2`) | Uses subscription allowance instead of API credits; limited to the Codex-eligible catalog; local cost stats show `$0` |
| **ChatGPT Plan (Device Code)** | SSH servers, Docker containers, headless Linux | Same backend; auth via `https://auth.openai.com/codex/device` | No local browser required—enter the one-time code on any phone or laptop |
| **OpenAI API Key** | Full 75-model API catalog or pay-as-you-go billing | `https://api.openai.com` (supports custom `baseURL`) | Accesses the complete API catalog and custom enterprise gateways; billed per token |

---

## Method 1: ChatGPT Subscription Sign-In (Local & SSH)

### 🎒 Before You Start

- [ ] OpenCode v2 installed (`opencode --version` works)
- [ ] Working access to `auth.openai.com` and `chatgpt.com`
- [ ] Active ChatGPT Plus or Pro subscription

### Local Browser OAuth

1. Launch `opencode`, run `/connect`, and select **OpenAI**.
2. Choose browser sign-in (`Codex browser (legacy)` / ChatGPT OAuth).
3. OpenCode binds a local callback listener on port **`1455`** (automatically falling back to **`1457`** if busy) and opens the OpenAI authorization page in your browser.
4. Sign in and authorize; the window confirms success and stores auto-refreshing OAuth tokens locally.

### Headless / SSH Server Sign-In (Device Code)

When running OpenCode over SSH or inside a container where `localhost:1455` isn't reachable from your browser, pick **`Codex device code (legacy)`** under `/connect` → **OpenAI**:

1. The terminal displays `https://auth.openai.com/codex/device` and a one-time code (`Enter code: XXXX-XXXX`).
2. Open that URL in any browser on your laptop or phone, sign in, and enter the code.
3. OpenCode finishes polling automatically and saves your credential in SQLite.

---

## Method 2: OpenAI API Key (Pay-As-You-Go)

1. Create a key at [OpenAI Platform API Keys](https://platform.openai.com/api-keys) (copy it immediately—it is shown only once) and verify billing credit at [Billing](https://platform.openai.com/settings/organization/billing).
2. Run `/connect` → **OpenAI** → paste your API Key, or export the environment variable:

```bash
export OPENAI_API_KEY="sk-xxxxxxxxxxxxxxxxxxxxxxxx"
opencode
```

---

<AdInArticle />

## Choosing a Model (Verified Against OpenCode `v2.6.7`)

Run `/models` after signing in (if a newly enabled model doesn't appear yet, run `opencode reload` in a terminal). Core models in OpenCode `v2.6.7` (featuring **1.05M context / 128K output** and `low`–`max` reasoning effort):

| Model ID | ChatGPT Plan | Reasoning Effort | Best For |
| --- | :---: | --- | --- |
| `openai/gpt-6.3-astra` | ✅ | `low`–`max` + **`persistent`** | Flagship model for architecture, multi-file refactors, and long autonomous tasks |
| `openai/gpt-6.2-sol` | ✅ | `low`–`max` | Daily coding driver balancing speed and accuracy |
| `openai/gpt-6.2-astra` | ✅ | `low`–`max` | Deep debugging and complex multi-step changes |
| `openai/gpt-6.1-terra` | ✅ | `none` / `low`–`max` | High-throughput everyday tasks, docs, and quick Q&A |
| `openai/gpt-6-luna` / `gpt-5.6-luna` | ✅ | `low`–`max` | Lightweight edits and fast turnaround |
| `openai/gpt-image-2` | ✅ | Image generation / editing | Multimodal image creation and edits |

::: tip 💡 Why Are Some Older or Pro Models Hidden Under ChatGPT Sign-In?
In `packages/core/src/plugin/provider/openai.ts`, ChatGPT OAuth sessions filter models against the `openai-codex` subscription list from `models.dev`: legacy `gpt-5.5` and older models plus `pro`-only reasoning modes are rejected by the ChatGPT Codex backend and hidden automatically. Use an API Key if you need the full 75-model API catalog.
:::

---

## Power Feature: The `Persistent` Variant (`v2.6.7`)

On large tasks that require *implement → run tests → fix failures → re-verify*, standard turns sometimes pause too early and wait for you to say "keep going".

In `v2.6.7`, OpenCode exposes the **`persistent` variant** for supporting OpenAI Responses API models (such as `gpt-6.3-astra`):

- **How to enable**: Select `openai/gpt-6.3-astra` and press <kbd>Ctrl</kbd>+<kbd>T</kbd> until the status bar shows `persistent` (or reference `openai/gpt-6.3-astra#persistent` directly).
- **How it works**: The built-in `opencode.provider.openai.persistent-reminders` plugin injects persistent-mode instructions prompting the model to verify and finish in-scope steps before ending its turn—while still honoring explicit pauses, budgets, and stop requests.

### High-Signal Prompt Template

```text
@src/routes/user.ts @src/middleware/auth.ts

Add fine-grained authorization checks to the user routes:
1. Inspect existing middleware conventions first without breaking current signatures
2. Implement the checks and add unit tests covering authorized, unauthorized, and unauthenticated cases
3. Run the test suite and report a concise summary only after all tests pass
```

---

## Custom `baseURL` & Transport Settings (Proxies / Gateways)

If you route OpenAI through an internal proxy or OpenAI-compatible gateway, configure `providers.openai` in `opencode.json`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "openai": {
      "settings": {
        "baseURL": "https://your-openai-proxy.example.com/v1",
        "transport": "http" // Fall back to HTTP if your proxy does not support WebSocket upgrades
      }
    }
  }
}
```

*(By default `transport` is `"websocket"`. When a custom `baseURL` is configured, OpenCode automatically disables ChatGPT-specific `zstd` request encoding so standard reverse proxies can forward payloads cleanly.)*

---

## Checkpoint ✅

- [ ] Connected via ChatGPT subscription (browser or device code) or `OPENAI_API_KEY`
- [ ] Confirmed `openai/gpt-6.3-astra` or another OpenAI model appears in `/models` and replies normally
- [ ] Tested switching reasoning variants (including `persistent`) via <kbd>Ctrl</kbd>+<kbd>T</kbd>

---

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `OpenAI browser login needs local port 1455 or 1457` | Both callback ports are already occupied locally | Free port `1455`/`1457`, or pick `Codex device code (legacy)` |
| Browser redirect to `localhost:1455` fails over SSH | Remote server cannot reach your local browser | Use `Codex device code (legacy)` and enter the code from any browser |
| Custom gateway fails with WebSocket upgrade error | Reverse proxy only forwards HTTP SSE | Set `"transport": "http"` under `providers.openai.settings` |
| `connection timeout` | Proxy not active or blocked node | Check `HTTPS_PROXY` and see [1.3 Network Configuration](./03-network) |
| `insufficient_quota` | OpenAI Platform account has no remaining credit | Add credit on OpenAI Platform Billing or switch to ChatGPT subscription login |

---

## Next Steps

- Return to [1.4 Connect Models Overview](./04-connect) to compare other providers
- Continue to [2.1 Interface & Basic Operations](../2-daily/01-interface) or [5.21 Thinking Depth & Variants](../5-advanced/21-thinking-depth)

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations (OpenCode v2.6.7)</strong></summary>

> Baseline version: OpenCode `v2.6.7`

| Feature | File Path | Lines |
| --- | --- | --- |
| OAuth loopback ports (`1455` / `1457`), Codex endpoint & disallowed list | [`packages/core/src/plugin/provider/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/provider/openai.ts#L24-L44) | 24-44 |
| Browser OAuth login & callback port fallback | [`packages/core/src/plugin/provider/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/provider/openai.ts#L62-L165) | 62-165 |
| Headless device-code login (`https://auth.openai.com/codex/device`) | [`packages/core/src/plugin/provider/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/provider/openai.ts#L188-L246) | 188-246 |
| `Persistent` variant instructions & reminder plugin (`opencode.provider.openai.persistent-reminders`) | [`packages/core/src/plugin/provider/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/provider/openai.ts#L250-L295) / [`L422-L434`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/provider/openai.ts#L422-L434) | 250-295, 422-434 |
| Default `websocket` transport, ChatGPT `zstd` encoding & subscription model filter | [`packages/core/src/plugin/provider/openai.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/provider/openai.ts#L395-L455) | 395-455 |
| Dynamic subscription model tracking (`openai-codex` / `openai-chatgpt`) & context caps | [`packages/core/src/plugin/provider/openai-subscription-models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/provider/openai-subscription-models.ts#L18-L45) / [`openai-context-caps.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/provider/openai-context-caps.ts#L21-L42) | 18-45 / 21-42 |

</details>
