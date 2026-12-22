---
title: "OpenCode Thinking Depth: Variants, Collapse & Expand Thinking"
subtitle: "Fine-tune LLM reasoning depth with variants and effort tiers"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.21"
duration: "20 minutes"
practice: "15 minutes"
level: "Advanced"
description: "Learn how to expand or collapse thinking blocks in OpenCode (Ctrl+P, cli.json, session.toggle.thinking) and configure model reasoning variants via Ctrl+T, /models, or #variant."
tags:
  - "Configuration"
  - "Models"
  - "Thinking Depth"
  - "Variants"
  - "Keybindings"
  - "OpenCode v2"
prerequisite:
  - "5.1a Configuration Basics"
---

# 5.21 Thinking Depth and Reasoning Variants

> Think of reasoning depth like gears: use a light gear for quick copy edits to save time, and shift into deep reasoning for gnarly bugs to protect quality.

## What You'll Learn

- Understand the reasoning variants architecture in OpenCode `v2.5.1` and how `capabilities.reasoning` automatically generates built-in tiers
- Customize, override, or reset reasoning tiers using the plural **`providers.<id>.models.<m>.variants`** array in `opencode.json`
- Switch tiers smoothly in the TUI with <kbd>Ctrl</kbd>+<kbd>T</kbd>, the automatic `/models` picker, and `/variants`
- Control single-run thinking depth and output in the CLI with `opencode run -m provider/model#variant` and `--thinking`
- Configure default expand/collapse behavior for thinking blocks in `~/.config/opencode/cli.json` and bind a shortcut to `session.toggle.thinking`

---

## Your Current Challenges

- You want the same model to answer simple questions instantly and think deeply on architectural problems, without knowing how to shift gears quickly
- You followed an older guide using singular `provider` and an object-shaped `variants: { high: { disabled: true } }`, only to find it doesn't match OpenCode v2's behavior
- You can't see the AI's thinking process in the terminal, or you want a single shortcut to expand and collapse thinking blocks on demand
- You route requests through a third-party relay and aren't sure whether reasoning parameters belong in `settings` or `body`

---

## When to Use This

- When you need: switchable reasoning-depth gears on a single model that you can also pin in CLI scripts or dedicated Agents
- And don't want to: hand-edit your config file or switch model IDs every time your task changes

---

## 🎒 Before You Start

- [ ] Completed [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) (understand how `opencode.json` and `~/.config/opencode/cli.json` split responsibilities)
- [ ] OpenCode launches normally and has at least one reasoning-capable model configured (such as Anthropic Claude, OpenAI GPT-5/o3, or Google Gemini)

---

## Core Concept

OpenCode `v2.5.1` abstracts thinking depth into a unified **Model Variants** layer:

1. **Auto-derived built-in tiers**: Based on a model's `capabilities.reasoning` metadata (`toggle` / `effort` / `budget`) and its provider protocol, `Variant.resolve()` automatically generates a default list of variants
2. **Model-level layered overrides**: In `opencode.json`, the `providers.<id>.models.<m>.variants` array lets you overlay or add custom variants; each variant supports three override layers: `settings`, `headers`, and `body`
3. **Selectable everywhere**: Cycle in the TUI with <kbd>Ctrl</kbd>+<kbd>T</kbd> or pick from the automatic modal after `/models`; target directly in the CLI with `-m provider/model#variant`; use the same `provider/model#variant` syntax across config files and Agents

