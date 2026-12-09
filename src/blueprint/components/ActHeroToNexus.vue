<script setup lang="ts">
import { computed, ref, type CSSProperties } from 'vue'
import { bpAsset, PRODUCTS_SUMMARY } from '../data'
import { easeInOutCubic, easeOutCubic, lerp, segment, useStickyProgress } from '../useScrollProgress'

const trackRef = ref<HTMLElement | null>(null)
const { progress, reducedMotion, isCompact } = useStickyProgress(trackRef, { staticFallback: 0 })

const isStatic = computed(() => reducedMotion.value || isCompact.value)

// Scroll choreography phases (0..1):
// 0.00 - 0.14 : Hero fully visible at rest (scrollY = 0)
// 0.10 - 0.42 : Hero masthead lifts out; NewCrisp & FlowOps exit; Nexus window moves & scales to center-stage
// 0.36 - 0.78 : Act 02a header appears; Electron unfolds left, Android unfolds right with architectural braces
// 0.78 - 1.00 : Multi-platform composition rests cleanly before transitioning to Act 02b API Stage

const heroFade = computed(() => {
  if (isStatic.value) return 0
  return easeInOutCubic(segment(progress.value, 0.06, 0.32))
})

const morphT = computed(() => {
  if (isStatic.value) return 0
  return easeInOutCubic(segment(progress.value, 0.10, 0.56))
})

const multiT = computed(() => {
  if (isStatic.value) return 1
  return easeOutCubic(segment(progress.value, 0.44, 0.84))
})

const meridianDraw = computed(() => {
  if (isStatic.value) return 1
  return easeOutCubic(segment(progress.value, 0.04, 0.90))
})

// Continuous shared-element transform for the live Nexus window
// Starts on left-primary workbench slot (x: 0%, y: 0%, scale: 1)
// Glides smoothly to center-focal stage of Act 02a with zero overlap against Electron (left) or Android (right)
const nexusSharedStyle = computed(() => {
  if (isStatic.value) return {}
  const t = morphT.value
  const tx = lerp(0, 44.5, t)
  const ty = lerp(0, -8.5, t)
  const sc = lerp(1, 0.85, t)
  return {
    transform: `translate3d(${tx}%, ${ty}%, 0) scale(${sc})`,
    transformOrigin: 'left top',
    zIndex: 12,
  }
})

const crispExitStyle = computed<CSSProperties>(() => {
  if (isStatic.value) return {}
  const t = easeInOutCubic(segment(progress.value, 0.08, 0.42))
  return {
    transform: `translate3d(${lerp(0, 140, t)}px, ${lerp(0, -48, t)}px, 0) scale(${lerp(1, 0.88, t)})`,
    opacity: 1 - t,
    pointerEvents: t > 0.6 ? 'none' : 'auto',
  }
})

const flowExitStyle = computed<CSSProperties>(() => {
  if (isStatic.value) return {}
  const t = easeInOutCubic(segment(progress.value, 0.10, 0.44))
  return {
    transform: `translate3d(${lerp(0, 160, t)}px, ${lerp(0, 72, t)}px, 0) scale(${lerp(1, 0.88, t)})`,
    opacity: 1 - t,
    pointerEvents: t > 0.6 ? 'none' : 'auto',
  }
})

const heroTextStyle = computed<CSSProperties>(() => {
  if (isStatic.value) return {}
  const t = heroFade.value
  return {
    transform: `translate3d(0, ${lerp(0, -56, t)}px, 0)`,
    opacity: 1 - t,
    pointerEvents: t > 0.5 ? 'none' : 'auto',
  }
})

const multiHeaderStyle = computed<CSSProperties>(() => {
  if (isStatic.value) return {}
  const t = easeOutCubic(segment(progress.value, 0.34, 0.60))
  return {
    transform: `translate3d(0, ${lerp(36, 0, t)}px, 0)`,
    opacity: t,
    pointerEvents: t < 0.3 ? 'none' : 'auto',
  }
})

const electronStyle = computed(() => {
  if (isStatic.value) return {}
  const t = multiT.value
  return {
    transform: `translate3d(${lerp(88, 0, t)}px, ${lerp(24, 0, t)}px, 0) scale(${lerp(0.86, 1, t)})`,
    opacity: String(t),
  }
})

