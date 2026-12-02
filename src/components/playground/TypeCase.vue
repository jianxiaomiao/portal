<script setup lang="ts">
import { useSelectionDemo } from './selectionDemo'
import { onMounted, ref, watch } from 'vue'
import { clamp, useFrames } from './interaction'
const props = defineProps<{ active: boolean }>()
const canvas = ref<HTMLCanvasElement>(),
  state = ref<'set' | 'loose' | 'returning'>('set'),
  hits = ref(0)
const w = 440,
  h = 190,
  r = 17
const pieces = [...'CODEVILLEFROSTWICK'].map((letter, i) => {
  const hx = 52 + (i % 9) * 42,
    hy = i < 9 ? 69 : 117
  return {
    letter,
    hx,
    hy,
    x: hx,
    y: hy,
    vx: 0,
    vy: 0,
    angle: 0,
    spin: 0,
    shine: 0,
  }
})
let magnet: { x: number; y: number } | null = null
function draw() {
  const c = canvas.value!.getContext('2d')!
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.clearRect(0, 0, w, h)
  c.fillStyle = '#342f29'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 20; i++) {
    c.strokeStyle = i % 3 ? '#484033' : '#534738'
    c.beginPath()
    c.moveTo(0, i * 11)
    c.bezierCurveTo(92, i * 11 + 3, 300, i * 11 - 6, w, i * 11)
    c.stroke()
  }
  c.strokeStyle = '#907956'
  c.strokeRect(9, 9, w - 18, h - 18)
  c.strokeStyle = '#65533b'
  c.strokeRect(13, 13, w - 26, h - 26)
  for (const [x, y] of [
    [17, 17],
    [w - 17, 17],
    [17, h - 17],
    [w - 17, h - 17],
  ]) {
    c.fillStyle = '#b7a17b'
    c.beginPath()
    c.arc(x, y, 2, 0, 7)
    c.fill()
  }
  for (const p of pieces) {
    c.save()
    c.translate(p.x, p.y)
    c.rotate(p.angle)
    c.fillStyle = '#161919'
    c.fillRect(-17, -16, 35, 39)
    c.fillStyle = `hsl(55 8% ${39 + p.shine * 17}%)`
    c.fillRect(-17, -19, 34, 37)
    c.strokeStyle = '#b2ad94'
    c.strokeRect(-16, -18, 32, 35)
    c.font = 'bold 27px Georgia'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#292d2c'
    c.fillText(p.letter, 1, 2)
    c.fillStyle = '#e8e1c7'
    c.fillText(p.letter, 0, -0.5)
    c.restore()
  }
}
function collide() {
  for (let i = 0; i < pieces.length; i++)
    for (let j = i + 1; j < pieces.length; j++) {
      const a = pieces[i],
        b = pieces[j],
        dx = b.x - a.x,
        dy = b.y - a.y,
        d = Math.hypot(dx, dy) || 0.001
      if (d >= 2 * r) continue
      const nx = dx / d,
        ny = dy / d,
        overlap = (2 * r - d) * 0.5
      a.x -= overlap * nx
      a.y -= overlap * ny
      b.x += overlap * nx
      b.y += overlap * ny
      const speed = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
      if (speed > 0) {
        const impulse = speed * 0.78
        a.vx -= impulse * nx
        a.vy -= impulse * ny
        b.vx += impulse * nx
        b.vy += impulse * ny
        a.spin += ny * 0.4
        b.spin -= ny * 0.4
      }
    }
}
const wake = useFrames(
  () => props.active,
  (dt) => {
    let moving = false
    for (const p of pieces) {
      const dx = magnet ? magnet.x - p.x : 0,
        dy = magnet ? magnet.y - p.y : 0,
        dist = Math.hypot(dx, dy)
      const field = magnet ? Math.max(0, 1 - dist / 89) : 0
      p.shine = field
      const spring = state.value === 'loose' ? 0 : 92,
        damping = spring ? 12 : 2.4
      p.vx += ((p.hx - p.x) * spring + dx * field * 72) * dt
      p.vy += ((p.hy - p.y) * spring + dy * field * 72) * dt
      p.spin += ((spring ? -p.angle * 85 : 0) + field * dx * 0.65) * dt
      p.vx *= Math.exp(-damping * dt)
      p.vy *= Math.exp(-damping * dt)
      p.spin *= Math.exp(-(spring ? 11 : 3) * dt)
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.angle += p.spin * dt
      if (p.x < 25 || p.x > w - 25) {
        p.x = clamp(p.x, 25, w - 25)
        p.vx *= -0.7
      }
      if (p.y < 27 || p.y > h - 27) {
        p.y = clamp(p.y, 27, h - 27)
        p.vy *= -0.7
      }
      if (Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.spin) > 0.16)
        moving = true
    }
    if (state.value === 'loose') collide()
    if (!moving && !magnet && state.value === 'returning') {
      state.value = 'set'
      for (const p of pieces) {
        p.x = p.hx
        p.y = p.hy
        p.angle = 0
      }
    }
    draw()
    return moving
  },
)
function point(e: PointerEvent) {
  const b = canvas.value!.getBoundingClientRect()
  magnet = {
    x: ((e.clientX - b.left) * w) / b.width,
    y: ((e.clientY - b.top) * h) / b.height,
  }
  wake()
}
function scatter() {
  state.value = 'loose'
  magnet = null
  hits.value++
  for (const p of pieces) {
    p.vx = (Math.random() - 0.5) * 560
    p.vy = (Math.random() - 0.5) * 460
    p.spin = (Math.random() - 0.5) * 14
  }
  wake()
}
function reset() {
  magnet = null
  state.value = 'returning'
  wake()
}
function leave() {
  magnet = null
  wake()
}
onMounted(draw)
watch(
  () => props.active,
  (v) => {
    if (v) wake()
    else magnet = null
  },
)
useSelectionDemo(() => ({
  frame(t) {
    magnet = { x: 75 + t * 280, y: 90 + 25 * Math.sin(t * 2 * Math.PI) }
    wake()
  },
  finish: leave,
}))
</script>
<template>
  <div class="apparatus types" :data-state="state" :data-scatters="hits">
    <canvas
      ref="canvas"
      width="880"
      height="380"
      @pointermove="point"
      @pointerleave="leave"
      aria-label="移动指针吸引十八枚活字"
    />
    <div class="bench-controls">
      <output>{{
        state === 'loose'
          ? '散字'
          : state === 'returning'
            ? '正在归位'
            : '十八枚活字'
      }}</output
      ><button @click="scatter">打散</button
      ><button @click="reset">复位</button>
    </div>
  </div>
</template>
