---
title: "5.21 思考深度与推理变体配置"
subtitle: "用 variants 与推理档位精细控制大模型思考深度"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.21"
duration: "20 分钟"
practice: "15 分钟"
level: "进阶"
description: "学习 OpenCode v2.5.1 思考深度与推理变体配置：用 providers.<id>.models.<m>.variants 数组定制档位，掌握 Ctrl+T、/models 与 -m provider/model#variant 用法及思考块折叠开关。"
tags:
  - "配置"
  - "模型"
  - "思考深度"
  - "Variants"
  - "快捷键"
  - "OpenCode v2"
prerequisite:
  - "5.1a 配置基础"
---

# 5.21 思考深度与推理变体配置

> 把「思考深度」当成挡位：简单改个文案用浅思考省时间，排查复杂 Bug 切深思考保质量。

## 学完你能做什么

- 理解 OpenCode `v2.5.1` 的推理变体（Variants）架构，以及 `capabilities.reasoning` 自动生成档位的规则
- 在 `opencode.json` 的复数 **`providers.<id>.models.<m>.variants`** 数组中自定义、覆盖或重置推理档位
- 在 TUI 中用 <kbd>Ctrl</kbd>+<kbd>T</kbd>、`/models` 自动弹窗与 `/variants` 快速切换档位
- 在 CLI 中用 `opencode run -m provider/model#variant` 与 `--thinking` 精确控制单次运行的思考深度与输出
- 在 `~/.config/opencode/cli.json` 中控制思考内容的默认展开/折叠，并为 `session.toggle.thinking` 绑定快捷键

---

## 你现在的困境

- 同一个模型，简单问题想秒回、架构难题想让它多想一会儿，但不知道怎么快速切档
- 照旧教程写单数 `provider` 和对象式 `variants: { high: { disabled: true } }`，在 v2 里发现和实际行为对不上
- 在终端里看不见 AI 的思考过程，或者想按一个快捷键随时展开/折叠思考块，找不到入口
- 接了第三方中转站，不确定推理参数该写进 `settings` 还是 `body`

---

## 什么时候用这一招

- 当你需要：把同一个模型的「思考深度」做成可随时切换的挡位，并固定给命令行脚本或特定 Agent 使用
- 而且不想：每次换任务都手动改配置文件或换一个模型 ID

---

## 🎒 开始前的准备

- [ ] 完成了 [5.1a 配置基础](./01a-config-basics)（了解 `opencode.json` 与 `~/.config/opencode/cli.json` 的分工）
- [ ] 已能正常启动 OpenCode，并至少连接了一个支持推理能力的模型（如 Anthropic Claude、OpenAI GPT-5/o3 或 Google Gemini）

---

## 核心思路

OpenCode `v2.5.1` 把思考深度统一抽象为 **模型变体（Variants）**：

1. **自动推导内置档位**：OpenCode 根据模型元数据里的 `capabilities.reasoning`（`toggle` / `effort` / `budget`）和所属厂商协议，由 `Variant.resolve()` 自动生成默认变体列表
2. **模型级叠加配置**：在 `opencode.json` 的 `providers.<id>.models.<m>.variants` 数组中，你可以叠加或新增自己的变体；每个变体支持 `settings`、`headers`、`body` 三层覆盖
3. **随处可选**：TUI 里用 <kbd>Ctrl</kbd>+<kbd>T</kbd> 循环切、`/models` 选模型后自动弹窗选；CLI 里用 `-m provider/model#variant` 直指定；配置文件和 Agent 里也统一支持 `provider/model#variant` 语法

::: info 什么是「模型变体（Variant）」？
变体就是挂在同一个模型下的**请求参数预设**。它不改变模型本身，只在发请求前把对应档位的推理参数（比如 Anthropic 的 `thinking` / `effort`、OpenAI 的 `reasoningEffort`、Gemini 的 `thinkingConfig`）合并进去。

思考越深，用于推理的 token 越多，复杂任务准确率更高，但首字延迟和费用也会相应上升。另外，提示词缓存（`cache`）归模型本身所有，变体内的 `settings.cache` 会被自动忽略，防止切变体破坏缓存策略。
:::

---

## 内置推理档位是怎么生成的

很多时候你什么都不用配，选中一个推理模型就已经自带 `low`、`medium`、`high` 或 `max` 档位。了解这套生成规则，改配置时才不会抓瞎。

