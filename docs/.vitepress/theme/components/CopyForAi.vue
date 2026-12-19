<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'

const { page, frontmatter } = useData()

const copying = ref(false)
const copied = ref(false)
const failed = ref(false)

const isVisible = computed(() => {
  if (page.value.isNotFound) return false
  if (frontmatter.value?.layout === 'home') return false
  const rel = page.value.relativePath || ''
  if (!rel || rel === 'privacy.md' || rel === 'en/privacy.md') return false
  return rel.endsWith('.md')
})

const isEn = computed(() => (page.value.relativePath || '').startsWith('en/'))
const mdUrl = computed(() => `/${page.value.relativePath || ''}`)
const llmsUrl = computed(() => (isEn.value ? '/en/llms.txt' : '/llms.txt'))

const fallbackCopy = (text: string) => {
  const ta = document.createElement('textarea')
  ta.value = text
  ta.setAttribute('readonly', '')
  ta.style.position = 'fixed'
  ta.style.opacity = '0'
  document.body.appendChild(ta)
  ta.select()
  const ok = document.execCommand('copy')
  document.body.removeChild(ta)
  return ok
}

const handleCopy = async () => {
  if (copying.value) return
  copying.value = true
  failed.value = false
  try {
    const res = await fetch(mdUrl.value, { headers: { Accept: 'text/markdown, text/plain' } })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const text = await res.text()
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
    } else if (!fallbackCopy(text)) {
      throw new Error('Clipboard unavailable')
    }
    copied.value = true
    window.setTimeout(() => {
      copied.value = false
    }, 2200)
  } catch {
    failed.value = true
    window.setTimeout(() => {
      failed.value = false
    }, 2500)
  } finally {
    copying.value = false
  }
}
</script>

<template>
  <div v-if="isVisible" class="agent-toolbar" role="region" :aria-label="isEn ? 'AI and Markdown tools' : 'AI 与 Markdown 工具栏'">
    <button
      type="button"
      class="agent-btn agent-btn-primary"
      :class="{ 'is-copied': copied, 'is-failed': failed }"
      :disabled="copying"
      @click="handleCopy"
    >
      <svg v-if="!copied" class="agent-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
      </svg>
      <svg v-else class="agent-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
        <polyline points="20 6 9 17 4 12" />
      </svg>
      <span>
        {{
          copied
            ? isEn
              ? 'Copied Markdown'
              : '已复制 Markdown'
            : failed
              ? isEn
                ? 'Copy failed — open .md'
                : '复制失败，请直接打开 .md'
              : copying
                ? isEn
                  ? 'Fetching...'
                  : '获取中...'
                : isEn
                  ? 'Copy for AI'
                  : '复制 Markdown 给 AI'
        }}
      </span>
    </button>

    <a :href="mdUrl" target="_blank" rel="noopener" class="agent-btn" :title="isEn ? 'Open clean Markdown mirror' : '查看本页纯净 Markdown 镜像'">
      {{ isEn ? 'View .md' : '查看 .md' }}
    </a>

    <a :href="llmsUrl" target="_blank" rel="noopener" class="agent-btn" :title="isEn ? 'Open LLMs.txt site index' : '查看全站 LLMs.txt 索引'">
      llms.txt
    </a>
  </div>
</template>

<style scoped>
.agent-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  min-height: 32px;
  margin-bottom: 12px;
}

.agent-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 10px;
  border-radius: 6px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  text-decoration: none;
  cursor: pointer;
  transition: border-color 0.2s, color 0.2s, background-color 0.2s;
}

.agent-btn:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.agent-btn-primary {
  color: var(--vp-c-text-1);
}

.agent-btn-primary.is-copied {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.agent-btn-primary.is-failed {
  border-color: var(--vp-c-danger-1);
  color: var(--vp-c-danger-1);
}

.agent-btn:disabled {
  opacity: 0.65;
  cursor: wait;
}

.agent-icon {
  width: 13px;
  height: 13px;
  flex-shrink: 0;
}

@media (max-width: 640px) {
  .agent-toolbar {
    justify-content: flex-start;
  }
}
</style>
