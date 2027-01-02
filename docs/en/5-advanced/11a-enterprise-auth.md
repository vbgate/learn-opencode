---
title: "5.11a Enterprise Auth: SSO & Well-Known"
subtitle: "Connecting Your Unified Authentication and Organization Default Configuration"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.11a"
duration: "36 minutes"
practice: "40 minutes"
level: "Advanced"
description: "Master OpenCode v2 enterprise auth: env vars, managed config with Windows Group Policy, 10-min well-known polling, identities SSO, and auth plugins."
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

> 💡 **TL;DR**: Wire the token from your company's unified login into OpenCode so teammates never paste API keys by hand and every session defaults to your internal models.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/enterprise-auth-notes.mini.webp"
     alt="5.11a Enterprise Authentication Integration Study Notes"
     data-zoom-src="/images/5-advanced/enterprise-auth-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

This lesson focuses on one practical goal: **making OpenCode work out of the box on your company's internal network**.

In OpenCode `v2.6.3`, there are four paths to enterprise authentication (from the simplest to the most flexible):

1. **Method A (Environment Variables + Managed Config)**: You inject the token yourself, configure the internal gateway under the plural `providers.<id>` key, and control what is available with `policies`, deployed through the system-level managed config directory, MDM, or Windows Group Policy.
2. **Method B (`/.well-known/opencode`)**: Run `opencode auth login <url>` to execute `auth.command` and store the credential in the SQLite database, load `config` / `remote_config` at startup, and let a background poller call `wellknown.refresh()` every 10 minutes to pick up configuration changes.
3. **Method C (Authentication Plugin)**: When you need OAuth, automatic refresh, session revocation, or dynamic request rewriting, register custom authentication methods through `@opencode/plugin`'s `ctx.integration.transform`.
4. **Method D (`identities` Company Single Sign-On)**: Enabled by default in `v2.6.3`, with no experimental flag required anymore. Declare an `oidc` or `command` identity in your configuration, reference it from providers and remote MCP servers with `identity`, and tokens are fetched and renewed automatically.

::: tip 💡 Fastest Way to Read This Lesson
- Start with the "Comparison of the Three Integration Methods" diagram below and pick the path that most closely matches your team
- Then jump straight to the matching walkthrough: Method A (Environment Variables) / Method B (well-known) / Method C (Authentication Plugin) / Method D (identities)
:::

## What You'll Learn

- Wire your company's unified authentication token into OpenCode so nobody on the team has to enter keys by hand
- Govern internal providers centrally with system-level managed configuration and `policies` (replacing the legacy `disabled_providers`)
- Distribute team defaults through `/.well-known/opencode` and manage SQLite credentials with the `opencode auth` commands
- Connect an OIDC login or a token command through `identities`, enabled by default, and let gateways such as LiteLLM and Kong reference it
- Tell when environment variables are enough, when to use well-known, when to use `identities`, and when you must write an `@opencode/plugin` authentication plugin

<img src="/images/5-advanced/11a-auth-3ways.mini.webp"
     alt="Comparison of the Three Integration Methods"
     data-zoom-src="/images/5-advanced/11a-auth-3ways.webp" width="1200" height="669" decoding="async" loading="lazy" />

---

## Your Current Challenges

- Your company has unified authentication (SSO or a central gateway), but OpenCode defaults to per-provider API keys
- Having every developer copy-paste tokens is a hassle, the tokens expire, and leaks are all too easy
- You want OpenCode on team machines to pick up corporate credentials automatically and use only internal models by default

---

## When to Use This

- You can obtain a token with a single command (for example, `corpctl token` or `sso login --print-token`)
- You have an internal domain that can serve `https://<host>/.well-known/opencode`
- You have an OpenID Connect identity provider (Okta, Entra ID, Keycloak, and so on) and want employees to sign in once through the browser
- You want to centrally manage default models, internal providers, and policies that disable external providers

