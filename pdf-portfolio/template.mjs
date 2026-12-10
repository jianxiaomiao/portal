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
      <span>${PORTFOLIO_META.brandZh} / LIVING BLUEPRINT · 工程项目集</span>
    </div>
    <span class="p-head-center">${PORTFOLIO_META.brandZh} · ${PORTFOLIO_META.roleTarget}</span>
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
  const { contactConfig } = PORTFOLIO_META
  return `
  <section class="page bg-blueprint" data-page="1">
    ${headerBar('01', 'OVERVIEW')}
    <div class="p-body">
      <!-- Top Cover & Personal Positioning Masthead -->
      <div class="p1-hero">
        <div>
          <span class="kicker">${PORTFOLIO_META.brandZh} / LIVING BLUEPRINT · ENGINEERING PORTFOLIO · ${PORTFOLIO_META.version}</span>
          <h1 class="p1-display serif">让软件运行，<br/>让系统相连。</h1>
          <div class="p1-author-bar">
            <strong>${PORTFOLIO_META.author}</strong>
            <span class="sep">·</span>
            <span>${PORTFOLIO_META.education}</span>
            <span class="p1-role-chip">${PORTFOLIO_META.roleTarget}</span>
          </div>
          <div class="p1-contact-strip">
            <span>手机 <a href="${contactConfig.phoneHref}">${contactConfig.phone}</a></span>
            <span>邮箱 <a href="${contactConfig.emailHref}">${contactConfig.email}</a></span>
          </div>
        </div>

        <aside class="p1-toc">
          <div class="p1-toc-head">CONTENTS · 五页阅读路线与简历入口</div>
          <ol class="p1-toc-list">
            <li><span class="num">01</span><strong>生态总览</strong><span class="sub">定位与三套系统</span></li>
            <li><span class="num">02</span><strong>Nexus</strong><span class="sub">多端 · API · 索引</span></li>
            <li><span class="num">03</span><strong>NewCrisp</strong><span class="sub">双窗口 · Shadow DOM</span></li>
            <li><span class="num">04</span><strong>FlowOps</strong><span class="sub">七态工单 · 乐观锁</span></li>
            <li><span class="num">05</span><strong>Connected</strong><span class="sub">双支拓扑 · 交付入口</span></li>
          </ol>
          <div class="p1-toc-links">
            <a class="link-pill emerald" href="${PUBLIC_LINKS.resumes.backend.url}">${PUBLIC_LINKS.resumes.backend.label} ↗</a>
            <a class="link-pill emerald" href="${PUBLIC_LINKS.resumes.fullstack.url}">${PUBLIC_LINKS.resumes.fullstack.label} ↗</a>
            <a class="link-pill dark" href="${PUBLIC_LINKS.home.url}">个人网站 ↗</a>
            <a class="link-pill" href="${PUBLIC_LINKS.github.url}">GitHub ↗</a>
          </div>
        </aside>
      </div>

      <!-- Asymmetric 3-Product Showcase (A4 Portrait) -->
      <div style="display:flex;flex-direction:column;gap:3.6mm;">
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
              <span class="badge green">P2</span>
            </div>
            <span class="p1-prod-role">开发者 API 开放平台</span>
            <p class="p1-prod-desc">
              应用凭证、共享配额与开放接口平台，覆盖 Web 控制台、Electron 桌面端与 uni-app Android 端。
            </p>
            <ul class="p1-prod-bullets">
              <li>Application 30 天共享配额与原子扣减</li>
              <li>Hash 同步接口与异步网页截图（幂等键 + 串行轮询）</li>
              <li>已配置 Webhook 时终态与 Outbox 同事务投递</li>
            </ul>
            <div class="link-pills" style="margin-top:0.8mm;">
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
                <span class="win-title"><img src="${assetUri('mark-newcrisp.png')}" alt=""/>chat.myxiaomiao.com</span>
                <span class="win-src">本地隔离实拍</span>
              </div>
              <img class="win-img" src="${assetUri('p-nc-hero.jpg')}" alt="NewCrisp 多租户实时客服工作台"/>
            </div>
            <div class="p1-prod-logo-row" style="justify-content:space-between;">
              <div style="display:flex;align-items:center;gap:1.8mm;">
                <img src="${assetUri('mark-newcrisp.png')}" alt="NewCrisp"/>
                <strong style="font-size:11pt;">NewCrisp</strong>
                <span class="badge green">P3</span>
              </div>
              <span class="mono" style="font-size:8.4pt;color:#266f56;font-weight:700;">多租户实时在线客服</span>
            </div>
            <p class="p1-prod-desc" style="font-size:9.5pt;">
              第三方站点单行脚本嵌入 Widget（Shadow DOM 样式隔离 + 按需 iframe）与多租户坐席工作台，实现幂等发送、独立 ACK、会话级 seq 与断线补拉。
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
              <div style="display:flex;align-items:center;gap:1.8mm;">
                <img src="${assetUri('mark-flowops.png')}" alt="FlowOps"/>
                <strong style="font-size:11pt;">FlowOps</strong>
                <span class="badge blue">P4</span>
              </div>
              <span class="mono" style="font-size:8.4pt;color:#356390;font-weight:700;">多租户企业工单平台</span>
            </div>
            <p class="p1-prod-desc" style="font-size:9.5pt;">
              企业内外部工单协作平台，围绕服务端状态机、部门数据范围、version 乐观锁并发控制、SLA 策略与 Outbox / RabbitMQ 实现可靠流转。
            </p>
          </article>
        </div>
      </div>

      <!-- Bottom Band: System Relationship Preview SVG (1:1 pt calibrated) + Engineering Scope -->
      <div class="p1-bottom-band">
        <div class="p1-preview-box">
          <div class="sec-label" style="margin-bottom:1mm;">
            <strong>系统关系预告</strong>
            <span>独立运行 · 完整拓扑见 P5</span>
          </div>
          <svg viewBox="0 0 296 68" style="width:100%;height:auto;display:block;" aria-label="Nexus 分别连接 NewCrisp 与 FlowOps 的系统预告图">
            <defs>
              <marker id="p1g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#266f56"/>
              </marker>
              <marker id="p1b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#356390"/>
              </marker>
              <marker id="p1bl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#356390"/>
              </marker>
            </defs>
            <rect x="2" y="16" width="68" height="34" rx="5" fill="#1a2e26"/>
            <text x="36" y="31" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="700">Nexus</text>
            <text x="36" y="43" text-anchor="middle" fill="#bed0c7" font-size="8" font-family="Menlo, monospace">API 发起端</text>

            <path d="M 72 25 C 118 18 150 15 198 15" fill="none" stroke="#266f56" stroke-width="1.8" marker-end="url(#p1g)"/>
            <text x="135" y="11" text-anchor="middle" fill="#266f56" font-size="8.4" font-weight="700">一次性授权 · 客服接入</text>

            <path d="M 72 40 C 118 44 150 45 198 45" fill="none" stroke="#356390" stroke-width="1.8" marker-end="url(#p1b)"/>
            <text x="135" y="39" text-anchor="middle" fill="#356390" font-size="8.4" font-weight="700">Outbox 工单可靠投递</text>
            <path d="M 198 54 C 152 60 116 58 74 47" fill="none" stroke="#356390" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#p1bl)"/>
            <text x="135" y="66" text-anchor="middle" fill="#356390" font-size="8">⇠ 业务回执返回 Nexus</text>

            <rect x="202" y="3" width="92" height="23" rx="4.5" fill="#eaf5f0" stroke="#266f56" stroke-width="1"/>
            <text x="248" y="18" text-anchor="middle" fill="#1a2e26" font-size="9" font-weight="700">NewCrisp 客服</text>

            <rect x="202" y="35" width="92" height="23" rx="4.5" fill="#edf4fa" stroke="#356390" stroke-width="1"/>
            <text x="248" y="50" text-anchor="middle" fill="#1a2e26" font-size="9" font-weight="700">FlowOps 工单</text>
          </svg>
        </div>

        <div class="p1-cap-box">
          <div class="sec-label" style="margin-bottom:1mm;">
            <strong>工程能力摘要</strong>
            <span>PRACTICE</span>
          </div>
          <div class="p1-cap-tags">
            <span class="p1-cap-tag">Java 后端工程</span>
            <span class="p1-cap-tag">Vue 3 &amp; TS</span>
            <span class="p1-cap-tag">实时通信与跨端</span>
            <span class="p1-cap-tag">数据库与消息可靠</span>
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
          <strong>多端产品架构 · 源码共享与安全边界</strong>
          <span>WEB + ELECTRON 共享 VUE 源码  |  ANDROID 独立 UI</span>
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
                <span class="win-src">隔离实拍</span>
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
            <strong>Web + Electron：</strong>共享 <code>nexus-console</code> 源码；Electron 开启 <code>contextIsolation</code>、关闭 <code>nodeIntegration</code>，经受限 IPC 接入主进程会话。
          </div>
          <div>
            <strong>uni-app Android：</strong>复用认证协议与管理 API，独立适配移动 UI，使用 <strong>Keystore + AES-GCM</strong> 保护刷新令牌（桌面安装与真机验证属历史独立批次）。
          </div>
        </div>
      </div>

      <!-- MIDDLE BAND: Dark-Obsidian API Execution Theater (Real Phase 1 Full Paths, 1:1 pt SVG) -->
      <div class="p2-api-stage">
        <div class="p2-api-head">
          <strong>API 执行过程 · 真实隔离实测（小淼测试应用 · 30 天共享配额）</strong>
          <span class="mono">前缀 /v1/web/screenshot-jobs（步 3–4 简写）</span>
        </div>

        <!-- 1:1 pt Vector Flow Strip (500pt wide -> 1 unit = 1 pt) -->
        <svg viewBox="0 0 500 54" style="width:100%;height:auto;display:block;" aria-label="Nexus 真实 API 路径与共享配额演进流程">
          <defs>
            <marker id="p2a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#52d4a3"/>
            </marker>
          </defs>
          <rect x="1" y="2" width="109" height="50" rx="5" fill="#182c24" stroke="#52d4a3" stroke-width="1"/>
          <text x="8" y="16" fill="#7be8be" font-size="8.4" font-family="Menlo, monospace" font-weight="700">1. POST</text>
          <text x="8" y="29" fill="#ffffff" font-size="8.3" font-family="Menlo, monospace">/v1/utils/hash</text>
          <text x="8" y="44" fill="#d9ece3" font-size="8.5">200 (16ms) · 配额 0→1</text>

          <line x1="112" y1="27" x2="123" y2="27" stroke="#52d4a3" stroke-width="1.6" marker-end="url(#p2a)"/>

          <rect x="125" y="2" width="131" height="50" rx="5" fill="#182c24" stroke="#e0ba7b" stroke-width="1"/>
          <text x="132" y="16" fill="#f0d097" font-size="8.4" font-family="Menlo, monospace" font-weight="700">2. POST 异步创建</text>
          <text x="132" y="29" fill="#ffffff" font-size="8.2" font-family="Menlo, monospace">/v1/web/screenshot-jobs</text>
          <text x="132" y="44" fill="#d9ece3" font-size="8.5">201 QUEUED · 配额 1→2</text>

          <line x1="258" y1="27" x2="269" y2="27" stroke="#52d4a3" stroke-width="1.6" marker-end="url(#p2a)"/>

          <rect x="271" y="2" width="108" height="50" rx="5" fill="#182c24" stroke="#78b6ef" stroke-width="1"/>
          <text x="278" y="16" fill="#a2d0f9" font-size="8.4" font-family="Menlo, monospace" font-weight="700">3. GET (前缀简写)</text>
          <text x="278" y="29" fill="#ffffff" font-size="8.3" font-family="Menlo, monospace">.../{jobId}</text>
          <text x="278" y="44" fill="#d9ece3" font-size="8.5">RUNNING · 不扣额</text>

          <line x1="381" y1="27" x2="392" y2="27" stroke="#52d4a3" stroke-width="1.6" marker-end="url(#p2a)"/>

          <rect x="394" y="2" width="105" height="50" rx="5" fill="#1b352b" stroke="#52d4a3" stroke-width="1.2"/>
          <text x="401" y="16" fill="#7be8be" font-size="8.4" font-family="Menlo, monospace" font-weight="700">4. GET (前缀简写)</text>
          <text x="401" y="29" fill="#ffffff" font-size="8.3" font-family="Menlo, monospace">.../{jobId}/result</text>
          <text x="401" y="44" fill="#ffffff" font-size="8.5" font-weight="700">200 PNG · 保持 2</text>
        </svg>

        <div class="p2-api-screens">
          <div class="win is-dark">
            <div class="win-bar">
              <div class="win-dots"><span></span><span></span><span></span></div>
              <span class="win-title">Hash · HTTP 200</span>
              <span class="win-src">16 ms · 掩码</span>
            </div>
            <img class="win-img" src="${assetUri('p-nx-hash-resp.jpg')}" alt="Nexus API 调试台 SHA256 返回 HTTP 200"/>
          </div>

          <div class="win is-dark">
            <div class="win-bar">
              <div class="win-dots"><span></span><span></span><span></span></div>
              <span class="win-title">异步截图 · SUCCEEDED</span>
              <span class="win-src">1/2</span>
            </div>
            <img class="win-img" src="${assetUri('p-nx-async-res.jpg')}" alt="Nexus 异步截图任务成功界面"/>
          </div>

          <div class="p2-api-ev">
            <span class="ev-k">部分截图结果证据</span>
            <img src="${assetUri('p-nx-png-ev.jpg')}" alt="第三方网页异步截图返回的部分 PNG 结果证据"/>
            <p>
              <strong>PNG · 103.5 KB (1280×720)</strong><br/>
              标注为<strong>部分截图</strong>（超时外链略过），非全页无异常结果。
            </p>
          </div>
        </div>

        <div class="p2-api-foot">
          <strong>可靠机制边界：</strong><code>Idempotency-Key</code> 防超时重复扣额；前端 <code>AbortController</code> + 代次取消本地轮询（不取消服务端执行）；已配置 Webhook 时终态与 Outbox 同事务落库、有限重试并由接收端去重。
        </div>
      </div>

      <!-- LOWER BAND: Verified Backend Engineering Evidence (Enlarged 8.6-9.2pt Scopes) -->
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
            <svg viewBox="0 0 175 18" style="width:100%;height:auto;display:block;" aria-hidden="true">
              <rect x="0" y="1" width="175" height="5" rx="2.5" fill="#90a599"/>
              <rect x="0" y="10" width="175" height="6" rx="3" fill="#dce2d9"/>
              <rect x="0" y="10" width="22" height="6" rx="3" fill="#266f56"/>
              <text x="27" y="16" fill="#266f56" font-size="8.4" font-family="Menlo, monospace" font-weight="700">−87.5% 单次扫描</text>
            </svg>
            <div class="p2-m-title">联合覆盖索引优化两条分组 SQL</div>
            <p class="p2-m-scope">
              按日与按 API 两条分组 SQL <strong>各自单次</strong>扫描量（非整库）。MySQL 8.4.10 隔离环境，1 App / 8 Key / 每 Key 1 万条，查单 Key 近 30 天（COUNT 另计）。
            </p>
          </article>

          <article class="p2-m-item">
            <div class="p2-m-num mono">
              <span class="old">46.51%</span><span class="arr">→</span><strong class="new">3.85%</strong><span class="unit">503</span>
            </div>
            <svg viewBox="0 0 175 18" style="width:100%;height:auto;display:block;" aria-hidden="true">
              <rect x="0" y="1" width="175" height="5" rx="2.5" fill="#dce2d9"/>
              <rect x="0" y="1" width="81" height="5" rx="2.5" fill="#b58643"/>
              <rect x="0" y="10" width="175" height="6" rx="3" fill="#dce2d9"/>
              <rect x="0" y="10" width="8" height="6" rx="3" fill="#266f56"/>
              <text x="13" y="16" fill="#266f56" font-size="8.4" font-family="Menlo, monospace" font-weight="700">893 → 74 / 1,920 请求</text>
            </svg>
            <div class="p2-m-title">本机同场 Redis 停机故障降级</div>
            <p class="p2-m-scope">
              同机同 JAR（V16 vs V17）各两段有效 10 秒窗口共 1,920 个汇总请求，回源许可均为 4。仅表述本机故障降级对照。
            </p>
          </article>

          <article class="p2-m-item">
            <div class="p2-m-num mono">
              <span class="old">10 组</span><span class="arr">→</span><strong class="new">1 组</strong><span class="unit">SQL</span>
            </div>
            <div class="p2-m-title" style="margin-top:2.2mm;">32 并发同键冷请求合并</div>
            <p class="p2-m-scope">
              <code>CompletableFuture</code> 合并同键查询、<code>Semaphore</code> 限流回源；三轮冷启动每轮汇总 SQL 均由 10 组降至 1 组。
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

      <!-- HERO VISUAL: Real Same-Session Dual Windows + Enlarged 1:1 pt Bidirectional Vector Bus -->
      <div>
        <div class="sec-label">
          <strong>真实同会话双端对照 · 访客 Widget ⇄ 坐席工作台</strong>
          <span>本地隔离实拍 · 承接 PNG 下载咨询</span>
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

          <!-- Center Lightweight Vector Bus (1:1 pt calibrated: 100pt wide) -->
          <div class="p3-bus-col">
            <svg viewBox="0 0 100 206" style="width:100%;height:auto;display:block;" aria-label="访客与坐席双向 WebSocket 消息与独立 ACK 示意">
              <defs>
                <marker id="p3r" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#266f56"/>
                </marker>
                <marker id="p3l" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#1a4e3c"/>
                </marker>
                <marker id="p3ack" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#9e7232"/>
                </marker>
              </defs>
              <!-- seq 1 -->
              <text x="50" y="18" text-anchor="middle" fill="#266f56" font-size="9" font-family="Menlo, monospace" font-weight="700">seq: 1 上行 →</text>
              <path d="M 3 30 C 28 30 36 70 50 70 C 64 70 72 30 95 30" fill="none" stroke="#266f56" stroke-width="2" marker-end="url(#p3r)"/>
              <!-- Independent ACK branch -->
              <path d="M 34 78 C 20 80 12 72 4 58" fill="none" stroke="#9e7232" stroke-width="1.5" stroke-dasharray="3.5 2.5" marker-end="url(#p3ack)"/>
              <text x="15" y="51" text-anchor="middle" fill="#9e7232" font-size="8.6" font-family="Menlo, monospace" font-weight="700">ACK</text>

              <!-- Central Server Node -->
              <rect x="4" y="72" width="92" height="58" rx="6" fill="#11201a" stroke="#266f56" stroke-width="1.2"/>
              <text x="50" y="90" text-anchor="middle" fill="#6fe3b7" font-size="9" font-family="Menlo, monospace" font-weight="700">WSS SERVER</text>
              <text x="50" y="105" text-anchor="middle" fill="#eef3ec" font-size="8.6">会话行锁 · 递增 seq</text>
              <text x="50" y="120" text-anchor="middle" fill="#bed0c7" font-size="8" font-family="Menlo, monospace">clientMsgId 去重</text>

              <!-- seq 2 -->
              <path d="M 97 168 C 72 168 64 132 50 132 C 36 132 28 168 5 168" fill="none" stroke="#1a4e3c" stroke-width="2" marker-end="url(#p3l)"/>
              <text x="50" y="185" text-anchor="middle" fill="#1a4e3c" font-size="9" font-family="Menlo, monospace" font-weight="700">← seq: 2 回复</text>

              <!-- Independent ACK branch -->
              <path d="M 66 130 C 80 130 88 138 96 150" fill="none" stroke="#9e7232" stroke-width="1.5" stroke-dasharray="3.5 2.5" marker-end="url(#p3ack)"/>
              <text x="86" y="160" text-anchor="middle" fill="#9e7232" font-size="8.6" font-family="Menlo, monospace" font-weight="700">ACK</text>

              <text x="50" y="201" text-anchor="middle" fill="#5d736a" font-size="8.4" font-weight="700">已读水位独立同步</text>
            </svg>
          </div>

          <div class="win">
            <div class="win-bar">
              <div class="win-dots"><span></span><span></span><span></span></div>
              <span class="win-title"><img src="${assetUri('mark-newcrisp.png')}" alt=""/>客服工作台 · 坐席 B</span>
              <span class="win-src">同会话 · 已读</span>
            </div>
            <img class="p3-agent-img" src="${assetUri('p-nc-agent.jpg')}" alt="NewCrisp 客服工作台收到消息并回复后显示已读"/>
          </div>
        </div>
      </div>

      <!-- MIDDLE BAND: Bidirectional Message Narrative (Corrected Independent ACK/Push Semantics) -->
      <div class="p3-timeline">
        <div class="sec-label" style="margin-bottom:0;">
          <strong>双向消息状态演进 · 独立语义边界</strong>
          <span>发送 ACK 与对端推送语义独立，不保证固定先后顺序 · ACK ≠ 已读</span>
        </div>
        <div class="p3-steps">
          <div class="p3-step">
            <span class="sn">01 乐观发送</span>
            <strong>访客发起提问</strong>
            <p>发送 PNG 下载咨询，前端先渲染本地气泡并附唯一 <code>clientMessageId</code>。</p>
          </div>
          <div class="p3-step">
            <span class="sn">02 持久定序</span>
            <strong>分配 seq: 1</strong>
            <p>服务端按幂等键去重落库，持会话行锁分配单会话内递增 <code>seq: 1</code>。</p>
          </div>
          <div class="p3-step">
            <span class="sn">03 独立语义</span>
            <strong>ACK 与推送独立</strong>
            <p>向发送端返回 <code>message.ack</code>，向坐席推送消息；语义独立，不保证固定先后顺序。</p>
          </div>
          <div class="p3-step">
            <span class="sn">04 坐席回复</span>
            <strong>分配 seq: 2 下行</strong>
            <p>坐席 B 回复下载位置，落库定序 <code>seq: 2</code> 推送至访客窗口。</p>
          </div>
          <div class="p3-step">
            <span class="sn">05 阅读水位</span>
            <strong>已读独立同步</strong>
            <p>客户端阅读后上报水位亮起「已读」，明确区分落库 ACK 与对端已读。</p>
          </div>
        </div>
      </div>

      <!-- LOWER BAND: Enlarged 1:1 pt Embedded Widget Cutaway SVG + Reliability Highlights -->
      <div class="p3-bottom">
        <div class="p3-panel">
          <div class="sec-label" style="margin-bottom:0.6mm;">
            <strong>嵌入式 Widget 技术剖面</strong>
            <span>样式隔离 ≠ 安全沙箱</span>
          </div>
          <svg viewBox="0 0 278 148" style="width:100%;height:auto;display:block;" aria-label="第三方宿主页面、Shadow DOM 外壳与跨源 iframe 聊天应用分层剖面">
            <defs>
              <marker id="p3pm" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#266f56"/>
              </marker>
            </defs>
            <!-- Layer 1: Host Page -->
            <rect x="2" y="2" width="274" height="144" rx="6" fill="#f3f5ee" stroke="#90a398" stroke-width="1" stroke-dasharray="4 3"/>
            <text x="10" y="18" fill="#1a2e26" font-size="9" font-weight="700">第三方宿主页面（&lt;script data-site&gt; 单行挂载）</text>

            <!-- Layer 2: Shadow DOM Shell -->
            <rect x="9" y="25" width="260" height="114" rx="5.5" fill="#eaf5f0" stroke="#266f56" stroke-width="1.2"/>
            <text x="17" y="40" fill="#1a5843" font-size="8.6" font-weight="700">Shadow DOM 外壳 · 仅样式隔离（非完整安全沙箱）</text>

            <!-- Layer 3: Lazy iframe -->
            <rect x="16" y="48" width="160" height="84" rx="5" fill="#ffffff" stroke="#1a2e26" stroke-width="1.2"/>
            <text x="23" y="62" fill="#1a2e26" font-size="8.6" font-weight="700">按需挂载跨源 iframe</text>
            <rect x="23" y="69" width="146" height="56" rx="4" fill="#11201a"/>
            <text x="30" y="84" fill="#7be8be" font-size="8.5" font-family="Menlo, monospace" font-weight="700">独立聊天应用 (Vue3+WSS)</text>
            <text x="30" y="99" fill="#eef3ec" font-size="8.4">乐观消息 · afterSeq 补拉</text>
            <text x="30" y="114" fill="#bed0c7" font-size="8">隐藏面板保留会话连接</text>

            <!-- Security & postMessage Boundary Box -->
            <rect x="184" y="48" width="78" height="84" rx="5" fill="#fcfbf7" stroke="#9e7232" stroke-width="1"/>
            <text x="190" y="63" fill="#704d19" font-size="8.6" font-weight="700">通信与约束</text>
            <text x="190" y="79" fill="#3c5249" font-size="8.2">· postMessage</text>
            <text x="190" y="94" fill="#3c5249" font-size="8.2">· 宿主 Origin</text>
            <text x="190" y="109" fill="#3c5249" font-size="8.2">· 服务端 CSP</text>
            <text x="190" y="122" fill="#3c5249" font-size="7.8" font-family="Menlo, monospace">frame-ancestors</text>
            <line x1="176" y1="90" x2="183" y2="90" stroke="#266f56" stroke-width="1.4" marker-end="url(#p3pm)"/>
          </svg>
          <p class="caption" style="margin:0;font-size:8.6pt;">
            <strong>边界说明：</strong>严格区分 Shadow DOM 样式隔离与跨源 iframe 职责；不宣称完整双向来源校验或绝对安全隔离。
          </p>
        </div>

        <div class="p3-panel">
          <div>
            <div class="sec-label" style="margin-bottom:1.4mm;">
              <strong>实时通信工程亮点</strong>
              <span>STATE &amp; RECOVERY</span>
            </div>
            <ul class="p3-list">
              <li><strong>发送幂等：</strong>客户端附 <code>clientMessageId</code>，重试命中唯一约束不产生重复气泡。</li>
              <li><strong>会话级定序：</strong>服务端持会话行锁分配单会话内单调递增 <code>seq</code>。</li>
              <li><strong>乐观发送收敛：</strong>先渲染本地气泡，收到服务端确认后按 ID 合并收敛。</li>
              <li><strong>断线与缺口补拉：</strong>重连或发现序号缺口时按最大 <code>afterSeq</code> 分页补拉。</li>
              <li><strong>丢 ACK 重试：</strong>超时后支持复用原 <code>clientMessageId</code> 安全重发。</li>
            </ul>
          </div>
          <div class="p3-honesty">
            <strong>验收边界：</strong>历史正式 WSS 验收覆盖双向收发与断线补拉；丢 ACK 专项已有实现与自动化用例，但缺少独立通过报告，不冒充真实故障验收。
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
      <div style="display:flex;flex-direction:column;gap:2.2mm;">
        <div class="p4-anchor-row mono">
          <span>业务锚点：<strong>OPS-20261209-0002</strong> · 小淼测试用例 | 截图结果核查（P2）</span>
          <span>本次测试单实际路径（非所有工单须经全态）</span>
        </div>

        <div class="p4-rail-box">
          <div class="sec-label" style="margin-bottom:0;">
            <strong>七阶段状态机路径与乐观锁版本演进（version v0 → v6）</strong>
            <span>高亮节点对应下方三张紧裁详情切片</span>
          </div>
          <div class="p4-rail">${railHtml}</div>
        </div>
      </div>

      <!-- Main Visual: 3 Tightly Re-Cropped Detail Drawers (OPEN v0, PROCESSING v3, CLOSED v6) -->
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
            发起人创建核查工单，<code>version = 0</code>，处理人「未分派」，待按租户/部门数据范围分派。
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
            <span class="tr-line">ACCEPTED → PROCESSING (19:35:04)</span>
            经分派（v1）与接单（v2）进入处理中（v3），处理人更新为 <code>2</code>，操作区切为「提交方案」。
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
            <span class="tr-line">RESOLVED → CLOSED (19:35:08)</span>
            提交方案（v4）并经发起人验收（v5）后关闭（v6），完整记录本次七阶段工单流转历史。
          </div>
        </article>
      </div>

      <!-- Lower Band: Real Conditional-Update SQL + Stage-Mapped Mechanisms + Department Queue -->
      <div class="p4-bottom">
        <div class="p4-sql-box">
          <div class="sec-label" style="margin-bottom:0;color:#97b4a6;">
            <strong style="color:#ffffff;">并发领取条件更新（TicketServiceImpl）</strong>
            <span style="color:#78b6ef;">乐观锁 · 冲突返回 409</span>
          </div>
          <pre class="p4-sql"><span class="kw">UPDATE</span> ticket
<span class="kw">SET</span> status = <span class="kw">'ACCEPTED'</span>, current_assignee_id = :actorId,
    first_response_at = :now, response_sla_status = :sla,
    version = version + 1
<span class="kw">WHERE</span> tenant_id = :tenantId <span class="kw">AND</span> id = :ticketId
  <span class="kw">AND</span> handling_department_id = :dept <span class="kw">AND</span> version = :version
  <span class="kw">AND</span> status = <span class="kw">'ASSIGNED'</span> <span class="kw">AND</span> current_assignee_id <span class="kw">IS NULL</span>;
<span class="cm">-- affected != 1 → HTTP 409，前端自动刷新队列</span></pre>
          <div class="p4-mech-grid">
            <div><strong>权限与范围：</strong>按租户、RBAC 与部门范围约束读写；前端按钮仅展示层，授权由后端执行。</div>
            <div><strong>状态机与 SLA：</strong>非法跳跃由状态机拦截；状态流转、历史与 Outbox 同事务提交，记录 SLA 状态。</div>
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
            <strong style="color:#1a2e26;">队列到闭环的产品完整度</strong><br/>
            内外部工单统一入部门队列、详情抽屉与流转历史；Nexus 导入的外部工单入队待领取，跨系统投递见 P5。
          </div>
        </div>
      </div>
    </div>
    ${footerBar(4)}
  </section>`
}

