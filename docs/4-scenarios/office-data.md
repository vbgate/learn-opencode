---
title: "C2 数据处理"
subtitle: "CSV/JSON 分析、清洗与报表生成"
course: "OpenCode 中文实战课"
stage: "第四阶段"
lesson: "C2"
duration: "20 分钟"
practice: "25 分钟"
level: "新手"
description: "用 OpenCode v2 分析 CSV、JSON 数据以及 PDF 对账单与表格截图，自动完成统计、筛选、格式转换与报表生成，结合 Shift+Tab 切 Plan 核对口径、permissions 护栏、桌面端拖拽与 /automation 定时出报。"
tags:
  - "数据"
  - "CSV"
  - "JSON"
  - "报表"
  - "办公效率"
prerequisite:
  - "C1 文件整理"
---

# C2 数据处理

> 💡 **一句话总结**：不用死磕 VLOOKUP 和 Python 语法，用 OpenCode 直接读懂 CSV、JSON 甚至 PDF 对账单，精准算账、一键筛选并生成可读报表。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/4-scenarios/office-data-notes.mini.webp"
     alt="C2 数据处理学霸笔记"
     data-zoom-src="/images/4-scenarios/office-data-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 快速看懂陌生的 CSV / JSON 数据结构，排查空值、重复行和单位口径问题
- 让 AI 写脚本做全量统计和条件筛选，告别「语言模型心算出错」
- 直接把 PDF 财务对账单或系统数据截图交给 AI 提取明细
- 一键导出 Excel 友好格式、JSON 文件，以及可直接汇报的 Markdown / HTML 报表
- 借助桌面端拖拽与 `/automation` 把重复的周报、月报变成定时自动出炉

---

## 你现在的困境

- 导出一份几千行的销售明细或运营表，透视表和公式一写就报错
- 老板下午就要月度复盘报表，光核对口径和调排版就占掉半天
- 供应商发来的是 PDF 对账单或系统截图，还得肉眼对着敲进表格

---

## 什么时候用这一招

- 当你需要：快速清洗表格、统计指标、转换格式并输出分析报告
- 而且不想：现学复杂的 Excel 嵌套公式或从零手写 Python 脚本

---

## 🎒 开始前的准备

> 确保你已经完成以下事项：

- [ ] 完成了 [C1 文件整理](./office-files)
- [ ] 准备一个 CSV 或 JSON 数据文件（比如导出的订单表 `sales.csv`）
- [ ] （可选）浏览 [2.1c AI 的基础工具](../2-daily/01c-basic-tools)，了解读写与脚本工具的分工

---

## 核心思路

### 稳妥的数据处理四步法

```text
1. 看清字段与口径（Plan 预览） → 2. 确认统计规则 → 3. 脚本跑全量（Build） → 4. 导出新文件与报表
```

在 OpenCode `v2.5.1` 里，处理数据时 AI 幕后主要调用下面 4 个工具，了解它们的边界就能避开大部分算错和截断：

| 工具 | 用途 | 关键边界（OpenCode `v2.5.1`） |
| --- | --- | --- |
| `read` | 读取 CSV/JSON、目录与多模态文件 | 支持文件与目录分页，`offset` 从 **1 开始（1-based）**，单次上限 **2000 行 / 50 KiB**；同时原生支持读取 **20 MiB 以内的 PDF 和常见图片**（对账单、报表截图都能直接看） |
| `shell` | 运行 Python / Node / 命令行数据处理脚本 | 原 v1 的 `bash` 工具；支持 `workdir` 指定目录，默认超时 **2 分钟**（超时自动转入后台，跑完后通知你）；输出预览上限 **2000 行 / 50 KiB**，完整结果自动落盘保留 |
| `write` / `edit` | 生成筛选结果、清洗脚本或 Markdown/HTML 报表 | 统一归入 `edit` 权限管控，建议始终导出为新文件，不覆写原始表 |
| Code Mode `fetch()`（原 `webfetch`） | 抓取公开网页或接口数据 | `v2.7.0` 起独立 `webfetch` 工具已移除，改在 `execute` 脚本里用标准 `fetch()`：仅支持 `http://` 与 `https://`（不允许 URL 带账号密码），默认超时 **30 秒**，最多跟随 20 次重定向，返回原始 `Response`（不再自动转 Markdown） |

