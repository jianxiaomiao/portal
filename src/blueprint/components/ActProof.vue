<script setup lang="ts">
import { href } from '../../catalog'
import { PRODUCTS_SUMMARY } from '../data'
import { publicBlueprintFiles } from '../publicFiles'
</script>

<template>
  <section id="act-proof" class="proof-section lb-bg-editorial">
    <div class="lb-shell proof-inner">
      <!-- Editorial Section Masthead -->
      <header class="proof-head">
        <div>
          <span class="lb-kicker">ACT 06 / ENGINEERING MONOGRAPH &amp; DELIVERY</span>
          <h2 class="lb-act-h2">经核实的工程证据与交付档案</h2>
        </div>
        <p class="lb-lead">
          所有性能指标均严格保留原始本机隔离或历史验收实验口径，不将受控对照表述为线上生产流量。源码、线上系统与三维交互版本均可直接核对。
        </p>
      </header>

      <!-- ==================== 01. FEATURED EDITORIAL BAND: NEXUS PERFORMANCE & CONCURRENCY ==================== -->
      <div class="ed-band is-nexus">
        <div class="ed-band-label lb-mono">
          <span class="dot is-brass" />
          <strong>NEXUS · 数据库索引、故障降级与并发合并</strong>
          <span class="scope-pill">隔离复核 · V16 → V17</span>
        </div>

        <div class="ed-nexus-grid">
          <!-- Giant Metric 1 + Fine SVG Comparison Bar -->
          <article class="ed-hero-metric">
            <div class="ed-num-row lb-mono">
              <span class="old">80,001</span>
              <span class="arr">→</span>
              <strong class="new">10,001</strong>
              <span class="unit">行 / SQL</span>
            </div>
            <svg class="ed-bar-svg" viewBox="0 0 320 34" aria-hidden="true">
              <rect x="0" y="2" width="320" height="8" rx="4" fill="#E1E6DC" />
              <rect x="0" y="2" width="320" height="8" rx="4" fill="#9BB0A4" opacity="0.55" />
              <rect x="0" y="20" width="320" height="10" rx="5" fill="#E1E6DC" />
              <rect x="0" y="20" width="40" height="10" rx="5" fill="#2F7D62" />
              <text x="48" y="28.5" fill="#2F7D62" font-size="9.5" font-family="Menlo, monospace" font-weight="700">−87.5% ROWS_EXAMINED</text>
            </svg>
            <h3>两条分组汇总 SQL 单次扫描行数各自下降 87.5%</h3>
            <p>
              MySQL 8.4.10 隔离环境，1 Application / 8 Key / 每 Key 10,000 条记录，查询单 Key 近 30 天按日与按 API 分组汇总（Performance Schema <code>ROWS_EXAMINED</code>，COUNT 另计）。
            </p>
          </article>

          <!-- Giant Metric 2 + Fine SVG Comparison Bar -->
          <article class="ed-hero-metric">
            <div class="ed-num-row lb-mono">
              <span class="old">46.51%</span>
              <span class="arr">→</span>
              <strong class="new">3.85%</strong>
              <span class="unit">503 比例</span>
            </div>
            <svg class="ed-bar-svg" viewBox="0 0 320 34" aria-hidden="true">
              <rect x="0" y="2" width="320" height="8" rx="4" fill="#E1E6DC" />
              <rect x="0" y="2" width="149" height="8" rx="4" fill="#B58643" opacity="0.6" />
              <rect x="0" y="20" width="320" height="10" rx="5" fill="#E1E6DC" />
              <rect x="0" y="20" width="13" height="10" rx="5" fill="#2F7D62" />
              <text x="22" y="28.5" fill="#2F7D62" font-size="9.5" font-family="Menlo, monospace" font-weight="700">893 → 74 / 1,920 汇总请求</text>
            </svg>
            <h3>本机同场 Redis 停机故障降级对照</h3>
            <p>
              同机同 JAR（先 V16 后 V17），每版两段有效 10 秒窗口共 1,920 个汇总请求，两版回源并发许可均为 4。仅表述本机故障降级对照。
            </p>
          </article>

          <!-- Metric 3: Same-Key Coalescing -->
          <article class="ed-side-metric">
            <span class="ed-sub-tag lb-mono">32 并发同键冷启动</span>
            <div class="ed-num-row is-compact lb-mono">
              <span class="old">10 组</span>
              <span class="arr">→</span>
              <strong class="new">1 组 SQL</strong>
            </div>
            <h3>CompletableFuture 同键合并 + Semaphore 回源限流</h3>
            <p>
              本机三轮 32 并发同键冷请求中，每轮汇总查询组数均由 10 组收敛为 1 组（每组含 COUNT、按日、按 API 三条查询）。
            </p>
          </article>
        </div>
      </div>

      <!-- ==================== 02. TWO-COLUMN MECHANISM FLOWS: NEWCRISP × FLOWOPS ==================== -->
      <div class="ed-dual-flows">
        <!-- NewCrisp Message Reliability Chain -->
        <article class="ed-flow-panel">
          <div class="ed-band-label lb-mono">
            <span class="dot is-green" />
            <strong>NEWCRISP · 实时消息可靠性链</strong>
            <span class="scope-pill">协议与状态机核验</span>
          </div>
          <ol class="ed-chain lb-mono">
            <li><span>1</span><strong>clientMessageId</strong><em>客户端去重键</em></li>
            <li class="sep">→</li>
            <li><span>2</span><strong>会话级 seq</strong><em>会话锁单调递增</em></li>
            <li class="sep">→</li>
            <li><span>3</span><strong>独立 ACK / 已读</strong><em>不假定推送先后</em></li>
            <li class="sep">→</li>
            <li><span>4</span><strong>断线补拉</strong><em>按已知 seq 增量拉取</em></li>
          </ol>
          <p class="ed-flow-note">
            历史正式 WSS 验收覆盖断线重连与增量补拉；Shadow DOM 隔离样式、iframe 承载聊天应用。不虚构 QPS 或在线并发规模。
          </p>
        </article>

        <!-- FlowOps Reliable Ticket Delivery Chain -->
        <article class="ed-flow-panel">
          <div class="ed-band-label lb-mono">
            <span class="dot is-blue" />
            <strong>FLOWOPS · 跨系统工单可靠交付</strong>
            <span class="scope-pill">历史正式验收复核</span>
          </div>
          <ol class="ed-chain lb-mono">
            <li><span>1</span><strong>同事务 Outbox</strong><em>业务与事件共落库</em></li>
            <li class="sep">→</li>
            <li><span>2</span><strong>稳定 eventId</strong><em>Worker 租约投递</em></li>
            <li class="sep">→</li>
            <li><span>3</span><strong>幂等导入</strong><em>201 首次 / 200 重放</em></li>
            <li class="sep">→</li>
            <li><span>4</span><strong>业务回执</strong><em>复用原工单号</em></li>
          </ol>
          <p class="ed-flow-note">
            2026-11-27 Chrome 跨系统验收核实同号工单 <code>OPS-20261127-0002</code> 单次投递入队并领取；历史正式验收确认重复提交与投递重放均复用原工单。
          </p>
        </article>
      </div>

      <!-- ==================== 03. PORTAL / CODEVILLE FRONTEND ENGINEERING BAND ==================== -->
      <div class="ed-band is-portal">
        <div class="ed-portal-row">
          <div class="ed-portal-metrics">
            <div class="ed-band-label lb-mono">
              <span class="dot is-sage" />
              <strong>PORTAL / CODEVILLE · 前端三维工程优化</strong>
              <span class="scope-pill">历史本机 10 Mbit/s 模拟</span>
            </div>
            <div class="ed-portal-nums lb-mono">
              <div>
                <span class="k">GLB 模型体积</span>
                <strong>13.81 → 7.59 MB</strong>
              </div>
              <div>
                <span class="k">点击启用至场景可拾取中位数</span>
                <strong>13.69 → 8.52 s</strong>
              </div>
            </div>
            <p class="ed-portal-note">
              结合场景复用、WebGL 几何体与纹理显式释放、按需 rAF 帧循环治理，兼顾三维小镇视觉与浏览器内存边界。
            </p>
          </div>
          <div class="ed-portal-cta">
            <a :href="href('/')" class="lb-nav-btn primary">探索 Codeville 三维小镇 →</a>
            <a href="https://jianxiaomiao.github.io/portal/" target="_blank" rel="noreferrer" class="lb-nav-btn">GitHub Pages ↗</a>
          </div>
        </div>
      </div>

      <!-- ==================== 04. RESUME DOSSIER & LIVE RESOURCE INDEX ==================== -->
      <div id="resume-dossier" class="proof-delivery">
        <div class="delivery-col">
          <span class="delivery-kicker lb-mono">01 · 双方向简历定位（无失效占位链接）</span>
          <div class="delivery-dossier">
            <div class="dossier-item is-featured">
              <div>
                <strong>Java 后端实习简历（V2.1）</strong>
                <span>核心主线：MySQL 锁序与索引优化、Redis 故障降级、并发同键合并、Transactional Outbox、RabbitMQ 与状态机。</span>
              </div>
              <div class="dp-links lb-mono">
                <a v-if="publicBlueprintFiles.backendResume" :href="publicBlueprintFiles.backendResume" download class="lb-chip is-brass">下载公开 PDF</a>
                <span v-else class="lb-chip is-brass">公开 PDF 待接入</span>
                <a href="https://myxiaomiao.com/" target="_blank" rel="noreferrer" class="lb-nav-btn primary">myxiaomiao.com ↗</a>
              </div>
            </div>

            <div class="dossier-item is-featured">
              <div>
                <strong>Java 全栈开发简历（V1.0）</strong>
                <span>核心主线：Spring Boot + Vue 3 / TypeScript、Electron 桌面端、uni-app 移动端、WebSocket 与 Three.js 交互工程。</span>
              </div>
              <div class="dp-links lb-mono">
                <a v-if="publicBlueprintFiles.fullstackResume" :href="publicBlueprintFiles.fullstackResume" download class="lb-chip is-brass">下载公开 PDF</a>
                <span v-else class="lb-chip is-brass">公开 PDF 待接入</span>
                <a href="https://github.com/jianxiaomiao" target="_blank" rel="noreferrer" class="lb-nav-btn">GitHub 主页 ↗</a>
              </div>
            </div>

            <div class="dossier-item is-reserved">
              <div>
                <strong>PDF 工程项目集（A4 静态版）</strong>
                <span>已按静态可读结构预留全部六幕内容与证据口径，成稿验收后接入正式下载链接。</span>
              </div>
              <a v-if="publicBlueprintFiles.portfolio" :href="publicBlueprintFiles.portfolio" download class="lb-chip">下载工程项目集 PDF</a>
              <span v-else class="lb-chip">排版预留 · 待成稿</span>
            </div>
          </div>
        </div>

        <div class="delivery-col">
          <span class="delivery-kicker lb-mono">02 · 三个独立运行的软件与开源仓库</span>
          <div class="delivery-products">
            <div v-for="p in PRODUCTS_SUMMARY" :key="p.id" class="dp-row">
              <div class="dp-id">
                <img loading="lazy" decoding="async" :src="p.mark" :alt="p.name" />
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
      </div>

      <!-- Definitive Editorial Colophon -->
      <footer class="proof-colophon">
        <div class="colophon-mark lb-serif">简小淼 · 让软件运行，让系统相连。</div>
        <div class="colophon-meta lb-mono">
          <span>Living Blueprint · Phase 3.5 Candidate</span>
          <span>素材溯源：2026-12-09 隔离实拍 / 2026-11-27 ECS 历史验收 / 历史多端实拍 · 全量脱敏无真实凭据</span>
        </div>
      </footer>
    </div>
  </section>
