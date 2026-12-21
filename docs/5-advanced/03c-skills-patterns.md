---
title: "5.3c Skill 高级模式"
subtitle: "与 MCP 协作、工作流模式与分发共享"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.3c"
duration: "25 分钟"
practice: "30 分钟"
level: "进阶"
description: "学习 OpenCode v2.5.1 Skill 与 MCP 协作模式、五种工作流模式、skills 数组本地与远程分发共享策略，以及 permissions 权限协同，打造企业级专业知识包。"
tags:
  - "Skill"
  - "MCP"
  - "工作流模式"
  - "分发共享"
prerequisite:
  - "5.3b Skill 进阶"
  - "5.7a MCP 基础"
---

# 5.3c Skill 高级模式

> 本课深入 Skill 的高级应用：与 MCP 协作、五种工作流模式、分发共享策略，帮你打造企业级专业知识包。本课对齐 OpenCode `v2.5.1` 源码。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/skills-patterns-notes.mini.webp" 
     alt="Skill 高级模式学霸笔记" 
     data-zoom-src="/images/5-advanced/skills-patterns-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 理解 Skill 与 MCP 的协作关系（厨房 vs 菜谱）
- 设计五种工作流模式：顺序编排、多 MCP 协调、迭代优化、上下文选择、领域智能
- 根据用例分类选择合适的 Skill 设计策略
- 通过本地目录、`skills` 数组（额外路径 / 远程 URL）和 Git 仓库分发共享 Skill
- 用 `permissions` 规则数组配合管控 Skill 与 MCP 工具调用

---

## 你现在的困境

你已经学会了创建 Skill，但在实际使用中遇到这些问题：

```text
场景 1：公司有 5 个 MCP 服务（Notion、Linear、Slack、Drive、GitHub）

用户：帮我创建一个新项目

AI：[调用了 Notion MCP，但没有创建 Linear 任务，也没有通知 Slack]
```

```text
场景 2：Skill 只能做单步操作

用户：帮我生成报告并自动优化直到质量达标

AI：我只能生成报告，"优化"是什么意思？
```

```text
场景 3：团队想共享 Skill

开发者 A：我把 Skill 放到 GitHub 了
开发者 B：我怎么用？每次都要手动下载吗？
```

**问题根源**：Skill 不仅是「知识包」，更是「工作流编排器」。你需要理解它如何与 MCP 协作，以及如何设计复杂的工作流模式。

---

## 什么时候用这一招

- 你有多个 MCP 服务，需要协调它们完成复杂任务
- 你需要设计多步骤、可迭代的工作流
- 你想把 Skill 分享给团队或社区

---

## 🎒 开始前的准备

- [ ] 完成了 [5.3b Skill 进阶](./03b-skills-advanced)
- [ ] 了解了 [5.7a MCP 基础](./07a-mcp-basics)
- [ ] 有一个可用的 MCP 服务（用于实践）

---

## 核心思路

### Skill + MCP：厨房与菜谱

把 MCP 和 Skill 的关系想象成一个专业厨房：

```text
┌─────────────────────────────────────────────────────────────────────┐
│                         专业厨房 (MCP)                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│  │ 炉灶     │  │ 冰箱     │  │ 刀具     │  │ 调料架   │            │
│  │ (工具)   │  │ (数据)   │  │ (操作)   │  │ (资源)   │            │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘            │
└─────────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────────┐
│                         菜谱 (Skill)                                │
│                                                                     │
│  「宫保鸡丁」                                                       │
│  1. 从冰箱取出鸡肉 200g                                             │
│  2. 用刀具切丁                                                      │
│  3. 炉灶开大火，倒油...                                             │
│  4. 加入调料：花椒、干辣椒...                                       │
└─────────────────────────────────────────────────────────────────────┘
```

**MCP 提供**：
- 连接到各种服务（Notion、Linear、GitHub...）
- 实时数据访问
- 工具调用能力

**Skill 提供**：
- 如何使用这些工具的最佳实践
- 多步骤工作流编排
- 领域专业知识

**没有 Skill 的 MCP** 就像「有厨房没菜谱」——模型知道有哪些工具，但不知道团队要求怎么组合使用。

### 三种用例分类

根据实践经验，Skill 主要有三种用例：

| 分类 | 特点 | Skill 重点 |
| --- | --- | --- |
| **1. 文档/资产创建** | 输出质量优先 | 嵌入风格指南、模板、质量检查清单 |
| **2. 工作流自动化** | 多步骤一致性 | 步骤定义、验证关卡、错误处理 |
| **3. MCP 增强** | 工具使用优化 | 协调 MCP 调用、嵌入领域知识 |

---

## 五种工作流模式

