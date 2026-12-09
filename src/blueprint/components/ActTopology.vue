<script setup lang="ts">
import { computed, ref } from 'vue'
import { bpAsset } from '../data'
import { clamp, easeInOutCubic, easeOutCubic, lerp, segment, useStickyProgress } from '../useScrollProgress'

const trackRef = ref<HTMLElement | null>(null)
const { progress, reducedMotion, isCompact } = useStickyProgress(trackRef, { staticFallback: 0.96 })

const isStatic = computed(() => reducedMotion.value || isCompact.value)
const showReplaySim = ref(false)

// Choreography timeline (0..1):
// 0.00 - 0.08 : Three full real software windows enter the same dark blueprint canvas side-by-side
// 0.06 - 0.36 : Windows smoothly translate, shrink, fade UI into subtle node backdrop -> System Topology Nodes!
//               (p = 0.21 is the iconic mid-convergence frame!)
// 0.34 - 0.60 : Branch A (Green) Nexus -> NewCrisp draws + milestones + independent Upstream Re-check loop
// 0.56 - 0.86 : Branch B (Blue) Nexus -> FlowOps draws + Event packet moves -> OPS-20261127-0002 + Reverse Dashed Receipt
// 0.84 - 1.00 : Full living topology rests cleanly with both branches, evidence insets & replay idempotency badge

const morphT = computed(() => {
  if (isStatic.value) return 1
  return easeInOutCubic(segment(progress.value, 0.06, 0.36))
})

const branchAT = computed(() => {
  if (isStatic.value) return 1
  return easeInOutCubic(segment(progress.value, 0.34, 0.58))
})

const upstreamCheckT = computed(() => {
  if (isStatic.value) return 1
  return easeOutCubic(segment(progress.value, 0.48, 0.64))
})

const branchBT = computed(() => {
  if (isStatic.value) return 1
  return easeInOutCubic(segment(progress.value, 0.56, 0.76))
})

const receiptT = computed(() => {
  if (isStatic.value) return 1
  return easeInOutCubic(segment(progress.value, 0.72, 0.90))
})

const topologyPhase = computed(() => {
  const p = progress.value
  if (isStatic.value || p >= 0.84) return { code: '04 / 04', title: '完整系统拓扑定格：双独立分支并行，NewCrisp 与 FlowOps 无串行依赖' }
  if (p >= 0.56) return { code: '03 / 04', title: '分支 B（蓝）：Nexus Outbox 稳定 eventId 投递 → FlowOps 幂等导入 → 业务回执反向回写' }
  if (p >= 0.34) return { code: '02 / 04', title: '分支 A（绿）：Nexus 发起短时一次性授权 → NewCrisp 原子消费建会话（上游复核独立校验）' }
  if (p >= 0.08) return { code: '01 / 04', title: '空间汇聚转场：三个独立软件窗口沿坐标网格收束为系统拓扑节点' }
  return { code: '01 / 04', title: '三个真实软件窗口重聚同一画布，准备揭示真实跨系统关系' }
})

// Continuous CSS percentage positioning (0..100%) on the 1280x560 stage so zero layout thrashing happens!
// Start Triptych (p = 0):
//   Nexus    : left 2%,  top 20%, width 30.5%, height 56%
//   NewCrisp : left 34.75%, top 20%, width 30.5%, height 56%
//   FlowOps  : left 67.5%, top 20%, width 30.5%, height 56%
// End Topology Nodes (p >= 0.36):
//   Nexus    : left 2%,  top 24%, width 24.5%, height 50%
//   NewCrisp : left 69%, top 5%,  width 29%,   height 41%
//   FlowOps  : left 69%, top 54%, width 29%,   height 42%

const nexusNodeStyle = computed(() => {
  if (isStatic.value) return {}
  const t = morphT.value
  return {
    left: `${lerp(2, 2, t)}%`,
    top: `${lerp(20, 24, t)}%`,
    width: `${lerp(30.5, 24.5, t)}%`,
    height: `${lerp(56, 50, t)}%`,
  }
})

const crispNodeStyle = computed(() => {
  if (isStatic.value) return {}
  const t = morphT.value
  return {
    left: `${lerp(34.75, 69, t)}%`,
    top: `${lerp(20, 4, t)}%`,
    width: `${lerp(30.5, 29, t)}%`,
    height: `${lerp(56, 42, t)}%`,
  }
})

