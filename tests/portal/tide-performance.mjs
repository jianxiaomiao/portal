import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium, devices, webkit } from 'playwright'

const candidate = process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4187/'
const baseline = process.env.PORTAL_BASELINE_URL || 'http://127.0.0.1:4188/'
const breakerOnly = process.env.TIDE_PHASE === 'breaker'
const from = breakerOnly ? .15 : 0
const to = breakerOnly ? .68 : 1
const results = []
const isWebKit = process.env.TIDE_ENGINE === 'webkit'
const browser = isWebKit ? await webkit.launch() : await chromium.launch({ channel: 'chrome' })
const viewports = isWebKit ? [[390, 844]] : [[1440, 900], [375, 812]]
try {
  for (const [width, height] of viewports) {
    let offset
    // Both builds traverse identical distances relative to their garden. Warm up
    // once, then take three 120-frame traversals, sampling only visible pages.
    for (const [build, url] of [['chapter02', candidate], ['before', baseline]]) {
      const page = await browser.newPage({
        ...(width < 1000 ? devices['iPhone 13'] : {}), viewport: { width, height }, deviceScaleFactor: isWebKit ? 3 : 1,
      })
      await page.goto(url)
      await page.locator('.preloader').waitFor({ state: 'detached', timeout: 90000 })
      const garden = await page.locator('#garden').evaluate(el => el.getBoundingClientRect().top + scrollY)
      if (build === 'chapter02') {
        offset = await page.locator('.tide-scene').evaluate((el, gardenY) => {
          const r = el.getBoundingClientRect()
          return r.top + scrollY + .62 * r.height - .89 * document.documentElement.clientHeight - gardenY
        }, garden)
      }
      const start = garden + offset + from * .71 * height
      const travel = (to - from) * .71 * height
      await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), start)
      await page.waitForTimeout(500)
      if (build === 'chapter02') await page.waitForFunction(() => [...document.querySelectorAll('.tide-scene img')].every(im => im.complete && im.naturalWidth))
      const sweep = () => page.evaluate(({ start, travel }) => new Promise(resolve => {
        const intervals = []
        let previous = 0
        function tick(now) {
          if (previous) intervals.push(now - previous)
          previous = now
          const fraction = 1 - Math.abs(intervals.length / 60 - 1)
          scrollTo({ top: start + travel * fraction, behavior: 'instant' })
          if (intervals.length < 120) requestAnimationFrame(tick)
          else resolve(intervals)
        }
        requestAnimationFrame(tick)
      }), { start, travel })
      await sweep()
      const cdp = isWebKit ? null : await page.context().newCDPSession(page)
      await cdp?.send('Performance.enable')
      const layoutCount = async () => cdp ? (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === 'LayoutCount').value : null
      const count = () => page.evaluate(() => document.querySelector('.tide-scene')?.querySelectorAll('*').length || 0)
      const nodesBefore = await count(), layouts = await layoutCount()
      const runs = []
      for (let pass = 0; pass < 3; pass++) runs.push(await sweep())
      const layoutDelta = cdp ? await layoutCount() - layouts : null
      const nodesAfter = await count()
      assert.equal(nodesAfter, nodesBefore)
      const samples = runs.flat().sort((a, b) => a - b)
      const total = samples.reduce((a, b) => a + b, 0)
      const measurements = { build, from, to, width, height, deviceScaleFactor: isWebKit ? 3 : 1, engine: browser.version(), frames: samples.length,
        fps: +(samples.length * 1000 / total).toFixed(2), p95ms: +samples[Math.ceil(samples.length * .95) - 1].toFixed(2),
        over25ms: samples.filter(t => t > 25).length, over50ms: samples.filter(t => t > 50).length,
        layoutDelta, nodesBefore, nodesAfter, travel, runs }
      results.push(measurements)
      console.log(build, width, measurements.fps, measurements.p95ms, 'layout', layoutDelta)
      await page.close()
    }
  }
} finally { await browser.close() }
if (process.env.TIDE_EVIDENCE) await writeFile(join(process.env.TIDE_EVIDENCE, isWebKit ? 'webkit-performance.json' : 'performance.json'), JSON.stringify(results, null, 2) + '\n')