::: tip 💡 两种省心的「喂数据」方式
- **终端（TUI）**：在数据目录里启动 `opencode`，输入 `@sales.csv` 即可引用文件；遇到几万行的大表，先让 AI 看前 100 行摸清列名，再用 `shell` 跑脚本算全量。
- **桌面端（Desktop）**：不想在终端敲路径，直接在 [OpenCode Desktop](../2-daily/07-desktop-app) 里把 `sales.csv`、`orders.json`、PDF 账单或 Excel 截图**拖拽进输入框**。图片和 PDF 会直接内联解析，CSV/JSON 等本地数据文件会自动以路径附件传给 AI 工具读取，不会把几万行硬塞进聊天框卡死界面。
:::

### 常见办公数据任务

| 任务类型 | 常见例子 |
| --- | --- |
| 数据体检 | 查看总行数、字段类型、空值、异常金额与重复订单 |
| 统计分析 | 总销售额、平均客单价、TOP 10 产品、按月环比趋势 |
| 条件筛选 | 挑出高金额订单、指定区域或指定日期范围并另存新表 |
| 格式转换 | CSV 转 JSON、合并多张月表、转成 Excel 不乱码的 UTF-8 BOM CSV |
| 报表输出 | 生成结构化 Markdown 月报，或带图表的单文件 HTML 看板 |

---

## 跟我做

### 第 1 步：体检数据结构，先对齐字段口径

**为什么**  
数据分析最容易翻车的不是算术，而是 AI 猜错列名或搞混单位（比如把「分」当成「元」、把退单也算进营收）。

进入数据所在文件夹并启动 OpenCode（或在桌面端打开该目录并拖入 `sales.csv`）：

```bash
cd ~/data  # 换成你的数据目录
opencode
```

动手分析前，建议先按 **`Shift+Tab`** 切到 **`plan`** 模式（`v2.5.1` 切主 Agent 默认为 `Shift+Tab`，不是旧版 `Tab`）。在 `plan` 模式下，AI 只读不改，不会误覆写你的原始表格。

发送第一条提示词：

```text
@sales.csv 帮我先给这份销售表做个体检（先只看不改文件）：
1. 一共有多少行数据（如果文件超过 2000 行被截断，请说明原因并建议用脚本精确统计）
2. 有哪些列（字段），并复述你理解的每列含义和单位
3. 检查有没有空值、格式不统一的日期或明显异常的金额
```

**你应该看到**：AI 列出表头字段表、示例数据和发现的脏数据问题，并向你确认口径（例如「`amount` 列看起来单位是元，是否剔除状态为『已退款』的记录？」）。

---

### 第 2 步：精准统计分析（脚本算账，不靠 AI 心算）

**为什么**  
超过几十行的数据，如果直接让大模型肉眼加减，很容易漏行或算偏。正确姿势是让 AI 写一段小脚本，通过 `shell` 在本地精确跑出结果，再由 AI 帮你解读结论。

确认口径无误后，按 **`Shift+Tab`** 切回 **`build`** 模式，告诉它：

```text
口径确认：amount 单位是元，统计时剔除「已退款」订单。
请写脚本通过 shell 对 @sales.csv 做全量精确计算（不要抽样估算），给我输出：
1. 总销售额与有效订单数
2. 平均客单价
3. 销售额最高的产品 TOP 5
4. 按月份汇总的销售趋势与环比变化
```

**你应该看到**：AI 在本地用脚本算出精确到小数点后两位的统计结果，并用清晰表格呈现给你。

::: tip 💡 拿到的是 PDF 对账单或后台截图怎么办？
如果财务发来的是 PDF 对账单或系统截图（20 MiB 以内），不用手动抄数：直接把文件拖进 OpenCode Desktop 输入框，或者在终端里输入 `@3月对账单.pdf 请用 read 提取里面的明细行，整理成 标准明细.csv`。整理成 CSV 后，就能直接接上这里的全套统计和出报流程。
:::

---

<AdInArticle />

### 第 3 步：条件筛选与安全导出

**为什么**  
业务复盘常要从总表里挑出特定人群或大单，单独发给对应同事跟进。

```text
基于 @sales.csv 用脚本筛选出以下记录，并分别另存为新文件（绝对不要修改原始 sales.csv）：
1. 销售额超过 1000 元的订单 → high_value_orders.csv
2. 今年 1 月份且来自北京的客户订单 → bj_jan_orders.csv
输出每个新文件的行数和总金额，方便我核对。
```

