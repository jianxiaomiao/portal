<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { selectionDemo } from './selectionDemo'
const props = defineProps<{ active: boolean }>()
let scrubRaf = 0

function stopScrubAutoPlay() {
  if (scrubRaf) {
    cancelAnimationFrame(scrubRaf)
    scrubRaf = 0
  }
}

function playScrubDemo() {
  stopScrubAutoPlay()
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced) {
    scrub.value = 100
    triggerLikeBurst()
    return
  }
  scrub.value = 0
  const duration = 1750
  const start = performance.now()
  function tick(now: number) {
    const t = Math.min(1, (now - start) / duration)
    // Cubic ease-in-out for smooth day -> dusk -> nightfall sweep
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
    scrub.value = Math.round(eased * 100)
    if (t < 1) {
      scrubRaf = requestAnimationFrame(tick)
    } else {
      scrubRaf = 0
      triggerLikeBurst()
    }
  }
  scrubRaf = requestAnimationFrame(tick)
}

// 3. Scroll-Scrub Day-to-Night Sky Light Frame Toy
const scrub = ref(34)
const frameLabel = computed(() =>
  String(Math.round(scrub.value * 0.6)).padStart(2, '0'),
)

const skyPhaseLabel = computed(() => {
  if (scrub.value < 35) return 'DAYLIGHT'
  if (scrub.value < 70) return 'DUSK'
  return 'NIGHTFALL'
})

const scrubCardStyle = computed(() => {
  const norm = (scrub.value - 50) / 50
  const ry = (norm * 14).toFixed(1)
  const rx = (-Math.abs(norm) * 5 + 2.5).toFixed(1)
  const sc = (0.97 + (scrub.value / 100) * 0.05).toFixed(3)
  return {
    transform: `perspective(720px) rotateY(${ry}deg) rotateX(${rx}deg) scale3d(${sc}, ${sc}, 1)`,
  }
})

const sunStyle = computed(() => {
  const t = scrub.value / 100
  const x = -28 + t * 56
  const y = -8 + t * 44
  const op = Math.max(0, 1 - t * 1.45)
  return {
    transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`,
    opacity: op.toFixed(2),
  }
})

const moonStyle = computed(() => {
  const t = scrub.value / 100
  const x = -22 + t * 46
  const y = 32 - t * 38
  const op = Math.max(0, (t - 0.42) * 1.8)
  return {
    transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`,
    opacity: Math.min(1, op).toFixed(2),
  }
})

const duskOpacity = computed(() => {
  const t = scrub.value / 100
  return Math.max(0, 1 - Math.abs(t - 0.5) * 2.4).toFixed(2)
})

const nightOpacity = computed(() => {
  const t = scrub.value / 100
  return Math.min(1, Math.max(0, (t - 0.35) * 1.6)).toFixed(2)
})

// 4. Lottie-style Micro-interaction Likes with Starburst
const likes = ref(128)
const liked = ref(false)
const burstKey = ref(0)
const bursting = ref(false)
const heartPopping = ref(false)
let burstFrame = 0
let burstTimer: ReturnType<typeof setTimeout> | undefined

function triggerLikeBurst() {
  if (!liked.value) {
    liked.value = true
    likes.value += 1
  }
  burstKey.value += 1
  bursting.value = true
  heartPopping.value = false
  cancelAnimationFrame(burstFrame)
  burstFrame = requestAnimationFrame(() => {
    heartPopping.value = true
  })
  clearTimeout(burstTimer)
  burstTimer = setTimeout(() => {
    bursting.value = false
    heartPopping.value = false
  }, 620)
}

function toggleLike() {
  if (!liked.value) {
    triggerLikeBurst()
  } else {
    liked.value = false
    likes.value -= 1
    bursting.value = false
    heartPopping.value = false
  }
}

const sparkAngles = [0, 45, 90, 135, 180, 225, 270, 315]

function stopPlayback() {
  stopScrubAutoPlay()
  clearTimeout(burstTimer)
  cancelAnimationFrame(burstFrame)
  bursting.value = false
  heartPopping.value = false
}
const demo = inject(selectionDemo)!
watch(
  demo,
  (enabled, _, cleanup) => {
    if (!enabled) return
    const timer = setTimeout(playScrubDemo, 280)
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
      <span class="lab-tag">03 · 昼夜光影帧驱动</span>
      <button
        type="button"
        class="mini-pill-btn like-btn"
        :class="{ liked }"
        :aria-pressed="liked"
        @click.stop="toggleLike()"
      >
        <span class="like-heart" :class="{ pop: heartPopping }">
          {{ liked ? '♥' : '♡' }}
        </span>
        <span class="like-count">{{ likes }}</span>
        <span
          v-if="bursting"
          :key="burstKey"
          class="spark-burst"
          aria-hidden="true"
        >
          <span
            v-for="(deg, i) in sparkAngles"
            :key="deg"
            class="spark"
            :style="{ '--deg': deg + 'deg', '--i': i }"
          />
        </span>
      </button>
    </div>

    <div class="scrub-stage">
      <div class="sky-frame-card" :style="scrubCardStyle">
        <div class="sky-layer day" />
        <div class="sky-layer dusk" :style="{ opacity: duskOpacity }" />
        <div class="sky-layer night" :style="{ opacity: nightOpacity }" />
        <div
          class="sky-stars"
          :style="{ opacity: nightOpacity }"
          aria-hidden="true"
        />
        <div class="celestial sun" :style="sunStyle" aria-hidden="true" />
        <div class="celestial moon" :style="moonStyle" aria-hidden="true" />
        <div class="sky-hud">
          <span class="sky-phase">{{ skyPhaseLabel }}</span>
          <strong>Frame {{ frameLabel }}/60</strong>
        </div>
      </div>
    </div>

    <label class="scrub-slider">
      <span class="scrub-slider-head">
        <span>拖动滑块模拟 Scroll-Scrub 昼夜关键帧</span>
        <span class="scrub-pct">{{ scrub }}%</span>
      </span>
      <input
        v-model.number="scrub"
        type="range"
        min="0"
        max="100"
        @pointerdown="stopScrubAutoPlay"
        @input="stopScrubAutoPlay"
      />
    </label>
  </div>
</template>
