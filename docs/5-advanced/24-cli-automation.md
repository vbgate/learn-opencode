---
title: "CLI 自动化：让 OpenCode 跑在脚本里"
subtitle: "CLI 自动化"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.24"
duration: "30 分钟"
practice: "30 分钟"
level: "进阶"
description: "学习用命令行自动化 OpenCode v2：opencode run 全量参数、opencode serve 与密码保护、--server 连接远程服务器、opencode api、acp、session、stats 等命令，以及 CI/CD 集成。"
tags:
  - "CLI"
  - "自动化"
  - "CI/CD"
  - "远程访问"
prerequisite:
  - "5.1a 配置基础"
  - "2.2 管理对话"
---

# CLI 自动化：让 OpenCode 跑在脚本里

> 💡 **一句话总结**：脚本里用 `opencode run`，对外服务用 `opencode serve`，连别人的服务器加 `--server <url>`，其余命令用 `opencode --help` 随时查。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/24-cli-automation-notes.mini.webp"
     alt="CLI 自动化学霸笔记"
     data-zoom-src="/images/5-advanced/24-cli-automation-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 在脚本里调用 OpenCode，无需人工干预
- 启动带密码保护的服务器，用浏览器或另一台机器连上去
- 把 OpenCode 嵌入 CI/CD 流水线，自动审查代码
- 在干净的 git worktree 里跑一次性任务，不弄乱当前分支

---

## 你现在的困境

- 每次都要打开 TUI 手动输入命令，重复劳动太多
- 想在服务器上跑 OpenCode，但没有图形界面
- CI/CD 里想自动让 AI 检查代码，不知道怎么集成
- 团队协作时，想让大家连到同一个 OpenCode 实例

---

## 什么时候用这一招

- **脚本自动化**：批量处理多个项目、定时任务
- **CI/CD 集成**：代码审查、自动修复、生成文档
- **远程开发**：在服务器上运行，本地终端或浏览器连接
- **团队协作**：共享 OpenCode 实例，协同编辑

---

## 🎒 开始前的准备

- [ ] 完成了 [5.1a 配置基础](./01a-config-basics)
- [ ] 能在终端里运行 `opencode` 启动 TUI
- [ ] 了解基本的 Shell 命令（`cd`、`echo`、管道）

---

## 核心思路

本课的命令和参数都对齐 OpenCode `v2.5.1`。完整参数表见 [CLI 命令参考](/appendix/cli)，这里只讲自动化最常用的部分。

```
┌──────────────────────────────────────────────────────────────────────┐
│                     OpenCode v2.5.1 使用方式                         │
├──────────────────────────────────────────────────────────────────────┤
│ 交互（需要终端）                                                     │
│   opencode             TUI，适合日常开发                             │
│   opencode mini        精简界面，适合连续对话和 Shell 操作           │
│                                                                      │
│ 非交互（脚本、CI/CD）                                                │
│   opencode run         执行一次任务，跑完就退出                      │
│                                                                      │
│ 服务器                                                               │
│   opencode serve       前台启动 API + Web 界面服务器                 │
│   opencode service     管理后台服务（TUI 等默认连它）                │
│   --server <url>       让 TUI、run、session 等命令改连指定服务器     │
│   opencode pair        打印一次性配对链接（浏览器 / App）            │
│   opencode api         向运行中的服务器发一次请求                    │
│   opencode acp         ACP 协议服务器（给编辑器用）                  │
└──────────────────────────────────────────────────────────────────────┘
```

**关键区别**：

| 模式 | 命令 | 特点 |
| --- | --- | --- |
| TUI | `opencode` | 交互式，适合人工操作 |
| Mini | `opencode mini` | 精简交互界面，适合连续对话和 Shell 操作 |
| Run | `opencode run` | 非交互式，执行完退出 |
| Serve | `opencode serve` | 前台服务器，同一个端口提供 API 和 Web 界面 |

### 精简交互模式：opencode mini

`opencode mini` 是精简交互界面的入口。不要写成 `opencode run --mini`：`opencode run` 是执行一次任务就退出的非交互命令，`--mini` 也不是 TUI 的启动参数。

```bash
# 启动精简交互界面
opencode mini

# 继续最近会话；默认回放会话历史，终端缩放后也会重新回放
opencode mini -c

# 继续会话，但关闭历史回放
opencode mini -c --no-replay
```

`opencode mini` 需要真正的终端，放不进脚本。其余选项：`-s <id>` 指定会话，`--fork` 配合 `-c` 或 `-s` 先分叉再继续，`--replay-limit <N>` 限制回放条数（默认 200），`-m` 指定模型，`--agent` 指定 Agent。

