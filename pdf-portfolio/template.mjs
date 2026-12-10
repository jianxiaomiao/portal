import fs from 'node:fs'
import path from 'node:path'
import { CHAPTERS, FLOWOPS_SEVEN_STATES, PORTFOLIO_META, PUBLIC_LINKS } from './data.mjs'

const ASSETS_DIR = path.resolve(import.meta.dirname, 'assets')
const CSS_PATH = path.resolve(import.meta.dirname, 'styles.css')

function assetUri(filename) {
  const full = path.join(ASSETS_DIR, filename)
  const ext = path.extname(filename).slice(1).toLowerCase()
  const mime = ext === 'png' ? 'image/png' : 'image/jpeg'
  const b64 = fs.readFileSync(full).toString('base64')
  return `data:${mime};base64,${b64}`
}

function headerBar(actCode, actLabel) {
  return `
  <header class="p-head mono">
    <div class="p-head-left">
      <span class="p-head-mark">LB</span>
      <span>LIVING BLUEPRINT · 工程项目集</span>
    </div>
    <span class="p-head-center">${PORTFOLIO_META.author} · ${PORTFOLIO_META.roleTarget}</span>
    <span class="p-head-right">${actCode} / 05 · ${actLabel}</span>
  </header>`
}

function footerBar(pageIndex) {
  const dots = CHAPTERS.map((_, i) => `<i class="${i === pageIndex - 1 ? 'active' : ''}"></i>`).join('')
  return `
  <footer class="p-foot mono">
    <div class="p-foot-left">
      <span>${PORTFOLIO_META.theme}</span>
      <span class="p-dots" aria-hidden="true">${dots}</span>
    </div>
    <div class="p-foot-right">
      <a href="${PUBLIC_LINKS.home.url}">${PUBLIC_LINKS.home.label}</a>
      <span>·</span>
      <a href="${PUBLIC_LINKS.github.url}">${PUBLIC_LINKS.github.label}</a>
      <span>·</span>
      <span class="p-page-no">P${pageIndex} / 05</span>
    </div>
  </footer>`
}

function renderPage1() {
  return `
  <section class="page bg-blueprint" data-page="1">
    ${headerBar('01', 'OVERVIEW')}
    <div class="p-body">
      <!-- Top Cover & Personal Positioning Masthead -->
      <div class="p1-hero">
        <div>
          <span class="kicker">LIVING BLUEPRINT — ENGINEERING PORTFOLIO · V1.0</span>
          <h1 class="p1-display serif">让软件运行，<br/>让系统相连。</h1>
          <div class="p1-author-bar">
            <strong>${PORTFOLIO_META.author}</strong>
            <span class="sep">·</span>
            <span>${PORTFOLIO_META.education}</span>
            <span class="p1-role-chip">${PORTFOLIO_META.roleTarget}</span>
          </div>
          <p class="caption" style="margin:2.2mm 0 0;">
            本手册收录三套可独立运行并完成跨系统集成验收的软件项目，聚焦业务状态流转、前后端协作边界与已复核的工程实践。
          </p>
        </div>

        <aside class="p1-toc">
          <div class="p1-toc-head">CONTENTS · 五页阅读路线</div>
          <ol class="p1-toc-list">
            <li><span class="num">01</span><strong>生态总览</strong><span class="sub">个人定位与三套系统</span></li>
            <li><span class="num">02</span><strong>Nexus</strong><span class="sub">多端控制台 · API · 索引优化</span></li>
            <li><span class="num">03</span><strong>NewCrisp</strong><span class="sub">双窗口通信 · Shadow DOM</span></li>
            <li><span class="num">04</span><strong>FlowOps</strong><span class="sub">七态工单机 · 乐观锁并发</span></li>
            <li><span class="num">05</span><strong>Connected</strong><span class="sub">双支拓扑 · Codeville · 入口</span></li>
          </ol>
          <div class="link-pills" style="margin-top:1.4mm;">
            <a class="link-pill dark" href="${PUBLIC_LINKS.home.url}">个人主页 ↗</a>
            <a class="link-pill" href="${PUBLIC_LINKS.github.url}">GitHub ↗</a>
          </div>
        </aside>
      </div>

      <!-- Asymmetric 3-Product Showcase (Adapted for A4 Portrait!) -->
      <div style="display:flex;flex-direction:column;gap:4mm;">
        <!-- Featured Row: Nexus -->
        <div class="p1-nexus-feature">
          <div class="win">
            <div class="win-bar">
              <div class="win-dots"><span></span><span></span><span></span></div>
              <span class="win-title"><img src="${assetUri('mark-nexus.png')}" alt=""/>nexus.myxiaomiao.com · Web Console</span>
              <span class="win-src">本地隔离实拍</span>
            </div>
            <img class="win-img" src="${assetUri('p-nx-app.jpg')}" alt="Nexus 开发者控制台应用与共享配额"/>
          </div>

          <div class="p1-prod-copy">
            <div class="p1-prod-logo-row">
              <img src="${assetUri('mark-nexus.png')}" alt="Nexus"/>
              <strong>Nexus</strong>
            </div>
            <span class="p1-prod-role">开发者 API 开放平台 · P2</span>
            <p class="p1-prod-desc">
              面向开发者的应用凭证、共享配额与开放接口管理平台，覆盖 Web 控制台、Electron 桌面端与 uni-app Android 管理端。
            </p>
            <ul class="p1-prod-bullets">
              <li>Application 级 30 天共享配额与短事务原子扣减</li>
              <li>Hash 同步接口与异步网页截图（幂等键 + 串行轮询）</li>
              <li>已配置 Webhook 时终态与 Outbox 同事务投递</li>
            </ul>
            <div class="link-pills" style="margin-top:1mm;">
              <a class="link-pill" href="${PUBLIC_LINKS.products.nexus.liveUrl}">在线演示 ↗</a>
              <a class="link-pill" href="${PUBLIC_LINKS.products.nexus.repoUrl}">源码 ↗</a>
            </div>
          </div>
        </div>

        <!-- Secondary Dual Row: NewCrisp & FlowOps -->
        <div class="p1-dual-prods">
          <article class="p1-sub-prod">
            <div class="win">
              <div class="win-bar">
                <div class="win-dots"><span></span><span></span><span></span></div>
                <span class="win-title"><img src="${assetUri('mark-newcrisp.png')}" alt=""/>chat.myxiaomiao.com · NewCrisp</span>
                <span class="win-src">本地隔离实拍</span>
              </div>
              <img class="win-img" src="${assetUri('p-nc-hero.jpg')}" alt="NewCrisp 多租户实时客服工作台"/>
            </div>
            <div class="p1-prod-logo-row" style="justify-content:space-between;">
              <div style="display:flex;align-items:center;gap:2mm;">
                <img src="${assetUri('mark-newcrisp.png')}" alt="NewCrisp"/>
                <strong style="font-size:10.5pt;">NewCrisp</strong>
                <span class="badge green">P3</span>
              </div>
              <span class="mono" style="font-size:7.2pt;color:#2c7a5f;">多租户实时在线客服</span>
            </div>
            <p class="p1-prod-desc" style="font-size:8.4pt;">
              第三方站点单行脚本嵌入 Widget（Shadow DOM 样式隔离 + 按需 iframe）与多租户坐席工作台，实现 WebSocket 幂等发送、独立 ACK、会话级 seq 与断线补拉。
            </p>
          </article>

          <article class="p1-sub-prod">
            <div class="win">
              <div class="win-bar">
                <div class="win-dots"><span></span><span></span><span></span></div>
                <span class="win-title"><img src="${assetUri('mark-flowops.png')}" alt=""/>flowops.myxiaomiao.com</span>
                <span class="win-src">历史 ECS 实拍</span>
              </div>
              <img class="win-img" src="${assetUri('p-fo-hero.jpg')}" alt="FlowOps 多租户企业工单中心"/>
            </div>
            <div class="p1-prod-logo-row" style="justify-content:space-between;">
              <div style="display:flex;align-items:center;gap:2mm;">
                <img src="${assetUri('mark-flowops.png')}" alt="FlowOps"/>
                <strong style="font-size:10.5pt;">FlowOps</strong>
                <span class="badge blue">P4</span>
              </div>
              <span class="mono" style="font-size:7.2pt;color:#3c6c9b;">多租户企业工单平台</span>
            </div>
            <p class="p1-prod-desc" style="font-size:8.4pt;">
              面向企业内部与外部工单协作的多租户平台，围绕状态机、部门数据范围、version 乐观锁并发控制、SLA 策略及 Outbox/RabbitMQ 实现可靠流转。
            </p>
          </article>
        </div>
      </div>

      <!-- Bottom Band: System Relationship Preview SVG + Engineering Scope -->
      <div class="p1-bottom-band">
        <div class="p1-preview-box">
          <div class="sec-label" style="margin-bottom:1.2mm;">
            <strong>系统关系预告</strong>
            <span>三套软件独立运行 · 完整拓扑见 P5</span>
          </div>
          <svg viewBox="0 0 360 78" width="100%" height="62" aria-label="Nexus 分别连接 NewCrisp 与 FlowOps 的系统预告图">
            <defs>
              <marker id="p1g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#2c7a5f"/>
              </marker>
              <marker id="p1b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#3c6c9b"/>
              </marker>
              <marker id="p1bl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#3c6c9b"/>
              </marker>
            </defs>
            <rect x="4" y="18" width="84" height="36" rx="6" fill="#1a2e26"/>
            <text x="46" y="34" text-anchor="middle" fill="#ffffff" font-size="10.5" font-weight="700">Nexus</text>
            <text x="46" y="47" text-anchor="middle" fill="#b4cabf" font-size="7.2" font-family="Menlo, monospace">API &amp; 发起端</text>

            <path d="M 90 28 C 145 20 185 16 244 16" fill="none" stroke="#2c7a5f" stroke-width="1.8" marker-end="url(#p1g)"/>
            <text x="166" y="11" text-anchor="middle" fill="#2c7a5f" font-size="7.5" font-weight="600">一次性授权 · 客服接入</text>

            <path d="M 90 44 C 145 48 185 50 244 50" fill="none" stroke="#3c6c9b" stroke-width="1.8" marker-end="url(#p1b)"/>
            <text x="166" y="43" text-anchor="middle" fill="#3c6c9b" font-size="7.5" font-weight="600">Outbox 工单可靠投递</text>
            <path d="M 244 59 C 190 65 142 63 92 52" fill="none" stroke="#3c6c9b" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#p1bl)"/>
            <text x="166" y="75" text-anchor="middle" fill="#3c6c9b" font-size="6.8">⇠ 业务回执返回 Nexus</text>

            <rect x="248" y="4" width="108" height="24" rx="5" fill="#eaf5f0" stroke="#2c7a5f" stroke-width="1"/>
            <text x="302" y="19" text-anchor="middle" fill="#1a2e26" font-size="9" font-weight="700">NewCrisp · 客服</text>

            <rect x="248" y="40" width="108" height="24" rx="5" fill="#edf4fa" stroke="#3c6c9b" stroke-width="1"/>
            <text x="302" y="55" text-anchor="middle" fill="#1a2e26" font-size="9" font-weight="700">FlowOps · 工单</text>
          </svg>
        </div>

        <div class="p1-cap-box">
          <div class="sec-label" style="margin-bottom:1.2mm;">
            <strong>工程能力摘要</strong>
            <span>PRACTICE SCOPE</span>
          </div>
          <div class="p1-cap-tags">
            <span class="p1-cap-tag">Java 后端工程</span>
            <span class="p1-cap-tag">Vue 3 与 TypeScript</span>
            <span class="p1-cap-tag">实时通信与跨端开发</span>
            <span class="p1-cap-tag">数据库与消息可靠性</span>
            <span class="p1-cap-tag">自动化测试与部署</span>
          </div>
        </div>
      </div>
    </div>
    ${footerBar(1)}
  </section>`
}

