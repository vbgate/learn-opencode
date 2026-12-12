---
title: "Connect GitHub Copilot: Auto Routing & Token Setup"
subtitle: "Reuse your existing subscription"
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.4j"
duration: "15 min"
practice: "5 min"
level: "Beginner"
description: "Learn to connect GitHub Copilot in OpenCode v2.5.1 via OAuth device flow or COPILOT_GITHUB_TOKEN, use Copilot Auto tiers, GPT-6.2 caching, and 408 recovery."
tags:
  - "Model"
  - "GitHub"
  - "Copilot"
  - "OAuth"
  - "Auto"
prerequisite:
  - "1.2 Installation"
---

# Connect GitHub Copilot

> Estimated time: 10–15 minutes

If you **already have GitHub Copilot access** (including Copilot Free, individual Pro / Pro+, Business, or a GitHub Enterprise seat), you can reuse it directly in OpenCode to call Claude, GPT, Gemini, Grok, and other models—without purchasing separate API plans from each provider.

In OpenCode v2.5.1, there are two ways to connect GitHub Copilot:

| Connection Method | Best For | Browser Required? | Notes |
| --- | --- | --- | --- |
| **Method 1: `/connect` OAuth Device Flow (Recommended)** | Daily local development, multi-account switching, GitHub Enterprise | ✅ Yes | Authorizes via device code and stores credentials in the local SQLite credential store |
| **Method 2: `COPILOT_GITHUB_TOKEN` Environment Variable (v2.5.0+)** | CI/CD pipelines, remote containers, headless servers, or automated scripts | ❌ No | Automatically detected when exported and loads your full live Copilot model catalog |

If you haven't enabled Copilot yet (even the free Copilot Free tier can be activated on GitHub first), enable it first or head back to [1.4 Model Connection Overview](/en/1-start/04-connect) to pick a different model path.

---

## What You'll Learn

- Connect GitHub Copilot via `/connect` (OAuth Device Flow) or the `COPILOT_GITHUB_TOKEN` environment variable
- Use **Copilot Auto** smart routing, switch between the `efficiency`, `balance`, and `intelligence` tier variants on demand, and take advantage of Auto discounts
- Understand OpenCode v2.5.1's multi-protocol routing for Copilot, GPT-6.2 Prompt Caching preservation, and automatic recovery from HTTP 408 oversized requests
- Verify your connection and manage multiple Copilot accounts

---

## 🎒 Prerequisites

::: warning Prerequisites
- [ ] Completed [1.2 Installation](/en/1-start/02-install) and can run `opencode`
- [ ] A GitHub account with Copilot enabled (Copilot Free, Pro, Pro+, Business, or Enterprise)
- [ ] Terminal access to `github.com` and Copilot API endpoints (if your network requires a proxy, complete [1.3 Network Configuration](/en/1-start/03-network) first)
:::

---

## Method 1: OAuth Device Flow via `/connect` (Recommended)

OpenCode removes the generic manual API key form for GitHub Copilot. Interactive login uses the official OAuth Device Flow exclusively, supporting both public `GitHub.com` and `GitHub Enterprise` (data residency or self-hosted instances).

### Step 1: Verify Your Copilot Status

Open your GitHub Copilot settings page to confirm your account has Copilot enabled:

https://github.com/settings/copilot

In OpenCode v2.5.1, immediately after authorization completes, OpenCode queries `/copilot_internal/user` to check your account's `chat_enabled` flag and dedicated API endpoint:

- If your account does not have Copilot enabled, OpenCode blocks login immediately and prompts you to activate Copilot Free at `https://github.com/features/copilot/plans` or ask your organization administrator for a seat.
- If you later upgrade from an individual plan to Business or Enterprise, OpenCode refreshes and re-reads your account's latest API endpoint automatically—no manual endpoint changes needed.

---

### Step 2: Start the Connection and Choose a Deployment Type

Launch OpenCode:

```bash
opencode
```

In the input box, type:

```text
/connect
```

Find and select **GitHub Copilot** under Popular (or run `opencode auth login github-copilot` directly in your terminal).

Next, OpenCode asks you to choose your deployment type (`Select GitHub deployment type`):

- **GitHub.com** (Public): Choose this for most individual and organization accounts
- **GitHub Enterprise** (Data residency or self-hosted): Choose this for dedicated enterprise domains or self-hosted instances, then enter your enterprise domain or full URL when prompted (for example, `company.ghe.com` or `https://company.ghe.com`)