::: info What is a "Model Variant"?
A variant is a **request parameter preset** attached to a specific model. It doesn't change the underlying model—before sending a request, OpenCode simply merges that tier's reasoning parameters (such as Anthropic's `thinking` / `effort`, OpenAI's `reasoningEffort`, or Gemini's `thinkingConfig`) into the call.

Deeper thinking consumes more reasoning tokens, improving accuracy on complex problems while increasing time-to-first-token and cost. Note that prompt caching (`cache`) belongs to the model itself: any `settings.cache` inside a variant is automatically stripped so switching variants never breaks your cache policy.
:::

---

## How Built-in Reasoning Tiers Are Generated

In most cases, you don't need to configure anything at all—selecting a reasoning model already gives you built-in tiers such as `low`, `medium`, `high`, or `max`. Understanding the generation rules makes customizing them straightforward.

### The Three Dimensions of `capabilities.reasoning`

OpenCode builds default variants from a model's `capabilities.reasoning` field (sourced from the built-in `models.dev` catalog, and overridable in `opencode.json`):

| Control Dimension | Config Shape | Generation Rule |
| --- | --- | --- |
| `toggle` | `toggle: true` | Binary on/off reasoning; generates two variants: `none` (off) and `thinking` (on) |
| `effort` | `effort: ["low", "medium", "high"]` | Tiered effort reasoning; creates one variant per listed level (`"default"` is ignored automatically; when omitted, protocol defaults apply) |
| `budget` | `budget: { min?: number, max?: number }` | Token-budget reasoning; computes `high` (roughly half) and `max` (cap minus 1) from output limits and protocol ceilings |

**Combination Priority**:

- Primary tiers are generated by selecting the first available dimension in **`effort` → `budget` → `toggle`** order (if `effort` is present, build from `effort`; otherwise check `budget`; otherwise fall back to `toggle`)
- If a model also declares `toggle: true` (for example, `claude-sonnet-4-6` declares both `toggle: true` and `effort: ["low", "medium", "high", "max"]`), OpenCode prepends the **`none`** (thinking disabled) variant from `toggle` ahead of the primary tiers and deduplicates by `id`, producing `none → low → medium → high → max`

### Actual Variant Parameters by Provider in `v2.5.1`

Every provider protocol spells reasoning parameters differently. Here is what OpenCode `v2.5.1`'s built-in protocols actually emit:

| Provider / Protocol | Models / Modes | Default Tiers (Examples) | Generated Variant Parameters |
| --- | --- | --- | --- |
| **Anthropic** (`anthropic`) | Claude 4.6+ (adaptive thinking) | 4.6: `low` / `medium` / `high` / `max`; newer releases include `xhigh` (`none` prepended when `toggle` is set) | `settings: { thinking: { type: "adaptive", display: "summarized" }, effort }`; `none` emits `{ thinking: { type: "disabled" } }` |
| **Anthropic** (`anthropic`) | Claude 3.7 / 4.0–4.5 (manual budget) | `high` / `max` (ceiling `32000`) | `settings: { thinking: { type: "enabled", budgetTokens: <N> } }` (Opus 4.5 is a special case combining `effort` with manual budget) |
| **OpenAI** (`openai` Responses API) | GPT-5 series, o3, etc. | `none` / `minimal` / `low` / `medium` / `high` / `xhigh` | `settings: { reasoningEffort, reasoningSummary: "auto", include: ["reasoning.encrypted_content"] }` |
| **OpenAI Chat / Relays** (`openai/chat`, `openai-compatible`) | Generic compatible endpoints | `low` / `medium` / `high` | `settings: { reasoningEffort }` |
| **Google Gemini** (`google` / `google-vertex`) | `effort`-based (e.g., Gemini 3) | `low` / `medium` / `high` (per model metadata) | `settings: { thinkingConfig: { includeThoughts: true, thinkingLevel: effort } }` |
| **Google Gemini** (`google` / `google-vertex`) | `budget`-based (e.g., Gemini 2.5) | `high` / `max` (`toggle` off = `0`, dynamic on = `-1`) | `settings: { thinkingConfig: { includeThoughts: true, thinkingBudget: <N> } }` |
| **OpenRouter** (`openrouter`) | Aggregated routing | `low` / `medium` / `high` or `high` / `max` | `settings: { reasoning: { effort } }` / `{ reasoning: { enabled } }` / `{ reasoning: { max_tokens } }` |

::: tip Anthropic `budgetTokens`/`budget_tokens` & `v2.6.7` `thinking.display` / `Persistent` Variant
- Whether you write camelCase `budgetTokens` or snake_case `budget_tokens` inside `settings.thinking`, the Anthropic protocol layer decodes it to wire-format `budget_tokens` and clamps the value into a valid range (at least `1024` and strictly less than the request's `max_tokens`), so an oversized budget won't trigger an API error.
- Starting in **`v2.6.7`**, Claude `thinking.display` on Anthropic Messages and Bedrock Converse supports **`"titles"`** (adding beta `thinking-display-titles-2026-12-01`) and **`"updates"`** in addition to `"summarized"` and `"omitted"`.
- Starting in **`v2.6.7`**, Responses API models declaring `disabled` effort expose the **`Persistent`** variant (with per-API effort lists) to keep the agent working through a task to a verified result, without inheriting `Persistent` into spawned subagents.
:::

---

## Follow Along

### Step 1: Try Switching Variants in the TUI

**Why** Before editing any config file, check which built-in tiers your current model already provides.

**How** There are three convenient ways to pick a tier:

1. **Automatic variant picker when selecting a model (recommended)**: Type `/models` (or press <kbd>Ctrl</kbd>+<kbd>X</kbd>, release, then press <kbd>M</kbd>) and choose a reasoning-capable model. If no matching variant is active yet, OpenCode automatically opens the **`Select variant`** modal (`DialogVariant`) listing `Default` plus every available tier—hit Enter to select one.
2. **Open the picker anytime via slash command**: Type `/variants` (aliases `/thinking` and `/effort` also work) in the prompt box to open the variant list directly.
3. **Cycle tiers with a keyboard shortcut**: Press <kbd>Ctrl</kbd>+<kbd>T</kbd> (bound to `variant.cycle`) in the prompt input to cycle through the default state and each named variant:

```text
(default) → none → low → medium → high → max → (default) → ...
```

(The exact tiers depend on the current model's variant list; having no variant badge active corresponds to the model's `Default` state.)

**You should see** A highlighted variant label to the right of the model name in the metadata bar below the prompt input (for example, `Claude Sonnet 4.6 Anthropic · high`). OpenCode persists your preferred variant per model locally, so switching away and back remembers your choice.

---

### Step 2: Specify `#variant` Directly in the CLI and Config Files

**Why** When running automation scripts, code-review commands, or pinning models for specialized Agents, you don't want to press <kbd>Ctrl</kbd>+<kbd>T</kbd> by hand every time.

**How** OpenCode `v2.5.1` uses the unified **`provider/model#variant`** syntax to append a variant directly to the model identifier:

**1. One-off CLI runs (`opencode run`)**

```bash
# Run anthropic/claude-sonnet-4-6 at the high reasoning tier
opencode run -m anthropic/claude-sonnet-4-6#high "Debug the race condition in src/auth.ts"

# Add --thinking to print the model's reasoning process in the terminal
opencode run -m openai/gpt-5.4#xhigh --thinking "Design edge-case tests for this distributed lock"
```

::: warning Note: The Legacy Standalone `--variant` Flag Was Removed
In `v2.5.1`, `opencode run` no longer accepts a separate `--variant` flag—always pass the variant inside `-m provider/model#variant` (see [5.24 CLI Automation](/en/5-advanced/24-cli-automation)). Also, `opencode run` hides thinking blocks by default; add `--thinking` whenever you want to print the reasoning output.
:::

**2. Pin a default model and variant in `opencode.json`**

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  // String shorthand (recommended)
  "model": "anthropic/claude-sonnet-4-6#high"
  // Object form is also supported:
  // "model": { "providerID": "anthropic", "model": "claude-sonnet-4-6", "variant": "high" }
}
```

The exact same `provider/model#variant` syntax works in `agents.<name>.model` and `commands.<name>.model`.

**You should see** Commands and new sessions hit the specified variant immediately without manual toggling. If you mistype a nonexistent variant name, OpenCode fails fast with an error listing all valid variant IDs for that model.

---

<AdInArticle />

### Step 3: Customize or Fine-Tune Model Variants in `opencode.json`

**Why** The built-in budgets or tier names may not fit your workflow—for instance, you might want custom adaptive presets for Claude 4.6, exact `budgetTokens` for a manual-budget model, or tailored `thinkingLevel` / `thinkingBudget` values for Gemini.

**How** Edit `~/.config/opencode/opencode.json` (global) or `./.opencode/opencode.json` (project-level). Notice that `v2.5.1` uses the plural top-level key **`providers`**, and **`variants` is an array of objects** where every entry requires an `id`:

**Example A: Anthropic Claude 4.6 (adaptive thinking + effort)**

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "anthropic": {
      "models": {
        "claude-sonnet-4-6": {
          "variants": [
            {
              "id": "fast",
              "settings": {
                "thinking": { "type": "adaptive", "display": "summarized" },
                "effort": "low"
              }
            },
            {
              "id": "deep",
              "settings": {
                "thinking": { "type": "adaptive", "display": "summarized" },
                "effort": "max"
              }
            }
          ]
        }
      }
    }
  }
}
```

**Example B: Anthropic manual-budget model (e.g., Claude Haiku 4.5) with custom `budgetTokens`**

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "anthropic": {
      "models": {
        "claude-haiku-4-5": {
          "variants": [
            {
              "id": "high",
              "settings": {
                "thinking": { "type": "enabled", "budgetTokens": 12000 }
              }
            },
            {
              "id": "max",
              "settings": {
                "thinking": { "type": "enabled", "budgetTokens": 28000 }
              }
            }
          ]
        }
      }
    }
  }
}
```

