<script setup lang="ts">
import { computed, ref } from 'vue'
import { SITE_PROFILE } from '../config/projects'

type NavTab = 'overview' | 'playground' | 'shortlinks'
interface LogEntry {
  id: number
  time: string
  badge: string
  tone: 'ok' | 'warn' | 'err'
  text: string
}

const nav = ref<NavTab>('playground')
const activeApp = ref<'capture' | 'reader'>('capture')
const apiKey = ref('nx_live_8f3a9c21d4')
const quotaMax = 5
const quotaLeft = ref(5)
const reqCount = ref(1284)
const endpoint = ref<'screenshot' | 'extract' | 'uuid'>('screenshot')
const targetUrl = ref('https://jianxiaomiao.github.io')
const busy = ref(false)
const lastShot = ref<{ jobId: string; url: string; ms: number } | null>(null)
const shortLinks = ref([
  { code: 'nx.io/cv3d', target: 'https://jianxiaomiao.github.io/explore', clicks: 418 },
  { code: 'nx.io/book', target: 'https://github.com/jianxiaomiao/WebTsglxt', clicks: 265 },
])
const newShortUrl = ref('')

const logs = ref<LogEntry[]>([
  { id: 1, time: '13:10:02', badge: 'READY', tone: 'ok', text: 'Nexus Gateway 已就绪，切换左侧菜单可体验控制台概览、API Playground 与短链服务。' },
])

let seq = 2
const quotaPct = computed(() => Math.round((quotaLeft.value / quotaMax) * 100))

function nowStr() {
  return new Date().toTimeString().slice(0, 8)
}

function pushLog(badge: string, tone: LogEntry['tone'], text: string) {
  logs.value.unshift({ id: seq++, time: nowStr(), badge, tone, text })
  if (logs.value.length > 6) logs.value.pop()
}

function rotateKey() {
  apiKey.value = 'nx_live_' + Math.random().toString(16).slice(2, 12)
  quotaLeft.value = quotaMax
  pushLog('KEY', 'ok', `已轮换凭证 ${apiKey.value}，Application 配额重置为 ${quotaMax}/${quotaMax}`)
}

function invokeApi() {
  if (busy.value) return
  if (quotaLeft.value <= 0) {
    pushLog('429', 'err', '配额已耗尽：触发 Application 级令牌桶限流（点击「轮换 Key」恢复）')
    return
  }
  quotaLeft.value--
  reqCount.value++
  busy.value = true

  if (endpoint.value === 'screenshot') {
    const jobId = `shot_${Math.floor(1000 + Math.random() * 9000)}`
    pushLog('202', 'warn', `POST /v1/screenshots (${targetUrl.value}) → 异步任务 ${jobId} 已入队`)
    setTimeout(() => {
      const ms = 180 + Math.floor(Math.random() * 90)
      lastShot.value = { jobId, url: targetUrl.value, ms }
      pushLog('HOOK', 'ok', `HMAC 签名 Webhook 送达：${jobId}.webp 渲染完成 (${ms}ms)`)
      busy.value = false
    }, 560)
  } else if (endpoint.value === 'extract') {
    pushLog('200', 'ok', `POST /v1/extract → 正文提取成功（1,640 字 · Readability 净文本）`)
    busy.value = false
  } else {
    const u = 'a4f9c210-7b3d-4e91-9a12-' + Math.random().toString(16).slice(2, 14)
    pushLog('200', 'ok', `GET /v1/uuid → ${u}`)
    busy.value = false
  }
}

function createShortLink() {
  const url = newShortUrl.value.trim()
  if (!url) return
  const code = 'nx.io/' + Math.random().toString(36).slice(2, 6)
  shortLinks.value.unshift({ code, target: url, clicks: 1 })
  newShortUrl.value = ''
}

function reset() {
  nav.value = 'playground'
  quotaLeft.value = quotaMax
  lastShot.value = null
  busy.value = false
  logs.value = [{ id: seq++, time: nowStr(), badge: 'READY', tone: 'ok', text: '控制台状态已重置。' }]
}

defineExpose({ reset })
</script>

