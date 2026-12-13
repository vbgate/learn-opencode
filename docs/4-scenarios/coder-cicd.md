---
title: "B4 CI/CD 集成：用 opencode run 接入流水线 | OpenCode 教程"
subtitle: "在 GitHub Actions、GitLab CI 与本地预检中使用 OpenCode"
course: "OpenCode 中文实战课"
stage: "第四阶段"
lesson: "B4"
duration: "25 分钟"
practice: "30 分钟"
level: "进阶"
description: "学习 OpenCode v2.5.1 的 CI/CD 实战工作流：在 GitHub Actions 与 GitLab CI 中安装 @opencode/cli 并运行 opencode run，做好最小权限与 fork PR 密钥隔离，再衔接本地 /review、--worktree 与 /automation。"
tags:
  - "CI/CD"
  - "GitHub Actions"
  - "GitLab CI"
  - "自动化"
prerequisite:
  - "B1 开发日常"
---

# B4 CI/CD 集成

> 💡 **一句话总结**：在 `v2.5.1` 里，`opencode github install`、官方 GitHub Action 和 `/oc` 评论触发都已移除；现在流水线统一在 runner 里装 `@opencode/cli` 并运行 `opencode run --standalone`，本地预检与日常巡检则交给 `/review`、`--worktree` 和 `/automation`。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/4-scenarios/coder-cicd-notes.mini.webp"
     alt="B4 CI/CD 集成学霸笔记"
     data-zoom-src="/images/4-scenarios/coder-cicd-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 避开已废弃的 v1 GitHub 集成命令，按 OpenCode `v2.5.1` 搭建真正跑得通的 CI/CD 流水线
- 写出最小权限、带 fork PR 安全边界的 GitHub Actions 自动审查与受控自动修复 workflow
- 在 GitLab CI 中用 `opencode run --archived -f "$file"` 对 Merge Request 变更做逐文件审查
- 把质量防线前移到本地：用 `/review`、`--worktree` 和 `/automation` 覆盖提交前预检、隔离审查与定时巡检

---

## 你现在的困境

- 照老教程敲 `opencode github install` 或 `opencode pr 123`，终端直接报错找不到命令
- 在 PR 里评论 `/oc review`，流水线毫无反应
- 想把 OpenCode 接进 GitHub Actions 或 GitLab CI，却担心密钥被外部 fork PR 窃取，或者 `--auto` 权限开太大把仓库改乱

---

## 什么时候用这一招

- 团队希望在 PR / Merge Request 打开或更新时，自动产出第一轮代码审查意见
- 需要在干净的 CI runner 或临时容器里批量跑文档同步、代码清理或构建修复任务
- 想在推送代码之前，先在本地把关改动质量，或者让常驻巡检自动盯梢提交和报错

---

## 🎒 开始前的准备

- [ ] 已安装 OpenCode `v2.5.1`（`opencode --version` 确认版本），完成 [B1 开发日常](/4-scenarios/coder-daily)
- [ ] 本地已安装并登录 GitHub CLI（`gh auth status` 正常，用于本地 `/review` 和贴评论）
- [ ] 准备好模型提供商的 API Key（例如 `ANTHROPIC_API_KEY`），并知道如何在 GitHub Secrets 或 GitLab CI Variables 中添加密文变量

---

## 核心思路

<AdInArticle />

OpenCode `v2.5.1` 不再把 GitHub / GitLab 做成封闭黑盒插件，而是收拢成一套通用、透明的积木：

```text
  工作流阶段               推荐组合                                适用场景
  -----------------------------------------------------------------------------------------
  GitHub Actions 审查      @opencode/cli + opencode run --standalone   只读审 PR diff，由 gh 贴评论
  受控流水线自动修改       opencode run --standalone --auto            手动/定时/可信分支在隔离环境修复
  GitLab CI MR 审查        @opencode/cli + opencode run --archived -f  按 MR 变更逐文件审查
  提交前本地预检 & 审 PR   TUI /review + --worktree                    本地读完整文件审查，不碰主分支
  本机定时与事件巡检       /automation                                 工作日简报、MCP 告警事件触发
```

