import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync, renameSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = '/Users/xiaomiao/portal-engineering-portfolio-gemini'
const OUT = join(ROOT, 'reports', 'living-blueprint')
mkdirSync(OUT, { recursive: true })

const PORT = 4188
const URL = `http://127.0.0.1:${PORT}/living-blueprint/`

function startPreview() {
  const proc = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('vite preview timeout')), 15000)
    const onData = (chunk) => {
      const s = chunk.toString()
      if (s.includes(String(PORT))) {
        clearTimeout(timer)
        resolve(proc)
      }
    }
    proc.stdout.on('data', onData)
    proc.stderr.on('data', onData)
    proc.on('exit', (code) => {
      clearTimeout(timer)
      reject(new Error(`vite preview exited early with ${code}`))
    })
  })
}

async function scrollToTrackProgress(page, selector, p) {
  await page.evaluate(({ selector, p }) => {
    const el = document.querySelector(selector)
    if (!el) throw new Error(`Missing ${selector}`)
    const rect = el.getBoundingClientRect()
    const top = rect.top + window.scrollY
    const scrollable = Math.max(1, rect.height - window.innerHeight)
    window.scrollTo({ top: Math.round(top + scrollable * p), behavior: 'instant' })
  }, { selector, p })
  await page.waitForTimeout(350)
}

const server = await startPreview()
const report = { url: URL, checks: {}, errors: [] }

