---
title: "OpenCode 配置基础：opencode.json 与 cli.json 9 层加载全解"
subtitle: "opencode.json 核心配置"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.1a"
duration: "20 分钟"
level: "进阶"
description: "学习 OpenCode v2 配置基础：分清 opencode.json 与 cli.json 的职责，搞清 9 层加载顺序与合并规则，用 v2 原生键名写对 model、providers、permissions、mcp.servers，并用 opencode debug config 校验配置来源。"
tags:
  - "配置"
  - "JSON"
  - "基础"
prerequisite:
  - "2.1 界面与基础操作"
---

# 5.1a 配置基础

> 通过 `opencode.json` 配置文件，控制 OpenCode 的核心行为。本课对齐 OpenCode `v2.5.1` 源码，旧版 v1 的写法会单独标出来。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/config-basics-notes.mini.webp" alt="配置基础学霸笔记" data-zoom-src="/images/5-advanced/config-basics-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 分清 `opencode.json(c)` 和 `~/.config/opencode/cli.json` 各管什么，不再把主题写错地方
- 说清配置的加载顺序，知道哪个文件说了算
- 用 v2 原生键名写模型、Provider、权限、MCP 这些常用配置
- 用 `{env:}` 和 `{file:}` 把密钥挪出配置文件
- 用 `opencode debug config` 查出最终生效的配置来自哪里

---

## 你现在的困境

- 网上抄来的配置贴进去不生效，不知道是键名写错了，还是被别的文件盖掉了
- API Key 不想明文写在配置里
- 升级到 v2 之后，旧配置里的 `provider`、`permission`、`small_model` 还能不能用，心里没底

---

## 什么时候用这一招

- 当你需要：让 OpenCode 记住模型、Provider、权限这些设置，换终端、重开 session 也不用重配
- 而且不想：每次启动都手动设一遍

---

## 两套配置文件，各管各的

OpenCode v2 把配置拆成两套文件：

| 配置文件 | Schema 地址 | 作用域 | 用途 |
| --- | --- | --- | --- |
| `opencode.json` / `opencode.jsonc` | `https://opencode.ai/config.json` | 全局 + 项目逐层覆盖 + 受管策略 | 模型、Provider、Agent、权限、MCP、插件、压缩、自动化等服务端/项目配置 |
| `~/.config/opencode/cli.json` | `https://opencode.ai/v2/cli.json` | 仅全局（无项目级 `cli.json`） | 主题、快捷键、思考/工具折叠粒度、提醒音效、Diff 视图、标签栏等终端与 TUI 偏好 |

两套文件都支持保存后热重载，改完不用重启。需要强制重载时，在 TUI 中运行 `/reload`，或在终端执行 `opencode reload`。

::: info `theme` 和 `keybinds` 写进 `cli.json`，不要写进 `opencode.json`
主题、快捷键这类只影响终端界面的设置，在 `v2.5.1` 里全部归 `~/.config/opencode/cli.json`：

- 写在主配置 `opencode.json` 顶层的 `theme`、`keybinds`、`tui` 会被直接忽略。主配置的 Schema 里没有这三个键，多余字段静默丢弃，不报错。
- `cli.json` 里 `theme` 是对象，不是字符串：`"theme": { "name": "opencode", "mode": "system" }`。
- 在 TUI 输入 `/settings` 调整的设置，会自动写回 `cli.json`。

`tui.json` / `tui.jsonc` 是 v1 的文件名，`v2.5.1` 只把它当一次性迁移的来源：`cli.json` 还不存在时，首次启动会读取旧 `~/.config/opencode/tui.json` 和状态目录里的 `kv.json`，把主题、旧快捷键、滚动速度、Diff 样式、提醒音效等偏好迁进来并生成 `cli.json`。新配置一律写 `cli.json`。
:::

界面字段的细节见 [5.6a 主题系统](/5-advanced/06a-themes)、[5.6b 快捷键](/5-advanced/06b-keybinds) 和 [配置详解](/appendix/config-ref)。

---

## 配置文件位置

主配置 `opencode.json(c)` 按以下顺序加载，**优先级从低到高**（后者覆盖前者）：

