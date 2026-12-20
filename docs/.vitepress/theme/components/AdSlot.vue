<template>
  <aside v-if="isEnabled" class="ad-container" :aria-label="adLabel">
    <div class="ad-label">{{ adLabel }}</div>
    <div class="ad-container-inner">
      <ins
        ref="adRef"
        class="adsbygoogle"
        style="display:block"
        data-ad-client="ca-pub-1238777311285568"
        data-ad-slot="8138079461"
        data-ad-format="auto"
        data-full-width-responsive="true"
      ></ins>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vitepress'
import { isAdEligiblePath, isAdHostAllowed, observeAndScheduleAd } from '../composables/useAdsense'

const route = useRoute()
const isEnabled = ref(false)
const adRef = ref<HTMLElement | null>(null)
let cleanup: (() => void) | null = null

const adLabel = computed(() => (route.path.startsWith('/en/') ? 'Advertisement' : '广告'))

onMounted(async () => {
  // 试点页用正文中的唯一广告位替代本组件，避免同页重复投放。
  if (route.data.frontmatter.adPlacement === 'article-only') return
  if (!isAdHostAllowed() || !isAdEligiblePath(route.path)) {
    return
  }

  isEnabled.value = true
  await nextTick()

  if (adRef.value) {
    cleanup = observeAndScheduleAd(adRef.value)
  }
})

onUnmounted(() => {
  cleanup?.()
  cleanup = null
})
</script>

<style scoped>
.ad-container {
  margin: 0;
  padding: 0;
}

.ad-container:has(ins[data-ad-status='filled']) {
  margin: 3rem 0 1.5rem;
  padding-top: 1rem;
  border-top: 1px solid var(--vp-c-divider);
}

.ad-label {
  display: none;
  margin-bottom: 0.5rem;
  font-size: 0.75rem;
  line-height: 1;
  color: var(--vp-c-text-3);
  text-align: center;
  letter-spacing: 0.04em;
}

.ad-container:has(ins[data-ad-status='filled']) .ad-label {
  display: block;
}

.ad-container-inner {
  min-height: 0;
  overflow: hidden;
}
</style>
