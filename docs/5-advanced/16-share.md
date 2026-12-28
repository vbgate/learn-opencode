---
title: "OpenCode 会话导出与团队分享：/export 与 session import 指南"
subtitle: "v2.5.1 分享变更说明与团队协作替代方案"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.16"
duration: "15 分钟"
practice: "15 分钟"
level: "进阶"
description: "OpenCode v2 移除 /share 与 opncd.ai 公开链接后如何分享对话？详解 /export、opencode session export/import 与 serve/pair 团队协作方案。"
tags:
  - "会话分享"
  - "会话导出"
  - "团队协作"
  - "迁移"
prerequisite:
  - "2.2 管理对话"
  - "5.1a 配置基础"
---

# 5.16 会话分享与导出

> 💡 **一句话总结**：OpenCode `v2.5.1` 已移除 `/share` 公开链接分享；团队协作改用「`/export` 导出阅读」「`opencode session export/import` 完整交接」与「`opencode serve` + `opencode pair` 实时接入」三种方案。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/share-notes.mini.webp" 
     alt="5.16 会话分享学霸笔记" 
     data-zoom-src="/images/5-advanced/share-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 弄清楚 OpenCode `v2.5.1` 中 `/share`、`opncd.ai` 链接和 `opencode.json` 分享字段的真实状态
- 用 TUI `/export` 或 Desktop `/export` 导出 Markdown 文档或 JSON 会话档案
- 用 `opencode session export` / `import` 把整段会话交给同事复现和续聊，并正确使用 `--sanitize` 脱敏
- 用 `opencode serve` 和 `opencode pair` 实现局域网或远程设备实时接入同一套会话

---

## v1 → v2.5.1 现状说明与迁移对照

如果你是从 OpenCode v1 升级过来的，或者看过旧教程里的 `/share` 指南，先记住三个核对自 `v2.5.1` 源码的事实：

1. **公开链接分享已移除**：TUI 不再提供 `/share` 与 `/unshare` 命令，旧的 `opncd.ai/s/<share-id>` 公开页面服务已下线，CLI 的 `opencode run --share` 也一并移除。`cli.json` 里的 `session.share`、`session.unshare` 键名仅作配置兼容保留，默认值均为 `"none"`，描述标注为 `Deprecated: session sharing was removed`。
2. **`opencode.json` 中的 `share` / `enterprise.url` 运行时不生效**：`v2.5.1` 的配置 Schema 与归一化器仍然接受 `share`（`"manual"` / `"auto"` / `"disabled"`）、`enterprise.url` 以及更早的 `autoshare` 字段，目的是让老项目的配置文件升级后不会报校验错；但服务端与客户端运行期已经没有任何逻辑读取这两个字段。
3. **对话默认只留在本地 SQLite**：所有会话记录保存在 `~/.local/share/opencode/opencode.db`（可用 `opencode debug paths db` 确认），不会自动上传到外部公开页。数据库 `session` 表里保留的 `share_url` 列仅用于 v1 数据自动迁移兼容。

::: info 🔄 v1 → v2.5.1 分享能力迁移对照
| v1 做法 | v2.5.1 现状 | v2.5.1 推荐替代方案 |
| --- | --- | --- |
| TUI `/share` 生成 `opncd.ai/s/<id>` 链接 | 已移除 | 用 `/export` 导出 Markdown 发文档，或导出 JSON 给同事导入 |
| TUI `/unshare` 取消公开分享 | 已移除 | 无需操作，本地会话不会生成公开链接 |
| `opencode export` / `opencode import` | 已并入 `session` 子命令 | `opencode session export [id]` / `opencode session import <file>` |
| `opencode run --share` | 已移除 | 执行后用 `opencode session export <id>` 归档 JSON |
| `opencode.json` 的 `share`、`enterprise.url`、`autoshare` | 仅保留 Schema 兼容解析，运行时无效果 | 改用本地导出文件传递，或 `opencode serve` + `opencode pair` 实时接入 |
| `cli.json` 的 `session.share` / `session.unshare` | 已废弃（默认 `"none"`） | 改用 `session.export`（默认 `<leader>x`）、`session.copy`、`session.copy.id` |
:::

---

