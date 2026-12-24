---
title: "Free Models & OpenCode Go: Zero-Config Quick Start"
subtitle: "No login required, ready out of the box"
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.4a"
duration: "8 min"
practice: "3 min"
level: "Beginner"
description: "Learn to use OpenCode v2 built-in free models with zero signup or API key, and upgrade seamlessly to OpenCode Go or OpenCode Zen via /connect."
tags:
  - "Model"
  - "Free"
  - "OpenCode Go"
  - "OpenCode Zen"
prerequisite:
  - "1.2 Installation"
---

# Free Models & OpenCode Go

> Best for: Getting your **first OpenCode conversation running at zero cost with zero configuration**, before deciding whether to upgrade to OpenCode Go or connect another provider.

::: tip ⚡ Start in 10 Seconds (No Sign-Up, No API Key)
1. Open your terminal inside any project directory and run `opencode`
2. Run `/models` and pick any model marked `Free` (recommended defaults: `opencode/big-pickle` or `opencode/deepseek-v4.1-flash-free`)
3. Send your first prompt right away. **When you hit free limits or work on larger projects**, compare and switch in one step: [DeepSeek / Zhipu / MiniMax Cost Comparison](./04k-model-comparison) · [Zhipu GLM Coding Plan](./04c-zhipu) · [MiniMax M Plan](./04d-minimax) · [DeepSeek Pay-As-You-Go](./04b-deepseek)
:::

Even without registering an account or entering an API key, OpenCode automatically enables its built-in free model channel right after installation (the `opencode` provider automatically loads `$0` free models in anonymous `public` mode), so you can start chatting immediately.

---

## Which free models are available now?

Open `/models` to check current availability and limits. The table shows examples from `v2.5.1`. The free pool can change. Before paying, [compare three providers with the same task](./04k-model-comparison).

When you are not logged in, OpenCode automatically hides paid models, displays only free chat models, and pins reliable default free models to the top so newly added models do not disrupt your out-of-the-box experience:

| Model ID | Display Name | Context / Max Output | Highlights |
| --- | --- | --- | --- |
| `opencode/big-pickle` | Big Pickle | 200K / 32K | Top default pick; reasoning-capable and reliable out of the box |
| `opencode/deepseek-v4.1-flash-free` | DeepSeek V4.1 Flash Free | 200K / 32K | Top default pick; reasoning-capable with fast Chinese and coding responses |
| `opencode/mimo-v2.6-flash-free` | MiMo-V2.6-Flash Free | 200K / 32K | Reasoning-capable, lightweight, and fast |
| `opencode/hy4-flash-free` | Hy4 flash Free | 1M / 64K | Reasoning-capable with an ultra-long context window |
| `opencode/nemotron-3.5-super-vl-free` | Nemotron 3.5 Super VL Free | 1M / 128K | Reasoning-capable, long context, and multimodal |
| `opencode/nemotron-3.5-lightning-free` | Nemotron 3.5 Lightning Free | 262K / 262K | Reasoning-capable with a high max output limit |
| `opencode/flint-40b-free` | Flint 40B Free | 262K / 64K | Reasoning-capable, nimble, and practical |

OpenCode also periodically rotates limited-time preview and test models (such as `*-alpha-free`, `subq-savant-1.4-free`, and similar releases).

::: warning Changes to Legacy Free Models
If you followed older tutorials, these early free models have been **deprecated or moved to paid tiers** in OpenCode v2.5.1 and are no longer recommended by default in `/models`:

- `glm-4.7-free`, `glm-5-free`, `minimax-m2.1-free`, `minimax-m2.5-free`, `kimi-k2.5-free`: marked as `deprecated` (retired)
- `minimax-m2.7-free`: retired (`minimax-m2.7` is a paid model)
- `gpt-5-nano`: no longer free (moved to pay-as-you-go billing)

The free model pool updates continuously—always treat the live `/models` list in your terminal as the source of truth.
:::

::: tip Free Usage Quotas
Built-in free models carry daily and IP-level usage limits, making them ideal for getting started and light daily use. If your team or enterprise environment needs to disable built-in free models, set the environment variable `OPENCODE_DISABLE_FREE_MODELS=true`.
:::

---

## Follow Along: Start a Free Conversation in 3 Steps

### Step 1: Launch OpenCode

Navigate to any project directory in your terminal and start OpenCode:

```bash
opencode
```

On first launch—when no paid provider is connected—OpenCode activates free models automatically with zero configuration.

> If you are on a restricted network and see loading timeouts, complete [1.3 Network Configuration](/en/1-start/03-network) first.

---

<AdInArticle />

### Step 2: Select a Free Model

Type the following command in the input box:

```text
/models
```

Pick any model from the free list. Great starting points for beginners:

- `opencode/deepseek-v4.1-flash-free` (smooth for both coding and Chinese/English conversations)
- `opencode/big-pickle` (official top default pick)

::: tip How to Spot Free Models Quickly
In the `/models` picker, free models typically carry a `-free` suffix or display `Free` in the pricing column.
:::

---

### Step 3: Send Your First Message

```text
Hello, please briefly introduce yourself
```

**What you should see**: The AI streams its reply directly in your terminal. With that, you've completed the full "Install → Select Model → Chat" workflow.

---

## Checkpoint ✅

- [ ] Running `/models` shows built-in free models labeled `Free`
- [ ] Selecting `opencode/deepseek-v4.1-flash-free` or `opencode/big-pickle` and sending a message returns a normal reply

---

