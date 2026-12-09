<script setup lang="ts">
import { computed, ref, type CSSProperties } from 'vue'
import { bpAsset, PRODUCTS_SUMMARY } from '../data'
import { easeInOutCubic, easeOutCubic, lerp, segment, useStickyProgress } from '../useScrollProgress'

const trackRef = ref<HTMLElement | null>(null)
const { progress, reducedMotion, isCompact, shortViewport } = useStickyProgress(trackRef, { staticFallback: 0 })

const isStatic = computed(() => reducedMotion.value || isCompact.value || shortViewport.value)
const showResumePanel = ref(false)

// Scroll choreography phases (0..1):
// 0.00 - 0.12 : Hero fully legible at scrollY = 0
// 0.08 - 0.44 : Hero masthead lifts; NewCrisp & FlowOps exit cleanly; Nexus window moves & scales to center
// 0.40 - 0.84 : Act 02a header settles; Electron unfolds LEFT (zero overlap!), Android unfolds RIGHT
// 0.84 - 1.00 : Multi-platform spread rests cleanly before entering Act 02b API Theater

const heroFade = computed(() => {
  if (isStatic.value) return 0
  return easeInOutCubic(segment(progress.value, 0.06, 0.30))
})

const morphT = computed(() => {
  if (isStatic.value) return 0
  return easeInOutCubic(segment(progress.value, 0.09, 0.54))
})

const multiT = computed(() => {
  if (isStatic.value) return 1
  return easeOutCubic(segment(progress.value, 0.42, 0.82))
})

const meridianDraw = computed(() => {
  if (isStatic.value) return 1
  return easeOutCubic(segment(progress.value, 0.03, 0.90))
})

// Continuous shared-element transform for the live Nexus window
// Desktop canvas width 100%: Nexus starts left:0, width:49%
// At morphT=1: translates right so left edge sits cleanly at ~31%, scaled to 0.84 (width ~41.2%)
// Leaving 0%..28% completely clear for Electron and 76%..100% completely clear for Android!
const nexusSharedStyle = computed<CSSProperties>(() => {
  if (isStatic.value) return {}
  const t = morphT.value
  const tx = lerp(0, 62.5, t)
  const ty = lerp(0, -4.5, t)
  const sc = lerp(1, 0.84, t)
  return {
    transform: `translate3d(${tx}%, ${ty}%, 0) scale(${sc})`,
    transformOrigin: 'left top',
    zIndex: 12,
  }
})

const crispExitStyle = computed<CSSProperties>(() => {
  if (isStatic.value) return {}
  const t = easeInOutCubic(segment(progress.value, 0.07, 0.40))
  return {
    transform: `translate3d(${lerp(0, 150, t)}px, ${lerp(0, -42, t)}px, 0) scale(${lerp(1, 0.88, t)})`,
    opacity: 1 - t,
    pointerEvents: t > 0.55 ? 'none' : 'auto',
  }
})

const flowExitStyle = computed<CSSProperties>(() => {
  if (isStatic.value) return {}
  const t = easeInOutCubic(segment(progress.value, 0.09, 0.42))
  return {
    transform: `translate3d(${lerp(0, 165, t)}px, ${lerp(0, 68, t)}px, 0) scale(${lerp(1, 0.88, t)})`,
    opacity: 1 - t,
    pointerEvents: t > 0.55 ? 'none' : 'auto',
  }
})

const heroTextStyle = computed<CSSProperties>(() => {
  if (isStatic.value) return {}
  const t = heroFade.value
  return {
    transform: `translate3d(0, ${lerp(0, -52, t)}px, 0)`,
    opacity: 1 - t,
    pointerEvents: t > 0.5 ? 'none' : 'auto',
  }
})

const multiHeaderStyle = computed<CSSProperties>(() => {
  if (isStatic.value) return {}
  const t = easeOutCubic(segment(progress.value, 0.34, 0.58))
  return {
    transform: `translate3d(0, ${lerp(32, 0, t)}px, 0)`,
    opacity: t,
    pointerEvents: t < 0.3 ? 'none' : 'auto',
  }
})

