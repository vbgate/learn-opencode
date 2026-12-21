---
title: CLI 命令参考
description: "OpenCode CLI 命令行完整参考手册（对齐 v2.5.1）：汇总 run、serve、mini、api、acp、pair、auth、models、mcp、plugin、session、service、debug 与 upgrade 等子命令、全局选项与 v1 迁移对照。"
---

# CLI 命令参考

> `opencode` 命令行工具的所有命令和选项，对齐 OpenCode `v2.5.1`

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/appendix/cli-notes.mini.webp"
     alt="CLI 命令参考学霸笔记"
     data-zoom-src="/images/appendix/cli-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## 命令速览

| 命令 | 功能 |
|------|------|
| `opencode [directory]` | 启动 TUI 交互界面（默认命令） |
| `opencode mini` | 启动精简交互界面 Mini |
| `opencode run` | 非交互执行一次任务 |
| `opencode serve` | 启动 API 和 Web 服务器 |
| `opencode api` | 向运行中的服务器发一次请求 |
| `opencode acp` | 启动 ACP（Agent Client Protocol）服务器 |
| `opencode pair` | 打印一次性配对链接，连接浏览器或 App |
| `opencode auth` | 管理集成与凭证 |
| `opencode models` | 列出可用模型 |
| `opencode mcp` | 管理 MCP 服务器 |
| `opencode plugin` | 管理插件 |
| `opencode session` | 管理会话 |
| `opencode stats` | 使用统计 |
| `opencode service` | 管理后台服务 |
| `opencode debug` | 调试与排错工具 |
| `opencode machine` | 管理远程机器（需要 `machines` 特性开关） |
| `opencode reload` | 重新加载配置 |
| `opencode upgrade`（别名 `update`） | 升级到最新或指定版本 |
| `opencode uninstall` | 卸载 OpenCode |

### v1 命令迁移对照

旧教程里的这些写法在 `v2.5.1` 已经不适用：

| v1 写法 | v2.5.1 写法 |
|---------|-------------|
| `opencode --mini` | `opencode mini` |
| `opencode web`、`opencode attach <url>` | 服务器用 `opencode serve`；连接用 `opencode --server <url>` 或 `opencode mini --server <url>` |
| `opencode export`、`opencode import` | `opencode session export`、`opencode session import` |
| `opencode agent list`、`opencode agent create` | `opencode debug agents`（只读列表，`create` 已移除） |
| `opencode github`、`opencode pr` | 已移除 |
| `opencode run --attach <url>` | 连接已有服务改用 `opencode run --server <url>` |
| `opencode run --port` | 已移除。私有服务器用 `--standalone`（随机端口）；要指定端口，先 `opencode serve --port` 再配 `--server` |
| `opencode run --variant high` | 变体写进模型参数：`-m provider/model#high` |
| `opencode run --command <name>`、`--share` | 已移除 |
| `opencode auth ls`、`opencode mcp ls` | `opencode auth list`、`opencode mcp list`（没有 `ls` 别名） |
| `opencode mcp debug <name>`、`opencode mcp auth list` | 已移除 |
| `opencode uninstall --keep-config`、`--keep-data` | 已移除：卸载默认保留会话数据、配置和状态 |

---

## 全局选项

| 选项 | 说明 | 适用范围 |
|------|------|---------|
| `--help` / `-h` | 显示帮助 | 所有命令 |
| `--version` / `-v` | 显示版本号 | 所有命令 |
| `--log-level <level>` | 最低日志级别：`all`、`trace`、`debug`、`info`、`warn`、`warning`、`error`、`fatal`、`none` | 所有命令 |
| `--completions <shell>` | 输出 shell 补全脚本：`bash`、`zsh`、`fish`、`powershell`、`sh`、`pwsh` | 所有命令 |
| `--wizard` | 以向导模式运行命令 | 所有命令 |
| `--print-logs` | 把日志打到 stderr（等价于设置 `OPENCODE_PRINT_LOGS=1`）。后台服务的日志要配 `--standalone` 才会输出 | 所有命令，可写在子命令前后 |
| `--standalone` | 不用后台服务，改用本次命令私有的服务器 | 默认命令和标注了它的子命令 |
| `--server <url>` | 连接指定服务器，而不是后台服务 | 同上 |

`--server` 和 `--standalone` 不能同时用。`--server` 的值可以省略协议：回环地址（`localhost`、`127.0.0.1` 等）按 `http://`，其他主机按 `https://`。连接时要设好 `OPENCODE_PASSWORD`，否则会提示 `Server at <url> requires a password; set OPENCODE_PASSWORD`。

支持这两个选项的子命令：`api`、`auth`、`mcp list/auth/logout`、`plugin list/check/update`、`models`、`stats`、`mini`、`run`、`session`、`reload`、`debug agents`、`debug config`。`debug heap-dump` 只支持 `--server`。`machine` 的帮助里虽然列出了 `--standalone`，但运行时只接受 `--server` 或后台服务，传 `--standalone` 会直接报错。

---

## 主要命令

### opencode

启动 TUI 交互界面。不带子命令直接运行 `opencode` 走的就是它。

```bash
opencode [directory]
```

默认会连接本机的后台服务，没启动就拉起一个（终端会打印 `Starting background server...`）。后台服务版本和当前 CLI 不一致时会被替换重启。

**参数与选项**：

