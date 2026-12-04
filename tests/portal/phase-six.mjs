import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const base = process.env.PORTAL_URL || 'http://127.0.0.1:4694/'
const out = process.env.CAPTURE_DIR || 'reports/phase-6'
const mode = process.argv[2] || 'tour'
const report = { mode, errors: [] }
const browser = await chromium.launch({channel:'chrome'})
await mkdir(out,{recursive:true})
const labels=['全镇俯瞰','Nexus 科技研究所','FlowOps 调度中心','NewCrisp 通信邮局','个人工作室 · 入夜','工作室室内 · 案头藏书']
const ids=['home','NX','FO','NC','ST','ST-inside']
const actions=['发起一次截图请求 ↗','模拟一次工单重试 ↗','寄一封测试信 ↗']
const titles=['Codeville.','Nexus.','FlowOps.','NewCrisp.','Nightfall.','Studio.']

async function open(width){
  const page=await browser.newPage({viewport:{width,height:width===390?844:900},isMobile:width===390,hasTouch:width===390})
  page.setDefaultTimeout(45000)
  page.on('pageerror',e=>report.errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400)report.errors.push(r.status()+' '+r.url())})
  return page
}
const button=(page,name)=>page.getByRole('button',{name,exact:true})
const settled=(page,id)=>page.locator('.ot-track[data-settled="true"][data-stop="'+id+'"]').waitFor()
async function choose(page,i){
  if(page.viewportSize().width===390)await button(page,'选择导览站点').click()
  await button(page,labels[i]).click()
}
async function auditReading(page){
  const entries=[]
  await button(page,'作品 ≡').click()
  for(const id of ['nexus','flowops','newcrisp','webtsglxt','readfree']){
    await page.locator('.file-list button').filter({hasText:new RegExp(id,'i')}).click()
    const card=page.locator('.trial-card.'+id)
    await card.waitFor()
    const summary=await card.locator('.project-summary').innerText()
    assert(summary.length>12)
    const links=await card.locator('footer a').evaluateAll(nodes=>nodes.map(n=>n.href))
    assert(links.some(l=>l.startsWith('https://github.com/')))
    entries.push({id,summary,links})
    await button(page,'软件试玩').click()
  }
  await button(page,'开发手记').click()
  const nav=page.getByRole('navigation',{name:'手记目录'}).getByRole('button')
  const notes=await nav.count()
  for(let i=0;i<notes;i++){await nav.nth(i).click();assert((await page.locator('.notebook-page').innerText()).length>20)}
  await page.keyboard.press('Escape')
  return {entries,notes}
}
async function hitAreas(page,selector){
  return page.locator(selector).evaluateAll(nodes=>nodes.map(el=>{
    const b=el.getBoundingClientRect(),x=Math.floor(b.x+b.width/2),y=Math.floor(b.y+b.height/2)
    const owns=(x,y)=>el.contains(document.elementFromPoint(x,y))
    let l=x,r=x,t=y,d=y
    while(l>0&&owns(l-1,y))l--
    while(r+1<innerWidth&&owns(r+1,y))r++
    while(t>0&&owns(x,t-1))t--
    while(d+1<innerHeight&&owns(x,d+1))d++
    return {name:el.getAttribute('aria-label')||el.textContent.trim(),width:r-l+1,height:d-t+1,x,y}
  }))
}
try{
  if(mode==='cold'||mode==='fallback'){
    const page=await open(390)
    if(mode==='fallback'){
      await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:original.call(this,type,...args)}})
    }else{
      const net=await page.context().newCDPSession(page)
      await net.send('Network.enable')
      await net.send('Network.setCacheDisabled',{cacheDisabled:true})
      await net.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular3g'})
      report.network={latencyMs:150,downloadBytesPerSecond:200000,cache:false}
    }
    const started=Date.now()
    await page.goto(base,{waitUntil:'domcontentloaded',timeout:150000})
    await page.locator('.ot-nav:not([inert]) .ot-index-btn').waitFor()
    report.accessMs=Date.now()-started
    if(mode==='cold'){
      await page.evaluate(()=>{
        window.loadingHistory=[]
        new MutationObserver(()=>{const t=document.querySelector('.ot-load-note')?.textContent.trim();if(t&&window.loadingHistory.at(-1)!==t)window.loadingHistory.push(t)}).observe(document.querySelector('.ot-sticky'),{subtree:true,childList:true,characterData:true})
      })
      await page.locator('.app[data-stage="loading"]').waitFor()
    }else{
      await page.locator('.app[data-stage="unsupported"]').waitFor()
      await page.locator('.ot-track:not(.drafting)').waitFor()
      assert(await page.locator('.photo-frame img').first().evaluate(i=>i.complete&&i.naturalWidth>0))
      await page.screenshot({path:out+'/static-390.jpg',quality:86})
    }
    report.reading=await auditReading(page)
    if(mode==='cold'){
      assert.equal(await page.locator('.app').getAttribute('data-stage'),'loading')
      await page.waitForFunction(()=>document.querySelector('.app[data-stage="ready"]'),null,{timeout:210000})
      report.readyMs=Date.now()-started
      report.loading=await page.evaluate(()=>window.loadingHistory)
      assert(report.loading.some(s=>s.includes('正在展开小镇')))
    }
  }else if(mode==='book-fallback'){
    const page=await open(390)
    await page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.includes('webgl') && this.closest('.unseen-book-root')?null:get.call(this,type,...args)
    }})
    await page.goto(base+'?inspect')
    await page.waitForFunction(()=>window.__cv?.owner().neighborhood && document.querySelector('.ot-track:not(.drafting)'))
    await choose(page,5)
    await settled(page,'ST-inside')
    await page.getByRole('button',{name:/翻开.*不可见之境/}).click()
    await page.locator('.ot-book-theater[inert]').waitFor({state:'attached'})
    await page.getByRole('status').filter({hasText:'绘本暂时无法展开'}).waitFor()
    await page.getByRole('button',{name:'③ 开发手记'}).click()
    await page.locator('.notebook-page').waitFor()
    report.restoredStudio=true
  }else{
    for(const width of [1440,390]){
      const p=await open(width)
      await p.goto(base+'?inspect')
      await p.waitForFunction(()=>window.__cv?.owner().neighborhood&&document.querySelector('.ot-track:not(.drafting)'))
      await p.waitForTimeout(1250)
      assert.deepEqual(await p.locator('.ot-nav-links > *').allTextContents().then(a=>a.map(s=>s.trim())),['自由漫游','作品 ≡','GitHub ↗'])
      await p.screenshot({path:out+'/home-'+width+'.jpg',quality:90})
      if(width===390){
        report.cover=await p.evaluate(()=>{const subtitle=getComputedStyle(document.querySelector('.ot-subtitle'));return {background:subtitle.backgroundColor,border:subtitle.borderWidth,gap:document.querySelector('.ot-nav-tools').getBoundingClientRect().left-document.querySelector('.ot-brand').getBoundingClientRect().right}})
        assert(report.cover.gap>60 && report.cover.background==='rgba(0, 0, 0, 0)' && report.cover.border==='0px')
      }
      const entry=await p.locator('.ot-explore-cue').innerText()
      assert(entry.includes('开始导览'))
      await p.locator('.ot-explore-cue').click()
      await settled(p,'NX')
      if(width===1440){
        await p.evaluate(({ids,titles})=>{
          window.framesChecked=0;window.syncIssues=[]
          const r=window.__cv.rig(),targets=[0,.18,.36,.54,.72,1]
          function check(){
            const node=document.querySelector('.ot-track'), step=targets.reduce((b,x,i)=>Math.abs(r.scrollCurrent-x)<Math.abs(r.scrollCurrent-targets[b])?i:b,0)
            if(r.scrollTarget!==null){
              window.framesChecked++
              if(node.dataset.stop!==ids[step] || document.querySelector('.ot-title').ariaLabel!==titles[step] || document.querySelector('.ot-rail-dot.active').title!==document.querySelectorAll('.ot-rail-dot')[step].title) window.syncIssues.push([r.scrollCurrent,node.dataset.stop,ids[step]])
            }
            window.syncFrame=requestAnimationFrame(check)
          }
          check()
          return true
        },{ids,titles})
        for(const dy of [790,1300,1840,-740,1900]){await p.mouse.wheel(0,dy);await p.waitForTimeout(24)}
        await choose(p,5);await p.waitForTimeout(105);await choose(p,3);await p.waitForTimeout(95);await choose(p,5);await settled(p,'ST-inside')
        for(let i=1;i<=3;i++){
          await button(p,'作品 ≡').click()
          await p.locator('.file-list button').filter({hasText:['','Nexus','FlowOps','NewCrisp'][i]}).click()
          await p.locator('.trial-card .paper-title').waitFor()
          assert((await p.locator('.paper-title small').innerText()).includes('交互模拟'))
          if(i===1){await button(p,'抓取小镇首页').click();await p.getByText(/200 OK · HMAC/).waitFor()}
          if(i===2){await button(p,'模拟首次失败并自动重试').click();await p.getByText('签收完成',{exact:true}).waitFor()}
          if(i===3){await p.locator('.trial-card input').fill('来自小镇的测试信');await p.locator('.trial-card form button').click();await p.locator('.postmark').waitFor()}
          await p.keyboard.press('Escape')
          await settled(p,ids[i])
          assert.equal(await p.locator('.ot-inline-link.primary').innerText(),actions[i-1])
          assert.equal(await p.locator('.trial-label').innerText(),actions[i-1])
          assert((await p.locator('.ot-explore-cue').innerText()).includes('向下探索'))
        }
        report.sync=await p.evaluate(()=>{cancelAnimationFrame(window.syncFrame);return {frames:window.framesChecked,mismatches:window.syncIssues}})
        assert.deepEqual(report.sync.mismatches,[])
        await button(p,'自由漫游').click()
        await button(p,'圣诞').click()
        assert.notEqual(await p.evaluate(()=>window.__cv.rig().view),'hub')
        await button(p,'看广场 ↗').click()
        await p.waitForFunction(()=>window.__cv.rig().view==='hub'&&!window.__cv.rig().moving)
        report.plaza=true
      }else{
        report.top=await hitAreas(p,'.ot-brand,.ot-nav-links > *,.ot-sound,.stop-picker')
        await button(p,'选择导览站点').click()
        report.stops=await hitAreas(p,'.stop-list button')
        await p.screenshot({path:out+'/stations-390.jpg',quality:89})
        await button(p,labels[5]).click()
        await settled(p,'ST-inside')
        await button(p,'电脑热点').waitFor()
        report.pins=await hitAreas(p,'.pin')
        await p.screenshot({path:out+'/studio-390.jpg',quality:88})
        await p.getByRole('button',{name:/翻开.*不可见之境/}).click()
        const control=role=>p.locator('[data-book-role="'+role+'"]')
        await p.locator('.ot-book-theater.is-open').waitFor()
        await control('next').tap()
        await control('crank-key').waitFor()
        await p.screenshot({path:out+'/book-390.jpg',quality:90})
        await control('crank-key').tap()
        await p.waitForFunction(()=>window.readerTest.snapshot().charge===1)
        await control('next').tap();await control('post-key').tap({timeout:45000})
        await p.waitForFunction(()=>window.readerTest.snapshot().mail?.state==='moving')
        await control('next').tap();await control('time-key').waitFor()
        const slider=await control('time-key').boundingBox()
        await p.touchscreen.tap(slider.x+slider.width*.82,slider.y+slider.height/2)
        await p.waitForFunction(()=>window.readerTest.snapshot().clockwork?.progress>.5)
        await control('next').tap();await control('archive-key-0').tap()
        await p.waitForFunction(()=>window.readerTest.snapshot().memoryRoom?.current===0)
        await control('next').tap();await control('scope-key').tap();await control('discover').tap()
        await p.waitForFunction(()=>window.readerTest.snapshot().stars?.ready)
        const visibleStars=control('star-keys').locator('button:visible')
        const available=await visibleStars.count()
        assert(available>0)
        for(let star=0;star<available;star++)await visibleStars.first().tap()
        await p.waitForFunction(()=>window.readerTest.snapshot().stars?.finished)
        report.book=['灯塔点亮','寄出信件','拨动指针','开启记忆瓶','对准望远镜、点亮无名星、完成星图']
        for(const item of [...report.top,...report.stops,...report.pins])assert(item.width>=44 && item.height>=44,JSON.stringify(item))
      }
      await p.close()
    }
  }
  assert.deepEqual(report.errors,[])
} finally {
  await browser.close()
  await writeFile(out+'/'+mode+'.json',JSON.stringify(report,null,2)+'\n')
}