**Example C: Google Gemini (`thinkingLevel` effort-based and `thinkingBudget` budget-based)**

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "google": {
      "models": {
        // Gemini 3 effort-based: use thinkingLevel
        "gemini-3-flash-preview": {
          "variants": [
            {
              "id": "quick",
              "settings": {
                "thinkingConfig": { "includeThoughts": true, "thinkingLevel": "low" }
              }
            },
            {
              "id": "deep",
              "settings": {
                "thinkingConfig": { "includeThoughts": true, "thinkingLevel": "high" }
              }
            }
          ]
        },
        // Gemini 2.5 budget-based: use thinkingBudget
        "gemini-2.5-flash": {
          "variants": [
            {
              "id": "high",
              "settings": {
                "thinkingConfig": { "includeThoughts": true, "thinkingBudget": 12000 }
              }
            },
            {
              "id": "max",
              "settings": {
                "thinkingConfig": { "includeThoughts": true, "thinkingBudget": 24576 }
              }
            }
          ]
        }
      }
    }
  }
}
```

**You should see** OpenCode hot-reloads the config on save (you can also run `/reload` in the TUI). Press <kbd>Ctrl</kbd>+<kbd>T</kbd> or run `/variants` to see your newly defined tiers.

::: info Are Legacy v1 Configs Still Supported?
The legacy singular `provider` key and object-map `variants` syntax are still automatically converted by the normalization layer into v2's `providers` and array-based `variants`. However, `opencode debug config` already outputs the converted v2 structure, and writing `"disabled": true` inside an old object entry **will not** hide individual variants in v2. Always write new configs using the plural `providers` + `variants` array syntax shown on this page.
:::

---

### Step 4: Keep Only Custom Variants (Clear Built-in Tiers)

**Why** By default, the `variants` array **overlays (merges/appends)** onto the model's built-in variants by `id`. If too many default tiers force you to tap <kbd>Ctrl</kbd>+<kbd>T</kbd> repeatedly and you only want your own two custom presets, you need a clean slate.

**How** In `v2.5.1`, add **`"capabilities": { "reasoning": { "supported": false } }`** on that model to clear its auto-generated variants first, then populate the sibling `variants` array with only the tiers you want:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "anthropic": {
      "models": {
        "claude-sonnet-4-6": {
          // 1. Clear built-in default variants (none / low / medium / high / max)
          "capabilities": {
            "reasoning": { "supported": false }
          },
          // 2. Keep only your two custom tiers
          "variants": [
            {
              "id": "turbo",
              "settings": {
                "thinking": { "type": "adaptive", "display": "summarized" },
                "effort": "low"
              }
            },
            {
              "id": "deep",
              "settings": {
                "thinking": { "type": "adaptive", "display": "summarized" },
                "effort": "max"
              }
            }
          ]
        }
      }
    }
  }
}
```

