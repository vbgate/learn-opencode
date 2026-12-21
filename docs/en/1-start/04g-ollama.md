---
title: "Use Ollama with OpenCode and fix missing local models"
subtitle: "Fully offline, completely free"
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.4g"
duration: "25 min"
practice: "10 min"
level: "Beginner"
description: "Use ollama list and /api/tags to diagnose missing local models in OpenCode. Check port 11434, automatic discovery and custom providers."
tags:
  - "Model"
  - "Ollama"
  - "Local"
  - "Offline"
  - "Configuration"
prerequisite:
  - "1.2 Installation"
---

# Connect Ollama (Local Models)

Ollama can run downloaded models on your machine. For an offline project, also check the selected endpoint, MCP servers and tools for network access.

In **OpenCode v2.5.1**, connecting local Ollama is dramatically simpler than in earlier releases:

- **Zero-config auto-discovery on the default local port**: The built-in `OllamaPlugin` automatically detects every chat model running on local `http://127.0.0.1:11434`—you don't even have to write an `opencode.json` file.
- **Config-only providers go straight to `/models` without `/connect` (v2.4.1+)**: If you connect to a LAN/remote Ollama host or customize model display names and context limits in `opencode.json`, simply save the file and open `/models` to select your models directly—no `/connect` login required.

---

## Why is a downloaded Ollama model missing from /models? {#check-local}

Run these commands **on the machine running the OpenCode service**. Use `curl.exe` in Windows PowerShell.

```bash
ollama list
curl -fsS http://127.0.0.1:11434/api/tags
```

1. If neither list contains the model, check that you downloaded it on this host.
2. If only the HTTP request fails, check the Ollama service and port. When OpenCode runs on a different machine, its loopback address refers to that machine.
3. If the response includes the model, check its capabilities. OpenCode reads `/api/show` and keeps models with the `completion` capability. Wait for the next discovery cycle, reopen `/models` and select a local Ollama model.

See the [Ollama list API](https://docs.ollama.com/api/tags) and [OpenCode v2.6.6 discovery logic](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/plugin/provider/ollama.ts#L48-L78).

## What You'll Learn

- Use OpenCode to work with sensitive data in a fully offline environment where nothing leaves your machine
- Install Ollama and verify that the runtime works properly
- Choose and download a local model matched to your hardware
- Connect local Ollama via zero-config auto-discovery or `opencode.json` (using v2.5.1 native configuration keys) without `/connect`, and complete your first conversation

<!-- 📹 Demo: Local Ollama + OpenCode first conversation -->

---

## Your Current Dilemma

- You have sensitive files on your desktop (financial spreadsheets, customer records, personal documents) and don't want to upload them to third-party AI providers
- You're working on confidential projects where source code and documentation **must never** leave company hardware
- You have strict privacy requirements—even when cloud providers promise zero data retention, you want zero data leaving your machine
- Your network environment is air-gapped or restricted, so you need an AI assistant that runs offline
- You ran `/connect` looking for local Ollama, saw only **Ollama Cloud**, and weren't sure what to do next

---

## When to Use This

> Core value of local models: **Privacy First**

- When you need to:
  - Process sensitive data (financial reports, customer records, personal privacy data)
  - Develop confidential projects (trade secrets, proprietary code, security systems)
  - Keep all data strictly on-device (zero-trust policies, compliance mandates)

- And you don't want to:
  - Upload local files or Excel sheets to external services
  - Let project source code leave your computer
  - Rely on an internet connection to use AI

::: tip 💡 Local Models vs. Cloud Models
| Scenario | Local Model (Ollama) | Cloud Model |
| --- | --- | --- |
| Processing sensitive Excel data | ✅ Data stays local | ❌ Requires upload |
| Developing confidential projects | ✅ Code stays on-device | ❌ Requires upload |
| General daily coding tasks | ⚠️ More limited capability | ✅ Stronger capability |
| Fully offline operation | ✅ Supported | ❌ Requires internet |
:::

---

## 🎒 Prerequisites

- [ ] Completed [1.2 Installation](/en/1-start/02-install) and can run `opencode --version`
- [ ] At least 10 GB of free disk space (model weights grow quickly)
- [ ] A rough idea of your machine's RAM / VRAM capacity (no worries if you're unsure—hardware recommendations are included below)

---

## Core Concept

