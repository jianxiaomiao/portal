import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium, devices } from 'playwright'

const output = process.env.SEA_EVIDENCE || 'reports/deep-sea'
const url = process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4192/'
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const results = []
try {
  for (const [width, height, seconds] of [[1440, 900, 180], [390, 844, 75]]) {
    const page = await browser.newPage({ ...(width === 390 ? devices['iPhone 13'] : {}), viewport: { width, height }, deviceScaleFactor: 1 })
    await page.goto(url)
    await page.locator('.preloader').waitFor({ state: 'detached', timeout: 90000 })
    const scene = page.locator('.deep-sea')
    const position = await scene.evaluate(el => {
      const rect = el.getBoundingClientRect()
      return { top: scrollY + rect.top, travel: rect.height - document.documentElement.clientHeight }
    })
    const readingDepth = width === 1440 ? .66 : .15
    await page.evaluate(({ top, travel, depth }) => scrollTo({ top: top + depth * travel, behavior: 'instant' }), { ...position, depth: readingDepth })
    await page.waitForFunction(() => document.querySelector('.deep-sea')?.dataset.running === 'true')
    await page.waitForTimeout(1500)
    const swimming = await scene.locator('.animal:not([hidden]) .swimmer').evaluateAll(elements =>
      elements.map(el => el.getAnimations().find(a => a.playState === 'running')?.animationName))
    assert.ok(swimming.length >= 2 && swimming.every(Boolean), 'Expected active autonomous swimming timelines')
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Performance.enable')
    const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]))
    const nodes = () => scene.locator('*').count()
    const before = await metrics(), count = await nodes()
    for (const mode of ['reading', 'scroll']) {
      const duration = mode === 'reading' ? seconds : 12
      const samples = await page.evaluate(({ duration, mode, top, travel }) => new Promise(resolve => {
        const times = []
        let start, previous
        function frame(now) {
          start ??= now
          if (previous !== undefined) times.push(now - previous)
          previous = now
          if (mode === 'scroll') {
            const p = (1 - Math.cos(2 * Math.PI * (now - start) / 6000)) / 2
            scrollTo({ top: top + (.08 + p * .86) * travel, behavior: 'instant' })
          }
          if (now - start < duration * 1000) requestAnimationFrame(frame)
          else resolve(times)
        }
        requestAnimationFrame(frame)
      }), { duration, mode, ...position })
      const after = await metrics()
      const elapsed = samples.reduce((a, b) => a + b, 0)
      samples.sort((a, b) => a - b)
      const result = { width, height, engine: browser.version(), mode, readingDepth, swimming, elapsedMs: Math.round(elapsed),
        frames: samples.length, fps: +(1000 * samples.length / elapsed).toFixed(2),
        p95Ms: +samples[Math.ceil(.95 * samples.length) - 1].toFixed(2), worstMs: +samples.at(-1).toFixed(2),
        over50ms: samples.filter(t => t > 50).length, layouts: after.LayoutCount - before.LayoutCount,
        sceneNodesBefore: count, sceneNodesAfter: await nodes() }
      before.LayoutCount = after.LayoutCount
      assert.equal(result.sceneNodesAfter, count)
      results.push(result)
      console.log(result)
      await writeFile(output + '/performance.json', JSON.stringify(results, null, 2) + '\n')
    }
    await page.close()
  }
} finally { await browser.close() }