A lighter alternative is to trim the built-in list directly via `capabilities.reasoning` without writing any `settings` by hand—for example, keeping just two effort levels:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "openai": {
      "models": {
        "gpt-5.4": {
          "capabilities": {
            "reasoning": {
              "supported": true,
              "effort": ["low", "high"]
            }
          }
        }
      }
    }
  }
}
```

**You should see** Pressing <kbd>Ctrl</kbd>+<kbd>T</kbd> now cycles cleanly through `(default) → turbo → deep` (or `low → high`), with no extra tiers in the way.

---

### Step 5: Configure Variants for Third-Party Relays

**Why** Many teams access models through compatible gateways or relays. When protocols differ, it's easy to confuse whether reasoning fields belong in `settings` or `body`.

**How** Handle the two most common cases separately:

**Case 1: Standard OpenAI-compatible relay (supports `reasoning_effort`)**

The `openai-compatible` protocol natively understands `settings.reasoningEffort` (mapping it to `reasoning_effort` in the request payload). Note that v2 uses `settings` instead of the legacy `options` key under `providers.<id>`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "relay": {
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": {
        "baseURL": "https://your-relay.example.com/v1",
        "apiKey": "{env:RELAY_API_KEY}"
      },
      "models": {
        "gpt-5.4": {
          "capabilities": {
            "reasoning": { "supported": true, "effort": ["low", "high"] }
          }
        }
      }
    }
  }
}
```

