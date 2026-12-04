<script setup lang="ts">
import { inject, ref } from 'vue'
import { useTrialClock } from './clock'
import type { TrialResponse } from '../../codeville/scene/trial'

const props = defineProps<{ reduced: () => boolean; settled: boolean }>()
const emit = defineEmits<{
  signal: [number | null]
  blocked: [boolean]
  response: [TrialResponse, number]
}>()
const { animate, signal, isAlive } = useTrialClock(props.reduced, (t) =>
  emit('signal', t),
)
const stamp = inject<() => void>('postal-stamp')
let sequence = 0
const online = ref(true),
  draft = ref(''),
  busy = ref(false)
type Letter = {
  id: number
  text: string
  state: '排队' | '投递中' | '暂存' | '已签收' | '重连后签收'
  deferred: boolean
  attempted: boolean
}
const letters = ref<Letter[]>([])
function switchNetwork() {
  online.value = !online.value
  emit('blocked', !online.value)
  if (!online.value) {
    for (const m of letters.value)
      if (m.state === '投递中' || m.state === '排队') {
        m.deferred = true
        m.state = '暂存'
      }
  }
  void deliver()
}
function send(text: string) {
  if (!text.trim() || !props.settled) return
  letters.value.unshift({
    id: ++sequence,
    text: text.trim(),
    state: online.value ? '排队' : '暂存',
    deferred: !online.value,
    attempted: false,
  })
  draft.value = ''
  void deliver()
}
async function deliver() {
  if (busy.value) return
  busy.value = true
  try {
    while (isAlive()) {
      const m = letters.value
        .slice()
        .reverse()
        .find(
          (m) =>
            m.state === '排队' ||
            (m.state === '暂存' && (online.value || !m.attempted)),
        )
      if (!m) break
      const dispatch = online.value
      m.attempted = true
      if (dispatch) m.state = '投递中'
      if (
        !(await signal(() => !dispatch || !online.value || m.state === '暂存'))
      )
        return
      if (!dispatch || !online.value || m.state !== '投递中') {
        m.state = '暂存'
        continue
      }
      emit('response', 'mail', 0)
      m.state = m.deferred ? '重连后签收' : '已签收'
      stamp?.()
      if (!(await animate(480, (t) => emit('response', 'mail', t), false)))
        return
    }
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section class="trial-actions">
    <div class="paper-row">
      <span class="rule-label">投递栏</span>
      <button
        class="post-switch"
        role="switch"
        :aria-checked="online"
        @click="switchNetwork"
      >
        <i></i>
        {{ online ? '邮局在线' : '模拟断线' }}
      </button>
    </div>
    <form class="letter-form" @submit.prevent="send(draft)">
      <input
        v-model="draft"
        aria-label="访客消息"
        placeholder="写给邮局的消息…"
        maxlength="240"
      />
      <button :disabled="!settled || !draft.trim()">寄出 ↗</button>
    </form>
    <div class="slips">
      <button
        v-for="s in ['预约参观小镇', '询问断线补拉']"
        :key="s"
        :disabled="!settled"
        @click="send(s)"
      >
        {{ s }} ↗
      </button>
    </div>
    <div class="record-heading">
      <span>收发记录</span>
      <small>{{ String(letters.length).padStart(2, '0') }} 封</small>
    </div>
    <div class="mailbag" role="log" aria-live="polite">
      <p v-if="!letters.length" class="blank-record">尚无来信</p>
      <article
        v-for="m in letters"
        :key="m.id"
        :class="{ held: m.state === '暂存' }"
      >
        <small>R · {{ String(m.id).padStart(4, '0') }}</small>
        <div>{{ m.text }}</div>
        <b v-if="m.state.includes('签收')" class="postmark">{{ m.state }}</b>
        <span v-else class="pending">
          {{ m.state === '暂存' ? '暂存邮袋' : m.state }}
        </span>
        <p v-if="m.state.includes('签收')" class="agent-note">
          坐席回执 · 来信已送达服务台。
        </p>
      </article>
    </div>
  </section>
</template>
