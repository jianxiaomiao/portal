<script setup lang="ts">
import { vArrive } from '../arrive'
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import NightPost from './NightPost.vue'
import AbyssChapter from './abyss/AbyssChapter.vue'

type ToyId = 'postcard' | 'jitter' | 'scrub'

const toys: { id: ToyId; num: string; label: string }[] = [
  { id: 'postcard', num: '01', label: '霜镇夜邮' },
  { id: 'jitter', num: '02', label: 'Jitter 运镜' },
  { id: 'scrub', num: '03', label: '昼夜帧驱动' },
]

const activeToy = ref<ToyId>('postcard')
const stageRef = ref<HTMLElement | null>(null)
const rail = ref<HTMLElement>()
const slotRefs = ref<Partial<Record<ToyId, HTMLElement | null>>>({})
const spot = ref({ x: 320, y: 360, ready: false })

function setSlotRef(id: ToyId, el: unknown) {
  slotRefs.value[id] = el instanceof HTMLElement ? el : null
}

function measureSpotlight() {
  const stage = stageRef.value
  const target = slotRefs.value[activeToy.value]
  if (!stage || !target) return
  const sRect = stage.getBoundingClientRect()
  const tRect = target.getBoundingClientRect()
  spot.value = {
    x: Math.round(tRect.left - sRect.left + tRect.width / 2),
    y: Math.round(tRect.top - sRect.top + tRect.height / 2),
    ready: true,
  }
}

let autoPlayTimer: ReturnType<typeof setTimeout> | undefined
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

function revealSlot(id: ToyId) {
  const view = rail.value
  const card = slotRefs.value[id]
  if (!view || !card || view.scrollWidth <= view.clientWidth) return
  const left = view.scrollLeft + card.getBoundingClientRect().left - view.getBoundingClientRect().left
  view.scrollTo({ left: left - 5, behavior: 'instant' })
}

function syncRail() {
  const view = rail.value
  if (!view || view.scrollWidth <= view.clientWidth) return
  const left = view.getBoundingClientRect().left
  const nearest = toys.reduce((best, item) => {
    const distance = (id: ToyId) => Math.abs((slotRefs.value[id]?.getBoundingClientRect().left ?? left) - left)
    return distance(item.id) < distance(best.id) ? item : best
  })
  selectToy(nearest.id)
}

function selectToy(id: ToyId) {
  const changed = activeToy.value !== id
  activeToy.value = id
  if (changed) revealSlot(id)
  void nextTick(measureSpotlight)
  if (!changed) return
  clearTimeout(autoPlayTimer)
  if (id !== 'scrub') stopScrubAutoPlay()
  if (id === 'jitter') {
    autoPlayTimer = setTimeout(() => {
      playJitter()
    }, 340)
  } else if (id === 'scrub') {
    autoPlayTimer = setTimeout(() => {
      playScrubDemo()
    }, 280)
  }
}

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
  jitterTimers.push(setTimeout(() => { jitterStep.value = 'press' }, 480))
  jitterTimers.push(setTimeout(() => { jitterStep.value = 'focus' }, 780))
  jitterTimers.push(setTimeout(() => { jitterStep.value = 'live' }, 1500))
  jitterTimers.push(setTimeout(() => { jitterStep.value = 'idle' }, 3100))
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

// 3. Scroll-Scrub Day-to-Night Sky Light Frame Toy
const scrub = ref(34)
const frameLabel = computed(() => String(Math.round(scrub.value * 0.6)).padStart(2, '0'))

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
let burstTimer: ReturnType<typeof setTimeout> | undefined

