<script setup lang="ts">
import { vArrive } from '../arrive'
import { computed, onBeforeUnmount, ref } from 'vue'
import NightPost from './NightPost.vue'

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

// 3. Scroll-Scrub Multi-Layer Keyframe Toy
const scrub = ref(42)
const frameLabel = computed(() => String(Math.round(scrub.value * 0.6)).padStart(2, '0'))
const scrubCardStyle = computed(() => {
  const norm = (scrub.value - 50) / 50 // -1 .. 1
  const tx = (norm * 26).toFixed(1)
  const ry = (norm * 24).toFixed(1)
  const rx = (-Math.abs(norm) * 8 + 4).toFixed(1)
  const sc = (0.94 + (scrub.value / 100) * 0.14).toFixed(3)
  return {
    transform: `perspective(640px) translate3d(${tx}px, 0, 0) rotateY(${ry}deg) rotateX(${rx}deg) scale3d(${sc}, ${sc}, 1)`,
  }
})
const scrubHaloStyle = computed(() => {
  const norm = (scrub.value - 50) / 50
  const tx = (-norm * 36).toFixed(1)
  const sc = (0.85 + (scrub.value / 100) * 0.35).toFixed(3)
  return {
    transform: `translate3d(${tx}px, 0, 0) scale3d(${sc}, ${sc}, 1)`,
  }
})

// 4. Lottie-style Micro-interaction Likes with Starburst
const likes = ref(128)
const liked = ref(false)
const burstKey = ref(0)
const bursting = ref(false)
let burstTimer: ReturnType<typeof setTimeout> | undefined

function toggleLike() {
  liked.value = !liked.value
  likes.value += liked.value ? 1 : -1
  if (liked.value) {
    burstKey.value += 1
    bursting.value = true
    clearTimeout(burstTimer)
    burstTimer = setTimeout(() => {
      bursting.value = false
    }, 620)
  }
}

const sparkAngles = [0, 45, 90, 135, 180, 225, 270, 315]

onBeforeUnmount(() => {
  clearJitterTimers()
  clearTimeout(burstTimer)
})
</script>

<template>
  <section id="lab" class="pb-section pb-shell">
    <div v-arrive class="pb-section-head">
      <div>
        <span class="pb-kicker">04 · Whimsical Playground</span>
        <h2 class="pb-title">奇思妙想实验室</h2>
        <p class="pb-sub">
          收留那些「不一定为了求职，但做出来特别开心」的动效玩具、小镇明信片与微交互实验。
        </p>
      </div>
    </div>

    <div class="lab-grid">
      <!-- Toy 1: Frostwick Night Postcard -->
      <NightPost />

      <!-- Toy 2: Jitter.video Product Reveal -->
      <div v-arrive class="lab-card jitter-card">
        <div class="lab-head">
          <span class="lab-tag">🎬 Jitter 运镜实验</span>
          <button
            type="button"
            class="mini-pill-btn accent"
            :disabled="jitterStep !== 'idle'"
            @click="playJitter"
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
                <div class="jm-fill" :class="{ live: jitterStep === 'live' }" :style="{ transform: `scale3d(${jitterProgress}, 1, 1)` }" />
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
                  fill="#1f2428"
                  stroke="#ffffff"
                  stroke-width="1.4"
                  stroke-linejoin="round"
                />
              </svg>
            </div>
          </div>
        </div>

        <p class="lab-note">还原 Jitter.video 镜头语言：虚拟光标点击 → 推近聚焦跑满进度 → 标签形变 Live ✓ 复位。</p>
      </div>

      <!-- Toy 3: Scroll-Scrub & Lottie Micro-interaction -->
      <div v-arrive class="lab-card scrub-card">
        <div class="lab-head">
          <span class="lab-tag">✨ 微交互 &amp; 帧驱动</span>
          <button
            type="button"
            class="mini-pill-btn like-btn"
            :class="{ liked }"
            :aria-pressed="liked"
            @click="toggleLike"
          >
            <span class="like-heart" :class="{ pop: liked }">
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
          <div class="scrub-halo" :style="scrubHaloStyle" aria-hidden="true" />
          <div class="scrub-cube" :style="scrubCardStyle">
            <span class="scrub-badge">KEYFRAME</span>
            <strong>Frame {{ frameLabel }}/60</strong>
            <div class="scrub-mini-track">
              <span :style="{ transform: `scale3d(${Math.max(0.06, scrub / 100)}, 1, 1)` }" />
            </div>
          </div>
        </div>

        <label class="scrub-slider">
          <span class="scrub-slider-head">
            <span>拖动滑块模拟 Scroll-Scrub</span>
            <span class="scrub-pct">{{ scrub }}%</span>
          </span>
          <input v-model.number="scrub" type="range" min="0" max="100" />
        </label>
      </div>
    </div>
  </section>
</template>

<style scoped>
.lab-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.lab-card {
  padding: 20px;
  border-radius: 20px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #1f2428;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.18);
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.35s ease;
  will-change: transform;
}

.lab-card:hover {
  transform: translate3d(0, -3px, 0);
  box-shadow: 0 18px 36px rgba(0, 0, 0, 0.24);
}

.jitter-card { background: #f2eff7; }
.scrub-card { background: #edf5f1; }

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
  border: 1px solid rgba(31, 36, 40, 0.12);
  background: rgba(255, 255, 255, 0.78);
  color: #1f2428;
  font-size: 12px;
  font-weight: 650;
}

.mini-pill-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid rgba(31, 36, 40, 0.16);
  background: #ffffff;
  color: #1f2428;
  font-size: 12px;
  font-weight: 650;
  cursor: pointer;
  transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;
}

