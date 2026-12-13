---
title: "Web Search & Fetch: Give AI Live Web Access | OpenCode Tutorial"
subtitle: "Web Search & Fetch"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.23"
duration: "22 minutes"
practice: "15 minutes"
level: "Advanced"
description: "Learn OpenCode v2.5.1 websearch and webfetch: no OPENCODE_ENABLE_EXA, 5 providers, API keys, parameters, limits, permissions, Desktop browser, MCP options."
tags:
  - "Web Search"
  - "Web Fetch"
  - "Information Retrieval"
  - "Real-time Data"
prerequisite:
  - "1-start/01-intro"
---

# Web Search & Fetch: Give AI Access to Live Information

> Aligned with OpenCode `v2.5.1`: the `OPENCODE_ENABLE_EXA` and `OPENCODE_EXPERIMENTAL` switches are gone, and `websearch` is no longer restricted to specific models. It is ready out of the box—the first time you search, OpenCode asks you to pick a provider, and the tool now takes only a single `query` parameter.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/23-web-search-notes.mini.webp"
     alt="Web Search & Fetch Study Notes"
     data-zoom-src="/images/5-advanced/23-web-search-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

::: info 🎯 Lesson Objectives
- Explain how `websearch` is enabled in `v2.5.1`, which providers are built in, and how to supply API keys
- Pin a specific search provider—or disable web search altogether—in configuration
- Know the parameters and default limits for both `websearch` and `webfetch`
- Use permission rules to control what the AI can search for and which sites it can fetch
- Know when to switch to the Desktop built-in browser or an MCP search server for pages `webfetch` cannot read
:::

---

## Quick Summary: Where v1 Setup Went in v2.5.1

| v1 Behavior / Config | v2.5.1 Status | What to Do Now |
| --- | --- | --- |
| `OPENCODE_ENABLE_EXA=true` | No longer read | Don't set it. All five built-in providers register automatically at startup |
| `OPENCODE_EXPERIMENTAL=true` | No longer read | Feature flags moved to `OPENCODE_FLAGS` and `experimental.<key>`, with no search-related flags in the registry |
| `websearch` required an OpenCode hosted model or an env var | Changed | The `websearch` tool is offered as long as at least one search provider is available |
| Had to set an env var before first use | Changed | The first search opens a form; approve it and your choice is saved |
| `websearch` parameters `numResults`, `type`, `livecrawl`, `contextMaxCharacters` | Removed | Only `query` remains; result counts are decided internally by each provider |
| `permission: { "websearch": "allow" }` | Still supported for compatibility | Prefer v2's `permissions` array |
| `tools: { "websearch": false }` | Automatically migrated to a deny rule | Prefer setting `"websearch": false` directly |
| `webfetch` 5 MB, 30 s, and 120 s limits | Kept | Unchanged |
| `codesearch` | Not present in `v2.5.1` | Use `grep` and `glob` for code search, and connect an MCP server like Context7 for up-to-date library docs |

---

## Your Current Challenges

You've probably run into these situations:

- You ask the AI about a library's latest API, and it gives you an answer from six months ago
- You want the AI to read a documentation page, and it replies that it cannot access the web
- You hit an error and want the AI to look up fixes, but it can only guess from memory
- You followed an older guide, set `OPENCODE_ENABLE_EXA=true`, restarted OpenCode, and the AI still doesn't search

Every AI model has a knowledge cutoff. **Web Search & Fetch** gives the AI a pair of "eyes" so it can see the latest information on the internet.

---

## When to Use This

- Looking up the latest API documentation or framework release changes
- Having the AI read a specific webpage (GitHub README, technical blog post, official docs)
- Searching for solutions to a specific error message
- Researching an unfamiliar technical approach

---

## 🎒 Before You Start

- [x] OpenCode `v2.5.1` installed and verified with `opencode --version`
- [x] Familiar with basic OpenCode usage—if not, read [Quick Start](/en/1-start/01-intro) first
- [ ] An API key for one of the search providers, or plan to start with keyless Exa
- [ ] If your corporate network uses a proxy, configure it first following [Network Config](/en/1-start/03-network)

::: info 🤔 When `websearch` and `webfetch` Are Available
`webfetch` is a built-in tool and is always available by default.

