---
title: "C1 文件整理"
subtitle: "批量重命名、分类归档与内容检索"
course: "OpenCode 中文实战课"
stage: "第四阶段"
lesson: "C1"
duration: "15 分钟"
practice: "20 分钟"
level: "新手"
description: "用 OpenCode v2.5.1 批量重命名文件、分类归档、检索文本并直读 PDF 发票与截图，学会先用 Shift+Tab 切 Plan 预览、配置 permissions 防误删，再结合桌面端拖拽与 /automation 定期自动整理。"
tags:
  - "文件"
  - "整理"
  - "批量处理"
  - "办公效率"
prerequisite:
  - "2.1 界面与基础操作"
---

# C1 文件整理

> 💡 **一句话总结**：把杂乱的下载文件夹交给 OpenCode，先预览清单再批量重命名、分类归档和秒查内容，还能设为定时自动整理。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/4-scenarios/office-files-notes.mini.webp"
     alt="C1 文件整理学霸笔记"
     data-zoom-src="/images/4-scenarios/office-files-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 摸清乱七八糟的文件夹家底，再按规则批量重命名和分类归档
- 秒查包含某个关键词的文档，甚至直接让 AI 看懂 PDF 发票和图片截图里的内容
- 养成「先按 `Shift+Tab` 切 `plan` 模式预览，确认清单再动手」的安全习惯
- 用 `permissions` 规则数组锁住目录边界，防误删、防越权、防泄密
- 在桌面端直接拖拽文件整理，并用 `/automation` 把周期性清理交给 AI 值守

---

## 你现在的困境

- 「下载」文件夹里堆满 `微信图片_2026...`、`合同最终版_v3_确认.pdf`、`新建文件夹(2)`，想找一份资料全靠翻
- 一百张活动照片和报销发票想统一改名，手动一个个按 F2 改到手酸
- 记得电脑里存过一份包含「差旅报销」的文件，却彻底忘了叫什么名字、藏在哪个子目录

---

## 什么时候用这一招

- 当你需要：整理下载目录、项目素材库、电子发票或客户资料包
- 而且不想：手工一个个改名拖文件夹，或者去背复杂的命令行脚本

---

## 🎒 开始前的准备

> 确保你已经完成以下事项：

- [ ] 完成了 [2.1 界面与基础操作](../2-daily/01-interface)
- [ ] 准备一个待整理的文件夹（强烈建议新手先复制一个测试文件夹练手）
- [ ] （可选）安装了图形界面的 [2.7 桌面端 Desktop App](../2-daily/07-desktop-app)，不懂命令行也能拖拽操作

---

## 核心思路

### 安全整理三步法

不管文件夹有多乱，记住这条铁律就不会翻车：

```text
1. Plan 模式摸底出清单（Shift+Tab） → 2. 人工核对规则 → 3. Build 模式批量执行
```

你不用记任何参数，只管用大白话说需求。在 OpenCode `v2.5.1` 里，AI 背后会自动调用这 4 个内置工具帮你干活：

| 工具 | 干什么 | 你需要知道的边界 |
| --- | --- | --- |
| `read` | 读取文件内容与**列出目录** | `v2.5.1` 已移除旧版 `list` 工具，改由 `read` 原生列出目录并支持分页（单页最多 2000 项）；读文本单次上限 2000 行 / 50 KiB（行号从 1 开始）；还能直接看懂 20 MiB 以内的 PNG/JPG/GIF/WebP 图片和 PDF 文件 |
| `glob` | 按文件名模式找文件（如 `**/*.pdf`） | 底层用 ripgrep，默认最多返回 100 条（可调大 `limit`），默认跳过以 `.` 开头的隐藏文件 |
| `grep` | 按关键词或正则搜文件内容 | 同样基于 ripgrep，可用 `include` 限定后缀，默认最多返回 100 条匹配 |
| `shell` | 执行批量改名、移动、归档命令 | 原 v1 的 `bash` 工具；支持用 `workdir` 指定工作目录，默认超时 2 分钟（超时后自动转入后台，跑完再通知你），输出预览上限 2000 行 / 50 KiB，完整日志会自动落盘保存 |

