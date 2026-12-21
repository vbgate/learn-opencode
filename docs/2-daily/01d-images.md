---
title: "2.1d 多模态对话与交互式发布：图片、音视频、原生生图与 Artifacts | OpenCode 教程"
subtitle: "图片、音视频、原生生图与 Artifacts 一站掌握"
course: "OpenCode 中文实战课"
stage: "第二阶段"
lesson: "2.1d"
adPlacement: article-only
duration: "28 分钟"
practice: "15 分钟"
level: "新手"
description: "学会在 OpenCode 中粘贴截图与引用本地图片、用 Gemini 原生 API 读取音视频、理解媒体防超限恢复与加密 PDF 拦截、掌握 TUI 媒体查看器快捷键、用 generate_image 生图（含 v2.6.4 的 Copilot 图像模型）、调用语音转写接口，以及开启 Artifacts 发布网页。"
tags:
  - "多模态"
  - "图片"
  - "音视频"
  - "剪贴板"
  - "Linux"
  - "原生生图"
  - "Artifacts"
prerequisite:
  - "2.1c AI 的基础工具"
---

# 2.1d 多模态对话与交互式发布（图片、音视频、原生生图与 Artifacts）

> 💡 **新手进阶**：从截图排错、音视频分析，到原生画图和一键发布交互网页，把 OpenCode 的多模态能力一次用全。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/2-daily/01d-images-notes.mini.webp" 
     alt="使用图片与 AI 对话学霸笔记" 
     data-zoom-src="/images/2-daily/01d-images-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 把屏幕截图直接粘贴给 AI 分析，或引用本地图片、PDF、音频和视频文件
- 在 Linux（X11 / Wayland）上配好剪贴板图片粘贴，并掌握 6 关排障流程
- 了解 OpenCode 的媒体预算机制、超限自动恢复机制，以及发送前的加密 PDF 拦截
- 用 TUI 媒体查看器快捷键缩放图片、逐帧看视频，并理解粘贴图片落盘的历史优化
- 调用原生图片生成工具 `generate_image`（文生图与图生图，最多 16 张参考图，可指定宽高比与分辨率）及自定义默认生图模型
- 复用 GitHub Copilot 订阅里的图像模型来生图或改图（`v2.6.4` 新增），并知道它们不会出现在聊天模型选择器里
- 在 TUI 的 Jobs 面板和 Desktop 活动胶囊里查看生图、生视频任务的实时进度并取消
- 知道语音合成、转写 API 与 Desktop 语音听写的入口；`v2.6.4` 起转写接口还能用带音频输入的对话模型，支持 `model.variant` 和可选的图片上下文
- 开启交互式 Artifacts，理解 `experimental.artifacts` 开关与 `artifact_publish` 显式发布权限

<AdInArticle />

---

## 你现在的困境

- 遇到报错想截图给 AI 看，不知道怎么发；或者 Linux 上按 `Ctrl+V` 粘贴图片没反应
- 想让 AI 听一段会议录音、看一段录屏复现 Bug，不知道哪些格式和接口能直接读取
- 连续贴了十几张截图或大文件后担心把上下文撑爆、整场对话卡死
- 让 AI 画图或生成视频，一等好几分钟，不知道任务跑没跑完、能不能中途取消
- 每次要配图或做交互式原型，都要切去外部工具折腾半天

---

## 什么时候用这一招

| 场景 | 例子 |
| --- | --- |
| 分析报错 | 截图错误弹窗，直接 `Ctrl+V` 让 AI 定位原因 |
| 界面审查 | 传设计稿或产品原型，让 AI 提布局和样式建议 |
| OCR 与文档解析 | 截图网页或引用本地 PDF，提取表格与文字 |
| 音视频理解 | 用 Gemini 原生 API 直接读取录音或录屏，总结问题与复现步骤 |
| 原生生图与改图 | 在对话里直接调用 `generate_image` 生成封面、图标或基于参考图修改 |
| 复用 Copilot 订阅生图 | 已连接 GitHub Copilot 且账号带图像模型时，让 AI 用 Copilot 的图像模型出图（`v2.6.4`） |
| 精细控制生图 | 一次给十几张参考图、指定 `16:9` 画幅或 `4K` 分辨率，返回的多张图全部保留 |
| 盯着长任务 | 在 Jobs 面板看生图、生视频的实时进度，不满意直接取消 |
| 交互式发布 | 开启 Artifacts，把 HTML / 图表 / 小工具一键发布成可点击预览的页面 |

---

## 🎒 开始前的准备

- [ ] 完成了 [2.1c AI 的基础工具](./01c-basic-tools)
- [ ] 使用支持多模态输入的模型（如 GPT-5.2、Claude 4.6、Gemini 3.1、Kimi K2.5 等）
- [ ] 需要直接分析音频/视频时，接入 **Google Gemini 原生 API**
- [ ] Linux 用户：确认是否安装了剪贴板工具（第 2 步有检查方法）

::: warning 模型支持情况
不是所有模型都能看懂图片，更不是所有接口都支持音视频：

- **图片理解**取决于当前模型是否支持图片输入。要分析截图，可选 GPT-5.2、Claude 4.6、Gemini 3.1 或 Kimi K2.5 等支持视觉的模型。即使 Desktop 接受了粘贴的截图，纯文本模型也可能只收到文件路径。
- **音频与视频理解**：在 OpenCode `v2.6.4` 中，视频输入仍只支持 **Gemini 原生协议**（`generate-content` / `interactions`）；音频输入额外放行 `responses` 类协议（如 OpenAI Responses）。两种情况都要求模型本身声明了对应模态。经过 OpenAI Chat 兼容中转路由的 Gemini 模型无法直接发送音视频。
:::

---

## 核心思路

OpenCode 的多模态能力可以分成「**输入给 AI 看**」和「**让 AI 产出来**」两条线：

1. **多模态输入（看图、读 PDF、听音看视频）**：
   - **粘贴截图**（最常用）：截图后直接 `Ctrl+V`
   - **引用本地文件**：用 `@文件路径`、粘贴路径，或让 AI 调用 `read` 工具直接读取图片、PDF、音频和视频
   - **底层保护**：发送前自动校验格式与加密 PDF，超限时自动裁剪历史里最旧的内联媒体，保证会话不崩
2. **多模态输出（生图与交互式发布）**：
   - **原生生图**：接入任意支持生图的 Provider 后自动激活 `generate_image`（以及支持视频模型时的 `generate_video`），都以后台 Job 异步运行；`v2.6` 起支持最多 16 张参考图、`aspect` 宽高比与 `resolution` 分辨率，并能查看实时进度
   - **交互式 Artifacts**：开启 `experimental.artifacts` 后，AI 可用内置工具打包发布可交互的 HTML / Markdown / 前端页面

输入框里粘贴的媒体会按类型显示为 `[Image 1]`、`[PDF 1]`、`[Video 1]`（SVG 显示为 `[SVG: 文件名]`）等虚拟标记，删掉标记即取消发送。

---

## 跟我做

### 第 0 步：各平台截图方法

不同系统的截图快捷键不同，先找到适合你的方式：

| 系统 | 区域截图 | 全屏截图 | 窗口截图 |
| --- | --- | --- | --- |
| **Windows** | `Win + Shift + S` | `PrtScn` | `Alt + PrtScn` |
| **Mac** | `Cmd + Shift + 4` | `Cmd + Shift + 3` | `Cmd + Shift + 4` 然后按空格 |
| **Linux (GNOME)** | `PrtScn` 选区域 | `PrtScn` | `Alt + PrtScn` |
| **Linux (KDE)** | `Meta + Shift + S` | `PrtScn` | `Meta + PrtScn` |

::: tip 截图后去哪里了？
- **Windows**：截图后图片在剪贴板，屏幕右下角会出现预览
- **Mac**：截图默认保存到桌面，但按 `Ctrl + Cmd + Shift + 4` 可直接复制到剪贴板
- **Linux**：取决于桌面环境，通常直接复制到剪贴板或弹出保存对话框
:::

---

### 第 1 步：截图并粘贴

**操作**
1. 按上面表格的快捷键截图（推荐用区域截图，只框选需要的内容）
2. 回到 OpenCode 输入框
3. 按 `Ctrl+V`

**你应该看到**
- 输入框出现 `[Image 1]` 标记
- 标记前后可以输入文字描述

```
┌─────────────────────────────────────┐
│  请帮我分析这个报错 [Image 1]        │
└─────────────────────────────────────┘
```

**为什么**  
OpenCode 的剪贴板适配器会自动优先读取剪贴板里的 `image/png` 内容，转换为 base64 数据并在输入框中插入虚拟标记。

---

### 第 2 步：Linux 用户安装剪贴板工具（如需要）

**什么时候需要这一步**  
如果你按 `Ctrl+V` 后**没有**出现 `[Image 1]`，且你使用的是 Linux，就需要安装剪贴板工具。

**为什么**  
Linux 的 X11 / Wayland 图形协议需要额外命令行工具才能读取系统剪贴板里的图片。

**操作**

先确认你的显示服务器类型：
```bash
echo $XDG_SESSION_TYPE
```

然后根据结果安装对应工具：

::: code-group

