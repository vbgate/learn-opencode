---
title: "B6 Air-Gapped / Intranet Deployment"
subtitle: "Running OpenCode Reliably Without Internet Access"
course: "OpenCode Practical Course"
stage: "Stage 4"
lesson: "4.B6"
duration: "25 minutes"
practice: "15 minutes"
level: "Advanced"
description: "Configure OpenCode v2 for air-gapped or intranet networks: disable online fetches and updates, connect internal AI gateways, corporate proxies, and mTLS."
tags:
  - "Intranet"
  - "Air-Gapped"
  - "Enterprise"
  - "Deployment"
prerequisite:
  - "1.4 Connect Models"
  - "5.1 Configuration Reference"
---

# Air-Gapped / Intranet Deployment

> 💡 **TL;DR**: Disable online model fetches and auto-updates, configure your internal AI gateway (or local Ollama) along with corporate proxies and certificates, and run OpenCode reliably on an isolated intranet.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/4-scenarios/coder-intranet-notes.mini.webp"
     alt="B6 Air-Gapped / Intranet Deployment Study Notes"
     data-zoom-src="/images/4-scenarios/coder-intranet-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Run OpenCode `v2.5.1` stably in completely air-gapped environments with zero internet access
- Understand how v2's built-in model snapshot works alongside `OPENCODE_MODELS_PATH` and `OPENCODE_MODELS_URL`
- Connect a corporate AI gateway or local Ollama / vLLM using the v2 `providers.<id>` schema
- Configure corporate HTTP proxies, internal self-signed CA certificates, and mutual TLS (mTLS)
- Troubleshoot common intranet issues including startup timeouts, HTTP 401/403 errors, and TLS verification failures

---

## Your Current Struggles

- Your corporate network blocks internet access, and you worry OpenCode will stall fetching model lists or checking for updates at startup
- Search results are full of legacy v1 environment variables, leaving you unsure which ones still work in `v2.5.1`
- You need to wire up an internal OpenAI-compatible gateway (or vLLM / Ollama), but aren't sure how to write v2's `providers` block
- Your internal gateway uses a self-signed corporate CA or requires an HTTP proxy, causing requests to fail immediately

---

## When to Use This Approach

- Corporate intranets where workstations have no public internet access
- Strict compliance environments where no code or data may leave the internal network
- Air-gapped development labs and isolated data centers
- CI/CD pipelines where you want faster startup times without external network jitter

---

## 🎒 Before You Start

- [ ] Access to a working internal AI gateway (OpenAI-compatible endpoint) or local Ollama / vLLM
- [ ] Familiarity with basic model configuration in [1.4 Connect Models](/en/1-start/04-connect)
- [ ] (Optional) If running a source build rather than an official release binary, confirm ripgrep is installed locally with `rg --version` (official release packages bundle `rg`)

---

## Core Concepts

Compared with legacy v1, OpenCode `v2.5.1` is far better suited to isolated networks out of the box:

1. **Built-in offline `models-dev` catalog snapshot**: The binary bundles a `models-dev` snapshot directly. Even completely offline—without manually downloading a `models.json` file—disabling online fetches falls back cleanly to the built-in snapshot. Cached data now lives in an internal KV database rather than the legacy `~/.cache/opencode/models.json` path.
2. **No automatic `bun add @opencode-ai/plugin` on startup**: The notorious v1 startup hang caused by installing default plugins is gone in the v2 architecture. OpenCode only triggers `npm.add()` if your configuration explicitly declares an external npm plugin or an external provider SDK package that must be fetched on demand.

### Active Intranet Environment Variables in `v2.5.1`