- **Privacy and confidentiality are the core strengths of local models**: every file, line of code, and conversation is processed locally and never transmitted to external servers.
- **Why does `/connect` only list Ollama Cloud?**  
  `/connect` manages external integrations that require authentication (OAuth or API keys, persisted in the local SQLite database `opencode.db`). **Ollama Cloud** (`ollama-cloud`) is Ollama's hosted cloud service and requires `OLLAMA_API_KEY`, whereas **local Ollama does not require `/connect`**.
- **Both local setup paths skip `/connect`**:
  1. Default local port `127.0.0.1:11434`: `OllamaPlugin` automatically discovers your pulled chat models and exposes them in `/models`.
  2. Custom URL / remote host / explicit model overrides: configure `providers` in `opencode.json`. Starting in OpenCode v2.4.1+, config-only providers are treated as connected automatically, hot-reloaded on save, and ready immediately in `/models`.
- **Local performance hinges on RAM / VRAM**: start with a 7B/8B model to validate the workflow, then scale up according to your hardware. For coding, prefer `*-coder` models with tool-calling (`tools`) support; for general chat, pick `llama`, `qwen`, or `gemma`.

---

## Follow Along

### Step 1: Install Ollama

**Why**  
You need a local model runtime serving an HTTP API on your machine so OpenCode can talk to it.

::: code-group

```bash [macOS]
brew install ollama
```

```bash [Linux]
curl -fsSL https://ollama.com/install.sh | sh
```

```powershell [Windows]
# Download the installer from the official website
# https://ollama.com/download
```

:::

Verify the installation:

```bash
ollama --version
```

**What you should see**: A version string (for example, `ollama version x.y.z`).

---

### Step 2: Choose and Download a Model for Your Hardware

**Why**  
Picking a model that exceeds your hardware capacity typically leads to long downloads, sluggish responses, or out-of-memory errors.

Keep this practical rule of thumb in mind:

- **3B–8B**: Entry-level and lightweight; runs smoothly on 16 GB RAM machines
- **14B**: Noticeably more capable; works best with 16 GB VRAM or 32 GB+ RAM
- **27B–32B**: High-quality local assistant; recommended for 24 GB–32 GB VRAM or 48 GB+ RAM
- **70B/72B**: Top-tier local quality; typically needs 48 GB+ VRAM (or multi-GPU / CPU hybrid offload at significantly lower speed)

::: tip Download Size ≠ Runtime Memory
The GB listed on Ollama's model library is the **download file size**. At runtime, inference also consumes memory for the KV cache (longer context windows require more RAM/VRAM).

Plan to keep at least 1.2–1.5x the download size in available RAM/VRAM as headroom.
:::

**Popular Models by Use Case**:

- General chat (lightweight): `llama3.2:3b` (~2.0 GB download)
- General chat (stronger): `llama3.1:8b` (~4.9 GB download)
- Multilingual / Chinese & general tasks: `qwen2.5:7b` (~4.7 GB download), `qwen2.5:14b` (~9.0 GB download)
- Coding-focused: `qwen2.5-coder:7b` (~4.7 GB download), `qwen2.5-coder:14b` (~9.0 GB download), `qwen2.5-coder:32b` (~20 GB download)
- Other popular picks: `gemma2:9b` (~5.4 GB download), `mistral:7b` (~4.4 GB download)

**Quick Pick by Hardware (Rule of Thumb)**:

| Your Hardware | Recommended Size | Recommended Models (Examples) |
| --- | --- | --- |
| MacBook (Apple Silicon) with 16 GB Unified Memory (e.g., M4 16 GB) | 3B–8B | `llama3.2:3b` / `llama3.1:8b` / `qwen2.5-coder:7b` |
| Dedicated GPU with 16 GB VRAM (NVIDIA / AMD) | 7B–14B | `qwen2.5-coder:14b` / `qwen2.5:14b` / `gemma2:9b` |
| Dedicated GPU with 24 GB VRAM | 14B–32B | `qwen2.5-coder:32b` / `qwen2.5:32b` / `gemma2:27b` |
| Dedicated GPU with 32 GB VRAM (e.g., RTX 5090 32 GB) | 32B | `qwen2.5-coder:32b` / `qwen2.5:32b` |
| Dedicated GPU with 48 GB+ VRAM | 70B/72B | `llama3.1:70b` / `qwen2.5:72b` |

::: warning About "What Size Can an RTX 5090 Run?"
What matters isn't the GPU model name—it's the **VRAM capacity**.

