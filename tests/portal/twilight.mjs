import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium, devices, webkit } from 'playwright'

const url = process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4191/'
const out = process.env.TWILIGHT_EVIDENCE
const frames = [0, .2, .42, .57, .85, 1]
const profiles = [
  { key: 'desktop', engine: chromium, options: { viewport: { width: 1440, height: 900 } } },
  { key: 'mobile', engine: webkit, options: devices['iPhone 13'] },
]
if (out) await mkdir(out, { recursive: true })

for (const { key, engine, options } of profiles) {
  if (process.env.TWILIGHT_PROFILE && process.env.TWILIGHT_PROFILE !== key) continue
  const browser = await engine.launch(engine === chromium ? { channel: 'chrome' } : {})
  try {
    const page = await browser.newPage({ ...options, locale: 'zh-CN' })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
    const section = page.locator('#process')
    const ready = async () => {
      await page.locator('.preloader').waitFor({ state: 'detached', timeout: 90000 })
      await page.waitForSelector('.twilight-water[data-depth]')
    }
    const seek = async p => {
      await section.evaluate((el, fraction) => {
        const r = el.getBoundingClientRect()
        scrollTo({ top: scrollY + r.top + fraction * (r.height - document.documentElement.clientHeight), behavior: 'instant' })
      }, p)
      await page.waitForFunction(p => Math.abs(Number(document.querySelector('.twilight-water').dataset.depth) - p) < .002, p)
    }
    const pose = () => section.evaluate(el => {
      const css = s => getComputedStyle(el.querySelector(s))
      const bounds = s => el.querySelector(s).getBoundingClientRect()
      return {
        stageY: Math.round(bounds('.twilight-stage').top),
        nearX: Math.round(bounds('.twilight-near').left), farX: Math.round(bounds('.twilight-far').left),
        whaleX: Math.round(bounds('.twilight-whale').left), whaleWidth: Math.round(bounds('.twilight-whale').width),
        whale: +css('.twilight-whale').opacity, wreck: +css('.twilight-wreck').opacity,
        wall: +css('.twilight-near').opacity, jellies: +css('.twilight-jellies').opacity,
        sunlight: +css('.twilight-rays').opacity, deep: +css('.twilight-indigo').opacity,
      }
    })
    await page.goto(url)
    await ready()
    const evidence = []
    for (const p of frames) {
      await seek(p)
      await page.waitForFunction(() => [...document.querySelectorAll('.twilight-water img')].every(img => img.complete && img.naturalWidth))
      await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('#process .gantt-bar-row:last-child .gantt-bar-content')).opacity) > .99)
      const current = await pose()
      assert.ok(Math.abs(current.stageY) <= 1, JSON.stringify(current))
      evidence.push(current)
      if (out) await page.screenshot({ path: join(out, key + '-' + Math.round(100 * p) + '.jpg'), quality: 85, scale: 'css' })
    }
    const [entry, walls, canyon, whale, wreck, exit] = evidence
    assert.ok(walls.nearX > entry.nearX && walls.farX < entry.farX)
    assert.ok(canyon.sunlight < entry.sunlight && whale.sunlight < canyon.sunlight && exit.sunlight === 0)
    assert.ok(canyon.whale === 0 && whale.whale > .8 && whale.whaleX < options.viewport.width / 2 && wreck.whale === 0)
    assert.ok(whale.whaleWidth >= .55 * options.viewport.width && whale.whaleWidth <= .8 * options.viewport.width)
    assert.ok(whale.wreck === 0 && wreck.wreck > .99 && wreck.jellies > .9 && exit.wall < .001)
    for (const [i, p] of [...frames.entries()].reverse()) {
      await seek(p)
      assert.deepEqual(await pose(), evidence[i])
    }
    if (engine === chromium) {
      await seek(.35)
      await page.mouse.wheel(0, 220)
      await page.waitForFunction(() => Number(document.querySelector('.twilight-water').dataset.depth) > .45)
      await page.mouse.wheel(0, -220)
      await page.waitForFunction(() => Math.abs(Number(document.querySelector('.twilight-water').dataset.depth) - .35) < .003)
    }
    await seek(.57)
    const resting = await pose()
    await page.waitForTimeout(400)
    assert.deepEqual(await pose(), resting)
    await page.reload()
    await ready()
    await page.waitForFunction(() => Math.abs(Number(document.querySelector('.twilight-water').dataset.depth) - .57) < .003)
    await seek(.85)
    const driftState = () => page.locator('.twilight-jellies img').evaluate(el => getComputedStyle(el).animationPlayState)
    assert.equal(await driftState(), 'running')
    await page.locator('#blog').evaluate(el => el.scrollIntoView({ behavior: 'instant' }))
    await page.waitForFunction(() => document.querySelector('.twilight-water').dataset.drifting === 'false')
    assert.equal(await driftState(), 'paused')
    await seek(.2)
    const layout = await section.evaluate(el => {
      const bars = [...el.querySelectorAll('.gantt-label')].map(label => {
        const box = label.getBoundingClientRect()
        const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
        return { label: label.textContent, readable: label.scrollWidth <= label.clientWidth + 1 &&
          box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight &&
          hit?.closest('button') === label.closest('button') }
      })
      return { overflow: document.documentElement.scrollWidth - innerWidth, bars }
    })
    assert.equal(layout.overflow, 0)
    assert.ok(layout.bars.length === 4 && layout.bars.every(b => b.readable), JSON.stringify(layout))

    // Sample the rendered page without screenshot or recording overhead.
    const sweep = async (count, legMs = 0) => section.evaluate((el, { count, legMs }) => new Promise(resolve => {
      const r = el.getBoundingClientRect(), start = scrollY + r.top, travel = r.height - document.documentElement.clientHeight
      let first, previous
      const times = []
      function tick(now) {
        first ??= now
        if (previous !== undefined) times.push(now - previous)
        previous = now
        const t = legMs ? Math.min(2, (now - first) / legMs) : 2 * times.length / count
        scrollTo({ top: start + travel * (1 - Math.abs(1 - t)), behavior: 'instant' })
        if (t < 2) requestAnimationFrame(tick)
        else resolve(times)
      }
      requestAnimationFrame(tick)
    }), { count, legMs })
    await sweep(60)
    const deltas = await sweep(240)
    const sorted = [...deltas].sort((a, b) => a - b)
    const performance = {
      frames: sorted.length,
      fps: +(1000 * sorted.length / sorted.reduce((a, b) => a + b, 0)).toFixed(1),
      p95ms: +sorted[Math.ceil(.95 * sorted.length) - 1].toFixed(1),
      over50ms: sorted.filter(v => v > 50).length,
    }
    if (out && engine === chromium) {
      await page.screencast.start({ path: join(out, 'descent-return.webm'), size: { width: 1152, height: 720 } })
      await sweep(0, 8500)
      await page.screencast.stop()
    }
    await seek(.85)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await section.evaluate(el => el.scrollIntoView({ behavior: 'instant' }))
    await page.waitForFunction(() => document.querySelector('.twilight-water').dataset.depth === 'still')
    assert.equal(await page.locator('.twilight-jellies img').evaluate(el => getComputedStyle(el).animationName), 'none')
    const jumps = ['WebTsglxt', 'ReadFree', 'Nexus', 'Codeville']
    for (const [index, name] of jumps.entries()) {
      const button = section.getByRole('button', { name: new RegExp(name) })
      await button.focus()
      await page.keyboard.press('Enter')
      const target = name === 'Codeville' ? '#world' : '#apps'
      await page.waitForFunction(sel => Math.abs(document.querySelector(sel).getBoundingClientRect().top) < 120, target)
      if (index < 3) assert.match(await page.locator('#apps [aria-selected="true"]').innerText(), new RegExp(name, 'i'))
    }
    const known = errors.filter(e => engine === webkit && e === 'WebGL: context lost.')
    assert.ok(known.length <= 2)
    assert.deepEqual(errors.filter(e => !known.includes(e)), [])
    const result = { key, browser: browser.version(), viewport: options.viewport, frames, evidence, layout, performance, errors, jumps,
      passed: ['six poses', 'reverse equivalence', 'stationary whale', 'reload', 'offscreen pause', 'reduced motion', 'keyboard navigation'] }
    if (out) await writeFile(join(out, key + '.json'), JSON.stringify(result, null, 2) + '\n')
    console.log('PASS', key, performance)
  } finally { await browser.close() }
}