const androidStyle = computed(() => {
  if (isStatic.value) return {}
  const t = easeOutCubic(segment(progress.value, 0.50, 0.88))
  return {
    transform: `translate3d(${lerp(-78, 0, t)}px, ${lerp(30, 0, t)}px, 0) scale(${lerp(0.86, 1, t)})`,
    opacity: String(t),
  }
})

const calloutsOpacity = computed(() => {
  if (isStatic.value) return 1
  return easeOutCubic(segment(progress.value, 0.64, 0.92))
})

const nexusProduct = PRODUCTS_SUMMARY[0]
const crispProduct = PRODUCTS_SUMMARY[1]
const flowProduct = PRODUCTS_SUMMARY[2]
</script>

<template>
  <section id="act-overview" ref="trackRef" class="h2n-track lb-paper-grid" :class="{ 'is-static': isStatic }">
    <div class="h2n-sticky">
      <!-- Continuous Architectural Meridian SVG threading Hero -> Act 02a -->
      <svg class="h2n-meridian" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
        <path
          d="M 52 0 L 52 380 C 52 440 120 440 160 490 L 160 900"
          fill="none"
          stroke="rgba(99, 141, 120, 0.22)"
          stroke-width="1.5"
        />
        <path
          d="M 52 0 L 52 380 C 52 440 120 440 160 490 L 160 900"
          fill="none"
          stroke="#638D78"
          stroke-width="1.75"
          stroke-dasharray="1100"
          :stroke-dashoffset="Math.round((1 - meridianDraw) * 1100)"
        />
        <circle cx="52" cy="112" r="4.5" fill="#F6F4EC" stroke="#638D78" stroke-width="1.75" />
        <circle cx="160" cy="610" r="4.5" fill="#F6F4EC" stroke="#638D78" stroke-width="1.75" :opacity="0.3 + multiT * 0.7" />
      </svg>

      <div class="lb-shell h2n-stage">
        <!-- ==================== ACT 01 MASTHEAD (IMMEDIATELY VISIBLE AT Y=0) ==================== -->
        <header class="h2n-hero-head" :style="heroTextStyle">
          <div class="h2n-hero-left">
            <div class="h2n-meta-row">
              <span class="lb-kicker">ACT 01 / LIVING BLUEPRINT</span>
              <span class="h2n-role-pill">简小淼 · Java 后端与全栈开发实习</span>
            </div>
            <h1 class="h2n-title lb-serif">
              <span>让软件运行，</span>
              <span>让系统相连。</span>
            </h1>
          </div>

          <div class="h2n-hero-right">
            <p class="h2n-intro">
              三套独立部署运行的软件系统——<strong>Nexus</strong> 开放 API 平台、<strong>NewCrisp</strong> 实时在线客服与 <strong>FlowOps</strong> 企业工单平台。向下自然滚动，无需点击，即可观察业务状态流转与两条真实跨系统协作链路。
            </p>
            <div class="h2n-product-strip">
              <a href="#act-nexus-api" class="h2n-mini-item">
                <img :src="nexusProduct.mark" alt="Nexus" />
                <div>
                  <strong>Nexus</strong>
                  <span>开发者 API 开放平台</span>
                </div>
              </a>
              <a href="#act-newcrisp" class="h2n-mini-item">
                <img :src="crispProduct.mark" alt="NewCrisp" />
                <div>
                  <strong>NewCrisp</strong>
                  <span>多租户实时在线客服</span>
                </div>
              </a>
              <a href="#act-flowops" class="h2n-mini-item">
                <img :src="flowProduct.mark" alt="FlowOps" />
                <div>
                  <strong>FlowOps</strong>
                  <span>多租户企业工单平台</span>
                </div>
              </a>
            </div>
            <div class="h2n-cta-row">
              <a href="#act-proof" class="lb-nav-btn primary">查看简历与工程证据 ↓</a>
              <a href="https://github.com/jianxiaomiao" target="_blank" rel="noreferrer" class="lb-nav-btn">GitHub 源码 ↗</a>
              <a href="https://nexus.myxiaomiao.com/" target="_blank" rel="noreferrer" class="lb-nav-btn">在线系统 ↗</a>
            </div>
          </div>
        </header>

        <!-- ==================== ACT 02A HEADER (EMERGES AS NEXUS WINDOW EXPANDS) ==================== -->
        <header class="h2n-multi-head" :style="multiHeaderStyle" :aria-hidden="!isStatic && multiT < 0.1">
          <div class="h2n-multi-left">
            <span class="lb-kicker">ACT 02 / NEXUS · MULTI-PLATFORM ARCHITECTURE</span>
            <h2 class="lb-act-h2">一处控制台核心，三端清晰边界</h2>
          </div>
          <div class="h2n-multi-right">
            <p class="lb-lead">
              Web 控制台与 Electron 桌面端<strong>共享同一套 Vue 控制台源码</strong>；Android 移动端（uni-app）复用认证协议与管理 API，保留独立 UI 与触控适配。
            </p>
            <div class="h2n-boundary-pills">
              <span class="lb-chip is-green">Web + Electron · 共享 Vue 源码</span>
              <span class="lb-chip is-brass">Android · 独立 UI / 复用管理 API</span>
            </div>
          </div>
        </header>

        <!-- ==================== SHARED WORKBENCH STAGE (3 WINDOWS -> NEXUS 3-PLATFORM SPREAD) ==================== -->
        <div class="h2n-canvas">
          <!-- Architectural connection SVG for Multi-Platform Spread (Act 02a) -->
          <svg
            v-if="!isStatic"
            class="h2n-multi-svg"
            viewBox="0 0 1280 500"
            preserveAspectRatio="none"
            :style="{ opacity: calloutsOpacity }"
            aria-hidden="true"
          >
            <!-- Solid bracket: Electron <-> Web (Shared Vue Source) -->
            <path
              d="M 332 232 L 386 232"
              fill="none"
              stroke="#2F7D62"
              stroke-width="2.2"
            />
            <circle cx="332" cy="232" r="4" fill="#2F7D62" />
            <circle cx="386" cy="232" r="4" fill="#2F7D62" />

            <!-- Dashed protocol link: Web <-> Android (Shared API, Separate UI) -->
            <path
              d="M 944 232 L 1018 232"
              fill="none"
              stroke="#B88A48"
              stroke-width="2.2"
              stroke-dasharray="6 5"
            />
            <circle cx="944" cy="232" r="4" fill="#B88A48" />
            <circle cx="1018" cy="232" r="4" fill="#B88A48" />
          </svg>

          <!-- Electron Desktop Wing (unfolds left of Nexus Web window in Act 02a) -->
          <figure class="h2n-wing-electron" :style="electronStyle">
            <div class="lb-win">
              <div class="lb-win-bar">
                <div class="lb-win-dots"><span /><span /><span /></div>
                <span class="lb-win-title">
                  <img :src="nexusProduct.mark" alt="" />
                  Nexus Desktop · Electron
                </span>
                <span class="lb-win-provenance">历史实拍</span>
              </div>
              <div class="h2n-win-img-wrap">
                <img :src="bpAsset('nx-electron.png')" alt="Nexus Electron 桌面客户端界面" />
              </div>
            </div>
            <figcaption class="h2n-wing-cap">
              <span class="cap-badge is-green">共享 Vue 控制台源码</span>
              <span>桌面窗口封装与本地恢复体验</span>
            </figcaption>
          </figure>

          <!-- SHARED ELEMENT: NEXUS PRIMARY WINDOW (Hero Focal -> Act 02a Web Centerpiece) -->
          <figure class="h2n-win-nexus" :style="nexusSharedStyle">
            <div class="lb-win h2n-nexus-frame">
              <div class="lb-win-bar">
                <div class="lb-win-dots"><span /><span /><span /></div>
                <span class="lb-win-title">
                  <img :src="nexusProduct.mark" alt="" />
                  nexus.myxiaomiao.com · Web Console
                </span>
                <span class="lb-win-provenance">本轮实拍 · Applications</span>
              </div>
              <div class="h2n-win-img-wrap">
                <img :src="nexusProduct.windowImg" alt="Nexus Web 控制台应用与共享配额列表" />
              </div>
            </div>
            <figcaption class="h2n-focal-bar">
              <div class="h2n-focal-id">
                <img :src="nexusProduct.mark" alt="" />
                <strong>Nexus</strong>
                <span class="lb-mono">Web 控制台 · 共享配额 0 / 1000</span>
              </div>
              <span class="h2n-focal-hint lb-mono">
                {{ !isStatic && morphT > 0.4 ? '核心 Web 控制台 · 承接多端与 API 调试' : '01 / 焦点窗口 · 随滚动展开多端架构 ↓' }}
              </span>
            </figcaption>
          </figure>

          <!-- Android Vertical Phone Wing (unfolds right of Nexus Web window in Act 02a) -->
          <figure class="h2n-wing-android" :style="androidStyle">
            <div class="h2n-phone-chassis">
              <div class="h2n-phone-notch" aria-hidden="true" />
              <div class="h2n-phone-screen">
                <img :src="bpAsset('nx-android.png')" alt="Nexus uni-app Android 真机配额管理竖屏界面" />
              </div>
            </div>
            <figcaption class="h2n-wing-cap is-right">
              <span class="cap-badge is-brass">独立 UI · 复用管理 API</span>
              <span>uni-app Android 真机竖屏（配额 4/1000）</span>
            </figcaption>
          </figure>

          <!-- HERO SIBLING WINDOW 2: NEWCRISP (Visible at Y=0, recedes cleanly on scroll) -->
          <figure class="h2n-win-crisp" :style="crispExitStyle">
            <div class="lb-win">
              <div class="lb-win-bar">
                <div class="lb-win-dots"><span /><span /><span /></div>
                <span class="lb-win-title">
                  <img :src="crispProduct.mark" alt="" />
                  chat.myxiaomiao.com · NewCrisp
                </span>
                <span class="lb-win-provenance">本轮实拍</span>
              </div>
              <div class="h2n-win-img-wrap">
                <img :src="crispProduct.windowImg" alt="NewCrisp 实时客服工作台" />
              </div>
            </div>
            <figcaption class="h2n-sibling-cap">
              <strong>NewCrisp</strong>
              <span>多租户实时在线客服 · WebSocket</span>
            </figcaption>
          </figure>

          <!-- HERO SIBLING WINDOW 3: FLOWOPS (Visible at Y=0, recedes cleanly on scroll) -->
          <figure class="h2n-win-flow" :style="flowExitStyle">
            <div class="lb-win">
              <div class="lb-win-bar">
                <div class="lb-win-dots"><span /><span /><span /></div>
                <span class="lb-win-title">
                  <img :src="flowProduct.mark" alt="" />
                  flowops.myxiaomiao.com · FlowOps
                </span>
                <span class="lb-win-provenance">矩阵历史实拍</span>
              </div>
              <div class="h2n-win-img-wrap">
                <img :src="flowProduct.windowImg" alt="FlowOps 多租户工单中心" />
              </div>
            </div>
            <figcaption class="h2n-sibling-cap">
              <strong>FlowOps</strong>
              <span>多租户企业工单 · 状态机与 Outbox</span>
            </figcaption>
          </figure>
        </div>

        <!-- Subtle scroll cue at rest (Y=0) -->
        <div v-if="!isStatic" class="h2n-scroll-cue lb-mono" :style="{ opacity: 1 - heroFade * 1.4 }">
          <span>SCROLL TO EXPAND BLUEPRINT</span>
          <span class="h2n-cue-arrow">↓</span>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.h2n-track {
  position: relative;
  height: 245vh;
  padding-top: var(--lb-nav-h);
}