const flowNodeStyle = computed(() => {
  if (isStatic.value) return {}
  const t = morphT.value
  return {
    left: `${lerp(67.5, 69, t)}%`,
    top: `${lerp(20, 54, t)}%`,
    width: `${lerp(30.5, 29, t)}%`,
    height: `${lerp(56, 42, t)}%`,
  }
})

// Fade software UI from crisp screenshot (1.0) into subtle blueprint backdrop (0.20) as node settles
const uiBackdropOpacity = computed(() => {
  if (isStatic.value) return 0.22
  return lerp(1, 0.22, morphT.value)
})

const nodeMetaOpacity = computed(() => {
  if (isStatic.value) return 1
  return easeOutCubic(segment(progress.value, 0.22, 0.38))
})

// Moving packet positions along SVG paths (viewBox 1280 x 560)
// Branch A path: (340, 224) -> (880, 140)
const authPacketPos = computed(() => {
  const t = clamp(branchAT.value, 0, 1)
  return {
    x: lerp(346, 864, t),
    y: lerp(224, 140, t) - Math.sin(t * Math.PI) * 26,
  }
})

// Branch B forward path: (340, 322) -> (880, 396)
const ticketPacketPos = computed(() => {
  const t = clamp(branchBT.value, 0, 1)
  return {
    x: lerp(346, 864, t),
    y: lerp(322, 396, t) - Math.sin(t * Math.PI) * 14,
  }
})

