<script setup lang="ts">
import { ref } from 'vue'

interface ChatMsg {
  id: number
  from: 'visitor' | 'agent' | 'note'
  text: string
  ack?: string
}

const activeConv = ref<'1042' | '1043'>('1042')
const offline = ref(false)
const visitorInput = ref('')
const pendingSeq = ref<string[]>([])
const messages = ref<ChatMsg[]>([
  { id: 1, from: 'visitor', text: '你好！一行 script 就能挂到我们官网吗？', ack: '✓✓ 已读' },
  { id: 2, from: 'agent', text: '是的，Shadow DOM 样式完全隔离，不会污染主站 CSS。', ack: '✓✓' },
  { id: 3, from: 'note', text: '内部协作备注（仅坐席可见）：访客已启用接续码，重点关注 WS 断线补拉。' },
])

let msgId = 4

function sendVisitor(preset?: string) {
  const txt = (preset ?? visitorInput.value).trim()
  if (!txt) return
  visitorInput.value = ''

  if (offline.value) {
    messages.value.push({ id: msgId++, from: 'visitor', text: txt, ack: '⏳ 断线缓冲' })
    pendingSeq.value.push(txt)
    return
  }
  messages.value.push({ id: msgId++, from: 'visitor', text: txt, ack: '✓✓ seq 已确认' })
}

function sendQuickReply(reply: string) {
  messages.value.push({ id: msgId++, from: 'agent', text: reply, ack: '✓✓' })
}

function addNote() {
  messages.value.push({
    id: msgId++,
    from: 'note',
    text: '内部备注：已分配至技术支持组，CSAT 满意度追踪已开启。',
  })
}

function toggleOffline() {
  offline.value = !offline.value
  if (!offline.value && pendingSeq.value.length > 0) {
    const count = pendingSeq.value.length
    pendingSeq.value = []
    messages.value.forEach((m) => {
      if (m.ack === '⏳ 断线缓冲') m.ack = '✓✓ 重连补拉成功'
    })
    messages.value.push({
      id: msgId++,
      from: 'agent',
      text: `🔄 WebSocket 已重连，按 seq 增量补齐 ${count} 条离线消息。`,
      ack: '✓✓',
    })
  }
}

function reset() {
  offline.value = false
  pendingSeq.value = []
  visitorInput.value = ''
  messages.value = [
    { id: msgId++, from: 'visitor', text: '你好！一行 script 就能挂到我们官网吗？', ack: '✓✓ 已读' },
    { id: msgId++, from: 'agent', text: '是的，Shadow DOM 样式完全隔离，不会污染主站 CSS。', ack: '✓✓' },
    { id: msgId++, from: 'note', text: '内部协作备注（仅坐席可见）：访客已启用接续码，重点关注 WS 断线补拉。' },
  ]
}

defineExpose({ reset })
</script>

<template>
  <!-- Faithful 3-Column NewCrisp Support Desk: Queue + Workbench + Live Shadow DOM Visitor Widget -->
  <div class="nc-shell">
    <!-- Left: Conversation Queue -->
    <aside class="nc-queue">
      <div class="nc-brand">
        <span class="nc-logo">C</span>
        <div>
          <strong>NewCrisp</strong>
          <small>多租户客服工作台</small>
        </div>
      </div>

      <div class="nc-qlabel">进行中会话 (2)</div>
      <button type="button" class="nc-qitem" :class="{ active: activeConv === '1042' }" @click="activeConv = '1042'">
        <div class="nc-qtop"><strong>访客 #1042</strong><span class="nc-pill-ok">VIP</span></div>
        <small>询问 Shadow DOM 与断线补拉</small>
      </button>
      <button type="button" class="nc-qitem" :class="{ active: activeConv === '1043' }" @click="activeConv = '1043'">
        <div class="nc-qtop"><strong>访客 #1043</strong><span class="nc-pill-warn">待回复</span></div>
        <small>SaaS 租户自助注册咨询</small>
      </button>

      <div class="nc-csat">
        <small>今日 CSAT 满意度</small>
        <strong>4.9 / 5.0 ★</strong>
      </div>
    </aside>

    <!-- Center: Agent Workbench -->
    <section class="nc-center">
      <div class="nc-head">
        <div>
          <strong>坐席工作台 · 会话 #{{ activeConv }}</strong>
          <small>{{ offline ? '○ 访客离线中' : '● WebSocket 实时在线' }}</small>
        </div>
        <span class="nc-pill-ok">自动分配 · 技术组</span>
      </div>

      <div class="nc-stream">
        <div
          v-for="m in messages"
          :key="'a-' + m.id"
          class="nc-bubble"
          :class="m.from === 'note' ? 'note' : m.from === 'agent' ? 'out' : 'in'"
        >
          <div>{{ m.text }}</div>
          <span v-if="m.ack" class="nc-ack">{{ m.ack }}</span>
        </div>
      </div>

      <div class="nc-tools">
        <button type="button" class="nc-tbtn" @click="sendQuickReply('/快捷回复：只需在官网插入一行 <script> 即可挂载悬浮窗！')">
          / 快捷回复
        </button>
        <button type="button" class="nc-tbtn note" @click="addNote">
          📝 写黄色内部备注
        </button>
      </div>
    </section>

    <!-- Right: Embedded Shadow DOM Visitor Bubble -->
    <aside class="nc-widget-wrap">
      <div class="nc-head">
        <div>
          <strong>官网访客悬浮窗</strong>
          <small>Shadow DOM 实时同步</small>
        </div>
        <button type="button" class="nc-net" :class="{ off: offline }" @click="toggleOffline">
          {{ offline ? '🔄 恢复补拉' : '⚡ 断网' }}
        </button>
      </div>

      <div class="nc-stream">
        <template v-for="m in messages" :key="'v-' + m.id">
          <div v-if="m.from !== 'note'" class="nc-bubble" :class="m.from === 'visitor' ? 'out' : 'in'">
            <div>{{ m.text }}</div>
            <span v-if="m.ack" class="nc-ack">{{ m.ack }}</span>
          </div>
        </template>
      </div>

      <form class="nc-form" @submit.prevent="sendVisitor()">
        <input v-model="visitorInput" type="text" placeholder="以访客身份发消息…" />
        <button type="submit">发送</button>
      </form>
    </aside>
  </div>