</template>

<style scoped>
.proof-section {
  padding-block: clamp(56px, 7vh, 88px) 44px;
}

.proof-inner {
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.proof-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(18px, 3vw, 48px);
  align-items: end;
  padding-bottom: 18px;
  border-bottom: 1.5px solid var(--lb-ink);
}

.proof-head .lb-lead {
  margin: 0;
}

/* Editorial Bands */
.ed-band {
  padding: 22px 24px;
  border-radius: 12px;
  background: var(--lb-paper-card);
  border: 1px solid var(--lb-rule-strong);
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.ed-band-label {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  color: var(--lb-ink);
}

.ed-band-label .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.ed-band-label .dot.is-brass { background: var(--lb-brass); }
.ed-band-label .dot.is-green { background: var(--lb-emerald); }
.ed-band-label .dot.is-blue { background: var(--lb-cobalt); }
.ed-band-label .dot.is-sage { background: var(--lb-sage); }

.scope-pill {
  margin-left: auto;
  padding: 2px 8px;
  border-radius: 4px;
  background: rgba(38, 61, 52, 0.06);
  color: var(--lb-ink-muted);
  font-size: 10.5px;
}

/* Flagship Nexus Asymmetric 3-Column Metrics */
.ed-nexus-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 1.12fr) minmax(0, 0.86fr);
  gap: 22px;
}