---

## 🎒 Before You Start

- [ ] Read [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) and [5.5 Permission Control](/en/5-advanced/05-permissions)
- [ ] Have an internal domain ready, such as `https://ai.company.internal`
- [ ] Have a token command ready (non-interactive is recommended: it prints the token straight to stdout without depending on any stdin interaction)

::: info ℹ️ What Does "Token" Mean Here?
What an OpenCode provider ultimately needs is usually a string: an API key, a Bearer token, or a short-lived credential issued by your gateway.

The goal of this lesson is to hand that string to OpenCode securely—through environment variables, well-known, `identities`, or a custom plugin—so your internal provider picks it up automatically.
:::

---

## Core Concepts

OpenCode `v2.6.3` models credentials and integrations as an `Integration` + `Credential` architecture, and every saved credential is persisted in the SQLite database (view its path with `opencode debug paths db`; the legacy plaintext `auth.json` is no longer used).

For enterprise intranets, there are four common integration patterns:

1. **Environment Variables + System-Managed Config**: Credentials are injected as environment variables from the workstation, Kubernetes, or CI, and `opencode.json` declares the internal gateway under `providers.<id>`. When you need to enforce a ban on external providers, deploy `policies` through the system-level managed directory, MDM, or Group Policy.
2. **well-known Organization Discovery**: After you run `opencode auth login <url>`, OpenCode requests `<url>/.well-known/opencode`, runs `auth.command` to store the credential, and loads `config` / `remote_config`. Once the server starts, it polls `wellknown.refresh()` every **10 minutes** and triggers a configuration reload automatically whenever the manifest changes.
3. **Custom Authentication Plugin**: Use `@opencode/plugin`'s `ctx.integration.transform` to register `key`, `env`, `oauth`, `command`, or `external` authentication methods; `oauth` natively supports `authorize`, `refresh`, and `revoke`.
4. **`identities` Company Single Sign-On**: Define how to obtain a token under the top-level `identities` key (`oidc` for browser login, or `command` for a token command), and reference it from providers and remote MCP servers through the `identity` field. This is the recommended approach in `v2.6.3` and is enabled by default.

::: info 🤔 What Is well-known?
`/.well-known/` is a standard convention for exposing service-discovery information at a fixed URL path. For enterprise setups, OpenCode defines `/.well-known/opencode`, which returns a JSON manifest with three optional fields:

- `auth`: Tells OpenCode which command to run to obtain a token (`auth.command`) and which variable name to map the token to (`auth.env`)
- `config`: Organization default configuration, embedded directly
- `remote_config`: Optional; uses `{ "url": "...", "headers": { ... } }` to point to a standalone configuration JSON. Both the URL and header values support `{env:VAR}` substitution, and the fetched configuration is layered on top of the embedded `config`

Note: OpenCode runs `auth.command` directly and fetches and merges `config` / `remote_config`. Only deploy `/.well-known/opencode` on an internal domain that you control and trust.
:::

::: details 📦 System-Managed Config Paths and Policy Precedence
In `v2.6.3`, OpenCode supports platform-specific system-managed directories (`ConfigDiscovery.systemDirectory()`):

