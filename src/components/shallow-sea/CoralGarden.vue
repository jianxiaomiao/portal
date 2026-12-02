<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { href } from '../../catalog'
import { observePassage, settle } from '../../passage'

const garden = ref<HTMLElement>()
const swimming = ref(false)
const swimmers = [
  { lane: 'sunlit', asset: 'tropical-fish-school' },
  { lane: 'return', asset: 'tropical-fish-school' },
  { lane: 'distant', asset: 'tropical-fish-school' },
  { lane: 'ray', asset: 'manta-ray' },
  { lane: 'turtle', asset: 'sea-turtle' },
]
const asset = (name: string) => href('shallow-sea/' + name + '.webp')
const frond = href('coast/seaweed.webp')
let stop: (() => void) | undefined

onMounted(() => {
  const el = garden.value!
  let inView = false
  const sync = () => { swimming.value = inView && !document.hidden }
  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting
    sync()
  })
  visibility.observe(el)
  document.addEventListener('visibilitychange', sync)
  const light = el.querySelector<HTMLElement>('.water-column')!
  const reefs = el.querySelectorAll<HTMLElement>('.outcrop')
  const jelly = el.querySelector<HTMLElement>('.jelly-depth')!
  let lastDepth = ''
  let warmed = false
  const stopScroll = observePassage(el, ({ top, height, viewport, reduced }) => {
    if (!warmed && top < viewport + 600 && top + height > -600) {
      warmed = true
      el.querySelectorAll('img').forEach(img => { img.loading = 'eager' })
    }
    const depth = reduced ? .5 : settle((viewport - top) / (viewport + height))
    const value = depth.toFixed(4)
    if (value === lastDepth) return
    lastDepth = value
    // Keep dynamic styles on small layers. Moving the entire water column
    // forces a large backing store to repaint on high-DPR WebKit.
    light.style.setProperty('--immersion', value)
    const floorOffset = ((.5 - depth) * 12).toFixed(2)
    reefs.forEach(reef => { reef.style.transform = 'translate3d(0,' + floorOffset + 'px,0)' })
    jelly.style.transform = 'translate3d(0,' + ((.5 - depth) * 18).toFixed(2) + 'px,0)'
  })
  stop = () => {
    stopScroll()
    visibility.disconnect()
    document.removeEventListener('visibilitychange', sync)
  }
})
onBeforeUnmount(() => stop?.())
</script>

<template>
  <div ref="garden" class="coral-garden" :class="{ swimming }" aria-hidden="true">
    <div class="water-column"></div>
    <div class="sunshafts"></div>
    <div class="water-life">
      <div v-for="animal in swimmers" :key="animal.lane" class="cruise" :class="animal.lane">
        <img :src="asset(animal.asset)" alt="" loading="lazy" decoding="async">
      </div>
      <div class="jelly-depth">
        <div class="medusae">
          <img :src="asset('shallow-jellyfish')" alt="" loading="lazy" decoding="async">
        </div>
      </div>
    </div>
    <div class="seafloor">
      <div v-for="side in ['west', 'east']" :key="side" class="outcrop" :class="side">
        <img class="kelp back" :src="frond" alt="" loading="lazy" decoding="async">
        <img class="reef" :src="asset('coral-reef')" alt="" loading="lazy" decoding="async">
        <img class="kelp front" :src="frond" alt="" loading="lazy" decoding="async">
      </div>
    </div>
    <div class="bubbles"><i v-for="n in 7" :key="n"></i></div>
  </div>
</template>

<style scoped src="./coral-garden.css"></style>