<template>
  <div class="nx-shell">
    <!-- Left Console Sidebar (faithful to ConsoleLayout.vue) -->
    <aside class="nx-sidebar">
      <div class="nx-brand">
        <span class="nx-mark">✦</span>
        <div>
          <strong>Nexus</strong>
          <small>API Platform</small>
        </div>
      </div>

      <div class="nx-nav-group">工作台</div>
      <button type="button" class="nx-nav" :class="{ active: nav === 'overview' }" @click="nav = 'overview'">
        📊 控制台概览
      </button>
      <button type="button" class="nx-nav" :class="{ active: nav === 'playground' }" @click="nav = 'playground'">
        🧪 API Playground
      </button>
      <button type="button" class="nx-nav" :class="{ active: nav === 'shortlinks' }" @click="nav = 'shortlinks'">
        🔗 短链服务
      </button>

      <div class="nx-nav-group">当前应用</div>
      <button type="button" class="nx-app-item" :class="{ active: activeApp === 'capture' }" @click="activeApp = 'capture'">
        <i /> Portal Capture
      </button>
      <button type="button" class="nx-app-item" :class="{ active: activeApp === 'reader' }" @click="activeApp = 'reader'">
        <i class="gold" /> Blog Previewer
      </button>

      <div class="nx-quota-card">
        <div class="nx-qhead">
          <span>应用配额</span>
          <strong>{{ quotaLeft }}/{{ quotaMax }}</strong>
        </div>
        <div class="nx-qtrack">
          <div class="nx-qfill" :style="{ width: quotaPct + '%', background: quotaLeft === 0 ? '#c94a3f' : '#247b70' }" />
        </div>
        <button type="button" class="nx-rotate-btn" @click="rotateKey">↻ 轮换 Key 并重置配额</button>
      </div>
    </aside>

    <!-- Main Workspace -->
    <div class="nx-workspace">
      <header class="nx-topbar">
        <div class="nx-crumb">
          <span>Nexus Console</span> /
          <strong>{{ nav === 'overview' ? '控制台概览' : nav === 'playground' ? 'API Playground' : '短链管理' }}</strong>
        </div>
        <div class="nx-key-pill">
          <code>{{ apiKey }}</code>
          <span class="nx-status-ok">JWT + Key 隔离</span>
        </div>
      </header>

      <!-- KPI Strip -->
      <div class="nx-kpis">
        <div class="nx-kpi">
          <small>今日 API 调用</small>
          <strong>{{ reqCount.toLocaleString() }}</strong>
        </div>
        <div class="nx-kpi">
          <small>平均响应耗时</small>
          <strong>196 ms</strong>
        </div>
        <div class="nx-kpi">
          <small>Webhook 送达率</small>
          <strong class="teal">99.8%</strong>
        </div>
        <div class="nx-kpi">
          <small>活跃应用数</small>
          <strong>2 Apps</strong>
        </div>
      </div>

      <!-- View 1: API Playground -->
      <div v-if="nav === 'playground'" class="nx-body-grid">
        <div class="nx-card">
          <div class="nx-card-head">
            <strong>开放接口调试</strong>
            <button type="button" class="nx-primary-btn" :disabled="busy" @click="invokeApi">
              {{ busy ? '执行中…' : '▶ 发送请求' }}
            </button>
          </div>

          <div class="nx-ep-row">
            <button type="button" :class="{ active: endpoint === 'screenshot' }" @click="endpoint = 'screenshot'">
              POST /v1/screenshots
            </button>
            <button type="button" :class="{ active: endpoint === 'extract' }" @click="endpoint = 'extract'">
              POST /v1/extract
            </button>
            <button type="button" :class="{ active: endpoint === 'uuid' }" @click="endpoint = 'uuid'">
              GET /v1/uuid
            </button>
          </div>

          <div v-if="endpoint !== 'uuid'" class="nx-url-input">
            <span>Target URL</span>
            <input v-model="targetUrl" type="text" />
          </div>

          <!-- Mock Screenshot Preview Card -->
          <div v-if="lastShot" class="nx-shot-preview">
            <div class="nx-shot-thumb">
              <span>🖼️ {{ lastShot.jobId }}.webp</span>
              <small>{{ lastShot.url }}</small>
            </div>
            <div class="nx-shot-meta">
              <strong>异步截图已完成</strong>
              <small>耗时 {{ lastShot.ms }}ms · Webhook HMAC-SHA256 验签通过</small>
            </div>
          </div>
        </div>

        <div class="nx-log-panel">
          <div class="nx-log-head">实时调用与 Webhook 追踪流</div>
          <div class="nx-logs">
            <div v-for="l in logs" :key="l.id" class="nx-log-line">
              <span class="t">{{ l.time }}</span>
              <span class="b" :class="l.tone">{{ l.badge }}</span>
              <span>{{ l.text }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- View 2: Overview -->
      <div v-else-if="nav === 'overview'" class="nx-card">
        <div class="nx-card-head">
          <strong>应用健康度与配额策略</strong>
          <button type="button" class="nx-primary-btn" @click="nav = 'playground'">前往 Playground →</button>
        </div>
        <div class="nx-app-cards">
          <div class="nx-app-box">
            <strong>Portal Capture</strong>
            <p>负责异步网页截图与 Webhook 签名重试，支持 Web / Electron / Android 三端调用。</p>
            <span class="nx-status-ok">令牌桶：60 req/min</span>
          </div>
          <div class="nx-app-box">
            <strong>Blog Previewer</strong>
            <p>提供正文提取、文本摘要与短链生成服务，支持多标签页 Refresh Token 轮换协调。</p>
            <span class="nx-status-ok">令牌桶：120 req/min</span>
          </div>
        </div>
      </div>

      <!-- View 3: ShortLinks -->
      <div v-else class="nx-card">
        <div class="nx-card-head">
          <strong>短链生成与点击统计</strong>
        </div>
        <form class="nx-short-form" @submit.prevent="createShortLink">
          <input v-model="newShortUrl" type="text" :placeholder="`输入长链接生成短链，例如 ${SITE_PROFILE.githubPages}`" />
          <button type="submit" class="nx-primary-btn">生成短链</button>
        </form>
        <div class="nx-short-list">
          <div v-for="s in shortLinks" :key="s.code" class="nx-short-row">
            <code>{{ s.code }}</code>
            <span class="target">{{ s.target }}</span>
            <strong>{{ s.clicks }} 次点击</strong>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.nx-shell {
  height: 100%;
  overflow-y: auto;
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  background: #faf9f4;
  color: #203b37;
  font-size: 13px;
}

.nx-sidebar {
  background: #eef2e8;
  border-right: 1px solid #dfe7dd;
  padding: 16px 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.nx-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 12px;
  border-bottom: 1px solid #dfe7dd;
  margin-bottom: 6px;
}
.nx-mark {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: #247b70;
  color: #e7bd58;
  display: grid;
  place-items: center;
  font-size: 16px;
}
.nx-brand strong { display: block; font-size: 14px; }
.nx-brand small { font-size: 11px; color: #667a72; }

.nx-nav-group {
  font-size: 10.5px;
  font-weight: 800;
  color: #667a72;
  margin-top: 8px;
  letter-spacing: 0.05em;
}

.nx-nav,
.nx-app-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 10px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: transparent;
  color: #203b37;
  font-weight: 600;
  font-size: 12.5px;
  text-align: left;
  cursor: pointer;
}

.nx-nav.active,
.nx-app-item.active {
  background: #fffefb;
  border-color: #dfe7dd;
  box-shadow: 0 6px 16px rgba(32, 59, 55, 0.06);
  color: #247b70;
}

.nx-app-item i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #247b70;
}
.nx-app-item i.gold { background: #e7bd58; }

.nx-quota-card {
  margin-top: auto;
  padding: 12px;
  border-radius: 12px;
  background: #fffefb;
  border: 1px solid #dfe7dd;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.nx-qhead { display: flex; justify-content: space-between; font-size: 12px; }
.nx-qtrack { height: 7px; border-radius: 999px; background: #eef2e8; overflow: hidden; }
.nx-qfill { height: 100%; border-radius: 999px; transition: width 0.4s ease; }
.nx-rotate-btn {
  padding: 6px;
  border-radius: 8px;
  border: 1px solid #dfe7dd;
  background: #faf9f4;
  color: #203b37;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.nx-workspace {
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.nx-topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 14px;
  background: #fffefb;
  border: 1px solid #dfe7dd;
}
.nx-crumb { font-size: 12.5px; color: #667a72; }
.nx-crumb strong { color: #203b37; }
.nx-key-pill { display: flex; align-items: center; gap: 8px; }
.nx-key-pill code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; font-weight: 700; }
.nx-status-ok {
  padding: 2px 9px;
  border-radius: 999px;
  background: #e6f4e9;
  color: #26764d;
  font-size: 11px;
  font-weight: 700;
}

.nx-kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}
.nx-kpi {
  padding: 12px 14px;
  border-radius: 14px;
  background: #fffefb;
  border: 1px solid #dfe7dd;
}
.nx-kpi small { display: block; font-size: 11px; color: #667a72; }
.nx-kpi strong { display: block; margin-top: 4px; font-size: 18px; }
.nx-kpi strong.teal { color: #247b70; }

.nx-body-grid {
  display: grid;
  grid-template-columns: minmax(0,1.1fr) minmax(0,1fr);
  gap: 14px;
  flex: 1;
}

.nx-card {
  padding: 15px;
  border-radius: 14px;
  background: #fffefb;
  border: 1px solid #dfe7dd;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.nx-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.nx-primary-btn {
  padding: 7px 14px;
  border-radius: 10px;
  border: 0;
  background: #247b70;
  color: #ffffff;
  font-weight: 700;
  font-size: 12px;
  cursor: pointer;
}

.nx-ep-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.nx-ep-row button {
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid #dfe7dd;
  background: #faf9f4;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  font-weight: 700;
  cursor: pointer;
}
.nx-ep-row button.active {
  background: #e6f2f0;
  border-color: #247b70;
  color: #247b70;
}

.nx-url-input {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 10px;
  border: 1px solid #dfe7dd;
  background: #faf9f4;
}
.nx-url-input span { font-size: 11px; font-weight: 700; color: #667a72; }
.nx-url-input input { flex: 1; border: 0; background: transparent; font-size: 12px; outline: none; }

.nx-shot-preview {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px;
  border-radius: 12px;
  background: #e6f2f0;
  border: 1px solid #b0d3ce;
  animation: pbPopIn 0.3s var(--ease-bouncy);
}
.nx-shot-thumb {
  padding: 10px 12px;
  border-radius: 8px;
  background: #203b37;
  color: #e7bd58;
  font-size: 11px;
  font-weight: 700;
}
.nx-shot-thumb small { display: block; color: #eef2e8; opacity: 0.8; font-size: 10px; }
.nx-shot-meta strong { display: block; font-size: 12.5px; }
.nx-shot-meta small { font-size: 11px; color: #667a72; }

.nx-log-panel {
  border-radius: 14px;
  background: #203b37;
  color: #eef2e8;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.nx-log-head { font-size: 11.5px; font-weight: 800; color: #e7bd58; }
.nx-logs {
  display: flex;
  flex-direction: column;
  gap: 7px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
}
.nx-card,.nx-log-panel,.nx-url-input input { min-width:0; }
.nx-log-line > :last-child,.nx-shot-thumb { overflow-wrap:anywhere; }
.nx-shot-preview { flex-wrap:wrap; }
.nx-shot-meta { flex:1 1 145px; }
.nx-log-line { display: flex; gap: 7px; align-items: baseline; }
.nx-log-line .t { color: #80b7af; font-size: 10.5px; flex-shrink: 0; }
.nx-log-line .b { padding: 1px 6px; border-radius: 4px; font-size: 10px; font-weight: 800; flex-shrink: 0; }
.nx-log-line .b.ok { background: #26764d; color: #e6f4e9; }
.nx-log-line .b.warn { background: #9a641f; color: #fff0d9; }
.nx-log-line .b.err { background: #a8322d; color: #fde2e2; }

.nx-app-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.nx-app-box {
  padding: 14px;
  border-radius: 12px;
  background: #faf9f4;
  border: 1px solid #dfe7dd;
}
.nx-app-box p { margin: 6px 0 10px; font-size: 12px; color: #667a72; line-height: 1.6; }

.nx-short-form { display: flex; gap: 8px; }
.nx-short-form input { flex: 1; padding: 8px 10px; border-radius: 10px; border: 1px solid #dfe7dd; }
.nx-short-list { display: flex; flex-direction: column; gap: 8px; }
.nx-short-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 10px;
  background: #faf9f4;
  border: 1px solid #dfe7dd;
}
.nx-short-row code { font-weight: 800; color: #247b70; }
.nx-short-row .target { flex: 1; font-size: 12px; color: #667a72; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

@container simulator (max-width: 860px) {
  .nx-shell { grid-template-columns: 1fr; }
  .nx-kpis { grid-template-columns: repeat(2, 1fr); }
  .nx-body-grid, .nx-app-cards { grid-template-columns:minmax(0,1fr); }
}
</style>
