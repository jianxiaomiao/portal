<script setup lang="ts">
import { provide, computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { media } from '../catalog'
import { SITE_PROFILE, type ProjectId } from '../config/projects'
import { railStops } from '../codeville/scene/railStops'
import { buildings, type Place, type Hotspot } from '../codeville/content'
import type { ModelFormat, TownLoadProgress } from '../codeville/scene/model'
import type { WorldSnapshot } from '../codeville/worldState'
import type { mountTown } from '../codeville/mount'
import { sceneAssetBase } from '../codeville/content'
import type { BookController } from '../book/book'
import '../book/style.css'
import { useArtifactScroll } from './trials/useArtifactScroll'
import TrialOverlay from './trials/TrialOverlay.vue'
import { trials } from './trials/catalog'
import SoundSwitch from '../codeville/SoundSwitch.vue'
import HomeOpening from './home-opening/HomeOpening.vue'

const EnvironmentPanel = defineAsyncComponent(() => import('../codeville/EnvironmentPanel.vue'))
const props = defineProps<{ homeOpening?: boolean; resume?: boolean }>()
const emit = defineEmits<{ loadProgress: [progress: TownLoadProgress | null]; reveal: []; finished: [] }>()
const openingFinished = ref(false)
const sceneSettling = ref(false)
const enteringHome = ref(false)
let titleTimer: ReturnType<typeof setTimeout> | undefined
function finishOpening() {
  openingFinished.value = true
  enteringHome.value = townReady.value && !props.resume && activeStop.value.id === 'home'
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  emit('finished')
  if (props.resume && trackRef.value) {
    const track = trackRef.value
    const p = -track.getBoundingClientRect().top / Math.max(1, track.offsetHeight - window.innerHeight)
    scrollToStop(STOPS[nearestStop(p)])
  }
  if (enteringHome.value) titleTimer = setTimeout(() => { enteringHome.value = false }, 1150)
}

interface StageStop {
  id: string
  label: string
  short: string
  targetP: number
  climate: Omit<WorldSnapshot, 'festival'>
  kicker: string
  title: string
  projectId?: ProjectId
  dark?: boolean
}

// 6 pure Codeville stops aligned with CameraRig dwell plateaus
const STOPS: StageStop[] = [
  {
    id: 'home',
    climate: { timeOfDay: 'day', season: 'spring', weather: 'clear' },
    label: '全镇俯瞰',
    short: '全镇',
    targetP: railStops.home,
    kicker: 'ACT I · DAYLIGHT STUDIO',
    title: 'Codeville.',
  },
  {
    id: 'NX',
    climate: { timeOfDay: 'day', season: 'summer', weather: 'clear' },
    label: 'Nexus 科技研究所',
    short: 'NX',
    targetP: railStops.NX,
    kicker: '01 / TECH LAB',
    title: 'Nexus.',
    projectId: 'nexus',
  },
  {
    id: 'FO',
    climate: { timeOfDay: 'dusk', season: 'autumn', weather: 'wind' },
    label: 'FlowOps 调度中心',
    short: 'FO',
    targetP: railStops.FO,
    kicker: '02 / DISPATCH CENTER',
    title: 'FlowOps.',
    projectId: 'flowops',
  },
  {
    id: 'NC',
    climate: { timeOfDay: 'dusk', season: 'autumn', weather: 'rain' },
    label: 'NewCrisp 通信邮局',
    short: 'NC',
    targetP: railStops.NC,
    kicker: '03 / POST & CHAT',
    title: 'NewCrisp.',
    projectId: 'newcrisp',
  },
  {
    id: 'ST',
    climate: { timeOfDay: 'night', season: 'winter', weather: 'snow' },
    label: '个人工作室 · 入夜',
    short: '入夜',
    targetP: railStops.ST,
    kicker: '04 / NIGHTFALL',
    title: 'Nightfall.',
    dark: true,
  },
  {
    id: 'ST-inside',
    climate: { timeOfDay: 'night', season: 'winter', weather: 'snow' },
    label: '工作室室内 · 案头藏书',
    short: '工作室',
    targetP: railStops.inside,
    kicker: '05 / THE STUDIO · 点击室内 ①③④⑤⑥ 探索',
    title: 'Studio.',
    dark: true,
  },
]

const trackRef = ref<HTMLElement | null>(null)
const townSlotRef = ref<HTMLElement | null>(null)
const bookSlotRef = ref<HTMLElement | null>(null)

const progress = ref(0)
const townLoad = ref<TownLoadProgress | null>({ percent: 0, label: '正在准备三维小镇' })
const townReady = computed(() => townLoad.value?.percent === 100)
const delayedHeader = ref(false)
let headerTimer: ReturnType<typeof setTimeout>
const headerVisible = computed(() => !props.homeOpening || openingFinished.value || delayedHeader.value)
const customClimate = ref(false)
function applyClimate() {
  if (!customClimate.value) townOwner?.world?.set(activeStop.value.climate)
}
function restoreClimate() {
  customClimate.value = false
  applyClimate()
}
const soundSwitch = ref<InstanceType<typeof SoundSwitch>>()
const soundHint = ref(false)
let scrollInput = false
let hintShown = false
function continueTour() {
  if (activeStopIndex.value === 0) {
    hintShown = true
    soundHint.value = false
    void soundSwitch.value?.startTourSound()
  }
  scrollToStop(STOPS[activeStopIndex.value + 1])
}
const bookReady = ref(false)
const bookUnavailable = ref(false)
const freeRoam = ref(false)
const hidden = ref(false)

// Alice-in-Wonderland Book Portal states: closed -> diving -> open -> exiting -> closed
type BookPortalStage = 'closed' | 'diving' | 'open' | 'exiting'
const bookPortal = ref<BookPortalStage>('closed')
const isBookOpen = computed(() => bookPortal.value === 'open')
const isBookOverlayVisible = computed(() => bookPortal.value !== 'closed')

const archive = ref<'blog' | 'lab' | null>(null)
const showSections = ref(false)
const trialId = ref<ProjectId>()
const pendingTrial = ref<ProjectId>()
const readingProject = ref(false)
const indexOpen = ref(false)
const stopsOpen = ref(false)
const stopsTrigger = ref<HTMLButtonElement>()
function selectStop(stop: StageStop) {
  stopsOpen.value = false
  stopsTrigger.value?.focus({ preventScroll: true })
  scrollToStop(stop)
}
function dismissStops(event: PointerEvent) {
  if (!(event.target instanceof Element && event.target.closest('.ot-rail'))) stopsOpen.value = false
}
const trialOpen = computed(() => Boolean(trialId.value || pendingTrial.value || indexOpen.value || archive.value))
const settled = ref(false)
const overlayId = computed(() => trialId.value ?? (pendingTrial.value || freeRoam.value || isBookOverlayVisible.value ? undefined : activeStop.value.projectId))
const trialScene = () => townOwner?.trialScene
let returnStop = 0
let returnFocus: HTMLElement | null = null

let townOwner: ReturnType<typeof mountTown> | undefined
let townMountEl: HTMLElement | undefined
let bookCtrl: BookController | undefined
let bookMounting = false
let bookLoad: Promise<void> | undefined
let scrollRaf = 0
let resizeRaf = 0
let paintObserver: PerformanceObserver | undefined
let paintDeadline: ReturnType<typeof setTimeout> | undefined

const activeStopIndex = ref(0)
let requestedStop: number | null = null
let gestureStart: number | null = null
let snapTimer: ReturnType<typeof setTimeout> | undefined
const journalTarget = ref('')
const pickedPlace = ref<Place | null>(null)
const roamHint = ref(false)
provide('postal-stamp', () => townOwner?.world?.sound.cue('stamp'))
watch([indexOpen, trialId], ([index, trial]) => { if (index || trial) townOwner?.world?.sound.cue('page') })
watch([isBookOverlayVisible, hidden], ([book, invisible]) => townOwner?.world?.sound.duck(book || invisible))
let hintTimer: ReturnType<typeof setTimeout> | undefined

function nearestStop(p: number) {
  return STOPS.reduce((best, stop, i) =>
    Math.abs(p - stop.targetP) < Math.abs(p - STOPS[best].targetP) ? i : best, 0)
}
function syncHud(p: number) {
  if (!townReady.value) return
  const index = nearestStop(p)
  settled.value = Math.abs(p - STOPS[index].targetP) < .0005 && Math.abs(progress.value - STOPS[index].targetP) < .001
  activeStopIndex.value = index
  if (settled.value && pendingTrial.value && trialScene()?.framed && trials[pendingTrial.value].stop === STOPS[index].id) {
    trialId.value = pendingTrial.value
    pendingTrial.value = undefined
  }
  if (requestedStop === index && settled.value) requestedStop = null
}
function toggleRoam() {
  clearTimeout(hintTimer)
  cancelTour()
  freeRoam.value = !freeRoam.value
  pickedPlace.value = null
  roamHint.value = freeRoam.value
  if (freeRoam.value) hintTimer = setTimeout(() => { roamHint.value = false }, 2200)
  else scrollToStop(STOPS[activeStopIndex.value])
}
const activeStop = computed(() => STOPS[activeStopIndex.value])
const chapterChanged = ref(false)
watch(activeStop, () => {
  if (!freeRoam.value) applyClimate()
  townOwner?.world?.sound.cue('page')
  enteringHome.value = false
  chapterChanged.value = true
})
const activeTitleChars = computed(() => Array.from(activeStop.value.title))
const isDarkHud = computed(() => Boolean(activeStop.value.dark))

const townPaused = computed(
  () => hidden.value || bookPortal.value === 'open' ||
    (props.homeOpening && !openingFinished.value && !sceneSettling.value),
)
const bookSleeping = computed(
  () => hidden.value || bookPortal.value === 'closed',
)

function syncPlayback() {
  townOwner?.setPaused(townPaused.value)
  if (bookCtrl) {
    if (bookSleeping.value) bookCtrl.sleep()
    else bookCtrl.wake()
  }
}

watch([townPaused, bookSleeping], syncPlayback)

watch([progress, freeRoam], ([p, roaming]) => {
  townOwner?.setLockControls(!roaming)
  if (bookPortal.value === 'closed') {
    townOwner?.setScrollProgress(roaming ? null : p)
  }
})

async function ensureBookMounted() {
  if (bookLoad) return bookLoad
  if (bookCtrl || !bookSlotRef.value) return
  bookLoad = loadBook()
  return bookLoad
}
async function loadBook() {
  bookMounting = true
  try {
    const { mountBook } = await import('../book/book.js')
    if (!bookSlotRef.value) return
    const assetBaseUrl = `${sceneAssetBase}book/`
    bookCtrl = mountBook(bookSlotRef.value, {
      initialState: 'cover',
      lockPanorama: true,
      embedded: true,
      showChrome: true,
      keyboardNav: true,
      assetBaseUrl,
    })
    if (bookSleeping.value) bookCtrl.sleep()
    await bookCtrl.ready
    bookUnavailable.value = false
    bookReady.value = true
    syncPlayback()
  } catch (err) {
    bookCtrl?.dispose()
    bookCtrl = undefined
    bookUnavailable.value = true
    console.warn('绘本暂时无法展开', err)
  } finally {
    bookMounting = false
    bookLoad = undefined
  }
}

let bookTrigger: HTMLElement | null = null
const bookBack = ref<HTMLButtonElement>()
async function enterBookPortal() {
  if (bookPortal.value !== 'closed') return
  const trigger = document.activeElement
  bookTrigger = trigger instanceof HTMLElement ? trigger : null
  bookTrigger?.blur()
  cancelTour()
  freeRoam.value = false
  bookPortal.value = 'diving'
  // 1. Fly Town camera straight into pedestal book ⑤ while waking Book behind the veil
  townOwner?.setDiveBook(true)
  const mountPromise = ensureBookMounted()
  await new Promise((r) => setTimeout(r, 720))
  await mountPromise
  if (bookPortal.value !== 'diving') return
  if (!bookReady.value) {
    townOwner?.setDiveBook(false)
    bookPortal.value = 'closed'
    await nextTick()
    bookTrigger?.focus({ preventScroll: true })
    return
  }
  // The reader opens the cover after the camera hand-off.
  bookPortal.value = 'open'
  await nextTick()
  bookBack.value?.focus({ preventScroll: true })
  syncPlayback()
}

async function exitBookPortal() {
  if (bookPortal.value !== 'open') return
  bookBack.value?.blur()
  bookPortal.value = 'exiting'
  try {
    if (bookCtrl) {
      await bookCtrl.setTargetState('cover')
    }
  } catch {
    /* ignore */
  }
  await new Promise((r) => setTimeout(r, 240))
  bookPortal.value = 'closed'
  await nextTick() // Restore the viewport's scroll range before anchoring the desk.
  scrollToStop(STOPS[5])
  townOwner?.setScrollProgress(railStops.inside)
  townOwner?.setDiveBook(false)
  await nextTick()
  bookTrigger?.focus({ preventScroll: true })
  syncPlayback()
}

function handleStudioHotspot(hotspot: Hotspot) {
  if (hotspot === 'Notes') {
    void enterBookPortal()
  } else if (hotspot === 'Computer') {
    openTrial('webtsglxt')
  } else if (hotspot === 'Board') {
    openJournal('delivery')
  } else if (hotspot === 'Books') {
    openJournal()
  } else if (hotspot === 'Frostwick') {
    openArchive('lab')
  }
}

function readScrollProgress() {
  scrollRaf = 0
  const track = trackRef.value
  if (!track || typeof window === 'undefined') return
  const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight)
  const rect = track.getBoundingClientRect()
  const raw = Math.min(1, Math.max(0, -rect.top / maxScroll))
  if (raw !== progress.value && !trialOpen.value && !freeRoam.value && !isBookOverlayVisible.value) {
    if (scrollInput && openingFinished.value && raw > progress.value && !hintShown) {
      hintShown = true
      soundHint.value = !townOwner?.world?.sound.enabled && !soundSwitch.value?.manuallyMuted()
    }
    scrollInput = false
    progress.value = raw
    if (townLoad.value === null) return
    if (requestedStop === null && openingFinished.value && Math.abs(raw - STOPS[activeStopIndex.value].targetP) > .0005) {
      gestureStart ??= activeStopIndex.value
      clearTimeout(snapTimer)
      snapTimer = setTimeout(() => {
        const nearest = nearestStop(raw)
        const origin = gestureStart ?? activeStopIndex.value
        const delta = raw - STOPS[origin].targetP
        const adjacent = Math.max(0, Math.min(STOPS.length - 1, origin + Math.sign(delta)))
        scrollToStop(STOPS[nearest === origin && Math.abs(delta) > .006 ? adjacent : nearest])
      }, 170)
    }
  }
  // Silently preload the 5-chapter pop-up book once user passes NewCrisp
  if (townReady.value && raw >= 0.45 && !bookUnavailable.value && !bookCtrl && !bookMounting) {
    void ensureBookMounted()
  }
}

