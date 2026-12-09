<script setup lang="ts">
import { computed, ref } from 'vue'
import { bpAsset, NEWCRISP_STAGES } from '../data'
import { clamp, easeInOutCubic, lerp, useStickyProgress } from '../useScrollProgress'

const trackRef = ref<HTMLElement | null>(null)
const { progress, reducedMotion, isCompact } = useStickyProgress(trackRef, { staticFallback: 0.94 })

const isStatic = computed(() => reducedMotion.value || isCompact.value)
const manualIndex = ref<number | null>(null)
const showRecoveryDemo = ref(false)

const activeIndex = computed(() => {
  if (manualIndex.value !== null && isStatic.value) return manualIndex.value
  const n = NEWCRISP_STAGES.length
  return Math.min(n - 1, Math.floor(clamp(progress.value, 0, 0.9999) * n))
})

const current = computed(() => NEWCRISP_STAGES[activeIndex.value])

// Continuous flight coordinate inside the center corridor (0..1 left->right)
const smoothFlightX = computed(() => {
  if (isStatic.value) return current.value.packet.progressPos
  const p = progress.value
  // Visitor -> Agent (seq 1): stages 2..5 (p: 0.14 -> 0.62)
  if (p < 0.625) {
    const t = easeInOutCubic(clamp((p - 0.14) / 0.44, 0, 1))
    return lerp(0.06, 0.94, t)
  }
  // Agent -> Visitor (seq 2): stages 6..7 (p: 0.625 -> 0.88)
  const t2 = easeInOutCubic(clamp((p - 0.625) / 0.24, 0, 1))
  return lerp(0.94, 0.06, t2)
})

const topRailDraw = computed(() => {
  if (isStatic.value) return 1
  return easeInOutCubic(clamp((progress.value - 0.22) / 0.34, 0, 1))
})

