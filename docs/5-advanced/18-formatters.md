---
title: "5.18 代码格式化器：v2 自动格式化配置与 26 个内置工具 | OpenCode 教程"
subtitle: "自动代码格式化配置"
course: "OpenCode 中文实战课"
stage: "第五阶段"
lesson: "5.18"
duration: "12 分钟"
practice: "5 分钟"
level: "进阶"
description: "学习在 OpenCode v2.5.1 中启用和配置代码格式化器。详解 v2 默认关闭（opt-in）变化、26 个内置格式化器与匹配优先级、多层配置合并规则以及自定义扩展。"
tags:
  - "格式化"
  - "代码风格"
  - "Prettier"
  - "oxfmt"
  - "Biome"
prerequisite:
  - "5.1a 配置基础"
---

# 代码格式化器

> 对齐 OpenCode `v2.5.1`：格式化器子系统在 v2 中完整保留并扩充至 26 个内置工具，但**默认行为已从自动开启改为显式启用（opt-in）**，同时 `oxfmt` 已正式转正。

## 📝 课程笔记

本课核心知识点整理：

<img src="/images/5-advanced/formatters-notes.mini.webp" 
     alt="5.18 代码格式化器学霸笔记" 
     data-zoom-src="/images/5-advanced/formatters-notes.webp" width="1200" height="675" decoding="async" fetchpriority="high" />

::: warning ⚠️ 从 v1 升级到 v2.5.1 必看
在 OpenCode v1 中，不写 `formatter` 字段也会默认开启内置格式化器。到了 **`v2.5.1`**，省略 `formatter`（或设为 `false`）意味着**全部关闭**。

要启用内置自动格式化，必须在 `opencode.json(c)` 中显式写 `"formatter": true` 或 `"formatter": { ... }`。另外，`oxfmt` 已不再需要旧环境变量 `OPENCODE_EXPERIMENTAL_OXFMT`，且匹配顺序排在 `prettier` 和 `biome` 之前。
:::

---

## 快速启用

格式化器属于服务端/项目配置，写在全局 `~/.config/opencode/opencode.json(c)`、项目根目录 `opencode.json(c)` 或 `.opencode/opencode.json(c)` 中（**不要**放进只管终端界面的 `cli.json`）。