```bash [X11（显示 x11）]
sudo apt install xclip
# 或
sudo apt install xsel
```

```bash [Wayland（显示 wayland）]
sudo apt install wl-clipboard
```

:::

::: tip xsel 作为备选
如果 xclip 在你的系统上不可用，xsel 也可以作为 X11 的备选方案。
:::

安装后**重启 OpenCode**，再试一次 `Ctrl+V`。

**你应该看到**
- 安装完成后，`Ctrl+V` 粘贴图片正常工作
- 输入框出现 `[Image 1]` 标记

---

### 第 3 步：引用本地图片文件

**操作**
1. 在输入框输入 `@`
2. 选择图片文件路径，或直接输入路径
3. 回车确认

或者更简单：
1. 在文件管理器复制图片文件的完整路径（或把文件拖进终端）
2. 在 OpenCode 输入框粘贴路径

**你应该看到**
- 使用 `@` 补全引用时，输入框会出现 `@文件路径` 引用标记
- 直接粘贴或拖入本地文件路径时，图片显示为 `[Image 1]`（PDF 显示为 `[PDF 1]`，SVG 显示为 `[SVG: 文件名]`，开启 `rich_media` 后视频显示为 `[Video 1]`），支持 PNG、JPEG、GIF、WebP、AVIF、SVG 及 PDF，本地单次粘贴附件总计上限为 **20 MiB**

---

### 第 4 步：发送并查看 AI 回复

**操作**
1. 在 `[Image 1]` 前后添加你的问题描述
2. 按 `Enter` 发送

**你应该看到**
- AI 会分析图片内容并给出回答
- 如果是报错截图，AI 会给出修复建议
- 如果是设计稿，AI 会给出改进意见

**示例对话**

```
用户：这个报错是什么意思？[Image 1]

AI：这个错误表示模块找不到。从截图看，问题出在...
```

---

### 第 5 步：删除已添加的图片

**操作**
- 在输入框用 `Backspace` 或 `Delete` 删除 `[Image 1]` 标记

**为什么**  
删除虚拟标记就等同于取消这张图片的发送，图片数据不会随消息发出。

---

## 音频与视频文件直接读取

除了截图和本地图片，OpenCode `v2.6.4` 的内置 `read` 工具还能按文件内容魔数（magic bytes）直接识别并读取 **PDF、音频和视频文件**，不再只能靠外部转文字工具中转。

### 支持的音视频格式与单文件限制

当你让 AI 读取本地音频或视频（例如输入「听一下 `recordings/standup.mp3` 并整理待办」或「看一下 `demo/bug.mp4` 里的报错界面」）时，`read` 工具会校验文件头类型和体积：

| 类别 | 支持的 MIME 类型 / 常见格式 | 单文件读取上限 |
| --- | --- | --- |
| **图片与文档** | `image/png`、`image/jpeg`、`image/gif`、`image/webp`、`application/pdf` | **20 MiB** |
| **音频（7 种）** | `audio/wav`（WAV）、`audio/mpeg`（MP3）、`audio/aiff`（AIFF）、`audio/aac`（AAC）、`audio/ogg`（OGG）、`audio/flac`（FLAC）、`audio/mp4`（M4A） | **20 MiB** |
| **视频（8 种）** | `video/mp4`（MP4）、`video/mpeg`（MPEG）、`video/quicktime`（MOV）、`video/x-msvideo`（AVI）、`video/x-flv`（FLV）、`video/webm`（WebM）、`video/x-ms-wmv`（WMV）、`video/3gpp`（3GP） | **20 MiB** |

超过 **20 MiB**（`MAX_MEDIA_INGEST_BYTES`）的媒体文件会被 `read` 工具直接拒绝并提示超出读取上限，避免内存与请求体失控。

`v2.6.4` 起，`read` 交给模型的媒体结果会在文字标签里带上路径和 MIME 类型，例如 `Audio read successfully: recordings/standup.mp3 [audio/mpeg]`，一次并行读取多个媒体文件时也分得清谁是谁。

### 协议白名单：哪些接口能传音视频

::: warning 为什么同样叫 Gemini，换个中转站就读不了音视频？
OpenCode 在发送请求前会检查当前模型使用的底层协议。在 `v2.6.4` 中，能不能带上音视频由两张白名单决定：

| 输入类型 | 允许携带的协议 | 说明 |
| --- | --- | --- |
| 音频 | `generate-content`、`interactions`、`responses` | `v2.6` 新增 `responses`（OpenAI Responses 一系），Gemini 原生协议照旧支持 |
| 视频 | `generate-content`、`interactions` | 仍只有 Gemini 原生协议 |

除此之外，模型本身还得声明了对应的输入模态。两个条件缺一个，OpenCode 都会在发包前主动把该媒体替换成错误提示文本（如 `this model does not support audio input` 或 `this model does not support video input`），防止接口报错把后续所有对话轮次一起卡死。

所以，如果你通过 OpenAI Chat 兼容接口（如某些聚合中转站）调用 Gemini，哪怕模型列表里标着支持音频或视频，也发不过去。
:::

`v2.6` 的官方更新日志还提到，底层 `@opencode/ai` 协议库为 OpenAI、Chat Completions、Mistral、Meta、Amazon Bedrock、Cohere 扩展了内联音视频的编码能力。注意那是协议库层面的事：在 OpenCode 会话里，真正决定发不发的是上面这张白名单。例如挂在 `chat-completions` 路由上的模型，即使声明了音频输入，`v2.6.4` 仍会把音频替换成错误提示。

另外，如果使用的是 **xAI** 模型，图片格式也只放行 `image/png`、`image/jpeg`、`image/webp`（不支持 GIF 等格式），避免被上游直接拒收。

### 默认内联媒体预算机制

多轮对话里不断贴图或读视频，请求体会越滚越大。OpenCode 内置了「**双阈值裁剪（Trigger → Target）**」媒体预算，会在发给模型前自动把最旧的媒体替换成占位提示，只保留最新的：

| 媒体分组 | 触发阈值（Trigger） | 裁剪目标（Target） | 说明 |
| --- | --- | --- | --- |
| **图片** | 累计超过 **25 MiB** | 裁减到 **≤ 15 MiB** | 按 base64 编码后字符长度计算 |
| **音频 + 视频（合并计费）** | 超过 **60 MiB** 或超过 **4 个** | 裁减到 **≤ 30 MiB** 且 **≤ 2 个** | 与图片预算叠加后控制在 Gemini 100 MB 内联上限以内 |

::: info 🤔 为什么不是每次超限就刚好裁 1 张，而是从 25 MiB 一次裁到 15 MiB？
这叫「**留白保缓存**」策略。如果每加一张新图就删一张最旧的，消息历史的前缀每次都在变，Provider 的 **Prompt Cache（提示词缓存）** 会轮轮失效、延迟飙升且多花钱。

留出 Trigger 到 Target 的缓冲区间后，中间连续几轮加图都不会改写历史前缀，缓存命中率稳得多。被裁掉的旧媒体会变成一句明确提示，告诉 AI「不要凭记忆编造，需要时重新读取或请用户重新附带」。
:::

---

## 自动媒体与载荷超限恢复

就算没撞到上面的默认预算，不同模型厂商对「单次最多几张图 / 几个 PDF」或「单次 HTTP 请求体最大几 MB」的硬上限也各不相同。OpenCode 在会话执行层内置了全自动的**防超限恢复闭环**。

### 1. 附件过多或请求体过大时自动裁剪重试

在 AI 开始输出内容之前，如果上游返回了**媒体数量超限（`media-limit`）**或**请求体过大（`payload-too-large`）**错误，OpenCode 不会直接报错退出，而是自动进入恢复流程：

1. **识别数量上限（`MediaLimit`）**：自动解析厂商报错文本里的媒体类型（`image` / `pdf` / `video` / `audio`）和具体数字上限（如果对方没给数字，就把当前发送数折半）。
2. **留出 25% 缓存余量**：把新学到的上限设为触发值，裁剪目标设为触发值的 **75%**（例如上限 20 张时裁到 15 张），既过得了审查又保护 Prompt Cache。
3. **分级记忆上限**：
   - 明确的全局请求上限会按路由（`providerID/modelID/baseURL`）记忆，同路由下的其他会话直接复用，不用再踩一次坑；
   - 折半回退值、单轮/单消息限制以及总字节上限则只绑定在当前「会话 + 路由」上，切换模型时不会误伤新模型。
4. **识别请求体过大（`PayloadTooLarge`）**：把会话的内联媒体总字节触发值下调到 `本次发送字节数 - 1`，裁剪目标直接**减半**（`Math.floor(trigger / 2)`），淘汰旧媒体后重发。
5. **最多连续恢复 4 次**：单步最多自动尝试 **4 次**媒体裁剪恢复（`MAX_MEDIA_RECOVERIES = 4`）。如果已经没有可裁剪的媒体、请求体依然太大，会自动转交给[上下文压缩](/5-advanced/20-compaction)处理；压缩完成后，该会话临时学到的媒体上限也会自动清空。

### 2. 发送前自动拦截加密 PDF

不少 PDF 带有打开密码。这类文件一旦进入会话历史，几乎所有大模型 API 都会在每一轮请求里持续拒收。