### `capabilities.reasoning` 的三种维度

OpenCode 根据模型的 `capabilities.reasoning` 字段（来源于内置 `models.dev` 目录，也可在 `opencode.json` 里手动覆盖）生成默认变体：

| 控制维度 | 配置形态 | 生成规则 |
| --- | --- | --- |
| `toggle` | `toggle: true` | 开关型推理，生成 `none`（关）和 `thinking`（开）两个变体 |
| `effort` | `effort: ["low", "medium", "high"]` | 档位型推理，按列表逐项生成变体（会自动忽略 `"default"`，未列具体值时按各协议默认值生成） |
| `budget` | `budget: { min?: number, max?: number }` | 预算型推理，按输出上限与协议天花板自动算出 `high`（约一半）和 `max`（上限减 1）两档 |

**组合优先级**：

- 主档位按 **`effort` → `budget` → `toggle`** 择一生成（有 `effort` 就按 `effort` 建档，否则看 `budget`，再否则看 `toggle`）
- 如果模型同时声明了 `toggle: true`（例如 `claude-sonnet-4-6` 同时带 `toggle: true` 和 `effort: ["low", "medium", "high", "max"]`），OpenCode 会把 `toggle` 生成的 **`none`**（关闭思考）前置拼到主档位前面，并按 `id` 去重，最终得到 `none → low → medium → high → max`

### 主流厂商在 `v2.5.1` 里的真实变体参数

不同厂商协议对思考深度的字段拼写各不相同，下面是 OpenCode `v2.5.1` 内置协议实际发出的参数：

| 厂商 / 协议 | 适用模型 / 模式 | 默认档位（示例） | 实际生成的变体参数 |
| --- | --- | --- | --- |
| **Anthropic** (`anthropic`) | Claude 4.6+（自适应思考） | 4.6：`low` / `medium` / `high` / `max`；更新版本含 `xhigh`（带 `toggle` 时前置 `none`） | `settings: { thinking: { type: "adaptive", display: "summarized" }, effort }`；`none` 为 `{ thinking: { type: "disabled" } }` |
| **Anthropic** (`anthropic`) | Claude 3.7 / 4.0–4.5（手动预算） | `high` / `max`（上限 `32000`） | `settings: { thinking: { type: "enabled", budgetTokens: <N> } }`（Opus 4.5 为 `effort` + 手动预算特例） |
| **OpenAI** (`openai` Responses API) | GPT-5 系列、o3 等 | `none` / `minimal` / `low` / `medium` / `high` / `xhigh` | `settings: { reasoningEffort, reasoningSummary: "auto", include: ["reasoning.encrypted_content"] }` |
| **OpenAI Chat / 中转站** (`openai/chat`, `openai-compatible`) | 通用兼容接口 | `low` / `medium` / `high` | `settings: { reasoningEffort }` |
| **Google Gemini** (`google` / `google-vertex`) | `effort` 型（如 Gemini 3） | `low` / `medium` / `high`（依模型元数据） | `settings: { thinkingConfig: { includeThoughts: true, thinkingLevel: effort } }` |
| **Google Gemini** (`google` / `google-vertex`) | `budget` 型（如 Gemini 2.5） | `high` / `max`（`toggle` 关为 `0`，动态开为 `-1`） | `settings: { thinkingConfig: { includeThoughts: true, thinkingBudget: <N> } }` |
| **OpenRouter** (`openrouter`) | 聚合路由 | `low` / `medium` / `high` 或 `high` / `max` | `settings: { reasoning: { effort } }` / `{ reasoning: { enabled } }` / `{ reasoning: { max_tokens } }` |

::: tip Anthropic `budgetTokens` 与 `budget_tokens` 都能识别，且 `v2.6.7` 扩展了 `thinking.display` 与 `Persistent` 变体
- 在 `settings.thinking` 里写驼峰 `budgetTokens` 或蛇形 `budget_tokens`，Anthropic 协议层都会自动解码为线上的 `budget_tokens`，并帮你把数值裁剪在合法范围（最小 `1024`，且严格小于当次请求的 `max_tokens`），不用担心配超直接报错。
- 从 **`v2.6.7`** 起，Anthropic Messages 与 Bedrock Converse 上的 Claude `thinking.display` 除 `"summarized"` / `"omitted"` 外新增 **`"titles"`**（附带 beta 头 `thinking-display-titles-2026-12-01`）与 **`"updates"`**。
- 从 **`v2.6.7`** 起，所有声明支持 `disabled` 推理强度的 Responses API 模型都会自动获得 **`Persistent`** 变体（按 API 维护独立强度列表），让 Agent 持续推进直到产出经验证的结果，且该变体**不会**被子代理自动继承。
:::