::: tip 💡 两种顺手的上手方式
- **终端（TUI）**：直接敲 `opencode ~/Downloads` 就能打开目标文件夹；输入框行首打 `!` 可以切到 Shell 模式直接跑一条临时命令，打 `@` 可以快速把某个文件带进对话。
- **桌面端（Desktop）**：不想敲路径，直接在 [OpenCode Desktop](../2-daily/07-desktop-app) 里打开文件夹，甚至可以把桌面上零散的发票 PDF、截图或文档**直接拖拽进输入框**。图片和 PDF 会直接内联识别，普通文本与数据文件会自动以本地路径附件交给 AI 工具处理。
:::

### 常见整理需求一览

| 需求 | 典型例子 |
| --- | --- |
| 批量重命名 | 照片按拍摄/修改日期改名、发票按「日期_公司_金额」命名 |
| 分类归档 | 按图片、文档、电子发票、表格、压缩包自动分文件夹 |
| 内容检索 | 找出所有提到某客户或报销单号的文档与 PDF |
| 去重清理 | 找出名字带 `(1)` 或内容完全一致的重复文件（务必先列清单再删） |

---

## 跟我做

### 第 1 步：摸清文件夹现状（先看清，别动手）

<AdInArticle />

**为什么**  
不知道里面有哪些奇葩文件名、嵌套了几层子目录，直接让 AI 改很容易漏文件或撞名。

在终端里进入要整理的目录并启动 OpenCode（或者在 Desktop 桌面端直接打开该目录）：

```bash
cd ~/Downloads/测试整理  # 换成你要整理的文件夹
opencode
```

也可以直接一步指定目录启动：

```bash
opencode ~/Downloads/测试整理
```

::: info 🤔 动手前先按 `Shift+Tab` 切到 `plan` 模式
在 OpenCode `v2.5.1` 里，切换主 Agent（`build` ↔ `plan`）的默认快捷键是 **`Shift+Tab`**（注意不是旧版的 `Tab`）。

切到 `plan` 模式后，AI 会被系统级护栏拦住，**禁止修改或覆写你当前文件夹里的任何文件**（仅允许往 `~/.opencode/plan/` 写计划文档），你可以放心让它盘点目录、出整理方案。
:::

确认底部或输入框状态显示为 **Plan** 后，直接发给它：

```text
帮我盘点当前目录和子目录的文件情况：
1. 列出主要的文件类型分布（图片、PDF、办公文档、表格、压缩包等）
2. 指出命名混乱或疑似重复的文件
3. 给出一套按「日期 + 类型」整理的建议方案，先不要改动任何文件
```

AI 会自动用 `read` 列出目录、用 `glob` 归类不同后缀的文件。

**你应该看到**：AI 输出一份清晰的「文件夹体检报告」和分步整理方案，文件夹里的原文件没有任何变化。

::: tip 💡 如果文件夹里有上百个 PDF 或图片
`glob` 默认最多返回 100 条路径。如果你发现提示结果被截断了，直接告诉 AI「分目录查，或者把范围缩小到 `发票/` 子目录」，它就会按目录逐批盘点，不会漏掉后面的文件。
:::

---

### 第 2 步：批量重命名（先核对对照表，再执行）

**为什么**  
统一命名后，按文件名排序就能一眼找到目标，不用挨个双击打开看。

#### 2.1 先在 `plan` 模式生成「改名对照表」

```text
把这个目录下所有图片（jpg、png、webp）按下面规则整理命名：
- 格式：照片_YYYYMMDD_序号.扩展名
- 日期取文件修改日期
- 序号从 001 开始按三位补零
- 如果目标文件名已存在，末尾自动加 _2 避免覆盖

要求：先只输出「旧文件名 → 新文件名」对照表，等我核对完再执行。
```

**你应该看到**：AI 列出完整的旧名与新名对照表。扫一眼日期格式、序号和后缀都没问题，再进入下一步。

#### 2.2 切回 `build` 模式执行

按一下 **`Shift+Tab`** 切回 **`build`** 模式，告诉 AI：

```text
对照表没问题，按刚才的规则执行批量重命名。
请用 shell 在当前目录运行脚本，并把改名映射记录保存到 rename_log.txt，方便出错时回滚。
```

AI 会调用 `shell` 工具（自动设置好 `workdir` 到当前目录，不需要到处 `cd`）完成批量改名。

::: warning ⚠️ 安全护栏：用 `permissions` 锁住风险操作
如果你平时经常用 OpenCode 整理重要资料，推荐在项目或全局 `opencode.json` 中加上 `permissions` 安全规则。

