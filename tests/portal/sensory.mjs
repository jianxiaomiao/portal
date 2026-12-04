import assert from 'node:assert/strict'
import {mkdtemp,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright'

const url=process.env.PORTAL_URL || 'http://127.0.0.1:4684/', out=process.env.CAPTURE_DIR || 'reports/phase-6'
const browser=await chromium.launch({channel:'chrome'})
const scratch=await mkdtemp(join(tmpdir(),'codeville-recording-'))
const report={views:[],errors:[],sound:[],gestures:{}}
try {
  for (const width of [390,1440]) {
    const page=await browser.newPage({viewport:{width,height:width===390?844:900},isMobile:width===390,hasTouch:width===390})
    page.setDefaultTimeout(15000)
    page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
    page.on('pageerror',e=>report.errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)report.errors.push(r.url())})
    const audioRequests=[]
    page.on('request',r=>{if(/\.(mp3|wav|ogg|m4a)(\?|$)/i.test(r.url()))audioRequests.push(r.url())})
    await page.goto(url+'?inspect')
    await page.waitForFunction(()=>window.__cv?.owner().neighborhood && document.querySelector('.ot-track:not(.drafting)'))
    await page.waitForTimeout(1400)
    assert.ok(await page.evaluate(()=>!window.WorldState.sound.ctx))
    assert.deepEqual(audioRequests,[])
    assert.deepEqual(await page.locator('.ot-nav-links > *').allTextContents().then(a=>a.map(s=>s.trim())),['自由漫游','作品 ≡','GitHub ↗'])
    const layout=await page.evaluate(()=>{
      const style=getComputedStyle(document.querySelector('.ot-subtitle'))
      const bounds=s=>document.querySelector(s).getBoundingClientRect()
      return {background:style.backgroundColor,padding:style.padding,border:style.borderWidth,radius:style.borderRadius,
        gap:bounds('.ot-nav-tools').left-bounds('.ot-brand').right,outer:innerWidth-bounds('.ot-sound').right,
        button:bounds('.ot-sound').width,coldRequests:performance.getEntriesByType('resource').filter(r=>r.name.includes('/audio/')).length}
    })
    assert.equal(layout.background,'rgba(0, 0, 0, 0)');assert.equal(layout.padding,'0px');assert.equal(layout.radius,'0px')
    assert.ok(layout.gap>32 && layout.outer>=16)
    const box=await page.locator('.ot-subtitle').boundingBox()
    assert.ok(box.x>=0 && box.x+box.width<=width && box.height<34)
    const cue=await page.locator('.ot-explore-cue').boundingBox()
    assert.ok(cue.y+cue.height<box.y || cue.x>box.x+box.width)
    await page.screenshot({path:out+'/home-'+width+'.jpg',quality:91})
    if(width===390){
      // Rejected autoplay permission must leave the control muted and safe to retry.
      await page.evaluate(()=>{window.unblockAudio=AudioContext.prototype.resume;AudioContext.prototype.resume=()=>Promise.reject(new DOMException('denied','NotAllowedError'))})
      await page.getByRole('button',{name:'开启小镇声音'}).click()
      assert.equal(await page.evaluate(()=>window.WorldState.sound.enabled),false)
      await page.evaluate(()=>{AudioContext.prototype.resume=window.unblockAudio})
    }
    await page.getByRole('button',{name:'开启小镇声音'}).click()
    await page.waitForFunction(()=>window.WorldState.sound.ctx?.state==='running' && window.WorldState.sound.enabled)
    await page.getByRole('button',{name:'关闭小镇声音'}).click()
    await page.waitForFunction(()=>window.WorldState.sound.bus.gain.value===0)
    assert.equal(await page.evaluate(()=>window.WorldState.sound.bus.gain.value),0)
    await page.getByRole('button',{name:'开启小镇声音'}).click()
    await page.waitForFunction(()=>window.WorldState.sound.beds.has('day'))
    assert.deepEqual(audioRequests.map(u=>u.split('/').pop()),['ambience-day.mp3'])
    await page.getByRole('button',{name:'自由漫游',exact:true}).click()
    await page.getByRole('region',{name:'小镇环境'}).waitFor()
    await page.getByRole('button',{name:'环境',exact:false}).first().click()
    await page.getByRole('button',{name:'退出漫游'}).click()
    await page.getByRole('button',{name:'自由漫游',exact:true}).click()
    assert.equal(await page.locator('.environment-toggle').getAttribute('aria-expanded'),'false')
    async function view(name){
      await page.evaluate(name=>window.__cv.rig().go(name),name)
      await page.waitForFunction(()=>!window.__cv.rig().moving)
    }
    async function point(kind,index=0){
      return page.evaluate(([kind,index])=>{
        const t=window.__cv.owner(), n=t.neighborhood, p=t.rig.camera.position.clone(),r=t.canvas.getBoundingClientRect()
        if(kind==='fish'){
          const a=n.river.fish.instanceMatrix.array
          // Pick a visible patch alongside a fish. A bridge, tree or HUD may
          // cover a particular swimmer as the school advances along the canal.
          const water=t.scene.getObjectByName('Quay.Water'), ray=t.picker.ray
          for(let j=0;j<n.river.fish.count;j++) for(const dz of [0,.7,-.7,1.5,-1.5]){
            const i=(j+index)%n.river.fish.count
            p.set(a[16*i+12],-.22,a[16*i+14]+dz).project(t.rig.camera)
            const x=(p.x+1)*r.width/2,y=(1-p.y)*r.height/2
            if(document.elementFromPoint(r.left+x,r.top+y)!==t.canvas) continue
            const front=t.picker.hit(x,y), mask=ray.layers.mask
            ray.layers.enable(1)
            const surface=ray.intersectObject(water,false)[0]
            ray.layers.mask=mask
            if(surface && surface.distance<=(front?.distance??Infinity)+.025 && Math.hypot(surface.point.x-a[16*i+12],surface.point.z-a[16*i+14])<2.5)
              return {x:r.left+x,y:r.top+y}
          }
          throw Error('No visible water near the school')
        }else if(kind==='person'){
          const w=n.people[index];p.set(w.x,w.y+.79,w.z)
        }else p.copy((kind==='car'?n.carCenters:n.birdCenters)[index])
        p.project(t.rig.camera)
        return {x:r.x+(p.x+1)*r.width/2,y:r.y+(1-p.y)*r.height/2}
      },[kind,index])
    }
    const tap=async(kind,i)=>{const p=await point(kind,i);assert.ok(p.x>=0&&p.x<width&&p.y>=0&&p.y<(width===390?844:900),kind+' '+JSON.stringify(p));if(width===390)await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y)}
    const sound=()=>page.evaluate(()=>{const s=window.WorldState.sound;return {enabled:s.enabled,ducked:s.ducked,state:s.ctx.state,gain:s.bus.gain.value}})
    if(width===1440){
      await page.evaluate(()=>{const s=window.WorldState.sound, cue=s.cue.bind(s); window.played=[];s.cue=(type,pan)=>{window.played.push(type);cue(type,pan)}})
      await view('quay')
      await page.screencast.start({path:join(scratch,'picture.webm'),size:{width:1200,height:750}})
      await page.evaluate(()=>{
        const sound=window.WorldState.sound, output=sound.ctx.createMediaStreamDestination()
        sound.bus.connect(output)
        const mic=new MediaRecorder(output.stream,{mimeType:'audio/webm;codecs=opus'})
        const parts=[]
        mic.ondataavailable=e=>parts.push(e.data)
        window.finishRecording=()=>new Promise(resolve=>{
          mic.onstop=async()=>{
            sound.bus.disconnect(output)
            output.stream.getTracks().forEach(t=>t.stop())
            const reader=new FileReader()
            reader.onload=()=>resolve(reader.result.split(',')[1])
            reader.readAsDataURL(new Blob(parts,{type:'audio/webm'}))
          }
          mic.stop()
        })
        mic.start()
      })
      const start=Date.now()
      await page.evaluate(()=>window.WorldState.set({weather:'rain'}))
      await page.waitForFunction(()=>window.WorldState.sound.beds.get('rain')?.gain.gain.value>.75)
      for(let i=0;i<7;i++){
        await tap('fish',i)
        if(await page.evaluate(()=>Math.max(...window.__cv.owner().neighborhood.river.rush)>0))break
        await page.waitForTimeout(45)
      }
      assert.ok(await page.evaluate(()=>Math.max(...window.__cv.owner().neighborhood.river.rush)>0))
      await page.waitForTimeout(480)
      await view('hub')
      await page.evaluate(()=>window.WorldState.set({weather:'snow',season:'winter',timeOfDay:'night',festival:'christmas'}))
      await page.waitForFunction(()=>{const lamps=window.__cv.owner().atmosphere.climate.lamps.value;return lamps[0]>lamps[8]+.1})
      report.gestures.wave=await page.evaluate(()=>Array.from(window.__cv.owner().atmosphere.climate.lamps.value))
      await page.waitForTimeout(1300)
      await tap('bird')
      assert.ok(await page.evaluate(()=>window.__cv.owner().neighborhood.flight>=0))
      await page.getByRole('button',{name:'退出漫游'}).click()
      await page.getByRole('button',{name:'作品 ≡'}).click()
      await page.locator('.file-list button').filter({hasText:'NewCrisp'}).click()
      const post=page.locator('.trial-card.newcrisp')
      await post.locator('input').fill('雨停了，河灯亮了。')
      await post.locator('form button').click()
      await post.locator('.postmark').waitFor()
      await page.waitForTimeout(Math.max(850,13250-(Date.now()-start)))
      const recording=await page.evaluate(()=>window.finishRecording())
      await page.screencast.stop()
      await writeFile(join(scratch,'sound.webm'),Buffer.from(recording,'base64'))
      execFileSync(process.env.FFMPEG_BINARY || 'ffmpeg',['-loglevel','error','-y','-i',join(scratch,'picture.webm'),'-i',join(scratch,'sound.webm'),'-map','0:v','-map','1:a','-c:v','libx264','-preset','fast','-crf','21','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','-shortest',out+'/soundscape.mp4'])
      report.gestures.audioCuesInRecording=await page.evaluate(()=>window.played.slice())
      await page.keyboard.press('Escape')
      await page.getByRole('button',{name:'自由漫游',exact:true}).click()
      await view('market'); await tap('car',1)
      assert.ok(await page.evaluate(()=>window.__cv.owner().neighborhood.clock-window.__cv.owner().neighborhood.flashes[1]<.6))
      await view('quay')
      const p=await point('person',0)
      await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(p.x+18,p.y+6,{steps:4});await page.mouse.up()
      assert.equal(await page.locator('.resident-reply').count(),0)
      await page.mouse.move(p.x,p.y);await page.mouse.down();await page.waitForTimeout(440);await page.mouse.up()
      assert.equal(await page.locator('.resident-reply').count(),0)
      report.gestures.cues=await page.evaluate(()=>window.played)
      assert.ok(['festival','stamp','water','page'].every(cue=>report.gestures.cues.includes(cue)))
      assert.ok(!report.gestures.cues.includes('bird') && !report.gestures.cues.includes('car'))
      report.loops=await page.evaluate(async()=>{
        const s=window.WorldState.sound
        return Promise.all(['day','rain','night'].map(async(id)=>{
          const b=await s.buffers.get('ambience-'+id)
          const edge=Math.floor(Math.min(10,b.duration)*b.sampleRate)-1
          const joins=Array.from({length:b.numberOfChannels},(_,ch)=>{const p=b.getChannelData(ch);return Math.abs(p[edge]-p[0])})
          return {id,seconds:b.duration,channels:b.numberOfChannels,joins}
        }))
      })
      assert.ok(report.loops.every(b=>Math.abs(b.seconds-10)<.001 && Math.max(...b.joins)<.0001))
      assert.equal(new Set(audioRequests).size,7)
      assert.equal(audioRequests.length,7)
      await page.getByRole('button',{name:'退出漫游'}).click()
      await page.getByRole('button',{name:'工作室室内 · 案头藏书'}).click()
      await page.getByRole('button',{name:/翻开.*不可见之境/}).click()
      await page.locator('.ot-book-theater.is-open').waitFor()
      await page.waitForFunction(()=>window.WorldState.sound.ducked && window.WorldState.sound.bus.gain.value===0)
      report.sound.push(await sound())
      assert.ok(report.sound.at(-1).ducked && report.sound.at(-1).gain===0)
      await page.getByRole('button',{name:'← 合书返回工作室'}).click()
      await page.waitForFunction(()=>!window.WorldState.sound.ducked && window.WorldState.sound.bus.gain.value>.6)
      report.sound.push(await sound())
      await page.getByRole('button',{name:'作品 ≡'}).click()
      await page.locator('.file-list button').filter({hasText:'NewCrisp'}).click()
      const card=page.locator('.trial-card.newcrisp')
      await card.waitFor()
      await card.locator('input,textarea').first().fill('河边的冬夜很安静。')
      await card.locator('form button').click()
      await page.waitForFunction(()=>window.played.includes('stamp'))
      report.sound.push({cues:await page.evaluate(()=>window.played)})
      const release=await page.evaluate(async()=>{
        const s=window.WorldState.sound,c=s.ctx
        s.dispose();await new Promise(r=>setTimeout(r,80))
        return {context:c.state,nodes:s.voices.size,buffers:s.buffers.size}
      })
      assert.equal(release.context,'closed');assert.equal(release.nodes,0);assert.equal(release.buffers,0)
      report.sound.push(release)
    }else{
      await view('quay')
      await tap('fish')
      assert.ok(await page.evaluate(()=>window.__cv.owner().atmosphere.climate.touchRipple.value.z<1))
      await tap('person',1);await page.locator('.resident-reply').waitFor()
    }
    report.views.push({width,layout,subtitle:box,townAudioRequests:audioRequests})
    await page.close()
  }
  const explore=await browser.newPage({viewport:{width:390,height:844}})
  explore.on('pageerror',e=>report.errors.push(e.message))
  explore.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
  explore.on('response',r=>{if(r.status()>=400)report.errors.push(r.url())})
  await explore.goto(url+'explore/?inspect')
  await explore.getByRole('button',{name:'开启小镇声音'}).click()
  await explore.evaluate(()=>window.WorldState.set({weather:'rain'}))
  await explore.waitForFunction(()=>window.WorldState.sound.beds.get('rain')?.gain.gain.value>.8)
  const rain=await explore.evaluate(()=>(window.WorldState.sound.beds.get('rain')?.gain.gain.value || 0))
  assert.ok(rain>.09)
  await explore.evaluate(()=>window.WorldState.set({weather:'clear'}))
  await explore.waitForFunction(()=>(window.WorldState.sound.beds.get('rain')?.gain.gain.value||0)===0)
  assert.ok(await explore.evaluate(()=>(window.WorldState.sound.beds.get('rain')?.gain.gain.value || 0)<.001))
  // A corrupt recording should fade to silence or leave the playing bed intact;
  // the next selection can retry the same sample without reloading the page.
  await explore.route('**/audio/ambience-night.mp3',r=>r.fulfill({status:200,contentType:'audio/mpeg',body:'corrupt recording'}),{times:1})
  const failedSample=explore.waitForResponse('**/audio/ambience-night.mp3')
  await explore.evaluate(()=>window.WorldState.set({timeOfDay:'night'}))
  await failedSample
  await explore.waitForFunction(()=>!window.WorldState.sound.buffers.has('ambience-night') && window.WorldState.sound.beds.has('day'))
  await explore.evaluate(()=>{window.WorldState.set({timeOfDay:'day'});window.WorldState.set({timeOfDay:'night'})})
  await explore.waitForFunction(()=>window.WorldState.sound.beds.get('night')?.gain.gain.value>.6)
  report.sound.push({recoveredFromInvalidSample:true})
  await explore.close()
  report.sound.push({standaloneRain:rain,clearRain:0})
  assert.deepEqual(report.errors,[])
} finally {await browser.close();await rm(scratch,{recursive:true,force:true});await writeFile(out+'/sensory.json',JSON.stringify(report,null,2)+'\n')}