---

## 跟我做

### 第 1 步：在 TUI 里体验变体切换

**为什么** 先不改任何配置，看看你手头模型自带了哪些内置档位。

**怎么做** 有三种顺手的方式可以选档：

1. **选模型时自动弹出变体选择器（推荐）**：在输入框输入 `/models`（或按 <kbd>Ctrl</kbd>+<kbd>X</kbd> 松开再按 <kbd>M</kbd>）选择一个支持推理的模型。如果当前没有已生效的匹配变体，OpenCode 会自动弹出 **`Select variant`** 弹窗（`DialogVariant`），列出 `Default` 和全部可用档位，回车选中即可。
2. **随时用斜杠命令打开选择器**：在输入框输入 `/variants`（也支持别名 `/thinking` 或 `/effort`），直接打开变体列表点选。
3. **快捷键循环切档**：在对话输入框按 <kbd>Ctrl</kbd>+<kbd>T</kbd>（对应命令 `variant.cycle`），在默认状态和各命名变体之间循环切换：

```text
(默认) → none → low → medium → high → max → (默认) → ...
```

（具体有哪些档位取决于当前模型的变体列表；不带任何变体标记时即代表模型的 `Default` 状态。）

**你应该看到** 输入框下方元信息栏的模型名右侧，会出现醒目的变体名称（例如 `Claude Sonnet 4.6 Anthropic · high`）。切完后 OpenCode 会自动把该模型的偏好变体保存到本地，下次切回同一模型依然记得你的选择。

---

### 第 2 步：用 CLI 和配置文件直接指定 `#variant`

**为什么** 跑自动化脚本、代码审查命令或给专用 Agent 指定模型时，不想每次手动按 <kbd>Ctrl</kbd>+<kbd>T</kbd>。

**怎么做** OpenCode `v2.5.1` 统一使用 **`provider/model#variant`** 语法把变体拼在模型后面：

**1. 命令行单次运行（`opencode run`）**

```bash
# 指定使用 anthropic/claude-sonnet-4-6 的 high 档位
opencode run -m anthropic/claude-sonnet-4-6#high "排查 src/auth.ts 的竞态条件"

# 附带 --thinking 在终端一并打印模型思考过程
opencode run -m openai/gpt-5.4#xhigh --thinking "给这个分布式锁设计边界测试用例"
```

::: warning 注意：旧版 `--variant` 独立参数已移除
`v2.5.1` 的 `opencode run` 不再接受单独的 `--variant` 标志，统一写进 `-m provider/model#variant`（详见 [5.24 CLI 自动化](./24-cli-automation)）。另外，`opencode run` 默认不打印思考块，需要查看推理过程时加上 `--thinking`。
:::

**2. 在 `opencode.json` 中固定默认模型与变体**

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  // 字符串写法（推荐）
  "model": "anthropic/claude-sonnet-4-6#high"
  // 也可写成对象形式：
  // "model": { "providerID": "anthropic", "model": "claude-sonnet-4-6", "variant": "high" }
}
```

同样的 `provider/model#variant` 语法也可以用在 `agents.<name>.model` 和 `commands.<name>.model` 里。

**你应该看到** 执行命令或启动会话后，请求直接命中指定变体，无需再手动切档。如果拼错了不存在的变体名，OpenCode 会直接报错并列出该模型所有可用变体 ID。

---

<AdInArticle />

### 第 3 步：在 `opencode.json` 中自定义或微调模型变体

**为什么** 内置档位的预算或档位名不合你胃口（比如想给 Claude 4.6 调整自适应档位，给手动预算模型加精确 `budgetTokens`，或者给 Gemini 调整 `thinkingLevel` / `thinkingBudget`）。

**怎么做** 编辑 `~/.config/opencode/opencode.json`（全局）或 `./.opencode/opencode.json`（项目级），注意 `v2.5.1` 使用顶层复数 **`providers`**，并且 **`variants` 是一个对象数组**，每项必须包含 `id`：

