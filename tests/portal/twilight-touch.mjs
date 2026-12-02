import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  await page.goto(process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4191/')
  await page.locator('.preloader').waitFor({ state: 'detached', timeout: 90000 })
  const section = page.locator('#process')
  const go = async p => {
    await section.evaluate((el, fraction) => scrollTo({ top: scrollY + el.getBoundingClientRect().top +
      fraction * (el.offsetHeight - document.documentElement.clientHeight), behavior: 'instant' }), p)
    await page.waitForFunction(p => Math.abs(+document.querySelector('.twilight-water').dataset.depth - p) < .002, p)
  }
  const read = () => section.evaluate(el => ({
    depth: +el.querySelector('.twilight-water').dataset.depth,
    whaleX: el.querySelector('.twilight-whale').getBoundingClientRect().left,
  }))
  const cdp = await page.context().newCDPSession(page)
  const swipe = async (from, to) => {
    const points = y => [{ x: 180, y }]
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(from) })
    for (let i = 1; i <= 12; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(from + (to - from) * i / 12) })
      await page.evaluate(() => new Promise(requestAnimationFrame))
    }
    await page.waitForTimeout(180)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.waitForTimeout(180)
    return read()
  }
  await go(.5)
  if (process.env.TWILIGHT_EVIDENCE) await page.screencast.start({
    path: join(process.env.TWILIGHT_EVIDENCE, 'touch-whale.webm'), size: { width: 375, height: 812 },
  })
  await page.waitForTimeout(500)
  const before = await read(), down = await swipe(545, 405), up = await swipe(405, 545)
  await page.waitForTimeout(400)
  if (process.env.TWILIGHT_EVIDENCE) await page.screencast.stop()
  assert.ok(down.depth > before.depth + .05 && down.whaleX < before.whaleX)
  assert.ok(up.depth < down.depth - .05 && up.whaleX > down.whaleX)
  const sizes = []
  for (const [width, height] of [[320, 568], [375, 812], [768, 1024], [844, 390], [1024, 768]]) {
    await page.setViewportSize({ width, height })
    await go(.85)
    const checks = await section.evaluate(el => {
      const rect = el.querySelector('.pb-shell').getBoundingClientRect()
      return { overflow: document.documentElement.scrollWidth - innerWidth, top: rect.top, bottom: rect.bottom,
        clippedLabels: [...el.querySelectorAll('.gantt-label')].filter(l => l.scrollWidth > l.clientWidth + 1).length }
    })
    assert.ok(checks.overflow === 0 && checks.clippedLabels === 0 && checks.top >= -1 && checks.bottom <= height + 1, JSON.stringify({ width, height, checks }))
    sizes.push({ width, height, ...checks })
  }
  const result = { browser: browser.version(), before, down, up, sizes }
  if (process.env.TWILIGHT_EVIDENCE) await writeFile(join(process.env.TWILIGHT_EVIDENCE, 'touch-layout.json'), JSON.stringify(result, null, 2) + '\n')
  console.log('PASS touch and responsive layout', result)
} finally { await browser.close() }
