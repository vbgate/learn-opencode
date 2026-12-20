---
title: "2.1d Multimodal Chat: Images, Audio/Video, Image Generation & Artifacts | OpenCode Tutorial"
subtitle: "Master images, audio/video, native image generation, and Artifacts in one guide"
course: "OpenCode Practical Course"
stage: "Stage 2"
lesson: "2.1d"
duration: "28 minutes"
practice: "15 minutes"
level: "Beginner"
description: "Learn multimodal OpenCode: paste screenshots, Gemini audio/video, media viewer, generate_image with Copilot image models, the transcription API, and Artifacts."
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
     data-zoom-src="/images/2-daily/01d-images-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Paste screenshots directly for AI analysis, or reference local images, PDFs, audio, and video files
- Configure clipboard image pasting on Linux (X11 / Wayland) and master a 6-step troubleshooting workflow
- Understand OpenCode's media budget mechanism, automatic overflow recovery, and the pre-send encrypted PDF block
- Use TUI Media Viewer shortcuts to zoom images and step through videos frame by frame, and understand how pasted images are persisted to disk for a lean prompt history
- Invoke the native image generation tool `generate_image` (text-to-image and image-to-image, up to 16 reference images, with configurable aspect ratio and resolution) and customize the default image model
- Reuse the image models in your GitHub Copilot subscription to generate or edit images (new in `v2.6.4`), and know that they never appear in the chat model picker
- Watch live progress of image and video generation jobs in the TUI Jobs panel and the Desktop activity pill, and cancel them
- Know where to find the speech synthesis and transcription APIs and Desktop voice dictation; since `v2.6.4`, the transcription endpoint also works with chat models that have audio input, supporting `model.variant` and optional image context
- Enable interactive Artifacts, understand the `experimental.artifacts` flag, and manage the explicit `artifact_publish` permission

---

## Challenges You Might Face

- You hit an error and want to send a screenshot to AI, but aren't sure how—or pressing `Ctrl+V` on Linux does nothing
- You want AI to listen to a meeting recording or watch a bug repro screencast, without knowing which formats and APIs are supported directly
- You worry that pasting a dozen screenshots or large files will blow up your context window and stall the entire conversation
- You ask AI to generate an image or a video and end up waiting several minutes, with no idea whether the job is still running or whether you can cancel it midway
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
| Reusing your Copilot subscription for image generation | With GitHub Copilot connected and an account that includes image models, have AI produce images with Copilot's image models (`v2.6.4`) |
| Fine-grained image control | Hand over a dozen reference images at once, specify a `16:9` frame or `4K` resolution, and keep every returned image |
| Watching long-running jobs | Follow live image and video generation progress in the Jobs panel and cancel anything you don't like |
| Interactive publishing | Enable Artifacts to publish HTML, charts, or mini-apps as live, clickable web pages |

---

## 🎒 Before You Start

