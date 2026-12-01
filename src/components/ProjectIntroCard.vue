<script setup lang="ts">
import type { ProjectItem } from '../config/projects'

defineProps<{ project: ProjectItem }>()
</script>

<template>
  <div class="app-intro-strip pb-card">
    <div class="app-intro-left">
      <div class="app-intro-title">
        <h3>{{ project.name }}</h3>
        <span class="pb-pill">{{ project.subtitle }}</span>
      </div>
      <p>{{ project.tagline }}</p>
    </div>
    <ul class="app-highlights">
      <li v-for="(h, i) in project.highlights" :key="i">✦ {{ h }}</li>
    </ul>
  </div>
</template>

<style scoped>
.app-intro-strip {
  padding: 16px 20px;
  margin-bottom: 16px;
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  gap: 16px;
  align-items: center;
  background: var(--pb-surface-warm);
}

.app-intro-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.app-intro-title h3 {
  margin: 0;
  font-size: 20px;
}

.app-intro-left p {
  margin: 6px 0 0;
  font-size: 13.5px;
  line-height: 1.6;
  color: #27272a;
}

.app-highlights {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 600;
  color: #27272a;
}

@media (max-width: 980px) {
  .app-intro-strip { grid-template-columns: 1fr; }
}
</style>
