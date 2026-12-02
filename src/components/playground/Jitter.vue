<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { selectionDemo } from './selectionDemo'
const props = defineProps<{ active: boolean }>()
// 2. Jitter.video Camera Reveal Sequence
type JitterPhase = 'idle' | 'cursor' | 'press' | 'focus' | 'live'
const jitterStep = ref<JitterPhase>('idle')
const jitterTimers: ReturnType<typeof setTimeout>[] = []

function clearJitterTimers() {
  while (jitterTimers.length) {
    clearTimeout(jitterTimers.pop())
  }
}

function playJitter() {
  clearJitterTimers()
  jitterStep.value = 'cursor'
  jitterTimers.push(
    setTimeout(() => {
      jitterStep.value = 'press'
    }, 480),
  )
  jitterTimers.push(
    setTimeout(() => {
      jitterStep.value = 'focus'
    }, 780),
  )
  jitterTimers.push(
    setTimeout(() => {
      jitterStep.value = 'live'
    }, 1500),
  )
  jitterTimers.push(
    setTimeout(() => {
      jitterStep.value = 'idle'
    }, 3100),
  )
}

const jitterProgress = computed(() => {
  if (jitterStep.value === 'live') return 1
  if (jitterStep.value === 'focus') return 0.94
  if (jitterStep.value === 'press') return 0.34
  return 0.18
})

const jitterTrackIndex = computed(() => {
  if (jitterStep.value === 'live') return 3
  if (jitterStep.value === 'focus') return 2
  if (jitterStep.value === 'cursor' || jitterStep.value === 'press') return 1
  return 0
})

function stopPlayback() {
  clearJitterTimers()
  jitterStep.value = 'idle'
}
const demo = inject(selectionDemo)!
watch(
  demo,
  (enabled, _, cleanup) => {
    if (!enabled) return
    const timer = setTimeout(playJitter, 280)
    cleanup(() => {
      clearTimeout(timer)
      stopPlayback()
    })
  },
  { immediate: true, flush: 'sync' },
)
watch(
  () => props.active,
  (active, _, cleanup) => {
    if (active) cleanup(stopPlayback)
  },
  { immediate: true },
)
</script>
<template>
  <div class="toy-card">
    <div class="lab-head">
      <span class="lab-tag">02 · Jitter 运镜实验</span>
      <button
        type="button"
        class="mini-pill-btn accent"
        :disabled="jitterStep !== 'idle'"
        @click.stop="playJitter()"
      >
        {{ jitterStep === 'idle' ? '▶ 播放运镜' : '● 运镜中…' }}
      </button>
    </div>

    <div class="jitter-box">
      <div class="jitter-camera" :class="`phase-${jitterStep}`">
        <div class="jitter-mock" :class="`phase-${jitterStep}`">
          <div class="jm-row">
            <span class="jm-domain">
              <i class="jm-dot" :class="{ live: jitterStep === 'live' }" />
              <strong>github.io</strong>
            </span>
            <span
              class="jm-tag"
              :class="{
                live: jitterStep === 'live',
                pressed: jitterStep === 'press',
              }"
            >
              {{
                jitterStep === 'live'
                  ? 'Live ✓'
                  : jitterStep === 'focus'
                    ? 'Deploying…'
                    : 'Deploy'
              }}
            </span>
          </div>
          <div class="jm-bar">
            <div
              class="jm-fill"
              :class="{ live: jitterStep === 'live' }"
              :style="{ transform: `scale3d(${jitterProgress}, 1, 1)` }"
            />
          </div>
          <div class="jm-meta">
            <span>main · pages</span>
            <span>{{ Math.round(jitterProgress * 100) }}%</span>
          </div>
        </div>

        <!-- Virtual Cursor + Click Ripple -->
        <div
          class="jitter-cursor"
          :class="`phase-${jitterStep}`"
          aria-hidden="true"
        >
          <span class="cursor-ripple" />
          <svg width="16" height="18" viewBox="0 0 16 18" fill="none">
            <path
              d="M2.2 1.6L14 9.5L8.7 10.6L6.3 15.8L2.2 1.6Z"
              fill="#f5efe6"
              stroke="#171615"
              stroke-width="1.4"
              stroke-linejoin="round"
            />
          </svg>
        </div>
      </div>

      <!-- 3-Segment Camera Timeline -->
      <div class="jitter-timeline" aria-hidden="true">
        <span :class="{ on: jitterTrackIndex >= 1 }">01 Cursor</span>
        <span :class="{ on: jitterTrackIndex >= 2 }">02 Focus</span>
        <span :class="{ on: jitterTrackIndex >= 3 }">03 Live</span>
      </div>
    </div>

    <p class="lab-note">
      切光即自动播放：虚拟光标点击 → 推近聚焦跑满进度 → 标签形变 Live ✓ 复位。
    </p>
  </div>
</template>
