---
title: "5.1b 配置进阶"
subtitle: "opencode.json 完整参考"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.1b"
duration: "24 分钟"
level: "进阶"
description: "掌握 OpenCode v2 进阶配置：多层合并优先级与数组、对象、标量的合并策略，写对 agents、providers（discovery、realtime、上下文上限）、mcp.servers 与 plugins，弄清受管配置与 Console 工作区配置，分清 experimental 与 cli.json 开关，附 v1 失效字段对照表。"
tags:
  - "配置"
  - "JSON"
  - "进阶"
prerequisite:
  - "5.1a 配置基础"
---

# 5.1b 配置进阶

> 掌握 OpenCode 的进阶配置，打造完全定制化的开发环境。本课对齐 OpenCode `v2.6.3` 源码，默认你已经看过 [5.1a 配置基础](./01a-config-basics)。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/config-advanced-notes.mini.webp" alt="配置进阶学霸笔记" data-zoom-src="/images/5-advanced/config-advanced-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 说清多层配置合并时，哪个字段是覆盖、哪个是拼接、哪个是深度合并
- 写出 `agents`、`providers`、`mcp.servers` 的进阶配置
- 用 `policies` 和 `plugin.use` 管住插件和 Provider 的来源
- 分清 `experimental` 开关和 `cli.json` 里的 TUI 特性开关
- 拿着 v1 的旧配置，对照出哪些字段已经失效、该换成什么

---

## 你现在的困境

- 全局和项目都写了同一项配置，结果和想的不一样
- 想给 MCP 服务器配超时、OAuth，或者让多个目录共用一条连接
- 想限制只能加载公司审批过的插件
- 想知道 v1 配置里哪些字段在 `v2.6.3` 已经不生效

---

## 什么时候用这一招

- 当你需要：完全掌控 OpenCode 的行为，并且要管理多个项目的配置
- 而且不想：被默认配置限制，也不想在升级后踩旧字段的坑

---

## 界面配置

### `cli.json`：终端界面只认这一份

终端交互和 TUI 外观偏好统一放在全局 `~/.config/opencode/cli.json`：

- 只有全局一份，没有项目级。v2 不再读取项目里的 `tui.json`，也不要把界面字段写进 `opencode.json`。
- 位置跟随 `XDG_CONFIG_HOME`，可以被 `OPENCODE_CONFIG_DIR` 改。
- 加载时先读文件，再用环境变量 `OPENCODE_CLI_CONFIG_CONTENT`（内联 JSON）深度合并覆盖。
- 在 TUI 输入 `/settings`（或按 `Ctrl+P` 选 Open settings）调整的设置会自动写回。

```jsonc
// ~/.config/opencode/cli.json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "theme": {
    "name": "opencode",
    "mode": "system"
  },
  "session": {
    "verbosity": "low",      // 折叠/展开工具调用与思考活动粒度: low | medium | high
    "thinking": "hide",      // 默认折叠或展开模型思考块: hide | show
    "grouping": "auto",      // 是否自动合并连续的读/搜工具调用: auto | none
    "tps": true
  },
  "attention": {
    "notifications": true,   // 需要人工确认或完成时发送系统通知
    "sound": true,           // 播放提示音
    "volume": 0.4,           // 音量 0 ~ 1
    "sound_pack": "opencode.default"
  },
  "diffs": {
    "view": "auto",
    "wrap": "word"
  },
  "scroll": {
    "speed": 3,
    "acceleration": false
  },
  "cursor": {
    "style": "block",
    "blinking": true
  },
  "keybinds": {
    "leader": "ctrl+x",
    "session.new": "<leader>n"
  }
}
```

### 会话展示 `session`

| 字段 | 类型 | 说明 | 默认值 |
| --- | --- | --- | --- |
| `session.verbosity` | `"low"` / `"medium"` / `"high"` | 对话活动展示粒度。`low` 把连续工具调用与思考收起为单条摘要；`medium` 保留分组但不套外层总摘要；`high` 默认展开探索类（`read`/`glob`/`grep`/`webfetch`/`websearch`）与指令分组 | `"low"` |
| `session.thinking` | `"hide"` / `"show"` | 是否默认展开模型思考过程（Reasoning） | `"hide"` |
| `session.grouping` | `"auto"` / `"none"` | 自动合并相邻的探索类工具调用，或逐条独立展示 | `"auto"` |
| `session.image_preview` | boolean | 是否在对话记录中内联预览图片附件与工具输出图片 | `false`（开启 `rich_media` 时为 `true`） |
| `session.tps` | boolean | 流式输出时显示每秒生成 Token 数（Tokens/sec） | `true` |
| `session.new_location` | `"launch"` / `"inherit"` | 新建会话落在 TUI 启动目录，还是继承当前活动会话的目录 | `"launch"` |
| `session.permissions` | `"prompt"` / `"autoaccept"` | 权限请求逐次询问，还是自动批准 | `"prompt"` |

### 其他常用 `cli.json` 字段

| 字段组 | 核心字段 | 说明与默认值 |
| --- | --- | --- |
| `theme` | `name`、`mode`（`"system"` / `"dark"` / `"light"`） | 主题名称（默认 `"opencode"`，旧版配色可选 `"opencode-classic"`，详见 [主题列表](/5-advanced/06a-themes)）与深浅色模式 |
| `keybinds` | 点分隔的命令 ID | v2 快捷键映射，见下一节 |
| `leader` | `timeout`（正整数毫秒） | 按下 Leader 键后等待下一个按键的超时时间，默认 `2000` |
| `scroll` | `speed`（`>= 0.001`）、`acceleration`（boolean） | 鼠标滚轮滚动步长（默认 `3`）与惯性加速开关（默认 `false`） |
| `diffs` | `source`、`view`（`"auto"` / `"split"` / `"unified"`）、`wrap`（`"word"` / `"none"`）、`tree`、`single`、`fullscreen` | Diff 对比视图布局、换行、文件树与单文件模式 |
| `tabs` | `mode`（`"auto"` / `"on"` / `"off"`）、`scope`（`"cwd"` / `"global"`）、`layout`、`indicators` | 会话标签栏开关与布局（旧键 `tabs.enabled` 仍兼容） |
| `prompt` | `editor`、`paste`（`"compact"` / `"full"`）、`image_preview`、`hints` | 编辑器上下文携带、大段粘贴折叠摘要、图片预览与底部快捷键提示 |
| `terminal` | `title`（boolean）、`copy`（`"manual"` / `"select"`） | 终端窗口标题同步与选中即复制（Windows 默认 `"manual"`，其他平台默认 `"select"`） |
| `cursor` | `style`（`"block"` / `"underline"` / `"line"` / `"default"`）、`blinking`（boolean） | 光标样式（默认 `"block"`）与闪烁（默认 `true`；`style` 为 `"default"` 时无效） |
| `experimental` | 布尔键值对 | TUI 侧的特性开关，如 `rich_media`，见下文 |
| `plugins` | 字符串或 `{ package, options }` 的数组 | TUI 专用外部插件与开关指令 |
| 顶层开关 | `animations`、`highlights`、`mouse` | 动画开关（运行时默认 `true`）、更新亮点提示（默认 `true`）、终端鼠标捕获（默认 `true`） |

完整字段（`attention.sounds`、`mini`、`debug` 等）见 [配置详解](/appendix/config-ref)。

### 快捷键：点分隔的命令 ID

v2 的快捷键命令 ID 统一用点分隔命名，写在 `cli.json` 的 `keybinds` 里：

```jsonc
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "keybinds": {
    "leader": "ctrl+x",
    "session.new": "<leader>n",
    "session.compact": "<leader>c",
    "model.list": "<leader>m",
    "agent.list": "<leader>a",
    "session.interrupt": "escape"
  }
}
```

值可以是单个绑定字符串、逗号分隔的多绑定、数组、带 `preventDefault` 的对象；设为 `"none"` 或 `false` 表示禁用。

| 命令 ID | 默认按键 | 功能 |
| --- | --- | --- |
| `leader` | `ctrl+x` | Leader 前缀键 |
| `app.exit` | `ctrl+c,ctrl+d,<leader>q` | 退出应用 |
| `command.palette.show` | `ctrl+p,ctrl+shift+p,super+k` | 命令面板 |
| `session.new` | `<leader>n` | 新建会话 |
| `session.list` | `<leader>l` | 会话列表 |
| `session.interrupt` | `escape` | 中断当前操作 |
| `session.compact` | `<leader>c` | 压缩会话 |
| `session.background` | `ctrl+b` | 将阻塞中的工具转到后台 |
| `model.list` | `<leader>m` | 模型列表 |
| `agent.list` | `<leader>a` | Agent 列表 |
| `agent.cycle` | `shift+tab` | 切换 Agent |
| `session.undo` | `<leader>u` | 撤销消息 |
| `session.redo` | `<leader>r` | 重做消息 |
| `input.submit` | `return` | 发送消息 |
| `input.newline` | `shift+return,ctrl+return,alt+return,ctrl+j` | 换行 |
| `diff.open` | `none` | 打开 Diff 查看器（默认未绑定） |
| `prompt.skills` | `none` | 打开 Skill 选择器（默认未绑定） |
| `opencode.settings` | `none` | 打开设置（也可用 `/settings`） |

完整列表见 [快捷键速查](/appendix/keybinds)，教程见 [5.6b 快捷键](/5-advanced/06b-keybinds)。

### 旧 `tui.json` 的迁移

`tui.json` / `tui.jsonc` 是 v1 的文件名。`v2.6.3` 不再把它们当配置读取，只在迁移时读一次全局目录下的 `tui.json`，不要再作为主推写法：

