import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { browser, ready, select, url, output } from './browser.mjs'
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await ready(page)
  const cdp = await page.context().newCDPSession(page),
    bcdp = await browser.newBrowserCDPSession()
  await cdp.send('Performance.enable')
  const sys = await bcdp.send('SystemInfo.getInfo')
  const result = {
    url,
    chrome: browser.version(),
    gpu: sys.gpu.devices.map(({ vendorString, deviceString }) => ({
      vendorString,
      deviceString,
    })),
    samples: [],
    interactive: [],
    memory: [],
    errors,
  }
  async function memory(label) {
    await cdp.send('HeapProfiler.collectGarbage')
    const heap = await cdp.send('Runtime.getHeapUsage'),
      dom = await cdp.send('Memory.getDOMCounters')
    const proc = (
      await bcdp.send('SystemInfo.getProcessInfo')
    ).processInfo.filter((p) => p.type === 'GPU')
    const gpuRssKiB = proc.map((p) =>
      Number(
        execFileSync('ps', ['-o', 'rss=', '-p', String(p.id)], {
          encoding: 'utf8',
        }).trim(),
      ),
    )
    result.memory.push({ label, heap, dom, gpuRssKiB })
  }
  async function leave() {
    await page
      .locator('#blog')
      .evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
    await page.waitForFunction(
      () => !document.querySelector('.plate[data-running="true"]'),
    )
    await page.waitForTimeout(500)
  }
  async function back() {
    await page.locator('#lab').evaluate((el) =>
      scrollTo({
        top:
          scrollY +
          el.getBoundingClientRect().top +
          (el.offsetHeight - innerHeight) * 0.42,
        behavior: 'instant',
      }),
    )
    await page.waitForSelector('.plate[data-running="true"]')
  }
  for (let n = 1; n <= 11; n++) await select(page, n)
  await leave()
  await memory('warm-offscreen')
  await back()
  const startSample = () =>
    page.evaluate(() => {
      window.framesMs = []
      window.tasksMs = []
      let last = 0
      const frame = (t) => {
        if (last) window.framesMs.push(t - last)
        last = t
        window.sampler = requestAnimationFrame(frame)
      }
      window.sampler = requestAnimationFrame(frame)
      window.tasks = new PerformanceObserver((list) =>
        window.tasksMs.push(...list.getEntries().map((e) => e.duration)),
      )
      window.tasks.observe({ entryTypes: ['longtask'] })
    })
  const endSample = () =>
    page.evaluate(() => {
      cancelAnimationFrame(window.sampler)
      window.tasksMs.push(...window.tasks.takeRecords().map((e) => e.duration))
      window.tasks.disconnect()
      const a = window.framesMs.sort((a, b) => a - b),
        mean = a.reduce((s, x) => s + x, 0) / a.length
      return {
        intervals: a.length,
        fps: 1000 / mean,
        meanMs: mean,
        p95Ms: a[Math.floor(a.length * 0.95)],
        maxMs: a.at(-1),
        longTasksMs: window.tasksMs,
      }
    })
  let n = 11
  for (const [width, height] of [
    [1280, 800],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    await back()
    await startSample()
    for (let i = 0; i < 36; i++) {
      n = ((n - 1 + (i % 3 === 0 ? 7 : 1)) % 11) + 1
      await select(page, n)
      assert.equal(await page.locator('.plate[data-running="true"]').count(), 1)
    }
    const sample = await endSample()
    result.samples.push({ width, height, transitions: 36, ...sample })
    await page.screenshot({
      path: output + 'layout-' + width + '.jpg',
      quality: 87,
    })
    await leave()
    await memory('offscreen-' + width)
    await back()
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  for (const phase of ['B', 'C', 'D', 'E']) {
    const { actions } = await import('./phase-' + phase + '.mjs')
    for (const [id, act] of Object.entries(actions)) {
      await select(page, Number(id))
      await startSample()
      await act(page, 0)
      await page.waitForTimeout(600)
      result.interactive.push({ id, ...(await endSample()) })
    }
  }
  await select(page, 1)
  await page.screencast.start({
    path: output + 'carousel.webm',
    size: { width: 1440, height: 900 },
  })
  for (const target of [2, 5, 11, 1]) {
    await page.waitForTimeout(450)
    await select(page, target)
  }
  await page.waitForTimeout(550)
  await page.screencast.stop()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await select(page, 4)
  assert.equal(
    await page
      .locator('.plate')
      .evaluateAll((els) =>
        els.reduce((n, el) => n + el.getAnimations().length, 0),
      ),
    0,
  )
  await page.evaluate(() =>
    document.querySelector('#portal-app').__vue_app__.unmount(),
  )
  await page.waitForTimeout(800)
  await memory('unmounted')
  assert.deepEqual(errors, [])
  await writeFile(
    output + 'performance.json',
    JSON.stringify(result, null, 2) + '\n',
  )
  console.log(JSON.stringify(result.samples))
} finally {
  await browser.close()
}
