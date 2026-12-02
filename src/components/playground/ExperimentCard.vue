<script setup lang="ts">
import { provide, ref, watch } from 'vue'
import type { Experiment } from './registry'
import { selectionDemo } from './selectionDemo'
import { pose } from './deckMotion'
const props = defineProps<{
  item: Experiment
  number: string
  destinationRank: number
  rank: number
  active: boolean
  arriving: boolean
  departing: boolean
}>()
defineEmits<{ select: [] }>()
const visited = ref(false)
const demo = ref(false)
provide(selectionDemo, demo)
let played = false
watch(
  [() => props.active, () => props.rank],
  ([active, rank]) => {
    if (rank !== 0) played = false
    if (!active) demo.value = false
    else if (!played) {
      played = true
      demo.value = true
    }
  },
  { immediate: true },
)
function takeOver() {
  demo.value = false
}
watch(
  () => props.active || props.arriving,
  (active) => {
    if (active) visited.value = true
  },
  { immediate: true },
)
</script>
<template>
  <article
    class="plate"
    :class="{ front: rank === 0, arriving, departing }"
    :data-id="item.id"
    :data-rank="rank"
    :data-running="active"
    :style="{
      transform: pose(rank),
      '--layer': rank,
      '--rank-shift': rank - destinationRank,
      '--ink': item.ink,
    }"
  >
    <header class="plate-heading">
      <span class="plate-edition">{{ number }} <i /> {{ item.edition }}</span>
      <h3>{{ item.title }}</h3>
    </header>
    <div
      v-show="rank === 0 || arriving"
      class="instrument"
      @pointerdown.capture="takeOver"
      @keydown.capture="takeOver"
      @click.capture="takeOver"
      @pointermove.capture="
        item.id === 'type' &&
        ($event.movementX || $event.movementY) &&
        takeOver()
      "
      :inert="!active"
    >
      <component v-if="visited" :is="item.component" :active="active" />
    </div>
    <button
      v-show="rank !== 0 || departing"
      type="button"
      class="plate-cover"
      :tabindex="departing ? -1 : 0"
      :aria-label="'选择' + item.title"
      @click="$emit('select')"
    >
      <span>{{ item.edition }}</span
      ><svg viewBox="0 0 100 70" fill="none" stroke="currentColor">
        <path :d="item.engraving" />
      </svg>
      <strong>{{ item.title }}</strong
      ><small>{{ number }}</small>
    </button>
  </article>
</template>
