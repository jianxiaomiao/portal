import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const urls = [
  process.env.PHASE_ONE_URL || 'http://127.0.0.1:4641/',
  process.env.PHASE_TWO_URL || 'http://127.0.0.1:4642/',
]
const samples = [],
  errors = []
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  for (const width of [1440, 390]) {
    for (let round = 0; round < 7; round++)
      for (const version of round % 2 ? [2, 1] : [1, 2]) {
        const page = await browser.newPage({
          viewport: { width, height: width === 390 ? 844 : 900 },
          isMobile: width === 390,
          hasTouch: width === 390,
          deviceScaleFactor: 1,
        })
        page.on('console', (m) => {
          if (m.type() === 'error') errors.push(m.text())
        })
        page.on('pageerror', (e) => errors.push(e.message))
        page.on('response', (r) => {
          if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
        })
        await page.goto(urls[version - 1] + '?inspect', { waitUntil: 'domcontentloaded' })
        await page.waitForFunction(
          () => window.__cv?.snapshot().fps > 0 && document.querySelector('.ot-track:not(.drafting)'),
          {},
          { timeout: 90000 },
        )
        const row = await page.evaluate(async () => {
          const s = await window.__cv.sample(2300)
          const start = performance
            .getEntriesByType('resource')
            .find((e) => e.name.includes('/assets/neighborhood-'))?.startTime
          return {
            readyMs: s.readyMs,
            firstRenderMs: s.firstRenderMs,
            livingRequestMs: start,
            meanFrameMs: s.meanFrameMs,
            p95FrameMs: s.p95FrameMs,
            fps: s.fps,
            calls: s.callsRange,
            triangles: s.trianglesRange,
            buffer: s.buffer,
            gpu: s.gpu,
          }
        })
        samples.push({ version, width, round, ...row })
        console.log(JSON.stringify(samples.at(-1)))
        await page.close()
      }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await mkdir('reports/phase-2', { recursive: true })
  await writeFile('reports/phase-2/performance.json', JSON.stringify({ samples, errors }, null, 2) + '\n')
}
