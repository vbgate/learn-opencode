---
title: "5.11a Enterprise Auth: SSO & Well-Known | OpenCode Tutorial"
subtitle: "Connecting Your Unified Authentication and Organization Default Configuration"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.11a"
duration: "30 minutes"
practice: "35 minutes"
level: "Advanced"
description: "Learn OpenCode v2.5.1 enterprise auth: configure managed policies, /.well-known/opencode discovery with 10-min refresh, and @opencode/plugin OAuth plugins."
tags:
  - "Enterprise"
  - "Authentication"
  - "Configuration"
  - "Plugins"
prerequisite:
  - "5.1a Configuration Basics"
  - "5.11 Enterprise Features"
---

# Enterprise Authentication Integration

> 💡 **TL;DR**: Connect the token issued by your company's unified login to OpenCode so teammates never paste API keys by hand and default straight to your internal models.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/enterprise-auth-notes.mini.webp"
     alt="5.11a Enterprise Authentication Integration Study Notes"
     data-zoom-src="/images/5-advanced/enterprise-auth-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

This lesson focuses on one practical goal: **making OpenCode work out of the box on your company's internal network**.

In OpenCode `v2.5.1`, there are three paths for enterprise authentication (from lowest effort to highest flexibility):

1. **Method A (Environment Variables + Managed Config)**: Inject the token yourself, configure your internal gateway under the plural `providers.<id>` key, and control allowed providers with system-level managed config directories and `policies`.
2. **Method B (`/.well-known/opencode`)**: Run `opencode auth login <url>` to execute `auth.command` and persist the credential to the SQLite database (`opencode.db`), load `config` / `remote_config` on startup, and let the background poller call `wellknown.refresh()` every 10 minutes to sync configuration changes.
3. **Method C (Authentication Plugin)**: When you need OAuth, automatic token refresh, session revocation, or dynamic request rewriting, register custom authentication methods with `@opencode/plugin`'s `ctx.integration.transform`.

::: tip 💡 Fastest Way to Read This Lesson
- Start with the "Comparison of the Three Integration Methods" diagram below to pick the path that matches your team
- Then jump straight to the matching walkthrough: Method A (Environment Variables) / Method B (well-known) / Method C (Authentication Plugin)
:::

## What You'll Learn

- Wire your company's unified authentication token into OpenCode so teammates don't configure keys manually
- Govern internal providers centrally with system-managed configuration directories and `policies` (replacing legacy `disabled_providers`)
- Distribute team defaults via `/.well-known/opencode` and manage SQLite credentials with the `opencode auth` CLI
- Know when environment variables are enough, when well-known is the right fit, and when to write an `@opencode/plugin` authentication plugin

<img src="/images/5-advanced/11a-auth-3ways.mini.webp"
     alt="Comparison of the Three Integration Methods"
     data-zoom-src="/images/5-advanced/11a-auth-3ways.webp" width="1200" height="669" decoding="async" loading="lazy" />

---

## Your Current Challenges

- Your organization has unified authentication (SSO or a central AI gateway), while OpenCode defaults to per-provider API keys
- Having every developer copy-paste tokens is error-prone, fragile when tokens expire, and increases leak risk
- You want OpenCode to pick up corporate credentials automatically on team machines and default exclusively to internal models

---

## When to Use This

- You can obtain a token with a single command (for example, `corpctl token` or `sso login --print-token`)
- You have an internal domain capable of serving `https://<host>/.well-known/opencode`
- You want to manage default models, internal providers, and policies restricting external providers from one place

---

## 🎒 Before You Start

- [ ] Read [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) and [5.5 Permission Control](/en/5-advanced/05-permissions)
- [ ] Have an internal domain ready, such as `https://ai.company.internal`
- [ ] Have a token command ready (non-interactive is recommended: print the token directly to stdout without prompting on stdin)

::: info ℹ️ What Does "Token" Mean Here?
What an OpenCode provider ultimately consumes is a string: an API key, a Bearer token, or a short-lived credential issued by your internal gateway.

The goal of this lesson is to pass that string securely to OpenCode—via environment variables, well-known discovery, or a custom plugin—so your internal provider picks it up automatically.
:::

---

## Core Concepts

OpenCode `v2.5.1` models credentials and integrations through an `Integration` + `Credential` architecture. All saved credentials are persisted centrally in the SQLite database (`opencode.db`; inspect its location with `opencode debug paths db`—the legacy plaintext `auth.json` is no longer used).

