---
title: "Git 入门：第一次提交并同步到 GitHub"
subtitle: "给第一次用 Git 的你，一套能跑通的最小闭环"
course: "OpenCode 中文实战课"
stage: "第二阶段"
lesson: "2.6"
adPlacement: article-only
duration: "16 分钟"
practice: "20 分钟"
level: "新手"
description: "学会 Git 最小闭环：init/clone、status/add/commit、branch、push/pull 并同步到 GitHub；同时掌握 OpenCode v2.5.1 的 shell 工具、permissions 保护、/undo 快照、/diff、/review 与 worktree 隔离。"
tags:
  - "Git"
  - "GitHub"
  - "版本管理"
  - "新手"
prerequisite:
  - "2.1 界面与操作"
---

# Git 入门：第一次提交并同步到 GitHub

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/2-daily/git-basics-notes.mini.webp"
     alt="Git 入门：第一次提交并同步到 GitHub学霸笔记"
     data-zoom-src="/images/2-daily/git-basics-notes.webp" width="1200" height="669" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 把一个普通文件夹变成 Git 仓库（能提交、能看历史）
- 看懂 `git status`，知道哪些改动会被提交、哪些应该放进 `.gitignore`
- 把代码推到 GitHub，并用单人直推或分支 + PR 方式同步协作
- 用 OpenCode 一句话安全检查并提交代码，搭配 `permissions` 规则防止误推和泄密
- 搞懂 OpenCode `v2.5.1` 依赖 Git 的核心能力（项目识别、`/undo` / `/redo` 快照、`/diff`、`/review` 与 worktree 隔离）

---

## 你现在的困境

- 文件改坏了，想回到“刚才还能跑”的状态，只能靠手动复制粘贴备份
- 看到别人说“提个 PR”，知道它很重要，但不知道从哪一步开始
- 用 OpenCode 改代码时有点慌：怕 AI 一口气改太多，改错了不知道怎么回滚，或者不小心把 `.env` 推上去

<AdInArticle />

---

## 什么时候用这一招

- 当你准备开始一个“要认真维护”的项目（哪怕是个人小工具）
- 当你需要把本地代码同步到 GitHub，或者和别人协作
- 当你想解锁 OpenCode 完整的安全回滚（`/undo` / `/redo`）与代码审查（`/diff` / `/review`）体验

---

## 🎒 开始前的准备

- [ ] 有一个本地项目文件夹（新建也行）
- [ ] 已安装 Git（没装的话按下面装）
- [ ] 有一个 GitHub 账号，并能创建一个空仓库

先验证 Git 是否可用：

```bash
git --version
```

如果提示“command not found”或找不到命令，按系统安装：

::: code-group

```bash [macOS (Homebrew)]
brew install git
```

```bash [Ubuntu/Debian]
sudo apt update && sudo apt install -y git
```

```powershell [Windows (winget)]
winget install --id Git.Git -e
```

:::

---

## 核心思路

Git 其实就做三件事：

1. **记录快照**：把“现在的代码状态”存一份，起个名字（commit）
2. **对比变化**：随时看出“到底改了哪些行”
3. **同步协作**：把你的 commit 推到远端（GitHub），或者拉下来别人的 commit

最关键的心智模型是这张图：

```text
工作区 (Working Tree)
  |  git add
  v
暂存区 (Index)
  |  git commit
  v
历史记录 (Commits)
```

::: info 🤔 这三个词到底是什么意思？

- **工作区**：你正在编辑的文件夹（你肉眼看到的文件）
- **暂存区**：你“选中准备提交”的改动集合（还没正式进入历史）
- **提交（commit）**：一次“可回到的存档点”，每次提交都应该能说清“做了什么、为什么做”

:::

::: details Git 和 GitHub 有啥区别？

- **Git**：版本管理工具，在你电脑本地运行。
- **GitHub**：托管 Git 仓库的网站。你可以把本地仓库推上去做远端备份，或者发起 PR 和别人协作。

:::

接下来你会跑一遍“最小闭环”：初始化仓库 → 第一次提交 → 推到 GitHub。

之后日常开发有两条路线可选：

| 你现在的情况 | 推荐做法 | 你要记住的关键词 |
| --- | --- | --- |
| 你一个人写（个人项目 / 小工具） | 直接在 `main` 上提交并推送（不必开分支、不必 PR） | `status → diff → commit → push` |
| 你要协作（多人 / 有 CI / 有代码审查） | 分支 + PR | `branch → PR → merge → pull` |