const electronStyle = computed<CSSProperties>(() => {
  if (isStatic.value) return {}
  const t = multiT.value
  return {
    transform: `translate3d(${lerp(64, 0, t)}px, ${lerp(20, 0, t)}px, 0) scale(${lerp(0.88, 1, t)})`,
    opacity: t,
  }
})

const androidStyle = computed<CSSProperties>(() => {
  if (isStatic.value) return {}
  const t = easeOutCubic(segment(progress.value, 0.48, 0.86))
  return {
    transform: `translate3d(${lerp(-60, 0, t)}px, ${lerp(24, 0, t)}px, 0) scale(${lerp(0.88, 1, t)})`,
    opacity: t,
  }
})

const calloutsOpacity = computed(() => {
  if (isStatic.value) return 1
  return easeOutCubic(segment(progress.value, 0.62, 0.90))
})

const nexusProduct = PRODUCTS_SUMMARY[0]
const crispProduct = PRODUCTS_SUMMARY[1]
const flowProduct = PRODUCTS_SUMMARY[2]
</script>

<template>
  <section id="act-overview" ref="trackRef" class="h2n-track lb-bg-hero" :class="{ 'is-static': isStatic, 'is-mobile': isCompact }">
    <!-- ==================== DEDICATED COMPACT MOBILE EXPERIENCE (< 960px) ==================== -->
    <div v-if="isCompact" class="lb-shell h2n-mob">
      <header class="mob-hero">
        <div class="mob-identity">
          <span class="lb-kicker">简小淼 · 个人工程项目集</span>
          <span class="mob-role-tag">Java 后端与全栈开发实习</span>
        </div>
        <h1 class="mob-title lb-serif">让软件运行，<br />让系统相连。</h1>
        <p class="mob-bio">
          三套软件的前后端工程作品，包含真实业务实拍与跨系统集成验收记录。
        </p>

        <!-- Primary Resume CTA + Secondary Links -->
        <div class="mob-cta-row">
          <a href="#resume-dossier" class="lb-nav-btn primary">查看双方向简历 ↓</a>
          <a href="#act-proof" class="lb-nav-btn">工程证据</a>
          <a href="https://github.com/jianxiaomiao" target="_blank" rel="noreferrer" class="lb-nav-btn">GitHub ↗</a>
        </div>
      </header>

      <!-- Compact Product List WITH Real UI Thumbnails (visible in first ~1.2 viewports!) -->
      <div class="mob-products">
        <a
          v-for="(p, idx) in PRODUCTS_SUMMARY"
          :key="p.id"
          :href="idx === 0 ? '#act-nexus-api' : idx === 1 ? '#act-newcrisp' : '#act-flowops'"
          class="mob-prod-row"
        >
          <div class="mob-prod-thumb">
            <img :src="p.windowImg" :alt="`${p.name} 真实产品界面`" />
          </div>
          <div class="mob-prod-meta">
            <div class="mob-prod-head">
              <strong>{{ p.name }}</strong>
              <span class="lb-mono">0{{ idx + 1 }}</span>
            </div>
            <span class="mob-prod-role">{{ p.mobileOneLiner }}</span>
          </div>
        </a>
      </div>

      <!-- Compact Mobile Nexus Multi-Platform Block -->
      <div class="mob-multi">
        <div class="mob-multi-head">
          <span class="lb-kicker">02A / NEXUS · 三端边界</span>
          <h2 class="mob-sub-h2 lb-serif">一处控制台核心，三端清晰<span class="h2n-no-break">边界</span></h2>
        </div>
        <div class="lb-win">
          <div class="lb-win-bar">
            <div class="lb-win-dots"><span /><span /><span /></div>
            <span class="lb-win-title">Nexus Web Console</span>
            <span class="lb-win-provenance">本轮实拍</span>
          </div>
          <img :src="nexusProduct.windowImg" alt="Nexus Web 控制台" />
        </div>
        <div class="mob-multi-pair">
          <div class="mob-mini-card">
            <img loading="lazy" decoding="async" :src="bpAsset('nx-electron.webp')" alt="Nexus Electron 桌面端" />
            <span class="cap-badge is-green">Electron · 共享 Vue 源码</span>
          </div>
          <div class="mob-mini-card">
            <img loading="lazy" decoding="async" :src="bpAsset('nx-android.webp')" alt="Nexus Android 竖屏端" class="is-portrait" />
            <span class="cap-badge is-brass">Android · 独立 UI / 复用 API</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== DESKTOP & REDUCED-MOTION EXPERIENCE ==================== -->
    <div v-else class="h2n-sticky">
      <!-- Continuous Architectural Meridian SVG (turns horizontally around focal windows) -->
      <svg class="h2n-meridian" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
        <path
          d="M 46 0 L 46 310 L 18 310 L 18 650 L 720 650 L 720 900"
          fill="none"
          stroke="rgba(99, 141, 120, 0.2)"
          stroke-width="1.4"
        />
        <path
          d="M 46 0 L 46 310 L 18 310 L 18 650 L 720 650 L 720 900"
          fill="none"
          stroke="#638D78"
          stroke-width="1.75"
          stroke-dasharray="2200"
          :stroke-dashoffset="Math.round((1 - meridianDraw) * 2200)"
        />
        <circle cx="46" cy="96" r="4.5" fill="#F6F4EC" stroke="#638D78" stroke-width="1.75" />
        <circle cx="18" cy="480" r="4" fill="#F6F4EC" stroke="#638D78" stroke-width="1.6" :opacity="0.3 + morphT * 0.7" />
        <circle cx="720" cy="868" r="4.5" fill="#F6F4EC" stroke="#638D78" stroke-width="1.75" :opacity="0.2 + multiT * 0.8" />
      </svg>

      <div class="lb-shell h2n-stage">
        <!-- ==================== ACT 01 MASTHEAD (IMMEDIATELY VISIBLE AT Y=0) ==================== -->
        <header class="h2n-hero-head" :style="heroTextStyle" :inert="!isStatic && heroFade > 0.5">
          <div class="h2n-hero-left">
            <div class="h2n-meta-row">
              <span class="lb-kicker">简小淼 · 个人工程项目集</span>
              <span class="h2n-role-pill">软件工程 · 求职 Java 后端与全栈开发实习</span>
            </div>
            <h1 class="h2n-title lb-serif">
              <span>让软件运行，</span>
              <span>让系统相连。</span>
            </h1>
            <p class="h2n-author-line">
              简小淼的三套软件工程作品，已留存隔离业务实拍与跨系统集成验收记录。
            </p>
          </div>

          <div class="h2n-hero-right">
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

            <!-- Clear Recruiter CTA Hierarchy (5.2): Resume primary, Evidence / GitHub / Live secondary -->
            <div class="h2n-cta-row">
              <button
                type="button"
                class="lb-nav-btn primary"
                :aria-expanded="showResumePanel"
                @click="showResumePanel = !showResumePanel"
              >
                <span>查看简历（后端 / 全栈）</span>
                <span class="lb-mono">{{ showResumePanel ? '−' : '▾' }}</span>
              </button>
              <a href="#act-proof" class="lb-nav-btn">工程证据 ↓</a>
              <a href="https://github.com/jianxiaomiao" target="_blank" rel="noreferrer" class="lb-nav-btn">GitHub ↗</a>
              <a href="https://nexus.myxiaomiao.com/" target="_blank" rel="noreferrer" class="lb-nav-btn">在线演示 ↗</a>
            </div>

            <!-- Explicit Honest Resume Switcher (no fake download links!) -->
            <div v-if="showResumePanel" class="h2n-resume-pop">
              <div class="rp-item">
                <div>
                  <strong>Java 后端实习简历（V2.1）</strong>
                  <span>聚焦索引优化、Redis 降级、并发合并、Outbox 与分布式状态机 · 公开 PDF 待接入</span>
                </div>
                <a href="#resume-dossier" class="lb-nav-btn" @click="showResumePanel = false">查看定位 ↓</a>
              </div>
              <div class="rp-item">
                <div>
                  <strong>Java 全栈开发简历（V1.0）</strong>
                  <span>覆盖 Spring Boot、Vue 3、Electron、uni-app、WebSocket 与 Three.js · 公开 PDF 待接入</span>
                </div>
                <a href="https://myxiaomiao.com/" target="_blank" rel="noreferrer" class="lb-nav-btn">求职主页 ↗</a>
              </div>
            </div>
          </div>
        </header>

        <!-- ==================== ACT 02A HEADER (EMERGES AS NEXUS WINDOW EXPANDS) ==================== -->
        <header class="h2n-multi-head" :style="multiHeaderStyle" :aria-hidden="!isStatic && multiT < 0.1">
          <div class="h2n-multi-left">
            <span class="lb-kicker">ACT 02A / NEXUS · MULTI-PLATFORM ARCHITECTURE</span>
            <h2 class="lb-act-h2">一处控制台核心，三端清晰<span class="h2n-no-break">边界</span></h2>
          </div>
          <div class="h2n-multi-right">
            <p class="lb-lead">
              Web 控制台与 Electron 桌面端<strong>共享同一套 Vue 控制台源码</strong>；Android 移动端（uni-app）复用认证协议与管理 API，独立实现移动端 UI 与触控适配。
            </p>
            <div class="h2n-boundary-pills">
              <span class="lb-chip is-green">Web + Electron · 共享 Vue 源码</span>
              <span class="lb-chip is-brass">Android · 独立 UI / 复用管理 API</span>
            </div>
          </div>
        </header>

        <!-- ==================== SHARED WORKBENCH STAGE ==================== -->
        <div class="h2n-canvas">
          <!-- Architectural connection SVG for Multi-Platform Spread (Act 02a) -->
          <svg
            v-if="!isStatic"
            class="h2n-multi-svg"
            viewBox="0 0 1280 480"
            preserveAspectRatio="none"
            :style="{ opacity: calloutsOpacity }"
            aria-hidden="true"
          >
            <!-- Solid bracket: Electron (right edge ~346) <-> Web (left edge ~392) -->
            <line x1="344" y1="224" x2="394" y2="224" stroke="#2F7D62" stroke-width="2.2" />
            <circle cx="344" cy="224" r="4" fill="#2F7D62" />
            <circle cx="394" cy="224" r="4" fill="#2F7D62" />

            <!-- Dashed protocol link: Web (right edge ~922) <-> Android (left edge ~1018) -->
            <line x1="922" y1="224" x2="1018" y2="224" stroke="#B58643" stroke-width="2.2" stroke-dasharray="6 5" />
            <circle cx="922" cy="224" r="4" fill="#B58643" />
            <circle cx="1018" cy="224" r="4" fill="#B58643" />
            <text x="970" y="210" text-anchor="middle" fill="#8A6126" font-size="10" font-family="Menlo, monospace" font-weight="600">REST API</text>
          </svg>

          <!-- Electron Desktop Wing (LEFT: 0%..26.5%, ZERO overlap with Web!) -->
          <figure class="h2n-wing-electron" :style="electronStyle">
            <div class="lb-win">
              <div class="lb-win-bar">
                <div class="lb-win-dots"><span /><span /><span /></div>
                <span class="lb-win-title">
                  <img :src="nexusProduct.mark" alt="" />
                  Desktop · Electron
                </span>
                <span class="lb-win-provenance">历史实拍</span>
              </div>
              <div class="h2n-win-img-wrap">
                <img loading="lazy" decoding="async" :src="bpAsset('nx-electron.webp')" alt="Nexus Electron 桌面客户端界面" />
              </div>
            </div>
            <figcaption class="h2n-wing-cap">
              <span class="cap-badge is-green">共享 Vue 控制台源码</span>
              <span>桌面窗口封装与本地会话恢复</span>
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
                <strong>Nexus</strong>
                <span class="lb-mono">开发者 API 开放平台 · 共享配额 0 / 1000</span>
              </div>
              <span class="h2n-focal-hint lb-mono">
                {{ !isStatic && morphT > 0.4 ? 'Web 控制台核心 · 向下进入 API 调试舞台 ↓' : '01 / 焦点窗口 · 随滚动展开多端架构 ↓' }}
              </span>
            </figcaption>
          </figure>

          <!-- Android Vertical Phone Wing (RIGHT: slimmer frame, unclipped top!) -->
          <figure class="h2n-wing-android" :style="androidStyle">
            <div class="h2n-phone-chassis">
              <div class="h2n-phone-status lb-mono" aria-hidden="true">
                <span>9:41</span>
                <span class="pill" />
                <span>5G</span>
              </div>
              <div class="h2n-phone-screen">
                <img loading="lazy" decoding="async" :src="bpAsset('nx-android.webp')" alt="Nexus uni-app Android 真机配额管理竖屏界面" />
              </div>
            </div>
            <figcaption class="h2n-wing-cap is-right">
              <span class="cap-badge is-brass">独立 UI · 复用管理 API</span>
              <span>uni-app Android 真机（配额 4/1000）</span>
            </figcaption>
          </figure>

          <!-- HERO SIBLING WINDOW 2: NEWCRISP (Clear vertical spacing, minimal overlap) -->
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

          <!-- HERO SIBLING WINDOW 3: FLOWOPS (Clean unredacted real Ticket Center!) -->
          <figure class="h2n-win-flow" :style="flowExitStyle">
            <div class="lb-win">
              <div class="lb-win-bar">
                <div class="lb-win-dots"><span /><span /><span /></div>
                <span class="lb-win-title">
                  <img :src="flowProduct.mark" alt="" />
                  flowops.myxiaomiao.com · FlowOps
                </span>
                <span class="lb-win-provenance">ECS 历史实拍</span>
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

        <div v-if="!isStatic" class="h2n-scroll-cue lb-mono" :style="{ opacity: Math.max(0, 1 - heroFade * 1.5) }">
          <span>SCROLL TO EXPAND BLUEPRINT</span>
          <span>↓</span>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.h2n-track {
  position: relative;
  height: 240vh;
  padding-top: var(--lb-nav-h);
}