- `cli.json` 还不存在时：首次启动读取旧 `~/.config/opencode/tui.json` 和状态目录里的 `kv.json`，把主题、旧下划线快捷键、`scroll_speed`、`diff_style`、`attention`、思考与分组偏好迁过来，生成 `cli.json`。
- `cli.json` 已存在时：启动会就地规范化，把旧的 `terminal.copy_on_select` 迁成 `terminal.copy`，并把残留的旧下划线快捷键名重命名为 v2 点分隔名。

主题部分见 [5.6a 主题系统](/5-advanced/06a-themes)。

---

## 多层合并：到底谁说了算

日常最常打交道的几层，优先级从低到高是：全局 `~/.config/opencode/opencode.json(c)` → 项目直接 `opencode.json(c)` → 项目 `.opencode/opencode.json(c)` → 环境变量与内联（`OPENCODE_CONFIG`、`OPENCODE_CONFIG_CONTENT`）→ 受管策略（Managed Policies）。完整的 9 层顺序见 [5.1a 配置基础](./01a-config-basics)。

难点不在顺序，在于**不同类型的键，合并方式不一样**：

| 键 | 合并方式 |
| --- | --- |
| `model`、`default_agent`、`shell`、`timezone`、`automations`、`warming`、`websearch`、`tool_output`、`snapshots` 等标量或整体值 | 整体覆盖。取最后一份定义了该键的文档，不逐字段合并 |
| `compaction`、`media.image` | 按字段逐个覆盖。高层没写的字段沿用低层 |
| `permissions` | 各层规则数组按加载顺序**拼接**。匹配时后匹配的覆盖先匹配的，所以项目规则排在全局规则后面 |
| `policies` | 方向相反。越早加载的层越优先，受管策略 > 集成下发 > 全局 > 项目 |
| `agents.<id>` | 按字段覆盖。`permissions` 是追加在全局规则之后；`disabled: true` 直接移除该 Agent |
| `providers.<id>` | 按字段覆盖。`settings`、`body` 深度合并，`headers` 按键合并且不区分大小写；`discovery` 整体取最后一份写了它的文档 |
| `mcp.servers.<name>` | **整体替换**。高层写了同名服务器，低层那份定义全部作废 |
| `mcp.timeout` | 按 `startup`、`catalog`、`execution` 逐项覆盖 |
| `formatter` | 布尔值重置前面所有层，对象按名称合并（见下文） |
| `commands.<name>`、`references.<name>` | 按名称覆盖 |
| `instructions`、`plugins`、`watcher.ignore` | 各层**拼接**。`instructions` 去重；`plugins` 里用 `-包名` 移除前面加载的插件 |
| `experimental` 里的特性开关 | 整块取值。只看优先级最高、且写了 `experimental` 的那份文档，不和其他层逐键合并 |

### 举个例子

全局 `~/.config/opencode/opencode.jsonc`：

```jsonc
{
  "model": "anthropic/claude-sonnet-4-6",
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" }
  ],
  "agents": {
    "reviewer": { "description": "代码审查", "mode": "subagent", "steps": 10 }
  },
  "providers": {
    "anthropic": {
      "settings": { "apiKey": "{env:ANTHROPIC_API_KEY}", "timeout": 600000 }
    }
  },
  "mcp": {
    "servers": {
      "docs": { "type": "remote", "url": "https://mcp.example.com/mcp", "codemode": false }
    }
  }
}
```

项目 `.opencode/opencode.jsonc`：

```jsonc
{
  "permissions": [
    { "action": "shell", "resource": "git *", "effect": "allow" }
  ],
  "agents": {
    "reviewer": { "model": "anthropic/claude-haiku-4-5" }
  },
  "providers": {
    "anthropic": {
      "settings": { "baseURL": "https://gw.example.com/anthropic" }
    }
  },
  "mcp": {
    "servers": {
      "docs": { "type": "remote", "url": "https://mcp.example.com/mcp" }
    }
  }
}
```

合并后的结果：

| 字段 | 最终结果 | 原因 |
| --- | --- | --- |
| `model` | `anthropic/claude-sonnet-4-6` | 项目没写，沿用全局 |
| `permissions` | 3 条规则，`git *` 放行 | 数组拼接，项目规则排在后面 |
| `agents.reviewer` | `steps: 10` 和 `model` 都在 | 按字段覆盖 |
| `providers.anthropic.settings` | `apiKey`、`timeout`、`baseURL` 都在 | 深度合并 |
| `mcp.servers.docs.codemode` | 回到默认 `true` | 整个服务器定义被项目替换，全局写的 `false` 没了 |

想确认实际结果，用 `opencode debug config` 看各层原文，见 [5.22 调试与诊断工具](/5-advanced/22-debugging)。

### 受管配置与企业下发

除了上面这些本地文件，`v2.6.3` 还有三类由管理员或组织下发的配置：

| 来源 | 位置 | 何时加载 |
| --- | --- | --- |
| 受管配置目录 | macOS `/Library/Application Support/opencode`、Linux `/etc/opencode`、Windows `<系统盘>\ProgramData\opencode` | 目录存在时 |
| macOS MDM 偏好 | `/Library/Managed Preferences/[<用户>/]ai.opencode.managed.plist`，先找用户级再找机器级 | 仅 macOS |
| Windows Group Policy | 注册表 `HKLM\SOFTWARE\Policies\opencode` 的 `Config` 字符串值（一段 JSON），按 64 位视图读取 | 仅 Windows |

三条规则：

1. **设置层面它们最高**：三者的普通设置排在 `OPENCODE_CONFIG_CONTENT` 之后加载，覆盖所有本地配置。三者之间，Group Policy 高于 MDM 偏好，MDM 偏好高于受管配置目录。
2. **策略层面同样最高**：三者携带的 `policies` 会被拆出来最先加载，按「早加载者胜」的规则优先于一切本地策略，项目文件绕不过去。
3. **指定自定义 system 目录会跳过后两项**：`Config.Options.system` 是编程选项（不是命令行参数），设为目录路径时只读那个目录，不再读 MDM 偏好和 Group Policy；设为 `false` 则三者都不读。

Windows Group Policy 是 `v2.6.3` 新增的：Bun 构建通过 `advapi32.dll` 的 `RegGetValueW` 直接读注册表；Node 构建退回调用 `reg.exe`，非 ASCII 字符可能读不准。HKLM 只有管理员能写。

### Console 工作区配置

登录 OpenCode Console 并连上工作区后，OpenCode 会从 `GET /api/v2/config` 拉取工作区配置，作为一份独立的「集成文档」参与合并：

- **能带什么**：只有白名单里的键，包括 `providers`、`model`、`default_agent`、`agents`、`mcp`、`compaction`、`tool_output`、`media`、`warming`、`policies`、`websearch`。会在这台机器上执行程序或放宽权限的键（`plugins`、`commands`、`shell`、`permissions` 等）进不来。
- **会被清理什么**：Provider 设置里的 `apiKey`、`authToken`、`accessToken` 和 `env` 被去掉，统一用 Console 连接自带的凭证；默认模型只能选这份文档自己定义的 Provider；Agent 规则里的 `allow` 被丢弃；MCP 只保留远程服务器。
- **优先级**：它的设置排在全局配置之前，用户和项目配置都能覆盖；它的 `policies` 紧跟受管策略之后，只有受管策略能压过它。被 `integration.use` 策略拒绝时，文档里的策略照样保留。
- **刷新**：同一工作区的项目共用一份缓存，默认 5 分钟后刷新；凭证切换、断开或 404 会整份替换。

---

## 行为配置

### Compaction 配置

控制上下文压缩行为：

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
| `background` | 接近阈值时在后台提前生成摘要。没用上的摘要照样耗 Token | `true` |
| `buffer` | 触发压缩前预留的缓冲，百分比字符串或 Token 数 | 窗口的 `15%`（窗口 ≥ 32k 时至少 `16,000` tokens） |
| `keep.tokens` | 压缩时保留的近期对话 Token 预算 | `15000` |

旧字段 `compaction.prune` 和 `compaction.tail_turns` 已移除。详见 [5.20 上下文压缩](/5-advanced/20-compaction)。

### Watcher 配置

配置文件监视器忽略模式：

```json
{
  "watcher": {
    "ignore": ["node_modules/**", "dist/**", ".git/**", "*.log"]
  }
}
```

用 glob 语法排除噪声目录，减少文件监视开销。多层配置里的 `ignore` 是拼接。

### Instructions 配置

指定额外的指令文件，与 `AGENTS.md` 一起生效：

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

支持 glob 模式和 URL。相对路径从当前目录向上找到项目根；没有项目发现时，相对全局配置目录解析。多层配置里各层的 `instructions` 合并去重。

### References 配置

用 `references` 为项目补充本地目录或 Git 仓库上下文：

```jsonc
{
  "references": {
    "design-system": {
      "path": "../design-system",
      "description": "团队组件库和设计规范"
    },
    "upstream": {
      "repository": "https://github.com/example/upstream.git",
      "branch": "main",
      "description": "上游实现参考",
      "hidden": true
    }
  }
}
```

本地引用使用 `path`，Git 引用使用 `repository`，并可指定 `branch`。带 `description` 的引用会加入系统上下文；`hidden: true` 只会把它从 `@` 自动补全中隐藏。`path` 的相对路径基于配置文件所在目录解析。旧的单数键 `reference` 已弃用，请使用 `references`。

### 服务器设置不写在配置里

v1 的顶层 `server`（`port`、`hostname`、`mdns`、`cors` 等）在 `v2.6.3` 规范化时被跳过。现在有两种写法：

