import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium, devices, webkit } from 'playwright'

const url = process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4187/'
const output = process.env.TIDE_EVIDENCE
const frames = [
  ['01-first-sand', .09], ['02-incoming', .26], ['03-impact', .399],
  ['04-receding', .61], ['05-gifts', .8], ['06-shallows', .974],
]
if (output) await mkdir(output, { recursive: true })
const results = []
for (const [width, height, engine] of [[1440, 900, chromium], [375, 812, chromium], [768, 1024, chromium], [390, 844, webkit]]) {
  if (process.env.TIDE_VIEWPORT && width !== Number(process.env.TIDE_VIEWPORT)) continue
  const browser = await engine.launch(engine === chromium ? { channel: 'chrome' } : {})
  try {
    const page = await browser.newPage({
      ...(width < 1000 ? devices['iPhone 13'] : {}), viewport: { width, height }, deviceScaleFactor: 1,
    })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    // Audit precisely the observers that retain this component's anchor.
    await page.addInitScript(() => {
      window.tideObservers = new Set()
      for (const type of ['IntersectionObserver', 'ResizeObserver']) {
        const Native = window[type]
        window[type] = class extends Native {
          observe(el, ...args) {
            if (el.matches('.tide-scene')) window.tideObservers.add(this)
            return super.observe(el, ...args)
          }
          disconnect() {
            window.tideObservers.delete(this)
            return super.disconnect()
          }
        }
      }
    })
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    const ready = async () => {
      await page.locator('.preloader').waitFor({ state: 'detached', timeout: 90000 })
      await page.waitForFunction(() => !!document.querySelector('.tide-scene')?.dataset.progress)
    }
    await ready()
    const scene = page.locator('.tide-scene')
    const bottle = scene.getByRole('button', { name: '打开漂流瓶里的信' })
    const dialog = scene.locator('dialog')
    const seek = async progress => {
      await scene.evaluate((el, p) => {
        const r = el.getBoundingClientRect(), h = document.documentElement.clientHeight
        scrollTo({ top: scrollY + r.top + r.height * .62 - h * (.89 - .71 * p), behavior: 'instant' })
      }, progress)
      await page.waitForFunction(p => Math.abs(+document.querySelector('.tide-scene').dataset.progress - p) < .003, progress)
    }
    const read = () => scene.evaluate(el => {
      const rect = name => el.querySelector('.' + name).getBoundingClientRect()
      const style = name => getComputedStyle(el.querySelector('.' + name))
      return {
        waveX: Math.round(rect('coast-wave').left), rockRight: Math.round(rect('coast-rock').right),
        crestOpacity: +style('coast-wave').opacity, foam: +style('impact-foam').opacity,
        spray: [...el.querySelectorAll('.droplet')].filter(d => getComputedStyle(d).display !== 'none' && +getComputedStyle(d).opacity > .1).length,
        bottleClip: style('bottle').clipPath, bottleX: Math.round(rect('bottle').left), shells: style('shells').clipPath, star: style('starfish').clipPath,
        active: !el.querySelector('.bottle').disabled,
      }
    })
    const evidence = {}
    for (const [name, p] of frames) {
      await seek(p)
      await page.waitForFunction(() => [...document.querySelectorAll('.tide-scene img')].every(img => img.complete && img.naturalWidth))
      evidence[name] = await read()
      if (output && (width === 1440 || width === 390 || name === '03-impact')) {
        await page.screenshot({ path: join(output, width + '-' + name + '.jpg'), quality: 87, timeout: 15000 })
      }
    }
    const [first, incoming, hit, ebb, gifts] = Object.values(evidence)
    assert.ok(first.waveX >= width && incoming.waveX < width && incoming.waveX > hit.waveX)
    assert.ok(hit.waveX < hit.rockRight && hit.rockRight - hit.waveX < 26 && hit.spray >= 5 && hit.foam > .75)
    assert.ok(hit.bottleClip.includes('100%') && !hit.active && ebb.crestOpacity === 0 && !ebb.active)
    assert.ok(!ebb.bottleClip.includes('100%') && ebb.bottleClip !== 'none' && ebb.shells.includes('100%') && ebb.star.includes('100%'))
    assert.ok(gifts.active && gifts.bottleX > hit.rockRight && gifts.shells === 'none' && gifts.star === 'none')
    await seek(.399)
    assert.deepEqual(await read(), hit)
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForFunction(() => +document.querySelector('.tide-scene').dataset.progress === 0)
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
    await page.waitForFunction(() => +document.querySelector('.tide-scene').dataset.progress === 1)
    await seek(.8)
    const position = () => scene.evaluate(el => ({ y: scrollY, top: el.getBoundingClientRect().top, progress: el.dataset.progress, state: history.state, nav: performance.getEntriesByType("navigation")[0]?.type, preloader: !!document.querySelector(".preloader") }))
    const beforeReload = await position()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await ready()
    await page.waitForFunction(() => Math.abs(+document.querySelector('.tide-scene').dataset.progress - .8) < .008, undefined, { timeout: 5000 }).catch(async error => {
      throw new Error(JSON.stringify({ beforeReload, afterReload: await position() }), { cause: error })
    })
    await bottle.click()
    assert.ok(await dialog.evaluate(el => el.open && el.contains(document.activeElement)))
    if (output && width === 1440) await page.screenshot({ path: join(output, 'letter.jpg'), quality: 85 })
    await page.keyboard.press('Escape')
    assert.ok(await bottle.evaluate(el => document.activeElement === el))
    await page.keyboard.press('Enter')
    await dialog.getByRole('button', { name: '合上信件' }).click()
    assert.equal(await dialog.evaluate(el => el.open), false)
    let nativeInput
    if (width === 375) {
      const cdp = await page.context().newCDPSession(page)
      const swipe = async (start, end) => {
        const point = y => [{ x: width / 2, y }]
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(start) })
        for (let i = 1; i <= 12; i++) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(start + (end - start) * i / 12) })
          await page.evaluate(() => new Promise(requestAnimationFrame))
        }
        await page.waitForTimeout(140)
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      }
      await seek(.30)
      await swipe(510, 335)
      await page.waitForFunction(() => +document.querySelector('.tide-scene').dataset.progress > .49)
      const forward = await scene.getAttribute('data-progress')
      await swipe(335, 510)
      await page.waitForFunction(() => +document.querySelector('.tide-scene').dataset.progress < .42)
      nativeInput = { forward, reverse: await scene.getAttribute('data-progress') }
      await cdp.detach()
    }
    await seek(.26)
    assert.ok(await bottle.isDisabled())
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => +document.querySelector('.tide-scene').dataset.progress === 1)
    assert.ok((await read()).active && (await read()).spray === 0)
    const layout = await page.evaluate(() => {
      const rect = s => document.querySelector(s).getBoundingClientRect()
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        visibleCards: [...document.querySelectorAll('.stamp-slot')].filter(e => e.getBoundingClientRect().width > 0).length,
        textClearance: Math.round(rect('.tide-scene').top - rect('.manifesto-copy').bottom),
        seamGap: Math.round(rect('#apps').top - rect('.tide-scene').bottom),
        observersBeforeUnmount: window.tideObservers.size,
        nodeCount: document.querySelector('.tide-scene').querySelectorAll('*').length,
      }
    })
    assert.ok(layout.overflow <= 1 && layout.textClearance >= 0 && layout.visibleCards === 5 && layout.seamGap === 0, JSON.stringify(layout))
    await page.evaluate(() => document.querySelector('#portal-app').__vue_app__.unmount())
    assert.equal(await page.evaluate(() => window.tideObservers.size), 0)
    // Baseline WebKit loses the town's GL context once per navigation on this host.
    // Keep every message in evidence, fail on any new error or increased frequency.
    const known = engine === webkit ? errors.filter(message => message === 'WebGL: context lost.') : []
    assert.ok(known.length <= 2)
    assert.deepEqual(errors.filter(message => !known.includes(message)), [])
    results.push({ width, height, engine: engine.name(), version: browser.version(), layout, evidence, nativeInput, errors, observersAfterUnmount: 0 })
    console.log('PASS', width, engine.name(), layout)
  } finally { await browser.close() }
}
if (output) await writeFile(join(output, 'checks.json'), JSON.stringify(results, null, 2) + '\n')
