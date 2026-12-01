import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const closeUps=[],results=[],out='reports/cloud-volume/'
try{
 const page=await browser.newPage({viewport:{width:1080,height:780}})
 await page.goto('http://127.0.0.1:49252/?scene=town')
 await page.waitForFunction(()=>window.study?.stats().draws>100)
 for(const [name,w,h] of [['desktop',1080,780],['portrait',390,844],['landscape',844,390]]){
   await page.setViewportSize({width:w,height:h});await page.waitForTimeout(150)
   const rows=await page.evaluate(async name=>{
     const rows=[],sample=document.createElement('canvas');sample.width=150;sample.height=100
     const ctx=sample.getContext('2d',{willReadFrequently:true}),canvas=document.querySelector('#view')
     for(const night of [0,1]){
       await study.configure({night,paused:true,quality:name==='desktop'?'standard':'low',clock:0})
       for(const polar of [.0001,.16,.75,1.12])for(let angle=0;angle<360;angle+=45){
         study.pose(angle*Math.PI/180,polar,.12);study.draw();ctx.drawImage(canvas,0,0,150,100)
         const pixels=ctx.getImageData(0,0,150,100).data
         let blank=0,low=255,high=0
         for(let y=0;y<100;y++)for(let x=0;x<150;x++){
           if(x>5&&x<144&&y>5&&y<94)continue
           const k=(150*y+x)*4,shade=pixels[k+1]
           if(pixels[k+3]===0||(pixels[k]<4&&shade<4&&pixels[k+2]<4))blank++
           low=Math.min(low,shade);high=Math.max(high,shade)
         }
         rows.push({device:name,night,polar,angle,zoom:study.stats().zoom,blank,contrast:high-low})
       }
     }
     return rows
   },name)
   assert(rows.every(r=>r.blank===0&&r.zoom===.12&&r.contrast>2))
   results.push(...rows)
   await page.evaluate(async()=>{await study.configure({night:0});study.view('hero',.72)})
   if(name!=='desktop')await page.locator('canvas').screenshot({path:out+name+'.jpg',type:'jpeg',quality:93})
   console.log(name,rows.length,'checked')
 }
 await page.close()
 const close=await browser.newPage({viewport:{width:1080,height:780}})
 await close.goto('http://127.0.0.1:49252')
 await close.waitForFunction(()=>window.study?.stats().frames>5)
 for(const mode of ['A','B','C']){
   await close.evaluate(async mode=>{await study.configure({mode,scene:'single',quality:'standard',paused:true});study.view('hero',3.1)},mode)
   await close.waitForTimeout(300)
   const m=await close.evaluate(()=>study.measure(55))
   const sorted=m.gpu.toSorted((a,b)=>a-b)
   closeUps.push({...m,gpu50:sorted[27],gpu95:sorted[51]})
 }
 writeFileSync(out+'closeup-performance.json',JSON.stringify(closeUps,null,2))
}finally{writeFileSync(out+'coverage.json',JSON.stringify(results,null,2));await browser.close()}
