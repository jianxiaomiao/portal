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
  return `${base}demos/webtsglxt/index.html`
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
      <span>正在唤醒原版 WebTsglxt 沉浸式书屋…</span>
    </div>

    <iframe
      ref="iframeRef"
      :key="frameKey"
      :src="demoSrc"
      title="WebTsglxt 原版沉浸式书屋"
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
  background: #e8f1ee;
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
  background: linear-gradient(135deg, #dff3ee, #c6e6dc);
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
  border: 2.5px solid rgba(30, 41, 59, 0.18);
  border-top-color: #1b3442;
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