| 选项 | 短选项 | 说明 |
|------|--------|------|
| `directory` | | 启动目录。既不是目录也不是子命令时，会显示帮助并报错 |
| `--continue` | `-c` | 继续上次会话 |
| `--session <id>` | `-s` | 要继续的会话 ID，不存在则用这个 ID 新建 |
| `--prompt <text>` | `-p` | 启动后自动发送的提示词 |
| `--auto` | | 自动批准未被显式拒绝的权限请求（危险） |

**示例**：

```bash
# 在当前目录启动
opencode

# 在指定目录启动，并带上第一句话
opencode ~/projects/demo --prompt "帮我分析这个项目的代码结构"

# 继续上次会话
opencode -c

# 连接另一台机器上的服务器
OPENCODE_PASSWORD=xxx opencode --server https://10.20.30.40:4096
```

`--auto` 适用于 TUI。目标版本仍接受隐藏的 `--yolo` 和 `--dangerously-skip-permissions` 作为兼容别名，请直接用公开的 `--auto`。被配置为 `deny` 的规则照样拒绝执行。

---

### opencode mini

启动精简交互界面 Mini。Mini 是 `opencode mini`，不是 `opencode run --mini`。

```bash
opencode mini
```

**选项**：

| 选项 | 短选项 | 说明 |
|------|--------|------|
| `--continue` | `-c` | 继续上次会话 |
| `--session <id>` | `-s` | 要继续的会话 ID，不存在则新建 |
| `--fork` | | 必须搭配 `-c` 或 `-s`：先分叉会话再继续。用 `-s <id> --fork` 时这个会话要先存在 |
| `--replay` / `--no-replay` | | 继续会话或终端缩放时是否回放历史，默认回放 |
| `--replay-limit <N>` | | 最多回放最近 N 条消息，默认 200；必须是正整数 |
| `--model <provider/model>` | `-m` | 指定模型 |
| `--agent <name>` | | 指定 Agent |
| `--prompt <text>` | `-p` | 启动时带上的提示词 |

**示例**：

```bash
# 启动 Mini，并继续会话（默认回放历史）
opencode mini -c

# 继续会话但关闭回放
opencode mini -c --no-replay

# 只回放最近 50 条
opencode mini -c --replay-limit 50
```

在 Mini 输入框开头输入 `!` 进入 Shell mode；按 <kbd>Esc</kbd> 退出，或在光标位于输入开头时按 <kbd>Backspace</kbd> 退出。Shell 命令提交成功后也会自动退出 Shell mode。

---

### opencode run

非交互执行一次任务，适合脚本和 CI/CD。跑完就退出，不会进入交互界面。

```bash
opencode run [message..]
```

**选项**：

| 选项 | 短选项 | 说明 |
|------|--------|------|
| `--continue` | `-c` | 继续上次会话 |
| `--session <id>` | `-s` | 指定会话 ID，不存在则创建 |
| `--fork` | | 必须搭配 `-c` 或 `-s`：先分叉会话再继续。用 `-s <id> --fork` 时这个会话要先存在 |
| `--worktree[=name]` | `-w` | 在新建的 git worktree 里开新会话，可以带名字 |
| `--model <provider/model#variant>` | `-m` | 指定模型，推理变体用 `#` 接在后面 |
| `--agent <name>` | | 指定 Agent |
| `--format default\|json` | | 输出格式，默认 `default`；`json` 是逐行输出的 JSON 事件 |
| `--file <path>` | `-f` | 附加文件，可重复（最多 100 个，单个不超过 10 MiB） |
| `--title <text>` | | 新会话的标题 |
| `--archived` | | 新会话以归档状态创建，不进会话列表（适合脚本和 CI） |
| `--thinking` | | 显示思考块 |
| `--auto` | | 自动批准未被显式拒绝的权限请求（危险） |

**示例**：

```bash
# 基本用法
opencode run "修复 src/main.ts 中的类型错误"

# 指定模型和推理变体
opencode run -m "openrouter/openai/gpt-5#high" "Review this code"

# 附加文件
opencode run -f src/main.ts -f package.json "Analyze this project"

# 继续上一个会话
opencode run -c "What else needs to be done?"

# 在新建的 worktree 里跑一次性任务
opencode run --worktree=fix-login "修复登录校验的 bug"

# JSON 输出，适合脚本
opencode run --format json "List all TypeScript files"

# 归档创建，不污染会话列表
opencode run --archived --title "CI review" "Review the diff"

# 从管道读取输入
git diff main | opencode run "检查这些变更是否有问题"

# 连接已经在运行的服务器（两边用同一个密码）
OPENCODE_PASSWORD=your-password opencode serve --port 4096    # 另一个终端
OPENCODE_PASSWORD=your-password opencode run --server http://127.0.0.1:4096 "Explain async/await"

# 自动批准会触发询问的权限
opencode run --auto "运行测试并修复失败项"
```

**几条容易踩的规则**：

- `--worktree` 的名字必须用 `=` 紧贴参数。写成 `--worktree fix-login "任务"` 时，`fix-login` 会被当成任务内容，worktree 用随机名。它只能开新会话，和 `-c`、`-s` 一起用会直接报错。
- `--fork` 必须搭配 `-c` 或 `-s`。用 `-s <id> --fork` 时这个会话要先存在，否则报 `Session not found`。
- 带了 message 参数时，stdin 作为附加上下文接在后面；不带 message 时，stdin 就是提示词。
- 非交互模式下没人回答提问：权限请求默认自动拒绝，加了 `--auto` 才会批准；问题类请求会被取消，模型带着假设继续；其他输入请求会让这次运行失败。
- 后台服务在跑就复用，不在就临时起一个私有服务器，跑完不会留下新的后台服务。