最简单的开启方式是直接设为 `true`，OpenCode 会按项目依赖与本机命令自动探测全部 26 个内置格式化器：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "formatter": true
}
```

保存文件后，OpenCode 会通过配置监听器自动重载格式化器列表并清空已缓存的命令探测结果，不需要重启服务；也可以运行 `/reload` 手动触发重载。

---

## 内置格式化器（26 个，按匹配顺序排列）

当同一文件扩展名命中多个格式化器时，OpenCode 会严格按照下面表格从上到下的顺序依次尝试，**第一个执行成功的立即生效**。

| 顺序 | 格式化器 | 支持扩展名 | 自动启用条件 | 执行命令 |
| --- | --- | --- | --- | --- |
| 1 | `gofmt` | `.go` | `gofmt` 命令可用 | `gofmt -w $FILE` |
| 2 | `mix` | `.ex`, `.exs`, `.eex`, `.heex`, `.leex`, `.neex`, `.sface` | `mix` 命令可用 | `mix format $FILE` |
| 3 | `oxfmt` | `.js`, `.jsx`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.mts`, `.cts` | 向上查找到的 `package.json` 含 `oxfmt` 依赖，且可执行文件可用（已转正） | `oxfmt $FILE`（附带 `BUN_BE_BUN=1`） |
| 4 | `prettier` | `.js`, `.jsx`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.mts`, `.cts`, `.html`, `.htm`, `.css`, `.scss`, `.sass`, `.less`, `.vue`, `.svelte`, `.json`, `.jsonc`, `.yaml`, `.yml`, `.toml`, `.xml`, `.md`, `.mdx`, `.graphql`, `.gql` | 向上查找到的 `package.json` 含 `prettier` 依赖，且可执行文件可用 | `prettier --write $FILE`（附带 `BUN_BE_BUN=1`） |
| 5 | `biome` | 同 `prettier`（全部 26 个 Web 扩展名） | 向上查找到 `biome.json` 或 `biome.jsonc`，且 `@biomejs/biome` 可执行 | `biome format --write $FILE`（附带 `BUN_BE_BUN=1`） |
| 6 | `zig` | `.zig`, `.zon` | `zig` 命令可用 | `zig fmt $FILE` |
| 7 | `clang-format` | `.c`, `.cc`, `.cpp`, `.cxx`, `.c++`, `.h`, `.hh`, `.hpp`, `.hxx`, `.h++`, `.ino`, `.C`, `.H` | 向上存在 `.clang-format` 且 `clang-format` 可用 | `clang-format -i $FILE` |
| 8 | `ktlint` | `.kt`, `.kts` | `ktlint` 命令可用 | `ktlint -F $FILE` |
| 9 | `ruff` | `.py`, `.pyi` | `ruff` 可用，且存在 `ruff.toml`/`.ruff.toml`，或 `pyproject.toml` 含 `[tool.ruff]`，或 `requirements.txt`/`pyproject.toml`/`Pipfile` 含 `ruff` | `ruff format $FILE` |
| 10 | `air` | `.R` | `air` 可用且 `air --help` 首行同时含 `R language` 与 `formatter`（避免与 Go 的 `air` 冲突） | `air format $FILE` |
| 11 | `uv` | `.py`, `.pyi` | `uv` 可用且 `uv format --help` 退出码为 0 | `uv format -- $FILE` |
| 12 | `rubocop` | `.rb`, `.rake`, `.gemspec`, `.ru` | `rubocop` 命令可用 | `rubocop --autocorrect $FILE` |
| 13 | `standardrb` | `.rb`, `.rake`, `.gemspec`, `.ru` | `standardrb` 命令可用 | `standardrb --fix $FILE` |
| 14 | `htmlbeautifier` | `.erb`, `.html.erb` | `htmlbeautifier` 命令可用 | `htmlbeautifier $FILE` |
| 15 | `dart` | `.dart` | `dart` 命令可用 | `dart format $FILE` |
| 16 | `ocamlformat` | `.ml`, `.mli` | 向上存在 `.ocamlformat` 且 `ocamlformat` 可用 | `ocamlformat -i $FILE` |
| 17 | `terraform` | `.tf`, `.tfvars` | `terraform` 命令可用 | `terraform fmt $FILE` |
| 18 | `latexindent` | `.tex` | `latexindent` 命令可用 | `latexindent -w -s $FILE` |
| 19 | `gleam` | `.gleam` | `gleam` 命令可用 | `gleam format $FILE` |
| 20 | `shfmt` | `.sh`, `.bash` | `shfmt` 命令可用 | `shfmt -w $FILE` |
| 21 | `nixfmt` | `.nix` | `nixfmt` 命令可用 | `nixfmt $FILE` |
| 22 | `rustfmt` | `.rs` | `rustfmt` 命令可用 | `rustfmt $FILE` |
| 23 | `pint` | `.php` | 向上查找到的 `composer.json` 的 `require` 或 `require-dev` 含 `laravel/pint` | `./vendor/bin/pint $FILE` |
| 24 | `ormolu` | `.hs` | `ormolu` 命令可用 | `ormolu -i $FILE` |
| 25 | `cljfmt` | `.clj`, `.cljs`, `.cljc`, `.edn` | `cljfmt` 命令可用 | `cljfmt fix --quiet $FILE` |
| 26 | `dfmt` | `.d` | `dfmt` 命令可用 | `dfmt -i $FILE` |

::: tip 注意同语言多格式化器的先后顺序
- JS/TS 项目中，优先级顺序是 **`oxfmt` → `prettier` → `biome`**。如果仓库同时装了 `oxfmt` 和 `prettier`，默认会先跑 `oxfmt`；想强制用 `prettier` 或 `biome`，禁用前面的工具即可。
- Python 项目中，**`ruff` 排在 `uv` 之前**；Ruby 项目中，**`rubocop` 排在 `standardrb` 之前**。
:::

---

## 工作原理
<AdInArticle />

当 OpenCode 通过内置写入工具修改文件时，会按以下流程自动格式化：

1. **触发入口**：`write` 和 `edit` 在通过 `FileWrite.commit` 落盘后调用 `Formatter.file(target)`，`patch` 工具在批量更新/新增文件后同样会调用 `Formatter.file(target)`。写入前后都会自动保留原文件的 UTF-8 BOM。通过 `shell` 命令直接改写的文件不会触发内置格式化器。
2. **仅作用于本地磁盘**：格式化器作为 OpenCode 服务端的子进程运行，源码会检查 `target.environment.local`。如果你开启了 `machines` 特性编辑远端机器上的文件，或操作非本地沙箱环境，格式化器不会运行（也不会误改本机同名路径）。
3. **按扩展名精确匹配**：使用 `path.extname(filepath)` 提取最后一段扩展名，**区分大小写**（`.ts` 不会匹配 `.TS`，`test.part.match` 的扩展名是 `.match` 而非 `.part.match`；无扩展名文件如 `README` 或 `.env` 的扩展名是空字符串 `""`）。
4. **串行回退、首个成功即止**：依次尝试所有匹配该扩展名的格式化器。第一个退出码为 `0` 的格式化器完成后立即结束并返回格式化后的文本；如果前一个报错或退出码非 `0`，OpenCode 会记录错误日志并继续尝试列表里的下一个格式化器。
5. **命令缓存**：每个格式化器首次探测成功后会缓存解析好的命令数组；修改配置触发重载时会自动清空缓存。

---

## 配置详解

`formatter` 既可以是布尔值（`true` / `false`），也可以是按名称映射的配置对象（写成 `{}` 空对象同样会开启全部内置格式化器）。

每个具名格式化器条目支持 4 个可选字段：

| 属性 | 类型 | 说明 |
| --- | --- | --- |
| `disabled` | boolean | 设为 `true` 禁用该格式化器；高层配置设为 `false` 可重新启用低层禁用的条目 |
| `command` | string[] | 格式化命令数组，使用 `$FILE` 作为目标文件绝对路径占位符 |
| `environment` | Record\<string, string\> | 运行格式化器子进程时额外注入的环境变量（会继承当前进程环境） |
| `extensions` | string[] | 匹配的文件扩展名数组（含前导点，如 `[".ts", ".tsx"]`） |

### 关闭格式化器

不写 `formatter` 字段或显式设为 `false` 即可关闭所有格式化器（适合在项目配置中覆盖全局的 `"formatter": true`）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "formatter": false
}
```

