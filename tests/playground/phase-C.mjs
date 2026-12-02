import assert from 'node:assert/strict'
import { drag } from './browser.mjs'
export const actions = {
  async 6(page, i) {
    const surface = page.locator('.lens-surface')
    await page.waitForFunction(() =>
      Boolean(document.querySelector('.lens-surface').dataset.mode),
    )
    await drag(page, surface, (i % 2 ? -1 : 1) * 80, 8)
    assert.ok(Math.abs(320 - Number(await surface.getAttribute('data-x'))) > 70)
    if (i === 0) await page.waitForTimeout(500)
    await page.getByRole('button', { name: '镜片归中' }).click()
    assert.equal(Number(await surface.getAttribute('data-x')), 320)
  },
  async 7(page, i) {
    const globe = page.locator('.globe'),
      before = +(await globe.getAttribute('data-shakes'))
    await page.getByRole('button', { name: '摇晃雪球' }).click()
    await drag(page, globe.locator('canvas'), 86, 1, 4)
    assert.ok(+(await globe.getAttribute('data-shakes')) > before + 1)
    if (i === 0) await page.waitForTimeout(420)
    if (i === 19)
      await page.waitForFunction(
        () =>
          document.querySelector('.globe output').textContent === '雪已沉降',
        null,
        { timeout: 18000 },
      )
  },
}