**示例 A：Anthropic Claude 4.6（自适应思考 + effort）**

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "anthropic": {
      "models": {
        "claude-sonnet-4-6": {
          "variants": [
            {
              "id": "fast",
              "settings": {
                "thinking": { "type": "adaptive", "display": "summarized" },
                "effort": "low"
              }
            },
            {
              "id": "deep",
              "settings": {
                "thinking": { "type": "adaptive", "display": "summarized" },
                "effort": "max"
              }
            }
          ]
        }
      }
    }
  }
}
```

**示例 B：Anthropic 手动预算模型（如 Claude Haiku 4.5）自定义 `budgetTokens`**

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "anthropic": {
      "models": {
        "claude-haiku-4-5": {
          "variants": [
            {
              "id": "high",
              "settings": {
                "thinking": { "type": "enabled", "budgetTokens": 12000 }
              }
            },
            {
              "id": "max",
              "settings": {
                "thinking": { "type": "enabled", "budgetTokens": 28000 }
              }
            }
          ]
        }
      }
    }
  }
}
```

**示例 C：Google Gemini（`thinkingLevel` 档位型与 `thinkingBudget` 预算型）**

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "google": {
      "models": {
        // Gemini 3 档位型：用 thinkingLevel
        "gemini-3-flash-preview": {
          "variants": [
            {
              "id": "quick",
              "settings": {
                "thinkingConfig": { "includeThoughts": true, "thinkingLevel": "low" }
              }
            },
            {
              "id": "deep",
              "settings": {
                "thinkingConfig": { "includeThoughts": true, "thinkingLevel": "high" }
              }
            }
          ]
        },
        // Gemini 2.5 预算型：用 thinkingBudget
        "gemini-2.5-flash": {
          "variants": [
            {
              "id": "high",
              "settings": {
                "thinkingConfig": { "includeThoughts": true, "thinkingBudget": 12000 }
              }
            },
            {
              "id": "max",
              "settings": {
                "thinkingConfig": { "includeThoughts": true, "thinkingBudget": 24576 }
              }
            }
          ]
        }
      }
    }
  }
}
```

**你应该看到** 保存配置后 OpenCode 会自动重载（也可在 TUI 输入 `/reload` 手动触发），按 <kbd>Ctrl</kbd>+<kbd>T</kbd> 或输入 `/variants` 就能看到你配置的档位。

::: info v1 旧配置还能兼容吗？
旧版单数 `provider` 和对象映射型 `variants` 仍会由归一化层自动转换为 v2 的 `providers` 和数组型 `variants`。不过 `opencode debug config` 展示的已经是转换后的 v2 结构，且旧版对象内写的 `"disabled": true` 在 v2 中**不会**隐藏单个变体。新配置请一律按本页的复数 `providers` + `variants` 数组书写。
:::

---

### 第 4 步：只保留自定义变体（清空默认档位）

**为什么** 默认情况下，`variants` 数组是按 `id` **叠加（合并/追加）**到模型原有内置变体上的。如果你嫌默认档位太多，按 <kbd>Ctrl</kbd>+<kbd>T</kbd> 要切好几轮，只想保留自己命名的 2 个档位，该怎么办？

**怎么做** 在 `v2.5.1` 中，给该模型加上 **`"capabilities": { "reasoning": { "supported": false } }`** 就能先清空内置变体列表，再由同级的 `variants` 数组把你要的档位填进去：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "anthropic": {
      "models": {
        "claude-sonnet-4-6": {
          // 1. 先清空内置默认变体（none / low / medium / high / max）
          "capabilities": {
            "reasoning": { "supported": false }
          },
          // 2. 只保留自己定义的两个档位
          "variants": [
            {
              "id": "极速",
              "settings": {
                "thinking": { "type": "adaptive", "display": "summarized" },
                "effort": "low"
              }
            },
            {
              "id": "深度",
              "settings": {
                "thinking": { "type": "adaptive", "display": "summarized" },
                "effort": "max"
              }
            }
          ]
        }
      }
    }
  }
}
```

