---
title: "项目初始化与 AGENTS.md 瘦身指南：让 AI 真正读懂项目"
subtitle: "用 /init 生成精炼规则、子目录按需懒加载与防上下文腐化实战"
course: OpenCode 中文实战课
stage: 第三阶段
lesson: "3.3"
duration: 12 分钟
practice: 15 分钟
level: 新手
description: "掌握 OpenCode v2.6.7 的 /init 原地生成与更新、AGENTS.md 优先级与子目录懒加载、100ms 差量热重载，以及强模型时代给旧规则瘦身、防止一路按 Yes 失控与上下文腐化的实战方法。"
tags:
  - 初始化
  - AGENTS.md
  - 项目规则
  - 上下文工程
prerequisite:
  - 3.2 认识 Agent
---

# 项目初始化：让 AI 读懂你的项目

> 💡 **一句话总结**：用 `/init` 生成一份**只写高信号事实**的 `AGENTS.md`，善用子目录按需懒加载，别用几百行保姆式旧规则把强模型越教越笨。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/3-workflow/init-notes.mini.webp"
     alt="项目初始化：让 AI 读懂你的项目学霸笔记"
     data-zoom-src="/images/3-workflow/init-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 用 `/init` 为新项目生成精炼的 `AGENTS.md`，或对已有臃肿规则做**原地瘦身与纠偏**
- 搞懂 `v2.6.7` 的规则加载顺序、**子目录按需懒加载**、**编辑后差量热重载**与单文件 `512 KiB` 上限
- 避开真实开发中最常见的两大坑：**旧规则过厚拖累强模型**、**一路按 Yes + 改十轮导致上下文腐化**

---

## 你现在的困境

- 每次新开会话都要重新交代技术栈、测试命令和目录边界
- 仓库里攒了几百行历史 `AGENTS.md` / `Skill`，换上强模型后反而觉得它变慢、变死板甚至互相打架
- 改一个小功能一路按 Yes，连着修十来轮细节后，AI 开始改东忘西、越改越乱

---

## 🎒 开始前的准备

- [ ] 完成了 [3.2 认识 Agent](./02-agents)
- [ ] 有一个真实项目目录，并在项目根目录下启动 `opencode`

---

## 核心思路

### 规则文件加载顺序与热更新机制（v2.6.7 源码实测）

OpenCode `v2.6.7` 按以下层次发现并合并规则文件：

| 层次 | 路径 | 说明 |
| --- | --- | --- |
| **全局规则** | `~/.config/opencode/AGENTS.md`（不存在时回退 `~/.claude/CLAUDE.md`） | 跨项目个人偏好；设为 `$OPENCODE_CONFIG_DIR` 时随目录生效 |
| **项目与祖先规则** | 从当前启动目录向上遍历至仓库根，每层优先读 `AGENTS.md`，同目录没有时回退 `CLAUDE.md` | 团队共享的项目事实与验证命令 |
| **配置附加规则** | `opencode.json` 中的 `instructions`（支持相对路径、glob、绝对路径、`~/` 与 `http(s)://` URL） | 远程 URL 仅在配置加载时拉取（5 秒超时），失败会保留上一次成功副本 |
| **子目录懒加载** | 当 AI 用 `read` 读取子目录文件或 `cd` 切换目录时，自动沿路向上发现并注入该子目录的 `AGENTS.md` | **无需把所有子模块规则全堆进根目录**，用到了才注入，省上下文 |

::: tip v2.6.7 三个容易忽略的工程细节
1. **改完规则不用重启会话**：文件监听器带 `100ms` 防抖，修改 `AGENTS.md` 后会自动向会话注入**差量 diff**（`renderUpdate`），只传改动的行。
2. **会话压缩不会重复膨胀**：`/compact` 压缩历史时，明确把 `AGENTS.md` 排除在摘要之外，因为下一轮会自动重新注入最新版本。
3. **超大文件会被跳过**：单份规则文件超过 `512 KiB`（`MAX_BYTES`）会被直接忽略，防止巨型文档挤爆上下文。
:::

---

## 跟我做

### 第 1 步：在项目根目录运行 `/init`

```bash
cd ~/your-project
opencode
```

在 TUI 输入框里输入 `/init`（无默认快捷键，需手动输入），也可以直接附带聚焦方向：

```text
/init 重点写清 lint -> typecheck -> test 的验证顺序和 monorepo 目录边界，删掉过时描述
```

在 `v2.6.7` 的内置 `/init` 提示词里，核心准绳非常克制——**「每一行都要回答：不写这句话，Agent 是不是大概率会猜错？如果不是，就删掉。拿不准就省略。」**