### 模式 1：顺序工作流编排

**适用场景**：需要按固定顺序执行的多步骤流程

**结构示例**：

```markdown
---
name: customer-onboarding
description: |
  端到端客户入职工作流。处理账户创建、支付设置、订阅管理。
  当用户说"入职新客户"、"设置订阅"、"创建账户"时使用。
---

# 客户入职工作流

## 步骤 1：创建账户
调用 MCP 工具：`create_customer`
参数：name, email, company

## 步骤 2：设置支付
调用 MCP 工具：`setup_payment_method`
等待：支付方式验证

## 步骤 3：创建订阅
调用 MCP 工具：`create_subscription`
参数：plan_id, customer_id（来自步骤 1）

## 步骤 4：发送欢迎邮件
调用 MCP 工具：`send_email`
模板：welcome_email_template

## 失败回滚
如果任何步骤失败：
1. 记录失败原因
2. 回滚已创建的资源
3. 通知管理员
```

**关键技巧**：
- 明确步骤顺序
- 定义步骤间的依赖（步骤 3 需要步骤 1 的输出）
- 提供失败回滚指令

---

### 模式 2：多 MCP 协调

**适用场景**：工作流跨多个服务

**结构示例**：设计到开发交接

```markdown
---
name: design-to-dev
description: 从设计文件生成开发任务。当用户提到"设计交接"、"Figma 转任务"时使用。
---

# 设计到开发交接

## 阶段 1：设计导出 (Figma MCP)

1. 从 Figma 导出设计资源
2. 生成设计规格文档
3. 创建资源清单

## 阶段 2：资源存储 (Drive MCP)

1. 在 Drive 创建项目文件夹
2. 上传所有资源
3. 生成分享链接

## 阶段 3：任务创建 (Linear MCP)

1. 创建开发任务
2. 附加资源链接到任务
3. 分配给工程团队

## 阶段 4：通知 (Slack MCP)

1. 在 #engineering 发布交接摘要
2. 包含资源链接和任务引用
```

**关键技巧**：
- 清晰的阶段划分
- 定义阶段间的数据传递
- 进入下一阶段前验证

---

### 模式 3：迭代优化

**适用场景**：输出质量需要多次改进

**结构示例**：报告生成

```markdown
---
name: report-generator
description: 生成高质量报告，自动迭代优化直到达标。
---

# 迭代报告生成

## 初始草稿

1. 通过 MCP 获取数据
2. 生成初版报告
3. 保存到临时文件

## 质量检查

通过 `shell` 工具运行验证脚本：`python3 scripts/check_report.py`
检查项：
- 缺失章节
- 格式不一致
- 数据验证错误

## 优化循环

最多迭代 3 轮，若仍未通过则输出剩余问题并交由人工确认：

1. 修复已识别的问题
2. 重新生成受影响的章节
3. 再次运行 `scripts/check_report.py` 验证

## 最终定稿

1. 应用最终格式
2. 生成摘要
3. 保存最终版本
```

**关键技巧**：
- 明确的质量标准
- 迭代改进循环
- 明确最大迭代次数与终止条件

---

### 模式 4：上下文感知工具选择

**适用场景**：同一目标，根据上下文选择不同工具

**结构示例**：智能文件存储

```markdown
---
name: smart-storage
description: 根据文件类型和用途自动选择最佳存储位置。
---

# 智能文件存储

## 决策树

1. 检查文件类型和大小
2. 确定最佳存储位置：
   - 大文件 (>10MB) → 云存储 MCP
   - 协作文档 → Notion/Docs MCP
   - 代码文件 → GitHub MCP
   - 临时文件 → 本地存储

## 执行存储

根据决策：
- 调用对应的 MCP 工具
- 应用服务特定的元数据
- 生成访问链接

## 用户反馈

解释为什么选择了那个存储位置
```

**关键技巧**：
- 清晰的决策标准
- 提供备选方案
- 对用户透明（解释选择原因）

---

### 模式 5：领域智能

**适用场景**：Skill 提供超越工具访问的专业知识

**结构示例**：金融合规

```markdown
---
name: payment-compliance
description: 带合规检查的支付处理。当处理跨境支付、大额交易时使用。
---

# 合规支付处理

## 处理前（合规检查）

1. 通过 MCP 获取交易详情
2. 应用合规规则：
   - 检查制裁名单
   - 验证管辖区允许
   - 评估风险等级
3. 记录合规决策

## 处理

- 合规通过：调用支付处理 MCP 工具、应用欺诈检查并处理交易
- 合规未通过：标记为人工审核并创建合规案例

## 审计追踪

- 记录所有合规检查
- 记录处理决策
- 生成审计报告
```

