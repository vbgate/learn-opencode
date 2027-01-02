---
title: "OpenCode 常见报错排查：Failed to send prompt、Ollama 与 MCP"
description: "从第一条错误定位 OpenCode 安装、模型权限、发送失败、空响应、附件、MCP 断线、找不到 webfetch、Skill 或 Agent 凭空消失、opencode run 误拒权限与多进程 OAuth 集体掉线的问题，附日志位置及复查命令。"
---

# 故障排除

> 对齐 **OpenCode `v2.5.1`** 源码，系统性地诊断和解决日常排错与 v2 高频问题。

## 按第一条报错选入口

- `command not found` 或找不到命令，先[查实际安装路径](../1-start/02b-install-troubleshoot)。
- 只有一个提供商超时或拒绝访问，先[区分连接与授权问题](../1-start/03-network)。
- [`Failed to send prompt`](#prompt-failed) 先在新会话发一条不带附件的短消息，再对照日志里的错误编号。
- [`400 invalid_request_error (param: messages)` / `Timed out waiting for response headers`](#session-history-400-timeout) 先开 `/new` 判断是否属于「长会话历史污染」，再用 `/compact` 或调整 `headerTimeout`。
- [`No compatible browser engine is available`](#desktop-browser-engine-mismatch) 常见于 Linux 发行版提前从源码 tag 打包，详见第 8 节。
- [找不到 `webfetch` 工具 / 自定义 Agent 抓不到网页](#webfetch-missing-code-mode) 先确认是否已升级到 `v2.7.0`（独立工具已迁入 Code Mode `fetch()`），再检查该 Agent 是否 deny 了 `execute` 或 `webfetch`，详见第 9 节。
- [新写的 Skill、Agent 或命令没报错却找不到](#frontmatter-leading-quote-skipped)（`/skills`、`opencode debug agents`、`/` 补全里都没有），先查 frontmatter 里有没有**以引号开头的值**，详见第 10 节。
- [`This non-interactive run cannot ask the user for permission`](#run-session-shared-auto-reject) 出现在桌面端 / TUI 正开着的会话里，先看是不是脚本用 `opencode run --session <id>` 接入了同一个会话，详见第 11 节。
- [`refresh token has already been used`](#oauth-refresh-lock) 让同一台机器的多个 OpenCode 进程一起掉线，先核对各进程的 state 目录是否一致。
- [本地 Ollama 不显示](../1-start/04g-ollama#check-local)，从服务所在机器验证模型列表。
- [Web UI 无法配对](../5-advanced/09a-remote-basics)，先分清前台实例和后台服务。

仍然卡住时，记录系统、版本、复现步骤和脱敏后的第一条报错，可到[中文学习群](../community#wechat)提问。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/appendix/troubleshoot-notes.mini.webp"
     alt="故障排除学霸笔记"
     data-zoom-src="/images/appendix/troubleshoot-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## 日志和存储位置

### 日志文件与调试输出

OpenCode v2 由 CLI、TUI 和共享后台服务共用同一个日志文件，不再按时间戳生成 10 个独立文件，而是统一追加写入 `opencode.log`（本地/开发通道为 `opencode-<channel>.log`）。文件超过 **50 MiB** 时，后台会每小时检查并原地裁剪，保留最近 **25 MiB**。

| 平台 | 默认日志目录 |
|------|-------------|
| macOS / Linux | `~/.local/share/opencode/log/` |
| Windows | `%USERPROFILE%\.local\share\opencode\log\` |

```bash
# 查看所有精确路径，或只打印日志目录 / 数据库路径
opencode debug paths
opencode debug paths log
opencode debug paths db

# 查看最新 100 行日志（role=cli 为客户端，role=server 为后台服务）
tail -n 100 "$(opencode debug paths log)/opencode.log"

# 开启 DEBUG 级别日志并用独立服务把日志直接打到 stderr（v2 用环境变量控制级别）
OPENCODE_LOG_LEVEL=DEBUG opencode --print-logs --standalone
```

::: warning 不要在排障时直接删库
OpenCode v2 把历史会话、项目索引和已保存的登录凭证统一存在 SQLite 数据库 `opencode.db`（路径可用 `opencode debug paths db` 查到）中。排查问题时**切勿直接执行 `rm -rf ~/.local/share/opencode`**，以免丢失全部会话与凭证。
:::

### 存储位置速查

| 数据类型 | 默认路径 | 说明 |
|---------|---------|------|
| 主配置文件 | `~/.config/opencode/opencode.json(c)` | 全局模型、Provider、Agent、MCP、权限与策略 |
| TUI / CLI 界面配置 | `~/.config/opencode/cli.json` | 主题、快捷键、`session.verbosity`、提醒音效等全局终端偏好 |
| 会话与凭证数据库 | `~/.local/share/opencode/opencode.db` | SQLite 存储（替代旧版 `storage/` 与 `auth.json`） |
| 日志文件 | `~/.local/share/opencode/log/opencode.log` | CLI 与后台服务共享结构化日志 |
| 截断工具完整输出 | `~/.local/share/opencode/tool-output/` | 自动保留 7 天 |
| 缓存与插件包 | `~/.cache/opencode/` | 仅缓存，安全可清 |

---

## OpenCode v2 高频问题速查

### 1. 如何折叠或展开 AI 思考过程与工具调用（`session.verbosity` / collapse thinking）

**症状**：对话里刷屏显示大量文件读取/搜索过程，或者默认只看到一句汇总（例如 `3 commands, 1 edit, 2 thoughts`）想展开看模型完整思考过程。

**原因**：v2.5.1 的 TUI 默认 `session.verbosity` 为 `"low"`（把连续的思考块、工具调用和指令加载收起为一条活动摘要），且 `session.thinking` 默认为 `"hide"`（折叠模型推理内容）。

**方式一：在 TUI 内通过 `/settings` 即时切换（推荐）**

1. 在输入框输入 `/settings` 回车（或按 `Ctrl+P` 搜索 **Open settings**）。
2. 在 **Session** 分类下用左右方向键或回车调整以下三项（修改立即生效并自动写回 `~/.config/opencode/cli.json`）：
   - **Verbosity**（`session.verbosity`）：
     - `low`（默认）：连续的思考、工具调用、指令加载折叠为单行活动摘要。
     - `medium`：拆开外层总摘要，仅对相邻探索类工具和思考块分别分组。
     - `high`：默认自动展开探索类工具组（`read` / `glob` / `grep` / `webfetch` / `websearch`）和指令组。
   - **Thinking**（`session.thinking`）：设为 `show` 默认展开模型思考过程，设为 `hide` 默认折叠。
   - **Tool grouping**（`session.grouping`）：设为 `auto` 自动合并连续的读/搜调用，设为 `none` 逐条平铺显示。

**方式二：直接编辑 `~/.config/opencode/cli.json`**

保存后 TUI 会热重载，不需要重启：

```jsonc
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "session": {
    "verbosity": "medium", // 可选: "low" | "medium" | "high"
    "thinking": "show",    // 可选: "hide" | "show"
    "grouping": "auto"     // 可选: "auto" | "none"
  },
  // 如果习惯用快捷键一键切换，可在 keybinds 中绑定未占用的按键（默认均为 "none"）
  "keybinds": {
    "session.toggle.thinking": "<leader>h",
    "session.verbosity.cycle": "<leader>v",
    "session.toggle.exploration_grouping": "<leader>k"
  }
}
```

> 如果你使用的是极简模式 `opencode mini`，对应配置项在 `cli.json` 的 `mini.thinking`（`"show" | "hide"`）与 `mini.tools`（`"show" | "hide"`），同样可在 `/settings` 中调整。

---

<span id="prompt-failed"></span>

### 2. `Failed to send prompt` / `Unexpected server error` / 请求体过大或附件超限

**症状**：
- TUI 或桌面端弹出 `Failed to send prompt` 或 `Unexpected server error. Check server logs for details.`（附带类似 `err_a1b2c3d4` 的编号）。
- 发送带多张截图、音视频或大文档的对话时，上游返回 HTTP `413`（`payload too large` / `request entity too large`）或 `too many images` / `too_many_pdfs` / `the PDF is password protected`。

**第一步：先查后台服务状态与服务端日志**

```bash
# 1. 检查共享后台服务是否在运行（若输出 stopped 则说明后台服务异常退出）
opencode service status

# 若已停止或僵死，重启后台服务
opencode service restart

# 2. 定位日志目录并按报错里的 ref 编号或关键字检索服务端错误
LOG_DIR="$(opencode debug paths log)"
grep -E "err_|ERROR|WARN" "$LOG_DIR/opencode.log" | tail -n 50

# 3. 用独立进程复现，快速判断是共享后台服务问题还是单项目问题
OPENCODE_LOG_LEVEL=DEBUG opencode --print-logs --standalone
```

**第二步：理解 `v2.4.6+` 的媒体防超限自动裁剪机制**

如果你发了很多图片、音频、视频或 PDF 后遇到请求体过大，OpenCode `v2.4.6` 起已内置两层保护（无需手动重开会话即可自动恢复）：

1. **发送前默认预算裁剪**：每次组装模型请求时，内联图片累计超过 **25 MiB** 会自动把最旧的图片裁到 **15 MiB** 以下；音视频累计超过 **60 MiB 或 4 个**会裁到 **30 MiB 且最多 2 个**，被移除的历史媒体会替换为文字占位提示，告诉模型不要凭记忆编造，有需要再重新读取。
2. **报错后学习上限并重试**：若上游仍返回数量超限（`media-limit`）或体积超限（`payload-too-large` / HTTP `413`），`MediaLimit` 会记录该路由/会话上限（数量按提示上限留 25% 余量或减半、总字节数折半），裁剪更早的媒体后自动重试；若裁剪后仍超限，会自动回退到上下文压缩（`recoverOverflow`）再次重试。

如果裁剪后单条新消息本身就超出网关限制（例如部分网关限制单次请求 64 MiB，或 `opencode run -f` 单文件上限 10 MiB）：
- 执行 `/compact` 清理上下文，或用 `/new` 开启新会话；
- 在 `opencode.json` 中通过 `media.image` 限制图片缩放尺寸与 Base64 字节上限；
- 尽量让模型通过 `read` 工具按路径读取大文件，避免一次性把多个大媒体内联塞进同一条提示词。

**第三步：遇到加密 PDF 被前置拦截**

从 `v2.4.6` 起，发送请求前 OpenCode 会用内置 PDF 解析器（`Pdf.needsPassword`）检测附件是否设置了**打开密码（user password）**。如果检测到需要密码，会直接拦截并提示：

```text
ERROR: Cannot read "xxx.pdf" (the PDF is password protected). Inform the user and ask for a copy without a password.
```

这是刻意保护机制，防止把模型无法解密的 PDF 存入历史后导致后续每一轮对话全部报错。注意：**仅限制打印/复制（空打开密码）的权限加密 PDF 仍可正常读取**。请先用 PDF 工具去除打开密码，再重新附加文件。

---

### 3. `v1.19.2` 之前执行 `opencode upgrade` 报错或升级 v2 失败

**症状**：老版本 OpenCode 1.x 执行 `opencode upgrade` 报错被安装脚本拒绝，或者在 `1.19.x` 中执行 `opencode upgrade 2.5.1` 报错提示不允许直接跨大版本升级。

**原因**：1.x 与 2.x 的更新通道隔离是在 `v1.19.2` 才引入的。早于 `v1.19.2` 的旧版本执行无参数 `opencode upgrade` 时，`curl` 等渠道会解析到 GitHub Latest（即 2.x）并被远端安装脚本拒绝；而在 `v1.19.2+` 中，直接传 2.x 版本号（如 `opencode upgrade 2.5.1`）也会被主动拦截。

**解决方案（标准两步升级）**：

```bash
# 第 1 步：若当前版本早于 v1.19.2，先带显式版本号升到 1.x 最新过渡版
opencode upgrade 1.19.6

# 第 2 步：显式执行主版本迁移到 OpenCode v2（按当前安装方式自动切换：npm/pnpm/bun/yarn 替换为 @opencode/cli，curl 覆盖 ~/.opencode/bin/opencode，brew 切至 anomalyco/tap/opencode-v2）
opencode upgrade --major

# 验证版本
opencode --version
```

- 如果通过 `choco` / `scoop` 安装，或 `curl` 升级中途中断，可改用对应方式手动切换：
  - 官方脚本：`curl -fsSL https://opencode.ai/v2/install | bash`
  - npm：`npm uninstall -g opencode-ai && npm install -g @opencode/cli`
- 完整的包管理器对照表、无损继承项与升级后自检清单，详见 [OpenCode v1 升级到 v2 迁移指南](/appendix/migration)。

---

### 4. 本地 Ollama 配置后在 `/models` 里看不到

**症状**：本机已经跑起了 Ollama，甚至在 `opencode.json` 里写了配置，但输入 `/models` 或运行 `opencode models` 时列表里看不到本地模型。

**先记住两个 v2 新变化**：
- 自 **`v2.4.1`** 起，**Ollama 及所有在 `opencode.json` 的 `providers` 中配置的提供商都不再需要执行 `/connect`**。
- 本地环境下，内置 `OllamaPlugin` 会自动探测 `http://127.0.0.1:11434`（每 30 秒轮询 `/api/tags` 和 `/api/show`，超时 15 秒），拉取到的可用对话模型会自动显示在 `/models` 中。

**看不到模型时的 5 项排查清单**：

1. **确认 Ollama 服务已启动且端口可达**：
   ```bash
   curl -s http://127.0.0.1:11434/api/tags
   ```
   如果 Ollama 监听在自定义端口或局域网其他机器，在 `opencode.json` 中显式指定 `baseURL`（插件会自动剥离末尾 `/v1` 或 `/api` 去探测 `/api/tags`）：
   ```jsonc
   {
     "providers": {
       "ollama": {
         "settings": {
           "baseURL": "http://192.168.1.10:11434/v1"
         }
       }
     }
   }
   ```
2. **确认拉取的是对话补全模型，而非纯 Embedding 模型**：`OllamaPlugin` 只展示 `/api/show` 返回的 `capabilities` 中包含 `"completion"` 的模型，像 `nomic-embed-text` 这类纯向量模型会被自动过滤。请确保至少拉取了一个对话模型（例如 `ollama pull qwen3:8b`）。
3. **确认不是在远程环境下期望探测本机 11434**：如果当前工作区运行在远程环境（`!environment.local`），OpenCode 不会自动扫描 `127.0.0.1:11434`，必须按第 1 步显式配置 `providers.ollama.settings.baseURL`。
4. **用 `opencode debug config` 核对生效配置与策略**：
   ```bash
   opencode debug config
   ```
   确认 `providers.ollama` 没有语法错误或被覆盖，且 `policies` 中没有 `provider.use` 拒绝 `ollama`。
5. **查看发现失败日志**：
   ```bash
   grep -i "ollama" "$(opencode debug paths log)/opencode.log" | tail -n 20
   ```
   如果出现 `failed to discover Ollama models`，按日志里的 `baseURL` 和报错原因修正网络或代理设置（注意避免 `HTTP_PROXY` 劫持 `127.0.0.1`，可设置 `NO_PROXY=127.0.0.1,localhost`）。**注意**：仅在 `opencode.json` 中显式配置了 `providers.ollama.settings.baseURL` 时，探测失败才会写入该警告日志；依赖默认 `127.0.0.1:11434` 自动扫描时失败会静默跳过，可直接按第 1 步用 `curl` 实测。更多配置见 [本地 Ollama 连接教程](/1-start/04g-ollama)。

---

### 5. MCP 服务器断线或同时开多个项目卡顿

**症状**：远程 MCP 服务偶发断线后工具消失/超时；或者同时打开十几个项目窗口后，MCP 连接数和子进程暴涨，导致系统卡顿或触发远端连接数限制。

**机制一：`v2.4.4+` 自动重连与 30 天工具列表缓存（`v2.4.5+` 增强失效清理）**

- **已连接后意外断开**：OpenCode 会保留已发现的工具列表不消失，后台按指数退避自动重连（`1s → 2s → 4s → 8s`，单次上限 `10s`），下次模型调用工具时也会主动触发重连。
- **冷启动连不上**：未曾连上过的服务器按 `2s → 8s → 32s → 128s → 512s → 2048s` 最多重试 6 次；但如果本地命令根本不存在或远端直接返回 `404` / `410`，会判定为 `missing` 停止重试并清掉旧缓存。
- **30 天持久化缓存**：工具目录保存在本地 SQLite KV 中最长 30 天（`SAVED_TTL_MS`），重启后无需干等慢速 MCP 握手即可展示工具。
- **排查状态与重新登录**：
  ```bash
  opencode mcp list
  ```
  如果某远程 MCP 状态为 `needs_auth`，请在 TUI 中输入 `/mcps` 选中该服务器完成 OAuth 授权（不要让 Agent 在 Shell 工具里跑交互式 `opencode mcp auth`）。

**机制二：`v2.5.0+` 连接池 `pool` 解决多项目卡顿与状态隔离**

| MCP 类型 | `pool` 默认值 | 常见场景与调整建议 |
|---------|-------------|------------------|
| 远程 MCP（`type: "remote"`） | **`true`**（共享单连接） | 只要协商到 `2026-07-28` 协议（`protocol` 默认 `"auto"`）、未配置 `identity` 且多目录配置完全一致，跨项目自动复用同一条连接。若某个远程 MCP 依赖**按项目隔离状态**（出现跨项目串上下文），请显式加 `"pool": false` |
| 本地 MCP（`type: "local"`） | **`false`**（每目录独立进程） | 同时开多个项目会起多个重复子进程导致卡顿。如果该本地 MCP 不依赖各自目录且支持 `2026-07-28` 协议，可指定固定 `cwd` 并显式设 `"pool": true` 共享进程 |

```jsonc
{
  "mcp": {
    "servers": {
      "stateful-remote-mcp": {
        "type": "remote",
        "url": "https://mcp.example.com/sse",
        "pool": false // 关闭连接池，恢复每目录独立连接
      },
      "shared-local-mcp": {
        "type": "local",
        "command": ["npx", "-y", "my-stateless-mcp"],
        "cwd": "~",
        "pool": true  // 多项目共享同一个本地 MCP 进程，降低内存占用
      }
    }
  }
}
```

---

### 6. v2 插件加载失败、被 `plugin.use` 拦截，或 Claude Agent 报配额重置

#### 情况 A：v2 插件加载失败或静默不生效（`plugin.use` 严格拦截）

**第一步：用 CLI 诊断插件状态**

```bash
# 查看已加载的 Server 与 TUI 插件
opencode plugin list

# 检查包插件状态与可用更新（若存在加载失败会打印错误信息并返回退出码 1）
opencode plugin check
```

**第二步：按具体原因修复**

1. **旧 v1 插件契约不兼容**：
   如果 `opencode plugin check` 或日志报 `Plugin must export a default definition with an id and an effect or setup function.` 或 `Plugin entrypoint not found`，说明该插件仍使用 v1 接口。请执行 `opencode plugin update` 升级到作者发布的 v2 版本，或按新版 `@opencode/plugin` 改为默认导出 `{ id, effect }` / `{ id, setup }`（TUI 插件另需 `@opentui/core` 与 `@opentui/solid >= 0.8.0`）。
2. **被 `v2.5.0+` 的 `plugin.use` 严格规则静默拦截**：
   被 `policies` 拦截的插件会直接从运行列表移除，不会显示在 `opencode plugin list` 中。请运行 `opencode debug config` 检查 `policies`：
   - **Git / URL 插件禁止通配符放行**：带协议 scheme 的来源（如 `git+https://...`、`github:...`）**不再匹配**除裸 `"*"` 之外任何带 `*` / `?` 的 `allow` 规则。必须改为精确完整来源：
     ```jsonc
     {
       "policies": [
         { "action": "plugin.use", "resource": "*", "effect": "deny" },
         // ❌ v2.5.0+ 中不会放行带 scheme 的来源
         // { "action": "plugin.use", "resource": "git+https://*.corp.com/*", "effect": "allow" },
         // ✅ 必须写出精确完整来源
         { "action": "plugin.use", "resource": "git+https://github.com/acme/repo.git", "effect": "allow" }
       ]
     }
     ```
   - **npm 别名按真实包名校验**：写成 `alias@npm:real-pkg` 时，策略会解析出真实包名 `real-pkg` 进行校验，白名单需放行 `real-pkg`。
   - **异常无法解析的 spec**：只要策略里存在任意一条 `plugin.use` 的 `deny` 规则，npm 无法解析的插件声明一律拦截，请核对包名或路径拼写。

#### 情况 B：Claude Agent（`claude-agent`）报配额耗尽与重置时间 / 登录过期

**症状**：
```text
Claude Code subscription limit reached (five hour). Resets at 2026/12/13 18:00:00 GMT+8.
```
或提示：
```text
Run `claude auth login` in a terminal
```
或遇到上游 529 过载：
```text
Anthropic is overloaded (529). Claude Code exhausted its retries. Try again shortly.
```

**原因与机制**：当 `claude-agent` 收到订阅限额拒绝事件时，OpenCode 会把错误转为 `QuotaExceededError` 并换算为**你本机时区**的 `Resets at` 时间显示。因为订阅配额窗口可能长达数小时甚至数天，**OpenCode 故意不会对配额耗尽做自动重试**。

**解决方案**：
1. **临时切换模型**：直接输入 `/models` 切到其他已连接的模型，等提示中的本地时间过后即可恢复。
2. **登录失效重新授权**：在终端运行 `claude auth login` 完成登录，无需重启 OpenCode。
3. **多订阅账号自动轮换**：如果你有多个 Claude Code 配置目录，可在 `opencode.json` 中为 `claude-agent` 配置 `configDir` 数组。当某个账号在尚未产生可见输出前撞到订阅限额时，`ClaudeAccounts` 会自动切换到下一个目录重试（注意：使用 `ANTHROPIC_API_KEY` / `ANTHROPIC_AUTH_TOKEN` 时不触发目录轮换）：
   ```jsonc
   {
     "providers": {
       "claude-agent": {
         "settings": {
           "configDir": ["~/.claude", "~/.claude-work"]
         }
       }
     }
   }
   ```

### 7. 长会话反复报 `400 invalid_request_error (param: messages)` / `multimodal input is not supported` / `Timed out waiting for response headers` {#session-history-400-timeout}

**症状**：
- 明明这轮只发了一句纯文本，却反复收到 `provider.invalid-request · 400 (type: invalid_request_error, param: messages)`，或 `400 multimodal input is not supported by this chat renderer`
- 请求卡住整整 5 分钟后报 `AI.Error: Timed out waiting for response headers`
- 同一项目新开 `/new` 一切正常，但**当前会话即使用 `/fork` 甚至 `opencode uninstall` 重装依然复现**

**核心原因（最容易忽略的机制）**：
OpenCode 每次发请求都会把**当前会话保存在 `opencode.db` 中的完整历史消息（含几十轮前的内联截图、附件和工具输出）重新打包发给模型**。因此：
- `opencode uninstall` 默认保留本地 `opencode.db`，`/fork` 也会原样复制这段历史，两者都清不掉“历史污染”；
- 只要某条历史记录里夹带了不兼容内容（例如之前发过的图片在切到纯文本后端后被拒、个别工具输出含非法字符/过大载荷），或者 200k+ token + 图片让上游网关 5 分钟内还没吐出响应头，这一整个会话就会卡死。

**四步排查与恢复**：

1. **先用 `/new` 隔离定位**：新建空会话发一句纯文本。如果 `/new` 正常、仅旧会话报错，100% 是**历史消息问题或大上下文超时**，无需卸载重装。
2. **优先用 `/compact` 抢救上下文**：
   - 当会话因历史图片被纯文本路由拒绝（`multimodal input is not supported`）或历史载荷过重时，执行 `/compact` 会把旧对话（含历史内联图片）浓缩为纯文本摘要，通常执行后立刻恢复可用。
   - 如果 `/compact` 自身也报 400（说明压缩请求同样带上了损坏消息），先用 `/undo` 撤回最近一两轮工具调用，或用 `opencode session export <sessionID>` 导出 JSON 检查末尾消息与超大 base64 附件。
3. **区分本机等待超时 vs 上游网关超时（`headerTimeout`）**：
   - OpenCode `v2.6.7` 默认 **首响应头超时 `headerTimeout` 为 5 分钟（`300,000 ms`）**（仅目录 `family` 属于 `gemini*` / `deepseek*` 的模型默认放宽到 **10 分钟 `600,000 ms`**），流式分块超时 `chunkTimeout` 默认 **15 分钟（`900,000 ms`）**，总时长 `timeout` 默认不限。
   - 如果大上下文在第三方中转 / NVIDIA 等较慢网关上触发 `Timed out waiting for response headers`，可在 `opencode.json` 为该 Provider 单独拉长（单位毫秒，设 `false` 可关闭）：
     ```jsonc
     {
       "providers": {
         "nvidia": {
           "settings": {
             "headerTimeout": 600000,
             "chunkTimeout": 900000
           }
         }
       }
     }
     ```
   - 调大后若报错变成 `Provider request failed with HTTP 504`，说明是**上游 Provider 自己的网关超时**（而非 OpenCode 本机断连），建议精简图片附件、执行 `/compact` 或切换 Provider。
4. **本地抓原始 400 响应体（不泄露隐私）**：当上游只返回泛化的 `param: messages` 时，可写一个本地插件放进 `~/.config/opencode/plugins/`，挂载 `http.response` Hook 仅在 `status === 400` 时把上游原始错误 JSON 写入本地日志定位具体字段。

### 8. Desktop `v2.6` 报 `No compatible browser engine is available` 或老旧 CPU 启动崩溃 {#desktop-browser-engine-mismatch}

**症状**：
- Linux 桌面端打开内置浏览器时报错：`No compatible browser engine is available for this build (needs revision X, manifest serves Y)`（常见于 Arch / CachyOS 等发行版提前从源码 tag 打包 `v2.6.7` 的情况，对应上游 [#74651](https://github.com/anomalyco/opencode/issues/74651)）
- macOS Intel（x64）或较旧 Linux 机器安装 `v2.6+` Desktop 后直接崩溃（如 `SIGBUS`）或被安装器拒绝

**原因与解决方案**：
1. **浏览器引擎版本错配**：`v2.6` 桌面端会在启动后从在线清单拉取匹配修订号的沙箱浏览器引擎；当第三方发行版包基于刚打的 tag 构建、而稳定版引擎清单尚未推送对应 revision 时，就会触发该报错。
   - **立即可用的绕过**：如果暂时不需要内置浏览器，在 `opencode.json` 中关闭浏览器插件即可消除报错并正常使用对话/终端：
     ```jsonc
     {
       "plugins": ["-opencode.browser"]
     }
     ```
   - **彻底解决**：改用 GitHub Releases 官方安装包，或等待对应通道引擎清单同步后再升级。
2. **核对 `v2.6` 硬件与系统硬门槛**：原生 Rust + Rune 桌面端要求 **macOS 13.0+（Intel Mac 需支持 `AVX`）**、**Windows 10 1803+**、**Linux `glibc 2.31+`（x64 CPU 需支持 `SSE4.2` + `POPCNT`）**。老旧硬件不满足指令集时，请改用原生 TUI（`opencode`）或通过浏览器访问 `opencode serve`。

---

### 9. 找不到 `webfetch` 工具，或自定义 Agent 抓不到网页（`v2.7.0`） {#webfetch-missing-code-mode}

**症状**：
- 升级到 `v2.7.0` 后让 AI「用 `webfetch` 打开这个网址」，AI 回答没有这个工具、无法访问网页
- 自定义 Agent 里 AI 不再抓网页；如果模型仍尝试调用沙箱，会报 `Code Mode is disabled for this agent`
- 配置里原来写的 `{ "action": "webfetch", ... }` 规则，不确定升级后还有没有用

**原因**：`v2.7.0` 已删除独立的 `webfetch` 工具（上游 [#75741](https://github.com/anomalyco/opencode/pull/75741)），读网页改为在 Code Mode 的 `execute` 脚本里调用全局 `fetch()`，签名与浏览器 Web `fetch` 一致。所以网页抓取现在要**同时**满足两个条件：

| 条件 | 控制的权限 | 不满足时的表现 |
|------|-----------|--------------|
| 能进 Code Mode 沙箱 | `execute` | `execute` 工具不会发给模型；若模型仍调用，报 `Code Mode is disabled for this agent` |
| 能发 HTTP 请求 | `webfetch`（按 URL 匹配） | `execute` 的说明改为「HTTP `fetch` is denied by permission policy」，实际调用报 `Permission denied: webfetch` |

**解决方案**：
1. **不要再找 `webfetch` 工具**，直接让 AI「用 `fetch()` 读取这个 URL」。默认 `execute` 与 `webfetch` 都是允许的，不需要额外配置。
2. **`webfetch` 权限规则原样沿用**：原有的 allow / ask / deny 列表继续生效，资源仍是完整 URL；每次重定向到新 URL 都会重新过一遍 deny 规则，「Always allow」依旧只保存当前站点，TUI 弹出的授权标题仍显示 `WebFetch <url>`。
3. **自定义 Agent 用了 `*: deny` 再逐项放行**：必须同时放行 `execute` 和 `webfetch`，缺任何一个都抓不了网页。内置 `explore` 子代理自 `v2.7.0` 起已默认放行这两项，可以照抄：

    ```jsonc
    // ~/.config/opencode/opencode.json：只读研究型 Agent，允许搜代码 + 读网页
    {
      "agent": {
        "researcher": {
          "mode": "subagent",
          "permissions": [
            { "action": "*", "resource": "*", "effect": "deny" },
            { "action": "read", "resource": "*", "effect": "allow" },
            { "action": "grep", "resource": "*", "effect": "allow" },
            { "action": "glob", "resource": "*", "effect": "allow" },
            { "action": "execute", "resource": "*", "effect": "allow" },  // 没它就没有 fetch()
            { "action": "webfetch", "resource": "*", "effect": "allow" }, // 没它 fetch() 会被拒
            { "action": "websearch", "resource": "*", "effect": "allow" }
          ]
        }
      }
    }
    ```
4. **想禁网但保留沙箱**：只 deny `webfetch`，不要 deny `execute`。deny `execute` 会关掉整个 Code Mode——MCP、`opencode.*` 等工具会退回逐个直接调用（失去并行编排、更耗上下文），而 `fetch()` 这种只存在于沙箱里的全局会彻底消失。
5. **拿回来的是原始 HTML**：`fetch()` 不再自动转 Markdown，也没有 5 MB 上限；要干净正文可在脚本里截取 `<main>`，或接 Firecrawl / Context7 这类 MCP。默认超时 30 秒，最多 20 次重定向。

更多细节（原始 HTML 处理、Cloudflare 拦截、超时与重定向）见 [5.23 网络搜索与获取](../5-advanced/23-web-search) 第 3–7 节。

---

<AdInArticle />

### 10. 新写的 Skill、Agent 或命令「凭空消失」，没有任何报错（frontmatter 值以引号开头） {#frontmatter-leading-quote-skipped}

**症状**：
- `.opencode/skills/release/SKILL.md` 明明存在，TUI 里输入 `/skills` 或 `@release` 却找不到它，界面不报任何错
- `.opencode/agents/shipper.md` 没出现在 <kbd>Tab</kbd> 切换列表，`opencode debug agents` 的输出里也没有
- `.opencode/commands/deploy.md` 从 `/` 补全里消失
- 这些文件往往是从其他 Agent（Claude Code 等）复制过来的，`description` 或 `argument-hint` 长这样：`"Ship it" checklist for releases`

**原因**：这种写法在 YAML 里是非法的——引号括起来的字符串后面又跟了裸文本。OpenCode 解析 frontmatter 时会先按标准 YAML 解析，失败后调用 `sanitize()` 自动修复常见的「其他 Agent 容忍、YAML 不容忍」写法（未加引号的冒号、`[Tag] text`、`` `cmd` text ``、`@scope text`` 等，会被改写成块标量），但它对**以 `"` 或 `'` 开头的值原样返回、不做修复**（`v2.7.0` 的 [`packages/core/src/config/markdown.ts` 第 56 行](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/markdown.ts#L56)），于是重试仍然失败，**整个文件被跳过**。三种文件的可见程度还不一样：

| 文件 | 加载位置（`v2.7.0`） | 日志级别（默认 `INFO`） | 日志原文 |
|------|----------------------|------------------------|----------|
| Skill `SKILL.md` | [`config/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/plugin/skill.ts#L203-L211) | **`DEBUG`**，默认完全看不到 | `skill file skipped` … `reason=markdown` |
| Agent `.md` | [`config/plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/plugin/agent.ts#L150-L154) | `WARN`，日志文件里能看到 | `agent file skipped` … `reason=markdown` |
| Command `.md` | [`config/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/plugin/command.ts#L141-L144) | `WARN`，日志文件里能看到 | `command file skipped` … `reason=markdown` |

**解决方案**：
1. 让整个值成为**一个**合法的 YAML 标量。最省事的是用单引号把整体包起来，或者改用块标量：

    ```yaml
    # ❌ 整个文件被静默跳过：引号括起来的字符串后面还有裸文本
    description: "Ship it" checklist for releases

    # ✅ 整体用单引号包裹
    description: '"Ship it" checklist for releases'

    # ✅ 或者用块标量
    description: |-
      "Ship it" checklist for releases
    ```

    命令文件里的 `argument-hint` 同理，写成 `argument-hint: '"<task>" [--session] [--plan]'`。
2. 对照下表判断手里的写法是否安全（用 `v2.7.0` 的 `SkillFile.parse()` 逐条实跑得出）：

    | Frontmatter 写法 | 结果 |
    |------------------|------|
    | `"Ship it" checklist for releases`（双引号开头 + 后接文本） | ❌ 整个文件被跳过 |
    | `'Ship it' checklist for releases`（单引号开头 + 后接文本） | ❌ 整个文件被跳过 |
    | `"Deploy": go`（引号后面跟冒号） | ❌ 整个文件被跳过 |
    | `"Ship it"`（整个值都在引号里） | ✅ 正常加载 |
    | `Run the "Ship it" checklist`（引号出现在中间） | ✅ 正常加载 |
    | `"Ship it" # 发布前检查`（引号后只有 YAML 注释） | ✅ 正常加载，值为 `Ship it` |
    | `Deploy: the checklist`（未加引号的冒号） | ✅ 自动修复为块标量 |
    | `[Release] ship it`、`` `npm test` ``、`@scope text` | ✅ 自动修复 |

3. 确认到底跳过了哪个文件。Skill 的跳过日志只有 `DEBUG` 级别，必须临时调高日志级别才能看到：

    ```bash
    # 在项目目录执行；Agent / 命令的跳过是 WARN，直接翻日志文件即可
    OPENCODE_LOG_LEVEL=DEBUG opencode --standalone --print-logs debug agents 2>&1 | grep "skipped"
    # level=DEBUG message="skill file skipped" filepath=…/.opencode/skills/release/SKILL.md reason=markdown
    # level=WARN  message="command file skipped" filepath=…/.opencode/commands/deploy.md reason=markdown
    ```

    改完保存即可，磁盘 Skills / Agent / 命令都会自动热重载，再用 `/skills` 或 `opencode debug agents` 复查一遍。

**上游状态**：[#77504](https://github.com/anomalyco/opencode/issues/77504) 已被维护者复现，`v2.7.0` 与 `dev` 均存在；修复 PR [#77507](https://github.com/anomalyco/opencode/pull/77507) / [#77505](https://github.com/anomalyco/opencode/pull/77505) 截至 2027-01-02 尚未合并。在修复合并前，上面的「整体加单引号」是唯一可靠的写法。

---

### 11. 脚本里的 `opencode run --session <id>` 一启动，桌面端同一会话的权限请求全部被拒（`This non-interactive run cannot ask the user for permission`） {#run-session-shared-auto-reject}

**症状**：
- 用 `opencode run --session <id> "…"` 从脚本里唤醒一个**同时开在 Desktop / TUI 里**的长会话。`run` 进程存活期间，你在 Desktop 里发的消息只要触发权限确认，立刻收到 `This non-interactive run cannot ask the user for permission, so the request was rejected. Continue without this action.`，而终端里的 `run` 会打印 `permission requested: shell (…); auto-rejecting`
- `run` 启动时界面里**已经挂着**的权限弹窗，也会被它顺手拒掉
- 加了 `--auto` 则反过来：它会替你**批准**其他客户端挂起的权限请求，命令直接执行
- `run` 迟迟不退出：它在等这个会话里晚于它启动的所有后台任务，包括 Desktop 那几轮对话启动的子代理

**原因**：非交互 `run` 是按**会话**（含子会话）判定归属，而不是按「这一轮对话」。在 `v2.7.0` 的 [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/cli/src/run/noninteractive.ts#L89-L118) 里，`ownsSession()` 只看请求属于哪个会话及其父会话（第 91–100 行）；事件循环中凡是归属会话的 `permission.asked` 都交给 `replyPermission()`（第 159–161 行）；提示词被接收后，它还会把该会话**所有**挂起的权限请求一次性回复掉（第 254–265 行）。`replyPermission()` 的决定只有两种：带 `--auto` 且不是强制确认时为 `once`（批准），否则为 `reject`。

**解决方案**：
1. **不要把 `run --session` 指向一个正开在交互客户端里的会话。** 脚本要续聊就单独开一个专用会话：`opencode run` 不带 `--session` 时会新建，加 `--archived` 可避免挤占会话列表；或者先在 Desktop 里关掉那个会话再跑脚本。
2. 必须共用会话时，把该会话需要的权限**提前写进配置**（`permissions` 里 `allow`，或给脚本单独定义一个 Agent），让模型根本不发权限请求。
3. 不要用 `--auto` 去绕过：在共用会话里，它会替别人点「允许」。
4. 脚本侧加超时，避免被别的客户端启动的后台任务拖住：`timeout 600 opencode run --session <id> "…"`。

**上游状态**：[#77563](https://github.com/anomalyco/opencode/issues/77563) 在 `v2.6.7` / `v2.7.0` / `dev` 均已复现（模拟模型）；修复 PR [#77570](https://github.com/anomalyco/opencode/pull/77570) 截至 2027-01-02 尚未合并。

---

## 启动问题

### 无法启动 / 命令找不到

**症状**：
```text
zsh: command not found: opencode
```

**诊断步骤**：

```bash
# 1. 检查可执行文件位置与全局包
which opencode
npm list -g @opencode/cli

# 2. 检查 PATH
echo $PATH | tr ':' '\n' | grep -E "(opencode|npm|bin)"
```

**解决方案**：

```bash
# 方式一：官方脚本安装 OpenCode v2（默认写入 ~/.opencode/bin/opencode）
curl -fsSL https://opencode.ai/v2/install | bash

# 方式二：通过 npm 安装 v2 包 @opencode/cli
npm install -g @opencode/cli

# 若使用自定义 npm 全局目录，确保加入 PATH
echo 'export PATH="$HOME/.opencode/bin:$HOME/.npm-global/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

---

### 启动崩溃 / 白屏

**症状**：启动后立即退出或显示空白屏幕。

**诊断步骤**：

```bash
# 1. 用独立模式把日志直接打印到终端
OPENCODE_LOG_LEVEL=DEBUG opencode --print-logs --standalone 2>&1 | head -n 50

# 2. 清除缓存重试（不影响 opencode.db 历史会话）
rm -rf ~/.cache/opencode
opencode

# 3. 临时隔离主配置或 TUI 配置排查语法错误
mv ~/.config/opencode/opencode.json ~/.config/opencode/opencode.json.bak
mv ~/.config/opencode/cli.json ~/.config/opencode/cli.json.bak
opencode
```

**常见原因**：
- 配置文件存在非法 JSON 语法错误（可借助 `opencode debug config` 或日志诊断定位）
- 终端模拟器不兼容或未开启 Truecolor
- 插件包缓存损坏

---

### Provider 初始化或路由失败（`provider.no-route` / `ProviderInitError`）

**症状**：
```text
ProviderInitError: Failed to initialize provider
```
或 v2 错误类型 `provider.no-route`（模型未选中、不可用、环境变量未解析或初始化失败）。

**诊断步骤**：

```bash
# 1. 检查已配置的集成与凭证
opencode auth list

# 2. 检查规范化后的 Provider 配置
opencode debug config

# 3. 重启共享后台服务并清除缓存
rm -rf ~/.cache/opencode
opencode service restart
```

**解决方案**：
1. 核对 [提供商指南](./providers) 与 [配置详解](./config-ref)，确认 `providers.<id>` 拼写与 `{env:VAR}` 环境变量名正确。
2. 重新运行 `opencode auth login` 或在 TUI 中执行 `/connect` 登录。

---

## 认证问题

### API Key 无效

**症状**：
```text
AuthenticationError: Invalid API key
```

**诊断步骤**：

```bash
# 检查已配置的凭证
opencode auth list

# 检查环境变量
env | grep -i API_KEY
```

**解决方案**：

```bash
# 重新配置凭证
opencode auth login
# 或在 TUI 中输入
/connect
```

---

### GitHub Copilot 认证失败

**症状**：
请求 GitHub Copilot 时返回 HTTP `401` / `403`（OpenCode 内部错误类型 `provider.auth` / `AuthenticationError`），提示权限不足或令牌无效。

**原因**：
- GitHub Copilot 的 OAuth Token 过期或失效；
- 从 **`v2.4.0`** 起，OpenCode **不再读取通用的 `GITHUB_TOKEN`**（避免把普通 Git/Actions Token 误当成 Copilot 凭证），改读专用环境变量 `COPILOT_GITHUB_TOKEN`。

**解决方案**：

```bash
# 方式一（推荐）：通过 OAuth 重新认证（支持选择 GitHub Enterprise 并填写企业域名）
opencode auth login github-copilot

# 方式二：使用专用环境变量
export COPILOT_GITHUB_TOKEN="ghu_..."
```

---

### 多个进程共用一个 OAuth 登录，到期时集体掉线（`refresh token has already been used`） {#oauth-refresh-lock}

**症状**：
- 同一台机器同时跑着多个 OpenCode 进程（编辑器每个标签页一个 `opencode acp`、后台 `opencode serve --service`、若干 TUI），共用同一个 ChatGPT / Claude 等 OAuth 登录。平时一切正常，access token 到期那一刻**所有进程一起变成未授权**，日志里出现 `refresh token has already been used`（或提供商的同类错误），每个进程都得重新 `opencode auth login`
- 关掉某个 `acp` 标签页的瞬间正好赶上刷新，也会触发同样的集体掉线

**原因**：v2 的凭据存在 SQLite 数据库里，刷新设计为「单次飞行」：[`packages/core/src/credential.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/credential.ts#L157-L185) 的 `lock()` 先在进程内去重，再用文件锁 `credential-refresh:<id>` 把共享同一数据库的其他进程也串起来；拿到锁后重新读一遍凭据，发现别的进程已经刷新过就跳过（日志 `credential refresh skipped`，`reason=already_refreshed`）。对 Provider 的 OAuth 连接（[`integration.ts` 第 839 行](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/integration.ts#L839)），access token 距到期 **5 分钟内**即视为需要刷新（[同文件第 33 行](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/credential.ts#L33) `expiring()`）。

这把锁有两个边界，恰好对应两种集体掉线：

| 边界 | 源码位置 | 后果 |
|------|----------|------|
| 锁文件放在 **state 目录**，而不是数据库目录 | [`packages/util/src/effect-flock.ts` 第 114 行](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/util/src/effect-flock.ts#L114)（`<XDG_STATE_HOME>/opencode/locks`） | 两个进程共用同一个数据库、却因为环境变量不同而使用不同的 `XDG_STATE_HOME` 时，锁对它们彼此不可见，各自拿同一个旧 refresh token 去刷新，提供商判定重放并吊销整条授权链 |
| 刷新在**进程全局作用域**里执行，随进程退出而终止 | [`credential.ts` 第 165–170 行](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/credential.ts#L165-L170) | 承担刷新的进程（如被关掉的 `acp` 标签页）在新 token 写回前退出，提供商已轮换旧 refresh token，下一个进程只能拿作废的 token 去刷新 |

**解决方案**：
1. 让所有共用同一数据库的进程**也共用同一个 state 目录**。在每个进程的环境里各跑一次，两条路径必须完全一致：

    ```bash
    opencode debug paths db      # 数据库：这些进程必须相同
    opencode debug paths state   # 锁目录所在：这些进程也必须相同
    ```

    systemd 单元、容器、cron 里显式传入与登录时相同的 `XDG_DATA_HOME`、`XDG_STATE_HOME`；最简单的做法是全部不设，统一走默认值。
2. **不要在同一台机器混用 v1 与 v2 二进制**：v2 只在数据库迁移时导入一次旧 `auth.json`（[`import_legacy_credentials.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/database/migration/20260805200742_import_legacy_credentials.ts#L39)），之后各写各的存储、且 v1 不在这把锁里——两边持有同一份登录的 refresh token，谁先刷新都会让另一边的副本作废。
3. 避免在刷新窗口内批量关闭 `acp` / `serve` 进程。已经掉线时，逐个 `opencode auth login` 后重启后台服务（`opencode service restart`）。
4. 排查时在日志里搜这两行：`credential refresh skipped`（`reason=already_refreshed`，说明锁生效、别的进程已刷新）和 `credential refresh discarded`（`reason=changed_meanwhile`，说明本次刷新结果已被更新的凭据取代）。

**上游状态**：[#77972](https://github.com/anomalyco/opencode/issues/77972) 仍开放。「关闭 `acp` 时丢 token」的复现来自模拟服务器，针对它的部分修复 PR [#77973](https://github.com/anomalyco/opencode/pull/77973) 截至 2027-01-02 尚未合并；「state 目录不一致」的锁边界已由源码确认。

---

### Token 配额超限

**症状**：
```text
QuotaExceededError / RateLimitError: quota exceeded
```

**解决方案**：
1. 等待配额重置（Claude Agent 与部分提供商会在报错中给出本地重置时间）
2. 升级账户计划或检查余额
3. 切换到其他提供商/模型

```bash
# 临时指定其他模型运行单次任务
opencode run -m zhipuai/glm-4.5 "帮我总结当前改动"
```

---

## 模型问题

### API 调用失败（`AI_APICallError` / `provider.transport`）

**症状**：
```text
AI_APICallError: API call failed
```
或 v2 网络不可达提示：`Can't reach <host>. Check the network connection.`

**诊断步骤**：

```bash
# 1. 检查网络连通性
curl -I https://api.anthropic.com

# 2. 检查后台服务状态与代理环境变量
opencode service status
env | grep -i proxy

# 3. 清除缓存后重启后台服务
rm -rf ~/.cache/opencode
opencode service restart
```

---

### 模型不存在（`ProviderModelNotFoundError` / `provider.no-route`）

**症状**：
```text
ProviderModelNotFoundError: Model not found
```

**原因**：模型引用格式错误或所选模型已被禁用/下线。

**正确格式**：`<providerID>/<modelID>`（带变体时为 `<providerID>/<modelID>#<variant>`）

**示例**：
- `anthropic/claude-sonnet-4-6`
- `openai/gpt-5.4`
- `deepseek/deepseek-chat`

**解决方案**：

```bash
# 查看当前所有可用模型 ID
opencode models
```

---

### 自定义网关只显示手动添加的模型

先运行 `opencode --version`。选一个网关会返回、自己没配置过的 ID，再运行 `opencode models --standalone`。在输出里找 `<providerID>/<那个 ID>`，同时检查网关访问日志中的 GET 路径和状态码。

在 macOS arm64 上，用全新配置连接本地模拟网关，设置 `discovery.format` 为 `openai`，并手动添加一个别名。下面三次命令的退出码都是 0。

| 版本 | 网关收到的请求 | 该 Provider 下的结果 |
| --- | --- | --- |
| 2.5.1 | 没有收到列表请求 | 只有别名 |
| 2.6.7 | 列表返回 404 | 只有别名 |
| 2.6.7 | 列表返回 200 和两个 ID | 别名和两个 ID |

没有请求时，先确认当前版本支持[自定义网关发现](https://github.com/anomalyco/opencode/pull/71655)。收到 404 时，核对[列表路径](./providers)。例如 `baseURL` 以 `/openai/v1` 结尾，默认请求 `/openai/v1/models`，显式设置 `discovery.path` 为 `/models` 则请求根路径下的 `/models`。

---

### 模型响应空白

从 `v2.6.5` 起，如果模型以 `stop` 结束，既没有输出非空白文本，也没有调用工具，OpenCode 会自动要求模型继续回答，最多再试 2 次。这时先等它完成，无需重复发送问题。

如果连续 3 次回复都为空，OpenCode 会报 `empty-response`，提示 `Response remained empty after two continuations`。可以先用 `/models` 切换模型，再发一条简短的问题测试。

**可能原因**：
1. 上下文接近上限或输出长度触顶
2. 内容安全策略拦截（`provider.content-filter`）
3. 上游服务负载过高或流中途断开

**解决方案**：

```text
# 压缩上下文
/compact

# 新建会话
/new

# 切换模型
/models
```

---

## API 重试机制

遇到 `429 Too Many Requests`、`503 Service Unavailable`、`529 Overloaded` 或流中途中断这类临时故障时，OpenCode v2 会按 `ModelRetry` 策略自动退避重试，无需手动操作。

### 重试策略（`v2.5.1`）

| 场景 | 策略参数 | 说明 |
|------|---------|------|
| 常规临时错误（429 / 503 / 529 / 内部错误） | 初始 `2s` 指数退避，单次上限 **`10s`**，最多 **10 次**（带随机抖动） | 总等待约 67–101 秒 |
| 上游返回 `Retry-After` / `Retry-After-Ms` | 优先按响应头等待，单次上限 **`15 分钟`**（`RETRY_AFTER_MAX`） | 防止异常响应头无限挂起请求 |
| 请求超时（`Timeout`） | 最多重试 **`3 次`**（`MAX_TIMEOUT_RETRIES`） | 避免对无响应服务反复耗满超时 |
| 主机网络不可达（`ENOTFOUND` / `EAI_AGAIN` / `ENETUNREACH` / `EHOSTUNREACH` / `ENETDOWN`） | 独立重试预算：初始 `2s`，单次上限 **`30s`**，最长持续 **`1 小时`** | 适合 VPN 断连、路由器重启或切换 Wi-Fi 期间自动恢复 |

### 哪些错误不会自动重试

| 错误类型 | 引擎处理方式 | 说明 |
|---------|------------|------|
| 上下文溢出（`context-overflow`） | ❌ 不重试 → 转自动压缩 | 自动触发 `/compact` 压缩后重发（`compaction.auto` 开启时） |
| 请求体/媒体超限（`payload-too-large` / `media-limit`） | ❌ 不重试 → 先裁旧媒体，必要时再压缩 | `v2.4.6+` 自动学习上限并裁剪旧内联媒体后重发 |
| 认证失败（401 / `provider.auth`） | ❌ 不重试 | 需修正 API Key 或重新 `/connect` |
| 配额/余额/订阅限额耗尽（`QuotaExceededError`） | ❌ 不重试 | 含 Claude Agent 订阅限额、免费额度或预算上限，需切模型或等重置 |
| 内容安全策略拦截（`provider.content-filter`） | ❌ 不重试 | 需调整提示词或切换模型 |

---

## 输出截断

当工具输出过长时，OpenCode 会自动截断以保护模型上下文窗口。

### 截断规则（`v2.5.1`）

| 限制 | 默认值 | 可配置项（`opencode.json`） | 说明 |
|------|--------|---------------------------|------|
| 最大行数 | `2,000` 行 | `tool_output.max_lines` | 超过按行截断 |
| 最大字节数 | `50 KiB`（`51,200` 字节） | `tool_output.max_bytes` | 按 UTF-8 字符边界截断，不劈裂中文或 Emoji |
| 完整输出保留期 | `7 天` | - | 保存在 `tool-output/tool_xxx` 并每小时自动清理过期文件 |

### 截断后的提示样式

```text
[showing lines 1-2000 of 5420; full output saved to /home/user/.local/share/opencode/tool-output/tool_xxx]
```

> 截断不影响命令本身的执行结果。你可以让 AI 直接用 `grep` 在保存的完整输出文件中检索关键字，或用 `read` 的 `offset` / `limit` 分段查看。

---

## 权限拒绝

### 症状

操作被拒绝时，会话错误或工具输出会提示：
```text
The user declined this tool call
```
或规则拦截错误：
```text
Permission denied: <action>
```

反向症状同样常见：`opencode.json` 里明明写了 `{ "action": "shell", "resource": "git push *", "effect": "ask" }`，某条命令却**不再弹窗直接执行**——多半是之前点过「始终允许」，授权被持久化到了 SQLite。

### 默认权限规则（`v2.5.1`）

| 操作 | Build 默认权限 | Plan 默认权限 | 说明 |
|------|--------------|--------------|------|
| 读取普通文件 | ✅ 允许 | ✅ 允许 | 直接读取 |
| 读取 `*.env` / `*.env.*` 文件 | ⚠️ 需确认（`ask`） | ⚠️ 需确认（`ask`） | 保护密钥等敏感配置 |
| 读取 `*.env.example` | ✅ 允许 | ✅ 允许 | 示例文件放行 |
| 编辑普通项目文件 | ✅ 允许 | ❌ 拒绝（`deny`） | Plan 模式仅允许写入 `~/.opencode/plan/*` |
| 执行 `shell` 命令（原 `bash`） | ✅ 允许 | ✅ 允许 | 建议按需在配置中限制高危命令 |
| 访问项目外目录（`external_directory`） | ✅ 允许 | ✅ 允许 | 如需严格隔离，可在 `permissions` 中改为 `ask` 或 `deny` |
| 发布交互式产物（`artifact_publish`） | ⚠️ 需显式允许 | ⚠️ 需显式允许 | 属于 `explicitActions`，通配符 `*` 不会自动放行 |

### 解决方案

- **界面单次/持久授权**：弹出权限确认框时，选择 **Allow once**（仅本次）、**Always allow**（持久化保存；注意 `v2.4.2+` 对 `webfetch` 仅授权当前站点）或 **Reject**（按 `Esc` 拒绝）。
- **查看并撤销已保存的「始终允许」**（截至 `v2.7.0` 没有管理界面，用 `opencode api`）：已保存授权是项目级、跨会话、重启后仍在的 `allow` 规则，会直接结算（覆盖）显式写的 `ask`，复合命令还会每一段各存一个前缀（`sudo dumpsys x | grep y | head` → `sudo *`、`grep *`、`head *`）。Desktop / Web 自 `v2.6.0` 起主按钮就是 **Always allow**（上游 [#72109](https://github.com/anomalyco/opencode/issues/72109)），高危命令请先点 ▾ 选 **Allow once**：

```bash
opencode api permission.saved.list --param 'location[directory]=/abs/path/to/project'   # 审计：列出该项目已保存授权（id 形如 psv_xxx）；不带路径会用服务器默认目录，可能返回空
opencode api delete /api/permission/saved/psv_xxxxxxxx           # 撤销某一条
opencode api patch /api/permission/saved/psv_xxxxxxxx \
  --data '{"resource":"git push origin main *"}'                 # 或只收紧范围
```

  完整实测与 `policies` 禁用方法见 [5.5 权限管控 › 审计与撤销](/5-advanced/05-permissions#审计与撤销-opencode-api-permission-saved)。
- **配置文件定制规则**（`opencode.json` 使用 v2 有序规则数组，后匹配覆盖先匹配；旧版 `permission` 对象写法仍兼容）：

```jsonc
{
  "permissions": [
    { "action": "read", "resource": "*.env", "effect": "ask" },
    { "action": "external_directory", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "rm -rf *", "effect": "deny" }
  ]
}
```

---

## 网络问题

### 连接超时

**症状**：
```text
ETIMEDOUT / ECONNREFUSED / ECONNRESET
```

**诊断步骤**：

```bash
# 1. 测试 HTTPS 连通性
curl -v https://api.anthropic.com

# 2. 测试本地代理
curl -x http://127.0.0.1:7890 https://api.anthropic.com
```

**解决方案**：

```bash
# 设置代理（若同时使用本地 Ollama，记得排除回环地址）
export HTTP_PROXY=http://127.0.0.1:7890
export HTTPS_PROXY=http://127.0.0.1:7890
export NO_PROXY=127.0.0.1,localhost

# 或在 TUI 中切换国内直连模型
/connect
```

> 若通过后台服务运行且修改了系统代理变量，执行 `opencode service restart` 或通过 `opencode service set env HTTPS_PROXY http://127.0.0.1:7890` 让后台服务继承新代理。

---

### SSL/TLS 错误

**症状**：
```text
UNABLE_TO_VERIFY_LEAF_SIGNATURE
CERT_HAS_EXPIRED
```

**解决方案**：

```bash
# 企业自签根证书（推荐）
export NODE_EXTRA_CA_CERTS=/path/to/cert.pem

# 临时调试跳过校验（切勿用于生产环境）
export NODE_TLS_REJECT_UNAUTHORIZED=0
```

如果企业网关要求**双向 TLS（mTLS）客户端证书**，可在 `opencode.json` 的 `providers.<id>.settings.tls` 中配置 `cert` / `key` / `passphrase`（配合 `{file:...}` 引用 PEM 文件）。

---

## 文件操作问题

### 文件写入失败

**症状**：AI 说修改了文件但磁盘内容未变化。

**诊断步骤**：

```bash
# 1. 检查文件权限
ls -la path/to/file

# 2. 检查当前是否处于 Plan 模式，并查看生效的权限配置
opencode debug config
```

**解决方案**：
- 确认当前 Agent 为 `build`（Plan 模式禁止修改 `~/.opencode/plan/` 之外的文件）；
- 确保目标文件可写，且未被 `permissions` 或企业 `policies` 拒绝。

---

### Git 撤销不工作

**症状**：`/undo` 没有回退文件改动。

**诊断步骤**：

```bash
# 确认当前目录位于 Git 仓库中
git status

# 检查配置中是否关闭了 snapshots
opencode debug config
```

**解决方案**：
- 确保在 Git 仓库内工作，且 `opencode.json` 中没有把 `"snapshots"`（或旧键 `"snapshot"`）设为 `false`；
- 确保本轮确实产生过文件变更。

---

## 界面问题

### 乱码显示

**症状**：终端界面出现方框或字符错位。

**解决方案**：

```bash
export LANG=en_US.UTF-8
export LC_ALL=en_US.UTF-8
```

推荐使用支持现代终端特性的客户端（WezTerm / Ghostty / Alacritty / iTerm2 / Kitty）并安装 Nerd Fonts 字体。

---

### 颜色不正确

**症状**：配色发灰或主题切换不生效。

**解决方案**：

```bash
export COLORTERM=truecolor
export TERM=xterm-256color
```

在 TUI 中输入 `/themes` 或 `/settings` 切换主题（喜欢 v1 旧配色的可选 `opencode-classic`）。

---

## Linux 特有问题

### 剪贴板不工作

**症状**：复制粘贴失败。

**解决方案**：

```bash
# X11
sudo apt install xclip
# 或
sudo apt install xsel

# Wayland
sudo apt install wl-clipboard

# 无头环境
sudo apt install xvfb
Xvfb :99 -screen 0 1024x768x24 > /dev/null 2>&1 &
export DISPLAY=:99.0
```

---

### npm 安装权限不足 (`EACCES`)

**症状**：
```text
EACCES: permission denied
```

**解决方案**：

```bash
mkdir -p ~/.npm-global
npm config set prefix '~/.npm-global'
echo 'export PATH="$HOME/.npm-global/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc

# 重新安装 OpenCode v2
npm install -g @opencode/cli
```

---

## 快速诊断清单

遇到问题时，按这个顺序逐一排查：

- [ ] **检查版本**：`opencode --version`，确认版本（v1 升 v2 需先到 `1.19.6` 再 `--major`）
- [ ] **检查后台服务**：`opencode service status`（异常时先 `opencode service restart` 或用 `opencode --standalone` 隔离）
- [ ] **检查生效配置**：`opencode debug config`（确认 JSON 语法与规范化结果）
- [ ] **检查凭证与模型**：`opencode auth list` 与 `opencode models`
- [ ] **检查插件与 MCP**：`opencode plugin list`、`opencode plugin check`、`opencode mcp list`
- [ ] **检查 Agent 与 Skill 是否被静默跳过**：`opencode debug agents` 对照磁盘上的文件；Skill 消失且无报错时用 `OPENCODE_LOG_LEVEL=DEBUG opencode --standalone --print-logs debug agents 2>&1 | grep skipped`（详见第 10 节）
- [ ] **检查网络与代理**：`curl -I` 测试上游接口（本地 Ollama 排查 `NO_PROXY`）
- [ ] **查看日志**：`opencode debug paths log` 查看 `opencode.log`，必要时用 `OPENCODE_LOG_LEVEL=DEBUG opencode --print-logs --standalone` 复现

```bash
# v2 快速诊断命令组
opencode --version
opencode service status
opencode debug config
opencode auth list
opencode plugin check
opencode mcp list
```

---

## 错误代码速查表

### 提供商 HTTP 错误

| 错误码 | 含义 | 可能原因 | 是否自动重试 |
|--------|------|---------|-------------|
| 400 | 请求格式错误 | 无效参数、缺少必填字段或内容审核拦截 | ❌ |
| 401 | 认证失败 | API Key 无效或 OAuth 过期 | ❌ |
| 403 | 权限不足 | 无模型访问权限或订阅已暂停 | ❌ |
| 404 | 资源不存在 | 模型 ID 错误、端点路径不对或已下线 | ❌ |
| 413 | 请求体过大 | 内联附件超限（`payload-too-large`）或上下文溢出 | ❌（v2.4.6+ 自动裁旧媒体或压缩后重发） |
| 429 | 请求过多 / 限额 | 速率限制（自动重试）或账户/订阅配额耗尽（`QuotaExceededError`，不重试） | 视类型而定 |
| 500 / 502 | 服务器错误 | 提供商内部异常或网关故障 | ✅ |
| 503 / 529 | 服务不可用 / 过载 | 提供商维护或算力过载 | ✅ |

### OpenCode 内部错误类型（`v2.5.1`）

| 错误类型 / 常见搜索词 | 含义 | 解决方案 |
|---------------------|------|---------|
| `provider.invalid-request`（含 `context-overflow` / `payload-too-large` / `media-limit`） | 上下文溢出、请求体过大或媒体数量超限 | v2 自动裁剪旧媒体或压缩；手动可执行 `/compact` 或 `/new` |
| `provider.rate-limit` | 触发上游频率限制 | 等待自动退避重试，或切换模型 |
| `provider.quota` / `provider.free-limit` / `provider.go-limit` / `provider.budget-limit` | 订阅、免费额度或工作区预算耗尽 | 等待提示的重置时间、充值升级或 `/models` 切换模型 |
| `provider.auth` | 认证失败或 Token 过期 | 运行 `/connect`、`opencode auth login` 或 `claude auth login` |
| `provider.no-route`（原 `ProviderInitError` / `ProviderModelNotFoundError`） | 模型未选择、不可用、环境变量缺失或 Provider 初始化失败 | 运行 `opencode models`、`opencode debug config` 与 `opencode auth list` |
| `provider.transport`（原 `AI_APICallError`） | 网络不可达、DNS 失败或流中断 | 检查网络与代理；不可达错误会在 1 小时内自动重连 |
| `provider.content-filter` | 触发上游内容安全审核 | 调整输入内容或切换模型 |
| `permission.rejected` | 用户拒绝了工具调用或被权限规则拦截 | 重新确认允许，或调整 `opencode.json` 中的 `permissions` / `policies` |
| `compaction.unavailable`：`Nothing to compact yet`（日志常见 `background compaction failed` → `Failed to drain Session` / `Session.StepFailedError`） | 小窗口本地模型上 `limit.input − buffer` 的阈值太低，系统提示 + 工具定义就占满，已没有可压缩的对话；自动压缩反复触发，严重时整轮中止或空回复 | 调小 `compaction.buffer`（如 `"8%"` 或 `3000`）与 `keep.tokens`；或换更大窗口并把 `buffer` 设为百分比 `"15%"`；无人值守单次任务可设 `compaction.auto: false`。详见 [5.20 上下文压缩 › 踩坑提醒](/5-advanced/20-compaction#踩坑提醒)。上游 [#69634](https://github.com/anomalyco/opencode/issues/69634) 截至 `v2.7.0` 仍 Open |
| `tool.execution` | 工具执行出错 | 查看具体工具报错信息与权限/路径设置 |

### 上下文溢出的提供商错误信息

不同提供商报上下文溢出的措辞各不相同，OpenCode `packages/ai/src/provider-error.ts` 会统一识别并触发压缩恢复：

| 提供商 | 常见错误信息模式 |
|--------|-----------------|
| Anthropic | `prompt is too long` |
| OpenAI | `exceeds the context window` / `model_context_window_exceeded` |
| Google Gemini | `input token count exceeds the maximum` |
| DeepSeek / OpenRouter | `maximum context length is X tokens` |
| Z.ai（智谱） | `Prompt too long` / `Prompt exceeds max length` / `Prompt 超长` |
| Groq | `reduce the length of the messages` |
| Amazon Bedrock | `input is too long for requested model` / `number of input tokens exceeds maximum length` |
| xAI (Grok) | `maximum prompt length is X` |
| GitHub Copilot | `exceeds the limit of X` |
| OpenCode Go | `too large for the model's configured input limit` |
| LiteLLM | `context window exceeded` |
| llama.cpp / LM Studio | `exceeds the available context size` / `greater than the context length` |
| Cerebras / Mistral | `400 (no body)` / `413 (no body)` |
| MiniMax / Moonshot (Kimi) | `context window exceeds limit` / `exceeded model token limit` |
| 通用 fallback | `context length exceeded` / `token limit exceeded` |

遇到这些错误时，如果已关闭 `compaction.auto`，请手动执行 `/compact` 压缩上下文或 `/new` 新建会话。

---

## 诊断命令汇总

```bash
# 版本与后台服务状态
opencode --version
opencode service status

# 查看全部数据/日志/数据库路径
opencode debug paths
opencode debug paths log

# 查看当前目录生效的规范化配置（已脱敏）
opencode debug config

# 开启 DEBUG 日志并用独立服务复现
OPENCODE_LOG_LEVEL=DEBUG opencode --print-logs --standalone

# 检查凭证、模型、插件与 MCP 状态
opencode auth list
opencode models
opencode plugin list
opencode plugin check
opencode mcp list
```

---

## 获取帮助

如果以上方法都无法解决问题：

1. **收集脱敏后的诊断信息**（分享前务必剔除任何 API Key、请求头密钥与隐私代码）：
   ```bash
   opencode --version > debug.txt
   uname -a >> debug.txt
   opencode service status >> debug.txt
   opencode debug config >> debug.txt 2>&1
   tail -n 100 "$(opencode debug paths log)/opencode.log" >> debug.txt 2>/dev/null
   ```

2. **提交 Issue**：[github.com/anomalyco/opencode/issues](https://github.com/anomalyco/opencode/issues)

---

## 相关资源

- [OpenCode v1 升级到 v2 迁移指南](/appendix/migration) - `1.19.6` 过渡与 `opencode upgrade --major` 完整攻略
- [OpenCode 配置详解](./config-ref) - `opencode.json` 与 `cli.json` 完整配置参考
- [常见问题 FAQ](./faq) - 常见问题快速解答
- [本地 Ollama 连接教程](/1-start/04g-ollama) - 本地模型配置与自动发现
- [网络配置](../1-start/03-network) - 代理与网络设置详解
- [上下文压缩详解](../5-advanced/20-compaction) - 后台预压缩与缓冲区调优
- [MCP 基础](../5-advanced/07a-mcp-basics) - MCP 配置、重连与连接池
- [插件入门](../5-advanced/12a-plugins-basics) - v2 插件契约与排查
- [模型提供商](./providers) - 可用模型列表

::: tip 还是搞不定？
[加入社群](/community)，和 2000+ 同路人一起交流，实时答疑。
:::

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`；v1 升级通道参考 `v1.19.6`）

| 排障主题 / 机制 | 文件路径 | 行号 |
|----------------|---------|------|
| 思考与工具调用分组、默认 `low` 粒度与 `/settings` 选项 | [`packages/tui/src/routes/session/grouping/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/grouping/session.ts#L31-L97) / [`dialog-config.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-config.tsx#L91-L126) / [`app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1071-L1076) | 31-97 / 91-126 / 1071-1076 |
| `Failed to send prompt` 与服务端 `Unexpected server error` 报错路径 | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1537-L1552) / [`packages/server/src/handlers/session-error.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/handlers/session-error.ts#L26-L47) | 1537-1552 / 26-47 |
| 媒体数量/体积上限学习、旧媒体自动裁剪与回退压缩 | [`packages/core/src/session/media-limit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/media-limit.ts#L44-L165) / [`model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/model-request.ts#L53-L60) / [`step.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/step.ts#L243-L272) | 44-165 / 53-60, 359-424 / 243-272 |
| 加密 PDF 打开密码检测与前置拦截 | [`packages/core/src/pdf.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/pdf.ts#L12-L48) / [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/model-request.ts#L201-L206) | 12-48 / 201-206 |
| v1 升级通道隔离与 `opencode upgrade --major` | [`packages/opencode/src/cli/cmd/upgrade.ts` (`v1.19.6`)](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/cli/cmd/upgrade.ts#L22-L67) / [`installation/index.ts` (`v1.19.6`)](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/installation/index.ts#L46-L101) | 22-67 / 46-101, 306-310 |
| Ollama 11434 自动发现、能力过滤与免 `/connect` 激活 | [`packages/core/src/plugin/provider/ollama.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/ollama.ts#L44-L90) / [`local.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/local.ts#L26-L152) / [`provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/provider.ts#L507-L520) | 44-90 / 26-96, 140-152 / 507-520 |
| MCP 断线退避重连、30 天工具列表缓存与 `pool` 连接池 | [`packages/core/src/mcp/resilience.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/resilience.ts#L24-L60) / [`packages/core/src/mcp/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mcp/index.ts#L904-L981) | 24-60 / 904-981 |
| `plugin.use` 严格来源校验、静默移除与 `plugin check` | [`packages/core/src/plugin/module.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/module.ts#L47-L202) / [`supervisor.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/supervisor.ts#L54-L86) / [`check.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/plugin/check.ts#L7-L14) | 47-110, 140, 196 / 54-86 / 7-14 |
| Claude Agent 配额重置时间、`QuotaExceededError` 与多账号轮换 | [`claude-agent-error.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/language-model/claude-agent-error.ts#L18-L57) / [`convert-claude-stream.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/language-model/convert-claude-stream.ts#L25-L37) / [`accounts.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/claude-agent/claude/accounts.ts#L25-L67) | 18-57 / 25-37 / 25-67 |
| 诊断命令（`debug paths` / `debug config` / `service status` / `--print-logs`） | [`paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) / [`config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/config.ts#L10-L18) / [`status.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/service/status.ts#L8-L14) / [`commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L8-L20) | 8-23 / 10-18 / 8-14 / 8-20 |
| 日志统一追加、50 MiB 原地裁剪与 `OPENCODE_LOG_LEVEL` | [`packages/util/src/observability/logging.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/util/src/observability/logging.ts#L9-L14) | 9-14, 59-62, 164-173 |
| 空回复判定与自动续答上限（`v2.6.5`） | [`packages/core/src/session/runner/step.ts`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/core/src/session/runner/step.ts#L431-L436) / [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/core/src/session/runner/llm.ts#L54-L58) / [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/core/src/session/runner/llm.ts#L517-L537) | 431-436 / 54-58 / 517-537 |
| Provider `headerTimeout`（默认 5 分钟、`gemini`/`deepseek` 10 分钟）与 `chunkTimeout`（15 分钟） | [`packages/core/src/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/provider.ts#L85-L120) / [`packages/ai/src/route/executor.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/ai/src/route/executor.ts#L275) | 85-120 / 275 |
| 本地插件 `http.response` Hook 与桌面端浏览器引擎修订号校验（`v2.6.7`） | [`packages/plugin/src/promise/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/plugin/src/promise/session.ts#L233) / [`packages/desktop/crates/browser-pane/src/installer.rs`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/desktop/crates/browser-pane/src/installer.rs#L159) | 233 / 159 |
| 独立 `webfetch` 工具移除、Code Mode `fetch()` 仍走 `webfetch` 权限、`execute` 被 deny 时报 `Code Mode is disabled for this agent`（`v2.7.0`） | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L82-L99) / [`packages/core/src/tool.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool.ts#L637-L651) / [`tool.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool.ts#L823-L829) / [`plugin/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/plugin/agent.ts#L77-L91) | 82-99 / 637-651 / 823-829 / 77-91 |
| Frontmatter `sanitize()` 对以引号开头的值不做修复，Skill / Agent / 命令文件因此被跳过及各自的日志级别（`v2.7.0`） | [`packages/core/src/config/markdown.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/markdown.ts#L42-L67) / [`skill-file.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/plugin/skill-file.ts#L38-L42) / [`skill.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/plugin/skill.ts#L203-L211) / [`agent.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/plugin/agent.ts#L150-L154) / [`command.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/config/plugin/command.ts#L141-L144) | 42-67（关键第 56 行）/ 38-42 / 203-211 / 150-154 / 141-144 |
| 非交互 `run` 按会话（而非按轮次）接管权限请求、启动时回复全部挂起请求（`v2.7.0`） | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/cli/src/run/noninteractive.ts#L61-L118) / [`noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/cli/src/run/noninteractive.ts#L254-L265) | 61-62, 89-118, 159-161 / 254-265 |
| OAuth 凭据刷新的跨进程文件锁（位于 state 目录）、刷新提前量与跳过 / 丢弃日志（`v2.7.0`） | [`packages/core/src/credential.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/credential.ts#L157-L199) / [`packages/util/src/effect-flock.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/util/src/effect-flock.ts#L114) | 33, 157-199 / 114 |
| API 指数退避重试、不可达 1 小时窗口与超时上限 | [`packages/core/src/model-retry.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model-retry.ts#L12-L89) | 12-89 |
| 上下文溢出、请求体过大与媒体限额错误模式 | [`packages/ai/src/provider-error.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/provider-error.ts#L16-L109) / [`to-session-error.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/to-session-error.ts#L43-L128) | 16-109 / 43-128 |
| 工具输出截断（2,000 行 / 50 KiB / 7 天保留） | [`packages/core/src/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool-output.ts#L13-L16) | 13-16, 121-125 |
| 默认权限规则（`*.env`、Plan 目录、`explicitActions`）与 Copilot Token | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L55-L60) / [`plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L33-L36) / [`github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/github-copilot.ts#L296-L305) | 55-60 / 33-36 / 296-305 |

**关键常量与默认值**：
- `LOG_MAX_BYTES = 50 MiB` / `LOG_KEEP_BYTES = 25 MiB`（`logging.ts`）：共享日志自动裁剪阈值
- `IMAGE_BYTES_TRIGGER = 25 MiB` → `15 MiB`、`AUDIO_VIDEO_TRIGGER = 60 MiB / 4` → `30 MiB / 2`（`model-request.ts`）：默认内联媒体裁剪预算
- `RETRY_AFTER_MAX = 15 min`、`UNREACHABLE_WINDOW = 1 hour`、`MAX_TIMEOUT_RETRIES = 3`（`model-retry.ts`）：API 重试边界
- `BACKOFF_MS = 1000` / `MAX_BACKOFF_MS = 10000`、`COLD_START_RETRIES = 6`、`SAVED_TTL_MS = 30 days`（`resilience.ts`）：MCP 重连与缓存常量
- `MAX_LINES = 2000` / `MAX_BYTES = 50 KiB` / `RETENTION = 7 days`（`tool-output.ts`）：工具输出截断与清理周期

</details>