### 先避坑：v1 里这些入口在 v2.5.1 均已移除

如果你之前看过旧版 OpenCode 的 CI 教程，先把下面四个失效入口彻底划掉：

| v1 旧写法 | v2.5.1 状态 | 现在怎么做 |
| --- | --- | --- |
| `opencode github install` | 已移除（v2.0.0 起） | 自己在 `.github/workflows/` 写调用 `opencode run` 的 workflow |
| `uses: anomalyco/opencode/github@latest` | 官方 Action 已删除（v2.2.0 起） | 在标准 Actions 步骤中安装 `@opencode/cli` 或跑官方安装脚本 |
| 在 PR/Issue 评论 `/oc` 或 `/opencode` | 无内置触发器 | 如需评论触发，手写 `issue_comment` workflow 并自行校验协作者权限 |
| `opencode pr <PR号>` | 已移除（v2.0.0 起） | 用 `gh pr checkout <PR号>`（或搭配 `--worktree`） |

::: warning ⚠️ `opencode run` 不解析斜杠命令
不要在 CI 脚本里写 `opencode run "/review 123"`！

在 `v2.5.1` 源码中，`opencode run` 走的是普通消息接口 `session.prompt`，不会解析 `/review`、`/automation` 等斜杠命令（斜杠命令只在 TUI 输入框里走 `session.command`）。在流水线里，直接把审查标准和输出格式写成清晰的提示词即可。
:::

---

## 跟我做

### 实战 1：GitHub Actions 自动审查 PR（最小权限）

在 GitHub Actions 里安装 OpenCode v2 有两种官方方式，任选其一即可：

- **方式 A（npm，最省事）**：`npm install --global @opencode/cli`（注意 v2 包名带 `@opencode/` 作用域，v1 旧包名装不到 v2）。
- **方式 B（官方安装脚本，不依赖 Node）**：`curl -fsSL https://opencode.ai/v2/install | bash -s -- --no-modify-path`。脚本会安装到 `$HOME/.opencode/bin`，检测到 `GITHUB_ACTIONS=true` 时会自动把它写入 `$GITHUB_PATH`，后续步骤直接可用 `opencode`。

下面是一份可直接落地的只读审查 workflow（保存为 `.github/workflows/opencode-review.yml`）：

```yaml
# .github/workflows/opencode-review.yml
name: opencode-review

on:
  pull_request:
    types: [opened, synchronize, reopened]

permissions:             # 最小权限原则：只读代码 + 只写 PR 评论
  contents: read
  pull-requests: write

jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v6

      - name: Install OpenCode
        run: npm install --global @opencode/cli

      - name: Review the pull request
        run: |
          gh pr diff "$PR_NUMBER" | opencode run --standalone --archived \
            --agent plan \
            --model anthropic/claude-sonnet-5-5 \
            "你是代码审查员。下面是一次 pull request 的 diff。先找潜在 bug 和安全风险，再看有没有破坏现有行为，给出可执行修改建议。用中文回答。" \
            > review.md
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          PR_NUMBER: ${{ github.event.pull_request.number }}
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}

      - name: Post the review
        run: |
          if [ -s review.md ]; then
            gh pr comment "$PR_NUMBER" --body-file review.md
          fi
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          PR_NUMBER: ${{ github.event.pull_request.number }}
```

关键参数拆解：

| 写法 | 作用 |
| --- | --- |
| `--standalone` | 启动本次步骤私有的临时服务器，作为子进程直接继承当前步骤的 secrets，跑完自动退出，不留后台进程 |
| `--archived` | 将本次会话直接归档，避免 CI 反复执行时把会话列表塞满 |
| `--agent plan` | 指定只读的内置 Plan Agent，防止审查阶段误改仓库文件 |
| `--model <provider/model>` | runner 上没有你的本机全局配置，必须显式指定模型（换成你用的模型，对应替换 `env` 里的 API Key 变量名） |
| `> review.md` | `opencode run` 把模型正文写到 stdout，工具日志与步骤头写到 stderr，重定向拿到的就是干净的审查报告 |
| `if [ -s review.md ]` | 防止模型空输出时发一条空评论 |

