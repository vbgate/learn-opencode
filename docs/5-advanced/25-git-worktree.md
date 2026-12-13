---
title: Git Worktree：多分支并行开发的优雅姿势 | OpenCode 教程
subtitle: 告别 stash，一个仓库同时跑多个分支
course: OpenCode 中文实战课
stage: 第五阶段
lesson: "5.25"
duration: 22 分钟
practice: 25 分钟
level: 进阶
description: 学习 Git Worktree，在同一个仓库中同时检出多个分支，告别频繁切换和 stash 冲突，并用 OpenCode 的 /worktrees 命令、Desktop 新建会话界面和 --worktree 参数让 AI 直接在 worktree 里并行干活。
tags:
  - Git
  - worktree
  - 并行开发
  - 分支管理
  - 桌面端
prerequisite:
  - 2.2 管理对话
  - Git 基础操作
---

# Git Worktree：多分支并行开发

> 💡 **一句话总结**：`git worktree` 让你在同一个仓库中同时检出多个分支，切换就是 `cd`，不用 stash。

---

## 学完你能做什么

- 在不中断当前工作的情况下，切换到另一个分支处理紧急任务
- 同时开发多个功能分支，互不干扰
- 用 TUI 的 `/worktrees` 或 Desktop 新建会话界面，让 OpenCode 直接在 worktree 里开会话
- 用一条命令让 AI 自己建、查、删 worktree
- 理解 worktree 与 stash、clone 的区别，选择最适合的方案

---

## 你现在的困境

你正在 `feature/new-api` 分支开发新功能，代码改了一半。突然：

- 生产环境出 Bug，需要切到 `hotfix` 紧急修复
- 同事发来 PR，需要本地跑一下看看效果
- 想对比一下旧版本的某个实现细节

传统做法：

```bash
git stash          # 暂存当前修改
git checkout hotfix  # 切换分支
# ... 修复 bug ...
git checkout feature  # 切回来
git stash pop      # 恢复修改（可能冲突！）
```

**问题**：
- stash 可能冲突
- 上下文丢失，恢复心智成本高
- 每次切换都要重新建立状态

---

## 什么时候用这一招

- 当你需要：同时处理多个分支的任务
- 而且不想：反复 stash、切换、恢复

---

## 🎒 开始前的准备

> 确保你已经完成以下事项：

- [ ] 了解 Git 分支的基本操作
- [ ] Git 版本 >= 2.5（2015 年发布，基本都有）

```bash
git --version
# git version 2.43.0 (ok)
```

---

## 核心概念

### 什么是 Git Worktree？

**Git Worktree**（工作树）是 Git 2.5 引入的功能，允许**同一个仓库**拥有**多个工作目录**，每个目录可以检出不同的分支。

```
# 传统方式：一个目录，一次只能在一个分支
my-project/        ← 只能是 main 或 feature，不能同时

# Worktree 方式：多个目录，多个分支并行
my-project/        ← main 分支
my-project-hotfix/ ← hotfix 分支（独立的目录）
my-project-review/ ← PR 分支（独立的目录）
```

### 为什么比其他方案更好？

| 对比项 | git stash | git clone | git worktree |
|--------|-----------|-----------|--------------|
| 磁盘占用 | 无 | 高（完整复制） | 低（共享 .git） |
| 分支并行 | ❌ 串行 | ✅ 并行 | ✅ 并行 |
| 上下文保留 | ❌ 丢失 | ✅ 独立 | ✅ 独立 |
| 同步成本 | 无 | 高（分别 fetch） | 低（共享数据） |
| 适用场景 | 临时切换（几分钟） | 需要完全隔离 | 长期并行开发 |

### 工作原理

当你执行 `git worktree add ../hotfix hotfix-branch`：

1. **创建目录**：`../hotfix/`
2. **检出分支**：把 `hotfix-branch` 的文件放到这个目录
3. **建立链接**：新目录的 `.git` 是一个**文件**，指向主仓库

```bash
# 主仓库的 .git 是目录
ls -la project/.git
drwxr-xr-x  .git/

# worktree 的 .git 是文件
ls -la ../hotfix/.git
-rw-r--r--  .git  # 内容：gitdir: /path/to/project/.git/worktrees/hotfix
```

所有 worktree 共享同一份 Git 对象数据库：
- 在任意 worktree 提交，其他 worktree 立即可见
- `git fetch` 一次，全部更新

---

## 跟我做

### 第 1 步：查看当前 worktree

