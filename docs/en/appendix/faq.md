---
title: "OpenCode FAQ: Common Issues"
description: "Find fast answers to OpenCode v2 FAQ: install & upgrades, proxies, providers, permissions, context compaction, session export, and Desktop/IDE setup."
---

# Frequently Asked Questions (FAQ)

## 📝 Study Notes

Key takeaways from this guide:

<img src="/images/appendix/faq-notes.mini.webp"
     alt="OpenCode FAQ Study Notes"
     data-zoom-src="/images/appendix/faq-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

> Run into an issue? Check here first (aligned with OpenCode `v2.5.1`).

---

## Installation & Upgrade Issues

### Q: Install command returns "command not found"

**A**: Usually the installation directory isn't in your `PATH`, or the wrong legacy package name was installed.

OpenCode v2's official install script places the binary at `~/.opencode/bin/opencode`, and the npm package name is now **`@opencode/cli`** (not the legacy or miscited `@anthropic-ai/opencode`):

```bash
# Check where the binary is installed
which opencode

# If installed via the official script but not found, add ~/.opencode/bin to PATH
# Use ~/.zshrc on macOS (zsh) or ~/.bashrc on Linux (bash)
echo 'export PATH="$HOME/.opencode/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc

# Or install OpenCode v2 via the official script / npm
curl -fsSL https://opencode.ai/v2/install | bash
# npm install -g @opencode/cli
```

---

### Q: Installation fails on Windows

**A**: Prefer the officially supported **WinGet** package or a Node/Bun package manager to install v2:

```powershell
# Install via WinGet (the exact package ID detected by OpenCode's built-in updater)
winget install --id Anomaly.OpenCode --exact --source winget

# Or install the v2 package with npm / bun
npm install -g @opencode/cli
# bun install -g @opencode/cli
```

If the install script or the `shell` tool reports that Git Bash cannot be found, set the `OPENCODE_GIT_BASH_PATH` environment variable explicitly to your local `bash.exe` (for example, `C:\Program Files\Git\bin\bash.exe`).

---

### Q: macOS shows "cannot verify developer"

**A**: This is a macOS Gatekeeper security block.

```bash
# Method 1: Right-click the app in Finder and choose "Open"
# Method 2: Remove the quarantine attribute from the terminal
xattr -d com.apple.quarantine "$(which opencode)"
```

macOS users can also install via the official script (`curl -fsSL https://opencode.ai/v2/install | bash`) or Homebrew (`brew install anomalyco/tap/opencode-v2`).

---

### Q: How do I upgrade to the latest version (or from v1 to v2), and what if something breaks afterward?

**A**: For routine v2 upgrades, run `opencode upgrade` (alias `opencode update`) directly—there is no `--force` flag in v2:

```bash
# Upgrade to the latest v2 release (or pin a version, e.g. opencode upgrade v2.5.1)
opencode upgrade

# If auto-detection fails, specify the installation method with --method
# Supported: curl | npm | pnpm | bun | yarn | vp | brew | winget
opencode upgrade --method npm
```

**If you are still on OpenCode v1 (1.x) and want to upgrade to v2**:

```bash
# If your current version is earlier than v1.19.2, first upgrade to a 1.x bridge release
opencode upgrade 1.19.6

# Then explicitly run the major-version migration to OpenCode v2
opencode upgrade --major
```

If features misbehave after upgrading, safely clear the cache and restart the background service (this will not delete session history or credentials stored in `opencode.db`):

```bash
rm -rf ~/.cache/opencode
opencode service restart
```

For full migration details, see the [Migration Guide: v1 to v2](/en/appendix/migration).

---

## Network Issues

### Q: Connection timeout with "ETIMEDOUT" or "ECONNREFUSED"

**A**: This commonly happens when connecting directly to overseas model APIs. There are two standard ways to resolve it.

**Solution 1: Configure a proxy**

```bash
# Temporary override (applies to standalone mode or when first starting the background service)
export HTTP_PROXY=http://127.0.0.1:7890
export HTTPS_PROXY=http://127.0.0.1:7890
export NO_PROXY=127.0.0.1,localhost
opencode
```