.ed-hero-metric,
.ed-side-metric {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ed-hero-metric + .ed-hero-metric,
.ed-side-metric {
  padding-left: 20px;
  border-left: 1px solid var(--lb-rule);
}

.ed-num-row {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 6px;
}

.ed-num-row .old {
  font-size: 19px;
  color: var(--lb-ink-muted);
  text-decoration: line-through;
  text-decoration-color: rgba(108, 129, 119, 0.45);
}

.ed-num-row .arr {
  color: var(--lb-sage);
  font-weight: 700;
}

.ed-num-row .new {
  font-size: 36px;
  line-height: 1;
  color: var(--lb-ink);
}

.ed-num-row.is-compact .new {
  font-size: 28px;
}

.ed-num-row .unit {
  font-size: 12px;
  color: var(--lb-ink-muted);
}

.ed-bar-svg {
  width: 100%;
  height: 34px;
}

.ed-sub-tag {
  font-size: 10.5px;
  color: var(--lb-brass);
  font-weight: 700;
}

.ed-hero-metric h3,
.ed-side-metric h3 {
  margin: 0;
  font-size: 14.5px;
  line-height: 1.4;
  color: var(--lb-ink);
}

.ed-hero-metric p,
.ed-side-metric p {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.56;
  color: var(--lb-ink-soft);
}

/* Two-Column Mechanism Flows (NewCrisp x FlowOps) */
.ed-dual-flows {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.ed-flow-panel {
  padding: 18px 20px;
  border-radius: 12px;
  background: var(--lb-paper-card);
  border: 1px solid var(--lb-rule-strong);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ed-chain {
  list-style: none;
  margin: 0;
  padding: 10px 12px;
  border-radius: 8px;
  background: #f2f4ec;
  border: 1px solid var(--lb-rule);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.ed-chain li:not(.sep) {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.ed-chain li span {
  font-size: 9.5px;
  color: var(--lb-sage);
  font-weight: 700;
}

.ed-chain li strong {
  font-size: 11.5px;
  color: var(--lb-ink);
}

.ed-chain li em {
  font-style: normal;
  font-family: var(--lb-sans);
  font-size: 10px;
  color: var(--lb-ink-muted);
}

.ed-chain li.sep {
  color: var(--lb-sage);
  font-weight: 700;
}

.ed-flow-note {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.56;
  color: var(--lb-ink-soft);
}

/* Portal / Codeville Band */
.ed-portal-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px 28px;
}

.ed-portal-metrics {
  flex: 1;
  min-width: 280px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ed-portal-nums {
  display: flex;
  flex-wrap: wrap;
  gap: 14px 32px;
}

.ed-portal-nums .k {
  display: block;
  font-size: 10.5px;
  color: var(--lb-ink-muted);
}

.ed-portal-nums strong {
  font-size: 22px;
  color: var(--lb-ink);
}

.ed-portal-note {
  margin: 0;
  font-size: 12.5px;
  color: var(--lb-ink-soft);
}

.ed-portal-cta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* Resume Dossier & Resource Index */
.proof-delivery {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: 22px;
}

.delivery-col {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.delivery-kicker {
  font-size: 10.5px;
  letter-spacing: 0.1em;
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
  gap: 10px 14px;
  padding: 13px 15px;
  border-radius: 10px;
  background: var(--lb-paper-card);
  border: 1px solid var(--lb-rule-strong);
}

.dossier-item.is-featured {
  border-left: 3px solid var(--lb-ink);
}

.dossier-item.is-reserved {
  border-style: dashed;
  background: rgba(252, 251, 247, 0.56);
}

.dp-id {
  display: flex;
  align-items: center;
  gap: 10px;
}

.dp-id img {
  height: 20px;
  width: auto;
  max-width: 68px;
  object-fit: contain;
}

.dp-id strong,
.dossier-item strong {
  display: block;
  font-size: 14px;
  color: var(--lb-ink);
}

.dp-id span,
.dossier-item span {
  display: block;
  font-size: 12px;
  color: var(--lb-ink-soft);
  max-width: 430px;
}

.dp-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}

/* Definitive Editorial Colophon */
.proof-colophon {
  margin-top: 12px;
  padding-top: 22px;
  border-top: 1.5px solid var(--lb-ink);
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px 24px;
}

.colophon-mark {
  font-size: 20px;
  font-weight: 700;
  color: var(--lb-ink);
}

.colophon-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  font-size: 11px;
  color: var(--lb-ink-muted);
}

@media (max-width: 1024px) {
  .proof-head,
  .ed-nexus-grid,
  .ed-dual-flows,
  .proof-delivery {
    grid-template-columns: 1fr;
  }
  .ed-hero-metric + .ed-hero-metric,
  .ed-side-metric {
    padding-left: 0;
    padding-top: 16px;
    border-left: 0;
    border-top: 1px solid var(--lb-rule);
  }
}

@media (max-width: 640px) {
  .ed-band,
  .ed-flow-panel {
    padding: 15px 14px;
  }
  .ed-num-row .new {
    font-size: 28px;
  }
}
</style>