**为什么**  
了解当前仓库的工作树状态。

```bash
cd your-project
git worktree list
```

**你应该看到**：

```
/path/to/your-project  abc1234 [main]
```

只有一行，表示只有一个工作目录（默认的）。

---

### 第 2 步：创建一个新的 worktree

**为什么**  
在不影响当前工作的情况下，同时开发另一个分支。

假设你现在在 `main` 分支，需要去 `hotfix/login` 修 bug：

```bash
# 语法：git worktree add <路径> <分支名>
git worktree add ../my-project-hotfix hotfix/login
```

**你应该看到**：

```
Preparing worktree (checking out 'hotfix/login')
HEAD is now at abc1234 Fix login validation
```

::: tip 目录位置建议
把 worktree 放在**同级目录**（`../项目名-分支名`），而不是项目内部。

❌ 不要：`git worktree add ./hotfix`  
✅ 推荐：`git worktree add ../my-project-hotfix`
:::

---

### 第 3 步：在 worktree 中工作

**为什么**  
体验独立的开发环境，互不干扰。

```bash
# 切换到新目录
cd ../my-project-hotfix

# 现在你在 hotfix/login 分支
git branch
# * hotfix/login

# 正常开发、提交
git add .
git commit -m "Fix login validation bug"
git push
```

与此同时，你的**原目录**完全不受影响：

```bash
cd ../your-project
git status
# 仍然是之前的状态，未提交的改动都在
```

---

### 第 4 步：查看所有 worktree

**为什么**  
确认你的工作树列表。

```bash
git worktree list
```

**你应该看到**：

```
/path/to/your-project       abc1234 [main]
/path/to/my-project-hotfix  def5678 [hotfix/login]
```

---

### 第 5 步：删除 worktree

**为什么**  
任务完成后清理，避免工作树堆积。

```bash
# 回到主目录
cd /path/to/your-project

# 删除 worktree
git worktree remove ../my-project-hotfix
```

**你应该看到**：目录被删除，worktree 列表只剩一行。

如果有未提交的修改，需要强制删除：

```bash
git worktree remove --force ../my-project-hotfix
```

---

### 第 6 步：让 OpenCode 接管 worktree

**为什么**  
手敲 `git worktree add` 完全够用。交给 OpenCode 管的好处是：目录会被登记进项目清单，创建后能自动跑启动脚本，界面里可以切换和清理，AI 也能自己动手。v2.5.1 有三个入口，按你用的界面选。

::: warning v1 教程里的 /workspaces 已经改名
v2.5.1 源码里没有 `/workspaces` 命令，也不再读取 `OPENCODE_EXPERIMENTAL_WORKSPACES` 环境变量（它们只留在 v1 文档里）。终端里对应的是 `/worktrees`，不需要任何开关。
:::

#### 入口 1：终端 TUI 的 /worktrees

在任意会话里输入：

```
/worktrees
```

**你应该看到**：标题为 `Worktrees` 的列表，列出项目主目录和已登记的 worktree，当前所在的排在最前。

| 按键 | 操作 | 说明 |
|-----|------|------|
| <kbd>Ctrl</kbd>+<kbd>A</kbd> | new | 新建 worktree。先起名，留空用随机名，按 <kbd>Tab</kbd> 帮你生成一个。在首页打开时，要等你发出第一条消息才创建，新会话直接落在里面；在会话里打开时会立刻创建，并跳到新目录的首页 |
| <kbd>Ctrl</kbd>+<kbd>M</kbd> | move | 把当前会话挪到选中的目录（只在会话里打开时出现） |
| <kbd>Ctrl</kbd>+<kbd>D</kbd> | delete | 删除选中的 worktree，要按两次确认 |
| <kbd>Ctrl</kbd>+<kbd>R</kbd> | refresh | 重新执行 `git worktree list`，同步最新状态 |

三个细节：
- 列表打开时会自动刷新一次，上面第 2 步里手工建的 worktree 也会被认出来
- 能删的是带策略的 worktree：OpenCode 自建的，以及刷新时发现的 Git worktree（包括你手工 `git worktree add` 的）。项目主目录那一行和会话子目录行不能删
- 要删的 worktree 里有未提交改动时，第一次会失败，并弹出 `Delete worktree? This worktree has file changes. Do you want to delete it anyway?`，选 `delete` 才会强制删除