Whether `websearch` appears depends on just two conditions: at least one usable search provider is available, and you haven't disabled web search. It does not depend on which model provider you use, and it needs no environment variable flag.
:::

---

## Core Concept

| Tool | What It Does | Analogy |
| --- | --- | --- |
| `websearch` | Searches the web and returns a list of results | Searching on Google |
| `webfetch` | Fetches the content of a specific URL | Opening a page in your browser |

Typical workflow:

```text
You: Check what's new in React 19

AI steps:
  1. websearch "React 19 new features"  → Gets a list of search results
  2. webfetch the URL of a result       → Reads the actual page content
  3. Organizes the findings and replies
```

You don't need to tell the AI which tool to call. Both tool descriptions explain when they apply, so the AI decides on its own whether to search or fetch.

---

## Enabling `websearch`

### Search Providers in v2.5.1

| Provider | ID | Environment Variable | Endpoint | Results per Query |
| --- | --- | --- | --- | --- |
| Exa | `exa` | `EXA_API_KEY` (optional) | `https://mcp.exa.ai/mcp` | 8 |
| Firecrawl | `firecrawl` | `FIRECRAWL_API_KEY` | `https://mcp.firecrawl.dev/v2/mcp` | 8 |
| Parallel | `parallel` | `PARALLEL_API_KEY` | `https://search.parallel.ai/mcp` | Not specified in source (server-decided) |
| Tavily | `tavily` | `TAVILY_API_KEY` | `https://api.tavily.com/search` | 8 |
| TinyFish | `tinyfish` | `TINYFISH_API_KEY` (optional) | `https://agent.tinyfish.ai/mcp` | Not specified in source (server-decided) |

Exa and TinyFish work without an API key, subject to each provider's keyless usage limits. When Tavily has no key configured, OpenCode automatically passes a keyless flag. For reliable quotas, supply your own API key.

There are also two conditional providers:

| Provider | ID | When It Appears |
| --- | --- | --- |
| OpenCode Web Search | `opencode` | Connected to OpenCode Console, and the remote config delivered by Console sets the search provider to `opencode` |
| Claude Agent | `claude-agent` | Connected to Claude Agent. Searches route through Claude Code's WebSearch, count against your Claude plan, and require no search API key |

To use either of these, select it explicitly in your configuration. The official documentation also notes that `claude-agent` is never chosen as the default automatically—you must set it in `opencode.jsonc`. For connecting Claude Agent, see [Connect Claude](/en/1-start/04e-claude).

### Follow Along

#### Step 1: Supply a Provider API Key

Pick either method:

**Option 1: Connect inside the TUI.** Run `/connect`, select a provider, and paste your key.

**Option 2: Set an environment variable before launching.**

```bash
# Applies to this launch only
TAVILY_API_KEY=your-key opencode
```

::: tip 💡 If You Use the Background Service
v2 uses a client + background service architecture, and web search requests are sent by the background service. Variables you `export` in a shell only apply to processes started from that shell. To pass a key to the background service, write it into the service environment:

```bash
opencode service set env TAVILY_API_KEY your-key
opencode service start
```

Changing service environment variables stops the running service, so run `opencode service start` afterward.
:::

#### Step 2: Run Your First Search

Open OpenCode and ask a question that requires up-to-date information:

```
Check what's new in the latest Bun release
```

On the first search, a form titled **Web Search** appears with three options:

| Option | Effect |
| --- | --- |
| `Allow search via Exa, Firecrawl, ...` | Enables `random` mode—picks an available provider at random and remembers your choice |
| `Choose another provider` | Lists the providers again so you can pin a specific one and remembers your choice |
| `Disable web search` | Saves "disabled" so the `websearch` tool is no longer offered |

If you don't respond to the form within 1 minute, it is treated as cancelled.

**You should see**: A line in the TUI like `◈ Web Search via Exa "Bun latest release..."`, followed by the AI's summary with links.

#### Step 3: Read a Specific Webpage

When you already know which page to read, ask the AI to read it directly:

```
Read the content of this page for me: https://bun.sh/docs/installation
```

**You should see**: `% WebFetch https://bun.sh/docs/installation` in the TUI, followed by a summary of the page.