::: tip 💡 OpenCode 的定位
你不需要死背一堆 Git 命令。更实用的工作流是：

1. 让 OpenCode 通过内置的 **`shell`** 工具先执行 `git status` / `git diff`，给你一份人话改动摘要
2. 确认无误后，再让它生成 commit message，并执行 `add` / `commit` / `push`
:::

---

## 跟我做

::: tip 💡 你可以在 OpenCode 里直接跑这些命令
在 OpenCode 的 TUI 输入框行首按 `!` 会切换到 **Shell 模式**（直接运行本地终端命令，例如输入 `git status`；按 `Esc`、行首 `Backspace` 或空输入 `Ctrl+C` 即可退回普通对话模式）。如果你更习惯另开普通终端窗口，也完全没问题。
:::

### 第 1 步：让 Git 认识你（只做一次）

**为什么**  
提交记录会写入作者姓名和邮箱；没配的话第一次 `git commit` 很容易直接报错。

```bash
git config --global user.name "你的名字"
git config --global user.email "你的邮箱"

# 检查一下
git config --global --get user.name
git config --global --get user.email
```

**你应该看到**：最后两行分别输出你刚配置的名字和邮箱。

::: warning ⚠️ 公司项目的提醒
如果在公司电脑上，填公司邮箱更合适；个人项目填你绑定 GitHub 的个人邮箱即可。
:::

### 第 2 步：创建仓库（init 或 clone 二选一）

**为什么**  
没有 `.git` 目录，Git 就没有历史可记录，OpenCode 也无法识别 Git 项目并启用文件快照（`snapshots`）。

::: code-group

```bash [我有一个本地文件夹（推荐新手）]
# 进入你的项目目录
cd /path/to/your/project

# 初始化仓库
git init
```

```bash [我从 GitHub 克隆已有仓库]
git clone https://github.com/<owner>/<repo>.git
cd <repo>
```

:::

**你应该看到**：`git init` 会提示已初始化空仓库；`git clone` 会把远端代码下载到本地目录。

顺手加一个 `.gitignore`（避免把依赖目录、构建产物、日志和密钥提交进仓库）：

```gitignore
# 依赖与构建产物
node_modules/
dist/
build/

# 日志
*.log

# 本地环境变量（不要提交到仓库）
.env
.env.local

# 系统/编辑器杂项
.DS_Store
.idea/
```

::: tip 💡 不想自己写？让 OpenCode 帮你挑“该忽略的文件”

你可以只说一句话，让 OpenCode 结合当前项目结构和 `git status` 生成或补全 `.gitignore`：

```text
帮我检查哪些文件不必要提交，添加到 .gitignore。

要求：
1) 先运行 git status 和 git diff（只看，不要提交或推送）
2) 只创建或修改 .gitignore，改完后把内容贴出来并逐条解释为什么要忽略
3) 如果发现 .env、密钥、token 等敏感文件，先停下提醒我
```

OpenCode `v2.5.1` 默认也会保护你的敏感环境变量文件：内置的 `permissions` 默认规则对读取 `*.env` 和 `*.env.*` 设为 **`ask`**（AI 每次读取都会弹窗请你批准），仅 `*.env.example` 默认 `allow`。
:::

::: warning ⚠️ `.gitignore` 有个“新手陷阱”
`.gitignore` 只对“还没被 Git 跟踪的文件”生效。

如果你之前已经把某个文件 commit 过，事后再写进 `.gitignore` 也不会把它从仓库删掉。正确做法是先移除 Git 跟踪（保留你本地硬盘上的文件），再提交一次：

```bash
git rm --cached <file>
git commit -m "chore: stop tracking <file>"
```

如果误提交的是 API Key、密码或令牌，不要只做 `rm --cached`，务必立刻去对应平台把该密钥作废并重新生成。
:::

::: warning ⚠️ 已有项目 `.gitignore` 别直接覆盖
如果脚手架已经生成了项目专属 `.gitignore`，在其基础上按需补充即可，不要整份覆盖。
:::

### 第 3 步：做第一次提交（first commit）

**为什么**  
第一次提交相当于“存档点 0”。从这一刻起，你随时能对比后续改动、回溯到干净起点。

```bash
# 看看当前状态
git status

# 把要提交的改动加入暂存区（第一次一般直接全加）
git add .

# 提交
git commit -m "init"
```

