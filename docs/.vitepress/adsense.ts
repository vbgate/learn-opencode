// 构建时和站内跳转共用同一份投放范围。只覆盖课程正文和附录。
export const adHosts = ['learnopencode.com', 'www.learnopencode.com']
export const adClient = 'ca-pub-1238777311285568'
const article = /^\/(?:en\/)?(?:1-start|2-daily|3-workflow|4-scenarios|5-advanced|appendix)\/(?!index(?:\.html)?$)[\w-]+(?:\.html)?$/
// 英文版中文独占占位页（已标记 noindex）：客户端与构建时共用同一排除清单
const excludedNoindex = /^\/en\/4-scenarios\/writer-(?:wechat|xiaohongshu|webnovel)(?:\.html)?$/
export function isAdEligiblePath(path: string, head?: unknown) {
  if (!article.test(path) || excludedNoindex.test(path)) return false
  // 英文版的部分课程只有导读链接，frontmatter 已标为 noindex。
  return !Array.isArray(head) || !head.some(tag =>
    tag[0] === 'meta' && tag[1]?.name === 'robots' && /\bnoindex\b/i.test(tag[1].content)
  )
}

// 仅在检测到真实可见的人类交互后才按需下载官方异步脚本，阻断 0% 互动无头/代理流量
// 在 <head> 阶段空刷 Auto Ads 请求；从首页/目录经 SPA 进入正文时可复用已验证的交互状态。
export const adBootstrap = `
(function () {
  if (window.__learnAdScript || !${JSON.stringify(adHosts)}.includes(location.hostname) || navigator.webdriver) return
  var loading, failedPath, attempts = 0, engaged = false, waiters = []
  var events = ['pointerdown', 'touchstart', 'wheel', 'keydown']
  var opts = { passive: true, capture: true }
  function isEligible(path) {
    return ${article}.test(path) && !${excludedNoindex}.test(path) &&
      window.innerWidth > 0 && window.innerHeight > 0
  }
  function loadNow() {
    var path = location.pathname
    if (!isEligible(path) || document.visibilityState !== 'visible') return Promise.resolve(false)
    if (loading) return loading
    // 不在原页面重试。只允许下一篇文章的首次加载恢复一次。
    if (failedPath === path || attempts >= 2) return Promise.resolve(false)
    attempts++
    loading = new Promise(function (resolve) {
      var script = document.createElement('script')
      script.async = true
      script.crossOrigin = 'anonymous'
      script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adClient}'
      function finish(ok) {
        if (!ok) {
          failedPath = path
          loading = null
          script.remove()
        }
        resolve(ok)
        try {
          if (window.gtag) window.gtag('event', ok ? 'ad_script_loaded' : 'ad_script_error', {
            page_location: location.origin + path
          })
        } catch {}
      }
      script.onload = function () { finish(true) }
      script.onerror = function () { finish(false) }
      document.head.appendChild(script)
    })
    return loading
  }
  function detach() {
    for (var i = 0; i < events.length; i++) window.removeEventListener(events[i], onInput, opts)
    window.removeEventListener('scroll', onScroll, opts)
  }
  function engage() {
    if (engaged) return
    engaged = true
    detach()
    var list = waiters.splice(0)
    if (list.length) {
      for (var i = 0; i < list.length; i++) list[i]()
    } else if (isEligible(location.pathname) && document.visibilityState === 'visible') {
      loadNow()
    }
  }
  function onInput(e) {
    if (engaged || document.visibilityState !== 'visible' || !e || e.isTrusted !== true) return
    engage()
  }
  function onScroll() {
    if (engaged || document.visibilityState !== 'visible') return
    var y = window.scrollY || (document.documentElement && document.documentElement.scrollTop) || 0
    if (y >= 120) engage()
  }
  for (var i = 0; i < events.length; i++) window.addEventListener(events[i], onInput, opts)
  window.addEventListener('scroll', onScroll, opts)
  window.__learnAdScript = function () {
    var path = location.pathname
    if (!isEligible(path)) return Promise.resolve(false)
    if (loading) return loading
    if (engaged) {
      if (document.visibilityState === 'visible') return loadNow()
      return new Promise(function (resolve) {
        function onVisible() {
          if (document.visibilityState !== 'visible') return
          document.removeEventListener('visibilitychange', onVisible)
          resolve(loadNow())
        }
        document.addEventListener('visibilitychange', onVisible)
      })
    }
    return new Promise(function (resolve) {
      waiters.push(function () { resolve(loadNow()) })
    })
  }
})()
`
// 兼容导出名：正文页与非正文页统一注册互动门禁，不在初始 <head> 阶段无条件预拉脚本。
export const adHead = adBootstrap
