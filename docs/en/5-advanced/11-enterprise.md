---
title: "5.11 Enterprise Features & Governance | OpenCode Tutorial"
subtitle: "Team and Enterprise Security Governance"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.11"
duration: "22 minutes"
level: "Advanced"
description: "Learn OpenCode v2.6.3 enterprise governance: policies, permissions, OS-managed config, Console config, identities, and LiteLLM/Kong/Portkey/Bifrost gateways."
tags:
  - "Enterprise"
  - "Team"
  - "Security Governance"
prerequisite:
  - "5.1 Configuration Complete Guide"
---

# 5.11 Enterprise Features and Security Governance

> 💡 **TL;DR**: Master OpenCode `v2.6.3`'s enterprise security governance, policy enforcement, and centralized configuration distribution to roll it out safely across teams and internal networks.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/enterprise-notes.mini.webp"
     alt="5.11 Enterprise Features Study Notes"
     data-zoom-src="/images/5-advanced/enterprise-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Distinguish how OpenCode's open-source core relates to its enterprise governance capabilities
- Use v2 top-level `policies` and `permissions` to lock down your internal AI gateway and tool boundaries
- Understand `/.well-known/opencode` centralized configuration distribution and private NPM registry setup
- Name the three OS-level managed sources in `v2.6.3`: the system directory, macOS MDM, and Windows Group Policy
- Understand the precedence and security boundaries of configuration delivered by a Console workspace
- Connect company-wide sign-in through `identities`, on by default, and distinguish the status of the four gateway providers: LiteLLM, Kong, Portkey, and Bifrost
- Steer clear of outdated v1 legacy settings (such as `"share": "disabled"`)

---

## Your Current Challenges

- OpenCode works great for you personally, and you want to roll it out across your team or company
- The security team keeps asking: will code get uploaded to third parties? Could employees connect to external free models on their own?
- The tutorials you find online still document the legacy `"share": "disabled"` and `"enterprise.url"`, leaving you unsure how v2 should really be configured

---

## When to Use This Approach

- When you need: assurance that code and conversation data never leave the AI gateway or intranet environment your organization trusts
- And you need: central policies that uniformly restrict which model providers, MCP servers, Skills, and plugins can be used

---

## Open Source vs. Enterprise Governance Capabilities

OpenCode's core is open source and runs locally by default, never storing your source code or context on official servers. In OpenCode `v2.6.3`, team and enterprise governance is delivered primarily through the following combination of capabilities:

| Capability | Open-Source Local Use | Team / Enterprise Governance |
| --- | --- | --- |
| Core coding and Agent capabilities | ✅ | ✅ |
| Local processing (no code stored on official servers) | ✅ | ✅ |
| Top-level `policies` access control | ✅ (local config) | ✅ (supports organization-wide distribution and takes precedence over user/project config) |
| `permissions` tool access control | ✅ | ✅ |
| `/.well-known/opencode` central config and auth | Manual setup | ✅ (unified auth + 10-minute hot refresh) |
| OS-level managed configuration (system directory / MDM / Group Policy) | Manual setup | ✅ (highest precedence; users cannot override it) |
| Console workspace-delivered configuration | Sign-in required | ✅ (auto-refreshes about every 5 minutes) |
| Company-wide sign-in via `identities` | Manual setup | ✅ (on by default in `v2.6.3`) |
| Enterprise gateway providers (LiteLLM / Kong by default; Portkey / Bifrost experimental) | Manual setup | ✅ |
| Enforced internal AI gateway routing | Manual setup | ✅ (locked down with `provider.use` policies) |
| Private NPM registry (`.npmrc`) | ✅ | ✅ |

---

## Data Security and Session Sharing Changes

<AdInArticle />

### Data Processing Boundaries

**OpenCode does not store your code or context data.** All session history lives in a local SQLite database (`opencode.db`), and model requests go straight to the AI provider or internal corporate AI gateway you configured.

### About the Legacy `/share` Web Sharing

In OpenCode v2 (`v2.6.3`), **the legacy public web sharing feature has been removed**, so you no longer have to force `"share": "disabled"` into `opencode.json` to prevent leaks the way v1 required.

