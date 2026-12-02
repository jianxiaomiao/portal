import assert from 'node:assert/strict'
import { browser, ready, select } from './browser.mjs'

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.addInitScript(() => {
    window.contexts = []
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args)
        window.contexts.push(this)
      }
      resume() {
        if (window.contexts.length === 1) {
          return new Promise((_, reject) => { window.rejectFirstResume = reject })
        }
        return super.resume()
      }
    }
  })
  await ready(page)
  await select(page, 5)
  const button = page.locator('.radio .bench-controls button')
  await button.evaluate(el => {
    // Hold only the frame requested synchronously by the user's start click.
    const original = window.requestAnimationFrame
    window.startFrames = []
    window.requestAnimationFrame = cb => window.startFrames.push(cb)
    try {
      el.click()
      el.click()
      el.click()
    } finally {
      window.requestAnimationFrame = original
    }
  })
  assert.equal(await page.evaluate(() => startFrames.length), 2)
  await page.evaluate(() => startFrames.shift()(performance.now()))
  await page.waitForTimeout(30)
  assert.equal((await button.textContent()).trim(), '调频中…')
  await select(page, 7)
  await page.evaluate(() => startFrames.shift()(performance.now()))
  await page.waitForTimeout(30)
  assert.equal(await page.evaluate(() => contexts.length), 0)
  await select(page, 5)

  await button.click()
  await page.waitForFunction(() => typeof window.rejectFirstResume === 'function')
  await button.click()
  await button.click()
  await page.getByRole('button', { name: '静音', exact: true }).waitFor()
  await page.evaluate(() => window.rejectFirstResume(new Error('cancelled earlier start')))
  assert.equal((await button.textContent()).trim(), '静音')
  assert.equal(await page.evaluate(() => contexts[1].state), 'running')
  await button.click()
  await page.waitForFunction(() => contexts.every(ctx => ctx.state === 'closed'))
  console.log('PASS pending feedback, rapid cancel/restart, switch away before construction, stale resume rejection and mute')
} finally {
  await browser.close()
}