// Branch B reverse receipt path: (880, 466) -> (340, 376)
const receiptPacketPos = computed(() => {
  const t = clamp(receiptT.value, 0, 1)
  return {
    x: lerp(864, 346, t),
    y: lerp(466, 376, t) + Math.sin(t * Math.PI) * 26,
  }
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
  <section id="act-topology" ref="trackRef" class="topo-track lb-dark-grid" :class="{ 'is-static': isStatic }">
    <div class="topo-sticky">
      <div class="lb-shell topo-stage">
        <!-- Header + Phase Selector -->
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
              <button type="button" :class="{ active: progress >= 0.14 && progress < 0.34 }" @click="jumpToPhase(0.21)">汇聚形变</button>
              <button type="button" :class="{ active: progress >= 0.34 && progress < 0.56 }" @click="jumpToPhase(0.49)">A 客服授权</button>
              <button type="button" :class="{ active: progress >= 0.56 && progress < 0.84 }" @click="jumpToPhase(0.76)">B 工单回执</button>
              <button type="button" :class="{ active: progress >= 0.84 }" @click="jumpToPhase(0.95)">完整拓扑</button>
            </div>
          </div>
        </header>

        <!-- ==================== MAIN MORPHING TOPOLOGY CANVAS ==================== -->
        <div class="topo-canvas">
          <!-- Architectural SVG Bus Layer (viewBox 1280 x 560) -->
          <svg
            v-if="!isStatic"
            class="topo-svg"
            viewBox="0 0 1280 560"
            preserveAspectRatio="none"
            aria-label="Nexus 分别连接 NewCrisp 与 FlowOps 的两条真实业务分支拓扑"
          >
            <defs>
              <marker id="arrowGreen" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#4FD1A0" />
              </marker>
              <marker id="arrowBlue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#75B4EF" />
              </marker>
              <marker id="arrowBlueBack" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#9BCBF7" />
              </marker>
            </defs>

            <!-- Subtle Blueprint Reference Crosshairs -->
            <line x1="610" y1="24" x2="610" y2="536" stroke="rgba(166,186,176,0.10)" stroke-width="1" stroke-dasharray="4 6" />
            <line x1="340" y1="280" x2="880" y2="280" stroke="rgba(166,186,176,0.10)" stroke-width="1" stroke-dasharray="4 6" />

            <!-- ===== BRANCH A (EMERALD): Nexus -> NewCrisp Identity & Support ===== -->
            <g :opacity="branchAT > 0.01 ? 1 : 0">
              <path
                d="M 340 224 C 495 162 675 140 878 140"
                fill="none"
                stroke="rgba(79, 209, 160, 0.22)"
                stroke-width="2.5"
              />
              <path
                d="M 340 224 C 495 162 675 140 878 140"
                fill="none"
                stroke="#4FD1A0"
                stroke-width="3"
                stroke-dasharray="580"
                :stroke-dashoffset="Math.round((1 - branchAT) * 580)"
                marker-end="url(#arrowGreen)"
              />
              <!-- Branch A Milestone Nodes -->
              <g :opacity="branchAT > 0.25 ? 1 : 0">
                <circle cx="465" cy="182" r="5" fill="#0E1A16" stroke="#4FD1A0" stroke-width="2" />
                <text x="458" y="156" text-anchor="middle" fill="#8AEAC4" font-size="10.5" font-family="Menlo, monospace">POST /api/support/chat/launch</text>
              </g>
              <g :opacity="branchAT > 0.55 ? 1 : 0">
                <circle cx="622" cy="153" r="5" fill="#0E1A16" stroke="#4FD1A0" stroke-width="2" />
                <text x="622" y="135" text-anchor="middle" fill="#EBF4EE" font-size="11.5" font-family="PingFang SC, sans-serif" font-weight="600">短时一次性授权（原值不上屏）</text>
                <text x="622" y="176" text-anchor="middle" fill="#9BB5A8" font-size="10.5" font-family="PingFang SC, sans-serif">校验来源与租户绑定 · 原子消费</text>
              </g>
              <g :opacity="branchAT > 0.82 ? 1 : 0">
                <circle cx="786" cy="141" r="5" fill="#0E1A16" stroke="#4FD1A0" stroke-width="2" />
                <text x="786" y="123" text-anchor="middle" fill="#8AEAC4" font-size="11" font-family="PingFang SC, sans-serif">建立本地客服会话</text>
              </g>

              <!-- Moving Auth Token along Branch A -->
              <g v-if="branchAT > 0.04 && branchAT < 0.96">
                <circle :cx="authPacketPos.x" :cy="authPacketPos.y" r="7" fill="#4FD1A0" opacity="0.28" />
                <circle :cx="authPacketPos.x" :cy="authPacketPos.y" r="4" fill="#A6F7D7" />
              </g>

              <!-- SEPARATE AUXILIARY CHECK: Upstream Session Re-validation (NOT synchronous tail of first exchange!) -->
              <g :opacity="upstreamCheckT">
                <path
                  d="M 880 68 C 720 26 510 58 344 188"
                  fill="none"
                  stroke="#4FD1A0"
                  stroke-width="1.5"
                  stroke-dasharray="5 5"
                  opacity="0.72"
                  marker-end="url(#arrowGreen)"
                />
                <rect x="488" y="34" width="256" height="28" rx="6" fill="#13251F" stroke="rgba(79,209,160,0.45)" stroke-width="1" />
                <text x="616" y="52" text-anchor="middle" fill="#7CE4BC" font-size="10.5" font-family="PingFang SC, sans-serif">
                  上游会话复核（独立检查关系 · 非首次兑换同步末端）
                </text>
              </g>
            </g>

            <!-- ===== EXPLICIT NON-CONNECTION DIVIDER: NewCrisp X FlowOps ===== -->
            <g :opacity="morphT > 0.85 ? 1 : 0">
              <line x1="930" y1="280" x2="1210" y2="280" stroke="rgba(223,184,119,0.28)" stroke-width="1" stroke-dasharray="3 4" />
              <rect x="944" y="267" width="252" height="24" rx="12" fill="#172620" stroke="rgba(223,184,119,0.42)" stroke-width="1" />
              <text x="1070" y="283" text-anchor="middle" fill="#EBD09E" font-size="10.5" font-family="PingFang SC, sans-serif">
                NewCrisp ✕ FlowOps 无直接数据流
              </text>
            </g>

            <!-- ===== BRANCH B (COBALT): Nexus -> FlowOps Reliable Ticket Delivery ===== -->
            <g :opacity="branchBT > 0.01 ? 1 : 0">
              <!-- Forward Solid Cobalt Path -->
              <path
                d="M 340 326 C 495 362 675 394 878 394"
                fill="none"
                stroke="rgba(117, 180, 239, 0.22)"
                stroke-width="2.5"
              />
              <path
                d="M 340 326 C 495 362 675 394 878 394"
                fill="none"
                stroke="#75B4EF"
                stroke-width="3"
                stroke-dasharray="580"
                :stroke-dashoffset="Math.round((1 - branchBT) * 580)"
                marker-end="url(#arrowBlue)"
              />

              <!-- Branch B Forward Milestones -->
              <g :opacity="branchBT > 0.22 ? 1 : 0">
                <circle cx="462" cy="351" r="5" fill="#0E1A16" stroke="#75B4EF" stroke-width="2" />
                <text x="462" y="334" text-anchor="middle" fill="#A5D2FA" font-size="11" font-family="PingFang SC, sans-serif" font-weight="600">业务记录 + Outbox 同事务 (201)</text>
              </g>
              <g :opacity="branchBT > 0.52 ? 1 : 0">
                <circle cx="624" cy="378" r="5" fill="#0E1A16" stroke="#75B4EF" stroke-width="2" />
                <text x="624" y="360" text-anchor="middle" fill="#EBF4EE" font-size="11" font-family="Menlo, monospace">Worker 认领 · 稳定 eventId</text>
                <text x="624" y="399" text-anchor="middle" fill="#9BB5A8" font-size="10" font-family="Menlo, monospace">POST /integration/v1/tickets</text>
              </g>
              <g :opacity="branchBT > 0.82 ? 1 : 0">
                <circle cx="788" cy="393" r="5" fill="#0E1A16" stroke="#75B4EF" stroke-width="2" />
                <text x="788" y="376" text-anchor="middle" fill="#A5D2FA" font-size="11" font-family="PingFang SC, sans-serif">幂等导入 (201/200)</text>
              </g>

              <!-- Moving Stable Event Object along Forward Cobalt Path -->
              <g v-if="branchBT > 0.04 && branchBT < 0.96">
                <rect :x="ticketPacketPos.x - 58" :y="ticketPacketPos.y - 16" width="116" height="24" rx="6" fill="#17314A" stroke="#75B4EF" stroke-width="1.4" />
                <text :x="ticketPacketPos.x" :y="ticketPacketPos.y" text-anchor="middle" fill="#E8F4FF" font-size="9.5" font-family="Menlo, monospace" font-weight="700">evt-f1a5f4b7</text>
              </g>
            </g>

            <!-- ===== BRANCH B REVERSE RECEIPT (DASHED COBALT): FlowOps ---> Nexus ===== -->
            <g :opacity="receiptT > 0.01 ? 1 : 0">
              <path
                d="M 880 468 C 685 508 495 478 342 384"
                fill="none"
                stroke="#9BCBF7"
                stroke-width="2.4"
                stroke-dasharray="8 6"
                marker-end="url(#arrowBlueBack)"
              />
              <g :opacity="receiptT > 0.35 ? 1 : 0">
                <rect x="434" y="476" width="362" height="32" rx="7" fill="#12263A" stroke="rgba(155,203,247,0.55)" stroke-width="1.2" />
                <text x="615" y="496" text-anchor="middle" fill="#B5DBFF" font-size="11" font-family="PingFang SC, sans-serif" font-weight="600">
                  ⇠ 反向业务回执：flowOpsTicketId + OPS-20261127-0002
                </text>
              </g>
              <g v-if="receiptT > 0.05 && receiptT < 0.95">
                <circle :cx="receiptPacketPos.x" :cy="receiptPacketPos.y" r="6.5" fill="#9BCBF7" opacity="0.3" />
                <circle :cx="receiptPacketPos.x" :cy="receiptPacketPos.y" r="3.8" fill="#D5ECFF" />
              </g>
            </g>
          </svg>

          <!-- ==================== MORPHING PRODUCT WINDOW -> SYSTEM NODE 1: NEXUS ==================== -->
          <article class="topo-node is-nexus" :style="nexusNodeStyle">
            <div class="topo-node-bg" :style="{ opacity: uiBackdropOpacity }">
              <img :src="bpAsset('nx-app.png')" alt="Nexus Web 控制台" />
            </div>
            <div class="topo-node-chrome">
              <div class="topo-node-head">
                <img :src="bpAsset('mark-nexus.png')" alt="Nexus" />
                <div>
                  <strong>Nexus</strong>
                  <span class="lb-mono">IDENTITY &amp; OUTBOX ORIGIN</span>
                </div>
                <span v-if="receiptT > 0.85" class="topo-status-pill is-blue lb-mono">DELIVERED</span>
              </div>

              <div class="topo-node-body" :style="{ opacity: nodeMetaOpacity }">
                <p>独立发起两条跨系统协作：上方发起一次性客服授权，下方通过同事务 Outbox 可靠投递工单并核验回执与租约令牌。</p>
                <div class="topo-evidence-mini" v-if="branchBT > 0.3">
                  <img :src="bpAsset('ecs-nx-deliver.png')" alt="2026-11-27 ECS Nexus 工单投递记录" />
                  <span class="lb-mono">ECS 历史验收 · 提交 201 · 投递 DELIVERED</span>
                </div>
              </div>
            </div>
            <!-- Right Output Ports -->
            <span v-if="!isStatic" class="topo-port is-green" style="right: -6px; top: 32%" :style="{ opacity: morphT }" />
            <span v-if="!isStatic" class="topo-port is-blue" style="right: -6px; top: 66%" :style="{ opacity: morphT }" />
          </article>

          <!-- ==================== MORPHING PRODUCT WINDOW -> SYSTEM NODE 2: NEWCRISP ==================== -->
          <article class="topo-node is-crisp" :style="crispNodeStyle">
            <div class="topo-node-bg" :style="{ opacity: uiBackdropOpacity }">
              <img :src="bpAsset('nc-hero.png')" alt="NewCrisp 实时客服工作台" />
            </div>
            <div class="topo-node-chrome">
              <div class="topo-node-head">
                <img :src="bpAsset('mark-newcrisp.png')" alt="NewCrisp" />
                <div>
                  <strong>NewCrisp</strong>
                  <span class="lb-mono">BRANCH A · 客服身份接入</span>
                </div>
                <span v-if="branchAT > 0.8" class="topo-status-pill is-green lb-mono">SESSION OK</span>
              </div>

              <div class="topo-node-body" :style="{ opacity: nodeMetaOpacity }">
                <div class="topo-evidence-row">
                  <img :src="bpAsset('ecs-nc-recv.png')" alt="2026-11-27 ECS 客户实时收到坐席回复" />
                  <div>
                    <strong class="ev-title">已登录客户会话建立</strong>
                    <span class="ev-sub">原子消费一次性授权 → 3 条消息 ACK &amp; 刷新回读；上游失效校验独立复核。</span>
                    <span class="ev-tag lb-mono">2026-11-27 ECS 历史实拍</span>
                  </div>
                </div>
              </div>
            </div>
            <span v-if="!isStatic" class="topo-port is-green" style="left: -6px; top: 50%" :style="{ opacity: morphT }" />
          </article>

          <!-- ==================== MORPHING PRODUCT WINDOW -> SYSTEM NODE 3: FLOWOPS ==================== -->
          <article class="topo-node is-flow" :style="flowNodeStyle">
            <div class="topo-node-bg" :style="{ opacity: uiBackdropOpacity }">
              <img :src="bpAsset('fo-hero.png')" alt="FlowOps 多租户工单中心" />
            </div>
            <div class="topo-node-chrome">
              <div class="topo-node-head">
                <img :src="bpAsset('mark-flowops.png')" alt="FlowOps" />
                <div>
                  <strong>FlowOps</strong>
                  <span class="lb-mono">BRANCH B · 工单可靠交付</span>
                </div>
                <span v-if="branchBT > 0.85" class="topo-status-pill is-blue lb-mono">OPS-20261127-0002</span>
              </div>

              <div class="topo-node-body" :style="{ opacity: nodeMetaOpacity }">
                <div class="topo-evidence-row">
                  <img :src="bpAsset('ecs-fo-queue.png')" alt="2026-11-27 ECS FlowOps 部门待领取队列同号工单" />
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

          <!-- Compact / Mobile Static Branch Summary (only shown when isStatic) -->
          <div v-if="isStatic" class="topo-static-branches">
            <div class="topo-static-branch is-green">
              <span class="lb-mono b-tag">分支 A · 绿色实线 · Nexus → NewCrisp</span>
              <p>Nexus 发起 <code>POST /api/support/chat/launch</code> 申请短时一次性授权 → NewCrisp 校验来源与租户绑定并原子消费 → 建立本地客服会话。<strong>上游会话复核</strong>作为独立检查关系，不挂在首次授权兑换的固定同步末尾。</p>
            </div>
            <div class="topo-static-branch is-blue">
              <span class="lb-mono b-tag">分支 B · 蓝色实线 + 反向虚线回执 · Nexus ⇄ FlowOps</span>
              <p>Nexus 同事务写入业务记录与 Outbox → Worker 认领并携稳定 <code>eventId</code> 投递至 FlowOps 幂等导入（初次 201 / 重放 200）→ <strong>反向蓝色虚线返回业务回执</strong>，Nexus 校验回执与认领令牌后更新 <code>DELIVERED</code>。工单进入部门待领取队列，坐席领取（ACCEPTED）不属于回执前置条件。</p>
            </div>
          </div>
        </div>

        <!-- Architectural Legend & Replay Idempotency Demo Strip -->
        <footer class="topo-foot">
          <div class="topo-legend lb-mono">
            <span><i class="swatch is-read" />阅读主线（仅进度 · 无调用方向）</span>
            <span><i class="swatch is-green" />分支 A：身份与客服授权</span>
            <span><i class="swatch is-blue" />分支 B：Outbox 工单投递</span>
            <span><i class="swatch is-dashed" />业务回执反向回写</span>
          </div>

          <div class="topo-replay-wrap">
            <button type="button" class="topo-replay-btn lb-mono" @click="showReplaySim = !showReplaySim">
              <span>[机制演示] 相同 eventId 重投幂等复用</span>
              <span>{{ showReplaySim ? '收起' : '查看' }}</span>
            </button>
            <div v-if="showReplaySim" class="topo-replay-popover">
              <strong>工程机制说明（模拟示意，未重跑故障注入）：</strong>
              若业务回执在网络中丢失，Outbox Worker 在租约超时后携同一 <code>eventId</code> 重投，FlowOps 命中幂等记录返回 <code>HTTP 200</code> 并直接复用原工单 <code>OPS-20261127-0002</code>，避免重复建单。
            </div>
          </div>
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
  padding-block: 56px;
}

.topo-sticky {
  position: sticky;
  top: var(--lb-nav-h);
  height: calc(100vh - var(--lb-nav-h));
  min-height: 760px;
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
  gap: 14px;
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
  gap: 8px;
}

.topo-phase-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 11px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--lb-dark-rule);
  font-size: 11.5px;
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
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.topo-jump-row button.active {
  background: rgba(79, 209, 160, 0.16);
  border-color: var(--lb-emerald-bright);
  color: #ffffff;
}