在 Mini 输入框开头输入 `!` 会进入 **Shell mode**，输入命令回车即可执行。按 <kbd>Esc</kbd> 退出，或者在光标位于输入开头时按 <kbd>Backspace</kbd> 退出。

### v1 命令迁移对照

旧教程里的这些写法在 `v2.5.1` 已经不适用：

| v1 写法 | v2.5.1 怎么写 |
| --- | --- |
| `opencode --mini` | `opencode mini` |
| `opencode web` | `opencode serve`，同一个端口自带 Web 界面 |
| `opencode attach <url>` | `opencode --server <url>`，密码用 `OPENCODE_PASSWORD` |
| `opencode run --attach <url>` | `opencode run --server <url>` |
| `OPENCODE_SERVER_USERNAME` | 已移除，用户名固定为 `opencode` |
| `OPENCODE_SERVER_PASSWORD` | 仍然生效，推荐改写 `OPENCODE_PASSWORD` |
| `opencode export`、`opencode import` | `opencode session export`、`opencode session import` |
| `opencode agent list` | `opencode debug agents` |
| `opencode serve --mdns`、`opencode.json` 里的 `server` 配置块 | 已移除，改用 `opencode serve --port` 等参数，或 `opencode service set` |
| `opencode models <提供商> --verbose --refresh` | `opencode models` 不接受参数，用 `grep` 过滤 |
| `opencode run --share`、`--port`、`--variant`、`--command` | 已移除。变体写进模型参数：`-m provider/model#high` |
| `opencode pr` | 已移除，没有内置替代 |

---

## 第一部分：非交互模式 opencode run

### 1.1 基本用法

`opencode run` 是最常用的 CLI 命令。它不进交互界面，执行完任务就退出。

```bash
# 最简单的用法
opencode run "列出这个项目里所有的 TypeScript 文件"

# 你会看到：
# > build · <模型 ID>
#
# 这个项目中有 12 个 TypeScript 文件：
# - src/index.ts
# - src/utils.ts
# ...
```

第一行 `> Agent 名 · 模型 ID` 是步骤头。接管道或重定向时，AI 的正文走标准输出，步骤头、工具行和报错走标准错误，所以加 `2>/dev/null` 就只剩正文。

### 1.2 全量参数

| 选项 | 说明 |
| --- | --- |
| `message...` | 要发送的消息；省略时从 stdin 读 |
| `-c, --continue` | 继续当前目录最近的一次会话 |
| `-s, --session <id>` | 指定会话 ID，不存在则创建 |
| `--fork` | 续聊前先分叉，必须搭配 `-c` 或 `-s` |
| `-w, --worktree[=name]` | 在新建的 git worktree 里开新会话，名字要用 `=` 贴着写 |
| `-m, --model <provider/model#variant>` | 指定模型，推理变体用 `#` 接在后面 |
| `--agent <name>` | 指定 Agent |
| `--format default\|json` | 输出格式，默认 `default`；`json` 是逐行输出的 JSON 事件 |
| `-f, --file <path>` | 附加文件，可重复，最多 100 个，单个不超过 10 MiB |
| `--title <text>` | 新会话的标题；传空值时取消息的前 50 个字符 |
| `--archived` | 新会话以归档状态创建，不进会话列表 |
| `--thinking` | 显示思考块 |
| `--auto` | 自动批准未被显式拒绝的权限请求 |
| `--server <url>`、`--standalone` | 连接指定服务器，或者用本次命令私有的服务器 |

### 1.3 几条容易踩的规则

- `--worktree` 的名字必须用 `=` 紧贴参数：`--worktree=fix-login`。写成 `--worktree fix-login "任务"` 时，`fix-login` 会被当成任务内容。它只能开新会话，和 `-c`、`-s` 一起用会直接报错。
- `--fork` 必须搭配 `-c` 或 `-s`。用 `-s <id> --fork` 时这个会话要先存在，否则报 `Session not found`。
- 带了消息参数时，stdin 作为附加上下文接在后面；不带消息时，stdin 就是提示词。
- 非交互模式下没人回答提问：权限请求默认自动拒绝，加了 `--auto` 才会批准；问题类请求会被取消，模型带着假设继续；其他输入请求会让这次运行失败。
- 出错时退出码是 1。`Ctrl+C` 或 `SIGTERM` 会取消当前会话和它的后台任务，等它们停了再退出。
- 后台服务在跑就复用，不在就临时起一个私有服务器，跑完不会留下新的后台服务。

### 1.4 实战示例

#### 示例 1：代码审查脚本

