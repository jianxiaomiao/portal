import assert from 'node:assert/strict'
import {mkdtemp,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright'

const url=process.env.PORTAL_URL || 'http://127.0.0.1:4674/', out='reports/phase-5'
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
    await page.waitForTimeout(360)
    assert.equal(await page.evaluate(()=>window.WorldState.sound.bus.gain.value),0)
    await page.getByRole('button',{name:'开启小镇声音'}).click()
    await page.getByRole('button',{name:'预览四季、天气与节日'}).click()
    await page.getByRole('region',{name:'小镇环境'}).waitFor()
    await page.getByRole('button',{name:'环境',exact:false}).first().click()
    async function view(name){
      await page.evaluate(name=>window.__cv.rig().go(name),name)
      await page.waitForFunction(()=>!window.__cv.rig().moving)
    }
    async function point(kind,index=0){
      return page.evaluate(([kind,index])=>{
        const t=window.__cv.owner(), n=t.neighborhood, p=t.rig.camera.position.clone(),r=t.canvas.getBoundingClientRect()
        if(kind==='fish'){
          const a=n.river.fish.instanceMatrix.array
          let best=0
          for(let i=0;i<n.river.fish.count;i++) if(Math.abs(a[i*16+14])>2 && Math.abs(a[i*16+14])<6){best=i;break}
          p.set(a[best*16+12],-.22,a[best*16+14])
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
      await view('residential')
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
      await page.evaluate(()=>window.WorldState.set({season:'winter',weather:'snow',timeOfDay:'night'}))
      await page.waitForTimeout(520)
      const wave=await page.evaluate(()=>Array.from(window.__cv.owner().atmosphere.climate.lamps.value))
      assert.ok(wave[0]>wave[8]);report.gestures.wave=wave
      await page.waitForTimeout(1060)
      await view('hub')
      await page.evaluate(()=>window.WorldState.calendar.preview('christmas'))
      await page.waitForTimeout(1650)
      await tap('bird')
      assert.ok(await page.evaluate(()=>window.__cv.owner().neighborhood.flight>=0))
      await page.waitForTimeout(740)
      await view('quay'); await tap('fish')
      assert.ok(await page.evaluate(()=>Math.max(...window.__cv.owner().neighborhood.river.rush)>0))
      await page.waitForTimeout(550)
      await tap('person',0)
      await page.locator('.resident-reply').waitFor()
      await page.waitForTimeout(1200)
      await view('market')
      await page.waitForTimeout(Math.max(0,10500-(Date.now()-start)))
      await tap('car',1)
      await page.waitForTimeout(Math.max(150,12500-(Date.now()-start)))
      const recording=await page.evaluate(()=>window.finishRecording())
      await page.screencast.stop()
      await writeFile(join(scratch,'sound.webm'),Buffer.from(recording,'base64'))
      execFileSync(process.env.FFMPEG_BINARY || 'ffmpeg',['-loglevel','error','-y','-i',join(scratch,'picture.webm'),'-i',join(scratch,'sound.webm'),'-map','0:v','-map','1:a','-c','copy','-shortest',out+'/town-ritual.webm'])
      report.gestures.videoMs=Date.now()-start
      assert.equal(await page.evaluate(()=>window.__cv.owner().neighborhood.flight),-1)
      assert.equal(await page.evaluate(()=>Math.max(...window.__cv.owner().neighborhood.river.rush)),0)
      await view('market'); await tap('car',1)
      assert.ok(await page.evaluate(()=>window.__cv.owner().neighborhood.clock-window.__cv.owner().neighborhood.flashes[1]<.6))
      await view('quay')
      const p=await point('person',0)
      await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(p.x+18,p.y+6,{steps:4});await page.mouse.up()
      assert.equal(await page.locator('.resident-reply').count(),0)
      await page.mouse.move(p.x,p.y);await page.mouse.down();await page.waitForTimeout(440);await page.mouse.up()
      assert.equal(await page.locator('.resident-reply').count(),0)
      report.gestures.cues=await page.evaluate(()=>window.played)
      assert.deepEqual(audioRequests,[])
      await page.getByRole('button',{name:'退出漫游'}).click()
      await page.getByRole('button',{name:'工作室室内 · 案头藏书'}).click()
      await page.getByRole('button',{name:/翻开.*不可见之境/}).click()
      await page.locator('.ot-book-theater.is-open').waitFor()
      report.sound.push(await sound())
      assert.ok(report.sound.at(-1).ducked && report.sound.at(-1).gain===0)
      await page.getByRole('button',{name:'← 合书返回工作室'}).click()
      await page.waitForFunction(()=>!window.WorldState.sound.ducked && window.WorldState.sound.bus.gain.value>.6)
      report.sound.push(await sound())
      await page.getByRole('button',{name:'索引 ≡'}).click()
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
        return {context:c.state,nodes:s.nodes.size,subscribed:s.enabled}
      })
      assert.equal(release.context,'closed');assert.equal(release.nodes,0)
      report.sound.push(release)
    }else{
      await view('quay')
      await tap('fish')
      assert.ok(await page.evaluate(()=>window.__cv.owner().atmosphere.climate.touchRipple.value.z<1))
      await tap('person',1);await page.locator('.resident-reply').waitFor()
    }
    report.views.push({width,subtitle:box,townAudioRequests:audioRequests})
    await page.close()
  }
  const explore=await browser.newPage({viewport:{width:390,height:844}})
  explore.on('pageerror',e=>report.errors.push(e.message))
  explore.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
  explore.on('response',r=>{if(r.status()>=400)report.errors.push(r.url())})
  await explore.goto(url+'explore/?inspect')
  await explore.getByRole('button',{name:'开启小镇声音'}).click()
  await explore.evaluate(()=>window.WorldState.set({weather:'rain'}))
  await explore.waitForTimeout(1600)
  const rain=await explore.evaluate(()=>window.WorldState.sound.beds[1].gain.value)
  assert.ok(rain>.09)
  await explore.evaluate(()=>window.WorldState.set({weather:'clear'}))
  await explore.waitForTimeout(1600)
  assert.ok(await explore.evaluate(()=>window.WorldState.sound.beds[1].gain.value<.001))
  await explore.close()
  report.sound.push({standaloneRain:rain,clearRain:0})
  assert.deepEqual(report.errors,[])
} finally {await browser.close();await writeFile(out+'/sensory.json',JSON.stringify(report,null,2)+'\n')}
