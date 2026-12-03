<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { media } from '../catalog'
import type { TownLoadProgress } from '../codeville/scene/model'
import TownOpeningBlueprint from './TownOpeningBlueprint.vue'
import { townBlueprints } from './townBlueprint'
import { createTownOpeningClock, type TownOpeningFrame } from './townOpening'

const SLOW_REVEAL_MS = 4500
const MIN_DRAW_MS = 2600
const HOME_DRAW_MS = 1320
const HOME_SEAM_MS = 280
const DRAW_COMPLETE = 88
const SPLIT_REVEAL_MS = 780

const props = defineProps<{
  load: TownLoadProgress
  curtain?: boolean
  resume?: boolean
  failed?: boolean
}>()
const emit = defineEmits<{ reveal: []; finished: [] }>()
const visible = ref(true)
const reducedMotion = ref(false)
const timedOut = ref(false)
const drawProgress = ref(0)
const openingFrame = shallowRef<TownOpeningFrame>()
let slowTimer: ReturnType<typeof setTimeout> | undefined
let drawRaf = 0

const realLoaded = computed(() => timedOut.value || props.failed || props.load.percent >= 100)
const progress = computed(() => openingFrame.value && !props.failed
  ? Math.floor(openingFrame.value.progress)
  : Math.round(drawProgress.value))
const settled = computed(() => drawProgress.value >= 100 && realLoaded.value)
const split = computed(() => props.curtain && !props.resume && !reducedMotion.value &&
  !timedOut.value && !props.failed)
const waitingForScene = computed(() => props.curtain && !realLoaded.value)
const seamWidth = computed(() => {
  const t = Math.max(0, (drawProgress.value - DRAW_COMPLETE) / (100 - DRAW_COMPLETE))
  return 100 * t * t * (3 - 2 * t)
})

function dash(start: number, end: number) {
  const t = Math.max(0, Math.min(1, (drawProgress.value - start) / Math.max(1, end - start)))
  const eased = t * t * (3 - 2 * t)
  return 100 * (1 - eased)
}
function pt(at: number) {
  return Math.max(0, Math.min(1, (drawProgress.value - at) / 6))
}

const colorFillPct = computed(() =>
  drawProgress.value <= 76 ? 0 : Math.min(100, ((drawProgress.value - 76) / 24) * 100),
)
const colorRadius = computed(() => {
  const t = colorFillPct.value / 100
  const eased = 1 - Math.pow(1 - t, 3)
  return eased * 82
})

// Architectural anchor dots that appear first before lines extend out of them (Heron point -> line feel)
const anchorPoints = [
  { x: 642, y: 245, at: 2 },
  { x: 960, y: 292, at: 4 },
  { x: 525, y: 540, at: 6 },
  { x: 902, y: 658, at: 8 },
  { x: 660, y: 458, at: 10 },
  { x: 1188, y: 560, at: 12 },
  { x: 595, y: 676, at: 14 },
  { x: 1152, y: 792, at: 16 },
]

const logSteps = [
  { at: 2, text: '001 PLOT SURVEY ANCHOR POINTS' },
  { at: 16, text: '002 DRAFT CANAL, ROADS & PLAZA' },
  { at: 32, text: '003 CONSTRUCT NEXUS & TERRACE' },
  { at: 48, text: '004 CONSTRUCT FLOWOPS & NEWCRISP' },
  { at: 64, text: '005 CONSTRUCT PERSONAL STUDIO' },
  { at: 78, text: '006 FILL DAYLIGHT & ENTER CODEVILLE' },
]
const visibleLogs = computed(() => logSteps.filter((s) => drawProgress.value >= s.at))

onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reducedMotion.value) {
    drawProgress.value = 100
  } else {
    const opening = new URLSearchParams(window.location.search).get('opening')
    const advanceOpening = props.curtain && !props.resume && (opening === 'ink' || opening === 'ink-pause')
      ? createTownOpeningClock(opening === 'ink-pause')
      : undefined
    openingFrame.value = advanceOpening?.(0, realLoaded.value)
    let lastNow = performance.now()
    let drawnMs = 0
    const step = (now: number) => {
      if (props.resume) {
        openingFrame.value = undefined
        drawProgress.value = 100
        return
      }
      const dt = Math.min(props.curtain ? 65 : 36, Math.max(0, now - lastNow))
      lastNow = now
      if (advanceOpening) {
        if (props.failed) {
          drawProgress.value = 100
          return
        }
        const frame = advanceOpening(dt, realLoaded.value)
        openingFrame.value = frame
        drawProgress.value = DRAW_COMPLETE * frame.progress / 100 + (100 - DRAW_COMPLETE) * frame.seam
      } else if (props.curtain) {
        // The first WebGL frame can block the main thread. Keep that work before the stroke sequence.
        if (waitingForScene.value) {
          drawRaf = requestAnimationFrame(step)
          return
        }
        drawnMs = Math.min(HOME_DRAW_MS + HOME_SEAM_MS, drawnMs + dt)
        const drawing = Math.min(1, drawnMs / HOME_DRAW_MS)
        const seam = Math.max(0, (drawnMs - HOME_DRAW_MS) / HOME_SEAM_MS)
        drawProgress.value = DRAW_COMPLETE * drawing + (100 - DRAW_COMPLETE) * seam
      } else {
        drawnMs = Math.min(MIN_DRAW_MS, drawnMs + dt)
        const raw = drawnMs / MIN_DRAW_MS
        const eased = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2
        drawProgress.value = Math.min(realLoaded.value ? 100 : 86, eased * 100)
      }
      if (drawProgress.value < 100) {
        drawRaf = requestAnimationFrame(step)
      }
    }
    drawRaf = requestAnimationFrame(step)
  }

  if (props.load.percent >= 100) return
  slowTimer = setTimeout(() => {
    if (props.load.percent < 100) timedOut.value = true
  }, SLOW_REVEAL_MS)
})

onBeforeUnmount(() => {
  clearTimeout(slowTimer)
  if (drawRaf) cancelAnimationFrame(drawRaf)
})

watch(
  settled,
  (ready, _, onCleanup) => {
    if (!ready) return
    clearTimeout(slowTimer)
    const holdMs = props.curtain ? (split.value ? 110 : 0) : timedOut.value ? 160 : 280
    let timer: ReturnType<typeof setTimeout>
    const frame = requestAnimationFrame(() => {
      timer = setTimeout(() => {
        visible.value = false
      }, holdMs)
    })
    onCleanup(() => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
    })
  },
  { flush: 'post', immediate: true },
)
</script>

