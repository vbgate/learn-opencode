---
title: "Connect GitHub Copilot: Auto Routing & Token Setup"
subtitle: "Reuse your existing subscription"
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.4j"
duration: "15 minutes"
practice: "5 minutes"
level: "Beginner"
description: "Learn to connect GitHub Copilot in OpenCode v2.6.4 via OAuth or COPILOT_GITHUB_TOKEN: Copilot Auto tiers, v2.6.4 image models, GPT-6.2 caching, 408 recovery."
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

In OpenCode `v2.6.4`, there are two ways to connect GitHub Copilot:

| Connection Method | Best For | Browser Required? | Notes |
| --- | --- | --- | --- |
| **Method 1: `/connect` OAuth Device Code Login (Recommended)** | Day-to-day development on a personal machine, switching between multiple accounts, GitHub Enterprise | ✅ Yes | Authorizes via a device code; credentials are stored in the local SQLite credential store |
| **Method 2: `COPILOT_GITHUB_TOKEN` Environment Variable (recognized since v2.4.0, fully discovered since v2.5.0)** | CI/CD, remote containers, headless servers, or script automation | ❌ No | Detected automatically once the variable is exported; since v2.5.0 it also loads the full Copilot model list, just like OAuth login |

If you haven't enabled Copilot yet (even the free Copilot Free tier can be activated on GitHub first), enable it first or head back to [1.4 Model Connection Overview](/en/1-start/04-connect) to pick a different model path.

---

## What You'll Learn

- Connect GitHub Copilot via `/connect` (OAuth device code) or the `COPILOT_GITHUB_TOKEN` environment variable
- Use **Copilot Auto** smart routing, switch between the `efficiency`, `balance`, and `intelligence` tier variants on demand, and take advantage of Auto discounts
- Understand OpenCode's multi-protocol routing for Copilot, GPT-6.2 Prompt Caching, and automatic recovery from HTTP 408 oversized requests, introduced in `v2.5.1` and still in effect in `v2.6.4`
- Understand how Copilot image models feed the native `generate_image` tool since `v2.6.4`: where the models come from, how requests are routed, and why they never show up in the chat model list
- Verify your connection and manage multiple Copilot accounts

---

## 🎒 Prerequisites

::: warning Prerequisites
- [ ] Completed [1.2 Installation](/en/1-start/02-install) and can run `opencode`
- [ ] A GitHub account with Copilot enabled (Copilot Free, Pro, Pro+, Business, or Enterprise all work)
- [ ] Terminal access to `github.com` and the Copilot API endpoints (if your network restricts access to GitHub, complete [1.3 Network Configuration](/en/1-start/03-network) first)
:::

---

## Method 1: OAuth Device Code Login via `/connect` (Recommended)

OpenCode removes the generic manual API key form for GitHub Copilot. Interactive login uses the official OAuth device code (Device Flow) method exclusively, supporting both the public `GitHub.com` cloud and `GitHub Enterprise` (data residency or self-hosted).

### Step 1: Verify Your Copilot Status

Open your GitHub Copilot settings page to confirm your account has Copilot enabled:

https://github.com/settings/copilot

In OpenCode `v2.6.4`, immediately after authorization completes, OpenCode requests `/copilot_internal/user` to check your account's `chat_enabled` status and dedicated API endpoint:

- If your account does not have Copilot enabled, OpenCode blocks login immediately and prompts you to activate Copilot Free at `https://github.com/features/copilot/plans` or ask your organization administrator for a seat.
- If you upgrade from an individual plan to Business or Enterprise, OpenCode re-reads your account's latest API endpoint on every refresh—no manual endpoint changes needed.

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

Next, OpenCode asks you to choose your GitHub deployment type (`Select GitHub deployment type`):

- **GitHub.com** (Public): Choose this for most individual and organization accounts
- **GitHub Enterprise** (Data residency or self-hosted): Choose this for dedicated enterprise domains or self-hosted instances, then enter your enterprise domain or full URL when prompted (for example, `company.ghe.com` or `https://company.ghe.com`)

---