.h2n-track.is-static {
  height: auto;
  padding-bottom: 40px;
}

.h2n-sticky {
  position: sticky;
  top: var(--lb-nav-h);
  height: calc(100vh - var(--lb-nav-h));
  min-height: 756px;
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
  padding-top: clamp(18px, 2.2vh, 30px);
  padding-bottom: 18px;
}

/* ==================== ACT 01 DESKTOP HERO MASTHEAD ==================== */
.h2n-hero-head {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.98fr);
  gap: clamp(20px, 3vw, 44px);
  align-items: end;
  padding-bottom: clamp(14px, 1.8vh, 22px);
  border-bottom: 1px solid var(--lb-rule);
  will-change: transform, opacity;
  position: relative;
  z-index: 20;
}

.h2n-meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  margin-bottom: 8px;
}

.h2n-role-pill {
  padding: 2.5px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: rgba(38, 61, 52, 0.08);
  color: var(--lb-ink);
  border: 1px solid rgba(38, 61, 52, 0.14);
}

.h2n-title {
  margin: 0;
  font-size: clamp(52px, 5.2vw, 82px);
  font-weight: 700;
  line-height: 1.04;
  letter-spacing: -0.025em;
  color: var(--lb-ink);
  display: flex;
  flex-direction: column;
}

