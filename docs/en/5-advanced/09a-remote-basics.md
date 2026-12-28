---
title: "OpenCode Remote Mode & Web UI Pairing (opencode serve Guide)"
subtitle: "Server startup, background service, remote connections, and secure networking"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.9a"
duration: "30 minutes"
level: "Advanced"
description: "Run OpenCode remotely via opencode serve or background service, pair browsers and devices securely with opencode pair, and fix reverse proxy or expired link issues."
tags:
  - "Server"
  - "Remote"
  - "Web"
  - "Secure Networking"
prerequisite:
  - "5.1a Configuration Basics"
---

# 5.9a Remote Mode Basics

> 💡 **In one sentence**: In OpenCode `v2.6.3`, run `opencode serve` in the foreground (serving both the HTTP API and the built-in Web UI on the same port), keep `opencode service` running in the background, add `--server <url>` for remote connections, and manage passwords through `OPENCODE_PASSWORD`. Since `v2.6.0`, the Web UI runs on a Rust/WebAssembly engine and browser pairing no longer depends on cookies.

## Which process is the browser trying to reach?

- **Foreground `opencode serve`**. Use the address printed by that terminal and the password for that instance. Its port can differ from the background service.
- **Background service**. Find its address with `opencode service status`. To pair again, run `opencode pair` on the server and open the new link in your own browser. The link works once and the command prints its expiry.
- **A second device**. Its `127.0.0.1` points to itself. Confirm that the server address is reachable on your authorized network before troubleshooting sign-in. Keep pairing links, QR codes and passwords private.