另一种更轻量的做法是直接用 `capabilities.reasoning` 精简内置档位，完全不用手写 `settings`，例如只保留两档：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "openai": {
      "models": {
        "gpt-5.4": {
          "capabilities": {
            "reasoning": {
              "supported": true,
              "effort": ["low", "high"]
            }
          }
        }
      }
    }
  }
}
```

**你应该看到** 按 <kbd>Ctrl</kbd>+<kbd>T</kbd> 只会在 `(默认) → 极速 → 深度`（或 `low → high`）之间干净地循环，不再出现多余档位。

---

### 第 5 步：第三方中转站怎么配变体

**为什么** 很多团队通过兼容网关或中转站接模型，协议不同时，推理参数该写 `settings` 还是 `body` 很容易搞混。

**怎么做** 分两种常见情况处理：

**情况 1：标准 OpenAI 兼容中转站（支持 `reasoning_effort`）**

`openai-compatible` 协议原生识别 `settings.reasoningEffort`（会映射为请求体里的 `reasoning_effort`）。配置 `providers.<id>` 时，v2 用 `settings` 替代了旧版 `options`：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "relay": {
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": {
        "baseURL": "https://your-relay.example.com/v1",
        "apiKey": "{env:RELAY_API_KEY}"
      },
      "models": {
        "gpt-5.4": {
          "capabilities": {
            "reasoning": { "supported": true, "effort": ["low", "high"] }
          }
        }
      }
    }
  }
}
```

**情况 2：中转站走 `openai-compatible`，但需要透传非标准字段（如 Anthropic `thinking` 或 `chat_template_kwargs`）**

在 v2 里，协议层未收录的自定义 JSON 字段请直接放进变体的 **`body`**（会深度合并到最终 HTTP 请求体），不要塞进 `settings`：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "relay": {
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": {
        "baseURL": "https://your-relay.example.com/v1",
        "apiKey": "{env:RELAY_API_KEY}"
      },
      "models": {
        "claude-sonnet-4-6": {
          "capabilities": {
            "reasoning": { "supported": false }
          },
          "variants": [
            {
              "id": "high",
              "body": {
                "thinking": { "type": "enabled", "budget_tokens": 20000 }
              }
            },
            {
              "id": "max",
              "body": {
                "thinking": { "type": "enabled", "budget_tokens": 32000 }
              }
            }
          ]
        }
      }
    }
  }
}
```

前提是中转站服务端会把 `body` 里的字段原样透传给上游模型。如果中转站本身提供 Anthropic Messages 兼容端点，直接把 `package` 设为 `@opencode/ai/providers/anthropic-compatible` 会更省心。

---

### 第 6 步：控制思考内容的展开与折叠

**为什么** 切到了 `high` 或 `max` 档位，有时你想亲眼看看模型到底在琢磨什么，但 TUI 默认把思考块收起来了。

**怎么做** 在 OpenCode `v2.5.1` 中，界面偏好和快捷键统一放在 **`~/.config/opencode/cli.json`**（不是 `opencode.json`，也不再使用旧版 `tui.json`，详见 [5.6b 快捷键定制](./06b-keybinds)）：

1. **临时切换展开/折叠**：
   - 在 TUI 按 <kbd>Ctrl</kbd>+<kbd>P</kbd> 打开命令面板，搜索 **`Expand thinking`**（展开思考）或 **`Collapse thinking`**（折叠思考），回车切换并自动写入 `cli.json`。
   - 或者输入 `/settings` 打开配置弹窗，修改 `session.thinking`（`show` 展开 / `hide` 折叠，默认是 `hide`）。
2. **给展开/折叠绑定顺手的快捷键**：
   `v2.5.1` 中控制思考块显隐的命令 ID 是 **`session.toggle.thinking`**，**默认绑定为 `"none"`（无快捷键）**。想一键开关思考内容，在 `~/.config/opencode/cli.json` 里给它绑个键即可：

```jsonc
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "session": {
    // 可选：默认展开思考块（默认为 "hide"）
    "thinking": "show"
  },
  "keybinds": {
    // 切换思考块展开/折叠（默认 "none"，这里绑定为 Leader + H）
    "session.toggle.thinking": "<leader>h",
    // 可选：循环切换变体，默认已是 "ctrl+t"
    "variant.cycle": "ctrl+t",
    // 可选：直接弹出变体选择器 DialogVariant（默认 "none"）
    "variant.list": "<leader>v"
  }
}
```

**你应该看到** 保存 `cli.json` 后，按 <kbd>Ctrl</kbd>+<kbd>X</kbd> 松开再按 <kbd>H</kbd>，会话里的模型思考过程就会立刻展开或收起。

---

## 检查点 ✅

- [ ] `opencode.json` 中使用顶层复数 `providers.<id>.models.<m>.variants` 数组写法
- [ ] 在 TUI 输入 `/models` 选推理模型时能看到变体选择器，或按 <kbd>Ctrl</kbd>+<kbd>T</kbd> 能循环切档
- [ ] 输入框下方元信息栏能正确显示当前变体名（如 `· high`）
- [ ] 用 `opencode run -m provider/model#variant --thinking "..."` 能按指定档位运行并输出思考过程
- [ ] 知道如何通过命令面板或 `~/.config/opencode/cli.json` 的 `session.thinking` / `session.toggle.thinking` 控制思考块展开与折叠

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 按 <kbd>Ctrl</kbd>+<kbd>T</kbd> 没反应，`/variants` 提示 `No variants available` | 当前模型没有推理变体 | 换成支持 reasoning 的模型，或在 `providers.<id>.models.<m>` 下配置 `capabilities.reasoning` / `variants` |
| 写完 `variants` 报错或配置没生效 | 沿用了旧版对象写法 `{ "high": {...} }` 写在复数 `providers` 下，或模型 ID 拼错 | 复数 `providers` 下 `variants` 必须是带 `id` 的数组 `[{ "id": "high", ... }]`；用 `opencode models` 复制准确模型 ID |
| 写了 `"disabled": true` 想隐藏默认变体但没效果 | v2 `variants` 项没有单变体 `disabled` 字段（那是模型级字段） | 在模型下配 `"capabilities": { "reasoning": { "supported": false } }` 清空默认变体，再用 `variants` 数组列出保留项 |
| `opencode run --variant high` 报错未知选项 | `v2.5.1` 已移除独立 `--variant` 参数 | 改为 `-m provider/model#high` |
| 中转站传 Anthropic `thinking` 参数不生效 | `openai-compatible` 协议的 `settings` 不会把未知字段放进请求体 | 把需要透传的原始字段写到变体的 `body` 里，或将 `package` 改为 `@opencode/ai/providers/anthropic-compatible` |
| TUI 里看不到思考过程，按快捷键没反应 | `session.thinking` 默认 `"hide"`，且 `session.toggle.thinking` 默认未绑键（`"none"`） | 用 <kbd>Ctrl</kbd>+<kbd>P</kbd> 搜 `Expand thinking`，或在 `~/.config/opencode/cli.json` 里配置 `session.thinking` 与 `keybinds["session.toggle.thinking"]` |

