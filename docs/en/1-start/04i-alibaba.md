---
title: "Connect Qwen (Alibaba Cloud) to OpenCode: Pay-As-You-Go, Coding Plan & Token Plan"
subtitle: "All 6 built-in Alibaba providers, env vars, and Qwen 4 models in v2.6.7"
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.4i"
duration: "10 minutes"
practice: "5 minutes"
level: "Beginner"
description: "Configure Alibaba Cloud Bailian (DashScope), Alibaba Coding Plan, and Alibaba Token Plan in OpenCode v2: pick the right region provider ID, set env vars, and run qwen4-max or qwen3.7-plus."
tags:
  - "Model"
  - "Qwen"
  - "Alibaba Cloud"
  - "DashScope"
  - "Coding Plan"
prerequisite:
  - "1.2 Installation"
---

# Connect Qwen (Alibaba Cloud Bailian / Coding Plan / Token Plan)

> 💡 **TL;DR**: OpenCode `v2.6.7` ships with **6 built-in Alibaba providers across 3 billing tiers** (International and Mainland China pairs), supporting full pay-as-you-go Bailian/DashScope (`qwen4-max`, `qwen4-35b-a3b`, plus hosted DeepSeek/GLM/Kimi/MiniMax), **Alibaba Coding Plan**, and **Alibaba Token Plan**.

---

## What You'll Learn

- Pick the exact right Alibaba Provider ID and environment variable across Pay-As-You-Go, Coding Plan, and Token Plan
- Avoid China (`*-cn`) vs. International region mismatches
- Choose and verify top coding models (`qwen4-max`, `qwen4-35b-a3b`, `qwen3.7-plus`)

---

## Choose the Right Provider First (3 Tiers × 2 Regions)

The #1 mistake with Alibaba Cloud in OpenCode is pasting a Coding Plan or Token Plan key into the standard `alibaba` provider (causing auth errors or unexpected metered charges). Match your tier against the `v2.6.7` catalog:

| Billing Tier | International Provider ID | Mainland China Provider ID | Environment Variable | Models | Best For |
| --- | --- | --- | --- | ---: | --- |
| **Pay-As-You-Go (DashScope)** | `alibaba` | `alibaba-cn` | `DASHSCOPE_API_KEY` | 104 / 112 | Full catalog including `qwen4-max`, `qwen4-35b-a3b`, and Bailian-hosted DeepSeek / GLM / Kimi / MiniMax |
| **Alibaba Coding Plan** | `alibaba-coding-plan` | `alibaba-coding-plan-cn` | `ALIBABA_CODING_PLAN_API_KEY` | 6 | Predictable monthly coding subscription |
| **Alibaba Token Plan** | `alibaba-token-plan` | `alibaba-token-plan-cn` | `ALIBABA_TOKEN_PLAN_API_KEY` | 36 | Token bundle covering 36 flagship models (`qwen4-max`, `qwen3.8-max`, `deepseek-v4.1-flash`, `glm-5.4`) |

::: warning ⚠️ Keys and Regions Are Not Interchangeable
- Standard DashScope keys belong only to `alibaba` / `alibaba-cn` (`DASHSCOPE_API_KEY`)
- Coding Plan keys belong only to `alibaba-coding-plan` / `alibaba-coding-plan-cn` (`ALIBABA_CODING_PLAN_API_KEY`)
- Token Plan keys belong only to `alibaba-token-plan` / `alibaba-token-plan-cn` (`ALIBABA_TOKEN_PLAN_API_KEY`)

International accounts use `dashscope-intl.aliyuncs.com` (no `-cn` suffix); Mainland China accounts must pick the `*-cn` providers (`dashscope.aliyuncs.com`).
:::

---

## 🎒 Prerequisites

- [ ] Completed [1.2 Installation](/en/1-start/02-install) (`opencode` runs in your terminal)
- [ ] An Alibaba Cloud account with Model Studio / Bailian enabled

---

## Follow Along: Connect in 5 Minutes

### Step 1: Create Your API Key in Alibaba Cloud Model Studio

1. Open the console:
   - **International**: https://bailian.console.alibabacloud.com
   - **Mainland China**: https://bailian.console.aliyun.com
2. Activate Model Studio (DashScope) or open your Coding Plan / Token Plan key page.
3. Create a new API key and **copy it immediately** (shown only once; never commit it to Git).

<AdInArticle />

### Step 2: Connect via `/connect`

Start OpenCode:

```bash
opencode
```

Run `/connect` and choose the provider matching your plan and region:

- **Pay-as-you-go**: `Alibaba` (`alibaba`) or `Alibaba (China)` (`alibaba-cn`)
- **Coding Plan**: `Alibaba Coding Plan` (`alibaba-coding-plan`) or `Alibaba Coding Plan (China)` (`alibaba-coding-plan-cn`)
- **Token Plan**: `Alibaba Token Plan` (`alibaba-token-plan`) or `Alibaba Token Plan (China)` (`alibaba-token-plan-cn`)

Paste your API key and press Enter.

---

### Step 3: Pick a Coding Model & Verify (`v2.6.7` Catalog)

Run `/models` and choose a model from your active provider:

#### 1. Pay-As-You-Go (`alibaba` / `alibaba-cn`) & Token Plan (`alibaba-token-plan*`)

| Use Case | Recommended Model ID | Context / Max Output | Highlights |
| --- | --- | --- | --- |
| Complex architecture & coding | `qwen4-max` | 1M / 262K | Flagship Qwen model with `none`/`low`/`high`/`xhigh` reasoning effort |
| Fast daily development | `qwen4-35b-a3b` (metered) / `qwen3.8-flash` | 1M / 262K (131K) | Fast responses with adjustable thinking budget |
| Multi-vendor via one key | `deepseek-v4.1-flash`, `glm-5.4`, `kimi-k3.1-pro`, `MiniMax/MiniMax-M4` | 1M / 131K–1M | Switch across top Chinese models under a single Bailian account |

#### 2. Coding Plan (`alibaba-coding-plan*`) Included Models

All 6 models support tool calling and reasoning:
- `qwen3.7-plus` (1M / 131K — top default pick)
- `qwen3.6-plus`, `qwen3.5-plus` (1M / 65K)
- `MiniMax-M2.5`, `glm-5`, `kimi-k2.5`

Verify with a quick real-project prompt:

```text
Inspect the files in the current directory and summarize what this project does in 3 sentences.
```

---

## Environment Variables & `opencode.json` Configuration

### Environment Variables (CI / Scripts)

```bash
# Pay-as-you-go (alibaba / alibaba-cn)
export DASHSCOPE_API_KEY="sk-xxx"

# Coding Plan (alibaba-coding-plan / alibaba-coding-plan-cn)
export ALIBABA_CODING_PLAN_API_KEY="sk-sp-xxx"

# Token Plan (alibaba-token-plan / alibaba-token-plan-cn)
export ALIBABA_TOKEN_PLAN_API_KEY="sk-xxx"
```

### Pin a Default Model or Custom `baseURL` in `opencode.json`

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "model": "alibaba/qwen4-max",
  "providers": {
    "alibaba": {
      "settings": {
        "baseURL": "https://dashscope-intl.aliyuncs.com/compatible-mode/v1"
      }
    }
  }
}
```

---

## Checkpoint ✅

- [ ] Selected the provider ID matching both your billing tier and region
- [ ] Confirmed Qwen models appear in `/models`
- [ ] Verified a tool-calling response in your project directory

---

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `API key invalid` or metered balance dropping on Coding Plan | Coding Plan key pasted into standard `alibaba` / `alibaba-cn` | Reconnect under `Alibaba Coding Plan` (`alibaba-coding-plan*`) |
| Connection timeout or auth rejection | Mainland vs. International region mismatch | Use `*-cn` for Mainland China accounts and non-`-cn` for International accounts |
| Missing `qwen4-max` or Coding Plan / Token Plan entries | Outdated OpenCode version | Run `opencode upgrade` (and `opencode reload` if already running) |
| Model cannot call tools | Selected a media/OCR-only model (`wan3.0-video`, `qwen-image-2.0`, `qwen-vl-ocr`) | Pick a tool-capable chat model such as `qwen4-max`, `qwen4-35b-a3b`, or `qwen3.7-plus` |

---

## Next Steps

- Compare real task costs across providers in [1.4k Model Cost Comparison](./04k-model-comparison)
- Return to [1.4 Connect Models Overview](./04-connect) or continue to [2.1 Interface & Basic Operations](../2-daily/01-interface)

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations (OpenCode v2.6.7)</strong></summary>

> Baseline version: OpenCode `v2.6.7`

| Feature | File Path | Notes |
| --- | --- | --- |
| All 6 built-in Alibaba providers, env vars & bundled model catalog | [`packages/core/src/models-dev/snapshot.txt`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/models-dev/snapshot.txt) | Covers `alibaba` / `alibaba-cn` (`DASHSCOPE_API_KEY`), `alibaba-coding-plan` / `alibaba-coding-plan-cn` (`ALIBABA_CODING_PLAN_API_KEY`), and `alibaba-token-plan` / `alibaba-token-plan-cn` (`ALIBABA_TOKEN_PLAN_API_KEY`) |

</details>
