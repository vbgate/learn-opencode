---
title: "5.7c Chrome DevTools MCP：让 AI 调试浏览器 | OpenCode 教程"
subtitle: "Chrome DevTools MCP 实战"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.7c"
duration: "18 分钟"
practice: "20 分钟"
level: "进阶"
description: "学习在 OpenCode v2.5.1 中用 mcp.servers、分阶段 timeout、Code Mode 与 permissions 配置 Chrome DevTools MCP，直接接管已登录的 Chrome 浏览器调试网页与分析性能。"
tags:
  - "MCP"
  - "Chrome"
  - "调试"
  - "浏览器"
  - "OpenCode v2"
prerequisite:
  - "5.7a MCP 基础"
---

# 5.7c Chrome DevTools MCP 实战

> 💡 **一句话总结**：让 AI 直接连接你的 Chrome 浏览器，复用已登录会话调试网页、查 Network / Console、操作 DOM 与做性能分析。

---

## 学完你能做什么

- 按 OpenCode `v2.5.1` 的 `mcp.servers.<name>` 标准写法配置 Chrome DevTools MCP 与分阶段 `timeout`
- 让 AI 连接到你正在使用的 Chrome 会话，无需重新登录直接调试已登录页面
- 用 `opencode mcp add` / `opencode mcp list` 和 TUI 的 `/status`、`/mcps` 验证并排查连接状态
- 理解 `v2.5.1` 默认开启的 Code Mode 如何帮几十个浏览器工具省下大量上下文 Token
- 用复数 `permissions` 规则数组给浏览器只读诊断和写入点击分权放行

---

## 你现在的困境

- 想让 AI 帮忙调试网页，但要反复截图、复制报错和粘贴 HTML
- 登录后的管理后台或业务页面，AI 无权访问（换工具又要重新维护 cookie）
- 在 DevTools 里定位到报错请求或异常元素，还要手动摘抄信息给 AI 看
- 明明 Chrome 已经开着，MCP 还是报找不到 `chrome-beta`

---

## 什么是 Chrome DevTools MCP

**Chrome DevTools MCP** 是 Google 官方推出的浏览器 MCP 服务器。接入 OpenCode 后，它帮你解决三件事：

1. **直接接管你当前的 Chrome**
2. **复用你已经登录的状态**
3. **把 DevTools 能看到的 Console、Network、DOM 与 Performance 信息直接交给 AI**

### 和传统浏览器自动化有什么不同

| 对比项 | Chrome DevTools MCP | Puppeteer / Playwright / Selenium |
| --- | --- | --- |
| 登录状态 | 直接复用当前浏览器 | 通常要自己维护 cookie / token |
| 浏览器实例 | 连已打开的 Chrome | 常常新开一个独立实例 |
| 元素定位 | `uid`（可访问性树） | CSS / XPath 选择器 |
| 调试视角 | 更像「看页面语义」 | 更像「查 DOM 节点」 |

::: info 什么是 `uid`？
这里的 `uid` 是页面快照里的临时标识，来自可访问性树（a11y tree），不是 CSS 选择器。

它的好处是不依赖容易变动的 class 名；缺点也很直接：**页面一刷新，`uid` 就可能变化，不能拿来硬编码。**
:::

```text
┌─────────────────────────────────────────────────────────────┐
│                    Chrome DevTools MCP                       │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│   你的浏览器 ◄──────────► MCP 服务器 ◄──────────► OpenCode   │
│   (已登录状态)              (本地)              (AI Agent)   │
│                                                              │
│   ✓ 无需重新登录                                            │
│   ✓ 访问当前会话                                            │
│   ✓ 完整 DevTools 能力                                      │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 典型使用场景

| 场景 | 传统方式 | 使用 MCP |
| --- | --- | --- |
| 调试登录后页面 | 截图 + 复制代码 | AI 直接访问已登录会话 |
| 分析网络请求 | 手动复制请求头与响应体 | AI 直接读取 Network 面板 |
| 检查 DOM 结构 | 复制 HTML 与样式 | AI 直接操作与检查元素 |
| 性能分析 | 导出报告给 AI | AI 直接跑 trace 与 Lighthouse |

---

## 前置条件

::: tip 先记住这一句就够了
浏览器用 **Chrome 144+**（推荐最新稳定版 **Chrome 146+**），启动参数里明确写 `--channel=stable`，不要写 `beta`。平时用稳定版 Chrome，就配稳定版。
:::

### 步骤 1：确认 Chrome 版本

访问 [Chrome 下载页面](https://www.google.com/chrome/) 安装或升级到最新稳定版。

在 Chrome 地址栏输入 `chrome://version` 查看版本号，确认 ≥ 144（建议 146+）。