const bottomRailDraw = computed(() => {
  if (isStatic.value) return 1
  return easeInOutCubic(clamp((progress.value - 0.62) / 0.24, 0, 1))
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
  <section id="act-newcrisp" ref="trackRef" class="nc-track lb-paper-grid" :class="{ 'is-static': isStatic }">
    <div class="nc-sticky">
      <div class="lb-shell nc-stage">
        <!-- Header & 8-Beat Choreographed Scrubber -->
        <header class="nc-head">
          <div class="nc-head-left">
            <span class="lb-kicker">ACT 03 / NEWCRISP · REALTIME DUAL-WINDOW JOURNEY</span>
            <h2 class="lb-act-h2">一条消息，穿越两扇窗口</h2>
          </div>

          <div class="nc-head-right">
            <div class="nc-boundary-bar">
              <span class="lb-chip is-green">Shadow DOM 样式隔离（非完整安全沙箱）</span>
              <span class="lb-chip">iframe 承载聊天应用 · Origin / CSP 边界</span>
            </div>
            <div class="nc-beats" role="tablist" aria-label="NewCrisp 实时通信八阶段">
              <button
                v-for="(s, idx) in NEWCRISP_STAGES"
                :key="s.id"
                type="button"
                class="nc-beat-btn lb-mono"
                :class="{ 'is-active': idx === activeIndex, 'is-done': idx < activeIndex }"
                @click="selectStage(idx)"
              >
                0{{ idx + 1 }}
              </button>
            </div>
          </div>
        </header>

        <!-- Active Narrative Callout Bar -->
        <div class="nc-story-strip">
          <span class="nc-story-badge lb-mono">{{ current.label }}</span>
          <strong class="nc-story-title">{{ current.title }}</strong>
          <span class="nc-story-caption">{{ current.caption }}</span>
        </div>

        <!-- DUAL-WINDOW + LIVE WEBSOCKET CORRIDOR -->
        <div class="nc-arena">
          <!-- LEFT: VISITOR WIDGET WINDOW -->
          <div class="nc-col-visitor" :class="{ 'is-focused': current.highlight === 'widget' || current.highlight === 'read' }">
            <div class="lb-win nc-widget-win">
              <div class="lb-win-bar">
                <div class="lb-win-dots"><span /><span /><span /></div>
                <span class="lb-win-title">
                  <img :src="bpAsset('mark-newcrisp.png')" alt="" />
                  小淼测试站点 · Widget
                </span>
                <span class="lb-win-provenance">本轮实拍</span>
              </div>
              <div class="nc-widget-viewport">
                <img
                  v-for="(s, idx) in NEWCRISP_STAGES"
                  :key="s.id + '-v'"
                  :src="s.visitorImg"
                  :alt="`访客端 Widget：${s.label}`"
                  class="nc-frame-img"
                  :class="{ 'is-shown': idx === activeIndex }"
                />

                <!-- Magnified Read Watermark Callout on Beat 8 -->
                <div v-if="current.readWatermark.visible" class="nc-read-loupe is-visitor lb-mono">
                  <span class="dot" />
                  已读 · readSeq = 2
                </div>
              </div>
            </div>
            <div class="nc-win-foot">
              <strong>访客端 · 嵌入式 Widget</strong>
              <span class="lb-mono">seq: 1 上行 · 接收 seq: 2</span>
            </div>
          </div>

          <!-- CENTER: LIVE TRANSMISSION CORRIDOR -->
          <div class="nc-col-corridor" :class="{ 'is-focused': current.highlight === 'bus' }">
            <div class="nc-corridor-card">
              <div class="nc-corridor-head lb-mono">
                <span>WEBSOCKET BUS</span>
                <span class="nc-seq-pill">会话内单调 seq</span>
              </div>

              <!-- SVG Bi-Directional Rails + Persistence Hub -->
              <div class="nc-rails-wrap">
                <svg class="nc-rails-svg" viewBox="0 0 320 260" preserveAspectRatio="xMidYMid meet">
                  <defs>
                    <marker id="ncArrowR" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#2F7D62" />
                    </marker>
                    <marker id="ncArrowL" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#1E5D49" />
                    </marker>
                  </defs>

                  <!-- Top Track: Visitor -> Server -> Agent (seq: 1) -->
                  <path d="M 14 72 C 95 72 110 112 160 112 C 210 112 225 72 304 72" fill="none" stroke="rgba(47,125,98,0.18)" stroke-width="2" />
                  <path
                    d="M 14 72 C 95 72 110 112 160 112 C 210 112 225 72 304 72"
                    fill="none"
                    stroke="#2F7D62"
                    stroke-width="2.5"
                    stroke-dasharray="320"
                    :stroke-dashoffset="Math.round((1 - topRailDraw) * 320)"
                    marker-end="url(#ncArrowR)"
                  />
                  <text x="18" y="56" fill="#2F7D62" font-size="10" font-family="Menlo, monospace" font-weight="700">seq: 1  访客 → 坐席</text>

                  <!-- Bottom Track: Agent -> Server -> Visitor (seq: 2) -->
                  <path d="M 304 196 C 225 196 210 156 160 156 C 110 156 95 196 16 196" fill="none" stroke="rgba(30,93,73,0.16)" stroke-width="2" />
                  <path
                    d="M 304 196 C 225 196 210 156 160 156 C 110 156 95 196 16 196"
                    fill="none"
                    stroke="#1E5D49"
                    stroke-width="2.5"
                    stroke-dasharray="320"
                    :stroke-dashoffset="Math.round((1 - bottomRailDraw) * 320)"
                    marker-end="url(#ncArrowL)"
                  />
                  <text x="182" y="216" fill="#1E5D49" font-size="10" font-family="Menlo, monospace" font-weight="700">seq: 2  坐席 → 访客</text>

                  <!-- Central Server Persistence & Seq Lock Node -->
                  <rect x="96" y="100" width="128" height="68" rx="10" fill="#162821" stroke="#39866D" stroke-width="1.5" />
                  <text x="160" y="122" text-anchor="middle" fill="#6FE0B3" font-size="10" font-family="Menlo, monospace" font-weight="700">SERVER PERSIST</text>
                  <text x="160" y="139" text-anchor="middle" fill="#E3ECE7" font-size="9" font-family="PingFang SC, sans-serif">clientMessageId 去重</text>
                  <text x="160" y="155" text-anchor="middle" fill="#A6C0B4" font-size="8.5" font-family="Menlo, monospace">会话锁分配 seq</text>
                </svg>

                <!-- Floating Morphing Message/Event Object -->
                <div
                  v-if="current.packet.active"
                  class="nc-flying-token"
                  :class="['is-' + current.packet.kind, current.packet.direction === 'a2v' ? 'is-lower' : 'is-upper']"
                  :style="{ left: `${lerp(33, 67, smoothFlightX)}%` }"
                >
                  <div class="token-head lb-mono">
                    <span>{{ current.packet.badge }}</span>
                    <span v-if="current.packet.clientMsgAlias" class="alias">{{ current.packet.clientMsgAlias }}</span>
                  </div>
                  <div class="token-body">{{ current.packet.text }}</div>
                </div>
              </div>

              <!-- Independent ACK & Read Watermark Semantic Panel -->
              <div class="nc-semantics">
                <div class="nc-sem-row" :class="{ 'is-lit': current.ackBadge.visible }">
                  <span class="sem-tag lb-mono">ACK</span>
                  <span class="sem-txt">
                    {{ current.ackBadge.visible ? current.ackBadge.text : '发送 ACK：确认服务端落库与 seq，不假定与坐席推送固定顺序' }}
                  </span>
                </div>
                <div class="nc-sem-row is-read" :class="{ 'is-lit': current.readWatermark.visible }">
                  <span class="sem-tag lb-mono">READ</span>
                  <span class="sem-txt">
                    {{ current.readWatermark.visible ? current.readWatermark.text : '已读水位：readSeq / counterpartReadSeq 独立推进' }}
                  </span>
                </div>
              </div>

              <!-- Optional Clearly-Labeled Engineering Mechanism Demo -->
              <div class="nc-demo-toggle">
                <button type="button" class="nc-demo-btn lb-mono" @click="showRecoveryDemo = !showRecoveryDemo">
                  <span>[工程机制演示] 丢 ACK / 断线补拉原理</span>
                  <span>{{ showRecoveryDemo ? '收起 −' : '展开 +' }}</span>
                </button>
                <div v-if="showRecoveryDemo" class="nc-demo-box">
                  <strong>注：此栏为工程机制说明（非本轮故障录屏）</strong>
                  <p>
                    若发送成功但 ACK 在网络中丢失，客户端携相同 <code>clientMessageId</code> 重试时服务端幂等返回原 <code>seq</code>；网络重连后按客户端已知最大 <code>seq</code> 增量补拉缺失消息。
                  </p>
                </div>
              </div>
            </div>
          </div>

          <!-- RIGHT: AGENT WORKBENCH WINDOW -->
          <div class="nc-col-agent" :class="{ 'is-focused': current.highlight === 'agent' || current.highlight === 'read' }">
            <div class="lb-win nc-agent-win">
              <div class="lb-win-bar">
                <div class="lb-win-dots"><span /><span /><span /></div>
                <span class="lb-win-title">
                  <img :src="bpAsset('mark-newcrisp.png')" alt="" />
                  小淼测试工作室 · 客服工作台（坐席 B）
                </span>
                <span class="lb-win-provenance">本轮实拍 · 同会话</span>
              </div>
              <div class="nc-agent-viewport">
                <img
                  v-for="(s, idx) in NEWCRISP_STAGES"
                  :key="s.id + '-a'"
                  :src="s.agentImg"
                  :alt="`客服工作台：${s.label}`"
                  class="nc-frame-img"
                  :class="{ 'is-shown': idx === activeIndex }"
                />

                <!-- Magnified Read Watermark Callout on Beat 8 -->
                <div v-if="current.readWatermark.visible" class="nc-read-loupe is-agent lb-mono">
                  <span class="dot" />
                  已读回执同步 · seq 1 &amp; 2 对齐
                </div>
              </div>
            </div>
            <div class="nc-win-foot">
              <strong>客服端 · 多租户工作台</strong>
              <span class="lb-mono">接收 seq: 1 · 回复 seq: 2 · 实时已读</span>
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
  height: 325vh;
}

.nc-track.is-static {
  height: auto;
  padding-block: 56px;
}

.nc-sticky {
  position: sticky;
  top: var(--lb-nav-h);
  height: calc(100vh - var(--lb-nav-h));
  min-height: 760px;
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
  gap: 14px 24px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--lb-rule);
}

