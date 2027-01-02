---
title: "常见问题（FAQ）"
description: "OpenCode v2 使用中的常见问题快速解答，涵盖安装升级、网络代理、providers 多提供商配置、permissions 权限管控、上下文压缩、会话导出与桌面端/IDE 兼容。"
---

# 常见问题（FAQ）

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/appendix/faq-notes.mini.webp"
     alt="常见问题（FAQ）学霸笔记"
     data-zoom-src="/images/appendix/faq-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

> 遇到问题？先看这里（已对齐 OpenCode `v2.5.1`）

---

## 安装与升级问题

### Q: 安装命令报错 "command not found"

**A**: 通常是安装目录没加进 `PATH` 环境变量，或者装错了旧包名。

OpenCode v2 的官方脚本默认把可执行文件装在 `~/.opencode/bin/opencode`，npm 包名已改为 **`@opencode/cli`**（不是旧版或网传的 `@anthropic-ai/opencode`）：

```bash
# 检查可执行文件位置
which opencode

# 若通过官方脚本安装但找不到命令，把 ~/.opencode/bin 加入 PATH
# macOS (zsh) 写 ~/.zshrc，Linux (bash) 写 ~/.bashrc
echo 'export PATH="$HOME/.opencode/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc

# 或者通过官方脚本 / npm 安装 OpenCode v2
curl -fsSL https://opencode.ai/v2/install | bash
# npm install -g @opencode/cli
```

---

### Q: Windows 上安装失败

**A**: 优先使用官方支持的 **WinGet** 或 Node/Bun 包管理器安装 v2：

```powershell
# 使用 WinGet（官方内置升级检测支持的包名）
winget install --id Anomaly.OpenCode --exact --source winget

# 或使用 npm / bun 安装 v2 包
npm install -g @opencode/cli
# bun install -g @opencode/cli
```

如果使用安装脚本或 `shell` 工具提示找不到 Git Bash，可以显式设置环境变量 `OPENCODE_GIT_BASH_PATH` 指向本机 `bash.exe`（例如 `C:\Program Files\Git\bin\bash.exe`）。

---

### Q: macOS 提示"无法验证开发者"

**A**: 这是 macOS Gatekeeper 的安全拦截。

```bash
# 方法 1：在访达中右键点击应用，选择"打开"
# 方法 2：终端移除隔离属性
xattr -d com.apple.quarantine "$(which opencode)"
```

macOS 用户也可以用官方脚本 `curl -fsSL https://opencode.ai/v2/install | bash` 或 Homebrew（`brew install anomalyco/tap/opencode-v2`）安装。

---

### Q: 如何升级到最新版（或从 v1 升到 v2），升级后功能异常怎么办？

**A**: v2 日常升级直接用 `opencode upgrade`（别名 `opencode update`），不需要 `--force` 参数（v2 已无该参数）：

```bash
# 升级到当前 v2 最新版（也可指定版本号，例如 opencode upgrade v2.5.1）
opencode upgrade

# 自动检测失败时，用 --method 指定安装方式
# 可选：curl | npm | pnpm | bun | yarn | vp | brew | winget
opencode upgrade --method npm
```

**如果你还在用 OpenCode v1（1.x）想升级到 v2**：

```bash
# 若当前版本早于 v1.19.2，先带版本号升到 1.x 过渡版
opencode upgrade 1.19.6

# 再显式执行主版本迁移到 OpenCode v2
opencode upgrade --major
```

升级后如果遇到异常，可以安全清理缓存并重启后台服务（不会删除 `opencode.db` 里的历史会话与凭证）：

```bash
rm -rf ~/.cache/opencode
opencode service restart
```

更多迁移细节见 [v1 升级到 v2 迁移指南](./migration)。

---

## 网络问题

### Q: 连接超时，提示 "ETIMEDOUT" 或 "ECONNREFUSED"

**A**: 常见于直连海外模型 API 时的网络问题，有两种常见处理办法。

**方案 1：配置代理**

```bash
# 临时生效（使用独立服务或首次拉起后台服务时生效）
export HTTP_PROXY=http://127.0.0.1:7890
export HTTPS_PROXY=http://127.0.0.1:7890
export NO_PROXY=127.0.0.1,localhost
opencode
```