**你应该看到**：再次执行 `git status` 时，从一堆红色“未跟踪/已修改”变成 `working tree clean`（工作区干净）。

再看一下提交历史：

```bash
git log --oneline -5
```

**你应该看到**：出现一行带短哈希的 `init` 记录。

### 第 4 步：把本地仓库推到 GitHub（第一次同步）

**为什么**  
Git 历史默认只存在本机硬盘；推到 GitHub 后，你才有异地备份和多人协作入口。

1. 在 GitHub 新建一个空仓库（建议不要勾选 README 和 `.gitignore`，保持完全空仓库）。
2. 确认当前本地分支名：

```bash
git branch --show-current
```

如果你看到的是 `master`，建议顺手改名为现在主流的 `main`：

```bash
git branch -M main
```

3. 绑定远端并首次推送 `main`：

```bash
git remote -v

# 如果你是 git init 初始化的仓库：添加 origin
# 如果你是 git clone 下来的仓库：origin 通常已存在，跳过这一行
git remote add origin https://github.com/<owner>/<repo>.git

# 确保在 main 分支并推送
git checkout main
git push -u origin main
```

**你应该看到**：刷新 GitHub 仓库页面，能看到 `main` 分支和你刚刚提交的文件。

::: warning ⚠️ 如果 push 让你输入密码并报错
GitHub 已不再支持账号密码直接推送。你需要二选一：

- 用 HTTPS：在密码处填写 **Personal Access Token**（PAT）
- 或改用 SSH：把本机 SSH 公钥添加到 GitHub 账号

这一步属于 GitHub 账号认证配置，和 OpenCode 无关，按 GitHub 页面提示配通即可。
:::

### 第 5 步：用 OpenCode 一句话安全提代码（单人日常节奏）

**为什么**  
一个人维护项目时，最稳的节奏是“每完成一个小功能，就留一个清晰存档点并推送”。直接交给 OpenCode，省得自己反复手敲命令和绞尽脑汁写 commit message。

最省事的一句话版：

```text
总结下这次修改，提交并推送。
```

::: tip 🛡️ 推荐的安全版提示词（避免“盲推”）
想每次推送前都过一遍眼，用这句更稳：

```text
先检查 git status 和 git diff，总结改动并给出建议的 commit message；
等我确认后再执行 git add、commit 和 push。

注意：如果发现 .env、密钥、token 或大体积构建产物，先停下提醒我。
```
:::

**你应该看到**：
- OpenCode 调用内置的 **`shell`** 工具执行 `git status` / `git diff`
- 先输出改动摘要和建议的 commit message，等你回复“确认”后再提交并推送
- 推送完成后，GitHub 仓库立刻能看到最新提交

::: details 🔒 进阶加固：用 `opencode.json` 的 `permissions` 给高风险 Git 命令加门禁
如果你怕 AI 一时兴起直接执行 `git push` 或破坏性命令，可以在项目或全局 `opencode.json` 里用 `v2.5.1` 的 **`permissions` 规则数组**（后匹配规则覆盖前面的规则）加一层硬保护：

```json
{
  "permissions": [
    { "action": "shell", "resource": "git push*", "effect": "ask" },
    { "action": "shell", "resource": "git reset --hard*", "effect": "deny" }
  ]
}
```

配置后，每当 AI 试图通过 `shell` 工具执行 `git push` 时都会弹窗等你点批准，而 `git reset --hard` 会被直接拦截。完整规则写法详见 [5.5 权限控制](../5-advanced/05-permissions)。
:::

::: details 协作路线（可选）：分支 + PR
当仓库开了 `main` 分支保护，或者团队要求每次合并前跑 CI 和代码审查时，走“分支 + PR”路线：

```bash
# 切出新分支并提交
git checkout -b feature/first-change
git add -A
git commit -m "feat: first change"
git push -u origin feature/first-change
```

随后在 GitHub 页面创建 Pull Request：base 选 `main`，compare 选 `feature/first-change`。等审核通过并合并后再同步本地。
:::

### 第 6 步：保持本地与 GitHub 同步

**为什么**  
只要远端仓库有新变化（换电脑 push 了、在网页合并了 PR、或同事提交了新代码），本地就需要拉取同步，避免后面冲突越攒越多。

推荐养成两个简单习惯：
- 开工前先 `pull`
- 收工前 `commit + push`

```bash
git checkout main
git pull
```

如果刚才走的是 PR 路线，合并后可以顺手清理已合并的本地分支：

