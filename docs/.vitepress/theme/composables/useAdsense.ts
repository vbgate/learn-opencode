const ALLOWED_HOSTS = new Set(['learnopencode.com', 'www.learnopencode.com'])
const ADSENSE_CLIENT = 'ca-pub-1238777311285568'
const ADSENSE_SCRIPT_SRC = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`

const HUMAN_DWELL_FALLBACK_MS = 3500
const INTERACTION_EVENTS = ['scroll', 'wheel', 'pointerdown', 'touchstart', 'keydown'] as const
const PUSH_COOLDOWN_MS = 800
const OBSERVER_ROOT_MARGIN = '250px 0px'

const EXCLUDED_EXACT_PATHS = new Set([
  '/',
  '/en',
  '/en/',
  '/privacy',
  '/en/privacy',
  '/community',
  '/en/community',
])

const pushedElements = new WeakSet<HTMLElement>()
const pendingQueue: HTMLElement[] = []

let engagementPromise: Promise<boolean> | null = null
let scriptPromise: Promise<boolean> | null = null
let cooldownTimer: ReturnType<typeof setTimeout> | null = null
let lastPushAt = 0

export const isAdHostAllowed = () => {
  if (typeof window === 'undefined') return false
  return ALLOWED_HOSTS.has(window.location.hostname)
}

export const isAdEligiblePath = (rawPath: string) => {
  const normalized = `/${rawPath.replace(/^\/+/, '')}`.replace(/index\.html$/, '').replace(/\.html$/, '')
  if (EXCLUDED_EXACT_PATHS.has(normalized)) return false
  // 排除所有目录索引页（如 /1-start/、/en/5-advanced/）
  if (normalized.endsWith('/')) return false
  // 排除海量极短更新日志页，避免稀释广告位质量和页面价值
  if (/^\/(en\/)?changelog(\/|$)/.test(normalized)) return false
  return true
}

const isLikelyAutomatedBrowser = () => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return true
  if (navigator.webdriver) return true
  if (window.innerWidth <= 0 || window.innerHeight <= 0) return true
  return false
}

const isElementInitialized = (element: HTMLElement) => {
  if (pushedElements.has(element)) return true
  return Boolean(
    element.getAttribute('data-adsbygoogle-status') ||
      element.getAttribute('data-ad-status'),
  )
}

/**
 * 真实用户门控：
 * - 拦截 0.2s~0.4s 即走的无头爬虫，使其无法加载 adsbygoogle.js 或发起任何广告请求
 * - 真实读者一旦发生滚动/点击/按键交互，或页面保持可见满 3.5 秒即正常放行
 */
const waitForHumanEngagement = (): Promise<boolean> => {
  if (engagementPromise) return engagementPromise
  if (!isAdHostAllowed() || isLikelyAutomatedBrowser()) {
    return Promise.resolve(false)
  }

  engagementPromise = new Promise<boolean>((resolve) => {
    let settled = false
    let visibleTimer: ReturnType<typeof setTimeout> | null = null

    const finish = (ok: boolean) => {
      if (settled) return
      settled = true
      if (visibleTimer) {
        clearTimeout(visibleTimer)
        visibleTimer = null
      }
      for (const evt of INTERACTION_EVENTS) {
        window.removeEventListener(evt, onInteraction)
      }
      document.removeEventListener('visibilitychange', onVisibilityChange)
      resolve(ok)
    }

    const onInteraction = () => {
      if (document.visibilityState !== 'visible') return
      finish(true)
    }

    const scheduleVisibleFallback = () => {
      if (visibleTimer || settled) return
      if (document.visibilityState !== 'visible') return
      visibleTimer = setTimeout(() => finish(true), HUMAN_DWELL_FALLBACK_MS)
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        scheduleVisibleFallback()
        return
      }
      if (visibleTimer) {
        clearTimeout(visibleTimer)
        visibleTimer = null
      }
    }

    for (const evt of INTERACTION_EVENTS) {
      window.addEventListener(evt, onInteraction, { passive: true })
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    scheduleVisibleFallback()
  })

  return engagementPromise
}

/**
 * 仅在主域名且通过真实用户门控后动态加载一次 adsbygoogle.js
 * - 彻底杜绝第三方镜像/内网 Fork 盗跑广告代码
 * - 避免广告脚本阻塞首屏 LCP 与主线程 TBT
 */
const ensureAdsenseScriptLoaded = (): Promise<boolean> => {
  if (scriptPromise) return scriptPromise
  if (!isAdHostAllowed()) return Promise.resolve(false)

  scriptPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]',
    )
    if (existing) {
      resolve(true)
      return
    }

    const script = document.createElement('script')
    script.async = true
    script.crossOrigin = 'anonymous'
    script.src = ADSENSE_SCRIPT_SRC
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.head.appendChild(script)
  })

  return scriptPromise
}

const flushQueue = () => {
  if (pendingQueue.length === 0) return

  const now = Date.now()
  const waitMs = Math.max(0, PUSH_COOLDOWN_MS - (now - lastPushAt))
  if (waitMs > 0) {
    if (!cooldownTimer) {
      cooldownTimer = setTimeout(() => {
        cooldownTimer = null
        flushQueue()
      }, waitMs)
    }
    return
  }

  while (pendingQueue.length > 0) {
    const element = pendingQueue.shift()!
    if (!document.contains(element)) continue
    if (isElementInitialized(element)) continue
    if (element.offsetWidth === 0) continue

    try {
      const globalWindow = window as Window & { adsbygoogle?: unknown[] }
      const queue = globalWindow.adsbygoogle || []
      if (!globalWindow.adsbygoogle) {
        globalWindow.adsbygoogle = queue
      }
      pushedElements.add(element)
      queue.push({})
      lastPushAt = Date.now()
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('AdSense push failed', error)
      }
    }

    // 每次只推 1 个广告位，剩余队列按冷却间隔依次执行，避免并发突发请求
    if (pendingQueue.length > 0 && !cooldownTimer) {
      cooldownTimer = setTimeout(() => {
        cooldownTimer = null
        flushQueue()
      }, PUSH_COOLDOWN_MS)
    }
    return
  }
}

const enqueuePush = (element: HTMLElement) => {
  if (!document.contains(element) || isElementInitialized(element)) return
  if (!pendingQueue.includes(element)) {
    pendingQueue.push(element)
  }
  flushQueue()
}

/**
 * 视口懒加载 + 真实用户门控调度广告位：
 * 仅当广告容器接近可视区域（250px 内）且用户通过交互/停留校验后才加载脚本并触发展示，
 * 显著提升 Active View 可见度并消除未滚动到底部的无效广告请求。
 */
export const observeAndScheduleAd = (element: HTMLElement, onNear?: () => void): (() => void) => {
  if (!isAdHostAllowed() || isLikelyAutomatedBrowser()) {
    return () => {}
  }

  let cancelled = false
  let observer: IntersectionObserver | null = null

  const trigger = async () => {
    if (cancelled || !document.contains(element) || isElementInitialized(element)) return
    const engaged = await waitForHumanEngagement()
    if (!engaged || cancelled || !document.contains(element)) return
    const loaded = await ensureAdsenseScriptLoaded()
    if (!loaded || cancelled || !document.contains(element)) return
    enqueuePush(element)
  }

  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(
      (entries) => {
        if (!observer || !entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        observer = null
        // 只记录首次接近预加载区。未提供 IntersectionObserver 的浏览器无法测量这一事件。
        if (document.contains(element)) onNear?.()
        void trigger()
      },
      { rootMargin: OBSERVER_ROOT_MARGIN, threshold: 0.01 },
    )
    observer.observe(element)
  } else {
    void trigger()
  }

  return () => {
    cancelled = true
    if (observer) {
      observer.disconnect()
      observer = null
    }
    const idx = pendingQueue.indexOf(element)
    if (idx !== -1) {
      pendingQueue.splice(idx, 1)
    }
  }
}
