---
title: "管理你的 AI 环境"
subtitle: "掌控模型、账单与身份"
course: "OpenCode 中文实战课"
stage: "第二阶段"
lesson: "2.5"
duration: "10 分钟"
practice: "5 分钟"
level: "新手"
description: "对齐 OpenCode v2.5.1：用 opencode models 查可用模型、opencode stats 看 Token 与费用、opencode auth 管理账号凭证，并弄清新模型没出现时该怎么刷新。"
tags:
  - "命令行"
  - "统计"
  - "模型管理"
  - "账单"
prerequisite:
  - "1.4 连接模型"
---

# 管理你的 AI 环境

> 本课对齐 OpenCode `v2.5.1`。这几个命令的参数和 v1 时代出入不小，旧用法都会单独标出来。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/2-daily/env-management-notes.mini.webp" alt="管理你的 AI 环境学霸笔记" data-zoom-src="/images/2-daily/env-management-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 👀 不进 TUI 也能快速查到有哪些模型可用
- 💰 知道自己用了多少 Token、花了多少钱，哪个模型最烧钱
- 🔑 清楚自己登录了哪些账号，能切换也能登出
- 🔄 新配的模型没出现时，知道怎么让它刷新

---

## 1. 查看可用模型

当你配置了多个提供商（比如同时用了智谱和 Claude），或者刚添加了新 Key，你可能会问："我现在到底能用哪些模型？"

### 终端命令：`opencode models`

在终端直接运行：

```bash
opencode models
```

你会看到类似这样的列表：

```text
anthropic/claude-haiku-4-5
anthropic/claude-sonnet-5-5
zhipuai-coding-plan/glm-5.3
zhipuai-coding-plan/glm-5.4
...
```

每一行是一个**模型 ID**（格式为 `提供商/模型名`），按字母排序。实际内容取决于你连接了哪些提供商。

::: warning v1 的三个用法在 v2.5.1 里没有了
`opencode models` 现在不带任何参数（只认全局的 `--standalone` 和 `--server`），输出也只有 ID。

| v1 旧用法 | v2.5.1 现状 | 改成 |
| --- | --- | --- |
| `opencode models anthropic` | 不接受提供商参数 | `opencode models \| grep ^anthropic/` |
| `opencode models --verbose` | 没有 `--verbose` | 看完整字段用 `opencode api get`（见下） |
| `opencode models --refresh` | 没有 `--refresh` | 见「模型没刷新出来怎么办」 |
:::

### 只看某一家

列表太长眼花缭乱？用 `grep` 过滤就行：

```bash
# 只看 Anthropic 的模型
opencode models | grep ^anthropic/
```

### 查单价

v2.5.1 的命令行不再直接打印价格。需要 `cost`、`limit` 这些完整字段时，直接问服务端的模型接口：

```bash
opencode api get "/api/model?location[directory]=$PWD"
```

返回的是一个 JSON 数组，每个元素对应一个模型，里面有 `cost`、`limit`、`capabilities`、`variants` 等字段。

### 模型没刷新出来怎么办

::: tip 💡 为什么我配了 Key 却没看到模型？
v2.5.1 里模型目录由后台服务维护，列表走一层共享缓存（默认 10 分钟内算新鲜），切换账号时会强制刷新。你刚改了配置或刚加了新凭证，列表可能还没跟上。
:::

`opencode models` 自己没有 `--refresh`，从轻到重有三种办法：

```bash
# 1. 重载配置，不重启服务。成功后会打印 Configuration reloaded
opencode reload

# 2. 还不行，就重启后台服务
opencode service restart
```

已经开着 TUI 的话，在里面输入 `/reload` 也一样。

### 关键一步：把心仪的模型设为默认

查到了想用的模型 ID（例如 `zhipuai-coding-plan/glm-5.4`），总不能每次都手敲吧？

注意 v2.5.1 的根命令 `opencode` **没有** `--model` 参数，默认模型要写进配置。打开 `~/.config/opencode/opencode.json`（项目级就放在项目根目录，`opencode.jsonc` 也认）：

```json
{
  "model": "zhipuai-coding-plan/glm-5.4"
}
```

这样下次直接输入 `opencode`，新会话默认就用它。只想单次指定，用 `run` 子命令：

```bash
opencode run -m zhipuai-coding-plan/glm-5.4 "解释一下这个仓库"
```

---

## 2. 算算账：查看使用统计

"我今年写代码用了多少钱？""Claude 和 GLM 哪个我用得多？"

### 终端命令：`opencode stats`

```bash
opencode stats
```