也可以从「打开」对话框进入：按 <kbd>Ctrl</kbd>+<kbd>O</kbd>，选中项目后按 <kbd>→</kbd>（Show project worktrees），再按 <kbd>Ctrl</kbd>+<kbd>N</kbd>（New worktree），输入名字后回车，留空同样是随机名；回车后立刻创建，并切换到新目录。

#### 入口 2：Desktop 新建会话界面

Desktop 的新建会话界面自带 worktree 选择器。v2.2.2 起，点分支入口会直接打开当前项目的 worktree 列表，不用再先选项目；v2.2.5 又给它加上了快捷键。这个入口只对 Git 项目显示。

**A. 选一个已有 worktree，或者新建**

1. 打开 New Session（新建会话）标签，选中一个 Git 项目
2. 点输入框下方、项目名右边那个带分支图标的按钮，上面写着当前分支名（比如 `main`）
3. 在弹出的列表里选一个目的地

**你应该看到**：列表从上到下是三类：

| 列表项 | 含义 |
|-------|------|
| 项目名 | 主检出，也就是项目原本的目录 |
| `New worktree`（中文界面「新建工作区」） | 发第一条消息时新建一个 worktree |
| 各个目录名 | 已有的 worktree |

选了主检出或已有 worktree，输入框下方右侧的路径会跟着变，会话就跑在选中的目录。选 `New worktree` 时路径会先隐藏，等发出第一条消息、目录建好后才落进新目录。

| 操作 | macOS | Windows / Linux | 命令面板里的名字 |
|-----|-------|-----------------|----------------|
| 打开 worktree 选择器 | <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>O</kbd> | <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>O</kbd> | Choose worktree（选择工作树） |
| 选基础分支 | <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>B</kbd> | <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>B</kbd> | Choose base branch（选择基础分支） |
| 依次切换会话位置 | <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>L</kbd> | <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>L</kbd> | Cycle session location（依次切换会话位置） |

**B. 选了 New worktree 之后，再选「基础分支」**

在列表里选 `New worktree` 后，刚才的分支按钮会换成基础分支选择器。它默认沿用主检出的当前分支，显示成 `from main`（中文界面「基于 main」）；主检出没有分支名时（比如处于分离头指针）才显示 `Choose base branch`（「选择基础分支」）。点它或按 <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>B</kbd> 可以改选，列表第一项是 `Use main checkout`（回到主检出，不新建），下面是各个分支，可以输入关键字过滤。这个快捷键只在这个选择器出现时生效。选好分支再发第一条消息。

**C. 发第一条消息时发生了什么**

1. OpenCode 执行 `git worktree add --detach -- <目录> <基准>`，在基准提交上建出新目录。基准就是基础分支选择器里的分支；未带分支时（比如主检出处于分离头指针，或者走的是 TUI、CLI、Agent 入口）用当前的 `HEAD`
2. 在新目录里运行项目的 Worktree 启动脚本（如果配了，见下文）
3. 在新目录里创建会话

::: warning 新 worktree 是「分离头指针」，没有分支名
v2.5.1 创建时用的是 `--detach`，新目录停在基准提交上，不会自动建分支。想让改动挂到一个命名分支上，进去后自己建一个：

```bash
git switch -c feature/my-task
```
:::

#### 入口 3：命令行 --worktree

脚本或 CI 里想在一个干净的 worktree 里跑一次性任务，用 `opencode run` 的 `--worktree`（简写 `-w`）：

```bash
# 随机名字的 worktree
opencode run --worktree "修复登录校验的 bug"

# 指定名字
opencode run --worktree=fix-login "修复登录校验的 bug"
```

**你应该看到**：输出里先有一行 `worktree <新目录路径>`，然后才开始执行任务。

- 名字必须用 `=` 紧贴参数：`--worktree=fix-login`。写成 `--worktree fix-login "任务"` 时，`fix-login` 会被当成任务内容的一部分，worktree 用随机名
- `--worktree` 只能开新会话，和 `--continue`、`--session` 一起用会直接报错退出
- 如果你是在项目的子目录里执行的，新 worktree 里对应的子目录会保留为会话目录

`opencode run` 的其他用法见 [CLI 自动化](/5-advanced/24-cli-automation)。

#### 让 AI 自己动手

也可以在会话里直接说：

```
帮我开一个叫 fix-login 的 worktree，在里面修登录 bug，修完把它删掉
```

OpenCode 给 Agent 提供了三个工具：`worktree_create`（建，返回目录）、`worktree_list`（列出本项目的 worktree）、`worktree_remove`（删）。删除会动文件，所以和改文件一样需要你确认一次权限。这三个工具只在本地环境里提供，`worktree_create` 的名字必填。

