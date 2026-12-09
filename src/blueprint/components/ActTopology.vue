<script setup lang="ts">
import { computed, ref } from 'vue'
import { bpAsset } from '../data'
import { clamp, easeInOutCubic, easeOutCubic, lerp, segment, useStickyProgress } from '../useScrollProgress'

const trackRef = ref<HTMLElement | null>(null)
const { progress, reducedMotion, isCompact, shortViewport } = useStickyProgress(trackRef, { staticFallback: 0.85 })

const isStatic = computed(() => reducedMotion.value || isCompact.value || shortViewport.value)

// Choreography timeline (0..1):
// 0.00 - 0.07 : Three real software windows enter the same dark blueprint stage (FlowOps bridging in from Act 04!)
// 0.06 - 0.32 : Windows morph smoothly into System Topology Nodes (p = 0.19 mid-convergence!)
// 0.30 - 0.54 : Branch A (Green) Nexus -> NewCrisp + Independent Upstream Re-check loop
// 0.52 - 0.80 : Branch B (Blue) Nexus -> FlowOps + Reverse Dashed Business Receipt
// 0.80 - 0.90 : Complete Living Topology rests cleanly
// 0.90 - 1.00 : Short optional [工程机制演示] Outbox idempotent replay pulse (normal topology stays 100% intact)

const morphT = computed(() => {
  if (isStatic.value) return 1
  return easeInOutCubic(segment(progress.value, 0.06, 0.32))
})

const branchAT = computed(() => {
  if (isStatic.value) return 1
  return easeInOutCubic(segment(progress.value, 0.30, 0.52))
})

const upstreamCheckT = computed(() => {
  if (isStatic.value) return 1
  return easeOutCubic(segment(progress.value, 0.44, 0.58))
})

const branchBT = computed(() => {
  if (isStatic.value) return 1
  return easeInOutCubic(segment(progress.value, 0.52, 0.72))
})

const receiptT = computed(() => {
  if (isStatic.value) return 1
  return easeInOutCubic(segment(progress.value, 0.68, 0.84))
})

const replayActive = computed(() => {
  if (isStatic.value) return false
  return progress.value >= 0.90
})

const topologyPhase = computed(() => {
  const p = progress.value
  if (replayActive.value) return { code: '机制演示', title: '相同 eventId 重投 → FlowOps 幂等校验 → HTTP 200 复用原工单 OPS-20261127-0002' }
  if (isStatic.value || p >= 0.80) return { code: '04 / 04', title: '完整系统拓扑：Nexus 并行分出两条业务支路，NewCrisp 与 FlowOps 无直连' }
  if (p >= 0.52) return { code: '03 / 04', title: '分支 B（蓝）：同事务 Outbox 投递 → 幂等导入 → 业务回执反向回写' }
  if (p >= 0.30) return { code: '02 / 04', title: '分支 A（绿）：一次性授权 → 原子消费建会话（上游复核独立校验）' }
  return { code: '01 / 04', title: '三个真实产品窗口空间汇聚，平滑形变为系统架构节点' }
})

const nexusNodeStyle = computed(() => {
  if (isStatic.value) return {}
  const t = morphT.value
  return {
    left: `${lerp(2, 2, t)}%`,
    top: `${lerp(19, 22, t)}%`,
    width: `${lerp(30.5, 25, t)}%`,
    height: `${lerp(58, 54, t)}%`,
  }
})

const crispNodeStyle = computed(() => {
  if (isStatic.value) return {}
  const t = morphT.value
  return {
    left: `${lerp(34.75, 68.5, t)}%`,
    top: `${lerp(19, 4, t)}%`,
    width: `${lerp(30.5, 29.5, t)}%`,
    height: `${lerp(58, 42, t)}%`,
  }
})

const flowNodeStyle = computed(() => {
  if (isStatic.value) return {}
  const t = morphT.value
  return {
    left: `${lerp(67.5, 68.5, t)}%`,
    top: `${lerp(19, 54, t)}%`,
    width: `${lerp(30.5, 29.5, t)}%`,
    height: `${lerp(58, 42, t)}%`,
  }
})

// Crisp dim backdrop (0.16) so product titles & bright local evidence pop without muddy blur!
const uiBackdropOpacity = computed(() => {
  if (isStatic.value) return 0.16
  return lerp(0.95, 0.16, morphT.value)
})

const nodeMetaOpacity = computed(() => {
  if (isStatic.value) return 1
  return easeOutCubic(segment(progress.value, 0.20, 0.35))
})

const authPacketPos = computed(() => {
  const t = clamp(branchAT.value, 0, 1)
  return { x: lerp(352, 862, t), y: lerp(224, 140, t) - Math.sin(t * Math.PI) * 24 }
})

