import assert from 'node:assert/strict'
import { browser, ready, select, output } from './browser.mjs'
import { actions } from './phase-E.mjs'
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    window.audioCount = 0
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args)
        window.audioCount++
      }
    }
  })
  await ready(page)
  await page.waitForSelector('.demo-postmark')
  assert.equal(await page.locator('.mark').count(), 0)
  const observables = [
    ['.jitter-camera', 'class'],
    ['.scrub-pct', 'text'],
    ['.lamp .grip', 'transform'],
    ['.radio-face b', 'text'],
    ['.lens-surface', 'data-x'],
    ['.globe', 'data-shakes'],
    ['.ticket', 'style'],
    ['.photo', 'data-feed'],
    ['.types canvas', 'pixels'],
    ['.liquid-grid', 'shapes'],
  ]
  for (const [index, [selector, attr]] of observables.entries()) {
    await select(page, index + 2)
    const values = await page.evaluate(
      async ({ selector, attr }) => {
        const seen = new Set(),
          start = performance.now()
        while (performance.now() - start < (attr === 'shapes' ? 2500 : 1450)) {
          const el = document.querySelector('.plate.front ' + selector)
          seen.add(
            !el
              ? 'absent'
              : attr === 'text'
                ? el.textContent
                : attr === 'pixels'
                  ? el.toDataURL()
                  : attr === 'shapes'
                    ? el.innerHTML
                    : el.getAttribute(attr),
          )
          await new Promise((r) => setTimeout(r, 65))
        }
        return seen.size
      },
      { selector, attr },
    )
    assert.ok(values >= 2, 'no automatic change on ' + (index + 2))
    if (index >= 2 && index < 9)
      await page.screenshot({
        path: output + String(index + 2).padStart(2, '0') + '.jpg',
        quality: 89,
      })
    if (index === 3)
      assert.equal(await page.evaluate(() => window.audioCount), 0)
  }
  await page.waitForTimeout(1300)
  await page.screenshot({ path: output + '11.jpg', quality: 90 })
  await page
    .locator('.plate.front')
    .screenshot({ path: output + 'fluid-panel.png' })
  await page.screencast.start({
    path: output + '11.webm',
    size: { width: 1440, height: 900 },
  })
  await select(page, 10)
  await select(page, 11)
  await page.waitForTimeout(2500)
  await actions[11](page, 0)
  await page.waitForTimeout(400)
  await page.screencast.stop()
  for (let i = 1; i < 20; i++) await actions[11](page, i)
  await select(page, 5)
  await page.locator('.brass-knob').press('ArrowRight')
  const tuned = await page.locator('.radio-face b').textContent()
  await page.waitForTimeout(1000)
  assert.equal(await page.locator('.radio-face b').textContent(), tuned)
  assert.equal(await page.evaluate(() => window.audioCount), 0)
  assert.deepEqual(errors, [])
  console.log(
    'PASS eleven entrance demos, silent tuning and manual takeover, four fluid controls × 20',
  )
} finally {
  await browser.close()
}