**你应该看到**：Agent 调用 `worktree_create` 后返回 `Created worktree in <目录>.`；调用 `worktree_remove` 时弹出编辑权限确认。

::: details 源码里的 workspace 和 worktree 是两回事
v2.5.1 的 `packages/core/src/worktree.ts` 和 `worktree/` 目录管 Git worktree（建、删、发现），内置一个 `git` 策略。`packages/core/src/workspace.ts` 管的是另一套东西：由环境 provider 托管的逻辑工作区（创建、连接、空闲挂起、销毁）。v1 时期的 workspace adapter 和 `control-plane/` 目录在 v2 里已经不存在。
:::

---

## v2.5.1 的 worktree 配置

### 配置项只有 1 个：worktree.directory

```jsonc
{
  // 新 worktree 的父目录。相对路径按项目主检出目录算，也支持 ~/ 开头
  "worktree": { "directory": "../.worktrees" }
}
```

- 不配的话，默认放在 OpenCode 的数据目录下：`<数据目录>/worktree/<项目 ID 前 6 位>/<名字>`
- 名字不填会随机生成；重名时自动换成 `-2`、`-3`……最多试到 `-10`，还不行就报错
- 上面「放在同级目录」的建议是给手敲 `git` 的人用的约定。OpenCode 自建的 worktree 由它自己登记和清理，放在默认位置也可以

### 给项目配「Worktree 启动脚本」

worktree 是一份全新的检出，`node_modules` 和 `.env` 都不会带过去。Desktop 里可以给项目配一段启动脚本，每次建完 worktree 自动跑一遍。位置在 **Settings › Projects › 点进项目 › Worktree startup script**，比如：

```bash
cp "$OPENCODE_WORKTREE_BASE/.env" .   # 把主目录的 .env 复制过来
bun install                           # 安装依赖
```

- 脚本在新 worktree 目录里执行，非 Windows 上由 `bash -lc` 包一层
- `$OPENCODE_WORKTREE_BASE` 是主检出目录，`$OPENCODE_WORKTREE_PATH` 是新建的 worktree 目录
- 脚本失败的话，刚建的 worktree 会被删掉，这次创建算失败

### Desktop 偏好：默认在新 worktree 里开会话

想让每个新会话都自动隔离，把 **Settings › Preferences（偏好设置）** 里 General 区的 **Default environment（默认环境）** 设成 `New worktree`。这一项的完整说明见 [桌面工作台实战](/2-daily/07-desktop-app)。

---

## 清理：谁会被删，谁会被留下

| 入口 | 行为 |
|-----|------|
| TUI `/worktrees` 里按 <kbd>Ctrl</kbd>+<kbd>D</kbd> | 可删带策略的 worktree，含 OpenCode 自建和刷新发现的外部 Git worktree；项目主目录和子目录行不能删。有未提交改动时先失败，二次确认后强制删除 |
| Desktop：Settings › Worktrees（中文界面「工作区」） | 按项目筛选，每行显示关联会话数和最后活跃时间，可以逐个删 |
| Desktop 批量：Delete worktrees without sessions | 只删没有关联会话的；有未合并改动、正在使用，或主目录缺失无法检查状态的会保留 |
| Desktop 批量：Delete all worktrees | 当前筛选下的全部；有未合并改动、关联会话、正在使用，或无法检查状态的会保留 |
| Agent 的 `worktree_remove` | 需要编辑权限确认 |

三点说明：
- 删 worktree 不删会话历史。会话还在，但它的目录没了；在 TUI 里再打开会提示 `Session location unavailable`，选 `Choose directory` 可以把它挪到别的目录，或者当场重建一个 worktree
- Desktop 里如果有未发送的草稿标签正指向被删的目录，删除后草稿会自动切回项目主目录
- 被 `rm -rf` 掉的目录，在 TUI 里按 <kbd>Ctrl</kbd>+<kbd>R</kbd> 刷新后会从列表里清掉

### 关闭项目时，一起收掉 worktree 的标签页

从 v2.5.0 起，在 **Settings › Projects** 里对项目点 `...` 选 **Close（关闭）**，OpenCode 会关闭这个项目在当前服务器上的所有标签页，包括跑在它各个 worktree 目录里的会话标签，然后把项目从活跃列表里收起。它不删文件，也不删会话。完整说明见 [桌面工作台实战](/2-daily/07-desktop-app)。

---

## 检查点 ✅