| Environment Variable | Purpose | Recommended Value |
| --- | --- | --- |
| `OPENCODE_DISABLE_MODELS_FETCH` | Disable online fetching of the `models.dev` catalog (required offline) | `true` |
| `OPENCODE_MODELS_PATH` | Point to a local model catalog JSON file (optional; supports both v2 and legacy v1 `/api.json` formats) | `/path/to/models.json` |
| `OPENCODE_MODELS_URL` | Point to an internal model catalog mirror (do **not** set `OPENCODE_DISABLE_MODELS_FETCH=true` at the same time) | `https://models-mirror.company.internal` |
| `OPENCODE_DISABLE_AUTOUPDATE` | Disable automatic update checks (required offline) | `true` |
| `OPENCODE_DISABLE_FREE_MODELS` | Hide free external models so users don't select them by mistake | `true` |
| `OPENCODE_DISABLE_PROJECT_CONFIG` | Disable scanning project-level `.opencode/` config (alias: `OPENCODE_CONFIG_PROJECT_DISABLE`) | `true` (as needed) |
| `OPENCODE_DISABLE_CLAUDE_CODE` | Disable loading `.claude/` compatibility skills and prompts | `true` (as needed) |

::: info 📖 Legacy v1 Environment Variables Removed
If you are migrating from v1, the following four environment variables have been **removed** from the `v2.5.1` codebase and are no longer needed:
- `OPENCODE_DISABLE_DEFAULT_PLUGINS` (v2 no longer installs default npm plugins at startup)
- `OPENCODE_DISABLE_LSP_DOWNLOAD`
- `OPENCODE_DISABLE_EXTERNAL_SKILLS`
- `OPENCODE_DISABLE_SHARE`
:::

::: warning ⚠️ Audit Your Config File Too
Even with environment variables set, make sure `opencode.json` contains **no** external internet references:
- Do not put external `https://...` URLs in `instructions` or `skills`
- Do not list npm packages in `plugins` that require public npm registry access (unless an internal npm mirror is configured)
- Do not point `mcp.servers` at unreachable external remote MCP URLs
:::

---

<AdInArticle />

## Follow Along

### Step 1: Set Offline Environment Variables

**Why**  
Turn off online model catalog refreshes and update checks so startup makes zero external network requests.

::: code-group
```bash [macOS/Linux - Temporary]
export OPENCODE_DISABLE_MODELS_FETCH=true
export OPENCODE_DISABLE_AUTOUPDATE=true
export OPENCODE_DISABLE_FREE_MODELS=true
```

```bash [macOS/Linux - Permanent]
cat >> ~/.zshrc << 'EOF'
# OpenCode v2 air-gapped / intranet settings
export OPENCODE_DISABLE_MODELS_FETCH=true
export OPENCODE_DISABLE_AUTOUPDATE=true
export OPENCODE_DISABLE_FREE_MODELS=true
EOF

source ~/.zshrc
```

```powershell [Windows PowerShell - Temporary]
$env:OPENCODE_DISABLE_MODELS_FETCH = "true"
$env:OPENCODE_DISABLE_AUTOUPDATE = "true"
$env:OPENCODE_DISABLE_FREE_MODELS = "true"
```
:::

::: tip 💡 Need a Custom Model Catalog File or Internal Mirror?
- **Fully offline + custom catalog file**: Download `curl -o models.json https://models.dev/api.json` on an internet-connected machine, transfer it inside the network, and add `export OPENCODE_MODELS_PATH=/path/to/models.json` (v2 automatically converts legacy v1 `/api.json` files).
- **Internal mirror mode**: If your organization hosts an internal mirror, set `export OPENCODE_MODELS_URL=https://models-mirror.company.internal` and do **not** set `OPENCODE_DISABLE_MODELS_FETCH=true` (if your mirror only serves `/api.json`, v2 automatically falls back on a 404).
- If you only use your own configured internal gateway models, you can skip `OPENCODE_MODELS_PATH` altogether and start cleanly with the built-in snapshot.
:::

### Step 2: Configure Your Internal AI Gateway (`providers`)

**Why**  
Once external access is disabled, OpenCode needs your internal gateway endpoint, authentication environment variable, and model capabilities.

