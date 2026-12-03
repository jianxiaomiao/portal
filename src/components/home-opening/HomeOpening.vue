<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import wide from './wide.svg?raw'
import portrait from './portrait.svg?raw'
import wideClouds from './wide-clouds.webp'
import portraitClouds from './portrait-clouds.webp'
import type { TownLoadProgress } from '../../codeville/scene/model'
import { coverRadius, prepareDrawing, smooth, timing } from './pen'

const props = defineProps<{ resume?: boolean; load: TownLoadProgress | null; caption?: boolean }>()
const emit = defineEmits<{ reveal: []; finished: [] }>()
const art = ref<HTMLElement>()
const photo = ref<HTMLImageElement>()
const revealStroke = ref<SVGPathElement>()
const maskId = 'ink-reveal-' + useId()
const decoded = ref(false)
const done = ref(false)
const phase = ref('prepare')
const percent = ref(0)
const live = computed(() => props.load?.percent === 100)
const liveReveal = ref(false)
const preparationLimitMs = 8000
let preparationTimer: ReturnType<typeof setTimeout> | undefined
const prefix = import.meta.env.BASE_URL + 'home-opening/'
const hidden = computed(() => live.value && done.value)
const modes = [{ name: 'wide', svg: wide }, { name: 'portrait', svg: portrait }]
let stopMeasure: (() => void) | undefined
let raf = 0
let disposed = false
let reduced: MediaQueryList | undefined


async function photoLoaded() {
  const img = photo.value
  if (!img || !img.complete || !img.naturalWidth) return
  const url = img.currentSrc
  try { await img.decode() } catch { return }
  if (disposed || url !== img.currentSrc) return
  decoded.value = true
}

function finish() {
  if (done.value || disposed) return
  clearTimeout(preparationTimer)
  cancelAnimationFrame(raf)
  stopMeasure?.()
  done.value = true
  phase.value = 'home'
  emit('reveal')
  emit('finished')
}

function skipIfNeeded() {
  if (props.resume || reduced?.matches) finish()
}
watch(() => props.resume, skipIfNeeded)

