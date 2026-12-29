---
title: "AI 的基础工具：文件读写、编辑、搜索与命令执行"
subtitle: "AI 的基础工具"
course: "OpenCode 中文实战课"
stage: "第二阶段"
lesson: "2.1c"
duration: "22 分钟"
practice: "15 分钟"
level: "新手"
description: "了解 OpenCode v2 核心内置工具 read、write、edit、patch、shell、glob、grep、webfetch 与 websearch 的分工与边界，学会写出更精准的提示词，遇到截断或报错时一眼看懂原因。"
tags:
  - "工具"
  - "文件操作"
  - "搜索"
  - "命令执行"
  - "shell"
prerequisite:
  - "2.1 界面与基础操作"
---

# AI 的基础工具

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/2-daily/basic-tools-notes.mini.webp" 
     alt="AI 的基础工具学霸笔记" 
     data-zoom-src="/images/2-daily/basic-tools-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

::: warning 📖 这课不需要你背参数
这课讲的是 **AI 在幕后用什么工具帮你干活**，不是让你手动调用这些工具。

你只管用自然语言说「帮我改一下这个文件」「搜一下所有 TODO」「查查这个报错怎么解」，AI 会自己挑最合适的工具。

**那为什么要了解？** 摸清 AI 的能力边界后，你就能：
- 写出更精准的提示词（比如知道可以让 AI 直接读目录、搜代码或联网查文档）
- 遇到报错或截断时不慌（比如 AI 提示「结果已截断」「匹配到多处」，你知道怎么帮它缩小范围）
- 避免让 AI 走弯路（比如别让它用 `shell` 拼 `cat`、`sed` 去硬改文件）
:::

---

## 学完你能做什么

::: info 🎯 学完你能做什么
- 分清 OpenCode `v2.5.1` 日常最高频的内置工具：`read`、`write`、`edit`/`patch`、`shell`、`glob`、`grep`、`webfetch`、`websearch`
- 遇到「文件分页截断」「多处匹配」「命令转入后台」等提示时一眼看懂怎么回事
- 理解为什么专用文件工具比直接跑 `shell` 命令更安全、更省事
- 知道在什么场景下该去翻 [5.17 内置工具](/5-advanced/17-tools) 或 [2.1d 多模态对话与交互式发布](/2-daily/01d-images)
:::

---

## 你现在的困境

你已经会和 AI 对话了，但用上几天后常会冒出这些疑问：

- 「AI 读一个几千行的大文件，会不会漏掉后面的代码？」
- 「AI 改代码会不会把我的 Windows 换行符搞乱，或者改错地方？」
- 「怎么终端工具一会儿叫 `shell`，老教程里又写 `bash`？跑太久的命令卡住了怎么办？」
- 「想找某个函数在哪些文件里用过，或者查一个刚发布的新版本 API，AI 自己能搜吗？」

这些问题的答案都在 AI 的内置工具里。花几分钟摸清它们的分工和边界，后面指挥 AI 会顺手得多。

---

## 什么时候读这课

- 好奇 AI 在幕后到底是怎么读写文件、搜代码和跑命令的
- 看到了 `shell`、`read`、`edit`、`patch`、`grep`、`glob` 等工具调用记录，想搞懂它们各自干什么
- 遇到「输出截断」「找到多处匹配」「无法读取二进制文件」等提示，想知道怎么处理
- 从 OpenCode v1 升级到 `v2.5.1`，想快速对齐工具更名和行为变化

---

## 🎒 开始前的准备

- [ ] 完成了 [2.1 界面与基础操作](/2-daily/01-interface)
- [ ] 有一个可用的项目目录（随便什么代码仓库或文档目录都行）
- [ ] OpenCode `v2.5.1` 能正常和 AI 对话

---

## 核心思路

在 OpenCode `v2.5.1` 里，AI 日常打交道最多的是下面 **5 组高频直连工具**（共 9 个，按模型自动配齐）：

| 分组 | 工具 | 干什么 | 类比 |
| --- | --- | --- | --- |
| 读内容 | **read** | 读取文本文件、目录、图片、PDF 与音视频 | 打开文件或文件夹 |
| 写与改 | **write** / **edit** / **patch** | 创建/覆写文件、精确替换片段，或批量打补丁 | 另存为 / 查找替换 / 批量补丁 |
| 跑命令 | **shell**（原 `bash`） | 在项目环境执行终端命令，支持后台运行 | 在终端敲命令 |
| 搜本地 | **glob** / **grep** | 按文件名模式找路径 / 按内容搜代码 | 搜文件名 / 全局文本搜索 |
| 查联网 | **webfetch** / **websearch** | 抓取指定网页 / 直接联网搜索实时信息 | 打开网页 / 搜索引擎 |