```bash
#!/bin/bash
# code-review.sh - 自动审查当前分支的变更

# 获取变更的文件列表
CHANGED_FILES=$(git diff --name-only main)

# 如果没有变更，退出
if [ -z "$CHANGED_FILES" ]; then
  echo "没有发现变更"
  exit 0
fi

# 对每个文件进行审查；--archived 让这些会话不进会话列表
for file in $CHANGED_FILES; do
  echo "审查: $file"
  opencode run --archived -f "$file" \
    "请审查这个文件的代码质量，重点关注：1) 潜在 Bug 2) 性能问题 3) 代码风格"
done
```

#### 示例 2：从 stdin 读取

```bash
# 管道输入
cat error.log | opencode run "分析这个错误日志，找出根本原因"

# 结合 git diff
git diff main | opencode run "检查这些变更是否有问题"
```

#### 示例 3：JSON 格式输出（适合脚本解析）

```bash
opencode run --format json "列出所有 TODO 注释" > events.jsonl

# 每行一个 JSON 对象。正文事件长这样（数值是示意）：
# {"type":"text","timestamp":1797000000000,"sessionID":"ses_…","part":{"id":"prt_…","sessionID":"ses_…","messageID":"msg_…","type":"text","text":"找到 5 个 TODO…","time":{"start":1797000000000,"end":1797000000123}}}

# 只取 AI 的正文
opencode run --format json "列出所有 TODO 注释" | jq -r 'select(.type == "text") | .part.text'
```

常见的事件类型：

| `type` | 含义 |
| --- | --- |
| `step_start`、`step_finish` | 一步推理的开始和结束，结束时带上 token 和费用 |
| `text`、`reasoning` | AI 的正文和思考（`reasoning` 要加 `--thinking` 才输出） |
| `tool_use` | 工具调用，带输入、输出和状态 |
| `background_wait` | 在等后台任务 |
| `retry` | 请求失败后重试 |
| `error` | 出错，这次运行以退出码 1 结束 |

#### 示例 4：在 worktree 里跑一次性任务

```bash
opencode run --worktree=fix-login "修复登录校验的 bug"

# 你会看到（标准错误）：
# worktree <新 worktree 的路径>
```

任务在新 worktree 里跑，当前分支不受影响。worktree 的创建、查看和清理见 [Git Worktree](/5-advanced/25-git-worktree)。

---

## 第二部分：服务器模式

### 2.1 两种服务器

v2.5.1 有两种跑服务器的方式，按需要选：

- **前台服务器**：`opencode serve`。你自己启动、自己看日志，适合放到服务器上长期运行。
- **后台服务**：TUI、`opencode auth` 这些命令默认连接的服务，第一次使用时自动拉起，用 `opencode service` 管理。`opencode run` 只复用已经在跑的后台服务，没在跑时用私有服务器（见 1.3）。

::: info 🤔 什么时候需要自己启动服务器？
- **共享会话**：团队成员连接同一个 OpenCode 实例
- **服务器开发**：在远程服务器上运行，本地终端连接
- **浏览器使用**：在同一台机器上启动，用浏览器的 Web 界面操作
:::

<AdInArticle />

### 2.2 启动前台服务器

```bash
opencode serve

# 你会看到：
# server listening on http://127.0.0.1:4096
# server password <随机密码>
```

浏览器打开 `http://127.0.0.1:4096` 就是 Web 界面：用户名固定是 `opencode`，密码是第二行那一个。

- 默认只监听 `127.0.0.1`。端口不指定时从 4096 开始，被占用就往后顺延。
- 第二行只在没设置 `OPENCODE_PASSWORD` 时出现，密码每次启动随机生成。

::: warning ⚠️ 安全提醒
v1 的「不设密码就没有认证」在 v2.5.1 已经不成立：服务器永远要求密码。要对外开放时，建议设一个固定密码，并写明监听地址：

```bash
export OPENCODE_PASSWORD=your-secure-password
opencode serve --hostname 0.0.0.0 --port 4096
```

- 密码只认环境变量：`OPENCODE_PASSWORD`。旧名 `OPENCODE_SERVER_PASSWORD` 仍然生效，优先级更低。
- 用户名固定为 `opencode`，`OPENCODE_SERVER_USERNAME` 已经不存在。
- Basic 认证本身不加密流量。跨公网请走 HTTPS，或者用 SSH 端口转发。
:::

### 2.3 服务器选项

| 选项 | 说明 |
| --- | --- |
| `--hostname <host>` | 监听地址，默认 `127.0.0.1` |
| `--port <port>` | 监听端口，0 到 65535；不指定时从 4096 起顺延 |
| `--cors <origin>` | 额外允许的 CORS 源，可重复 |
| `--service` | 以后台服务模式运行 |
| `--stdio` | stdio 模式：就绪时向 stdout 输出一行 `{"url": ...}`，stdin 关闭后退出 |

