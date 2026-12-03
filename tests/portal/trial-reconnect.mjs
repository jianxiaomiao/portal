import assert from 'node:assert/strict'
import { chromium } from 'playwright'

// Disconnect during a delivery, reconnect twice, then close a second delivery in flight.
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(process.env.PORTAL_URL || 'http://127.0.0.1:4197/')
  await page.waitForSelector('.home-art.hidden', { state: 'attached' })
  await page.getByRole('button', { name: 'NewCrisp 通信邮局' }).click()
  const entry = page.getByRole('button', { name: '寄一条访客消息 ↗' })
  await entry.click()
  const preset = page.getByRole('button', { name: '预约参观小镇 ↗' })
  const connection = page.getByRole('switch')
  // Trigger both input handlers in one event loop turn, regardless of GPU speed.
  await preset.evaluate(button => {
    button.click()
    document.querySelector('.post-switch').click()
  })
  await page.getByText('暂存邮袋', { exact: true }).waitFor()
  assert.equal(await page.locator('.postmark').count(), 0)
  await connection.click()
  await page.getByText('重连后签收', { exact: true }).waitFor()
  await connection.click()
  await connection.click()
  assert.equal(await page.locator('.mailbag article').count(), 1)
  assert.equal(await page.locator('.postmark').count(), 1)
  await preset.click()
  await page.keyboard.press('Escape')
  await entry.click()
  await page.getByText('尚无来信').waitFor()
  assert.equal(await page.locator('.postmark').count(), 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
