import { adHosts, isAdEligiblePath } from '../../adsense'
import { trackSiteEvent, type AdPlacement } from './siteEvents'

export { isAdEligiblePath }

declare global {
  interface Window {
    __learnAdScript?: () => Promise<boolean>
    adsbygoogle?: { push: (options: Record<string, never>) => unknown }
  }
}

export const isAdHostAllowed = () => typeof window !== 'undefined' && adHosts.includes(window.location.hostname)

const requested = new WeakSet<HTMLElement>()
const claimed = (element: HTMLElement) =>
  element.getAttribute('data-adsbygoogle-status') !== null || element.getAttribute('data-ad-status') !== null

const initialized = (element: HTMLElement) => requested.has(element) || claimed(element)

// 只观察自己的容器和 AdSense 公开的填充状态，不访问广告内容或监听广告点击。
export function observeAndScheduleAd(element: HTMLElement, placement: AdPlacement) {
  if (!element.parentElement || !isAdHostAllowed() || navigator.webdriver || initialized(element)) {
    return () => {}
  }

  const path = window.location.pathname
  if (!isAdEligiblePath(path)) return () => {}
  const parent = element.parentElement
  const fields = { placement }
  let stopped = false
  let ready = false
  let nearby = false
  let reached = false
  let waiting = false
  let viewport: IntersectionObserver | undefined
  let size: ResizeObserver | undefined
  let status: MutationObserver | undefined

  const active = () => !stopped && document.contains(element) && window.location.pathname === path

  function disconnect() {
    viewport?.disconnect()
    size?.disconnect()
    document.removeEventListener('visibilitychange', update)
    window.removeEventListener('resize', update)
  }

  function stop() {
    stopped = true
    disconnect()
    status?.disconnect()
  }

  function recordFill() {
    if (!active()) return
    const state = element.getAttribute('data-ad-status')
    if (state !== 'filled' && state !== 'unfilled' && state !== 'unfill-optimized') return
    trackSiteEvent(state === 'filled' ? 'ad_slot_filled' : 'ad_slot_unfilled', fields)
    stop()
  }

  function update() {
    if (!active() || !nearby || document.visibilityState !== 'visible' || initialized(element)) return
    if (!reached) {
      reached = true
      trackSiteEvent('ad_slot_near', fields)
    }

    // 文章内嵌广告至少需要 250px。空间不足时继续观察，不能丢弃或反复请求。
    const minWidth = placement === 'article' ? 250 : 1
    if (parent.clientWidth < minWidth || element.offsetWidth < minWidth) {
      if (!waiting) trackSiteEvent('ad_slot_wait_width', fields)
      waiting = true
      if (!size && typeof ResizeObserver !== 'undefined') {
        size = new ResizeObserver(update)
        size.observe(parent)
        size.observe(element)
      }
      return
    }
    if (!ready) return

    disconnect()
    requested.add(element)
    if (typeof MutationObserver !== 'undefined') {
      status = new MutationObserver(recordFill)
      status.observe(element, { attributes: true, attributeFilter: ['data-ad-status'] })
    }
    try {
      // push 按 DOM 顺序匹配未初始化的广告。仅让达到投放条件的位置进入候选。
      element.classList.add('adsbygoogle')
      const queue = window.adsbygoogle ?? (window.adsbygoogle = new Array<Record<string, never>>())
      queue.push({})
      trackSiteEvent('ad_slot_queued', fields)
      recordFill()
    } catch {
      // 同步抛错且 Google 未接手时，避免下个广告位的 push 误选该元素。
      if (!claimed(element)) element.classList.remove('adsbygoogle')
      trackSiteEvent('ad_slot_error', fields)
      stop()
    }
  }

  document.addEventListener('visibilitychange', update)
  window.addEventListener('resize', update)
  if (typeof IntersectionObserver !== 'undefined') {
    const preloadMargin = Math.min(Math.round(window.innerHeight * 0.5), 350)
    viewport = new IntersectionObserver(entries => {
      nearby = entries[entries.length - 1].isIntersecting
      update()
    }, { rootMargin: `${preloadMargin}px 0px` })
    viewport.observe(element)
  } else {
    nearby = true
    update()
  }

  // 等待真实人类互动后再按需下载官方脚本；站内经交互进入正文时立即复用。
  const loading = window.__learnAdScript?.()
  if (!loading) {
    stop()
    return stop
  }
  loading.then(loaded => {
    if (!loaded || !active()) return stop()
    ready = true
    update()
  }, stop)
  return stop
}
