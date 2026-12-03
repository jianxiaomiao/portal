<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import NightPost from './NightPost.vue'

type ToyId = 'postcard' | 'jitter' | 'scrub'

const toys: { id: ToyId; num: string; label: string }[] = [
  { id: 'postcard', num: '01', label: '霜镇夜邮' },
  { id: 'jitter', num: '02', label: 'Jitter 运镜' },
  { id: 'scrub', num: '03', label: '昼夜帧驱动' },
]

const prints = import.meta.env.BASE_URL + 'postcards/'
const activeToy = ref<ToyId>('postcard')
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

function selectToy(id: ToyId) {
  const changed = activeToy.value !== id
  activeToy.value = id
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

onBeforeUnmount(() => {
  clearTimeout(autoPlayTimer)
  stopScrubAutoPlay()
  clearJitterTimers()
  clearTimeout(burstTimer)
})
</script>

<template>
  <header class="archive-title"><div><small>03 / DARKROOM</small><h2 id="trial-title">暗房灯箱底片盘</h2></div><span>{{toys.find(t=>t.id===activeToy)?.num}} / 03</span></header>
  <section id="lab" class="darkroom-stage" aria-label="暗房实验">
        <nav class="exhibit-tabs" aria-label="选择暗房底片">
          <button
            v-for="item in toys"
            :key="item.id"
            type="button"
            class="exhibit-tab"
            :class="{ active: activeToy === item.id }"
            :aria-pressed="activeToy === item.id"
            @click="selectToy(item.id)"
          >
            <span class="negative-preview" :class="item.id" aria-hidden="true">
              <img v-if="item.id !== 'jitter'" alt="" :src="prints + (item.id === 'postcard' ? 'quay-night.webp' : 'market-dusk.webp')" />
              <i v-else></i>
            </span>
            <span class="tab-num">{{ item.num }}</span>
            <span class="tab-name">{{ item.label }}</span>
            <span class="tab-lamp" aria-hidden="true" />
          </button>
        </nav>


      <!-- Three Exhibits on the Darkroom Table -->
      <div class="lab-grid" data-paper-scroll>
        <!-- 01 · Frostwick Night Postcard (Default Lit) -->
        <div
          v-show="activeToy === 'postcard'"
          class="exhibit-slot"
          @click="selectToy('postcard')"
        >
          <NightPost />
        </div>

        <!-- 02 · Jitter.video Product Reveal -->
        <div
          v-show="activeToy === 'jitter'"
          class="exhibit-slot"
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
          v-show="activeToy === 'scrub'"
          class="exhibit-slot"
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
  </section>
</template>

<style scoped>
.darkroom-stage {min-height:0;display:flex;flex:1 1 auto;flex-direction:column;gap:16px}
.exhibit-tabs {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;border-block:1px solid #736e5e;padding:8px 0}
.exhibit-tab {position:relative;display:grid;gap:4px;align-content:center;padding:9px 12px;text-align:left;background:#242e2d;border:1px solid #485351;color:#beccc5}
.exhibit-tab.active {background:#323a34;color:#fff1d6;border-color:#ac7659}
.negative-preview {grid-column:1 / -1;display:grid;place-items:center;overflow:hidden;height:32px;background:#18211f;border:1px solid #5c635a}
.negative-preview img {display:block;width:100%;height:100%;object-fit:cover;object-position:center 54%;filter:saturate(.65)}
.negative-preview.jitter i {width:38px;height:19px;border:1px solid #c5c6af;box-shadow:3px 2px #5a6659;background:linear-gradient(90deg,#d38b65 65%,#424c44 65%) center / 78% 2px no-repeat}
.exhibit-tab {grid-template-columns:auto 1fr;column-gap:7px;align-items:baseline}
.tab-lamp {pointer-events:none}
.tab-num,.lab-tag {font:10px/1.5 ui-monospace,monospace;letter-spacing:.1em}
.tab-num {color:#c7bba8}.tab-name {font-size:13px}.tab-lamp {position:absolute;right:9px;top:10px;width:5px;aspect-ratio:1;border:1px solid #908b76;border-radius:50%}
.active .tab-lamp {background:#e17248;box-shadow:0 0 6px #d9532f}
.lab-grid {min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#726e61 transparent}
.exhibit-slot {position:relative;padding:17px 20px 17px 30px;background:linear-gradient(90deg,#141d1c 18px,#33413c 19px,#202b29 20px,#202a28);border:1px solid #515851;box-shadow:inset 0 1px #a19a7b38}
.exhibit-slot::before {content:"";position:absolute;inset:7px auto 7px 5px;width:8px;background:repeating-linear-gradient(0deg,#847f69 0 4px,transparent 4px 15px);opacity:.7;pointer-events:none}
@media(max-width:780px){.darkroom-stage{gap:8px}.exhibit-tabs{padding:5px 0}.exhibit-tab{padding:5px 7px}.exhibit-slot{padding:11px 9px 12px 21px}.exhibit-slot::before{width:5px}}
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
  transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;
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
  transition: transform 0.62s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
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
  transition: border-color 0.35s ease, box-shadow 0.35s ease, background-color 0.35s ease;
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
  transition: background-color 0.3s ease, box-shadow 0.3s ease;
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
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.32s ease, color 0.32s ease;
  will-change: transform;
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
  transition: transform 0.62s cubic-bezier(0.22, 1, 0.36, 1), background 0.3s ease;
  will-change: transform;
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
  transition: transform 0.44s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease;
  will-change: transform, opacity;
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
  animation: cursor-ping 360ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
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
  transition: color 0.28s ease;
}

.jitter-timeline span.on {
  color: #e9a184;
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
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}

.like-heart.pop {
  animation: heart-pop 420ms cubic-bezier(0.22, 1, 0.36, 1);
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
  animation: spark-fly 560ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
  will-change: transform, opacity;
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
  will-change: transform;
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
  will-change: transform, opacity;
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
  color: #e9a184;
}

.scrub-slider input {
  width: 100%;
  accent-color: #d9532f;
  cursor: pointer;
}

.lab-note {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: rgba(243, 237, 228, 0.62);
}

</style>