**Case 2: Relay uses `openai-compatible`, but needs non-standard fields passed through (such as Anthropic `thinking` or `chat_template_kwargs`)**

In v2, place any custom JSON fields not modeled by the protocol layer directly inside the variant's **`body`** (deep-merged into the final HTTP request body) rather than `settings`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "relay": {
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": {
        "baseURL": "https://your-relay.example.com/v1",
        "apiKey": "{env:RELAY_API_KEY}"
      },
      "models": {
        "claude-sonnet-4-6": {
          "capabilities": {
            "reasoning": { "supported": false }
          },
          "variants": [
            {
              "id": "high",
              "body": {
                "thinking": { "type": "enabled", "budget_tokens": 20000 }
              }
            },
            {
              "id": "max",
              "body": {
                "thinking": { "type": "enabled", "budget_tokens": 32000 }
              }
            }
          ]
        }
      }
    }
  }
}
```

This assumes your relay forwards fields in `body` unmodified to the upstream model. If your relay exposes an Anthropic Messages-compatible endpoint, setting `package` directly to `@opencode/ai/providers/anthropic-compatible` is much cleaner.

---

### Step 6: Control Expanding and Collapsing Thinking Blocks

**Why** Once you shift into `high` or `max`, you'll often want to inspect what the model is actually reasoning through—but the TUI collapses thinking blocks by default.

**How** In OpenCode `v2.5.1`, terminal UI preferences and keybindings live in **`~/.config/opencode/cli.json`** (not `opencode.json`, and no longer the legacy `tui.json`; see [5.6b Keybindings](/en/5-advanced/06b-keybinds)):

1. **Toggle expand/collapse on the fly**:
   - Press <kbd>Ctrl</kbd>+<kbd>P</kbd> in the TUI to open the Command Palette, search for **`Expand thinking`** or **`Collapse thinking`**, and press Enter. Your choice is saved to `cli.json` automatically.
   - Or run `/settings` to open the settings modal and change `session.thinking` (`show` to expand / `hide` to collapse; defaults to `hide`).
2. **Bind a convenient shortcut for toggling thinking blocks**:
   In `v2.5.1`, the command ID that toggles thinking visibility is **`session.toggle.thinking`**, and it is **unbound by default (`"none"`)**. To toggle thinking with a single keystroke, bind it in `~/.config/opencode/cli.json`:

```jsonc
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "session": {
    // Optional: expand thinking blocks by default (defaults to "hide")
    "thinking": "show"
  },
  "keybinds": {
    // Toggle thinking block expand/collapse (default "none"; bound here to Leader + H)
    "session.toggle.thinking": "<leader>h",
    // Optional: cycle variants (already defaults to "ctrl+t")
    "variant.cycle": "ctrl+t",
    // Optional: open the DialogVariant picker directly (defaults to "none")
    "variant.list": "<leader>v"
  }
}
```

**You should see** After saving `cli.json`, pressing <kbd>Ctrl</kbd>+<kbd>X</kbd>, releasing, and pressing <kbd>H</kbd> immediately expands or collapses the model's thinking blocks in the session.

---

## Checkpoint ✅

- [ ] `opencode.json` uses the top-level plural `providers.<id>.models.<m>.variants` array syntax
- [ ] Choosing a reasoning model via `/models` in the TUI opens the variant picker, or <kbd>Ctrl</kbd>+<kbd>T</kbd> cycles through tiers
- [ ] The metadata bar beneath the prompt input displays the active variant name (e.g., `· high`)
- [ ] Running `opencode run -m provider/model#variant --thinking "..."` executes at the chosen tier and prints the thinking output
- [ ] You know how to expand or collapse thinking blocks via the Command Palette or `session.thinking` / `session.toggle.thinking` in `~/.config/opencode/cli.json`

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| <kbd>Ctrl</kbd>+<kbd>T</kbd> does nothing and `/variants` shows `No variants available` | The current model has no reasoning variants | Switch to a reasoning-capable model, or configure `capabilities.reasoning` / `variants` under `providers.<id>.models.<m>` |
| Adding `variants` throws an error or does nothing | Legacy object syntax `{ "high": {...} }` was placed under plural `providers`, or the model ID is misspelled | Under plural `providers`, `variants` must be an array of objects with `id` (`[{ "id": "high", ... }]`); run `opencode models` to copy the exact model ID |
| Setting `"disabled": true` didn't hide a built-in variant | v2 `variants` items have no per-variant `disabled` field (that field is model-level) | Set `"capabilities": { "reasoning": { "supported": false } }` on the model to clear built-in variants, then list only the tiers you want in `variants` |
| `opencode run --variant high` fails with unknown option | The standalone `--variant` flag was removed in `v2.5.1` | Switch to `-m provider/model#high` |
| Anthropic `thinking` parameters have no effect on a relay | `openai-compatible` does not forward unknown keys from `settings` into the request payload | Put pass-through raw fields in the variant's `body`, or change `package` to `@opencode/ai/providers/anthropic-compatible` |
| Thinking blocks don't appear in the TUI and no shortcut works | `session.thinking` defaults to `"hide"`, and `session.toggle.thinking` defaults to `"none"` | Press <kbd>Ctrl</kbd>+<kbd>P</kbd> and search `Expand thinking`, or configure `session.thinking` and `keybinds["session.toggle.thinking"]` in `~/.config/opencode/cli.json` |

