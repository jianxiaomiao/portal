<script setup lang="ts">
import { computed, ref } from 'vue'
import { bpAsset, FLOWOPS_LIFECYCLE } from '../data'
import { clamp, easeInOutCubic, useStickyProgress } from '../useScrollProgress'

const trackRef = ref<HTMLElement | null>(null)
const { progress, reducedMotion, isCompact, shortViewport } = useStickyProgress(trackRef, { staticFallback: 0.96 })

const isStatic = computed(() => reducedMotion.value || isCompact.value || shortViewport.value)
const manualIndex = ref<number | null>(null)

// Normalized 7-stage scroll thresholds (Section 9.5):
// 0.00-0.12 OPEN | 0.12-0.26 ASSIGNED | 0.26-0.40 ACCEPTED | 0.40-0.56 PROCESSING
// 0.56-0.70 PENDING_CONFIRMATION | 0.70-0.84 RESOLVED | 0.84-1.00 CLOSED
const THRESHOLDS = [0.0, 0.12, 0.26, 0.40, 0.56, 0.70, 0.84, 1.01]

const activeIndex = computed(() => {
  if (manualIndex.value !== null && isStatic.value) return manualIndex.value
  const p = clamp(progress.value, 0, 1)
  for (let i = 0; i < FLOWOPS_LIFECYCLE.length; i++) {
    if (p < THRESHOLDS[i + 1]) return i
  }
  return FLOWOPS_LIFECYCLE.length - 1
})

const current = computed(() => FLOWOPS_LIFECYCLE[activeIndex.value])

// Continuous state-evolution rail fill percentage (0..100%)
const railFillPct = computed(() => {
  if (isStatic.value) return (activeIndex.value / (FLOWOPS_LIFECYCLE.length - 1)) * 100
  return easeInOutCubic(clamp(progress.value / 0.92, 0, 1)) * 100
})

// Mobile 3 representative stages (OPEN v0, PROCESSING v3, CLOSED v6)
const mobileKeyStages = FLOWOPS_LIFECYCLE.filter((s) => s.isKeyMobile)
const mobileTab = ref(1) // Default to PROCESSING v3 on mobile, switchable to v0 / v6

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
  const targetP = (THRESHOLDS[idx] + THRESHOLDS[idx + 1]) * 0.5
  window.scrollTo({ top: top + scrollable * Math.min(0.95, targetP), behavior: 'smooth' })
}
</script>