- **macOS**: `/Library/Application Support/opencode/`, plus MDM-managed preferences at `/Library/Managed Preferences/<user>/ai.opencode.managed.plist` or `/Library/Managed Preferences/ai.opencode.managed.plist`
- **Linux**: `/etc/opencode/`
- **Windows**: `C:\ProgramData\opencode\` (resolved from the drive Windows is installed on, without relying on the tamper-prone `%ProgramData%` environment variable); since `v2.6.3`, you can also use Group Policy and write the configuration into the `Config` string value of the registry key `HKLM\SOFTWARE\Policies\opencode`

From lowest to highest, the three managed sources rank: system directory → MDM → Group Policy.

For `policies` declarations, managed policies loaded first take precedence over user and project configurations (`ConfigPolicyPlugin` validates `provider.use`, `integration.use`, `mcp.use`, `skill.use`, and `websearch.use` against the policy statements). Therefore:
- `wellknown.config` is a good fit for the "default out-of-the-box team experience"
- To enforce blocking external providers or pin down specific accounts, distribute `policies` through the system-managed directory, MDM, or Group Policy
:::

---

## Follow Along

### Step 1: Choose Your Integration Method

**Why**  
Picking the right approach upfront saves rework later.

| Your Setup | Best Fit |
| --- | --- |
| You already have a static key (or can inject tokens directly in K8s/CI) and want to manage policies through the system directory | Method A: Environment Variables + Managed Config |
| A single command prints a token, and you want to distribute default configuration centrally and sync it periodically | Method B: well-known |
| You must use OAuth, automatically refresh short-lived tokens, revoke login sessions, or rewrite requests on the fly | Method C: Authentication Plugin |
| You have an OpenID Connect identity provider, or already have a token command, and want your gateway and MCP servers to share one login | Method D: `identities` |

### Step 2 (Method A): Environment Variables + Managed Config (Simplest)

**Why**  
If you can already place the token in an environment variable (locally, in Kubernetes, or in CI), OpenCode needs no extra login step at all.

1. Declare the internal gateway in `opencode.json` using the `v2.6.3` plural `providers.<id>` key, state which environment variable to read through `env`, and point `settings.baseURL` at the gateway address:

```jsonc
// opencode.json (or the system-managed /etc/opencode/opencode.json)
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