**你应该看到**：在仓库 **Settings > Secrets and variables > Actions** 配置好 `ANTHROPIC_API_KEY`（或你的其他模型密钥）后，新开一个仓库内部分支的 PR，Actions 日志里会打印过程步骤，PR 下方会收到一条由 `github-actions[bot]` 贴出的中文审查评论。

::: danger 🔒 Fork PR 密钥安全边界
1. **不要把 `pull_request` 改成 `pull_request_target` 再检出 PR 代码**：在 `pull_request` 事件下，来自外部 fork 仓库的 PR 拿不到仓库 secrets，令牌也是只读的——这是 GitHub 保护密钥的设计。如果强行用 `pull_request_target` 检出不可信的 fork 代码并传入 API Key，恶意 PR 可以通过测试脚本、构建配置或提示词注入把密钥偷走。
2. **审查外部贡献者 PR 的正确做法**：改用 `issue_comment` 事件，让仓库维护者在确认代码无害后手动评论触发，并在第一步用 `actions/github-script` 校验评论者是仓库 `admin` 或 `write` 协作者。完整带权限校验的 YAML 见 [5.14 GitHub 集成](/5-advanced/14-github)。
3. **只给最小 `permissions`**：永远不要偷懒写 `permissions: write-all`，也不要把和当前步骤无关的 secret 塞进 `env`。
:::

### 实战 2：何时在流水线里加 `--auto`？

在非交互环境下运行 `opencode run` 时，没有人坐在屏幕前点「允许」：

- **不加 `--auto`（默认）**：遇到任何需要权限审批的操作（例如写文件、跨目录访问），OpenCode 会自动拒绝并把拒绝反馈给模型，任务适合**纯只读审查或分析**。
- **加上 `--auto`**：自动批准未被显式 `deny`（且非强制人工确认）的权限请求，允许模型在 runner 里直接改文件、跑测试。

::: warning ⚠️ 一条硬红线：审查不可信 PR 绝不加 `--auto`
PR 的代码和 diff 属于不可信输入，里面可能藏着提示词注入文字。只有同时满足下面三个条件，才在 CI 里使用 `opencode run --standalone --auto`：
1. 触发源可信（如 `workflow_dispatch` 手动触发、`schedule` 定时维护，或受保护的内部分支）；
2. 任务跑在用完即弃的 CI runner / 容器 / 独立 worktree 里；
3. Workflow 的 `permissions` 已经收紧到最小范围。
:::

下面是一个**手动或定时触发**的受控自动化任务示例（用官方安装脚本 + `--standalone --auto` 在可信主分支巡检并汇总问题，建 Issue 仅需 `issues: write`）：

```yaml
# .github/workflows/opencode-weekly-check.yml
name: opencode-weekly-check

on:
  schedule:
    - cron: "0 9 * * 1" # 每周一 UTC 9:00
  workflow_dispatch:    # 支持在 Actions 页面手动触发

permissions:
  contents: read
  issues: write

jobs:
  weekly-audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6

      - name: Install OpenCode
        run: curl -fsSL https://opencode.ai/v2/install | bash -s -- --no-modify-path

      - name: Run automated check
        run: |
          opencode run --standalone --auto --archived \
            --model anthropic/claude-sonnet-5-5 \
            "运行项目测试和类型检查，排查近期新增的 TODO 与潜在风险。如果有必须跟进的失败项或高危问题，整理复现步骤并用 gh issue create 提交一个 issue。" \
            > report.md
          cat report.md
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
```

**你应该看到**：在 GitHub Actions 页面点击 **Run workflow** 后，OpenCode 在隔离的 runner 中自动执行检查命令、打印汇总报告，发现真实问题时才调用 `gh issue create` 建单。