```bash
# 前台服务器：用命令行参数
opencode serve --port 4096 --hostname 0.0.0.0 --cors http://localhost:5173

# 后台服务：写进服务配置，下次启动生效
opencode service set hostname 0.0.0.0
opencode service set port 4096
```

后台服务可配置的键有 `disabled`、`remote`、`hostname`、`port`、`password`、`cors`、`env`。`opencode web` 命令已移除，浏览器打开 `opencode serve` 的同一个端口就是 Web 界面。详见 [CLI 命令参考](/appendix/cli)。

### 分享功能已移除

`/share` 命令已经不在了，会话分享服务也已下线。`share`、`enterprise` 字段 Schema 仍接受（旧键 `autoshare` 会被转成 `share`），但运行时没有任何读取逻辑，留着不报错也没有效果。要导出会话记录，用 `opencode session export`。

### 其他顶层键速查

| 字段 | 类型 | 说明 | 默认值 |
| --- | --- | --- | --- |
| `shell` | string | 终端和 `shell` 工具默认使用的 Shell 可执行文件路径 | 系统默认 Shell |
| `timezone` | string | 定时任务与调度使用的 IANA 时区，例如 `"Asia/Shanghai"` | 服务端本地时区 |
| `update` | `"disable"` / `"notify"` / `"auto"` | 更新策略：禁用、仅通知或自动安装更新；只读全局配置 | `"notify"` |
| `snapshots` | boolean | 是否启用用于 `/undo` 和回退的 Git 快照机制 | 启用 |
| `automations` | boolean | 是否启用 `/automation` 自动化。设为 `false` 可全局关闭，详见 [自动化任务](/3-workflow/05-automations) | `true` |
| `warming` | boolean 或 object | 是否用轻量保活请求维持近期活跃会话的 Prompt Cache 预热 | `false` |
| `media.image` | object | 图片预处理设置：`auto_resize`、`max_width`、`max_height`、`max_base64_bytes` | - |
| `tool_output` | object | 工具长输出截断阈值：`max_lines`、`max_bytes` | `2000` 行 / `51200` 字节（50 KiB） |
| `worktree.directory` | string | 创建本地 Git Worktree 的父目录（相对路径基于主仓库根目录解析） | - |
| `skills` | string[] | 额外发现 Skill 的本地路径或 URL 列表 | `[]` |
| `identities` | object | 企业身份认证源（OIDC 登录或命令行取 Token），供 Provider 与远程 MCP 通过 `identity` 引用；`v2.6.3` 起默认可用，不需要开关 | - |

---

## 功能配置

### Provider 配置

配置 AI 提供商的端点、请求参数、重试超时、证书和自定义模型。v2 键名是 `providers`（复数）：

```jsonc
{
  "providers": {
    "anthropic": {
      "settings": {
        "apiKey": "{env:ANTHROPIC_API_KEY}",
        "timeout": 600000,
        "cache": {
          "ttl": "1h"
        }
      },
      "headers": {
        "X-Custom-Header": "value"
      },
      "models": {
        "claude-sonnet-4-6": {
          "disabled": false,
          "limit": {
            "context": 200000,
            "output": 64000
          }
        }
      }
    }
  }
}
```

#### Provider 级字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `name` | string | Provider 显示名称 |
| `canonical` | string | 继承另一个内置 Provider 的默认配置与模型目录 |
| `env` | string[] | 自动检测 API Key 的环境变量名列表 |
| `package` | string | 适配器包名（如 `@opencode/ai/providers/openai-compatible` 或 `aisdk:@ai-sdk/...`） |
| `compatibility` | object | 该 Provider 下所有模型的默认兼容能力覆盖（模型级 `compatibility` 可单独覆写） |
| `settings` | object | Provider 运行参数（`apiKey`、`baseURL`、`timeout` 等），其余未知键会透传给底层 Provider 适配器 |
| `headers` | Record\<string, string\> | 附加到所有请求的自定义 HTTP 请求头 |
| `body` | Record\<string, Json\> | 合并到请求 JSON Body 中的额外字段 |
| `identity` | string | 引用顶层 `identities` 中的身份 ID，将其 Token 作为 `Authorization: Bearer` 发送（`v2.6.3` 起默认可用，不需要开关） |
| `discovery` | `{ format, path? }` | 从网关的模型列表动态发现模型，见下文「网关模型发现」 |
| `models` | Record\<string, ModelConfig\> | 按模型 ID 覆盖或新增模型配置（支持 `modelID`、`type`、`family`、`name`、`releaseDate`、`package`、`compatibility`、`realtime`、`settings`、`headers`、`body`、`capabilities`、`variants`、`cost`、`limit`、`disabled`） |

模型级别单独指定端点，写 `models.<模型ID>.settings.baseURL`。配置了 Provider 级 `baseURL` 时，它会替换模型目录里每个模型的端点；模型级 `settings` 后应用，仍然优先。

#### 网关模型发现 `discovery`

自定义 Provider 不必逐个列模型，用 `discovery` 让 OpenCode 去读网关自己的模型列表：

```jsonc
{
  "providers": {
    "company": {
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": { "baseURL": "https://gateway.example.com/v1" },
      "identity": "acme",
      "discovery": { "format": "openai" }
    }
  }
}
```

| `format` | 读取内容 | 不写 `path` 时的默认位置 |
| --- | --- | --- |
| `openai` | 模型 ID（跟随 `has_more`、`last_id` 翻页） | baseURL 的路径加 `/models` |
| `openrouter` | 除模型 ID 外，还有上下文与输出上限、输入模态、工具与推理支持、价格 | baseURL 的路径加 `/models` |
| `litellm` | LiteLLM 的模型信息；Key 读不了模型信息时退回普通列表 | baseURL 的路径去掉末尾的 `/v1`，再加 `/v1/model/info` |

`path` 是模型列表在 baseURL **主机**上的路径，不是拼在 baseURL 后面，也不能指向别的主机。以 `"baseURL": "https://gw.example.com/openai/v1"` 为例：

| `discovery` | 实际请求 |
| --- | --- |
| `{ "format": "openai" }` | `https://gw.example.com/openai/v1/models` |
| `{ "format": "litellm" }` | `https://gw.example.com/openai/v1/model/info` |
| `{ "format": "openai", "path": "/models" }` | `https://gw.example.com/models` |

要点：

- 发现请求的认证方式和聊天一样：先用 `identity` 的 Token，其次 `/connect` 里保存的 Key、`env` 变量或 `settings.apiKey`，并带上 Provider 的 `headers`。
- 网关没报告的信息，按模型 ID（带或不带 `provider/` 前缀）到 models.dev 上补；价格不补，因为网关可能另有计价。
- 你在 `models` 里写的条目优先于发现到的值。
- 列表每 10 分钟刷新一次，配置、Key 或登录状态变化时也会刷新；网关宕机时沿用上次的列表。

内置的 `litellm`、`kong`、`portkey`、`bifrost` Provider 自己发现模型，会忽略 `discovery`。其中 `litellm` 和 `kong` 默认可用，`portkey` 和 `bifrost` 仍需开启同名实验开关。

<AdInArticle />

#### 实时模型 `realtime`

`models.<id>.realtime` 声明一个实时（语音）模型怎么连接：`protocol`（如 `openai-realtime`、`gemini-live`）、可选的 `transports`（`webrtc`、`websocket`）和 `auth`（`ephemeral`、`none`、`direct`）。没有 `realtime` 的模型不会出现在语音模型列表里。

#### 模型上下文上限与内置上限插件

模型的可用窗口取 `limit.input` 和 `limit.context` 中较小的那个，只写其中一个就用那一个。配置里的 `limit` 按字段覆盖，`context`、`input`、`output` 各自独立。

`v2.6.3` 内置两个插件，会给部分模型套默认上限：

| 插件 ID | 作用范围 | 上限 |
| --- | --- | --- |
| `opencode.provider.claude-context-caps` | `family` 以 `claude` 开头的模型，来自任何 Provider | 窗口超过 432,000 时，把 `limit.context` 压到 432,000 |
| `opencode.provider.openai-context-caps` | 用 ChatGPT 或旧版 Codex 登录的 OpenAI 模型：Astra 和 GPT-6.1 之前的模型 | 输入上限 272,000 |
| 同上 | GPT-6.1 及更新的模型（直接用 API Key 的 Sol、Terra 也算） | 输入上限 500,000 |
| 同上 | 其他 Provider 上的 GPT 模型 | 取目录里第一次涨价对应的上下文长度 |

两个插件都只处理窗口**超过**上限的模型，窗口本来就小的模型原样保留。

::: tip 要整体退出上限，就禁用对应插件
在 `plugins` 里用 `-` 前缀关掉内置插件，其余插件不受影响：

```jsonc
{
  "plugins": ["-opencode.provider.openai-context-caps"]
}
```

Claude 的上限同理，写 `"-opencode.provider.claude-context-caps"`。这两个 ID 不在受保护名单里，可以被移除；`opencode.provider.opencode`（Console 连接）和 `opencode.config.policy`（策略执行）不可以。
:::

按源码的注册顺序，你在 `models.<id>.limit` 里显式写的值排在上述上限插件之后应用（源码注释写明「显式模型覆盖保持在靠后的注册位置」）。所以给单个模型放宽窗口时直接写 `limit`，并把 `input` 和 `context` 一起写：只调大 `context`，窗口仍停在原来的 `input` 上。

::: warning 已移除的 v1 Provider 字段
v1 的 `whitelist`、`blacklist`、`id` 在 v2 中已不再支持（规范化时安全跳过）。禁用单个模型请改用 `models.<id>.disabled: true`；管控整家 Provider 访问请改用顶层 `policies` 的 `provider.use` 规则。
:::

