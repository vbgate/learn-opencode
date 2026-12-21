---
title: "Third-Party Relay (Claude Code Compatible): Setup Guide"
subtitle: "baseURL (.../v1) + API Key (Choose One)"
course: "OpenCode Practical Course"
stage: "Stage 1"
lesson: "1.4f"
duration: "15 min"
practice: "5 min"
level: "Beginner"
description: "Learn to connect Anthropic-compatible third-party relays and gateways in OpenCode v2.5.1 with native providers config, plus v1 key compatibility."
tags:
  - "Model"
  - "Claude"
  - "Anthropic"
  - "Relay"
  - "baseURL"
prerequisite:
  - "1.2 Installation"
---

# Third-Party Relay (Claude Code Compatible)

::: tip Have an Official Claude Code Subscription? No Manual Relay Needed!
Starting with **OpenCode v2.2.3+**, OpenCode natively includes the **Claude Agent** provider: as long as Claude Code is installed locally and you've run `claude auth login`, simply type `/connect` inside OpenCode and select **Claude Agent** to reuse your local session directly—**no relay configuration or token extraction required**.

👉 See [1.4e Connect Claude (Claude Agent / Anthropic)](/en/1-start/04e-claude) for the native setup steps.

If you're using a third-party relay provider or a self-hosted enterprise gateway (where you only have a `baseURL` + `API Key`), continue following this guide.
:::

## 📝 Study Notes

Key takeaways from this lesson:

<img src="/images/1-start/claudecode-relay-notes.mini.webp"
     alt="Third-Party Relay (Claude Code Compatible) - Study Notes"
     data-zoom-src="/images/1-start/claudecode-relay-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

This lesson focuses on one task: connecting a third-party relay that claims compatibility with the Claude Code / Anthropic Messages protocol to OpenCode.

## What You'll Learn

You will complete 3 tasks:

1. Configure an independent provider (for example, `claudecode-relay`) in `opencode.json` pointing `baseURL` to the relay's `.../v1` endpoint
2. Configure your API Key (**choose one**: write it in `opencode.json` or save it to OpenCode's credential store via `opencode auth login`)
3. Select a model in `/models` and verify with a test message

---

## 🎒 Prerequisites

- [ ] Completed [1.2 Installation](/en/1-start/02-install) and can run `opencode`
- [ ] Obtained a `baseURL` and `API Key` from your relay service

Gather two values from your relay provider:

1. **baseURL**: The API endpoint URL provided by the relay
2. **API Key**: Typically formatted like `sk-...` or `k-...`

Rules for formatting `baseURL` (two common patterns):

1. If the provider already includes `/v1`, use it as-is: e.g., `https://url.com/v1`
2. If only the domain is provided, append `/v1`: e.g., `https://url.com` → `https://url.com/v1`

> Tip: Most Claude / Anthropic-compatible relays expose their messages endpoint at `.../v1/messages`, which makes it easy to check whether your `baseURL` is missing `/v1`.

---

## Follow Along

### Step 1: Configure an Independent Provider in `opencode.json`

Edit your global configuration file `~/.config/opencode/opencode.json` (`opencode.jsonc` is also supported, as are project-level `opencode.json` or `.opencode/opencode.json`; OpenCode hot-reloads changes automatically on save, or you can run `/reload` manually).

Below is a custom provider using **OpenCode v2.5.1 native configuration keys** (using `claudecode-relay` as the provider ID):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "claudecode-relay": {
      "package": "@opencode/ai/providers/anthropic-compatible",
      "settings": {
        "baseURL": "https://url.com/v1"
      },
      "models": {
        "claude-sonnet-4-6": {
          "name": "Relay Sonnet 4.6",
          "limit": {
            "context": 200000,
            "output": 64000
          },
          "capabilities": {
            "input": ["text", "image"],
            "output": ["text"]
          },
          "settings": {
            "thinking": {
              "type": "enabled",
              "budgetTokens": 16000
            }
          }
        }
      }
    }
  }
}
```

Notes:

- `package` tells OpenCode which protocol driver to use for requests. For Claude / Anthropic Messages-compatible relays, use the built-in native package `@opencode/ai/providers/anthropic-compatible` (which supports both standard `x-api-key` and `authToken` authentication headers). If you omit this line, OpenCode cannot send Anthropic-protocol requests and calls will fail.
- Each key under `models` (such as `claude-sonnet-4-6`, `claude-opus-4-6`, or a date-stamped ID from your relay like `claude-opus-4-5-20251101`) is **both** the model ID shown in OpenCode **and** the default model name sent to the relay API—match your relay's documentation exactly.
- `models.<key>.name` is the display label; set it to any easy-to-recognize name (such as `"Relay Sonnet 4.6"`).
- `limit.context` and `limit.output` define the model's context window and max output length. **If left unconfigured, they default to 0, which disables auto-compaction.** Reference values for common Claude models are below (confirm exact caps with your relay):

| Model | `context` (Reference) | `output` (Reference) |
| --- | --- | --- |
| `claude-sonnet-5-5` / `claude-opus-5-5` | 200000 (or 1000000) | 64000 (or 128000) |
| `claude-sonnet-4-6` / `claude-opus-4-6` | 200000 (or 1000000) | 64000 (or 128000) |
| `claude-opus-4-5-20251101` / `claude-sonnet-4-5` | 200000 | 64000 |

> 💡 Want to understand how context compaction works and why `limit` matters? See [5.20 Context Compaction](/en/5-advanced/20-compaction).

::: details Is Legacy v1 Config Syntax Still Compatible? (`provider` / `npm` / `options` / `modalities`)
**Yes.** OpenCode v2.5.1's configuration normalizer (`ConfigNormalize`) automatically stays compatible with and migrates legacy v1 syntax. If you already have a working v1 config file, it will keep working after upgrading to v2.5.1 with no urgent rewrite required:

| Legacy v1 Key (Still Supported) | OpenCode v2.5.1 Native Key (Recommended) |
| --- | --- |
| `provider` | `providers` |
| `npm: "@ai-sdk/anthropic"` | `package: "@opencode/ai/providers/anthropic-compatible"` |
| `options` (provider & model levels) | `settings` |
| `models.<id>.modalities` | `models.<id>.capabilities` |

For new configurations, use the native v2.5.1 syntax shown above and avoid mixing legacy and native keys.
:::

### Optional: Place `capabilities` at the Model Level for Image / PDF Input

In OpenCode v2.5.1, custom models already default `capabilities.input` to `["text", "image"]`. If you want to explicitly declare image or PDF input support, place `capabilities` under `models.<modelID>.capabilities`—not at the provider level, and not inside `settings`.

✅ Correct (takes effect):

```jsonc
{
  "providers": {
    "claudecode-relay": {
      "models": {
        "claude-sonnet-4-6": {
          "capabilities": {
            "input": ["text", "image", "pdf"],
            "output": ["text"]
          },
          "settings": {
            "thinking": {
              "type": "enabled",
              "budgetTokens": 16000
            }
          }
        }
      }
    }
  }
}
```

❌ Common mistakes:

- `providers.claudecode-relay.capabilities` (too shallow—ignored or triggers validation errors)
- `providers.claudecode-relay.models.<modelID>.settings.capabilities` (too deep—not recognized as a capability declaration)

---

<AdInArticle />

### Step 2: Configure Your API Key (**Choose One**)

Choose just one of the following options to set your key:

#### Option 1: Put the Key in `opencode.json` (Simplest)

##### Approach A: Inline Key (Fastest)

```jsonc
{
  "providers": {
    "claudecode-relay": {
      "settings": {
        "baseURL": "https://url.com/v1",
        "apiKey": "your-api-key"
      }
    }
  }
}
```

If your relay requires `Authorization: Bearer <token>` instead of the `x-api-key` header, replace `apiKey` with `authToken` (do not set both at the same time).

::: warning Security Tip
Writing the key directly stores it in plain text inside your config file. For better security, use Approach B or Option 2.
:::

##### Approach B: Environment Variable (More Secure)

To avoid storing your key in plain text inside the config file, reference it with an `{env:...}` placeholder:

```jsonc
{
  "providers": {
    "claudecode-relay": {
      "settings": {
        "baseURL": "https://url.com/v1",
        "apiKey": "{env:CLAUDECODE_RELAY_API_KEY}"
      }
    }
  }
}
```

Then add the export to your shell profile (`~/.bashrc` or `~/.zshrc`):

```bash
export CLAUDECODE_RELAY_API_KEY="your-api-key"
```

After saving, run `source ~/.zshrc` (or `~/.bashrc`, or restart your terminal) so the variable takes effect.

#### Option 2: Store the Key in OpenCode's Credential Store

As soon as you add `claudecode-relay` to `opencode.json` in Step 1 and save, OpenCode v2.5.1 automatically registers it as a login-capable integration (you no longer need to pick `Other` as in v1).

Run directly in your terminal:

```bash
opencode auth login claudecode-relay
```

(Or type `/connect` inside OpenCode and search for `claudecode-relay`), then paste your API Key and press Enter.

OpenCode v2 stores credentials in a local SQLite database (no longer legacy v1's `auth.json`). Verify active credentials with:

```bash
opencode auth list
```

::: warning Important: Don't Configure Both
To avoid the confusion of updating a key only to find it didn't take effect, stick to one method:

- If you chose Option 1 (`settings.apiKey` in `opencode.json`), do not run `opencode auth login` for `claudecode-relay`.
- If you chose Option 2 (saved via `opencode auth login` / `/connect`), omit `settings.apiKey` from `opencode.json`.

Why: In OpenCode v2.5.1, whenever a credential saved via `opencode auth login` exists, request resolution **prioritizes the stored credential** and overrides `settings.apiKey`.
:::

---

### Step 3: Select a Model and Verify

Launch OpenCode (if it is already running, saving the config reloads automatically, or you can run `/reload`):

```bash
opencode
```

Enter:

```text
/models
```

Select `claudecode-relay/claude-sonnet-4-6` (or the model ID you configured) and send a quick test message:

```text
Hello, please briefly introduce yourself
```

---

## Checkpoint ✅

- [ ] `claudecode-relay/...` appears in `/models` and can be selected
- [ ] Sending a message returns an AI reply

---

## Troubleshooting

| Symptom | Cause | Solution |
| --- | --- | --- |
| 404 / Not Found | Incorrect `baseURL` | Check whether `baseURL` should end with `.../v1` and resolves to `.../v1/messages` |
| 401 / Unauthorized | Invalid key, missing permissions, or wrong auth header | Verify your key and balance; if the relay expects a Bearer token, switch `apiKey` to `authToken` |
| Error immediately after selecting a model | Unsupported model name | Confirm the configured model key matches the relay's exact model ID |
| Changing `apiKey` in `opencode.json` has no effect | An older key is still saved via `opencode auth login` | Run `opencode auth logout claudecode-relay` to remove the stored credential, or switch entirely to Option 2 |
| Image input fails | `capabilities` at the wrong nesting level or missing `image` | Place it at the model level: ensure `models.<modelID>.capabilities.input` includes `"image"` |

---

## Configuring Multiple Relay Providers

OpenCode supports configuring multiple relays simultaneously—just add separate entries under `providers`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "relay-a": {
      "package": "@opencode/ai/providers/anthropic-compatible",
      "settings": {
        "baseURL": "https://relay-a.com/v1",
        "apiKey": "{env:RELAY_A_API_KEY}"
      },
      "models": {
        "claude-opus-4-6": {
          "name": "Relay A Opus 4.6",
          "limit": {
            "context": 200000,
            "output": 64000
          }
        }
      }
    },
    "relay-b": {
      "package": "@opencode/ai/providers/anthropic-compatible",
      "settings": {
        "baseURL": "https://relay-b.com/v1",
        "apiKey": "{env:RELAY_B_API_KEY}"
      },
      "models": {
        "claude-sonnet-4-6": {
          "name": "Relay B Sonnet 4.6",
          "limit": {
            "context": 200000,
            "output": 64000
          }
        }
      }
    }
  }
}
```

