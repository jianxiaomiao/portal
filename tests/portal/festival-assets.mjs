import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

// A textured, self-contained glTF file exercises the public configuration-only route.
function triangle(png) {
  const positions = Buffer.from(new Float32Array([-1,0,0, 1,0,0, 0,1,0]).buffer)
  const uv = Buffer.from(new Float32Array([0,0, 1,0, .5,1]).buffer)
  const bin = Buffer.concat([positions, uv, png])
  const model = {
    asset:{version:'2.0'}, scene:0, scenes:[{nodes:[0]}], nodes:[{mesh:0}],
    meshes:[{primitives:[{attributes:{POSITION:0,TEXCOORD_0:1},material:0}]}],
    materials:[{pbrMetallicRoughness:{baseColorTexture:{index:0}}}],
    images:[{bufferView:2,mimeType:'image/png'}], textures:[{source:0}],
    buffers:[{byteLength:bin.length}],
    bufferViews:[{buffer:0,byteLength:36},{buffer:0,byteOffset:36,byteLength:24},{buffer:0,byteOffset:60,byteLength:png.length}],
    accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3',min:[-1,0,0],max:[1,1,0]},{bufferView:1,componentType:5126,count:3,type:'VEC2'}],
  }
  const chunk = (bytes,type,pad) => {
    const padded = Buffer.alloc(Math.ceil(bytes.length/4)*4,pad)
    bytes.copy(padded)
    const header = Buffer.alloc(8)
    header.writeUInt32LE(padded.length);header.write(type,4)
    return Buffer.concat([header,padded])
  }
  const json = chunk(Buffer.from(JSON.stringify(model)),'JSON',32)
  const binary = chunk(bin,'BIN\0',0), header=Buffer.alloc(12)
  header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(12+json.length+binary.length,8)
  return Buffer.concat([header,json,binary])
}

const browser=await chromium.launch({channel:'chrome'})
try {
  const page=await browser.newPage(), errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400) errors.push(r.url())})
  await page.goto((process.env.FESTIVAL_TEST_URL || 'http://127.0.0.1:4664/')+'explore/?inspect&view=hub')
  await page.waitForFunction(()=>window.__cv?.owner().neighborhood)
  const png=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=c.height=2
    c.getContext('2d').fillRect(0,0,2,2)
    return c.toDataURL().split(',')[1]
  })
  const glb=triangle(Buffer.from(png,'base64'))
  let requests=0
  await page.route('**/festival-assets/fixture.glb',route=>{
    requests++
    return route.fulfill({body:glb,contentType:'model/gltf-binary'})
  })
  await page.evaluate(()=>{
    const calendar=window.WorldState.calendar
    calendar.registry.push({...calendar.registry[0],id:'fixture',resources:{assets:[{socket:'SOCKET_EAVES_LIGHTS',file:'fixture.glb',scale:.5}]}})
    calendar.preview('fixture')
  })
  await page.waitForFunction(()=>window.__cv.owner().layers.extensions.get('overlay')?.resource?.amount===1 && window.__cv.owner().scene.getObjectByName('Festival.fixture'))
  const model=await page.evaluate(()=>{
    const eaves=window.__cv.owner().scene.getObjectByName('SOCKET_EAVES_LIGHTS')
    const nodes=eaves.children.map(anchor=>anchor.children[0])
    const meshes=nodes.map(group=>group.getObjectByProperty('isMesh',true))
    window.fixtureDisposed={geometry:0, material:0, texture:0}
    const first=meshes[0]
    for(const [key,asset] of Object.entries({geometry:first.geometry,material:first.material,texture:first.material.map})){
      asset.addEventListener('dispose',()=>{window.fixtureDisposed[key]++})
    }
    return {anchors:nodes.length,scaled:nodes.every(n=>n.scale.x===.5),shared:meshes.every(m=>m.geometry===first.geometry && m.material===first.material && m.material.map===first.material.map)}
  })
  assert.deepEqual(model,{anchors:6,scaled:true,shared:true});assert.equal(requests,1)
  await page.evaluate(()=>window.WorldState.calendar.preview('none'))
  await page.waitForFunction(()=>!window.__cv.owner().scene.getObjectByName('Festival.fixture'))
  const disposed=await page.evaluate(()=>window.fixtureDisposed)
  assert.deepEqual(disposed,{geometry:1,material:1,texture:1})
  assert.deepEqual(errors,[])
  const result={requests,...model,disposed,errors}
  console.log(result)
  await writeFile((process.env.CAPTURE_DIR || 'reports/phase-4')+'/asset-check.json',JSON.stringify(result,null,2)+'\n')
} finally {await browser.close()}