::: tip 后台服务已运行时别忘了同步代理
OpenCode v2 默认通过共享后台服务发起模型请求。如果后台服务已经在运行，终端里新 `export` 的代理变量不会自动传进去，需要写入服务环境变量并重启：

```bash
opencode service set env HTTPS_PROXY http://127.0.0.1:7890
opencode service set env NO_PROXY 127.0.0.1,localhost
opencode service restart
```
:::

**方案 2：使用国内直连模型**

在 TUI 里输入 `/connect`（或终端运行 `opencode auth login`），选择智谱（Z.AI）或 DeepSeek 等国内可直连的提供商。详见 [网络配置](../1-start/03-network)。

---

### Q: 代理设置了但还是连不上

**A**: 按顺序排查：

1. 确认代理软件正在运行且端口无误；
2. 本地如果同时运行 Ollama 等服务，确认设置了 `NO_PROXY=127.0.0.1,localhost` 避免代理劫持回环地址；
3. 如果使用共享后台服务，确认执行过 `opencode service set env` 并 `opencode service restart`；
4. 用 `curl` 实测代理连通性：

```bash
curl -I -x http://127.0.0.1:7890 https://api.anthropic.com
```

---

### Q: 公司网络需要自定义证书怎么办

**A**: 分清「企业自签 CA 根证书」和「双向 TLS（mTLS）客户端证书」两种场景（注意：OpenCode v2 配置文件中**不存在** `network.ca_cert` 字段）：

**场景 1：信任企业自签 CA 根证书**

```bash
# 临时通过环境变量注入
export NODE_EXTRA_CA_CERTS=/path/to/company-ca.pem
opencode --standalone

# 或持久化到共享后台服务
opencode service set env NODE_EXTRA_CA_CERTS /path/to/company-ca.pem
opencode service restart
```

**场景 2：网关要求双向 TLS（mTLS）客户端证书**

在 `opencode.json` 的 `providers.<id>.settings.tls` 中配置，配合 `{file:...}` 引用 PEM 文件：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "openai": {
      "settings": {
        "baseURL": "https://gateway.corp.example/v1",
        "tls": {
          "cert": "{file:~/.certs/client.crt}",
          "key": "{file:~/.certs/client.key}"
        }
      }
    }
  }
}
```

---

## 模型配置问题

### Q: API Key 设置了但提示"认证失败"

**A**: 按下面 4 步快速核对：

1. **核对已存凭证**：v2 不再使用旧版 `auth.json`，凭证保存在 SQLite 数据库中，运行 `opencode auth list` 查看已登录集成；
2. **检查环境变量**：确认终端与后台服务读到了正确的 Key（例如 `echo $ANTHROPIC_API_KEY`）；
3. **核对生效配置与 JSON 语法**：运行 `opencode debug config` 查看规范化后实际生效的 `providers` 配置（密钥会自动脱敏为 `***`）；如果某个文件没出现在输出中，多半是 JSON 语法写坏了；
4. **重新登录**：在 TUI 输入 `/connect` 或在终端运行 `opencode auth login`。

---

### Q: 提示"模型不可用"或"quota exceeded"

**A**: 常见原因有三个：

1. **余额或订阅配额耗尽**：检查账户余额，或等待配额重置（Claude Agent 撞到订阅窗口上限时会直接给出本机时区的重置时间，且不会自动重试）；
2. **模型 ID 格式不对**：v2 统一使用 `<providerID>/<modelID>`（带推理变体时为 `<providerID>/<modelID>#<variant>`）；
3. **被 `policies` 或模型禁用项拦住**：运行 `opencode debug config` 检查 `policies` 的 `provider.use` 与 `models.<id>.disabled`。

```bash
# 列出当前所有可用模型 ID
opencode models
```

更多模型与配额排障见 [故障排除](./troubleshoot)。

---

### Q: 如何切换不同的模型

**A**: 根据使用场景选择对应方式：

**方法 1：TUI 中实时切换**