`--service` 和 `--stdio` 不能同时用。

```bash
# 监听所有网络接口（局域网可访问）
opencode serve --hostname 0.0.0.0

# 指定端口
opencode serve --port 8080
```

### 2.4 管理后台服务

```bash
opencode service status                 # 打印后台服务地址，没在跑则打印 stopped
opencode service start                  # 启动并打印地址
opencode service restart
opencode service stop

opencode service get password           # 读取后台服务的密码
opencode service set hostname 0.0.0.0   # 让局域网设备能连上
opencode service set env HTTPS_PROXY http://proxy:8080   # 给后台服务加环境变量
```

可以配置的键有 `disabled`、`remote`、`hostname`、`port`、`password`、`cors`、`env`。修改 `hostname`、`port`、`password`、`cors`、`env` 会先停掉后台服务，下次使用时按新配置启动。后台服务不一定继承你 shell 里的环境变量，要代理之类的配置就用 `service set env`。

### 2.5 连接服务器：--server

```bash
# 本机 TUI 连局域网另一台机器上的服务器
OPENCODE_PASSWORD=xxx opencode --server http://192.168.1.100:4096

# 非交互命令也一样
OPENCODE_PASSWORD=xxx opencode run --server http://192.168.1.100:4096 "分析这个项目的架构"
OPENCODE_PASSWORD=xxx opencode session list --server http://192.168.1.100:4096
```

- `--server` 可以省略协议：回环地址按 `http://`，其他主机按 `https://`。`opencode serve` 本身说的是 HTTP，连它时要自己写上 `http://`。
- `--server` 和 `--standalone` 不能同时用。`--standalone` 表示不连后台服务，改用本次命令私有的服务器。
- 只有需要连服务器的命令才认 `--server`：TUI、`run`、`mini`、`api`、`session`、`auth`、`models`、`stats` 等。`serve`、`service`、`pair`、`acp`、`upgrade` 不支持。
- 连接靠密码认证，两边的 `OPENCODE_PASSWORD` 要一致。

连接出错时，报错信息已经说明了原因：

| 报错 | 原因 |
| --- | --- |
| `Server at <url> requires a password; set OPENCODE_PASSWORD` | 客户端没带密码 |
| `Server at <url> rejected the password` | 密码不对 |
| `Could not reach server at <url>: <原因>` | 服务没启动，或者网络不通 |
| `Server at <url> did not provide a compatible V2 health response` | 地址不对，连上的不是 v2 服务器 |

### 2.6 让浏览器或 App 连接：opencode pair

```bash
opencode pair

# 你会看到：
#   Open a link to connect. Links work once and expire in 5 minutes.
#
#   http://<服务器地址>/auth/connect/<配对码>
```

打开链接的浏览器或 App 会拿到一个配对凭证，只要服务器密码不变，以后就不用再登录。

- 链接只能用一次，5 分钟后过期。
- `--remote` 通过远程隧道配对，会把服务器暴露到公网；非交互终端必须加 `--yes`。
- `--url <url>` 指定配对链接里使用的外部地址，不能和 `--remote` 同时用。

---

## 第三部分：CI/CD 集成

### 3.1 GitHub Actions 示例

```yaml
# .github/workflows/ai-review.yml
name: AI Code Review

on:
  pull_request:
    types: [opened, synchronize]

jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0    # 要和 main 比较差异，需要完整历史

      - name: Install OpenCode
        run: curl -fsSL https://opencode.ai/v2/install | bash -s -- --no-modify-path

      - name: AI Review
        env:
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
        run: |
          # 变更文件最多取前 10 个
          FILES=$(git diff --name-only origin/main...HEAD | head -10)

          for file in $FILES; do
            echo "审查: $file"
            opencode run --archived --title "AI Review: $file" -f "$file" \
              "作为代码审查员，审查这个文件的变更。关注：
                1. 潜在的 Bug 或安全问题
                2. 代码可读性和维护性
                3. 是否符合最佳实践

                输出格式：
                - 通过
                - 建议改进
                - 必须修复"
          done
```

安装脚本的 `--no-modify-path` 表示不改 shell 配置文件。装完的目录是 `$HOME/.opencode/bin`；在 GitHub Actions 里，脚本会自动把它写进 `$GITHUB_PATH`，后面的步骤直接能用 `opencode`。

### 3.2 GitLab CI 示例

```yaml
# .gitlab-ci.yml
ai-review:
  stage: test
  image: node:20
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
  variables:
    GIT_DEPTH: 0    # 要和目标分支比较差异，需要完整历史
  script:
    - npm i -g @opencode/cli@latest
    - |
      git diff --name-only $CI_MERGE_REQUEST_DIFF_BASE_SHA...HEAD | while read file; do
        opencode run --archived -f "$file" "审查代码：$file"
      done
```