**关键技巧**：
- 在行动前嵌入领域知识
- 合规优先于操作
- 完整的文档记录

### 与 `permissions` 协同控制风险

当 Skill 编排了多个外部 MCP 工具或 `shell` 脚本时，建议在 `opencode.json` 中用复数 **`permissions`** 规则数组加上护栏（详见 [5.5 权限管控](./05-permissions) 和 [5.2c Agent 权限与安全](./02c-agent-permissions)）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    { "action": "skill", "resource": "payment-compliance", "effect": "ask" },
    { "action": "shell", "resource": "python3 scripts/check_report.py*", "effect": "allow" }
  ]
}
```

---

<AdInArticle />

## 分发与共享

OpenCode `v2.5.1` 提供多种 Skill 分发方式，从本地到远程都有原生支持。

### OpenCode `v2.5.1` Skill 发现来源

OpenCode 会从以下来源加载 Skill（同名 `id` 后加载覆盖先加载）：

```text
┌─────────────────────────────────────────────────────────────────────┐
│ 1. OpenCode 配置目录（全局 → 自定义 OPENCODE_CONFIG_DIR → 项目）     │
│    ~/.config/opencode/{skill,skills}/**/SKILL.md（或根目录 *.md）   │
│    .opencode/{skill,skills}/**/SKILL.md（或根目录 *.md）            │
├─────────────────────────────────────────────────────────────────────┤
│ 2. 配置文件顶层 skills 数组（按声明顺序）                            │
│    - 本地路径（支持 ~/ 展开与相对项目路径）                          │
│    - 远程 http(s):// URL（拉取 index.json，缓存到 ~/.cache/opencode/skills/）│
├─────────────────────────────────────────────────────────────────────┤
│ 3. Claude / Agents 兼容目录（CompatibilityPlugin）                   │
│    ~/.claude/skills/、~/.agents/skills/                             │
│    .claude/skills/、.agents/skills/                                 │
└─────────────────────────────────────────────────────────────────────┘
```

### 方式 1：本地目录放置

最简单的方式是直接放入标准目录：

| 目录 | 作用范围 | 说明 |
| --- | --- | --- |
| `.opencode/skills/<name>/SKILL.md`（及 `skill/`） | 当前项目 | 项目专属 |
| `~/.config/opencode/skills/<name>/SKILL.md`（及 `skill/`） | 全局 | 所有项目可用 |

### 方式 2：在 `opencode.json` 中配置额外本地路径

在 `opencode.json` 顶层 `skills` 数组中指定额外的 Skill 目录：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "skills": [
    "~/my-skills",           // 用户目录路径（~ 自动展开）
    "../shared-skills",      // 相对于当前项目目录
    "/opt/company-skills"    // 绝对路径
  ]
}
```

**适用场景**：
- 团队共享 Skill 库（放在 NAS 或共享目录）
- 多项目复用同一套 Skill

### 方式 3：远程 URL 发现（推荐用于团队/社区）

在同一个 `skills` 数组中直接填入 `http://` 或 `https://` URL，OpenCode 会自动按 `SkillDiscovery` 协议拉取并缓存：

**配置方式**：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "skills": [
    "https://your-company.com/.well-known/skills/"
  ]
}
```

**服务器端需要提供的 `index.json` 格式**：

```json
{
  "skills": [
    {
      "name": "project-setup",
      "version": "1.2.0",
      "files": [
        "SKILL.md",
        "references/templates.md",
        "references/checklist.md"
      ]
    },
    {
      "name": "code-review",
      "version": "1.0.0",
      "files": [
        "SKILL.md"
      ]
    }
  ]
}
```

- `name`：Skill 名称（必须是安全路径段，不能含 `/`、`..` 等）。
- `version`（可选）：版本号。配置 `version` 后，OpenCode 会在缓存目录写入 `.opencode-version`，当远端版本变化时自动执行原子替换刷新。
- `files`：文件相对路径列表，必须包含 `SKILL.md` 或 `<name>.md`，且所有文件必须与索引同源。

**服务器目录结构**：

```text
https://your-company.com/.well-known/skills/
├── index.json              # Skill 索引
├── project-setup/
│   ├── SKILL.md
│   └── references/
│       ├── templates.md
│       └── checklist.md
└── code-review/
    └── SKILL.md
```

OpenCode 会：
1. 请求 `<url>/index.json`
2. 并发下载每个 Skill 的文件（带指数退避重试与路径安全校验）
3. 缓存到 `~/.cache/opencode/skills/<url-hash>/<name>/`

**适用场景**：
- 企业内部 Skill 库
- 开源社区 Skill 分发
- 定期更新的 Skill 集合

### 方式 4：Git 仓库共享

结合 Git 仓库和 `skills` 本地路径配置：

**步骤 1**：创建 Skill 仓库

```text
my-skills/
├── README.md               # 给人类看的说明
├── skills/
│   ├── project-setup/
│   │   └── SKILL.md
│   └── code-review/
│       └── SKILL.md
└── examples/
    └── screenshots/