| 优先级 | 来源 | 说明 |
| --- | --- | --- |
| 1（最低） | 集成注入配置 | 例如 OpenCode Console 集成下发的默认设置（其携带的 `policies` 优先级仅次于受管策略） |
| 2 | 远程 `.well-known/opencode` | 通过已登录集成凭证获取的组织默认配置，刷新失败时保留上次缓存 |
| 3 | `~/.config/opencode/opencode.json(c)` | 全局用户配置（可通过 `OPENCODE_CONFIG_DIR` 覆盖全局配置目录） |
| 4 | 显式配置文件 | 通过环境变量 `OPENCODE_CONFIG` 指定的配置文件路径 |
| 5 | 逐层直接 `opencode.json(c)` | 从文件系统根向下查找到当前工作目录，越靠近当前目录越优先 |
| 6 | 逐层 `.opencode/opencode.json(c)` | 任何 `.opencode/` 目录内的配置均高于同级和上级的直接 `opencode.json(c)` |
| 7 | 个人项目覆盖目录（可选） | 开启 `experimental.project_overlay` 后读取 `~/.config/opencode/project/<project-id>/` |
| 8 | `OPENCODE_CONFIG_CONTENT` | 内联 JSON/JSONC 字符串环境变量 |
| 9（最高） | 受管配置目录 / macOS MDM 偏好 | 企业管理员下发，覆盖一切本地设置；其中的 `policies` 会优先锁定，项目文件无法绕过 |

两点补充：

- 同一目录同时有 `.json` 和 `.jsonc` 时，先加载 `opencode.json`，再加载 `opencode.jsonc`，后者覆盖前者。
- 配置是**合并**的，不是整个文件替换。只有两边都写了同一个键时，高优先级的值才会盖掉低优先级。

::: details 受管配置目录（企业部署）
管理员可以在系统级目录放置配置，优先级最高，会覆盖所有用户和项目配置：

| 平台 | 路径 |
| --- | --- |
| macOS | `/Library/Application Support/opencode`；同时支持 MDM plist `/Library/Managed Preferences/[<user>/]ai.opencode.managed.plist` |
| Windows | `<系统盘>\ProgramData\opencode`（固定跟随系统安装盘，不读取 `%ProgramData%` 环境变量防绕过） |
| Linux | `/etc/opencode` |

普通用户一般用不到这个，了解即可。
:::

### 三个环境变量

| 变量 | 作用 |
| --- | --- |
| `OPENCODE_CONFIG` | 指定一份配置文件的路径，作为第 4 层加载 |
| `OPENCODE_CONFIG_CONTENT` | 内联一段 JSON/JSONC 字符串，作为第 8 层加载，同样支持 `{env:}` 和 `{file:}` 替换 |
| `OPENCODE_CONFIG_DIR` | 把全局配置目录从 `~/.config/opencode` 换成别的目录，全局 `opencode.json(c)` 和 `cli.json` 都会到这里找 |

```bash
# 临时换一份配置启动
OPENCODE_CONFIG=~/work/opencode.json opencode

# 内联覆盖：只改默认模型，不动任何文件
OPENCODE_CONFIG_CONTENT='{"model":"anthropic/claude-haiku-4-5"}' opencode
```

::: tip 环境变量要出现在服务器进程里
主配置由后台服务读取，TUI 默认连的就是这个服务。服务已经在运行时，上面这些临时环境变量不会传到服务进程里。可以带着变量重启服务（`OPENCODE_CONFIG_CONTENT='...' opencode service restart`），或者直接改配置文件。更多用法见 [CLI 命令参考](/appendix/cli)。
:::

### 配置目录结构

```text
~/.config/opencode/           # 全局配置目录（OPENCODE_CONFIG_DIR 可改）
├── opencode.jsonc            # 全局主配置（优先级 3）
├── cli.json                  # 终端界面配置：主题、快捷键、音效等
├── AGENTS.md                 # 全局规则
├── agent/                    # 全局 Agent
├── command/                  # 全局命令
├── skill/                    # 全局 Skill
├── plugin/                   # 全局插件
└── project/<project-id>/     # 个人项目覆盖目录（需开 experimental.project_overlay）

项目目录/
├── opencode.jsonc            # 项目主配置（优先级 5）
├── AGENTS.md                 # 项目规则
└── .opencode/
    ├── opencode.jsonc        # 项目主配置（优先级 6，推荐）
    ├── agent/                # 项目 Agent
    ├── command/              # 项目命令
    ├── skill/                # 项目 Skill
    └── plugin/               # 项目插件
```

目录名认两套拼写：`agent`（或 `agents`）、`command`（或 `commands`）、`skill`（或 `skills`）、`plugin`（或 `plugins`）。

---

## 配置格式