你不需要背任何工具名或参数，平时正常说人话就行，AI 会自己组合调用。

::: info 🤔 还有哪些内置工具？
除了上面这些读写、搜索、命令和联网工具，OpenCode `v2.5.1` 的默认直连列表里还有 3 个协作与交互工具：

| 工具 | 作用 | 延伸阅读 |
| --- | --- | --- |
| **subagent**（原 `task`） | 在后台派生专门子代理（如 `explore`、`general`）并行干活 | [Agent 权限与安全](/5-advanced/02c-agent-permissions) |
| **skill** | 按需加载封装好的专业工作流与规范说明 | [Skill 基础](/5-advanced/03a-skills-basics) |
| **question** | 需求有歧义时弹出单选/多选卡片向你确认 | [5.17 内置工具](/5-advanced/17-tools) |

除此之外，Worktree 管理、定时自动化（`automation.*`）、桌面端内置浏览器、原生生图/生视频（`generate_image`/`generate_video`）和 MCP 工具默认收在 **Code Mode（`execute`）** 通道里按需调用，不占平时的上下文空间。想看全部工具清单、按模型路由规则与权限配置，直接看 [5.17 内置工具](/5-advanced/17-tools)。
:::

::: tip 核心原则：工具各司其职
尽量不要让 AI 用 `shell` 去跑 `cat`、`sed`、`find`、`grep` 来读写或搜索文件。专用文件工具带权限检查、分页截断、行尾保真和自动格式化，`shell` 拼命令行没有这些保护。
:::

---

## 跟我做

### 第 1 步：让 AI 读取文件和目录（`read`）

**为什么**
`read` 是 AI 最常用的基础工具。不管是分析源码、看配置文件，还是浏览目录结构，都靠它把内容读进视野。在 `v2.5.1` 里，`read` 原生支持读取目录并分页返回，已经取代了 v1 移除的 `list` 工具。

在 OpenCode 里试试输入：

```text
帮我看看 package.json 里有什么，再看一眼 src 目录有哪些文件
```

**你应该看到**：AI 分别用 `read` 读取 `package.json` 和 `src` 目录，然后汇总给你看。

::: details 📦 read 工具的能力与边界
**参数**：
- `path`：文件或目录路径（v2 使用 `path` 替代旧参数名 `filePath`，支持相对路径、绝对路径和 `skill://` 虚拟 URI）
- `offset`：从第几行或第几个目录条目开始读（从 1 开始；读文本文件时还支持传负数从文件末尾倒数，读目录不支持负数）
- `limit`：最多读多少行或多少个条目（默认且上限为 `2000`）

**单页与超长行保护**：
- 单次读取最多返回 **`2000` 行** 或 **`50 KiB`**（先到哪个按哪个截断），文本每行前面会标上 `<行号>: `，超长时末尾提示 `[Output truncated. Continue reading with offset: ...]`，AI 会自动翻下一页。
- 如果某一行本身就超过 `50 KiB`（比如压缩成一行的 JSON 或 JS），`read` 不会把整行塞爆上下文，只展示前 **`2000` 个字符** 的摘要。

**目录读取**：
- 传目录路径或用 `@目录名` 提及时，`read` 会按「子目录在前、名称升序」分页列出条目，超过一页同样给出下一页起始位置。

**多模态文件支持**：
- `read` 按文件头魔数嗅探类型（不只是看扩展名），支持图片（PNG、JPEG、GIF、WebP，不含 SVG）、PDF，以及主流音视频（WAV、MP3、AIFF、AAC、OGG、FLAC、M4A、MP4、MPEG、MOV、AVI、FLV、WebM、WMV、3GP），单文件上限 **`20 MiB`**。
- 压缩包、可执行程序等其他二进制文件会被拦下并提示 `Cannot read binary file`。关于截图粘贴、音视频分析和原生生图，下一课 [2.1d 多模态对话与交互式发布](/2-daily/01d-images) 会详细展开。

