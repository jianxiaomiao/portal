import {chromium} from 'playwright'
import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const out='reports/cloud-banks/',url='http://127.0.0.1:49256/'
try{
  const page=await browser.newPage({viewport:{width:700,height:520}})
  // Instrument a private browser response. Mark exterior vertical faces
  // before applying the study's coast absorption, preserving the final depth test.
  await page.route('**/deck.js',async route=>{
    let js=readFileSync('experiments/cloud-banks/deck.js','utf8')
    js=js.replace('compile.call(this,shader,renderer);Object.assign(shader.uniforms,uniforms)',
      'compile.call(this,shader,renderer);Object.assign(shader.uniforms,uniforms);shader.uniforms.wallAudit={get value(){return window.wallAudit??0}}')
      .replace("shader.fragmentShader='varying vec3 shoreWorld;","shader.fragmentShader='uniform float wallAudit; varying vec3 shoreWorld;")
      .replace('float mist=inlet(p);',`float vertical=abs(normalize(cross(dFdx(shoreWorld),dFdy(shoreWorld))).y);
             if(wallAudit>.5 && d>-1.6 && shoreWorld.y<-.27 && shoreWorld.y> -1.13 && vertical<.30)
                outgoingLight=vec3(1.,0.,1.);
             float mist=inlet(p);`)
      .replace('outgoingLight=mix(outgoingLight,cloudColor(p,deckAt(p)),edge);','if(wallAudit<1.5)outgoingLight=mix(outgoingLight,cloudColor(p,deckAt(p)),edge);')
    await route.fulfill({contentType:'text/javascript',body:js})
  })
  await page.goto(url);await page.waitForFunction(()=>window.study?.stats().townMeshes>300&&study.stats().frames>2)
  const proof=await page.evaluate(async()=>{
    const c=document.createElement('canvas');c.width=420;c.height=225;const g=c.getContext('2d',{willReadFrequently:true}),rows=[]
    function count(){
      study.draw();g.drawImage(document.getElementById('view'),0,0,420,225)
      const px=g.getImageData(0,0,420,225).data;let n=0
      for(let i=0;i<px.length;i+=4)if(px[i]>188&&px[i+1]<56&&px[i+2]>184)n++
      return n
    }
    for(const [mode,quality,night,clock] of [['C1','standard',0,0],['C2','low',1,0],['C2','high',0,180],['C3','standard',1,300]]){
      await study.configure({mode,quality,night,clock,paused:true})
      for(const polar of [.16,.86,1.492])for(let i=0;i<8;i++){
        study.pose(i*Math.PI/4,polar,.82)
        window.wallAudit=2;await study.configure({clouds:false});const uncovered=count()
        window.wallAudit=1;await study.configure({clouds:true});const residual=count()
        rows.push({mode,quality,night,clock,az:i*45,polar,uncovered,residual})
      }
    }
    return rows
  })
  const sum=(k)=>proof.reduce((n,r)=>n+r[k],0)
  assert(sum('uncovered')>100)
  writeFileSync(out+'sidewalls.json',JSON.stringify({width:420,height:225,uncovered:sum('uncovered'),residual:sum('residual'),rows:proof},null,2))
  console.log('exterior face samples',sum('uncovered'),sum('residual'))
  await page.close()
  const mobile=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true})
  await mobile.goto(url);await mobile.waitForFunction(()=>window.study?.stats().draws>100)
  await mobile.locator('#quality').selectOption('low')
  await mobile.locator('#view').scrollIntoViewIfNeeded()
  const b=await mobile.locator('#view').boundingBox(),cdp=await mobile.context().newCDPSession(mobile)
  const zoomBefore=await mobile.evaluate(()=>study.stats().zoom)
  const y=b.y+b.height/2,cx=b.x+b.width/2
  const event=(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:cx-d,y,id:0},{x:cx+d,y,id:1}]:[]})
  await event('touchStart',30);for(let d=34;d<70;d+=5)await event('touchMove',d);await event('touchEnd',0)
  const zoomAfter=await mobile.evaluate(()=>study.stats().zoom)
  assert(zoomBefore<.8&&zoomAfter>zoomBefore)
  for(const [name,width,height,zoom] of [['portrait',390,844,.60],['landscape',844,390,.9]]){
    await mobile.setViewportSize({width,height});await mobile.waitForTimeout(120)
    for(const night of [0,1]){
      await mobile.evaluate(night=>study.configure({paused:true,clock:0,night}),night)
      await mobile.locator('[data-view="hero"]').click()
      await mobile.waitForTimeout(100)
      await mobile.locator('#view').screenshot({path:out+name+'-'+(night?'night':'day')+'.jpg',quality:94,type:'jpeg'})
    }
  }
  writeFileSync(out+'touch.json',JSON.stringify({simulation:true,zoomBefore,zoomAfter,state:await mobile.evaluate(()=>study.stats())},null,2))
}finally{await browser.close()}
