---
title: "OpenCode Changelog"
description: "What changed in OpenCode v2.7 and v2.6, including Code Mode opencode:// API calls, webfetch migration, subagent background job sync, named LiteLLM gateways, and desktop improvements."
---

# Changelog

## OpenCode v2.7 {#v2-7}

OpenCode v2.7 unifies web fetching and internal API calls inside Code Mode, graduates five core workflow flags to always-on, and polishes Markdown tables and resilience on Desktop. See the [migration guide](../appendix/migration) before upgrading from v1.

| Release | What changed |
| --- | --- |
| [v2.7.0](https://github.com/anomalyco/opencode/releases/tag/v2.7.0) · 2026-12-29 | [Code Mode](../5-advanced/17-tools) can call allowlisted OpenCode API routes via `fetch("opencode:///api/...")` gated by the new [`opencode_api` permission](../5-advanced/05-permissions) (`plan` denies it by default). Replaced the standalone `webfetch` tool with Code Mode `fetch()` (with `AbortSignal`), and enabled `execute` on built-in `explore` by default. Graduated `subagent_join` (with `persistent: true` shells), `codemode_shell_timeout` (10-minute default), `opencode_api`, [`compaction_jobs`](../5-advanced/20-compaction), and named [`litellm_gateways`](../appendix/providers) to always-on; removed `no_project` and `client.experimental.location.scratch`. [Desktop](../2-daily/07-desktop-app) adds balanced Markdown tables with live reflow, `Read more` folding for long prompts (>16 KiB / 200-line pastes attach as files), automatic CPU renderer fallback after repeated GPU crashes, and `aws-lc-rs` TLS. TUI adds `Revert (keep files)` and `/side` (alias for `/btw`). Disk and MCP skills now load before external plugins, and MCP event streams add polling fallback. |

For the full breakdown in Chinese, see the [v2.7 overview](../../changelog/v2.7) or the [upstream releases](https://github.com/anomalyco/opencode/releases).

## OpenCode v2.6 {#v2-6}

OpenCode v2.6 brings the native Rust desktop interface to browsers through WebAssembly. See the [migration guide](../appendix/migration) before upgrading from v1.

| Release | What changed |
| --- | --- |
| [v2.6.7](https://github.com/anomalyco/opencode/releases/tag/v2.6.7) · 2026-12-22 | `Persistent` variant expands to supporting Responses API models. [Desktop and OpenCode Web](../2-daily/07-desktop-app) add [Markdown session export](../5-advanced/16-share), inline HTML previews in `Files`, `Screen reader` mode, opt-in `Unified search`, model details cards, and MCP `Sign out`. Core graduates `identity_status`, raises Code Mode `tools.shell` output to 1 MiB, adds `experimental.litellm_gateways` and Claude `thinking.display` `"titles"`/`"updates"`, watches local `./gui-experimental` folders, and removes `env_secrets`, `idle_compaction`, and `wait` experiments. |
| [v2.6.6](https://github.com/anomalyco/opencode/releases/tag/v2.6.6) · 2026-12-20 | Web and Desktop connected to a remote server can load [experimental GUI plugins](../5-advanced/12a-plugins-basics). The [GUI endpoint](../5-advanced/09b-remote-api#gui-bundle) can return files and skip unchanged downloads. **Pinned** and **Projects** now collapse, and **Media** loads up to 48 items at a time as you scroll. |
| [v2.6.5](https://github.com/anomalyco/opencode/releases/tag/v2.6.5) · 2026-12-19 | [Desktop](../2-daily/07-desktop-app) adds configurable send and newline shortcuts, project group actions, and full-width previews. New [Google AI plan](../1-start/04-connect) sessions prefer Gemini Helium when available and respect your configured default. Code Mode `llm()` calls are stateless. |

For the full patch history, see the [v2.6 overview in Chinese](../../changelog/v2.6) or the [upstream releases](https://github.com/anomalyco/opencode/releases).

## Earlier versions

| Version | Release Date | Highlights |
|---------|--------------|------------|
| [v1.3.0](./v1.3.0.md) | 2026-03-23 | GitLab Agent Platform + Node.js Support |
| [v1.2.10](./v1.2.10.md) | 2026-02-20 | Sidecar optimization, SDK build improvements |
| [v1.2.9](./v1.2.9.md) | 2026-02-20 | MCP attachment fix, performance optimization |
| [v1.2.8](./v1.2.8.md) | 2026-02-19 | Claude 4.6 thinking mode, MCP visualization |
| [v1.2.7](./v1.2.7.md) | 2026-02-19 | Major architecture refactor, Julia/Kilo support |
| [v1.2.6](./v1.2.6.md) | 2026-02-16 | D/Clojure formatting, GitLab mid-session refresh |
| [v1.2.5](./v1.2.5.md) | 2026-02-15 | Desktop optimization, GeistMono font |
| [v1.2.4](./v1.2.4.md) | 2026-02-15 | Database check command, file tree fix |
| [v1.2.3](./v1.2.3.md) | 2026-02-15 | Database stability enhancements |
| [v1.2.2](./v1.2.2.md) | 2026-02-14 | Session list performance boost |
| [v1.2.1](./v1.2.1.md) | 2026-02-14 | Cross-directory session viewing, Websearch optimization |
| [v1.2.0](./v1.2.0.md) | 2026-02-14 | SQLite database migration, --dir parameter |
| [v1.1.65](./v1.1.65.md) | 2026-02-13 | Tool Definition Hook, Windows ACP fix |
| [v1.1.64](./v1.1.64.md) | 2026-02-12 | Disable sound effects, Windows selection behavior |
| [v1.1.63](./v1.1.63.md) | 2026-02-12 | Codex model list optimization |
| [v1.1.62](./v1.1.62.md) | 2026-02-12 | Webfetch returns images, paste preserves undo |
| [v1.1.61](./v1.1.61.md) | 2026-02-12 | Friendly tool output, large file diff optimization |
| [v1.1.60](./v1.1.60.md) | 2026-02-12 | Read directory support, custom API URL |
| [v1.1.59](./v1.1.59.md) | 2026-02-11 | Desktop translation support |
| [v1.1.58](./v1.1.58.md) | 2026-02-11 | TUI interaction optimization, Ctrl+C to close dialogs |
| [v1.1.57](./v1.1.57.md) | 2026-02-11 | Major desktop optimization, WSL backend mode |
| [v1.1.56](./v1.1.56.md) | 2026-02-11 | Task rendering fix, Windows executable open, sidebar persistence |
| [v1.1.55](./v1.1.55.md) | 2026-02-11 | Overage prompt optimization, event memory leak fix |
| [v1.1.54](./v1.1.54.md) | 2026-02-11 | Skill URL discovery, ACP auto-create files, enhanced model errors |
| [v1.1.53](./v1.1.53.md) | 2026-02-05 | User plugin overrides built-in, ACP session usage |
| [v1.1.52](./v1.1.52.md) | 2026-02-05 | Claude 3.5 Sonnet, Bash loading animation |
| [v1.1.51](./v1.1.51.md) | 2026-02-04 | Bedrock cross-region fix, OSC52 restoration |
| [v1.1.50](./v1.1.50.md) | 2026-02-04 | shell.env Hook, Skills path extension |
| [v1.1.49](./v1.1.49.md) | 2026-02-03 | Fix session freeze, Haskell formatting |
| [v1.1.48](./v1.1.48.md) | 2026-01-31 | Skills slash commands, custom model path |
| [v1.1.47](./v1.1.47.md) | 2026-01-30 | Internal optimization |
| [v1.1.46](./v1.1.46.md) | 2026-01-30 | Think Blocks fix |
| [v1.1.45](./v1.1.45.md) | 2026-01-30 | Free model layout optimization |
| [v1.1.44](./v1.1.44.md) | 2026-01-30 | Internal optimization |
| [v1.1.43](./v1.1.43.md) | 2026-01-30 | Internal optimization |
| [v1.1.42](./v1.1.42.md) | 2026-01-29 | Fix rate limit, Fork session numbering |
| [v1.1.41](./v1.1.41.md) | 2026-01-29 | Chinese localization enhancement, Kimi fix |
| [v1.1.40](./v1.1.40.md) | 2026-01-28 | Global config, Thai language |
| [v1.1.39](./v1.1.39.md) | 2026-01-28 | Copilot plugin fix |
| [v1.1.38](./v1.1.38.md) | 2026-01-28 | OpenTUI Markdown component |
| [v1.1.37](./v1.1.37.md) | 2026-01-28 | File tree mode, highlight feature |
| [v1.1.36](./v1.1.36.md) | 2026-01-25 | Thinking mode support |
| [v1.1.35](./v1.1.35.md) | 2026-01-25 | Performance boost, server management |
| [v1.1.34](./v1.1.34.md) | 2026-01-23 | Fix sync issues, line selection feature |
| [v1.1.33](./v1.1.33.md) | 2026-01-23 | GitLab Duo support, project experience improvements |
| [v1.1.32](./v1.1.32.md) | 2026-01-22 | Aura theme, multi-language support, connectivity improvements |
| [v1.1.31](./v1.1.31.md) | 2026-01-22 | Sub-agents don't count quota, retro theme, Traditional Chinese |
| [v1.1.30](./v1.1.30.md) | 2026-01-21 | Permission path supports ~, Todo tool returns |
| [v1.1.29](./v1.1.29.md) | 2026-01-21 | Multi-language support, PHP formatting, Windows optimization |
| [v1.1.28](./v1.1.28.md) | 2026-01-20 | Settings UI refresh, infinite loop fix |
| [v1.1.27](./v1.1.27.md) | 2026-01-20 | Desktop experience fixes, TUI memory leak fix |
| [v1.1.26](./v1.1.26.md) | 2026-01-19 | Batch tool expansion, new patch tool, UI upgrade |
| [v1.1.25](./v1.1.25.md) | 2026-01-16 | Remember last project, auto-reinstall plugins |
| [v1.1.24](./v1.1.24.md) | 2026-01-16 | Desktop new layout, unified search, title editing |
| [v1.1.23](./v1.1.23.md) | 2026-01-16 | Desktop new layout, Chinese typography fix |
| [v1.1.21](./v1.1.21.md) | 2026-01-15 | Official Copilot plugin, Windows upgrade support |
| [v1.1.20](./v1.1.20.md) | 2026-01-14 | Connection status visualization, stability improvements |
| [v1.1.19](./v1.1.19.md) | 2026-01-14 | GitLab Duo support, Ask Question tool |
| [v1.1.18](./v1.1.18.md) | 2026-01-13 | Provider icons, security enhancements |
| [v1.1.17](./v1.1.17.md) | 2026-01-13 | Desktop app integration, Homebrew upgrade fix |
| [v1.1.16](./v1.1.16.md) | 2026-01-13 | Edit tool feedback optimization, MCP config fix |
| [v1.1.15](./v1.1.15.md) | 2026-01-12 | Server security upgrade, TUI UI optimization |
| [v1.1.14](./v1.1.14.md) | 2026-01-12 | TUI mouse interaction upgrade, paste cursor fix |
| [v1.1.13](./v1.1.13.md) | 2026-01-11 | Desktop session fork, search follows symlinks |
| [v1.1.12](./v1.1.12.md) | 2026-01-10 | OpenAI organization subscription support |
| [v1.1.11](./v1.1.11.md) | 2026-01-10 | Codex model support, memory leak fix |
| [v1.1.10](./v1.1.10.md) | 2026-01-09 | Stability upgrade, config error reporting, fork session fix |
| [v1.1.8](./v1.1.8.md) | 2026-01-09 | Major desktop performance boost, multi-select Q&A |
| [v1.1.7](./v1.1.7.md) | 2026-01-08 | Interactive Q&A tool, mobile optimization |
| [v1.1.6](./v1.1.6.md) | 2026-01-07 | Theme system, major desktop update |
| [v1.1.4](./v1.1.4.md) | 2026-01-06 | Smart file completion, URL directive, single instance mode |
| [v1.1.3](./v1.1.3.md) | 2026-01-05 | Bedrock enhancements, desktop CLI installation |
| [v1.1.2](./v1.1.2.md) | 2026-01-05 | Stability fixes, session search |
| [v1.1.1](./v1.1.1.md) | 2026-01-04 | Major permission system refactor, fine-grained control |

## How to Upgrade

```bash
# Update an existing OpenCode 2 installation
opencode upgrade

# Check current version
opencode --version
```

The OpenCode 2 CLI notifies you of updates by default (`notify`). See [Updates](../1-start/05-update) to enable automatic installation or turn off update checks.

## Version Notes

- **Major version** (e.g., 1.x.x → 2.x.x): Major updates, may contain breaking changes
- **Minor version** (e.g., 1.1.x → 1.2.x): New feature releases
- **Patch version** (e.g., 1.1.10 → 1.1.11): Bug fixes and minor improvements

---

_More historical versions will be updated continuously_
