---
title: "OpenCode 连接 Ollama 本地模型与 /models 不显示排查"
subtitle: 完全离线、完全免费
course: OpenCode 中文实战课
stage: 第一阶段
lesson: "1.4g"
duration: 25 分钟
practice: 10 分钟
level: 新手
description: "通过 ollama list 和 /api/tags 定位本地模型不显示的原因，核对 11434 端口、自动发现和自定义 Provider 配置。"
tags:
  - 模型
  - Ollama
  - 本地
  - 离线
  - 配置
prerequisite:
  - 1.2 安装
---

# 连接 Ollama（本地模型）

本地 Ollama 可以在自己的机器上运行已下载的模型。若项目有离线要求，还要核对实际模型端点、MCP 服务器和工具是否会访问外部服务。

在 **OpenCode v2.5.1** 中，接入本地 Ollama 比早期版本简单得多：

- **本机默认端口零配置直出**：内置的 `OllamaPlugin` 会自动探测本机 `http://127.0.0.1:11434` 上运行的所有对话模型，连 `opencode.json` 都不用手写。
- **纯配置文件 Provider 免 `/connect` 直接进入 `/models`（v2.4.1+）**：如果你要连接局域网/远程 Ollama，或者在 `opencode.json` 里自定义模型名与上下文窗口，写好保存后无需执行 `/connect` 登录，打开 `/models` 就能直接看到并切换。

---

## Ollama 下载好了，为什么 /models 看不到？ {#check-local}

在**运行 OpenCode 服务的机器**执行下面两条命令。Windows PowerShell 可把 `curl` 换成 `curl.exe`。

```bash
ollama list
curl -fsS http://127.0.0.1:11434/api/tags
```

1. 两边都没有目标模型时，先确认模型已下载到这台机器。
2. 命令行能看到模型但 HTTP 请求失败时，检查 Ollama 服务和监听端口。若 OpenCode 连的是另一台机器，回环地址指向那台机器。
3. 接口已返回模型时，再检查模型是否支持对话。OpenCode 会通过 `/api/show` 读取能力，只保留带 `completion` 能力的模型。等待下一轮发现，重新打开 `/models`，选择本地 Ollama 下的模型。

