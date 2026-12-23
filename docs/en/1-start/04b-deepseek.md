---
title: "Connect DeepSeek Flash and V4 Pro to OpenCode"
subtitle: "Verify a metered API connection and check usage"
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.4b"
duration: "10 min"
practice: "5 min"
level: "Beginner"
description: "Get a DeepSeek API key, connect deepseek-flash and deepseek-v4-pro in OpenCode, send your first prompt, and monitor metered usage."
tags:
  - Model
  - DeepSeek
  - API Key
prerequisite:
  - "1.2 Installation"
---

# Connect DeepSeek Flash and V4 Pro to OpenCode

> Estimated time: 5-10 minutes

A DeepSeek API key lets you use metered models. To try a free model first, see [Built-in Free Models](./04a-free-models).

If you haven't read "What is an API Key", we recommend going back to [1.4 Overview](./04-connect) to understand the concepts first.

---

## What You'll Be Able to Do

- Get a DeepSeek API Key
- Connect DeepSeek in OpenCode
- Send your first message and receive a response

---

## 🎒 Before You Start

- [ ] Completed [1.2 Installation](./02-install) and can run `opencode`
- [ ] Can access `https://platform.deepseek.com`

---

## Follow Along

### Step 1: Register a DeepSeek Account

Visit the [DeepSeek platform](https://platform.deepseek.com).

Click "Login/Register" in the top right corner, and follow the prompts to register with your phone number or email.

---

### Step 2: Get Your API Key

Open [API Keys](https://platform.deepseek.com/api_keys) in the console.

Create a new Key and **copy and save it immediately**.

::: warning Only shown once!
Most platforms only display the Key once. Once you close the window, you won't be able to see the complete Key again.

Please copy it to a safe place (password manager/notes) immediately. Don't share it in group chats, don't screenshot it, don't commit it to GitHub.
:::

---

<AdInArticle />

### Step 3. Check your API balance

Check the balance in your API console and review the [current prices](https://api-docs.deepseek.com/quick_start/pricing/). Cache hits and peak hours affect the bill. [Compare example costs](./04k-model-comparison) before deciding how much to spend.

---

### Step 4: Connect DeepSeek in OpenCode

Start OpenCode:

```bash
opencode
```

In the input box, enter:

```text
/connect
```

Select `DeepSeek` from the provider list, then paste your API Key.

After connecting, enter `/models` and select a model under `DeepSeek`. The [OpenCode v2.6.6 catalog](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/models-dev/snapshot.txt) lists `deepseek/deepseek-flash` and `deepseek/deepseek-v4-pro`. Run `opencode models` in your terminal for current IDs. The `opencode/` prefix identifies a separate provider.

---

### Step 5: Send Your First Message (Verify Success)

In the input box, enter:

```text
Hello, please introduce yourself
```

This request may incur charges. After you receive a response, check the selected model and usage in your DeepSeek console.

---

## Checklist ✅

- [ ] Sending messages receives AI responses
- [ ] No errors (such as `API key invalid` / `insufficient balance` / `connection timeout`)

---

## Common Issues

| Issue | Cause | Solution |
|-------|-------|----------|
| `API key invalid` | Key copied incorrectly or has extra spaces | Copy again, make sure there are no extra spaces |
| `insufficient balance` | Insufficient balance | Add credits in the console |
| `connection timeout` | Network fluctuation | Wait a moment and try again |

---

## Next Steps

- Go back to [1.4 Overview](./04-connect) to choose your next path, or proceed to [2.1 Interface & Basic Operations](../2-daily/01-interface)

::: tip Having issues?
[Ask the community](../community) with your OpenCode version, model ID and a sanitized error summary. Omit API keys and headers.
:::