For enterprise intranets, three integration patterns cover almost every scenario:

1. **Environment Variables + System-Managed Config**: Inject credentials from the workstation, Kubernetes, or CI, declare the internal gateway under `providers.<id>` in `opencode.json`, and deploy `policies` in the system-managed directory whenever you need to enforce blocking external providers.
2. **well-known Organization Discovery**: Running `opencode auth login <url>` fetches `<url>/.well-known/opencode`, executes `auth.command` to store the credential, and loads `config` / `remote_config`. Once the server is running, it polls `wellknown.refresh()` every **10 minutes** and reloads configuration automatically whenever the manifest changes.
3. **Custom Authentication Plugin**: Use `@opencode/plugin`'s `ctx.integration.transform` to register `key`, `env`, `oauth`, `command`, or `external` methods—with `oauth` natively supporting `authorize`, `refresh`, and `revoke`.

::: info 🤔 What Is well-known?
`/.well-known/` is a standard convention for exposing service-discovery metadata at a fixed URL path. For enterprise environments, OpenCode defines `/.well-known/opencode`, which returns a JSON manifest with three optional top-level fields:

- `auth`: Specifies the command OpenCode runs to fetch a token (`auth.command`) and the config variable name to bind it to (`auth.env`)
- `config`: Embedded organization default configuration
- `remote_config`: Optional; uses `{ "url": "...", "headers": { ... } }` to point to an external configuration JSON file. Both the URL and header values support `{env:VAR}` substitution, and the fetched config overlays the embedded `config`

Note: OpenCode executes `auth.command` directly and fetches and merges `config` / `remote_config`. Only host `/.well-known/opencode` on a trusted internal domain under your control.
:::

::: details 📦 System-Managed Config Paths and Policy Precedence
In `v2.5.1`, OpenCode discovers platform-specific system-managed directories via `ConfigDiscovery.systemDirectory()`:

- **macOS**: `/Library/Application Support/opencode/`, plus MDM managed preferences at `/Library/Managed Preferences/<user>/ai.opencode.managed.plist` or `/Library/Managed Preferences/ai.opencode.managed.plist`
- **Linux**: `/etc/opencode/`
- **Windows**: `C:\ProgramData\opencode\` (resolved from the system drive root rather than trusting the modifiable `%ProgramData%` environment variable)

For `policies` declarations, managed policies loaded earlier take precedence over user and project configurations (`ConfigPolicyPlugin` evaluates policy statements for `provider.use`, `integration.use`, `mcp.use`, `skill.use`, and `websearch.use`). In practice:
- Use `wellknown.config` for a smooth "out-of-the-box team default"
- Use system-managed directories or MDM to distribute `policies` when you must enforce restrictions on external providers or specific accounts
:::

---

## Follow Along

### Step 1: Choose Your Integration Method

**Why**  
Picking the right approach upfront saves rework later.

| Your Setup | Best Fit |
| --- | --- |
| You already have a static key (or inject tokens via K8s/CI) and want system-level policy governance | Method A: Environment Variables + Managed Config |
| A single CLI command prints a token, and you want centrally distributed defaults that stay in sync | Method B: well-known |
| You need OAuth, automatic refresh for short-lived tokens, session revocation, or dynamic request handling | Method C: Authentication Plugin |

### Step 2 (Method A): Environment Variables + Managed Config (Simplest)

**Why**  
If your local environment, Kubernetes cluster, or CI pipeline already injects the token as an environment variable, OpenCode needs no extra login step at all.

1. Declare your internal gateway in `opencode.json` using the `v2.5.1` plural `providers.<id>` schema, specifying the environment variable via `env` and the gateway endpoint via `settings.baseURL`:

```jsonc
// opencode.json (or system-managed /etc/opencode/opencode.json)
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "corp-gateway": {
      "name": "Company AI Gateway",
      "env": ["COMPANY_AI_TOKEN"],
      "package": "@ai-sdk/openai-compatible",
      "settings": {
        "baseURL": "https://ai-gateway.company.internal/v1"
      },
      "models": {
        "qwen2.5-72b": {
          "name": "Qwen 2.5 72B",
          "capabilities": {
            "tools": true,
            "temperature": true,
            "reasoning": { "supported": true }
          },
          "limit": { "context": 128000, "output": 8192 }
        }
      }
    }
  },
  "model": "corp-gateway/qwen2.5-72b"
}
```

2. To restrict usage strictly to your internal provider and block all external providers, add `policies` to `opencode.json` inside the system-managed directory (replacing v1's `disabled_providers`):

```jsonc
// /etc/opencode/opencode.json or /Library/Application Support/opencode/opencode.json
{
  "policies": [
    { "action": "provider.use", "resource": "corp-gateway", "effect": "allow" },
    { "action": "provider.use", "resource": "*", "effect": "deny" }
  ]
}
```

3. Export the environment variable and verify:

::: code-group
```bash [macOS/Linux]
export COMPANY_AI_TOKEN="<your-token>"
opencode run --standalone --model corp-gateway/qwen2.5-72b "ping"
```

```powershell [Windows PowerShell]
$env:COMPANY_AI_TOKEN = "<your-token>"
opencode run --standalone --model corp-gateway/qwen2.5-72b "ping"
```
:::

**You should see**: `opencode run` returns a normal response from your internal model.

::: tip 💡 Ideal for Kubernetes and CI
Inject `COMPANY_AI_TOKEN` as a Kubernetes Secret or CI Secret so workloads authenticate without any interactive login.
:::

### Step 3 (Method B): Use well-known for Unified Login and Organization Config Distribution

**Why**  
well-known consolidates token acquisition and default configuration distribution behind a single organizational endpoint: `https://<host>/.well-known/opencode`.

