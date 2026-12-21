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

// 在 <head> 内启动官方异步脚本，不依赖 Vue 完成挂载。非正文只注册入口，
// 从首页通过 SPA 进入正文时也能使用，并且不会让本地预览或第三方镜像加载广告。
export const adBootstrap = `
(function () {
  if (window.__learnAdScript || !${JSON.stringify(adHosts)}.includes(location.hostname) || navigator.webdriver) return
  var loading, failedPath, attempts = 0
  window.__learnAdScript = function () {
    var path = location.pathname
    if (!${article}.test(path) || ${excludedNoindex}.test(path) || window.innerWidth <= 0 || window.innerHeight <= 0) return Promise.resolve(false)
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
})()
`
export const adHead = adBootstrap + ';if (window.__learnAdScript) window.__learnAdScript()'