### 实战 3：GitLab CI 逐文件审查 Merge Request

如果你的团队用 GitLab，同样不需要第三方黑盒插件，直接在 `.gitlab-ci.yml` 中安装 `@opencode/cli`，用 `-f`（`--file`）把本次 Merge Request 改动的源码文件直接附给 `opencode run`：

```yaml
# .gitlab-ci.yml
ai-review:
  stage: test
  image: node:20
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
  variables:
    GIT_DEPTH: 0 # 要和目标分支基线对比 diff，需要完整提交历史
  script:
    - npm i -g @opencode/cli@latest
    - |
      git diff --name-only "$CI_MERGE_REQUEST_DIFF_BASE_SHA...HEAD" | head -n 10 | while IFS= read -r file; do
        [ -f "$file" ] || continue
        echo "=== 审查: $file ==="
        opencode run --standalone --archived --agent plan \
          --model anthropic/claude-sonnet-5-5 \
          -f "$file" \
          "审查这个文件的改动质量，重点检查：1) 潜在 bug 与边界条件 2) 安全风险 3) 可维护性建议。用中文精简输出。"
      done
```

几个落地细节：
- **密钥存放**：在 GitLab 项目的 **Settings > CI/CD > Variables** 中添加模型提供商密钥（如 `ANTHROPIC_API_KEY`），勾选 **Masked** 防止日志泄露，并根据分支保护策略决定是否勾选 **Protected**。
- **跳过已删文件与控制上限**：`[ -f "$file" ] || continue` 用来跳过 MR 中被删除的文件；`head -n 10` 防止超大重构一次烧光额度。此外，单条 `opencode run` 命令最多附加 `100` 个 `-f` 文件，单个文件不能超过 `10 MiB`。
- **与 GitHub 写法一致**：需要给脚本下游解析结构化结果时，把 `--format json` 加上，输出就是逐行 JSON 事件（详见 [5.24 CLI 自动化](/5-advanced/24-cli-automation)）。

### 实战 4：把防线前移 —— 本地 `/review` + `--worktree` + `/automation`

CI 流水线是最后一道闸门，成本高、反馈慢。把下面三招接进日常开发，大部分问题在推送前就能消灭掉：

#### 1. 推送前和审 PR：本地 `/review`

在仓库根目录启动 `opencode`，直接在 TUI 输入框里用内置斜杠命令 `/review`：

```text
/review          # 默认审查本地所有未提交改动（git diff / --cached / status）
/review main     # 审查当前分支相对 main 的全部提交
/review 123      # 审查 GitHub PR #123（自动调用 gh pr view 与 gh pr diff）
```

`/review` 和普通「贴一段 diff 问 AI」最大的区别是：它的内置提示词要求模型先拿 diff，再把**改动涉及的完整文件通读一遍**，只针对本次改动报 bug 和风险，不写客套话。审别人 PR 时不想让模型改文件，先切到只读的 `Plan` Agent 再跑 `/review`。

#### 2. 不打断手头开发：`--worktree` 隔离审查与自动修复

手头分支代码写了一半，突然要审一个 PR 或跑一轮自动化修复脚本，不需要 `git stash`：

```bash
# 方式 1：用 gh 把 PR 检出到独立 worktree，再进去用 /review 通读 PR 最新文件
gh pr checkout 123 --worktree ../my-project-pr-123
cd ../my-project-pr-123 && opencode

# 方式 2：让 OpenCode 直接新建 worktree 跑一次性自动修复脚本
opencode run --worktree=ci-style-fix --auto \
  "修复 src 目录下的 lint 报错并运行测试，不要改变业务逻辑"
```

记住 `--worktree` 两条规则（完整实战见 [5.25 Git Worktree](/5-advanced/25-git-worktree)）：
- 名字必须用 `=` 紧贴参数：`--worktree=ci-style-fix`。写成 `--worktree ci-style-fix "任务"` 时，`ci-style-fix` 会被当成提示词文本；
- `--worktree` 只能开新会话，不能和 `-c` / `--continue`、`-s` / `--session` 一起用。

