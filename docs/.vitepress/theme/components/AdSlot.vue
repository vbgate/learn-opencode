<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vitepress'
import { adClient } from '../../adsense'
import { isAdEligiblePath, isAdHostAllowed, observeAndScheduleAd } from '../composables/useAdsense'

const props = defineProps<{ article?: boolean }>()
const route = useRoute()
const mounted = ref(false)
const slot = ref<HTMLElement>()
const enabled = computed(() =>
  mounted.value && isAdHostAllowed() && !route.data.isNotFound && isAdEligiblePath(route.path, route.data.frontmatter.head) &&
  (props.article || route.data.frontmatter.adPlacement !== 'article-only')
)
const label = computed(() => route.path.startsWith('/en/') ? 'Advertisements' : '广告')

onMounted(() => { mounted.value = true })
watch(slot, (element, _, onCleanup) => {
  if (element) onCleanup(observeAndScheduleAd(element, props.article ? 'article' : 'footer'))
}, { flush: 'post' })
</script>

<template>
  <aside v-if="enabled" :key="route.path" class="manual-ad" :class="article ? 'ad-in-article' : 'ad-container'" :aria-label="label">
    <div class="ad-label">{{ label }}</div>
    <div class="ad-space">
      <ins
        ref="slot"
        style="display:block"
        :data-ad-client="adClient"
        :data-ad-slot="article ? '9628105168' : '8138079461'"
        :data-ad-format="article ? 'fluid' : 'auto'"
        :data-ad-layout="article ? 'in-article' : undefined"
        :data-full-width-responsive="article ? undefined : 'true'"
      ></ins>
    </div>
  </aside>
</template>

<style scoped>
.manual-ad,
.ad-space {
  width: 100%;
  min-width: 0;
}

.ad-in-article ins {
  text-align: center;
}

.manual-ad {
  margin: 0;
  padding: 0;
}

/* 仅在广告确认填充后再展开分隔线、外边距和标签，避免未填充请求先撑开再塌回导致 CLS 抖动。 */
.manual-ad:has(.adsbygoogle[data-ad-status='filled']) {
  margin: 2.5rem 0;
  padding: 0.75rem 0;
  border-top: 1px solid var(--vp-c-divider);
}

.ad-label {
  display: none;
  margin-bottom: 0.5rem;
  font-size: 0.75rem;
  line-height: 1;
  color: var(--vp-c-text-2);
  text-align: center;
  letter-spacing: 0.04em;
}

.manual-ad:has(.adsbygoogle[data-ad-status='filled']) .ad-label {
  display: block;
}
</style>
