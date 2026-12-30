---
title: "5.20 Context Compaction"
subtitle: "Smart Management for Extra-Long Conversations"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.20"
duration: "22 minutes"
level: "Advanced"
description: "Learn OpenCode context compaction: Context %, thresholds, v2.6 Claude/GPT caps, compaction config, background and idle compaction, media recovery, /compact."
tags:
  - "context"
  - "compaction"
  - "model configuration"
prerequisite:
  - "5.1a Configuration Basics"
  - "2.1 Interface and Basic Operations"
---

# 5.20 Context Compaction

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/compaction-notes.mini.webp" 
      alt="Context Compaction Study Notes" 
      data-zoom-src="/images/5-advanced/compaction-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

> When a conversation gets too long, OpenCode automatically compacts earlier messages to free up room and keep the conversation going.

::: info Version Covered in This Guide
Every threshold, config option, and shortcut in this article has been checked against the OpenCode `v2.6.3` source. The v1-era `compaction.prune` and `compaction.reserved` settings and two environment variables have changed; see "Advanced Configuration" below for how to migrate.
:::

## What You'll Learn

- Understand what context compaction is, and why it has to exist
- See how the TUI's "Context X% used" figure is calculated, and where it diverges from the real trigger threshold
- Learn to run `/compact` at the right moment, and read the effect it has
- Explain what the default caps for 1M-window Claude models and for GPT models accessed directly through OpenAI have been since `v2.6`, why they were set that way, and how to opt out
- Control "when to compact" and "how much original text to keep" with `compaction.buffer` and `keep.tokens`
- Know when background compaction gets a head start, and what turning it off saves—and what it costs you
- Follow the automatic recovery order: "trim old attachments first, compact second"
- Customize a model's context window size

---

## Your Current Challenges

- Halfway through a conversation, you suddenly hit a `context_length_exceeded` error
- You don't know how the "Context 85% used" figure on the right side of the TUI is calculated
- You want to clean up old messages by hand, but you're afraid of losing important context
- With the same model, why do other people get longer conversations?
- You're on a 1M-window Claude model, yet it auto-compacts at a mere 300-odd thousand tokens?
- Near the limit, every message you send stalls for half a minute on "Compaction"
- You paste a few screenshots and the model immediately returns 413 or a request timeout, and the conversation can't continue

---

## When to Use This

- When you need: long debugging or refactoring sessions where the conversation has piled up a lot of history
- And you don't want: to be forced to restart the conversation because the context limit was exceeded
- When the model errors out: with `context_length_exceeded`, or HTTP 413

---

## Core Concepts

### What Is a Context Window?

Every LLM has a **Context Window** that limits the maximum number of tokens the model can "see" at one time. Beyond that limit, the model can no longer process new requests.

**Key concepts**:
- **Context**: total size of the context window
- **Input tokens**: text sent to the model (user messages + system prompt + tool call results)
- **Output tokens**: the replies the model generates
- **Cache tokens**: tokens cached when Prompt Caching is used

### What Does Compaction Do?

OpenCode's compaction boils down to one core action: **replacing the old conversation with a far smaller summary**. Broken down, it happens in three steps:

1. **Summarize**: sends the conversation together with a fixed summarization prompt to the model, which produces a sectioned summary with the fixed sections `Objective`, `Requirements`, `Decisions`, `Work State`, `Next Move`, `Relevant Files`, and `Important Context`
2. **Keep**: the most recent `keep` tokens (15,000 by default) stay out of the summary; their original text sits beside the summary, so the model can still read what you just said word for word
3. **Checkpoint**: the summary and the retained original text are combined into a single `compaction` message. Every later request begins with it, followed only by new messages:

```text
<conversation-checkpoint>
  <summary>...structured summary...</summary>
  <recent-context>...original text of the most recent turns...</recent-context>
</conversation-checkpoint>
[new messages from here on]
```

::: warning The v1 "Prune" Step Is Gone
The trimming step from older tutorials ("keep the last 40,000 tokens of tool output") and the `compaction.prune` switch no longer exist in v2.6.3. If `prune` is in your config, it is ignored with the notice `omitted unsupported legacy setting`.
:::

::: details Models That Support "Native Compaction" Take a Different Path
When a model's `compaction` setting is `{ "type": "native" }`, OpenCode doesn't write a summary; it calls the provider's own compaction capability instead and gets back a compacted stretch of the context window. In the TUI this row shows as `Provider compaction`, and the background summaries described below don't apply to it either.
:::

---

## Deep Dive: How It Works

### How Is the Context Percentage Calculated?

The formula behind the "Context X% used" readout on the right side of the TUI:

```text
tokens = input + output + reasoning + cache.read + cache.write
percentage = round(tokens / model.limit.context × 100)
```

**Token types included**:
- `input`: tokens fed into the model
- `output`: tokens the model produces
- `reasoning`: the thinking process of reasoning models (such as Claude Thinking)
- `cache.read`: tokens read from the cache
- `cache.write`: tokens written to the cache

These numbers are taken from **the last AI reply carrying usage information after the most recent compaction**, so right after a compaction the token count and percentage in the sidebar disappear for a while, reappearing only after the next AI reply.

::: tip The Percentage Isn't "How Much Room Is Left Before Compaction"
The sidebar percentage is computed against the model's `context` window, but the auto-compaction threshold is computed against the "input window": `min(limit.input, limit.context)`. On models where those two values differ, the sidebar number lies to you. GPT-5.2, for example, lists `context` 400,000 and `input` 272,000, and auto-compaction has already triggered by the time the sidebar shows only about 58%.
:::

### When Does Auto-Compaction Trigger?

The decision logic lives in `calculateCeiling()` and `due()` in `packages/core/src/session/compaction.ts`:

```text
window    = min(limit.input, limit.context)             # Input window
buffer    = max(floor(window × 15%), at least 16,000)   # When no buffer is configured
threshold = window - buffer
trigger   = measured + estimated ≥ threshold
```