The [v2.6.6 pairing implementation](https://github.com/anomalyco/opencode/blob/v2.6.6/packages/cli/src/commands/handlers/pair.ts#L14-L61) shows how the command uses the background service.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/remote-basics-notes.mini.webp" alt="5.9a Remote Mode Basics Study Notes" data-zoom-src="/images/5-advanced/remote-basics-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Start a password-protected server with `opencode serve` and use both the HTTP API and the built-in Web UI on the same port
- Confirm that your browser meets the minimum version requirements for the `v2.6` Web UI, and know how features differ between mobile and desktop
- Manage the local persistent background service with `opencode service`, including its bind address, port, CORS origins, and environment variables
- Connect remotely from another terminal, browser, or app using `opencode --server <url>` and `opencode pair`, and explain the cookie-free pairing flow introduced in `v2.6`
- Preserve the correct cache headers behind reverse proxies such as Nginx or Caddy so the Web UI doesn't go blank after an upgrade
- Understand the experimental `opencode machine` workflow for cross-machine execution and how to enable it
- Build secure remote access using SSH tunnels, Tailscale, or an HTTPS reverse proxy, and configure corporate proxies and self-signed CA certificates properly

---

## Your Current Challenges

- You want to run OpenCode on a cloud VM or company dev box and work with it from your laptop or browser
- You followed an older `v1` guide and ran `opencode web`, `opencode attach`, or `--mdns`, only to hit errors
- After upgrading to `v2.6`, the Web UI only tells you to update your browser, or a phone or tablet you paired before has to sign in again
- Your server sits behind Nginx or Cloudflare, and after a Web UI upgrade the page goes blank, old and new files get mixed up, or authentication just keeps spinning
- Once the server is running, you aren't sure how to retrieve its password, or remote connections keep failing authentication or refusing to connect
- Your corporate network requires a proxy or a self-signed CA certificate, and the background service often can't reach model endpoints

---

## 🎒 Before You Start

- [ ] Completed [5.1a Configuration Basics](/en/5-advanced/01a-config-basics), with `opencode` running normally on your machine
- [ ] Familiar with basic terminal commands and environment variables (`export`, `ssh`)
- [ ] For browser access: with `v2.6.4+`, Chrome / Edge 114+, Firefox 112+, or Safari / iOS 17.4+ is enough (if still on `v2.6.0`–`v2.6.3`, JSPI-capable Chrome / Edge 137+, Firefox 153+, or Safari 27+ is required)

---

## Architecture: One Port, Every Client

OpenCode v2 uses a client–server architecture. Even when you launch the interactive TUI with a plain `opencode` command, the CLI connects to (or spawns) a local OpenCode HTTP server underneath, and the TUI talks to it as a client.

From `v2.5.1` through `v2.6.3`, the OpenCode server exposes two capabilities on the **same port**:

1. **HTTP API and SSE Event Stream**: Mounted under `/api/*` (with the OpenAPI 3.1 spec at `/openapi.json` and pairing redemption at `/auth/connect/:code`)
2. **Built-in Web UI**: Non-API routes serve the bundled frontend assets directly—open the server URL in a browser to reach the login screen and full Web UI

```text
┌────────────────────────────────────────────────────────────────┐
│                 OpenCode Server (Single Port)                  │
│  ┌──────────────────────────────┐  ┌────────────────────────┐  │
│  │ HTTP API (/api/*)            │  │ Built-in Web UI (/*)   │  │
│  │ Pairing /auth/connect/:code  │  │ Rust + Rune (Wasm)     │  │
│  └──────────────────────────────┘  └────────────────────────┘  │
└────────────────────────────────────────────────────────────────┘
          ▲               ▲               ▲               ▲
          │               │               │               │
     ┌────┴────┐     ┌────┴────┐     ┌────┴────┐     ┌────┴────┐
     │   TUI   │     │ Browser │     │ CLI/Run │     │ Client  │
     │  Mini   │     │ Desktop │     │   API   │     │  HTTP   │
     └─────────┘     └─────────┘     └─────────┘     └─────────┘
```

### v2.6 and Later: The Web UI Moves to Rust/WebAssembly

`v2.6.0` replaced the entire foundation of the built-in Web UI. 4 of these changes matter directly for remote use:

| Change | Details |
| --- | --- |
| Rendering engine | The Web UI embedded in `opencode serve` is now WebAssembly compiled from the same Rust codebase as Desktop (Rune), with `app.js` + `app_bg.wasm` + `boot.js` as the entry point; desktop and browser run the very same application |
| Browser requirements | **`v2.6.4+` switches to standard async WebAssembly**, broadening support to **Chrome / Edge 114+, Firefox 112+, and Safari / iOS 17.4+** (no longer requiring JSPI, which `v2.6.0`–`v2.6.3` required). WebGPU is optional—without it, rendering falls back to the CPU |
| Mobile | On narrow phone screens, the terminal panel gains a touch bar along the bottom with keys such as `Esc`, `Tab`, `Ctrl`, and the arrow keys (tapping `Ctrl` locks it once; double-tapping within 350 ms keeps it locked), so you can operate Shell and TUI without a physical keyboard |
| Not yet supported | Office document previews and inline PDF previews are not yet available in the Web UI; the native Desktop app retains full support |

::: warning ⚠️ An Outdated Browser Stops at the Boot Page
In `v2.6.4+`, `boot.js` checks WebAssembly reference-types, fixed-width SIMD, and extended-const support via `WebAssembly.validate` (matching Chrome / Edge 114+, Firefox 112+, and Safari / iOS 17.4+), with the unsupported-browser notice localized across all 62 locales; earlier `v2.6.0`–`v2.6.3` builds checked `WebAssembly.Suspending` (JSPI). If you see this notice, upgrade the server to `v2.6.4+` or update your browser first—there is no need to dig through the server logs.
:::

### Choosing Among the Three Running Modes

| Mode | Command | Characteristics | Best For |
| --- | --- | --- | --- |
| Everyday Interactive | `opencode` / `opencode mini` | Automatically reuses or starts the local background service; add `--standalone` to use a private server for this invocation | Local day-to-day development |
| Foreground Server | `opencode serve` | Runs in the foreground, serves the HTTP API and Web UI on the same port, logs directly to the terminal | Remote hosts, Docker, systemd units |
| Background Service | `opencode service` | Runs persistently in the background via `opencode serve --service`, persisting settings to `service.json` | Long-lived local reuse, browser pairing, multi-terminal sharing |

### Old Syntax → Correct Syntax in v2.6.3

If you read older `v1` remote-mode guides, or are upgrading from `v2.5.x`, note that the following old syntax has changed or been removed in `v2.6.3`:

| Old Syntax | Correct in v2.6.3 |
| --- | --- |
| `opencode web` | Removed. Use `opencode serve`, which co-hosts the built-in Web UI on the same port |
| `opencode attach <url>` | Removed. Use `opencode --server <url>` or `opencode mini --server <url>` |
| `opencode run --attach <url>` | Removed. Use `opencode run --server <url>` |
| `opencode serve --mdns` | Removed. Built-in mDNS service discovery is no longer included |
| Top-level `server` block in `opencode.json` | Removed. Pass flags to `opencode serve` for foreground runs, or use `opencode service set` for the background service |
| `OPENCODE_SERVER_USERNAME` | Removed. The HTTP Basic Auth username is fixed to `opencode` |
| `OPENCODE_SERVER_PASSWORD` | Still honored, but takes lower precedence than the newer `OPENCODE_PASSWORD` |
| `http://localhost:4096/doc` | Removed. The OpenAPI specification now lives at `GET /openapi.json` |
| The `opencode_session` cookie used for browser pairing | No longer issued or accepted since `v2.6.0`. The Web UI now stores the pairing token explicitly, so previously paired devices must pair again (see "Authentication and Passwords") |

---

## Starting a Foreground Server: `opencode serve`

To start a server directly in the foreground on a remote host or in a terminal, use `opencode serve`. No extra command is needed to serve both the HTTP API and the browser Web UI.

### Syntax and All Options

```bash
opencode serve [--hostname <host>] [--port <port>] [--cors <origin>] [--service | --stdio]
```

| Option | Description | Default |
| --- | --- | --- |
| `--hostname <host>` | Bind address | `127.0.0.1` |
| `--port <port>` | Listening port (`0`–`65535`); when omitted, starts at `4096` and increments automatically if already in use | Starts at `4096` and increments |
| `--cors <origin>` | Additional allowed CORS origins; repeatable | Empty (built-in allowlist only) |
| `--service` | Run in background service mode (invoked internally by `opencode service start`) | `false` |
| `--stdio` | Stdio mode: writes a single `{"url": ...}` line to stdout when ready and exits when stdin closes (used internally by `--standalone`) | `false` |

Note: `--service` and `--stdio` are mutually exclusive; passing both exits with an error.

::: info 🤔 Which CORS Origins Are Allowed by Default?
Even without `--cors`, the server automatically allows `http://localhost:*`, `http://127.0.0.1:*`, `oc://renderer*`, `tauri://localhost`, `http://tauri.localhost`, `https://tauri.localhost`, and `https://*.opencode.ai`. You only need `--cors` when a custom frontend hosted on another domain calls the API cross-origin.
:::

### Startup Examples and Expected Output

```bash
# 1. Minimal startup (loopback only, auto-selecting a free port starting at 4096)
opencode serve

# Expected output:
# server listening on http://127.0.0.1:4096
# server password <randomly generated password>
```

Open `http://127.0.0.1:4096` in your browser to reach the OpenCode Web UI login screen. Enter `opencode` as the username and the randomly generated password printed on the second line.

To pin a fixed password, bind a specific port, or accept connections from a LAN or reverse proxy:

```bash
# 2. Pin a password, listen on all interfaces, and bind a fixed port
export OPENCODE_PASSWORD="your-strong-password"
opencode serve --hostname 0.0.0.0 --port 4096

# Expected output (no random password is printed when OPENCODE_PASSWORD is set):
# server listening on http://0.0.0.0:4096

# 3. Allow multiple additional CORS origins
opencode serve --port 4096 \
  --cors https://console.example.com \
  --cors http://localhost:5173
```

::: warning ⚠️ Don't Put a `server` Block in `opencode.json` or Pass `--mdns`
In the `v2.6.3` config schema, the top level no longer has a `server` section, and `opencode serve` has no `--mdns` flag. Pass listening options via CLI flags for foreground runs, or persist them to a dedicated `service.json` via `opencode service set` for the background service.
:::

---

## Authentication and Passwords

In `v2.6.3`, the OpenCode server **always enforces authentication**. There is no longer an unauthenticated mode when no password is set.

### Credentials and Environment Variable Precedence

| Item | Rule |
| --- | --- |
| Username | Fixed to `opencode` (`OPENCODE_SERVER_USERNAME` has been removed and has no effect) |
| Primary password variable | `OPENCODE_PASSWORD` (read first by both foreground `serve` and `--server` clients) |
| Legacy fallback variable | `OPENCODE_SERVER_PASSWORD` (still supported, but overridden by `OPENCODE_PASSWORD`) |
| When unset | Foreground `opencode serve` generates a random 32-byte password on every launch and prints `server password ...`; background `opencode service` generates one on first start and saves it to `service.json` |
| Pairing token | The `<seconds>.<signature>` token redeemed from `GET /auth/connect/:code`; it can replace the password in `Authorization: Basic`, and the username must still be `opencode` |

### Password Rotation and Session Revocation

Whether a client authenticates directly with the password or a browser authenticates with a pairing token, the underlying signing key is derived from the server password. **Changing the server password immediately invalidates all previously paired device sessions**, requiring them to sign in or pair again.

::: danger ⚠️ HTTP Basic Auth Does Not Encrypt Traffic
HTTP Basic Auth merely Base64-encodes `opencode:<password>`—it is not encryption. Connecting over plain `http://` across the public internet or untrusted Wi-Fi exposes your password in cleartext. For cross-network access, always use an SSH tunnel, Tailscale, or an HTTPS reverse proxy as described below.
:::

### v2.6 Breaking Change: Pairing No Longer Uses Cookies

In `v2.5.x`, opening the pairing link in a browser let the server redeem the pairing code and issue an `HttpOnly` `opencode_session_<port>` cookie. `v2.6.0` removed this mechanism:

1. **The server no longer issues or accepts `opencode_session` cookies**. A request is judged only by the two explicit credential types—`Authorization: Basic` or `?auth_token=`—and the username is strictly validated to equal `opencode`.
2. **A browser hitting `GET /auth/connect/:code`** (with `Accept: text/html`) receives nothing but a `302` redirect to `/#pair=<pairing-code>`. This step neither consumes the pairing code nor writes a cookie, and the response carries `Cache-Control: no-store`.
3. **The Web UI performs the redemption itself**: after the page loads, it takes `#pair=` from the address bar (and scrubs it from the URL), then requests the same `GET /auth/connect/:code` with `Accept: application/json`, and explicitly saves the returned `{ "token": "..." }` in the browser's local storage.
4. **Every subsequent API request** sends `Authorization: Basic base64(opencode:<token>)` along with same-origin cookies (`credentials: 'same-origin'`), so the Web UI also works behind reverse proxies guarded by forward-auth cookies or HTTP Basic (fixed in `v2.6.3`).

So when upgrading from `v2.5.x` to `v2.6.x`, **every previously paired browser must pair again**: run `opencode pair` once more, or simply enter the server password on the Web UI's login page.

Here is how an API client (script, CI job, or custom frontend) redeems a pairing code:

```bash
# 1. Exchange the pairing code for a token (send Accept: application/json explicitly; an Accept containing text/html is treated as a browser and redirected)
PAIR_TOKEN=$(curl -sS -H "Accept: application/json" \
  "http://127.0.0.1:49374/auth/connect/<one-time-pairing-code>" | jq -r '.token')

# 2. Then use the token as the password; the username must be opencode
curl -sS -u "opencode:${PAIR_TOKEN}" http://127.0.0.1:49374/api/info | jq .
```

Pairing codes are valid for 5 minutes and can be used only once; a failed redemption returns `401` with the error message `Pairing link expired or already used`.

---

## Managing the Background Service: `opencode service`

When you run commands like `opencode`, `opencode auth`, or `opencode api`, the CLI automatically connects to the local background service—starting it if it isn't running yet. (The only exception is `opencode run`, which falls back to an ephemeral private server if the background service isn't already running, leaving no daemon behind afterward.)