try {
  const browser = await chromium.launch({ headless: true })

  // 1. Desktop 1440x900: Capture 6 Representative Keyframes + Functional Scroll Checks
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => report.errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => { if (m.type() === 'error') report.errors.push(`console.error: ${m.text()}`) })

  await page.goto(URL, { waitUntil: 'networkidle' })
  await page.waitForTimeout(450)

  // Check 1: Hero at Y=0 (immediately readable, zero horizontal overflow)
  const heroCheck = await page.evaluate(() => ({
    scrollX: window.scrollX,
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    hasName: document.body.innerText.includes('简小淼'),
    hasProducts: ['Nexus', 'NewCrisp', 'FlowOps'].every((k) => document.body.innerText.includes(k)),
    imagesLoaded: Array.from(document.images).every((img) => img.complete && img.naturalWidth > 0),
    imageCount: document.images.length,
  }))
  report.checks.hero = heroCheck
  await page.screenshot({ path: join(OUT, '01-hero.png') })

  // Shot 2: Nexus Multi-Platform Expansion (Act 01->02a p = 0.88)
  await scrollToTrackProgress(page, '#act-overview', 0.88)
  await page.screenshot({ path: join(OUT, '02-nexus-multiplatform.png') })

  // Shot 3: Nexus API & Async Screenshot Stage (Act 02b p = 0.88 -> SUCCEEDED + quota 2 + evidence thumb)
  await scrollToTrackProgress(page, '#act-nexus-api', 0.88)
  const apiQuotaAtEnd = await page.locator('.napi-quota-num strong').textContent()
  await page.screenshot({ path: join(OUT, '03-nexus-api-async.png') })

  // Reverse scroll check inside Act 02b back to p = 0.08 -> quota must recover cleanly to 0!
  await scrollToTrackProgress(page, '#act-nexus-api', 0.08)
  const apiQuotaReversed = await page.locator('.napi-quota-num strong').textContent()
  report.checks.apiReverseScroll = { endQuota: apiQuotaAtEnd?.trim(), reversedQuota: apiQuotaReversed?.trim() }

  // Shot 4: NewCrisp Dual-Window Mid-Flight + Event Bus (Act 03 p = 0.44 -> persist/ACK + seq: 1 in flight)
  await scrollToTrackProgress(page, '#act-newcrisp', 0.44)
  await page.screenshot({ path: join(OUT, '04-newcrisp-dual-window.png') })

  // Also inspect Act 03 Read-Sync state (p = 0.94)
  await scrollToTrackProgress(page, '#act-newcrisp', 0.94)
  const readBadgeVisible = await page.locator('.nc-read-loupe').count()
  report.checks.newcrispReadState = { readLoupes: readBadgeVisible }

  // Shot 5: Product Windows Converging Mid-State (Act 05 p = 0.21)
  await scrollToTrackProgress(page, '#act-topology', 0.21)
  await page.screenshot({ path: join(OUT, '05-windows-converging.png') })

  // Shot 6: Complete System Topology (Act 05 p = 0.95)
  await scrollToTrackProgress(page, '#act-topology', 0.95)
  await page.screenshot({ path: join(OUT, '06-complete-topology.png') })

  // Fast jump check: jump straight back to top (Y=0) and verify Hero opacity restores to 1
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await page.waitForTimeout(300)
  const heroRestoredOpacity = await page.evaluate(() => getComputedStyle(document.querySelector('.h2n-hero-head')).opacity)
  report.checks.fastJumpToTop = { heroOpacity: heroRestoredOpacity }

  await ctx.close()

  // 2. Narrow Mobile Viewport (390x844) check
  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
  const mobilePage = await mobileCtx.newPage()
  await mobilePage.goto(URL, { waitUntil: 'networkidle' })
  await mobilePage.waitForTimeout(350)
  report.checks.mobile390 = await mobilePage.evaluate(() => ({
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    bodyHeight: document.body.scrollHeight,
  }))
  await mobilePage.screenshot({ path: join(OUT, 'check-mobile-390.png') })
  await mobileCtx.close()

  // 3. Reduced Motion check
  const rmCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const rmPage = await rmCtx.newPage()
  await rmPage.goto(URL, { waitUntil: 'networkidle' })
  await rmPage.waitForTimeout(300)
  report.checks.reducedMotion = await rmPage.evaluate(() => ({
    staticTracks: document.querySelectorAll('.is-static').length,
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    hasAllCoreCopy: ['80,001', '46.51%', 'OPS-20261209-0002', 'OPS-20261127-0002'].every((k) => document.body.innerText.includes(k)),
  }))
  await rmCtx.close()

  // 4. Full Forward Scroll Video Recording (1440x900)
  const videoDir = join(OUT, '_vidtmp')
  mkdirSync(videoDir, { recursive: true })
  const vidCtx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: videoDir, size: { width: 1440, height: 900 } },
  })
  const vidPage = await vidCtx.newPage()
  await vidPage.goto(URL, { waitUntil: 'networkidle' })
  await vidPage.waitForTimeout(800)

  const totalScroll = await vidPage.evaluate(() => Math.max(1, document.documentElement.scrollHeight - window.innerHeight))
  // Smooth continuous forward scroll across all 6 acts with brief beats at key storytelling moments
  const steps = 190
  for (let i = 0; i <= steps; i++) {
    const y = Math.round((i / steps) * totalScroll)
    await vidPage.evaluate((pos) => window.scrollTo({ top: pos, behavior: 'instant' }), y)
    // Gentle linger on key narrative beats (Hero->Multi, API, NewCrisp, Convergence, Topology)
    const frac = i / steps
    const pause = (frac < 0.04 || (frac > 0.14 && frac < 0.16) || (frac > 0.36 && frac < 0.38) || (frac > 0.56 && frac < 0.58) || (frac > 0.84 && frac < 0.87) || frac > 0.98) ? 160 : 58
    await vidPage.waitForTimeout(pause)
  }
  await vidPage.waitForTimeout(700)
  await vidCtx.close()

  const webm = readdirSync(videoDir).find((f) => f.endsWith('.webm'))
  if (webm) {
    renameSync(join(videoDir, webm), join(OUT, 'living-blueprint-scroll.webm'))
  }

  await browser.close()
  writeFileSync(join(OUT, 'verification-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8')
  console.log('VERIFICATION REPORT:\n' + JSON.stringify(report, null, 2))
} finally {
  server.kill('SIGTERM')
}
