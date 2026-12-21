---
title: "C3 AI 学编程"
subtitle: "让 AI 成为你的编程导师"
course: "OpenCode 中文实战课"
stage: "第四阶段"
lesson: "C3"
duration: "20 分钟"
practice: "25 分钟"
level: "新手"
description: "把 OpenCode 变成你的 24 小时编程私教：从零搭建学习计划、逐行拆解源码、边练边测，高效跨过编程入门门槛。"
tags:
  - 学习
  - 编程
  - 教程
prerequisite:
  - 2.1 界面与基础操作
---

# C3 AI 学编程

> 💡 **一句话总结**：用 AI 当私教，从零开始学编程，边学边练。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/4-scenarios/office-learn-notes.mini.webp"
     alt="C3 AI 学编程学霸笔记"
     data-zoom-src="/images/4-scenarios/office-learn-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 用 AI 学习新的编程语言
- 让 AI 解释代码原理
- 完成练习项目
- 建立编程学习的正确方法

---

## 你现在的困境

- 想学编程，但不知道从哪开始
- 看教程容易，动手写就卡住
- 遇到问题不知道问谁

---

## 什么时候用这一招

- 当你需要：零基础学编程，有个耐心的私教
- 而且不想：自己看教程看到睡着

---

## 🎒 开始前的准备

> 确保你已经完成以下事项：

- [ ] 完成了 [2.1 界面与基础操作](../2-daily/01-interface)
- [ ] 准备好学习的心态

---

## 核心思路

### AI 学编程的优势

| 传统学习 | AI 辅助学习 |
| --- | --- |
| 看教程、记笔记 | 边问边学、即时答疑 |
| 卡住就搜索 | 直接问 AI 解释 |
| 练习题无反馈 | AI 批改和建议 |
| 进度固定 | 按自己节奏 |

### 学习方法

```
概念学习 → 动手实践 → 问题解答 → 项目练习
```

### 可用工具/命令（OpenCode v2.5.1）

| 工具/命令 | 用途 | 关键说明 |
| --- | --- | --- |
| `Shift+Tab` | 在 `plan`（只读规划）与 `build`（动手写代码）之间切换 | 学概念先用 `plan` 讨论，写练习题再切 `build` |
| `@explore` 子代理 | 快速探索代码库、找文件、查实现 | 内置只读子代理，可通过 `@explore` 手动调用 |
| `read` / `shell` 工具 | 读取代码文件 / 运行练习脚本 | v2 中文件与目录浏览由 `read`、`glob`、`grep` 承担，命令执行工具名为 `shell` |
| `skill` 工具 | 加载可复用的学习模板（`SKILL.md`） | 支持 `.opencode/skills/<name>/SKILL.md`（兼容 `.opencode/skill/` 与 `.claude/skills/`） |
| `/editor` | 用外部编辑器写长内容/代码 | 使用 `EDITOR` 环境变量打开外部编辑器 |
| `/models` | 切换不同模型 | 概念讲解可用高性价比模型，疑难排错切推理更强的模型 |
| `websearch` / `webfetch` | 查官方文档、查 API 用法 | 需要联网查最新库文档时直接让 AI 搜索或抓取文档页 |

::: tip 技巧
- 在 TUI 里引用文件可直接输入 `@path/to/file`，把你写的代码交给 AI 逐行点评。
- 旧版 v1 中的独立 `codesearch` 工具与实验性 `lsp` 工具（`OPENCODE_EXPERIMENTAL_LSP_TOOL`）在 OpenCode `v2.5.1` 中已移除；查代码结构用 `@explore` / `grep` / `read`，查外部文档用 `websearch` / `webfetch` 即可。
:::

---

## 跟我做

### 第 1 步：选择要学的语言

**为什么**
让 AI 帮你评估从哪开始。

#### 用 `@explore` 快速评估一个项目

如果你想通过看别人的开源项目来学习，可以先在 `plan` 模式下让 `@explore` 帮你摸底：

```
@explore 用"quick"强度快速分析这个项目：
1. 主要语言/框架
2. 目录结构（入口/核心模块）
3. 新手最值得先读的 3 个文件
```

#### 询问 AI 推荐（零基础）

```
我是编程零基础，想学编程来提高工作效率。请帮我分析：
1. Python、JavaScript、Go 哪个适合我入门
2. 每个语言的特点和应用场景
3. 推荐的学习路径
```

### 第 2 步：学习第一个概念

<AdInArticle />

**为什么**
从最基础的开始，循序渐进。

假设选择 Python：

```
我要开始学 Python，请从最基础的开始教我：
1. 什么是变量
2. 给我一个简单的例子
3. 让我做一个小练习
```

### 第 3 步：动手写代码

**为什么**
编程必须动手练。

#### 使用 `/editor` 命令写长代码

想一次贴入多行代码或写长提问时，直接输入：

```
/editor
```

> `/editor` 会打开你 `EDITOR` 环境变量指定的编辑器，保存关闭后内容自动回到输入框。

#### 按 `Shift+Tab` 切换到 Build 模式，让 AI 帮你创建练习文件

```
帮我创建一个练习文件 learn/01_hello.py：
- 打印 "Hello, World!"
- 创建一个变量存储我的名字
- 打印欢迎信息

创建后用 shell 工具教我怎么运行它
```

