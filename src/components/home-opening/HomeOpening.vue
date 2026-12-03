<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import wide from './wide.svg?raw'
import portrait from './portrait.svg?raw'
import wideClouds from './wide-clouds.webp'
import portraitClouds from './portrait-clouds.webp'
import { prepareDrawing, smooth, timing } from './pen'

const props = defineProps<{ resume?: boolean; live?: boolean; caption?: boolean }>()
const emit = defineEmits<{ reveal: []; finished: [] }>()
const art = ref<HTMLElement>()
const photo = ref<HTMLImageElement>()
const revealStroke = ref<SVGPathElement>()
const maskId = 'ink-reveal-' + useId()
const decoded = ref(false)
const done = ref(false)
const phase = ref('draw')
const percent = ref(0)
const short = ref(false)
const prefix = import.meta.env.BASE_URL + 'home-opening/'
const hidden = computed(() => props.live && done.value)
const modes = [{ name: 'wide', svg: wide }, { name: 'portrait', svg: portrait }]
let stopMeasure: (() => void) | undefined
let raf = 0
let disposed = false
let reduced: MediaQueryList | undefined
let forceFull = false
let began = 0

async function photoLoaded() {
  const img = photo.value
  if (!img || !img.complete || !img.naturalWidth) return
  const url = img.currentSrc
  try { await img.decode() } catch { return }
  if (disposed || url !== img.currentSrc) return
  decoded.value = true
  const resource = performance.getEntriesByName(url).at(-1) as PerformanceResourceTiming | undefined
  // A previously stored body costs zero transfer bytes or just the 304 headers.
  if (!forceFull && (!began || performance.now() - began < 180) && resource &&
      resource.transferSize <= 300) short.value = true
}

function finish() {
  if (done.value || disposed) return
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
  forceFull = new URLSearchParams(location.search).get('opening') === 'full'
  reduced = matchMedia('(prefers-reduced-motion: reduce)')
  reduced.addEventListener('change', skipIfNeeded)
  void photoLoaded()
  skipIfNeeded()
  if (done.value) return
  const drawings = Array.from(root.querySelectorAll<SVGSVGElement>('.sheet svg'), svg => ({
    svg, pen: prepareDrawing(svg),
  }))
  const portraitQuery = matchMedia('(aspect-ratio < 59/50)')
  let mode = 0
  let fullWidth = 0
  let slitWidth = 0
  function measure() {
    mode = portraitQuery.matches ? 1 : 0
    const svg = drawings[mode].svg
    const tail = svg.querySelector<SVGPathElement>('[data-zone="handoff"] .guide')!
    const frame = svg.getBoundingClientRect()
    const viewport = root.getBoundingClientRect()
    if (!frame.width || !viewport.height) return
    const scale = frame.width / svg.viewBox.baseVal.width
    const mask = revealStroke.value!
    // Map the visible pen path into the color layer's unit bounding box.
    mask.setAttribute('d', tail.getAttribute('d')!)
    mask.setAttribute('transform', [
      `translate(${(frame.left - viewport.left) / viewport.width} ${(frame.top - viewport.top) / viewport.height})`,
      `scale(${scale / viewport.width} ${scale / viewport.height})`,
    ].join(' '))
    const mid = tail.getPointAtLength(tail.getTotalLength() / 2)
    const x = frame.left - viewport.left + scale * mid.x
    const y = frame.top - viewport.top + scale * mid.y
    const reach = Math.hypot(Math.max(x, viewport.width - x), Math.max(y, viewport.height - y))
    fullWidth = 2 * (reach + 2) / scale
    slitWidth = 4 / scale
  }
  measure()
  const observer = new ResizeObserver(measure)
  observer.observe(root)
  observer.observe(drawings[0].svg)
  observer.observe(drawings[1].svg)
  stopMeasure = () => observer.disconnect()
  let revealAt: number | undefined
  began = performance.now()
  function tick(now: number) {
    const scale = short.value ? timing.shortScale : 1
    const ms = (now - began) / scale
    const pen = drawings[mode].pen
    const cloudProgress = pen.paint(ms)
    root.style.setProperty('--cloud-progress', String(cloudProgress))
    percent.value = Math.min(100, Math.floor(100 * ms / timing.travel))
    if (ms >= pen.complete) phase.value = 'hold'
    if (ms >= pen.complete + timing.hold) {
      // A late or broken first frame leaves a complete drawing underneath the homepage controls.
      if (!decoded.value && now - began > (pen.complete + timing.hold) * scale + 800) return finish()
      if (decoded.value) {
        revealAt ??= now
        phase.value = 'open'
        const t = smooth((now - revealAt) / (timing.open * scale))
        // Keep the first few frames legible as a slit before the two edges sweep out.
        const width = slitWidth + (fullWidth - slitWidth) * t * t
        revealStroke.value!.setAttribute('stroke-width', String(width))
        if (t === 1) return finish()
      }
    }
    raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
})
onBeforeUnmount(() => {
  disposed = true
  cancelAnimationFrame(raf)
  stopMeasure?.()
  reduced?.removeEventListener('change', skipIfNeeded)
})
</script>

