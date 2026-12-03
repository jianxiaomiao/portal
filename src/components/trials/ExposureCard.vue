<script setup lang="ts">
import { ref } from 'vue'
import { media } from '../../catalog'
import { useTrialClock } from './clock'
import type { TrialResponse } from '../../codeville/scene/trial'
const props = defineProps<{ reduced: () => boolean; settled: boolean }>()
const emit = defineEmits<{
  signal: [number | null]
  response: [TrialResponse, number]
}>()
const { animate, signal, isAlive } = useTrialClock(props.reduced, (t) =>
  emit('signal', t),
)
const townPrint = media('day-800.webp')
const busy = ref(false),
  mode = ref(''),
  exposure = ref(0),
  receipt = ref(''),
  format = ref('wide'),
  summary = ref('')
function resetView() {
  mode.value = ''
  receipt.value = ''
}
async function request(extract: boolean) {
  if (busy.value || !props.settled) return
  busy.value = true
  mode.value = extract ? 'extract' : 'screenshots'
  exposure.value = 0
  receipt.value = ''
  const start = performance.now()
  try {
    if (!(await signal())) return
    const labels = Array.from(document.querySelectorAll('.ot-rail-dot'), (el) =>
      el.getAttribute('aria-label'),
    )
    summary.value = labels.length + ' 个站点 · ' + labels.join(' / ')
    const body = new TextEncoder().encode(
      JSON.stringify({
        path: '/v1/' + mode.value,
        result: extract ? summary.value : format.value + '.webp',
      }),
    )
    const key = await crypto.subtle.generateKey(
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign', 'verify'],
    )
    const signature = await crypto.subtle.sign('HMAC', key, body)
    if (!(await crypto.subtle.verify('HMAC', key, signature, body)))
      throw Error('签名校验失败')
    if (!isAlive() || !(await animate(540, (t) => (exposure.value = t)))) return
    emit('response', 'radar', 0)
    receipt.value =
      '200 OK · HMAC 已验签 · ' + Math.round(performance.now() - start) + ' ms'
    await animate(520, (t) => emit('response', 'radar', t), false)
  } catch {
    if (isAlive()) receipt.value = '本地签名不可用，请在安全上下文中重试。'
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section class="trial-actions">
    <div class="viewfinder">
      <div
        class="exposure-print" :class="{ portrait: format === 'portrait' }"
        v-if="mode === 'screenshots'"
        role="img" aria-label="小镇首页显影样张"
        :style="{ opacity: exposure, backgroundImage: 'url(' + townPrint + ')' }"
      />
      <p v-if="mode === 'extract'" :style="{ opacity: exposure }">
        {{ summary }}
      </p>
      <span>{{ mode ? 'POST /v1/' + mode : '待曝光' }}</span>
    </div>
    <label class="frame-setting">
      取景规格
      <select v-model="format" :disabled="busy" @change="resetView">
        <option value="wide">横幅</option>
        <option value="portrait">竖幅</option>
      </select>
    </label>
    <div class="slips">
      <button :disabled="busy || !settled" @click="request(false)">
        抓取小镇首页
      </button>
      <button :disabled="busy || !settled" @click="request(true)">
        提取页面摘要
      </button>
    </div>
    <div
      class="receipt-line"
      :class="{ verified: receipt.startsWith('200 OK') }"
      role="status"
    >
      <small>
        {{
          receipt || (busy ? '本地测试请求处理中…' : '本地测试 · HMAC-SHA256')
        }}
      </small>
    </div>
  </section>
</template>
