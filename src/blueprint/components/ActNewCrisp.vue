<script setup lang="ts">
import { computed, ref } from 'vue'
import { bpAsset, NEWCRISP_STAGES } from '../data'
import { clamp, easeInOutCubic, lerp, useStickyProgress } from '../useScrollProgress'

const trackRef = ref<HTMLElement | null>(null)
const { progress, reducedMotion, isCompact, shortViewport } = useStickyProgress(trackRef, { staticFallback: 0.95 })

const isStatic = computed(() => reducedMotion.value || isCompact.value || shortViewport.value)
const manualIndex = ref<number | null>(null)
const showRecoveryDemo = ref(false)

const activeIndex = computed(() => {
  if (manualIndex.value !== null && isStatic.value) return manualIndex.value
  const n = NEWCRISP_STAGES.length
  return Math.min(n - 1, Math.floor(clamp(progress.value, 0, 0.9999) * n))
})

const current = computed(() => NEWCRISP_STAGES[activeIndex.value])

// Continuous flight coordinate across the lightweight center corridor (0..1 left->right)
const smoothFlightX = computed(() => {
  if (isStatic.value) return 0.5
  const p = progress.value
  if (p < 0.625) {
    const t = easeInOutCubic(clamp((p - 0.14) / 0.44, 0, 1))
    return lerp(0.12, 0.88, t)
  }
  const t2 = easeInOutCubic(clamp((p - 0.625) / 0.24, 0, 1))
  return lerp(0.88, 0.12, t2)
})

const topRailDraw = computed(() => {
  if (isStatic.value) return 1
  return easeInOutCubic(clamp((progress.value - 0.20) / 0.34, 0, 1))
})

const bottomRailDraw = computed(() => {
  if (isStatic.value) return 1
  return easeInOutCubic(clamp((progress.value - 0.60) / 0.24, 0, 1))
})

function selectStage(idx: number) {
  if (isStatic.value) {
    manualIndex.value = idx
    return
  }
  const el = trackRef.value
  if (!el || typeof window === 'undefined') return
  const rect = el.getBoundingClientRect()
  const top = rect.top + window.scrollY
  const scrollable = Math.max(1, rect.height - window.innerHeight)
  const targetP = (idx + 0.45) / NEWCRISP_STAGES.length
  window.scrollTo({ top: top + scrollable * targetP, behavior: 'smooth' })
}
</script>

