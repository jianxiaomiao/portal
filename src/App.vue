<script setup lang="ts">
import { vArrive } from './arrive'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import SkyVoyageScene from './components/sky-voyage/SkyVoyageScene.vue'
import GallerySky from './components/sky-voyage/GallerySky.vue'
import ProjectSelector from './components/ProjectSelector.vue'
import GardenManifesto from './components/GardenManifesto.vue'
import PagePreloader from './components/PagePreloader.vue'
import { PROJECTS, SITE_PROFILE, type ProjectId } from './config/projects'
import { href } from './catalog'
import type { TownLoadProgress } from './codeville/scene/model'
import TownStage from './components/TownStage.vue'
import AppWindowFrame from './components/AppWindowFrame.vue'
import BlogSection from './components/BlogSection.vue'
import PlaygroundSection from './components/PlaygroundSection.vue'
import NexusMock from './demos/NexusMock.vue'
import FlowOpsMock from './demos/FlowOpsMock.vue'
import NewCrispMock from './demos/NewCrispMock.vue'
import BookhouseMock from './demos/BookhouseMock.vue'
import ReadFreeMock from './demos/ReadFreeMock.vue'

const props = defineProps<{
  route: string
}>()

const entry = ref<TownLoadProgress | null>({ percent: 0, label: '正在启动三维小镇' })
const lifting = ref(false)
const mounted = ref(false)
// The loader and prerendered poster can change scroll anchors during a reload.
function rememberReadingPosition() {
  history.replaceState({ ...history.state, townScrollY: window.scrollY }, '')
}
onMounted(() => {
  mounted.value = true
  if (props.route === '/') window.addEventListener('pagehide', rememberReadingPosition)
})
onBeforeUnmount(() => window.removeEventListener('pagehide', rememberReadingPosition))
function revealPage() {
  if (props.route === '/') {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    const savedY = history.state?.townScrollY
    if (navigation?.type === 'reload' && Number.isFinite(savedY)) {
      window.scrollTo({ top: savedY, behavior: 'instant' })
    }
  }
  lifting.value = true
}
const homeCovered = computed(() => props.route === '/' && !!entry.value && !lifting.value)
function updateEntry(progress: TownLoadProgress | null) {
  if (entry.value) entry.value = progress
}

const activeAppId = ref<ProjectId>('nexus')
const demoRef = ref<{ reset?: () => void } | null>(null)
const wiping = ref(false)
let wipeTimer: ReturnType<typeof setTimeout> | undefined

const activeProject = computed(
  () => PROJECTS.find((p) => p.id === activeAppId.value) ?? PROJECTS[0],
)

const demoMap = {
  nexus: NexusMock,
  flowops: FlowOpsMock,
  newcrisp: NewCrispMock,
  webtsglxt: BookhouseMock,
  readfree: ReadFreeMock,
} as const

watch(activeAppId, () => {
  wiping.value = false
  clearTimeout(wipeTimer)
  requestAnimationFrame(() => {
    wiping.value = true
    wipeTimer = setTimeout(() => {
      wiping.value = false
    }, 720)
  })
})

function handleResetDemo() {
  demoRef.value?.reset?.()
}

function jumpToDemo(id: ProjectId) {
  activeAppId.value = id
  if (typeof document !== 'undefined') {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document
      .getElementById('apps')
      ?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' })
  }
}

// 03 · The Process Gantt Timeline (Staggered Grow + Hover Focus & Dim + Click Jump)
const processRef = ref<HTMLElement | null>(null)
const processVisible = ref(false)
const hoveredMilestone = ref<number | null>(null)
let processObserver: IntersectionObserver | undefined

const processColumns = [
  '01 · 前端启蒙',
  '02 · 桌面与 AI',
  '03 · 工程闭环',
  '04 · 三维世界',
] as const

const processMilestones: {
  col: number
  label: string
  width: string
  left: string
  accent?: boolean
  target: ProjectId | 'world'
}[] = [
  { col: 0, label: 'WebTsglxt · 7 态动态天气沉浸书屋', width: '38%', left: '0%', target: 'webtsglxt' },
  { col: 1, label: 'ReadFree · 液态玻璃 & 六阶段 Agent', width: '38%', left: '20%', target: 'readfree' },
  { col: 2, label: 'Nexus / FlowOps / NewCrisp 全栈矩阵', width: '40%', left: '38%', target: 'nexus' },
  { col: 3, label: 'Codeville 3D 云海小镇 & 霜镇夜邮局', width: '40%', left: '60%', accent: true, target: 'world' },
]

function openMilestone(target: ProjectId | 'world') {
  if (target === 'world') {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById('world')?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' })
    return
  }
  jumpToDemo(target)
}

