---
title: "网络搜索与获取：让 AI 获取最新信息"
subtitle: "网络搜索与获取"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.23"
duration: "22 分钟"
practice: "15 分钟"
level: "进阶"
description: "对照 OpenCode v2.7.0 源码讲解 websearch 与 Code Mode fetch()：OPENCODE_ENABLE_EXA 移除后怎么开启，六个搜索提供商和密钥怎么配，Perplexity 为何必须带 Key，参数 Schema、默认限制、webfetch 权限控制，以及搭配 Desktop 内置浏览器和 MCP 搜索服务器的方案。"
tags:
  - "网络搜索"
  - "网页获取"
  - "信息检索"
  - "实时数据"
prerequisite:
  - "1-start/01-intro"
---

# 网络搜索与获取：让 AI 获取最新信息

> 对齐 OpenCode `v2.7.0`：`OPENCODE_ENABLE_EXA` 和 `OPENCODE_EXPERIMENTAL` 这两个开关已经不存在，`websearch` 也不再是特定模型的专属。它现在启动就能用，第一次搜索时让你选提供商，参数只剩一个 `query`。内置提供商有 6 家，新增的 **Perplexity** 要先连上 Key 才会出现。
>
> **`v2.7.0` 破坏性变更**：独立的 `webfetch` 工具已经移除。读网页统一改在 Code Mode 的 `execute` 脚本里用 `fetch()`，签名和浏览器里的 Web `fetch` 一致，仍然受 `webfetch` 权限规则约束，你已有的白名单/黑名单不用改。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/23-web-search-notes.mini.webp"
     alt="网络搜索与获取学霸笔记"
     data-zoom-src="/images/5-advanced/23-web-search-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

::: info 🎯 本课目标
- 说出 `v2.7.0` 里 `websearch` 怎么开启、有哪些提供商、密钥怎么给
- 知道 Perplexity 为什么必须带 Key，以及它怎么计费
- 用配置固定搜索提供商，或者把搜索关掉
- 记住 `websearch` 的参数，以及 Code Mode `fetch()` 的用法与默认限制
- 用权限规则管住“能搜什么”“能抓哪些站”
- 知道抓不到的页面什么时候该换 Desktop 内置浏览器或 MCP 搜索服务器
:::

---

## 先看结论：v1 的写法在 v2.7.0 的去向

| v1 写法 | v2.7.0 状态 | 现在怎么做 |
| --- | --- | --- |
| `OPENCODE_ENABLE_EXA=true` | 不再读取 | 不用设。六个内置提供商插件启动时就注册好了，其中 Perplexity 要连上 Key 才会列出 |
| `OPENCODE_EXPERIMENTAL=true` | 不再读取 | 实验开关改成了 `OPENCODE_FLAGS` 和 `experimental.<key>`，注册表里没有搜索相关的项 |
| 用 OpenCode 托管模型，或者设了环境变量，才有 `websearch` | 变了 | 只要有一个可用的搜索提供商，就提供 `websearch` 工具 |
| 第一次用之前先配环境变量 | 变了 | 第一次搜索弹一个表单，选允许就行，选择会被记住 |
| `websearch` 的 `numResults`、`type`、`livecrawl`、`contextMaxCharacters` | 没有这些参数 | 只剩 `query`，结果数由各提供商内部决定 |
| `permission: { "websearch": "allow" }` | 仍然兼容 | 推荐用 v2 的 `permissions` 数组 |
| `tools: { "websearch": false }` | 自动迁移成一条 deny 规则 | 推荐直接写 `"websearch": false` |
| 独立 `webfetch` 工具（`url`/`format`/`timeout` 参数、5 MB 上限、最多 10 次重定向、自动转 Markdown） | `v2.7.0` 已移除 | 改在 `execute` 脚本里用 `fetch()`：标准 Web `fetch` 语义，默认 30 秒超时，最多 20 次重定向，没有响应体大小上限；`webfetch` 权限规则原样沿用 |
| `codesearch` | `v2.7.0` 没有这个工具 | 找代码用 `grep`、`glob`，查库的最新文档接 Context7 这类 MCP 服务器 |

---

## 你现在的困境

你大概遇到过这些情况：

- 问 AI 某个库的最新用法，它给的答案是半年前的
- 想让 AI 帮你读一篇英文文档，它说“我无法访问网页”
- 遇到一个报错，想让 AI 帮你搜一下解决方案，它只能靠“记忆”回答
- 照旧教程设了 `OPENCODE_ENABLE_EXA=true`，重启之后 AI 还是不搜
- 升级到 `v2.7.0` 后，在工具列表里找不到 `webfetch` 了，自定义 Agent 也不抓网页了

AI 模型的知识有截止日期。**网络搜索与获取**就是给 AI 装上“眼睛”，让它能看到最新的互联网信息。

---

## 什么时候用这一招

- 查最新的 API 文档或框架版本变化
- 让 AI 读取某个网页（GitHub README、技术博客、官方文档）
- 搜索某个报错信息的解决方案
- 调研一个不熟悉的技术方案

---

## 🎒 开始前的准备

- [x] 装好了 OpenCode `v2.7.0`，`opencode --version` 能看到版本号
- [x] 了解了 OpenCode 基本操作，没看过先读 [快速开始](/1-start/01-intro)
- [ ] 手头有一个搜索提供商的 API Key，或者打算先用免 Key 的 Exa（Perplexity 必须带 Key）
- [ ] 公司网络走代理的话，先按 [网络配置](/1-start/03-network) 配好

