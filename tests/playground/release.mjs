import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { browser, ready, select, output } from './browser.mjs'
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.addInitScript(() => {
    window.oldLenses = []
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      const ctx = get.call(this, type, ...args)
      if (ctx && type === 'webgl' && this.closest('.lens-surface'))
        window.oldLenses.push({ node: new WeakRef(this), gl: new WeakRef(ctx) })
      return ctx
    }
  })
  await ready(page)
  const cdp = await page.context().newCDPSession(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const samples = []
  for (let i = 1; i <= 24; i++) {
    await select(page, 6)
    await page.waitForSelector('[data-mode="WebGL"]')
    await select(page, 1)
    if (i % 6 === 0) {
      await page.waitForTimeout(350)
      await cdp.send('HeapProfiler.collectGarbage')
      const heap = await cdp.send('Runtime.getHeapUsage')
      const dom = await cdp.send('Memory.getDOMCounters')
      const lenses = await page.evaluate(() => ({
        created: window.oldLenses.length,
        canvasAlive: window.oldLenses.filter((r) => r.node.deref()).length,
        liveContexts: window.oldLenses.filter(
          (r) => r.gl.deref() && !r.gl.deref().isContextLost(),
        ).length,
      }))
      samples.push({ i, ...lenses, heap: heap.usedSize, dom })
    }
  }
  assert.equal(samples.at(-1).created, 24)
  assert.ok(samples.every((s) => s.liveContexts === 0))
  assert.ok(samples.at(-1).canvasAlive <= 1)
  await writeFile(
    output + 'release.json',
    JSON.stringify(samples, null, 2) + '\n',
  )
  console.log(JSON.stringify(samples))
} finally {
  await browser.close()
}