OpenCode 在发送请求前会用内置的 `Pdf.needsPassword` 检查 PDF 的 `/Encrypt` 加密字典（完整覆盖标准 R2–R4 的 RC4 / MD5、R5–R6 的 AES-256 以及公钥证书加密）：

- **仅限制复制/打印（无打开密码）**：允许正常发送给模型读取，不误伤；
- **需要密码或证书才能打开**：在发送前直接拦截，替换为文字提示（`the PDF is password protected`），让 AI 告知你提供未加密版本，避免污染整场对话。

---

## TUI 媒体查看器与粘贴图片历史优化

### 打开 TUI 媒体查看器

在终端里贴了图或读了视频后，不用切出终端找文件管理器，直接用快捷键就能在 TUI 里全屏预览：

| 操作 | 默认快捷键 | 作用 |
| --- | --- | --- |
| 预览草稿附件 / 会话媒体 | `<leader>i`（默认先按 `Ctrl+X`，松开再按 `i`） | 输入框有待发送附件时优先看草稿附件（`prompt.images.view`）；否则打开当前会话的媒体画廊（`session.media.view`） |
| 画中画播放 / 暂停 | `<leader>p` | 视频缩到画中画（PiP）时控制播放或暂停 |
| 画中画切回全屏 | `<leader>o` | 把画中画视频重新放大回全屏查看器 |

::: tip 开启完整的 TUI 富媒体查看器（`experimental.rich_media`）
完整的全屏媒体查看器（含视频内联播放、缩放平移、胶片缩略图条与画中画 PiP，以及在输入框直接附带视频）由特性开关 `experimental.rich_media` 控制。TUI 侧只读取环境变量 `OPENCODE_FLAGS` 和 TUI 配置文件 `~/.config/opencode/cli.json`（不读 `opencode.json`）。本地 / 开发构建默认开启，正式发布版如需体验，可在 `~/.config/opencode/cli.json` 中加上：

```json
{
  "experimental": {
    "rich_media": true
  }
}
```

或启动时指定 `OPENCODE_FLAGS=rich_media opencode`。未开启该开关时，`<leader>i` 会打开轻量级图片预览弹窗（支持 `←` / `→` 切换和 `Esc` 关闭）。更多快捷键定制见 [2.3 常用快捷键推荐](./03-shortcuts)。
:::

### 媒体查看器操作快捷键速查

进入全屏 `MediaViewer` 后，所有键盘和鼠标操作按三类分组（随时按 `?` 可在查看器里呼出内置速查面板）：

**导航（Navigate）**

| 快捷键 | 功能 |
| --- | --- |
| `←` / `→`（或 `[` / `]`、`PageUp` / `PageDown`） | 上一张 / 下一张媒体 |
| `p` | 切换为画中画（Picture-in-Picture，仅视频） |
| `Esc` / `q` / `Ctrl+C` | 先关闭详情或帮助面板，再按退出查看器 |

**画面与缩放（View）**

| 快捷键 / 操作 | 功能 |
| --- | --- |
| `+`（或 `=`） / `-` | 放大 / 缩小（按 1.5 倍步进；也支持鼠标滚轮围绕光标缩放） |
| `f` | 循环切换 **Fit（适应窗口）→ Fill（填满画面）→ Actual size（100% 原尺寸）** |
| `r` | 重置缩放回 Fit |
| `Shift+←` / `Shift+→` / `Shift+↑` / `Shift+↓`（或放大图片时用 `↑` / `↓`） | 平移放大后的画面 |
| 鼠标左键拖拽 | 自由拖动画布平移 |
| `i` | 打开/关闭媒体详情面板（分辨率、帧率、音轨、文件大小、Kitty 协议状态、缩放裁切坐标、路径） |
| `c` | 复制当前媒体文件路径 |
| `?` | 打开/关闭快捷键帮助面板 |

**视频播放（Playback）**

> 内置播放器支持采用 **H.264 视频编码 + AAC 音频编码** 的 `MP4`、`MOV` 和 `M4V` 文件（远程会话下自动关闭声音输出）。

| 快捷键 / 操作 | 功能 |
| --- | --- |
| `Space`（或左键单击画面） | 播放 / 暂停 |
| `Shift+←` / `Shift+→` | 快退 / 快进 **5 秒** |
| `,` / `.` | 上一帧 / 下一帧（单帧步进并自动暂停） |
| `0`–`9` | 直接跳转到视频进度的 **0%–90%** |
| `↑` / `↓` | 音量每次增减 **10%** |
| `m` | 静音 / 取消静音 |
| `l` | 开关循环播放（Loop） |

### 粘贴图片落盘与历史记录优化

以前在终端里发完带截图的提示词，如果把整段 base64 写进历史文件，`prompt-history.jsonl` 会迅速膨胀到几十 MB，按 `↑` 翻历史都会卡顿。

现在的 OpenCode 做了专门的落盘与清理机制：

1. **历史文件瘦身**：写入 `prompt-history.jsonl`（最多保留 **50 条**）和草稿暂存 `prompt-stash.jsonl` 时，**不再存储图片或视频的 base64 原始字节**。
2. **按内容哈希去重落盘**：粘贴进来的图片和视频会计算 **SHA-256 哈希**，统一存到 TUI 状态目录的 `prompt-media/` 文件夹里；相同截图只存一份，历史记录里只保留轻量的 `file://` 路径引用。
3. **翻历史无缝重发**：当你按 `↑` / `↓` 找回历史提问并重新发送时，TUI 会自动从磁盘读回对应的媒体文件并编码发送。
4. **24 小时保护期自动清理**：TUI 启动或历史记录滚动淘汰旧条目时，会自动扫描 `prompt-media/`，清理掉不再被历史或草稿引用的孤儿文件；同时保留 **24 小时**修改时间保护期，避免误删另一个终端窗口正在编辑的草稿图片。

### 在 Desktop 中粘贴截图

在桌面端粘贴截图前，先看当前模型能否接收图片。

- **要让模型读图**，先选支持图片输入的模型，再粘贴并发送截图。内联图片上限为 20 MiB。
- **只需要 Agent 操作图片文件**，例如把截图复制到项目里，从 `v2.6.5` 起也可以在纯文本模型下粘贴。若允许添加附件，Desktop 会在粘贴时尝试把截图上传到当前所连服务器的临时目录，成功后以文件路径作为附件。这个暂存步骤的上限是 32 MiB。连接远程服务时，粘贴前请先确认截图可以上传到该服务器。

这项路径处理只针对 Desktop 直接粘贴的图片。上文的 `prompt-media/` 目录用于 TUI 的本地历史记录。

桌面端还在 `v2.6.4` 修复了两个粘贴问题。

- **粘贴图片不再吃掉选中的文字**：以前输入框里有选区时粘贴截图，选区会被图片引用替换掉。现在 `@` 图片引用插在选区末尾，选中的文字原样保留，键盘 `Ctrl+V` 和右键粘贴都一样。
- **大于 4 KiB 的图片附件重载后不再丢失**：桌面端的消息预览只内联 4 KiB 以内的附件字节，更大的附件放在预览之外；`v2.6.4` 给每个会话的附件算了指纹，数据补齐时会刷新界面缓存，重新加载后这些图片能正常刷新出来。

---

## 原生图片生成工具：`generate_image`

除了让 AI「看图」，OpenCode 也内置了原生图片生成与编辑工具 **`generate_image`**（老配置里曾叫 `experimental_image_generate`，现已正式统一为 `generate_image`）。

### 怎么启用与配置默认模型

**默认开箱即用**：只要你当前连接的 Provider 里有支持 `image` 类型的模型，OpenCode 会自动注册 `generate_image` 工具，不需要额外打开实验开关。

如果你想固定默认的生图模型（甚至指定模型变体 `#variant`），可以在 `opencode.json` 里配置 `experimental.image_generate`（配置文件位置和合并规则见 [5.1a 配置基础](/5-advanced/01a-config-basics)）：

```json
{
  "experimental": {
    "image_generate": {
      "model": "openai/gpt-image-1"
    }
  }
}
```

- `model` 格式为 `providerID/modelID`，也支持追加 `#variant` 指定模型变体；
- 如果不配置 `model`，OpenCode 会优先选择当前会话所属 Provider 下最新的生图模型，否则自动挑选其他可用生图模型；
- 如果配置的模型不可用或不支持图生图，会自动回退到可用的生图模型并在返回信息里说明；
- 需要关闭该工具时，官方推荐通过 [5.5 权限管控](/5-advanced/05-permissions) 拒绝 `generate_image` 动作，同时也兼容设置 `"experimental": { "image_generate": false }`。

### 用 GitHub Copilot 的图像模型生图（`v2.6.4` 新增）

如果你按 [1.4j 连接 GitHub Copilot](/1-start/04j-github-copilot) 登录过 Copilot，`v2.6.4` 起账号里带有的图像模型也能直接给 `generate_image` 用，不需要再做任何配置：

