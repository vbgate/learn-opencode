---
title: "5.10b API 参考：@opencode/client 全量模块与事件速查"
subtitle: "@opencode/client v2.5.1 完整 API 模块、参数与事件类型速查手册"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.10b"
duration: "35 分钟"
practice: "40 分钟"
level: "进阶"
description: "查阅 OpenCode v2 @opencode/client 全量 28 个顶层模块（207 个方法）、107 种实时事件类型、核心 TypeScript 类型与错误守卫，覆盖 session、model、provider、config、mcp、permission、skill、worktree、vcs、automation 与 event。"
tags:
  - "SDK"
  - "Client"
  - "API"
  - "参考文档"
prerequisite:
  - "5.10a SDK 基础"
---

# 5.10b API 参考

> **一句话总结**：OpenCode `v2.5.1` 的 `@opencode/client` 直接从权威 `HttpApi` 契约生成，暴露 **28 个顶层模块（27 个稳定模块 + `experimental` 下的 22 个实验子分组，共 207 个端点方法）**、**107 种实时事件**与 **46 种业务错误类型守卫**。

---

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/10b-sdk-reference-notes.mini.webp"
     alt="5.10b API 参考学霸笔记"
     data-zoom-src="/images/5-advanced/10b-sdk-reference-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

::: warning ⚠️ 版本边界与已移除的 v1 模块
本手册严格对照 OpenCode **`v2.5.1`** 的 `@opencode/client`（Promise 根入口，`OpenCode.make(...)`）编写；嵌入式运行时 `@opencode/sdk` 共享同一套方法契约（仅将 `session` / `event` 推荐写作 `sessions` / `events`，并将 `plugin` 增强为可调用注册函数）。

早期 `v1`（`@opencode-ai/sdk`）里的多个模块与旧签名在 v2 中已经移除或重构：
- **已移除模块**：`lsp`、`formatter`、`global`、`app`、`tui`、`path`、`tool`、`instance`、`find`、`auth`
- **替代去向**：
  - `find.files()` → `file.find()`；旧 `file.status()` → `vcs.status()`
  - `app.agents()` → `agent.list()`；`global.event()` → `event.subscribe()`
  - `auth.*` → `integration.*`（登录流程）与 `credential.*`（凭据存储）
  - `postSessionIdPermissionsPermissionId()` → `permission.reply({ sessionID, requestID, decision })`
  - 所有 `/api/experimental/*` 路由统一收口在 `client.experimental.*` 命名空间下
:::

---

## 通用调用约定与返回值规则

在查具体模块前，先记牢这 4 条通用规则，能省去 80% 查类型的时间：

1. **平铺入参 + 可选 `RequestOptions`**：所有方法第一个参数都是扁平输入对象（路径参数、查询参数与请求体合并在同一对象），可选第二个参数为 `RequestOptions`（`{ signal?, headers?, onActivity? }`）。
2. **成功直接返回，失败抛异常**：没有旧版的 `{ data, error }` 包装；网络与协议错误抛 `ClientError`，服务端业务错误抛带 `_tag` 的 `Error`（可用 `isXxxError` 守卫收窄）。
3. **四类返回值形态**：
   - **单资源 / 直接列表自动解包**：底层返回 `{ data: T }` 的端点（如 `session.create`、`session.get`、`permission.list`、`credential.list`、`experimental.automation.*`）已由生成器自动 `.then((v) => v.data)` 解包，直接返回 `T`。
   - **分页列表保留包装**：`session.list`、`message.list`、`experimental.blob.list` 返回 `{ data, cursor: { previous?, next? } }`。
   - **Location 作用域端点保留包装**：`agent`、`model`、`provider`、`mcp`、`skill`、`command`、`file.list`/`find`、`vcs`、`pty`、`shell`、`permission.request.list`、`form.list` 等返回 `{ location: { directory }, data }`。
   - **空响应 / 二进制 / SSE**：`204` 操作返回 `void`（`undefined`）；文件/媒体读取返回 `Uint8Array`；`event.subscribe` 与 `experimental.session.log` 返回 `AsyncIterable<T>`。
4. **目录传递方式**：Location 作用域接口的输入对象均支持可选 `location: { directory }`；也可以在 `OpenCode.make({ baseUrl, headers: { "x-opencode-directory": "..." } })` 里统一设默认目录。

---

## API 模块总览（28 个顶层模块）

`OpenCode.make(options)` 返回的 `OpenCodeClient` 在 `v2.5.1` 暴露以下全部 **28 个顶层模块**（共 207 个方法）：

| 模块 | 方法数 | 职责 | 源码行号（`generated/client.ts`） |
| --- | --- | --- | --- |
| `server` | 3 | 服务信息、配对码生成与兑换 | `L554-576` |
| `location` | 2 | 解析目录项目信息与重载配置 | `L577-601` |
| `agent` | 2 | 查询可用 Agent 列表与详情 | `L602-627` |
| `plugin` | 4 | 插件状态、GUI bundle、检查与更新 | `L628-679` |
| `session` | 34 | 会话生命周期、发消息、回滚、表单、收件箱（核心） | `L680-1132` |
| `message` | 1 | 游标分页读取会话消息历史 | `L2369-2382` |
| `model` | 2 | 列出可用模型（按类型过滤）与默认模型 | `L2383-2408` |
| `provider` | 2 | 查询活跃模型提供商列表与详情 | `L2409-2434` |
| `integration` | 11 | 集成登录发现与 Key / External / OAuth / Command 流程 | `L2435-2579` |
| `credential` | 5 | 凭据列表、创建、重命名、激活与删除 | `L2608-2666` |
| `mcp` | 2 | MCP 服务器状态与资源目录（运行时增删启停在 `experimental.mcp`） | `L2580-2607` |
| `permission` | 8 | 权限请求查询、创建、审批回复与持久化白名单管理 | `L2712-2818` |
| `form` | 1 | 按目录列出待处理交互表单 | `L2698-2711` |
| `config` | 2 | 查询分层配置条目与可用 Shell 列表（动态更新在 `experimental.config`） | `L3286-3310` |
| `command` | 1 | 列出当前目录已注册的斜杠命令 | `L2858-2871` |
| `skill` | 1 | 列出已注册 Skill（读附件文件在 `experimental.skill.file`） | `L2872-2885` |
| `reference` | 1 | 列出外部参考源（本地或 Git 仓库） | `L3068-3081` |
| `file` | 3 | 读文件（`Uint8Array`）、列目录、模糊找文件 | `L2819-2857` |
| `vcs` | 6 | Git 信息、基准分支、状态、分支列表、差异与初始化 | `L3138-3219` |
| `worktree` | 4 | Git Worktree 列表、创建、删除与刷新 | `L3082-3137` |
| `project` | 2 | 项目清单查询与项目元数据更新 | `L2667-2697` |
| `shell` | 5 | 非交互 Shell 进程创建、查询、字节游标读输出与销毁 | `L3000-3067` |
| `pty` | 6 | 伪终端生命周期管理与一次性 WebSocket `connect.token` | `L2915-2999` |
| `rpc` | 1 + 函数 | 插件自定义 RPC 调用（可作 `client.rpc(def)` 强类型代理或 `client.rpc.call`） | `L2886-2900` + `promise/rpc.ts` |
| `event` | 1 | 共享连接 SSE 实时事件订阅器 | `L2901-2914` + `shared-events.ts` |
| `websearch` | 2 | 网页搜索提供商查询与发起检索 | `L3259-3285` |
| `debug` | 3 | 堆转储与已加载 Location 列表/驱逐 | `L3220-3258` |
| `experimental` | 92 | 22 个实验性子分组（含 `automation`、`session.*`、`generate.*`、`artifacts`、`persistentPty`、`job`、`mcp`、`config` 等） | `L1133-2368` |