### 权限与策略

#### 工具权限 `permissions`

`v2.6.3` 的键名是 `permissions`（复数），值是有序规则数组，每条规则三个必填字段：`action`、`resource`、`effect`。

```jsonc
{
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git *", "effect": "allow" },
    { "action": "shell", "resource": "rm -rf *", "effect": "deny" }
  ]
}
```

- `action`：工具或动作名称，如 `"read"`、`"edit"`、`"shell"`（原 `bash`）、`"subagent"`（原 `task`）、`"glob"`、`"grep"`、`"webfetch"`（Code Mode `fetch()`）、`"websearch"`、`"execute"`（Code Mode 沙箱）、`"opencode_api"`（Code Mode 调 `opencode:///api/...`，`v2.7.0` 起）、`"external_directory"`、`"skill"`、`"artifact_publish"` 或 `"*"`。
- `resource`：通配符资源模式（文件路径支持 `~` 和 `$HOME` 展开，Shell 规则匹配命令文本）。
- `effect`：`"allow"`（自动允许）、`"ask"`（每次询问）或 `"deny"`（直接拒绝）。

v1 的 `permission` 对象写法和 `tools` 开关仍可用，加载时自动展开成规则数组，旧工具名也会改名（`bash` → `shell`、`task` → `subagent`、`write`/`patch`/`apply_patch` → `edit`）。详细用法见 [5.5 权限管控](/5-advanced/05-permissions)。

#### 访问策略 `policies`

顶层 `policies` 用于组织或个人精细管控 Provider、工具、MCP、Skill、插件和远程访问，每条声明是 `{ "action": "...", "resource": "...", "effect": "allow" | "deny" }`：

| `action` | `resource` 匹配对象 | 说明 |
| --- | --- | --- |
| `provider.use` | Provider ID（如 `openai`） | 控制允许或禁止使用哪些模型提供商 |
| `tool.use` | `<tool>:<input>`（如 `shell:git *`） | 组织级强制工具访问控制 |
| `mcp.use` | MCP 服务器名称 | 控制允许或禁止连接指定 MCP |
| `skill.use` | Skill ID | 控制允许或禁止加载指定 Skill |
| `plugin.use` | 插件目标（包名、Git/URL 或绝对路径） | 控制允许或禁止加载外部插件（**`v2.5.0` 起执行严格来源校验**） |
| `websearch.use` | Web 搜索提供方 ID（如 `opencode`、`exa`） | 控制允许使用的搜索后端 |
| `integration.connect` / `integration.use` | 集成 ID 或 `<integration>#<account>` | 控制可连接及可下发资源的集成账号 |
| `experimental.tool.auto` | `<tool>:<input>` | `deny` 禁止自动批准，每次必须重新确认 |
| `experimental.permission.save` | `<tool>:<input>` | `deny` 关闭「Always allow」持久化授权 |
| `experimental.server.pair` | `"*"` | `deny` 禁止设备配对、远程连接与远端访问隧道 |

旧的 `enabled_providers`、`disabled_providers` 和 `experimental.policies` 仍可用，会自动合并进顶层 `policies`。

```jsonc
{
  "policies": [
    { "action": "plugin.use", "resource": "*", "effect": "deny" },
    { "action": "plugin.use", "resource": "@acme/approved", "effect": "allow" },
    { "action": "plugin.use", "resource": "acme-*", "effect": "allow" },
    // Git / URL 必须精确写出完整来源，不能写 "git+https://*.corp.com/*"
    { "action": "plugin.use", "resource": "git+https://github.com/acme/repo.git", "effect": "allow" },
    { "action": "plugin.use", "resource": "/opt/plugins/*", "effect": "allow" }
  ]
}
```

::: danger `v2.5.0+` `plugin.use` 严格校验规则
在 `v2.5.0` 及以上版本中，服务端加载外部插件前会执行严格策略评估，避免通配符与别名绕过：

1. **解析真实安装目标**：npm / Git 声明会先解析真实安装源；形如 `alias@npm:real-pkg` 的别名按真实包名 `real-pkg` 校验；本地路径先做 `path.resolve` 消除 `..`。
2. **Git / URL 来源禁止通配符放行**：带协议 scheme 的来源（如 `git+https://...`、`github:...`），除了裸 `"*"` 之外，**任何包含 `*` 或 `?` 通配符的 `allow` 规则都不会匹配它**，必须写精确的完整来源字符串才能放行。
3. **`deny` 双重匹配**：`deny` 规则会同时比对解析后的真实目标和配置中的原始写法。
4. **不可解析 spec 一律拦下**：如果某条插件声明无法被 npm 解析，只要策略中存在**任意一条** `plugin.use` 的 `deny` 规则，该插件都会直接被拒绝加载。
:::

### Agent 配置

v2 的键名是 `agents`（复数），可以定义自定义 Agent，也可以覆盖内置 Agent（如 `build`、`plan`、`explore`、`title`、`compaction`）：

```jsonc
{
  "agents": {
    "code-reviewer": {
      "description": "只读代码审查子代理",
      "mode": "subagent",
      "model": "anthropic/claude-sonnet-4-6",
      "system": "你是严格的代码审查员，只读不改。",
      "steps": 15,
      "color": "#3B82F6",
      "request": {
        "body": {
          "temperature": 0.2
        }
      },
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" }
      ]
    }
  }
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `description` | string | Agent 简短说明，显示在 Agent 选择列表中 |
| `mode` | `"primary"` / `"subagent"` / `"all"` | Agent 角色类型 |
| `model` | string 或 object | 该 Agent 专用模型（支持 `"provider/model#variant"`） |
| `system` | string | System Prompt 人设指令（替代 v1 `prompt`） |
| `request` | `{ headers?, body? }` | 附加请求头与请求体参数（如 `temperature`、`top_p`） |
| `steps` | 正整数 | 最大自动迭代步数；达到上限后输出最终纯文本总结 |
| `color` | `#RRGGBB` | 界面显示颜色，v2 校验标准 6 位十六进制色值（不支持的旧主题色名会被忽略，不会导致 Agent 失效） |
| `hidden` | boolean | 是否在 `@` 补全与切换列表中隐藏 |
| `disabled` | boolean | 是否禁用此 Agent（替代 v1 `disable`） |
| `permissions` | 规则数组 | 该 Agent 专属权限规则，追加在全局 `permissions` 之后 |

v1 的 `agent`（单数）和 `mode` 仍可用，加载时自动转换：`prompt` → `system`，`disable` → `disabled`，`temperature`/`top_p`/`options` → `request.body`，`permission` → `permissions`，`maxSteps` → `steps`。

详细配置见 [5.2 自定义 Agent](/5-advanced/02a-agent-quickstart)。

### Command 配置

v2 的键名是 `commands`（复数），在配置文件里定义斜杠命令：