**智能纠错与自动读规则**：
- 文件名拼错了（比如 `packge.json`），`read` 会在同目录或最近的已存在父目录里按大小写、同词干、子串和拼写距离最多推荐 3 个相近名称。
- 成功读取文件后，OpenCode 还会顺带向上发现附近的 `AGENTS.md` 或 `CLAUDE.md` 指令文件并自动加载。
:::

### 第 2 步：让 AI 创建或覆盖文件（`write`）

**为什么**
需要新建文件，或者一次性整篇重写某个小文件时，AI 会调用 `write` 工具。

```text
帮我在项目根目录创建一个 hello.txt，内容写 "Hello OpenCode"
```

**你应该看到**：AI 调用 `write` 创建 `hello.txt`，并返回写入成功的提示。

::: details 📦 write 工具的参数与行为
- **参数**：`path`（目标文件路径，替代旧 `filePath`）和 `content`（完整文件内容）。
- **省心细节**：父目录不存在会自动创建；覆盖已有文件时会自动保留原有的 UTF-8 BOM。
- **权限与预览**：写入前会生成 diff 预览并校验 `edit` 权限（如果路径在当前工作区之外，会先触发 `external_directory` 审批）。
- **自动格式化**：写入完成后会自动运行你启用的 [代码格式化器](/5-advanced/18-formatters)（例如 Prettier、gofmt 等）。
:::

::: tip 💡 好习惯：改已有文件先让 AI 读一遍
`v2.5.1` 已经移除了 v1 时代「写入前必须先调用 `read`，否则直接报 `must read first`」的硬性限制。不过在实际改已有文件时，提醒 AI 先读再改依然是好习惯，能避免它凭印象覆盖掉已有代码。如果只是改其中几行，AI 会优先选下一步的 `edit`。
:::

<AdInArticle />

### 第 3 步：让 AI 精确编辑文件（`edit` 与 `patch`）

**为什么**
改已有代码时，`edit` 是主力工具。它不是靠「改第 18 行」这种容易串行的方式，而是通过查找原文片段 `oldString` 再替换成 `newString` 来精确定位。

```text
把 hello.txt 里的 "Hello OpenCode" 改成 "Hello World"
```

**你应该看到**：AI 调用 `edit`，用 `oldString: "Hello OpenCode"` 和 `newString: "Hello World"` 完成替换，并在界面里展示本次改动的 diff。

::: details 📦 edit 的三层匹配与行尾保真
**参数**：
- `path`：要修改的文件路径（替代旧 `filePath`）
- `oldString`：要查找替换的原始文本（不能为空，也不能和 `newString` 相同）
- `newString`：替换后的新文本
- `replaceAll`：是否替换文件里全部匹配项，默认 `false`（必须唯一匹配）

**三层匹配策略（v2.5.1 精简重构）**：
1. **精确匹配**：先在统一 LF 视图下做精确查找。
2. **排版字符容错**：如果没命中，自动忽略弯引号（`‘’“”`）、不同破折号（`–—−`）和特殊空格变体后重试。
3. **行尾空白容错**：仍未命中时，忽略每行末尾多余空格逐行匹配。

**行尾保真（不弄乱 LF / CRLF）**：
不管原文件是 Linux 的 LF、Windows 的 CRLF，还是混合换行符，`edit` 写回时都会按匹配区域自动保留原来的换行风格。只有当 `oldString` 和 `newString` 仅相差 `\r` 时，才会按精确字节去修改换行符本身。

**改不中时的智能提示**：
如果 `oldString` 没找到，且当前允许读取该文件，`edit` 会检查 `newString` 是不是已经在文件里了（防止重复编辑），或者把文件里最接近的最多 12 行连同行号返给 AI，方便它一次改对。写完同样会自动触发已启用的 [代码格式化器](/5-advanced/18-formatters)。
:::

**遇到「多处匹配」怎么办？**

当 `oldString` 在同一个文件里出现不止一次，而 `replaceAll` 又不是 `true` 时，`edit` 会拒绝盲改并报错：

```text
Found 3 matches for oldString, but expected exactly one.
Add more surrounding context to make oldString unique, or set replaceAll to true to replace every occurrence.
```

看到这个不用慌，AI 通常会立刻自己修正：要么多带几行上下文把位置锁唯一，要么在确实要批量改名时加上 `replaceAll: true`。

