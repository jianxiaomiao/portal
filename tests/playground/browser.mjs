import assert from 'node:assert/strict'
import { chromium } from 'playwright'
export const url = process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4196/'
export const browser = await chromium.launch({ channel: 'chrome' })
export async function ready(page) {
  await page.goto(url)
  await page
    .locator('.preloader')
    .waitFor({ state: 'detached', timeout: 90000 })
  await page.locator('#lab').evaluate((el) =>
    scrollTo({
      top:
        scrollY +
        el.getBoundingClientRect().top +
        (el.offsetHeight - innerHeight) * 0.42,
      behavior: 'instant',
    }),
  )
  await page.waitForSelector('.plate[data-running="true"]')
}
export async function select(page, n) {
  await page.waitForSelector('.deck-layout[data-moving="false"]')
  const target = page.locator('.plate').nth(n - 1)
  if ((await target.getAttribute('data-rank')) !== '0')
    await target.locator('.plate-cover small').click()
  await page.waitForFunction(
    (n) =>
      document
        .querySelector('.plate.front[data-running="true"] .plate-edition')
        ?.textContent.trim()
        .startsWith(String(n).padStart(2, '0')),
    n,
  )
  const order = await page.locator('.deck-layout').getAttribute('data-order')
  assert.deepEqual(
    order.split(',').map(Number),
    Array.from({ length: 11 }, (_, i) => (n - 1 + i) % 11),
  )
}
export async function drag(page, locator, dx, dy, steps = 10) {
  const b = await locator.boundingBox()
  assert.ok(b)
  const x = b.x + b.width / 2,
    y = b.y + b.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps })
  await page.mouse.up()
}
export const output = (process.env.PLAYGROUND_EVIDENCE || 'reports/playground-v2').replace(/\/$/, '') + '/'
