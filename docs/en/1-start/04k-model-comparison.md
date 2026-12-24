---
title: "DeepSeek, MiniMax or Zhipu GLM? Compare OpenCode model costs"
subtitle: "Choose between free models, metered APIs and coding subscriptions"
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.4k"
duration: "10 min"
practice: "5 min"
level: "Beginner"
description: "Compare mainland China API prices for DeepSeek Flash, V4 Pro, MiniMax M4, M3.1 Flash, GLM-5.4 and GLM-5.3 Flash. Run a repeatable OpenCode task and check model IDs, quotas and charges."
tags:
  - OpenCode
  - Model selection
  - DeepSeek
  - MiniMax
  - Zhipu
---

# DeepSeek, MiniMax or Zhipu GLM? Compare OpenCode model costs

To send your first prompt, try a [built-in free model](./04a-free-models). For regular work, pick two candidates and compare **what it costs to get a correct result** on the same task. If you already have a subscription, check your remaining quota first.

## Pick a model for your task

| Task | Candidates to try | What to check |
| --- | --- | --- |
| Explain an error, change a validation rule or clean up a table | [DeepSeek Flash](./04b-deepseek), [GLM-5.3-Flash](./04c-zhipu) | Does the answer identify the cause and follow the requested format? |
| Diagnose a layout problem from a screenshot | [MiniMax M3.1 Flash](./04d-minimax), [GLM-5.4](./04c-zhipu) | Check that the selected provider accepts images. Can the model locate the right control? |
| Change several files or handle multiple edge cases | [DeepSeek V4 Pro](./04b-deepseek), [MiniMax M4](./04d-minimax), [GLM-5.4](./04c-zhipu) | Do the tests pass? Are there unrelated edits? How many revisions did it take? |

These are suggestions for your shortlist. The costs below use public pricing. Measure accuracy and latency in your own environment.

## What would the same usage cost?

This example uses mainland China pay-as-you-go API rates. Assume a task uses a total of **20,000 uncached input tokens and 2,000 output tokens** across all calls. It excludes subscriptions, cache charges, tools and other extras. Input and output prices are in CNY per million tokens. The last column is in CNY per task.

| Metered model ID | Input | Output | Example task |
| --- | ---: | ---: | ---: |
| `zhipuai/glm-5.3-flash` | 0.8 | 2.8 | 0.0216 |
| `deepseek/deepseek-flash` | 1 / 2 | 4 / 8 | 0.028 / 0.056 |
| `minimax-cn/MiniMax-M3.1-Flash` | 1 | 4 | 0.028 |
| `deepseek/deepseek-v4-pro` | 4.5 / 9 | 13.5 / 27 | 0.117 / 0.234 |
| `minimax-cn/MiniMax-M4` | 5 | 20 | 0.14 |
| `zhipuai/glm-5.4` | 8 | 28 | 0.216 |

For example, MiniMax M4 would cost `(20000 × 5 + 2000 × 20) ÷ 1000000 = 0.14` CNY. The two DeepSeek prices are off-peak and peak, respectively. Peak hours are 09:00–12:00 and 14:00–18:00 Beijing time, Monday through Friday excluding Chinese public holidays.

Prices checked on December 20, 2026. Check the current rates at [DeepSeek](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/), [MiniMax](https://platform.minimax.cn/docs/pricing/overview) and [Zhipu](https://docs.bigmodel.cn/cn/guide/start/pricing). Models can use different amounts of context, reasoning tokens and tool calls to complete the same task.

<AdInArticle />

## Choose a billing method

- **Zero budget.** Look for a free model in `/models`. The selection changes, and you may have to wait when a quota runs out.
- **Around 10 CNY per month.** Track a week of metered use first. At the example volumes above, 100 DeepSeek Flash tasks would cost 2.8–5.6 CNY. Long sessions, retries and large files can change that figure.
- **Several sessions a day.** Compare your actual monthly API bill with the subscription renewal price. If metered use cost 40 CNY and a plan would cost 60 CNY for the same number and quality of completed tasks, metered use would save 20 CNY. The plan price here is hypothetical.

[Zhipu GLM Coding Plan](https://docs.bigmodel.cn/cn/coding-plan/overview) has five-hour and weekly credit limits (see our [Zhipu GLM setup guide](./04c-zhipu) for full configuration and signup). [MiniMax M Plan](https://platform.minimax.cn/docs/m-plan/intro) limits depend on the tier and model (see our [MiniMax setup guide](./04d-minimax) for full configuration and signup). Check whether you can finish a typical work session within the limits and whether extra billing is enabled. For mainland subscriptions, check the prefix for `zhipuai-coding-plan/` or `minimax-cn-coding-plan/`. The table above uses metered providers.

## Compare two models on the same task

In an empty directory with no private files, check your version and available model IDs.

```bash
opencode --version
opencode models
```

In OpenCode, use `/models` to pick the first candidate and paste the task below into a fresh session. Repeat in a new session with the second candidate, keeping the agent, tools and input unchanged. **Each paid call uses credit or quota.** Choose models you already have access to.

```text
Do not use tools. Each line contains an order ID, status and amount in CNY.
Count only paid rows. For each ID, use the first paid row only.
Output one line of JSON. Use count for the number of orders, total for
the sum of amounts, and ids for the IDs in the order they were counted.
B,paid,12
A,pending,3
B,paid,24
C,refunded,7
A,paid,9
```

For the same test in Bash, save the prompt in `task.txt` and reuse it in both runs. Change `model` to the full ID of each connected candidate. Leave out `--continue`.

```bash
model='deepseek/deepseek-flash'
opencode run --model "$model" < task.txt
```

The expected answer is `{"count":2,"total":21,"ids":["B","A"]}`. Object key order can vary. Check whether the output parses as plain JSON, counts each order on first payment, adds the amounts correctly and preserves the order of IDs.

| Model and provider | First attempt (out of 4) | Retries | Total time | Charge or quota used |
| --- | --- | --- | --- | --- |
| Candidate A | — | — | — | — |
| Candidate B | — | — | — | — |

Use `opencode stats --days 0 --models --cost` for a daily summary. Compare usage before and after each test in the provider console. Billing can lag, so pause other jobs while testing. Include retries in the cost. Repeat with a sanitized example from your own workflow before committing to a plan.

## Troubleshooting

### Why is my balance dropping when I have subscription quota?

Check the provider prefix and the source of the key. For example, `minimax-cn/MiniMax-M4` uses the standard API provider and `minimax-cn-coding-plan/MiniMax-M4` uses the mainland subscription provider. Choose the appropriate one in `/connect`, then select a model under the same provider in `/models`.

### Why is a model missing?

Check `opencode models`, the account region, plan permissions and model name. When asking for help, share only the OpenCode version, selected model ID and a sanitized error summary. Omit keys, headers, raw logs and full configuration files. See [Connect a Model](./04-connect) and [Troubleshooting](../appendix/troubleshoot).

<details>
<summary>OpenCode v2.6.6 source references</summary>

- [Bundled model catalog](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/models-dev/snapshot.txt) and [catalog refresh](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/plugin/models-dev.ts#L65-L92)
- [Free models](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/plugin/provider/opencode.ts#L499-L522) and [model ID output](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/cli/src/commands/handlers/models.ts#L18-L23)
- [Usage statistics](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/cli/src/commands/commands.ts#L349-L382), [model selection flags](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/cli/src/commands/commands.ts#L420-L450) and [standard input](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/cli/src/run/run.ts#L59-L77)

</details>
