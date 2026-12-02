import { browser, url, select, output } from './browser.mjs'
import assert from 'node:assert/strict'
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(url + '#lab')
  await page
    .locator('.preloader')
    .waitFor({ state: 'detached', timeout: 90000 })
  await page.waitForSelector('.plate.front[data-running="true"]')
  async function center() {
    await page
      .locator('#lab')
      .evaluate((el) =>
        scrollTo({
          top:
            scrollY +
            el.getBoundingClientRect().top +
            (el.offsetHeight - innerHeight) * 0.42,
          behavior: 'instant',
        }),
      )
    await page.waitForFunction(
      () =>
        Math.abs(
          Number(document.querySelector('#lab').dataset.progress) - 0.42,
        ) < 0.003,
    )
  }
  for (let n = 1; n <= 3; n++) {
    await center()
    await select(page, n)
    if (n === 1)
      await page.locator('.postcard').click({ position: { x: 156, y: 65 } })
    if (n === 2) await page.waitForSelector('.jitter-camera.phase-live')
    if (n === 3)
      await page.waitForFunction(
        () => document.querySelector('.scrub-pct')?.textContent === '100%',
      )
    await center()
    await page.screenshot({ path: output + '0' + n + '.jpg', quality: 89 })
  }
  await select(page, 1)
  await center()
  await page.screencast.start({
    path: output + 'carousel.webm',
    size: { width: 1440, height: 900 },
  })
  await page.screencast.showActions({ cursor: 'pointer', duration: 270 })
  await page.waitForTimeout(540)
  await page.locator('.plate[data-rank="3"] .plate-cover small').click()
  await page.waitForSelector('.plate[data-id="lamp"][data-running="true"]')
  await page.waitForTimeout(400)
  await page.getByRole('button', { name: '下一张', exact: true }).click()
  await page.waitForSelector('.radio')
  for (const n of [11, 1]) {
    await page.waitForTimeout(650)
    await select(page, n)
  }
  await page.waitForTimeout(600)
  await page.screencast.stop()
  assert.ok(await page.locator('.postcard').isVisible())
  console.log('PASS direct #lab entry and filmed physical rear-card selection')
} finally {
  await browser.close()
}