</template>

<style scoped>
.nc-shell {
  height: 100%;
  overflow-y: auto;
  padding: 16px;
  display: grid;
  grid-template-columns: 205px minmax(0, 1.15fr) 290px;
  gap: 12px;
  color: #203b37;
  font-size: 12.5px;
  background:
    radial-gradient(ellipse at 12% 0%, #e1ede2, transparent 54%),
    radial-gradient(ellipse at 95% 2%, #f5efda, transparent 46%),
    #f4f6ef;
}

.nc-queue,
.nc-center,
.nc-widget-wrap {
  background: #fffefa;
  border: 1px solid #dfe8df;
  border-radius: 16px;
  box-shadow: 0 12px 32px rgba(46, 76, 59, 0.06);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.nc-queue {
  padding: 14px 12px;
  gap: 8px;
}

.nc-brand {
  display: flex;
  align-items: center;
  gap: 9px;
  padding-bottom: 10px;
  border-bottom: 1px solid #dfe8df;
}
.nc-logo {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background: #276b58;
  color: #ffffff;
  display: grid;
  place-items: center;
  font-weight: 800;
}
.nc-brand strong { display: block; font-size: 13.5px; }
.nc-brand small { font-size: 10.5px; color: #526662; }

.nc-qlabel { font-size: 10.5px; font-weight: 800; color: #526662; margin-top: 4px; }
.nc-qitem {
  padding: 9px 10px;
  border-radius: 11px;
  border: 1px solid #e8eee8;
  background: #fafcf7;
  text-align: left;
  cursor: pointer;
}
.nc-qitem.active {
  background: #edf4e8;
  border-color: #bfd2c7;
}
.nc-qtop { display: flex; justify-content: space-between; align-items: center; }
.nc-qitem small { display: block; margin-top: 3px; color: #526662; font-size: 11px; }

.nc-pill-ok {
  padding: 1px 7px;
  border-radius: 999px;
  background: #e4f1e5;
  color: #2d604a;
  font-size: 10.5px;
  font-weight: 700;
}
.nc-pill-warn {
  padding: 1px 7px;
  border-radius: 999px;
  background: #fbf1d9;
  color: #805a22;
  font-size: 10.5px;
  font-weight: 700;
}

.nc-csat {
  margin-top: auto;
  padding: 10px;
  border-radius: 12px;
  background: #edf4e8;
  text-align: center;
}
.nc-csat small { display: block; font-size: 10.5px; color: #526662; }
.nc-csat strong { font-size: 15px; color: #276b58; }

.nc-head {
  padding: 11px 13px;
  background: #edf4e8;
  border-bottom: 1px solid #dfe8df;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.nc-head strong { display: block; font-size: 12.5px; }
.nc-head small { font-size: 10.5px; color: #526662; }

.nc-net {
  padding: 4px 9px;
  border-radius: 8px;
  border: 1px solid #bfd2c7;
  background: #fffefa;
  color: #276b58;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}
.nc-net.off { background: #fbf1d9; border-color: #f0e0b9; color: #805a22; }

.nc-stream {
  flex: 1;
  padding: 12px;
  background: #fafcf7;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 410px;
  overflow-y: auto;
}

.nc-bubble {
  max-width: 88%;
  padding: 8px 11px;
  border-radius: 11px;
  font-size: 12px;
  line-height: 1.5;
}
.nc-bubble.in { align-self: flex-start; background: #fffefa; border: 1px solid #deeadf; }
.nc-bubble.out { align-self: flex-end; background: #dfede1; border: 1px solid #d3e7d8; }
.nc-bubble.note {
  align-self: stretch;
  max-width: 100%;
  background: #fefce8;
  border: 1px solid #fde047;
  color: #713f12;
}
.nc-ack { display: block; margin-top: 3px; font-size: 10px; color: #526662; text-align: right; }

.nc-tools,
.nc-form {
  display: flex;
  gap: 8px;
  padding: 10px 12px;
  border-top: 1px solid #dfe8df;
  background: #fffefa;
}
.nc-tbtn {
  padding: 6px 11px;
  border-radius: 8px;
  border: 1px solid #d7e2d8;
  background: #edf4e8;
  color: #276b58;
  font-size: 11.5px;
  font-weight: 700;
  cursor: pointer;
}
.nc-tbtn.note { background: #fefce8; border-color: #fde047; color: #713f12; }

.nc-form input {
  flex: 1;
  min-width: 0;
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid #d7e2d8;
  font-size: 12px;
}
.nc-form button {
  padding: 7px 13px;
  border-radius: 8px;
  border: 0;
  background: #276b58;
  color: #ffffff;
  font-weight: 700;
  font-size: 12px;
  cursor: pointer;
}

@container simulator (max-width: 960px) {
  .nc-shell { grid-template-columns: 1fr; }
}
</style>