- **哪些模型算数**：只认你账号 `/models` 实时返回里 `capabilities.type` 为 `image`、策略没被禁用、并且 `supported_endpoints` 含 `/v1/images/generations` 的模型。`v2.6.4` 内置目录里的 33 个 Copilot 模型全是聊天模型，所以这里没有「内置默认图像模型」，账号没有就是没有。
- **文生图还是图生图**：`supported_endpoints` 里同时含 `/v1/images/edits` 的模型才声明图片输入，才能传参考图（`images`）；否则只能文生图。
- **走哪条线**：按 OpenAI 兼容的 Images 协议实现（`@opencode/ai/providers/openai-compatible/images`）。Copilot 把 Images 接口挂在 `/v1` 下，所以插件给图像模型的 `baseURL` 是 `<根地址>/v1`；又因为 `generate_image` 在会话之外运行、不经过 `http.request` 钩子，插件会把 `User-Agent` 和 `X-GitHub-Api-Version` 两个请求头直接放在图像模型上，Bearer Token 由模型解析器补上。
- **不会串到聊天里**：这些模型被标成 `type: "image"`，聊天模型选择器按类型隔离，看不到它们；Copilot Auto 的路由池和免费会话标题模型也都用 `isChat` 过滤，只会挑聊天模型。

用法和平时一样：对 AI 说「用 Copilot 画一张 16:9 的…」，或者在配置里固定默认模型。不指定模型时 Copilot 的图像模型也在自动挑选的候选池里：当前会话所属 Provider 没有生图模型，就会落到其他可用的图像模型上。

```json
{
  "experimental": {
    "image_generate": {
      "model": "github-copilot/<你的图像模型 ID>"
    }
  }
}
```

图像模型不会出现在聊天用的 `/models` 列表里。想确认账号有没有、模型 ID 是什么，可以让 AI「列出可用的生图模型」（它用 `models` 工具按 `type: "image"` 查），或者直接调用 `GET /api/model?types=image`。

### 参数、大小与格式限制

在对话里直接用自然语言提要求即可（例如：「帮我画一张 16:9 的 4K 扁平风终端图标，保存到 `assets/icon.png`」或「参考 `draft.png` 把背景改成深色」）。AI 调用 `generate_image` 时的核心参数与硬性限制如下：

| 项目 | 源码实测规格（v2.6.4） |
| --- | --- |
| **工具名** | `generate_image` |
| **必填参数** | `prompt`（描述画面主题、风格、构图或修改要求） |
| **可选参数** | `images`（参考图/编辑原图）、`aspect`（宽高比）、`resolution`（分辨率档位）、`model`（显式指定模型）、`path`（保存路径） |
| **`aspect` 宽高比** | `v2.6` 新增。写成 `"宽:高"`，如 `"16:9"`、`"1:1"`；格式不对会直接报错并提示正确写法 |
| **`resolution` 分辨率** | `v2.6` 新增。常用档位 `"1K"`、`"2K"`、`"4K"`（`1K` 约等于在所选宽高比下 1024×1024 的像素量），实际支持哪些档位取决于模型 |
| **输入参考图数量** | 每次 **1–16 张**（`v2.6` 起上限从 8 张提高到 16 张；支持本地路径或 `http(s)://` URL；下载 URL 受 `webfetch` 权限控制，下载超时 **30 秒**） |
| **单张参考图大小上限** | **20 MiB**（`MAX_INPUT_BYTES`，本地与远程 URL 均适用） |
| **支持的输入格式** | **PNG、JPEG、WebP、GIF**（按文件内容魔数检测，非扩展名猜测） |
| **输出数量与命名** | 每次调用向模型请求 **1 张**；如果模型一次返回多张，`v2.6` 起会**全部保存**（不再只留第一张），第 2 张起在扩展名前依次加 `-1`、`-2`… |
| **输出格式与路径** | 按返回字节的真实格式自动校正扩展名（`.png` / `.jpg` / `.webp` / `.gif` / `.svg` / `.avif` / `.heic` / `.heif` / `.bmp` / `.tiff`，识别不出时回落 `.png`）；不传 `path` 时默认保存到 OpenCode 全局临时目录下的 `images/<sessionID>/`（`<Global.tmp>/images/<sessionID>/`） |
| **执行方式与超时** | **后台异步任务（Background Job）**，调用后立即返回任务 ID，不阻塞你继续聊天；单次生成超时 **30 分钟**，完成后自动推送保存路径通知，运行期间可在 Jobs 面板看进度并取消 |

::: tip 怎么跟 AI 说才能用上新参数

| 你想要的效果 | 可以这样说 |
| --- | --- |
| 指定画幅 | 「画一张 16:9 的横版封面」或「生成 9:16 的手机壁纸」 |
| 指定清晰度 | 「用 4K 分辨率生成」 |
| 多图参考 | 「参考 `a.png`、`b.png`、`c.png` 这三张的风格，画一张……」 |
| 一次多张 | 「分别给出 3 个图标方案」。每次调用只请求 1 张，AI 会分多次调用，各自在后台运行 |
:::

::: tip 顺带一提：原生视频生成 `generate_video`
如果你连接的 Provider 同时提供视频生成模型，OpenCode 还会自动注册同架构的 `generate_video` 工具（可通过 `experimental.video_generate` 配置默认模型和默认时长 `duration`，或设为 `false` 关闭）。它同样走后台任务，支持首尾帧（`start` / `end`）、参考素材（`references`，单文件上限 **100 MiB**）、时长、画幅比例（可填 `auto` 跟随首帧图）、分辨率与配音开关；后台服务每 **5 秒**轮询一次状态，任务最长截止时间 **2 小时**，完成后记录保留 **24 小时**并把视频写入工作区。`v2.6` 起视频任务带实时进度，并且可以取消。
:::

---

## 实时进度：Jobs 面板、取消与活动胶囊

生图要几十秒，生视频动辄几分钟。`v2.6` 之前只能干等完成通知，现在 TUI 和 Desktop 都能看到任务在跑、跑到哪一步。

### TUI：底栏计数 + Jobs 面板

**你应该看到**

- 有任务在跑时，输入框下方的底栏会多出一段实时计数，比如 `1 image · 1 video`（后台脚本计为 `script`，子代理和 Shell 也在一起计数）。
- 按 `↓`（命令 `session.child.first`）或用鼠标点这段计数，打开面板。面板里只有后台脚本时标签叫 **Scripts**；一旦出现生图或生视频任务，标签改名为 **Jobs**，每行前面标出 `Script` / `Image` / `Video`。
- 每行显示任务标题（生图是文件名加所用模型）、进度和已用时长：有百分比就显示百分比，否则显示阶段文字（视频常见 `Queued (#3) · ~40s wait`、`Refining 2 of 4`、`12s rendered` 这类）。
- 用 `↑` / `↓` 选中某一行，按 `ctrl+d` 取消这个任务（底层调用 `POST /api/experimental/job/:id/cancel`）。

| 你想做什么 | 按什么键 |
| --- | --- |
| 打开面板 | `↓`（`session.child.first`），或点击底栏计数 |
| 上下选择任务 | `↑` / `↓` |
| 取消选中的任务 | `ctrl+d` |

注意：Jobs 面板只列当前主会话的任务，子代理自己启动的任务归在子代理标签页里。

### Desktop：活动胶囊

Desktop 顶部的活动胶囊同样会计入正在运行的生图和生视频任务。后台任务的计数按类型命名：全是脚本叫 `script`，全是生图叫 `image`，全是视频叫 `video`，混在一起叫 `jobs`（例如「2 subagents · 2 jobs · 1 shell」）。点开列表能看到每个媒体任务的进度百分比或阶段文字，和 TUI 面板用的是同一份数据（`experimental.job.updated` 事件）。

---

## v2.6 扩展：新的生视频、生图后端与语音

### 新的生图与生视频后端

`v2.6` 给生图和生视频补了几个 Provider 侧的能力，只要连接了对应模型，用法和上面完全一样：

| 能力 | 说明 |
| --- | --- |
| Meta Muse Video 2（`muse-video-2.0`） | Meta 的视频生成模型走 `meta-video` API：首帧与图片参考、视频与音频参考、`aspect` 宽高比都会映射到 Meta 的原生参数，成品通过 `/videos/{id}/content` 下载 |
| Google Interactions 生图 | Google、Vertex 和 OpenCode 托管路由新增 `interactions-images` 生图 API：后台轮询式生成，并支持基于上一次交互 ID 的有状态改图 |
| DeepInfra 生图 | 新增 DeepInfra 作为生图 Provider（走 `openai-images` 兼容协议） |
| xAI 视频生成可取消 | xAI 视频任务新增取消接口；在 Jobs 面板按 `ctrl+d` 取消时，服务端会把任务标记为已取消，并尽量通知提供商一并取消 |

### 语音：合成、转写与 Desktop 听写

`v2.6` 新增两个实验性 HTTP 端点（无状态、不落盘，不承诺跨 minor 版本兼容）：

