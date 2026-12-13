---
title: "5.9a Remote Mode Basics: Server, Service & Pairing | OpenCode Tutorial"
subtitle: "Server startup, background service, remote connections, and secure networking"
course: "OpenCode Practical Course"
stage: "Stage 5"
lesson: "5.9a"
duration: "25 minutes"
level: "Advanced"
description: "Learn OpenCode v2.5.1 remote mode: opencode serve with co-hosted API & Web UI, opencode service, --server connections, opencode pair, and secure networking."
tags:
  - "Server"
  - "Remote"
  - "Web"
  - "Secure Networking"
prerequisite:
  - "5.1a Configuration Basics"
---

# 5.9a Remote Mode Basics

> 💡 **In one sentence**: In OpenCode `v2.5.1`, run `opencode serve` in the foreground (serving both the HTTP API and Web UI on the same port), manage the persistent background service with `opencode service`, connect remotely with `--server <url>`, and configure passwords via `OPENCODE_PASSWORD`.

## 📝 Course Notes

Key takeaways from this lesson:

<img src="/images/5-advanced/remote-basics-notes.mini.webp" alt="5.9a Remote Mode Basics Study Notes" data-zoom-src="/images/5-advanced/remote-basics-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

---

## What You'll Learn

- Start a password-protected server with `opencode serve` and use both the HTTP API and built-in Web UI on the same port
- Manage the local persistent background service with `opencode service`, including its bind address, port, CORS origins, and environment variables
- Connect remotely from another terminal, browser, or app using `opencode --server <url>` and `opencode pair`
- Understand the experimental `opencode machine` workflow for cross-machine execution and how to enable it
- Build secure remote access using SSH tunnels, Tailscale, or an HTTPS reverse proxy, and configure corporate proxies and self-signed CA certificates properly

---

## Your Current Challenges

- You want to run OpenCode on a cloud VM or company dev box and work with it from your laptop or browser
- You followed an older `v1` guide and ran `opencode web`, `opencode attach`, or `--mdns`, only to hit errors
- Once the server is running, you aren't sure how to retrieve its password, or remote connections keep failing authentication or refusing to connect
- Your corporate network requires an HTTP proxy or self-signed CA certificate, and the background service can't reach model endpoints

---

## 🎒 Before You Start

- [ ] Completed [5.1a Configuration Basics](/en/5-advanced/01a-config-basics), with `opencode` running normally on your machine
- [ ] Familiar with basic terminal commands and environment variables (`export`, `ssh`)

---

## Architecture: One Port, Every Client

OpenCode v2 uses a client–server architecture. Even when you launch the interactive TUI with a plain `opencode` command, the CLI connects to (or spawns) a local OpenCode HTTP server underneath, and the TUI talks to it as a client.

In `v2.5.1`, the OpenCode server exposes two capabilities on the **same port**:

1. **HTTP API and SSE Event Stream**: Mounted under `/api/*` (with the OpenAPI 3.1 spec at `/openapi.json` and one-time pairing redemption at `/auth/connect/:code`)
2. **Built-in Web UI**: Non-API routes serve the bundled frontend assets directly—open the server URL in a browser to reach the login screen and full Web UI

```text
┌────────────────────────────────────────────────────────────────┐
│                 OpenCode Server (Single Port)                  │
│  ┌──────────────────────────────┐  ┌────────────────────────┐  │
│  │ HTTP API (/api/*)            │  │ Built-in Web UI (/*)   │  │
│  │ OpenAPI (/openapi.json)      │  │ Login + Full Frontend  │  │
│  └──────────────────────────────┘  └────────────────────────┘  │
└────────────────────────────────────────────────────────────────┘
          ▲               ▲               ▲               ▲
          │               │               │               │
     ┌────┴────┐     ┌────┴────┐     ┌────┴────┐     ┌────┴────┐
     │   TUI   │     │ Browser │     │ CLI/Run │     │ Client  │
     │  Mini   │     │ Desktop │     │   API   │     │  HTTP   │
     └─────────┘     └─────────┘     └─────────┘     └─────────┘
```

### Choosing Among the Three Running Modes

| Mode | Command | Characteristics | Best For |
| --- | --- | --- | --- |
| Everyday Interactive | `opencode` / `opencode mini` | Automatically reuses or starts the local background service; add `--standalone` to use an isolated per-invocation server | Local day-to-day development |
| Foreground Server | `opencode serve` | Runs in the foreground, serves both the HTTP API and Web UI on the same port, logs directly to the terminal | Remote hosts, Docker containers, systemd units |
| Background Service | `opencode service` | Runs persistently in the background via `opencode serve --service`, persisting settings to `service.json` | Long-lived local reuse, browser pairing, multi-terminal sharing |