::: warning ⚠️ 保护原始数据：用 `permissions` 加上安全护栏
处理正式财务表或客户明细时，推荐在项目目录的 `opencode.json` 里配置 `v2.5.1` 的顶层复数 **`permissions`** 有序规则数组（替代旧版 `"permission": { ... }`），规则按**后匹配覆盖先匹配**生效：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    // 写入或修改任意文件前先确认，防止误改原始表
    { "action": "edit", "resource": "*", "effect": "ask" },
    // 运行数据处理脚本前先确认命令内容
    { "action": "shell", "resource": "*", "effect": "ask" },
    // 防止脚本误读写当前数据目录以外的文件夹
    { "action": "external_directory", "resource": "*", "effect": "ask" }
  ]
}
```

两点实用提醒：
1. **跨目录保护（`external_directory`）**：OpenCode `v2.5.1` 默认起手规则是 `* -> allow`，加上 `{ "action": "external_directory", "resource": "*", "effect": "ask" }` 后，如果脚本试图把文件写到数据目录之外、或者读取其他目录里的文件，都会先弹窗征求你同意。
2. **`.env` 密钥默认防护**：如果你的数据目录里恰好放着数据库连接信息 `.env` 文件，OpenCode `v2.5.1` 默认会对 `*.env` 和 `*.env.*` 的读取弹窗询问（`ask`），只默认放行模板文件 `*.env.example`，不用担心密钥被悄悄读进上下文。

更多权限规则写法见 [5.5 权限管控](../5-advanced/05-permissions)。
:::

---

### 第 4 步：一键生成可读报表

**为什么**  
算完数还要贴进周报、月报或发给团队看，直接让 AI 输出排版整齐的成品文件最省时间。

```text
根据刚才的精确统计结果，生成一份月度销售报表，保存为 月度报表.md，结构如下：

## 销售概览
- 本月总销售额、有效订单数、平均客单价
- 环比上月增长率

## 产品分析
- 销售额 TOP 10 产品表格（含占比）
- 核心畅销品类小结

## 区域分析
- 各地区销售额排名表格

## 异常与行动建议
- 列出 3 条基于数据的具体业务观察
```

::: tip 💡 想带可视化图表直接发给老板看？
如果你希望报表带柱状图和折线图，可以顺手补一句：

`再基于这份统计数据，生成一个单文件可离线打开的 月度看板.html，包含月度趋势折线图和品类占比柱状图。`

生成后直接双击 `月度看板.html`，在浏览器里就能看到干净的可视化图表，截图贴 PPT 也方便。
:::

---

### 第 5 步：多格式转换（解决 Excel 乱码痛点）

**为什么**  
系统导出的 JSON 业务同事打不开，或者 UTF-8 的 CSV 用 Excel 双击打开全是乱码，这些问题一句话就能处理好。

```text
基于 @sales.csv 完成以下格式转换（不要改动原文件）：
1. 转换为结构清晰的 JSON 文件，保存为 sales.json
2. 提取去重后的客户信息，保存为 customers_excel.csv，并使用 UTF-8 BOM 编码确保 Windows Excel 双击打开中文不乱码
```

---

## 进阶：抓在线数据、固化脚本与定时出报

### 1) 用 Code Mode `fetch()` 抓取公开网页数据

除了本地表格，也可以让 OpenCode 直接抓取公开网页里的表格或公告，转成结构化数据。`v2.7.0` 起独立的 `webfetch` 工具已经移除，AI 会在 `execute` 脚本里用 `fetch()` 拿到页面后再解析：

```text
帮我读取 https://example.com/rates 这个公开页面（换成你的目标网页）：
1. 先告诉我拿到的内容摘要
2. 提取页面里的核心数据表，清洗后保存为 online_data.csv
```

::: tip 💡 `fetch()` 的几个边界（踩坑前先知道）
- 仅支持 `http://` 和 `https://` 链接，且 URL 里不能直接写账号密码（如 `https://user:pass@...`）。
- 返回的是原始 HTML（旧 `webfetch` 的 `markdown`/`text`/`html` 格式参数已不存在），让 AI 在脚本里自己提取表格即可；想要干净的 Markdown 可以接 Firecrawl、Context7 这类 MCP 服务器。
- 默认超时 **30 秒**（可在脚本里传 `AbortSignal` 放宽），最多自动跟随 **20 次**重定向，没有响应体大小上限。需要登录态的后台页面不适合用 `fetch()`，先在浏览器导出 CSV/PDF 再拖进 OpenCode 会更稳。
:::

