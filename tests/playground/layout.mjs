import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { browser, ready, select, output } from './browser.mjs'
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await ready(page)
  const painted = await page.evaluate(async () => {
    const nav = document.querySelectorAll('.exhibit-tab')
    nav[5].click()
    const counts = []
    do {
      await new Promise(requestAnimationFrame)
      counts.push(
        [...document.querySelectorAll('.plate')].filter((el) => {
          const s = getComputedStyle(el)
          return s.visibility === 'visible' && Number(s.opacity) > 0.01
        }).length,
      )
    } while (document.querySelector('.deck-layout').dataset.moving === 'true')
    return counts
  })
  assert.ok(
    Math.min(...painted) >= 1 && Math.max(...painted) <= 5,
    JSON.stringify(painted),
  )
  await select(page, 1)
  const paper = await page.locator('.postcard').boundingBox()
  await page
    .locator('.exhibit-tab')
    .nth(3)
    .evaluate((el) => el.click())
  await page.mouse.click(
    paper.x + paper.width * 0.5,
    paper.y + paper.height * 0.6,
  )
  await select(page, 1)
  assert.equal(await page.locator('.mark').count(), 0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const result = []
  for (const [width, height] of [
    [1280, 800],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    for (let n = 1; n <= 11; n++) {
      await select(page, n)
      const card = page.locator('.plate.front')
      assert.equal(
        await page
          .locator('.plate')
          .evaluateAll((els) => els.flatMap((el) => el.getAnimations()).length),
        0,
      )
      const bounds = await card.evaluate((el) => {
        const box = el.getBoundingClientRect(),
          inner = el.querySelector('.instrument').getBoundingClientRect()
        return {
          bottomSpace: Math.round(box.bottom - inner.bottom),
          rightSpace: Math.round(box.right - inner.right),
          overflow: document.documentElement.scrollWidth - innerWidth,
        }
      })
      assert.ok(
        bounds.bottomSpace >= 0 &&
          bounds.rightSpace >= 0 &&
          bounds.overflow <= 1,
        JSON.stringify({ n, width, bounds }),
      )
      const ranks = await page
        .locator('.plate')
        .evaluateAll((els) => els.map((el) => Number(el.dataset.rank)))
      assert.deepEqual(
        ranks,
        Array.from({ length: 11 }, (_, i) => (i - (n - 1) + 11) % 11),
      )
      result.push({ width, height, n, ...bounds })
    }
  }
  await writeFile(
    output + 'layout.json',
    JSON.stringify({ painted, result }, null, 2) + '\n',
  )
  console.log(
    'PASS 33 desktop layouts, actual shell order, no empty jump frame, inactive paper receives no stamp',
  )
} finally {
  await browser.close()
}
