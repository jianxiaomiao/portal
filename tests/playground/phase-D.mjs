import assert from 'node:assert/strict'
import { drag, select } from './browser.mjs'
export const actions = {
  async 8(page, i) {
    if (i === 0) {
      await select(page, 1)
      await page.locator('.fresh').click()
      await page.waitForFunction(
        () => document.querySelector('.deck-count').textContent === '2/18',
      )
      await select(page, 8)
    }
    await page.getByRole('button', { name: '打印小票' }).click()
    await page.waitForSelector('.receipt[data-state="ready"]')
    assert.equal(await page.locator('.ticket strong').textContent(), '2/18')
    if (i === 0) {
      await drag(page, page.locator('.ticket'), 0, 9)
      assert.equal(
        await page.locator('.receipt').getAttribute('data-state'),
        'ready',
      )
      await page.waitForTimeout(420)
    }
    await drag(page, page.locator('.ticket'), 19, 39)
    await page.waitForSelector('.receipt[data-state="torn"]')
  },
  async 9(page, i) {
    await page.getByRole('button', { name: '按下快门' }).click()
    await page.waitForSelector('.photo[data-feed="1"]')
    if (i === 19) {
      await page.waitForSelector('.photo[data-developed="1"]', {
        timeout: 30000,
      })
      return
    }
    const before = Number(
      await page.locator('.photo').getAttribute('data-developed'),
    )
    for (let j = 0; j < (i === 0 ? 5 : 1); j++)
      await drag(page, page.locator('.film'), j % 2 ? -80 : 80, 2, 4)
    await page.waitForFunction(
      (before) =>
        Number(document.querySelector('.photo').dataset.developed) >
        before + 0.035,
      before,
    )
  },
}