禁用特定内置格式化器（例如同时装了 `oxfmt` 和 `prettier`，但想只用 `prettier`）：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "formatter": {
    "oxfmt": {
      "disabled": true
    }
  }
}
```

### 覆盖内置格式化器或新增自定义格式化器

覆盖内置格式化器时，**如果只修改 `extensions` 或 `environment` 而不提供 `command`，会自动复用内置的命令探测逻辑**；一旦写了 `command`，就会直接执行你指定的命令。新增一个内置列表里不存在的格式化器时，必须同时提供 `command` 和 `extensions`：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "formatter": {
    "prettier": {
      "command": ["npx", "prettier", "--write", "$FILE"],
      "environment": {
        "NODE_ENV": "development"
      },
      "extensions": [".js", ".ts", ".jsx", ".tsx"]
    },
    "custom-markdown-formatter": {
      "command": ["deno", "fmt", "$FILE"],
      "extensions": [".md"]
    }
  }
}
```

命令数组中的 **`$FILE` 占位符**在执行时会被替换为当前写入文件的绝对路径。

### 多层配置合并规则

OpenCode 按优先级从低到高读取配置（全局 `~/.config/opencode/opencode.json(c)` → 项目 `opencode.json(c)` → 项目 `.opencode/opencode.json(c)`），合并 `formatter` 时遵循四条明确规则：

1. **布尔值重置前层**：任何一层把 `formatter` 设为 `true` 或 `false`，都会清空更低层级之前配置过的所有自定义格式化器。
2. **对象层按名称叠加**：高层对象新增格式化器不会抹掉低层其他格式化器；同名条目未写的字段继续继承低层或内置默认。
3. **环境变量合并，数组替换**：同名条目的 `environment` 按键浅合并，而 `command` 和 `extensions` 一旦在高层提供就会整体替换低层数组。
4. **重新启用需显式声明**：低层配置了 `"disabled": true` 时，高层仅覆写 `command` 不会自动恢复它，必须显式写 `"disabled": false`。

---

## v1 → v2.5.1 迁移与进阶替代方案

### 迁移对照

