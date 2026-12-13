---
title: "2.1d 多模态对话与交互式发布：图片、音视频、原生生图与 Artifacts | OpenCode 教程"
subtitle: 图片、音视频、原生生图与 Artifacts 一站掌握
course: OpenCode 中文实战课
stage: 第二阶段
lesson: "2.1d"
duration: 28 分钟
practice: 15 分钟
level: 新手
description: 学会在 OpenCode 中粘贴截图与引用本地图片、用 Gemini 原生 API 读取音视频、理解自动媒体防超限恢复与加密 PDF 拦截、掌握 TUI 媒体查看器快捷键、调用原生 generate_image 生图，以及开启交互式 Artifacts 一键发布可浏览网页。
tags:
  - 多模态
  - 图片
  - 音视频
  - 剪贴板
  - Linux
  - 原生生图
  - Artifacts
prerequisite:
  - 2.1c AI 的基础工具
---

# 2.1d 多模态对话与交互式发布（图片、音视频、原生生图与 Artifacts）

> 💡 **新手进阶**：从截图排错、音视频分析，到原生画图和一键发布交互网页，把 OpenCode 的多模态能力一次用全。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/2-daily/01d-images-notes.mini.webp" 
     alt="使用图片与 AI 对话学霸笔记" 
     data-zoom-src="/images/2-daily/01d-images-notes.webp" width="1200" height="670" decoding="async" fetchpriority="high" />

---

## 学完你能做什么

- 把屏幕截图直接粘贴给 AI 分析，或引用本地图片、PDF、音频和视频文件
- 在 Linux（X11 / Wayland）上配好剪贴板图片粘贴，并掌握 6 关排障流程
- 了解 OpenCode 的媒体预算机制、超限自动恢复机制，以及发送前的加密 PDF 拦截
- 用 TUI 媒体查看器快捷键缩放图片、逐帧看视频，并理解粘贴图片落盘的历史优化
- 调用原生图片生成工具 `generate_image`（文生图与图生图）及自定义默认生图模型
- 开启交互式 Artifacts，理解 `experimental.artifacts` 开关与 `artifact_publish` 显式发布权限

---

## 你现在的困境

- 遇到报错想截图给 AI 看，不知道怎么发；或者 Linux 上按 `Ctrl+V` 粘贴图片没反应
- 想让 AI 听一段会议录音、看一段录屏复现 Bug，不知道哪些格式和接口能直接读取
- 连续贴了十几张截图或大文件后担心把上下文撑爆、整场对话卡死
- 每次要配图或做交互式原型，都要切去外部工具折腾半天

---

## 什么时候用这一招

| 场景 | 例子 |
|------|------|
| 分析报错 | 截图错误弹窗，直接 `Ctrl+V` 让 AI 定位原因 |
| 界面审查 | 传设计稿或产品原型，让 AI 提布局和样式建议 |
| OCR 与文档解析 | 截图网页或引用本地 PDF，提取表格与文字 |
| 音视频理解 | 用 Gemini 原生 API 直接读取录音或录屏，总结问题与复现步骤 |
| 原生生图与改图 | 在对话里直接调用 `generate_image` 生成封面、图标或基于参考图修改 |
| 交互式发布 | 开启 Artifacts，把 HTML / 图表 / 小工具一键发布成可点击预览的页面 |

---

## 🎒 开始前的准备

- [ ] 完成了 [2.1c AI 的基础工具](./01c-basic-tools)
- [ ] 使用支持多模态输入的模型（如 GPT-5.2、Claude 4.6、Gemini 3.1、Kimi K2.5 等）
- [ ] 需要直接分析音频/视频时，接入 **Google Gemini 原生 API**
- [ ] Linux 用户：确认是否安装了剪贴板工具（第 2 步有检查方法）

::: warning 模型支持情况
不是所有模型都能看懂图片，更不是所有接口都支持音视频：

- **图片理解**：国际模型如 GPT-5.2、Claude 4.6、Gemini 3.1 支持图片；国内模型中 **Kimi K2.5** 支持图片，GLM-5、MiniMax 2.5、DeepSeek、豆包、通义千问等文本模型不支持。如果模型不支持，OpenCode 会在发送前拦截并提示错误。
- **音频与视频理解**：在 OpenCode `v2.5.1` 中，仅支持使用 **Gemini 原生协议**（`generate-content` / `interactions`）且具备对应模态能力的模型；经过 OpenAI Chat 兼容中转路由的 Gemini 模型无法直接发送音视频。
:::

