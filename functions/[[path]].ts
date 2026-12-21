interface PagesEnv {
  ASSETS: {
    fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>
  }
}

interface PagesContext {
  request: Request
  env: PagesEnv
}

const SITE_ORIGIN = 'https://learnopencode.com'

// Only skip true static non-HTML extensions; do NOT match version paths like /changelog/v2.6 or /changelog/v1.3.0
const STATIC_NON_HTML_EXT = /\.(?:md|txt|xml|json|js|mjs|cjs|css|png|jpe?g|webp|avif|svg|ico|gif|woff2?|ttf|eot|cast|pdf|map|zip)$/i

/**
 * RFC 9110 Accept negotiation: returns true only when client explicitly requests
 * text/markdown (or text/x-markdown) with quality q > 0 and q >= q(text/html).
 * Normal browsers (text/html, *\/*) and plain curl (*\/*) always stay on HTML.
 */
const prefersMarkdown = (acceptHeader: string | null): boolean => {
  if (!acceptHeader) return false
  let mdQ = 0
  let htmlQ = 0
  for (const rawPart of acceptHeader.split(',')) {
    const part = rawPart.trim()
    if (!part) continue
    const [rawType, ...params] = part.split(';').map(s => s.trim())
    const mediaType = rawType.toLowerCase()
    let q = 1
    for (const p of params) {
      if (p.toLowerCase().startsWith('q=')) {
        const parsed = Number.parseFloat(p.slice(2))
        if (!Number.isNaN(parsed)) q = Math.max(0, Math.min(1, parsed))
      }
    }
    if (mediaType === 'text/markdown' || mediaType === 'text/x-markdown') {
      if (q > mdQ) mdQ = q
    } else if (mediaType === 'text/html') {
      if (q > htmlQ) htmlQ = q
    }
  }
  return mdQ > 0 && mdQ >= htmlQ
}

const SECTION_DIR_PATH = /^\/(?:en\/)?(?:1-start|2-daily|3-workflow|4-scenarios|5-advanced|appendix|changelog)$/

const candidateMarkdownPaths = (pathname: string): string[] => {
  const clean = pathname.endsWith('.html') ? pathname.slice(0, -5) || '/' : pathname
  if (clean === '/') return ['/index.md']
  if (clean === '/en' || clean === '/en/') return ['/en/index.md']
  if (clean.endsWith('/')) return [`${clean}index.md`]
  if (SECTION_DIR_PATH.test(clean)) return [`${clean}/index.md`]
  return [`${clean}.md`, `${clean}/index.md`]
}

const appendVary = (headers: Headers, token: string) => {
  const existing = headers.get('Vary')
  if (!existing) {
    headers.set('Vary', token)
    return
  }
  const items = existing.split(',').map(v => v.trim().toLowerCase())
  if (!items.includes(token.toLowerCase())) {
    headers.set('Vary', `${existing}, ${token}`)
  }
}

const appendLink = (headers: Headers, linkValue: string) => {
  const existing = headers.get('Link')
  if (!existing) {
    headers.set('Link', linkValue)
    return
  }
  if (!existing.includes(linkValue)) {
    headers.set('Link', `${existing}, ${linkValue}`)
  }
}

export const onRequest = async (context: PagesContext): Promise<Response> => {
  const { request, env } = context
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return env.ASSETS.fetch(request)
  }

  const url = new URL(request.url)
  const pathname = url.pathname
  const isEn = pathname === '/en' || pathname.startsWith('/en/')
  const llmsUrl = isEn ? `${SITE_ORIGIN}/en/llms.txt` : `${SITE_ORIGIN}/llms.txt`

  // 1. Content negotiation: serve clean Markdown directly when client prefers text/markdown
  if (!STATIC_NON_HTML_EXT.test(pathname) && prefersMarkdown(request.headers.get('Accept'))) {
    const candidates = candidateMarkdownPaths(pathname)
    for (const mdPath of candidates) {
      const mdUrl = new URL(mdPath, url.origin)
      const mdRes = await env.ASSETS.fetch(new Request(mdUrl.toString(), { method: request.method }))
      if (mdRes.status === 200) {
        const headers = new Headers(mdRes.headers)
        headers.set('Content-Type', 'text/markdown; charset=utf-8')
        // Do NOT emit X-Robots-Tag: noindex on canonical HTML paths negotiated to Markdown
        headers.delete('X-Robots-Tag')
        headers.set('X-Content-Negotiated', 'markdown')
        headers.set('Access-Control-Allow-Origin', '*')
        headers.set('Cache-Control', 'public, max-age=3600')
        appendVary(headers, 'Accept')
        const canonicalPath = pathname.endsWith('.html') ? pathname.slice(0, -5) || '/' : pathname
        appendLink(headers, `<${SITE_ORIGIN}${canonicalPath}>; rel="canonical"`)
        appendLink(headers, `<${llmsUrl}>; rel="describedby"; type="text/plain"`)
        appendLink(headers, `<${SITE_ORIGIN}${mdPath}>; rel="alternate"; type="text/markdown"`)
        return new Response(request.method === 'HEAD' ? null : mdRes.body, {
          status: 200,
          headers,
        })
      }
    }
    // No direct .md match (e.g., redirected /en/changelog/v2.6 or 404): fall through to ASSETS so _redirects still applies
  }

  // 2. Default static asset serving (preserves all Cloudflare Pages _redirects & _headers)
  const assetRes = await env.ASSETS.fetch(request)
  const ct = (assetRes.headers.get('Content-Type') || '').toLowerCase()
  if (assetRes.status === 200 && ct.includes('text/html')) {
    const headers = new Headers(assetRes.headers)
    appendVary(headers, 'Accept')
    appendLink(headers, `<${llmsUrl}>; rel="describedby"; type="text/plain"`)
    const mdGuess = candidateMarkdownPaths(pathname)[0]
    if (mdGuess) {
      appendLink(headers, `<${SITE_ORIGIN}${mdGuess}>; rel="alternate"; type="text/markdown"`)
    }
    return new Response(request.method === 'HEAD' ? null : assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers,
    })
  }

  return assetRes
}
