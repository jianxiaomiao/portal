import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
const b=await chromium.launch({channel:'chrome'})
const rows=[],details={}
try {
  for(const mobile of [false,true]){
    const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1080,height:780},deviceScaleFactor:mobile?2:1,hasTouch:mobile,isMobile:mobile})
    const key=mobile?'touch-emulation':'desktop'
    p.on('pageerror',console.error)
    await p.goto('http://127.0.0.1:49252')
    await p.waitForFunction(()=>window.study?.stats().frames>8)
    details[key]=await p.evaluate(()=>{const gl=view.getContext('webgl2'),dbg=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:dbg&&gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL),version:navigator.userAgent,timer:!!gl.getExtension('EXT_disjoint_timer_query_webgl2')}})
    const runs=mobile?[['A',12,.5],['C',12,.5],['B',12,.5]]:[
      ['A',24,.75],['B',24,.75],['C',24,.75],['B',12,.75],['B',40,.75],['B',24,.5],['B',24,1],['C',24,.75],['B',24,.75],['A',24,.75]]
    for(const [mode,steps,scale] of runs){
      await p.evaluate(async opts=>{await study.configure(opts);study.view('hero')},{mode,steps,scale,quality:mobile?'low':'standard',scene:'layers',clock:0,paused:true})
      await p.waitForTimeout(380)
      const row=await p.evaluate(()=>study.measure(55))
      const q=(n,pct)=>n.length?n.toSorted((a,b)=>a-b)[Math.floor((n.length-1)*pct)]:null
      row.gpu50=q(row.gpu,.5);row.gpu95=q(row.gpu,.95);row.raf50=q(row.raf,.5);row.raf95=q(row.raf,.95);row.device=key
      console.log(key,mode,steps,scale,row.gpu50,row.raf50);rows.push(row)
    }
    await p.close()
  }
}finally{writeFileSync('reports/cloud-volume/performance.json',JSON.stringify({details,rows},null,2));await b.close()}