#### 3. 本机周期巡检与事件响应：`/automation`

不是所有定期检查都要写进远端 GitHub Actions 或系统 `crontab`。如果是开发者本机或常驻服务器的周期巡检（例如每天上班前汇总最近 24 小时提交、按 Cron 跑本地构建体检，或监听 CI / 监控 MCP 服务器推送的失败事件自动分析日志），直接在 OpenCode 会话里敲 `/automation` 就能创建持久化的定时或事件驱动任务：

```text
/automation 每个工作日早上 9 点检查最近 24 小时的 git 提交和本地测试状态，给我一份 5 行简报，时区 Asia/Shanghai
```

触发器类型（`at` / `every` / `cron` / `event`）、零 Token 哨兵脚本和安全开关详见 [3.5 自动化任务](/3-workflow/05-automations)。

---

## 检查点 ✅

- [ ] 确认本地 `opencode --help` 中已无 `github` 和 `pr` 子命令，不再套用 v1 失效命令
- [ ] 能用 `npm install --global @opencode/cli` 或官方 v2 脚本在 CI runner 中装好 OpenCode
- [ ] 在 GitHub Actions workflow 里配置了最小 `permissions`、显式 `--model` 与 `--standalone`，且理解为何不能对不可信 fork PR 使用 `pull_request_target` 或 `--auto`
- [ ] 知道 GitLab CI 里如何用 `opencode run --archived -f "$file"` 审查 MR 变更
- [ ] 会在本地用 `/review` 做提交前预检，并知道何时配合 `--worktree` 和 `/automation`

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 运行 `opencode github install` 报 `No directory or command named "github"` | `opencode github` 和 `opencode pr` 在 v2 已移除 | 改用标准 workflow + `opencode run --standalone` |
| 在 CI 里运行 `opencode run "/review 123"` 没按审查模板执行 | `opencode run` 走 `session.prompt`，不解析斜杠命令 | 把审查要求直接写成消息文本；`/review` 留给本地 TUI 使用 |
| CI 日志报找不到可用模型 | runner 上没有本机全局配置文件 | 给 `opencode run` 显式加上 `--model <provider/model>` |
| 外部 fork 提的 PR 没触发或缺少 API Key | `pull_request` 下 fork PR 拿不到 secrets，这是安全机制 | 保持现状或改用带协作者权限校验的 `issue_comment` workflow，切忌盲目换 `pull_request_target` |
| 非交互脚本里 AI 提示 `permission requested ... auto-rejecting` | 非交互模式默认拒绝未预授权的权限请求 | 纯审查改用 `--agent plan`；确需在隔离环境自动改文件时才加 `--auto` |
| `gh pr comment` 报权限不足 | workflow 的 `permissions` 缺少写权限 | 在 workflow 显式加上 `pull-requests: write` |
| GitLab CI 里 `-f "$file"` 报错 `File not found` 或超限 | MR 删除了该文件，或单文件超过 `10 MiB` | 循环前先加 `[ -f "$file" ] \|\| continue`，必要时过滤大文件 |
| `--worktree ci-fix` 建出来的目录是随机名 | `--worktree` 的可选值必须用 `=` 紧贴 | 改写成 `--worktree=ci-fix` |

---

## 本课小结

1. **v1 清理**：`v2.5.1` 已移除 `opencode github install`、`opencode pr`、官方 `anomalyco/opencode/github` Action 及内置 `/oc` 评论触发。
2. **远端流水线**：GitHub Actions 和 GitLab CI 统一安装 `@opencode/cli`（或官方 v2 安装脚本），用 `opencode run --standalone --archived --model ...` 执行，配合最小 `permissions` 和严格的 fork PR 密钥隔离；非可信 PR 审查不加 `--auto`。
3. **本地闭环**：提交前和日常 PR 审查用 `/review` + `--worktree`，本机定时巡检和 MCP 事件监听交给 `/automation`，把问题拦在进 CI 之前。

---

## 延伸阅读