::: tip Remember to Sync Proxy Variables with a Running Background Service
OpenCode v2 sends model requests through a shared background service by default. If the background service is already running, newly `export`ed proxy variables in your shell won't automatically propagate into it—persist them to the service environment and restart:

```bash
opencode service set env HTTPS_PROXY http://127.0.0.1:7890
opencode service set env NO_PROXY 127.0.0.1,localhost
opencode service restart
```
:::

**Solution 2: Use a directly reachable regional provider**

Type `/connect` in the TUI (or run `opencode auth login` in your terminal) and pick a provider with direct access in your region, such as Z.AI (Zhipu) or DeepSeek. See [Network Configuration](/en/1-start/03-network).

---

### Q: Proxy is set, but I still can't connect

**A**: Troubleshoot in order:

1. Confirm your proxy client is running and listening on the right port;
2. If you also run local services such as Ollama, verify `NO_PROXY=127.0.0.1,localhost` is set so the proxy doesn't hijack loopback requests;
3. If you use the shared background service, verify you ran `opencode service set env` followed by `opencode service restart`;
4. Verify proxy reachability directly with `curl`:

```bash
curl -I -x http://127.0.0.1:7890 https://api.anthropic.com
```

---

### Q: My corporate network requires custom certificates

**A**: Distinguish between **enterprise self-signed CA root certificates** and **mutual TLS (mTLS) client certificates** (note: there is **no** `network.ca_cert` field in OpenCode v2 configuration files):

**Scenario 1: Trusting an enterprise self-signed CA root certificate**

```bash
# Inject temporarily via environment variable
export NODE_EXTRA_CA_CERTS=/path/to/company-ca.pem
opencode --standalone

# Or persist to the shared background service
opencode service set env NODE_EXTRA_CA_CERTS /path/to/company-ca.pem
opencode service restart
```

**Scenario 2: Gateway requires mutual TLS (mTLS) client certificates**

Configure `providers.<id>.settings.tls` in `opencode.json` and reference your PEM files using `{file:...}`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "openai": {
      "settings": {
        "baseURL": "https://gateway.corp.example/v1",
        "tls": {
          "cert": "{file:~/.certs/client.crt}",
          "key": "{file:~/.certs/client.key}"
        }
      }
    }
  }
}
```

---

## Model Configuration Issues

### Q: API Key is set, but authentication still fails

**A**: Run through these 4 checks:

1. **Check stored credentials**: v2 no longer uses legacy `auth.json`—credentials are stored in SQLite. Run `opencode auth list` to inspect signed-in integrations;
2. **Check environment variables**: Confirm both your terminal and background service see the right key (for example, `echo $ANTHROPIC_API_KEY`);
3. **Inspect effective config & JSON syntax**: Run `opencode debug config` to view the normalized active `providers` config (secrets are automatically redacted as `***`); if a file is missing from the output, it most likely has a JSON syntax error;
4. **Sign in again**: Run `/connect` in the TUI or `opencode auth login` in your terminal.

---

### Q: Getting "model unavailable" or "quota exceeded"

**A**: Three common causes:

1. **Exhausted balance or subscription quota**: Check your account balance or wait for the quota reset (when Claude Agent hits a subscription window cap, it displays the reset time in your local timezone directly and will not auto-retry);
2. **Incorrect model ID format**: v2 consistently uses `<providerID>/<modelID>` (or `<providerID>/<modelID>#<variant>` when selecting a reasoning variant);
3. **Blocked by `policies` or model disable flags**: Run `opencode debug config` to check `provider.use` under `policies` and `models.<id>.disabled`.

```bash
# List all currently available model IDs
opencode models
```

For deeper model and quota diagnostics, see [Troubleshooting](/en/appendix/troubleshoot).

---

### Q: How do I switch between different models?

**A**: Pick the method that fits your workflow:

**Method 1: Switch live in the TUI**