### Step 3: Complete Browser Device Code Authorization

After you select a deployment type, OpenCode requests a device code from GitHub and displays the authorization URL and verification code:

```text
https://github.com/login/device
Enter code: XXXX-XXXX
Waiting for authorization…
```

**Steps**:

1. Press `c` to copy the device code in one keystroke (OpenCode automatically extracts the `XXXX-XXXX`-style verification code to your clipboard)
2. Press `Enter` (`o` in the legacy layout) to open the authorization page in your default browser; if your terminal cannot launch a browser, just copy the URL and open it manually
3. Paste the device code in your browser and click **Authorize** to complete authorization

::: info Where Are Credentials Stored?
OpenCode v2 persists OAuth credentials in a local SQLite database (`opencode.db` in the data directory by default; run `opencode debug paths` to see the `db` path) instead of the legacy v1 `~/.local/share/opencode/auth.json`. You can safely manage multiple Copilot accounts and switch between them at any time inside `/connect`.
:::

**What you should see**: Within a few seconds of clicking confirm in your browser, OpenCode shows a `Connected GitHub Copilot` success notification and automatically fetches the live model list for your account.

---

## Method 2: Connect via the `COPILOT_GITHUB_TOKEN` Environment Variable (Recognized Since v2.4.0, Fully Discovered Since v2.5.0)

If you run OpenCode in CI/CD pipelines, Docker containers, or on remote servers where going through the browser-based OAuth flow is impractical, you can connect directly through an environment variable.

::: info 🤔 Why `COPILOT_GITHUB_TOKEN` Instead of `GITHUB_TOKEN`?
Many development environments and GitHub Actions workflows inject `GITHUB_TOKEN` by default, but that token is usually scoped to Git read/write operations or API calls and does not grant Copilot access. OpenCode `v2.6.4` therefore deliberately does not read the generic `GITHUB_TOKEN`; matching the GitHub Copilot CLI, it recognizes only the dedicated `COPILOT_GITHUB_TOKEN` environment variable.
:::

Export the environment variable in your terminal (or add it to `~/.zshrc` / `~/.bashrc`):

```bash
export COPILOT_GITHUB_TOKEN="your-copilot-token"
```

This environment variable has been registered as a Copilot connection method since **OpenCode v2.4.0**, but up to v2.4.6 the account discovery flow still applied only to OAuth login. Only since **OpenCode v2.5.0** does OpenCode run the full account discovery flow—just as it does for OAuth login—when you connect with `COPILOT_GITHUB_TOKEN`:

1. Automatically queries `/copilot_internal/user` with the token to resolve the API endpoint for your current plan
2. Fetches the full live `/models` list available to your account (v2.4.x relied on the built-in catalog only and never fetched your account's live list)
3. Syncs the Copilot Auto tier variant configuration from `/meta`

Verify that the environment variable has been recognized:

```bash
opencode auth list
```

**What you should see**: The output lists `GitHub Copilot` with `COPILOT_GITHUB_TOKEN` in the source column and type `environment`.

---

## Choosing Models and Copilot Auto's Three Tier Variants (v2.2.7 / v2.5.0)

Once connected, enter the following in OpenCode:

```text
/models
```

OpenCode builds the model list dynamically from your account's live `/models` response (the models visible to you depend on your subscription tier, organization policy, and region). The built-in `v2.6.4` catalog (33 chat models) covers the major multi-vendor model families, for example:

| Model Family | Common Examples (Your Account's Live `/models` Response Is Authoritative) | Underlying Automatic Routing Protocol |
| --- | --- | --- |
| **Copilot Auto** | `Auto` (model ID: `github-copilot/auto`) | Dynamically dispatched by the `/auto` router |
| **Claude Series** | `claude-sonnet-5.5`, `claude-opus-5.5`, `claude-sonnet-4.6`, `claude-haiku-4.5` | `/v1/messages` (Anthropic protocol) |
| **GPT Series** | `gpt-6.2-sol`, `gpt-6.2-astra`, `gpt-6-luna`, `gpt-5.3-codex` | `/responses` (OpenAI Responses protocol) |
| **Gemini / Others** | `gemini-4-hydrogen`, `gemini-3.8-flash`, `grok-4.7`, `kimi-k3`, `mai-code-2` | `/chat/completions` or `/responses` |

::: tip Two Built-In Quality-of-Life Defaults
1. **Conflicting alias hidden automatically**: `gpt-5-chat-latest` only supports the Chat endpoint and conflicts with Copilot's GPT-5 Responses routing, so OpenCode `v2.6.4` hides it automatically in the Copilot catalog.
2. **Free session title generation**: If you have not assigned a dedicated model to the `title` agent, OpenCode automatically uses Copilot's free `gpt-4o-mini` utility path to generate session titles without burning premium model quota.
:::

### Using Copilot Auto and Its Three Tier Variants

::: info 🤔 What Is Copilot Auto?
**Auto** (`github-copilot/auto`) is a virtual routing model introduced in OpenCode v2.2.7 and enhanced in v2.5.0. Whenever your account's `/models` response includes models eligible for the Auto pool (flagged with `auto: true` or `billing.auto_discount`), **Auto** appears automatically in the model picker.

When you select **Auto**, OpenCode submits the current conversation messages (along with whether images are present) to Copilot's routing endpoint `POST <baseURL>/auto`. The server picks the underlying model for the session and returns a dedicated `Copilot-Session-Token` header so you directly receive the **Copilot Auto discount**. The model picker only shows models that your account's `/models` marks with `model_picker_enabled: true` (models whose policy is `disabled` are filtered out outright), so the models you can pick differ from plan to plan; if your account has few options (as with some Copilot Free accounts), `Auto` is often the ready-to-use entry point.
:::

Starting with **OpenCode v2.5.0**, selecting `Auto` opens a variant picker (`Select variant`), letting you switch between default mode and the **three tier variants** according to task difficulty:

| Variant ID (Exact Source Name) | Description | Best For | CLI / Config Syntax |
| --- | --- | --- | --- |
| `Default` (omits `tier`) | Lets the Copilot router select automatically by default | Everyday mixed Q&A and coding | `github-copilot/auto` |
| `efficiency` | Efficiency-first tier | Simple questions, quick small code edits, conserving quota | `github-copilot/auto#efficiency` |
| `balance` | Balanced tier | Day-to-day feature development, code reviews, balanced cost/performance | `github-copilot/auto#balance` |
| `intelligence` | Intelligence-first tier | Complex architecture design, tricky bug hunts, long multi-step reasoning | `github-copilot/auto#intelligence` |

#### Auto Routing Stickiness and Exact Fallback Rules

Knowing how Auto handles stickiness and fallbacks helps avoid confusion when switching tiers or hitting transient service issues:

1. **Pinned per session—re-routed in only 4 cases**:
   Once the router picks an underlying model, the session keeps reusing that model and `Copilot-Session-Token` (until 5 minutes before token expiry). OpenCode only calls `/auto` again when one of these 4 events occurs:
   - The session token is nearing expiry (refreshed 5 minutes early)
   - Context compaction runs on the session (the compaction request itself still uses the previous token; the next message after compaction is re-routed)
   - You explicitly switch the Auto tier variant (for example, from `efficiency` to `intelligence`)
   - You switch the currently active GitHub Copilot account
2. **Tier discovery and compatibility with older deployments**:
   OpenCode calls `GET <baseURL>/meta` to read the `auto.tiers` actually enabled for your account. If the backend is an older deployment returning `404` / `405` on `/meta`, or `/meta` has not finished loading yet, OpenCode falls back to presenting the standard three tiers `["efficiency", "balance", "intelligence"]`. If `/meta` explicitly reports that a tier is not enabled for your account, forcing it surfaces `Copilot Auto tier '<tier>' is not enabled for this account`.
3. **Fallback behavior on routing failure (explicit tier vs. default mode)**:
   - If the session already has a non-expired cached route and neither the tier nor the account has changed, OpenCode reuses that route and token first, then retries `/auto` on the next request.
   - If no valid cache exists and you **explicitly specified a tier** (`efficiency`, `balance`, or `intelligence`), OpenCode **never silently downgrades** to another model on routing failure—it fails immediately so you don't unknowingly spend the wrong tier's quota: if the routing request fails or times out, it reports `Copilot Auto could not select tier '<tier>'`; if the router picks a model that is not in your account's available list, it reports `Copilot Auto tier '<tier>' selected an unavailable model`.
   - If no valid cache exists and you are using **`Default` (no explicit tier)**, OpenCode falls back to the first model in the pool marked `is_chat_fallback`; if none is present, it falls back to the first model carrying `billing.auto_discount` (and retries routing after 5 minutes).

---

## v2.5.1 Under-the-Hood Enhancements: GPT-6.2 Caching & Oversized Request Recovery

Since OpenCode `v2.5.1` (still true in `v2.6.4`), three under-the-hood improvements activate automatically whenever you run long sessions or newer GPT models through GitHub Copilot—no configuration required:

1. **GPT-6.2 Prompt Caching preservation**:
   On the Open Responses protocol (`/responses`), OpenCode places system prompts at the beginning of the `input` array as a `role: "developer"` message instead of using the top-level `instructions` field, because GPT-6.2 family models do not cache top-level `instructions`.
2. **Mid-session reasoning effort changes without breaking Prompt Cache**:
   While syncing remote Copilot models, OpenCode retains built-in catalog `compatibility` flags. For Copilot GPT models declaring `capabilities.reasoning.updates` (such as `gpt-6.2-sol` and `gpt-6-luna`), changing thinking depth mid-conversation (see [5.21 Thinking Depth and Reasoning Variants](/en/5-advanced/21-thinking-depth)) freezes the initial `reasoning.effort` and appends a `configuration_update` item to the message stream, so the cached history is not invalidated and recomputed.
3. **Automatic recovery for Copilot HTTP 408 oversized requests & PDF capability calibration**:
   - When a session carries too many screenshots or the context grows too large, the Copilot gateway may return **HTTP 408** with error code `user_request_timeout` (suggesting `use a smaller request size`). OpenCode v2.5.0+ classifies it precisely as `payload-too-large` (ordinary network 408s still retry as transient errors). Before the model starts producing output, OpenCode **first trims older inline media attachments and retries**; if the request still exceeds the limit, it then **automatically triggers context compaction and retries** (see [5.20 Context Compaction](/en/5-advanced/20-compaction) for how this works).
   - For models routed only through `/chat/completions` (such as the Gemini family), OpenCode v2.5.0+ no longer wrongly advertises PDF input support; only Copilot models routed through `/v1/messages` (Claude) and `/responses` (GPT-5/6 and others) send PDFs, avoiding outright gateway rejections.

---

<AdInArticle />

## Generating Images with Copilot Image Models (New in `v2.6.4`)

Since `v2.6.4`, the image models in your GitHub Copilot account can also plug into OpenCode's native `generate_image` tool (text-to-image, and image-to-image when the model itself declares an edit endpoint). All the rules live in the Copilot plugin and `github-copilot/models.ts`:

| Question | `v2.6.4` Rule |
| --- | --- |
| Which models count as image models | Entries in your account's live `/models` response where `capabilities.type` is `image`, `policy.state` is not `disabled`, and `supported_endpoints` includes `/v1/images/generations` |
| Are there any built-in image models | No. All 33 `github-copilot` models in the `v2.6.4` built-in catalog are of type `chat`; image models come only from your account's live list |
| Can it do image-to-image | Only models whose `supported_endpoints` also includes `/v1/images/edits` declare image input (`input: ["text", "image"]`) and accept reference images; otherwise input is `["text"]` only |
| Which route requests take | The `images` route: the package is `@opencode/ai/providers/openai-compatible/images` and `baseURL` is `<root URL>/v1` (Copilot mounts the Images API under `/v1`, while `/responses` and `/chat/completions` live at the root path) |
| Request headers | Image models attach `User-Agent` and `X-GitHub-Api-Version` directly, because `generate_image` runs outside a session and bypasses the `http.request` hook; the Bearer token is filled in by the model resolver |
| Do they appear in the chat model picker | No. Image models are constructed as `type: "image"`, and the model service keeps non-chat models separated by type; Auto's routing pool (`filter(isChat)`) and the free title model selection also accept chat models only |

How to use it: simply say "Use Copilot to draw a 16:9 …" in the conversation, or pin it as the default image generation model in `opencode.json`:

```json
{
  "experimental": {
    "image_generate": {
      "model": "github-copilot/<your-image-model-id>"
    }
  }
}
```

Image models never appear in the chat `/models` list. To check whether your account has any and what their model IDs are, ask the AI to "list the available image generation models" (it queries by `type: "image"` through the `models` tool), or call `GET /api/model?types=image`. For the full set of image generation parameters (reference images, aspect ratio, resolution, background job progress), see [2.1d Multimodal Conversations & Interactive Publishing](/en/2-daily/01d-images).

---

## Send Your First Message (Verify Connection)

Select `Auto` (or any specific model) in `/models`, return to the input box, and send:

```text
Hello, please introduce yourself
```

**What you should see**: The model streams a reply normally, and the top status bar displays your selected Copilot model (along with the tier variant if you selected an `Auto` variant).

---

## Checklist ✅

- [ ] `opencode auth list` or `/connect` shows `GitHub Copilot` as connected (`stored` or `environment`)
- [ ] `/models` displays live-synced Copilot models for your account (plus `Auto` and tier variants where supported)
- [ ] You know that Copilot image models in your account can be used directly by `generate_image` and never appear in the chat `/models` list
- [ ] Sending your first message returns an AI response with no errors

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| Error `not signed up for GitHub Copilot` or `does not have GitHub Copilot access` | The account has not enabled Copilot, or the organization has not assigned a seat | Activate Copilot Free or a paid plan at `https://github.com/features/copilot/plans`, or ask your organization admin to assign a seat, then reconnect |
| Set `GITHUB_TOKEN`, but Copilot still does not connect | OpenCode intentionally ignores the generic `GITHUB_TOKEN` | Export the dedicated `COPILOT_GITHUB_TOKEN` variable instead, then verify with `opencode auth list` |
| Error `Copilot Auto tier '...' is not enabled for this account` | Your subscription tier or organization policy has not enabled that Auto tier | Reopen `/models`, select `Auto`, and switch to `Default` or a tier enabled on your account |
| Error `Copilot Auto could not select tier '...'` or `Copilot Auto tier '...' selected an unavailable model` when specifying an Auto tier | The former means the `/auto` routing request failed or timed out; the latter means the router picked a model that is not in the available models of your current account; explicit tiers never silently downgrade | Retry shortly, switch to `Default`, or select a specific model directly (such as `claude-sonnet-5.5` / `gpt-6.2-sol`) |
| A specific premium model is missing from `/models` | Your plan tier does not include it, or your organization disabled that model policy | Check model policies in GitHub Copilot settings, upgrade your plan, or switch to `Auto` |
| Copilot is connected, but the AI says no image generation model is available | Your account's `/models` has no image models, or that model's policy is disabled; the built-in catalog does not include Copilot image models either | Ask the AI to "list the available image generation models" (query by `type: "image"`), or call `GET /api/model?types=image` to confirm |
| You want to edit with a reference image, but the AI says the model does not accept input images | That image model's `supported_endpoints` does not include `/v1/images/edits`, so it declares text input only | Switch to a model that declares the edit endpoint, or stick to text-to-image |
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

> Baseline version: OpenCode `v2.6.4` (commit `a448ad5c1c124f63b3395a2099a9f19269282247`)

| Feature | File Path | Lines |
| --- | --- | --- |
| OAuth device code login flow (`GitHub.com` / `GitHub Enterprise`) and `/copilot_internal/user` verification | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L59-L166) / [`#L546-L561`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L546-L561) | 59-166, 546-561 |
| Removal of the generic `key` method, `COPILOT_GITHUB_TOKEN` environment variable registration, and `copilotToken()` lookup | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L296-L305) / [`#L563-L567`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L563-L567) | 296-305, 563-567 |
| Dynamic refresh of the account endpoint, live `/models`, and `/meta` tier lists (OAuth login and env-token connections share the same flow) | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L184-L294) / [`credential-settings.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/credential-settings.ts#L8-L20) | 184-294, 8-20 |
| Auto routing (`POST /auto`), `Copilot-Session-Token`, re-route conditions, and exact fallback logic | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L367-L480) | 367-480 |
| Hiding `gpt-5-chat-latest` and the free `gpt-4o-mini` session title utility call | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L358-L366) / [`#L484-L508`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L484-L508) / [`#L597-L599`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L597-L599) | 358-366, 484-508, 597-599 |
| `standardTiers` (`efficiency`/`balance`/`intelligence`), `/meta` discovery, and the `autoModel()` builder | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L67-L98) / [`#L173-L197`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L173-L197) | 67-98, 173-197 |
| Available-model filtering (models with `policy` set to `disabled` are dropped outright; image models and chat models are evaluated separately) and picker visibility (`model_picker_enabled`) | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L199-L216) / [`#L305`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L305) | 199-216, 305 |
| Auto variant picker (`Select variant` opens automatically after selecting a model with variants; the `Default` entry clears the variant) and `provider/model#variant` reference resolution | [`dialog-model.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/dialog-model.tsx#L44-L57) / [`dialog-variant.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/dialog-variant.tsx#L12-L41) / [`packages/schema/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/model.ts#L32-L40) | 44-57, 12-41, 32-40 |
| Multi-protocol dispatch (`/v1/messages`, `/responses`, `/chat/completions`, plus `images` added in `v2.6.4`), `compatibility` preservation, and disabling PDF on Chat | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L222-L339) | 222-339 |
| `v2.6.4` image model check `usableImage()` (type `image`, includes `/v1/images/generations`, policy not disabled) and `isChat()` | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L118-L120) / [`#L199-L206`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L199-L206) | 118-120, 199-206 |
| Image model construction: `type: "image"`, image input declared based on `/v1/images/edits`, `enabled: true` but excluded from the chat picker | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L256-L276) | 256-276 |
| `Endpoint` gains `images`, `PACKAGES.images`, and `routeFor()` adds the `/v1` prefix to Images / Messages | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L314-L332) | 314-332 |
| Plugin side: image models merge in `imageHeaders` (`User-Agent`, `X-GitHub-Api-Version`); without a live list, routing falls back to `images` based on the models.dev type | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L311-L323) / [`#L332-L350`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L332-L350) | 311-323, 332-350 |
| Auto routing result validation, the fallback pool, and title model candidates are all filtered through `isChat` | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L419) / [`#L438-L440`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L438-L440) / [`#L494-L497`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L494-L497) | 419, 438-440, 494-497 |
| `v2.6.4` changelog: GitHub Copilot image model support | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L29) | 29 |
| GPT-6.2 Prompt Caching (`role: "developer"`) and cache-preserving mid-session reasoning effort changes (freezes the top-level effort and inserts `configuration_update`) | [`packages/ai/src/protocols/open-responses.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/protocols/open-responses.ts#L858-L869) / [`#L701`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/protocols/open-responses.ts#L701) / [`#L933-L947`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/protocols/open-responses.ts#L933-L947) / [`#L1713`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/protocols/open-responses.ts#L1713) / [`effort-updates.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/effort-updates.ts#L21-L26) | 858-869, 701, 933-947, 1713, 21-26 |
| Where `capabilities.reasoning.updates` comes from: the built-in catalog declares `effort_updates` per API, which is mapped to a model capability via `compatibility.supportsEffortUpdates` | [`packages/core/src/models-dev.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/models-dev.ts#L490-L493) / [`model-resolver.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/model-resolver.ts#L325-L330) | 490-493, 325-330 |
| Copilot HTTP 408 `user_request_timeout` classified as `PayloadTooLarge`; ordinary 408 classified as a retryable `AIError.Provider` (`problem: "internal"`) | [`packages/ai/src/provider-error.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/provider-error.ts#L62-L63) / [`#L274-L279`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/provider-error.ts#L274-L279) / [`#L319-L330`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/provider-error.ts#L319-L330) / [`packages/ai/src/schema/errors.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/schema/errors.ts#L82-L89) / [`#L145-L155`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/schema/errors.ts#L145-L155) | 62-63, 274-279, 319-330, 82-89, 145-155 |
| `payload-too-large` automatically trims inline media, then falls back to context compaction and retries | [`packages/core/src/session/runner/step.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/runner/step.ts#L253-L282) | 253-282 |
| SQLite credential store management, database path, and `/connect` TUI device-code / multi-account interactions | [`packages/core/src/credential.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/credential.ts#L36-L81) / [`database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/database-path.ts#L4-L13) / [`debug/paths.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) / [`dialog-integration.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/dialog-integration.tsx#L206-L356) / [`#L77`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/dialog-integration.tsx#L77) / [`#L798-L828`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/dialog-integration.tsx#L798-L828) / [`#L889`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/dialog-integration.tsx#L889) / [`#L1450`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/dialog-integration.tsx#L1450) | 36-81, 4-13, 8-23, 206-356, 77, 798-828, 889, 1450 |
| CLI `opencode auth list / login / logout` command definitions, Copilot grouped under `Popular`, and the three-column `Integration / Source / Type` output of `auth list` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/commands.ts#L189-L218) / [`handlers/auth/login.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/handlers/auth/login.ts#L21-L30) / [`handlers/auth/list.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/cli/src/commands/handlers/auth/list.ts#L36-L50) | 189-218, 21-30, 36-50 |
| The `github-copilot` entry in the built-in models.dev catalog (name, `env: ["COPILOT_GITHUB_TOKEN"]`, all 33 models being chat models, and the API each one uses) | [`packages/core/src/models-dev/snapshot.txt`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/models-dev/snapshot.txt#L1) | 1 (single-line JSON) |

**Key Constants & Functions**:
- `standardTiers = ["efficiency", "balance", "intelligence"]`: standard three-tier Copilot Auto variant IDs (fallback list when `/meta` returns 404/405 or has not finished loading)
- `CopilotModels.auto` = `"auto"`: virtual routing model ID (full reference `github-copilot/auto` or `github-copilot/auto#<tier>`)
- `COPILOT_GITHUB_TOKEN`: the sole Copilot-specific environment variable recognized (generic `GITHUB_TOKEN` is ignored)
- `utilityTitleModels = ["gpt-4o-mini"]`: Copilot's free utility model for session title generation
- `OAUTH_CODE = /[A-Z0-9]{4}-[A-Z0-9]{4,5}/`: regex the TUI uses to extract the device code from the authorization instructions; the code copied when you press `c` is exactly this verification code
- `copilotEntitlementError()` / `copilotToken()` / `routeFor()`: core functions for subscription entitlement checks, credential lookup (OAuth reads `refresh`; an env token arrives as `key`), and protocol routing
- `usableImage()` / `usableChat()` / `isChat()`: `v2.6.4` evaluates image models and chat models in your account's `/models` separately; `isChat()` is simply `capabilities.type !== "image"`, and Auto routing and title generation only accept the chat models it filters in

**Version Attribution (Verified by Comparing Adjacent Tags)**:
- Auto routing (`POST /auto`, `Copilot-Session-Token`, the `auto_discount` model pool): present since v2.2.7, absent in v2.2.6
- `COPILOT_GITHUB_TOKEN` connection method: registered since v2.4.0; from v2.4.0 to v2.4.6 account discovery applied to OAuth only, and since v2.5.0 it runs full discovery following the introduction of `copilotToken()`
- Auto tiers (`standardTiers`, `loadTiers` reading `/meta`), 408 `user_request_timeout` classification, and disabling PDF on the Chat route: present since v2.5.0, absent in v2.4.2
- Copilot image models (`usableImage()`, the `images` route, `isChat` filtering): present since v2.6.4; `models.ts` in v2.6.3 has no `usableImage` yet

</details>