/* Main Morphing Canvas */
.topo-canvas {
  position: relative;
  width: 100%;
  height: min(560px, 61vh);
  min-height: 455px;
  border-radius: 14px;
  background: radial-gradient(circle at 22% 50%, rgba(79, 209, 160, 0.06), transparent 55%),
              radial-gradient(circle at 82% 76%, rgba(117, 180, 239, 0.07), transparent 50%),
              rgba(10, 20, 17, 0.72);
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

/* Morphing Product Window -> Architectural System Node */
.topo-node {
  position: absolute;
  border-radius: 12px;
  background: #14241e;
  border: 1.5px solid rgba(166, 186, 176, 0.28);
  box-shadow: 0 22px 48px rgba(0, 0, 0, 0.44);
  overflow: visible;
  z-index: 5;
  will-change: left, top, width, height;
}

.topo-node.is-nexus {
  border-color: rgba(223, 184, 119, 0.45);
}

.topo-node.is-crisp {
  border-color: rgba(79, 209, 160, 0.48);
}

.topo-node.is-flow {
  border-color: rgba(117, 180, 239, 0.48);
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
  background: linear-gradient(180deg, rgba(14, 26, 22, 0.88) 0%, rgba(14, 26, 22, 0.35) 45%, rgba(14, 26, 22, 0.90) 100%);
}

.topo-node-head {
  display: flex;
  align-items: center;
  gap: 9px;
}

.topo-node-head img {
  height: 22px;
  width: auto;
  max-width: 78px;
  object-fit: contain;
  border-radius: 5px;
  background: rgba(246, 244, 236, 0.96);
  padding: 3px 6px;
  flex-shrink: 0;
}

.topo-node-head strong {
  display: block;
  font-size: 15px;
  line-height: 1.15;
  color: #ffffff;
}

.topo-node-head span {
  display: block;
  font-size: 9.5px;
  letter-spacing: 0.08em;
  color: var(--lb-dark-soft);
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
  background: rgba(79, 209, 160, 0.22);
  color: #84ecc4;
  border: 1px solid rgba(79, 209, 160, 0.4);
}

.topo-status-pill.is-blue {
  background: rgba(117, 180, 239, 0.22);
  color: #aad4fb;
  border: 1px solid rgba(117, 180, 239, 0.45);
}

.topo-node-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.topo-node-body p {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.5;
  color: #d6e4dc;
}

.topo-evidence-mini {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px;
  border-radius: 7px;
  background: rgba(9, 18, 15, 0.82);
  border: 1px solid rgba(117, 180, 239, 0.28);
}

.topo-evidence-mini img {
  width: 68px;
  height: 44px;
  object-fit: cover;
  border-radius: 4px;
  flex-shrink: 0;
}

.topo-evidence-mini span {
  font-size: 10px;
  color: #a8d2f8;
  line-height: 1.35;
}

.topo-evidence-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px;
  border-radius: 8px;
  background: rgba(9, 18, 15, 0.84);
  border: 1px solid rgba(166, 186, 176, 0.22);
}