::: info 🤔 一次改很多文件用什么？`patch` 与已移除的 `multiedit`
OpenCode v1 里的 `multiedit` 工具在 v2 已经移除。现在除了多次调用 `edit` 或使用 `replaceAll: true`，OpenCode 还内置了支持多文件新增、修改、删除和移动的 **`patch`** 工具（参数 `patchText`）。

在 `v2.5.1` 中，OpenCode 会按模型自动切换，你不需要手动操心：
- 使用 **GPT-5+ 系列模型** 时，OpenCode 会自动启用 `patch` 并隐藏 `edit`/`write`；
- 使用 **其他模型**（如 Claude、Gemini、GLM、MiniMax、DeepSeek 等）时，自动启用 `edit`/`write` 并隐藏 `patch`。

不管模型用的是 `write`、`edit` 还是 `patch`，它们都统一归属 **`edit` 权限**管控。
:::

### 第 4 步：让 AI 执行命令（`shell`，原 `bash`）

**为什么**
跑单元测试、装依赖、看 `git status`、执行构建脚本，这些需要动用终端的活都交给 **`shell`** 工具。

在 OpenCode v2 里，这个工具正式从 v1 的 `bash` 更名为 **`shell`**（如果你手里有老的配置文件或权限规则，里面写的 `bash` 仍然向下兼容，加载时会自动映射为 `shell`）。

```text
帮我运行一下 git status
```

**你应该看到**：AI 调用 `shell` 工具执行 `git status`，并把当前仓库的改动状态整理出来。

::: details 📦 shell 工具的参数与运行机制
| 参数 | 必填 | 说明 |
| --- | --- | --- |
| `command` | 是 | 要执行的 Shell 命令字符串 |
| `workdir` | 否 | 指定工作目录，默认当前会话目录 |
| `timeout` | 否 | 超时毫秒数，默认 `120000`（2 分钟） |
| `background` | 否 | 设为 `true` 立即后台运行（适合开发服务器、长耗时构建），无需加 `&`，跑完自动通知 |

相比 v1 的 `bash`，`shell` 去掉了必填的 `description` 参数，新增了原生 `background` 后台运行支持。

**超时与输出保护**：
- **超时不白跑**：默认 2 分钟超时后，**前台命令会自动转入后台继续跑**，并回报 `shellID` 和输出日志路径，跑完后自动通知会话；原本就以 `background: true` 启动的命令超时后才会被停止。
- **大输出自动落盘**：当命令输出超过默认阈值（`2000` 行或 `50 KiB`，可在 `opencode.json` 用 `tool_output` 调整）时，OpenCode 会把完整输出保存到 `tool-output/`（默认保留 7 天），只给 AI 返回截断预览和完整文件路径。
- **环境注入**：执行时自动注入 `OPENCODE_SESSION_ID` 环境变量。

**安全与权限边界**：
- 内置 **可移植 Shell 扫描器（Portable shell scanner）** 静态拆解子命令和目录参数（不再依赖 `tree-sitter-bash`），一旦命令触及当前项目之外的目录，会触发 `external_directory` 审批。
- 遇到包含 `eval` 等动态写法、无法静态分析的命令时：如果你配置了任意 `shell` 的 `deny` 规则，OpenCode 会直接拒绝执行；没配 `deny` 时也会触发通配外部目录检查且不允许保存永久放行。
- 默认情况下，项目内的常规命令不会每条都弹窗打断你；跨工作区操作或命中你自定义的 `ask`/`deny` 规则时才会拦截确认。权限规则写法见 [5.5 权限管控](/5-advanced/05-permissions)。
:::

::: danger 🚫 不要让 AI 用 shell 做文件操作
这是日常最容易走偏的地方：`shell` 是用来跑命令的，不是用来替代读写和搜索工具的。

| ❌ 不要这样 | ✅ 应该这样 |
| --- | --- |
| 用 `cat` 读文件 | 用 `read` 工具 |
| 用 `echo > file` 写文件 | 用 `write` 工具 |
| 用 `sed` / `perl` 改文件 | 用 `edit`（或 `patch`）工具 |
| 用 `find` 找文件 | 用 `glob` 工具 |
| 用 `grep` / `rg` 搜内容 | 用 `grep` 工具 |

专用工具有权限细粒度校验、行尾保真、结果分页和自动格式化，直接用 `shell` 绕过这些保护很容易误伤文件。
:::