function renderPage2() {
  return `
  <section class="page bg-clean" data-page="2">
    ${headerBar('02', 'NEXUS')}
    <div class="p-body">
      <!-- Page Title -->
      <div class="page-title-row">
        <div class="page-title-top">
          <span class="kicker">02 / NEXUS · 开发者 API 开放平台</span>
          <div class="link-pills">
            <a class="link-pill dark" href="${PUBLIC_LINKS.products.nexus.liveUrl}">在线演示 ↗</a>
            <a class="link-pill" href="${PUBLIC_LINKS.products.nexus.repoUrl}">GitHub 源码 ↗</a>
          </div>
        </div>
        <div class="page-title-main">
          <h1 class="page-h1">一次请求，如何变成可管理的 API 能力。</h1>
          <span class="stack-line">Spring Boot · Spring Security · MySQL · Redis · Vue 3 · Electron · uni-app</span>
        </div>
      </div>

      <!-- UPPER BAND: Multi-Platform Product Architecture -->
      <div>
        <div class="sec-label">
          <strong>多端产品架构 · 清晰的源码共享与安全边界</strong>
          <span>WEB + ELECTRON 共享 VUE 源码  |  ANDROID 独立 UI + 复用 API</span>
        </div>

        <div class="p2-multi">
          <div class="p2-device-col">
            <div class="win">
              <div class="win-bar">
                <div class="win-dots"><span></span><span></span><span></span></div>
                <span class="win-title">Electron 桌面端</span>
                <span class="win-src">历史实拍</span>
              </div>
              <img class="win-img-el" src="${assetUri('p-nx-electron.jpg')}" alt="Nexus Electron 桌面端界面"/>
            </div>
            <span class="badge green">共享 Vue 3 控制台源码</span>
          </div>

          <div class="p2-device-col">
            <div class="win">
              <div class="win-bar">
                <div class="win-dots"><span></span><span></span><span></span></div>
                <span class="win-title"><img src="${assetUri('mark-nexus.png')}" alt=""/>Web 控制台 · Applications</span>
                <span class="win-src">本轮隔离实拍</span>
              </div>
              <img class="win-img-web" src="${assetUri('p-nx-app.jpg')}" alt="Nexus Web 控制台主界面"/>
            </div>
            <span class="badge green">Web / Electron 共用页面、路由与 Store</span>
          </div>

          <div class="p2-device-col">
            <div class="p2-phone">
              <div class="p2-phone-screen">
                <img src="${assetUri('p-nx-android.jpg')}" alt="Nexus uni-app Android 真机配额页面"/>
              </div>
            </div>
            <span class="badge brass" style="justify-content:center;">Android · 独立 UI</span>
          </div>
        </div>

        <div class="p2-multi-notes">
          <div>
            <strong>Web + Electron：</strong>共享 <code>nexus-console</code> 源码；Electron 开启 <code>contextIsolation</code>、关闭 <code>nodeIntegration</code>，通过受限 IPC 接入主进程会话。
          </div>
          <div>
            <strong>uni-app Android：</strong>复用认证协议与管理 API，独立适配移动 UI，使用 <strong>Keystore + AES-GCM</strong> 保护刷新令牌。<span style="color:#667b72;">（注：Windows 安装升级与 Android 真机验证属历史独立批次。）</span>
          </div>
        </div>
      </div>

      <!-- MIDDLE BAND: Dark-Obsidian API Execution Theater (Print-Adapted) -->
      <div class="p2-api-stage">
        <div class="p2-api-head">
          <strong>API 执行过程 · 真实隔离实测记录（小淼测试应用 · 30 天共享配额）</strong>
          <span class="mono">jobId: 33d8c166-2aa2-475a-8b96-7dbf1461f22d</span>
        </div>

        <!-- Vector Flow Strip -->
        <svg viewBox="0 0 680 48" width="100%" height="38" aria-label="Nexus API 请求与共享配额变化流程">
          <defs>
            <marker id="p2a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#52d4a3"/>
            </marker>
          </defs>
          <rect x="2" y="4" width="152" height="40" rx="6" fill="#182c24" stroke="#52d4a3" stroke-width="1"/>
          <text x="12" y="20" fill="#7be8be" font-size="8.5" font-family="Menlo, monospace" font-weight="700">1. POST /v1/utils/hash</text>
          <text x="12" y="34" fill="#e8f1ec" font-size="8.5">HTTP 200 (16 ms) · 配额 0→1</text>

          <line x1="156" y1="24" x2="174" y2="24" stroke="#52d4a3" stroke-width="1.6" marker-end="url(#p2a)"/>

          <rect x="178" y="4" width="160" height="40" rx="6" fill="#182c24" stroke="#e0ba7b" stroke-width="1"/>
          <text x="188" y="20" fill="#f0d097" font-size="8.5" font-family="Menlo, monospace" font-weight="700">2. POST /screenshot-jobs</text>
          <text x="188" y="34" fill="#e8f1ec" font-size="8.5">HTTP 201 QUEUED · 配额 1→2</text>

          <line x1="340" y1="24" x2="358" y2="24" stroke="#52d4a3" stroke-width="1.6" marker-end="url(#p2a)"/>

          <rect x="362" y="4" width="144" height="40" rx="6" fill="#182c24" stroke="#78b6ef" stroke-width="1"/>
          <text x="372" y="20" fill="#a2d0f9" font-size="8.5" font-family="Menlo, monospace" font-weight="700">3. GET /jobs/{jobId}</text>
          <text x="372" y="34" fill="#e8f1ec" font-size="8.5">RUNNING (1/2) · 不扣配额</text>

          <line x1="508" y1="24" x2="526" y2="24" stroke="#52d4a3" stroke-width="1.6" marker-end="url(#p2a)"/>

          <rect x="530" y="4" width="148" height="40" rx="6" fill="#1b352b" stroke="#52d4a3" stroke-width="1.2"/>
          <text x="540" y="20" fill="#7be8be" font-size="8.5" font-family="Menlo, monospace" font-weight="700">4. GET /jobs/{id}/result</text>
          <text x="540" y="34" fill="#ffffff" font-size="8.5" font-weight="600">200 PNG · 配额保持 2</text>
        </svg>

        <div class="p2-api-screens">
          <div class="win is-dark">
            <div class="win-bar">
              <div class="win-dots"><span></span><span></span><span></span></div>
              <span class="win-title">同步摘要 · HTTP 200 (16 ms)</span>
              <span class="win-src">凭据掩码</span>
            </div>
            <img class="win-img" src="${assetUri('p-nx-hash-resp.jpg')}" alt="Nexus API 调试台 SHA256 返回 HTTP 200"/>
          </div>

          <div class="win is-dark">
            <div class="win-bar">
              <div class="win-dots"><span></span><span></span><span></span></div>
              <span class="win-title">异步截图 · SUCCEEDED (1/2)</span>
              <span class="win-src">同 jobId</span>
            </div>
            <img class="win-img" src="${assetUri('p-nx-async-res.jpg')}" alt="Nexus 异步截图任务成功界面"/>
          </div>

          <div class="p2-api-ev">
            <span class="ev-k">部分截图结果证据</span>
            <img src="${assetUri('p-nx-png-ev.jpg')}" alt="第三方网页异步截图返回的部分 PNG 结果证据"/>
            <p>
              <strong>image/png · 103.5 KB (1280×720)</strong><br/>
              界面明确标注为<strong>部分截图</strong>（外链超时资源略过），不包装为全页无异常结果。
            </p>
          </div>
        </div>

        <div class="p2-api-foot">
          <strong>可靠机制边界：</strong><code>Idempotency-Key</code> 绑定单次截图提交，防止超时重复扣额；前端用 <code>AbortController</code> + 代次取消本地串行轮询，停止轮询不取消服务端任务执行；已配置 Webhook 时终态与 Outbox 同事务落库、有限重试并由接收端去重。
        </div>
      </div>

      <!-- LOWER BAND: Verified Backend Engineering Evidence -->
      <div>
        <div class="sec-label">
          <strong>后端工程证据 · 隔离环境实测与实验口径</strong>
          <span>非线上生产流量 · 指标与分母同屏可核对</span>
        </div>

        <div class="p2-metrics">
          <article class="p2-m-item">
            <div class="p2-m-num mono">
              <span class="old">80,001</span><span class="arr">→</span><strong class="new">10,001</strong><span class="unit">行/SQL</span>
            </div>
            <svg viewBox="0 0 220 18" width="100%" height="14" aria-hidden="true">
              <rect x="0" y="1" width="220" height="5" rx="2.5" fill="#dce2d9"/>
              <rect x="0" y="1" width="220" height="5" rx="2.5" fill="#90a599"/>
              <rect x="0" y="10" width="220" height="6" rx="3" fill="#dce2d9"/>
              <rect x="0" y="10" width="28" height="6" rx="3" fill="#2c7a5f"/>
              <text x="34" y="15.5" fill="#2c7a5f" font-size="7.5" font-family="Menlo, monospace" font-weight="700">−87.5% 单次扫描</text>
            </svg>
            <div class="p2-m-title">联合覆盖索引优化两条分组汇总 SQL</div>
            <p class="p2-m-scope">
              按日与按 API 两条分组 SQL <strong>各自单次</strong>扫描量（非整库扫描）。MySQL 8.4.10 隔离环境，1 App / 8 Key / 每 Key 10,000 条，查单 Key 近 30 天（COUNT 另计）。
            </p>
          </article>

          <article class="p2-m-item">
            <div class="p2-m-num mono">
              <span class="old">46.51%</span><span class="arr">→</span><strong class="new">3.85%</strong><span class="unit">503 占比</span>
            </div>
            <svg viewBox="0 0 220 18" width="100%" height="14" aria-hidden="true">
              <rect x="0" y="1" width="220" height="5" rx="2.5" fill="#dce2d9"/>
              <rect x="0" y="1" width="102" height="5" rx="2.5" fill="#b58643"/>
              <rect x="0" y="10" width="220" height="6" rx="3" fill="#dce2d9"/>
              <rect x="0" y="10" width="9" height="6" rx="3" fill="#2c7a5f"/>
              <text x="15" y="15.5" fill="#2c7a5f" font-size="7.5" font-family="Menlo, monospace" font-weight="700">893 → 74 / 1,920 请求</text>
            </svg>
            <div class="p2-m-title">本机同场 Redis 停机故障降级对照</div>
            <p class="p2-m-scope">
              同机同 JAR（先 V16 后 V17）各两段有效 10 秒窗口共 1,920 个汇总请求，两版回源并发许可均为 4。仅表述本机故障降级对照。
            </p>
          </article>

          <article class="p2-m-item">
            <div class="p2-m-num mono">
              <span class="old">10 组</span><span class="arr">→</span><strong class="new">1 组</strong><span class="unit">SQL</span>
            </div>
            <div class="p2-m-title" style="margin-top:2.5mm;">32 并发同键冷请求合并</div>
            <p class="p2-m-scope">
              <code>CompletableFuture</code> 合并同键查询，<code>Semaphore</code> 限流单实例并发回源；三轮冷启动每轮汇总查询均由 10 组收敛为 1 组（含 COUNT、按日、按 API）。
            </p>
          </article>
        </div>
      </div>
    </div>
    ${footerBar(2)}
  </section>`
}