<template>
  <section id="act-newcrisp" ref="trackRef" class="nc-track lb-bg-calm-paper" :class="{ 'is-static': isStatic, 'is-mobile': isCompact }">
    <!-- ==================== DEDICATED COMPACT MOBILE CHAT LAYOUT (11.3) ==================== -->
    <div v-if="isCompact" class="lb-shell nc-mob">
      <header class="nc-mob-head">
        <span class="lb-kicker">03 / NEWCRISP · 实时双向客服</span>
        <h2 class="lb-act-h2">一条消息，穿越两扇窗口</h2>
        <p class="lb-lead">
          嵌入式 Widget（Shadow DOM + iframe）与多租户坐席工作台共享同一会话；发送 ACK、坐席推送与已读水位各自独立。
        </p>
      </header>

      <div class="lb-win">
        <div class="lb-win-bar">
          <div class="lb-win-dots"><span /><span /><span /></div>
          <span class="lb-win-title">访客端 · 嵌入式 Widget</span>
          <span class="lb-win-provenance">seq 1 发 / seq 2 收</span>
        </div>
        <div class="nc-mob-widget-wrap">
          <img loading="lazy" decoding="async" :src="bpAsset('nc-widget-recv.webp')" alt="访客端 Widget 完整双向会话与已读状态" />
        </div>
      </div>

      <!-- Lightweight vertical transmission link (NO full-screen dashboard!) -->
      <div class="nc-mob-bridge">
        <div class="nc-mob-bridge-line" />
        <div class="nc-mob-bridge-pills lb-mono">
          <span class="is-g">↓ seq: 1「截图任务已完成，我在哪里下载 PNG?」· ACK 独立</span>
          <span class="is-t">↑ seq: 2「打开任务详情，点击下载 PNG 即可。」· 已读水位同步</span>
        </div>
      </div>

      <div class="lb-win">
        <div class="lb-win-bar">
          <div class="lb-win-dots"><span /><span /><span /></div>
          <span class="lb-win-title">坐席工作台 · 实时会话区</span>
          <span class="lb-win-provenance">已读同步</span>
        </div>
        <img loading="lazy" decoding="async" :src="bpAsset('nc-agent-mobile.webp')" alt="NewCrisp 客服工作台真实会话区域与已读标记" />
      </div>
    </div>

    <!-- ==================== DESKTOP REBALANCED DUAL-WINDOW CHOREOGRAPHY ==================== -->
    <div v-else class="nc-sticky">
      <div class="lb-shell nc-stage">
        <!-- Header & Compact 8-Beat Scrubber -->
        <header class="nc-head">
          <div>
            <span class="lb-kicker">ACT 03 / NEWCRISP · REALTIME DUAL-WINDOW JOURNEY</span>
            <h2 class="lb-act-h2">一条消息，穿越两扇窗口</h2>
          </div>

          <div class="nc-head-right">
            <div class="nc-boundary-bar">
              <span class="lb-chip is-green">Shadow DOM 样式隔离（非完整安全沙箱）</span>
              <span class="lb-chip">iframe 承载聊天应用 · 校验消息来源</span>
            </div>
            <div class="nc-beats" role="group" aria-label="NewCrisp 实时通信八阶段">
              <button
                v-for="(s, idx) in NEWCRISP_STAGES"
                :key="s.id"
                type="button"
                class="nc-beat-btn lb-mono"
                :class="{ 'is-active': idx === activeIndex, 'is-done': idx < activeIndex }"
                :aria-pressed="activeIndex === idx" @click="selectStage(idx)"
              >
                0{{ idx + 1 }}
              </button>
            </div>
          </div>
        </header>

        <!-- Single-Line Narrative Context Bar -->
        <div class="nc-story-strip">
          <span class="nc-story-badge lb-mono">{{ current.label }}</span>
          <strong class="nc-story-title">{{ current.title }}</strong>
          <span class="nc-story-caption">{{ current.caption }}</span>
        </div>

        <!-- REBALANCED ARENA: 26% Visitor | 20% Lightweight Corridor | 50% Agent Workbench -->
        <div class="nc-arena">
          <!-- LEFT (26%): VISITOR WIDGET -->
          <div class="nc-col-visitor" :class="{ 'is-focused': current.highlight === 'widget' || current.highlight === 'read' }">
            <div class="lb-win">
              <div class="lb-win-bar">
                <div class="lb-win-dots"><span /><span /><span /></div>
                <span class="lb-win-title">
                  <img loading="lazy" decoding="async" :src="bpAsset('mark-newcrisp.webp')" alt="" />
                  小淼测试站点 · Widget
                </span>
                <span class="lb-win-provenance">本轮实拍</span>
              </div>
              <div class="nc-widget-viewport">
                <img loading="lazy" decoding="async"
                  v-for="(s, idx) in NEWCRISP_STAGES"
                  :key="s.id + '-v'"
                  :src="s.visitorImg"
                  :alt="`访客端 Widget：${s.label}`"
                  class="nc-frame-img"
                  :class="{ 'is-shown': idx === activeIndex }"
                />
                <div v-if="current.readWatermark.visible" class="nc-read-loupe is-visitor lb-mono">
                  <span class="dot" />已读 · readSeq = 2
                </div>
              </div>
            </div>
            <div class="nc-win-foot">
              <strong>访客端 · 嵌入式 Widget</strong>
              <span class="lb-mono">seq: 1 上行 · 接收 seq: 2</span>
            </div>
          </div>

          <!-- CENTER (20%): LIGHTWEIGHT ARCHITECTURAL BUS (NO heavy boxed dashboard!) -->
          <div class="nc-col-corridor" :class="{ 'is-resting': current.isFinalRest }">
            <div class="nc-bus-canvas">
              <svg class="nc-rails-svg" viewBox="0 0 260 320" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
                <defs>
                  <marker id="ncArrR" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#2F7D62" />
                  </marker>
                  <marker id="ncArrL" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#1E5D49" />
                  </marker>
                  <marker id="ncArrAck" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#B58643" />
                  </marker>
                </defs>

                <!-- Top Track: Visitor -> Server -> Agent (seq: 1) -->
                <path d="M 6 96 C 68 96 86 140 130 140 C 174 140 192 96 252 96" fill="none" stroke="rgba(47,125,98,0.16)" stroke-width="2" />
                <path
                  d="M 6 96 C 68 96 86 140 130 140 C 174 140 192 96 252 96"
                  fill="none"
                  stroke="#2F7D62"
                  stroke-width="2.4"
                  stroke-dasharray="280"
                  :stroke-dashoffset="Math.round((1 - topRailDraw) * 280)"
                  marker-end="url(#ncArrR)"
                />
                <text x="10" y="80" fill="#2F7D62" font-size="10" font-family="Menlo, monospace" font-weight="700">seq: 1 →</text>

                <!-- Short Independent ACK Fork (returns to sender without assuming push order) -->
                <g v-if="current.ackBranch.visible && current.ackBranch.target === 'visitor'">
                  <path d="M 118 140 C 86 154 50 156 12 132" fill="none" stroke="#B58643" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#ncArrAck)" />
                </g>
                <g v-if="current.ackBranch.visible && current.ackBranch.target === 'agent'">
                  <path d="M 142 180 C 174 166 210 164 248 188" fill="none" stroke="#B58643" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#ncArrAck)" />
                </g>

                <!-- Bottom Track: Agent -> Server -> Visitor (seq: 2) -->
                <path d="M 254 224 C 192 224 174 180 130 180 C 86 180 68 224 8 224" fill="none" stroke="rgba(30,93,73,0.16)" stroke-width="2" />
                <path
                  d="M 254 224 C 192 224 174 180 130 180 C 86 180 68 224 8 224"
                  fill="none"
                  stroke="#1E5D49"
                  stroke-width="2.4"
                  stroke-dasharray="280"
                  :stroke-dashoffset="Math.round((1 - bottomRailDraw) * 280)"
                  marker-end="url(#ncArrL)"
                />
                <text x="196" y="242" fill="#1E5D49" font-size="10" font-family="Menlo, monospace" font-weight="700">← seq: 2</text>

                <!-- Sleek Compact Server Persistence Hub -->
                <rect x="74" y="132" width="112" height="56" rx="9" fill="#162821" stroke="#39866D" stroke-width="1.4" />
                <text x="130" y="153" text-anchor="middle" fill="#6FE0B3" font-size="9.5" font-family="Menlo, monospace" font-weight="700">WSS SERVER</text>
                <text x="130" y="168" text-anchor="middle" fill="#E3ECE7" font-size="8.5" font-family="PingFang SC, sans-serif">幂等落库 · seq 锁</text>
                <text x="130" y="180" text-anchor="middle" fill="#9BB6AA" font-size="8" font-family="Menlo, monospace">clientMessageId</text>
              </svg>

              <!-- Morphing Message Object (stops cleanly in final resting state!) -->
              <div
                v-if="current.packet.active && !current.isFinalRest"
                class="nc-flying-token"
                :class="['is-' + current.packet.kind, current.packet.direction === 'a2v' ? 'is-lower' : 'is-upper']"
                :style="{ left: `${lerp(36, 64, smoothFlightX)}%` }"
              >
                <div class="token-head lb-mono">{{ current.packet.badge }}</div>
                <div class="token-body">{{ current.packet.text }}</div>
              </div>
            </div>

            <!-- Concise Branch Indicators (only what's relevant right now) -->
            <div class="nc-branch-notes lb-mono">
              <div v-if="current.ackBranch.visible" class="bn-chip is-ack">
                <span>ACK</span>
                <span>{{ current.ackBranch.text }}</span>
              </div>
              <div v-if="current.pushBranch.visible" class="bn-chip is-push">
                <span>PUSH</span>
                <span>{{ current.pushBranch.text }}</span>
              </div>
              <div v-if="current.readWatermark.visible" class="bn-chip is-read">
                <span>READ</span>
                <span>{{ current.readWatermark.text }}</span>
              </div>
              <div v-if="!current.ackBranch.visible && !current.readWatermark.visible" class="bn-hint">
                ACK 与推送独立分叉 · seq 仅单会话递增
              </div>
            </div>

            <!-- Unobtrusive Optional Deep-Dive Demo -->
            <div class="nc-demo-wrap">
              <button type="button" class="nc-demo-btn lb-mono" :aria-expanded="showRecoveryDemo" @click="showRecoveryDemo = !showRecoveryDemo">
                <span>[工程机制演示] 丢 ACK / 断线补拉</span>
                <span>{{ showRecoveryDemo ? '−' : '+' }}</span>
              </button>
              <div v-if="showRecoveryDemo" class="nc-demo-pop">
                <strong>工程机制说明（非本轮故障录屏）：</strong>
                若 ACK 丢失，携原 <code>clientMessageId</code> 重试幂等返回原 <code>seq</code>；重连后按已知最大 <code>seq</code> 增量补拉。
              </div>
            </div>
          </div>

          <!-- RIGHT (50%): AGENT WORKBENCH — THE VISUAL STAR -->
          <div class="nc-col-agent" :class="{ 'is-focused': current.highlight === 'agent' || current.highlight === 'read' }">
            <div class="lb-win">
              <div class="lb-win-bar">
                <div class="lb-win-dots"><span /><span /><span /></div>
                <span class="lb-win-title">
                  <img loading="lazy" decoding="async" :src="bpAsset('mark-newcrisp.webp')" alt="" />
                  小淼测试工作室 · 客服工作台（坐席 B）
                </span>
                <span class="lb-win-provenance">本轮实拍 · 同会话</span>
              </div>
              <div class="nc-agent-viewport">
                <img loading="lazy" decoding="async"
                  v-for="(s, idx) in NEWCRISP_STAGES"
                  :key="s.id + '-a'"
                  :src="s.agentImg"
                  :alt="`客服工作台：${s.label}`"
                  class="nc-frame-img"
                  :class="{ 'is-shown': idx === activeIndex }"
                />
                <div v-if="current.readWatermark.visible" class="nc-read-loupe is-agent lb-mono">
                  <span class="dot" />已读回执 · counterpartReadSeq = 2
                </div>
              </div>
            </div>
            <div class="nc-win-foot">
              <strong>客服端 · 多租户工作台</strong>
              <span class="lb-mono">实时接收 seq: 1 · 回复 seq: 2 · 独立已读水位</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.nc-track {
  position: relative;
  height: 310vh;
}

.nc-track.is-static {
  height: auto;
  padding-block: 44px;
}

.nc-sticky {
  position: sticky;
  top: var(--lb-nav-h);
  height: calc(100vh - var(--lb-nav-h));
  min-height: 756px;
  max-height: 980px;
  display: flex;
  align-items: center;
  overflow: hidden;
}

.nc-track.is-static .nc-sticky {
  position: relative;
  top: 0;
  height: auto;
  min-height: 0;
  max-height: none;
  overflow: visible;
}

.nc-stage {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-block: 14px;
}

.nc-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px 24px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--lb-rule);
}

