<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { observePassage } from '../../passage'
import { href } from '../../catalog'
import { abyssFrame, phases } from './story'
import GateInvitation from './GateInvitation.vue'

const chapter = ref<HTMLElement>()
const phase = ref(0)
const loaded = ref(false)
const active = ref(false)
const gateReady = ref(false)
const image = (name: string) => href('abyss/05-the-unknown/' + name + '.png')
const images = {
  bearer: image('abyssal-lantern-bearer'), jelly: image('star-sea-jellyfish'),
  whale: image('nameless-whale'), gate: image('abyss-gate'),
}
// Coordinates on the untrimmed 1536 × 1024 stone print, from left to right.
const seals = [[24.3, 62], [31.4, 32.5], [50.2, 14.3], [68.7, 32.5], [74.2, 62]]
const stars = Array.from({ length: 53 }, (_, i) => ({
  x: (i * 569 + i * i * 19 + 21) % 1200, y: (i * 227 + i * i * 7 + 34) % 760,
  r: i % 9 === 0 ? 1.65 : .55 + (i % 4) * .19,
}))

let dispose: (() => void) | undefined
onMounted(() => {
  const root = chapter.value!
  let visible = false
  function syncActivity() { active.value = visible && !document.hidden }
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    syncActivity()
  })
  visibility.observe(root)
  const proximity = new IntersectionObserver(([entry]) => {
    loaded.value = entry.isIntersecting
  }, { rootMargin: '600px 0px' })
  proximity.observe(root)
  document.addEventListener('visibilitychange', syncActivity)
  const stop = observePassage(root, ({ top, height, viewport, width, reduced }) => {
    const p = Math.min(1, Math.max(0, -top / Math.max(1, height - viewport)))
    const f = abyssFrame(p, reduced, width <= 1020)
    phase.value = f.phase
    gateReady.value = p >= .95
    const values: Record<string, string | number> = {
      'bearer-x': f.bearerX + 'vw', lamp: f.lamp, body: f.body,
      jelly: f.jelly, 'jelly-y': f.jellyY + 'svh', whale: f.whale,
      'whale-x': f.whaleX + 'vw', distant: f.distant, 'distance-scale': f.distanceScale,
      heading: f.heading, gate: f.gate,
    }
    for (const [i, level] of f.runes.entries()) values['seal-' + i] = level
    for (const [key, value] of Object.entries(values)) root.style.setProperty('--' + key, String(value))
    root.dataset.progress = p.toFixed(5)
  })
  dispose = () => {
    stop()
    visibility.disconnect()
    proximity.disconnect()
    document.removeEventListener('visibilitychange', syncActivity)
  }
})
onBeforeUnmount(() => dispose?.())
</script>

<template>
  <section id="lab" ref="chapter" class="abyss" aria-labelledby="abyss-title"
           :data-phase="phase + 1" :data-active="active">
    <div class="abyss-backtrack" aria-hidden="true">
      <div class="abyss-window">
        <svg class="abyss-chart" viewBox="0 0 1200 760" preserveAspectRatio="xMidYMid slice" fill="none">
          <g stroke="currentColor" stroke-width=".65">
            <path d="M-145 279 Q338 -90 872 89 T1376 33" stroke-dasharray="2 7"/>
            <path d="M-84 313 Q363 -47 880 110 T1360 50" opacity=".52"/>
            <path d="M886 -45 Q1166 67 1242 338 M-51 468 Q80 664 382 807" opacity=".6"/>
          </g>
          <g fill="#c4b391">
            <path v-for="(pt,i) in [[131,172],[812,97],[1086,337],[503,440]]" :key="i"
                  :transform="'translate(' + pt + ')'" d="M0 -4 .9 -1 4 0 .9 1 0 4 -.9 1 -4 0 -.9 -1Z"/>
          </g>
        </svg>
        <svg class="abyss-chart abyss-dust" viewBox="0 0 1200 760" preserveAspectRatio="xMidYMid slice" fill="#c0c6d9">
          <circle v-for="(s,i) in stars" :key="i" :cx="s.x" :cy="s.y" :r="s.r" :opacity=".26 + i % 4 * .13"/>
        </svg>
        <template v-if="loaded">
          <img class="abyss-distant" :src="images.jelly" alt="" />
          <div class="abyss-bearer">
            <img class="bearer-print" :src="images.bearer" alt="" />
            <img class="lantern-print" :src="images.bearer" alt="" />
          </div>
          <div class="abyss-jelly"><img :src="images.jelly" alt="" /><i class="jelly-glimmer"/></div>
          <img class="abyss-whale" :src="images.whale" alt="" />
        </template>
        <div class="abyss-falloff"/>
      </div>
    </div>
    <div class="abyss-headtrack">
      <header class="abyss-heading">
        <div class="abyss-chapter">
          <span class="abyss-eyebrow"><i aria-hidden="true"/> CODEVILLE <b>/</b> CHAPTER 06</span>
          <h2 id="abyss-title">不可见之境</h2>
        </div>
        <div class="abyss-phase">
          <span class="abyss-eyebrow">PHASE <em>0{{ phase + 1 }}</em> / 05</span>
          <span class="abyss-phase-name">{{ phases[phase].name }}</span>
          <span class="abyss-ticks" aria-hidden="true"><i v-for="n in 5" :key="n" :class="{ lit: n <= phase + 1 }"/></span>
        </div>
      </header>
    </div>
    <div class="abyss-labtrack"><slot /></div>
    <div class="abyss-finale">
      <div class="abyss-threshold">
        <div class="abyss-reflection"/>
        <div class="abyss-stone" aria-hidden="true">
          <div class="gate-opening"><i class="gate-current"/></div>
          <img v-if="loaded" :src="images.gate" alt="" />
          <i v-for="([x,y],i) in seals" :key="i" class="gate-seal"
             :style="{ left: x + '%', top: y + '%', opacity: 'var(--seal-' + i + ', 0)' }"/>
        </div>
        <GateInvitation :ready="gateReady" />
      </div>
    </div>
  </section>
</template>

<style src="./abyss.css" scoped></style>
