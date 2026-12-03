<script setup lang="ts">
import { ref } from 'vue'
defineProps<{ id: 'readfree' | 'webtsglxt' }>()
const emit = defineEmits<{ bookLight: [] }>()
const base = import.meta.env.BASE_URL
const weather = ref(0),
  member = ref(false),
  borrowed = ref(false),
  prompt = ref('')
const skies = ['晴', '暮色', '夜']
const views = ['day', 'dusk', 'night']
const tasks: Record<string, string[]> = {
  拆解当前章节: ['定位章节', '提取人物与事件', '整理阅读提纲'],
  整理引用线索: ['检索原文', '标记引用出处', '生成摘录清单'],
}
function changeWeather() {
  weather.value = (weather.value + 1) % skies.length
  emit('bookLight')
}
function borrow() {
  borrowed.value = true
  emit('bookLight')
}
function selectTask(task: string) {
  prompt.value = task
  emit('bookLight')
}
</script>
<template>
  <section class="trial-actions studio-task">
    <template v-if="id === 'webtsglxt'">
      <div
        class="library-window"
        :style="{
          backgroundImage:
            'url(' + base + 'postcards/st-' + views[weather] + '.webp)',
        }"
      >
        <span>工作室 / {{ skies[weather] }}</span>
      </div>
      <div class="loan-row">
        <strong>《不可见之境》</strong>
        <small role="status" :class="{ 'loan-stamp': borrowed }">
          {{ borrowed ? '已借出' : member ? '访客证已登记' : '可借阅' }}
        </small>
      </div>
      <div class="slips">
        <button @click="changeWeather">切换天气</button>
        <button v-if="!member" @click="member = true">使用访客证登录</button>
        <button v-else :disabled="borrowed" @click="borrow">
          借阅此书
        </button>
      </div>
    </template>
    <template v-else>
      <div class="record-heading">
        <span>当前文档</span>
        <small>《不可见之境》</small>
      </div>
      <div class="slips">
        <button v-for="(_, q) in tasks" :key="q" :aria-pressed="prompt === q" @click="selectTask(q)">
          {{ q }}
        </button>
      </div>
      <ol v-if="prompt" class="reading-plan" aria-live="polite">
        <li v-for="step in tasks[prompt]" :key="step">{{ step }}</li>
      </ol>
    </template>
    <a
      class="live-demo"
      :href="base + 'demos/' + id + '/index.html'"
      target="_blank"
      rel="noopener"
    >
      打开完整演示 ↗
    </a>
  </section>
</template>