2. To restrict access to the internal provider only and block all external providers, add `policies` to the `opencode.json` in the system-managed directory (replacing v1's `disabled_providers`):

```jsonc
// /etc/opencode/opencode.json or /Library/Application Support/opencode/opencode.json
{
  "policies": [
    { "action": "provider.use", "resource": "corp-gateway", "effect": "allow" },
    { "action": "provider.use", "resource": "*", "effect": "deny" }
  ]
}
```

3. Inject the environment variable before running, then verify:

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
Inject `COMPANY_AI_TOKEN` as a Kubernetes Secret or a CI secret; nobody needs to log in interactively on their own machine.
:::

### Step 3 (Method B): Use well-known for Unified Login and Organization Config Distribution

**Why**  
well-known consolidates token acquisition and default configuration distribution behind a single organizational entry point: `https://<host>/.well-known/opencode`.

::: warning ⚠️ Config Refresh vs. Token Renewal: Know the Boundary
- **Configuration polls and refreshes automatically**: In `v2.6.3`, as long as a well-known source is registered on the machine, OpenCode runs `wellknown.refresh()` in the background every **10 minutes** to check the remote manifest for changes, and reloads the configuration when it changes. If the remote endpoint is temporarily unreachable, it falls back to the last cached manifest and configuration.
- **Tokens do not renew automatically**: `auth.command` runs only once, when you execute `opencode auth login <url>`, and its result is written to the SQLite database. If your tokens are short-lived (for example, they expire after 1 hour), use Method C or Method D and get automatic renewal through the plugin's OAuth `refresh` callback or an `oidc` identity.
:::

<img src="/images/5-advanced/11a-auth-wellknown-flow.mini.webp"
     alt="well-known Workflow"
     data-zoom-src="/images/5-advanced/11a-auth-wellknown-flow.webp" width="1200" height="669" decoding="async" loading="lazy" />

<AdInArticle />

#### 3.1 Prepare the `/.well-known/opencode` Response

**Why**  
This JSON drives everything `opencode auth login <url>` does: it tells OpenCode which command fetches the token, which variable name the token maps to, and which organization defaults to roll out.

Here is a minimal example that follows the `v2.6.3` configuration format, served at `https://ai.company.internal/.well-known/opencode`:

```jsonc
{
  "auth": {
    "command": ["corpctl", "ai", "token", "--format=plain"],
    "env": "COMPANY_AI_TOKEN"
  },

  // Optional: host the organization config on a separate service; supports {env:...} substitution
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
- `auth.command` must be able to run on developer machines or in containers; its stdout is saved as the credential.
- `auth.env` is a configuration substitution variable name, used to resolve `{env:COMPANY_AI_TOKEN}` in the configuration; it is never written to your system shell's `process.env`.
:::

#### 3.2 Log In with `opencode auth login` and Manage SQLite Credentials

**Why**  
`opencode auth login <url>` first discovers `/.well-known/opencode`, then runs `auth.command` and persists the credential in the SQLite database.

```bash
# 1. Log in to your organization's well-known source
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

**You should see**: `opencode auth list` shows `https://ai.company.internal` along with its connection status.

#### 3.3 Verify That Organization Defaults Are Active

```bash
opencode run --standalone --model corp-gateway/qwen2.5-72b "Summarize the current directory structure in 3 sentences"
```

**You should see**: A normal response from the model. If the configuration misbehaves, run `opencode debug config` to inspect the loading order of each configuration source.

### Step 4 (Method C): Build an Authentication Plugin with `@opencode/plugin` (Most Flexible)

**Why**  
When you need OAuth login, automatic refresh of short-lived tokens, session revocation, or dynamic credential validation, `v2.6.3` provides the standard `@opencode/plugin` `ctx.integration.transform` API, which replaces the legacy v1 `auth` hook.

Inside `ctx.integration.transform`, call `integrations.method.update(...)` to register the following five authentication method types for a given `integrationID`:
- `oauth`: Supports `mode: "auto"` (local callback) or `mode: "code"` (manually pasting an authorization code), and can provide `refresh` (automatic refresh shortly before expiry) and `revoke` (remote revocation on logout)
- `key`: API key entered through a form
- `env`: Declares which environment variables to read the credential from
- `command`: Runs a local command to obtain the credential
- `external`: An external authentication flow

#### 4.1 Write a `v2.6.3` Authentication Plugin Skeleton

Save the file at `.opencode/plugins/corp-auth.ts` (or load it through the `plugins` field in `opencode.json`):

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
          // OpenCode acquires a lock and calls refresh automatically as the token nears expiry (5 minutes ahead by default)
          return {
            ...credential,
            access: "<new-access-token>",
            expires: Date.now() + 3600 * 1000,
          }
        },
        async revoke(_credential) {
          // Optional: notify your SSO provider to revoke the session when opencode auth logout runs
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

**You should see**: The terminal prints the SSO login URL and instructions. Once authorization completes, the credential is written to the SQLite database automatically, and the `Credential` service then triggers `refresh` to renew it before it expires.

### Step 5 (Method D): Connect Company Single Sign-On with `identities` (Enabled by Default in `v2.6.3`)

**Why**  
The `auth.command` of well-known runs only once at login, so you have to log in again whenever a short-lived token expires. `identities` makes "obtaining a token" a first-class part of the configuration: an `oidc` identity renews itself automatically, and one login covers every provider and remote MCP server that references it; a `command` identity skips the login screen entirely when you already have a tool that fetches tokens.

In `v2.5.1` and earlier, you had to set `OPENCODE_FLAGS=identities` or `experimental.identities: true`. `v2.6.3` enables the feature by default and both settings have been removed from the source code; writing them again has no effect whatsoever.

#### 5.1 Define an Identity and Point the Gateway at It

**OIDC identity** (recommended; the token renews automatically):

```jsonc
// opencode.json, or the opencode.json in the system-managed directory
{
  "$schema": "https://opencode.ai/config.json",
  "identities": {
    "acme": {
      "type": "oidc",
      "name": "Acme SSO",                                // Shown at the login entry as Sign in with Acme SSO
      "issuer": "https://acme.okta.com/oauth2/<auth-server-id>",
      "client_id": "<client-id>",
      "scope": "openid profile email offline_access",   // Renewal requires offline_access
      "callback_port": 51121                             // Set only when the identity provider requires a fixed callback port
    }
  },
  "providers": {
    "litellm": { "identity": "acme", "settings": { "baseURL": "https://ai.company.example" } }
  },
  "mcp": {
    "servers": {
      "jira": { "type": "remote", "url": "https://mcp.company.example/jira", "identity": "acme" }
    }
  },
  "policies": [
    { "action": "provider.use", "resource": "*", "effect": "deny" },
    { "action": "provider.use", "resource": "litellm", "effect": "allow" }
  ]
}
```

**command identity** (when you already have a tool that fetches tokens):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "identities": {
    "acme": {
      "type": "command",
      "name": "Acme SSO",
      // Runs directly on the machine running OpenCode, without going through a shell
      "command": ["acme-auth", "token", "--audience", "ai-gateway"]
    }
  },
  "providers": {
    "kong": {
      "identity": "acme",
      "settings": { "baseURL": "https://ai-gateway.company.example/v1" },
      "models": { "gpt-5.4": {}, "claude-sonnet-4-6": {} }
    }
  }
}
```

**Field Quick Reference**:

| Identity Type | Field | Description |
| --- | --- | --- |
| Shared | `type` / `name` | `oidc` or `command`; `name` is used at the login entry and in error messages |
| `oidc` | `issuer` | Required. OpenCode reads the endpoints from its `/.well-known/openid-configuration` |
| `oidc` | `client_id` | Required. Registering a public client (using PKCE) is recommended |
| `oidc` | `client_secret` | Fill in only when your identity provider requires it |
| `oidc` | `scope` | Defaults to `openid`; add `offline_access` to enable renewal |
| `oidc` | `token` | `access` (default) sends the access token; `id` sends the ID token |
| `oidc` | `callback_port` / `redirect_uri` | Set when you need a fixed callback address; defaults to `http://127.0.0.1:<port>/callback` |
| `command` | `command` | Array of the program and its arguments. It prints a bare token, or JSON containing `token` and an optional `expires_at` (ISO 8601 or Unix seconds) |

