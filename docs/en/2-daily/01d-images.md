---
title: "Multimodal AI: Images, Video & Artifacts | OpenCode Tutorial"
subtitle: "Master images, audio/video, native image generation, and Artifacts in one guide"
course: "OpenCode Practical Course"
stage: "Stage 2"
lesson: "2.1d"
duration: "28 minutes"
practice: "15 minutes"
level: "Beginner"
description: "Learn multimodal chat in OpenCode: paste screenshots, read audio/video via Gemini API, use the TUI media viewer, generate images, and publish live Artifacts."
tags:
  - "Multimodal"
  - "Images"
  - "Audio & Video"
  - "Clipboard"
  - "Linux"
  - "Image Generation"
  - "Artifacts"
prerequisite:
  - "2.1c AI's Basic Tools"
---

# 2.1d Multimodal Conversations & Interactive Publishing (Images, Audio/Video, Native Image Generation & Artifacts)

> 💡 **Beginner Deep Dive**: From screenshot debugging and audio/video analysis to native image generation and one-click interactive web pages, get the most out of OpenCode's multimodal capabilities in one lesson.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/2-daily/01d-images-notes.mini.webp"
     alt="Using Images in AI Conversations Study Notes"
     data-zoom-src="/images/2-daily/01d-images-notes.webp" width="1200" height="670" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Paste screenshots directly for AI analysis, or reference local images, PDFs, audio, and video files
- Configure clipboard image pasting on Linux (X11 / Wayland) and master a 6-step troubleshooting workflow
- Understand OpenCode's inline media budgets, automatic overflow recovery, and pre-send encrypted PDF blocking
- Use TUI Media Viewer shortcuts to zoom images and step through videos frame by frame, and understand how pasted media is persisted to disk for lean prompt history
- Invoke the native `generate_image` tool (text-to-image and image-to-image) and configure a default image generation model
- Enable interactive Artifacts, understand the `experimental.artifacts` flag, and manage the explicit `artifact_publish` permission

---

## Challenges You Might Face

- You hit an error and want to send a screenshot to AI, but aren't sure how—or pressing `Ctrl+V` on Linux does nothing
- You want AI to listen to a meeting recording or watch a bug repro screencast, without knowing which formats and APIs are supported directly
- You worry that pasting a dozen screenshots or large files will blow up your context window and stall the entire conversation
- Every time you need an illustration or interactive prototype, you have to jump out to external tools

---

## When to Use This

| Scenario | Example |
| --- | --- |
| Error debugging | Capture an error dialog and press `Ctrl+V` so AI can pinpoint the root cause |
| UI review | Share design mockups or product prototypes for layout and styling feedback |
| OCR & document parsing | Screenshot a webpage or reference a local PDF to extract tables and text |
| Audio & video analysis | Read recordings or screencasts directly via the Gemini native API to summarize issues and repro steps |
| Native image generation & editing | Call `generate_image` in chat to create covers, icons, or edits based on reference images |
| Interactive publishing | Enable Artifacts to publish HTML, charts, or mini-apps as live, clickable web pages |

---

## 🎒 Before You Start

