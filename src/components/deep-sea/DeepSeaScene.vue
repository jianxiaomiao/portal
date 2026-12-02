<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { clamp01, observePassage, settle } from '../../passage'
import angler from './art/anglerfish.png'
import barreleye from './art/barreleye.png'
import squid from './art/vampire-squid.png'
import dragon from './art/dragonfish.png'
import colony from './art/luminous-siphonophore.png'

// Organ coordinates are percentages of the complete transparent PNG, including its margins.
const animals = [
  { id: 'angler', image: angler, width: 600, height: 400, lights: [[86, 34]], range: [-1, 0, .35, .52] },
  { id: 'barreleye', image: barreleye, width: 600, height: 400, lights: [[71, 43], [79.5, 43]], range: [-1, 0, .20, .34] },
  { id: 'squid', image: squid, width: 600, height: 548, lights: [], range: [.30, .43, .62, .75] },
  { id: 'colony', image: colony, width: 548, height: 600, lights: [[83, 10], [59, 33], [32, 46], [41, 65]], range: [.18, .32, .73, .91] },
  { id: 'dragon', image: dragon, width: 600, height: 256, lights: [[6, 33]], range: [.54, .63, .83, .94] },
]
const scene = ref<HTMLElement>()
const loadArt = ref(false)
let dispose: (() => void) | undefined

onMounted(() => {
  const layer = scene.value!
  const lanes = Array.from(layer.querySelectorAll<HTMLElement>('.animal'))
  let inView = false
  let reduced = false
  const setPlayback = () => { layer.dataset.running = String(inView && !document.hidden && !reduced) }
  document.addEventListener('visibilitychange', setPlayback)
  const stop = observePassage(layer, ({ top, height, viewport, reduced: prefersStill }) => {
    // Warm every sprite together near the shelf, including animals starting outside the clip.
    if (top < viewport + 160 && top + height > -160) loadArt.value = true
    inView = top < viewport && top + height > 0
    reduced = prefersStill
    setPlayback()
    const depth = clamp01(-top / Math.max(1, height - viewport))
    layer.style.setProperty('--depth', depth.toFixed(4))
    layer.style.setProperty('--drift', reduced ? '0' : depth.toFixed(4))
    for (const [i, { range: [enter, arrived, leave, gone] }] of animals.entries()) {
      const weight = settle((depth - enter) / (arrived - enter)) * (1 - settle((depth - leave) / (gone - leave)))
      lanes[i].style.opacity = weight.toFixed(3)
      lanes[i].hidden = weight === 0
    }
  })
  dispose = () => {
    stop()
    document.removeEventListener('visibilitychange', setPlayback)
  }
})
onBeforeUnmount(() => dispose?.())
</script>

<template>
  <div ref="scene" class="deep-sea" :class="{ warmed: loadArt }" aria-hidden="true">
    <div class="water-column">
      <div class="water-dark" />
      <div class="shelf" />
      <div class="marine-snow"><i /></div>
      <div v-for="animal in animals" :key="animal.id" class="animal" :class="animal.id" :hidden="animal.range[0] >= 0">
        <div class="swimmer">
          <img :src="loadArt ? animal.image : undefined" :width="animal.width" :height="animal.height" decoding="async" alt="">
          <span v-for="[x, y] in animal.lights" :key="x" class="organ" :style="{ left: x + '%', top: y + '%' }" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped src="./environment.css"></style>