.topo-evidence-row img {
  width: 102px;
  height: 66px;
  object-fit: cover;
  border-radius: 5px;
  flex-shrink: 0;
}

.ev-title {
  display: block;
  font-size: 12px;
  color: #f3f8f4;
  margin-bottom: 2px;
}

.ev-sub {
  display: block;
  font-size: 10.5px;
  line-height: 1.4;
  color: var(--lb-dark-soft);
}

.ev-tag {
  display: inline-block;
  margin-top: 4px;
  font-size: 9.5px;
  color: var(--lb-brass-bright);
}

/* Connection Ports */
.topo-port {
  position: absolute;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #0e1a16;
  border: 2.5px solid #4fd1a0;
  z-index: 8;
}

.topo-port.is-blue {
  border-color: #75b4ef;
}

.topo-port.is-blue-soft {
  border-color: #9bcbf7;
  border-style: dashed;
}

/* Footer Legend & Replay Mechanism */
.topo-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  position: relative;
}

.topo-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  font-size: 11px;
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
  background: #4fd1a0;
}
.swatch.is-blue {
  background: #75b4ef;
}
.swatch.is-dashed {
  background: repeating-linear-gradient(90deg, #9bcbf7 0 5px, transparent 5px 9px);
}

.topo-replay-wrap {
  position: relative;
}

.topo-replay-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 5px 11px;
  border-radius: 6px;
  border: 1px solid rgba(223, 184, 119, 0.42);
  background: rgba(223, 184, 119, 0.1);
  color: #ebd09e;
  font-size: 11px;
  cursor: pointer;
}