.nc-head .lb-act-h2 {
  font-size: clamp(30px, 3.2vw, 46px);
}

.nc-head-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 7px;
}

.nc-boundary-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.nc-beats {
  display: flex;
  gap: 4px;
}

.nc-beat-btn {
  width: 30px;
  height: 25px;
  border-radius: 5px;
  border: 1px solid var(--lb-rule-strong);
  background: var(--lb-paper-card);
  color: var(--lb-ink-muted);
  font-size: 10.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.18s ease;
}

.nc-beat-btn.is-done {
  border-color: rgba(47, 125, 98, 0.35);
  color: var(--lb-emerald);
}

.nc-beat-btn.is-active {
  background: var(--lb-emerald);
  border-color: var(--lb-emerald);
  color: #ffffff;
}

.nc-story-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
  padding: 9px 14px;
  border-radius: 8px;
  background: rgba(252, 251, 247, 0.92);
  border: 1px solid var(--lb-rule);
}

.nc-story-badge {
  padding: 2px 8px;
  border-radius: 4px;
  background: rgba(47, 125, 98, 0.11);
  color: #1f644c;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

.nc-story-title {
  font-size: 14px;
  color: var(--lb-ink);
}

.nc-story-caption {
  font-size: 12.5px;
  color: var(--lb-ink-soft);
}

/* REBALANCED ARENA: 26% Visitor | 20% Lightweight Corridor | 50% Agent Workbench */
.nc-arena {
  display: grid;
  grid-template-columns: minmax(256px, 0.78fr) minmax(218px, 0.58fr) minmax(480px, 1.54fr);
  gap: 14px;
  align-items: center;
}

.nc-col-visitor.is-focused .lb-win,
.nc-col-agent.is-focused .lb-win {
  border-color: rgba(47, 125, 98, 0.52);
  box-shadow:
    0 22px 48px rgba(31, 100, 76, 0.13),
    0 0 0 2px rgba(47, 125, 98, 0.14);
}

.nc-widget-viewport {
  position: relative;
  width: 100%;
  aspect-ratio: 446 / 685;
  max-height: 498px;
  background: #f5f7f2;
  overflow: hidden;
}

.nc-agent-viewport {
  position: relative;
  width: 100%;
  aspect-ratio: 1100 / 625;
  background: #f5f7f2;
  overflow: hidden;
}

.nc-frame-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
  opacity: 0;
  transition: opacity 0.25s ease;
}