function onResize() {
  onScroll()
  if (!props.homeOpening || openingFinished.value || !townReady.value || hidden.value) return
  // Render the resized home camera once before parking the canvas behind the ink again.
  townOwner?.setPaused(false)
  cancelAnimationFrame(resizeRaf)
  resizeRaf = requestAnimationFrame(() => {
    resizeRaf = requestAnimationFrame(syncPlayback)
  })
}

function onScroll() {
  if (!scrollRaf) scrollRaf = requestAnimationFrame(readScrollProgress)
}

function onTourInput(event: Event) {
  if ((event.type === 'wheel' || event.type === 'touchmove') && !trialOpen.value && !freeRoam.value && !isBookOverlayVisible.value) scrollInput = true
  if (!event.defaultPrevented && !trialOpen.value && !wheelCooling.value) cancelTour()
}

function cancelTour() {
  clearTimeout(snapTimer)
  requestedStop = null
}

function scrollToStop(stop: StageStop) {
  const track = trackRef.value
  if (!track || townLoad.value === null) return
  clearTimeout(snapTimer)
  if (freeRoam.value) {
    freeRoam.value = false
    pickedPlace.value = null
    roamHint.value = false
  }
  gestureStart = null
  settled.value = Math.abs(progress.value - stop.targetP) < .0005 && settled.value
  requestedStop = STOPS.indexOf(stop)
  progress.value = stop.targetP
  const top = track.getBoundingClientRect().top + window.scrollY
    + Math.max(1, track.offsetHeight - window.innerHeight) * stop.targetP
  window.scrollTo({ top, behavior: 'instant' })
}