- Type `/models` or press `Ctrl+X` → `M` to open the model list;
- Press `F2` / `Shift+F2` to cycle forward and backward through recently used models;
- Press `Ctrl+T` or type `/variants` to switch the active model's reasoning variant.

**Method 2: Override per command on the CLI (for `run` / `mini`)**

```bash
# Specify a model for a non-interactive run (provider/model, optionally with #variant)
opencode run -m deepseek/deepseek-chat "Review this change for me"

# Specify a model in Mini mode
opencode mini -m anthropic/claude-sonnet-4-6
```

> Note: Launching the full TUI with plain `opencode` does not accept `-m`. Switch inside the TUI using `/models`, or configure a default model in `opencode.json`.

**Method 3: Set a default model in your config file**

Use the top-level **`model`** field in `opencode.json` (not `default_model`):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "model": "deepseek/deepseek-chat"
}
```

---

### Q: How do I configure multiple providers?

**A**: Use the v2 native plural top-level key **`providers`** in `opencode.json`, place each provider's connection options inside **`settings`**, and set the default model via top-level **`model`**:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "model": "anthropic/claude-sonnet-4-6",
  "providers": {
    "anthropic": {
      "settings": {
        "apiKey": "{env:ANTHROPIC_API_KEY}"
      }
    },
    "deepseek": {
      "settings": {
        "apiKey": "{env:DEEPSEEK_API_KEY}"
      }
    },
    "openai": {
      "settings": {
        "apiKey": "{env:OPENAI_API_KEY}"
      }
    }
  }
}
```

A couple of notes:

- Starting in `v2.4.1`, once a provider is configured under `providers` (or Ollama is running locally), you **no longer need to run `/connect`**—open `/models` and switch immediately;
- Legacy singular `provider` + `options` syntax is still auto-converted on load for backward compatibility, but write all new configurations using plural `providers` + `settings`. See [5.1a Configuration Basics](/en/5-advanced/01a-config-basics) and [Configuration Reference](/en/appendix/config-ref).

---

<AdInArticle />

## Permission Issues

### Q: Confirming every action is too disruptive

**A**: You have three ways to cut down on repetitive prompts depending on your security tolerance.

**Method 1: Choose "Always allow" in the prompt**

When the TUI shows a permission confirmation bar, press `←`/`→` (or `h`/`l`) to highlight **Always allow** and press `Enter`. That approval is **persisted per project in SQLite**, so future sessions won't prompt again (`shell` automatically narrows to a safe command prefix, `webfetch` only allows the current site, and it never overrides any `deny` rule). Be aware that it **does override the explicit `ask` rules you wrote**, and since `v2.6.0` Desktop / Web make it the primary button—if you slip, revoke it as shown in "I accidentally clicked Always allow" below.

**Method 2: Define a v2 plural `permissions` ordered rule array in config**

v2 natively uses a plural **`permissions`** array where each rule defines `action`, `resource`, and `effect`, evaluated with **last-match-wins** precedence. The shell command tool is now named **`shell`** (do not use legacy `bash` inside `permissions` arrays):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    { "action": "read", "resource": "*", "effect": "allow" },
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "git *", "effect": "allow" },
    { "action": "shell", "resource": "rm -rf *", "effect": "deny" }
  ]
}
```

**Method 3: Enable auto-approval with `--auto` (know its real boundaries)**

```bash
# Auto-approve for this full TUI launch (does not modify config files)
opencode --auto

# Auto-approve in non-interactive scripts / CI
opencode run --auto "Run unit tests and fix failing cases"
```

You can also set `"session": { "permissions": "autoaccept" }` in `~/.config/opencode/cli.json` to make the TUI auto-approve by default.

::: warning Real Boundaries of `--auto`
- `--auto` automatically approves standard `ask` rules with `once` (including the default confirmation prompt when reading `*.env` files);
- However, it **never bypasses any `deny` rule** (including `permissions` and `tool.use: deny` in `policies`);
- If you want an action to allow manual confirmation in interactive use while **never being auto-approved** under `--auto`, configure `experimental.tool.auto: deny` under top-level `policies` in `opencode.json`. See [5.5 Permissions Control](/en/5-advanced/05-permissions).
:::

---

### Q: I accidentally clicked "Always allow" — how do I see and revoke saved approvals?

**A**: As of `v2.7.0` neither the TUI nor Desktop has a management screen, so use three `opencode api` commands (backed by the `GET` / `PATCH` / `DELETE /api/permission/saved` routes):

```bash
# 1. List every saved approval for a project (ids look like psv_xxx; always pass the absolute path, or the server's default directory is used)
opencode api permission.saved.list --param 'location[directory]=/abs/path/to/project'

