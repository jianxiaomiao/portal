<script setup lang="ts">
import { ref } from 'vue'
import { useTrialClock } from './clock'
import type { TrialResponse } from '../../codeville/scene/trial'

const props = defineProps<{ reduced: () => boolean; settled: boolean }>()
const emit = defineEmits<{
  signal: [number | null]
  blocked: [boolean]
  response: [TrialResponse, number]
}>()
const { signal, animate } = useTrialClock(props.reduced, (t) =>
  emit('signal', t),
)
const job = ref('主街设备巡检'),
  order = ref(0),
  phase = ref(''),
  elapsed = ref(0),
  busy = ref(false),
  retry = ref(false)
async function dispatch(fail: boolean) {
  if (busy.value || !props.settled) return
  busy.value = true
  retry.value = fail
  order.value++
  const start = performance.now()
  try {
    phase.value = '首次派发'
    emit('blocked', false)
    if (!(await signal())) return
    if (
      !(await animate(490, (t) =>
        emit('response', 'parcel', t * (fail ? 0.5 : 1)),
      ))
    )
      return
    if (fail) {
      emit('blocked', true)
      phase.value = '受阻 · 已入 Outbox'
      emit('response', 'blocked', 0.5)
      if (!(await signal(true))) return
      if (!(await animate(600, () => {}, false))) return
      phase.value = '正在重试'
      emit('blocked', false)
      if (!(await signal())) return
      if (
        !(await animate(530, (t) => emit('response', 'parcel', 0.5 + t * 0.5)))
      )
        return
    }
    elapsed.value = Math.round(performance.now() - start)
    phase.value = '签收完成'
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section class="trial-actions dispatch-body">
    <div class="ticket-number">
      <span>工单编号</span>
      <b>FO–{{ String(order || 1).padStart(4, '0') }}</b>
    </div>
    <label class="job-field">
      工作内容
      <input
        v-model="job"
        :disabled="busy"
        maxlength="50"
        placeholder="填写调度任务"
      />
    </label>
    <div class="slots">
      <div
        v-for="(s, i) in ['首次派发', 'Outbox 重试', '投递签收']"
        :key="s"
        :class="{
          ink:
            order &&
            (i === 0 ||
              (i === 1 && retry && phase !== '首次派发') ||
              (i === 2 && phase === '签收完成')),
        }"
      >
        <small>0{{ i + 1 }}</small>
        <span>{{ s }}</span>
        <em v-if="i === 0 && retry && phase && phase !== '首次派发'">
          已入 Outbox
        </em>
        <em v-if="i === 2 && phase === '签收完成'">已签收</em>
      </div>
    </div>
    <div class="slips">
      <button
        :disabled="busy || !settled || !job.trim()"
        @click="dispatch(false)"
      >
        正常派发工单
      </button>
      <button
        :disabled="busy || !settled || !job.trim()"
        @click="dispatch(true)"
      >
        模拟首次失败并自动重试
      </button>
    </div>
    <div class="receipt-line" role="status">
      <strong>{{ phase || '待派发' }}</strong>
      <small v-if="phase === '签收完成'">
        幂等键 FO-{{ order }} · {{ elapsed }} ms
      </small>
    </div>
  </section>
</template>
