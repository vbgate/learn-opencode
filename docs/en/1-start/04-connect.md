---
title: "Connect a Model: Your First Conversation"
subtitle: "Send your first message in OpenCode v2"
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.4"
duration: "15 min"
practice: "10 min"
level: "Beginner"
description: "Learn to connect AI models in OpenCode v2: API keys, built-in free models, OpenCode Go/Zen, /connect, opencode auth, and SQLite credential management."
tags:
  - "Models"
  - "API Key"
  - "OpenCode Go"
  - "Authentication"
prerequisite:
  - "1.2 Installation"
---

# Connect a Model: Your First Conversation

## 📝 Study Notes

Key takeaways from this lesson:

<img src="/images/1-start/connect-notes.mini.webp" 
     alt="Connect a Model: Your First Conversation - Study Notes" 
     data-zoom-src="/images/1-start/connect-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## The Finish Line of Stage 1

After this lesson, you'll be chatting with AI for real.

The earlier lessons focused on setting up your environment and network. This lesson is where everything comes together for your first conversation.

---

## What You'll Learn

- Understand what an API key is and how to store it safely
- Pick the model provider path that best matches your budget and network setup
- Connect providers and manage credentials with `/connect` or `opencode auth`
- Switch models in `/models`, set a default model, and complete your first conversation

---

## 🎒 Before You Start

> Make sure you've completed:

- [ ] [1.2 Installation](/en/1-start/02-install), with `opencode --version` printing a `2.x.x` version number
- [ ] [1.3 Network Configuration](/en/1-start/03-network), if you plan to use international models or overseas relays

---

## First, Choose Your Path

OpenCode v2 works out of the box, but budgets and network environments vary widely. If you're just getting started, pick one of these two primary paths:

::: tip 🎯 Two Hassle-Free Starting Paths
1. **Try immediately at zero cost (no signup, no API key)**: Launch `opencode`, type `/models`, and choose a built-in free model (such as `opencode/deepseek-v4.1-flash-free` or `opencode/big-pickle`) to start chatting right away. When you hit free limits or want reliable long-term access, run `/connect` → **OpenCode** to upgrade to **OpenCode Go** ($10/month bundling GLM-5.4, MiniMax M4, DeepSeek V4 Pro, Qwen4 Max, and other popular coding models) or **OpenCode Zen** (pay-as-you-go access to flagship Claude / GPT / Gemini models). 👉 Go to [1.4a Free Models & OpenCode Go](/en/1-start/04a-free-models)
2. **Direct-access Chinese providers (no proxy needed, RMB billing)**: Choose **Zhipu GLM Coding Plan** (supports `GLM-5` / `GLM-5.3` / `GLM-5.4`), **MiniMax Token Plan** (currently `MiniMax-M4` / `M3.1-Flash`, compatible with `M2.7` setup steps), or **DeepSeek** (`deepseek-v4-pro` / `deepseek-flash`, ultra-low pay-as-you-go pricing). 👉 Go to [1.4c Connect Zhipu GLM](/en/1-start/04c-zhipu) / [1.4d Connect MiniMax](/en/1-start/04d-minimax) / [1.4b Connect DeepSeek](/en/1-start/04b-deepseek)
:::

Quick reference for all covered model provider paths:

| Option | Cost & Barrier | Network | Best For | Guide |
| --- | --- | --- | --- | --- |
| **Built-in Free Models / OpenCode Go & Zen** | Free trial / Go from $10/mo | Varies by region | Zero-config onboarding, all-in-one subscription | [1.4a Free Models & OpenCode Go](/en/1-start/04a-free-models) |
| **MiniMax (Token Plan)** | Affordable plan | Direct in China | Top Chinese provider for coding & agent tasks (supports latest M4 / M3.1-Flash) | [1.4d Connect MiniMax](/en/1-start/04d-minimax) |
| **Zhipu GLM (Coding Plan)** | Affordable plan | Direct in China | Balanced Chinese prose & coding (supports GLM-5 / GLM-5.3 / GLM-5.4) | [1.4c Connect Zhipu GLM](/en/1-start/04c-zhipu) |
| **DeepSeek** | Ultra-cheap pay-as-you-go | Direct in China | High-value daily development (supports V4 Pro / Flash) | [1.4b Connect DeepSeek](/en/1-start/04b-deepseek) |
| **Qwen (Alibaba Cloud Bailian)** | Moderate | Direct in China | Alibaba ecosystem, multimodal & Qwen3.8 series | [1.4i Connect Qwen](/en/1-start/04i-alibaba) |
| **Claude (Claude Agent / Anthropic)** | Reuse subscription or pay-as-you-go | Proxy often needed in China | Complex engineering; v2 natively reuses local Claude Code login | [1.4e Connect Claude](/en/1-start/04e-claude) |
| **OpenAI (ChatGPT / API)** | Reuse Plus/Pro or pay-as-you-go | Proxy often needed in China | GPT-5.x / GPT-6 / Codex series | [1.4h Connect OpenAI](/en/1-start/04h-openai) |
| **GitHub Copilot** | Reuse existing subscription | Direct | Existing Copilot subscribers, Auto-tier smart model selection | [1.4j GitHub Copilot](/en/1-start/04j-github-copilot) |
| **Third-Party Relay** | Depends on relay | Depends on relay | Existing `baseURL + API Key` setups | [1.4f Third-Party Relay](/en/1-start/04f-claudecode-relay) |
| **Ollama Local Models** | Completely free | Completely offline | Privacy-sensitive, air-gapped, or local GPU inference | [1.4g Connect Ollama](/en/1-start/04g-ollama) |

