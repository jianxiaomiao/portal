<script setup lang="ts">
import { ref } from 'vue'

type FoNav = 'tickets' | 'knowledge' | 'sla'
interface Ticket {
  id: string
  title: string
  tenant: string
  status: '待分派' | '投递中' | '重试中' | '已签收'
  sla: string
}

const nav = ref<FoNav>('tickets')
const unread = ref(2)
const simulateAckLoss = ref(true)
const stage = ref<0 | 1 | 2 | 3 | 4>(0)
const tickets = ref<Ticket[]>([
  { id: 'TK-301', title: '华东区网关 502 告警排查', tenant: 'Tenant-A', status: '已签收', sla: '剩余 18m' },
  { id: 'TK-302', title: '企业知识库 Milvus 索引重建', tenant: 'Tenant-B', status: '待分派', sla: '剩余 42m' },
  { id: 'TK-303', title: 'RBAC 部门角色权限隔离核验', tenant: 'Tenant-A', status: '已签收', sla: '剩余 55m' },
])
const trace = ref<string[]>([
  '点击「+ 新建并派发工单」，观察 Transactional Outbox + RabbitMQ 死信重试链路。',
])
let counter = 304

function dispatchTicket() {
  if (stage.value > 0 && stage.value < 4) return
  const id = `TK-${counter++}`
  const item: Ticket = {
    id,
    title: `租户工单 ${id} · 异步通知可靠投递`,
    tenant: counter % 2 === 0 ? 'Tenant-A' : 'Tenant-B',
    status: '投递中',
    sla: '剩余 30m',
  }
  tickets.value.unshift(item)
  if (tickets.value.length > 4) tickets.value.pop()
  unread.value++

  trace.value = [`1. [Outbox] ${id} 与业务工单同事务写入 outbox_event`]
  stage.value = 1

  setTimeout(() => {
    stage.value = 2
    trace.value.push('2. [RabbitMQ] 已路由至 queue.flowops.ticket.dispatch')
  }, 500)

  setTimeout(() => {
    if (simulateAckLoss.value) {
      stage.value = 3
      item.status = '重试中'
      trace.value.push('3. ⚠️ 首次 ACK 丢失！触发 Outbox 扫描与死信重试…')
      setTimeout(() => {
        stage.value = 4
        item.status = '已签收'
        trace.value.push(`4. ✅ 幂等消费校验通过，${id} 已签收并写入审计日志`)
      }, 820)
    } else {
      stage.value = 4
      item.status = '已签收'
      trace.value.push('3. ✅ 坐席签收完成，ACK 回执已更新')
    }
  }, 1050)
}

function reset() {
  nav.value = 'tickets'
  stage.value = 0
  unread.value = 2
  trace.value = ['状态已重置，点击「+ 新建并派发工单」重新演示。']
}

defineExpose({ reset })
</script>