---

### Step 3: Complete Browser Device Code Authorization

After you select a deployment type, OpenCode requests a device code from GitHub and displays the verification URL and code:

```text
https://github.com/login/device
Enter code: XXXX-XXXX
Waiting for authorization…
```

**Steps**:

1. Press `c` to copy the device code in one keystroke (OpenCode automatically extracts the `XXXX-XXXX` code to your clipboard)
2. Press `Enter` (`o` in legacy layouts) to open the authorization page in your default browser; if your terminal cannot launch a browser, copy and open the URL manually
3. Paste the device code in your browser and click **Authorize** to finish signing in

::: info Where Are Credentials Stored?
OpenCode v2 persists OAuth credentials in a local SQLite database (`opencode.db` inside the data directory by default; run `opencode debug paths` to check the `db` path), replacing v1's `~/.local/share/opencode/auth.json`. You can safely connect and switch between multiple Copilot accounts inside `/connect`.
:::

**What you should see**: Within a few seconds of confirming in your browser, OpenCode displays a `Connected GitHub Copilot` notification and automatically fetches your account's live model list.

---

## Method 2: Connect via `COPILOT_GITHUB_TOKEN` Environment Variable (v2.5.0+)

If you run OpenCode in CI/CD pipelines, Docker containers, or headless remote servers where browser-based OAuth is inconvenient, you can authenticate through an environment variable instead.

::: info 🤔 Why `COPILOT_GITHUB_TOKEN` Instead of `GITHUB_TOKEN`?
Many development environments and GitHub Actions workflows inject `GITHUB_TOKEN` by default, but that token is normally scoped only for Git operations or GitHub API requests and lacks Copilot permissions. OpenCode v2.5.1 intentionally ignores generic `GITHUB_TOKEN` and—matching the GitHub Copilot CLI—recognizes only the dedicated `COPILOT_GITHUB_TOKEN` environment variable.
:::

Export the environment variable in your terminal (or add it to `~/.zshrc` / `~/.bashrc`):

```bash
export COPILOT_GITHUB_TOKEN="your-copilot-token"
```

Starting in **OpenCode v2.5.0**, connecting via `COPILOT_GITHUB_TOKEN` runs the exact same full account discovery flow as OAuth login:

1. Automatically queries `/copilot_internal/user` with your token to resolve the API endpoint for your plan
2. Fetches the complete live `/models` catalog available to your account (rather than falling back to a static snapshot)
3. Syncs Copilot Auto tier variant settings from `/meta`

Verify that OpenCode detects the environment variable:

```bash
opencode auth list
```

**What you should see**: `GitHub Copilot` appears in the output with source `COPILOT_GITHUB_TOKEN` and type `environment`.

---

## Choosing Models and Copilot Auto Tiers (v2.2.7 / v2.5.0)

Once connected, enter the following in OpenCode:

```text
/models
```

OpenCode builds the model catalog dynamically from your account's live `/models` response (visible models vary by subscription tier, organization policy, and region). The built-in v2.5.1 catalog spans major multi-vendor model families, such as:

| Model Family | Common Examples (Live `/models` Response Is Authoritative) | Automatic Protocol Routing |
| --- | --- | --- |
| **Copilot Auto** | `Auto` (Model ID: `github-copilot/auto`) | Dynamically dispatched by the `/auto` router |
| **Claude Series** | `claude-sonnet-5.5`, `claude-opus-5.5`, `claude-sonnet-4.6`, `claude-haiku-4.5` | `/v1/messages` (Anthropic protocol) |
| **GPT Series** | `gpt-6.2-sol`, `gpt-6.2-astra`, `gpt-6-luna`, `gpt-5.3-codex` | `/responses` (OpenAI Responses protocol) |
| **Gemini / Others** | `gemini-4-hydrogen`, `gemini-3.8-flash`, `grok-4.7`, `kimi-k3`, `mai-code-2` | `/chat/completions` or `/responses` |

