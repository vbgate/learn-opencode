---
title: 第三方中转（Claude Code 兼容）
subtitle: baseURL（.../v1）+ API Key（二选一）
course: OpenCode 中文实战课
stage: 第一阶段
lesson: "1.4f"
duration: 15 分钟
practice: 5 分钟
level: 新手
description: 使用第三方中转/网关连接 Anthropic 兼容接口，在 OpenCode v2.5.1 中使用 Claude 模型，并说明 OpenCode v2.2.3+ 原生 Claude Agent 方案与配置键兼容性。
tags:
  - 模型
  - Claude
  - Anthropic
  - 中转
  - baseURL
prerequisite:
  - 1.2 安装
---

# 第三方中转（Claude Code 兼容）

::: tip 如果你有官方 Claude Code 订阅，现在无需手配中转！
从 **OpenCode v2.2.3+** 起，OpenCode 已原生内置 **Claude Agent** 提供商：只要本机安装了 Claude Code 并执行过 `claude auth login`，在 OpenCode 里输入 `/connect` 选择 **Claude Agent** 就能直接复用本地登录态，**不需要手动配置任何中转站或提取 Token**。

👉 前往 [1.4e 连接 Claude（Claude Agent / Anthropic）](/1-start/04e-claude) 查看原生接入步骤。

如果你使用的是国内第三方中转商或企业自建网关（手头只有 `baseURL` + `API Key`），继续按本页配置即可。
:::

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/1-start/claudecode-relay-notes.mini.webp"
     alt="第三方中转（Claude Code 兼容）学霸笔记"
     data-zoom-src="/images/1-start/claudecode-relay-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

这一页只做一件事：把「宣称兼容 Claude Code / Anthropic Messages 协议」的第三方中转，接到 OpenCode 里。

## 学完你能做什么

你将完成 3 件事：

1. 在 `opencode.json` 配一个独立 provider（例如 `claudecode-relay`），把 `baseURL` 指到中转的 `.../v1`
2. 配置 API Key（**二选一**：写在 `opencode.json` 或通过 `opencode auth login` 存入 OpenCode 凭证库）
3. 在 `/models` 里选择模型并发一句话验证

---

## 🎒 开始前的准备

- [ ] 完成了 [1.2 安装](./02-install)，能运行 `opencode`
- [ ] 你已经从中转服务拿到了 `baseURL` 和 `API Key`

从中转服务拿到两样东西：

1. **baseURL**：中转给你的接口地址
2. **API Key**：通常形如 `sk-...` 或 `k-...`

baseURL 的填写规则（常见两种给法）：

1. 对方给到 `/v1` 就原样填：例如 `https://url.com/v1`
2. 只给域名就补 `/v1`：例如 `https://url.com` → `https://url.com/v1`

> 提示：很多 Claude / Anthropic 兼容中转的消息接口路径包含 `.../v1/messages`，可用于排查 `baseURL` 是否少了 `/v1`。

---

## 跟我做

### 第 1 步：在 `opencode.json` 配置一个独立 provider

编辑全局配置文件 `~/.config/opencode/opencode.json`（也支持 `opencode.jsonc`，或在项目根目录放 `opencode.json` / `.opencode/opencode.json`；保存后 OpenCode 会自动热加载，无需重启，也可以用 `/reload` 手动重载）。

