---
title: Git Worktree：多分支并行开发的优雅姿势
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
- 知道嵌套在主仓库里的 worktree 会怎么加载本地插件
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
| --- | --- | --- | --- |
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
# 语法：git worktree add 目标目录 分支名
git worktree add ../my-project-hotfix hotfix/login
```

**你应该看到**：

```
Preparing worktree (checking out 'hotfix/login')
HEAD is now at abc1234 Fix login validation
```

::: tip 目录位置建议
手敲 `git worktree add` 时，习惯上把 worktree 放在**同级目录**（`../项目名-分支名`），目录结构一眼就能看清。

❌ 不太推荐：`git worktree add ./hotfix`  
✅ 推荐：`git worktree add ../my-project-hotfix`

放进项目内部也能用，OpenCode 自己就支持这种「嵌套 worktree」，只是要多做两件小事，见下文「嵌套在主仓库里的 worktree」。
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
手敲 `git worktree add` 完全够用。交给 OpenCode 管的好处是：目录会被登记进项目清单，创建后能自动跑启动脚本，界面里可以切换和清理，AI 也能自己动手。v2.6.3 有三个入口，按你用的界面选。

::: warning v1 教程里的 /workspaces 已经改名
v2.6.3 源码里没有 `/workspaces` 命令，也不再读取 `OPENCODE_EXPERIMENTAL_WORKSPACES` 环境变量（它们只留在 v1 文档里）。终端里对应的是 `/worktrees`，不需要任何开关。
:::

#### 入口 1：终端 TUI 的 /worktrees

在任意会话里输入：

```
/worktrees
```

**你应该看到**：标题为 `Worktrees` 的列表，列出项目主目录和已登记的 worktree，当前所在的排在最前。

| 按键 | 操作 | 说明 |
| --- | --- | --- |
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

Desktop 的新建会话界面自带 worktree 选择器。输入框下方有一行位置信息：项目名按钮、带分支图标的分支按钮、右边的目录路径。v2.6.3 里点分支按钮会直接打开当前项目的 worktree 列表，不用再先选项目。这个入口只对 Git 项目显示。

**A. 选一个已有 worktree，或者新建**

1. 打开 New Session（新建会话）标签，选中一个 Git 项目
2. 点输入框下方、项目名右边那个带分支图标的按钮，上面写着当前分支名（比如 `main`）
3. 在弹出的列表里选一个目的地

**你应该看到**：列表分区标题是 `Worktrees`，顶部有搜索框（`Search worktrees`），从上到下三类：

| 列表项 | 含义 |
| --- | --- |
| 项目名，下面一行是主检出路径 | 主检出，也就是项目原本的目录 |
| `New worktree`（中文界面「新建工作区」），说明文字是 `Creates isolated copy from current checkout`（「创建隔离检出」） | 发第一条消息时新建一个 worktree |
| 各个 worktree 的目录名，下面一行是完整路径 | 已有的 worktree |

选了主检出或已有 worktree，右边的路径会跟着变，会话就跑在选中的目录。

| 操作 | macOS | Windows / Linux | 界面上的名字 |
| --- | --- | --- | --- |
| 打开 worktree 列表 | <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>O</kbd> | <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>O</kbd> | Choose worktree（选择工作树） |
| 选基础分支 | <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>B</kbd> | <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>B</kbd> | Choose base branch（选择基础分支） |
| 依次切换会话位置 | <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>L</kbd> | <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>L</kbd> | Cycle session location（依次切换会话位置） |

这三个快捷键只在「停在新建会话页，且当前项目是 Git 仓库」时生效；设置窗或项目切换器开着时不会响应。`Cycle session location` 的切换顺序是：主检出 → `New worktree` → 上次用过的已有 worktree（如果还在列表里）→ 回到主检出。

**B. 选了 New worktree 之后，再选「基础分支」**

在列表里选 `New worktree` 后，目录还不会创建，分支按钮会换成基础分支选择器，显示成 `from main`（中文界面「基于 main」）。它默认沿用主检出的当前分支。主检出没有分支名时（比如处于分离头指针），选之前按钮上显示的是 `No branch`（「无分支」）。

点它或按 <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>B</kbd> 可以改选。弹出的小面板里：

- 第一行是 `Use main checkout`：回到主检出，不新建
- 下面是各个分支，选中的分支后面有对勾
- 面板顶部有搜索框（`Search branches`）。服务器每次查询最多返回 50 个分支，分支多的时候直接输入关键字过滤

用上下键选择，回车确认，`Esc` 关闭并把焦点交回输入框。选好分支再发第一条消息。

::: details 还没选 New worktree 时按 Cmd+Opt+B
这时打开的是分支搜索列表（项目切换器的 Branches 步骤，同样可以输入关键字）。在里面选中一个分支，会直接把当前新会话设成「基于这个分支的新 worktree」，分支按钮随即变成 `from <分支名>`。
:::

**C. 发第一条消息时发生了什么**

1. OpenCode 调用 `POST /api/worktree`（带上 `projectID`、`from` 和可选的 `branch`），服务端执行 `git worktree add --detach -- <目录> <基准>`，在基准提交上建出新目录。基准就是基础分支选择器里选的分支；没选时用主检出当前的 `HEAD`
2. 在新目录里运行项目的 Worktree 启动脚本（如果配了，见下文）。服务端要等脚本跑完才应答，所以桌面端这一步最多等 10 分钟
3. 在新目录里创建会话

::: warning 新 worktree 是「分离头指针」，没有分支名
v2.6.3 创建时用的是 `--detach`，新目录停在基准提交上，不会自动建分支。想让改动挂到一个命名分支上，进去后自己建一个：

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
v2.6.3 的 `packages/core/src/worktree.ts` 和 `worktree/` 目录管 Git worktree（建、删、发现），内置一个 `git` 策略。`packages/core/src/workspace.ts` 管的是另一套东西：由环境 provider 托管的逻辑工作区（创建、连接、空闲挂起、销毁）。v1 时期的 workspace adapter 和 `control-plane/` 目录在 v2 里已经不存在。
:::

---

## v2.6.3 的 worktree 配置

### 配置项只有 1 个：worktree.directory

```jsonc
{
  // 新 worktree 的父目录。相对路径按项目主检出目录算，也支持 ~/ 开头
  "worktree": { "directory": "../.worktrees" }
}
```

- 不配的话，默认放在 OpenCode 的数据目录下：`<数据目录>/worktree/<项目 ID 前 6 位>/<名字>`
- 名字不填会随机生成；重名时自动换成 `-2`、`-3`……最多试到 `-10`，还不行就报错
- 这个目录管的是 OpenCode 自建的 worktree（Desktop、TUI、`opencode run --worktree`、Agent 工具建出来的都算）。你手敲 `git worktree add` 的目录不受它约束，刷新后照样会被认出来

### 给项目配「Worktree 启动脚本」

worktree 是一份全新的检出，`node_modules` 和 `.env` 都不会带过去。Desktop 里可以给项目配一段启动脚本，每次建完 worktree 自动跑一遍。位置在 **Settings › Projects › 点项目那一行（或行尾的 `...` › Edit）› General › Worktree startup script**（中文界面「Worktree 启动脚本」），比如：

```bash
cp "$OPENCODE_WORKTREE_BASE/.env" .   # 把主目录的 .env 复制过来
bun install                           # 安装依赖
```

- 脚本在新 worktree 目录里执行，非 Windows 上由 `bash -lc` 包一层
- `$OPENCODE_WORKTREE_BASE` 是主检出目录，`$OPENCODE_WORKTREE_PATH` 是新建的 worktree 目录，设置页里也有这两行提示
- 脚本失败的话，刚建的 worktree 会被删掉，这次创建算失败

### Desktop 偏好：让新会话默认开在 worktree 里

v2.6.3 的 **Settings › Preferences（偏好设置）** 里，原来那一个「Default environment（默认环境）」拆成了相邻的两行：

| 设置行 | 可选项 | 默认 |
| --- | --- | --- |
| **New sessions start in**（新会话启动位置） | `Current project`（当前项目）/ `Default directory`（默认目录） | `Current project` |
| **Worktree**（工作树） | `Default worktree`（默认工作树，用主检出）/ `New worktree`（新建工作树）/ `Last used`（上次使用） | `Default worktree` |

- `Worktree` 这一行只在上一行选 `Current project` 时出现
- 想让每个新会话都自动隔离，把 `Worktree` 设成 `New worktree`；想接着这个项目上一次会话的地点，选 `Last used`
- 从旧版本升级过来时，只有原来明确设成 `New worktree` 的会被带过来，其余都回到 `Default worktree`

::: tip 第一次用时的那个小圆点
没选过 worktree 的新建会话页，分支按钮旁边会有个小圆点，悬停能看到 `Isolate sessions with worktrees`（每个会话有自己的检出）。选过一次 worktree 后，这个提示就不再出现。
:::

---

## 嵌套在主仓库里的 worktree：本地插件谁优先

`worktree.directory` 写相对路径时，是按项目主检出目录算的。比如配成 `./.worktrees`，OpenCode 自建的 worktree 就落在主仓库目录里面。

这种「嵌套 worktree」有个特点：OpenCode 会把主仓库的 `.opencode/` 当作上一级配置根继承下来（源码注释的原话是：嵌套在主检出里的 worktree，会把主检出的 `.opencode` 根作为祖先继承）。v2.6.3 对这里定了一条规则：

- worktree 自己的 `.opencode/` 下**同路径**的本地插件优先，主仓库那份同路径的会被跳过
- 主仓库里**其他路径**的插件照常继承，不受影响
- 这条规则只管 `.opencode/` 下自动发现的本地插件；在配置文件里用 `plugin` 字段显式写的插件不参与

举个例子：

| 主仓库 `.opencode/plugins/` | worktree `.opencode/plugins/` | 在 worktree 里生效的 |
| --- | --- | --- |
| `foo`、`bar` | `foo`（改过） | `foo` 用 worktree 的，`bar` 用主仓库的 |
| `foo`、`bar` | 没有同名 | `foo`、`bar` 都用主仓库的 |

worktree 不在主仓库目录里时（比如默认的数据目录，或者同级目录），这条规则不生效，因为不存在嵌套继承。

::: tip 把 worktree 放进项目目录时的两件事
- 记得把这个目录加进 `.gitignore`，不然 `git status` 里会一直看到它
- 主仓库的 `.opencode/` 仍然会被读到。想让某个插件在 worktree 里换成自己的版本，就在 worktree 的 `.opencode/` 下放一份同路径的
:::

---

## 清理：谁会被删，谁会被留下

| 入口 | 行为 |
| --- | --- |
| TUI `/worktrees` 里按 <kbd>Ctrl</kbd>+<kbd>D</kbd> | 可删带策略的 worktree，含 OpenCode 自建和刷新发现的外部 Git worktree；项目主目录和子目录行不能删。有未提交改动时先失败，二次确认后强制删除 |
| Desktop：Settings › Worktrees（中文界面「工作区」） | 按项目筛选，每行显示目录、关联会话数和最后活跃时间，点行尾的删除按钮逐个删 |
| Desktop 单个删除：`Delete "<名字>"?` | 弹窗先检查这个 worktree 的 git 状态和会话，检查完成后 **Delete worktree** 按钮才可点；点下去就是强制删除，弹窗里列出的未合并改动会一并丢失。检查失败可以点 Retry 重试 |
| Desktop 批量：Delete worktrees without sessions | 只删没有关联会话的；有未合并改动、正在使用，或主目录缺失无法检查状态的会跳过 |
| Desktop 批量：Delete all worktrees | 当前筛选下的全部；有未合并改动、关联会话、正在使用，或无法检查状态的会跳过 |
| Agent 的 `worktree_remove` | 需要编辑权限确认 |

三点说明：
- 删 worktree 不删会话历史。Desktop 的确认弹窗会直接告诉你：`Linked sessions will remain, but their working directory will no longer exist.`。在 TUI 里再打开这些会话会提示 `Session location unavailable`，选 `Choose directory` 可以把它挪到别的目录，或者当场重建一个 worktree
- 单个删除的确认弹窗里会列出检查发现的问题，比如 `Unmerged changes will be lost.`；主目录已经不在时则提示无法检查、目录里的内容会被整个删掉
- 批量删除被跳过的那几个，会弹一条 `Failed to delete worktree` 提示并说明原因，比如 `The active worktree cannot be deleted.`；被 `rm -rf` 掉的目录，在 TUI 里按 <kbd>Ctrl</kbd>+<kbd>R</kbd> 刷新后会从列表里清掉

### 关闭项目时，一起收掉 worktree 的标签页

在 **Settings › Projects** 里对项目点 `...` 选 **Close（关闭）**，OpenCode 会关闭这个项目在当前服务器上的所有标签页，包括跑在它各个 worktree 目录里的会话标签，然后把项目从活跃列表里收起。它不删文件，也不删会话，下次用到这个项目时它会自动回到列表。完整说明见 [桌面工作台实战](/2-daily/07-desktop-app)。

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
| --- | --- | --- |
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

<AdInArticle />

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

### ⚠️ worktree 目录放进项目内部要多留心

```bash
# 放进项目内部：能用，但要处理忽略规则
git worktree add ./hotfix branch-name

