import fs from 'node:fs'
import path from 'node:path'

interface AgentAssetsOptions {
  docsRoot: string
  outDir: string
  siteOrigin: string
}

interface PageMeta {
  rel: string
  cleanPath: string
  isEn: boolean
  isNoindex: boolean
  section: string
  title: string
  description: string
  stage: string
  lesson: string
  latestPatch: string
  isHome: boolean
  cleanMarkdown: string
}

interface SiteStats {
  wordCount: number
  notesCount: number
}

const STAGE_ORDER = ['1-start', '2-daily', '3-workflow', '4-scenarios', '5-advanced', 'appendix'] as const

const isAdvancedCore = (rel: string) => {
  const base = path.basename(rel, '.md')
  if (base === 'index') return true
  const num = Number.parseInt(base.match(/^(\d+)/)?.[1] || '99', 10)
  return num <= 9
}

const BUNDLE_SPECS = [
  {
    key: 'core',
    stages: ['1-start', '2-daily', '3-workflow'] as readonly string[],
    filter: (_p: PageMeta) => true,
    zhTitle: '核心必修包（阶段 1-3）',
    zhDesc: '快速起步、日常使用、高效工作流（安装、模型接入、Desktop、/goal、/automation）',
    enTitle: 'Core Curriculum Bundle (Stages 1-3)',
    enDesc: 'Quick Start, Daily Usage, and Workflows (install, models, Desktop, /goal, /automation)',
  },
  {
    key: 'scenarios',
    stages: ['4-scenarios'] as readonly string[],
    filter: (_p: PageMeta) => true,
    zhTitle: '场景实战包（阶段 4）',
    zhDesc: '内容创作、程序员开发与效率办公完整实战案例',
    enTitle: 'Scenarios Bundle (Stage 4)',
    enDesc: 'Real-world workflows for writers, developers, and office automation',
  },
  {
    key: 'advanced-core',
    stages: ['5-advanced'] as readonly string[],
    filter: (p: PageMeta) => isAdvancedCore(p.rel),
    zhTitle: '深度定制上篇（5.1–5.9：配置 / Agent / Skill / MCP / IDE / Remote）',
    zhDesc: '配置系统、自定义 Agent 与 Skill、权限、主题快捷键、MCP、IDE 与远程服务 API',
    enTitle: 'Advanced Core Bundle (5.1–5.9: Config, Agents, Skills, MCP, IDE & Remote)',
    enDesc: 'Configuration, Agents, Skills, permissions, themes, MCP, IDE, and Remote API',
  },
  {
    key: 'advanced-ext',
    stages: ['5-advanced'] as readonly string[],
    filter: (p: PageMeta) => !isAdvancedCore(p.rel),
    zhTitle: '深度定制下篇（5.10–5.25：SDK / 企业 / 插件 / 工具 / LSP / CLI / Worktree）',
    zhDesc: 'SDK v2、企业认证、插件与 Hook、自定义工具、GitHub/GitLab、内置工具、格式化、LSP、上下文压缩、调试与 Worktree',
    enTitle: 'Advanced Extensions Bundle (5.10–5.25: SDK, Enterprise, Plugins, Tools, LSP, CLI & Worktree)',
    enDesc: 'SDK v2, enterprise auth, plugins & hooks, custom tools, GitHub/GitLab, built-in tools, LSP, compaction, debugging, and Worktree',
  },
  {
    key: 'reference',
    stages: ['appendix'] as readonly string[],
    filter: (_p: PageMeta) => true,
    zhTitle: '速查参考与最新日志包（附录 + v2 最新版）',
    zhDesc: '快捷键、斜杠命令、CLI、配置项、FAQ、排障、v1→v2 迁移与最新 v2 日志',
    enTitle: 'Reference & Migration Bundle (Appendix)',
    enDesc: 'Keybinds, slash commands, CLI, config options, FAQ, troubleshooting, and v1→v2 migration',
  },
] as const

const readSiteStats = (docsRoot: string): SiteStats => {
  try {
    const raw = fs.readFileSync(path.join(docsRoot, 'data', 'stats.json'), 'utf-8')
    const parsed = JSON.parse(raw) as Partial<SiteStats>
    return {
      wordCount: typeof parsed.wordCount === 'number' ? parsed.wordCount : 0,
      notesCount: typeof parsed.notesCount === 'number' ? parsed.notesCount : 0,
    }
  } catch {
    return { wordCount: 0, notesCount: 0 }
  }
}