.nc-frame-img.is-shown {
  opacity: 1;
}

.nc-read-loupe {
  position: absolute;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: #162821;
  color: #7ee7be;
  font-size: 10.5px;
  font-weight: 700;
  border: 1.5px solid #52d4a3;
  box-shadow: 0 10px 24px rgba(16, 30, 24, 0.26);
  z-index: 5;
}

.nc-read-loupe .dot {
  width: 6.5px;
  height: 6.5px;
  border-radius: 50%;
  background: #52d4a3;
}

.nc-read-loupe.is-visitor {
  right: 10px;
  top: 23%;
}

.nc-read-loupe.is-agent {
  right: 21%;
  top: 40%;
}

.nc-win-foot {
  margin-top: 7px;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  color: var(--lb-ink-muted);
}

.nc-win-foot strong {
  color: var(--lb-ink);
  font-size: 12.5px;
}

/* Lightweight Center Corridor — Transparent, No Box Clutter! */
.nc-col-corridor {
  display: flex;
  flex-direction: column;
  gap: 10px;
  position: relative;
  transition: opacity 0.35s ease;
}

.nc-col-corridor.is-resting .nc-bus-canvas {
  opacity: 0.48;
}

.nc-bus-canvas {
  position: relative;
  width: 100%;
  height: 300px;
  transition: opacity 0.35s ease;
}

