---
title: "5.22 调试与诊断工具"
subtitle: "用 opencode debug、日志和堆快照看清运行状态"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.22"
duration: "22 分钟"
practice: "20 分钟"
level: "进阶"
description: "学习 OpenCode v2.5.1 的 opencode debug 四个子命令 agents、config、heap-dump、paths，学会定位日志与数据库、调整日志级别、抓取堆快照，并附 v1 调试命令 skill、lsp、scrap 的迁移对照。"
tags:
  - "调试"
  - "日志"
  - "排障"
prerequisite:
  - "命令行基础"
---

# 5.22 调试与诊断工具

> 对齐 OpenCode `v2.5.1`：`opencode debug` 只有 4 个子命令。旧教程里的 `skill`、`lsp`、`file`、`rg`、`snapshot`、`scrap` 都已经移除。

**`opencode debug`** 是 OpenCode 自带的排障命令组。在 `v2.5.1` 里它只剩 `agents`、`config`、`heap-dump`、`paths` 四个子命令，再配合日志文件和 `--print-logs`，就够回答排障时最常问的三个问题：配置从哪来，服务在干什么，文件存在哪。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/22-debugging-notes.mini.webp"
     alt="调试与诊断工具学霸笔记"
     data-zoom-src="/images/5-advanced/22-debugging-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

## 学完你能做什么

- 说出 `v2.5.1` 的 `opencode debug` 有哪 4 个子命令，各自输出什么
- 用三条命令定位日志、数据库和配置文件
- 把日志级别调到 `DEBUG`，并让服务端日志直接出现在终端
- 给运行中的后台服务抓一份堆快照
- 把 v1 教程里的调试命令换成 v2 写法

## 你现在的困境

- 配置改了没生效，不知道是文件写错了，还是被另一层配置盖住了
- 界面只给一句 `Failed to send prompt`，细节藏在服务端
- 照旧教程敲 `opencode debug skill`，终端回了一句 `Unknown subcommand`

## 什么时候用这一招

- 改了 `opencode.json`、Agent、MCP 或插件，结果和预期不一致
- 想提 Issue，需要版本、会话 ID、日志这些诊断信息
- 服务卡住、内存占用异常，需要留一份现场再分析

## 先看结论：v1 命令在 v2.5.1 的去向