::: info 🤔 websearch 和 fetch 分别什么时候有
Code Mode 里的 `fetch()` 默认就有：只要权限规则没有把 `webfetch` 整个动作 `deny` 掉，`execute` 工具的说明里就会写「Use `fetch` for HTTP requests」；整体 `deny` 后，说明会改成「HTTP `fetch` is denied by permission policy」，模型就不会再试。

`websearch` 什么时候出现只看两个条件：至少有一个可用的搜索提供商，并且你没有把它关掉。和用哪家的模型没有关系，也不需要任何环境变量开关。
:::

---

## 核心思路

| 工具 | 做什么 | 类比 |
| --- | --- | --- |
| `websearch` | 搜索互联网，返回结果列表 | 像用 Google 搜索 |
| Code Mode `fetch()` | 在 `execute` 脚本里请求指定 URL，拿到标准 `Response` | 像在浏览器里打开一个页面 |

典型的使用流程：

```text
你：帮我查一下 React 19 有什么新特性

AI 的操作：
  1. websearch "React 19 new features"        → 拿到一堆搜索结果
  2. execute 脚本里 await fetch(某个结果的 URL) → 读取具体页面内容
  3. 整理后回复你
```

你不需要手动告诉 AI 用哪个工具。`websearch` 的描述和 `execute` 的说明里都写了适用场景，AI 会自己判断该搜索还是该获取。

---

## 开启 websearch

### v2.7.0 的搜索提供商

| 提供商 | ID | 环境变量 | 请求的端点 | 每次结果数 |
| --- | --- | --- | --- | --- |
| Exa | `exa` | `EXA_API_KEY`（可不填） | `https://mcp.exa.ai/mcp` | 8 |
| Firecrawl | `firecrawl` | `FIRECRAWL_API_KEY` | `https://mcp.firecrawl.dev/v2/mcp` | 8 |
| Parallel | `parallel` | `PARALLEL_API_KEY` | `https://search.parallel.ai/mcp` | 源码未指定，由服务端决定 |
| Perplexity | `perplexity` | `PERPLEXITY_API_KEY`（**必填**） | `https://api.perplexity.ai/search` | 8 |
| Tavily | `tavily` | `TAVILY_API_KEY` | `https://api.tavily.com/search` | 8 |
| TinyFish | `tinyfish` | `TINYFISH_API_KEY`（可不填） | `https://agent.tinyfish.ai/mcp` | 源码未指定，由服务端决定 |

六个内置插件都在 `packages/core/src/plugin/websearch/index.ts` 里登记，按 Exa、Firecrawl、Parallel、Perplexity、Tavily、TinyFish 的顺序注册。

Exa 和 TinyFish 不填 Key 也能用，但受各家免 Key 访问的限制。Tavily 没有 Key 时会自动带上 keyless 标记。想要稳定的额度，就填自己的 Key。

::: info 🤔 Perplexity：唯一必须带 Key 的一家
六家里只有 Perplexity 在注册时声明了 `requiresKey: true`。带来三个直接后果：

- **没 Key 就看不见。** 没连上 Key 时，它压根不进提供商列表。所以第一次搜索的授权表单里不会出现它，`random` 模式也不会抽到它。
- **连上才出现，断开就撤下。** 用 `/connect` 连上 Key（或启动前设了 `PERPLEXITY_API_KEY`）之后它才被登记。之后你切换或断开这个凭据，OpenCode 会重新检查，没有可用 Key 就把它从列表里撤掉。
- **计费认 Key。** 每次成功的搜索都计费到你连接的那个 Key 上。开着 `random` 时，只要连了 Key，Perplexity 就可能被随机选中，账单也随之产生。不想产生这笔费用，就在配置里固定用别家。

