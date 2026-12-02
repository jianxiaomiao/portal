<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const stations = ['world', 'garden', 'apps', 'process', 'blog', 'lab', 'benchmark']
const depths = [120, 0, -20, -200, -1200, -4000, -4000]
const reading = ref(120)
const dark = ref(false)
const cursor = ref(0)
let dispose: (() => void) | undefined
onMounted(() => {
  const anchors = stations.map(id => document.getElementById(id)!)
  let tops: number[] = []
  let dirty = true
  let frame = 0
  function draw() {
    frame = 0
    const y = window.scrollY
    if (dirty) {
      tops = anchors.map(el => el.getBoundingClientRect().top + y)
      dirty = false
    }
    const next = tops.findIndex(top => top > y + 1)
    const i = next < 0 ? depths.length - 1 : Math.max(0, next - 1)
    // Hold each station reading while its plate is in view. Descend as the next plate enters.
    const span = Math.min(innerHeight * .85, (tops[i + 1] ?? tops[i]) - tops[i])
    const mix = span ? Math.min(1, Math.max(0, 1 - (tops[i + 1] - y) / span)) : 0
    reading.value = Math.round(depths[i] + ((depths[i + 1] ?? depths[i]) - depths[i]) * mix)
    cursor.value = Math.min(1, (i + mix) / (depths.length - 2))
    dark.value = y + innerHeight * .5 >= tops[3]
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(draw) }
  const resize = new ResizeObserver(() => { dirty = true; schedule() })
  anchors.forEach(el => resize.observe(el))
  window.addEventListener('scroll', schedule, { passive: true })
  draw()
  dispose = () => {
    resize.disconnect()
    window.removeEventListener('scroll', schedule)
    cancelAnimationFrame(frame)
  }
})
onBeforeUnmount(() => dispose?.())
</script>
<template>
  <aside class="depth-rail" :class="{ dark }" aria-label="实时深度和估算气压">
    <span class="rail-scale" aria-hidden="true"><i :style="{ transform: 'translateY(' + cursor * 120 + 'px)' }" /></span>
    <span>{{ reading > 0 ? 'ALT +' : '' }}{{ reading }}m · {{ (reading > 0 ? Math.exp(-reading / 8434) : 1 - reading / 10).toFixed(reading % 10 || reading > 0 ? 2 : 0) }} ATM</span>
  </aside>
</template>