| v1 写法 | v2.5.1 状态 | 现在怎么做 |
| --- | --- | --- |
| `opencode debug config` | 保留，输出变了 | 列出各个配置来源（一个数组），不再是合并后的单个对象 |
| `opencode debug paths` | 保留，加了可选参数 | `opencode debug paths [name]`，`name` 可以是 `log`、`db` 等 10 个键 |
| `opencode debug agent <name>` | 改名并简化 | `opencode debug agents` 列出全部；`--tool` 手动执行工具已移除 |
| `opencode debug skill`、`scrap`、`info`、`startup` | 已移除 | 没有同名替代，Skill 见[第 5 步](#_5-旧命令的-v2-替代) |
| `opencode debug file ...`、`opencode debug rg ...` | 已移除 | 直接用 `ls`、`cat`、`rg` |
| `opencode debug lsp ...` | 已移除 | `v2.5.1` 不运行语言服务器，改用项目自己的 lint、typecheck |
| `opencode debug snapshot ...` | 已移除 | 没有同名替代 |
| `opencode db path`、`opencode db [query]` | 已移除 | 数据库路径用 `opencode debug paths db` |
| `--pure`、`OPENCODE_PURE` | 已移除 | 插件问题用 `opencode plugin list`、`opencode plugin check` |
| 配置里的 `logLevel` | 被忽略，只留一条 Debug 级诊断 | 启动时设环境变量 `OPENCODE_LOG_LEVEL` |
| `tui.json`、`tui.jsonc` | 被 `cli.json` 取代 | 终端界面配置在 `~/.config/opencode/cli.json` |
| 无 | 新增 `opencode debug heap-dump` | 给运行中的服务抓堆快照 |

敲一个不存在的子命令，`v2.5.1` 会直接告诉你：

```bash
$ opencode debug skill
```

```text
ERROR
  Unknown subcommand "skill" for "opencode debug"
```

同时终端会打印 `opencode debug` 的帮助，`SUBCOMMANDS` 里就是那 4 个。

## 🎒 开始前的准备

- [ ] 装好了 OpenCode `v2.5.1`：`opencode --version` 输出 `opencode v2.5.1`
- [ ] 会在终端里运行命令、看文件路径
- [ ] 知道自己的 `opencode.json` 在哪，不清楚先看 [5.1 配置全解](/5-advanced/01a-config-basics)

## 核心思路

v2 是“客户端加服务”的结构。TUI、`opencode run` 这些是客户端，一个共享的后台服务持有会话、插件、权限和模型调用。排障第一步是判断问题出在客户端、服务，还是某个项目。

```text
  opencode（TUI）/ opencode run        客户端：只管界面和输入
        |
        | HTTP
        v
  后台服务（独立进程）                 会话、插件、权限、模型调用

  两边写同一个日志文件：~/.local/share/opencode/log/opencode.log
```

4 个子命令按“要不要连服务”分成两组：

| 子命令 | 要连服务吗 | 回答什么问题 |
| --- | --- | --- |
| `opencode debug paths` | 不用，纯本地 | 文件存在哪 |
| `opencode debug config` | 要 | 配置从哪些文件来 |
| `opencode debug agents` | 要，并且会等插件加载完 | 运行时实际有哪些 Agent |
| `opencode debug heap-dump` | 要，而且只用已经在跑的服务 | 服务此刻的内存里有什么 |

## 跟我做

### 1. 先确认服务活着

```bash
# 后台服务在运行就打印它的地址，否则打印 stopped
opencode service status

# 服务的版本和进程号
opencode api get /api/info
```

**你应该看到**（第二个命令，示意）：

```json
{
  "version": "2.5.1",
  "pid": 48213,
  "urls": ["http://127.0.0.1:49374"],
  "paths": { "tmp": "/tmp/opencode" }
}
```

- `urls` 里的端口随发布通道而定。`latest`、`beta`、`dev`、`next` 这些通道的后台服务默认用 `49374`，其他通道和 Windows 不一样，以实际输出为准。
- `status` 打印 `stopped`：先 `opencode service start`，或者直接启动 `opencode`。
- 服务在跑但卡住：`opencode service restart`。TUI 里对应 `/restart`。
- `version` 和你的 CLI 不一致：下次启动 TUI 时客户端会提示 `Restarting background server (version mismatch)...` 并换成同版本的服务。不想等的话手动 `opencode service restart`。

::: warning `opencode api` 可能拉起服务
没有可用的服务时，`opencode api` 会顺手把后台服务启动起来。只想查文件路径的话，跳到下一步用 `opencode debug paths`，它不连服务。
:::

### 2. opencode debug paths：文件在哪

```bash
opencode debug paths
```

**你应该看到**（Linux 和 macOS，把 `me` 换成你的用户名）：

```text
home       /home/me
data       /home/me/.local/share/opencode
cache      /home/me/.cache/opencode
config     /home/me/.config/opencode
state      /home/me/.local/state/opencode
tmp        /tmp/opencode
bin        /home/me/.cache/opencode/bin
log        /home/me/.local/share/opencode/log
repos      /home/me/.local/share/opencode/repos
db         /home/me/.local/share/opencode/opencode.db
```

只要一行的话，把键名跟在后面，命令直接打印路径，适合套进别的命令里：

```bash
opencode debug paths log     # 日志目录
opencode debug paths db      # 数据库文件
opencode debug paths config  # 配置目录
```

可用的键一共 10 个：`db`、`home`、`data`、`config`、`cache`、`state`、`tmp`、`bin`、`log`、`repos`。

| 键 | 默认位置 | 放什么 |
| --- | --- | --- |
| `home` | 用户主目录 | Plan 模式的计划文件在它下面的 `.opencode/plan/` |
| `data` | `~/.local/share/opencode` | 数据库和日志的上一级 |
| `cache` | `~/.cache/opencode` | 缓存，可以清 |
| `config` | `~/.config/opencode` | `opencode.json`、`cli.json`、服务的 `service.json` |
| `state` | `~/.local/state/opencode` | 服务注册文件 `service.json` 和文件锁 |
| `tmp` | 系统临时目录下的 `opencode` | 临时文件 |
| `bin` | `~/.cache/opencode/bin` | 自动下载的二进制，比如 ripgrep |
| `log` | `~/.local/share/opencode/log` | 日志 |
| `repos` | `~/.local/share/opencode/repos` | `references` 配置的 Git 仓库缓存 |
| `db` | `~/.local/share/opencode/opencode.db` | SQLite 数据库 |

三个细节：

- 根目录跟随 XDG 变量：`XDG_DATA_HOME`、`XDG_CACHE_HOME`、`XDG_CONFIG_HOME`、`XDG_STATE_HOME`。设了 `OPENCODE_CONFIG_DIR` 则只改 `config` 这一项。
- 数据库文件名默认是 `opencode.db`。`latest`、`beta`、`dev`、`next`、`prod` 这些发布通道都用它，其他通道（比如自己构建出来的 `local`）会带上通道名，变成 `opencode-<通道>.db`。设 `OPENCODE_DISABLE_CHANNEL_DB=1` 后一律用 `opencode.db`；设 `OPENCODE_DB` 可以直接指定文件名或路径。
- Windows 上把 `~` 换成 `%USERPROFILE%`，比如日志在 `%USERPROFILE%\.local\share\opencode\log\opencode.log`。

### 3. opencode debug config：配置从哪来

这是变化最大的一条命令。v1 输出的是“合并之后的一个对象”，`v2.5.1` 输出的是一个数组，每一项是一个配置来源。

```bash
opencode debug config
```

**你应该看到**（示意，省略了大部分字段）：

```json
[
  {
    "type": "document",
    "path": "/home/me/.config/opencode/opencode.json",
    "info": {
      "$schema": "https://opencode.ai/config.json",
      "model": { "providerID": "anthropic", "model": "claude-sonnet-5-5" },
      "permissions": [{ "action": "read", "resource": "*.env", "effect": "ask" }],
      "mcp": {
        "servers": { "docs": { "type": "remote", "url": "https://mcp.example.com/mcp" } }
      },
      "providers": { "acme": { "settings": { "apiKey": "***" } } }
    }
  },
  { "type": "directory", "path": "/home/me/project" }
]
```

怎么读这个输出：

| 看到什么 | 含义 |
| --- | --- |
| `type: "document"` | 一份配置文档，`path` 是它所在的文件 |
| `type: "directory"` | 一个参与配置发现的目录，目录里暂时没有配置文件也会列出来 |
| `info` | 这份文档里实际写了的字段，没写的字段不会出现 |
| `"***"` | 原来是密钥，输出时被替换掉了 |

- 没有 `path` 的 `document` 不是来自文件，比如 `OPENCODE_CONFIG_CONTENT` 这类内联内容。
- 数组从低优先级排到高优先级，后面的文档覆盖前面的同名字段。托管的 `policies` 是例外，它单独拆出来放在最前面。
- 脱敏只发生在这次输出里。键名里带 `apiKey`、`secret`、`password`、`credential`、`privateKey`，或者以 `token`、`authorization`、`cookie` 结尾的字符串，`headers` 下的全部字符串，以及带账号密码的 URL，都会显示成 `"***"`。OpenCode 自己读到的仍是真实值。

::: tip 被覆盖的字段怎么找
怀疑某个设置被盖掉了，就从数组末尾往前找。普通设置里，第一个出现这个字段的地方就是最终生效的值。
:::

三个常见误会：

- **找不到 `theme`、`keybinds`**：终端界面的配置在 `~/.config/opencode/cli.json`，由终端客户端自己读写，后台服务不加载它，所以不在这个输出里。
- **旧配置里写了 `logLevel`**：v2 会忽略这个字段；日志里只有一条 Debug 级诊断，默认级别下看不到。想调日志级别，用第 7 步的环境变量。
- **`info.agents` 里只有你自己写的 Agent**：内置 Agent 不写在配置文件里，要看下一个命令。

### 4. opencode debug agents：运行时有哪些 Agent

```bash
opencode debug agents
```

**你应该看到**（节选：只留了 `build` 和 `plan` 两项，省略了 `request` 等字段，`permissions` 也各只留了最关键的一条）：

```json
[
  {
    "id": "build",
    "name": "Build",
    "description": "The default agent. Executes tools based on configured permissions.",
    "mode": "primary",
    "hidden": false,
    "permissions": [{ "action": "*", "resource": "*", "effect": "allow" }]
  },
  {
    "id": "plan",
    "name": "Plan",
    "description": "Read-only agent for exploring the codebase and planning work before implementation.",
    "mode": "primary",
    "hidden": false,
    "permissions": [{ "action": "edit", "resource": "*", "effect": "deny" }]
  }
]
```

| 字段 | 含义 |
| --- | --- |
| `id`、`name` | 标识和显示名 |
| `mode` | `primary` 可以当主 Agent，`subagent` 只能被调用，`all` 两种都行 |
| `hidden` | `true` 的不出现在切换列表里 |
| `permissions` | 有序规则数组，每条是 `{ action, resource, effect }` |
| `system`、`instructions` | 提示词 |
| `model`、`steps` | 可选项，没设就不出现 |

`v2.5.1` 自带 7 个内置 Agent，默认都能在输出里看到：

| `id` | `name` | `mode` | `hidden` | 用途 |
| --- | --- | --- | --- | --- |
| `build` | Build | `primary` | 否 | 默认 Agent |
| `plan` | Plan | `primary` | 否 | 只读，除了 `~/.opencode/plan/` 以外的编辑都会被拒 |
| `general` | General | `subagent` | 否 | 通用子代理 |
| `explore` | Explore | `subagent` | 否 | 只读搜索 |
| `compaction` | Compaction | `primary` | 是 | 上下文压缩时使用 |
| `title` | Title | `primary` | 是 | 给会话起标题 |
| `summary` | Summary | `primary` | 是 | 写会话总结 |

- 列表按 `id` 排序，内容是**当前目录**的 Agent。
- 命令会先等插件加载完再列，所以插件注册的 Agent 也在里面。这一步最多等约 5 秒，插件列表（含内置插件）一就绪就继续，这是正常的。
- 它和上一个命令的分工：`debug config` 的 `info.agents` 告诉你“配置里声明了什么”，`debug agents` 告诉你“运行时实际注册了什么”。

### 5. 旧命令的 v2 替代

v1 的几个调试子命令没有了，但对应的信息大多能通过 `opencode api` 拿到。它直接调用服务的 HTTP 接口，写法是 `opencode api <操作名>`。

| 想做的事 | v2.5.1 怎么做 |
| --- | --- |
| 看加载了哪些 Skill | `opencode api skill.list --param "location[directory]=$PWD"` |
| 看一个 Agent 的完整定义 | `opencode api agent.get --param agentID=plan` |
| 看注册了哪些斜杠命令 | `opencode api command.list` |
| 列文件、读文件、搜代码 | 直接用 `ls`、`cat`、`rg` |
| 代码诊断 | `v2.5.1` 不运行语言服务器，用项目自己的 lint、typecheck |

::: warning 记得带上目录
`opencode api` 不带位置参数时，查的是**服务进程自己的工作目录**，不是你终端所在的目录。两者经常不是同一个地方，所以查当前目录的内容时要带上 `--param "location[directory]=$PWD"`，表里另外两个 `opencode api` 命令同理。
:::

这三个接口的输出都比 `opencode debug agents` 多包了一层：顶层是 `{ "location": ..., "data": ... }`，真正的内容在 `data` 里。配 `jq` 只取 Skill 的名字和路径：

```bash
opencode api skill.list --param "location[directory]=$PWD" | jq -r '.data[] | [.name, .path] | @tsv'
```

**你应该看到**：每行一个 Skill。文件型的 `path` 是 `SKILL.md` 的绝对路径，内置 Skill 是 `skill://<名字>/SKILL.md` 这样的地址。

v1 的 `--tool` 参数（手动执行某个 Agent 的工具）在 `v2.5.1` 没有替代。

### 6. 看日志

```bash
# 最近 100 行
tail -n 100 "$(opencode debug paths log)/opencode.log"

# 一边操作一边看
tail -f "$(opencode debug paths log)/opencode.log"
```

**你应该看到**：每行是一条结构化日志，长这样（示意）：

```text
timestamp=2026-12-09T08:00:00.000Z level=Info run=8fc3b1d5 message="cli starting" version=2.5.1 channel=latest role=cli
```

- 开头固定是 `timestamp`、`level`、`run`，后面是消息和它的字段。
- `run` 是这个进程启动时拿到的编号，`role` 说明这行来自谁。`role=server` 是服务端的活动，会话、模型调用、插件、权限都在这里；`role=cli` 是客户端自己。

常用的三种过滤：

```bash
LOG="$(opencode debug paths log)/opencode.log"

grep 'role=server' "$LOG" | tail -n 50   # 只看服务端
grep 'run=8fc3b1d5' "$LOG"               # 只看某一次启动
grep 'level=Error' "$LOG" | tail -n 50   # 只看出错
```

日志文件本身有三条规则：

- 机器上所有 opencode 进程共用同一个文件，只往后追加，不再按时间生成一堆小文件。
- 文件超过 50 MiB 后，每小时检查一次，把最早的部分裁掉，只留大约 25 MiB。要留证据就趁早复制出来。
- 安装版的文件名是 `opencode.log`。只有通道为 `local` 的源码构建写成 `opencode-local.log`。

### 7. 调日志级别

有三样东西容易混，先分清各自管谁：

| 写法 | 管哪个进程 | 取值 |
| --- | --- | --- |
| `OPENCODE_LOG_LEVEL=DEBUG` | 启动时读到它的那个进程，服务和 CLI 都算 | `DEBUG`、`INFO`、`WARN`、`ERROR`，大小写都行，默认 `INFO` |
| `--print-logs` | 当前这个 CLI 进程 | 开关，等同于设 `OPENCODE_PRINT_LOGS=1` |
| `--log-level <level>` | 当前这个 CLI 进程 | `all`、`trace`、`debug`、`info`、`warn`、`warning`、`error`、`fatal`、`none` |

**场景一：快速复现一次问题**

```bash
OPENCODE_LOG_LEVEL=DEBUG opencode --print-logs --standalone
```

这串参数做了三件事：

1. `OPENCODE_LOG_LEVEL=DEBUG`：进程启动时读到它，最低级别降到 `DEBUG`。
2. `--standalone`：这次不用共享的后台服务，改用本次命令私有的服务。它是 CLI 的子进程，会继承上面的环境变量。
3. `--print-logs`：日志同时打到 stderr。私有服务的 stderr 这时也接到了终端上。

`--print-logs` 的说明里有一句 "server logs require --standalone"，说的就是这件事：连着共享后台服务时，服务的日志只进文件。另外 `--server` 和 `--standalone` 不能同时用。

**场景二：让后台服务一直输出 DEBUG 日志**

后台服务是独立进程，不读你后来在终端里 `export` 的变量。要把变量写进它的配置再启动：

```bash
opencode service set env OPENCODE_LOG_LEVEL DEBUG
opencode service start

# 排查完恢复默认
opencode service unset env OPENCODE_LOG_LEVEL
opencode service start
```

::: warning 这些写法在 v2.5.1 没有用
- 在 `opencode.json` 里写 `"logLevel": "DEBUG"`：v2 会忽略这个字段；日志里只有一条 Debug 级诊断，默认级别下看不到。
- `--pure`：没有这个参数，终端回 `Unrecognized flag: --pure in command opencode`。
- `OPENCODE_LOG`：没有这个变量，只有 `OPENCODE_LOG_LEVEL` 和 `OPENCODE_PRINT_LOGS`。
- 用 `opencode --pure --version` 这类写法试探参数还在不在：`--version` 会直接打印版本号并退出，同一行里其他参数写错了也不会报。
:::

### 8. opencode debug heap-dump：抓一份堆快照

服务内存涨得离谱，或者怀疑有东西没释放，先留一份现场的内存快照。

```bash
opencode debug heap-dump
```

**你应该看到**：命令等快照写完后，打印一行路径，例如：

```text
/home/me/.local/share/opencode/log/heap-48213-2026-12-09T080000000Z.heapsnapshot
```

文件名是 `heap-<进程号>-<时间>.heapsnapshot`。想放到别的地方，加 `--directory`，目录不存在会自动创建：

```bash
opencode debug heap-dump --directory ./snapshots
```

四条规则：

- 它只抓**已经在运行**的服务，不会替你启动、替换或重启服务。没有后台服务时直接报错：`No background server is running. Pass --server <url> to capture a server started another way.`
- 只支持 `--server <url>`，不支持 `--standalone`。新启动的服务里没有值得抓的东西。
- `--directory` 的相对路径按你当前终端所在的目录解析。连的是远程服务时，它是那台机器上的路径。
- 写快照期间服务会暂停，内存占用会短时间上升。

::: danger 快照里可能有密钥
堆快照可能包含提示词、文件内容和凭证。文件权限是仅本人可读，不要公开分享。
:::

macOS 和 Linux 上还可以直接给进程发信号：

```bash
PID="$(opencode api get /api/info | jq .pid)"

kill -SIGUSR1 "$PID"   # 堆快照，文件名同上
kill -SIGPROF "$PID"   # 采样 10 秒的 CPU profile，文件名是 cpu-<进程号>-<时间>.cpuprofile
```

等日志里出现 `heap snapshot written` 或 `CPU profile written` 再打开文件，那条日志带着完整路径。Windows 没有信号这种方式，堆快照用 `opencode debug heap-dump`。两种文件都能在 Chrome DevTools 的 Memory 和 Performance 面板里打开。

### 9. TUI 里的排障入口

不开终端也能查。在输入框里输入斜杠命令：

| 命令 | 做什么 | 你会看到 |
| --- | --- | --- |
| `/debug` | 汇报问题要用的环境信息 | Debug 弹窗：Version、Date、OS、Terminal、Session ID、Model |
| `/status` | MCP 的连接状态 | Status 弹窗，每个服务器一行 |
| `/restart` | 重启后台服务 | 先提示 `Restarting service…`，完成后提示 `Service restarted` |
| `/reload` | 重新加载配置 | `Configuration reloaded` |
| `/settings` | 调整界面行为 | 设置弹窗，细节见[故障排除](/appendix/troubleshoot) |

`/debug` 的 Version 一行是“版本 (通道)”，通道名以你的输出为准。按 <kbd>c</kbd>（旧界面按 <kbd>Enter</kbd>）把全部字段复制到剪贴板，提示 `Debug info copied to clipboard`。提 Issue 之前先按一下它。

`/restart` 只在连着后台服务时出现在命令列表里。

### 10. Desktop 里的排障入口

Desktop 自带一个服务，它的日志和界面日志是分开存的。两个入口都在命令面板里，命令名以英文界面为准：

| 命令 | 结果 |
| --- | --- |
| **Export logs** | 在下载目录生成 `opencode-debug-<时间戳>.zip`，并在文件管理器里定位到它 |
| **Capture heap snapshots** | 在下载目录生成一个 `opencode-heap-<时间戳>` 文件夹，提示里有 **Show in folder** |

**Export logs** 的压缩包里有四样东西：

- `desktop/`：桌面应用最近 24 小时的日志。这些日志按每次启动分目录，保留 7 天。
- `server-1/`，有时还有 `server-2/`：服务端日志，`opencode.log` 就在这里。
- `crashpad/`：崩溃转储。
- `manifest.json`：版本、平台和上面各目录的位置。

单个文件只导出最后 50 MiB，被截断的文件会记在 `manifest.json` 的 `truncated` 里。

**Capture heap snapshots** 把应用的每个部分各抓一份：Desktop 自己的服务、每个窗口、主进程，外加一份说明内存在哪的 `memory.json`。`manifest.json` 最后写入，哪一份失败了也记在里面。

<AdInArticle />

## 命令速查表

| 命令 | 用途 | 注意 |
| --- | --- | --- |
| `opencode debug paths [name]` | 查看全局路径，或只打印某一项 | 不连服务；`name` 可选 `log`、`db` 等 10 个键 |
| `opencode debug config` | 列出配置来源 | 输出是数组，密钥显示成 `***` |
| `opencode debug agents` | 列出运行时的 Agent | 会先等插件加载完 |
| `opencode debug heap-dump [--directory <dir>]` | 给运行中的服务抓堆快照 | 只用已经在跑的服务 |
| `opencode service status` | 看后台服务的地址 | 没运行时打印 `stopped` |
| `opencode api get /api/info` | 看服务的版本和进程号 | 可能拉起后台服务 |
| `opencode api skill.list --param "location[directory]=$PWD"` | 列出当前目录已加载的 Skill | 列表在输出的 `data` 里；不带目录参数查的是服务的工作目录 |
| `opencode api agent.get --param agentID=<id>` | 看一个 Agent 的定义 | `id` 例如 `plan`；查当前目录的 Agent 时同样带上 `location[directory]` |
| `OPENCODE_LOG_LEVEL=DEBUG opencode --print-logs --standalone` | 用私有服务复现并看日志 | `--server` 与 `--standalone` 互斥 |
| `opencode service set env OPENCODE_LOG_LEVEL DEBUG` | 让后台服务输出 DEBUG 日志 | 之后要 `opencode service start` |

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| `Unknown subcommand "skill" for "opencode debug"` | v1 的子命令在 `v2.5.1` 已移除 | 按本页的对照表换命令 |
| `Unrecognized flag: --pure` | `--pure` 已移除 | 插件问题用 `opencode plugin list`、`opencode plugin check` |
| `debug config` 里找不到 `theme`、`keybinds` | 界面配置在 `cli.json`，不在这个输出里 | 直接打开 `~/.config/opencode/cli.json` |
| `debug config` 的输出是数组，不是对象 | v2 列的是配置来源，不是合并结果 | 从后往前找同名字段 |
| 配置里的密钥都显示成 `***` | 输出做了脱敏 | 这是刻意的，OpenCode 读到的仍是真实值 |
| `debug agents` 要等一两秒 | 它在等插件加载完 | 正常现象 |
| `debug heap-dump` 报 `No background server is running` | 它只抓已经在运行的服务 | 先 `opencode service start`，或者加 `--server <url>` |
| 连着后台服务时 `--print-logs` 看不到服务端日志 | 服务是独立进程 | 加 `--standalone`，或者直接 `tail -f` 日志文件 |
| 设了 `OPENCODE_LOG_LEVEL=DEBUG`，服务端日志没变 | 服务在你设置变量之前就已经启动，启动后环境变量不再变化 | `opencode service set env OPENCODE_LOG_LEVEL DEBUG`，再 `opencode service start` |
| 很早的日志找不到了 | 日志超过 50 MiB 会自动裁剪，只留约 25 MiB | 复现之后尽快另存一份 |
| `opencode api skill.list` 列出来的不像当前目录的 | 不带目录参数时查的是服务进程的工作目录 | 加上 `--param "location[directory]=$PWD"` |
| `opencode db path` 用不了 | `db` 命令已移除 | `opencode debug paths db` |

## 检查点 ✅

- [ ] `opencode debug --help` 的 `SUBCOMMANDS` 里只有 `agents`、`config`、`heap-dump`、`paths`
- [ ] `opencode debug paths log` 能打印出日志目录
- [ ] `opencode debug config` 的输出是数组，密钥显示成 `***`
- [ ] `opencode debug agents` 的输出里能找到 `build` 和 `plan`
- [ ] `OPENCODE_LOG_LEVEL=DEBUG opencode --print-logs --standalone` 能在终端看到日志

## 本课小结

1. `v2.5.1` 的 `opencode debug` 只有 4 个子命令：`agents`、`config`、`heap-dump`、`paths`。`skill`、`lsp`、`file`、`rg`、`snapshot`、`scrap`、`db` 和 `--pure` 都没有了。
2. `debug config` 列的是配置来源，不是合并结果。想知道某个设置到底谁说了算，从数组末尾往前找。
3. 日志在 `opencode.log`，所有进程共用一个文件。级别用环境变量 `OPENCODE_LOG_LEVEL` 控制，写在配置文件里的 `logLevel` 不会生效。
4. 后台服务是独立进程。想看它的日志或调它的级别，要么用 `--standalone` 起一个私有的，要么把变量写进服务配置。

遇到问题先按这个顺序走一遍：`opencode service status`、`opencode debug config`、`opencode debug paths log` 之后看日志。更细的症状对照见[故障排除](/appendix/troubleshoot)，全部命令见 [CLI 参考](/appendix/cli)。

## 下一课预告

> 下一课我们学习 **[5.23 网络搜索与获取](/5-advanced/23-web-search)**。

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）。v1 的命令清单取自同一 tag 里保留的 v1 文档，只作对照。

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `debug` 命令树，只有 4 个子命令 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L150-L188) | 150-188 |
| `debug` 子命令到处理函数的映射 | [`packages/cli/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/index.ts#L69-L74) | 69-74 |
| `debug` 的帮助输出（子命令列表） | [`debug.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli-rs/crates/cli/tests/fixtures/cli/help/debug.txt#L1-L19) | 1-19 |
| 未知子命令和无效 `name` 的报错原文 | [`errors.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli-rs/crates/cli/tests/fixtures/cli/errors.json#L4) | 4、6、70 |
| `debug agents`：等插件加载完再列，按 `id` 排序；最多等约 5 秒，插件列表非空就继续 | [`debug/agents.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/agents.ts#L10-L25) / [`plugin-startup.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/plugin-startup.ts#L6-L13) | 10-25 / 6-13 |
| `debug config`：取配置条目并脱敏后输出 | [`debug/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/config.ts#L10-L18) / [`debug/redact.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/redact.ts#L1-L20) | 10-18 / 1-20 |
| 配置接口返回“从低到高优先级的配置文档和发现目录” | [`packages/protocol/src/groups/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/config.ts#L8-L21) | 8-21 |
| 配置条目结构 `document` 与 `directory` | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L142-L156) | 142-156 |
| 配置条目的排列顺序，托管策略单独排最前 | [`packages/core/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config.ts#L400-L423) | 340-365、400-423 |
| `logLevel` 属于“接受但不支持”的字段 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L45-L46) / [`migrate-v1.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/migrate-v1.mdx#L469-L474) | 45-46 / 469-474 |
| Agent 输出的字段 | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L23-L45) | 23-45 |
| 内置 Agent：Build、General、Explore、Compaction、Title、Summary | [`packages/core/src/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/agent.ts#L52-L118) | 52-118 |
| 内置 Plan Agent，只读 | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L11-L37) | 11-37 |
| `debug paths` 的输出格式，可选的 `name` | [`debug/paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) / [`commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L165-L186) | 8-23 / 165-186 |
| 10 个全局路径的定义和排列顺序 | [`packages/util/src/global.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/global.ts#L12-L27) | 12-27、47-61、79 |
| 路径的 XDG 根目录 | [`packages/util/src/global-roots.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/global-roots.ts#L4-L18) | 4-18 |
| 数据库文件名规则 | [`packages/cli/src/database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/database-path.ts#L4-L13) | 4-13 |
| `debug heap-dump`：只用已在运行的服务，`--directory` 的解析 | [`debug/heap-dump.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/heap-dump.ts#L12-L63) | 12-63 |
| 服务端的堆快照接口和位置调试接口 | [`packages/server/src/handlers/debug.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/handlers/debug.ts#L15-L56) / [`packages/protocol/src/groups/debug.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/debug.ts#L8-L53) | 15-56 / 8-53 |
| 快照文件名、仅本人可读的权限、两条日志 | [`packages/util/src/heap-snapshot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/heap-snapshot.ts#L15-L42) | 15-42 |
| `SIGUSR1` 抓堆快照，Windows 不启用 | [`packages/cli/src/heap.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/heap.ts#L5-L26) | 5-26 |
| `SIGPROF` 采样 10 秒 CPU profile | [`packages/cli/src/cpu-profile.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/cpu-profile.ts#L8-L31) | 8-31、58 |
| 日志文件名、50 MiB 和 25 MiB 的裁剪阈值 | [`packages/util/src/observability/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability/logging.ts#L6-L62) | 6-14、59-62 |
| 日志原地裁剪 | [`packages/util/src/observability/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability/logging.ts#L86-L124) | 86-124 |
| 日志行格式 | [`packages/util/src/observability/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability/logging.ts#L16-L57) | 16-57 |
| stderr 输出开关、`OPENCODE_LOG_LEVEL` 的四个取值 | [`packages/util/src/observability/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability/logging.ts#L159-L177) | 159-177 |
| 安装版写 `opencode.log`，只有 `local` 通道写成 `opencode-local.log` | [`packages/util/src/observability.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability.ts#L20-L49) | 20-49 |
| `--print-logs` 转成 `OPENCODE_PRINT_LOGS=1` | [`packages/cli/src/framework/runtime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/framework/runtime.ts#L84-L104) / [`commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L8-L13) | 84-104 / 8-13 |
| 私有服务继承环境变量，`--print-logs` 时 stderr 接到终端 | [`packages/cli/src/services/standalone.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/standalone.ts#L17-L32) | 17-32 |
| `--server` 与 `--standalone` 互斥 | [`packages/cli/src/services/server-connection.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/server-connection.ts#L27-L66) | 27-66 |
| 框架内置的全局选项，含 `--log-level` 的取值 | [`help/opencode.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli-rs/crates/cli/tests/fixtures/cli/help/opencode.txt#L18-L24) | 18-24 |
| `--version` 先生效，同一行里其他参数的错误不再报告 | [`parse.rs`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli-rs/crates/cli/src/parse.rs#L54-L76) | 54-76 |
| `service status`：运行中打印地址，否则 `stopped` | [`service/status.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/service/status.ts#L8-L14) | 8-14 |
| `/api/info` 的字段 | [`packages/protocol/src/groups/server.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/server.ts#L5-L21) | 5-21 |
| 后台服务的默认端口随发布通道而定，`latest` 等通道是 `49374` | [`service-config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/service-config.ts#L56-L70) / [`server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L72-L73) | 56-70 / 72-73 |
| `opencode api` 的两种写法，多余的 `--param` 转成查询参数 | [`api.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/api.ts#L18-L49) / [`api.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/api.ts#L96-L106) | 18-49 / 96-106 |
| 服务端怎么决定“哪个目录”：查询参数、请求头，最后才是服务进程的工作目录 | [`packages/server/src/location.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/location.ts#L57-L65) | 57-65 |
| `skill.list`、`agent.get`、`command.list` 接口 | [`skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/skill.ts#L10-L21) / [`agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/agent.ts#L24-L38) / [`command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/command.ts#L10) | 10-21 / 24-38 / 10 |
| Skill 输出的字段，以及内置 Skill 的 `skill://<名字>/` 地址 | [`packages/schema/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/skill.ts#L26-L36) / [`packages/core/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/skill.ts#L90) | 26-36 / 90 |
| `opencode api` 输出的 `{ location, data }` 包装 | [`packages/schema/src/location.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/location.ts#L34-L36) | 34-36 |
| TUI 启动时发现版本不一致会重启后台服务 | [`default.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/default.ts#L48-L58) | 48-58 |
| TUI 的 `/settings`、`/status`、`/debug` 命令 | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1070-L1088) / [`app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1146-L1154) | 1070-1088、1146-1154 |
| TUI 的 `/restart`、`/reload` 及提示文案 | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1109-L1145) | 1109-1145 |
| `/debug` 弹窗的字段和复制 | [`packages/tui/src/component/dialog-debug.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-debug.tsx#L13-L90) | 13-90 |
| `/status` 弹窗 | [`packages/tui/src/component/dialog-status.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-status.tsx#L6-L50) | 6-50 |
| 终端界面配置文件 `cli.json` | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L26-L34) / [`migrate-v1.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/migrate-v1.mdx#L563-L576) | 26-34 / 563-576 |
| v2 不运行语言服务器 | [`migrate-v1.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/migrate-v1.mdx#L450-L456) | 450-456 |
| Desktop 的 **Export logs** 命令 | [`packages/app/src/shell/commands/desktop.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/shell/commands/desktop.tsx#L5-L27) | 5-27 |
| Desktop 日志目录、保留 7 天、导出压缩包 | [`packages/desktop/src/main/native/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/desktop/src/main/native/logging.ts#L239-L297) | 33-39、239-297 |
| Desktop 导出的服务端日志目录 | [`packages/desktop/src/main/native/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/desktop/src/main/native/logging.ts#L350-L354) | 350-354 |
| Desktop 的 **Capture heap snapshots** 命令，以及下载目录下的 `opencode-heap-<时间戳>` 文件夹 | [`en.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/debug/i18n/en.ts#L5-L11) / [`contract.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/debug/contract.ts#L8-L25) / [`main.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/debug/main.ts#L73) | 5-11 / 8-25 / 73、226 |
| v2 官方排障文档：日志、堆快照、信号、服务文件 | [`troubleshooting.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/troubleshooting.mdx#L93-L257) | 93-113、145-230、232-257 |
| 后台服务启动后读不到终端里后来 `export` 的变量，用 `service set env` 写进它的配置 | [`service-contender.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/service-contender.ts#L24-L29) / [`troubleshooting.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/troubleshooting.mdx#L136-L143) | 24-29 / 136-143 |
| v1 的 `debug`、`db`、`github`、`pr` 和全局参数（历史对照） | [`v1/content/cli.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/v1/content/cli.mdx#L585-L676) / [`同文件`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/v1/content/cli.mdx#L733-L744) | 585-676 / 733-744 |

**关键常量**：
- `LOG_MAX_BYTES = 50 MiB`、`LOG_KEEP_BYTES = 25 MiB`、`LOG_TRIM_INTERVAL = "1 hour"`：共享日志的裁剪阈值和检查间隔
- `MAX_LOG_AGE_DAYS = 7`、`EXPORT_WINDOW = 24 小时`、`MAX_EXPORT_FILE_SIZE = 50 MiB`：Desktop 日志的保留期和导出范围

</details>