还有一个坑：**只保存在 Perplexity Agent 下的 Key 不用于搜索。** [Perplexity Search API](https://docs.perplexity.ai/docs/search/quickstart) 需要的是它自己的 API Key，去 Perplexity 官方申请，再通过 `/connect` 选 Perplexity（不是 Perplexity Agent）连上。

Perplexity 走的是普通的 HTTP 接口，不经过 MCP。请求里固定带 `max_results: 8`，并附带 `X-Pplx-Integration: opencode/<版本号>` 请求头。
:::

另外还有两个按条件出现的提供商：

| 提供商 | ID | 什么时候出现 |
| --- | --- | --- |
| OpenCode Web Search | `opencode` | 连上了 OpenCode Console，并且 Console 下发的远程配置把搜索提供商设为 `opencode` |
| Claude Agent | `claude-agent` | 连接了 Claude Agent。搜索走 Claude Code 的 WebSearch，计入 Claude 套餐，不需要搜索 API Key |

这两个想用就在配置里显式选。官方文档也写明，Claude Agent 不会被自动选为默认，需要在 `opencode.jsonc` 里指定。Claude Agent 的接入方式见 [连接 Claude](/1-start/04e-claude)。

### 跟我做

#### 第 1 步：给提供商配密钥

两种方式任选。

**方式一：在 TUI 里连接。** 输入 `/connect`，选提供商，填 Key。

**方式二：启动前设环境变量。**

```bash
# 只对这次启动生效
TAVILY_API_KEY=your-key opencode
```

::: tip 💡 用后台服务的话
v2 是“客户端加后台服务”的结构，搜索请求由后台服务发出。终端里 `export` 的变量只对从该终端启动的进程生效。想让后台服务也拿到，写进它的环境配置：

```bash
opencode service set env TAVILY_API_KEY your-key
opencode service start
```

改完环境变量，正在运行的服务会停掉，所以要再 `service start` 一次。
:::

#### 第 2 步：第一次搜索

打开 OpenCode，直接问一个需要最新信息的问题：

```
帮我查一下 Bun 最新版本有什么新特性
```

第一次会弹出标题为 **Web Search** 的表单，三个选项：

| 选项 | 结果 |
| --- | --- |
| Allow search via Exa, Firecrawl, ... | 用 `random` 模式，随机挑一个可用提供商，并记住这个选择 |
| Choose another provider | 再列一遍提供商让你指定一个，并记住 |
| Disable web search | 记住“关闭搜索”，`websearch` 工具不再提供 |

表单里列出的只有当前可用的提供商，按名称排序。没连 Key 的 Perplexity 不会出现在这个名单里。表单 1 分钟没有回应，会按取消处理。

**你应该看到**：TUI 里出现一行类似 `◈ Web Search via Exa "Bun 最新版本..."` 的记录，完成后 AI 给出带链接的总结。

#### 第 3 步：读指定网页

已经知道要看哪个页面，就直接让 AI 去读：

```
帮我读一下这个页面的内容：https://bun.sh/docs/installation
```

**你应该看到**：TUI 里出现一行 `execute` 记录，展开后里面有一条 `fetch` 调用，显示请求方法和 URL；AI 读完给你总结。

::: tip 💡 `fetch()` 的几种玩法
- “帮我读一下这个 GitHub README”，让 AI 快速了解一个项目
- “帮我翻译这篇英文文档的要点”，AI 读取后直接翻译
- “帮我对比这两个页面的内容”，给两个 URL，AI 在一个脚本里用 `Promise.all` 并发抓取后对比
:::

#### 第 4 步：组合使用

```text
我遇到了 "TypeError: Cannot read properties of undefined" 这个错误，
帮我搜一下最新的解决方案，找到最相关的文章后帮我总结要点
```

**你应该看到**：AI 先搜索，挑出相关文章，再在脚本里用 `fetch()` 读取具体内容，最后给你整理。

#### 第 5 步：在配置里固定提供商

**为什么**：不想每次换机器、换项目都看到那个表单，就在 `opencode.json` 里写死。

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "websearch": {
    "provider": "tavily"
  }
}
```

四种写法：

| 写法 | 效果 |
| --- | --- |
| `"provider": "tavily"`（或别的提供商 ID） | 固定用这一家，不再弹表单；它失败了不会切到别家 |
| `"provider": "random"` | 每个会话随机挑一家，限流或出错时换另一家 |
| `"websearch": false` | 关闭搜索，`websearch` 工具不再发给模型 |
| 不写 | 第一次搜索时弹表单 |

配置里的选择优先于表单记住的选择。之前点过 Disable，想重新打开，写上 `provider` 就行。

---

<AdInArticle />

## 参数速查

### websearch

| 参数 | 说明 |
| --- | --- |
| `query` | 搜索关键词，必填。`v2.7.0` 只有这一个参数 |

返回给 AI 的每条结果包含 `url`、`title`、`published`、`content` 四个字段。

### Code Mode `fetch()`

`v2.7.0` 起没有独立的 `webfetch` 工具了。读网页是在 `execute` 脚本里调用全局 `fetch()`，签名和浏览器里的 Web `fetch` 一致：

```js
// 在 execute 脚本里
const res = await fetch("https://bun.sh/docs/installation", {
  method: "GET",                                     // 默认 GET；POST/PUT/PATCH/DELETE 等都可以
  headers: { "Accept-Language": "zh-CN,zh;q=0.9" }, // 自定义请求头，例如 User-Agent、Accept-Language
  redirect: "follow",                                // 默认 follow；"manual" 返回跳转响应本身，"error" 遇跳转直接报错
  signal: AbortSignal.timeout(60_000),               // 可选，自定义超时；不传默认 30 秒
})
if (!res.ok) return `HTTP ${res.status}`
const html = await res.text()                        // 标准 Response：.text() / .json() / .arrayBuffer()
return html.slice(0, 8000)
```

| 要点 | 说明 |
| --- | --- |
| 返回原始 `Response` | 不再自动把 HTML 转成 Markdown，也没有 `format` 参数。要纯文本就让 AI 在脚本里自己从 HTML 提取，或者接 Firecrawl / Context7 这类 MCP 服务器 |
| 支持请求体 | `body` 可以是字符串、`Uint8Array`、`ArrayBuffer`、`URLSearchParams` 或 `Blob`，可以直接调 JSON 接口 |
| 取消请求 | `init.signal` 接受 `AbortSignal`；`execute` 本身被中断时，进行中的 GET/HEAD 请求也会一并取消 |
| 只认 `http://` 和 `https://` | `file://` 报 `fetch cannot be used for filesystem access.`；`opencode:///api/...` 走 OpenCode 内部 API（见 [5.17 内置工具](/5-advanced/17-tools)） |
| 带账号密码的地址直接拒绝 | `https://user:pass@example.com` 报 `fetch cannot be used with credentials in the URL.` |

::: tip 💡 多语言站点可能返回英文版
`fetch()` 不再固定发送 `Accept-Language: en-US,en;q=0.9`，用的是运行时的默认请求头。需要中文内容时，让 AI 在 `headers` 里传 `Accept-Language`，或者读完直接翻译。
:::

### 默认限制

