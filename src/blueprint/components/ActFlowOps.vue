<script setup lang="ts">
import { bpAsset, FLOWOPS_SPECIMENS, FLOWOPS_STATES } from '../data'
</script>

<template>
  <section id="act-flowops" class="fo-section lb-paper-grid">
    <div class="lb-shell fo-inner">
      <!-- Header -->
      <header class="fo-head">
        <div class="fo-head-left">
          <span class="lb-kicker">ACT 04 / FLOWOPS · TICKET STATE MACHINE</span>
          <h2 class="lb-act-h2">一张工单的七态闭环</h2>
        </div>
        <div class="fo-head-right">
          <p class="lb-lead">
            以本轮隔离实测的同一张内部工单 <strong>OPS-20261209-0002</strong> 为唯一视觉锚点，抽离详情抽屉呈现三个代表性切面，展现严格状态机、<code>version</code> 乐观锁并发控制与不可篡改审计历史。
          </p>
          <div class="fo-anchor-bar lb-mono">
            <img :src="bpAsset('mark-flowops.png')" alt="FlowOps" />
            <span>工单锚点：<strong>OPS-20261209-0002</strong></span>
            <span class="sep">·</span>
            <span>小淼测试用例 | 截图结果核查</span>
            <span class="sep">·</span>
            <span>优先级 P2</span>
          </div>
        </div>
      </header>

      <!-- Full 7-State Machine Rail -->
      <div class="fo-rail-card" aria-label="FlowOps 完整七态状态机路径">
        <div class="fo-rail-top lb-mono">
          <span>STATE MACHINE &amp; OPTIMISTIC LOCKING</span>
          <span>version 0 → 6 单调递增</span>
        </div>
        <ol class="fo-state-rail">
          <li
            v-for="(st, idx) in FLOWOPS_STATES"
            :key="st.status"
            class="fo-state-node"
            :class="{ 'is-featured': st.featured }"
          >
            <div class="fo-node-line">
              <span class="fo-node-dot" />
              <span v-if="idx < FLOWOPS_STATES.length - 1" class="fo-node-connector" />
            </div>
            <div class="fo-node-meta">
              <span class="fo-node-ver lb-mono">v{{ st.version }}</span>
              <strong class="fo-node-zh">{{ st.zh }}</strong>
              <span class="fo-node-en lb-mono">{{ st.status }}</span>
            </div>
          </li>
        </ol>
      </div>

      <!-- Three Representative Extracted Drawer Specimens -->
      <div class="fo-specimens">
        <article v-for="(item, idx) in FLOWOPS_SPECIMENS" :key="item.id" class="fo-specimen-card">
          <div class="fo-spec-top">
            <div class="fo-spec-badge-row">
              <span class="lb-chip is-blue">{{ item.status }} · v{{ item.version }}</span>
              <span class="fo-spec-zh">{{ item.zh }}</span>
            </div>
            <span class="fo-spec-assignee lb-mono">{{ item.assignee }}</span>
          </div>

          <div class="lb-win fo-drawer-win">
            <div class="lb-win-bar">
              <div class="lb-win-dots"><span /><span /><span /></div>
              <span class="lb-win-title">
                <img :src="bpAsset('mark-flowops.png')" alt="" />
                抽屉切片 0{{ idx + 1 }} · {{ item.historyCount }}
              </span>
              <span class="lb-win-provenance">本轮实拍</span>
            </div>
            <div class="fo-drawer-img-wrap">
              <img :src="item.img" :alt="`FlowOps 工单 ${item.zh} 状态详情抽屉（version ${item.version}）`" />
            </div>
          </div>

          <div class="fo-spec-foot">
            <code class="fo-action-line lb-mono">{{ item.action }}</code>
            <p class="fo-spec-note">{{ item.note }}</p>
          </div>
        </article>
      </div>

      <!-- Engineering Capabilities Strip & Handoff to Act 05 -->
      <div class="fo-mech-strip">
        <div class="fo-mech-items">
          <div class="fo-mech-item">
            <strong class="lb-mono">状态机边界</strong>
            <span>仅允许合法状态跃迁，每次流转写入结构化状态历史与分派审计。</span>
          </div>
          <div class="fo-mech-item">
            <strong class="lb-mono">version 并发控制</strong>
            <span>更新携带当前 version（v0 → v6），阻断并发写覆盖与脏流转。</span>
          </div>
          <div class="fo-mech-item">
            <strong class="lb-mono">RBAC 与数据范围</strong>
            <span>多租户与部门数据范围隔离，配合 SLA 策略及超时扫描。</span>
          </div>
          <div class="fo-mech-item">
            <strong class="lb-mono">Outbox + RabbitMQ</strong>
            <span>工单内部事件与外部 Nexus 导入均具备稳定事件 ID 与幂等保障。</span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.fo-section {
  position: relative;
  padding-block: clamp(56px, 7vh, 88px);
}

