<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import VoyageSprite from './VoyageSprite.vue'

const sky = ref<HTMLElement>()
let cleanup: (() => void) | undefined

onMounted(() => {
  const layer = sky.value!
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let visible = false
  let frame = 0

  function paint() {
    frame = 0
    const box = layer.getBoundingClientRect()
    const vh = document.documentElement.clientHeight
    const entered = Math.min(1, Math.max(0, (vh - box.top) / vh))
    const away = 1 - entered * entered * (3 - 2 * entered)
    layer.style.setProperty('--away', String(away))
    layer.style.setProperty('--depth', String(Math.min(1, Math.max(0, (vh - box.top) / (vh + box.height))) - .5))
  }
  function schedule() {
    if (visible && !motion.matches && !frame) frame = requestAnimationFrame(paint)
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    schedule()
  })
  observer.observe(layer)
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  motion.addEventListener('change', schedule)
  cleanup = () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    motion.removeEventListener('change', schedule)
  }
})
onBeforeUnmount(() => cleanup?.())
</script>

<template>
  <div ref="sky" class="gallery-sky" aria-hidden="true">
    <VoyageSprite class="cloud west" name="cloud-left" />
    <VoyageSprite class="cloud east" name="cloud-right" desktop-only />
    <VoyageSprite class="horizon" name="horizon" />
    <VoyageSprite class="island west" name="island-left" />
    <VoyageSprite class="island east" name="island-right" />
    <VoyageSprite class="bank" name="cloud-bank-right" desktop-only />
  </div>
</template>

<style scoped>
.gallery-sky { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.gallery-sky::before { content: ''; position: absolute; inset: 0; background: var(--pb-bg); opacity: 0; }
picture { position: absolute; --enter: 0%; --rise: -36px; }
.cloud.west { width: clamp(170px, 22vw, 380px); top: 8%; left: -6%; opacity: .7; --enter: -38%; }
.cloud.east { width: 19%; top: 16%; right: -4%; opacity: .8; --enter: 42%; }
.horizon { width: 110%; left: -5%; bottom: 3%; opacity: .55; }
.island { width: clamp(175px, 23vw, 430px); --rise: -104px; }
.island.west { top: 37%; left: -7%; --enter: -92%; }
.island.east { bottom: 13%; right: -6%; --enter: 94%; }
.bank { bottom: -6%; right: -9%; width: 37%; --enter: 32%; --rise: -148px; }
@media (prefers-reduced-motion: no-preference) {
  .gallery-sky::before { opacity: var(--away, 0); }
  picture { transform: translate3d(calc(var(--away, 0) * var(--enter)), calc(var(--depth, 0) * var(--rise)), 0); }
}
@media (max-width: 700px) {
  .cloud.east, .bank { display: none; }
  .island { width: 32%; --rise: -44px; }
  .cloud.west { top: 2%; left: -12%; }
  .island.west { left: -12%; top: 29%; }
  .island.east { right: -12%; bottom: 6%; }
}
</style>