With 24 GB–32 GB of VRAM on a 5090, 32B-class models are the sweet spot. Running 70B/72B models generally requires 48 GB+ VRAM or CPU hybrid offload (which works, but runs noticeably slower).
:::

Download a model to get started (pick one to verify the end-to-end flow first):

```bash
# Coding-focused (recommended)
ollama pull qwen2.5-coder:7b

# General chat
ollama pull llama3.1:8b

# Lightweight option
ollama pull llama3.2:3b
```

**What you should see**: Progress output ending with `pulling manifest ... success`.

---

### Step 3: Start the Ollama Service

**Why**  
OpenCode communicates with Ollama over its local HTTP endpoint.

Run in your terminal:

```bash
ollama serve
```

**What you should see**: `Listening on 127.0.0.1:11434` (if Ollama is already running as a background system service or desktop app, you can skip starting another instance).

---

<AdInArticle />

### Step 4: Connect Local Ollama in OpenCode (Choose One)

#### Option A: Zero-Config Auto-Discovery on the Default Local Port (Easiest)

If Ollama is running locally at the default address `http://127.0.0.1:11434`, **you don't need to touch any configuration file**.

OpenCode v2.5.1's built-in `OllamaPlugin` handles everything automatically:

1. Polls `/api/tags` every **30 seconds** in the background and fetches each model's metadata via `/api/show`
2. Filters out embedding-only models (such as `nomic-embed`), keeping only chat models with `completion` capability
3. Detects tool-calling support (`tools`), image input (`vision`), and context window size (`*.context_length`) per model
4. Marks `Ollama` enabled immediately (`activation: "enabled"`) so it shows up automatically in `/models`

Jump straight to Step 5 and start chatting!

---

#### Option B: Configure Manually in `opencode.json` (Remote Ollama / Custom Limits / Other Local Servers)

Configure `opencode.json` when you need extra flexibility:

- Ollama runs on a LAN machine, remote server, custom port, or behind a reverse proxy
- You want custom display names, explicit context/output caps (`limit.context` / `limit.output`), or custom capability overrides
- You want to connect any keyless local OpenAI-compatible inference server to OpenCode

::: info ✨ New in v2.4.1: Config-Only Providers Open `/models` Directly Without `/connect`
In older versions, if you hadn't signed in to any cloud provider via `/connect` and only defined a local provider in `opencode.json`, opening `/models` misclassified your setup as "no provider connected" and popped up the free-model onboarding flow.

Starting in **OpenCode v2.4.1**, declaring any provider with non-deprecated models under `providers` in `opencode.json` automatically treats that provider as connected—**no `/connect` required**. The sidebar onboarding card collapses automatically, and `/models` immediately lists and switches your local models.
:::

**Where should you place the config file? (Choose one)**

- Global: `~/.config/opencode/opencode.json` (or `.jsonc`, applies across all projects)
- Project-level: `opencode.json` or `.opencode/opencode.json` in your current project root (applies only to that project; see [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) for precedence rules)

If you're unsure which config directory OpenCode reads, run:

```bash
opencode debug paths
```

**Example 1: Full Local Ollama Configuration (OpenCode v2.5.1 Native Keys, Copy-Paste Ready)**

```json
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "ollama": {
      "name": "Ollama (local)",
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": {
        "baseURL": "http://127.0.0.1:11434/v1"
      },
      "models": {
        "qwen2.5-coder:7b": {
          "name": "Qwen2.5 Coder 7B (local)",
          "limit": {
            "context": 32768,
            "output": 8192
          }
        },
        "llama3.1:8b": {
          "name": "Llama 3.1 8B (local)"
        },
        "llama3.2:3b": {
          "name": "Llama 3.2 3B (local)"
        }
      }
    }
  }
}
```

**Example 2: Minimal Config (Remote / Proxy URL While Keeping Auto-Discovery)**