function renderPage3() {
  return `
  <section class="page bg-clean" data-page="3">
    ${headerBar('03', 'NEWCRISP')}
    <div class="p-body">
      <!-- Page Title -->
      <div class="page-title-row">
        <div class="page-title-top">
          <span class="kicker">03 / NEWCRISP · 多租户实时在线客服系统</span>
          <div class="link-pills">
            <a class="link-pill dark" href="${PUBLIC_LINKS.products.newcrisp.liveUrl}">在线演示 ↗</a>
            <a class="link-pill" href="${PUBLIC_LINKS.products.newcrisp.repoUrl}">GitHub 源码 ↗</a>
          </div>
        </div>
        <div class="page-title-main">
          <h1 class="page-h1">一条消息，穿越两扇窗口。</h1>
          <span class="stack-line">Java 21 · Spring Boot · WebSocket · MySQL · Vue 3 · Shadow DOM · iframe</span>
        </div>
      </div>

      <!-- HERO VISUAL: Real Same-Session Dual Windows + Lightweight Bidirectional Vector Bus -->
      <div>
        <div class="sec-label">
          <strong>真实同会话双端对照 · 访客嵌入式 Widget ⇄ 坐席工作台</strong>
          <span>本地隔离实拍 · 承接上一幕 PNG 下载咨询</span>
        </div>

        <div class="p3-chat-stage">
          <div class="win">
            <div class="win-bar">
              <div class="win-dots"><span></span><span></span><span></span></div>
              <span class="win-title">访客 Widget</span>
              <span class="win-src">seq 1 发</span>
            </div>
            <img class="p3-widget-img" src="${assetUri('p-nc-widget.jpg')}" alt="NewCrisp 访客端嵌入式 Widget 完整对话"/>
          </div>

          <!-- Center Lightweight Vector Transmission Diagram -->
          <div class="p3-bus-col">
            <svg viewBox="0 0 116 210" width="100%" height="196" aria-label="访客与坐席双向 WebSocket 消息与独立 ACK 示意">
              <defs>
                <marker id="p3r" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#2c7a5f"/>
                </marker>
                <marker id="p3l" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#1a4e3c"/>
                </marker>
                <marker id="p3ack" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#a87b39"/>
                </marker>
              </defs>
              <!-- seq 1: Visitor -> Server -> Agent -->
              <text x="58" y="20" text-anchor="middle" fill="#2c7a5f" font-size="8" font-family="Menlo, monospace" font-weight="700">seq: 1 上行 →</text>
              <path d="M 4 36 C 34 36 42 74 58 74 C 74 74 82 36 110 36" fill="none" stroke="#2c7a5f" stroke-width="2" marker-end="url(#p3r)"/>
              <!-- Independent ACK branch back to visitor -->
              <path d="M 42 82 C 26 84 18 76 6 62" fill="none" stroke="#a87b39" stroke-width="1.4" stroke-dasharray="3 2.5" marker-end="url(#p3ack)"/>
              <text x="24" y="55" text-anchor="middle" fill="#a87b39" font-size="7" font-family="Menlo, monospace" font-weight="700">ACK</text>

              <!-- Central Server Node -->
              <rect x="10" y="76" width="96" height="52" rx="7" fill="#11201a" stroke="#2c7a5f" stroke-width="1.2"/>
              <text x="58" y="95" text-anchor="middle" fill="#6fe3b7" font-size="8" font-family="Menlo, monospace" font-weight="700">WSS SERVER</text>
              <text x="58" y="109" text-anchor="middle" fill="#eef3ec" font-size="7.6">会话行锁 · 递增 seq</text>
              <text x="58" y="121" text-anchor="middle" fill="#9fb8ac" font-size="6.8" font-family="Menlo, monospace">clientMessageId 去重</text>

              <!-- seq 2: Agent -> Server -> Visitor -->
              <path d="M 112 168 C 82 168 74 130 58 130 C 42 130 34 168 6 168" fill="none" stroke="#1a4e3c" stroke-width="2" marker-end="url(#p3l)"/>
              <text x="58" y="186" text-anchor="middle" fill="#1a4e3c" font-size="8" font-family="Menlo, monospace" font-weight="700">← seq: 2 回复</text>

              <!-- Independent ACK branch back to agent -->
              <path d="M 74 128 C 90 128 98 136 110 148" fill="none" stroke="#a87b39" stroke-width="1.4" stroke-dasharray="3 2.5" marker-end="url(#p3ack)"/>
              <text x="95" y="156" text-anchor="middle" fill="#a87b39" font-size="7" font-family="Menlo, monospace" font-weight="700">ACK</text>

              <text x="58" y="203" text-anchor="middle" fill="#667b72" font-size="7" font-weight="600">已读水位独立同步</text>
            </svg>
          </div>

          <div class="win">
            <div class="win-bar">
              <div class="win-dots"><span></span><span></span><span></span></div>
              <span class="win-title"><img src="${assetUri('mark-newcrisp.png')}" alt=""/>小淼测试工作室 · 客服工作台（坐席 B）</span>
              <span class="win-src">同会话 · 已读同步</span>
            </div>
            <img class="p3-agent-img" src="${assetUri('p-nc-agent.jpg')}" alt="NewCrisp 客服工作台收到消息并回复后显示已读"/>
          </div>
        </div>
      </div>

      <!-- MIDDLE BAND: Bidirectional Message Narrative (Exact Verified Semantics) -->
      <div class="p3-timeline">
        <div class="sec-label" style="margin-bottom:0;">
          <strong>双向消息状态演进 · 独立语义边界</strong>
          <span>ACK 与对端推送不假定固定先后顺序 · 发送 ACK ≠ 已读</span>
        </div>
        <div class="p3-steps">
          <div class="p3-step">
            <span class="sn">STEP 01 · 乐观发送</span>
            <strong>访客发起提问</strong>
            <p>发送「截图任务已完成，我在哪里下载 PNG?」，前端乐观渲染并附唯一 <code>clientMessageId</code>。</p>
          </div>
          <div class="p3-step">
            <span class="sn">STEP 02 · 持久化定序</span>
            <strong>分配会话级 seq: 1</strong>
            <p>服务端按幂等键去重落库，持会话行锁分配会话内单调递增序号 <code>seq: 1</code>。</p>
          </div>
          <div class="p3-step">
            <span class="sn">STEP 03 · 独立分叉</span>
            <strong>ACK 与推送并行</strong>
            <p>向发送端返回 <code>message.ack</code>，向坐席推送 <code>message.created</code>，二者语义独立。</p>
          </div>
          <div class="p3-step">
            <span class="sn">STEP 04 · 坐席回复</span>
            <strong>分配 seq: 2 下行</strong>
            <p>坐席 B 回复「打开任务详情，点击下载 PNG 即可。」，持久化定序 <code>seq: 2</code> 推送至访客。</p>
          </div>
          <div class="p3-step">
            <span class="sn">STEP 05 · 阅读水位</span>
            <strong>已读状态独立同步</strong>
            <p>客户端阅读后上报水位，界面亮起「已读」标记，明确区分服务端落库确认与对端已读。</p>
          </div>
        </div>
      </div>

      <!-- LOWER BAND: Embedded Widget Technical Cutaway SVG + Reliability Highlights -->
      <div class="p3-bottom">
        <div class="p3-panel">
          <div class="sec-label" style="margin-bottom:0.8mm;">
            <strong>嵌入式 Widget 技术剖面</strong>
            <span>样式隔离 ≠ 安全沙箱</span>
          </div>
          <svg viewBox="0 0 360 154" width="100%" height="134" aria-label="第三方宿主页面、Shadow DOM 外壳与跨源 iframe 聊天应用分层剖面">
            <defs>
              <marker id="p3pm" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#2c7a5f"/>
              </marker>
            </defs>
            <!-- Layer 1: Host Page -->
            <rect x="2" y="4" width="356" height="146" rx="7" fill="#f3f5ee" stroke="#99aba0" stroke-width="1" stroke-dasharray="4 3"/>
            <text x="12" y="19" fill="#1a2e26" font-size="8.5" font-weight="700">第三方宿主页面（单行 &lt;script data-site="..."&gt; 挂载）</text>

            <!-- Layer 2: Shadow DOM Shell -->
            <rect x="12" y="28" width="336" height="114" rx="6" fill="#eaf5f0" stroke="#2c7a5f" stroke-width="1.2"/>
            <text x="22" y="43" fill="#1c5f48" font-size="8.2" font-weight="700">Shadow DOM 外壳 · 仅承担样式隔离（阻断宿主 CSS 污染，非完整安全沙箱）</text>

            <!-- Layer 3: Lazy iframe -->
            <rect x="24" y="52" width="212" height="80" rx="5" fill="#ffffff" stroke="#1a2e26" stroke-width="1.2"/>
            <text x="34" y="67" fill="#1a2e26" font-size="8.2" font-weight="700">按需挂载跨源 iframe（首次展开加载）</text>
            <rect x="34" y="74" width="192" height="48" rx="4" fill="#11201a"/>
            <text x="44" y="90" fill="#7be8be" font-size="8" font-family="Menlo, monospace" font-weight="700">独立聊天应用 (Vue 3 + WSS)</text>
            <text x="44" y="104" fill="#dce9e1" font-size="7.4">会话状态 · 乐观消息 · afterSeq 补拉</text>
            <text x="44" y="115" fill="#9fb8ac" font-size="6.8" font-family="Menlo, monospace">关闭面板隐藏 DOM，保留会话连接</text>

            <!-- Security & postMessage Boundary Box -->
            <rect x="246" y="52" width="94" height="80" rx="5" fill="#fcfbf7" stroke="#a87b39" stroke-width="1"/>
            <text x="254" y="67" fill="#77531d" font-size="7.8" font-weight="700">通信与来源约束</text>
            <text x="254" y="81" fill="#435950" font-size="7.1">· postMessage 通信</text>
            <text x="254" y="94" fill="#435950" font-size="7.1">· 宿主 Origin 校验</text>
            <text x="254" y="107" fill="#435950" font-size="7.1">· 服务端 CSP</text>
            <text x="254" y="118" fill="#435950" font-size="6.8" font-family="Menlo, monospace">  frame-ancestors</text>
            <line x1="236" y1="92" x2="245" y2="92" stroke="#2c7a5f" stroke-width="1.3" marker-end="url(#p3pm)"/>
          </svg>
          <p class="caption" style="margin:0;font-size:7.6pt;">
            <strong>安全边界说明：</strong>严格区分 Shadow DOM 样式隔离与跨源 iframe 职责；遵循已有 Origin / CSP 约束，不宣称完整双向来源校验或绝对安全隔离。
          </p>
        </div>

        <div class="p3-panel">
          <div>
            <div class="sec-label" style="margin-bottom:1.6mm;">
              <strong>实时通信工程亮点</strong>
              <span>STATE &amp; RECOVERY</span>
            </div>
            <ul class="p3-list">
              <li><strong>发送幂等：</strong>客户端生成 <code>clientMessageId</code>，重试命中唯一约束不产生重复气泡。</li>
              <li><strong>会话级定序：</strong>服务端持会话行锁分配单调递增 <code>seq</code>，保证双端消息顺序一致。</li>
              <li><strong>乐观发送与收敛：</strong>发送瞬间先渲染本地气泡，收到服务端确认后按 ID 合并收敛。</li>
              <li><strong>断线与缺口补拉：</strong>重连或检测到序号缺口时按已知最大 <code>afterSeq</code> 分页补拉恢复。</li>
              <li><strong>ACK 丢失重试：</strong>超时标记失败后支持复用原 <code>clientMessageId</code> 安全重发。</li>
            </ul>
          </div>
          <div class="p3-honesty">
            <strong>验收边界：</strong>历史正式 WSS 验收覆盖双向收发与断线补拉；丢 ACK 重试已有后端/前端实现与自动化测试用例，但缺少独立故障专项成功报告，不冒充已完成真实故障验收。
          </div>
        </div>
      </div>
    </div>
    ${footerBar(3)}
  </section>`
}