```jsonc
{
  "commands": {
    "test": {
      "template": "运行测试并显示失败结果",
      "description": "运行测试",
      "agent": "build",
      "model": "anthropic/claude-sonnet-4-6"
    },
    "component": {
      "template": "创建名为 $ARGUMENTS 的 React 组件",
      "description": "创建新组件"
    }
  }
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `template` | string | 提示词模板（必填），支持 `$ARGUMENTS` 等变量 |
| `description` | string | 命令说明 |
| `agent` | string | 执行该命令的 Agent |
| `model` | string 或 object | 执行该命令的模型 |
| `subagent` | boolean | 是否作为子代理运行（旧字段 `subtask` 作为已弃用别名保留） |

详细配置见 [5.4 快捷命令](/5-advanced/04-commands)。

### Formatter 配置

`v2.6.3` 里格式化器默认关闭，要显式开启：

```json
{ "formatter": true }
```

也可以按名称配置：

```jsonc
{
  "formatter": {
    "prettier": {
      "disabled": true
    },
    "custom-prettier": {
      "command": ["npx", "prettier", "--write", "$FILE"],
      "environment": {
        "NODE_ENV": "development"
      },
      "extensions": [".js", ".ts", ".jsx", ".tsx"]
    }
  }
}
```

设为 `false` 完全禁用格式化。

#### 多层合并规则

各层配置从低到高依次应用，`formatter` 的合并遵循四条规则：

1. **布尔值重置前层**：任何一层把 `formatter` 设为 `true` 或 `false`，都会清空更低层级之前配置过的所有自定义格式化器。
2. **对象层按名称叠加**：高层对象新增格式化器不会抹掉低层其他格式化器；同名条目未写的字段继续继承低层或内置默认。
3. **环境变量合并，数组替换**：同名条目的 `environment` 按键合并，而 `command` 和 `extensions` 一旦在高层提供就会整体替换低层数组。
4. **重新启用需显式声明**：低层配置了 `"disabled": true` 时，高层仅覆写 `command` 不会自动恢复它，必须显式写 `"disabled": false`。

详细配置见 [5.18 格式化器](/5-advanced/18-formatters)。

### MCP 配置

v2 把服务器统一放在 `mcp.servers` 下：

```jsonc
{
  "mcp": {
    "timeout": {
      "startup": 30000,
      "catalog": 15000,
      "execution": 60000
    },
    "servers": {
      "github-remote": {
        "type": "remote",
        "url": "https://api.githubcopilot.com/mcp/",
        "pool": true
      },
      "stateful-remote": {
        "type": "remote",
        "url": "https://mcp.example.com/sse",
        "pool": false
      },
      "local-fs": {
        "type": "local",
        "command": ["npx", "-y", "@modelcontextprotocol/server-filesystem", "."],
        "pool": false
      }
    }
  }
}
```

#### MCP 全局与服务器字段

| 字段 | 适用类型 | 类型 | 说明 | 默认值 |
| --- | --- | --- | --- | --- |
| `mcp.timeout` | 全局 / 单服务 | `{ startup?, catalog?, execution? }` | 建连初始化、拉取工具目录、执行工具的分阶段超时（毫秒）；兼容单数字写法 | - |
| `type` | 必填 | `"local"` / `"remote"` | 本地子进程或远程 HTTP/SSE 服务 | - |
| `command` / `cwd` / `environment` | `local` | `string[]` / `string` / `Record<string, string>` | 启动命令、工作目录（相对路径基于工作区解析）与环境变量 | - |
| `url` / `headers` / `oauth` / `identity` | `remote` | string / Record / object 或 `false` / string | 远程端点、自定义请求头、OAuth 配置（`false` 关闭）或引用 `identities` 中的身份 ID | - |
| `disabled` | 通用 | boolean | 是否禁用该 MCP 服务器 | `false` |
| `codemode` | 通用 | boolean | 是否通过 Code Mode 暴露该服务器的工具 | `true` |
| `protocol` | 通用 | `"auto"` / `"legacy"` / `"2026-07-28"` | MCP 协议版本协商策略 | `"auto"` |
| `pool` | 通用 | boolean | **连接池开关（`v2.5.0+`）**：在所有配置完全相同的目录间共享单条连接。仅当协商到 `2026-07-28` 协议（`"legacy"` 永不共享）且未配置 `identity` 时生效；本地服务还要求运行在宿主本地环境 | **远程默认 `true`**；**本地默认 `false`** |

不写 `timeout` 时，`startup` 与 `catalog` 默认各 `30000` 毫秒，`execution` 默认 12 小时。单台服务器写的 `timeout` 会覆盖全局 `mcp.timeout` 的同名阶段。

远程服务器的 `oauth` 用 snake_case 键名，`v2.6.3` 的原生写法如下（v1 的 `clientId` 这类驼峰写法只在旧的扁平 `mcp.<name>` 结构里会被转换）：

```jsonc
{
  "mcp": {
    "servers": {
      "sentry": {
        "type": "remote",
        "url": "https://mcp.sentry.dev/mcp",
        "headers": {
          "Authorization": "Bearer your-token"
        },
        "oauth": {
          "client_id": "xxx",
          "client_secret": "{env:MCP_CLIENT_SECRET}",
          "scope": "read write"
        }
      }
    }
  }
}
```

`oauth` 设为 `false` 可禁用自动 OAuth 检测。OAuth 还支持 `callback_port`、`redirect_uri`、`auth_server_metadata_url`。

合并时要留意：`mcp.servers.<name>` 是整体替换，高层重写同名服务器时，低层写的 `pool`、`codemode`、`timeout` 都不会保留。

基础用法见 [5.7 MCP 扩展](/5-advanced/07a-mcp-basics)，进阶用法见 [5.7b MCP 进阶](/5-advanced/07b-mcp-advanced)。

### Plugin 配置

v2 的键名是 `plugins`（复数），加载 npm 插件、本地插件，或用开关指令启停内置插件：

```jsonc
{
  "plugins": [
    "opencode-helicone-session",
    {
      "package": "./.opencode/plugins/my-plugin",
      "options": { "debug": true }
    },
    "-opencode.some-builtin"
  ]
}
```

| 写法 | 说明 |
| --- | --- |
| 字符串 | npm 包名（含 `@latest`、semver 范围、Git 源） |
| `{ "package": "...", "options": {...} }` | 带配置的插件。`package` 可以是包名，也可以是本地插件目录 |
| `"-包名"` | 禁用指令，移除前面加载的插件（含自动发现的） |

- 本地插件的相对路径（`./`、`../`）基于配置文件所在目录解析；绝对路径必须是目录，写成单个文件会被跳过。
- 各配置目录下的 `plugin/`、`plugins/` 子目录（如 `.opencode/plugin/`）里的 `.ts`、`.js` 文件和子目录会被自动发现，不需要写进配置。
- 嵌套在主仓库目录里的 Git worktree，会把主仓库的 `.opencode` 也当作上层配置目录。自动发现的插件如果在两边路径相同，以当前 worktree 里的为准，主仓库那份被丢掉（`v2.6.3` 新增）。显式写进 `plugins` 的条目不受这条规则影响。
- 纯 TUI 插件写在 `cli.json` 的 `plugins` 里，`opencode plugin add` 会自动分流。

外部插件的加载受 `policies` 里 `plugin.use` 的严格校验，规则见上面「访问策略 `policies`」一节。

详细配置见 [5.12 插件系统](/5-advanced/12a-plugins-basics)。

### LSP 配置

`lsp` 键在 `v2.6.3` 仍被 Schema 接受并保留（`false` 或按名称配置 `disabled`、`command`、`extensions`、`env`、`initialization`），但 v2 不再运行任何语言服务器，运行时没有代码读取它。`v2` 里也没有 `lsp` 工具和 LSP 诊断。

现状与替代方案（typecheck、lint、LSP MCP Server）见 [5.19 LSP 代码智能](/5-advanced/19-lsp)。

---

## 实验性功能与特性开关

`experimental` 用于控制预览中或可选项功能，**接口与默认状态可能随版本调整**：

```jsonc
{
  "experimental": {
    "artifacts": true,
    "image_generate": {
      "model": "google/gemini-3-pro-image"
    },
    "subagent_depth": 3,
    "location_idle_timeout": "60 minutes"
  }
}
```

### 高频 `experimental` 字段

| 字段 | 类型 | 说明 | 默认值 |
| --- | --- | --- | --- |
| `artifacts` | boolean | 开启实验性交互式静态产物发布能力（提供 `artifact_create` / `artifact_read` / `artifact_update` / `artifact_delete` 等工具） | 正式版关闭 |
| `image_generate` | boolean 或 `{ model? }` | 配置原生生图工具 `generate_image`。当已连接 Provider 包含生图模型时自动提供；可传 `{ "model": "providerID/modelID" }` 指定默认生图模型，或设 `false` 关闭 | 自动（有生图模型时启用） |
| `video_generate` | boolean 或 `{ model?, duration? }` | 配置原生视频生成工具 `generate_video`，用法与 `image_generate` 一致。`duration` 是默认视频时长（秒，正整数），只跟着同一处的 `model` 生效：Agent 没传时长且用的正是这个模型时才套用。宽高比与分辨率不是配置项，而是工具入参 | 自动（有视频模型时启用） |
| `subagent_depth` | 非负整数 | 子代理最大嵌套调用深度（替代已移除的顶层 `subagent_depth`）。默认两层：主会话 → 子代理 → 孙代理 | `2` |
| `location_idle_timeout` | 时长字符串或 `false` | 目录无会话活动多久后卸载对应服务；`false` 表示永不卸载 | `"60 minutes"` |
| `part_rows` | boolean | 将每个助手 part 独立写入 `session_part` 表行，而不是每次事件整条消息重写 | `true` |
| `machine_relays` | string[] 或 `false` | 远程 Machine 连接使用的自定义 Iroh Relay URL 列表；`false` 或 `[]` 禁用中继（仅直连 UDP），需重启服务生效 | 公共中继 |
| `all_flags` | boolean | 启用除 `optInOnly` 之外的所有特性标志（等同 `OPENCODE_FLAGS=all`）；单项配置优先于 `all_flags` | 未设置（设为 `false` 不会关闭任何开关） |
| `session_tools` | boolean | 已废弃，没有任何代码读取：跨会话工具 `opencode.session.create` / `opencode.session.prompt` 在本地会话始终可用 | - |

`mcp_skills`、`identities`、`litellm` 三个开关已从注册表移除，对应功能默认可用。`identities`（连同 `providers.<id>.identity`）、`litellm` 和 `kong` 都不需要再开实验开关；`mcp_skills` 也不再需要。完整的 29 个开关清单见[实验性功能汇总](/appendix/experimental-features)。

### 特性开关的优先级

注册表里的开关（`artifacts`、`mcp_apps`、`project_overlay`、`session_asset` 等，共 29 个）既可以写 `experimental.<开关名>`，也可以用环境变量 `OPENCODE_FLAGS=flag1,-flag2`：

| 优先级 | 来源 | 说明 |
| --- | --- | --- |
| 1 | `OPENCODE_FLAGS` | `开关名` 或 `-开关名`，然后是 `all` |
| 2 | `experimental.<开关名>` | 取优先级最高、且设置了 `experimental` 的那份配置 |
| 3 | `experimental.all_flags: true` | 等同 `OPENCODE_FLAGS=all`；设为 `false` 不会关闭任何开关 |
| 4 | 构建默认值 | 本地和 dev 构建开启，正式版关闭 |

三条例外：

- **opt-in 开关**：`todo`、`model_speeds` 不吃 `all` 和 `all_flags`，必须在 `OPENCODE_FLAGS` 或 `experimental.<开关名>` 里点名（旧版 `codemode_wait`、`env_secrets`、`idle_compaction` 已于 `v2.6.7` 移除）。
- **仅本地构建**：`opencode_api` 在正式版里无论怎么设都是关闭的。
- **TUI 界面类开关**：`rich_media` 由 TUI 自己读取，只看 `OPENCODE_FLAGS` 和 `cli.json` 的 `experimental`，不看 `opencode.json`。

所以在 TUI 里内联播放视频、画中画，要这样开：

```jsonc
// ~/.config/opencode/cli.json
{
  "experimental": {
    "rich_media": true
  }
}
```

```bash
OPENCODE_FLAGS=rich_media opencode
```

`cli.json` 里的 `all_flags` 同样参与 TUI 侧的解析，所以 TUI 和服务端的开关状态可以不一样。

`OPENCODE_FLAGS` 和配置文件对服务端开关的生效条件见 [实验性功能汇总](/appendix/experimental-features)。

::: tip 关于 Hook（事件钩子）
Hook 功能通过**插件系统**实现，不是 `experimental` 配置。详见 [5.12c Hooks 机制](/5-advanced/12c-hooks)。
:::

---

## v1 → v2.6.3 常见失效字段对照表

OpenCode v2 内置了配置规范化器，老配置不用推倒重写。同一文件里新旧键同时出现且取值冲突时，**v2 原生键优先**，并在服务日志中记录一条 `conflict` 级别的诊断。

### 自动兼容的键名

| v1 写法 | `v2.6.3` 处理 | 推荐写法 |
| --- | --- | --- |
| `provider`（单数）+ `options` | 自动拆成 `settings`、`headers`、`body`；`setCacheKey` 迁至 `compatibility.supportsPromptCacheKey` | `providers.<id>.settings` |
| `provider.<id>.models.<m>.provider.api` | 自动迁移 | `providers.<id>.models.<m>.settings.baseURL` |
| `small_model` | 自动迁移 | `agents.title.model` |
| `agent` / `mode` | 自动迁移 | `agents` |
| Agent 的 `prompt` / `disable` / `maxSteps` | 自动迁移 | `system` / `disabled` / `steps` |
| `permission` / `tools` | 对象映射自动展开为有序规则数组 | `permissions` |
| `command` | `subtask` 兼容映射为 `subagent` | `commands` |
| `plugin` | v1 元组 `[pkg, opts]` 自动转为对象 | `plugins` |
| `mcp.<name>`（扁平） | 自动归入 `mcp.servers`；`enabled` 反转映射为 `disabled` | `mcp.servers.<name>` |
| `experimental.mcp_timeout` | 仅映射为 `catalog` 与 `execution` | `mcp.timeout` |
| `enabled_providers` / `disabled_providers` | 自动转为 `provider.use` 策略 | `policies` |
| `autoupdate` | `false` → `"disable"`，`"notify"` → `"notify"`，`true` → `"auto"` | `update` |
| `snapshot` / `attachment` / `reference` | 原样映射 | `snapshots` / `media` / `references` |
| `skills: { paths, urls }` | 自动合并展平为数组 | `skills: string[]` |
| `compaction.reserved` / `preserve_recent_tokens` | 原样映射（`buffer` 新增百分比写法） | `compaction.buffer` / `compaction.keep.tokens` |

### 已移除或失效的字段

残留以下字段**不会阻塞 OpenCode 启动**，但要清楚它们的真实状态：

| 旧字段 | `v2.6.3` 中的实际状态 | 替代方案 |
| --- | --- | --- |
| `share` / `autoshare` | **Schema 仍接受但运行时已失效**：会话分享服务已于 `v1.19.1` 下线，`v2.6.3` 仅为兼容旧文件保留解析，服务端没有任何读取逻辑 | 分享功能已停用；如需导出记录，请用 `opencode session export` |
| `enterprise`（`enterprise.url`） | **Schema 仍接受但运行时已失效**：原用于企业分享服务地址，v2 运行时已无消费方 | GitHub Enterprise 接入改在 `/connect` 选 GitHub Copilot 的 Enterprise 选项完成 |
| `logLevel`（顶层） | 规范化跳过（`unsupported`） | 改用环境变量 `OPENCODE_LOG_LEVEL=DEBUG\|INFO\|WARN\|ERROR` |
| `server`（顶层） | 规范化跳过（`unsupported`） | 改用 `opencode serve --port ... --hostname ...` 或 `opencode service set` 管理后台服务 |
| `subagent_depth`（顶层） | 规范化跳过（`unsupported`） | 移至 `experimental.subagent_depth` |
| `layout`（顶层） | 规范化跳过（`unsupported`） | 已移除 |
| `theme` / `keybinds` / `tui`（主配置顶层） | 主配置中忽略 | 全部迁移至全局 `~/.config/opencode/cli.json` |
| `~/.config/opencode/tui.json` | 仅作一次性迁移来源 | `~/.config/opencode/cli.json` |
| `compaction.prune`、`compaction.tail_turns` | 规范化跳过（`unsupported`） | 改用 `compaction.buffer` 与 `compaction.keep.tokens` |
| `experimental.automations`、`experimental.schedules` | 已移除并打印 `removed` 警告 | 改用顶层 `automations`（默认已开启） |
| `experimental.batch_tool`、`openTelemetry`、`disable_paste_summary`、`continue_loop_on_deny`、`primary_tools` | 规范化跳过（`unsupported`） | 粘贴摘要改在 `cli.json` 中用 `prompt.paste: "full"` 控制，其余已移除 |
| `experimental.portable_shell_scanner`、`experimental.codemode_vm` | 已废弃（解析但忽略） | Shell 安全扫描器与 Code Mode VM 现已始终内置启用 |
| `experimental.session_tools` | 已废弃（解析但忽略），没有任何读取方 | 不用写：`opencode.session.create` / `opencode.session.prompt` 在本地会话始终可用 |
| `experimental.mcp_skills`、`experimental.identities`、`experimental.litellm` | 已移出注册表，再写会被忽略 | 不用写：MCP Skills、企业身份、LiteLLM 默认可用 |
| `experimental.policies` | 已废弃 | 顶层 `policies`，旧值自动合并进去 |
| `provider.<id>.whitelist` / `blacklist` / `id` | 规范化跳过（`unsupported`） | 改用 `providers.<id>.models.<model>.disabled` 或 `policies` |
| `provider.<id>.models.<m>.release_date` / `attachment` / `reasoning` / `temperature` / `experimental` | 规范化跳过（`unsupported`） | 改用 v2 模型 Schema 字段 `releaseDate`、`capabilities`、`request`/`body` |
| `lsp` | Schema 仍接受并保留，没有运行效果 | v2 不运行语言服务器，替代方案见 [5.19 LSP 代码智能](/5-advanced/19-lsp) |

想确认旧配置里到底有哪些键被跳过了：先运行 `opencode debug paths log` 找到日志目录，在 `opencode.log` 中搜索 `configuration normalization diagnostic` 即可逐条定位。遇到问题也可查阅 [故障排除](/appendix/troubleshoot)。

---

## 完整配置示例

主配置 `.opencode/opencode.jsonc`：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",

  // === 模型 ===
  "model": "anthropic/claude-sonnet-4-6",
  "default_agent": "build",
  "agents": {
    "title": { "model": "anthropic/claude-haiku-4-5" },
    "code-reviewer": {
      "description": "只读代码审查子代理",
      "mode": "subagent",
      "system": "你是严格的代码审查员，只读不改。",
      "steps": 15,
      "permissions": [
        { "action": "edit", "resource": "*", "effect": "deny" }
      ]
    }
  },

  // === Provider ===
  "providers": {
    "anthropic": {
      "settings": {
        "apiKey": "{env:ANTHROPIC_API_KEY}",
        "timeout": 600000
      }
    }
  },

  // === 权限与策略 ===
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git *", "effect": "allow" }
  ],
  "policies": [
    { "action": "plugin.use", "resource": "*", "effect": "deny" },
    { "action": "plugin.use", "resource": "@acme/approved", "effect": "allow" }
  ],

  // === 命令 ===
  "commands": {
    "test": {
      "template": "运行测试并显示失败结果",
      "description": "运行测试"
    }
  },

  // === 格式化器 ===
  "formatter": true,

  // === MCP ===
  "mcp": {
    "timeout": { "startup": 30000, "execution": 120000 },
    "servers": {
      "context7": {
        "type": "local",
        "command": ["npx", "-y", "@upstash/context7-mcp"],
        "pool": false
      },
      "github-remote": {
        "type": "remote",
        "url": "https://api.githubcopilot.com/mcp/",
        "pool": true
      }
    }
  },

  // === 行为 ===
  "compaction": {
    "auto": true,
    "background": true,
    "buffer": "20%"
  },
  "watcher": {
    "ignore": ["node_modules/**", "dist/**"]
  },
  "instructions": ["CONTRIBUTING.md"]
}
```

