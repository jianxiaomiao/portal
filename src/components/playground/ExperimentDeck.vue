<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref } from 'vue'
import ExperimentCard from './ExperimentCard.vue'
import { collection } from './collection'
import { experiments } from './registry'
import './legacy.css'
import './bench.css'

provide(collection, ref('0/18'))
const head = ref(0)
const current = computed(() => experiments[head.value])
const stage = ref<HTMLElement>()
const visible = ref(false)
const number = (i: number) => String(i + 1).padStart(2, '0')
function step(delta: number) {
  head.value = (head.value + delta + experiments.length) % experiments.length
}
let cleanup: (() => void) | undefined
onMounted(() => {
  let onScreen = false
  const update = () => { visible.value = onScreen && !document.hidden }
  const observer = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; update() })
  observer.observe(stage.value!)
  function onKey(e: KeyboardEvent) {
    if (!visible.value || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return
    const target = e.target as Element
    if (target.closest('input,select,textarea,[contenteditable=true],.instrument,dialog')) return
    if (target !== document.body && !target.closest('#lab')) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      step(e.key === 'ArrowRight' ? 1 : -1)
    }
  }
  document.addEventListener('keydown', onKey)
  document.addEventListener('visibilitychange', update)
  cleanup = () => {
    observer.disconnect()
    document.removeEventListener('keydown', onKey)
    document.removeEventListener('visibilitychange', update)
  }
})
onBeforeUnmount(() => cleanup?.())
</script>
<template>
  <div class="specimen-room">
    <div ref="stage" class="specimen-stage">
      <div class="specimen-heading" aria-live="polite">
        <p class="datum">{{ current.edition }}</p><h3>{{ current.title }}</h3>
      </div>
      <ExperimentCard v-for="(item, i) in experiments" :key="item.id" v-show="i === head"
        :item="item" :selected="i === head" :active="i === head && visible" />
      <p class="specimen-caption">{{ current.description }}</p>
    </div>
    <nav class="specimen-index" aria-label="科考标本目录">
      <span class="datum">{{ number(head) }} / {{ experiments.length }}</span>
      <label><span>标本目录</span><select v-model.number="head" aria-label="科考标本目录">
        <option v-for="(item,i) in experiments" :key="item.id" :value="i">{{ number(i) }} · {{ item.title }}</option>
      </select></label>
      <button type="button" aria-label="上一件标本" @click="step(-1)">←</button>
      <button type="button" aria-label="下一件标本" @click="step(1)">→</button>
    </nav>
  </div>
</template>
