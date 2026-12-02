import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'

const version = process.argv[2]
assert.ok(['before', 'after'].includes(version), 'Choose before or after')
const out = process.env.TWILIGHT_MATERIAL_EVIDENCE || 'reports/twilight-depth-material'
const dir = join(out, version)
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'zh-CN' })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4195/')
  const ready = () => page.locator('.preloader').waitFor({ state: 'detached', timeout: 90000 })
  await ready()
  const bars = page.locator('#process .gantt-bar')
  const section = page.locator('#process')
  const depths = [0, .25, .5, .75, 1]
  const positions = await section.evaluate(el => {
    const r = el.getBoundingClientRect()
    return { start: r.top + scrollY, span: r.height - document.documentElement.clientHeight }
  })
  async function seek(depth) {
    await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), positions.start + positions.span * depth)
    await page.waitForFunction(d => Math.abs(Number(document.querySelector('.twilight-water').dataset.depth) - d) < .001, depth)
  }
  function sample() {
    return bars.evaluateAll(elements => {
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
      function rgb(color) {
        ctx.fillStyle = color
        ctx.fillRect(0, 0, 1, 1)
        return Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3)
      }
      function surface(element) {
        const base = getComputedStyle(element)
        const layer = getComputedStyle(element, '::after')
        const entry = rgb(base.backgroundColor)
        if (layer.content === 'none') return { color: entry, rim: base.boxShadow }
        const deep = rgb(layer.backgroundColor)
        const depth = Number(layer.opacity)
        return {
          color: entry.map((value, i) => Math.round(value + (deep[i] - value) * depth)),
          rim: [base.boxShadow, layer.boxShadow, depth],
        }
      }
      function luminance(rgb) {
        const linear = rgb.map(n => n / 255).map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4)
        return .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2]
      }
      return elements.map(button => {
        const rect = button.getBoundingClientRect()
        const fill = surface(button.querySelector('.gantt-bar-fill'))
        const text = rgb(getComputedStyle(button.querySelector('.gantt-label')).color)
        const bg = fill.color
        const l = [luminance(text), luminance(bg)].sort((a,b) => a-b)
        const css = getComputedStyle(button)
        return {
          label: button.innerText.trim(), box: [rect.x, rect.y, rect.width, rect.height],
          text, bg, contrast: +((l[1]+.05)/(l[0]+.05)).toFixed(3),
          dot: surface(button.querySelector('.gantt-dot')).color,
          surface: fill.rim, arrow: +getComputedStyle(button.querySelector('.gantt-arrow')).opacity,
          opacity: +css.opacity, contentOpacity: +getComputedStyle(button.querySelector('.gantt-bar-content')).opacity,
          outline: css.outline, keyboard: button.matches(':focus-visible'),
        }
      })
    })
  }
  const shot = name => page.screenshot({ path: join(dir, name + '.png') })
  const save = (name, data) => writeFile(join(dir, name+'.json'), JSON.stringify(data, null, 2)+'\n')
  await page.mouse.move(4,4)
  await seek(0)
  await page.waitForFunction(() => [...document.querySelectorAll('.twilight-water img')].every(el => el.complete && el.naturalWidth))
  await page.waitForTimeout(1250)
  const stops = []
  for (const d of depths) {
    await seek(d)
    stops.push(await sample())
    await shot('depth-'+Math.round(d*100))
  }
  await save('stops', stops)
  if (version === 'after') {
    const before = JSON.parse(await readFile(join(out, 'before/stops.json'), 'utf8'))
    const colors = rows => rows.map(({text,bg,dot,surface}) => ({text,bg,dot,surface}))
    function checkContrast(rows) {
      for (const row of rows) {
        assert.equal(row.opacity, 1)
        assert.equal(row.contentOpacity, 1)
        assert.ok(row.contrast >= 4.5, JSON.stringify(row))
      }
    }
    const interaction = []
    for (const [i,d] of depths.entries()) {
      assert.deepEqual(stops[i].map(r=>[r.label,r.box]),before[i].map(r=>[r.label,r.box]))
      assert.notDeepEqual(stops[i][0].bg,stops[i][3].bg)
      checkContrast(stops[i])
      if (i) {
        for (const row of [0,3]) {
          assert.ok(stops[i][row].bg.every((n,j) => n < stops[i-1][row].bg[j]))
        }
      }
      await seek(d)
      for (let index=0; index<4; index++) {
        await bars.nth(index).hover()
        await seek(d)
        await page.waitForTimeout(340)
        const hovered = await sample()
        checkContrast(hovered)
        assert.ok(hovered[index].arrow >= .9)
        assert.ok(hovered[index].bg.some((v,j) => v > stops[i][index].bg[j]))
        interaction.push({depth:d,state:'hover',index,rows:hovered})
        if (d===.5 && index===3) await shot('hover')
      }
      await page.mouse.move(4,4)
      // Start within the timeline so Shift+Tab reaches its first row at this depth.
      await bars.nth(1).evaluate(el => el.focus({ preventScroll: true }))
      await page.keyboard.press('Shift+Tab')
      for (let index=0; index<4; index++) {
        if (index > 0) await page.keyboard.press('Tab')
        await seek(d)
        await page.waitForTimeout(340)
        await page.waitForFunction(() => [...document.querySelectorAll('#process .gantt-bar-content')].every(el => Number(getComputedStyle(el).opacity) === 1))
        const focused = await sample()
        checkContrast(focused)
        assert.deepEqual(focused[index].bg, interaction.find(entry => entry.depth === d && entry.index === index && entry.state === 'hover').rows[index].bg)
        assert.ok(focused[index].keyboard && focused[index].arrow >= .9 && !focused[index].outline.includes('none'))
        interaction.push({depth:d,state:'keyboard',index,rows:focused})
        if (d===.5 && index===3) await shot('focus')
      }
      await page.evaluate(()=>document.activeElement.blur())
    }
    await save('interaction',interaction)
    for (const index of [4,3,2,1,0,4,1,3,0,2]) {
      await seek(depths[index])
      assert.deepEqual(colors(await sample()), colors(stops[index]))
    }
    await seek(.375)
    const midway = await sample()
    assert.ok(midway[0].bg.every((n,j) => n < stops[1][0].bg[j] && n > stops[2][0].bg[j]))
    await page.waitForTimeout(550)
    assert.deepEqual(colors(await sample()),colors(midway))
    await page.reload()
    await ready()
    await page.waitForFunction(() => Math.abs(Number(document.querySelector('.twilight-water').dataset.depth) - .375) < .001)
    assert.deepEqual(colors(await sample()),colors(midway))
    await page.emulateMedia({reducedMotion:'reduce'})
    await section.evaluate(el=>el.scrollIntoView({behavior:'instant'}))
    await page.waitForFunction(()=>document.querySelector('.twilight-water').dataset.depth==='still')
    await page.waitForTimeout(1100)
    const still = await sample()
    checkContrast(still)
    await page.mouse.wheel(0,140)
    await page.waitForTimeout(350)
    assert.deepEqual(colors(await sample()), colors(still))
    await save('restoration',{midway,still})
    await page.emulateMedia({reducedMotion:'no-preference'})
  }
  assert.deepEqual(errors,[])
  console.log('PASS desktop material',version)
} finally {await browser.close()}