- Although `share` and `enterprise.url` are still kept in the schema (`packages/schema/src/config.ts`) as legacy compatibility fields, they are no longer core settings for today's enterprise security governance.
- If your team needs to archive or circulate session records, use local export (`opencode export`) or hook into a company-hosted documentation or ticketing system.

### Code Ownership

**You and your organization own all code generated by OpenCode.** There are no additional license restrictions or ownership claims.

---

## Core Governance Pillar 1: The Top-Level `policies` Engine

In OpenCode v2, the core configuration that actually drives enterprise security and compliance is the top-level **`policies`** key (which replaced the legacy `experimental.policies` and `enabled_providers`/`disabled_providers`).

`policies` is an ordered array of rules; each rule has an `action`, a `resource`, and an `effect` (`"allow"` or `"deny"`) and is evaluated in order:

| `action` | Governed Target (`resource` Format) | Typical Enterprise Use |
| --- | --- | --- |
| `provider.use` | Provider ID (e.g. `openai`, `company-gateway`, `*`) | Block direct access to public cloud models and permit only the internal corporate AI gateway |
| `tool.use` | `<tool-name>:<input-pattern>` (e.g. `shell:rm *`) | Block specific high-risk commands or tool calls |
| `mcp.use` | MCP server name | Allow only company-audited internal MCP servers |
| `skill.use` | Skill ID | Block unaudited external Skills |
| `plugin.use` | Plugin target | Block untrusted third-party plugins |
| `websearch.use` | Web search provider ID (e.g. `opencode`, `exa`) | Disable external web search in classified projects |
| `integration.connect` / `integration.use` | Integration ID or `<integration>#<account>` | Control which accounts and integration sources may be connected |
| `experimental.server.pair` | `*` | Set to `deny` to turn off remote pairing and remote access tunnels |

### Example: Allowing Only the Internal Corporate AI Gateway

```jsonc
// opencode.json
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "company-gateway": {
      "package": "@opencode/ai/providers/openai-compatible",
      "name": "Company AI Gateway",
      "settings": {
        "baseURL": "https://ai-gateway.company.internal/v1"
      },
      "models": {
        "claude-sonnet": {
          "name": "Claude Sonnet (Internal)"
        }
      }
    }
  },
  "policies": [
    // Deny all model providers by default
    { "action": "provider.use", "resource": "*", "effect": "deny" },
    // Allow only the internal corporate gateway
    { "action": "provider.use", "resource": "company-gateway", "effect": "allow" },
    // Turn off remote device pairing and tunnels
    { "action": "experimental.server.pair", "resource": "*", "effect": "deny" }
  ]
}
```

Combined with top-level `permissions` rules, you can further restrict Agents' read/write access to sensitive directories and their shell execution privileges (see [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) and [5.5 Permission Control](/en/5-advanced/05-permissions) for details).

---

## Core Governance Pillar 2: `/.well-known/opencode` Central Configuration

Having every developer hand-edit a local `opencode.json` makes organization-wide consistency hard to achieve. OpenCode v2 natively supports the **`/.well-known/opencode`** protocol, letting an organization distribute the following from a single domain:

- **`auth`**: Connects to corporate SSO / internal scripts to obtain tokens automatically
- **`config` / `remote_config`**: Centrally distributes the internal AI gateway, `providers`, and organization-level `policies`

This mechanism ships with clear built-in security boundaries (see `packages/core/src/config/integration.ts`):

1. **Policies come first**: Remotely distributed `policies` take precedence over user and project local configuration, so developers cannot bypass company security policy locally
2. **Privilege isolation**: A remote configuration source **can never** load arbitrary plugins, run local commands, or modify high-risk host settings

We'll walk through the complete `/.well-known/opencode` server-side setup, client onboarding commands, and the 10-minute background hot-refresh mechanism step by step in the next lesson, **[5.11a Enterprise Auth Integration](/en/5-advanced/11a-enterprise-auth)**.

If your team works in a fully air-gapped or strictly isolated intranet, go straight to **[Air-Gapped / Intranet Deployment](/en/4-scenarios/coder-intranet)**.

---

## Core Governance Pillar 3: OS-Level Managed Configuration

`/.well-known/opencode` is good for "distributing defaults", but mandatory rules belong somewhere neither users nor repositories can change. In `v2.6.3`, configuration loads from lowest to highest precedence: user and project config → `OPENCODE_CONFIG_CONTENT` → managed config. Managed config has three sources, and **later ones override earlier ones**:

| Platform | Managed Source | Location / Form |
| --- | --- | --- |
| macOS / Linux / Windows | System config directory | `/Library/Application Support/opencode/opencode.json`, `/etc/opencode/opencode.json`, `C:\ProgramData\opencode\opencode.json` |
| macOS | MDM managed preferences | `/Library/Managed Preferences/<user>/ai.opencode.managed.plist`, falling back to `/Library/Managed Preferences/ai.opencode.managed.plist` when it doesn't exist |
| Windows | Group Policy (GPO) | The `Config` string value under the registry key `HKLM\SOFTWARE\Policies\opencode` |

The Windows system directory is derived from the drive Windows is installed on (`C:\ProgramData\opencode`) and deliberately ignores the `%ProgramData%` environment variable, because whatever process launches OpenCode can change it freely.

### Windows Group Policy (New in `v2.6.3`)

On Windows, the only option used to be the `C:\ProgramData\opencode` system directory, which any user can write to by default. `v2.6.3` adds a Group Policy channel:

- **Key and value**: The `Config` string value (`REG_SZ`) under `HKLM\SOFTWARE\Policies\opencode`. Its content is a complete OpenCode configuration JSON, in the same format as `opencode.json`.
- **How it's read**: OpenCode reads it with `RegGetValueW` from `advapi32.dll`, always using the **64-bit registry view**. If the value doesn't exist, it's simply skipped; a read failure only logs a warning and doesn't affect startup.
- **Why it's safer**: Only administrators can write to `HKLM`, so a regular user can't bypass the policy by editing a file.
- **Precedence**: Group Policy comes after MDM and the system directory, making it the highest of the three.

Use 64-bit PowerShell to write an "internal gateway only" policy (in production, deploy it through Intune or the Group Policy Management Console):

```powershell
New-Item -Path "HKLM:\SOFTWARE\Policies\opencode" -Force | Out-Null
New-ItemProperty -Path "HKLM:\SOFTWARE\Policies\opencode" -Name "Config" -PropertyType String -Force -Value '{"$schema":"https://opencode.ai/config.json","policies":[{"action":"provider.use","resource":"*","effect":"deny"},{"action":"provider.use","resource":"company-gateway","effect":"allow"}]}'
```

::: warning Don't use `{env:VAR}` or `{file:...}` in managed configuration
Environment variables and the home directory are under the user's control. A variable substitution written into managed configuration gives the user the final say over its value.
:::

---

## Core Governance Pillar 4: Console Workspace Managed Configuration

Beyond hosting files and domains yourself, an OpenCode Console workspace can deliver configuration too. Once a member signs in to the organization's Console account via `/connect`, OpenCode fetches the workspace configuration (`GET /api/v2/config`) and merges it into an "integration config document". The `v2.6.3` rules are:

- **Settings rank below the user, policies rank above**: Regular settings delivered by the workspace rank below user and project configuration (users can override them, for example to change the default model); the `policies` it carries rank above user and project policies, so an `allow` in the repository can't undo the organization's `deny`.
- **Below local managed configuration**: Policies from MDM, Group Policy, and the system directory still override workspace policies, so the locally managed file should serve as the baseline.
- **Only whitelisted fields are accepted**: `providers`, `model`, `default_agent`, `agents`, `mcp` (remote servers only), `policies`, `compaction`, `tool_output`, `media`, `warming`, `websearch`. Plugins, local commands, `shell`, and `permissions` never reach the local machine, and `allow` permission rules inside an Agent are dropped.
- **Credentials never touch disk**: The `env` in workspace `providers` along with `apiKey`, `authToken`, and `accessToken` are stripped out; only the credentials from the current sign-in can be used.
- **Policies survive disconnects**: When a fetch fails, the previous configuration stays in effect, so a network blip can't take organization policy down with it. Under normal conditions it refreshes about every 5 minutes.
- **Cannot be turned off locally**: The two built-in plugins `opencode.provider.opencode` (Console connection) and `opencode.config.policy` (policy enforcement) cannot be removed with the `-id` syntax in `plugins`.