const isNoindexFrontmatter = (fm: string) => /name:\s*['"]?robots['"]?[\s\S]{0,80}\bnoindex\b/i.test(fm)

const STAGE_HEADINGS: Record<string, { zh: string; en: string }> = {
  '1-start': { zh: '第一阶段：快速起步', en: 'Stage 1: Quick Start' },
  '2-daily': { zh: '第二阶段：日常使用', en: 'Stage 2: Daily Usage' },
  '3-workflow': { zh: '第三阶段：高效工作流', en: 'Stage 3: Efficient Workflows' },
  '4-scenarios': { zh: '第四阶段：场景实战', en: 'Stage 4: Real-World Scenarios' },
  '5-advanced': { zh: '第五阶段：深度定制', en: 'Stage 5: Advanced Customization' },
  appendix: { zh: '附录与速查', en: 'Appendix & Quick Reference' },
}

const toCleanPath = (rel: string) => {
  const normalized = rel.replace(/^\/+/, '')
  if (normalized === '' || normalized === 'index.md') return '/'
  if (normalized.endsWith('/index.md')) return `/${normalized.slice(0, -'index.md'.length)}`
  return `/${normalized.replace(/\.md$/, '')}`
}

const unquote = (raw: string) => {
  const s = raw.trim()
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'")
  }
  return s
}

const yamlQuote = (val: string) => JSON.stringify(val.replace(/\s+/g, ' ').trim())

const splitFrontmatter = (raw: string) => {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  if (!m) return { fm: '', body: raw }
  return { fm: m[1], body: m[2] }
}

const getScalar = (fm: string, key: string) => {
  const re = new RegExp(`^${key}:\\s*(.+)$`, 'm')
  const m = fm.match(re)
  if (!m) return ''
  const v = m[1].trim()
  if (v === '|' || v === '>' || v === '|-' || v === '>-') return ''
  return unquote(v)
}