::: tip 💡 Handy Ways to Use `webfetch`
- "Read this GitHub README for me" — let the AI get up to speed on a project quickly
- "Translate the key points of this non-English document" — AI reads it and translates directly
- "Compare the contents of these two pages" — pass two URLs and let AI fetch both and compare them
:::

#### Step 4: Chain Search and Fetch Together

```text
I ran into "TypeError: Cannot read properties of undefined".
Search for the latest solutions, read the most relevant article, and summarize the key takeaways.
```

**You should see**: The AI searches first, picks out a relevant article, fetches its content with `webfetch`, and then organizes the findings for you.

#### Step 5: Pin a Provider in Config

**Why**: If you don't want to see that form every time you switch machines or projects, pin the provider in `opencode.json`.

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "websearch": {
    "provider": "tavily"
  }
}
```

Four ways to configure it:

| Config | Effect |
| --- | --- |
| `"provider": "tavily"` (or any provider ID) | Pins that provider and the form no longer appears; if it fails, OpenCode does not fail over to another provider |
| `"provider": "random"` | Picks a provider per session and fails over to another if rate-limited or failing |
| `"websearch": false` | Disables web search and omits `websearch` from the model's tool list |
| Omitted | The form appears on the first search |

Configuration takes precedence over the choice saved from the form. If you previously clicked Disable and want to turn search back on, simply set `provider` in config.

---

## Parameter Reference

### `websearch`

| Parameter | Description |
| --- | --- |
| `query` | Search keywords (required). This is the only parameter in `v2.5.1` |

Each search result returned to the AI contains four fields: `url`, `title`, `published`, and `content`.

### `webfetch`

| Parameter | Description | Default |
| --- | --- | --- |
| `url` | URL to fetch; must start with `http://` or `https://` | Required |
| `format` | One of `markdown`, `text`, or `html` | `markdown` |
| `timeout` | Timeout in seconds (greater than 0, up to 120) | `30` |

| Format | Description | Best For |
| --- | --- | --- |
| `markdown` | Converts HTML to Markdown (default) | Documentation, blog posts, READMEs |
| `text` | Extracts plain text, stripping tags like `script` and `style` | Raw copy without formatting |
| `html` | Raw HTML source | Inspecting page markup |

::: tip 💡 Multilingual Sites May Return English
`webfetch` always sends `Accept-Language: en-US,en;q=0.9`, so multilingual sites may return their English version by default. If you need the content in another language, ask the AI to read the page and translate it.
:::

### Default Limits

| Limit | Value |
| --- | --- |
| `websearch` per-request timeout | 25 seconds |
| `websearch` provider response body limit | 256 KB |
| `websearch` first-time consent form timeout | 1 minute |
| Cooldown after rate limit in `random` mode | Respects `Retry-After`, otherwise 60 seconds |
| Cooldown after quota exhaustion or provider error in `random` mode | 15 minutes |
| `webfetch` timeout | Default 30 seconds, max 120 seconds |
| `webfetch` response body limit | 5 MB |
| `webfetch` maximum redirects | 10 |

---

## Permissions

**Allowed by default.** Every Agent starts with `{ "action": "*", "resource": "*", "effect": "allow" }`, so neither search nor fetch prompts for confirmation out of the box. The read-only `explore` subagent also explicitly allows both `webfetch` and `websearch`.

**Each tool matches a different resource.** `websearch` uses the query string as its resource, while `webfetch` uses the URL. To require approval before searching or fetching, or to block specific domains:

```jsonc
{
  "permissions": [
    { "action": "websearch", "resource": "*", "effect": "ask" },
    { "action": "webfetch", "resource": "*", "effect": "ask" },
    { "action": "webfetch", "resource": "https://opencode.ai/*", "effect": "allow" },
    { "action": "webfetch", "resource": "https://internal.example.com/*", "effect": "deny" }
  ]
}
```

Rules are evaluated top to bottom and the last matching rule wins, so put narrower exceptions after broader rules.

Important details:

- **"Always allow" saves different scopes.** For `webfetch`, OpenCode saves a site-level rule such as `https://opencode.ai/*`—approving one page does not unlock the entire web. For `websearch`, it saves `websearch: *`.
- **Redirects are checked hop by hop.** `webfetch` follows redirects manually and checks every redirect target against your deny rules.
- **URLs with embedded credentials are rejected.** Addresses like `https://user:pass@example.com` fail validation.
- **Code Mode follows the same rules.** The `fetch` helper inside Code Mode scripts inherits your `webfetch` rules, so any URL denied there is blocked in `fetch` too.
- **Admins can disable specific providers.** Policy rules with `websearch.use` take a provider ID as their resource. If every provider is denied, the `websearch` tool disappears entirely.

```jsonc
{
  "policies": [
    { "action": "websearch.use", "resource": "exa", "effect": "deny" }
  ]
}
```

For full rule-ordering and wildcard details, see [5.5 Permissions](/en/5-advanced/05-permissions).

---

## Going Further: When `webfetch` Can't Read a Page

### Desktop Built-in Browser

`webfetch` sends a plain HTTP request and returns whatever text comes back, as-is. If a page requires login, depends on JavaScript rendering, or you want the AI to actually click buttons, use the Desktop app's built-in browser instead. It shares your logged-in sessions and gives the AI a `browser` namespace to open tabs, take screenshots, and inspect console logs and network requests. See [2.7 Desktop & Built-in Browser](/en/2-daily/07-desktop-app) for the full guide.

| Scenario | Recommended Tool |
| --- | --- |
| Reading a public documentation page | `webfetch` |
| Checking the latest API usage | `websearch`, then `webfetch` on the best result |
| Page requires login | Desktop built-in browser |
| Page is client-rendered via JavaScript and `webfetch` returns an empty shell | Desktop built-in browser |

The `browser` namespace only appears once a Desktop session attaches to the browser. Adding a deny rule for `browser` with resource `*` removes the entire browser toolset.

### MCP Search Servers

The built-in `websearch` tool does one thing: search. If you need finer control—such as domain and date filtering, image or video search, or specialized library docs lookup—connect a search MCP server.

| Server | Best For | How to Connect |
| --- | --- | --- |
| Context7 | Up-to-date documentation for libraries and frameworks | Remote: `https://mcp.context7.com/mcp` |
| Exa MCP | Full Exa toolset, including `web_fetch_exa` and advanced search with filters | Remote: `https://mcp.exa.ai/mcp` |
| Brave Search MCP | Web, news, image, and video search | Local: `npx -y @brave/brave-search-mcp-server` |

::: info 🤔 Good to Know First
MCP (Model Context Protocol) is a standard protocol for connecting external tools to AI assistants. In v2, all MCP servers live under `mcp.servers` in `opencode.json`. See [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics) to get started.
:::

Here is how to configure all three together:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "context7": {
        "type": "remote",
        "url": "https://mcp.context7.com/mcp"
      },
      "exa": {
        "type": "remote",
        "url": "https://mcp.exa.ai/mcp"
      },
      "brave-search": {
        "type": "local",
        "command": ["npx", "-y", "@brave/brave-search-mcp-server"],
        "environment": {
          "BRAVE_API_KEY": "{env:BRAVE_API_KEY}"
        }
      }
    }
  }
}
```

You can also add a remote server from the CLI:

```bash
opencode mcp add context7 --url https://mcp.context7.com/mcp
```

Key details:

- **Field name changed in v2.** Local server environment variables use `environment`, not `env`, and `{env:NAME}` expands to the corresponding environment variable value.
- **Code Mode is enabled by default.** MCP tools run through `execute` by default; add `"codemode": false` on a server to expose its tools directly to the model.
- **Permission action format is `<server-name>_<tool-name>`.** For example, Brave web search uses `brave-search_brave_web_search` with resource `*`.
- **Keep it lean.** MCP tool definitions take up model context, so only attach servers you actually need.

---

## Checkpoint ✅

Try answering these questions:

- [ ] When is `websearch` available in `v2.5.1`, and do you still need `OPENCODE_ENABLE_EXA`?
- [ ] What parameters do `websearch` and `webfetch` each accept?
- [ ] What three output formats does `webfetch` support?
- [ ] How do you disable web search?

<details>
<summary>Click to view answers</summary>

1. Whenever at least one search provider is available and web search hasn't been disabled. `OPENCODE_ENABLE_EXA` has been removed and is no longer needed.
2. `websearch` takes only `query`; `webfetch` takes `url`, `format`, and `timeout`.
3. `markdown` (default), `text`, and `html`.
4. Add `"websearch": false` to `opencode.json`.

</details>

---

## Common Pitfalls

### 1. `websearch` Isn't Working

| Symptom | Cause | Fix |
| --- | --- | --- |
| Set `OPENCODE_ENABLE_EXA=true`, yet AI still doesn't search | That env var was removed | Delete it. Supply an API key via `/connect` or the provider's own env var |
| `websearch` is missing from the tool list | No usable providers: all were denied by policy, or web search is disabled | Check your `websearch` config and `websearch.use` policies |
| The **Web Search** form appears | First search—no provider selected yet | Approve, pick a provider, or disable |
| `Web search rate limited (HTTP 429)` | Provider rate limit hit | Use `random` mode for automatic failover, or wait for the cooldown to expire |
| `Web search authentication failed (HTTP 401)` | Invalid API key | Re-authenticate with `/connect` |
| `Unable to search the web for ...` | Request timed out, all providers failed, or the consent form was cancelled | Check the logs and try a different provider |
| `No search results found. Please try a different query.` | No matching results | Refine your search terms |

### 2. URL Formatting

`webfetch` only accepts full URLs starting with `http://` or `https://`; anything else fails with `URL must use http:// or https://`.

