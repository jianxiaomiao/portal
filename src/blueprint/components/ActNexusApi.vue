<script setup lang="ts">
import { computed, ref } from 'vue'
import { bpAsset, NEXUS_API_STAGES } from '../data'
import { clamp, easeInOutCubic, useStickyProgress } from '../useScrollProgress'

const trackRef = ref<HTMLElement | null>(null)
const { progress, reducedMotion, isCompact, shortViewport } = useStickyProgress(trackRef, { staticFallback: 0.92 })

const isStatic = computed(() => reducedMotion.value || isCompact.value || shortViewport.value)
const manualIndex = ref<number | null>(null)

const activeIndex = computed(() => {
  if (manualIndex.value !== null && isStatic.value) return manualIndex.value
  const n = NEXUS_API_STAGES.length
  return Math.min(n - 1, Math.floor(clamp(progress.value, 0, 0.9999) * n))
})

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
  <section id="act-nexus-api" ref="trackRef" class="napi-track lb-bg-lab-dark" :class="{ 'is-static': isStatic, 'is-mobile': isCompact }">
    <!-- ==================== DEDICATED COMPACT MOBILE API FLOW (< 960px) ==================== -->
    <div v-if="isCompact" class="lb-shell napi-mob">
      <header class="napi-mob-head">
        <span class="lb-kicker">02B / NEXUS OPEN API</span>
        <h2 class="lb-act-h2">同步摘要到异步截图任务</h2>
        <p class="lb-lead">真实隔离实测记录：Hash 200（配额 0→1）、异步截图 201（配额 1→2）、轮询与下载 PNG 不再扣额。</p>
      </header>

      <div class="napi-mob-steps">
        <div class="napi-mob-step">
          <span class="lb-mono ms-tag is-ok">1 · POST /v1/utils/hash → 200 OK (16 ms)</span>
          <p>SHA256 摘要成功，30 天共享配额 <strong>0 → 1 / 1000</strong>。</p>
        </div>
        <div class="napi-mob-step">
          <span class="lb-mono ms-tag is-warn">2 · POST /v1/web/screenshot-jobs → 201</span>
          <p>签发 <code>jobId: 33d8c166…f22d</code> 进入 <code>QUEUED</code>，共享配额 <strong>1 → 2 / 1000</strong>。</p>
        </div>
        <div class="napi-mob-step">
          <span class="lb-mono ms-tag is-ok">3 · GET status → RUNNING → SUCCEEDED → PNG</span>
          <p>状态查询与下载结果均不扣额，配额保持 <strong>2 / 1000</strong>，返回 103.5 KB 部分截图。</p>
        </div>
      </div>

      <div class="lb-win is-dark-stage">
        <div class="lb-win-bar">
          <div class="lb-win-dots"><span /><span /><span /></div>
          <span class="lb-win-title">Nexus API 调试台 · SUCCEEDED</span>
          <span class="lb-win-provenance">本轮实拍</span>
        </div>
        <img loading="lazy" decoding="async" :src="bpAsset('nx-async-result.webp')" alt="Nexus 异步截图任务完成界面" />
      </div>
    </div>

    <!-- ==================== DESKTOP EXECUTION THEATER ==================== -->
    <div v-else class="napi-sticky">
      <div class="lb-shell napi-stage">
        <!-- Header & Clean Stepper -->
        <header class="napi-head">
          <div>
            <span class="lb-kicker">ACT 02B / NEXUS OPEN API · EXECUTION THEATER</span>
            <h2 class="lb-act-h2">从同步请求到异步截图任务</h2>
          </div>

          <div class="napi-stepper" role="group" aria-label="Nexus API 执行阶段">
            <button
              v-for="(stage, idx) in NEXUS_API_STAGES"
              :key="stage.id"
              type="button"
              class="napi-step"
              :class="{ 'is-active': idx === activeIndex, 'is-done': idx < activeIndex }"
              :aria-pressed="activeIndex === idx" @click="selectStage(idx)"
            >
              <span class="lb-mono num">0{{ idx + 1 }}</span>
              <span class="txt">{{ stage.label }}</span>
            </button>
          </div>
        </header>

        <!-- Main Three-Zone API Execution Bench -->
        <div class="napi-bench">
          <!-- LEFT: Request & Response + Shared Quota -->
          <div class="napi-left">
            <div class="napi-panel">
              <div class="napi-panel-head">
                <span class="napi-method lb-mono" :class="current.method === 'POST' ? 'is-post' : 'is-get'">
                  {{ current.method }}
                </span>
                <code class="napi-route lb-mono" :title="current.route">{{ current.shortRoute }}</code>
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
                <span :class="{ 'is-hit': activeIndex >= 3 }">查询 / 下载 不扣额</span>
              </div>
            </div>
          </div>

          <!-- CENTER: Directional Request/Response Conduit -->
          <div class="napi-conduit" aria-hidden="true">
            <svg viewBox="0 0 116 380" class="napi-pipe-svg">
              <defs>
                <marker id="apiArrowR" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#52D4A3" />
                </marker>
                <marker id="apiArrowL" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#E0BA7B" />
                </marker>
              </defs>

              <line x1="58" y1="22" x2="58" y2="358" stroke="rgba(169,189,179,0.14)" stroke-width="1.2" stroke-dasharray="4 4" />

              <!-- Upper Forward Request Arrow -->
              <line x1="6" y1="142" x2="108" y2="142" stroke="rgba(82,212,163,0.22)" stroke-width="2" />
              <line
                x1="6"
                y1="142"
                x2="108"
                y2="142"
                stroke="#52D4A3"
                stroke-width="2.2"
                stroke-dasharray="102"
                :stroke-dashoffset="Math.round((1 - (current.direction === 'req' ? beatFraction : 1)) * 102)"
                marker-end="url(#apiArrowR)"
              />

              <!-- Lower Return Response Arrow -->
              <line x1="110" y1="242" x2="8" y2="242" stroke="rgba(224,186,123,0.2)" stroke-width="2" />
              <line
                x1="110"
                y1="242"
                x2="8"
                y2="242"
                stroke="#E0BA7B"
                stroke-width="2.2"
                stroke-dasharray="102"
                :stroke-dashoffset="Math.round((1 - (current.direction === 'res' ? beatFraction : 0.25)) * 102)"
                marker-end="url(#apiArrowL)"
              />

              <!-- Moving packet dot on active track -->
              <circle
                :cx="current.direction === 'req' ? 10 + beatFraction * 92 : 106 - beatFraction * 92"
                :cy="current.direction === 'req' ? 142 : 242"
                r="5"
                :fill="current.direction === 'req' ? '#52D4A3' : '#E0BA7B'"
              />

              <!-- Gateway Hub Node -->
              <rect x="20" y="160" width="76" height="64" rx="10" fill="#13231D" stroke="rgba(82,212,163,0.45)" stroke-width="1.2" />
              <text x="58" y="184" text-anchor="middle" fill="#52D4A3" font-size="9.5" font-family="Menlo, monospace" font-weight="700">NEXUS</text>
              <text x="58" y="199" text-anchor="middle" fill="#A9BDB3" font-size="8.2" font-family="Menlo, monospace">API CORE</text>
              <text x="58" y="213" text-anchor="middle" fill="#E0BA7B" font-size="8" font-family="Menlo, monospace">{{ current.taskStatus }}</text>
            </svg>
            <div class="napi-packet-chip lb-mono">
              {{ current.packetLabel }}
            </div>
          </div>

          <!-- RIGHT: Stable Real Nexus Console Window + Single-Focus Takeaway -->
          <div class="napi-right">
            <div class="napi-stage-banner">
              <span class="lb-mono step-no">{{ current.stepNo }}</span>
              <strong class="step-title">{{ current.headline }}</strong>
            </div>

            <div class="lb-win is-dark-stage napi-console-win">
              <div class="lb-win-bar">
                <div class="lb-win-dots"><span /><span /><span /></div>
                <span class="lb-win-title" title="jobId: 33d8c166-2aa2-475a-8b96-7dbf1461f22d">
                  <img loading="lazy" decoding="async" :src="bpAsset('mark-nexus.webp')" alt="" />
                  API 调试台 · jobId 33d8c166…f22d
                </span>
                <span class="lb-win-provenance">本轮实拍 · 凭据掩码</span>
              </div>

              <div class="napi-screen-stack">
                <img loading="lazy" decoding="async"
                  v-for="(stage, idx) in NEXUS_API_STAGES"
                  :key="stage.id"
                  :src="stage.screenshot"
                  :alt="`Nexus API 调试台：${stage.label}`"
                  class="napi-screen-img"
                  :class="{ 'is-shown': idx === activeIndex }"
                />

                <!-- Tasteful secondary result evidence thumbnail on SUCCEEDED -->
                <div v-if="current.showEvidenceThumb" class="napi-evidence-pip">
                  <img loading="lazy" decoding="async" :src="bpAsset('nx-png-evidence.webp')" alt="异步截图返回的部分 PNG 结果证据" />
                  <div class="pip-meta">
                    <span class="lb-mono">部分截图结果 · 200 image/png</span>
                    <span>1280×720 · 103.5 KB（外链超时略过）</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="napi-telemetry-foot">
              <div class="napi-job-chips">
                <span class="lb-chip is-green">{{ current.taskStatus }}</span>
                <span class="lb-chip is-brass">{{ current.attemptText }}</span>
                <span class="napi-tech-note">{{ current.techNote }}</span>
              </div>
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
  height: 285vh;
}