执行 `/init` 时，OpenCode 会：
- 优先读**可执行事实源**（`package.json` / `pyproject.toml` / CI workflow / lockfile / Makefile），当文档与脚本冲突时以脚本为准；
- 整合已有规则（`AGENTS.md`、`CLAUDE.md`、`.github/copilot-instructions.md` 等）；
- 如果 `AGENTS.md` 已存在，会**原地改进、删除废话和过时声明**，而不是盲目重写。

<AdInArticle />

### 第 2 步：人工审核，只留「AI 猜不到的硬事实」

一份高质量的 `AGENTS.md` 通常很短，重点写清楚下面 4 类信息：

```markdown title="AGENTS.md"
# Orders Service

## 验证命令（必须按顺序执行）
- 单测：`pnpm --filter @app/orders test -- path/to/file.test.ts`
- 全量校验：`pnpm lint && pnpm typecheck && pnpm test`

## 目录边界与陷阱
- `packages/schema/` 修改后必须运行 `pnpm codegen`，禁止手改 `generated/`
- 集成测试依赖本地 Redis（默认 `127.0.0.1:6379`），CI 环境变量见 `.env.example`

## 改动纪律
- 只修改与当前任务直接相关的文件，不顺手重排无关导入或格式化全文件
- 涉及数据库迁移或对外接口字段变更前，先给出影响范围清单再动手
```

想深入查看全局规则、禁用 `CLAUDE.md` 回退等选项，可延伸阅读 [2.4 全局规则配置](/2-daily/04-global-rules)。

---

## 为什么规则越写越厚，AI 反而越改越呆？

这是很多长期用户换上 2026 年强模型（如 `gpt-6.3-astra`、`DeepSeek V4 Pro`、`GLM-5.4` 等）后最常踩的坑：**拿过去伺候弱模型写的「几百行保姆式规则 + 十几个重叠 Skill」，原封不动喂给新一代强模型。**

强模型对指令遵循度极高——例如 `v2.6.7` 中针对 `gpt-6.2` / `gpt-6.3` 的系统提示词会严格按 `AGENTS.md` 与 `SKILL.md` 决定是否派发子 Agent。如果规则里塞满过时套话、相互矛盾的约束或大段代码教程，后果就是：**每轮白烧 Token、模型过度谨慎反复请示、或者卡在互相冲突的规则之间原地打转。**

### 给旧 `AGENTS.md` 与 `Skill` 做一次体检（删 vs 留）

| 应该果断删掉 / 移走 | 应该精炼保留在 `AGENTS.md` |
| --- | --- |
| 通用编程鸡汤（「写干净可维护的代码」「遵循 SOLID 原则」） | **非显而易见的精确命令**（单测怎么只跑一个文件、构建/代码生成先后顺序） |
| 完整目录树清单（代码一改就过时，AI 自己 `glob` 更快） | **反直觉的仓库约定**（哪个目录是自动生成的别手改、哪套配置是只读的） |
| 早已修复或换框架的历史补丁说明、重复写三遍的禁止事项 | **环境前置与踩坑点**（必须先起哪个服务、哪个环境变量决定连测试库） |
| 只在某一个子模块才用到的长篇规范 | **拆到对应子目录的 `packages/<name>/AGENTS.md`**，交给 v2.6.7 自动懒加载 |

::: tip 30 秒原地瘦身法
直接在仓库里运行一次带约束的 `/init`：
```text
/init 审计现有 AGENTS.md：对照当前真实代码和脚本，删除过时声明、通用编程套话和完整目录树，只保留验证命令、目录边界与反直觉陷阱，控制在 60 行以内。
```
:::

### 防止「一路按 Yes 失控」与「改十轮变智障」的三条铁律

很多「AI 越改越傻」并不是模型退步，而是**长会话上下文腐化（Context Rot）**叠加**缺少验证护栏**：

1. **先 `Plan` 对齐边界，再放手 `Build`**：拿到模糊需求别一上来就在 `Build` 里一路按 Yes。按 `Shift+Tab` 切到 `Plan`，先让它写出**要改哪几个文件、不改哪些文件、用哪条命令验收**，确认无误再切回 `Build` 执行。
2. **把「验收命令」写死进 `AGENTS.md`**：有了明确的 `lint -> typecheck -> test` 命令，AI 改完能自己跑测试闭环，而不是靠你肉眼盯 10 轮样式和报错。
3. **超过 3 轮反复打补丁，果断 `/undo` 或 `/new` 重来**：同一处细节改到第 4 轮还没收敛时，历史对话里已经塞满错误尝试和过期 diff，继续追问只会把模型拖进死胡同。把提炼出的**真实根因 + 复现条件**写成 5 行提示词，`/new` 开一个干净会话，往往一轮就能解决。