### 3.3 自动化脚本模板

```bash
#!/bin/bash
# auto-fix.sh - 在独立的 worktree 里修复 src 的代码风格问题

set -e

# --auto 会自动批准需要权限的操作，所以放进 worktree 里跑，不碰当前分支
opencode run --auto --worktree=style-fix \
  "修复 src 目录下的代码风格问题，但不要改变功能逻辑。重点关注：
    1. 变量命名规范
    2. 代码缩进和格式
    3. 移除未使用的导入"

# 你会看到新 worktree 的路径（标准错误）：worktree <路径>
# 进去检查改动，没问题再提交
```

::: danger ⚠️ `--auto` 的风险
`--auto` 会自动批准没有被显式拒绝的权限请求。别在本机的主工作区里随手加：要加就放进 worktree、容器或 CI 这类能随时丢弃的环境。
:::

---

## 第四部分：其余命令速查

### 4.1 opencode api：向服务器发请求

```bash
# 拉取 OpenAPI 文档，找可用的 operation ID
opencode api get /openapi.json

# 查看服务器开启了哪些特性开关
opencode api get /api/experimental/flag

# 「HTTP 方法 + 路径」的写法；-d 带请求体，默认按 JSON 发送
opencode api patch /api/session/ses_7Kd2Qx… -d '{"title":"新的标题"}'
```

支持 `--server <url>`，所以也能调远程服务器。请求失败时退出码是 1。

### 4.2 opencode acp：给编辑器用的协议服务器

```bash
opencode acp
```

通过 stdin/stdout 用 nd-JSON 通信，给支持 ACP 的编辑器接入，配置方法见 [ACP 协议](/5-advanced/08b-acp)。`opencode acp --login` 不启动服务器，改为执行登录。

### 4.3 会话管理：opencode session

```bash
opencode session list                 # 列出当前项目的顶层会话，最新的在前
opencode session list -n 10           # 只要最近 10 个
opencode session list --format json   # 给脚本解析

opencode session export ses_7Kd2Qx… > backup.json     # 导出
opencode session export ses_7Kd2Qx… --sanitize        # 脱敏导出
opencode session import backup.json                   # 导入
opencode session delete ses_7Kd2Qx…                   # 删除会话及其子会话
```

详细用法见 [2.2 管理对话](/2-daily/02-sessions)。

### 4.4 查模型、Agent 和统计

```bash
# 可用模型，每行一个 providerID/modelID
opencode models

# 只看某个提供商
opencode models | grep ^anthropic/

# 当前可用的 Agent（JSON）
opencode debug agents

# 使用统计
opencode stats
opencode stats --days 7                       # 最近 7 天
opencode stats --project . --models           # 当前项目的模型使用明细
opencode stats --json > stats.json            # 给脚本解析
```

`stats` 的 `--days`、`--year`、`--all` 三选一，都不传时看今年至今。

### 4.5 登录、MCP、插件

```bash
opencode auth login          # 连接一个集成（提供商账号）
opencode auth list           # 已认证的集成
opencode auth switch         # 切换当前使用的账号

opencode mcp list            # MCP 服务器及状态
opencode mcp add docs -- npx -y <mcp-package>   # 添加本地 MCP 服务器

opencode plugin list         # 已配置的插件
```

API Key 这类凭证除了 `auth login`，也可以直接用环境变量，CI 里通常这么做。

### 4.6 调试、路径、升级

```bash
opencode debug config        # 列出各配置来源及其内容，密钥已脱敏
opencode debug paths         # 数据、配置、缓存、日志等目录
opencode debug paths db      # 只打印数据库文件路径

opencode reload              # 让服务器重新加载配置
opencode upgrade             # 升级到最新版本
opencode upgrade v2.5.1      # 升级或回退到指定版本
opencode uninstall --dry-run # 预览将删除的内容；卸载默认保留会话数据和配置
```

想查数据库位置就用 `opencode debug paths db`，v2.5.1 没有 `db` 子命令。

---

## 第五部分：和 v2.5.1 新功能的衔接

CLI 自动化适合「一次说清、跑完就走」的任务。v2.5.1 另外三个能力，分别对应不同的需求：

| 你的需求 | 用什么 | 详见 |
| --- | --- | --- |
| 把一个目标交给 AI 自主推进，直到 Reviewer 验收通过 | `/goal <目标>` | [/goal 目标模式](/3-workflow/04-goal-mode) |
| 按时间、Cron 或 MCP 事件自动干活 | `/automation ...` | [自动化任务](/3-workflow/05-automations) |
| 在独立的 git worktree 里跑任务，不碰当前分支 | `opencode run --worktree=名字 "任务"` | [Git Worktree](/5-advanced/25-git-worktree) |