.h2n-track.is-static {
  height: auto;
  padding-bottom: 56px;
}

.h2n-sticky {
  position: sticky;
  top: var(--lb-nav-h);
  height: calc(100vh - var(--lb-nav-h));
  min-height: 760px;
  max-height: 980px;
  overflow: hidden;
  display: flex;
  align-items: stretch;
}

.h2n-track.is-static .h2n-sticky {
  position: relative;
  top: 0;
  height: auto;
  min-height: 0;
  max-height: none;
  overflow: visible;
}

.h2n-meridian {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
}

.h2n-stage {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  padding-top: clamp(20px, 2.6vh, 34px);
  padding-bottom: 20px;
}

/* Act 01 Hero Masthead — Asymmetric Editorial Grid */
.h2n-hero-head {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.95fr);
  gap: clamp(20px, 3vw, 48px);
  align-items: end;
  padding-bottom: clamp(16px, 2.2vh, 26px);
  border-bottom: 1px solid var(--lb-rule);
  will-change: transform, opacity;
}

.h2n-meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
  margin-bottom: 10px;
}

.h2n-role-pill {
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 600;
  background: rgba(38, 61, 52, 0.08);
  color: var(--lb-ink);
  border: 1px solid rgba(38, 61, 52, 0.14);
}

.h2n-title {
  margin: 0;
  font-size: clamp(54px, 5.6vw, 88px);
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: -0.025em;
  color: var(--lb-ink);
  display: flex;
  flex-direction: column;
}

