<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import PagePreloader from './components/PagePreloader.vue'
import { href } from './catalog'
import type { TownLoadProgress } from './codeville/scene/model'
import TownStage from './components/TownStage.vue'
import OneTakeStage from './components/OneTakeStage.vue'
import LivingBlueprintPage from './blueprint/LivingBlueprintPage.vue'

const props = defineProps<{
  route: string
}>()

const entry = ref<TownLoadProgress | null>({ percent: 0, label: '正在启动三维小镇' })
const lifting = ref(false)
const resumingHome = ref(false)

function rememberReadingPosition() {
  history.replaceState({ ...history.state, townScrollY: window.scrollY }, '')
}
function detectReadingPosition() {
  if (window.scrollY <= 1) return
  resumingHome.value = true
  window.removeEventListener('scroll', detectReadingPosition)
}
onMounted(() => {
  if (props.route !== '/') return
  window.addEventListener('pagehide', rememberReadingPosition)
  window.addEventListener('scroll', detectReadingPosition, { passive: true })
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  const savedY = history.state?.townScrollY
  if (navigation?.type === 'reload' && Number.isFinite(savedY)) {
    window.scrollTo({ top: savedY, behavior: 'instant' })
  }
  detectReadingPosition()
})
onBeforeUnmount(() => {
  window.removeEventListener('pagehide', rememberReadingPosition)
  window.removeEventListener('scroll', detectReadingPosition)
})

function revealPage() {
  window.removeEventListener('scroll', detectReadingPosition)
  lifting.value = true
}
const homeCovered = computed(() => props.route === '/' && !!entry.value && !lifting.value)
function updateEntry(progress: TownLoadProgress | null) {
  if (!entry.value || (props.route === '/' && !progress)) return
  entry.value = progress
}
</script>

<template>
  <div class="ed-page" :data-route="route">
    <!-- Dedicated /living-blueprint/ Experimental Engineering Portfolio Route -->
    <LivingBlueprintPage v-if="route === '/living-blueprint/'" />

    <template v-else>
      <PagePreloader
        v-if="entry && route === '/explore/'"
        :load="entry"
        @reveal="revealPage" @finished="entry = null"
      />
      <!-- Dedicated /explore/ Full 3D Route -->
      <main v-if="route === '/explore/'" class="ed-explore-wrap">
        <div class="pb-shell">
          <div class="pb-section-head">
            <div>
              <span class="pb-kicker">CODEVILLE 3D WORLD</span>
              <h1 class="pb-title">微缩开发者小镇全屏漫游</h1>
            </div>
            <a class="pb-btn" :href="href('/')">← 返回首页</a>
          </div>
          <TownStage :auto-start="true" :compact="false" @load-progress="updateEntry" />
        </div>
      </main>

      <!-- Main One-Take Spatial Journey Home (Codeville 4 Buildings -> Studio Book -> 5-Chapter Pop-Up Book) -->
      <div v-else :class="{ 'home-covered': homeCovered }">
        <OneTakeStage :home-opening="route === '/'" :resume="resumingHome"
          @load-progress="updateEntry" @reveal="revealPage" @finished="entry = null" />
      </div>
    </template>
  </div>
</template>