不带参数时，v2.5.1 统计的是**今年至今、所有项目**。你会看到一张带活跃日历的概览（示意，数字为示例）：

```text
opencode stats · 2026 so far · all projects

activity
        Oct Nov Dec
Mo ·░▒░▓░▒▓░░▒▒▓
Tu ░▒░▒▓▒▒▓▒░▒▓▓
We ░░▒▓▓▒▒▓▓▒▒▓▓
Th ▒▒▓▓▓▓▓▓▒▓▓█
Fr ▒▒▓▓▓▓▓█▒▓▓█
Sa ·░░▒░▒░▒░░▒▒
Su ··░░░░▒░░░▒

   less ·░▒▓█ more

948 sessions · 128 subagents
30.6k prompts · 61.1k steps · 1.2b tokens
98.5% tool success · 148 active days · best streak 12 days

opencode.ai
```

### 全部参数

| 参数 | 作用 |
| --- | --- |
| `--days <N>` | 最近 N 天；`0` 和 `1` 都表示「今天」 |
| `--year <YYYY>` | 某个自然年 |
| `--all` | 全部历史 |
| `--project <id>` | 按项目筛选，`.` 表示当前项目 |
| `--models` | 显示模型用量明细 |
| `--tools` | 显示工具可靠性明细 |
| `--cost` | 显示费用和 Token 明细 |
| `--full` | 显示所有明细区块 |
| `--limit <N>` | 明细区块显示几行，默认 5 |
| `--json` | 输出 JSON，方便脚本处理 |

`--days`、`--year`、`--all` 三选一，不能一起用。

### v1 旧用法对照

| v1 旧用法 | v2.5.1 现状 | 改成 |
| --- | --- | --- |
| `opencode stats --models 5` | `--models` 是开关，不接数字 | `opencode stats --models --limit 5` |
| `opencode stats --tools 5` | `--tools` 是开关，显示的是工具可靠性 | `opencode stats --tools --limit 5` |
| `opencode stats --project ""` | v2.5.1 用 `.` 表示当前项目，空字符串不代表任何项目 | `opencode stats --project "."` |
| 默认显示历史总账 | 默认是「今年至今」 | 历史总账加 `--all` |
| `--days 1` 表示过去 24 小时 | `--days 0` 和 `--days 1` 都是「今天」 | 过去 7 天用 `--days 7` |

<AdInArticle />

### 关键指标解读

对于新手来说，先看懂这几个数字就够了：

1. **sessions / subagents**：主会话数和子代理会话数。
2. **prompts / steps / tokens**：你发了几条消息、模型跑了几步、总共用了多少 Token。
3. **tool success**：工具调用的成功率。数字明显偏低时，去 `--tools` 里看是哪个工具在报错。
4. **active days / best streak**：活跃天数和最长连续使用天数。

统计范围由参数决定：默认今年年初到现在，`--all` 是历史总计，`--days 7` 是最近 7 天（含今天）。

### 看花了多少钱：`--cost`

```bash
opencode stats --cost
```

输出如下（示意，数字为示例）：

```text
2026 so far · all projects

COST & TOKENS
  cost                $1232.56
  input               530.6m
  output              9.9m
  reasoning           12.3m
  cache read          703m
  cache write         6.2m
  cached input        56.7%
```

- **cost**：按模型单价估算的美元费用。包月类模型在目录里单价是 0，所以会显示 `$0.00`。
- **input / output / reasoning**：输入、输出和推理各用了多少 Token。输入量大但便宜，输出量小但贵。
- **cache read / cache write**：上下文缓存的读取和写入量。
- **cached input**：输入里有多少来自缓存读取，越高说明缓存省得越多。

### 谁是吃 Token 大户：`--models`

```bash
# 按 Token 用量从高到低，取前 5 个模型（默认）
opencode stats --models

# 看 Top 10
opencode stats --models --limit 10

# 历史总账
opencode stats --all --models
```

输出示意（数字为示例）：

```text
MODELS
model                                 tokens       steps        cost
anthropic/claude-sonnet-5-5             1.1b       45.2k     $980.12
anthropic/claude-haiku-4-5              210m       12.8k       $0.00
zhipuai-coding-plan/glm-5.4            96.4m        5.1k       $0.00

+2 more models
```

哪个模型又贵又用得多，一眼就能看出来。

::: tip 💡 省钱思路
把量大、重复性高的活交给包月或便宜的模型，贵的按量模型留给最难的问题。定期看一眼这张表，比月底看账单要从容得多。
:::

### 工具靠不靠谱：`--tools`

```bash
opencode stats --tools
```

输出示意（数字为示例）：