.h2n-intro {
  margin: 0 0 14px;
  font-size: 15px;
  line-height: 1.62;
  color: var(--lb-ink-soft);
}

.h2n-intro strong {
  color: var(--lb-ink);
  font-weight: 700;
}

.h2n-product-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 14px;
}

.h2n-mini-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(252, 251, 247, 0.85);
  border: 1px solid var(--lb-rule);
  transition: border-color 0.2s ease, transform 0.2s ease;
}

.h2n-mini-item:hover {
  border-color: var(--lb-sage);
  transform: translateY(-1px);
}

.h2n-mini-item img {
  width: 22px;
  height: 22px;
  object-fit: contain;
  flex-shrink: 0;
  border-radius: 4px;
}

.h2n-mini-item strong {
  display: block;
  font-size: 13px;
  line-height: 1.2;
  color: var(--lb-ink);
}

.h2n-mini-item span {
  display: block;
  font-size: 11px;
  line-height: 1.3;
  color: var(--lb-ink-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.h2n-cta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* Act 02a Multi-Platform Header (Overlaid in same top zone on scroll) */
.h2n-multi-head {
  position: absolute;
  top: clamp(20px, 2.6vh, 34px);
  left: clamp(16px, 3vw, 40px);
  right: clamp(16px, 3vw, 40px);
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: clamp(20px, 3vw, 48px);
  align-items: end;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--lb-rule);
  will-change: transform, opacity;
}

.h2n-multi-head .lb-act-h2 {
  font-size: clamp(34px, 3.6vw, 52px);
}

.h2n-multi-head .lb-lead {
  margin: 0 0 12px;
  font-size: 15px;
}

.h2n-boundary-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* Shared Spatial Canvas */
.h2n-canvas {
  position: relative;
  flex: 1;
  margin-top: clamp(18px, 2.2vh, 28px);
  min-height: 440px;
}

.h2n-multi-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 4;
}