---

## Lesson Summary

You learned:

1. **Configuration structure**: Define variants in the plural `providers.<id>.models.<m>.variants` array inside `opencode.json`, with three override layers—`settings`, `headers`, and `body`
2. **Auto-generation and resetting**: Understand how `capabilities.reasoning` (`toggle` / `effort` / `budget`) derives built-in tiers, and how `{ "supported": false }` clears defaults before defining custom tiers
3. **Switching anywhere**: Use <kbd>Ctrl</kbd>+<kbd>T</kbd>, the automatic `/models` picker, and `/variants` (aliases `/thinking`, `/effort`) in the TUI; use `opencode run -m provider/model#variant` in the CLI
4. **Thinking block visibility**: Control TUI expand/collapse with `session.thinking` and `keybinds["session.toggle.thinking"]` in `~/.config/opencode/cli.json`, and enable CLI output with `--thinking`

---

## Related Lessons

- [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) — Layered loading and variable substitution across `opencode.json` and `cli.json`
- [5.1b Advanced Configuration](/en/5-advanced/01b-config-advanced) — Provider setup, model overrides, and v1 compatibility migration details
- [5.6b Keybindings](/en/5-advanced/06b-keybinds) — Customizing dot-notation TUI shortcuts in `cli.json`
- [5.24 CLI Automation](/en/5-advanced/24-cli-automation) — Complete reference for `opencode run` flags in scripts and CI

---

## Next Lesson Preview