// 01 · Plan A Gallery Frame Expansion & Masthead Exit (scroll 0 -> 200px expand, exit before town reaches header)
const heroExpand = ref(0)
const navExited = ref(false)
const navMerged = computed(() => heroExpand.value > 0.72)
const townWrapRef = ref<HTMLElement | null>(null)
let heroRaf = 0

function syncHeroScroll() {
  heroRaf = 0
  if (typeof window === 'undefined') return
  const y = Math.max(0, window.scrollY)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // Finish expansion early (within 0 -> 100px) well before the #world / #garden seam enters view
  heroExpand.value = reduced ? 1 : Math.min(1, y / 100)
  const townTop = townWrapRef.value?.getBoundingClientRect().top
  const touchingTown = townTop !== undefined && townTop <= 88
  navExited.value = touchingTown || y > Math.min(340, window.innerHeight * 0.4)
}

function onHeroScroll() {
  if (!heroRaf) {
    heroRaf = requestAnimationFrame(syncHeroScroll)
  }
}

onMounted(() => {
  if (typeof window === 'undefined') return
  syncHeroScroll()
  window.addEventListener('scroll', onHeroScroll, { passive: true })
  window.addEventListener('resize', onHeroScroll, { passive: true })

  if (!processRef.value) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    processVisible.value = true
    return
  }
  processObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[0]
      if (!entry) return
      if (entry.isIntersecting && entry.intersectionRatio >= 0.22) {
        processVisible.value = true
      } else if (!entry.isIntersecting || entry.intersectionRatio < 0.06) {
        processVisible.value = false
        hoveredMilestone.value = null
      }
    },
    { threshold: [0, 0.06, 0.22], rootMargin: '-4% 0px -4% 0px' },
  )
  processObserver.observe(processRef.value)
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('scroll', onHeroScroll)
    window.removeEventListener('resize', onHeroScroll)
    if (heroRaf) cancelAnimationFrame(heroRaf)
  }
  processObserver?.disconnect()
})
</script>