### 2) 用 `shell` 把分析流程固化成可复用脚本

每个月都要跑同一套清洗和统计？别每次重新写一遍提示词，直接让 AI 把整套逻辑沉淀成脚本：

```text
把刚才的清洗、统计和生成 月度报表.md 的步骤整理成一个脚本 generate_report.py，支持传入任意新的 CSV 路径，并用 shell 试跑一次验证输出一致。
```

下个月拿到新表，只需要让 AI 用 `shell` 跑一遍脚本就行。如果处理几十万行数据超过默认的 2 分钟前台超时，`v2.5.1` 的 `shell` 会自动把任务转入后台继续跑，结束后自动通知你结果，不用干等也别重复启动。

### 3) 用 `/automation` 让周报、月报按点自动出炉

如果你每周一早上都会把导出的最新销售表放进固定目录，可以直接用 OpenCode `v2.5.1` 内置的 `/automation` 建一个定时值守任务：

```text
/automation 每周一早上 9 点，检查当前目录里最新修改的销售 CSV，运行 generate_report.py 更新 本周销售简报.md，并给我总结 3 条关键变化，时区 Asia/Shanghai
```

输入不带参数的 `/automation` 可随时列出当前项目的自动化任务，也可以在 Desktop 桌面端的「自动化」视图里暂停、恢复或手动试跑。完整配置与安全防线见 [3.5 自动化任务](../3-workflow/05-automations) 和 [C4 自动化脚本](./office-automation)。

---

## 检查点 ✅

> 全部完成就可以继续下一课：

- [ ] 先用 `Shift+Tab` 切 `plan` 模式做过数据体检并核对字段口径
- [ ] 让 AI 写脚本通过 `shell` 完成全量精确统计（不是抽样心算）
- [ ] 按条件筛选并导出成了不覆盖原表的新文件（且 Excel 打开中文不乱码）
- [ ] 生成了至少一份可直接阅读的 Markdown 报表（或 HTML 图表看板）
- [ ] 了解 `permissions` 护栏、Code Mode `fetch()`（原 `webfetch`）的边界以及 `/automation` 定时出报思路

---

## 踩坑提醒

| 现象 | 原因 | 怎么解决 |
| --- | --- | --- |
| 统计出来的总额跟 Excel 对不上 | 文件超过 `read` 单次上限（2000 行 / 50 KiB），AI 只看到前面一段就开始「心算」 | 明确要求「先看字段，再写脚本用 `shell` 跑全量计算」；大文件如需分段查看，`read` 的 `offset` 是从 1 开始计行 |
| 计算口径算错了（比如把退单也算进来了） | 没先核对列名、单位和过滤条件 | 动手前先按 `Shift+Tab` 切 `plan` 模式，让 AI 复述每列含义与计算公式后再切回 `build` 执行 |
| Excel 双击打开导出的 CSV 全是乱码 | 默认 UTF-8 无 BOM，Windows 版 Excel 容易误判编码 | 提示词里明确写「保存为 UTF-8 BOM 编码」 |
| 原始数据表被意外改写了 | 没要求另存为新文件，也没开写入确认 | 提示词里声明「另存为新文件，不要改动原表」，并在 `permissions` 里给 `edit` 设 `ask` |
| AI 不抓网页，或提示 `webfetch` 不可用 | `v2.7.0` 已移除独立 `webfetch` 工具；链接不是 `http/https`、带了登录凭据、需要网页登录，或自定义 Agent 显式 `execute: deny` | 公开页面让 AI 在脚本里用 `fetch()` 读；确认链接完整且无凭据；`execute: deny` 的 Agent 需放开 `execute`；需登录的后台数据直接导出 CSV/PDF 后拖进 Desktop 处理 |

---

## 本课小结

你学会了：

1. 用「`Shift+Tab` 切 `plan` 体检口径 → `build` 跑脚本算全量 → 另存新表与报表」的稳妥流程处理数据
2. 灵活组合 `read`（1-based 分页 + PDF/图片多模态直读）、`shell`、`write`/`edit` 与 Code Mode `fetch()`（原 `webfetch`）
3. 用 `permissions` 规则数组护住原始数据、跨目录边界和 `.env` 密钥文件
4. 配合 Desktop 拖拽和 `/automation`，把周报、月报变成省心的自动化流程

