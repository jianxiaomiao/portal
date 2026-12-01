<script setup lang="ts">
import { vArrive } from './arrive'
import { computed, ref } from 'vue'
import { PROJECTS, SITE_PROFILE, type ProjectId } from './config/projects'
import { href } from './catalog'
import TownStage from './components/TownStage.vue'
import AppWindowFrame from './components/AppWindowFrame.vue'
import BlogSection from './components/BlogSection.vue'
import PlaygroundSection from './components/PlaygroundSection.vue'
import CompanionPet from './components/CompanionPet.vue'
import NexusMock from './demos/NexusMock.vue'
import FlowOpsMock from './demos/FlowOpsMock.vue'
import NewCrispMock from './demos/NewCrispMock.vue'
import BookhouseMock from './demos/BookhouseMock.vue'
import ReadFreeMock from './demos/ReadFreeMock.vue'

defineProps<{
  route: string
}>()

const activeAppId = ref<ProjectId>('webtsglxt')
const demoRef = ref<{ reset?: () => void } | null>(null)

const activeProject = computed(
  () => PROJECTS.find((p) => p.id === activeAppId.value) ?? PROJECTS[0],
)

const demoMap = {
  nexus: NexusMock,
  flowops: FlowOpsMock,
  newcrisp: NewCrispMock,
  webtsglxt: BookhouseMock,
  readfree: ReadFreeMock,
} as const

function handleResetDemo() {
  demoRef.value?.reset?.()
}

function jumpToDemo(id: ProjectId) {
  activeAppId.value = id
  if (typeof document !== 'undefined') {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById('apps')?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' })
  }
}
</script>

