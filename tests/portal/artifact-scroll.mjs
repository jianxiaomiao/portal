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
  await page.getByRole('button', { name: '预约参观小镇 ↗' }).evaluate((button) => {
    for (let i = 0; i < 7; i++) button.click()
  })
  await page.locator('.postmark').nth(6).waitFor()
  // A high-resolution wheel changes direction, then overtravels in small increments.
  const {open, swallowed, top} = await page
    .locator('.mailbag')
    .evaluate(async (bag) => {
      if (bag.scrollHeight <= bag.clientHeight) throw Error('Mailbag must overflow')
      bag.scrollTop = bag.scrollHeight
      const open = []
      const swallowed = []
      const top = window.scrollY
      for (const deltaY of [-2, 2, 22, 18, 12]) {
        bag.dispatchEvent(
          new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY }),
        )
        await Promise.resolve()
        open.push(document.querySelector('.ot-track').dataset.locked)
      }
      // Dispatch on the stage after the closing sheet is gone. Schedule the spaced
      // packets in the renderer so transport and GPU delays don't become wheel gaps.
      const stage = document.querySelector('.ot-sticky')
      for (const deltaY of [145, 96, 54]) {
        await new Promise(resolve => setTimeout(resolve, 275))
        const wheel = new WheelEvent('wheel', {bubbles: true, cancelable: true, deltaY})
        stage.dispatchEvent(wheel)
        swallowed.push(wheel.defaultPrevented)
      }
      return {open, swallowed, top}
    })
  assert.deepEqual(open, ['true', 'true', 'true', 'true', 'false'])
  assert.deepEqual(swallowed, [true, true, true])
  await page.waitForSelector('[data-wheel-cooldown]', {state: 'detached'})
  assert.equal(await page.locator('.ot-track').getAttribute('data-stop'), 'NC')
  assert.equal(await page.evaluate(() => scrollY), top)
  await page.mouse.move(90, 200)
  await page.mouse.wheel(0, 720)
  await page.waitForFunction(
    () => document.querySelector('.ot-track').dataset.stop === 'ST',
  )
} finally {
  await browser.close()
}