参考 [Ollama 模型列表接口](https://docs.ollama.com/api/tags)和 [OpenCode v2.6.6 的筛选逻辑](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/core/src/plugin/provider/ollama.ts#L48-L78)。

## 学完你能做什么

- 在完全离线、数据不出本机的环境使用 OpenCode 处理敏感数据
- 安装并验证 Ollama 是否正常工作
- 根据你的硬件挑一个合适的本地模型并下载
- 通过本机自动发现或 `opencode.json`（v2.5.1 原生配置键名）免 `/connect` 接入本地 Ollama，完成第一次对话

<!-- 📹 演示位：本地 Ollama + OpenCode 完成第一次对话 -->

---

## 你现在的困境

- 桌面上有很多敏感文件（财务数据、客户信息、个人隐私等），不想上传给第三方大模型
- 正在开发高保密等级的项目，代码和文档**绝对不能**离开公司电脑
- 对数据隐私有严格要求，即使大模型承诺不保存，也不想让任何数据出本机
- 网络环境受限，需要离线使用 AI 助手
- 输入 `/connect` 想找本地 Ollama，却只看到 **Ollama Cloud**，不知道下一步怎么做

---

## 什么时候用这一招

> 本地模型的核心价值：**隐私第一**

- 当你需要：
  - 处理敏感数据（财务报表、客户资料、个人隐私）
  - 开发保密项目（商业机密、专利代码、安全系统）
  - 保证数据不出本机（零信任原则、合规要求）

- 而且不想：
  - 把桌面文件、Excel 内容上传给第三方
  - 让项目代码离开你的电脑
  - 依赖网络连接才能使用 AI

::: tip 💡 本地模型 vs 云端模型
| 场景 | 本地模型（Ollama） | 云端模型 |
|-----|------------------|---------|
| 处理敏感 Excel 数据 | ✅ 数据不出本机 | ❌ 需要上传 |
| 开发保密项目 | ✅ 代码在本地处理 | ❌ 需要上传 |
| 日常开发任务 | ⚠️ 能力较弱 | ✅ 能力强 |
| 完全离线使用 | ✅ 支持 | ❌ 需要联网 |
:::

---

## 🎒 开始前的准备

- [ ] 完成了 [1.2 安装](./02-install)，能运行 `opencode --version`
- [ ] 你的硬盘至少有 10 GB 可用空间（模型文件会很快变大）
- [ ] 你大概知道自己机器的内存/显存规模（不知道也没关系，下面会按经验推荐）

---

## 核心思路

- **本地模型的核心优势是隐私与保密**：所有文件内容、代码和对话都在本机处理，不发往任何外部服务器。
- **为什么 `/connect` 里只有 Ollama Cloud？**  
  `/connect` 用于管理需要认证的外部集成（如 OAuth 或 API Key，凭证保存在本地 SQLite 数据库 `opencode.db` 中）。**Ollama Cloud**（`ollama-cloud`）是 Ollama 官方云端服务，需要 `OLLAMA_API_KEY`；而**本地 Ollama 不需要登录 `/connect`**。
- **两条本地接入方式都免 `/connect`**：
  1. 本机默认端口 `127.0.0.1:11434`：`OllamaPlugin` 会自动发现你下载好的对话模型并推送到 `/models`。
  2. 自定义地址/远程节点/显式声明模型：在 `opencode.json` 用 `providers` 配置好，OpenCode v2.4.1+ 会直接把纯配置文件 Provider 视为已连接，保存后热重载，打开 `/models` 就能用。
- **本地跑模型主要看内存/显存**：新手先用 7B/8B 跑通流程，再按硬件升级。写代码优先选 `*-coder` 且支持工具调用（`tools`）的模型，通用对话选 `llama`/`qwen`/`gemma`。

---

## 跟我做

### 第 1 步：安装 Ollama

**为什么**  
你需要一个本地模型运行时，它会在本机启动服务，OpenCode 才能连上。

::: code-group

```bash [macOS]
brew install ollama
```

```bash [Linux]
curl -fsSL https://ollama.com/install.sh | sh
```

```powershell [Windows]
# 从官网下载安装包
# https://ollama.com/download
```

:::

验证安装：

```bash
ollama --version
```

**你应该看到**：版本号输出（例如 `ollama version x.y.z`）。

---

### 第 2 步：选一个适合你硬件的模型并下载

**为什么**  
模型选太大，常见结果就是：下载很久、跑起来很慢、甚至直接内存/显存不够。

先记住一个选型规则（经验值，对新手够用）：

- **3B~8B**：入门/轻量，16 GB 内存的电脑也能跑
- **14B**：明显更强，通常需要 16 GB 显存或 32 GB 以上内存才更舒服
- **27B~32B**：高质量本地助手，建议 24 GB~32 GB 显存或 48 GB 以上内存
- **70B/72B**：本地“天花板”级别，通常需要 48 GB+ 显存（或多卡/CPU 混合 offload，速度会明显下降）

::: tip 下载大小 ≠ 运行占用
Ollama 模型页面显示的 GB 是“下载文件大小”。运行时还会额外占用 KV cache（上下文越长越吃内存/显存）。

建议至少预留 1.2~1.5 倍“下载大小”的可用内存/显存作为余量。
:::

**热门模型推荐（按用途）**：

- 通用对话（轻量）：`llama3.2:3b`（约 2.0 GB 下载）
- 通用对话（更强）：`llama3.1:8b`（约 4.9 GB 下载）
- 中文/通用能力：`qwen2.5:7b`（约 4.7 GB 下载）、`qwen2.5:14b`（约 9.0 GB 下载）
- 编程优先：`qwen2.5-coder:7b`（约 4.7 GB 下载）、`qwen2.5-coder:14b`（约 9.0 GB 下载）、`qwen2.5-coder:32b`（约 20 GB 下载）
- 其他常用：`gemma2:9b`（约 5.4 GB 下载）、`mistral:7b`（约 4.4 GB 下载）

**按硬件直接选（经验推荐）**：

| 你的硬件 | 推荐参数规模 | 推荐模型（举例） |
|---|---|---|
| MacBook（Apple Silicon）16 GB 统一内存（例如 M4 16 GB） | 3B~8B | `llama3.2:3b` / `llama3.1:8b` / `qwen2.5-coder:7b` |
| 独显 16 GB 显存（例如 16 GB VRAM 的 NVIDIA/AMD） | 7B~14B | `qwen2.5-coder:14b` / `qwen2.5:14b` / `gemma2:9b` |
| 独显 24 GB 显存 | 14B~32B | `qwen2.5-coder:32b` / `qwen2.5:32b` / `gemma2:27b` |
| 独显 32 GB 显存（以 RTX 5090 32 GB 为例） | 32B | `qwen2.5-coder:32b` / `qwen2.5:32b` |
| 独显 48 GB+ 显存 | 70B/72B | `llama3.1:70b` / `qwen2.5:72b` |

::: warning 关于“5090 能跑多少 B”
关键不是型号，而是你的 **显存大小**。

如果你的 5090 是 24 GB~32 GB 显存，一般更适合优先跑 32B 这一档；70B/72B 往往需要 48 GB+ 显存，或者用 CPU 混合 offload（能跑但会慢）。
:::

开始下载（任选其一，建议先跑通流程）：

```bash
# 编程优先（推荐）
ollama pull qwen2.5-coder:7b

# 通用对话
ollama pull llama3.1:8b

# 更轻量
ollama pull llama3.2:3b
```

**你应该看到**：类似 `pulling manifest ... success` 的下载过程与成功提示。

---

### 第 3 步：启动 Ollama 服务

**为什么**  
OpenCode 需要通过本地 HTTP 服务和 Ollama 通信。

在终端运行：

```bash
ollama serve
```

**你应该看到**：出现 `Listening on 127.0.0.1:11434`（如果系统已以后台服务方式自动运行 Ollama，跳过重复启动即可）。

---

### 第 4 步：在 OpenCode 中接入本地 Ollama（二选一）

#### 方案 A：本机默认端口零配置自动发现（最省事）

如果你就在当前电脑的默认地址 `http://127.0.0.1:11434` 运行 Ollama，**不需要改任何配置文件**。

OpenCode v2.5.1 内置的 `OllamaPlugin` 会自动执行以下工作：

1. 后台每 **30 秒**轮询一次 `/api/tags`，并用 `/api/show` 读取每个模型的元数据
2. 自动过滤掉纯向量模型（如 `nomic-embed`），只保留具备 `completion` 能力的对话模型
3. 自动识别每个模型是否支持工具调用（`tools`）、图像输入（`vision`）及上下文窗口长度（`*.context_length`）
4. 直接将 `Ollama` 设为可用状态（`activation: "enabled"`），自动出现在 `/models` 列表里

直接跳到第 5 步即可开始对话！

---

#### 方案 B：在 `opencode.json` 中手动配置（远程 Ollama / 自定义参数 / 其他本地兼容服务）

遇到以下情况时，用 `opencode.json` 配置最灵活：

- Ollama 跑在局域网主机、远程服务器、自定义端口或反向代理后面
- 想给本地模型自定义显示名、手动限制上下文长度（`limit.context` / `limit.output`）或覆盖能力声明
- 想把任意无 API Key 的本地 OpenAI 兼容服务接入 OpenCode

::: info ✨ v2.4.1 新特性：纯配置文件 Provider 免 `/connect` 直接进入 `/models`
在早期版本中，如果你没用 `/connect` 登录过任何云端账号、只在 `opencode.json` 里声明了本地 Provider，打开 `/models` 会误判为「未连接提供商」而弹出免费模型引导页。

从 **OpenCode v2.4.1** 起，只要你在 `opencode.json` 的 `providers` 里配置了 Provider 及其非废弃模型，OpenCode 就会自动将其视为已连接，**无需执行 `/connect`**，侧边栏引导卡片会自动收起，输入 `/models` 直接列出并切换你的本地模型。
:::

**把配置写到哪里？（推荐二选一）**

- 全局：`~/.config/opencode/opencode.json`（或 `.jsonc`，所有项目通用）
- 项目级：当前项目根目录的 `opencode.json` 或 `.opencode/opencode.json`（只对当前项目生效；更多规则见 [5.1a 配置基础](/5-advanced/01a-config-basics)）

不确定 OpenCode 当前在读哪个配置目录时，运行：

```bash
opencode debug paths
```

**示例 1：完整本地 Ollama 配置（OpenCode v2.5.1 原生键名，可直接复制）**

```json
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "ollama": {
      "name": "Ollama (local)",
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": {
        "baseURL": "http://127.0.0.1:11434/v1"
      },
      "models": {
        "qwen2.5-coder:7b": {
          "name": "Qwen2.5 Coder 7B (local)",
          "limit": {
            "context": 32768,
            "output": 8192
          }
        },
        "llama3.1:8b": {
          "name": "Llama 3.1 8B (local)"
        },
        "llama3.2:3b": {
          "name": "Llama 3.2 3B (local)"
        }
      }
    }
  }
}
```

**示例 2：极简写法（仅指定远程/代理地址，继续复用自动模型发现）**

如果 Ollama 跑在局域网或反向代理上，只想改地址（以及可选的 Bearer 鉴权）而不想手动一个个列模型，只需写 `settings`：

```json
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "ollama": {
      "settings": {
        "baseURL": "http://192.168.1.50:11434/v1",
        "apiKey": "{env:OLLAMA_PROXY_TOKEN}"
      }
    }
  }
}
```

`OllamaPlugin` 会自动读取 `providers.ollama.settings.baseURL`（并自动剥离末尾的 `/v1` 或 `/api` 去请求 `/api/tags` 和 `/api/show`），把远程 Ollama 上的所有对话模型同步到 `/models`。

::: details 旧版 v1 配置键名（provider / npm / options）还能用吗？
**完全兼容。** OpenCode v2.5.1 的配置规范化器（`ConfigNormalize`）会自动识别并迁移旧版 v1 写法，已有旧配置文件的用户升级后不必马上重写：

| 旧版 v1 键名（自动兼容） | OpenCode v2.5.1 原生键名（推荐） | 说明 |
|------------------------|-------------------------------|------|
| `provider` | `providers` | 顶层提供商映射表 |
| `npm: "@ai-sdk/openai-compatible"` | `package: "@opencode/ai/providers/openai-compatible"` | 原生内置驱动路径（旧 npm 名会自动重写） |
| `options`（含 `options.baseURL`） | `settings`（含 `settings.baseURL`） | 提供商与模型运行时设置 |
| `models.<id>.modalities` / `tool_call` | `models.<id>.capabilities` | 输入输出模态与工具能力声明 |

注意：新建配置请直接用 v2.5.1 原生键名，**不要在同一个文件中对同一个 provider ID 同时写 `provider` 和 `providers`**（存在冲突时规范化器会以原生 `providers` 为准并产生冲突诊断）。
:::

::: tip 三个容易忽略的点
1. 手动声明 `models` 时，key（例如 `qwen2.5-coder:7b`）必须和你 `ollama pull` 下来的模型名一致。
2. 写进 `opencode.json` 只是在 OpenCode 里声明或覆盖模型配置，不会帮你下载模型文件；下载仍然要靠 `ollama pull ...`。
3. 你手写的 `name` / `limit` / `capabilities` 优先级高于自动发现：配置覆盖在插件链的最后一步生效，即使 `OllamaPlugin` 随后发现了同名模型，也不会把它们冲掉。
:::

**你应该看到**：保存 `opencode.json` 后，OpenCode 会监听文件变化**自动热重载**，无需重启；如果界面未立即刷新，在输入框输入 `/reload` 即可强制重载。

---

### 第 5 步：选择本地模型并发送第一句话

如果还没启动 OpenCode，新开终端运行：

```bash
opencode
```

在输入框输入：

```text
/models
```

直接选择 **Ollama**（或你自定义的 `Ollama (local)`）分组下的模型，然后发送：

```text
你好，请介绍一下你自己
```

**你应该看到**：模型开始输出回复（本地模型首次加载进显存/内存会花几秒钟，随后开始流式输出）。如果你想把本地 Ollama 模型设为默认模型，也可以在 `opencode.json` 顶层加一行 `"model": "ollama/qwen2.5-coder:7b"`。

<!-- 📹 操作演示：从下载模型到第一次对话 -->

---

<AdInArticle />

## 为什么要用本地模型？

> 本地模型 vs 云端模型：选对场景很重要

### 本地模型的两大核心价值

**1. 隐私保护：数据完全不出本机**

使用本地模型时，你的所有数据（包括文件内容、代码、对话历史）都在你自己的电脑上处理，不会发送到任何第三方服务器。

**典型使用场景：**
- 处理敏感的 Excel 数据（财务报表、客户资料、工资单等）
- 分析桌面文件和文件夹（包含个人隐私或商业机密）
- 整理个人文档（身份证号、银行信息、健康记录等）

::: warning ⚠️ 为什么这点很重要
即使大模型服务商承诺"不保存你的数据"，但数据确实**传输到了他们的服务器**。对于严格合规要求（如金融、医疗、政府）的场景，这可能违反规定。
:::

**2. 项目保密：代码绝不离开本机**

开发高保密等级项目时，使用本地模型可以确保代码和文档永远在你的电脑上处理。

**典型使用场景：**
- 开发商业机密项目（未公开的产品、专利技术）
- 安全相关开发（安全工具、加密系统、防护系统）
- 客户委托项目（签署了保密协议，代码不能外传）
- 企业内部项目（源代码包含内部机密）

::: tip 💡 什么时候必须用本地模型
如果任何一条符合，**强烈建议使用本地模型**：
- ✅ 项目有保密协议或合规要求
- ✅ 代码涉及专利技术或商业机密
- ✅ 数据涉及个人隐私（身份证、银行卡、医疗记录）
- ✅ 数据属于客户或合作伙伴（需要保密）
- ✅ 公司安全政策禁止数据上传外部服务
:::

### 本地模型的局限性

本地模型虽然隐私好，但也有局限性：

| 方面 | 本地模型 | 云端模型 |
|-----|---------|---------|
| **隐私安全** | ⭐⭐⭐⭐⭐ 数据不出本机 | ⭐⭐ 数据需要上传 |
| **模型能力** | ⭐⭐⭐ 相对较弱 | ⭐⭐⭐⭐⭐ 能力更强 |
| **响应速度** | ⭐⭐ 取决于硬件 | ⭐⭐⭐⭐⭐ 更快 |
| **使用成本** | ⭐⭐⭐⭐⭐ 免费（需要硬件） | ⭐⭐ 需要付费 |
| **网络要求** | ⭐⭐⭐⭐⭐ 可离线 | ⭐ 需要联网 |

::: tip 💡 推荐使用策略
**对于大多数用户：**
- 敏感数据、保密项目 → 本地模型
- 日常开发、非敏感任务 → 云端模型（能力更强）

**混合使用策略：**
1. 先用本地模型处理敏感部分
2. 再用云端模型处理非敏感部分（如果需要）
:::

---

## 检查点 ✅

- [ ] `ollama --version` 能输出版本号
- [ ] `ollama serve` 正在监听 `127.0.0.1:11434`（或你配置的远程地址）
- [ ] 无需执行 `/connect`，OpenCode 里输入 `/models` 就能看到 `Ollama` 和你的本地模型
- [ ] 发送一句话能收到回复

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
|-----|-----|-----|
| `/connect` 里只有 Ollama Cloud | `/connect` 面向需要 API Key/OAuth 登录的外部集成，Ollama Cloud 是云端服务 | 本地 Ollama 无需 `/connect`；确保 `ollama serve` 运行或按第 4 步配好 `opencode.json`，直接进 `/models` 选模型 |
| `/models` 里看不到刚 `ollama pull` 的模型 | 还在 30 秒轮询间隔内，或下载的是纯 embedding 模型（无 `completion` 能力） | 稍等片刻或输入 `/reload`；确认模型是对话/编程模型（`nomic-embed` 等向量模型会被自动过滤） |
| 改了 `opencode.json` 但 `/models` 没更新 | JSON 语法错误、配置文件放错目录，或新旧键名（`provider` 与 `providers`）冲突 | 运行 `opencode debug paths` 确认路径；检查 JSON 格式且不要混写新旧键名；在界面执行 `/reload` |
| `connection refused` | Ollama 服务没启动，或端口/地址不匹配 | 运行 `ollama serve`，检查 `settings.baseURL` 是否与实际监听地址一致 |
| 下载很慢 | 网络问题或镜像源慢 | 换个时间段重试；先下小模型（3B/7B） |
| 一跑就卡死/报内存不足 | 模型太大或上下文窗口开得过高 | 换小一档模型（例如 14B → 7B/8B；32B → 14B），或在 `models.<id>.limit.context` 调低上下文上限（参考 [5.20 上下文压缩](/5-advanced/20-compaction)） |
| 回复特别慢 | 在跑 CPU / 显存溢出 offload / 首次加载 | 关掉占用显存大的应用；换小模型；首次加载慢属于正常现象 |
| 端口被占用 | 已有 `ollama serve` 或桌面版 Ollama 在后台运行 | 不要重复启动；保留一个服务进程即可 |

::: warning Ollama 的注意事项
1. 使用本地模型前，确保 Ollama 服务正在运行（后台常驻或手动 `ollama serve`）
2. 小参数本地模型在复杂工具调用和多文件重构上弱于云端旗舰模型，建议结合任务场景按需切换
3. 推理时电脑发热、风扇提速是正常的
:::

---

## 本课小结

你学会了：

1. 理解本地模型的核心价值：**隐私保护和项目保密**
2. 安装 Ollama 并按硬件选型下载适合的本地模型
3. 零配置自动发现本机 Ollama，或用 **v2.5.1 原生配置键名**（`providers` / `package` / `settings`）配置远程与自定义本地模型
4. 了解 **v2.4.1+** 纯配置文件 Provider 免 `/connect` 直接进入 `/models` 与配置热重载机制

---

## 下一课预告

> 你已经跑通本地模型路线了。接下来进入第一阶段的最后一课：自动更新。

::: tip 快速预览
OpenCode 默认会自动更新，通常不用管它。想知道更多？→ [1.5 自动更新](./05-update)（或回到 [1.4 总览](./04-connect) 对比其他模型方案）
:::

::: tip 遇到问题？
本地模型加载慢？[加入社群](/community)，和 2000+ 同路人一起交流，实时答疑。
:::

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
|------|---------|------|
| 内置 `OllamaPlugin`（默认 `http://127.0.0.1:11434`、`/api/tags` + `/api/show` 自动探测能力与上下文） | [`packages/core/src/plugin/provider/ollama.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/ollama.ts#L44-L92) | 44-92 |
| 本地 Provider 发现引擎（30s 轮询、`config.updated` 热重载与 `activation: "enabled"`）与读取 `providers.<id>.settings` 的 `foldSettings()` | [`packages/core/src/plugin/provider/local.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/local.ts#L30-L194) / [`#L230-L253`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/local.ts#L230-L253) / [`configured.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/configured.ts#L14-L18) | 30-194, 230-253, 14-18 |
| 内置 `@opencode/ai/providers/openai-compatible` 驱动与 `activation === "enabled"` 免认证可用判定 | [`packages/core/src/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/provider.ts#L143) / [`#L498-L520`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/provider.ts#L498-L520) | 143, 498-520 |
| `Model.Service` 从可用 Provider 快照构建 `/models` 模型列表 | [`packages/core/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model.ts#L148-L150) / [`#L244-L307`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model.ts#L244-L307) | 148-150, 244-307 |
| `ConfigProviderPlugin` 合并 `opencode.json` 中的 `providers` 并设置 `activation = "enabled"` | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/provider.ts#L68-L158) / [`#L195-L221`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/provider.ts#L195-L221) | 68-158, 195-221 |
| 配置覆盖的生效顺序：`ProviderPlugins`（含 `OllamaPlugin`）在 `pre` 组，`ConfigProviderPlugin` 排在 `post` 组靠后，手写的 `name` / `limit` / `capabilities` 不会被自动发现结果冲掉 | [`packages/core/src/plugin/internal.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/internal.ts#L230) / [`#L284`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/internal.ts#L284) / [`packages/core/src/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider.ts#L37-L70) / [`config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/provider.ts#L113-L156) | 230, 284, 37-70, 113-156 |
| v2.4.1 纯配置文件 Provider 免 `/connect` 判定为已连接（TUI 判定与桌面端 `anyConnection` 对齐，并据此收起侧边栏引导卡片） | [`packages/tui/src/util/connected-provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/util/connected-provider.ts#L5-L15) / [`use-connected.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/use-connected.tsx#L6-L16) / [`dialog-model.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-model.tsx#L63-L70) / [`sidebar/footer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/sidebar/footer.tsx#L15-L23) / [`providers.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/providers/catalog/providers.ts#L91-L101) | 5-15, 6-16, 63-70, 15-23, 91-101 |
| v2.5.1 原生配置 Schema（`$schema`、`providers`、`package`、`settings`、`models`、`limit`）与顶层 `model` 的 `provider/model` 写法 | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L27-L36) / [`#L120`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L120) / [`provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L54-L126) / [`model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/model.ts#L18-L30) | 27-36, 120, 54-126, 18-30 |
| 旧版 v1 键名（`provider` / `npm` / `options` / `modalities`）自动兼容迁移，以及 `mergeMaps` 的冲突规则（同键取原生值并给出 `conflict` 诊断） | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L181-L190) / [`#L613-L641`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L613-L641) / [`#L819-L831`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L819-L831) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L120-L265) / [`aisdk-native.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/aisdk-native.ts#L117-L138) | 181-190, 613-641, 819-831, 120-265, 117-138 |
| 配置文件发现路径、`opencode debug paths` 命令、`{env:VAR}` 变量替换与 `/reload` 斜杠命令 | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/discovery.ts#L13-L186) / [`paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) / [`variable.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/variable.ts#L27-L29) / [`app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1133) | 13-186, 8-23, 27-29, 1133 |

**关键常量与函数**：
- `OllamaPlugin`（ID：`opencode.provider.ollama`）：默认探测地址 `http://127.0.0.1:11434`，自动剥离 `/v1` 或 `/api` 后缀，轮询间隔 `30 seconds`
- `hasConnectedProvider()`：v2.4.1 起从「只看集成连接」扩展为「或存在非 `opencode`、带非废弃模型的已列出 Provider（例如仅在配置中声明）」，与桌面端 `anyConnection()` 判定对齐
- `ConfigNormalize.normalize()` / `ConfigMigrateV1.migrateProvider()` / `AISDKNative.rewrite()`：v1 到 v2.5.1 原生配置键与驱动路径自动兼容链路

**版本归属（按相邻 tag 对比核实）**：免 `/connect` 判定来自 v2.4.1。`git diff v2.4.0 v2.4.1` 显示 `hasConnectedProvider` 在这一版新增了模型维度判断，`use-connected.tsx` 同步改为传入 `{ integrations, providers, models }`；桌面端 `anyConnection()` 在 v2.4.0 已是同等逻辑。

</details>