```bash
git branch -d feature/first-change
```

**你应该看到**：`git log --oneline -5` 里已经包含远端最新合并的提交。

---

## OpenCode 为什么强烈建议你用 Git？

在 OpenCode `v2.5.1` 里，只要项目是一个 Git 仓库，下面这些高频能力就会自动解锁：

| OpenCode 能力 | 背后怎么用到 Git | 日常怎么用 |
| --- | --- | --- |
| **稳定识别项目** | 从当前目录向上查找 `.git`，优先按规范化的 Git remote URL（或缓存 ID / 首个 root commit）生成项目 ID | 同仓库会话历史、配置和切换列表始终归属清晰 |
| **`/undo` 与 `/redo` 回滚** | 默认开启 `snapshots`：在 `~/.local/share/opencode/snapshot/` 维护独立内部 Git 快照仓库，不污染你的 `git log` 与暂存区 | AI 改歪了直接输 `/undo` 一键还原文件，后悔了再输 `/redo` 恢复 |
| **`/diff` 改动面板** | 通过 Git VCS 适配器实时读取工作区状态与文件差异 | 在 TUI 里输 `/diff`，按文件树直观审阅本轮或当前未提交改动 |
| **`/review` 一键审查** | 内置代码审查命令，自动结合 `git diff` / `git status`（或 `gh pr diff`）读取变更与完整上下文 | 输入 `/review` 审未提交改动，或 `/review <commit\|branch\|pr>` 审指定范围 |
| **Worktree 并行隔离** | 利用 Git Worktree 在同仓库下开独立工作目录和分支，互不打架 | TUI 里用 `/worktrees` 管理，或 CLI 跑 `opencode run --worktree[=name] "任务"` 开隔离新会话 |

::: info 🤔 `/undo` 和 `git reset` 的边界（别误会）
- `/undo` 依托 OpenCode 内部 `snapshots`（默认开启，可在 `opencode.json` 用 `"snapshots": false` 关闭），只撤销**本会话中 AI 改动过的工作区文件**。
- 它**不是** `git reset`，不会改写你已经 `git commit` 或 `git push` 的提交历史。
- 如果改错的内容已经提交了，最稳妥的做法是再做一次新 commit 修复；已经 push 到多人共享分支时，更不要随便强推改历史。
:::

::: tip 💡 想并行开发多个分支，又不想反复 `git stash`？
等你熟悉今天的基础闭环后，强烈建议看看 [5.25 Git Worktree：多分支并行开发](../5-advanced/25-git-worktree)。用 TUI 的 `/worktrees`、Desktop 新建会话界面，或者命令行 `opencode run --worktree=fix-login "任务"`（注意名字用 `=` 连接，且 `--worktree` 只能开新会话，不能与 `--continue` / `--session` 联用），就能让多个 AI 会话在不同分支的独立目录里同时干活。
:::

---

## 检查点 ✅

- [ ] `git status` 显示 `working tree clean`
- [ ] `git log --oneline -5` 至少能看到 1-2 条提交记录
- [ ] `git remote -v` 能看到 `origin` 指向你的 GitHub 仓库
- [ ] GitHub 页面上能看到最新提交（走 PR 路线则能看到 PR）
- [ ] 本地执行 `git pull` 不报错，提示 `Already up to date.` 或顺利拉到新提交

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| `git commit` 报 `Please tell me who you are` | 没设置作者姓名和邮箱 | 按第 1 步执行 `git config --global user.name` 和 `user.email` |
| `git status` 看到一堆生成文件，不敢提交 | 缺少或漏配 `.gitignore` | 先补全 `.gitignore`，再用 `git status` 确认待提交列表 |
| `git push` 提示输密码后失败 | GitHub 禁用账号密码推送 | 改用 PAT（HTTPS）或配置 SSH Key |
| 远端默认分支和本地不一致（`main` / `master` 混用） | 本地默认分支名不同 | 先 `git branch --show-current` 确认，再用 `git branch -M main` 改名后推送 |
| 不小心把 `.env` 提交进仓库 | 没写 `.gitignore`，或写之前就已提交过 | 立刻去平台作废并重建密钥，再执行 `git rm --cached .env` 并清理历史 |
| `git remote add origin` 提示 `remote origin already exists` | 仓库是 `git clone` 下来的 | 跳过添加；如需修改远端地址用 `git remote set-url origin <url>` |
| GitHub 建库时勾了 README，push 提示冲突 | 远端已有初始提交，不是空仓库 | 新手最省事是重建一个空仓库；或先 `git pull --rebase origin main` 再 push |
| 直接 push `main` 被拒绝 | 仓库开启了分支保护规则 | 改走“分支 + PR”路线，或调整仓库保护设置 |
| 在普通非 Git 文件夹里 `/undo` 不能还原文件 | OpenCode 的 `snapshots` 仅在 Git 仓库中启用 | 先在项目根目录执行 `git init` 并做一次初始提交 |