- 输入 `/models` 或按 `Ctrl+X` → `M` 打开模型列表；
- 按 `F2` / `Shift+F2` 在最近用过的模型间来回切；
- 按 `Ctrl+T` 或输入 `/variants` 切换当前模型的推理变体。

**方法 2：命令行单次指定（用于 `run` / `mini`）**

```bash
# 非交互执行指定模型（格式为 provider/model，可加 #variant）
opencode run -m deepseek/deepseek-chat "帮我审查这个改动"

# Mini 模式指定模型
opencode mini -m anthropic/claude-sonnet-4-6
```

> 注意：直接运行 `opencode` 启动完整 TUI 不接受 `-m` 参数，请在 TUI 内用 `/models` 切换，或通过配置文件设定默认模型。

**方法 3：配置文件设默认模型**

在 `opencode.json` 顶层使用 **`model`** 字段（不是 `default_model`）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "model": "deepseek/deepseek-chat"
}
```

---

### Q: 多个提供商如何配置

**A**: 在 `opencode.json` 中使用 v2 原生复数顶层键 **`providers`**，各提供商的连接参数放在 **`settings`** 中，默认模型写在顶层 **`model`**：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "model": "anthropic/claude-sonnet-4-6",
  "providers": {
    "anthropic": {
      "settings": {
        "apiKey": "{env:ANTHROPIC_API_KEY}"
      }
    },
    "deepseek": {
      "settings": {
        "apiKey": "{env:DEEPSEEK_API_KEY}"
      }
    },
    "openai": {
      "settings": {
        "apiKey": "{env:OPENAI_API_KEY}"
      }
    }
  }
}
```

几点提醒：

- 自 `v2.4.1` 起，在 `providers` 里配好参数（以及本机运行的 Ollama）后**不用再执行 `/connect`**，打开 `/models` 就能直接切换；
- 旧版单数 `provider` 加 `options` 写法加载时仍会自动兼容转换，但新配置统一按上面的复数 `providers` + `settings` 写法来写。详见 [5.1a 配置基础](../5-advanced/01a-config-basics) 和 [配置详解](./config-ref)。

---

<AdInArticle />

## 权限问题

### Q: 每次操作都要确认太烦了

**A**: 有三种方式可以减少重复弹窗，按你的安全要求来选。

**方法 1：弹窗里选择「始终允许（Always allow）」**

TUI 弹出权限确认条时，用 `←`/`→`（或 `h`/`l`）选中 **Always allow**，按 `Enter` 确认。该授权会**按当前项目持久化存入 SQLite**，下次重开会话也不用再问（`shell` 会自动收缩为安全命令前缀，`webfetch` 仅放行当前站点，且绝不会覆盖任何 `deny` 规则）。注意它**会覆盖你显式写的 `ask` 规则**，而且 Desktop / Web 从 `v2.6.0` 起把它做成了主按钮——误点后按下文「误点了始终允许怎么办」撤销。

**方法 2：配置文件写 v2 复数 `permissions` 有序规则数组**

v2 原生使用复数 **`permissions`** 数组，每条规则包含 `action`、`resource`、`effect` 三个字段，遵循**后匹配覆盖先匹配**；命令工具名已改为 **`shell`**（不要在 `permissions` 数组里写旧名 `bash`）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    { "action": "read", "resource": "*", "effect": "allow" },
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git *", "effect": "allow" },
    { "action": "shell", "resource": "rm -rf *", "effect": "deny" }
  ]
}
```

**方法 3：开启自动批准 `--auto`（认清真实边界）**

```bash
# 完整 TUI 本次启动自动批准（不改写配置文件）
opencode --auto