`/goal` 和 `/automation` 是在会话输入框里用的斜杠命令，不是 `opencode run` 的参数。想定时执行任务，先看看 `/automation`，不一定非要自己写 crontab 去调 `opencode run`。

---

## 课后练习：区分「脚本验收」与「AI 只读汇总」

把 AI 接入自动化流水线时，有一条非常重要的工程边界：**确定性规则交给脚本验收并决定退出码，AI 只负责把异常结果翻译成易读摘要，绝不让 AI 的文字把失败覆盖成成功**。

你可以拿自己的公开静态站（如 `https://example.com/feed.xml` 和 `https://example.com/sitemap.xml`）做一个纯只读练习：

1. **脚本做确定性验收**：用任意 XML 解析器（Python / PowerShell / Node）拉取公开 RSS 与 Sitemap，检查每条 RSS 的 `guid`、`link` 非空且不重复，且每个 RSS 链接都出现在 Sitemap 中（Sitemap 可以比 RSS 更大）。任何一项不满足时，脚本打印结构化计数与失败 URL，并返回**非零退出码**。
2. **OpenCode 只读汇总**：将脚本输出与退出码通过 stdin 交给 `opencode run`（**不加 `--auto`**，默认拒绝一切写操作；加 `--archived` 不污染会话列表），最后显式以脚本原始退出码退出：

```bash
#!/bin/bash
set -u

report=$(python3 scripts/check-rss-sitemap.py https://example.com/feed.xml https://example.com/sitemap.xml)
status=$?

if [ "$status" -ne 0 ]; then
  printf 'exit_code=%d\n%s\n' "$status" "$report" \
    | opencode run --archived "仅根据以下校验结果汇总异常项与优先排查顺序，不要修改任何文件。"
fi

exit "$status"
```

这样既能发挥 AI 汇总排错的优势，又能保证 CI 门禁 100% 由确定性脚本的退出码决定。

---

## 检查点 ✅