.h2n-author-line {
  margin: 10px 0 0;
  font-size: 14px;
  color: var(--lb-ink-soft);
}

.h2n-hero-right {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.h2n-product-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 9px;
}

.h2n-mini-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(252, 251, 247, 0.9);
  border: 1px solid var(--lb-rule);
  transition: border-color 0.2s ease, transform 0.2s ease;
}

.h2n-mini-item:hover {
  border-color: var(--lb-sage);
  transform: translateY(-1px);
}

.h2n-mini-item img {
  height: 16px;
  width: auto;
  max-width: 48px;
  object-fit: contain;
  flex-shrink: 0;
}

.h2n-mini-item strong {
  display: block;
  font-size: 12.5px;
  line-height: 1.2;
  color: var(--lb-ink);
}

.h2n-mini-item span {
  display: block;
  font-size: 10.5px;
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

.h2n-resume-pop {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 8px);
  padding: 10px 12px;
  border-radius: 10px;
  background: #fcfbf7;
  border: 1px solid var(--lb-rule-strong);
  box-shadow: 0 18px 40px rgba(18, 36, 29, 0.14);
  display: flex;
  flex-direction: column;
  gap: 8px;
  z-index: 30;
}

.rp-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 4px;
}

.rp-item + .rp-item {
  border-top: 1px dashed var(--lb-rule);
  padding-top: 10px;
}