# 非交互脚本 / CI 自动批准
opencode run --auto "运行单元测试并修复失败用例"
```

也可以在 `~/.config/opencode/cli.json` 设置 `"session": { "permissions": "autoaccept" }` 让 TUI 默认自动批准。

::: warning 注意 `--auto` 的真实边界
- `--auto` 会自动按 `once` 放行普通 `ask` 规则（包括默认的 `*.env` 读取询问）；
- 但它**不会越过任何 `deny` 规则**（包括 `permissions` 和 `policies` 中的 `tool.use: deny`）；
- 如果某个操作希望日常可点确认、但在 `--auto` 下**绝不自动放行**，请在 `opencode.json` 顶层 `policies` 中配置 `experimental.tool.auto: deny`。详见 [5.5 权限管控](../5-advanced/05-permissions)。
:::

---

### Q: 误点了「始终允许」，怎么查看和撤销已保存的授权？

**A**: 截至 `v2.7.0`，TUI 和 Desktop 都没有管理界面，用 `opencode api` 三条命令解决（源码接口 `GET` / `PATCH` / `DELETE /api/permission/saved`）：

```bash
# 1. 列出某项目已保存的全部授权（id 形如 psv_xxx；务必带项目绝对路径，否则用的是服务器默认目录）
opencode api permission.saved.list --param 'location[directory]=/abs/path/to/project'

# 2. 撤销某一条
opencode api delete /api/permission/saved/psv_xxxxxxxx