### 步骤 2：启用远程调试

1. 打开 Chrome
2. 在地址栏输入：
   ```text
   chrome://inspect/#remote-debugging
   ```
3. 点击 **启用** 远程调试

页面大概长这样：

<img src="/images/mcp-chrome-remote-debugging.webp" alt="Chrome 远程调试开关页面" width="1600" height="784" loading="lazy" decoding="async" />

**你应该看到**：

```text
┌─────────────────────────────────────────────────────────────┐
│  Remote debugging                                           │
│                                                             │
│  [✓] Discover network targets                              │
│                                                             │
│  Remote debugging is enabled                               │
│                                                             │
│  When MCP servers request a debugging session, Chrome      │
│  will show a permission dialog.                            │
└─────────────────────────────────────────────────────────────┘
```

---

## 配置 MCP 服务器（v2.5.1 规范）

在 OpenCode `v2.5.1` 中，所有 MCP 服务器都写在 **`mcp.servers.<name>`** 下，开关字段改为 **`disabled`**（默认 `false`，替代旧版 `enabled: true`），超时改为分阶段对象 **`timeout: { startup, catalog, execution }`**。

### 方法一：手动编辑配置文件

直接编辑全局文件 `~/.config/opencode/opencode.json`（所有项目共享），或项目目录的 `./.opencode/opencode.json`：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    // 可选：所有 MCP 服务器的默认分阶段超时（单位毫秒）
    "timeout": {
      "startup": 30000,      // 建立连接与握手超时，默认 30000（npx 首次拉包慢可调到 60000）
      "catalog": 30000,      // 拉取 tools/list 目录超时，默认 30000
      "execution": 43200000  // 单次工具执行超时，默认 12 小时
    },
    "servers": {
      "chrome-devtools": {
        "type": "local",
        "command": ["npx", "-y", "chrome-devtools-mcp@latest", "--autoConnect", "--channel=stable"],
        "disabled": false,
        // 也可单独覆盖该服务器的超时（优先级高于顶层 mcp.timeout）
        "timeout": {
          "startup": 60000
        }
      }
    }
  }
}
```

**参数说明**：

| 参数 | 说明 |
| --- | --- |
| `--autoConnect` | 自动连接到当前活动的 Chrome 实例 |
| `--channel=stable` | 明确使用稳定版 Chrome，省掉误连 `chrome-beta` 的报错 |
| `disabled` | 设为 `true` 可临时禁用该服务器，默认 `false` |
| `timeout.startup` | 首次通过 `npx` 下载或拉起浏览器较慢时，适当调大（如 `60000` 毫秒）可避免握手超时 |

### 方法二：用 `opencode mcp add` 一键写入

不想手敲 JSON，可以用 CLI 直接把 `chrome-devtools` 写进配置里的 `mcp.servers`（本地命令与参数写在 `--` 后面）：

```bash
# 写入全局配置 ~/.config/opencode/opencode.json
opencode mcp add chrome-devtools --global -- npx -y chrome-devtools-mcp@latest --autoConnect --channel=stable