.rp-item strong {
  display: block;
  font-size: 13px;
  color: var(--lb-ink);
}

.rp-item span {
  display: block;
  font-size: 11.5px;
  color: var(--lb-ink-soft);
}

/* ==================== ACT 02A MULTI-PLATFORM HEADER ==================== */
.h2n-multi-head {
  position: absolute;
  top: clamp(18px, 2.2vh, 30px);
  left: clamp(16px, 3vw, 40px);
  right: clamp(16px, 3vw, 40px);
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: clamp(20px, 3vw, 44px);
  align-items: end;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--lb-rule);
  will-change: transform, opacity;
}

.h2n-no-break { white-space: nowrap; }

.h2n-multi-head .lb-act-h2 {
  font-size: clamp(32px, 3.4vw, 48px);
}

.h2n-multi-head .lb-lead {
  margin: 0 0 10px;
  font-size: 14.5px;
}

.h2n-boundary-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* ==================== SHARED WORKBENCH CANVAS ==================== */
.h2n-canvas {
  position: relative;
  flex: 1;
  margin-top: clamp(14px, 1.8vh, 24px);
  min-height: 430px;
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
  top: 16px;
  width: 49%;
  margin: 0;
  will-change: transform;
}

.h2n-nexus-frame {
  box-shadow:
    0 24px 52px rgba(18, 36, 29, 0.13),
    0 3px 10px rgba(18, 36, 29, 0.06);
}

