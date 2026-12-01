<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { TownLoadProgress } from '../codeville/scene/model'

const SLOW_REVEAL_MS = 4500

const props = defineProps<{ load: TownLoadProgress; curtain?: boolean }>()
const emit = defineEmits<{ reveal: []; finished: [] }>()
const visible = ref(true)
const timedOut = ref(false)
let slowTimer: ReturnType<typeof setTimeout> | undefined

const progress = computed(() => (timedOut.value ? 100 : props.load.percent))
const displayLabel = computed(() =>
  timedOut.value && props.load.percent < 100
    ? '先逛展馆 · 3D 小镇后台加载中'
    : props.load.label,
)
const settled = computed(() => progress.value === 100)
const hundreds = computed(() => Math.floor(progress.value / 100))
const tens = computed(() => Math.floor(progress.value / 10) % 10)
const ones = computed(() => progress.value % 10)

onMounted(() => {
  if (props.load.percent >= 100) return
  slowTimer = setTimeout(() => {
    if (props.load.percent < 100) {
      timedOut.value = true
    }
  }, SLOW_REVEAL_MS)
})

onBeforeUnmount(() => {
  clearTimeout(slowTimer)
})

watch(settled, (ready, _, onCleanup) => {
  if (!ready) return
  clearTimeout(slowTimer)
  // Start the hold after Vue has committed the final digits to the screen.
  const holdMs = timedOut.value ? 650 : 1000
  let timer: ReturnType<typeof setTimeout>
  const frame = requestAnimationFrame(() => {
    timer = setTimeout(() => { visible.value = false }, holdMs)
  })
  onCleanup(() => { cancelAnimationFrame(frame); clearTimeout(timer) })
}, { flush: 'post', immediate: true })
</script>

<template>
  <Transition :name="curtain ? 'curtain' : 'entry'" @before-leave="emit('reveal')" @after-leave="emit('finished')">
    <div
      v-if="visible"
      class="preloader"
      @wheel.prevent
      :class="{ settled, curtain }"
      role="progressbar"
      aria-label="小镇加载进度"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="progress"
      :aria-valuetext="displayLabel + ' ' + progress + '%'"
    >
      <div class="preloader-inner">
        <!-- Vertical Rolling Digit Drums (00 -> 100) -->
        <div class="drum-row ed-serif" aria-hidden="true">
          <span class="drum-slot hundreds" :class="{ show: hundreds > 0 }">
            <span class="drum-strip" :style="{ transform: `translateY(-${hundreds * 50}%)` }">
              <span>0</span>
              <span>1</span>
            </span>
          </span>
          <span class="drum-slot">
            <span class="drum-strip" :style="{ transform: `translateY(-${tens * 10}%)` }">
              <span v-for="n in 10" :key="'t-' + n">{{ n - 1 }}</span>
            </span>
          </span>
          <span class="drum-slot">
            <span class="drum-strip" :style="{ transform: `translateY(-${ones * 10}%)` }">
              <span v-for="n in 10" :key="'o-' + n">{{ n - 1 }}</span>
            </span>
          </span>
        </div>

        <div class="preloader-track">
          <div class="preloader-bar" :style="{ width: progress + '%' }" />
        </div>

        <div class="preloader-label">
          {{ displayLabel }}
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.preloader {
  position: fixed;
  inset: 0;
  z-index: 200;
  background: #f6f0e5;
  color: #232120;
  display: grid;
  place-items: center;
}

@media (scripting: none) { .preloader { display: none; } }

.curtain { touch-action: none; }
.curtain-leave-active { transition: transform 880ms cubic-bezier(.76, 0, .24, 1); }
.curtain-leave-to { transform: translateY(-100%); }
@media (prefers-reduced-motion: reduce) {
  .curtain-leave-active { transition: opacity 160ms linear; }
  .curtain-leave-to { transform: none; opacity: 0; }
  .preloader .drum-strip { transition: none; }
}
.entry-leave-active { transition: opacity 320ms ease-out; }
.entry-leave-to { opacity: 0; }

.preloader-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.drum-row {
  display: inline-flex;
  align-items: center;
  font-size: clamp(60px, 8.5vw, 92px);
  line-height: 1.06;
  height: 1.06em;
  overflow: hidden;
  font-variant-numeric: tabular-nums;

}

/* Let the entire 100 remain legible for the full hold, including fast cached loads. */
.preloader.settled .drum-strip,
.preloader.settled .drum-slot.hundreds,
.preloader.settled .preloader-bar { transition: none; }

.drum-slot {
  position: relative;
  display: inline-block;
  height: 1.06em;
  width: 0.62em;
  overflow: hidden;
  text-align: center;
}

.drum-slot.hundreds {
  width: 0;
  opacity: 0;
  transition:
    width 0.38s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.32s ease;
}

.drum-slot.hundreds.show {
  width: 0.56em;
  opacity: 1;
}

.drum-strip {
  display: flex;
  flex-direction: column;
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}

.drum-strip span {
  display: block;
  height: 1.06em;
  line-height: 1.06em;
}

.preloader-track {
  width: 192px;
  height: 1px;
  background: rgba(35, 33, 32, 0.14);
  overflow: hidden;
}

.preloader-bar {
  height: 100%;
  background: #232120;
  transition: width 90ms linear;
}

.preloader-label {
  font-size: 11px;
  letter-spacing: 0.26em;
  color: rgba(35, 33, 32, 0.54);
  transition: color 0.35s ease, letter-spacing 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

.preloader.settled .preloader-label {
  color: #1b3442;
  letter-spacing: 0.3em;
}
</style>