<template>
  <div ref="art" class="home-art" :class="{ done, decoded, hidden }" :data-phase="phase" :data-short="short" aria-hidden="true">
    <picture class="cloud-wash photo-frame frame">
      <source media="(aspect-ratio < 59/50)" :srcset="portraitClouds" />
      <img :src="wideClouds" alt="" />
    </picture>
    <div v-for="mode in modes" :key="mode.name" class="sheet frame" :class="mode.name" v-html="mode.svg" />
    <svg class="mask-defs" width="0" height="0" aria-hidden="true">
      <defs>
        <mask :id="maskId" maskUnits="objectBoundingBox" maskContentUnits="objectBoundingBox" x="0" y="0" width="1" height="1">
          <path ref="revealStroke" fill="none" stroke="white" stroke-linecap="round" stroke-linejoin="round" />
        </mask>
      </defs>
    </svg>
    <div class="color" :style="{ '--seam-mask': `url(#${maskId})` }">
      <picture class="photo-frame frame">
        <source media="(aspect-ratio < 59/50)" :srcset="prefix + 'portrait.webp'" />
        <img ref="photo" :src="prefix + 'wide.webp'" alt="" fetchpriority="high" @load="photoLoaded" @error="decoded = false" />
      </picture>
    </div>
    <small v-if="caption && !done && phase !== 'open'" class="caption">描绘小镇 <span>{{ percent }}%</span></small>
  </div>
</template>

<style scoped>
.home-art { position:absolute; inset:0; z-index:2; overflow:hidden; pointer-events:none; background:#f4f2ec; transition:opacity 360ms ease; }
.home-art.hidden { opacity:0; visibility:hidden; transition:opacity 360ms ease, visibility 0s 360ms; }
.frame { position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); width:min(100%,160svh); aspect-ratio:1440/900; }
.sheet :deep(svg) { display:block; width:100%; height:100%; overflow:visible; }
.sheet :deep(path) { stroke-dasharray:1 1; stroke-dashoffset:1; opacity:0; vector-effect:non-scaling-stroke; }
.sheet :deep(.pen-tip) { fill:#b85634; }
.portrait { display:none; }
.color { position:absolute; inset:0; overflow:hidden; visibility:hidden; background:#e7e7db; }
.mask-defs { position:absolute; }
.decoded[data-phase="open"] .color { visibility:visible; mask:var(--seam-mask); }
.done.decoded .color { visibility:visible; }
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
.done .sheet :deep(.guide) { opacity:.28!important; }
.done .sheet :deep(.pen-tip) { opacity:0!important; }
.caption { position:absolute; left:clamp(20px,3vw,46px); bottom:clamp(20px,3.4vh,36px); color:#655b50; font:500 12px/1.2 ui-monospace,monospace; letter-spacing:.075em; }
.caption span { color:#a34c2d; font-variant-numeric:tabular-nums; }
@media (aspect-ratio < 59/50) {
 .cloud-wash { --origin:213deg; --outer-sweep:290deg; --lower-sweep:70deg; }
 .wide { display:none; }
 .portrait { display:block; }
 .frame { width:min(100%,94.130435svh); aspect-ratio:780/1688; }
 .photo-frame img { height:139.92891%; }
}
@media (scripting:none) { .color { visibility:visible; } }
@media (prefers-reduced-motion:reduce), (scripting:none) {
 .caption { display:none; }
 .sheet :deep(path) { opacity:1; stroke-dashoffset:0; }
 .home-art.hidden { transition:none; }
}
</style>
