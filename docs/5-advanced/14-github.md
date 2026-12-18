---
title: "5.14 GitHub 集成"
subtitle: "用 /review、opencode run 和 gh 处理 PR"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.14"
duration: "20 分钟"
practice: "25 分钟"
level: "进阶"
description: "了解 OpenCode v2.5.1 的 GitHub 集成：opencode github、opencode pr 和官方 Action 已移除，改用内置 /review 审查 PR、opencode run 接入 GitHub Actions、gh CLI 与 GitHub MCP，附 v1 到 v2 迁移对照。"
tags:
  - "GitHub"
  - "CI/CD"
  - "自动化"
prerequisite:
  - "5.9 远程开发"
---

# GitHub 集成

> 对齐 OpenCode `v2.5.1`：`opencode github`、`opencode pr` 和官方的 `anomalyco/opencode/github` Action 都已经没有了。现在和 GitHub 打交道靠三样东西：内置的 `/review`、`opencode run`，以及 GitHub 自家的 `gh` 和 MCP 服务器。

**GitHub 集成**在 `v2.5.1` 里不再是一个单独的功能模块。它拆成了几件通用的能力：审查 PR 用内置命令 `/review`，自动化用 `opencode run`，读 Issue、发评论用 `gh` 或者 GitHub 的 MCP 服务器。从 v1 过来的同学先看下面的对照表，再看自己要用的那种方式。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/github-notes.mini.webp"
     alt="5.14 GitHub 集成学霸笔记"
     data-zoom-src="/images/5-advanced/github-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

## 学完你能做什么

- 说出 v1 的 `opencode github`、`opencode pr` 和官方 Action 在 `v2.5.1` 的去向
- 在本地用 `/review` 审查一个 PR，知道它背后跑了哪些命令
- 用 `gh` 加 `opencode run` 在命令行和脚本里审查 PR
- 写一个 GitHub Actions workflow，在 PR 打开时自动审查并把结果贴回 PR
- 把 GitHub 官方的 MCP 服务器接进 OpenCode

## 你现在的困境

- 照旧教程运行 `opencode github install`，终端回了一句 `No directory or command named "github"`
- 在 PR 下评论了 `/oc fix this`，什么都没发生
- 想让 AI 审查 PR，不知道从哪下手

## 什么时候用这一招

- 同事发来一个 PR，想要一份第二意见
- 团队希望在 PR 打开或更新时自动过一遍审查
- 想让模型直接读 Issue、看 PR、发评论，而不是自己拼命令

## v1 → v2.5.1：入口都去哪了