## 三种协作方案怎么选

去掉中心化公开链接后，团队协作和对话沉淀反而更可控。按你的实际目的挑一种就行：

| 你想做什么 | 推荐方案 | 优点 | 适合场景 |
| --- | --- | --- | --- |
| 发给同事阅读、贴进 PR / 文档 / 飞书 | **方案一：TUI `/export`（Markdown）** | 可选保留或隐藏思考过程与工具调用，支持一键复制到剪贴板 | 代码审查记录、排障复盘、知识库归档 |
| 让同事完整恢复上下文并接着聊 / Fork | **方案二：CLI `session export` + `import`（JSON）** | 完整还原所有已结算消息、统计信息，支持本地文件或内网 URL 导入 | 跨机器迁移、交接复杂排查现场、给官方提脱敏 Issue |
| 手机/平板访问，或团队连同一台开发机 | **方案三：`opencode serve` + `opencode pair`** | 浏览器或远程 TUI 实时共享同一批会话，一次性配对码 5 分钟过期 | 远程开发机协同、跨设备实时查看任务进度 |

---

## 方案一：TUI 与 Desktop 一键导出（`/export`）

### 在 TUI 中导出 Markdown 或 JSON

在任意活跃会话中，输入 `/export` 回车，或者按默认快捷键 <kbd>Ctrl</kbd>+<kbd>X</kbd> → 松开 → <kbd>X</kbd>（对应 `cli.json` 中的 `session.export`）。

你会看到 `Export session` 选项弹窗：

| 选项 | 可选值 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `Format` | `markdown` / `json` | `markdown` | 导出为可读 Markdown，或可重新导入的 JSON |
| `Location` | `project` / `temp` | `project` | 保存到当前工作目录，或系统临时目录（`tmpdir()`） |
| `Thinking`（仅 `markdown`） | `include` / `exclude` | `include` | 是否包含 AI 的推理思考块（输出为 `_Thinking:_`） |
| `Tools`（仅 `markdown`） | `include` / `exclude` | `include` | 是否包含工具调用名称、JSON 参数与输出 |
| `Sanitize`（仅 `json`） | `on` / `off` | `off` | 开启后对 JSON 做全量内容脱敏（见下文注意事项） |

操作按键：

- <kbd>↑</kbd> / <kbd>↓</kbd> 移动选中行
- <kbd>←</kbd> / <kbd>→</kbd> 或 <kbd>Space</kbd> 切换当前行的值
- <kbd>Enter</kbd> 保存为文件：路径为 `session-<随机 UUID>.md` 或 `session-<随机 UUID>.json`，随后弹出 `Session exported` 提示框，按 <kbd>c</kbd> 可直接复制保存路径
- <kbd>c</kbd> 不落盘，直接把导出内容复制到系统剪贴板

**导出后的 Markdown 结构示意**：

````markdown
# 修复登录回调超时

**Session ID:** ses_7Kd2Qx...
**Created:** 2026/12/13 14:10:05
**Updated:** 2026/12/13 14:32:18

---

## User

帮我排查一下 OAuth 回调偶发超时的问题

---

## Assistant

_Thinking:_

先检查回调路由里的超时设置...

**Tool: read**

**Input:**
```json
{
  "filePath": "src/auth/callback.ts"
}
```

（工具返回内容）

找到原因了，第 42 行缺少请求超时上限...
````

### TUI 里的三个快捷复制动作

如果只是想顺手复制一段内容发给同事，不用走完整导出弹窗：

- **复制最后一条回复**：输入 `/copy`，或按 <kbd>Ctrl</kbd>+<kbd>X</kbd> → 松开 → <kbd>Y</kbd>（`messages.copy`），直接复制最近一条助手文本回复。
- **复制整段 Markdown 抄本**：按 <kbd>Ctrl</kbd>+<kbd>P</kbd> 打开命令面板，运行 **Copy session transcript**（`session.copy`，默认未绑定快捷键，可在 `cli.json` 自行绑定）。
- **复制当前会话 ID**：命令面板运行 **Copy session ID**（`session.copy.id`），方便直接粘贴给 CLI 命令使用。

### 在 OpenCode Desktop / Web 中导出

