<script setup lang="ts">
import { computed, ref } from 'vue'
import { bpAsset, NEXUS_API_STAGES } from '../data'
import { clamp, easeInOutCubic, useStickyProgress } from '../useScrollProgress'

const trackRef = ref<HTMLElement | null>(null)
const { progress, reducedMotion, isCompact } = useStickyProgress(trackRef, { staticFallback: 0.92 })

const isStatic = computed(() => reducedMotion.value || isCompact.value)
const manualIndex = ref<number | null>(null)

const activeIndex = computed(() => {
  if (manualIndex.value !== null && isStatic.value) return manualIndex.value
  const n = NEXUS_API_STAGES.length
  return Math.min(n - 1, Math.floor(clamp(progress.value, 0, 0.9999) * n))
})

// Local progress inside the active beat (0..1) for smooth packet flight along SVG pipe
const beatFraction = computed(() => {
  if (isStatic.value) return 0.72
  const n = NEXUS_API_STAGES.length
  const scaled = clamp(progress.value, 0, 0.9999) * n
  return easeInOutCubic(scaled - Math.floor(scaled))
})

const current = computed(() => NEXUS_API_STAGES[activeIndex.value])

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
  const targetP = (idx + 0.45) / NEXUS_API_STAGES.length
  window.scrollTo({ top: top + scrollable * targetP, behavior: 'smooth' })
}
</script>

