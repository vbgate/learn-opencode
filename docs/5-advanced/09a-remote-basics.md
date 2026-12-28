---
title: "OpenCode 远程访问与 Web UI 配对：opencode serve 与后台服务"
subtitle: "服务器启动、后台服务、远程连接与安全组网"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.9a"
duration: "30 分钟"
level: "进阶"
description: "一步配置 OpenCode 远程模式与手机/浏览器 Web UI：对比 opencode serve 与后台服务，用 --server 和 opencode pair 跨设备安全连接，附反向代理与断连排障。"
tags:
  - "服务器"
  - "远程"
  - "Web"
  - "安全组网"
prerequisite:
  - "5.1a 配置基础"
---

# 5.9a 远程模式基础

> 💡 **一句话总结**：在 OpenCode `v2.6.3` 中，前台运行用 `opencode serve`（同端口同时提供 HTTP API 和内置 Web 界面），后台常驻用 `opencode service`，远程连接加 `--server <url>`，密码统一通过 `OPENCODE_PASSWORD` 管理。`v2.6.0` 起 Web 界面换成 Rust/WebAssembly 引擎，浏览器配对不再依赖 Cookie。

## 浏览器连不上，先确认连接的是哪个进程

- **手动启动了 `opencode serve`**。使用该终端实际打印的地址和对应的服务器密码。端口可能与后台服务不同。
- **通过后台服务工作**。用 `opencode service status` 查看地址。需要重新配对时，在服务端运行 `opencode pair`，在自己的浏览器中打开新生成的链接。它只能使用一次，有效期见命令输出。
- **换设备后失败**。另一台设备的 `127.0.0.1` 指向它自己。先确认地址在你的授权网络内可达，再检查登录或配对。切勿把配对链接、二维码或服务密码发进群。

