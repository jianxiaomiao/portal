<script setup lang="ts">
import { computed, provide, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import ExperimentCard from './ExperimentCard.vue'
import { experiments } from './registry'
import { rankOf, useDeckMotion } from './deckMotion'
import { collection } from './collection'
import './legacy.css'
import './deck.css'
import './bench.css'
provide(collection,ref('0/18'))
const root = ref<HTMLElement>(), visible = ref(false)
const { head, requested, moving, order, shells, select, settle } = useDeckMotion(experiments.length, visible)
const current = computed(() => experiments[head.value])
const number = (i: number) => String(i + 1).padStart(2, '0')
function key(e: KeyboardEvent) {
  if ((e.target as Element).closest('.instrument') || e.altKey || e.metaKey || e.ctrlKey) return
  const delta = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
  if (delta) { e.preventDefault(); void select(requested.value + delta) }
}
let cleanup: (() => void) | undefined
onMounted(() => {
  let onScreen = false
  const update = () => { visible.value = onScreen && !document.hidden }
  const observer = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; update() })
  observer.observe(root.value!)
  document.addEventListener('visibilitychange', update)
  cleanup = () => { observer.disconnect(); document.removeEventListener('visibilitychange', update) }
})
watch(visible, v => { if (!v) settle() })
onBeforeUnmount(() => cleanup?.())
</script>
<template>
  <div class="darkroom-stage">
    <section ref="root" class="deck-layout" aria-label="奇思妙想实验室轮播" @keydown="key" :data-order="order.join(',')" :data-moving="moving">
      <div class="deck-copy">
        <small class="deck-kicker"><i/> WHIMSICAL PLAYGROUND</small>
        <h2>奇思妙想实验室</h2>
        <p>收留那些「不一定为了求职，但做出来特别开心」的动效玩具、小镇明信片与微交互实验。</p>
        <nav class="exhibit-tabs" aria-label="实验索引">
          <button v-for="(item,i) in experiments" :key="item.id" class="exhibit-tab" :aria-pressed="requested === i" :aria-label="number(i) + ' ' + item.title" :title="item.title" @click="select(i)">{{ number(i) }}</button>
        </nav>
        <div class="deck-switch"><button aria-label="上一张" @click="select(requested - 1)">←</button><span aria-live="polite">{{ number(head) }} / {{ experiments.length }}</span><button aria-label="下一张" @click="select(requested + 1)">→</button></div>
      </div>
      <div class="deck-table lab-grid">
        <ExperimentCard v-for="(item,i) in experiments" :key="item.id" :ref="el => { if (el) shells.set(i, (el as InstanceType<typeof ExperimentCard>).$el) }"
          :item="item" :number="number(i)" :rank="rankOf(i, head, experiments.length)" :active="head === i && visible && !moving" :moving="moving" @select="select(i)" />
        <p class="deck-caption">{{ current.description }}</p>
      </div>
    </section>
  </div>
</template>
