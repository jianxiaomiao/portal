import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { browser, ready, select } from './browser.mjs'

// Run against the integrated production preview using PORTAL_TEST_URL.
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.addInitScript(() => {
    window.audioContexts = []
    window.canvasDraws = {}
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args)
        window.audioContexts.push(this)
      }
    }
    const clear = CanvasRenderingContext2D.prototype.clearRect
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      const card = this.canvas.closest('.plate')?.dataset.id
      if (card) window.canvasDraws[card] = (window.canvasDraws[card] || 0) + 1
      return clear.apply(this, args)
    }
  })
  await ready(page)
  const origin = await page.evaluate(() => scrollY)
  await select(page, 5)
  assert.equal(await page.evaluate(() => audioContexts.length), 0)
  await page.getByRole('button', { name: '开启声音' }).click()
  await select(page, 7)
  await page.waitForFunction(() => audioContexts.length === 1 && audioContexts[0].state === 'closed')
  await page.getByRole('button', { name: '摇晃雪球' }).click()
  await page.waitForFunction(() => canvasDraws.globe > 1)
  await select(page, 10)
  await page.waitForFunction(() => canvasDraws.type > 1)
  await select(page, 5)
  await page.getByRole('button', { name: '开启声音' }).click()
  await page.locator('#blog').evaluate(el => el.scrollIntoView({ behavior: 'instant' }))
  await page.waitForFunction(() =>
    !document.querySelector('.plate[data-running="true"]') &&
    audioContexts.every(context => context.state === 'closed')
  )
  const before = await page.evaluate(() => ({ ...canvasDraws }))
  await page.waitForTimeout(800)
  assert.deepEqual(await page.evaluate(() => canvasDraws), before)
  await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), origin)
  await page.waitForSelector('.plate[data-id="radio"][data-running="true"]')
  assert.equal(await page.getByRole('button', { name: '开启声音' }).getAttribute('aria-pressed'), 'false')
  const result = {
    counts: before,
    offscreenDrawDelta: 0,
    audioAfterLeave: await page.evaluate(() => audioContexts.map(context => context.state)),
    silentOnReturn: true,
  }
  if (process.env.OCEAN_EVIDENCE) {
    await writeFile(process.env.OCEAN_EVIDENCE + '/lifecycle.json', JSON.stringify(result, null, 2) + '\n')
  }
  console.log('PASS radio shutdown on selection and exit, silent return, dormant snow globe and type canvas')
} finally {
  await browser.close()
}