---

## 核心思路

OpenCode 的多模态能力可以分成「**输入给 AI 看**」和「**让 AI 产出来**」两条线：

1. **多模态输入（看图、读 PDF、听音看视频）**：
   - **粘贴截图**（最常用）：截图后直接 `Ctrl+V`
   - **引用本地文件**：用 `@文件路径`、粘贴路径，或让 AI 调用 `read` 工具直接读取图片、PDF、音频和视频
   - **底层保护**：发送前自动校验格式与加密 PDF，超限时自动裁剪历史里最旧的内联媒体，保证会话不崩
2. **多模态输出（生图与交互式发布）**：
   - **原生生图**：接入任意支持生图的 Provider 后自动激活 `generate_image`（以及支持视频模型时的 `generate_video`），后台异步生成
   - **交互式 Artifacts**：开启 `experimental.artifacts` 后，AI 可用内置工具打包发布可交互的 HTML / Markdown / 前端页面

输入框里粘贴的媒体会按类型显示为 `[Image 1]`、`[PDF 1]`、`[Video 1]`（SVG 显示为 `[SVG: 文件名]`）等虚拟标记，删掉标记即取消发送。

---

## 跟我做

### 第 0 步：各平台截图方法

不同系统的截图快捷键不同，先找到适合你的方式：

| 系统 | 区域截图 | 全屏截图 | 窗口截图 |
|------|---------|---------|---------|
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

除了截图和本地图片，OpenCode `v2.5.1` 的内置 `read` 工具还能按文件内容魔数（magic bytes）直接识别并读取 **PDF、音频和视频文件**，不再只能靠外部转文字工具中转。

### 支持的音视频格式与单文件限制

当你让 AI 读取本地音频或视频（例如输入「听一下 `recordings/standup.mp3` 并整理待办」或「看一下 `demo/bug.mp4` 里的报错界面」）时，`read` 工具会校验文件头类型和体积：

| 类别 | 支持的 MIME 类型 / 常见格式 | 单文件读取上限 |
|------|---------------------------|---------------|
| **图片与文档** | `image/png`、`image/jpeg`、`image/gif`、`image/webp`、`application/pdf` | **20 MiB** |
| **音频（7 种）** | `audio/wav`（WAV）、`audio/mpeg`（MP3）、`audio/aiff`（AIFF）、`audio/aac`（AAC）、`audio/ogg`（OGG）、`audio/flac`（FLAC）、`audio/mp4`（M4A） | **20 MiB** |
| **视频（8 种）** | `video/mp4`（MP4）、`video/mpeg`（MPEG）、`video/quicktime`（MOV）、`video/x-msvideo`（AVI）、`video/x-flv`（FLV）、`video/webm`（WebM）、`video/x-ms-wmv`（WMV）、`video/3gpp`（3GP） | **20 MiB** |

超过 **20 MiB**（`MAX_MEDIA_INGEST_BYTES`）的媒体文件会被 `read` 工具直接拒绝并提示超出读取上限，避免内存与请求体失控。

### Gemini 原生 API 支持要求

::: warning 为什么同样叫 Gemini，换个中转站就读不了音视频？
OpenCode 在发送请求前会检查当前模型使用的底层协议（`AUDIO_VIDEO_APIS`）。在 `v2.5.1` 中，只有 **Gemini 原生协议**（`generate-content` 和 `interactions`）允许携带音频和视频流。

如果你通过 OpenAI Chat 兼容接口（如某些聚合中转站）调用 Gemini，哪怕模型列表里标着支持音频或视频，OpenCode 也会在发包前主动把该媒体替换为错误提示文本（如 `this model does not support audio input` 或 `this model does not support video input`），防止接口报错把后续所有对话轮次一起卡死。
:::

另外，如果使用的是 **xAI** 模型，图片格式也只放行 `image/png`、`image/jpeg`、`image/webp`（不支持 GIF 等格式），避免被上游直接拒收。

### 默认内联媒体预算机制

多轮对话里不断贴图或读视频，请求体会越滚越大。OpenCode 内置了「**双阈值裁剪（Trigger → Target）**」媒体预算，会在发给模型前自动把最旧的媒体替换成占位提示，只保留最新的：