function triggerLikeBurst() {
  if (!liked.value) {
    liked.value = true
    likes.value += 1
  }
  burstKey.value += 1
  bursting.value = true
  heartPopping.value = false
  requestAnimationFrame(() => {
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

let stageObserver: ResizeObserver | undefined

onMounted(() => {
  void nextTick(measureSpotlight)
  if (typeof ResizeObserver !== 'undefined' && stageRef.value) {
    stageObserver = new ResizeObserver(measureSpotlight)
    stageObserver.observe(stageRef.value)
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', measureSpotlight, { passive: true })
  }
})

onBeforeUnmount(() => {
  clearTimeout(autoPlayTimer)
  stopScrubAutoPlay()
  clearJitterTimers()
  clearTimeout(burstTimer)
  stageObserver?.disconnect()
  if (typeof window !== 'undefined') {
    window.removeEventListener('resize', measureSpotlight)
  }
})
</script>

<template>
  <AbyssChapter>
  <div ref="stageRef" class="darkroom-stage">
    <!-- Warm Circular Spotlight Beam (GPU translate3d) -->
    <div class="spotlight-layer" aria-hidden="true">
      <div
        class="spotlight-beam"
        :class="{ 'is-ready': spot.ready }"
        :style="{ transform: `translate3d(${spot.x}px, ${spot.y}px, 0)` }"
      >
        <div class="spot-outer" />
        <div class="spot-core" />
      </div>
    </div>

    <div class="pb-shell darkroom-inner">
      <!-- Top-Left Hero Typography + Top-Right Exhibit Selector -->
      <header v-arrive class="darkroom-head">
        <div class="darkroom-copy">
          <span class="darkroom-kicker">WHIMSICAL PLAYGROUND</span>
          <h2 class="darkroom-title ed-serif">奇思妙想实验室</h2>
          <p class="darkroom-sub">
            收留那些「不一定为了求职，但做出来特别开心」的动效玩具、小镇明信片与微交互实验。
          </p>
        </div>

        <nav class="exhibit-tabs" aria-label="切换实验聚光灯">
          <button
            v-for="item in toys"
            :key="item.id"
            type="button"
            class="exhibit-tab"
            :class="{ active: activeToy === item.id }"
            :aria-pressed="activeToy === item.id"
            @click="selectToy(item.id)"
          >
            <span class="tab-num">{{ item.num }}</span>
            <span class="tab-name">{{ item.label }}</span>
            <span class="tab-lamp" aria-hidden="true" />
          </button>
        </nav>
      </header>

      <!-- Three Exhibits on the Darkroom Table -->
      <div ref="rail" class="lab-grid" @scrollend="syncRail">
        <!-- 01 · Frostwick Night Postcard (Default Lit) -->
        <div
          :ref="(el) => setSlotRef('postcard', el)"
          class="exhibit-slot"
          :class="{ 'is-lit': activeToy === 'postcard', 'is-dimmed': activeToy !== 'postcard' }"
          @click="selectToy('postcard')"
        >
          <NightPost />
        </div>

        <!-- 02 · Jitter.video Product Reveal -->
        <div
          :ref="(el) => setSlotRef('jitter', el)"
          class="exhibit-slot"
          :class="{ 'is-lit': activeToy === 'jitter', 'is-dimmed': activeToy !== 'jitter' }"
          @click="selectToy('jitter')"
        >
          <div class="toy-card">
            <div class="lab-head">
              <span class="lab-tag">02 · Jitter 运镜实验</span>
              <button
                type="button"
                class="mini-pill-btn accent"
                :disabled="jitterStep !== 'idle'"
                @click.stop="selectToy('jitter'); playJitter()"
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
                    <span class="jm-tag" :class="{ live: jitterStep === 'live', pressed: jitterStep === 'press' }">
                      {{ jitterStep === 'live' ? 'Live ✓' : jitterStep === 'focus' ? 'Deploying…' : 'Deploy' }}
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
                <div class="jitter-cursor" :class="`phase-${jitterStep}`" aria-hidden="true">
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

            <p class="lab-note">切光即自动播放：虚拟光标点击 → 推近聚焦跑满进度 → 标签形变 Live ✓ 复位。</p>
          </div>
        </div>

        <!-- 03 · Scroll-Scrub Day-to-Night Frame & Starburst Like -->
        <div
          :ref="(el) => setSlotRef('scrub', el)"
          class="exhibit-slot"
          :class="{ 'is-lit': activeToy === 'scrub', 'is-dimmed': activeToy !== 'scrub' }"
          @click="selectToy('scrub')"
        >
          <div class="toy-card">
            <div class="lab-head">
              <span class="lab-tag">03 · 昼夜光影帧驱动</span>
              <button
                type="button"
                class="mini-pill-btn like-btn"
                :class="{ liked }"
                :aria-pressed="liked"
                @click.stop="selectToy('scrub'); toggleLike()"
              >
                <span class="like-heart" :class="{ pop: heartPopping }">
                  {{ liked ? '♥' : '♡' }}
                </span>
                <span class="like-count">{{ likes }}</span>
                <span v-if="bursting" :key="burstKey" class="spark-burst" aria-hidden="true">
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
                <div class="sky-stars" :style="{ opacity: nightOpacity }" aria-hidden="true" />
                <div class="celestial sun" :style="sunStyle" aria-hidden="true" />
                <div class="celestial moon" :style="moonStyle" aria-hidden="true" />
                <div class="sky-hud">
                  <span class="sky-phase">{{ skyPhaseLabel }}</span>
                  <strong>Frame {{ frameLabel }}/60</strong>
                </div>
              </div>
            </div>

            <label class="scrub-slider" @click.stop="selectToy('scrub')">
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
        </div>
      </div>
    </div>
  </div>
  </AbyssChapter>
</template>

<style scoped>
/* ==================== FULL-BLEED DARKROOM STAGE ==================== */
.darkroom-stage {
  position: sticky;
  top: 0;
  display: flex;
  align-items: flex-end;
  min-height: 100svh;
  padding: clamp(150px, 30svh, 330px) 0 clamp(32px, 5svh, 64px);
  color: #f3ede4;
  isolation: isolate;
  pointer-events: none;
}

.darkroom-inner { pointer-events: auto; }

@media (max-height: 610px) {
  .darkroom-stage {
    position: relative;
    min-height: 0;
    padding: 0;
  }
}

.spotlight-layer {
  position: absolute;
  inset: 0;
  overflow: clip;
  opacity: .43;
  pointer-events: none;
  z-index: 1;
}

.spotlight-beam {
  position: absolute;
  top: 0;
  left: 0;
  width: 0;
  height: 0;
  opacity: 0;
  transition:
    transform 0.68s var(--ease-settle),
    opacity 0.45s var(--ease-settle);
}

.spotlight-beam.is-ready {
  opacity: 1;
}

.spot-outer {
  position: absolute;
  width: 760px;
  height: 760px;
  left: -380px;
  top: -380px;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    rgba(255, 222, 168, 0.22) 0%,
    rgba(255, 204, 134, 0.09) 34%,
    rgba(255, 196, 120, 0.025) 58%,
    transparent 74%
  );
}

.spot-core {
  position: absolute;
  width: 440px;
  height: 440px;
  left: -220px;
  top: -220px;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    rgba(255, 236, 196, 0.24) 0%,
    rgba(255, 214, 152, 0.09) 48%,
    transparent 74%
  );
}

.darkroom-inner {
  position: relative;
  z-index: 2;
  width: min(1220px, calc(100% - clamp(40px, 7vw, 96px)));
  margin-inline: auto;
}

/* ==================== TOP-LEFT HERO COPY + EXHIBIT TABS ==================== */
.darkroom-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 28px;
  margin-bottom: clamp(36px, 4.5vw, 56px);
}

