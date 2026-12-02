<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { PROJECTS, type ProjectId, type ProjectItem } from '../config/projects'
import ProjectIntroCard from './ProjectIntroCard.vue'

const props = defineProps<{ modelValue: ProjectId }>()
const emit = defineEmits<{ 'update:modelValue': [id: ProjectId] }>()
const host = ref<HTMLElement>()
const popup = ref<HTMLElement>()
const shown = ref<ProjectItem>()
const above = ref(false)
const left = ref(0)
const width = ref(0)
const top = ref(0)
const arrow = ref(0)
const heightLimit = ref(0)
let anchor: HTMLElement | undefined
let hoverTimer: ReturnType<typeof setTimeout> | undefined
let closeTimer: ReturnType<typeof setTimeout> | undefined

function keepOpen() { clearTimeout(closeTimer) }

function hide() {
  clearTimeout(hoverTimer)
  keepOpen()
  shown.value = undefined
  anchor = undefined
}

function leave() {
  clearTimeout(hoverTimer)
  if (!shown.value) return
  keepOpen()
  closeTimer = setTimeout(hide, 160)
}

let positionFrame = 0
function schedulePosition() {
  if (shown.value && !positionFrame) positionFrame = requestAnimationFrame(position)
}
function position() {
  positionFrame = 0
  if (!host.value || !popup.value || !anchor) return
  const toolbar = host.value.closest('.win-bar') ?? host.value
  const region = toolbar.getBoundingClientRect()
  const strip = host.value.getBoundingClientRect()
  const tab = anchor.getBoundingClientRect()
  if (tab.right <= strip.left || tab.left >= strip.right) return hide()
  left.value = region.left + 4
  width.value = region.width - 8
  const card = popup.value.firstElementChild as HTMLElement
  const fullHeight = card.scrollHeight + card.offsetHeight - card.clientHeight
  const gap = 13
  const navBottom = document.querySelector('.pb-nav-wrap')?.getBoundingClientRect().bottom ?? 0
  const viewport = window.visualViewport
  const viewportTop = viewport?.offsetTop ?? 0
  const viewportBottom = viewportTop + (viewport?.height ?? document.documentElement.clientHeight)
  const spaceAbove = tab.top - Math.max(viewportTop, navBottom)
  const spaceBelow = viewportBottom - tab.bottom
  above.value = spaceBelow < fullHeight + gap + 6 && spaceAbove > spaceBelow
  heightLimit.value = Math.max(64, Math.floor((above.value ? spaceAbove : spaceBelow) - gap - 6))
  const height = Math.min(fullHeight, heightLimit.value)
  top.value = (above.value ? tab.top - height - gap : tab.bottom + gap)
  arrow.value = Math.min(strip.right - 8, Math.max(strip.left + 8, tab.left + tab.width / 2)) - left.value
}

function show(item: ProjectItem, target: HTMLElement) {
  clearTimeout(hoverTimer)
  keepOpen()
  anchor = target
  shown.value = item
  void nextTick(schedulePosition)
}

function hover(item: ProjectItem, event: PointerEvent) {
  if (event.pointerType !== 'mouse') return
  if (shown.value?.id === item.id) {
    keepOpen()
    return
  }
  const target = event.currentTarget as HTMLElement
  hide()
  hoverTimer = setTimeout(() => show(item, target), 1000)
}

function keyboardFocus(item: ProjectItem, event: FocusEvent) {
  const button = event.currentTarget as HTMLElement
  if (button.matches(':focus-visible')) show(item, button.parentElement!)
}

function toggleInfo(item: ProjectItem, event: MouseEvent) {
  if (shown.value?.id === item.id) hide()
  else show(item, (event.currentTarget as HTMLElement).parentElement!)
}

function outside(event: PointerEvent) {
  if (!host.value?.contains(event.target as Node) && !popup.value?.contains(event.target as Node)) hide()
}

function escape(event: KeyboardEvent) {
  if (event.key === 'Escape') hide()
}

watch(() => Boolean(shown.value), (open, _, onCleanup) => {
  if (!open) return
  const observer = new ResizeObserver(schedulePosition)
  if (host.value) observer.observe(host.value)
  if (popup.value) observer.observe(popup.value)
  window.addEventListener('resize', schedulePosition)
  window.addEventListener('scroll', schedulePosition, { passive: true })
  window.visualViewport?.addEventListener('resize', schedulePosition)
  window.visualViewport?.addEventListener('scroll', schedulePosition)
  document.addEventListener('pointerdown', outside)
  document.addEventListener('keydown', escape)
  onCleanup(() => {
    cancelAnimationFrame(positionFrame)
    positionFrame = 0
    observer.disconnect()
    window.removeEventListener('resize', schedulePosition)
    window.removeEventListener('scroll', schedulePosition)
    window.visualViewport?.removeEventListener('resize', schedulePosition)
    window.visualViewport?.removeEventListener('scroll', schedulePosition)
    document.removeEventListener('pointerdown', outside)
    document.removeEventListener('keydown', escape)
  })
}, { flush: 'post' })