### v1 → v2.5.1 Remote Command Migration Table

If you read older `v1` remote-mode guides, note that the following legacy syntax has changed or been removed in `v2.5.1`:

| v1 Syntax | v2.5.1 Equivalent |
| --- | --- |
| `opencode web` | Removed. Use `opencode serve`, which co-hosts the built-in Web UI on the same port |
| `opencode attach <url>` | Removed. Use `opencode --server <url>` or `opencode mini --server <url>` |
| `opencode run --attach <url>` | Removed. Use `opencode run --server <url>` |
| `opencode serve --mdns` | Removed. Built-in mDNS service discovery is no longer included |
| Top-level `server` block in `opencode.json` | Removed. Pass flags to `opencode serve` for foreground runs, or use `opencode service set` for the background service |
| `OPENCODE_SERVER_USERNAME` | Removed. The HTTP Basic Auth username is fixed to `opencode` |
| `OPENCODE_SERVER_PASSWORD` | Still honored as a fallback, but takes lower precedence than `OPENCODE_PASSWORD` |
| `http://localhost:4096/doc` | Removed. The OpenAPI specification now lives at `GET /openapi.json` |

---

## Starting a Foreground Server: `opencode serve`

<AdInArticle />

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
In `v2.5.1`, the top-level `server` section no longer exists in the `opencode.json` schema, and `opencode serve` has no `--mdns` flag. Pass listening options via CLI flags for foreground runs, or persist them to `service.json` via `opencode service set` for the background service.
:::

---

## Authentication and Passwords

In `v2.5.1`, the OpenCode server **always enforces authentication**. There is no longer an unauthenticated mode when no password is set.

### Credentials and Environment Variable Precedence

| Item | Rule |
| --- | --- |
| Username | Fixed to `opencode` (`OPENCODE_SERVER_USERNAME` has been removed and has no effect) |
| Primary password variable | `OPENCODE_PASSWORD` (read first by both `opencode serve` and `--server` clients) |
| Legacy fallback variable | `OPENCODE_SERVER_PASSWORD` (still supported, but overridden by `OPENCODE_PASSWORD`) |
| When unset | Foreground `opencode serve` generates a random 32-byte password on every launch and prints `server password ...`; background `opencode service` generates one on first start and saves it to `service.json` |

### Password Rotation and Session Revocation

Whether a client authenticates directly with the password or a browser signs in with a pairing cookie/token issued by `opencode pair`, the underlying signing key is derived from the server password. **Changing the server password immediately invalidates all previously paired device sessions**, requiring them to sign in or pair again.

::: danger ⚠️ HTTP Basic Auth Does Not Encrypt Traffic
HTTP Basic Auth merely Base64-encodes `opencode:<password>`—it is not encryption. Connecting over plain `http://` across the public internet or untrusted Wi-Fi exposes your password in cleartext. For cross-network access, always use an SSH tunnel, Tailscale, or an HTTPS reverse proxy as described below.
:::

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

### All Configurable Keys

Background service settings are stored in `service.json` inside the global config directory (locate it with `opencode debug paths config`; file permissions are `0600`). Seven keys are supported:

| Key (`key`) | Example Value | Description |
| --- | --- | --- |
| `disabled` | `true` / `false` | When `true`, disables the background service so all commands use a private server; also stops any running background service |
| `remote` | `true` / `false` | Enables or disables OpenTunnel remote tunnel access |
| `hostname` | `0.0.0.0` / `127.0.0.1` | Bind address for the background service (default `127.0.0.1`) |
| `port` | `1`–`65535` | Listening port. When unset, the main channel defaults to `49374` (`0xc0de`) on Linux/macOS and `28894` (`0x70de`) on Windows (avoiding Hyper-V/WSL reserved port ranges) |
| `password` | `<string>` | Background service password; generated randomly and saved on first start if unset |
| `cors` | Comma-separated origins | Additional allowed HTTP(S) CORS origins; must not include a path or trailing slash |
| `env` | `set env <KEY> <VAL>` | Environment variables injected into the background service (`XDG_STATE_HOME` is automatically stripped to avoid state-path conflicts) |

::: tip 💡 When Do Configuration Changes Take Effect?
Changing any of `remote`, `hostname`, `port`, `password`, `cors`, or `env`—or setting `disabled` to `true`—causes `opencode service set` / `unset` to stop the currently running background service first. Run `opencode service start` to bring it back immediately, or let the next `opencode` command launch it with the updated settings.
:::