Manage this persistent background service with `opencode service`:

### Lifecycle Commands

```bash
opencode service status     # Prints the URL if running, or "stopped"
opencode service start      # Starts the background service and prints its URL
opencode service restart    # Restarts the background service and prints its URL
opencode service stop       # Stops the background service
```

### Reading and Writing Service Configuration

```bash
opencode service get                     # Show all settings (redacts password and remote.route)
opencode service get password            # Print the current background service password
opencode service get env HTTPS_PROXY     # Read a single environment variable

opencode service set hostname 0.0.0.0    # Allow LAN devices to connect
opencode service set port 4096           # Pin the background service port
opencode service set password my-secret  # Pin a fixed password
opencode service set cors https://a.example.com,https://b.example.com
opencode service set env HTTPS_PROXY http://proxy.corp:8080

opencode service unset port              # Clear the custom port and restore the default
opencode service unset env HTTPS_PROXY   # Remove a single environment variable
```

<AdInArticle />

### All Configurable Keys

Background service settings are stored in `service.json` inside the global config directory (locate it with `opencode debug paths config`; file permissions are `0600`). 7 keys are supported:

| Key (`key`) | Example Value | Description |
| --- | --- | --- |
| `disabled` | `true` / `false` | When `true`, disables the background service so all commands use a private server; also stops any running background service |
| `remote` | `true` / `false` | Enables or disables OpenTunnel remote tunnel access |
| `hostname` | `0.0.0.0` / `127.0.0.1` | Bind address for the background service (default `127.0.0.1`) |
| `port` | `1`–`65535` | Listening port. When unset, the main channel defaults to `49374` (`0xc0de`) on Linux/macOS and `28894` (`0x70de`) on Windows (avoiding Hyper-V/WSL reserved port ranges) |
| `password` | `<string>` | Background service password; generated randomly and saved on first start if unset |
| `cors` | Comma-separated origins | Additional allowed HTTP(S) CORS origins; must not include a path or trailing slash |
| `env` | `set env <KEY> <VAL>` | Environment variables injected into the background service (`XDG_STATE_HOME` is automatically stripped to keep the registration path consistent) |

::: tip 💡 When Do Configuration Changes Take Effect?
Changing any of `remote`, `hostname`, `port`, `password`, `cors`, or `env`—or setting `disabled` to `true`—causes `opencode service set` / `unset` to stop the currently running background service first. Run `opencode service start` to bring it back immediately, or let the next `opencode` command launch it with the updated settings.
:::

