import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const wait=ms=>new Promise(ok=>setTimeout(ok,ms))
const profile=await mkdtemp(join(tmpdir(),'codeville-volume-tabs-'))
const proc=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',[
 '--user-data-dir='+profile,'--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--no-first-run',
 '--no-default-browser-check','--disable-sync','--disable-background-networking','--disable-component-update','about:blank'],{stdio:'ignore'})
let browser
try{
 let port
 for(let i=0;i<100&&!port;i++){
   try{port=Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0])}catch{await wait(100)}
 }
 assert(port)
 browser=await chromium.connectOverCDP('http://127.0.0.1:'+port,{noDefaults:true})
 const ctx=browser.contexts()[0],page=ctx.pages()[0]
 await page.goto('http://127.0.0.1:49252')
 await page.bringToFront();await page.waitForFunction(()=>window.study?.stats().clock>.1)
 const other=await ctx.newPage();await other.goto('about:blank');await other.bringToFront()
 await page.waitForFunction(()=>document.hidden,null,{polling:100,timeout:5000})
 const sample=()=>page.evaluate(()=>{const {clock,frames,scheduled,visible}=study.stats();return {clock,frames,scheduled,visible}})
 const before=await sample();await wait(1100);const hidden=await sample()
 assert.deepEqual(before,hidden);assert.equal(hidden.scheduled,false)
 await page.bringToFront();await page.waitForFunction(()=>study.stats().clock>0&&!document.hidden)
 await wait(250);const resumed=await sample();assert(resumed.clock>before.clock&&resumed.clock-before.clock<.6&&resumed.scheduled)
 await writeFile('reports/cloud-volume/visibility.json',JSON.stringify({before,hidden,resumed,sampleMs:1100},null,2))
}finally{
 if(browser)await browser.close()
 proc.kill('SIGTERM');await wait(450)
 await rm(profile,{recursive:true,force:true,maxRetries:3})
}
