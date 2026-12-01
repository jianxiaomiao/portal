import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out='reports/cloud-banks/',url='http://127.0.0.1:49256'
const b=await chromium.launch({channel:'chrome'})
const page=await b.newPage({viewport:{width:1400,height:950},deviceScaleFactor:1})
const result={errors:[],films:{},coverage:[]}
page.on('pageerror',e=>result.errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')result.errors.push(m.text())})
const set=opts=>page.evaluate(opts=>study.configure(opts),opts)
const pose=(a=.32,p=.86,z=1,target)=>page.evaluate(args=>study.pose(...args),[a,p,z,target])
async function shot(file){
  await page.waitForTimeout(140)
  const img=await page.locator('#view').screenshot({type:'jpeg',quality:96})
  if(file)writeFileSync(out+file+'.jpg',img)
  return img.toString('base64')
}
async function sheet(file,entries,cols,width){
  const jpg=await page.evaluate(async({entries,cols,width})=>{
    const pad=9,caption=34,h=Math.round(width*.50),c=document.createElement('canvas')
    c.width=cols*width+(cols+1)*pad;c.height=Math.ceil(entries.length/cols)*(h+caption+pad)+pad
    const g=c.getContext('2d');g.fillStyle='#f5f5ee';g.fillRect(0,0,c.width,c.height)
    for(const [i,[label,src]] of entries.entries()){
      const img=new Image();img.src='data:image/jpeg;base64,'+src;await img.decode()
      const x=pad+(i%cols)*(width+pad),y=pad+Math.floor(i/cols)*(h+caption+pad)
      // Contain native camera images, including portrait variants.
      const scale=Math.min(width/img.width,h/img.height),w=img.width*scale,ih=img.height*scale
      g.drawImage(img,x+(width-w)/2,y+(h-ih)/2,w,ih)
      g.fillStyle='#243c3a';g.font='500 16px "PingFang SC",system-ui';g.fillText(label,x+4,y+h+24)
    }
    return c.toDataURL('image/jpeg',.95).split(',')[1]
  },{entries,cols,width})
  writeFileSync(out+file+'.jpg',Buffer.from(jpg,'base64'))
}
async function film(kind,ms){
  const {data,...meta}=await page.evaluate(async({kind,ms})=>{
    const canvas=document.getElementById('view'),stream=canvas.captureStream(30),chunks=[]
    const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:5500000})
    const stopped=new Promise(r=>rec.onstop=r)
    rec.ondataavailable=e=>chunks.push(e.data)
    const before=study.stats(),start=performance.now();rec.start()
    if(kind==='drift')await new Promise(ok=>setTimeout(ok,ms))
    else await study.film(kind,ms)
    rec.stop();await stopped;const after=study.stats()
    stream.getTracks().forEach(t=>t.stop())
    const blob=new Blob(chunks,{type:'video/webm'}),video=document.createElement('video'),url=URL.createObjectURL(blob)
    video.src=url;video.muted=true;await new Promise((ok,no)=>{video.onloadeddata=ok;video.onerror=no})
    const size=[video.videoWidth,video.videoHeight];video.removeAttribute('src');video.load();URL.revokeObjectURL(url)
    const data=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.readAsDataURL(blob)})
    return {size,seconds:(performance.now()-start)/1000,frames:after.frames-before.frames,clockDelta:after.clock-before.clock,bytes:blob.size,data}
  },{kind,ms})
  assert(meta.frames>100&&meta.bytes>50000&&meta.size[0]>500)
  result.films[kind]=meta;writeFileSync(out+kind+'.webm',Buffer.from(data,'base64'));console.log(kind,meta.seconds)
}
try{
 await page.goto(url);await page.waitForFunction(()=>window.study?.stats().townMeshes>300&&study.stats().frames>3)
 const combos={}
 for(const night of [0,1]){
   const rows=[]
   for(const mode of ['C1','C2','C3']){
     await set({mode,scene:'town',night,quality:'standard',clock:0,paused:true});await pose()
     const s=await shot(mode+'-'+(night?'night':'day'))
     rows.push([mode+' · '+({C1:'稀疏立体云海',C2:'多层沉浸式云海',C3:'童话微缩云界'}[mode]),s])
   }
   combos[night]=rows
   await sheet(night?'towns-night':'towns-day',rows,3,550)
 }
 await sheet('towns',combos[0].concat(combos[1]),3,480)
 console.log('towns')
 const forms=[]
 for(const [form,name] of ['横展积云','耸立积云','复合云峰','厚实底云','消散薄云'].entries()){
   await set({scene:'single',mode:'C2',night:0,form,quality:'high'});await pose(.49,1.24,.82)
   forms.push([name,await shot()])
 }
 await sheet('forms',forms,5,370)
 const portraits=[]
 for(const [label,form,a,p,n] of [['复合云峰 · 顺光',2,.24,1.43,0],['复合云峰 · 背光',2,3.26,1.41,0],['耸立积云 · 侧光',1,1.64,1.36,0],['耸立积云 · 月光',1,2.82,1.31,1]]){
   await set({form,night:n});await pose(a,p,.93);portraits.push([label,await shot()])
 }
 await sheet('portraits',portraits,2,590)
 await set({scene:'town',quality:'standard',night:0,mode:'C2',clock:0})
 const zooms=[]
 for(const z of [3.1,1,.55,.28,.12]){
   await pose(.32,.86,z,z===3.1?[-9.5,2.8,-7]:undefined)
   zooms.push([z.toFixed(2)+'× · '+(z===3.1?'Nexus 近景':z===1?'全镇总览':z===.12?'最大缩远':'小镇与云海'),await shot('zoom-'+z)])
 }
 await sheet('zooms',zooms,5,400)
 const angles=[]
 for(const n of [0,1]){
   await set({night:n})
   for(const [label,az,phi] of [['鸟瞰',.12,.0001],['近水平侧面',1.52,1.492],['反向',Math.PI+.1,.99]]){
     await pose(az,phi,1);angles.push([label+' · '+(n?'夜色':'日光'),await shot()])
   }
 }
 await sheet('angles',angles,3,490)
 const coast=[]
 for(const [label,a,p,target,n] of [['滨水河口',.34,.95,[-22,.4,8],0],['前景道路末端',Math.PI*.18,1.18,[16,.45,16],0],['住宅街背侧',Math.PI+.1,1.21,[-9,.9,-21],1],['街市与外侧云肩',1.42,.99,[23,.6,-3],1]]){
   await set({night:n});await pose(a,p,2.25,target);coast.push([label,await shot()])
 }
 await sheet('coast',coast,2,580)
 const levels=[]
 for(const [q,label] of [['high','高画质'],['standard','标准画质'],['low','轻量画质']]){
   await set({quality:q,clock:0,night:0});await pose();levels.push([label,await shot()])
 }
 await sheet('quality',levels,3,485)
 for(const [name,width,height] of [['desktop',1400,950],['portrait',390,844],['landscape',844,390]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(130)
   await set({quality:name==='desktop'?'standard':'low'})
   for(const night of [0,1]){
     await set({night})
     if(name!=='desktop'){
       await pose(.32,.86,name==='portrait'?.61:.95);await shot(name+'-'+(night?'night':'day'))
     }
     const scan=await page.evaluate(()=>{
       const c=document.createElement('canvas');c.width=100;c.height=70;const g=c.getContext('2d',{willReadFrequently:true}),rows=[]
       for(const p of [.0001,.86,1.492])for(let k=0;k<8;k++){
         study.pose(k*Math.PI/4,p,.12);study.draw();g.drawImage(document.getElementById('view'),0,0,100,70)
         const pix=g.getImageData(0,0,100,70).data;let empty=0,lo=255,hi=0
         for(let y=0;y<70;y++)for(let x=0;x<100;x++){
           if(y>4&&y<65&&x>4&&x<95)continue
           const i=(100*y+x)*4;if(!pix[i+3]||Math.max(...pix.subarray(i,i+3))<4)empty++
           lo=Math.min(lo,pix[i+1]);hi=Math.max(hi,pix[i+1])
         }
         rows.push({az:k*45,polar:p,empty,span:hi-lo})
       }return rows
     })
     assert(scan.every(r=>r.empty===0));result.coverage.push({name,night,scan})
   }
 }
 await page.setViewportSize({width:1240,height:840});await page.waitForTimeout(160)
 for(const [kind,time] of [['orbit',11000],['zoom',11000],['theme',8200],['drift',18000]]){
   await set({mode:'C2',quality:'standard',clock:0,night:0,paused:kind!=='drift'})
   if(kind==='drift')await pose(.38,1.11,1.75,[-18,1,10]);else if(kind==='zoom')await pose(.32,.86,3.1,[-9.5,2.8,-7]);else await pose()
   await film(kind,time)
 }
 assert(result.films.drift.clockDelta>14);assert(!result.errors.length)
}finally{
 writeFileSync(out+'capture.json',JSON.stringify(result,null,2));await b.close()
}