---

## 本课小结

你学会了：

1. **Git 三段式闭环**：工作区 → 暂存区（`git add`）→ 历史提交（`git commit`）→ 同步远端（`git push` / `git pull`）
2. **用 OpenCode 安全提代码**：借助 `shell` 工具先审 `status` / `diff` 再提交，配合默认 `.env` 弹窗保护和 `permissions` 规则数组防误操作
3. **OpenCode 的 Git 生态加成**：稳定项目识别、`/undo` / `/redo` 无侵入快照、`/diff` 面板、`/review` 审查，以及进阶的 `/worktrees` 与 `opencode run --worktree` 隔离开发

---

## 下一课预告

> 下一课建议你接着看 **[B3 文档与 Git](../4-scenarios/coder-docs-git)**，或者进阶了解 **[5.25 Git Worktree](../5-advanced/25-git-worktree)**。
>
> 在实战场景里，你会把今天的 Git 基础进一步串起来：
> - 让 OpenCode 自动梳理变更、生成规范 commit 消息与 PR 描述
> - 结合 `/diff`、`/review` 和 `/undo` / `/redo` 把控每一轮 AI 改动
> - 用 Worktree 同时推进多个功能分支，互不干扰

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| TUI 输入框行首按 `!` 切换 Shell 模式及退出按键 | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1124-L1167) | 1124-1167 |
| 内置 `shell` 工具注册名称与执行定义 | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L79) | 33-79 |
| 默认 `permissions` 规则数组（`*.env` / `*.env.*` 默认 `ask`，`*.env.example` 默认 `allow`） | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L62) | 48-62 |
| 项目识别：从 `.git` / `.hg` 向上查找根并按 remote / root commit 生成项目 ID | [`packages/core/src/project.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/project.ts#L50-L66) | 50-66 |
| Git 项目 ID 解析（remote URL 优先，回退缓存 ID 与首个 root commit） | [`packages/core/src/project.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/project.ts#L330-L396) | 330-396 |
| Git VCS 适配器（`init`、分支查询、`status` 与 `diff`） | [`packages/core/src/plugin/vcs/git.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/vcs/git.ts#L28-L119) | 28-119 |
| Snapshot 仅在 Git 仓库且 `snapshots` 启用时工作，使用独立内部快照仓库 | [`packages/core/src/snapshot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/snapshot.ts#L102-L160) | 102-160 |
| `Git.tree.restore` 通过临时索引执行 `git checkout <tree>` 批量恢复文件并移除新增文件 | [`packages/core/src/git.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/git.ts#L1125-L1180) | 1125-1180 |
| `/undo` 与 `/redo` 对应的 `SessionRevert.stage` / `clear` 快照回滚实现 | [`packages/core/src/session/revert.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/revert.ts#L22-L76) | 22-76 |
| TUI `/undo`、`/redo` 与 `/diff` 命令注册 | [`packages/tui/src/routes/session/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/index.tsx#L1310-L1354) | 1310-1354 |
| TUI `/diff` 差异面板与全屏视图入口 | [`packages/tui/src/feature-plugins/system/diff-viewer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/feature-plugins/system/diff-viewer.tsx#L1316-L1340) | 1316-1340 |
| 内置 `/review` 代码审查命令注册 | [`packages/core/src/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command.ts#L29-L47) | 29-47 |
| `opencode run --worktree` 参数定义与新会话互斥校验 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L442-L445) | 442-445 |

**关键配置与约束**：
- `snapshots`（`packages/schema/src/config.ts#L72-L73` & `packages/core/src/config/plugin/observers.ts#L93-L102`）：默认启用，仅对本地 Git 仓库生效，用于支撑 `/undo` / `/redo` 文件快照恢复。
- `opencode run --worktree`（`packages/cli/src/run/run.ts#L61-L62`）：仅用于启动全新隔离会话，不能与 `--continue` 或 `--session` 同时使用。

</details>
