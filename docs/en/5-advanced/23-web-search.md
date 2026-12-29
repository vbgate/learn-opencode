---
title: "Web Search & Fetch: Give AI Live Web Access"
subtitle: "Web Search & Fetch"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.23"
duration: "22 minutes"
practice: "15 minutes"
level: "Advanced"
description: "Learn OpenCode v2.7.0 websearch and Code Mode fetch(): 6 providers incl. Perplexity (key required), parameters, limits, webfetch permissions, Desktop browser, MCP servers, and what changed after the standalone webfetch tool was removed."
tags:
  - "Web Search"
  - "Web Fetch"
  - "Information Retrieval"
  - "Real-time Data"
prerequisite:
  - "1-start/01-intro"
---

# Web Search & Fetch: Give AI Access to Live Information

> Aligned with OpenCode `v2.7.0`: the `OPENCODE_ENABLE_EXA` and `OPENCODE_EXPERIMENTAL` switches are gone, and `websearch` is no longer restricted to specific models. It is ready out of the box—the first time you search, OpenCode asks you to pick a provider, and the tool takes only a single `query` parameter. There are 6 built-in providers, and **Perplexity** only shows up once you have connected a key.
>
> **Breaking change in `v2.7.0`**: the standalone `webfetch` tool has been removed. Reading a web page now happens inside a Code Mode `execute` script through `fetch()`, with the same signature as the browser's Web `fetch`. It is still governed by the `webfetch` permission rules, so your existing allow/deny lists need no changes.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/23-web-search-notes.mini.webp"
     alt="Web Search & Fetch Study Notes"
     data-zoom-src="/images/5-advanced/23-web-search-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

::: info 🎯 Lesson Objectives
- Explain how `websearch` is enabled in `v2.7.0`, which providers are built in, and how to supply API keys
- Understand why Perplexity requires a key and how it is billed
- Pin a specific search provider—or disable web search altogether—in configuration
- Know the `websearch` parameter, plus how to use Code Mode `fetch()` and its default limits
- Use permission rules to control what the AI can search for and which sites it can fetch
- Know when to switch to the Desktop built-in browser or an MCP search server for pages `fetch()` cannot read
:::

---

## Quick Summary: Where v1 Setup Went in v2.7.0

| v1 Behavior / Config | v2.7.0 Status | What to Do Now |
| --- | --- | --- |
| `OPENCODE_ENABLE_EXA=true` | No longer read | Don't set it. All six built-in provider plugins register at startup; Perplexity is listed only once a key is connected |
| `OPENCODE_EXPERIMENTAL=true` | No longer read | Feature flags moved to `OPENCODE_FLAGS` and `experimental.<key>`, with no search-related flags in the registry |
| `websearch` required an OpenCode hosted model or an env var | Changed | The `websearch` tool is offered as long as at least one search provider is available |
| Had to set an env var before first use | Changed | The first search opens a form; approve it and your choice is saved |
| `websearch` parameters `numResults`, `type`, `livecrawl`, `contextMaxCharacters` | These parameters no longer exist | Only `query` remains; result counts are decided internally by each provider |
| `permission: { "websearch": "allow" }` | Still supported for compatibility | Prefer v2's `permissions` array |
| `tools: { "websearch": false }` | Automatically migrated to a deny rule | Prefer setting `"websearch": false` directly |
| Standalone `webfetch` tool (`url`/`format`/`timeout` parameters, 5 MB cap, 10 redirects, automatic Markdown) | Removed in `v2.7.0` | Use `fetch()` inside an `execute` script instead: standard Web `fetch` semantics, 30-second default timeout, up to 20 redirects, no response body size cap; `webfetch` permission rules carry over unchanged |
| `codesearch` | Not present in `v2.7.0` | Use `grep` and `glob` for code search, and connect an MCP server like Context7 for up-to-date library docs |

---

## Your Current Challenges

You've probably run into these situations:

- You ask the AI about a library's latest API, and it gives you an answer from six months ago
- You want the AI to read a documentation page for you, and it replies that it cannot access the web
- You hit an error and want the AI to look up fixes, but it can only guess from memory
- You followed an older guide, set `OPENCODE_ENABLE_EXA=true`, restarted OpenCode, and the AI still doesn't search
- After upgrading to `v2.7.0`, `webfetch` is gone from the tool list and your custom agent no longer fetches pages

Every AI model has a knowledge cutoff. **Web Search & Fetch** gives the AI a pair of "eyes" so it can see the latest information on the internet.

---

## When to Use This

- Looking up the latest API documentation or framework release changes
- Having the AI read a specific webpage (GitHub README, technical blog post, official docs)
- Searching for solutions to a specific error message
- Researching an unfamiliar technical approach

---

## 🎒 Before You Start

- [x] OpenCode `v2.7.0` installed, with `opencode --version` printing the version number
- [x] Familiar with basic OpenCode usage—if not, read [Quick Start](/en/1-start/01-intro) first
- [ ] An API key for one of the search providers, or plan to start with keyless Exa (Perplexity always requires a key)
- [ ] If your corporate network uses a proxy, configure it first following [Network Config](/en/1-start/03-network)