const ticketPacketPos = computed(() => {
  const t = clamp(branchBT.value, 0, 1)
  return { x: lerp(352, 862, t), y: lerp(328, 394, t) - Math.sin(t * Math.PI) * 14 }
})

const receiptPacketPos = computed(() => {
  const t = clamp(receiptT.value, 0, 1)
  return { x: lerp(862, 352, t), y: lerp(468, 384, t) + Math.sin(t * Math.PI) * 24 }
})

function jumpToPhase(targetP: number) {
  if (isStatic.value) return
  const el = trackRef.value
  if (!el || typeof window === 'undefined') return
  const rect = el.getBoundingClientRect()
  const top = rect.top + window.scrollY
  const scrollable = Math.max(1, rect.height - window.innerHeight)
  window.scrollTo({ top: top + scrollable * targetP, behavior: 'smooth' })
}
</script>

<template>
  <section id="act-topology" ref="trackRef" class="topo-track lb-bg-topology" :class="{ 'is-static': isStatic, 'is-mobile': isCompact }">
    <!-- ==================== DEDICATED VERTICAL MOBILE TOPOLOGY (11.5) ==================== -->
    <div v-if="isStatic" class="lb-shell topo-mob">
      <header class="topo-mob-head">
        <span class="lb-kicker">05 / CONNECTED SYSTEMS · TOPOLOGY</span>
        <h2 class="lb-act-h2">两条独立业务分支，完整系统拓扑</h2>
        <p class="lb-lead">
          Nexus 分别独立接入 NewCrisp 与 FlowOps；两者之间无串行调用关系。
        </p>
      </header>

      <!-- Top Origin Node: Nexus -->
      <div class="tm-node is-nexus">
        <div class="tm-node-head">
          <img loading="lazy" decoding="async" :src="bpAsset('mark-nexus.webp')" alt="Nexus" />
          <strong>Nexus · 身份与 Outbox 发起端</strong>
          <span class="topo-status-pill is-blue lb-mono">DELIVERED</span>
        </div>
        <p>上方发起短时一次性客服授权，下方通过同事务 Outbox 可靠投递外部工单并校验回执。</p>
      </div>

      <!-- Vertical Architectural Fork SVG (Nexus -> Branch A & Branch B + Return Receipt) -->
      <svg class="tm-fork-svg" viewBox="0 0 340 82" aria-hidden="true">
        <defs>
          <marker id="tmArrG" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#52D4A3" />
          </marker>
          <marker id="tmArrB" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#78B6EF" />
          </marker>
          <marker id="tmArrUp" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#A5D2FA" />
          </marker>
        </defs>
        <!-- Left Green Downward Branch -> NewCrisp -->
        <path d="M 140 2 L 140 28 L 76 28 L 76 74" fill="none" stroke="#52D4A3" stroke-width="2.4" marker-end="url(#tmArrG)" />
        <text x="14" y="54" fill="#82E8C0" font-size="10" font-family="PingFang SC, sans-serif" font-weight="600">分支 A · 授权</text>
        <!-- Right Blue Downward Branch -> FlowOps -->
        <path d="M 188 2 L 188 28 L 236 28 L 236 74" fill="none" stroke="#78B6EF" stroke-width="2.4" marker-end="url(#tmArrB)" />
        <!-- Right Blue Dashed Upward Receipt FlowOps -> Nexus -->
        <path d="M 264 78 L 264 14 L 208 14 L 208 4" fill="none" stroke="#A5D2FA" stroke-width="1.8" stroke-dasharray="5 4" marker-end="url(#tmArrUp)" />
        <text x="272" y="54" fill="#A5D2FA" font-size="10" font-family="PingFang SC, sans-serif" font-weight="600">分支 B / 回执↑</text>
      </svg>

      <!-- Branch A Card: NewCrisp -->
      <div class="tm-node is-crisp">
        <div class="tm-node-head">
          <img loading="lazy" decoding="async" :src="bpAsset('mark-newcrisp.webp')" alt="NewCrisp" />
          <strong>NewCrisp · 客服身份接入</strong>
          <span class="topo-status-pill is-green lb-mono">分支 A</span>
        </div>
        <ol class="tm-steps">
          <li>Nexus 发起短时一次性授权（原值不上屏）</li>
          <li>校验来源与租户绑定 → 原子消费 → 建立本地客服会话</li>
          <li><strong>独立上游会话复核</strong>：源会话退出后，在复核时检测失效。</li>
        </ol>
        <div class="tm-ev">
          <img loading="lazy" decoding="async" :src="bpAsset('ecs-nc-recv.webp')" alt="ECS 历史实拍：已登录客户收到回复" />
          <span class="lb-mono">2026-11-27 ECS 历史实拍 · 3 条消息 ACK 与刷新回读</span>
        </div>
      </div>

      <div class="tm-non-conn lb-mono">NewCrisp ✕ FlowOps 无直接数据流</div>

      <!-- Branch B Card: FlowOps -->
      <div class="tm-node is-flow">
        <div class="tm-node-head">
          <img loading="lazy" decoding="async" :src="bpAsset('mark-flowops.webp')" alt="FlowOps" />
          <strong>FlowOps · 工单可靠交付</strong>
          <span class="topo-status-pill is-blue lb-mono">分支 B</span>
        </div>
        <ol class="tm-steps">
          <li>Nexus 业务记录 + Outbox 同事务提交（HTTP 201）</li>
          <li>Worker 携稳定 <code>eventId</code> 投递 → FlowOps 幂等导入（201/200）</li>
          <li><strong>反向蓝虚线回执</strong>返回 <code>OPS-20261127-0002</code> → Nexus 校验租约后写 <code>DELIVERED</code></li>
          <li>进入部门待领取队列 → 坐席领取（ACCEPTED，非回执前置条件）</li>
        </ol>
        <div class="tm-ev">
          <img loading="lazy" decoding="async" :src="bpAsset('ecs-fo-queue.webp')" alt="ECS 历史实拍：FlowOps 部门队列同号工单" />
          <span class="lb-mono">2026-11-27 ECS 历史验收 · 同号 OPS-20261127-0002</span>
        </div>
      </div>
      <details class="topo-replay-btn">
        <summary>[工程机制演示] Outbox 同 eventId 重放</summary>
        <p>相同事件再次投递。FlowOps 幂等命中，复用原工单并返回已有业务回执。此处展示工程机制。</p>
      </details>
    </div>

    <!-- ==================== DESKTOP CONTINUOUS MORPHING TOPOLOGY STAGE ==================== -->
    <div v-else class="topo-sticky">
      <div class="lb-shell topo-stage">
        <header class="topo-head">
          <div>
            <span class="lb-kicker">ACT 05 / CONNECTED SYSTEMS · LIVING TOPOLOGY</span>
            <h2 class="lb-act-h2">从三扇产品窗口，显影真实系统拓扑</h2>
          </div>

          <div class="topo-controls">
            <div class="topo-phase-pill lb-mono">
              <span class="code">{{ topologyPhase.code }}</span>
              <span class="txt">{{ topologyPhase.title }}</span>
            </div>
            <div v-if="!isStatic" class="topo-jump-row lb-mono">
              <button type="button" :class="{ active: progress < 0.14 }" @click="jumpToPhase(0.02)">三窗重聚</button>
              <button type="button" :class="{ active: progress >= 0.14 && progress < 0.30 }" @click="jumpToPhase(0.19)">汇聚形变</button>
              <button type="button" :class="{ active: progress >= 0.30 && progress < 0.52 }" @click="jumpToPhase(0.45)">A 客服授权</button>
              <button type="button" :class="{ active: progress >= 0.52 && progress < 0.80 }" @click="jumpToPhase(0.72)">B 工单回执</button>
              <button type="button" :class="{ active: progress >= 0.80 && !replayActive }" @click="jumpToPhase(0.85)">完整拓扑</button>
              <button type="button" :class="{ active: replayActive }" @click="jumpToPhase(0.95)">重放机制</button>
            </div>
          </div>
        </header>

        <!-- MAIN MORPHING TOPOLOGY CANVAS -->
        <div class="topo-canvas">
          <svg
            v-if="!isStatic"
            class="topo-svg"
            viewBox="0 0 1280 560"
            preserveAspectRatio="none"
            aria-label="Nexus 分别连接 NewCrisp 与 FlowOps 的两条真实业务分支拓扑"
          >
            <defs>
              <marker id="arrG" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#52D4A3" />
              </marker>
              <marker id="arrB" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#78B6EF" />
              </marker>
              <marker id="arrBBack" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#A5D2FA" />
              </marker>
            </defs>

            <!-- Subtle Blueprint Reference Crosshairs -->
            <line x1="610" y1="22" x2="610" y2="538" stroke="rgba(169,189,179,0.1)" stroke-width="1" stroke-dasharray="4 6" />
            <line x1="350" y1="280" x2="874" y2="280" stroke="rgba(169,189,179,0.1)" stroke-width="1" stroke-dasharray="4 6" />

            <!-- ===== BRANCH A (EMERALD): Nexus -> NewCrisp ===== -->
            <g :opacity="branchAT > 0.01 ? 1 : 0">
              <path d="M 348 222 C 495 162 670 140 874 140" fill="none" stroke="rgba(82, 212, 163, 0.22)" stroke-width="2.5" />
              <path
                d="M 348 222 C 495 162 670 140 874 140"
                fill="none"
                stroke="#52D4A3"
                stroke-width="3"
                stroke-dasharray="560"
                :stroke-dashoffset="Math.round((1 - branchAT) * 560)"
                marker-end="url(#arrG)"
              />

              <!-- Clean Business-First Milestones (Primary bold zh, Secondary muted endpoint) -->
              <g :opacity="branchAT > 0.25 ? 1 : 0">
                <circle cx="468" cy="182" r="5" fill="#0C1713" stroke="#52D4A3" stroke-width="2.2" />
                <text x="468" y="160" text-anchor="middle" fill="#EFF7F2" font-size="12" font-family="PingFang SC, sans-serif" font-weight="600">一次性授权</text>
                <text x="468" y="204" text-anchor="middle" fill="#7CA090" font-size="9.5" font-family="Menlo, monospace">/support/chat/launch</text>
              </g>
              <g :opacity="branchAT > 0.55 ? 1 : 0">
                <circle cx="622" cy="153" r="5" fill="#0C1713" stroke="#52D4A3" stroke-width="2.2" />
                <text x="622" y="133" text-anchor="middle" fill="#EFF7F2" font-size="12" font-family="PingFang SC, sans-serif" font-weight="600">原子消费</text>
                <text x="622" y="175" text-anchor="middle" fill="#8DB1A1" font-size="10" font-family="PingFang SC, sans-serif">校验来源与租户绑定</text>
              </g>
              <g :opacity="branchAT > 0.82 ? 1 : 0">
                <circle cx="776" cy="141" r="5" fill="#0C1713" stroke="#52D4A3" stroke-width="2.2" />
                <text x="776" y="122" text-anchor="middle" fill="#82E8C0" font-size="12" font-family="PingFang SC, sans-serif" font-weight="600">建立客服会话</text>
              </g>

              <g v-if="branchAT > 0.04 && branchAT < 0.96">
                <circle :cx="authPacketPos.x" :cy="authPacketPos.y" r="7" fill="#52D4A3" opacity="0.28" />
                <circle :cx="authPacketPos.x" :cy="authPacketPos.y" r="4" fill="#B2F9DC" />
              </g>

              <!-- Separate Auxiliary Check Loop: Independent Upstream Re-check -->
              <g :opacity="upstreamCheckT">
                <path
                  d="M 874 68 C 720 26 510 56 350 184"
                  fill="none"
                  stroke="#52D4A3"
                  stroke-width="1.5"
                  stroke-dasharray="5 5"
                  opacity="0.72"
                  marker-end="url(#arrG)"
                />
                <rect x="494" y="32" width="244" height="28" rx="6" fill="#13261F" stroke="rgba(82,212,163,0.45)" stroke-width="1" />
                <text x="616" y="50" text-anchor="middle" fill="#82E8C0" font-size="11" font-family="PingFang SC, sans-serif" font-weight="600">
                  独立上游复核（退出后按复核时点失效）
                </text>
              </g>
            </g>

            <!-- ===== EXPLICIT NON-CONNECTION BOUNDARY ===== -->
            <g :opacity="morphT > 0.85 ? 1 : 0">
              <line x1="910" y1="280" x2="1222" y2="280" stroke="rgba(224,186,123,0.28)" stroke-width="1" stroke-dasharray="3 4" />
              <rect x="942" y="267" width="248" height="24" rx="12" fill="#162620" stroke="rgba(224,186,123,0.45)" stroke-width="1" />
              <text x="1066" y="283" text-anchor="middle" fill="#ECD19F" font-size="10.5" font-family="PingFang SC, sans-serif">
                NewCrisp ✕ FlowOps 无直接数据流
              </text>
            </g>

            <!-- ===== BRANCH B (COBALT): Nexus -> FlowOps Reliable Delivery ===== -->
            <g :opacity="branchBT > 0.01 ? 1 : 0">
              <path d="M 348 326 C 495 362 670 394 874 394" fill="none" stroke="rgba(120, 182, 239, 0.22)" stroke-width="2.5" />
              <path
                d="M 348 326 C 495 362 670 394 874 394"
                fill="none"
                stroke="#78B6EF"
                stroke-width="3"
                stroke-dasharray="560"
                :stroke-dashoffset="Math.round((1 - branchBT) * 560)"
                marker-end="url(#arrB)"
              />

              <!-- Clean Business-First Milestones -->
              <g :opacity="branchBT > 0.22 ? 1 : 0">
                <circle cx="466" cy="351" r="5" fill="#0C1713" stroke="#78B6EF" stroke-width="2.2" />
                <text x="466" y="330" text-anchor="middle" fill="#EFF7F2" font-size="12" font-family="PingFang SC, sans-serif" font-weight="600">业务与 Outbox 同事务</text>
                <text x="466" y="372" text-anchor="middle" fill="#82A7C9" font-size="9.5" font-family="Menlo, monospace">HTTP 201</text>
              </g>
              <g :opacity="branchBT > 0.52 ? 1 : 0">
                <circle cx="622" cy="378" r="5" fill="#0C1713" stroke="#78B6EF" stroke-width="2.2" />
                <text x="622" y="357" text-anchor="middle" fill="#EFF7F2" font-size="12" font-family="PingFang SC, sans-serif" font-weight="600">Worker 认领与投递</text>
                <text x="622" y="399" text-anchor="middle" fill="#82A7C9" font-size="9.5" font-family="Menlo, monospace">稳定 eventId · /integration/v1/tickets</text>
              </g>
              <g :opacity="branchBT > 0.82 ? 1 : 0">
                <circle cx="778" cy="393" r="5" fill="#0C1713" stroke="#78B6EF" stroke-width="2.2" />
                <text x="778" y="373" text-anchor="middle" fill="#A5D2FA" font-size="12" font-family="PingFang SC, sans-serif" font-weight="600">幂等导入</text>
                <text x="778" y="414" text-anchor="middle" fill="#82A7C9" font-size="9.5" font-family="Menlo, monospace">初次 201 / 重放 200</text>
              </g>

              <g v-if="branchBT > 0.04 && branchBT < 0.96">
                <rect :x="ticketPacketPos.x - 52" :y="ticketPacketPos.y - 14" width="104" height="22" rx="6" fill="#17314A" stroke="#78B6EF" stroke-width="1.3" />
                <text :x="ticketPacketPos.x" :y="ticketPacketPos.y" text-anchor="middle" fill="#E8F4FF" font-size="9.5" font-family="Menlo, monospace" font-weight="700">evt-f1a5f4b7</text>
              </g>
            </g>

            <!-- ===== BRANCH B REVERSE RECEIPT (DASHED COBALT) ===== -->
            <g :opacity="receiptT > 0.01 ? 1 : 0">
              <path
                d="M 874 468 C 685 508 495 478 350 384"
                fill="none"
                stroke="#A5D2FA"
                stroke-width="2.4"
                stroke-dasharray="8 6"
                marker-end="url(#arrBBack)"
              />
              <g :opacity="receiptT > 0.35 ? 1 : 0">
                <rect x="434" y="476" width="362" height="32" rx="7" fill="#12263A" stroke="rgba(165,210,250,0.55)" stroke-width="1.2" />
                <text x="615" y="496" text-anchor="middle" fill="#C4E2FF" font-size="11.5" font-family="PingFang SC, sans-serif" font-weight="600">
                  ⇠ 业务回执：flowOpsTicketId + OPS-20261127-0002
                </text>
              </g>
              <g v-if="receiptT > 0.05 && receiptT < 0.95">
                <circle :cx="receiptPacketPos.x" :cy="receiptPacketPos.y" r="6.5" fill="#A5D2FA" opacity="0.3" />
                <circle :cx="receiptPacketPos.x" :cy="receiptPacketPos.y" r="3.8" fill="#D5ECFF" />
              </g>
            </g>
          </svg>

          <!-- ==================== SYSTEM NODE 1: NEXUS ==================== -->
          <article class="topo-node is-nexus" :style="nexusNodeStyle">
            <div class="topo-node-bg" :style="{ opacity: uiBackdropOpacity }">
              <img loading="lazy" decoding="async" :src="bpAsset('nx-app.webp')" alt="Nexus Web 控制台" />
            </div>
            <div class="topo-node-chrome">
              <div class="topo-node-head">
                <img loading="lazy" decoding="async" :src="bpAsset('mark-nexus.webp')" alt="Nexus" />
                <div>
                  <strong>Nexus</strong>
                  <span class="lb-mono">身份与 Outbox 发起端</span>
                </div>
                <span v-if="receiptT > 0.82" class="topo-status-pill is-blue lb-mono">DELIVERED</span>
              </div>

              <div class="topo-node-body" :style="{ opacity: nodeMetaOpacity }">
                <p>并行发起两条独立跨系统支路：上方申请一次性客服授权，下方通过同事务 Outbox 投递工单并核验回执与租约令牌。</p>
                <div class="topo-evidence-card" v-if="branchBT > 0.28">
                  <img loading="lazy" decoding="async" :src="bpAsset('ecs-nx-deliver.webp')" alt="2026-11-27 ECS Nexus 工单投递记录" />
                  <div>
                    <strong class="ev-title">提交 201 · 投递 DELIVERED</strong>
                    <span class="ev-tag lb-mono">2026-11-27 ECS 历史验收</span>
                  </div>
                </div>
              </div>
            </div>
            <span v-if="!isStatic" class="topo-port is-green" style="right: -6px; top: 32%" :style="{ opacity: morphT }" />
            <span v-if="!isStatic" class="topo-port is-blue" style="right: -6px; top: 66%" :style="{ opacity: morphT }" />
          </article>

          <!-- ==================== SYSTEM NODE 2: NEWCRISP ==================== -->
          <article class="topo-node is-crisp" :style="crispNodeStyle">
            <div class="topo-node-bg" :style="{ opacity: uiBackdropOpacity }">
              <img loading="lazy" decoding="async" :src="bpAsset('nc-hero.webp')" alt="NewCrisp 实时客服工作台" />
            </div>
            <div class="topo-node-chrome">
              <div class="topo-node-head">
                <img loading="lazy" decoding="async" :src="bpAsset('mark-newcrisp.webp')" alt="NewCrisp" />
                <div>
                  <strong>NewCrisp</strong>
                  <span class="lb-mono">分支 A · 客服身份接入</span>
                </div>
                <span v-if="branchAT > 0.8" class="topo-status-pill is-green lb-mono">SESSION OK</span>
              </div>

              <div class="topo-node-body" :style="{ opacity: nodeMetaOpacity }">
                <div class="topo-evidence-card is-wide">
                  <img loading="lazy" decoding="async" :src="bpAsset('ecs-nc-recv.webp')" alt="2026-11-27 ECS 客户实时收到坐席回复" />
                  <div>
                    <strong class="ev-title">已登录客户会话建立</strong>
                    <span class="ev-sub">原子消费一次性授权 → 3 条消息 ACK &amp; 刷新回读；上游失效独立复核。</span>
                    <span class="ev-tag lb-mono">2026-11-27 ECS 历史实拍</span>
                  </div>
                </div>
              </div>
            </div>
            <span v-if="!isStatic" class="topo-port is-green" style="left: -6px; top: 50%" :style="{ opacity: morphT }" />
          </article>

          <!-- ==================== SYSTEM NODE 3: FLOWOPS ==================== -->
          <article class="topo-node is-flow" :style="flowNodeStyle">
            <div class="topo-node-bg" :style="{ opacity: uiBackdropOpacity }">
              <img loading="lazy" decoding="async" :src="bpAsset('fo-hero.webp')" alt="FlowOps 多租户工单中心" />
            </div>
            <div class="topo-node-chrome">
              <div class="topo-node-head">
                <img loading="lazy" decoding="async" :src="bpAsset('mark-flowops.webp')" alt="FlowOps" />
                <div>
                  <strong>FlowOps</strong>
                  <span class="lb-mono">分支 B · 工单可靠交付</span>
                </div>
                <span v-if="branchBT > 0.82" class="topo-status-pill is-blue lb-mono">OPS-20261127-0002</span>
              </div>

              <div class="topo-node-body" :style="{ opacity: nodeMetaOpacity }">
                <div class="topo-evidence-card is-wide">
                  <img loading="lazy" decoding="async" :src="bpAsset('ecs-fo-queue.webp')" alt="2026-11-27 ECS FlowOps 部门待领取队列同号工单" />
                  <div>
                    <strong class="ev-title">幂等导入 → 部门待领取队列 → ACCEPTED</strong>
                    <span class="ev-sub">导入即返回业务回执；坐席领取不属于回执返回的前置条件。</span>
                    <span class="ev-tag lb-mono">2026-11-27 ECS 历史实拍 · 同号验证</span>
                  </div>
                </div>
              </div>
            </div>
            <span v-if="!isStatic" class="topo-port is-blue" style="left: -6px; top: 38%" :style="{ opacity: morphT }" />
            <span v-if="!isStatic" class="topo-port is-blue-soft" style="left: -6px; top: 72%" :style="{ opacity: morphT }" />
          </article>

          <!-- Short Outbox Idempotent Replay Mechanism Banner (Beat 0.90..1.00 or manual toggle) -->
          <div v-if="replayActive" class="topo-replay-strip">
            <span class="lb-mono rs-badge">工程机制演示 · 非真实故障注入</span>
            <ol class="rs-flow lb-mono">
              <li>1. 相同 eventId 再次投递</li>
              <li>→</li>
              <li>2. FlowOps 幂等校验命中</li>
              <li>→</li>
              <li>3. HTTP 200 复用原工单 OPS-20261127-0002</li>
              <li>→</li>
              <li>4. 返回已有业务回执</li>
            </ol>
          </div>
        </div>

        <!-- Architectural Legend -->
        <footer class="topo-foot">
          <div class="topo-legend lb-mono">
            <span><i class="swatch is-read" />阅读主线（仅进度 · 无调用方向）</span>
            <span><i class="swatch is-green" />分支 A：身份与客服授权</span>
            <span><i class="swatch is-blue" />分支 B：Outbox 工单投递</span>
            <span><i class="swatch is-dashed" />业务回执反向回写</span>
          </div>

          <button type="button" class="topo-replay-btn lb-mono" :aria-expanded="replayActive" @click="jumpToPhase(replayActive ? 0.85 : 0.95)">
            <span>[工程机制演示] Outbox 同 eventId 重放</span>
            <span>{{ replayActive ? '关闭' : '展开' }}</span>
          </button>
        </footer>
      </div>
    </div>
  </section>