```text
TOOL RELIABILITY
tool                                   calls       error         p50
read                                   21.1k       0.52%        12ms
bash                                   11.9k       1.10%        1.2s
edit                                    8.7k       0.31%        45ms
write                                   5.2k       0.84%        38ms
grep                                    3.7k       0.27%         9ms

50.6k finished calls · 128 unfinished
+2 more tools
```

每个工具列出调用次数、错误率和耗时中位数（p50）。`read` 通常排第一，说明 AI 花了大量功夫在读代码。

### 只看当前项目：`--project .`

```bash
opencode stats --project "."
```

第一行会从 `all projects` 变成 `current project`。`.` 是「当前目录所属的项目」，也可以直接写项目 ID。

::: info 什么算一个「项目」
v2.5.1 不再有 v1 那种所有普通文件夹共用的「全局账单」。它这样给项目定 ID：

- **Git 仓库**：优先用远程地址算哈希；没有远程，用 Git 目录里缓存的 ID；再没有，用最早一次提交的哈希。
- **普通文件夹**（没有 `.git`），或一次提交都没有的空仓库：用文件夹的规范路径算哈希。

所以普通文件夹天生就是独立项目，不用先 `git init`。之后你给文件夹加了 Git 并提交，项目 ID 会换成基于提交或远程的那个，OpenCode 会把这个目录下原来的会话迁到新项目名下，账单不会丢。
:::

### 只看最近几天：`--days`

```bash
# 今天零点到现在
opencode stats --days 0

# 最近 7 天（含今天）
opencode stats --days 7

# 最近 7 天里，当前项目都用哪些模型
opencode stats --days 7 --project "." --models
```

v2.5.1 的统计按**消息的创建时间**筛选：时间范围内产生的消息才计入 Token 和费用，所以 `--days 7` 就是这 7 天新增的消耗。

---

## 3. 查户口：管理身份凭证

随着时间推移，你可能试过很多模型，配置了很多 Key。现在你的 OpenCode 里到底存了哪些凭证？

### 查看凭证列表

```bash
opencode auth list
```

你会看到三列：集成名称、来源、类型（示意）：

```text
Anthropic             default                     stored
Zhipu AI Coding Plan  ZHIPU_API_KEY               environment
```

- **来源**：已保存账号的标签（默认是 `default`，可以改），或者环境变量的名字。
- **类型**：`stored` 是保存过的账号（API Key、OAuth 等），`environment` 是从环境变量读到的。

想让脚本处理，加 `--format json`。

::: info 凭证存在哪里？
v2.5.1 把凭证存进了 SQLite 数据库，不再是 v1 的 `auth.json`。数据库路径这样查：

```bash
opencode debug paths db
```

通常是 `~/.local/share/opencode/opencode.db`。v1 遗留的 `auth.json` 会在数据库迁移时自动导入一次，之后的改动只写数据库。
:::

::: warning ⚠️ 安全提示
凭证在数据库里以 JSON 文本存放，没有额外加密。请保护好你的电脑和这个文件，不要把它上传到公开的代码仓库。管理凭证请用 `auth` 命令或 TUI 的 `/connect`，不要手动改数据库。
:::

### `auth` 全家桶

v2.5.1 的 `opencode auth` 一共 6 个子命令：

| 命令 | 作用 |
| --- | --- |
| `opencode auth login [target]` | 连接一个集成。不带参数会弹出选择列表；`--method` 指定登录方式，如 `--method key` |
| `opencode auth list` | 列出已连接的集成 |
| `opencode auth switch [target] [credential]` | 切换某个集成的当前账号 |
| `opencode auth logout [target] [credential]` | 删除保存的账号 |
| `opencode auth export [target]` | 把凭证打印成 JSON，**包含密钥** |
| `opencode auth import [file]` | 导入 `export` 的输出；省略文件则从标准输入读 |

```bash
# 连接 Anthropic，用 API Key 的方式
opencode auth login anthropic --method key

# 同一个提供商存了工作号和个人号，切到工作号
opencode auth switch anthropic work

# 个人号不用了，删掉
opencode auth logout anthropic work

# 换电脑：导出再导入
opencode auth export anthropic > credentials.json
opencode auth import credentials.json
```

三个容易误会的地方：

- **没有 `opencode auth account` 这个子命令**。源码里的 `auth/account.ts` 只是 `switch` 和 `logout` 共用的账号选择器。
- **`environment` 类型登出不了**。它来自环境变量，想断开就去掉对应的环境变量。
- **`opencode login` 是 `auth login` 的隐藏别名**，效果一样。

连接提供商的完整流程（各家怎么拿 Key）见 [1.4 连接模型](../1-start/04-connect)。

