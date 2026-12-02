<script setup lang="ts">
import { ref, watch } from 'vue'
import type { Experiment } from './registry'
import { pose } from './deckMotion'
const props = defineProps<{
  item: Experiment
  number: string
  rank: number
  active: boolean
  arriving: boolean
  departing: boolean
}>()
defineEmits<{ select: [] }>()
const visited = ref(false)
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
    :aria-hidden="rank >= 5"
    :style="{
      transform: pose(Math.min(rank, 4)),
      '--layer': Math.min(rank, 5),
      '--ink': item.ink,
    }"
  >
    <header class="plate-heading">
      <span class="plate-edition">{{ number }} <i /> {{ item.edition }}</span>
      <h3>{{ item.title }}</h3>
    </header>
    <div v-show="rank === 0 || arriving" class="instrument" :inert="!active">
      <component v-if="visited" :is="item.component" :active="active" />
    </div>
    <button
      v-show="rank !== 0 || departing"
      type="button"
      class="plate-cover"
      :tabindex="rank < 5 ? 0 : -1"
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
