import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync, renameSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../', import.meta.url))
const reports = join(ROOT, 'reports')
mkdirSync(reports, { recursive: true })
const OUT = mkdtempSync(join(reports, 'living-blueprint-capture-'))

const PORT = 4189
const URL = `http://127.0.0.1:${PORT}/living-blueprint/`

function startPreview() {
  const proc = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      proc.kill('SIGTERM')
      reject(new Error('vite preview timeout'))
    }, 15000)
    proc.once('error', (error) => {
      clearTimeout(timer)
      reject(error)
    })
    const onData = (chunk) => {
      if (chunk.toString().includes(String(PORT))) {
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
  await page.waitForTimeout(320)
}

const server = await startPreview()
const report = {
  phase: 'Living Blueprint',
  url: URL,
  phase3BaselineMobileHeightPx: 13941,
  checks: {},
  errors: [],
}

let browser
try {
  browser = await chromium.launch({ headless: true })

  // 1. DESKTOP 1440x900: Key Screenshots + Forward/Reverse/Fast-Jump Checks
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => report.errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => { if (m.type() === 'error') report.errors.push(`console.error: ${m.text()}`) })

  await page.goto(URL, { waitUntil: 'networkidle' })
  await page.waitForTimeout(420)

  report.checks.desktopHero = await page.evaluate(() => ({
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    hasAuthor: document.body.innerText.includes('简小淼'),
    hasRole: document.body.innerText.includes('Java 后端与全栈开发实习'),
    visibleImagesLoaded: Array.from(document.images).filter((img) => {
      const rect = img.getBoundingClientRect()
      return rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight
    }).every((img) => img.complete && img.naturalWidth > 0),
    imageCount: document.images.length,
  }))
  await page.screenshot({ path: join(OUT, '01-desktop-hero.png') })

  // 02. Nexus Multi-Platform
  await scrollToTrackProgress(page, '#act-overview', 0.88)
  await page.screenshot({ path: join(OUT, '02-nexus-multiplatform.png') })

  // 03. Nexus API Theater (SUCCEEDED)
  await scrollToTrackProgress(page, '#act-nexus-api', 0.88)
  await page.screenshot({ path: join(OUT, '03-nexus-api-theater.png') })

  // 04. NewCrisp Dual-Window Final Resting State (Beat 8)
  await scrollToTrackProgress(page, '#act-newcrisp', 0.94)
  await page.screenshot({ path: join(OUT, '04-newcrisp-final.png') })

  // 05-07. FlowOps 7-Stage Lifecycle (v0 OPEN, v3 PROCESSING, v6 CLOSED) + Reverse Rollback Check!
  await scrollToTrackProgress(page, '#act-flowops', 0.05)
  const foV0 = await page.locator('.fo-ver-pill').textContent()
  await page.screenshot({ path: join(OUT, '05-flowops-open-v0.png') })

  await scrollToTrackProgress(page, '#act-flowops', 0.48)
  const foV3 = await page.locator('.fo-ver-pill').textContent()
  await page.screenshot({ path: join(OUT, '06-flowops-processing-v3.png') })

  await scrollToTrackProgress(page, '#act-flowops', 0.94)
  const foV6 = await page.locator('.fo-ver-pill').textContent()
  await page.screenshot({ path: join(OUT, '07-flowops-closed-v6.png') })

  // Reverse scroll FlowOps v6 -> v2 -> v0
  await scrollToTrackProgress(page, '#act-flowops', 0.33)
  const foBackV2 = await page.locator('.fo-ver-pill').textContent()
  await scrollToTrackProgress(page, '#act-flowops', 0.04)
  const foBackV0 = await page.locator('.fo-ver-pill').textContent()
  report.checks.flowOpsLifecycleAndReverse = {
    v0: foV0?.trim(),
    v3: foV3?.trim(),
    v6: foV6?.trim(),
    reverseV2: foBackV2?.trim(),
    reverseV0: foBackV0?.trim(),
  }

  // 08. Complete System Topology (p = 0.85) + Reverse Check back to mid-convergence (p = 0.19)
  await scrollToTrackProgress(page, '#act-topology', 0.85)
  const topoEndPhase = await page.locator('.topo-phase-pill .code').textContent()
  await page.screenshot({ path: join(OUT, '08-topology-complete.png') })

  await scrollToTrackProgress(page, '#act-topology', 0.19)
  const topoRevPhase = await page.locator('.topo-phase-pill .code').textContent()
  report.checks.topologyReverse = { completePhase: topoEndPhase?.trim(), reversedPhase: topoRevPhase?.trim() }

  // 09. Editorial Proof Finale
  await page.evaluate(() => {
    const el = document.querySelector('#act-proof')
    el?.scrollIntoView({ behavior: 'instant', block: 'start' })
  })
  await page.waitForTimeout(350)
  await page.screenshot({ path: join(OUT, '09-proof-finale.png') })

  // Fast cross-chapter smoke jump: Proof -> Hero (Y=0)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await page.waitForTimeout(280)
  report.checks.fastJumpToTop = {
    heroOpacity: await page.evaluate(() => getComputedStyle(document.querySelector('.h2n-hero-head')).opacity),
    scrollY: await page.evaluate(() => window.scrollY),
  }

  await ctx.close()

  // 2. MOBILE 390x844: Screenshots + Height Improvement Measurement + Mobile Video
  const mobVidDir = join(OUT, '_mobvid')
  mkdirSync(mobVidDir, { recursive: true })
  const mobCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    recordVideo: { dir: mobVidDir, size: { width: 390, height: 844 } },
  })
  const mobPage = await mobCtx.newPage()
  mobPage.on('pageerror', (e) => report.errors.push(`mobile pageerror: ${e.message}`))
  await mobPage.goto(URL, { waitUntil: 'networkidle' })
  await mobPage.waitForTimeout(500)

  const mobMetrics = await mobPage.evaluate(() => ({
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    bodyHeightPx: document.body.scrollHeight,
    visibleImagesLoaded: Array.from(document.images).filter((img) => {
      const rect = img.getBoundingClientRect()
      return rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight
    }).every((img) => img.complete && img.naturalWidth > 0),
  }))
  report.checks.mobile390 = {
    ...mobMetrics,
    heightReductionPx: 13941 - mobMetrics.bodyHeightPx,
    heightReductionPct: Number((((13941 - mobMetrics.bodyHeightPx) / 13941) * 100).toFixed(1)),
  }
  await mobPage.screenshot({ path: join(OUT, '10-mobile-hero.png') })

  // Capture Mobile Topology screenshot + smooth scroll video down the entire mobile experience
  const mobMaxScroll = Math.max(1, mobMetrics.bodyHeightPx - 844)
  const mobSteps = 110
  let capturedMobTopo = false
  for (let i = 0; i <= mobSteps; i++) {
    const y = Math.round((i / mobSteps) * mobMaxScroll)
    await mobPage.evaluate((pos) => window.scrollTo({ top: pos, behavior: 'instant' }), y)
    await mobPage.waitForTimeout(55)
    if (!capturedMobTopo) {
      const inTopo = await mobPage.evaluate(() => {
        const el = document.querySelector('#act-topology')
        return el ? el.getBoundingClientRect().top <= 80 : false
      })
      if (inTopo) {
        await mobPage.waitForTimeout(220)
        await mobPage.screenshot({ path: join(OUT, '11-mobile-topology.png') })
        capturedMobTopo = true
      }
    }
  }
  await mobPage.waitForTimeout(500)
  await mobCtx.close()
  const mobWebm = readdirSync(mobVidDir).find((f) => f.endsWith('.webm'))
  if (mobWebm) renameSync(join(mobVidDir, mobWebm), join(OUT, 'living-blueprint-mobile-scroll.webm'))
  rmSync(mobVidDir, { recursive: true, force: true })

  // 3. REDUCED MOTION CHECK
  const rmCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const rmPage = await rmCtx.newPage()
  await rmPage.goto(URL, { waitUntil: 'networkidle' })
  await rmPage.waitForTimeout(300)
  report.checks.reducedMotion = await rmPage.evaluate(() => ({
    staticTracks: document.querySelectorAll('.is-static').length,
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    hasCoreFacts: ['80,001', '46.51%', 'OPS-20261209-0002', 'OPS-20261127-0002', '13.81 → 7.59 MB'].every((k) =>
      document.body.innerText.includes(k),
    ),
  }))
  await rmCtx.close()

  // 4. DESKTOP 1440x900 CONTINUOUS FORWARD SCROLL VIDEO (all 6 acts including FlowOps 7-stage!)
  const dskVidDir = join(OUT, '_dskvid')
  mkdirSync(dskVidDir, { recursive: true })
  const dskCtx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: dskVidDir, size: { width: 1440, height: 900 } },
  })
  const dskPage = await dskCtx.newPage()
  await dskPage.goto(URL, { waitUntil: 'networkidle' })
  await dskPage.waitForTimeout(700)

  const totalScroll = await dskPage.evaluate(() => Math.max(1, document.documentElement.scrollHeight - window.innerHeight))
  const steps = 220
  for (let i = 0; i <= steps; i++) {
    const y = Math.round((i / steps) * totalScroll)
    await dskPage.evaluate((pos) => window.scrollTo({ top: pos, behavior: 'instant' }), y)
    const frac = i / steps
    const pause =
      frac < 0.03 ||
      (frac > 0.13 && frac < 0.15) ||
      (frac > 0.30 && frac < 0.32) ||
      (frac > 0.50 && frac < 0.52) ||
      (frac > 0.66 && frac < 0.69) ||
      (frac > 0.85 && frac < 0.88) ||
      frac > 0.97
        ? 145
        : 52
    await dskPage.waitForTimeout(pause)
  }
  await dskPage.waitForTimeout(600)
  await dskCtx.close()
  const dskWebm = readdirSync(dskVidDir).find((f) => f.endsWith('.webm'))
  if (dskWebm) renameSync(join(dskVidDir, dskWebm), join(OUT, 'living-blueprint-desktop-scroll.webm'))
  rmSync(dskVidDir, { recursive: true, force: true })

  await browser.close()
  writeFileSync(join(OUT, 'verification-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8')
  console.log('PHASE 3.5 VERIFICATION REPORT:\n' + JSON.stringify(report, null, 2))
} finally {
  server.kill('SIGTERM')
  await browser?.close()
}