| 端点 | 作用 | 关键参数 |
| --- | --- | --- |
| `POST /api/experimental/generate/speech` | 把文字合成语音，边生成边流式返回音频字节（`mp3` 为 `audio/mpeg`） | `model`（必填，`speech` 类型）、`text`、`voice?`、`format?`、`speed?`、`language?`、`instructions?` |
| `POST /api/experimental/generate/transcription` | 把 base64 音频转成文字，返回 `{ data: { text, language?, duration?, segments?, words?, cost?, tokens? } }` | `model`（必填，可带 `variant`）、`audio: { data, mime }`、`images?`（`v2.6.4` 新增）、`language?`、`prompt?`、`timestamps?: "segment" \| "word"` |

用 `GET /api/model?types=speech`（或 `types=transcription`）可以查到当前连接了哪些语音模型；官方 `v2.6` 更新日志列出的语音合成接入方是 xAI 和 OpenCode。完整的请求示例见 [5.9b HTTP API 参考](/5-advanced/09b-remote-api)。

**转写接口在 `v2.6.4` 的扩展**：除了专用转写模型，现在还能用走 `chat-completions` 的转写模型，以及任何带音频输入的对话模型（`model` 可以带 `variant`）。三类模型的差别：

| 模型 | 源码里的判定 | `timestamps` | `images`（图片上下文） |
| --- | --- | --- | --- |
| 专用转写模型 | 类型是 `transcription`，实现包是 `@opencode/ai/protocols/*` 或以 `/transcriptions` 结尾 | 支持（模型不支持时直接报错） | 不支持，带了一律 `400` |
| 走 `chat-completions` 的转写模型 | 类型是 `transcription`，但实现包不是上面两类 | 不支持（`400`） | 不支持（`400`） |
| 带音频输入的对话模型 | 不是转写模型，但已启用且声明了音频输入 | 不支持（`400`） | 模型同时支持图片输入时可以 |

发请求前服务端会先校验：音频数据不能为空、`audio.mime` 必须是 `audio/…`、图片数据不能为空。走对话模型时，服务端会加一条「只逐字转写、不要回答音频里的问题」的系统提示；如果提供商以 `content-filter` 结束，接口直接报错，不会再试一次。

如果你用的是 Desktop 原生版，还有更省事的入口：**Hex 本地语音听写**。

- 默认快捷键 `⇧⌘M`（macOS）/ `Ctrl+Shift+M`（Windows、Linux），也可以点输入框工具栏里的麦克风。
- 按一下开始录音，再按一下结束；按住超过 0.3 秒再松开则是「按住说话」。
- 识别出的文字实时显示在输入框上方，最后落在光标处，可以直接编辑；`Esc` 丢弃这段录音，正在听写时直接发送，会等文字到齐后一并发出。
- 它依赖本机安装的 Hex 应用：没安装时麦克风按钮不会出现，快捷键也不起作用（Windows 上已安装但未运行时，点击会自动拉起）。Web 界面里没有这个功能。

---

## 交互式 Artifacts 简介与开启方式

如果你让 AI 写了一个数据看板、交互式计算器、算法演示或带样式的报告，光在终端看源码不够直观。**交互式 Artifacts** 可以让 AI 直接把前端文件打包发布成一个可点击访问的实时网页。

### 如何开启 Artifacts

在 OpenCode `v2.6.4` 的正式发布版中，Artifacts 属于实验功能，默认关闭（本地 / dev 构建默认开启）。开启方式二选一：

::: code-group

```json [opencode.json（推荐）]
{
  "experimental": {
    "artifacts": true
  }
}
```

```bash [环境变量临时开启]
OPENCODE_FLAGS=artifacts opencode
```

:::

### 开启后多了哪 4 个工具？

开启后，AI 会在 `opencode` 命名空间下获得完整的 Artifact 生命周期工具（Code Mode 中可用）：

| 工具名 | 作用 | 关键细节 |
| --- | --- | --- |
| `artifact_create` | 创建并发布新 Artifact | 传入 `files`（相对路径 → UTF-8 内容）或 `directory`（本地构建目录）二选一；默认入口优先找 `index.html`、`index.md` 或唯一文件 |
| `artifact_read` | 读取已有 Artifact（`art_...`） | 单文件超过 **64 KiB**、总计超过 **256 KiB** 或二进制文件会列在 `omitted` 里只返回字节数 |
| `artifact_update` | 原地更新已有 Artifact | 保持相同 ID 和预览 URL 不变，支持增量更新文本文件或整目录替换 |
| `artifact_delete` | 删除 Artifact | 同步删除 Provider 托管副本与本地快照 |

传 `directory` 发布构建目录（比如 `dist/`）时，OpenCode 会自动跳过以 `.` 开头的隐藏文件和 `node_modules`，拒绝符号链接；单文件上限 **25 MiB**，整个目录总计上限 **100 MiB**。

### 本地托管 vs 外部托管，以及 `artifact_publish` 安全红线

Artifacts 采用可插拔的 Provider 架构：

- **内置 `local` Provider**：由你本机的 OpenCode Server 直接托管静态页面，快照存在数据目录的 `artifacts/<id>/`，预览路径为 `/api/experimental/artifacts/<id>/view/`，仅能访问本机 Server 的人可见，**无需额外外发授权**。
- **OpenCode Console（`console` Provider）及插件 Provider**：登录支持 Artifacts 的 OpenCode Console 工作区后，默认会注册 `console` Provider（工作区成员私有可见并支持评论，要求根目录含 `index.html` 或 `index.md`）；第三方插件也可以扩展支持 `spa`、服务端代码、SQLite / KV / Blob 绑定和定时任务（通过 `artifact.json` 声明）。

::: warning 安全红线：`artifact_publish` 不会被 `"permission": "allow"` 自动放行
只要发布目标**不是本机 `local`**，创建或更新 Artifact 前都会触发 **`artifact_publish`** 权限审批（资源标识为 `<destination>:<visibility>`）。

在源码的权限策略中，`artifact_publish` 被明确列为 **显式授权动作（`explicitActions`）**：**哪怕你在配置里开了全局 `"permission": "allow"`，也不会自动放行对外发布！** 你必须每次手动确认，或者针对特定目标点击「Allow always」/ 在配置里显式写出针对 `artifact_publish` 的规则，彻底防止全自动模式把内部数据误发到外部托管平台。
:::

---

## 检查点 ✅

- [ ] 截图后能成功粘贴到输入框（出现 `[Image 1]`）并删掉重来
- [ ] 引用本地图片文件成功，Linux 用户确认剪贴板工具正常
- [ ] 知道直接读取音频/视频需要单文件 20 MiB 以内，视频要走 Gemini 原生协议
- [ ] 了解媒体超限时 OpenCode 会自动裁剪最旧内联媒体并拦截加密 PDF
- [ ] 记住用 `<leader>i` 打开媒体预览，以及 `f` / `+` / `-` / `Space` / `,` / `.` 等常用查看器快捷键
- [ ] 知道原生生图工具名叫 `generate_image`，支持最多 16 张参考图、`aspect` 与 `resolution`，返回多张图时会全部保存
- [ ] 知道 GitHub Copilot 账号里的图像模型也能直接给 `generate_image` 用（`v2.6.4`）
- [ ] 能在底栏看到 `image` / `video` 计数，按 `↓` 打开 Jobs 面板并用 `ctrl+d` 取消任务
- [ ] 知道开启 Artifacts 需要 `experimental.artifacts: true`

---

## 🚑 故障排除：Ctrl+V 不能粘贴图片

按这个流程一步步排查：

### 第 1 关：确认图片真的在剪贴板

**测试方法**：
- 截图后，打开系统的文本编辑器（记事本 / TextEdit）
- 按 `Ctrl+V`，如果能粘贴出文字说明截图工具复制的是文字描述
- **应该粘贴不出东西**，说明图片在剪贴板里

**如果粘贴出了文字**：说明你用的截图工具把图片存到了文件，只把文件名放进了剪贴板。改用系统自带的截图快捷键（见第 0 步表格）。

---

### 第 2 关：Linux 专用检查

**如果是 Linux 且粘贴没反应**：

```bash
# 1. 确认显示服务器类型
echo $XDG_SESSION_TYPE
# 输出应该是 x11 或 wayland

# 2. 检查是否安装了对应工具
# X11 用户：
which xclip
# 或
which xsel

# Wayland 用户：
which wl-paste
```

**如果显示命令没找到**：安装对应工具（见第 2 步）。

**如果已安装但还是不行**：
- 尝试手动读取剪贴板测试工具是否工作：
  ```bash
  # X11
  xclip -selection clipboard -t image/png -o > /tmp/test.png
  # 如果生成了 test.png 文件，说明工具正常

  # Wayland
  wl-paste -t image/png > /tmp/test.png
  ```

---

### 第 3 关：确认不是模型问题

**现象**：能粘贴出 `[Image 1]`，但 AI 说看不到图。

**先检查当前模型**。如果它只接收文本，请切换到支持图片输入的模型，再重新粘贴截图。

**支持图片的模型**：

| 提供商 | 支持图片的模型 |
| --- | --- |
| OpenAI | GPT-5.2、GPT-5 |
| Anthropic | Claude Opus 4.6、Claude Sonnet 4.6 |
| Google | Gemini 3.1 Pro / Flash（原生 API 还支持音频与视频） |
| 月之暗面 | **Kimi K2.5**（国内首推） |

同一提供商可能同时提供纯文本模型和视觉模型。请以所选模型和当前接口声明的输入类型为准。