> Up next: **[5.22 Debugging and Diagnostic Tools](/en/5-advanced/22-debugging)**.
>
> You'll learn:
> - How to use the four `opencode debug` subcommands (`agents`, `config`, `heap-dump`, and `paths`)
> - How to inspect the final merged `providers` and `variants` at a glance with `opencode debug config`
> - How to locate logs and the SQLite database to troubleshoot runtime issues fast

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| `Config.Model.Reasoning` and `variants` array schema | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L60-L111) | 60-111 |
| `Model.VariantID` and `provider/model#variant` parsing | [`packages/schema/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/model.ts#L17-L45) | 17-45 |
| String/object variant selection schema for the config `model` field | [`packages/schema/src/config/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/model.ts#L12-L39) | 12-39 |
| `Variant.supports()`, `Variant.resolve()`, and `budgets()` calculation | [`packages/core/src/variant.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/variant.ts#L8-L80) | 8-80 |
| OpenAI Chat / Responses / Open Responses variant parameters | [`packages/core/src/variant.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/variant.ts#L106-L130) | 106-130 |
| Anthropic Messages adaptive `effort` and manual `budgetTokens` | [`packages/core/src/variant.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/variant.ts#L321-L344) | 321-344 |
| Google Gemini (`thinkingLevel` / `thinkingBudget`) and OpenRouter variants | [`packages/core/src/variant.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/variant.ts#L393-L420) | 393-420 |
| Anthropic protocol `budgetTokens`/`budget_tokens` compatibility and budget clamping | [`packages/ai/src/protocols/anthropic-messages.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/protocols/anthropic-messages.ts#L266-L280) / [`L929-L936`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/protocols/anthropic-messages.ts#L929-L936) | 266-280, 929-936 |
| Replacing base variants via `capabilities.reasoning` and overlaying the `variants` array | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/provider.ts#L134-L154) / [`L254-L276`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/provider.ts#L254-L276) | 134-154, 254-276 |
| Runtime `withVariant()` merging `settings` (stripping `cache`), `headers`, and `body` | [`packages/core/src/model-resolver.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model-resolver.ts#L162-L191) | 162-191 |
| Compatibility migration from legacy singular `provider` to plural `providers` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L181-L189) / [`L613-L639`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L613-L639) | 181-189, 613-639 |
| Keybind definitions for `variant.cycle` (`ctrl+t`), `variant.list`, and `session.toggle.thinking` | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L180-L199) | 180-199 |
| TUI command bindings for `variant.cycle` and `/variants` (aliases `/thinking`, `/effort`) | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1013-L1037) | 1013-1037 |
| Opening `DialogVariant` automatically after selecting a model in `/models` | [`packages/tui/src/component/dialog-model.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-model.tsx#L42-L55) / [`packages/tui/src/component/dialog-variant.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-variant.tsx#L7-L43) | 42-55; 7-43 |
| Variant cycling order, preference persistence, and prompt metadata bar rendering | [`packages/tui/src/model-preference.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/model-preference.ts#L67-L75) / [`packages/tui/src/context/local.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/context/local.tsx#L489-L515) / [`packages/tui/src/component/prompt/metadata.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/metadata.tsx#L83-L98) | 67-75; 489-515; 83-98 |
| TUI `cli.json` `session.thinking` setting and expand/collapse thinking commands | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L156-L168) / [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L284-L296) / [`L1355-L1372`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1355-L1372) | 156-168; 284-296, 1355-1372 |
| CLI `opencode run -m provider/model#variant` and `--thinking` flag | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L446-L469) / [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L391-L405) | 446-469; 391-405 |

**Key Constants**:
- `EFFORTS = ["low", "medium", "high"]`: Generic default reasoning effort tiers
- `ADAPTIVE_THINKING = { type: "adaptive", display: "summarized" }`: Default adaptive thinking payload for Anthropic Claude 4.6+
- `ANTHROPIC_OUTPUT_TOKEN_MAX = 32_000` / `ALIBABA_THINKING_BUDGET_MAX = 64_000`: Ceilings for budget-based variants

**Key Functions**:
- `Variant.supports()` / `Variant.resolve()`: Translates `capabilities.reasoning` into provider-specific variant arrays
- `ModelResolver.withVariant()`: Merges variant `settings`, `headers`, and `body` when constructing requests
- `cycleModelVariant()`: Powers TUI <kbd>Ctrl</kbd>+<kbd>T</kbd> cycling between the default state and named variants

</details>
