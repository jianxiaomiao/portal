import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const base = process.env.PHASE_THREE_URL || 'http://127.0.0.1:4652/'
const out = process.env.CAPTURE_DIR || 'reports/phase-3'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const results = [],
  errors = []
const seasons = ['spring', 'summer', 'autumn', 'winter'],
  skies = ['clear', 'rain', 'snow', 'fog', 'wind']
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
      isMobile: width === 390,
      hasTouch: width === 390,
      deviceScaleFactor: 1,
    })
    page.setDefaultTimeout(60000)
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
    })
    await page.goto(base + '?inspect')
    await page.waitForFunction(
      () => window.__cv?.owner().neighborhood && document.querySelector('.ot-track:not(.drafting)'),
    )
    assert.equal(await page.getByRole('button', { name: '环境' }).count(), 0)
    await page.getByRole('button', { name: '自由漫游', exact: true }).click()
    const trigger = page.getByRole('button', { name: '环境' })
    const panel = page.getByRole('region', { name: '小镇环境' })
    const check = panel.getByRole('checkbox', {name:'同步本地时间与季节'})
    await check.check()
    const local = await page.evaluate(() => ({
      h: new Date().getHours(),
      m: new Date().getMonth(),
      state: window.WorldState.state,
    }))
    assert.equal(
      local.state.timeOfDay,
      local.h < 6 || local.h >= 20 ? 'night' : local.h >= 17 ? 'dusk' : 'day',
    )
    assert.equal(
      local.state.season,
      local.m < 2 || local.m === 11 ? 'winter' : local.m < 5 ? 'spring' : local.m < 8 ? 'summer' : 'autumn',
    )
    await panel.getByRole('button', { name: '秋', exact: true }).click()
    assert.equal(await check.isChecked(), false)
    await panel.getByRole('button', { name: '雨', exact: true }).click()
    await panel.getByRole('button', { name: '黄昏', exact: true }).click()
    await page.waitForFunction(() => window.__cv.owner().atmosphere.climate.night.value === 0.45)
    await page.screenshot({ path: out + '/panel-' + width + '.jpg', quality: 85 })
    await trigger.click()
    // Interrupt a running transition. Both the preceding value and the new starting value must match.
    const transition = await page.evaluate(async () => {
      const climate = window.__cv.owner().atmosphere.climate,
        world = window.WorldState
      world.set({ season: 'winter' })
      await new Promise((r) => setTimeout(r, 650))
      const before = climate.season.value.w
      world.set({ season: 'spring' })
      return [before, climate.season.value.w]
    })
    assert.ok(transition[0] > 0 && transition[0] < 1)
    assert.equal(transition[0], transition[1])
    const rows = []
    for (const season of seasons)
      for (const weather of skies)
        for (const timeOfDay of ['day', 'dusk', 'night']) {
          const patch = { season, weather, timeOfDay }
          const metrics = await page.evaluate(async (patch) => {
            const t = window.__cv.owner(),
              climate = t.atmosphere.climate
            window.WorldState.set(patch)
            const start = performance.now()
            const done = () => ['season', 'weather', 'light'].every((k) => climate[k].age >= 1.6)
            while (!done()) {
              if (performance.now() - start > 6000) throw Error('环境未收敛 ' + JSON.stringify(patch))
              await new Promise(requestAnimationFrame)
            }
            t.clouds.render(t.renderer, t.scene, t.rig.camera)
            const mini = document.createElement('canvas')
            mini.width = 64
            mini.height = 40
            const ctx = mini.getContext('2d')
            ctx.drawImage(t.canvas, 0, 0, 64, 40)
            const data = ctx.getImageData(0, 0, 64, 40).data
            let luma = 0,
              black = 0,
              white = 0
            for (let i = 0; i < data.length; i += 4) {
              const y = 0.213 * data[i] + 0.715 * data[i + 1] + 0.072 * data[i + 2]
              luma += y
              black += +(y < 9)
              white += +(y > 248)
            }
            return {
              luma: Math.round(luma / 2560),
              clipped: (black + white) / 2560,
              snow: climate.snowCover.value,
              fps: t.stats.snapshot().fps,
              calls: t.renderer.info.render.calls,
              particles: t.neighborhood.particles.mesh.visible,
            }
          }, patch)
          assert.ok(
            metrics.luma > 16 && metrics.luma < 245 && metrics.clipped < 0.2,
            JSON.stringify({ patch, metrics }),
          )
          if (weather === 'rain' || weather === 'snow') assert.equal(metrics.particles, true)
          if (season === 'winter') assert.ok(metrics.snow > 0.4)
          rows.push({ ...patch, ...metrics })
        }
    assert.equal(rows.length, 60)
    const performance = []
    for (const [season, weather, timeOfDay] of [
      ['summer', 'clear', 'day'],
      ['spring', 'rain', 'dusk'],
      ['winter', 'snow', 'night'],
      ['autumn', 'fog', 'day'],
    ]) {
      await page.evaluate((p) => window.WorldState.set(p), { season, weather, timeOfDay })
      await page.waitForTimeout(1750)
      const { fps, meanFrameMs, p95FrameMs, callsRange, gpu } = await page.evaluate(() =>
        window.__cv.sample(2000),
      )
      performance.push({ season, weather, timeOfDay, fps, meanFrameMs, p95FrameMs, callsRange, gpu })
    }
    await page.evaluate(() =>
      window.WorldState.set({ timeOfDay: 'night', season: 'winter', weather: 'snow' }),
    )
    await page.waitForTimeout(1750)
    const position = () => page.evaluate(() => window.__cv.rig().camera.position.toArray())
    const before = await position(),
      sample = page.evaluate(() => window.__cv.sample(2300))
    const x = Math.round(width * 0.58),
      y = 420
    const touch = width === 390 ? await page.context().newCDPSession(page) : null
    if (touch) await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    else {
      await page.mouse.move(x, y)
      await page.mouse.down()
    }
    for (let step = 1; step <= 32; step++) {
      const point = { x: x + step * 2, y: y - step }
      if (touch) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] })
      else await page.mouse.move(point.x, point.y)
      await page.waitForTimeout(45)
    }
    if (touch) await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    else await page.mouse.up()
    const orbit = await sample,
      after = await position()
    assert.ok(Math.hypot(...before.map((v, i) => v - after[i])) > 1, '漫游输入必须移动相机')
    await page.waitForFunction(() => window.__cv.owner().atmosphere.climate.night.value === 1)
    await page.getByRole('button', { name: '退出漫游' }).click()
    assert.equal(await page.evaluate(() => window.WorldState.state.timeOfDay), 'night')
    await page.getByRole('button', {name:'自由漫游',exact:true}).click()
    await trigger.click()
    await page.getByRole('button', {name:'恢复导览气候'}).click()
    await page.waitForFunction(() => window.WorldState.state.season === 'spring' && window.WorldState.state.timeOfDay === 'day')
    await page.getByRole('button', {name:'退出漫游'}).click()
    assert.equal(await trigger.count(), 0)
    results.push({ width, transition, rows, performance, orbit })
    await page.close()
    console.log(width + ' 视口通过 60 种组合')
    assert.deepEqual(errors, [])
  }
} finally {
  await browser.close()
  await writeFile(out + '/climate.json', JSON.stringify({ results, errors }, null, 2) + '\n')
}
