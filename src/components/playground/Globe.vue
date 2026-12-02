<script setup lang="ts">
import { useSelectionDemo } from './selectionDemo'
import { onMounted, ref, watch } from 'vue'
import { media } from '../../catalog'
import { clamp, useDrag, useFrames } from './interaction'
const props = defineProps<{ active: boolean }>()
const canvas = ref<HTMLCanvasElement>(),
  energy = ref(0),
  shakes = ref(0)
const cx = 200,
  cy = 88,
  radius = 78
// A projected snow surface follows the clock tower, the pitched roofs and the plaza.
function floor(x: number) {
  const base = cy + Math.sqrt(Math.max(0, radius * radius - (x - cx) ** 2)) - 9
  return Math.min(
    base,
    135 -
      Math.max(
        0,
        71 - Math.abs(x - 200) * 2.9,
        38 - Math.abs(x - 168) * 1.6,
        33 - Math.abs(x - 229) * 1.6,
      ),
  )
}
const flakes = Array.from({ length: 148 }, () => {
  const x = cx + (Math.random() - 0.5) * 138
  return {
    x,
    y: floor(x) - Math.random() * 4,
    vx: 0,
    vy: 0,
    size: 0.6 + Math.random() * 1.1,
    asleep: true,
  }
})
let print: HTMLImageElement | undefined,
  wind = 0,
  angle = 0,
  lastX = 0,
  lastT = 0
const silhouette = new Path2D(
  'M185 296 Q188 275 212 261 L218 253 224 266 230 254 241 249 253 232 259 230 259 244 270 243 280 224 287 223 288 254 297 257 297 202 284 198 319 140 355 181 346 198 340 199 339 252 350 250 367 225 377 225 383 244 394 246 407 263 418 260 429 274 Q449 278 458 306 Q455 374 331 392 Q200 390 185 337Z',
)
function draw() {
  const ctx = canvas.value?.getContext('2d')
  if (!ctx) return
  ctx.setTransform(2, 0, 0, 2, 0, 0)
  ctx.clearRect(0, 0, 400, 194)
  ctx.save()
  ctx.translate(cx, 168)
  ctx.rotate(angle)
  ctx.translate(-cx, -168)
  const shade = ctx.createRadialGradient(180, 64, 9, cx, cy, radius)
  shade.addColorStop(0, '#566678')
  shade.addColorStop(0.82, '#263749')
  shade.addColorStop(1, '#8a999d')
  ctx.fillStyle = shade
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.fill()
  if (print?.complete && print.naturalWidth) {
    ctx.save()
    ctx.translate(44, -10)
    ctx.scale(0.49, 0.49)
    ctx.clip(silhouette)
    ctx.drawImage(print, 0, 0, 640, 440)
    ctx.restore()
  }
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, radius - 1, 0, Math.PI * 2)
  ctx.clip()
  ctx.fillStyle = '#f5efdd'
  for (const f of flakes) {
    ctx.beginPath()
    ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
  ctx.strokeStyle = '#dfedf0a8'
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.arc(cx, cy, radius - 5, 3.67, 4.38)
  ctx.stroke()
  ctx.fillStyle = '#a38a63'
  ctx.fillRect(176, 171, 48, 10)
  ctx.font = '6px monospace'
  ctx.fillStyle = '#272520'
  ctx.fillText('FROSTWICK', 184, 178)
  ctx.restore()
}
const wake = useFrames(
  () => props.active,
  (dt) => {
    wind *= Math.exp(-dt * 1.4)
    angle *= Math.exp(-dt * 6)
    let flying = 0
    for (const f of flakes) {
      if (f.asleep) continue
      f.vx += (wind - f.vx * 1.6) * dt
      f.vy += 53 * dt
      f.x += f.vx * dt
      f.y += f.vy * dt
      const dx = f.x - cx,
        dy = f.y - cy,
        dist = Math.hypot(dx, dy)
      if (dist > radius - 4) {
        f.x = cx + (dx / dist) * (radius - 4)
        f.y = cy + (dy / dist) * (radius - 4)
        f.vx *= -0.36
        f.vy *= 0.28
      }
      const ground = floor(f.x) - f.size
      if (f.y >= ground && f.vy > 0) {
        f.y = ground
        f.vx = 0
        f.vy = 0
        f.asleep = true
      } else flying++
    }
    energy.value = flying
    draw()
    return flying > 0 || Math.abs(angle) > 0.001
  },
)
function shake(v = 90) {
  shakes.value++
  wind = clamp(v * 3, -230, 230)
  angle = clamp(v * 0.0008, -0.12, 0.12)
  for (const f of flakes) {
    f.asleep = false
    f.vy = -34 - Math.random() * 95
    f.vx = (Math.random() - 0.5) * 78 + wind * 0.12
    f.y = Math.min(f.y, floor(f.x) - 2)
  }
  wake()
}
const drag = useDrag(
  () => props.active,
  (e) => {
    const dx = e.clientX - lastX,
      dt = Math.max(12, e.timeStamp - lastT)
    if (Math.abs(dx) / dt > 0.18) shake((dx / dt) * 120)
    lastX = e.clientX
    lastT = e.timeStamp
  },
  () => {},
  (e) => {
    lastX = e.clientX
    lastT = e.timeStamp
  },
)
onMounted(() => {
  print = new Image()
  print.src = media('globe.webp')
  void print
    .decode()
    .then(() => {
      if (props.active) draw()
    })
    .catch(() => {})
  draw()
})
watch(
  () => props.active,
  (v) => {
    if (v) wake()
  },
)
useSelectionDemo(() => {
  shake(64)
  return {}
})
</script>
<template>
  <div class="apparatus globe" :data-shakes="shakes">
    <canvas
      class="grip"
      ref="canvas"
      width="800"
      height="388"
      v-on="drag"
      aria-label="左右摇动霜镇微缩雪球"
    />
    <div class="bench-controls">
      <output>{{ energy ? '雪正在飘落' : '雪已沉降' }}</output
      ><button @click="shake()">摇晃雪球</button>
    </div>
  </div>
</template>