onMounted(() => {
  const root = art.value!
  reduced = matchMedia('(prefers-reduced-motion: reduce)')
  reduced.addEventListener('change', skipIfNeeded)
  void photoLoaded()
  skipIfNeeded()
  if (done.value) return
  const overlays = root.querySelectorAll<SVGSVGElement>('.trace-layer svg')
  const drawings = Array.from(root.querySelectorAll<SVGSVGElement>('.sheet svg'), (svg, index) => ({
    svg, pen: prepareDrawing(svg, overlays[index]),
  }))
  const portraitQuery = matchMedia('(aspect-ratio < 59/50)')
  let mode = 0
  let fullWidth = 0
  let slitWidth = 0
  function measure() {
    mode = portraitQuery.matches ? 1 : 0
    const { svg, pen } = drawings[mode]
    const frame = svg.getBoundingClientRect()
    const viewport = root.getBoundingClientRect()
    if (!frame.width || !viewport.height) return
    const scale = frame.width / svg.viewBox.baseVal.width
    const mask = revealStroke.value!
    // Map the visible pen path into the color layer's unit bounding box.
    const view = new DOMRect((viewport.left - frame.left) / scale, (viewport.top - frame.top) / scale,
      viewport.width / scale, viewport.height / scale)
    const trace = pen.fit(view.left, view.right, scale)
    mask.setAttribute('d', trace.getAttribute('d')!)
    mask.setAttribute('transform', [
      `translate(${(frame.left - viewport.left) / viewport.width} ${(frame.top - viewport.top) / viewport.height})`,
      `scale(${scale / viewport.width} ${scale / viewport.height})`,
    ].join(' '))
    fullWidth = 2 * coverRadius(trace, view)
    slitWidth = 6 / scale
  }
  measure()
  const observer = new ResizeObserver(measure)
  observer.observe(root)
  observer.observe(drawings[0].svg)
  observer.observe(drawings[1].svg)
  stopMeasure = () => observer.disconnect()
  const holdAt = Math.max(...drawings.map(({ pen }) => pen.complete))
  let previous: number | undefined
  let elapsed = 0
  let revealAt: number | undefined
  function tick(now: number) {
    // Start at the first painted frame. A blocked or background tab must not skip ahead.
    elapsed += Math.min(64, Math.max(0, now - (previous ?? now)))
    previous = now
    const pen = drawings[mode].pen
    if (phase.value === 'draw') {
      root.style.setProperty('--cloud-progress', String(pen.paint(elapsed)))
      percent.value = Math.min(100, Math.floor(100 * elapsed / timing.travel))
      if (elapsed >= holdAt) {
        // Finish both sheets so a rotation during the reveal keeps all contours visible.
        for (const drawing of drawings) drawing.pen.paint(holdAt)
        phase.value = 'hold'
      }
    }
    if (elapsed >= holdAt + timing.hold) {
      if (revealAt === undefined) {
        if (live.value || decoded.value) {
          liveReveal.value = live.value
          revealAt = elapsed
          phase.value = 'open'
        } else if (elapsed >= holdAt + timing.hold + 800) {
          return finish()
        }
      }
      if (revealAt !== undefined) {
        const sinceOpen = elapsed - revealAt
        const t = Math.max(0, Math.min(1, (sinceOpen - timing.slit) / timing.open))
        const width = slitWidth + (fullWidth - slitWidth) * smooth(t)
        revealStroke.value!.setAttribute('stroke-width', String(width))
        // A negative dash offset lifts the starting end; the full mask stays anchored.
        const withdrawn = sinceOpen / (timing.slit + timing.open)
        root.style.setProperty('--withdraw-offset', String(-Math.min(1, (withdrawn + smooth(withdrawn)) / 2)))
        if (t === 1) return finish()
      }
    }
    raf = requestAnimationFrame(tick)
  }
  function begin() {
    if (done.value || phase.value !== 'prepare') return
    clearTimeout(preparationTimer)
    phase.value = 'draw'
    raf = requestAnimationFrame(tick)
  }
  // Only failure or the bounded fallback bypasses the first rendered WebGL frame.
  preparationTimer = setTimeout(begin, preparationLimitMs)
  watch(() => props.load, load => {
    if (!load || load.percent === 100) begin()
  }, { immediate: true })
})
onBeforeUnmount(() => {
  disposed = true
  clearTimeout(preparationTimer)
  cancelAnimationFrame(raf)
  stopMeasure?.()
  reduced?.removeEventListener('change', skipIfNeeded)
})
</script>

<template>
  <div ref="art" class="home-art" :class="{ done, decoded, hidden, canvas: liveReveal && live }" :data-phase="phase" aria-hidden="true">
    <svg class="mask-defs" width="0" height="0" aria-hidden="true">
      <defs>
        <mask :id="maskId" maskUnits="objectBoundingBox" maskContentUnits="objectBoundingBox" x="0" y="0" width="1" height="1">
          <rect width="1" height="1" fill="white" />
          <path ref="revealStroke" fill="none" stroke="black" stroke-linecap="round" stroke-linejoin="round" />
        </mask>
      </defs>
    </svg>
    <div class="color">
      <picture class="photo-frame frame">
        <source media="(aspect-ratio < 59/50)" :srcset="prefix + 'portrait.webp'" />
        <img ref="photo" :src="prefix + 'wide.webp'" alt="" fetchpriority="high" @load="photoLoaded" @error="decoded = false" />
      </picture>
    </div>
    <div class="paper" :style="{ '--seam-mask': `url(#${maskId})` }">
      <picture class="cloud-wash photo-frame frame">
        <source media="(aspect-ratio < 59/50)" :srcset="portraitClouds" />
        <img :src="wideClouds" alt="" />
      </picture>
      <div v-for="mode in modes" :key="mode.name" class="sheet frame" :class="mode.name" v-html="mode.svg" />
    </div>
    <div v-for="mode in modes" :key="mode.name" class="trace-layer frame" :class="mode.name">
      <svg fill="none">
        <path pathLength="1" stroke="#b85634" stroke-linecap="round" stroke-linejoin="round" />
        <circle fill="#b85634" />
      </svg>
    </div>
    <small v-if="caption && phase === 'prepare'" class="caption">{{ load?.label }}</small>
    <small v-else-if="caption && !done && phase !== 'open'" class="caption">描绘小镇 <span>{{ percent }}%</span></small>
  </div>