---

## 本课小结

你学会了：

1. **配置结构**：在 `opencode.json` 的复数 `providers.<id>.models.<m>.variants` 数组中配置变体，支持 `settings`、`headers`、`body` 三层叠加
2. **自动生成与清空**：理解 `capabilities.reasoning`（`toggle` / `effort` / `budget`）的内置档位生成逻辑，以及用 `{ "supported": false }` 清空默认档位再自定义的方法
3. **随处切档**：TUI 用 <kbd>Ctrl</kbd>+<kbd>T</kbd>、`/models` 自动弹窗与 `/variants`（别名 `/thinking`、`/effort`）；CLI 用 `opencode run -m provider/model#variant`
4. **思考块显示**：在 `~/.config/opencode/cli.json` 用 `session.thinking` 和 `keybinds["session.toggle.thinking"]` 控制 TUI 思考块展开/折叠，CLI 用 `--thinking` 开启输出

---

## 相关课程

- [5.1a 配置基础](./01a-config-basics) — `opencode.json` 与 `cli.json` 的分层加载与变量替换
- [5.1b 配置进阶](./01b-config-advanced) — Provider 配置、模型覆盖与 v1 兼容迁移细节
- [5.6b 快捷键定制](./06b-keybinds) — 在 `cli.json` 中自定义 TUI 点号命令快捷键
- [5.24 CLI 自动化](./24-cli-automation) — `opencode run` 在脚本与 CI 中的完整参数说明

---

## 下一课预告