::: tip ⚠️ 注意 `v2.5.1` 保留的 `@deprecated` 顶层别名
为了给旧调用方过渡，`generated/client.ts:3312-3408` 临时保留了 26 个已标记 `@deprecated` 的旧路径别名（包括顶层 `generate`、`voice`、`migration`、`usage` 以及挂在 `session`/`mcp`/`file`/`config`/`integration` 下的部分实验方法），源码已声明在**下个 minor 版本移除**。新代码一律通过 `client.experimental.*` 调用。
:::

---

## Session 会话管理（34 个稳定方法）

`session` 是核心业务模块。以下列出全部 34 个稳定方法（已归入 `experimental.session.*` 的 `wait`、`export`、`import`、`stats`、`log` 等见文后 `experimental` 章节）。

### 1. 生命周期与元信息

| 方法 | 核心入参 | 返回类型 | 说明 |
| --- | --- | --- | --- |
| `session.list(input?)` | `{ limit?, order?, search?, parentID?, archived?, directory?, project?, subpath?, cursor? }` | `{ data: SessionInfo[], cursor }` | 游标分页列出符合条件的会话 |
| `session.create(input?)` | `{ id?, parentID?, title?, agent?, model?, location?, metadata?, permissions? }` | `SessionInfo` | 创建新会话（传 `id` 支持幂等重试） |
| `session.active()` | 无 | `Record<SessionID, { type: "running" }>` | 查询当前正在执行中的会话映射 |
| `session.get(input)` | `{ sessionID }` | `SessionInfo` | 获取会话详情（含累计 `cost`、`tokens`、`outcome`、`revert`） |
| `session.update(input)` | `{ sessionID, title?, metadata?, permissions?, archived? }` | `void` | 更新标题、元数据、权限规则或归档标记 |
| `session.remove(input)` | `{ sessionID }` | `void` | 删除会话及其所有子会话 |
| `session.fork(input)` | `{ sessionID, before? }` | `SessionInfo` | 在指定 `before` 消息边界处分叉出子会话 |
| `session.move(input)` | `{ sessionID, directory, delivery? }` | `void` | 切换会话绑定的工作目录（`delivery`: `"steer" \| "queue"`） |
| `session.switchAgent(input)` | `{ sessionID, agent }` | `void` | 切换后续步骤使用的 Agent |
| `session.switchModel(input)` | `{ sessionID, model: { providerID, id, variant? } }` | `void` | 切换后续步骤使用的模型及变体 |
| `session.environment(input)` | `{ sessionID, variables: Record<string, string> }` | `void` | 设置会话级环境变量覆盖 |
| `session.view(input)` | `{ sessionID, idle }` | `void` | 标记会话已读状态 |

### 2. 输入投递、执行控制与收件箱

| 方法 | 核心入参 | 返回类型 | 说明 |
| --- | --- | --- | --- |
| `session.prompt(input)` | `{ sessionID, text, files?, agents?, skills?, id?, metadata?, delivery?, resume? }` | `SessionInboxUser` | **异步入队**用户提示词并拉起 Agent，立即返回 |
| `session.command(input)` | `{ sessionID, name, text, files?, agents?, skills?, delivery? }` | `void` | 触发指定名称的斜杠命令 |
| `session.synthetic(input)` | `{ sessionID, text, description?, id?, metadata?, delivery?, resume? }` | `SessionInboxSynthetic` | 注入模型可见的合成消息 |
| `session.shell(input)` | `{ sessionID, command, id? }` | `void` | 在会话上下文中执行单条 Shell 命令 |
| `session.compact(input)` | `{ sessionID, id?, delivery? }` | `SessionInboxCompaction` | 排队触发上下文压缩（默认优先 `steer`） |
| `session.generate(input)` | `{ sessionID, prompt }` | `{ text, tokens, cost }` | 复用该会话上下文/配置执行一次性文本生成 |
| `session.interrupt(input)` | `{ sessionID, resume? }` | `{ interrupted: boolean }` | 中断运行中的会话执行 |
| `session.background(input)` | `{ sessionID }` | `void` | 将当前执行转入后台继续运行 |
| `session.inbox.list(input)` | `{ sessionID }` | `SessionInboxItem[]` | 查看尚未投递给模型的收件箱消息队列 |
| `session.inbox.update(input)` | `{ sessionID, inboxID, delivery }` | `void` | 修改待投递消息的调度方式（`"steer" \| "queue"`） |
| `session.inbox.cancel(input)` | `{ sessionID, inboxID }` | `void` | 取消尚未投递的收件箱消息 |

### 3. 上下文、差异、单条消息、三段式回滚与会话表单

| 方法 | 核心入参 | 返回类型 | 说明 |
| --- | --- | --- | --- |
| `session.context(input)` | `{ sessionID }` | `SessionMessageInfo[]` | 读取最近一次压缩之后的当前活跃上下文消息 |
| `session.diff(input)` | `{ sessionID, from?, to?, context? }` | `FileDiffInfo[]` | 查询会话产生的文件变更补丁明细 |
| `session.message.get(input)` | `{ sessionID, messageID }` | `SessionMessageInfo` | 按 `messageID` 读取单条消息详情 |
| `session.revert.stage(input)` | `{ sessionID, messageID, files? }` | `SessionRevert` | 暂存回滚边界并可选回滚文件（运行中抛 `SessionBusyError`） |
| `session.revert.clear(input)` | `{ sessionID }` | `void` | 撤销已暂存的回滚并恢复原状 |
| `session.revert.commit(input)` | `{ sessionID }` | `void` | 正式提交已暂存的回滚 |
| `session.form.list(input)` | `{ sessionID }` | `FormInfo[]` | 列出该会话待填写的结构化交互表单 |
| `session.form.create(input)` | `{ sessionID, title, fields, id?, metadata? }` | `FormInfo` | 为会话创建一个待用户填写的表单 |
| `session.form.get(input)` | `{ sessionID, formID }` | `FormInfo` | 读取单条表单定义 |
| `session.form.reply(input)` | `{ sessionID, formID, answer }` | `void` | 提交表单答案（键值对 `Record<string, FormValue>`） |
| `session.form.cancel(input)` | `{ sessionID, formID, message? }` | `void` | 取消待填写表单并可附取消说明 |

### Token 费用与工具调用监控示例

在 `v2.5.1` 中，助手消息（`msg.type === "assistant"`）把文本、推理与工具调用统一放在 `msg.content` 数组中，每条消息自带 `cost` 与 `tokens`；会话对象 `SessionInfo` 上也有整个会话累计的 `cost` 与 `tokens`：

```typescript
// 读取最近 20 条消息并统计费用与工具状态
const page = await client.message.list({ sessionID, limit: 20, order: "desc" })

for (const msg of page.data) {
  if (msg.type !== "assistant") continue
  console.log(`消息 ${msg.id} 费用: $${msg.cost ?? 0}，完成原因: ${msg.finish}`)

  for (const part of msg.content) {
    if (part.type !== "tool") continue
    const { state } = part
    switch (state.status) {
      case "streaming":
        console.log(`  [参数流式生成] ${part.name}: ${state.input.length} 字符`)
        break
      case "running":
        console.log(`  [执行中] ${part.name}`, state.input)
        break
      case "completed":
        console.log(`  [完成] ${part.name}，耗时 ${(part.time.completed ?? 0) - (part.time.ran ?? 0)}ms`)
        break
      case "error":
        console.log(`  [失败] ${part.name}: ${state.error.message}`)
        break
    }
  }
}
```

### 三段式回滚示例（取代旧版 `revert`/`unrevert`）

