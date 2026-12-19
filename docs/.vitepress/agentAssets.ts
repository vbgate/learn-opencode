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
  section: string
  title: string
  description: string
  stage: string
  lesson: string
  latestPatch: string
  isHome: boolean
  cleanMarkdown: string
}

const STAGE_ORDER = ['1-start', '2-daily', '3-workflow', '4-scenarios', '5-advanced', 'appendix'] as const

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

const extractHomeMarkdown = (fm: string, body: string, siteOrigin: string) => {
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

  const extra = cleanMarkdownBody(body, siteOrigin).trim()
  if (extra) lines.push('', extra)
  return lines.join('\n').trim()
}

const cleanProseChunk = (chunk: string, siteOrigin: string) => {
  let out = chunk
  // Remove Vue script/style blocks and ad components
  out = out.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
  out = out.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
  out = out.replace(/^[ \t]*<(?:AdInArticle|AdSlot)\b[^>]*\/?>[ \t]*$/gim, '')
  out = out.replace(/<(?:AdInArticle|AdSlot)\b[^>]*\/?>/gi, '')
  // Convert HTML <img> tags to clean Markdown images with absolute URLs
  out = out.replace(/<img\b([^>]*?)\/?>/gi, (_full, attrs: string) => {
    const zoom = attrs.match(/\bdata-zoom-src=["']([^"']+)["']/i)?.[1]
    const src = attrs.match(/\b(?<!data-zoom-)src=["']([^"']+)["']/i)?.[1]
    const alt = attrs.match(/\balt=["']([^"']*)["']/i)?.[1] || ''
    const url = zoom || src || ''
    if (!url) return ''
    const abs = url.startsWith('/') ? `${siteOrigin}${url}` : url
    return `![${alt}](${abs})`
  })
  return out
}