<template>
  <Transition
    :name="split ? 'split-reveal' : 'entry'"
    :duration="split ? SPLIT_REVEAL_MS : undefined"
    @before-leave="emit('reveal')"
    @after-leave="emit('finished')"
  >
    <div
      v-if="visible"
      class="preloader"
      @wheel.prevent
      :class="{ settled, curtain }"
      :style="{ '--bp-reveal-time': `${SPLIT_REVEAL_MS}ms` }"
      role="progressbar"
      aria-label="小镇加载进度"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="progress"
      :aria-valuetext="props.load.label + ' ' + progress + '%'"
    >
      <div class="bp-sheet" aria-hidden="true">
        <div class="bp-paper" />
        <div v-if="resume" class="bp-resume">正在恢复小镇漫游…</div>
        <TownOpeningBlueprint v-else-if="openingFrame" :frame="openingFrame" />
        <div v-else-if="curtain" class="bp-projected">
          <svg
            v-for="blueprint in townBlueprints"
            :key="blueprint.mode"
            class="bp-layer bp-projection"
            :class="`bp-projection-${blueprint.mode}`"
            :viewBox="blueprint.viewBox"
            preserveAspectRatio="xMidYMid meet"
            fill="none"
          >
            <g v-if="drawProgress < 30" class="bp-survey-guides" :opacity="1 - drawProgress / 30">
              <path v-for="path in blueprint.groups[0].paths" :key="path.d" :d="path.d" />
            </g>
            <circle
              v-if="waitingForScene && !reducedMotion"
              class="bp-survey-beacon"
              :cx="blueprint.points[0].xy[0]" :cy="blueprint.points[0].xy[1]" r="0.42"
            />
            <circle
              v-for="({ xy: [x, y], at }, index) in blueprint.points"
              :key="index"
              :cx="x" :cy="y" :r="index === 0 ? 0.14 : 0.09"
              :fill="index === 0 ? '#b64f34' : '#2e3837'"
              :opacity="index === 0 ? 1 : pt(at) * 0.62"
              stroke="none"
            />
            <g
              v-for="group in blueprint.groups"
              :key="group.id"
              class="bp-strokes"
              :class="`bp-ink-${group.id}`"
            >
              <path
                v-for="path in group.paths"
                :key="path.d"
                :d="path.d" pathLength="100"
                :style="{ strokeDashoffset: dash(path.from, path.to) }"
              />
            </g>
          </svg>
        </div>

        <template v-else>
          <img
            class="bp-layer bp-color"
            :src="media('day.jpg')"
            alt=""
            aria-hidden="true"
            :style="{
              clipPath: `circle(${colorRadius}% at 50% 50%)`,
              opacity: colorFillPct > 0 ? 1 : 0,
            }"
          />

          <!-- Clean, Restrained 1:1 Vector Architectural CAD Linework (1800x1238 slice-matched to day.jpg) -->
          <svg
            class="bp-layer bp-svg"
            viewBox="0 0 1800 1238"
            preserveAspectRatio="xMidYMid slice"
            fill="none"
            aria-hidden="true"
            :style="{ opacity: Math.max(0.14, 1 - colorFillPct / 100) }"
          >
            <!-- Stage 0: Survey Anchor Points (Point -> Line) -->
            <g fill="#1c2024">
              <circle
                v-for="(p, i) in anchorPoints"
                :key="'pt-' + i"
                :cx="p.x"
                :cy="p.y"
                r="2.4"
                :style="{ opacity: pt(p.at) * 0.65 }"
              />
            </g>

            <!-- Stage 1: Outer Roads, Canal & Footbridge, Central Double-Ring Plaza -->
            <g class="bp-strokes" stroke="#22262b" stroke-width="1.25">
              <!-- Main Perimeter Roads -->
              <path
                d="M495 304 L1540 486 M1428 468 L1245 966 M1278 1004 L424 854 M448 846 L598 338"
                pathLength="100"
                :style="{ strokeDashoffset: dash(6, 26) }"
              />
              <!-- Left Canal & Wooden Footbridge -->
              <path
                d="M522 362 L352 758 M414 344 L268 696 M318 548 L452 572 M310 568 L444 592"
                pathLength="100"
                :style="{ strokeDashoffset: dash(10, 30) }"
              />
              <!-- Central Road Loop & Double Ring Plaza -->
              <path
                d="M845 466 L1085 508 Q1125 516 1110 560 L1008 824 Q992 864 946 856 L706 814 Q666 806 682 762 L784 498 Q800 458 845 466 Z"
                pathLength="100"
                :style="{ strokeDashoffset: dash(14, 36) }"
              />
              <ellipse
                cx="902"
                cy="658"
                rx="78"
                ry="54"
                pathLength="100"
                :style="{ strokeDashoffset: dash(18, 38) }"
              />
              <ellipse
                cx="902"
                cy="658"
                rx="42"
                ry="29"
                pathLength="100"
                :style="{ strokeDashoffset: dash(22, 42) }"
              />
            </g>

            <!-- Stage 2: Top Terrace Row Houses -->
            <g class="bp-strokes" stroke="#1b1f24" stroke-width="1.2">
              <path
                d="M614 236 L962 296 L948 362 L602 302 Z M632 192 L978 252 L962 296 L614 236 Z M710 206 L696 318 M798 221 L784 333 M884 236 L870 348"
                pathLength="100"
                :style="{ strokeDashoffset: dash(22, 46) }"
              />
            </g>

            <!-- Stage 3: Building 1 — Nexus Tech Lab (Top-Left) -->
            <g class="bp-strokes" stroke="#181b1f" stroke-width="1.4">
              <!-- Main Volume -->
              <path
                d="M578 446 L770 480 L740 566 L548 532 Z M548 532 L548 594 L740 628 L792 544 L792 480 M740 566 L740 628"
                pathLength="100"
                :style="{ strokeDashoffset: dash(28, 52) }"
              />
              <!-- Upper Deck, Satellite Dish & HVAC -->
              <path
                d="M612 406 L748 430 L728 486 L592 462 Z M612 406 L612 454 M748 430 L748 478 M644 402 L644 374 M622 368 Q644 344 668 368"
                pathLength="100"
                :style="{ strokeDashoffset: dash(34, 58) }"
              />
            </g>

            <!-- Stage 4: Building 2 — FlowOps Dispatch Center (Mid-Right) -->
            <g class="bp-strokes" stroke="#181b1f" stroke-width="1.4">
              <path
                d="M1132 504 L1320 538 L1278 632 L1090 598 Z M1090 598 L1090 662 L1278 696 L1320 604 L1320 538 M1278 632 L1278 696"
                pathLength="100"
                :style="{ strokeDashoffset: dash(38, 62) }"
              />
              <!-- Skylight Bays & Conveyor Belt -->
              <path
                d="M1156 516 L1124 590 M1204 524 L1172 598 M1252 532 L1220 606 M1082 646 L1266 680"
                pathLength="100"
                :style="{ strokeDashoffset: dash(44, 66) }"
              />
            </g>

            <!-- Stage 5: Building 3 — NewCrisp Post Office (Mid-Left) -->
            <g class="bp-strokes" stroke="#181b1f" stroke-width="1.4">
              <path
                d="M520 634 L688 664 L656 742 L488 712 Z M488 712 L488 770 L656 800 L688 724 L688 664 M656 742 L656 800"
                pathLength="100"
                :style="{ strokeDashoffset: dash(46, 68) }"
              />
              <!-- Arched Roof & Radio Mast -->
              <path
                d="M548 638 Q610 612 664 660 M546 630 L546 566 M534 584 L558 584"
                pathLength="100"
                :style="{ strokeDashoffset: dash(52, 72) }"
              />
            </g>

            <!-- Stage 6: Building 4 — Portal Personal Studio (Bottom-Right) -->
            <g class="bp-strokes" stroke="#181b1f" stroke-width="1.45">
              <path
                d="M1076 728 L1246 760 L1212 848 L1042 816 Z M1042 816 L1042 878 L1212 910 L1246 822 L1246 760 M1212 848 L1212 910"
                pathLength="100"
                :style="{ strokeDashoffset: dash(54, 74) }"
              />
              <!-- Gable Roof Ridge & Dormer -->
              <path
                d="M1076 728 L1158 708 L1246 760 M1158 708 L1128 832"
                pathLength="100"
                :style="{ strokeDashoffset: dash(60, 76) }"
              />
            </g>

            <!-- Two Minimal Heron-style Signal Accent Markers -->
            <rect
              x="656"
              y="468"
              width="11"
              height="11"
              fill="#d94e2a"
              :style="{ opacity: drawProgress >= 52 ? 1 : 0 }"
            />
            <rect
              x="1146"
              y="788"
              width="11"
              height="11"
              fill="#d94e2a"
              :style="{ opacity: drawProgress >= 72 ? 1 : 0 }"
            />
          </svg>

          <div
            class="bp-scan"
            aria-hidden="true"
            :style="{ opacity: colorFillPct > 35 ? 0 : 1 }"
          >
            <span class="bp-pct">{{ progress }}%</span>
            <div class="bp-scan-line" :style="{ width: Math.min(100, (drawProgress / 76) * 100) + '%' }" />
          </div>
        </template>

        <div v-if="curtain && !resume" class="bp-caption">
          <span class="bp-caption-name">Codeville.</span>
          <span class="bp-caption-progress">{{ waitingForScene && (!openingFrame || progress >= 90) ? '正在准备 3D 首帧' : `${progress}%` }}</span>
        </div>

        <div v-if="!curtain" class="bp-bar top-bar">
          <span>+ &nbsp; JXM · CODEVILLE ARCHIVE</span>
          <span>POINT → LINE → VOLUME &nbsp; +</span>
        </div>

        <div v-if="!curtain" class="bp-bar bottom-bar">
          <div class="bp-title-block">
            <strong>CODEVILLE</strong>
            <span>ARCHITECTURAL 3D STUDIO &amp; POP-UP ARCHIVE</span>
          </div>
          <div class="bp-logs">
            <div v-for="item in visibleLogs" :key="item.text">{{ item.text }}</div>
          </div>
        </div>
      </div>
      <div v-if="split" class="bp-seam" aria-hidden="true">
        <div class="bp-seam-line" :style="{ width: `${seamWidth}%` }" />
        <div class="bp-seam-line bp-seam-lower" :style="{ width: `${seamWidth}%` }" />
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.preloader {
  position: fixed;
  inset: 0;
  z-index: 200;
  overflow: hidden;
  color: #181b1f;
  pointer-events: all;
}

