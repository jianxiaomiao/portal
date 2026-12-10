<script setup lang="ts">
import { classicHome } from '../catalog'
import { NAV_ACTS } from './data'
import { useGlobalBlueprintScroll } from './useScrollProgress'
import ActHeroToNexus from './components/ActHeroToNexus.vue'
import ActNexusApi from './components/ActNexusApi.vue'
import ActNewCrisp from './components/ActNewCrisp.vue'
import ActFlowOps from './components/ActFlowOps.vue'
import ActTopology from './components/ActTopology.vue'
import ActProof from './components/ActProof.vue'
import ResumeMenu from './components/ResumeMenu.vue'
import './styles/blueprint.css'

const ACT_IDS = NAV_ACTS.map((a) => a.id)
const DARK_ACT_IDS = ['act-nexus-api', 'act-topology']

const { progress, activeAct, isDarkHeader } = useGlobalBlueprintScroll(ACT_IDS, DARK_ACT_IDS)
</script>

<template>
  <div class="lb-root">
    <!-- Single Global Adaptive Architectural Rail -->
    <header class="lb-nav" :class="{ 'is-dark': isDarkHeader }">
      <div class="lb-nav-inner">
        <a href="#act-overview" class="lb-brand">
          <span class="lb-brand-mark">LB</span>
          <span class="lb-brand-name">小淼</span>
          <span class="lb-brand-sub">LIVING BLUEPRINT</span>
        </a>

        <nav class="lb-nav-acts" aria-label="工程蓝图章节导航">
          <a
            v-for="act in NAV_ACTS"
            :key="act.id"
            :href="'#' + act.id"
            class="lb-nav-act"
            :class="{ 'is-active': activeAct === act.id }"
            :aria-current="activeAct === act.id ? 'location' : undefined"
          >
            <span class="code">{{ act.code }}</span>
            <span>{{ act.short }}</span>
          </a>
        </nav>

        <!-- Recruiter-first action priority (Resume primary on mobile & desktop, Codeville depth link) -->
        <div class="lb-nav-links">
          <ResumeMenu align="end" />
          <a href="https://github.com/jianxiaomiao" target="_blank" rel="noreferrer" class="lb-nav-btn hide-sm">GitHub ↗</a>
          <a :href="classicHome()" class="lb-nav-btn">创意作品</a>
        </div>
      </div>

      <div
        class="lb-nav-progress"
        :style="{ transform: `scaleX(${progress})` }"
        aria-hidden="true"
      />
    </header>

    <main>
      <!-- ACT 01 -> ACT 02A: Hero Workbench & Shared Nexus Window Multi-Platform Expansion -->
      <ActHeroToNexus />

      <!-- Meridian Seam 1: Paper -> Obsidian API Lab (continuous bent reading line) -->
      <div class="lb-seam to-dark" aria-hidden="true">
        <svg class="lb-seam-svg" viewBox="0 0 1440 112" preserveAspectRatio="none">
          <path d="M 720 0 L 720 112" fill="none" stroke="rgba(130, 178, 154, 0.72)" stroke-width="1.6" />
          <circle cx="720" cy="56" r="4" fill="#101E19" stroke="#638D78" stroke-width="1.6" />
        </svg>
        <span class="lb-seam-tag">READING MERIDIAN · NEXUS OPEN API 调试舞台 ↓</span>
      </div>

      <!-- ACT 02B: Nexus Live API & Async Screenshot Theater -->
      <ActNexusApi />

      <!-- Meridian Seam 2: Obsidian API Lab -> Calm Paper NewCrisp -->
      <div class="lb-seam to-light" aria-hidden="true">
        <svg class="lb-seam-svg" viewBox="0 0 1440 112" preserveAspectRatio="none">
          <path d="M 720 0 L 720 44 L 360 44 L 360 112" fill="none" stroke="rgba(116, 164, 140, 0.72)" stroke-width="1.6" />
          <circle cx="360" cy="44" r="3.5" fill="#F7F5EE" stroke="#638D78" stroke-width="1.6" />
        </svg>
        <span class="lb-seam-tag">READING MERIDIAN · 截图结果引出实时客服对话 ↓</span>
      </div>

      <!-- ACT 03: NewCrisp Rebalanced Dual-Window Communication -->
      <ActNewCrisp />

      <!-- Meridian Seam 3: Calm Paper -> Clean Paper FlowOps -->
      <div class="lb-seam stay-light" aria-hidden="true">
        <svg class="lb-seam-svg" viewBox="0 0 1440 76" preserveAspectRatio="none">
          <path d="M 360 0 L 360 38 L 520 38 L 520 76" fill="none" stroke="rgba(99, 141, 120, 0.65)" stroke-width="1.5" />
          <circle cx="520" cy="38" r="3.5" fill="#F4F2EA" stroke="#638D78" stroke-width="1.5" />
        </svg>
        <span class="lb-seam-tag">READING MERIDIAN · FLOWOPS 独立工单七态生命周期 ↓</span>
      </div>

      <!-- ACT 04: FlowOps Full 7-Stage Continuous Lifecycle Animation -->
      <ActFlowOps />

      <!-- Meridian Seam 4: Clean Paper FlowOps -> Obsidian Topology Climax (meridian converges cleanly) -->
      <div class="lb-seam to-topology" aria-hidden="true">
        <svg class="lb-seam-svg" viewBox="0 0 1440 112" preserveAspectRatio="none">
          <path d="M 520 0 L 520 56 L 720 56 L 720 112" fill="none" stroke="rgba(130, 178, 154, 0.76)" stroke-width="1.6" />
          <circle cx="720" cy="56" r="4" fill="#0C1713" stroke="#638D78" stroke-width="1.6" />
        </svg>
        <span class="lb-seam-tag">READING MERIDIAN 收束 · 三扇真实产品窗口汇入系统拓扑 ↓</span>
      </div>

      <!-- ACT 05: Product Windows -> Living System Topology -->
      <ActTopology />

      <!-- Meridian Seam 5: Obsidian Topology -> Editorial Proof Finale -->
      <div class="lb-seam to-editorial" aria-hidden="true">
        <svg class="lb-seam-svg" viewBox="0 0 1440 112" preserveAspectRatio="none">
          <path d="M 720 0 L 720 112" fill="none" stroke="rgba(130, 178, 154, 0.65)" stroke-width="1.5" />
        </svg>
        <span class="lb-seam-tag">READING MERIDIAN · 工程证据与正式交付档案 ↓</span>
      </div>

      <!-- ACT 06: Editorial Proof Monograph & Delivery Finale -->
      <ActProof />
    </main>
  </div>
</template>