# 不加 --global 则写入当前项目配置（按 opencode.json → .opencode/opencode.json 顺序查找，不存在则新建 ./opencode.json）
opencode mcp add chrome-devtools -- npx -y chrome-devtools-mcp@latest --autoConnect --channel=stable
```

**你应该看到**：

```text
MCP server "chrome-devtools" added to /home/you/.config/opencode/opencode.json
```

::: info 为什么不是交互式向导？
在 OpenCode `v2.5.1` 中，`opencode mcp add` 要求直接通过参数传入 `<name>` 以及 `--url <url>` 或 `-- <command...>`（不再是交互问答模式）。不传命令直接运行会报错提示补全参数。
:::

---

## Code Mode 与上下文省流（v2.5.1 默认开启）

Chrome DevTools MCP 自带二三十个浏览器与性能诊断工具。早期把所有工具 Schema 直接塞给模型，还没开始干活就已经吃掉一大截上下文 Token。

在 OpenCode `v2.5.1` 中，本地与远程 MCP 服务器默认 **`"codemode": true`**：

- **默认通过 `execute` 沙箱编排**：`chrome-devtools` 的所有工具默认收纳在 Code Mode 目录的 `tools["chrome-devtools"]` 命名空间下，不占用模型顶层工具列表。AI 需要时先调用 `search()` 查签名，再在一次 `execute` 脚本里连贯完成「切标签页 → 读快照 → 点击 → 等加载」，既省 Token 又减少往返轮次。
- **权限依然逐个生效**：沙箱里每次调用浏览器工具，内核仍会按原权限动作名 **`chrome-devtools_<工具名>`**（如 `chrome-devtools_click`）走权限规则检查，不会绕过你的安全策略。
- **按需切回直接暴露**：如果你搭配的是不擅长写 JS 编排的小模型，或者想在顶层工具列表里直接看到每个工具，只需在 `chrome-devtools` 下显式加上 **`"codemode": false`**（代价是上下文 Token 占用会明显升高）：

```jsonc
{
  "mcp": {
    "servers": {
      "chrome-devtools": {
        "type": "local",
        "command": ["npx", "-y", "chrome-devtools-mcp@latest", "--autoConnect", "--channel=stable"],
        "codemode": false
      }
    }
  }
}
```

---

## 用 `permissions` 精细管控浏览器权限

因为 Chrome DevTools MCP 连的是你**已登录的真实浏览器**，建议用 `v2.5.1` 的复数 **`permissions`** 规则数组把「只读诊断」和「点击/输入/执行脚本」分开管控（规则按顺序匹配，**最后匹配的规则生效**，详见 [5.5 权限管控](./05-permissions)）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "chrome-devtools": {
        "type": "local",
        "command": ["npx", "-y", "chrome-devtools-mcp@latest", "--autoConnect", "--channel=stable"],
        "disabled": false
      }
    }
  },
  "permissions": [
    // 1. 兜底规则：所有 chrome-devtools 工具默认先询问确认
    { "action": "chrome-devtools_*", "resource": "*", "effect": "ask" },
    // 2. 只读查看类工具直接放行，调试更顺手
    { "action": "chrome-devtools_list_pages", "resource": "*", "effect": "allow" },
    { "action": "chrome-devtools_take_snapshot", "resource": "*", "effect": "allow" },
    { "action": "chrome-devtools_take_screenshot", "resource": "*", "effect": "allow" },
    { "action": "chrome-devtools_list_network_requests", "resource": "*", "effect": "allow" },
    { "action": "chrome-devtools_get_network_request", "resource": "*", "effect": "allow" },
    { "action": "chrome-devtools_list_console_messages", "resource": "*", "effect": "allow" },
    { "action": "chrome-devtools_get_console_message", "resource": "*", "effect": "allow" }
  ]
}
```

如果你想全局禁用浏览器操作，只在某个专用 Agent（比如 `frontend-debugger`）里放行，把顶层改成 `deny` 并在 `agents.<name>.permissions` 里加一条 `allow` 即可（写法参考 [5.7b MCP 进阶](./07b-mcp-advanced)）。

---

## 验证连接

### 方法一：终端运行 `opencode mcp list`

```bash
opencode mcp list
```

**你应该看到**：

```text
✓ chrome-devtools  connected
```

