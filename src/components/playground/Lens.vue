<script setup lang="ts">
import { useSelectionDemo } from './selectionDemo'
import { ref, watch } from 'vue'
import { href } from '../../catalog'
import { clamp, useDrag, useFrames } from './interaction'
import { cpuLens, gpuLens, type Optics } from './optics'
const props = defineProps<{ active: boolean }>()
const gpu = ref<HTMLCanvasElement>(),
  cpu = ref<HTMLCanvasElement>(),
  mode = ref(''),
  surface = ref<HTMLElement>()
const w = 640,
  h = 300,
  cx = ref(320),
  cy = ref(145)
let source: HTMLCanvasElement | undefined,
  renderer: Optics | null = null,
  stretch = 0,
  velocity = 0
const wake = useFrames(
  () => props.active,
  (dt) => {
    velocity += (-stretch * 175 - velocity * 19) * dt
    stretch = clamp(stretch + velocity * dt, -0.15, 0.17)
    renderer?.draw(cx.value, cy.value, stretch)
    return Math.abs(stretch) + Math.abs(velocity) > 0.003
  },
)
function shift(x: number, y: number) {
  const dx = x - cx.value
  cx.value = clamp(x, 15, w - 15)
  cy.value = clamp(y, 15, h - 15)
  velocity = clamp(velocity + dx * 0.015, -1.4, 1.4)
  wake()
}
function move(e: PointerEvent) {
  const b = surface.value!.getBoundingClientRect()
  shift(((e.clientX - b.x) * w) / b.width, ((e.clientY - b.y) * h) / b.height)
}
const drag = useDrag(
  () => props.active,
  move,
  () => wake(),
  move,
)
watch(
  [() => props.active, gpu, cpu],
  async ([active], _, cleanup) => {
    if (!active || !gpu.value || !cpu.value) return
    let closed = false
    const canvas = gpu.value
    function fallback() {
      if (closed || !source) return
      renderer?.dispose()
      renderer = cpuLens(cpu.value!, source)
      mode.value = 'Canvas 2D'
      wake()
    }
    function lost(e: Event) {
      e.preventDefault()
      if (mode.value === 'WebGL') fallback()
    }
    canvas.addEventListener('webglcontextlost', lost)
    cleanup(() => {
      closed = true
      canvas.removeEventListener('webglcontextlost', lost)
      renderer?.dispose()
      renderer = null
      mode.value = ''
    })
    if (!source) {
      const plate = document.createElement('canvas')
      plate.width = w
      plate.height = h
      const ctx = plate.getContext('2d')!,
        img = new Image()
      img.src = href('postcards/market-dusk.webp')
      try {
        await img.decode()
      } catch {
        /* The printed chart still refracts without the photograph. */
      }
      if (closed) return
      ctx.fillStyle = '#244252'
      ctx.fillRect(0, 0, w, h)
      if (img.naturalWidth) ctx.drawImage(img, 0, 0, w, h)
      ctx.fillStyle = '#162b3c88'
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = '#ebdfbe42'
      for (let x = 16; x < w; x += 32) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
        ctx.stroke()
      }
      ctx.fillStyle = '#fff1d5'
      ctx.font = 'italic 68px Georgia'
      ctx.fillText('Frostwick', 38, 161)
      ctx.font = '17px monospace'
      ctx.fillText('OPTICAL SURVEY   /   06', 38, 200)
      source = plate
    }
    renderer = gpuLens(canvas, source)
    if (renderer) {
      mode.value = 'WebGL'
      wake()
    } else fallback()
  },
  { immediate: true, flush: 'post' },
)
useSelectionDemo(() => {
  const x = cx.value,
    y = cy.value
  return {
    frame(t) {
      shift(x + 98 * Math.sin(t * 2 * Math.PI), y - 27 * Math.sin(t * Math.PI))
    },
    finish() {
      shift(x, y)
    },
  }
})
</script>
<template>
  <div class="apparatus">
    <div
      class="lens-surface bench-scene grip"
      ref="surface"
      tabindex="0"
      aria-label="移动折射镜"
      :data-x="cx"
      :data-mode="mode"
      v-on="drag"
      @keydown.left.prevent="shift(cx - 12, cy)"
      @keydown.right.prevent="shift(cx + 12, cy)"
      @keydown.up.prevent="shift(cx, cy - 12)"
      @keydown.down.prevent="shift(cx, cy + 12)"
    >
      <template v-if="active"
        ><canvas
          ref="gpu"
          width="640"
          height="300"
          v-show="mode !== 'Canvas 2D'" /><canvas
          ref="cpu"
          width="640"
          height="300"
          v-show="mode === 'Canvas 2D'"
      /></template>
    </div>
    <div class="bench-controls">
      <output>{{ mode }} · 球面折射</output
      ><button @click="shift(320, 145)">镜片归中</button>
    </div>
  </div>
</template>
<style scoped>
.lens-surface {
  overflow: hidden;
}
.lens-surface canvas {
  width: 100%;
  height: 100%;
  display: block;
}
</style>