#### 5.2 Sign In and Verify

```bash
opencode auth login litellm
opencode auth list
```

**You should see**: In `/connect`, `litellm` offers exactly one login entry, `Sign in with Acme SSO`, and shows `alice@acme.com · Acme SSO` after you sign in; the `jira` MCP server shows the same login under `/mcps`.

A few behaviors worth remembering:

- **Token renewal**: `oidc` tokens refresh automatically 30 seconds before they expire. A `command` token is used until `expires_at`; when no `expires_at` is given, the command runs again after 5 minutes. The command must finish within 60 seconds, and its output must not exceed 1 MiB.
- **How the token is sent**: `providers.<id>.identity` and `mcp.servers.<name>.identity` send the token as `Authorization: Bearer <token>`, replacing the key that was saved before or that server's own OAuth.
- **Custom request header**: When the gateway does not read the token from `Authorization`, write `{identity:<id>}` in `headers`, for example `"x-portkey-api-key": "{identity:acme}"`. You must still name the identity in `identity` for `/connect` to offer the login; the token then appears only in this header.
- **One logout signs out everywhere**: Remove the login in any one place, and every provider and MCP server that references the identity is signed out together; until you sign in again, requests fail with `Sign in to Acme SSO in /connect.`

#### 5.3 Prompting for Sign-In Up Front (Default Since `v2.6.7`)

In `v2.6.3`–`v2.6.6`, proactive OIDC sign-in detection required `experimental.identity_status`. Starting in **`v2.6.7`**, this behavior graduated out of experimental and is enabled by default: providers referencing an `oidc` identity with no active sign-in are automatically marked as "needs sign-in" in `/connect` and Desktop rather than waiting for the first request to fail.

