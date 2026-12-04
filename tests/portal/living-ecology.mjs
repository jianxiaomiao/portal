import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const url = process.env.PHASE_TWO_URL || 'http://127.0.0.1:4642/'
const out = process.env.CAPTURE_DIR || 'reports/phase-2'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const results = [],
  errors = []
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
      isMobile: width === 390,
      hasTouch: width === 390,
    })
    page.setDefaultTimeout(90000)
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
    })
    await page.goto(url + '?inspect', { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(
      () => window.__cv?.owner().neighborhood && document.querySelector('.ot-track:not(.drafting)'),
    )
    const ecology = await page.evaluate(() => {
      const n = window.__cv.owner().neighborhood
      const { fish, shadows } = n.river,
        min = [Infinity, Infinity],
        max = [-Infinity, -Infinity]
      let shadowError = 0
      for (let frame = 0; frame <= 1200; frame++) {
        n.river.update(frame * 0.11)
        for (let i = 0; i < fish.count; i++) {
          const off = i * 16,
            m = fish.instanceMatrix.array,
            s = shadows.instanceMatrix.array,
            x = m[off + 12],
            z = m[off + 14]
          min[0] = Math.min(min[0], x)
          max[0] = Math.max(max[0], x)
          min[1] = Math.min(min[1], z)
          max[1] = Math.max(max[1], z)
          shadowError = Math.max(
            shadowError,
            Math.abs(s[off + 12] - x - 0.17),
            Math.abs(s[off + 14] - z - 0.085),
            Math.abs(s[off + 13] + 0.564),
          )
        }
      }
      const paceRange = [Infinity, 0]
      for (let step = 0; step < 850; step++) {
        n.update(0.08, true)
        paceRange[0] = Math.min(paceRange[0], ...n.pace)
        paceRange[1] = Math.max(paceRange[1], ...n.pace)
      }
      const states = new Set()
      for (let tick = 0; tick < 3500; tick++)
        for (const person of n.people) {
          person.step(0.1)
          states.add(person.state)
        }
      return {
        fish: fish.count,
        min,
        max,
        shadowError,
        states: [...states].sort(),
        hands: n.hands.length,
        windows: n.group.getObjectByName('Village.window').count,
        bulbs: n.group.getObjectByName('Village.bulb').count,
        crops: n.district.crops.count,
        marketHooks: n.district.restoreAwnings.length,
        paceRange,
      }
    })
    assert.ok(ecology.min[0] > -23.6 && ecology.max[0] < -19.7 && ecology.min[1] > -10.8 && ecology.max[1] < 11)
    assert.ok(ecology.shadowError < 0.00001)
    assert.deepEqual(ecology.states, ['pause', 'sit', 'walk'])
    assert.deepEqual(ecology.paceRange, [0.72, 1])
    assert.equal(ecology.windows, 8)
    assert.equal(ecology.bulbs, 16)
    assert.equal(ecology.marketHooks, 2)
    assert.equal(ecology.hands, width === 390 ? 5 : 7)
    if(width===390)await page.getByRole('button',{name:'选择导览站点'}).click()
    await page.getByRole('button', { name: '个人工作室 · 入夜', exact: true }).click()
    await page.waitForFunction(() => {
      const n = window.__cv.owner().neighborhood
      return (
        document.querySelector('.ot-track').dataset.stop === 'ST' &&
        n.lights.group.visible &&
        n.district.night.value === 1 &&
        n.district.bulbMaterial.emissiveIntensity > 1
      )
    })
    if(width===390)await page.getByRole('button',{name:'选择导览站点'}).click()
    await page.getByRole('button', { name: '工作室室内 · 案头藏书', exact: true }).click()
    await page.locator('.ot-track[data-stop="ST-inside"]').waitFor()
    await page.waitForTimeout(800)
    const badge = await page.locator('.ot-brand').evaluate((el) => getComputedStyle(el).backgroundColor)
    assert.equal(badge, 'rgba(16, 33, 43, 0.72)')
    await page.screenshot({ path: out + '/studio-' + width + '.jpg', quality: 90 })
    await page.getByRole('button', { name: /翻开.*不可见之境/ }).click()
    await page.locator('[data-register-chapter][aria-current="step"]').waitFor({ state: 'attached' })
    await page.waitForFunction(() => !document.querySelector('[data-book-role="wide"]').hidden)
    const gap = await page.evaluate(() => {
      const back = document.querySelector('.ot-book-back').getBoundingClientRect()
      const tool = document.querySelector('.unseen-book-root .tools').getBoundingClientRect()
      return tool.left - back.right
    })
    assert.ok(gap >= 8)
    if (width === 390) assert.equal(await page.locator('.unseen-book-root header .brand').isVisible(), false)
    await page.screenshot({ path: out + '/book-' + width + '.jpg', quality: 90 })
    await page.getByRole('button', { name: '← 合书返回工作室', exact: true }).click()
    await page.locator('.ot-town-layer:not([inert])').waitFor()
    if(width===390)await page.getByRole('button',{name:'选择导览站点'}).click()
    await page.getByRole('button', { name: 'NewCrisp 通信邮局', exact: true }).click()
    await page.locator('.trial-label').waitFor()
    // Nightfall fades for 1.6 s; the hotspot can become interactive during that fade.
    await page.waitForFunction(() =>
      window.WorldState.state.timeOfDay === 'day' && !window.__cv.owner().neighborhood.lights.group.visible,
      undefined, { timeout: 3500 })

    results.push({ width, ...ecology, bookGap: gap, badge })
    if (width === 1440) {
      // Use the actual district observation shots; crop to the renderer so the details are legible.
      await page.goto(url + 'explore/?inspect&view=quay')
      await page.waitForFunction(() => window.__cv?.owner().neighborhood && !window.__cv.rig().moving)
      await page.locator('.preloader').waitFor({ state: 'detached' })
      const canvas = page.locator('[data-map]')
      for (const [view, theme] of [
        ['quay', 'day'],
        ['residential', 'day'],
        ['residential', 'night'],
        ['market', 'day'],
        ['market', 'night'],
        ['plan', 'day'],
      ]) {
        await page.evaluate(
          ([view, theme]) => {
            window.WorldState.set({ timeOfDay: theme })
            window.__cv.rig().go(view)
          },
          [view, theme],
        )
        await page.waitForFunction(() => !window.__cv.rig().moving)
        if (theme === 'night')
          await page.waitForFunction(() => window.__cv.owner().neighborhood.district.nightAge.value >= 5)
        await canvas.screenshot({ path: out + '/' + view + '-' + theme + '.jpg', quality: 93 })
        if (view === 'quay') {
          // Use free-camera zoom to inspect a shoal away from the bridge deck.
          await page.evaluate(() => {
            const t = window.__cv.owner(),
              rig = t.rig,
              n = t.neighborhood
            const m = n.river.fish.instanceMatrix.array
            let best = 0
            for (let i = 1; i < n.river.fish.count; i++)
              if (Math.abs(m[16 * i + 14] + 3.5) < Math.abs(m[16 * best + 14] + 3.5)) best = i
            const offset = rig.camera.position.clone().set(1.8, 14, 2)
            rig.controls.target.set(m[16 * best + 12], -0.39, m[16 * best + 14])
            rig.camera.position.copy(rig.controls.target).add(offset)
            rig.camera.zoom = 2.35
            rig.camera.updateProjectionMatrix()
            rig.controls.update()
          })
          await canvas.screenshot({ path: out + '/fish-detail.jpg', quality: 94 })
          const shadowPixels = await page.evaluate(async () => {
            const t = window.__cv.owner(),
              n = t.neighborhood
            function render(visible) {
              n.river.shadows.visible = visible
              t.clouds.render(t.renderer, t.scene, t.rig.camera)
              return t.renderer.domElement.toDataURL()
            }
            const before = render(false),
              after = render(true)
            async function pixels(url) {
              const img = new Image()
              img.src = url
              await img.decode()
              const c = document.createElement('canvas')
              c.width = img.width
              c.height = img.height
              const ctx = c.getContext('2d')
              ctx.drawImage(img, 0, 0)
              return ctx.getImageData(0, 0, c.width, c.height).data
            }
            const [a, b] = await Promise.all([pixels(before), pixels(after)])
            let changed = 0
            for (let i = 0; i < a.length; i += 4)
              if (a[i] + a[i + 1] + a[i + 2] - b[i] - b[i + 1] - b[i + 2] > 12) changed++
            return changed
          })
          results.at(-1).shadowPixels = shadowPixels
          assert.ok(shadowPixels > 30, 'visible riverbed shadow pixels: ' + shadowPixels)
          const clip = await page.evaluate(async () => {
            const canvas = document.querySelector('canvas[data-map]')
            const stream = canvas.captureStream(24)
            const chunks = []
            const recorder = new MediaRecorder(stream, {
              mimeType: 'video/webm;codecs=vp8',
              videoBitsPerSecond: 2400000,
            })
            const saved = new Promise((resolve) => {
              recorder.onstop = async () => {
                const bytes = new Uint8Array(await new Blob(chunks).arrayBuffer())
                let binary = ''
                for (let i = 0; i < bytes.length; i += 8192)
                  binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
                resolve(btoa(binary))
              }
            })
            recorder.ondataavailable = (e) => chunks.push(e.data)
            recorder.start()
            await new Promise((resolve) => setTimeout(resolve, 4500))
            recorder.stop()
            stream.getTracks().forEach((t) => t.stop())
            return saved
          })
          await writeFile(out + '/quay.webm', Buffer.from(clip, 'base64'))
        }
      }
      await page.evaluate(() => {
        const rig = window.__cv.rig()
        rig.go('residential')
        rig.update(performance.now() + 2000)
        const offset = rig.camera.position.clone().sub(rig.controls.target)
        rig.controls.target.set(14, 0.35, -19.35)
        rig.camera.position.copy(rig.controls.target).add(offset)
        rig.camera.zoom = 1.45
        rig.camera.updateProjectionMatrix()
        rig.controls.update()
      })
      await canvas.screenshot({ path: out + '/allotment-day.jpg', quality: 92 })
      const disposal = await page.evaluate(() => {
        const town = window.__cv.owner(),
          n = town.neighborhood,
          mesh = n.river.fish
        let geo = 0,
          mat = 0,
          instance = 0
        mesh.geometry.addEventListener('dispose', () => geo++)
        mesh.material.addEventListener('dispose', () => mat++)
        mesh.addEventListener('dispose', () => instance++)
        town.dispose()
        return { geo, mat, instance, parent: !!n.group.parent }
      })
      assert.deepEqual(disposal, { geo: 1, mat: 1, instance: 1, parent: false })
    }
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  console.log(JSON.stringify({ results, errors }, null, 2))
  await writeFile(out + '/checks.json', JSON.stringify({ results, errors }, null, 2) + '\n')
}