@media (scripting: none) {
  .preloader {
    display: none;
  }
}

.bp-sheet,
.bp-paper,
.bp-projected,
.bp-seam {
  position: absolute;
  inset: 0;
}

.bp-paper {
  background: #f4f2ec;
}

.curtain .bp-paper {
  background: radial-gradient(ellipse at 50% 52%, #faf7ee 18%, #f5f1e7 63%, #efeade);
}

.bp-resume {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: #555954;
  font-size: 13px;
}

.bp-projected {
  bottom: auto;
  height: 100svh;
  container-type: size;
  pointer-events: none;
}

.bp-projection {
  stroke: #2e3837;
  stroke-width: 0.06;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.bp-projection-portrait {
  display: none;
  stroke-width: 0.095;
}

.bp-ink-plaza { stroke: #735347; }
.bp-ink-street { stroke-opacity: 0.63; }
.bp-ink-quay,
.bp-ink-terrace { stroke-opacity: 0.42; }

.bp-survey-guides {
  stroke: #9c7c67;
  stroke-opacity: 0.28;
}

.bp-survey-beacon {
  stroke: #b64f34;
  stroke-width: 0.04;
  transform-box: fill-box;
  transform-origin: center;
  will-change: transform, opacity;
  animation: survey-beacon 1450ms ease-out infinite;
}

@keyframes survey-beacon {
  from { transform: scale(0.72); opacity: 0.56; }
  to { transform: scale(1.95); opacity: 0; }
}

@container (aspect-ratio < 59/50) {
  .bp-projection-wide { display: none; }
  .bp-projection-portrait { display: block; }
}

.bp-layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
  will-change: clip-path, opacity;
}

.bp-strokes path,
.bp-strokes ellipse {
  stroke-dasharray: 100;
}

.bp-svg rect {
  transition: opacity 280ms ease;
}

.bp-scan {
  position: absolute;
  left: 36px;
  right: 36px;
  top: 50%;
  transform: translateY(-50%);
  z-index: 4;
  pointer-events: none;
  transition: opacity 320ms ease;
}

.bp-pct {
  display: inline-block;
  font: 600 11px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
  letter-spacing: 0.08em;
  color: #d94e2a;
  margin-bottom: 6px;
  font-variant-numeric: tabular-nums;
}

.bp-scan-line {
  height: 1px;
  background: #d94e2a;
  opacity: 0.72;
}

.bp-seam {
  pointer-events: none;
}

.bp-caption {
  position: absolute;
  inset: auto 40px 33px;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
}

.bp-caption-name {
  color: #353a34;
  font: 500 28px/1 Georgia, 'Songti SC', serif;
  letter-spacing: -0.04em;
}

.bp-caption-progress {
  color: #6a6258;
  font: 500 11px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
}

.bp-seam-line {
  position: absolute;
  top: 50%;
  left: 50%;
  height: 1px;
  transform: translateX(-50%);
  background: #bb5739;
}

.bp-seam-lower {
  visibility: hidden;
}

.bp-bar {
  position: absolute;
  left: 0;
  right: 0;
  z-index: 6;
  background: rgba(244, 242, 236, 0.94);
  backdrop-filter: blur(8px);
  padding: 18px 36px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  will-change: transform;
}

.top-bar {
  top: 0;
  border-bottom: 1px solid rgba(24, 27, 31, 0.12);
  font: 500 10px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
  letter-spacing: 0.16em;
  color: rgba(24, 27, 31, 0.62);
}

.bottom-bar {
  bottom: 0;
  border-top: 1px solid rgba(24, 27, 31, 0.12);
  align-items: flex-end;
  padding: 18px 36px 22px;
}

.bp-title-block {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.bp-title-block strong {
  font: 700 clamp(22px, 2.8vw, 34px)/0.98 system-ui, -apple-system, sans-serif;
  letter-spacing: -0.03em;
  color: #16191d;
}

.bp-title-block span {
  font: 500 10px/1.3 ui-monospace, SFMono-Regular, Menlo, monospace;
  letter-spacing: 0.14em;
  color: rgba(24, 27, 31, 0.56);
}

.bp-logs {
  font: 400 10px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace;
  letter-spacing: 0.08em;
  color: rgba(24, 27, 31, 0.56);
  text-align: right;
  min-height: 84px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}

.curtain {
  touch-action: none;
}

.split-reveal-leave-active {
  --bp-reveal-ease: cubic-bezier(0.65, 0, 0.24, 1);
}

.split-reveal-leave-active .bp-sheet {
  transition: clip-path var(--bp-reveal-time) var(--bp-reveal-ease);
}

.split-reveal-leave-from .bp-sheet {
  clip-path: polygon(0 0, 100% 0, 100% 50%, 0 50%, 0 50%, 100% 50%, 100% 100%, 0 100%);
}

.split-reveal-leave-to .bp-sheet {
  clip-path: polygon(0 0, 100% 0, 100% 0, 0 0, 0 100%, 100% 100%, 100% 100%, 0 100%);
}

.split-reveal-leave-active .bp-seam-line {
  visibility: visible;
  transition: top var(--bp-reveal-time) var(--bp-reveal-ease),
    background-color var(--bp-reveal-time) ease;
}

.split-reveal-leave-to .bp-seam-line {
  top: 0;
  background: #c9a78c;
}

.split-reveal-leave-to .bp-seam-lower {
  top: 100%;
}

.split-reveal-leave-active .bp-caption {
  transition: opacity 230ms ease;
}

.split-reveal-leave-to .bp-caption {
  opacity: 0;
}

.entry-leave-active {
  transition: opacity 320ms ease-out;
}

.entry-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .entry-leave-active { transition-duration: 160ms; }
}

@media (max-width: 680px) {
  .bp-caption { inset: auto 20px 26px; }
  .bp-bar {
    padding: 14px 18px;
  }
  .top-bar {
    gap: 8px;
    font-size: 9px;
    letter-spacing: 0.1em;
    white-space: nowrap;
  }
  .bp-logs {
    display: none;
  }
}
</style>