::: tip Two Built-In Quality-of-Life Defaults
1. **Conflicting alias hidden automatically**: `gpt-5-chat-latest` only supports the Chat Completions endpoint and conflicts with Copilot's GPT-5 Responses routing, so OpenCode v2.5.1 hides it automatically in the Copilot catalog.
2. **Free session title generation**: If you have not assigned a dedicated model to the `title` agent, OpenCode automatically uses Copilot's free `gpt-4o-mini` utility path to generate session titles without burning premium model quota.
:::

### Using Copilot Auto and Its Three Tier Variants

::: info 🤔 What Is Copilot Auto?
**Auto** (`github-copilot/auto`) is a virtual routing model introduced in OpenCode v2.2.7 and enhanced in v2.5.0. Whenever your account's `/models` response includes models eligible for the Auto pool (flagged with `auto: true` or `billing.auto_discount`), **Auto** appears automatically in the model picker.

When you select **Auto**, OpenCode submits the current conversation messages (along with whether images are present) to Copilot's routing endpoint `POST <baseURL>/auto`. The server picks the underlying model for the session and returns a dedicated `Copilot-Session-Token` header so you directly receive the **Copilot Auto discount**. For some **Copilot Free** accounts where individual models may not be listed in the picker, `Auto` is the ready-to-use default entry point.
:::

Starting in **OpenCode v2.5.0**, selecting `Auto` opens a variant picker (`Select variant`), letting you switch between default mode and **three routing tiers** according to task complexity:

| Variant ID (Exact Source Name) | Description | Best For | CLI / Config Syntax |
| --- | --- | --- | --- |
| `Default` (omits `tier`) | Lets the Copilot router select automatically | Everyday mixed Q&A and coding | `github-copilot/auto` |
| `efficiency` | Efficiency-first tier | Quick questions, small code edits, conserving quota | `github-copilot/auto#efficiency` |
| `balance` | Balanced tier | Day-to-day feature work, code reviews, balanced cost/quality | `github-copilot/auto#balance` |
| `intelligence` | Intelligence-first tier | Complex architecture design, tricky bug hunts, deep multi-step reasoning | `github-copilot/auto#intelligence` |

#### Auto Routing Stickiness and Exact Fallback Rules

Knowing how Auto handles stickiness and fallbacks helps avoid surprises when switching tiers or hitting transient service issues:

1. **Pinned per session—re-routed in only 4 cases**:
   Once the router picks an underlying model, the session keeps reusing that model and `Copilot-Session-Token` (until 5 minutes before token expiry). OpenCode only calls `/auto` again when one of these 4 events occurs:
   - The session token is nearing expiry (refreshed 5 minutes early)
   - Context compaction runs on the session (the compaction call itself still uses the previous token; the next user message after compaction re-routes)
   - You explicitly switch the Auto tier variant (for example, from `efficiency` to `intelligence`)
   - You switch the currently active GitHub Copilot account
2. **Tier discovery and compatibility with older deployments**:
   OpenCode calls `GET <baseURL>/meta` to read the `auto.tiers` enabled for your account. If the backend is an older deployment returning `404` / `405` on `/meta`, or `/meta` has not finished loading yet, OpenCode falls back to presenting the standard three tiers `["efficiency", "balance", "intelligence"]`. If `/meta` explicitly reports that a tier is not enabled for your account, forcing it surfaces `Copilot Auto tier '<tier>' is not enabled for this account`.
3. **Fallback behavior on routing failure (explicit tier vs. default mode)**:
   - If the session already has a non-expired cached route, OpenCode reuses that route and token first, then retries `/auto` on the next request.
   - If no valid cache exists and you **explicitly specified a tier** (`efficiency`, `balance`, or `intelligence`), OpenCode **never silently downgrades** to another model—it fails immediately with `Copilot Auto could not select tier '<tier>'` so you don't unknowingly spend the wrong tier's quota.
   - If no valid cache exists and you are using **`Default` (no explicit tier)**, OpenCode falls back to the first model in the pool marked `is_chat_fallback`; if none is present, it falls back to the first model carrying `billing.auto_discount` (and retries routing after 5 minutes).

---

## v2.5.1 Under-the-Hood Enhancements: GPT-6.2 Caching & Oversized Request Recovery

In OpenCode v2.5.1, three under-the-hood improvements activate automatically whenever you run long sessions or newer GPT models through GitHub Copilot—no configuration required:

1. **GPT-6.2 Prompt Caching preservation**:
   On the Open Responses protocol (`/responses`), OpenCode places system prompts at the beginning of the `input` array as a `role: "developer"` message instead of using the top-level `instructions` field, because GPT-6.2 family models do not cache top-level `instructions`.
