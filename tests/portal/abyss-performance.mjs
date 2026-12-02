import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'

const base = process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4193/'
const out = process.env.ABYSS_EVIDENCE
if (out) await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })

// One rAF sample per presented browser tick. Sample from the actual home route
// with all three exhibits mounted. Record video in a separate pass.
async function traverse(page, duration, cycles, footer) {
  return page.evaluate(({ duration, cycles, footer }) => new Promise(resolve => {
    const rect = document.querySelector('#lab').getBoundingClientRect()
    const top = rect.top + scrollY
    const travel = rect.height - document.documentElement.clientHeight + (footer ? document.querySelector('.ed-footer').offsetHeight : 0)
    const intervals = []
    const tasks = []
    const observer = new PerformanceObserver(entries => tasks.push(...entries.getEntries().map(e => e.duration)))
    observer.observe({ type: 'longtask' })
    let start, previous
    function step(now) {
      if (start === undefined) start = now
      if (previous !== undefined) intervals.push(now - previous)
      previous = now
      const elapsed = now - start
      const arc = Math.min(1, elapsed / duration) * cycles * 2
      const progress = 1 - Math.abs(arc % 2 - 1)
      scrollTo({ top: top + travel * progress, behavior: 'instant' })
      if (elapsed < duration) return requestAnimationFrame(step)
      tasks.push(...observer.takeRecords().map(e => e.duration))
      observer.disconnect()
      const sorted = intervals.sort((a, b) => a - b)
      const percentile = n => +sorted[Math.ceil(n * sorted.length) - 1].toFixed(2)
      resolve({ durationMs: +elapsed.toFixed(1), cycles, frames: sorted.length,
        fps: +(sorted.length * 1000 / elapsed).toFixed(2), medianMs: percentile(.5),
        p95Ms: percentile(.95), p99Ms: percentile(.99), maxMs: +sorted.at(-1).toFixed(1),
        over50Ms: sorted.filter(t => t > 50).length, longTasksMs: tasks })
    }
    requestAnimationFrame(step)
  }), { duration, cycles, footer })
}

try {
  for (const [width, height] of [[1440,900], [390,844]]) {
    const page = await browser.newPage({ viewport: {width,height}, deviceScaleFactor: 1, hasTouch: width < 500, isMobile: width < 500 })
    await page.goto(base)
    await page.locator('.preloader').waitFor({ state: 'detached', timeout: 90000 })
    await page.locator('#lab').evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'start' }))
    const nodes = () => page.locator('#lab *').count()
    await page.waitForFunction(() => {
      const images = [...document.querySelectorAll('#lab img')]
      return images.length >= 7 && images.every(i => i.complete && i.naturalWidth)
    })
    await traverse(page, 3200, 1, false)
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Performance.enable')
    const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name,m.value]))
    const before = await metrics()
    const initialNodes = await nodes()
    const run = await traverse(page, width === 1440 ? 60000 : 30000, width === 1440 ? 6 : 3, false)
    const after = await metrics()
    const finalNodes = await nodes()
    assert.equal(initialNodes, finalNodes)
    const result = { width, height, dpr: 1, engine: browser.version(), ...run, initialNodes, finalNodes,
      layoutDelta: after.LayoutCount - before.LayoutCount, recalcStyleDelta: after.RecalcStyleCount - before.RecalcStyleCount }
    console.log(JSON.stringify(result))
    if (out) {
      await writeFile(join(out, 'performance-' + width + '.json'), JSON.stringify(result, null, 2) + '\n')
      if (width === 1440) {
        await page.screencast.start({path: join(out,'chapter-06.webm'), size: {width: 1280,height: 800}})
        await page.waitForTimeout(600)
        await traverse(page, 30000, 1, true)
        await page.waitForTimeout(450)
        await page.screencast.stop()
      }
    }
    await page.close()
  }
} finally { await browser.close() }