如果你用的是桌面端或 Web 界面（详见 [2.7 OpenCode Desktop 与内置浏览器](/2-daily/07-desktop-app)），从 `v2.6.7` 起可以直接导出 **Markdown** 或 **JSON**：

- 通过会话菜单中的 **Export → Markdown**，或在命令面板运行 **Export session as Markdown**，导出完整可读对话记录。
- 通过 **Export → JSON**，或在会话输入框输入 `/export`（`/export` 保持导出 JSON），把当前会话保存为标准 JSON 文件（默认文件名为 `<会话标题>.json`），与 CLI 的 `opencode session import` 完全互通。

---

<AdInArticle />

## 方案二：CLI 导出与导入（完整复现会话给同事）

需要把整段排障现场交给同事接力、或者从公司电脑搬到家里电脑继续聊时，用 `opencode session export` 和 `opencode session import` 最省事。更多会话日常管理细节可配合 [2.2 管理对话](/2-daily/02-sessions) 阅读。

### 第 1 步：找到会话 ID

```bash
# 列出当前项目最近 10 个顶层会话（三列以制表符分隔：ID、标题、更新时间，无表头）
opencode session list -n 10

# 输出示意：
# ses_7Kd2Qx9mP1  修复登录回调超时  2026/12/13 14:32:18
# ses_9Qm4Zt2kL8  重构订单状态机    2026/12/12 18:05:41
```

也可以加 `--format json` 方便脚本解析。

### 第 2 步：导出会话 JSON

```bash
# 指定会话 ID 导出为 JSON 文件（适合发给同事完整恢复并接着聊）
opencode session export ses_7Kd2Qx9mP1 > review-session.json

# 在交互式终端下可以省略 ID，会弹出搜索列表让你选
opencode session export > review-session.json

# 脱敏导出（仅用于提 Bug Issue / 结构排错，见下文说明）
opencode session export ses_7Kd2Qx9mP1 --sanitize > bug-report.json
```

> 在非交互环境（如 CI 脚本、管道）运行 `opencode session export` 时必须显式传入会话 ID，否则会报错提示 `Pass a session ID when running without an interactive terminal`。

### 第 3 步：同事导入并恢复会话

把 `review-session.json` 通过内网文件传输、Git 临时附件或内部链接发给同事，对方执行：

```bash
# 从本地 JSON 文件导入到当前项目目录
opencode session import review-session.json

# 导入到指定的项目目录
opencode session import review-session.json --directory ~/projects/myapp

# 也可以直接传一个可访问的 JSON 文件 URL
opencode session import https://intranet.example.com/sessions/review-session.json
```

**你应该看到**：

```text
Imported session: ses_7Kd2Qx9mP1
```

导入完成后，同事可以直接启动 TUI 切入这条会话，或者通过 `/sessions` 找到它，甚至用 `/fork` 从某条消息分叉出自己的实验分支：

```bash
# 直接打开刚导入的会话
opencode -s ses_7Kd2Qx9mP1
```

### 导入导出的关键机制

- **重复导入幂等保护**：如果目标机器已经存在同一个会话 ID，服务端返回 HTTP `409`，CLI 会打印 `Session already exists` 并正常返回；如果消息 ID 冲突，也不会写入残缺会话。
- **兼容早期版本导出**：导入接口明确兼容早期版本导出的 JSON 档案，老备份仍可直接导入。
- **父子会话导入顺序**：如果导出的是一条带 `parentID` 的子会话，导入前必须先导入父会话，否则会提示找不到父会话。
- **只导出已结算消息**：导出时会自动过滤掉正在流式生成中的助手消息，以及尚未结束的 Shell / Compaction 任务，确保导出的 JSON 结构完整。
- **支持脚本调用 HTTP API**：底层对应实验性接口 `GET /api/experimental/session/:sessionID/export?sanitize=true|false` 和 `POST /api/experimental/session/import`，可用 `opencode api` 或 SDK 接入团队归档流程。

::: warning ⚠️ 看清 `--sanitize` / `Sanitize: on` 的真实行为
`--sanitize` 并不是「只替换 API Key、保留聊天文字」。按 `v2.5.1` 源码（`packages/core/src/session/transfer.ts`），开启 `sanitize` 会执行**全量内容脱敏**：