```typescript
// 1. 暂存回滚到指定消息（files: true 时同步恢复文件快照）
const staged = await client.session.revert.stage({
  sessionID,
  messageID: "msg_01...",
  files: true,
})
console.log("受影响文件数:", staged.files?.length ?? 0)

// 2a. 满意则正式提交
await client.session.revert.commit({ sessionID })

// 2b. 反悔则清除暂存并恢复原状
// await client.session.revert.clear({ sessionID })
```

---

## Message 消息分页查询

| 方法 | 核心入参 | 返回类型 | 说明 |
| --- | --- | --- | --- |
| `message.list(input)` | `{ sessionID, limit?, order?, cursor?, type? }` | `{ data: SessionMessageInfo[], cursor: { previous?, next? } }` | 游标分页读取已投递消息；`limit` 范围 `1`–`200` |

`type` 可按 11 种消息类型精确筛选：`"user"`、`"assistant"`、`"synthetic"`、`"system"`、`"skill"`、`"shell"`、`"compaction"`、`"idle"`、`"agent-switched"`、`"model-switched"`、`"location-switched"`。

```typescript
let cursor: string | undefined
do {
  const page = await client.message.list({ sessionID, limit: 50, order: "asc", cursor })
  for (const msg of page.data) {
    console.log(msg.id, msg.type)
  }
  cursor = page.cursor.next ?? undefined
} while (cursor)
```

---

## Permission 权限审批与 Form 表单

`permission` 模块整合了待审批请求查询、主动创建权限校验、响应审批以及持久化白名单管理（共 8 个方法）：

| 方法 | 核心入参 | 返回类型 | 说明 |
| --- | --- | --- | --- |
| `permission.request.list(input?)` | `{ location? }` | `{ location, data: PermissionRequest[] }` | 按工作目录列出所有会话待审批的权限请求 |
| `permission.list(input)` | `{ sessionID }` | `PermissionRequest[]` | 列出指定会话的待审批权限请求 |
| `permission.get(input)` | `{ sessionID, requestID }` | `PermissionRequest` | 查看单条权限请求详情 |
| `permission.create(input)` | `{ sessionID, action, resources, id?, save?, metadata?, source?, agent? }` | `{ id, effect }` | 主动发起一次权限策略评估/请求 |
| `permission.reply(input)` | `{ sessionID, requestID, decision, message? }` | `void` | 审批权限请求；`decision` 取 `"once" \| "always" \| "reject"` |
| `permission.saved.list(input?)` | `{ projectID? }` | `PermissionSavedInfo[]` | 列出已持久化的白名单放行规则 |
| `permission.saved.update(input)` | `{ id, action?, resource? }` | `PermissionSavedInfo` | 修改某条已保存的白名单规则 |
| `permission.saved.remove(input)` | `{ id }` | `void` | 删除已保存的白名单规则 |
| `form.list(input?)` | `{ location? }` | `{ location, data: FormInfo[] }` | 按目录列出所有待填写的交互表单 |

```typescript
// 列出某项目所有待审批权限，并自动批准 read 动作
const { data: requests } = await client.permission.request.list({
  location: { directory: "/path/to/my-project" },
})

for (const req of requests) {
  if (req.action === "read") {
    await client.permission.reply({
      sessionID: req.sessionID,
      requestID: req.id,
      decision: "always",
    })
  }
}

// 清理不再需要的持久白名单
const saved = await client.permission.saved.list()
for (const rule of saved) {
  console.log(`${rule.id}: ${rule.action} -> ${rule.resource}`)
}
```

---

## Model 模型与 Provider 提供商

| 方法 | 核心入参 | 返回类型 | 说明 |
| --- | --- | --- | --- |
| `model.list(input?)` | `{ location?, types? }` | `{ location, data: ModelInfo[] }` | 列出可用模型；`types` 默认 `["chat"]`，可选 `"decision" \| "image" \| "video" \| "realtime" \| "embedding" \| "transcription"` |
| `model.default(input?)` | `{ location? }` | `{ location, data: ModelInfo \| null }` | 获取当前工作目录解析出的默认聊天模型 |
| `provider.list(input?)` | `{ location? }` | `{ location, data: ProviderInfo[] }` | 列出所有已配置的模型提供商及其激活状态 |
| `provider.get(input)` | `{ providerID, location? }` | `{ location, data: ProviderInfo }` | 获取单个模型提供商详情 |

```typescript
const location = { directory: "/path/to/my-project" }

// 查默认聊天模型
const def = await client.model.default({ location })
console.log("默认模型:", def.data ? `${def.data.providerID}/${def.data.id}` : "未配置")

// 同时查聊天模型与生图模型
const { data: models } = await client.model.list({
  location,
  types: ["chat", "image"],
})
for (const m of models.filter((item) => item.enabled)) {
  console.log(`[${m.type ?? "chat"}] ${m.providerID}/${m.id} (${m.name})`)
}
```

---

## Agent、Command、Skill 与 Reference 目录

这组只读模块用于向前端或脚本暴露当前工作目录加载的全部扩展能力：

| 方法 | 核心入参 | 返回类型 | 说明 |
| --- | --- | --- | --- |
| `agent.list(input?)` | `{ location? }` | `{ location, data: AgentInfo[] }` | 列出全部已注册 Agent（含内置与自定义） |
| `agent.get(input)` | `{ agentID, location? }` | `{ location, data: AgentInfo }` | 获取指定 Agent 的权限、模型与系统提示配置 |
| `command.list(input?)` | `{ location? }` | `{ location, data: CommandInfo[] }` | 列出全部斜杠命令（`name`、`description`） |
| `skill.list(input?)` | `{ location? }` | `{ location, data: SkillInfo[] }` | 列出全部可用 Skill（含 `id`、`name`、`autoinvoke`、`path`、`content`） |
| `reference.list(input?)` | `{ location? }` | `{ location, data: ReferenceInfo[] }` | 列出配置的外部参考资料源（本地目录或 Git 仓库） |

> 需要读取某个 Skill 目录下的附属文件时，使用 `client.experimental.skill.file({ skillID, path, location? })`（返回 `Uint8Array`）。

```typescript
const { data: skills } = await client.skill.list({ location: { directory: "/path/to/my-project" } })
for (const skill of skills) {
  console.log(`${skill.name} (${skill.id}): ${skill.description ?? "无描述"}`)
}
```

---

## Config、Location、Server、Project 与 Plugin

| 模块与方法 | 核心入参 | 返回类型 | 说明 |
| --- | --- | --- | --- |
| `config.get(input?)` | `{ location? }` | `ConfigEntry[]` | 按加载优先级返回生效的各层配置文档/来源 |
| `config.shells()` | 无 | `ConfigShellOption[]` | 列出当前宿主检测到的可用 Shell 及 `acceptable` 标记 |
| `location.get(input?)` | `{ location? }` | `LocationPublicInfo` | 解析目录路径与所属项目信息 |
| `location.reload()` | 无 | `void` | 重建所有已加载目录实例并重新读取配置文件 |
| `server.info()` | 无 | `ServerInfo` | 返回版本、`pid`、`hostname`、`urls`、`paths.tmp`、`capabilities` |
| `server.pair()` | 无 | `{ code, expires_in }` | 生成一次性配对码（用于远程浏览器或移动端登录） |
| `server.connect(input)` | `{ code }` | `{ token }` | 用配对码兑换会话 Token（可作 Basic Auth 密码） |
| `project.list(input?)` | `{ archived? }` | `Project[]` | 列出已知项目清单 |
| `project.update(input)` | `{ projectID, canonical?, name?, icon?, commands? }` | `Project` | 更新项目显示名、图标或启动命令 |
| `plugin.list(input?)` | `{ location? }` | `{ location, data: PluginInfo[] }` | 列出已加载插件、特性标记与激活/失败状态 |
| `plugin.gui(input)` | `{ id, location? }` | `{ location, data: PluginGuiBundle }` | 获取指定插件的前端 GUI bundle |
| `plugin.check(input?)` | `{ target?, location? }` | `{ location, data: PluginUpdateCheck[] }` | 检查包插件是否有新版本 |
| `plugin.update(input)` | `{ targets, location? }` | `void` | 触发指定包插件更新 |