.darkroom-copy {
  text-shadow: 0 1px 5px #090c15, 0 2px 14px #090c15;
  max-width: 600px;
}

.darkroom-kicker {
  display: inline-block;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  letter-spacing: 0.18em;
  color: rgba(255, 224, 178, 0.64);
  margin-bottom: 12px;
}

.darkroom-title {
  margin: 0;
  font-size: clamp(34px, 4.4vw, 54px);
  font-weight: 500;
  line-height: 1.12;
  letter-spacing: -0.02em;
  color: #f7f1e7;
}

.darkroom-sub {
  margin: 14px 0 0;
  font-size: clamp(14px, 1.15vw, 15.5px);
  line-height: 1.7;
  color: #c4c0bf;
}

.exhibit-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.exhibit-tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border-radius: 999px;
  border: 1px solid rgba(255, 240, 214, 0.12);
  background: #1d202a;
  color: #c4c0bf;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: color .25s var(--ease-settle), background-color .25s var(--ease-settle), border-color .25s var(--ease-settle);
}

.exhibit-tab:hover {
  border-color: rgba(255, 228, 184, 0.3);
  color: #f7f1e7;
}

.exhibit-tab.active {
  border-color: rgba(255, 224, 172, 0.44);
  background: #34302b;
  color: #fff6e6;
}

.tab-num {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  opacity: 0.65;
}

.tab-lamp {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(255, 240, 214, 0.22);
  transition: background-color 0.28s var(--ease-settle), box-shadow 0.28s var(--ease-settle);
}

.exhibit-tab.active .tab-lamp {
  background: #ffd79a;
  box-shadow: 0 0 10px rgba(255, 215, 154, 0.9);
}

/* ==================== EXHIBITS GRID & DEPTH FOCUS ==================== */
.lab-grid {
  display: grid;
  grid-template-columns: 1.24fr 1fr 1fr;
  gap: 22px;
  align-items: stretch;
}