### 第 5 步：让 AI 搜索代码库（`glob` 与 `grep`）

**为什么**
项目一上几十上百个文件，AI 不可能把文件全读一遍。`glob` 和 `grep` 底层都由高速的 `ripgrep` 驱动，一个专找文件名，一个专搜文件内容。

**按文件名找文件（`glob`）**：

```text
帮我找出项目里所有的测试文件
```

**你应该看到**：AI 调用 `glob`（比如 `pattern: "**/*.test.ts"`），快速返回匹配的文件路径列表。

**按文件内容搜索（`grep`）**：

```text
帮我找出 src 目录下所有用到 console.log 的地方
```

**你应该看到**：AI 调用 `grep`，返回匹配的文件路径、行号和对应行预览。

| 你想做什么 | AI 会用什么 | 示例提示词 |
| --- | --- | --- |
| 找某个函数在哪被调用 | `grep` | 「搜索所有调用 `getUserData` 的地方」 |
| 找某类文件在哪 | `glob` | 「找出项目里所有的配置文件」 |
| 精确查找包含特殊符号的字符串 | `grep`（`literal: true`） | 「精确搜索字面量 `process.env.API_URL`」 |
| 列出某个目录结构 | `read`（目录模式）或 `glob` | 「列出 `src/components` 下所有 `.tsx` 文件」 |

::: details 📦 glob 与 grep 的参数、顺序和上限
**`glob` 参数**：
- `pattern`（必填）：通配模式，如 `"**/*.ts"`、`"src/**/*.tsx"`
- `path`（可选）：起始目录，默认当前目录
- `hidden`（可选）：是否包含隐藏文件与目录，默认 `false`
- `limit`（可选）：最大返回文件数，默认 `100`

**`grep` 参数**：
- `pattern`（必填）：正则表达式或纯文本（不能为空）
- `path`（可选）：要搜索的文件或目录，默认当前目录
- `include`（可选）：文件名过滤 glob，如 `"*.{ts,tsx}"`
- `literal`（可选）：设为 `true` 时按精确纯文本匹配而非正则，默认 `false`
- `caseSensitive`（可选）：是否区分大小写，默认 `true`
- `limit`（可选）：最大返回匹配行数，默认 `100`

**实用边界（v2.5.1 行为）**：
- **默认上限与超时**：`glob` 和 `grep` 默认最多返回 **`100` 条**（`DEFAULT_SEARCH_LIMIT`），单次搜索超时上限 **`30` 秒**（`DEFAULT_SEARCH_TIMEOUT_MS`）。结果超过上限时会在末尾提示截断。
- **返回顺序**：两者都按 `ripgrep` 流式遍历的顺序取前 `limit` 条，**不再按文件修改时间重排**。
- **忽略规则**：底层 `ripgrep` 默认遵守 `.gitignore` 且排除 `.git/**`（所以 `node_modules/`、`dist/` 不会刷屏）。如果想搜索被 `.gitignore` 忽略的目录，可以在项目根目录加一个 `.ignore` 文件放行。
- **超长行与字节预算**：`grep` 遇到超过 `2000` 字符的单行时，会以首个匹配位置为中心截取窗口；总输出还受 `50 KiB`（`tool_output.max_bytes`）预算保护。
:::

::: tip 搜索结果被截断时怎么帮 AI？
只要在提示词里收窄范围就行：
- 指定子目录：「只在 `src/auth` 目录下搜」
- 指定文件后缀：「只看 `.ts` 和 `.tsx` 文件」
- 让它搜纯文本或更具体的关键词，必要时也可以让它调大 `limit`
:::

### 第 6 步：让 AI 查网页与联网搜索（`webfetch` 与 `websearch`）

**为什么**
遇到刚升级的第三方库报错、需要核对官方文档，或者查实时信息时，AI 不必靠旧记忆硬猜，可以直接用 `webfetch` 和 `websearch`。

```text
帮我联网查一下 VitePress 最新的 cleanUrls 配置注意事项
```

**你应该看到**：AI 调用 `websearch` 找到相关页面，必要时再调用 `webfetch` 把官方文档抓成 Markdown 读给你看。