| 媒体分组 | 触发阈值（Trigger） | 裁剪目标（Target） | 说明 |
|---------|-------------------|------------------|------|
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
|------|-----------|------|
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
|--------|------|
| `←` / `→`（或 `[` / `]`、`PageUp` / `PageDown`） | 上一张 / 下一张媒体 |
| `p` | 切换为画中画（Picture-in-Picture，仅视频） |
| `Esc` / `q` / `Ctrl+C` | 先关闭详情或帮助面板，再按退出查看器 |

**画面与缩放（View）**

| 快捷键 / 操作 | 功能 |
|--------------|------|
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
|--------------|------|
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

### 参数、大小与格式限制

在对话里直接用自然语言提要求即可（例如：「帮我画一张 16:9 的扁平风终端图标，保存到 `assets/icon.png`」或「基于 `draft.png` 把背景改成深色」）。AI 调用 `generate_image` 时的核心参数与硬性限制如下：

| 项目 | 源码实测规格（v2.5.1） |
|------|----------------------|
| **工具名** | `generate_image` |
| **必填参数** | `prompt`（描述画面主题、风格、构图或修改要求） |
| **可选参数** | `images`（参考图/编辑原图）、`model`（显式指定模型）、`path`（保存路径） |
| **输入参考图数量** | 每次 **1–8 张**（支持本地路径或 `http(s)://` URL；下载 URL 受 `webfetch` 权限控制，下载超时 **30 秒**） |
| **单张参考图大小上限** | **20 MiB**（`MAX_INPUT_BYTES`，本地与远程 URL 均适用） |
| **支持的输入格式** | **PNG、JPEG、WebP、GIF**（按文件内容魔数检测，非扩展名猜测） |
| **输出格式与路径** | 每次生成 1 张；按返回字节的真实格式自动校正扩展名为 `.png` / `.jpg` / `.webp` / `.gif`；不传 `path` 时默认保存到 OpenCode 全局临时目录下的 `images/<sessionID>/`（`<Global.tmp>/images/<sessionID>/`） |
| **执行方式与超时** | **后台异步任务（Background Job）**，调用后立即返回任务 ID，不阻塞你继续聊天；单次生成超时 **30 分钟**，完成后自动推送保存路径通知 |

::: tip 顺带一提：原生视频生成 `generate_video`
如果你连接的 Provider 同时提供视频生成模型，OpenCode 还会自动注册同架构的 `generate_video` 工具（可通过 `experimental.video_generate` 配置默认模型或设为 `false` 关闭）。它同样走后台任务，支持首尾帧（`start` / `end`）、参考素材（`references`，单文件上限 **100 MiB**）、时长、画幅比例、分辨率与配音开关；后台服务每 **5 秒**轮询一次状态，任务最长截止时间 **2 小时**，完成后记录保留 **24 小时**并把视频写入工作区。
:::

---

## 交互式 Artifacts 简介与开启方式

如果你让 AI 写了一个数据看板、交互式计算器、算法演示或带样式的报告，光在终端看源码不够直观。**交互式 Artifacts** 可以让 AI 直接把前端文件打包发布成一个可点击访问的实时网页。

### 如何开启 Artifacts

在 OpenCode `v2.5.1` 的正式发布版中，Artifacts 属于实验功能，默认关闭（本地 / dev 构建默认开启）。开启方式二选一：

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
|--------|------|---------|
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
- [ ] 知道直接读取音频/视频需要 20 MiB 以内且使用 Gemini 原生 API
- [ ] 了解媒体超限时 OpenCode 会自动裁剪最旧内联媒体并拦截加密 PDF
- [ ] 记住用 `<leader>i` 打开媒体预览，以及 `f` / `+` / `-` / `Space` / `,` / `.` 等常用查看器快捷键
- [ ] 知道原生生图工具名叫 `generate_image`，以及开启 Artifacts 需要 `experimental.artifacts: true`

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

**原因**：你用的模型不支持图片输入。

**支持图片的模型**：

| 提供商 | 支持图片的模型 |
|--------|---------------|
| OpenAI | GPT-5.2、GPT-5 |
| Anthropic | Claude Opus 4.6、Claude Sonnet 4.6 |
| Google | Gemini 3.1 Pro / Flash（原生 API 还支持音频与视频） |
| 月之暗面 | **Kimi K2.5**（国内首推） |