支持 JSON 和 JSONC（带注释的 JSON）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  // 这是注释，JSONC 格式支持
  "model": "anthropic/claude-sonnet-4-6"
}
```

- `$schema` 建议写上，编辑器能补全和校验。
- 主配置只认 `opencode.json` 和 `opencode.jsonc` 两个文件名。
- 不认识的字段会被忽略，不会报错；但 JSON 语法写坏了，整个文件都不会加载。
- v1 的旧键名（`provider`、`permission`、`agent`、`command`、`plugin`、`small_model`、`autoupdate` 等）会被自动转换成 v2 结构，旧配置不用推倒重写。新写配置一律用 v2 原生键名，完整对照表见 [配置详解](/appendix/config-ref) 和 [迁移指南](/appendix/migration)。

---

## 模型配置

### 默认模型 `model`

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "model": "anthropic/claude-sonnet-4-6"
}
```

| 写法 | 示例 | 说明 |
| --- | --- | --- |
| 字符串 | `"anthropic/claude-sonnet-4-6"` | `provider/model`，最常用 |
| 带变体 | `"openrouter/openai/gpt-5#high"` | 推理变体用 `#` 接在后面 |
| 对象 | `{ "providerID": "openrouter", "model": "openai/gpt-5", "variant": "high" }` | 等价写法；`opencode debug config` 输出的是这种形态 |

### 默认 Agent `default_agent`

```json
{
  "default_agent": "plan"
}
```

没指定时默认启动的 primary agent，不写就是 `"build"`。可选值：

- `"build"`：默认，按权限配置执行工具
- `"plan"`：规划用的只读 agent。写文件只放行 `~/.opencode/plan/` 目录，其余文件的写入一律拒绝，让它先讨论方案，等你切回其他 agent 再动手
- 你自己定义的 primary agent 名称

### 小模型：v2 写 `agents.title.model`

生成会话标题这种轻量活，由内置的 `title` agent 负责。想给它单独指定模型：

```json
{
  "agents": {
    "title": { "model": "anthropic/claude-haiku-4-5" }
  }
}
```

不配置时 OpenCode 会自己挑：先用同一 Provider 的小模型，没有就把当前模型切到更低的推理变体，还不行就回退到会话主模型。

v1 的 `small_model` 在 `v2.5.1` 不是原生键，旧配置里的值会被自动迁移成上面的结构。新写配置直接用 `agents.title.model`。

---

## Provider 配置

### 基础配置