function openJournal(target: ProjectId | 'delivery' | undefined = undefined) {
  journalTarget.value = target === 'newcrisp' || target === 'flowops' || target === 'delivery'
    ? 'flowops-outbox-and-newcrisp-sync' : target === 'webtsglxt' ? 'webtsglxt-weather-glass-ui' : target === 'readfree' ? 'readfree-liquid-glass-and-agent' : ''
  openArchive('blog')
}

function rememberEntry() {
  if (trialOpen.value) return
  returnStop = activeStopIndex.value
  returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
  showSections.value = activeStop.value.id === 'ST-inside'
}

function openTrial(projectId?: ProjectId) {
  rememberEntry()
  if (!projectId) showSections.value = true
  archive.value = null
  cancelTour()
  readingProject.value = Boolean(projectId && (indexOpen.value || !townReady.value))
  indexOpen.value = !projectId
  pendingTrial.value = undefined
  trialScene()?.frameTrial(Boolean(projectId))
  if (!projectId) {
    trialId.value = undefined
    return
  }
  const destination = STOPS.find(stop => stop.id === trials[projectId].stop)!
  const alreadyFramed = townReady.value && activeStop.value === destination && settled.value && trialScene()?.framed
  if (townReady.value && !alreadyFramed) {
    trialId.value = undefined
    pendingTrial.value = projectId
  } else trialId.value = projectId
  scrollToStop(destination)
}
function retireTrial() {
  if (!trialOpen.value) return
  trialScene()?.frameTrial(false)
  archive.value = null
  indexOpen.value = false
  pendingTrial.value = undefined
  trialId.value = undefined
}
async function closeTrial() {
  const station = trialId.value && STOPS.find(stop => stop.id === trials[trialId.value!].stop)
  retireTrial()
  scrollToStop(station || STOPS[returnStop])
  await nextTick()
  const fallbackSelector = returnFocus?.matches('.trial-label') ? '.trial-label' : '.ot-index-btn'
  const target = returnFocus?.isConnected ? returnFocus : trackRef.value?.querySelector<HTMLElement>(fallbackSelector)
  target?.focus({preventScroll:true})
}

function openArchive(section: 'blog' | 'lab') {
  rememberEntry()
  showSections.value = true
  cancelTour()
  pendingTrial.value = undefined
  trialId.value = undefined
  indexOpen.value = false
  archive.value = section
  trialScene()?.frameTrial(true)
}
const wheelCooling = useArtifactScroll(trialOpen, closeTrial)

watch(townLoad, (load) => {
  if (load === null && pendingTrial.value) {
    trialId.value = pendingTrial.value
    pendingTrial.value = undefined
  }
})

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    if (stopsOpen.value) { stopsOpen.value = false; stopsTrigger.value?.focus(); return }
    if (trialOpen.value) void closeTrial()
    else if (bookPortal.value === 'open') void exitBookPortal()
    else if (pickedPlace.value) pickedPlace.value = null
    else if (freeRoam.value) toggleRoam()
  }
}

function updateVisibility() {
  hidden.value = document.hidden
}