.h2n-win-img-wrap {
  width: 100%;
  background: #f8f9f5;
  overflow: hidden;
}

.h2n-win-img-wrap img {
  width: 100%;
  height: auto;
  display: block;
}

/* Primary Shared Nexus Window */
.h2n-win-nexus {
  position: absolute;
  left: 0;
  top: 22px;
  width: 51%;
  margin: 0;
  will-change: transform;
}

.h2n-nexus-frame {
  box-shadow:
    0 26px 56px rgba(20, 38, 31, 0.14),
    0 4px 12px rgba(20, 38, 31, 0.06);
}

.h2n-focal-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
  padding-inline: 2px;
}

.h2n-focal-id {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.h2n-focal-id img {
  width: 18px;
  height: 18px;
  object-fit: contain;
}

.h2n-focal-id span {
  font-size: 11.5px;
  color: var(--lb-ink-muted);
}

.h2n-focal-hint {
  font-size: 11px;
  color: var(--lb-sage);
}

/* Hero Sibling Windows (NewCrisp upper-right, FlowOps lower-right) */
.h2n-win-crisp {
  position: absolute;
  right: 7%;
  top: 0;
  width: 39%;
  margin: 0;
  z-index: 9;
  will-change: transform, opacity;
}

.h2n-win-flow {
  position: absolute;
  right: 0;
  bottom: 8px;
  width: 36%;
  margin: 0;
  z-index: 10;
  will-change: transform, opacity;
}

.h2n-sibling-cap {
  margin-top: 6px;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--lb-ink-soft);
}

