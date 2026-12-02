import assert from 'node:assert/strict'
import { browser, ready, select, drag } from './browser.mjs'
try {
  const page = await browser.newPage()
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl' && this.closest('.lens-surface')) return null
      return original.call(this, type, ...args)
    }
  })
  await ready(page)
  await select(page, 6)
  await page.waitForSelector('[data-mode="Canvas 2D"]')
  const el = page.locator('.lens-surface')
  const read = () => el.locator('canvas:visible').evaluate((c) => c.toDataURL())
  const before = await read()
  await drag(page, el, 70, 0)
  await page.waitForTimeout(200)
  assert.notEqual(await read(), before)
  console.log('PASS draggable Canvas 2D fallback changes actual pixels')
} finally {
  await browser.close()
}
