<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { clamp01, observePassage } from '../../passage'
import { depthPose } from './depth'
import nearShelf from './assets/continental-shelf-left.webp'
import farShelf from './assets/continental-shelf-right.webp'
import whale from './assets/distant-whale.webp'
import wreck from './assets/shipwreck.webp'
import jellyfish from './assets/blue-violet-jellyfish.webp'

const section = ref<HTMLElement>()
const scenery = ref<HTMLElement>()
const nearby = ref(false)
let disconnect: (() => void) | undefined

onMounted(() => {
  const anchor = section.value!
  const water = scenery.value!
  const bars = anchor.querySelector<HTMLElement>('.gantt-bars')
  let previous = ''
  let mayDrift = false
  const sync = () => { water.dataset.drifting = String(mayDrift && !document.hidden) }
  document.addEventListener('visibilitychange', sync)
  const stop = observePassage(anchor, ({ top, height, viewport, reduced }) => {
    // Off-canvas layers must decode before they enter horizontally.
    if (top < viewport * 1.8 && top + height > -viewport) nearby.value = true
    anchor.toggleAttribute('data-in-view', top < viewport && top + height > 0)
    const p = reduced ? .82 : clamp01(-top / Math.max(1, height - viewport))
    const pose = reduced ? 'still' : p.toFixed(4)
    mayDrift = !reduced && top < viewport && top + height > 0 && p > .73 && p < 1
    sync()
    if (pose === previous) return
    previous = pose
    bars?.style.setProperty('--timeline-depth', (p * 100).toFixed(2) + '%')
    water.dataset.depth = pose
    for (const [property, value] of Object.entries(depthPose(p))) {
      water.style.setProperty(property, value)
    }
  })
  disconnect = () => {
    stop()
    document.removeEventListener('visibilitychange', sync)
  }
})
onBeforeUnmount(() => disconnect?.())
</script>

<template>
  <section id="process" ref="section" class="twilight">
    <div class="twilight-stage">
      <div ref="scenery" class="twilight-water" aria-hidden="true">
        <div class="twilight-indigo" />
        <div class="twilight-rays" />
        <div class="twilight-silt" />
        <img class="twilight-whale" :src="nearby ? whale : undefined" alt="" decoding="async" />
        <img class="twilight-far" :src="nearby ? farShelf : undefined" alt="" decoding="async" />
        <div class="twilight-near">
          <img :src="nearby ? nearShelf : undefined" alt="" decoding="async" />
          <img class="twilight-wreck" :src="nearby ? wreck : undefined" alt="" decoding="async" />
        </div>
        <div class="twilight-jellies">
          <img :src="nearby ? jellyfish : undefined" alt="" decoding="async" />
        </div>
      </div>
      <slot />
    </div>
  </section>
</template>

<style src="./twilight.css"></style>