<template>
  <section id="act-flowops" ref="trackRef" class="fo-track lb-bg-clean-paper" :class="{ 'is-static': isStatic, 'is-mobile': isCompact }">
    <!-- ==================== DEDICATED COMPACT MOBILE FLOWOPS (11.4) ==================== -->
    <div v-if="isCompact" class="lb-shell fo-mob">
      <header class="fo-mob-head">
        <span class="lb-kicker">04 / FLOWOPS · ONE TICKET, SEVEN STATES</span>
        <h2 class="lb-act-h2">一张工单，走完整个生命周期</h2>
        <p class="lb-lead">
          同一内部测试单 <code>OPS-20261209-0002</code> 经七态状态机与 <code>version 0 → 6</code> 乐观锁原子推进。
        </p>
      </header>

      <!-- Compact 7-State Path Summary -->
      <div class="fo-mob-path lb-mono">
        <span
          v-for="(st, i) in FLOWOPS_LIFECYCLE"
          :key="st.id"
          class="fo-mob-dot-item"
          :class="{ 'is-key': st.isKeyMobile }"
        >
          v{{ st.version }} {{ st.zh }}<i v-if="i < FLOWOPS_LIFECYCLE.length - 1"> → </i>
        </span>
      </div>

      <!-- 3 Representative State Selector (OPEN v0 / PROCESSING v3 / CLOSED v6) -->
      <div class="fo-mob-tabs" role="group">
        <button
          v-for="(st, idx) in mobileKeyStages"
          :key="st.id"
          type="button"
          class="fo-mob-tab lb-mono"
          :class="{ 'is-active': mobileTab === idx }"
          :aria-pressed="mobileTab === idx" @click="mobileTab = idx"
        >
          v{{ st.version }} · {{ st.zh }}
        </button>
      </div>

      <div class="lb-win">
        <div class="lb-win-bar">
          <div class="lb-win-dots"><span /><span /><span /></div>
          <span class="lb-win-title">OPS-20261209-0002 · {{ mobileKeyStages[mobileTab].status }}</span>
          <span class="lb-win-provenance">v{{ mobileKeyStages[mobileTab].version }}</span>
        </div>
        <img loading="lazy" decoding="async"
          :src="mobileKeyStages[mobileTab].drawerImg"
          :alt="`FlowOps 工单 ${mobileKeyStages[mobileTab].zh} 状态`"
        />
      </div>
      <p class="fo-mob-note">
        <strong>{{ mobileKeyStages[mobileTab].mechanismLabel }}：</strong>{{ mobileKeyStages[mobileTab].mechanismText }}
      </p>
    </div>

    <!-- ==================== DESKTOP 7-STAGE CONTINUOUS LIFECYCLE STAGE ==================== -->
    <div v-else class="fo-sticky">
      <div class="lb-shell fo-stage">
        <!-- Header -->
        <header class="fo-head">
          <div>
            <span class="lb-kicker">ACT 04 / FLOWOPS · ONE TICKET, SEVEN STATES</span>
            <h2 class="lb-act-h2">一张工单，走完整个生命周期。</h2>
          </div>

          <div class="fo-anchor-pill lb-mono">
            <img loading="lazy" decoding="async" :src="bpAsset('mark-flowops.webp')" alt="FlowOps" />
            <div>
              <strong>OPS-20261209-0002</strong>
              <span>小淼测试用例 | 截图结果核查 · P2</span>
            </div>
            <span class="fo-ver-pill">v{{ current.version }} / 6</span>
          </div>
        </header>

        <!-- Two-Column Asymmetric Layout: Left 7-State Evolution Spine | Right Pinned Real Drawer -->
        <div class="fo-workspace">
          <!-- LEFT COLUMN: 7-Stage State Evolution Path -->
          <div class="fo-spine-col">
            <div class="fo-spine-label lb-mono">
              <span>状态演进轨（非物理移动）</span>
              <span>{{ activeIndex + 1 }} / 7</span>
            </div>

            <div class="fo-rail-wrap">
              <!-- Continuous Vertical Progress Track -->
              <div class="fo-rail-bg" aria-hidden="true">
                <div class="fo-rail-fill" :style="{ height: railFillPct + '%' }" />
                <div class="fo-rail-cursor" :style="{ top: railFillPct + '%' }" />
              </div>

              <ol class="fo-rail-list" role="group" aria-label="FlowOps 工单七阶段状态">
                <li
                  v-for="(st, idx) in FLOWOPS_LIFECYCLE"
                  :key="st.id"
                  class="fo-rail-item"
                  :class="{
                    'is-done': idx < activeIndex,
                    'is-active': idx === activeIndex,
                    'is-pending': idx > activeIndex,
                  }"
                >
                  <button type="button" class="fo-rail-btn" :aria-pressed="activeIndex === idx" @click="selectStage(idx)">
                    <span class="fo-node-badge lb-mono">
                      <template v-if="idx < activeIndex">✓</template>
                      <template v-else>{{ idx + 1 }}</template>
                    </span>

                    <div class="fo-node-info">
                      <div class="fo-node-top">
                        <strong>{{ st.zh }}</strong>
                        <span class="fo-node-code lb-mono">{{ st.status }}</span>
                        <span class="fo-node-ver lb-mono">v{{ st.version }}</span>
                      </div>

                      <!-- Expand focused single engineering mechanism ONLY on the active stage! -->
                      <div v-if="idx === activeIndex" class="fo-node-detail">
                        <p class="fo-node-headline">{{ st.headline }}</p>
                        <div class="fo-mech-callout">
                          <span class="lb-mono tag">{{ st.mechanismLabel }}</span>
                          <span>{{ st.mechanismText }}</span>
                        </div>
                      </div>
                    </div>
                  </button>
                </li>
              </ol>
            </div>
          </div>

          <!-- RIGHT COLUMN: Pinned Real FlowOps Detail Drawer + Live Delta Strip -->
          <div class="fo-drawer-col">
            <!-- Live Changing Fields Strip (Anchor Ticket Never Changes!) -->
            <div class="fo-delta-bar lb-mono">
              <div class="fo-delta-cell">
                <span class="k">当前状态</span>
                <strong class="v is-blue">{{ current.zh }} ({{ current.status }})</strong>
              </div>
              <div class="fo-delta-cell">
                <span class="k">乐观锁版本</span>
                <strong class="v">version {{ current.version }}</strong>
              </div>
              <div class="fo-delta-cell">
                <span class="k">处理人</span>
                <strong class="v">{{ current.assignee }}</strong>
              </div>
              <div class="fo-delta-cell">
                <span class="k">当前可用操作</span>
                <strong class="v">{{ current.availableAction }}</strong>
              </div>
              <div class="fo-delta-cell">
                <span class="k">状态历史</span>
                <strong class="v">{{ current.historyCount }} / 7 条</strong>
              </div>
            </div>

            <!-- Pixel-Registered 7-Stage Real FlowOps Drawer Viewport -->
            <div class="lb-win fo-drawer-frame">
              <div class="lb-win-bar">
                <div class="lb-win-dots"><span /><span /><span /></div>
                <span class="lb-win-title">
                  <img loading="lazy" decoding="async" :src="bpAsset('mark-flowops.webp')" alt="" />
                  工单详情抽屉 · {{ current.transition }}
                </span>
                <span class="lb-win-provenance">本轮实拍 · {{ current.timestamp.slice(11) }}</span>
              </div>

              <div class="fo-drawer-viewport">
                <img loading="lazy" decoding="async"
                  v-for="(st, idx) in FLOWOPS_LIFECYCLE"
                  :key="st.id"
                  :src="st.drawerImg"
                  :alt="`FlowOps 工单 OPS-20261209-0002 ${st.zh}（version ${st.version}）`"
                  class="fo-drawer-img"
                  :class="{ 'is-shown': idx === activeIndex }"
                />
              </div>
            </div>

            <!-- Closing Handoff Cue to Act 05 Topology -->
            <div class="fo-handoff-foot lb-mono">
              <span v-if="activeIndex === 6" class="is-closed-cue">
                ● 七态闭环完成（v0 → v6）· FlowOps 窗口向下汇入三系统协作拓扑 ↓
              </span>
              <span v-else>
                最新流转记录：{{ current.transition }} · 向上滚动可无损回退至任意历史 version
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.fo-track {
  position: relative;
  height: 315vh;
}