v2 的键名是 `providers`（复数），连接参数写在 `settings` 里：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "anthropic": {
      "settings": {
        "apiKey": "{env:ANTHROPIC_API_KEY}",
        "baseURL": "https://api.anthropic.com",
        "timeout": 600000
      }
    }
  }
}
```

::: warning 别再写成 `provider.options`
v1 的 `provider`（单数）加 `options` 仍能用，加载时会被自动转换成 `providers.<id>.settings`、`headers`、`body`。但 `opencode debug config` 里看到的是转换后的 v2 结构，新配置直接按 v2 写，排查起来省事。
:::

### `settings` 字段说明

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `apiKey` | string | API 密钥，推荐用 `{env:VAR}` 引用环境变量 |
| `baseURL` | string | 自定义 API 端点地址（兼容服务、本地 Ollama、企业网关等） |
| `timeout` / `headerTimeout` / `chunkTimeout` | number 或 `false` | 总超时、响应头超时、流式分块超时（毫秒）；`false` 禁用超时 |
| `compaction` | object | `{ "type": "summary" }` 用摘要压缩，`{ "type": "native" }` 用厂商原生压缩 |
| `cache` | object | Prompt Cache 生存期（`ttl`）与该 Provider 专属的保活预热（`warming`） |
| `transport` | string | `"http"` 或 `"websocket"`；不支持 WebSocket 的路由会告警并回退 HTTP |
| `encoding` | string | `"zstd"`、`"gzip"` 或 `"none"`，HTTP 请求体压缩方式 |
| `tls` | object | 双向 TLS 客户端证书：`cert`、`key`、`passphrase` |

`settings` 里其余的键会原样透传给底层 Provider 适配器。比如 Amazon Bedrock 可以写 `region`、`profile`，自定义端点用 `baseURL`。

### 模型级别覆盖

给单个模型单独指定端点，v2 的位置是 `models.<模型ID>.settings.baseURL`：

```jsonc
{
  "providers": {
    "openai": {
      "models": {
        "gpt-4o": {
          "settings": { "baseURL": "https://api.custom-openai.com/v1" }
        }
      }
    }
  }
}
```

适用场景：同一 Provider 的不同部署（如不同区域的 Azure OpenAI）、测试私有部署的模型、给某个模型单独走代理。

不想让某个模型出现在列表里，在 `models.<模型ID>` 下写 `"disabled": true`。v1 的 `whitelist`、`blacklist` 在 v2 已不再支持。

### 控制哪些 Provider 可用

v1 的 `enabled_providers`、`disabled_providers` 会被自动转成顶层 `policies` 里的 `provider.use` 规则：

```json
{
  "policies": [
    { "action": "provider.use", "resource": "openai", "effect": "deny" }
  ]
}
```

规则细节见 [配置详解](/appendix/config-ref)。

---

<AdInArticle />

## 更新策略

```json
{
  "update": "notify"
}
```

| 取值 | 说明 |
| --- | --- |
| `"disable"` | 禁用更新检查 |
| `"notify"` | 有新版本只通知，不自动安装（默认） |
| `"auto"` | 自动安装更新 |

更新策略只从全局配置目录里的文件读取，写在项目配置里不生效。旧键 `autoupdate` 仍兼容：`false` 对应 `"disable"`，`"notify"` 对应 `"notify"`，`true` 对应 `"auto"`。想彻底关掉启动时的更新检查，用环境变量 `OPENCODE_DISABLE_AUTOUPDATE=1`。

---

## 权限、指令与 MCP

### 权限 `permissions`

v2 原生写法是有序规则数组，每条规则三个字段：

```json
{
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git *", "effect": "allow" },
    { "action": "shell", "resource": "rm -rf *", "effect": "deny" }
  ]
}
```

| 字段 | 说明 |
| --- | --- |
| `action` | 工具或动作名：`read`、`edit`、`shell`、`subagent`、`glob`、`grep`、`webfetch`（Code Mode `fetch()`）、`websearch`、`execute`（Code Mode 沙箱）、`opencode_api`（Code Mode 调 `opencode:///api/...`，`v2.7.0` 起）、`external_directory`、`skill` 等，`*` 匹配全部 |
| `resource` | 通配符资源模式：文件路径或 Shell 命令文本，`*` 匹配全部 |
| `effect` | `allow` 自动允许、`ask` 每次询问、`deny` 直接拒绝 |

规则按顺序匹配，**后匹配的覆盖先匹配的**；一条都没匹配到时默认 `ask`。

::: details 旧配置里的 `permission`（单数）还能用吗？
能用。v1 的对象写法会被自动展开成规则数组，工具名也会跟着改：

```json
{
  "permission": {
    "edit": "ask",
    "bash": { "*": "ask", "git *": "allow" }
  }
}
```

等价于：

```json
{
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git *", "effect": "allow" }
  ]
}
```

| v1 工具名 | v2 动作名 |
| --- | --- |
| `bash` | `shell` |
| `task` | `subagent` |
| `write`、`patch`、`apply_patch` | `edit` |

改名只发生在旧键 `permission` / `tools` 的转换过程中。直接写 `permissions` 数组时要用新名字，写 `"action": "bash"` 匹配不到任何工具。
:::

权限细节见 [5.5 权限管控](/5-advanced/05-permissions)。

### 指令文件 `instructions`

在 `AGENTS.md` 之外再补充指令文件：

```json
{
  "instructions": [
    "CONTRIBUTING.md",
    "docs/guidelines.md",
    ".cursor/rules/*.md",
    "packages/*/AGENTS.md"
  ]
}
```

支持 glob 模式和 URL。相对路径从当前目录向上找到项目根。多层配置里的 `instructions` 会合并去重，不是覆盖。

### MCP 服务器 `mcp.servers`

```json
{
  "mcp": {
    "servers": {
      "context7": {
        "type": "local",
        "command": ["npx", "-y", "@upstash/context7-mcp"]
      },
      "docs": {
        "type": "remote",
        "url": "https://mcp.example.com/mcp"
      }
    }
  }
}
```

v2 把服务器统一放在 `mcp.servers` 下面：`local` 用 `command`，`remote` 用 `url`。v1 把服务器直接写在 `mcp` 下面的扁平写法会被自动归入 `mcp.servers`。

基础用法见 [5.7 MCP 扩展](/5-advanced/07a-mcp-basics)，超时、OAuth、连接池等进阶项在下一课。

---

## 行为开关

### 格式化器 `formatter`：默认关闭，要手动开

```json
{ "formatter": true }
```