<style scoped>
.ed-page {
  --voyage-sky: linear-gradient(180deg, #a7cfe4 0%, #c6e2ed 54%, #dcebe6 82%, var(--pb-bg) 100%);
  min-height: 100vh;
}

.ed-explore-wrap {
  padding-block: 36px 64px;
}

/* ==================== 01. PLAN A GALLERY FRAME EXPANSION + SLOGAN MASTHEAD ==================== */
.sky-hero {
  --expand: 0;
  --nav-h: 68px;
  --frame-inset: 24px;
  position: relative;
  min-height: 100svh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, #fdfcf9 0%, #fdfcf9 74%, #f6f0e5 100%);
  color: #182026;
  overflow: hidden;
}

:global(html:has(.preloader.curtain)) { overflow-anchor: none; }
/* Use native instantaneous history restoration. Anchor navigation retains its smooth scroll. */
:global(html:has(.voyage):not(:has(:target))) { scroll-behavior: auto; }

.sky-frame {
  position: relative;
  flex: 1;
  padding-top: var(--nav-h);
  padding-bottom: 48px;
  background: var(--voyage-sky);
  clip-path: inset(
    calc((1 - var(--expand)) * var(--nav-h))
    calc((1 - var(--expand)) * var(--frame-inset))
    calc((1 - var(--expand)) * 12px)
    calc((1 - var(--expand)) * var(--frame-inset))
    round calc((1 - var(--expand)) * 24px)
  );
  will-change: clip-path;
  transform: translateZ(0);
  backface-visibility: hidden;
}

.sky-frame::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: clamp(56px, 8vw, 128px);
  z-index: 5;
  pointer-events: none;
  background: linear-gradient(transparent, #f6f0e5);
}

#world + #garden :deep(.manifesto-band) { border-top: 0; }

.pb-nav-wrap {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: var(--nav-h, 68px);
  z-index: 60;
  display: flex;
  align-items: center;
  background: transparent;
  transition:
    transform 0.42s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.32s ease;
  will-change: transform, opacity;
  transform: translate3d(0, 0, 0);
  backface-visibility: hidden;
}

.pb-nav-wrap.is-exited {
  transform: translate3d(0, -100%, 0);
  opacity: 0;
  pointer-events: none;
}

.ed-nav {
  width: 100%;
  max-width: 1440px;
  margin-inline: auto;
  padding-inline: clamp(20px, 3vw, 36px);
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 16px;
}

.ed-brand {
  justify-self: start;
  display: inline-flex;
  align-items: center;
}

.ed-brand strong {
  font-size: 16px;
  font-weight: 900;
  letter-spacing: 0.08em;
  color: #182026;
  transition: color 0.28s ease;
}

.ed-slogan {
  margin: 0;
  justify-self: center;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.1em;
  color: rgba(24, 32, 38, 0.78);
  white-space: nowrap;
  transition: color 0.28s ease;
}

.ed-slogan-dot {
  margin-inline: 4px;
  opacity: 0.45;
}

.pb-nav-wrap.is-merged .ed-brand strong,
.pb-nav-wrap.is-merged .ed-slogan {
  color: #142632;
}

.ed-nav-actions {
  justify-self: end;
  display: flex;
  align-items: center;
  gap: 8px;
}

.ed-nav-pill {
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid rgba(24, 32, 38, 0.16);
  background: rgba(255, 255, 255, 0.88);
  color: #182026;
  font-size: 12px;
  font-weight: 600;
  transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
}

.ed-nav-pill:hover {
  background: #ffffff;
  border-color: rgba(24, 32, 38, 0.3);
  transform: translate3d(0, -1px, 0);
}

.ed-nav-pill.dark {
  background: #182026;
  border-color: #182026;
  color: #ffffff;
}

.ed-nav-pill.dark:hover {
  background: #273742;
  border-color: #273742;
}

.sky-hero-body {
  position: relative;
  padding-top: clamp(24px, 3vw, 48px);
}

.sky-watermark {
  text-align: center;
  font-size: clamp(46px, 9.5vw, 118px);
  letter-spacing: 0.18em;
  line-height: 1;
  color: rgba(255, 255, 255, 0.52);
  user-select: none;
  pointer-events: none;
  margin-bottom: -24px;
}

.sky-town-wrap {
  position: relative;
  z-index: 2;
  max-width: 960px;
  margin-inline: auto;
  --tide-period: 8s;
  --tide-ease: cubic-bezier(.45, 0, .35, 1);
  --lift: -6px;
  --dip: 4px;
}

.sky-town-wrap > :deep(.town-glass-frame) {
  position: relative;
}

@media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
  .ed-page[data-route="/"] .sky-hero-body { animation: lift-home 880ms cubic-bezier(.22,.74,.24,1); }
  .ed-page .home-covered .sky-watermark, .ed-page .home-covered .sky-town-wrap,
  .ed-page[data-route="/"] .home-covered .sky-hero-body { animation-play-state: paused; }
  @keyframes lift-home { from { translate: 0 32px; } to { translate: 0 0; } }
}
@media (prefers-reduced-motion: no-preference) {
  .sky-watermark, .sky-town-wrap { animation: voyage-subject 540ms ease-out; }
  @keyframes voyage-subject { from { opacity: 0; } to { opacity: 1; } }
}
.town-wake {
  position: absolute;
  width: clamp(100px, 16vw, 200px);
  aspect-ratio: 3.2;
  pointer-events: none;
  color: rgba(247, 253, 255, .92);
}
.town-wake.lower { left: 3%; bottom: 1%; transform: translate(-50%, 50%) rotate(-7deg); }
.town-wake.upper { right: 3%; top: 1%; transform: translate(50%, -50%) rotate(-7deg); }
.town-wake::before, .town-wake::after {
  content: '';
  position: absolute;
  inset: 0;
  border: 1.5px solid currentColor;
  border-radius: 50%;
  box-shadow: 0 1px 2px rgba(56, 122, 147, .25);
}
.town-wake::after { inset: 12%; }


