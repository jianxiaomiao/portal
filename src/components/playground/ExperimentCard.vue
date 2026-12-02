<script setup lang="ts">
import { provide, ref, watch } from 'vue'
import type { Experiment } from './registry'
import { selectionDemo } from './selectionDemo'
const props = defineProps<{ item: Experiment; selected: boolean; active: boolean }>()
const visited = ref(false)
const demo = ref(false)
provide(selectionDemo, demo)
let played = false
watch(() => [props.active, props.selected], ([active, selected]) => {
  if (!selected) played = false
  if (!active) demo.value = false
  else if (!played) {
    visited.value = true
    played = true
    demo.value = true
  }
}, { immediate: true })
</script>
<template>
  <div class="instrument" :data-id="item.id" :data-running="active" :inert="!active"
    @pointerdown.capture="demo = false" @keydown.capture="demo = false" @click.capture="demo = false"
    @pointermove.capture="item.id === 'type' && ($event.movementX || $event.movementY) && (demo = false)">
    <component v-if="visited" :is="item.component" :active="active" />
  </div>
</template>
