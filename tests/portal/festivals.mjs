import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {festivalOn} from '../../src/codeville/festivalCalendar.ts'

const out=process.env.CAPTURE_DIR || 'reports/phase-4', url=process.env.FESTIVAL_TEST_URL || 'http://127.0.0.1:4664/'
const production=process.env.FESTIVAL_PUBLIC_URL || 'http://127.0.0.1:4663/'
const regular='2026-12-04T12:00:00+08:00'
const browser=await chromium.launch({channel:'chrome'}), report={dates:{},views:[],errors:[]}
await mkdir(out,{recursive:true})
function watch(page){
  const requests=[]
  page.on('request',r=>{if(/\/(?:festival-[^/]+|shared-kit-|socket-assets-)/.test(r.url()))requests.push(new URL(r.url()).pathname)})
  page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
  page.on('pageerror',e=>report.errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)report.errors.push(r.status()+' '+r.url())})
  return requests
}
async function ready(page) {
  await page.waitForFunction(()=>window.__cv?.owner().neighborhood && document.querySelector('.ot-track:not(.drafting)'),undefined,{timeout:90000})
}
async function active(page,id){
  await page.waitForFunction(id=>{
    const owner=window.__cv.owner(), entries=owner.scene.children.filter(n=>n.name.startsWith('Festival.'))
    return id==='none'?entries.length===0:entries.length===1 && entries[0].name==='Festival.'+id && owner.layers.extensions.get('overlay')?.resource?.amount===1
  },id)
}
async function capture(page,key,view){
  await page.evaluate(view=>window.__cv.rig().go(view),view)
  await page.waitForFunction(()=>!window.__cv.rig().moving)
  const jpg=await page.evaluate(()=>{const t=window.__cv.owner();t.clouds.render(t.renderer,t.scene,t.rig.camera);return t.canvas.toDataURL('image/jpeg',.91).split(',')[1]})
  await writeFile(out+'/'+key+'.jpg',Buffer.from(jpg,'base64'))
}
try{
  for(const [date,id] of Object.entries({'2024-02-09':'none','2024-02-10':'spring_fest','2024-02-24':'spring_fest','2024-02-25':'none','2026-12-23':'none','2026-12-24':'christmas','2026-12-25':'christmas','2026-12-26':'none'})){
    assert.equal(festivalOn(new Date(date+'T12:00:00')),id)
  }
  for(const [date,id] of [[regular,'none'],['2024-02-24T12:00:00+08:00','spring_fest'],['2026-12-25T12:00:00+08:00','christmas']]){
    const page=await browser.newPage({timezoneId:'Asia/Shanghai',viewport:{width:1100,height:720}})
    const requests=watch(page)
    await page.clock.setFixedTime(new Date(date))
    await page.goto(production)
    await page.waitForFunction(()=>window.WorldState && document.querySelector('.ot-track:not(.drafting)') && !document.querySelector('.ot-nav-btn.accent').disabled)
    await page.waitForTimeout(1100)
    assert.equal(await page.evaluate(()=>window.WorldState.state.festival),id)
    if(id==='none')assert.deepEqual(requests,[])
    else {
      assert.ok(requests.some(p=>p.includes('festival-'+id+'-')))
      assert.ok(requests.every(p=>p.includes('shared-kit-')||p.includes('festival-'+id+'-')))
    }
    report.dates[id]=requests
    await page.close()
  }
  for(const width of [1440,390]){
    const page=await browser.newPage({viewport:{width,height:width===390?844:900},isMobile:width===390,hasTouch:width===390,timezoneId:'Asia/Shanghai'})
    page.setDefaultTimeout(45000)
    const network=watch(page)
    await page.clock.setFixedTime(new Date(regular))
    await page.goto(url+'?inspect');await ready(page)
    assert.deepEqual(network,[])
    await page.getByRole('button',{name:'自由漫游',exact:true}).click()
    const panel=page.getByRole('region',{name:'小镇环境'})
    assert.equal(await panel.getByRole('checkbox',{name:'按日期自动开启'}).isChecked(),true)
    assert.deepEqual(network,[])
    const row={width,network,cycles:0,layout:{},gpu:[],disposed:{}}
    const memory=()=>page.evaluate(()=>({...window.__cv.owner().renderer.info.memory}))
    // Establish the same winter-night baseline used after each cycle (lamps and snow own geometry too).
    await page.evaluate(()=>window.WorldState.set({season:'winter',timeOfDay:'night',weather:'snow'}))
    await page.waitForTimeout(1900)
    const base=await memory()
    assert.deepEqual(network,[])
    for(const [festival,label] of [['spring_fest','春节'],['christmas','圣诞']]){
      await panel.getByRole('button',{name:label,exact:true}).click();await active(page,festival)
      assert.equal(await panel.getByRole('checkbox',{name:'按日期自动开启'}).isChecked(),false)
      await panel.getByRole('button',{name:'采用节日推荐环境'}).click()
      await page.waitForTimeout(1750)
      row.layout[festival]=await page.evaluate(()=>{
        const r=document.querySelector('.environment-panel section').getBoundingClientRect(), t=window.__cv.owner()
        const vertices=t.rig.camera.position.clone(), bounds=t.canvas.getBoundingClientRect()
        let centerpieceTop=Infinity
        t.scene.getObjectByName('SOCKET_PLAZA_CENTER').traverse(node=>{
          if(!node.isMesh)return
          const positions=node.geometry.attributes.position
          for(let i=0;i<positions.count;i++){
            vertices.fromBufferAttribute(positions,i).applyMatrix4(node.matrixWorld).project(t.rig.camera)
            centerpieceTop=Math.min(centerpieceTop,bounds.y+(1-vertices.y)*bounds.height/2)
          }
        })
        return {panelHeight:r.height,bottom:r.bottom,centerpieceTop}
      })
      if(width===390){assert.ok(row.layout[festival].panelHeight<=234);assert.ok(row.layout[festival].bottom+8<row.layout[festival].centerpieceTop)}
      await page.screenshot({path:out+'/'+festival+'-'+width+'.jpg',quality:90})
    }
    await panel.getByRole('button',{name:'无',exact:true}).click();await active(page,'none')
    await panel.getByRole('checkbox',{name:'按日期自动开启'}).check()
    assert.equal(await page.evaluate(()=>window.WorldState.state.festival),'none')
    await page.getByRole('button',{name:'环境'}).click()
    for(let i=0;i<(width===390?2:5);i++){
      for(const id of ['spring_fest','christmas']){
        await page.evaluate(id=>window.WorldState.calendar.preview(id),id);await active(page,id)
        const info=await page.evaluate(()=>{
          const t=window.__cv.owner(),pack=t.layers.extensions.get('overlay').resource
          window.festivalHandles ||= []
          const tracked=[...pack.resources].map(resource=>{
            const handle={type:resource.isTexture?'texture':resource.isMaterial?'material':resource.isInstancedMesh?'instance':'geometry',disposed:0}
            resource.addEventListener('dispose',()=>handle.disposed++);return handle
          })
          window.festivalHandles.push(...tracked)
          return {nodes:pack.root.children.map(s=>s.name),geometries:t.renderer.info.memory.geometries}
        })
        assert.ok(info.nodes.includes('SOCKET_PLAZA_CENTER'))
        if(i===0)row.gpu.push({id,...info})
        row.cycles++
      }
      await page.evaluate(()=>window.WorldState.calendar.preview('none'));await active(page,'none')
      const after=await memory()
      assert.deepEqual(after,base)
    }
    row.disposed=await page.evaluate(()=>{
      const counts={}
      for(const h of window.festivalHandles){if(h.disposed!==1)throw Error(h.type+' dispose '+h.disposed);counts[h.type]=(counts[h.type]||0)+1}
      return counts
    })
    row.baseline=base;row.afterClose=await memory()
    await page.evaluate(()=>{for(const id of ['christmas','spring_fest','none','spring_fest','christmas','none'])window.WorldState.calendar.preview(id)})
    await active(page,'none');await page.waitForTimeout(800);assert.deepEqual(await memory(),base)
    // Rejoin all six authored shots with the decoration live and open a real software card.
    await page.evaluate(()=>window.WorldState.calendar.preview('spring_fest'));await active(page,'spring_fest')
    await page.getByRole('button',{name:'退出漫游'}).click()
    for(const festival of ['spring_fest','christmas']){
      await page.evaluate(id=>window.WorldState.calendar.preview(id),festival);await active(page,festival)
      for(const [id,label] of [['home','全镇俯瞰'],['NX','Nexus 科技研究所'],['FO','FlowOps 调度中心'],['NC','NewCrisp 通信邮局'],['ST','个人工作室 · 入夜'],['ST-inside','工作室室内 · 案头藏书']]){
        if(width===390)await page.getByRole('button',{name:'选择导览站点'}).click()
        await page.getByRole('button',{name:label,exact:true}).click()
        await page.locator('.ot-track[data-stop="'+id+'"]').waitFor()
      }
      await page.getByRole('button',{name:'电脑热点'}).waitFor()
      await page.getByRole('button',{name:'作品 ≡'}).click()
      await page.locator('.file-list button').filter({hasText:'Nexus'}).click()
      await page.locator('.trial-card.nexus').waitFor();await page.keyboard.press('Escape')
    }
    if(width===1440){
      await page.goto(url+'explore/?inspect&view=hub')
      await page.waitForFunction(()=>window.__cv?.owner().neighborhood)
      for(const [id,season,weather,timeOfDay,views] of [
        ['spring_fest','spring','clear','dusk',['hub','quay','residential']],['christmas','winter','snow','night',['hub','market']]]){
        await page.evaluate(p=>window.WorldState.set(p),{festival:id,season,weather,timeOfDay})
        await active(page,id);await page.waitForTimeout(1650)
        for(const view of views)await capture(page,id+'-'+view,view)
      }
    }
    report.views.push(row)
    console.log(JSON.stringify({width,layout:row.layout,base,disposed:row.disposed}))
    await page.close()
  }
  assert.deepEqual(report.errors,[])
} finally {
  await browser.close();await writeFile(out+'/checks.json',JSON.stringify(report,null,2)+'\n')
}