界面配置 `~/.config/opencode/cli.json`：

```jsonc
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "theme": {
    "name": "opencode",
    "mode": "dark"
  },
  "diffs": {
    "view": "auto"
  },
  "scroll": {
    "speed": 3
  },
  "keybinds": {
    "leader": "ctrl+x",
    "session.new": "<leader>n"
  }
}
```

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 主配置写了 `theme` / `keybinds` / `tui` | 配置文件放错 | 移到 `~/.config/opencode/cli.json` |
| 还在维护 `tui.json` | v1 文件名 | `cli.json` 生成后只改 `cli.json` |
| 快捷键键名写 `session_new` | v1 下划线键名 | `cli.json` 里用点分隔命令 ID，如 `session.new` |
| `theme` 写成字符串 | `cli.json` 里 `theme` 是对象 | 写成 `{ "name": "...", "mode": "..." }` |
| 用了旧的单数键 | v1 写法 | 仍能自动兼容；新配置用 `providers`、`permissions`、`agents`、`commands`、`plugins` |
| `permissions` 里写 `bash` 不生效 | 改名只发生在 v1 键的转换里 | 数组里直接写 `shell` |
| 项目的 MCP 配置“丢”了几个字段 | `mcp.servers.<name>` 是整体替换 | 在高层把该服务器的字段写全 |
| 全局的 `experimental` 开关被项目盖掉 | 特性开关整块取值 | 把要开的开关写到优先级最高的那份 `experimental` 里 |
| 在 `opencode.json` 开 `rich_media` 没反应 | TUI 开关不看主配置 | 写进 `cli.json` 的 `experimental`，或用 `OPENCODE_FLAGS` |
| 写了 `server`、`logLevel` 不生效 | 规范化时被跳过 | 用 `opencode serve` 参数或 `opencode service set`；日志级别用 `OPENCODE_LOG_LEVEL` |
| 低层禁用的格式化器没恢复 | 需显式声明 | 高层写 `"disabled": false` |
| baseURL 不生效 | 位置错误 | Provider 级写 `settings.baseURL`，模型级写 `models.<id>.settings.baseURL` |
| 自定义 LSP 不启动 | v2 不运行语言服务器 | 见 [5.19 LSP 代码智能](/5-advanced/19-lsp) |

