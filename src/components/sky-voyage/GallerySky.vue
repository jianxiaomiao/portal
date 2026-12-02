<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { clamp01, observePassage, settle } from '../../passage'
import { href } from '../../catalog'
import VoyageSprite from './VoyageSprite.vue'

const props = defineProps<{ coastal?: boolean }>()

const sky = ref<HTMLElement>()
let cleanup: (() => void) | undefined

onMounted(() => {
  if (props.coastal) return
  const layer = sky.value!
  cleanup = observePassage(layer, ({ top, height, viewport, reduced }) => {
    if (reduced) return
    layer.style.setProperty('--away', (1 - settle((viewport - top) / viewport)).toFixed(4))
    const depth = clamp01((viewport - top) / (viewport + height)) - .5
    layer.style.setProperty('--depth', depth.toFixed(4))
  })
})
onBeforeUnmount(() => cleanup?.())
</script>

<template>
  <div ref="sky" class="gallery-sky" :class="{ coastal }" aria-hidden="true">
    <img v-if="coastal" class="sea-frond" :src="href('coast/seaweed.webp')" alt="" loading="lazy" decoding="async">
    <template v-else>
      <VoyageSprite class="cloud west" name="cloud-left" />
      <VoyageSprite class="cloud east" name="cloud-right" desktop-only />
      <VoyageSprite class="horizon" name="horizon" />
      <VoyageSprite class="island west" name="island-left" />
      <VoyageSprite class="island east" name="island-right" />
      <VoyageSprite class="bank" name="cloud-bank-right" desktop-only />
    </template>
  </div>
</template>

<style scoped>
.gallery-sky { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.gallery-sky:not(.coastal)::before { content: ''; position: absolute; inset: 0; background: var(--pb-bg); opacity: 0; }
.sea-frond { position: absolute; width: clamp(42px, 8vw, 125px); left: -2%; top: 13%; opacity: .76; }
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
@media (max-width: 900px) {
  .sea-frond { display: none; }
}
@media (max-width: 700px) {
  .cloud.east, .bank { display: none; }
  .island { width: 32%; --rise: -44px; }
  .cloud.west { top: 2%; left: -12%; }
  .island.west { left: -12%; top: 29%; }
  .island.east { right: -12%; bottom: 6%; }
}
</style>
