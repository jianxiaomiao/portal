<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { media } from '../catalog'
import type { ModelFormat, TownLoadProgress } from '../codeville/scene/model'
import type { mountTown } from '../codeville/mount'

const props = withDefaults(
  defineProps<{
    autoStart?: boolean
    covered?: boolean
    compact?: boolean
  }>(),
  {
    autoStart: false,
    compact: true,
  },
)

const emit = defineEmits<{ loadProgress: [progress: TownLoadProgress | null] }>()
const slotRef = ref<HTMLElement | null>(null)
const running = ref(false)
const loading = ref(false)
const paused = ref(false)
const scrolling = ref(false)
const offscreen = ref(false)
const hidden = ref(false)
const playbackPaused = computed(() => props.covered || paused.value || scrolling.value || offscreen.value || hidden.value)
const ready = ref(false)
const loadStatus = ref<TownLoadProgress | null>(null)
const errorMsg = ref('')
const model = ref<ModelFormat>('raw')

let owner: ReturnType<typeof mountTown> | undefined
let mountEl: HTMLElement | undefined
let releaseTimer: ReturnType<typeof setTimeout> | undefined
let resumeOnEntry = false
let visibility: IntersectionObserver | undefined
let scrollTimer: ReturnType<typeof setTimeout> | undefined

const scrollQuietMs = 3000
function markScroll() {
  scrolling.value = true
  clearTimeout(scrollTimer)
  scrollTimer = setTimeout(() => { scrolling.value = false }, scrollQuietMs)
}
function updateVisibility() {
  hidden.value = document.hidden
}
watch(playbackPaused, value => owner?.setPaused(value))

const daySet = [480, 800, 1280, 1800]
  .map((w) => `${media(`day-${w}.webp`)} ${w}w`)
  .join(', ')

async function startTown() {
  if (running.value || loading.value || !slotRef.value) return
  loading.value = true
  errorMsg.value = ''
  try {
    const { mountTown: loadTown } = await import('../codeville/mount')
    if (!slotRef.value) return
    mountEl = document.createElement('div')
    mountEl.className = 'cv-root'
    slotRef.value.append(mountEl)
    owner = loadTown(
      mountEl, props.compact, model.value, false,
      progress => {
        loadStatus.value = progress
        ready.value = progress?.percent === 100
        emit('loadProgress', progress)
      },
    )
    owner.setPaused(playbackPaused.value)
    running.value = true
  } catch {
    emit('loadProgress', null)
    errorMsg.value = '三维场景初始化失败，请稍后重试或继续浏览下方软件试玩。'
    stopTown()
  } finally {
    loading.value = false
  }
}

function stopTown() {
  emit('loadProgress', null)
  owner?.dispose()
  owner = undefined
  mountEl?.remove()
  mountEl = undefined
  running.value = false
  paused.value = false
  ready.value = false
}

function togglePlayback() {
  if (!owner || !ready.value) return
  paused.value = !paused.value
}

onMounted(() => {
  updateVisibility()
  document.addEventListener('visibilitychange', updateVisibility)
  if (slotRef.value) {
    visibility = new IntersectionObserver(([entry]) => {
      offscreen.value = !entry.isIntersecting
      clearTimeout(releaseTimer)
      if (!props.compact || !props.autoStart) return
      if (entry.isIntersecting && resumeOnEntry) {
        resumeOnEntry = false
        void startTown()
      } else if (!entry.isIntersecting) {
        // Brief boundary crossings only pause. A sustained departure returns the GPU to the reader.
        releaseTimer = setTimeout(() => {
          if (!running.value) return
          resumeOnEntry = true
          const wasPaused = paused.value
          stopTown()
          paused.value = wasPaused
        }, 1400)
      }
    })
    visibility.observe(slotRef.value)
    window.addEventListener('scroll', markScroll, { passive: true })
  }
  model.value = new URLSearchParams(location.search).get('model') === 'meshopt' ? 'meshopt' : 'raw'
  if (props.autoStart) {
    void startTown()
  }
})

onBeforeUnmount(() => {
  clearTimeout(releaseTimer)
  clearTimeout(scrollTimer)
  visibility?.disconnect()
  window.removeEventListener('scroll', markScroll)
  document.removeEventListener('visibilitychange', updateVisibility)
  stopTown()
})
</script>