`v2.5.1` 里不写 `formatter` 就是一个格式化器都不跑（v1 是默认开启）。设为 `true` 启用全部内置格式化器，也可以写成对象只调整其中几个：

```json
{
  "formatter": {
    "prettier": { "disabled": true }
  }
}
```

详见 [5.18 格式化器](/5-advanced/18-formatters)。

### 网页搜索 `websearch`

```json
{ "websearch": { "provider": "exa" } }
```

| 取值 | 效果 |
| --- | --- |
| `{ "provider": "exa" }` | 固定用某个提供商 |
| `{ "provider": "random" }` | 随机选一个，被限流后切换 |
| `false` | 关闭网页搜索 |
| 不写 | `websearch` 工具照常可用，第一次搜索时询问用哪家 |

详见 [5.23 网页搜索](/5-advanced/23-web-search)。

### 上下文压缩 `compaction`

```json
{
  "compaction": {
    "auto": true,
    "background": true,
    "buffer": "20%",
    "keep": { "tokens": 15000 }
  }
}
```

| 字段 | 说明 | 默认值 |
| --- | --- | --- |
| `auto` | 上下文将满或触发溢出时是否自动压缩 | `true` |
| `background` | 接近阈值时在后台提前生成摘要。没用上的摘要照样耗 Token，预算敏感可设为 `false` | `true` |
| `buffer` | 触发压缩前预留的缓冲，百分比字符串（`"20%"` 表示用到 80% 时压缩）或 Token 数 | 窗口的 `15%`（窗口 ≥ 32k 时至少 `16,000` tokens） |
| `keep.tokens` | 压缩时保留的近期对话 Token 预算 | `15000` |

旧字段 `compaction.prune` 和 `compaction.tail_turns` 已移除，留着会被跳过。详见 [5.20 上下文压缩](/5-advanced/20-compaction)。

---

## 终端界面配置 `cli.json`

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "theme": {
    "name": "opencode",
    "mode": "system"
  },
  "keybinds": {
    "leader": "ctrl+x",
    "session.new": "<leader>n",
    "session.compact": "<leader>c"
  }
}
```

| 字段 | 说明 |
| --- | --- |
| `theme.name` / `theme.mode` | 主题名（默认 `"opencode"`）和深浅色模式：`system`、`dark`、`light` |
| `keybinds` | 快捷键。键名是点分隔的命令 ID，如 `session.new`、`model.list` |
| `leader.timeout` | 按下 Leader 键后等待下一个按键的毫秒数，默认 `2000` |
| `scroll.speed` / `scroll.acceleration` | 鼠标滚轮步长（默认 `3`）和惯性加速开关 |
| `attention` | 系统通知、提示音、音量 |
| `diffs` | Diff 视图布局、换行、文件树 |

三点注意：

- `cli.json` 只有一份全局的，没有项目级。加载时先读文件，再用环境变量 `OPENCODE_CLI_CONFIG_CONTENT`（内联 JSON）深度合并覆盖。
- `OPENCODE_CONFIG_DIR` 同样会改变 `cli.json` 的位置。
- `opencode debug config` 的输出里没有 `cli.json`。它读的是主配置，界面设置由终端客户端自己读写。

TUI 侧的特性开关（如 `experimental.rich_media`）也写在这个文件的 `experimental` 里，或者用环境变量 `OPENCODE_FLAGS`，详见 [实验性功能汇总](/appendix/experimental-features)。

---

## v2.5.1 里已经不管用的旧写法

| 旧写法 | `v2.5.1` 现状 | 现在怎么做 |
| --- | --- | --- |
| 主配置顶层 `theme` / `keybinds` / `tui` | 被忽略 | 写进 `~/.config/opencode/cli.json` |
| `~/.config/opencode/tui.json` | 只作一次性迁移的来源 | 迁移完成后只维护 `cli.json` |
| 顶层 `logLevel` | 被忽略，只在日志里留一条 Debug 级诊断 | 启动时设环境变量 `OPENCODE_LOG_LEVEL=DEBUG`（可选 `DEBUG`、`INFO`、`WARN`、`ERROR`） |
| `share`（旧键 `autoshare` 会被转成 `share`） | Schema 仍接受，运行时已失效 | `/share` 命令已移除，会话分享服务已下线；要导出记录用 `opencode session export` |
| `small_model` | 自动迁移到 `agents.title.model` | 直接写 `agents.title.model` |
| `autoupdate` | 自动迁移到 `update` | 直接写 `update` |
| `username` | Schema 仍接受，但 `v2.5.1` 的服务端和 TUI 源码里没有读取它的代码 | 留着不报错，没有实际效果 |

---

## 变量替换

配置里可以用变量动态取值，把密钥挪出配置文件。

### 环境变量

用 `{env:变量名}` 引用环境变量：

```json
{
  "model": "{env:OPENCODE_MODEL}",
  "providers": {
    "anthropic": {
      "settings": {
        "apiKey": "{env:ANTHROPIC_API_KEY}"
      }
    }
  }
}
```

环境变量不存在时，会被替换成空字符串。

### 文件内容

用 `{file:路径}` 读取文件内容：

```json
{
  "providers": {
    "openai": {
      "settings": {
        "apiKey": "{file:~/.secrets/openai-key}"
      }
    }
  }
}
```

文件路径支持三种写法：

- 相对于配置文件所在目录的路径
- 以 `/` 开头的绝对路径
- 以 `~/` 开头的 home 目录路径

文件不存在或读不了时同样替换成空字符串，并在日志里留一条警告，不会让整份配置加载失败。文件内容前后的空白会被去掉。

::: tip 整行注释里的 `{file}` 写法不会被替换
以 `//` 开头的整行注释里，`{file:...}` 会原样保留，适合写示例。行尾注释没有这个豁免，`{env:...}` 也没有，写在注释里照样会被替换。
:::