❌ Missing scheme

```text
Read example.com/page for me
```

✅ Full URL

```text
Read https://example.com/page for me
```

URLs containing embedded credentials are also rejected, and `#` fragments are stripped before sending the request.

### 3. Page Too Large or Unsupported Content Type

- Over 5 MB: fails with `Response too large (exceeds 5242880 byte limit)`.
- Only text-based responses are accepted: `text/*`, JSON, XML, and JavaScript. Images, PDFs, and archives are rejected—for example, `Unsupported fetched file content type: application/pdf`.

::: tip 💡 A Better Way to Read PDFs
Ask the AI to download the PDF locally using `shell`, then inspect it with the `read` tool. `read` can pass PDFs up to 20 MiB directly to the model.
:::

### 4. Blocked by Cloudflare

When a response returns HTTP 403 with the `cf-mitigated: challenge` header, `webfetch` automatically retries once with `User-Agent: opencode`. If it is still blocked, try a similar site instead, or open the page in the Desktop built-in browser.

### 5. Timeouts

Fails with `Request timed out`. The default timeout is 30 seconds; ask the AI to pass a higher `timeout` to `webfetch` (up to 120 seconds).

### 6. Too Many Redirects

Fails with `Too many redirects (more than 10)`. Give the AI the final destination URL directly.

### 7. Poor Search Results

❌ Too vague

```text
Search for React
```

✅ Specific

```text
Search for React 19 useOptimistic hook usage and examples
```

More specific search queries consistently produce better results.

### 8. Exa Returns 403

Per Exa's official guidance, keyless access to `https://mcp.exa.ai/mcp` requires a direct IPv4 connection—routing over IPv6 or a proxy returns 403, in which case you need OAuth login or your own API key. OpenCode's built-in Exa provider calls that exact endpoint.

### 9. `webfetch` Disappears When Full Code Mode Is Enabled

`full_codemode` is an experimental flag (off by default). When enabled, `glob`, `grep`, and `webfetch` are hidden from the model's tool list, and scripts use `fetch` and `shell` instead. Because `fetch` inherits `webfetch` permissions, your deny rules still apply.

---

## Lesson Summary

| Key Point | Takeaway |
| --- | --- |
| How to enable | No feature-flag env var needed. Supply keys via `/connect` or provider env vars, and pick a provider on first search |
| Providers | `exa`, `firecrawl`, `parallel`, `tavily`, `tinyfish`, plus conditional `opencode` and `claude-agent` |
| Configuration | Set `websearch.provider` to `random` or a provider ID; set `"websearch": false` to disable |
| Parameters | `websearch` takes `query` only; `webfetch` takes `url`, `format`, and `timeout` |
| Limits | Search: 25 s timeout, 256 KB response; Fetch: 30 s default / 120 s max, 5 MB limit, up to 10 redirects |
| Permissions | Allowed by default; `websearch` matches queries, `webfetch` matches URLs; `websearch.use` blocks providers |
| When fetch fails | Use Desktop built-in browser for login sessions and JS rendering; connect MCP servers for richer search |