> 如需通过 API 动态修改部分全局配置字段（`shell`、`agents.<name>.model`、`experimental.mcp_apps`），请调用 `client.experimental.config.update(...)`。`Config.Patch` 目前只接受这三个字段；`v2.6.7` 已随 `env_secrets` 一起移除，不再出现在可更新范围里。

---

<AdInArticle />

## MCP 服务器管理

稳定命名空间 `mcp` 负责只读查询；运行时动态增删、连接、断开以及 MCP App 调用位于 `experimental.mcp`：

| 方法 | 核心入参 | 返回类型 | 说明 |
| --- | --- | --- | --- |
| `mcp.list(input?)` | `{ location? }` | `{ location, data: McpServer[] }` | 查看各 MCP 服务器的实时状态（`connected`/`pending`/`disabled`/`failed`/`needs_auth`） |
| `mcp.resource.catalog(input?)` | `{ location? }` | `{ location, data: McpResourceCatalog }` | 获取所有已连接 MCP 暴露的资源与资源模板清单 |
| `experimental.mcp.add(input)` | `{ server, config, location? }` | `void` | 动态注册本地（`type: "local"`）或远程（`type: "remote"`）MCP 服务器 |
| `experimental.mcp.remove(input)` | `{ server, location? }` | `void` | 移除动态添加的 MCP 服务器 |
| `experimental.mcp.connect(input)` | `{ server, location? }` | `void` | 触发连接指定 MCP 服务器 |
| `experimental.mcp.disconnect(input)` | `{ server, location? }` | `void` | 断开指定 MCP 服务器 |
| `experimental.mcp.app.resource(input)` | `{ server, uri, location? }` | `{ location, data: McpResourceContent }` | 读取 MCP App 资源内容 |
| `experimental.mcp.app.call(input)` | `{ server, name, arguments?, location? }` | `{ location, data: McpAppCallResult }` | 直接调用 MCP App 工具 |
| `experimental.mcp.client.token(input)` | `{ location? }` | `{ location, data: PtyTicketConnectToken }` | 申请客户端 MCP 接入的一次性票据 |

```typescript
// 查看所有 MCP 状态
const { data: servers } = await client.mcp.list({ location: { directory: "/path/to/my-project" } })
for (const srv of servers) {
  console.log(`${srv.name}: ${srv.status.status}`)
}

// 运行时添加一个本地 MCP 服务器并连接
await client.experimental.mcp.add({
  server: "my-local-mcp",
  config: {
    type: "local",
    command: ["node", "mcp-server.js"],
  },
})
await client.experimental.mcp.connect({ server: "my-local-mcp" })
```

---

## Integration 集成登录与 Credential 凭据管理

`v2.5.1` 用 `integration`（发现登录方式与执行认证流程）和 `credential`（凭据增删改与激活切换）取代了旧版 `auth` 模块：

| 方法 | 核心入参 | 返回类型 | 说明 |
| --- | --- | --- | --- |
| `integration.list(input?)` | `{ location? }` | `{ location, data: IntegrationInfo[] }` | 列出全部可接入的集成及当前连接状态 |
| `integration.get(input)` | `{ integrationID, location? }` | `{ location, data: IntegrationInfo }` | 查看单个集成支持的认证方式（Key / OAuth / Command / External / Env） |
| `integration.connect.key(input)` | `{ integrationID, key, label?, answer?, location? }` | `void` | 通过 API Key 连接集成 |
| `integration.connect.external(input)` | `{ integrationID, methodID, label?, answer?, location? }` | `void` | 绑定外部环境提供的认证方式 |
| `integration.oauth.connect(input)` | `{ integrationID, methodID, label?, answer?, location? }` | `{ location, data: IntegrationAttempt }` | 启动 OAuth 登录流程（返回授权 URL / 设备码与 `attemptID`） |
| `integration.oauth.status(input)` | `{ integrationID, attemptID, location? }` | `{ location, data: IntegrationAttemptStatus }` | 轮询 OAuth 登录进度 |
| `integration.oauth.complete(input)` | `{ integrationID, attemptID, code, location? }` | `void` | 提交手动授权码完成 OAuth |
| `integration.oauth.cancel(input)` | `{ integrationID, attemptID, location? }` | `void` | 取消进行中的 OAuth 尝试 |
| `integration.command.connect` / `.status` / `.cancel` | `{ integrationID, methodID \| attemptID, location? }` | `IntegrationCommandAttempt*` | 启动、查询或取消命令式登录流程 |
| `credential.list()` | 无 | `CredentialEntry[]` | 列出已存储的所有凭据条目 |
| `credential.create(input)` | `{ integrationID, value, id?, label?, activate? }` | `CredentialEntry` | 直接写入一条 `key`、`oauth` 或 `external` 凭据 |
| `credential.update(input)` | `{ credentialID, label }` | `void` | 更新凭据备注名 |
| `credential.activate(input)` | `{ credentialID }` | `void` | 将指定凭据设为当前激活账号 |
| `credential.remove(input)` | `{ credentialID }` | `void` | 删除指定凭据 |

---

## File 文件系统、VCS 版本控制与 Worktree

### 1. File 文件系统（读/列/搜为稳定，写/监听为实验性）

| 方法 | 核心入参 | 返回类型 | 说明 |
| --- | --- | --- | --- |
| `file.list(input?)` | `{ location?, path? }` | `{ location, data: FileSystemEntry[] }` | 列出指定相对路径下的文件与目录 |
| `file.find(input)` | `{ query, location?, type?, limit? }` | `{ location, data: FileSystemEntry[] }` | 按名称模糊搜索文件或目录（`type`: `"file" \| "directory"`） |
| `file.read(input)` | `{ path, location? }` | `Uint8Array` | 流式读取文件原始字节（支持 `ETag` 与单段 `Range`） |
| `experimental.file.write(input)` | `{ path, payload, location? }` | `{ location, data: { path } }` | 写入二进制 `Uint8Array` 或 `Blob` 到文件 |
| `experimental.file.watch(input)` / `.unwatch(input)` | `{ path, location? }` | `void` | 开启或取消对指定路径的文件变更监听 |

### 2. VCS 版本控制（6 个方法）

| 方法 | 核心入参 | 返回类型 | 说明 |
| --- | --- | --- | --- |
| `vcs.get(input?)` | `{ location? }` | `{ location, data: VcsInfo }` | 获取 VCS 类型、当前分支与默认分支 |
| `vcs.base(input?)` | `{ location? }` | `{ location, data: VcsBase \| null }` | 获取当前分支对应的比较基线（`reflog` 或 `default`） |
| `vcs.status(input?)` | `{ location? }` | `{ location, data: VcsFileStatus[] }` | 获取工作区变更文件及增删行统计（取代旧 `file.status()`） |
| `vcs.branch.list(input?)` | `{ location?, limit? }` | `{ location, data: string[] }` | 列出本地分支名称 |
| `vcs.diff(input)` | `{ mode, location?, base?, context?, untracked? }` | `{ location, data: FileDiffInfo[] }` | 按 `mode: "working" \| "branch" \| "committed"` 获取完整补丁差异 |
| `vcs.init(input?)` | `{ location?, branch? }` | `void` | 在当前目录初始化 Git 仓库 |

### 3. Worktree 多分支工作区（4 个方法）

日常工作流详解见 [5.25 Git Worktree](./25-git-worktree)。客户端对应接口如下：