<template>
  <div class="ed-page" :data-route="route">
    <PagePreloader
      v-if="entry && (route === '/' || route === '/explore/')"
      :load="entry" :curtain="route === '/'"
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

    <!-- Main Editorial Gallery Home -->
    <div v-else :class="{ 'home-covered': homeCovered }" :inert="mounted && route === '/' && !!entry">
      <!-- 01 · Plan A Gallery Frame Expansion + Editorial Slogan Masthead -->
      <section
        id="world"
        class="sky-hero"
        :style="{ '--expand': heroExpand }"
      >
        <!-- Frameless Editorial Slogan Masthead (keeps .pb-nav-wrap for ProjectSelector) -->
        <header
          class="pb-nav-wrap"
          :class="{ 'is-merged': navMerged, 'is-exited': navExited }"
        >
          <div class="ed-nav">
            <a class="ed-brand" :href="href('/')">
              <strong>JXM</strong>
            </a>

            <p class="ed-slogan">
              CODEVILLE <span class="ed-slogan-dot" aria-hidden="true">·</span> 像素、光影与可把玩的软件
            </p>

            <div class="ed-nav-actions">
              <a
                class="ed-nav-pill"
                :href="SITE_PROFILE.careerSite"
                target="_blank"
                rel="noopener noreferrer"
              >
                求职站 ↗
              </a>
              <a
                class="ed-nav-pill dark"
                :href="SITE_PROFILE.githubProfile"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub
              </a>
            </div>
          </div>
        </header>

        <!-- GPU-Composited Expanding Sky Canvas Frame -->
        <div class="sky-frame">
          <SkyVoyageScene v-if="route === '/'" :waiting="homeCovered" />

          <div class="pb-shell sky-hero-body">
            <!-- Oversized Translucent Serif Watermark -->
            <div class="sky-watermark ed-serif" aria-hidden="true">CODEVILLE</div>

            <!-- Centered Translucent Glass 3D Town Stage -->
            <div ref="townWrapRef" class="sky-town-wrap">
              <span class="town-wake lower" aria-hidden="true"></span>
              <span class="town-wake upper" aria-hidden="true"></span>
              <TownStage :auto-start="route === '/'" :compact="true" @load-progress="updateEntry" />
            </div>

            <!-- Restrained Editorial Caption Below Town -->
            <div class="sky-caption pb-animate-in">
              <a href="#garden" class="sky-scroll ed-serif">scroll ▾</a>
            </div>
          </div>
        </div>
      </section>

      <!-- 02 · Warm Sand Parallax Manifesto (Exact Screenshot 2!) -->
      <div id="garden">
        <GardenManifesto />
      </div>

      <!-- 03 · Full-Bleed Restrained Brand Theater (5 Projects) -->
      <section id="apps" class="theater-band">
        <GallerySky />
        <div class="pb-shell">
          <div v-arrive class="pb-section-head">
            <div>
              <span class="pb-kicker">02 · LIVE SOFTWARE GALLERY</span>
              <h2 class="pb-title">五大软件「免跳转」原风格试玩展馆</h2>
            </div>
          </div>

          <AppWindowFrame :project="activeProject" @reset="handleResetDemo">
            <template #tabs>
              <ProjectSelector v-model="activeAppId" />
            </template>
            <component :is="demoMap[activeAppId]" ref="demoRef" :key="activeAppId" />
            <div class="wipe-overlay" :class="{ 'wipe-active': wiping }" aria-hidden="true">
              <div class="wbar b1" />
              <div class="wbar b2" />
              <div class="wbar b3" />
            </div>
          </AppWindowFrame>
        </div>
      </section>

      <!-- 04 · Restrained Swiss Gantt Process Timeline -->
      <section id="process" class="process-band">
        <div class="pb-shell">
          <div v-arrive class="pb-section-head">
            <div>
              <span class="pb-kicker">03 · THE PROCESS</span>
              <h2 class="pb-title">建造历程与技术脉络</h2>
            </div>
            <span class="process-year">2025 — 2026</span>
          </div>

          <div
            ref="processRef"
            class="gantt-wrap"
            :class="{ 'is-visible': processVisible, 'has-hover': hoveredMilestone !== null }"
            @mouseleave="hoveredMilestone = null"
          >
            <div class="gantt-cols">
              <div
                v-for="(colLabel, ci) in processColumns"
                :key="colLabel"
                class="gantt-col"
                :class="{ 'is-active': hoveredMilestone === ci }"
                :style="{ '--col-idx': ci }"
              >
                <span>{{ colLabel }}</span>
              </div>
            </div>
            <div class="gantt-bars">
              <div
                v-for="(item, idx) in processMilestones"
                :key="item.label"
                class="gantt-bar-row"
                :style="{ '--row-idx': idx, width: item.width, marginLeft: item.left }"
              >
                <button
                  type="button"
                  class="gantt-bar"
                  :class="{
                    accent: item.accent,
                    'is-focused': hoveredMilestone === idx,
                    'is-dimmed': hoveredMilestone !== null && hoveredMilestone !== idx,
                  }"
                  @mouseenter="hoveredMilestone = idx"
                  @focus="hoveredMilestone = idx"
                  @blur="hoveredMilestone = null"
                  @click="openMilestone(item.target)"
                >
                  <span class="gantt-bar-fill" aria-hidden="true" />
                  <span class="gantt-bar-content">
                    <span class="gantt-dot" aria-hidden="true" />
                    <span class="gantt-label">{{ item.label }}</span>
                    <span class="gantt-arrow" aria-hidden="true">↗</span>
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 05 · Editorial Journal + Dark Rounded Night Post & Playground -->
      <BlogSection @jump-demo="jumpToDemo" />

      <div class="dark-gallery-wrap">
        <div class="pb-shell dark-gallery-card">
          <PlaygroundSection />
        </div>
      </div>

      <!-- Restrained Footer -->
      <footer class="ed-footer">
        <div class="pb-shell ed-footer-inner">
          <div>
            <strong class="ed-serif">{{ SITE_PROFILE.brand }} · Creative Code Gallery</strong>
            <p>
              求职履历请访问
              <a :href="SITE_PROFILE.careerSite" target="_blank" rel="noopener noreferrer" class="ed-u-link">
                myxiaomiao.com ↗
              </a>
              · 本站托管于 GitHub Pages
            </p>
          </div>
          <div class="ed-stack-tags">
            <span v-for="s in SITE_PROFILE.coreStack" :key="s" class="ed-stack-tag">{{ s }}</span>
          </div>
        </div>
      </footer>
    </div>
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
.dark-gallery-wrap {
  background: #f6f0e5;
  padding-bottom: 56px;
}

.dark-gallery-card {
  border-radius: 36px 36px 24px 24px;
  background: #232120;
  color: #f4eee4;
  padding: 12px 24px 28px;
}

.dark-gallery-card :deep(.pb-section) {
  padding-block: 36px;
}

.dark-gallery-card :deep(.pb-kicker) {
  color: rgba(244, 238, 228, 0.55);
}

.dark-gallery-card :deep(.pb-title) {
  color: #f4eee4;
}

.dark-gallery-card :deep(.pb-sub) {
  color: rgba(244, 238, 228, 0.72);
}

.dark-gallery-card :deep(.pb-shell) {
  width: 100%;
}

/* ==================== FOOTER ==================== */
.ed-footer {
  background: #ebe5da;
  border-top: 1px solid rgba(35, 33, 32, 0.08);
  padding-block: 36px;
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
  color: #232120;
}

.ed-footer-inner p {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--pb-muted);
}

.ed-u-link {
  color: #1b3442;
  font-weight: 700;
  border-bottom: 1px solid rgba(27, 52, 66, 0.4);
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
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(35, 33, 32, 0.1);
  font-size: 11.5px;
  color: #3f3a34;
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
