<script setup lang="ts">
import { computed, ref } from 'vue'

const frameKey = ref(0)
const loaded = ref(false)
const expanded = ref(false)

const demoSrc = computed(() => {
  const base = import.meta.env.BASE_URL || '/'
  return `${base}demos/webtsglxt/index.html`
})

function reset() {
  loaded.value = false
  frameKey.value++
}

defineExpose({ reset })
</script>

<template>
  <div class="live-wrap" :class="{ expanded }">
    <div class="live-ribbon">
      <span class="live-tag">✨ 100% 真实原版 WebTsglxt 前端（纯前端 Mock 驱动）</span>
      <div class="live-actions">
        <span class="live-tip">账号密码与验证码已自动填好，直接点「登录」即可触发猫咪雨并进入书屋！</span>
        <button type="button" class="live-btn" @click="expanded = !expanded">
          {{ expanded ? '退出全屏 ✕' : '全屏沉浸体验 ⤢' }}
        </button>
      </div>
    </div>

    <div class="iframe-stage">
      <div v-if="!loaded" class="iframe-loading">
        <div class="spinner" />
        <span>正在唤醒原版 WebTsglxt 沉浸式书屋（动态天气引擎 + Element Plus）…</span>
      </div>

      <iframe
        :key="frameKey"
        :src="demoSrc"
        title="WebTsglxt 原版沉浸式书屋"
        class="demo-iframe"
        loading="lazy"
        @load="loaded = true"
      />
    </div>
  </div>
</template>

<style scoped>
.live-wrap {
  display: flex;
  flex-direction: column;
  height: 620px;
  background: #e8f1ee;
}

.live-wrap.expanded {
  position: fixed;
  inset: 14px;
  height: auto;
  z-index: 120;
  border: 2px solid #18181b;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 28px 90px rgba(24, 24, 27, 0.45);
}

.live-ribbon {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 14px;
  background: #18181b;
  color: #ffffff;
  font-size: 12px;
}

.live-tag {
  font-weight: 800;
  color: #a7f3d0;
}

.live-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.live-tip {
  color: #e4e4e7;
  font-size: 11.5px;
}

.live-btn {
  padding: 4px 12px;
  border-radius: 999px;
  border: 1.5px solid #ffffff;
  background: #ff5c35;
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 800;
  cursor: pointer;
}

.iframe-stage {
  position: relative;
  flex: 1;
  width: 100%;
  min-height: 0;
}

.demo-iframe {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  background: transparent;
}

.iframe-loading {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: linear-gradient(135deg, #dff3ee, #c6e6dc);
  color: #1e293b;
  font-size: 13px;
  font-weight: 700;
  z-index: 2;
}

.spinner {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 3px solid rgba(30, 41, 59, 0.2);
  border-top-color: #18181b;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