<template>
  <div class="pb-page" :data-route="route">
    <!-- Top Playful Bento Navbar -->
    <header class="pb-nav-wrap">
      <div class="pb-shell pb-nav pb-card">
        <a class="pb-brand" :href="href('/')">
          <span class="pb-brand-mark" aria-hidden="true">✦</span>
          <strong>{{ SITE_PROFILE.brand }}</strong>
          <span class="pb-brand-sub">{{ SITE_PROFILE.brandEn }}</span>
        </a>

        <nav class="pb-links" aria-label="主导航">
          <a href="#world">3D 小镇</a>
          <a href="#apps">五大软件</a>
          <a href="#blog">开发手记</a>
          <a href="#lab">奇思妙想</a>
        </nav>

        <div class="pb-nav-actions">
          <a
            class="pb-btn pb-btn-warm nav-sm-btn"
            :href="SITE_PROFILE.careerSite"
            target="_blank"
            rel="noopener noreferrer"
          >
            求职站 ↗
          </a>
          <a
            class="pb-btn pb-btn-primary nav-sm-btn"
            :href="SITE_PROFILE.githubProfile"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
        </div>
      </div>
    </header>

    <!-- Dedicated /explore/ Full 3D Route -->
    <main v-if="route === '/explore/'" class="pb-shell pb-explore-main">
      <div v-arrive class="pb-section-head">
        <div>
          <span class="pb-kicker">Codeville 3D World</span>
          <h1 class="pb-title">微缩开发者小镇全屏漫游</h1>
        </div>
        <a class="pb-btn" :href="href('/')">← 返回个人站首页</a>
      </div>
      <TownStage :auto-start="true" :compact="false" />
    </main>

    <!-- Main Playful Bento Home / Blog / Showcase -->
    <main v-else>
      <!-- 01 · Hero + 3D Codeville Town -->
      <section id="world" class="pb-shell pb-hero">
        <div class="pb-hero-copy pb-animate-in">
          <span class="pb-kicker">✨ {{ SITE_PROFILE.roleBadge }}</span>
          <h1 class="pb-hero-title">
            <span class="pb-title-phrase">你好，我是<span class="hl-orange">简小淼</span>。</span><br />
            <span class="pb-title-phrase">用代码搭建一座<span class="hl-indigo">好玩的小世界</span>。</span>
          </h1>
          <p class="pb-hero-intro">{{ SITE_PROFILE.intro }}</p>

          <div class="pb-hero-cta">
            <a href="#apps" class="pb-btn pb-btn-primary">🎮 试玩 5 大软件 ↓</a>
            <a href="#blog" class="pb-btn pb-btn-warm">📖 阅读开发手记</a>
          </div>

          <div class="pb-stat-grid">
            <div class="pb-stat-chip s1">
              <strong>5 款</strong>
              <span>原风格可试玩软件</span>
            </div>
            <div class="pb-stat-chip s2">
              <strong>1 座</strong>
              <span>3D 云海微缩小镇</span>
            </div>
            <div class="pb-stat-chip s3">
              <strong>6 态</strong>
              <span>动态天气玻璃书屋</span>
            </div>
          </div>
        </div>

        <div class="pb-hero-world pb-animate-in">
          <TownStage :auto-start="false" :compact="true" />
        </div>
      </section>

      <!-- 02 · Five Authentic Software Live Mock Windows -->
      <section id="apps" class="pb-section pb-shell">
        <div v-arrive class="pb-section-head">
          <div>
            <span class="pb-kicker">02 · Live Software Gallery</span>
            <h2 class="pb-title">五大软件「免跳转」原风格试玩窗口</h2>
            <p class="pb-sub">
              不用跳转到子域名或安装客户端——每一扇窗口都提取了本地源码的真实配色与核心交互，直接点着玩就能看懂每个软件的不同风格。
            </p>
          </div>
        </div>

        <!-- 5-App Bento Selector Strip -->
        <div class="apps-selector" role="tablist" aria-label="选择要试玩的软件">
          <button
            v-for="item in PROJECTS"
            :key="item.id"
            type="button"
            role="tab"
            :aria-selected="activeAppId === item.id"
            class="app-pill-card"
            :class="{ active: activeAppId === item.id }"
            @click="activeAppId = item.id"
          >
            <span class="app-color-dot" :style="{ background: item.chipColor }" />
            <div class="app-pill-text">
              <strong>{{ item.name }}</strong>
              <small>{{ item.badge }}</small>
            </div>
          </button>
        </div>

        <!-- Active Project Header + Highlights -->
        <div class="app-intro-strip pb-card">
          <div class="app-intro-left">
            <div class="app-intro-title">
              <h3>{{ activeProject.name }}</h3>
              <span class="pb-pill">{{ activeProject.subtitle }}</span>
            </div>
            <p>{{ activeProject.tagline }}</p>
          </div>
          <ul class="app-highlights">
            <li v-for="(h, i) in activeProject.highlights" :key="i">✦ {{ h }}</li>
          </ul>
        </div>

        <!-- Live Embedded Authentic Mock Window -->
        <AppWindowFrame :project="activeProject" @reset="handleResetDemo">
          <component :is="demoMap[activeAppId]" ref="demoRef" :key="activeAppId" />
        </AppWindowFrame>
      </section>

      <!-- 03 · Interactive Blog -->
      <BlogSection @jump-demo="jumpToDemo" />

      <!-- 04 · Whimsical Playground -->
      <PlaygroundSection />
    </main>

    <!-- Footer -->
    <footer class="pb-shell pb-footer">
      <div class="pb-card pb-footer-card">
        <div class="pb-footer-top">
          <div>
            <strong>{{ SITE_PROFILE.brand }} · github.io 数字游乐场</strong>
            <p>
              求职与正式履历请访问
              <a :href="SITE_PROFILE.careerSite" target="_blank" rel="noopener noreferrer" class="pb-u-link">
                myxiaomiao.com ↗
              </a>
              ；这里持续更新好玩的软件实验、动效与个人博客。
            </p>
          </div>
          <a
            class="pb-btn pb-btn-indigo"
            :href="SITE_PROFILE.githubProfile"
            target="_blank"
            rel="noopener noreferrer"
          >
            ★ Star on GitHub
          </a>
        </div>
        <div class="pb-stack-row">
          <span v-for="s in SITE_PROFILE.coreStack" :key="s" class="pb-pill">{{ s }}</span>
        </div>
      </div>
    </footer>

    <!-- Floating Global ReadFree Pet -->
    <CompanionPet />
  </div>
</template>

<style scoped>
.pb-page {
  padding-bottom: 56px;
}

.pb-nav-wrap {
  position: sticky;
  top: 12px;
  z-index: 50;
  padding-top: 12px;
}

.pb-nav {
  padding: 10px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(10px);
}

.pb-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
}

.pb-brand-mark {
  width: 30px;
  height: 30px;
  border-radius: 10px;
  border: 2px solid #18181b;
  background: var(--pb-orange);
  color: #ffffff;
  display: grid;
  place-items: center;
  font-size: 15px;
  box-shadow: 2px 2px 0 #18181b;
}

