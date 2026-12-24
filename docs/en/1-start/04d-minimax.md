---
title: "Connect MiniMax M Plan or its metered API to OpenCode"
subtitle: "Find MiniMax M4 and M3.1 Flash under Token Plan"
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.4d"
duration: "10 min"
practice: "5 min"
level: "Beginner"
description: "Choose the MiniMax provider for your account region and billing method. Connect M Plan to OpenCode, verify M4 and M3.1 Flash model IDs and check usage."
tags:
  - Model
  - MiniMax
  - M Plan
  - Token Plan
  - API Key
prerequisite:
  - "1.2 Installation"
---

# Connect MiniMax M Plan or its metered API to OpenCode

[MiniMax’s mainland subscription guide](https://platform.minimax.cn/docs/m-plan/intro) calls the subscription **M Plan**. The [OpenCode v2.6.6 catalog](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/models-dev/snapshot.txt) lists the mainland subscription as **MiniMax Token Plan (minimax.cn)**. Search for `MiniMax` to see the available providers.

::: tip 💡 Signing up for MiniMax M Plan (Mainland China)?
- **Daily coding subscription**: Check current tiers and checkout pricing via the [MiniMax M Plan signup link (community referral)](https://platform.minimaxi.com/subscribe/token-plan?code=2OOzWR9jAE&source=link), then select `MiniMax Token Plan (minimax.cn)` in `/connect` for `MiniMax-M4` / `MiniMax-M3.1-Flash`.
- **Light metered use**: [Compare DeepSeek, MiniMax, and Zhipu metered rates](./04k-model-comparison) first, then follow Step 1 below.
:::

## Step 1. Match your region and billing method

| Account and billing | Display name in OpenCode | Provider ID |
| --- | --- | --- |
| Mainland China subscription | MiniMax Token Plan (minimax.cn) | `minimax-cn-coding-plan` |
| Mainland China metered API | MiniMax (minimax.cn) | `minimax-cn` |
| International subscription | MiniMax Token Plan (minimax.io) | `minimax-coding-plan` |
| International metered API | MiniMax (minimax.io) | `minimax` |

- **Existing mainland subscription.** Get the API key for third-party tools from the [M Plan console](https://platform.minimax.cn/console/plan). Check your weekly quota and whether a five-hour limit applies to your tier and model.
- **Metered use.** Create a standard API key on the developer platform. Review [mainland API prices](https://platform.minimax.cn/docs/pricing/overview) and check the cost of a small task before deciding on a subscription.
- **Considering a mainland subscription?** You can use the [tutorial’s referral link](https://platform.minimaxi.com/subscribe/token-plan?code=2OOzWR9jAE&source=link). This link uses the previous domain. Check the provider’s checkout page for eligibility, pricing and any discounts.

<details>
<summary>Earlier Token Plan console</summary>

The screenshot shows the key area in the previous interface. Menu names and locations may have changed.

<img src="/images/1-start/minimax-token-plan.webp" alt="API key area in the earlier MiniMax Token Plan console" width="1600" height="1055" decoding="async" loading="lazy" />

</details>

## Step 2. Connect MiniMax

After [installation](./02-install), run `opencode`, enter `/connect` and select the matching provider. Paste the API key only into the credential prompt.

Alternatively, sign in from your system terminal. The following example uses the mainland subscription. For other accounts, substitute the provider ID from the table.

```bash
opencode auth login minimax-cn-coding-plan
```

Once connected, list your available models in the terminal.

```bash
opencode models
```

## Step 3. Select a model and check usage

Back in OpenCode, enter `/models`. Here are two chat models listed for the mainland subscription in `v2.6.6`.

| Full model ID | Example task |
| --- | --- |
| `minimax-cn-coding-plan/MiniMax-M3.1-Flash` | Explain an error and verify the suggested fix |
| `minimax-cn-coding-plan/MiniMax-M4` | Revise a function and check edge cases |

If your old configuration still selects `MiniMax-M2.7`, copy a current ID from your local catalog, keeping the capitalization. The mainland metered provider uses the prefix `minimax-cn/`.

Note your remaining quota or balance in the console. Send the short prompt below. This call consumes credit or quota.

```text
Convert 90 minutes to hours. Output only the number.
```

Expect `1.5`. Allow time for the console to update and check which balance changed.

## Troubleshooting

| Symptom | Suggested action |
| --- | --- |
| M Plan is missing | Search for `MiniMax` in `/connect` or sign in using the provider ID. Older catalogs may have different names. |
| The model is unavailable after sign-in | Verify the region that issued your key, your plan permissions and the model ID. Check for a stale M2.7 configuration. |
| Quota exceeded | Check the weekly and short-term limits, reset times and any extra billing options. |
| Metered charges despite a subscription | Check the model prefix and key type. Check whether other jobs are using the metered API. |

When asking for help, share only your OpenCode version, model ID and a sanitized error summary. Omit API keys, configuration files and console screenshots.

## Next steps

[Compare model costs](./04k-model-comparison) or [change your default model](./04-connect). See the OpenCode source for [sign-in](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/cli/src/commands/handlers/auth/login.ts#L43-L79) and [model listing](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/cli/src/commands/handlers/models.ts#L18-L23).