</template>

<style scoped>
.topo-track {
  position: relative;
  height: 345vh;
}

.topo-track.is-static {
  height: auto;
  padding-block: 44px;
}

.topo-sticky {
  position: sticky;
  top: var(--lb-nav-h);
  height: calc(100vh - var(--lb-nav-h));
  min-height: 756px;
  max-height: 980px;
  display: flex;
  align-items: center;
  overflow: hidden;
}

.topo-track.is-static .topo-sticky {
  position: relative;
  top: 0;
  height: auto;
  min-height: 0;
  max-height: none;
  overflow: visible;
}

.topo-stage {
  display: flex;
  flex-direction: column;
  gap: 13px;
  padding-block: 14px;
  height: 100%;
  justify-content: center;
}

.topo-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px 24px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--lb-dark-rule);
}

.topo-head .lb-act-h2 {
  font-size: clamp(30px, 3.1vw, 46px);
}

.topo-controls {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 7px;
}

.topo-phase-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 11px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--lb-dark-rule);
  font-size: 11px;
  color: #dce9e1;
}

.topo-phase-pill .code {
  color: var(--lb-emerald-bright);
  font-weight: 700;
}

.topo-jump-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.topo-jump-row button {
  padding: 4px 9px;
  border-radius: 5px;
  border: 1px solid var(--lb-dark-rule);
  background: transparent;
  color: var(--lb-dark-soft);
  font-size: 10.5px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.topo-jump-row button.active {
  background: rgba(82, 212, 163, 0.16);
  border-color: var(--lb-emerald-bright);
  color: #ffffff;
}

.topo-canvas {
  position: relative;
  width: 100%;
  height: min(560px, 61vh);
  min-height: 455px;
  border-radius: 14px;
  background: rgba(9, 19, 15, 0.74);
  border: 1px solid var(--lb-dark-rule);
  overflow: hidden;
}

.topo-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 3;
}

