// https://vitepress.dev/guide/custom-theme
import { defineComponent, h } from 'vue'
import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import './style.css'
import mediumZoom from 'medium-zoom'
import { onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useRoute } from 'vitepress'
import { listenForLinks } from './composables/siteEvents'

// 自定义组件
import PromptCard from './components/PromptCard.vue'
import AsciinemaPlayer from './components/AsciinemaPlayer.vue'
import VideoEmbed from './components/VideoEmbed.vue'
import NotFound from './components/NotFound.vue'
import HeroCarousel from './components/HeroCarousel.vue'
import AdSupport from './components/AdSupport.vue'
import AdSlot from './components/AdSlot.vue'
import AdInArticle from './components/AdInArticle.vue'
import AiChat from './components/AiChat.vue'
import CopyForAi from './components/CopyForAi.vue'

const CustomLayout = defineComponent({
  name: 'CustomLayout',
  setup() {
    const route = useRoute()
    return () =>
      h(DefaultTheme.Layout, null, {
        // https://vitepress.dev/guide/extending-default-theme#layout-slots
        'not-found': () => h(NotFound),
        'home-hero-image': () => h(HeroCarousel),
        'doc-before': () => h(CopyForAi, { key: route.path }),
        // 绑定 route.path 作为 key，确保 SPA 路由切换时重新挂载/清理底部广告位
        'doc-after': () => h(AdSlot, { key: route.path }),
        'layout-bottom': () => h(AiChat),
      })
  },
})

export default {
  extends: DefaultTheme,
  Layout: CustomLayout,
  setup() {
    const route = useRoute()

    // 初始化缩放功能的函数
    const initZoom = () => {
      // 给所有非链接包裹的图片添加缩放功能
      // 只选择主内容区的图片，避免放大 Logo 等图标
      mediumZoom('.main img', {
        background: 'var(--vp-c-bg)'
      })
    }

    let stop: (() => void) | undefined
    onMounted(() => {
      stop = listenForLinks()
      initZoom()
    })
    onUnmounted(() => stop?.())

    // 监听路由变化，因为 VitePress 是 SPA，切换页面需要重新绑定
    watch(
      () => route.path,
      () => nextTick(() => initZoom())
    )
  },
  enhanceApp({ app, router, siteData }) {
    // 注册全局组件
    app.component('PromptCard', PromptCard)
    app.component('AsciinemaPlayer', AsciinemaPlayer)
    app.component('VideoEmbed', VideoEmbed)
    app.component('AdSupport', AdSupport)
    app.component('AdInArticle', AdInArticle)
  }
} satisfies Theme