::: warning 国内模型注意
- **Kimi K2.5**：✅ 支持图片
- **智谱 GLM-5、MiniMax 2.5、DeepSeek、豆包、通义千问**：❌ 不支持图片

如果你用国产模型，建议选择 **Kimi K2.5**。
:::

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
|------|------|------|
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

---

## 本课小结

你学会了：
1. **图片输入与跨平台排障**：各平台截图快捷键、`Ctrl+V` 粘贴、`@` 引用本地文件、Linux 安装 `xclip` / `wl-clipboard` 及 6 关排障法。
2. **音视频直接读取与媒体预算**：`read` 工具支持 7 种音频 + 8 种视频（单文件 ≤ 20 MiB），v2.5.1 仅通过 Gemini 原生协议发送；内置图片（25 MiB → 15 MiB）与音视频（60 MiB / 4 个 → 30 MiB / 2 个）双阈值预算保护 Prompt Cache。
3. **自动超限恢复与安全拦截**：触发 `media-limit` / `payload-too-large` 时单步自动裁剪重试最多 4 次，发包前自动拦截需要打开密码的加密 PDF。
4. **TUI 媒体查看器与历史瘦身**：`<leader>i` 预览媒体，支持缩放、逐帧播放和画中画；粘贴的媒体按 SHA-256 落盘到 `prompt-media/`，历史文件只留路径引用，孤儿文件超 24 小时自动清理。
5. **原生生图与交互式 Artifacts**：接入生图模型自动提供 `generate_image`（后台异步、1–8 张参考图、单张 ≤ 20 MiB）；配置 `experimental.artifacts: true` 解锁 4 个 Artifact 工具，外发受 `artifact_publish` 显式权限保护。

---

## 相关课程

