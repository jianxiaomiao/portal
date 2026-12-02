<script setup lang="ts">
import { useSelectionDemo } from './selectionDemo'
import { reactive, ref, watch } from 'vue'
import { clamp, useDrag, useFrames } from './interaction'
const props = defineProps<{ active: boolean }>()
const on = ref(false),
  liked = ref(false),
  dock = ref(0),
  choice = ref(0)
const names = ['雾', '露', '潮']
function spring(x: number, k = 240, d = 18) {
  return reactive({ x, v: 0, target: x, k, d })
}
const lever = spring(23, 230, 16),
  heart = spring(1, 195, 10.5),
  capsule = spring(28, 250, 16),
  selector = spring(25, 225, 15.5)
const springs = [lever, heart, capsule, selector],
  dragging = ref(''),
  burst = ref(0)
function stretchX(v: number) {
  return 1 + clamp(Math.abs(v) * 0.0018, 0, 0.24)
}
function stretchY(v: number) {
  return 1 / stretchX(v)
}
function honeyBridgeRy() {
  const anchor = on.value ? 99 : 23
  const dist = Math.abs(lever.x - anchor)
  if (dist < 1 || dist > 46) return 0
  return clamp(7.2 - dist * 0.145, 0.9, 7.2)
}
function capsuleBridgeRy() {
  const anchor = dock.value ? 94 : 28
  const dist = Math.abs(capsule.x - anchor)
  if (dist < 1 || dist > 38) return 0
  return clamp(6.4 - dist * 0.15, 0.8, 6.4)
}
const wake = useFrames(
  () => props.active,
  (dt) => {
    let moving = false
    for (const s of springs) {
      const steps = 3,
        sub = dt / steps
      for (let i = 0; i < steps; i++) {
        s.v += ((s.target - s.x) * s.k - s.v * s.d) * sub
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
  if (liked.value) burst.value++
  heart.x = liked.value ? 0.68 : 0.84
  heart.v = liked.value ? 6.2 : 3.2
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
useSelectionDemo(() => {
  const original = [lever.target, capsule.target, selector.target]
  let beat = -1
  return {
    frame(t) {
      const next = Math.floor(t * 4)
      if (next === beat) return
      beat = next
      if (next === 0) aim(lever, on.value ? 23 : 99)
      if (next === 1) {
        heart.x = 0.7
        heart.v = 5
        aim(heart, 1)
      }
      if (next === 2) aim(capsule, dock.value ? 28 : 94)
      if (next === 3) aim(selector, 25 + ((choice.value + 1) % 3) * 36)
    },
    finish() {
      aim(lever, original[0])
      aim(capsule, original[1])
      aim(selector, original[2])
    },
  }
}, 2200)
</script>
<template>
  <div class="apparatus fluid">
    <svg class="filters" aria-hidden="true">
      <defs>
        <filter id="ink-merge" x="-30%" y="-55%" width="160%" height="210%">
          <feGaussianBlur stdDeviation="2.6" />
          <feColorMatrix
            type="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
          />
        </filter>
        <radialGradient id="liquid-honey" cx=".34" cy=".19" r=".82">
          <stop stop-color="#ffefc6" />
          <stop offset=".27" stop-color="#eaca86" />
          <stop offset=".73" stop-color="#b87c43" />
          <stop offset="1" stop-color="#f2c589" />
        </radialGradient>
        <radialGradient id="liquid-rose" cx=".36" cy=".21" r=".89">
          <stop stop-color="#fff1ed" />
          <stop offset=".3" stop-color="#e6a4ae" />
          <stop offset=".7" stop-color="#a55673" />
          <stop offset="1" stop-color="#f4b6bb" />
        </radialGradient>
        <linearGradient id="liquid-jade" x2="0%" y2="100%">
          <stop stop-color="#def5df" />
          <stop offset=".35" stop-color="#95cbb8" />
          <stop offset=".8" stop-color="#548b86" />
          <stop offset="1" stop-color="#b7dfcd" />
        </linearGradient>
        <radialGradient id="liquid-violet" cx=".32" cy=".17" r=".86">
          <stop stop-color="#f4e6ff" />
          <stop offset=".37" stop-color="#c1aedf" />
          <stop offset=".81" stop-color="#8774a8" />
          <stop offset="1" stop-color="#c6b5d7" />
        </radialGradient>
      </defs>
    </svg>

    <div class="liquid-grid">
      <div class="cell honey" :class="{ engaged: on }">
        <div class="cell-label">
          <span>拉丝开关</span><small>{{ on ? '接通' : '断开' }}</small>
        </div>
        <button
          class="grip fluid-track"
          aria-label="拉丝开关"
          :aria-pressed="on"
          v-on="pull"
          @click="$event.detail === 0 && switchTo(!on)"
        >
          <svg viewBox="0 0 122 48" aria-hidden="true">
            <rect x="7" y="11" width="108" height="26" rx="13" class="trough" />
            <path d="M19 25h84" class="rule" stroke-dasharray="1 4" />
            <g filter="url(#ink-merge)" fill="#d7a261">
              <circle :cx="on ? 99 : 23" cy="24" r="8.5" />
              <circle :cx="lever.x" cy="24" r="14" />
              <ellipse
                v-if="honeyBridgeRy() > 0"
                :cx="(lever.x + (on ? 99 : 23)) / 2"
                cy="24"
                :rx="Math.abs(lever.x - (on ? 99 : 23)) / 2 + 2"
                :ry="honeyBridgeRy()"
              />
            </g>
            <g
              :transform="
                'translate(' +
                lever.x +
                ' 24) scale(' +
                stretchX(lever.v) +
                ' ' +
                stretchY(lever.v) +
                ')'
              "
            >
              <circle
                r="13.3"
                fill="url(#liquid-honey)"
                stroke="#f5dda6"
                stroke-width=".75"
              />
              <path d="M-9-4q2-6 9-6" class="glint" />
            </g>
          </svg>
        </button>
      </div>
      <div class="cell rose" :class="{ engaged: liked }">
        <div class="cell-label">
          <span>果冻点赞</span><small>{{ liked ? '已喜欢' : '未喜欢' }}</small>
        </div>
        <button
          class="jelly-key"
          aria-label="果冻点赞"
          :aria-pressed="liked"
          @click="love"
        >
          <svg viewBox="0 0 122 48" aria-hidden="true">
            <path d="M13 24h23m50 0h23" class="rule" />
            <circle cx="61" cy="24" r="21" class="trough" />
            <circle cx="61" cy="24" r="17.5" class="rim" />
            <circle
              v-if="liked"
              :key="burst"
              cx="61"
              cy="24"
              r="16"
              class="rose-ripple"
            />
            <g
              :transform="
                'translate(61 24) scale(' + (2 - heart.x) + ' ' + heart.x + ')'
              "
            >
              <path
                d="M0 13C-6 9-16 2-15-6c1-8 11-10 15-3 6-7 15-5 15 2 1 8-8 15-15 20Z"
                :fill="liked ? 'url(#liquid-rose)' : 'rgba(215, 163, 178, 0.14)'"
                :stroke="liked ? '#f6cdd6' : '#c88fa2'"
                :stroke-width="liked ? '.8' : '1.15'"
              />
              <path v-if="liked" d="M-11-5q1-4 6-4" class="glint" />
            </g>
          </svg>
        </button>
      </div>
      <div class="cell jade" :class="{ engaged: dock === 1 }">
        <div class="cell-label">
          <span>磁吸胶囊</span
          ><small>{{ dock ? '右侧吸附' : '左侧吸附' }}</small>
        </div>
        <button
          class="grip fluid-track"
          aria-label="磁吸胶囊"
          :aria-pressed="dock === 1"
          v-on="snap"
          @click="$event.detail === 0 && attach(1 - dock)"
        >
          <svg viewBox="0 0 122 48" aria-hidden="true">
            <path d="M22 21h78m-78 6h78" class="rule" />
            <g v-for="x in [28, 94]" :key="x">
              <circle :cx="x" cy="24" r="17" class="trough" />
              <circle
                :cx="x"
                cy="24"
                r="12"
                class="rim"
                stroke-dasharray="2 3"
              />
            </g>
            <g filter="url(#ink-merge)" fill="#82bfae">
              <circle cx="28" cy="24" r="5.5" />
              <circle cx="94" cy="24" r="5.5" />
              <ellipse
                v-if="capsuleBridgeRy() > 0"
                :cx="(capsule.x + (dock ? 94 : 28)) / 2"
                cy="24"
                :rx="Math.abs(capsule.x - (dock ? 94 : 28)) / 2 + 2"
                :ry="capsuleBridgeRy()"
              />
              <rect :x="capsule.x - 17" y="13" width="34" height="22" rx="11" />
            </g>
            <g
              :transform="
                'translate(' +
                capsule.x +
                ' 24) scale(' +
                stretchX(capsule.v) +
                ' ' +
                stretchY(capsule.v) +
                ')'
              "
            >
              <rect
                x="-17"
                y="-10.5"
                width="34"
                height="21"
                rx="10.5"
                fill="url(#liquid-jade)"
                stroke="#cfeade"
                stroke-width=".75"
              />
              <path d="M-12-3q2-5 8-5h7" class="glint" />
              <path d="M4-4v8m3-8v8" stroke="#527f77" stroke-width=".7" />
            </g>
          </svg>
        </button>
      </div>
      <div class="cell violet" :class="{ engaged: choice > 0 }">
        <div class="cell-label">
          <span>融合选择器</span><small>{{ names[choice] }}</small>
        </div>
        <div class="fusion">
          <svg viewBox="0 0 122 48" aria-hidden="true">
            <rect x="5" y="10" width="112" height="28" rx="14" class="trough" />
            <g filter="url(#ink-merge)" fill="#a893c7">
              <circle
                v-for="i in 3"
                :key="i"
                :cx="25 + (i - 1) * 36"
                cy="24"
                r="4.5"
                opacity=".38"
              />
              <ellipse :cx="selector.x" cy="24" rx="16.5" ry="12" />
            </g>
            <g
              :transform="
                'translate(' +
                selector.x +
                ' 24) scale(' +
                stretchX(selector.v) +
                ' ' +
                stretchY(selector.v) +
                ')'
              "
            >
              <ellipse rx="15" ry="11" fill="url(#liquid-violet)" />
              <path d="M-9-4q3-4 10-4" class="glint" opacity=".55" />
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
      </div>
    </div>
  </div>
</template>
<style scoped>
.fluid {
  position: relative;
  isolation: isolate;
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
  gap: 1px;
  padding: 5px;
  border: 1px solid rgba(216, 190, 140, 0.24);
  border-radius: 10px;
  background: rgba(216, 190, 140, 0.14);
  box-shadow:
    0 10px 22px rgba(4, 9, 20, 0.56),
    inset 0 0 0 4px #0e1625;
  overflow: hidden;
}
.cell {
  --tone: #e0b97f;
  --glow: 8%;
  position: relative;
  min-width: 0;
  padding: 12px 13px 9px;
  background:
    radial-gradient(
      ellipse at 50% 84%,
      color-mix(in srgb, var(--tone) var(--glow), transparent),
      transparent 70%
    ),
    linear-gradient(145deg, #1b273b, #111928 84%);
  transition: filter 180ms ease;
}
.cell.engaged {
  --glow: 19%;
}
.cell.rose {
  --tone: #e2a7b8;
}
.cell.jade {
  --tone: #9fd4c4;
}
.cell.violet {
  --tone: #c4b5e3;
}
.cell-label {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 5px;
  color: #ece3d3;
  font:
    500 clamp(13px, 1.08vw, 17px)/1.4 Georgia,
    'Songti SC',
    serif;
  white-space: nowrap;
}
.cell-label small {
  font:
    10px/1.2 system-ui,
    sans-serif;
  color: var(--tone);
}
.fluid-track,
.jelly-key,
.fusion {
  display: block;
  width: min(100%, 150px);
  margin: 7px auto 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--tone);
}
.cell svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}
.trough {
  fill: #101a26;
  stroke: currentColor;
  stroke-opacity: 0.39;
  stroke-width: 0.9;
}
.rim,
.rule {
  fill: none;
  stroke: currentColor;
  stroke-opacity: 0.46;
  stroke-width: 0.8;
}
.glint {
  stroke: #fff9e8;
  stroke-width: 1.5;
  opacity: 0.81;
  fill: none;
  stroke-linecap: round;
}
.grip {
  touch-action: none;
}
.rose-ripple {
  fill: none;
  stroke: #f5c2ce;
  stroke-width: 1.2;
  transform-box: fill-box;
  transform-origin: center;
  animation: rose-ring 520ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
@keyframes rose-ring {
  0% {
    transform: scale(0.7);
    opacity: 0.85;
  }
  100% {
    transform: scale(1.42);
    opacity: 0;
  }
}
.cell:focus-within,
.cell:hover {
  --glow: 16%;
  filter: brightness(1.07);
}
.cell.engaged:focus-within,
.cell.engaged:hover {
  --glow: 24%;
}
.fusion {
  position: relative;
}
.fusion > div {
  position: absolute;
  inset: 0 5.7%;
  display: flex;
  align-items: stretch;
}
.fusion button {
  flex: 1;
  padding: 0;
  min-width: 0;
  background: transparent;
  border: 0;
  font:
    600 13px Georgia,
    'Songti SC',
    serif;
  color: #f6efff;
  text-shadow: 0 1px 2px #10121d;
}
.fusion button[aria-pressed='true'] {
  color: #30243d;
  text-shadow: none;
}
@media (max-width: 900px) {
  .cell {
    padding: 7px 6px;
  }
  .cell-label {
    font-size: 12px;
  }
  .cell-label small {
    font-size: 9px;
  }
  .fluid-track,
  .jelly-key,
  .fusion {
    margin-top: 4px;
  }
}
</style>