<template>
  <!-- Restrained Translucent Glass Frame matching Plan 1 Sky-Blue Hero -->
  <div class="town-glass-frame" :class="{ paused: playbackPaused }">
    <div class="town-topbar">
      <div class="town-meta">
        <span class="town-live-dot" :class="{ on: ready && !paused }" />
        <span class="town-label">CODEVILLE · 3D WORLD</span>
        <span class="town-sub">{{ compact ? '建筑模型 · 实时视图' : '云海 · 水系 · 昼夜光照 · 指南针' }}</span>
      </div>

      <div class="town-actions">
        <button
          v-if="!running"
          type="button"
          class="town-pill-btn primary"
          :disabled="loading"
          @click="startTown"
        >
          {{ loading ? '正在唤醒 3D…' : '▶ 启动 3D 漫游' }}
        </button>
        <button v-else type="button" class="town-pill-btn" :disabled="!ready" @click="togglePlayback">
          {{ paused ? '继续播放' : '休眠' }}
        </button>
      </div>
    </div>

    <div ref="slotRef" class="town-viewport" :inert="paused">
      <!-- High-res static poster stays visible during slow background 3D load and cross-fades out once ready -->
      <picture class="town-poster" :class="{ 'is-hidden': ready }">
        <source
          type="image/webp"
          :srcset="daySet"
          sizes="(max-width: 740px) 96vw, 72vw"
        />
        <img
          :src="media('day.jpg')"
          width="1800"
          height="1238"
          fetchpriority="high"
          alt="Codeville 3D 微缩小镇全景"
        />
      </picture>

      <div v-if="running && !ready" class="town-bg-progress" role="status" aria-live="polite">
        <span class="bg-pulse" aria-hidden="true" />
        <span>
          {{ loadStatus?.label || '3D 小镇后台加载中' }}
          <template v-if="loadStatus && loadStatus.percent > 0"> · {{ loadStatus.percent }}%</template>
        </span>
      </div>

      <div v-if="!running" class="town-overlay">
        <button
          type="button"
          class="town-launch-btn"
          :disabled="loading"
          @click="startTown"
        >
          {{ loading ? '正在加载云海与建筑…' : '进入 Codeville 三维小镇 ↗' }}
        </button>
        <span class="town-hint">支持拖拽旋转 · 滚轮缩放 · 昼夜切换</span>
      </div>

      <p v-if="errorMsg" class="town-error" role="status">{{ errorMsg }}</p>
    </div>
  </div>
</template>

<style scoped>
.town-glass-frame {
  padding: 10px;
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.44);
  backdrop-filter: blur(20px) saturate(135%);
  border: 1px solid rgba(255, 255, 255, 0.78);
  box-shadow:
    0 24px 60px rgba(27, 52, 66, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.85);
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: box-shadow 0.35s var(--ease-settle);
}

.town-topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 4px 10px;
}

.town-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #1b3442;
}

.town-live-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: rgba(27, 52, 66, 0.35);
}
.town-live-dot.on {
  background: #2f7d63;
  box-shadow: 0 0 0 3px rgba(47, 125, 99, 0.24);
}

.town-label {
  font-family: var(--font-serif);
  font-weight: 700;
  letter-spacing: 0.12em;
  font-size: 11.5px;
}

.town-sub {
  color: rgba(27, 52, 66, 0.65);
  font-size: 11.5px;
}

.town-actions {
  display: flex;
  gap: 6px;
}

.town-pill-btn {
  padding: 5px 13px;
  border-radius: 999px;
  border: 1px solid rgba(27, 52, 66, 0.18);
  background: rgba(255, 255, 255, 0.82);
  color: #1b3442;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s var(--ease-settle);
}

.town-pill-btn:hover {
  background: #ffffff;
}

.town-pill-btn.primary {
  background: #1b3442;
  border-color: #1b3442;
  color: #ffffff;
}

.town-viewport {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9.4;
  min-height: 340px;
  border-radius: 20px;
  background: #dce8e4;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.65);
}

.town-poster {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: block;
  width: 100%;
  height: 100%;
  opacity: 1;
  transition: opacity 0.65s var(--ease-settle);
}

.town-poster.is-hidden {
  opacity: 0;
  pointer-events: none;
}

.town-poster img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.town-bg-progress {
  position: absolute;
  right: 14px;
  bottom: 14px;
  z-index: 4;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 13px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.86);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(27, 52, 66, 0.14);
  color: #1b3442;
  font-size: 11.5px;
  font-weight: 600;
  box-shadow: 0 8px 22px rgba(27, 52, 66, 0.14);
  pointer-events: none;
}

.bg-pulse {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #3d758c;
  animation: bg-dot-pulse 1.4s var(--ease-tide) infinite;
}

@keyframes bg-dot-pulse {
  0%, 100% { opacity: 0.45; transform: scale3d(0.85, 0.85, 1); }
  50% { opacity: 1; transform: scale3d(1.15, 1.15, 1); }
}

.town-viewport :deep(.cv-root) {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
}

.town-overlay {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: linear-gradient(
    to top,
    rgba(27, 52, 66, 0.28),
    rgba(27, 52, 66, 0.05) 55%,
    transparent
  );
}

.town-launch-btn {
  padding: 11px 24px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.65);
  background: rgba(27, 52, 66, 0.86);
  backdrop-filter: blur(10px);
  color: #ffffff;
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: 0.03em;
  cursor: pointer;
  box-shadow: 0 12px 30px rgba(27, 52, 66, 0.25);
  transition: transform 0.25s var(--ease-settle), background 0.2s var(--ease-settle);
}

.town-launch-btn:hover {
  transform: translateY(-2px);
  background: #1b3442;
}

.town-hint {
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.84);
  backdrop-filter: blur(8px);
  color: #1b3442;
  font-size: 11.5px;
  font-weight: 600;
}

.town-error {
  position: absolute;
  bottom: 12px;
  left: 12px;
  right: 12px;
  margin: 0;
  padding: 8px 12px;
  border-radius: 12px;
  background: rgba(254, 242, 242, 0.94);
  border: 1px solid rgba(220, 38, 38, 0.35);
  color: #991b1b;
  font-size: 12px;
}

@media (max-width: 640px) {
  .town-sub {
    display: none;
  }
}
</style>