Create or edit `~/.config/opencode/opencode.json`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",

  // Optionally restrict usage strictly to the internal gateway via policies
  "policies": [
    { "action": "provider.use", "resource": "corp-gateway", "effect": "allow" },
    { "action": "provider.use", "resource": "*", "effect": "deny" }
  ],

  // v2 uses top-level plural "providers"
  "providers": {
    "corp-gateway": {
      "name": "Corporate AI Gateway",
      "env": ["CORP_AI_TOKEN"],
      // Always use the built-in package to avoid triggering public npm downloads
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": {
        "baseURL": "https://ai-gateway.company.internal/v1"
      },
      "models": {
        "qwen2.5-72b": {
          "name": "Qwen 2.5 72B",
          "capabilities": {
            "tools": true,
            "reasoning": { "supported": true }
          },
          "limit": { "context": 128000, "output": 8192 }
        },
        "glm-4": {
          "name": "GLM-4",
          "capabilities": {
            "tools": true
          },
          "limit": { "context": 128000, "output": 4096 }
        }
      }
    }
  },

  // Set the internal model as the default
  "model": "corp-gateway/qwen2.5-72b"
}
```

::: tip 💡 Using Local Ollama or vLLM?
Point `settings.baseURL` to `http://127.0.0.1:11434/v1` (Ollama) or `http://127.0.0.1:8000/v1` (vLLM). See [1.4g Ollama Configuration](/en/1-start/04g-ollama) for details.
:::

### Step 3: Configure Corporate Proxies & Self-Signed Certificates (As Needed)

**Why**  
Enterprise networks commonly enforce two policies: mandatory HTTP proxies for certain subnets, and private CAs or mutual TLS (mTLS) on internal gateways.

#### 1) HTTP/HTTPS Proxy

```bash
export HTTPS_PROXY="http://proxy.company.internal:8080"
export NO_PROXY="127.0.0.1,localhost,::1,.company.internal"
```

If you run OpenCode's background service, you can also persist environment variables directly onto the service:

```bash
opencode service set env HTTPS_PROXY http://proxy.company.internal:8080
opencode service set env NO_PROXY 127.0.0.1,localhost,::1,.company.internal
```

> Note: On startup, the OpenCode CLI automatically merges `127.0.0.1,localhost,::1` into `NO_PROXY` so loopback communication with the local server never routes through a proxy by accident.

#### 2) Corporate Self-Signed CA & Mutual TLS (mTLS)

- **Trust a corporate root CA**: Set `NODE_EXTRA_CA_CERTS=/path/to/company-ca.pem` (or `SSL_CERT_FILE`) in the runtime environment.
- **Gateway requires client certificates (mTLS)**: `v2.5.1` natively supports client certificate configuration under `providers.<id>.settings.tls`, loading PEM files with `{file:...}`:

```jsonc
{
  "providers": {
    "corp-gateway": {
      "settings": {
        "baseURL": "https://ai-gateway.company.internal/v1",
        "tls": {
          "cert": "{file:/etc/ssl/corp/client.pem}",
          "key": "{file:/etc/ssl/corp/client.key}"
        }
      }
    }
  }
}
```

### Step 4: Export Your API Token and Verify

```bash
export CORP_AI_TOKEN="your-internal-token"

# Launch an isolated standalone instance and stream server logs to stderr for easy debugging
OPENCODE_LOG_LEVEL=DEBUG opencode run --standalone -m corp-gateway/qwen2.5-72b "1+1=?" --print-logs
```

**What you should see**:
- Zero external network timeout errors
- A normal response from the model (for example, `2`)

---

## Checkpoint ✅

> All items must pass before moving on; if any fail, revisit the matching step:

- [ ] `OPENCODE_DISABLE_MODELS_FETCH=true` and `OPENCODE_DISABLE_AUTOUPDATE=true` are active (verify with `env | grep OPENCODE`)
- [ ] `opencode.json` configures your internal gateway with v2's `providers.<id>.settings.baseURL`
- [ ] `CORP_AI_TOKEN` is exported and valid
- [ ] `opencode run --standalone -m corp-gateway/qwen2.5-72b "1+1=?" --print-logs` returns a clean answer
- [ ] (Optional) `rg --version` works locally if you aren't using an official release package

---

## Common Pitfalls

