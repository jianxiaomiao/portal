<script setup lang="ts">
import { vArrive } from '../arrive'
import { ref } from 'vue'
import NightPost from './NightPost.vue'

const jitterStep = ref<'idle' | 'focus' | 'done'>('idle')
function playJitter() {
  jitterStep.value = 'focus'
  setTimeout(() => {
    jitterStep.value = 'done'
  }, 650)
  setTimeout(() => {
    jitterStep.value = 'idle'
  }, 2300)
}

// 3. Scroll-Scrub Frame Toy
const scrub = ref(42)

// 4. Lottie-style Micro-interaction Likes
const likes = ref(128)
const liked = ref(false)
function toggleLike() {
  liked.value = !liked.value
  likes.value += liked.value ? 1 : -1
}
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
      <NightPost />

      <!-- Toy 2: Jitter Product Reveal -->
      <div v-arrive class="pb-card pb-card-hover lab-card jitter-card">
        <div class="lab-head">
          <span class="pb-pill">🎬 Jitter 运镜实验</span>
          <button type="button" class="mini-pill-btn orange" @click="playJitter">
            ▶ 播放聚焦
          </button>
        </div>
        <div class="jitter-box">
          <div class="jitter-mock" :class="jitterStep">
            <div class="jm-row">
              <strong>github.io</strong>
              <span class="jm-tag">{{ jitterStep === 'done' ? 'Live ✓' : 'Ready' }}</span>
            </div>
            <div class="jm-bar">
              <div class="jm-fill" :style="{ width: jitterStep === 'done' ? '100%' : jitterStep === 'focus' ? '62%' : '22%' }" />
            </div>
          </div>
        </div>
        <p class="lab-note">模拟 Jitter.video 的镜头推拉 + 弹簧状态变形，用来做产品卖点微动效。</p>
      </div>

      <!-- Toy 3: Scroll-Scrub & Lottie Micro-interaction -->
      <div v-arrive class="pb-card pb-card-hover lab-card scrub-card">
        <div class="lab-head">
          <span class="pb-pill">✨ 微交互 &amp; 帧驱动</span>
          <button type="button" class="mini-pill-btn" @click="toggleLike">
            {{ liked ? '❤️' : '🤍' }} {{ likes }}
          </button>
        </div>

        <div class="scrub-stage">
          <div
            class="scrub-cube"
            :style="{
              transform: `translateX(${(scrub - 50) * 1.1}px) rotate(${(scrub - 50) * 0.35}deg) scale(${0.92 + scrub * 0.0022})`,
            }"
          >
            Frame {{ Math.round(scrub * 0.6) }}/60
          </div>
        </div>

        <label class="scrub-slider">
          <span>拖动滑块模拟 Scroll-Scrub 驱动帧：{{ scrub }}%</span>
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
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.jitter-card { background: var(--pb-surface-lilac); }
.scrub-card { background: var(--pb-surface-mint); }

.lab-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.mini-pill-btn {
  padding: 4px 11px;
  border-radius: 999px;
  border: 2px solid #18181b;
  background: #ffffff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 2px 2px 0 #18181b;
}
.mini-pill-btn.orange {
  background: var(--pb-orange);
  color: #ffffff;
}

.jitter-box {
  height: 132px;
  border-radius: 16px;
  border: 2px solid #18181b;
  background: #ffffff;
  display: grid;
  place-items: center;
  overflow: hidden;
  padding: 12px;
}

.jitter-mock {
  width: 185px;
  padding: 12px;
  border-radius: 14px;
  border: 2px solid #18181b;
  background: var(--pb-surface-warm);
  box-shadow: 3px 3px 0 #18181b;
  transition: transform 0.6s var(--ease-bouncy);
}

.jitter-mock.focus {
  transform: scale(1.16) rotate(-2deg);
}
.jitter-mock.done {
  transform: scale(1.06) rotate(1deg);
  background: var(--pb-surface-mint);
}

.jm-row {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  margin-bottom: 8px;
}

.jm-tag {
  padding: 1px 7px;
  border-radius: 999px;
  background: #18181b;
  color: #ffffff;
  font-size: 10px;
  font-weight: 700;
}

.jm-bar {
  height: 8px;
  border-radius: 999px;
  background: #ffffff;
  border: 1.5px solid #18181b;
  overflow: hidden;
}

.jm-fill {
  height: 100%;
  background: var(--pb-indigo);
  transition: width 0.55s var(--ease-smooth);
}

.scrub-stage {
  height: 92px;
  border-radius: 16px;
  border: 2px solid #18181b;
  background: #ffffff;
  display: grid;
  place-items: center;
  overflow: hidden;
}

.scrub-cube {
  padding: 8px 14px;
  border-radius: 12px;
  border: 2px solid #18181b;
  background: var(--pb-orange);
  color: #ffffff;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  font-weight: 800;
  box-shadow: 3px 3px 0 #18181b;
}

.scrub-slider {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
}

.scrub-slider input {
  width: 100%;
  accent-color: var(--pb-orange);
  cursor: pointer;
}

.lab-note {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: #27272a;
}

@media (max-width: 900px) {
  .lab-grid {
    grid-template-columns: 1fr;
  }
}
</style>