In daily work you don't need to memorize parameters—just ask naturally and the AI will decide when to search and when to fetch.

---

## Next Lesson Preview

> Up next: **[CLI Automation](/en/5-advanced/24-cli-automation)**.
>
> You'll learn:
> - Calling OpenCode from scripts without manual intervention
> - Running a remote server so your team can share AI sessions
> - Embedding OpenCode into CI/CD pipelines

---

## Related Lessons

- [5.17 Built-in Tools](/en/5-advanced/17-tools) - Overview of all built-in tools
- [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics) - Complete `mcp.servers` configuration syntax
- [2.7 Desktop & Built-in Browser](/en/2-daily/07-desktop-app) - Shared login sessions and agent browser control
- [5.5 Permissions](/en/5-advanced/05-permissions) - Permission rule ordering and matching
- [Network Config](/en/1-start/03-network) - Proxies and certificates
- [Configuration Reference](/en/appendix/config-ref) - Full configuration options

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (tag `v2.5.1`, released 2026-12-09). Every line number can be verified directly with `git -C opencode show v2.5.1:<path>`.

| Feature | File Path | Lines |
| --- | --- | --- |
| `websearch` tool name, description, and parameter schema (`query` only) | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/websearch.ts#L13-L36) | 13-36 |
| `websearch` permission assertion (resource is the query string) | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/websearch.ts#L56-L64) | 56-64 |
| First-search consent form (three options, 1-minute timeout) | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/websearch.ts#L73-L155) | 73-155 |
| Search result formatting and error messages | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/websearch.ts#L162-L188) | 162-188 |
| `websearch` availability check | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/websearch.ts#L176-L179) | 176-179 |
| `random` mode: provider selection and failover | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/websearch.ts#L145-L158) | 145-158 |
| Main query flow: pinned provider never fails over; `random` does | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/websearch.ts#L190-L223) | 190-223 |
| Cooldown durations: `Retry-After`, 60 seconds, 15 minutes | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/websearch.ts#L228-L246) | 228-246 |
| Saved selection and allowed value types | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/websearch.ts#L32-L34) | 32-34 |
| WebSearch schemas (`ID`, `Provider`, `Input`, `Result`, `Response`) | [`packages/schema/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/websearch.ts#L7-L38) | 7-38 |
| `websearch` config: `provider` accepts `random` or a provider ID | [`packages/schema/src/config/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/websearch.ts#L6-L16) | 6-16 |
| `websearch` field on `Config.Info` | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L108-L110) | 108-110 |
| Config writes search selection (config takes precedence) | [`packages/core/src/config/plugin/observers.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/observers.ts#L114-L123) | 114-123 |
| Whether `websearch` is exposed to the model | [`packages/core/src/tool/model-policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/model-policy.ts#L10-L26) | 10-26 |
| Session tool list assembly reads `websearch.available()` | [`packages/core/src/session/context.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/context.ts#L177-L211) | 177-211 |
| Registration manifest for the five built-in providers | [`packages/core/src/plugin/websearch/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/index.ts#L7-L13) | 7-13 |
| Provider registration and credential methods (API key, env var) | [`packages/core/src/plugin/websearch/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/provider.ts#L11-L46) | 11-46 |
| Exa: endpoint, `EXA_API_KEY`, 8 results | [`packages/core/src/plugin/websearch/exa.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/exa.ts#L7-L32) | 7-32 |
| Firecrawl: endpoint, `FIRECRAWL_API_KEY`, 8 results | [`packages/core/src/plugin/websearch/firecrawl.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/firecrawl.ts#L8-L46) | 8-46 |
| Parallel: endpoint and `PARALLEL_API_KEY` | [`packages/core/src/plugin/websearch/parallel.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/parallel.ts#L8-L48) | 8-48 |
| Tavily: endpoint, `TAVILY_API_KEY`, keyless flag, 8 results | [`packages/core/src/plugin/websearch/tavily.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/tavily.ts#L9-L49) | 9-49 |
| TinyFish: endpoint, `TINYFISH_API_KEY`, keyless flag | [`packages/core/src/plugin/websearch/tinyfish.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/tinyfish.ts#L9-L59) | 9-59 |
| Search request: 256 KB response limit and text output schema | [`packages/core/src/plugin/websearch/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/mcp.ts#L8-L12) | 8-12 |
| Same file: 25-second timeout and MCP `call` | [`packages/core/src/plugin/websearch/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/websearch/mcp.ts#L80-L118) | 80-118 |
| OpenCode Web Search provider (ID `opencode`) | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/opencode.ts#L424-L463) | 424-463 |
| When OpenCode Web Search registers | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/opencode.ts#L505-L512) | 505-512 |
| Claude Agent search provider (ID `claude-agent`) | [`packages/core/src/plugin/provider/claude-agent/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/websearch.ts#L11-L30) | 11-30 |
| `webfetch` tool name, default timeout, max timeout, description | [`packages/core/src/tool/plugin/webfetch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/webfetch.ts#L13-L20) | 13-20 |
| `webfetch` parameter schema | [`packages/core/src/tool/plugin/webfetch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/webfetch.ts#L22-L32) | 22-32 |
| Request headers: `User-Agent`, `Accept`, `Accept-Language` | [`packages/core/src/tool/plugin/webfetch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/webfetch.ts#L40-L58) | 40-58 |
| Cloudflare challenge detection | [`packages/core/src/tool/plugin/webfetch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/webfetch.ts#L60-L64) | 60-64 |
| URL validation: `http`/`https` only, rejects embedded credentials | [`packages/core/src/tool/plugin/webfetch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/webfetch.ts#L69-L73) | 69-73 |
| Up to 10 redirects with hop-by-hop validation | [`packages/core/src/tool/plugin/webfetch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/webfetch.ts#L75-L107) | 75-107 |
| Response body limit and error message | [`packages/core/src/tool/plugin/webfetch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/webfetch.ts#L109-L114) | 109-114 |
| Content-type filtering and format conversion | [`packages/core/src/tool/plugin/webfetch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/webfetch.ts#L116-L123) | 116-123 |
| Permission assertion, fragment stripping, Cloudflare retry, timeout | [`packages/core/src/tool/plugin/webfetch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/webfetch.ts#L139-L180) | 139-180 |
| Site-level rule saved by "Always allow" for webpages | [`packages/core/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission.ts#L138-L149) | 138-149 |
| `MAX_RESPONSE_BYTES = 5 * 1024 * 1024` | [`packages/core/src/tool/html-markdown.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/html-markdown.ts#L50-L51) | 50-51 |
| Which content types count as text | [`packages/core/src/mime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mime.ts#L78-L86) | 78-86 |
| Plain-text extraction from HTML | [`packages/core/src/tool/plugin/webfetch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/webfetch.ts#L194-L211) | 194-211 |
| Media types and 20 MiB limit supported by `read` | [`packages/core/src/tool/read-filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/read-filesystem.ts#L12-L21) | 12-21 |
| Default Agent permissions (`*` allow plus `.env` ask) | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L61) | 48-61 |
| `explore` subagent allows `webfetch` and `websearch` | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/agent.ts#L80-L93) | 80-93 |
| Tool snapshot: fully denied tools are not sent to the model | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L630-L642) | 630-642 |
| Full Code Mode hides `glob`, `grep`, and `webfetch` | [`packages/core/src/tool/model-policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/model-policy.ts#L3-L18) | 3-18 |
| Code Mode `fetch` inherits `webfetch` rules | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/codemode/fetch.ts#L36-L64) | 36-64 |
| v1 `tools` and `permission` migrated into `permissions` rules | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L195-L205) | 195-205 |
| v1 `tools: { "websearch": false }` migrated to a deny rule | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L562-L573) | 562-573 |
| `websearch.use` policy removes providers by provider ID | [`packages/core/src/config/plugin/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/policy.ts#L74-L84) | 74-84 |
| Env var credentials: discovers set variable names | [`packages/core/src/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/integration.ts#L447-L451) | 447-451 |
| Env var credentials: reads `process.env` in the server process | [`packages/core/src/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/integration.ts#L788-L792) | 788-792 |
| Flag sources: `OPENCODE_FLAGS` and `experimental.<key>` | [`packages/core/src/flag/resolve.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/flag/resolve.ts#L13-L32) | 13-32 |
| Flag registry (no search-related flags) | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/flag.ts#L10-L50) | 10-50 |
| TUI display strings for search and fetch | [`packages/tui/src/util/tool-display.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/util/tool-display.ts#L48-L57) | 48-57 |
| TUI `WebFetch` and `WebSearch` rows | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L3552-L3580) | 3552-3580 |
| Built-in browser: `browser` namespace and tool list | [`packages/plugin-browser/README.md`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin-browser/README.md#L3-L28) | 3-28 |
| Built-in browser: appears only when attached; deny rule applies | [`packages/plugin-browser/README.md`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/plugin-browser/README.md#L41-L47) | 41-47 |
| Local MCP server schema (`environment`, `codemode`) | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L26-L43) | 26-43 |
| Remote MCP server schema (`url`, `headers`, `oauth`) | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L57-L76) | 57-76 |
| All MCP servers grouped under `mcp.servers` | [`packages/schema/src/config/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/mcp.ts#L19-L22) | 19-22 |
| MCP tool permission action naming | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L25-L30) | 25-30 |
| `opencode mcp add`: `--url`, `--env`, and command after `--` | [`packages/cli/src/commands/handlers/mcp/add.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/add.ts#L10-L38) | 10-38 |
| Official docs: provider table, `/connect`, selection, rate limits, permissions, disabling | [`websearch.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/websearch.mdx#L12-L112) | 12-112 |
| Official docs: Webfetch and Websearch tools | [`tools.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/tools.mdx#L133-L159) | 133-159 |
| Official docs: `browser` namespace and deny rule | [`tools.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/tools.mdx#L281-L299) | 281-299 |
| Official docs: permission actions and resources | [`permissions.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/permissions.mdx#L110-L127) | 110-127 |
| Official docs: default Agent policy | [`permissions.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/permissions.mdx#L216-L239) | 216-239 |
| Official docs: "Always allow" saved patterns (site-level for webpages) | [`permissions.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/permissions.mdx#L292-L295) | 292-295 |
| Official docs: `websearch.use` policy | [`policies.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/policies.mdx#L257-L275) | 257-275 |
| Official docs: MCP `mcp.servers`, `environment`, `{env:NAME}` | [`mcp-servers.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/mcp-servers.mdx#L8-L45) | 8-45 |
| Official docs: background service environment variables | [`network.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/network.mdx#L20-L40) | 20-40 |
| v1 historical reference: enabling search with `OPENCODE_ENABLE_EXA` | [`v1/content/tools.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/v1/content/tools.mdx#L255-L286) | 255-286 |

**Key Constants**:
- `NO_RESULTS = "No search results found. Please try a different query."`: message returned to the AI when no results are found
- `MAX_RESPONSE_BYTES = 256 * 1024`: response body limit for search providers
- `QUOTA_COOLDOWN = 15 * 60_000`: cooldown duration after quota exhaustion or provider errors
- `MAX_RESPONSE_BYTES = MAX_MARKDOWN_BYTES = 5 * 1024 * 1024`: response body limit for `webfetch`
- `DEFAULT_TIMEOUT_SECONDS = 30`, `MAX_TIMEOUT_SECONDS = 120`, `MAX_REDIRECTS = 10`: timeout and redirect limits for `webfetch`

**Key Functions**:
- `WebSearch.available()`: returns `false` when no provider is available or selection is `false`, removing `websearch` from the tool list
- `randomProvider()`: picks a provider not currently in cooldown in `random` mode, preferring to stay consistent within the same session
- `failoverUntil()`: computes cooldown duration after HTTP 429, 402, 432, and provider errors
- `convertHTMLToMarkdown()`, `extractTextFromHTML()`: the two content converters in `webfetch`, built on `htmlparser2`
- `Permission.site(url)`: returns both the site origin itself and the `site/*` wildcard rule

</details>