`v2.6.7` also strengthens built-in LiteLLM support by enriching models from `models.dev` (preserving overrides), reading `reasoning_effort_levels` and `default_reasoning_effort` from `/v1/model/info`, and adding `experimental.litellm_gateways` for separate sign-ins and catalogs across named gateways.

#### 5.4 Enterprise Gateway Providers

| Gateway | Provider ID | `v2.6.3` Status | Where Models Come From |
| --- | --- | --- | --- |
| LiteLLM | `litellm` | Enabled by default | Lists the models available to the signed-in user's team; also supports LiteLLM's own browser login |
| Kong AI Gateway | `kong` | Enabled by default | Kong does not list models itself. They are discovered automatically only when a route forwards `GET <route>/models` to an OpenAI-style list; otherwise write them by hand under `models` |
| Portkey | `portkey` | Experimental (`experimental.portkey: true`) | Reads the models available to the API key from the Portkey Model Catalog; limits, capabilities, and prices come from models.dev |
| Bifrost | `bifrost` | Experimental (`experimental.bifrost: true`) | Reads the models available to the virtual key from the gateway; model names have the form `<provider>/<model>` |

A custom OpenAI-compatible gateway can set `discovery` to read the model list automatically. For field details, see the [Model Providers Appendix](/en/appendix/providers); for the governance perspective, see [5.11 Enterprise Features](/en/5-advanced/11-enterprise).

---

## Checklist ✅