::: details 📦 webfetch 与 websearch 的能力边界
**`webfetch`（抓取指定网址）**：
- 参数：`url`（必须是 `http://` 或 `https://`，不允许在 URL 里嵌用户名密码）、`format`（`markdown` 默认 / `text` / `html`）、`timeout`（默认 `30` 秒，上限 `120` 秒）。
- 仅支持文本类响应（HTML、Markdown、纯文本、JSON、XML 等），上限 **`5 MiB`**，遇到网页图片或二进制文件会直接拒绝。
- 手动跟踪最多 **`10` 次** 重定向，每一跳都会重新检查 `webfetch` 拒绝规则，防跳转绕过。

**`websearch`（联网搜索，已转正）**：
- 在 `v2.5.1` 中，`websearch` 已经从实验功能转正为**默认内置工具**，**不再需要**像旧教程那样配置 `OPENCODE_ENABLE_EXA`。
- 参数只有一个 `query`。如果还没在 `opencode.json` 里选定搜索提供商，首次触发时会弹出确认卡片，让你选择允许（随机轮换内置提供商）、指定某个提供商，或者关闭联网搜索。
- 详细配置方法见 [5.23 Web 搜索](/5-advanced/23-web-search)。
:::

---

## 工具协作：AI 怎么组合干活

实际写代码时，AI 会自动把几个工具串成流水线。看 3 个日常高频场景：

**场景 1：批量重命名函数**

```text
你：把项目里所有 getUserData 改成 fetchUserInfo，顺便跑下测试

AI 的操作流程：
1. grep 搜索 "getUserData" → 找到所有出现位置
2. read 读取相关文件上下文，确认有没有同名干扰
3. edit（搭配 replaceAll: true）或 patch 完成替换，并自动触发格式化
4. shell 运行测试命令验证改动是否通过
```

**场景 2：定位一个陌生报错**

```text
你：登录后没有跳转到首页，帮我查一下

AI 的操作流程：
1. glob 找登录与路由相关文件
2. grep 搜 "login"、"redirect" 或 "navigate"
3. read 读核心逻辑文件，还原执行链路
4. 定位根因，必要时用 websearch / webfetch 查框架路由版本差异
```

**场景 3：接入不熟悉的新库**

```text
你：给当前项目加上某个库的新特性，按最新官方文档来

AI 的操作流程：
1. websearch 搜索最新文档页
2. webfetch 把文档页抓成 Markdown 精读用法
3. read 查看 package.json 和项目入口文件
4. shell 安装依赖，write / edit 写入代码，再跑构建验证
```

---

## 检查点 ✅

> 全部心里有数就可以进入下一课

- [ ] 知道 `read` 既能读文件（单页 2000 行 / 50 KiB）也能读目录和图片/PDF/音视频，不再有单独的 `list` 工具
- [ ] 知道 `write` / `edit` 用 `path` 参数，GPT-5+ 系列会自动切用 `patch` 批量改文件，三者共用 `edit` 权限
- [ ] 知道终端工具在 v2 已更名为 `shell`（老配置里的 `bash` 仍兼容），超时默认 2 分钟且前台命令会自动转后台
- [ ] 知道不应该让 AI 用 `shell` 里的 `cat` / `sed` / `find` 代替专用文件工具
- [ ] 知道 `glob` 搜文件名、`grep` 搜内容（默认各 100 条上限、30 秒超时），`websearch` 已转正可直接联网

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| AI 提示 `File not found` | 文件路径或拼写有误 | `read` 会给出最多 3 个相近文件名建议，核对路径后告诉 AI |
| AI 提示 `Found N matches for oldString` | `edit` 的目标片段在文件里出现了多次 | 正常安全拦截，AI 会补更多上下文，或改用 `replaceAll: true` |
| AI 提示 `Could not find oldString` | 文件内容和 AI 记住的不一致（如缩进有差异） | `edit` 会自动附带最接近的几行提示，或让 AI 先 `read` 最新内容再改 |
| 提示 `Output truncated` 或输出被截断 | 文件超过 2000 行 / 50 KiB，或 `shell` 输出超限 | 正常保护机制：读文件时 AI 会用 `offset` 翻页；命令完整输出已落盘，AI 可按需查看 |
| 耗时较长的命令 2 分钟后提示转入后台 | `shell` 默认超时 2 分钟，前台命令超时会自动转后台继续执行 | 别重复再跑一遍，等后台跑完自动通知；或提醒 AI 一开始就加大 `timeout` / 用后台模式 |
| `glob` 或 `grep` 搜不到 `dist/`、`build/` 里的文件 | 底层 `ripgrep` 默认遵守 `.gitignore` | 这是正常降噪；确实要搜可在项目根目录放 `.ignore` 文件写 `!dist/` 放行 |
| AI 抓取网页图片链接失败或提示 `webfetch` 不可用 | `v2.7.0` 起独立 `webfetch` 工具已移除，网页抓取统一迁入 Code Mode `fetch()`（仍受 `webfetch` 权限控制，且自定义 Agent 若禁用 `execute` 会无法直接抓取）；同时文本网页抓取不拉取图片 | 本地图片直接拖进对话或用 `read` 读取，详见 [2.1d 多模态对话与交互式发布](/2-daily/01d-images)；权限调整见 [5.5 权限与安全](/5-advanced/05-permissions) |
| AI 偷懒用 `cat` 或 `sed` 操作文件 | 提示词太偏向终端命令行风格 | 直接提醒它「用 `read` / `edit` 工具操作，别用 `shell`」 |

