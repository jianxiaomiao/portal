<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { clamp, useDrag, useFrames } from './interaction'
const props = defineProps<{ active: boolean }>()
const on = ref(false),
  liked = ref(false),
  dock = ref(0),
  choice = ref(0)
const names = ['雾', '露', '潮']
function spring(x: number) {
  return reactive({ x, v: 0, target: x })
}
const lever = spring(23),
  heart = spring(1),
  capsule = spring(28),
  selector = spring(25)
const springs = [lever, heart, capsule, selector],
  dragging = ref('')
const wake = useFrames(
  () => props.active,
  (dt) => {
    let moving = false
    for (const s of springs) {
      const steps = 3,
        sub = dt / steps
      for (let i = 0; i < steps; i++) {
        s.v += ((s.target - s.x) * 240 - s.v * 18) * sub
        s.x += s.v * sub
      }
      if (Math.abs(s.target - s.x) + Math.abs(s.v) > 0.015) moving = true
      else {
        s.x = s.target
        s.v = 0
      }
    }
    return moving
  },
)
function aim(s: ReturnType<typeof spring>, n: number) {
  s.target = n
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    s.x = n
    s.v = 0
  }
  wake()
}
function switchTo(v: boolean) {
  on.value = v
  aim(lever, v ? 99 : 23)
}
function love() {
  liked.value = !liked.value
  heart.x = 0.76
  heart.v = 5
  aim(heart, 1)
}
function attach(i: number) {
  dock.value = i
  aim(capsule, i ? 94 : 28)
}
function choose(i: number) {
  choice.value = i
  aim(selector, 25 + i * 36)
}
function dragMechanism(kind: 'lever' | 'capsule') {
  let origin = 0,
    width = 1,
    previous = 0
  const s = kind === 'lever' ? lever : capsule
  return useDrag(
    () => props.active,
    (e) => {
      const dx = ((e.clientX - origin) * 122) / width
      aim(s, clamp(previous + dx, 21, 101))
    },
    (released) => {
      const tapped = Math.abs(s.target - previous) < 4
      if (kind === 'lever')
        switchTo(released ? (tapped ? !on.value : s.target > 61) : on.value)
      else
        attach(
          released
            ? tapped
              ? 1 - dock.value
              : Number(s.target > 61)
            : dock.value,
        )
      dragging.value = ''
    },
    (e) => {
      const b = (e.currentTarget as HTMLElement).getBoundingClientRect()
      width = b.width
      origin = e.clientX
      previous = s.target
      dragging.value = kind
    },
  )
}
const pull = dragMechanism('lever'),
  snap = dragMechanism('capsule')
