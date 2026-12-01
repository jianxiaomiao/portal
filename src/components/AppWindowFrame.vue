<script setup lang="ts">
import type { ProjectItem } from '../config/projects'

const props = defineProps<{
  project: ProjectItem
}>()

function liveHostname() {
  return new URL(props.project.liveUrl).hostname
}

defineEmits<{
  reset: []
}>()
</script>

<template>
  <div class="win-shell pb-card">
    <div class="win-bar" :class="project.windowType">
      <div class="win-left">
        <span class="wdot r" />
        <span class="wdot y" />
        <span class="wdot g" />
        <span class="win-badge" :style="{ background: project.chipColor }">
          {{ project.badge }}
        </span>
      </div>

      <a v-if="project.liveUrl" class="win-address live-address" :href="project.liveUrl"
         target="_blank" rel="noopener noreferrer" :aria-label="project.liveLabel + ' ' + project.name">
        {{ liveHostname() }} ↗
      </a>
      <div v-else class="win-address">
        <span class="lock">🔒</span>
        <span>{{ project.windowUrl }}</span>
      </div>

      <div class="win-right">
        <button
          type="button"
          class="win-action"
          title="重置演示状态"
          @click="$emit('reset')"
        >
          ↺ 重置
        </button>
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
        <strong>还原自本地源码配色：</strong>{{ project.styleNote }}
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
}

.win-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  background: #fff4df;
  border-bottom: 2px solid #18181b;
  flex-wrap: wrap;
}

.win-bar.macos {
  background: #f3f1ff;
}

.win-left {
  display: flex;
  align-items: center;
  gap: 6px;
}

.wdot {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  border: 1.5px solid #18181b;
}
.wdot.r { background: #ff5f56; }
.wdot.y { background: #ffbd2e; }
.wdot.g { background: #27c93f; }

.win-badge {
  margin-left: 6px;
  padding: 2px 10px;
  border-radius: 999px;
  border: 1.5px solid #18181b;
  color: #ffffff;
  font-size: 11px;
  font-weight: 800;
}

.win-address {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 999px;
  border: 1.5px solid #18181b;
  background: #ffffff;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  font-weight: 600;
  color: #27272a;
}

.live-address { text-decoration: underline; text-underline-offset: 3px; }

.win-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.win-action {
  padding: 4px 11px;
  border-radius: 999px;
  border: 1.5px solid #18181b;
  background: #ffffff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 2px 2px 0 #18181b;
  transition: transform 0.16s var(--ease-bouncy);
}

.win-action:hover {
  transform: translate(-1px, -1px);
}

.win-action.gh {
  background: #18181b;
  color: #ffffff;
}

.win-body {
  position: relative;
  min-height: 560px;
}

.win-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  background: #ffffff;
  border-top: 2px solid #18181b;
  font-size: 12px;
}

.win-style-note {
  color: #52525b;
}

.win-style-note strong {
  color: #18181b;
}

.win-stack {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.stack-chip {
  padding: 2px 8px;
  border-radius: 6px;
  background: #f4f4f5;
  border: 1px solid #d4d4d8;
  font-size: 11px;
  font-weight: 700;
  color: #27272a;
}
</style>
