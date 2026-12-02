import assert from 'node:assert/strict'
import { writeFile, mkdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { loadavg } from 'node:os'
import { chromium } from 'playwright'

const baseline = process.argv[2]
assert.ok(baseline, 'Pass the b0a667f production build directory')
const url = process.env.PORTAL_TEST_URL || 'http://127.0.0.1:4195/'
const out = process.env.TWILIGHT_MATERIAL_EVIDENCE || 'reports/twilight-depth-material'
const viewport = { width: 1440, height: 900 }
const browser = await chromium.launch({ channel:'chrome' })

async function measure(build) {
  const page = await browser.newPage({viewport, deviceScaleFactor:1})
  try {
    // Supply each complete production bundle at the same origin, with no second server.
    const root = resolve(build === 'before' ? baseline : 'dist')
    await page.route(new URL(url).origin+'/**', async route => {
      const pathname = new URL(route.request().url()).pathname
      await route.fulfill({path:join(root,pathname==='/' ? 'index.html' : pathname)})
    })
    await page.goto(url)
    await page.locator('.preloader').waitFor({state:'detached',timeout:90000})
    const {start, span} = await page.locator('#process').evaluate(el => {
      const rect = el.getBoundingClientRect()
      return {start:scrollY+rect.top, span:rect.height-document.documentElement.clientHeight}
    })
    await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),start)
    await page.waitForFunction(()=>[...document.querySelectorAll('.twilight-water img')].every(i=>i.complete && i.naturalWidth))
    await page.waitForTimeout(1500)
    const hasMaterial = await page.locator('.gantt-bar').first().evaluate(el=>!!getComputedStyle(el).getPropertyValue('--entry-face'))
    assert.equal(hasMaterial,build==='after')
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Performance.enable')
    const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]))
    const sweep = count => page.evaluate(({count,start,span}) => new Promise(resolve => {
      const intervals=[]
      let last
      function tick(now) {
        if (last!==undefined) intervals.push(+(now-last).toFixed(2))
        last=now
        const fraction=1-Math.abs(1-2*intervals.length/count)
        scrollTo({top:start+span*fraction,behavior:'instant'})
        if (intervals.length===count) resolve(intervals)
        else requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    }),{count,start,span})
    await sweep(120)
    const hostLoad=loadavg()
    const a=await metrics()
    const intervals=await sweep(300)
    const b=await metrics()
    return {build,hostLoad,layouts:b.LayoutCount-a.LayoutCount,styleSeconds:b.RecalcStyleDuration-a.RecalcStyleDuration,
      taskSeconds:b.TaskDuration-a.TaskDuration,intervals}
  } finally {await page.close()}
}
try {
  const runs=[]
  for (const build of ['before','after','after','before','after','before','before','after']) {
    const run=await measure(build)
    runs.push(run)
    console.log(build,'layouts',run.layouts,'fps',Math.round(1000*run.intervals.length/run.intervals.reduce((a,b)=>a+b,0)))
  }
  const summary={}
  for (const build of ['before','after']) {
    const group=runs.filter(r=>r.build===build)
    const sorted=group.flatMap(r=>r.intervals).sort((a,b)=>a-b)
    summary[build]={frames:sorted.length,fps:1000*sorted.length/sorted.reduce((a,b)=>a+b,0),
      p95:sorted[Math.ceil(.95*sorted.length)-1],max:sorted.at(-1),over25:sorted.filter(n=>n>25).length,
      over50:sorted.filter(n=>n>50).length,layouts:group.map(r=>r.layouts),
      styleMsPerFrame:1000*group.reduce((s,r)=>s+r.styleSeconds,0)/sorted.length}
  }
  await mkdir(out,{recursive:true})
  await writeFile(join(out,'paired-performance.json'),JSON.stringify({browser:browser.version(),viewport,dpr:1,summary,runs},null,2)+'\n')
  console.log(summary)
} finally {await browser.close()}