| v1 习惯 | v2.5.1 行为 | 处理建议 |
| --- | --- | --- |
| 不写 `formatter` 等着自动格式化 | 默认关闭，一个都不跑 | 在全局或项目 `opencode.json(c)` 加上 `"formatter": true` |
| 设置 `OPENCODE_EXPERIMENTAL_OXFMT=1` | 环境变量已不再读取，`oxfmt` 已转正 | 删除旧环境变量，只需 `"formatter": true` 且 `package.json` 含 `oxfmt` |
| 同时装了 `prettier` 和 `biome`/`oxfmt` | 严格按 `oxfmt` → `prettier` → `biome` 顺序，首个成功即停 | 对不想用的格式化器配置 `"disabled": true` |
| 在远端机器上期望自动格式化 | 非本地环境不执行服务端格式化器 | 改用下方项目脚本或 `AGENTS.md` 约定 |

### 当内置格式化器不够用时

内置格式化器主打「每次写入后跑一条轻量、静默的格式化命令」（不返回 stdout/stderr 给模型）。如果你的团队需要更完整的质量门禁（例如 `eslint --fix` + 类型检查 + 格式化，或需要作用于远端机器），可以结合下面两种方式：

1. **在 `AGENTS.md` 里约定统一校验命令**：告诉 AI 在完成一批改动后通过 `shell` 工具执行项目自带脚本（例如 `pnpm format && pnpm lint` 或 `cargo fmt --check`），所有报错输出会直接回到对话让 AI 自动修干净。
2. **用插件 Hook 接入自定义后处理**：如果希望在每次 `edit`/`write`/`patch` 之后自动运行团队定制流水线，可以通过插件监听 `tool.execute.after` Hook，详见 [5.12c Hook 系统](/5-advanced/12c-hooks)。

---

## 踩坑提醒

- **写了 `package.json` 依赖却没触发**：先确认 `opencode.json(c)` 里已经显式配置了 `"formatter": true` 或对象，再确认 `node_modules/.bin/` 里对应的工具已经安装好（`prettier`/`oxfmt`/`@biomejs/biome` 需要能被解析到可执行文件）。
- **自定义命令没效果**：检查 `command` 里的参数是否包含 `$FILE`，且 `extensions` 带了前导点（写成 `".ts"` 而不是 `"ts"`，且注意大小写）。
- **复合扩展名匹配不到**：`path.extname("a.d.ts")` 返回的是 `.ts` 而不是 `.d.ts`，因此 `extensions` 中写 `".d.ts"` 永远不会命中，应写 `".ts"` 或由格式化器自身配置过滤。

---

## 相关资源

- [5.17 内置工具](/5-advanced/17-tools) - 了解触发格式化器的 `edit`、`write`、`patch` 工具
- [5.19 LSP 代码智能](/5-advanced/19-lsp) - 代码智能支持
- [5.12c Hook 系统](/5-advanced/12c-hooks) - 用插件钩子定制工具后处理
- [配置参考](/appendix/config-ref) - 完整 `opencode.json` 配置选项
- [实验性功能汇总](/appendix/experimental-features) - 查看 v1 实验环境变量迁移说明

---

## 附录：源码参考

<details>
<summary><strong>点击展开查看源码位置</strong></summary>

> 基准版本：OpenCode `v2.5.1`

| 功能 | 文件路径 | 行号 |
| --- | --- | --- |
| 格式化器核心服务、本地磁盘判断与串行回退执行 | [`packages/core/src/formatter.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/formatter.ts#L28-L98) | 28-98 |
| 26 个内置格式化器定义与匹配顺序 | [`packages/core/src/formatter/builtins.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/formatter/builtins.ts#L69-L244) | 69-244 |
| `formatter` 配置加载、opt-in 判断与多层合并 | [`packages/core/src/config/plugin/formatter.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/config/plugin/formatter.ts#L17-L76) | 17-76 |
| `formatter` 配置 Schema 定义 | [`packages/schema/src/config/formatter.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/config/formatter.ts#L6-L13) | 6-13 |
| `write` / `edit` 写入后调用格式化器 | [`packages/core/src/file-write.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/file-write.ts#L82-L89) | 82-89 |
| `patch` 应用后调用格式化器 | [`packages/core/src/tool/plugin/patch.ts`](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/patch.ts#L261-L279) | 261-279 |

**关键常量与函数**：
- `WEB_EXTENSIONS`：定义 `prettier` 与 `biome` 共同支持的 26 个 Web 扩展名
- `Formatter.file(target)`：仅在 `target.environment.local === true` 时按扩展名串行执行匹配的格式化器，首个退出码为 `0` 即返回 `true`
- `ConfigFormatterPlugin`（`resolve()`）：无配置时返回 `undefined`（默认关闭），布尔值重置前层，对象层按名称合并

</details>