> 下一课我们学习 **[5.22 调试与诊断工具](./22-debugging)**。
>
> 你会学到：
> - 如何使用 `opencode debug` 四个子命令（`agents`、`config`、`heap-dump`、`paths`）
> - 用 `opencode debug config` 一眼核对最终合并生效的 `providers` 与 `variants`
> - 定位日志与数据库，快速排查运行问题

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `Config.Model.Reasoning` 与 `variants` 数组 Schema | [`packages/schema/src/config/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/provider.ts#L60-L111) | 60-111 |
| `Model.VariantID` 与 `provider/model#variant` 解析 | [`packages/schema/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/model.ts#L17-L45) | 17-45 |
| 配置 `model` 字段的字符串/对象变体选择 Schema | [`packages/schema/src/config/model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/model.ts#L12-L39) | 12-39 |
| `Variant.supports()`、`Variant.resolve()` 与 `budgets()` 计算 | [`packages/core/src/variant.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/variant.ts#L8-L80) | 8-80 |
| OpenAI Chat / Responses / Open Responses 变体参数 | [`packages/core/src/variant.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/variant.ts#L106-L130) | 106-130 |
| Anthropic Messages 自适应 `effort` 与手动 `budgetTokens` | [`packages/core/src/variant.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/variant.ts#L321-L344) | 321-344 |
| Google Gemini（`thinkingLevel` / `thinkingBudget`）与 OpenRouter 变体 | [`packages/core/src/variant.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/variant.ts#L393-L420) | 393-420 |
| Anthropic 协议 `budgetTokens`/`budget_tokens` 兼容与预算裁剪 | [`packages/ai/src/protocols/anthropic-messages.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/protocols/anthropic-messages.ts#L266-L280) / [`L929-L936`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/ai/src/protocols/anthropic-messages.ts#L929-L936) | 266-280, 929-936 |
| `capabilities.reasoning` 替换基础变体与 `variants` 数组叠加合并 | [`packages/core/src/config/plugin/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/provider.ts#L134-L154) / [`L254-L276`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/provider.ts#L254-L276) | 134-154, 254-276 |
| 运行时 `withVariant()` 合并 `settings`（剥离 `cache`）、`headers`、`body` | [`packages/core/src/model-resolver.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/model-resolver.ts#L162-L191) | 162-191 |
| 旧版单数 `provider` 到复数 `providers` 的兼容迁移 | [`packages/core/src/config/normalize.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L181-L189) / [`L613-L639`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/normalize.ts#L613-L639) | 181-189, 613-639 |
| `variant.cycle`（`ctrl+t`）、`variant.list` 与 `session.toggle.thinking` 键位定义 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L180-L199) | 180-199 |
| TUI `variant.cycle` 与 `/variants`（别名 `/thinking`、`/effort`）命令绑定 | [`packages/tui/src/app.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/app.tsx#L1013-L1037) | 1013-1037 |
| `/models` 选模型后自动弹出 `DialogVariant` 变体选择器 | [`packages/tui/src/component/dialog-model.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-model.tsx#L42-L55) / [`packages/tui/src/component/dialog-variant.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-variant.tsx#L7-L43) | 42-55; 7-43 |
| 变体循环顺序、偏好保存与输入框状态栏渲染 | [`packages/tui/src/model-preference.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/model-preference.ts#L67-L75) / [`packages/tui/src/context/local.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/context/local.tsx#L489-L515) / [`packages/tui/src/component/prompt/metadata.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/metadata.tsx#L83-L98) | 67-75; 489-515; 83-98 |
| TUI `cli.json` 的 `session.thinking` 与思考块展开/折叠命令 | [`packages/tui/src/config/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/index.tsx#L156-L168) / [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L284-L296) / [`L1355-L1372`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1355-L1372) | 156-168; 284-296, 1355-1372 |
| CLI `opencode run -m provider/model#variant` 与 `--thinking` 开关 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L446-L469) / [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L391-L405) | 446-469; 391-405 |

**关键常量**：
- `EFFORTS = ["low", "medium", "high"]`：通用默认推理档位
- `ADAPTIVE_THINKING = { type: "adaptive", display: "summarized" }`：Anthropic Claude 4.6+ 自适应思考默认结构
- `ANTHROPIC_OUTPUT_TOKEN_MAX = 32_000` / `ALIBABA_THINKING_BUDGET_MAX = 64_000`：预算型变体上限天花板

**关键函数**：
- `Variant.supports()` / `Variant.resolve()`：将 `capabilities.reasoning` 转为对应厂商协议的变体数组
- `ModelResolver.withVariant()`：在请求构建期合并变体 `settings`、`headers`、`body`
- `cycleModelVariant()`：驱动 TUI <kbd>Ctrl</kbd>+<kbd>T</kbd> 在默认状态与各命名变体间循环切换

</details>
