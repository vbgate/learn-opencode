<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const images = [
  '/hero/b1.webp',
  '/hero/b2.webp',
  '/hero/b3.webp',
  '/hero/b4.webp'
]

const currentIndex = ref(0)
let timer: ReturnType<typeof setInterval>

onMounted(() => {
  timer = setInterval(() => {
    currentIndex.value = (currentIndex.value + 1) % images.length
  }, 6000)
})

onUnmounted(() => {
  clearInterval(timer)
})
</script>

<template>
  <div class="hero-carousel">
    <img
      v-for="(src, index) in images"
      :key="src"
      :src="src"
      :class="{ active: index === currentIndex }"
      width="800"
      height="588"
      :loading="index === 0 ? 'eager' : 'lazy'"
      :fetchpriority="index === 0 ? 'high' : 'low'"
      decoding="async"
      alt="OpenCode Tutorial Preview"
    />
  </div>
</template>

<style scoped>
.hero-carousel {
  position: relative;
  width: 100%;
  max-width: 400px;
  aspect-ratio: 800 / 588;
}

.hero-carousel img {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: auto;
  border-radius: 16px;
  opacity: 0;
  transition: opacity 0.5s ease-in-out;
}

.hero-carousel img.active {
  position: relative;
  opacity: 1;
}
</style>