# 3. 或只收紧范围，例如把 git push * 改成只放行 main 分支
opencode api patch /api/permission/saved/psv_xxxxxxxx --data '{"resource":"git push origin main *"}'
```

为什么要重视：已保存授权是**项目级、跨会话、重启后仍在**的 `allow` 规则，会直接结算（覆盖）你在 `opencode.json` 里写的 `ask`；复合命令还会**每一段各存一个前缀**——对 `sudo dumpsys x | grep y | head` 点一次「始终允许」，实际写入的是 `sudo *`、`grep *`、`head *`。原理、实测表与 `policies` 禁用方法见 [5.5 权限管控 › 审计与撤销](../5-advanced/05-permissions#审计与撤销-opencode-api-permission-saved)。

---

### Q: AI 执行了不想执行的命令

**A**: 按下面三步及时止损并加护栏：

1. **立刻中断**：在 TUI 中 **5 秒内连按两次 `Esc`**（`session.interrupt`）停止当前响应；如果只是阻塞命令不想杀掉而是放到后台继续跑，按 `Ctrl+B`；
2. **回退改动**：输入 `/undo`（或按 `Ctrl+X` → `U`）回退本轮消息并借助快照恢复文件改动；
3. **收紧 `shell` 权限**：在 `opencode.json` 的 `permissions` 规则数组中把 `shell` 默认设为 `ask`，高危命令直接 `deny`（注意动作名是 `shell`，不是旧版 `bash`）：

```jsonc
{
  "permissions": [
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "rm -rf *", "effect": "deny" },
    { "action": "shell", "resource": "git push *", "effect": "ask" }
  ]
}
```

---

### Q: 如何限制 AI 只读不写

**A**: 切换到内置的 **`plan`** 模式：

1. 在 TUI 中按 **`Shift+Tab`**（`agent.cycle`，v2 默认键；`Tab` 专留给自动补全）在 Build 和 Plan 之间切换，或按 `Ctrl+X` → `A` 打开 Agent 列表选择 `plan`；
2. 命令行启动非交互或 Mini 会话时，使用 `--agent plan`（注意没有 `-a` 短参数，完整 TUI `opencode` 也不接受 `--agent`；想默认启动就进 Plan，请在 `opencode.json` 设置 `"default_agent": "plan"`）：

```bash
opencode run --agent plan "分析 auth 模块的改造方案"
opencode mini --agent plan
```

> **Plan 模式真实边界**：内置 `plan` Agent 会拒绝除 `~/.opencode/plan/*` 之外的一切 `edit` / `write` / `patch` 写入操作，适合先出方案再动手；`shell` 命令本身仍按你的全局 `permissions` 规则放行或询问，若要彻底禁止命令写盘，请配合 `permissions` 限制 `shell`。

---

## 性能问题

### Q: 响应很慢

**A**: 常见原因与提速方式：

1. **网络延迟**：检查代理线路，或切到国内直连模型；
2. **模型或推理档位过高**：用 `/models` 切换更轻快的模型，或按 `Ctrl+T` / 输入 `/variants` 调低当前模型的推理档位（想单独给标题生成换轻量小模型，请在 `opencode.json` 中配置 `agents.title.model`，替代旧版 `small_model`）；
3. **上下文太长**：输入 `/compact`（或按 `Ctrl+X` → `C`）手动压缩对话历史。

---

### Q: 上下文太长导致报错

**A**: 先在 TUI 中运行 `/compact` 手动压缩；长期使用可在 `opencode.json` 中微调 v2 的 `compaction` 选项（旧版 `compaction.prune` 和 `compaction.tail_turns` 在 v2 中已移除，保留在文件里会被安全跳过）：

```jsonc
{
  "compaction": {
    "auto": true,         // 上下文将满或触发溢出时自动压缩（默认 true）
    "background": true,   // 接近阈值时在后台提前生成摘要，减少发消息时的等待（默认 true）
    "buffer": "20%",      // 触发压缩前预留的缓冲空间，支持 "1%"~"99%" 或 Token 数（默认窗口 15%，窗口 ≥32k 时至少 16,000）
    "keep": {
      "tokens": 15000     // 压缩时保留的近期对话 Token 预算（默认 15000）
    }
  }
}
```

如果是发送了大量截图、音视频导致 HTTP `413` / 请求体过大，OpenCode `v2.4.6+` 会自动裁剪较早的内联媒体并在必要时回退到压缩重试。详见 [5.20 上下文压缩](../5-advanced/20-compaction)。

---

### Q: 内存占用过高，还需要配 `watcher.ignore` 忽略 `node_modules` 吗？

**A**: **不需要再靠 `watcher.ignore` 过滤 `node_modules/**` 或 `dist/**` 了。**

在 OpenCode `v2.5.1` 中，文件监视架构已经和 v1 完全不同：

- **不再递归监听整个项目目录**：核心 `LocationWatcher` 只监听 VCS 分支头单个文件（`.git/HEAD` 或 `.hg/branch`）。虽然 Schema 仍兼容保留 `watcher.ignore` 字段，但运行时它只用来判断是否跳过 `.git` / `.hg` 分支头监听，对普通项目子目录已经没有全树过滤作用；
- **文件检索改由 `.gitignore` 等标准忽略规则控制**：`@` 文件搜索、`glob` 和 `grep` 底层由 `ripgrep` 与按需懒启动的 `fff` 驱动，会自动遵守项目中的 `.gitignore` / `.ignore`。

实际降低内存占用的正确做法：

1. 在项目 `.gitignore` 中正确忽略依赖和构建产物（如 `node_modules/`、`dist/`），减小搜索索引体积；
2. 及时关闭不用的会话标签页；多项目共用无状态本地 MCP 时，可给该服务配 `"pool": true` 共享进程（远程 MCP 默认已启用连接池）；
3. 缩短空闲目录卸载时间：默认 60 分钟无活动自动释放目录服务，可在 `opencode.json` 的 `experimental.location_idle_timeout` 调小（如 `"15 minutes"`）；
4. 极端受限环境下，可设 `OPENCODE_FILEWATCHER_DISABLE=1` 关闭文件监听，或设 `OPENCODE_DISABLE_FFF=1` 关闭 `fff` 检索后端；
5. 怀疑后台服务异常占内存时，运行 `opencode service restart` 重启，或用 `opencode debug heap-dump` 导出堆快照排查。

---

## 功能问题

### Q: 如何让 AI 记住我的偏好

**A**: 使用项目级或全局 **`AGENTS.md`**（同时兼容 `CLAUDE.md`）：

- **项目规则**：放在项目根目录 `AGENTS.md`，或在 TUI 中输入 `/init` 自动引导生成；
- **全局规则**：放在 `~/.config/opencode/AGENTS.md`（不存在时会自动回退读取 `~/.claude/CLAUDE.md`）；
- **更多外部规则**：可在 `opencode.json` 的 `instructions` 数组里追加本地 glob 路径或 URL。

```markdown
<!-- AGENTS.md -->
# 项目规则

- 使用 TypeScript
- 使用 pnpm 而不是 npm
- 代码注释使用中文
- 遵循 ESLint 规则
```

详见 [2.4 全局提示词](../2-daily/04-global-rules) 和 [3.3 项目初始化](../3-workflow/03-init)。

---

### Q: 新写的 Skill / Agent / 命令没出现，也没有任何报错，怎么回事？

**A**: 先查 frontmatter 里有没有**以引号开头、后面又接了文本**的值，比如从别的 Agent 复制来的 `description: "Ship it" checklist for releases`。这在 YAML 里是非法写法，OpenCode 的自动修复偏偏跳过这类值，于是**整个文件被静默丢弃**（`v2.7.0` 仍未修复，上游 [#77504](https://github.com/anomalyco/opencode/issues/77504)）。改法是把整个值用单引号包起来：

```yaml
# ❌ 文件被静默跳过
description: "Ship it" checklist for releases

# ✅ 正常加载
description: '"Ship it" checklist for releases'
```

想确认到底哪个文件被跳过了，在项目目录执行 `OPENCODE_LOG_LEVEL=DEBUG opencode --standalone --print-logs debug agents 2>&1 | grep skipped`（Skill 的跳过日志只有 `DEBUG` 级别，Agent 和命令是 `WARN`）。完整的写法对照表见[故障排除第 10 节](./troubleshoot#frontmatter-leading-quote-skipped)。

---

### Q: 历史会话找不到了，数据存在哪里？

**A**: 先用 CLI 或 TUI 检索，再确认数据库路径：

```bash
# 列出当前项目的顶层会话（默认最多 100 条，最新的在前）
opencode session list

# 查看 SQLite 数据库的精确路径
opencode debug paths db
```

- 在 TUI 中输入 `/sessions` 或按 `Ctrl+X` → `L` 打开会话列表（弹窗内按 `Ctrl+A` 可在「当前目录」和「全部项目」之间切换）；按 `Ctrl+O` 可打开最近会话与项目菜单；
- **真实存储位置**：v2 已弃用旧版 `~/.local/share/opencode/sessions/` 目录，所有历史会话、项目索引和已存凭证统一存在 SQLite 数据库 **`opencode.db`**（默认 `~/.local/share/opencode/opencode.db`）中。排障时切勿直接 `rm -rf ~/.local/share/opencode`。

---

### Q: 如何查看或复制当前会话的 session ID

**A**: 有三种快捷方式：

| 方式 | 操作 |
| --- | --- |
| **CLI** | 运行 `opencode session list`，第一列即为 Session ID（也可用 `--format json`） |
| **TUI 一键复制** | 按 `Ctrl+P` 打开命令面板，搜索 **Copy session ID**（`session.copy.id`）直接复制到剪贴板 |
| **TUI 列表查看** | 按 `Ctrl+X` → `L`（或 `/sessions`）打开会话列表，当前会话会高亮标记 |

```bash
# CLI 列出最近 10 个会话
opencode session list -n 10

# 输出示例
# Session ID                      Title            Updated
# ses_2eeb39d82ffecC4m0PQttrXkTa  我的会话标题     12:54 AM
```

---

### Q: 如何导出和导入对话记录

**A**: TUI 和 CLI 都支持，注意 CLI 的 `export` 是把 JSON 输出到标准输出（没有 `-o` 参数）：

**方式 1：TUI 中导出（支持 Markdown 与 JSON）**

在会话中输入 `/export` 或按 `Ctrl+X` → `X`，弹窗里可以选择格式（**Markdown** 或 **JSON**；选 JSON 时可勾选脱敏），并选择复制到剪贴板或保存到文件。

**方式 2：CLI 导出、脱敏与导入（JSON）**

```bash
# 导出指定会话为 JSON（省略 session ID 时在交互终端会弹出列表选择）
opencode session export <session-id> > session.json

# 脱敏导出：自动遮盖对话与文件中的敏感信息（发给他人排障前强烈推荐）
opencode session export <session-id> --sanitize > session-safe.json

# 从本地 JSON 文件或 URL 导入会话到当前目录（可用 --directory 指定目录）
opencode session import session.json
```

---

### Q: 文件修改没有生效

**A**: 按这 4 点逐一排查：

1. 确认当前处于 **Build** 模式，而不是只读的 **Plan** 模式（按 `Shift+Tab` 切换）；
2. 检查目标文件的操作系统写权限；
3. 运行 `opencode debug config` 确认没有被 `permissions` 或 `policies` 拒绝；
4. 在 TUI 中输入 **`/diff`** 查看当前变动，或输入 **`/settings`** 把 `session.verbosity` 从默认的 `low` 调为 `medium` / `high` 以展开工具调用详情（v2 中已无 `/details` 命令）。

---

### Q: Git 撤销/重做（`/undo`、`/redo`）不工作

**A**: 检查以下三项：

1. 确认当前目录在 Git 仓库中（运行 `git status`）；
2. 检查 `opencode.json` 中是否把 **`"snapshots": false`**（或兼容旧键 `"snapshot": false`）关闭了——关闭快照后 `/undo` 只会回退消息，不会恢复磁盘文件改动；
3. 确认本轮对话确实产生过文件修改。

---

## 兼容性与客户端问题

### Q: 终端显示乱码或配色发灰

**A**:

1. 推荐使用现代终端：WezTerm / Ghostty / Alacritty / iTerm2 / Kitty；
2. 设置 UTF-8 编码与 Truecolor：
   ```bash
   export LANG=en_US.UTF-8
   export COLORTERM=truecolor
   ```
3. 安装支持图标的字体（推荐 Nerd Fonts），并在 TUI 中输入 `/themes` 切换配色。

---

### Q: 快捷键不工作（比如按 `Tab` 切不了 Agent，或 `Ctrl+X` → `T` 弹出了终端）

**A**: 先核对 v2 的两个高频默认键变更：

1. **切换主 Agent 已改为 `Shift+Tab`**（`agent.cycle`），`Tab` 专留给输入区自动补全；
2. **`Ctrl+X` → `T` 已改为切换持久化终端面板**（`terminal.toggle`），切主题改用 `/themes`；
3. 按 `Ctrl+Alt+K` 随时开关 `which-key` 快捷键提示面板，核对当前绑定；
4. 如果 `Shift+Enter` 直接发送不换行，改用 `Ctrl+J`，或在 `~/.config/opencode/cli.json` 的 `keybinds` 中自定义键位。详见 [2.3 常用快捷键推荐](../2-daily/03-shortcuts) 和 [5.6b 快捷键](../5-advanced/06b-keybinds)。

---

### Q: Desktop 桌面端和 TUI 配置通用吗？VS Code 等编辑器怎么接入？

**A**: 先记住配置分工，再按你的编辑器选择接入方式：

| 配置文件 | 适用端 | 负责内容 |
| --- | --- | --- |
| `opencode.json(c)` | **TUI、CLI、Desktop、Web 共用** | 模型、`providers`、`agents`、`permissions`、`mcp`、`policies`、`compaction` 等服务端与项目配置 |
| `~/.config/opencode/cli.json` | **仅 TUI / CLI** | 终端主题、TUI `keybinds`、`session.verbosity`、提示音等终端界面偏好 |
| Desktop 应用内 **Settings** | **仅 OpenCode Desktop** | 桌面端外观、独立设置窗（`Cmd/Ctrl+Shift+,`）与可视化录制快捷键，不读取 `cli.json` |

**各客户端与编辑器接入方式**：

- **OpenCode Desktop 桌面端**：原生桌面工作台，集成内置浏览器与跨重启持久化终端，详见 [2.7 OpenCode Desktop 桌面端实战](../2-daily/07-desktop-app)；
- **VS Code / Cursor 扩展**：官方扩展 ID 为 **`sst-dev.opencode`**（不要使用错误 ID `anthropic.opencode`），可在扩展商店搜索 `opencode`（发布者 `sst-dev`）或用命令行安装：
  ```bash
  code --install-extension sst-dev.opencode
  ```
  详见 [5.8a VS Code 扩展](../5-advanced/08a-ide-vscode)；
- **Zed / JetBrains / Neovim 等支持 ACP 的编辑器**：运行内置协议服务 `opencode acp` 接入，详见 [5.8b ACP 协议](../5-advanced/08b-acp)。

---

## 其他问题

### Q: 如何获取帮助

**A**:

1. TUI 内输入 `/help`，或终端运行 `opencode --help`；
2. 查阅官方文档：[opencode.ai/docs](https://opencode.ai/docs)；
3. 教程内容勘误或建议：[github.com/vbgate/learn-opencode](https://github.com/vbgate/learn-opencode)。

---

### Q: 如何报告 Bug

**A**:

1. 收集脱敏后的环境与诊断信息（分享前务必确认不含密钥与隐私代码）：
   ```bash
   opencode --version
   opencode service status
   opencode debug config
   uname -a
   echo $SHELL
   ```
2. 附上最小复现步骤与关键日志片段（日志目录通过 `opencode debug paths log` 获取）；
3. 在 [github.com/anomalyco/opencode/issues](https://github.com/anomalyco/opencode/issues) 提交 Issue。

---

### Q: 如何贡献代码

**A**:

1. Fork 官方仓库；
2. 创建特性或修复分支；
3. 提交 PR 并补充测试说明；
4. 等待维护者审核。

详见 [CONTRIBUTING.md](https://github.com/anomalyco/opencode/blob/v2.5.1/CONTRIBUTING.md)。

---

## 相关资源

- [故障排除](./troubleshoot) - 系统化故障诊断与报错速查
- [OpenCode 配置详解](./config-ref) - `opencode.json` 与 `cli.json` 完整字段参考
- [CLI 命令参考](./cli) - 全部命令行参数与环境变量
- [v1 升级到 v2 迁移指南](./migration) - 从 1.x 平滑升级到 `v2.5.1`
- [网络配置](../1-start/03-network) - 代理与国内直连配置
- [模型提供商](./providers) - 可用模型与提供商列表

::: tip 没找到答案？
[加入社群](/community)，和 2000+ 同路人一起交流，实时答疑。
:::

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 主题 | 文件路径 | 行号 |
| --- | --- | --- |
| 主配置顶层 Schema（`model`、`providers`、`permissions`、`snapshots`、`watcher`） | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L27-L126) | 27-126 |
| Provider `settings` 与 mTLS `tls` 字段定义 | [`packages/schema/src/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/provider.ts#L80-L104) | 80-104 |
| `permissions` 有序规则数组 Schema 与后匹配优先求值 | [`packages/schema/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/permission.ts#L56-L67) / [`policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission/policy.ts#L104-L135) | 56-67 / 104-135 |
| `--auto` 在非交互 `run` 下的权限边界（`required` 强制确认） | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L97-L113) | 97-113 |
| 内置 `plan` 模式只读边界（仅放行 `~/.opencode/plan/*`） | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L22-L37) | 22-37 |
| 上下文压缩 Schema 与运行时默认值（`auto`/`background`/`buffer`/`keep.tokens`） | [`packages/schema/src/config/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/compaction.ts#L6-L27) / [`compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/compaction.ts#L276-L284) | 6-27 / 276-284 |
| 文件监视只盯 VCS 分支头与 `watcher.ignore` 实际消费点 | [`packages/core/src/filesystem/location-watcher.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/filesystem/location-watcher.ts#L33-L71) / [`observers.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/observers.ts#L125-L135) | 33-71 / 125-135 |
| 会话 CLI（`list` / `export --sanitize` / `import`）与 `upgrade` 参数 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L95-L110) / [`#L472-L518`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L472-L518) | 95-110, 472-518 |
| `session export`（stdout JSON）与 `session import` 实现 | [`export.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/export.ts#L11-L84) / [`import.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/import.ts#L11-L59) | 11-84 / 11-59 |
| SQLite `opencode.db` 路径与 `opencode debug paths` | [`packages/cli/src/database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/database-path.ts#L4-L13) / [`paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) | 4-13 / 8-23 |
| v2 支持的升级安装方式（`curl`/`npm`/`winget` 等）与脚本 URL | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L14-L56) / [`#L533-L554`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L533-L554) | 14-56, 533-554 |
| `cli.json` 独立加载、Schema 与 TUI 权限确认按键 | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L26-L38) / [`permission.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/permission.tsx#L454-L496) | 26-38 / 454-496 |
| VS Code 扩展发布者与名称（`sst-dev.opencode`） | [`sdks/vscode/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/sdks/vscode/package.json#L2-L7) | 2-7 |

</details>