---

## 配置键名速查表

| 配置项 | v2 原生键名 | v1 旧键名（自动兼容） |
| --- | --- | --- |
| Provider | `providers` | `provider` |
| Permission | `permissions` | `permission` / `tools` |
| Agent | `agents` | `agent` / `mode` |
| Command | `commands` | `command` |
| Plugin | `plugins` | `plugin` |
| MCP | `mcp.servers` / `mcp.timeout` | `mcp.<name>` / `experimental.mcp_timeout` |
| Formatter | `formatter` | 同名 |
| Compaction | `compaction.buffer` / `compaction.keep.tokens` | `compaction.reserved` / `compaction.preserve_recent_tokens` |
| 小模型 | `agents.title.model` | `small_model` |
| 更新策略 | `update` | `autoupdate` |
| 快照 | `snapshots` | `snapshot` |
| 媒体 | `media` | `attachment` |
| 外部上下文 | `references` | `reference` |
| 访问策略 | `policies` | `enabled_providers` / `disabled_providers` / `experimental.policies` |
| 主题、快捷键 | `~/.config/opencode/cli.json` 的 `theme`、`keybinds` | 主配置 `theme` / `keybinds` / `tui`、`tui.json` |

新写配置一律用 v2 原生键名。`opencode debug config` 输出的也是规范化之后的 v2 结构。

---

## 本课小结

你学会了：

1. `cli.json` 的定位：只有全局一份，`theme` 是对象，快捷键用点分隔命令 ID，`tui.json` 只作迁移来源
2. 多层合并：标量整体覆盖，`permissions` 拼接且后匹配优先，`policies` 反向优先，`agents` 按字段覆盖，`providers` 深度合并，`mcp.servers` 整体替换
3. 功能配置：`providers`（含 `discovery` 网关模型发现、`realtime`、上下文上限插件）、`permissions` 与 `policies`、`agents`、`commands`、`formatter`、`mcp.servers`（`pool`、`codemode`、`timeout`、`oauth`）、`plugins` 与 `plugin.use`
4. `experimental` 开关的优先级，以及 `rich_media` 这类 TUI 开关要写 `cli.json` 或用 `OPENCODE_FLAGS`
5. v1 到 `v2.6.3` 的键名对照和失效字段清单
6. 受管配置与企业下发：受管目录、macOS MDM、Windows Group Policy 三者的优先级，以及 Console 工作区配置能带什么、排在哪一层

---

## 相关资源

- [5.1a 配置基础](/5-advanced/01a-config-basics) - 加载顺序与核心字段
- [配置详解](/appendix/config-ref) - 完整字段参考
- [实验性功能汇总](/appendix/experimental-features) - `OPENCODE_FLAGS` 与 `experimental` 字段
- [CLI 命令参考](/appendix/cli) - `opencode serve`、`opencode service`、`opencode debug`
- [迁移指南](/appendix/migration) - v1 升级细节
- [快捷键速查](/appendix/keybinds) - 点分隔命令 ID 完整列表
- [5.2 自定义 Agent](/5-advanced/02a-agent-quickstart) - Agent 详细配置
- [5.4 快捷命令](/5-advanced/04-commands) - 命令详细配置
- [5.5 权限管控](/5-advanced/05-permissions) - 权限详细配置
- [5.6a 主题系统](/5-advanced/06a-themes)、[5.6b 快捷键](/5-advanced/06b-keybinds) - 界面配置
- [5.7 MCP 扩展](/5-advanced/07a-mcp-basics)、[5.7b MCP 进阶](/5-advanced/07b-mcp-advanced) - MCP 详细配置
- [5.12 插件系统](/5-advanced/12a-plugins-basics)、[5.12c Hooks 机制](/5-advanced/12c-hooks) - 插件与 Hook
- [5.18 格式化器](/5-advanced/18-formatters)、[5.19 LSP 代码智能](/5-advanced/19-lsp)、[5.20 上下文压缩](/5-advanced/20-compaction) - 专题详解
- [5.22 调试与诊断工具](/5-advanced/22-debugging) - 用 `opencode debug config` 排查配置

---

## 下一课预告

