---
title: "Connect Zhipu GLM Coding Plan or its metered API to OpenCode"
subtitle: "Check the provider, model and quota"
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.4c"
duration: "10 min"
practice: "5 min"
level: "Beginner"
description: "Connect GLM-5.4 or GLM-5.3-Flash to OpenCode using Zhipu AI Coding Plan or a metered API key. Check model IDs, quotas and billing."
tags:
  - Model
  - Zhipu
  - GLM Coding Plan
  - API Key
prerequisite:
  - "1.2 Installation"
---

# Connect Zhipu GLM Coding Plan or its metered API to OpenCode

If you have a coding subscription, look for **Zhipu AI Coding Plan** in `/connect`. For occasional metered use, [compare API costs](./04k-model-comparison) and choose **Zhipu AI**.

::: tip 💡 Signing up for Zhipu GLM Coding Plan?
- **Daily coding subscription**: Check current tiers and checkout pricing via the [Zhipu GLM Coding Plan signup link (community referral)](https://www.bigmodel.cn/glm-coding?ic=PNSI6JU6FP), then choose `Zhipu AI Coding Plan` in `/connect` for `glm-5.4` / `glm-5.3-flash`.
- **Light metered use**: [Compare DeepSeek, MiniMax, and Zhipu metered rates](./04k-model-comparison) first, then follow Step 1 below.
:::

## Step 1. Check where your key was issued

This guide covers Zhipu’s mainland China platform. The international Z.AI platform has separate providers. The examples come from the [OpenCode v2.6.6 model catalog](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/models-dev/snapshot.txt).

| Service | Provider | Example full model ID |
| --- | --- | --- |
| GLM Coding Plan | `Zhipu AI Coding Plan` | `zhipuai-coding-plan/glm-5.4` |
| Metered API | `Zhipu AI` | `zhipuai/glm-5.3-flash` |

- **Existing subscribers.** Follow [Zhipu’s OpenCode setup guide](https://docs.bigmodel.cn/cn/coding-plan/tool/opencode). Individual users create a key under 个人编程套餐 → 套餐概览. Team members use 团队编程套餐 → 我的套餐.
- **Choosing a subscription.** Read the [plan limits](https://docs.bigmodel.cn/cn/coding-plan/overview). Individual plans have both five-hour and weekly credit limits. Consumption depends on the model, time of day and cache hits. Confirm the final price at checkout.
- **Metered API.** Create a standard key on the [Zhipu platform](https://open.bigmodel.cn) and check your balance and the [metered rates](https://docs.bigmodel.cn/cn/guide/start/pricing).

## Step 2. Connect the provider

After [installation](./02-install), run `opencode` in a terminal. Enter `/connect` and select the matching provider from the table. Paste the API key only into the credential prompt.

Alternatively, sign in to the coding plan from your terminal. Skip this command if you used `/connect`.

```bash
opencode auth login zhipuai-coding-plan
```

For metered use, replace the ID at the end with `zhipuai`. Once connected, list the available models in a terminal.

```bash
opencode models
```

## Step 3. Pick a model and verify usage

In OpenCode, enter `/models` and select a model under your provider. The `v2.6.6` plan catalog includes `glm-5.4`, `glm-5.3` and `glm-5.3-flash`. Older guides may mention `glm-5`, a different model. Check your local list and account permissions.

Note your current usage in the provider console, then send a short message. This call consumes quota or credit.

```text
Reply only with the result of 17 plus 25.
```

After you receive `42`, check the console again. Subscribers should check credits, and metered users should check billing details. Allow time for the usage record to appear before drawing conclusions.

## Troubleshooting

| Symptom | First check |
| --- | --- |
| Your account balance drops despite a subscription | Look for the `zhipuai-coding-plan/` prefix. With a custom configuration, verify the coding endpoint against the official setup guide. |
| `API key invalid` | Check whether the key came from an individual plan, a team plan or the standard platform. Sign in again under the matching provider. |
| A GLM model is missing | Check `opencode --version` and `opencode models`, then verify plan permissions. |
| Rate limits with credits remaining | Check both five-hour and weekly limits and the provider’s error details. |

When asking for help, share the version, model ID and a sanitized error. Omit API keys, headers and full configuration files.

<details>
<summary>Legacy GLM-5 study notes</summary>

The illustration shows an earlier interface. Check the current platform for models and prices.

<img src="/images/1-start/zhipu-notes.mini.webp" alt="Legacy GLM-5 setup notes" data-zoom-src="/images/1-start/zhipu-notes.webp" width="1200" height="669" decoding="async" loading="lazy" />

</details>

## Next steps

[Compare model costs](./04k-model-comparison) or [set your default model](./04-connect). For the CLI implementation, see [sign-in](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/cli/src/commands/handlers/auth/login.ts#L43-L79) and [model listing](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/cli/src/commands/handlers/models.ts#L18-L23).