- [ ] 理解了 worktree 是什么，为什么比 stash/clone 更好
- [ ] 能用 `git worktree add` 创建新的工作树
- [ ] 能用 `git worktree list` 查看所有工作树
- [ ] 能用 `git worktree remove` 删除工作树
- [ ] 能用 TUI 的 `/worktrees` 或 Desktop 新建会话界面，建一个 worktree 并在里面开会话
- [ ] 知道新建的 worktree 是分离头指针，需要自己 `git switch -c`

---

## 进阶：最佳实践

### 1. 裸仓库模式（Bare Repo Pattern）

如果你长期需要多个 worktree，推荐使用「裸仓库」模式：

```bash
# 克隆为裸仓库（没有工作区）
git clone --bare git@github.com:user/repo.git repo.git

cd repo.git

# 创建 worktree（分支名作为目录名）
git worktree add main main
git worktree add ../feature feature-branch
git worktree add ../hotfix hotfix-branch
```

目录结构：

```
code/
├── repo.git/       # 裸仓库（只有 .git 数据）
│   └── main/       # worktree：main 分支
├── feature/        # worktree：feature 分支
└── hotfix/         # worktree：hotfix 分支
```

**优势**：
- 所有分支地位平等，无主副之分
- 目录结构清晰，分支名 = 目录名
- `fetch` 一次，全部 worktree 更新

### 2. 命名规范

| 风格 | 示例 | 适用场景 |
|------|------|---------|
| 项目-分支 | `my-project-hotfix` | 临时 worktree |
| 分支名直接用 | `feature/login` | 裸仓库模式 |
| 项目名 + 用途 | `my-project-review` | PR review 专用 |

### 3. 定期清理

养成习惯：合并完分支后立即删除 worktree。

```bash
# 删除已合并分支的 worktree
git worktree remove ../feature-done
git branch -d feature-done

# 清理孤立的 worktree 记录（比如手动 rm -rf 了目录）
git worktree prune
```

### 4. 配合 IDE

每个 worktree 可以作为**独立项目**打开：

```bash
# VS Code
code ../my-project-hotfix

# IntelliJ
# Open → 选择目录
```

这样每个分支有独立的：
- 运行配置
- 断点
- 打开的文件

### 5. 长任务放进 worktree 里跑

让 `/goal` 这类会连续多轮自动改文件的任务在一个独立的 worktree 里跑，主目录完全不受影响，结果不满意就把 worktree 删掉。需要多路并行改同一批文件时，每一路各开一个 worktree，文件层面就不会互相踩。写法见 [/goal 与后台 Subagents](/3-workflow/04-goal-mode)。

---

## 踩坑提醒

### ⚠️ 同一分支不能同时检出

```bash
# 假设 main 已经在主目录检出
git worktree add ../another-main main
# fatal: 'main' is already checked out at '/path/to/project'
```

**解决方法**：创建新分支

```bash
git worktree add -b hotfix/from-main ../hotfix main
```

### ⚠️ worktree 目录不要放在项目内部

```bash
# ❌ 错误：会在项目内创建目录
git worktree add ./hotfix branch-name

# ✅ 正确：同级目录
git worktree add ../project-hotfix branch-name
```

放在内部会导致：
- Git 忽略规则混乱
- 工具脚本路径错误
- 心理上觉得「不属于这个项目」

### ⚠️ node_modules 会重复

每个 worktree 都是独立的工作目录，依赖需要**分别安装**：

```bash
cd ../project-hotfix
npm install  # 或 pnpm install
```

如果项目很大，这是主要的时间成本。

**缓解方法**：
- 给项目配 Worktree 启动脚本（见上文），建完自动安装
- pnpm 全局 store（硬链接，省空间）
- 配置共享的缓存目录

### ⚠️ stash 是全局的

所有 worktree 共享同一个 stash 列表：

```bash
# 在 worktree A 中 stash
git stash push -m "WIP feature"

# 在 worktree B 中可以看到
git stash list
```

这可能导致混乱。建议：**用 worktree 就不要用 stash**。

### ⚠️ OpenCode 相关的坑

