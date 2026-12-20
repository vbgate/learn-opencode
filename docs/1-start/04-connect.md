---
title: "连接模型：第一次对话"
subtitle: "发送你的第一句话"
course: "OpenCode 中文实战课"
stage: "第一阶段"
lesson: "1.4"
adPlacement: article-only
duration: "15 分钟"
practice: "10 分钟"
level: "新手"
description: "零基础连接 AI 模型完成 OpenCode v2 第一次对话：理解 API Key、选择内置免费模型/OpenCode Go/国产直连路线，掌握 /connect、opencode auth 与 SQLite 凭据管理。"
tags:
  - "模型"
  - "API Key"
  - "OpenCode Go"
  - "认证"
prerequisite:
  - "1.2 安装"
---

# 连接模型：第一次对话

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/1-start/connect-notes.mini.webp" 
     alt="连接模型：第一次对话学霸笔记" 
     data-zoom-src="/images/1-start/connect-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 这是第一阶段的终点

学完这一课，你就能正式和 AI 对话了。

前面几课是装环境和调网络，这一课开始真正跑通第一次对话。

---

## 学完你能做什么

- 弄清楚什么是 API Key，以及如何安全保管
- 根据预算和网络环境，选出最适合自己的模型路线
- 用 `/connect` 或 `opencode auth` 完成提供商接入与凭据管理
- 在 `/models` 里切换模型、设置默认模型，完成第一次对话

---

## 🎒 开始前的准备

> 确保你已经完成：

- [ ] 完成了 [1.2 安装](./02-install)，运行 `opencode --version` 能看到 `2.x.x` 版本号
- [ ] 如果打算用国际模型或境外中转，完成了 [1.3 网络配置](./03-network)

---

## 先帮你做个决策：选哪条路线？

OpenCode v2 装好就能用，但不同用户的网络和预算差异很大。新手可以先按下面两条主线二选一：

::: tip 🎯 两条最省心的上手路线
1. **想 0 成本立刻体验（免注册、免 API Key）**：直接启动 `opencode`，输入 `/models` 选内置免费模型（如 `opencode/deepseek-v4.1-flash-free`、`opencode/big-pickle`）就能开聊；额度用完或想长期稳定使用，可以通过 `/connect` → **OpenCode** 升级 **OpenCode Go**（$10/月打包 GLM-5.4、MiniMax M4、DeepSeek V4 Pro、Qwen4 Max 等热门编码模型）或 **OpenCode Zen**（按量调用 Claude / GPT / Gemini 旗舰模型）。👉 前往 [1.4a 免费模型与 OpenCode Go](./04a-free-models)
2. **国内直连**。按月订阅可选 **智谱 GLM Coding Plan**（`GLM-5.3-Flash`、`GLM-5.3`、`GLM-5.4`）或 **MiniMax M Plan**（如 `MiniMax-M4`、`MiniMax-M3.1-Flash`）。在 OpenCode `v2.6.6` 里连接 MiniMax 国内套餐时，搜索 `MiniMax Token Plan (minimax.cn)`。希望按用量付费，可以试试 **DeepSeek**（如 `deepseek-v4-pro`、`deepseek-flash`）。
:::

如果你在几款国内模型之间犹豫，先看[智谱、MiniMax 与 DeepSeek 选型对比](./04k-model-comparison)，再按下表找到对应的连接步骤。

| 路线 | 费用与门槛 | 网络要求 | 适合场景 | 去哪里 |
| --- | --- | --- | --- | --- |
| **内置免费模型 / OpenCode Go & Zen** | 免费体验 / Go $10/月起 | 视网络情况 | 0 配置跑通流程、海外一站式订阅 | [1.4a 免费模型与 OpenCode Go](./04a-free-models) |
| **MiniMax M Plan** | 订阅套餐 | 国内直连 | 代码与 Agent 任务（如 M4、M3.1-Flash） | [1.4d 连接 MiniMax](./04d-minimax) |
| **智谱 GLM（Coding Plan）** | 订阅套餐 | 国内直连 | 中文写作与编程（如 GLM-5.3-Flash、GLM-5.3、GLM-5.4） | [1.4c 连接智谱](./04c-zhipu) |
| **DeepSeek** | 按量付费 | 国内直连 | 日常开发（如 V4 Pro、V4.1 Flash） | [1.4b 连接 DeepSeek](./04b-deepseek) |
| **通义千问（阿里云百炼）** | 中等 | 国内直连 | 阿里生态、多模态与 Qwen3.8 系列 | [1.4i 连接通义千问](./04i-alibaba) |
| **Claude（Claude Agent / Anthropic）** | 复用订阅或按量 | 常需代理 | 复杂工程任务；v2 原生支持复用本地 Claude Code 登录态 | [1.4e 连接 Claude](./04e-claude) |
| **OpenAI（ChatGPT / API）** | 复用 Plus/Pro 或按量 | 常需代理 | GPT-5.x / GPT-6 / Codex 系列 | [1.4h 连接 OpenAI](./04h-openai) |
| **GitHub Copilot** | 复用已有订阅 | 可直连 | 已有 Copilot 订阅、Auto 分级智能选模 | [1.4j GitHub Copilot](./04j-github-copilot) |
| **第三方中转** | 取决于中转商 | 取决于中转商 | 已有 `baseURL + API Key` | [1.4f 第三方中转](./04f-claudecode-relay) |
| **Ollama 本地模型** | 完全免费 | 完全离线 | 隐私敏感、断网或本地显卡推理 | [1.4g 连接 Ollama](./04g-ollama) |