- 会话标题、工作目录路径、用户消息正文、AI 文本与思考内容、Shell 命令与输出、工具调用入参与返回文本、压缩摘要、元数据都会被替换成 `[redacted:<类型>:<id>]` 占位符
- 内联附件的 `data` 字段会被清空为空字符串
- 保留的是会话 ID、时间戳、消息类型、模型/Agent ID、Token 与费用统计以及工具调用骨架

**选型口诀**：
- **同事交接 / 需要看清上下文并续聊** → 用普通 JSON（不加 `--sanitize`）或 Markdown，发之前先自查有没有密钥、Token 或敏感数据。
- **向官方提 Bug Issue / 反馈渲染或解析故障** → 加 `--sanitize`，彻底避免泄露私有代码与对话正文。
:::

---

## 方案三：实时协作与跨设备访问（`opencode serve` 与 `opencode pair`）

如果你不想反复导文件，而是想在浏览器、手机、平板，或者团队共用的远程开发机上实时查看和继续同一批会话，可以用 OpenCode `v2.5.1` 的服务器与配对能力。完整网络与服务配置可继续看 [5.9a 远程基础](/5-advanced/09a-remote-basics) 和 [CLI 命令参考](/appendix/cli)。

### 方式 A：启动 `opencode serve` 让同事或另一台设备连入

在 `v2.5.1` 中，`opencode serve` **同时提供 HTTP API 和 Web 界面**（旧版 `opencode web` 已合并）：

```bash
# 设置强密码并允许局域网/内网访问（端口默认 4096，被占用会自动顺延）
export OPENCODE_PASSWORD="replace-with-strong-password"
opencode serve --hostname 0.0.0.0 --port 4096
```

启动后终端输出：

```text
server listening on http://0.0.0.0:4096
```

如果没设置 `OPENCODE_PASSWORD`，每次启动会随机生成一个密码并打印 `server password <随机密码>`；用户名固定为 `opencode`（旧版 `OPENCODE_SERVER_USERNAME` 已移除）。

如果你更习惯使用常驻后台服务（TUI 默认连接的那个），也可以直接改后台服务配置：

```bash
# 让后台服务监听所有网卡（修改后会自动停止服务，下次启动生效）
opencode service set hostname 0.0.0.0

# 查看后台服务自动生成的密码
opencode service get password

# 重新拉起后台服务并打印地址
opencode service start
```

团队成员或其他设备有两种连入方式：

```bash
# 方式 1：浏览器直接打开 http://<服务器IP>:4096（使用用户名 opencode + 密码登录）

# 方式 2：用本机终端 TUI 远程连接（替代旧版 opencode attach）
OPENCODE_PASSWORD="replace-with-strong-password" opencode --server http://<服务器IP>:4096
```

### 方式 B：用 `opencode pair` 生成一次性配对链接

不想手动抄 IP 和密码时，直接生成一次性配对链接或二维码。可以在命令行运行 `opencode pair`，也可以在 TUI 输入 `/pair`（别名 `/web`）：

```bash
# 为当前后台服务打印一次性配对链接（局域网可达地址会同时打印终端二维码）
opencode pair

# 如需指定外部反代或域名地址
opencode pair --url https://opencode.internal.example.com

# 如需通过加密远程隧道跨公网接入（会暴露服务到公网，首次开启需确认；非交互终端加 --yes）
opencode pair --remote
```

**配对安全机制**：

- 配对链接格式为 `<server-url>/auth/connect/<code>`
- 每个配对码**只能消费一次**，且 **5 分钟（300 秒）后自动过期**
- 如果后台服务仅监听在回环地址（`127.0.0.1` / `localhost` / `[::1]`），`opencode pair` 不会强行暴露端口，而是附带一条 `ssh -L <port>:127.0.0.1:<port> <host>` 的 SSH 端口转发提示，推荐在跨机访问时优先走 SSH 隧道或内网 VPN

---

## 隐私与安全建议