const cleanMarkdownBody = (body: string, siteOrigin: string) => {
  // Preserve fenced code blocks untouched while cleaning prose segments
  const parts = body.split(/(```[\s\S]*?```)/g)
  const cleaned = parts.map((part, idx) => (idx % 2 === 1 ? part : cleanProseChunk(part, siteOrigin))).join('')
  return cleaned.replace(/\n{3,}/g, '\n\n').trim()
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

const buildLlmsIndex = (pages: PageMeta[], isEn: boolean, latestVersion: string, siteOrigin: string) => {
  const langPages = pages.filter(p => p.isEn === isEn)
  const lines: string[] = []

  if (isEn) {
    lines.push(
      '# OpenCode Tutorial (LearnOpenCode)',
      '',
      `> Complete open-source practical tutorial for OpenCode (verified against upstream \`${latestVersion}\` source code). Covers installation, native Rust Desktop & Built-in Browser, multimodal workflows, /goal, /automation, Skills, MCP, SDK v2, Plugins, and Remote API. Every page on this site has a clean Markdown mirror at the same path with a \`.md\` suffix.`,
      '',
      '## Entry Points',
      '',
      `- [English Tutorial Home](${siteOrigin}/en/index.md): Site overview and learning roadmap`,
      `- [Full English Curriculum Bundle (llms-full.txt)](${siteOrigin}/en/llms-full.txt): Concatenated clean Markdown of all English core lessons (Stages 1-5 + Appendix)`,
      `- [Chinese LLMs Index (llms.txt)](${siteOrigin}/llms.txt): Full Chinese edition index and v2.x changelogs`,
      `- [XML Sitemap](${siteOrigin}/sitemap.xml): Canonical HTML URLs for search engines`,
    )
  } else {
    lines.push(
      '# OpenCode 中文教程 (LearnOpenCode)',
      '',
      `> 开源免费的 OpenCode 实战教程（已对照上游 \`${latestVersion}\` 源码核验）。涵盖零基础安装、多模型接入、原生 Rust 桌面端与内置浏览器、多模态生图、/goal、/automation、Skills、MCP、SDK v2、插件与远程 API。本站每一篇教程均在同路径下提供纯净 Markdown 镜像（路径末尾加 \`.md\` 即可直接读取，节省 85%+ 上下文 token）。`,
      '',
      '## 快速入口',
      '',
      `- [中文教程首页](${siteOrigin}/index.md): 课程总览与学习路线`,
      `- [中文全量核心课程合集 (llms-full.txt)](${siteOrigin}/llms-full.txt): 第一至五阶段 + 附录 + 最新 v2.6 变更日志完整纯 Markdown`,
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

  // Optional section per llmstxt.org convention: changelogs, community, privacy
  const v2Changelogs = pages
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
    selected.push(...sortPagesInSection(pages.filter(p => p.isEn === isEn && p.section === stage)))
  }
  if (!isEn) {
    const latestV2 = pages
      .filter(p => !p.isEn && p.section === 'changelog' && /^v2\./.test(path.basename(p.rel, '.md')))
      .sort((a, b) => cmpSemverDesc(path.basename(a.rel, '.md'), path.basename(b.rel, '.md')))[0]
    if (latestV2) selected.push(latestV2)
  }

  const chunks = [header.join('\n')]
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

export const generateAgentAssets = ({ docsRoot, outDir, siteOrigin }: AgentAssetsOptions) => {
  const relFiles = collectMarkdownFiles(docsRoot, docsRoot)
  const pages: PageMeta[] = []

  for (const rel of relFiles) {
    const raw = fs.readFileSync(path.join(docsRoot, rel), 'utf-8')
    const { fm, body } = splitFrontmatter(raw)
    const isEn = rel.startsWith('en/')
    const relWithoutLocale = isEn ? rel.slice(3) : rel
    const parts = relWithoutLocale.split('/')
    const section = parts.length > 1 ? parts[0] : 'root'
    const cleanPath = toCleanPath(rel)
    const layout = getScalar(fm, 'layout')
    const isHome = layout === 'home' || rel === 'index.md' || rel === 'en/index.md'
    const firstH1 = body.match(/^#\s+(.+)$/m)?.[1]?.trim() || ''
    const title = getScalar(fm, 'title') || firstH1 || path.basename(rel, '.md')
    const description = getScalar(fm, 'description')
    const stage = getScalar(fm, 'stage')
    const lesson = getScalar(fm, 'lesson')
    const latestPatch = getScalar(fm, 'latest_patch')

    const cleanBody = isHome ? extractHomeMarkdown(fm, body, siteOrigin) : cleanMarkdownBody(body, siteOrigin)
    const cleanMarkdown = cleanBody.startsWith('# ') ? cleanBody : `# ${title}\n\n${cleanBody}`.trim()

    pages.push({
      rel,
      cleanPath,
      isEn,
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

  const zhIndex = buildLlmsIndex(pages, false, latestVersion, siteOrigin)
  const enIndex = buildLlmsIndex(pages, true, latestVersion, siteOrigin)
  const zhFull = buildLlmsFull(pages, false, latestVersion, siteOrigin)
  const enFull = buildLlmsFull(pages, true, latestVersion, siteOrigin)

  fs.writeFileSync(path.join(outDir, 'llms.txt'), zhIndex, 'utf-8')
  fs.writeFileSync(path.join(outDir, 'llms-full.txt'), zhFull, 'utf-8')
  fs.mkdirSync(path.join(outDir, 'en'), { recursive: true })
  fs.writeFileSync(path.join(outDir, 'en', 'llms.txt'), enIndex, 'utf-8')
  fs.writeFileSync(path.join(outDir, 'en', 'llms-full.txt'), enFull, 'utf-8')

  console.log(
    `✓ Agent/GEO assets generated: ${pages.length} clean .md mirrors + llms.txt / en/llms.txt / llms-full.txt / en/llms-full.txt (latest: ${latestVersion})`,
  )
}