隐藏的 `--yolo` 和 `--dangerously-skip-permissions` 在目标版本中与 `--auto` 等价，不要写进新脚本。

---

### opencode serve

启动 API 和 Web 服务器。浏览器打开同一个端口就是 Web 界面。

```bash
opencode serve
```

**选项**：

| 选项 | 说明 |
|------|------|
| `--hostname <host>` | 监听地址，默认 `127.0.0.1` |
| `--port <port>` | 监听端口，0 到 65535。不指定时从 4096 开始，被占用就顺延 |
| `--cors <origin>` | 额外允许的 CORS 源，可重复 |
| `--service` | 以后台服务模式运行（`opencode service start` 内部用的就是它） |
| `--stdio` | 以 stdio 模式运行：就绪时向 stdout 输出一行 JSON `{"url": ...}`，stdin 关闭后退出。`--standalone` 的私有服务器用的就是它 |

`--service` 和 `--stdio` 不能同时用。

**示例**：

```bash
# 默认配置启动
opencode serve

# 指定端口并允许远程访问
opencode serve --port 4096 --hostname 0.0.0.0
```

启动后你会看到类似两行输出：

```text
server listening on http://127.0.0.1:4096
server password <随机密码>
```

第二行只在没设置 `OPENCODE_PASSWORD`（或旧名 `OPENCODE_SERVER_PASSWORD`）时出现，密码是每次启动随机生成的。

---

### opencode api

向运行中的服务器发一次 HTTP 请求，省去自己拼鉴权头。

```bash
opencode api <operation | method path>
```

**参数与选项**：

| 参数 / 选项 | 短选项 | 说明 |
|------------|--------|------|
| `operation` | | OpenAPI operation ID，或者「HTTP 方法 + 路径」 |
| `--data <body>` | `-d` | 请求体，默认按 JSON 发送 |
| `--header name:value` | `-H` | 请求头，最多 100 个 |
| `--param key=value` | | OpenAPI 路径或查询参数 |

**示例**：

```bash
# 查看服务器开启了哪些特性开关
opencode api get /api/experimental/flag

# 拉取 OpenAPI 文档，找可用的 operation ID
opencode api get /openapi.json

# 订阅事件流（不会自己结束，接 head 取第一条）
opencode api get /api/event | head -1
```

---

### opencode acp

启动 ACP（Agent Client Protocol）服务器，通过 stdin/stdout 用 nd-JSON 通信，给支持 ACP 的编辑器接入。

```bash
opencode acp
```

**选项**：

| 选项 | 说明 |
|------|------|
| `--login` | 不启动服务器，改为执行 `auth login` |

---

### opencode pair

打印一次性链接，让浏览器或 App 连接到本机服务器。链接只能用一次，5 分钟后过期。

```bash
opencode pair
```

**选项**：

| 选项 | 短选项 | 说明 |
|------|--------|------|
| `--url <url>` | | 配对链接里使用的外部 HTTP(S) 地址 |
| `--remote` | | 通过远程隧道配对，会把服务器暴露到公网 |
| `--yes` | `-y` | 首次开启 `--remote` 时跳过确认（非交互终端必须加） |

**示例**：

```bash
# 局域网内配对
opencode pair

# 通过远程隧道配对
opencode pair --remote --yes
```

`--remote` 和 `--url` 不能同时用。没加这两个选项、且后台服务监听在回环地址（`localhost`、`127.0.0.1`、`[::1]`）时，终端会附带一条通过 `ssh -L` 转发端口的提示，方便从你自己的电脑打开链接。想直接让其他设备访问，运行 `opencode service set hostname 0.0.0.0`。

---

## 管理命令

<AdInArticle />

### opencode auth

管理集成与凭证。凭证由服务端存进数据库，不再是 `auth.json`。

```bash
opencode auth <subcommand>
```

| 子命令 | 功能 |
|--------|------|
| `list` | 列出已认证的集成，`--format default\|json` |
| `login [target]` | 连接一个集成。`target` 可以是集成 ID、名称或 well-known 提供商 URL |
| `logout [target] [credential]` | 登出某个账号 |
| `export [target]` | 把凭证（含密钥）以 JSON 打印到 stdout |
| `import [file]` | 导入 `auth export` 的输出，省略 `file` 时读 stdin |
| `switch [target] [credential]` | 切换某个集成当前使用的账号 |

`login` 的选项：`--method <id>` 指定登录方式（`key` 表示 API Key），`--answer key=value` 预填登录表单里的字段，可重复。API Key 本身不走 `--answer`，而是在终端里隐藏输入，所以 `key` 方式需要交互式终端。

**示例**：

```bash
# 交互式选择要连接的集成
opencode auth login

# 直接指定集成
opencode auth login anthropic

# 用 API Key 方式登录
opencode auth login openai --method key

# 列出已认证的集成
opencode auth list

# 同一个集成切换账号
opencode auth switch anthropic
```

隐藏的 `opencode login` 是 `auth login` 的别名。

---

### opencode models

列出当前可用的模型，每行一个 `providerID/modelID`。

```bash
opencode models
```

**示例**：

```bash
# 列出所有可用模型
opencode models

# 只看某个提供商
opencode models | grep ^anthropic/
```

