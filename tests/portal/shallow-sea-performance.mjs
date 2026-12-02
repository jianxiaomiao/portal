import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { chromium, devices, webkit } from 'playwright'

const url = process.env.PORTAL_TEST_URL || 'http://127.0.0.1:49190/'
const results = []
for (const [engine, width, height, dpr] of [[chromium, 1440, 900, 1], [chromium, 375, 812, 2], [webkit, 390, 844, 3]]) {
  const browser = await engine.launch(engine === chromium ? { channel: 'chrome' } : {})
  try {
    const page = await browser.newPage({
      ...(width < 1000 ? devices['iPhone 13'] : {}), viewport: { width, height }, deviceScaleFactor: dpr,
    })
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await page.locator('.preloader').waitFor({ state: 'detached', timeout: 90000 })
    const y = await page.locator('#apps').evaluate(el => el.getBoundingClientRect().top + scrollY)
    await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y)
    await page.waitForFunction(() => [...document.querySelectorAll('.coral-garden img')].every(el => el.complete && el.naturalWidth))
    await page.waitForTimeout(800)
    const cdp = engine === chromium ? await page.context().newCDPSession(page) : null
    const browserCDP = cdp ? await browser.newBrowserCDPSession() : null
    await cdp?.send('Performance.enable')
    async function snapshot() {
      const state = await page.locator('.coral-garden').evaluate(el => ({
        nodes: el.querySelectorAll('*').length, documentElements: document.querySelectorAll('*').length,
        running: el.getAnimations({ subtree: true }).filter(a => a.playState === 'running').length,
        seaRequests: performance.getEntriesByType('resource').filter(r => /\/shallow-sea\/|\/coast\/seaweed\.webp/.test(r.name)).length,
      }))
      if (!cdp) return state
      await cdp.send('HeapProfiler.collectGarbage')
      const metrics = (await cdp.send('Performance.getMetrics')).metrics
      const { processInfo } = await browserCDP.send('SystemInfo.getProcessInfo')
      const processes = processInfo.filter(p => ['browser', 'GPU', 'renderer'].includes(p.type)).map(p => {
        const rssKiB = Number(execFileSync('ps', ['-o', 'rss=', '-p', String(p.id)], { encoding: 'utf8' }).trim())
        return { type: p.type, pid: p.id, cpuSeconds: p.cpuTime, rssMiB: +(rssKiB / 1024).toFixed(1) }
      })
      return { ...state, processes, ...Object.fromEntries(metrics.filter(m => ['JSHeapUsedSize', 'LayoutCount', 'TaskDuration', 'JSEventListeners'].includes(m.name)).map(m => [m.name, m.value])) }
    }
    // This sampling RAF only exists in the test. One data point per rendered-page RAF callback.
    async function sample(ms, scroll) {
      return page.evaluate(({ ms, scroll, y }) => new Promise(resolve => {
        const intervals = []
        let first, last
        function tick(now) {
          if (first === undefined) first = now
          if (last !== undefined) intervals.push(now - last)
          last = now
          const elapsed = now - first
          if (scroll) {
            const phase = (elapsed % 4000) / 4000
            scrollTo({ top: y - 130 + 430 * (1 - Math.abs(2 * phase - 1)), behavior: 'instant' })
          }
          if (elapsed < ms) return requestAnimationFrame(tick)
          intervals.sort((a, b) => a - b)
          resolve({
            frames: intervals.length, elapsedMs: Math.round(elapsed), fps: +(1000 * intervals.length / elapsed).toFixed(2),
            p95ms: +intervals[Math.ceil(intervals.length * .95) - 1].toFixed(2), maxMs: +intervals.at(-1).toFixed(2),
            over33ms: intervals.filter(t => t > 33.4).length,
          })
        }
        requestAnimationFrame(tick)
      }), { ms, scroll, y })
    }
    const before = await snapshot()
    const resting = await sample(60000, false)
    const after = await snapshot()
    const scrolling = await sample(12000, true)
    await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }))
    await page.waitForFunction(() => !document.querySelector('.coral-garden').classList.contains('swimming'))
    await page.waitForTimeout(250)
    const offscreen = await snapshot()
    assert.ok(before.running > 0 && offscreen.running === 0)
    for (const key of ['nodes', 'seaRequests']) assert.equal(before[key], after[key])
    const result = { width, height, dpr, engine: engine.name(), version: browser.version(), before, resting, after, scrolling, offscreen }
    console.log(JSON.stringify(result))
    results.push(result)
    if (process.env.SEA_EVIDENCE) await writeFile(join(process.env.SEA_EVIDENCE, 'performance.json'), JSON.stringify(results, null, 2) + '\n')
  } finally { await browser.close() }
}
