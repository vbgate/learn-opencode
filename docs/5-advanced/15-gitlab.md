---
title: "5.15 GitLab 集成"
subtitle: "在 GitLab CI/CD 与 GitLab Duo 中使用 OpenCode"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.15"
duration: "20 分钟"
practice: "25 分钟"
level: "进阶"
description: "对齐 OpenCode v2.5.1：在 GitLab CI/CD Runner 与 GitLab Duo 中通过 @opencode/cli 和 opencode run --standalone 实现 MR 自动审查与 Issue 处理，含环境变量与 opencode auth import 认证、只读 plan Agent、permissions 边界及 Fork MR 安全红线。"
tags:
  - "GitLab"
  - "CI/CD"
  - "自动化"
prerequisite:
  - "5.14 GitHub 集成"
  - "5.5 权限系统"
---

# GitLab 集成

> 对齐 OpenCode `v2.5.1`：无论 GitHub Actions 还是 GitLab CI，OpenCode v2 都不再依赖平台专属安装命令或旧版 `auth.json`，而是统一通过 `@opencode/cli` + `opencode run --standalone` 在你的 CI Runner 上运行。

OpenCode 可以通过标准 GitLab CI/CD 流水线或 GitLab Duo 接入 GitLab 工作流，配合 GitLab 官方 `glab` CLI 读取 MR / Issue 信息并回贴审查意见。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/gitlab-notes.mini.webp"
     alt="GitLab 集成学霸笔记"
     data-zoom-src="/images/5-advanced/gitlab-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

## 与 GitHub 集成的对比（v2.5.1）

在 `v2.5.1` 中，GitHub 与 GitLab 的 CI 接入模式已经完全统一，区别只在于各自平台的 CLI 工具和触发机制：

| 维度 | GitHub Actions | GitLab CI/CD |
| --- | --- | --- |
| 安装包 | `npm install --global @opencode/cli` | `npm install --global @opencode/cli` |
| 核心执行命令 | `opencode run --standalone` | `opencode run --standalone` |
| 认证注入 | 厂商环境变量（如 `ANTHROPIC_API_KEY`）或 `opencode auth import` | 厂商环境变量（如 `ANTHROPIC_API_KEY`）或 `opencode auth import` |
| 平台交互 CLI | `gh`（GitHub CLI） | `glab`（GitLab CLI） |
| 触发方式 | `pull_request` / `issue_comment` workflow | `merge_request_event` 流水线或 GitLab Duo `@opencode` |

::: tip 💡 选择建议
两套平台的 OpenCode 用法完全一致。如果你已经看过 [5.14 GitHub 集成](./14-github) 或 [CI/CD 自动化实战](/4-scenarios/coder-cicd)，把 `gh` 换成 `glab`、把 GitHub Secrets 换成 GitLab CI/CD Variables 即可直接迁移。
:::

---

## GitLab CI/CD 流水线实战

<AdInArticle />

### 第 1 步：配置 CI/CD 认证变量

在 `v2.5.1` 中，OpenCode 凭据已迁移至 SQLite 数据库，**不再使用旧版 `OPENCODE_AUTH_JSON` 或手写 `~/.local/share/opencode/auth.json`**。在 GitLab Runner 中有两种标准认证方式：

1. **方式 1（推荐）：直接注入厂商 API Key 环境变量**
   - 进入项目 **Settings** > **CI/CD** > **Variables**
   - 添加对应模型提供商的环境变量，例如 `ANTHROPIC_API_KEY`、`OPENAI_API_KEY` 或 `OPENCODE_API_KEY`
   - 同时添加用于 `glab` 发评论的 `GITLAB_TOKEN`（至少具备 `api` 权限）
   - 勾选 **Masked and hidden**，并根据需要勾选 **Protected**

2. **方式 2：用 `opencode auth export / import` 导入凭据**
   - 在本机执行 `opencode auth export anthropic > cred.json` 导出凭据 JSON
   - 在 GitLab CI/CD Variables 中添加 **File** 类型变量（例如 `OPENCODE_CRED_FILE`，勾选 **Masked and hidden**）
   - 在流水线脚本中运行 `opencode auth import "$OPENCODE_CRED_FILE"` 导入到本次 Runner 的 SQLite 数据库