状态图标含义：`✓` 表示 `connected`（已连接）、`○` 表示 `pending` 或 `disabled`、`✗` 表示 `failed: <原因>`、`⚠` 表示 `needs authentication`。

### 方法二：在 TUI 里用 `/status` 或 `/mcps` 查看

- 输入 **`/status`**（或按默认快捷键 <kbd>Ctrl</kbd>+<kbd>X</kbd> 松开再按 <kbd>S</kbd>）：弹出状态面板，一眼列出当前目录所有 MCP 服务器的连接状态与报错详情。
- 输入 **`/mcps`**：打开交互式 MCP 管理弹窗，可按 <kbd>Space</kbd> 临时开关服务器、查看失败原因或手动重连。

### 在 OpenCode 中测试

保存配置后 OpenCode 会自动监听文件变更并重载 MCP（不需要为了普通改配置手动重启）。在对话里直接输入：

```text
列出当前打开的浏览器标签页
```

不用刻意写 `use chrome-devtools`。正常和 OpenCode 说人话就行，它该用浏览器工具时会自己检索并调用。

**首次连接时**，Chrome 会弹出权限对话框：

```text
┌─────────────────────────────────────────────────────────────┐
│  Chrome                                                     │
│                                                             │
│  "chrome-devtools-mcp" wants to start a remote debugging   │
│  session with Chrome.                                       │
│                                                             │
│  [Allow]  [Block]                                          │
└─────────────────────────────────────────────────────────────┘
```

点击 **Allow** 允许连接。

连接成功后，Chrome 顶部会显示：

```text
┌─────────────────────────────────────────────────────────────┐
│  Chrome is being controlled by automated test software.     │
└─────────────────────────────────────────────────────────────┘
```

::: tip 如果改完配置还是连不上或报旧错误
先在 TUI 的 `/mcps` 里按 <kbd>Space</kbd> 断开再重连；如果还报旧的 `chrome-beta` 错误，可能是残留的旧子进程没退干净，彻底退出并重新打开 OpenCode 即可。
:::

---

## 这个 MCP 到底能干嘛

别把它只当成「给 AI 一个浏览器」。它真正强的地方，分成三类。

### 直接操作页面

- 打开网页、切标签页、前进后退、刷新
- 截图、读取页面快照、点击、输入、按键
- 上传文件、处理弹窗、拖拽元素

这是最直观的自动化：本来你手点，现在 AI 帮你点。

### 直接读调试信息

- 看控制台报错
- 看网络请求和响应
- 看页面结构和可访问性树
- 跑 Lighthouse 审计
- 跑性能追踪、分析 LCP / INP / CLS
- 做内存快照

这类能力最适合调试前端问题。以前你要截图、复制报错、导 HAR，现在 AI 直接看现场。

### 直接复用你当前浏览器的登录状态

- 不用额外传 cookie
- 不用重新登录
- 不用单独维护 token / session
- 浏览器里能看到的页面，AI 基本都能接着操作

这才是它最强的地方。很多网页任务，难点不是「点按钮」，而是「先登录进去，再拿到真实页面状态」。

以前做这类事，你常常要自己抓 cookie、处理登录过期、折腾双重验证和风控，再想办法把页面信息转给 AI。现在的思路反过来了：**你先正常登录，AI 直接接你的浏览器继续做。**

### 最实用的场景

- **调试登录后页面**：后台、控制台、会员页、已登录工作台
- **排查网页问题**：看 Network、Console、Elements、Performance
- **内容运营**：发帖、整理时间线、收集信息、做 Markdown 摘要
- **表单和后台操作**：重复填报、批量录入、上传附件
- **网页巡检**：截图、性能审计、回归检查
- **把网页当工作流节点**：先问网页里的 AI，再继续自动操作

### 再往上走一步：组成完整工作流

最强的不是单个动作，而是串起来（配合 Code Mode 还能在一次 `execute` 脚本里流畅跑完）：

1. 打开页面
2. 读取页面状态
3. 判断下一步
4. 点击或输入
5. 再读结果
6. 继续操作或产出报告

### 实际跑通的案例

