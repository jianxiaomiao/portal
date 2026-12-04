import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
const version=process.argv[2], url=process.env.PORTAL_URL
const out=process.env.CAPTURE_DIR || 'reports/phase-5', rows=[], errors=[]
const sampledSound = ['5-5','6','6-5'].includes(version)
const browser=await chromium.launch({channel:'chrome'})
try {
  for(const width of [1440,390]){
    const page=await browser.newPage({viewport:{width,height:width===390?844:900},isMobile:width===390,hasTouch:width===390,deviceScaleFactor:1})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await page.goto(url+'?inspect')
    await page.waitForFunction(()=>window.__cv?.owner().neighborhood)
    await page.getByRole('button',{name:'自由漫游',exact:true}).click()
    if(await page.locator('.environment-toggle[aria-expanded="true"]').count()) await page.locator('.environment-toggle').click()
    await page.evaluate(()=>window.__cv.rig().go('hub'))
    await page.waitForFunction(()=>!window.__cv.rig().moving)
    await page.evaluate(()=>window.WorldState.set({season:'winter',timeOfDay:'night',weather:'snow',festival:'christmas'}))
    if(sampledSound){
      await page.getByRole('button',{name:'开启小镇声音'}).click()
      await page.waitForFunction(()=>window.WorldState.sound.beds.has('night'))
    }
    await page.waitForTimeout(3200)
    for(let i=0;i<3;i++){
      const {fps,p95FrameMs,callsRange,gpu,buffer}=await page.evaluate(()=>window.__cv.sample(3000))
      rows.push({width,pass:i+1,fps,p95FrameMs,callsRange,gpu,buffer})
    }
    if(width===1440 && !sampledSound){
      const shot=await page.evaluate(()=>{const t=window.__cv.owner();t.clouds.render(t.renderer,t.scene,t.rig.camera);return t.canvas.toDataURL('image/jpeg',.95).split(',')[1]})
      await writeFile(out+'/glow-phase-'+version+'.jpg',Buffer.from(shot,'base64'))
    }
    await page.close()
  }
  if(errors.length)throw Error(errors.join('\n'))
}finally{await browser.close();await writeFile(out+'/performance-'+version+'.json',JSON.stringify({rows,errors},null,2)+'\n')}