::: warning ⚠️ Config Refresh vs. Token Renewal Boundaries
- **Configuration refreshes automatically**: In `v2.5.1`, once a well-known source is registered on a machine, OpenCode runs `wellknown.refresh()` in the background every **10 minutes** to detect remote manifest updates and reload config automatically. If the endpoint is temporarily unreachable, OpenCode falls back to the last cached manifest and config.
- **Tokens do not renew automatically**: `auth.command` runs only once when you execute `opencode auth login <url>`, saving the output to the SQLite database. If your tokens expire quickly (for example, after 1 hour), use Method C with `@opencode/plugin`'s OAuth `refresh` callback for automatic renewal.
:::

<img src="/images/5-advanced/11a-auth-wellknown-flow.mini.webp"
     alt="well-known Workflow"
     data-zoom-src="/images/5-advanced/11a-auth-wellknown-flow.webp" width="1200" height="669" decoding="async" loading="lazy" />

#### 3.1 Prepare the `/.well-known/opencode` Response

**Why**  
This JSON manifest drives everything `opencode auth login <url>` does: which command fetches the token, which config variable name receives it, and what organization defaults to apply.

Here is a minimal `v2.5.1`-compliant manifest served at `https://ai.company.internal/.well-known/opencode`:

```jsonc
{
  "auth": {
    "command": ["corpctl", "ai", "token", "--format=plain"],
    "env": "COMPANY_AI_TOKEN"
  },

  // Optional: host organization config on a separate service; supports {env:...} substitution
  "remote_config": {
    "url": "https://config.company.internal/opencode.json",
    "headers": {
      "Authorization": "Bearer {env:COMPANY_AI_TOKEN}"
    }
  },

  "config": {
    "$schema": "https://opencode.ai/config.json",
    "providers": {
      "corp-gateway": {
        "name": "Company AI Gateway",
        "package": "@ai-sdk/openai-compatible",
        "settings": {
          "baseURL": "https://ai-gateway.company.internal/v1",
          "apiKey": "{env:COMPANY_AI_TOKEN}"
        },
        "models": {
          "qwen2.5-72b": {
            "name": "Qwen 2.5 72B",
            "capabilities": {
              "tools": true,
              "temperature": true,
              "reasoning": { "supported": true }
            },
            "limit": { "context": 128000, "output": 8192 }
          }
        }
      }
    },
    "model": "corp-gateway/qwen2.5-72b"
  }
}
```

**You should see**: Opening `https://ai.company.internal/.well-known/opencode` in a browser or fetching it with `curl` returns the JSON above.

::: warning ⚠️ Key Details
- `auth.command` must be executable on developer machines or containers; its stdout is stored as the credential.
- `auth.env` is a configuration substitution variable name used to resolve `{env:COMPANY_AI_TOKEN}` inside config; it is not exported into your system shell's `process.env`.
:::