- `measured`: the usage the provider actually reported in the last AI reply (`input + cache.read + cache.write + output + reasoning`)
- `estimated`: messages added since then that the provider hasn't seen yet, estimated locally by OpenCode
- The 16,000 floor applies only when the window is at least 32,000

**Example calculations**:

| Model | window | Buffer | Threshold |
| --- | --- | --- | --- |
| Claude Opus 4.5 (200,000) | 200,000 | max(30,000, 16,000) = 30,000 | **170,000** |
| GPT-5.2 (context 400,000, input 272,000) | 272,000 | max(40,800, 16,000) = 40,800 | **231,200** |
| Small-window model (100,000) | 100,000 | max(15,000, 16,000) = 16,000 | **84,000** |

**Three ways compaction gets triggered**:

| Trigger | When | What It Does |
| --- | --- | --- |
| `auto` | Right before each request is sent, once usage reaches the threshold | Normal compaction; if a background-written summary is on hand, it is swapped in directly |
| `overflow` | The provider rejects the request: the context is too long, or the request body is too large and trimming attachments didn't fix it | Compacts immediately: the conversation is rewritten as plain text, with the initial budget pressed down to 85% of the rejected request's estimated size; if the summary request is still rejected, it shrinks step by step to 85%, 70%, 50%, and 35% relative to that rejected attempt—up to 4 times |
| `manual` | You run `/compact` | Normal compaction, regardless of the threshold |

::: warning With Auto-Compaction Off, an Overflow Won't Rescue Itself Either
After `compaction.auto` is set to `false`, only `manual` can trigger compaction; `overflow` is switched off along with it. On a context overflow, the error surfaces directly, and you have to run `/compact` by hand and then resend.
:::

**Why leave a buffer?** The source comments give two reasons: the buffer is space shared by "the last reply before compaction" and "the summary request itself"; and the 15% share also absorbs spikes where a single step jumps past the threshold (in real sessions, p99 growth in one step is about 22k tokens), letting the entire conversation be resent as-is and keep hitting the prompt cache.

Models with unknown window sizes (neither `context` nor `input` in the catalog) have an infinite threshold and never auto-trigger; they compact only after the provider rejects a request. When that does happen, the summary request sizes its target against an assumed window of 200,000 (`UNKNOWN_WINDOW`).

### Since v2.6: Long-Context Models Are Capped Earlier by Default

Before `v2.6.0`, 1M-window Claude models didn't auto-compact until roughly 850,000 tokens. But Claude resends the entire conversation on every step, and Anthropic bills every token: a session allowed to grow to 850k spends roughly twice as much context per step as one compacted at around 367k. Anthropic's own default for these models is also to compact at 367k. So OpenCode uses two built-in plugins to align the default caps with the official ones:

| Model | Default Cap | Auto-Compaction Threshold | Basis |
| --- | --- | --- | --- |
| Claude models with a window larger than 432k (all Providers, including Claude Agent subscriptions) | `context` = `432,000` | **`367,200`** | Built-in plugin `opencode.provider.claude-context-caps` |
| GPT-6.1+ Sol / Terra through a direct OpenAI API Key | `input` = `500,000` | **`425,000`** | Built-in plugin `opencode.provider.openai-context-caps` |
| Earlier Sol / Terra models (such as GPT-6 Sol, GPT-5.6 Sol) and all Astra models | `input` = `272,000` | **`231,200`** | Same as above |
| Other pay-as-you-go GPT models (such as GPT-5.4, GPT-5.5, on any Provider) | The first pricing step-up point in the catalog (`272,000` in the `v2.6.3` snapshot) | **`231,200`** | Same as above |

The threshold is still "the cap minus a 15% buffer": 432,000 × 85% = 367,200, and 500,000 × 85% = 425,000. Three points to note:

- **The Claude cap only changes `context`**: For Claude models whose catalog entry has no `input`, the input window simply equals 432,000; when a model ships with its own `input` of 432,000 or less, the plugin leaves it alone.
- **The OpenAI cap writes both `input` and `context`** (pressing `context` down to within `input + output`). Subscribers signed in through ChatGPT / Codex are likewise split into 272k and 500k by "before or after 6.1".
- **Compacting earlier saves the money spent resending on every step**: When GPT-6.1+ Sol is used through the direct API, everything above 272k is still billed at long-context rates.

**How to opt out of the default caps**: disable the corresponding built-in plugin by id in `plugins`, and the original window from the model catalog takes effect again:

```jsonc
// opencode.json
{
  // Write one or both, as needed
  "plugins": ["-opencode.provider.claude-context-caps", "-opencode.provider.openai-context-caps"]
}
```

You can also configure `limit` for a model by hand (see "Customize Model Context Limits" below): the caps only rewrite a model's window when it is larger than the default cap, so a window you configure that does not exceed the default cap (for example, because you want a certain model to compact earlier) is kept as-is. To enlarge a window beyond the default cap, your only option is to disable the corresponding plugin.

### The Compaction Flow, Step by Step

#### Step 1: Due Check

Right before each request is sent, the runner estimates current usage. Below the threshold, the request goes out as usual; at the threshold, compaction begins. If a background-written summary is on hand and it still describes the current conversation, it is swapped in directly—at most waiting for it to finish writing.

#### Step 2: Pick a Model and Send the Summary Request

- By default the summary uses the current conversation's model; if a `model` is configured for the built-in `compaction` Agent, that one is used instead (see "Use a Cheaper Model for Summaries" below)
- The request sends the whole conversation as-is wherever possible, so the prompt cache can be reused; when it won't fit in the window, only the history before the retained portion is sent
- The summary prompt requires the model to output in a fixed template and forbids tool calls. If the reply contains none of the template headings, the model gets one reminder; only if it still doesn't make the grade does compaction count as failed

#### Step 3: The Conversation Is So Big That Even the Summary Request Is Rejected

OpenCode rewrites the conversation into a plain-text transcript (without media or the thinking process) and **shortens it level by level, starting from the oldest turn**: first it brings the turns down to Level 1 one by one; if it still won't fit, it raises them to Level 2 starting from the oldest, and so on:

| Level | How It Shortens |
| --- | --- |
| 1 | Tool outputs are truncated, keeping only the first and last 1,000 characters each (2,000 in total) |
| 2 | Tool outputs are removed, and tool arguments are truncated too |
| 3 | Only what the user said is kept (truncated as well) |
| 4 | The whole turn is omitted (the latest turn is never omitted) |

#### Step 4: Generate the Checkpoint

- The summary is written into a `compaction` message, and `metadata.keepID` records which message the retained original text starts from
- From then on, loading history reads only from this checkpoint, and the original text of the retained portion is spliced back in on the fly according to `keepID`
- Not a single old message is deleted from the database

**Important clarification** (easy to misunderstand):

| Scenario | Can the Original Conversation Be Seen? |
| --- | --- |
| Scrolling back through the UI | ✅ Yes (not deleted from the database) |
| Sent to the model | ❌ No (the original text before the checkpoint is no longer sent) |

Compaction **does not delete historical messages from the database**; it only affects **the context sent to the model**. You can scroll back through the complete history at any time.

### Background Compaction: So Your Next Message No Longer Stalls

`compaction.background` has been on by default since v2.3.1.

::: info 🤔 What Is Background Compaction?
Writing a summary takes 30–60 seconds. If it only starts once the threshold is reached, you can do nothing but wait after sending a message. Background compaction moves this step earlier: as the threshold nears, the summary is written in the background and stored, then swapped in directly when the moment actually comes.
:::

**When it starts** (`precompute()` in the source):

| Condition | Details |
| --- | --- |
| Fewer than 60,000 tokens from the threshold | The constant `PRECOMPUTE_LEAD`. On small windows, this lead is at most half of the room left in the current turn |
| The moment is "right before sending a request" or "right after a turn ends" | Work starts while the session is idle, giving the summary time to finish |
| The cache of the latest reply is still fresh | It doesn't start if fewer than 30 seconds remain of the default 5-minute cache lifetime, nor if the model was just switched |

**Why it's on by default**: a background summary only covers "the part of the conversation the provider just processed", reading from the prompt cache. Once written, the summary isn't swapped in right away, because swapping it in immediately would rewrite the request prefix and invalidate the cache for every step after that.

**Which summaries end up wasted**:

| Situation | Outcome |
| --- | --- |
| Too much new content is added after the summary (more than 40% of the compaction budget) | Discarded and rewritten from the latest history |
| The history changed: messages undone or reverted, or another compaction happened in between | Invalidated |
| Switching to a model that uses native compaction | Invalidated |
| 2 cumulative failures since the last compaction | No more background summaries until the next compaction |
| The session ends before the threshold is reached | Nobody has a use for that summary |

**Cost trade-off**:

| | On (default) | Off |
| --- | --- | --- |
| The moment the threshold is hit | Almost no wait—at most waiting for the background summary to wrap up | Waiting 30–60 seconds on the spot |
| Tokens | The ones that get used are no loss: the summary request has to read through the conversation anyway, and it reads from cache. The loss is the wasted ones—**billed as soon as they're written, paid for even if never used** | Paid once, only when compaction actually happens |
| Best for | Long sessions, flat-rate subscriptions, aversion to stalls | Pay-as-you-go billing, shorter sessions, the habit of starting a new session when it's nearly full |

To turn it off, write this in your config:

```jsonc
{
  "compaction": {
    "background": false   // No more writing summaries ahead of time in the background
  }
}
```

**You should see**: once it's off, the TUI again shows a `Compaction` divider row with a spinner when usage reaches the threshold, meaning the summary is being written on the spot; with it on, this row usually finishes very quickly.

::: details Removed in `v2.6.7`: The `idle_compaction` Experiment (`v2.6.0`–`v2.6.6`)
OpenCode `v2.6.0`–`v2.6.6` briefly included an opt-in `idle_compaction` experiment that precomputed a summary for idle sessions with 200,000+ input tokens before the prompt cache expired. **This experiment was removed in `v2.6.7`**; standard background compaction (`compaction.background`) remains enabled by default.
:::

::: details How Compaction Checkpoints Retain Background Jobs & Subagents (Always On in `v2.7.0`)
Starting in `v2.7.0`, the former `compaction_jobs` experiment **graduated to always-on** (no `OPENCODE_FLAGS=compaction_jobs` or `experimental.compaction_jobs` needed). During compaction, `compaction-background.ts` records the session's running background tasks (up to 20, with shell commands truncated to 200 characters) in the checkpoint's `<background-work>` block, while `compaction-subagents.ts` records active subagents in `<subagents>`, so the agent still knows what work is in flight after compaction. Interrupting a session now also stops any in-progress background compaction. The code that precomputes summaries ahead of time lives in `precompute()` in `compaction.ts`.
:::

<AdInArticle />

### Too Many or Too-Large Attachments? Trim Media First, Then Compact

v2.4.6 added a recovery step that is lighter than compaction.

::: info 🤔 What Does This Have to Do With Compaction?
Screenshots, PDFs, audio, and video are inlined in the request body, and a few high-resolution images can blow past the request body limit long before the context window is full. Solving this kind of error with compaction is too heavy-handed; trimming the oldest attachments is often enough.
:::