1. **普通导出前先检查敏感内容**：不带 `--sanitize` 的 JSON 和 Markdown 会完整保存提示词、AI 回复以及工具读取出的文件内容（例如 `.env`、配置文件里的 Token、内网域名）。对外发送前请先快速搜索检查。
2. **公开排错优先 `--sanitize`**：提交到 GitHub Issue 或公开社群时，优先使用 `opencode session export <id> --sanitize`，只保留结构不泄露正文。
3. **远程接入守住两道门**：把 `hostname` 改为 `0.0.0.0` 或开启 `opencode pair --remote` 时，务必使用高强度 `OPENCODE_PASSWORD`（不要截图泄露终端密码），内网协作优先选 SSH 端口转发或私有组网（如 Tailscale）。
4. **企业合规说明**：`v2.5.1` 默认没有任何公开托管分享页面，所有会话与凭证均存在本地 SQLite 数据库中。旧项目 `opencode.json` 里如果还写着 `"share": "disabled"` 或 `"enterprise": { "url": "..." }`，无需担心升级报错，但它们已不再控制分享行为；企业统一认证与策略管控请参考 [5.11 企业版功能](/5-advanced/11-enterprise) 和 [5.11a 企业认证集成](/5-advanced/11a-enterprise-auth)。

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| TUI 里找不到 `/share` 和 `/unshare` | `v2.5.1` 已移除公开链接分享功能 | 用 `/export` 导出 Markdown / JSON，或用 `opencode session export/import` 交给同事 |
| 在 `opencode.json` 写了 `"share": "auto"` 没生成链接 | `share` 与 `enterprise.url` 仅保留 Schema 兼容，运行时不生效 | 改用本地导出文件传递或 `opencode serve` + `opencode pair` |
| 用 `opencode session import` 导入旧 `opncd.ai` 链接失败 | 旧公开分享服务已下线，接口只接受导出的会话 JSON | 让对方用 `opencode session export` 导出 JSON 后再导入 |
| 加了 `--sanitize` 发给同事后，对方全是 `[redacted:...]` | `sanitize` 会把标题、正文、路径、工具输出全部脱敏占位 | 同事接力请用不带 `--sanitize` 的普通导出；`--sanitize` 专用于提交脱敏 Bug 报告 |
| 导入时提示 `Session already exists` | 本地数据库已有相同会话 ID | 不是报错，直接用 `/sessions` 或 `opencode -s <id>` 打开已有会话 |
| 运行 `opencode export` 提示命令不存在 | v2 已将其并入 `session` 子命令 | 改用 `opencode session export` 和 `opencode session import` |
| 运行 `opencode pair` 提示需要后台服务 | `opencode service` 被设成了 `disabled` | 先执行 `opencode service unset disabled`，再运行 `opencode pair` |

---

## 本课小结

1. **看清现状**：`v2.5.1` 已移除 `/share`、`/unshare` 与 `opncd.ai` 公开链接；`opencode.json` 的 `share` / `enterprise.url` 仅作 Schema 兼容保留、运行时不生效。
2. **阅读与文档沉淀**：用 TUI `/export`（快捷键 `<leader>x`）导出 Markdown，或用 `/copy`、命令面板 `Copy session transcript` 快速复制。
3. **完整交接与备份**：用 `opencode session export` + `opencode session import`（或 Desktop `/export`）跨机器完整复现会话；公开提 Issue 才开 `--sanitize`。
4. **实时多端协作**：用 `opencode serve` 托管 API 与 Web 界面，配合 `opencode --server <url>` 与 5 分钟一次性有效的 `opencode pair` / `/pair` 安全接入。

---

## 相关课程

- [2.2 管理对话](/2-daily/02-sessions) - 新建、切换、重命名、撤销、Fork 与日常导入导出实战
- [2.7 OpenCode Desktop 与内置浏览器](/2-daily/07-desktop-app) - 桌面端共享同一后台服务与 `/export` 导出
- [5.9a 远程基础](/5-advanced/09a-remote-basics) - 远程服务器部署、端口转发与网络配置
- [5.11 企业版功能](/5-advanced/11-enterprise) - 团队与企业环境的数据安全与部署说明
- [CLI 命令参考](/appendix/cli) - `opencode session`、`serve`、`pair`、`service` 完整参数
- [斜杠命令速查表](/appendix/commands) - `v2.5.1` 全部真实内置斜杠命令与 v1 变更对照

