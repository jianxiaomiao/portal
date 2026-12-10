<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { publicBlueprintFiles as files } from '../publicFiles'

withDefaults(defineProps<{ label?: string; align?: 'start' | 'end' }>(), {
  label: '简历',
  align: 'start',
})

const details = ref<HTMLDetailsElement>()
const trigger = ref<HTMLElement>()

function close(restoreFocus = false) {
  if (!details.value?.open) return
  details.value.open = false
  if (restoreFocus) trigger.value?.focus({ preventScroll: true })
}

function dismissOutside(event: PointerEvent) {
  if (details.value && !event.composedPath().includes(details.value)) close()
}

onMounted(() => document.addEventListener('pointerdown', dismissOutside))
onUnmounted(() => document.removeEventListener('pointerdown', dismissOutside))
</script>

<template>
  <details ref="details" class="resume-menu" :class="{ 'align-end': align === 'end' }"
    @keydown.esc="close(true)">
    <summary ref="trigger" class="lb-nav-btn primary">
      {{ label }} <span class="caret" aria-hidden="true">▾</span>
    </summary>
    <ul class="resume-options">
      <li><a :href="files.backendResume" target="_blank" rel="noreferrer" @click="close(true)">Java 后端简历 ↗</a></li>
      <li><a :href="files.fullstackResume" target="_blank" rel="noreferrer" @click="close(true)">Java 全栈简历 ↗</a></li>
      <li><a :href="files.portfolio" :download="files.portfolioFilename" @click="close(true)">工程项目集 PDF · 5 页</a></li>
    </ul>
  </details>
</template>

<style scoped>
.resume-menu {
  position: relative;
  z-index: 31;
}
.resume-menu summary {
  list-style: none;
  cursor: pointer;
}
.resume-menu summary::-webkit-details-marker {
  display: none;
}
.resume-options {
  position: absolute;
  top: calc(100% + 7px);
  left: 0;
  width: max-content;
  min-width: 182px;
  max-width: calc(100vw - 32px);
  padding: 5px;
  margin: 0;
  list-style: none;
  border: 1px solid var(--lb-rule-strong);
  border-radius: 10px;
  background: #fcfbf7;
  box-shadow: 0 15px 32px rgba(18, 36, 29, 0.18);
  color: var(--lb-ink);
}
.align-end .resume-options {
  left: auto;
  right: 0;
}
.resume-options a {
  display: block;
  padding: 8px 10px;
  border-radius: 5px;
  color: inherit;
  font-size: 13px;
  text-decoration: none;
}
.resume-options a:hover,
.resume-options a:focus-visible {
  background: #e8eee6;
  color: #172a20;
}
.resume-menu[open] .caret {
  transform: rotate(180deg);
}
</style>