**Recovery order** (triggered only when the model hasn't started producing output):

```text
The provider rejects the request before the model starts producing output
├─ media-limit (attachment count exceeded) or payload-too-large (request body too large)
│    → Try trimming media first: learn the new caps from the error, replace the oldest inline media with a placeholder, and resend
│        ├─ Succeeds → Continue the conversation (up to 4 retries per step)
│        └─ Nothing left to trim, or this step has already used all 4 retries
│             ├─ payload-too-large → Hand off to compaction
│             └─ media-limit → Fail this turn outright
└─ context-overflow (context too long) → Hand off directly to compaction

The compaction request itself is rejected → Resend a plain-text transcript of the conversation with no media at all
Compaction completes → Clear the temporary media caps learned for this session
```

Which errors count as "request body too large": HTTP 413, the error code `request_too_large`, or text such as `payload too large`. GitHub Copilot has one more case: when the request body is so large it can't finish reading, it returns HTTP 408 (error code `user_request_timeout`) with the hint `use a smaller request size`; OpenCode recognizes either of these two signals as "request body too large".

For a trimmed attachment, the model sees a piece of placeholder text—for example, an image becomes:

```text
[This image was removed to reduce the request size and is no longer visible. Do not make claims about its contents from memory. If needed, retrieve it again with an available tool or ask the user to attach it again.]
```

So after trimming, the model won't make up image contents from memory; it will read the file again, or ask you to paste it again.

**You should see**: after launching with `opencode --standalone --print-logs` and pasting a large batch of attachments again, the log shows `provider rejected request media; trimming older media and retrying`; when it escalates to compaction, it shows `provider rejected the request as too long; compacting`.

The default media budgets (a 25 MiB trigger for images, trimmed down to 15 MiB, and so on) and manual workarounds are in the complete table in [2.1d Multimodal Conversations](/en/2-daily/01d-images).

---

## Context Windows of Popular Models

### Data Source

In `v2.6.3`, the model catalog is fetched by default from `https://models.opencode.ai/experimental/v2.0/api.json` (with the `type` and `include` query parameters; source `packages/core/src/models-dev.ts`), checked every 5 minutes and not reloaded when the content is unchanged; the installation also ships a built-in snapshot, `packages/core/src/models-dev/snapshot.txt`, as a fallback.

### Common Models

> Catalog numbers are taken from the `v2.6.3` built-in snapshot; the "effective window" is the `min(input, context)` actually used to decide compaction after the `v2.6` default caps, and thresholds follow the formula above. The online catalog can update at any time—your local copy is the source of truth.

| Model | Provider | Catalog context / input | Effective Window | Auto-Compaction Threshold |
| --- | --- | --- | --- | --- |
| Claude Opus 4.5 | Anthropic | 200,000 / - | 200,000 | 170,000 |
| Claude Sonnet 4.6 | Anthropic | 1,000,000 / - | 432,000 (`v2.6` default cap) | 367,200 |
| Gemini 3.8 Flash | Google | 1,048,576 / - | 1,048,576 | 891,290 |
| GPT-5.2 | OpenAI | 400,000 / 272,000 | 272,000 | 231,200 |
| GPT-5.4 | OpenAI (direct API Key) | 1,050,000 / 922,000 | 272,000 (`v2.6` default cap) | 231,200 |
| GPT-6.1 Sol | OpenAI (direct API Key) | 1,050,000 / 922,000 | 500,000 (`v2.6` default cap) | 425,000 |
| GPT-6.3 Astra | OpenAI (direct API Key) | 1,050,000 / 922,000 | 272,000 (`v2.6` default cap) | 231,200 |
| GLM-5.4 | ZhipuAI Coding Plan | 1,000,000 / - | 1,000,000 | 850,000 |
| DeepSeek V4 Pro | DeepSeek | 1,048,576 / - | 1,048,576 | 891,290 |

**Key findings**:
- For models that aren't capped, the threshold is around 85% of the window, because the 15% buffer is far above the 16,000 floor
- OpenAI models have an `input` smaller than `context`, so compaction comes earlier than the sidebar percentage suggests: GPT-5.2 triggers at about 58% on the sidebar; GPT-5.4 through the direct API, once capped, likewise at about 58%; GPT-6.1 Sol at about 68%
- The `v2.6` caps pull the threshold of long-window models noticeably earlier: Claude Sonnet 4.6 drops from 850,000 to 367,200, while the sidebar percentage is still computed against the capped 432,000
- Models with windows smaller than about 107,000 hit the 16,000 floor buffer and compact a little earlier than 85%

---

## Follow Along

### Step 1: Check Current Context Usage

In the right sidebar of the TUI, find the Context section:

```
Context
 145,234 tokens
 73% used
```

This means that at the last AI reply, the conversation occupied 145,234 tokens, equal to 73% of the model's `context` window.

**You should see**:
- With the same 145,234 tokens, switching to GPT-5.2 shows only about 36%, yet you're already not far from its 231,200 threshold
- Switching to Claude Sonnet 4.6 shows about 34%: the sidebar computes against the capped 432,000, so you're getting close to its 367,200 threshold as well
- Switching to Gemini 3.8 Flash shows only about 14%

### Step 2: Trigger Compaction Manually

When the conversation feels too long and you want to compact it by hand:

**Method 1: Slash command** (works in both TUI and Desktop)

```
/compact
```

In the TUI, `/compact` writes the summary with the model you've selected in the input box—the session's current model if you haven't picked another; in Desktop's command palette it goes by "Compact session".

**Method 2: TUI shortcut** `<leader>c`

In v2.6.3 the Leader key is <kbd>Ctrl</kbd>+<kbd>X</kbd> by default, and the full operation takes three steps:

```
┌────────────────────────────────────────────────────────────────┐
│  Step 1              Step 2                Step 3              │
│  Press Ctrl+X   →   Release all keys  →   Press c              │
│                                                                │
│  Key: Step 2 must release — not three keys held at once        │
└────────────────────────────────────────────────────────────────┘
```

**You should see**:

| Moment | What You See |
| --- | --- |
| Run while the session is busy | `◇ Compaction queued` appears first; compaction starts once the current step finishes and before the next model call, ahead of any queued messages |
| Compaction starts | A `Compaction` divider row with a spinner appears, and the summary streams in as it is generated |
| Compaction completes | The divider row changes to `Compaction · 145.2K in · 3.2K out` |

`in` is the tokens read by the summary request (`input + cache.read + cache.write`), and `out` is the tokens written (`output + reasoning`); the numbers are abbreviated with K and M. If a background summary was swapped in, what's shown here is the total across several requests.

::: tip 💡 Summary Too Long? Turn On the Fold Compactions Toggle (Added in `v2.6`, Off by Default)
A compaction summary can take up several screens and push the surrounding conversation out of view. Write `"experimental": { "compaction_fold": true }` in `cli.json` (or turn on **Fold compactions** under Experiments in the DevTools debug bar), and completed compactions display as a single line, preceded by `+` or `−`; only clicking that line expands the summary. When the TUI's Verbosity is set to High, the summary is expanded by default.
:::

### Step 3: Observe the Result

Right after compaction, the token count and percentage in the sidebar disappear at first. Send another message, and they reappear once the reply arrives:

```
Context
 45,678 tokens
 23% used
```

Compared with 73% before compaction, token usage has dropped by a wide margin.

**You should see**:
- Below the divider row is a sectioned summary (`Objective`, `Work State`, `Next Move`, and so on)
- The original text of the most recent turns is still there—15,000 tokens retained by default
- As the conversation continues, the model picks up where it left off based on the summary and the recent original text

---

## Checkpoint ✅

- [ ] Understand the formula for the Context percentage, and know that it is computed against `context` while the threshold is computed against `min(input, context)`
- [ ] Be able to trigger `/compact` manually, and recognize the `Compaction` divider row and its usage figures
- [ ] Send another message after compaction and see the Context percentage drop noticeably
- [ ] Be able to write `compaction.buffer` and `keep.tokens`, and explain their scope of effect
- [ ] Know what `compaction.background: false` turns off, and what it costs
- [ ] The model can carry on the conversation based on the summary

---

## Advanced Configuration

### Compaction Options in v2.6.3

There are only 4 fields under `compaction`:

| Field | Type | Default | Purpose |
| --- | --- | --- | --- |
| `auto` | boolean | `true` | Auto-compaction switch. When `false`, only `/compact` can compact, and overflow errors aren't rescued automatically either |
| `background` | boolean | `true` | Writes the summary ahead of time in the background as the threshold nears |
| `buffer` | A percentage from `"1%"` to `"99%"`, or a non-negative integer | Unset: 15% of the window, and at least 16,000 | The headroom set aside before compaction is triggered; can be written as a percentage of the window or as a token count |
| `keep.tokens` | Non-negative integer | `15000` | The amount of recent conversation kept verbatim beside the summary |

A complete example:

```jsonc
{
  "compaction": {
    "auto": true,                 // Keep automatic compaction
    "background": false,          // Turn off writing summaries ahead of time in the background
    "buffer": "20%",              // Compact once the window is 80% used
    "keep": { "tokens": 20000 }   // Keep a little more original text beside the summary
  }
}
```

**A few details about `buffer`**:
- Percentages can include decimals, such as `12.5%`
- When written as a token count, if the buffer is greater than or equal to the entire window (for instance, a figure meant for a large model applied to a small one), the setting is ignored and the default buffer rule applies (15% of the window, and at least 16,000 when the window is at least 32,000)
- A larger `buffer`: compaction comes earlier and is safer, at the cost of less usable context; a smaller one does the opposite
- Invalid values are skipped and handled as the default

### Where Configuration Files Live

v2.6.3 loads configuration in the order below, with later entries overriding earlier ones (within the same directory, `opencode.json` loads before `opencode.jsonc`):

| Location | Notes |
| --- | --- |
| Integration-injected config and remote `.well-known/opencode` | Pushed down by signed-in integrations or organizations; lowest priority |
| `~/.config/opencode/opencode.json[c]` | Global config (the directory can be changed with `OPENCODE_CONFIG_DIR`) |
| The file `OPENCODE_CONFIG` points to | An explicitly specified single file |
| `opencode.json[c]` in the current directory and its parents | The closer to the current directory, the higher the priority |
| `opencode.json[c]` inside `.opencode/` directories at each level | Project-level; comes after all the files above |
| `~/.config/opencode/project/<project ID>/` | Personal project overlay directory; requires the `project_overlay` experimental switch to be turned on |
| `OPENCODE_CONFIG_CONTENT` | Inline JSON string; second only to managed system config |
| System-level managed config: the system directory (`/etc/opencode` on Linux), macOS MDM managed preferences, and the Windows Group Policy registry `HKLM\SOFTWARE\Policies\opencode` | Maintained by administrators; comes last and overrides everything above; MDM and Group Policy rank above the system directory (reading Group Policy was added in `v2.6.0`) |

### Migrating Legacy Configuration

| Legacy Setting | How v2.6.3 Handles It |
| --- | --- |
| `compaction.reserved: 30000` | Automatically treated as `buffer`; if both are set with different values, `buffer` wins and a conflict is reported |
| `compaction.preserve_recent_tokens` | Automatically treated as `keep.tokens` |
| `compaction.prune` | No longer supported; ignored at load time with the notice `omitted unsupported legacy setting` |
| `compaction.tail_turns` | Same as above |
| Environment variable `OPENCODE_DISABLE_AUTOCOMPACT` | No longer read by the v2 source; use `"auto": false` instead |
| Environment variable `OPENCODE_DISABLE_PRUNE` | No longer read by the v2 source; the trimming step itself has been removed |

### Turn Off Auto-Compaction

```jsonc
{
  "compaction": { "auto": false }   // Compact only on a manual /compact
}
```

Keep two things in mind:
- `/compact` still works as usual
- On a context overflow, OpenCode no longer compacts automatically; it shows the error directly, and you need to run `/compact` manually first, then resend

### Use a Cheaper Model for Summaries

Summaries don't have to use the most expensive model. Just assign a model to the built-in `compaction` Agent:

```jsonc
{
  "agents": {
    // The format is provider/model, plus #variant if needed
    "compaction": { "model": "zhipuai-coding-plan/glm-5.3-flash" }
  }
}
```

The summary must follow the fixed template, and a model that is too weak may not manage to write even one template heading: OpenCode gives one reminder first, and if it still doesn't make the grade, compaction counts as failed.

### Customize Model Context Limits

If you want to change a model's context or output limit (for example, to trigger compaction earlier): in v2.6.3 the provider config key is `providers`, and the old key `provider` is still compatible.

```jsonc
{
  "providers": {
    "openai": {
      "models": {
        "gpt-5.2": {
          // All three are optional integers
          "limit": { "context": 100000, "output": 10000 }
        }
      }
    }
  }
}
```

**Example scenario**:
- Original GPT-5.2: input window 272,000, threshold 231,200
- After customizing: input window 100,000, threshold 84,000 (the buffer takes the 16,000 floor)
- Effect: compaction is triggered earlier in the conversation, avoiding overflow

**Why do this?**
- Some models degrade at high context utilization
- You want earlier compaction, leaving more room for generation
- Saves API cost (fewer input tokens)

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Compaction fires when the sidebar shows only 58% | The model's `input` window is smaller than `context` (such as GPT-5.2, GPT-5.4), and the threshold is computed against `input` | This is normal; lower `buffer` if you want it to compact later |
| It's a 1M-window Claude model, yet it compacts at only 360-odd thousand tokens | Since `v2.6.0`, Claude models larger than 432k are capped to 432,000 by default, aligning with Anthropic's defaults | This is expected behavior, and long sessions actually cost less; to use the full window, see "Since v2.6: Long-Context Models Are Capped Earlier by Default" above |
| Through the direct OpenAI API, GPT-5.4 or GPT-6.1 Sol compacts at only 230-odd thousand, far earlier than before | Also the `v2.6` default caps: 500k for GPT-6.1+ Sol/Terra, and the first pricing step-up point for the rest | Same as above; you can opt out with `"-opencode.provider.openai-context-caps"` |
| The model forgets details after compaction | Too little original text is retained (15,000 tokens by default), or the summary missed a key point | Raise `keep.tokens`, or manually add a line of key information after compaction |
| Still over the limit after compaction | The buffer is too small, or the summary request itself was rejected | Raise `buffer`; the summary request shrinks automatically through 85%, 70%, 50%, and 35%, and only fails if all four levels are rejected |
| Small-window local model keeps hitting `Nothing to compact yet`; the turn aborts or replies empty | The `limit.input − buffer` threshold is below the size of the system prompt + tool definitions, so nothing compactable is in the window | Lower `buffer` and `keep.tokens`, raise `limit.input`, or set `auto: false` for one-shot tasks; see the section below |
| Right after compaction, the tokens and percentage in Context disappear | The sidebar only counts usage from AI replies after the most recent compaction | Send another message and the new figures appear |
| The Context percentage displays incorrectly | The model catalog data is stale | Wait for the next catalog refresh (every 5 minutes), or restart OpenCode |
| With `auto: false` set, going over the limit errors out directly | Turning off auto-compaction also turns off overflow recovery | Run `/compact` manually and resend, or turn `auto` back on |
| A few extra summary requests show up on the bill | Background summaries were written for nothing | Set `"background": false` |
| 413, or Copilot 408, when pasting many images | The request body is too large, not the context being too long | Old attachments are usually trimmed and retried automatically, with automatic compaction if that still fails; see [2.1d](/en/2-daily/01d-images) for details |
| Writing `prune` or `reserved` has no effect | Legacy fields: `prune` has been removed, and `reserved` has been renamed `buffer` | Rewrite them according to the migration table above |

### Small-Window Local Models: `Nothing to compact yet` Loops and Aborts the Turn

Running a 24k–32k model through Ollama / llama.cpp—especially as a **headless agent worker** (one fresh session per task, the whole context delivered up front)—produces a seemingly paradoxical error:

```text
level=WARN  message="background compaction failed" cause="...compaction.unavailable...Nothing to compact yet"
level=ERROR message="Failed to drain Session" cause="Session.StepFailedError: Nothing to compact yet"
```

**Cause**: the auto-compaction threshold is `limit.input − buffer`. With `limit.input = 24000` and `buffer = 15000`, the threshold is only 9,000 tokens, while the system prompt plus every tool definition already takes 5,000–8,000. The first message crosses the threshold, yet the window holds **no conversation to compact**; when the compactor finds no text to summarize it fails with `compaction.unavailable: Nothing to compact yet` (`NOTHING_TO_COMPACT` in `packages/core/src/session/compaction.ts`). Two typical outcomes: the turn aborts with no reply at all, or compaction re-fires roughly every 50 seconds and ends with an **empty** assistant message (`finish: "stop"`, `content: []`) while the UI shows no error.

**Fix** (step 1 is the combination the reporter confirmed; the rest follow from the source):

1. **Use a larger window plus a percentage buffer**: raise `limit` to `context: 49152`, `input: 32000`, `output: 16000`, and set `compaction.buffer` to the percentage `"15%"` so the threshold scales with the window (this exact setup made it disappear for the #69634 reporter);
2. If you cannot switch models, lower `buffer` to 8–10% of the window, or give a token count directly (for example `"buffer": 3000`), so the threshold lands where real conversation exists beyond the system prompt;
3. Lower `keep.tokens` as well: the default of 15,000 is never shrunk to fit the threshold, so on a small window the whole conversation counts as the "kept tail";
4. For unattended, single-shot workers that do not need multi-turn memory, turn auto-compaction off—`"compaction": { "auto": false }` (with `auto` off only a manual `/compact` runs, and an overflow becomes an error)—and let the task script control context length.

```jsonc
{
  "compaction": { "auto": true, "buffer": 3000, "keep": { "tokens": 2000 } }
}
```

> Upstream status: [#69634](https://github.com/anomalyco/opencode/issues/69634) was still open at `v2.7.0` (reproduced on `2.6.7` as late as 2026-12-29) with no fix PR merged. The `v2.7.0` fix [#72456](https://github.com/anomalyco/opencode/pull/72456) only stopped a small `buffer` from truncating the summary output; it does not address this threshold problem.

### Poor Summary Quality

The summary prompt is fixed, and it explicitly requires preserving exact file paths, symbols, commands, and error strings, so those usually aren't lost; what gets lost is often procedural detail. If you find the compaction quality is poor:

1. **Check the quality of the original conversation**: a scattered conversation is hard to summarize
2. **Supplement the summary manually**: after compaction, type "Summary supplement: ..." by hand
3. **Switch models**: by default the current conversation's model is used; you can configure a separate one for the `compaction` Agent

### Forgetting Context After Compaction

Although the post-compaction summary is structured, it cannot contain every detail. If you find the model forgetting important information:

1. **Supplement manually**: enter a summary of the key information after compaction
2. **Increase the retained amount**: raise `keep.tokens` so that more of the recent original text stays beside the summary
3. **Restart the conversation**: start from scratch, but all history is lost
4. **Take over summarization**: the advanced approach is to register a `compaction` hook through a plugin to rewrite the summary request or even provide the summary directly; for how to write hooks, see [5.12c Hook Tutorial](/en/5-advanced/12c-hooks)

---

## Lesson Summary

You learned:

1. **Context percentage**: `(input + output + reasoning + cache.read + cache.write) / limit.context`, taken from the last AI reply
2. **Auto-compaction threshold**: `min(input, context)` minus "15% of the window, and at least 16,000", which is why the sidebar percentage and the real threshold may not line up
3. **Compaction output**: a structured summary plus the original text of the most recent `keep` tokens, combined into one checkpoint; nothing is deleted from the database
4. **Three triggers**: `auto`, `overflow`, and `manual`; with `auto` off, only manual remains
5. **Background compaction** (on by default since v2.3.1): writes the summary ahead of time within 60,000 tokens of the threshold; wasted ones are billed all the same, and `"background": false` turns it off
6. **Media slimming** (since v2.4.6): on attachment-limit or oversized-request-body errors, old attachments are trimmed first, up to 4 times per step, before falling back to compaction
7. **Config fields**: `auto`, `background`, `buffer`, and `keep.tokens`; `reserved` and `preserve_recent_tokens` migrate automatically, and `prune` has been removed
8. **Custom model limits**: override `context`, `input`, and `output` in `providers.<id>.models.<model>.limit`
9. **v2.6 default caps**: Claude models larger than 432k are capped at `432,000`, with compaction triggered at about `367,200`; GPT-6.1+ Sol/Terra through the direct OpenAI API are capped at `500,000`, earlier Sol/Terra and Astra at `272,000`, and other pay-as-you-go GPT models at the first pricing step-up point. Opt out with `"-opencode.provider.claude-context-caps"` / `"-opencode.provider.openai-context-caps"`; a manually configured `limit` that does not exceed the default cap is likewise kept
10. **TUI fold toggle**: the TUI's Fold compactions experiment (off by default) folds completed compactions into a single line (the `idle_compaction` experiment from `v2.6.0`–`v2.6.6` was removed in `v2.6.7`)

---

## Next Lesson Preview

> In the next lesson we cover **[5.21 Thinking Depth Configuration](/en/5-advanced/21-thinking-depth)**.
>
> You'll learn:
> - Setting a thinking budget for individual models
> - Controlling reasoning depth with the variant mechanism
> - Switching quickly with <kbd>Ctrl</kbd>+<kbd>T</kbd>

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.6.3` (all links are pinned to exact line numbers on the `v2.6.3` tag)

| Feature | File Path | Lines |
| --- | --- | --- |
| Compaction config schema (`auto` / `background` / `keep` / `buffer`) | [`packages/schema/src/config/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/compaction.ts#L6-L27) | 6-27 |
| Legacy field migration (`reserved`, `preserve_recent_tokens`, `prune`) | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L389-L447) | 389-447 |
| Writing config into runtime settings | [`packages/core/src/config/plugin/observers.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/observers.ts#L72-L82) | 72-82 |
| Default settings (`auto`, `keep` 15,000, `background`) | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L304-L312) | 304-312 |
| Threshold calculation `calculateCeiling()` / `inputWindow()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L1359-L1367) · [`#L1381-L1382`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L1381-L1382) | 1359-1367, 1381-1382 |
| Usage estimation `estimatePrompt()` / `promptTokens` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L1322-L1352) · [`#L1172-L1173`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L1172-L1173) | 1322-1352, 1172-1173 |
| Due check `due()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L596-L605) | 596-605 |
| The three trigger types and the compaction entry point `compact()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L74-L79) · [`#L382-L423`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L382-L423) | 74-79, 382-423 |
| Background summaries `precompute()` and `startSummary()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L425-L455) · [`#L486-L556`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L486-L556) | 425-455, 486-556 |
| Swapping in a background summary `usePrecomputed()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L564-L594) | 564-594 |
| `idle_compaction`: trigger conditions `idleAnchor()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L338-L354) | 338-354 |
| `idle_compaction`: the time window `idleWindow()`, `prepareIdle()`, and cold recovery `resume()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L356-L380) · [`#L457-L484`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L457-L484) | 356-380, 457-484 |
| `idle_compaction` flag definition and description | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/flag.ts#L40-L41) | 40-41 |
| Triggering the idle summary when a turn ends, and swapping it in before the next prompt | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/llm.ts#L453-L460) · [`#L224-L228`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/llm.ts#L224-L228) | 453-460, 224-228 |
| Key constants (`SHRINK_STEPS`, `RESERVE_SHARE`, `RESERVE_MIN`, `UNKNOWN_WINDOW`, `PRECOMPUTE_LEAD`, etc.) | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L152-L203) | 152-203 |
| Summary template and rules | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L205-L245) | 205-245 |
| Summary model selection `selectModel()` (sizing the target against `UNKNOWN_WINDOW` for unknown windows) | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L315-L335) | 315-335 |
| Summary request `summarize()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L627-L711) | 627-711 |
| Native compaction `compactNatively()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L725-L765) | 725-765 |
| Delivery and downgrading after a rejection `deliver()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L780-L872) | 780-872 |
| Level-by-level conversation shortening `flattenAndDropOldest()` | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L886-L954) | 886-954 |
| Claude default cap of 432,000 (`opencode.provider.claude-context-caps`) | [`packages/core/src/plugin/provider/claude-context-caps.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/claude-context-caps.ts#L6-L26) | 6-26 |
| OpenAI default caps of 500,000 / 272,000 and the pricing step-up points (`opencode.provider.openai-context-caps`) | [`packages/core/src/plugin/provider/openai-context-caps.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai-context-caps.ts#L14-L81) | 14-81 |
| Disabling built-in plugins by id (`-id` in `plugins`) | [`packages/core/src/plugin/supervisor.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/supervisor.ts#L34-L40) · [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L307-L309) | 34-40, 307-309 |
| Media-trimming recovery and overflow handoff to compaction | [`packages/core/src/session/runner/step.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/step.ts#L253-L280) | 253-280 |
| The auto-compaction check before a request is sent, and `MAX_MEDIA_RECOVERIES = 4` | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/llm.ts#L46-L46) · [`#L320-L349`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/llm.ts#L320-L349) | 46, 320-349 |
| Error classification (`media-limit`, `payload-too-large`, Copilot 408) | [`packages/ai/src/provider-error.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/provider-error.ts#L51-L79) · [`#L242-L289`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/ai/src/provider-error.ts#L242-L289) | 51-79, 242-289 |
| Learning and clearing media caps | [`packages/core/src/session/media-limit.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/media-limit.ts#L125-L163) | 125-163 |
| Default media budgets and `boundMedia()` | [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/model-request.ts#L53-L60) · [`#L375-L409`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/model-request.ts#L375-L409) | 53-60, 375-409 |
| Checkpoint rendering format | [`packages/core/src/session/runner/to-llm-message.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/runner/to-llm-message.ts#L401-L440) | 401-440 |
| History read only from the latest checkpoint | [`packages/core/src/session/history.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/history.ts#L240-L298) | 240-298 |
| The background task list in the checkpoint (`compaction_jobs` switch) | [`packages/core/src/session/compaction-background.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction-background.ts#L10-L55) | 10-55 |
| The subagent list in the checkpoint | [`packages/core/src/session/compaction-subagents.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction-subagents.ts#L1-L30) | 1-30 |
| The hidden Compaction Agent | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/agent.ts#L104-L108) | 104-108 |
| Agent config schema and override logic | [`packages/schema/src/config/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/agent.ts#L11-L27) · [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/agent.ts#L74-L106) | 11-27, 74-106 |
| Model catalog source, 5-minute refresh, and built-in snapshot | [`packages/core/src/models-dev.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/models-dev.ts#L900-L903) · [`#L1066-L1066`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/models-dev.ts#L1066-L1066) · [`#L1215-L1266`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/models-dev.ts#L1215-L1266) | 900-903, 1066, 1215-1266 |
| Bundled model snapshot | [`packages/core/src/models-dev/snapshot.txt`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/models-dev/snapshot.txt) | Full file |
| Model `limit` overrides (`context` / `input` / `output`) | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L54-L58) · [`#L127-L127`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L127-L127) · [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/provider.ts#L93-L98) | 54-58, 127, 93-98 |
| Configuration loading order | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L362-L445) | 362-445 |
| Managed config sources (macOS MDM, Windows Group Policy) | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L18-L21) · [`#L69-L69`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L69-L69) | 18-21, 69 |
| TUI Context percentage | [`packages/tui/src/feature-plugins/sidebar/context.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/feature-plugins/sidebar/context.tsx#L10-L45) · [`packages/tui/src/util/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/util/session.ts#L47-L76) | 10-45, 47-76 |
| TUI `/compact` command and Leader key | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/index.tsx#L1394-L1417) · [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L41-L41) · [`#L132-L132`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L132-L132) | 1394-1417, 41, 132 |
| TUI compaction divider row (including folding) and the queued indicator | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/index.tsx#L2566-L2647) · [`#L2683-L2694`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/index.tsx#L2683-L2694) | 2566-2647, 2683-2694 |
| TUI Fold compactions experiment switch | [`packages/tui/src/component/dialog-experiments.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-experiments.tsx#L44-L48) · [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L430-L434) | 44-48, 430-434 |
| Desktop `/compact` command | [`packages/desktop/apps/desktop/src/shell/commands/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/commands/mod.rs#L316-L321) | 316-321 |

**Key constants**:
- `RESERVE_SHARE = 0.15`: share of the window set aside when `buffer` is not configured
- `RESERVE_MIN = 16_000`: floor value for the buffer (applies when the window is at least 32,000)
- `UNKNOWN_WINDOW = 200_000`: when a model's window is unknown, the summary request sizes its target against this (`v2.6.3`)
- `PRECOMPUTE_LEAD = 60_000`: the distance from the threshold, in tokens, at which background summaries start being written
- `PRECOMPUTED_TAIL_SHARE = 0.4`: when content added after the summary exceeds this share of the budget, it is invalidated and rewritten
- `PRECOMPUTE_MAX_FAILURES = 2`: the number of cumulative failures since the last compaction at which background summaries are paused
- `context = 432_000`: default cap for Claude models (`claude-context-caps.ts`)
- `currentInput = 500_000` / `legacyInput = 272_000`: the two tiers of default input caps for OpenAI models (`openai-context-caps.ts`)
- `200_000`: the minimum number of input tokens in the last reply required by `idle_compaction` (`idleAnchor()`)
- `SHRINK_STEPS = [0.85, 0.7, 0.5, 0.35]`: the target ratios shrunk step by step after the summary request is rejected (the initial budget for overflow compaction also takes the first item, 0.85)
- `MAX_MEDIA_RECOVERIES = 4`: maximum media-trimming retries per step

**Key functions**:
- `calculateCeiling(limit, buffer)`: computes the auto-compaction threshold
- `inputWindow(limit)`: the input window `min(input, context)`; both cap plugins use it to decide whether to cap
- `due(context, ceiling, estimate)`: checks whether usage has reached the threshold
- `precompute()` / `startSummary()`: write the summary ahead of time in the background and hold it
- `idleAnchor()` / `idleWindow()` / `resume()`: `idle_compaction`'s condition check, time window, and cold-recovery swap-in
- `usePrecomputed()`: swaps the background summary in when due, discarding it if it is no longer suitable
- `cap()` / `standardInput()`: in the OpenAI cap plugin, picks 500k / 272k by model, or takes the first pricing step-up point in the catalog
- `boundMedia()`: replaces the oldest inline media with a placeholder according to default and learned caps
- `recordCountFailure()` / `recordPayloadFailure()`: learns the media count and byte caps from the provider's rejection errors

</details>