---

## 本课小结

OpenCode `v2.5.1` 日常最常用的核心工具一览：

| 工具 | 作用 | 记忆点 |
| --- | --- | --- |
| `read` | 读文件、目录与多模态媒体 | 单页 2000 行 / 50 KiB，支持目录分页与图片/PDF/音视频（20 MiB 上限），取代原 `list` |
| `write` | 新建或覆写文件 | 参数 `path`，自动建父目录、留 BOM，写完自动格式化 |
| `edit` / `patch` | 精确替换 / 批量多文件补丁 | `edit` 具备三层容错与行尾保真；GPT-5+ 自动切 `patch`；原 `multiedit` 已移除 |
| `shell`（原 `bash`） | 执行终端命令 | 默认 2 分钟超时转后台，原生 `background`，旧权限名 `bash` 向下兼容 |
| `glob` | 按通配模式搜文件名 | 底层 `ripgrep`，默认上限 100 条、不含隐藏文件 |
| `grep` | 按正则或纯文本搜文件内容 | 底层 `ripgrep`，支持 `literal` 纯文本匹配，默认上限 100 条、50 KiB 预算 |
| Code Mode `fetch()` / `websearch` | 抓取网页 / 联网搜索 | `websearch` 已转正无需 `OPENCODE_ENABLE_EXA`；`v2.7.0` 起独立 `webfetch` 已迁入 Code Mode `fetch()`（仍受 `webfetch` 权限保护） |

记住三条实用习惯：
1. **专用工具优先于 `shell`**：读、写、改、搜交给专用工具，终端只跑命令。
2. **截断和拦截都是保护**：大文件自动分页、多处匹配拒绝盲改、超时命令转入后台，看到提示不必慌。
3. **想深挖工具和权限看进阶课**：完整内置工具全景、Code Mode 沙箱通道与 `permissions` 细粒度规则都在 [5.17 内置工具](/5-advanced/17-tools)。

---

## 下一课预告