---

## Remote Connections, Pairing, and Remote Machines

### 1. Connecting the CLI / TUI to a Remote Server: `--server <url>`

In `v2.6.3`, the standalone `opencode attach` command is gone. Instead, pass the global `--server <url>` option to point local clients directly at a specific server:

```bash
# Connect to a remote server and open the TUI
OPENCODE_PASSWORD="your-strong-password" opencode --server http://192.168.1.100:4096

# Connect to a remote server and open the compact Mini UI
OPENCODE_PASSWORD="your-strong-password" opencode mini --server http://192.168.1.100:4096

# Send a task to the remote server from an automation script (reusing services such as MCP servers that are already running remotely)
OPENCODE_PASSWORD="your-strong-password" opencode run --server http://192.168.1.100:4096 "Inspect the project build scripts"

# List sessions on the remote server or call the API directly
OPENCODE_PASSWORD="your-strong-password" opencode session list --server http://192.168.1.100:4096
OPENCODE_PASSWORD="your-strong-password" opencode api get /api/info --server http://192.168.1.100:4096
```

Keep these 5 rules in mind when using `--server`:

1. **Scheme inference**: When `http://` or `https://` is omitted, loopback addresses (`localhost`, `127.x.x.x`, `::1`) default to `http://`, while all other hosts default to `https://` (to prevent leaking passwords in cleartext). Always write `http://` explicitly when connecting to a plaintext LAN `opencode serve` instance.
2. **Mutually exclusive with `--standalone`**: `--standalone` starts a temporary private server for that invocation and cannot be combined with `--server`.
3. **Supported commands**: Only server-backed commands accept `--server`: the default TUI, `mini`, `run`, `api`, `session`, `auth`, `mcp list/auth/logout`, `plugin list/check/update`, `models`, `stats`, `reload`, `debug agents/config/heap-dump`, and `machine`. Commands like `serve`, `service`, `pair`, `acp`, `upgrade`, and `uninstall` do not accept `--server`.
4. **Version mismatch warning**: Upon connecting, the client calls `GET /api/info` as a health check. If the remote server version differs from the local CLI version, a warning is written to stderr, but the connection still proceeds.
5. **Per-server UI state** (new in `v2.6`): the TUI stores tabs and terminal selection separately for each `--server` address, so different servers never bleed into one another. The trade-off is that after upgrading from `v2.5.x`, existing remote sessions open with a blank tab the first time; a TUI connected to the local background service is unaffected.

If a connection fails, match the CLI error message to find the root cause:

| Error Message | Root Cause | How to Fix |
| --- | --- | --- |
| `Server at <url> requires a password; set OPENCODE_PASSWORD` | `OPENCODE_PASSWORD` is not set | Export the same `OPENCODE_PASSWORD` on the client as on the server |
| `Server at <url> rejected the password` | Password mismatch | Verify the server password (check with `opencode service get password` for the background service) |
| `Could not reach server at <url>: ...` | Server is not running, bound to the wrong address, or blocked by a firewall | Confirm the server is running and `--hostname` is not limited to `127.0.0.1` |
| `Server at <url> did not provide a compatible V2 health response` | Wrong host/port—the target is not an OpenCode v2 server | Check the port and reverse-proxy path rules |

### 2. One-Click Browser or App Pairing: `opencode pair`

Instead of typing a long random password into the browser on a phone, tablet, or another computer, generate a one-time pairing link with `opencode pair` (this relies on the local background service; if disabled, run `opencode service unset disabled` first):

```bash
# Generate a local/LAN pairing link
opencode pair

# Expected output:
#   Open a link to connect. Links work once and expire in 5 minutes.
#
#   http://127.0.0.1:49374/auth/connect/<one-time-pairing-code>
```

When you open this link in a browser, the server simply redirects you to `/#pair=<pairing-code>`; the actual redemption is performed by the Web UI, which exchanges the code for a session token with `Accept: application/json` and stores it locally in the browser (see "v2.6 Breaking Change" above for the complete flow). The token's signing key derives from the server password, so it stays valid as long as the password doesn't change. When a non-loopback address reachable from other devices is available, the terminal also prints a QR code for scanning with an app.

`opencode pair` supports three options:

| Option | Description |
| --- | --- |
| `--url <url>` | Specify the external HTTP(S) base URL used in the pairing link (ideal when sitting behind an Nginx or Caddy reverse proxy) |
| `--remote` | Generate an encrypted public pairing link through OpenTunnel; prompts for interactive confirmation the first time it is enabled |
| `-y, --yes` | Skip the first-time confirmation prompt for `--remote` (required in non-interactive shells) |

Note: `--remote` and `--url` cannot be used together. If you pass neither `--remote` nor `--url` and the background service listens only on `127.0.0.1`, the CLI also prints a ready-to-run `ssh -L` port-forwarding command to remind you how to open the link securely over SSH.

::: tip 💡 Don't Want to Run `opencode pair`? Put the Credentials in the Address Bar
The `v2.6` Web UI accepts credentials directly in the address: `https://opencode.example.com/#token=<password-or-pairing-token>` (`?password=` and `?auth_token=` are also accepted). The very first thing the page does on startup is strip these parameters from the address bar with `history.replaceState`; it saves them to local storage only after the server has accepted them.
:::

::: info 🔒 Enterprise Policy Enforcement
If an enterprise configuration sets a `deny` rule for `experimental.server.pair` under `policies`, the server refuses to issue pairing codes, blocks remote tunnels, and returns `403 Forbidden` to external or already-paired device requests.
:::

### 3. Managing Remote Machines: `opencode machine` (Experimental)

In `v2.6.3`, beyond connecting a local terminal to a remote server, OpenCode also ships an experimental **`opencode machine`** capability: an `opencode-worker` running on another machine connects back to your OpenCode server, allowing AI tools to work directly on files and processes across machines.

`machine` is gated by the server-side `machines` feature flag, which is off by default in stable releases. Enable it in your global `opencode.json` and restart the background service:

```jsonc
// ~/.config/opencode/opencode.json
{
  "experimental": {
    "machines": true
  }
}
```

```bash
# Restart the background service to apply the flag
opencode service restart

# List registered remote machines
opencode machine list
```

