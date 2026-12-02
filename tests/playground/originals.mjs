import assert from 'node:assert/strict'
import { browser, ready, select, output } from './browser.mjs'
import { writeFile } from 'node:fs/promises'
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await ready(page)
  for (let i = 0; i < 20; i++) {
    await page.locator('.postcard').click()
    assert.equal(await page.locator('.mark').count(), 1)
    if (!i) await page.screenshot({ path: output + '01.jpg', quality: 89 })
    await page.locator('.fresh').click()
    await page.waitForFunction(
      () =>
        !document.querySelector('.postcard.is-swapping') &&
        !document.querySelector('.mark'),
    )
  }
  assert.equal(await page.locator('.deck-count').textContent(), '18/18')
  await select(page, 2)
  for (let i = 0; i < 20; i++) {
    if (i) await page.locator('.mini-pill-btn.accent').click()
    await page.waitForSelector('.jitter-camera.phase-live')
    if (!i) await page.screenshot({ path: output + '02.jpg', quality: 89 })
    await page.waitForSelector('.jitter-camera.phase-idle')
  }
  await select(page, 3)
  await page.waitForFunction(
    () => document.querySelector('.scrub-pct').textContent === '100%',
  )
  for (let i = 0; i < 20; i++) {
    const slider = page.locator('.scrub-slider input')
    await slider.focus()
    await page.keyboard.press('Home')
    await page.keyboard.press('ArrowRight')
    assert.equal(await page.locator('.scrub-pct').textContent(), '1%')
    await page.keyboard.press('End')
    assert.equal(await page.locator('.sky-phase').textContent(), 'NIGHTFALL')
    const like = page.locator('.like-btn'),
      prev = await like.getAttribute('aria-pressed')
    await like.click()
    assert.notEqual(await like.getAttribute('aria-pressed'), prev)
    if (!i) await page.screenshot({ path: output + '03.jpg', quality: 89 })
  }
  await writeFile(
    output + 'originals.json',
    JSON.stringify(
      { rounds: [20, 20, 20], uniquePostcards: 18, engine: browser.version() },
      null,
      2,
    ) + '\n',
  )
  console.log(
    'PASS all three original experiments × 20; all 18 editions collected',
  )
} finally {
  await browser.close()
}
