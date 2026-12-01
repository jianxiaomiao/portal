<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { PROJECTS, type ProjectId, type ProjectItem } from '../config/projects'
import ProjectIntroCard from './ProjectIntroCard.vue'

defineProps<{ modelValue: ProjectId }>()
const emit = defineEmits<{ 'update:modelValue': [id: ProjectId] }>()
const host = ref<HTMLElement>()
const popup = ref<HTMLElement>()
const shown = ref<ProjectItem>()
const above = ref(false)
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

function position() {
  if (!host.value || !popup.value || !anchor) return
  const region = host.value.getBoundingClientRect()
  const tab = anchor.getBoundingClientRect()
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
  top.value = (above.value ? tab.top - height - gap : tab.bottom + gap) - region.top
  arrow.value = tab.left - region.left + tab.width / 2
}

function show(item: ProjectItem, target: HTMLElement) {
  clearTimeout(hoverTimer)
  keepOpen()
  anchor = target
  shown.value = item
  void nextTick(position)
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
  if (!host.value?.contains(event.target as Node)) hide()
}

function escape(event: KeyboardEvent) {
  if (event.key === 'Escape') hide()
}

watch(() => Boolean(shown.value), (open, _, onCleanup) => {
  if (!open) return
  const observer = new ResizeObserver(position)
  if (host.value) observer.observe(host.value)
  if (popup.value) observer.observe(popup.value)
  window.addEventListener('resize', position)
  window.addEventListener('scroll', position, { passive: true })
  window.visualViewport?.addEventListener('resize', position)
  window.visualViewport?.addEventListener('scroll', position)
  document.addEventListener('pointerdown', outside)
  document.addEventListener('keydown', escape)
  onCleanup(() => {
    observer.disconnect()
    window.removeEventListener('resize', position)
    window.removeEventListener('scroll', position)
    window.visualViewport?.removeEventListener('resize', position)
    window.visualViewport?.removeEventListener('scroll', position)
    document.removeEventListener('pointerdown', outside)
    document.removeEventListener('keydown', escape)
  })
}, { flush: 'post' })

onBeforeUnmount(hide)
</script>

<template>
  <div ref="host" class="project-picker">
    <div class="apps-selector" role="tablist" aria-label="选择要试玩的软件">
      <div v-for="item in PROJECTS" :key="item.id" class="project-tab-wrap"
           @pointerenter="hover(item, $event)" @pointerleave="$event.pointerType === 'mouse' && leave()">
        <button type="button" role="tab" class="app-pill-card"
                :class="{ active: modelValue === item.id }" :aria-selected="modelValue === item.id"
                :aria-describedby="shown?.id === item.id ? 'project-tooltip' : undefined"
                @focus="keyboardFocus(item, $event)" @blur="shown && leave()"
                @click="hide(); emit('update:modelValue', item.id)">
          <span class="app-color-dot" :style="{ background: item.chipColor }" />
          <span class="app-pill-text"><strong>{{ item.name }}</strong><small>{{ item.badge }}</small></span>
        </button>
        <button type="button" class="info-trigger"
                :aria-label="'查看 ' + item.name + ' 项目介绍'" :aria-expanded="shown?.id === item.id"
                :aria-controls="shown?.id === item.id ? 'project-tooltip' : undefined"
                @click="toggleInfo(item, $event)" @blur="shown && leave()"><span aria-hidden="true">i</span></button>
      </div>
    </div>
    <div v-if="shown" id="project-tooltip" ref="popup" class="intro-popup" role="tooltip"
         :class="{ above }" :style="{ top: top + 'px', '--arrow-x': arrow + 'px', '--max-height': heightLimit ? heightLimit + 'px' : undefined }"
         @pointerenter="keepOpen" @pointerleave="$event.pointerType === 'mouse' && leave()">
      <ProjectIntroCard :project="shown" />
    </div>
  </div>
</template>

<style scoped>
.apps-selector {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}

.app-pill-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border-radius: 16px;
  border: 2px solid #18181b;
  background: #ffffff;
  box-shadow: 3px 3px 0 #18181b;
  cursor: pointer;
  text-align: left;
  transition: transform 0.22s var(--ease-bouncy), background 0.2s ease;
}

.app-pill-card:hover {
  transform: translate(-1px, -2px);
}

.app-pill-card.active {
  background: #18181b;
  color: #ffffff;
  transform: translate(-1px, -3px);
  box-shadow: 5px 5px 0 var(--pb-orange);
}

.app-color-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid #18181b;
  flex-shrink: 0;
}

.app-pill-card.active .app-color-dot {
  border-color: #ffffff;
}

.app-pill-text strong {
  display: block;
  font-size: 13.5px;
}
.app-pill-text small {
  font-size: 11px;
  opacity: 0.78;
}

.project-picker { position: relative; }
.project-tab-wrap { position: relative; display: flex; min-width: 0; }
.app-pill-card { width: 100%; }
.info-trigger { display: none; }
.intro-popup {
  position: absolute;
  z-index: 10;
  inset-inline: 0;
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
  border: solid #18181b;
  border-width: 2px 0 0 2px;
  transform: translate(-50%, -6px) rotate(45deg);
  pointer-events: none;
}
.intro-popup.above::before {
  top: auto;
  bottom: 0;
  transform: translate(-50%, 6px) rotate(225deg);
}
@media (max-width: 980px) {
  .apps-selector { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (hover: none), (pointer: coarse), (max-width: 640px) {
  .app-pill-card { padding-inline: 10px 42px; gap: 6px; }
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
  .app-pill-card.active + .info-trigger { color: white; }
}
</style>