`opencode machine` works only with the background service or `--server <url>`; it does not support `--standalone`. Its four subcommands are:

| Subcommand | Purpose | Common Options |
| --- | --- | --- |
| `opencode machine add <name>` | Register a new machine and print a one-time join string | `--url <url>` to specify an externally reachable URL; `--replace` to rotate keys for an existing machine |
| `opencode machine list` | Show all machines along with online status, architecture, and connection type | — |
| `opencode machine remove <name>` | Remove a registered remote machine | — |
| `opencode machine update [name]` | Remotely update `opencode-worker` on target machines | `--all` for all online machines, `--to <version>`, `--force` to force restart, `--wait` to wait for reconnection |

### 4. Remote-Specific Launch Options: Remote-Only Mode and Read-Only Mode

`v2.6` added a few Desktop launch options for the "connect to a remote server only" scenario:

| Option | Effect |
| --- | --- |
| `--server <url>` / `OPENCODE_SERVER_URL` | Connect directly to the specified server at startup instead of using the local "This computer" server slot |
| `--no-local-server` / `OPENCODE_NO_LOCAL_SERVER=1` | Force this run to be remote-only: disables the local server slot and leaves saved settings untouched |
| `--read-only` | Read-only mode: turns off sending messages, answering permission requests, stopping runs, creating sessions, and terminal input—ideal for demos or watching along |

`OPENCODE_NO_LOCAL_SERVER` accepts `1`, `true`, or `yes` (case-insensitive) as enabling values. These options apply only to the native Desktop app; the Web UI has no local server slot, so they simply don't apply there.

---

## Secure Networking Patterns (3 Recommended Setups)

In production, **never** expose `opencode serve --hostname 0.0.0.0` directly on a bare public port. Choose one of the three setups below based on your team size and network topology:

### Option 1: SSH Port Forwarding (Best for Solo Remote Development)

Keep the server listening strictly on `127.0.0.1`—no firewall changes, no exposed public port:

```bash
# 1. Start on the remote server (listens only on 127.0.0.1:4096 by default)
export OPENCODE_PASSWORD="your-strong-password"
opencode serve --port 4096

# 2. Open an encrypted SSH tunnel from your laptop
ssh -N -L 4096:127.0.0.1:4096 user@your-server.example.com

# 3. Open http://127.0.0.1:4096 in your local browser, or connect the local TUI:
OPENCODE_PASSWORD="your-strong-password" opencode --server http://127.0.0.1:4096
```

All traffic travels inside the encrypted SSH tunnel with zero public attack surface.

### Option 2: Tailscale / Private WireGuard Mesh (Least Hassle for Multiple Devices)

If your workstation, laptop, and phone share a Tailscale tailnet, bind OpenCode exclusively to the machine's Tailscale IP (for example, `100.64.12.34`):

```bash
# Approach A: Bind a foreground server to the Tailscale IP
export OPENCODE_PASSWORD="your-strong-password"
opencode serve --hostname 100.64.12.34 --port 4096

# Approach B: Bind the persistent background service to the Tailscale IP
opencode service set hostname 100.64.12.34
opencode service set port 4096
opencode service set password "your-strong-password"
opencode service start
```

You get anytime access from any device on your private mesh—including QR-code pairing from your phone via `opencode pair`—without ever touching the public internet.

### Option 3: HTTPS Reverse Proxy (Best for Team Access or a Fixed Domain)

To serve OpenCode on a company domain such as `https://opencode.example.com`, keep OpenCode bound to `127.0.0.1:4096` and terminate TLS in front of it with Nginx or Caddy.

For Nginx, three directives are mandatory: **disable proxy buffering** (otherwise SSE streams stall), **forward WebSocket upgrade headers** (required by PTY and MCP), and **raise the read timeout**:

```nginx
server {
    listen 443 ssl http2;
    server_name opencode.example.com;

    ssl_certificate     /etc/ssl/certs/opencode.pem;
    ssl_certificate_key /etc/ssl/private/opencode.key;

    location / {
        proxy_pass http://127.0.0.1:4096;
        proxy_http_version 1.1;

        # Forward host and client address headers
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

        # Enable WebSockets (PTY / Client MCP / Machine Link)
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";

        # Critical: disable buffering and extend timeouts so SSE events stream in real time
        proxy_buffering off;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;

        # Do not add expires or Cache-Control: immutable for app.js / app_bg.wasm
        # Just pass through the upstream Cache-Control: no-cache and ETag as-is
    }
}
```

#### New in v2.6: Cache Rules for the Web UI

The `v2.6` Web UI ships with filenames that carry no content hash (`app.js`, `app_bg.wasm`, `boot.js`), so the server returns `Cache-Control: no-cache` plus an `ETag` for every file, letting the browser revalidate with `If-None-Match` on each load and receive a `304` when nothing has changed. A reverse proxy works out of the box as long as you don't "optimize" these two response headers away:

| ❌ Common Reverse-Proxy Mistake | ✓ Correct Approach |
| --- | --- |
| `location ~* \.(js\|wasm)$ { expires max; add_header Cache-Control immutable; }` | Don't force caching rules; keep the server's `Cache-Control: no-cache` and `ETag` |
| Dropping `ETag` with `proxy_hide_header ETag;` or a "performance tuning" template | Keep `ETag`; otherwise the browser can only re-download the whole file |
| Caching the HTML response for `/` for several hours | Keep the HTML entry point at `no-cache` too, so a new `app.js` can be picked up after an upgrade |

If you force `immutable`, the browser keeps using the old `app.js` after the server is upgraded, which shows up as a blank page or a mix of old and new files. In addition, since `v2.6` an idle persistent terminal WebSocket sends a keepalive frame every 20 seconds, so Nginx's default 60-second read timeout no longer kicks quiet terminals offline; the SSE event stream has always had a heartbeat every 15 seconds.

::: tip 💡 Another Auth Layer in Front of the Proxy? Upgrade to v2.6.3
If your reverse proxy handles authentication up front with forward-auth cookies or HTTP Basic, the Web UI in `v2.6.0` / `v2.6.1` sends requests without same-origin credentials and keeps failing to authenticate. `v2.6.3` fixes this (Web UI requests uniformly send `credentials: 'same-origin'`); upgrade the server to `v2.6.3` and refresh the page.
:::

