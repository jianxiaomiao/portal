import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright'

const output = process.env.SEA_EVIDENCE || 'reports/deep-sea'
const profile = await mkdtemp(join(tmpdir(), 'codeville-sea-tab-'))
const executable = process.env.CHROME_PATH || (process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : chromium.executablePath())
// Playwright normally forces focus emulation. Attach to an isolated default
// context without those overrides so a real background tab reports hidden.
const chrome = spawn(executable, ['--user-data-dir=' + profile, '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1',
  '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' })
const closed = once(chrome, 'exit')
let browser
try {
  let endpoint
  for (let attempt = 0; attempt < 100 && !endpoint; attempt++) {
    const portFile = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '')
    if (portFile) endpoint = 'http://127.0.0.1:' + portFile.split('\n')[0]
    else await delay(100)
  }
  assert.ok(endpoint, 'Chrome did not open its local debugging port')
  browser = await chromium.connectOverCDP(endpoint, { noDefaults: true })
  const context = browser.contexts()[0], page = context.pages()[0]
  await page.goto(process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4192/')
  await page.locator('.preloader').waitFor({ state: 'detached', timeout: 90000 })
  await page.locator('#blog').evaluate(el => el.scrollIntoView({ behavior: 'instant' }))
  await page.waitForFunction(() => document.querySelector('.deep-sea').dataset.running === 'true')
  await page.evaluate(() => {
    window.seaVisibility = []
    document.addEventListener('visibilitychange', () => {
      window.seaVisibility.push({ hidden: document.hidden, running: document.querySelector('.deep-sea').dataset.running,
        playback: getComputedStyle(document.querySelector('.marine-snow i')).animationPlayState })
    })
  })
  const other = await context.newPage()
  await other.bringToFront()
  await page.waitForFunction(() => document.hidden, undefined, { polling: 100, timeout: 8000 })
  await page.bringToFront()
  await page.waitForFunction(() => !document.hidden && document.querySelector('.deep-sea').dataset.running === 'true')
  const events = await page.evaluate(() => window.seaVisibility)
  assert.ok(events.some(e => e.hidden && e.running === 'false' && e.playback === 'paused'), JSON.stringify(events))
  assert.ok(events.some(e => !e.hidden && e.running === 'true' && e.playback === 'running'), JSON.stringify(events))
  await mkdir(output, { recursive: true })
  await writeFile(join(output, 'tab-visibility.json'), JSON.stringify(events, null, 2) + '\n')
  console.log('PASS native tab visibility', events)
  if (process.env.OCEAN_VISIBILITY) {
    const checks = []
    for (const [section, target, depth] of [
      ['#apps', '.coral-garden .sunlit', 0],
      ['#process', '.twilight-jellies img', .85],
      ['#lab', '.abyss-dust', .42],
    ]) {
      await page.locator(section).evaluate((el, depth) => {
        const r = el.getBoundingClientRect()
        scrollTo({top: scrollY + r.top + depth * (r.height - innerHeight), behavior:'instant'})
      }, depth)
      const state = () => page.locator(target).evaluate(el => ({
        hidden: document.hidden, state: getComputedStyle(el).animationPlayState,
        time: el.getAnimations()[0].currentTime,
      }))
      await page.waitForFunction(s => getComputedStyle(document.querySelector(s)).animationPlayState === 'running', target)
      await other.bringToFront()
      await page.waitForFunction(s => document.hidden && getComputedStyle(document.querySelector(s)).animationPlayState === 'paused', target, {polling:100})
      await delay(250)
      const hidden = await state()
      await delay(350)
      assert.deepEqual(await state(), hidden)
      await page.bringToFront()
      await page.waitForFunction(s => !document.hidden && getComputedStyle(document.querySelector(s)).animationPlayState === 'running', target)
      await delay(200)
      const resumed = await state()
      assert.ok(resumed.time > hidden.time)
      checks.push({section,target,hidden,resumed})
    }
    await writeFile(join(output,'ocean-tabs.json'), JSON.stringify(checks,null,2) + '\n')
  }
} finally {
  await browser?.close()
  if (chrome.exitCode === null && chrome.signalCode === null) chrome.kill()
  await closed
  await rm(profile, { recursive: true, force: true, maxRetries: 3 })
}
