<script setup lang="ts">
import { href } from '../catalog'
import { NAV_ACTS } from './data'
import { useGlobalBlueprintScroll } from './useScrollProgress'
import ActHeroToNexus from './components/ActHeroToNexus.vue'
import ActNexusApi from './components/ActNexusApi.vue'
import ActNewCrisp from './components/ActNewCrisp.vue'
import ActFlowOps from './components/ActFlowOps.vue'
import ActTopology from './components/ActTopology.vue'
import ActProof from './components/ActProof.vue'
import './styles/blueprint.css'

const ACT_IDS = NAV_ACTS.map((a) => a.id)
const DARK_ACT_IDS = ['act-nexus-api', 'act-topology']

const { progress, activeAct, isDarkHeader } = useGlobalBlueprintScroll(ACT_IDS, DARK_ACT_IDS)
</script>

<template>
  <div class="lb-root">
    <!-- Single Global Architectural Navigation Rail -->
    <header class="lb-nav" :class="{ 'is-dark': isDarkHeader }">
      <div class="lb-nav-inner">
        <a href="#act-overview" class="lb-brand">
          <span class="lb-brand-mark">LB</span>
          <span class="lb-brand-name">简小淼</span>
          <span class="lb-brand-sub">LIVING BLUEPRINT</span>
        </a>

        <nav class="lb-nav-acts" aria-label="工程蓝图章节导航">
          <a
            v-for="act in NAV_ACTS"
            :key="act.id"
            :href="'#' + act.id"
            class="lb-nav-act"
            :class="{ 'is-active': activeAct === act.id }"
          >
            <span class="code">{{ act.code }}</span>
            <span>{{ act.short }}</span>
          </a>
        </nav>

        <div class="lb-nav-links">
          <a href="#act-proof" class="lb-nav-btn hide-sm">工程证据</a>
          <a href="https://github.com/jianxiaomiao" target="_blank" rel="noreferrer" class="lb-nav-btn hide-sm">GitHub ↗</a>
          <a :href="href('/')" class="lb-nav-btn primary">Codeville 3D</a>
        </div>
      </div>

      <!-- Hairline global scroll progress bar -->
      <div
        class="lb-nav-progress"
        :style="{ transform: `scaleX(${progress})` }"
        aria-hidden="true"
      />
    </header>

    <main>
      <!-- ACT 01 -> ACT 02A: Hero Workbench & Shared Nexus Window Multi-Platform Expansion -->
      <ActHeroToNexus />

      <!-- Continuous Reading Meridian Seam: Warm Paper -> Obsidian Lab -->
      <div class="lb-seam to-dark" aria-hidden="true">
        <div class="lb-seam-line" />
        <span class="lb-seam-tag">READING MERIDIAN · ENTERING NEXUS API EXECUTION STAGE ↓</span>
      </div>

      <!-- ACT 02B: Nexus Live API & Async Screenshot Theater -->
      <ActNexusApi />

      <!-- Continuous Reading Meridian Seam: Obsidian Lab -> Warm Paper -->
      <div class="lb-seam to-light" aria-hidden="true">
        <div class="lb-seam-line" />
        <span class="lb-seam-tag">READING MERIDIAN · PNG RESULT → VISITOR SUPPORT QUESTION ↓</span>
      </div>

      <!-- ACT 03: NewCrisp Dual-Window Real-Time Communication -->
      <ActNewCrisp />

      <!-- Continuous Reading Meridian Seam: Warm Paper -> Warm Paper -->
      <div class="lb-seam stay-light" aria-hidden="true">
        <div class="lb-seam-line" />
        <span class="lb-seam-tag">READING MERIDIAN · INDEPENDENT TICKET STATE MACHINE ↓</span>
      </div>

      <!-- ACT 04: FlowOps Seven-State Ticket Bridge -->
      <ActFlowOps />

      <!-- Continuous Reading Meridian Seam: Warm Paper -> Obsidian Topology Forge -->
      <div class="lb-seam to-dark" aria-hidden="true">
        <div class="lb-seam-line" />
        <span class="lb-seam-tag">READING MERIDIAN · THREE WINDOWS CONVERGE INTO SYSTEM TOPOLOGY ↓</span>
      </div>

      <!-- ACT 05: Product Windows -> Living System Topology (Climax) -->
      <ActTopology />

      <!-- Continuous Reading Meridian Seam: Obsidian Topology -> Executive Proof Dossier -->
      <div class="lb-seam to-light" aria-hidden="true">
        <div class="lb-seam-line" />
        <span class="lb-seam-tag">READING MERIDIAN · VERIFIED BENCHMARKS &amp; DELIVERY DOSSIER ↓</span>
      </div>

      <!-- ACT 06: Verified Engineering Evidence & Delivery -->
      <ActProof />
    </main>
  </div>
</template>
