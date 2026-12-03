import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  })
  await page.goto(process.env.PORTAL_URL || 'http://127.0.0.1:4197/')
  await page.waitForSelector('.home-art.hidden', { state: 'attached' })
  await page.locator('.ot-rail-dot').nth(3).click()
  const entry = page.getByRole('button', { name: '寄一条访客消息 ↗' })
  await entry.click()
  // A high-resolution wheel changes direction, then overtravels in small increments.
  const open = await page
    .locator('.newcrisp .paper-title')
    .evaluate(async (title) => {
      const samples = []
      for (const deltaY of [22, -20, -18, -12]) {
        title.dispatchEvent(
          new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY }),
        )
        await Promise.resolve()
        samples.push(document.querySelector('.ot-track').dataset.locked)
      }
      return samples
    })
  assert.deepEqual(open, ['true', 'true', 'true', 'false'])
  await entry.waitFor()
  const top = await page.evaluate(() => scrollY)
  await page.mouse.move(90, 200)
  await page.mouse.wheel(0, -70)
  await page.waitForTimeout(100)
  assert.equal(await page.evaluate(() => scrollY), top)
  await page.waitForTimeout(260)
  await page.mouse.wheel(0, 720)
  await page.waitForFunction(
    () => document.querySelector('.ot-track').dataset.stop === 'ST',
  )
} finally {
  await browser.close()
}