# 更省心的做法：同级目录
git worktree add ../project-hotfix branch-name
```

放在内部可能带来：
- Git 忽略规则混乱（记得把这个目录加进 `.gitignore`）
- 工具脚本路径错误
- 心理上觉得「不属于这个项目」

如果你是用 `worktree.directory` 让 OpenCode 把 worktree 建在项目里，插件加载的规则见上文「嵌套在主仓库里的 worktree」。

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
| --- | --- | --- |
| 输入 `/workspaces` 没反应 | v2 里已改名为 `/worktrees` | 用 `/worktrees` |
| 设了 `OPENCODE_EXPERIMENTAL_WORKSPACES=1` 没效果 | v2 不再读取这个变量 | 直接用 `/worktrees`，不需要开关 |
| Desktop 新建会话界面没有分支按钮 | 当前选中的不是 Git 项目 | 先 `git init`，或换一个项目 |
| Desktop 里按 <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>O</kbd> 没反应 | 快捷键只在新建会话页、且项目是 Git 仓库时生效 | 回到 New Session 标签再试，设置窗开着时先关掉 |
| Desktop 偏好里找不到 `Worktree` 这一行 | 它只在 `New sessions start in` 选 `Current project` 时出现 | 把上一行改成 `Current project` |
| Desktop 删除弹窗里的 **Delete worktree** 按钮是灰的 | 还在检查中（`Checking for unmerged changes…`），检查完成后才可点；检查失败会变成 Retry | 等几秒再点，或点 Retry 重新检查 |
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
| --- | --- |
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
| --- | --- |
| TUI 里建、切、删 worktree | `/worktrees` |
| TUI 从「打开」对话框进 worktree 列表 | <kbd>Ctrl</kbd>+<kbd>O</kbd>，选中项目按 <kbd>→</kbd> |
| Desktop 选 worktree | <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>O</kbd> / <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>O</kbd> |
| Desktop 选基础分支 | <kbd>Cmd</kbd>+<kbd>Opt</kbd>+<kbd>B</kbd> / <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>B</kbd> |
| 命令行在新 worktree 里跑任务 | `opencode run --worktree[=名字] "任务"` |
| 让 Agent 建 worktree | 直接说，Agent 会用 `worktree_create` |
| 批量清理 | Desktop：Settings › Worktrees |
| 新会话默认开在 worktree 里 | Desktop：Settings › Preferences › Worktree 选 `New worktree` |

---

## 本课小结

| 概念 | 要点 |
| --- | --- |
| **是什么** | 一个仓库，多个工作目录，共享 .git 数据 |
| **解决什么** | 分支切换成本高、stash 风险、clone 浪费空间 |
| **何时使用** | 紧急修复、并行开发、PR review、对比测试 |
| **最佳实践** | 裸仓库模式、规范命名、定期清理 |
| **配置** | `worktree.directory` 决定新 worktree 的父目录；项目可配启动脚本 |
| **OpenCode 集成** | TUI `/worktrees`、Desktop 新建会话界面、`opencode run --worktree`、Agent 的 `worktree_*` 工具 |
| **嵌套 worktree** | 建在主仓库目录里时，worktree 自己 `.opencode/` 下同路径的本地插件优先 |

---

## 相关课程

- [桌面工作台实战](/2-daily/07-desktop-app) - Projects 与 Worktrees 两个设置页、偏好设置、内置浏览器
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

> 基准版本：OpenCode `v2.6.3`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `worktree.directory` 配置 Schema | [`packages/schema/src/config/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config/worktree.ts#L5-L10) | 5-10 |
| `worktree` 字段挂到顶层配置 | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L114-L116) | 114-116 |
| `~/` 与相对路径（按主检出目录）的解析 | [`packages/core/src/config/plugin/observers.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/observers.ts#L144-L165) | 144-165 |
| 嵌套 worktree 的本地插件遮蔽（`shadowNestedWorktree`） | [`packages/core/src/config/plugin/source.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/config/plugin/source.ts#L201-L249) | 201-249 |
| 策略接口、默认目录与内置策略注册 | [`packages/core/src/worktree/strategies.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/worktree/strategies.ts#L15-L68) | 15-68 |
| 内置 `git` 策略（建、删、列） | [`packages/core/src/worktree/git.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/worktree/git.ts#L10-L39) | 10-39 |
| `git worktree add --detach` / `remove` / `list --porcelain` | [`packages/core/src/git.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/git.ts#L1399-L1444) | 1399-1444 |
| worktree 清单的增删查 | [`packages/core/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/worktree.ts#L139-L191) | 139-191 |
| 创建流程、启动脚本与环境变量 | [`packages/core/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/worktree.ts#L209-L268) | 209-268 |
| 删除流程与强制删除 | [`packages/core/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/worktree.ts#L270-L307) | 270-307 |
| 重新发现与清理失效记录 | [`packages/core/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/worktree.ts#L309-L365) | 309-365 |
| 创建与删除的输入类型 | [`packages/schema/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/worktree.ts#L11-L27) | 11-27 |
| 项目的 `commands.start` | [`packages/schema/src/project.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/project.ts#L26-L31) | 26-31 |
| `worktree_create` / `worktree_list` / `worktree_remove` 工具（仅本地环境注册） | [`packages/core/src/tool/plugin/opencode.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/opencode.ts#L146-L148) / [`188-246`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/tool/plugin/opencode.ts#L188-L246) | 146-148, 188-246 |
| `opencode run --worktree` 参数定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/commands.ts#L442-L445) | 442-445 |
| `--worktree` 的取值必须用 `=` 连接 | [`packages/cli/src/framework/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/framework/flag.ts#L3-L12) | 3-12 |
| `--worktree` 与 `--continue` / `--session` 互斥 | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/run/run.ts#L60-L62) | 60-62 |
| 创建 worktree 并打印 `worktree <目录>` | [`packages/cli/src/run/run.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/run/run.ts#L89-L100) / [`packages/cli/src/session-target.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/session-target.ts#L135-L159) | 89-100, 135-159 |
| TUI `/worktrees` 命令 | [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/index.tsx#L714-L723) | 714-723 |
| TUI 打开对话框与 Worktrees 对话框按键 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L112-L112) / [`277-281`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/config/keybind.ts#L277-L281) | 112, 277-281 |
| TUI Worktrees 对话框：列表、删除确认、新建与移动 | [`packages/tui/src/component/dialog-workspaces.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-workspaces.tsx#L126-L200) / [`226-319`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-workspaces.tsx#L226-L319) / [`373-403`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-workspaces.tsx#L373-L403) | 126-200, 226-319, 373-403 |
| TUI 起名对话框（`Tab` 生成随机名） | [`packages/tui/src/component/dialog-worktree-name.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-worktree-name.tsx#L6-L23) | 6-23 |
| TUI 打开对话框里的 Show project worktrees 与 `ctrl+n` | [`packages/tui/src/component/dialog-open.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/dialog-open.tsx#L383-L418) | 383-418 |
| TUI 新建 worktree：创建、首页延迟到发出消息、会话内立即创建并跳转 | [`packages/tui/src/component/prompt/move.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/move.tsx#L30-L62) / [`64-113`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/move.tsx#L64-L113) / [`134-144`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/move.tsx#L134-L144) / [`packages/tui/src/component/prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/component/prompt/index.tsx#L1393-L1401) | 30-62, 64-113, 134-144, 1393-1401 |
| 会话目录丢失后的恢复 | [`packages/tui/src/routes/session/location-missing.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/routes/session/location-missing.tsx#L14-L81) | 14-81 |
| 标签页上的分支显示 | [`packages/tui/src/context/session-tabs-model.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/context/session-tabs-model.ts#L14-L22) | 14-22 |
| Desktop 新建会话页的位置行（项目按钮、分支按钮、目录） | [`packages/desktop/apps/desktop/src/shell/view/draft_location.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/draft_location.rs#L53-L103) | 53-103 |
| Desktop 入口只对 Git 项目显示（命令注册条件） | [`packages/desktop/apps/desktop/src/workspace/lifecycle/new_worktree.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/lifecycle/new_worktree.rs#L363-L402) | 363-402 |
| 快捷键 `mod+alt+o` / `mod+alt+b` / `mod+alt+l` | [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L322-L326) | 322-326 |
| 快捷键生效条件与依次切换顺序 | [`packages/desktop/features/workspace-tools/src/new_worktree/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/workspace-tools/src/new_worktree/mod.rs#L294-L340) | 294-340 |
| worktree 列表的三类行（主检出、New worktree、已有 worktree） | [`packages/desktop/features/switcher/src/project/servers.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/switcher/src/project/servers.rs#L155-L180) | 155-180 |
| 点分支按钮直接打开当前项目的 worktree 列表 | [`packages/desktop/features/switcher/src/project/branches.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/switcher/src/project/branches.rs#L89-L111) / [`packages/desktop/apps/desktop/src/shell/view/draft_location.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/draft_location.rs#L85-L98) | 89-111, 85-98 |
| 选 New worktree：登记草稿并带入基础分支 | [`packages/desktop/features/switcher/src/project/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/switcher/src/project/mod.rs#L494-L502) / [`566-576`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/switcher/src/project/mod.rs#L566-L576) | 494-502, 566-576 |
| 基础分支选择器（`from <分支>`、`Use main checkout`、搜索，每次最多 50 个分支） | [`packages/desktop/features/workspace-tools/src/new_worktree/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/workspace-tools/src/new_worktree/mod.rs#L176-L181) / [`556-578`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/workspace-tools/src/new_worktree/mod.rs#L556-L578) / [`642-737`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/workspace-tools/src/new_worktree/mod.rs#L642-L737) | 176-181, 556-578, 642-737 |
| 发第一条消息时创建 worktree（`POST /api/worktree`，最多等 10 分钟） | [`packages/desktop/features/workspace-tools/src/new_worktree/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/workspace-tools/src/new_worktree/mod.rs#L390-L403) / [`packages/desktop/crates/opencode-kit/src/client.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-kit/src/client.rs#L676-L700) | 390-403, 676-700 |
| 偏好设置：`New sessions start in` 与 `Worktree` 两行 | [`packages/desktop/features/settings/src/pages/general.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/general.rs#L107-L125) / [`packages/desktop/features/settings/src/prefs.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/prefs.rs#L93-L112) | 107-125, 93-112 |
| 新草稿按偏好选择目的地 | [`packages/desktop/apps/desktop/src/workspace/lifecycle/new_worktree.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/lifecycle/new_worktree.rs#L93-L100) / [`packages/desktop/features/workspace-tools/src/new_worktree/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/workspace-tools/src/new_worktree/mod.rs#L367-L381) | 93-100, 367-381 |
| Worktree 引导小圆点（选过一次后消失） | [`packages/desktop/apps/desktop/src/shell/view/draft_location.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/draft_location.rs#L15-L18) / [`265-290`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/shell/view/draft_location.rs#L265-L290) | 15-18, 265-290 |
| Settings › Worktrees 页：项目筛选、批量删除菜单、每行信息与删除按钮 | [`packages/desktop/features/settings/src/pages/worktrees.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/worktrees.rs#L61-L67) / [`136-200`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/worktrees.rs#L136-L200) / [`207-300`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/worktrees.rs#L207-L300) | 61-67, 136-200, 207-300 |
| 删除状态机：单个确认、批量逐个检查并跳过 | [`packages/desktop/features/settings/src/pages/worktrees/delete.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/worktrees/delete.rs#L1-L65) / [`165-227`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/worktrees/delete.rs#L165-L227) / [`packages/desktop/features/settings/src/jobs.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/jobs.rs#L521-L540) | 1-65, 165-227 / 521-540 |
| 删除确认弹窗（单个与批量） | [`packages/desktop/features/settings/src/pages/worktrees/dialog.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/worktrees/dialog.rs#L36-L103) | 36-103 |
| 删除前检查（git 状态、关联会话、主检出是否存在） | [`packages/desktop/features/settings/src/pages/worktrees/inspect.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/worktrees/inspect.rs#L11-L51) | 11-51 |
| 项目菜单的 Close、关闭全部标签页并收起项目 | [`packages/desktop/features/settings/src/pages/project/menu.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/project/menu.rs#L20-L33) / [`68`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/project/menu.rs#L68-L68) / [`packages/desktop/apps/desktop/src/workspace/projects.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/projects.rs#L383-L405) / [`packages/desktop/features/projects/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/projects/src/lib.rs#L319-L352) | 20-33, 68 / 383-405 / 319-352 |
| Worktree 启动脚本输入框、说明与两个环境变量提示 | [`packages/desktop/features/settings/src/pages/project.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/project.rs#L332-L342) / [`384-388`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/settings/src/pages/project.rs#L384-L388) | 332-342, 384-388 |
| 界面文案（英文） | [`packages/desktop/crates/opencode-i18n/locales/official/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/official/en.json#L1724-L1757) / [`2196-2267`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/official/en.json#L2194-L2265) / [`3031-3042`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/official/en.json#L3029-L3040) | 1724-1757, 2194-2265, 3029-3040 |
| 界面文案（中文） | [`packages/desktop/crates/opencode-i18n/locales/official/zh.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/official/zh.json#L950-L981) / [`1310-1378`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/official/zh.json#L1310-L1378) | 950-981, 1310-1378 |
| 偏好设置文案：`New sessions start in` / `Worktree`（英 / 中） | [`packages/desktop/crates/opencode-i18n/locales/rune/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/rune/en.json#L500-L512) / [`packages/desktop/crates/opencode-i18n/locales/rune/zh.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/rune/zh.json#L392-L404) | 500-512, 392-404 |
| workspace 与 worktree 是两套概念 | [`packages/core/src/workspace.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/workspace.ts#L112-L149) / [`packages/core/src/workspace/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/workspace/provider.ts#L22-L65) | 112-149, 22-65 |
| HTTP 接口（list / create / remove / refresh） | [`packages/core/src/plugin/skill/opencode/api/worktree.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/plugin/skill/opencode/api/worktree.md) | 全文件 |

**关键常量**：
- 默认目录 `path.join(global.data, "worktree", project.id.slice(0, 6))`：没配 `worktree.directory` 时新 worktree 的父目录
- 策略 ID `git`：v2.6.3 唯一内置的 worktree 策略
- 重名后缀最多到 `-10`：超过就直接报错
- 快捷键 `mod+alt+o` / `mod+alt+b` / `mod+alt+l`：Desktop 新建会话页的三个位置快捷键

**关键函数**：
- `Worktree.create()`：建目录、登记清单、跑启动脚本
- `Worktree.remove()`：按登记的策略删除，仓库找不到时只有强制删除才会清掉目录
- `Worktree.refresh()`：用 `git worktree list --porcelain` 重新发现，并清掉目录已不存在的记录
- `shadowNestedWorktree()`：嵌套 worktree 里，丢掉被 worktree 同路径插件遮蔽的主仓库插件
- `close_project()`：关闭项目及其 worktree 目录下所有会话的标签页

</details>