Once configured, `/models` will show:
- `relay-a/claude-opus-4-6`
- `relay-b/claude-sonnet-4-6`

**When this helps**:
- Switch on demand when relays differ in pricing or speed
- Fail over quickly to a backup relay if one goes down
- Benchmark stability and latency across different relays side by side

---

## Note: Why Not Modify `providers.anthropic` Directly?

You technically can point `providers.anthropic` at a relay, but it's not recommended:

- It redirects your official `anthropic` provider configuration to the relay, making it harder to switch back to the official API or compare behavior when debugging
- It makes it easy to accidentally store a relay key under the official `anthropic` integration during `opencode auth login`, creating confusion when switching accounts later

Using a dedicated provider ID (such as `claudecode-relay` in this lesson) keeps your relay settings completely isolated from official `anthropic` and `claude-agent` configurations.

---

## Next Steps

- Return to [1.4 Connect Models Overview](/en/1-start/04-connect) to pick another provider path, or proceed to [2.1 Interface & Basic Operations](/en/2-daily/01-interface)

::: tip Stuck on Something?
Need help with your relay setup? [Join the community](/en/community) to connect with 2,000+ fellow learners for real-time Q&A.
:::

---

## Appendix: Source Code References

<details>
<summary><strong>Click to expand source locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| Config file discovery paths (`~/.config/opencode/opencode.json(c)` & project configs) | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/discovery.ts#L13-L186) | 13-186 |
| Native v2 `providers` configuration schema | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L75-L126) | 75-126 |
| Automatic v1 `provider` / `npm` / `options` / `modalities` compatibility migration | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L181-L190) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L120-L265) | 181-190, 120-265 |
| Custom provider auto-registration & `opencode auth login` entry | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/provider.ts#L36-L56) | 36-56 |
| Built-in `@opencode/ai/providers/anthropic-compatible` driver (`apiKey` / `authToken`) | [`packages/ai/src/providers/anthropic-compatible.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/providers/anthropic-compatible.ts#L9-L30) | 9-30 |
| Resolution precedence: stored credentials over `settings.apiKey` | [`packages/core/src/model-resolver.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model-resolver.ts#L341-L348) | 341-348 |
| `{env:VAR}` & `{file:path}` config variable substitution | [`packages/core/src/config/variable.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/variable.ts#L27-L52) | 27-52 |

</details>
