<script setup lang="ts">
import { useSelectionDemo } from './selectionDemo'
import { computed, ref, watch } from 'vue'
import { clamp, svgPoint, useDrag, useFrames } from './interaction'
const props = defineProps<{ active: boolean }>()
const svg = ref<SVGSVGElement>(),
  lit = ref(false),
  held = ref(false),
  warm = ref(0)
const count = 14,
  anchor = { x: 266, y: 17 },
  length = 7
const nodes = Array.from({ length: count }, (_, i) => ({
  x: anchor.x,
  y: anchor.y + i * length,
  px: anchor.x,
  py: anchor.y + i * length,
}))
const tip = ref({ x: 266, y: 108 }),
  path = ref('M266 17V108'),
  grip = { ...tip.value }
let startY = 0,
  stretch = 0,
  extension = 0,
  carry = 0
function integrate() {
  const end = nodes.length - 1
  for (let i = 1; i <= end; i++) {
    const n = nodes[i],
      dx = (n.x - n.px) * 0.975,
      dy = (n.y - n.py) * 0.975
    n.px = n.x
    n.py = n.y
    n.x += dx
    n.y += dy + 0.068
  }
  extension += ((held.value ? stretch : 0) - extension) * 0.1
  const segment = length + extension / end
  for (let k = 0; k < 10; k++) {
    for (let i = 1; i <= end; i++) {
      const a = nodes[i - 1],
        b = nodes[i],
        dx = b.x - a.x,
        dy = b.y - a.y
      const dist = Math.hypot(dx, dy) || 1,
        diff = (dist - segment) / dist
      const pinned = i === end && held.value
      if (i > 1) {
        a.x += dx * diff * (pinned ? 1 : 0.5)
        a.y += dy * diff * (pinned ? 1 : 0.5)
      }
      if (!pinned) {
        b.x -= dx * diff * (i === 1 ? 1 : 0.5)
        b.y -= dy * diff * (i === 1 ? 1 : 0.5)
      }
    }
    for (let i = 1; i <= end; i++)
      nodes[i].y = Math.max(anchor.y + i * 1.8, nodes[i].y)
    if (held.value) Object.assign(nodes[end], grip)
  }
}
const wake = useFrames(
  () => props.active,
  (dt) => {
    carry += dt
    while (carry >= 1 / 120) {
      integrate()
      carry -= 1 / 120
    }
    const last = nodes[count - 1]
    tip.value = { x: last.x, y: last.y }
    path.value =
      'M' + nodes.map((n) => n.x.toFixed(1) + ' ' + n.y.toFixed(1)).join('L')
    warm.value += (Number(lit.value) - warm.value) * (1 - Math.exp(-dt * 5))
    return (
      held.value ||
      nodes.some((n) => Math.hypot(n.x - n.px, n.y - n.py) > 0.017) ||
      Math.abs(Number(lit.value) - warm.value) > 0.002
    )
  },
)
const drag = useDrag(
  () => props.active,
  (e) => {
    const p = svgPoint(svg.value!, e)
    stretch = clamp(p.y - startY, 0, 60)
    grip.x = clamp(p.x, 216, 321)
    grip.y = 108 + stretch
    wake()
  },
  (released) => {
    if (released && stretch >= 26) lit.value = !lit.value
    held.value = false
    stretch = 0
    wake()
  },
  (e) => {
    held.value = true
    startY = svgPoint(svg.value!, e).y
    Object.assign(grip, tip.value)
    stretch = 0
    wake()
  },
)
watch(
  () => props.active,
  (v) => {
    if (v) wake()
  },
)
const filament = computed(
  () =>
    `rgb(255,${Math.round(48 + 190 * warm.value)},${Math.round(26 + 120 * warm.value)})`,
)
function toggle() {
  lit.value = !lit.value
  wake()
}
useSelectionDemo(() => {
  const initial = lit.value
  return {
    frame(t) {
      if (t < 0.42) {
        held.value = true
        stretch = 36 * Math.sin((t / 0.84) * Math.PI)
        grip.x = 266 + 12 * t
        grip.y = 108 + stretch
      } else {
        held.value = false
        stretch = 0
        lit.value = !initial
      }
      wake()
    },
    finish() {
      held.value = false
      stretch = 0
      lit.value = initial
      wake()
    },
  }
})
</script>
<template>
  <div class="apparatus lamp" :data-lit="lit">
    <svg
      ref="svg"
      viewBox="0 0 360 194"
      aria-label="钨丝灯与拉绳"
      :style="{ '--heat': warm }"
    >
      <defs>
        <radialGradient id="tungsten-halo">
          <stop stop-color="#ffc266" stop-opacity=".9" />
          <stop offset="1" stop-color="#c8762e" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="lamp-glass">
          <stop stop-color="#c9c4a7" stop-opacity=".18" />
          <stop offset=".32" stop-color="#fff5cc" stop-opacity=".03" />
          <stop offset="1" stop-color="#ddc291" stop-opacity=".2" />
        </linearGradient>
      </defs>
      <ellipse
        cx="153"
        cy="107"
        rx="140"
        ry="110"
        fill="url(#tungsten-halo)"
        :opacity="warm * 0.8"
      />
      <path d="M152 0v35" stroke="#aa8b55" stroke-width="4" />
      <path
        d="M138 53C138 76 117 79 117 107a36 36 0 0 0 72 0c0-27-22-33-22-54z"
        fill="url(#lamp-glass)"
        stroke="#b8ab8c"
      />
      <path d="M142 57l6 52m15-52-6 52" stroke="#9a8165" />
      <path
        d="M146 107l2 6 3-9 3 9 3-9 3 6"
        fill="none"
        :stroke="filament"
        stroke-width="2.6"
        :style="{ filter: 'drop-shadow(0 0 ' + warm * 6 + 'px #ffd28c)' }"
      />
      <path
        d="M124 99q2-12 9-19"
        fill="none"
        stroke="#fff3ce"
        opacity=".5"
        stroke-linecap="round"
        stroke-width="2"
      />
      <rect x="135" y="31" width="36" height="28" rx="5" fill="#8c7856" />
      <path
        d="M136 36h34m-34 5h34m-34 5h34m-34 5h34"
        stroke="#3b3327"
        stroke-width="2"
      />
      <path d="M250 16h32" stroke="#bba579" stroke-width="3" />
      <path :d="path" stroke="#d0af72" fill="none" stroke-width="2" />
      <g
        class="grip"
        v-on="drag"
        :transform="'translate(' + tip.x + ' ' + tip.y + ')'"
      >
        <circle r="18" fill="transparent" />
        <path
          d="M0-4c-4 6-8 11-8 15a8 8 0 0 0 16 0C8 7 4 2 0-4z"
          fill="#c5a36b"
          stroke="#f1d291"
        />
      </g>
      <text x="16" y="178" class="scale-label">W · 220 V</text>
    </svg>
    <div class="bench-controls">
      <output>{{
        held ? '松手越过触点' : lit ? '灯丝已点亮' : '灯丝已熄灭'
      }}</output
      ><button @click="toggle">拨动开关</button>
    </div>
  </div>
</template>