.fo-inner {
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.fo-head {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: clamp(20px, 3vw, 48px);
  align-items: end;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--lb-rule);
}

.fo-head .lb-lead {
  margin: 0 0 12px;
}

.fo-anchor-bar {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 7px 12px;
  border-radius: 7px;
  background: rgba(66, 111, 156, 0.08);
  border: 1px solid rgba(66, 111, 156, 0.28);
  font-size: 12px;
  color: #25486c;
}

.fo-anchor-bar img {
  width: 16px;
  height: 16px;
  object-fit: contain;
}

.fo-anchor-bar .sep {
  opacity: 0.4;
}

/* 7-State Machine Rail */
.fo-rail-card {
  padding: 18px 20px;
  border-radius: 12px;
  background: var(--lb-paper-card);
  border: 1px solid var(--lb-rule-strong);
}

.fo-rail-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--lb-ink-muted);
  margin-bottom: 16px;
}

.fo-state-rail {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 8px;
}

.fo-state-node {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.fo-node-line {
  display: flex;
  align-items: center;
  gap: 6px;
}

.fo-node-dot {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  border: 2px solid var(--lb-rule-strong);
  background: var(--lb-paper);
  flex-shrink: 0;
}

.fo-state-node.is-featured .fo-node-dot {
  width: 14px;
  height: 14px;
  border-color: var(--lb-cobalt);
  background: var(--lb-cobalt);
  box-shadow: 0 0 0 4px rgba(66, 111, 156, 0.16);
}

.fo-node-connector {
  flex: 1;
  height: 1.5px;
  background: linear-gradient(90deg, rgba(66, 111, 156, 0.5), rgba(66, 111, 156, 0.2));
}

.fo-node-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.fo-node-ver {
  font-size: 10.5px;
  color: var(--lb-cobalt);
  font-weight: 700;
}

.fo-node-zh {
  font-size: 13.5px;
  color: var(--lb-ink);
}

.fo-node-en {
  font-size: 9.5px;
  color: var(--lb-ink-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 3 Extracted Drawer Specimen Cards */
.fo-specimens {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  align-items: start;
}

.fo-specimen-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.fo-spec-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.fo-spec-badge-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.fo-spec-zh {
  font-weight: 700;
  font-size: 15px;
  color: var(--lb-ink);
}

.fo-spec-assignee {
  font-size: 11.5px;
  color: var(--lb-ink-muted);
}

.fo-drawer-img-wrap {
  width: 100%;
  aspect-ratio: 720 / 610;
  background: #ffffff;
  overflow: hidden;
}

.fo-drawer-img-wrap img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
}

.fo-spec-foot {
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--lb-paper-card);
  border: 1px solid var(--lb-rule);
}

.fo-action-line {
  display: block;
  font-size: 11px;
  color: var(--lb-cobalt);
  font-weight: 600;
  margin-bottom: 4px;
}

.fo-spec-note {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--lb-ink-soft);
}

/* Engineering Strip */
.fo-mech-strip {
  padding-top: 16px;
  border-top: 1px solid var(--lb-rule);
}

.fo-mech-items {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.fo-mech-item {
  padding: 12px 14px;
  border-radius: 8px;
  background: rgba(252, 251, 247, 0.8);
  border: 1px solid var(--lb-rule);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.fo-mech-item strong {
  font-size: 12px;
  color: var(--lb-ink);
}

.fo-mech-item span {
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--lb-ink-soft);
}

@media (max-width: 1024px) {
  .fo-head {
    grid-template-columns: 1fr;
  }
  .fo-state-rail {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  .fo-node-connector {
    display: none;
  }
  .fo-specimens {
    grid-template-columns: 1fr;
  }
  .fo-mech-items {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .fo-mech-items {
    grid-template-columns: 1fr;
  }
}
</style>
