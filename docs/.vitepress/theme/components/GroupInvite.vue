<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import invite from '../../group-invite.json'
import { trackSiteEvent } from '../composables/siteEvents'
import { groupCard } from './groupCard'

const expires = Date.parse(invite.expiresBefore + 'T00:00:00+08:00')
const [year, month, day] = invite.expiresBefore.split('-').map(Number)
const title = `万物皆可 Vibe ${invite.group} 群`
const expiry = `${year} 年 ${month} 月 ${day} 日前有效（北京时间）`
const source = `/images/wechat-group-qrcode.webp?v=${invite.expiresBefore}`
const active = ref(false)
const card = ref<string>()
let timer: ReturnType<typeof setTimeout> | undefined

function refresh() {
  clearTimeout(timer)
  const remaining = expires - Date.now()
  active.value = remaining > 0 && remaining <= 7 * 86400000
  if (active.value) timer = setTimeout(refresh, Math.min(remaining, 86400000))
}

function prepare(event: Event) {
  const code = event.target as HTMLImageElement
  if (card.value || !active.value) return
  try {
    card.value = groupCard(code, title, expiry)
  } catch {
    // 无法导出画布时，仍显示原码、群名和有效期。
  }
}

function save(event: MouseEvent) {
  refresh()
  if (!active.value) return event.preventDefault()
  trackSiteEvent('group_invite_save', { group_number: invite.group })
}

onMounted(() => {
  refresh()
  document.addEventListener('visibilitychange', refresh)
})
onUnmounted(() => {
  clearTimeout(timer)
  document.removeEventListener('visibilitychange', refresh)
})
</script>

<template>
  <section v-if="active" class="qrcode-card group-invite" aria-label="微信群邀请">
    <h3 v-if="!card">{{ title }} · 微信群</h3>
    <img
      :src="card || source"
      :alt="`${title}邀请二维码，微信扫一扫加入 OpenCode 中文交流群，${expiry}`"
      :width="card ? 1080 : 912"
      :height="card ? 1440 : 912"
      class="group-card"
      decoding="async"
      fetchpriority="high"
      @load="prepare"
      @error="active = false"
    />
    <p v-if="!card" class="qrcode-hint">{{ expiry }}</p>
    <a v-else class="save-invite" :href="card" :download="`${title}邀请卡.png`" @click="save">
      <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
      </svg>
      保存微信群邀请卡
    </a>
  </section>
</template>

<style scoped>
.qrcode-card.group-invite {
  align-self: start;
  padding: 0;
  background: white;
  overflow: hidden;
  color: #202824;
}

.group-invite .group-card {
  width: 100%;
  height: auto;
  margin: 0 auto;
}

.group-invite .save-invite {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  border-top: 1px solid #d3ecdf;
  background: #f0faf4;
  color: #067749;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.5;
  padding: 13px 8px;
  text-decoration: none;
}

.group-invite .save-invite:hover {
  background: #e0f6e9;
}
</style>