function renderPage5() {
  const { contactConfig } = PORTFOLIO_META
  return `
  <section class="page bg-topo-blueprint" data-page="5">
    ${headerBar('05', 'CONNECTED SYSTEMS')}
    <div class="p-body">
      <!-- Page Title -->
      <div class="page-title-row">
        <div class="page-title-top">
          <span class="kicker">05 / CONNECTED SYSTEMS · 跨系统协作与工程交付</span>
          <span class="badge green">两条独立业务集成分支 · 无强制串行依赖</span>
        </div>
        <div class="page-title-main">
          <h1 class="page-h1">三个独立产品，两条真实业务线路。</h1>
          <span class="stack-line">不依赖颜色唯一编码 · 实线为主业务流向，虚线为独立复核与反向回执</span>
        </div>
      </div>

      <!-- UPPER BAND: Print-Optimized Warm-Paper System Topology Blueprint (1:1 pt Calibrated SVG) -->
      <div class="p5-topo-card">
        <div class="sec-label" style="margin-bottom:0;">
          <strong>真实跨系统架构拓扑（Nexus 并行分出两条业务支路）</strong>
          <span>实线 = 主业务流  |  虚线 = 复核 / 回执</span>
        </div>

        <svg viewBox="0 0 508 198" style="width:100%;height:auto;display:block;" aria-label="Nexus 分别连接 NewCrisp 与 FlowOps 的完整系统拓扑图">
          <defs>
            <marker id="tG" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#266f56"/>
            </marker>
            <marker id="tB" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#356390"/>
            </marker>
            <marker id="tBack" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#214b73"/>
            </marker>
          </defs>

          <!-- Faint engineering crosshairs -->
          <line x1="252" y1="4" x2="252" y2="194" stroke="#dce2d9" stroke-width="0.8" stroke-dasharray="3 4"/>
          <line x1="138" y1="100" x2="360" y2="100" stroke="#dce2d9" stroke-width="0.8" stroke-dasharray="3 4"/>

          <!-- LEFT NODE: NEXUS -->
          <rect x="2" y="34" width="134" height="130" rx="7" fill="#fcfbf7" stroke="#1a2e26" stroke-width="1.5"/>
          <rect x="2" y="34" width="134" height="22" rx="6" fill="#1a2e26"/>
          <text x="10" y="49" fill="#ffffff" font-size="9.6" font-weight="700">Nexus · 发起端</text>
          <text x="10" y="71" fill="#1a2e26" font-size="8.6" font-weight="700">· 上：发起客服入口</text>
          <text x="12" y="84" fill="#4f665c" font-size="7.8" font-family="Menlo, monospace">/api/support/chat/launch</text>
          <line x1="10" y1="94" x2="128" y2="94" stroke="#d5ddd1" stroke-width="0.8"/>
          <text x="10" y="109" fill="#1a2e26" font-size="8.6" font-weight="700">· 下：提交外部工单</text>
          <text x="12" y="122" fill="#4f665c" font-size="8.2">业务记录+Outbox 同事务</text>
          <text x="12" y="135" fill="#214b73" font-size="8.2" font-weight="700">核验回执 → DELIVERED</text>
          <rect x="8" y="143" width="122" height="15" rx="3" fill="#edf4fa"/>
          <text x="69" y="153.5" text-anchor="middle" fill="#214b73" font-size="7.9" font-weight="700">两条独立分支·无串行依赖</text>

          <!-- TOP-RIGHT NODE: NEWCRISP -->
          <rect x="362" y="3" width="144" height="80" rx="7" fill="#eaf5f0" stroke="#266f56" stroke-width="1.4"/>
          <rect x="362" y="3" width="144" height="21" rx="6" fill="#266f56"/>
          <text x="370" y="17" fill="#ffffff" font-size="9.4" font-weight="700">NewCrisp · 分支 A 客服</text>
          <text x="370" y="37" fill="#1a2e26" font-size="8.4" font-weight="600">1. 校验来源与租户绑定</text>
          <text x="370" y="50" fill="#1a2e26" font-size="8.4" font-weight="600">2. 原子消费 → 本地会话</text>
          <text x="370" y="63" fill="#3c5249" font-size="8">3. 退出失效依赖复核时点</text>
          <text x="370" y="75" fill="#52685e" font-size="7.8">（非立即失效·非标准 OIDC）</text>

          <!-- EXPLICIT NON-CONNECTION DIVIDER -->
          <rect x="364" y="88" width="140" height="19" rx="9.5" fill="#f8f1e4" stroke="#9e7232" stroke-width="0.9" stroke-dasharray="3 2"/>
          <text x="434" y="100.5" text-anchor="middle" fill="#704d19" font-size="8" font-weight="700">NewCrisp ✕ FlowOps 无直接链路</text>

          <!-- BOTTOM-RIGHT NODE: FLOWOPS -->
          <rect x="362" y="112" width="144" height="83" rx="7" fill="#edf4fa" stroke="#356390" stroke-width="1.4"/>
          <rect x="362" y="112" width="144" height="21" rx="6" fill="#356390"/>
          <text x="370" y="126" fill="#ffffff" font-size="9.4" font-weight="700">FlowOps · 分支 B 工单</text>
          <text x="370" y="146" fill="#1a2e26" font-size="8.4" font-weight="600">1. 稳定 eventId 幂等导入</text>
          <text x="370" y="159" fill="#214b73" font-size="8.4" font-weight="700">2. 导入后即返回业务回执</text>
          <line x1="370" y1="166" x2="498" y2="166" stroke="#c3d7eb" stroke-width="0.8"/>
          <text x="370" y="178" fill="#3c5249" font-size="8">3. 独立阶段：部门队列领取</text>
          <text x="370" y="190" fill="#52685e" font-size="7.8">（领取非回执前置条件）</text>

          <!-- BRANCH A (GREEN SOLID) Nexus -> NewCrisp -->
          <path d="M 138 70 C 204 54 278 46 358 46" fill="none" stroke="#266f56" stroke-width="2" marker-end="url(#tG)"/>
          <circle cx="192" cy="58" r="3.2" fill="#fcfbf7" stroke="#266f56" stroke-width="1.8"/>
          <text x="192" y="49" text-anchor="middle" fill="#1a2e26" font-size="8.6" font-weight="700">短时一次性授权</text>
          <text x="192" y="72" text-anchor="middle" fill="#52685e" font-size="8">原值不上屏</text>

          <circle cx="294" cy="47" r="3.2" fill="#fcfbf7" stroke="#266f56" stroke-width="1.8"/>
          <text x="294" y="38" text-anchor="middle" fill="#1a2e26" font-size="8.6" font-weight="700">校验 · 原子消费</text>
          <text x="294" y="61" text-anchor="middle" fill="#266f56" font-size="8" font-family="Menlo, monospace">/launch/nexus</text>

          <!-- SEPARATE AUXILIARY LOOP: Upstream Session Re-check -->
          <path d="M 360 17 C 288 2 204 12 138 46" fill="none" stroke="#266f56" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#tG)"/>
          <rect x="176" y="4" width="166" height="17" rx="4" fill="#eaf5f0" stroke="#266f56" stroke-width="0.8"/>
          <text x="259" y="15.5" text-anchor="middle" fill="#1a5843" font-size="8.2" font-weight="700">⇠ 独立上游会话复核（非首次同步末端）</text>

          <!-- BRANCH B (BLUE SOLID) Nexus -> FlowOps -->
          <path d="M 138 122 C 204 132 278 140 358 140" fill="none" stroke="#356390" stroke-width="2" marker-end="url(#tB)"/>
          <circle cx="190" cy="129" r="3.2" fill="#fcfbf7" stroke="#356390" stroke-width="1.8"/>
          <text x="190" y="120" text-anchor="middle" fill="#1a2e26" font-size="8.6" font-weight="700">同事务 Outbox</text>

          <circle cx="294" cy="138" r="3.2" fill="#fcfbf7" stroke="#356390" stroke-width="1.8"/>
          <text x="294" y="129" text-anchor="middle" fill="#1a2e26" font-size="8.6" font-weight="700">Worker 认领投递</text>
          <text x="294" y="152" text-anchor="middle" fill="#356390" font-size="8" font-family="Menlo, monospace">/integration/v1/tickets</text>

          <!-- BRANCH B REVERSE RECEIPT (BLUE DASHED) FlowOps -> Nexus -->
          <path d="M 360 174 C 286 192 204 182 138 148" fill="none" stroke="#214b73" stroke-width="1.8" stroke-dasharray="6 4" marker-end="url(#tBack)"/>
          <rect x="156" y="174" width="194" height="19" rx="4" fill="#edf4fa" stroke="#356390" stroke-width="1"/>
          <text x="253" y="187" text-anchor="middle" fill="#1d4062" font-size="8.4" font-weight="700">⇠ 反向业务回执：OPS-20261127-0002</text>
        </svg>

        <!-- Historical 2026-11-27 ECS Evidence Thumbnails -->
        <div class="p5-ecs-strip">
          <div class="p5-ecs-item">
            <img src="${assetUri('p-ecs-nc.jpg')}" alt="ECS 历史实拍：客户收到坐席回复"/>
            <div><strong>分支 A 历史实拍</strong><span>11-27 ECS · 消息 ACK 与回读</span></div>
          </div>
          <div class="p5-ecs-item">
            <img src="${assetUri('p-ecs-nx.jpg')}" alt="ECS 历史实拍：Nexus 工单投递记录"/>
            <div><strong>分支 B 提交回写</strong><span>11-27 ECS · 201 · DELIVERED</span></div>
          </div>
          <div class="p5-ecs-item">
            <img src="${assetUri('p-fo-queue.jpg')}" alt="ECS 历史实拍：FlowOps 部门待领取队列"/>
            <div><strong>同号入队领取</strong><span>OPS-20261127-0002 单次入队</span></div>
          </div>
        </div>
      </div>

      <!-- MIDDLE BAND: Engineering Reliability & Portal/Codeville 3D Showcase -->
      <div class="p5-mid">
        <div class="p5-rel-box">
          <div class="sec-label" style="margin-bottom:0.6mm;">
            <strong>工程可靠性与交付实践</strong>
            <span>区分本地主线与历史 ECS</span>
          </div>
          <ul class="p5-rel-list">
            <li><strong>Outbox + 稳定 eventId：</strong>业务写入与待投递事件同事务提交，认领令牌、租约与有限重试恢复；接收端幂等导入，历史验收确认重放复用原工单。</li>
            <li><strong>RabbitMQ 可靠消息：</strong>Confirm / Return 识别发布异常，配合消费去重与死信重放（Return 与死信重放为本地主线增强，独立于历史 ECS；不宣称 Exactly Once）。</li>
            <li><strong>测试与发布回退：</strong>JUnit/Mockito、MySQL 定向回归、Playwright E2E、GitHub Actions CI、Nginx 代理与 ECS 版本指针回退。</li>
          </ul>
        </div>

        <div class="p5-codeville-box">
          <div class="sec-label" style="margin-bottom:0.6mm;">
            <strong>Portal / Codeville 三维小镇</strong>
            <span>Three.js · GLB</span>
          </div>
          <div class="p5-cv-top">
            <img src="${assetUri('p-codeville.jpg')}" alt="Codeville Three.js 三维交互小镇真实画面"/>
            <p class="caption" style="margin:0;font-size:8.8pt;">
              Three.js 接入 Blender GLB 微缩小镇，内置三条业务机制演示，采用 Meshopt 压缩、按需加载与 WebGL 资源显式释放。
            </p>
          </div>
          <div class="p5-cv-metrics">
            <div>
              <span class="k">GLB 体积（Meshopt）</span>
              <strong>13.81 → 7.59 MB</strong>
            </div>
            <div>
              <span class="k">10 Mbit/s 模拟可拾取</span>
              <strong>13.69 → 8.52 s</strong>
            </div>
          </div>
          <p class="caption" style="margin:0;font-size:8.2pt;color:#5d736a;">
            口径：历史特定构建本机模拟 10 Mbit/s 下点击启用至可拾取中位数（−45% 体积），非整站首屏或线上全设备表现。
          </p>
        </div>
      </div>

      <!-- BOTTOM BAND: Closing Job-Application Materials, Contact & Verified Public Links -->
      <div class="p5-links-box">
        <div class="sec-label" style="margin-bottom:0;color:#97b4a6;">
          <strong style="color:#ffffff;">求职材料、联系方式与在线入口（真实可点击链接）</strong>
          <span style="color:#7be8be;">RESUMES · CONTACT · LINKS</span>
        </div>
        <div class="p5-links-grid">
          <div class="p5-link-cell">
            <span class="lbl">在线简历（飞书）</span>
            <a class="resume-a" href="${PUBLIC_LINKS.resumes.backend.url}">${PUBLIC_LINKS.resumes.backend.label} ↗</a>
            <a class="resume-a" href="${PUBLIC_LINKS.resumes.fullstack.url}">${PUBLIC_LINKS.resumes.fullstack.label} ↗</a>
            <span class="sub-a">已开外部访问 · 在线阅读</span>
          </div>
          <div class="p5-link-cell">
            <span class="lbl">联系方式与主页</span>
            <a href="${contactConfig.phoneHref}">Tel: ${contactConfig.phone}</a>
            <a href="${contactConfig.emailHref}">${contactConfig.email}</a>
            <a class="sub-a" href="${PUBLIC_LINKS.home.url}">个人网站 ${PUBLIC_LINKS.home.label} ↗</a>
            <a class="sub-a" href="${PUBLIC_LINKS.github.url}">${PUBLIC_LINKS.github.label} ↗</a>
          </div>
          <div class="p5-link-cell">
            <span class="lbl">在线演示</span>
            <a href="${PUBLIC_LINKS.products.nexus.liveUrl}">Nexus 演示 ↗</a>
            <a href="${PUBLIC_LINKS.products.newcrisp.liveUrl}">NewCrisp 演示 ↗</a>
            <a href="${PUBLIC_LINKS.products.flowops.liveUrl}">FlowOps 演示 ↗</a>
            <a class="sub-a" href="${PUBLIC_LINKS.codeville.url}">Codeville 3D ↗</a>
          </div>
          <div class="p5-link-cell">
            <span class="lbl">源码仓库</span>
            <a href="${PUBLIC_LINKS.products.nexus.repoUrl}">Nexus 源码 ↗</a>
            <a href="${PUBLIC_LINKS.products.newcrisp.repoUrl}">NewCrisp 源码 ↗</a>
            <a href="${PUBLIC_LINKS.products.flowops.repoUrl}">FlowOps 源码 ↗</a>
            <span class="pending">新版首页：待发布</span>
          </div>
        </div>
        <div class="p5-privacy-note">
          <span>${PORTFOLIO_META.brandZh} · ${PORTFOLIO_META.titleEn} ${PORTFOLIO_META.version}</span>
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
  <meta name="author" content="${PORTFOLIO_META.brandZh}" />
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