/* Crisp Architectural System Nodes (10.1: High legibility, zero muddy blur) */
.topo-node {
  position: absolute;
  border-radius: 12px;
  background: #12211b;
  border: 1.5px solid rgba(169, 189, 179, 0.3);
  box-shadow: 0 22px 48px rgba(0, 0, 0, 0.48);
  overflow: visible;
  z-index: 5;
  will-change: left, top, width, height;
}

.topo-node.is-nexus {
  border-color: rgba(224, 186, 123, 0.52);
}

.topo-node.is-crisp {
  border-color: rgba(82, 212, 163, 0.54);
}

.topo-node.is-flow {
  border-color: rgba(120, 182, 239, 0.54);
}

.topo-node-bg {
  position: absolute;
  inset: 0;
  border-radius: 11px;
  overflow: hidden;
  pointer-events: none;
  z-index: 1;
}

.topo-node-bg img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top left;
}

.topo-node-chrome {
  position: relative;
  z-index: 2;
  height: 100%;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-radius: 11px;
  background: linear-gradient(180deg, rgba(14, 26, 22, 0.94) 0%, rgba(14, 26, 22, 0.52) 44%, rgba(12, 22, 18, 0.96) 100%);
}

.topo-node-head {
  display: flex;
  align-items: center;
  gap: 9px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(169, 189, 179, 0.14);
}