| 现象 | 原因 | 解决 |
|-----|------|------|
| 输入 `/workspaces` 没反应 | v2 里已改名为 `/worktrees` | 用 `/worktrees` |
| 设了 `OPENCODE_EXPERIMENTAL_WORKSPACES=1` 没效果 | v2 不再读取这个变量 | 直接用 `/worktrees`，不需要开关 |
| Desktop 新建会话界面没有分支按钮 | 当前选中的不是 Git 项目 | 先 `git init`，或换一个项目 |
| 新 worktree 里 `git status` 显示 detached HEAD | OpenCode 创建时用的是 `git worktree add --detach` | `git switch -c <分支名>` |
| TUI 里某一行的 delete 是灰的 | 这一行是项目主目录或会话子目录；也可能是手工建的 worktree 还没刷新出策略 | 先按 <kbd>Ctrl</kbd>+<kbd>R</kbd> 刷新；主目录本来就不该在这里删 |
| 新 worktree 里缺 `.env`、缺依赖 | worktree 是全新检出，不带你手动放进去的文件 | 配 Worktree 启动脚本 |
| 删完 worktree 后旧会话打不开 | 会话历史还在，但目录没了 | 按提示 `Choose directory` 挪到别的目录，或重建 |

---

## 实际应用场景

### 场景一：紧急 Bug 修复

```
你在 feature/new-api 开发新功能
→ 产品：「生产环境挂了！」
→ git worktree add ../hotfix hotfix/urgent
→ cd ../hotfix，修复，部署
→ cd ../feature，继续开发
```

### 场景二：PR Review

```
同事：「帮我 review 一下这个 PR」
→ git fetch origin
→ git worktree add ../review origin/their-branch
→ cd ../review，运行测试，查看代码
→ review 完成，删除 worktree
```

### 场景三：并行对比测试

```
想对比新旧实现的效果
→ git worktree add ../old-version v1.0.0
→ git worktree add ../new-version v2.0.0
→ 两个目录同时运行，对比结果
```

---

## 常用命令速查

| 命令 | 用途 |
|------|------|
| `git worktree add <path> <branch>` | 创建 worktree |
| `git worktree add -b <new-branch> <path>` | 创建新分支 + worktree |
| `git worktree list` | 列出所有 worktree |
| `git worktree remove <path>` | 删除 worktree |
| `git worktree remove --force <path>` | 强制删除（有未提交修改） |
| `git worktree prune` | 清理孤立记录 |
| `git worktree lock <path>` | 锁定（防止误删） |
| `git worktree move <path> <new-path>` | 移动 worktree |

### OpenCode 里的 worktree 操作速查

| 你想做什么 | 怎么做 |
|-----------|-------|
| TUI 里建、切、删 worktree | `/worktrees` |
| TUI 从「打开」对话框进 worktree 列表 | <kbd>Ctrl</kbd>+<kbd>O</kbd>，选中项目按 <kbd>→</kbd> |
| Desktop 选 worktree | <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>O</kbd> / <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>O</kbd> |
| Desktop 选基础分支 | <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>B</kbd> / <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>B</kbd> |
| 命令行在新 worktree 里跑任务 | `opencode run --worktree[=名字] "任务"` |
| 让 Agent 建 worktree | 直接说，Agent 会用 `worktree_create` |
| 批量清理 | Desktop：Settings › Worktrees |

---

## 本课小结

| 概念 | 要点 |
|------|------|
| **是什么** | 一个仓库，多个工作目录，共享 .git 数据 |
| **解决什么** | 分支切换成本高、stash 风险、clone 浪费空间 |
| **何时使用** | 紧急修复、并行开发、PR review、对比测试 |
| **最佳实践** | 裸仓库模式、规范命名、定期清理 |
| **配置** | `worktree.directory` 决定新 worktree 的父目录；项目可配启动脚本 |
| **OpenCode 集成** | TUI `/worktrees`、Desktop 新建会话界面、`opencode run --worktree`、Agent 的 `worktree_*` 工具 |

---

## 相关课程

- [桌面工作台实战](/2-daily/07-desktop-app) - Projects 与 Worktrees 两个设置页、默认环境、内置浏览器
- [/goal 与后台 Subagents](/3-workflow/04-goal-mode) - 长任务和并发写入时用 worktree 做物理隔离
- [CLI 自动化](/5-advanced/24-cli-automation) - `opencode run` 的脚本用法
- [管理对话](/2-daily/02-sessions) - 会话的创建、切换与压缩

---

## 下一课预告