OpenCode `v2.5.1` 使用顶层复数 **`permissions`** 有序规则数组（替代旧版 `"permission": { ... }`），规则按**从上到下、后匹配覆盖先匹配**生效：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    // 写入或修改文件前先弹窗询问
    { "action": "edit", "resource": "*", "effect": "ask" },
    // 执行批量改名、移动等 shell 命令前先确认
    { "action": "shell", "resource": "*", "effect": "ask" },
    // 禁止直接运行 rm 删除命令，避免误删不可恢复
    { "action": "shell", "resource": "rm *", "effect": "deny" },
    // 访问当前整理目录以外的文件夹必须先审批
    { "action": "external_directory", "resource": "*", "effect": "ask" }
  ]
}
```

这里有两条 `v2.5.1` 安全细节值得留意：
1. **跨目录审批（`external_directory`）**：在 `v2.5.1` 里，内置默认规则起点是 `* -> allow`，不会自动拦截项目外目录。加上上面最后一条 `{ "action": "external_directory", "resource": "*", "effect": "ask" }` 后，只要 AI 想读写或切换去当前文件夹以外的路径，系统就会立刻弹窗让你把关。
2. **`.env` 密钥文件默认保护**：哪怕你一行配置都不写，`v2.5.1` 默认也会对读取 `*.env` 和 `*.env.*` 弹出 `ask` 确认（仅放行 `*.env.example`），防止文件夹里混入的账号密码文件被顺手读走。

想了解完整权限写法和「始终允许」规则，可以看 [5.5 权限管控](../5-advanced/05-permissions)。
:::

---

### 第 3 步：按规则分类归档

**为什么**  
把散落一地的文件归到固定子目录，以后找资料直接进对应目录。

先在 `plan` 模式预览，或直接明确要求「先展示方案再移动」：

```text
把当前目录下的零散文件按类型归类到子目录（先给我看分类清单，我确认后再移动）：
- 图片（jpg, jpeg, png, gif, webp）→ 01_图片/
- 电子发票与 PDF（pdf）→ 02_PDF文档/
- 办公文档（doc, docx, ppt, pptx, txt, md）→ 03_办公文档/
- 表格与数据（xls, xlsx, csv, json）→ 04_表格数据/
- 压缩包（zip, rar, 7z）→ 05_压缩包/
- 其他 → 99_待处理/

