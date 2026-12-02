import assert from 'node:assert/strict'
import { drag } from './browser.mjs'
export const actions = {
  async 10(page, i) {
    const canvas = page.locator('.types canvas'),
      b = await canvas.boundingBox()
    const before = await canvas.evaluate((c) => c.toDataURL())
    await page.mouse.move(b.x + b.width * 0.44, b.y + b.height * 0.36)
    await page.waitForTimeout(80)
    assert.notEqual(await canvas.evaluate((c) => c.toDataURL()), before)
    await page.getByRole('button', { name: '打散', exact: true }).click()
    assert.equal(
      await page.locator('.types').getAttribute('data-state'),
      'loose',
    )
    if (!i) {
      await page.waitForTimeout(520)
    }
    await page.getByRole('button', { name: '复位', exact: true }).click()
    await page.waitForSelector('.types[data-state="set"]')
  },
  async 11(page, i) {
    const lever = page.getByRole('button', { name: '拉丝开关', exact: true }),
      heart = page.getByRole('button', { name: '果冻点赞' }),
      cap = page.getByRole('button', { name: '磁吸胶囊' })
    for (const b of [lever, heart, cap]) {
      const old = await b.getAttribute('aria-pressed')
      if (b === heart) await b.click()
      else await drag(page, b, old === 'true' ? -60 : 60, 0, 8)
      assert.notEqual(await b.getAttribute('aria-pressed'), old)
    }
    const choice = page.getByRole('button', {
      name: '选择' + ['露', '潮', '雾'][i % 3],
      exact: true,
    })
    await choice.click()
    assert.equal(await choice.getAttribute('aria-pressed'), 'true')
  },
}