::: info 🤔 When `websearch` and `fetch()` Are Available
`fetch()` in Code Mode is available by default: as long as your permission rules don't deny the whole `webfetch` action, the `execute` tool's description says "Use `fetch` for HTTP requests". Once it is denied entirely, the description changes to "HTTP `fetch` is denied by permission policy" and the model stops trying.

Whether `websearch` appears depends on just two conditions: at least one usable search provider is available, and you haven't disabled web search. It does not depend on which model provider you use, and it needs no environment variable flag.
:::

---

## Core Concept

| Tool | What It Does | Analogy |
| --- | --- | --- |
| `websearch` | Searches the web and returns a list of results | Searching on Google |
| Code Mode `fetch()` | Requests a URL inside an `execute` script and returns a standard `Response` | Opening a page in your browser |

Typical workflow:

```text
You: Check what's new in React 19

AI steps:
  1. websearch "React 19 new features"          → Gets a list of search results
  2. execute script: await fetch(result URL)    → Reads the actual page content
  3. Organizes the findings and replies
```

You don't need to tell the AI which tool to call. Both the `websearch` description and the `execute` instructions explain when they apply, so the AI decides on its own whether to search or fetch.

---

## Enabling `websearch`

### Search Providers in v2.7.0

| Provider | ID | Environment Variable | Endpoint | Results per Query |
| --- | --- | --- | --- | --- |
| Exa | `exa` | `EXA_API_KEY` (optional) | `https://mcp.exa.ai/mcp` | 8 |
| Firecrawl | `firecrawl` | `FIRECRAWL_API_KEY` | `https://mcp.firecrawl.dev/v2/mcp` | 8 |
| Parallel | `parallel` | `PARALLEL_API_KEY` | `https://search.parallel.ai/mcp` | Not specified in source (server-decided) |
| Perplexity | `perplexity` | `PERPLEXITY_API_KEY` (**required**) | `https://api.perplexity.ai/search` | 8 |
| Tavily | `tavily` | `TAVILY_API_KEY` | `https://api.tavily.com/search` | 8 |
| TinyFish | `tinyfish` | `TINYFISH_API_KEY` (optional) | `https://agent.tinyfish.ai/mcp` | Not specified in source (server-decided) |

All six built-in plugins are registered in `packages/core/src/plugin/websearch/index.ts`, in the order Exa, Firecrawl, Parallel, Perplexity, Tavily, TinyFish.

Exa and TinyFish work without an API key, subject to each provider's keyless usage limits. When Tavily has no key configured, OpenCode automatically passes a keyless flag. For reliable quotas, supply your own API key.

::: info 🤔 Perplexity: The Only Provider That Requires a Key
Of the six, only Perplexity declares `requiresKey: true` at registration time. That has three direct consequences:

- **Invisible without a key.** Without a connected key, it never enters the provider list at all. So it does not show up in the first-search consent form, and `random` mode cannot pick it either.
- **Appears on connect, withdrawn on disconnect.** It is registered only after you connect a key with `/connect` (or set `PERPLEXITY_API_KEY` before launching). If you later switch or disconnect that credential, OpenCode re-checks and removes it from the list when no usable key remains.
- **Billing follows the key.** Every successful search is billed to the key you connected. With `random` on, as long as a key is connected, Perplexity may be selected at random and the charges follow. To avoid that cost, pin a different provider in your config.

