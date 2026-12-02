import assert from 'node:assert/strict'
import { browser, ready, select, output } from './browser.mjs'
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await ready(page)
  for (const n of [4, 2, 11, 6, 1]) await select(page, n)
  await page.locator('.plate[data-rank="2"] .plate-cover small').click()
  await page.waitForSelector('.plate[data-id="scrub"][data-running="true"]')
  await page.locator('.deck-layout').focus()
  await page.keyboard.press('ArrowRight')
  await page.waitForSelector('.plate[data-id="lamp"][data-running="true"]')
  await page.locator('.deck-layout').evaluate((el) => {
    for (let i = 0; i < 109; i++)
      el.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
      )
  })
  await page.waitForSelector('.plate[data-id="scrub"][data-running="true"]')
  assert.equal(await page.locator('.plate:visible').count(), 11)
  await select(page, 1)
  for (const [width, height] of [
    [1280, 800],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    await page.screenshot({
      path: output + 'layout-' + width + '.jpg',
      quality: 85,
    })
    const rect = await page.locator('.plate.front').boundingBox()
    assert.ok(rect.x >= 0 && rect.y >= 0 && rect.y + rect.height <= height)
  }
  console.log(
    'PASS ordered jumps, rear selection, keyboard, burst of 109, eleven painted shells, three desktop layouts',
  )
} finally {
  await browser.close()
}