function modelFormat(): ModelFormat {
  return new URLSearchParams(location.search).get('model') === 'meshopt' ? 'meshopt' : 'raw'
}
async function startTown() {
  if (townOwner || !townSlotRef.value) return
  try {
    const { mountTown: loadTown } = await import('../codeville/mount')
    if (!townSlotRef.value) return
    townMountEl = document.createElement('div')
    townMountEl.className = 'cv-root'
    townSlotRef.value.append(townMountEl)
    townOwner = loadTown(
      townMountEl,
      true,
      modelFormat(),
      false,
      (p) => {
        townLoad.value = p
        if (p?.percent === 100 && (pendingTrial.value || trialId.value || archive.value)) trialScene()?.frameTrial(true)
        emit('loadProgress', p)
      },
      'home',
      true,
      handleStudioHotspot,
      syncHud,
      place => { if (freeRoam.value) pickedPlace.value = place },
    )
    applyClimate()
    townOwner.setScrollProgress(freeRoam.value ? null : progress.value)
    syncPlayback()
  } catch (err) {
    townLoad.value = null
    console.warn('小镇已切换为静态封面', err)
    emit('loadProgress', null)
  }
}

onMounted(() => {
  // A slow transfer can outlast the pen. A buffered model only needs the
  // ordinary ink-to-poster handoff while its renderer finishes parsing.
  headerTimer = setTimeout(() => {
    if (townLoad.value && townLoad.value.percent < 80) delayedHeader.value = true
  }, Math.max(0, 2700 - performance.now()))
  updateVisibility()
  document.addEventListener('pointerdown', dismissStops)
  document.addEventListener('visibilitychange', updateVisibility)
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('wheel', onTourInput, { passive: true })
  window.addEventListener('touchmove', onTourInput, { passive: true })
  window.addEventListener('touchstart', onTourInput, { passive: true })
  window.addEventListener('resize', onResize, { passive: true })
  window.addEventListener('keydown', onKeyDown)
  readScrollProgress()
  if (props.homeOpening && !props.resume && window.PerformanceObserver?.supportedEntryTypes.includes('paint')
    && !performance.getEntriesByName('first-contentful-paint').length) {
    // Leave the first presentation of the paper and ink free of WebGL context creation.
    const startAfterPaint = () => {
      if (!paintObserver) return
      paintObserver.disconnect()
      paintObserver = undefined
      clearTimeout(paintDeadline)
      void startTown()
    }
    paintObserver = new PerformanceObserver(list => {
      if (list.getEntriesByName('first-contentful-paint').length) startAfterPaint()
    })
    paintObserver.observe({ type: 'paint', buffered: true })
    paintDeadline = setTimeout(startAfterPaint, 250)
  } else {
    void startTown()
  }
})

onBeforeUnmount(() => {
  paintObserver?.disconnect()
  paintObserver = undefined
  clearTimeout(paintDeadline)
  clearTimeout(hintTimer)
  clearTimeout(snapTimer)
  clearTimeout(headerTimer)
  clearTimeout(titleTimer)
  cancelAnimationFrame(resizeRaf)
  if (scrollRaf) cancelAnimationFrame(scrollRaf)
  document.removeEventListener('pointerdown', dismissStops)
  document.removeEventListener('visibilitychange', updateVisibility)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('wheel', onTourInput)
  window.removeEventListener('touchmove', onTourInput)
  window.removeEventListener('touchstart', onTourInput)
  window.removeEventListener('resize', onResize)
  window.removeEventListener('keydown', onKeyDown)
  townOwner?.dispose()
  townMountEl?.remove()
  bookCtrl?.dispose()
})
</script>