---

## Remote Connections, Pairing, and Remote Machines

### 1. Connecting the CLI / TUI to a Remote Server: `--server <url>`

In `v2.5.1`, the standalone `opencode attach` command is gone. Instead, pass the global `--server <url>` option to point local commands directly at a target server:

```bash
# Connect to a remote server and launch the TUI
OPENCODE_PASSWORD="your-strong-password" opencode --server http://192.168.1.100:4096

# Connect to a remote server and open the compact Mini UI
OPENCODE_PASSWORD="your-strong-password" opencode mini --server http://192.168.1.100:4096

# Send an automated task to a remote server (reusing its already-warm MCP servers)
OPENCODE_PASSWORD="your-strong-password" opencode run --server http://192.168.1.100:4096 "Inspect the project build scripts"

# List remote sessions or invoke an API endpoint directly
OPENCODE_PASSWORD="your-strong-password" opencode session list --server http://192.168.1.100:4096
OPENCODE_PASSWORD="your-strong-password" opencode api get /api/info --server http://192.168.1.100:4096
```

Keep these four rules in mind when using `--server`:

1. **Scheme inference**: When `http://` or `https://` is omitted, loopback addresses (`localhost`, `127.x.x.x`, `::1`) default to `http://`, while all other hosts default to `https://` (to prevent leaking passwords in cleartext). Always write `http://` explicitly when connecting to a plaintext LAN `opencode serve` instance.
2. **Mutually exclusive with `--standalone`**: `--standalone` starts a temporary private server for that invocation and cannot be combined with `--server`.
3. **Supported commands**: Only server-backed commands accept `--server`: the default TUI, `mini`, `run`, `api`, `session`, `auth`, `mcp list/auth/logout`, `plugin list/check/update`, `models`, `stats`, `reload`, `debug agents/config/heap-dump`, and `machine`. Commands like `serve`, `service`, `pair`, `acp`, `upgrade`, and `uninstall` do not accept `--server`.
4. **Version mismatch warning**: Upon connecting, the client calls `GET /api/info` as a health check. If the remote server version differs from the local CLI version, a warning is written to stderr, but the connection still proceeds.

If a connection fails, match the CLI error message to find the root cause:

| Error Message | Root Cause | How to Fix |
| --- | --- | --- |
| `Server at <url> requires a password; set OPENCODE_PASSWORD` | `OPENCODE_PASSWORD` is not set | Export the same `OPENCODE_PASSWORD` on the client as on the server |
| `Server at <url> rejected the password` | Password mismatch | Verify the server password (check with `opencode service get password` for the background service) |
| `Could not reach server at <url>: ...` | Server is not running, bound to the wrong address, or blocked by a firewall | Confirm the server is running and `--hostname` is not limited to `127.0.0.1` |
| `Server at <url> did not provide a compatible V2 health response` | Wrong host/port—the target is not an OpenCode v2 server | Check the port and reverse-proxy path rules |

### 2. One-Click Browser or App Pairing: `opencode pair`

Instead of typing a long random password into a phone, tablet, or secondary browser, generate a one-time pairing link with `opencode pair` (this relies on the local background service; if disabled, run `opencode service unset disabled` first):

```bash
# Generate a local/LAN pairing link
opencode pair

# Expected output:
#   Open a link to connect. Links work once and expire in 5 minutes.
#
#   http://127.0.0.1:49374/auth/connect/<one-time-pairing-code>
```

Opening the link in a browser consumes the one-time code, sets a long-lived `HttpOnly` session cookie (valid for up to 400 days as long as the server password does not change), and redirects straight to the Web UI. When a non-loopback address reachable from other devices is available, the terminal also prints a QR code for scanning with an app.

`opencode pair` supports three options:

| Option | Description |
| --- | --- |
| `--url <url>` | Override the external HTTP(S) base URL used in the pairing link (ideal when sitting behind an Nginx or Caddy reverse proxy) |
| `--remote` | Generate an encrypted public pairing link through OpenTunnel; prompts for interactive confirmation the first time it is enabled |
| `-y, --yes` | Skip the first-time confirmation prompt for `--remote` (required in non-interactive shells) |

Note: `--remote` and `--url` cannot be used together. If you pass neither `--remote` nor `--url` and the background service listens only on `127.0.0.1`, the CLI also prints a ready-to-run `ssh -L` port-forwarding command so you can open the link securely over SSH.

::: info 🔒 Enterprise Policy Enforcement
If an enterprise configuration sets a `deny` rule for `experimental.server.pair` under `policies`, the server refuses to issue pairing codes, blocks remote tunnels, and returns `403 Forbidden` to external or already-paired device requests.
:::