规则：
1. 不要移动刚才生成的 rename_log.txt
2. 目标目录已有同名文件时，在新文件名后加日期后缀，绝不直接覆盖
```

确认无误后回复「确认执行」。

**你应该看到**：根目录一下子清爽了，所有文件整齐归位到 6 个带编号的子目录中。

---

### 第 4 步：检索文件内容（文档、PDF、截图都能找）

**为什么**  
忘了文件名不要紧，只要记得里面大概写了什么，AI 几秒就能翻出来。

#### 场景 A：搜纯文本、Markdown 或 CSV 里的关键词

```text
在当前目录和所有子目录里，搜索包含「差旅报销」的所有 txt、md 和 csv 文件，列出文件路径和对应行内容。
```

AI 会调用 `grep` 工具按关键词精准定位，直接给出文件路径和行号。

#### 场景 B：从一堆 PDF 发票或截图里找特定一张

在 OpenCode `v2.5.1` 里，`read` 工具原生支持读取 **20 MiB 以内的 PDF 和常见图片**，不用自己装 OCR 软件：

```text
帮我查看 02_PDF文档/ 里的 PDF 发票，找出 3 月份开票、金额超过 500 元的那几张，整理成一张表格（文件名、开票日期、销售方、金额）。
```

如果你用的是 **Desktop 桌面端**，甚至不用记路径，直接把几张发票 PDF 或微信截图从文件管理器**拖进对话框**，让 AI 识别后按「日期_销售方_金额」帮你重命名归档。更多图文与 PDF 用法见 [2.1d 多模态对话与交互式发布](../2-daily/01d-images)。

---

### 第 5 步：整理完做一次收尾复查

**为什么**  
留一份整理摘要，下个月回看时一眼知道文件搬去了哪里。

```text
总结一下刚才的整理结果：
1. 重命名了多少个文件
2. 移动归档了多少个文件，各子目录现在有多少个文件
3. 有没有未处理或需要我人工确认的异常文件
把这份摘要保存为 整理记录.md
```

---

## 进阶：让整理自己跑起来

### 1) 用 `/automation` 定期整理下载文件夹

如果每个周五下午你的「下载」文件夹都会重新变乱，不用每次自己想起来再敲一遍提示词。OpenCode `v2.5.1` 内置了 `/automation` 定时自动化，一句大白话就能建好周期巡检任务：

```text
/automation 每周五下午 5 点，扫描当前目录近 7 天新增的文件，按图片、PDF、文档、表格生成一份整理建议清单并提醒我，不要直接删除任何文件，时区 Asia/Shanghai
```

你可以随时输入 `/automation`（不带参数）查看所有定时任务状态，或在 Desktop 桌面端的「自动化」面板里一键暂停、恢复、手动立即试跑。完整玩法见 [3.5 自动化任务](../3-workflow/05-automations) 和 [C4 自动化脚本](./office-automation)。

### 2) 为什么有些文件 `glob`/`grep` 搜不到？

`glob` 和 `grep` 底层都使用 ripgrep，有两条默认习惯新手最容易踩坑：

1. **遵守 `.gitignore` 且跳过 `.git/`**：如果你在一个带 `.gitignore` 的项目目录里整理，被忽略的目录默认不会被 `glob`/`grep` 扫到。
2. **`glob` 默认跳过隐藏文件**：以 `.` 开头的文件或目录（如 `.env`、`.DS_Store`）默认不出现在 `glob` 结果中（需明确让 AI 包含隐藏文件，或用 `read` 直接列目录）。

如果确实需要让搜索工具扫描某个被 `.gitignore` 屏蔽的目录（比如 `exports/`），可以在当前目录新建一个 `.ignore` 文件显式放行：

```text
!exports/
!archive/
```

---

## 检查点 ✅

> 确认完成下面几项，再进入下一课：

- [ ] 学会先按 `Shift+Tab` 切 `plan` 模式盘点目录、出方案
- [ ] 完成了一次「先看清单、再切 `build` 执行」的批量重命名
- [ ] 完成了一次按规则分类归档，并保留了操作记录
- [ ] 用 `grep` 搜过文本内容，也知道 `read` 或 Desktop 拖拽能直接看 PDF 和图片
- [ ] 知道怎么用 `permissions` 规则数组限制 `shell`、`edit` 和 `external_directory`

---

## 踩坑提醒

| 现象 | 原因 | 怎么解决 |
| --- | --- | --- |
| 文件被误改或差点误删 | 直接在 `build` 模式一句「帮我清理」就让 AI 动手了 | 批量改名、移动、删除前先按 `Shift+Tab` 切 `plan` 看清单；在 `permissions` 里给 `shell` 设 `ask`、给 `rm *` 设 `deny` |
| 改出来的名字格式乱七八糟 | 提示词没写清日期来源、位数补零和重名策略 | 把「格式、日期来源、序号位数、重名不覆盖」四项写进提示词 |
| `glob` 或 `grep` 只显示一部分文件 | 两者默认返回上限为 100 条 | 让 AI 按子目录分批查，或缩小搜索路径与后缀范围 |
| 目录里有文件，但搜不到 | ripgrep 默认遵守 `.gitignore`，且 `glob` 默认不搜隐藏文件 | 改让 AI 用 `read` 列目录、明确要求包含隐藏文件，或用 `.ignore` 显式放行目录 |
| `shell` 跑着跑着没反应了 | 处理超大目录超过默认 2 分钟超时 | 不用重跑，`v2.5.1` 的 `shell` 超时会自动转入后台并在完成后通知你；不要重复执行同一条改名脚本 |
| PDF 或高清扫描件提示读不了 | 单个媒体文件超过 `read` 的 20 MiB 上限 | 先把大 PDF 拆分或压缩后再读，或让 AI 用 `shell` 里的 PDF 工具按页提取文字 |

---

## 本课小结

你学会了：

1. 用「`Shift+Tab` 切 `plan` 预览 → 核对清单 → `build` 执行」三步法稳妥整理文件
2. 借助 `read`（目录分页 + PDF/图片直读）、`glob`、`grep`、`shell` 完成盘点、改名、归档与检索
3. 用 `v2.5.1` 的复数 `permissions` 规则数组管住 `edit`、`shell` 与 `external_directory` 边界
4. 用 Desktop 拖拽文件和 `/automation` 把重复的文件整理变成轻松日常

---

## 下一课预告

> 下一课我们学习 **[C2 数据处理](./office-data)**，用 OpenCode 分析 CSV、JSON 数据甚至 PDF 对账单，自动清洗并生成可直接汇报的报表。

---

## 相关课程

- [2.1c AI 的基础工具](../2-daily/01c-basic-tools) — 一次看懂 `read`、`shell`、`glob`、`grep` 的分工与边界
- [2.7 桌面端 Desktop App](../2-daily/07-desktop-app) — 图形化打开文件夹与拖拽附件实战
- [3.5 自动化任务](../3-workflow/05-automations) — 用 `/automation` 搭建定时巡检与提醒
- [5.5 权限管控](../5-advanced/05-permissions) — 深入了解 `permissions` 规则数组与安全护栏

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置（OpenCode v2.5.1）</strong></summary>

> 基准版本：OpenCode `v2.5.1`（精确 tag 核验）

| 功能 | 源码文件 | 行号 |
| --- | --- | --- |
| `read` 工具参数（文件/目录、1-based `offset`/`limit`） | [`packages/core/src/tool/plugin/read.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/read.ts#L18-L43) | 18-43 |
| `read` 限制（2000 行 / 50 KiB / 20 MiB 媒体）与目录分页 | [`packages/core/src/tool/read-filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/read-filesystem.ts#L12-L21) / [`L357-L373`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/read-filesystem.ts#L357-L373) | 12-21, 357-373 |
| `glob` 工具参数（`hidden` 默认 `false`、`limit`） | [`packages/core/src/tool/plugin/glob.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/glob.ts#L16-L29) | 16-29 |
| `grep` 工具参数（`pattern`、`include`、`literal`、`limit`） | [`packages/core/src/tool/plugin/grep.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/grep.ts#L17-L40) | 17-40 |
| 搜索默认上限 `DEFAULT_SEARCH_LIMIT = 100` | [`packages/core/src/filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/filesystem.ts#L68-L85) | 68-85 |
| ripgrep 过滤参数（`.gitignore`、隐藏文件与 `.git` 排除） | [`packages/core/src/ripgrep.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/ripgrep.ts#L212-L283) | 212-283 |
| `shell` 工具定义（`workdir`、默认 2 分钟超时与超时转后台） | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L79) | 33-79 |
| 工具输出截断阈值（2000 行 / 50 KiB、落盘保留 7 天） | [`packages/core/src/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool-output.ts#L13-L15) / [`shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/shell.ts#L877-L881) | 13-15, 877-881 |
| 顶层复数 `permissions` 配置与 `{ action, resource, effect }` 结构 | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L63-L65) / [`permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/permission.ts#L56-L67) | 63-65, 56-67 |
| 默认权限基线（`* -> allow`、`*.env` / `*.env.*` 默认 `ask`） | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L62) | 48-62 |
| `external_directory` 跨目录访问审批边界 | [`packages/core/src/file-access.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-access.ts#L54-L65) / [`L300-L336`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-access.ts#L300-L336) | 54-65, 300-336 |
| `plan` 模式只读保护与 `Shift+Tab` 切换快捷键 | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L22-L48) / [`keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L177-L179) | 22-48, 177-179 |
| CLI 指定目录启动与 TUI `!` Shell 模式 | [`packages/cli/src/commands/handlers/default.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/default.ts#L19-L36) / [`prompt/index.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/index.tsx#L1125-L1135) | 19-36, 1125-1135 |
| Desktop 桌面端拖拽附件与 `/automation` 定时命令 | [`packages/app/src/composer/attachments/attachments.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/composer/attachments/attachments.ts#L86-L96) / [`automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/automation.ts#L164-L180) | 86-96, 164-180 |

**关键常量**：
- `MAX_READ_LINES = 2_000` / `MAX_READ_BYTES = 50 * 1024` / `MAX_MEDIA_INGEST_BYTES = 20 * 1024 * 1024`：`read` 单次读取与媒体上限
- `DEFAULT_SEARCH_LIMIT = 100`：`glob` / `grep` 默认最大返回条数
- `DEFAULT_TIMEOUT_MS = 120_000`：`shell` 默认前台超时（2 分钟），超时自动转后台
- `"agent.cycle": "shift+tab"`：主 Agent（`build` ↔ `plan`）默认切换快捷键

</details>