#### 3.2 Log In with `opencode auth login` and Manage SQLite Credentials

**Why**  
`opencode auth login <url>` discovers `/.well-known/opencode`, executes `auth.command`, and saves the resulting credential in the SQLite database (`opencode.db`).

```bash
# 1. Log in to your organization's well-known endpoint
opencode auth login https://ai.company.internal

# 2. List connected integrations and credentials (supports --format json)
opencode auth list
opencode auth list --format json

# 3. Switch the active account when an integration has multiple accounts
opencode auth switch https://ai.company.internal

# 4. Export / import credentials (for controlled migration or CI injection; contains sensitive secrets)
opencode auth export https://ai.company.internal > corp-cred.json
opencode auth import corp-cred.json
```

**You should see**: `opencode auth list` displays `https://ai.company.internal` along with its connection status.

#### 3.3 Verify That Organization Defaults Are Active

```bash
opencode run --standalone --model corp-gateway/qwen2.5-72b "Summarize the current directory structure in 3 sentences"
```

**You should see**: A normal response from the internal model. If configuration behaves unexpectedly, run `opencode debug config` to inspect the loading order across config sources.

### Step 4 (Method C): Build an Authentication Plugin with `@opencode/plugin` (Most Flexible)

**Why**  
When you need full OAuth flows, automatic refresh for short-lived tokens, remote logout revocation, or custom credential checks, `v2.5.1` provides the standard `@opencode/plugin` `ctx.integration.transform` API, replacing the legacy v1 `auth` hook.

Inside `ctx.integration.transform`, call `integrations.method.update(...)` to register any of five authentication method types for a given `integrationID`:
- `oauth`: Supports `mode: "auto"` (local callback server) or `mode: "code"` (manual authorization code paste), plus optional `refresh` (automatic renewal before expiry) and `revoke` (remote session revocation on logout)
- `key`: API key prompt input
- `env`: Declares which environment variables supply the credential
- `command`: Runs a local command to obtain the credential
- `external`: Delegates to an external authentication flow

#### 4.1 Create a `v2.5.1` Authentication Plugin Skeleton

Save the file at `.opencode/plugins/corp-auth.ts` (or reference it through the `plugins` field in `opencode.json`):

```ts
import { define } from "@opencode/plugin"

export default define({
  id: "corp.auth",
  async setup(ctx) {
    await ctx.integration.transform((integrations) => {
      integrations.update("corp-gateway", (integration) => {
        integration.name = "Company AI Gateway"
      })

      integrations.method.update({
        integrationID: "corp-gateway",
        method: {
          id: "corp-sso",
          type: "oauth",
          label: "Login with Company SSO",
        },
        async authorize() {
          return {
            url: "https://sso.company.internal/oauth/authorize?client_id=opencode",
            instructions: "Complete company SSO login in your browser and paste the returned authorization code",
            mode: "code",
            async callback(code) {
              // Exchange the authorization code for your gateway's access and refresh tokens
              return {
                type: "oauth",
                access: `<access-token-for-${code}>`,
                refresh: "<refresh-token>",
                expires: Date.now() + 3600 * 1000,
              }
            },
          }
        },
        async refresh(credential) {
          // OpenCode acquires a lock and calls refresh automatically before expiry (5 minutes ahead by default)
          return {
            ...credential,
            access: "<new-access-token>",
            expires: Date.now() + 3600 * 1000,
          }
        },
        async revoke(_credential) {
          // Optional: notify your SSO provider to revoke the session on opencode auth logout
        },
      })
    })
  },
})
```

#### 4.2 Log In Through the Plugin with `opencode auth login`

```bash
opencode auth login corp-gateway --method corp-sso
```

**You should see**: The terminal prints the SSO login URL and instructions. Once you finish authorizing, OpenCode saves the credential to the SQLite database and the `Credential` service automatically calls `refresh` before the token expires.

---

## Checklist ✅