<template>
  <div ref="trackRef" class="ot-track" :data-stop="activeStop.id" :data-settled="settled" :data-wheel-cooldown="wheelCooling || undefined" :data-locked="Boolean(trialOpen || freeRoam || isBookOverlayVisible)" :class="{ 'static-cover': townLoad === null, drafting: homeOpening && !openingFinished, entering: enteringHome }">
    <div class="ot-sticky" :class="{ 'is-dark': isDarkHud, 'trial-active': trialOpen }">
      <!-- Full-Bleed Codeville 3D Town -->
      <div
        class="ot-layer ot-town-layer" :inert="trialOpen || isBookOverlayVisible"
        :aria-hidden="isBookOverlayVisible || undefined"
        :class="{ 'is-diving': bookPortal === 'diving' || bookPortal === 'open' }"
      >
        <div ref="townSlotRef" class="ot-town-slot" :class="{ 'is-roaming': freeRoam }">
          <HomeOpening v-if="homeOpening" :resume="resume" :load="townLoad"
            @settle="sceneSettling = true" @reveal="emit('reveal')" @finished="finishOpening" />
          <img v-else
            class="ot-poster"
            :class="{ 'is-hidden': townReady }"
            :src="media('day.jpg')"
            alt="Codeville 3D 小镇"
            width="1800"
            height="1238"
          />
        </div>
      </div>

      <!-- Minimal Frameless Top Bar (Slimmed down: Diegetic UI lives inside the 3D Studio) -->
      <header :inert="!headerVisible || trialOpen || isBookOverlayVisible" class="ot-nav" :class="{ 'is-hidden': isBookOverlayVisible, 'ink-hidden': !headerVisible }">
        <button type="button" class="ot-brand" @click="scrollToStop(STOPS[0])">
          <strong>JXM</strong>
          <i aria-hidden="true" />
          <span>CODEVILLE</span>
        </button>

        <div class="ot-nav-tools">
          <nav class="ot-nav-links" aria-label="主导航">
            <button
              type="button"
              class="ot-nav-btn accent"
              :aria-pressed="freeRoam"
              @click="toggleRoam" :disabled="!townReady"
            >
              {{ freeRoam ? '退出漫游' : '自由漫游' }}
            </button>
            <button type="button" class="ot-nav-btn ot-index-btn" @click="openTrial()">作品 ≡</button>
            <a
              class="ot-nav-link"
              :href="SITE_PROFILE.githubProfile"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub ↗
            </a>
          </nav>
          <SoundSwitch ref="soundSwitch" class="ot-sound" :class="{ breathing: soundHint }" @animationend="soundHint = false" @click="soundHint = false" :sound="townOwner?.world?.sound" :disabled="!townReady" />
        </div>
      </header>

      <!-- Unified Frameless Monumental Typography (Pier Gorelli line-clip + Möbius char stagger) -->
      <div class="ot-type-stage" :inert="trialOpen || freeRoam || isBookOverlayVisible" :class="{ 'is-dark': isDarkHud, 'is-hidden': freeRoam || isBookOverlayVisible }" >

          <div :key="activeStop.id" class="ot-type-block" :class="{ arriving: chapterChanged }">
            <div class="ot-kicker-wrap">
              <span class="ot-kicker">{{ activeStop.kicker }}</span>
            </div>

            <div class="ot-title-mask">
              <h1 class="ot-title" :aria-label="activeStop.title">
                <span
                  v-for="(ch, i) in activeTitleChars"
                  :key="activeStop.id + '-' + i"
                  class="ot-char"
                  :style="{ '--i': i }"
                >{{ ch === ' ' ? '\u00A0' : ch }}</span>
              </h1>
            </div>

            <p v-if="activeStop.id === 'home'" class="ot-subtitle">代码与纸艺搭起的微缩小镇</p>
            <div v-if="activeStop.projectId || activeStop.id === 'ST-inside'" class="ot-inline-actions">
              <template v-if="activeStop.projectId">
                <button
                  type="button"
                  class="ot-inline-link primary"
                  @click="openTrial(activeStop.projectId)"
                >
                  {{ trials[activeStop.projectId].action }}
                </button>
                <span class="ot-inline-sep" aria-hidden="true">/</span>
                <button type="button" class="ot-inline-link" @click="openJournal(activeStop.projectId)">
                  {{ activeStop.projectId === 'nexus' ? '手记目录' : '开发手记' }}
                </button>
              </template>
              <template v-else-if="activeStop.id === 'ST-inside'">
                <button type="button" class="ot-inline-link primary" @click="enterBookPortal">
                  翻开 ⑤ 《不可见之境》 ↗
                </button>
                <span class="ot-inline-sep" aria-hidden="true">/</span>
                <button type="button" class="ot-inline-link" @click="openTrial('webtsglxt')">
                  ① 软件控制台
                </button>
                <span class="ot-inline-sep" aria-hidden="true">/</span>
                <button type="button" class="ot-inline-link" @click="openJournal(activeStop.projectId)">
                  ③ 开发手记
                </button>
                <span class="ot-inline-sep" aria-hidden="true">/</span>
                <button type="button" class="ot-inline-link" @click="openArchive('lab')">
                  ⑥ 暗房实验
                </button>
              </template>
            </div>
          </div>

      </div>

      <TrialOverlay v-if="openingFinished || trialOpen"
        :reading="readingProject || townLoad === null" :traveling="Boolean(pendingTrial)"
        :archive="archive" :target-slug="journalTarget" :show-sections="showSections" :id="overlayId" :open="Boolean(trialId)" :index="indexOpen" :scene="trialScene"
        :settled="townReady ? settled && (!trialId || activeStop.id === trials[trialId].stop) : Boolean(trialId)"
        :fallback="townLoad === null" @index="openTrial()" @open="openTrial" @close="closeTrial" @journal="openJournal" @lab="openArchive('lab')" />

      <small v-if="bookUnavailable && activeStop.id === 'ST-inside' && !trialOpen" class="ot-load-note" role="status">绘本暂时无法展开，可阅读工作室手记</small>
      <small v-if="openingFinished && !townReady && !trialOpen" class="ot-load-note" role="status">{{
        townLoad === null ? '静态小镇 · 可从「作品」阅读项目与手记' :
        townLoad.percent >= 80 ? '正在展开小镇…' : '正在载入小镇 · ' + townLoad.percent + '%'
      }}</small>
      <!-- Minimal Right 1px Progress Rail -->
      <nav v-if="townLoad !== null"
        class="ot-rail" :inert="trialOpen || freeRoam || isBookOverlayVisible"
        :class="{ 'is-dark': isDarkHud, 'is-hidden': freeRoam || isBookOverlayVisible }"
        aria-label="漫游章节进度"
      >
        <button ref="stopsTrigger" type="button" class="stop-picker" aria-label="选择导览站点"
          :aria-expanded="stopsOpen" :disabled="!townReady" @click="stopsOpen = !stopsOpen">
          <i v-for="(_, idx) in STOPS" :key="idx" :class="{current: idx === activeStopIndex}" aria-hidden="true" />
        </button>
        <div v-if="stopsOpen" class="stop-list" aria-label="导览站点">
          <button v-for="(station, idx) in STOPS" :key="station.id" type="button"
            :aria-current="idx === activeStopIndex ? 'step' : undefined" @click="selectStop(station)">{{ station.label }}</button>
        </div>
        <button
          v-for="(stop, idx) in STOPS"
          :key="stop.id"
          type="button"
          class="ot-rail-dot"
          :class="{ active: idx === activeStopIndex }"
          :title="stop.label"
          :aria-label="stop.label"
          :aria-current="idx === activeStopIndex ? 'step' : undefined"
          @click="scrollToStop(stop)"
        >
          <span class="ot-rail-label">{{ stop.short }}</span>
          <i class="ot-rail-tick" aria-hidden="true" />
        </button>
      </nav>

      <button v-if="townReady && openingFinished && activeStopIndex < STOPS.length - 1 && !freeRoam && !trialOpen && !isBookOverlayVisible"
        type="button" class="ot-explore-cue" @click="continueTour">
        {{ activeStopIndex + 1 }} / {{ STOPS.length }} · {{ activeStopIndex === 0 ? '开始导览' : '向下探索' }} <span aria-hidden="true">↓</span>
      </button>
      <small v-else-if="townReady && openingFinished && !freeRoam && !trialOpen && !isBookOverlayVisible" class="ot-explore-cue">6 / 6</small>
      <EnvironmentPanel v-if="freeRoam && !trialOpen && !isBookOverlayVisible && townOwner?.world" remember-roam :custom-climate="customClimate" @manual="customClimate = true" @restore="restoreClimate" :world="townOwner.world" @plaza="townOwner.lookAtPlaza()" />
      <Transition name="roam-note">
        <div v-if="freeRoam && (roamHint || pickedPlace)" class="ot-roam-note" role="status">
          <template v-if="pickedPlace">
            <strong>{{ pickedPlace === 'hub' ? '中央控制台' : buildings[pickedPlace].name }}</strong>
            <p>{{ pickedPlace === 'hub' ? '小镇各站的路口在这里交汇。' : buildings[pickedPlace].description }}</p>
            <button type="button" @click="pickedPlace = null" aria-label="关闭建筑详情">×</button>
          </template>
          <template v-else>拖拽旋转 · 滚轮或双指缩放 · 点击建筑</template>
        </div>
      </Transition>

      <!-- Alice-in-Wonderland Full-Screen 3D Pop-Up Book Theater -->
      <div
        class="ot-book-theater"
        :class="{
          'is-diving': bookPortal === 'diving',
          'is-open': isBookOpen,
          'is-exiting': bookPortal === 'exiting',
        }"
        :aria-hidden="!isBookOpen" :inert="!isBookOpen"
      >
        <div ref="bookSlotRef" class="ot-book-slot" />
        <button
          v-if="isBookOpen"
          type="button"
          ref="bookBack" class="ot-book-back" aria-label="← 合书返回工作室"
          @click="exitBookPortal"
        >
          ← <span class="book-wide-label">合书返回工作室</span><span class="book-short-label">返回</span>
        </button>
      </div>
    </div>


  </div>
</template>

<style scoped>
.ot-track {
  position: relative;
  height: 620svh;
  background: #f4f2ec;
}

.ot-sticky {
  position: sticky;
  top: 0;
  width: 100%;
  height: 100svh;
  overflow: clip;
  background: #f4f2ec;
  transition: background-color 650ms cubic-bezier(0.16, 1, 0.3, 1);
}