| 项目 | 数值 |
| --- | --- |
| websearch 单次请求超时 | 25 秒 |
| websearch 提供商响应体上限 | 256 KB |
| websearch 首次授权表单的等待时间 | 1 分钟 |
| random 模式下被限流后的冷却 | 按 `Retry-After`，没有就 60 秒 |
| random 模式下额度用完或提供商报错后的冷却 | 15 分钟 |
| Code Mode `fetch()` 默认超时 | 30 秒（传 `signal` 可自定义） |
| Code Mode `fetch()` 最多重定向 | 20 次（301/302/303/307/308，逐跳检查 deny 规则） |
| Code Mode `fetch()` 响应体上限 | 无内置上限（流式返回，由脚本决定读多少） |

---

## 权限控制

**默认放行。** 每个 Agent 的默认规则是 `{ "action": "*", "resource": "*", "effect": "allow" }`，所以默认情况下搜索和抓取都不弹确认。只读的 `explore` 子代理也被明确允许搜索和抓取；`v2.7.0` 起它默认放行 `execute`，就是为了能在脚本里调 `fetch()`。

**两边的资源不一样。** `websearch` 的权限资源是搜索词，`fetch()` 走 `webfetch` 权限，资源是 URL。想先看一眼再放行，或者禁掉某些站点：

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

规则从上往下匹配，后匹配的赢，所以例外写在宽规则后面。

几个细节：

- **“总是允许”保存的范围不同。** `webfetch` 保存的是站点规则，比如 `https://opencode.ai/*`，批准一个页面不等于放开所有网址。`websearch` 保存的是 `websearch: *`。
- **重定向逐跳检查。** `fetch()` 自己跟着跳转，每一跳的新地址都会再过一遍 deny 规则；跳到另一个域名时，`Authorization`、`Cookie` 等鉴权头会被自动剥掉。
- **带账号密码的地址直接拒绝。** `https://user:pass@example.com` 这类 URL 过不了校验。
- **整体 deny 会直接摘掉 `fetch()`。** 权限把 `webfetch` 整个动作 `deny` 掉后，`execute` 的说明会改成「HTTP `fetch` is denied by permission policy」，模型不会再尝试抓网页。
- **自定义 Agent 要放开 `execute`。** `fetch()` 跑在 Code Mode 沙箱里，`execute: deny` 的 Agent 没法直接抓网页。想禁网页但保留沙箱，只 deny `webfetch` 就行。
- **管理员按提供商禁用。** 策略里的 `websearch.use` 以提供商 ID 为资源。全部禁掉之后，`websearch` 工具不再提供。

```jsonc
{
  "policies": [
    { "action": "websearch.use", "resource": "exa", "effect": "deny" }
  ]
}
```

规则的顺序和通配符写法见 [5.5 权限管控](/5-advanced/05-permissions)。

---

## 进阶：抓不到的时候换工具

### Desktop 内置浏览器

`fetch()` 发的是一个普通的 HTTP 请求，拿到什么就是什么，不执行页面里的 JavaScript。页面要登录、靠 JavaScript 渲染，或者你想让 AI 真的去点按钮，就用 Desktop 的内置浏览器。它带你的登录态，AI 通过 `browser` 命名空间开标签页、截图、读 Console 和网络请求。详细用法见 [2.7 Desktop 与内置浏览器](/2-daily/07-desktop-app)。

| 场景 | 用什么 |
| --- | --- |
| 读一篇公开文档 | Code Mode `fetch()` |
| 查最新的 API 用法 | `websearch`，再用 `fetch()` 读最相关的结果 |
| 页面需要登录 | Desktop 内置浏览器 |
| 页面靠 JavaScript 渲染，`fetch()` 拿到的是空壳 | Desktop 内置浏览器 |

`browser` 命名空间只在 Desktop 会话连上浏览器之后才出现。给它加一条 `browser` 的 deny 规则（资源 `*`），整套浏览器工具就都收走了。

### MCP 搜索服务器

内置的 `websearch` 只做一件事：搜。想要更多控制，比如限定域名和日期范围、搜图片和视频、专门查某个库的文档，或者要干净的 Markdown 而不是原始 HTML，可以接搜索类的 MCP 服务器：

| 服务器 | 适合 | 接法 |
| --- | --- | --- |
| Context7 | 查库和框架的最新文档 | 远程，地址 `https://mcp.context7.com/mcp` |
| Exa MCP | Exa 的完整工具，包括 `web_fetch_exa` 和带过滤条件的高级搜索 | 远程，地址 `https://mcp.exa.ai/mcp` |
| Brave Search MCP | 网页、新闻、图片、视频搜索 | 本地，`npx -y @brave/brave-search-mcp-server` |

::: info 🤔 这需要先知道
MCP（Model Context Protocol）是给 AI 助手接外部工具的标准协议。v2 把 MCP 服务器统一放在 `opencode.json` 的 `mcp.servers` 下面。入门看 [5.7a MCP 基础](/5-advanced/07a-mcp-basics)。
:::

三个一起接上的写法：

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

远程服务器也可以用命令行加：

```bash
opencode mcp add context7 --url https://mcp.context7.com/mcp
```

几个要点：

- **字段名变了。** 本地服务器的环境变量字段在 v2 叫 `environment`，不叫 `env`；`{env:NAME}` 会替换成环境变量的值。
- **默认走 Code Mode。** MCP 工具默认通过 `execute` 调用，想直接列给模型，给服务器加 `"codemode": false`。
- **权限动作是 `<服务器名>_<工具名>`。** 比如 Brave 的网页搜索是 `brave-search_brave_web_search`，资源是 `*`。
- **别贪多。** MCP 工具会占模型上下文，只接真用得上的。

---

## 检查点 ✅

试着回答这几个问题：