| 案例 | 实际结果 | 用到的能力 |
| --- | --- | --- |
| 连接当前 Chrome | 成功列出 28 个标签页 | `list_pages` |
| 读取当前页面 | 成功拿到页面快照 | `take_snapshot` |
| 在 X 发帖 | 成功发出一条测试帖 | 导航、点击、输入 |
| 整理 X 时间线 | 抓取 14 条内容并写成 `x_timeline.md` | 导航、等待、快照、写文件 |
| 问 Grok 并关注账号 | 让 Grok 推荐 AI 从业者，再去关注 | 多步页面操作 |

### 先记这 4 个排错结论

| 现象 | 真正该做的事 |
| --- | --- |
| 报 `chrome-beta` 找不到 | 配置别写 beta，显式加 `--channel=stable` |
| 确认「Chrome 已经开了」但连不上 | 检查打开的是不是同一个渠道（稳定版/Beta）的 Chrome |
| 改完配置还是老错误 | 在 `/mcps` 断开重连，不行就重启 OpenCode 清掉旧进程 |
| `list_pages` 成功了 | 再补一个 `take_snapshot` 或截图，确认页面读写彻底连通 |

---

## 实战示例

<AdInArticle />

### 示例 1：查看浏览器标签页

```text
列出当前所有打开的标签页
```

AI 会调用 `chrome-devtools` 的 `list_pages` 工具（权限动作名 `chrome-devtools_list_pages`，Code Mode 下为 `tools["chrome-devtools"].list_pages()`），返回类似：

```json
[
  { "pageId": 1, "title": "OpenCode Tutorial", "url": "https://learnopencode.com" },
  { "pageId": 2, "title": "GitHub", "url": "https://github.com" }
]
```

### 示例 2：截图当前页面

```text
对当前页面截图
```

AI 会调用 `take_screenshot`（权限动作名 `chrome-devtools_take_screenshot`），返回页面截图。

### 示例 3：直接发一条 X 帖子

真实跑通过的指令：

```text
在 x 的首页，帮我发个帖子，说：这条消息是 OpenCode 连 MCP 发出的
```

结果：成功发出帖子。它不只是「看网页」，而是真的能操作你当前登录的浏览器。

::: warning 做自动化操作时，记得主动限速
AI 默认不会按「人类速度」操作。像发帖、点赞、关注、批量点击、批量填表这类动作，如果连续太快，容易触发平台风控。

推荐直接在提示词里写清楚：

```text
帮我操作慢一点，模拟真人节奏。每一步之间停 2-3 秒，不要连续快速点击。
```

如果是更敏感的平台，可以再保守一点：

```text
这次操作尽量像真人，页面变化后先等待，再继续下一步；每次点击后停 3-5 秒。
```
:::

### 示例 4：分析网络请求

在 Chrome DevTools 的 Network 面板中选中一个请求，然后问 AI：

```text
我选中了一个失败的 API 请求，帮我分析一下为什么会失败
```

也可以问得更具体：

```text
我在 Network 面板里选中了一个 401 请求，帮我看是 Cookie、Authorization 头，还是 CORS 出了问题。
```

### 示例 5：检查页面元素

在 Elements 面板中选中一个元素，排查按钮点不到、样式被覆盖或间距不对：

```text
我选中了一个按钮元素，帮我看看它的 CSS 样式有什么问题
```

### 示例 6：执行 JavaScript

```text
在当前页面执行 console.log('Hello from OpenCode')
```

### 示例 7：调试登录后页面

```text
帮我检查当前页面的登录状态是否正常
```

很多问题只在「登录后、带真实数据、带真实权限」的页面里复现，直接让 AI 看浏览器现场比口述和截图高效得多。

### 示例 8：把时间线整理成 Markdown

```text
把我 X 上正在关注的时间线，整理成一个 md
```

AI 会抓取时间线内容并整理成 `x_timeline.md`，适合做信息收集、行业跟踪和内容摘录。

### 示例 9：让 AI 借助网页里的 AI 再做事

一套组合动作：