::: danger 🚨 Fork MR 密钥隔离红线
来自外部 Fork 仓库的 Merge Request 可能携带恶意修改的 `.gitlab-ci.yml` 或项目脚本。**切勿**在不受信任的 Fork MR 流水线中暴露高权限 API Key 或可写仓库的 `GITLAB_TOKEN`：
- 敏感变量开启 **Protected**，仅在受保护分支或经过维护者审核的流水线中注入
- 或通过 `rules` 限制只对本仓库内部 MR（`$CI_MERGE_REQUEST_SOURCE_PROJECT_ID == $CI_PROJECT_ID`）自动触发
:::

### 第 2 步：在仓库中限制只读权限（推荐）

在自动审查 MR 时，最稳妥的做法是：
1. 在命令行指定只读 `--agent plan`
2. 在项目 `opencode.json` 中用复数 `permissions` 规则数组明确限制 `shell` 和 `edit` 权限（与 [5.5 权限系统](./05-permissions) 保持一致）

```jsonc
// opencode.json（CI 审查专用最小权限示例）
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    { "permission": "read", "pattern": "*", "action": "allow" },
    { "permission": "grep", "pattern": "*", "action": "allow" },
    { "permission": "glob", "pattern": "*", "action": "allow" },
    { "permission": "edit", "pattern": "*", "action": "deny" },
    { "permission": "shell", "pattern": "*", "action": "deny" }
  ]
}
```

::: warning ⚠️ `--auto` 的安全边界
非交互模式下，OpenCode 默认拒绝所有需要人工确认的权限请求。只有当你明确允许流水线自动改文件或执行命令时才加 `--auto`；纯 MR 审查任务**不要**加 `--auto`，配合 `--agent plan` 即可保持只读安全。
:::

### 第 3 步：编写 `.gitlab-ci.yml` 自动审查 MR

下面是一个基于 `v2.5.1` `@opencode/cli` 的标准 `.gitlab-ci.yml` 示例：

```yaml
# .gitlab-ci.yml
stages:
  - review

opencode-mr-review:
  stage: review
  image: node:22-slim
  rules:
    # 仅对本仓库内部 MR 触发，避免外部 Fork MR 接触敏感变量
    - if: '$CI_PIPELINE_SOURCE == "merge_request_event" && $CI_MERGE_REQUEST_SOURCE_PROJECT_ID == $CI_PROJECT_ID'
  before_script:
    - apt-get update -qq && apt-get install -y -qq git curl
    - npm install --global @opencode/cli
  script:
    - git fetch origin "$CI_MERGE_REQUEST_TARGET_BRANCH_NAME"
    - |
      git diff "origin/${CI_MERGE_REQUEST_TARGET_BRANCH_NAME}...HEAD" | \
      opencode run --standalone \
        --agent plan \
        --model anthropic/claude-sonnet-4-5 \
        "你是代码审查员。下面是一次 Merge Request 的 diff。请优先指出 bug、安全风险和破坏性变更，用中文简洁输出。" \
        > review.md
    - |
      if [ -s review.md ]; then
        curl --silent --show-error --fail \
          --request POST \
          --header "PRIVATE-TOKEN: ${GITLAB_TOKEN}" \
          --data-urlencode "body=$(cat review.md)" \
          "${CI_API_V4_URL}/projects/${CI_PROJECT_ID}/merge_requests/${CI_MERGE_REQUEST_IID}/notes"
      fi
  artifacts:
    when: always
    paths:
      - review.md
    expire_in: 7 days
```

每一处为什么这么写：

| 写法 | 为什么 |
| --- | --- |
| `npm install --global @opencode/cli` | `v2.5.1` 的官方 npm 包名；旧版 `opencode-ai` 装不到 v2 |
| `opencode run --standalone` | 启动本次 Job 独占的私有服务并读取当前环境变量中的 API Key，跑完自动退出 |
| `--agent plan` | 使用内置只读 Plan Agent，防止审查阶段意外修改代码 |
| `> review.md` | `opencode run` 把模型回答写到 stdout、过程日志写到 stderr，重定向即可拿到干净的 Markdown 审查结果 |