.h2n-sibling-cap strong {
  color: var(--lb-ink);
  font-size: 13px;
}

/* Act 02a Multi-Platform Wings */
.h2n-wing-electron {
  position: absolute;
  left: 0;
  top: 72px;
  width: 26%;
  margin: 0;
  z-index: 11;
  will-change: transform, opacity;
}

.h2n-wing-android {
  position: absolute;
  right: 0;
  top: 2px;
  width: 19%;
  max-width: 236px;
  margin: 0;
  z-index: 13;
  display: flex;
  flex-direction: column;
  align-items: center;
  will-change: transform, opacity;
}

.h2n-phone-chassis {
  position: relative;
  width: 100%;
  border-radius: 26px;
  padding: 9px;
  background: #1b2823;
  box-shadow:
    0 24px 48px rgba(16, 30, 24, 0.24),
    inset 0 0 0 1.5px rgba(255, 255, 255, 0.14);
}

.h2n-phone-notch {
  width: 54px;
  height: 4px;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.2);
  margin: 2px auto 8px;
}

.h2n-phone-screen {
  border-radius: 17px;
  overflow: hidden;
  background: #faf9f4;
  padding-top: 8px;
  aspect-ratio: 9 / 17;
}

.h2n-phone-screen img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: top center;
}

.h2n-wing-cap {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: var(--lb-ink-soft);
}

.h2n-wing-cap.is-right {
  align-items: center;
  text-align: center;
}

.cap-badge {
  display: inline-flex;
  align-self: flex-start;
  padding: 2px 8px;
  border-radius: 4px;
  font-family: var(--lb-mono);
  font-size: 10.5px;
  font-weight: 600;
}

.h2n-wing-cap.is-right .cap-badge {
  align-self: center;
}

.cap-badge.is-green {
  background: rgba(47, 125, 98, 0.12);
  color: #1f644c;
  border: 1px solid rgba(47, 125, 98, 0.3);
}

.cap-badge.is-brass {
  background: rgba(184, 138, 72, 0.14);
  color: #7a5620;
  border: 1px solid rgba(184, 138, 72, 0.35);
}

.h2n-scroll-cue {
  position: absolute;
  left: 50%;
  bottom: 10px;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 10.5px;
  letter-spacing: 0.16em;
  color: var(--lb-ink-muted);
  pointer-events: none;
}

/* ==================== COMPACT / REDUCED-MOTION STATIC LAYOUT ==================== */
.h2n-track.is-static .h2n-meridian {
  display: none;
}

.h2n-track.is-static .h2n-hero-head {
  grid-template-columns: 1fr;
  gap: 18px;
}

.h2n-track.is-static .h2n-title {
  font-size: clamp(40px, 10vw, 60px);
}

.h2n-track.is-static .h2n-product-strip {
  grid-template-columns: 1fr;
}

.h2n-track.is-static .h2n-multi-head {
  position: relative;
  top: 0;
  left: 0;
  right: 0;
  margin-top: 36px;
  grid-template-columns: 1fr;
  gap: 12px;
}

.h2n-track.is-static .h2n-canvas {
  display: grid;
  grid-template-columns: 1fr;
  gap: 20px;
  min-height: 0;
}

.h2n-track.is-static .h2n-win-nexus,
.h2n-track.is-static .h2n-win-crisp,
.h2n-track.is-static .h2n-win-flow,
.h2n-track.is-static .h2n-wing-electron,
.h2n-track.is-static .h2n-wing-android {
  position: relative;
  left: auto;
  right: auto;
  top: auto;
  bottom: auto;
  width: 100%;
  max-width: none;
  transform: none !important;
  opacity: 1 !important;
}

.h2n-track.is-static .h2n-wing-android {
  max-width: 260px;
  margin-inline: auto;
}
</style>