.h2n-focal-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 8px;
  padding-inline: 2px;
}

.h2n-focal-id {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  font-size: 13px;
}

.h2n-focal-id span {
  font-size: 11px;
  color: var(--lb-ink-muted);
}

.h2n-focal-hint {
  font-size: 10.5px;
  color: var(--lb-sage);
}

/* Hero Sibling Windows — Clean Staggered Separation (minimal overlap!) */
.h2n-win-crisp {
  position: absolute;
  right: 11%;
  top: 0;
  width: 37.5%;
  margin: 0;
  z-index: 9;
  will-change: transform, opacity;
}

.h2n-win-flow {
  position: absolute;
  right: 0;
  bottom: 4px;
  width: 36%;
  margin: 0;
  z-index: 10;
  will-change: transform, opacity;
}

.h2n-sibling-cap {
  margin-top: 5px;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  color: var(--lb-ink-soft);
}

.h2n-sibling-cap strong {
  color: var(--lb-ink);
  font-size: 12.5px;
}

/* Act 02a Multi-Platform Wings (ZERO overlap with centered Web window!) */
.h2n-wing-electron {
  position: absolute;
  left: 0;
  top: 66px;
  width: 26.8%;
  margin: 0;
  z-index: 11;
  will-change: transform, opacity;
}

.h2n-wing-android {
  position: absolute;
  right: 0;
  top: 6px;
  width: 18.8%;
  max-width: 230px;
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
  border-radius: 22px;
  padding: 6px;
  background: #1b2823;
  box-shadow:
    0 20px 44px rgba(16, 30, 24, 0.22),
    inset 0 0 0 1px rgba(255, 255, 255, 0.16);
}

.h2n-phone-status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 3px 10px 4px;
  font-size: 8.5px;
  color: rgba(255, 255, 255, 0.65);
}

.h2n-phone-status .pill {
  width: 44px;
  height: 4px;
  border-radius: 99px;
  background: rgba(255, 255, 255, 0.22);
}

