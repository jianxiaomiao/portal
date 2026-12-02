import { chromium, devices } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const output = process.env.TIDE_EVIDENCE || 'reports/tide-wave-v2'
const version = process.env.TIDE_VERSION || 'v2'
const url = process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4287/'
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ ...(width === 390 ? devices['iPhone 13'] : {}), viewport: { width, height }, deviceScaleFactor: 1 })
    await page.goto(url)
    await page.locator('.preloader').waitFor({state: 'detached', timeout: 90000})
    const scene = page.locator('.tide-scene')
    const {start, distance} = await scene.evaluate(el => {
      const r = el.getBoundingClientRect(), vh = document.documentElement.clientHeight
      return {start: scrollY + r.top + r.height * .62 - vh * .89, distance: vh * .71}
    })
    const seek = async p => {
      await page.evaluate(y => scrollTo({top: y, behavior: 'instant'}), start + distance * p)
      await page.waitForFunction(p => Math.abs(+document.querySelector('.tide-scene').dataset.progress - p) < .003, p)
    }
    await seek(.15)
    await page.waitForFunction(() => [...document.querySelectorAll('.tide-scene img')].every(img => img.complete && img.naturalWidth))
    await page.screencast.start({path: join(output, version + '-' + width + '.webm'), size: {width, height}})
    // Native page scroll, captured live. The return traversal exercises the same timeline.
    const samples = await page.evaluate(({start, distance}) => new Promise(resolve => {
      let began, last = -1, reversals = 0
      const seen = []
      function next(now) {
        began ??= now
        const elapsed = now - began
        const t = Math.min(1, Math.max(0, (elapsed - 400) / 7000))
        const back = Math.min(1, Math.max(0, (elapsed - 8000) / 3500))
        const p = .15 + .53 * (t - back)
        scrollTo({top: start + distance * p, behavior: 'instant'})
        const actual = +document.querySelector('.tide-scene').dataset.progress
        if (actual !== last) {
          if (elapsed < 7350 && last > actual) reversals++
          seen.push(actual)
          last = actual
        }
        if (elapsed < 11900) requestAnimationFrame(next)
        else resolve({poses: seen.length, max: Math.max(...seen), last, reversals})
      }
      requestAnimationFrame(next)
    }), {start, distance})
    await page.screencast.stop()
    assert.ok(samples.poses > 150 && samples.max > .675 && samples.last < .154 && !samples.reversals, JSON.stringify(samples))
    console.log(version, width, samples)
    for (const [label, progress] of [['incoming', .28], ['impact', .399], ['collapse', .463], ['outflow', .545]]) {
      await seek(progress)
      const clip = await scene.evaluate(el => {
        const r = el.getBoundingClientRect()
        return { x: 0, y: Math.max(0, Math.floor(r.top)), width: innerWidth, height: Math.floor(r.height) }
      })
      await page.screenshot({path: join(output, version + '-' + width + '-' + label + '.jpg'), clip, quality: 92})
    }
    await page.close()
  }
} finally { await browser.close() }