---

## Core Concept: What Is an API Key?

Before configuring a provider, let's clarify the most common term you'll encounter.

### What an API Key Does

In short, **an API key is your identity credential for calling AI services**—like a digital key linked directly to your billing account:

- Model providers (Zhipu, MiniMax, DeepSeek, Anthropic, OpenAI, etc.) host inference in the cloud
- Whenever OpenCode sends a request on your behalf, it attaches your API key to prove who is making the call
- The provider tracks usage and billing against that key

Beyond API keys, OpenCode v2 also supports **OAuth browser login / device-code authorization** (such as OpenCode accounts, ChatGPT subscriptions, and GitHub Copilot) as well as **external login reuse** (such as Claude Agent reusing a local `claude auth login` session, Azure CLI, etc.), so you don't always have to paste long secret strings.

### Keep Your API Key Safe

::: danger Warning: Never Leak Your Key
- **Never share it in chats or group threads**: anyone holding your key can spend your credits
- **Never commit it to GitHub**: automated bots scan public repositories continuously and drain leaked keys within minutes
- **Never post unredacted screenshots**: always blur or mask keys before sharing

If a key ever leaks, revoke it immediately in your provider's dashboard and generate a fresh one.
:::

---

## Two Ways to Connect

OpenCode provides two equivalent entry points—use whichever fits your workflow:

| Method | When to Use | Command |
| --- | --- | --- |
| **Interactive TUI** | Connect providers or manage multiple accounts inside OpenCode | `/connect` (aliases: `/login`, `/auth`) |
| **Terminal CLI** | Authenticate before launch, script setups, or inspect credentials | `opencode auth login` |

### Method 1: Use `/connect` Inside the TUI

After launching `opencode`, type the following in the prompt box:

```text
/connect
```

A searchable list of available providers appears. After selecting a provider:

- If the provider only supports API keys, paste your key and save
- If it supports multiple methods (such as OAuth subscription and API key), pick one and follow the prompts to complete browser authorization or enter your key
- Selecting an **already connected** provider lets you add a second account, switch the active account, rename it, or delete an old account

### Method 2: Use `opencode auth login` in the Terminal

Before opening the TUI, you can authenticate directly from your system shell:

```bash
# Open the interactive searchable picker
opencode auth login

# Or specify the provider ID (and auth method) to skip the first step
opencode auth login anthropic --method key
opencode auth login openai
```

Running the command without arguments opens a searchable list. Here is an example from `v2.6.5`.

```text
◆  Select integration
│  Search: _
│
│  Popular
│  ● OpenCode
│  ○ Google AI Ultra plan
│  ○ OpenAI
│  ○ Anthropic
│  ○ Claude Agent
│  ○ GitHub Copilot
│  ○ Gemini API key
│  …
│  ↑/↓ to select • Enter: confirm • Type: to search
```

If you have a **Google AI Ultra** subscription, select **Google AI Ultra plan** or run `opencode auth login google-ai-plan`. If you have a key from Google AI Studio, select **Gemini API key**. After signing in, run `/models` in the TUI to check which models are available.

> Tip: If you subscribe to **OpenCode Go**, select the first item—**OpenCode**—to sign in. There is no separate Go entry.

---

## Managing Saved Credentials: The `opencode auth` Toolkit

OpenCode v2.5.1 provides six `opencode auth` subcommands to manage all integrations and accounts:

| Command | Description |
| --- | --- |
| `opencode auth login [target]` | Connect a model provider or MCP integration (supports `--method`, `--answer`) |
| `opencode auth list` | List authenticated integrations and their credential sources (supports `--format json`) |
| `opencode auth switch [target] [credential]` | Switch the active account when multiple accounts are saved for the same provider |
| `opencode auth logout [target] [credential]` | Remove a saved credential (opens a picker when run without arguments) |
| `opencode auth export [target]` | Export saved credentials as JSON (**contains plaintext secrets**; useful for backups or migration) |
| `opencode auth import [file]` | Import credentials from a JSON file produced by `auth export` or from standard input |

::: warning Note the Exact Command Name
In OpenCode v2.5.1, the listing subcommand is strictly `opencode auth list`—there is no `opencode auth ls` shorthand.
:::

### Viewing Connected Providers

```bash
# Default table output
opencode auth list

# Output as JSON (handy for scripting)
opencode auth list --format json
```

**Sample output** (three columns per row: integration name, credential label or env var name, and source type):

```text
OpenCode          OpenCode account            stored
Anthropic         ANTHROPIC_API_KEY           environment
```

- **`stored`**: An account saved in the local database via `/connect` or `opencode auth login`; manage it with `opencode auth switch` or `opencode auth logout`
- **`environment`**: A key detected from the server's environment variables; cannot be removed with `opencode auth logout`—unset the environment variable instead
- If no provider is connected yet, it prints `No authenticated integrations`

---

## Where Are Credentials Stored? (SQLite `opencode.db`)

::: info Important Change: v2 Uses SQLite Instead of `auth.json`
OpenCode v2 stores all API keys and OAuth tokens saved through `/connect` or `opencode auth login` in the `credential` table of its local SQLite database:

- **Default path**: `~/.local/share/opencode/opencode.db` (follows the XDG specification across all platforms; affected by `XDG_DATA_HOME`, release channel, or `OPENCODE_DB`)
- **Check your exact local path**: run `opencode debug paths db` in your terminal

**Do not edit `opencode.db` manually.** Always add, switch, export, or remove credentials via `/connect` or the `opencode auth` subcommands.

**Note for v1 upgraders**: When upgrading from OpenCode 1.x to v2, the initial database migration automatically imports legacy credentials from `~/.local/share/opencode/auth.json` into `opencode.db`. All subsequent additions and edits write only to SQLite and are never written back to `auth.json`.
:::

---

## Authentication Priority & Environment Variables

When multiple credential sources exist for the same provider, OpenCode v2.5.1 resolves them in this exact order:

1. **Saved account (SQLite `opencode.db`)**: An account saved and activated via `/connect` or `opencode auth login` takes highest priority (if multiple accounts exist, the active one wins)
2. **Server environment variable**: Used only when no saved account exists for that provider
3. **Config file fallback**: Only when neither of the above is present does OpenCode fall back to an explicit key in `opencode.json` (avoid placing plaintext keys in project config files)

### Common Provider Environment Variables

| Provider | Supported Environment Variable(s) |
| --- | --- |
| OpenCode / OpenCode Go | `OPENCODE_API_KEY` |
| MiniMax (Token Plan / API) | `MINIMAX_API_KEY` |
| Zhipu AI (Coding Plan / API) | `ZHIPU_API_KEY` |
| DeepSeek | `DEEPSEEK_API_KEY` |
| Alibaba Cloud Bailian (Qwen) | `DASHSCOPE_API_KEY` |
| Anthropic (Claude) | `ANTHROPIC_API_KEY` |
| OpenAI | `OPENAI_API_KEY` |
| Google (Gemini) | `GOOGLE_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, or `GEMINI_API_KEY` |
| GitHub Copilot | `COPILOT_GITHUB_TOKEN` |

### Setting Environment Variables Properly in OpenCode v2

::: tip Watch Out: The v2 Background Server Doesn't Inherit Temporary Shell Variables
OpenCode v2 uses a client-server architecture where model requests are sent by a shared background server process. If you only run a temporary `export ANTHROPIC_API_KEY=...` in your current terminal, an already-running background server will **not** see that variable.

To authenticate via environment variables, use one of these two approaches:

**Option A: Save into the shared background service config (recommended; shared by TUI and Desktop)**

```bash
# Set the environment variable (automatically stops the existing background server)
opencode service set env ANTHROPIC_API_KEY sk-ant-api03-xxxxx

# Start the background server again and verify
opencode service start
opencode auth list