- [ ] `v2.7.0` 里 `websearch` 什么时候可用，还需要设 `OPENCODE_ENABLE_EXA` 吗？
- [ ] `websearch` 有哪些参数？Code Mode `fetch()` 怎么用？
- [ ] `v2.7.0` 之后还有独立的 `webfetch` 工具吗？想拿 Markdown 怎么办？
- [ ] 怎么关掉网络搜索？
- [ ] Perplexity 为什么不出现在提供商列表里？

<details>
<summary>点击查看答案</summary>

1. 至少有一个可用的搜索提供商，并且没有关掉搜索。`OPENCODE_ENABLE_EXA` 已经移除，不用再设。
2. `websearch` 只有 `query`；读网页在 `execute` 脚本里用标准 `fetch(url, init)`，没有 `format`/`timeout` 参数，超时靠 `signal`。
3. 没有了，`v2.7.0` 已移除独立工具。`fetch()` 返回原始 `Response`，要 Markdown 让 AI 自己从 HTML 提取，或者接 Firecrawl / Context7 这类 MCP 服务器。
4. 在 `opencode.json` 里写 `"websearch": false`。
5. 它是唯一必须带 Key 的提供商，没连上 Key 就不会被列出。

</details>

---

## 踩坑提醒

### 1. websearch 用不了

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 设了 `OPENCODE_ENABLE_EXA=true`，AI 还是不搜 | 这个变量已经移除 | 删掉。用 `/connect` 或提供商自己的环境变量给 Key |
| 工具列表里没有 `websearch` | 一个可用提供商都没有：全被策略禁用，或者搜索被关了 | 检查 `websearch` 配置和 `websearch.use` 策略 |
| `No web search provider is configured. Connect a provider or set a search API key` | 一个可用提供商都没有 | `/connect` 连一家，或启动前设提供商的环境变量 |
| `Web search is disabled. Set websearch.provider or choose a provider to enable it.` | 配置里写了 `"websearch": false`，或之前点过 Disable | 写上 `websearch.provider`，或删掉 `false` |
| 弹出 Web Search 表单 | 第一次搜索，还没选提供商 | 选允许、指定一家，或关闭 |
| `Web search rate limited (HTTP 429)` | 提供商限流 | 用 `random` 让它自动换一家，或等冷却后重试 |
| `Web search authentication failed (HTTP 401)` | Key 不对 | 重新 `/connect` |
| `Unable to search the web for ...` | 请求超时、全部提供商失败，或表单被取消 | 看日志，换一家提供商再试 |
| `No search results found. Please try a different query.` | 没搜到 | 换关键词 |

### 2. URL 格式

`fetch()` 只认 `http://` 或 `https://` 开头的完整地址，省略协议头会在解析 URL 时直接失败。`file://` 开头的报 `fetch cannot be used for filesystem access.`。

❌ 省略协议头

```text
帮我读一下 example.com/page
```

✅ 给完整 URL

```text
帮我读一下 https://example.com/page
```

地址里带账号密码会被拒绝，报 `fetch cannot be used with credentials in the URL.`。`#` 后面的片段会被去掉再请求。

### 3. 找不到 `webfetch` 工具，或者 AI 不抓网页了

`v2.7.0` 已经移除独立的 `webfetch` 工具，不管开不开 `full_codemode` 都不会再出现在工具列表里。读网页改在 `execute` 脚本里用 `fetch()`，权限规则还是 `webfetch`，你原来的 deny 规则照样管用。

如果 AI 仍然不抓网页，按顺序检查：

- **自定义 Agent 显式 `execute: deny`**：沙箱没了，`fetch()` 也就没了。放开 `execute`，想禁网页只 deny `webfetch`。
- **`webfetch` 被整体 deny**：`execute` 的说明会写「HTTP `fetch` is denied by permission policy」，这是预期行为。
- **内置 `explore` 子代理**：`v2.7.0` 起默认放行 `execute`，不需要额外配置。

### 4. 拿到一堆原始 HTML

`fetch()` 不再把 HTML 转成 Markdown，也没有 5 MB 上限和内容类型过滤（旧 `webfetch` 的 `Response too large`、`Unsupported fetched file content type` 报错都不存在了）。脚本里 `res.text()` 拿到的就是原始 HTML。

- **只要正文**：让 AI 在脚本里去掉 `<script>`、`<style>` 和标签，或者只截取 `<main>` 片段再返回。
- **要干净的 Markdown**：接 Firecrawl、Context7 这类 MCP 服务器。
- **二进制文件（PDF、图片）**：`fetch()` 能下载（`arrayBuffer()`），但普通 Code Mode 没有文件系统访问，落盘要走 `shell` 的 `curl`，再用 `read` 读。`read` 能把 20 MiB 以内的 PDF 直接交给模型。

### 5. 被 Cloudflare 拦截

`v2.7.0` 的 `fetch()` 不再自动换 User-Agent 重试（旧 `webfetch` 的 Cloudflare 回退已随工具一起移除）。被 403 且响应头带 `cf-mitigated: challenge` 拦下时，让 AI 在 `headers` 里传一个普通的浏览器 `User-Agent` 再试；还不行就换一个同类网站，或者改用 Desktop 内置浏览器打开。

### 6. 超时

默认 30 秒，到点请求被取消，脚本抛出 `TimeoutError: The operation was aborted due to timeout`。让 AI 在 `init.signal` 里传 `AbortSignal.timeout(毫秒)` 放宽。

### 7. 重定向太多

报 `Too many redirects (more than 20)`。直接给最终地址。

### 8. 搜索结果不理想

❌ 太模糊

```text
帮我搜一下 React
```

✅ 具体一点

```text
帮我搜一下 React 19 useOptimistic hook 的用法和示例
```