When a workspace policy blocks something, the error states its source: `Blocked by <organization name>'s policy`.

To make members use **only** your Console workspace, add this to the managed configuration (replace `<organization ID>` with the workspace's organization ID):

```jsonc
{
  "policies": [
    { "action": "integration.connect", "resource": "*", "effect": "deny" },
    { "action": "integration.connect", "resource": "opencode", "effect": "allow" },
    { "action": "integration.use", "resource": "*", "effect": "deny" },
    { "action": "integration.use", "resource": "opencode#<organization ID>", "effect": "allow" }
  ]
}
```

---

## Enterprise Gateways and Company-Wide Sign-In

This section covers only "what exists and whether it's on by default". For concrete configuration steps and identity fields, see [5.11a Enterprise Auth Integration](/en/5-advanced/11a-enterprise-auth); for gateway field details, see the [Model Providers Appendix](/en/appendix/providers).

### Company-Wide Sign-In via `identities` Is On by Default

`identities` defines "how to obtain a company-issued token" and comes in two kinds:

- `oidc`: Uses OpenID Connect browser sign-in, and a `Sign in with <identity name>` entry appears in `/connect`. One sign-in covers every Provider and remote MCP server that references it, and the token renews automatically before it expires.
- `command`: Runs a local command that outputs the bare token or JSON containing a `token` field; no sign-in UI needed.

In `v2.5.1` and earlier, you had to set `OPENCODE_FLAGS=identities` or `experimental.identities: true`. In `v2.6.3` it is on by default, and that flag has been removed from the source code, so setting it no longer has any effect.

`v2.6.3` also has an experimental flag, `identity_status` (off by default in stable releases):

```jsonc
{
  "experimental": { "identity_status": true }
}
```

When enabled, a Provider that references an `oidc` identity nobody has signed in to yet is flagged as "sign-in required", and `/connect` and the Desktop app prompt you proactively instead of waiting for the first request to fail.

### Enterprise Gateway Providers

| Gateway | Provider ID | `v2.6.3` Status | Recognized Environment Variables | How to Enable |
| --- | --- | --- | --- | --- |
| LiteLLM | `litellm` | On by default | `LITELLM_API_KEY` (or `LITELLM_PROXY_API_KEY`), `LITELLM_BASE_URL` (or `LITELLM_PROXY_URL`) | No flag needed. The `litellm` flag required in `v2.5.1` has been removed |
| Kong AI Gateway | `kong` | On by default | `KONG_API_KEY`, `KONG_BASE_URL` | No flag needed |
| Portkey | `portkey` | Experimental | `PORTKEY_API_KEY`, `PORTKEY_BASE_URL` | `OPENCODE_FLAGS=portkey` or `experimental.portkey: true` |
| Bifrost | `bifrost` | Experimental | `BIFROST_API_KEY`, `BIFROST_BASE_URL` | `OPENCODE_FLAGS=bifrost` or `experimental.bifrost: true` |

All four gateways are called through `@opencode/ai/providers/openai-compatible`, and all of them support referencing a company identity with `identity` to send tokens.

### Dynamic Model Discovery for Custom Gateways

Other OpenAI-compatible gateways keep using custom Providers. `v2.6.3` adds `providers.<id>.discovery`, which lets OpenCode read models straight from the gateway's model list instead of hand-writing `models`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "company-gateway": {
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": { "baseURL": "https://ai-gateway.company.internal/v1" },
      "discovery": { "format": "openai" }
    }
  }
}
```

| `format` | What It Reads | Default List URL |
| --- | --- | --- |
| `openai` | Model IDs only | `<baseURL path>/models` |
| `openrouter` | Model IDs, context limits, input modalities, tool and reasoning support, pricing | `<baseURL path>/models` |
| `litellm` | LiteLLM's `/v1/model/info` (deployments, upstream models, capabilities, and cost) | `<baseURL path without the trailing /v1>/v1/model/info` |

The optional `path` specifies the list path (such as `/v1/models`). It is a path **under the host root of `settings.baseURL`** and is not appended to the baseURL's path; paths pointing at other hosts are ignored, so credentials are never sent elsewhere. The model list refreshes about every 10 minutes, and immediately when the configuration or sign-in state changes. The four built-in gateways `litellm`, `kong`, `portkey`, and `bifrost` discover models in their own plugins and do not use `discovery`.

---

## Private NPM Registry

OpenCode natively supports `.npmrc` files through Bun for accessing private corporate npm registries (such as JFrog Artifactory, Nexus, or Verdaccio).

**Log in to the private registry:**

```bash
npm login --registry=https://your-company.jfrog.io/api/npm/npm-virtual/
```

This writes the credentials to `~/.npmrc`, which OpenCode automatically reuses when loading plugins or dependencies.

**Or configure `~/.npmrc` manually:**

```ini
# ~/.npmrc
registry=https://your-company.jfrog.io/api/npm/npm-virtual/
//your-company.jfrog.io/api/npm/npm-virtual/:_authToken=${NPM_AUTH_TOKEN}
```

> ⚠️ **Important**: Developers must complete private registry authentication before launching OpenCode.

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Added `"share": "disabled"` per an old guide, only to find there's no `/share` command | OpenCode v2 removed the legacy public web sharing | Don't rely on the `share` field; govern data egress with `policies` instead |
| Employees configure their own external API keys in a project to bypass the gateway | No organization-level `provider.use` policy is configured | Distribute `policies` through managed configuration or `/.well-known/opencode`, with a default `deny *` and `allow` only for the internal gateway |
| A Windows user drops their own `opencode.jsonc` or `plugins` into `C:\ProgramData\opencode` | The system directory is writable by any user by default | Deploy via Group Policy at `HKLM\SOFTWARE\Policies\opencode` instead, or tighten the directory's ACL |
| Group Policy is written but has no effect | A 32-bit tool wrote it into `WOW6432Node`, or the `Config` value isn't valid JSON | Write it with a 64-bit tool; run `opencode debug config` to check whether that source was loaded |
| `OPENCODE_FLAGS=identities` or `litellm` is configured but has no effect | `v2.6.3` removed both flags; the features are on by default | Remove both settings; if a feature still doesn't work, check the `identities` definition or the gateway address |
| `providers.litellm.discovery` is set but does nothing | The four built-in gateways don't go through generic model discovery | Built-in gateways discover models automatically; `discovery` is only for custom Providers |
| A Console policy conflicts with a local system file | Local managed configuration has higher precedence | Treat the system file as the baseline; when they conflict, the system file wins |
| Plugin installation fails on an internal network | Private NPM registry authentication isn't configured | Run `npm login` first, or configure the private registry and token in `~/.npmrc` |

---

## Lesson Summary

1. OpenCode runs locally by default and doesn't store source code on official servers; v2 removed legacy public web sharing, so `"share": "disabled"` is no longer a must-have setting
2. The core of enterprise security governance is top-level **`policies`** (such as `provider.use`, `tool.use`, `mcp.use`, `skill.use`, `plugin.use`) and **`permissions`**
3. **`/.well-known/opencode`** delivers organization-wide authentication, central configuration, and high-precedence policy distribution
4. **OS-level managed configuration** has three sources: the system directory, macOS MDM, and Windows Group Policy (new in `v2.6.3`, reads the `Config` value from the 64-bit registry view); it has the highest precedence
5. Settings delivered by a **Console workspace** rank below user configuration while its policies rank above it, but both rank below local managed configuration; only whitelisted fields are accepted
6. **Company-wide sign-in** via `identities` is on by default in `v2.6.3`; LiteLLM and Kong are on by default while Portkey and Bifrost are experimental flags; custom gateways can use `discovery` for dynamic model discovery
7. Private NPM registries take effect automatically through a standard `~/.npmrc`

---

## Next Lesson Preview

> In the next lesson, we cover the step that trips people up most in enterprise environments: how to connect your company's unified authentication and central configuration to OpenCode via `/.well-known/opencode`, so tokens are obtained automatically and policies hot-refresh every 10 minutes.
>
> Next lesson: **[5.11a Enterprise Auth Integration](/en/5-advanced/11a-enterprise-auth)**.

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.6.3` (tag `v2.6.3`, released on 2026-12-17). Every line number can be verified with `git -C opencode show v2.6.3:<path>`.

