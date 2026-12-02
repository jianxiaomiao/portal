import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium, devices, webkit } from 'playwright'

const url = process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4192/'
const output = process.env.SEA_EVIDENCE || 'reports/deep-sea'
await mkdir(output, { recursive: true })
const results = []
for (const [engine, width, height] of [[chromium, 1440, 900], [chromium, 375, 812], [webkit, 390, 844]]) {
  if (process.env.SEA_WIDTH && width !== Number(process.env.SEA_WIDTH)) continue
  const browser = await engine.launch(engine === chromium ? { channel: 'chrome' } : {})
  try {
    const context = await browser.newContext({ ...(width < 700 ? devices['iPhone 13'] : {}), viewport: { width, height }, deviceScaleFactor: 1 })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    const scene = page.locator('.deep-sea')
    const column = scene.locator('.water-column')
    const tags = page.getByRole('group', { name: '博客分类' })
    const ready = () => page.locator('.preloader').waitFor({ state: 'detached', timeout: 90000 })
    const seek = async depth => {
      await scene.evaluate((el, d) => {
        const r = el.getBoundingClientRect()
        scrollTo({ top: scrollY + r.top + d * (r.height - document.documentElement.clientHeight), behavior: 'instant' })
      }, depth)
      await page.waitForFunction(d => Math.abs(+document.querySelector('.deep-sea').style.getPropertyValue('--depth') - d) < .003, depth)
    }
    const state = () => scene.evaluate(el => ({
      depth: +el.style.getPropertyValue('--depth'),
      running: el.dataset.running,
      animals: [...el.querySelectorAll('.animal:not([hidden])')].map(a => [...a.classList].find(name => name !== 'animal')),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      stageTop: el.firstElementChild.getBoundingClientRect().top,
    }))
    const shot = name => page.screenshot({ path: output + '/' + width + '-' + name + '.jpg', quality: 88, timeout: 20000 })
    await ready()
    await seek(0)
    await page.waitForFunction(() => document.querySelector('.deep-sea').dataset.running === 'true')
    await page.waitForTimeout(9500)
    await shot('shelf')
    const route = []
    for (const d of [.16, .32, .48, .70, .99, .70, .48, .32, .16]) {
      await seek(d)
      const s = await state()
      assert.ok(s.animals.length < 5 && s.overflow <= 1 && Math.abs(s.stageTop) < 2, JSON.stringify(s))
      if (d === .99) assert.equal(s.animals.length, 0)
      route.push(s)
    }
    assert.deepEqual(route.map(s => s.animals), route.map(s => s.animals).reverse())
    const emitters = []
    if (width === 1440) {
      for (const depth of [0, .48, .70]) {
        await seek(depth)
        const samples = await scene.evaluate(async el => {
          const samples = []
          const deadline = name => new Promise((_, reject) => setTimeout(() => reject(Error('PNG decode timed out: ' + name)), 5000))
          for (const animal of el.querySelectorAll('.animal:not([hidden])')) {
            const img = animal.querySelector('img')
            await Promise.race([img.decode(), deadline(animal.className)])
            const canvas = document.createElement('canvas')
            canvas.width = img.naturalWidth
            canvas.height = img.naturalHeight
            const ctx = canvas.getContext('2d', { willReadFrequently: true })
            ctx.drawImage(img, 0, 0)
            for (const light of animal.querySelectorAll('.organ')) {
              const x = Math.floor(parseFloat(light.style.left) / 100 * canvas.width)
              const y = Math.floor(parseFloat(light.style.top) / 100 * canvas.height)
              samples.push({ animal: [...animal.classList].find(name => name !== 'animal'), x, y, rgba: [...ctx.getImageData(x, y, 1, 1).data] })
            }
          }
          return samples
        })
        emitters.push(...samples)
      }
      await page.waitForFunction(() => {
        const swimmer = document.querySelector('.dragon .swimmer')
        const r = swimmer.getBoundingClientRect(), edge = document.querySelector('.journal-stack').getBoundingClientRect().right
        const snout = r.left + .07 * r.width
        return +getComputedStyle(swimmer).opacity > .6 && snout > edge + 6 && snout < innerWidth - 62
      }, undefined, { timeout: 52000 })
      await shot('dragon')
      assert.ok(emitters.every(e => e.rgba[3] >= 180), JSON.stringify(emitters))
      await seek(0)
      const timing = await scene.locator('.angler').evaluate(el => {
        const cycle = el.querySelector('.swimmer').getAnimations()[0]
        const body = el.querySelector('img').getAnimations()[0]
        const readAt = time => {
          for (const animation of [cycle, body]) { animation.pause(); animation.currentTime = time }
          return [el.querySelector('.swimmer'), el.querySelector('img')].map(node => +getComputedStyle(node).opacity)
        }
        const data = [readAt(3000), readAt(12000), readAt(43999)]
        for (const animation of [cycle, body]) animation.play()
        return data
      })
      assert.ok(timing[0][0] > .8 && timing[0][1] === 0 && timing[1][1] > .9 && timing[2][0] === 0, JSON.stringify(timing))
    }
    console.log('Depth and light checks', width)
    await seek(.48)
    await page.waitForTimeout(600)
    const still = () => page.screenshot({ clip: { x: Math.round(width * .4), y: Math.round(height * .45), width: 120, height: 85 } })
    assert.ok(await page.evaluate(() => !!document.elementFromPoint(innerWidth * .45, innerHeight * .49)?.closest('.folder-paper')))
    const paper = await still()
    const pose = () => column.locator('.squid .swimmer').evaluate(el => getComputedStyle(el).transform)
    const before = await pose()
    await page.waitForTimeout(800)
    assert.notEqual(await pose(), before)
    assert.deepEqual(await still(), paper)
    if (width === 1440) await shot('reading')
    await seek(.99)
    if (width === 1440) await shot('abyss')
    await seek(.48)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await ready()
    await page.waitForFunction(() => Math.abs(+document.querySelector('.deep-sea').style.getPropertyValue('--depth') - .48) < .008)
    const fullHeight = await scene.evaluate(el => el.offsetHeight)
    for (const tag of ['动效与视觉', 'AI Agent', '三维与渲染', '系统设计']) {
      await seek(0)
      await tags.getByRole('button', { name: tag, exact: true }).click()
      assert.equal(await page.locator('.blog-row').count(), 1)
      assert.equal(await page.locator('.blog-row').getAttribute('data-tag'), tag)
      assert.ok(await scene.evaluate(el => el.offsetHeight) < fullHeight)
      await seek(.68)
      assert.ok((await state()).animals.includes('dragon'))
    }
    if (width === 1440) {
      await page.setViewportSize({ width, height: 1600 })
      await page.waitForFunction(() => document.querySelector('.deep-sea').offsetHeight >= innerHeight * 1.24)
      await seek(.5)
      assert.ok(Math.abs((await state()).stageTop) < 2)
      await page.setViewportSize({ width, height })
    }
    await seek(0)
    await tags.getByRole('button', { name: '全部' }).click()
    assert.equal(await page.locator('.blog-row').count(), 4)
    await seek(.12)
    const beforeResize = await state()
    await page.locator('.folder-article').first().evaluate(el => { el.style.paddingBottom = '320px' })
    await page.waitForFunction(previous => {
      const el = document.querySelector('.deep-sea'), r = el.getBoundingClientRect()
      const expected = -r.top / (r.height - document.documentElement.clientHeight)
      const value = +el.style.getPropertyValue('--depth')
      return value < previous && Math.abs(value - expected) < .001
    }, beforeResize.depth)
    await page.locator('.folder-article').first().evaluate(el => el.style.removeProperty('padding-bottom'))

    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForFunction(() => document.querySelector('.deep-sea').dataset.running === 'false')
    const paused = () => scene.locator('.marine-snow i').evaluate(el => el.getAnimations()[0].currentTime)
    await page.waitForTimeout(100)
    const stopped = await paused()
    await page.waitForTimeout(200)
    assert.equal(await paused(), stopped)

    await seek(.48)
    if (width === 375) {
      const cdp = await page.context().newCDPSession(page)
      const swipe = async (from, to) => {
        const points = y => [{ x: 175, y }]
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(from) })
        for (let i = 1; i <= 10; i++) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(from + (to - from) * i / 10) })
          await page.evaluate(() => new Promise(requestAnimationFrame))
        }
        await page.waitForTimeout(160)
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      }
      await swipe(540, 300)
      const forward = (await state()).depth
      assert.ok(forward > .48)
      await swipe(300, 540)
      assert.ok((await state()).depth < forward)
      await cdp.detach()
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => !document.querySelector('.deep-sea').getAnimations({ subtree: true }).length)
    await seek(0)
    await page.locator('.folder-jump').first().click()
    await page.waitForFunction(() => Math.abs(document.querySelector('#apps').getBoundingClientRect().top) < 100)
    assert.deepEqual(errors, [])
    results.push({ engine: engine.name(), version: browser.version(), width, height, route, emitters, errors,
      checks: ['reading-paper-pixel-match', 'swimmer-advances', 'four-filters', 'article-resize', 'reload',
        'offscreen-clock-stopped', 'zero-reduced-motion-animations', 'related-demo-navigation',
        ...(width === 375 ? ['touch-forward-reverse'] : [])] })
    console.log('PASS', width, engine.name())
    await writeFile(output + '/checks.json', JSON.stringify(results, null, 2) + '\n')
  } finally { await browser.close() }
}