.exhibit-slot {
  position: relative;
  padding: 20px;
  border-radius: 22px;
  border: 1px solid rgba(255, 240, 214, 0.08);
  background: #202127;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  justify-content: center;
  transition:
    transform 0.48s var(--ease-settle),
    opacity 0.42s var(--ease-settle),
    border-color 0.42s var(--ease-settle),
    box-shadow 0.48s var(--ease-settle),
    filter 0.42s var(--ease-settle);
  backface-visibility: hidden;
}

.exhibit-slot.is-lit {
  opacity: 1;
  border-color: rgba(255, 224, 172, 0.3);
  background: #272628;
  box-shadow:
    0 24px 56px rgba(0, 0, 0, 0.42),
    inset 0 1px 0 rgba(255, 236, 200, 0.14);
  transform: translate3d(0, -4px, 0) scale3d(1.015, 1.015, 1);
  filter: none;
}

.exhibit-slot.is-dimmed {
  opacity: 1;
  filter: saturate(0.72);
  transform: translate3d(0, 0, 0) scale3d(0.99, 0.99, 1);
}

.exhibit-slot.is-dimmed:hover {
  opacity: 1;
  border-color: rgba(255, 224, 172, 0.2);
}

.toy-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.lab-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.lab-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 11px;
  border-radius: 999px;
  border: 1px solid rgba(255, 240, 214, 0.14);
  background: rgba(255, 248, 236, 0.06);
  color: #f3ede4;
  font-size: 12px;
  font-weight: 600;
}

.mini-pill-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid rgba(255, 240, 214, 0.2);
  background: rgba(255, 248, 236, 0.08);
  color: #f5efe6;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s var(--ease-settle), border-color 0.2s var(--ease-settle), color 0.2s var(--ease-settle), transform 0.2s var(--ease-settle), opacity 0.2s var(--ease-settle);
}

.mini-pill-btn:hover:not(:disabled) {
  background: #f5efe6;
  border-color: #f5efe6;
  color: #171615;
  transform: translate3d(0, -1px, 0);
}

.mini-pill-btn:active:not(:disabled) {
  transform: scale3d(0.96, 0.96, 1);
}

.mini-pill-btn:disabled {
  opacity: 0.65;
  cursor: default;
}

.mini-pill-btn.accent {
  background: rgba(255, 224, 172, 0.16);
  border-color: rgba(255, 224, 172, 0.34);
  color: #fff2dc;
}

.mini-pill-btn.accent:hover:not(:disabled) {
  background: #ffdca4;
  border-color: #ffdca4;
  color: #171615;
}

/* ==================== 02 · JITTER DARKROOM MONITOR ==================== */
.jitter-box {
  position: relative;
  height: 158px;
  border-radius: 14px;
  border: 1px solid rgba(255, 240, 214, 0.1);
  background: radial-gradient(circle at 50% 24%, #292725 0%, #1c1b19 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  overflow: hidden;
  padding: 14px 12px 10px;
}

.jitter-camera {
  position: relative;
  width: 204px;
  transition: transform 0.62s var(--ease-settle);
  transform: translate3d(0, 0, 0) scale3d(1, 1, 1);
  backface-visibility: hidden;
}

.jitter-camera.phase-focus {
  transform: translate3d(-4px, -3px, 0) scale3d(1.13, 1.13, 1) rotate(-1.2deg);
}

.jitter-camera.phase-live {
  transform: translate3d(0, -2px, 0) scale3d(1.06, 1.06, 1) rotate(0.4deg);
}

.jitter-mock {
  width: 100%;
  padding: 11px 13px;
  border-radius: 12px;
  border: 1px solid rgba(255, 240, 214, 0.12);
  background: #242220;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35);
  transition: border-color 0.35s var(--ease-settle), box-shadow 0.35s var(--ease-settle), background-color 0.35s var(--ease-settle);
}

.jitter-mock.phase-live {
  border-color: rgba(52, 211, 153, 0.48);
  background: #1d2a25;
  box-shadow: 0 10px 28px rgba(16, 185, 129, 0.18);
}

.jm-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  margin-bottom: 9px;
}

.jm-domain {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #f3ede4;
}

.jm-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: rgba(243, 237, 228, 0.35);
  transition: background-color 0.3s var(--ease-settle), box-shadow 0.3s var(--ease-settle);
}