.fo-track.is-static {
  height: auto;
  padding-block: 44px;
}

.fo-sticky {
  position: sticky;
  top: var(--lb-nav-h);
  height: calc(100vh - var(--lb-nav-h));
  min-height: 756px;
  max-height: 980px;
  display: flex;
  align-items: center;
  overflow: hidden;
}

.fo-track.is-static .fo-sticky {
  position: relative;
  top: 0;
  height: auto;
  min-height: 0;
  max-height: none;
  overflow: visible;
}

.fo-stage {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-block: 14px;
}

.fo-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px 24px;
  padding-bottom: 13px;
  border-bottom: 1px solid var(--lb-rule);
}

.fo-head .lb-act-h2 {
  font-size: clamp(30px, 3.2vw, 46px);
}

.fo-anchor-pill {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 7px 12px;
  border-radius: 9px;
  background: var(--lb-paper-card);
  border: 1px solid rgba(66, 111, 156, 0.3);
  font-size: 11.5px;
  color: var(--lb-ink);
}

.fo-anchor-pill img {
  height: 16px;
  width: auto;
  object-fit: contain;
}

.fo-anchor-pill strong {
  display: block;
  font-size: 12.5px;
  color: #244a70;
}

.fo-anchor-pill span {
  display: block;
  font-size: 10.5px;
  color: var(--lb-ink-muted);
}

.fo-ver-pill {
  padding: 3px 8px;
  border-radius: 5px;
  background: var(--lb-cobalt);
  color: #ffffff !important;
  font-weight: 700;
  font-size: 11.5px !important;
}

/* Two-Column Workspace */
.fo-workspace {
  display: grid;
  grid-template-columns: minmax(340px, 0.84fr) minmax(520px, 1.16fr);
  gap: 24px;
  align-items: stretch;
}

/* LEFT: 7-Stage Vertical Spine */
.fo-spine-col {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.fo-spine-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10.5px;
  letter-spacing: 0.08em;
  color: var(--lb-ink-muted);
}

.fo-rail-wrap {
  position: relative;
  flex: 1;
  padding-left: 22px;
}

.fo-rail-bg {
  position: absolute;
  left: 8px;
  top: 16px;
  bottom: 16px;
  width: 2px;
  background: rgba(66, 111, 156, 0.18);
  border-radius: 2px;
}

.fo-rail-fill {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  background: var(--lb-cobalt);
  border-radius: 2px;
  transition: height 0.2s ease-out;
}

.fo-rail-cursor {
  position: absolute;
  left: 50%;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--lb-cobalt);
  border: 2px solid #f4f2ea;
  box-shadow: 0 0 0 3px rgba(66, 111, 156, 0.25);
  transform: translate(-50%, -50%);
  transition: top 0.2s ease-out;
}

.fo-rail-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.fo-rail-btn {
  width: 100%;
  text-align: left;
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr);
  gap: 10px;
  align-items: start;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  cursor: pointer;
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.fo-rail-btn:hover {
  background: rgba(252, 251, 247, 0.7);
}

