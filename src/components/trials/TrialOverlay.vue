<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { PROJECTS, type ProjectId } from '../../config/projects'
import { trials } from './catalog'
import type { TrialScene, TrialResponse } from '../../codeville/scene/trial'
import PostalCard from './PostalCard.vue'
import DispatchCard from './DispatchCard.vue'
import ExposureCard from './ExposureCard.vue'
import BlogSection from '../BlogSection.vue'
import PlaygroundSection from '../PlaygroundSection.vue'
import StudioCard from './StudioCard.vue'

const props = defineProps<{
  id?: ProjectId
  open: boolean
  traveling: boolean
  archive: 'blog' | 'lab' | null
  targetSlug: string
  showSections: boolean
  index: boolean
  settled: boolean
  reading: boolean
  fallback: boolean
  scene: () => TrialScene | undefined
}>()
const emit = defineEmits<{
  open: [id: ProjectId]
  index: []
  close: []
  journal: [id?: ProjectId]
  lab: []
}>()
const info = computed(() => props.id && trials[props.id])
const expanded = computed(
  () => props.open || props.index || Boolean(props.archive),
)
const project = computed(() => PROJECTS.find((p) => p.id === props.id))
const wrap = ref<HTMLElement>(),
  card = ref<HTMLElement>(),
  tag = ref<HTMLElement>(),
  path = ref<SVGPathElement>()
const line = ref(''),
  dot = ref<{ x: number; y: number }>(),
  tip = ref<{ x: number; y: number }>()
const tagPosition = ref({ left: '0px', top: '0px' })
const blocked = ref(false),
  travel = ref<number | null>(null)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let raf = 0
const tracking = computed(() =>
  Boolean(
    info.value &&
    props.settled &&
    !props.archive &&
    !props.index &&
    !props.fallback,
  ),
)
function position() {
  if (tracking.value) raf = requestAnimationFrame(position)
  const root = wrap.value
  const point =
    info.value &&
    !props.archive &&
    !props.fallback &&
    props.settled &&
    props.scene()?.locate(info.value.anchor)
  if (!root || !point || props.index || props.archive) {
    line.value = ''
    dot.value = undefined
    tip.value = undefined
    return
  }
  const { x, y } = point
  if (dot.value?.x !== x || dot.value?.y !== y) dot.value = point
  const rect = root.getBoundingClientRect()
  const narrow = rect.width <= 780
  let endX = 0,
    endY = 0
  if (props.open && card.value) {
    const box = card.value.getBoundingClientRect()
    endX = box.left - rect.left + (narrow ? box.width * 0.66 : 0)
    endY = box.top - rect.top + (narrow ? 0 : Math.min(134, box.height * 0.34))
  } else if (tag.value) {
    const width = tag.value.offsetWidth
    // Reserve the mobile rail's 18px inset, 32px active button and a 12px gutter.
    const safeRight = narrow ? 64 : 14
    endX = Math.max(14, Math.min(rect.width - width - safeRight, x + 48))
    endY = Math.max(72, Math.min(rect.height - 94, y - 54))
    const left = endX + 'px',
      top = endY + 'px'
    if (left !== tagPosition.value.left || top !== tagPosition.value.top)
      tagPosition.value = { left, top }
    endY += tag.value.offsetHeight * 0.5
  } else return
  const bend = narrow && props.open ? endX : endX + (x > endX ? 24 : -24)
  line.value =
    'M ' +
    endX +
    ' ' +
    endY +
    ' L ' +
    bend +
    ' ' +
    (narrow && props.open ? endY - 16 : endY) +
    ' L ' +
    x +
    ' ' +
    y
  if (travel.value !== null && path.value) {
    const at = path.value.getPointAtLength(
      path.value.getTotalLength() * travel.value,
    )
    tip.value = { x: at.x, y: at.y }
  } else tip.value = undefined
}
watch(tracking, (enabled) => {
  cancelAnimationFrame(raf)
  if (enabled) position()
  else {
    line.value = ''
    dot.value = undefined
    tip.value = undefined
  }
}, { flush: 'post' })
onMounted(() => {
  if (tracking.value) position()
  focusCard()
})
onBeforeUnmount(() => cancelAnimationFrame(raf))
async function focusCard() {
  await nextTick()
  if (expanded.value && card.value && !card.value.contains(document.activeElement) &&
      !(props.archive === 'blog' && props.targetSlug))
    card.value.focus({ preventScroll: true })
}
watch(
  () => [props.open, props.index, props.id, props.archive],
  () => {
    blocked.value = false
    travel.value = null
    focusCard()
  },
)
function trap(e: KeyboardEvent) {
  if (e.key !== 'Tab' || !card.value) return
  const items = [
    ...card.value.querySelectorAll<HTMLElement>(
      'button:not(:disabled),a[href],input,select,textarea',
    ),
  ]
  const visible = items.filter((item) => item.getClientRects().length)
  const first = visible[0],
    last = visible.at(-1)
  if (
    e.shiftKey &&
    (document.activeElement === first || document.activeElement === card.value)
  ) {
    e.preventDefault()
    last?.focus()
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault()
    first?.focus()
  }
}
function respond(effect: TrialResponse, fraction: number) {
  props.scene()?.respond(effect, fraction)
}
</script>

