<script setup lang="ts">
import { useSelectionDemo } from './selectionDemo'
import { computed, ref, watch } from 'vue'
import { href } from '../../catalog'
import { clamp, useDrag, useFrames } from './interaction'
const props = defineProps<{ active: boolean }>()
const feed = ref(0),
  develop = ref(0),
  roll = ref(0),
  tilt = ref(0),
  offset = ref(0),
  flash = ref(0)
const photos = [
  'residential-dusk',
  'market-night',
  'quay-day',
  'plan-dusk',
  'st-day',
  'reverse-night',
]
let previous = 0,
  last = 0
const wake = useFrames(
  () => props.active,
  (dt) => {
    flash.value = Math.max(0, flash.value - dt * 4)
    if (feed.value < 1) feed.value = Math.min(1, feed.value + dt * 0.92)
    else develop.value = Math.min(1, develop.value + dt * 0.09)
    tilt.value *= Math.exp(-dt * 11)
    offset.value *= Math.exp(-dt * 10)
    return (
      feed.value < 1 ||
      develop.value < 1 ||
      Math.abs(offset.value) + Math.abs(tilt.value) > 0.1
    )
  },
)
function snap() {
  if (roll.value && feed.value < 1) return
  roll.value++
  feed.value = 0
  develop.value = 0
  flash.value = 1
  wake()
}
const drag = useDrag(
  () => props.active && feed.value === 1,
  (e) => {
    const dx = e.clientX - previous,
      speed = Math.abs(dx) / Math.max(8, e.timeStamp - last)
    develop.value = clamp(
      develop.value + Math.abs(dx) * Math.min(1.8, speed) * 0.0007,
      0,
      1,
    )
    tilt.value = clamp(dx * 0.55, -16, 16)
    offset.value = clamp(dx, -22, 22)
    previous = e.clientX
    last = e.timeStamp
    wake()
  },
  () => wake(),
  (e) => {
    previous = e.clientX
    last = e.timeStamp
  },
)
watch(
  () => props.active,
  (v) => {
    if (v && roll.value) wake()
  },
)
const preview = ref<number | null>(null)
useSelectionDemo(() => {
  if (roll.value && feed.value < 1) return {}
  const fresh = !roll.value
  if (fresh) snap()
  preview.value = 0
  return {
    frame(t) {
      preview.value = t
    },
    finish() {
      if (fresh) develop.value = displayDevelop.value
      preview.value = null
      feed.value = 1
      wake()
    },
  }
}, 2400)
const displayFeed = computed(() =>
  preview.value === null ? feed.value : Math.min(1, preview.value * 2.3),
)
const displayDevelop = computed(() =>
  preview.value === null
    ? develop.value
    : clamp((preview.value - 0.27) * 1.6, 0, 1),
)
</script>
<template>
  <div class="apparatus photo" :data-feed="feed" :data-developed="develop">
    <div class="photo-bench bench-scene">
      <div class="camera">
        <div class="finder" />
        <i class="shutter" />
        <div class="objective"><i /></div>
        <span>INSTANT<br />CV–09</span><i class="stripe" />
        <div class="mouth" />
      </div>
      <div v-if="roll" class="film-guide">
        <div
          class="film grip"
          v-on="drag"
          :style="{
            transform:
              'translate(' +
              offset +
              'px,' +
              (displayFeed - 1) * 100 +
              '%) rotate(' +
              tilt +
              'deg)',
          }"
        >
          <img
            :src="
              href('postcards/' + photos[(roll - 1) % photos.length] + '.webp')
            "
            draggable="false"
            alt="正在显影的小镇照片"
            :style="{
              opacity: displayDevelop ** 0.75,
              filter:
                'saturate(' +
                displayDevelop * 0.9 +
                ') contrast(' +
                (0.6 + displayDevelop * 0.4) +
                ')',
            }"
          /><small>Frostwick · {{ String(roll).padStart(2, '0') }}</small>
        </div>
      </div>
      <i class="exposure" :style="{ opacity: flash * 0.7 }" />
    </div>
    <div class="bench-controls">
      <output>{{
        !roll
          ? '等待曝光'
          : feed < 1
            ? '相纸送出中'
            : develop < 1
              ? '显影 ' + Math.round(develop * 100) + '%'
              : '显影完成'
      }}</output
      ><button
        :disabled="roll > 0 && feed < 1 && preview === null"
        @click="snap"
      >
        按下快门
      </button>
    </div>
  </div>
</template>
<style scoped>
.photo-bench {
  position: relative;
  overflow: hidden;
  background: radial-gradient(ellipse at 40% 70%, #4a4142, #1c2734 74%);
}
.camera {
  position: absolute;
  left: 50%;
  top: 6px;
  transform: translateX(-50%);
  width: 168px;
  height: 78px;
  border-radius: 12px 12px 6px 6px;
  border: 2px solid #433e3b;
  background: linear-gradient(
    #c9c7b7,
    #bbb8a8 56%,
    #494943 57%,
    #323632 86%,
    #67665b
  );
  box-shadow: 0 4px 10px #181819;
  z-index: 2;
}
.finder {
  position: absolute;
  left: 10px;
  top: 9px;
  width: 25px;
  height: 16px;
  border: 3px ridge #857d70;
  background: linear-gradient(130deg, #56818a, #282e35);
}
.objective {
  position: absolute;
  left: 60px;
  top: 6px;
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background: repeating-radial-gradient(#3a3b38 0 1px, #74746a 2px 3px);
  border: 2px solid #8d8b80;
  display: grid;
  place-items: center;
}
.objective i {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: radial-gradient(
    circle at 32% 28%,
    #e8e1cc 2%,
    #667f86 10%,
    #243040 29%,
    #19212d 50%,
    #455f60 76%,
    #171d25
  );
}
.camera span {
  position: absolute;
  right: 9px;
  top: 12px;
  font: 8px monospace;
  color: #403e3a;
  letter-spacing: 0.14em;
}
.stripe {
  position: absolute;
  left: 13px;
  top: 30px;
  width: 28px;
  height: 5px;
  background: linear-gradient(90deg, #a25648 33%, #c19555 33% 66%, #628178 66%);
}
.shutter {
  position: absolute;
  left: 19px;
  bottom: 15px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #b95445;
  border: 2px solid #d08e74;
}
.mouth {
  position: absolute;
  bottom: 0;
  left: 14%;
  width: 72%;
  height: 6px;
  border: 1px inset #837e74;
  background: #191a1b;
}
.film-guide {
  position: absolute;
  inset: 80px 0 0;
  display: flex;
  justify-content: center;
  overflow: hidden;
}
.film {
  width: 112px;
  height: 94px;
  background: #eae2cc;
  padding: 6px 6px 14px;
  box-shadow: 1px 3px 7px #10121b85;
  text-align: center;
  transform-origin: center top;
}
.film img {
  display: block;
  width: 100%;
  height: 67px;
  object-fit: cover;
}
.film small {
  font:
    italic 10px Georgia,
    serif;
  color: #4e4c47;
}
.exposure {
  position: absolute;
  inset: 0;
  background: #fff3ce;
  z-index: 3;
  pointer-events: none;
}
@media (prefers-reduced-motion: reduce) {
  .exposure {
    display: none;
  }
}
</style>
