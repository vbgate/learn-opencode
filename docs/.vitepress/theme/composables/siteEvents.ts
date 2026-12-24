import { getPartner } from '../../partner'

export type AdPlacement = 'article' | 'footer'
type AdEvent = 'ad_slot_near' | 'ad_slot_wait_width' | 'ad_slot_queued' | 'ad_slot_error' |
  'ad_slot_filled' | 'ad_slot_unfilled'

type SiteEvents = Record<AdEvent, { placement: AdPlacement }> & {
  partner_click: { partner: 'zhipu' | 'minimax' }
  next_lesson: { destination: string }
  community_open: { channel: 'community' | 'vip' | 'enterprise' }
  group_invite_save: { group_number: number }
}

export function trackSiteEvent<K extends keyof SiteEvents>(name: K, fields: SiteEvents[K]) {
  if (typeof window === 'undefined' || navigator.webdriver) return
  if (!['learnopencode.com', 'www.learnopencode.com'].includes(location.hostname)) return
  const analytics = window as Window & { gtag?: (...args: unknown[]) => void }
  try {
    analytics.gtag?.('event', name, { ...fields, page_location: location.origin + location.pathname })
  } catch {
    // 统计脚本被拦截时不影响导航或广告调度。
  }
}

function handleLink(event: MouseEvent) {
  if (!event.isTrusted || event.button !== (event.type === 'auxclick' ? 1 : 0)) return
  const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href]')
  if (!link) return
  const partner = getPartner(link.href)
  if (partner) return trackSiteEvent('partner_click', { partner })
  if (link.origin !== location.origin) return
  if (link.pathname === '/community' || link.pathname === '/en/community') {
    const channel = link.hash === '#enterprise' ? 'enterprise' : link.hash === '#vip' ? 'vip' : 'community'
    if (link.pathname === location.pathname && channel === 'community') return
    return trackSiteEvent('community_open', { channel })
  }
  if (link.matches('.pager-link.next')) trackSiteEvent('next_lesson', { destination: link.pathname })
}

// 捕获阶段读取原页面地址，避免 SPA 切页后把来源记成目标页。
export function listenForLinks() {
  if (typeof document === 'undefined') return
  document.addEventListener('click', handleLink, true)
  document.addEventListener('auxclick', handleLink, true)
  return () => {
    document.removeEventListener('click', handleLink, true)
    document.removeEventListener('auxclick', handleLink, true)
  }
}
