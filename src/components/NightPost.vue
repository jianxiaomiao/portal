<script setup lang="ts">
import { useSelectionDemo } from "./playground/selectionDemo"
import { computed, inject, onScopeDispose, ref, watchEffect } from 'vue'
import { collection } from './playground/collection'
import { href } from '../catalog'

type Point = { x: number; y: number }
type Mark = Point & { id: number; date: string; angle: number }

const locations = [
  ['quay', '滨水公园'],
  ['market', '街市'],
  ['residential', '住宅街'],
  ['plan', '小镇俯瞰'],
  ['reverse', '反向全景'],
  ['st', '开发者工作室'],
] as const
const editions = [
  { id: 'night', label: '夜色', icon: '☾' },
  { id: 'day', label: '日光', icon: '☀' },
  { id: 'dusk', label: '暮色', icon: '◐' },
] as const
const deck = locations.flatMap(([place, name]) => editions.map(edition => ({
  key: `${place}-${edition.id}`,
  place,
  name,
  edition,
  image: href(`postcards/${place}-${edition.id}.webp`),
})))
const scene = ref(deck[0])
let remaining = deck.slice(1)
const seenKeys = ref<string[]>([deck[0].key])
const seenCount = computed(() => seenKeys.value.length)

const progress = inject(collection, null)
watchEffect(() => { if (progress) progress.value = seenCount.value + '/' + deck.length })

const paper = ref<HTMLButtonElement>()
const aim = ref<Point | null>(null)
const marks = ref<Mark[]>([])
const pressing = ref(false)
const swapping = ref(false)
const stamping = ref(false)
let serial = 0
let swapTimer: ReturnType<typeof setTimeout> | undefined
let stampTimer: ReturnType<typeof setTimeout> | undefined

let stampFrame = 0, swapFrame = 0
onScopeDispose(() => {
  clearTimeout(stampTimer); clearTimeout(swapTimer)
  cancelAnimationFrame(stampFrame); cancelAnimationFrame(swapFrame)
})

function point(event: MouseEvent): Point {
  const box = paper.value!.getBoundingClientRect()
  return { x: (event.clientX - box.left) / box.width * 100, y: (event.clientY - box.top) / box.height * 100 }
}

function follow(event: PointerEvent) {
  if (event.pointerType === 'mouse') aim.value = point(event)
}

function stamp(event: MouseEvent) {
  const now = new Date()
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('.')
  marks.value.push({
    ...(event.detail === 0 ? { x: 72, y: 60 } : point(event)),
    id: ++serial, date, angle: -14 + Math.random() * 17,
  })
  stamping.value = false
  clearTimeout(stampTimer)
  cancelAnimationFrame(stampFrame)
  stampFrame = requestAnimationFrame(() => {
    stamping.value = true
    stampTimer = setTimeout(() => {
      stamping.value = false
    }, 280)
  })
}

function drawPostcard() {
  if (swapping.value) return
  swapping.value = true
  clearTimeout(swapTimer)
  swapTimer = setTimeout(() => {
    if (!remaining.length) remaining = [...deck]
    const otherPlaces = remaining.filter(card => card.place !== scene.value.place)
    const choices = otherPlaces.length ? otherPlaces : remaining
    const next = choices[Math.floor(Math.random() * choices.length)]
    remaining.splice(remaining.indexOf(next), 1)
    scene.value = next
    if (!seenKeys.value.includes(next.key)) {
      seenKeys.value = [...seenKeys.value, next.key]
    }
    marks.value = []
    aim.value = null
    swapFrame = requestAnimationFrame(() => {
      swapping.value = false
    })
  }, 190)
}
const postalPreview=ref(false)
useSelectionDemo(() => {
  postalPreview.value=true
  return {finish:()=>{postalPreview.value=false}}
},1550)
</script>