@media (prefers-reduced-motion: no-preference) {
  .sky-town-wrap > :deep(.town-glass-frame) {
    animation: town-bob var(--tide-period) var(--tide-ease) infinite;
  }
  .town-wake::before, .town-wake::after {
    animation: town-ring var(--tide-period) var(--tide-ease) infinite;
  }
  .town-wake::after { animation-delay: .6s; }
  .town-wake.upper::before { animation-delay: .3s; }
  .town-wake.upper::after { animation-delay: .9s; }
  .sky-town-wrap > :deep(.town-glass-frame.paused),
  .sky-town-wrap:has(.town-glass-frame.paused) .town-wake::before,
  .sky-town-wrap:has(.town-glass-frame.paused) .town-wake::after {
    animation-play-state: paused;
  }
  @keyframes town-bob {
    0%, 100% { transform: translateY(var(--dip)); }
    50% { transform: translateY(var(--lift)); }
  }
  @keyframes town-ring {
    0% { opacity: .7; transform: scale(.8); }
    45% { opacity: 0; transform: scale(1.38); }
    51% { opacity: 0; transform: scale(.53); }
    82% { opacity: .4; }
    100% { opacity: .7; transform: scale(.8); }
  }
}
@media (max-width: 700px) {
  .sky-hero-body { padding-top: 44px; }
  .sky-hero .sky-caption { margin-top: 78px; }
  .sky-hero { padding-bottom: 20px; }
  .sky-hero .sky-watermark { margin-bottom: -6px; font-size: clamp(40px, 10.6vw, 74px); letter-spacing: .12em; }
  .sky-town-wrap { --lift: -3px; --dip: 2px; }
}
@media (prefers-reduced-motion: reduce) {
  .town-wake { opacity: .4; }
}

.sky-caption {
  position: relative;
  z-index: 6;
  max-width: 960px;
  margin: 20px auto 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 16px;
  font-size: 13.5px;
  color: rgba(27, 52, 66, 0.8);
}

.sky-scroll {
  font-size: 12.5px;
  letter-spacing: 0.16em;
  color: rgba(27, 52, 66, 0.65);
  white-space: nowrap;
}

/* ==================== 03. RESTRAINED BRAND THEATER ==================== */
.theater-band {
  position: relative;
  background: var(--voyage-sky);
  padding-block: 68px;
}
.theater-band > .pb-shell { position: relative; }

.wipe-overlay {
  position: absolute;
  inset: 0;
  z-index: 90;
  isolation: isolate;
  pointer-events: none;
  display: flex;
  flex-direction: column;
}

.wbar {
  flex: 1;
  transform: scale3d(0, 1, 1);
  will-change: transform;
  backface-visibility: hidden;
}
.wbar.b1 { background: #d4e6ef; }
.wbar.b2 { background: #e3ece6; }
.wbar.b3 { background: #efe7da; }

.wipe-overlay.wipe-active .wbar {
  animation: edWipeBar 0.68s cubic-bezier(0.76, 0, 0.24, 1) forwards;
}
.wipe-overlay.wipe-active .wbar.b2 { animation-delay: 0.05s; }
.wipe-overlay.wipe-active .wbar.b3 { animation-delay: 0.1s; }

/* ==================== 04. SWISS GANTT PROCESS ==================== */
.process-band {
  background: var(--pb-bg);
  border-top: 1px solid rgba(35, 33, 32, 0.08);
  border-bottom: 1px solid rgba(35, 33, 32, 0.08);
  padding-block: 64px;
  overflow: hidden;
}

.process-year {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12.5px;
  color: var(--pb-muted);
}

.gantt-wrap {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.gantt-cols {
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  color: var(--pb-muted);
}

.gantt-col {
  position: relative;
  padding: 6px 12px 12px;
  transition: color 0.28s var(--ease-smooth);
}

/* Vertical dashed guide lines: scroll-in draws top->bottom, scroll-out retracts upward */
.gantt-col::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: -220px;
  width: 0;
  border-left: 1px dashed rgba(35, 33, 32, 0.16);
  transform-origin: top center;
  transform: scale3d(1, 0, 1);
  will-change: transform;
  backface-visibility: hidden;
  transition:
    transform 0.38s cubic-bezier(0.22, 1, 0.36, 1) 140ms,
    border-color 0.28s ease;
  pointer-events: none;
}

.gantt-col:last-child::after {
  content: '';
  position: absolute;
  right: 0;
  top: 0;
  bottom: -220px;
  width: 0;
  border-right: 1px dashed rgba(35, 33, 32, 0.16);
  transform-origin: top center;
  transform: scale3d(1, 0, 1);
  will-change: transform;
  backface-visibility: hidden;
  transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1) 140ms;
  pointer-events: none;
}

.gantt-wrap.is-visible .gantt-col::before {
  transform: scale3d(1, 1, 1);
  transition:
    transform 0.55s cubic-bezier(0.22, 1, 0.36, 1) calc(var(--col-idx) * 55ms),
    border-color 0.28s ease;
}

.gantt-wrap.is-visible .gantt-col:last-child::after {
  transform: scale3d(1, 1, 1);
  transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1) 220ms;
}

.gantt-col.is-active {
  color: #1b3442;
  font-weight: 700;
}

.gantt-col.is-active::before {
  border-left-color: rgba(27, 52, 66, 0.45);
}

.gantt-bars {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.gantt-bar-row {
  position: relative;
}

.gantt-bar {
  position: relative;
  width: 100%;
  padding: 12px 16px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #f6f0e5;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.01em;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  transform: translate3d(0, 0, 0);
  will-change: transform, opacity;
  backface-visibility: hidden;
  transition:
    transform 0.32s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.32s cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 0.32s ease;
}

.gantt-bar-fill {
  position: absolute;
  inset: 0;
  border-radius: 8px;
  background: #232120;
  transform-origin: left center;
  transform: scale3d(0, 1, 1);
  will-change: transform;
  backface-visibility: hidden;
  transition:
    transform 0.46s cubic-bezier(0.22, 1, 0.36, 1) calc(60ms + (3 - var(--row-idx)) * 55ms),
    background-color 0.25s ease;
}

.gantt-bar.accent .gantt-bar-fill {
  background: #4c7c91;
}

.gantt-wrap.is-visible .gantt-bar-fill {
  transform: scale3d(1, 1, 1);
  transition:
    transform 0.72s cubic-bezier(0.22, 1, 0.36, 1) calc(160ms + var(--row-idx) * 90ms),
    background-color 0.25s ease;
}

.gantt-bar-content {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 9px;
  opacity: 0;
  transform: translate3d(-8px, 0, 0);
  will-change: transform, opacity;
  backface-visibility: hidden;
  transition:
    opacity 0.22s ease calc((3 - var(--row-idx)) * 45ms),
    transform 0.24s ease calc((3 - var(--row-idx)) * 45ms);
}

.gantt-wrap.is-visible .gantt-bar-content {
  opacity: 1;
  transform: translate3d(0, 0, 0);
  transition:
    opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1) calc(380ms + var(--row-idx) * 90ms),
    transform 0.42s cubic-bezier(0.22, 1, 0.36, 1) calc(380ms + var(--row-idx) * 90ms);
}

.gantt-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(246, 240, 229, 0.45);
  flex-shrink: 0;
  will-change: transform;
  transition: transform 0.25s ease, background-color 0.25s ease;
}

