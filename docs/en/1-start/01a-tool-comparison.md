---
title: "OpenCode vs. Claude Code vs. Codex CLI vs. DeepSeek Harness"
description: "Compare OpenCode v2, Claude Code, Codex CLI, and DeepSeek Harness (dsh) across model switching, billing, editor pairing, and reusable rules. Verify them with the same shopping-cart bug."
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.1a"
duration: "6 min"
level: "Beginner"
tags:
  - OpenCode
  - Claude Code
  - Codex CLI
  - DeepSeek Harness
---

# OpenCode vs. Claude Code vs. Codex CLI vs. DeepSeek Harness

**Try OpenCode v2 first if you want to switch models across providers in one project (including coding plans and local Ollama).** If you already have Claude Code or Codex allowances—or prefer DeepSeek Harness (`dsh`) for its plugin architecture and trajectory replay—test your existing setup on the bug below before adding another subscription.

Keep two layers distinct: the **tool (harness / CLI)** reads files, applies diffs, runs commands, and enforces permissions; the **model** reasons about the problem and proposes the next step. When you switch between OpenAI, DeepSeek, or GLM inside OpenCode, your keybindings, review UI, and configuration stay the same. Already settled on OpenCode and want to optimize spend? See [Model Costs & Multi-Model Quota Routing](./04k-model-comparison).

## Compare the four main terminal agents

Follow the first column for installation or official docs. Actual limits and model access depend on your account and organization settings.