One more gotcha: **a key stored only under Perplexity Agent is not used for search.** The [Perplexity Search API](https://docs.perplexity.ai/docs/search/quickstart) needs its own API key—get one from Perplexity directly, then connect it through `/connect` by selecting Perplexity (not Perplexity Agent).

Perplexity is reached over a plain HTTP API rather than through MCP. Requests always carry `max_results: 8` and an `X-Pplx-Integration: opencode/<version>` header.
:::

There are also two conditional providers:

| Provider | ID | When It Appears |
| --- | --- | --- |
| OpenCode Web Search | `opencode` | Connected to OpenCode Console, and the remote config delivered by Console sets the search provider to `opencode` |
| Claude Agent | `claude-agent` | Connected to Claude Agent. Searches route through Claude Code's WebSearch, count against your Claude plan, and require no search API key |

To use either of these, select it explicitly in your configuration. The official documentation also notes that Claude Agent is never chosen as the default automatically—you must set it in `opencode.jsonc`. For connecting Claude Agent, see [Connect Claude](/en/1-start/04e-claude).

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

Changing the environment variables stops the running service, so run `service start` once more afterward.
:::

#### Step 2: Run Your First Search

Open OpenCode and ask a question that requires up-to-date information:

```
Check what's new in the latest Bun release
```

The first time, a form titled **Web Search** pops up with three options:

| Option | Result |
| --- | --- |
| Allow search via Exa, Firecrawl, ... | Uses `random` mode—picks an available provider at random and remembers this choice |
| Choose another provider | Lists the providers again so you can pin one, and remembers it |
| Disable web search | Remembers "search disabled"; the `websearch` tool is no longer offered |

The form lists only the providers that are currently available, sorted by name. Perplexity without a connected key does not appear in that list. If the form gets no response within 1 minute, it is treated as cancelled.

**You should see**: a line in the TUI like `◈ Web Search via Exa "Check what's new in the latest Bun..."`, followed by the AI's summary with links once the search completes.

#### Step 3: Read a Specific Webpage

When you already know which page to read, ask the AI to read it directly:

```
Read the content of this page for me: https://bun.sh/docs/installation
```

**You should see**: an `execute` row in the TUI; expanded, it contains a `fetch` call showing the request method and URL. The AI summarizes the page once it has read it.

::: tip 💡 Handy Ways to Use `fetch()`
- "Read this GitHub README for me" — let the AI get up to speed on a project quickly
- "Translate the key points of this document into English" — the AI reads it and translates it directly
- "Compare the contents of these two pages" — pass two URLs and the AI fetches both in one script with `Promise.all`, then compares them
:::

#### Step 4: Chain Search and Fetch Together

```text
I hit the error "TypeError: Cannot read properties of undefined".
Search for the latest solutions, and once you find the most relevant article, summarize the key points.
```

**You should see**: the AI searches first, picks out a relevant article, reads its content with `fetch()` inside a script, and then organizes the findings for you.

#### Step 5: Pin a Provider in Config

**Why**: if you don't want to see that form every time you switch machines or projects, pin the provider in `opencode.json`.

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
| `"provider": "tavily"` (or another provider ID) | Pins that provider and the form no longer appears; if it fails, OpenCode does not fail over to another provider |
| `"provider": "random"` | Picks a provider at random for each session and switches to another when rate-limited or on error |
| `"websearch": false` | Disables web search; the `websearch` tool is no longer sent to the model |
| Omitted | The form appears on the first search |

The config setting takes precedence over the choice remembered from the form. If you previously clicked Disable and want to turn search back on, simply set `provider`.

---

<AdInArticle />

## Parameter Reference

### `websearch`

| Parameter | Description |
| --- | --- |
| `query` | Search keywords (required). This is the only parameter in `v2.7.0` |

Each search result returned to the AI contains four fields: `url`, `title`, `published`, and `content`.

### Code Mode `fetch()`

There is no standalone `webfetch` tool in `v2.7.0`. Reading a web page means calling the global `fetch()` inside an `execute` script, with the same signature as the browser's Web `fetch`:

```js
// inside an execute script
const res = await fetch("https://bun.sh/docs/installation", {
  method: "GET",                                     // GET by default; POST/PUT/PATCH/DELETE etc. all work
  headers: { "Accept-Language": "zh-CN,zh;q=0.9" }, // custom request headers, e.g. User-Agent, Accept-Language
  redirect: "follow",                                // "follow" by default; "manual" returns the redirect response itself, "error" throws on redirect
  signal: AbortSignal.timeout(60_000),               // optional custom timeout; 30 seconds if omitted
})
if (!res.ok) return `HTTP ${res.status}`
const html = await res.text()                        // standard Response: .text() / .json() / .arrayBuffer()
return html.slice(0, 8000)
```

| Point | Details |
| --- | --- |
| Returns the raw `Response` | HTML is no longer converted to Markdown and there is no `format` parameter. For plain text, have the AI strip the HTML in the script, or connect an MCP server like Firecrawl / Context7 |
| Request bodies supported | `body` can be a string, `Uint8Array`, `ArrayBuffer`, `URLSearchParams`, or `Blob`, so you can call JSON APIs directly |
| Cancelling | `init.signal` accepts an `AbortSignal`; when `execute` itself is interrupted, in-flight GET/HEAD requests are cancelled too |
| `http://` and `https://` only | `file://` fails with `fetch cannot be used for filesystem access.`; `opencode:///api/...` goes to OpenCode's internal API (see [5.17 Built-in Tools](/en/5-advanced/17-tools)) |
| URLs with embedded credentials are rejected | `https://user:pass@example.com` fails with `fetch cannot be used with credentials in the URL.` |

::: tip 💡 Multilingual Sites May Return English
`fetch()` no longer sends a fixed `Accept-Language: en-US,en;q=0.9`; it uses the runtime's default request headers. If you need the content in another language, have the AI pass `Accept-Language` in `headers`, or ask it to read the page and translate it directly.
:::

### Default Limits

| Item | Value |
| --- | --- |
| websearch per-request timeout | 25 seconds |
| websearch provider response body limit | 256 KB |
| websearch first-time consent form wait time | 1 minute |
| Cooldown after rate limiting in `random` mode | Per `Retry-After`, otherwise 60 seconds |
| Cooldown after quota exhaustion or provider error in `random` mode | 15 minutes |
| Code Mode `fetch()` default timeout | 30 seconds (customizable via `signal`) |
| Code Mode `fetch()` maximum redirects | 20 (301/302/303/307/308, deny rules checked hop by hop) |
| Code Mode `fetch()` response body limit | No built-in cap (streamed; the script decides how much to read) |

---

## Permissions

**Allowed by default.** Every Agent's default rule is `{ "action": "*", "resource": "*", "effect": "allow" }`, so neither search nor fetch prompts for confirmation out of the box. The read-only `explore` subagent is also explicitly allowed to search and fetch; since `v2.7.0` it allows `execute` by default precisely so it can call `fetch()` in scripts.

**The two sides match on different resources.** `websearch` uses the query as its permission resource, while `fetch()` goes through the `webfetch` permission and uses the URL. To review before allowing, or to block certain sites:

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

Rules are matched top to bottom and the last match wins, so put exceptions after the broader rules.

A few details:

- **"Always allow" saves different scopes.** For `webfetch`, what gets saved is a site rule such as `https://opencode.ai/*`—approving one page does not open up every URL. For `websearch`, it saves `websearch: *`.
- **Redirects are checked hop by hop.** `fetch()` follows redirects itself, and every new address in the chain is checked against the deny rules again; when a redirect crosses to another origin, `Authorization`, `Cookie`, and other credential headers are stripped automatically.
- **URLs with embedded credentials are rejected outright.** URLs like `https://user:pass@example.com` fail validation.
- **Denying `webfetch` entirely removes `fetch()`.** Once the whole `webfetch` action is denied, the `execute` description changes to "HTTP `fetch` is denied by permission policy" and the model stops trying to fetch pages.
- **Custom agents need `execute` allowed.** `fetch()` runs inside the Code Mode sandbox, so an agent with `execute: deny` cannot fetch pages directly. To block the web but keep the sandbox, deny only `webfetch`.
- **Admins can disable providers individually.** The `websearch.use` policy takes a provider ID as its resource. Once every provider is denied, the `websearch` tool is no longer offered.

```jsonc
{
  "policies": [
    { "action": "websearch.use", "resource": "exa", "effect": "deny" }
  ]
}
```

For rule ordering and wildcard syntax, see [5.5 Permission Control](/en/5-advanced/05-permissions).

---

## Going Further: When `fetch()` Can't Read a Page

### Desktop Built-in Browser

`fetch()` sends a plain HTTP request and returns whatever comes back, as-is, without running the page's JavaScript. If a page requires login, is rendered by JavaScript, or you want the AI to actually click buttons, use the Desktop built-in browser. It carries your login sessions, and the AI uses the `browser` namespace to open tabs, take screenshots, and read the console and network requests. See [2.7 Desktop & Built-in Browser](/en/2-daily/07-desktop-app) for detailed usage.

| Scenario | What to Use |
| --- | --- |
| Reading a public documentation page | Code Mode `fetch()` |
| Checking the latest API usage | `websearch`, then `fetch()` to read the most relevant result |
| The page requires login | Desktop built-in browser |
| The page is rendered by JavaScript and `fetch()` gets an empty shell | Desktop built-in browser |

The `browser` namespace appears only after a Desktop session has attached to the browser. Add a deny rule for `browser` (resource `*`) and the entire browser toolset is taken away.

### MCP Search Servers

The built-in `websearch` does one thing: search. If you need more control—such as restricting domains and date ranges, searching images and video, looking up a specific library's docs, or getting clean Markdown instead of raw HTML—connect a search-oriented MCP server:

| Server | Best For | How to Connect |
| --- | --- | --- |
| Context7 | Up-to-date docs for libraries and frameworks | Remote, at `https://mcp.context7.com/mcp` |
| Exa MCP | Exa's full toolset, including `web_fetch_exa` and advanced search with filters | Remote, at `https://mcp.exa.ai/mcp` |
| Brave Search MCP | Web, news, image, and video search | Local, `npx -y @brave/brave-search-mcp-server` |

::: info 🤔 Good to Know First
MCP (Model Context Protocol) is a standard protocol for connecting external tools to AI assistants. In v2, all MCP servers live under `mcp.servers` in `opencode.json`. See [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics) to get started.
:::

Here is how to connect all three together:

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

Remote servers can also be added from the command line:

```bash
opencode mcp add context7 --url https://mcp.context7.com/mcp
```

Key points:

- **The field name changed.** In v2, the environment variable field for local servers is `environment`, not `env`; `{env:NAME}` is replaced with the environment variable's value.
- **Code Mode by default.** MCP tools are called through `execute` by default; to list them directly for the model, add `"codemode": false` to the server.
- **The permission action is `<server-name>_<tool-name>`.** For example, Brave's web search is `brave-search_brave_web_search`, with resource `*`.
- **Don't overdo it.** MCP tools take up model context, so only connect the ones you actually need.

---

## Checkpoint ✅

Try answering these questions:

- [ ] When is `websearch` available in `v2.7.0`, and do you still need to set `OPENCODE_ENABLE_EXA`?
- [ ] What parameters does `websearch` accept, and how do you use Code Mode `fetch()`?
- [ ] Is there still a standalone `webfetch` tool after `v2.7.0`? How do you get Markdown?
- [ ] How do you turn off web search?
- [ ] Why is Perplexity missing from the provider list?

<details>
<summary>Click to view answers</summary>

1. Whenever at least one search provider is available and web search hasn't been disabled. `OPENCODE_ENABLE_EXA` has been removed, so there is nothing to set.
2. `websearch` takes only `query`. Reading a page uses the standard `fetch(url, init)` inside an `execute` script; there are no `format`/`timeout` parameters, and timeouts go through `signal`.
3. No—it was removed in `v2.7.0`. `fetch()` returns the raw `Response`; for Markdown, have the AI extract it from the HTML, or connect an MCP server like Firecrawl / Context7.
4. Add `"websearch": false` to `opencode.json`.
5. It is the only provider that requires a key, and it is not listed until a key is connected.

</details>

---

## Common Pitfalls

### 1. `websearch` Isn't Working

| Symptom | Cause | Fix |
| --- | --- | --- |
| Set `OPENCODE_ENABLE_EXA=true`, yet the AI still doesn't search | That variable has been removed | Delete it. Supply the key via `/connect` or the provider's own environment variable |
| `websearch` is missing from the tool list | Not a single usable provider: all are denied by policy, or search has been turned off | Check the `websearch` config and the `websearch.use` policies |
| `No web search provider is configured. Connect a provider or set a search API key` | Not a single usable provider | Run `/connect` for one, or set the provider's environment variable before launching |
| `Web search is disabled. Set websearch.provider or choose a provider to enable it.` | Config has `"websearch": false`, or you clicked Disable earlier | Set `websearch.provider`, or remove the `false` |
| The Web Search form pops up | First search, no provider chosen yet | Allow, pick a provider, or disable |
| `Web search rate limited (HTTP 429)` | The provider is rate limiting you | Use `random` to switch automatically, or retry after the cooldown |
| `Web search authentication failed (HTTP 401)` | Wrong key | Run `/connect` again |
| `Unable to search the web for ...` | The request timed out, every provider failed, or the form was cancelled | Check the logs and try another provider |
| `No search results found. Please try a different query.` | Nothing found | Try different keywords |

### 2. URL Formatting

`fetch()` accepts only full addresses starting with `http://` or `https://`; omitting the scheme fails during URL parsing. `file://` fails with `fetch cannot be used for filesystem access.`

❌ Scheme omitted

```text
Read example.com/page for me
```

✅ Full URL

```text
Read https://example.com/page for me
```

Addresses with embedded credentials are rejected with `fetch cannot be used with credentials in the URL.`. The fragment after `#` is stripped before the request is sent.

### 3. `webfetch` Is Missing, or the AI Stopped Fetching Pages

`v2.7.0` removed the standalone `webfetch` tool; it no longer appears in the tool list with or without `full_codemode`. Reading pages now uses `fetch()` inside an `execute` script, the permission action is still `webfetch`, and your existing deny rules keep working.

If the AI still won't fetch pages, check in this order:

- **Custom agent with an explicit `execute: deny`**: without the sandbox there is no `fetch()`. Allow `execute` and deny only `webfetch` if you want to block the web.
- **`webfetch` denied entirely**: the `execute` description reads "HTTP `fetch` is denied by permission policy"—that is the intended behavior.
- **Built-in `explore` subagent**: it allows `execute` by default since `v2.7.0`, so no extra config is needed.

### 4. You Get a Wall of Raw HTML

`fetch()` no longer converts HTML to Markdown, and there is no 5 MB cap or content-type filtering (the old `webfetch` errors `Response too large` and `Unsupported fetched file content type` no longer exist). Whatever `res.text()` returns in the script is the raw HTML.

- **Only need the body text**: have the AI strip `<script>`, `<style>`, and tags in the script, or slice out just the `<main>` fragment before returning.
- **Want clean Markdown**: connect an MCP server like Firecrawl or Context7.
- **Binary files (PDFs, images)**: `fetch()` can download them (`arrayBuffer()`), but plain Code Mode has no filesystem access, so save to disk with `shell` + `curl`, then read with `read`. `read` hands PDFs up to 20 MiB directly to the model.

### 5. Blocked by Cloudflare

`fetch()` in `v2.7.0` no longer retries with a different User-Agent (the old `webfetch` Cloudflare fallback was removed along with the tool). When a 403 with the `cf-mitigated: challenge` header comes back, have the AI pass a regular browser `User-Agent` in `headers` and retry; if that still fails, try a similar site, or open the page in the Desktop built-in browser.

### 6. Timeouts

The default is 30 seconds; when it expires the request is cancelled and the script throws `TimeoutError: The operation was aborted due to timeout`. Have the AI pass `AbortSignal.timeout(milliseconds)` in `init.signal` to extend it.

### 7. Too Many Redirects

Fails with `Too many redirects (more than 20)`. Give the final address directly.

### 8. Poor Search Results

❌ Too vague

```text
Search for React
```

✅ More specific

```text
Search for React 19 useOptimistic hook usage and examples
```

The more specific the search terms, the better the results.

### 9. Exa Returns 403

Exa's official guidance: keyless access requires a direct IPv4 connection to `https://mcp.exa.ai/mcp`; going over IPv6 or a proxy returns 403, in which case you need to log in with OAuth or add your own API key. The built-in Exa provider calls exactly that endpoint.

### 10. Perplexity Is Missing from the Provider List

Most likely, no key is connected. Perplexity requires connecting a Perplexity key through `/connect` first, or setting `PERPLEXITY_API_KEY` before launch. Note that a key stored only under Perplexity Agent does not count.

---

## Lesson Summary

| Key Point | Details |
| --- | --- |
| How to enable | No environment variable flag needed. Supply the key via `/connect` or the provider's environment variable, and pick a provider on the first search |
| Providers | Six built in: `exa`, `firecrawl`, `parallel`, `perplexity`, `tavily`, `tinyfish`, plus `opencode` and `claude-agent`; only Perplexity requires a key |
| Configuration | `websearch.provider` set to `random` or a provider ID; `"websearch": false` to turn it off |
| Parameters | `websearch` takes only `query`; reading a page uses `fetch(url, init)` inside an `execute` script with no `format`, and timeouts go through `signal` |
| Limits | Search: 25 s per request, 256 KB response; Fetch: 30 s default, up to 20 redirects, no response body cap, no Markdown conversion |
| Permissions | Allowed by default; `websearch` matches on the query, `fetch()` goes through `webfetch` and matches on the URL; `websearch.use` disables providers |
| When fetching fails | Leave login sessions and JavaScript rendering to the Desktop built-in browser, and connect MCP servers for more search capability and clean Markdown |

In day-to-day use you don't need to memorize parameters—just ask normally. The AI decides on its own whether to search or fetch.

---

## Next Lesson Preview

> Up next: **[CLI Automation](/en/5-advanced/24-cli-automation)**.
>
> You'll learn:
> - Calling OpenCode from scripts, with no manual intervention
> - Starting a remote server so your team can share AI sessions
> - Embedding OpenCode into CI/CD pipelines

---

## Related Lessons

- [5.17 Built-in Tools](/en/5-advanced/17-tools) - Overview of all built-in tools, including Code Mode `fetch()` and the `opencode://` API
- [5.7a MCP Basics](/en/5-advanced/07a-mcp-basics) - Complete `mcp.servers` syntax
- [2.7 Desktop & Built-in Browser](/en/2-daily/07-desktop-app) - Shared login sessions and agents driving web pages
- [5.5 Permission Control](/en/5-advanced/05-permissions) - Rule ordering and matching
- [Network Config](/en/1-start/03-network) - Proxies and certificates
- [Configuration Reference](/en/appendix/config-ref) - Full configuration options

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.7.0` (tag `v2.7.0`, released 2026-12-29). Every line number can be verified directly with `git -C opencode show v2.7.0:<path>`.

| Feature | File Path | Lines |
| --- | --- | --- |
| `websearch` tool name, `NO_RESULTS`, rate-limit and auth error messages, and the hosted-search payment-required message | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L13-L21) | 13-21 |
| `websearch` tool description | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L23-L25) | 23-25 |
| `websearch` parameter schema and output (`query` only) | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L27-L38) | 27-38 |
| `websearch` pinned in the Code Mode catalog under `full_codemode` | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L51-L54) | 51-54 |
| `websearch` permission assertion (resource is the query string) | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L60-L66) | 60-66 |
| First-search consent form (three options) | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L76-L108) | 76-108 |
| Remembering the "disabled" and `random` choices | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L109-L114) · [`L138-L146`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L138-L146) | 109-114 / 138-146 |
| Secondary form for choosing another provider | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L115-L134) | 115-134 |
| Form's 1-minute timeout | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L149-L155) | 149-155 |
| Search result formatting and `NO_RESULTS` | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L158-L175) | 158-175 |
| Error messages: no provider, disabled, hosted search 402, 429, 401 | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L177-L202) | 177-202 |
| `websearch` availability check | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/websearch.ts#L176-L179) | 176-179 |
| `random` mode: provider selection and failover | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/websearch.ts#L145-L158) | 145-158 |
| How the default provider is resolved | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/websearch.ts#L160-L171) | 160-171 |
| Main query flow: a pinned provider never fails over, only `random` does | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/websearch.ts#L190-L223) | 190-223 |
| Cooldown durations: `Retry-After`, 60 seconds, 15 minutes | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/websearch.ts#L228-L246) | 228-246 |
| Saved selection and allowed value types | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/websearch.ts#L32-L34) | 32-34 |
| Provider list sorted by name | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/websearch.ts#L106-L110) | 106-110 |
| Clearing a session's remembered provider when it is moved or deleted | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/websearch.ts#L98-L105) | 98-105 |
| WebSearch schemas (`ID`, `Provider`, `Input`, `Result`, `Response`) | [`packages/schema/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/schema/src/websearch.ts#L7-L38) | 7-38 |
| `websearch` config: `provider` accepts `random` or a provider ID | [`packages/schema/src/config/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/schema/src/config/websearch.ts#L6-L16) | 6-16 |
| Config writes the search selection (config takes precedence) | [`packages/core/src/config/plugin/observers.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/plugin/observers.ts#L122-L131) | 122-131 |
| Session tool list assembly reads `websearch.available()` | [`packages/core/src/session/context.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/session/context.ts#L215-L245) | 215-245 |
| Registration manifest for the six built-in providers | [`packages/core/src/plugin/websearch/index.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/index.ts#L8-L15) | 8-15 |
| Provider registration, `requiresKey`, and the two credential methods (key, environment variable) | [`packages/core/src/plugin/websearch/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/provider.ts#L11-L70) | 11-70 |
| `isKey` check and `definePlugin` | [`packages/core/src/plugin/websearch/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/provider.ts#L72-L99) | 72-99 |
| Exa: endpoint, `EXA_API_KEY`, 8 results | [`packages/core/src/plugin/websearch/exa.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/exa.ts#L7-L32) | 7-32 |
| Firecrawl: endpoint, `FIRECRAWL_API_KEY`, 8 results | [`packages/core/src/plugin/websearch/firecrawl.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/firecrawl.ts#L8-L57) | 8-57 |
| Parallel: endpoint and `PARALLEL_API_KEY` | [`packages/core/src/plugin/websearch/parallel.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/parallel.ts#L8-L60) | 8-60 |
| Perplexity: endpoint, `PERPLEXITY_API_KEY`, `requiresKey: true`, `max_results: 8` | [`packages/core/src/plugin/websearch/perplexity.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/perplexity.ts#L9-L55) | 9-55 |
| Tavily: endpoint, `TAVILY_API_KEY`, keyless flag, 8 results | [`packages/core/src/plugin/websearch/tavily.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/tavily.ts#L9-L56) | 9-56 |
| TinyFish: endpoint, `TINYFISH_API_KEY`, keyless flag | [`packages/core/src/plugin/websearch/tinyfish.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/tinyfish.ts#L9-L59) | 9-59 |
| Search request: 256 KB response limit and text output schema | [`packages/core/src/plugin/websearch/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/mcp.ts#L9-L13) | 9-13 |
| Same file: 25-second timeout and the MCP `call` | [`packages/core/src/plugin/websearch/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/mcp.ts#L80-L118) | 80-118 |
| OpenCode Web Search provider (ID `opencode`): request and billing | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/provider/opencode.ts#L440-L484) | 440-484 |
| When OpenCode Web Search registers | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/provider/opencode.ts#L518-L524) | 518-524 |
| Claude Agent search provider (ID `claude-agent`) | [`packages/core/src/plugin/provider/claude-agent/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/provider/claude-agent/websearch.ts#L11-L36) | 11-36 |
| Code Mode `fetch()`: 30-second default timeout, `AbortSignal`, `file://` and credential rejection, `webfetch` permission assertion | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L18-L139) | 18-139 |
| Up to 20 redirects, hop-by-hop deny checks, credential headers stripped cross-origin | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L91-L152) / [`L373-L387`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L373-L387) | 91-152 / 373-387 |
| `fetch()` global registration (only GET/HEAD are re-issued on resume) and `display()` for the TUI | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L397-L421) | 397-421 |
| `opencode://` internal API fetch and the `opencode_api` permission assertion | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L250-L357) | 250-357 |
| `opencode://` allowlist routes and `matchedPattern()` | [`packages/core/src/codemode/api.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/api.ts#L32-L107) | 32-107 |
| `execute` description: offers `fetch` or reports it denied | [`packages/core/src/codemode/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/tool.ts#L285-L304) | 285-304 |
| Site rule saved by "Always allow" for web pages, `Permission.site()` | [`packages/core/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/permission.ts#L164-L168) | 164-168 |
| Media types supported by the `read` tool and the 20 MiB limit | [`packages/core/src/tool/read-filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/read-filesystem.ts#L12-L21) | 12-21 |
| Default Agent permissions (`*` allow plus `ask` for `.env`) | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/schema/src/agent.ts#L48-L61) | 48-61 |
| `explore` subagent allows `webfetch`, `websearch`, and `execute` | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/agent.ts#L77-L91) | 77-91 |
| Tool snapshot: fully denied tools are not sent to the model; `fetch` removed when `webfetch` is denied entirely | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool.ts#L637-L652) | 637-652 |
| Full Code Mode hides only `glob` and `grep` (`webfetch` is no longer a tool) | [`packages/core/src/tool/model-policy.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/model-policy.ts#L3-L21) | 3-21 |
| v1 `tools` and `permission` migrated into `permissions` rules | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/normalize.ts#L560-L575) / [`L589-L610`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/normalize.ts#L589-L610) | 560-575 / 589-610 |
| `websearch.use` policy removes providers by provider ID | [`packages/core/src/config/plugin/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/plugin/policy.ts#L76-L84) | 76-84 |
| Environment variable credentials: discovers which variable names are set | [`packages/core/src/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/integration.ts#L463) | 463 |
| Environment variable credentials: reads `process.env` in the server process | [`packages/core/src/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/integration.ts#L832) | 832 |
| Flag sources: `OPENCODE_FLAGS` and `experimental.<key>` | [`packages/core/src/flag/resolve.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/flag/resolve.ts#L14-L49) | 14-49 |
| Flag registry (no search-related entries) | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/schema/src/config/flag.ts#L10-L50) | 10-50 |
| TUI `execute` call summaries | [`packages/tui/src/util/tool-display.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/tui/src/util/tool-display.ts#L32-L60) | 32-60 |
| TUI `WebSearch` row and `execute` rendering | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/tui/src/routes/session/index.tsx#L3981-L4000) / [`L4145-L4180`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/tui/src/routes/session/index.tsx#L4145-L4180) | 3981-4000 / 4145-4180 |
| TUI permission dialog titles: `WebFetch <url>` and `OpenCode API <METHOD> <url>` | [`packages/tui/src/util/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/tui/src/util/permission.ts#L85-L92) / [`L131-L145`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/tui/src/util/permission.ts#L131-L145) | 85-92 / 131-145 |
| Built-in browser: `browser` namespace and tool list | [`packages/plugin-browser/README.md`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/plugin-browser/README.md#L18-L28) | 18-28 |
| Built-in browser: appears only once attached; deny rule takes effect | [`packages/plugin-browser/README.md`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/plugin-browser/README.md#L41-L47) | 41-47 |
| Built-in browser: desktop implementation lives in `packages/desktop` | [`packages/plugin-browser/README.md`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/plugin-browser/README.md#L57-L60) | 57-60 |
| `browser.*` tool registration (namespace, unified permission action `browser`) | [`packages/plugin-browser/src/tools.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/plugin-browser/src/tools.ts#L205-L225) | 205-225 |
| Local MCP server schema (`environment`, `codemode`) | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/schema/src/mcp.ts#L26-L43) | 26-43 |
| Remote MCP server schema (`url`, `headers`, `oauth`, `identity`) | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/schema/src/mcp.ts#L57-L76) | 57-76 |
| All MCP servers grouped under `mcp.servers` | [`packages/schema/src/config/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/schema/src/config/mcp.ts#L19-L22) | 19-22 |
| MCP tool permission action naming | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/mcp.ts#L25-L31) | 25-31 |
| `opencode mcp add`: `--url`, `--env`, `--header`, with the command after `--` | [`packages/cli/src/commands/handlers/mcp/add.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/cli/src/commands/handlers/mcp/add.ts#L10-L38) | 10-38 |
| Official docs: provider table, `/connect`, Claude Agent | [`websearch.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/websearch.mdx#L12-L45) | 12-45 |
| Official docs: Perplexity requires a key, Perplexity Agent keys are not accepted, billing follows the connected key | [`websearch.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/websearch.mdx#L49-L59) | 49-59 |
| Official docs: selection, rate limits, permissions, disabling | [`websearch.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/websearch.mdx#L61-L125) | 61-125 |
| Official docs: Execute and `fetch` | [`tools.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/tools.mdx#L227-L246) | 227-246 |
| Official docs: `browser` namespace and deny rule | [`tools.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/tools.mdx#L281-L299) | 281-299 |
| Official docs: permission actions and resources | [`permissions.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/permissions.mdx#L105-L127) | 105-127 |
| Official docs: default Agent policy | [`permissions.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/permissions.mdx#L216-L273) | 216-273 |
| Official docs: patterns saved by "Always allow" (site-level for web pages) | [`permissions.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/permissions.mdx#L292-L296) | 292-296 |
| Official docs: `websearch.use` policy | [`policies.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/policies.mdx#L257-L275) | 257-275 |
| Official docs: MCP `mcp.servers` | [`mcp-servers.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/mcp-servers.mdx#L29-L45) | 29-45 |
| Official docs: `environment` and `{env:NAME}` for local MCP servers | [`mcp-servers.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/mcp-servers.mdx#L118-L130) | 118-130 |
| Official docs: background service environment variables | [`network.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/network.mdx#L20-L32) | 20-32 |
| v1 historical reference: enabling search with `OPENCODE_ENABLE_EXA` | [`v1/content/tools.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/v1/content/tools.mdx#L255-L286) | 255-286 |
| Changelog: standalone `webfetch` tool removed | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.7.0/CHANGELOG.md) | v2.7.0 |

**Key Constants**:
- `NO_RESULTS = "No search results found. Please try a different query."`: the message returned to the AI when no results are found
- `MAX_RESPONSE_BYTES = 256 * 1024`: response body limit for search providers
- `QUOTA_COOLDOWN = 15 * 60_000`: cooldown after quota exhaustion or a provider error
- `TIMEOUT_MS = 30_000`, `MAX_REDIRECTS = 20`: default timeout and redirect cap for Code Mode `fetch()`

**Key Functions**:
- `WebSearch.available()`: returns `false` when there is no provider or the selection is `false`, and the `websearch` tool disappears from the tool list accordingly
- `randomProvider()`: picks a provider that is not in cooldown in `random` mode, preferring to stick with the same one within a session
- `failoverUntil()`: determines the cooldown duration after 429, 402, 432, and provider errors
- `WebSearchProvider.register()`: registers a provider. A provider with `requiresKey` joins the list only when a non-empty key is resolved, and is re-checked whenever credentials change
- `fetch()` (`packages/core/src/codemode/fetch.ts`): the Code Mode global; `opencode:` URLs go to `fetchOpencode()`, everything else passes the `webfetch` permission and then uses `globalThis.fetch` with manual redirect following
- `Permission.site(url)`: returns two rules, the site itself and `site/*`

</details>
