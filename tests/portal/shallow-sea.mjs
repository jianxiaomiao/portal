import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium, devices, webkit } from 'playwright'

const url = process.env.PORTAL_TEST_URL || 'http://127.0.0.1:49190/'
const out = process.env.SEA_EVIDENCE
if (out) await mkdir(out, { recursive: true })
const results = []

async function ready(page) {
  await page.locator('.preloader').waitFor({ state: 'detached', timeout: 90000 })
  await page.waitForFunction(() => !!document.querySelector('.water-column')?.style.getPropertyValue('--immersion'))
}
async function align(page, offset = 0) {
  await page.locator('#apps').evaluate((el, offset) => scrollTo({
    top: scrollY + el.getBoundingClientRect().top + offset, behavior: 'instant',
  }), offset)
  await page.locator('.coral-garden.swimming').waitFor()
}
async function actions(page) {
  const tabs = page.getByRole('tab')
  const names = await tabs.allTextContents()
  const report = []
  const context = page.context()
  // Exercise native target=_blank locally, including the requested destination.
  await context.route(/^https:\/\//, route => route.fulfill({ contentType: 'text/plain', body: 'link target' }))
  for (const [i, name] of names.entries()) {
    const tab = tabs.nth(i)
    await tab.click()
    assert.equal(await tab.getAttribute('aria-selected'), 'true')
    const shell = page.locator('.win-shell')
    const expand = shell.getByTitle('切换全屏')
    await expand.click()
    assert.ok(await shell.evaluate(el => el.classList.contains('is-expanded')))
    const reset = shell.getByTitle('重置演示状态')
    if (i === 0) {
      await shell.locator('.nx-rotate-btn').click()
      await shell.getByText('已轮换凭证', { exact: false }).waitFor()
      await reset.click()
      await shell.getByText('控制台状态已重置。').waitFor()
    } else if (i === 1) {
      await shell.locator('.fo-primary-btn').click()
      await shell.getByText(/幂等消费校验通过/).waitFor()
      await reset.click()
      await shell.getByText(/状态已重置，点击/).waitFor()
    } else if (i === 2) {
      await shell.locator('.nc-form input').fill('珊瑚花园试玩')
      await shell.locator('.nc-form button').click()
      await shell.getByText('珊瑚花园试玩', { exact: true }).first().waitFor()
      await reset.click()
      assert.equal(await shell.getByText('珊瑚花园试玩', { exact: true }).count(), 0)
    } else {
      const frame = page.frameLocator('.demo-iframe')
      const old = await page.locator('.demo-iframe').elementHandle()
      if (i === 3) {
        const field = frame.locator('input:not([type=hidden]):not([type=password])').first()
        const initial = await field.inputValue()
        await field.fill('Coral Garden')
        assert.equal(await field.inputValue(), 'Coral Garden')
        await reset.click()
        assert.equal(await field.inputValue(), initial)
      } else {
        await frame.getByText(/六阶段 Agent 与液态玻璃架构解析/).first().click()
        await frame.getByText('介绍一下 ReadFree 的液态玻璃界面和六阶段 Agent 状态机吧！', { exact: true }).waitFor()
        await reset.click()
        await frame.getByText('一个XiaoMiao摸鱼的小产物', { exact: true }).waitFor()
      }
      assert.ok(!(await old.evaluate(el => el.isConnected)))
    }
    await expand.click()
    assert.ok(!(await shell.evaluate(el => el.classList.contains('is-expanded'))))
    const links = shell.locator('.win-right a')
    const expected = [
      ['https://nexus.myxiaomiao.com/', 'Nexus'], ['https://flowops.myxiaomiao.com/', 'flowOps'],
      ['https://chat.myxiaomiao.com/', 'newCrisp'], [null, 'WebTsglxt'], [null, 'Read'],
    ][i]
    const destinations = []
    for (const link of await links.all()) {
      const popup = page.waitForEvent('popup')
      await link.click()
      const opened = await popup
      await opened.waitForLoadState()
      destinations.push(opened.url())
      await opened.close()
    }
    assert.deepEqual(destinations, [expected[0], 'https://github.com/jianxiaomiao/' + expected[1]].filter(Boolean))
    report.push({ name: name.trim(), destinations })
  }
  return report
}

for (const [width, height, engine] of [[1440, 900, chromium], [375, 812, chromium], [768, 1024, chromium], [390, 844, webkit]]) {
  if (process.env.SEA_WIDTH && width !== Number(process.env.SEA_WIDTH)) continue
  // An optional dedicated Chrome session reports genuine tab visibility without
  // Playwright's default foreground/focus emulation.
  const realTabs = width === 1440 && process.env.SEA_CDP_URL
  const browser = realTabs
    ? await chromium.connectOverCDP(realTabs, { noDefaults: true })
    : await engine.launch(engine === chromium ? { channel: 'chrome' } : {})
  try {
    const context = realTabs ? browser.contexts()[0] : await browser.newContext({
      ...(width < 1000 ? devices['iPhone 13'] : {}), viewport: { width, height }, deviceScaleFactor: 1,
    })
    const page = realTabs ? context.pages()[0] : await context.newPage()
    if (realTabs) await page.setViewportSize({ width, height })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await ready(page)
    await align(page)
    const sea = page.locator('.coral-garden')
    await page.waitForFunction(() => [...document.querySelectorAll('.coral-garden img')].every(i => i.complete && i.naturalWidth))
    const pose = () => sea.evaluate(el => ({
      y: scrollY, depth: +el.querySelector('.water-column').style.getPropertyValue('--immersion'),
      x: [...el.querySelectorAll('.sunlit, .return')].map(e => e.getBoundingClientRect().x),
    }))
    const a = await pose()
    await page.waitForTimeout(280)
    const b = await pose()
    assert.equal(a.y, b.y)
    assert.equal(a.depth, b.depth)
    assert.ok(b.x[0] > a.x[0] && b.x[1] < a.x[1])
    const layout = await page.evaluate(() => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect()
      const visible = selector => [...document.querySelectorAll(selector)].filter(el => el.getClientRects().length).length
      const bar = rect('.win-bar')
      return {
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        entryGap: rect('#apps').top - rect('.tide-scene').bottom,
        exitGap: rect('#process').top - rect('#apps').bottom,
        schools: visible('.sunlit, .return, .distant'), bubbles: visible('.bubbles i'),
        toolbarHit: !!document.elementFromPoint(bar.x + bar.width / 2, bar.y + bar.height / 2)?.closest('.win-bar'),
        decorationHit: getComputedStyle(document.querySelector('.coral-garden')).pointerEvents,
      }
    })
    assert.equal(layout.overflow, 0)
    assert.ok(Math.abs(layout.entryGap) <= 1 && Math.abs(layout.exitGap) <= 1 && layout.toolbarHit)
    assert.equal(layout.decorationHit, 'none')
    assert.equal(layout.schools, width <= 800 ? 2 : 3)
    const saved = await pose()
    await align(page, 200)
    await page.waitForFunction(d => +document.querySelector('.water-column').style.getPropertyValue('--immersion') > d, saved.depth)
    await align(page)
    await page.waitForFunction(d => Math.abs(+document.querySelector('.water-column').style.getPropertyValue('--immersion') - d) < .002, saved.depth)
    const beforeReload = await pose()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await ready(page)
    await page.waitForFunction(y => Math.abs(scrollY - y) < 3, beforeReload.y, { timeout: 8000 }).catch(async error => {
      throw new Error(JSON.stringify({ width, beforeReload, afterReload: await pose(), history: await page.evaluate(() => history.state?.townScrollY) }), { cause: error })
    })
    for (const end of ['bottom', 'top']) {
      await page.evaluate(end => scrollTo({ top: end === 'top' ? 0 : document.body.scrollHeight, behavior: 'instant' }), end)
      await page.waitForFunction(() => !document.querySelector('.coral-garden').classList.contains('swimming'))
      const times = () => sea.evaluate(el => el.getAnimations({ subtree: true }).map(a => [a.playState, a.currentTime]))
      await page.waitForTimeout(90)
      const paused = await times()
      assert.ok(paused.length && paused.every(([state]) => state === 'paused'))
      await page.waitForTimeout(160)
      assert.deepEqual(await times(), paused)
      await align(page)
    }
    let tabVisibility
    if (realTabs) {
      const read = () => sea.evaluate(el => ({
        visibility: document.visibilityState,
        running: el.getAnimations({ subtree: true }).filter(a => a.playState === 'running').length,
        time: el.querySelector('.sunlit').getAnimations()[0].currentTime,
      }))
      const client = await context.newCDPSession(page)
      const { targetId } = await client.send('Target.createTarget', { url: 'about:blank', newWindow: false })
      await client.send('Target.activateTarget', { targetId })
      // Timers in the background document can be suspended by Chrome itself.
      await new Promise(resolve => setTimeout(resolve, 900))
      const hidden = await read()
      await new Promise(resolve => setTimeout(resolve, 1100))
      assert.deepEqual(await read(), hidden)
      assert.equal(hidden.visibility, 'hidden')
      assert.equal(hidden.running, 0)
      await page.bringToFront()
      await client.send('Target.closeTarget', { targetId })
      await client.detach()
      await page.waitForFunction(() => document.visibilityState === 'visible' && document.querySelector('.coral-garden').classList.contains('swimming'))
      await page.waitForTimeout(400)
      const resumed = await read()
      assert.ok(resumed.running && resumed.time > hidden.time)
      tabVisibility = { hidden, resumed }
    }
    const interaction = width === 1440 ? await actions(page) : undefined
    await align(page)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => document.querySelector('.coral-garden').getAnimations({ subtree: true }).length === 0)
    const staticPose = await pose()
    await align(page, 160)
    assert.deepEqual((await pose()).x, staticPose.x)
    assert.equal((await pose()).depth, .5)
    assert.deepEqual(errors, [])
    const row = { width, height, engine: engine.name(), version: browser.version(), reloadY: beforeReload.y, layout, interaction, tabVisibility, errors }
    results.push(row)
    console.log('PASS', width, layout)
  } finally { await browser.close() }
}
if (out) await writeFile(join(out, 'checks.json'), JSON.stringify(results, null, 2) + '\n')