# Remove when no longer needed
opencode service unset env ANTHROPIC_API_KEY
```

**Option B: Single-run standalone server mode (ideal for quick tests or CI)**

```bash
ANTHROPIC_API_KEY=sk-ant-api03-xxxxx opencode --standalone
```

If you added `export ...` to `~/.zshrc`, `~/.bashrc`, or your Windows user environment variables, open a fresh terminal and run `opencode service restart` so the background server reloads the updated environment.
:::

---

## Switching Models & Setting a Default Model

Once one or more providers are connected, type `/models` inside the TUI at any time to switch models:

```text
/models
```

Use <kbd>↑</kbd> <kbd>↓</kbd> to pick a model and press <kbd>Enter</kbd> to confirm. If you just enabled a new model in your provider's console and it hasn't appeared yet, run `opencode reload` in your terminal to refresh configuration and check `/models` again.

::: tip Pin a Default Model in `opencode.json`
Set the `model` field in your global `~/.config/opencode/opencode.json` (or a project config) to define the default model on startup. First, list every available full model ID from your terminal:

```bash
opencode models
```

Copy the exact `provider/model` ID from the output instead of typing it from memory (you can also append `#variant` to pick a reasoning tier):

```json
{
  "model": "zhipuai-coding-plan/glm-5.4"
}
```

For DeepSeek or MiniMax, IDs look like `deepseek/deepseek-v4-pro` or `minimax-cn-coding-plan/MiniMax-M4`—always rely on the actual output of `opencode models` on your machine.
:::

---

## Checkpoint ✅

After finishing any provider guide, verify these three items:

- [ ] Running `opencode auth list` in your terminal displays your connected provider (skip this check if you're using built-in free models)
- [ ] Typing `/models` in the TUI displays and lets you select your target model
- [ ] Sending `"Hello, please briefly introduce yourself"` returns a normal streaming reply with no `API key invalid` or `connection error`

---

## What to Learn Next

Now that your first conversation works, you're ready for Stage 2 and everyday workflows:

- [2.1 Interface & Basic Operations](/en/2-daily/01-interface)
- [2.2 Managing Sessions](/en/2-daily/02-sessions)
- [3.1 Plan vs. Build](/en/3-workflow/01-plan-build)

::: tip Running Into Trouble?
Stuck connecting a model? [Join the community](/en/community) to chat with 2,000+ fellow learners and get real-time help.
:::

---

## Appendix: Source Code References

<details>
<summary><strong>Click to expand source locations (OpenCode v2.5.1 and v2.6.5)</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| All 6 `opencode auth` subcommands (`list`/`login`/`logout`/`export`/`import`/`switch`) and `opencode models` definition | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L189-L257) | 189-257 |
| `opencode auth list` output format (`stored` / `environment`, `--format json`) | [`packages/cli/src/commands/handlers/auth/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/list.ts#L19-L51) | 19-51 |
| `opencode auth login` interactive flow and popular provider ordering | [`packages/cli/src/commands/handlers/auth/login.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/login.ts#L21-L109) | 21-109 |
| Google sign-in options (`v2.6.5`) | [`packages/core/src/plugin/provider/google-ai-plan.ts`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/core/src/plugin/provider/google-ai-plan.ts#L17-L22) / [`L109-L130`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/core/src/plugin/provider/google-ai-plan.ts#L109-L130) | 17-22 / 109-130 |
| SQLite `credential` table schema and multi-account activation/switching | [`packages/core/src/credential/sql.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/credential/sql.ts#L5-L14) / [`packages/core/src/credential.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/credential.ts#L191-L262) | 5-14 / 191-262 |
| `opencode.db` database path and `opencode debug paths db` | [`packages/cli/src/database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/database-path.ts#L1-L13) / [`packages/cli/src/commands/handlers/debug/paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) | 1-13 / 8-23 |
| Automatic migration importing legacy v1 `auth.json` into SQLite | [`packages/core/src/database/migration/20260805200742_import_legacy_credentials.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/database/migration/20260805200742_import_legacy_credentials.ts#L34-L103) | 34-103 |
| Credential precedence (saved account overrides env var; credentials override config file key) | [`packages/core/src/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/integration.ts#L418-L452) / [`packages/core/src/model-resolver.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model-resolver.ts#L341-L347) | 418-452 / 341-347 |
| TUI `/connect` (with `login`/`auth` aliases) and `/models` slash commands | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L931-L940) / [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1048-L1058) | 931-940 / 1048-1058 |
| `opencode.json` `model` field format (`provider/model#variant`) and `opencode models` output | [`packages/schema/src/config/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/model.ts#L18-L39) / [`packages/cli/src/commands/handlers/models.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/models.ts#L10-L25) | 18-39 / 10-25 |
| Official CLI provider auth, environment variables, and SQLite storage docs | [`services/site/src/docs/content/cli/providers.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/cli/providers.mdx#L68-L142) | 68-142 |

</details>