.mini-pill-btn:hover:not(:disabled) {
  transform: translate3d(0, -1px, 0);
  border-color: rgba(31, 36, 40, 0.34);
}

.mini-pill-btn:active:not(:disabled) {
  transform: scale3d(0.96, 0.96, 1);
}

.mini-pill-btn:disabled {
  opacity: 0.72;
  cursor: default;
}

.mini-pill-btn.accent {
  background: #232120;
  border-color: #232120;
  color: #ffffff;
}

.mini-pill-btn.accent:hover:not(:disabled) {
  background: #3a3634;
}

/* ==================== JITTER CAMERA REVEAL ==================== */
.jitter-box {
  position: relative;
  height: 142px;
  border-radius: 14px;
  border: 1px solid rgba(31, 36, 40, 0.1);
  background: radial-gradient(circle at 50% 0%, #ffffff 0%, #f6f4fa 100%);
  display: grid;
  place-items: center;
  overflow: hidden;
  padding: 12px;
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
  transform: translate3d(-4px, -4px, 0) scale3d(1.13, 1.13, 1) rotate(-1.2deg);
}

.jitter-camera.phase-live {
  transform: translate3d(0, -2px, 0) scale3d(1.06, 1.06, 1) rotate(0.4deg);
}

.jitter-mock {
  width: 100%;
  padding: 12px 13px;
  border-radius: 12px;
  border: 1px solid rgba(31, 36, 40, 0.12);
  background: #ffffff;
  box-shadow: 0 8px 20px rgba(31, 36, 40, 0.08);
  transition: border-color 0.35s ease, box-shadow 0.35s ease, background-color 0.35s ease;
}

.jitter-mock.phase-live {
  border-color: rgba(16, 185, 129, 0.42);
  background: #f5fcf9;
  box-shadow: 0 10px 24px rgba(16, 185, 129, 0.14);
}

.jm-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  margin-bottom: 10px;
}

.jm-domain {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #1f2428;
}

.jm-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #9ca3af;
  transition: background-color 0.3s ease, box-shadow 0.3s ease;
}

.jm-dot.live {
  background: #10b981;
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.22);
}

.jm-tag {
  padding: 2px 9px;
  border-radius: 999px;
  background: #1f2428;
  color: #ffffff;
  font-size: 10.5px;
  font-weight: 700;
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.32s ease;
  will-change: transform;
}

.jm-tag.pressed {
  transform: scale3d(0.88, 0.88, 1);
}

.jm-tag.live {
  background: #0f9d6e;
  transform: scale3d(1.06, 1.06, 1);
}

.jm-bar {
  height: 7px;
  border-radius: 999px;
  background: rgba(31, 36, 40, 0.08);
  overflow: hidden;
}

.jm-fill {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #5b6cf9, #7c89ff);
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
  margin-top: 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10px;
  color: #6b7280;
}

.jitter-cursor {
  position: absolute;
  top: 16px;
  right: 26px;
  pointer-events: none;
  opacity: 0;
  transform: translate3d(54px, 46px, 0) scale3d(0.9, 0.9, 1);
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
  border: 1.5px solid rgba(91, 108, 249, 0.7);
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

/* ==================== LOTTIE STARBURST LIKE & SCROLL-SCRUB ==================== */
.like-btn.liked {
  border-color: rgba(225, 29, 72, 0.28);
  background: #fff1f2;
  color: #be123c;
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
  background: #f43f5e;
  transform: translate3d(-50%, -50%, 0);
  animation: spark-fly 560ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
  will-change: transform, opacity;
}

.spark:nth-child(2n) { background: #f59e0b; width: 4px; height: 4px; }
.spark:nth-child(3n) { background: #6366f1; }

@keyframes spark-fly {
  0% {
    opacity: 1;
    transform: rotate(var(--deg)) translate3d(0, 0, 0) scale3d(1, 1, 1);
  }
  70% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: rotate(var(--deg)) translate3d(24px, 0, 0) scale3d(0.2, 0.2, 1);
  }
}

.scrub-stage {
  position: relative;
  height: 112px;
  border-radius: 14px;
  border: 1px solid rgba(31, 36, 40, 0.1);
  background: radial-gradient(circle at 50% 50%, #ffffff 0%, #f1f7f4 100%);
  display: grid;
  place-items: center;
  overflow: hidden;
}

.scrub-halo {
  position: absolute;
  width: 110px;
  height: 110px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(74, 134, 160, 0.22) 0%, transparent 70%);
  pointer-events: none;
  will-change: transform;
}

.scrub-cube {
  position: relative;
  width: 158px;
  padding: 10px 14px;
  border-radius: 12px;
  border: 1px solid rgba(31, 36, 40, 0.14);
  background: #1f2428;
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 5px;
  box-shadow: 0 10px 22px rgba(24, 32, 38, 0.22);
  will-change: transform;
  backface-visibility: hidden;
}

.scrub-badge {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 9px;
  letter-spacing: 0.14em;
  color: rgba(248, 250, 252, 0.56);
}

.scrub-cube strong {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.scrub-mini-track {
  height: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  overflow: hidden;
  margin-top: 2px;
}

.scrub-mini-track span {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  background: #67b7d1;
  transform-origin: left center;
  will-change: transform;
}

.scrub-slider {
  display: flex;
  flex-direction: column;
  gap: 7px;
  font-size: 12.5px;
  font-weight: 600;
  color: #2c3136;
}

.scrub-slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.scrub-pct {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  color: #4b5563;
}

.scrub-slider input {
  width: 100%;
  accent-color: #232120;
  cursor: pointer;
}

.lab-note {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: #3c4248;
}

@media (max-width: 900px) {
  .lab-grid {
    grid-template-columns: 1fr;
  }
}
</style>