### 登出 / 删除凭证

如果某个旧 Key 泄露了或者过期了：

```bash
opencode auth logout
```

然后按提示先选集成、再选账号，标着 `(active)` 的就是当前在用的那个。

---

## 4. TUI 里的对应操作

以上都是在**终端**（不进入 OpenCode 界面）时的操作。如果你已经在 OpenCode 里了，也有对应的斜杠命令：

| 你想做什么 | 终端命令 | TUI 斜杠命令 |
| --- | --- | --- |
| 切换当前会话的模型 | `opencode run -m <id>`（单次运行） | `/models`（或 `Ctrl+X` 再按 `m`） |
| 连接账号 | `opencode auth login` | `/connect`（别名 `/login`、`/auth`） |
| 看用量概览 | `opencode stats` | `/stats` |
| 看套餐额度 | 无 | `/usage` |
| 看 MCP 服务状态 | `opencode mcp list` | `/status`（或 `Ctrl+X` 再按 `s`） |
| 重载配置 | `opencode reload` | `/reload` |
| 退出程序 | `Ctrl+C` | `/exit`（别名 `/quit`、`/q`） |

::: info 别把这几个搞混
- `/models` 不仅能看，还能**直接切换**当前会话的模型。
- `/stats` 是今年至今的用量海报，按 `Esc` 返回。
- `/usage` 看的是 OpenCode Console 这类套餐的限额，不是你自己的 Token 账单。
- `/status` 显示的是 MCP 服务器的连接状态，不是用量。
:::

全部斜杠命令见 [命令速查](../appendix/commands)，命令行参数见 [CLI 参考](../appendix/cli)。

---

## 检查点 ✅

- [ ] 运行 `opencode models`，确认看到了你配置的模型
- [ ] 运行 `opencode stats`，看了一眼自己的 Token 消耗（是不是比想象中少？）
- [ ] 运行 `opencode stats --cost`，看看花了多少钱
- [ ] 运行 `opencode stats --models --limit 5`，找到吃 Token 最多的模型
- [ ] 运行 `opencode auth list`，清理掉不需要的旧凭证

---

## 下一课预告

