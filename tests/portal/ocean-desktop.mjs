import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { chromium, webkit } from 'playwright'

const url = process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4195/'
const output = process.env.OCEAN_EVIDENCE || 'reports/ocean-integrated-v1'
const selectors = ['#world', '#garden', '#apps', '#process', '#blog', '#lab', '.ed-footer']
const mode = process.argv[2] || 'visual'
const save = (name, value) => writeFile(output + '/' + name + '.json', JSON.stringify(value, null, 2) + '\n')
await mkdir(output, { recursive: true })

async function positions(page) {
  return page.evaluate(selectors => selectors.map(selector => {
    const r = document.querySelector(selector).getBoundingClientRect()
    return { selector, start: Math.round(scrollY + r.top), end: Math.round(scrollY + r.bottom) }
  }), selectors)
}
async function seek(page, y, settle = 250) {
  await page.evaluate(top => scrollTo({top, behavior: 'instant'}), y)
  await page.waitForTimeout(settle)
}
async function travel(page, destination, ms) {
  return page.evaluate(({destination, ms}) => new Promise(resolve => {
    const start = scrollY
    let first, last
    const intervals = []
    function tick(now) {
      first ??= now
      const fraction = Math.min(1, (now - first) / ms)
      if (last !== undefined) intervals.push(+(now - last).toFixed(2))
      last = now
      if (start !== destination) scrollTo({ top: start + (destination - start) * fraction, behavior: 'instant' })
      if (fraction === 1) resolve(intervals)
      else requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }), {destination, ms})
}
async function status(page) {
  return page.evaluate(selectors => ({
    y: scrollY,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    town: document.querySelector('.cv-root .app')?.dataset.stage,
    sky: document.querySelector('.voyage')?.dataset.state,
    tide: document.querySelector('.tide-scene').dataset.progress,
    coral: document.querySelector('.water-column').style.getPropertyValue('--immersion'),
    shelf: document.querySelector('.twilight-water').dataset.depth,
    deep: document.querySelector('.deep-sea').style.getPropertyValue('--depth'),
    abyss: document.querySelector('#lab').dataset.progress,
    animations: selectors.map(selector => document.querySelector(selector).getAnimations({subtree:true}).filter(a => a.playState === 'running').length),
    timeAnimations: selectors.map(selector => document.querySelector(selector).getAnimations({subtree:true}).filter(a => a.playState === 'running' && a.timeline === document.timeline).length),
    nodes: document.querySelectorAll('*').length,
    images: performance.getEntriesByType('resource').filter(r => r.initiatorType === 'img').map(r => new URL(r.name).pathname),
  }), selectors)
}
async function visit(browser, width, height, task) {
  const context = await browser.newContext({viewport:{width,height},deviceScaleFactor:1, locale:'zh-CN'})
  const page = await context.newPage()
  const errors = [], failed = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('response', response => { if (response.status() >= 400) failed.push([response.status(),response.url()]) })
  try {
    await page.goto(url, {timeout:45000})
    await page.locator('.preloader').waitFor({state:'detached',timeout:90000})
    await page.waitForTimeout(1500)
    return await task(page, {width,height,version:browser.version(),errors,failed})
  } finally { await context.close() }
}
const marks = (rows, height) => rows.slice(0,6).map(({start,end},i) => {
  const fractions = [0,.65,.5,.57,.48,.592]
  return Math.round(start + Math.max(0,end - start - height)*fractions[i])
})
async function review(page, metadata) {
  const {width,height} = metadata
  const rows = await positions(page)
  const stops = marks(rows,height)
  const initial = await status(page)
  assert.ok(!initial.images.some(u => /abyss\/|anglerfish|barreleye|dragonfish|vampire-squid|siphonophore/.test(u)))
  const gaps = rows.slice(1).map((r,i) => r.start - rows[i].end)
  assert.ok(gaps.every(g => Math.abs(g) < 2))
  const forward = [], reverse = []
  for (const [i,y] of stops.entries()) {
    await travel(page, y, 500)
    await page.waitForTimeout(350)
    const s = await status(page)
    assert.ok(s.overflow <= 1)
    forward.push(s)
    if (mode === 'visual' && width === 1440) {
      await page.waitForTimeout(600)
      await page.screenshot({path: output+'/chapter-'+(i+1)+'.jpg',quality:89})
    }
  }
  await seek(page,rows[6].end)
  for (const [i,y] of [...stops.entries()].reverse()) {
    await travel(page,y,400)
    await page.waitForTimeout(240)
    const s = await status(page)
    reverse.push(s)
    for (const key of ['tide','coral','shelf','deep','abyss']) assert.ok(Math.abs(+s[key] - +forward[i][key]) < .004, key+' at '+i)
  }
  if (width === 1440 && mode === 'visual') {
    for (const [i,r] of rows.slice(1).entries()) {
      await seek(page,r.start - height/2,750)
      await page.screenshot({path:output+'/boundary-'+(i+1)+'.jpg',quality:90})
    }
    // Each strip is captured at a normal viewport so sticky scenes advance with the reader.
    await mkdir(output+'/strips', {recursive:true})
    for (const [i,r] of rows.slice(0,6).entries()) {
      for (let y = r.start; y < r.end; y += height) {
        await seek(page,y,450)
        const top = await page.evaluate(() => scrollY)
        const clip = {x:0,y:y-top,width,height:Math.min(height,r.end-y)}
        await page.screenshot({path:output+'/strips/'+(i+1)+'-'+(y-r.start)+'.jpg',quality:86,clip})
      }
    }
  }
  const contents = await page.locator('.blog-row').evaluateAll(articles => articles.map(row => {
    const titles = sel => [...row.querySelectorAll(sel)].map(el => el.textContent)
    return {toc:titles('.rail-toc li span:last-child'), headings:titles('.folder-passage h4')}
  }))
  assert.ok(contents.length === 4 && contents.every(a => a.toc.length && JSON.stringify(a.toc) === JSON.stringify(a.headings)))
  return {...metadata, rows,gaps,initial,forward,reverse,contents}
}
async function perf(page, metadata) {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Performance.enable')
  const browserCDP = await page.context().browser().newBrowserCDPSession()
  async function processes() {
    const {processInfo} = await browserCDP.send('SystemInfo.getProcessInfo')
    return processInfo.filter(p => ['browser','renderer','GPU'].includes(p.type)).map(p => {
      const rssKiB = Number(execFileSync('ps',['-o','rss=','-p',String(p.id)],{encoding:'utf8'}).trim())
      return {pid:p.id,type:p.type,cpuSeconds:p.cpuTime,rssKiB}
    })
  }
  const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]))
  const rows = await positions(page), stops = marks(rows,metadata.height)
  const end = rows.at(-1).end - metadata.height
  const samples = [], rounds = []
  async function sample(label, target, duration) {
    const processStart = await processes()
    const before = await metrics()
    const intervals = await travel(page,target,duration)
    const after = await metrics()
    const sorted = [...intervals].sort((a,b)=>a-b)
    samples.push({label,processStart,processEnd:await processes(),intervals,fps:+(1000*intervals.length/intervals.reduce((a,b)=>a+b,0)).toFixed(2),
      p95:sorted[Math.ceil(.95*sorted.length)-1],max:sorted.at(-1),over25:intervals.filter(v=>v>25).length,over50:intervals.filter(v=>v>50).length,
      layouts:after.LayoutCount-before.LayoutCount,taskSeconds:after.TaskDuration-before.TaskDuration,heap:after.JSHeapUsedSize,
      state:await status(page)})
  }
  async function census() {
    await cdp.send('HeapProfiler.collectGarbage')
    const counts = await cdp.send('Memory.getDOMCounters')
    return {...counts,heap:(await metrics()).JSHeapUsedSize,state:await status(page)}
  }
  await travel(page,end,3500)
  await travel(page,0,3500)
  await page.waitForTimeout(3500)
  rounds.push(await census())
  for (let i=1;i<=3;i++) {
    await sample('down-'+i,end,6500)
    await sample('up-'+i,0,6500)
    await page.waitForTimeout(3600)
    rounds.push(await census())
  }
  for (const [i,y] of stops.entries()) {
    await seek(page,y,3500)
    await sample('stay-'+(i+1),y,i===2 || i===4 ? 12000 : 4500)
  }
  await seek(page,stops[2])
  const operate = async () => {
    for (const tab of ['FlowOps','Nexus','FlowOps','Nexus']) {
      await page.getByRole('tab',{name:new RegExp(tab,'i')}).click()
      await page.locator(tab === 'Nexus' ? '.nx-rotate-btn' : '.fo-primary-btn').click()
      await page.waitForTimeout(750)
      await page.getByTitle('重置演示状态').click()
    }
  }
  await Promise.all([sample('gallery-interaction',await page.evaluate(()=>scrollY),7000),operate()])
  for (const index of [3,5]) {
    const {start,end} = rows[index]
    const span = end-start-metadata.height
    await seek(page,start+.43*span)
    await sample('whale-'+index, Math.round(start+.72*span),4500)
  }
  await seek(page,rows[3].start - metadata.height*.52)
  await sample('coral-shelf-edge',rows[3].start - metadata.height*.48,3500)
  await save('performance',{...metadata,dpr:1,rounds,samples})
  console.log('PASS', samples.length, 'performance samples and', rounds.length, 'post-GC snapshots')
}
const engine = mode === 'webkit' ? webkit : chromium
const browser = await engine.launch(engine === chromium ? {channel:'chrome'} : {})
try {
  if (mode === 'performance') await visit(browser,1440,900,perf)
  else if (mode === 'film') await visit(browser,1440,900,async page => {
    const rows = await positions(page)
    await page.screencast.start({path:output+'/ocean-descent.webm',size:{width:1280,height:800}})
    try {
      await page.waitForTimeout(1800)
      for (const [i,r] of rows.entries()) {
        const target = Math.min(r.end - 900,rows.at(-1).end-900)
        await travel(page,Math.max(await page.evaluate(()=>scrollY), target),[2300,4200,4100,7200,11500,10600,1500][i])
        await page.waitForTimeout(i===5 ? 2500 : 600)
      }
      await travel(page,rows.at(-1).end-900,1200)
    } finally { await page.screencast.stop() }
  })
  else {
    const profiles = mode==='visual' ? [[1280,800],[1440,900],[1920,1080],[2560,1440]] : [[1440,900]]
    for (const [width,height] of profiles) {
      const result = await visit(browser,width,height,review)
      await save(mode+'-'+width,result)
      console.log(mode,width,result.errors,result.failed)
    }
  }
} finally { await browser.close() }