.fo-rail-item.is-active .fo-rail-btn {
  background: var(--lb-paper-card);
  border-color: rgba(66, 111, 156, 0.42);
  box-shadow: 0 10px 26px rgba(20, 42, 62, 0.08);
  padding: 12px 14px;
}

.fo-node-badge {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 10.5px;
  font-weight: 700;
  border: 1.5px solid var(--lb-rule-strong);
  color: var(--lb-ink-muted);
  background: var(--lb-paper);
  flex-shrink: 0;
  margin-top: 1px;
}

.fo-rail-item.is-done .fo-node-badge {
  background: rgba(66, 111, 156, 0.14);
  border-color: var(--lb-cobalt);
  color: var(--lb-cobalt);
}

.fo-rail-item.is-active .fo-node-badge {
  background: var(--lb-cobalt);
  border-color: var(--lb-cobalt);
  color: #ffffff;
}

.fo-node-top {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.fo-node-top strong {
  font-size: 14px;
  color: var(--lb-ink);
}

.fo-rail-item.is-pending .fo-node-top strong {
  color: var(--lb-ink-muted);
  font-weight: 500;
}

.fo-node-code {
  font-size: 10px;
  color: var(--lb-ink-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fo-node-ver {
  margin-left: auto;
  font-size: 10.5px;
  font-weight: 700;
  color: var(--lb-cobalt);
}

.fo-node-detail {
  margin-top: 6px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.fo-node-headline {
  margin: 0;
  font-size: 13px;
  line-height: 1.48;
  color: var(--lb-ink);
}

.fo-mech-callout {
  padding: 7px 9px;
  border-radius: 6px;
  background: rgba(66, 111, 156, 0.08);
  border-left: 2.5px solid var(--lb-cobalt);
  font-size: 11.5px;
  line-height: 1.48;
  color: var(--lb-ink-soft);
}

.fo-mech-callout .tag {
  display: inline-block;
  margin-right: 6px;
  font-size: 10.5px;
  font-weight: 700;
  color: #244a70;
}

/* RIGHT: Pinned Real Drawer + Live Delta Bar */
.fo-drawer-col {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.fo-delta-bar {
  display: grid;
  grid-template-columns: 1.35fr 0.78fr 0.65fr 1.15fr 0.75fr;
  gap: 8px;
  padding: 9px 12px;
  border-radius: 9px;
  background: var(--lb-paper-card);
  border: 1px solid var(--lb-rule-strong);
}

.fo-delta-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.fo-delta-cell .k {
  font-size: 9.5px;
  color: var(--lb-ink-muted);
}

.fo-delta-cell .v {
  font-size: 11.5px;
  color: var(--lb-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fo-delta-cell .v.is-blue {
  color: #244a70;
}

.fo-drawer-frame {
  flex: 1;
}

.fo-drawer-viewport {
  position: relative;
  width: 100%;
  aspect-ratio: 720 / 670;
  max-height: 545px;
  background: #ffffff;
  overflow: hidden;
}

.fo-drawer-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: top center;
  background: #ffffff;
  opacity: 0;
  transition: opacity 0.22s ease;
}

.fo-drawer-img.is-shown {
  opacity: 1;
}

.fo-handoff-foot {
  font-size: 11px;
  color: var(--lb-ink-muted);
  padding-inline: 2px;
}

.is-closed-cue {
  color: #244a70;
  font-weight: 600;
}

/* ==================== COMPACT MOBILE FLOWOPS (11.4) ==================== */
.fo-mob {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.fo-mob-head .lb-lead {
  font-size: 13.5px;
  margin-top: 6px;
}

.fo-mob-path {
  padding: 9px 11px;
  border-radius: 8px;
  background: var(--lb-paper-card);
  border: 1px solid var(--lb-rule);
  font-size: 10.5px;
  line-height: 1.6;
  color: var(--lb-ink-muted);
}

.fo-mob-dot-item.is-key {
  color: #244a70;
  font-weight: 700;
}

.fo-mob-dot-item i {
  font-style: normal;
  opacity: 0.45;
}

.fo-mob-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.fo-mob-tab {
  padding: 7px 6px;
  border-radius: 6px;
  border: 1px solid var(--lb-rule-strong);
  background: var(--lb-paper-card);
  color: var(--lb-ink-soft);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.fo-mob-tab.is-active {
  background: var(--lb-cobalt);
  border-color: var(--lb-cobalt);
  color: #ffffff;
}

.fo-mob-note {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--lb-ink-soft);
}
</style>