---

## 核心概念：什么是 API Key？

配置模型之前，先弄清楚最常见的名词。

### API Key 是什么

简单说：**API Key 是你访问 AI 服务的「身份凭证」**，就像一把绑着你钱包的电子钥匙：

- 模型厂商（智谱、MiniMax、DeepSeek、Anthropic、OpenAI 等）在云端提供推理服务
- OpenCode 替你发请求时，必须带上 API Key 证明「这是你在调用」
- 厂商会依据这个 Key 记录额度与扣费

除了 API Key，OpenCode v2 还支持 **OAuth 浏览器登录 / 设备码授权**（例如 OpenCode 账号、ChatGPT 订阅、GitHub Copilot）和 **外部登录态复用**（例如 Claude Agent 复用本地 `claude auth login`、Azure CLI 等），这些方式无需手动粘贴长密钥。

### 保管好你的 API Key

::: danger 当心：绝对不要泄露你的 Key
- **不要发给别人或群里**：拿到 Key 就能用你的账户刷额度
- **不要提交到 GitHub**：公开仓库每天都有爬虫专门扫 Key，几分钟就会被盗刷
- **不要原图截图发社交平台**：记得打码

万一不小心泄露了，立刻回厂商控制台吊销旧 Key，再重新生成一把。
:::

---

## 两种连接方式

OpenCode 提供两套等效的连接入口，选你顺手的就行：

| 方式 | 使用场景 | 命令 |
| --- | --- | --- |
| **TUI 内交互** | 启动 OpenCode 后在界面里连接或管理多账号 | `/connect`（别名 `/login`、`/auth`） |
| **终端 CLI** | 启动前在命令行连接、脚本化或排查凭据 | `opencode auth login` |

### 方式一：TUI 内使用 `/connect`

启动 `opencode` 后，在输入框输入：

```text
/connect
```

界面会列出当前可用的提供商（支持输入关键词过滤）。选择目标提供商后：

- 如果只有 API Key 方式，直接粘贴密钥保存即可
- 如果支持多种方式（比如 OAuth 订阅和 API Key），再选一种按提示完成浏览器授权或输入密钥
- 对**已经连接**的提供商再次选中时，可以继续添加第二个账号、切换激活账号、重命名或删除旧账号

### 方式二：终端使用 `opencode auth login`

还没进入 TUI 时，可以直接在系统终端运行：

```bash
# 打开交互式搜索选择器
opencode auth login

# 或直接指定提供商 ID（以及认证方式）跳过第一步选择
opencode auth login anthropic --method key
opencode auth login openai
```

不带参数运行时，终端会打开带搜索框的选择器。下面以 `v2.6.5` 为例。

```text
◆  Select integration
│  Search: _
│
│  Popular
│  ● OpenCode
│  ○ Google AI Ultra plan
│  ○ OpenAI
│  ○ Anthropic
│  ○ Claude Agent
│  ○ GitHub Copilot
│  ○ Gemini API key
│  …
│  ↑/↓ to select • Enter: confirm • Type: to search
```

使用 **Google AI Ultra** 订阅时，选择 **Google AI Ultra plan**，也可以直接运行 `opencode auth login google-ai-plan`。如果你用的是 Google AI Studio 生成的密钥，选择 **Gemini API key**。登录后在 TUI 中输入 `/models` 查看可用模型。

> 小贴士：如果你开通了 **OpenCode Go**，直接选择列表第一项 **OpenCode** 登录即可，无需单独再找 Go 入口。

<AdInArticle />

---

## 管理已保存凭据：`opencode auth` 命令全家桶

OpenCode v2.5.1 提供 6 个 `opencode auth` 子命令管理所有集成与账号：

| 命令 | 作用 |
| --- | --- |
| `opencode auth login [target]` | 连接模型提供商或 MCP 集成（支持 `--method`、`--answer`） |
| `opencode auth list` | 列出当前已认证的集成及凭据来源（支持 `--format json`） |
| `opencode auth switch [target] [credential]` | 同一提供商存了多个账号时，切换当前激活账号 |
| `opencode auth logout [target] [credential]` | 删除某个已保存的账号凭据（不传参数会弹出选择器） |
| `opencode auth export [target]` | 把已保存凭据导出为 JSON（**含明文密钥**，适合备份或换机迁移） |
| `opencode auth import [file]` | 从 `auth export` 导出的 JSON 文件或标准输入导入凭据 |

