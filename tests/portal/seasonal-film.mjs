import { chromium } from 'playwright'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'

const out = process.env.CAPTURE_DIR || 'reports/phase-6-5'
const temp = await mkdtemp(join(tmpdir(),'codeville-six-stations-'))
const browser = await chromium.launch({channel:'chrome'})
try {
  await mkdir(out,{recursive:true})
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  await page.goto(process.env.PORTAL_URL || 'http://127.0.0.1:4716/')
  await page.locator('.ot-track:not(.drafting)[data-settled="true"]').waitFor()
  await page.waitForTimeout(1200)
  await page.screencast.start({path:join(temp,'tour.webm'),size:{width:1152,height:720}})
  const start=await page.evaluate(()=>performance.now())
  await page.waitForTimeout(1200)
  await page.locator('.ot-explore-cue').click()
  await page.waitForFunction(()=>window.WorldState.sound.enabled)
  const audioStart=await page.evaluate(()=>{
    const sound=window.WorldState.sound, tap=sound.ctx.createMediaStreamDestination()
    sound.bus.connect(tap)
    const recording=new MediaRecorder(tap.stream,{mimeType:'audio/webm;codecs=opus'})
    const chunks=[]
    recording.ondataavailable=e=>chunks.push(e.data)
    window.finishTourAudio=()=>new Promise(resolve=>{
      recording.onstop=async()=>{
        sound.bus.disconnect(tap);tap.stream.getTracks().forEach(t=>t.stop())
        const reader=new FileReader()
        reader.onload=()=>resolve(reader.result.split(',')[1])
        reader.readAsDataURL(new Blob(chunks))
      }
      recording.stop()
    })
    recording.start()
    return performance.now()
  })
  for(const stop of ['NX','FO','NC','ST','ST-inside']){
    await page.locator('.ot-track[data-stop="'+stop+'"][data-settled="true"]').waitFor()
    await page.waitForTimeout(1150)
    if(stop!=='ST-inside')await page.locator('.ot-explore-cue').click()
  }
  const audio=await page.evaluate(()=>window.finishTourAudio())
  await page.screencast.stop()
  await writeFile(join(temp,'sound.webm'),Buffer.from(audio,'base64'))
  execFileSync(process.env.FFMPEG_BINARY || 'ffmpeg',['-loglevel','error','-y','-i',join(temp,'tour.webm'),'-i',join(temp,'sound.webm'),'-map','0:v','-map','1:a','-af','adelay='+Math.round(audioStart-start)+':all=1','-c:v','libx264','-preset','fast','-crf','23','-pix_fmt','yuv420p','-c:a','aac','-b:a','96k','-movflags','+faststart','-shortest',join(out,'six-stations.mp4')])
}finally{await browser.close();await rm(temp,{recursive:true,force:true})}