<template>
  <section id="act-nexus-api" ref="trackRef" class="napi-track lb-dark-grid" :class="{ 'is-static': isStatic }">
    <div class="napi-sticky">
      <div class="lb-shell napi-stage">
        <!-- Header & Interactive Scroll Timeline -->
        <header class="napi-head">
          <div>
            <span class="lb-kicker">ACT 02B / NEXUS OPEN API · EXECUTION THEATER</span>
            <h2 class="lb-act-h2">从同步请求到异步截图任务</h2>
          </div>

          <div class="napi-stepper" role="tablist" aria-label="Nexus API 执行阶段">
            <button
              v-for="(stage, idx) in NEXUS_API_STAGES"
              :key="stage.id"
              type="button"
              class="napi-step"
              :class="{ 'is-active': idx === activeIndex, 'is-done': idx < activeIndex }"
              @click="selectStage(idx)"
            >
              <span class="lb-mono num">0{{ idx + 1 }}</span>
              <span class="txt">{{ stage.label }}</span>
            </button>
          </div>
        </header>

        <!-- Main Three-Zone API Execution Bench -->
        <div class="napi-bench">
          <!-- LEFT: Request Code + Shared Quota Telemetry -->
          <div class="napi-left">
            <div class="napi-panel">
              <div class="napi-panel-head">
                <span class="napi-method lb-mono" :class="current.method === 'POST' ? 'is-post' : 'is-get'">
                  {{ current.method }}
                </span>
                <code class="napi-route lb-mono">{{ current.route }}</code>
              </div>

              <pre class="napi-code lb-mono"><code>{{ current.requestLines.join('\n') }}</code></pre>

              <div class="napi-response-box">
                <div class="napi-resp-bar">
                  <span class="lb-mono">RESPONSE</span>
                  <span class="napi-status-pill lb-mono" :class="'is-' + current.statusKind">
                    {{ current.statusBadge }}
                  </span>
                </div>
                <pre class="napi-code is-resp lb-mono"><code>{{ current.responseLines.join('\n') }}</code></pre>
              </div>
            </div>

            <!-- Live Application Shared Quota Meter -->
            <div class="napi-quota-card">
              <div class="napi-quota-top">
                <div>
                  <span class="napi-quota-label">小淼测试应用 · 30 天共享配额</span>
                  <p class="napi-quota-note">{{ current.quotaNote }}</p>
                </div>
                <div class="napi-quota-num lb-mono">
                  <strong>{{ current.quotaUsed }}</strong>
                  <span>/ {{ current.quotaLimit }}</span>
                </div>
              </div>
              <div class="napi-quota-track">
                <div class="napi-quota-fill" :style="{ width: Math.max(4, current.quotaUsed * 16) + '%' }" />
              </div>
              <div class="napi-quota-ticks lb-mono">
                <span :class="{ 'is-hit': current.quotaUsed >= 0 }">初始 0</span>
                <span :class="{ 'is-hit': current.quotaUsed >= 1 }">Hash 200 → 1</span>
                <span :class="{ 'is-hit': current.quotaUsed >= 2 }">异步 201 → 2</span>
                <span :class="{ 'is-hit': activeIndex >= 3 }">轮询 / 下载 不扣额</span>
              </div>
            </div>
          </div>

          <!-- CENTER: Animated SVG Request Conduit -->
          <div class="napi-conduit" aria-hidden="true">
            <svg viewBox="0 0 110 380" class="napi-pipe-svg">
              <line x1="55" y1="24" x2="55" y2="356" stroke="rgba(166,186,176,0.16)" stroke-width="1.5" stroke-dasharray="4 4" />
              <!-- Horizontal pulse line crossing from Request to Response Window -->
              <path
                d="M 4 190 L 106 190"
                stroke="rgba(79, 209, 160, 0.25)"
                stroke-width="2"
              />
              <path
                d="M 4 190 L 106 190"
                stroke="#4FD1A0"
                stroke-width="2.5"
                stroke-dasharray="102"
                :stroke-dashoffset="Math.round((1 - beatFraction) * 102)"
              />
              <!-- Moving data packet dot -->
              <circle
                :cx="8 + beatFraction * 94"
                cy="190"
                r="5.5"
                :fill="current.statusKind === 'created' || current.statusKind === 'running' ? '#DFB877' : '#4FD1A0'"
              />
              <!-- Gateway Hub Node -->
              <rect x="20" y="156" width="70" height="68" rx="10" fill="#14241E" stroke="rgba(79,209,160,0.45)" stroke-width="1.2" />
              <text x="55" y="184" text-anchor="middle" fill="#4FD1A0" font-size="9.5" font-family="Menlo, monospace" font-weight="700">NEXUS</text>
              <text x="55" y="200" text-anchor="middle" fill="#A6BAB0" font-size="8.5" font-family="Menlo, monospace">API CORE</text>
              <text x="55" y="214" text-anchor="middle" fill="#DFB877" font-size="8" font-family="Menlo, monospace">{{ current.taskStatus }}</text>
            </svg>
            <div class="napi-packet-chip lb-mono">
              {{ current.packetLabel }}
            </div>
          </div>

          <!-- RIGHT: Stable Real Nexus Console Window + Evidence Strip -->
          <div class="napi-right">
            <div class="napi-stage-banner">
              <span class="lb-mono step-no">{{ current.stepNo }}</span>
              <strong class="step-title">{{ current.title }}</strong>
            </div>

            <div class="lb-win is-dark-stage napi-console-win">
              <div class="lb-win-bar">
                <div class="lb-win-dots"><span /><span /><span /></div>
                <span class="lb-win-title">
                  <img :src="bpAsset('mark-nexus.png')" alt="" />
                  Nexus API 调试台 · jobId: 33d8c166-2aa2-475a-8b96-7dbf1461f22d
                </span>
                <span class="lb-win-provenance">本轮实拍 · 凭据掩码</span>
              </div>

              <!-- Cross-faded real Nexus screenshots anchored in one rock-steady viewport -->
              <div class="napi-screen-stack">
                <img
                  v-for="(stage, idx) in NEXUS_API_STAGES"
                  :key="stage.id"
                  :src="stage.screenshot"
                  :alt="`Nexus API 调试台：${stage.label}`"
                  class="napi-screen-img"
                  :class="{ 'is-shown': idx === activeIndex }"
                />

                <!-- Compact secondary result thumbnail on SUCCEEDED (never steals focus) -->
                <div v-if="current.showEvidenceThumb" class="napi-evidence-pip">
                  <img :src="bpAsset('nx-png-evidence.png')" alt="异步截图返回的部分 PNG 结果证据" />
                  <div class="pip-meta">
                    <span class="lb-mono">GET .../result · 200 image/png</span>
                    <span>1280×720 · 103.5 KB · 标注部分截图</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="napi-telemetry-foot">
              <div class="napi-job-chips">
                <span class="lb-chip is-green">状态: {{ current.taskStatus }}</span>
                <span class="lb-chip is-brass">{{ current.attemptText }}</span>
                <span class="lb-chip">Idempotency-Key · AbortController 串行轮询</span>
              </div>
              <p class="napi-mechanism">{{ current.mechanism }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.napi-track {
  position: relative;
  height: 295vh;
}

.napi-track.is-static {
  height: auto;
  padding-block: 56px;
}

.napi-sticky {
  position: sticky;
  top: var(--lb-nav-h);
  height: calc(100vh - var(--lb-nav-h));
  min-height: 760px;
  max-height: 980px;
  display: flex;
  align-items: center;
  overflow: hidden;
}

.napi-track.is-static .napi-sticky {
  position: relative;
  top: 0;
  height: auto;
  min-height: 0;
  max-height: none;
  overflow: visible;
}

.napi-stage {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding-block: 16px;
}

.napi-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px 24px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--lb-dark-rule);
}