| Feature | File Path | Lines |
| --- | --- | --- |
| Top-level config schema (`share` / `enterprise` / `permissions` / `policies`) | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L43-L68) | 43-68 |
| `identities` top-level field (the "requires the identities flag" note has been removed) | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L121-L124) | 121-124 |
| `policies` action list and Statement schema | [`packages/schema/src/config/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/policy.ts#L8-L43) | 8-43 |
| Remote config whitelist fields and the integration document (policies above the user, settings below the user) | [`packages/core/src/config/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/integration.ts#L66-L98) / [`L131-L213`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/integration.ts#L131-L213) | 66-98, 131-213 |
| Managed policies evaluated before user policies (including the "blocked by organization policy" message) | [`packages/core/src/managed-policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/managed-policy.ts#L10-L43) | 10-43 |
| Runtime policy evaluation plugin (`provider.use` / `websearch.use` / `mcp.use` / `skill.use`) | [`packages/core/src/config/plugin/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/policy.ts#L14-L98) | 14-98 |
| Config source list and the system directory, MDM plist, and Group Policy key definitions | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L15-L69) | 15-69 |
| Config source discovery (Windows enables `registry`) | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L155-L193) | 155-193 |
| Reads the `Config` value from the 64-bit registry view via `RegGetValueW` in `advapi32.dll` | [`packages/core/src/config/host.bun.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/host.bun.ts#L26-L56) | 26-56 |
| Reads the Windows directory itself (does not trust `%SystemRoot%`) | [`packages/core/src/config/host.bun.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/host.bun.ts#L5-L24) | 5-24 |
| Config load order: managed policies first, then the integration document, then managed settings | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L362-L446) | 362-446 |
| Reads the `Config` value from the MDM plist and Group Policy | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L279-L323) | 279-323 |
| Only managed policies can withhold the integration document (`integration.use`) | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L262-L277) | 262-277 |
| Console plugin: fetches `GET /api/v2/config` and merges it into the integration document | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L331-L362) / [`L661-L690`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L661-L690) | 331-362, 661-690 |
| Console config polls about every 5 minutes and reuses the previous config on failure | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L36-L39) / [`L316-L329`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L316-L329) | 36-39, 316-329 |
| The Console plugin and the policy plugin cannot be removed via `plugins` | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L307-L309) | 307-309 |
| Experimental flag registry (`identity_status`, `portkey`, `bifrost`; no `identities` / `litellm`) | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/flag.ts#L10-L67) | 10-67 |
| Identity config plugin (loaded unconditionally; only `identity_status` is flag-controlled) | [`packages/core/src/config/plugin/identity.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/identity.ts#L12-L58) | 12-58 |
| LiteLLM Provider (no flag check) | [`packages/core/src/plugin/provider/litellm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/litellm.ts#L27-L35) / [`L112-L114`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/litellm.ts#L112-L114) | 27-35, 112-114 |
| Kong AI Gateway Provider (no flag check) | [`packages/core/src/plugin/provider/kong.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/kong.ts#L22-L31) / [`L88-L90`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/kong.ts#L88-L90) | 22-31, 88-90 |
| Portkey Provider (the `portkey` flag) | [`packages/core/src/plugin/provider/portkey.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/portkey.ts#L22-L37) / [`L82-L85`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/portkey.ts#L82-L85) | 22-37, 82-85 |
| Bifrost Provider (the `bifrost` flag) | [`packages/core/src/plugin/provider/bifrost.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/bifrost.ts#L23-L44) / [`L107-L110`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/bifrost.ts#L107-L110) | 23-44, 107-110 |
| The `discovery` field and the schema for its three formats | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L75-L89) / [`L141-L143`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L141-L143) | 75-89, 141-143 |
| Gateway model discovery plugin (reads `discovery` from custom Providers) | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L162-L201) | 162-201 |
| The model list URL `listURL` and `fetchModels` for the three formats | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L395-L457) | 395-457 |
| Built-in gateways discover models in their own plugins and do not use `discovery` | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L23-L24) | 23-24 |
| Periodic model list refresh (`SharedCache.interval` = 10 minutes) | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L312-L337) / [`packages/core/src/shared-cache.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/shared-cache.ts#L9) | 312-337, 9 |
| `/.well-known/opencode` manifest parsing and remote config fetching | [`packages/core/src/wellknown.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/wellknown.ts#L1-L90) | 1-90 |

</details>