const renderHomeHtmlBlocksToMarkdown = (body: string, stats: SiteStats, siteOrigin: string, currentRel: string) => {
  let out = body
  // Interpolate stats.json expressions so .md mirrors never leak raw Vue mustache syntax
  out = out
    .replace(/\{\{\s*\(stats\.wordCount\s*\/\s*10000\)\.toFixed\(1\)\s*\}\}/g, (stats.wordCount / 10000).toFixed(1))
    .replace(/\{\{\s*Math\.round\(stats\.wordCount\s*\/\s*1000\)\s*\}\}/g, String(Math.round(stats.wordCount / 1000)))
    .replace(/\{\{\s*stats\.notesCount\s*\}\}/g, String(stats.notesCount))

  // Convert <div class="learning-paths"> card grids into clean Markdown lists
  out = out.replace(/<div\s+class=["']learning-paths["'][^>]*>([\s\S]*?)<\/div>/gi, (_full, inner: string) => {
    const items: string[] = []
    const cardRe = /<a\b[^>]*?\bhref=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi
    let m: RegExpExecArray | null
    while ((m = cardRe.exec(inner)) !== null) {
      const href = resolveInternalHref(m[1], currentRel, siteOrigin)
      const cardBody = m[2]
      const title = stripMarkdownInline(cardBody.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i)?.[1] || '')
      const duration = stripMarkdownInline(cardBody.match(/<p\s+class=["']path-duration["'][^>]*>([\s\S]*?)<\/p>/i)?.[1] || '')
      const desc = stripMarkdownInline(cardBody.match(/<p\s+class=["']path-desc["'][^>]*>([\s\S]*?)<\/p>/i)?.[1] || '')
      if (!title) continue
      const meta = duration ? ` (${duration})` : ''
      items.push(`- **[${title}](${href})**${meta}: ${desc}`)
    }
    return items.join('\n')
  })

  // Convert <div class="stats-grid"> metric cards into clean Markdown bullets
  out = out.replace(/<div\s+class=["']stats-grid["'][^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi, (full) => full)
  out = out.replace(/<div\s+class=["']stats-grid["'][^>]*>([\s\S]*?)<\/div>(?=\s*(?:\n\n|<script|##|$))/gi, (_full, inner: string) => {
    const items: string[] = []
    const statRe = /<div\s+class=["']stat-item["'][^>]*>([\s\S]*?)<\/div>/gi
    let m: RegExpExecArray | null
    while ((m = statRe.exec(inner)) !== null) {
      const itemBody = m[1]
      const num = stripMarkdownInline(itemBody.match(/<span\s+class=["']stat-number["'][^>]*>([\s\S]*?)<\/span>/i)?.[1] || '')
      const label = stripMarkdownInline(itemBody.match(/<span\s+class=["']stat-label["'][^>]*>([\s\S]*?)<\/span>/i)?.[1] || '')
      const desc = stripMarkdownInline(itemBody.match(/<span\s+class=["']stat-desc["'][^>]*>([\s\S]*?)<\/span>/i)?.[1] || '')
      if (num || label) items.push(`- **${num} ${label}**: ${desc}`)
    }
    return items.join('\n')
  })

  // Convert <div class="final-cta"> into clean Markdown paragraph + CTA link
  out = out.replace(/<div\s+class=["']final-cta["'][^>]*>([\s\S]*?)<\/div>/gi, (_full, inner: string) => {
    const highlight = stripMarkdownInline(inner.match(/<p\s+class=["']cta-highlight["'][^>]*>([\s\S]*?)<\/p>/i)?.[1] || '')
    const subtitle = stripMarkdownInline(inner.match(/<p\s+class=["']cta-subtitle["'][^>]*>([\s\S]*?)<\/p>/i)?.[1] || '')
    const cta = inner.match(/<a\b[^>]*?\bhref=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i)
    const lines: string[] = []
    if (highlight) lines.push(`**${highlight}**${subtitle ? ` — ${subtitle}` : ''}`)
    if (cta) {
      const href = resolveInternalHref(cta[1], currentRel, siteOrigin)
      const label = stripMarkdownInline(cta[2])
      lines.push('', `[${label}](${href})`)
    }
    return lines.join('\n')
  })

  return out
}

const extractHomeMarkdown = (fm: string, body: string, siteOrigin: string, currentRel: string, stats: SiteStats) => {
  const lines: string[] = []
  const heroBlock = fm.match(/^hero:\s*\n((?:[ \t]+.*\n?)*)/m)?.[1] || ''
  const name = unquote(heroBlock.match(/^\s+name:\s*(.+)$/m)?.[1] || '')
  const text = unquote(heroBlock.match(/^\s+text:\s*(.+)$/m)?.[1] || '')
  const tagline = unquote(heroBlock.match(/^\s+tagline:\s*(.+)$/m)?.[1] || '')
  if (name || text) lines.push(`# ${[name, text].filter(Boolean).join(' ')}`)
  if (tagline) lines.push('', `> ${tagline}`)

  const featuresBlock = fm.match(/^features:\s*\n((?:[ \t]+.*\n?)*)/m)?.[1] || ''
  if (featuresBlock) {
    const items = featuresBlock.split(/\n(?=[ \t]*-\s)/)
    const rendered: string[] = []
    for (const item of items) {
      const fTitle = unquote(item.match(/^\s+title:\s*(.+)$/m)?.[1] || '')
      const fDetails = unquote(item.match(/^\s+details:\s*(.+)$/m)?.[1] || '')
      const fLink = unquote(item.match(/^\s+link:\s*(.+)$/m)?.[1] || '')
      if (!fTitle) continue
      const fullLink = fLink.startsWith('/') ? `${siteOrigin}${fLink}` : fLink
      rendered.push(fullLink ? `- **${fTitle}** (${fullLink}): ${fDetails}` : `- **${fTitle}**: ${fDetails}`)
    }
    if (rendered.length > 0) lines.push('', '## Highlights', '', ...rendered)
  }

  const normalizedHomeBody = renderHomeHtmlBlocksToMarkdown(body, stats, siteOrigin, currentRel)
  const extra = cleanMarkdownBody(normalizedHomeBody, siteOrigin, currentRel).trim()
  if (extra) lines.push('', extra)
  return lines.join('\n').trim()
}

const resolveInternalHref = (rawHref: string, currentRel: string, siteOrigin: string) => {
  const trimmed = rawHref.trim()
  if (!trimmed || trimmed.startsWith('#') || /^(?:https?:|mailto:|tel:|data:|javascript:|vbscript:)/i.test(trimmed)) {
    return rawHref
  }
  const titleMatch = trimmed.match(/^(\S+)(\s+["'][\s\S]*["'])$/)
  const urlPart = titleMatch ? titleMatch[1] : trimmed
  const titlePart = titleMatch ? titleMatch[2] : ''
  if (!urlPart || urlPart.startsWith('#') || /^(?:https?:|mailto:|tel:|data:|javascript:)/i.test(urlPart)) {
    return rawHref
  }

  const suffixIdx = urlPart.search(/[?#]/)
  const pathPart = suffixIdx >= 0 ? urlPart.slice(0, suffixIdx) : urlPart
  const suffix = suffixIdx >= 0 ? urlPart.slice(suffixIdx) : ''
  if (!pathPart) return rawHref

  let resolvedPath: string
  if (pathPart.startsWith('/')) {
    resolvedPath = pathPart
  } else {
    const baseDir = path.posix.dirname(`/${currentRel}`)
    const wantsTrailingSlash =
      pathPart === '.' || pathPart === './' || pathPart === '..' || pathPart === '../' || pathPart.endsWith('/')
    let joined = path.posix.resolve(baseDir, pathPart)
    if (wantsTrailingSlash && !joined.endsWith('/')) joined += '/'
    resolvedPath = joined
  }

  return `${siteOrigin}${resolvedPath}${suffix}${titlePart}`
}

const rewriteLinksOutsideInlineCode = (chunk: string, siteOrigin: string, currentRel: string) => {
  // Single left-to-right pass: preserve standalone inline code while rewriting Markdown links
  // (including labels containing inline code like [`/automation`](/3-workflow/05-automations)) and HTML <a> tags
  const tokenRe = /(`[^`\n]+`)|(!?\[(?:[^\]`\n]|`[^`\n]+`)*\])\(([^)\n]+)\)|(<a\b[^>]*?\bhref=["'])([^"']+)(["'])/gi
  return chunk.replace(
    tokenRe,
    (
      full,
      inlineCode?: string,
      mdLabel?: string,
      mdHref?: string,
      aPre?: string,
      aHref?: string,
      aPost?: string,
    ) => {
      if (inlineCode) return full
      if (mdLabel && mdHref) {
        const nextHref = resolveInternalHref(mdHref, currentRel, siteOrigin)
        return nextHref === mdHref ? full : `${mdLabel}(${nextHref})`
      }
      if (aPre && aHref && aPost) {
        const nextHref = resolveInternalHref(aHref, currentRel, siteOrigin)
        return nextHref === aHref ? full : `${aPre}${nextHref}${aPost}`
      }
      return full
    },
  )
}

const convertHtmlImgTags = (chunk: string, siteOrigin: string, currentRel: string) =>
  chunk.replace(/<img\b([^>]*?)\/?>/gi, (_full, attrs: string) => {
    const zoom = attrs.match(/\bdata-zoom-src=["']([^"']+)["']/i)?.[1]
    const src = attrs.match(/\b(?<!data-zoom-)src=["']([^"']+)["']/i)?.[1]
    const alt = attrs.match(/\balt=["']([^"']*)["']/i)?.[1] || ''
    const url = zoom || src || ''
    if (!url) return ''
    const abs = resolveInternalHref(url, currentRel, siteOrigin)
    return `![${alt}](${abs})`
  })

const cleanProseSegment = (chunk: string, siteOrigin: string, currentRel: string) => {
  let out = chunk
  // Remove Vue script/style blocks and ad/invite components (safe because fenced code is already excluded)
  out = out.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
  out = out.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
  out = out.replace(/^[ \t]*<(?:AdInArticle|AdSlot|AdSupport|GroupInvite)\b[^>]*\/?>[ \t]*$/gim, '')
  out = out.replace(/<(?:AdInArticle|AdSlot|AdSupport|GroupInvite)\b[^>]*\/?>/gi, '')
  // Strip pure layout wrapper <div> / </div> tags while preserving inner Markdown content
  out = out.replace(/<\/?div\b[^>]*>/gi, '')
  // Strip VitePress custom heading anchors like `## Title {#custom-id}` from prose headings
  out = out.replace(/^(#{1,6}[ \t]+[^\n]+?)[ \t]+\{#[a-zA-Z0-9_-]+\}[ \t]*$/gm, '$1')
  // Convert HTML <img> tags (including multiline tags) to clean Markdown images with absolute URLs
  out = convertHtmlImgTags(out, siteOrigin, currentRel)
  // Convert all remaining relative / root-relative Markdown & HTML links to absolute URLs
  out = rewriteLinksOutsideInlineCode(out, siteOrigin, currentRel)
  return out
}

/**
 * CommonMark-aware single-pass cleaner:
 * - Tracks fenced code blocks (` or ~ of any length >= 3, including nested ```` blocks)
 * - Tracks VitePress custom containers (::: tip / warning / details / code-group) with stack depth
 * - Never corrupts fenced code blocks inside containers, never breaks ATX headings, never leaves stray :::
 */
const cleanMarkdownBody = (body: string, siteOrigin: string, currentRel: string) => {
  const lines = body.split(/\r?\n/)
  const outLines: string[] = []
  let proseBuf: string[] = []
  let fenceChar = ''
  let fenceLen = 0
  let containerDepth = 0

  const flushProse = () => {
    if (proseBuf.length === 0) return
    const cleaned = cleanProseSegment(proseBuf.join('\n'), siteOrigin, currentRel)
    outLines.push(cleaned)
    proseBuf = []
  }

  for (const line of lines) {
    // 1. Inside a fenced code block: preserve verbatim until matching closing fence
    if (fenceChar) {
      outLines.push(line)
      const closeRe = new RegExp(`^[ \\t]{0,3}${fenceChar}{${fenceLen},}[ \\t]*$`)
      if (closeRe.test(line)) {
        fenceChar = ''
        fenceLen = 0
      }
      continue
    }

    // 2. Check for opening fenced code block (3+ backticks or tildes, per CommonMark)
    const openFence = line.match(/^[ \t]{0,3}(`{3,}|~{3,})(.*)$/)
    if (openFence) {
      const marker = openFence[1]
      const info = openFence[2] || ''
      // Backtick info strings cannot contain backticks (CommonMark spec)
      if (!(marker[0] === '`' && info.includes('`'))) {
        flushProse()
        fenceChar = marker[0]
        fenceLen = marker.length
        outLines.push(line)
        continue
      }
    }

    // 3. Outside code blocks: handle VitePress custom container open/close cleanly without breaking nested code or headings
    const openContainer = line.match(
      /^[ \t]*:::\s*(tip|info|warning|danger|caution|note|details|code-group|raw)(?:\s+(.*))?$/i,
    )
    if (openContainer) {
      containerDepth++
      const kind = openContainer[1].toLowerCase()
      const customTitle = (openContainer[2] || '').trim()
      if (kind !== 'code-group' && kind !== 'raw') {
        const label = kind.toUpperCase()
        proseBuf.push('', customTitle ? `> **${label}: ${customTitle}**` : `> **${label}**`, '')
      }
      continue
    }

    if (/^[ \t]*:::[ \t]*$/.test(line)) {
      if (containerDepth > 0) containerDepth--
      proseBuf.push('')
      continue
    }

    proseBuf.push(line)
  }

  flushProse()
  return outLines.join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

const collectMarkdownFiles = (dir: string, root: string, acc: string[] = []) => {
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    const rel = path.relative(root, full).split(path.sep).join('/')
    if (entry.isDirectory()) {
      if (rel === '.vitepress' || rel === 'public' || rel === 'data') continue
      collectMarkdownFiles(full, root, acc)
      continue
    }
    if (entry.isFile() && entry.name.endsWith('.md')) acc.push(rel)
  }
  return acc
}

const parseSemver = (v: string): [number, number, number] | null => {
  const m = v.trim().match(/^v?(\d+)\.(\d+)(?:\.(\d+))?$/)
  if (!m) return null
  return [Number(m[1]), Number(m[2]), Number(m[3] || 0)]
}

const cmpSemverDesc = (a: string, b: string) => {
  const pa = parseSemver(a)
  const pb = parseSemver(b)
  if (!pa && !pb) return b.localeCompare(a)
  if (!pa) return 1
  if (!pb) return -1
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pb[i] - pa[i]
  }
  return 0
}

const detectLatestVersion = (pages: PageMeta[]) => {
  const versions = pages
    .filter(p => !p.isEn && p.section === 'changelog')
    .map(p => p.latestPatch || path.basename(p.rel, '.md'))
    .filter(v => parseSemver(v) !== null)
    .sort(cmpSemverDesc)
  return versions[0] || 'v2.6'
}

const sortPagesInSection = (pages: PageMeta[]) =>
  [...pages].sort((a, b) => {
    const aIdx = a.rel.endsWith('/index.md')
    const bIdx = b.rel.endsWith('/index.md')
    if (aIdx && !bIdx) return -1
    if (!aIdx && bIdx) return 1
    return a.rel.localeCompare(b.rel, 'en', { numeric: true })
  })

const formatIndexLine = (p: PageMeta, siteOrigin: string) => {
  const url = `${siteOrigin}/${p.rel}`
  const desc = p.description.replace(/\s+/g, ' ').trim()
  return desc ? `- [${p.title}](${url}): ${desc}` : `- [${p.title}](${url})`
}

const buildLlmsIndex = (
  pages: PageMeta[],
  isEn: boolean,
  latestVersion: string,
  siteOrigin: string,
  bundleSizes: Record<string, number>,
) => {
  const langPages = pages.filter(p => p.isEn === isEn && !p.isNoindex)
  const lines: string[] = []
  const prefix = isEn ? '/en' : ''
  const fmtKb = (key: string) => `${Math.max(1, Math.round((bundleSizes[key] || 0) / 1024))} KB`

  if (isEn) {
    lines.push(
      '# OpenCode Tutorial (LearnOpenCode)',
      '',
      `> Complete open-source practical tutorial for OpenCode (verified against upstream \`${latestVersion}\` source code). Covers installation, native Rust Desktop & Built-in Browser, multimodal workflows, /goal, /automation, Skills, MCP, SDK v2, Plugins, and Remote API. Every page on this site has a clean Markdown mirror at the same path with a \`.md\` suffix.`,
      '',
      '## Entry Points & Topic Bundles (Recommended for Agents)',
      '',
      `- [English Tutorial Home](${siteOrigin}/en/index.md): Site overview and learning roadmap`,
      ...BUNDLE_SPECS.map(
        b => `- [${b.enTitle}](${siteOrigin}${prefix}/llms-${b.key}.txt) (${fmtKb(b.key)}): ${b.enDesc}`,
      ),
      `- [Complete Curriculum Archive (llms-full.txt)](${siteOrigin}/en/llms-full.txt) (${fmtKb('full')}): Full concatenated Markdown of all English core lessons (use topic bundles above if context-limited)`,
      `- [Chinese LLMs Index (llms.txt)](${siteOrigin}/llms.txt): Full Chinese edition index and v2.x changelogs`,
      `- [XML Sitemap](${siteOrigin}/sitemap.xml): Canonical HTML URLs for search engines`,
    )
  } else {
    lines.push(
      '# OpenCode 中文教程 (LearnOpenCode)',
      '',
      `> 开源免费的 OpenCode 实战教程（已对照上游 \`${latestVersion}\` 源码核验）。涵盖零基础安装、多模型接入、原生 Rust 桌面端与内置浏览器、多模态生图、/goal、/automation、Skills、MCP、SDK v2、插件与远程 API。本站每一篇教程均在同路径下提供纯净 Markdown 镜像（路径末尾加 \`.md\` 即可直接读取，节省 85%+ 上下文 token）。`,
      '',
      '## 快速入口与按需专题包（推荐 Agent 优先读取）',
      '',
      `- [中文教程首页](${siteOrigin}/index.md): 课程总览与学习路线`,
      ...BUNDLE_SPECS.map(
        b => `- [${b.zhTitle}](${siteOrigin}${prefix}/llms-${b.key}.txt) (${fmtKb(b.key)}): ${b.zhDesc}`,
      ),
      `- [全量核心课程归档 (llms-full.txt)](${siteOrigin}/llms-full.txt) (${fmtKb('full')}): 全站完整合集（体积较大，上下文受限时请优先读上方专题包或单篇 .md）`,
      `- [English LLMs Index (en/llms.txt)](${siteOrigin}/en/llms.txt): 完整英文版教程索引`,
      `- [XML 站点地图 (sitemap.xml)](${siteOrigin}/sitemap.xml): 全部规范 HTML 页面列表`,
    )
  }

  for (const stage of STAGE_ORDER) {
    const list = sortPagesInSection(langPages.filter(p => p.section === stage))
    if (list.length === 0) continue
    const heading = isEn ? STAGE_HEADINGS[stage].en : STAGE_HEADINGS[stage].zh
    lines.push('', `## ${heading}`, '')
    for (const p of list) lines.push(formatIndexLine(p, siteOrigin))
  }

  // Optional section per llmstxt.org convention: language-matched changelogs, community, privacy
  const v2Changelogs = isEn
    ? []
    : pages
        .filter(p => !p.isEn && p.section === 'changelog' && /^v2\./.test(path.basename(p.rel, '.md')))
        .sort((a, b) => cmpSemverDesc(path.basename(a.rel, '.md'), path.basename(b.rel, '.md')))
  const changelogIndex = pages.find(p => p.rel === (isEn ? 'en/changelog/index.md' : 'changelog/index.md'))
  const communityPage = langPages.find(p => p.rel.endsWith('community.md'))
  const privacyPage = langPages.find(p => p.rel.endsWith('privacy.md'))

  lines.push('', '## Optional', '')
  if (changelogIndex) lines.push(formatIndexLine(changelogIndex, siteOrigin))
  for (const c of v2Changelogs) lines.push(formatIndexLine(c, siteOrigin))
  if (communityPage) lines.push(formatIndexLine(communityPage, siteOrigin))
  if (privacyPage) lines.push(formatIndexLine(privacyPage, siteOrigin))

  return `${lines.join('\n')}\n`
}

const formatBundlePages = (headerLines: string[], selected: PageMeta[], siteOrigin: string) => {
  const chunks = [headerLines.join('\n')]
  for (const p of selected) {
    chunks.push(
      [
        '---',
        `Source-HTML: ${siteOrigin}${p.cleanPath}`,
        `Source-Markdown: ${siteOrigin}/${p.rel}`,
        `Title: ${p.title}`,
        '---',
        '',
        p.cleanMarkdown,
      ].join('\n'),
    )
  }
  return `${chunks.join('\n\n')}\n`
}

const buildTopicBundle = (
  pages: PageMeta[],
  isEn: boolean,
  spec: (typeof BUNDLE_SPECS)[number],
  latestVersion: string,
  siteOrigin: string,
) => {
  const header = isEn
    ? [
        `# OpenCode Tutorial — ${spec.enTitle} (OpenCode ${latestVersion})`,
        '',
        `> ${spec.enDesc}`,
        `> Source index: ${siteOrigin}/en/llms.txt`,
      ]
    : [
        `# OpenCode 中文实战课 — ${spec.zhTitle}（OpenCode ${latestVersion}）`,
        '',
        `> ${spec.zhDesc}`,
        `> 索引入口：${siteOrigin}/llms.txt`,
      ]

  const selected: PageMeta[] = []
  for (const stage of spec.stages) {
    selected.push(
      ...sortPagesInSection(
        pages.filter(p => p.isEn === isEn && !p.isNoindex && p.section === stage && spec.filter(p)),
      ),
    )
  }
  if (!isEn && spec.key === 'reference') {
    const latestV2 = pages
      .filter(p => !p.isEn && p.section === 'changelog' && /^v2\./.test(path.basename(p.rel, '.md')))
      .sort((a, b) => cmpSemverDesc(path.basename(a.rel, '.md'), path.basename(b.rel, '.md')))[0]
    if (latestV2) selected.push(latestV2)
  }
  return formatBundlePages(header, selected, siteOrigin)
}

const buildLlmsFull = (pages: PageMeta[], isEn: boolean, latestVersion: string, siteOrigin: string) => {
  const header = isEn
    ? [
        `# OpenCode Tutorial — Full English Curriculum (OpenCode ${latestVersion})`,
        '',
        `> Source index: ${siteOrigin}/en/llms.txt`,
        `> Individual Markdown pages are available at ${siteOrigin}/en/<section>/<slug>.md`,
      ]
    : [
        `# OpenCode 中文实战课 — 全量核心课程纯 Markdown 合集（OpenCode ${latestVersion}）`,
        '',
        `> 索引入口：${siteOrigin}/llms.txt`,
        `> 单篇纯净 Markdown 均可通过 ${siteOrigin}/<阶段>/<页面>.md 直接获取`,
      ]

  const selected: PageMeta[] = []
  for (const stage of STAGE_ORDER) {
    selected.push(...sortPagesInSection(pages.filter(p => p.isEn === isEn && !p.isNoindex && p.section === stage)))
  }
  if (!isEn) {
    const latestV2 = pages
      .filter(p => !p.isEn && p.section === 'changelog' && /^v2\./.test(path.basename(p.rel, '.md')))
      .sort((a, b) => cmpSemverDesc(path.basename(a.rel, '.md'), path.basename(b.rel, '.md')))[0]
    if (latestV2) selected.push(latestV2)
  }

  return formatBundlePages(header, selected, siteOrigin)
}

export const generateAgentAssets = ({ docsRoot, outDir, siteOrigin }: AgentAssetsOptions) => {
  const relFiles = collectMarkdownFiles(docsRoot, docsRoot)
  const stats = readSiteStats(docsRoot)
  const pages: PageMeta[] = []

  for (const rel of relFiles) {
    const raw = fs.readFileSync(path.join(docsRoot, rel), 'utf-8')
    const { fm, body } = splitFrontmatter(raw)
    const isEn = rel.startsWith('en/')
    const isNoindex = isNoindexFrontmatter(fm)
    const relWithoutLocale = isEn ? rel.slice(3) : rel
    const parts = relWithoutLocale.split('/')
    const section = parts.length > 1 ? parts[0] : 'root'
    const cleanPath = toCleanPath(rel)
    const layout = getScalar(fm, 'layout')
    const isHome = layout === 'home' || rel === 'index.md' || rel === 'en/index.md'
    const firstH1 = body.match(/^#\s+(.+)$/m)?.[1]?.trim() || ''
    const title = (getScalar(fm, 'title') || firstH1 || path.basename(rel, '.md'))
      .replace(/\s*\|\s*OpenCode\s*(?:教程|Tutorial)\s*$/i, '')
      .trim()
    const description = getScalar(fm, 'description')
    const stage = getScalar(fm, 'stage')
    const lesson = getScalar(fm, 'lesson')
    const latestPatch = getScalar(fm, 'latest_patch')

    const cleanBody = isHome
      ? extractHomeMarkdown(fm, body, siteOrigin, rel, stats)
      : cleanMarkdownBody(body, siteOrigin, rel)
    const cleanMarkdown = cleanBody.startsWith('# ') ? cleanBody : `# ${title}\n\n${cleanBody}`.trim()

    pages.push({
      rel,
      cleanPath,
      isEn,
      isNoindex,
      section,
      title,
      description,
      stage,
      lesson,
      latestPatch,
      isHome,
      cleanMarkdown,
    })

    // Write per-page clean Markdown mirror into dist/
    const fmLines = [
      '---',
      `title: ${yamlQuote(title)}`,
      ...(description ? [`description: ${yamlQuote(description)}`] : []),
      `url: ${yamlQuote(`${siteOrigin}${cleanPath}`)}`,
      `markdown_url: ${yamlQuote(`${siteOrigin}/${rel}`)}`,
      `lang: ${yamlQuote(isEn ? 'en-US' : 'zh-CN')}`,
      ...(stage ? [`stage: ${yamlQuote(stage)}`] : []),
      ...(lesson ? [`lesson: ${yamlQuote(lesson)}`] : []),
      '---',
    ]
    const mdOut = `${fmLines.join('\n')}\n\n${cleanMarkdown}\n`
    const target = path.join(outDir, rel)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, mdOut, 'utf-8')
  }

  const latestVersion = detectLatestVersion(pages)
  fs.mkdirSync(path.join(outDir, 'en'), { recursive: true })

  const zhBundleSizes: Record<string, number> = {}
  const enBundleSizes: Record<string, number> = {}
  for (const spec of BUNDLE_SPECS) {
    const zhContent = buildTopicBundle(pages, false, spec, latestVersion, siteOrigin)
    const enContent = buildTopicBundle(pages, true, spec, latestVersion, siteOrigin)
    fs.writeFileSync(path.join(outDir, `llms-${spec.key}.txt`), zhContent, 'utf-8')
    fs.writeFileSync(path.join(outDir, 'en', `llms-${spec.key}.txt`), enContent, 'utf-8')
    zhBundleSizes[spec.key] = Buffer.byteLength(zhContent, 'utf-8')
    enBundleSizes[spec.key] = Buffer.byteLength(enContent, 'utf-8')
  }

  const zhFull = buildLlmsFull(pages, false, latestVersion, siteOrigin)
  const enFull = buildLlmsFull(pages, true, latestVersion, siteOrigin)
  zhBundleSizes.full = Buffer.byteLength(zhFull, 'utf-8')
  enBundleSizes.full = Buffer.byteLength(enFull, 'utf-8')
  fs.writeFileSync(path.join(outDir, 'llms-full.txt'), zhFull, 'utf-8')
  fs.writeFileSync(path.join(outDir, 'en', 'llms-full.txt'), enFull, 'utf-8')

  const zhIndex = buildLlmsIndex(pages, false, latestVersion, siteOrigin, zhBundleSizes)
  const enIndex = buildLlmsIndex(pages, true, latestVersion, siteOrigin, enBundleSizes)
  fs.writeFileSync(path.join(outDir, 'llms.txt'), zhIndex, 'utf-8')
  fs.writeFileSync(path.join(outDir, 'en', 'llms.txt'), enIndex, 'utf-8')

  console.log(
    `✓ Agent/GEO assets generated: ${pages.length} clean .md mirrors + llms.txt + 4 topic bundles (ZH+EN) + llms-full.txt (latest: ${latestVersion})`,
  )
}

const stripMarkdownInline = (s: string) =>
  s
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\\\|/g, '|')
    .replace(/\s+/g, ' ')
    .trim()

const ensureQuestionMark = (q: string, isEn: boolean) => {
  const cleaned = q
    .replace(/^[🔴🟡🟢⚠️💡❓🚀✅❌💥🚑\s]+/, '')
    .replace(/^(?:Q\d+[:：.\s]+|\d+[.)、]\s*)/i, '')
    .replace(/[.。!！]+$/, '')
    .trim()
  if (!cleaned) return ''
  if (/[?？]$/.test(cleaned)) return cleaned
  return isEn ? `How to fix: ${cleaned}?` : `${cleaned} 怎么解决？`
}

const splitTableRow = (line: string) => {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  return trimmed.split(/(?<!\\)\|/).map(c => stripMarkdownInline(c))
}

const isTableSeparator = (line: string) => /^\|?(?:\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?$/.test(line.trim())

/**
 * Extract real, visibly-rendered FAQ items from troubleshooting / FAQ sections of a Markdown lesson
 * and build a Google-compliant FAQPage JSON-LD object (returns null if fewer than 2 valid Q&As).
 */
export const buildFaqJsonLd = (mdFilePath: string, isEn: boolean) => {
  if (!fs.existsSync(mdFilePath)) return null
  const raw = fs.readFileSync(mdFilePath, 'utf-8')
  const { body } = splitFrontmatter(raw)

  const faqHeadingRe = /^##\s+.*(?:常见问题|踩坑提醒|常见坑|故障排查|排障|FAQ|Common Pitfalls|Troubleshooting|Gotchas).*$/gim
  const items: Array<{ q: string; a: string }> = []
  const seen = new Set<string>()

  const pushItem = (q: string, a: string) => {
    const qClean = q.trim()
    const aClean = a.trim().slice(0, 500)
    const minAnswerLen = isEn ? 45 : 24
    if (qClean.length < 6 || qClean.length > 220 || aClean.length < minAnswerLen) return
    const key = qClean.toLowerCase()
    if (seen.has(key)) return
    seen.add(key)
    items.push({ q: qClean, a: aClean })
  }

  let match: RegExpExecArray | null
  while ((match = faqHeadingRe.exec(body)) !== null) {
    const start = match.index + match[0].length
    const rest = body.slice(start)
    const nextH2 = rest.search(/^##\s+/m)
    const section = nextH2 >= 0 ? rest.slice(0, nextH2) : rest

    // 1. Parse visible troubleshooting/FAQ tables (2-column or 3-column)
    const lines = section.split(/\r?\n/)
    for (let i = 0; i < lines.length - 1; i++) {
      if (!lines[i].includes('|') || !isTableSeparator(lines[i + 1])) continue
      const headerCols = splitTableRow(lines[i])
      if (headerCols.length < 2) continue
      let j = i + 2
      while (j < lines.length && lines[j].trim().startsWith('|')) {
        const cols = splitTableRow(lines[j])
        if (cols.length >= 3 && cols[0] && cols[1] && cols[2]) {
          const q = ensureQuestionMark(cols[0], isEn)
          const a = isEn ? `Cause: ${cols[1]}. Solution: ${cols[2]}` : `原因：${cols[1]}。解决：${cols[2]}`
          pushItem(q, a)
        } else if (cols.length === 2 && cols[0] && cols[1]) {
          const q = ensureQuestionMark(cols[0], isEn)
          pushItem(q, cols[1])
        }
        j++
      }
      i = j - 1
    }

    // 2. Parse visible H3 Q&A subheadings inside the FAQ/troubleshooting section
    const h3Parts = section.split(/^###\s+/m).slice(1)
    for (const part of h3Parts) {
      const nl = part.indexOf('\n')
      if (nl < 0) continue
      const heading = stripMarkdownInline(part.slice(0, nl))
      const content = part
        .slice(nl + 1)
        .replace(/```[\s\S]*?```/g, '')
        .replace(/^:::.*$/gm, '')
      const paragraphs = content
        .split(/\n\s*\n/)
        .map(p => stripMarkdownInline(p.replace(/^[-*]\s+/gm, '')))
        .filter(p => p.length >= 12 && !p.startsWith('|'))
      if (heading && paragraphs.length > 0) {
        const q = /[?？]$/.test(heading) ? heading : ensureQuestionMark(heading, isEn)
        pushItem(q, paragraphs.slice(0, 2).join(' '))
      }
    }
  }

  if (items.length < 2) return null

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.slice(0, 6).map(item => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  }
}