function renderPage4() {
  const railHtml = FLOWOPS_SEVEN_STATES.map(
    (s) => `
    <div class="p4-st ${s.featured ? 'featured' : ''}">
      <span class="ver">${s.ver}</span>
      <strong>${s.zh}</strong>
      <span class="en">${s.status}</span>
    </div>`,
  ).join('')

  return `
  <section class="page bg-clean" data-page="4">
    ${headerBar('04', 'FLOWOPS')}
    <div class="p-body">
      <!-- Page Title -->
      <div class="page-title-row">
        <div class="page-title-top">
          <span class="kicker">04 / FLOWOPS · 多租户企业工单平台</span>
          <div class="link-pills">
            <a class="link-pill dark" href="${PUBLIC_LINKS.products.flowops.liveUrl}">在线演示 ↗</a>
            <a class="link-pill" href="${PUBLIC_LINKS.products.flowops.repoUrl}">GitHub 源码 ↗</a>
          </div>
        </div>
        <div class="page-title-main">
          <h1 class="page-h1">一张工单，走完整个生命周期。</h1>
          <span class="stack-line">Java 21 · Spring Boot · Spring Security · MySQL · Redis · RabbitMQ · Vue 3</span>
        </div>
      </div>

      <!-- Real Business Anchor & 7-State Timeline -->
      <div style="display:flex;flex-direction:column;gap:2.4mm;">
        <div class="p4-anchor-row mono">
          <span>业务锚点：<strong>OPS-20261209-0002</strong> · 小淼测试用例 | 截图结果核查（P2）</span>
          <span>本次测试单实际路径（非所有工单均须经全部状态）</span>
        </div>

        <div class="p4-rail-box">
          <div class="sec-label" style="margin-bottom:0;">
            <strong>七阶段状态机路径与乐观锁版本演进（version v0 → v6）</strong>
            <span>高亮节点对应下方三张真实详情抽屉切片</span>
          </div>
          <div class="p4-rail">${railHtml}</div>
        </div>
      </div>

      <!-- Main Visual: 3 Representative Cropped Detail Drawers (OPEN v0, PROCESSING v3, CLOSED v6) -->
      <div class="p4-drawers">
        <article class="p4-drawer-card">
          <div class="win">
            <div class="win-bar">
              <div class="win-dots"><span></span><span></span><span></span></div>
              <span class="win-title">OPEN · 待分派</span>
              <span class="win-src">version 0</span>
            </div>
            <img class="p4-drawer-img" src="${assetUri('p-fo-v0.jpg')}" alt="FlowOps 工单 OPS-20261209-0002 OPEN v0 详情抽屉"/>
          </div>
          <div class="p4-drawer-cap">
            <span class="tr-line">NONE → OPEN · CREATE (19:34:59)</span>
            发起人创建内部核查工单，<code>version = 0</code>，处理人为「未分派」，等待按租户/部门数据范围分派。
          </div>
        </article>

        <article class="p4-drawer-card">
          <div class="win">
            <div class="win-bar">
              <div class="win-dots"><span></span><span></span><span></span></div>
              <span class="win-title">PROCESSING · 处理中</span>
              <span class="win-src">version 3</span>
            </div>
            <img class="p4-drawer-img" src="${assetUri('p-fo-v3.jpg')}" alt="FlowOps 工单 OPS-20261209-0002 PROCESSING v3 详情抽屉"/>
          </div>
          <div class="p4-drawer-cap">
            <span class="tr-line">ACCEPTED → PROCESSING · START (19:35:04)</span>
            历经分派（v1）与接单（v2）进入处理中（v3），处理人更新为 <code>2</code>，操作区切换为「提交方案」。
          </div>
        </article>

        <article class="p4-drawer-card">
          <div class="win">
            <div class="win-bar">
              <div class="win-dots"><span></span><span></span><span></span></div>
              <span class="win-title">CLOSED · 已关闭</span>
              <span class="win-src">version 6</span>
            </div>
            <img class="p4-drawer-img" src="${assetUri('p-fo-v6.jpg')}" alt="FlowOps 工单 OPS-20261209-0002 CLOSED v6 详情抽屉"/>
          </div>
          <div class="p4-drawer-cap">
            <span class="tr-line">RESOLVED → CLOSED · CLOSE (19:35:08)</span>
            提交方案（v4）并经发起人验收确认（v5）后关闭（v6），保留完整不可篡改 7 态流转审计链。
          </div>
        </article>
      </div>

      <!-- Lower Band: Real Conditional-Update SQL + Stage-Mapped Mechanisms + Department Queue -->
      <div class="p4-bottom">
        <div class="p4-sql-box">
          <div class="sec-label" style="margin-bottom:0;color:#8ea99c;">
            <strong style="color:#ffffff;">并发领取条件更新示意（取材自 TicketServiceImpl）</strong>
            <span style="color:#78b6ef;">乐观锁防抢单 · 冲突返回 409</span>
          </div>
          <pre class="p4-sql"><span class="kw">UPDATE</span> ticket
<span class="kw">SET</span> status = <span class="kw">'ACCEPTED'</span>, current_assignee_id = :actorId,
    first_response_at = :now, response_sla_status = :sla,
    version = version + 1
<span class="kw">WHERE</span> tenant_id = :tenantId <span class="kw">AND</span> id = :ticketId
  <span class="kw">AND</span> handling_department_id = :dept <span class="kw">AND</span> version = :version
  <span class="kw">AND</span> status = <span class="kw">'ASSIGNED'</span> <span class="kw">AND</span> current_assignee_id <span class="kw">IS NULL</span>;
<span class="cm">-- affected != 1 → 返回 HTTP 409，前端工作台自动刷新队列</span></pre>
          <div class="p4-mech-grid">
            <div><strong>分派与数据范围：</strong>按租户、RBAC 与部门范围限制读写，前端菜单与按钮仅属展示层，授权由后端独立执行。</div>
            <div><strong>状态机、事务与 SLA：</strong>非法状态跳跃由后端状态机拦截；状态流转、分派记录与 Outbox 事件同事务提交，并记录 SLA 响应/解决状态。</div>
          </div>
        </div>

        <div class="p4-queue-col">
          <div class="win">
            <div class="win-bar">
              <div class="win-dots"><span></span><span></span><span></span></div>
              <span class="win-title">部门待领取队列</span>
              <span class="win-src">OPS-20261127-0002</span>
            </div>
            <img class="p4-queue-img" src="${assetUri('p-fo-queue.jpg')}" alt="FlowOps 部门待领取外部工单队列界面"/>
          </div>
          <div class="p4-drawer-cap" style="flex:1;">
            <strong style="color:#1a2e26;">产品完整度：从队列到闭环</strong><br/>
            内部工单与 Nexus 导入的外部工单统一进入部门队列、详情抽屉与审计历史视图；外部工单导入后即进入待领取队列，具体跨系统可靠投递机制见 P5。
          </div>
        </div>
      </div>
    </div>
    ${footerBar(4)}
  </section>`
}

