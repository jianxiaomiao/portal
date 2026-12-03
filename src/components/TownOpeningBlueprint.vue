<script setup lang="ts">
import { computed, onMounted, shallowRef, useTemplateRef } from 'vue'
import { openingBlueprints } from './townBlueprint'
import { openingStages, type TownOpeningFrame } from './townOpening'

const props = defineProps<{ frame: TownOpeningFrame }>()
const drawings = useTemplateRef<SVGSVGElement[]>('drawings')
const travelPaths = shallowRef(new Map<string, { path: SVGPathElement; length: number }[]>())

onMounted(() => {
  travelPaths.value = new Map(drawings.value?.map(svg => [
    svg.dataset.view!,
    Array.from(svg.querySelectorAll<SVGPathElement>('.opening-travel'), path => ({
      path,
      length: path.getTotalLength(),
    })),
  ]))
})

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const travelFractions = computed(() => openingStages.map(({ at }, index) => {
  const end = openingStages[index + 1]?.at ?? 100
  return clamp((props.frame.progress - at) / (end - at))
}))

const tips = computed(() => {
  const firstUnfinished = travelFractions.value.findIndex(fraction => fraction < 1)
  const segment = firstUnfinished < 0 ? openingStages.length - 1 : firstUnfinished
  const fraction = travelFractions.value[segment]
  return Object.fromEntries(Array.from(travelPaths.value, ([mode, paths]) => {
    const { path, length } = paths[segment]
    return [mode, path.getPointAtLength(length * fraction)]
  }))
})

function inkOffset(elapsed: number, from: number, to: number) {
  const progress = clamp((elapsed - from) / (to - from))
  return 100 * (1 - progress * progress * (3 - 2 * progress))
}
</script>

<template>
  <div class="opening-blueprint" :data-pen-progress="frame.progress">
    <svg
      v-for="blueprint in openingBlueprints"
      :key="blueprint.mode"
      ref="drawings"
      :data-view="blueprint.mode"
      :viewBox="blueprint.viewBox"
      preserveAspectRatio="xMidYMid meet"
      fill="none"
    >
      <g
        v-for="(group, index) in blueprint.groups"
        :key="group.id"
        class="opening-ink"
        :data-zone="group.id"
        :data-ink-ms="frame.elapsed[index] ?? undefined"
        :visibility="frame.elapsed[index] === null ? 'hidden' : undefined"
      >
        <path
          v-for="stroke in group.paths"
          :key="stroke.d"
          :d="stroke.d"
          pathLength="100"
          :stroke-dashoffset="inkOffset(frame.elapsed[index] ?? 0, stroke.from, stroke.to)"
          :opacity="(frame.elapsed[index] ?? 0) > stroke.from ? 1 : 0"
        />
      </g>
      <path
        v-for="(segment, index) in blueprint.travel"
        :key="segment"
        :d="segment"
        class="opening-travel"
        pathLength="100"
        :stroke-dashoffset="100 * (1 - travelFractions[index])"
        :opacity="travelFractions[index] > 0 ? 0.78 : 0"
      />
      <circle
        v-if="tips[blueprint.mode]"
        class="opening-tip"
        :cx="tips[blueprint.mode].x"
        :cy="tips[blueprint.mode].y"
        :r="blueprint.mode === 'wide' ? 0.15 : 0.19"
      />
    </svg>
  </div>
</template>

<style scoped>
.opening-blueprint {
  position: absolute;
  inset: 0 0 auto;
  height: 100svh;
  container-type: size;
  pointer-events: none;
}

.opening-blueprint svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.opening-blueprint [data-view='portrait'] { display: none; }

.opening-ink {
  stroke: #2e3837;
  stroke-width: 1.16px;
}

.opening-ink[data-zone='quay'],
.opening-ink[data-zone='cloud-end'] { stroke-opacity: 0.74; }

.opening-ink path,
.opening-travel {
  stroke-dasharray: 100 100;
  vector-effect: non-scaling-stroke;
}

.opening-travel {
  stroke: #be552d;
  stroke-width: 1.55px;
}

.opening-tip {
  fill: #be552d;
  stroke: #faf7ee;
  stroke-width: 1.12px;
  vector-effect: non-scaling-stroke;
}

@container (aspect-ratio < 59/50) {
  .opening-blueprint [data-view='wide'] { display: none; }
  .opening-blueprint [data-view='portrait'] { display: block; }
}
</style>