Once the reverse proxy is in place, pass `--url` when generating one-time pairing links for teammates or mobile devices over your domain:

```bash
opencode pair --url https://opencode.example.com
```

---

## Network Proxies and Corporate Self-Signed Certificates

### HTTP / HTTPS / WebSocket Proxies

OpenCode respects standard proxy environment variables:

```bash
export HTTPS_PROXY="http://proxy.example.com:8080"
export HTTP_PROXY="http://proxy.example.com:8080"
export NO_PROXY="localhost,127.0.0.1,::1,.internal.example.com"
```

For outbound WebSocket connections, OpenCode checks proxy variables in precedence order: `WSS_PROXY` / `WS_PROXY` → `HTTPS_PROXY` / `HTTP_PROXY` → `ALL_PROXY`, while honoring `NO_PROXY`.

Two easily overlooked details in `v2.6.3`:

1. **Loopback addresses automatically bypass proxies**: At startup, the CLI merges `127.0.0.1,localhost,::1` into both `NO_PROXY` and `no_proxy`, preventing local client-to-server traffic from being intercepted by a proxy.
2. **Persist proxy variables for the background service**: The persistent background daemon does not necessarily inherit your current shell's `export` statements—especially when launched from Desktop or used with `opencode pair --remote`. If your corporate network requires a proxy, write those variables directly into the service configuration:

```bash
opencode service set env HTTPS_PROXY http://proxy.example.com:8080
opencode service set env NO_PROXY localhost,127.0.0.1,::1,.internal.example.com
opencode service restart
```

::: warning ⚠️ Don't Hardcode Proxy Credentials in Scripts
If your proxy requires authentication (`http://user:pass@proxy:8080`), never commit credentials to source control. When saved via `opencode service set env`, `service.json` is written with `0600` permissions (readable only by your user account).
:::

### Corporate Self-Signed CA Certificates

If your corporate gateway or private model proxy uses an internal CA certificate, configure `NODE_EXTRA_CA_CERTS` to append your trusted root certificate:

```bash
# Apply to the current terminal session
export NODE_EXTRA_CA_CERTS=/path/to/company-ca.pem

# Persist for the background service
opencode service set env NODE_EXTRA_CA_CERTS /path/to/company-ca.pem
opencode service restart
```

---

## Checkpoint ✅

- [ ] Start a server with `OPENCODE_PASSWORD=... opencode serve --port 4096` and log in to the Web UI at `http://127.0.0.1:4096` from a supported browser
- [ ] Manage the background service using `opencode service status`, `opencode service get password`, and `opencode service set`
- [ ] Connect a local terminal to a target server with `OPENCODE_PASSWORD=... opencode --server http://127.0.0.1:4096`
- [ ] Generate a 5-minute one-time pairing link using `opencode pair` and explain what happens after `/#pair=<code>`
- [ ] Redeem a pairing token with `curl -H "Accept: application/json"` and reach `/api/info` with `Authorization: Basic`
- [ ] Your reverse proxy doesn't add `immutable` to `app.js` / `app_bg.wasm` and preserves `ETag`
- [ ] Follow the security baseline: always wrap cross-internet access in an SSH tunnel, Tailscale, or an HTTPS reverse proxy

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Errors when running `opencode web`, `opencode attach`, or `--mdns` | These are removed `v1` syntax | Use `opencode serve` and `opencode --server <url>` |
| Authentication still fails after setting `OPENCODE_SERVER_USERNAME` | This variable has been removed | Use the fixed username `opencode` and set `OPENCODE_PASSWORD` |
| `opencode --server 192.168.1.100:4096` fails with TLS/connection errors | Omitting the scheme on non-loopback hosts defaults to `https://` | Write `http://192.168.1.100:4096` explicitly for plaintext HTTP servers |
| Editing the `server` field in `opencode.json` has no effect | The top-level `server` block has been removed | Use `opencode serve` flags for foreground runs or `opencode service set` for the background service |
| Responses hang instead of streaming through a reverse proxy | Proxy response buffering is enabled or timeouts are too short | Set `proxy_buffering off;` and increase `proxy_read_timeout` in Nginx |
| The Web UI is stuck on "Update your browser to use OpenCode" | Browser is too old (or the server is still on JSPI-only `v2.6.0`–`v2.6.3`) | Upgrade the server to `v2.6.4+` and use Chrome / Edge 114+, Firefox 112+, or Safari / iOS 17.4+ |
| After upgrading to `v2.6`, a previously paired phone or browser is back at the login page | The `opencode_session` cookie is no longer accepted, so the device must pair again | Run `opencode pair` again, or enter the server password on the login page |
| Your own script calling the API with the old cookie gets `401` | The server accepts only `Authorization: Basic` or `?auth_token=`, and the username must be `opencode` | Switch to `-u "opencode:<password-or-pairing-token>"` |
| A script requests the pairing link but gets `302` to `/#pair=...` and no token | The request's `Accept` header contains `text/html`, so it is treated as a browser | Request again with `-H "Accept: application/json"` |
| The Web UI goes blank after an upgrade, or old and new UI are mixed | The reverse proxy forces `immutable` caching on `app.js` / `app_bg.wasm`, or strips `ETag` | Remove the forced caching rules and keep the server's `Cache-Control: no-cache` and `ETag` |
| Behind a forward-auth / SSO reverse proxy, the Web UI fails to authenticate or gets stuck on reconnect | `v2.6.0`–`v2.6.1` omit same-origin credentials; `v2.6.3` and earlier can get stuck when a proxy session expires mid-use | Upgrade to `v2.6.4+` (sends `credentials: 'same-origin'` and prompts **Sign in / Reload** without discarding saved OpenCode credentials) |
| Stuck on `v2.6.0`: the Web UI version shows `0.0.1` / `dev` and "Add project" doesn't work | Known regression in `v2.6.0` | Upgrade to `v2.6.1` or later |
| A CLI installed from the Nix flake serves a 404 for the Web UI | The Nix flake's `opencode` package is temporarily built with `--skip-web-ui`, keeping only the API | Use the standard builds from npm, Homebrew, AUR, or the install script |
| Phone or browser gets logged out after a password change | Pairing tokens are signed with the server password, so rotating it revokes all existing sessions | Sign in again or run `opencode pair` to re-pair |
| After connecting to a remote `--server`, the TUI's previous tabs are gone | Since `v2.6`, tabs and terminal selection are stored separately per server address | Just reopen the tabs you need; tabs for the local background service are unaffected |
| Background service can't reach external APIs or `pair --remote` times out | The background service doesn't have your proxy environment variables | Save them with `opencode service set env HTTPS_PROXY <url>` and restart |
| Browser cross-origin API calls fail with CORS errors | The origin isn't in the built-in allowlist | Pass `--cors <origin>` on startup or run `opencode service set cors <origins>` |