If Ollama runs on a LAN host or behind a reverse proxy and you only want to override the endpoint (plus an optional Bearer token) without listing every model by hand, define just `settings`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "ollama": {
      "settings": {
        "baseURL": "http://192.168.1.50:11434/v1",
        "apiKey": "{env:OLLAMA_PROXY_TOKEN}"
      }
    }
  }
}
```

`OllamaPlugin` automatically reads `providers.ollama.settings.baseURL` (stripping any trailing `/v1` or `/api` before calling `/api/tags` and `/api/show`) and syncs every chat model from that remote Ollama host into `/models`.

::: details Are Legacy v1 Config Keys (`provider` / `npm` / `options`) Still Supported?
**Fully compatible.** OpenCode v2.5.1's configuration normalizer (`ConfigNormalize`) automatically recognizes and migrates legacy v1 syntax, so existing setups keep working after upgrading with no urgent rewrite needed:

| Legacy v1 Key (Auto-Compatible) | OpenCode v2.5.1 Native Key (Recommended) | Notes |
| --- | --- | --- |
| `provider` | `providers` | Top-level provider map |
| `npm: "@ai-sdk/openai-compatible"` | `package: "@opencode/ai/providers/openai-compatible"` | Built-in native driver path (legacy npm names are rewritten automatically) |
| `options` (including `options.baseURL`) | `settings` (including `settings.baseURL`) | Provider and model runtime settings |
| `models.<id>.modalities` / `tool_call` | `models.<id>.capabilities` | Input/output modalities and tool capabilities |

Note: Use v2.5.1 native keys for new configurations, and **do not define the same provider ID under both `provider` and `providers` in the same file** (when both exist, the normalizer prefers native `providers` and reports a conflict diagnostic).
:::

::: tip Three Easy-to-Miss Details
1. When declaring `models` manually, each key (such as `qwen2.5-coder:7b`) must match the exact model tag you downloaded with `ollama pull`.
2. Adding entries to `opencode.json` only declares or overrides model metadata in OpenCode—it does not download weights. Always pull models with `ollama pull ...` first.
3. The `name` / `limit` / `capabilities` values you write by hand take precedence over auto-discovery: config overrides take effect as the last step in the plugin chain, so even if `OllamaPlugin` subsequently discovers a model with the same name, it will not overwrite them.
:::

**What you should see**: Once you save `opencode.json`, OpenCode watches for file changes and **hot-reloads automatically**—no restart needed. If the UI hasn't updated immediately, enter `/reload` to force a reload.

---

### Step 5: Select a Local Model and Send Your First Message

If OpenCode isn't running yet, open a new terminal and launch it:

```bash
opencode
```

In the input box, type:

```text
/models
```

Pick a model under **Ollama** (or your custom `Ollama (local)` group), then send:

```text
Hello, please introduce yourself
```

**What you should see**: The model streams a reply (loading a local model into VRAM/RAM for the first time takes a few seconds before tokens start appearing). To make a local Ollama model your default, you can also add `"model": "ollama/qwen2.5-coder:7b"` at the top level of `opencode.json`.

<!-- 📹 Demo: From pulling a model to your first conversation -->

---

## Why Use Local Models?

> Local vs. Cloud Models: Picking the right tool for the job matters

### Two Core Strengths of Local Models

**1. Privacy Protection: Data Never Leaves Your Machine**

With local models, every piece of data—file contents, code, and chat history—is processed on your own hardware and never sent to third-party servers.

**Typical Use Cases:**
- Analyzing sensitive Excel files (financial statements, customer lists, payroll)
- Inspecting desktop files and folders containing personal or confidential information
- Organizing personal documents (ID numbers, banking details, medical records)

::: warning ⚠️ Why This Matters
Even when cloud AI vendors promise not to retain your data, that data is still **transmitted to their servers**. In strictly regulated environments (finance, healthcare, government), transmitting sensitive data externally may violate compliance policies.
:::

**2. Project Confidentiality: Code Never Leaves Your Machine**

For confidential projects, running locally guarantees your code and documentation stay strictly inside your machine.

**Typical Use Cases:**
- Developing trade-secret projects (unreleased products, patented algorithms)
- Security engineering (security tooling, cryptography, defensive systems)
- Client projects under strict NDAs prohibiting external code sharing
- Internal enterprise repositories containing proprietary business logic

::: tip 💡 When Local Models Are a Must
If any of the following apply, **strongly prefer local models**:
- ✅ The project is governed by an NDA or strict compliance standards
- ✅ The code involves patented technology or trade secrets
- ✅ The data includes personal privacy details (IDs, bank cards, medical records)
- ✅ The data belongs to clients or partners under confidentiality agreements
- ✅ Company security policy forbids uploading data to external services
:::

### Limitations of Local Models

While local models excel at privacy, they do come with trade-offs:

| Dimension | Local Models | Cloud Models |
| --- | --- | --- |
| **Privacy & Security** | ⭐⭐⭐⭐⭐ Data stays on-device | ⭐⭐ Data leaves your machine |
| **Model Capability** | ⭐⭐⭐ More limited | ⭐⭐⭐⭐⭐ Much stronger |
| **Response Speed** | ⭐⭐ Depends on your hardware | ⭐⭐⭐⭐⭐ Faster |
| **Usage Cost** | ⭐⭐⭐⭐⭐ Free (hardware required) | ⭐⭐ Paid per token or plan |
| **Network Requirement** | ⭐⭐⭐⭐⭐ Works offline | ⭐ Requires internet |

::: tip 💡 Recommended Strategy
**For most users:**
- Sensitive data and confidential projects → Local models
- Everyday development and non-sensitive tasks → Cloud models (higher capability)

**Hybrid approach:**
1. Use a local model for sensitive sections first
2. Switch to a cloud model for non-sensitive work when higher reasoning quality helps
:::

---

## Checklist ✅

- [ ] `ollama --version` outputs a version number
- [ ] `ollama serve` is listening on `127.0.0.1:11434` (or your configured remote host)
- [ ] Without running `/connect`, entering `/models` in OpenCode lists `Ollama` and your local models
- [ ] Sending a message returns a reply

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| Only **Ollama Cloud** appears in `/connect` | `/connect` is for external integrations requiring API keys or OAuth, and Ollama Cloud is Ollama's hosted cloud service | Local Ollama does not need `/connect`; make sure `ollama serve` is running (or configure `opencode.json` per Step 4) and go straight to `/models` |
| A newly pulled model via `ollama pull` isn't in `/models` yet | Still within the 30-second polling interval, or it's an embedding-only model without `completion` capability | Wait a moment or run `/reload`; verify the model is a chat/coding model (embedding models like `nomic-embed` are filtered out automatically) |
| Edited `opencode.json`, but `/models` didn't update | Invalid JSON syntax, file saved in the wrong directory, or conflict between legacy `provider` and native `providers` keys | Run `opencode debug paths` to verify the config path, validate your JSON without mixing legacy and native keys, then run `/reload` |
| `connection refused` | The Ollama service isn't running, or the configured host/port doesn't match | Start `ollama serve` and verify that `settings.baseURL` matches the actual listening address |
| Very slow downloads | Network congestion or slow registry mirror | Retry later or start with a smaller model (3B/7B) |
| System freezes or out-of-memory errors | Model is too large or context window is set too high | Step down a size tier (e.g., 14B → 7B/8B; 32B → 14B), or lower `models.<id>.limit.context` (see [5.20 Context Compaction](/en/5-advanced/20-compaction)) |
| Very slow replies | Running on CPU, spilling out of VRAM via offload, or cold-loading the model for the first time | Close GPU-heavy apps, try a smaller model, and note that initial cold loads are normally slower |
| Port already in use | Another `ollama serve` process or the Ollama desktop app is already running in the background | Don't start a duplicate instance; keep a single background service running |

::: warning Ollama Notes
1. Ensure the Ollama service is running (either as a background service or via `ollama serve`) before calling local models
2. Smaller local models trail flagship cloud models on complex tool calling and multi-file refactoring—switch models based on task complexity
3. Increased heat and fan speed during local inference are completely normal
:::

---

## Lesson Summary

You learned how to:

1. Understand the core value of local models: **privacy protection and project confidentiality**
2. Install Ollama and download a local model suited to your hardware
3. Connect local Ollama with zero-config auto-discovery, or configure remote/custom models using **v2.5.1 native configuration keys** (`providers` / `package` / `settings`)
4. Leverage **v2.4.1+** config-only provider recognition (direct `/models` access without `/connect`) and automatic configuration hot-reload

---

## Next Lesson Preview

> You've completed the local model path. Up next is the final lesson of Stage 1: auto-updates.

::: tip Quick Preview
OpenCode updates automatically by default, so you rarely need to manage upgrades manually. Want the details? → [1.5 Auto-Update](/en/1-start/05-update) (or return to [1.4 Model Connection Overview](/en/1-start/04-connect) to compare other providers)
:::

::: tip Need Help?
Local models loading slowly? [Join the community](/en/community) and connect with 2,000+ fellow learners for real-time Q&A.
:::

---

## Appendix: Source Code References

<details>
<summary><strong>Click to expand source locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| Built-in `OllamaPlugin` (default `http://127.0.0.1:11434`, `/api/tags` + `/api/show` capability and context auto-probing) | [`packages/core/src/plugin/provider/ollama.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/ollama.ts#L44-L92) | 44-92 |
| Local provider discovery engine (30s polling, `config.updated` hot-reload, and `activation: "enabled"`) plus `foldSettings()`, which reads `providers.<id>.settings` | [`packages/core/src/plugin/provider/local.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/local.ts#L30-L194) / [`#L230-L253`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/local.ts#L230-L253) / [`configured.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/configured.ts#L14-L18) | 30-194, 230-253, 14-18 |
| Built-in `@opencode/ai/providers/openai-compatible` driver and `activation === "enabled"` keyless availability check | [`packages/core/src/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/provider.ts#L143) / [`#L498-L520`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/provider.ts#L498-L520) | 143, 498-520 |
| `Model.Service` building the `/models` list from available provider snapshots | [`packages/core/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model.ts#L148-L150) / [`#L244-L307`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model.ts#L244-L307) | 148-150, 244-307 |
| `ConfigProviderPlugin` merging `providers` from `opencode.json` and setting `activation = "enabled"` | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/provider.ts#L68-L158) / [`#L195-L221`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/provider.ts#L195-L221) | 68-158, 195-221 |
| Order in which config overrides take effect: `ProviderPlugins` (including `OllamaPlugin`) sit in the `pre` group and `ConfigProviderPlugin` is placed late in the `post` group, so hand-written `name` / `limit` / `capabilities` are never overwritten by auto-discovery results | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/internal.ts#L230) / [`#L284`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/internal.ts#L284) / [`packages/core/src/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider.ts#L37-L70) / [`config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/provider.ts#L113-L156) | 230, 284, 37-70, 113-156 |
| v2.4.1 config-only providers treated as connected without `/connect` (the TUI check is aligned with the desktop app's `anyConnection`, and the sidebar onboarding card collapses on that basis) | [`packages/tui/src/util/connected-provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/util/connected-provider.ts#L5-L15) / [`use-connected.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/use-connected.tsx#L6-L16) / [`dialog-model.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-model.tsx#L63-L70) / [`sidebar/footer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/sidebar/footer.tsx#L15-L23) / [`providers.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/providers/catalog/providers.ts#L91-L101) | 5-15, 6-16, 63-70, 15-23, 91-101 |
| v2.5.1 native config schema (`$schema`, `providers`, `package`, `settings`, `models`, `limit`) and the `provider/model` syntax of the top-level `model` key | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L27-L36) / [`#L120`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L120) / [`provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L54-L126) / [`model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/model.ts#L18-L30) | 27-36, 120, 54-126, 18-30 |
| Automatic compatibility migration for legacy v1 keys (`provider` / `npm` / `options` / `modalities`), plus the conflict rules of `mergeMaps` (the native value wins for a duplicate key and a `conflict` diagnostic is emitted) | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L181-L190) / [`#L613-L641`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L613-L641) / [`#L819-L831`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L819-L831) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L120-L265) / [`aisdk-native.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/aisdk-native.ts#L117-L138) | 181-190, 613-641, 819-831, 120-265, 117-138 |
| Config file discovery paths, the `opencode debug paths` command, `{env:VAR}` variable substitution, and the `/reload` slash command | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/discovery.ts#L13-L186) / [`paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) / [`variable.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/variable.ts#L27-L29) / [`app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1133) | 13-186, 8-23, 27-29, 1133 |

**Key Constants & Functions**:
- `OllamaPlugin` (ID: `opencode.provider.ollama`): default probe address `http://127.0.0.1:11434`, automatically strips trailing `/v1` or `/api`, polls every `30 seconds`
- `hasConnectedProvider()`: since v2.4.1, expanded from "integrations only" to "or a listed Provider other than `opencode` that has non-deprecated models (for example, one declared only in config)", aligned with the desktop app's `anyConnection()` check
- `ConfigNormalize.normalize()` / `ConfigMigrateV1.migrateProvider()` / `AISDKNative.rewrite()`: automatic compatibility pipeline from v1 keys and driver names to v2.5.1 native syntax

**Version attribution (verified by diffing adjacent tags)**: the `/connect`-free connected check landed in v2.4.1. `git diff v2.4.0 v2.4.1` shows that `hasConnectedProvider` gained the model-dimension check in this release and that `use-connected.tsx` was updated in step to pass in `{ integrations, providers, models }`; the desktop app's `anyConnection()` already carried the same logic in v2.4.0.

</details>
