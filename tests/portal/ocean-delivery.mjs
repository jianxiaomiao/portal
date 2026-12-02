import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile,writeFile} from 'node:fs/promises'
import {extname,resolve,sep} from 'node:path'
import {chromium} from 'playwright'

const root = resolve('dist-pages')
const output = process.env.OCEAN_EVIDENCE || 'reports/ocean-integrated-v1'
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.gif':'image/gif','.jpg':'image/jpeg','.json':'application/json'}
const server = createServer(async (request,response) => {
  const pathname = new URL(request.url,'http://localhost').pathname
  const file = resolve(root,'.'+pathname.slice('/portal'.length)+(pathname.endsWith('/')?'index.html':''))
  if (!pathname.startsWith('/portal/') || !file.startsWith(root+sep)) {response.writeHead(404).end();return}
  try {const body=await readFile(file);response.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream'}).end(body)}
  catch {response.writeHead(404).end()}
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const browser=await chromium.launch({channel:'chrome'})
const results=[]
try {
  for (const url of ['http://127.0.0.1:4195/','http://127.0.0.1:'+server.address().port+'/portal/']) {
    const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
    const failures=[], errors=[],requests=[]
    page.on('response',r=>{ if(r.status()>=400) failures.push([r.status(),r.url()]);const resource = new URL(r.url()); if (resource.protocol === 'http:' && resource.origin === new URL(url).origin) requests.push(resource.pathname) })
    page.on('pageerror',e=>errors.push(e.message))
    // Count WebGL submissions in this functional probe only, never in the frame sampler.
    await page.addInitScript(()=>{
      window.townDraws=0
      for(const name of ['drawElements','drawElementsInstanced','drawArrays','drawArraysInstanced']) {
        const original=WebGL2RenderingContext.prototype[name]
        WebGL2RenderingContext.prototype[name]=function(...args){
          if(this.canvas.closest('#world')) window.townDraws++
          return original.apply(this,args)
        }
      }
    })
    await page.goto(url)
    await page.locator('.preloader').waitFor({state:'detached',timeout:90000})
    await page.waitForFunction(()=>document.querySelector('.cv-root .app')?.dataset.stage==='ready' && window.townDraws>0)
    const moved = async()=>{const start=await page.evaluate(()=>window.townDraws);await page.waitForFunction(start=>window.townDraws>start,start);return start}
    const started=await moved()
    const initial=requests.slice()
    const belowBeach = /shallow-sea\/|seaweed\.webp|continental-shelf|distant-whale|shipwreck|blue-violet-jellyfish|paper-[^/]+\.png|anglerfish|barreleye|dragonfish|vampire-squid|luminous-siphonophore|abyss\//
    assert.deepEqual(initial.filter(path => belowBeach.test(path)), [])
    const seek=async(selector)=>{await page.locator(selector).evaluate(el=>el.scrollIntoView({behavior:'instant'}));await page.waitForTimeout(450)}
    const bird=()=>page.locator('.gull').first().evaluate(el=>getComputedStyle(el).transform)
    const startBird=await bird()
    await page.mouse.wheel(0,310)
    await page.waitForTimeout(500)
    const sky=await page.locator('.voyage').evaluate(el=>({state:el.dataset.state,sprites:[...el.querySelectorAll('.gull img,.scenery img')].map(i=>({w:i.naturalWidth,src:i.currentSrc})),parallax:[...el.querySelectorAll('.island-left,.cloud-bank-left,.leaves-right')].map(i=>i.style.transform)}))
    assert.ok(sky.parallax.every(Boolean) && sky.sprites.every(s=>s.w>0) && await bird()!==startBird)
    await seek('#apps')
    const stopped=await page.evaluate(()=>window.townDraws)
    await page.waitForTimeout(1200)
    assert.equal(await page.evaluate(()=>window.townDraws),stopped)
    await page.getByRole('tab',{name:/WebTsglxt/i}).click()
    const frame=page.frameLocator('.demo-iframe')
    await frame.locator('input').first().waitFor({state:'attached'})
    const demo=page.frames().find(f=>f.url().includes('/demos/webtsglxt/'))
    const decoded=await demo.evaluate(async()=>Promise.all(['bg.jpg','dog_sun.gif','dog_rain.gif','dog_cloudy.gif','dog_nightRain.gif','dog_night.gif'].map(async file=>{
      const image=new Image();image.src='./dist/'+file;await image.decode();return {url:image.src,width:image.naturalWidth,height:image.naturalHeight}
    })))
    await page.getByRole('tab',{name:/Nexus/i}).click()
    for(const selector of ['#process','#blog','#lab']) {
      await seek(selector)
      await page.locator(selector).evaluate(async el=>Promise.all([...el.querySelectorAll('.twilight-water img,.deep-sea img,.abyss-window img,.abyss-stone img')].map(i=>i.decode())))
    }
    await page.locator('#lab').evaluate(el => {
      const y = el.getBoundingClientRect().top + (el.offsetHeight - innerHeight) * .42
      scrollBy({top: y, behavior: 'instant'})
    })
    const cards = page.locator('.plate')
    assert.equal(await cards.count(), 11)
    const experiments = []
    for (let i = 0; i < 11; i++) {
      const card = cards.nth(i)
      if (i) await card.locator('.plate-cover small').click()
      await page.waitForFunction(i => document.querySelectorAll('.plate')[i].dataset.running === 'true', i)
      experiments.push(await card.getAttribute('data-id'))
    }
    await page.getByRole('button', {name: '拉丝开关', exact: true}).waitFor()
    const footer=await page.locator('.ed-footer a').evaluateAll(els=>els.map(a=>({href:a.href,target:a.target})))
    const landing=[]
    await page.context().route(/^https:\/\//,route=>route.fulfill({body:'Local link target check'}))
    for(const a of await page.locator('.ed-footer a').all()) {
      const opened=page.waitForEvent('popup');await a.click();const tab=await opened;await tab.waitForLoadState();landing.push(tab.url());await tab.close()
    }
    assert.deepEqual(landing,footer.map(a=>a.href))
    await seek('#world')
    await page.waitForTimeout(3200)
    const resumed=await moved()
    assert.ok(resumed>=stopped)
    const base=new URL(url).pathname
    assert.ok(requests.every(path=>path.startsWith(base)),requests.filter(p=>!p.startsWith(base)).join(','))
    assert.deepEqual(failures,[])
    assert.deepEqual(errors,[])
    results.push({url,started,stopped,resumed,sky,decoded,experiments,footer,landing,initial,requests,failures,errors})
    await page.close()
  }
  await writeFile(output+'/delivery.json',JSON.stringify(results,null,2)+'\n')
  console.log('PASS root and Pages subpath, real town sleep/resume, decoded bookshop weather and ocean art')
} finally {await browser.close();server.close()}