.nc-head .lb-act-h2 {
  font-size: clamp(32px, 3.3vw, 48px);
}

.nc-head-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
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
  width: 32px;
  height: 26px;
  border-radius: 5px;
  border: 1px solid var(--lb-rule-strong);
  background: var(--lb-paper-card);
  color: var(--lb-ink-muted);
  font-size: 11px;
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

/* Active Story Callout Bar */
.nc-story-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 14px;
  padding: 10px 14px;
  border-radius: 8px;
  background: var(--lb-paper-card);
  border: 1px solid var(--lb-rule);
}

.nc-story-badge {
  padding: 2px 8px;
  border-radius: 4px;
  background: rgba(47, 125, 98, 0.12);
  color: #1f644c;
  font-size: 11.5px;
  font-weight: 700;
  white-space: nowrap;
}

.nc-story-title {
  font-size: 14.5px;
  color: var(--lb-ink);
}

.nc-story-caption {
  font-size: 13px;
  color: var(--lb-ink-soft);
}

/* Dual-Window Arena */
.nc-arena {
  display: grid;
  grid-template-columns: minmax(250px, 0.72fr) minmax(290px, 0.86fr) minmax(420px, 1.42fr);
  gap: 16px;
  align-items: center;
}

.nc-col-visitor,
.nc-col-agent {
  transition: transform 0.3s ease;
}

.nc-col-visitor.is-focused .lb-win,
.nc-col-agent.is-focused .lb-win {
  border-color: rgba(47, 125, 98, 0.55);
  box-shadow:
    0 22px 46px rgba(31, 100, 76, 0.14),
    0 0 0 2px rgba(47, 125, 98, 0.16);
}