.topo-node-head img {
  height: 22px;
  width: auto;
  max-width: 78px;
  object-fit: contain;
  border-radius: 5px;
  background: #f6f4ec;
  padding: 3px 6px;
  flex-shrink: 0;
}

.topo-node-head strong {
  display: block;
  font-size: 15.5px;
  line-height: 1.15;
  color: #ffffff;
}

.topo-node-head span {
  display: block;
  font-size: 9.5px;
  letter-spacing: 0.06em;
  color: #a9c3b6;
}

.topo-status-pill {
  margin-left: auto;
  padding: 2px 7px;
  border-radius: 4px;
  font-size: 9.5px;
  font-weight: 700;
  white-space: nowrap;
}

.topo-status-pill.is-green {
  background: rgba(82, 212, 163, 0.22);
  color: #84ecc4;
  border: 1px solid rgba(82, 212, 163, 0.45);
}

.topo-status-pill.is-blue {
  background: rgba(120, 182, 239, 0.22);
  color: #afd7fc;
  border: 1px solid rgba(120, 182, 239, 0.48);
}

.topo-node-body {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.topo-node-body p {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.5;
  color: #dce9e1;
}

/* Bright Crisp Historical Evidence Cards inside Nodes (10.1) */
.topo-evidence-card {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 7px;
  border-radius: 8px;
  background: #172b24;
  border: 1px solid rgba(169, 189, 179, 0.28);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.28);
}