<template>
  <div ref="wrap" class="trial-layer" :class="{ expanded: expanded || traveling }">
    <div v-if="expanded || traveling" class="trial-dismiss" @click="emit('close')" />
    <svg
      v-if="info && !index && !archive"
      class="trial-wire"
      aria-hidden="true"
    >
      <path
        ref="path"
        :d="line"
        fill="none"
        stroke="currentColor"
        stroke-width="1"
        :stroke-dasharray="blocked ? '4 5' : undefined"
      />
      <circle v-if="dot" class="anchor-pulse" :cx="dot.x" :cy="dot.y" r="3.5" />
      <circle v-if="tip" class="signal-tip" :cx="tip.x" :cy="tip.y" r="4" />
    </svg>
    <button
      v-if="info && !expanded && settled"
      ref="tag"
      class="trial-label"
      :style="[tagPosition, { visibility: dot ? 'visible' : 'hidden' }]"
      @click="emit('open', id!)"
    >
      {{ info.action }}
    </button>
    <Transition name="paper-fold">
      <section
        v-if="expanded"
        ref="card"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="trial-title"
        class="trial-card"
        :class="archive || (index ? 'directory' : id)"
        :data-edge-dismiss="open"
        @keydown="trap"
      >
        <div class="paper-head">
          <nav
            v-if="showSections || index || archive"
            class="section-switch"
            aria-label="小镇索引栏目"
          >
            <button
              :aria-current="!archive ? 'page' : undefined"
              @click="emit('index')"
            >
              软件试玩
            </button>
            <button
              :aria-current="archive === 'blog' ? 'page' : undefined"
              @click="emit('journal')"
            >
              开发手记
            </button>
            <button
              :aria-current="archive === 'lab' ? 'page' : undefined"
              @click="emit('lab')"
            >
              暗房实验
            </button>
          </nav>
          <span v-else>{{ info?.english }}</span>
          <button
            :aria-label="archive ? '收起档案' : '收起试玩'"
            @click="emit('close')"
          >
            ×
          </button>
        </div>
        <BlogSection
          v-if="archive === 'blog'"
          :target-slug="targetSlug"
          @jump-demo="emit('open', $event)"
          @town="emit('close')"
        />
        <PlaygroundSection v-else-if="archive === 'lab'" />
        <template v-else-if="index">
          <h2 id="trial-title">小镇索引</h2>
          <div class="file-list">
            <button
              v-for="item in PROJECTS"
              :key="item.id"
              @click="emit('open', item.id)"
            >
              <small>{{ trials[item.id].serial }}</small>
              <span>{{ item.name }}</span>
              <i>{{ trials[item.id].title }} ↗</i>
            </button>
          </div>
        </template>
        <template v-else-if="info && project && id">
          <header class="paper-title">
            <small>{{ info.serial }} / {{ project.name }} · 交互模拟</small>
            <h2 id="trial-title">{{ info.title }}</h2>
            <div v-if="id === 'newcrisp'" class="postage" aria-hidden="true">
              <svg viewBox="0 0 48 44">
                <path
                  d="M6 35h36M11 33V18h26v15M9 18l15-10 15 10M15 30v-8h18v8zM15 22l9 6 9-6"
                  fill="none"
                  stroke="currentColor"
                />
              </svg>
              <b>CODEVILLE</b>
            </div>
          </header>
          <p v-if="reading" class="project-summary">{{ project.tagline }}</p>
          <div
            v-if="id === 'webtsglxt' || id === 'readfree'"
            class="station-tabs"
          >
            <button
              v-for="tab in ['webtsglxt', 'readfree'] as const"
              :key="tab"
              :aria-pressed="id === tab"
              @click="emit('open', tab)"
            >
              {{ trials[tab].title }}
            </button>
          </div>
          <StudioCard
            v-if="id === 'webtsglxt' || id === 'readfree'"
            :id="id"
            @book-light="scene()?.glowStudioBook()"
          />
          <component
            v-else
            :is="
              id === 'newcrisp'
                ? PostalCard
                : id === 'flowops'
                  ? DispatchCard
                  : ExposureCard
            "
            :key="id"
            :reduced="() => reduced.matches"
            :settled="settled"
            @signal="travel = $event"
            @blocked="blocked = $event"
            @response="respond"
          />
          <small v-if="fallback" class="mono">
            静态试玩 · 三维场景暂不可用
          </small>
          <footer>
            <a
              v-if="project.liveUrl"
              :href="project.liveUrl"
              target="_blank"
              rel="noopener"
            >
              线上体验 ↗
            </a>
            <button @click="emit('journal', id)">
              {{ id === 'nexus' ? '手记目录' : '开发手记 ↗' }}
            </button>
            <a :href="project.repoUrl" target="_blank" rel="noopener">
              GitHub ↗
            </a>
          </footer>
        </template>
      </section>
    </Transition>
  </div>
</template>
<style src="./paper.css"></style>