---

## 进阶：多包仓库与 `opencode.json` 外链规则

### Monorepo 优先用子目录 `AGENTS.md`（按需懒加载）

在 `v2.6.7` 中，把前端规范放进 `packages/web/AGENTS.md`、把后端规范放进 `packages/api/AGENTS.md` 是更省上下文的做法——当会话只改后端代码时，前端规则根本不会进入上下文；一旦 AI `read` 了 `packages/web/` 下的文件，OpenCode 会自动注入 `packages/web/AGENTS.md`。

### 需要强制全局加载时，再用 `opencode.json` 的 `instructions`

如果你希望无论读哪个文件都**无条件加载**团队公共规范或远程文档，再在 `opencode.json` 中显式配置 `instructions`：

```json title="opencode.json"
{
  "$schema": "https://opencode.ai/config.json",
  "instructions": [
    "CONTRIBUTING.md",
    "~/team-rules/security-baseline.md",
    "https://example.com/company-coding-standards.md"
  ]
}
```

### 在 `AGENTS.md` 里做按需索引（而非全量内联）

对于很长的专题文档（如接口规范、发布 SOP），不要整篇粘贴进 `AGENTS.md`，只留一行索引指针，让 AI 碰到相关任务时再用 `read` 工具按需查阅：

```markdown title="AGENTS.md"
## 专题文档索引（按需阅读，勿预先全读）
- REST API 错误码与分页规范：`docs/api-standards.md`
- 数据库迁移与回滚检查清单：`docs/db-migration.md`
```

---

## 检查点 ✅

- [ ] `/init` 已生成或原地精简出清晰的 `AGENTS.md`
- [ ] `AGENTS.md` 里写明了可执行的验证命令（单测 / lint / typecheck）与禁止越界的目录
- [ ] 没有把大段通用套话或全仓库目录树塞进根目录规则，子模块规则拆分在对应子目录
- [ ] 新开会话提问「这个项目改完代码要跑哪几条验证命令？」，AI 回答与 `AGENTS.md` 一致

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| AI 不遵守规则 | 没在项目目录启动，或同目录同时有 `AGENTS.md` 与 `CLAUDE.md` 但规则写在后者 | 确认启动路径；有 `AGENTS.md` 时不会再回退读同目录 `CLAUDE.md` |
| 规则改了但没重启生效吗？ | 担心缓存未刷新 | `v2.6.7` 自带 `100ms` 防抖热重载并差量同步，直接保存即可 |
| 超大规范文件似乎被无视 | 单文件超过 `512 KiB` 硬上限 | 拆分为子目录 `AGENTS.md` 或保留目录索引按需 `read` |
| 连续改 8～10 轮后越改越乱 | 上下文被失败 diff 污染（上下文腐化） | 总结根因后 `/undo` 或 `/new` 重开干净会话，并用 `Shift+Tab` 先过 `Plan` |

---

## 本课小结

1. `/init` 的核心原则是**只写 AI 会猜错的高信号事实**，已有 `AGENTS.md` 时支持原地纠偏与瘦身。
2. `v2.6.7` 支持项目/全局合并、**子目录按需懒加载**、**编辑后差量热重载**，并在 `/compact` 时自动去重、跳过超过 `512 KiB` 的文件。
3. 强模型时代要定期给旧 `AGENTS.md` / `Skill` 瘦身，并配合 `Plan` 对齐边界 + 验证命令闭环 + 3 轮不收敛果断 `/new`，彻底告别「一路 Yes 失控」。

<details>
<summary>OpenCode v2.6.7 源码依据</summary>

- [`/init` 内置提示词（精炼与原地瘦身原则）](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/command/initialize.txt)
- [规则发现顺序与差量热更新 `renderUpdate`](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/instruction-discovery.ts#L127-L159)
- [全局/配置规则监听与 5 秒 URL 超时](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/config/plugin/instruction.ts#L165-L245)
- [子目录懒加载与 `MAX_BYTES = 512 KiB` 上限](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/session/instructions.ts#L22-L185)
- [会话压缩时排除 `AGENTS.md` 防重复膨胀](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/session/compaction.ts#L245-L266)

</details>

---

## 下一课预告

> 进入第四阶段【场景实战】，根据你的身份选择学习路线：
> - ✍️ 内容创作者 → [A1 创作工作流](/4-scenarios/writer-workflow)
> - 💻 程序员 → [B1 开发日常](/4-scenarios/coder-daily)
> - 📊 效率爱好者 → [C1 文件整理](/4-scenarios/office-files)