常见用途：

- 保护敏感数据（API Key 放单独文件）
- 跨环境配置（开发/生产用不同变量）
- 共享配置片段

---

## 用 `opencode debug config` 校验配置

配置不生效时，先看 OpenCode 实际读到了什么：

```bash
opencode debug config
```

**你应该看到**：一个数组，每一项是一个配置来源（示意，省略了大部分字段）：

```json
[
  {
    "type": "document",
    "path": "/home/me/.config/opencode/opencode.jsonc",
    "info": {
      "$schema": "https://opencode.ai/config.json",
      "model": { "providerID": "anthropic", "model": "claude-sonnet-4-6" },
      "providers": { "anthropic": { "settings": { "apiKey": "***" } } }
    }
  },
  { "type": "directory", "path": "/home/me/.config/opencode" },
  {
    "type": "document",
    "path": "/home/me/project/.opencode/opencode.jsonc",
    "info": {
      "permissions": [{ "action": "shell", "resource": "*", "effect": "ask" }]
    }
  }
]
```

怎么读这个输出：

| 看到什么 | 含义 |
| --- | --- |
| `type: "document"` | 一份配置文档，`path` 是它所在的文件 |
| `type: "directory"` | 一个参与配置发现的目录，里面暂时没有配置文件也会列出来 |
| `info` | 这份文档规范化后实际生效的字段，没写的不会出现 |
| `"***"` | 原来是密钥，输出时被替换掉了 |

三个用法：

1. **找被盖掉的字段**：数组从低优先级排到高优先级，从末尾往前找，第一个出现该字段的就是最终生效值。
2. **确认 v1 键有没有被转换**：写的是 `provider`、`permission`，输出里应显示 `providers`、`permissions`。没出现说明这个键被跳过了。
3. **确认文件有没有被加载**：某个文件不在数组里，多半是 JSON 语法写坏了。

没有 `path` 的 `document` 不是来自文件，比如 `OPENCODE_CONFIG_CONTENT`。`cli.json` 不会出现在这个输出里。更多排查手法见 [5.22 调试与诊断工具](/5-advanced/22-debugging)。

---

## 基础配置完整示例