::: info 📦 关于第三方社区 CI 组件 `nagyv/gitlab-opencode`
社区维护的 [nagyv/gitlab-opencode](https://gitlab.com/nagyv/gitlab-opencode) 组件提供了封装好的 GitLab CI Component。它属于**第三方社区方案**，引用前请先到 [GitLab Component Catalog](https://gitlab.com/explore/catalog/nagyv/gitlab-opencode) 确认其版本已升级至 OpenCode v2（`@opencode/cli` 与 `opencode run --standalone`），避免沿用旧版 `OPENCODE_AUTH_JSON` / `auth.json` 参数。
:::

---

## GitLab Duo 与 `glab` CLI 集成

如果你使用 GitLab Duo Agent Platform，可以在 Issue 或 MR 评论中提及 `@opencode` 触发 GitLab Runner 执行 Flow，并结合 [glab](https://gitlab.com/gitlab-org/cli)（GitLab 官方 CLI）读写 Issue、MR 与流水线状态。

::: tip 官方文档
GitLab Duo 平台侧的配置（服务账号、Flow 触发器与权限）请参考 [GitLab 官方文档](https://docs.gitlab.com/user/duo_agent_platform/agent_assistant/)。
:::

<details>
<summary><strong>展开查看对齐 v2.5.1 的 GitLab Duo Flow 示例</strong></summary>

```yaml
image: node:22-slim
commands:
  - npm install --global @opencode/cli
  - export GITLAB_TOKEN=$GITLAB_TOKEN_OPENCODE
  - apt-get update --quiet && apt-get install --yes curl git && rm --recursive --force /var/lib/apt/lists/*
  # 安装 glab 后配置 git 提交身份（按需）
  - git config --global user.email "opencode@gitlab.com"
  - git config --global user.name "OpenCode"
  # 认证直接通过 ANTHROPIC_API_KEY 环境变量生效，无需手写 auth.json
  # 如需改写仓库文件，显式开启 --auto 并确保运行在受控分支
  - |
    opencode run --standalone --auto \
      --model anthropic/claude-sonnet-4-5 \
      "You are an AI assistant helping with GitLab operations.
      Context: $AI_FLOW_CONTEXT
      Task: $AI_FLOW_INPUT
      Event: $AI_FLOW_EVENT
      Use the authenticated glab CLI to inspect issues/MRs and post a concise summary note."
variables:
  - ANTHROPIC_API_KEY
  - GITLAB_TOKEN_OPENCODE
  - GITLAB_HOST
```

</details>

::: info 配置说明
- `$AI_FLOW_CONTEXT`、`$AI_FLOW_INPUT`、`$AI_FLOW_EVENT` 是 GitLab Duo 注入的上下文变量
- `$CI_PROJECT_PATH`、`$CI_API_V4_URL`、`$CI_MERGE_REQUEST_IID` 是 GitLab CI 预定义变量，更多变量见 [GitLab CI/CD 预定义变量文档](https://docs.gitlab.com/ee/ci/variables/predefined_variables.html)
:::

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| Runner 里提示找不到模型或认证失败 | 未注入对应厂商的 API Key 环境变量，或仍在沿用旧版 `auth.json` | 直接在 GitLab CI/CD Variables 配置 `ANTHROPIC_API_KEY` 等变量，或用 `opencode auth import` 导入凭据 |
| `opencode run` 卡住或权限被拒 | 非交互模式下需要人工确认的权限默认被拒绝 | 纯审查任务加 `--agent plan`；确需自动改文件时才加 `--auto`，并配置 `permissions` 规则数组 |
| Fork MR 无法回贴评论 | Protected 变量不会注入不受保护的 Fork 流水线 | 这是安全设计；仅对内部 MR 自动触发，或由维护者人工触发受控流水线 |
| `glab` 或 API 回贴评论返回 401/403 | `GITLAB_TOKEN` 权限不足 | 确保 Token 具备 `api` 权限；需要推送分支时再补充 `write_repository` |
| `review.md` 为空但把空评论发到了 MR | 模型未产生输出或上游请求失败 | 发评论前先检查 `[ -s review.md ]`，并查看 Job 日志中的 stderr 输出 |

---

## 相关章节

- [5.14 GitHub 集成](./14-github) - GitHub Actions 与 `/review` 集成方式
- [CI/CD 自动化实战](/4-scenarios/coder-cicd) - 更多 CI 流水线与权限边界实战
- [5.5 权限系统](./05-permissions) - 了解 `permissions` 规则数组与只读配置
- [5.1a 配置基础](./01a-config-basics) - 了解 OpenCode `v2.5.1` 配置文件格式

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `opencode run` 非交互执行入口、`--auto` 与私有服务解析 | [`packages/cli/src/commands/handlers/run.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/run.ts#L6-L44) | 6-44 |
| `opencode auth export / import / list / switch` 命令定义 | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L189-L250) | 189-250 |
| `opencode auth export` 导出 SQLite 凭据实现 | [`packages/cli/src/commands/handlers/auth/export.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/export.ts#L1-L40) | 1-40 |
| `opencode auth import` 导入凭据实现（支持文件或 stdin） | [`packages/cli/src/commands/handlers/auth/import.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/auth/import.ts#L1-L45) | 1-45 |

</details>