function renderPage5() {
  return `
  <section class="page bg-topo-blueprint" data-page="5">
    ${headerBar('05', 'CONNECTED SYSTEMS')}
    <div class="p-body">
      <!-- Page Title -->
      <div class="page-title-row">
        <div class="page-title-top">
          <span class="kicker">05 / CONNECTED SYSTEMS · 跨系统协作与工程交付</span>
          <span class="badge green">双支并行 · 无串行强依赖</span>
        </div>
        <div class="page-title-main">
          <h1 class="page-h1">三个独立产品，两条真实业务线路。</h1>
          <span class="stack-line">不依赖颜色唯一编码 · 黑白打印同样清晰可辨</span>
        </div>
      </div>

      <!-- UPPER BAND: Print-Optimized Warm-Paper System Topology Blueprint -->
      <div class="p5-topo-card">
        <div class="sec-label" style="margin-bottom:0;">
          <strong>真实跨系统架构拓扑（Nexus 并行分出两条业务支路）</strong>
          <span>实线 = 主业务流向  |  虚线 = 反向回执 / 独立复核</span>
        </div>

        <svg viewBox="0 0 680 228" width="100%" height="202" aria-label="Nexus 分别连接 NewCrisp 与 FlowOps 的完整系统拓扑图">
          <defs>
            <marker id="tG" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#2c7a5f"/>
            </marker>
            <marker id="tB" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#3c6c9b"/>
            </marker>
            <marker id="tBack" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#28537d"/>
            </marker>
          </defs>

          <!-- Faint engineering coordinate crosshairs -->
          <line x1="340" y1="6" x2="340" y2="222" stroke="#dce2d9" stroke-width="0.8" stroke-dasharray="3 4"/>
          <line x1="168" y1="114" x2="494" y2="114" stroke="#dce2d9" stroke-width="0.8" stroke-dasharray="3 4"/>

          <!-- LEFT NODE: NEXUS -->
          <rect x="6" y="48" width="154" height="132" rx="8" fill="#fcfbf7" stroke="#1a2e26" stroke-width="1.6"/>
          <rect x="6" y="48" width="154" height="24" rx="7" fill="#1a2e26"/>
          <text x="18" y="64" fill="#ffffff" font-size="10.5" font-weight="700">Nexus · 发起端</text>
          <text x="18" y="88" fill="#1a2e26" font-size="8.2" font-weight="600">· 上方：发起客服入口</text>
          <text x="24" y="100" fill="#52685e" font-size="7.2" font-family="Menlo, monospace">POST /api/support/chat/launch</text>
          <line x1="16" y1="112" x2="148" y2="112" stroke="#d5ddd1" stroke-width="0.8"/>
          <text x="18" y="128" fill="#1a2e26" font-size="8.2" font-weight="600">· 下方：提交外部工单</text>
          <text x="24" y="140" fill="#52685e" font-size="7.2">业务记录 + Outbox 同事务</text>
          <text x="24" y="152" fill="#28537d" font-size="7.2" font-weight="600">核验回执与认领令牌 → DELIVERED</text>
          <rect x="18" y="160" width="128" height="13" rx="3" fill="#edf4fa"/>
          <text x="82" y="169" text-anchor="middle" fill="#28537d" font-size="6.8" font-family="Menlo, monospace">双支独立发起 · 互不阻塞</text>

          <!-- TOP-RIGHT NODE: NEWCRISP -->
          <rect x="500" y="10" width="174" height="84" rx="8" fill="#eaf5f0" stroke="#2c7a5f" stroke-width="1.5"/>
          <rect x="500" y="10" width="174" height="22" rx="7" fill="#2c7a5f"/>
          <text x="512" y="25" fill="#ffffff" font-size="10" font-weight="700">NewCrisp · 分支 A（客服）</text>
          <text x="512" y="47" fill="#1a2e26" font-size="8" font-weight="600">1. 校验来源与租户绑定</text>
          <text x="512" y="60" fill="#1a2e26" font-size="8" font-weight="600">2. 原子消费授权 → 建本地会话</text>
          <text x="512" y="74" fill="#435950" font-size="7.2">3. 源退出失效依赖独立复核时点</text>
          <text x="512" y="86" fill="#5b7167" font-size="6.8">（非立即失效 · 非标准 OIDC SSO）</text>

          <!-- EXPLICIT NON-CONNECTION DIVIDER -->
          <rect x="508" y="102" width="158" height="19" rx="9" fill="#f8f1e4" stroke="#a87b39" stroke-width="0.9" stroke-dasharray="3 2"/>
          <text x="587" y="114.5" text-anchor="middle" fill="#77531d" font-size="7.4" font-weight="700">NewCrisp ✕ FlowOps 无直接数据流</text>

          <!-- BOTTOM-RIGHT NODE: FLOWOPS -->
          <rect x="500" y="130" width="174" height="90" rx="8" fill="#edf4fa" stroke="#3c6c9b" stroke-width="1.5"/>
          <rect x="500" y="130" width="174" height="22" rx="7" fill="#3c6c9b"/>
          <text x="512" y="145" fill="#ffffff" font-size="10" font-weight="700">FlowOps · 分支 B（工单）</text>
          <text x="512" y="167" fill="#1a2e26" font-size="8" font-weight="600">1. 稳定 eventId 幂等导入 (201/200)</text>
          <text x="512" y="180" fill="#28537d" font-size="8" font-weight="600">2. 立即返回业务回执 (ticketNo)</text>
          <line x1="510" y1="188" x2="664" y2="188" stroke="#c3d7eb" stroke-width="0.8"/>
          <text x="512" y="200" fill="#435950" font-size="7.3">3. 独立阶段：部门待领取队列 → 领取</text>
          <text x="512" y="212" fill="#5b7167" font-size="6.8">（坐席领取非返回导入回执前置条件）</text>

          <!-- ===== BRANCH A (GREEN SOLID) Nexus -> NewCrisp ===== -->
          <path d="M 162 84 C 260 64 374 56 496 56" fill="none" stroke="#2c7a5f" stroke-width="2.2" marker-end="url(#tG)"/>
          <circle cx="242" cy="70" r="3.5" fill="#fcfbf7" stroke="#2c7a5f" stroke-width="1.8"/>
          <text x="242" y="61" text-anchor="middle" fill="#1a2e26" font-size="8.2" font-weight="700">短时一次性授权</text>
          <text x="242" y="83" text-anchor="middle" fill="#52685e" font-size="6.8">原值不上屏</text>

          <circle cx="378" cy="57" r="3.5" fill="#fcfbf7" stroke="#2c7a5f" stroke-width="1.8"/>
          <text x="378" y="48" text-anchor="middle" fill="#1a2e26" font-size="8.2" font-weight="700">来源/租户校验 · 原子消费</text>
          <text x="378" y="70" text-anchor="middle" fill="#2c7a5f" font-size="7" font-family="Menlo, monospace">→ /launch/nexus</text>

          <!-- SEPARATE AUXILIARY LOOP: Upstream Session Re-check -->
          <path d="M 498 24 C 390 4 264 14 164 60" fill="none" stroke="#2c7a5f" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#tG)"/>
          <rect x="248" y="6" width="182" height="17" rx="4" fill="#eaf5f0" stroke="#2c7a5f" stroke-width="0.8"/>
          <text x="339" y="17.5" text-anchor="middle" fill="#1c5f48" font-size="7.2" font-weight="700">⇠ 独立上游会话复核（非首次兑换同步末端）</text>

          <!-- ===== BRANCH B (BLUE SOLID) Nexus -> FlowOps ===== -->
          <path d="M 162 136 C 260 148 374 160 496 160" fill="none" stroke="#3c6c9b" stroke-width="2.2" marker-end="url(#tB)"/>
          <circle cx="238" cy="144" r="3.5" fill="#fcfbf7" stroke="#3c6c9b" stroke-width="1.8"/>
          <text x="238" y="135" text-anchor="middle" fill="#1a2e26" font-size="8.2" font-weight="700">同事务 Outbox (201)</text>

          <circle cx="380" cy="157" r="3.5" fill="#fcfbf7" stroke="#3c6c9b" stroke-width="1.8"/>
          <text x="380" y="148" text-anchor="middle" fill="#1a2e26" font-size="8.2" font-weight="700">Worker 认领与投递</text>
          <text x="380" y="170" text-anchor="middle" fill="#3c6c9b" font-size="6.8" font-family="Menlo, monospace">稳定 eventId · /integration/v1/tickets</text>

          <!-- ===== BRANCH B REVERSE RECEIPT (BLUE DASHED) FlowOps ---> Nexus ===== -->
          <path d="M 498 198 C 384 218 264 206 164 164" fill="none" stroke="#28537d" stroke-width="1.8" stroke-dasharray="6 4" marker-end="url(#tBack)"/>
          <rect x="218" y="198" width="232" height="20" rx="4" fill="#edf4fa" stroke="#3c6c9b" stroke-width="1"/>
          <text x="334" y="211" text-anchor="middle" fill="#204569" font-size="7.6" font-weight="700">⇠ 反向业务回执：flowOpsTicketId + OPS-20261127-0002</text>
        </svg>

        <!-- Historical 2026-11-27 ECS Evidence Thumbnails -->
        <div class="p5-ecs-strip">
          <div class="p5-ecs-item">
            <img src="${assetUri('p-ecs-nc.jpg')}" alt="ECS 历史实拍：客户收到坐席回复"/>
            <div><strong>分支 A 历史实拍</strong><span>2026-11-27 ECS · 3 条消息 ACK 与刷新回读</span></div>
          </div>
          <div class="p5-ecs-item">
            <img src="${assetUri('p-ecs-nx.jpg')}" alt="ECS 历史实拍：Nexus 工单投递记录"/>
            <div><strong>分支 B 提交与回写</strong><span>2026-11-27 ECS · 提交 201 · Outbox DELIVERED</span></div>
          </div>
          <div class="p5-ecs-item">
            <img src="${assetUri('p-fo-queue.jpg')}" alt="ECS 历史实拍：FlowOps 部门待领取队列"/>
            <div><strong>同号入队与领取</strong><span>OPS-20261127-0002 · 单次投递入队并领取</span></div>
          </div>
        </div>
      </div>

      <!-- MIDDLE BAND: Engineering Reliability & Portal/Codeville 3D Showcase -->
      <div class="p5-mid">
        <div class="p5-rel-box">
          <div class="sec-label" style="margin-bottom:0.8mm;">
            <strong>工程可靠性与交付实践</strong>
            <span>明确区分本地主线与历史 ECS 版本</span>
          </div>
          <ul class="p5-rel-list">
            <li><strong>Transactional Outbox + 稳定 eventId：</strong>业务写入与待投递事件同事务提交，以认领令牌、租约续期与有限重试恢复投递；接收端凭唯一键与内容摘要实现幂等导入（历史正式验收确认重复提交与重放复用原工单）。</li>
            <li><strong>RabbitMQ 可靠消息：</strong>Publisher Confirm 与 Return 识别发布异常，配合事务内消费去重与死信重放。<span style="color:#667b72;">（注：Return 与死信重放为本地主线验证增强，独立于历史 ECS 发布版本；不宣称 Exactly Once 或绝对不丢失。）</span></li>
            <li><strong>自动化测试与发布回退：</strong>覆盖 JUnit/Mockito、MySQL 定向回归、Playwright E2E、GitHub Actions CI、Nginx 反向代理及 ECS 版本指针发布与回退实践。</li>
          </ul>
        </div>

        <div class="p5-codeville-box">
          <div class="sec-label" style="margin-bottom:0.8mm;">
            <strong>前端工程补充 · Portal / Codeville 三维小镇</strong>
            <span>Three.js + Blender GLB</span>
          </div>
          <div class="p5-cv-top">
            <img src="${assetUri('p-codeville.jpg')}" alt="Codeville Three.js 三维交互小镇真实画面"/>
            <p class="caption" style="margin:0;font-size:7.9pt;">
              以 Three.js 接入 Blender GLB 微缩小镇，内置 API 请求、工单投递与客服消息三条交互式机制演示，结合 Meshopt 压缩、按需加载、场景复用与 WebGL 资源显式释放。
            </p>
          </div>
          <div class="p5-cv-metrics">
            <div>
              <span class="k">GLB 资产体积（Meshopt）</span>
              <strong>13.81 → 7.59 MB</strong>
            </div>
            <div>
              <span class="k">10 Mbit/s 模拟可拾取中位数</span>
              <strong>13.69 → 8.52 s</strong>
            </div>
          </div>
          <p class="caption" style="margin:0;font-size:7.1pt;color:#667b72;">
            口径说明：历史特定构建本机模拟 10 Mbit/s 网络下点击启用至场景可拾取中位数（−45% 体积），不代表整站首屏或所有线上设备表现。
          </p>
        </div>
      </div>

      <!-- BOTTOM BAND: Verified Public Entry Links -->
      <div class="p5-links-box">
        <div class="sec-label" style="margin-bottom:0;color:#8ea99c;">
          <strong style="color:#ffffff;">在线演示与开源仓库入口（全部为真实可点击公网链接）</strong>
          <span style="color:#7be8be;">PUBLIC LINKS &amp; ARCHIVE</span>
        </div>
        <div class="p5-links-grid">
          <div class="p5-link-cell">
            <span class="lbl">个人网站 &amp; GITHUB</span>
            <a href="${PUBLIC_LINKS.home.url}">${PUBLIC_LINKS.home.label} ↗</a>
            <a class="sub-a" href="${PUBLIC_LINKS.github.url}">${PUBLIC_LINKS.github.label} ↗</a>
          </div>
          <div class="p5-link-cell">
            <span class="lbl">NEXUS · API 平台</span>
            <a href="${PUBLIC_LINKS.products.nexus.liveUrl}">${PUBLIC_LINKS.products.nexus.liveLabel} ↗</a>
            <a class="sub-a" href="${PUBLIC_LINKS.products.nexus.repoUrl}">源码仓库 ↗</a>
          </div>
          <div class="p5-link-cell">
            <span class="lbl">NEWCRISP · 在线客服</span>
            <a href="${PUBLIC_LINKS.products.newcrisp.liveUrl}">${PUBLIC_LINKS.products.newcrisp.liveLabel} ↗</a>
            <a class="sub-a" href="${PUBLIC_LINKS.products.newcrisp.repoUrl}">源码仓库 ↗</a>
          </div>
          <div class="p5-link-cell">
            <span class="lbl">FLOWOPS &amp; CODEVILLE</span>
            <a href="${PUBLIC_LINKS.products.flowops.liveUrl}">${PUBLIC_LINKS.products.flowops.liveLabel} ↗</a>
            <a class="sub-a" href="${PUBLIC_LINKS.codeville.url}">Codeville 3D ↗</a>
            <span class="pending">Living Blueprint：待发布</span>
          </div>
        </div>
        <div class="p5-privacy-note">
          <span>${PORTFOLIO_META.contactConfig.publicNotice}</span>
          <span class="mono">${PORTFOLIO_META.baselineNote}</span>
        </div>
      </div>
    </div>
    ${footerBar(5)}
  </section>`
}

export function buildPortfolioHtml() {
  const css = fs.readFileSync(CSS_PATH, 'utf8')
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>${PORTFOLIO_META.titleZh} · ${PORTFOLIO_META.titleEn}</title>
  <meta name="author" content="${PORTFOLIO_META.author}" />
  <meta name="subject" content="Engineering Portfolio — Nexus, NewCrisp, FlowOps &amp; Codeville" />
  <style>${css}</style>
</head>
<body>
  ${renderPage1()}
  ${renderPage2()}
  ${renderPage3()}
  ${renderPage4()}
  ${renderPage5()}
</body>
</html>`
}
