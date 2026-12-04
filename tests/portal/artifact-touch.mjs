import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({
    viewport: { width: 400, height: 773 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(15_000)
  const touch = await page.context().newCDPSession(page)
  async function drag(x, y, distance, beforeRelease) {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    for (let i = 1; i <= 10; i++) {
      await page.waitForTimeout(30)
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchMove', touchPoints: [{ x, y: y - distance * i / 10 }],
      })
    }
    await beforeRelease?.()
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  await page.goto(process.env.PORTAL_URL || 'http://127.0.0.1:4197/')
  await page.waitForSelector('.home-art.hidden', { state: 'attached' })
  await page.getByRole('button',{name:'选择导览站点'}).tap()
  await page.getByRole('button',{name:'NewCrisp 通信邮局'}).tap()
  await page.locator('.trial-label').tap()
  await page.getByRole('button', { name: '预约参观小镇 ↗' }).evaluate(button => {
    for (let i = 0; i < 6; i++) button.click()
  })
  await page.locator('.postmark').nth(5).waitFor()
  const bag = page.locator('.mailbag')
  const point = await bag.evaluate(bag => {
    const paper = bag.closest('.trial-actions')
    assertScrollRange(bag, 100)
    assertScrollRange(paper, 35)
    paper.scrollTop = paper.scrollHeight - paper.clientHeight - 35
    const rect = bag.getBoundingClientRect()
    const x = rect.left + 42, y = Math.min(rect.bottom, paper.getBoundingClientRect().bottom) - 6
    if (!bag.contains(document.elementFromPoint(x, y))) throw Error('Receipt rows must be visible')
    return { x, y, stageY: window.scrollY }
    function assertScrollRange(el, min) {
      if (el.scrollHeight - el.clientHeight < min) throw Error('Expected a nested scroll range')
    }
  })
  // Reading normally inside the list still scrolls the list.
  await drag(point.x, point.y, 55)
  await page.waitForFunction(() => document.querySelector('.mailbag')?.scrollTop > 0)
  await bag.evaluate(el => { el.scrollTop = el.scrollHeight })
  await drag(point.x, point.y, 140, async () => {
    await bag.waitFor({ state: 'detached' })
    await page.waitForTimeout(500) // the removed rows can no longer bubble touchend
    assert.equal(await page.locator('.ot-track').getAttribute('data-stop'), 'NC')
  })
  await page.waitForSelector('[data-wheel-cooldown]', { state: 'detached' })
  await page.waitForTimeout(500) // allow the stage's scroll snap to finish
  assert.equal(await page.locator('.ot-track').getAttribute('data-stop'), 'NC')
  assert.equal(await page.evaluate(() => scrollY), point.stageY)
  await drag(110, 330, 150)
  await page.waitForFunction(() => document.querySelector('.ot-track').dataset.stop === 'ST')
} finally {
  await browser.close()
}