.nc-rails-svg {
  width: 100%;
  height: 100%;
}

.nc-flying-token {
  position: absolute;
  transform: translate(-50%, -50%);
  width: min(94%, 196px);
  padding: 6px 9px;
  border-radius: 8px;
  background: #162821;
  color: #edf3ee;
  border: 1.5px solid #52d4a3;
  box-shadow: 0 12px 24px rgba(16, 30, 24, 0.26);
  pointer-events: none;
  z-index: 5;
}

.nc-flying-token.is-upper {
  top: 23%;
}

.nc-flying-token.is-lower {
  top: 77%;
}

.nc-flying-token.is-bubble {
  border-radius: 13px 13px 13px 3px;
  background: #2f7d62;
  border-color: #1f5c47;
}

.token-head {
  font-size: 9px;
  color: #82e8c0;
  margin-bottom: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.token-body {
  font-size: 11px;
  line-height: 1.32;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.nc-branch-notes {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-height: 54px;
}

.bn-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border-radius: 5px;
  font-size: 10px;
  line-height: 1.3;
}

.bn-chip > span:first-child {
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 3px;
  flex-shrink: 0;
}

.bn-chip.is-ack {
  background: rgba(181, 134, 67, 0.11);
  color: #7c5823;
}
.bn-chip.is-ack > span:first-child {
  background: #b58643;
  color: #ffffff;
}

.bn-chip.is-push {
  background: rgba(47, 125, 98, 0.1);
  color: #1f644c;
}
.bn-chip.is-push > span:first-child {
  background: #2f7d62;
  color: #ffffff;
}

.bn-chip.is-read {
  background: #162821;
  color: #82e8c0;
}
.bn-chip.is-read > span:first-child {
  background: #52d4a3;
  color: #0e1a16;
}

.bn-hint {
  text-align: center;
  font-size: 10px;
  color: var(--lb-ink-muted);
  padding: 6px 4px;
}

.nc-demo-wrap {
  position: relative;
}

.nc-demo-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 8px;
  border-radius: 5px;
  border: 1px dashed var(--lb-rule-strong);
  background: transparent;
  color: var(--lb-ink-muted);
  font-size: 10px;
  cursor: pointer;
}