.topo-replay-popover {
  position: absolute;
  right: 0;
  bottom: calc(100% + 10px);
  width: min(440px, 86vw);
  padding: 12px 14px;
  border-radius: 9px;
  background: #13251f;
  border: 1px solid rgba(223, 184, 119, 0.5);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.55);
  font-size: 12px;
  line-height: 1.55;
  color: #dfebe4;
  z-index: 20;
}

/* ==================== COMPACT / REDUCED-MOTION STATIC LAYOUT ==================== */
.topo-track.is-static .topo-canvas {
  height: auto;
  min-height: 0;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.topo-track.is-static .topo-node {
  position: relative;
  left: auto !important;
  top: auto !important;
  width: 100% !important;
  height: auto !important;
}

.topo-track.is-static .topo-controls {
  align-items: flex-start;
}

.topo-static-branches {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.topo-static-branch {
  padding: 12px 14px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
  border-left: 3px solid #4fd1a0;
  font-size: 13px;
  color: #dce9e1;
}

.topo-static-branch.is-blue {
  border-left-color: #75b4ef;
}

.topo-static-branch .b-tag {
  display: block;
  font-size: 11px;
  font-weight: 700;
  margin-bottom: 4px;
  color: #9be8c9;
}

.topo-static-branch.is-blue .b-tag {
  color: #9bcbf7;
}

.topo-static-branch p {
  margin: 0;
  line-height: 1.55;
}
</style>