---

## 下一课预告

> 下一课我们学习 **[C3 AI 学编程](./office-learn)**，让 OpenCode 当你的私人编程导师，边做小项目边学懂代码原理。

---

## 相关课程

- [2.1c AI 的基础工具](../2-daily/01c-basic-tools) — 深入了解 `read`、`shell`、Code Mode `fetch()` 的能力与限制
- [2.7 桌面端 Desktop App](../2-daily/07-desktop-app) — 直接拖拽 CSV、PDF 与截图进对话框
- [3.5 自动化任务](../3-workflow/05-automations) — 用 `/automation` 搭建周报、月报定时任务
- [5.5 权限管控](../5-advanced/05-permissions) — 完整掌握 `permissions` 有序规则与安全护栏

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置（OpenCode v2.5.1）</strong></summary>

> 基准版本：OpenCode `v2.5.1`（精确 tag 核验）

| 功能 | 源码文件 | 行号 |
| --- | --- | --- |
| `read` 工具参数（1-based `offset`、`limit` 默认/上限 2000） | [`packages/core/src/tool/plugin/read.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/read.ts#L18-L43) | 18-43 |
| `read` 阈值（2000 行 / 50 KiB / 20 MiB PDF 与图片媒体） | [`packages/core/src/tool/read-filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/read-filesystem.ts#L12-L21) | 12-21 |
| Code Mode `fetch()`：协议校验、凭据拒绝、`webfetch` 权限断言、30 秒默认超时（`v2.7.0`，原 `webfetch` 工具已移除） | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L18-L139) | 18-139 |
| `fetch()` 最多 20 次重定向、逐跳 deny 检查 | [`packages/core/src/codemode/fetch.ts`](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/codemode/fetch.ts#L91-L152) | 91-152 |
| `shell` 工具参数（`workdir`、默认 2 分钟超时与超时转后台） | [`packages/core/src/tool/plugin/shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/shell.ts#L33-L79) | 33-79 |
| 工具与 `shell` 输出截断（2000 行 / 50 KiB、完整结果落盘） | [`packages/core/src/tool-output.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool-output.ts#L13-L15) / [`shell.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/shell.ts#L877-L881) | 13-15, 877-881 |
| `write` 工具注册与 `edit` 权限归口 | [`packages/core/src/tool/plugin/write.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/write.ts#L15-L55) | 15-55 |
| 顶层复数 `permissions` 配置与 `{ action, resource, effect }` 结构 | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L63-L65) / [`permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/permission.ts#L56-L67) | 63-65, 56-67 |
| 默认权限基线（`* -> allow`、`*.env` / `*.env.*` 默认 `ask`） | [`packages/schema/src/agent.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/agent.ts#L48-L62) | 48-62 |
| `external_directory` 跨目录审批边界 | [`packages/core/src/file-access.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-access.ts#L54-L65) | 54-65 |
| `plan` 模式只读保护与 `Shift+Tab` 切换快捷键 | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L22-L48) / [`keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L177-L179) | 22-48, 177-179 |
| TUI `@` 文件引用、Desktop 拖拽附件与 `/automation` 命令 | [`packages/tui/src/prompt/display.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/prompt/display.ts#L22-L31) / [`attachments.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/app/src/composer/attachments/attachments.ts#L86-L96) / [`automation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/automation.ts#L164-L180) | 22-31, 86-96, 164-180 |

**关键常量**：
- `MAX_READ_LINES = 2_000` / `MAX_READ_BYTES = 50 * 1024` / `MAX_MEDIA_INGEST_BYTES = 20 * 1024 * 1024`：`read` 单次读取与媒体上限
- `TIMEOUT_MS = 30_000` / `MAX_REDIRECTS = 20`：Code Mode `fetch()` 的默认超时与重定向上限（`v2.7.0`）
- `DEFAULT_TIMEOUT_MS = 120_000`：`shell` 默认前台超时（2 分钟），超时自动转后台
- `"agent.cycle": "shift+tab"`：主 Agent（`build` ↔ `plan`）默认切换快捷键

</details>