---

## 下一课预告

> 下一课我们学习 **[5.17 内置工具](/5-advanced/17-tools)**，系统了解 OpenCode 内置的文件读写、搜索、Shell、子 Agent 等核心工具的工作机制与权限边界。

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `opencode.json` 中 `share` 与 `enterprise.url` 仅保留 Schema 定义 | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L43-L52) | 43-52 |
| `autoshare`、`share`、`enterprise` 归一化兼容解析（运行时无读取方） | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L80-L100) / [`#L228-L249`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L228-L249) | 80-100, 228-249 |
| TUI `session.share` / `session.unshare` 快捷键废弃声明 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L127-L129) | 127-129 |
| 旧版 `session_share` / `session_unshare` 键名迁移兼容 | [`packages/tui/src/config/v1/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/v1/keybind.ts#L101-L102) / [`#L303-L304`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/v1/keybind.ts#L303-L304) | 101-102, 303-304 |
| TUI `/export`、`session.copy`、`session.copy.id` 与 `/copy` 实现 | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1464-L1580) | 1464-1580 |
| TUI Markdown 导出格式生成器 `formatSessionTranscript()` | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L3981-L4011) | 3981-4011 |
| TUI 导出选项弹窗（Format / Location / Thinking / Tools / Sanitize） | [`packages/tui/src/ui/dialog-export-options.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/ui/dialog-export-options.tsx#L39-L137) | 39-137 |
| TUI 导出结果弹窗与按 `c` 复制路径 | [`packages/tui/src/ui/dialog-export-result.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/ui/dialog-export-result.tsx#L9-L79) | 9-79 |
| Desktop / Web `/export` 命令与 JSON 下载保存实现 | [`packages/app/src/session/commands/use-session-commands.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/commands/use-session-commands.tsx#L592-L601) / [`packages/app/src/session/commands/export.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/session/commands/export.ts#L52-L89) | 592-601, 52-89 |
| 服务端会话导出、导入、幂等冲突校验与全量 `sanitize()` 脱敏 | [`packages/core/src/session/transfer.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/transfer.ts#L67-L115) / [`#L223-L392`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/transfer.ts#L223-L392) | 67-115, 223-392 |
| 导出/导入实验性 HTTP API 协议定义 | [`packages/protocol/src/groups/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/session.ts#L230-L264) | 230-264 |
| 服务端 HTTP Handler（409 冲突与 sanitize 查询参数） | [`packages/server/src/handlers/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/handlers/session.ts#L147-L190) | 147-190 |
| CLI `opencode session` / `pair` / `serve` 参数定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L472-L521) / [`#L615-L650`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L615-L650) | 472-521, 615-650 |
| CLI `opencode session export` 实现 | [`packages/cli/src/commands/handlers/session/export.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/export.ts#L11-L84) | 11-84 |
| CLI `opencode session import` 实现（本地文件与 URL、`Session already exists`） | [`packages/cli/src/commands/handlers/session/import.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/import.ts#L11-L59) | 11-59 |
| CLI `opencode pair`（二维码、SSH 端口转发提示与 `--remote` 确认） | [`packages/cli/src/commands/handlers/pair.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/pair.ts#L13-L120) | 13-120 |
| TUI `/pair`（别名 `/web`）弹窗与配对码展示 | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1100-L1108) / [`packages/tui/src/component/dialog-pair.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-pair.tsx#L11-L87) | 1100-1108, 11-87 |
| 服务端配对码 5 分钟 TTL 与一次性消费机制 | [`packages/server/src/pairing.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/pairing.ts#L7-L31) | 7-31 |

**关键常量与函数**：
- `TTL = Duration.minutes(5)`：服务端配对码过期时间，消费一次即失效（`ServerPairing.consume()`）
- `SessionTransfer.Service`：服务端会话导出/导入核心服务，导入时校验会话 ID 与消息 ID 冲突
- `sanitize()` / `redact()`：开启 `--sanitize` 或 TUI `Sanitize: on` 时的全量字段脱敏实现，生成 `[redacted:<kind>:<id>]` 占位符
- `formatSessionTranscript()`：TUI `/export` 选择 Markdown 格式时的模板渲染函数

</details>