1. 打开 X 里的 Grok
2. 问它推荐几个值得关注的 AI 行业账号
3. 再把这些账号逐个关注掉

这说明 Chrome DevTools MCP 可以把任意网页本身串联成自动化工作流的一个节点。

---

## 常用工具速查

Chrome DevTools MCP 的工具很多，先记这批高频的就够用：

| 工具 | 功能 |
| --- | --- |
| `list_pages` | 列出所有打开的标签页 |
| `select_page` | 选择一个标签页 |
| `navigate_page` | 导航到 URL / 前进 / 后退 / 刷新 |
| `take_snapshot` | 获取页面快照（可访问性树） |
| `take_screenshot` | 截取页面或元素截图 |
| `click` | 点击元素 |
| `fill` | 填写表单 |
| `type_text` | 输入文本 |
| `press_key` | 按键操作 |
| `hover` | 悬停在元素上 |
| `evaluate_script` | 执行 JavaScript |
| `list_network_requests` | 列出网络请求 |
| `get_network_request` | 获取请求详情 |
| `list_console_messages` | 列出控制台消息 |
| `lighthouse_audit` | 运行 Lighthouse 审计 |
| `performance_start_trace` | 开始性能追踪 |
| `performance_stop_trace` | 停止性能追踪 |

如果要搭更完整的工作流，下面这批也很实用：

| 工具 | 什么时候用 |
| --- | --- |
| `new_page` | 需要新开标签页做搜索、登录、跳转测试 |
| `close_page` | 标签页太多，收口当前流程 |
| `wait_for` | 等页面加载、等按钮出现、等结果出来 |
| `drag` | 拖拽上传区、排序组件、滑块类交互 |
| `fill_form` | 一次填多个表单项，比一个个 `fill` 更省事 |
| `handle_dialog` | 处理 `alert`、`confirm`、`prompt` 弹窗 |
| `upload_file` | 网页上传图片、PDF、附件 |
| `emulate` | 模拟移动端、弱网、地理位置、明暗模式 |
| `get_console_message` | 查看某条控制台报错的完整内容 |
| `performance_analyze_insight` | 跑完性能 trace 后深挖某个性能洞察 |
| `take_memory_snapshot` | 怀疑页面有内存泄漏，抓堆快照 |

可以把它们归为 3 类：

- **流程控制**：`new_page`、`close_page`、`wait_for`
- **复杂交互**：`drag`、`fill_form`、`handle_dialog`、`upload_file`
- **深度诊断**：`emulate`、`get_console_message`、`performance_analyze_insight`、`take_memory_snapshot`

::: details 为什么权限名带 `chrome-devtools_` 前缀，而 Code Mode 里写 `tools["chrome-devtools"]`？
OpenCode `v2.5.1` 的工具命名分为两层：

- **权限动作名与直接工具名**：`{归一化服务器名}_{归一化工具名}`（非字母、数字、下划线、连字符的字符会被替换为 `_`）。你在 `mcp.servers` 里把服务器命名为 `chrome-devtools`，它的权限动作名就是 `chrome-devtools_list_pages`、`chrome-devtools_take_snapshot`，写 `permissions` 规则时必须用这种格式。
- **Code Mode 沙箱调用路径**：按服务器命名空间挂载在 `tools` 对象下。由于 `chrome-devtools` 含连字符，脚本里写法是 `await tools["chrome-devtools"].list_pages()`，调用时内核仍会校验 `chrome-devtools_list_pages` 权限。
:::

---

## 其他启动方式

除了 `--autoConnect`，Chrome DevTools MCP 还支持另外两种连接方式：

### 方式 1：独立用户配置（干净环境）

不接管日常浏览器，让 MCP 启动一个新的 Chrome 实例并使用临时配置目录：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "chrome-devtools": {
        "type": "local",
        "command": ["npx", "-y", "chrome-devtools-mcp@latest"],
        "disabled": false
      }
    }
  }
}
```

### 方式 2：连接到远程调试端口

先关闭当前 Chrome，再用单独的 profile 启动远程调试端口，更安全也更隔离：

```bash
# macOS
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222 --user-data-dir=/tmp/chrome-profile