.gantt-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gantt-arrow {
  opacity: 0;
  transform: translate3d(-4px, 2px, 0);
  will-change: transform, opacity;
  font-size: 12px;
  transition: opacity 0.24s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

/* Hover Focus & Sibling Dim */
.gantt-bar.is-focused {
  transform: translate3d(0, -2px, 0);
  box-shadow: 0 12px 28px rgba(27, 52, 66, 0.16);
}

.gantt-bar.is-focused .gantt-dot {
  background: #a7cfe4;
  transform: scale3d(1.35, 1.35, 1);
}

.gantt-bar.is-focused .gantt-arrow {
  opacity: 0.9;
  transform: translate3d(0, 0, 0);
}

.gantt-bar.is-dimmed {
  opacity: 0.42;
}

@media (max-width: 860px) {
  .gantt-bar-row {
    width: 100% !important;
    margin-left: 0 !important;
  }
  .gantt-col::before,
  .gantt-col:last-child::after {
    display: none;
  }
}

/* ==================== 05. DARK ROUNDED NIGHT POST & LAB ==================== */
/* ==================== DARKROOM FOOTER ==================== */
.ed-footer {
  background: #171615;
  border-top: 1px solid rgba(255, 240, 214, 0.09);
  padding-block: 36px 44px;
}

.ed-footer-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
}

.ed-footer-inner strong {
  font-size: 16px;
  color: #f3ede4;
}

.ed-footer-inner p {
  margin: 6px 0 0;
  font-size: 13px;
  color: rgba(243, 237, 228, 0.54);
}

.ed-u-link {
  color: #f3ede4;
  font-weight: 600;
  border-bottom: 1px solid rgba(255, 224, 172, 0.35);
  transition: color 0.2s ease, border-color 0.2s ease;
}

.ed-u-link:hover {
  color: #ffd79a;
  border-color: rgba(255, 215, 154, 0.72);
}

.ed-stack-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  max-width: 520px;
}

.ed-stack-tag {
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(255, 248, 236, 0.05);
  border: 1px solid rgba(255, 240, 214, 0.11);
  font-size: 11.5px;
  color: rgba(243, 237, 228, 0.66);
}

@media (max-width: 860px) {
  .sky-hero {
    --nav-h: 60px;
    --frame-inset: 12px;
  }
  .ed-nav {
    grid-template-columns: auto 1fr;
  }
  .ed-slogan {
    display: none;
  }
  .gantt-bar {
    width: 100% !important;
    margin-left: 0 !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sky-frame {
    clip-path: none;
  }
}
</style>