2. **Mid-session reasoning effort changes without breaking Prompt Cache**:
   While syncing remote Copilot models, OpenCode retains built-in catalog `compatibility` flags. For Copilot GPT models declaring `capabilities.reasoning.updates` (such as `gpt-6.2-sol` and `gpt-6-luna`), changing thinking depth mid-conversation (see [5.21 Thinking Depth Configuration](/en/5-advanced/21-thinking-depth)) freezes the initial `reasoning.effort` and appends a `configuration_update` item to the message stream, avoiding full history cache invalidation.
3. **Automatic recovery for Copilot HTTP 408 oversized requests & PDF capability calibration**:
   - When a session contains too many screenshots or grows overly large, the Copilot gateway may return **HTTP 408** with error code `user_request_timeout` (prompting `use a smaller request size`). OpenCode v2.5.0+ classifies this specifically as `payload-too-large` (while ordinary network 408 errors still retry as transient failures). Before the model begins streaming output, OpenCode **first trims older inline media attachments and retries**; if the payload still exceeds limits, it **automatically triggers context compaction and retries** (see [5.20 Context Compaction](/en/5-advanced/20-compaction)).
   - For models routed strictly through `/chat/completions` (such as Gemini models), OpenCode v2.5.0+ no longer advertises PDF input support—only Copilot models using `/v1/messages` (Claude) or `/responses` (GPT-5/6, etc.) send PDFs, preventing immediate gateway rejections.

---

## Send Your First Message (Verify Connection)

Select `Auto` (or any concrete model) in `/models`, return to the input box, and send:

```text
Hello, please introduce yourself
```

**What you should see**: The model streams a reply normally, and the top status bar displays your selected Copilot model (along with the active tier variant if you selected `Auto`).

---

## Checklist ✅

- [ ] `opencode auth list` or `/connect` shows `GitHub Copilot` as connected (`stored` or `environment`)
- [ ] `/models` displays live-synced Copilot models for your account (plus `Auto` and tier variants where supported)
- [ ] Sending your first message returns an AI response with no errors

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| Error `not signed up for GitHub Copilot` or `does not have GitHub Copilot access` | The account has not enabled Copilot, or the organization has not assigned a seat | Activate Copilot Free or a paid plan at `https://github.com/features/copilot/plans`, or ask your organization admin to assign a seat, then reconnect |
| Set `GITHUB_TOKEN`, but Copilot still does not connect | OpenCode intentionally ignores generic `GITHUB_TOKEN` | Export the dedicated `COPILOT_GITHUB_TOKEN` variable instead, then verify with `opencode auth list` |
| Error `Copilot Auto tier '...' is not enabled for this account` | Your subscription tier or organization policy has not enabled that Auto tier | Reopen `/models`, select `Auto`, and switch to `Default` or a tier enabled on your account |
| Error `Copilot Auto could not select tier '...'` when choosing an Auto tier | The `/auto` routing endpoint is temporarily unavailable or returned an unusable model, and explicit tiers do not silently downgrade | Retry shortly, switch to `Default`, or select a specific model directly (such as `claude-sonnet-5.5` or `gpt-6.2-sol`) |
| A specific premium model is missing from `/models` | Your plan tier does not include it, or your organization disabled that model policy | Check model policies in GitHub Copilot settings, upgrade your plan, or switch to `Auto` |
| GitHub Enterprise login fails | Selected `GitHub.com` instead of Enterprise, or entered an incorrect domain | Re-run `/connect`, choose `GitHub Enterprise`, and enter the exact domain (e.g., `company.ghe.com`) |
| Browser reports an invalid device code | The device code expired | Re-run `/connect` or `opencode auth login github-copilot` to obtain a fresh code and authorize promptly |

---

## Managing Multiple Accounts & Re-Authorizing

If a token expires, you want to switch between personal and work Copilot accounts, or you need to sign out completely, manage credentials using either option below:

**Option 1: Inside the TUI (Multi-Account Support)**

Run `/connect` and select **GitHub Copilot**. Once connected, OpenCode opens the account management view:

- Choose **Add account** to sign in to an additional Copilot account (for example, keeping both a `GitHub.com` account and a `GitHub Enterprise` account linked)
- Highlight an existing account and press Enter to make it active
- Use the footer keybinds to rename (`rename`) or remove an account (`remove account`)