> 下一课我们学习 [5.2 自定义 Agent](./02a-agent-quickstart)，把本课的 `agents` 配置用起来：从零创建一个专属 Agent，写好 `system` 人设，配对 `permissions`，再让它按需调用子代理。

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.6.3`（commit `af61279cc079a90a911258eea4d20790a4ad2ac7`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `cli.json` Schema 地址与旧 `tabs.enabled` 兼容 | [`packages/cli/src/config/schema.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/schema.ts#L4-L18) | 4-18 |
| `cli.json` 路径、`OPENCODE_CLI_CONFIG_CONTENT`、读取与合并 | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/config.ts#L26-L70) | 26-70 |
| 深度合并实现 | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/config.ts#L121-L143) | 121-143 |
| TUI 界面偏好 Schema（`theme`、`session`、`attention`、`diffs`、`experimental`） | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L70-L263) | 70-263 |
| TUI 默认值解析 | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/index.tsx#L295-L347) | 295-347 |
| 点分隔快捷键定义与禁用值 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L28-L313) | 28-313 |
| 命令面板的默认按键 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L57) | 57 |
| `cli.json` 就地规范化（`copy_on_select`、旧键名重命名） | [`packages/cli/src/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/migrate.ts#L37-L98) | 37-98 |
| 旧 `tui.json`、`kv.json` 迁移到 `cli.json` | [`packages/cli/src/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/migrate.ts#L100-L116) | 100-116 |
| 迁移的字段映射 | [`packages/cli/src/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/config/migrate.ts#L160-L258) | 160-258 |
| 整体覆盖：`Config.latest` | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L34-L37) | 34-37 |
| 托管设置最后加载，MDM 与 Group Policy 高于 system 目录 | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L362-L388) | 362-388 |
| 最终条目顺序与 `project_overlay` | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L423-L446) | 423-446 |
| 集成文档（Console 配置）紧跟托管策略加载 | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L389-L431) | 389-431 |
| `integration.use` 只能由托管策略拒绝，被拒的文档保留策略 | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L262-L277) | 262-277 |
| `.well-known/opencode` 远程配置，刷新失败保留上次结果 | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config.ts#L208-L245) | 208-245 |
| 受管目录、MDM plist 路径、Group Policy 注册表键 | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L30-L69) | 30-69 |
| 自定义 system 目录会跳过 MDM 与 Group Policy | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/discovery.ts#L155-L165) | 155-165 |
| 读取 Group Policy 的 `Config` 值：Bun 用 `RegGetValueW`，64 位视图 | [`packages/core/src/config/host.bun.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/host.bun.ts#L26-L56) | 26-56 |
| Node 构建退回 `reg.exe` | [`packages/core/src/config/host.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/host.ts#L15-L40) | 15-40 |
| Windows 注册表读取的测试（仅 Windows CI 运行） | [`packages/core/test/config/config.test.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/test/config/config.test.ts#L486-L511) | 486-511 |
| 集成文档只接受白名单里的键 | [`packages/core/src/config/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/integration.ts#L66-L98) | 66-98 |
| 集成文档的清理：去凭证、去 `allow`、只留远程 MCP | [`packages/core/src/config/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/integration.ts#L131-L213) | 131-213 |
| Console 拉取 `GET /api/v2/config` 并交给 Config | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L331-L358) / [`661-693`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L661-L693) | 331-358 / 661-693 |
| Console 配置按工作区共享缓存，默认 5 分钟刷新 | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L38) / [`247-313`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/opencode.ts#L247-L313) | 38, 247-313 |
| `permissions` 拼接、`default_agent` | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/agent.ts#L63-L72) | 63-72 |
| `agents.<id>` 按字段覆盖、`disabled`、`permissions` 追加 | [`packages/core/src/config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/agent.ts#L74-L106) | 74-106 |
| 权限匹配：后匹配覆盖、默认 `ask` | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/permission/policy.ts#L104-L135) | 104-135 |
| `policies` 反向优先（早加载者胜） | [`packages/core/src/managed-policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/managed-policy.ts#L10-L43) | 10-43 |
| `compaction`、`watcher.ignore`、`websearch` 等的合并方式 | [`packages/core/src/config/plugin/observers.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/observers.ts#L69-L142) | 69-142 |
| `providers` 按字段覆盖与深度合并 | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/provider.ts#L192-L219) | 192-219 |
| Provider 级模型种子与 `limit` 合并 | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/provider.ts#L60-L103) | 60-103 |
| 模型级覆盖靠后注册，含 `realtime` 与 `limit` 按字段合并 | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/provider.ts#L105-L154) / [`221-256`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/provider.ts#L221-L256) | 105-154 / 221-256 |
| `mergeOverlay` 与 `mergeHeaders` | [`packages/core/src/aisdk-native.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/aisdk-native.ts#L28-L66) | 28-66 |
| `Discovery` Schema 与三种 `format` | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L75-L89) | 75-89 |
| 模型 `limit` 与 `realtime` 字段 | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L54-L58) / [`101`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L101) | 54-58 / 101 |
| Provider Schema（`identity`、`discovery`、`models`） | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/provider.ts#L130-L145) | 130-145 |
| `Realtime` 结构：`protocol`、`transports`、`auth` | [`packages/schema/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/model.ts#L121-L133) | 121-133 |
| 模型发现：`path` 相对 baseURL 主机，默认路径 | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L395-L403) | 395-403 |
| 模型发现插件与三种 `format` 的解析 | [`packages/core/src/plugin/provider/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L150-L151) / [`406-459`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/discovery.ts#L406-L459) | 150-151 / 406-459 |
| 模型发现每 10 分钟刷新 | [`packages/core/src/shared-cache.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/shared-cache.ts#L9) | 9 |
| Claude 上下文上限插件：432,000 | [`packages/core/src/plugin/provider/claude-context-caps.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/claude-context-caps.ts#L6-L26) | 6-26 |
| OpenAI 上下文上限插件：272,000 / 500,000 | [`packages/core/src/plugin/provider/openai-context-caps.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai-context-caps.ts#L14-L51) / [`74-81`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider/openai-context-caps.ts#L74-L81) | 14-51 / 74-81 |
| 上限只作用于窗口超过阈值的模型（测试） | [`packages/core/test/plugin/provider-openai-context-caps.test.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/test/plugin/provider-openai-context-caps.test.ts#L149-L184) | 149-184 |
| 窗口取 `limit.input` 与 `limit.context` 中较小的 | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L1381-L1382) | 1381-1382 |
| 上限插件在 `pre` 组，配置插件在 `post` 组 | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L226-L305) / [`provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/provider.ts#L41-L79) | 226-305 / 41-79 |
| 插件按列表顺序逐个激活 | [`packages/core/src/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin.ts#L104-L199) | 104-199 |
| `-插件ID` 移除内置插件，受保护 ID 除外 | [`packages/core/src/plugin/supervisor.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/supervisor.ts#L34-L40) / [`internal.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/internal.ts#L309) | 34-40 / 309 |
| `mcp.servers` 整体替换、`mcp.timeout` 逐项覆盖 | [`packages/core/src/config/plugin/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/mcp.ts#L39-L56) | 39-56 |
| MCP 服务器字段（`pool`、`codemode`、`timeout`、`oauth`、`protocol`） | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/mcp.ts#L7-L76) | 7-76 |
| 连接池默认值（远程 `true`、本地 `false`） | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L913-L916) | 913-916 |
| MCP 超时默认值 | [`packages/core/src/mcp/client.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/client.ts#L79-L81) | 79-81 |
| `oauth: false` 跳过自动检测 | [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/mcp/index.ts#L601) | 601 |
| `formatter` 布尔重置与对象合并 | [`packages/core/src/config/plugin/formatter.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/formatter.ts#L29-L76) | 29-76 |
| Formatter Schema | [`packages/schema/src/config/formatter.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/formatter.ts#L6-L13) | 6-13 |
| 插件解析（字符串、对象、`-包名`） | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/source.ts#L118-L125) | 118-125 |
| 插件路径解析、自动发现与显式配置的先后 | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/source.ts#L132-L166) | 132-166 |
| 嵌套 worktree 里，当前 worktree 的自动发现插件优先 | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/source.ts#L201-L249) | 201-249 |
| 自动发现的插件目录名 | [`packages/core/src/plugin/source-directory.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/source-directory.ts#L7-L33) | 7-33 |
| Plugin Schema | [`packages/schema/src/config/plugin.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/plugin.ts#L6-L14) | 6-14 |
| 策略 `action` 列表与声明格式 | [`packages/schema/src/config/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/policy.ts#L24-L43) | 24-43 |
| `plugin.use` 严格来源校验 | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/module.ts#L47-L75) | 47-75 |
| Agent Schema | [`packages/schema/src/config/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/agent.ts#L9-L27) | 9-27 |
| Command Schema | [`packages/schema/src/config/command.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/command.ts#L7-L14) | 7-14 |
| 命令按名称覆盖 | [`packages/core/src/config/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/command.ts#L51-L57) | 51-57 |
| Reference Schema | [`packages/schema/src/config/reference.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/reference.ts#L6-L22) | 6-22 |
| `instructions` 合并去重、相对路径解析 | [`packages/core/src/config/plugin/instruction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/instruction.ts#L105-L176) | 105-176 |
| Compaction Schema | [`packages/schema/src/config/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/compaction.ts#L6-L27) | 6-27 |
| Compaction 预留常量与运行时默认值 | [`packages/core/src/session/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L156-L164) / [`304-312`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/session/compaction.ts#L304-L312) | 156-164 / 304-312 |
| 实验性功能 Schema | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/experimental.ts#L10-L86) | 10-86 |
| 特性开关注册表、`ui`、`optInOnly`、`localOnly` | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/flag.ts#L10-L78) | 10-78 |
| 开关优先级解析 | [`packages/core/src/flag/resolve.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/flag/resolve.ts#L33-L66) | 33-66 |
| TUI 侧读取 `rich_media` | [`packages/tui/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/flag.ts#L11-L29) | 11-29 |
| LSP Schema | [`packages/schema/src/config/lsp.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/lsp.ts#L6-L19) | 6-19 |
| `formatter` / `lsp` 的规范化解析（布尔或按名称的对象） | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L544-L560) | 544-560 |
| 被跳过的旧顶层与 `experimental` 字段 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L46-L53) | 46-53 |
| `experimental` 只解析 Schema 认识的键，其余忽略 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L496-L527) | 496-527 |
| v1 键名自动转换总入口 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L58-L255) | 58-255 |
| `compaction.prune` 等跳过与缓冲迁移 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L389-L447) | 389-447 |
| `enabled_providers` 等转 `policies` | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L449-L494) | 449-494 |
| `experimental.automations` 等已移除项 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/normalize.ts#L509-L516) | 509-516 |
| v1 Agent / Command / MCP / Provider 迁移函数 | [`packages/core/src/v1/config/migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/v1/config/migrate.ts#L29-L195) | 29-195 |
| `update` 策略读取与默认值 `"notify"` | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L127-L142) / [`198-206`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/updater.ts#L198-L206) | 127-142 / 198-206 |
| `serve` 的地址、端口、CORS | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/server-process.ts#L102-L123) / [`commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/commands.ts#L634-L645) | 102-123 / 634-645 |
| 后台服务可配置的键 | [`packages/cli/src/services/service-config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/service-config.ts#L16-L29) | 16-29 |
| `share` 仍在 Schema 中 | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L43-L52) | 43-52 |
| 会话分享已移除 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L127-L129) | 127-129 |
| 主配置顶层 Schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L27-L126) | 27-126 |
| `tool_output` 默认阈值 | [`packages/core/src/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool-output.ts#L13-L16) | 13-16 |
| `opencode debug config` 输出与脱敏 | [`packages/cli/src/commands/handlers/debug/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/debug/config.ts#L10-L18) | 10-18 |

**关键常量与默认值**：
- `unsupportedTopLevel = ["logLevel", "server", "subagent_depth", "layout"]`（`core/src/config/normalize.ts`）：规范化阶段跳过的旧顶层字段
- `unsupportedExperimental`（`core/src/config/normalize.ts`）：`disable_paste_summary`、`batch_tool`、`openTelemetry`、`primary_tools`、`continue_loop_on_deny`
- `registryKey = "HKLM\\SOFTWARE\\Policies\\opencode"`（`core/src/config/discovery.ts`）：Windows Group Policy 的注册表键，`Config` 字符串值是一段 JSON
- 连接池默认值的运行时判定（`core/src/mcp/index.ts`）：`config.type === "remote" ? config.pool !== false : config.pool === true && environment.local === true`，即远程默认共享，本地需显式开启且要求宿主本地环境
- `DEFAULT_STARTUP_TIMEOUT = 30_000`、`DEFAULT_CATALOG_TIMEOUT = 30_000`、`DEFAULT_EXECUTION_TIMEOUT = 12 * 60 * 60 * 1_000`（`core/src/mcp/client.ts`）
- `context = 432_000`（`core/src/plugin/provider/claude-context-caps.ts`）；`legacyInput = 272_000`、`currentInput = 500_000`（`core/src/plugin/provider/openai-context-caps.ts`）
- `LeaderDefault = "ctrl+x"`（`tui/src/config/keybind.ts`）

**关键函数**：
- `Config.latest(entries, key)`：整体覆盖的实现，取最后一份定义了该键的文档
- `ManagedPolicy.statements(entries)`：把文档倒序展开成策略列表，早加载的策略优先
- `ConfigHost.registryConfig()`：读取 Windows Group Policy 的 `Config` 值，未部署时返回 `undefined`
- `ConfigIntegration.make()`：把远程配置整理成只含白名单键的集成文档
- `FlagResolve.resolve()`：按 `OPENCODE_FLAGS` → `experimental.<key>` → `all_flags` → 构建默认值的顺序解析开关
- `ConfigNormalize.normalize(input)`：把 v1 键名转换成 v2 结构，并产出诊断信息
- `SessionCompaction.inputWindow(limit)`：`limit.input` 与 `limit.context` 取较小者作为模型窗口

</details>