---

### opencode mcp

管理 MCP 服务器。

```bash
opencode mcp <subcommand>
```

| 子命令 | 功能 |
|--------|------|
| `list` | 列出 MCP 服务器及状态（`✓` 已连接、`⚠` 需要认证、`✗` 失败、`○` 其他，比如已禁用） |
| `add <name>` | 添加 MCP 服务器，写进配置文件 |
| `auth [name]` | 对支持 OAuth 的远程服务器做认证 |
| `logout <name>` | 删除某个服务器的 OAuth 凭证 |

`add` 的选项：`--url <url>` 远程服务器地址；`--header name=value` 远程服务器的 HTTP 头；`--env name=value` 本地服务器的环境变量；`--global` 写进全局配置而不是项目配置。本地服务器的命令写在 `--` 之后，这样命令自带的参数不会被误解析。

**示例**：

```bash
# 列出 MCP 服务器
opencode mcp list

# 添加本地服务器
opencode mcp add docs -- npx -y <mcp-package>

# 添加远程服务器
opencode mcp add my-remote --url https://example.com/mcp

# OAuth 认证
opencode mcp auth my-remote

# 删除 OAuth 凭证
opencode mcp logout my-remote
```

`--url` 和命令二选一，不能都给。`--header` 只能配远程服务器（`--url`），`--env` 只能配本地服务器（命令），混用会直接报错。

---

### opencode plugin

管理插件。

```bash
opencode plugin <subcommand>
```

| 子命令 | 功能 |
|--------|------|
| `list` | 列出插件，`--builtin` 连内置插件一起显示 |
| `add <package>` | 安装插件并写进配置：带 Server 或 GUI 入口的写进全局 `opencode.json`，纯 TUI 插件写进 `cli.json` |
| `check [target]` | 检查插件是否有更新 |
| `update [target]` | 更新插件，省略 `target` 时更新全部过期的 |
| `remove <package>` | 从配置里移除插件 |

`<package>` 可以是 npm 包名或 Git 包地址。

**示例**：

```bash
# 列出插件
opencode plugin list

# 安装插件
opencode plugin add <npm-package-or-git-repo>

# 检查并更新
opencode plugin check
opencode plugin update
```

---

### opencode session

管理会话。

```bash
opencode session <subcommand>
```

| 子命令 | 功能 |
|--------|------|
| `list` | 列出当前项目的顶层会话，最新的在前 |
| `delete <sessionID>` | 删除会话及其子会话 |
| `export [session]` | 导出会话数据为 JSON，省略 ID 时交互选择 |
| `import <file>` | 从 JSON 文件或 URL 导入会话 |

**选项**：

| 子命令 | 选项 | 短选项 | 说明 |
|--------|------|--------|------|
| `list` | `--max-count <N>` | `-n` | 限制最近 N 个会话，默认 100 |
| `list` | `--format table\|json` | | 输出格式，默认 `table` |
| `export` | `--sanitize` | | 脱敏导出：遮盖对话记录和文件里的敏感数据 |
| `import` | `--directory <dir>` | | 导入到哪个目录，默认当前目录 |

**示例**：

```bash
# 列出会话
opencode session list

# 列出最近 10 个
opencode session list -n 10

# 输出为 JSON
opencode session list --format json

# 导出并脱敏
opencode session export ses_abc123 --sanitize > backup.json

# 从文件导入；会话已存在时提示 Session already exists
opencode session import backup.json
```

---

### opencode stats

查看使用统计。

```bash
opencode stats
```

**选项**：

| 选项 | 说明 |
|------|------|
| `--days <N>` | 最近 N 天，`0` 表示今天 |
| `--year <YYYY>` | 某个自然年 |
| `--all` | 全部历史 |
| `--project <id>` | 按项目筛选，`.` 表示当前项目 |
| `--models` | 显示模型使用明细 |
| `--tools` | 显示工具可靠性 |
| `--cost` | 显示费用和 token 明细 |
| `--full` | 显示所有明细区块 |
| `--limit <N>` | 明细区块的行数，默认 5 |
| `--json` | 以 JSON 输出 |

`--days`、`--year`、`--all` 三选一，不能组合。

**示例**：

```bash
# 查看统计
opencode stats

# 查看最近 7 天
opencode stats --days 7

# 当前项目的模型使用 Top 5
opencode stats --project . --models --limit 5
```

---

### opencode service

管理后台服务。TUI、`run`、`auth` 等命令默认都连它。

```bash
opencode service <subcommand>
```

| 子命令 | 功能 |
|--------|------|
| `start` | 启动后台服务，打印地址 |
| `stop` | 停止后台服务 |
| `restart` | 重启后台服务，打印地址 |
| `status` | 显示状态：运行中打印地址，否则打印 `stopped` |
| `get [key] [name]` | 读取服务配置，不带参数时输出全部配置，但隐藏密码和 `remote.route` |
| `set <key> <value> [env-value]` | 写入服务配置 |
| `unset <key> [name]` | 移除服务配置 |

可配置的 `key`：`disabled`、`remote`、`hostname`、`port`、`password`、`cors`、`env`。修改 `remote`、`hostname`、`port`、`password`、`cors`、`env` 都会先停掉服务，下次使用时按新配置启动；把 `disabled` 设为 `true` 也会停掉服务。

**示例**：