.ot-sticky.is-dark {
  background: #162b35;
}

.ot-layer {
  position: absolute;
  inset: 0;
  transition:
    transform 760ms cubic-bezier(0.22, 1, 0.36, 1),
    filter 620ms ease;
}

.ot-town-layer.is-diving {
  transform: scale(1.12);
  filter: brightness(0.72);
}

.ot-town-slot,
.ot-book-slot {
  position: relative;
  width: 100%;
  height: 100%;
}

.ot-town-slot :deep(.cv-root),
.ot-town-slot :deep(.cv-canvas) {
  width: 100%;
  height: 100%;
}

.ot-town-slot :deep(.controls) {
  display: none !important;
}

.ot-poster {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: opacity 500ms ease;
  pointer-events: none;
}

.ot-poster.is-hidden {
  opacity: 0;
}

/* Keep the existing HUD in place while the registered first frame opens. */
.drafting .ot-rail, .drafting .ot-type-stage { opacity:0; }
@media (scripting: none) {
  .drafting .ot-nav, .drafting .ot-rail, .drafting .ot-type-stage { opacity:1; }
}
@media (prefers-reduced-motion:no-preference) {
  .entering {
    --arrival-ease: cubic-bezier(.2,.72,.22,1);
    --title-rise: 16px;
  }
  .entering :is(.ot-rail, .ot-type-stage) { transition: none; }
  .entering .ot-kicker { animation: home-fade 300ms ease-out 120ms backwards; }
  .entering .ot-title-mask { animation: home-title-clip 620ms var(--arrival-ease) 200ms backwards; }
  .entering .ot-char {
    animation: home-letter 520ms var(--arrival-ease) calc(200ms + var(--i) * 12ms) backwards;
  }
  .entering .ot-rail-dot { animation: home-fade 320ms ease-out 680ms backwards; }
  .entering .ot-explore-cue { animation: home-fade 300ms ease-out 700ms backwards; }
  .ot-explore-cue span { animation: home-nudge 1100ms ease-in-out 900ms 2; }
}
@keyframes home-nudge { 50% { transform: translateY(3px); } }
.ot-explore-cue {
  position:absolute; right:clamp(16px,3vw,42px); bottom:clamp(18px,3vh,30px); z-index:10;
  display:inline-flex; align-items:center; gap:7px; padding:8px 2px;
  border:0; background:transparent; color:#4e483e; cursor:pointer;
  font:500 11px/1.4 ui-monospace,monospace; letter-spacing:.08em;
}
.ot-explore-cue span { color:#ad4b2d; }
@keyframes home-fade { from { opacity: 0; visibility: hidden; } }
@keyframes home-title-clip {
  from { clip-path: inset(-40px -40px 0); }
  to { clip-path: inset(-40px); }
}
@keyframes home-letter { from { opacity: 0; transform: translateY(var(--title-rise)); } }
@keyframes home-rule { from { transform: scaleY(0); } }
@keyframes home-signature { from { opacity: 0; transform: translateX(var(--signature-x)); } }
@media (max-width:780px) and (prefers-reduced-motion:no-preference) {
  .entering { --title-rise: 8px; }
  .entering .ot-brand { animation-duration: 320ms; }
  .entering .ot-brand :is(strong, i) { animation: none; }
}
@media (prefers-reduced-motion:reduce) {
  .ot-track :is(.ot-nav, .ot-rail, .ot-type-stage) { transition:none; }
}

/* Minimal Awwwards Frameless Top Bar */
.ot-nav {
  position: absolute;
  top: 26px;
  left: 40px;
  right: 40px;
  z-index: 12;
  display: flex;
  align-items: center;
  justify-content: space-between;
  pointer-events: none;
  transition: opacity 320ms ease, transform 320ms ease;
}

.ot-nav.ink-hidden { opacity:0; visibility:hidden; }
@media (prefers-reduced-motion:no-preference) {
  .ot-sound.breathing:not([aria-pressed="true"]) {animation:sound-breath 2.5s ease-in-out;}
  @keyframes sound-breath {50% {box-shadow:0 0 0 4px #dbb57845,0 0 12px #e8c78955;}}
}
.ot-nav.is-hidden {
  opacity: 0;
  transform: translateY(-10px);
  pointer-events: none;
}

.ot-brand {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 11px;
  border: 0;
  padding: 6px 0;
  background: transparent;
  color: #151a20;
  cursor: pointer;
  text-shadow: 0 1px 14px rgba(244, 242, 236, 0.9);
  transition: opacity 200ms ease;
}

.ot-brand:hover {
  opacity: 0.72;
}

.ot-brand strong {
  font: 700 14px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
  letter-spacing: 0.16em;
}

.ot-brand i {
  display: block;
  width: 1px;
  height: 11px;
  background: currentColor;
  opacity: 0.34;
}

.ot-brand span {
  font: 500 11px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
  letter-spacing: 0.18em;
  opacity: 0.72;
}

.is-dark .ot-brand {
  color: #efe5cc;
  text-shadow: 0 2px 14px rgba(8, 16, 24, 0.85);
}

.ot-nav-links {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 22px;
  padding: 8px 18px;
  border-radius: 999px;
  background: rgba(244, 242, 236, 0.44);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.is-dark .ot-nav-links {
  background: rgba(16, 33, 43, 0.52);
}

.ot-nav-btn,
.ot-nav-link {
  position: relative;
  font: 500 12px/1 system-ui, -apple-system, sans-serif;
  letter-spacing: 0.06em;
  color: #161b21;
  text-decoration: none;
  padding: 4px 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  transition: color 180ms ease;
}

.ot-nav-btn::after,
.ot-nav-link::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -2px;
  height: 1px;
  background: currentColor;
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform 240ms cubic-bezier(0.16, 1, 0.3, 1);
}

.ot-nav-btn:not(.accent):hover::after,
.ot-nav-btn:focus-visible::after,
.ot-nav-link:hover::after {
  transform: scaleX(1);
}



.ot-nav-btn.accent[aria-pressed='true'] {
  color: #60291b;
}

.ot-nav-btn.accent[aria-pressed='true']::after {
  transform: scaleX(1);
}

.is-dark .ot-nav-btn,
.is-dark .ot-nav-link {
  color: rgba(239, 229, 204, 0.92);
}

.is-dark .ot-nav-btn.accent[aria-pressed='true'] {
  color: #dfc48d;
}

/* Unified Frameless Bottom-Left Kinetic Typography (Pier Gorelli + Möbius) */
.ot-type-stage {
  position: absolute;
  left: 40px;
  bottom: 34px;
  z-index: 10;
  pointer-events: none;
  transition: opacity 280ms ease;
}

.ot-type-stage.is-hidden {
  opacity: 0;
}

.ot-type-block {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.ot-kicker-wrap {
  margin-bottom: 6px;
}

.ot-kicker {
  display: inline-block;
  font: 600 11px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace;
  letter-spacing: 0.18em;
  color: #60291b;
  text-shadow: 0 1px 12px rgba(244, 242, 236, 0.85);
}

.ot-type-stage.is-dark .ot-kicker {
  color: #dfc48d;
  text-shadow: 0 2px 14px rgba(10, 22, 30, 0.9);
}

.ot-title-mask {
  overflow: visible;
}

.ot-title {
  margin: 0;
  display: inline-flex;
  font-family: Georgia, 'Songti SC', 'STSong', serif;
  font-weight: 500;
  font-size: clamp(56px, 8.2vw, 126px);
  line-height: 0.94;
  letter-spacing: -0.045em;
  color: #14181d;
  text-shadow: 0 4px 28px rgba(244, 242, 236, 0.78);
}

.ot-type-stage.is-dark .ot-title {
  color: #f3ecde;
  text-shadow: 0 6px 32px rgba(8, 18, 26, 0.85);
}

.ot-char {
  display: inline-block;
  will-change: transform, opacity;
}

/* Inline Frameless Actions Beneath Monumental Title */
.ot-inline-actions {
  pointer-events: auto;
  margin-top: 14px;
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 2px 0;
  background: transparent;
}

.ot-type-stage.is-dark .ot-inline-actions {
  background: transparent;
}

.ot-inline-link {
  position: relative;
  border: 0;
  padding: 2px 0;
  background: transparent;
  font: 500 12px/1.2 system-ui, -apple-system, sans-serif;
  letter-spacing: 0.05em;
  color: #161b21;
  cursor: pointer;
}

.ot-inline-link.primary {
  color: #91391e;
  font-weight: 600;
}

.ot-type-stage.is-dark .ot-inline-link {
  color: rgba(239, 229, 204, 0.88);
}

.ot-type-stage.is-dark .ot-inline-link.primary {
  color: #ebd097;
}

.ot-inline-link::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -2px;
  height: 1px;
  background: currentColor;
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform 240ms cubic-bezier(0.16, 1, 0.3, 1);
}

.ot-inline-link:hover::after {
  transform: scaleX(1);
}

.ot-inline-sep {
  font-size: 11px;
  opacity: 0.35;
  color: #161b21;
}

.ot-type-stage.is-dark .ot-inline-sep {
  color: #efe5cc;
}

@media (prefers-reduced-motion:no-preference) {
  .ot-type-block.arriving { --title-rise:10px; }
  .arriving .ot-char { animation:home-letter 360ms ease-out calc(var(--i) * 10ms) backwards; }
  .arriving :is(.ot-kicker,.ot-inline-actions) { animation:home-fade 280ms ease-out backwards; }
}

/* Minimal Right 1px Progress Rail */
.ot-rail {
  position: absolute;
  right: 18px;
  top: 50%;
  transform: translateY(-50%);
  z-index: 14;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  transition: opacity 280ms ease;
}

.ot-rail.is-hidden {
  opacity: 0;
  pointer-events: none;
}

.ot-rail-dot {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 3px 4px;
  border: 0;
  background: transparent;
  color: rgba(22, 26, 31, 0.52);
  cursor: pointer;
}

.ot-rail.is-dark .ot-rail-dot {
  color: rgba(239, 229, 204, 0.5);
}

.ot-rail-label {
  font: 500 10px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
  letter-spacing: 0.08em;
  background:#f6f1e6dc; color:#65351f; padding:3px 5px; border-radius:5px;
  opacity: 0;
  transform: translateX(4px);
  transition: opacity 180ms ease, transform 180ms ease;
}

.ot-rail-dot:hover .ot-rail-label,
.ot-rail-dot.active .ot-rail-label {
  opacity: 1;
  transform: translateX(0);
}

.ot-rail-tick {
  display: block;
  width: 10px;
  height: 1.5px;
  background: currentColor;
  transition: width 220ms cubic-bezier(0.16, 1, 0.3, 1), background-color 220ms ease;
}

.ot-rail-dot.active {
  color: #60291b;
}

.ot-rail.is-dark .ot-rail-dot.active {
  color: #dfc48d;
}

.ot-rail-dot.active .ot-rail-tick {
  width: 24px;
}

/* Alice-in-Wonderland Full-Screen 3D Book Theater */
.ot-book-theater {
  position: absolute;
  inset: 0;
  z-index: 30;
  background: #162b35;
  opacity: 0;
  transform: scale(0.92);
  pointer-events: none;
  transition:
    opacity 620ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 720ms cubic-bezier(0.22, 1, 0.36, 1);
}

.ot-book-theater.is-diving {
  opacity: 0.32;
  transform: scale(0.96);
}

.ot-book-theater.is-open {
  opacity: 1;
  transform: scale(1);
  pointer-events: auto;
}

.ot-book-theater.is-exiting {
  opacity: 0;
  transform: scale(0.94);
  pointer-events: none;
}

.ot-book-back {
  position: absolute;
  top: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 40;
  padding: 8px 18px;
  border-radius: 999px;
  border: 1px solid rgba(223, 196, 141, 0.36);
  background: rgba(16, 33, 43, 0.78);
  backdrop-filter: blur(10px);
  color: #f1e6cc;
  font: 500 12px/1 system-ui, -apple-system, sans-serif;
  letter-spacing: 0.08em;
  cursor: pointer;
  transition: background 180ms ease, border-color 180ms ease, color 180ms ease;
}

.book-short-label { display:none; }
.ot-book-back:hover {
  background: #dfc48d;
  border-color: #dfc48d;
  color: #10212b;
}

/* A paper-coloured bottom edge keeps the typography legible over both cloud and pavement. */
.ot-track:not([data-stop="home"]) .ot-type-stage::before {
  content: '';
  position: absolute;
  pointer-events: none;
  z-index: -1;
  inset: -80px -120px -40px -46px;
  background: linear-gradient(to top, #f6f1e6 3%, #f6f1e6ed 44%, #f6f1e6d9 66%, transparent);
  mask-image: linear-gradient(to right, black 64%, transparent);
}
.ot-track[data-stop="ST"] .ot-type-stage::before {
  background: linear-gradient(to top, #182b32ed, #182b32d9 60%, transparent);
}
.ot-track:not([data-stop="home"]) .ot-type-stage { isolation:isolate; }
.ot-track:not([data-stop="home"]) .ot-type-block { width:fit-content; max-width:100%; }
.ot-track:not([data-stop="home"]) .ot-kicker { color:#86371e; text-shadow:none; }
.ot-track[data-stop="ST"] .ot-kicker { color:#f2cf91; }
.ot-track[data-stop="ST-inside"] :is(.ot-title, .ot-inline-link, .ot-inline-sep) { color:#252923; text-shadow:none; }
.ot-track[data-stop="ST-inside"] .ot-inline-link.primary { color:#883b24; }
.ot-track:not([data-stop="home"]) .ot-brand,
.ot-track:not([data-stop="home"]) .ot-explore-cue {
  color:#373a32;
  background:#f6f1e6f2;
  border:1px solid #6d634b45;
  border-radius:999px;
  padding-inline:10px;
  text-shadow:none;
}
.ot-track:not([data-stop="home"]) .ot-rail-dot.active { color:#8e391f; }
.ot-track[data-stop="ST"] .ot-rail-dot.active { color:#f5d8a0; }
.ot-track .ot-sticky.is-dark .ot-brand {
  background:rgba(16,33,43,.72); color:#f4ebd9; border-color:#dfc48d40;
}
@media (max-width:650px) {
  .ot-book-theater :deep(.unseen-book-root header .brand) { display:none; }
  .ot-book-theater :deep(.unseen-book-root header) { justify-content:flex-end; }
  .ot-book-back { left:4.5%; top:2.8%; transform:none; min-height:36px; }
  .ot-book-back .book-wide-label { display:none; }
  .ot-book-back .book-short-label { display:inline; }
}
.ot-town-slot:not(.is-roaming) :deep(canvas[data-map]) { touch-action:pan-y!important; }
.ot-sticky.is-dark .ot-explore-cue { color:#fff1d4; background:#152b34ce; border-radius:14px; padding-inline:9px; }
.ot-roam-note { position:absolute; z-index:15; bottom:30px; left:50%; transform:translateX(-50%);
  width:max-content; max-width:calc(100% - 34px); border-radius:12px; padding:10px 17px;
  color:#252d2d; background:#f5f1e7ef; box-shadow:0 2px 18px #1b282319; font-size:13px; }
.ot-roam-note:has(strong) { width:min(350px,88%); padding-right:36px; }
.ot-roam-note p { margin:.3em 0; }.ot-roam-note button { position:absolute;right:7px;top:5px;background:none;border:0;cursor:pointer; }
.roam-note-enter-active,.roam-note-leave-active { transition:opacity 200ms; }
.roam-note-enter-from,.roam-note-leave-to { opacity:0; }
@media(max-width:780px) {
 .ot-track .ot-explore-cue { bottom:auto; top:62px; }
}
.trial-active .ot-rail, .trial-active .ot-inline-actions, .trial-active .ot-nav-links { opacity:0; }
.trial-active .ot-type-stage { opacity:.38; }
.trial-active .ot-town-slot :deep(.pin) { visibility:hidden; }
@media(max-width:780px){ .trial-active .ot-type-stage {opacity:0;} }
@media (max-width: 780px) {
  .ot-nav {
    top: 14px;
    left: 16px;
    right: 16px;
  }
  .ot-brand :is(span, i) {
    display: none;
  }
  .ot-type-stage {
    left: 18px;
    bottom: 22px;
    right: 44px;
  }
  .ot-inline-actions { column-gap:8px; row-gap:6px; }
  .ot-track:not([data-stop="home"]) .ot-type-stage::before { mask-image:none; }
  .ot-rail-label {
    display: none;
  }
}
</style>

<style scoped>
.ot-subtitle {
  margin: 8px 0 0;
  color: #39413f;
  font: 500 clamp(11px, .88vw, 13px)/1.5 system-ui, sans-serif;
  letter-spacing: .12em;
}
.ot-nav-tools { display:flex; align-items:center; gap:8px; }
.ot-sound {
  display:grid; place-items:center; pointer-events:auto; cursor:pointer;
  width:36px; height:36px; padding:0; border-radius:50%;
  border:1px solid #6f726541; color:#303b38; background:#f4f2ec88;
  -webkit-backdrop-filter:blur(12px); backdrop-filter:blur(12px);
}
.ot-sound:focus-visible { outline:2px solid currentColor; outline-offset:3px; }
.is-dark .ot-sound, .ot-sticky:has(.app[data-theme="night"]) .ot-sound {
  color:#f1e6cf; background:#152b37b3; border-color:#e2d2b447;
}

.ot-track.static-cover {height:100svh}
.ot-load-note { position:absolute;top:70px;right:clamp(16px,3vw,40px);z-index:12;color:#38443e;background:#f5f0e4eb;border-radius:12px;padding:3px 9px;font:11px/1.5 system-ui; }
.stop-picker,.stop-list { display:none }
@media(max-width:780px) {
  .ot-rail {right:8px}
  .ot-rail > .ot-rail-dot {display:none}
  .ot-rail:has(.stop-list) {z-index:20}
  .ot-sticky:has(.stop-list) :deep(.trial-label),
  .ot-sticky:has(.stop-list) :deep(.trial-wire) {opacity:0;pointer-events:none}
  .stop-picker {display:flex;flex-direction:column;align-items:flex-end;justify-content:center;gap:12px;width:44px;height:88px;padding:0 13px 0 0;background:transparent;border:0;color:inherit}
  .stop-picker i {display:block;width:10px;height:2px;background:#746e62}
  .stop-picker .current {width:23px;background:#ac4834}
  .is-dark .stop-picker i {background:#b9b4aa}
  .is-dark .stop-picker .current {background:#edd1a1}
  .stop-list {display:grid;position:absolute;right:100%;top:50%;transform:translateY(-50%);background:#f5f1e7f5;color:#303b37;border:1px solid #52594d36;border-radius:9px;padding:4px;box-shadow:0 3px 16px #22362720}
  .stop-list button {min-height:44px;text-align:left;white-space:nowrap;background:transparent;color:inherit;border:0;padding:0 12px;font:12px system-ui}
  .stop-list [aria-current] {color:#99432b}
  .ot-nav :is(.ot-brand,.ot-nav-btn,.ot-nav-link,.ot-sound) {position:relative}
  .ot-nav :is(.ot-brand,.ot-nav-btn,.ot-nav-link,.ot-sound)::before {content:'';position:absolute;left:50%;top:50%;width:max(100%,44px);height:44px;transform:translate(-50%,-50%)}
  .ot-load-note {top:55px}
}

.trial-active .ot-sound { visibility:hidden; }
@media(max-width:780px) {
  .ot-nav-tools {gap:7px}
  .ot-nav-links {gap:15px;padding:7px 13px}
  .ot-sound {width:32px;height:32px}
}
</style>
<style>
html:has(.ed-page[data-route="/"] .ot-track) { scrollbar-width:none; }
html:has(.ed-page[data-route="/"] .ot-track)::-webkit-scrollbar { display:none; }
html:has(.ot-track) body { overflow-x:clip; overflow-y:visible; }
html:has(.ot-track[data-locked="true"], .ot-track[data-wheel-cooldown]) { overflow:hidden; }
</style>