可对照 [v2.6.6 配对命令](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/cli/src/commands/handlers/pair.ts#L14-L61)确认后台服务与前台实例的区别。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/remote-basics-notes.mini.webp" alt="远程模式基础学霸笔记" data-zoom-src="/images/5-advanced/remote-basics-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 用 `opencode serve` 启动带密码保护的服务器，并在同一个端口同时使用 HTTP API 和内置 Web 界面
- 确认浏览器满足 `v2.6` Web 界面的最低版本要求，知道手机端和桌面端的功能差异
- 用 `opencode service` 管理本机后台常驻服务，修改监听地址、端口、CORS 和环境变量
- 用 `opencode --server <url>` 和 `opencode pair` 从另一台终端、浏览器或 App 远程连接，并说清 `v2.6` 的无 Cookie 配对流程
- 在 Nginx / Caddy 等反向代理后保留正确的缓存头，避免 Web 界面升级后白屏
- 了解实验性 `opencode machine` 跨机器管理入口与开启条件
- 用 SSH 隧道、Tailscale 或 HTTPS 反向代理搭建安全的远程访问链路，并正确配置企业代理与自签名证书

---

## 你现在的困境

- 想把 OpenCode 跑在云主机或公司开发机上，自己在笔记本或浏览器里连上去操作
- 看了早期 `v1` 教程，执行 `opencode web`、`opencode attach` 或 `--mdns` 却发现报错
- 升级到 `v2.6` 后，浏览器打开 Web 界面只提示「请更新浏览器」，或者之前配对过的手机、平板又要重新登录
- 服务挂在 Nginx 或 Cloudflare 后面，Web 界面升级后白屏、新旧文件混在一起，或者一直转圈认证失败
- 服务器跑起来后不知怎么查密码，或者跨机连接时总报认证失败、连不上
- 公司内网必须走代理，或者使用自签名 CA 证书，后台服务经常访问不了模型接口

---

## 🎒 开始前的准备

- [ ] 已经完成 [5.1a 配置基础](/5-advanced/01a-config-basics)，本机能正常运行 `opencode`
- [ ] 熟悉基本终端命令和环境变量设置（`export`、`ssh`）
- [ ] 要用浏览器访问：`v2.6.4+` 仅需 Chrome / Edge 114+、Firefox 112+ 或 Safari / iOS 17.4+（若停留在 `v2.6.0`～`v2.6.3` 则需支持 JSPI 的 Chrome / Edge 137+、Firefox 153+ 或 Safari 27+）

---

## 架构原理：一个端口，多端共用

OpenCode v2 采用「服务端 + 多客户端」架构。你平时直接敲 `opencode` 启动 TUI 时，底层也会先连接或拉起一个 OpenCode HTTP 服务器，再由 TUI 作为客户端与之通信。

从 `v2.5.1` 到 `v2.6.3`，OpenCode 服务器一直在**同一个端口**上同时提供两套能力：

1. **HTTP API 与 SSE 事件流**：统一挂在 `/api/*`（OpenAPI 3.1 规范位于 `/openapi.json`，配对兑换位于 `/auth/connect/:code`）
2. **内置 Web 界面**：非 API 路径直接托管内置前端静态资源，浏览器打开服务器地址就能进入登录页与完整界面

```text
┌────────────────────────────────────────────────────────────────┐
│                  OpenCode Server（同一端口）                     │
│  ┌──────────────────────────────┐  ┌────────────────────────┐  │
│  │ HTTP API (/api/*)            │  │ 内置 Web 界面 (/*)      │  │
│  │ 配对兑换 /auth/connect/:code │  │ Rust + Rune (Wasm)      │  │
│  └──────────────────────────────┘  └────────────────────────┘  │
└────────────────────────────────────────────────────────────────┘
          ▲               ▲               ▲               ▲
          │               │               │               │
     ┌────┴────┐     ┌────┴────┐     ┌────┴────┐     ┌────┴────┐
     │   TUI   │     │ 浏览器  │     │ CLI/Run │     │ Client  │
     │  Mini   │     │ Desktop │     │   API   │     │  HTTP   │
     └─────────┘     └─────────┘     └─────────┘     └─────────┘
```

### v2.6 起：Web 界面换成 Rust/WebAssembly

`v2.6.0` 把内置 Web 界面的底层整个换掉了，和远程使用直接相关的有 4 点：

| 变化 | 说明 |
| --- | --- |
| 渲染引擎 | `opencode serve` 内嵌的 Web 界面改为和 Desktop 同一份 Rust 代码（Rune）编译出的 WebAssembly，入口是 `app.js` + `app_bg.wasm` + `boot.js`；桌面端和浏览器里跑的是同一个应用 |
| 浏览器要求 | **`v2.6.4+` 改用标准异步 WebAssembly**，要求大幅放宽至 **Chrome / Edge 114+、Firefox 112+、Safari / iOS 17.4+**（不再强依赖 JSPI；旧的 `v2.6.0`～`v2.6.3` 曾要求 Chrome 137+ / Safari 27+）。WebGPU 可选，没有就用 CPU 渲染 |
| 移动端 | 手机窄屏下的终端面板底部多出一条触控栏，提供 `Esc`、`Tab`、`Ctrl`、方向键等按键（`Ctrl` 点按锁一次，350 毫秒内双击保持锁定），没有实体键盘也能操作 Shell 和 TUI |
| 暂不支持 | Web 界面里 Office 文档和内联 PDF 预览暂不可用，Desktop 原生版保留完整支持 |

::: warning ⚠️ 浏览器太旧会停在启动页
`v2.6.4+` 的 `boot.js` 启动时通过 `WebAssembly.validate` 检测参考类型、定宽 SIMD 与扩展常量支持（对应 Chrome / Edge 114+、Firefox 112+、Safari / iOS 17.4+），且不支持提示已本地化覆盖 62 种语言；若停留在 `v2.6.0`～`v2.6.3`，则会强校验 `WebAssembly.Suspending`（JSPI）。看到浏览器版本不足提示时，优先升级 OpenCode 到 `v2.6.4+` 或升级浏览器，不用去翻服务端日志。
:::

### 三种运行方式怎么选

| 方式 | 命令 | 特点 | 适用场景 |
| --- | --- | --- | --- |
| 日常交互 | `opencode` / `opencode mini` | 自动复用或拉起本机后台服务；加 `--standalone` 改用本次私有服务器 | 本地日常开发 |
| 前台服务器 | `opencode serve` | 前台运行，同端口提供 HTTP API 和 Web 界面，日志直出终端 | 远程主机、Docker、systemd 托管 |
| 后台常驻服务 | `opencode service` | 内部以 `opencode serve --service` 常驻后台，配置持久化到 `service.json` | 本机长期复用、浏览器配对、多终端共享 |

### 旧写法 → v2.6.3 正确写法

如果你之前看过 `v1` 的远程文档，或者是从 `v2.5.x` 升级上来，下面这些旧写法在 `v2.6.3` 已经变更或移除：

| 旧写法 | v2.6.3 正确写法 |
| --- | --- |
| `opencode web` | 已移除。改用 `opencode serve`，同一个端口自带内置 Web 界面 |
| `opencode attach <url>` | 已移除。改用 `opencode --server <url>` 或 `opencode mini --server <url>` |
| `opencode run --attach <url>` | 已移除。改用 `opencode run --server <url>` |
| `opencode serve --mdns` | 已移除。不再内置 mDNS 服务发现 |
| `opencode.json` 顶层 `server` 块 | 已移除。前台用 `opencode serve` 选项，后台用 `opencode service set` |
| `OPENCODE_SERVER_USERNAME` | 已移除。Basic Auth 用户名固定为 `opencode` |
| `OPENCODE_SERVER_PASSWORD` | 仍兼容生效，但优先级低于新变量 `OPENCODE_PASSWORD` |
| `http://localhost:4096/doc` | 已移除。OpenAPI 规范改为 `GET /openapi.json` |
| 浏览器配对用的 `opencode_session` Cookie | `v2.6.0` 起停止签发和接受。Web 界面改为显式保存配对 Token，旧设备需要重新配对（见「鉴权与密码机制」） |

---

## 启动前台服务器：`opencode serve`

想在远程主机或终端前台直接拉起服务，用 `opencode serve`。它不需要额外命令就能同时服务 HTTP API 和浏览器 Web 界面。

### 基本命令与全部选项

```bash
opencode serve [--hostname <host>] [--port <port>] [--cors <origin>] [--service | --stdio]
```

| 选项 | 说明 | 默认值 |
| --- | --- | --- |
| `--hostname <host>` | 监听地址 | `127.0.0.1` |
| `--port <port>` | 监听端口（`0`–`65535`）；省略时从 `4096` 起遇到占用自动顺延 | 从 `4096` 起顺延 |
| `--cors <origin>` | 额外允许的 CORS 来源，可重复传入多个 | 空（仅内置白名单） |
| `--service` | 以后台服务模式运行（`opencode service start` 内部调用它） | `false` |
| `--stdio` | stdio 模式：就绪时向 stdout 输出一行 `{"url": ...}`，stdin 关闭后退出（`--standalone` 内部使用） | `false` |

注意：`--service` 和 `--stdio` 互斥，同时传入会直接报错。

::: info 🤔 默认放行哪些 CORS 来源？
即使不传 `--cors`，服务端默认已经放行 `http://localhost:*`、`http://127.0.0.1:*`、`oc://renderer*`、`tauri://localhost`、`http://tauri.localhost`、`https://tauri.localhost` 以及 `https://*.opencode.ai`。只有你自己搭建了其他域名的前端去跨域调 API 时，才需要通过 `--cors` 追加来源。
:::

### 启动示例与预期输出

```bash
# 1. 最简启动（仅本机回环可访问，端口从 4096 起顺延）
opencode serve

# 你应该看到：
# server listening on http://127.0.0.1:4096
# server password <随机生成的密码>
```

在浏览器打开 `http://127.0.0.1:4096`，就会进入 OpenCode Web 界面登录页。用户名输入 `opencode`，密码填第二行打印的随机密码即可。

如果你要固定密码、指定端口或允许局域网/反代访问：

```bash
# 2. 固定密码，监听所有网卡并指定端口
export OPENCODE_PASSWORD="your-strong-password"
opencode serve --hostname 0.0.0.0 --port 4096

# 你应该看到（因为已设置 OPENCODE_PASSWORD，不再打印随机密码）：
# server listening on http://0.0.0.0:4096

# 3. 追加多个额外 CORS 来源
opencode serve --port 4096 \
  --cors https://console.example.com \
  --cors http://localhost:5173
```

::: warning ⚠️ 别再往 `opencode.json` 里写 `server` 块或传 `--mdns`
在 `v2.6.3` 的配置 Schema 中，顶层已经没有 `server` 配置段，`opencode serve` 也没有 `--mdns` 选项。前台运行的监听参数通过命令行传入；后台常驻服务的监听参数通过 `opencode service set` 保存在独立的 `service.json` 里。
:::

---

## 鉴权与密码机制

在 `v2.6.3` 中，OpenCode 服务器**始终强制启用认证**，不再存在「不设密码就能免认证访问」的状态。

### 账号与环境变量规则

| 项目 | 规则 |
| --- | --- |
| 用户名 | 固定为 `opencode`（`OPENCODE_SERVER_USERNAME` 已移除，设置无效） |
| 主密码变量 | `OPENCODE_PASSWORD`（前台 `serve` 与 `--server` 客户端优先读取） |
| 兼容旧变量 | `OPENCODE_SERVER_PASSWORD`（仍然生效，优先级低于 `OPENCODE_PASSWORD`） |
| 未设密码时 | 前台 `opencode serve` 每次启动随机生成 32 字节密码并打印 `server password ...`；后台 `opencode service` 首次生成后保存到 `service.json` |
| 配对 Token | `GET /auth/connect/:code` 兑换得到的 `<秒数>.<签名>` 令牌，可以代替密码放进 `Authorization: Basic`，用户名同样必须是 `opencode` |

### 密码变更与会话吊销

客户端直接用密码认证，或者浏览器用配对 Token 认证，底层签名密钥都派生自服务器密码。因此，**一旦你更换服务器密码，之前所有已配对设备的会话会立刻失效**，需要重新登录或重新配对。

::: danger ⚠️ Basic Auth 本身不加密流量
HTTP Basic Auth 只是把 `opencode:<password>` 做了 Base64 编码，并不是加密。如果直接用 `http://` 在公网或不可信 Wi-Fi 中访问，密码会被明文截获。跨网访问请务必使用下文介绍的 SSH 隧道、Tailscale 或 HTTPS 反向代理。
:::

### v2.6 破坏性变更：配对不再使用 Cookie

`v2.5.x` 的流程是：浏览器打开配对链接，服务端核销配对码并下发一个 `HttpOnly` 的 `opencode_session_<port>` Cookie。`v2.6.0` 起这套机制被移除：

1. **服务端不再签发、也不再接受 `opencode_session` Cookie**。请求是否合法只看 `Authorization: Basic` 或 `?auth_token=` 这两类显式凭据，并且严格校验用户名必须等于 `opencode`。
2. **浏览器访问 `GET /auth/connect/:code`**（带 `Accept: text/html`）只会拿到一个 `302`，跳到 `/#pair=<配对码>`。这一步既不消耗配对码，也不写 Cookie，响应头带 `Cache-Control: no-store`。
3. **Web 界面自己完成兑换**：页面加载后从地址栏取走 `#pair=`（并把它从地址栏抹掉），再用 `Accept: application/json` 请求同一个 `GET /auth/connect/:code`，拿到 `{ "token": "..." }` 后显式保存在浏览器的本地存储里。
4. **之后的每个 API 请求**都带 `Authorization: Basic base64(opencode:<token>)`，同时携带同源 Cookie（`credentials: 'same-origin'`），这样挂在带 forward-auth Cookie 或 HTTP Basic 的反向代理后面也能正常工作（`v2.6.3` 修复）。

所以从 `v2.5.x` 升级到 `v2.6.x` 后，**之前配对过的浏览器都需要重新配对一次**：重新运行 `opencode pair`，或者直接在 Web 界面的登录页输入服务器密码。

API 客户端（脚本、CI、自定义前端）兑换配对码的写法：

```bash
# 1. 用配对码换 Token（显式带 Accept: application/json；Accept 含 text/html 才会被当成浏览器重定向）
PAIR_TOKEN=$(curl -sS -H "Accept: application/json" \
  "http://127.0.0.1:49374/auth/connect/<一次性配对码>" | jq -r '.token')

# 2. 之后把 Token 当密码用，用户名必须是 opencode
curl -sS -u "opencode:${PAIR_TOKEN}" http://127.0.0.1:49374/api/info | jq .
```

配对码 5 分钟有效且只能用一次；兑换失败返回 `401`，错误信息为 `Pairing link expired or already used`。

---

## 管理后台常驻服务：`opencode service`

平时敲 `opencode`、`opencode auth`、`opencode api` 等命令时，CLI 默认会自动连接本机的后台服务（还没跑时自动拉起；只有 `opencode run` 在后台服务未启动时会改用一次性的私有服务器，跑完不留后台进程）。

管理这个后台常驻服务，统一用 `opencode service`：

### 生命周期命令

```bash
opencode service status     # 运行中打印地址，未运行打印 stopped
opencode service start      # 启动后台服务并打印地址
opencode service restart    # 重启后台服务并打印地址
opencode service stop       # 停止后台服务
```

### 配置读写命令

```bash
opencode service get                     # 查看全部配置（自动隐藏 password 和 remote.route）
opencode service get password            # 单独读取当前后台服务密码
opencode service get env HTTPS_PROXY     # 读取单个环境变量

opencode service set hostname 0.0.0.0    # 允许局域网设备访问
opencode service set port 4096           # 固定后台服务端口
opencode service set password my-secret  # 设置固定密码
opencode service set cors https://a.example.com,https://b.example.com
opencode service set env HTTPS_PROXY http://proxy.corp:8080

opencode service unset port              # 清除自定义端口，恢复默认
opencode service unset env HTTPS_PROXY   # 移除单个环境变量
```

<AdInArticle />

### 全部可配置键说明

后台服务配置持久化在全局配置目录下的 `service.json`（可通过 `opencode debug paths config` 找到目录，权限为 `0600`），共支持 7 个键：

| 键（`key`） | 取值示例 | 说明 |
| --- | --- | --- |
| `disabled` | `true` / `false` | 设为 `true` 时禁用后台服务，所有命令改走私有服务器；同时会停掉当前后台服务 |
| `remote` | `true` / `false` | 开启或关闭 OpenTunnel 远程隧道访问 |
| `hostname` | `0.0.0.0` / `127.0.0.1` | 后台服务监听地址，默认 `127.0.0.1` |
| `port` | `1`–`65535` | 后台服务监听端口。未设置时，主通道默认在 Linux/macOS 用 `49374`（`0xc0de`），Windows 用 `28894`（`0x70de`，避开 Hyper-V/WSL 保留端口段） |
| `password` | `<字符串>` | 后台服务密码；未设置时首次启动自动随机生成并保存 |
| `cors` | 逗号分隔 Origin 列表 | 额外允许的 HTTP(S) CORS 源，不能带路径或末尾斜杠 |
| `env` | `set env <KEY> <VAL>` | 注入给后台服务的环境变量（会自动过滤 `XDG_STATE_HOME` 防止注册路径错乱） |

::: tip 💡 改完配置后什么时候生效？
修改 `remote`、`hostname`、`port`、`password`、`cors`、`env` 中任意一项，或把 `disabled` 设为 `true`，`opencode service set/unset` 都会先停掉当前运行中的后台服务；之后可以手动执行 `opencode service start` 立刻拉起，或者等下次运行 `opencode` 时自动按新配置启动。
:::

---

## 远程连接、配对与远程机器

### 1. CLI / TUI 连接远程服务器：`--server <url>`

在 `v2.6.3` 中，不再有单独的 `opencode attach` 命令，而是通过全局选项 `--server <url>` 让本地客户端直连指定服务器：

```bash
# 连接远程服务器并打开 TUI
OPENCODE_PASSWORD="your-strong-password" opencode --server http://192.168.1.100:4096

# 连接远程服务器并打开精简界面 Mini
OPENCODE_PASSWORD="your-strong-password" opencode mini --server http://192.168.1.100:4096

# 在自动化脚本里把任务发给远程服务器（复用远端已启动的 MCP 等服务）
OPENCODE_PASSWORD="your-strong-password" opencode run --server http://192.168.1.100:4096 "检查项目构建脚本"

# 查看远程服务器的会话列表或直接调 API
OPENCODE_PASSWORD="your-strong-password" opencode session list --server http://192.168.1.100:4096
OPENCODE_PASSWORD="your-strong-password" opencode api get /api/info --server http://192.168.1.100:4096
```

使用 `--server` 时要记住 5 条规则：

1. **协议省略规则**：省略 `http://` 或 `https://` 时，回环地址（`localhost`、`127.x.x.x`、`::1`）默认补 `http://`，其他主机默认补 `https://`（防止把密码明文发往远端）。连接局域网里明文 HTTP 的 `opencode serve` 时，务必显式写上 `http://`。
2. **与 `--standalone` 互斥**：`--standalone` 表示本次命令起一个私有的临时服务器，不能和 `--server` 同时传。
3. **支持范围**：只有需要连服务器的命令才支持 `--server`，包括默认 TUI、`mini`、`run`、`api`、`session`、`auth`、`mcp list/auth/logout`、`plugin list/check/update`、`models`、`stats`、`reload`、`debug agents/config/heap-dump`、`machine`。像 `serve`、`service`、`pair`、`acp`、`upgrade`、`uninstall` 不接受 `--server`。
4. **版本提示**：连上后客户端会先请求 `GET /api/info` 做健康检查；如果远端服务器与本地 CLI 版本不同，stderr 会打一条警告，但仍会继续连接。
5. **按服务器隔离界面状态**（`v2.6` 新增）：TUI 会把标签页和终端选择按 `--server` 地址分开保存，连不同服务器时互不串台。代价是从 `v2.5.x` 升级后，已有的远程会话第一次会以空白标签页打开；连本机后台服务的 TUI 不受影响。

如果连接失败，可以直接对照 CLI 给出的报错定位原因：

| 报错文案 | 真实原因 | 排查动作 |
| --- | --- | --- |
| `Server at <url> requires a password; set OPENCODE_PASSWORD` | 没设置 `OPENCODE_PASSWORD` | 在客户端导出与服务端一致的 `OPENCODE_PASSWORD` |
| `Server at <url> rejected the password` | 密码不匹配 | 核对服务端密码（后台服务用 `opencode service get password` 查看） |
| `Could not reach server at <url>: ...` | 服务未启动、监听地址不对或防火墙拦截 | 确认服务端已运行且 `--hostname` 不是仅限 `127.0.0.1` |
| `Server at <url> did not provide a compatible V2 health response` | 地址或端口指错了，连上的不是 OpenCode v2 服务 | 检查端口和反代路径配置 |

### 2. 让浏览器或 App 一键配对：`opencode pair`

如果你不想在手机、平板或其他电脑的浏览器里手动抄一长串随机密码，可以用 `opencode pair` 生成一次性配对链接（依赖本机后台服务，若后台服务已禁用需先执行 `opencode service unset disabled`）：

```bash
# 生成本地/局域网配对链接
opencode pair

# 你应该看到：
#   Open a link to connect. Links work once and expire in 5 minutes.
#
#   http://127.0.0.1:49374/auth/connect/<一次性配对码>
```

在浏览器打开这个链接后，服务端只是把你重定向到 `/#pair=<配对码>`，真正的核销由 Web 界面完成：它用 `Accept: application/json` 兑换出一个会话 Token 并保存在浏览器本地（完整流程见上文「v2.6 破坏性变更」）。Token 的签名密钥来自服务器密码，只要不改密码就一直有效。如果存在可从其他设备访问的非回环地址，终端还会额外打印二维码供 App 扫码。

`opencode pair` 支持三个选项：

| 选项 | 说明 |
| --- | --- |
| `--url <url>` | 指定配对链接里使用的外部 HTTP(S) 地址（适合前面挂了 Nginx/Caddy 反代域名时使用） |
| `--remote` | 通过 OpenTunnel 远程隧道生成公网加密配对链接，首次开启需要交互确认 |
| `-y, --yes` | 首次启用 `--remote` 时跳过确认提示（非交互终端必须传） |

注意：`--remote` 和 `--url` 不能同时使用。另外，如果你既没传 `--remote` 也没传 `--url`，且后台服务只监听在 `127.0.0.1`，终端还会贴心地打印一条 `ssh -L` 端口转发命令，提醒你如何通过 SSH 安全打开这条链接。

::: tip 💡 不想跑 `opencode pair`？把凭据放进地址栏也行
`v2.6` 的 Web 界面支持在地址里直接带凭据：`https://opencode.example.com/#token=<密码或配对Token>`（也接受 `?password=` 和 `?auth_token=`）。页面启动的第一步就是用 `history.replaceState` 把这些参数从地址栏抹掉，确认服务器接受后再保存到本地存储。
:::

::: info 🔒 企业策略限制
如果企业配置通过 `policies` 对 `experimental.server.pair` 设置了 `deny` 规则，服务器会拒绝生成配对码、拒绝远程隧道，并向外部来访或已配对设备的请求返回 `403 Forbidden`。
:::

### 3. 管理远程机器：`opencode machine`（实验性）

在 `v2.6.3` 中，除了「本地终端连远程服务器」，还内置了一套实验性的 **`opencode machine`** 能力：把另一台机器上的 `opencode-worker` 连回当前 OpenCode 服务器，让 AI 工具直接跨机器操作远端文件和进程。

`machine` 由服务端的 `machines` 特性开关控制，正式版默认关闭。开启方式是在全局 `opencode.json` 里打开开关并重启后台服务：

```jsonc
// ~/.config/opencode/opencode.json
{
  "experimental": {
    "machines": true
  }
}
```

```bash
# 重启后台服务使开关生效
opencode service restart

# 查看已添加的远程机器
opencode machine list
```

`opencode machine` 只能连接后台服务或 `--server <url>`，不支持 `--standalone`。四个子命令如下：

| 子命令 | 功能 | 常用选项 |
| --- | --- | --- |
| `opencode machine add <name>` | 注册新机器并打印一次性 join 字符串 | `--url <url>` 指定外部可达地址，`--replace` 轮换已有机器密钥 |
| `opencode machine list` | 查看所有机器及在线状态、系统架构、连接方式 | — |
| `opencode machine remove <name>` | 移除已注册的远程机器 | — |
| `opencode machine update [name]` | 远程更新机器上的 `opencode-worker` | `--all` 全部在线机器，`--to <version>`，`--force` 强制重启，`--wait` 等待重连 |

### 4. 远程专用参数：仅远程模式与只读模式

`v2.6` 给 Desktop 补了几个面向「只连远程服务器」的启动参数：

| 参数 | 作用 |
| --- | --- |
| `--server <url>` / `OPENCODE_SERVER_URL` | 启动时直连指定服务器，不再使用本机「This computer」服务器槽位 |
| `--no-local-server` / `OPENCODE_NO_LOCAL_SERVER=1` | 强制本次运行为「仅远程」：禁用本机服务器槽位，并且不改写已保存的设置 |
| `--read-only` | 只读模式：关闭发送消息、回答权限请求、停止运行、新建会话和终端输入，适合演示或围观 |

`OPENCODE_NO_LOCAL_SERVER` 接受 `1`、`true`、`yes`（不区分大小写）作为开启值。这几个参数只对 Desktop 原生版生效，在 Web 界面里没有本机服务器槽位，自然也用不上。

---

## 安全组网实践（推荐 3 种方案）

生产环境**绝对不要**把 `opencode serve --hostname 0.0.0.0` 直接暴露到公网裸端口。按团队规模和网络环境，推荐下面三种安全组网方案：

### 方案 1：SSH 端口转发（个人远程开发最推荐）

服务端完全保持默认只监听 `127.0.0.1`，不改防火墙、不暴露公网端口：

```bash
# 1. 在远程服务器上启动（默认只监听 127.0.0.1:4096）
export OPENCODE_PASSWORD="your-strong-password"
opencode serve --port 4096

# 2. 在本地笔记本建一条 SSH 加密隧道
ssh -N -L 4096:127.0.0.1:4096 user@your-server.example.com

# 3. 本地浏览器直接打开 http://127.0.0.1:4096，或本地 TUI 直连：
OPENCODE_PASSWORD="your-strong-password" opencode --server http://127.0.0.1:4096
```

所有流量全程走 SSH 加密，零公网攻击面。

### 方案 2：Tailscale / 内网 WireGuard 组网（多设备最省心）

如果你的开发机、笔记本和手机都在同一个 Tailscale 网络里，可以让 OpenCode 只绑定在 Tailscale 分配的私网 IP 上（如 `100.64.12.34`）：

```bash
# 方式 A：前台服务只绑定 Tailscale IP
export OPENCODE_PASSWORD="your-strong-password"
opencode serve --hostname 100.64.12.34 --port 4096

# 方式 B：后台常驻服务绑定 Tailscale IP
opencode service set hostname 100.64.12.34
opencode service set port 4096
opencode service set password "your-strong-password"
opencode service start
```

这样既能跨地点随时访问（手机还能用 `opencode pair` 扫码直连），又不会暴露到公网。

### 方案 3：HTTPS 反向代理（团队共享或固定域名访问）

需要用公司域名（如 `https://opencode.example.com`）访问时，让 OpenCode 继续只监听 `127.0.0.1:4096`，前面挂 Nginx 或 Caddy 负责 HTTPS 证书终结。

以 Nginx 为例，有三个必配项不能漏：**关闭代理缓冲**（否则 SSE 事件流会被卡住）、**透传 WebSocket 升级头**（供 PTY 和 MCP 使用）、**调大读取超时**：

```nginx
server {
    listen 443 ssl http2;
    server_name opencode.example.com;

    ssl_certificate     /etc/ssl/certs/opencode.pem;
    ssl_certificate_key /etc/ssl/private/opencode.key;

    location / {
        proxy_pass http://127.0.0.1:4096;
        proxy_http_version 1.1;

        # 透传主机头与客户端地址
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

        # 支持 WebSocket（PTY / Client MCP / Machine Link）
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";

        # 关键：关闭缓冲并延长超时，保证 SSE 事件流实时推送
        proxy_buffering off;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;

        # 不要给 app.js / app_bg.wasm 另加 expires 或 Cache-Control: immutable
        # 原样透传上游的 Cache-Control: no-cache 与 ETag 即可
    }
}
```

#### v2.6 新增：Web 界面的缓存规则

`v2.6` 的 Web 界面文件名不带哈希（`app.js`、`app_bg.wasm`、`boot.js`），所以服务端对每个文件都返回 `Cache-Control: no-cache` 加 `ETag`，让浏览器每次加载时用 `If-None-Match` 回源确认，内容没变就回 `304`。反向代理默认就能工作，只要别「优化」这两个响应头：

| ❌ 反代里的常见错误 | ✓ 正确做法 |
| --- | --- |
| `location ~* \.(js\|wasm)$ { expires max; add_header Cache-Control immutable; }` | 不加强制缓存规则，保留服务端的 `Cache-Control: no-cache` 与 `ETag` |
| 用 `proxy_hide_header ETag;` 或「性能优化」模板顺手删掉 `ETag` | 保留 `ETag`，否则浏览器只能整包重新下载 |
| 对 `/` 的 HTML 响应缓存几个小时 | HTML 入口同样保持 `no-cache`，升级后才能拿到新的 `app.js` |

如果强加了 `immutable`，浏览器在服务端升级后仍会一直使用旧版 `app.js`，表现为白屏或新旧文件混用。另外，`v2.6` 起空闲的持久终端 WebSocket 每 20 秒会发一帧保活消息，Nginx 默认 60 秒的读超时不会再把安静的终端踢下线；SSE 事件流则一直有每 15 秒一次的心跳。

::: tip 💡 反代前面还有一层认证？请升级到 v2.6.3
如果你的反向代理用 forward-auth Cookie 或 HTTP Basic 做前置认证，`v2.6.0` / `v2.6.1` 的 Web 界面发请求时不会带同源凭据，会一直认证失败。`v2.6.3` 已修复（Web 界面的请求统一带 `credentials: 'same-origin'`），把服务端升到 `v2.6.3` 后刷新页面即可。
:::

配置好反代后，如果通过域名给同事或手机发一次性配对链接，加上 `--url`：

```bash
opencode pair --url https://opencode.example.com
```

---

## 网络代理与企业自签名证书

### HTTP / HTTPS / WebSocket 代理

OpenCode 支持标准代理环境变量：

```bash
export HTTPS_PROXY="http://proxy.example.com:8080"
export HTTP_PROXY="http://proxy.example.com:8080"
export NO_PROXY="localhost,127.0.0.1,::1,.internal.example.com"
```

对于 WebSocket 出站连接，OpenCode 还会按优先级检查 `WSS_PROXY` / `WS_PROXY` → `HTTPS_PROXY` / `HTTP_PROXY` → `ALL_PROXY`，并遵循 `NO_PROXY`。

`v2.6.3` 有两处容易忽略的细节：

1. **回环地址自动绕过代理**：CLI 启动时会自动把 `127.0.0.1,localhost,::1` 合并写入 `NO_PROXY` 和 `no_proxy`，避免本地客户端和本机服务之间的请求被代理截走。
2. **后台服务需单独写入环境变量**：常驻后台服务不一定继承你当前终端的 `export`，尤其是在通过桌面端启动或使用 `opencode pair --remote` 时。如果公司网络要求走代理，请直接写进后台服务配置：

```bash
opencode service set env HTTPS_PROXY http://proxy.example.com:8080
opencode service set env NO_PROXY localhost,127.0.0.1,::1,.internal.example.com
opencode service restart
```

::: warning ⚠️ 不要在脚本里硬编码代理密码
如果代理需要账号密码（`http://user:pass@proxy:8080`），不要提交进代码仓库；后台服务写入 `service.json` 时，文件权限默认是 `0600`（仅当前用户可读）。
:::

### 企业自签名 CA 证书

如果公司网关或私有模型代理使用了内部 CA 签发的证书，可以配置 `NODE_EXTRA_CA_CERTS` 叠加受信任的根证书：

```bash
# 当前终端临时生效
export NODE_EXTRA_CA_CERTS=/path/to/company-ca.pem

# 同步给后台常驻服务
opencode service set env NODE_EXTRA_CA_CERTS /path/to/company-ca.pem
opencode service restart
```

---

## 检查点 ✅

- [ ] 能用 `OPENCODE_PASSWORD=... opencode serve --port 4096` 启动服务器，并用受支持的浏览器访问 `http://127.0.0.1:4096` 登录 Web 界面
- [ ] 能用 `opencode service status`、`opencode service get password`、`opencode service set` 管理后台服务
- [ ] 能用 `OPENCODE_PASSWORD=... opencode --server http://127.0.0.1:4096` 让本地终端连上指定服务器
- [ ] 知道如何用 `opencode pair` 生成 5 分钟一次性配对链接，并说出 `/#pair=<code>` 之后发生了什么
- [ ] 能用 `curl -H "Accept: application/json"` 兑换配对 Token，并用 `Authorization: Basic` 调通 `/api/info`
- [ ] 反向代理没有给 `app.js` / `app_bg.wasm` 加 `immutable`，并保留了 `ETag`
- [ ] 明确安全底线：跨公网一定走 SSH 隧道、Tailscale 或 HTTPS 反代

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 执行 `opencode web`、`opencode attach` 或 `--mdns` 报错 | 这些是已移除的 `v1` 写法 | 改用 `opencode serve` 和 `opencode --server <url>` |
| 设了 `OPENCODE_SERVER_USERNAME` 仍然认证失败 | 该变量已移除 | 用户名固定用 `opencode`，密码设 `OPENCODE_PASSWORD` |
| `opencode --server 192.168.1.100:4096` 报 TLS/连接错 | 非回环地址省略协议时默认补 `https://` | 连明文 HTTP 服务时显式写 `http://192.168.1.100:4096` |
| 改了 `opencode.json` 里的 `server` 字段不生效 | 顶层 `server` 配置块已移除 | 前台用 `opencode serve` 选项，后台用 `opencode service set` |
| 浏览器访问反代后的界面，回复卡住不出流 | 反代开启了响应缓冲或超时太短 | Nginx 关闭 `proxy_buffering off;` 并增大 `proxy_read_timeout` |
| Web 界面停在「Update your browser to use OpenCode」 | 浏览器版本过旧（或停留在依赖 JSPI 的 `v2.6.0`～`v2.6.3`） | 升级服务端到 `v2.6.4+` 并使用 Chrome / Edge 114+、Firefox 112+ 或 Safari / iOS 17.4+ |
| 升级 `v2.6` 后，之前配对的手机或浏览器回到登录页 | `opencode_session` Cookie 已停止接受，需要重新配对 | 重新运行 `opencode pair`，或在登录页输入服务器密码 |
| 自己写的脚本带着旧 Cookie 调 API 返回 `401` | 服务端只认 `Authorization: Basic` 或 `?auth_token=`，且用户名必须是 `opencode` | 改用 `-u "opencode:<密码或配对Token>"` |
| 脚本请求配对链接却被 `302` 到 `/#pair=...`，拿不到 Token | 请求的 `Accept` 头里带了 `text/html`，被当成浏览器 | 改用 `-H "Accept: application/json"` 再请求 |
| Web 界面升级后白屏，或新旧界面混杂 | 反代给 `app.js` / `app_bg.wasm` 强加了 `immutable` 缓存，或删掉了 `ETag` | 去掉强制缓存规则，保留服务端的 `Cache-Control: no-cache` 与 `ETag` |
| 挂在带 forward-auth / SSO 的反代后，Web 界面认证失败或会话过期卡住 | `v2.6.0`～`v2.6.1` 不带同源凭据；`v2.6.3` 及更早版本在反代会话中途过期时易卡在连接页 | 升级到 `v2.6.4+`（带 `credentials: 'same-origin'`，且会话过期时提示 **Sign in / Reload** 而不丢已保存凭据） |
| 停在 `v2.6.0` 时 Web 界面版本显示 `0.0.1` / `dev`、「添加项目」失效 | `v2.6.0` 的已知回归 | 升级到 `v2.6.1` 及以上 |
| Nix flake 安装的 CLI 打开 Web 界面是 404 | Nix flake 的 `opencode` 包暂时以 `--skip-web-ui` 构建，只保留 API | 改用 npm、Homebrew、AUR 或安装脚本的标准构建 |
| 换了密码后手机/浏览器掉线 | 配对 Token 用服务器密码签名，改密会吊销全部旧会话 | 重新登录或运行 `opencode pair` 重新配对 |
| 连远程 `--server` 后，TUI 原来的标签页不见了 | `v2.6` 起标签页和终端选择按服务器地址分开保存 | 重新打开需要的标签页即可；本机后台服务的标签页不受影响 |
| 后台服务连不上外网或 `pair --remote` 超时 | 后台服务没拿到代理环境变量 | 用 `opencode service set env HTTPS_PROXY <url>` 写入并重启 |
| 浏览器跨域调 API 报 CORS 错误 | 来源不在内置白名单里 | 启动时加 `--cors <origin>` 或执行 `opencode service set cors <origins>` |

---

## 本课小结

你学会了：

1. **`opencode serve`**：前台启动服务器，同端口同时提供 `/api/*` 和内置 Web 界面，端口默认从 `4096` 顺延
2. **`v2.6` Web 界面**：Rust（Rune）编译成 WebAssembly，`v2.6.4+` 改用标准异步 Wasm 兼容 Safari/iOS 17.4+、Firefox 112+、Chrome/Edge 114+；移动端终端有触控栏；Office 与内联 PDF 预览暂仅 Desktop 支持
3. **强制鉴权与无 Cookie 配对**：用户名固定 `opencode`，主变量 `OPENCODE_PASSWORD`（兼容 `OPENCODE_SERVER_PASSWORD`）；`GET /auth/connect/:code` 对浏览器只重定向到 `/#pair=<code>`，由 Web 界面用 `Accept: application/json` 兑换 Token 并以 Basic Auth 携带
4. **`opencode service`**：管理常驻后台服务（`start`/`stop`/`restart`/`status`/`get`/`set`/`unset`），持久化配置在 `service.json`
5. **远程连接与隔离**：CLI 统一用 `--server <url>`，TUI 按服务器地址隔离标签页；Desktop 支持 `--no-local-server` 与 `--read-only`；浏览器/App 用 `opencode pair`，跨机器工作流可开启实验性 `opencode machine`
6. **安全组网与代理**：通过 SSH 隧道、Tailscale 或 HTTPS 反代安全暴露服务，反代保留 `Cache-Control: no-cache` 与 `ETag`，并用 `service set env` 同步代理和自签名证书

---

## 相关资源

- [5.9b HTTP API 参考](/5-advanced/09b-remote-api) - 完整 `/api/*` 端点、认证、SSE 事件流与 `opencode api`
- [5.10c SDK V2](/5-advanced/10c-sdk-v2) - 用 `@opencode/client` 与 `@opencode/sdk` 编程接入
- [5.24 CLI 自动化](/5-advanced/24-cli-automation) - 在脚本与 CI/CD 中自动化运行 OpenCode
- [CLI 命令参考](/appendix/cli) - 全部命令行参数与环境变量速查

---

## 下一课预告

> 下一课我们学习 **[5.9b HTTP API 参考](/5-advanced/09b-remote-api)**。
>
> 你会学到：
> - 无 Cookie 配对 Token 的兑换方式，以及工作目录（`location[directory]` / `x-opencode-directory`）的精确传递
> - 会话、消息、权限、文件、Agent/Model/Skill/MCP、SSE 事件流与插件 RPC 核心接口
> - `v2.6` 新增的终端 WebSocket 保活、语音合成与转写端点
> - 用 `opencode api` 免拼鉴权头直接调试服务端接口

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.6.3`（commit `af61279cc079a90a911258eea4d20790a4ad2ac7`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 全局 `--server`/`--standalone` 与 `service`/`machine`/`pair`/`serve` 命令定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/commands.ts#L15-L47) | 15-47, 522-650 |
| 命令分派表（无 `web`、`attach`）与回环地址并入 `NO_PROXY` | [`packages/cli/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/index.ts#L54-L116) | 54-116, 22-33 |
| `serve` 模式分派与 `--service`/`--stdio` 互斥 | [`packages/cli/src/commands/handlers/serve.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/serve.ts#L6-L17) | 6-17 |
| `serve` 默认地址、端口、随机密码与启动打印 | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/server-process.ts#L69-L111) | 69-111, 227-229 |
| 同端口托管内置 Web 界面、API 路径分流与静态资源清单 | [`packages/cli/src/services/web-ui.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/web-ui.ts#L7-L126) | 7-126 |
| Web 资源的 `Cache-Control: no-cache` + `ETag` 与 `304` 协商 | [`packages/cli/src/services/web-ui.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/web-ui.ts#L64-L84) | 64-84 |
| 内嵌 Web 资源归档、`OPENCODE_WEB_DIR` 与 `--skip-web-ui` 空归档 | [`packages/cli/src/app-assets.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/app-assets.ts#L12-L34) | 12-34 |
| 端口从 4096 顺延与强制鉴权分发 | [`packages/server/src/process.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/process.ts#L180-L252) | 180-252 |
| 固定用户名 `opencode`、严格校验用户名、会话签发与校验 | [`packages/server/src/auth.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/auth.ts#L20-L65) | 20-23, 44-65 |
| 无 Cookie 鉴权：只解析 `auth_token` 与 `Authorization: Basic`，非浏览器才下发挑战头 | [`packages/server/src/middleware/authorization.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/middleware/authorization.ts#L56-L147) | 56-83, 96-147 |
| `GET /auth/connect/:code`：浏览器 `302` 到 `/#pair=<code>`，API 客户端返回 `{ token }` | [`packages/server/src/handlers/server.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/handlers/server.ts#L38-L58) | 38-58 |
| Web 界面从地址栏取走 `pair` / `token` / `password` 并抹除 | [`packages/desktop/apps/web/boot.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/web/boot.js#L96-L133) | 96-133；[`80`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/web/boot.js#L80-L80) |
| Web 界面用 `Accept: application/json` 兑换配对码 | [`packages/desktop/apps/web/boot.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/web/boot.js#L558-L593) | 558-593 |
| Web 界面显式保存 Token 与 JSPI 检测 | [`packages/desktop/apps/web/boot.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/web/boot.js#L424-L465) | 424-465；[`187`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/web/boot.js#L187-L187)；[`1370-1374`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/web/boot.js#L1370-L1374)；[`1414-1438`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/web/boot.js#L1414-L1438) |
| 浏览器版本不足的提示文案 | [`packages/desktop/crates/opencode-i18n/locales/rune/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/rune/en.json#L626-L626) | 626 |
| Rune Web 的 `wasm32` 入口与 `jspi` 特性 | [`packages/desktop/apps/web/Cargo.toml`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/web/Cargo.toml#L22-L38) | 22-38 |
| 移动端终端触控栏（`Esc` / `Tab` / `Ctrl` / 方向键） | [`packages/desktop/features/terminal-surface/src/touch_keys.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/terminal-surface/src/touch_keys.rs#L1-L42) | 1-42；[`narrow.rs:85-88`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/terminal-surface/src/narrow.rs#L85-L88) |
| Web 端内联 PDF 预览为空实现 | [`packages/desktop/apps/desktop/src/surfaces/files/pdf/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/files/pdf/mod.rs#L108-L120) | 108-120 |
| Web 请求默认携带同源凭据（`v2.6.3` 修复） | [`packages/desktop/crates/ureq-web/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/ureq-web/src/lib.rs#L640-L652) | 1-7, 640-652 |
| `OPENCODE_PASSWORD` 与 `OPENCODE_SERVER_PASSWORD` 回退 | [`packages/cli/src/env.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/env.ts#L7-L13) | 7-13 |
| 默认允许的 CORS 白名单与额外源校验 | [`packages/server/src/cors.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/cors.ts#L11-L26) | 11-26 |
| 后台服务配置 Schema、默认端口与 `get`/`set`/`unset` 实现 | [`packages/cli/src/services/service-config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/service-config.ts#L16-L77) | 16-77, 266-413 |
| `--server` 协议省略推断规则 | [`packages/cli/src/services/service-urls.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/service-urls.ts#L11-L22) | 11-22 |
| `--server` 连接解析、版本警告与 4 类报错文案 | [`packages/cli/src/services/server-connection.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/server-connection.ts#L27-L66) | 27-66, 101-116 |
| TUI 按远程 `--server` 地址隔离存储键 | [`packages/cli/src/services/service-config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/service-config.ts#L56-L67) | 56-67；[`default.ts:119-124`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/default.ts#L119-L124) |
| 标签页与终端选择按服务器分文件保存 | [`packages/tui/src/context/storage.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/context/storage.tsx#L50-L61) | 50-61；[`session-tabs.tsx:75-82`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/context/session-tabs.tsx#L75-L82)；[`session-terminals.tsx:27-31`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/context/session-terminals.tsx#L27-L31) |
| `pair` 配对链接、二维码、SSH 转发提示与 `--remote` 确认 | [`packages/cli/src/commands/handlers/pair.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/pair.ts#L13-L120) | 13-120, 122-156 |
| 配对码 5 分钟过期且一次性核销 | [`packages/server/src/pairing.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/pairing.ts#L7-L31) | 7-31 |
| OpenTunnel 远程隧道管理 | [`packages/cli/src/services/remote-tunnel.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/remote-tunnel.ts#L15-L66) | 15-66 |
| 企业策略拒绝远程访问与配对 | [`packages/server/src/remote-access.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/remote-access.ts#L19-L47) | 19-47 |
| Desktop `--server` / `OPENCODE_SERVER_URL`、`--no-local-server` 与 `OPENCODE_NO_LOCAL_SERVER` | [`packages/desktop/apps/desktop/src/workspace/servers/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/servers/mod.rs#L29-L117) | 29-47, 79-117 |
| Desktop `--read-only` 关闭发送与写操作 | [`packages/desktop/apps/desktop/src/app.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/app.rs#L492-L494) | 492-494 |
| `machine` 客户端限制（拒绝 `--standalone`）与开关提示 | [`packages/cli/src/commands/handlers/machine/common.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/machine/common.ts#L24-L37) | 24-37, 113-116 |
| 服务端 `machines` 特性开关求值 | [`packages/server/src/handlers/machine.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/handlers/machine.ts#L89-L96) | 89-96 |
| 持久终端 WebSocket 每 20 秒保活帧 | [`packages/server/src/handlers/persistent-pty.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/handlers/persistent-pty.ts#L310-L333) | 310-333；[`pty-socket.ts:7-27`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/handlers/pty-socket.ts#L7-L27) |
| WebSocket 代理环境变量解析 | [`packages/core/src/effect/websocket-constructor/options.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/effect/websocket-constructor/options.ts#L22-L33) | 22-33 |
| `opencode.json` 顶层配置 Schema（确认已移除 `server` 块） | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L27-L126) | 27-126 |
| 官方变更说明：浏览器要求、无 Cookie 配对、反代缓存、Web 预览限制与 Nix 包 | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L146-L153) | 146-153, 45, 83-87 |

**关键常量与函数**：
- `ServerAuth.SESSION_COOKIE_SECONDS = 400 * 24 * 60 * 60`：配对会话 Token 时间戳所用的 400 天常量（名字沿用 Cookie 时代；Token 只要不改服务器密码就一直有效）
- `ServerPairing.TTL = Duration.minutes(5)`：一次性配对码有效期（5 分钟）
- `ServiceConfig.defaultPort()`：后台服务默认端口（Linux/macOS 主通道 `0xc0de` = `49374`，Windows 主通道 `0x70de` = `28894`）
- `inferServerURL()`：省略协议时回环补 `http://`，远程主机补 `https://`
- `ServiceConfig.storageKey()`：显式 `--server` 连接非本机注册服务时，按地址生成 SHA-256 存储键，让 TUI 状态按服务器隔离
- `WebUi.handler()`：把 `/api`、`/auth`、`/openapi.json` 之外的请求交给内置 Web 界面，文件名不带哈希，所以每个响应都带 `Cache-Control: no-cache` 与 `ETag`
- `ServerAuth.authorized()`：用户名必须等于 `config.username`（即 `opencode`），密码位接受服务器密码或配对 Token

</details>