## What If You Hit the Free Limit? OpenCode Go & OpenCode Zen

When your daily free allowance runs out, OpenCode displays the reset time and guides you to upgrade or switch models via `/connect`. Depending on your billing preference and network environment, there are three main upgrade paths:

### Path 1: OpenCode Go (Best-Value Official Subscription)

[OpenCode Go](https://opencode.ai/go) is OpenCode's low-cost official subscription ($10/month) that bundles leading open-weights and cost-effective coding models into a fixed monthly allowance—covering `glm-5.4`, `glm-5.3`, `minimax-m4`, `minimax-m3.1-flash`, `deepseek-v4-pro`, `deepseek-v4.1-flash`, `kimi-k3.1-pro`, `qwen4-max`, `qwen3.8-flash`, and more.

**Connection flow (unified entry in v2.5.1)**:

1. Type `/connect` inside OpenCode (or run `opencode auth login` in your terminal)
2. Select **OpenCode** (OpenCode Go automatically reuses your OpenCode account connection—no separate Go setup is needed)
3. Select **OpenCode account** and follow the browser prompts to complete Device Flow OAuth; if you use a service account key, choose **API key (service account)** instead

::: tip Priority Display After Connecting
Once connected via `/connect`, if your account has an active OpenCode Go subscription, OpenCode **automatically pins the OpenCode Go group to the very top of the `/models` picker** (ahead of OpenCode pay-as-you-go and other providers) so you can select subscription models immediately. Run `/usage` at any time to check your remaining OpenCode Go allowance.
:::

### Path 2: OpenCode Zen / OpenCode Console (Pay-as-You-Go Flagship Models)

If you also want pay-as-you-go access to proprietary flagship models such as Claude, GPT, and Gemini, add credits on [OpenCode Zen](https://opencode.ai/zen). It connects through the exact same `/connect` → **OpenCode** flow with no extra configuration, and lets you track budgets and reset windows uniformly via `/usage`.

### Path 3: Direct Regional Providers (Direct Access & Local Billing)

If you develop in mainland China and prefer not to set up international cards or proxies, you can switch directly to official regional APIs or subscription plans once you've tried the free tier:

- [1.4d Connect MiniMax](/en/1-start/04d-minimax) (strong coding capabilities and high value)
- [1.4c Connect Zhipu GLM](/en/1-start/04c-zhipu) (reliable direct connection)
- [1.4b Connect DeepSeek](/en/1-start/04b-deepseek) (ultra-low pay-as-you-go pricing)
- [1.4i Connect Qwen (Alibaba Cloud)](/en/1-start/04i-alibaba) (Alibaba Cloud ecosystem)

---

## Common Issues

| Symptom | Cause | Solution |
| --- | --- | --- |
| No free models appear in `/models` | Network issue, outdated version, or free models disabled via env var | Check your network (configure [1.3 Network Configuration](/en/1-start/03-network) if needed), run `opencode upgrade`, and confirm `OPENCODE_DISABLE_FREE_MODELS=true` is not set |
| `Free usage limit reached` message | Hit the daily free usage cap | Wait for the displayed reset time, switch to another model, or run `/connect` to link OpenCode Go or another provider |
| No separate `OpenCode Go` option in `/connect` | In OpenCode v2.5.1, Go mounts through the unified `OpenCode` account login | Select **OpenCode** in `/connect` and sign in; once authenticated, `/models` automatically prioritizes OpenCode Go |
| Free models respond slowly | High peak load on the shared free pool | Switch to a lighter model like `deepseek-v4.1-flash-free`, or connect your own account / direct regional provider |

---

## Next Steps

- Return to [1.4 Connect Models Overview](/en/1-start/04-connect) to choose your primary model path
- Or jump straight to [2.1 Interface & Basic Operations](/en/2-daily/01-interface) to start learning daily workflows

---

## Appendix: Source Code References

<details>
<summary><strong>Click to expand source locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| Automatic built-in free models & paid model filtering when logged out | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/opencode.ts#L478-L504) | 478-504 |
| OpenCode account Device Flow OAuth and API key authentication methods | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/opencode.ts#L104-L181) | 104-181 |
| Logged-out preferred free model ordering (`PREFERRED_FREE`) & `OPENCODE_DISABLE_FREE_MODELS` | [`packages/core/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model.ts#L275-L279) / [`#L400-L415`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model.ts#L400-L415) | 275-279, 400-415 |
| TUI `/models` prioritizing OpenCode Go after login | [`packages/tui/src/component/model-options.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/model-options.tsx#L17-L36) | 17-36 |
| App provider & model group ordering (OpenCode Go pinned first) | [`packages/app/src/providers/catalog/order.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/providers/catalog/order.ts#L1-L14) | 1-14 |
| `/connect` & `opencode auth login` unified OpenCode login mounting Go | [`packages/tui/src/component/dialog-integration.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-integration.tsx#L71-L81) | 71-81 |
| OpenCode Go upsell prompt & free usage limit notice | [`packages/tui/src/component/dialog-go-upsell.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-go-upsell.tsx#L155-L175) | 155-175 |

**Key Constants & Environment Variables**:
- `OPENCODE_DISABLE_FREE_MODELS`: disables free models under `opencode` / `opencode-go` when set to `true` or `1`
- `OPENCODE_API_KEY`: service account environment variable for OpenCode Console / Zen
- `PREFERRED_FREE`: preferred free model ordering when logged out (prioritizes `big-pickle` and `deepseek-v4.1-flash-free`)

</details>