---

## Lesson Summary

You learned:

1. **`opencode serve`**: Runs a foreground server hosting both `/api/*` and the built-in Web UI on the same port, auto-incrementing from `4096` by default
2. **The `v2.6` Web UI**: Rust (Rune) compiled to WebAssembly—`v2.6.4+` uses standard async Wasm supporting Safari/iOS 17.4+, Firefox 112+, and Chrome/Edge 114+; the mobile terminal has a touch bar; Office and inline PDF previews are Desktop-only for now
3. **Mandatory authentication and cookie-free pairing**: Fixed username `opencode`, primary variable `OPENCODE_PASSWORD` (with `OPENCODE_SERVER_PASSWORD` fallback); `GET /auth/connect/:code` only redirects browsers to `/#pair=<code>`, and the Web UI redeems the token with `Accept: application/json` and sends it via Basic Auth
4. **`opencode service`**: Full lifecycle and config management (`start`/`stop`/`restart`/`status`/`get`/`set`/`unset`) persisted in `service.json`
5. **Remote connections and isolation**: Unified `--server <url>` for CLI clients, with TUI tabs isolated per server address; Desktop supports `--no-local-server` and `--read-only`; browsers/apps use `opencode pair`, and cross-machine workflows can enable the experimental `opencode machine`
6. **Secure networking and proxies**: Exposing services safely via SSH tunnels, Tailscale, or HTTPS reverse proxies, keeping `Cache-Control: no-cache` and `ETag` intact at the proxy, and syncing proxy and self-signed certificate settings via `service set env`

---

## Related Resources

- [5.9b HTTP API Reference](/en/5-advanced/09b-remote-api) - Complete `/api/*` endpoints, authentication, SSE event stream, and `opencode api`
- [5.10c SDK V2](/en/5-advanced/10c-sdk-v2) - Programmatic integration with `@opencode/client` and `@opencode/sdk`
- [5.24 CLI Automation](/en/5-advanced/24-cli-automation) - Automating OpenCode in scripts and CI/CD pipelines
- [CLI Command Reference](/en/appendix/cli) - Quick reference for all CLI flags and environment variables

---

## Next Lesson Preview

