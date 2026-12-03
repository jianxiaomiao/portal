<script setup lang="ts">
import { ref } from 'vue'
import type { ProjectItem } from '../config/projects'

defineProps<{
  project: ProjectItem
}>()

defineEmits<{
  reset: []
}>()

const expanded = ref(false)
</script>

<template>
  <div class="win-shell" :class="{ 'is-expanded': expanded }">
    <div class="win-bar">
      <div class="win-left">
        <span class="wdot r" />
        <span class="wdot y" />
        <span class="wdot g" />
      </div>
      <slot name="tabs" />

      <div class="win-right">
        <button
          type="button"
          class="win-action"
          title="切换全屏"
          @click="expanded = !expanded"
        >
          {{ expanded ? '退出全屏 ✕' : '全屏 ⤢' }}
        </button>
        <button
          type="button"
          class="win-action"
          title="重置演示状态"
          @click="$emit('reset')"
        >
          ↺ 重置
        </button>
        <a
          v-if="project.liveUrl"
          class="win-action live"
          :href="project.liveUrl"
          target="_blank"
          rel="noopener noreferrer"
        >
          线上体验 ↗
        </a>
        <a
          class="win-action gh"
          :href="project.repoUrl"
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub ↗
        </a>
      </div>
    </div>

    <div class="win-body">
      <slot />
    </div>

    <div class="win-foot">
      <div class="win-style-note">
        <strong>源码视觉基调：</strong>{{ project.styleNote }}
      </div>
      <div class="win-stack">
        <span v-for="tech in project.stack" :key="tech" class="stack-chip">
          {{ tech }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.win-shell {
  overflow: hidden;
  display: flex;
  flex-direction: column;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid rgba(35, 33, 32, 0.1);
  box-shadow: 0 22px 54px rgba(27, 52, 66, 0.1);
  color: #232120;
  transform: translateZ(0);
  backface-visibility: hidden;
  contain: layout style;
  container: simulator / inline-size;
}

.win-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  background: #f5f2ec;
  border-bottom: 1px solid rgba(35, 33, 32, 0.1);
  flex-wrap: wrap;
}

.win-left {
  display: flex;
  align-items: center;
  gap: 6px;
}

.wdot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  opacity: 0.82;
}
.wdot.r { background: #e06c65; }
.wdot.y { background: #e5b857; }
.wdot.g { background: #5fb878; }

.win-right {
  margin-inline-start: auto;
  flex-wrap: wrap;
  display: flex;
  align-items: center;
  gap: 6px;
}

.win-action {
  padding: 4px 11px;
  border-radius: 999px;
  border: 1px solid rgba(35, 33, 32, 0.14);
  background: #ffffff;
  color: #232120;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.18s ease;
}

.win-action:hover {
  background: #ece8e0;
}

.win-action.live {
  background: #1b3442;
  border-color: #1b3442;
  color: #ffffff;
}

.win-action.gh {
  background: #232120;
  border-color: #232120;
  color: #ffffff;
}

.win-shell.is-expanded {
  position: fixed;
  inset: 14px;
  z-index: 120;
  border-radius: 20px;
  box-shadow: 0 28px 90px rgba(24, 24, 27, 0.38);
}

.win-body {
  position: relative;
  height: 620px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.win-shell.is-expanded .win-body {
  flex: 1;
  height: auto;
  min-height: 0;
}

.win-body > :deep(*) {
  flex: 1;
  min-height: 0;
}

.win-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  background: #faf8f4;
  border-top: 1px solid rgba(35, 33, 32, 0.08);
  font-size: 12px;
}

.win-style-note {
  color: #6b6156;
}

.win-style-note strong {
  color: #232120;
}

.win-stack {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.stack-chip {
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(35, 33, 32, 0.06);
  font-size: 11px;
  font-weight: 600;
  color: #3f3a34;
}
@media (max-width: 940px) {
  .win-bar { gap: 6px 12px; padding: 8px 10px; }
  .win-bar > :deep(.project-picker) { order: 1; flex-basis: 100%; }
}
@media (max-width: 480px) {
  .win-left { display: none; }
  .win-action { padding-inline: 8px; }
}
</style>
