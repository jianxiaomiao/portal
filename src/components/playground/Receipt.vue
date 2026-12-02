<script setup lang="ts">
import { useSelectionDemo } from './selectionDemo'
import { inject, ref, watch } from 'vue'
import { collection } from './collection'
import { clamp, useFrames, useDrag } from './interaction'
const props = defineProps<{ active: boolean }>()
const progress = inject(collection)!
const state = ref<'idle' | 'printing' | 'ready' | 'torn'>('idle'),
  feed = ref(0),
  pull = ref(0),
  bend = ref(0)
const time = ref(''),
  edition = ref(''),
  stamps = ref(''),
  joke = ref('')
const jokes = [
  '修好最后一个 bug，发现它有邻居。',
  '缓存命中了，咖啡还没凉。',
  '今天的分号也准时下班。',
  '递归的尽头还有一张小票。',
]
let y0 = 0,
  x0 = 0
const wake = useFrames(
  () => props.active,
  (dt) => {
    if (state.value !== 'printing') return false
    feed.value = Math.min(1, feed.value + dt * 1.12)
    if (feed.value === 1) state.value = 'ready'
    return state.value === 'printing'
  },
)
function print() {
  if (state.value === 'printing') return
  const now = new Date()
  time.value = now.toLocaleString('zh-CN', { hour12: false })
  edition.value = String(
    crypto.getRandomValues(new Uint32Array(1))[0].toString(36),
  )
    .toUpperCase()
    .padStart(7, '0')
  joke.value = jokes[Math.floor(Math.random() * jokes.length)]
  stamps.value = progress.value
  pull.value = 0
  bend.value = 0
  feed.value = 0
  state.value = 'printing'
  wake()
}
function tear() {
  if (state.value === 'ready') {
    state.value = 'torn'
    pull.value = 0
    bend.value = 0
  }
}
const drag = useDrag(
  () => props.active && state.value === 'ready',
  (e) => {
    pull.value = clamp(e.clientY - y0, 0, 50)
    bend.value = clamp((e.clientX - x0) * 0.22, -12, 12)
  },
  (released) => {
    if (released && pull.value >= 27) tear()
    pull.value = 0
    bend.value = 0
  },
  (e) => {
    x0 = e.clientX
    y0 = e.clientY
  },
)
watch(
  () => props.active,
  (v) => {
    if (v && state.value === 'printing') wake()
  },
)
const previewFeed = ref<number | null>(null)
useSelectionDemo(() => {
  if (state.value === 'printing') return {}
  if (state.value === 'idle') print()
  previewFeed.value = 0
  return {
    frame(t) {
      previewFeed.value = Math.min(1, t * 1.55)
    },
    finish() {
      previewFeed.value = null
      if (state.value === 'printing') {
        state.value = 'ready'
        feed.value = 1
      }
    },
  }
})
</script>
<template>
  <div class="apparatus receipt" :data-state="state">
    <div class="paper-bench bench-scene">
      <div class="printer-shell">
        <i /><b>CODEVILLE</b><small>THERMAL · 08</small>
        <div class="print-mouth" />
      </div>
      <div class="paper-guide">
        <div
          v-if="state !== 'idle'"
          class="ticket grip"
          :class="{ detached: state === 'torn' }"
          v-on="drag"
          :style="{
            transform:
              state === 'torn' && previewFeed === null
                ? undefined
                : 'translateY(' +
                  (((previewFeed ?? feed) - 1) * 103 + pull * 0.17) +
                  '%) rotate(' +
                  bend +
                  'deg) scaleY(' +
                  (1 + pull * 0.003) +
                  ')',
          }"
        >
          <b>霜 镇 来 访 存 根</b><small>{{ time }}</small>
          <div>
            明信片 <strong>{{ stamps }}</strong>
          </div>
          <p>{{ joke }}</p>
          <i class="bars" /><small>CV · {{ edition }}</small>
        </div>
      </div>
    </div>
    <div class="bench-controls">
      <output>{{
        {
          idle: '等待出纸',
          printing: '正在打印',
          ready: '向下撕取',
          torn: '已撕下',
        }[state]
      }}</output
      ><button v-if="state === 'ready'" @click="tear">撕下</button
      ><button
        @click="print"
        :disabled="state === 'printing' && previewFeed === null"
      >
        打印小票
      </button>
    </div>
  </div>
</template>
<style scoped>
.paper-bench {
  position: relative;
  overflow: hidden;
  background: radial-gradient(ellipse at 50% 60%, #514639, #262e34 70%);
}
.printer-shell {
  position: absolute;
  z-index: 2;
  left: 50%;
  top: 8px;
  transform: translateX(-50%);
  width: 208px;
  height: 45px;
  padding: 8px 14px;
  border-radius: 10px 10px 5px 5px;
  background: linear-gradient(#bbb4a1, #918c7c 55%, #837e70 57%, #a59c88);
  border: 1px solid #d7ccb2;
  box-shadow: 2px 6px 8px #1616166b;
  color: #292c2c;
  font: 10px monospace;
  letter-spacing: 0.1em;
}
.printer-shell i {
  display: inline-block;
  background: #cee19a;
  border-radius: 50%;
  width: 5px;
  height: 5px;
  margin-right: 7px;
  box-shadow: 0 0 4px #d3dc8c;
}
.printer-shell small {
  float: right;
  font: 8px monospace;
}
.print-mouth {
  position: absolute;
  bottom: 2px;
  left: 12%;
  width: 76%;
  height: 7px;
  border: 2px inset #766e5b;
  background: #232522;
  border-radius: 5px;
}
.paper-guide {
  position: absolute;
  inset: 48px 0 0;
  display: flex;
  justify-content: center;
  overflow: hidden;
}
.ticket {
  transform-origin: 50% 0;
  width: 145px;
  height: 123px;
  background: linear-gradient(#c4bba4, #fcf1d5 12%, #e6d9b8 86%, #f7eccf);
  color: #443e33;
  padding: 7px 12px;
  text-align: center;
  clip-path: polygon(
    0 0,
    100% 0,
    100% 96%,
    95% 100%,
    90% 96%,
    85% 100%,
    80% 96%,
    75% 100%,
    70% 96%,
    65% 100%,
    60% 96%,
    55% 100%,
    50% 96%,
    45% 100%,
    40% 96%,
    35% 100%,
    30% 96%,
    25% 100%,
    20% 96%,
    15% 100%,
    10% 96%,
    5% 100%,
    0 96%
  );
  font: 10px/1.5 monospace;
}
.ticket b,
.ticket small {
  display: block;
}
.ticket small {
  font-size: 8px;
}
.ticket div {
  margin: 3px 0;
  border-block: 1px dashed #9a8a70;
  text-align: left;
}
.ticket div strong {
  float: right;
}
.ticket p {
  font-size: 9px;
  margin: 3px 0;
}
.bars {
  display: block;
  margin: auto;
  width: 90px;
  height: 12px;
  background: repeating-linear-gradient(
    90deg,
    #38382e 0 2px,
    transparent 2px 4px,
    #38382e 4px 5px,
    transparent 5px 8px,
    #38382e 8px 12px,
    transparent 12px 14px
  );
}
.ticket.detached {
  transform: translate(23px, 6px) rotate(-7deg);
  transition: transform 0.28s ease-out;
}
</style>