.jm-dot.live {
  background: #34d399;
  box-shadow: 0 0 0 3px rgba(52, 211, 153, 0.24);
}

.jm-tag {
  padding: 2px 9px;
  border-radius: 999px;
  background: #f3ede4;
  color: #171615;
  font-size: 10.5px;
  font-weight: 700;
  transition: transform 0.22s var(--ease-settle), background-color 0.32s var(--ease-settle), color 0.32s var(--ease-settle);
}

.jm-tag.pressed {
  transform: scale3d(0.88, 0.88, 1);
}

.jm-tag.live {
  background: #10b981;
  color: #ffffff;
  transform: scale3d(1.06, 1.06, 1);
}

.jm-bar {
  height: 6px;
  border-radius: 999px;
  background: rgba(255, 240, 214, 0.12);
  overflow: hidden;
}

.jm-fill {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #818cf8, #a5b4fc);
  transform-origin: left center;
  transition: transform 0.62s var(--ease-settle), background 0.3s var(--ease-settle);
}

.jm-fill.live {
  background: linear-gradient(90deg, #10b981, #34d399);
}

.jm-meta {
  display: flex;
  justify-content: space-between;
  margin-top: 7px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10px;
  color: rgba(243, 237, 228, 0.5);
}

.jitter-cursor {
  position: absolute;
  top: 15px;
  right: 26px;
  pointer-events: none;
  opacity: 0;
  transform: translate3d(52px, 42px, 0) scale3d(0.9, 0.9, 1);
  transition: transform 0.44s var(--ease-settle), opacity 0.24s var(--ease-settle);
}

.jitter-cursor.phase-cursor {
  opacity: 1;
  transform: translate3d(4px, 6px, 0) scale3d(1, 1, 1);
}

.jitter-cursor.phase-press {
  opacity: 1;
  transform: translate3d(2px, 8px, 0) scale3d(0.84, 0.84, 1);
}

.jitter-cursor.phase-focus,
.jitter-cursor.phase-live {
  opacity: 0;
  transform: translate3d(28px, 32px, 0) scale3d(0.85, 0.85, 1);
}

.cursor-ripple {
  position: absolute;
  top: -5px;
  left: -5px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 1.5px solid rgba(255, 224, 172, 0.82);
  opacity: 0;
  transform: scale3d(0.4, 0.4, 1);
}

.jitter-cursor.phase-press .cursor-ripple {
  animation: cursor-ping 360ms var(--ease-settle) forwards;
}

@keyframes cursor-ping {
  0% { opacity: 0.9; transform: scale3d(0.4, 0.4, 1); }
  100% { opacity: 0; transform: scale3d(2.2, 2.2, 1); }
}

.jitter-timeline {
  display: flex;
  align-items: center;
  gap: 12px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10px;
  color: rgba(243, 237, 228, 0.34);
}

.jitter-timeline span {
  transition: color 0.28s var(--ease-settle);
}

.jitter-timeline span.on {
  color: #ffd79a;
}

/* ==================== 03 · DAY-TO-NIGHT SKY SCRUB & STARBURST ==================== */
.like-btn.liked {
  border-color: rgba(244, 63, 94, 0.45);
  background: rgba(244, 63, 94, 0.16);
  color: #fda4af;
}

.like-heart {
  display: inline-block;
  font-size: 13px;
  line-height: 1;
  transition: transform 0.25s var(--ease-settle);
}

.like-heart.pop {
  animation: heart-pop 420ms var(--ease-settle);
}

@keyframes heart-pop {
  0% { transform: scale3d(0.7, 0.7, 1); }
  45% { transform: scale3d(1.38, 1.38, 1); }
  75% { transform: scale3d(0.92, 0.92, 1); }
  100% { transform: scale3d(1, 1, 1); }
}

.spark-burst {
  position: absolute;
  left: 16px;
  top: 50%;
  width: 0;
  height: 0;
  pointer-events: none;
}

.spark {
  position: absolute;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #fb7185;
  transform: translate3d(-50%, -50%, 0);
  animation: spark-fly 560ms var(--ease-settle) forwards;
}

.spark:nth-child(2n) { background: #fcd34d; width: 4px; height: 4px; }
.spark:nth-child(3n) { background: #93c5fd; }

@keyframes spark-fly {
  0% {
    opacity: 1;
    transform: rotate(var(--deg)) translate3d(0, 0, 0) scale3d(1, 1, 1);
  }
  70% { opacity: 1; }
  100% {
    opacity: 0;
    transform: rotate(var(--deg)) translate3d(24px, 0, 0) scale3d(0.2, 0.2, 1);
  }
}

.scrub-stage {
  position: relative;
  height: 136px;
  border-radius: 14px;
  border: 1px solid rgba(255, 240, 214, 0.1);
  background: #1c1b19;
  display: grid;
  place-items: center;
  overflow: hidden;
  padding: 12px;
}

.sky-frame-card {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 11px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.22);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.36);
  backface-visibility: hidden;
}

.sky-layer {
  position: absolute;
  inset: 0;
}

.sky-layer.day {
  background: linear-gradient(160deg, #7db9d8 0%, #c6e2ed 58%, #f2e4cc 100%);
}

.sky-layer.dusk {
  background: linear-gradient(160deg, #3b4f74 0%, #b56d6b 55%, #f0b07a 100%);
}

.sky-layer.night {
  background: linear-gradient(160deg, #0f172a 0%, #1e2948 56%, #2f3b5c 100%);
}

.sky-stars {
  position: absolute;
  inset: 0;
  background-image:
    radial-gradient(1.5px 1.5px at 18% 24%, #fff 80%, transparent),
    radial-gradient(1px 1px at 42% 18%, #fff 80%, transparent),
    radial-gradient(1.5px 1.5px at 72% 28%, #fff 80%, transparent),
    radial-gradient(1px 1px at 84% 16%, #fff 80%, transparent),
    radial-gradient(1px 1px at 56% 36%, #fff 80%, transparent);
}

.celestial {
  position: absolute;
  left: 50%;
  top: 42%;
  border-radius: 50%;
}

.celestial.sun {
  width: 30px;
  height: 30px;
  margin-left: -15px;
  margin-top: -15px;
  background: radial-gradient(circle, #fff8dc 0%, #ffd27d 68%, rgba(255, 196, 110, 0) 100%);
  box-shadow: 0 0 22px rgba(255, 224, 150, 0.85);
}

.celestial.moon {
  width: 24px;
  height: 24px;
  margin-left: -12px;
  margin-top: -12px;
  background: #f8f4e3;
  box-shadow: 0 0 18px rgba(248, 244, 227, 0.55);
}

.celestial.moon::after {
  content: '';
  position: absolute;
  top: -3px;
  right: -4px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #1b243f;
}

.sky-hud {
  position: absolute;
  inset: auto 10px 8px 10px;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 5px 10px;
  border-radius: 8px;
  background: rgba(15, 18, 24, 0.42);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #ffffff;
}

.sky-phase {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 9.5px;
  letter-spacing: 0.14em;
  opacity: 0.78;
}

.sky-hud strong {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  font-weight: 700;
}

.scrub-slider {
  display: flex;
  flex-direction: column;
  gap: 7px;
  font-size: 12px;
  font-weight: 500;
  color: rgba(243, 237, 228, 0.78);
}

.scrub-slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.scrub-pct {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  color: #ffd79a;
}

.scrub-slider input {
  width: 100%;
  accent-color: #ffd79a;
  cursor: pointer;
}

.lab-note {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: #c4c0bf;
}

@media (max-width: 1020px) {
  .darkroom-stage { padding: 110px 0 clamp(12px, 2.8svh, 30px); }
  .darkroom-head { gap: 12px; margin-bottom: 10px; }
  .darkroom-sub { margin-top: 6px; }
  .darkroom-kicker { margin-bottom: 6px; }
  .darkroom-inner { max-width: 700px; }
  .lab-grid {
    display: grid;
    grid-auto-flow: column;
    grid-template-columns: none;
    grid-auto-columns: 94%;
    gap: 13px;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scroll-snap-type: x mandatory;
    scroll-padding-inline: 5px;
    padding: 7px 5px 9px;
    scrollbar-width: thin;
    scrollbar-color: #675e54 transparent;
  }
  .exhibit-slot { min-width: 0; scroll-snap-align: start; padding: 15px; }
  .exhibit-slot.is-lit { transform: none; }
  .exhibit-tab { font-size: 11.5px; gap: 5px; padding: 6px 9px; }
  .exhibit-tabs { gap: 5px; }
  .tab-lamp { width: 4px; height: 4px; }
  .darkroom-stage:before {
    content: ''; position: absolute; inset: 36% 0 0;
    background: linear-gradient(transparent, #090c17db 33%, #090c17e8 82%, transparent);
    z-index: -1;
  }
}
</style>