<template>
  <!-- Faithful to /Users/xiaomiao/flowops/web/src/layouts/AppLayout.vue -->
  <div class="fo-shell">
    <!-- Left Botanical Glass Sidebar -->
    <aside class="fo-sidebar fo-glass">
      <div class="fo-brand">
        <span class="fo-mark">F</span>
        <strong>FlowOps</strong>
      </div>

      <div class="fo-nav-label">工作空间</div>
      <button type="button" class="fo-nav" :class="{ active: nav === 'tickets' }" @click="nav = 'tickets'">
        📄 工单中心
      </button>
      <button type="button" class="fo-nav" :class="{ active: nav === 'knowledge' }" @click="nav = 'knowledge'">
        📚 知识库 (Milvus)
      </button>
      <button type="button" class="fo-nav" :class="{ active: nav === 'sla' }" @click="nav = 'sla'">
        ⚙️ SLA 策略
      </button>

      <div class="fo-user-foot">
        <span class="fo-avatar">M</span>
        <div>
          <strong>简小淼</strong>
          <small>租户 #1001 · 管理员</small>
        </div>
      </div>
    </aside>

    <!-- Right Workspace -->
    <section class="fo-workspace">
      <header class="fo-topbar fo-glass">
        <div class="fo-trail">
          <span>工作空间</span> /
          <strong>{{ nav === 'tickets' ? '工单中心' : nav === 'knowledge' ? '租户隔离知识库' : 'SLA 原子超时策略' }}</strong>
        </div>
        <div class="fo-top-actions">
          <span class="fo-sync"><i /> 服务运行正常</span>
          <span class="fo-bell" @click="unread = 0">🔔 <b v-if="unread">{{ unread }}</b></span>
        </div>
      </header>

      <!-- View 1: Tickets + Outbox -->
      <div v-if="nav === 'tickets'" class="fo-main-grid">
        <div class="fo-glass fo-card">
          <div class="fo-card-head">
            <strong>工单队列</strong>
            <button type="button" class="fo-primary-btn" @click="dispatchTicket">+ 新建并派发</button>
          </div>
          <div class="fo-list">
            <div v-for="t in tickets" :key="t.id" class="fo-titem">
              <div class="fo-ttop">
                <strong>{{ t.id }}</strong>
                <span class="fo-tenant">{{ t.tenant }}</span>
                <span class="fo-st" :class="t.status">{{ t.status }}</span>
              </div>
              <div class="fo-ttitle">{{ t.title }}</div>
              <small>⏱ SLA {{ t.sla }}</small>
            </div>
          </div>
        </div>

        <div class="fo-right-stack">
          <div class="fo-glass fo-card">
            <div class="fo-card-head">
              <strong>Transactional Outbox 可靠投递</strong>
              <label class="fo-ack-toggle">
                <input v-model="simulateAckLoss" type="checkbox" />
                <span>模拟 ACK 丢失</span>
              </label>
            </div>
            <div class="fo-pipe">
              <div class="fo-pnode" :class="{ on: stage >= 1 }">1. Outbox 落库</div>
              <span>→</span>
              <div class="fo-pnode" :class="{ on: stage >= 2 }">2. RabbitMQ</div>
              <span>→</span>
              <div class="fo-pnode" :class="{ err: stage === 3, on: stage === 4 }">
                {{ stage === 3 ? '3. 重试中' : '3. 幂等签收' }}
              </div>
            </div>
            <div class="fo-console">
              <div v-for="(l, i) in trace" :key="i">{{ l }}</div>
            </div>
          </div>

          <div class="fo-glass fo-card fo-ai-box">
            <span class="fo-ai-tag">Spring AI + Ollama + Milvus 向量召回</span>
            <p>相似解决方案推荐：《网关 502 排查与熔断恢复 SOP》（双重租户权限已校验 · 相似度 0.93）</p>
          </div>
        </div>
      </div>

      <!-- View 2: Knowledge Base -->
      <div v-else-if="nav === 'knowledge'" class="fo-glass fo-card">
        <div class="fo-card-head"><strong>租户隔离知识库（Milvus 向量索引）</strong></div>
        <div class="fo-kb-grid">
          <div class="fo-kb-item"><strong>网关 502 排查 SOP</strong><small>Tenant-A · 142 次引用</small></div>
          <div class="fo-kb-item"><strong>RabbitMQ 死信队列调优</strong><small>Tenant-A · 89 次引用</small></div>
          <div class="fo-kb-item"><strong>Redis 分布式限流参数</strong><small>Tenant-B · 64 次引用</small></div>
        </div>
      </div>

      <!-- View 3: SLA -->
      <div v-else class="fo-glass fo-card">
        <div class="fo-card-head"><strong>SLA 截止时间快照与原子超时扫描</strong></div>
        <div class="fo-kb-grid">
          <div class="fo-kb-item"><strong>P0 紧急故障</strong><small>首次响应 ≤ 15 分钟 · 升级至值班主管</small></div>
          <div class="fo-kb-item"><strong>P1 核心业务</strong><small>首次响应 ≤ 30 分钟 · 自动触发提醒</small></div>
          <div class="fo-kb-item"><strong>P2 日常工单</strong><small>首次响应 ≤ 2 小时 · 幂等扫描归档</small></div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.fo-shell {
  height: 100%;
  overflow-y: auto;
  padding: 16px;
  display: grid;
  grid-template-columns: 205px minmax(0, 1fr);
  gap: 14px;
  color: #20332c;
  font-size: 13px;
  background:
    radial-gradient(circle at 10% 8%, rgba(168, 213, 186, 0.6), transparent 40%),
    radial-gradient(circle at 90% 10%, rgba(255, 243, 199, 0.78), transparent 42%),
    radial-gradient(circle at 75% 90%, rgba(185, 223, 233, 0.6), transparent 46%),
    #eef5ef;
}

.fo-glass {
  background: rgba(255, 255, 255, 0.68);
  backdrop-filter: blur(24px) saturate(125%);
  border: 1px solid rgba(72, 112, 94, 0.14);
  border-radius: 22px;
  box-shadow: 0 12px 36px rgba(57, 91, 75, 0.08);
}