# Linux
google-chrome --remote-debugging-port=9222 --user-data-dir=/tmp/chrome-profile

# Windows
"C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir=%TEMP%\chrome-profile
```

然后在 `opencode.json` 里配置连接到 `127.0.0.1:9222`：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "chrome-devtools": {
        "type": "local",
        "command": ["npx", "-y", "chrome-devtools-mcp@latest", "--browser-url=http://127.0.0.1:9222"],
        "disabled": false
      }
    }
  }
}
```

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 找不到 `DevToolsActivePort for chrome-beta` | 工具误连到了 beta 配置目录 | 启动参数显式加上 `--channel=stable` |
| 改完配置还是继续找 beta | 旧 MCP 子进程还没退出 | 在 `/mcps` 断开重连，或重启 OpenCode |
| 连接超时（`failed`） | 远程调试未启用，或首次 `npx` 拉包超过默认 30 秒 | 访问 `chrome://inspect/#remote-debugging` 启用；调大 `timeout.startup`（如 `60000`）或预先 `npm i -g chrome-devtools-mcp` |
| 权限对话框不出现 | Chrome 版本偏低不支持 | 升级到 Chrome 144+（建议最新稳定版 146+） |
| 连接后立即断开 | 同时有其他调试客户端占用 | 关闭其他 DevTools 远程连接 |
| 顶层工具列表看不到 `chrome-devtools_*` | `v2.5.1` 默认启用 Code Mode，收纳在 `execute` 目录里 | 正常现象，更省 Token；确需直接暴露可加 `"codemode": false` |
| 改配置写了 `enabled: true` 放在 `mcp.servers` 下被忽略 | `v2.5.1` 的 `mcp.servers` 使用 `disabled` 字段 | 改为 `"disabled": false`（或不写，默认启用） |
| 网页操作太快被平台风控 | AI 连续点击、输入间隔过短 | 在提示词里写明「每步停 2-5 秒，模拟真人操作」 |

---

## 安全注意事项

::: warning 授权提示
每次 MCP 请求连接时，Chrome 都会弹出授权对话框。只有你点击「允许」后，AI 才能访问浏览器。

调试会话期间，Chrome 顶部会显示「Chrome 正受到自动测试软件的控制」横幅。
:::

1. **只允许可信的 MCP**：不要随便点击允许未知来源的连接请求
2. **配合 `permissions` 分权**：把 `chrome-devtools_*` 兜底设为 `ask`，只对只读诊断类工具设 `allow`，避免 AI 误点删除或提交按钮
3. **调试完成后断开**：可以在 `/mcps` 里一键禁用，或直接关闭 OpenCode / 重启浏览器
4. **敏感账号需谨慎**：接管日常 Chrome 后，AI 能访问你已登录的所有标签页和后台

---

## 本课小结

你学会了：

1. **Chrome DevTools MCP**：直接复用当前已登录的 Chrome 会话，把 DevTools 信息交给 AI
2. **前置条件**：Chrome 144+（推荐 146+）并在 `chrome://inspect/#remote-debugging` 启用远程调试
3. **v2.5.1 标准配置**：在 `mcp.servers.chrome-devtools` 下配置 `command`、`disabled` 与分阶段 `timeout`，或用 `opencode mcp add chrome-devtools --global -- ...` 一键写入
4. **Code Mode 与权限管控**：利用默认 Code Mode 为几十个浏览器工具省 Token，用复数 `permissions` 数组拆分只读与写入权限
5. **状态核对与排错**：用 `opencode mcp list`、TUI `/status` 与 `/mcps` 实时排查连接状态；遇 `chrome-beta` 报错加 `--channel=stable`

---

## 相关资源