- [ ] Completed [2.1c AI's Basic Tools](/en/2-daily/01c-basic-tools)
- [ ] Using a model with multimodal input support (e.g., GPT-5.2, Claude 4.6, Gemini 3.1, Kimi K2.5)
- [ ] Connected to the **Google Gemini native API** if you plan to analyze audio or video directly
- [ ] Linux users: Confirm whether a clipboard utility is installed (checked in Step 2)

::: warning Model Support
Not every model can understand images, and even fewer endpoints support audio and video:

- **Image understanding** depends on whether the selected model accepts image input. To analyze a screenshot, choose a vision-capable model such as GPT-5.2, Claude 4.6, Gemini 3.1, or Kimi K2.5. Even if Desktop accepts your pasted screenshot, a text-only model may receive just a file path.
- **Audio & video understanding**: In OpenCode `v2.6.4`, video input still requires the **Gemini native protocols** (`generate-content` / `interactions`); audio input additionally allows `responses`-style protocols (such as OpenAI Responses). In both cases the model itself must declare the corresponding modality. Gemini models routed through OpenAI Chat-compatible proxies cannot send audio or video directly.
:::

---

## Core Concepts

OpenCode's multimodal capabilities follow two tracks—**giving AI multimodal input** and **letting AI produce multimodal output**:

1. **Multimodal Input (Images, PDFs, Audio & Video)**:
   - **Paste screenshots** (most common): Take a screenshot and press `Ctrl+V`
   - **Reference local files**: Use `@filepath`, paste a file path, or let AI call the `read` tool directly on images, PDFs, audio, and video
   - **Built-in safeguards**: Automatically validates formats and blocks encrypted PDFs before sending, and trims the oldest inline media in history on overflow so your session stays healthy
2. **Multimodal Output (Image Generation & Interactive Publishing)**:
   - **Native image generation**: Connecting any provider that supports image generation automatically activates `generate_image` (and `generate_video` when a video model is available), both running asynchronously as background Jobs; since `v2.6`, they support up to 16 reference images, the `aspect` ratio, `resolution`, and live progress
   - **Interactive Artifacts**: Enabling `experimental.artifacts` gives AI built-in tools to package and publish interactive HTML, Markdown, or web app pages

Media pasted into the prompt input renders as virtual tokens by type—such as `[Image 1]`, `[PDF 1]`, `[Video 1]` (or `[SVG: filename]` for SVGs). Deleting the token cancels sending that attachment.

---

## Follow Along

### Step 0: How to Take Screenshots on Each Platform

Screenshot shortcuts vary by operating system—pick the one that matches yours:

| OS | Region Screenshot | Full Screen | Window Screenshot |
| --- | --- | --- | --- |
| **Windows** | `Win + Shift + S` | `PrtScn` | `Alt + PrtScn` |
| **Mac** | `Cmd + Shift + 4` | `Cmd + Shift + 3` | `Cmd + Shift + 4`, then press `Space` |
| **Linux (GNOME)** | `PrtScn` (select region) | `PrtScn` | `Alt + PrtScn` |
| **Linux (KDE)** | `Meta + Shift + S` | `PrtScn` | `Meta + PrtScn` |

::: tip Where do screenshots go?
- **Windows**: Copied to the clipboard, with a preview popup in the bottom-right corner
- **Mac**: Saved to the Desktop by default; press `Ctrl + Cmd + Shift + 4` to copy directly to the clipboard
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

Beyond screenshots and local images, the built-in `read` tool in OpenCode `v2.6.4` inspects file magic bytes to natively recognize and read **PDF, audio, and video files**, eliminating the need for external transcription tools.

### Supported Audio/Video Formats & Per-File Limits

When you ask AI to inspect a local audio or video file (for example, "Listen to `recordings/standup.mp3` and list the action items" or "Check the error screen in `demo/bug.mp4`"), the `read` tool validates the file header and byte size:

| Category | Supported MIME Types / Common Formats | Single-File Read Limit |
| --- | --- | --- |
| **Images & Documents** | `image/png`, `image/jpeg`, `image/gif`, `image/webp`, `application/pdf` | **20 MiB** |
| **Audio (7 formats)** | `audio/wav` (WAV), `audio/mpeg` (MP3), `audio/aiff` (AIFF), `audio/aac` (AAC), `audio/ogg` (OGG), `audio/flac` (FLAC), `audio/mp4` (M4A) | **20 MiB** |
| **Video (8 formats)** | `video/mp4` (MP4), `video/mpeg` (MPEG), `video/quicktime` (MOV), `video/x-msvideo` (AVI), `video/x-flv` (FLV), `video/webm` (WebM), `video/x-ms-wmv` (WMV), `video/3gpp` (3GP) | **20 MiB** |

Media files larger than **20 MiB** (`MAX_MEDIA_INGEST_BYTES`) are rejected immediately by `read` with a size-limit error to prevent runaway memory usage and oversized request payloads.

Since `v2.6.4`, the media results that `read` hands to the model carry the file path and MIME type in their text label—for example, `Audio read successfully: recordings/standup.mp3 [audio/mpeg]`—so even when several media files are read in parallel, the model can tell them apart.

### Protocol Allowlists: Which APIs Can Carry Audio and Video

::: warning Why can't the same Gemini model read audio or video through a different proxy?
Before sending a request, OpenCode checks the underlying protocol used by the active model. In `v2.6.4`, two allowlists decide whether audio or video can be attached:

| Input Type | Allowed Protocols | Notes |
| --- | --- | --- |
| Audio | `generate-content`, `interactions`, `responses` | `responses` (the OpenAI Responses family) was added in `v2.6`; the Gemini native protocols are supported as before |
| Video | `generate-content`, `interactions` | Still limited to the Gemini native protocols |

On top of that, the model itself must declare the corresponding input modality. If either condition is missing, OpenCode proactively replaces that media with an error placeholder before sending (such as `this model does not support audio input` or `this model does not support video input`), preventing an upstream rejection from stalling every subsequent turn in the session.

So if you call Gemini through an OpenAI Chat-compatible endpoint (such as some aggregator proxies), the media won't go through even when the model catalog marks audio or video as supported.
:::

The official `v2.6` changelog also notes that the underlying `@opencode/ai` protocol library extended inline audio/video encoding for OpenAI, Chat Completions, Mistral, Meta, Amazon Bedrock, and Cohere. Note that this is at the protocol-library level: within an OpenCode session, the allowlist above is what actually decides whether media is sent. For example, a model on the `chat-completions` route still has its audio replaced with an error placeholder in `v2.6.4`, even if it declares audio input.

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
   - Halved fallback values, per-turn/per-message caps, and total byte limits are scoped strictly to the current "session + route", so switching models never penalizes the new model.
4. **Handle oversized payloads (`PayloadTooLarge`)**: Lowers the session's inline media byte trigger to `sentBytes - 1`, cuts the trim target in **half** (`Math.floor(trigger / 2)`), evicts older media, and retries.
5. **Up to 4 consecutive recoveries**: A single step attempts up to **4** automatic media-trimming recoveries (`MAX_MEDIA_RECOVERIES = 4`). If no trimmable media remains and the payload is still too large, OpenCode hands off to [Context Compaction](/en/5-advanced/20-compaction); once compaction completes, temporary session-scoped media limits are cleared automatically.

### 2. Pre-Send Encrypted PDF Blocking

Many PDFs require a password to open. Once a password-protected PDF enters session history, virtually every LLM API rejects every subsequent request in that conversation.

Before sending a request, OpenCode inspects each PDF's `/Encrypt` dictionary using its built-in `Pdf.needsPassword` check (fully covering standard R2-R4 RC4/MD5, R5-R6 AES-256, and public-key certificate encryption):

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
The full-screen Media Viewer—complete with inline video playback, zoom & pan, filmstrip thumbnails, Picture-in-Picture (PiP), and attaching videos directly in the input box—is controlled by the `experimental.rich_media` feature flag. The TUI reads this flag only from the `OPENCODE_FLAGS` environment variable and the TUI config file `~/.config/opencode/cli.json` (not `opencode.json`). It is enabled by default in local/dev builds; to try it in release builds, add this to `~/.config/opencode/cli.json`:

```json
{
  "experimental": {
    "rich_media": true
  }
}
```

Or launch with `OPENCODE_FLAGS=rich_media opencode`. When the flag is off, `<leader>i` opens a lightweight image preview dialog (`←` / `→` to navigate, `Esc` to close). For more shortcut customization, see [2.3 Essential Keyboard Shortcuts](/en/2-daily/03-shortcuts).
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
| `f` | Cycle through **Fit (fit to window) → Fill (fill the view) → Actual size (100% native size)** |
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

### Paste a screenshot in Desktop

Before pasting a screenshot from the clipboard into the Desktop prompt box, check whether your model accepts images.

- **To analyze the screenshot**, choose a model that accepts image input, then paste and send the screenshot. The inline image limit is 20 MiB.
- **To work with the file**, you can use a text-only model starting in `v2.6.5`. For example, ask the agent to copy a pasted screenshot into your project. If attachments are allowed, Desktop tries to upload the image to a temporary directory on the connected server as soon as you paste. On success, it attaches the file path. This upload step has a 32 MiB limit. If you use a remote server, make sure you can share the screenshot with it before pasting.

This path handling applies specifically to images pasted directly into Desktop. The `prompt-media/` directory described above stores local TUI history.

Desktop `v2.6.4` also fixed two paste issues.

- **Pasting an image no longer swallows selected text**: Previously, pasting a screenshot while the input box had a selection replaced the selection with the image reference. Now the `@` image reference is inserted at the end of the selection and the selected text is left intact—for keyboard `Ctrl+V` and right-click paste alike.
- **Image attachments larger than 4 KiB no longer disappear after a reload**: Desktop's message preview inlines only attachment bytes up to 4 KiB and keeps larger attachments outside the preview; `v2.6.4` computes a fingerprint for each session's attachments and refreshes the UI cache as the data is backfilled, so these images render properly again after a reload.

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
- To disable the tool, the officially recommended method is denying `generate_image` via [5.5 Permission Control](/en/5-advanced/05-permissions), though `"experimental": { "image_generate": false }` remains supported for compatibility.

### Generating Images with GitHub Copilot Image Models (New in `v2.6.4`)

If you've already signed in to Copilot via [1.4j Connect GitHub Copilot](/en/1-start/04j-github-copilot), `v2.6.4` lets `generate_image` use the image models on your account directly—no further configuration required:

- **Which models count**: Only models that your account's live `/models` response lists with `capabilities.type` set to `image`, whose policy isn't disabled, and whose `supported_endpoints` include `/v1/images/generations`. All 33 Copilot models in the `v2.6.4` built-in catalog are chat models, so there is no "built-in default image model"—if your account doesn't have one, there isn't one.
- **Text-to-image or image-to-image**: Only models whose `supported_endpoints` also include `/v1/images/edits` declare image input and therefore accept reference images (`images`); otherwise they are text-to-image only.
- **Which wire it runs on**: Requests go through the OpenAI-compatible Images protocol (`@opencode/ai/providers/openai-compatible/images`). Copilot mounts the Images API under `/v1`, so the plugin gives image models the `baseURL` `<root URL>/v1`; and because `generate_image` runs outside the session and bypasses the `http.request` hook, the plugin attaches the `User-Agent` and `X-GitHub-Api-Version` headers directly to the image model, while the Bearer token is filled in by the model resolver.
- **They never leak into chat**: These models are tagged `type: "image"`, and the chat model picker keeps models separated by type so it never shows them; Copilot Auto's routing pool and the free session-title model also filter with `isChat`, picking chat models only.

Usage is the same as always: tell AI "Use Copilot to draw a 16:9 …", or pin the default model in your config. When no model is specified, Copilot's image models are also part of the auto-selection candidate pool: if the current session's provider has no image model, the call falls back to another available image model.

```json
{
  "experimental": {
    "image_generate": {
      "model": "github-copilot/<your-image-model-id>"
    }
  }
}
```

Image models never appear in the chat `/models` list. To check whether your account has one and what the model ID is, ask AI to "list the available image generation models" (it queries by `type: "image"` through the `models` tool), or call `GET /api/model?types=image` directly.

### Parameters, Size & Format Limits

Just describe what you need in plain language (for example, "Generate a 16:9 4K flat-style terminal icon and save it to `assets/icon.png`" or "Using `draft.png` as a reference, change the background to dark"). Here are the core parameters and hard limits when AI calls `generate_image`:

| Item | Verified Spec (`v2.6.4` Source) |
| --- | --- |
| **Tool name** | `generate_image` |
| **Required parameter** | `prompt` (describes subject, style, composition, or edit instructions) |
| **Optional parameters** | `images` (reference or source images to edit), `aspect` (aspect ratio), `resolution` (resolution tier), `model` (explicit model override), `path` (output file path) |
| **`aspect` ratio** | New in `v2.6`. Written as `"width:height"`, e.g. `"16:9"`, `"1:1"`; an invalid format fails immediately with a hint about the correct form |
| **`resolution` tier** | New in `v2.6`. Common tiers are `"1K"`, `"2K"`, `"4K"` (`1K` is roughly the pixel count of 1024×1024 at the chosen aspect ratio); the tiers actually supported depend on the model |
| **Reference image count** | **1–16 images** per call (raised from 8 to 16 in `v2.6`; accepts local paths or `http(s)://` URLs; remote downloads are governed by `webfetch` permissions with a **30-second** download timeout) |
| **Max reference image size** | **20 MiB** per image (`MAX_INPUT_BYTES`, enforced for both local files and remote URLs) |
| **Supported input formats** | **PNG, JPEG, WebP, GIF** (validated via file magic bytes rather than filename extensions) |
| **Output count & naming** | Requests **1 image** from the model per call; if the model returns several at once, `v2.6` and later **save them all** (instead of keeping only the first), appending `-1`, `-2`, … before the extension starting from the second |
| **Output format & path** | The extension is corrected automatically to match the actual format of the returned bytes (`.png` / `.jpg` / `.webp` / `.gif` / `.svg` / `.avif` / `.heic` / `.heif` / `.bmp` / `.tiff`, falling back to `.png` when unrecognized); if `path` is omitted, saves by default under the `images/<sessionID>/` folder in OpenCode's global temp directory (`<Global.tmp>/images/<sessionID>/`) |
| **Execution & timeout** | **Asynchronous background job**: returns a job ID immediately so you can keep chatting without blocking; a single generation times out after **30 minutes** and pushes a notification with the saved path on completion; while running, you can follow progress and cancel from the Jobs panel |

::: tip How to Phrase Prompts to Use the New Parameters

| What you want | What to say |
| --- | --- |
| A specific frame | "Draw a 16:9 landscape cover" or "Generate a 9:16 phone wallpaper" |
| A specific level of sharpness | "Generate at 4K resolution" |
| Multiple references | "Reference the style of `a.png`, `b.png`, and `c.png`, and draw a ..." |
| Several images at once | "Give me 3 icon options separately." Each call requests only 1 image, so AI makes multiple calls, each running in the background |
:::

::: tip By the Way: Native Video Generation (`generate_video`)
If your connected provider also offers video-generation models, OpenCode automatically registers `generate_video`, a tool built on the same architecture (configure its default model and default `duration` via `experimental.video_generate`, or set it to `false` to disable). It likewise runs as a background job and supports start/end frames (`start` / `end`), reference assets (`references`, up to **100 MiB** per file), duration, aspect ratio (`auto` follows the start frame), resolution, and an audio toggle. The background service polls status every **5 seconds**, enforces a **2-hour** job deadline, retains completed records for **24 hours**, and writes the finished video into your workspace. Since `v2.6`, video jobs report live progress and can be canceled.
:::

---

## Live Progress: The Jobs Panel, Cancellation, and the Activity Pill

Image generation takes tens of seconds, and video generation easily runs for minutes. Before `v2.6`, you could only wait for the completion notification; now both the TUI and Desktop show that a job is running and how far along it is.

### TUI: Footer Counts + Jobs Panel

**What you should see**

- While jobs are running, the footer below the input box shows a live count such as `1 image · 1 video` (background scripts are counted as `script`; subagents and shells are counted in the same place).
- Press `↓` (command `session.child.first`) or click the count with the mouse to open the panel. When it contains only background scripts, the tab is called **Scripts**; as soon as an image or video generation job appears, the tab is renamed **Jobs**, and each row is tagged `Script` / `Image` / `Video`.
- Each row shows the job title (for images, the filename plus the model used), progress, and elapsed time: a percentage when available, otherwise stage text (videos commonly show things like `Queued (#3) · ~40s wait`, `Refining 2 of 4`, or `12s rendered`).
- Use `↑` / `↓` to select a row and press `ctrl+d` to cancel that job (this calls `POST /api/experimental/job/:id/cancel` under the hood).

| What you want to do | Key to press |
| --- | --- |
| Open the panel | `↓` (`session.child.first`), or click the footer count |
| Move between jobs | `↑` / `↓` |
| Cancel the selected job | `ctrl+d` |

Note: the Jobs panel only lists jobs from the current main session; jobs started by a subagent live under that subagent's tab.

### Desktop: Activity Pill

The activity pill at the top of Desktop also counts running image and video generation jobs. Background job counts are named by type: `script` when they're all scripts, `image` when they're all image jobs, `video` when they're all videos, and `jobs` when mixed (for example, "2 subagents · 2 jobs · 1 shell"). Open the list to see each media job's progress percentage or stage text—it uses the same data as the TUI panel (`experimental.job.updated` events).

---

## v2.6 Extensions: New Video and Image Generation Backends, and Speech

### New Image and Video Generation Backends

`v2.6` adds several provider-side capabilities for image and video generation. As long as the corresponding model is connected, you use them exactly as described above:

| Capability | Details |
| --- | --- |
| Meta Muse Video 2 (`muse-video-2.0`) | Meta's video generation model uses the `meta-video` API: the start frame and image references, video and audio references, and the `aspect` ratio are all mapped to Meta's native parameters; the finished video is downloaded via `/videos/{id}/content` |
| Google Interactions image generation | The Google, Vertex, and OpenCode-hosted routes add the `interactions-images` image generation API: generation polls in the background and supports stateful edits based on the previous interaction ID |
| DeepInfra image generation | DeepInfra is added as an image generation provider (via the `openai-images`-compatible protocol) |
| Cancellable xAI video generation | xAI video jobs gain a cancel API; when you press `ctrl+d` in the Jobs panel, the server marks the job as canceled and makes a best-effort attempt to tell the provider to cancel it as well |

### Speech: Synthesis, Transcription, and Desktop Dictation

`v2.6` adds two experimental HTTP endpoints (stateless, nothing written to disk, no cross-minor-version compatibility guarantee):

| Endpoint | Purpose | Key Parameters |
| --- | --- | --- |
| `POST /api/experimental/generate/speech` | Synthesizes speech from text, streaming audio bytes as they are generated (`audio/mpeg` for `mp3`) | `model` (required, type `speech`), `text`, `voice?`, `format?`, `speed?`, `language?`, `instructions?` |
| `POST /api/experimental/generate/transcription` | Turns base64 audio into text, returning `{ data: { text, language?, duration?, segments?, words?, cost?, tokens? } }` | `model` (required, may carry a `variant`), `audio: { data, mime }`, `images?` (new in `v2.6.4`), `language?`, `prompt?`, `timestamps?: "segment" \| "word"` |

Use `GET /api/model?types=speech` (or `types=transcription`) to see which speech models are currently connected; the official `v2.6` changelog lists xAI and OpenCode as the speech synthesis providers. For complete request examples, see [5.9b HTTP API Reference](/en/5-advanced/09b-remote-api).

**Transcription endpoint extensions in `v2.6.4`**: In addition to dedicated transcription models, you can now also use transcription models served over `chat-completions`, as well as any chat model with audio input (`model` may carry a `variant`). The three model kinds differ as follows:

| Model | How the Source Code Decides | `timestamps` | `images` (image context) |
| --- | --- | --- | --- |
| Dedicated transcription model | Type is `transcription`, and the implementation package is `@opencode/ai/protocols/*` or ends with `/transcriptions` | Supported (fails outright if the model doesn't support it) | Not supported—supplying it always returns `400` |
| Transcription model served over `chat-completions` | Type is `transcription`, but the implementation package is neither of the two above | Not supported (`400`) | Not supported (`400`) |
| Chat model with audio input | Not a transcription model, but enabled and declares audio input | Not supported (`400`) | Allowed if the model also supports image input |

Before sending the request, the server first validates that the audio data is not empty, that `audio.mime` is `audio/…`, and that image data is not empty. When the request goes through a chat model, the server adds a system prompt saying "transcribe verbatim only—do not answer the questions in the audio"; if the provider ends with `content-filter`, the endpoint fails immediately without trying again.

If you use the native Desktop app, there's an even handier entry point: **Hex local voice dictation**.

- The default shortcut is `⇧⌘M` (macOS) / `Ctrl+Shift+M` (Windows, Linux); you can also click the microphone in the input box toolbar.
- Press once to start recording and once more to stop; holding for more than 0.3 seconds before releasing acts as push-to-talk.
- Recognized text appears live above the input box and lands at the cursor, ready to edit; `Esc` discards the recording, and sending while dictation is in progress waits for the text to arrive and sends it all together.
- It depends on the Hex app being installed locally: without it, the microphone button doesn't appear and the shortcut does nothing (on Windows, if Hex is installed but not running, clicking launches it automatically). The Web UI doesn't have this feature.

---

## Interactive Artifacts: Overview & Setup

When you ask AI to create a data dashboard, interactive calculator, algorithm demo, or styled report, reading raw source code in the terminal isn't enough. **Interactive Artifacts** let AI bundle and publish front-end files as a live, clickable web page.

### How to Enable Artifacts

In OpenCode `v2.6.4` release builds, Artifacts is an experimental feature disabled by default (enabled by default in local/dev builds). Enable it using either method:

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

Once enabled, AI gains the full Artifact lifecycle tools under the `opencode` namespace (available in Code Mode):

| Tool Name | Purpose | Key Details |
| --- | --- | --- |
| `artifact_create` | Create and publish a new Artifact | Accepts either `files` (relative path → UTF-8 content) or `directory` (local build directory); the default entry point prefers `index.html`, `index.md`, or the sole file |
| `artifact_read` | Read an existing Artifact (`art_...`) | Single files over **64 KiB**, total content over **256 KiB**, or binary files are listed under `omitted` with byte sizes only |
| `artifact_update` | Update an existing Artifact in place | Keeps the same ID and preview URL; supports incremental text updates or full directory replacement |
| `artifact_delete` | Delete an Artifact | Removes both the provider-hosted copy and the local snapshot |

When publishing a build directory via `directory` (such as `dist/`), OpenCode automatically skips hidden files starting with `.` and `node_modules`, and rejects symlinks. Size limits are **25 MiB** per file and **100 MiB** total for the entire directory.

### Local vs. External Hosting & the `artifact_publish` Security Guardrail

Artifacts use a pluggable provider architecture:

- **Built-in `local` provider**: Your local OpenCode Server serves static pages directly, storing snapshots under `artifacts/<id>/` in the data directory with preview URLs at `/api/experimental/artifacts/<id>/view/`. Only people with access to your local server can view them—**no extra publishing approval is required**.
- **OpenCode Console (`console` provider) & plugin providers**: Signing into an OpenCode Console workspace that supports Artifacts automatically registers the `console` provider (private to workspace members, with comment support; requires `index.html` or `index.md` at the root). Third-party plugins can extend support to `spa` apps, server-side code, SQLite / KV / Blob bindings, and scheduled tasks (declared via `artifact.json`).

::: warning Security Guardrail: `artifact_publish` Is Not Auto-Approved by `"permission": "allow"`
Whenever the publish destination is **anything other than the local `local` provider**, creating or updating an Artifact triggers an **`artifact_publish`** permission approval prompt (with `<destination>:<visibility>` as the resource identifier).

In OpenCode's permission policy, `artifact_publish` is explicitly listed under **explicit-approval actions (`explicitActions`)**: **even if you set global `"permission": "allow"`, external publishing is NEVER auto-approved!** You must either approve each publish manually, click "Allow always" for a specific target, or write an explicit permission rule for `artifact_publish`—ensuring fully autonomous sessions never accidentally leak internal data to external hosting platforms.
:::

---

## Checkpoint ✅

- [ ] Captured a screenshot, pasted it into the input box (`[Image 1]` appeared), and deleted it cleanly
- [ ] Referenced a local image file, and (on Linux) verified your clipboard tool works properly
- [ ] Know that direct audio/video reading requires files ≤ 20 MiB each and that video must go through the Gemini native protocol
- [ ] Understand that OpenCode automatically trims the oldest inline media on overflow and blocks encrypted PDFs
- [ ] Remember `<leader>i` to preview media, plus common viewer shortcuts (`f`, `+`, `-`, `Space`, `,`, `.`)
- [ ] Know that the native image generator is `generate_image`, supporting up to 16 reference images, `aspect`, and `resolution`, and that all returned images are saved
- [ ] Know that the image models in your GitHub Copilot account can also be used directly by `generate_image` (`v2.6.4`)
- [ ] Spot the `image` / `video` counts in the footer, open the Jobs panel with `↓`, and cancel a job with `ctrl+d`
- [ ] Know that enabling Artifacts requires `experimental.artifacts: true`

---

## 🚑 Troubleshooting: Ctrl+V Doesn't Paste Images

Work through these checks step by step:

### Check 1: Confirm an Image Is Actually on the Clipboard

**How to test**:
- After taking a screenshot, open a plain text editor (Notepad / TextEdit)
- Press `Ctrl+V`; if text pastes, your screenshot tool copied a text description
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

**Check the selected model first.** If it only accepts text, switch to a model that accepts images and paste your screenshot again.

**Models that support images**:

| Provider | Vision-Capable Models |
| --- | --- |
| OpenAI | GPT-5.2, GPT-5 |
| Anthropic | Claude Opus 4.6, Claude Sonnet 4.6 |
| Google | Gemini 3.1 Pro / Flash (native API also supports audio & video) |
| Moonshot AI | **Kimi K2.5** (top pick among Chinese models) |

The same provider may offer both text-only and vision-capable models. Check which input types the selected model and endpoint support.

---

**Special limit: Anthropic image dimensions**

Anthropic (Claude) models enforce an image dimension cap:
- **Maximum 2000 pixels** (width or height)
- Exceeding this returns: `At least one of the image dimensions exceed max allowed size`

**Fix**: Capture a smaller region or compress the image.

---

**Known issue: Azure GPT-5.2-Codex**

The `gpt-5.2-codex` model on Azure currently has an image-pasting issue:
- Pasting shows `[Image 1]`, but sending fails with "File not found: Image 1"
- This is a model-integration issue unrelated to OpenCode

**Fix**: Switch to standard `GPT-5.2` (non-Codex) or another vision-capable model.

---

### Check 4: Keyboard Shortcut Conflicts

**Symptom**: Pressing `Ctrl+V` inserts `^V` or other strange characters into the input box.

**Cause**: Your terminal emulator or SSH client intercepted `Ctrl+V`.

**Fix**:
- **Windows Terminal**: Settings → Actions → ensure `Ctrl+V` is bound to "Paste"
- **iTerm2 (Mac)**: Preferences → Keys → check your `Cmd+V` binding
- **JetBrains IDE Terminal (Mac)**: Use `Ctrl+V` instead of `Cmd+V`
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
| Mac screenshot pastes nothing | Screenshot saved to Desktop, not clipboard | Use `Ctrl + Cmd + Shift + 4` for region screenshot |
| Paste fails inside JetBrains IDE | IDE terminal handles shortcuts differently | Use `Ctrl+V` instead of `Cmd+V` (Mac) |
| Copy fails in Zellij / tmux | Multiplexer intercepts OSC52 sequences | Temporarily exit the multiplexer |
| Paste fails with certain IMEs | macOS input method disrupts shortcut detection | Switch to an English input method and retry |
| Unstable pasting in WSL | Windows / Linux clipboard bridge issues | Run OpenCode directly in Windows Terminal |
| Gemini model can't read audio/video | Routed through an OpenAI-compatible proxy instead of the Gemini native protocol | Switch to a Gemini native provider (`generate-content` / `interactions`) |
| AI says an attached PDF can't be opened | Triggered pre-send `Pdf.needsPassword` block | Remove the PDF open password, then re-attach or re-read |
| `generate_image` tool is missing | No connected provider has an `image`-capable model, or disabled by permissions / `experimental.image_generate: false` | Connect a provider with an image model and check config/permissions |
| Still prompted for Artifact publish under global `allow` | `artifact_publish` is an explicit-approval action | Confirm once with "Allow always", or add an explicit `artifact_publish` permission rule |
| `<leader>i` lacks zoom / video playback bar | `experimental.rich_media` is disabled by default in release builds | Enable `"experimental": { "rich_media": true }` in `~/.config/opencode/cli.json`, or launch with `OPENCODE_FLAGS=rich_media` |
| An image job seems to go silent for a long time | `generate_image` runs as a background Job by default, so the conversation only gets a "started" notice at first | Check the `image` / `video` counts in the footer, press `↓` to open the Jobs panel and follow progress, or wait for the completion notification |
| `ctrl+d` does nothing in the Jobs panel | No row is selected, or the panel has no jobs left | Select a job with `↑` / `↓` first, then press `ctrl+d` |
| `Invalid aspect` is reported | `aspect` isn't in `"width:height"` form | Use a format like `16:9` or `1:1` |
| Several images were generated but only one can be found | Since `v2.6`, all returned images are saved; from the second onward, filenames carry `-1`, `-2` | Look in the same directory for files like `name-1.png`; the completion notification lists every path |
| Audio or video is replaced with "this model does not support audio input" | The protocol isn't on the allowlist, or the model doesn't declare that modality | Use a Gemini native provider for video; for audio, switch to a model on a Gemini native protocol or a `responses`-style protocol |
| `Ctrl+Shift+M` does nothing in Desktop | Hex isn't installed locally, or you're using the Web UI | Install and launch Hex; the Web UI doesn't support dictation yet |
| The speech API reports that the model doesn't exist | `model` is required; synthesis accepts only type `speech`, while transcription accepts only type `transcription` or a chat model with audio input | Look up the real model ID with `GET /api/model?types=speech` (or `transcription`) first |
| The transcription endpoint reports `does not support image context` or `does not support ... timestamps` | `images` or `timestamps` was passed to a model that doesn't support it | Give `timestamps` only to dedicated transcription models; give `images` only to chat models that also support image input |
| The transcription endpoint reports `is a chat model without audio input, not a transcription model` | A chat model without audio input was used as a transcription model | Switch to a chat model that declares audio input, or use a model of type `transcription` |
| Copilot is signed in, but AI says no image model is available | The account's `/models` has no image models, or that model's policy is disabled; image models never appear in the chat `/models` list either | Ask AI to "list the available image generation models" (query by `type: "image"`), or call `GET /api/model?types=image` to confirm |
| Selected text is replaced after pasting a screenshot in Desktop | Old behavior from before `v2.6.4` | Upgrade to `v2.6.4`: the image reference is now inserted at the end of the selection, and the selection is preserved |

---

## Lesson Summary

You learned:
1. **Image input & cross-platform troubleshooting**: Platform screenshot shortcuts, `Ctrl+V` pasting, `@` local file references, Linux `xclip` / `wl-clipboard` setup, and the 6-step troubleshooting workflow.
2. **Direct audio/video reading & media budgets**: The `read` tool supports 7 audio + 8 video formats (≤ 20 MiB per file); in v2.6.4, video is sent only over Gemini native protocols while audio also allows `responses`-style protocols; dual-threshold budgets for images (25 MiB → 15 MiB) and audio+video (60 MiB / 4 items → 30 MiB / 2 items) protect the Prompt Cache.
3. **Automatic overflow recovery & safety checks**: Recovers automatically from `media-limit` / `payload-too-large` up to 4 times per step, and blocks password-protected PDFs before sending.
4. **TUI Media Viewer & lean history**: Preview media with `<leader>i` (zoom, frame-stepping, Picture-in-Picture); pasted media is stored by SHA-256 hash in `prompt-media/`, leaving lightweight path references in history with automatic 24-hour orphan cleanup.
5. **Native image generation & live progress**: Connecting an image model automatically provides `generate_image` (async background jobs, up to 16 reference images, `aspect` and `resolution`, all returned images saved, ≤ 20 MiB per reference image); since `v2.6.4`, the image models in your GitHub Copilot account work too; the TUI footer count + Jobs panel (`ctrl+d` to cancel) and the Desktop activity pill show progress in sync.
6. **v2.6 media extensions & Artifacts**: New Meta Muse Video 2, Google Interactions and DeepInfra image generation, and xAI video cancellation; experimental speech synthesis/transcription endpoints (the `v2.6.4` transcription endpoint also supports chat models with audio input, `model.variant`, and optional `images`) and Hex local dictation in Desktop (`⇧⌘M` / `Ctrl+Shift+M`); setting `experimental.artifacts: true` unlocks 4 Artifact tools with external publishing protected by explicit `artifact_publish` permissions.

---

## Related Lessons

- [2.1c AI's Basic Tools](/en/2-daily/01c-basic-tools) - Complete guide to built-in tools like `read`
- [2.3 Essential Keyboard Shortcuts](/en/2-daily/03-shortcuts) - Master the Leader key and everyday power shortcuts
- [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) - Learn how `opencode.json` and `experimental` options work
- [5.5 Permission Control](/en/5-advanced/05-permissions) - Fine-grained control over `generate_image` and `artifact_publish`
- [5.9b HTTP API Reference](/en/5-advanced/09b-remote-api) - Complete request examples for the speech synthesis, transcription, and Job cancellation endpoints
- [5.20 Context Compaction](/en/5-advanced/20-compaction) - Understand automatic compaction and media limit resets in long sessions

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

> The baseline is OpenCode `v2.6.4` (commit `a448ad5c1c124f63b3395a2099a9f19269282247`). The Desktop code for attaching pasted screenshots by path was checked against `v2.6.5`.

| Feature | File Path | Lines |
| --- | --- | --- |
| Supported audio/video MIME list (7 audio + 8 video) | [`packages/core/src/mime.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/mime.ts#L58-L76) | 58-76 |
| `read` tool media detection & 20 MiB read limit | [`packages/core/src/tool/read-filesystem.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/read-filesystem.ts#L14-L21) / [`134-146`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/read-filesystem.ts#L134-L146) | 14-21, 134-146 |
| `read` tool media model-content wrapping (text labels carry the path and MIME type since `v2.6.4`) | [`packages/core/src/tool/plugin/read.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/read.ts#L376-L397) | 376-397 |
| Media budget dual-threshold constants | [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/model-request.ts#L53-L58) | 53-58 |
| Audio/video protocol allowlists (`AUDIO_APIS` / `VIDEO_APIS`), xAI image formats, and encrypted PDF blocking | [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/model-request.ts#L166-L223) | 166-223 |
| Allowlist behavior tests: `chat-completions` rejects audio/video, `responses` allows audio but not video | [`packages/core/test/session-model-request.test.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/test/session-model-request.test.ts#L332-L361) | 332-361 |
| Inline media dual-threshold trimming (cache-preserving headroom) | [`packages/core/src/session/model-request.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/model-request.ts#L376-L445) | 376-445 |
| Automatic media count/payload limit learning & route memory | [`packages/core/src/session/media-limit.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/media-limit.ts#L44-L164) | 44-164 |
| Up to 4 media recoveries per step & compaction cleanup limits | [`packages/core/src/session/runner/llm.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/runner/llm.ts#L46) / [`320`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/runner/llm.ts#L320) / [`433-444`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/runner/llm.ts#L433-L444) / [`511-514`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/runner/llm.ts#L511-L514) | 46, 320, 433-444, 511-514 |
| Pre-stream `media-limit` / `payload-too-large` interception and retry | [`packages/core/src/session/runner/step.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/session/runner/step.ts#L253-L267) | 253-267 |
| Encrypted PDF open-password detection (R2-R6 & public-key) | [`packages/core/src/pdf.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/pdf.ts#L12-L48) | 12-48 |
| TUI clipboard image & text reading adapter | [`packages/tui/src/clipboard.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/clipboard.ts#L13-L53) | 13-53 |
| TUI Media Viewer shortcuts & playback/zoom implementation | [`packages/tui/src/component/media/viewer.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/media/viewer.tsx#L33-L67) / [`248-302`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/media/viewer.tsx#L248-L302) | 33-67, 248-302 |
| Default keybinds for Media Viewer & Picture-in-Picture | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/config/keybind.ts#L123) / [`204`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/config/keybind.ts#L204) / [`211`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/config/keybind.ts#L211) / [`310-312`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/config/keybind.ts#L310-L312) | 123, 204, 211, 310-312 |
| Pasted image/video SHA-256 disk persistence & 24h auto-cleanup | [`packages/tui/src/prompt/history.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/prompt/history.tsx#L138-L239) | 138-239 |
| Local pasted attachment 20 MiB limit & reload-on-send | [`packages/tui/src/component/prompt/local-attachment.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/prompt/local-attachment.ts#L6-L7) / [`110-131`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/component/prompt/local-attachment.ts#L110-L131) | 6-7, 110-131 |
| Native image generation tool `generate_image`: input/output formats and parameter schema (`images` 1-16, `aspect`, `resolution`) | [`packages/core/src/tool/plugin/image-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/image-generate.ts#L31-L93) | 31-93 |
| `aspect` / `resolution` validation, the generation request, and saving all returned images | [`packages/core/src/tool/plugin/image-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/image-generate.ts#L286-L305) / [`341-437`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/image-generate.ts#L341-L437) / [`442-463`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/image-generate.ts#L442-L463) | 286-305, 341-437, 442-463 |
| Copilot image model detection: `usableImage()` (type `image`, includes `/v1/images/generations`, policy not disabled) and `usableChat()` | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L199-L216) | 199-216 |
| Copilot image model construction: `type: "image"`, image input declared based on `/v1/images/edits`, excluded from the chat picker | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L256-L276) | 256-276 |
| `images` route: `@opencode/ai/providers/openai-compatible/images`, with `baseURL` set to `<root>/v1` | [`packages/core/src/github-copilot/models.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/github-copilot/models.ts#L314-L332) | 314-332 |
| Image models carry `User-Agent` / `X-GitHub-Api-Version` directly (`Generate.image` runs outside the session and bypasses the `http.request` hook) | [`github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L311-L323) / [`L332-L350`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L332-L350) | 311-323, 332-350 |
| Auto routing and the free title model exclude image models via `isChat` | [`github-copilot.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L419-L444) / [`L484-L508`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/github-copilot.ts#L484-L508) | 419-444, 484-508 |
| `generate_image` tool registration condition, model lookup, the "query models by `type: "image"`" hint, and reference-image support detection | [`packages/core/src/tool/plugin/image-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/image-generate.ts#L85-L88) / [`L118`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/image-generate.ts#L118) / [`L156-L159`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/image-generate.ts#L156-L159) / [`L268-L271`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/image-generate.ts#L268-L271) / [`L492-L494`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/image-generate.ts#L492-L494) | 85-88, 118, 156-159, 268-271, 492-494 |
| `github-copilot` entry in the built-in models.dev catalog: all 33 models are chat models, with no built-in image model | [`packages/core/src/models-dev/snapshot.txt`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/models-dev/snapshot.txt#L1) | 1 (single-line JSON) |
| `v2.6.4` changelog: Copilot image model support, and `read` media results carrying the path and MIME type | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L29) / [`L27`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L27) | 29, 27 |
| Aspect ratio and resolution tier schema (`1K` / `2K` / `4K`) | [`packages/schema/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/generate.ts#L46-L72) | 46-72 |
| Native video generation tool `generate_video` parameters, 100 MiB limit, and cancellation | [`packages/core/src/tool/plugin/video-generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/video-generate.ts#L27-L86) | 27-86, 202 |
| `experimental.image_generate` and `video_generate` (including `duration`) config schema | [`packages/schema/src/config/experimental.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/config/experimental.ts#L32-L67) | 32-67 |
| Background video generation service (polling interval, deadline, retention, multi-output naming, and live progress) | [`packages/core/src/video-generation.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/video-generation.ts#L38-L67) / [`124-177`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/video-generation.ts#L124-L177) / [`295-298`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/video-generation.ts#L295-L298) | 38-67, 124-177, 295-298 |
| Background Job types (`image` / `video` / `codemode`) and progress fields | [`packages/schema/src/job.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/job.ts#L9-L47) / [`76-89`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/job.ts#L76-L89) | 9-47, 76-89 |
| TUI footer job counts (scripts / image generation / video generation / subagents / Shell) | [`packages/tui/src/routes/session/composer/tabs.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/routes/session/composer/tabs.ts#L14-L46) | 14-46 |
| TUI Jobs panel: Scripts → Jobs rename, progress display, and cancellation | [`packages/tui/src/routes/session/composer/jobs-tab.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/routes/session/composer/jobs-tab.tsx#L19-L123) | 19-123 |
| TUI job labels (`Script` / `Image` / `Video`) and progress formatting | [`packages/tui/src/util/session.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/util/session.ts#L121-L145) | 121-145 |
| TUI footer live count and the shortcut that opens the panel | [`packages/tui/src/feature-plugins/prompt/footer.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/feature-plugins/prompt/footer.tsx#L26-L100) | 26-59, 84-100 |
| Default keybinds for opening the panel (`↓`) and `↑` / `↓` selection plus `ctrl+d` cancel in the Jobs panel | [`packages/tui/src/config/keybind.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/config/keybind.ts#L140) / [`259-261`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/config/keybind.ts#L259-L261) | 140, 259-261 |
| Desktop activity pill media job counts and progress | [`packages/desktop/features/subagents/src/jobs.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/features/subagents/src/jobs.rs#L241-L262) | 240-261; [`activity.rs:17-61`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/features/subagents/src/activity.rs#L17-L61) |
| Meta Muse Video 2 (`muse-video-2.0`) video protocol | [`packages/ai/src/protocols/meta-video.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/protocols/meta-video.ts#L9-L27) | 9-27 |
| Google Interactions image generation entry point | [`packages/ai/src/protocols/google-interactions-images.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/protocols/google-interactions-images.ts#L13-L19) | 13-19 |
| DeepInfra image generation entry point | [`packages/ai/src/providers/deepinfra/images.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/providers/deepinfra/images.ts#L1-L4) | 1-4 |
| xAI video job cancellation API | [`packages/ai/src/protocols/xai-video.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/src/protocols/xai-video.ts#L259-L266) | 259-266 |
| Notes on audio/video encoding extensions at the `@opencode/ai` layer | [`packages/ai/CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/ai/CHANGELOG.md#L13-L28) | 13-18, 22-23, 26, 28 |
| Experimental speech synthesis and transcription: route contract (the transcription endpoint description was updated in `v2.6.4`) | [`packages/protocol/src/groups/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/protocol/src/groups/generate.ts#L73-L103) | 73-103 |
| `SpeechRequest` / `TranscriptionRequest` / `TranscriptionResult` schema (since `v2.6.4`, the transcription request has one more optional field, `images`) | [`packages/schema/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/generate.ts#L172-L242) | 172-242 |
| Chat-model transcription path `transcribeWithLanguageModel` (`timestamps` / `images` validation, system prompt, `content-filter` error) | [`packages/core/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/generate.ts#L304-L400) | 304-400 |
| `transcription` entry point: audio / image pre-validation and the three-way model routing | [`packages/core/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/generate.ts#L402-L470) | 402-470 |
| Speech synthesis (streaming audio) and the audio format mapping `speechTypes` | [`packages/core/src/generate.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/generate.ts#L472-L506) / [`L78-L85`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/generate.ts#L78-L85) | 472-506, 78-85 |
| `Model.supportsAudio()` / `Model.supportsImage()` | [`packages/core/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/model.ts#L430-L436) | 430-436 |
| `Model.Ref` (including `variant`) and the model type enum | [`packages/schema/src/model.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/model.ts#L20-L44) / [`L67`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/model.ts#L67) | 20-44, 67 |
| `v2.6.4` changelog: transcription endpoint extensions | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L22) | 22 |
| Desktop Hex voice dictation (shortcut, push-to-talk, dependency on Hex) | [`packages/desktop/features/dictation/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/features/dictation/src/lib.rs#L1-L47) | 1-21, 47 |
| Desktop: pasting an image inserts the `@` reference at the end of the selection instead of overwriting selected text | [`packages/desktop/apps/desktop/src/shell/view/composer.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/shell/view/composer.rs#L63-L73) | 63-73 |
| Desktop: message preview inline cap `INLINE_MAX = 4 * 1024` and the user-attachment fingerprint refresh | [`preview.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-kit/src/model/preview.rs#L42) / [`stamps.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/apps/desktop/src/shell/view/session/stamps.rs#L610-L634) | 42, 610-634 |
| `v2.6.4` changelog: paste no longer overwrites the selection, and image attachments over 4 KiB survive reloads | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L86) / [`L89`](https://github.com/anomalyco/opencode/blob/v2.6.4/CHANGELOG.md#L89) | 86, 89 |
| Desktop `v2.6.5` inline image limit and file path handling for pasted images | [`session-view/src/composer/attachments.rs`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/desktop/crates/session-view/src/composer/attachments.rs#L225-L267) · [`session/composer/attachments.rs`](https://github.com/anomalyco/opencode/blob/v2.6.5/packages/desktop/apps/desktop/src/session/composer/attachments.rs#L130-L176) | 225-267, 130-176 |
| Default dictation shortcut `mod+shift+m` | [`packages/desktop/crates/opencode-ui/src/keymap/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/desktop/crates/opencode-ui/src/keymap/mod.rs#L280) | 280 |
| `artifacts` and `rich_media` feature flag registry | [`packages/schema/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/schema/src/config/flag.ts#L10-L62) | 10-62 |
| TUI feature flag reading (`OPENCODE_FLAGS` and the TUI config) | [`packages/tui/src/config/flag.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/tui/src/config/flag.ts#L7-L29) | 7-29 |
| Artifacts core service, local provider, and inline limits | [`packages/core/src/artifact.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/artifact.ts#L40-L87) / [`255-306`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/artifact.ts#L255-L306) / [`653-668`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/artifact.ts#L653-L668) / [`876-878`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/artifact.ts#L876-L878) | 40-87, 255-306, 653-668, 876-878 |
| 4 built-in Artifact tools & directory size caps | [`packages/core/src/tool/plugin/artifact.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/artifact.ts#L188-L301) / [`325-326`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/tool/plugin/artifact.ts#L325-L326) | 188-301, 325-326 |
| `artifact_publish` explicit-permission allowlist | [`packages/core/src/permission/policy.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/permission/policy.ts#L58-L67) | 58-67 |
| OpenCode Console Artifact provider implementation | [`packages/core/src/plugin/provider/opencode-artifacts.ts`](https://github.com/anomalyco/opencode/blob/v2.6.4/packages/core/src/plugin/provider/opencode-artifacts.ts#L89-L143) | 89-143 |

**Key Constants**:
- `MAX_MEDIA_INGEST_BYTES = 20 * 1024 * 1024`: Single-file media size cap for the `read` tool (20 MiB)
- `AUDIO_APIS = Set(["generate-content", "interactions", "responses"])` / `VIDEO_APIS = Set(["generate-content", "interactions"])`: The protocol allowlists permitted to carry audio / video in v2.6.4
- `IMAGE_BYTES_TRIGGER = 25 MiB` / `IMAGE_BYTES_TARGET = 15 MiB`: Dual thresholds for the inline image budget
- `AUDIO_VIDEO_TRIGGER = { bytes: 60 MiB, count: 4 }` / `AUDIO_VIDEO_TARGET = { bytes: 30 MiB, count: 2 }`: Dual thresholds for the combined audio+video inline budget
- `MAX_MEDIA_RECOVERIES = 4`: Maximum automatic media-trimming retries per step
- `MAX_INPUT_BYTES = 20 * 1024 * 1024` / `DOWNLOAD_TIMEOUT = 30s` / `GENERATE_TIMEOUT = 30m`: Input size limit, remote download timeout, and generation timeout for `generate_image`
- `generate_image` reference image cap `Schema.isMaxLength(16)`; the output extension table `EXTENSIONS` covers 10 formats
- `INTERVAL = 5s` / `DEADLINE = 2h` / `RETENTION = 24h`: Video job polling interval, deadline, and record retention period
- `MAX_HISTORY_ENTRIES = 50` / `PROMPT_MEDIA_GRACE_MS = 24h`: TUI history entry cap and the cleanup grace period for orphaned persisted media files
- `explicitActions = ["artifact_publish"]`: Explicit-approval actions never auto-approved by global `"permission": "allow"`
- `composer.script.cancel = ctrl+d`: Default keybind for canceling the selected job in the Jobs panel
- `HOLD = 0.3s`: Push-to-talk threshold for Desktop dictation

**Key Functions**:
- `SessionModelRequest.boundMedia()`: Trims oldest inline media against default and learned limits to preserve Prompt Cache stability
- `MediaLimit.parseMediaCountLimit()` / `recordCountFailure()` / `recordPayloadFailure()`: Learns count and byte limits from provider rejection errors
- `Pdf.needsPassword()`: Parses the PDF `/Encrypt` dictionary before sending to accurately block files that require an open password
- `persistablePrompt()` / `prunePromptMedia()`: Persists pasted images/videos by SHA-256 hash under `prompt-media/` and automatically reclaims orphaned files
- `ImageGenerateTool.Input`: The input schema for `generate_image`, including `images` (1-16), `aspect`, and `resolution`
- `VideoGeneration.videoPath()`: Naming rule for multi-output files (the first uses the original path, the rest add `-1`, `-2`, …)
- `usableImage()` / `usableChat()` / `isChat()`: The Copilot plugin separates image models from chat models in the account's `/models`; Auto routing and title generation use only the chat models filtered by `isChat`
- `routeFor(modelID, advertised, root)`: Copilot's protocol routing; the `images` endpoint uses the `openai-compatible/images` package with `baseURL` set to `<root>/v1`
- `transcribeWithLanguageModel()`: The `v2.6.4` chat-model transcription path, handling `timestamps` / `images` validation, the system prompt, and the `content-filter` error
- `insert_pasted_image_mention()`: Inserts the `@` reference at the end of the selection when pasting an image in Desktop, preserving the selected text
- `VideoGeneration.toJobProgress()` / `formatVideoMessage()`: Converts video job state into Job progress and stage text
- `listedJobs()` / `jobLabel()` / `jobProgress()` / `busyCounts()`: The TUI's filtering, labels, progress, and counts for script and media jobs

</details>