<template>
  <div class="night-post">
    <div class="post-head">
      <span class="scene-label" aria-live="polite">
        <span aria-hidden="true" :class="['scene-light', scene.edition.id]"></span>
        <span>{{ scene.name }} · {{ scene.edition.label }}</span>
        <span class="deck-count">{{ seenCount }}/{{ deck.length }}</span>
      </span>
      <button class="fresh" type="button" @click.stop="drawPostcard">换张明信片</button>
    </div>

    <div class="postcard-stage">
      <button
        ref="paper"
        class="postcard"
        :class="{ 'is-swapping': swapping, 'is-stamping': stamping }"
        type="button"
        :aria-label="`给${scene.name}的${scene.edition.label}明信片盖邮戳`"
        aria-describedby="night-post-hint"
        @pointerenter="follow"
        @pointermove="follow"
        @pointerdown="pressing = true"
        @pointerup="pressing = false"
        @pointercancel="pressing = false; aim = null"
        @pointerleave="aim = null; pressing = false"
        @click="stamp"
      >
        <span class="post-face" aria-hidden="true">
          <span class="town-print">
            <img :src="scene.image" loading="lazy" alt="" draggable="false" />
            <span class="caption">Codeville</span>
          </span>
          <span class="address">
            <span class="postage"><span>{{ scene.edition.icon }}</span></span>
            <span class="lines"></span>
          </span>
          <span class="imprint">FROSTWICK NIGHT POST</span>
        </span>
        <span v-for="mark in marks" :key="mark.id" class="mark" aria-hidden="true"
              :style="{left: mark.x + '%', top: mark.y + '%', '--tilt': mark.angle + 'deg'}">
          <span class="ink"><b>霜镇夜邮局</b><strong>{{ mark.date }}</strong><small>FROSTWICK</small></span>
        </span>
        <span v-if="postalPreview" class="demo-postmark" aria-hidden="true"><span class="ink"><b>霜镇夜邮局</b><small>FROSTWICK</small></span></span>
        <span v-if="aim" aria-hidden="true" class="aim" :class="{ pressing }"
              :style="{ left: aim.x + '%', top: aim.y + '%' }"></span>
      </button>
    </div>

    <p id="night-post-hint">选个位置，盖上霜镇夜邮局今天的邮戳。</p>
    <span class="sr-status" role="status">{{ marks.length ? '已盖 ' + marks.length + ' 枚邮戳' : '空白明信片' }}</span>
  </div>
</template>

<style scoped>
.demo-postmark{position:absolute;pointer-events:none;transform:translate(-50%,-50%);width:80px;height:80px;border-radius:50%;left:66%;top:59%;--tilt:-11deg;animation:preview-postmark 1.55s both}
@keyframes preview-postmark{0%{opacity:0;scale:1.45}24%,76%{opacity:1;scale:1}100%{opacity:0;scale:1}}