| 方法 | 核心入参 | 返回类型 | 说明 |
| --- | --- | --- | --- |
| `worktree.list(input)` | `{ projectID }` | `WorktreeDirectory[]` | 列出项目下全部 Worktree 目录及策略 |
| `worktree.create(input)` | `{ projectID, from?, branch?, directory?, name? }` | `{ directory }` | 基于指定分支/引用创建新的独立 Worktree |
| `worktree.remove(input)` | `{ projectID, directory, force }` | `void` | 移除指定 Worktree（`force: true` 强制丢弃未提交改动） |
| `worktree.refresh(input)` | `{ projectID }` | `void` | 重新扫描并同步磁盘上的 Worktree 状态 |

```typescript
// 查看当前项目所有 Worktree 并创建一个特性分支隔离目录
const [project] = await client.project.list()
if (project) {
  const created = await client.worktree.create({
    projectID: project.id,
    name: "feat-sdk-audit",
    branch: "feat/sdk-audit",
  })
  console.log("新 Worktree 路径:", created.directory)
}
```

---

## Shell、PTY、RPC、WebSearch 与 Debug

### 1. Shell（非交互命令进程）与 PTY（伪终端）

| 方法 | 核心入参 | 返回类型 | 说明 |
| --- | --- | --- | --- |
| `shell.list(input?)` | `{ location? }` | `{ location, data: ShellInfo1[] }` | 列出运行中或已结束的 Shell 进程 |
| `shell.create(input)` | `{ command, location?, cwd?, timeout?, metadata? }` | `{ location, data: ShellInfo1 }` | 启动一条非交互 Shell 命令 |
| `shell.get(input)` | `{ id, location? }` | `{ location, data: ShellInfo1 }` | 查询进程状态、退出码与耗时 |
| `shell.output(input)` | `{ id, location?, cursor?, limit? }` | `{ location, data: { output, cursor, size, truncated } }` | 按字节游标增量读取合并输出 |
| `shell.remove(input)` | `{ id, location? }` | `void` | 终止并清理 Shell 进程记录 |
| `pty.list(input?)` | `{ location? }` | `{ location, data: Pty[] }` | 列出当前目录的伪终端会话 |
| `pty.create(input?)` | `{ location?, command?, args?, cwd?, title?, env? }` | `{ location, data: Pty }` | 创建伪终端（省略 `command` 时自动使用配置 Shell） |
| `pty.get(input)` / `.update(input)` / `.remove(input)` | `{ ptyID, location?, title?, size? }` | `{ location, data: Pty }` / `void` | 查询、调整窗口行列尺寸（`rows`/`cols`）或关闭 PTY |
| `pty.connect.token(input)` | `{ ptyID, location? }` | `{ location, data: { ticket, expires_in } }` | 换取浏览器连接 PTY WebSocket 的一次性票据 |

```typescript
// 创建伪终端并调整窗口大小（省略 command 时使用系统默认 Shell）
const { data: term } = await client.pty.create({
  location: { directory: "/path/to/my-project" },
  title: "构建监控终端",
})
await client.pty.update({
  ptyID: term.id,
  size: { rows: 30, cols: 120 },
})
```

### 2. RPC（插件自定义远程过程调用）、WebSearch 与 Debug

- **强类型插件 RPC**：`client.rpc` 既是底层方法 `client.rpc.call({ rpcID, method, input?, location? })`，也是一个可直接传入插件 `Rpc.PortableDefinition` 的工厂函数 `const myRpc = client.rpc(def)`，返回带强类型方法和 `myRpc.events.subscribe(name)` / `myRpc.events.on(name, handler)` 的客户端代理。
- **网页搜索**：`websearch.providers({ location? })` 列出可用搜索引擎，`websearch.query({ query, providerID?, location? })` 返回结构化搜索结果数组。
- **调试工具**：`debug.heapDump({ directory? })` 生成 V8 堆快照；`debug.location.list()` 查看内存驻留的目录实例；`debug.location.evict({ location? })` 手动释放目录缓存。

---

## Event 共享实时事件流

`client.event.subscribe(options?)` 由 `SharedEvents`（`packages/client/src/shared-events.ts`）驱动，相比裸 HTTP SSE 有四项内置保障：

1. **多订阅者共享单条底层连接**：同一 `client` 实例上无论启动多少个 `event.subscribe()`，都复用一条 `GET /api/event` 长连接，最后一个订阅者退出时自动关闭连接。
2. **重连状态同步**：即使传了 `types` 过滤数组，`server.connected` 仍会始终放行，方便调用方在断线重连时重新拉取最新状态。
3. **背压与帧大小保护**：每个订阅者内存队列上限 `4096` 条，消费过慢会抛出异常避免内存泄漏；单条 SSE 帧解析上限 `16 MiB`（超出抛 `ClientError("SseEventTooLarge")`）。
4. **保活活动通知**：可通过 `onActivity` 回调感知服务端每 15 秒发送的 `: heartbeat` 保活注释帧。

```typescript
const controller = new AbortController()
for await (const event of client.event.subscribe({
  types: ["session.text.delta", "permission.asked", "worktree.updated"],
  signal: controller.signal,
})) {
  if (event.type === "server.connected") {
    console.log("已连接事件流:", event.data.stream)
  } else if (event.type === "session.text.delta") {
    process.stdout.write(event.data.delta)
  }
}
```

---

## Experimental 实验性命名空间（22 个子分组，92 个方法）

`/api/experimental/*` 下的所有端点在客户端统一挂载在 `client.experimental.*`，**不承诺跨 minor 版本兼容**。

### 重点模块：`experimental.automation`（定时与事件自动化）

自动化模块支持按一次性时间（`at`）、固定间隔（`every`）、Cron 表达式（`cron`）或 MCP 推送事件（`event`）触发提示词、Code Mode 脚本或 Shell 命令：

| 方法 | 核心入参 | 返回类型 | 说明 |
| --- | --- | --- | --- |
| `experimental.automation.create(input)` | `{ name, trigger, action, sessionID?, directory?, expires? }` | `AutomationInfo` | 创建自动化任务 |
| `experimental.automation.list(input?)` | `{ sessionID?, directory? }` | `AutomationInfo[]` | 列出已创建的自动化任务 |
| `experimental.automation.get(input)` | `{ automationID }` | `AutomationInfo` | 获取单条自动化详情与最近运行状态 |
| `experimental.automation.pause(input)` | `{ automationID }` | `AutomationInfo` | 暂停调度 |
| `experimental.automation.resume(input)` | `{ automationID }` | `AutomationInfo` | 恢复调度 |
| `experimental.automation.run(input)` | `{ automationID }` | `AutomationInfo` | 立即手动触发执行一次 |
| `experimental.automation.delete(input)` | `{ automationID }` | `void` | 删除自动化任务 |

```typescript
// 创建工作日早上 9 点运行的定时巡检自动化
const job = await client.experimental.automation.create({
  name: "每日依赖安全巡检",
  directory: "/path/to/my-project",
  trigger: { type: "cron", cron: "0 9 * * 1-5", tz: "Asia/Shanghai" },
  action: {
    type: "shell",
    command: "npm audit --audit-level=high",
  },
})
console.log("下次执行时间:", job.nextDueAt ? new Date(job.nextDueAt).toISOString() : "待定")
```

### 其余 21 个实验性子分组速查表