.h2n-phone-screen {
  border-radius: 16px;
  overflow: hidden;
  background: #faf9f4;
  padding: 6px 4px 0;
  aspect-ratio: 9 / 16.2;
}

.h2n-phone-screen img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: top center;
}

.h2n-wing-cap {
  margin-top: 9px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 11.5px;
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
  background: rgba(47, 125, 98, 0.11);
  color: #1f644c;
  border: 1px solid rgba(47, 125, 98, 0.28);
}

.cap-badge.is-brass {
  background: rgba(181, 134, 67, 0.13);
  color: #7c5823;
  border: 1px solid rgba(181, 134, 67, 0.34);
}

.h2n-scroll-cue {
  position: absolute;
  left: 50%;
  bottom: 8px;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 10px;
  letter-spacing: 0.16em;
  color: var(--lb-ink-muted);
  pointer-events: none;
}

/* ==================== DEDICATED MOBILE 390px LAYOUT (11.1 & 11.2) ==================== */
.h2n-mob {
  padding-top: 18px;
  padding-bottom: 24px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.mob-hero {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mob-identity {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
}

.mob-role-tag {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  background: rgba(38, 61, 52, 0.08);
  color: var(--lb-ink);
}

.mob-title {
  margin: 0;
  font-size: 36px;
  line-height: 1.12;
  letter-spacing: -0.02em;
  color: var(--lb-ink);
}

.mob-bio {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.55;
  color: var(--lb-ink-soft);
}

.mob-cta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 2px;
}

.mob-products {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.mob-prod-row {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr);
  gap: 10px;
  align-items: center;
  padding: 7px;
  border-radius: 9px;
  background: var(--lb-paper-card);
  border: 1px solid var(--lb-rule-strong);
}

.mob-prod-thumb {
  width: 96px;
  height: 60px;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid rgba(38, 61, 52, 0.12);
  background: #ffffff;
}

.mob-prod-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top left;
}

.mob-prod-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.mob-prod-head strong {
  font-size: 14px;
  color: var(--lb-ink);
}

.mob-prod-head span {
  font-size: 10.5px;
  color: var(--lb-sage);
}

.mob-prod-role {
  display: block;
  margin-top: 2px;
  font-size: 12px;
  line-height: 1.38;
  color: var(--lb-ink-soft);
}

.mob-multi {
  padding-top: 14px;
  border-top: 1px solid var(--lb-rule);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mob-sub-h2 {
  margin: 4px 0 0;
  font-size: 24px;
  line-height: 1.18;
}

.mob-multi-pair {
  display: grid;
  grid-template-columns: 1.18fr 0.82fr;
  gap: 10px;
}

.mob-mini-card {
  padding: 7px;
  border-radius: 9px;
  background: var(--lb-paper-card);
  border: 1px solid var(--lb-rule);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.mob-mini-card img {
  width: 100%;
  height: 112px;
  object-fit: cover;
  object-position: top center;
  border-radius: 5px;
  border: 1px solid rgba(38, 61, 52, 0.1);
}

.mob-mini-card img.is-portrait {
  object-fit: contain;
  background: #faf9f4;
}

/* ==================== DESKTOP REDUCED-MOTION STATIC FALLBACK ==================== */
.h2n-track.is-static:not(.is-mobile) .h2n-meridian {
  display: none;
}

.h2n-track.is-static:not(.is-mobile) .h2n-multi-head {
  position: relative;
  top: 0;
  left: 0;
  right: 0;
  margin-top: 32px;
}

.h2n-track.is-static:not(.is-mobile) .h2n-canvas {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
  min-height: 0;
}

.h2n-track.is-static:not(.is-mobile) .h2n-win-nexus,
.h2n-track.is-static:not(.is-mobile) .h2n-win-crisp,
.h2n-track.is-static:not(.is-mobile) .h2n-win-flow,
.h2n-track.is-static:not(.is-mobile) .h2n-wing-electron,
.h2n-track.is-static:not(.is-mobile) .h2n-wing-android {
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

.h2n-track.is-static:not(.is-mobile) .h2n-wing-android {
  max-width: 210px;
  margin-inline: auto;
}
</style>
