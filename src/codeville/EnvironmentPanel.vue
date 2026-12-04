<script lang="ts">
const followLocalTime = new WeakSet<WorldState>()
</script>
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import type { WorldState, WorldSnapshot } from './worldState'

const emit = defineEmits<{ plaza: [] }>()
const props = defineProps<{ world: WorldState; rememberRoam?: boolean }>()
const state = shallowRef(props.world.state)
const unsubscribe = props.world.subscribe((next) => {
  state.value = next
})
const panelPreference = 'codeville.roam.environment'
function initialOpen() {
  if (!props.rememberRoam) return false
  try { return localStorage.getItem(panelPreference) !== 'closed' } catch { return true }
}
function expand(value: boolean) {
  open.value = value
  if (props.rememberRoam) {
    try { localStorage.setItem(panelPreference, value ? 'open' : 'closed') } catch {}
  }
}
const open = ref(initialOpen()),
  sync = ref(false)
let timer: ReturnType<typeof setInterval> | undefined
const opener = ref<HTMLButtonElement>()
const calendar = props.world.calendar
const automatic = ref(calendar.automatic)
const offAutomatic = calendar.subscribe((value) => {
  automatic.value = value
})
const festival = computed(() => calendar.registry.find((entry) => entry.id === state.value.festival))
function preview(id: string) {
  calendar.preview(id)
}
function schedule(enabled: boolean) {
  calendar.setAutomatic(enabled)
}
const hours = { day: '白昼', dusk: '黄昏', night: '入夜' }
const seasons = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' }
const skies = { clear: '晴', rain: '雨', snow: '雪', fog: '雾', wind: '风' }

function localClock() {
  const now = new Date(),
    h = now.getHours(),
    m = now.getMonth()
  props.world.set({
    timeOfDay: h < 6 || h >= 20 ? 'night' : h >= 17 ? 'dusk' : 'day',
    season: m < 2 || m === 11 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn',
  })
}
function setSync(enabled: boolean) {
  sync.value = enabled
  clearInterval(timer)
  if (enabled) {
    followLocalTime.add(props.world)
    localClock()
    timer = setInterval(localClock, 30000)
  } else followLocalTime.delete(props.world)
}
function choose(patch: Partial<WorldSnapshot>) {
  if (patch.timeOfDay || patch.season) setSync(false)
  props.world.set(patch)
}
function close() {
  expand(false)
  opener.value?.focus()
}
onMounted(() => {
  if (followLocalTime.has(props.world)) setSync(true)
})
onBeforeUnmount(() => {
  clearInterval(timer)
  offAutomatic()
  unsubscribe()
})
</script>
<template>
  <div class="environment-panel" @keydown.esc.stop="close" @wheel.stop @touchstart.stop @touchend.stop>
    <button ref="opener" type="button" class="environment-toggle" :aria-expanded="open" @click="expand(!open)">
      环境 <span aria-hidden="true">{{ open ? '−' : '＋' }}</span>
    </button>
    <Transition name="unfold" appear>
    <section v-if="open" aria-label="小镇环境">
      <fieldset>
        <legend>时段</legend>
        <div>
          <button
            v-for="(label, id) in hours"
            :key="id"
            type="button"
            :aria-pressed="state.timeOfDay === id"
            @click="choose({ timeOfDay: id })"
          >
            {{ label }}
          </button>
        </div>
      </fieldset>
      <fieldset>
        <legend>季节</legend>
        <div>
          <button
            v-for="(label, id) in seasons"
            :key="id"
            type="button"
            :aria-pressed="state.season === id"
            @click="choose({ season: id })"
          >
            {{ label }}
          </button>
        </div>
      </fieldset>
      <fieldset>
        <legend>天气</legend>
        <div>
          <button
            v-for="(label, id) in skies"
            :key="id"
            type="button"
            :aria-pressed="state.weather === id"
            @click="choose({ weather: id })"
          >
            {{ label }}
          </button>
        </div>
      </fieldset>
      <fieldset>
        <legend>节日</legend>
        <div>
          <button type="button" :aria-pressed="state.festival === 'none'" @click="preview('none')">无</button>
          <button
            v-for="entry in calendar.registry"
            :key="entry.id"
            type="button"
            :title="entry.name"
            :aria-pressed="state.festival === entry.id"
            @click="preview(entry.id)"
          >
            {{ entry.short }}
          </button>
        </div>
      </fieldset>
      <div v-if="festival" class="festival-actions">
        <button
          class="festival-recommend"
          type="button"
          aria-label="采用节日推荐环境"
          @click="choose(festival.recommended)"
        >
          推荐 · {{ seasons[festival.recommended.season] }} · {{ skies[festival.recommended.weather] }} ·
          {{ hours[festival.recommended.timeOfDay] }} ↗
        </button>
        <button type="button" class="festival-recommend" @click="emit('plaza')">看广场 ↗</button>
      </div>
      <label
        ><input
          type="checkbox"
          :checked="automatic"
          @change="schedule(($event.target as HTMLInputElement).checked)"
        />按日期自动开启</label
      >
      <label title="按设备本地时间与北半球月份同步"
        ><input
          type="checkbox"
          :checked="sync"
          @change="setSync(($event.target as HTMLInputElement).checked)"
        />同步本地时间与季节</label
      >
    </section>
    </Transition>
  </div>
