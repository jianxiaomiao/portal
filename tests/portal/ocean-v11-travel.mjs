import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const url = process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4195/'
const output = process.env.OCEAN_EVIDENCE || 'reports/ocean-integrated-v1.1'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Performance.enable')
  const metrics = async () => Object.fromEntries(
    (await cdp.send('Performance.getMetrics')).metrics.map(metric => [metric.name, metric.value])
  )
  await page.goto(url)
  await page.locator('.preloader').waitFor({ state: 'detached', timeout: 90000 })
  await page.waitForTimeout(2000)
  const lab = page.locator('#lab')
  const entry = await lab.evaluate(el => scrollY + el.getBoundingClientRect().top)
  const end = await lab.evaluate(el => scrollY + el.getBoundingClientRect().bottom - innerHeight)
  const samples = []
  async function travel(label, from, to, duration) {
    await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), from)
    await page.waitForTimeout(450)
    const before = await metrics()
    const sample = await page.evaluate(({ from, to, duration }) => new Promise(resolve => {
      const frames = [], longTasks = []
      const observer = new PerformanceObserver(list => longTasks.push(...list.getEntries().map(t => t.duration)))
      observer.observe({ entryTypes: ['longtask'] })
      let start, previous
      function tick(now) {
        start ??= now
        if (previous !== undefined) frames.push(+(now - previous).toFixed(2))
        previous = now
        const p = Math.min(1, (now - start) / duration)
        scrollTo({ top: from + p * (to - from), behavior: 'instant' })
        if (p < 1) requestAnimationFrame(tick)
        else {
          longTasks.push(...observer.takeRecords().map(t => t.duration))
          observer.disconnect()
          resolve({ frames, longTasks, y: scrollY })
        }
      }
      requestAnimationFrame(tick)
    }), { from, to, duration })
    const after = await metrics()
    const ordered = [...sample.frames].sort((a, b) => a - b)
    assert.ok(Math.abs(to - sample.y) < 2)
    samples.push({
      label, from, to, duration,
      fps: 1000 * ordered.length / ordered.reduce((a, b) => a + b),
      p95: ordered[Math.ceil(ordered.length * .95) - 1], max: ordered.at(-1),
      layout: after.LayoutCount - before.LayoutCount, ...sample,
    })
  }
  await travel('sky-to-gate', 0, end, 8000)
  await travel('gate-to-sky', end, 0, 8000)
  await travel('jelly-to-whale', entry + .32 * (end - entry), entry + .77 * (end - entry), 4500)
  await mkdir(output, { recursive: true })
  await writeFile(output + '/travel-performance.json', JSON.stringify({ chrome: browser.version(), url, samples }) + '\n')
  console.log('PASS desktop round trip and abyss crossing')
} finally {
  await browser.close()
}