- [5.7a MCP 基础](./07a-mcp-basics) — v2 Schema、断线自愈与 30 天工具列表缓存
- [5.7b MCP 进阶](./07b-mcp-advanced) — 跨目录连接池、OAuth 认证、事件推送与权限管理
- [5.5 权限管控](./05-permissions) — `permissions` 规则数组与安全策略详解
- [Chrome DevTools MCP 官方文档](https://developer.chrome.com/blog/chrome-devtools-mcp-debug-your-browser-session)
- [Chrome DevTools MCP GitHub](https://github.com/ChromeDevTools/chrome-devtools-mcp)

---

## 下一课预告

> 下一课我们学习 **[5.8a VS Code 集成](./08a-ide-vscode)**，把 OpenCode 无缝接入你的日常编辑器。

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `Config.MCP` 顶层 Schema（`mcp.timeout` 与 `mcp.servers`） | [`packages/schema/src/config/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/mcp.ts#L7-L22) | 7-22 |
| `TimeoutConfig`、`LocalConfig`（`command`/`cwd`/`disabled`/`codemode`）与 5 种连接 `Status` Schema | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L7-L100) | 7-100 |
| `config.updated` 自动热重载与全局 `mcp.timeout` / `mcp.servers` 合并 | [`packages/core/src/config/plugin/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/mcp.ts#L24-L56) | 24-56 |
| 默认三阶段超时常量与客户端 `capabilities` / `roots/list` 协商 | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/client.ts#L78-L80) / [`L445-L478`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/client.ts#L445-L478) | 78-80, 445-478 |
| 本地 MCP 子进程 `cwd` 解析与 stdio 进程组管理 | [`packages/core/src/mcp/stdio.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/stdio.ts#L43-L85) | 43-85 |
| MCP 工具命名（`{服务器名}_{工具名}`）、默认 Code Mode 注册与 `permission.assert` 校验 | [`packages/core/src/tool/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L28-L30) / [`L88-L119`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/mcp.ts#L88-L119) | 28-30, 88-119 |
| `normalizedName()`、`effectiveName()` 与 `defaultCodeMode()` 规则 | [`packages/core/src/tool/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/runtime.ts#L377-L384) | 377-384 |
| Code Mode 默认收集工具目录与 `execute` 被拒时的直接暴露回退 | [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L619-L645) / [`L912-L913`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool.ts#L912-L913) | 619-645, 912-913 |
| 服务器 `instructions` 按工具可见性注入 `<mcp_instructions>` | [`packages/core/src/mcp/instructions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/instructions.ts#L19-L31) / [`L70-L103`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/instructions.ts#L70-L103) | 19-31, 70-103 |
| `opencode mcp add` 写入 `mcp.servers.<name>` | [`packages/cli/src/commands/handlers/mcp/add.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/add.ts#L10-L68) | 10-68 |
| `opencode mcp list` 单行输出与状态图标 | [`packages/cli/src/commands/handlers/mcp/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/list.ts#L9-L50) | 9-50 |
| TUI `/mcps`、`/status` 入口与连接状态弹窗 | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L995-L1003) / [`L1080-L1088`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1080-L1088) / [`packages/tui/src/component/dialog-status.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-status.tsx#L6-L50) / [`packages/tui/src/component/dialog-mcp.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-mcp.tsx#L20-L63) | 995-1003, 1080-1088; 6-50; 20-63 |
| 复数 `permissions` 规则数组 Schema（`action` / `resource` / `effect`） | [`packages/schema/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/permission.ts#L56-L64) | 56-64 |

**关键常量**：
- `DEFAULT_STARTUP_TIMEOUT = 30_000` / `DEFAULT_CATALOG_TIMEOUT = 30_000` / `DEFAULT_EXECUTION_TIMEOUT = 12 * 60 * 60 * 1_000`：默认三阶段超时（毫秒）

**关键函数**：
- `McpTool.name()` / `McpTool.namespace()`：生成权限动作名 `{服务器名}_{工具名}` 与 Code Mode 命名空间
- `McpStdio.resolveCwd()`：基于 workspace 解析本地 MCP 子进程的工作目录
- `ConfigMCPPlugin.register()`：监听 `config.updated` 实现配置保存后自动重载 MCP 服务器

</details>