---

**特殊限制：Anthropic 图片尺寸**

Anthropic (Claude) 模型对图片尺寸有限制：
- **最大 2000 像素**（宽或高）
- 超过此限制会报错：`At least one of the image dimensions exceed max allowed size`

**解决**：截图时选择较小区域，或使用图片压缩工具。

---

**已知问题：Azure GPT-5.2-Codex**

Azure 上的 `gpt-5.2-codex` 模型目前有图片粘贴问题：
- 粘贴后会显示 `[Image 1]`，但发送时提示 "File not found: Image 1"
- 这是模型集成问题，与 OpenCode 无关

**解决**：切换到普通版 `GPT-5.2`（非 Codex）或其他支持图片的模型。

---

### 第 4 关：快捷键冲突检查

**现象**：按 `Ctrl+V` 输入框出现了 `^V` 或其他奇怪字符。

**原因**：终端模拟器或 SSH 客户端拦截了 `Ctrl+V`。

**解决**：
- **Windows Terminal**：设置 → 操作 → 确保 `Ctrl+V` 绑定的是「粘贴」
- **iTerm2 (Mac)**：Preferences → Keys → 检查 `Cmd+V` 绑定
- **JetBrains IDE Terminal (Mac)**：使用 `Ctrl+V` 而不是 `Cmd+V`
- **macOS 某些输入法**（如俄语、中文部分输入法）：切换到英文输入法再试
- **SSH 到远程服务器**：远程服务器也需要安装剪贴板工具，或者使用 OSC52 协议（自动回退）

---

### 第 5 关：终端多路复用器问题

**现象**：在 Zellij、tmux 或 screen 中，复制粘贴不正常。

**原因**：这些多路复用器会拦截 OSC52 剪贴板序列，导致无法与系统剪贴板交互。

**解决**：
- 暂时退出多路复用器，直接在普通终端中使用 OpenCode
- 或在多路复用器外部启动 OpenCode

**受影响的工具**：
- Zellij（已知问题）
- tmux（取决于配置）
- screen（取决于配置）

---

### 第 6 关：WSL 环境特殊问题

**现象**：在 WSL / WSL2 中，复制粘贴行为不一致。

**原因**：WSL 是 Windows 上的 Linux 子系统，剪贴板需要在 Windows 和 Linux 之间桥接。

**解决**：
- **粘贴图片**：WSL 支持图片粘贴，但如果失败，尝试在 Windows Terminal 中直接运行 OpenCode（而不是在 WSL 内）
- **复制内容**：WSL 中复制的文本可以正常粘贴到 Windows，但分享链接等功能可能需要额外配置
- **推荐**：如果主要工作环境是 Windows，建议直接安装 Windows 版 OpenCode

---

## 踩坑提醒

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| Ctrl+V 没反应 | Linux 缺少剪贴板工具 | 安装 `xclip` 或 `wl-clipboard` |
| 粘贴后出现 `^V` | 终端快捷键冲突 | 检查终端设置 |
| 粘贴后 AI 说看不到图 | 模型不支持图片输入 | 切换到 GPT-5.2、Claude 4.6、**Kimi K2.5** 等支持图片的模型 |
| `[Image 1]` 删不掉 | 在只读模式或输入框锁定 | 确保输入框处于编辑状态 |
| 图片太大发送失败 | **Anthropic 模型限制 2000 像素**，或单文件超 20 MiB | 压缩图片或截图时选较小区域 |
| Mac 截图后粘贴没图 | 截图保存到了桌面，没进剪贴板 | 用 `Ctrl + Cmd + Shift + 4` 区域截图 |
| JetBrains IDE 内粘贴失败 | IDE Terminal 快捷键处理不同 | 用 `Ctrl+V` 而不是 `Cmd+V`（Mac） |
| Zellij / tmux 中复制失败 | 多路复用器拦截 OSC52 序列 | 暂时退出多路复用器使用 |
| 某些输入法下粘贴失败 | macOS 输入法切换导致快捷键识别异常 | 切换到英文输入法再试 |
| WSL 中粘贴不稳定 | Windows / Linux 剪贴板桥接问题 | 直接在 Windows Terminal 中运行 OpenCode |
| Gemini 模型却读不了音频/视频 | 走了 OpenAI 兼容中转，而非 Gemini 原生协议 | 改用 Gemini 原生 Provider（`generate-content` / `interactions`） |
| 加密 PDF 发送后 AI 说打不开 | 触发了发送前 `Pdf.needsPassword` 拦截 | 先移除 PDF 打开密码，再重新附带或读取 |
| 看不到 `generate_image` 工具 | 当前未连接任何支持 `image` 类型的模型，或被权限/`experimental.image_generate: false` 关闭 | 连接带生图模型的 Provider，并检查配置与权限 |
| 开了全局 `allow` 仍弹窗问 Artifact 发布 | `artifact_publish` 属于显式授权动作 | 手动确认一次「Allow always」，或在权限规则里显式放行 `artifact_publish` |
| `<leader>i` 没有缩放/视频播放条 | 正式版默认未开 `experimental.rich_media` | 在 `~/.config/opencode/cli.json` 开启 `"experimental": { "rich_media": true }`，或以 `OPENCODE_FLAGS=rich_media` 启动 |
| 生图任务发出去很久没动静 | `generate_image` 默认走后台 Job，对话里只会先收到「已开始」 | 看底栏的 `image` / `video` 计数，按 `↓` 打开 Jobs 面板查看进度，或等完成通知 |
| 在 Jobs 面板按 `ctrl+d` 没反应 | 没有选中任何一行，或面板里已经没有任务 | 先用 `↑` / `↓` 选中任务再按 `ctrl+d` |
| 提示 `Invalid aspect` | `aspect` 不是 `"宽:高"` 格式 | 用 `16:9`、`1:1` 这类写法 |
| 一次生成了多张图，只找到一张 | `v2.6` 起会保存全部返回图片，第 2 张起文件名带 `-1`、`-2` | 到同一目录找 `名字-1.png` 这类文件，完成通知里会列出全部路径 |
| 音频或视频被替换成「this model does not support audio input」 | 协议不在白名单，或模型未声明该模态 | 视频改用 Gemini 原生 Provider；音频换 Gemini 原生协议或 `responses` 类协议的模型 |
| Desktop 按 `Ctrl+Shift+M` 没反应 | 本机没有安装 Hex，或用的是 Web 界面 | 安装并启动 Hex；Web 界面暂不支持听写 |
| 调语音 API 报模型不存在 | `model` 必填；合成只认 `speech` 类型，转写只认 `transcription` 类型或带音频输入的对话模型 | 先用 `GET /api/model?types=speech`（或 `transcription`）查到真实模型 ID 再调用 |
| 转写接口报 `does not support image context` 或 `does not support ... timestamps` | 给不支持的模型传了 `images` 或 `timestamps` | `timestamps` 只给专用转写模型；`images` 只给同时支持图片输入的对话模型 |
| 转写接口报 `is a chat model without audio input, not a transcription model` | 把不支持音频输入的对话模型当成转写模型 | 换成声明了音频输入的对话模型，或用 `transcription` 类型的模型 |
| Copilot 已登录，AI 却说没有可用的生图模型 | 账号 `/models` 里没有图像模型，或该模型策略被禁用；图像模型也不会出现在聊天用的 `/models` 列表里 | 让 AI「列出可用的生图模型」（按 `type: "image"` 查），或调 `GET /api/model?types=image` 确认 |
| 桌面端粘贴截图后选中的文字被替换 | `v2.6.4` 之前的旧行为 | 升级到 `v2.6.4`：图片引用改为插在选区末尾，选区保留 |

---

## 本课小结

你学会了：
1. **图片输入与跨平台排障**：各平台截图快捷键、`Ctrl+V` 粘贴、`@` 引用本地文件、Linux 安装 `xclip` / `wl-clipboard` 及 6 关排障法。
2. **音视频直接读取与媒体预算**：`read` 工具支持 7 种音频 + 8 种视频（单文件 ≤ 20 MiB）；v2.6.4 视频仅通过 Gemini 原生协议发送，音频还放行 `responses` 类协议；内置图片（25 MiB → 15 MiB）与音视频（60 MiB / 4 个 → 30 MiB / 2 个）双阈值预算保护 Prompt Cache。
3. **自动超限恢复与安全拦截**：触发 `media-limit` / `payload-too-large` 时单步自动裁剪重试最多 4 次，发包前自动拦截需要打开密码的加密 PDF。
4. **TUI 媒体查看器与历史瘦身**：`<leader>i` 预览媒体，支持缩放、逐帧播放和画中画；粘贴的媒体按 SHA-256 落盘到 `prompt-media/`，历史文件只留路径引用，孤儿文件超 24 小时自动清理。
5. **原生生图与实时进度**：接入生图模型自动提供 `generate_image`（后台异步、最多 16 张参考图、`aspect` 与 `resolution`、返回多图全部保存、单张参考图 ≤ 20 MiB）；`v2.6.4` 起 GitHub Copilot 账号里的图像模型也能用；TUI 底栏计数 + Jobs 面板（`ctrl+d` 取消）与 Desktop 活动胶囊同步展示进度。
6. **v2.6 媒体扩展与 Artifacts**：新增 Meta Muse Video 2、Google Interactions 与 DeepInfra 生图、xAI 视频取消；实验性语音合成/转写端点（`v2.6.4` 的转写还支持带音频输入的对话模型、`model.variant` 与可选 `images`）与 Desktop 的 Hex 本地听写（`⇧⌘M` / `Ctrl+Shift+M`）；配置 `experimental.artifacts: true` 解锁 4 个 Artifact 工具，外发受 `artifact_publish` 显式权限保护。

