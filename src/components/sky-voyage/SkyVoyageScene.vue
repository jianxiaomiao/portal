<script setup lang="ts">
import { onBeforeUnmount, ref, watchPostEffect } from 'vue'
import { mountVoyage } from './motion'
import { flightPaths } from './flock'
import VoyageSprite from './VoyageSprite.vue'

const props = defineProps<{ waiting: boolean }>()

const scenery = [
  { name: 'horizon', depth: .16 },
  { name: 'island-distant', depth: .18, desktop: true },
  { name: 'cloud-left', depth: .30 },
  { name: 'cloud-right', depth: .35, desktop: true },
  { name: 'island-left', depth: 1.16 },
  { name: 'island-right', depth: 1.22 },
  { name: 'cloud-bank-left', depth: 1.36, desktop: true },
  { name: 'cloud-bank-right', depth: 1.42 },
  { name: 'leaves-right', depth: 1.62, desktop: true },
]
const birds = ['gull-01','gull-02','gull-03','gull-05','gull-06']
const scene = ref<HTMLElement>()
const flight = ref<SVGPathElement>()
let cleanup: (() => void) | undefined
watchPostEffect(() => {
  if (!props.waiting && scene.value && flight.value && !cleanup) {
    cleanup = mountVoyage(scene.value, flight.value)
  }
})
onBeforeUnmount(() => cleanup?.())
</script>

<template>
  <div ref="scene" class="voyage" :class="{ waiting }" data-state="INITIAL" aria-hidden="true">
    <svg width="0" height="0" focusable="false"><path ref="flight" :d="flightPaths.desktop" /></svg>
    <div v-for="piece in scenery" :key="piece.name" class="scenery" :class="[piece.name, { wide: piece.desktop }]" :data-depth="piece.depth">
      <VoyageSprite :name="piece.name" :desktop-only="piece.desktop" />
    </div>
    <div class="flock">
      <div v-for="(bird, i) in birds" :key="bird" class="gull" :class="{ wide: i >= 3 }">
        <VoyageSprite :name="bird" :desktop-only="i >= 3" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.voyage, .flock { position: absolute; inset: 0; pointer-events: none; user-select: none; }
.scenery, .gull { position: absolute; pointer-events: none; }
.horizon { width: 110%; left: -5%; bottom: 1%; opacity: .63; }
.island-distant { width: 9%; right: 6%; top: 41%; opacity: .55; }
.cloud-left { width: clamp(200px, 23vw, 430px); left: -7%; top: 12%; opacity: .82; }
.cloud-right { width: clamp(160px, 20vw, 360px); right: -5%; top: 19%; opacity: .8; }
.island-left { width: clamp(218px, calc(50vw - 400px), 445px); left: -5%; bottom: 9%; z-index: 3; }
.island-right { width: clamp(175px, 20vw, 400px); right: -4%; bottom: 15%; z-index: 3; }
.cloud-bank-left { width: 33%; left: -9%; bottom: -7%; z-index: 4; opacity: .90; }
.cloud-bank-right { width: 30%; right: -9%; bottom: -4%; z-index: 4; opacity: .93; }
.cloud-bank-left picture, .cloud-bank-right picture {
  mask-image: linear-gradient(to bottom, #000 55%, transparent 100%);
}
.leaves-right { width: clamp(85px, 11vw, 200px); right: -4%; bottom: -3%; z-index: 5; }
.flock { z-index: 4; }
.gull { width: clamp(48px, 6vw, 105px); left: 18%; top: 25%; }
.gull picture { transform: translate(-50%, -50%) scaleX(-1); }
.gull:nth-child(2) { width: clamp(32px, 4.1vw, 76px); left: 29%; top: 18%; }
.gull:nth-child(3) { width: clamp(44px, 5vw, 90px); left: 12%; top: 36%; }
.gull:nth-child(4) { width: clamp(30px, 3.2vw, 62px); left: 23%; top: 32%; }
.gull:nth-child(5) { width: clamp(34px, 4.6vw, 84px); left: 7%; top: 26%; }
@media (min-width: 701px) and (max-width: 1150px) {
  .island-left { left: -12%; }
  .island-right { right: -10%; }
}
@media (max-width: 700px) {
  .wide { display: none; }
  .horizon { width: 180%; left: -35%; bottom: 6%; }
  .cloud-left { top: 12%; left: -16%; width: 46%; }
  .island-left { width: 34%; left: -9%; bottom: 12.5%; }
  .island-right { width: 26%; right: -9%; bottom: 14%; }
  .cloud-bank-right { width: 48%; right: -15%; bottom: 4%; }
  .gull { width: 39px; left: 16%; top: 18%; }
  .gull:nth-child(2) { width: 27px; top: 15%; }
  .gull:nth-child(3) { width: 32px; left: 7%; top: 21%; }
}

.voyage:not([data-state="INITIAL"]) .gull { left: 0; top: 0; }
@media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
  .voyage[data-state="INITIAL"] .gull { visibility: hidden; }
}
@media (prefers-reduced-motion: no-preference) {
  .scenery picture { animation: scenery-arrive 600ms ease-out backwards; }
  .island-left { --slide: -102%; }
  .island-right { --slide: 108%; }
  .island-left picture { animation-delay: 200ms; animation-duration: 1220ms; }
  .island-right picture { animation-delay: 355ms; animation-duration: 1145ms; }
  .cloud-bank-left, .cloud-bank-right, .leaves-right { --rise: 22%; }
  .cloud-bank-left picture { animation-delay: 1000ms; animation-duration: 1150ms; }
  .cloud-bank-right picture { animation-delay: 1160ms; animation-duration: 1170ms; }
  .leaves-right picture { animation-delay: 1350ms; animation-duration: 1250ms; }
  .scenery picture { animation-timing-function: cubic-bezier(.22,.74,.24,1); }
}
.arrived .scenery picture { animation: none; }
.paused .scenery picture { animation-play-state: paused; }
@media (scripting: enabled) { .waiting .scenery picture { animation-play-state: paused; } }
@keyframes scenery-arrive {
  from { opacity: 0; transform: translate3d(var(--slide, 0), var(--rise, 0), 0); }
  to { opacity: 1; transform: translate3d(0,0,0); }
}
</style>
