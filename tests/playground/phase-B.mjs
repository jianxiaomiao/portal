import assert from 'node:assert/strict'
import { drag } from './browser.mjs'
export const actions = {
  async 4(page, i) {
    const lamp = page.locator('.lamp'),
      before = await lamp.getAttribute('data-lit')
    if (i === 0) {
      await drag(page, lamp.locator('.grip'), 0, 5)
      assert.equal(await lamp.getAttribute('data-lit'), before)
    }
    await drag(page, lamp.locator('.grip'), 13, 44)
    await page.waitForFunction(
      (b) => document.querySelector('.lamp').dataset.lit !== b,
      before,
      { timeout: 2000 },
    )
    await page.waitForTimeout(1400)
  },
  async 5(page, i) {
    const radio = page.locator('.radio'),
      button = radio.locator('.bench-controls button')
    await button.click()
    assert.equal(await button.getAttribute('aria-pressed'), 'true')
    const b = await radio.locator('.brass-knob').boundingBox(),
      cx = b.x + b.width / 2,
      cy = b.y + b.height / 2
    const before = await radio.locator('.radio-face b').textContent(),
      dir = i % 2 ? -1 : 1
    await page.mouse.move(cx, cy - 19)
    await page.mouse.down()
    for (let j = 1; j <= 12; j++) {
      const a = -Math.PI / 2 + dir * j * 0.18
      await page.mouse.move(cx + 19 * Math.cos(a), cy + 19 * Math.sin(a))
    }
    await page.mouse.up()
    await page.waitForTimeout(i === 0 ? 800 : 120)
    assert.notEqual(await radio.locator('.radio-face b').textContent(), before)
    await button.click()
    assert.equal(await button.getAttribute('aria-pressed'), 'false')
  },
}