---

## 相关课程

- [2.1c AI 的基础工具](./01c-basic-tools) - 了解 `read` 等核心内置工具的完整用法
- [2.3 常用快捷键推荐](./03-shortcuts) - 熟悉 Leader 键和日常高频操作
- [5.1a 配置基础](/5-advanced/01a-config-basics) - 掌握 `opencode.json` 与 `experimental` 配置项写法
- [5.5 权限管控](/5-advanced/05-permissions) - 精细控制 `generate_image` 与 `artifact_publish` 权限
- [5.9b HTTP API 参考](/5-advanced/09b-remote-api) - 语音合成、转写与 Job 取消端点的完整请求示例
- [5.20 上下文压缩](/5-advanced/20-compaction) - 理解长会话超限后的自动压缩与媒体上限重置

---

## 下一课预告

> 下一课我们学习 **[2.2 管理对话](./02-sessions)**。
>
> 你会学到：
> - 新建、切换多个对话会话
> - 撤销误发的消息
> - 导出对话记录

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 本节以 OpenCode `v2.6.4`（commit `a448ad5c1c124f63b3395a2099a9f19269282247`）为基准。Desktop 粘贴截图时的路径处理按 `v2.6.5` 核对。

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 音视频 MIME 支持清单（7 音频 + 8 视频） | [`packages/core/src/mime.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/mime.ts#L58-L76) | 58-76 |
| `read` 工具媒体识别与 20 MiB 读取上限 | [`packages/core/src/tool/read-filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/read-filesystem.ts#L14-L21) / [`134-146`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/read-filesystem.ts#L134-L146) | 14-21, 134-146 |
| `read` 工具媒体返回模型内容封装（`v2.6.4` 起文字标签带路径与 MIME） | [`packages/core/src/tool/plugin/read.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/read.ts#L376-L397) | 376-397 |
| 媒体预算双阈值常量 | [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/model-request.ts#L53-L58) | 53-58 |
| 音视频协议白名单（`AUDIO_APIS` / `VIDEO_APIS`）、xAI 图片格式与加密 PDF 拦截 | [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/model-request.ts#L166-L223) | 166-223 |
| 白名单行为测试：`chat-completions` 拒收音视频，`responses` 可传音频不可传视频 | [`packages/core/test/session-model-request.test.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/test/session-model-request.test.ts#L332-L361) | 332-361 |
| 内联媒体双阈值裁剪（留白保缓存） | [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/model-request.ts#L376-L445) | 376-445 |
| 自动媒体数量/载荷上限学习与路由记忆 | [`packages/core/src/session/media-limit.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/media-limit.ts#L44-L164) | 44-164 |
| 单步最多 4 次媒体恢复与压缩清理上限 | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/runner/llm.ts#L46) / [`320`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/runner/llm.ts#L320) / [`433-444`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/runner/llm.ts#L433-L444) / [`511-514`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/runner/llm.ts#L511-L514) | 46, 320, 433-444, 511-514 |
| 流启动前 `media-limit` / `payload-too-large` 拦截重试 | [`packages/core/src/session/runner/step.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/runner/step.ts#L253-L267) | 253-267 |
| 加密 PDF 打开密码检测（R2–R6 与公钥） | [`packages/core/src/pdf.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/pdf.ts#L12-L48) | 12-48 |
| TUI 剪贴板图片与文本读取适配 | [`packages/tui/src/clipboard.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/clipboard.ts#L13-L53) | 13-53 |
| TUI 媒体查看器快捷键与播放/缩放实现 | [`packages/tui/src/component/media/viewer.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/media/viewer.tsx#L33-L67) / [`248-302`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/media/viewer.tsx#L248-L302) | 33-67, 248-302 |
| 媒体查看器与画中画默认快捷键定义 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/config/keybind.ts#L123) / [`204`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/config/keybind.ts#L204) / [`211`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/config/keybind.ts#L211) / [`310-312`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/config/keybind.ts#L310-L312) | 123, 204, 211, 310-312 |
| 粘贴图片/视频 SHA-256 落盘与 24h 自动清理 | [`packages/tui/src/prompt/history.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/prompt/history.tsx#L138-L239) | 138-239 |
| 本地粘贴附件 20 MiB 上限与回读发送 | [`packages/tui/src/component/prompt/local-attachment.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/prompt/local-attachment.ts#L6-L7) / [`110-131`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/prompt/local-attachment.ts#L110-L131) | 6-7, 110-131 |
| 原生图片生成工具 `generate_image`：输入输出格式与参数 Schema（`images` 1–16、`aspect`、`resolution`） | [`packages/core/src/tool/plugin/image-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/image-generate.ts#L31-L93) | 31-93 |
| `aspect` / `resolution` 校验、生成请求与返回图片全部落盘 | [`packages/core/src/tool/plugin/image-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/image-generate.ts#L286-L305) / [`341-437`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/image-generate.ts#L341-L437) / [`442-463`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/image-generate.ts#L442-L463) | 286-305, 341-437, 442-463 |
| Copilot 图像模型判定：`usableImage()`（类型 `image`、含 `/v1/images/generations`、策略未禁用）与 `usableChat()` | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L199-L216) | 199-216 |
| Copilot 图像模型的构造：`type: "image"`、按 `/v1/images/edits` 声明图片输入、不进聊天选择器 | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L256-L276) | 256-276 |
| `images` 路由：`@opencode/ai/providers/openai-compatible/images`，`baseURL` 为 `<root>/v1` | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L314-L332) | 314-332 |
| 图像模型直接携带 `User-Agent` / `X-GitHub-Api-Version`（`Generate.image` 在会话外运行，不经过 `http.request` 钩子） | [`github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L311-L323) / [`L332-L350`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L332-L350) | 311-323, 332-350 |
| Auto 路由与免费标题模型用 `isChat` 排除图像模型 | [`github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L419-L444) / [`L484-L508`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L484-L508) | 419-444, 484-508 |
| `generate_image` 的工具注册条件、模型查找、「按 `type: "image"` 查模型」提示与参考图支持判定 | [`packages/core/src/tool/plugin/image-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/image-generate.ts#L85-L88) / [`L118`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/image-generate.ts#L118) / [`L156-L159`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/image-generate.ts#L156-L159) / [`L268-L271`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/image-generate.ts#L268-L271) / [`L492-L494`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/image-generate.ts#L492-L494) | 85-88, 118, 156-159, 268-271, 492-494 |
| 内置 models.dev 目录的 `github-copilot` 条目：33 个模型全部是聊天模型，没有内置图像模型 | [`packages/core/src/models-dev/snapshot.txt`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/models-dev/snapshot.txt#L1) | 1（单行 JSON） |
| `v2.6.4` 更新日志：Copilot 图像模型支持、`read` 媒体结果带路径与 MIME | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L29) / [`L27`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L27) | 29, 27 |
| 宽高比与分辨率档位 Schema（`1K` / `2K` / `4K`） | [`packages/schema/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/generate.ts#L46-L72) | 46-72 |
| 原生视频生成工具 `generate_video` 参数、100 MiB 上限与取消 | [`packages/core/src/tool/plugin/video-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/video-generate.ts#L27-L86) | 27-86, 202 |
| `experimental.image_generate` 与 `video_generate`（含 `duration`）配置 Schema | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/config/experimental.ts#L32-L67) | 32-67 |
| 后台视频生成服务（轮询间隔、截止、保留期、多输出命名与实时进度） | [`packages/core/src/video-generation.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/video-generation.ts#L38-L67) / [`124-177`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/video-generation.ts#L124-L177) / [`295-298`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/video-generation.ts#L295-L298) | 38-67, 124-177, 295-298 |
| 后台 Job 类型（`image` / `video` / `codemode`）与进度字段 | [`packages/schema/src/job.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/job.ts#L9-L47) / [`76-89`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/job.ts#L76-L89) | 9-47, 76-89 |
| TUI 底栏的任务计数（脚本 / 生图 / 生视频 / 子代理 / Shell） | [`packages/tui/src/routes/session/composer/tabs.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/routes/session/composer/tabs.ts#L14-L46) | 14-46 |
| TUI Jobs 面板：Scripts → Jobs 改名、进度展示与取消 | [`packages/tui/src/routes/session/composer/jobs-tab.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/routes/session/composer/jobs-tab.tsx#L19-L123) | 19-123 |
| TUI 任务标签（`Script` / `Image` / `Video`）与进度格式化 | [`packages/tui/src/util/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/util/session.ts#L121-L145) | 121-145 |
| TUI 底栏实时计数与打开面板的快捷键 | [`packages/tui/src/feature-plugins/prompt/footer.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/feature-plugins/prompt/footer.tsx#L26-L100) | 26-59, 84-100 |
| 打开面板（`↓`）与 Jobs 面板 `↑` / `↓` 选择、`ctrl+d` 取消的默认键位 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/config/keybind.ts#L140) / [`259-261`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/config/keybind.ts#L259-L261) | 140, 259-261 |
| Desktop 活动胶囊的媒体任务计数与进度 | [`packages/desktop/features/subagents/src/jobs.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/features/subagents/src/jobs.rs#L241-L262) | 240-261；[`activity.rs:17-61`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/features/subagents/src/activity.rs#L17-L61) |
| Meta Muse Video 2（`muse-video-2.0`）视频协议 | [`packages/ai/src/protocols/meta-video.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/protocols/meta-video.ts#L9-L27) | 9-27 |
| Google Interactions 生图入口 | [`packages/ai/src/protocols/google-interactions-images.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/protocols/google-interactions-images.ts#L13-L19) | 13-19 |
| DeepInfra 生图入口 | [`packages/ai/src/providers/deepinfra/images.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/providers/deepinfra/images.ts#L1-L4) | 1-4 |
| xAI 视频任务取消接口 | [`packages/ai/src/protocols/xai-video.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/protocols/xai-video.ts#L259-L266) | 259-266 |
| `@opencode/ai` 层的音视频编码扩展说明 | [`packages/ai/CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/CHANGELOG.md#L13-L28) | 13-18, 22-23, 26, 28 |
| 实验性语音合成与转写：路由契约（`v2.6.4` 更新了转写端点说明） | [`packages/protocol/src/groups/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/generate.ts#L73-L103) | 73-103 |
| `SpeechRequest` / `TranscriptionRequest` / `TranscriptionResult` Schema（`v2.6.4` 起转写请求多一个可选 `images`） | [`packages/schema/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/generate.ts#L172-L242) | 172-242 |
| 对话模型转写路径 `transcribeWithLanguageModel`（`timestamps` / `images` 校验、系统提示、`content-filter` 报错） | [`packages/core/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/generate.ts#L304-L400) | 304-400 |
| `transcription` 入口：音频 / 图片前置校验与三类模型分流 | [`packages/core/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/generate.ts#L402-L470) | 402-470 |
| 语音合成（流式音频）与音频格式映射 `speechTypes` | [`packages/core/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/generate.ts#L472-L506) / [`L78-L85`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/generate.ts#L78-L85) | 472-506, 78-85 |
| `Model.supportsAudio()` / `Model.supportsImage()` | [`packages/core/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/model.ts#L430-L436) | 430-436 |
| `Model.Ref`（含 `variant`）与模型类型枚举 | [`packages/schema/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/model.ts#L20-L44) / [`L67`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/model.ts#L67) | 20-44, 67 |
| `v2.6.4` 更新日志：转写端点扩展 | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L22) | 22 |
| Desktop Hex 语音听写（快捷键、按住说话、依赖 Hex） | [`packages/desktop/features/dictation/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/features/dictation/src/lib.rs#L1-L47) | 1-21, 47 |
| 桌面端：粘贴图片时在选区末尾插入 `@` 引用，不覆盖选中文字 | [`packages/desktop/apps/desktop/src/shell/view/composer.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/shell/view/composer.rs#L63-L73) | 63-73 |
| 桌面端：消息预览内联上限 `INLINE_MAX = 4 * 1024` 与用户附件指纹刷新 | [`preview.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-kit/src/model/preview.rs#L42) / [`stamps.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/shell/view/session/stamps.rs#L610-L634) | 42, 610-634 |
| `v2.6.4` 更新日志：粘贴不覆盖选区、大于 4 KiB 的图片附件跨重载保留 | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L86) / [`L89`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L89) | 86, 89 |
| Desktop `v2.6.5` 粘贴图片时的内联大小限制与路径暂存 | [`session-view/src/composer/attachments.rs`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/desktop/crates/session-view/src/composer/attachments.rs#L225-L267) · [`session/composer/attachments.rs`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/desktop/apps/desktop/src/session/composer/attachments.rs#L130-L176) | 225-267, 130-176 |
| 听写默认快捷键 `mod+shift+m` | [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L280) | 280 |
| `artifacts` 与 `rich_media` 特性开关注册表 | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/config/flag.ts#L10-L62) | 10-62 |
| TUI 特性开关读取（`OPENCODE_FLAGS` 与 TUI 配置） | [`packages/tui/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/config/flag.ts#L7-L29) | 7-29 |
| Artifacts 核心服务、本地 Provider 与内联限制 | [`packages/core/src/artifact.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/artifact.ts#L40-L87) / [`255-306`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/artifact.ts#L255-L306) / [`653-668`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/artifact.ts#L653-L668) / [`876-878`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/artifact.ts#L876-L878) | 40-87, 255-306, 653-668, 876-878 |
| 4 个 Artifact 内置工具与目录体积上限 | [`packages/core/src/tool/plugin/artifact.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/artifact.ts#L188-L301) / [`325-326`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/artifact.ts#L325-L326) | 188-301, 325-326 |
| `artifact_publish` 显式权限白名单 | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/permission/policy.ts#L58-L67) | 58-67 |
| OpenCode Console Artifact Provider 实现 | [`packages/core/src/plugin/provider/opencode-artifacts.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/opencode-artifacts.ts#L89-L143) | 89-143 |

**关键常量**：
- `MAX_MEDIA_INGEST_BYTES = 20 * 1024 * 1024`：`read` 工具读取单个媒体文件的体积上限（20 MiB）
- `AUDIO_APIS = Set(["generate-content", "interactions", "responses"])` / `VIDEO_APIS = Set(["generate-content", "interactions"])`：v2.6.4 允许传输音频 / 视频的协议白名单
- `IMAGE_BYTES_TRIGGER = 25 MiB` / `IMAGE_BYTES_TARGET = 15 MiB`：图片内联预算双阈值
- `AUDIO_VIDEO_TRIGGER = { bytes: 60 MiB, count: 4 }` / `AUDIO_VIDEO_TARGET = { bytes: 30 MiB, count: 2 }`：音视频合并内联预算双阈值
- `MAX_MEDIA_RECOVERIES = 4`：单步自动裁剪媒体重试次数上限
- `MAX_INPUT_BYTES = 20 * 1024 * 1024` / `DOWNLOAD_TIMEOUT = 30s` / `GENERATE_TIMEOUT = 30m`：`generate_image` 输入大小、远程下载与生成超时上限
- `generate_image` 参考图上限 `Schema.isMaxLength(16)`；输出扩展名表 `EXTENSIONS` 覆盖 10 种格式
- `INTERVAL = 5s` / `DEADLINE = 2h` / `RETENTION = 24h`：视频任务轮询间隔、截止时间与记录保留期
- `MAX_HISTORY_ENTRIES = 50` / `PROMPT_MEDIA_GRACE_MS = 24h`：TUI 历史条目上限与落盘媒体孤儿文件清理保护期
- `explicitActions = ["artifact_publish"]`：不受全局 `"permission": "allow"` 自动放行的显式审批动作
- `composer.script.cancel = ctrl+d`：Jobs 面板取消所选任务的默认键位
- `HOLD = 0.3s`：Desktop 听写「按住说话」的判定阈值

**关键函数**：
- `SessionModelRequest.boundMedia()`：按默认与动态学到的上下限裁剪旧内联媒体，保持 Prompt Cache 稳定
- `MediaLimit.parseMediaCountLimit()` / `recordCountFailure()` / `recordPayloadFailure()`：从厂商拒收报错中学习数量和字节上限
- `Pdf.needsPassword()`：发送前解析 PDF `/Encrypt` 字典，精准拦截需要打开密码的文件
- `persistablePrompt()` / `prunePromptMedia()`：将粘贴的图片/视频按 SHA-256 落盘到 `prompt-media/` 并自动回收孤儿文件
- `ImageGenerateTool.Input`：`generate_image` 的入参 Schema，含 `images`（1–16）、`aspect`、`resolution`
- `VideoGeneration.videoPath()`：多输出文件的命名规则（第 1 个用原路径，其后加 `-1`、`-2`…）
- `usableImage()` / `usableChat()` / `isChat()`：Copilot 插件把账号 `/models` 里的图像模型与聊天模型分开判定，Auto 路由和标题生成只用 `isChat` 过滤后的聊天模型
- `routeFor(modelID, advertised, root)`：Copilot 的协议路由；`images` 端点使用 `openai-compatible/images` 包，`baseURL` 为 `<root>/v1`
- `transcribeWithLanguageModel()`：`v2.6.4` 的对话模型转写路径，负责 `timestamps` / `images` 校验、系统提示与 `content-filter` 报错
- `insert_pasted_image_mention()`：桌面端粘贴图片时在选区末尾插入 `@` 引用，保留选中的文字
- `VideoGeneration.toJobProgress()` / `formatVideoMessage()`：把视频任务状态转成 Job 进度与阶段文字
- `listedJobs()` / `jobLabel()` / `jobProgress()` / `busyCounts()`：TUI 对脚本与媒体任务的筛选、标签、进度与计数

</details>