> 下一课我们学习 **[2.6 Git 入门](./06-git-basics)**。
>
> 你会学到：
> - 用 commit 记录"可回到的存档点"
> - 把本地仓库同步到 GitHub
> - 为什么 Git 能让某些撤销/回滚更可靠

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `opencode models` 命令定义（无参数）与实现 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L349-L352) / [`handlers/models.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/models.ts#L10-L25) | 349-352 / 10-25 |
| 根命令参数（无 `--model`），`run` 与 `mini` 的 `-m` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L73-L93) / [`commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L410-L450) | 73-93 / 410-450 |
| `opencode api` 原始请求（方法加路径） | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L133-L149) / [`handlers/api.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/api.ts#L80-L94) | 133-149 / 80-94 |
| 服务端按 `location[directory]` 或请求头确定目录 | [`packages/server/src/location.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/location.ts#L57-L65) | 57-65 |
| `opencode reload` 命令定义、实现与服务端处理 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L564-L567) / [`handlers/reload.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/reload.ts#L9-L20) / [`packages/server/src/handlers/location.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/handlers/location.ts#L22-L24) | 564-567 / 9-20 / 22-24 |
| 模型列表共享缓存（默认 10 分钟内算新鲜，切换账号时强制刷新） | [`packages/core/src/shared-cache.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/shared-cache.ts#L9-L9) / [`packages/core/src/plugin/provider/refresh.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/refresh.ts#L41-L99) | 9 / 41-99 |
| 顶层 `model` 配置解析与设为默认模型 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L223-L226) / [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/provider.ts#L109-L117) | 223-226 / 109-117 |
| `opencode stats` 全部参数定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L353-L383) | 353-383 |
| `opencode stats` 参数互斥、项目筛选与请求 | [`packages/cli/src/commands/handlers/stats.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/stats.ts#L12-L56) | 12-56 |
| 统计概览渲染与时间范围（默认今年至今） | [`packages/cli/src/commands/handlers/stats.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/stats.ts#L92-L160) | 92-160 |
| 费用、模型、工具三个明细区块的渲染 | [`packages/cli/src/commands/handlers/stats.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/stats.ts#L193-L274) | 193-274 |
| 统计聚合口径（按消息创建时间筛选） | [`packages/core/src/session/stats.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/stats.ts#L81-L186) / [`stats.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/stats.ts#L309-L346) | 81-186 / 309-346 |
| 统计结果结构 | [`packages/schema/src/session-stats.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/session-stats.ts#L51-L67) | 51-67 |
| 项目 ID 识别（远程地址、缓存、根提交、目录哈希） | [`packages/core/src/project.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/project.ts#L146-L146) / [`project.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/project.ts#L330-L396) / [`project.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/project.ts#L439-L482) | 146 / 330-396 / 439-482 |
| 项目归属变化时迁移会话 | [`packages/core/src/session/projector.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/projector.ts#L911-L955) | 911-955 |
| `opencode auth` 子命令定义与隐藏别名 `opencode login` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L189-L257) | 189-257 |
| `auth list` 输出格式 | [`packages/cli/src/commands/handlers/auth/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/list.ts#L19-L51) | 19-51 |
| `auth login` 流程 | [`packages/cli/src/commands/handlers/auth/login.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/login.ts#L43-L137) | 43-137 |
| `auth logout` 与 `auth switch` | [`packages/cli/src/commands/handlers/auth/logout.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/logout.ts#L19-L39) / [`auth/switch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/switch.ts#L19-L39) | 19-39 / 19-39 |
| 共用的账号选择器（非子命令），环境变量连接不可登出 | [`packages/cli/src/commands/handlers/auth/account.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/account.ts#L7-L74) | 7-74 |
| `auth export` 与 `auth import` | [`packages/cli/src/commands/handlers/auth/export.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/export.ts#L10-L23) / [`auth/import.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/import.ts#L13-L52) | 10-23 / 13-52 |
| 凭证表结构与读写（SQLite） | [`packages/core/src/credential/sql.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/credential/sql.ts#L5-L14) / [`packages/core/src/credential.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/credential.ts#L191-L244) | 5-14 / 191-244 |
| 旧 `auth.json` 在数据库迁移时导入 | [`packages/core/src/database/migration/20260805200742_import_legacy_credentials.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/database/migration/20260805200742_import_legacy_credentials.ts#L34-L42) | 34-42 |
| 数据库路径与 `opencode debug paths` | [`packages/cli/src/database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/database-path.ts#L4-L13) / [`packages/cli/src/commands/handlers/debug/paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) | 4-13 / 8-23 |
| TUI 斜杠命令 `/models`、`/usage` | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L931-L994) | 931-994 |
| TUI 斜杠命令 `/connect`、`/status` | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1047-L1088) | 1047-1088 |
| TUI 斜杠命令 `/reload`、`/exit` | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1130-L1145) / [`app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1204-L1210) | 1130-1145 / 1204-1210 |
| TUI `/stats` 页面（今年至今）与命令注册 | [`packages/tui/src/feature-plugins/system/stats.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/system/stats.tsx#L140-L215) | 140-215 |
| TUI `/status` 对话框（MCP 服务状态） | [`packages/tui/src/component/dialog-status.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-status.tsx#L6-L49) | 6-49 |
| TUI `/usage`（Console 套餐限额）与 Leader 键、快捷键 | [`packages/tui/src/component/usage.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/usage.tsx#L28-L61) / [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L41-L48) / [`keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L103-L103) / [`keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L169-L169) | 28-61 / 41-48 / 103 / 169 |
| 官方文档（同 tag）：`auth` 账号管理与凭证存储 | [`services/site/src/docs/content/cli/providers.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/cli/providers.mdx#L112-L142) | 112-142 |
| 官方文档（同 tag）：`auth`、`models`、`stats`、`reload` 命令说明 | [`services/site/src/docs/content/cli/commands.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/cli/commands.mdx#L171-L234) / [`commands.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/cli/commands.mdx#L330-L372) / [`commands.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/cli/commands.mdx#L497-L503) | 171-234 / 330-372 / 497-503 |

**关键常量**：
- `interval = Duration.minutes(10)`（`packages/core/src/shared-cache.ts`）：共享缓存（含模型列表）的默认新鲜期
- `"stored"` / `"environment"`（`packages/cli/src/commands/handlers/auth/list.ts`）：`auth list` 的两种连接类型
- `LeaderDefault = "ctrl+x"`（`packages/tui/src/config/keybind.ts`）：TUI 的 Leader 键

**关键函数**：
- `statsRange()`：把 `--days`、`--year`、`--all` 换算成时间范围和标题
- `renderStats()`：依次输出活跃日历、概览和 `--cost`、`--models`、`--tools` 明细
- `SessionStats.get()`：按消息创建时间窗口聚合会话、Token、费用和工具调用
- `gitDiscover()` / `directoryID()`：推导项目 ID
- `chooseIntegration()` / `chooseCredential()`：`auth switch` 与 `auth logout` 共用的账号选择器

</details>