::: warning 注意命令名称变化
OpenCode v2.5.1 中查看列表的命令固定为 `opencode auth list`（没有 `opencode auth ls` 简写）。
:::

### 查看已连接的提供商

```bash
# 默认表格输出
opencode auth list

# 以 JSON 格式输出（方便脚本解析）
opencode auth list --format json
```

**你会看到类似输出**（每行三列：集成名称、凭据标签或环境变量名、来源类型）：

```text
OpenCode          OpenCode account            stored
Anthropic         ANTHROPIC_API_KEY           environment
```

- **`stored`**：通过 `/connect` 或 `opencode auth login` 保存在本地数据库的账号，可用 `opencode auth switch` / `logout` 管理
- **`environment`**：从服务端环境变量检测到的密钥，不能用 `opencode auth logout` 移除，需取消对应环境变量才能断开
- 如果尚未连接任何提供商，会输出 `No authenticated integrations`

---

## 凭据存在哪里？（SQLite `opencode.db`）

::: info 重要变化：v2 使用 SQLite 数据库，不再写入 `auth.json`
OpenCode v2 已将所有通过 `/connect` 或 `opencode auth login` 保存的 API Key 与 OAuth Token 统一存入本地 SQLite 数据库的 `credential` 表：

- **默认路径**：`~/.local/share/opencode/opencode.db`（所有平台统一遵循 XDG 规范，会受 `XDG_DATA_HOME`、发布通道或 `OPENCODE_DB` 影响）
- **查看本机准确路径**：在终端运行 `opencode debug paths db`

**不要手动修改 `opencode.db`**，添加、切换、导出或删除凭据请统一用 `/connect` 或 `opencode auth` 子命令。

**v1 升级用户说明**：从 OpenCode 1.x 升级到 v2 时，首次数据库迁移会自动把旧 `~/.local/share/opencode/auth.json` 中的凭据导入 `opencode.db`；此后新增或修改的凭据只会写入 SQLite，不再写回 `auth.json`。
:::

---

## 认证优先级与环境变量用法

同一个提供商同时存在多种凭据来源时，OpenCode v2.5.1 按以下顺序生效：

1. **已保存账号（SQLite `opencode.db`）**：通过 `/connect` 或 `opencode auth login` 保存并激活的账号优先级最高（多账号时以当前激活项为准）
2. **服务端环境变量**：当该提供商没有已保存账号时，使用服务端进程环境中的对应变量
3. **配置文件兜底**：前两者都没有时，才回退读取 `opencode.json` 中显式配置的密钥（不推荐把明文 Key 写进项目配置）

### 常用提供商环境变量名

| 提供商 | 支持的环境变量名 |
| --- | --- |
| OpenCode / OpenCode Go | `OPENCODE_API_KEY` |
| MiniMax（M Plan / API） | `MINIMAX_API_KEY` |
| 智谱 AI（Coding Plan / API） | `ZHIPU_API_KEY` |
| DeepSeek | `DEEPSEEK_API_KEY` |
| 阿里云百炼（通义千问） | `DASHSCOPE_API_KEY` |
| Anthropic (Claude) | `ANTHROPIC_API_KEY` |
| OpenAI | `OPENAI_API_KEY` |
| Google (Gemini) | `GOOGLE_API_KEY`、`GOOGLE_GENERATIVE_AI_API_KEY` 或 `GEMINI_API_KEY` |
| GitHub Copilot | `COPILOT_GITHUB_TOKEN` |

### 在 OpenCode v2 里正确设置环境变量

::: tip 别踩这个坑：v2 后台服务默认不继承临时终端变量
OpenCode v2 采用客户端-服务端架构，模型请求由共享的后台服务进程发出。如果你只在当前终端临时 `export ANTHROPIC_API_KEY=...`，已经在后台运行的服务**不会**自动读到这个变量。

想通过环境变量接入，推荐下面两种做法：

**做法 A：写入共享后台服务配置（推荐，TUI 与 Desktop 共用）**

```bash
# 设置环境变量（会自动停止旧后台服务）
opencode service set env ANTHROPIC_API_KEY sk-ant-api03-xxxxx

# 重新启动后台服务并验证
opencode service start
opencode auth list

# 不再需要时移除
opencode service unset env ANTHROPIC_API_KEY
```

**做法 B：单次私有服务端模式（适合临时测试或 CI）**

```bash
ANTHROPIC_API_KEY=sk-ant-api03-xxxxx opencode --standalone
```