- [2.1c AI 的基础工具](./01c-basic-tools) - 了解 `read` 等核心内置工具的完整用法
- [2.3 常用快捷键推荐](./03-shortcuts) - 熟悉 Leader 键和日常高频操作
- [5.1a 配置基础](/5-advanced/01a-config-basics) - 掌握 `opencode.json` 与 `experimental` 配置项写法
- [5.5 权限管控](/5-advanced/05-permissions) - 精细控制 `generate_image` 与 `artifact_publish` 权限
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

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
|-----|---------|------|
| 音视频 MIME 支持清单（7 音频 + 8 视频） | [`packages/core/src/mime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mime.ts#L58-L76) | 58-76 |
| `read` 工具媒体识别与 20 MiB 读取上限 | [`packages/core/src/tool/read-filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/read-filesystem.ts#L14-L21) / [`134-146`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/read-filesystem.ts#L134-L146) | 14-21, 134-146 |
| `read` 工具媒体返回模型内容封装 | [`packages/core/src/tool/plugin/read.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/read.ts#L376-L397) | 376-397 |
| 媒体预算常量、Gemini 协议检查与加密 PDF 拦截 | [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/model-request.ts#L53-L60) / [`151-206`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/model-request.ts#L151-L206) / [`359-424`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/model-request.ts#L359-L424) | 53-60, 151-206, 359-424 |
| 自动媒体数量/载荷上限学习与路由记忆 | [`packages/core/src/session/media-limit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/media-limit.ts#L44-L164) | 44-164 |
| 单步最多 4 次媒体恢复与压缩清理上限 | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/llm.ts#L47-L47) / [`382-393`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/llm.ts#L382-L393) / [`459-465`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/llm.ts#L459-L465) | 47, 174, 302, 382-393, 459-465 |
| 流启动前 `media-limit` / `payload-too-large` 拦截重试 | [`packages/core/src/session/runner/step.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/step.ts#L243-L272) | 243-272 |
| 加密 PDF 打开密码检测（R2–R6 与公钥） | [`packages/core/src/pdf.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/pdf.ts#L12-L48) | 12-48 |
| TUI 剪贴板图片与文本读取适配 | [`packages/tui/src/clipboard.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/clipboard.ts#L13-L53) | 13-53 |
| TUI 媒体查看器快捷键与播放/缩放实现 | [`packages/tui/src/component/media/viewer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/media/viewer.tsx#L31-L66) / [`247-301`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/media/viewer.tsx#L247-L301) | 31-66, 247-301 |
| 媒体查看器与画中画默认快捷键定义 | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L123-L123) / [`204`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L204-L204) / [`211`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L211-L211) / [`310-312`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L310-L312) | 123, 204, 211, 310-312 |
| 粘贴图片/视频 SHA-256 落盘与 24h 自动清理 | [`packages/tui/src/prompt/history.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/prompt/history.tsx#L138-L239) | 138-239 |
| 本地粘贴附件 20 MiB 上限与回读发送 | [`packages/tui/src/component/prompt/local-attachment.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/local-attachment.ts#L6-L7) / [`110-131`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/local-attachment.ts#L110-L131) | 6-7, 110-131 |
| 原生图片生成工具 `generate_image` 实现 | [`packages/core/src/tool/plugin/image-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/image-generate.ts#L27-L73) / [`237-265`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/image-generate.ts#L237-L265) / [`326-390`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/image-generate.ts#L326-L390) | 27-73, 237-265, 326-390 |
| `experimental.image_generate` 与 `video_generate` 配置 Schema | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/experimental.ts#L29-L60) | 29-60 |
| 后台视频生成服务（轮询、截止与保留期） | [`packages/core/src/video-generation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/video-generation.ts#L35-L44) | 35-44 |
| `artifacts` 与 `rich_media` 特性开关注册表 | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/flag.ts#L10-L50) | 10-50 |
| Artifacts 核心服务、本地 Provider 与内联限制 | [`packages/core/src/artifact.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/artifact.ts#L40-L87) / [`255-306`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/artifact.ts#L255-L306) / [`653-668`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/artifact.ts#L653-L668) / [`876-878`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/artifact.ts#L876-L878) | 40-87, 255-306, 653-668, 876-878 |
| 4 个 Artifact 内置工具与目录体积上限 | [`packages/core/src/tool/plugin/artifact.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/artifact.ts#L188-L301) / [`325-326`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/artifact.ts#L325-L326) | 188-301, 325-326 |
| `artifact_publish` 显式权限白名单 | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission/policy.ts#L58-L67) | 58-67 |
| OpenCode Console Artifact Provider 实现 | [`packages/core/src/plugin/provider/opencode-artifacts.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/opencode-artifacts.ts#L89-L143) | 89-143 |

**关键常量**：
- `MAX_MEDIA_INGEST_BYTES = 20 * 1024 * 1024`：`read` 工具读取单个媒体文件的体积上限（20 MiB）
- `AUDIO_VIDEO_APIS = Set(["generate-content", "interactions"])`：v2.5.1 允许传输音视频的 Gemini 原生协议集合
- `IMAGE_BYTES_TRIGGER = 25 MiB` / `IMAGE_BYTES_TARGET = 15 MiB`：图片内联预算双阈值
- `AUDIO_VIDEO_TRIGGER = { bytes: 60 MiB, count: 4 }` / `AUDIO_VIDEO_TARGET = { bytes: 30 MiB, count: 2 }`：音视频合并内联预算双阈值
- `MAX_MEDIA_RECOVERIES = 4`：单步自动裁剪媒体重试次数上限
- `MAX_INPUT_BYTES = 20 * 1024 * 1024` / `DOWNLOAD_TIMEOUT = 30s` / `GENERATE_TIMEOUT = 30m`：`generate_image` 输入大小、远程下载与生成超时上限
- `MAX_HISTORY_ENTRIES = 50` / `PROMPT_MEDIA_GRACE_MS = 24h`：TUI 历史条目上限与落盘媒体孤儿文件清理保护期
- `explicitActions = ["artifact_publish"]`：不受全局 `"permission": "allow"` 自动放行的显式审批动作

**关键函数**：
- `SessionModelRequest.boundMedia()`：按默认与动态学到的上下限裁剪旧内联媒体，保持 Prompt Cache 稳定
- `MediaLimit.parseMediaCountLimit()` / `recordCountFailure()` / `recordPayloadFailure()`：从厂商拒收报错中学习数量和字节上限
- `Pdf.needsPassword()`：发送前解析 PDF `/Encrypt` 字典，精准拦截需要打开密码的文件
- `persistablePrompt()` / `prunePromptMedia()`：将粘贴的图片/视频按 SHA-256 落盘到 `prompt-media/` 并自动回收孤儿文件

</details>
