import assert from 'node:assert/strict'
import { browser, select, url } from '../playground/browser.mjs'
import { actions as mechanical } from '../playground/phase-B.mjs'
import { actions as optics } from '../playground/phase-C.mjs'
import { actions as paper } from '../playground/phase-D.mjs'
import { actions as material } from '../playground/phase-E.mjs'

const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
page.setDefaultTimeout(15000)
const errors = [], artRequests = []
page.on('pageerror', e => errors.push(e.message))
page.on('request', r => {
  if (/\/(sky-voyage|coast|shallow-sea|abyss)\//.test(new URL(r.url()).pathname)) artRequests.push(r.url())
})
await page.addInitScript(() => {
  window.glContexts = []
  window.audioContexts = []
  const get = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function(type, ...options) {
    const gl = get.call(this, type, ...options)
    if (gl && /^webgl/.test(type) && !window.glContexts.includes(gl)) window.glContexts.push(gl)
    return gl
  }
  window.AudioContext = class extends AudioContext {
    constructor(...args) { super(...args); window.audioContexts.push(this) }
  }
})
async function station(id) {
  await page.locator('#' + id).evaluate(el => el.scrollIntoView({ behavior: 'instant' }))
}
async function checkSoftware() {
  const tabs = page.getByRole('tab')
  assert.equal(await tabs.count(), 5)
  await page.locator('.nx-primary-btn').first().click()
  await page.getByText('POST /v1/screenshots', { exact: false }).filter({hasText:'异步任务'}).last().waitFor()
  await tabs.nth(1).click()
  const count = await page.locator('.fo-titem').count()
  await page.locator('.fo-primary-btn').click()
  assert.equal(await page.locator('.fo-titem').count(), count + 1)
  await tabs.nth(2).click()
  await page.locator('.nc-form input').fill('海面测试')
  await page.locator('.nc-form button').click()
  await page.locator('.nc-center').getByText('海面测试', { exact:false }).last().waitFor()
  await tabs.nth(3).click()
  let frame = page.frameLocator('.demo-iframe')
  await frame.getByPlaceholder('请输入用户ID').fill('expedition')
  assert.equal(await frame.getByPlaceholder('请输入用户ID').inputValue(), 'expedition')
  await tabs.nth(4).click()
  frame = page.frameLocator('.demo-iframe')
  await page.getByTitle('切换全屏').click()
  assert.ok(await page.locator('.win-shell.is-expanded').isVisible())
  const session = frame.getByText(/六阶段 Agent 与液态玻璃架构解析/).first()
  await frame.getByText('一个XiaoMiao摸鱼的小产物', {exact:true}).waitFor()
  if (!(await session.isVisible())) await frame.getByTitle('折叠/展开工作区').click()
  await session.click()
  await frame.getByText('介绍一下 ReadFree 的液态玻璃界面和六阶段 Agent 状态机吧！', {exact:true}).waitFor()
  await page.getByTitle('重置演示状态').click()
  await frame.getByText('一个XiaoMiao摸鱼的小产物', {exact:true}).waitFor()
  await page.getByTitle('切换全屏').click()
}
try {
  await page.goto(url)
  await page.locator('.preloader').waitFor({ state: 'detached', timeout: 90000 })
  await page.locator('.cv-root [data-stage="ready"]').waitFor()
  await page.getByRole('button', {name:'跟随小车'}).click()
  await page.getByRole('button', {name:'返回总览',exact:true}).click()
  for (const [id,label] of [['world','ALT +120m'],['garden','0m'],['apps','-20m'],['process','-200m'],['blog','-1200m'],['lab','-4000m'],['benchmark','401 ATM']]) {
    await station(id)
    await page.waitForFunction(text=>document.querySelector('.depth-rail').innerText.includes(text), label)
  }
  await page.waitForFunction(()=>window.glContexts.length && window.glContexts.every(gl=>gl.isContextLost()))
  await station('garden')
  await page.locator('.bottle').click()
  await page.locator('dialog[open]').waitFor()
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('dialog[open]').count(),0)
  assert.ok(await page.locator('.bottle').evaluate(el=>el === document.activeElement))
  await checkSoftware()
  for (const [i, name] of ['WebTsglxt','ReadFree','Nexus','world'].entries()) {
    await page.locator('.gantt-bar').nth(i).click()
    if (name==='world') await page.waitForFunction(()=>scrollY<=1)
    else assert.equal((await page.getByRole('tab',{selected:true}).innerText()).trim(),name)
  }
  await station('blog')
  const total = await page.locator('.blog-row').count()
  for (const btn of (await page.locator('.blog-tag-btn').all()).slice(1)) {
    await btn.click()
    const tag = await btn.textContent()
    assert.ok(await page.locator('.blog-row').count())
    assert.ok(await page.locator('.blog-row').evaluateAll((els,tag)=>els.every(el=>el.dataset.tag===tag && el.querySelector('.passage-body')),tag))
  }
  await page.getByRole('button',{name:'全部',exact:true}).click()
  assert.equal(await page.locator('.blog-row').count(),total)
  await page.locator('.folder-jump').first().click()
  await page.waitForFunction(()=>Math.abs(document.querySelector('#apps').getBoundingClientRect().top)<2)
  await station('lab')
  await select(page,1)
  await page.locator('.postcard').click()
  assert.equal(await page.locator('.mark').count(),1)
  await page.getByLabel('下一件标本').click()
  await page.keyboard.press('ArrowLeft')
  assert.equal(await page.locator('.specimen-index select').inputValue(),'0')
  await select(page,2)
  await page.locator('.jitter-camera.phase-live').waitFor()
  await select(page,3)
  await page.locator('.scrub-slider input').press('End')
  assert.equal(await page.locator('.scrub-pct').innerText(),'100%')
  const actions={...mechanical,...optics,...paper,...material}
  for(let n=4;n<=11;n++){
    await select(page,n)
    await actions[n](page,0)
    console.log('PASS specimen',n)
  }
  await select(page,6)
  await page.locator('.lens-surface[data-mode="WebGL"]').waitFor()
  await station('benchmark')
  await page.waitForFunction(()=>window.glContexts.every(gl=>gl.isContextLost()))
  await station('lab')
  await select(page,5)
  await page.getByRole('button',{name:'开启声音'}).click()
  await page.waitForFunction(()=>window.audioContexts.at(-1)?.state==='running')
  await station('benchmark')
  await page.waitForFunction(()=>window.audioContexts.every(c=>c.state==='closed'))
  await page.locator('.ascend').click()
  await page.waitForFunction(()=>scrollY<=1)
  await page.locator('.cv-root [data-stage="ready"]').waitFor()
  assert.deepEqual(errors,[])
  assert.deepEqual(artRequests,[])
  console.log('PASS town round-trip, seven readings, bottle, five demos, four milestones, blog archive, eleven specimens and GPU/audio release', url)
} finally { await browser.close() }