**你应该看到**：AI 用 `write` 工具生成 `learn/01_hello.py`，并提示你如何运行（或请求权限通过 `shell` 工具执行 `python3 learn/01_hello.py`）。

### 第 4 步：解决遇到的问题

**为什么**
卡住了就问 AI。

```
我运行代码报错了：
SyntaxError: invalid syntax

这是什么意思？怎么修复？
```

### 第 5 步：完成练习项目

**为什么**
做项目才能真正学会。

```
我已经学了变量、条件、循环。请给我一个适合的练习项目：
- 难度适中
- 能用上学过的知识
- 有实际用途

然后一步步指导我完成
```

---

## 学习技巧

### 有效提问

```
# ❌ 不好的问法
这个代码为什么不行

# ✅ 好的问法
这段代码报 IndexError，我期望的结果是打印列表第一个元素，
实际报错了。代码如下：
print(my_list[1])
```

### 让 AI 检查代码（用 `@` 引用文件）

```
@learn/my_code.py 请检查这段代码：
1. 有没有 Bug
2. 有没有可以优化的地方
3. 写法是否符合 Python 最佳实践
```

---

## 检查点 ✅

> 全部通过才能继续

- [ ] 用 AI 了解了要学什么语言
- [ ] 会用 `Shift+Tab` 在 `plan` 和 `build` 模式之间切换
- [ ] 学习了至少一个基础概念，并自己写并运行了代码
- [ ] 完成了一个小练习

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 概念听不懂 | 解释太专业 | 明确要求"用小白能懂的话解释 + 给例子 + 给练习" |
| 练习太难 | 跳步骤了 | 从最简单的开始，循序渐进 |
| 按 `Tab` 切不了模式 | v2 切换 Agent 的默认快捷键改为 `Shift+Tab` | 按 `Shift+Tab` 在 `plan` 与 `build` 之间切换 |
| 找不到旧教程里的 `lsp` / `codesearch` 工具 | `v2.5.1` 已移除这两项旧工具 | 查本地代码用 `read` / `grep` / `@explore`，查外部文档用 `websearch` |

---

## 进阶：探索更多功能

### 1) `websearch`：查 API / 库的最新用法

遇到不熟悉的第三方库，直接让 AI 联网查官方文档和示例：

```
用 websearch 搜索：Python pathlib 常用文件操作示例，并给我 3 个入门小练习
```

### 2) `skill`：把"学习流程"做成可复用模板

你可以把自己的学习偏好写成 Skill，以后每次学新语法都能一键复用。

**创建 `.opencode/skills/python-basics/SKILL.md`**：

```markdown
---
name: python-basics
description: Python 基础知识教学
---

## What I do

- 用通俗类比解释 Python 基础概念
- 每次讲解后附带 1 个小例子和 1 道动手练习题
- 帮我逐行调试常见错误，不直接给完整答案，先给提示

## When to use me

当学习 Python 基础语法、数据类型、控制流时使用。
```

OpenCode 会自动扫描以下目录中的 `SKILL.md`：

- `.opencode/skills/<name>/SKILL.md`（兼容 `.opencode/skill/<name>/SKILL.md`）
- `~/.config/opencode/skills/<name>/SKILL.md`（兼容 `~/.config/opencode/skill/<name>/SKILL.md`）
- `.claude/skills/<name>/SKILL.md` 与 `~/.claude/skills/<name>/SKILL.md`

### 3) 配置变量替换（`{env:...}` / `{file:...}`）

如果你在 `opencode.json` 中配置了自定义模型或 API Key，建议用 `{env:VAR}` 或 `{file:path}` 引用密钥，避免把明文写进配置文件：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "openai": {
      "settings": {
        "apiKey": "{env:OPENAI_API_KEY}"
      }
    }
  }
}
```

> 详细配置规范见 [5.1a 配置基础](../5-advanced/01a-config-basics) 与 [5.19 LSP 服务器](../5-advanced/19-lsp)。

---

## 本课小结

你学会了：

1. 用 AI 规划编程学习路径，用 `Shift+Tab` 切换 `plan` / `build` 模式
2. 边学边问，用 `read` / `shell` 和 `/editor` 动手练代码
3. 用 `@文件` 让 AI 检查和解释代码，用 `skill` 固化学习模板
4. 通过做小项目巩固知识

---

## 下一课预告

> 下一课我们将学习 [C4 自动化脚本](./office-automation)，用 AI 帮你写脚本、配定时任务，彻底解放重复劳动。

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `Shift+Tab` 切换 Agent 快捷键（`agent.cycle`） | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L175-L182) | 175-182 |
| `/models` 切换模型提示 | [`packages/tui/src/component/usage.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/usage.tsx#L295-L310) | 295-310 |
| `/editor` 命令入口 | [`packages/tui/src/mini/footer.command.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/mini/footer.command.tsx#L418-L426) | 418-426 |
| `shell` 工具实现 | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L1-L40) | 1-40 |
| `read` 工具实现 | [`packages/core/src/tool/plugin/read.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/read.ts#L1-L40) | 1-40 |
| `skill` 目录扫描（`skill/` 与 `skills/`） | [`packages/core/src/config/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/skill.ts#L120-L132) | 120-132 |
| `providers` 顶层配置 Schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L115-L125) | 115-125 |

</details>