.topo-evidence-card img {
  width: 72px;
  height: 46px;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: #ffffff;
  flex-shrink: 0;
}

.topo-evidence-card.is-wide img {
  width: 108px;
  height: 68px;
}

.ev-title {
  display: block;
  font-size: 12px;
  color: #ffffff;
  margin-bottom: 2px;
}

.ev-sub {
  display: block;
  font-size: 10.5px;
  line-height: 1.4;
  color: #b4cabf;
}

.ev-tag {
  display: inline-block;
  margin-top: 3px;
  font-size: 9.5px;
  color: var(--lb-brass-bright);
}

.topo-port {
  position: absolute;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #0c1713;
  border: 2.5px solid #52d4a3;
  z-index: 8;
}

.topo-port.is-blue {
  border-color: #78b6ef;
}

.topo-port.is-blue-soft {
  border-color: #a5d2fa;
  border-style: dashed;
}

/* Replay Mechanism Overlay Banner (10.4) */
.topo-replay-strip {
  position: absolute;
  left: 50%;
  bottom: 12px;
  transform: translateX(-50%);
  width: min(92%, 960px);
  padding: 8px 14px;
  border-radius: 9px;
  background: rgba(18, 38, 58, 0.96);
  border: 1.5px solid rgba(224, 186, 123, 0.65);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 14px;
  z-index: 15;
}