.nc-demo-btn:hover {
  border-color: var(--lb-sage);
  color: var(--lb-ink);
}

.nc-demo-pop {
  position: absolute;
  left: 0;
  right: 0;
  bottom: calc(100% + 6px);
  padding: 9px 10px;
  border-radius: 8px;
  background: #fcfbf7;
  border: 1px solid rgba(181, 134, 67, 0.45);
  box-shadow: 0 14px 30px rgba(18, 36, 29, 0.14);
  font-size: 11px;
  line-height: 1.5;
  color: var(--lb-ink-soft);
  z-index: 15;
}

.nc-demo-pop strong {
  display: block;
  color: #7c5823;
  margin-bottom: 2px;
}

/* ==================== COMPACT MOBILE CHAT LAYOUT (11.3) ==================== */
.nc-mob {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.nc-mob-head .lb-lead {
  font-size: 13.5px;
  margin-top: 6px;
}

.nc-mob-widget-wrap {
  max-height: 310px;
  overflow: hidden;
  background: #f5f7f2;
}

.nc-mob-widget-wrap img {
  width: 100%;
  height: auto;
}

.nc-mob-bridge {
  display: grid;
  grid-template-columns: 18px 1fr;
  gap: 10px;
  align-items: center;
  padding: 4px 6px;
}

.nc-mob-bridge-line {
  width: 2px;
  height: 100%;
  min-height: 44px;
  margin-inline: auto;
  background: linear-gradient(180deg, #2f7d62, #1e5d49);
  border-radius: 2px;
}

.nc-mob-bridge-pills {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 10.5px;
  line-height: 1.4;
}

.nc-mob-bridge-pills .is-g {
  color: #1f644c;
  font-weight: 600;
}

.nc-mob-bridge-pills .is-t {
  color: #365047;
}
</style>
