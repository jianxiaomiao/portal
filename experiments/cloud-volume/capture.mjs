import {chromium} from 'playwright'
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const gallery='reports/cloud-volume/'
const b=await chromium.launch({channel:'chrome'})
const p=await b.newPage({viewport:{width:1220,height:880}})
const townOnly=process.argv.includes('--town-only')
const layersOnly=process.argv.includes('--layers-only')
const errors=[],records=(townOnly||layersOnly)?JSON.parse(readFileSync(gallery+'capture.json','utf8')):{}
p.on('pageerror',e=>errors.push(e.message))
p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
const set=o=>p.evaluate(o=>study.configure(o),o)
const reset=(v='hero',z=1)=>p.evaluate(([v,z])=>study.view(v,z),[v,z])
async function shot(){
  await p.waitForTimeout(130)
  return (await p.locator('canvas').screenshot({type:'jpeg',quality:94})).toString('base64')
}
async function board(name,entries,cols,width=530){
  const bytes=await p.evaluate(async({entries,cols,width})=>{
    const pad=8,band=36,h=Math.round(width*.515),c=document.createElement('canvas')
    c.width=cols*(width+pad)+pad;c.height=Math.ceil(entries.length/cols)*(h+band+pad)+pad
    const ctx=c.getContext('2d');ctx.fillStyle='#f6f6f0';ctx.fillRect(0,0,c.width,c.height)
    for(const [i,[label,jpg]] of entries.entries()){
      const img=new Image();img.src='data:image/jpeg;base64,'+jpg;await img.decode()
      const x=pad+(i%cols)*(width+pad),y=pad+Math.floor(i/cols)*(h+band+pad)
      ctx.drawImage(img,x,y,width,h);ctx.fillStyle='#253d3b';ctx.font='500 16px "PingFang SC", system-ui';ctx.fillText(label,x+7,y+h+24)
    }
    return c.toDataURL('image/jpeg',.94).split(',')[1]
  },{entries,cols,width})
  writeFileSync(gallery+name+'.jpg',Buffer.from(bytes,'base64'))
}
async function orbit(mode){
  const {data,...meta}=await p.evaluate(async()=>{
    const canvas=document.getElementById('view'),chunks=[],stream=canvas.captureStream(30)
    const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:4500000})
    rec.ondataavailable=e=>chunks.push(e.data)
    const end=new Promise(done=>rec.onstop=done);const before=performance.now(),first=study.stats().frames
    rec.start();await study.orbit(8500);rec.stop();await end;stream.getTracks().forEach(t=>t.stop())
    const blob=new Blob(chunks,{type:'video/webm'})
    const link=URL.createObjectURL(blob),v=document.createElement('video');v.src=link;v.muted=true
    await new Promise((ok,no)=>{v.onloadeddata=ok;v.onerror=no})
    const size=[v.videoWidth,v.videoHeight];v.removeAttribute('src');v.load();URL.revokeObjectURL(link)
    const data=await new Promise(ok=>{const reader=new FileReader();reader.onload=()=>ok(reader.result.split(',')[1]);reader.readAsDataURL(blob)})
    return {data,size,seconds:(performance.now()-before)/1000,rendered:study.stats().frames-first,bytes:blob.size}
  })
  assert(meta.rendered>120&&meta.bytes>20000);records[mode]=meta
  writeFileSync(gallery+mode+'-orbit.webm',Buffer.from(data,'base64'))
}
try{
 await p.goto('http://127.0.0.1:49252')
 await p.waitForFunction(()=>window.study?.stats().frames>3)
 if(layersOnly){
   await set({mode:'C',scene:'layers',night:0,paused:true,clock:0});await reset()
   await orbit('C-layers')
 }else{
 const compare=[]
 for(const mode of townOnly?[]:['A','B','C']){
   await set({mode,scene:'single',night:0,paused:true,clock:0})
   const views=[]
   for(const [key,label] of [['front','正面'],['side','右侧'],['back','背面'],['top','正上方']]){
     await reset(key,1.2);views.push([mode+' · '+label,await shot()])
   }
   await board(mode+'-four',views,2)
   await reset('hero',1);await orbit(mode)
   const context=[]
   for(const [scene,night,label] of [['layers',0,'分层 · 日光'],['layers',1,'分层 · 夜色'],['plinth',0,'地台 · 日光'],['plinth',1,'地台 · 夜色']]){
     await set({scene,night,clock:0});await reset()
     const img=await shot();context.push([mode+' · '+label,img])
     if(scene==='plinth')compare.push([mode+' · '+(night?'夜色':'日光'),img])
   }
   for(const [zoom,label] of [[3.1,'最近 3.10×'],[.12,'最远 0.12×']]){
     await set({scene:'single',night:0});await reset('hero',zoom);context.push([mode+' · 单团 · '+label,await shot()])
   }
   await board(mode+'-context',context,2)
   console.log('captured',mode)
 }
 if(!townOnly)await board('compare',compare,2,530)
 await set({scene:'town',night:0,paused:true,clock:0})
 await p.evaluate(()=>study.pose(.29,.84,1.02))
 writeFileSync(gallery+'town.jpg',Buffer.from(await shot(),'base64'))
 records.town=await p.evaluate(()=>({stats:study.stats(),model:performance.getEntriesByType('resource').filter(e=>e.name.endsWith('.glb')).map(e=>({name:new URL(e.name).pathname,bytes:e.encodedBodySize})),labSource:performance.getEntriesByType('resource').filter(e=>!e.name.includes('/vendor/')&&!e.name.endsWith('.glb')).map(e=>({name:new URL(e.name).pathname,bytes:e.encodedBodySize}))}))
 assert(records.town.stats.townMeshes>=306 && records.town.stats.size[0]>0 && !records.town.stats.contextLost && records.town.stats.draws>100)
 const test=await p.evaluate(async()=>{
    const s=study, pauseSample=s.stats().clock
    await new Promise(r=>setTimeout(r,120));const paused=s.stats().clock===pauseSample
    await s.configure({scene:'layers',paused:false})
    await new Promise(r=>setTimeout(r,180));const drift=s.stats().clock>pauseSample
    return {paused,drift}
 })
 await p.emulateMedia({reducedMotion:'reduce'})
 const reduced=await p.evaluate(async()=>{const c=study.stats().clock;await new Promise(r=>setTimeout(r,160));return c===study.stats().clock})
 await p.evaluate(()=>{window.suspension=[];document.addEventListener('visibilitychange',()=>suspension.push({hidden:document.hidden,scheduled:study.stats().scheduled,frames:study.stats().frames,clock:study.stats().clock}))})
 const cdp=await p.context().newCDPSession(p)
 await cdp.send('Page.setWebLifecycleState',{state:'frozen'})
 await new Promise(r=>setTimeout(r,450))
 await cdp.send('Page.setWebLifecycleState',{state:'active'})
 const resumed=await p.evaluate(async()=>{const f=study.stats().frames;await new Promise(r=>setTimeout(r,180));return study.stats().frames>f})
 records.lifecycle={...test,reduced,resumed,visibility:await p.evaluate(()=>window.suspension)}
 records.release=await p.evaluate(async()=>{const before=study.stats();study.dispose();const after=study.stats();await new Promise(r=>setTimeout(r,100));return {before,after,stopped:after.frames===study.stats().frames}})
 records.errors=errors;console.log('release',records.release.after,'errors',errors)
 assert(test.paused&&test.drift&&reduced&&resumed&&records.release.stopped&&records.release.after.geometries===0&&records.release.after.textures===0&&!errors.length)
 }
}finally{mkdirSync(gallery,{recursive:true});writeFileSync(gallery+'capture.json',JSON.stringify(records,null,2));await b.close()}