.night-post {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  color: #f3ede4;
}
.post-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.scene-label {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 11px;
  border-radius: 999px;
  border: 1px solid rgba(255, 240, 214, 0.14);
  background: rgba(255, 248, 236, 0.06);
  color: #f3ede4;
  font-size: 12px;
  font-weight: 600;
}
.deck-count {
  padding-left: 6px;
  border-left: 1px solid rgba(255, 240, 214, 0.16);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  color: rgba(255, 224, 178, 0.78);
}
.fresh {
  border: 1px solid rgba(255, 240, 214, 0.2);
  border-radius: 999px;
  padding: 5px 12px;
  background: rgba(255, 248, 236, 0.08);
  color: #f5efe6;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s var(--ease-settle), border-color 0.2s var(--ease-settle), color 0.2s var(--ease-settle), transform 0.2s var(--ease-settle);
}
.fresh:hover {
  background: #f5efe6;
  border-color: #f5efe6;
  color: #171615;
  transform: translate3d(0, -1px, 0);
}
.fresh:active {
  transform: scale3d(0.96, 0.96, 1);
}
.scene-light { width: 8px; height: 8px; border-radius: 50%; }
.scene-light.day { background: #edc166; box-shadow: 0 0 8px rgba(237, 193, 102, 0.65); }
.scene-light.dusk { background: #d58e76; box-shadow: 0 0 8px rgba(213, 142, 118, 0.65); }
.scene-light.night { background: #7b97c4; box-shadow: 0 0 8px rgba(123, 151, 196, 0.65); }

.postcard-stage {
  perspective: 960px;
}
.postcard {
  position: relative;
  width: 100%;
  aspect-ratio: 1.97;
  display: block;
  padding: 0;
  overflow: hidden;
  isolation: isolate;
  border: 1px solid rgba(235, 215, 180, 0.42);
  border-radius: 6px;
  color: #243b50;
  background: #fff5d9;
  box-shadow: 0 2px 0 #e5d8b8, 0 18px 40px rgba(0, 0, 0, 0.42);
  touch-action: manipulation;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transform-origin: center center;
  transition: transform 0.28s var(--ease-settle), opacity 0.22s var(--ease-settle);
  backface-visibility: hidden;
}
.postcard.is-swapping {
  transform: translate3d(26px, -6px, 0) rotate3d(0, 1, 0.18, -14deg) scale3d(0.95, 0.95, 1);
  opacity: 0;
}
.postcard.is-stamping {
  animation: card-thump 260ms var(--ease-settle);
}
@keyframes card-thump {
  0% { transform: scale3d(1, 1, 1); }
  32% { transform: scale3d(0.978, 0.978, 1); }
  70% { transform: scale3d(1.008, 1.008, 1); }
  100% { transform: scale3d(1, 1, 1); }
}
.post-face { position: absolute; inset: 0; pointer-events: none; display: grid; grid-template-columns: 66% 1fr;
  grid-template-rows: 1fr auto; gap: 5px 8px; padding: 10px 11px 6px;
  background: repeating-linear-gradient(125deg,#af4048 0 8px,transparent 8px 15px,#345674 15px 23px,transparent 23px 30px) top / 100% 3px no-repeat; }
.town-print { position: relative; overflow: hidden; background: #1d2e47; border-radius: 2px; }
.town-print img { display: block; width: 100%; height: 100%; object-fit: cover; filter: sepia(.2) saturate(.86); }
.caption { position: absolute; bottom: 0; left: 0; right: 0; padding: 9px 8px 3px; text-align: left;
  font: italic 23px/1.05 Georgia, serif; color: #fff4d5; background: linear-gradient(transparent,#142638cc); }
.address { position: relative; border-left: 1px solid #d3bfa0; }
.postage { position: absolute; top: 2px; right: 1px; width: 31px; height: 36px; padding: 3px;
  background: #9d4340; color: #fff5d9; outline: 2px dotted #9d4340; }
.postage span { display: grid; height: 100%; place-items: center; border: 1px solid #eac8ab; font: 23px/1 Georgia,serif; }
.lines { position: absolute; inset: 50% 4% 6% 12%;
  background: repeating-linear-gradient(transparent 0 11px, #c4b291 11px 12px); }
.imprint { grid-column: 1 / -1; text-align: left; font: 700 9px/1.3 ui-monospace, monospace; letter-spacing: .13em; }
.mark, .aim { position: absolute; transform: translate3d(-50%, -50%, 0); width: 80px; height: 80px; border-radius: 50%; pointer-events: none; }
.mark { color: #922d32; mix-blend-mode: multiply; }
.ink { display: flex; width: 100%; height: 100%; align-items: center; justify-content: center; flex-direction: column;
  border: 4px double currentColor; border-radius: inherit; transform: rotate(var(--tilt)); line-height: 1.22; }
.ink b { font-size: 11px; letter-spacing: .05em; }
.ink strong { border-block: 1px solid; padding: 2px 0; margin-block: 3px; font: 700 10px/1 ui-monospace, monospace; }
.ink small { font: 700 7px/1.2 ui-monospace, monospace; letter-spacing: .13em; }
.aim { display: none; color: #952f32; border: 1px dashed currentColor; box-shadow: 0 0 0 1px #fff7; }
@media (hover: hover) and (pointer: fine) {
  .postcard { cursor: crosshair; }
  .aim { display: block; }
  .aim.pressing { transform: translate3d(-50%, -50%, 0) scale3d(0.92, 0.92, 1); border-style: solid; }
}
@media (prefers-reduced-motion: no-preference) {
  .ink { animation: stamp-press 300ms var(--ease-settle); }
  @keyframes stamp-press {
    0% { opacity: 0.08; transform: rotate(var(--tilt)) scale3d(1.24, 1.24, 1); }
    42% { opacity: 1; transform: rotate(var(--tilt)) scale3d(0.92, 0.92, 1); }
    74% { opacity: 1; transform: rotate(var(--tilt)) scale3d(1.03, 1.03, 1); }
    100% { opacity: 1; transform: rotate(var(--tilt)) scale3d(1, 1, 1); }
  }
}
#night-post-hint { margin: 0; color: rgba(243, 237, 228, 0.62); font-size: 12.5px; line-height: 1.55; }
.sr-status { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
