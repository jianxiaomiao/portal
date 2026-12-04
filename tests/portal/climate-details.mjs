import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
const out = 'reports/phase-3',
  base = process.env.PHASE_THREE_URL || 'http://127.0.0.1:4652/'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' }),
  errors = [],
  changes = {}
let disposed, ecology
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  await page.goto(base + 'explore/?inspect&view=home')
  await page.waitForFunction(
    () => window.__cv?.owner().neighborhood && !window.__cv.rig().moving,
    {},
    { timeout: 60000 },
  )
  async function shot(name, view, season, weather, timeOfDay, detail) {
    await page.evaluate(
      ({ view, season, weather, timeOfDay }) => {
        const town = window.__cv.owner()
        town.rig.go(view)
        window.WorldState.set({ season, weather, timeOfDay })
      },
      { view, season, weather, timeOfDay },
    )
    await page.waitForTimeout(2150)
    const { jpg, changed } = await page.evaluate((detail) => {
      const town = window.__cv.owner(),
        { rig, neighborhood: n } = town,
        c = town.atmosphere.climate
      function frame(x, y, z, offset, zoom) {
        rig.controls.target.set(x, y, z)
        rig.camera.position.set(x + offset[0], y + offset[1], z + offset[2])
        rig.camera.zoom = zoom
        rig.camera.updateProjectionMatrix()
        rig.controls.update()
      }
      const flue = n.particles.mesh.material.uniforms.flue.value
      if (detail === 'smoke') frame(-11.6, 3.7, -20.02, [2, 5, 10], 2.15)
      if (detail === 'studio') frame(flue.x, flue.y - 0.4, flue.z, [4, 4, 10], 1.8)
      if (detail === 'flies') frame(-21.48, -0.02, -1.85, [2, 11, 4], 2)
      if (detail === 'water' || detail === 'fish') {
        const m = n.river.fish.instanceMatrix.array
        // Follow one of the warm enamel fish away from the bridge deck.
        const i = [1, 5, 11]
          .filter((i) => i < n.river.fish.count)
          .sort((a, b) => Math.abs(Math.abs(m[a * 16 + 14]) - 4) - Math.abs(Math.abs(m[b * 16 + 14]) - 4))[0]
        frame(m[i * 16 + 12], -0.2, m[i * 16 + 14], [1.6, 14, 1.5], 2.25)
      }
      if (detail === 'umbrella') {
        const i = n.people.findIndex((p, i) => p.state === 'walk' && n.umbrellas.opens[i] > 0.65)
        if (i < 0) throw Error('未找到正撑伞行走的行人')
        const p = n.people[i]
        frame(p.x, 0.9, p.z, [2.1, 6.8, 4.2], 2.65)
      }
      const paint = () => town.clouds.render(town.renderer, town.scene, rig.camera)
      const read = () => {
        const canvas = document.createElement('canvas')
        canvas.width = town.canvas.width
        canvas.height = town.canvas.height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(town.canvas, 0, 0)
        return ctx.getImageData(0, 0, canvas.width, canvas.height).data
      }
      paint()
      const jpg = town.canvas.toDataURL('image/jpeg', 0.92).split(',')[1]
      if (!['smoke', 'studio', 'water', 'umbrella', 'flies'].includes(detail)) return { jpg }
      const before = read()
      // Hold camera, time and all other geometry still. Isolate each response in the framebuffer.
      if (detail === 'umbrella') n.umbrellas.mesh.visible = false
      else if (detail === 'water') c.rain.value = 0
      else n.particles.mesh.visible = false
      paint()
      const after = read()
      let changed = 0
      for (let i = 0; i < before.length; i += 4)
        if (
          Math.abs(before[i] - after[i]) +
            Math.abs(before[i + 1] - after[i + 1]) +
            Math.abs(before[i + 2] - after[i + 2]) >
          8
        )
          changed++
      if (detail === 'umbrella') n.umbrellas.mesh.visible = true
      else if (detail === 'water') c.rain.value = 1
      else n.particles.mesh.visible = true
      return { jpg, changed }
    }, detail)
    await writeFile(out + '/' + name + '.jpg', Buffer.from(jpg, 'base64'))
    if (changed !== undefined) {
      changes[name] = changed
      assert.ok(changed > (name === 'smoke' ? 350 : 10), name + ' ' + changed)
    }
  }
  for (const season of ['spring', 'summer', 'autumn', 'winter'])
    await shot(season, 'home', season, 'clear', 'day')
  await shot('snow', 'residential', 'winter', 'snow', 'dusk')
  await shot('smoke', 'residential', 'winter', 'clear', 'night', 'smoke')
  await shot('studio-flue', 'market', 'winter', 'clear', 'night', 'studio')
  await shot('rain-umbrella', 'quay', 'summer', 'rain', 'day', 'umbrella')
  await shot('quay-rain', 'quay', 'summer', 'rain', 'day', 'water')
  await shot('quay-fish', 'quay', 'summer', 'clear', 'day', 'fish')
  await shot('fireflies', 'quay', 'summer', 'clear', 'night', 'flies')
  await shot('market-night', 'market', 'summer', 'clear', 'night')
  await shot('fog', 'home', 'autumn', 'fog', 'day')
  await shot('wind', 'market', 'autumn', 'wind', 'dusk')
  await page.evaluate(() => {
    window.WorldState.set({ season: 'summer', weather: 'clear', timeOfDay: 'day' })
    window.__cv.rig().go('residential')
  })
  await page.waitForTimeout(1800)
  const clip = await page.evaluate(async () => {
    const stream = document.querySelector('[data-map]').captureStream(24)
    const recorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp8',
      videoBitsPerSecond: 1600000,
    })
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
      chunks = []
    const saved = new Promise((resolve) => {
      recorder.ondataavailable = (e) => chunks.push(e.data)
      recorder.onstop = () => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result.split(',')[1])
        reader.readAsDataURL(new Blob(chunks))
      }
    })
    recorder.start()
    await sleep(850)
    window.WorldState.set({ season: 'autumn', weather: 'wind', timeOfDay: 'dusk' })
    await sleep(2850)
    window.WorldState.set({ season: 'winter', weather: 'snow', timeOfDay: 'night' })
    await sleep(3800)
    recorder.stop()
    stream.getTracks().forEach((t) => t.stop())
    return saved
  })
  await writeFile(out + '/season-transition.webm', Buffer.from(clip, 'base64'))
  ecology = await page.evaluate(async () => {
    const town = window.__cv.owner(),
      n = town.neighborhood,
      climate = town.atmosphere.climate
    const Walker = n.people[0].constructor
    function benchTime(rain) {
      const walker = new Walker(0, 0.55, 0)
      const previous = n.people[0],
        previousRain = climate.rain.value
      n.people[0] = walker
      climate.rain.value = rain
      try {
        for (let i = 0; i < 600; i++) {
          n.update(0.05, true)
          if (walker.state === 'walk') return (i + 1) * 0.05
        }
      } finally {
        n.people[0] = previous
        climate.rain.value = previousRain
      }
    }
    // Verify pause retains visible weather and still permits a season transition.
    town.motion.mode = 'paused'
    await new Promise(requestAnimationFrame)
    const clock = climate.time.value
    window.WorldState.set({ season: 'spring', weather: 'rain' })
    await new Promise((r) => setTimeout(r, 1850))
    const frozen = climate.time.value === clock
    town.motion.mode = 'running'
    return {
      frozen,
      spring: climate.season.value.x,
      rain: climate.rain.value,
      clearBench: benchTime(0),
      rainBench: benchTime(1),
    }
  })
  assert.ok(
    ecology.frozen &&
      ecology.spring === 1 &&
      ecology.rain === 1 &&
      ecology.rainBench < ecology.clearBench / 4,
  )
  // Rebuilding the living layer must release its GPU resources and keep the current weather.
  disposed = await page.evaluate(async () => {
    const t = window.__cv.owner(),
      before = t.neighborhood,
      counts = [0, 0, 0, 0]
    const resources = [
      before.particles.mesh.geometry,
      before.particles.mesh.material,
      before.umbrellas.mesh.geometry,
      before.umbrellas.mesh.material,
    ]
    resources.forEach((v, i) => v.addEventListener('dispose', () => counts[i]++))
    t.setQuality('low')
    for (let i = 0; i < 180 && (!t.neighborhood || t.neighborhood === before); i++)
      await new Promise(requestAnimationFrame)
    return {
      counts,
      oldAttached: !!before.particles.mesh.parent,
      compact: t.neighborhood.people.length,
      weather: window.WorldState.state.weather,
    }
  })
  assert.deepEqual(disposed, { counts: [1, 1, 1, 1], oldAttached: false, compact: 5, weather: 'rain' })
  assert.deepEqual(errors, [])
  console.log(JSON.stringify({ changes, disposed }))
} finally {
  await browser.close()
  await writeFile(
    out + '/details.json',
    JSON.stringify({ changes, disposed, ecology, errors }, null, 2) + '\n',
  )
}