| v1 的做法 | v2.5.1 状态 | 现在怎么做 |
| --- | --- | --- |
| `opencode github install` | 已移除，v2.0.0 起没有 | 自己写一个调用 `opencode run` 的 workflow |
| `opencode github run --token --event` | 已移除 | 没有本地模拟入口，本地直接用 `opencode run` |
| `opencode pr <PR号>` | 已移除 | `gh pr checkout <PR号>` |
| `uses: anomalyco/opencode/github@latest` | Action 已从仓库删除，v2.2.0 起 | 见[第 3 步](#_3-github-actions-自动审查) |
| 在评论里写 `/opencode`、`/oc` 触发 | 没有内置入口 | 自己写 `issue_comment` workflow |
| GitHub App、OIDC 令牌交换、`use_github_token`、个人访问令牌 | 随 Action 一起没了 | workflow 里直接用 `GITHUB_TOKEN` |
| Action 的 `model`、`agent`、`prompt` 输入 | 没有了 | 对应 `opencode run` 的 `--model`、`--agent` 和消息 |
| Action 的 `share`、`mentions` 输入 | 没有了 | 没有同名替代 |
| 自动建分支 `opencode/issue42-...`、Co-authored-by、把改动推回 fork | 没有了 | 在 workflow 或提示词里自己约定 |
| 没有 | 新增内置命令 `/review` | 见[第 1 步](#_1-本地审查一个-pr-review) |

两个移除的时间点可以从仓库历史里查到：`opencode github` 和 `opencode pr` 随 v1 的旧包在 2026 年 7 月一起删掉，官方 Action 在 2026 年 10 月被单独移除。

::: danger 先确认版本
```bash
opencode --version   # 输出 opencode v2.5.1
opencode --help      # SUBCOMMANDS 一栏里没有 github，也没有 pr
```
在 `v2.5.1` 里运行 `opencode github`，`github` 会被当成目录名，终端回 `No directory or command named "github"`。运行 `opencode pr 123` 会回 `Unexpected positional argument: "123"`。
:::

## 🎒 开始前的准备

- [ ] 装好了 OpenCode `v2.5.1`：`opencode --version` 输出 `opencode v2.5.1`
- [ ] 装了 GitHub CLI 并已登录：`gh auth status` 能看到已登录的账号
- [ ] 配好了至少一个模型：`opencode models` 能列出模型
- [ ] 用 GitHub Actions 的话，知道在仓库的 **Settings** > **Secrets and variables** > **Actions** 里怎么加 secret

## 核心思路

`v2.5.1` 里没有专门的“GitHub 集成”代码，和 GitHub 打交道的能力来自三层：

```text
  你用的入口               背后是谁在干活
  ----------------------------------------------------------------
  /review <PR号>           内置命令，提示词里写明调用 gh pr view 和 gh pr diff
  opencode run "…"         通用执行器：读代码、跑 gh、写文件
  GitHub MCP 服务器         结构化的工具：读 Issue、看 PR、发评论
```

`gh` 是最基础的一层。`/review` 的提示词里直接写了让模型去跑 `gh pr view` 和 `gh pr diff`，所以先把 `gh` 装好并登录。

## 跟我做

### 1. 本地审查一个 PR：/review

::: info 🤔 什么是 `/review`？
`/review` 是 OpenCode 内置的斜杠命令，和 `/init` 放在一起。在 TUI 的输入框里以 `/` 开头输入，回车后它会把一段写好的审查提示词发给模型，你跟在后面的文字会填进提示词里。
:::

```bash
gh auth status              # 确认 gh 已登录
gh pr checkout 123          # 把 PR #123 检出到当前目录
opencode                    # 在仓库里启动 OpenCode
```

在输入框里输入并回车：

```text
/review 123
```

::: warning `gh pr checkout` 会切换当前目录的分支
手头有没提交的改动时，用[第 4 步](#_4-在-worktree-里审查-pr)的办法把 PR 检出到另一个目录。
:::

为什么要先检出：`/review` 拿到 diff 之后，会把改动涉及的文件整个读一遍再下结论。本地停在其他分支上时，它读到的是改动之前的文件。

`v2.5.1` 里这条命令的说明是 `review changes [commit|branch|pr], defaults to uncommitted`。你给的参数不同，它审查的东西也不同：

| 你输入的参数 | 它审查什么 | 它会执行 |
| --- | --- | --- |
| 什么都不写 | 还没提交的改动 | `git diff`、`git diff --cached`、`git status --short` |
| 提交哈希 | 那一次提交 | `git show <哈希>` |
| 分支名 | 当前分支相对那个分支的改动 | `git diff <分支>...HEAD` |
| PR 的链接或编号 | 那个 PR | `gh pr view <参数>`、`gh pr diff <参数>` |

**你应该看到**：

1. Agent 按提示词的要求，先用 `gh pr view 123` 和 `gh pr diff 123` 拿 PR 信息和 diff。
2. 接着它把改动涉及的文件整个读一遍，因为提示词里写了“只看 diff 不够”。
3. 最后是一份审查意见。提示词对输出的要求是：是 bug 就直接说清楚为什么，标明严重程度，只评这次改动的部分，不评没动过的旧代码，不写客套话。

两个小习惯：

- 提交之前顺手敲一个 `/review`，它审查的就是你还没提交的改动。
- 审查别人的 PR 时不想让它动文件，先切到只读的 Plan agent 再输入 `/review`。

### 2. 命令行里审查：gh 加 opencode run

不想开界面，或者想写进脚本：

```bash
# diff 作为附加上下文交给 opencode run
gh pr diff 123 | opencode run "审查这个 PR 的改动：先找 bug，再看有没有破坏现有行为，最后给出改进建议。"

# 只要它读，不要它改：交给只读的 Plan agent
gh pr diff 123 | opencode run --agent plan "审查这个 diff，列出可能的问题"

# 结果存成文件
gh pr diff 123 | opencode run "审查这个 diff" > review.md
```

三条规则，都来自 `opencode run` 的实现：

- 带了消息参数时，管道里的输入作为附加上下文接在消息后面。不带消息参数时，管道里的输入就是消息本身。
- 重定向或者接管道时，助手的回答写到 stdout，工具调用、步骤标题这些过程信息写到 stderr，所以 `> review.md` 拿到的只有回答本身。直接在终端里运行时，回答和其他信息一起显示在屏幕上。
- 没有人回答权限询问。非交互模式下权限请求默认被拒绝，模型会收到一句“请求被拒绝，请继续”。需要它改文件又不想被打断时加 `--auto`，它只批准不要求人工确认的那类请求。

::: details 想在脚本里调用 `/review` 命令本身？
`opencode run "/review 123"` **不会**执行 `/review`。`opencode run` 把这段文字原样当成消息发给模型，斜杠命令只在 TUI 的输入框里才会被解析。

内置命令走的是另一个接口 `session.command`，可以用 `opencode api session.command` 调用。它和 `opencode run` 最大的区别是：消息入队之后就立刻返回，不会等模型干完。所以脚本里更省事的做法还是像上面那样，把审查要求直接写成消息。
:::

### 3. GitHub Actions 自动审查

<AdInArticle />

`v2.5.1` 官方文档里的 CI 写法只围绕一条命令：`opencode run --standalone`。在它的基础上补上权限和贴评论的步骤，就成了一个会贴评论的自动审查。

**PR 打开或更新时自动审查**

```yaml
# .github/workflows/opencode-review.yml
name: opencode-review

on:
  pull_request:
    types: [opened, synchronize, reopened]

permissions:          # 只给这次任务需要的权限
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
          gh pr diff "$PR_NUMBER" | opencode run --standalone \
            --model anthropic/claude-sonnet-5-5 \
            "你是代码审查员。下面是一次 pull request 的 diff。先找 bug，再看有没有破坏现有行为。用中文回答。" \
            > review.md
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          PR_NUMBER: ${{ github.event.pull_request.number }}
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}

      - name: Post the review
        run: gh pr comment "$PR_NUMBER" --body-file review.md
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          PR_NUMBER: ${{ github.event.pull_request.number }}
```

每一处为什么这么写：

| 写法 | 为什么 |
| --- | --- |
| `npm install --global @opencode/cli` | v2 的 npm 包名是这个。v1 的包名装不到 v2 |
| `--standalone` | 用本次任务私有的服务。它是 `opencode run` 的子进程，能拿到这个步骤的 secrets。不加的话，`opencode run` 找不到后台服务时也会临时起一个私有服务，跑完就关 |
| `--model <provider/model>` | runner 上没有你的全局配置，要指定模型。换成你在用的那个 |
| `ANTHROPIC_API_KEY` | 模型提供商的密钥，换成你的模型对应的环境变量名 |
| `GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}` | `gh` 靠它认证。GitHub 托管的 runner 已经预装了 `gh` |
| `PR_NUMBER` | 从事件里取 PR 编号 |
| `permissions` 块 | 读代码要 `contents: read`，贴评论要 `pull-requests: write` |
| `> review.md` | 助手的回答写进文件，贴评论这一步再把它发出去 |

**你应该看到**：

1. 这次运行的日志里，审查那一步会显示模型调用了哪些工具，这些是 stderr 上的过程信息。
2. PR 下面多出一条评论，内容是审查意见。
3. 模型一个字都没回答时，`review.md` 会是空的。想稳妥一点，贴评论之前先判断文件非空：`if [ -s review.md ]; then gh pr comment "$PR_NUMBER" --body-file review.md; fi`。

::: warning 来自 fork 的 PR 不会触发它
`pull_request` 事件下，来自 fork 的运行拿不到仓库的 secrets，令牌也是只读的。所以这个 workflow 只会审查仓库内部分支提出的 PR。想审查外部贡献者的 PR，用下面的评论触发。
:::

**评论触发，并校验谁在触发**

这是 v1 里“评论 `/oc` 就执行”的替代写法。区别是权限校验要自己加：`issue_comment` 的运行拿得到 secrets 和可写的令牌，任何能在 PR 下评论的人都能触发它。

```yaml
# .github/workflows/opencode-review-comment.yml
name: opencode-review-on-comment

on:
  issue_comment:
    types: [created]

permissions:
  contents: read
  pull-requests: write

jobs:
  review:
    # 只响应 PR 上、以 /review 开头的评论
    if: >
      github.event.issue.pull_request &&
      startsWith(github.event.comment.body, '/review')
    runs-on: ubuntu-latest
    steps:
      - name: Check permission
        id: check
        uses: actions/github-script@v7
        with:
          result-encoding: string
          script: |
            const { data } = await github.rest.repos.getCollaboratorPermissionLevel({
              owner: context.repo.owner,
              repo: context.repo.repo,
              username: context.actor,
            });
            return ['admin', 'write'].includes(data.permission) ? 'true' : 'false';

      - name: Checkout repository
        if: steps.check.outputs.result == 'true'
        uses: actions/checkout@v6

      - name: Check out the pull request
        if: steps.check.outputs.result == 'true'
        run: gh pr checkout "$PR_NUMBER"
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          PR_NUMBER: ${{ github.event.issue.number }}

      - name: Install OpenCode
        if: steps.check.outputs.result == 'true'
        run: npm install --global @opencode/cli

      - name: Review the pull request
        if: steps.check.outputs.result == 'true'
        run: |
          opencode run --standalone \
            --model anthropic/claude-sonnet-5-5 \
            "你是代码审查员。审查当前分支相对目标分支的全部改动：先找 bug，再看有没有破坏现有行为。用中文回答。" \
            > review.md
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}

      - name: Post the review
        if: steps.check.outputs.result == 'true'
        run: gh pr comment "$PR_NUMBER" --body-file review.md
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          PR_NUMBER: ${{ github.event.issue.number }}
```

和上一个比，关键在两处：

- **Check permission**：查一下评论作者是不是仓库的 `admin` 或 `write`。v1 的 Action 内置了这道检查，现在要自己写。后面每个步骤都用 `if` 跟着它的结果走，没通过就整段跳过。
- **Check out the pull request**：`issue_comment` 不会自动给你 PR 的代码，所以用 `gh pr checkout` 把它检出来，模型读到的才是 PR 之后的文件。

提示词里没有再喂 diff，而是让模型审查当前分支相对目标分支的改动，文件都在工作区里。

::: danger 三条安全线
- **一定加权限校验**。少了它，陌生人评论一句 `/review` 就能让 AI 用你的密钥干活。
- **权限只给够用的**。不要给这个 job 用 `permissions: write-all`，也不要把不相干的 secret 传进来。
- **审查任务不要加 `--auto`**。PR 的内容是不可信的输入，diff 里可能藏着诱导模型的文字。不要为了拿到 secrets 把事件换成 `pull_request_target` 去检出 PR 的代码。
:::

**定时任务**

没有 PR 上下文的任务靠提示词自己说清楚要干什么。v1 的 `prompt` 输入变成了这里的消息：

```yaml
name: opencode-weekly

on:
  schedule:
    - cron: "0 9 * * 1" # 每周一 UTC 9:00
  workflow_dispatch:    # 也能在 Actions 页面手动运行

permissions:
  contents: read
  issues: write

jobs:
  triage:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - run: npm install --global @opencode/cli
      - run: |
          opencode run --standalone \
            --model anthropic/claude-sonnet-5-5 \
            "检查仓库里的 TODO 注释并写一份摘要。发现值得跟进的问题，用 gh issue create 建一个 issue。" \
            > summary.md
          cat summary.md
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
```

**你应该看到**：摘要打印在这次运行的日志里。值得跟进的问题会变成新的 issue，建 issue 需要 `issues: write`，以及同样交给私有服务的 `GH_TOKEN`。

v1 里 `schedule` 和 `workflow_dispatch` 这两种事件必须填 `prompt` 输入，原因和这里一样：没有评论可以从中提取指令，任务内容只能写在提示词里。

### 4. 在 worktree 里审查 PR

`gh pr checkout` 有一个现成的选项，把 PR 直接检出到另一个目录，当前目录的分支不动：

```bash
gh pr checkout 123 --worktree ../my-project-pr-123
cd ../my-project-pr-123
opencode
```

**你应该看到**：命令没有报错就是成功了，`git worktree list` 里能看到这个新目录。进去启动 OpenCode，再输入 `/review 123`。这次本地文件就是 PR 之后的版本，`/review` 读完整文件时看到的上下文是对的。

审完记得删掉：`git worktree remove ../my-project-pr-123`。

也可以让 OpenCode 自己开一个 worktree：

```bash
opencode run --worktree=review-123 "拉取 PR #123 的分支，审查它相对主分支的改动"
```

`--worktree`（简写 `-w`）会基于当前项目新建一个 worktree，并在里面开一个新会话。三条规则：

- 名字必须用 `=` 紧贴参数。写成 `--worktree review-123 "任务"` 时，`review-123` 会被当成任务内容，worktree 用一个随机名字。
- 它只能开新会话，和 `--continue`、`--session` 一起用会直接报错。
- 命令行只能指定名字，不能指定从哪个分支建。新的 worktree 里是当前提交的代码，不是 PR 分支，所以要像上面那样让模型自己去拉。

worktree 的更多用法见 [Git Worktree](/5-advanced/25-git-worktree)。

### 5. 把 GitHub 接成 MCP 服务器

::: info 🤔 什么是 MCP 服务器？
MCP（Model Context Protocol）是模型调用外部工具的一种标准协议。接好一个 MCP 服务器，模型就多出一批可以调用的工具。不熟悉的话先看 [MCP 基础](/5-advanced/07a-mcp-basics)。
:::

想让模型用结构化的工具去读 Issue、看 PR、发评论，而不是自己拼 `gh` 命令，可以接入 GitHub 官方的远程 MCP 服务器：

```bash
opencode mcp add github --url https://api.githubcopilot.com/mcp/
opencode mcp list
```

**你应该看到**：

1. 第一条命令打印 `MCP server "github" added to <配置文件路径>`。它优先写进当前目录已有的 `opencode.json` 或 `opencode.jsonc`（含 `.opencode/` 下的同名文件），都没有才新建 `opencode.json`；加 `--global` 则写进全局配置目录。
2. 第二条命令里 `github` 这一行先是 `⚠ github  needs authentication`。远程 MCP 服务器默认走 OAuth 登录。

完成登录：

```bash
opencode mcp auth github
```

或者在 TUI 里输入 `/mcps`，选中 `github` 完成授权。之后 `opencode mcp list` 里这一行变成 `✓ github  connected`。

`opencode mcp add` 替你写进配置的内容：

```json
{
  "mcp": {
    "servers": {
      "github": { "type": "remote", "url": "https://api.githubcopilot.com/mcp/" }
    }
  }
}
```

服务器名要写在 `mcp.servers` 下面，这是 v2 的位置。想用个人访问令牌而不是 OAuth，改成下面这样，令牌放在环境变量里：

```jsonc
{
  "mcp": {
    "servers": {
      "github": {
        "type": "remote",
        "url": "https://api.githubcopilot.com/mcp/",
        "oauth": false, // 这个服务器只用令牌
        "headers": { "Authorization": "Bearer {env:GITHUB_PAT}" }
      }
    }
  }
}
```

三点说明：

- 地址和它能做哪些事，以 GitHub 官方的 `github/github-mcp-server` 仓库为准。OpenCode `v2.5.1` 的源码里只有通用的远程 MCP 接入，没有专门为 GitHub 写的代码。
- MCP 的工具会占用模型的上下文，只加你真会用的服务器。
- `gh` 和 MCP 二选一就够了。`/review` 用的是 `gh`。

### 6. 用 GitHub Copilot 的模型

有 Copilot 订阅的话，GitHub 账号本身也能当模型提供商：

```bash
opencode auth login github-copilot
```

配置步骤见 [接入 GitHub Copilot](/1-start/04j-github-copilot)。这里只说一个和本课有关的细节：`v2.5.1` 里 Copilot 只从专用变量 `COPILOT_GITHUB_TOKEN` 读令牌，不读通用的 `GITHUB_TOKEN`。所以在 workflow 里给 `gh` 设 `GH_TOKEN` 或 `GITHUB_TOKEN`，不会影响 Copilot 的登录。

### 7. Desktop：内置浏览器认得 PR

Desktop 的内置浏览器会把会话里出现过的链接列在新标签页上。其中 GitHub PR 的链接会多两样东西：一个表示状态的小图标（打开、草稿、已合并、已关闭），以及 PR 的标题。

它查的是 GitHub 的公开接口，不带你的登录信息，所以只对公开仓库的 PR 生效。私有仓库的 PR 链接照样能打开，只是没有状态和标题。

## 命令速查表

| 你想做什么 | 命令 |
| --- | --- |
| 审查当前检出的 PR | TUI 里输入 `/review <PR号>` |
| 审查还没提交的改动 | TUI 里输入 `/review` |
| 命令行里审查 PR 的 diff | `gh pr diff <PR号> \| opencode run "审查要求"` |
| 只读审查 | 加上 `--agent plan` |
| 把 PR 检出到另一个目录 | `gh pr checkout <PR号> --worktree <目录>` |
| 让 OpenCode 自己开 worktree | `opencode run --worktree=<名字> "任务"` |
| CI 里执行一次任务 | `opencode run --standalone --model <provider/model> "任务"` |
| 贴评论 | `gh pr comment <PR号> --body-file review.md` |
| 接入 GitHub 的 MCP 服务器 | `opencode mcp add github --url https://api.githubcopilot.com/mcp/` |
| 给 MCP 服务器做 OAuth 登录 | `opencode mcp auth github` |
| 连接 Copilot | `opencode auth login github-copilot` |

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| `No directory or command named "github"` | `opencode github` 已移除，`github` 被当成了目录名 | 按上面的对照表换写法 |
| `Unexpected positional argument: "123"` | `opencode pr` 已移除，`pr` 被当成了目录名，`123` 成了多余的参数 | `gh pr checkout 123` |
| `/review 123` 提示找不到 `gh` | 没装或者没登录 GitHub CLI | `gh auth login`，再用 `gh auth status` 确认 |
| `/review` 说文件内容和 PR 对不上 | 本地没检出 PR 分支，读到的是旧文件 | 先 `gh pr checkout`，或者用 worktree |
| `opencode run "/review 123"` 没执行命令 | `run` 不解析斜杠命令 | 把审查要求写成消息 |
| CI 里提示没有可用的模型 | runner 上没有你的全局配置 | 加 `--model <provider/model>` |
| CI 里提示密钥缺失或无效 | secret 没传给这一步，或者变量名不对 | 检查 `env:` 里提供商对应的环境变量 |
| fork 提出的 PR 没有被审查 | `pull_request` 下来自 fork 的运行拿不到 secrets | 用评论触发，并加权限校验 |
| 评论没发出去，`gh` 报没有权限 | workflow 没有写权限 | `permissions` 里加 `pull-requests: write`，再确认仓库设置允许读写 |
| 陌生人评论也能触发 AI | `issue_comment` 拿得到 secrets | 一定加权限校验 |
| `opencode mcp add` 提示要 `--url` 或命令 | 远程和本地两种写法都没给 | 远程用 `--url`，本地把命令写在 `--` 之后 |
| `opencode mcp list` 显示 `needs authentication` | 远程 MCP 默认走 OAuth，还没登录 | `opencode mcp auth github`，或者 TUI 里 `/mcps` |
| `--worktree` 建出来的目录是随机名 | 值必须用 `=` 紧贴参数 | 写成 `--worktree=名字` |

## 检查点 ✅

- [ ] `opencode --help` 的 `SUBCOMMANDS` 里没有 `github` 和 `pr`
- [ ] `gh auth status` 显示已登录
- [ ] 在 TUI 里输入 `/review <PR号>` 后，能看到 Agent 运行 `gh pr view` 和 `gh pr diff`
- [ ] `gh pr diff <PR号> | opencode run "审查要求"` 能在终端打印出审查意见
- [ ] `opencode mcp list` 里 `github` 这一行是 `✓`

## 本课小结

1. `v2.5.1` 没有 `opencode github`、`opencode pr`，也没有官方 Action。在评论里写 `/oc` 或 `/opencode` 不会再触发任何东西。
2. 审查 PR 的入口是内置命令 `/review`。它靠 `gh` 拿 PR 信息和 diff，所以要先装好并登录 `gh`，最好先把 PR 检出到本地。
3. 自动化的入口是 `opencode run --standalone`。贴评论、建 issue 这些事交给 workflow 里的 `gh`，模型只负责审查。
4. 自己写 workflow 时，v1 Action 替你做过的两件事要补回来：校验谁能触发，以及只给够用的权限。

## 下一课预告

> 下一课我们学习 **[5.15 GitLab 集成](/5-advanced/15-gitlab)**。

## 相关章节

- [Git Worktree](/5-advanced/25-git-worktree) - 不打断手头工作，在另一个目录里处理 PR 分支
- [MCP 基础](/5-advanced/07a-mcp-basics) - 远程 MCP 服务器、OAuth 登录和超时配置
- [接入 GitHub Copilot](/1-start/04j-github-copilot) - 用 GitHub 账号的 Copilot 模型
- [权限管控](/5-advanced/05-permissions) - 权限规则怎么写
- [快捷命令](/5-advanced/04-commands) - 自己写一个像 `/review` 这样的斜杠命令
- [5.16 会话分享](/5-advanced/16-share) - 把一次会话分享给别人
- [CLI 参考](/appendix/cli) - `opencode run` 和 `opencode mcp` 的全部参数
- [调试与诊断工具](/5-advanced/22-debugging) - `opencode run` 的结果不对时，怎么查日志和生效的配置

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）。v1 的命令清单取自同一 tag 里保留的 v1 文档，只作对照。`gh` 的用法以 [GitHub CLI 手册](https://cli.github.com/manual/gh_pr_checkout)为准，不在 OpenCode 源码里。

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| v2 的完整命令表，没有 `github` 和 `pr` | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L94-L651) | 94-651 |
| 命令到处理函数的映射 | [`packages/cli/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/index.ts#L54-L116) | 54-116 |
| 帮助输出里的子命令列表 | [`help/opencode.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli-rs/crates/cli/tests/fixtures/cli/help/opencode.txt#L26-L44) | 26-44 |
| `No directory or command named "..."` 的来源 | [`default.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/default.ts#L21-L36) | 21-36 |
| 内置命令 `/init` 和 `/review` 的注册 | [`packages/core/src/plugin/command.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command.ts#L29-L47) | 29-47、100-104 |
| `/review` 的提示词全文 | [`review.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command/review.txt#L1-L100) | 1-100 |
| `/review` 按参数决定审查什么、PR 时跑哪两条 `gh` | [`review.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command/review.txt#L9-L27) | 9-27 |
| `/review` 要求读完整文件、只评改动、输出不客套 | [`review.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/command/review.txt#L32-L100) | 32-39、64-78、93-100 |
| TUI 把斜杠命令发往 `session.command` | [`prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1491-L1504) | 1491-1504 |
| `session.prompt` 和 `session.command` 两个接口的定义 | [`packages/protocol/src/groups/session.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/groups/session.ts#L383-L438) | 383-438 |
| `opencode run` 的全部参数 | [`help/run.txt`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli-rs/crates/cli/tests/fixtures/cli/help/run.txt#L10-L22) / [`commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L420-L471) | 10-22 / 420-471 |
| `run` 走的是 `session.prompt`，不是 `session.command` | [`noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L211-L225) | 211-225 |
| 管道输入和消息怎么合并 | [`run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L59-L78) | 59-78、148-152 |
| 非交互下权限请求默认被拒绝，`--auto` 才批准 | [`noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L97-L113) / [`handlers/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/run.ts#L34) | 97-113 / 34 |
| 非交互下问题被取消，其他输入请求让任务失败 | [`noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L115-L141) | 115-141 |
| stdout 不是终端时回答写 stdout，过程信息始终写 stderr | [`noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L407-L411) / [`ui.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/ui.ts#L10-L12) | 407-411 / 10-12 |
| `--format json` 的逐行事件 | [`noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L367-L371) | 367-371 |
| `run` 复用已在运行的服务，否则用私有的，不留新的后台服务 | [`handlers/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/run.ts#L6-L14) / [`server-connection.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/server-connection.ts#L27-L66) | 6-14 / 27-66 |
| 私有服务是子进程，继承环境变量 | [`standalone.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/standalone.ts#L17-L32) | 17-32 |
| 只读的 Plan agent | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L11-L37) | 11-37 |
| `--worktree[=name]` 的值必须用 `=` 紧贴 | [`flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/framework/flag.ts#L3-L12) / [`run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/run.ts#L59-L62) | 3-12 / 59-62 |
| `--worktree` 只能传名字，不传分支 | [`session-target.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/session-target.ts#L135-L159) | 135-159 |
| 新建 worktree：随机名，重名时加序号 | [`packages/core/src/worktree.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/worktree.ts#L209-L268) | 209-268 |
| `mcp` 子命令：`add`、`list`、`auth`、`logout` | [`commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L258-L301) | 258-301 |
| `mcp add`：远程用 `--url`，写进 `mcp.servers` | [`mcp/add.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/add.ts#L12-L68) | 12-68 |
| `mcp list` 的状态图标 | [`mcp/list.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/mcp/list.ts#L9-L50) | 9-50 |
| 远程 MCP 的 `headers` 和 `oauth` 字段 | [`packages/schema/src/mcp.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/mcp.ts#L57-L76) | 57-76 |
| Copilot 只读 `COPILOT_GITHUB_TOKEN` | [`github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/github-copilot.ts#L296-L305) | 296-305 |
| Copilot 在登录列表里 | [`auth/login.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/login.ts#L21-L30) | 21-30 |
| Desktop 内置浏览器识别 GitHub PR 链接 | [`github-pr.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/github-pr.ts#L72-L112) | 72-112 |
| 查公开接口拿状态和标题，不带登录信息 | [`github-pr.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/github-pr.ts#L114-L181) | 114-181 |
| PR 状态的四种图标和颜色 | [`pr-status-icon.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/pr-status-icon.tsx#L4-L16) / [`new-tab.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/gui-plugins/src/browser/new-tab.tsx#L133-L158) | 4-16 / 133-158 |
| v2 官方文档的 CI 写法 | [`commands.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/cli/commands.mdx#L16-L33) | 16-33 |
| v2 官方 MCP 文档：默认 OAuth、`headers`、`oauth: false` | [`mcp-servers.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/mcp-servers.mdx#L10-L27) / [`同文件`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/content/mcp-servers.mdx#L135-L190) | 10-27 / 135-190 |
| v2 的 npm 包名 `@opencode/cli` | [`packages/cli/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/package.json#L1-L9) | 1-9 |
| v1 的 `github`、`pr`、`--pure` 等写法（历史对照） | [`v1/content/cli.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/v1/content/cli.mdx#L195-L231) / [`同文件`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/v1/content/cli.mdx#L575-L582) / [`同文件`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/v1/content/cli.mdx#L733-L744) | 195-231 / 575-582 / 733-744 |
| v1 的 GitHub Action 文档（历史对照） | [`v1/content/github.mdx`](https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/v1/content/github.mdx) | 全文 |
| 移除 `opencode github`、`opencode pr` 的提交 | [44b6938b](https://github.com/anomalyco/opencode/commit/44b6938b2ad2895bdd89d5d5cf753fb01ca8e3dd) | v2.0.0 起 |
| 移除官方 GitHub Action 的提交 | [1743d1a2](https://github.com/anomalyco/opencode/commit/1743d1a24e2356b3f631d3d384f44cb9d8359add) | v2.2.0 起 |

**关键函数与提示词**：
- `append(template, input)`：模板里有 `$ARGUMENTS` 就替换成你的输入，否则把输入接在模板后面
- `PROMPT_REVIEW`：`/review` 的提示词，规定了四种审查对象的判断方式和输出要求
- `replyPermission()`：`opencode run` 处理权限请求的地方，`--auto` 决定批准还是拒绝

</details>
