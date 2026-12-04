import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { sampleContrast } from './contrast.mjs'

const url = process.env.PORTAL_URL || 'http://127.0.0.1:4715/'
const out = process.env.CAPTURE_DIR || 'reports/phase-6-5'
const ids = ['home','NX','FO','NC','ST','ST-inside']
const climates = ['day spring clear','day summer clear','dusk autumn wind','dusk autumn rain','night winter snow','night winter snow']
const errors = [], views = []
await mkdir(out,{recursive:true})
const browser = await chromium.launch({channel:'chrome'})
try {
  for (const width of [1440,390]) {
    const page = await browser.newPage({viewport:{width,height:width===390?844:900},isMobile:width===390,hasTouch:width===390})
    page.setDefaultTimeout(35000)
    const net=await page.context().newCDPSession(page)
    await net.send('Network.enable')
    const report = {width,stations:[],models:{}}
    views.push(report)
    const audio = []
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
    page.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url())})
    page.on('request',r=>{
      const path = new URL(r.url()).pathname
      if(path.includes('/book/models/')) report.models[path]=(report.models[path]||0)+1
      if(path.includes('/audio/')) audio.push(path)
    })
    const button=name=>page.getByRole('button',{name,exact:true})
    const settled=i=>page.locator('.ot-track[data-settled="true"][data-stop="'+ids[i]+'"]').waitFor()
    const select=async i=>{
      if(width===390){await button('选择导览站点').click();await page.locator('.stop-list button').nth(i).click()}
      else await page.locator('.ot-rail-dot').nth(i).click()
      await settled(i)
    }
    await page.addInitScript(()=>{
      window.headerFrames=[]
      function frame(){
        const header=document.querySelector('.ot-nav'), art=document.querySelector('.home-art')
        if(header&&art) window.headerFrames.push({phase:art.dataset.phase,x:header.querySelector('nav').getBoundingClientRect().x,opacity:+getComputedStyle(header).opacity})
        if(!header||art?.dataset.phase!=='home'||+getComputedStyle(header).opacity<1)requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
    })
    await page.goto(url+'?inspect',{waitUntil:'commit'})
    if(width===1440){
      await page.locator('.home-art[data-phase="draw"]').waitFor()
      await page.waitForTimeout(700)
      await page.screenshot({path:out+'/ink-drawing.jpg',quality:88})
      await page.locator('.home-art[data-phase="home"]').waitFor({state:'attached'})
      await page.screenshot({path:out+'/ink-handoff.jpg',quality:88})
    }
    await settled(0)
    await page.locator('.ot-track:not(.drafting)').waitFor()
    await page.waitForTimeout(1400)
    report.opening=await page.evaluate(()=>{
      const frames=window.headerFrames, xs=frames.map(f=>f.x)
      return {frames:frames.length,drawFrames:frames.filter(f=>f.phase==='draw').length,drawOpacity:Math.max(0,...frames.filter(f=>f.phase==='draw').map(f=>f.opacity)),shift:Math.max(...xs)-Math.min(...xs)}
    })
    assert.equal(report.opening.shift,0);assert.equal(report.opening.drawOpacity,0)
    assert.deepEqual(audio,[])
    await net.send('Network.setCacheDisabled',{cacheDisabled:true})
    for(let i=0;i<6;i++){
      if(i===1){
        await page.locator('.ot-explore-cue').click()
        await page.waitForFunction(()=>window.WorldState.sound.beds.has('day'))
        assert.equal(await page.locator('.ot-sound').getAttribute('aria-pressed'),'true')
        await settled(i)
      } else if(i) await select(i)
      await page.waitForTimeout(1800)
      const state=await page.evaluate(()=>window.WorldState.state)
      assert.equal([state.timeOfDay,state.season,state.weather].join(' '),climates[i])
      const selectors=['.ot-title','.ot-kicker','.ot-explore-cue']
      if(i===0)selectors.push('.ot-subtitle')
      const actions=await page.locator('.ot-inline-actions button').count()
      for(let j=0;j<actions;j++)selectors.push('.ot-inline-actions button:nth-of-type('+(j+1)+')')
      if(width===1440)selectors.push('.ot-rail-dot.active .ot-rail-label')
      const ratios=await sampleContrast(page,selectors)
      report.stations.push({stop:ids[i],state,ratios})
      if(width===1440) await page.screenshot({path:out+'/'+(i+1)+'-'+ids[i]+'.jpg',quality:90})
    }
    const rig=()=>page.evaluate(()=>{const t=window.__cv.owner();return {inside:t.studio.inside,roof:t.studio.progress,view:t.rig.view,halfHeight:t.rig.camera.top/t.rig.camera.zoom}})
    report.desk=await rig()
    assert(report.desk.inside)
    await button('自由漫游').click()
    await page.waitForFunction(()=>window.__cv.owner().studio.progress===0&&!window.__cv.rig().moving)
    report.roam=await rig();assert(!report.roam.inside&&report.roam.view==='home'&&report.roam.halfHeight>report.desk.halfHeight*2)
    await button('秋').click();await button('雾').click();await button('春节').click()
    await button('退出漫游').click();await select(1)
    const manual=await page.evaluate(()=>window.WorldState.state)
    assert.deepEqual([manual.season,manual.weather,manual.festival],['autumn','fog','spring_fest'])
    await button('自由漫游').click();await button('无').click()
    await page.getByRole('checkbox',{name:'同步本地时间与季节'}).check()
    await button('退出漫游').click();await select(3)
    assert(await page.evaluate(()=>window.WorldState.localClockEnabled && window.WorldState.state.weather==='fog'))
    await button('自由漫游').click();await button('恢复导览气候').click()
    assert(await page.evaluate(()=>!window.WorldState.localClockEnabled && window.WorldState.state.weather==='rain'))
    await button('退出漫游').click();await select(5)
    const openBook=()=>button('⑤ 《不可见之境》立体绘本').click()
    for(let pass=0;pass<2;pass++){
      await openBook();await page.locator('.ot-book-theater.is-open').waitFor()
      await page.getByText('点击封面翻开',{exact:true}).waitFor()
      await page.waitForFunction(()=>window.WorldState.sound.ducked&&window.WorldState.sound.bus.gain.value===0)
      const next=page.locator('[data-book-role="next"]')
      await next.click()
      await page.waitForFunction(()=>window.readerTest.snapshot().stable===1&&!window.readerTest.snapshot().busy)
      await next.click()
      await page.waitForFunction(()=>window.readerTest.snapshot().stable===2&&!window.readerTest.snapshot().busy)
      await button('← 合书返回工作室').click()
      await page.locator('.ot-book-theater.is-exiting').waitFor({state:'hidden'})
      await settled(5);await page.waitForTimeout(700)
      assert.equal(await page.locator('.ot-title').getAttribute('aria-label'),'Studio.')
      assert.equal((await page.locator('.ot-explore-cue').innerText()).trim(),'6 / 6')
      assert((await rig()).inside)
      assert(await page.evaluate(()=>!window.WorldState.sound.ducked&&window.WorldState.sound.bus.gain.value>.6))
    }
    assert(Object.keys(report.models).some(s=>s.endsWith('post-office.glb')))
    assert(Object.values(report.models).every(n=>n===1))
    await page.locator('.ot-sound').click();await select(0)
    await page.locator('.ot-explore-cue').click();await settled(1)
    assert.equal(await page.locator('.ot-sound').getAttribute('aria-pressed'),'false')
    report.audio=[...new Set(audio)]
    await page.close()
  }
  const wheel=await browser.newPage()
  await wheel.goto(url+'?inspect');await wheel.locator('.ot-track:not(.drafting)').waitFor()
  await wheel.mouse.wheel(0,760)
  await wheel.locator('.ot-sound.breathing').waitFor()
  assert(await wheel.evaluate(()=>!window.WorldState.sound.ctx))
  await wheel.close()
  for(const v of views)for(const s of v.stations)for(const [el,ratio] of Object.entries(s.ratios))
    assert(ratio>=(el==='.ot-title'?3:4.5),[v.width,s.stop,el,ratio].join(' '))
  assert.deepEqual(errors,[])
}finally{
  await writeFile(out+'/tour.json',JSON.stringify({views,errors},null,2))
  await browser.close()
}
