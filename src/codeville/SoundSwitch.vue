<script setup lang="ts">
import { ref } from 'vue'
import type { Soundscape } from './soundscape'
const props = defineProps<{ sound?: Soundscape; disabled?: boolean }>()
const on = ref(false)
async function toggle() {
  on.value = (await props.sound?.toggle()) ?? false
}
</script>
<template>
  <button type="button" class="sound-switch" :disabled="disabled || !sound"
    :aria-pressed="on" :aria-label="on ? '关闭小镇声音' : '开启小镇声音'"
    :title="on ? '关闭小镇声音' : '开启小镇声音'" @click="toggle">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
      <path d="M3 10h4l5-4v12l-5-4H3z"/>
      <path v-if="on" d="M16 8q5 4 0 8m2-11q8 7 0 14"/>
      <path v-else d="m16 9 5 6m0-6-5 6"/>
    </svg>
  </button>
</template>
<style scoped>
.sound-switch svg { width:17px; height:17px; display:block; }
</style>
