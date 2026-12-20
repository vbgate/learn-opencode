<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import invite from '../../group-invite.json'

// 微信群邀请按北京时间到期。无脚本、时钟异常或图片加载失败时保留长期入口。
const expires = Date.parse(invite.expiresBefore + 'T00:00:00+08:00')
const [, month, day] = invite.expiresBefore.split('-').map(Number)
const active = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

function refresh() {
  clearTimeout(timer)
  const remaining = expires - Date.now()
  active.value = remaining > 0 && remaining <= 7 * 86400000
  if (active.value) timer = setTimeout(refresh, Math.min(remaining, 86400000))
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
  <div v-if="active" class="qrcode-card">
    <h3>直接加入 {{ invite.group }} 群</h3>
    <img
      :src="`/images/wechat-group-qrcode.webp?v=${invite.expiresBefore}`"
      :alt="`万物皆可 Vibe ${invite.group} 群邀请二维码`"
      class="qrcode-image"
      width="912"
      height="912"
      decoding="async"
      fetchpriority="high"
      @error="active = false"
    />
    <p class="qrcode-hint">北京时间 {{ month }} 月 {{ day }} 日前有效。群满或无法识别时，请添加社群联系人。</p>
  </div>
</template>
