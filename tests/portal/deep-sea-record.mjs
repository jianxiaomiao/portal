import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const output = process.env.SEA_EVIDENCE || 'reports/deep-sea'
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  await page.goto(process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4192/')
  await page.locator('.preloader').waitFor({ state: 'detached', timeout: 90000 })
  // Use the measured native scroll range at each step, including after filtering.
  const driftTo = (depth, duration) => page.locator('.deep-sea').evaluate((el, { depth, duration }) => new Promise(resolve => {
    const r = el.getBoundingClientRect(), from = scrollY
    const to = Math.max(0, from + r.top + depth * (r.height - document.documentElement.clientHeight))
    const start = performance.now()
    function tick(now) {
      const t = Math.min(1, (now - start) / duration)
      scrollTo({ top: from + (to - from) * (1 - Math.cos(Math.PI * t)) / 2, behavior: 'instant' })
      if (t < 1) requestAnimationFrame(tick)
      else resolve()
    }
    requestAnimationFrame(tick)
  }), { depth, duration })
  await driftTo(0, 1)
  await page.screencast.start({ path: output + '/reading.webm', size: { width: 1280, height: 800 } })
  await page.waitForTimeout(12000)
  await driftTo(.17, 3600)
  await page.waitForTimeout(4200)
  await driftTo(.47, 5400)
  await page.waitForTimeout(6500)
  await driftTo(.68, 4600)
  await page.waitForTimeout(14500)
  await driftTo(.99, 5000)
  await page.waitForTimeout(2500)
  await driftTo(.43, 5400)
  await driftTo(0, 4500)
  await page.getByRole('button', { name: 'AI Agent', exact: true }).click()
  await driftTo(.42, 3000)
  await page.waitForTimeout(2200)
  await page.screencast.stop()
} finally { await browser.close() }