watch(() => props.modelValue, () => {
  const tab = host.value?.querySelector<HTMLElement>('[aria-selected="true"]')
  const strip = tab?.closest<HTMLElement>('.apps-selector')
  if (!tab || !strip) return
  const rect = tab.getBoundingClientRect(), bounds = strip.getBoundingClientRect()
  if (rect.left < bounds.left) strip.scrollLeft += rect.left - bounds.left
  if (rect.right > bounds.right) strip.scrollLeft += rect.right - bounds.right
}, { flush: 'post' })

function selectWithKey(event: KeyboardEvent, index: number) {
  const count = PROJECTS.length
  const next = { ArrowRight: (index + 1) % count, ArrowLeft: (index + count - 1) % count, Home: 0, End: count - 1 }[event.key]
  if (next === undefined) return
  event.preventDefault()
  host.value?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus()
  hide()
  emit('update:modelValue', PROJECTS[next].id)
}

onBeforeUnmount(hide)
</script>

<template>
  <div ref="host" class="project-picker">
    <div class="apps-selector" role="tablist" aria-label="选择要试玩的软件" @scroll.passive="schedulePosition">
      <div v-for="(item, index) in PROJECTS" :key="item.id" class="project-tab-wrap"
           @pointerenter="hover(item, $event)" @pointerleave="$event.pointerType === 'mouse' && leave()">
        <button type="button" role="tab" class="app-pill-card"
                :class="{ active: modelValue === item.id }" :aria-selected="modelValue === item.id"
                :tabindex="modelValue === item.id ? 0 : -1" @keydown="selectWithKey($event, index)"
                :aria-describedby="shown?.id === item.id ? 'project-tooltip' : undefined"
                @focus="keyboardFocus(item, $event)" @blur="shown && leave()"
                @click="hide(); emit('update:modelValue', item.id)">
          <span class="app-color-dot" :style="{ background: item.chipColor }" />
          <strong>{{ item.name }}</strong>
        </button>
        <button type="button" class="info-trigger"
                :aria-label="'查看 ' + item.name + ' 项目介绍'" :aria-expanded="shown?.id === item.id"
                :aria-controls="shown?.id === item.id ? 'project-tooltip' : undefined"
                @click="toggleInfo(item, $event)" @blur="shown && leave()"><span aria-hidden="true">i</span></button>
      </div>
    </div>
    <Teleport v-if="shown" to="body">
      <div id="project-tooltip" ref="popup" class="intro-popup" role="tooltip"
         :class="{ above }" :style="{ top: top + 'px', left: left + 'px', width: width + 'px', '--arrow-x': arrow + 'px', '--max-height': heightLimit ? heightLimit + 'px' : undefined }"
         @pointerenter="keepOpen" @pointerleave="$event.pointerType === 'mouse' && leave()">
        <ProjectIntroCard :project="shown" />
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.project-picker { flex: 1 1 420px; min-width: 0; }
.apps-selector {
  display: flex;
  gap: 3px;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: thin;
}
.project-tab-wrap { position: relative; display: flex; flex: 0 0 auto; }
.app-pill-card {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 8px 10px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  color: #42535c;
  font-size: 13px;
  cursor: pointer;
  transition: background-color .18s var(--ease-settle);
}
.app-pill-card:hover { background: rgba(255, 255, 255, .65); }
.app-pill-card.active { color: #193642; background: white; border-color: #cbd7dc; }
.app-pill-card:focus-visible, .info-trigger:focus-visible { outline-offset: -3px; }
.app-color-dot { width: 8px; height: 8px; border-radius: 50%; }
.info-trigger { display: none; }
.intro-popup {
  position: fixed;
  z-index: 130;
}
.intro-popup .app-intro-strip {
  margin: 0;
  max-height: var(--max-height, none);
  overflow: auto;
}
.intro-popup::before {
  content: '';
  position: absolute;
  left: var(--arrow-x);
  top: 0;
  width: 14px;
  height: 14px;
  background: var(--pb-surface-warm);
  border: solid var(--pb-border);
  border-width: 1px 0 0 1px;
  transform: translate(-50%, -6px) rotate(45deg);
  pointer-events: none;
}
.intro-popup.above::before {
  top: auto;
  bottom: 0;
  transform: translate(-50%, 6px) rotate(225deg);
}
@media (hover: none), (pointer: coarse), (max-width: 640px) {
  .app-pill-card { min-height: 44px; padding-inline: 10px 40px; gap: 6px; }
  .app-color-dot { width: 10px; height: 10px; }
  .info-trigger {
    display: grid;
    place-items: center;
    position: absolute;
    right: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 44px;
    height: 44px;
    border: 0;
    background: transparent;
    color: #52525b;
    cursor: pointer;
  }
  .info-trigger span {
    display: grid;
    place-items: center;
    width: 19px;
    height: 19px;
    border: 1.5px solid;
    border-radius: 50%;
    font: bold 13px Georgia, serif;
  }

}
</style>
