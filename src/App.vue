<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import ProjectSelector from './components/ProjectSelector.vue'
import DepthRail from './components/DepthRail.vue'
import ChartContours from './components/ChartContours.vue'
import TidalLetter from './components/coast/TidalLetter.vue'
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
// Both a successful curtain exit and the town's poster fallback uncover the page.
watch(entry, current => {
  if (!current && props.route === '/') {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    const savedY = history.state?.townScrollY
    if (navigation?.type === 'reload' && Number.isFinite(savedY)) {
      window.scrollTo({ top: savedY, behavior: 'instant' })
    }
  }
}, { flush: 'post' })
const homeCovered = computed(() => props.route === '/' && !!entry.value && !lifting.value)
function updateEntry(progress: TownLoadProgress | null) {
  if (entry.value) entry.value = progress
}

const activeAppId = ref<ProjectId>('nexus')
const demoRef = ref<{ reset?: () => void } | null>(null)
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


const milestones = [
  { phase: '前端启蒙', title: 'WebTsglxt', detail: '七态动态天气沉浸书屋', target: 'webtsglxt' },
  { phase: '桌面与 AI', title: 'ReadFree', detail: '液态玻璃与六阶段 Agent', target: 'readfree' },
  { phase: '工程闭环', title: 'Nexus / FlowOps / NewCrisp', detail: '全栈协作矩阵', target: 'nexus' },
  { phase: '三维世界', title: 'Codeville 3D', detail: '云海小镇与霜镇夜邮局', target: 'world' },
] as const

function openMilestone(target: ProjectId | 'world') {
  if (target === 'world') document.getElementById('world')?.scrollIntoView()
  else jumpToDemo(target)
}
</script>
<template>
  <div class="ed-page" :data-route="route">
    <PagePreloader v-if="entry && (route === '/' || route === '/explore/')"
      :load="entry" :curtain="route === '/'" @reveal="lifting = true" @finished="entry = null" />
    <main v-if="route === '/explore/'" class="ed-explore-wrap pb-shell">
      <div class="pb-section-head">
        <h1 class="pb-title">微缩开发者小镇全屏漫游</h1>
        <a class="pb-btn" :href="href('/')">← 返回首页</a>
      </div>
      <TownStage :auto-start="true" :compact="false" @load-progress="updateEntry" />
    </main>
    <main v-else class="expedition" :inert="mounted && route === '/' && !!entry">
      <DepthRail />
      <section id="world" class="station base">
        <header class="masthead">
          <a class="ed-brand" :href="href('/')">JXM</a>
          <span class="mast-title">深海科考日志 <i>/</i> <span>Bathymetric Expedition Log</span></span>
          <nav aria-label="站外链接"><a :href="SITE_PROFILE.careerSite" target="_blank" rel="noopener noreferrer">求职站 ↗</a>
            <a :href="SITE_PROFILE.githubProfile" target="_blank" rel="noopener noreferrer">GitHub ↗</a></nav>
        </header>
        <div class="base-plate">
          <p class="datum">STATION 01 · ALT +120m · CODEVILLE BASE</p>
          <div class="base-heading"><h1>Codeville<span>.</span></h1><p>云端小镇</p></div>
          <div class="survey-frame">
            <i v-for="n in 4" :key="n" class="register" aria-hidden="true">+</i>
            <TownStage :auto-start="route === '/'" :covered="homeCovered" :compact="true" @load-progress="updateEntry" />
          </div>
          <div class="base-caption"><a :href="href('explore/')">进入全屏漫游 ↗</a><a href="#garden">下潜至海面 <span>↓</span></a></div>
        </div>
      </section>
      <section id="garden" class="station coast">
        <GardenManifesto />
        <TidalLetter v-if="route === '/'" />
      </section>
      <section id="apps" class="station gallery">
        <ChartContours />
        <div class="section-page">
          <header class="section-heading"><p class="datum">STATION 03 · −20m · SOFTWARE GALLERY</p>
            <h2>浅海展馆</h2><p class="edition-note">五款软件 · 原版风格试玩</p></header>
          <AppWindowFrame :project="activeProject" @reset="handleResetDemo">
            <template #tabs><ProjectSelector v-model="activeAppId" /></template>
            <component :is="demoMap[activeAppId]" ref="demoRef" :key="activeAppId" />
          </AppWindowFrame>
        </div>
      </section>
      <section id="process" class="station shelf">
        <ChartContours />
        <div class="section-page">
          <header class="section-heading"><p class="datum">STATION 04 · −200m · CONTINENTAL SHELF</p>
            <h2>大陆架时间线</h2><p class="edition-note">建造历程 / 2025 — 2026</p></header>
          <ol class="timeline">
            <li v-for="(item, i) in milestones" :key="item.title">
              <button type="button" class="gantt-bar" @click="openMilestone(item.target)">
                <span class="phase"><small>0{{ i + 1 }}</small> {{ item.phase }}</span>
                <strong>{{ item.title }}</strong><span class="milestone-detail">{{ item.detail }}</span>
                <span class="link-arrow" aria-hidden="true">↗</span>
              </button>
            </li>
          </ol>
        </div>
      </section>
      <BlogSection @jump-demo="jumpToDemo" />
      <PlaygroundSection />
      <footer id="benchmark" class="station ed-footer">
        <ChartContours />
        <div class="benchmark">
          <p class="datum">−4000m · ABYSSAL BENCHMARK</p>
          <h2>−4,000<span>m</span></h2>
          <a class="ascend" href="#world">↑ 返回海面</a>
        </div>
        <div class="colophon"><div><strong>{{ SITE_PROFILE.brand }} / Codeville</strong>
          <a :href="SITE_PROFILE.careerSite" target="_blank" rel="noopener noreferrer">求职站 ↗</a>
          <a :href="SITE_PROFILE.githubProfile" target="_blank" rel="noopener noreferrer">GitHub ↗</a></div>
          <small>{{ SITE_PROFILE.coreStack.join(' · ') }}</small></div>
      </footer>
    </main>
  </div>
</template>
