---
title: "Connect Claude: Native Claude Agent & Anthropic API Key"
subtitle: "Connect Claude (Claude Agent / Anthropic)"
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.4e"
duration: "15 min"
practice: "5 min"
level: "Beginner"
description: "Learn to connect Claude models in OpenCode v2.5.1 via native Claude Agent using local Claude Code login, or configure an official Anthropic API Key."
tags:
  - "Model"
  - "Claude"
  - "Claude Agent"
  - "Anthropic"
  - "API Key"
prerequisite:
  - "1.2 Installation"
  - "1.3 Network Configuration"
---

# Connect Claude (Claude Agent / Anthropic)

Claude delivers rock-solid performance on complex code generation, architectural refactoring, and long-context comprehension. In OpenCode v2.5.1, there are two official ways to connect Claude:

| Connection Method | Best For | Billing | API Key Required? |
| --- | --- | --- | --- |
| **Method 1: Claude Agent (Recommended, native in v2.2.3+)** | Existing Claude Pro / Max subscribers (or anyone with local Claude Code set up) | Reuses your Claude Code subscription quota | ❌ No—reuses your `claude auth login` session directly |
| **Method 2: Anthropic API Key** | Pay-as-you-go usage, shared team API pools, or remote servers without a local CLI | Pay-per-token via Anthropic Console | ✅ Requires an `sk-ant-...` API Key |

In regions with restricted access to Anthropic, both official methods typically require completing [1.3 Network Configuration](/en/1-start/03-network) first to prevent connection timeouts. If you use a third-party relay service instead, head directly to the next lesson: [1.4f Third-Party Relay (Claude Code Compatible)](/en/1-start/04f-claudecode-relay).

---

## What You'll Learn

- Reuse your local Claude Code login session natively with **Claude Agent** (no API key or third-party relay required)
- Understand OpenCode v2.5.1's exact behavior and local reset-time notifications when your Claude subscription quota runs out
- Connect Claude with an official **Anthropic API Key** (via environment variable or `/connect`)
- Compare the current Claude 5.5 / 4.6 model lineup and complete your first conversation

---

## 🎒 Prerequisites

::: warning Prerequisites
Prepare whichever matches the method you choose:

- **For Method 1 (Claude Agent)**: [Claude Code](https://code.claude.com/docs/en/setup) installed locally (version `≥ 2.1.248` required; latest recommended) with an active Claude subscription or Claude Code account
- **For Method 2 (Anthropic API Key)**: An account registered at [console.anthropic.com](https://console.anthropic.com) with a created API Key
- **Network environment**: Terminal access to Anthropic services (see [1.3 Network Configuration](/en/1-start/03-network) if a proxy is required)
:::

---

## Method 1: Native Claude Code Login via Claude Agent (Recommended)

Starting with **OpenCode v2.2.3+**, OpenCode includes a built-in **Claude Agent** provider that invokes your local `claude` CLI directly and reuses its authenticated session.

::: info 🤔 How Does Claude Agent Work?
You never need to copy any subscription token into OpenCode. Your login session and credentials remain entirely managed by your local `claude` CLI—OpenCode simply records that Claude Agent is enabled and automatically syncs your account's available model list along with reasoning effort tiers (`low` / `medium` / `high` / `xhigh` / `max`).
:::

### Step 1: Install and Update Claude Code

If Claude Code is not yet installed on your machine, follow the [official Claude Code setup guide](https://code.claude.com/docs/en/setup). If you already have an older version installed, update it first:

```bash
# Check version (OpenCode v2.5.1 requires Claude Code >= 2.1.248)
claude --version

# Upgrade if running an older version
claude update
```

> Tip: Claude Code `2.1.248+` is required for direct prompt passthrough, and `2.1.257+` also auto-discovers each model's exact context window size.

### Step 2: Log In to Claude Code in Your Terminal

Run the login command in your terminal:

```bash
claude auth login
```

Follow the prompts to sign in to your Claude account and authorize in your browser.

### Step 3: Connect Claude Agent in OpenCode

You have two ways to connect (pick either):

**Inside the OpenCode TUI (Recommended)**:

1. Launch `opencode` and enter `/connect`
2. Select **Claude Agent** from the Popular list
3. Choose **Claude Code login (claude auth login)** and press Enter to confirm

**Or directly from the terminal**:

```bash
opencode auth login claude-agent
```

**What you should see**: Once connected, OpenCode automatically probes the models available under your local `claude` account and caches them so future launches start without waiting.

### Step 4: Select a Model and Start Chatting

Enter the following in OpenCode:

```text
/models
```

Pick any available model under the **Claude Agent** group (prefixed with `claude-agent/...`) and send a quick prompt to verify:

```text
Help me write a simple HTTP server
```

::: tip v2.5.1 Quota Exhaustion Behavior: Clear Reset Time, No Pointless Retries
If a heavy workload hits your Claude Pro / Max 5-hour window or weekly cap, OpenCode v2.5.1 identifies it as a **typed quota exhaustion error (`provider.quota`)**:

- **No automatic retry loops** (because subscription limits typically take hours or longer to reset)
- **Displays the reset time directly in your local timezone** (formatted as `Resets at ...`)

Once you see the reset prompt, simply run `/models` to switch to another available model and keep working.
:::

::: details Advanced: Automatic Rotation Across Multiple Claude Account Directories
If you have multiple Claude Code accounts logged in across separate `CLAUDE_CONFIG_DIR` directories, configure a directory list for `claude-agent` in `~/.config/opencode/opencode.json`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "claude-agent": {
      "settings": {
        "configDir": ["~/.claude-work", "~/.claude-personal"]
      }
    }
  }
}
```

When one account hits its subscription quota before producing any output, OpenCode automatically rotates to the next account directory in the list and retries.
:::

---

<AdInArticle />

## Method 2: Using an Official Anthropic API Key

If you use pay-as-you-go Anthropic API billing, share an API pool across a team, or work on a remote server where a local `claude` CLI cannot be installed, the official API key method is the most reliable choice.

### Step 1: Obtain an Anthropic API Key

1. Open [console.anthropic.com](https://console.anthropic.com) and sign in
2. Click **API Keys** → **Create Key**
3. Copy the generated API Key (format: `sk-ant-...`)

::: warning Security Tips
- The full API Key is displayed only once at creation—save it securely right away
- Never commit API Keys to Git repositories
- Set a monthly spend cap in the console and rotate keys regularly
:::

### Step 2: Configure in OpenCode (Choose One)

#### Option A: Environment Variable

::: code-group

```bash [macOS/Linux (Temporary)]
export ANTHROPIC_API_KEY=sk-ant-api03-your-key-here
opencode
```

```bash [macOS/Linux (Permanent)]
# Add to ~/.zshrc (or ~/.bashrc)
echo 'export ANTHROPIC_API_KEY=sk-ant-api03-your-key-here' >> ~/.zshrc
source ~/.zshrc
opencode
```

```powershell [Windows (Temporary)]
$env:ANTHROPIC_API_KEY="sk-ant-api03-your-key-here"
opencode
```

```powershell [Windows (Permanent)]
[System.Environment]::SetEnvironmentVariable("ANTHROPIC_API_KEY", "sk-ant-api03-your-key-here", "User")
```

:::

#### Option B: Save Credentials with `/connect` or `opencode auth login`

Run `/connect` inside OpenCode → choose **Anthropic** → paste your API Key; or run in your terminal:

```bash
opencode auth login anthropic
```

Paste your API Key and press Enter. Seeing `Done` confirms it has been saved.

::: details Where Are Credentials Stored? (OpenCode v2)
OpenCode v2 writes credentials saved via `/connect` or `opencode auth login` into a local SQLite database rather than legacy v1's `auth.json`. Run `opencode debug paths db` to inspect the database path, and use `opencode auth export` / `opencode auth import` to back up or migrate credentials.
:::

### Step 3: Verify Your Setup and Inspect Available Models

Check connected providers:

```bash
opencode auth list
```

**What you should see**: A columnar list of active connections (JSON output is also supported via `opencode auth list --format json`):

```text
Claude Agent   Claude Code login (claude auth login)   stored
Anthropic      ANTHROPIC_API_KEY                       environment
```

View all currently available model IDs:

```bash
opencode models
```

**What you should see**: A model list containing `anthropic/...` or `claude-agent/...` entries. To check each model's pricing, context window, and multimodal/reasoning capabilities in real time, enter `/models` inside OpenCode.

---

## Claude Model Selection Guide (OpenCode v2.5.1 Catalog)

The official `anthropic` provider includes the following primary active models in OpenCode v2.5.1 (all support reasoning and tool calling):

| Model Name | Model ID (`anthropic/...`) | Context / Max Output | Role & Best Use Cases |
| --- | --- | --- | --- |
| Claude Sonnet 5.5 | `claude-sonnet-5-5` | 1M / 128K | **Recommended daily driver**: best balance of speed, code quality, and cost |
| Claude Opus 5.5 | `claude-opus-5-5` | 1M / 128K | **Heavy complex tasks**: large refactors, system architecture, and deep debugging |
| Claude Haiku 5.5 | `claude-haiku-5-5` | 1M / 128K | **Ultra-fast & low cost**: quick Q&A, small edits, and batch tasks |
| Claude Sonnet 4.6 | `claude-sonnet-4-6` | 1M / 128K | Proven 4.x daily driver for teams accustomed to 4.6 behavior |
| Claude Opus 4.6 | `claude-opus-4-6` | 1M / 128K | Proven 4.x flagship model |
| Claude Haiku 4.5 | `claude-haiku-4-5` | 200K / 64K | Lightweight 4.x model |

::: tip Notes
- Older models frequently seen in earlier guides—such as `claude-3-5-sonnet`, `claude-3-7-sonnet`, and `claude-opus-4-5`—are no longer in OpenCode v2.5.1's default active catalog.
- If you connect via **Claude Agent**, the visible model IDs are dynamically discovered from your local `claude` account permissions; always treat `/models` as the source of truth.
:::

---

## Checkpoint ✅

After completing setup, confirm the following:

- [ ] Running `opencode auth list` shows `Claude Agent` or `Anthropic`
- [ ] Running `/models` inside OpenCode lists the corresponding Claude models
- [ ] Sending a message returns a streamed reply from Claude

---

## Troubleshooting

### Claude Agent Reports `Claude Code is not installed` or an Outdated Version

- **Cause**: The `claude` CLI is not installed locally, is missing from your `PATH`, or is older than `2.1.248`.
- **Solution**:
  1. Run `which claude` (or `where claude` on Windows) to verify the binary is in your `PATH`
  2. Run `claude update` to upgrade to the latest release
  3. Reconnect inside OpenCode or run `/reload`

### Claude Agent Reports `Claude Code is not logged in`

- **Cause**: Local Claude Code is not signed in yet, or its login session has expired.
- **Solution**: Run `claude auth login` in your terminal to re-authorize—no need to reconfigure OpenCode.

### Claude Agent Does Not Appear in Remote Environments

- **Cause**: Claude Agent spawns a local `claude` process, so OpenCode automatically skips it in remote environments without local process access.
- **Solution**: For remote servers or containers, use Method 2 (`ANTHROPIC_API_KEY`) or OpenCode Zen instead.

### API Key Returns `Authentication failed` or Network Timeout

- **Cause**: Typo in the API Key, insufficient account balance, or inability to reach Anthropic directly.
- **Solution**:
  1. Confirm the key starts with `sk-ant-` and your Anthropic Console balance is funded
  2. On restricted networks, follow [1.3 Network Configuration](/en/1-start/03-network) to configure your terminal proxy (`HTTP_PROXY` / `HTTPS_PROXY`)

---

## Lesson Summary

In this lesson, you learned two official ways to connect Claude:

1. **Claude Agent (native in v2.2.3+)**: Install Claude Code → `claude auth login` → `/connect` → **Claude Agent** to reuse your subscription with zero relays, and get clear local reset timestamps when v2.5.1 detects quota exhaustion
2. **Anthropic API Key**: Connect pay-as-you-go API access via `ANTHROPIC_API_KEY` or `opencode auth login anthropic`
3. **Verification & Model Selection**: Use `opencode auth list`, `opencode models`, and `/models` to verify connections and pick your primary model

---

## Next Lesson Preview

> If you only have a `baseURL` and `API Key` from a third-party relay provider, continue to **[Third-Party Relay (Claude Code Compatible)](/en/1-start/04f-claudecode-relay)**.
>
> You'll learn:
> - How to configure an independent provider for a third-party relay in `opencode.json`
> - How v2.5.1 native configuration keys map to legacy v1 syntax
> - How to configure multiple relays simultaneously and switch on demand

---

## Appendix: Source Code References

<details>
<summary><strong>Click to expand source locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| Claude Agent integration registration & `claude-login` auth method | [`packages/core/src/plugin/provider/claude-agent/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/integration.ts#L11-L62) | 11-62 |
| Claude Agent provider definition, model caching, and variant mapping | [`packages/core/src/plugin/provider/claude-agent/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/provider.ts#L13-L178) | 13-178 |
| Claude Agent local environment check & plugin entry point | [`packages/core/src/plugin/provider/claude-agent/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/index.ts#L20-L70) | 20-70 |
| Claude Code minimum version check (`2.1.248`) & context probing (`2.1.257`) | [`packages/core/src/plugin/provider/claude-agent/claude/probe.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/claude/probe.ts#L21-L120) | 21-120 |
| Subscription quota exhaustion parsing & local reset-time message | [`packages/core/src/plugin/provider/claude-agent/language-model/claude-agent-error.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/language-model/claude-agent-error.ts#L18-L58) | 18-58 |
| Mapping quota exhaustion to `QuotaExceededError` (disables auto-retry) | [`packages/core/src/plugin/provider/claude-agent/language-model/convert-claude-stream.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/language-model/convert-claude-stream.ts#L25-L37) | 25-37 |
| Multi-`configDir` automatic account rotation on quota limits | [`packages/core/src/plugin/provider/claude-agent/claude/accounts.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/claude/accounts.ts#L25-L67) | 25-67 |
| Built-in Anthropic provider driver registration | [`packages/core/src/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/provider.ts#L52-L53) | 52-53 |
| CLI `opencode auth list` & `opencode models` implementation | [`packages/cli/src/commands/handlers/auth/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/list.ts#L19-L51) / [`models.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/models.ts#L10-L25) | 19-51, 10-25 |

**Key Constants & Configuration**:
- `ClaudeProvider.ID` = `"claude-agent"`; authentication method ID: `claude-login`
- `MINIMUM_VERSION = "2.1.248"`: minimum supported Claude Code version; `CONTEXT_DISCOVERY_VERSION = "2.1.257"`
- Anthropic environment variable: `ANTHROPIC_API_KEY` (integration ID: `anthropic`)

</details>