.nc-widget-viewport {
  position: relative;
  width: 100%;
  aspect-ratio: 446 / 685;
  max-height: 492px;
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

/* Magnifier Read-Watermark Callout */
.nc-read-loupe {
  position: absolute;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 999px;
  background: #162821;
  color: #79e5bc;
  font-size: 11px;
  font-weight: 700;
  border: 1.5px solid #4fd1a0;
  box-shadow: 0 10px 24px rgba(16, 30, 24, 0.28);
  z-index: 5;
}

.nc-read-loupe .dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #4fd1a0;
}

.nc-read-loupe.is-visitor {
  right: 12px;
  top: 23%;
}

.nc-read-loupe.is-agent {
  right: 22%;
  top: 41%;
}

.nc-win-foot {
  margin-top: 8px;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--lb-ink-muted);
}

.nc-win-foot strong {
  color: var(--lb-ink);
  font-size: 13px;
}

/* Center Corridor */
.nc-corridor-card {
  border-radius: 12px;
  background: var(--lb-paper-card);
  border: 1px solid var(--lb-rule-strong);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-shadow: 0 12px 28px rgba(20, 38, 31, 0.06);
}

.nc-corridor-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10.5px;
  letter-spacing: 0.1em;
  color: var(--lb-ink-muted);
}

.nc-seq-pill {
  padding: 2px 7px;
  border-radius: 4px;
  background: rgba(47, 125, 98, 0.1);
  color: var(--lb-emerald);
  font-weight: 600;
  letter-spacing: 0.02em;
}

.nc-rails-wrap {
  position: relative;
  width: 100%;
  height: 244px;
  border-radius: 8px;
  background: #f2f5ee;
  border: 1px solid rgba(38, 61, 52, 0.09);
  overflow: hidden;
}

.nc-rails-svg {
  width: 100%;
  height: 100%;
}

/* Morphing Flying Message / Event Token */
.nc-flying-token {
  position: absolute;
  transform: translate(-50%, -50%);
  width: min(82%, 212px);
  padding: 7px 10px;
  border-radius: 9px;
  background: #162821;
  color: #edf3ee;
  border: 1.5px solid #4fd1a0;
  box-shadow: 0 12px 26px rgba(16, 30, 24, 0.28);
  pointer-events: none;
  z-index: 4;
  transition: top 0.25s ease, background-color 0.25s ease, border-radius 0.25s ease;
}

.nc-flying-token.is-upper {
  top: 26%;
}

.nc-flying-token.is-lower {
  top: 76%;
}

.nc-flying-token.is-bubble {
  border-radius: 14px 14px 14px 3px;
  background: #2f7d62;
  border-color: #205c47;
}

.nc-flying-token.is-delivered {
  background: #1d4d3c;
  border-color: #6ee2b4;
}

.token-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 9px;
  color: #7ee7be;
  margin-bottom: 3px;
  white-space: nowrap;
}

.token-head .alias {
  opacity: 0.72;
}

.token-body {
  font-size: 11.5px;
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Semantics */
.nc-semantics {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.nc-sem-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 9px;
  border-radius: 6px;
  background: #f2f4ec;
  border: 1px solid var(--lb-rule);
  font-size: 11.5px;
  color: var(--lb-ink-soft);
  transition: all 0.22s ease;
}

.nc-sem-row.is-lit {
  background: rgba(47, 125, 98, 0.12);
  border-color: rgba(47, 125, 98, 0.45);
  color: var(--lb-ink);
  font-weight: 600;
}

.sem-tag {
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--lb-ink);
  color: #f6f4ec;
  font-size: 10px;
  font-weight: 700;
  flex-shrink: 0;
}

.nc-sem-row.is-lit .sem-tag {
  background: var(--lb-emerald);
}

.nc-demo-toggle {
  border-top: 1px dashed var(--lb-rule-strong);
  padding-top: 8px;
}

.nc-demo-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 8px;
  border-radius: 5px;
  border: 1px solid var(--lb-rule);
  background: transparent;
  color: var(--lb-ink-muted);
  font-size: 10.5px;
  cursor: pointer;
}

.nc-demo-btn:hover {
  border-color: var(--lb-sage);
  color: var(--lb-ink);
}

.nc-demo-box {
  margin-top: 6px;
  padding: 8px 10px;
  border-radius: 6px;
  background: rgba(184, 138, 72, 0.1);
  border: 1px solid rgba(184, 138, 72, 0.35);
  font-size: 11.5px;
  color: var(--lb-ink-soft);
}

.nc-demo-box strong {
  display: block;
  font-size: 11px;
  color: #7a5620;
  margin-bottom: 3px;
}

.nc-demo-box p {
  margin: 0;
  line-height: 1.5;
}

/* Mobile / Compact: Stack Visitor -> Corridor -> Agent vertically */
@media (max-width: 960px) {
  .nc-head-right {
    align-items: flex-start;
  }
  .nc-arena {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  .nc-widget-viewport {
    max-width: 340px;
    margin-inline: auto;
  }
}
</style>
