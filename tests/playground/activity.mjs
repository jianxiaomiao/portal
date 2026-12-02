import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright'

const output = process.env.PLAYGROUND_EVIDENCE || 'reports/playground-v2'
const profile = await mkdtemp(join(tmpdir(), 'playground-v2-tab-'))
const executable =
  process.env.CHROME_PATH ||
  (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    : chromium.executablePath())
// Playwright normally forces focus emulation. Attach to an isolated default
// context without those overrides so a real background tab reports hidden.
const chrome = spawn(
  executable,
  [
    '--user-data-dir=' + profile,
    '--remote-debugging-port=0',
    '--remote-debugging-address=127.0.0.1',
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank',
  ],
  { stdio: 'ignore' },
)
const closed = once(chrome, 'exit')
let browser
try {
  let endpoint
  for (let attempt = 0; attempt < 100 && !endpoint; attempt++) {
    const portFile = await readFile(
      join(profile, 'DevToolsActivePort'),
      'utf8',
    ).catch(() => '')
    if (portFile) endpoint = 'http://127.0.0.1:' + portFile.split('\n')[0]
    else await delay(100)
  }
  assert.ok(endpoint, 'Chrome did not open its local debugging port')
  browser = await chromium.connectOverCDP(endpoint, { noDefaults: true })
  const context = browser.contexts()[0],
    page = context.pages()[0]
  await page.addInitScript(() => {
    window.labFrames = 0
    window.labAudio = []
    window.labGl = []
    const raf = window.requestAnimationFrame
    window.requestAnimationFrame = function (fn) {
      // Production bundles do not retain the source directory in callback stacks.
      // Count all primary-document callbacks in the settled hidden/offscreen intervals.
      return raf.call(this, (t) => {
        window.labFrames++
        fn(t)
      })
    }
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args)
        window.labAudio.push(this)
      }
    }
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      const ctx = get.call(this, type, ...args)
      if (type === 'webgl' && ctx && this.closest('.lens-surface'))
        window.labGl.push(ctx)
      return ctx
    }
  })
  await page.goto(process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4196/')
  await page
    .locator('.preloader')
    .waitFor({ state: 'detached', timeout: 90000 })
  await page
    .locator('#lab')
    .evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await page.locator('.plate').nth(4).locator('.plate-cover small').click()
  await page.getByRole('button', { name: '开启声音' }).click()
  await page.waitForFunction(() =>
    window.labAudio.some((ctx) => ctx.state === 'running'),
  )
  const other = await context.newPage()
  await other.bringToFront()
  await page.waitForFunction(
    () =>
      document.hidden &&
      !document.querySelector('.plate[data-running="true"]') &&
      window.labAudio.every((a) => a.state === 'closed'),
    null,
    { polling: 100, timeout: 10000 },
  )
  const frames = () => page.evaluate(() => window.labFrames)
  const hiddenFrames = await frames()
  await delay(600)
  assert.equal(await frames(), hiddenFrames)
  await page.bringToFront()
  await page.waitForSelector('.plate[data-id="radio"][data-running="true"]')
  assert.equal(
    await page
      .getByRole('button', { name: '开启声音' })
      .getAttribute('aria-pressed'),
    'false',
  )
  await page.locator('.plate').nth(5).locator('.plate-cover small').click()
  await page.waitForSelector('.lens-surface[data-mode="WebGL"]')
  await page
    .locator('#blog')
    .evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await page.waitForFunction(
    () =>
      !document.querySelector('.plate[data-running="true"]') &&
      window.labGl.length &&
      window.labGl.every((gl) => gl.isContextLost()),
  )
  const offscreenFrames = await frames()
  await delay(800)
  assert.equal(await frames(), offscreenFrames)
  const result = await page.evaluate(() => ({
    audio: window.labAudio.map((a) => a.state),
    gl: window.labGl.map((g) => g.isContextLost()),
    running: document.querySelectorAll('.plate[data-running="true"]').length,
  }))
  await writeFile(
    join(output, 'activity.json'),
    JSON.stringify(
      {
        ...result,
        hiddenFrames,
        offscreenFrames,
        hiddenFrameDelta: 0,
        offscreenFrameDelta: 0,
      },
      null,
      2,
    ) + '\n',
  )
  console.log('PASS native tab hiding, audio shutdown, GL release, dormant RAF')
} finally {
  await browser?.close()
  if (chrome.exitCode === null && chrome.signalCode === null) chrome.kill()
  await closed
  await rm(profile, { recursive: true, force: true, maxRetries: 3 })
}