> 下一课我们学习 **[2.1d 多模态对话与交互式发布](/2-daily/01d-images)**。
>
> 你会学到：
> - 把截图直接粘贴给 AI 排错，以及 Linux 剪贴板图片粘贴配置
> - 引用本地图片、PDF 与音视频文件让 AI 分析，以及媒体防超限恢复机制
> - 用原生 `generate_image` 直接画图，并用交互式 Artifacts 一键发布可浏览网页

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 内置工具与插件总注册表 | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/internal.ts#L214-L289) | 214-289 |
| 按模型路由策略（GPT-5+ 切换 `patch`） | [`packages/core/src/tool/model-policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/model-policy.ts#L1-L38) | 1-38 |
| `read` 工具定义、参数与说明 | [`packages/core/src/tool/plugin/read.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/read.ts#L18-L44) | 18-44 |
| `read` 路径缺失与相似文件名推荐 | [`packages/core/src/tool/plugin/read.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/read.ts#L282-L333) | 282-333 |
| `read` 分页、超长行摘要与媒体常量 | [`packages/core/src/tool/read-filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/read-filesystem.ts#L12-L21) | 12-21 |
| `read` 目录分页与排序实现 | [`packages/core/src/tool/read-filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/read-filesystem.ts#L357-L373) | 357-373 |
| 媒体魔数嗅探与支持的音视频格式 | [`packages/core/src/mime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mime.ts#L9-L76) | 9-76 |
| `write` 工具定义与参数 | [`packages/core/src/tool/plugin/write.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/write.ts#L15-L68) | 15-68 |
| 统一写入流程（权限、BOM、格式化） | [`packages/core/src/file-write.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-write.ts#L62-L102) | 62-102 |
| `edit` 工具定义与参数 | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/edit.ts#L19-L35) | 19-35 |
| `edit` 三层匹配与行尾保真实现 | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/edit.ts#L43-L204) | 43-204 |
| `edit` 未命中上下文提示（`missHint`） | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/edit.ts#L215-L257) | 215-257 |
| `edit` 未找到与多处匹配报错 | [`packages/core/src/tool/plugin/edit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/edit.ts#L351-L368) | 351-368 |
| `patch` 多文件补丁工具定义 | [`packages/core/src/tool/plugin/patch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/patch.ts#L20-L76) | 20-76 |
| `shell` 工具定义、参数与默认超时 | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L81) | 33-81 |
| Portable shell 权限扫描器 | [`packages/core/src/shell/permissions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/shell/permissions.ts#L9-L63) | 9-63 |
| 通用输出截断与落盘保留期常量 | [`packages/core/src/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool-output.ts#L13-L16) | 13-16 |
| `glob` 工具定义与截断输出 | [`packages/core/src/tool/plugin/glob.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/glob.ts#L16-L43) | 16-43 |
| `grep` 工具定义与字节预算截断 | [`packages/core/src/tool/plugin/grep.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/grep.ts#L17-L75) | 17-75 |
| `ripgrep` 底层执行与 `MAX_LINE_CHARS` | [`packages/core/src/ripgrep.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/ripgrep.ts#L212-L323) | 21-22、212-323 |
| 搜索默认上限与 30 秒超时常量 | [`packages/core/src/filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/filesystem.ts#L68-L85) | 68-85 |
| 搜索超时与截断包装（`bounded`） | [`packages/core/src/tool/search.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/search.ts#L22-L34) | 22-34 |
| `webfetch` 参数、5 MiB 限制与重定向校验 | [`packages/core/src/tool/plugin/webfetch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/webfetch.ts#L13-L107) | 13-107 |
| `websearch` 参数与交互式提供商选择 | [`packages/core/src/tool/plugin/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/websearch.ts#L13-L155) | 13-155 |
| v1 工具与权限名兼容映射（`bash` → `shell`） | [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L29-L41) | 29-41 |
| 默认 Agent 权限规则（`.env` 询问保护） | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L61) | 48-61 |

**关键常量**：
- `MAX_READ_LINES = 2_000` / `MAX_READ_BYTES = 50 * 1024` / `EXCERPT_CHARS = 2_000`：`read` 单页与超长单行摘要上限
- `MAX_MEDIA_INGEST_BYTES = 20 * 1024 * 1024`：`read` 单个媒体文件上限 20 MiB
- `DEFAULT_TIMEOUT_MS = 120_000`：`shell` 默认超时 2 分钟
- `ToolOutput.MAX_LINES = 2_000` / `ToolOutput.MAX_BYTES = 50 * 1024` / `ToolOutput.RETENTION = 7d`：通用工具输出截断与落盘保留期
- `DEFAULT_SEARCH_LIMIT = 100` / `DEFAULT_SEARCH_TIMEOUT_MS = 30_000`：`glob` 与 `grep` 默认结果条数与 30 秒超时
- `Ripgrep.MAX_LINE_CHARS = 2_000`：`grep` 单行预览窗口长度
- `MAX_RESPONSE_BYTES = 5 * 1024 * 1024` / `MAX_REDIRECTS = 10`：`webfetch` 响应体上限与最大重定向次数

**关键函数**：
- `matchView()` / `withRegionEndings()`：`edit` 工具的三层匹配（精确 → 排版字符容错 → 行尾空白容错）与 LF/CRLF 行尾保真
- `missHint()`：`edit` 未找到匹配时检查是否已应用或返回最接近上下文
- `ShellPermissions.requests()`：`shell` 的可移植静态命令扫描与外部目录权限校验
- `ConfigMigrateV1.normalizeAction()`：将 v1 的 `bash`、`task`、`write`/`patch`/`apply_patch` 权限动作兼容映射到 v2 动作名

</details>