</template>
<style scoped>
@media(prefers-reduced-motion:no-preference) {
  .unfold-enter-active { transition:opacity 220ms, transform 220ms ease-out; }
  .unfold-enter-from { opacity:0; transform:translateY(-4px); }
}
.environment-panel {
  position: absolute;
  z-index: 18;
  top: calc(66px + env(safe-area-inset-top, 0px));
  left: clamp(16px, 3vw, 46px);
  color: #293e35;
  font:
    500 13px/1.4 system-ui,
    sans-serif;
  text-align: left;
  pointer-events: auto;
}
.environment-panel button {
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.environment-toggle,
.environment-panel section {
  background: #f5efdfef;
  border: 1px solid #59685455;
  box-shadow: 0 2px 10px #28392f12;
}
.environment-toggle {
  border-radius: 24px;
  padding: 7px 13px;
}
.environment-toggle span {
  margin-left: 6px;
}
.environment-panel section {
  box-sizing: border-box;
  width: 240px;
  max-width: calc(100vw - 32px);
  margin-top: 6px;
  padding: 13px 14px;
  border-radius: 14px;
}
.environment-panel fieldset {
  margin: 0 0 9px;
  padding: 0;
  border: 0;
}
.environment-panel legend {
  padding: 0 0 3px;
  color: #506050;
  font-size: 11px;
  letter-spacing: 0.12em;
}
.environment-panel fieldset div {
  display: flex;
  gap: 3px;
}
.environment-panel fieldset button {
  min-height: 32px;
  flex: 1;
  padding: 2px 0;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 6px;
}
.environment-panel button[aria-pressed='true'] {
  background: #415b4e;
  color: #faf4e6;
}
.environment-panel label {
  display: flex;
  align-items: center;
  gap: 7px;
  border-top: 1px solid #57695733;
  padding-top: 10px;
  font-size: 12px;
  cursor: pointer;
}
.environment-panel input {
  accent-color: #415b4e;
}
.environment-panel button:focus-visible {
  outline: 2px solid #995d41;
  outline-offset: 2px;
}
.environment-panel section {
  max-height: min(60svh, 420px);
  overflow-y: auto;
  overscroll-behavior: contain;
}
.festival-actions {display:flex;align-items:center;justify-content:flex-end;gap:8px}
.environment-panel .festival-recommend {
  display: block;
  margin: 0 0 7px;
  border: 0;
  background: transparent;
  color: #57694f;
  font-size: 11px;
  text-decoration: underline;
  text-underline-offset: 2px;
}
.environment-panel label + label {
  border-top: 0;
  padding-top: 5px;
}
@media (max-width: 600px) {
  .environment-panel {
    top: calc(58px + env(safe-area-inset-top, 0px));
  }
  .environment-panel section {
    width: 220px;
    max-height: min(32svh, 234px);
    padding: 7px 10px;
  }
  .environment-panel fieldset {
    display: grid;
    grid-template-columns: 29px 1fr;
    align-items: center;
    margin: 0 0 2px;
  }
  .environment-panel legend {
    float: left;
    width: 29px;
    padding: 0;
  }
  .environment-panel fieldset div {
    grid-column: 2;
    gap: 1px;
  }
  .environment-panel fieldset button {
    min-height: 27px;
    padding: 0;
  }
  .environment-panel label {
    min-height: 24px;
    padding: 1px 0;
    font-size: 11px;
  }
  .environment-panel .festival-recommend {
    margin: 2px 0 3px;
    min-height: 23px;
  }
}
</style>