watch(
  () => props.active,
  (v) => {
    if (v) wake()
  },
)
</script>
<template>
  <div class="apparatus fluid">
    <svg class="filters" aria-hidden="true">
      <defs>
        <filter id="ink-merge" x="-30%" y="-50%" width="160%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="2.9" />
          <feColorMatrix
            type="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -8"
          />
        </filter>
      </defs>
    </svg>
    <div class="liquid-grid">
      <div>
        <label>拉丝开关</label
        ><button
          class="grip fluid-track"
          aria-label="拉丝开关"
          :aria-pressed="on"
          v-on="pull"
          @click="$event.detail === 0 && switchTo(!on)"
        >
          <svg viewBox="0 0 122 37">
            <rect x="12" y="12" width="98" height="13" rx="6" fill="#2c3940" />
            <g filter="url(#ink-merge)" fill="#ceab79">
              <circle :cx="on ? 99 : 23" cy="18" r="8" />
              <ellipse :cx="lever.x" cy="18" rx="14" ry="12" />
              <ellipse
                :cx="(lever.x + (on ? 99 : 23)) / 2"
                cy="18"
                :rx="Math.abs(lever.x - (on ? 99 : 23)) / 2"
                ry="3"
              />
            </g>
          </svg></button
        ><small>{{ on ? '接通' : '断开' }}</small>
      </div>
      <div>
        <label>果冻点赞</label
        ><button
          class="jelly-key"
          aria-label="果冻点赞"
          :aria-pressed="liked"
          @click="love"
        >
          <svg viewBox="0 0 122 37">
            <g
              :transform="
                'translate(61 19) scale(' + (2 - heart.x) + ' ' + heart.x + ')'
              "
            >
              <path
                d="M0 13C-5 9-18 1-16-7c2-9 11-10 16-3 6-7 15-6 16 2 2 8-9 17-16 21Z"
                :fill="liked ? '#e39b9f' : '#796778'"
                stroke="#dcb7b3"
              />
              <path
                d="M-11-6q2-4 6-2"
                stroke="#f1d2c6"
                fill="none"
                stroke-linecap="round"
              />
            </g>
          </svg></button
        ><small>{{ liked ? '已喜欢' : '未喜欢' }}</small>
      </div>
      <div>
        <label>磁吸胶囊</label
        ><button
          class="grip fluid-track"
          aria-label="磁吸胶囊"
          :aria-pressed="dock === 1"
          v-on="snap"
          @click="$event.detail === 0 && attach(1 - dock)"
        >
          <svg viewBox="0 0 122 37">
            <g fill="none" stroke="#8bb8ae" stroke-dasharray="2 3">
              <circle cx="28" cy="18" r="15" />
              <circle cx="94" cy="18" r="15" />
            </g>
            <g fill="#91c8bb" filter="url(#ink-merge)">
              <circle cx="28" cy="18" r="5" />
              <circle cx="94" cy="18" r="5" />
              <rect :x="capsule.x - 16" y="8" width="32" height="21" rx="11" />
            </g>
          </svg></button
        ><small>{{ dock ? '右侧吸附' : '左侧吸附' }}</small>
      </div>
      <div>
        <label>融合选择器</label>
        <div class="fusion">
          <svg viewBox="0 0 122 37">
            <g filter="url(#ink-merge)" fill="#bcaad2">
              <circle
                v-for="i in 3"
                :key="i"
                :cx="25 + (i - 1) * 36"
                cy="18"
                r="7"
              />
              <ellipse :cx="selector.x" cy="18" rx="16" ry="13" />
            </g>
          </svg>
          <div>
            <button
              v-for="(name, i) in names"
              :key="name"
              :aria-label="'选择' + name"
              :aria-pressed="choice === i"
              @click="choose(i)"
            >
              {{ name }}
            </button>
          </div>
        </div>
        <small>{{ names[choice] }}</small>
      </div>
    </div>
  </div>
</template>
<style scoped>
.fluid {
  position: relative;
}
.fluid .filters {
  position: absolute;
  width: 0;
  height: 0;
  border: 0;
}
.liquid-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.liquid-grid > div {
  padding: 7px 8px 5px;
  border: 1px solid #bfb7a633;
  border-radius: 8px;
  background: linear-gradient(150deg, #34404a, #202932);
  text-align: center;
  min-width: 0;
}
.liquid-grid label {
  display: block;
  color: #ded6c5;
  font:
    13px Georgia,
    'Songti SC',
    serif;
}
.liquid-grid small {
  display: block;
  color: #adafae;
  font-size: 10px;
}
.fluid-track,
.jelly-key,
.fusion {
  display: block;
  max-width: 145px;
  width: 100%;
  margin: auto;
  background: transparent;
  border: 0;
  padding: 0;
}
.liquid-grid svg {
  display: block;
  width: 100%;
  height: 37px;
}
.fusion {
  position: relative;
  height: 37px;
}
.fusion > div {
  position: absolute;
  inset: 0;
  margin: auto;
  width: min(100%, 116px);
  display: flex;
  align-items: center;
  justify-content: center;
}
.fusion button {
  flex: 1;
  border: 0;
  background: transparent;
  font: 11px serif;
  color: #342f3b;
}
.fusion button[aria-pressed='false'] {
  color: #eee3f1;
}
</style>