- [ ] 能用 `opencode run` 执行一次性任务，并用 `--format json` 取到结果
- [ ] 能用 `opencode serve` 启动服务器，并用 `OPENCODE_PASSWORD` 固定密码
- [ ] 能用 `opencode --server <url>` 连接另一台机器上的服务器
- [ ] 能用 `opencode service status` 和 `opencode service get password` 查后台服务
- [ ] 能用 `opencode session list`、`session export`、`session import` 管理会话
- [ ] 能用 `opencode run --worktree=名字` 在 worktree 里跑任务

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 写了 `opencode web`、`opencode --mini`、`opencode attach` 后报错 | 这些是 v1 写法，v2.5.1 已移除 | 照上面的 v1 命令迁移对照改写 |
| 设了 `OPENCODE_SERVER_USERNAME` 没效果 | v2.5.1 不读这个变量 | 用户名固定是 `opencode`，只设 `OPENCODE_PASSWORD` |
| 启动后不知道密码 | 没设 `OPENCODE_PASSWORD`，密码是随机生成的 | 看输出里的 `server password` 那一行，或者设 `OPENCODE_PASSWORD` |
| 连接报 `requires a password` 或 `rejected the password` | 没带密码，或者密码不对 | 两边用同一个 `OPENCODE_PASSWORD` |
| 连接报 `Could not reach server` | 服务没启动，或者网络、防火墙不通 | 先确认 `opencode serve` 在跑，或用 `opencode service status` 查后台服务 |
| `--worktree fix` 把 `fix` 当成了任务 | `--worktree` 的值必须用 `=` 连接 | 写成 `--worktree=fix` |
| `--fork` 报错 | 没搭配 `-c` 或 `-s`，或者 `-s` 指定的会话不存在 | 加上 `-c`，或换成已存在的会话 ID |
| `opencode run` 一直等待 | AI 在执行长时间任务，或者在等后台任务 | 脚本里加超时：`timeout 600 opencode run ...` |
| AI 中途不干活了 | 非交互模式下权限请求被自动拒绝 | 确认安全后加 `--auto`，或在配置里放行对应权限 |
| 脚本跑着 `run --session <id>`，桌面端里同一个会话的权限请求全被拒（`This non-interactive run cannot ask the user for permission`） | 非交互 `run` 按**会话**接管权限请求：它存活期间会替这个会话里所有客户端的请求作答，默认拒绝、带 `--auto` 则替人批准（上游 [#77563](https://github.com/anomalyco/opencode/issues/77563)） | 不要让 `run --session` 接入正开在 Desktop / TUI 里的会话：给脚本单独开一个会话（可加 `--archived`），或先把权限提前写进配置，详见[故障排除第 11 节](../appendix/troubleshoot#run-session-shared-auto-reject) |
| JSON 输出解析失败 | 输出是逐行的 JSON 事件，不是单个 JSON | 按行解析，或者用 `jq` 流式处理 |
| CI 的会话挤满列表 | 每次运行都新建会话 | 给 `opencode run` 加 `--archived` |

---

## 本课小结

你学会了：

1. **非交互模式**：用 `opencode run` 在脚本里调用 OpenCode，`--format json` 方便解析
2. **服务器模式**：`opencode serve` 在同一个端口提供 API 和 Web 界面，v2.5.1 的服务器始终有密码
3. **连接与配对**：用 `--server <url>` 连接服务器，用 `opencode pair` 给浏览器或 App 配对
4. **后台服务**：用 `opencode service` 查状态、改配置
5. **CI/CD 集成**：把 OpenCode 嵌入自动化流程，用 `--archived`、`--worktree`、`--auto` 控制副作用
6. **其余命令**：`api`、`acp`、`session`、`models`、`stats`、`debug`、`upgrade` 等

---

## 下一课预告

> 下一课我们学习 **[5.25 Git Worktree：多分支并行开发](./25-git-worktree)**。
>
> 你会学到：
> - 一个仓库同时检出多个分支，告别频繁 stash
> - 用 TUI 的 `/worktrees` 和 Desktop 新建会话界面在 worktree 里开会话
> - 用 `opencode run --worktree` 让 AI 在 worktree 里并行干活

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 完整命令树：子命令、参数、别名 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L73-L654) | 73-654 |
| 全局选项 `--print-logs`、`--standalone`、`--server` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L8-L47) | 8-47 |
| `--auto` 与隐藏的兼容别名 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L49-L59) | 49-59 |
| 默认命令（TUI）的参数 `-c`、`-s`、`-p` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L73-L93) | 73-93 |
| `upgrade`、`uninstall`、`acp`、`api`、`debug`、`auth`、`mcp`、`plugin` 的定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L95-L348) | 95-348 |
| `models`、`stats`、`mini`、`run` 的定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L349-L471) | 349-471 |
| `session`、`service`、`reload`、`machine`、`pair`、`serve` 的定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L472-L650) | 472-650 |
| 命令到处理函数的映射（没有 `web`、`attach`、`pr`） | [`packages/cli/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/index.ts#L54-L116) | 54-116 |
| `--worktree[=name]` 的值必须用 `=` 连接 | [`packages/cli/src/framework/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/framework/flag.ts#L3-L12) | 3-12 |
| `run`：`--fork`、`--worktree` 的互斥检查与 stdin 规则 | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L59-L78) | 59-78 |
| `run`：worktree、标题、归档、模型与 Agent | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L80-L146) | 80-146 |
| `run`：附加文件的大小上限与文本内联 | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L163-L195) | 163-195 |
| `run`：报错时的 JSON 输出与退出码 | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L224-L238) | 224-238 |
| 非交互下对权限和提问的处理 | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L54-L58) | 54-58, 97-141 |
| 等待后台任务与取消 | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L184-L209) | 184-209, 260-288 |
| 退出码来自会话的最终结果 | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L313-L330) | 313-330 |
| `--format json` 的逐行事件与正文事件结构 | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L360-L467) | 360-467 |
| 步骤头 `> Agent · 模型` | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L499-L504) | 499-504 |
| 步骤头、工具行、报错写入 stderr | [`packages/cli/src/run/ui.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/ui.ts#L10-L25) | 10-25 |
| `-s <id> --fork` 的校验与分叉 | [`packages/cli/src/session-target.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/session-target.ts#L98-L133) | 98-133 |
| `--worktree` 创建 worktree | [`packages/cli/src/session-target.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/session-target.ts#L135-L159) | 135-159 |
| `run` 复用后台服务，不留新服务 | [`packages/cli/src/commands/handlers/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/run.ts#L6-L44) | 6-44 |
| `serve` 的三种运行模式与互斥 | [`packages/cli/src/commands/handlers/serve.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/serve.ts#L6-L17) | 6-17 |
| `serve` 默认地址、端口、密码 | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L69-L97) | 69-97 |
| `serve` 的启动输出 | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L226-L228) | 226-228 |
| 端口从 4096 起顺延 | [`packages/server/src/process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/process.ts#L182-L189) | 182-189 |
| 服务器始终带密码，用户名固定 | [`packages/server/src/process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/process.ts#L222-L250) | 222-250 |
| 用户名校验 | [`packages/server/src/auth.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/auth.ts#L20-L49) | 20-23, 39-49 |
| `serve` 同时托管 Web 界面 | [`packages/cli/src/services/web-ui.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/web-ui.ts#L7-L33) | 7-33 |
| `OPENCODE_PASSWORD` 与旧名回退 | [`packages/cli/src/env.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/env.ts#L7-L13) | 7-13 |
| `--server`、`--standalone` 的解析与互斥 | [`packages/cli/src/services/server-connection.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/server-connection.ts#L27-L66) | 27-66 |
| 连接报错的四种文案 | [`packages/cli/src/services/server-connection.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/server-connection.ts#L101-L116) | 101-116 |
| `--server` 省略协议时的推断 | [`packages/cli/src/services/service-urls.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/service-urls.ts#L11-L22) | 11-22 |
| 私有服务器的启动方式 | [`packages/cli/src/services/standalone.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/standalone.ts#L17-L32) | 17-32 |
| 后台服务配置的键与默认端口 | [`packages/cli/src/services/service-config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/service-config.ts#L16-L29) | 16-29, 41, 56-70 |
| `service set` 先停服务再写入 | [`packages/cli/src/services/service-config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/service-config.ts#L288-L350) | 288-350 |
| `service get password` | [`packages/cli/src/services/service-config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/service-config.ts#L222-L231) | 222-231, 275-277 |
| `service status` 打印地址或 `stopped` | [`packages/cli/src/commands/handlers/service/status.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/service/status.ts#L8-L14) | 8-14 |
| `service start` 打印地址 | [`packages/cli/src/commands/handlers/service/start.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/service/start.ts#L8-L14) | 8-14 |
| `--server`、`--standalone` 只挂在需要连服务器的命令上 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L30-L30) | 30, 133-135, 384-422, 634-650 |
| `pair` 的输出与远程确认 | [`packages/cli/src/commands/handlers/pair.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/pair.ts#L13-L74) | 13-74, 94-120 |
| 配对码 5 分钟过期、只能用一次 | [`packages/server/src/pairing.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/pairing.ts#L7-L31) | 7-31 |
| `api` 的两种请求写法 | [`packages/cli/src/commands/handlers/api.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/api.ts#L18-L49) | 18-49, 70-94 |
| `acp` 的 nd-JSON 通信与 `--login` | [`packages/cli/src/commands/handlers/acp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/acp.ts#L13-L59) | 13-59 |
| `mini` 入口与回放默认值 | [`packages/cli/src/commands/handlers/mini.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mini.ts#L9-L45) | 9-45 |
| `mini` 需要 TTY，`--fork`、`--replay-limit` 的校验 | [`packages/cli/src/mini.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/mini.ts#L185-L202) | 185-202 |
| Mini Shell mode 的进入与退出 | [`packages/tui/src/mini/footer.prompt.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/mini/footer.prompt.tsx#L1244-L1281) | 1244-1281, 1410-1421 |
| `models` 的输出 | [`packages/cli/src/commands/handlers/models.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/models.ts#L10-L25) | 10-25 |
| `stats` 的互斥与时间范围 | [`packages/cli/src/commands/handlers/stats.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/stats.ts#L12-L56) | 12-56, 141-160 |
| `debug agents`、`debug paths` | [`packages/cli/src/commands/handlers/debug/agents.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/agents.ts#L10-L25) | 10-25 |
| `debug paths` 的输出 | [`packages/cli/src/commands/handlers/debug/paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) | 8-23 |
| `reload` | [`packages/cli/src/commands/handlers/reload.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/reload.ts#L9-L20) | 9-20 |
| `upgrade` | [`packages/cli/src/commands/handlers/upgrade.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/upgrade.ts#L10-L50) | 10-50 |
| 安装方式列表 | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L14-L16) | 14-16 |
| `uninstall` 保留会话数据和配置 | [`packages/cli/src/commands/handlers/uninstall.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/uninstall.ts#L14-L118) | 14-118 |
| 安装脚本的选项、安装目录，以及在 GitHub Actions 里自动写 `$GITHUB_PATH` | [`install`](https://github.com/anomalyco/opencode/blob/v2.5.1/install#L12-L29) | 12-29, 70, 521-524 |
| 安装命令与安装目录说明 | [`README.md`](https://github.com/anomalyco/opencode/blob/v2.5.1/README.md#L46-L60) | 46-60, 81-83 |
| 内置 Agent：`build`、`plan` | [`README.md`](https://github.com/anomalyco/opencode/blob/v2.5.1/README.md#L85-L96) | 85-96 |
| `/goal` 命令 | [`packages/core/src/plugin/goal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/goal.ts#L351-L355) | 351-355 |

</details>