.fo-sidebar {
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.fo-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 6px 12px;
  border-bottom: 1px solid rgba(72, 112, 94, 0.12);
}
.fo-mark {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: linear-gradient(135deg, #4e9b78, #34775a);
  color: #ffffff;
  display: grid;
  place-items: center;
  font-weight: 800;
}

.fo-nav-label {
  font-size: 10.5px;
  font-weight: 800;
  color: #6e7f77;
  padding: 6px 8px 2px;
}

.fo-nav {
  padding: 9px 10px;
  border-radius: 12px;
  border: 0;
  background: transparent;
  color: #20332c;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}
.fo-nav.active {
  background: rgba(78, 155, 120, 0.16);
  color: #34775a;
}

.fo-user-foot {
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 8px 2px;
  border-top: 1px solid rgba(72, 112, 94, 0.12);
}
.fo-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: #4e9b78;
  color: #ffffff;
  display: grid;
  place-items: center;
  font-weight: 800;
}
.fo-user-foot strong { display: block; font-size: 12px; }
.fo-user-foot small { font-size: 10.5px; color: #6e7f77; }

.fo-workspace {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.fo-topbar {
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.fo-trail { font-size: 12.5px; color: #6e7f77; }
.fo-trail strong { color: #20332c; }
.fo-top-actions { display: flex; align-items: center; gap: 12px; font-size: 12px; }
.fo-sync { display: inline-flex; align-items: center; gap: 6px; color: #34775a; font-weight: 700; }
.fo-sync i { width: 8px; height: 8px; border-radius: 50%; background: #4e9b78; }
.fo-bell { cursor: pointer; position: relative; font-size: 15px; }
.fo-bell b {
  position: absolute;
  top: -5px;
  right: -7px;
  padding: 0 5px;
  border-radius: 999px;
  background: #d56c6c;
  color: #ffffff;
  font-size: 10px;
}

.fo-main-grid {
  display: grid;
  grid-template-columns: 1fr 1.12fr;
  gap: 14px;
  flex: 1;
}

.fo-right-stack { display: flex; flex-direction: column; gap: 12px; }
.fo-card { padding: 15px; display: flex; flex-direction: column; gap: 10px; }
.fo-card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }

.fo-primary-btn {
  padding: 7px 14px;
  border-radius: 11px;
  border: 0;
  background: #4e9b78;
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.fo-list { display: flex; flex-direction: column; gap: 8px; }
.fo-titem {
  padding: 10px 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid rgba(72, 112, 94, 0.1);
}
.fo-ttop { display: flex; align-items: center; gap: 6px; font-size: 11px; }
.fo-tenant { padding: 1px 7px; border-radius: 999px; background: #edf7f1; color: #34775a; font-weight: 700; }
.fo-st { margin-left: auto; padding: 1px 8px; border-radius: 999px; background: #edf7f1; color: #34775a; font-weight: 700; }
.fo-st.重试中 { background: #fff3c7; color: #9a641f; }
.fo-st.投递中 { background: #e0f2fe; color: #0369a1; }
.fo-ttitle { font-weight: 700; margin-top: 4px; }
.fo-titem small { color: #6e7f77; font-size: 11px; }

.fo-ack-toggle { display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; font-weight: 600; color: #34775a; cursor: pointer; }
.fo-pipe { display: flex; align-items: center; gap: 6px; }
.fo-pnode {
  flex: 1;
  padding: 9px 6px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.8);
  border: 1.5px solid rgba(72, 112, 94, 0.16);
  text-align: center;
  font-size: 11.5px;
  font-weight: 700;
}
.fo-pnode.on { border-color: #4e9b78; background: #edf7f1; color: #34775a; }
.fo-pnode.err { border-color: #d56c6c; background: #fef2f2; color: #b91c1c; }

.fo-console {
  padding: 10px 12px;
  border-radius: 14px;
  background: rgba(32, 51, 44, 0.92);
  color: #d7e8bd;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-height: 110px;
}

.fo-ai-tag {
  width: fit-content;
  padding: 2px 9px;
  border-radius: 999px;
  background: #fff3c7;
  color: #805a22;
  font-size: 11px;
  font-weight: 700;
}
.fo-ai-box p { margin: 0; font-size: 12.5px; line-height: 1.55; }

.fo-kb-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.fo-kb-item {
  padding: 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.84);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.fo-kb-item small { color: #6e7f77; font-size: 11.5px; }

@container simulator (max-width: 860px) {
  .fo-shell, .fo-main-grid, .fo-kb-grid { grid-template-columns: 1fr; }
}
</style>
