import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1200,height:860},deviceScaleFactor:1})
const log={rows:[],errors:[]}
page.on('pageerror',e=>log.errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')log.errors.push(e.text())})
try{
  await page.goto('http://127.0.0.1:49256')
  await page.waitForFunction(()=>window.study?.stats().townMeshes>300&&study.stats().frames>6)
  log.system=await page.evaluate(()=>{
    const gl=document.getElementById('view').getContext('webgl2'),dbg=gl.getExtension('WEBGL_debug_renderer_info')
    return {userAgent:navigator.userAgent,renderer:gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL),timer:!!gl.getExtension('EXT_disjoint_timer_query_webgl2')}
  })
  log.stress=await page.evaluate(async()=>{
    await study.configure({paused:true,clock:0,quality:'high'})
    let best={coverage:0}
    for(const target of [[-26,1.4,8],[-24,1,13],[-10,1,-24],[25.5,0,-7.8],[-33,1,12]]){
      for(const angle of [[.35,1.25],[2.25,1.24],[1.4,1.36],[.36,.77]]){
        study.pose(...angle,3.1,target);const coverage=study.volumeCoverage()
        if(coverage>best.coverage)best={target,angle,coverage}
      }
    }
    return best
  })
  for(const [mode,quality,view,night,clouds] of [
    ['C2','standard','overview',0,false],['C1','standard','overview',0,true],['C2','standard','overview',0,true],['C3','standard','overview',0,true],
    ['C2','high','overview',0,true],['C2','low','overview',0,true],['C2','standard','overview',1,true],
    ['C2','standard','far',0,true],['C2','standard','building',0,true],
    ['C2','high','cloud',0,true],['C2','standard','cloud',0,true],['C2','low','cloud',0,true],['C2','standard','overview',0,true]
  ]){
    const coverage=await page.evaluate(async({mode,quality,view,night,clouds,winner})=>{
      await study.configure({mode,quality,night,clouds,paused:false,clock:0})
      if(view==='cloud')study.pose(...winner.angle,3.1,winner.target)
      else if(view==='building')study.pose(.32,.86,3.1,[-9.5,2.8,-7])
      else study.pose(.32,.86,view==='far'?.12:1)
      return clouds?study.volumeCoverage():0
    },{mode,quality,view,night,clouds,winner:log.stress})
    const settled=await page.evaluate(()=>study.stats().frames)
    await page.waitForFunction(f=>study.stats().frames>=f+36,settled)
    const r=await page.evaluate(()=>study.measure(60))
    assert(!r.contextLost&&r.draws>0&&r.gpu.length===60&&r.disjoint===0)
    const q=(v,p)=>v.toSorted((a,b)=>a-b)[Math.ceil(v.length*p)-1]
    const row={mode,quality,view,night,clouds,coverage,gpu50:q(r.gpu,.5),gpu95:q(r.gpu,.95),frame95:q(r.raf,.95),fps:1000*r.raf.length/r.raf.reduce((a,b)=>a+b),...r}
    log.rows.push(row);console.log(mode,quality,view,night,clouds,row.gpu50,row.draws,coverage)
  }
  // The portrait buffer lets a physically sized bank occupy a much larger
  // part of the frame at the same legal zoom. Keep the town loaded for every pass.
  await page.setViewportSize({width:390,height:844})
  await page.waitForTimeout(120)
  const mobileStress=await page.evaluate(async()=>{
    await study.configure({quality:'high',mode:'C2',night:0,paused:true,clock:0})
    let best={coverage:0}
    for(const target of [[-25,.9,8],[-10,1,-24],[-16,2.4,-31],[13.2,.3,17.3],[-32,.8,12]]){
      for(const angle of [[.25,1.23],[1.52,1.38],[2.9,1.19],[.36,.77]]){
        study.pose(...angle,3.1,target);const coverage=study.volumeCoverage()
        if(coverage>best.coverage)best={target,angle,coverage}
      }
    }
    return best
  })
  log.portraitStress=mobileStress
  for(const quality of ['high','standard','low']){
    const coverage=await page.evaluate(async({quality,mobileStress})=>{
      await study.configure({quality,paused:false});study.pose(...mobileStress.angle,3.1,mobileStress.target)
      return study.volumeCoverage()
    },{quality,mobileStress})
    const start=await page.evaluate(()=>study.stats().frames)
    await page.waitForFunction(f=>study.stats().frames>f+35,start)
    const r=await page.evaluate(()=>study.measure(60)),q=(v,p)=>v.toSorted((a,b)=>a-b)[Math.ceil(v.length*p)-1]
    assert(!r.contextLost&&r.gpu.length===60&&r.disjoint===0)
    log.rows.push({...r,quality,view:'portrait-cloud',clouds:true,coverage,gpu50:q(r.gpu,.5),gpu95:q(r.gpu,.95),frame95:q(r.raf,.95),fps:60000/r.raf.reduce((a,b)=>a+b)})
  }
  await page.setViewportSize({width:1200,height:860})
  await page.emulateMedia({reducedMotion:'reduce'})
  log.reduced=await page.evaluate(async()=>{const s=study.stats().clock;await new Promise(r=>setTimeout(r,220));return study.stats().clock===s})
  assert(log.reduced)
  const check=await page.evaluate(async()=>{
    await study.configure({mode:'C2',quality:'high',clouds:true,paused:true,clock:2})
    const counts=[];for(let pass=0;pass<3;pass++){
      for(const q of ['low','standard','high']){await study.configure({quality:q});study.draw()}
      counts.push(study.stats())
    }
    const frozen=study.stats().clock;await new Promise(r=>setTimeout(r,130));const pause=frozen===study.stats().clock
    const before=study.stats();study.dispose();const after=study.stats();await new Promise(r=>setTimeout(r,100))
    return {counts,pause,before,after,stopped:after.frames===study.stats().frames}
  })
  assert(check.pause&&check.stopped&&check.after.geometries===0&&check.after.textures===0&&check.after.programs===0)
  assert(check.counts.at(-1).textures===check.counts.at(-2).textures)
  log.lifecycle=check;assert(!log.errors.length)
}finally{
 writeFileSync('reports/cloud-banks/performance.json',JSON.stringify(log,null,2));await browser.close()
}