主配置 `opencode.jsonc`（放全局配置目录或项目的 `.opencode/` 下都行，其中 `update` 只在全局配置目录里生效）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",

  // 模型
  "model": "anthropic/claude-sonnet-4-6",
  "default_agent": "build",
  "agents": {
    "title": { "model": "anthropic/claude-haiku-4-5" }
  },

  // Provider
  "providers": {
    "anthropic": {
      "settings": {
        "apiKey": "{env:ANTHROPIC_API_KEY}",
        "timeout": 600000
      }
    }
  },

  // 更新策略
  "update": "notify",

  // 权限
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git *", "effect": "allow" }
  ],

  // 行为开关
  "formatter": true,
  "compaction": {
    "auto": true,
    "background": true
  },

  // MCP
  "mcp": {
    "servers": {
      "context7": {
        "type": "local",
        "command": ["npx", "-y", "@upstash/context7-mcp"]
      }
    }
  }
}
```

配套的 `~/.config/opencode/cli.json`：

```jsonc
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "theme": {
    "name": "opencode",
    "mode": "dark"
  }
}
```

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 配置不生效 | 优先级问题 | 用 `opencode debug config` 从数组末尾往前找，项目级、`.opencode/` 的配置优先于全局 |
| 整个文件像没读到 | JSON 语法写坏了 | 该文件整体不加载；用 JSONC 格式或检查逗号、引号 |
| 用了 `provider.options` | v1 写法 | 仍能用，但新配置写 `providers.<id>.settings` |
| 用了 `permission` 单数 | v1 写法 | 仍能用，新配置写 `permissions` 规则数组 |
| 权限规则匹配不到 Shell 命令 | 动作名写了 `bash` | `permissions` 数组里要写 `shell` |
| 变量替换成空字符串 | 环境变量不存在或文件读不到 | 确认变量已设置、路径相对于配置文件所在目录 |
| 主题配置不生效 | 把 `theme` 写在主配置 | 移到 `~/.config/opencode/cli.json`，用对象写法 |
| `cli.json` 整个不生效 | 字段类型写错，比如 `theme` 写成字符串 | `theme` 必须是 `{ "name", "mode" }` 对象 |
| 改了 `logLevel` 没反应 | 该字段被忽略 | 启动时设 `OPENCODE_LOG_LEVEL` |
| 临时环境变量不生效 | 后台服务已在运行 | 带着变量 `opencode service restart`，或改配置文件 |

---

## 本课小结

你学会了：

1. 两套配置文件：`opencode.json(c)` 管服务端/项目配置，`~/.config/opencode/cli.json` 管终端界面；`tui.json` 只作迁移来源
2. 主配置的 9 层加载顺序，合并而非替换，以及 `OPENCODE_CONFIG`、`OPENCODE_CONFIG_CONTENT`、`OPENCODE_CONFIG_DIR`
3. 模型配置：`model`、`default_agent`、`agents.title.model`（取代 `small_model`）
4. Provider 配置：`providers.<id>.settings`、模型级覆盖、`policies` 里的 `provider.use`
5. 权限 `permissions` 数组、指令 `instructions`、`mcp.servers`
6. 行为开关：`formatter` 要手动开、`websearch`、`compaction`
7. 变量替换 `{env:}`、`{file:}`，以及用 `opencode debug config` 校验配置来源

---

## 下一课预告

> 下一课我们学习 [5.1b 配置进阶](./01b-config-advanced)，把多层合并规则吃透：
>
> - 数组、对象、标量在各层之间到底怎么合并
> - `agents`、`providers`、`mcp.servers`（含 `pool`、`codemode`、`timeout`、`oauth`）的进阶写法
> - `plugins` 与 `plugin.use` 严格权限策略、`experimental` 开关和 `cli.json` 里的 TUI 特性开关
> - v1 到 `v2.5.1` 的失效字段对照表

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 主配置只认 `opencode.json` / `opencode.jsonc` | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/discovery.ts#L13) | 13 |
| 加载顺序：集成 → 远程 → 全局 → 显式 → 项目 → 覆盖目录 → 内联 → 受管 | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L400-L423) | 400-423 |
| 同目录先 `.json` 后 `.jsonc` | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L303-L310) | 303-310 |
| 受管目录、MDM 偏好、个人项目覆盖目录 | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/discovery.ts#L28-L74) | 28-74 |
| 环境变量传入配置服务 | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L122-L134) | 122-134 |
| `OPENCODE_CONFIG_DIR` 覆盖全局配置目录 | [`packages/util/src/global.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/global.ts#L77-L80) | 77-80 |
| 主配置顶层 Schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L27-L126) | 27-126 |
| v1 键名自动转换与诊断 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L58-L255) | 58-255 |
| `model` 字符串与对象两种写法 | [`packages/schema/src/config/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/model.ts#L12-L39) | 12-39 |
| `default_agent` 生效位置 | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/agent.ts#L68-L69) | 68-69 |
| `plan` agent 只读、只允许写计划目录 | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L22-L37) | 22-37 |
| `small_model` 迁移到 `agents.title.model` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L138-L152) | 138-152 |
| 标题模型的自动选择与回退 | [`packages/core/src/session/context.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/context.ts#L129-L164) | 129-164 |
| Provider Schema（`settings`、`headers`、`body`、`models`） | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L10-L126) | 10-126 |
| `settings` 已知字段与其余键透传 | [`packages/schema/src/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/provider.ts#L80-L104) | 80-104 |
| `provider.options` 转成 `providers` | [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L120-L146) | 120-146 |
| `enabled_providers` / `disabled_providers` 转 `policies` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L449-L494) | 449-494 |
| Bedrock 的 `region`、`profile` | [`packages/ai/src/protocols/utils/bedrock-auth.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/protocols/utils/bedrock-auth.ts#L120-L166) | 120-166 |
| `update` 策略只读全局配置、默认 `notify` | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L127-L206) | 127-206 |
| `permissions` 规则 Schema | [`packages/schema/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/permission.ts#L56-L67) | 56-67 |
| v1 `permission` / `tools` 转规则数组 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L562-L611) | 562-611 |
| 工具名改写（`bash` → `shell` 等） | [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L29-L41) | 29-41 |
| 后匹配覆盖先匹配、默认 `ask` | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission/policy.ts#L104-L135) | 104-135 |
| `instructions` 合并去重、glob 与 URL | [`packages/core/src/config/plugin/instruction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/instruction.ts#L105-L172) | 105-172 |
| `mcp.servers` Schema | [`packages/schema/src/config/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/mcp.ts#L19-L22) | 19-22 |
| 本地与远程服务器字段 | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L26-L76) | 26-76 |
| v1 扁平 `mcp.<name>` 归入 `mcp.servers` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L273-L329) | 273-329 |
| `formatter` 默认关闭、需显式开启 | [`packages/core/src/config/plugin/formatter.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/formatter.ts#L29-L58) | 29-58 |
| `websearch` 取值 | [`packages/schema/src/config/websearch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/websearch.ts#L6-L16) | 6-16 |
| `compaction` Schema | [`packages/schema/src/config/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/compaction.ts#L6-L27) | 6-27 |
| `compaction` 运行时默认值 | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/compaction.ts#L276-L284) | 276-284 |
| 缓冲默认值（15%、至少 16000） | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/compaction.ts#L1225-L1233) | 1225-1233 |
| `cli.json` Schema 地址 | [`packages/cli/src/config/schema.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/schema.ts#L4-L9) | 4-9 |
| `cli.json` 路径、`OPENCODE_CLI_CONFIG_CONTENT`、深度合并 | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L26-L66) | 26-66 |
| 深度合并实现 | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L118-L138) | 118-138 |
| `theme`、`keybinds` 的 TUI Schema | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L70-L99) | 70-99 |
| 旧 `tui.json` 迁移到 `cli.json` | [`packages/cli/src/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/migrate.ts#L100-L116) | 100-116 |
| 迁移的字段映射 | [`packages/cli/src/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/migrate.ts#L160-L258) | 160-258 |
| `logLevel` 等被跳过的旧顶层字段 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L46-L56) | 46-56 |
| `OPENCODE_LOG_LEVEL` | [`packages/util/src/observability/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability/logging.ts#L164-L173) | 164-173 |
| `share` 仍在 Schema 中 | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L43-L52) | 43-52 |
| 会话分享已移除 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L127-L129) | 127-129 |
| `{env:VAR}` 与 `{file:path}` 替换 | [`packages/core/src/config/variable.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/variable.ts#L27-L96) | 27-96 |
| `opencode debug config` 输出与脱敏 | [`packages/cli/src/commands/handlers/debug/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/config.ts#L10-L18) | 10-18 |
| 脱敏规则 | [`packages/cli/src/commands/handlers/debug/redact.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/redact.ts#L1-L20) | 1-20 |
| 配置热重载 | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L478-L488) | 478-488 |
| TUI 的 `/reload` 命令 | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1130-L1145) | 1130-1145 |

**关键常量**：
- `names = ["opencode.json", "opencode.jsonc"]`（`core/src/config/discovery.ts`）：主配置文件名
- `unsupportedTopLevel = ["logLevel", "server", "subagent_depth", "layout"]`（`core/src/config/normalize.ts`）：规范化阶段跳过的旧顶层字段
- `SchemaURL = "https://opencode.ai/v2/cli.json"`（`cli/src/config/schema.ts`）：终端界面配置的 Schema 地址

**关键函数**：
- `Config.latest(entries, key)`：取最后一个定义了该键的配置文档，是标量字段“后者覆盖”的实现
- `ConfigNormalize.normalize(input)`：把 v1 键名转换成 v2 结构，并产出诊断信息
- `ConfigVariable.substitute()`：执行 `{env:}` 与 `{file:}` 替换

</details>