- [ ] Completed [2.1c AI's Basic Tools](/en/2-daily/01c-basic-tools)
- [ ] Using a model with multimodal input support (e.g., GPT-5.2, Claude 4.6, Gemini 3.1, Kimi K2.5)
- [ ] Connected to the **Google Gemini native API** if you plan to analyze audio or video directly
- [ ] Linux users: Confirm whether a clipboard utility is installed (checked in Step 2)

::: warning Model Support
Not every model can understand images, and even fewer endpoints support audio and video:

- **Image understanding**: International models such as GPT-5.2, Claude 4.6, and Gemini 3.1 support images. Among Chinese models, **Kimi K2.5** supports images, whereas text-only models such as GLM-5, MiniMax 2.5, DeepSeek, Doubao, and Qwen do not. If your active model does not support images, OpenCode blocks the request before sending and reports an error.
- **Audio & video understanding**: In OpenCode `v2.5.1`, only models using the **Gemini native protocol** (`generate-content` / `interactions`) with the required modality capabilities are supported. Gemini models routed through OpenAI Chat-compatible proxies cannot receive audio or video directly.
:::

---

## Core Concepts

OpenCode's multimodal capabilities follow two tracks—**giving AI multimodal input** and **letting AI produce multimodal output**:

1. **Multimodal Input (Images, PDFs, Audio & Video)**:
   - **Paste screenshots** (most common): Take a screenshot and press `Ctrl+V`
   - **Reference local files**: Use `@filepath`, paste a file path, or let AI call the `read` tool directly on images, PDFs, audio, and video
   - **Built-in safeguards**: Automatically validates formats and blocks encrypted PDFs before sending, and trims the oldest inline media on overflow so your session stays healthy
2. **Multimodal Output (Image Generation & Interactive Publishing)**:
   - **Native image generation**: Connecting any provider with an image-generation model automatically enables `generate_image` (as well as `generate_video` when a video model is available), running asynchronously in the background
   - **Interactive Artifacts**: Enabling `experimental.artifacts` gives AI built-in tools to package and publish interactive HTML, Markdown, or web app pages

Media pasted into the prompt input renders as virtual tokens by type—such as `[Image 1]`, `[PDF 1]`, `[Video 1]` (or `[SVG: filename]` for SVGs). Deleting the token cancels sending that attachment.

---

## Follow Along

### Step 0: How to Take Screenshots on Each Platform

Screenshot shortcuts vary by operating system—pick the one that matches yours:

| OS | Region Screenshot | Full Screen | Window Screenshot |
| --- | --- | --- | --- |
| **Windows** | `Win + Shift + S` | `PrtScn` | `Alt + PrtScn` |
| **macOS** | `Cmd + Shift + 4` | `Cmd + Shift + 3` | `Cmd + Shift + 4`, then press `Space` |
| **Linux (GNOME)** | `PrtScn` (select region) | `PrtScn` | `Alt + PrtScn` |
| **Linux (KDE)** | `Meta + Shift + S` | `PrtScn` | `Meta + PrtScn` |

::: tip Where do screenshots go?
- **Windows**: Copied to the clipboard, with a preview popup in the bottom-right corner
- **macOS**: Saved to the Desktop by default; press `Ctrl + Cmd + Shift + 4` to copy directly to the clipboard
- **Linux**: Depends on your desktop environment—usually copied directly to the clipboard or shown in a save dialog
:::

---

### Step 1: Capture and Paste

**Action**
1. Take a screenshot using the table above (region capture is recommended to include only what matters)
2. Return to the OpenCode input box
3. Press `Ctrl+V`

**What you should see**
- An `[Image 1]` token appears in the input box
- You can type descriptive text before or after the token

```
┌───────────────────────────────────────────────────┐
│  Please help me analyze this error [Image 1]      │
└───────────────────────────────────────────────────┘
```

**Why it works**  
OpenCode's clipboard adapter automatically prioritizes reading `image/png` data from the system clipboard, converts it to base64, and inserts a virtual token into the prompt input.

---

### Step 2: Install a Clipboard Tool on Linux (If Needed)

**When you need this step**  
If pressing `Ctrl+V` does **not** insert `[Image 1]` and you're on Linux, you need to install a clipboard utility.

**Why**  
Linux display protocols (X11 / Wayland) rely on an external CLI utility to read image data from the system clipboard.

**Action**

First, check your display server type:
```bash
echo $XDG_SESSION_TYPE
```

Then install the matching tool:

::: code-group

```bash [X11 (outputs x11)]
sudo apt install xclip
# or
sudo apt install xsel
```

```bash [Wayland (outputs wayland)]
sudo apt install wl-clipboard
```

:::

::: tip xsel as an alternative
If `xclip` isn't available on your system, `xsel` works as an X11 fallback.
:::

**Restart OpenCode** after installing, then try `Ctrl+V` again.

**What you should see**
- `Ctrl+V` pastes images reliably once installed
- `[Image 1]` appears in the input box

---

### Step 3: Reference Local Image Files

**Action**
1. Type `@` in the input box
2. Select the image path from the suggestions, or type the path directly
3. Press `Enter` to confirm

Or even simpler:
1. Copy the image file's full path from your file manager (or drag the file into the terminal)
2. Paste the path into the OpenCode input box

**What you should see**
- With `@` completion, an `@filepath` reference token appears in the input box
- When pasting or dragging a local file path directly, images appear as `[Image 1]` (PDFs as `[PDF 1]`, SVGs as `[SVG: filename]`, and videos as `[Video 1]` when `rich_media` is enabled). Supported formats include PNG, JPEG, GIF, WebP, AVIF, SVG, and PDF, with a **20 MiB** combined size limit per local paste operation.

---

### Step 4: Send and Review the AI's Response

**Action**
1. Add your question or context before/after `[Image 1]`
2. Press `Enter` to send

**What you should see**
- AI inspects the image and replies with its analysis
- For error screenshots, AI proposes actionable fixes
- For design mockups, AI offers concrete improvement suggestions

**Example conversation**

```
User: What does this error mean? [Image 1]

AI: This error indicates a missing module. Based on your screenshot, the issue is in...
```

---

### Step 5: Remove an Attached Image

**Action**
- Press `Backspace` or `Delete` in the input box to remove the `[Image 1]` token

**Why**  
Deleting the virtual token cancels the attachment—the underlying image data will not be sent with your message.

---

## Reading Audio & Video Files Directly

Beyond screenshots and local images, the built-in `read` tool in OpenCode `v2.5.1` inspects file magic bytes to natively recognize and read **PDF, audio, and video files**, eliminating the need for external transcription tools.

### Supported Audio/Video Formats & Per-File Limits

When you ask AI to inspect a local audio or video file (for example, *"Listen to `recordings/standup.mp3` and list the action items"* or *"Check the error screen in `demo/bug.mp4`"*), the `read` tool validates the file header and byte size:

| Category | Supported MIME Types / Common Formats | Single-File Read Limit |
| --- | --- | --- |
| **Images & Documents** | `image/png`, `image/jpeg`, `image/gif`, `image/webp`, `application/pdf` | **20 MiB** |
| **Audio (7 formats)** | `audio/wav` (WAV), `audio/mpeg` (MP3), `audio/aiff` (AIFF), `audio/aac` (AAC), `audio/ogg` (OGG), `audio/flac` (FLAC), `audio/mp4` (M4A) | **20 MiB** |
| **Video (8 formats)** | `video/mp4` (MP4), `video/mpeg` (MPEG), `video/quicktime` (MOV), `video/x-msvideo` (AVI), `video/x-flv` (FLV), `video/webm` (WebM), `video/x-ms-wmv` (WMV), `video/3gpp` (3GP) | **20 MiB** |

Media files larger than **20 MiB** (`MAX_MEDIA_INGEST_BYTES`) are rejected immediately by `read` with a size-limit error to prevent runaway memory usage and oversized request payloads.

### Gemini Native API Requirement

::: warning Why can't Gemini read audio or video through a third-party proxy?
Before sending a request, OpenCode checks the underlying protocol used by the active model (`AUDIO_VIDEO_APIS`). In `v2.5.1`, only the **Gemini native protocols** (`generate-content` and `interactions`) are allowed to transmit audio and video streams.

If you call Gemini via an OpenAI Chat-compatible endpoint (such as an aggregator proxy), even when the model catalog marks audio or video as supported, OpenCode proactively replaces the attachment with an error placeholder (such as `this model does not support audio input` or `this model does not support video input`) before sending—preventing upstream rejections from stalling every subsequent turn in the session.
:::

In addition, for **xAI** models, only `image/png`, `image/jpeg`, and `image/webp` are forwarded (formats like GIF are excluded) to avoid upstream rejection.

### Default Inline Media Budget

Repeatedly pasting images or reading videos across multi-turn conversations causes payloads to snowball. OpenCode enforces a **dual-threshold (Trigger → Target)** media budget that automatically replaces the oldest inline media with placeholder notices before calling the model, keeping the most recent ones intact:

| Media Group | Trigger Threshold | Target After Trimming | Notes |
| --- | --- | --- | --- |
| **Images** | Total exceeds **25 MiB** | Trimmed to **≤ 15 MiB** | Measured by base64-encoded character length |
| **Audio + Video (combined)** | Exceeds **60 MiB** or **4 items** | Trimmed to **≤ 30 MiB** and **≤ 2 items** | Combined with the image budget to stay within Gemini's 100 MB inline limit |

::: info 🤔 Why trim all the way from 25 MiB down to 15 MiB instead of dropping just one image?
This is a **cache-preserving headroom** strategy. Dropping one old image every time you add a new one mutates the message history prefix on every single turn—invalidating the provider's **Prompt Cache**, spiking latency, and increasing cost.

Leaving a buffer between Trigger and Target lets several consecutive turns add new images without rewriting the historical prefix, keeping cache hit rates high. Each evicted media item is replaced with an explicit notice telling AI not to fabricate details from memory and to re-read the file or ask the user to re-attach it if needed.
:::

---

## Automatic Media & Payload Overflow Recovery

Even when you stay under the default budgets above, model providers enforce different hard caps on attachment counts (max images or PDFs per request) and maximum HTTP payload sizes. OpenCode builds a fully automated **overflow recovery loop** into its session execution layer.

### 1. Automatic Trimming & Retry on Count or Payload Limits

If an upstream provider returns a **media count limit (`media-limit`)** or **payload too large (`payload-too-large`)** error before AI starts streaming output, OpenCode automatically recovers instead of aborting:

1. **Detect count limits (`MediaLimit`)**: Parses the provider's error text for the media kind (`image` / `pdf` / `video` / `audio`) and exact numeric limit (if no number is given, it halves the count from the failed request).
2. **Reserve 25% cache headroom**: Sets the newly learned limit as the trigger and sets the trim target to **75%** of that trigger (e.g., trimming to 15 when the cap is 20)—staying under the provider's cap while preserving Prompt Cache stability.
3. **Scoped limit memory**:
   - Explicit global per-request caps are remembered by route (`providerID/modelID/baseURL`), so other sessions on the same route reuse the limit immediately without hitting the error again;
   - Halved fallback values, per-turn/per-message caps, and total byte limits are scoped strictly to the current **session + route**, so switching models never penalizes the new model.
4. **Handle oversized payloads (`PayloadTooLarge`)**: Lowers the session's inline media byte trigger to `sentBytes - 1`, cuts the trim target in **half** (`Math.floor(trigger / 2)`), evicts older media, and retries.
5. **Up to 4 consecutive recoveries**: A single step attempts up to **4** automatic media-trimming recoveries (`MAX_MEDIA_RECOVERIES = 4`). If no trimmable media remains and the payload is still too large, OpenCode hands off to [Context Compaction](/en/5-advanced/20-compaction); once compaction completes, temporary session-scoped media limits are cleared automatically.

### 2. Pre-Send Encrypted PDF Blocking

Many PDFs require a password to open. Once a password-protected PDF enters session history, virtually every LLM API rejects every subsequent request in that conversation.

Before sending a request, OpenCode inspects each PDF's `/Encrypt` dictionary using its built-in `Pdf.needsPassword` check (covering standard R2–R4 RC4/MD5, R5–R6 AES-256, and public-key certificate encryption):

- **Copy/print restrictions only (no open password)**: Sent to the model normally with no false positives;
- **Requires a password or certificate to open**: Blocked before sending and replaced with a text notice (`the PDF is password protected`), so AI can ask you for an unencrypted copy without poisoning the entire session.

---

## TUI Media Viewer & Pasted Media History Optimization

### Opening the TUI Media Viewer

After pasting screenshots or reading videos in the terminal, you don't need to switch to a file manager—preview them full-screen right inside the TUI:

| Action | Default Shortcut | Behavior |
| --- | --- | --- |
| Preview draft attachments / session media | `<leader>i` (default: press `Ctrl+X`, release, then press `i`) | Prioritizes draft attachments when the input box has pending media (`prompt.images.view`); otherwise opens the current session's media gallery (`session.media.view`) |
| Picture-in-Picture play / pause | `<leader>p` | Plays or pauses video while docked in Picture-in-Picture (PiP) mode |
| Restore PiP to full screen | `<leader>o` | Expands a Picture-in-Picture video back to the full-screen viewer |

::: tip Enable the Full TUI Rich Media Viewer (`experimental.rich_media`)
The full-screen Media Viewer—complete with inline video playback, zoom & pan, filmstrip thumbnails, Picture-in-Picture (PiP), and attaching videos directly in the input box—is controlled by the `experimental.rich_media` feature flag. The TUI reads this flag from `OPENCODE_FLAGS` and `~/.config/opencode/cli.json` (not `opencode.json`). It is enabled by default in local/dev builds; to try it in release builds, add this to `~/.config/opencode/cli.json`:

```json
{
  "experimental": {
    "rich_media": true
  }
}
```

Or launch with `OPENCODE_FLAGS=rich_media opencode`. When disabled, `<leader>i` opens a lightweight image preview dialog (`←` / `→` to navigate, `Esc` to close). For more keybind customization, see [2.3 Essential Keyboard Shortcuts](/en/2-daily/03-shortcuts).
:::

### Media Viewer Shortcuts Cheat Sheet

Inside the full-screen `MediaViewer`, keyboard and mouse controls are grouped into three categories (press `?` anytime to toggle the built-in shortcut panel):

**Navigate**

| Shortcut | Action |
| --- | --- |
| `←` / `→` (or `[` / `]`, `PageUp` / `PageDown`) | Previous / next media item |
| `p` | Switch to Picture-in-Picture (video only) |
| `Esc` / `q` / `Ctrl+C` | Close the info or help panel first; press again to exit the viewer |

**View**

| Shortcut / Input | Action |
| --- | --- |
| `+` (or `=`) / `-` | Zoom in / out (1.5x steps; mouse scroll wheel also zooms around the cursor) |
| `f` | Cycle through **Fit → Fill → Actual size (100%)** |
| `r` | Reset zoom to Fit |
| `Shift+←` / `Shift+→` / `Shift+↑` / `Shift+↓` (or `↑` / `↓` when zoomed into an image) | Pan zoomed media |
| Left-click drag | Freely pan the canvas |
| `i` | Toggle media info panel (resolution, frame rate, audio track, file size, Kitty protocol status, zoom crop coordinates, file path) |
| `c` | Copy the current media file path |
| `?` | Toggle the keyboard shortcut help panel |

**Playback**

> The built-in player supports `MP4`, `MOV`, and `M4V` files using **H.264 video + AAC audio** (audio output is automatically muted in remote sessions).

| Shortcut / Input | Action |
| --- | --- |
| `Space` (or left-click frame) | Play / pause |
| `Shift+←` / `Shift+→` | Seek backward / forward **5 seconds** |
| `,` / `.` | Previous / next frame (frame-by-frame step, auto-pauses) |
| `0`–`9` | Jump directly to **0%–90%** of video progress |
| `↑` / `↓` | Adjust volume by **10%** increments |
| `m` | Mute / unmute |
| `l` | Toggle loop playback |

### Pasted Media Disk Persistence & History Optimization

Previously, sending screenshot prompts wrote raw base64 payloads into `prompt-history.jsonl`, bloating the file to tens of megabytes and making `↑` history recall noticeably sluggish.

OpenCode now includes dedicated disk persistence and cleanup:

1. **Lean history files**: When saving `prompt-history.jsonl` (retaining up to **50 entries**) and stashed drafts (`prompt-stash.jsonl`), OpenCode **no longer stores raw base64 bytes** for images or videos.
2. **Content-addressed deduplication**: Pasted images and videos are hashed with **SHA-256** and saved under the `prompt-media/` folder inside the TUI state directory. Identical screenshots are stored only once, and history entries keep only lightweight `file://` path references.
3. **Seamless history resend**: When you use `↑` / `↓` to recall an earlier prompt and resend it, the TUI automatically reads the media file back from disk and encodes it before sending.
4. **Automatic cleanup with a 24-hour grace period**: On TUI startup or as old history entries roll off, OpenCode scans `prompt-media/` and removes orphaned files no longer referenced by history or drafts—while keeping a **24-hour** modification-time grace window to avoid deleting draft images currently open in another terminal window.

---

## Native Image Generation: `generate_image`

Beyond letting AI inspect images, OpenCode also provides a built-in image generation and editing tool—**`generate_image`** (previously named `experimental_image_generate` in legacy configs, now standardized as `generate_image`).

### Enabling & Configuring a Default Model

**Works out of the box**: As soon as any connected provider exposes a model with `image` capability, OpenCode automatically registers `generate_image` without requiring any experimental flag.

To pin a default image-generation model (and optionally a `#variant`), configure `experimental.image_generate` in `opencode.json` (see [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) for config locations and merging rules):

```json
{
  "experimental": {
    "image_generate": {
      "model": "openai/gpt-image-1"
    }
  }
}
```

- Format `model` as `providerID/modelID`, optionally appending `#variant` to target a specific model variant;
- If `model` is omitted, OpenCode prefers the latest image-generation model from the current session's provider, or falls back to another available image model;
- If the configured model is unavailable or does not support image-to-image editing, OpenCode falls back to a compatible model and notes the fallback in its output;
- To disable the tool, the recommended method is denying `generate_image` via [5.5 Permissions](/en/5-advanced/05-permissions), though `"experimental": { "image_generate": false }` remains supported for compatibility.

### Parameters, Size & Format Limits

Just describe what you need in plain language (for example, *"Generate a 16:9 flat-style terminal icon and save it to `assets/icon.png`"* or *"Edit `draft.png` to give it a dark background"*). Here are the exact parameters and hard limits enforced when AI calls `generate_image`:

| Aspect | Verified Spec (`v2.5.1` Source) |
| --- | --- |
| **Tool name** | `generate_image` |
| **Required parameter** | `prompt` (describes subject, style, composition, or edit instructions) |
| **Optional parameters** | `images` (reference or source images to edit), `model` (explicit model override), `path` (output file path) |
| **Reference image count** | **1–8 images** per call (accepts local paths or `http(s)://` URLs; remote downloads are governed by `webfetch` permissions with a **30-second** download timeout) |
| **Max reference image size** | **20 MiB** per image (`MAX_INPUT_BYTES`, enforced for both local files and remote URLs) |
| **Supported input formats** | **PNG, JPEG, WebP, GIF** (validated via file magic bytes rather than filename extensions) |
| **Output format & path** | Generates 1 image per call; automatically normalizes the extension to `.png`, `.jpg`, `.webp`, or `.gif` from the actual returned bytes; if `path` is omitted, saves under OpenCode's global temp directory at `<Global.tmp>/images/<sessionID>/` |
| **Execution & timeout** | **Asynchronous background job**: returns a job ID immediately so you can keep chatting without blocking; single-generation timeout is **30 minutes**, pushing a notification with the saved path upon completion |

::: tip Bonus: Native Video Generation (`generate_video`)
If your connected provider also offers video-generation models, OpenCode automatically registers the parallel `generate_video` tool (configurable via `experimental.video_generate` or disabled with `false`). It likewise runs as a background job and supports start/end frames (`start` / `end`), reference assets (`references`, up to **100 MiB** per file), duration, aspect ratio, resolution, and audio toggles. The background service polls status every **5 seconds**, enforces a **2-hour** job deadline, retains completed records for **24 hours**, and writes the finished video into your workspace.
:::

---

## Interactive Artifacts: Overview & Setup

When you ask AI to create a data dashboard, interactive calculator, algorithm demo, or styled report, reading raw source code in the terminal isn't enough. **Interactive Artifacts** let AI bundle and publish front-end files as a live, interactive web page.

### How to Enable Artifacts

In OpenCode `v2.5.1` release builds, Artifacts is an experimental feature disabled by default (enabled by default in local/dev builds). Enable it using either method:

::: code-group

```json [opencode.json (Recommended)]
{
  "experimental": {
    "artifacts": true
  }
}
```

```bash [Temporary via Environment Variable]
OPENCODE_FLAGS=artifacts opencode
```

:::

### Which 4 Tools Does It Add?

Once enabled, AI gains full Artifact lifecycle tools under the `opencode` namespace (available in Code Mode):

| Tool Name | Purpose | Key Details |
| --- | --- | --- |
| `artifact_create` | Create and publish a new Artifact | Accepts either `files` (relative path → UTF-8 content) or `directory` (local build directory); defaults entry point to `index.html`, `index.md`, or the sole file |
| `artifact_read` | Read an existing Artifact (`art_...`) | Single files over **64 KiB**, total content over **256 KiB**, or binary files are listed under `omitted` with byte sizes only |
| `artifact_update` | Update an existing Artifact in place | Preserves the same ID and preview URL; supports incremental text updates or full directory replacement |
| `artifact_delete` | Delete an Artifact | Removes both the provider-hosted copy and the local snapshot |

When publishing a build directory via `directory` (such as `dist/`), OpenCode automatically skips hidden dot-files and `node_modules` and rejects symlinks. Size limits are **25 MiB** per file and **100 MiB** total for the entire directory.

### Local vs. External Hosting & the `artifact_publish` Security Guardrail

Artifacts use a pluggable provider architecture:

- **Built-in `local` provider**: Your local OpenCode Server serves static pages directly, storing snapshots under `artifacts/<id>/` in the data directory with preview URLs at `/api/experimental/artifacts/<id>/view/`. Only people with access to your local server can view them—**no extra publishing approval is required**.
- **OpenCode Console (`console` provider) & plugin providers**: Signing into an OpenCode Console workspace that supports Artifacts automatically registers the `console` provider (private to workspace members with comment support; requires `index.html` or `index.md` at the root). Third-party plugins can extend support to `spa` apps, server-side code, SQLite / KV / Blob bindings, and scheduled tasks (declared via `artifact.json`).

::: warning Security Guardrail: `artifact_publish` Is Not Auto-Approved by `"permission": "allow"`
Whenever the publish destination is **anything other than local (`local`)**, creating or updating an Artifact triggers an **`artifact_publish`** permission approval prompt (scoped to `<destination>:<visibility>`).

In OpenCode's permission policy, `artifact_publish` is explicitly listed under **`explicitActions`**: **even if you set global `"permission": "allow"`, external publishing is NEVER auto-approved!** You must either approve each publish manually, click "Allow always" for a specific target, or write an explicit permission rule for `artifact_publish`—ensuring autonomous sessions never accidentally leak internal data to external hosting platforms.
:::

---

## Checkpoint ✅

- [ ] Captured a screenshot, pasted it into the input box (`[Image 1]` appeared), and deleted it cleanly
- [ ] Referenced a local image file, and (on Linux) verified your clipboard tool works properly
- [ ] Know that direct audio/video reading requires files ≤ 20 MiB and the Gemini native API
- [ ] Understand that OpenCode automatically trims the oldest inline media on overflow and blocks encrypted PDFs
- [ ] Remember `<leader>i` to preview media, plus common viewer shortcuts (`f`, `+`, `-`, `Space`, `,`, `.`)
- [ ] Know that the native image generator is `generate_image` and Artifacts requires `experimental.artifacts: true`

---

## 🚑 Troubleshooting: Ctrl+V Doesn't Paste Images

Work through these checks step by step:

### Check 1: Confirm an Image Is Actually on the Clipboard

**How to test**:
- After taking a screenshot, open a plain text editor (Notepad / TextEdit)
- Press `Ctrl+V`; if text pastes, your screenshot tool copied a text description or filename
- **Nothing should paste**—that confirms image data is on the clipboard

**If text was pasted**: Your screenshot utility saved the image to a file and only placed the filename on the clipboard. Switch to your OS's built-in screenshot shortcut (see the Step 0 table).

---

### Check 2: Linux-Specific Checks

**If you're on Linux and pasting does nothing**:

```bash
# 1. Confirm your display server type
echo $XDG_SESSION_TYPE
# Output should be x11 or wayland

# 2. Check whether the matching tool is installed
# X11 users:
which xclip
# or
which xsel

# Wayland users:
which wl-paste
```

**If the command isn't found**: Install the matching tool (see Step 2).

**If it's installed but still doesn't work**:
- Test reading the clipboard manually to confirm the utility itself works:
  ```bash
  # X11
  xclip -selection clipboard -t image/png -o > /tmp/test.png
  # If test.png is created, the tool works properly

  # Wayland
  wl-paste -t image/png > /tmp/test.png
  ```

---

### Check 3: Rule Out Model Issues

**Symptom**: `[Image 1]` pastes fine, but AI says it can't see the image.

**Cause**: Your current model does not support image input.

**Models that support images**:

| Provider | Vision-Capable Models |
| --- | --- |
| OpenAI | GPT-5.2, GPT-5 |
| Anthropic | Claude Opus 4.6, Claude Sonnet 4.6 |
| Google | Gemini 3.1 Pro / Flash (native API also supports audio & video) |
| Moonshot AI | **Kimi K2.5** (top pick among Chinese models) |

::: warning Note on Chinese Models
- **Kimi K2.5**: ✅ Supports images
- **Zhipu GLM-5, MiniMax 2.5, DeepSeek, Doubao, Qwen**: ❌ Do not support images

If you use Chinese models, **Kimi K2.5** is recommended for vision tasks.
:::

---

**Special limit: Anthropic image dimensions**

Anthropic (Claude) models enforce an image dimension cap:
- **Maximum 2000 pixels** (width or height)
- Exceeding this returns: `At least one of the image dimensions exceed max allowed size`

**Fix**: Capture a smaller region or compress/resize the image before sending.

---

**Known issue: Azure GPT-5.2-Codex**

The `gpt-5.2-codex` model on Azure currently has an image-pasting issue:
- Pasting shows `[Image 1]`, but sending fails with `"File not found: Image 1"`
- This is a model-integration issue unrelated to OpenCode

**Fix**: Switch to standard `GPT-5.2` (non-Codex) or another vision-capable model.

---

### Check 4: Keyboard Shortcut Conflicts

**Symptom**: Pressing `Ctrl+V` inserts `^V` or garbled characters into the input box.

**Cause**: Your terminal emulator or SSH client intercepted `Ctrl+V`.

**Fix**:
- **Windows Terminal**: Settings → Actions → ensure `Ctrl+V` is bound to **Paste**
- **iTerm2 (macOS)**: Preferences → Keys → check your `Cmd+V` binding
- **JetBrains IDE Terminal (macOS)**: Use `Ctrl+V` instead of `Cmd+V`
- **Certain macOS input methods** (e.g., Russian or some Chinese IMEs): Switch to an English input method and retry
- **SSH to a remote server**: Install a clipboard utility on the remote server as well, or use the OSC52 protocol (automatic fallback)

---

### Check 5: Terminal Multiplexer Issues

**Symptom**: Copy/paste behaves inconsistently inside Zellij, tmux, or screen.

**Cause**: These multiplexers intercept OSC52 clipboard sequences, preventing interaction with the system clipboard.

**Fix**:
- Temporarily exit the multiplexer and run OpenCode directly in a standard terminal
- Or launch OpenCode outside the multiplexer

**Affected tools**:
- Zellij (known issue)
- tmux (depends on configuration)
- screen (depends on configuration)

---

### Check 6: WSL Environment Quirks

**Symptom**: Copy/paste is inconsistent in WSL / WSL2.

**Cause**: WSL runs Linux inside Windows, requiring clipboard data to be bridged between both operating systems.

**Fix**:
- **Pasting images**: WSL supports image pasting, but if it fails, try running OpenCode directly in Windows Terminal (outside WSL)
- **Copying content**: Text copied inside WSL pastes into Windows normally, though features like share links may need additional setup
- **Recommendation**: If Windows is your primary environment, install the native Windows version of OpenCode

---

## Common Pitfalls

| Symptom | Cause | Solution |
| --- | --- | --- |
| `Ctrl+V` does nothing | Missing clipboard tool on Linux | Install `xclip` or `wl-clipboard` |
| Pasting outputs `^V` | Terminal shortcut conflict | Check your terminal keybinding settings |
| AI says it can't see the pasted image | Model lacks image input support | Switch to GPT-5.2, Claude 4.6, **Kimi K2.5**, or another vision-capable model |
| Can't delete `[Image 1]` | Read-only mode or locked input box | Make sure the input box is in edit mode |
| Large image fails to send | **Anthropic 2000px dimension limit** or single file exceeds 20 MiB | Compress the image or capture a smaller region |
| macOS screenshot pastes nothing | Screenshot saved to Desktop, not clipboard | Use `Ctrl + Cmd + Shift + 4` for region screenshot |
| Paste fails inside JetBrains IDE | IDE terminal handles shortcuts differently | Use `Ctrl+V` instead of `Cmd+V` (macOS) |
| Copy fails in Zellij / tmux | Multiplexer intercepts OSC52 sequences | Temporarily exit the multiplexer |
| Paste fails with certain IMEs | macOS input method disrupts shortcut detection | Switch to an English input method and retry |
| Unstable pasting in WSL | Windows / Linux clipboard bridge issues | Run OpenCode directly in Windows Terminal |
| Gemini model can't read audio/video | Routed through OpenAI-compatible proxy instead of Gemini native protocol | Switch to a Gemini native provider (`generate-content` / `interactions`) |
| AI says an attached PDF can't be opened | Triggered pre-send `Pdf.needsPassword` block | Remove the PDF open password, then re-attach or re-read |
| `generate_image` tool is missing | No connected provider has an `image`-capable model, or disabled by permissions / `experimental.image_generate: false` | Connect a provider with an image model and check config/permissions |
| Still prompted for Artifact publish under global `allow` | `artifact_publish` is an explicit-approval action | Confirm once with "Allow always", or add an explicit `artifact_publish` permission rule |
| `<leader>i` lacks zoom / video playback bar | `experimental.rich_media` is disabled by default in release builds | Enable `"experimental": { "rich_media": true }` in `~/.config/opencode/cli.json`, or launch with `OPENCODE_FLAGS=rich_media` |

---

## Lesson Summary

You learned:
1. **Image input & cross-platform troubleshooting**: Platform screenshot shortcuts, `Ctrl+V` pasting, `@` local file references, Linux `xclip` / `wl-clipboard` setup, and the 6-step troubleshooting workflow.
2. **Direct audio/video reading & media budgets**: The `read` tool supports 7 audio + 8 video formats (≤ 20 MiB per file), transmitted solely over Gemini native protocols in `v2.5.1`; dual-threshold budgets for images (25 MiB → 15 MiB) and audio+video (60 MiB / 4 items → 30 MiB / 2 items) keep Prompt Caches intact.
3. **Automatic overflow recovery & safety checks**: Recovers automatically from `media-limit` / `payload-too-large` up to 4 times per step, and blocks password-protected PDFs before sending.
4. **TUI Media Viewer & lean history**: Preview media with `<leader>i` (zoom, frame-stepping, Picture-in-Picture); pasted media is stored by SHA-256 hash in `prompt-media/`, leaving lightweight path references in history with automatic 24-hour orphan cleanup.
5. **Native image generation & interactive Artifacts**: Connecting an image model automatically activates `generate_image` (async background jobs, 1–8 reference images, ≤ 20 MiB each); setting `experimental.artifacts: true` unlocks 4 Artifact tools with external publishing protected by explicit `artifact_publish` permissions.

---

## Related Lessons

- [2.1c AI's Basic Tools](/en/2-daily/01c-basic-tools) — Complete guide to built-in tools like `read`
- [2.3 Essential Keyboard Shortcuts](/en/2-daily/03-shortcuts) — Master the Leader key and everyday power shortcuts
- [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) — Learn how `opencode.json` and `experimental` options work
- [5.5 Permissions](/en/5-advanced/05-permissions) — Fine-grained control over `generate_image` and `artifact_publish`
- [5.20 Context Compaction](/en/5-advanced/20-compaction) — Understand automatic compaction and media limit resets in long sessions

---

## Next Lesson Preview

> Next up: **[2.2 Managing Sessions](/en/2-daily/02-sessions)**.
>
> You'll learn how to:
> - Create and switch between multiple conversation sessions
> - Undo accidental messages
> - Export conversation history

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1`

| Feature | File Path | Lines |
| --- | --- | --- |
| Supported audio/video MIME list (7 audio + 8 video) | [`packages/core/src/mime.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/mime.ts#L58-L76) | 58-76 |
| `read` tool media detection & 20 MiB read limit | [`packages/core/src/tool/read-filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/read-filesystem.ts#L14-L21) / [`134-146`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/read-filesystem.ts#L134-L146) | 14-21, 134-146 |
| `read` tool media model-content wrapping | [`packages/core/src/tool/plugin/read.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/read.ts#L376-L397) | 376-397 |
| Media budget constants, Gemini protocol check & encrypted PDF blocking | [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/model-request.ts#L53-L60) / [`151-206`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/model-request.ts#L151-L206) / [`359-424`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/model-request.ts#L359-L424) | 53-60, 151-206, 359-424 |
| Automatic media count/payload limit learning & route caching | [`packages/core/src/session/media-limit.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/media-limit.ts#L44-L164) | 44-164 |
| Per-step 4-retry media recovery & compaction limit reset | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/llm.ts#L47-L47) / [`382-393`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/llm.ts#L382-L393) / [`459-465`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/llm.ts#L459-L465) | 47, 174, 302, 382-393, 459-465 |
| Pre-stream `media-limit` / `payload-too-large` retry interception | [`packages/core/src/session/runner/step.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/runner/step.ts#L243-L272) | 243-272 |
| Encrypted PDF open-password detection (R2–R6 & public-key) | [`packages/core/src/pdf.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/pdf.ts#L12-L48) | 12-48 |
| TUI clipboard image & text reading adapter | [`packages/tui/src/clipboard.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/clipboard.ts#L13-L53) | 13-53 |
| TUI Media Viewer shortcuts & playback/zoom implementation | [`packages/tui/src/component/media/viewer.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/media/viewer.tsx#L31-L66) / [`247-301`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/media/viewer.tsx#L247-L301) | 31-66, 247-301 |
| Default keybinds for Media Viewer & Picture-in-Picture | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L123-L123) / [`204`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L204-L204) / [`211`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L211-L211) / [`310-312`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/config/keybind.ts#L310-L312) | 123, 204, 211, 310-312 |
| Pasted image/video SHA-256 disk persistence & 24h auto-cleanup | [`packages/tui/src/prompt/history.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/prompt/history.tsx#L138-L239) | 138-239 |
| Local pasted attachment 20 MiB limit & reload-on-send | [`packages/tui/src/component/prompt/local-attachment.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/local-attachment.ts#L6-L7) / [`110-131`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/component/prompt/local-attachment.ts#L110-L131) | 6-7, 110-131 |
| Native image generation tool `generate_image` implementation | [`packages/core/src/tool/plugin/image-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/image-generate.ts#L27-L73) / [`237-265`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/image-generate.ts#L237-L265) / [`326-390`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/image-generate.ts#L326-L390) | 27-73, 237-265, 326-390 |
| `experimental.image_generate` & `video_generate` config schema | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/experimental.ts#L29-L60) | 29-60 |
| Background video generation service (polling, deadline & retention) | [`packages/core/src/video-generation.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/video-generation.ts#L35-L44) | 35-44 |
| `artifacts` & `rich_media` feature flag registry | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/flag.ts#L10-L50) | 10-50 |
| Artifacts core service, local provider & inline limits | [`packages/core/src/artifact.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/artifact.ts#L40-L87) / [`255-306`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/artifact.ts#L255-L306) / [`653-668`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/artifact.ts#L653-L668) / [`876-878`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/artifact.ts#L876-L878) | 40-87, 255-306, 653-668, 876-878 |
| 4 built-in Artifact tools & directory size caps | [`packages/core/src/tool/plugin/artifact.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/artifact.ts#L188-L301) / [`325-326`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/artifact.ts#L325-L326) | 188-301, 325-326 |
| `artifact_publish` explicit-approval policy list | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission/policy.ts#L58-L67) | 58-67 |
| OpenCode Console Artifact provider implementation | [`packages/core/src/plugin/provider/opencode-artifacts.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/provider/opencode-artifacts.ts#L89-L143) | 89-143 |

**Key Constants**:
- `MAX_MEDIA_INGEST_BYTES = 20 * 1024 * 1024`: Single-file media size cap for the `read` tool (20 MiB)
- `AUDIO_VIDEO_APIS = Set(["generate-content", "interactions"])`: Gemini native protocols allowed to transmit audio/video in `v2.5.1`
- `IMAGE_BYTES_TRIGGER = 25 MiB` / `IMAGE_BYTES_TARGET = 15 MiB`: Dual thresholds for the inline image budget
- `AUDIO_VIDEO_TRIGGER = { bytes: 60 MiB, count: 4 }` / `AUDIO_VIDEO_TARGET = { bytes: 30 MiB, count: 2 }`: Dual thresholds for the combined audio+video inline budget
- `MAX_MEDIA_RECOVERIES = 4`: Maximum automatic media-trimming retries per step
- `MAX_INPUT_BYTES = 20 * 1024 * 1024` / `DOWNLOAD_TIMEOUT = 30s` / `GENERATE_TIMEOUT = 30m`: Input size limit, remote download timeout, and generation timeout for `generate_image`
- `MAX_HISTORY_ENTRIES = 50` / `PROMPT_MEDIA_GRACE_MS = 24h`: TUI prompt history cap and grace period before pruning orphaned media files
- `explicitActions = ["artifact_publish"]`: Explicit-approval actions never auto-approved by global `"permission": "allow"`

**Key Functions**:
- `SessionModelRequest.boundMedia()`: Trims oldest inline media against default and learned limits to preserve Prompt Cache stability
- `MediaLimit.parseMediaCountLimit()` / `recordCountFailure()` / `recordPayloadFailure()`: Learns count and byte limits from provider rejection errors
- `Pdf.needsPassword()`: Parses the PDF `/Encrypt` dictionary before sending to accurately block password-protected files
- `persistablePrompt()` / `prunePromptMedia()`: Persists pasted images/videos by SHA-256 hash under `prompt-media/` and automatically reclaims orphaned files

</details>
