<template>
  <aside v-if="isEnabled" class="ad-in-article" :aria-label="adLabel">
    <div class="ad-label">{{ adLabel }}</div>
    <div class="ad-in-article-inner">
      <ins
        ref="adRef"
        class="adsbygoogle"
        style="display:block; text-align:center;"
        data-ad-layout="in-article"
        data-ad-format="fluid"
        data-ad-client="ca-pub-1238777311285568"
        data-ad-slot="9628105168"
      ></ins>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vitepress'
import { isAdEligiblePath, isAdHostAllowed, observeAndScheduleAd } from '../composables/useAdsense'
import { trackSiteEvent } from '../composables/siteEvents'

const route = useRoute()
const isEnabled = ref(false)
const adRef = ref<HTMLElement | null>(null)
let cleanup: (() => void) | null = null

const adLabel = computed(() => (route.path.startsWith('/en/') ? 'Advertisement' : '广告'))

onMounted(async () => {
  if (!isAdHostAllowed() || !isAdEligiblePath(route.path)) {
    return
  }

  isEnabled.value = true
  await nextTick()

  if (adRef.value) {
    const onNear = route.data.frontmatter.adPlacement === 'article-only'
      ? () => trackSiteEvent('ad_slot_near', { placement: 'article-only' })
      : undefined
    cleanup = observeAndScheduleAd(adRef.value, onNear)
  }
})

onUnmounted(() => {
  cleanup?.()
  cleanup = null
})
</script>

<style scoped>
.ad-in-article {
  margin: 0;
  padding: 0;
}

.ad-in-article:has(ins[data-ad-status='filled']) {
  margin: 2.5rem 0;
  padding: 0.75rem 0;
  border-top: 1px solid var(--vp-c-divider);
  border-bottom: 1px solid var(--vp-c-divider);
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

.ad-in-article:has(ins[data-ad-status='filled']) .ad-label {
  display: block;
}

.ad-in-article-inner {
  min-height: 0;
  overflow: hidden;
}
</style>