### 3. Managing Remote Machines: `opencode machine` (Experimental)

Beyond connecting a local terminal to a remote server, `v2.5.1` includes an experimental **`opencode machine`** capability: an `opencode-worker` running on another machine connects back to your OpenCode server, allowing AI tools to work directly on files and processes across machines.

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

---

## Secure Networking Patterns (3 Recommended Setups)

In production, **never** expose `opencode serve --hostname 0.0.0.0` directly on a public port. Choose one of the three setups below based on your team size and network topology:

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

### Option 2: Tailscale / Private WireGuard Mesh (Best for Multi-Device Access)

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

For Nginx, three directives are mandatory: **disable proxy buffering** (otherwise SSE streams stall), **forward WebSocket upgrade headers** (required by PTY and MCP), and **increase read/send timeouts**:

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
    }
}
```

Once the reverse proxy is in place, pass `--url` when generating one-time pairing links for teammates or mobile devices:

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

Two subtle details in `v2.5.1` are worth remembering:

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

- [ ] Start a server with `OPENCODE_PASSWORD=... opencode serve --port 4096` and log in to the Web UI at `http://127.0.0.1:4096`
- [ ] Manage the background service using `opencode service status`, `opencode service get password`, and `opencode service set`
- [ ] Connect a local terminal to a target server with `OPENCODE_PASSWORD=... opencode --server http://127.0.0.1:4096`
- [ ] Generate a 5-minute one-time pairing link using `opencode pair`
- [ ] Follow the security baseline: always wrap cross-internet access in an SSH tunnel, Tailscale, or an HTTPS reverse proxy

---

## Common Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Errors when running `opencode web`, `opencode attach`, or `--mdns` | Legacy `v1` commands/flags removed in `v2.5.1` | Use `opencode serve` and `opencode --server <url>` instead |
| Authentication still fails after setting `OPENCODE_SERVER_USERNAME` | This variable was removed in `v2.5.1` | Use the fixed username `opencode` and set `OPENCODE_PASSWORD` |
| `opencode --server 192.168.1.100:4096` fails with TLS/connection errors | Omitting the scheme on non-loopback hosts defaults to `https://` | Write `http://192.168.1.100:4096` explicitly for plaintext HTTP servers |
| Editing the `server` field in `opencode.json` has no effect | The top-level `server` block was removed | Use `opencode serve` flags for foreground runs or `opencode service set` for the background service |
| Responses hang instead of streaming through a reverse proxy | Proxy response buffering is enabled or timeouts are too short | Set `proxy_buffering off;` and increase `proxy_read_timeout` in Nginx |
| Background service can't reach external APIs or `pair --remote` times out | The background service doesn't have your proxy environment variables | Save them with `opencode service set env HTTPS_PROXY <url>` and restart |
| Browser cross-origin API calls fail with CORS errors | The origin isn't in the built-in allowlist | Pass `--cors <origin>` on startup or run `opencode service set cors <origins>` |
| Phone or browser gets logged out after a password change | Pairing sessions are signed with the server password, so rotating it revokes all existing sessions | Sign in again or run `opencode pair` to re-pair |

---

## Lesson Summary

You learned:

1. **`opencode serve`**: Runs a foreground server hosting both `/api/*` and the built-in Web UI on the same port, auto-incrementing from `4096` by default
2. **Mandatory authentication**: Fixed username `opencode`, primary variable `OPENCODE_PASSWORD` (with `OPENCODE_SERVER_PASSWORD` fallback), and automatic random password generation when unset
3. **`opencode service`**: Full lifecycle and config management (`start`/`stop`/`restart`/`status`/`get`/`set`/`unset`) persisted in `service.json`
4. **Remote connections and pairing**: Unified `--server <url>` for CLI clients, `opencode pair` for browsers and apps, and experimental `opencode machine` for cross-machine execution
5. **Secure networking and proxies**: Exposing services safely via SSH tunnels, Tailscale, or HTTPS reverse proxies, and persisting proxy and custom CA settings via `service set env`

---

## Related Resources

- [5.9b HTTP API Reference](/en/5-advanced/09b-remote-api) - Complete `/api/*` endpoints, authentication, SSE event stream, and `opencode api`
- [5.10c SDK V2](/en/5-advanced/10c-sdk-v2) - Programmatic integration with `@opencode/client` and `@opencode/sdk`
- [5.24 CLI Automation](/en/5-advanced/24-cli-automation) - Automating OpenCode in scripts and CI/CD pipelines
- [CLI Command Reference](/en/appendix/cli) - Complete `v2.5.1` CLI flags and environment variables