**Option 2: Terminal CLI**

```bash
# Re-authenticate or add another account
opencode auth login github-copilot

# List all connected integrations and environment variable sources
opencode auth list

# Log out and remove stored Copilot credentials
opencode auth logout github-copilot
```

---

## Next Steps

- Return to [1.4 Model Connection Overview](/en/1-start/04-connect) to try another provider, or proceed to [2.1 Interface & Basic Operations](/en/2-daily/01-interface)

::: tip Need Help?
Stuck during setup? [Join the community](/en/community) and connect with 2,000+ fellow learners for real-time Q&A.
:::

---

## Appendix: Source Code References

<details>
<summary><strong>Click to expand source locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| OAuth Device Flow (`GitHub.com` / `GitHub Enterprise`) & `/copilot_internal/user` entitlement verification | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/github-copilot.ts#L59-L166) / [`#L531-L546`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/github-copilot.ts#L531-L546) | 59-166, 531-546 |
| Removal of generic `key` auth method, `COPILOT_GITHUB_TOKEN` env registration & `copilotToken()` lookup | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/github-copilot.ts#L296-L305) / [`#L548-L552`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/github-copilot.ts#L548-L552) | 296-305, 548-552 |
| Dynamic refresh of account endpoint, live `/models`, and `/meta` tier lists | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/github-copilot.ts#L184-L294) | 184-294 |
| Auto routing (`POST /auto`), `Copilot-Session-Token`, re-route triggers, and exact fallback logic | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/github-copilot.ts#L356-L468) | 356-468 |
| Hiding `gpt-5-chat-latest` and free `gpt-4o-mini` session title utility routing | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/github-copilot.ts#L347-L355) / [`#L472-L493`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/github-copilot.ts#L472-L493) | 347-355, 472-493 |
| `standardTiers` (`efficiency`/`balance`/`intelligence`), `/meta` discovery, and `autoModel()` builder | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/github-copilot/models.ts#L66-L97) / [`#L161-L185`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/github-copilot/models.ts#L161-L185) | 66-97, 161-185 |
| Multi-protocol dispatch (`/v1/messages`, `/responses`, `/chat/completions`), `compatibility` preservation, and disabling PDF on Chat | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/github-copilot/models.ts#L196-L291) | 196-291 |
| GPT-6.2 Prompt Caching (`role: "developer"`) and cache-preserving mid-session reasoning updates (`configuration_update`) | [`packages/ai/src/protocols/open-responses.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/protocols/open-responses.ts#L776-L786) / [`#L839-L855`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/protocols/open-responses.ts#L839-L855) / [`#L1581`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/protocols/open-responses.ts#L1581) | 776-786, 839-855, 1581 |
| Classifying Copilot HTTP 408 `user_request_timeout` as `payload-too-large` | [`packages/ai/src/provider-error.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/provider-error.ts#L72-L73) / [`#L270-L275`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/provider-error.ts#L270-L275) | 72-73, 270-275 |
| Automatic inline media trimming and compaction fallback retry on `payload-too-large` | [`packages/core/src/session/runner/step.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/step.ts#L243-L272) | 243-272 |
| SQLite credential store management, DB path resolution, and `/connect` TUI device-code/multi-account UI | [`packages/core/src/credential.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/credential.ts#L36-L81) / [`database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/database-path.ts#L4-L13) / [`dialog-integration.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-integration.tsx#L180-L312) | 36-81, 4-13, 180-312 |

**Key Constants & Functions**:
- `standardTiers = ["efficiency", "balance", "intelligence"]`: standard three-tier Copilot Auto variant IDs (fallback list when `/meta` returns 404/405 or has not finished loading)
- `CopilotModels.auto` = `"auto"`: virtual routing model ID (full reference `github-copilot/auto` or `github-copilot/auto#<tier>`)
- `COPILOT_GITHUB_TOKEN`: the sole Copilot-specific environment variable recognized (generic `GITHUB_TOKEN` is ignored)
- `utilityTitleModels = ["gpt-4o-mini"]`: free Copilot utility model for session title generation
- `copilotEntitlementError()` / `copilotToken()` / `routeFor()`: core functions for entitlement checks, credential lookup, and protocol routing

</details>
