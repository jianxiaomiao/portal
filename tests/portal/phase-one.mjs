import { sampleContrast } from './contrast.mjs'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const output = process.env.CAPTURE_DIR
if (output) await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
      isMobile: width === 390, hasTouch: width === 390,
    })
    page.setDefaultTimeout(100_000)
    const errors = [], httpErrors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    page.on('response', response => { if (response.status() >= 400) httpErrors.push([response.status(), response.url()]) })
    let releaseModel
    const gate = new Promise(resolve => { releaseModel = resolve })
    await page.route('**/Town.glb', async route => { await gate; await route.continue() })
    const track = page.locator('.ot-track')
    const stop = id => page.locator('.ot-track[data-stop="' + id + '"]')
    const button = name => page.getByRole('button', { name, exact: true })
    const navigate = async(label,id)=>{
      if(width===390)await button('选择导览站点').click()
      await button(label).click()
      await page.locator('.ot-track[data-stop="'+id+'"][data-settled="true"]').waitFor()
    }
    const capture = async name => {
      await page.locator('.ot-type-block').evaluate(async el => {
        await Promise.allSettled(el.getAnimations({subtree:true}).map(animation => animation.finished))
      })
      if (output) await page.screenshot({ path: output + '/' + name + '-' + width + '.jpg', quality: 88 })
    }
    await page.goto(process.env.PORTAL_URL || 'http://127.0.0.1:4619/', {waitUntil:'domcontentloaded'})
    await page.locator('.ot-track:not(.drafting)').waitFor()
    if(width===1440)await button('NewCrisp 通信邮局').click()
    assert.equal(await track.getAttribute('data-stop'), 'home')
    assert.equal(await page.locator('.ot-title').getAttribute('aria-label'), 'Codeville.')
    await button('作品 ≡').click()
    await page.locator('.file-list button').filter({hasText:'FlowOps'}).click()
    await page.locator('.trial-card.flowops .project-summary').waitFor()
    assert.equal(await page.locator('.app').getAttribute('data-stage'), 'loading')
    releaseModel()
    await page.locator('.trial-card.flowops').waitFor()
    await page.locator('.ot-track[data-stop="FO"][data-settled="true"]').waitFor()
    await page.keyboard.press('Escape')
    await stop('FO').waitFor()
    await navigate('Nexus 科技研究所', 'NX')
    await navigate('NewCrisp 通信邮局', 'NC')
    const tag = page.locator('.trial-label')
    await tag.waitFor()
    const tagBox = await tag.boundingBox(), railBox = await page.locator('.ot-rail').boundingBox()
    const clearance = railBox.x - tagBox.x - tagBox.width
    if (width === 390) {
      assert.ok(clearance >= 10, '浮标与导轨间距 ' + clearance)
      assert.equal(await page.locator('.ot-brand i').isVisible(), false)
    }
    const contrast = {}
    async function checkContrast(selectors) {
      const ratios = await sampleContrast(page, selectors)
      for (const [selector, ratio] of Object.entries(ratios))
        assert.ok(ratio >= (selector === '.ot-title' ? 3 : 4.5), selector + ' 对比度 ' + ratio)
      return ratios
    }
    await capture('newcrisp')
    contrast.newcrisp = await checkContrast(['.ot-title','.ot-kicker','.ot-explore-cue'])
    await page.evaluate(() => {
      const world = window.WorldState
      const changes = []
      const off = world.subscribe(state => changes.push(state))
      world.set({timeOfDay:'dusk', season:'winter', weather:'snow', festival:'phase-one-check'})
      world.set({weather:'snow'})
      off()
      if (changes.length !== 1) throw Error('订阅次数错误')
    })
    await page.waitForSelector('.app[data-theme="dusk"]')
    await navigate('个人工作室 · 入夜', 'ST')
    const state = await page.evaluate(() => window.WorldState.state)
    assert.deepEqual(state, {timeOfDay:'night', season:'winter', weather:'snow', festival:'phase-one-check'})
    await page.evaluate(() => window.WorldState.set({festival:'none', weather:'clear', season:'summer'}))
    await navigate('工作室室内 · 案头藏书', 'ST-inside')
    await button('电脑热点').waitFor()
    await capture('studio')
    contrast.studio = await checkContrast(['.ot-title','.ot-kicker','.ot-inline-link:nth-last-child(3)','.ot-inline-link:last-child'])
    await button('作品 ≡').click()
    await page.locator('.file-list button').filter({hasText:'Nexus'}).click()
    assert.equal(await page.locator('.trial-card.nexus').count(), 0)
    await page.locator('.trial-card.nexus').waitFor()
    assert.equal(await track.getAttribute('data-stop'), 'NX')
    await page.keyboard.press('Escape')
    await stop('NX').waitFor()
    await navigate('工作室室内 · 案头藏书','ST-inside')
    const bookLink = page.getByRole('button', {name:/翻开.*不可见之境/})
    await bookLink.click()
    await page.locator('.ot-book-theater.is-open').waitFor()
    assert.ok(await page.locator('.ot-town-layer').evaluate(el => el.inert && el.getAttribute('aria-hidden') === 'true'))
    assert.equal(await button('电脑热点').count(), 0)
    await page.locator('[data-book-role="next"]').click()
    await page.getByRole('list', {name:'右页下角的五枚章节标记'}).waitFor({state:'attached'})
    const labels = await page.getByRole('list', {name:'右页下角的五枚章节标记'}).getByRole('img').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')))
    assert.equal(new Set(labels).size, 5)
    assert.ok(labels.every((label, i) => label.startsWith('第' + (i + 1) + '章 · ')))
    assert.match(await page.locator('.ot-book-theater').ariaSnapshot(), /无人回应的灯塔/)
    await capture('book')
    await button('← 合书返回工作室').click()
    await page.locator('.ot-town-layer:not([inert])').waitFor()
    assert.ok(await bookLink.evaluate(el => el === document.activeElement))
    assert.deepEqual(errors, [])
    assert.deepEqual(httpErrors, [])
    console.log(JSON.stringify({width, clearance, contrast, chapterLabels:labels, errors, httpErrors}))
    await page.close()
  }
} finally { await browser.close() }