.napi-track.is-static {
  height: auto;
  padding-block: 44px;
}

.napi-sticky {
  position: sticky;
  top: var(--lb-nav-h);
  height: calc(100vh - var(--lb-nav-h));
  min-height: 756px;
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
  gap: 16px;
  padding-block: 14px;
}

.napi-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px 24px;
  padding-bottom: 13px;
  border-bottom: 1px solid var(--lb-dark-rule);
}

.napi-head .lb-act-h2 {
  font-size: clamp(30px, 3.2vw, 46px);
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
  padding: 5px 10px;
  border-radius: 6px;
  border: 1px solid var(--lb-dark-rule);
  background: rgba(255, 255, 255, 0.03);
  color: var(--lb-dark-soft);
  font-size: 11.5px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.napi-step .num {
  font-size: 10.5px;
  opacity: 0.65;
}

.napi-step.is-done {
  border-color: rgba(82, 212, 163, 0.28);
  color: #b7d7c8;
}

.napi-step.is-active {
  border-color: var(--lb-emerald-bright);
  background: rgba(82, 212, 163, 0.14);
  color: #ffffff;
  font-weight: 600;
}

.napi-step.is-active .num {
  color: var(--lb-emerald-bright);
  opacity: 1;
}

.napi-bench {
  display: grid;
  grid-template-columns: minmax(0, 0.94fr) 116px minmax(0, 1.28fr);
  gap: 8px;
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
  padding: 9px 13px;
  background: rgba(0, 0, 0, 0.26);
  border-bottom: 1px solid var(--lb-dark-rule);
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.napi-method {
  padding: 2px 7px;
  border-radius: 4px;
  font-size: 10.5px;
  font-weight: 700;
  flex-shrink: 0;
}

.napi-method.is-post {
  background: rgba(82, 212, 163, 0.18);
  color: #72e5b8;
}

.napi-method.is-get {
  background: rgba(120, 182, 239, 0.18);
  color: #93c8f7;
}

.napi-route {
  font-size: 11.5px;
  color: #e6efe9;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.napi-code {
  margin: 0;
  padding: 12px 14px;
  font-size: 11.5px;
  line-height: 1.56;
  color: #cfe0d6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.napi-response-box {
  margin-top: auto;
  border-top: 1px solid var(--lb-dark-rule);
  background: rgba(8, 16, 13, 0.56);
}

.napi-resp-bar {
  padding: 8px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10px;
  letter-spacing: 0.12em;
  color: var(--lb-dark-muted);
  border-bottom: 1px solid rgba(169, 189, 179, 0.1);
}

.napi-status-pill {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 10.5px;
  font-weight: 700;
}

.napi-status-pill.is-idle {
  background: rgba(255, 255, 255, 0.08);
  color: #b8c9bf;
}
.napi-status-pill.is-ok,
.napi-status-pill.is-done {
  background: rgba(82, 212, 163, 0.2);
  color: #7feabd;
}
.napi-status-pill.is-created,
.napi-status-pill.is-running {
  background: rgba(224, 186, 123, 0.2);
  color: #f0d097;
}

.napi-code.is-resp {
  color: #9be2c3;
}

.napi-quota-card {
  padding: 13px 15px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(23, 42, 35, 0.96), rgba(18, 33, 27, 0.96));
  border: 1px solid rgba(224, 186, 123, 0.3);
}

.napi-quota-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.napi-quota-label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: #f0d097;
}

