import assert from 'node:assert/strict'
import { chromium, devices, webkit } from 'playwright'

const url = process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4399/'
for (const engine of [chromium, webkit]) {
  const mobile = engine === webkit
  const browser = await engine.launch(mobile ? {} : { channel: 'chrome' })
  try {
    const page = await browser.newPage(mobile
      ? devices['iPhone 13']
      : { viewport: { width: 1440, height: 900 } })
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await page.locator('.preloader').waitFor({ state: 'detached', timeout: 90000 })
    await page.waitForFunction(() => document.querySelector('.voyage')?.dataset.state === 'IDLE')

    const sample = await page.evaluate(async () => {
      const folders = document.querySelectorAll('.blog-row')
      const end = scrollY + folders[1].getBoundingClientRect().top + innerHeight / 2
      const geometry = ['.sky-town-wrap', '.manifesto-heading', '.gallery-sky'].map(s => document.querySelector(s))
      let reads = 0
      const intervals = []
      let last = 0
      // Count measurements on the scroll-driven elements only, for this traversal.
      for (const element of geometry) {
        const measure = element.getBoundingClientRect
        element.getBoundingClientRect = function () {
          reads++
          return measure.call(this)
        }
      }
      try {
        await new Promise(resolve => requestAnimationFrame(function tick(now) {
          if (last) intervals.push(now - last)
          last = now
          scrollTo({ top: end * intervals.length / 300, behavior: 'instant' })
          if (intervals.length < 300) requestAnimationFrame(tick)
          else resolve()
        }))
      } finally {
        for (const element of geometry) delete element.getBoundingClientRect
      }
      const total = intervals.reduce((sum, value) => sum + value, 0)
      intervals.sort((a, b) => a - b)
      return { fps: Math.round(3000000 / total) / 10, p95ms: +intervals[284].toFixed(1), reads }
    })
    assert.ok(sample.reads < 75, 'Section bounds are being measured repeatedly during scroll')
    console.log(engine.name(), browser.version(), sample)

    const second = page.locator('.blog-row').nth(1)
    await second.evaluate(el => scrollTo({
      top: scrollY + el.getBoundingClientRect().top - innerHeight * .45, behavior: 'instant',
    }))
    await page.waitForFunction(() => {
      const first = document.querySelector('.blog-row')
      const sheet = first.querySelector('.folder-sheet')
      const pin = Math.min(0, innerHeight - first.getBoundingClientRect().height)
      return Math.abs(sheet.getBoundingClientRect().top - pin) < 2
    })

    // Re-enter the spread from below and reverse before the proof is fully coloured.
    const title = page.locator('.manifesto-heading')
    const proof = page.locator('.stamp-print .proof').first()
    for (const [fraction, opaque] of [[.93, true], [.43, false], [.93, true]]) {
      await title.evaluate((el, at) => {
        scrollTo({ top: scrollY + el.getBoundingClientRect().top - innerHeight * at, behavior: 'instant' })
      }, fraction)
      await page.waitForFunction(({ element, opaque }) => {
        const opacity = Number(getComputedStyle(element).opacity)
        return opaque ? opacity > .85 : opacity < .15
      }, { element: await proof.elementHandle(), opaque })
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.equal(await proof.evaluate(el => getComputedStyle(el).display), 'none')
    assert.equal(await page.locator('.blog-row').first().evaluate(el => getComputedStyle(el).position), 'relative')
  } finally {
    await browser.close()
  }
}