| 子分组 | 方法数 | 完整方法列表 | 用途说明 |
| --- | --- | --- | --- |
| `experimental.session` | 11 | `stats`、`import`、`export`、`skill`、`wait`、`contextUsage`、`contextRaw`、`instructions.entry.{list,put,remove}`、`log` | 等待空闲、会话导入导出、用量统计、上下文占用分解、动态指令注入与持久化 SSE 日志回放 |
| `experimental.generate` | 5 | `text`、`image`、`video.create`、`video.get`、`decisions` | 无状态文本/图像/异步视频/概率决策生成（详例见 [5.10c](./10c-sdk-v2)） |
| `experimental.voice` | 2 | `models`、`session` | 查询实时语音模型并建立 WebRTC / WebSocket 语音会话 |
| `experimental.mcp` | 7 | `add`、`remove`、`connect`、`disconnect`、`app.resource`、`app.call`、`client.token` | 运行时动态管理 MCP 服务器与 MCP App |
| `experimental.file` | 3 | `write`、`watch`、`unwatch` | 写入二进制文件与目录变更监听 |
| `experimental.skill` | 1 | `file` | 按路径读取 Skill 目录下的二进制附件（`Uint8Array`） |
| `experimental.persistentPty` | 10 | `read`、`list`、`create`、`shutdown`、`handoff`、`get`、`update`、`snapshot`、`remove`、`connectToken` | 跨服务重启存活的持久化会话终端 |
| `experimental.artifacts` | 7 | `providers`、`list`、`create`、`get`、`update`、`delete`、`view` | 发布、管理与预览交互式静态/HTML 产物 |
| `experimental.blob` | 6 | `list`、`create`、`get`、`content`、`update`、`remove` | 会话关联媒体与二进制大对象（Blob）存储 |
| `experimental.media` | 1 | `get` | 按 64 位十六进制哈希读取媒体引用（`media:<hash>`）字节 |
| `experimental.secret` | 3 | `list`、`set`、`remove` | 全局或项目级加密环境变量（Env Secrets）管理 |
| `experimental.job` | 2 | `list`、`cancel` | 查询或取消后台异步作业（`shell`/`subagent`/`image`/`video`/`codemode`） |
| `experimental.machine` | 7 | `list`、`add`、`remove`、`update`、`file.ticket`、`file.read`、`file.list` | 远程 Worker 机器配对、升级与远程文件读取 |
| `experimental.push` | 9 | `get`、`device.{register,remove,update}`、`device.session.{set,remove}`、`session.{set,remove}`、`settings.set` | iOS / Android 推送设备注册与会话通知静音策略 |
| `experimental.space` | 5 | `write`、`sync`、`subscribe`、`unsubscribe`、`reset` | 跨客户端同步的键值协作空间（Space） |
| `experimental.browser` | 1 | `tunnel` | 查询内置浏览器隧道可用状态 |
| `experimental.integration` | 1 | `wellknown.add` | 动态注册企业 well-known 远程配置来源 |
| `experimental.migration` | 1 | `v1.status` | 查询 v1 → v2 本地数据迁移进度 |
| `experimental.usage` | 1 | `limits` | 查询模型/订阅套餐额度使用率与重置时间 |
| `experimental.flag` | 1 | `get` | 查询当前工作目录生效的特性开关（Feature Flags） |
| `experimental.config` | 1 | `update` | 动态更新受支持的全局配置项 |

---

## 辅助工具与子路径导出

除默认 Promise 入口 `@opencode/client` 外，`packages/client/package.json` 还提供以下实用导出：

- **`@opencode/client/service`**：导出 `discover`、`ensure`、`stop`、`headers`、`fallback` 与 `Service` 命名空间，零 Effect 依赖管理本机 `opencode serve --service`。
- **`withMediaRefs(client)` / `mediaHashFromUri(uri)`**（根入口导出）：当服务端开启 `experimental.media_blob` 时，包装后的 `message.list`、`session.message.get` 与 `session.inbox.list` 会自动附带 `X-OpenCode-Capabilities: experimental-media-uri` 请求头，返回轻量的 `media:<hash>` 引用，再按需用 `client.experimental.media.get({ hash })` 拉取图片/音视频原始字节。
- **`@opencode/client/effect`**：Effect 原生网络客户端，直接重导出 `@opencode/schema` 规范数据类型（`Session.ID`、`Location.Ref`、`Prompt` 等），适合 Effect 工程与浏览器打包。
- **`@opencode/client/solid`** / **`@opencode/client/mcp`**：SolidJS 响应式状态绑定与 MCP 客户端辅助能力。

---

## 事件类型完整清单

`v2.5.1` 的 `OpenCodeEvent`（即 `V2Event` 联合类型）共包含 **107 种事件成员**（含始终透传的 `server.connected`、通配插件事件 `rpc.*`、3 种 Space 同步事件以及 102 种领域具名事件）。每条事件对象结构统一为 `{ id, created, type, location?, durable?, data }`。

### 1. 服务器与连接事件（2 种）

| 事件 `type` | 说明 | 关键 `data` 字段 |
| --- | --- | --- |
| `server.connected` | SSE 连接建立后的首帧（不受 `types` 过滤影响） | `stream?` |
| `rpc.<pluginID>.<event>` | 插件通过自定义 RPC 发布的实时事件 | 插件定义的 payload |

### 2. 会话生命周期与元信息事件（15 种）

| 事件 `type` | 说明 | 关键 `data` 字段 |
| --- | --- | --- |
| `session.created` | 会话已创建 | `sessionID`、`projectID`、`location`、`parentID?` |
| `session.deleted` | 会话已删除 | `sessionID` |
| `session.forked` | 会话已分叉 | `sessionID`、`parentID`、`boundary` |
| `session.renamed` | 会话标题已修改 | `sessionID`、`title` |
| `session.moved` | 会话工作目录已切换 | `sessionID`、`location`、`projectID`、`subpath?` |
| `session.agent.selected` | 会话切换了 Agent | `sessionID`、`agent`、`previous?` |
| `session.model.selected` | 会话切换了模型 | `sessionID`、`model`、`previous?` |
| `session.metadata.updated` | 会话自定义元数据更新 | `sessionID`、`metadata` |
| `session.permissions` | 会话级权限规则更新 | `sessionID`、`permissions` |
| `session.viewed` | 会话已读状态更新 | `sessionID`、`idle` |
| `session.archived` / `session.unarchived` | 会话归档或取消归档 | `sessionID` |
| `session.usage.updated` | 会话累计费用与 Token 变更 | `sessionID`、`cost`、`tokens` |
| `session.status` / `session.idle` | 会话状态变更或进入空闲 | `sessionID`（`session.status` 另含 `status`） |

### 3. 收件箱、执行控制、步骤与压缩/回滚事件（26 种）

| 事件 `type` | 说明 | 关键 `data` 字段 |
| --- | --- | --- |
| `session.inbox.enqueued` / `delivered` / `cancelled` / `delivery.changed` | 收件箱消息入队、投递、取消或改优先级 | `sessionID`、`inboxID`（及 `item` / `delivery`） |
| `session.execution.started` / `succeeded` | 会话执行启动或成功完成 | `sessionID` |
| `session.execution.failed` | 会话执行失败 | `sessionID`、`error: SessionStructuredError` |
| `session.execution.interrupted` | 会话执行被中断 | `sessionID`、`reason`（`user`/`shutdown`/`superseded`/`inactivity`） |
| `session.step.started` / `first-token` / `streamed` / `ended` / `failed` | 单轮模型推理步的起止、首字延迟与失败 | `sessionID`、`assistantMessageID`（及 `finish`/`error`） |
| `session.retry.scheduled` | 模型请求触发自动退避重试 | `sessionID`、`assistantMessageID`、`attempt`、`at`、`error` |
| `session.compaction.started` / `delta` / `ended` / `failed` | 上下文压缩开始、摘要增量、完成或失败 | `sessionID`、`reason: "auto" \| "manual"`（及 `text`/`error`） |
| `session.revert.staged` / `cleared` / `committed` | 三段式回滚暂存、清除或提交 | `sessionID`（及 `revert` / `to`） |
| `session.instructions.updated` | 动态指令条目变更 | `sessionID`、`delta` |
| `session.synthetic` / `session.skill.activated` | 合成消息注入或 Skill 激活 | `sessionID`（及 `text`/`id`/`name`） |
| `session.shell.started` / `session.shell.ended` | 会话内单条 Shell 命令开始或结束 | `sessionID`、`shell`（结束含 `output`） |

