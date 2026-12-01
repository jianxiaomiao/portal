import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { fileURLToPath } from 'node:url'
import { writeFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const url = process.env.PORTAL_TEST_URL || 'http://127.0.0.1:5175/'
const out = fileURLToPath(new URL('.', import.meta.url))
const temp = await mkdtemp(join(tmpdir(), 'voyage-record-'))
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const checks = [], errors = [], warnings = []
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
function watch(page) {
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url())})
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); if (m.type() === 'warning') warnings.push(m.text()) })
}
async function check(name, run) {
  try { const evidence = await run(); checks.push({name, passed:true, evidence}); console.log('PASS', name) }
  catch(e) { checks.push({name, passed:false, error:String(e)}); console.log('FAIL',name,String(e)) }
}
const state = (p,name) => p.locator('.voyage[data-state="' + name + '"]').waitFor({state:'attached',timeout:12000})
const scroll = (p,y) => p.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y)
const pose = p => p.locator('.gull').first().evaluate(e=>e.style.transform)
const ready = p => p.locator('.cv-root [data-stage="ready"]').waitFor({timeout:120000})
const capture = (p,name) => p.screenshot({path:out+name+'.jpg',type:'jpeg',quality:88})
const go = p => p.goto(url,{waitUntil:'domcontentloaded'})
try {
 const ctx = await browser.newContext({viewport:{width:1440,height:900},recordVideo:{dir:temp,size:{width:1440,height:900}}})
 const page = await ctx.newPage()
 watch(page)
 await page.addInitScript(()=>{
   window.loadingMarks={}
   const observer=new MutationObserver(()=>{
     const el=document.querySelector('.preloader.curtain')
     if(el){
       const marks=window.loadingMarks
       marks.drums=el.querySelectorAll('.drum-strip').length
       if(!marks.rolling) marks.rolling=[...el.querySelectorAll('.drum-strip')].some(strip=>strip.style.transform!=='translateY(0%)'&&parseFloat(strip.style.transform.slice(11))<0)
       if(el.classList.contains('curtain-leave-active')) marks.lift ??= performance.now()
     }
     if(el?.getAttribute('aria-valuenow')==='100') window.loadingMarks.full ??= performance.now()
     if(!el && window.loadingMarks.full){window.loadingMarks.hidden=performance.now();observer.disconnect()}
   })
   observer.observe(document,{subtree:true,attributes:true,attributeFilter:['aria-valuenow','class','style'],childList:true})
 })
 await go(page)
 await ready(page)
 await state(page,'IDLE')
 await page.locator('.preloader.curtain').waitFor({state:'detached',timeout:20000})
 await check('高清小镇首帧及默认跟车',async()=>{
   assert(await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('/Town.glb'))))
   assert.equal(await page.locator('.town-actions select').count(),0)
   assert.equal(await page.getByRole('button',{name:'全屏漫游'}).count(),0)
   const text=await page.locator('.view-chip').innerText();assert.match(text,/服务车随行/);return text
 })
 await check('滚动数字、100% 停留一秒、上抽揭幕',async()=>{
   const result=await page.evaluate(()=>{
     const m=window.loadingMarks
     return {drums:m.drums,rolling:m.rolling,holdMs:Math.round(m.lift-m.full),liftMs:Math.round(m.hidden-m.lift)}
   })
   assert.equal(result.drums,3);assert(result.rolling);assert(result.holdMs>=995);assert(result.liftMs>=850);return result
 })
 await capture(page,'desktop-1440')
 await check('停滚冻结、反向同点和快速返回',async()=>{
   const initial=await pose(page)
   const positions=[]
   for(const y of [65,140,210,270,330,400,400,330,270,210,140,65]){
     await scroll(page,y)
     await page.waitForFunction(y=>{
       const layer=document.querySelector('.horizon')
       return Math.abs(new DOMMatrixReadOnly(getComputedStyle(layer).transform).m42 - .84*y)<1
     },y)
     await sleep(95);positions.push(await pose(page))
   }
   assert.deepEqual(positions.slice(6),positions.slice(0,6).reverse())
   await page.evaluate(()=>document.querySelector('#apps').scrollIntoView({behavior:'smooth'}))
   await state(page,'EXITED')
   await page.waitForFunction(()=>Math.abs(document.querySelector('#apps').getBoundingClientRect().top - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop))<2)
   await sleep(220)
   assert(await page.locator('.town-glass-frame').evaluate(e=>e.classList.contains('paused')))
   await scroll(page,0);await state(page,'IDLE');assert.equal(await pose(page),initial)
   return positions
 })
 await check('休眠冻结绘制、继续沿用同一模型和画布',async()=>{
   const canvas=await page.locator('canvas[data-map]').elementHandle()
   await canvas.evaluate(el=>{
     const gl=el.getContext('webgl2'), draw=gl.drawElements
     window.townDraws=0
     gl.drawElements=function(...args){window.townDraws++;return draw.apply(this,args)}
   })
   const requests=[]
   page.on('request',req=>{if(req.url().includes('.glb'))requests.push(req.url())})
   await page.getByRole('button',{name:'休眠'}).click({force:true})
   await page.locator('.town-viewport[inert]').waitFor({state:'attached'})
   await sleep(200)
   const paused=await page.evaluate(()=>window.townDraws)
   await scroll(page,125);await sleep(280)
   assert(await page.getByRole('button',{name:'继续播放'}).isVisible())
   await scroll(page,0);await sleep(220)
   await sleep(600);assert.equal(await page.evaluate(()=>window.townDraws),paused)
   assert(await canvas.evaluate(el=>el.isConnected&&!el.getContext('webgl2').isContextLost()))
   await page.getByRole('button',{name:'继续播放'}).click({force:true})
   await page.waitForFunction(count=>window.townDraws>count,paused)
   assert(await canvas.evaluate(el=>el===document.querySelector('canvas[data-map]')))
   assert.deepEqual(requests,[]);return {pausedDrawDelta:0,newModelRequests:requests.length,sameCanvas:true}
 })
 await check('首屏导航与展馆入口',async()=>{
   const links=await page.locator('.ed-links a').evaluateAll(nodes=>nodes.map(el=>[el.hash,!!document.querySelector(el.hash)]))
   assert(links.length===5&&links.every(l=>l[1]))
   await page.getByRole('navigation',{name:'主导航'}).getByRole('link',{name:'五大展馆'}).click();await state(page,'EXITED');return links
 })
 await check('五个展馆切换与悬停提示',async()=>{
   await page.locator('.project-picker').scrollIntoViewIfNeeded()
   const tabs=page.getByRole('tab');const labels=[]
   for(const tab of await tabs.all()){
      await tab.click({force:true});assert.equal(await tab.getAttribute('aria-selected'),'true');labels.push(await tab.innerText())
   }
   await page.locator('.project-picker').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}))
   await page.mouse.move(0,0);await sleep(380);await tabs.first().hover()
   await sleep(350);assert.equal(await page.getByRole('tooltip').count(),0)
   await page.getByRole('tooltip').waitFor({timeout:2500});await page.keyboard.press('Escape')
   return labels
 })
 await check('手记全文可直接阅读',async()=>{
   const first=page.locator('.blog-row').first()
   assert.equal(await first.locator('.folder-passage').count(),2)
   await first.locator('.folder-callout').waitFor({state:'visible'})
   assert.equal(await first.locator('.folder-read').count(),0)
 })
 await scroll(page,0); await state(page,'IDLE')
 await page.waitForTimeout(500)
 const video=page.video();await ctx.close()
 await video.saveAs(out+'sky-voyage.webm')

 for(const [width,height] of [[1920,1080],[1440,900],[1280,800],[768,1024],[390,844],[375,667]]){
 await check(width+' × '+height,async()=>{
  const p=await browser.newPage({viewport:{width,height},isMobile:width<701,hasTouch:width<701})
  try{
   watch(p);await go(p);await ready(p);await state(p,'IDLE');await p.locator('.preloader.curtain').waitFor({state:'detached'})
   const detail=await p.evaluate(()=>({
     viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,
     gulls:[...document.querySelectorAll('.gull')].filter(e=>e.offsetWidth).length,
     images:[...document.querySelectorAll('.voyage img')].filter(e=>e.offsetWidth).every(e=>e.complete&&e.naturalWidth>1),
     tools:[...document.querySelectorAll('.town-actions button,.town-actions select,.ed-nav-actions a')].every(e=>{
        const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
     })
   }))
   assert.equal(detail.viewport,width);assert.equal(detail.scrollWidth,width);assert.equal(detail.gulls,width<701?3:5);assert(detail.images&&detail.tools)
   await capture(p,(width<701?'mobile-':'desktop-')+width)
   if(width===390){
     const info=p.locator('.info-trigger').first();await info.tap();await p.getByRole('tooltip').waitFor()
   }
   if(width===375){
     assert.equal(await p.getByRole('button',{name:'开始操控'}).count(),0)
     assert.equal(await p.locator('.town-actions select').count(),0)
     const canvas=p.locator('canvas[data-map]'),box=await canvas.boundingBox()
     const x=box.x+box.width*.42,y=box.y+box.height*.52
     await canvas.evaluate(el=>{window.canvasTouches=0;el.addEventListener('pointermove',()=>window.canvasTouches++)})
     const cdp=await p.context().newCDPSession(p), scrollBefore=await p.evaluate(()=>scrollY)
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
     for(let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+i*6,y:y-i*8}]})
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()
     assert(await p.evaluate(()=>window.canvasTouches)>0);assert.equal(await p.evaluate(()=>scrollY),scrollBefore)
     await p.getByRole('button',{name:'休眠'}).tap({force:true})
     assert(await canvas.evaluate(el=>el.isConnected))
     await p.getByRole('button',{name:'继续播放'}).tap({force:true})
   }
   if(width===1280){
     await scroll(p,520);await p.waitForTimeout(200);await capture(p,'transition')
     await p.setViewportSize({width:665,height:820});await p.waitForFunction(()=>document.querySelectorAll('.gull')[3].offsetWidth===0)
     await scroll(p,0);await state(p,'IDLE')
   }
   return detail
  }finally{await p.close()}
 })
 }
 await check('入场中接管、恢复滚动位置、减少动态效果',async()=>{
  const p=await browser.newPage({viewport:{width:1280,height:800}})
  try {
   watch(p)
   let releaseDownload
   const gate=new Promise(resolve=>{releaseDownload=resolve})
   await p.route('**/*.glb',async route=>{await gate;await route.continue()})
   await go(p);await state(p,'INITIAL')
   await p.waitForTimeout(1200)
   assert(Number(await p.locator('.preloader.curtain').getAttribute('aria-valuenow'))<100)
   assert.equal(await p.locator('.voyage').getAttribute('data-state'),'INITIAL')
   releaseDownload()
   await p.locator('.preloader.curtain').waitFor({state:'detached',timeout:120000})
   await state(p,'ENTERING')
   await scroll(p,35);await state(p,'SCROLL_DRIVEN')
   const a=await pose(p);await p.waitForTimeout(380);assert.equal(await pose(p),a)
   const cdp=await p.context().newCDPSession(p)
   await cdp.send('Page.setWebLifecycleState',{state:'frozen'});await sleep(250)
   await cdp.send('Page.setWebLifecycleState',{state:'active'});await cdp.detach()
   assert.equal(await pose(p),a)
   await scroll(p,620);await p.waitForTimeout(220);await p.reload({waitUntil:'domcontentloaded'})
   await p.locator('.preloader.curtain').waitFor({state:'detached',timeout:120000})
   await p.waitForFunction(()=>Math.abs(window.scrollY-620)<2 && ['SCROLL_DRIVEN','EXITED'].includes(document.querySelector('.voyage')?.dataset.state))
   await p.waitForTimeout(300)
   const restored=await p.evaluate(()=>scrollY)
   await scroll(p,0);await state(p,'IDLE');await p.emulateMedia({reducedMotion:'reduce'})
   const still=await pose(p);await scroll(p,200);await state(p,'SCROLL_DRIVEN');assert.equal(await pose(p),still)
   return {restored}
  }finally{await p.close()}
 })
}finally{
 await writeFile(out+'checks.json',JSON.stringify({browser:browser.version(),checks,errors,warnings:[...new Set(warnings)]},null,2))
 await browser.close();await rm(temp,{recursive:true,force:true})
}
if(checks.some(check=>!check.passed)||errors.length)process.exitCode=1