| Symptom | Likely Cause | How to Fix It |
| --- | --- | --- |
| `"model not found"` error | Model ID doesn't match the key under `providers.<id>.models` | Verify `-m <provider>/<model>` matches your config keys verbatim |
| Model request returns HTTP 401/403 | Token isn't exported or has expired | Check that `CORP_AI_TOKEN` is valid and exported in the current shell |
| `UNABLE_TO_VERIFY_LEAF_SIGNATURE` error | Internal gateway uses a corporate self-signed CA | Set `NODE_EXTRA_CA_CERTS=/path/to/company-ca.pem` |
| External plugin or SDK loading stalls | Configured an external npm package like `@ai-sdk/...` instead of the built-in `@opencode/ai/providers/openai-compatible` | Switch to the built-in package, or configure an internal npm mirror (`~/.bunfig.toml` / `.npmrc`) |
| `grep` tool unavailable | Running a non-official build without `rg` installed locally | Install `ripgrep` or point `OPENCODE_RIPGREP_PATH` to a local `rg` binary |

### Configuring an Internal npm Mirror for External Plugins / SDKs

If you genuinely need third-party plugins inside an isolated network, point `~/.bunfig.toml` at your company's private npm registry:

```toml
[install]
registry = "http://npm-mirror.company.internal/"
```

---

## Lesson Summary

You learned how to:

1. **Set core offline switches**: `OPENCODE_DISABLE_MODELS_FETCH=true`, `OPENCODE_DISABLE_AUTOUPDATE=true`, and `OPENCODE_DISABLE_FREE_MODELS=true`
2. **Use v2's model catalog mechanism**: rely on the built-in offline snapshot out of the box, or opt into `OPENCODE_MODELS_PATH` / `OPENCODE_MODELS_URL` as needed
3. **Configure internal providers**: connect corporate gateways using v2 `providers.<id>`, `settings.baseURL`, `capabilities`, and `policies`
4. **Adapt to enterprise networking**: configure `HTTPS_PROXY`/`NO_PROXY`, self-signed CAs, and `settings.tls` (mTLS)
5. **Troubleshoot cleanly**: inspect live server diagnostics with `OPENCODE_LOG_LEVEL=DEBUG opencode run --standalone ... --print-logs`

---

## Next Lesson Preview

> Want to take enterprise rollout even further with centralized authentication (so teammates don't have to manage tokens by hand)? Continue to **[5.11a Enterprise Authentication Integration](/en/5-advanced/11a-enterprise-auth)**.

::: tip 🏢 Rolling Out OpenCode on a Corporate Intranet?
If your team is setting up an internal AI gateway, compliance policies, self-signed CAs, or internal workshops, reach out via [Community & Enterprise Rollout](/en/community#enterprise)—and feel free to bookmark this page in your internal engineering Wiki.
:::

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| Model catalog & project config env vars (`OPENCODE_MODELS_URL` / `OPENCODE_MODELS_PATH` / `OPENCODE_DISABLE_MODELS_FETCH` / `OPENCODE_DISABLE_PROJECT_CONFIG`) | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L117-L140) | 117-140 |
| Auto-update switch (`OPENCODE_DISABLE_AUTOUPDATE`) | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L605-L615) | 605-615 |
| Disable free models switch (`OPENCODE_DISABLE_FREE_MODELS`) | [`packages/core/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model.ts#L140-L150) | 140-150 |
| Built-in model catalog snapshot, KV cache, and mirror fallback logic | [`packages/core/src/models-dev.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/models-dev.ts#L955-L1070) | 955-1070 |
| `providers` config schema and `settings.tls` (mTLS) definition | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L1-L130) | 1-130 |
| `Provider.Tls` client certificate schema | [`packages/schema/src/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/provider.ts#L80-L105) | 80-105 |
| CLI automatic loopback merge into `NO_PROXY` | [`packages/cli/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/index.ts#L25-L34) | 25-34 |
| Global `--print-logs` and `--standalone` flags | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L8-L20) | 8-20 |

</details>