- [ ] Method A: After configuring the internal gateway under `providers.<id>` and injecting the environment variable, `opencode run --standalone --model corp-gateway/...` succeeds
- [ ] Method B: `https://<host>/.well-known/opencode` returns JSON, and both `opencode auth login <url>` and `opencode auth list` work
- [ ] Method C: With your `@opencode/plugin` plugin loaded, `opencode auth login corp-gateway` goes through your custom `oauth` flow and stores the credential
- [ ] Method D: After declaring an identity under `identities`, `opencode auth login litellm` goes through `Sign in with Acme SSO`, without any `identities` flag configured
- [ ] Your team's default model points to the internal provider, and where necessary external providers are restricted through `policies` from the system-managed directory, MDM, or Group Policy

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| `echo $COMPANY_AI_TOKEN` prints nothing in another terminal after login | `auth.env` from well-known is used only for config variable substitution and is never written to your system shell's `process.env` | Use `"{env:COMPANY_AI_TOKEN}"` in `providers.<id>.settings.apiKey` and verify with `opencode run` |
| `provider` or `disabled_providers` copied from an older tutorial has no effect | v2 switched to the plural `providers` map and the `policies` array | Switch to `providers.<id>` and control allow/deny with `provider.use` in `policies` |
| Cannot find `~/.local/share/opencode/auth.json` | v2 moved credentials to the SQLite database | Manage credentials with `opencode auth list` / `export` / `import`, and check the database path with `opencode debug paths db` |
| Several processes on one machine (`acp`, `serve --service`, TUIs) share one OAuth login and all get signed out at token expiry (`refresh token has already been used`) | The cross-process file lock for credential refresh lives in the state directory (`XDG_STATE_HOME`), so processes with different state directories can't see each other's locks; or the refreshing process exits before the new token is written back | Run `opencode debug paths db` and `opencode debug paths state` in every process and make both paths identical; align the environment variables in systemd units / containers / cron, and never mix v1 and v2 binaries — see [Troubleshooting](../appendix/troubleshoot#oauth-refresh-lock) |
| `opencode auth login <url>` reports a discovery failure | `/.well-known/opencode` is unreachable, times out (15 seconds), or returns non-JSON (such as the HTML of an SSO login page) | Run `curl -i https://<host>/.well-known/opencode` first to verify the status code and JSON structure of the response |
| The remote well-known config changed but has not taken effect on your machine right away | The background polling interval is 10 minutes | Wait for the next 10-minute cycle, or restart the service / rerun `opencode auth login <url>` |
| Login works in a container but not locally (or the other way around) | Differences in the root certificate chain or the `auth.command` path | Make sure the company root certificate is installed and `auth.command` is executable in both the container and on your machine |
| Worried that well-known is insecure | The remote JSON can deliver both `auth.command` and `config` | Deploy only on a trusted internal domain, restrict access, audit what it returns, and if necessary back it up with `policies` in the system-managed directory |
| You set `OPENCODE_FLAGS=identities` and are still wondering whether to keep it | `v2.6.3` removed the flag, and `identities` is enabled by default | Delete the setting; the feature is unaffected |
| `Sign in with Acme SSO` does not appear in `/connect` | The `type` of `identities.<id>` is not `oidc`, or the provider does not set `identity` | Only `oidc` identities provide a login entry; a `command` identity needs no login, so check whether the command itself can print a token |
| After signing in, requests fail with `Sign in to Acme SSO in /connect.` | The login for that identity was signed out, or it expired and could not be renewed | Sign in again in `/connect`; for long stretches with nobody signed in, use `identity_status` to get an earlier prompt |
| Windows Group Policy has no effect | A 32-bit tool wrote the value into `WOW6432Node`, or the `Config` value is not valid JSON | OpenCode reads the 64-bit registry view; deploy with a 64-bit tool or Intune, and verify with `opencode debug config` |

---

## Lesson Summary

You learned how to:

1. **Environment Variables + Managed Config**: The lowest-friction option—pair `providers.<id>` with system-managed `policies` across workstations, Kubernetes, and CI; the managed sources are, in order, the system directory, macOS MDM, and Windows Group Policy
2. **well-known**: Ideal for team-wide login and rolling out default configuration; credentials are stored in SQLite, and the configuration polls for changes and refreshes every 10 minutes
3. **Authentication Plugins**: Implement OAuth, automatic refresh, and revocation with `@opencode/plugin`'s `ctx.integration.transform`
4. **`identities` Company Single Sign-On**: Enabled by default in `v2.6.3`; an `oidc` identity renews automatically and one login is reused everywhere, while a `command` identity needs no login. LiteLLM and Kong are enabled by default; Portkey and Bifrost are behind experimental flags

---

## Next Lesson Preview

> In the next lesson, we dive into the plugin system as a whole—beyond authentication, you'll learn how to extend tools, intercept events, and tailor workflows.
>
> Next: **[5.12a Plugin Basics](/en/5-advanced/12a-plugins-basics)**.

::: tip 🏢 Deploying `/.well-known/opencode` or Enterprise OIDC?
If your team needs guidance on corporate IdP integration, MDM / Windows Group Policy rollout, or private AI gateways, reach out via [Community & Enterprise Rollout](/en/community#enterprise).
:::

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.6.3` (tag `v2.6.3`, released 2026-12-17). Every line number can be verified directly with `git -C opencode show v2.6.3:<path>`.

| Feature | File Path | Lines |
| --- | --- | --- |
| System-managed config directory (macOS/Linux/Windows) and MDM plist discovery | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L15-L69) | 15-69 |
| Configuration source discovery (Windows enables the Group Policy `registry` source) | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L155-L193) | 155-193 |
| Reading the `Config` value from the 64-bit registry view through `RegGetValueW` in `advapi32.dll` | [`packages/core/src/config/host.bun.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/host.bun.ts#L26-L56) | 26-56 |
| Configuration loading order and reading of the MDM plist and Group Policy | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L279-L323) / [`L362-L446`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L362-L446) | 279-323, 362-446 |
| `providers.<id>` integration and `key` / `env` authentication method registration | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/provider.ts#L26-L48) | 26-48 |
| `identity` written into the provider's `experimental.identity` | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/provider.ts#L65-L69) | 65-69 |
| `Config.Provider` schema (`env`, `package`, `identity`, `discovery`, `models`) | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L130-L145) | 130-145 |
| `Config.Identity` schema (OIDC and Command identities, `token` values) | [`packages/schema/src/config/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/identity.ts#L6-L50) | 6-50 |
| Identity configuration plugin: loaded unconditionally; only `identity_status` is controlled by a flag | [`packages/core/src/config/plugin/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/identity.ts#L12-L58) | 12-58 |
| Identity service: the `Sign in with <name>` login entry and the "needs sign-in" status | [`packages/core/src/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/identity.ts#L145-L198) | 145-198 |
| Identity service: the `Authorization: Bearer` header and the `{identity:<id>}` header placeholder | [`packages/core/src/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/identity.ts#L64-L104) | 64-104 |
| Identity service: execution, caching, and timeouts of `command` identities (60 seconds / 5 minutes) | [`packages/core/src/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/identity.ts#L26-L50) / [`L286-L317`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/identity.ts#L286-L317) | 26-50, 286-317 |
| How managed `policies` take effect (`provider.use`, `integration.use`, and so on) | [`packages/core/src/config/plugin/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/policy.ts#L27-L96) | 27-96 |
| `policies` Action and Statement schema definitions | [`packages/schema/src/config/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/policy.ts#L8-L43) | 8-43 |
| `/.well-known/opencode` manifest parsing, caching, and the `refresh()` implementation | [`packages/core/src/wellknown.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/wellknown.ts#L12-L176) | 12-176 |
| Background 10-minute well-known polling and configuration reload | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L524-L555) | 524-555 |
| `opencode auth login <url>` well-known discovery and interactive login flow | [`packages/cli/src/commands/handlers/auth/login.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/auth/login.ts#L61-L79) | 61-79 |
| `opencode auth list / logout / export / import / switch` CLI definitions | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/commands.ts#L189-L250) | 189-250 |
| SQLite credential persistence and the locked OAuth refresh 5 minutes before expiry | [`packages/core/src/credential.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/credential.ts#L32-L61) | 32-61 |
| `@opencode/plugin` `ctx.integration.transform` and the five authentication method interfaces | [`packages/plugin/src/promise/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/plugin/src/promise/integration.ts#L10-L116) | 10-116 |
| Experimental flag registry (`identity_status` still present, `identities` removed) | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/flag.ts#L10-L67) | 10-67 |
| LiteLLM Provider (no flag check) | [`packages/core/src/plugin/provider/litellm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/litellm.ts#L27-L35) / [`L112-L114`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/litellm.ts#L112-L114) | 27-35, 112-114 |
| Kong AI Gateway Provider (no flag check; discovers models through `GET <route>/models`) | [`packages/core/src/plugin/provider/kong.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/kong.ts#L22-L31) / [`L88-L90`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/kong.ts#L88-L90) / [`L385-L414`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/kong.ts#L385-L414) | 22-31, 88-90, 385-414 |
| Portkey Provider (`portkey` flag) | [`packages/core/src/plugin/provider/portkey.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/portkey.ts#L22-L37) / [`L82-L85`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/portkey.ts#L82-L85) | 22-37, 82-85 |
| Bifrost Provider (`bifrost` flag) | [`packages/core/src/plugin/provider/bifrost.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/bifrost.ts#L23-L44) / [`L107-L110`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/bifrost.ts#L107-L110) | 23-44, 107-110 |
| `discovery` field and the schema for its three formats | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L75-L89) | 75-89 |
| The `identity` field of remote MCP servers | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/mcp.ts#L62-L65) | 62-65 |

**Key Types**:
- `WellKnown.Manifest`: `{ auth?: { command, env }, config?, remote_config?: { url, headers? } }`
- `IntegrationMethod`: `oauth` | `command` | `key` | `external` | `env`
- `ConfigIdentity.Info`: `oidc` (`issuer`, `client_id`, `scope`, `token`, and more) | `command` (`command: string[]`)

</details>