---

## Next Lesson Preview

> Up next: **[5.9b HTTP API Reference](/en/5-advanced/09b-remote-api)**.
>
> You'll learn:
> - Exact rules for passing authentication credentials and working directories (`location[directory]` / `x-opencode-directory`)
> - Core endpoints for sessions, messages, permissions, files, Agents/Models/Skills/MCP, SSE event streams, and plugin RPC
> - Calling server endpoints directly with `opencode api` without hand-crafting auth headers

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Feature | File Path | Lines |
| --- | --- | --- |
| Global `--server`/`--standalone` options and `service`/`machine`/`pair`/`serve` command definitions | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L15-L47) | 15-47, 522-650 |
| Command dispatch map (no `web` or `attach`) | [`packages/cli/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/index.ts#L54-L116) | 54-116 |
| `serve` mode dispatch and `--service`/`--stdio` mutual exclusion | [`packages/cli/src/commands/handlers/serve.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/serve.ts#L6-L17) | 6-17 |
| `serve` default host, port, random password, and startup logs | [`packages/cli/src/server-process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/server-process.ts#L69-L111) | 69-111, 226-228 |
| Co-hosting built-in Web UI and API path routing on one port | [`packages/cli/src/services/web-ui.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/web-ui.ts#L7-L33) | 7-33 |
| Port auto-increment from 4096 and mandatory auth dispatch | [`packages/server/src/process.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/process.ts#L182-L254) | 182-254 |
| Fixed username `opencode`, session signing, and password-change revocation | [`packages/server/src/auth.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/auth.ts#L16-L65) | 16-65 |
| `OPENCODE_PASSWORD` with `OPENCODE_SERVER_PASSWORD` fallback | [`packages/cli/src/env.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/env.ts#L7-L13) | 7-13 |
| Default CORS allowlist and extra origin validation | [`packages/server/src/cors.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/cors.ts#L11-L26) | 11-26 |
| Background service config schema, default ports, and `get`/`set`/`unset` implementation | [`packages/cli/src/services/service-config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/service-config.ts#L16-L70) | 16-70, 253-400 |
| Scheme inference rules when `--server` omits a protocol | [`packages/cli/src/services/service-urls.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/service-urls.ts#L11-L22) | 11-22 |
| `--server` connection parsing, version warning, and 4 error messages | [`packages/cli/src/services/server-connection.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/server-connection.ts#L27-L66) | 27-66, 101-116 |
| `pair` link generation, QR code, SSH forwarding hint, and `--remote` confirmation | [`packages/cli/src/commands/handlers/pair.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/pair.ts#L13-L120) | 13-120 |
| Pairing code 5-minute TTL and single-use consumption | [`packages/server/src/pairing.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/pairing.ts#L7-L31) | 7-31 |
| OpenTunnel remote tunnel management | [`packages/cli/src/services/remote-tunnel.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/remote-tunnel.ts#L15-L66) | 15-66 |
| Enterprise policy enforcement blocking remote access and pairing | [`packages/server/src/remote-access.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/remote-access.ts#L19-L47) | 19-47 |
| `machine` client restriction (rejects `--standalone`) and feature-flag hint | [`packages/cli/src/commands/handlers/machine/common.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/machine/common.ts#L24-L37) | 24-37, 113-116 |
| Server-side `machines` feature flag evaluation | [`packages/server/src/handlers/machine.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/server/src/handlers/machine.ts#L89-L96) | 89-96 |
| CLI automatically merges loopback addresses into `NO_PROXY` / `no_proxy` | [`packages/cli/src/index.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/index.ts#L22-L33) | 22-33 |
| WebSocket proxy env parsing and `NODE_EXTRA_CA_CERTS` trust behavior | [`packages/core/src/effect/websocket-constructor/options.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/effect/websocket-constructor/options.ts#L22-L33) | 22-33 |
| `opencode.json` top-level config schema (confirming `server` block removal) | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L27-L126) | 27-126 |

**Key Constants and Functions**:
- `ServerAuth.SESSION_COOKIE_SECONDS = 400 * 24 * 60 * 60`: Maximum TTL for browser pairing session cookies (400 days)
- `ServerPairing.TTL = Duration.minutes(5)`: One-time pairing code TTL (5 minutes)
- `ServiceConfig.defaultPort()`: Default background service port (Linux/macOS main channel `0xc0de` = `49374`; Windows main channel `0x70de` = `28894`)
- `inferServerURL()`: Defaults omitted schemes to `http://` for loopback hosts and `https://` for remote hosts

</details>