- [5.14 GitHub 集成](/5-advanced/14-github) - 带协作者校验的评论触发 workflow、GitHub MCP 服务器与 Copilot 接入全解
- [5.24 CLI 自动化](/5-advanced/24-cli-automation) - `opencode run` 全量参数、`--format json` 事件解析、`opencode serve` 与远程连接
- [5.25 Git Worktree](/5-advanced/25-git-worktree) - 多分支并行开发与 `--worktree` 实战
- [3.5 自动化任务](/3-workflow/05-automations) - `/automation` 定时、Cron 与 MCP 事件值守工作流
- [5.5 权限管控](/5-advanced/05-permissions) - `permissions` 细粒度规则与 `--auto` 安全边界
- [CLI 命令参考](/appendix/cli) - OpenCode `v2.5.1` 全量命令行选项速查

---

## 下一课预告

> 下一课我们学习 **[B5 专属开发 Agent](/4-scenarios/coder-agents)**。
>
> 你会学到：
> - 创建专属的 Code Reviewer、Security Auditor 和 Test Writer Agent
> - 把团队审查规范固化成可复用配置，并在本地与 CI 中直接用 `--agent` 调用

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `opencode run` 全量参数与 `--auto` 定义（命令表已无 `github`/`pr`） | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L420-L471) | 49-59、420-471 |
| 运行已移除子命令时的错误提示 | [`packages/cli/src/commands/handlers/default.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/default.ts#L21-L36) | 21-36 |
| `run` 处理器与服务连接、权限开关传递 | [`packages/cli/src/commands/handlers/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/run.ts#L6-L44) | 6-44 |
| `--standalone` 私有子进程服务器（继承当前环境变量） | [`packages/cli/src/services/standalone.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/standalone.ts#L17-L32) | 17-32 |
| `--worktree` 互斥校验与 stdin/消息合并 | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L59-L78) | 59-78 |
| `-f`/`--file` 附加文件上限（100 个、单文件 10 MiB） | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L163-L195) | 163-195 |
| 非交互下权限默认拒绝与 `--auto` 批准条件 | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L97-L113) | 97-113 |
| `opencode run` 调用 `session.prompt`（不解析斜杠命令） | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L211-L225) | 211-225 |
| 助手回答写 stdout 与过程信息写 stderr 分离 | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L407-L411) | 407-411 |
| `--worktree[=name]` 必须用 `=` 紧贴参数 | [`packages/cli/src/framework/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/framework/flag.ts#L3-L12) | 3-12 |
| v2 CLI 的 npm 包名 `@opencode/cli` | [`packages/cli/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/package.json#L1-L10) | 1-10 |
| 官方安装脚本 `--no-modify-path` 与 `$GITHUB_PATH` 写入 | [`install`](https://github.com/anomalyco/opencode/blob/v2.5.1/install#L12-L29) | 12-29、70-71、521-524 |
| 内置 `/review` 命令注册 | [`packages/core/src/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command.ts#L29-L47) | 29-47 |
| `/review` 提示词（未提交/提交/分支/PR 与通读完整文件） | [`packages/core/src/plugin/command/review.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command/review.txt#L9-L40) | 9-40 |
| 内置 `/automation` 斜杠命令注册 | [`packages/core/src/tool/plugin/automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/automation.ts#L164-L179) | 164-179 |
| v2 官方文档 CI 写法 | [`services/site/src/docs/content/cli/commands.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/cli/commands.mdx#L16-L33) | 16-33 |

**关键常量与函数**：
- `ATTACH_FILE_MAX_BYTES = 10 * 1024 * 1024`：单条 `opencode run -f` 允许附加的单文件大小上限（10 MiB，最多 100 个文件）
- `replyPermission()`：非交互运行时的权限处理器，默认自动拒绝，传入 `--auto` 且非强制确认请求时自动批准一次
- `optionalValue()`：解析 `--worktree[=name]`，要求可选值必须以 `=` 紧贴参数，避免误吞后续消息文本

</details>