.rs-badge {
  padding: 2px 8px;
  border-radius: 4px;
  background: rgba(224, 186, 123, 0.22);
  color: #f3d59c;
  font-size: 10px;
  font-weight: 700;
}

.rs-flow {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  font-size: 10.5px;
  color: #e4f2ff;
}

.topo-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.topo-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  font-size: 10.5px;
  color: var(--lb-dark-soft);
}

.topo-legend span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.swatch {
  display: inline-block;
  width: 18px;
  height: 2.5px;
  border-radius: 2px;
}

.swatch.is-read {
  background: #638d78;
}
.swatch.is-green {
  background: #52d4a3;
}
.swatch.is-blue {
  background: #78b6ef;
}
.swatch.is-dashed {
  background: repeating-linear-gradient(90deg, #a5d2fa 0 5px, transparent 5px 9px);
}

.topo-replay-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 11px;
  border-radius: 6px;
  border: 1px solid rgba(224, 186, 123, 0.45);
  background: rgba(224, 186, 123, 0.11);
  color: #f0d097;
  font-size: 10.5px;
  cursor: pointer;
}

/* ==================== DEDICATED VERTICAL MOBILE TOPOLOGY (11.5) ==================== */
.topo-mob {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.topo-mob-head .lb-lead {
  font-size: 13.5px;
  margin-top: 6px;
}

.tm-node {
  padding: 12px 13px;
  border-radius: 10px;
  background: #13231d;
  border: 1px solid var(--lb-dark-rule);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tm-node.is-nexus {
  border-color: rgba(224, 186, 123, 0.48);
}
.tm-node.is-crisp {
  border-color: rgba(82, 212, 163, 0.5);
}
.tm-node.is-flow {
  border-color: rgba(120, 182, 239, 0.5);
}

.tm-node-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.tm-node-head img {
  height: 18px;
  width: auto;
  background: #f6f4ec;
  padding: 2px 5px;
  border-radius: 4px;
}

.tm-node-head strong {
  font-size: 13.5px;
  color: #ffffff;
}

.tm-node p {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--lb-dark-soft);
}

.tm-fork-svg {
  width: 100%;
  height: 78px;
  display: block;
}

.tm-steps {
  margin: 0;
  padding-left: 17px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  line-height: 1.48;
  color: #d7e5dd;
}

.tm-ev {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 6px;
  border-radius: 7px;
  background: rgba(8, 16, 13, 0.65);
  border: 1px solid rgba(169, 189, 179, 0.2);
}

.tm-ev img {
  width: 78px;
  height: 50px;
  object-fit: cover;
  border-radius: 4px;
  flex-shrink: 0;
}

.tm-ev span {
  font-size: 10px;
  line-height: 1.38;
  color: var(--lb-brass-bright);
}

.tm-non-conn {
  text-align: center;
  font-size: 10.5px;
  color: var(--lb-brass-bright);
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px dashed rgba(224, 186, 123, 0.35);
  align-self: center;
}

/* ==================== DESKTOP REDUCED-MOTION STATIC FALLBACK ==================== */
.topo-track.is-static:not(.is-mobile) .topo-canvas {
  height: auto;
  min-height: 0;
  padding: 18px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.topo-track.is-static:not(.is-mobile) .topo-node {
  position: relative;
  left: auto !important;
  top: auto !important;
  width: 100% !important;
  height: auto !important;
}
</style>