搜索关键词越具体，结果越好。

### 9. Exa 返回 403

Exa 官方的说明是：免 Key 访问要求用 IPv4 直连 `https://mcp.exa.ai/mcp`，走 IPv6 或代理会得到 403，这时需要登录 OAuth 或者加自己的 API Key。内置的 Exa 提供商调用的就是这个端点。

### 10. 提供商列表里没有 Perplexity

多半是没连 Key。Perplexity 要求先通过 `/connect` 连上 Perplexity 的 Key，或启动前设好 `PERPLEXITY_API_KEY`。注意只保存在 Perplexity Agent 下的 Key 不算数。

---

## 本课小结

| 要点 | 内容 |
| --- | --- |
| 开启方式 | 不需要环境变量开关。用 `/connect` 或提供商的环境变量给 Key，第一次搜索时选提供商 |
| 提供商 | `exa`、`firecrawl`、`parallel`、`perplexity`、`tavily`、`tinyfish` 六家内置，另有 `opencode` 和 `claude-agent`；只有 Perplexity 必须带 Key |
| 配置 | `websearch.provider` 选 `random` 或提供商 ID，`"websearch": false` 关闭 |
| 参数 | `websearch` 只有 `query`；读网页在 `execute` 脚本里用 `fetch(url, init)`，没有 `format`，超时靠 `signal` |
| 限制 | 搜索单次 25 秒、响应 256 KB；抓取默认 30 秒、最多 20 次重定向、没有响应体上限、不转 Markdown |
| 权限 | 默认放行；`websearch` 的资源是搜索词，`fetch()` 走 `webfetch` 权限、资源是 URL；`websearch.use` 按提供商禁用 |
| 抓不到时 | 登录态和 JavaScript 渲染交给 Desktop 内置浏览器，更多搜索能力和干净 Markdown 接 MCP 服务器 |

日常使用不用记参数，正常提问就行。AI 会自己判断该搜索还是该获取。

---

## 下一课预告

> 下一课我们学习 **[CLI 自动化](/5-advanced/24-cli-automation)**。
>
> 你会学到：
> - 在脚本里调用 OpenCode，无需人工干预
> - 启动远程服务器，让团队共享 AI 会话
> - 把 OpenCode 嵌入 CI/CD 流水线

---

## 相关课程