```bash
# 查看状态
opencode service status

# 换一个端口
opencode service set port 4096

# 让局域网设备可以访问
opencode service set hostname 0.0.0.0

# 给后台服务加环境变量（它不一定继承你 shell 的环境）
opencode service set env HTTPS_PROXY http://proxy:8080
opencode service unset env HTTPS_PROXY

# 读取当前密码
opencode service get password
```

---

### opencode debug

调试与排错工具。

```bash
opencode debug <subcommand>
```

| 子命令 | 功能 |
|--------|------|
| `config` | 以 JSON 列出各配置来源及其内容，密钥已脱敏 |
| `paths [name]` | 显示全局路径：数据、配置、缓存、状态等 |
| `agents` | 以 JSON 列出当前可用的 Agent |
| `heap-dump` | 让运行中的服务器写一份堆快照，并打印路径。`--directory <dir>` 指定输出目录 |

`paths` 可单独打印某一项：`db`、`home`、`data`、`config`、`cache`、`state`、`tmp`、`bin`、`log`、`repos`。

**示例**：

```bash
# 看最终生效的配置
opencode debug config

# 看所有全局路径
opencode debug paths

# 只看日志目录
opencode debug paths log
```

`debug config` 读的是主配置服务，`cli.json` 里的界面设置不会出现在输出里。

---

### opencode machine

管理远程机器，让工具能操作另一台机器上的文件和进程。这是实验功能，由 `machines` 特性开关控制：本地和 dev 构建默认开启，正式版默认关闭。

开关在服务端生效，所以要写在服务器读得到的地方。推荐在全局 `opencode.json` 里开启，再重启后台服务：

```jsonc
// ~/.config/opencode/opencode.json
{
  "experimental": { "machines": true }
}
```

```bash
opencode service restart
opencode machine list
```

也可以用环境变量，但它得出现在后台服务进程的环境里才生效：后台服务还没启动时，`OPENCODE_FLAGS=machines opencode machine list` 可以直接用；已经在运行时，先执行 `opencode service set env OPENCODE_FLAGS machines`，再 `opencode service restart`。

`machine` 只能连后台服务，或者用 `--server` 指定服务器，不接受 `--standalone`。

```bash
opencode machine <subcommand>
```

| 子命令 | 功能 |
|--------|------|
| `add <name>` | 添加机器并打印一次性 join 字符串。`--url <url>` 指定外部地址，`--replace` 替换已配对机器的密钥 |
| `list` | 列出机器 |
| `remove <name>` | 移除机器 |
| `update [name]` | 更新机器上的 worker。`--all` 更新所有在线机器，`--to <version>` 指定版本，`--force` 立即停止运行中的命令，`--wait` 等到机器重新连上 |

---

### opencode reload

让服务器重新加载配置，成功后打印 `Configuration reloaded`。

```bash
opencode reload
```

---

### opencode upgrade

升级到最新版本或指定版本，`update` 是它的别名。

```bash
opencode upgrade [target]
```

**选项**：

| 选项 | 短选项 | 说明 |
|------|--------|------|
| `--method <method>` | `-m` | 安装方式：`curl`、`npm`、`pnpm`、`bun`、`yarn`、`vp`、`brew`、`winget` |

**示例**：

```bash
# 升级到最新
opencode upgrade

# 升级或回退到指定版本，带不带开头的 v 都行
opencode upgrade v2.5.1
```

不指定 `--method` 时会自动检测安装方式。想关掉启动时的自动更新检查，设置 `OPENCODE_DISABLE_AUTOUPDATE=1`。

---

### opencode uninstall

卸载 OpenCode。会话数据、配置和状态默认保留，只删缓存、停掉后台服务、执行包管理器的卸载命令。

```bash
opencode uninstall
```

**选项**：

| 选项 | 短选项 | 说明 |
|------|--------|------|
| `--dry-run` | | 只显示将删除的内容 |
| `--force` | `-f` | 跳过确认提示 |

**示例**：

```bash
# 预览删除内容
opencode uninstall --dry-run

# 确认卸载
opencode uninstall
```

---

## 环境变量

### 配置与启动

| 变量 | 类型 | 说明 |
|------|------|------|
| `OPENCODE_CONFIG` | string | 配置文件路径 |
| `OPENCODE_CONFIG_DIR` | string | 配置目录路径 |
| `OPENCODE_CONFIG_CONTENT` | string | 内联 JSON 配置，支持 `{env:...}` 和 `{file:...}` 变量替换 |
| `OPENCODE_CONFIG_PROJECT_DISABLE` | boolean | 不加载项目配置。旧名 `OPENCODE_DISABLE_PROJECT_CONFIG` 仍可用 |
| `OPENCODE_DISABLE_CLAUDE_CODE` | boolean | 不读取 `.claude` 里的 Skill 和 `CLAUDE.md` |
| `OPENCODE_DISABLE_CLAUDE_CODE_SKILLS` | boolean | 只关闭 `.claude` 的 Skill |
| `OPENCODE_DISABLE_CLAUDE_CODE_PROMPT` | boolean | 只关闭 `CLAUDE.md` 指令 |
| `OPENCODE_FLAGS` | string | 特性开关，逗号分隔，`-key` 表示关闭，`all` 表示全部开启（opt-in 项除外）。详见[实验性功能汇总](./experimental-features) |
| `OPENCODE_DISABLE_AUTOUPDATE` | boolean | 禁用自动更新检查，取值 `1` 或 `true` |
| `OPENCODE_GIT_BASH_PATH` | string | Windows 下 Git Bash 的路径，升级脚本和 shell 工具会用到 |

