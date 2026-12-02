import assert from 'node:assert/strict'
import { chromium } from 'playwright'
export const url = process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4196/'
export const browser = await chromium.launch({ channel: 'chrome' })
export async function ready(page) {
  await page.goto(url)
  await page
    .locator('.preloader')
    .waitFor({ state: 'detached', timeout: 90000 })
  await page.locator('#lab').evaluate(el => el.scrollIntoView({ behavior: 'instant' }))
  await page.locator('.instrument[data-running="true"]').waitFor()
}
export async function select(page, n) {
  await page.locator('.specimen-index select').selectOption(String(n - 1))
  await page.waitForFunction(index => document.querySelectorAll('.instrument')[index]?.dataset.running === 'true', n - 1)
  assert.equal(await page.locator('.instrument:visible').count(), 1)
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
