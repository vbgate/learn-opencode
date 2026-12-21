---
title: "OpenCode vs. Claude Code vs. Codex CLI: Which Should You Use?"
description: "Compare launch commands, account billing, project settings, and instruction files for OpenCode, Claude Code, and Codex CLI. Try the same shopping cart bug in each tool and verify the fix yourself."
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.1a"
duration: "4 min"
level: "Beginner"
tags:
  - OpenCode
  - Claude Code
  - Codex CLI
---

# OpenCode vs. Claude Code vs. Codex CLI: Which Should You Use?

**Try OpenCode first if you want to switch models in one project.** If you already have access to Claude Code or Codex, try the task below with your existing account before paying for another subscription.

The **tool** reads files, displays changes, and runs commands. The **model** interprets your request, generates a response, and proposes what to do next. For example, when you select an OpenAI model in OpenCode, you still use OpenCode’s commands, settings, and review interface. Already settled on OpenCode? [Compare the costs of Zhipu GLM, MiniMax, and DeepSeek](./04k-model-comparison).

## Start with the account you have

Follow the installation link in the first column, then run the launch command from your project directory. These are common account options. Your plan and organization determine your actual access and limits.

| Tool | Launch | Try it first when… | How billing works |
| --- | --- | --- | --- |
| [OpenCode](./02-install) | `opencode` | You want several providers in one interface or a local model through Ollama. | You can start with a free model. Paid usage follows the provider’s subscription or API rates. |
| [Claude Code](https://code.claude.com/docs/en/quickstart) | `claude` | Your team already uses Claude Code and maintains a `CLAUDE.md` file. | Sign in with an eligible Claude subscription or use API billing through Claude Console. |
| [Codex CLI](https://learn.chatgpt.com/docs/codex/cli) | `codex` | You have Codex access through a ChatGPT workspace and want to edit and review code in your terminal. | ChatGPT sign-in uses your workspace entitlements. An OpenAI API key uses metered API billing. |

In OpenCode, enter `/connect` to connect a provider, then `/models` to see available models. If you already have an account, see [Connect Claude](./04e-claude) or [Connect OpenAI](./04h-openai). Before using an API key, check which account will be billed. Subscription allowances and API balances are separate.

<AdInArticle />

## Which project files can you reuse?

Put a rule such as “Run the tests after changing the cart logic” in your project instructions. To set a default model, look in the project settings.

| Tool | Project instructions | Common project settings |
| --- | --- | --- |
| OpenCode v2.6.6 | `AGENTS.md`. By default, OpenCode falls back to `CLAUDE.md` in a directory that lacks `AGENTS.md`. | `opencode.json` or `opencode.jsonc` |
| Claude Code | `CLAUDE.md` | `.claude/settings.json` for shared settings and `.claude/settings.local.json` for personal overrides |
| Codex CLI | `AGENTS.md` | `.codex/config.toml` in a trusted project |

For example, suppose a directory contains both instruction files, but only `CLAUDE.md` lists the test command. When switching to OpenCode, add that command to the directory’s `AGENTS.md` too.

## Try the same bug in each tool

Use Node.js 20 or later. Save the following as `cart.cjs` in an empty directory. Prices are in cents. The function charges for one item even when the quantity is zero.

```js
exports.total = items =>
  items.reduce((sum, item) => sum + item.price * (item.qty || 1), 0)
```

Give each tool a fresh copy of the original file. Start a new session in each directory and send the same request.

```text
Fix the pricing bug in cart.cjs. A missing qty means one item. A qty of zero means no charge.
In cart.test.cjs, use Node’s built-in test runner to cover both cases and a normal multi-item purchase.
Change only these two files. Install no dependencies. Run the tests and explain the fix.
```

Review the changes, then rerun the tests yourself in each directory.

```bash
node --test cart.test.cjs
```

Check the results against these criteria.

- [ ] At a price of 500 cents, the tests assert totals of 0, 500, and 1,000 cents for a quantity of zero, a missing quantity, and a quantity of two, respectively.
- [ ] The tests pass, and the tool changed only the two requested files.
- [ ] Record the model, follow-up requests, elapsed time, and any visible cost or quota change. If the models differ, the results reflect each tool and model together.

If two options both pass on the first try, favor the one whose changes you find easier to review and that fits your existing plan.

## Official documentation and source code

- OpenCode [CLI](https://opencode.ai/docs/cli/), [providers and sign-in](https://opencode.ai/docs/providers/), [configuration](https://opencode.ai/docs/config/), and [project instructions](https://opencode.ai/docs/instructions/).
- OpenCode v2.6.6 source for [configuration filenames](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/config/discovery.ts#L13), [instruction file order](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/instruction-discovery.ts#L127-L130), [`/connect`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/tui/src/app.tsx#L1074-L1082), and [`/models`](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/tui/src/app.tsx#L958-L965).
- Claude Code [authentication](https://code.claude.com/docs/en/authentication), [settings files](https://code.claude.com/docs/en/settings), and [project instructions](https://code.claude.com/docs/en/memory).
- Codex [authentication and billing](https://learn.chatgpt.com/docs/auth), [configuration](https://learn.chatgpt.com/docs/config-file/config-basic), and [`AGENTS.md` instructions](https://learn.chatgpt.com/docs/agent-configuration/agents-md).