- [5.17 内置工具](/5-advanced/17-tools) - 所有内置工具一览，含 Code Mode `fetch()` 与 `opencode://` API
- [5.7a MCP 基础](/5-advanced/07a-mcp-basics) - `mcp.servers` 的完整写法
- [2.7 Desktop 与内置浏览器](/2-daily/07-desktop-app) - 登录态共享和 Agent 操控网页
- [5.5 权限管控](/5-advanced/05-permissions) - 权限规则的顺序和匹配
- [网络配置](/1-start/03-network) - 代理和证书
- [配置参考](/appendix/config-ref) - 完整配置选项

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>
> 基准版本：OpenCode `v2.7.0`（tag `v2.7.0`，发布于 2026-12-29）。所有行号都可以用 `git -C opencode show v2.7.0:<路径>` 逐行核对。

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `websearch` 工具名、`NO_RESULTS`、限流与鉴权错误文案、托管搜索欠费文案 | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L13-L21) | 13-21 |
| `websearch` 工具描述 | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L23-L25) | 23-25 |
| `websearch` 参数 Schema 与输出（只有 `query`） | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L27-L38) | 27-38 |
| `full_codemode` 下 `websearch` 固定在 Code Mode 目录 | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L51-L54) | 51-54 |
| `websearch` 的权限断言（资源是搜索词） | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L60-L66) | 60-66 |
| 首次搜索的授权表单（三个选项） | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L76-L108) | 76-108 |
| 记住“关闭”与 `random` 选择 | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L109-L114) · [`L138-L146`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L138-L146) | 109-114 / 138-146 |
| 选择另一家提供商的二级表单 | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L115-L134) | 115-134 |
| 表单 1 分钟超时 | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L149-L155) | 149-155 |
| 搜索结果的格式化和 `NO_RESULTS` | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L158-L175) | 158-175 |
| 错误文案：无提供商、已禁用、托管搜索 402、429、401 | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/websearch.ts#L177-L202) | 177-202 |
| `websearch` 的可用性判断 | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/websearch.ts#L176-L179) | 176-179 |
| `random` 模式：选提供商和故障转移 | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/websearch.ts#L145-L158) | 145-158 |
| 默认提供商怎么取 | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/websearch.ts#L160-L171) | 160-171 |
| 查询主流程：固定提供商不切换，`random` 才切换 | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/websearch.ts#L190-L223) | 190-223 |
| 冷却时间：`Retry-After`、60 秒、15 分钟 | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/websearch.ts#L228-L246) | 228-246 |
| 记住的选择和取值类型 | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/websearch.ts#L32-L34) | 32-34 |
| 提供商列表按名称排序 | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/websearch.ts#L106-L110) | 106-110 |
| 会话移动或删除时清掉它记住的提供商 | [`packages/core/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/websearch.ts#L98-L105) | 98-105 |
| WebSearch Schema（`ID`、`Provider`、`Input`、`Result`、`Response`） | [`packages/schema/src/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/schema/src/websearch.ts#L7-L38) | 7-38 |
| `websearch` 配置：`provider` 取 `random` 或提供商 ID | [`packages/schema/src/config/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/schema/src/config/websearch.ts#L6-L16) | 6-16 |
| 配置写入搜索选择（配置优先） | [`packages/core/src/config/plugin/observers.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/plugin/observers.ts#L122-L131) | 122-131 |
| 会话组装工具列表时读取 `websearch.available()` | [`packages/core/src/session/context.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/session/context.ts#L215-L245) | 215-245 |
| 六个内置提供商的注册清单 | [`packages/core/src/plugin/websearch/index.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/index.ts#L8-L15) | 8-15 |
| 提供商注册、`requiresKey` 和两种凭据方式（Key、环境变量） | [`packages/core/src/plugin/websearch/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/provider.ts#L11-L70) | 11-70 |
| `isKey` 判定与 `definePlugin` | [`packages/core/src/plugin/websearch/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/provider.ts#L72-L99) | 72-99 |
| Exa：端点、`EXA_API_KEY`、8 条结果 | [`packages/core/src/plugin/websearch/exa.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/exa.ts#L7-L32) | 7-32 |
| Firecrawl：端点、`FIRECRAWL_API_KEY`、8 条结果 | [`packages/core/src/plugin/websearch/firecrawl.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/firecrawl.ts#L8-L57) | 8-57 |
| Parallel：端点和 `PARALLEL_API_KEY` | [`packages/core/src/plugin/websearch/parallel.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/parallel.ts#L8-L60) | 8-60 |
| Perplexity：端点、`PERPLEXITY_API_KEY`、`requiresKey: true`、`max_results: 8` | [`packages/core/src/plugin/websearch/perplexity.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/perplexity.ts#L9-L55) | 9-55 |
| Tavily：端点、`TAVILY_API_KEY`、keyless 标记、8 条结果 | [`packages/core/src/plugin/websearch/tavily.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/tavily.ts#L9-L56) | 9-56 |
| TinyFish：端点、`TINYFISH_API_KEY`、keyless 标记 | [`packages/core/src/plugin/websearch/tinyfish.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/tinyfish.ts#L9-L59) | 9-59 |
| 搜索请求：256 KB 响应上限和文本输出的 Schema | [`packages/core/src/plugin/websearch/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/mcp.ts#L9-L13) | 9-13 |
| 同上：25 秒超时和 MCP 的 `call` | [`packages/core/src/plugin/websearch/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/websearch/mcp.ts#L80-L118) | 80-118 |
| OpenCode Web Search 提供商（ID `opencode`）的请求与计费 | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/provider/opencode.ts#L440-L484) | 440-484 |
| OpenCode Web Search 什么时候注册 | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/provider/opencode.ts#L518-L524) | 518-524 |
| Claude Agent 搜索提供商（ID `claude-agent`） | [`packages/core/src/plugin/provider/claude-agent/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/provider/claude-agent/websearch.ts#L11-L36) | 11-36 |
| Code Mode `fetch()`：30 秒默认超时、`AbortSignal`、`file://` 与凭据拒绝、`webfetch` 权限断言 | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L18-L139) | 18-139 |
| 最多 20 次重定向、逐跳 deny 检查、跨域跳转剥离鉴权头 | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L91-L152) / [`L373-L387`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L373-L387) | 91-152 / 373-387 |
| `fetch()` 全局注册（仅 GET/HEAD 可中断重发）与 TUI 展示用 `display()` | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L397-L421) | 397-421 |
| `opencode://` 内部 API 抓取与 `opencode_api` 权限断言 | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L250-L357) | 250-357 |
| `opencode://` 白名单路由与 `matchedPattern()` | [`packages/core/src/codemode/api.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/api.ts#L32-L107) | 32-107 |
| `execute` 说明：提供 `fetch` 或提示被 deny | [`packages/core/src/codemode/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/tool.ts#L285-L304) | 285-304 |
| “总是允许”给网页保存的站点规则 `Permission.site()` | [`packages/core/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/permission.ts#L164-L168) | 164-168 |
| `read` 工具支持的媒体类型和 20 MiB 上限 | [`packages/core/src/tool/read-filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/read-filesystem.ts#L12-L21) | 12-21 |
| Agent 默认权限（`*` allow 加 `.env` 的 ask） | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/schema/src/agent.ts#L48-L61) | 48-61 |
| `explore` 子代理允许 `webfetch`、`websearch` 与 `execute` | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/agent.ts#L77-L91) | 77-91 |
| 工具快照：整项被 deny 的工具不发给模型；`webfetch` 整体 deny 时摘掉 `fetch` | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool.ts#L637-L652) | 637-652 |
| 完整 Code Mode 只隐藏 `glob`、`grep`（`webfetch` 已不再是工具） | [`packages/core/src/tool/model-policy.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/model-policy.ts#L3-L21) | 3-21 |
| v1 的 `tools` 和 `permission` 迁移成 `permissions` 规则 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/normalize.ts#L560-L575) / [`L589-L610`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/normalize.ts#L589-L610) | 560-575 / 589-610 |
| 策略 `websearch.use` 按提供商 ID 移除提供商 | [`packages/core/src/config/plugin/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/plugin/policy.ts#L76-L84) | 76-84 |
| 环境变量凭据：发现已设置的变量名 | [`packages/core/src/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/integration.ts#L463) | 463 |
| 环境变量凭据：在服务进程里读取 `process.env` | [`packages/core/src/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/integration.ts#L832) | 832 |
| Flag 来源：`OPENCODE_FLAGS` 和 `experimental.<key>` | [`packages/core/src/flag/resolve.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/flag/resolve.ts#L14-L49) | 14-49 |
| Flag 注册表（没有搜索相关的项） | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/schema/src/config/flag.ts#L10-L50) | 10-50 |
| TUI 里搜索的显示文案 | [`packages/tui/src/util/tool-display.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/tui/src/util/tool-display.ts#L32-L60) | 32-60 |
| TUI 的 WebSearch 行与 `execute` 渲染 | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/tui/src/routes/session/index.tsx#L3981-L4000) / [`L4145-L4180`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/tui/src/routes/session/index.tsx#L4145-L4180) | 3981-4000 / 4145-4180 |
| TUI 权限弹窗：`WebFetch <url>` 与 `OpenCode API <METHOD> <url>` 标题 | [`packages/tui/src/util/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/tui/src/util/permission.ts#L85-L92) / [`L131-L145`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/tui/src/util/permission.ts#L131-L145) | 85-92 / 131-145 |
| 内置浏览器：`browser` 命名空间和工具清单 | [`packages/plugin-browser/README.md`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/plugin-browser/README.md#L18-L28) | 18-28 |
| 内置浏览器：挂载后才出现，deny 规则生效 | [`packages/plugin-browser/README.md`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/plugin-browser/README.md#L41-L47) | 41-47 |
| 内置浏览器：桌面端实现在 `packages/desktop` | [`packages/plugin-browser/README.md`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/plugin-browser/README.md#L57-L60) | 57-60 |
| `browser.*` 工具注册（命名空间、统一权限动作 `browser`） | [`packages/plugin-browser/src/tools.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/plugin-browser/src/tools.ts#L205-L225) | 205-225 |
| MCP 本地服务器的 Schema（`environment`、`codemode`） | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/schema/src/mcp.ts#L26-L43) | 26-43 |
| MCP 远程服务器的 Schema（`url`、`headers`、`oauth`、`identity`） | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/schema/src/mcp.ts#L57-L76) | 57-76 |
| MCP 服务器统一放在 `mcp.servers` | [`packages/schema/src/config/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/schema/src/config/mcp.ts#L19-L22) | 19-22 |
| MCP 工具的权限动作命名 | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/mcp.ts#L25-L30) | 25-30 |
| `opencode mcp add`：`--url`、`--env`、`--header`，`--` 后面是命令 | [`packages/cli/src/commands/handlers/mcp/add.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/cli/src/commands/handlers/mcp/add.ts#L10-L38) | 10-38 |
| 官方文档：提供商表、`/connect`、Claude Agent | [`websearch.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/websearch.mdx#L12-L45) | 12-45 |
| 官方文档：Perplexity 需要 Key、不认 Perplexity Agent 的 Key、按连接的 Key 计费 | [`websearch.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/websearch.mdx#L49-L59) | 49-59 |
| 官方文档：选择、限流、权限、关闭 | [`websearch.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/websearch.mdx#L61-L125) | 61-125 |
| 官方文档：Execute 与 `fetch` | [`tools.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/tools.mdx#L227-L246) | 227-246 |
| 官方文档：`browser` 命名空间和 deny 规则 | [`tools.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/tools.mdx#L281-L299) | 281-299 |
| 官方文档：权限动作与资源 | [`permissions.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/permissions.mdx#L105-L127) | 105-127 |
| 官方文档：Agent 默认策略 | [`permissions.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/permissions.mdx#L216-L273) | 216-273 |
| 官方文档：“总是允许”保存的模式（网页保存站点） | [`permissions.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/permissions.mdx#L292-L296) | 292-296 |
| 官方文档：`websearch.use` 策略 | [`policies.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/policies.mdx#L257-L275) | 257-275 |
| 官方文档：MCP 的 `mcp.servers` | [`mcp-servers.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/mcp-servers.mdx#L29-L45) | 29-45 |
| 官方文档：MCP 本地服务器的 `environment` 与 `{env:NAME}` | [`mcp-servers.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/mcp-servers.mdx#L118-L130) | 118-130 |
| 官方文档：后台服务的环境变量 | [`network.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/content/network.mdx#L20-L32) | 20-32 |
| v1 历史对照：`OPENCODE_ENABLE_EXA` 开启搜索 | [`v1/content/tools.mdx`](https://github.com/anomalyco/opencode/blob/v2.7.0/services/site/src/docs/v1/content/tools.mdx#L255-L286) | 255-286 |
| 变更记录：移除独立 `webfetch` 工具 | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.7.0/CHANGELOG.md) | v2.7.0 |

**关键常量**：
- `NO_RESULTS = "No search results found. Please try a different query."`：搜不到结果时给 AI 的文案
- `MAX_RESPONSE_BYTES = 256 * 1024`：搜索提供商响应体的上限
- `QUOTA_COOLDOWN = 15 * 60_000`：额度用完或提供商报错后的冷却时间
- `TIMEOUT_MS = 30_000`、`MAX_REDIRECTS = 20`：Code Mode `fetch()` 的默认超时和重定向上限

**关键函数**：
- `WebSearch.available()`：没有提供商或选择为 `false` 时返回 `false`，`websearch` 工具随之从工具列表里消失
- `randomProvider()`：`random` 模式下挑一个没在冷却中的提供商，同一个会话尽量沿用
- `failoverUntil()`：决定 429、402、432 和提供商报错之后的冷却时长
- `WebSearchProvider.register()`：登记提供商。带 `requiresKey` 的提供商只在解析到非空 Key 时才加入列表，并在凭据切换时重新检查
- `fetch()`（`packages/core/src/codemode/fetch.ts`）：Code Mode 全局，`opencode:` 协议转 `fetchOpencode()`，其余走 `webfetch` 权限后用 `globalThis.fetch` 手动跟踪重定向
- `Permission.site(url)`：返回站点本身和 `站点/*` 两个规则

</details>
