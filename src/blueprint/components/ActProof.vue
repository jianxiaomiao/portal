<script setup lang="ts">
import { href } from '../../catalog'
import { PRODUCTS_SUMMARY, PROOF_METRICS } from '../data'
</script>

<template>
  <section id="act-proof" class="proof-section lb-paper-grid">
    <div class="lb-shell proof-inner">
      <!-- Header -->
      <header class="proof-head">
        <div>
          <span class="lb-kicker">ACT 06 / VERIFIED EVIDENCE &amp; DELIVERY DOSSIER</span>
          <h2 class="lb-act-h2">已核实的工程成果与交付入口</h2>
        </div>
        <p class="lb-lead">
          以下性能数字均保留原始隔离环境或历史验收实验口径，不将本机对照实验表述为线上生产流量表现。所有源码与在线系统均可直接访问复核。
        </p>
      </header>

      <!-- Verified Engineering Metrics Spec Sheet -->
      <div class="proof-grid">
        <article v-for="item in PROOF_METRICS" :key="item.category" class="proof-card">
          <div class="proof-card-top">
            <span class="proof-product lb-mono" :style="{ color: item.accent }">{{ item.product }}</span>
            <span class="proof-tag lb-mono">{{ item.tag }}</span>
          </div>

          <div class="proof-metric lb-mono">
            <span class="from">{{ item.metricFrom }}</span>
            <span class="arrow">→</span>
            <strong class="to">{{ item.metricTo }}</strong>
          </div>

          <h3 class="proof-headline">{{ item.headline }}</h3>
          <p class="proof-scope">{{ item.scope }}</p>
        </article>
      </div>

      <!-- Delivery & Resource Index -->
      <div class="proof-delivery">
        <div class="delivery-col">
          <span class="delivery-kicker lb-mono">01 · THREE LIVE SYSTEMS &amp; SOURCE</span>
          <div class="delivery-products">
            <div v-for="p in PRODUCTS_SUMMARY" :key="p.id" class="dp-row">
              <div class="dp-id">
                <img :src="p.mark" :alt="p.name" />
                <div>
                  <strong>{{ p.name }}</strong>
                  <span>{{ p.role }}</span>
                </div>
              </div>
              <div class="dp-links lb-mono">
                <a :href="p.liveUrl" target="_blank" rel="noreferrer" class="lb-nav-btn">线上运行 ↗</a>
                <a :href="p.repoUrl" target="_blank" rel="noreferrer" class="lb-nav-btn">GitHub ↗</a>
              </div>
            </div>
          </div>
        </div>

        <div class="delivery-col">
          <span class="delivery-kicker lb-mono">02 · RESUMES, CODEVILLE 3D &amp; ARCHIVE</span>
          <div class="delivery-dossier">
            <div class="dossier-item">
              <div>
                <strong>两份求职简历定位</strong>
                <span>Java 后端实习简历（V2.1） · Java 全栈开发简历（V1.0）— 联系方式与完整 PDF 附于投递档案及个人主页</span>
              </div>
              <a href="https://myxiaomiao.com/" target="_blank" rel="noreferrer" class="lb-nav-btn primary">myxiaomiao.com ↗</a>
            </div>

            <div class="dossier-item">
              <div>
                <strong>Codeville · Three.js 三维交互小镇</strong>
                <span>基于 Three.js 与 Blender GLB 构建的立体交互探索版本（支持建筑导览与机制模拟）</span>
              </div>
              <div class="dp-links lb-mono">
                <a :href="href('/')" class="lb-nav-btn">进入本地小镇 →</a>
                <a href="https://jianxiaomiao.github.io/portal/" target="_blank" rel="noreferrer" class="lb-nav-btn">Pages ↗</a>
              </div>
            </div>

            <div class="dossier-item is-reserved">
              <div>
                <strong>PDF 工程项目集（静态版）</strong>
                <span>A4 编辑式工程手册版式已预留，成稿验收后接入真实下载链接（本原型不提供虚假占位下载）</span>
              </div>
              <span class="lb-chip">排版预留 · 待成稿</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Single Global Footer -->
      <footer class="proof-footer lb-mono">
        <span>简小淼 · Engineering Portfolio · Living Blueprint (Gemini Experimental Track)</span>
        <span>素材溯源：2026-12-09 隔离实拍 / 2026-11-27 ECS 历史验收 / 矩阵 PDF 历史截图 · 已脱敏无真实凭据</span>
      </footer>
    </div>
  </section>
</template>

<style scoped>
.proof-section {
  padding-block: clamp(64px, 8vh, 96px) 48px;
}

.proof-inner {
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.proof-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(20px, 3vw, 48px);
  align-items: end;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--lb-rule);
}

.proof-head .lb-lead {
  margin: 0;
}

/* Metrics Spec Grid */
.proof-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.proof-card {
  padding: 20px;
  border-radius: 10px;
  background: var(--lb-paper-card);
  border: 1px solid var(--lb-rule-strong);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.proof-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.proof-product {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.proof-tag {
  font-size: 10.5px;
  color: var(--lb-ink-muted);
  padding: 2px 7px;
  border-radius: 4px;
  background: rgba(38, 61, 52, 0.06);
}

.proof-metric {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 8px;
  padding-block: 6px;
  border-bottom: 1px dashed var(--lb-rule);
}

.proof-metric .from {
  font-size: 18px;
  color: var(--lb-ink-muted);
}

.proof-metric .arrow {
  color: var(--lb-sage);
  font-weight: 700;
}

.proof-metric .to {
  font-size: 26px;
  line-height: 1.1;
  color: var(--lb-ink);
}

.proof-headline {
  margin: 0;
  font-size: 14.5px;
  line-height: 1.45;
  color: var(--lb-ink);
}

.proof-scope {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.58;
  color: var(--lb-ink-soft);
}

/* Delivery Matrix */
.proof-delivery {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.12fr);
  gap: 24px;
  padding-top: 12px;
}

.delivery-col {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.delivery-kicker {
  font-size: 11px;
  letter-spacing: 0.12em;
  color: var(--lb-ink-muted);
}

.delivery-products,
.delivery-dossier {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.dp-row,
.dossier-item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 10px;
  background: var(--lb-paper-card);
  border: 1px solid var(--lb-rule-strong);
}

.dossier-item.is-reserved {
  border-style: dashed;
  background: rgba(252, 251, 247, 0.58);
}

.dp-id {
  display: flex;
  align-items: center;
  gap: 10px;
}

.dp-id img {
  width: 26px;
  height: 26px;
  object-fit: contain;
  border-radius: 5px;
}

.dp-id strong,
.dossier-item strong {
  display: block;
  font-size: 14.5px;
  color: var(--lb-ink);
}

.dp-id span,
.dossier-item span {
  display: block;
  font-size: 12.5px;
  color: var(--lb-ink-soft);
  max-width: 440px;
}

.dp-links {
  display: flex;
  align-items: center;
  gap: 8px;
}

.proof-footer {
  margin-top: 16px;
  padding-top: 18px;
  border-top: 1px solid var(--lb-rule);
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px 20px;
  font-size: 11.5px;
  color: var(--lb-ink-muted);
}

@media (max-width: 1024px) {
  .proof-head,
  .proof-delivery {
    grid-template-columns: 1fr;
  }
  .proof-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .proof-grid {
    grid-template-columns: 1fr;
  }
}
</style>