### 4. 文本、推理与工具调用流式事件（14 种）

| 事件 `type` | 说明 | 关键 `data` 字段 |
| --- | --- | --- |
| `session.text.started` / `delta` / `ended` | 助手文本输出起止与流式增量 | `sessionID`、`assistantMessageID`、`ordinal`、`delta`/`text` |
| `session.reasoning.started` / `delta` / `ended` | 推理思考过程起止与流式增量 | `sessionID`、`assistantMessageID`、`ordinal`、`delta`/`text` |
| `session.tool.input.started` / `delta` / `ended` | 工具入参流式生成起止与增量 | `sessionID`、`assistantMessageID`、`id`、`name`/`delta`/`text` |
| `session.tool.called` | 工具调用已发出 | `sessionID`、`assistantMessageID`、`id`、`input`、`executed` |
| `session.tool.durable` / `session.tool.progress` | 工具持久化中间状态或实时进度 | `sessionID`、`assistantMessageID`、`id`、`data`/`metadata` |
| `session.tool.success` / `session.tool.failed` | 工具执行成功或失败 | `sessionID`、`assistantMessageID`、`id`、`content`/`error` |

### 5. 权限、表单、终端与后台作业事件（16 种）

| 事件 `type` | 说明 | 关键 `data` 字段 |
| --- | --- | --- |
| `permission.asked` / `permission.replied` | 权限待审批或已响应 | `id`/`requestID`、`sessionID`、`action`、`resources` / `reply` |
| `form.created` / `form.replied` / `form.cancelled` | 交互表单创建、提交或取消 | `form` / `id`、`sessionID`、`answer` |
| `pty.created` / `updated` / `exited` / `deleted` | 临时 PTY 伪终端生命周期 | `info: Pty` / `id`、`exitCode` |
| `persistent-pty.added` / `updated` / `removed` | 持久化终端新增、更新或移除 | `sessionID`、`terminal` / `ptyID` |
| `shell.created` / `shell.exited` / `shell.deleted` | 非交互 Shell 进程生命周期 | `info: ShellInfo` / `id`、`exit`、`status` |
| `experimental.job.updated` | 后台异步作业状态更新 | `info: JobInfo` |

### 6. 目录、配置、文件系统、VCS、Worktree、MCP、TUI 与系统事件（34 种）

| 分类 | 事件 `type` 列表 | 说明 |
| --- | --- | --- |
| 凭据与目录刷新（12 种） | `location.shutdown`、`models-dev.refreshed`、`credential.updated`、`credential.switched`、`integration.updated`、`provider.updated`、`model.updated`、`agent.updated`、`plugin.updated`、`command.updated`、`config.updated`、`skill.updated` | 目录卸载或配置/模型/插件/凭据目录发生刷新 |
| 项目、文件与版本控制（6 种） | `project.updated`、`filesystem.changed`、`reference.updated`、`vcs.branch.updated`、`worktree.updated`、`worktree.resolved` | 项目信息、文件变更、分支切换与 Worktree 状态更新 |
| MCP 与搜索/扩展（6 种） | `mcp.status.changed`、`mcp.resources.changed`、`experimental.mcp.event`、`websearch.updated`、`artifact.updated`、`experimental.push.updated` | MCP 断连与推送事件、产物与推送设置变更（`env_secret.updated` 已于 `v2.6.7` 随 `env_secrets` 移除） |
| 协作空间同步（3 种） | `experimental.space.resync`、`experimental.space.updated`、`experimental.space.deleted` | Space 键值同步事件（通过 `experimental.space.subscribe` 订阅） |
| TUI 与安装更新（6 种） | `tui.prompt.append`、`tui.command.execute`、`tui.toast.show`、`tui.session.select`、`installation.updated`、`installation.update-available` | 客户端界面联动事件与版本升级提示 |

---

## 核心 TypeScript 类型定义速查

以下类型均直接导出自 `@opencode/client`（与 `packages/client/src/promise/generated/types.ts` 保持一致）：

### 会话、消息与工具状态

```typescript
export type SessionInfo = {
  id: string
  parentID?: string
  fork?: { sessionID: string; boundary: { type: "before" | "through"; messageID: string } }
  projectID: string
  agent?: string
  model?: { id: string; providerID: string; variant?: string }
  cost: number
  tokens: {
    input: number
    output: number
    reasoning: number
    cache: { read: number; write: number }
  }
  outcome?: "succeeded" | "failed" | "interrupted"
  time: { created: number; updated: number; busy?: number; idle?: number; viewed?: number; archived?: number }
  title?: string
  subpath?: string
  metadata?: Record<string, JsonValue>
  permissions?: Array<{ action: string; resource: string; effect: "allow" | "deny" | "ask" }>
  revert?: { messageID: string; partID?: string; snapshot?: string; files?: FileDiffInfo[] }
  location: { directory: string }
}

export type SessionMessageAssistant = {
  id: string
  type: "assistant"
  agent: string
  model: { id: string; providerID: string; variant?: string }
  content: Array<
    | { type: "text"; text: string }
    | { type: "reasoning"; text: string }
    | SessionMessageAssistantTool
  >
  time: { created: number; firstToken?: number; streamed?: number; completed?: number }
  finish?: "stop" | "length" | "tool-calls" | "content-filter" | "error" | "unknown"
  cost?: number
  tokens?: TokenUsageInfo
  error?: SessionStructuredError
}

export type SessionMessageAssistantTool = {
  type: "tool"
  id: string
  name: string
  executed?: boolean
  state:
    | { status: "streaming"; input: string }
    | { status: "running"; input: Record<string, JsonValue>; metadata: Record<string, JsonValue>; data?: JsonValue }
    | { status: "completed"; input: Record<string, JsonValue>; content: [ToolContent, ...ToolContent[]]; metadata?: Record<string, JsonValue> }
    | { status: "error"; input: Record<string, JsonValue>; error: SessionStructuredError; content?: [ToolContent, ...ToolContent[]] }
  time: { created: number; ran?: number; completed?: number }
}

export type SessionStructuredError = {
  type: string
  message: string
  status?: number
  response?: { body: string }
  retryAfterMs?: number
}
```

### 权限、Agent、MCP、自动化与文件差异

```typescript
export type PermissionRequest = {
  id: string
  sessionID: string
  action: string // 如 "read" | "edit" | "shell" | "webfetch" 等
  resources: string[]
  save?: string[]
  metadata?: Record<string, JsonValue>
  source?: { type: "tool"; messageID: string; id: string }
  message?: string
}

export type AgentInfo = {
  id: string
  name: string
  model?: { id: string; providerID: string; variant?: string }
  description?: string
  mode: "subagent" | "primary" | "all"
  hidden: boolean
  color?: string
  steps?: number
  permissions: Array<{ action: string; resource: string; effect: "allow" | "deny" | "ask" }>
}

export type McpServer = {
  name: string
  status:
    | { status: "connected" }
    | { status: "pending" }
    | { status: "disabled" }
    | { status: "failed"; error: string }
    | { status: "needs_auth"; error: string }
  title?: string
  integrationID?: string
}

export type FileDiffInfo = {
  file: string
  patch: string
  additions: number
  deletions: number
  status: "added" | "deleted" | "modified"
  more?: true
}
```

### 客户端错误与 46 种服务端业务错误守卫

`@opencode/client` 统一导出 `ClientError` 及 46 个 `isXxxError` 运行时守卫（常用如下）：