.napi-head .lb-act-h2 {
  font-size: clamp(32px, 3.3vw, 48px);
}

.napi-stepper {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.napi-step {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border-radius: 6px;
  border: 1px solid var(--lb-dark-rule);
  background: rgba(255, 255, 255, 0.03);
  color: var(--lb-dark-soft);
  font-size: 12px;
  cursor: pointer;
  transition: border-color 0.2s ease, background-color 0.2s ease, color 0.2s ease;
}

.napi-step .num {
  font-size: 11px;
  opacity: 0.65;
}

.napi-step.is-done {
  border-color: rgba(79, 209, 160, 0.28);
  color: #b7d7c8;
}

.napi-step.is-active {
  border-color: var(--lb-emerald-bright);
  background: rgba(79, 209, 160, 0.14);
  color: #ffffff;
  font-weight: 600;
}

.napi-step.is-active .num {
  color: var(--lb-emerald-bright);
  opacity: 1;
}

/* Main 3-Zone Bench */
.napi-bench {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) 110px minmax(0, 1.28fr);
  gap: 10px;
  align-items: stretch;
}

.napi-left {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.napi-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  background: var(--lb-obsidian-card);
  border: 1px solid var(--lb-dark-rule);
  overflow: hidden;
}

.napi-panel-head {
  padding: 10px 14px;
  background: rgba(0, 0, 0, 0.24);
  border-bottom: 1px solid var(--lb-dark-rule);
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.napi-method {
  padding: 2px 7px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
}

.napi-method.is-post {
  background: rgba(79, 209, 160, 0.18);
  color: #6ee2b4;
}

.napi-method.is-get {
  background: rgba(117, 180, 239, 0.18);
  color: #8cc4f6;
}

.napi-route {
  font-size: 12px;
  color: #e6efe9;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.napi-code {
  margin: 0;
  padding: 13px 14px;
  font-size: 12px;
  line-height: 1.56;
  color: #cfe0d6;
  white-space: pre-wrap;
  word-break: break-all;
}

.napi-response-box {
  margin-top: auto;
  border-top: 1px solid var(--lb-dark-rule);
  background: rgba(8, 16, 13, 0.55);
}

.napi-resp-bar {
  padding: 8px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10.5px;
  letter-spacing: 0.12em;
  color: var(--lb-dark-muted);
  border-bottom: 1px solid rgba(166, 186, 176, 0.1);
}

.napi-status-pill {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.napi-status-pill.is-idle {
  background: rgba(255, 255, 255, 0.08);
  color: #b8c9bf;
}
.napi-status-pill.is-ok,
.napi-status-pill.is-done {
  background: rgba(79, 209, 160, 0.2);
  color: #7ae9bd;
}
.napi-status-pill.is-created,
.napi-status-pill.is-running {
  background: rgba(223, 184, 119, 0.2);
  color: #f0cf95;
}

.napi-code.is-resp {
  color: #9be2c3;
}

/* Shared Quota Meter */
.napi-quota-card {
  padding: 14px 16px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(24, 43, 36, 0.95), rgba(19, 34, 28, 0.95));
  border: 1px solid rgba(223, 184, 119, 0.28);
}

.napi-quota-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.napi-quota-label {
  display: block;
  font-size: 12.5px;
  font-weight: 600;
  color: #f0cf95;
}

.napi-quota-note {
  margin: 3px 0 0;
  font-size: 12px;
  color: var(--lb-dark-soft);
}

.napi-quota-num {
  white-space: nowrap;
}

.napi-quota-num strong {
  font-size: 32px;
  line-height: 1;
  color: #ffffff;
}

.napi-quota-num span {
  font-size: 13px;
  color: var(--lb-dark-muted);
  margin-left: 3px;
}

.napi-quota-track {
  margin-top: 10px;
  height: 6px;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
}

.napi-quota-fill {
  height: 100%;
  border-radius: 99px;
  background: linear-gradient(90deg, #4fd1a0, #dfb877);
  transition: width 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}

.napi-quota-ticks {
  margin-top: 8px;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px;
  font-size: 10.5px;
  color: var(--lb-dark-muted);
}

.napi-quota-ticks .is-hit {
  color: #8ee5c2;
}

/* Center SVG Conduit */
.napi-conduit {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
}

.napi-pipe-svg {
  width: 110px;
  height: 360px;
}

.napi-packet-chip {
  margin-top: -12px;
  padding: 4px 8px;
  border-radius: 5px;
  background: #14241e;
  border: 1px solid rgba(79, 209, 160, 0.35);
  color: #9be2c3;
  font-size: 10px;
  text-align: center;
  max-width: 112px;
  line-height: 1.3;
}

/* Right Real Console Window */
.napi-right {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.napi-stage-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
}

.napi-stage-banner .step-no {
  padding: 2px 8px;
  border-radius: 4px;
  background: rgba(79, 209, 160, 0.16);
  color: var(--lb-emerald-bright);
  font-size: 11.5px;
  font-weight: 700;
}

.napi-stage-banner .step-title {
  color: #f3f7f2;
  font-weight: 600;
}

.napi-console-win {
  flex: 1;
}

.napi-screen-stack {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10.2;
  background: #f6f7f2;
  overflow: hidden;
}

.napi-screen-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
  opacity: 0;
  transition: opacity 0.28s ease;
}

.napi-screen-img.is-shown {
  opacity: 1;
}

/* Compact secondary PNG evidence PiP */
.napi-evidence-pip {
  position: absolute;
  right: 12px;
  bottom: 12px;
  width: 230px;
  border-radius: 8px;
  background: rgba(14, 26, 22, 0.94);
  border: 1px solid rgba(79, 209, 160, 0.45);
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.45);
  padding: 7px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.napi-evidence-pip img {
  width: 100%;
  height: 92px;
  object-fit: cover;
  object-position: top center;
  border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.pip-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 10px;
  color: var(--lb-dark-soft);
}

.pip-meta .lb-mono {
  color: var(--lb-emerald-bright);
  font-weight: 600;
}

.napi-telemetry-foot {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.napi-job-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.napi-mechanism {
  margin: 0;
  font-size: 13px;
  color: var(--lb-dark-soft);
}

/* Compact / Mobile */
@media (max-width: 960px) {
  .napi-bench {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  .napi-conduit {
    display: none;
  }
  .napi-evidence-pip {
    width: 185px;
  }
}
</style>
