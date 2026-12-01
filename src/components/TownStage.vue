<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { media } from '../catalog'
import type { ModelFormat } from '../codeville/scene/model'
import type { mountTown } from '../codeville/mount'

const props = withDefaults(
  defineProps<{
    autoStart?: boolean
    compact?: boolean
  }>(),
  {
    autoStart: false,
    compact: true,
  },
)

const slotRef = ref<HTMLElement | null>(null)
const model = ref<ModelFormat>('raw')
const running = ref(false)
const loading = ref(false)
const expanded = ref(false)
const errorMsg = ref('')

let owner: ReturnType<typeof mountTown> | undefined
let mountEl: HTMLElement | undefined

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
    owner = loadTown(mountEl, props.compact && !expanded.value, model.value)
    running.value = true
  } catch {
    errorMsg.value = '三维场景初始化失败，请稍后重试或继续浏览下方软件试玩。'
    stopTown()
  } finally {
    loading.value = false
  }
}

function stopTown() {
  owner?.dispose()
  owner = undefined
  mountEl?.remove()
  mountEl = undefined
  running.value = false
  expanded.value = false
}

function changeModel() {
  const url = new URL(location.href)
  url.searchParams.set('model', model.value)
  history.replaceState(history.state, '', url)
  owner?.setModel(model.value)
}

function toggleExpand() {
  expanded.value = !expanded.value
  if (owner) {
    owner.navigate(!expanded.value && props.compact)
  }
}

onMounted(() => {
  model.value = new URLSearchParams(location.search).get('model') === 'meshopt' ? 'meshopt' : 'raw'
  if (props.autoStart) {
    void startTown()
  }
})

onBeforeUnmount(() => {
  stopTown()
})
</script>

<template>
  <div class="town-frame pb-card" :class="{ 'is-expanded': expanded }">
    <div class="town-topbar">
      <div class="town-dots" aria-hidden="true">
        <span class="dot dot-r" />
        <span class="dot dot-y" />
        <span class="dot dot-g" />
      </div>
      <div class="town-url">
        <span class="town-live-dot" :class="{ on: running }" />
        <span>codeville://3d-world · 云海 &amp; 水系微缩小镇</span>
      </div>
      <div class="town-actions">
        <select v-model="model" class="town-mini-btn" aria-label="小镇模型" @change="changeModel">
          <option value="raw">原版模型</option>
          <option value="meshopt">压缩模型</option>
        </select>
        <button
          v-if="!running"
          type="button"
          class="town-mini-btn primary"
          :disabled="loading"
          @click="startTown"
        >
          {{ loading ? '正在唤醒 3D…' : '✨ 启动 3D 漫游' }}
        </button>
        <template v-else>
          <button type="button" class="town-mini-btn" @click="toggleExpand">
            {{ expanded ? '收起画框' : '全屏漫游 ⤢' }}
          </button>
          <button type="button" class="town-mini-btn" @click="stopTown">
            休眠
          </button>
        </template>
      </div>
    </div>

    <div ref="slotRef" class="town-viewport">
      <picture v-if="!running" class="town-poster">
        <source
          type="image/webp"
          :srcset="daySet"
          sizes="(max-width: 740px) 96vw, 60vw"
        />
        <img
          :src="media('day.jpg')"
          width="1800"
          height="1238"
          fetchpriority="high"
          alt="Codeville 3D 微缩小镇全景"
        />
      </picture>

      <div v-if="!running" class="town-overlay">
        <button
          type="button"
          class="pb-btn pb-btn-primary"
          :disabled="loading"
          @click="startTown"
        >
          {{ loading ? '正在加载云海与建筑…' : '▶ 点击进入 3D Codeville 小镇' }}
        </button>
        <span class="town-hint">支持拖拽旋转 · 滚轮缩放 · 昼夜切换 · 指南针</span>
      </div>

      <p v-if="errorMsg" class="town-error" role="status">{{ errorMsg }}</p>
    </div>
  </div>
</template>

<style scoped>
.town-frame {
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: #ffffff;
}

.town-frame.is-expanded {
  position: fixed;
  inset: 16px;
  z-index: 90;
  border-radius: 22px;
  box-shadow: 0 24px 80px rgba(24, 24, 27, 0.35);
}

.town-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  background: var(--pb-surface-warm);
  border-bottom: 2px solid var(--pb-border);
  flex-wrap: wrap;
}

.town-dots {
  display: flex;
  gap: 6px;
}

.dot {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  border: 1.5px solid #18181b;
}
.dot-r { background: #ff5f56; }
.dot-y { background: #ffbd2e; }
.dot-g { background: #27c93f; }

.town-url {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 12px;
  background: #ffffff;
  border: 1.5px solid #18181b;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.town-live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #a1a1aa;
}
.town-live-dot.on {
  background: #10b981;
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.25);
}

.town-actions {
  display: flex;
  gap: 6px;
}

.town-mini-btn {
  padding: 5px 12px;
  border: 1.5px solid #18181b;
  border-radius: 999px;
  background: #ffffff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 2px 2px 0 #18181b;
  transition: transform 0.18s var(--ease-bouncy);
}
.town-mini-btn:hover {
  transform: translate(-1px, -1px);
}
.town-mini-btn.primary {
  background: var(--pb-orange);
  color: #ffffff;
}

.town-viewport {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  min-height: 320px;
  background: #eaf1e8;
  overflow: hidden;
}

.town-frame.is-expanded .town-viewport {
  flex: 1;
  aspect-ratio: auto;
  min-height: 0;
}

.town-poster,
.town-poster img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.town-viewport :deep(.cv-root) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.town-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: linear-gradient(
    to top,
    rgba(24, 24, 27, 0.34),
    rgba(24, 24, 27, 0.06) 55%,
    transparent
  );
}

.town-hint {
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(255, 248, 236, 0.92);
  border: 1.5px solid #18181b;
  font-size: 12px;
  font-weight: 700;
}

.town-error {
  position: absolute;
  bottom: 12px;
  left: 12px;
  right: 12px;
  margin: 0;
  padding: 8px 12px;
  border-radius: 12px;
  background: #fef2f2;
  border: 1.5px solid #dc2626;
  color: #991b1b;
  font-size: 12px;
  font-weight: 600;
}
</style>