| 错误类别 | 类型 / 守卫 | 常见 HTTP 状态码 |
| --- | --- | --- |
| 传输与协议错误 | `error instanceof ClientError`（查看 `error.reason`） | 断网、非声明状态码、非预期 Content-Type、SSE 超 16 MiB |
| 鉴权与访问控制 | `isUnauthorizedError`、`isForbiddenError`、`isServiceUnavailableError` | 401、403、503 |
| 请求参数与游标 | `isInvalidRequestError`、`isInvalidCursorError`、`isConflictError` | 400、409 |
| 会话与消息 | `isSessionNotFoundError`、`isSessionBusyError`、`isMessageNotFoundError` | 404、409 |
| 能力与工作区 | `isLocationNotFoundError`、`isAgentNotFoundError`、`isModelNotFoundError`、`isUnsupportedModelError`、`isProviderRequestError`、`isPermissionNotFoundError`、`isMcpServerNotFoundError`、`isSkillNotFoundError`、`isFileNotFoundError`、`isWorktreeError` | 400、404、502 |
| 表单、自动化与 RPC | `isFormNotFoundError`、`isFormInvalidAnswerError`、`isFormAlreadySettledError`、`isAutomationNotFoundError`、`isRpcError`、`isRpcInternalError` | 400、404、409、500 |

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| 调用 `client.lsp`、`client.formatter` 或 `client.tui` 报 `undefined` | 这些旧版 v1 模块已在 v2 移除 | 对照本文顶部模块总览表，使用对应的 v2 模块或事件流 |
| 给 `session.create()` 的返回值再取 `.data.id` 拿到 `undefined` | 单资源端点已经自动解包，直接返回 `SessionInfo` | 直接访问 `session.id`；只有分页列表和 Location 端点才保留 `.data` |
| `permission.reply()` 返回 400 参数校验错误 | 漏传 `sessionID` 或把字段写成旧版 `response` / `reply` | 传入 `{ sessionID, requestID, decision: "once" \| "always" \| "reject" }` |
| `client.event.subscribe()` 抛出队列超限异常 | 消费回调里有耗时同步/串行逻辑导致积压超过 `4096` 条 | 传入 `types` 只订阅关心的事件，并在回调内异步解耦重任务；单会话可靠回放用 `experimental.session.log` |
| 调用 `session.revert.stage()` 抛出 `SessionBusyError` | 会话正在执行中不允许回滚 | 先调 `session.interrupt({ sessionID })` 或等 `experimental.session.wait()` 结束后再回滚 |
| 用了顶层 `client.generate.*` 或 `client.session.wait()` 收到废弃警告 | 这些仅为兼容旧路径保留的 `@deprecated` 别名 | 改为 `client.experimental.generate.*` 和 `client.experimental.session.wait()` |

---

## 本课小结

你掌握了：

1. **完整模块版图**：`@opencode/client` 的 28 个顶层模块、207 个方法与四类返回值解包规则
2. **核心域用法**：`session`（34 方法 + 三段式回滚）、`message` 游标分页、`permission`（`decision` 审批与白名单）、`model`/`provider`、`mcp`、`skill`、`worktree`、`vcs`、`shell`/`pty`、`rpc` 与 `experimental.automation`
3. **实时事件与类型系统**：共享 SSE 连接上的 107 种 `V2Event` 事件、核心数据结构以及 `ClientError` + 46 种业务错误守卫

---

## 下一课预告

> 熟悉了 `@opencode/client` 的全部 API 之后，下一课我们进入 **[5.10c SDK V2：OpenCode v2 编程生态全解](./10c-sdk-v2)**。
>
> 你会学到：
> - `@opencode/sdk`、`@opencode/client` 与 `@opencode/ai` 三大公开包的进阶配合
> - `@opencode/sdk` 按会话隔离插件（`instances`）与 Cloudflare Durable Object（`@opencode/sdk/workerd`）部署
> - `@opencode/ai` 根入口直调多厂商模型，以及实验性图像生成与概率决策生成 API

---

## 相关资源

- [5.10a SDK 基础](./10a-sdk-basics) - 零基础安装、连接、流式监听与 v1 迁移指南
- [5.10c SDK V2](./10c-sdk-v2) - 进程内插件隔离、Workerd 与 `@opencode/ai` 深度指南
- [5.9b HTTP API 参考](./09b-remote-api) - 底层 `/api/*` HTTP 契约、`/openapi.json` 与 `opencode api`
- [5.25 Git Worktree 工作流](./25-git-worktree) - 搭配 `worktree` API 实现多分支并行开发

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`（commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`）

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| `@opencode/client` 公开导出与子路径配置 | [`packages/client/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/package.json#L12-L28) | 12-28 |
| Promise 根导出、`OpenCodeClient` 与 `OpenCodeEvent` | [`packages/client/src/promise/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/index.ts#L1-L29) | 1-29 |
| `OpenCode.make()` 组合共享事件与强类型 RPC | [`packages/client/src/promise/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/client.ts#L1-L18) | 1-18 |
| 模块级 API 类型别名（`SessionApi`/`McpApi`/`WorktreeApi` 等） | [`packages/client/src/promise/api.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/api.ts#L1-L28) | 1-28 |
| 28 个顶层模块与 207 个端点方法完整生成实现 | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client.ts#L553-L3311) | 553-3311 |
| 26 个已标记 `@deprecated` 的兼容别名清单 | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client.ts#L3312-L3409) | 3312-3409；[`protocol/src/client.ts:80-107`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/client.ts#L80-L107) |
| `experimental.automation.*`（7 个自动化端点） | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client.ts#L1780-L1867) | 1780-1867 |
| `permission.*`（审批 `decision` 与持久化白名单） | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client.ts#L2712-L2818) | 2712-2818 |
| `worktree.*` 与 `vcs.*` 实现 | [`packages/client/src/promise/generated/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client.ts#L3082-L3219) | 3082-3219 |
| 强类型插件 RPC 代理与事件监听（`makeRpc`） | [`packages/client/src/promise/rpc.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/rpc.ts#L45-L125) | 45-125 |
| 媒体引用能力包装（`withMediaRefs`、`mediaHashFromUri`） | [`packages/client/src/promise/media.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/media.ts#L1-L57) | 1-57 |
| 共享 SSE 事件连接管理（`SharedEvents`） | [`packages/client/src/shared-events.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/shared-events.ts#L1-L164) | 1-164 |
| 107 种 `V2Event` 联合类型与 `EventSubscribeInput` | [`packages/client/src/promise/generated/types.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/types.ts#L3442-L3550) | 3442-3550；[`L5049-L5159`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/types.ts#L5049-L5159) |
| 46 种业务错误定义与 `isXxxError` 运行时守卫 | [`packages/client/src/promise/generated/types.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/types.ts#L3553-L3903) | 3553-3903 |
| `ClientError` 与 5 种错误原因 | [`packages/client/src/promise/generated/client-error.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/generated/client-error.ts#L1-L17) | 1-17 |
| `@opencode/client/service` 后台服务生命周期管理 | [`packages/client/src/promise/service.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/client/src/promise/service.ts#L18-L108) | 18-108 |
| 协议层分组映射与实验命名空间规则 | [`packages/protocol/src/client.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/protocol/src/client.ts#L36-L127) | 36-127 |

**关键常量与类型**：
- `maxSseEventBytes = 16 * 1024 * 1024`：SSE 单帧解码缓冲上限
- `capacity = 4_096`：`SharedEvents` 单订阅者待消费队列上限
- `OpenCodeClient` / `OpenCodeEvent`：客户端实例与全量事件联合类型
- `withMediaRefs()`：启用 `X-OpenCode-Capabilities: experimental-media-uri` 按需拉取媒体

</details>