下面使用 **OpenCode v2.5.1 原生配置键** 添加一个自定义提供商（这里用 `claudecode-relay` 作为 provider ID）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "claudecode-relay": {
      "package": "@opencode/ai/providers/anthropic-compatible",
      "settings": {
        "baseURL": "https://url.com/v1"
      },
      "models": {
        "claude-sonnet-4-6": {
          "name": "中转站的 Sonnet 4.6",
          "limit": {
            "context": 200000,
            "output": 64000
          },
          "capabilities": {
            "input": ["text", "image"],
            "output": ["text"]
          },
          "settings": {
            "thinking": {
              "type": "enabled",
              "budgetTokens": 16000
            }
          }
        }
      }
    }
  }
}
```

说明：

- `package` 用来告诉 OpenCode 按哪种协议驱动发请求。Claude / Anthropic Messages 兼容中转推荐直接写内置原生包 `@opencode/ai/providers/anthropic-compatible`（支持标准 `x-api-key` 和 `authToken` 两种鉴权头）。如果你删掉这行，OpenCode 无法按 Anthropic 协议发请求，会直接失败。
- `models` 下的键名（如 `claude-sonnet-4-6`、`claude-opus-4-6` 或中转商提供的带日期 ID 如 `claude-opus-4-5-20251101`）**既是**你在 OpenCode 里看到的模型 ID，**也是**默认发给中转商 API 的模型名，请严格与中转站文档保持一致。
- `models.<key>.name` 是显示名称，可以随便写成方便辨认的中文（如「中转站的 Sonnet 4.6」）。
- `limit.context` 和 `limit.output` 定义模型的上下文窗口和最大输出长度。**如果不配置，默认值为 0，会导致自动压缩功能失效**。常见 Claude 模型参考值如下（具体上限以中转商实际通道为准）：

| 模型 | context（参考） | output（参考） |
|-----|----------------|---------------|
| `claude-sonnet-5-5` / `claude-opus-5-5` | 200000（或 1000000） | 64000（或 128000） |
| `claude-sonnet-4-6` / `claude-opus-4-6` | 200000（或 1000000） | 64000（或 128000） |
| `claude-opus-4-5-20251101` / `claude-sonnet-4-5` | 200000 | 64000 |

> 💡 想了解上下文压缩机制和 `limit` 参数的作用，请参阅 [5.20 上下文压缩](/5-advanced/20-compaction)。

::: details 旧版 v1 配置写法兼容吗？（provider / npm / options / modalities）
**兼容。** OpenCode v2.5.1 的配置规范化器（`ConfigNormalize`）会自动兼容并迁移旧版写法，如果你之前已经配好了旧文件，升级到 v2.5.1 后仍可继续使用，不必着急重改：

| 旧版 v1 键名（仍兼容） | OpenCode v2.5.1 原生键名（推荐） |
|----------------------|-------------------------------|
| `provider` | `providers` |
| `npm: "@ai-sdk/anthropic"` | `package: "@opencode/ai/providers/anthropic-compatible"` |
| `options`（provider 层与模型层） | `settings` |
| `models.<id>.modalities` | `models.<id>.capabilities` |

新建配置建议直接用上面示例的 v2.5.1 原生写法，避免混用新旧键名。
:::

### 可选：需要读图 / 读 PDF 时，`capabilities` 要写在模型层

在 OpenCode v2.5.1 中，自定义模型的 `capabilities.input` 默认已包含 `["text", "image"]`。如果你要显式声明图片或 PDF 输入，请把 `capabilities` 写在 `models.<modelID>.capabilities`，不要写到 provider 层，也不要塞进 `settings`。

✅ 正确（会生效）：

```jsonc
{
  "providers": {
    "claudecode-relay": {
      "models": {
        "claude-sonnet-4-6": {
          "capabilities": {
            "input": ["text", "image", "pdf"],
            "output": ["text"]
          },
          "settings": {
            "thinking": {
              "type": "enabled",
              "budgetTokens": 16000
            }
          }
        }
      }
    }
  }
}
```

❌ 常见错误：

- `providers.claudecode-relay.capabilities`（层级太浅，不生效/校验报错）
- `providers.claudecode-relay.models.<modelID>.settings.capabilities`（层级太深，不会识别为能力声明）

---

<AdInArticle />

### 第 2 步：配置 API Key（**二选一**）

你只需要选下面一种方式配置 Key：

#### 方案 1：把 Key 写在 `opencode.json`（最简单）

##### 方式 A：直接写 Key（最快）

```jsonc
{
  "providers": {
    "claudecode-relay": {
      "settings": {
        "baseURL": "https://url.com/v1",
        "apiKey": "你的API Key"
      }
    }
  }
}
```

如果中转站要求使用 `Authorization: Bearer <token>` 而不是 `x-api-key` 请求头，把 `apiKey` 换成 `authToken` 即可（不要同时写两个）。

::: warning 安全提示
直接写 Key 会明文保存在配置文件里。如果出于安全考虑，建议用方式 B 或方案 2。
:::

##### 方式 B：用环境变量（更安全）

如果你不想把 Key 明文写在配置文件里，可以用 `{env:...}` 占位符：

```jsonc
{
  "providers": {
    "claudecode-relay": {
      "settings": {
        "baseURL": "https://url.com/v1",
        "apiKey": "{env:CLAUDECODE_RELAY_API_KEY}"
      }
    }
  }
}
```

然后在你的 shell 配置文件（`~/.bashrc` 或 `~/.zshrc`）里添加：

```bash
export CLAUDECODE_RELAY_API_KEY="你的API Key"
```

保存后运行 `source ~/.zshrc`（或 `~/.bashrc` / 重启终端）使环境变量生效。

#### 方案 2：把 Key 存到 OpenCode 凭证库

只要你在第 1 步把 `claudecode-relay` 写进 `opencode.json` 并保存，OpenCode v2.5.1 就会自动把它注册为一个可登录集成（不再需要选旧版的 `Other`）。

直接在终端运行：

```bash
opencode auth login claudecode-relay
```

（或者在 OpenCode 界面里输入 `/connect`，搜索 `claudecode-relay`）并粘贴你的 API Key 回车确认。

OpenCode v2 会把凭证写入本地 SQLite 数据库（不再是旧版 v1 的 `auth.json`）。你可以用下面命令确认已生效的凭证：

```bash
opencode auth list
```

::: warning 重要：不要两边都写
为了避免出现「明明改了 Key 却没生效」的困惑，建议只保留一种方式：

- 如果你选了方案 1（`opencode.json` 里写了 `settings.apiKey`），就不要再对 `claudecode-relay` 执行 `opencode auth login`。
- 如果你选了方案 2（通过 `opencode auth login` / `/connect` 保存），就不要在 `opencode.json` 里再写 `settings.apiKey`。

原因：在 OpenCode v2.5.1 中，只要存在通过 `opencode auth login` 保存的凭证，解析请求时会**优先使用凭证库里的 Key**，覆盖 `settings.apiKey`。
:::

---

### 第 3 步：选择模型并验证

启动 OpenCode（如果已经开着，保存配置会自动生效，也可执行 `/reload`）：

```bash
opencode
```

输入：

```text
/models
```

选择 `claudecode-relay/claude-sonnet-4-6`（或你配置的模型 ID），然后发送一句话验证：

```text
你好，请简单介绍一下你自己
```

---

## 检查点 ✅

- [ ] `/models` 里能看到 `claudecode-relay/...` 并成功选择
- [ ] 发送消息能收到 AI 回复

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
|-----|------|------|
| 404 / Not Found | `baseURL` 写错了 | 优先检查 `baseURL` 是否应为 `.../v1`，并确认它能拼出 `.../v1/messages` |
| 401 / Unauthorized | Key 无效、没权限，或鉴权头不匹配 | 检查 Key 和余额；如果中转要求 Bearer Token，把 `apiKey` 改为 `authToken` |
| 选了模型就报错 | 模型名不支持 | 检查配置的模型键名是否和中转商提供的模型名完全一致 |
| 改了 `opencode.json` 的 `apiKey` 却没生效 | 同时用 `opencode auth login` 存过旧 Key | 运行 `opencode auth logout claudecode-relay` 删除旧凭证，或统一改用方案 2 |
| 图片无法输入 | `capabilities` 层级写错或未包含 `image` | 写在模型层：`models.<modelID>.capabilities.input` 包含 `"image"` |

---

## 同时配置多个中转商

OpenCode 支持同时配置多个中转商，你可以在 `providers` 下添加多个独立的 provider：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "relay-a": {
      "package": "@opencode/ai/providers/anthropic-compatible",
      "settings": {
        "baseURL": "https://relay-a.com/v1",
        "apiKey": "{env:RELAY_A_API_KEY}"
      },
      "models": {
        "claude-opus-4-6": {
          "name": "A 中转的 Opus 4.6",
          "limit": {
            "context": 200000,
            "output": 64000
          }
        }
      }
    },
    "relay-b": {
      "package": "@opencode/ai/providers/anthropic-compatible",
      "settings": {
        "baseURL": "https://relay-b.com/v1",
        "apiKey": "{env:RELAY_B_API_KEY}"
      },
      "models": {
        "claude-sonnet-4-6": {
          "name": "B 中转的 Sonnet 4.6",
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

配置后在 `/models` 里可以看到：
- `relay-a/claude-opus-4-6`
- `relay-b/claude-sonnet-4-6`

**使用场景**：
- 不同中转商价格/速度不同，按需切换
- 一个中转商挂了，快速切到另一个
- 测试对比不同中转商的稳定性

---

## 补充说明：为什么不建议直接改 `providers.anthropic`

你当然可以把中转写到 `providers.anthropic`，但不建议这么做：

- 会把你原本的官方 `anthropic` 配置一并指向中转，不利于后续切回官方 API 或对比排查
- 更容易在 `opencode auth login` 时把中转 Key 存到官方 `anthropic` 集成下，后续切换账号会很混乱

用一个独立 provider ID（例如本章的 `claudecode-relay`）能把中转配置与官方 `anthropic`、`claude-agent` 配置完全隔离开。

---

## 下一步

- 回到 [1.4 总览](./04-connect) 选择下一条路线，或进入 [2.1 界面与基础操作](../2-daily/01-interface)

::: tip 遇到问题？
中转配置卡住了？[加入社群](/community)，和 2000+ 同路人一起交流，实时答疑。
:::

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
|------|---------|------|
| 配置文件发现路径（`~/.config/opencode/opencode.json(c)` 及项目配置） | [`packages/core/src/config/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/discovery.ts#L13-L186) | 13-186 |
| v2 原生 `providers` 配置 Schema | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L75-L126) | 75-126 |
| v1 `provider` / `npm` / `options` / `modalities` 自动兼容迁移 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L181-L190) / [`migrate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/v1/config/migrate.ts#L120-L265) | 181-190, 120-265 |
| 自定义 provider 自动注册集成与 `opencode auth login` 入口 | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/provider.ts#L36-L56) | 36-56 |
| 内置 `@opencode/ai/providers/anthropic-compatible` 驱动（`apiKey` / `authToken`） | [`packages/ai/src/providers/anthropic-compatible.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/providers/anthropic-compatible.ts#L9-L30) | 9-30 |
| 凭证库优先于 `settings.apiKey` 的解析顺序 | [`packages/core/src/model-resolver.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model-resolver.ts#L341-L348) | 341-348 |
| `{env:VAR}` 与 `{file:path}` 配置变量替换 | [`packages/core/src/config/variable.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/variable.ts#L27-L52) | 27-52 |

</details>