- [ ] Method A: After configuring `providers.<id>` for your internal gateway and injecting the environment variable, `opencode run --standalone --model corp-gateway/...` succeeds
- [ ] Method B: `https://<host>/.well-known/opencode` returns valid JSON, and both `opencode auth login <url>` and `opencode auth list` succeed
- [ ] Method C: With your `@opencode/plugin` loaded, `opencode auth login corp-gateway` completes your custom `oauth` flow and stores credentials
- [ ] Your team's default model points to the internal provider, and external providers are restricted via system-managed `policies` where required

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| `echo $COMPANY_AI_TOKEN` is empty in another terminal after login | `auth.env` in well-known is used strictly for config variable substitution and is not written to your shell's `process.env` | Reference `"{env:COMPANY_AI_TOKEN}"` in `providers.<id>.settings.apiKey` and verify with `opencode run` |
| Legacy `provider` or `disabled_providers` fields have no effect | `v2.5.1` uses the plural `providers` map and the `policies` array | Migrate to `providers.<id>` and control allow/deny rules via `provider.use` in `policies` |
| Cannot find `~/.local/share/opencode/auth.json` | Credentials moved to the SQLite database (`opencode.db`) in `v2.5.1` | Manage credentials with `opencode auth list` / `export` / `import` and inspect the DB path with `opencode debug paths db` |
| `opencode auth login <url>` fails discovery | `/.well-known/opencode` is unreachable, timed out (15 seconds), or returned non-JSON content (such as an SSO HTML login page) | Run `curl -i https://<host>/.well-known/opencode` first to verify the HTTP status code and JSON body |
| Remote well-known config changes don't show up immediately locally | Background polling runs on a 10-minute interval | Wait for the next 10-minute refresh cycle, restart the service, or rerun `opencode auth login <url>` |
| Login works in a container but fails locally (or vice versa) | Differences in trusted root CA chains or `auth.command` paths | Install your corporate root CA certificate in both environments and verify `auth.command` is executable in both |
| Security concerns around well-known discovery | The remote JSON manifest can supply both `auth.command` and `config` | Host only on a trusted internal domain, restrict access, audit manifest changes, and backstop rules with system-managed `policies` |

---

## Lesson Summary

You learned how to:

1. **Environment Variables + Managed Config**: The lowest-friction option—pair `providers.<id>` with system-managed `policies` across workstations, Kubernetes, and CI
2. **well-known**: Ideal for team-wide login and default config rollout, storing credentials in SQLite and polling config updates every 10 minutes
3. **Authentication Plugins**: Use `@opencode/plugin`'s `ctx.integration.transform` for OAuth, automatic token refresh, and session revocation

---

## Next Lesson Preview

> In the next lesson, we dive into the plugin system as a whole—beyond authentication, you'll learn how to extend tools, intercept events, and tailor workflows.
>
> Next: **[5.12a Plugin Basics](/en/5-advanced/12a-plugins-basics)**.

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| System-managed config directories (macOS/Linux/Windows) and MDM plist discovery | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/discovery.ts#L28-L64) | 28-64 |
| `providers.<id>` integration and environment-variable method registration | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/provider.ts#L36-L56) | 36-56 |
| `Config.Provider` schema (`env`, `package`, `settings`, `models`) | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L113-L126) | 113-126 |
| Managed `policies` enforcement (`provider.use`, `integration.use`, etc.) | [`packages/core/src/config/plugin/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/policy.ts#L29-L96) | 29-96 |
| `policies` Action and Statement schema definitions | [`packages/schema/src/config/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/policy.ts#L24-L43) | 24-43 |
| `/.well-known/opencode` manifest parsing, caching, and `refresh()` implementation | [`packages/core/src/wellknown.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/wellknown.ts#L12-L176) | 12-176 |
| Background 10-minute well-known polling and config reload | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L501-L532) | 501-532 |
| `opencode auth login <url>` well-known discovery and interactive login flow | [`packages/cli/src/commands/handlers/auth/login.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/login.ts#L61-L79) | 61-79 |
| `opencode auth list / logout / export / import / switch` CLI definitions | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L189-L250) | 189-250 |
| SQLite credential persistence and locked OAuth refresh (5 minutes before expiry) | [`packages/core/src/credential.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/credential.ts#L32-L60) | 32-60 |
| `@opencode/plugin` `ctx.integration.transform` and 5 auth method interfaces | [`packages/plugin/src/promise/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin/src/promise/integration.ts#L10-L114) | 10-114 |

**Key Types**:
- `WellKnown.Manifest`: `{ auth?: { command, env }, config?, remote_config?: { url, headers? } }`
- `IntegrationMethod`: `oauth` | `command` | `key` | `external` | `env`

</details>
