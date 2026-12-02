<script setup lang="ts">
import { computed, ref } from 'vue'
import { useIframePause } from './useIframePause'

const wrapRef = ref<HTMLElement | null>(null)
const iframeRef = ref<HTMLIFrameElement | null>(null)
const frameKey = ref(0)
const loaded = ref(false)

const { syncPauseState } = useIframePause(wrapRef, iframeRef)

const demoSrc = computed(() => {
  const base = import.meta.env.BASE_URL || '/'
  return `${base}demos/readfree/index.html`
})

function onFrameLoad() {
  loaded.value = true
  syncPauseState()
}

function reset() {
  loaded.value = false
  frameKey.value++
}

defineExpose({ reset })
</script>

<template>
  <div ref="wrapRef" class="live-wrap">
    <div v-if="!loaded" class="iframe-loading">
      <div class="spinner" />
      <span>正在唤醒原版 ReadFree 液态玻璃三栏桌面工作台…</span>
    </div>

    <iframe
      ref="iframeRef"
      :key="frameKey"
      :src="demoSrc"
      title="ReadFree 原版液态玻璃工作台"
      class="demo-iframe"
      loading="lazy"
      @load="onFrameLoad"
    />
  </div>
</template>

<style scoped>
.live-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  background: #f3f1ff;
}

.demo-iframe {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  background: transparent;
}

.iframe-loading {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: linear-gradient(135deg, #eef2ff, #f5f3ff);
  color: #1e293b;
  font-size: 13px;
  font-weight: 600;
  z-index: 1;
}

.iframe-loading > * {
  opacity: 0;
  animation: loading-reveal 0.28s var(--ease-settle) 0.55s forwards;
}

.spinner {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 2.5px solid rgba(79, 70, 229, 0.18);
  border-top-color: #3f4b6e;
  animation: loading-reveal 0.28s var(--ease-settle) 0.55s forwards, spin 0.8s linear 0.55s infinite;
}

@keyframes loading-reveal {
  to {
    opacity: 1;
  }
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
