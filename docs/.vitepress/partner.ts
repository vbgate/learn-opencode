// 构建时标注推广链接，浏览器仅上报厂商标识。匹配主机、路径和非空邀请码。
export function getPartner(href: string) {
  if (!href.startsWith('https://')) return
  let url: URL
  try {
    url = new URL(href)
  } catch {
    return
  }
  if (
    ['www.bigmodel.cn', 'bigmodel.cn'].includes(url.host) &&
    ['/glm-coding', '/glm-coding/'].includes(url.pathname) &&
    url.searchParams.get('ic')?.trim()
  ) return 'zhipu'
  if (
    url.host === 'platform.minimaxi.com' &&
    ['/subscribe/token-plan', '/subscribe/token-plan/'].includes(url.pathname) &&
    url.searchParams.get('code')?.trim()
  ) return 'minimax'
}