.pb-brand-sub {
  font-size: 12px;
  font-weight: 700;
  color: var(--pb-muted);
}

.pb-links {
  display: flex;
  align-items: center;
  gap: 18px;
  font-size: 14px;
  font-weight: 700;
}

.pb-links a {
  padding: 4px 8px;
  border-radius: 8px;
  transition: background 0.18s ease;
}
.pb-links a:hover {
  background: var(--pb-surface-warm);
}

.pb-nav-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.nav-sm-btn {
  padding: 7px 14px;
  font-size: 13px;
}

/* Hero */
.pb-hero {
  padding-top: 34px;
  padding-bottom: 24px;
  display: grid;
  grid-template-columns: 1fr 1.12fr;
  gap: 24px;
  align-items: center;
}

.pb-hero-title {
  margin: 14px 0 0;
  font-size: clamp(32px, 4.4vw, 48px);
  line-height: 1.16;
  letter-spacing: -0.025em;
}

.hl-orange {
  color: var(--pb-orange);
  text-decoration: underline;
  text-decoration-thickness: 4px;
  text-underline-offset: 6px;
}

.hl-indigo {
  color: var(--pb-indigo);
}

.pb-hero-intro {
  margin: 14px 0 0;
  font-size: 15px;
  line-height: 1.7;
  color: var(--pb-muted);
}

.pb-hero-cta {
  margin-top: 20px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.pb-stat-grid {
  margin-top: 22px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.pb-stat-chip {
  padding: 12px;
  border-radius: 16px;
  border: 2px solid #18181b;
  box-shadow: 3px 3px 0 #18181b;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.pb-stat-chip strong {
  font-size: 20px;
}
.pb-stat-chip span {
  font-size: 11.5px;
  font-weight: 700;
  color: #27272a;
}
.pb-stat-chip.s1 { background: var(--pb-surface-warm); }
.pb-stat-chip.s2 { background: var(--pb-surface-mint); }
.pb-stat-chip.s3 { background: var(--pb-surface-lilac); }

/* 5-App Selector */
.apps-selector {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}

.app-pill-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border-radius: 16px;
  border: 2px solid #18181b;
  background: #ffffff;
  box-shadow: 3px 3px 0 #18181b;
  cursor: pointer;
  text-align: left;
  transition: transform 0.22s var(--ease-bouncy), background 0.2s ease;
}

.app-pill-card:hover {
  transform: translate(-1px, -2px);
}

.app-pill-card.active {
  background: #18181b;
  color: #ffffff;
  transform: translate(-1px, -3px);
  box-shadow: 5px 5px 0 var(--pb-orange);
}

.app-color-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid #18181b;
  flex-shrink: 0;
}

.app-pill-card.active .app-color-dot {
  border-color: #ffffff;
}

.app-pill-text strong {
  display: block;
  font-size: 13.5px;
}
.app-pill-text small {
  font-size: 11px;
  opacity: 0.78;
}

.app-intro-strip {
  padding: 16px 20px;
  margin-bottom: 16px;
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  gap: 16px;
  align-items: center;
  background: var(--pb-surface-warm);
}

.app-intro-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.app-intro-title h3 {
  margin: 0;
  font-size: 20px;
}

.app-intro-left p {
  margin: 6px 0 0;
  font-size: 13.5px;
  line-height: 1.6;
  color: #27272a;
}

.app-highlights {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 600;
  color: #27272a;
}

.pb-explore-main {
  padding-top: 28px;
}

/* Footer */
.pb-footer {
  padding-top: 20px;
}

.pb-footer-card {
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.pb-footer-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.pb-footer-top p {
  margin: 4px 0 0;
  font-size: 13.5px;
  color: var(--pb-muted);
}

.pb-u-link {
  font-weight: 800;
  color: var(--pb-indigo);
  text-decoration: underline;
}

.pb-stack-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

@media (max-width: 980px) {
  .pb-hero {
    grid-template-columns: 1fr;
  }
  .apps-selector {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .app-intro-strip {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .pb-links {
    display: none;
  }
  .pb-brand-sub {
    display: none;
  }
  .pb-stat-grid {
    grid-template-columns: 1fr;
  }
}
</style>