> 下一课我们学习 **[附录：实验性功能汇总](../appendix/experimental-features)**。
>
> 你会了解到：
> - 所有实验性功能的完整列表
> - 按需启用哪些功能
> - 环境变量配置技巧

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
|-----|---------|------|
| `worktree.directory` 配置 Schema | [`packages/schema/src/config/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/worktree.ts#L5-L10) | 5-10 |
| `worktree` 字段挂到顶层配置 | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L114-L116) | 114-116 |
| `~/` 与相对路径的解析 | [`packages/core/src/config/plugin/observers.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/observers.ts#L137-L158) | 137-158 |
| 策略接口、默认目录与内置策略注册 | [`packages/core/src/worktree/strategies.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/worktree/strategies.ts#L15-L68) | 15-68 |
| 内置 `git` 策略（建、删、列） | [`packages/core/src/worktree/git.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/worktree/git.ts#L10-L39) | 10-39 |
| `git worktree add --detach` / `remove` / `list --porcelain` | [`packages/core/src/git.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/git.ts#L1399-L1444) | 1399-1444 |
| worktree 清单的增删查 | [`packages/core/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/worktree.ts#L139-L191) | 139-191 |
| 创建流程、启动脚本与环境变量 | [`packages/core/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/worktree.ts#L209-L268) | 209-268 |
| 删除流程与强制删除 | [`packages/core/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/worktree.ts#L270-L307) | 270-307 |
| 重新发现与清理失效记录 | [`packages/core/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/worktree.ts#L309-L365) | 309-365 |
| 创建与删除的输入类型 | [`packages/schema/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/worktree.ts#L11-L27) | 11-27 |
| 项目的 `commands.start` | [`packages/schema/src/project.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/project.ts#L26-L31) | 26-31 |
| `worktree_create` / `worktree_list` / `worktree_remove` 工具 | [`packages/core/src/tool/plugin/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/opencode.ts#L188-L243) | 188-243 |
| `opencode run --worktree` 参数定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L420-L445) | 420-445 |
| `--worktree` 的取值必须用 `=` 连接 | [`packages/cli/src/framework/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/framework/flag.ts#L3-L12) | 3-12 |
| `--worktree` 与 `--continue` / `--session` 互斥 | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L59-L62) | 59-62 |
| 创建 worktree 并把会话切到新目录 | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L89-L100) / [`packages/cli/src/session-target.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/session-target.ts#L135-L159) | 89-100, 135-159 |
| TUI `/worktrees` 命令 | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L713-L722) | 713-722 |
| TUI 打开对话框与 Worktrees 对话框按键 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L112-L112) / [`277-281`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L277-L281) | 112, 277-281 |
| TUI Worktrees 对话框：列表、删除确认、新建与移动 | [`packages/tui/src/component/dialog-workspaces.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-workspaces.tsx#L126-L200) / [`226-319`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-workspaces.tsx#L226-L319) / [`373-403`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-workspaces.tsx#L373-L403) | 126-200, 226-319, 373-403 |
| TUI 起名对话框（`Tab` 生成随机名） | [`packages/tui/src/component/dialog-worktree-name.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-worktree-name.tsx#L6-L23) | 6-23 |
| TUI 打开对话框里的 Show project worktrees 与 `ctrl+n` | [`packages/tui/src/component/dialog-open.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-open.tsx#L383-L418) / [`449-480`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/dialog-open.tsx#L449-L480) | 383-418, 449-480 |
| TUI 新建 worktree：创建、首页延迟到发出消息、会话内立即创建并跳转 | [`packages/tui/src/component/prompt/move.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/move.tsx#L30-L62) / [`64-113`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/move.tsx#L64-L113) / [`134-144`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/move.tsx#L134-L144) / [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1382-L1408) | 30-62, 64-113, 134-144, 1382-1408 |
| 会话目录丢失后的恢复 | [`packages/tui/src/routes/session/location-missing.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/location-missing.tsx#L14-L81) | 14-81 |
| 标签页上的分支显示 | [`packages/tui/src/context/session-tabs-model.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/context/session-tabs-model.ts#L14-L22) | 14-22 |
| Desktop 入口只对 Git 项目显示 | [`packages/app/src/new-session/view.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/view.tsx#L117-L128) | 117-128 |
| Choose worktree 与 `mod+alt+o` | [`packages/app/src/new-session/view.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/view.tsx#L197-L219) | 197-219 |
| 分支按钮与当前分支标签 | [`packages/app/src/new-session/view.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/view.tsx#L264-L268) / [`308-377`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/view.tsx#L308-L377) | 264-268, 308-377 |
| Choose base branch 与 `mod+alt+b` | [`packages/app/src/new-session/workspace/selector.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/workspace/selector.tsx#L84-L92) | 84-92 |
| 基础分支列表（含 Use main checkout） | [`packages/app/src/new-session/workspace/selector.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/workspace/selector.tsx#L116-L122) / [`180-222`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/workspace/selector.tsx#L180-L222) | 116-122, 180-222 |
| Cycle session location 与 `mod+alt+l` | [`packages/app/src/new-session/commands.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/commands.tsx#L42-L49) / [`packages/app/src/new-session/workspace/controller.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/workspace/controller.ts#L55-L61) | 42-49, 55-61 |
| 目的地列表的三类选项 | [`packages/app/src/new-session/location/dialog.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/location/dialog.tsx#L206-L231) / [`296-302`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/location/dialog.tsx#L296-L302) | 206-231, 296-302 |
| 发第一条消息时创建 worktree | [`packages/app/src/new-session/composer-adapter.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/new-session/composer-adapter.ts#L163-L181) / [`packages/app/src/workspaces/create.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/workspaces/create.ts#L4-L23) | 163-181, 4-23 |
| Settings 的 Projects / Worktrees 标签页 | [`packages/app/src/settings/shell.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/shell.tsx#L50-L58) / [`77-81`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/shell.tsx#L77-L81) | 50-58, 77-81 |
| Worktrees 页：删除前检查与批量删除 | [`packages/app/src/settings/workspaces/workspaces.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/workspaces/workspaces.tsx#L208-L280) | 208-280 |
| Worktrees 页：删除后草稿标签切回主目录 | [`packages/app/src/settings/workspaces/workspaces.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/workspaces/workspaces.tsx#L362-L376) | 362-376 |
| Worktrees 页：批量删除菜单 | [`packages/app/src/settings/workspaces/workspaces.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/workspaces/workspaces.tsx#L485-L508) | 485-508 |
| 关闭项目（Close 菜单与关闭全部标签） | [`packages/app/src/settings/workspaces/project-options.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/workspaces/project-options.tsx#L74-L82) / [`packages/app/src/shell/tabs/project-sessions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/shell/tabs/project-sessions.ts#L61-L88) | 74-82, 61-88 |
| 标签归属到项目（含 worktree 目录） | [`packages/app/src/shell/tabs/project-sessions.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/shell/tabs/project-sessions.ts#L9-L24) | 9-24 |
| Default environment（默认环境） | [`packages/app/src/settings/general/general.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/general/general.tsx#L47-L72) | 47-72 |
| Worktree 启动脚本输入框 | [`packages/app/src/settings/workspaces/project.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/settings/workspaces/project.tsx#L170-L193) | 170-193 |
| 界面文案（英文） | [`packages/app/src/runtime/i18n/en.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/en.ts#L93-L93) / [`135-136`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/en.ts#L135-L136) / [`909-914`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/en.ts#L909-L914) / [`1759`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/en.ts#L1759-L1759) / [`1772-1807`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/en.ts#L1772-L1807) | 93, 135-136, 909-914, 1759, 1772-1807 |
| 界面文案（中文） | [`packages/app/src/runtime/i18n/zh.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/zh.ts#L97-L97) / [`564`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/zh.ts#L564-L564) / [`613`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/zh.ts#L613-L613) / [`640`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/zh.ts#L640-L640) / [`896`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/zh.ts#L896-L896) / [`910`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/zh.ts#L910-L910) / [`1178`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/runtime/i18n/zh.ts#L1178-L1178) | 97, 564, 613, 640, 896, 910, 1178 |
| workspace 与 worktree 是两套概念 | [`packages/core/src/workspace.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/workspace.ts#L112-L149) / [`packages/core/src/workspace/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/workspace/provider.ts#L22-L65) | 112-149, 22-65 |
| HTTP 接口（list / create / remove / refresh） | [`packages/core/src/plugin/skill/opencode/api/worktree.md`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/skill/opencode/api/worktree.md) | 全文件 |

**关键常量**：
- 默认目录 `path.join(global.data, "worktree", project.id.slice(0, 6))`：没配 `worktree.directory` 时新 worktree 的父目录
- 策略 ID `git`：v2.5.1 唯一内置的 worktree 策略
- 重名后缀最多到 `-10`：超过就直接报错

**关键函数**：
- `Worktree.create()`：建目录、登记清单、跑启动脚本
- `Worktree.remove()`：按登记的策略删除，仓库找不到时只有强制删除才会清掉目录
- `Worktree.refresh()`：用 `git worktree list --porcelain` 重新发现，并清掉目录已不存在的记录
- `closeProject()`：关闭项目及其 worktree 目录下所有会话的标签页

</details>