boolean 类型的变量按 `1` 或 `true` 生效。

### 日志与调试

| 变量 | 类型 | 说明 |
|------|------|------|
| `OPENCODE_LOG_LEVEL` | string | 进程启动时读取的最低日志级别：`DEBUG`、`INFO`、`WARN`、`ERROR`，默认 `INFO` |
| `OPENCODE_PRINT_LOGS` | string | 值为 `1` 时把日志打到 stderr，`--print-logs` 设置的就是它 |
| `OPENCODE_MODELS_URL` | string | 模型目录（models.dev）的镜像地址 |
| `OPENCODE_MODELS_PATH` | string | 本地模型目录文件路径 |
| `OPENCODE_DISABLE_MODELS_FETCH` | boolean | 不联网拉取模型目录 |
| `OPENCODE_DB` | string | 数据库文件名或路径。默认是数据目录下的 `opencode.db`，其他发布通道为 `opencode-<通道>.db` |
| `OPENCODE_DISABLE_CHANNEL_DB` | boolean | 不按发布通道拆分数据库文件 |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | string | OpenTelemetry OTLP 端点，设置后开启日志和链路导出 |
| `OTEL_EXPORTER_OTLP_HEADERS` | string | OTLP 请求头 |

### 文件监听

| 变量 | 类型 | 说明 |
|------|------|------|
| `OPENCODE_FILEWATCHER_DISABLE` | boolean | 关闭文件监听。旧名 `OPENCODE_DISABLE_FILEWATCHER` 仍可用 |
| `OPENCODE_DISABLE_FFF` | boolean | 关闭文件搜索的 `fff` 后端，非 Windows 默认开启 |

### 服务器安全

用于 `opencode serve` 和客户端连接：

| 变量 | 类型 | 说明 |
|------|------|------|
| `OPENCODE_PASSWORD` | string | 服务器密码。连接 `--server` 指定的服务器时，客户端也用它 |
| `OPENCODE_SERVER_PASSWORD` | string | 旧名，仍然生效，优先级低于 `OPENCODE_PASSWORD` |

::: tip v2.5.1 总是有密码
用户名固定为 `opencode`，不再有 `OPENCODE_SERVER_USERNAME`。前台运行 `opencode serve` 而没设密码时，会随机生成一个并打印 `server password ...`；后台服务的密码自动生成并保存，用 `opencode service get password` 查看。
:::

**示例**：

```bash
# 给前台服务器设一个固定密码
export OPENCODE_PASSWORD=your-secure-password
opencode serve --hostname 0.0.0.0
```

### 提供商 API Key

各提供商的 API Key 通过对应环境变量设置：

| 变量 | 说明 |
|------|------|
| `OPENCODE_API_KEY` | OpenCode 托管模型的 Key |
| `COPILOT_GITHUB_TOKEN` | GitHub Copilot 的令牌。Copilot 只读这一个变量，不读 `GITHUB_TOKEN` |
| `ANTHROPIC_API_KEY` | Anthropic API Key |
| `OPENAI_API_KEY` | OpenAI API Key |
| `DEEPSEEK_API_KEY` | DeepSeek API Key |
| `GROQ_API_KEY` | Groq API Key |

### 已移除的变量

下面这些 v1 变量在 `v2.5.1` 的 CLI 和服务端源码里已经没有读取的地方，设置了也不会生效：

| 已移除 | 现在怎么写 |
|--------|-----------|
| `OPENCODE_EXPERIMENTAL` 及所有 `OPENCODE_EXPERIMENTAL_*` | `OPENCODE_FLAGS=key1,-key2` 或 `opencode.json` 的 `experimental` 字段，见[实验性功能汇总](./experimental-features) |
| `OPENCODE_ENABLE_EXA` | 不需要开关。`websearch` 工具默认注册，用顶层 `websearch` 配置选提供商 |
| `OPENCODE_PERMISSION` | 配置文件里的 `permissions` |
| `OPENCODE_AUTO_SHARE` | 配置文件里的 `share` |
| `OPENCODE_DISABLE_AUTOCOMPACT` | 配置文件里的 `compaction.auto: false` |
| `OPENCODE_DISABLE_TERMINAL_TITLE` | `cli.json` 里的 `terminal.title: false` |
| `OPENCODE_SERVER_USERNAME` | 用户名固定为 `opencode` |
| `OPENCODE_DISABLE_LSP_DOWNLOAD` | 无替代。`v2.5.1` 没有实验性 LSP 工具 |
| `OPENCODE_DISABLE_DEFAULT_PLUGINS` | 用顶层 `plugins` 配置的启停指令 |
| `OPENCODE_DISABLE_PRUNE`、`OPENCODE_ENABLE_EXPERIMENTAL_MODELS` | 无替代 |

---

## 相关资源

- [配置选项参考](./config-ref) - 配置文件详解
- [实验性功能汇总](./experimental-features) - `OPENCODE_FLAGS` 与 `experimental` 字段
- [斜杠命令速查表](./commands) - TUI 内命令
- [模型提供商列表](./providers) - 可用模型