```

**步骤 2**：团队成员克隆并在 `opencode.json` 中引用

```bash
# 克隆到固定位置
git clone https://github.com/yourcompany/opencode-skills.git ~/opencode-skills
```

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "skills": [
    "~/opencode-skills/skills"
  ]
}
```

**步骤 3**：更新 Skill

```bash
cd ~/opencode-skills
git pull
```

> 由于 OpenCode 内置了文件监听，`git pull` 更新文件后会自动热重载。

### 分发方式对比

| 方式 | 适用场景 | 优点 | 缺点 |
| --- | --- | --- | --- |
| **本地目录** | 个人使用 | 简单直接 | 不便于共享 |
| **额外路径** | 团队共享（NAS） | 一次配置多处使用 | 需要文件系统共享 |
| **远程 URL** | 企业/社区 | 自动缓存、支持 `version` 原子更新 | 需要搭建 HTTP 服务 |
| **Git 仓库** | 开源/团队 | 版本控制、协作方便 | 需要手动 `git pull` 更新 |

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 远程 Skill 下载失败 | `index.json` 格式错误或缺少 `SKILL.md` | 检查 JSON 是否符合 `{ skills: [{ name, version?, files }] }` 且与索引同源 |
| 远程 Skill 改了没生效 | 未提供或未递增 `version` 字段 | 在 `index.json` 中为 Skill 添加并递增 `version` 触发刷新 |
| Skill 不显示 | `skills` 路径配置错误 | 确认顶层键为 `skills: [...]` 字符串数组（非旧版 `{ paths, urls }`） |
| 同名 Skill 冲突 | 多处定义相同 `id` | 后加载的覆盖先加载的，排查各来源顺序 |
| MCP 调用失败但 Skill 加载了 | MCP 服务未连接 | 检查 `opencode.json` 中的 `mcp` 配置 |
| 多个 MCP 调用顺序混乱 | 没有明确步骤编号 | 用「步骤 1/2/3」明确定义顺序与依赖 |
| 迭代优化无限循环 | 缺少终止条件 | 添加「最多迭代 N 次」或明确质量阈值 |

---

## 本课小结

你学会了：

1. **Skill + MCP 协作**：MCP 是厨房（提供工具），Skill 是菜谱（指导使用）
2. **三种用例分类**：文档创建、工作流自动化、MCP 增强
3. **五种工作流模式**：
   - 顺序编排：固定步骤，依赖传递
   - 多 MCP 协调：跨服务编排，阶段划分
   - 迭代优化：质量循环，终止条件
   - 上下文选择：决策树，透明选择
   - 领域智能：合规优先，审计追踪
4. **OpenCode `v2.5.1` 分发方式**：本地目录、`skills` 数组（额外路径 / 远程 URL）、Git 仓库

---

## 延伸阅读

- [5.3a Skill 基础](./03a-skills-basics)
- [5.5 权限管控](./05-permissions)
- [5.7a MCP 基础](./07a-mcp-basics)

---

## 下一课预告

> 下一课我们将学习快捷命令，一键触发常用任务。

[继续学习：5.4 快捷命令](./04-commands)

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| Skill 来源解析（目录 / 路径 / URL）、热重载与兼容插件 | [`packages/core/src/config/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/skill.ts#L116-L290) | 116-290 |
| Skill 目录递归扫描（`MAX_DEPTH = 6`） | [`packages/core/src/config/plugin/skill-scan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/skill-scan.ts#L7-L46) | 7-46 |
| 远程 Skill 索引拉取、安全校验与 `version` 原子缓存 | [`packages/core/src/skill/discovery.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/skill/discovery.ts#L16-L200) | 16-200 |
| Skill 核心服务、虚拟地址 `skill://` 与权限过滤 | [`packages/core/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/skill.ts#L87-L184) | 87-184 |
| `skill` 工具调用与权限断言 | [`packages/core/src/tool/plugin/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/skill.ts#L10-L73) | 10-73 |
| `opencode.json` 顶层 `skills` 配置 Schema | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L96-L98) | 96-98 |
| Skill 数据结构与 Source 联合类型 | [`packages/schema/src/skill.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/skill.ts#L14-L68) | 14-68 |

**关键配置 Schema**：

```typescript
// packages/schema/src/config.ts
skills?: string[] // 混合配置本地目录路径与远程 http(s):// URL
```

</details>