.napi-quota-note {
  margin: 2px 0 0;
  font-size: 11.5px;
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
  font-size: 12.5px;
  color: var(--lb-dark-muted);
  margin-left: 3px;
}

.napi-quota-track {
  margin-top: 9px;
  height: 6px;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
}

.napi-quota-fill {
  height: 100%;
  border-radius: 99px;
  background: linear-gradient(90deg, #52d4a3, #e0ba7b);
  transition: width 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}

.napi-quota-ticks {
  margin-top: 7px;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 5px;
  font-size: 10px;
  color: var(--lb-dark-muted);
}

.napi-quota-ticks .is-hit {
  color: #8ee5c2;
}

.napi-conduit {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.napi-pipe-svg {
  width: 116px;
  height: 360px;
}

.napi-packet-chip {
  margin-top: -12px;
  padding: 4px 8px;
  border-radius: 5px;
  background: #13231d;
  border: 1px solid rgba(82, 212, 163, 0.35);
  color: #9be2c3;
  font-size: 9.5px;
  text-align: center;
  max-width: 114px;
  line-height: 1.3;
}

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
  background: rgba(82, 212, 163, 0.16);
  color: var(--lb-emerald-bright);
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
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

.napi-evidence-pip {
  position: absolute;
  right: 12px;
  bottom: 12px;
  width: 214px;
  border-radius: 8px;
  background: rgba(14, 26, 22, 0.94);
  border: 1px solid rgba(82, 212, 163, 0.45);
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.45);
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.napi-evidence-pip img {
  width: 100%;
  height: 84px;
  object-fit: cover;
  object-position: top center;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.pip-meta {
  display: flex;
  flex-direction: column;
  gap: 1px;
  font-size: 9.5px;
  color: var(--lb-dark-soft);
}

.pip-meta .lb-mono {
  color: var(--lb-emerald-bright);
  font-weight: 600;
}

.napi-job-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.napi-tech-note {
  font-size: 12.5px;
  color: var(--lb-dark-soft);
}

/* ==================== COMPACT MOBILE API FLOW (11.2) ==================== */
.napi-mob {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.napi-mob-head .lb-lead {
  font-size: 13.5px;
  margin-top: 6px;
}

.napi-mob-steps {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.napi-mob-step {
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--lb-obsidian-card);
  border: 1px solid var(--lb-dark-rule);
}

.ms-tag {
  display: inline-block;
  font-size: 10.5px;
  font-weight: 700;
  margin-bottom: 4px;
}

.ms-tag.is-ok {
  color: var(--lb-emerald-bright);
}

.ms-tag.is-warn {
  color: var(--lb-brass-bright);
}

.napi-mob-step p {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--lb-dark-soft);
}

.napi-mob-step strong {
  color: #ffffff;
}
</style>
