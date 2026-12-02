import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium, webkit } from 'playwright'

const base = process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4193/'
const out = process.env.ABYSS_EVIDENCE
if (out) await mkdir(out, { recursive: true })
const frames = [['01-dark', .055], ['02-lantern', .181], ['02-bearer', .245],
  ['03-jelly', .421], ['04-whale', .592], ['04-tail', .679], ['05-gate', 1]]

async function seek(page, p) {
  await page.locator('#lab').evaluate((el, p) => {
    const rect = el.getBoundingClientRect()
    scrollTo({ top: scrollY + rect.top + p * (rect.height - document.documentElement.clientHeight), behavior: 'instant' })
  }, p)
  await page.waitForFunction(p => Math.abs(+document.querySelector('#lab').dataset.progress - p) < .002, p)
}
async function ready(page) {
  await page.locator('.preloader').waitFor({ state: 'detached', timeout: 90000 })
  await page.waitForSelector('#lab[data-progress]', { state: 'attached' })
}
async function pose(page) {
  return page.locator('#lab').evaluate(el => {
    const style = s => getComputedStyle(el.querySelector(s))
    const rect = s => el.querySelector(s).getBoundingClientRect()
    const whale = rect('.abyss-whale')
    return {
      phase: el.dataset.phase, lamp: +style('.lantern-print').opacity, body: +style('.bearer-print').opacity,
      jelly: +style('.abyss-jelly').opacity, jellyY: rect('.abyss-jelly').y,
      whale: +style('.abyss-whale').opacity, whaleX: whale.left, whaleWidth: whale.width,
      gate: +style('.abyss-threshold').opacity, seals: [...el.querySelectorAll('.gate-seal')].map(e => +getComputedStyle(e).opacity),
    }
  })
}
async function swipe(page, x1, y1, x2, y2) {
  const cdp = await page.context().newCDPSession(page)
  const point = t => [{ x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1) }]
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(0) })
  for (let i = 1; i <= 12; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(i / 12) })
    await page.evaluate(() => new Promise(requestAnimationFrame))
  }
  await page.waitForTimeout(140)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await cdp.detach()
}
async function interactions(page, width) {
  const lab = page.locator('#lab')
  const tabs = lab.locator('.exhibit-tab')
  await tabs.nth(0).click()
  await lab.locator('.postcard').focus()
  await page.keyboard.press('Enter')
  assert.equal(await lab.locator('.mark').count(), 1)
  await lab.locator('.fresh').click()
  await page.waitForFunction(() => document.querySelector('.deck-count').textContent === '2/18')
  assert.equal(await lab.locator('.mark').count(), 0)
  if (width === 390 && page.context().browser().browserType() === chromium) {
    const box = await lab.locator('.lab-grid').boundingBox()
    await swipe(page, box.x + box.width * .82, box.y + 48, box.x + 23, box.y + 48)
    await page.waitForFunction(() => document.querySelectorAll('.exhibit-tab')[1].getAttribute('aria-pressed') === 'true')
  }
  await tabs.nth(1).click()
  await lab.locator('.jitter-camera.phase-live').waitFor()
  await lab.locator('.jitter-camera.phase-idle').waitFor()
  await lab.locator('.mini-pill-btn.accent').click()
  await lab.locator('.jitter-camera.phase-cursor').waitFor()
  await tabs.nth(2).focus()
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.querySelector('.scrub-pct')?.textContent === '100%' && document.querySelector('.like-btn').getAttribute('aria-pressed') === 'true')
  const slider = lab.locator('.scrub-slider input')
  await slider.focus()
  await page.keyboard.press('Home')
  await page.keyboard.press('ArrowRight')
  assert.equal(await lab.locator('.scrub-pct').textContent(), '1%')
  const like = lab.locator('.like-btn')
  await like.click()
  assert.equal(await like.getAttribute('aria-pressed'), 'false')
  await like.click()
  assert.equal(await like.getAttribute('aria-pressed'), 'true')
  await tabs.nth(0).click()
}
async function check(browser, width, height) {
  const engine = browser.browserType().name()
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1,
    isMobile: width < 800, hasTouch: width < 800 })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.addInitScript(() => {
    window.abyssObservers = new Set()
    for (const type of ['IntersectionObserver', 'ResizeObserver']) {
      const Native = window[type]
      window[type] = class extends Native {
        observe(el, ...args) {
          if (el.id === 'lab') window.abyssObservers.add(this)
          return super.observe(el, ...args)
        }
        disconnect() { window.abyssObservers.delete(this); super.disconnect() }
      }
    }
  })
  try {
    await page.goto(base)
    await ready(page)
    assert.equal(await page.locator('.abyss-window img').count(), 0)
    const evidence = {}
    for (const [label, p] of frames) {
      await seek(page, p)
      await page.waitForFunction(() => {
        const imgs = [...document.querySelectorAll('.abyss img:not(.postcard img)')]
        return imgs.length >= 6 && imgs.every(img => img.complete && img.naturalWidth)
      })
      evidence[label] = await pose(page)
      if (out && engine === 'chromium') await page.screenshot({path: join(out, width + '-' + label + '.jpg'), quality: 87})
    }
    const [dark, lamp, body, jelly, whale, tail, gate] = Object.values(evidence)
    assert.deepEqual([dark.phase, lamp.phase, body.phase, jelly.phase, whale.phase, tail.phase, gate.phase], ['1','2','2','3','4','4','5'])
    assert.ok(lamp.lamp > .95 && lamp.body === 0 && body.body > .99)
    assert.ok(jelly.jelly > .99 && jelly.jellyY < body.jellyY && whale.whale === 1 && tail.whaleX < whale.whaleX)
    assert.ok(whale.whaleWidth >= 1.4 * width && (width < 1021 || whale.whaleWidth <= 1.8 * width))
    assert.ok(gate.gate === 1 && gate.seals.every(x => x === 1))
    await seek(page, .90)
    const midGate = await pose(page)
    assert.ok(midGate.seals[0] === 1 && midGate.seals[2] > 0 && midGate.seals[4] === 0)
    const knock = page.getByRole('button', { name: '叩响石门' })
    assert.equal(await page.locator('.gate-knock').isDisabled(), true)
    await seek(page, 1)
    await knock.focus()
    await page.keyboard.press('Enter')
    const door = page.locator('.gate-dialog')
    assert.ok(await door.evaluate(el => el.open && el.contains(document.activeElement)))
    await door.getByRole('button', {name: '继续探索未知'}).focus()
    await page.keyboard.press('Space')
    assert.match(await door.getByRole('status').textContent(), /尚未发现下一段旅程/)
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('.gate-dialog').open && document.activeElement.matches('.gate-knock'))
    await page.keyboard.press('Enter')
    await door.getByRole('button', {name: '返回云端小镇'}).click()
    await page.waitForFunction(() => scrollY <= 1 && document.activeElement.matches('#world .ed-brand'))
    await seek(page, 1)
    const footer = page.locator('.ed-footer')
    await footer.scrollIntoViewIfNeeded()
    assert.equal(await footer.getByRole('link').count(), 2)
    assert.ok(await footer.evaluate(el => [...el.querySelectorAll('a')].every(a => a.href.startsWith('https://') && a.target === '_blank')))
    if (out && engine === 'chromium') await page.screenshot({path: join(out, width + '-footer.jpg'), quality: 87})
    const seam = await footer.evaluate(el => el.getBoundingClientRect().top - document.querySelector('#lab').getBoundingClientRect().bottom)
    assert.equal(seam, 0)
    await seek(page, .592)
    assert.deepEqual(await pose(page), whale)
    await page.waitForTimeout(600)
    assert.deepEqual(await pose(page), whale)
    const nativeScroll = {}
    if (width === 390 && engine === 'chromium') {
      await swipe(page, 150, 286, 150, 153)
      await page.waitForFunction(() => +document.querySelector('#lab').dataset.progress > .61)
      await page.waitForTimeout(600)
      nativeScroll.forward = +(await page.locator('#lab').getAttribute('data-progress'))
      await swipe(page, 150, 153, 150, 370)
      await page.waitForFunction(p => +document.querySelector('#lab').dataset.progress < p - .02, nativeScroll.forward)
      nativeScroll.reverse = +(await page.locator('#lab').getAttribute('data-progress'))
    }
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForFunction(() => !document.querySelector('.abyss-window img') && document.querySelector('#lab').dataset.active === 'false')
    assert.equal(await page.locator('.abyss-dust').evaluate(el => getComputedStyle(el).animationPlayState), 'paused')
    await seek(page, .592)
    await page.reload()
    await ready(page)
    await page.waitForFunction(() => Math.abs(+document.querySelector('#lab').dataset.progress - .592) < .002)
    await interactions(page, width)
    await seek(page, .592)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.abyss-dust')).animationName === 'none' && document.querySelector('#lab').style.getPropertyValue('--whale-x') === '-26vw')
    await page.waitForFunction(() => Math.abs(document.querySelector('.abyss-whale').getBoundingClientRect().left + document.documentElement.clientWidth * .26) < 1)
    const reduced = await pose(page)
    await seek(page, .64)
    assert.equal((await pose(page)).whaleX, reduced.whaleX)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    assert.ok(overflow <= 1)
    const observersBefore = await page.evaluate(() => window.abyssObservers.size)
    assert.equal(observersBefore, 4)
    await page.evaluate(() => document.querySelector('#portal-app').__vue_app__.unmount())
    assert.equal(await page.evaluate(() => window.abyssObservers.size), 0)
    const known = engine === 'webkit' ? errors.filter(e => e === 'WebGL: context lost.') : []
    assert.ok(known.length <= 2)
    assert.deepEqual(errors.filter(e => !known.includes(e)), [])
    const result = { engine, version: browser.version(), width, height, evidence, midGate, nativeScroll, seam, overflow, observersBefore, observersAfter: 0, errors }
    if (out) await writeFile(join(out, engine + '-' + width + '.json'), JSON.stringify(result, null, 2) + '\n')
    console.log('PASS', engine, width, height)
  } finally { await page.close() }
}

for (const [engine, width, height] of [[chromium, 1440, 900], [chromium, 390, 844], [webkit, 375, 812]]) {
  if (process.env.ABYSS_WIDTH && +process.env.ABYSS_WIDTH !== width) continue
  const browser = await engine.launch(engine === chromium ? { channel: 'chrome' } : {})
  try { await check(browser, width, height) } finally { await browser.close() }
}