如果你已经把 `export ...` 写进了 `~/.zshrc`、`~/.bashrc` 或 Windows 用户环境变量，重开终端后运行一次 `opencode service restart`，后台服务就会重新读取新环境。
:::

---

## 切换模型与设置默认模型

配置好一个或多个提供商后，在 TUI 内输入 `/models` 随时切换模型：

```text
/models
```

用方向键 <kbd>↑</kbd> <kbd>↓</kbd> 选择模型，按 <kbd>Enter</kbd> 确认。如果你刚在厂商后台开通了新模型但列表没更新，在系统终端运行 `opencode reload` 重载配置后再看 `/models`。

::: tip 在 `opencode.json` 中固定默认模型
在全局配置 `~/.config/opencode/opencode.json`（或项目配置）里设置 `model` 字段，就能指定每次启动时的默认模型。先在终端列出当前可用的完整模型 ID：

```bash
opencode models
```

整行复制输出的 `provider/model` ID，不要手打（还支持追加 `#variant` 指定推理档位）：

```json
{
  "model": "zhipuai-coding-plan/glm-5.4"
}
```

如果使用 DeepSeek 或 MiniMax，对应的 ID 形式如 `deepseek/deepseek-v4-pro`、`minimax-cn-coding-plan/MiniMax-M4`，实际可用 ID 一律以你本机 `opencode models` 输出为准。
:::

---

## 检查点 ✅

任选一条路线配置完成后，核对以下三项：

- [ ] 终端运行 `opencode auth list` 能看到已连接的提供商（使用内置免费模型体验时可跳过此项）
- [ ] TUI 中输入 `/models` 能看到并选中目标模型
- [ ] 发送一句「你好，请简单介绍一下你自己」，能正常收到流式回复，没有 `API key invalid` 或 `connection error` 报错

---

## 下一步该学什么？

跑通第一次对话后，就可以正式进入第二阶段学习日常实战技巧：

- [2.1 界面与基础操作](../2-daily/01-interface)
- [2.2 管理对话](../2-daily/02-sessions)
- [3.1 Plan vs Build](../3-workflow/01-plan-build)

::: tip 遇到问题？
连接模型时卡住了？[加入社群](/community)，和 2000+ 同路人一起交流，实时答疑。
:::

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置（OpenCode v2.5.1、v2.6.5）</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `opencode auth` 全部 6 个子命令（`list`/`login`/`logout`/`export`/`import`/`switch`）与 `opencode models` 定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L189-L257) | 189-257 |
| `opencode auth list` 真实输出格式（`stored` / `environment`、`--format json`） | [`packages/cli/src/commands/handlers/auth/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/list.ts#L19-L51) | 19-51 |
| `opencode auth login` 交互流程与热门提供商排序 | [`packages/cli/src/commands/handlers/auth/login.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/login.ts#L21-L109) | 21-109 |
| Google 订阅与 API Key 登录入口（`v2.6.5`） | [`packages/core/src/plugin/provider/google-ai-plan.ts`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/core/src/plugin/provider/google-ai-plan.ts#L17-L22) / [`L109-L130`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/core/src/plugin/provider/google-ai-plan.ts#L109-L130) | 17-22 / 109-130 |
| SQLite `credential` 表结构与多账号激活/切换实现 | [`packages/core/src/credential/sql.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/credential/sql.ts#L5-L14) / [`packages/core/src/credential.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/credential.ts#L191-L262) | 5-14 / 191-262 |
| `opencode.db` 数据库路径与 `opencode debug paths db` | [`packages/cli/src/database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/database-path.ts#L1-L13) / [`packages/cli/src/commands/handlers/debug/paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) | 1-13 / 8-23 |
| v1 `auth.json` 自动迁移导入 SQLite 逻辑 | [`packages/core/src/database/migration/20260805200742_import_legacy_credentials.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/database/migration/20260805200742_import_legacy_credentials.ts#L34-L103) | 34-103 |
| 凭据连接优先级（已保存账号优先于环境变量，以及凭据覆盖配置文件密钥） | [`packages/core/src/integration.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/integration.ts#L418-L452) / [`packages/core/src/model-resolver.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model-resolver.ts#L341-L347) | 418-452 / 341-347 |
| TUI `/connect`（含 `login`/`auth` 别名）与 `/models` 斜杠命令 | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L931-L940) / [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1048-L1058) | 931-940 / 1048-1058 |
| `opencode.json` 的 `model` 字段格式（`provider/model#variant`）与 `opencode models` 输出 | [`packages/schema/src/config/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/model.ts#L18-L39) / [`packages/cli/src/commands/handlers/models.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/models.ts#L10-L25) | 18-39 / 10-25 |
| 官方 CLI 提供商认证、环境变量与 SQLite 存储文档 | [`services/site/src/docs/content/cli/providers.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/cli/providers.mdx#L68-L142) | 68-142 |

</details>