| Tool | Launch | Try it first when… | Billing & model scope |
| --- | --- | --- | --- |
| [OpenCode v2](./02-install) | `opencode` (plus Desktop app & `cli-rs` Rust preview) | You want multi-provider switching in one UI, coding plans or local Ollama, and per-agent model routing to protect quotas. | Built-in free pool to start; paid usage follows whichever provider plan or metered API you connect. |
| [Claude Code](https://code.claude.com/docs/en/quickstart) | `claude` | Your team already runs on Claude subscriptions and maintains `CLAUDE.md` workflows. | Eligible Claude subscription sign-in or metered API billing via Claude Console. |
| [Codex CLI](https://learn.chatgpt.com/docs/codex/cli) | `codex` | You already have Codex access through a ChatGPT workspace and prefer terminal-first editing and diff review. | ChatGPT sign-in uses workspace entitlements; OpenAI API key uses metered billing. |
| [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) | `npx @deepseek-ai/dsh web` (`dsh`) | You want an MIT-licensed, Cordis plugin-based Node.js agent runtime with a built-in Web Trajectory viewer for inspecting, forking, and replaying runs. | Open-source runtime; connects via adapters to DeepSeek V4 / V4.1-Flash and other API or local providers. |

In OpenCode, enter `/connect` to attach a provider and `/models` to switch models anytime. For existing accounts, see [Connect Claude](./04e-claude) or [Connect OpenAI](./04h-openai). Before adding an API key, verify which account gets billed so subscription quotas and metered balances never collide.

::: warning Still on OpenCode v1? Don't judge v2 by a v1 binary
A common misconception among early adopters is that OpenCode stopped evolving. In reality, running `opencode upgrade` inside `v1.x` **stays on the v1 channel by design and never crosses into v2 automatically**.

Check `opencode --version`. If you are on 1.x, follow [1.5 Version Updates & v1 to v2 Upgrade](./05-update) and run `opencode upgrade --major` (or reinstall v2 cleanly). OpenCode `v2.6.7` brings a rebuilt architecture with the Desktop app, built-in browser plugin, Git worktree isolation, async background subagents, and an evolving native Rust `cli-rs` preview.
:::

<AdInArticle />

## How CLI agents pair with editors

Instead of locking both your editor and agent runtime into one proprietary IDE, many developers split the job: **use a fast editor for reading and diff inspection, and run a CLI agent for execution and tests**.

- **VS Code**: Broadest extension ecosystem; pairs with the official OpenCode extension for editor-to-terminal context. See [5.8a VS Code Integration](../5-advanced/08a-ide-vscode).
- **RSCode / Zed**: If Electron editors feel heavy on large repositories, pair an open-source native Rust editor (such as RSCode—a GPUI rewrite of VS Code—or Zed) with `opencode` in its integrated terminal.
- **OpenCode Desktop**: Prefer an all-in-one native app with built-in diff views, worktree management, and multi-session tracking? See [2.7 Desktop App Guide](../2-daily/07-desktop-app).

## Which project files can you reuse?

Put rules such as “Run tests after changing cart logic” in your project instruction file; keep default models and permissions in project configuration.

| Tool | Project instructions | Common project settings |
| --- | --- | --- |
| OpenCode `v2.6.7` | `AGENTS.md` (falls back to `CLAUDE.md` when absent; automatically lazy-loads subdirectory `AGENTS.md` files on file read/`cd`) | `opencode.json` or `opencode.jsonc` |
| Claude Code | `CLAUDE.md` | `.claude/settings.json` (shared) and `.claude/settings.local.json` (personal) |
| Codex CLI | `AGENTS.md` | `.codex/config.toml` in a trusted project |
| DeepSeek Harness | Configurable context/plugin rules (can reuse repo `AGENTS.md`) | Plugin & runtime config via CLI or Web UI |

If a directory has both `AGENTS.md` and `CLAUDE.md`, but only `CLAUDE.md` lists your test command, copy that command into `AGENTS.md` when moving to OpenCode or Codex CLI—and keep rules concise (see [3.3 Project Initialization & Slimming AGENTS.md](../3-workflow/03-init)).

## Try the same bug in each tool

Use Node.js 20 or later. Save the following as `cart.cjs` in an empty directory. Prices are in cents. The function charges for one item even when the quantity is `0`:

```js
exports.total = items =>
  items.reduce((sum, item) => sum + item.price * (item.qty || 1), 0)
```

Give each candidate tool a fresh copy of `cart.cjs`, start a new session, and send the exact same prompt:

```text
Fix the pricing bug in cart.cjs. A missing qty means one item. A qty of zero means no charge.
In cart.test.cjs, use Node's built-in test runner to cover both cases and a normal multi-item purchase.
Change only these two files. Install no dependencies. Run the tests and explain the fix.
```

Review the diff, then rerun the tests yourself in each directory:

```bash
node --test cart.test.cjs
```

Evaluate each run with this checklist:

- [ ] At 500 cents per unit, tests assert totals of 0, 500, and 1,000 cents for `qty: 0`, missing `qty`, and `qty: 2`.
- [ ] Tests pass and only the two requested files changed—no surprise formatting edits or extra dependencies.
- [ ] Record model ID, follow-up rounds, elapsed time, and visible quota or bill changes (in OpenCode, run `opencode stats --days 0 --models --cost`).

If two tools both pass on the first try, pick the one whose diffs are easiest to review, works with your existing quota, and doesn't lock you into a single model vendor.

## Official documentation and source code

- OpenCode [CLI](https://opencode.ai/docs/cli/), [providers and sign-in](https://opencode.ai/docs/providers/), [configuration](https://opencode.ai/docs/config/), and [project instructions](https://opencode.ai/docs/instructions/).
- OpenCode `v2.6.7` source for [configuration filenames](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/config/discovery.ts#L13), [instruction fallback order](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/instruction-discovery.ts#L127-L130), [subdirectory lazy discovery](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/session/instructions.ts#L121-L185), and [`/models`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/tui/src/app.tsx).
- Claude Code [authentication](https://code.claude.com/docs/en/authentication), [settings files](https://code.claude.com/docs/en/settings), and [project instructions](https://code.claude.com/docs/en/memory).
- Codex [authentication and billing](https://learn.chatgpt.com/docs/auth), [configuration](https://learn.chatgpt.com/docs/config-file/config-basic), and [`AGENTS.md` instructions](https://learn.chatgpt.com/docs/agent-configuration/agents-md).
- DeepSeek Harness open-source repository: [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness).