# 2. Revoke one
opencode api delete /api/permission/saved/psv_xxxxxxxx

# 3. Or only narrow it, e.g. turn git push * into main-branch-only
opencode api patch /api/permission/saved/psv_xxxxxxxx --data '{"resource":"git push origin main *"}'
```

Why it matters: a saved approval is a **project-scoped, cross-session, restart-surviving** `allow` rule that settles (overrides) the `ask` you wrote in `opencode.json`, and compound commands **save one prefix per segment**—one "Always allow" on `sudo dumpsys x | grep y | head` writes `sudo *`, `grep *`, and `head *`. For the mechanics, the lab-verified table, and how to disable saving with `policies`, see [5.5 Permissions › Audit and Revoke](/en/5-advanced/05-permissions#audit-and-revoke-opencode-api-permission-saved).

---

### Q: The AI ran a command I didn't want

**A**: Stop the action and add guardrails in three steps:

1. **Interrupt immediately**: Press `Esc` **twice within 5 seconds** (`session.interrupt`) in the TUI to stop the active response; if you want to move a blocking command to the background instead of terminating it, press `Ctrl+B`;
2. **Roll back changes**: Type `/undo` (or press `Ctrl+X` → `U`) to revert the current turn and restore modified files via Git snapshots;
3. **Tighten `shell` permissions**: Default `shell` to `ask` in `opencode.json`'s `permissions` rule array and explicitly `deny` high-risk commands (note the action name is `shell`, not legacy `bash`):

```jsonc
{
  "permissions": [
    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "rm -rf *", "effect": "deny" },
    { "action": "shell", "resource": "git push *", "effect": "ask" }
  ]
}
```

---

### Q: How do I restrict the AI to read-only mode?

**A**: Switch to the built-in **`plan`** mode:

1. In the TUI, press **`Shift+Tab`** (`agent.cycle`, the v2 default; `Tab` is reserved for autocomplete) to cycle between Build and Plan, or press `Ctrl+X` → `A` to open the Agent list and choose `plan`;
2. When starting non-interactive or Mini sessions from the CLI, pass `--agent plan` (note there is no `-a` short flag, and full TUI `opencode` does not accept `--agent`; to start in Plan by default, set `"default_agent": "plan"` in `opencode.json`):

```bash
opencode run --agent plan "Analyze a refactoring plan for the auth module"
opencode mini --agent plan
```

> **Real boundaries of Plan mode**: The built-in `plan` Agent denies all `edit` / `write` / `patch` file writes outside `~/.opencode/plan/*`, making it ideal for designing before coding. `shell` commands still follow your global `permissions` rules (allow or ask)—if you need to completely block shell writes to disk, restrict `shell` in `permissions` as well.

---

## Performance Issues

### Q: Responses are very slow

**A**: Common causes and ways to speed things up:

1. **Network latency**: Check your proxy route or switch to a regionally closer direct provider;
2. **Heavy model or high reasoning effort**: Switch to a faster model with `/models`, or press `Ctrl+T` / run `/variants` to lower the active model's reasoning effort (to assign a lightweight model specifically for session title generation, configure `agents.title.model` in `opencode.json`, replacing legacy `small_model`);
3. **Context is too long**: Type `/compact` (or press `Ctrl+X` → `C`) to manually compact conversation history.

---

### Q: Context length is too long and triggers errors

**A**: Start by running `/compact` in the TUI for immediate relief. For ongoing sessions, tune v2's `compaction` options in `opencode.json` (legacy `compaction.prune` and `compaction.tail_turns` were removed in v2 and are safely skipped if still present):

```jsonc
{
  "compaction": {
    "auto": true,         // Auto-compact when context fills up or overflows (default true)
    "background": true,   // Pre-generate a summary in the background near the threshold to cut wait time (default true)
    "buffer": "20%",      // Headroom reserved before compaction; accepts "1%" to "99%" or a token count (default 15% of window, min 16,000 when window >=32k)
    "keep": {
      "tokens": 15000     // Recent conversation token budget preserved during compaction (default 15000)
    }
  }
}
```

If sending many screenshots, audio, or video attachments causes HTTP `413` / payload-too-large errors, OpenCode `v2.4.6+` automatically trims older inline media and falls back to compaction and retry when needed. See [5.20 Context Compaction](/en/5-advanced/20-compaction).

---

### Q: Memory usage is high—do I still need `watcher.ignore` to ignore `node_modules`?

**A**: **No—you no longer need `watcher.ignore` to exclude `node_modules/**` or `dist/**`.**

In OpenCode `v2.5.1`, the file-watching architecture is completely different from v1:

- **No recursive project-tree watching**: The core `LocationWatcher` only watches a single VCS branch-head file (`.git/HEAD` or `.hg/branch`). Although the schema retains `watcher.ignore` for compatibility, at runtime it only decides whether to skip `.git` / `.hg` branch-head watching—it has no full-tree filtering effect on ordinary project subdirectories;
- **File search follows standard `.gitignore` rules**: `@` file search, `glob`, and `grep` are powered by `ripgrep` and a lazily started `fff` index, which automatically respect `.gitignore` and `.ignore` in your project.

Effective ways to actually reduce memory usage:

1. Properly ignore dependencies and build artifacts in `.gitignore` (such as `node_modules/` and `dist/`) to shrink search indexes;
2. Close unused session tabs; when sharing a stateless local MCP server across projects, configure `"pool": true` on that server to share processes (remote MCP servers already enable connection pooling by default);
3. Shorten the idle directory unload timeout: idle directory services are automatically released after 60 minutes by default—lower `experimental.location_idle_timeout` in `opencode.json` (for example, `"15 minutes"`);
4. In severely constrained environments, set `OPENCODE_FILEWATCHER_DISABLE=1` to disable file watching or `OPENCODE_DISABLE_FFF=1` to disable the `fff` search backend;
5. If you suspect abnormal memory usage in the background service, run `opencode service restart`, or capture a heap snapshot with `opencode debug heap-dump` to diagnose it.

---

## Feature Issues

### Q: How do I make the AI remember my preferences?

**A**: Use a project-level or global **`AGENTS.md`** file (also compatible with `CLAUDE.md`):

- **Project rules**: Place `AGENTS.md` at your project root, or type `/init` in the TUI to generate one interactively;
- **Global rules**: Place `~/.config/opencode/AGENTS.md` (if it doesn't exist, OpenCode automatically falls back to `~/.claude/CLAUDE.md`);
- **Additional external rules**: Append local glob patterns or URLs to the `instructions` array in `opencode.json`.

```markdown
<!-- AGENTS.md -->
# Project Rules

- Use TypeScript
- Use pnpm instead of npm
- Write code comments in English
- Follow ESLint rules
```

See [2.4 Global Instructions](/en/2-daily/04-global-rules) and [3.3 Project Initialization](/en/3-workflow/03-init).

---

### Q: A new skill, agent, or command never shows up and nothing errors. Why?

**A**: Check the frontmatter for a value that **starts with a quote and has text after it** — typically something copied from another agent, like `description: "Ship it" checklist for releases`. That's invalid YAML, and OpenCode's auto-repair step skips exactly this shape, so **the whole file is silently dropped** (still unfixed in `v2.7.0`; upstream [#77504](https://github.com/anomalyco/opencode/issues/77504)). Fix it by wrapping the entire value in single quotes:

```yaml
# ❌ The file is silently skipped
description: "Ship it" checklist for releases

# ✅ Loads normally
description: '"Ship it" checklist for releases'
```

To find out which file got dropped, run `OPENCODE_LOG_LEVEL=DEBUG opencode --standalone --print-logs debug agents 2>&1 | grep skipped` in the project directory (skill skips are logged at `DEBUG` only; agent and command skips are `WARN`). The full write-up and a table of safe vs. broken forms are in [Troubleshooting Section 10](./troubleshoot#frontmatter-leading-quote-skipped).

---

### Q: I can't find my past sessions—where is the data stored?

**A**: Search via CLI or TUI first, then verify the database location:

```bash
# List top-level sessions for the current project (up to 100 by default, newest first)
opencode session list

# Print the exact path to the SQLite database
opencode debug paths db
```

- In the TUI, type `/sessions` or press `Ctrl+X` → `L` to open the session list (press `Ctrl+A` inside the dialog to toggle between "Current directory" and "All projects"); press `Ctrl+O` to open the recent sessions & projects menu;
- **Actual storage location**: v2 deprecated the legacy `~/.local/share/opencode/sessions/` directory. All session history, project indexes, and saved credentials are unified inside the SQLite database **`opencode.db`** (default `~/.local/share/opencode/opencode.db`). Never run `rm -rf ~/.local/share/opencode` while troubleshooting.

---

### Q: How do I view or copy the current session ID?

**A**: Three quick ways:

| Method | Action |
| --- | --- |
| **CLI** | Run `opencode session list`—the first column is the Session ID (`--format json` is also supported) |
| **TUI one-click copy** | Press `Ctrl+P` to open the command palette and search for **Copy session ID** (`session.copy.id`) to copy it straight to your clipboard |
| **TUI list view** | Press `Ctrl+X` → `L` (or `/sessions`) to open the session list; the active session is highlighted |

```bash
# List the 10 most recent sessions via CLI
opencode session list -n 10

# Example output
# Session ID                      Title               Updated
# ses_2eeb39d82ffecC4m0PQttrXkTa  My session title    12:54 AM
```

---

### Q: How do I export and import conversation history?

**A**: Both the TUI and CLI support this. Note that CLI `export` writes JSON to stdout (there is no `-o` option):

**Method 1: Export in the TUI (Markdown and JSON)**

Inside a session, type `/export` or press `Ctrl+X` → `X`. In the dialog, choose the format (**Markdown** or **JSON**; when JSON is selected, you can enable sanitization), then copy to clipboard or save to a file.

**Method 2: Export, sanitize, and import via CLI (JSON)**

```bash
# Export a session as JSON (omit session ID in an interactive terminal to pick from a list)
opencode session export <session-id> > session.json

# Sanitized export: automatically redacts sensitive info in messages and files (strongly recommended before sharing)
opencode session export <session-id> --sanitize > session-safe.json

# Import a session from a local JSON file or URL into the current directory (use --directory for another path)
opencode session import session.json
```

---

### Q: File changes aren't taking effect

**A**: Check these 4 items one by one:

1. Confirm you are in **Build** mode rather than read-only **Plan** mode (press `Shift+Tab` to switch);
2. Verify OS write permissions on the target file;
3. Run `opencode debug config` to make sure nothing is blocked by `permissions` or `policies`;
4. Type **`/diff`** in the TUI to review current changes, or open **`/settings`** and raise `session.verbosity` from the default `low` to `medium` or `high` to expand tool call details (v2 no longer has a `/details` command).

---

### Q: Git undo/redo (`/undo`, `/redo`) isn't working

**A**: Check these three items:

1. Confirm the current directory is inside a Git repository (run `git status`);
2. Check whether **`"snapshots": false`** (or legacy alias `"snapshot": false`) is set in `opencode.json`—when snapshots are disabled, `/undo` only rolls back messages and does not restore file changes on disk;
3. Confirm the current conversation turn actually produced file modifications.

---

## Compatibility & Client Issues

### Q: The terminal shows garbled characters or washed-out colors

**A**:

1. Use a modern terminal emulator: WezTerm / Ghostty / Alacritty / iTerm2 / Kitty;
2. Set UTF-8 encoding and Truecolor:
   ```bash
   export LANG=en_US.UTF-8
   export COLORTERM=truecolor
   ```
3. Install a font with icon support (Nerd Fonts recommended), and run `/themes` in the TUI to switch themes.

---

### Q: Shortcuts aren't working (e.g., `Tab` won't switch Agents, or `Ctrl+X` → `T` opens a terminal)

**A**: Check two high-frequency v2 default keybind changes first:

1. **Switching primary Agents moved to `Shift+Tab`** (`agent.cycle`), reserving `Tab` exclusively for input autocomplete;
2. **`Ctrl+X` → `T` now toggles the persistent terminal panel** (`terminal.toggle`); use `/themes` to switch themes;
3. Press `Ctrl+Alt+K` anytime to toggle the `which-key` shortcut hint panel and verify active bindings;
4. If `Shift+Enter` sends instead of inserting a newline, use `Ctrl+J`, or customize bindings under `keybinds` in `~/.config/opencode/cli.json`. See [2.3 Essential Keyboard Shortcuts](/en/2-daily/03-shortcuts) and [5.6b Keybindings](/en/5-advanced/06b-keybinds).

---

### Q: Do OpenCode Desktop and the TUI share config? How do I connect VS Code or other editors?

**A**: Keep the config split in mind, then pick the integration for your editor:

| Config File | Applies To | Responsibilities |
| --- | --- | --- |
| `opencode.json(c)` | **Shared by TUI, CLI, Desktop, and Web** | Server & project config: models, `providers`, `agents`, `permissions`, `mcp`, `policies`, `compaction`, etc. |
| `~/.config/opencode/cli.json` | **TUI / CLI only** | Terminal UI preferences: theme, TUI `keybinds`, `session.verbosity`, alert sounds, etc. |
| Desktop in-app **Settings** | **OpenCode Desktop only** | Desktop appearance, pop-out Settings window (`Cmd/Ctrl+Shift+,`), and visual shortcut recorder—does not read `cli.json` |

**Client & editor integrations**:

- **OpenCode Desktop**: Native desktop workbench featuring a built-in browser and restart-resilient persistent terminals; see [2.7 OpenCode Desktop & Built-in Browser](/en/2-daily/07-desktop-app);
- **VS Code / Cursor extension**: The official extension ID is **`sst-dev.opencode`** (do not use the wrong ID `anthropic.opencode`). Search for `opencode` (publisher `sst-dev`) in the Extensions view or install from the CLI:
  ```bash
  code --install-extension sst-dev.opencode
  ```
  See [5.8a VS Code Extension](/en/5-advanced/08a-ide-vscode);
- **ACP-compatible editors (Zed, JetBrains, Neovim, etc.)**: Connect using the built-in protocol server `opencode acp`; see [5.8b ACP Protocol](/en/5-advanced/08b-acp).

---

## Other Questions

### Q: How do I get help?

**A**:

1. Type `/help` inside the TUI, or run `opencode --help` in your terminal;
2. Browse the official docs: [opencode.ai/docs](https://opencode.ai/docs);
3. Submit tutorial fixes or suggestions: [github.com/vbgate/learn-opencode](https://github.com/vbgate/learn-opencode).

---

### Q: How do I report a bug?

**A**:

1. Gather sanitized environment and diagnostic info (double-check that no keys or private code are included before sharing):
   ```bash
   opencode --version
   opencode service status
   opencode debug config
   uname -a
   echo $SHELL
   ```
2. Include minimal reproduction steps and key log excerpts (find the log directory via `opencode debug paths log`);
3. Open an issue at [github.com/anomalyco/opencode/issues](https://github.com/anomalyco/opencode/issues).

---

### Q: How do I contribute code?

**A**:

1. Fork the official repository;
2. Create a feature or fix branch;
3. Open a PR with testing notes;
4. Wait for maintainer review.

See [CONTRIBUTING.md](https://github.com/anomalyco/opencode/blob/v2.5.1/CONTRIBUTING.md).

---

## Related Resources

- [Troubleshooting](/en/appendix/troubleshoot) - Systematic diagnostics and error lookup
- [OpenCode Configuration Reference](/en/appendix/config-ref) - Complete field reference for `opencode.json` and `cli.json`
- [CLI Command Reference](/en/appendix/cli) - All CLI flags, subcommands, and environment variables
- [Migration Guide: v1 to v2](/en/appendix/migration) - Smooth upgrade path from 1.x to `v2.5.1`
- [Network Configuration](/en/1-start/03-network) - Proxy configuration and regional direct providers
- [Model Providers](/en/appendix/providers) - Supported providers and available models

::: tip Didn't find your answer?
[Join the community](/en/community) to connect with 2,000+ fellow learners and get real-time support.
:::

---

## Appendix: Source Code Reference

<details>
<summary><strong>Click to expand source code locations</strong></summary>

> Baseline version: OpenCode `v2.5.1` (commit `d98c6c183c72d0f9aa66108721b2a27c04936df2`)

| Topic | File Path | Lines |
| --- | --- | --- |
| Main config top-level schema (`model`, `providers`, `permissions`, `snapshots`, `watcher`) | [`packages/schema/src/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config.ts#L27-L126) | 27-126 |
| Provider `settings` and mTLS `tls` field definitions | [`packages/schema/src/provider.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/provider.ts#L80-L104) | 80-104 |
| Ordered `permissions` rule array schema and last-match-wins evaluation | [`packages/schema/src/permission.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/permission.ts#L56-L67) / [`policy.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/permission/policy.ts#L104-L135) | 56-67 / 104-135 |
| `--auto` permission boundary in non-interactive `run` (`required` confirmation enforcement) | [`packages/cli/src/run/noninteractive.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/run/noninteractive.ts#L97-L113) | 97-113 |
| Built-in `plan` mode read-only boundary (allows writes only under `~/.opencode/plan/*`) | [`packages/core/src/plugin/plan.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/plugin/plan.ts#L22-L37) | 22-37 |
| Context compaction schema and runtime defaults (`auto`/`background`/`buffer`/`keep.tokens`) | [`packages/schema/src/config/compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/compaction.ts#L6-L27) / [`compaction.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/session/compaction.ts#L276-L284) | 6-27 / 276-284 |
| VCS-head-only file watcher and actual `watcher.ignore` consumer | [`packages/core/src/filesystem/location-watcher.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/filesystem/location-watcher.ts#L33-L71) / [`observers.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/observers.ts#L125-L135) | 33-71 / 125-135 |
| Session CLI (`list` / `export --sanitize` / `import`) and `upgrade` options | [`packages/cli/src/commands/commands.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L95-L110) / [`#L472-L518`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts#L472-L518) | 95-110, 472-518 |
| `session export` (stdout JSON) and `session import` implementations | [`export.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/export.ts#L11-L84) / [`import.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/session/import.ts#L11-L59) | 11-84 / 11-59 |
| SQLite `opencode.db` path and `opencode debug paths` | [`packages/cli/src/database-path.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/database-path.ts#L4-L13) / [`paths.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/handlers/debug/paths.ts#L8-L23) | 4-13 / 8-23 |
| Supported v2 upgrade methods (`curl`/`npm`/`winget`, etc.) and installer URL | [`packages/cli/src/services/updater.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L14-L56) / [`#L533-L554`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/services/updater.ts#L533-L554) | 14-56, 533-554 |
| Independent `cli.json` loading, schema, and TUI permission prompt keys | [`packages/cli/src/config/config.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/config/config.ts#L26-L38) / [`permission.tsx`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/tui/src/routes/session/permission.tsx#L454-L496) | 26-38 / 454-496 |
| VS Code extension publisher and name (`sst-dev.opencode`) | [`sdks/vscode/package.json`](https://github.com/anomalyco/opencode/blob/v2.5.1/sdks/vscode/package.json#L2-L7) | 2-7 |

</details>