## 源码参考

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 行为 | 源码 | 行号 |
|------|------|------|
| 完整命令树：子命令、参数、别名 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L73-L654) | 73-654 |
| 全局选项 `--print-logs`、`--standalone`、`--server` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L8-L47) | 8-47 |
| `--auto` 与隐藏兼容别名 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L49-L59) | 49-59 |
| 默认命令（TUI）参数 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L73-L93) | 73-93 |
| `upgrade`（别名 `update`）与 `uninstall` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L95-L123) | 95-123 |
| `acp`、`api`、`debug` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L124-L188) | 124-188 |
| `auth` 各子命令与隐藏的 `login` 别名 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L189-L257) | 189-257 |
| `mcp`、`plugin`、`models` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L258-L352) | 258-352 |
| `stats`、`mini` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L353-L419) | 353-419 |
| `run` 参数 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L420-L471) | 420-471 |
| `session`、`service`、`reload` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L472-L567) | 472-567 |
| `machine`、`pair`、`serve` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L568-L650) | 568-650 |
| 命令到 handler 的映射 | [`packages/cli/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/index.ts#L54-L116) | 54-116 |
| 框架内置的全局选项（录制自 TypeScript CLI 的帮助输出） | [`packages/cli-rs/crates/cli/tests/fixtures/cli/help/opencode.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli-rs/crates/cli/tests/fixtures/cli/help/opencode.txt#L18-L24) / [`run.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli-rs/crates/cli/tests/fixtures/cli/help/run.txt#L24-L32) | 18-24, 24-32 |
| `--worktree[=name]` 必须用 `=` 贴值 | [`packages/cli/src/framework/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/framework/flag.ts#L3-L12) | 3-12 |
| 默认命令连接后台服务、`--auto` 传给 TUI | [`packages/cli/src/commands/handlers/default.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/default.ts#L19-L173) | 19-173 |
| Mini 的回放默认值与配置回退 | [`packages/cli/src/commands/handlers/mini.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mini.ts#L9-L45) | 9-45 |
| Mini Shell mode 的进入与退出 | [`packages/tui/src/mini/footer.prompt.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/mini/footer.prompt.tsx#L1244-L1281) | 1244-1281, 1410-1421 |
| `run` 复用后台服务，不留新服务 | [`packages/cli/src/commands/handlers/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/run.ts#L6-L44) | 6-44 |
| `run` 的 stdin 规则、`--fork`/`--worktree` 互斥、标题与归档 | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L59-L146) | 59-146 |
| `run` 附加文件：10 MiB 上限、文本内联 | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L163-L195) | 163-195 |
| `run` 非交互下的权限与提问处理 | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L97-L141) | 97-141 |
| `--format json` 的逐行事件输出 | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L367-L371) | 367-371 |
| `serve` 的运行模式分派（default / `--service` / `--stdio`）与互斥 | [`packages/cli/src/commands/handlers/serve.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/serve.ts#L6-L17) | 6-17 |
| `serve` 默认地址、端口、密码与启动输出 | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L69-L97) | 69-97, 226-228 |
| `serve` 默认端口 4096，占用则顺延 | [`packages/server/src/process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/process.ts#L182-L189) | 182-189 |
| `serve` 同时托管 Web 界面 | [`packages/cli/src/services/web-ui.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/web-ui.ts#L7-L33) | 7-33 |
| `--server` / `--standalone` 的解析与互斥 | [`packages/cli/src/services/server-connection.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/server-connection.ts#L27-L66) | 27-66 |
| `--server` 省略协议时的推断 | [`packages/cli/src/services/service-urls.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/service-urls.ts#L11-L22) | 11-22 |
| `OPENCODE_PASSWORD` 与旧名回退 | [`packages/cli/src/env.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/env.ts#L7-L22) | 7-22 |
| `auth list` 输出 | [`packages/cli/src/commands/handlers/auth/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/list.ts#L19-L51) | 19-51 |
| `auth login`：目标解析、well-known 发现、登录方式 | [`packages/cli/src/commands/handlers/auth/login.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/login.ts#L43-L137) | 43-137 |
| `auth logout` / `switch` | [`auth/logout.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/logout.ts#L19-L39) / [`auth/switch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/switch.ts#L19-L39) | 19-39 |
| `auth export` / `import` | [`auth/export.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/export.ts#L8-L31) / [`auth/import.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/import.ts#L11-L60) | 8-31, 11-60 |
| 凭证存入数据库 | [`packages/core/src/credential.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/credential.ts#L85-L220) | 85-220 |
| `models` 输出 | [`packages/cli/src/commands/handlers/models.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/models.ts#L10-L25) | 10-25 |
| `mcp list` 状态图标 | [`packages/cli/src/commands/handlers/mcp/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/list.ts#L9-L50) | 9-50 |
| `mcp add`：`--` 之后的命令、写进哪个配置 | [`packages/cli/src/commands/handlers/mcp/add.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/add.ts#L10-L57) | 10-57 |
| `mcp auth` / `logout` | [`mcp/auth.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/auth.ts#L16-L75) / [`mcp/logout.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/logout.ts#L12-L37) | 16-75, 12-37 |
| `plugin list` 的表格 | [`packages/cli/src/commands/handlers/plugin/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/plugin/list.ts#L16-L99) | 16-99 |
| `plugin add` 写进全局配置或 TUI 配置 | [`packages/cli/src/commands/handlers/plugin/add.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/plugin/add.ts#L14-L51) | 14-51 |
| `plugin check` / `update` / `remove` | [`plugin/check.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/plugin/check.ts#L7-L14) / [`plugin/update.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/plugin/update.ts#L8-L47) / [`plugin/remove.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/plugin/remove.ts#L11-L34) | 7-14, 8-47, 11-34 |
| `session list` 默认 100 条、分页器 | [`packages/cli/src/commands/handlers/session/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/list.ts#L10-L106) | 10-106 |
| `session export` / `import` | [`session/export.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/export.ts#L11-L84) / [`session/import.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/import.ts#L11-L59) | 11-84, 11-59 |
| `stats` 的互斥与时间范围 | [`packages/cli/src/commands/handlers/stats.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/stats.ts#L12-L56) | 12-56, 141-160 |
| `service` 可配置的键与读写 | [`packages/cli/src/services/service-config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/service-config.ts#L16-L29) | 16-29, 222-400 |
| `service start` / `stop` / `restart` / `status` | [`service/start.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/service/start.ts#L8-L14) / [`service/stop.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/service/stop.ts#L7-L13) / [`service/restart.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/service/restart.ts#L8-L17) / [`service/status.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/service/status.ts#L8-L14) | 8-14, 7-13, 8-17, 8-14 |
| `debug agents` / `config` | [`debug/agents.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/agents.ts#L10-L25) / [`debug/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/config.ts#L10-L18) | 10-25, 10-18 |
| `debug paths` 输出的路径 | [`packages/cli/src/commands/handlers/debug/paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) | 8-23 |
| `debug heap-dump` 只用已在运行的服务器 | [`packages/cli/src/commands/handlers/debug/heap-dump.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/heap-dump.ts#L12-L63) | 12-63 |
| `machine` 需要 `machines` 开关 | [`packages/cli/src/commands/handlers/machine/common.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/machine/common.ts#L113-L116) | 113-116 |
| `machine update` 的目标选择与 `--wait` 等待 | [`packages/cli/src/commands/handlers/machine/update.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/machine/update.ts#L44-L167) | 44-119, 130-167 |
| `machine` 拒绝 `--standalone`，需要后台服务或 `--server` | [`packages/cli/src/commands/handlers/machine/common.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/machine/common.ts#L24-L37) | 24-37 |
| `machines` 开关在服务端的基础配置里求值 | [`packages/server/src/handlers/machine.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/handlers/machine.ts#L89-L96) | 89-96 |
| 新拉起的后台服务继承当前环境变量 | [`packages/client/src/service-contender.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/service-contender.ts#L19-L29) | 19-29 |
| `-s <id> --fork` 时会话必须已存在 | [`packages/cli/src/session-target.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/session-target.ts#L106-L120) | 106-120 |
| Mini 的 `--fork`、`--replay-limit` 约束 | [`packages/cli/src/mini.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/mini.ts#L196-L202) | 196-202 |
| `pair` 的链接、过期时间与远程确认 | [`packages/cli/src/commands/handlers/pair.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/pair.ts#L13-L120) | 13-120 |
| 配对码 5 分钟过期、只能用一次 | [`packages/server/src/pairing.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/pairing.ts#L7-L31) | 7-31 |
| `auth login` 的 API Key 需要交互式终端 | [`packages/cli/src/commands/handlers/auth/form.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/form.ts#L12-L66) | 12-66 |
| `acp` 的 nd-JSON 通信与 `--login` | [`packages/cli/src/commands/handlers/acp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/acp.ts#L13-L59) | 13-59 |
| `api` 的两种请求写法 | [`packages/cli/src/commands/handlers/api.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/api.ts#L18-L94) | 18-94 |
| `upgrade` 安装方式列表 | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L14-L16) | 14-16 |
| `OPENCODE_DISABLE_AUTOUPDATE` 跳过更新检查 | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L607-L635) | 607-635 |
| `OPENCODE_GIT_BASH_PATH` | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L238-L252) | 238-252 |
| `uninstall` 保留数据、只删缓存 | [`packages/cli/src/commands/handlers/uninstall.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/uninstall.ts#L14-L118) | 14-118 |
| 配置、模型目录、文件监听等环境变量 | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L113-L150) | 113-150 |
| `OPENCODE_CONFIG_DIR` | [`packages/util/src/global.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/global.ts#L79) / [`packages/cli/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/index.ts#L161-L163) | 79, 161-163 |
| `OPENCODE_CONFIG_CONTENT` 与变量替换 | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L325-L338) | 325-338 |
| `OPENCODE_LOG_LEVEL`、`OPENCODE_PRINT_LOGS` | [`packages/util/src/observability/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability/logging.ts#L159-L173) | 159-173 |
| `--print-logs` 设置环境变量 | [`packages/cli/src/framework/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/framework/runtime.ts#L84-L104) | 84-104 |
| `OPENCODE_DB`、`OPENCODE_DISABLE_CHANNEL_DB` | [`packages/cli/src/database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/database-path.ts#L4-L13) | 4-13 |
| OTLP 端点与请求头 | [`packages/util/src/observability.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability.ts#L20-L49) | 20-49 |
| `OPENCODE_FLAGS` 的格式 | [`packages/core/src/flag/resolve.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/flag/resolve.ts#L13-L19) | 13-19 |
| `COPILOT_GITHUB_TOKEN` | [`packages/core/src/plugin/provider/github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/github-copilot.ts#L296-L305) | 296-305 |
| `OPENCODE_API_KEY` | [`packages/core/src/plugin/provider/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/opencode.ts#L478-L496) | 478-496 |