</template>

<style scoped>
.home-art { position:absolute; inset:0; z-index:2; overflow:hidden; pointer-events:none; transition:opacity 360ms ease; }
.home-art.hidden { opacity:0; visibility:hidden; transition:opacity 360ms ease, visibility 0s 360ms; }
.frame { position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); width:min(100%,160svh); aspect-ratio:1440/900; }
.sheet :deep(svg) { display:block; width:100%; height:100%; overflow:visible; }
.sheet :deep(path) { stroke-dasharray:1 1; stroke-dashoffset:1; opacity:0; vector-effect:non-scaling-stroke; }
.sheet :deep(.guide) { display:none; }
.trace-layer { z-index:1; }
.trace-layer svg { display:block; width:100%; height:100%; overflow:visible; }
.trace-layer path { opacity:0; stroke-dasharray:1 1; stroke-dashoffset:var(--withdraw-offset,var(--draw-offset,1)); filter:drop-shadow(0 0 0.6px #fff8e9); }
.trace-layer circle { opacity:0; }
.done .trace-layer { visibility:hidden; }
.portrait { display:none; }
.color { position:absolute; inset:0; overflow:hidden; visibility:hidden; background:#e7e7db; }
.mask-defs { position:absolute; }
.paper { position:absolute; inset:0; overflow:hidden; background:#f4f2ec; }
.decoded:not(.canvas) .color { visibility:visible; }
.home-art[data-phase="open"]:is(.decoded,.canvas) .paper { mask:var(--seam-mask); }
.done:is(.decoded,.canvas) .paper { visibility:hidden; }
/* Bring the photographed cloud shadows through the paper behind the two traveling ink fronts. */
.cloud-wash {
  --origin:258deg;
  --outer-sweep:223deg;
  --lower-sweep:137deg;
  --outer:calc(var(--cloud-progress, 0) * var(--outer-sweep));
  --lower:calc(360deg - var(--cloud-progress, 0) * var(--lower-sweep));
  opacity:clamp(0, calc(var(--cloud-progress, 0) * 5), 1);
}
.cloud-wash img {
  mask-image:conic-gradient(from var(--origin), black 0deg var(--outer), transparent calc(var(--outer) + 18deg) 360deg),
    conic-gradient(from var(--origin), transparent 0deg calc(var(--lower) - 18deg), black var(--lower) 360deg);
}
.done .cloud-wash { --cloud-progress:1; }
.photo-frame img { position:absolute; width:166.666667%; height:140%; max-width:none; top:50%; left:50%; transform:translate(-50%,-50%); }
.done .sheet :deep(path) { opacity:1!important; stroke-dashoffset:0!important; }
.caption { position:absolute; left:clamp(20px,3vw,46px); bottom:clamp(20px,3.4vh,36px); color:#655b50; font:500 12px/1.2 ui-monospace,monospace; letter-spacing:.075em; }
.caption span { color:#a34c2d; font-variant-numeric:tabular-nums; }
@media (aspect-ratio < 59/50) {
 .cloud-wash { --origin:213deg; --outer-sweep:290deg; --lower-sweep:70deg; }
 .wide { display:none; }
 .portrait { display:block; }
 .frame { width:min(100%,94.130435svh); aspect-ratio:780/1688; }
 .photo-frame img { height:139.92891%; }
}
@media (scripting:none) { .color { visibility:visible; } .paper { display:none; } }
@media (prefers-reduced-motion:reduce), (scripting:none) {
 .caption { display:none; }
 .sheet :deep(path) { opacity:1; stroke-dashoffset:0; }
 .home-art.hidden { transition:none; }
}
</style>