> Up next: **[5.9b HTTP API Reference](/en/5-advanced/09b-remote-api)**.
>
> You'll learn:
> - How cookie-free pairing tokens are redeemed, plus exact rules for passing working directories (`location[directory]` / `x-opencode-directory`)
> - Core endpoints for sessions, messages, permissions, files, Agents/Models/Skills/MCP, SSE event streams, and plugin RPC
> - The terminal WebSocket keepalive and the speech synthesis and transcription endpoints added in `v2.6`
> - Calling server endpoints directly with `opencode api` without hand-crafting auth headers

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.6.3` (commit `af61279cc079a90a911258eea4d20790a4ad2ac7`)

| Feature | File Path | Lines |
| --- | --- | --- |
| Global `--server`/`--standalone` options and `service`/`machine`/`pair`/`serve` command definitions | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/commands.ts#L15-L47) | 15-47, 522-650 |
| Command dispatch map (no `web` or `attach`) and merging loopback addresses into `NO_PROXY` | [`packages/cli/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/index.ts#L54-L116) | 54-116, 22-33 |
| `serve` mode dispatch and `--service`/`--stdio` mutual exclusion | [`packages/cli/src/commands/handlers/serve.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/serve.ts#L6-L17) | 6-17 |
| `serve` default host, port, random password, and startup logs | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/server-process.ts#L69-L111) | 69-111, 227-229 |
| Co-hosting the built-in Web UI on the same port, API path routing, and the static asset manifest | [`packages/cli/src/services/web-ui.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/web-ui.ts#L7-L126) | 7-126 |
| `Cache-Control: no-cache` + `ETag` for web assets and `304` revalidation | [`packages/cli/src/services/web-ui.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/web-ui.ts#L64-L84) | 64-84 |
| Embedded web asset archive, `OPENCODE_WEB_DIR`, and the empty `--skip-web-ui` archive | [`packages/cli/src/app-assets.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/app-assets.ts#L12-L34) | 12-34 |
| Port auto-increment from 4096 and mandatory auth dispatch | [`packages/server/src/process.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/process.ts#L180-L252) | 180-252 |
| Fixed username `opencode`, strict username validation, session signing, and verification | [`packages/server/src/auth.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/auth.ts#L20-L65) | 20-23, 44-65 |
| Cookie-free authorization: parses only `auth_token` and `Authorization: Basic`, and sends the challenge header only to non-browsers | [`packages/server/src/middleware/authorization.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/middleware/authorization.ts#L56-L147) | 56-83, 96-147 |
| `GET /auth/connect/:code`: `302` to `/#pair=<code>` for browsers, `{ token }` for API clients | [`packages/server/src/handlers/server.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/handlers/server.ts#L38-L58) | 38-58 |
| The Web UI takes `pair` / `token` / `password` from the address bar and scrubs them | [`packages/desktop/apps/web/boot.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/web/boot.js#L96-L133) | 96-133; [`80`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/web/boot.js#L80-L80) |
| The Web UI redeems the pairing code with `Accept: application/json` | [`packages/desktop/apps/web/boot.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/web/boot.js#L558-L593) | 558-593 |
| The Web UI explicitly saves the token and detects JSPI | [`packages/desktop/apps/web/boot.js`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/web/boot.js#L424-L465) | 424-465; [`187`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/web/boot.js#L187-L187); [`1370-1374`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/web/boot.js#L1370-L1374); [`1414-1438`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/web/boot.js#L1414-L1438) |
| The message shown when the browser is too old | [`packages/desktop/crates/opencode-i18n/locales/rune/en.json`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/opencode-i18n/locales/rune/en.json#L626-L626) | 626 |
| The `wasm32` entry point and `jspi` feature for Rune Web | [`packages/desktop/apps/web/Cargo.toml`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/web/Cargo.toml#L22-L38) | 22-38 |
| Mobile terminal touch bar (`Esc` / `Tab` / `Ctrl` / arrow keys) | [`packages/desktop/features/terminal-surface/src/touch_keys.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/terminal-surface/src/touch_keys.rs#L1-L42) | 1-42; [`narrow.rs:85-88`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/features/terminal-surface/src/narrow.rs#L85-L88) |
| Inline PDF preview on the web is a no-op implementation | [`packages/desktop/apps/desktop/src/surfaces/files/pdf/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/surfaces/files/pdf/mod.rs#L108-L120) | 108-120 |
| Web requests send same-origin credentials by default (`v2.6.3` fix) | [`packages/desktop/crates/ureq-web/src/lib.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/crates/ureq-web/src/lib.rs#L640-L652) | 1-7, 640-652 |
| `OPENCODE_PASSWORD` with `OPENCODE_SERVER_PASSWORD` fallback | [`packages/cli/src/env.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/env.ts#L7-L13) | 7-13 |
| Default CORS allowlist and extra origin validation | [`packages/server/src/cors.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/cors.ts#L11-L26) | 11-26 |
| Background service config schema, default ports, and `get`/`set`/`unset` implementation | [`packages/cli/src/services/service-config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/service-config.ts#L16-L77) | 16-77, 266-413 |
| Scheme inference rules when `--server` omits a protocol | [`packages/cli/src/services/service-urls.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/service-urls.ts#L11-L22) | 11-22 |
| `--server` connection parsing, version warning, and 4 error messages | [`packages/cli/src/services/server-connection.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/server-connection.ts#L27-L66) | 27-66, 101-116 |
| TUI storage keys isolated by remote `--server` address | [`packages/cli/src/services/service-config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/service-config.ts#L56-L67) | 56-67; [`default.ts:119-124`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/default.ts#L119-L124) |
| Tabs and terminal selection stored in separate files per server | [`packages/tui/src/context/storage.tsx`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/context/storage.tsx#L50-L61) | 50-61; [`session-tabs.tsx:75-82`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/context/session-tabs.tsx#L75-L82); [`session-terminals.tsx:27-31`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/tui/src/context/session-terminals.tsx#L27-L31) |
| `pair` link generation, QR code, SSH forwarding hint, and `--remote` confirmation | [`packages/cli/src/commands/handlers/pair.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/pair.ts#L13-L120) | 13-120, 122-156 |
| Pairing code 5-minute TTL and single-use consumption | [`packages/server/src/pairing.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/pairing.ts#L7-L31) | 7-31 |
| OpenTunnel remote tunnel management | [`packages/cli/src/services/remote-tunnel.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/services/remote-tunnel.ts#L15-L66) | 15-66 |
| Enterprise policy enforcement blocking remote access and pairing | [`packages/server/src/remote-access.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/remote-access.ts#L19-L47) | 19-47 |
| Desktop `--server` / `OPENCODE_SERVER_URL`, `--no-local-server`, and `OPENCODE_NO_LOCAL_SERVER` | [`packages/desktop/apps/desktop/src/workspace/servers/mod.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/workspace/servers/mod.rs#L29-L117) | 29-47, 79-117 |
| Desktop `--read-only` disabling sending and write operations | [`packages/desktop/apps/desktop/src/app.rs`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/desktop/apps/desktop/src/app.rs#L492-L494) | 492-494 |
| `machine` client restriction (rejects `--standalone`) and feature-flag hint | [`packages/cli/src/commands/handlers/machine/common.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/cli/src/commands/handlers/machine/common.ts#L24-L37) | 24-37, 113-116 |
| Server-side `machines` feature flag evaluation | [`packages/server/src/handlers/machine.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/handlers/machine.ts#L89-L96) | 89-96 |
| Persistent terminal WebSocket 20-second keepalive frame | [`packages/server/src/handlers/persistent-pty.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/handlers/persistent-pty.ts#L310-L333) | 310-333; [`pty-socket.ts:7-27`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/server/src/handlers/pty-socket.ts#L7-L27) |
| WebSocket proxy environment variable parsing | [`packages/core/src/effect/websocket-constructor/options.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/core/src/effect/websocket-constructor/options.ts#L22-L33) | 22-33 |
| `opencode.json` top-level config schema (confirming the `server` block removal) | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.6.3/packages/schema/src/config.ts#L27-L126) | 27-126 |
| Official change notes: browser requirements, cookie-free pairing, reverse-proxy caching, web preview limits, and the Nix package | [`CHANGELOG.md`](https://github.com/anomalyco/opencode/blob/v2.6.3/CHANGELOG.md#L146-L153) | 146-153, 45, 83-87 |

**Key Constants and Functions**:
- `ServerAuth.SESSION_COOKIE_SECONDS = 400 * 24 * 60 * 60`: The 400-day constant used for pairing session token timestamps (the name is a holdover from the cookie era; the token stays valid as long as the server password is unchanged)
- `ServerPairing.TTL = Duration.minutes(5)`: One-time pairing code TTL (5 minutes)
- `ServiceConfig.defaultPort()`: Default background service port (Linux/macOS main channel `0xc0de` = `49374`; Windows main channel `0x70de` = `28894`)
- `inferServerURL()`: Defaults omitted schemes to `http://` for loopback hosts and `https://` for remote hosts
- `ServiceConfig.storageKey()`: When an explicit `--server` targets a service other than the locally registered one, derives a SHA-256 storage key from the address so TUI state is isolated per server
- `WebUi.handler()`: Hands every request outside `/api`, `/auth`, and `/openapi.json` to the built-in Web UI; because filenames carry no content hash, every response carries `Cache-Control: no-cache` and `ETag`
- `ServerAuth.authorized()`: Requires the username to equal `config.username` (i.e. `opencode`); the password slot accepts either the server password or a pairing token

</details>
