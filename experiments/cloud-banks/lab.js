import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {forms,releaseForms,sculpture,vapor,sunlight,textureBytes} from './forms.js'
import {environment,blendCoast} from './deck.js'
import {cloudLayout} from './banks.js'

const canvas=document.querySelector('#view'), ui=id=>document.getElementById(id)
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
renderer.autoClear=false
renderer.info.autoReset=false
const gl=renderer.getContext(),timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
const base=new T.Scene(),gas=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,3400)
const controls=new OrbitControls(camera,canvas)
Object.assign(controls,{enablePan:false,minZoom:.12,maxZoom:3.1,minPolarAngle:.00001,maxPolarAngle:Math.PI*.499,enableDamping:false})
const env={mode:'C2',form:0,scene:'town',quality:'standard',night:0,targetNight:0,clock:0,paused:false,clouds:true,steps:30,scale:.85}
const opaque=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
const mist=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
const quad=new T.PlaneGeometry(2,2), box=new T.BoxGeometry(2,2,2), composite=new T.Scene()
const mix=new T.ShaderMaterial({uniforms:{base:{value:opaque.texture},mist:{value:mist.texture}},depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D base,mist;varying vec2 uv0;void main(){vec4 g=texture2D(mist,uv0);
    gl_FragColor=vec4(texture2D(base,uv0).rgb*(1.-g.a)+g.rgb,1.);
    #include <colorspace_fragment>
  }`})
const compositeMesh=new T.Mesh(quad,mix);compositeMesh.frustumCulled=false;composite.add(compositeMesh)
const sea=environment(env),{sky,deck,veil}=sea
env.seaUniforms=sea.uniforms
const sun=new T.DirectionalLight(0xffefda,2.35),fill=new T.HemisphereLight(0xf5f5e8,0x8b9594,1.55)
sun.position.copy(sunlight).multiplyScalar(40)
base.add(sky,deck,veil,sun,fill)
let town,loadTown,townShadow,reflection,streets,atmosphere,plaza,linked=[],raf=0,last=0,disposed=false,frames=0,gpuMeasurement,spin
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const groupY={single:.24,town:1.0},height={single:8.6,town:49}
const view={hero:[.32,.86],side:[1.52,1.492],back:[Math.PI+.12,.99],top:[0,.0001]}
function pose(az,polar,zoom=1,target){
  controls.target.fromArray(target??[0,groupY[env.scene],env.scene==='town'?-2:0])
  camera.position.setFromSphericalCoords(820,polar,az).add(controls.target)
  camera.zoom=T.MathUtils.clamp(zoom,.12,3.1);camera.updateProjectionMatrix();controls.update();camera.updateMatrixWorld()
}
function overview(){
  const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight)
  const framing=env.scene==='town'?Math.min(1,aspect*49/63):Math.min(1,aspect*.85)
  pose(...view.hero,framing)
}
function resize(){
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),d=Math.min(devicePixelRatio,env.quality==='high'?1.75:env.quality==='low'?1:1.4)
  renderer.setPixelRatio(d);renderer.setSize(w,h,false)
  camera.top=height[env.scene]/2;camera.bottom=-camera.top;camera.right=camera.top*w/h;camera.left=-camera.right;camera.updateProjectionMatrix()
  const dw=gl.drawingBufferWidth,dh=gl.drawingBufferHeight
  env.volumeWidth=Math.max(1,Math.round(dw*env.scale));env.volumeHeight=Math.max(1,Math.round(dh*env.scale))
  opaque.setSize(dw,dh);mist.setSize(env.volumeWidth,env.volumeHeight)
}
function rebuild(){
  for(const {parts} of linked)for(const m of parts){m.removeFromParent();m.material.dispose()}
  linked=[]
  const positions=cloudLayout(env)
  const principal=env.scene==='single'?[0]:({C1:[0,2,4,6],C2:[0,4,10,14,2,5],C3:[0,3,6,9,4,10]}[env.mode])
  const count={low:1,standard:3,high:6}[env.quality]
  positions.forEach(([x,y,z,w,h,d,angle,form],i)=>{
    const distance=Math.hypot(x,z),far=distance>60
    const near=principal.slice(0,count).includes(i)
    const lightForm=form===4
    const mesh=near||lightForm?vapor(form,env,box,opaque.depthTexture,lightForm?.16:1.25):sculpture(form,env,far||env.quality!=='high')
    mesh.material.uniforms.air.value=env.scene==='single'?0:far?.47:near?.035:.15
    mesh.position.set(x,y,z);mesh.rotation.y=angle;mesh.scale.set(w,h,d)
    ;(near||lightForm?gas:base).add(mesh)
    linked.push({parts:[mesh],x,y,z,w,i})
  })
  deck.visible=veil.visible=env.scene==='town'
  if(town)town.visible=env.scene==='town'
}
function sync(){
  for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===env.mode))
  ui('scene').value=env.scene;ui('quality').value=env.quality;ui('form').value=String(env.form)
  ui('formControl').hidden=env.scene!=='single'
  ui('theme').textContent=env.targetNight?'切换日光':'切换夜色'
  ui('pause').textContent=env.paused?'恢复漂移':'暂停漂移'
}
async function townPreview(){
  const [{GLTFLoader},{MeshoptDecoder},{TownShadows,Neighborhood,Atmosphere,Plaza},{RoomEnvironment}]=await Promise.all([
    import('three/addons/loaders/GLTFLoader.js'),import('three/addons/libs/meshopt_decoder.module.js'),
    import('./town-reference.js'),import('three/addons/environments/RoomEnvironment.js')])
  const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('./model/Town.meshopt.glb')
  if(disposed){disposeTree(gltf.scene);return}
  town=gltf.scene
  const meshes=[];town.traverse(o=>{if(o.isMesh)meshes.push(o)})
  // Bake only the model into the Portal's established light-space depth maps.
  const reference=new T.Scene(),dummy=new T.Object3D()
  reference.add(town);camera.layers.enable(1);camera.layers.enable(2);townShadow=new TownShadows();townShadow.attach(meshes)
  renderer.autoClear=true
  try{townShadow.render(renderer,reference,dummy)}finally{renderer.autoClear=false}
  const objects=new Map()
  town.traverse(node=>{if(node.userData.codeville_id)objects.set(node.userData.codeville_id,node)})
  const registry={surfaces:meshes,get:id=>objects.get(id)}
  plaza=new Plaza(registry);plaza.apply(0)
  atmosphere=new Atmosphere(base,fill,sun,renderer);atmosphere.finish(registry);blendCoast(meshes,sea.uniforms)
  const room=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer)
  try{reflection=pm.fromScene(room,.04)}finally{room.dispose();pm.dispose()}
  base.environment=reflection.texture;base.environmentIntensity=.30
  streets=new Neighborhood();town.add(streets.group);base.add(town);town.visible=env.scene==='town' 
}
async function configure(opts={}){
  const oldScene=env.scene,oldMode=env.mode,oldQ=env.quality,oldForm=env.form
  if(opts.quality)Object.assign(env,{low:{steps:20,scale:.60},standard:{steps:30,scale:.85},high:{steps:36,scale:1}}[opts.quality])
  for(const k of ['mode','scene','quality','form','paused','clouds'])if(opts[k]!==undefined)env[k]=opts[k]
  if(opts.night!==undefined){env.targetNight=+opts.night;if(opts.snap!==false)env.night=env.targetNight}
  if(opts.clock!==undefined)env.clock=opts.clock
  if(oldScene!==env.scene||oldMode!==env.mode||oldQ!==env.quality||oldForm!==env.form||!linked.length)rebuild()
  resize()
  if(oldScene!==env.scene||opts.reset)overview()
  sync()
  if(env.scene==='town'&&!town){
    ui('status').hidden=false;ui('status').textContent='正在加载真实小镇模型…'
    try{loadTown??=townPreview();await loadTown;if(!disposed)ui('status').hidden=true}
    catch(error){loadTown=null;ui('status').textContent='小镇加载失败，可重新选择重试';throw error}
  }else ui('status').hidden=true
}
const clear=new T.Color(0)
function draw(){
  for(const {parts,x,y,z,w,i} of linked){
    const t=env.clock*.045
    const focus=controls.target
    const eyeX=camera.position.x-focus.x,eyeZ=camera.position.z-focus.z,eyeY=camera.position.y-focus.y
    const horizontal=Math.hypot(eyeX,eyeZ)||1
    const shallow=1-T.MathUtils.smoothstep(eyeY/820,.045,.25)
    const front=T.MathUtils.smoothstep((eyeX*x+eyeZ*z)/horizontal,8,48)
    const bankDrop=env.scene==='town'?shallow*front*(Math.max(0,y)+w*.77):0
    for(const m of parts)m.position.set(x+.085*w*(Math.sin(t*(.47+(i%5)*.09)+i)-Math.sin(i)),
       y-bankDrop+.024*w*Math.sin(t*.7+i*.44),z+.035*w*Math.sin(t*.56+i*.61))
  }
  const n=env.night
  if(atmosphere){atmosphere.night.value=n;atmosphere.time.value=env.clock;plaza.apply(env.clock)}
  sun.intensity=2.04*(1-n)+.52*n;fill.intensity=.88*(1-n)+.50*n
  sun.color.setRGB(1-.48*n,.87-.22*n,.70+.30*n)
  fill.color.setRGB(.99-.56*n,.97-.39*n,.88+.04*n);fill.groundColor.setRGB(.33-.24*n,.32-.18*n,.26-.06*n)
  base.environmentIntensity=.30-.20*n
  sky.visible=env.clouds;deck.visible=veil.visible=env.clouds&&env.scene==='town'
  for(const c of linked)for(const m of c.parts)m.visible=env.clouds
  renderer.info.reset()
  if(!env.clouds||!gas.children.length){
    renderer.setRenderTarget(null);renderer.clear();renderer.render(base,camera)
  }else{
    renderer.setRenderTarget(opaque);renderer.setClearColor(clear,1);renderer.clear();renderer.render(base,camera)
    renderer.setRenderTarget(mist);renderer.setClearColor(clear,0);renderer.clear();renderer.render(gas,camera)
    renderer.setRenderTarget(null);renderer.clear();renderer.render(composite,camera)
  }
  frames++
}
function stats(){
  const info=renderer.info
  return {mode:env.mode,scene:env.scene,night:env.night,clock:env.clock,paused:env.paused,frames,zoom:camera.zoom,
    size:[gl.drawingBufferWidth,gl.drawingBufferHeight],volumeSize:[env.volumeWidth,env.volumeHeight],
    scale:env.scale,steps:env.steps,draws:info.render.calls,triangles:info.render.triangles,...info.memory,programs:info.programs?.length,
    sculpted:linked.flatMap(v=>v.parts).filter(v=>v.parent===base).length,volumes:gas.children.length,
    densityBytes:disposed?0:textureBytes,reliefBytes:disposed?0:1398100,shoreBytes:disposed?0:20736,meshBytes:forms.map(f=>['skin','low'].map(k=>Object.values(f[k].attributes).reduce((a,v)=>a+v.array.byteLength,0))),
    contextLost:gl.isContextLost(),townMeshes:town?countMeshes(town):0,visible:!document.hidden,scheduled:!!raf}
}
function countMeshes(node){let n=0;node.traverse(o=>{if(o.isMesh)n++});return n}
function tick(now){
  raf=0;if(disposed||document.hidden)return
  const dt=last?Math.max(0,now-last):0; last=now
  if(!env.paused&&!motion.matches){
    env.clock+=Math.min(dt,80)/1000
    if(env.scene==='town')streets?.update(dt/1000,true)
  }
  env.night=T.MathUtils.damp(env.night,env.targetNight,8,Math.min(dt,80)/1000)
  if(spin){
    spin.time+=Math.min(dt,100);const f=Math.min(1,spin.time/spin.ms)
    if(spin.kind==='orbit')pose(.32+f*Math.PI*2,.86,1)
    if(spin.kind==='zoom'){
      const s=.5-.5*Math.cos(f*2*Math.PI),z=3.1*Math.pow(.12/3.1,s)
      pose(.32,.86,z,[-9.5*(1-s),1+1.8*(1-s),-2-5*(1-s)])
    }
    if(spin.kind==='theme'){const s=.5-.5*Math.cos(f*2*Math.PI);env.night=env.targetNight=s}
    if(f===1){spin.resolve();spin=null;sync()}
  }
  const m=gpuMeasurement
  if(m){
    if(timer&&gl.getParameter(timer.GPU_DISJOINT_EXT)){m.disjoint++;for(const q of m.wait)gl.deleteQuery(q);m.wait=[];m.gpu=[]}
    while(m.wait.length&&gl.getQueryParameter(m.wait[0],gl.QUERY_RESULT_AVAILABLE)){
      const q=m.wait.shift();m.gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(q)
    }
  }
  const q=m&&timer&&m.raf.length<m.n?gl.createQuery():null
  if(q)gl.beginQuery(timer.TIME_ELAPSED_EXT,q)
  draw()
  if(q){gl.endQuery(timer.TIME_ELAPSED_EXT);m.wait.push(q)}
  if(m){
    if(m.raf.length<m.n)m.raf.push(dt)
    if(m.raf.length===m.n&&(!m.wait.length||++m.grace>180)){
      for(const q of m.wait)gl.deleteQuery(q)
      gpuMeasurement=null;m.resolve({raf:m.raf,gpu:m.gpu,disjoint:m.disjoint,...stats()})
    }
  }
  raf=requestAnimationFrame(tick)
}
function resume(){if(!disposed&&!raf&&!document.hidden){last=0;raf=requestAnimationFrame(tick)}}
function visibility(){if(document.hidden){cancelAnimationFrame(raf);raf=0;last=0}else resume()}
function disposeTree(root){
  const geometries=new Set(),materials=new Set(),textures=new Set()
  root.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);for(const m of [].concat(o.material))materials.add(m)}})
  for(const m of materials){for(const t of Object.values(m))if(t?.isTexture)textures.add(t);m.dispose()}
  for(const t of textures){t.dispose();t.source?.data?.close?.()}
  for(const g of geometries)g.dispose()
}
function dispose(){
  if(disposed)return
  disposed=true;cancelAnimationFrame(raf);raf=0;observer.disconnect();controls.dispose()
  document.removeEventListener('visibilitychange',visibility)
  plaza?.dispose();for(const s of [base,gas,composite])disposeTree(s)
  townShadow?.dispose();reflection?.dispose();streets?.dispose()
  for(const s of [base,gas,composite])s.clear();linked=[];town=null;streets=null;loadTown=null
  releaseForms();sea.dispose();box.dispose();opaque.dispose();mist.dispose();renderer.dispose()
}
for(const button of document.querySelectorAll('[data-view]'))button.onclick=()=>button.dataset.view==='hero'?overview():pose(...view[button.dataset.view],camera.zoom)
const observer=new ResizeObserver(resize);observer.observe(canvas)
document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',e=>{if(!e.persisted)dispose()})
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>configure({mode:b.dataset.mode}))
for(const id of ['quality','scene','form'])ui(id).onchange=()=>configure({[id]:id==='form'?+ui(id).value:ui(id).value})
ui('pause').onclick=()=>configure({paused:!env.paused});ui('theme').onclick=()=>configure({night:1-env.targetNight,snap:motion.matches})
const initial=new URLSearchParams(location.search)
await configure({scene:initial.get('scene')==='single'?'single':'town',mode:['C1','C2','C3'].includes(initial.get('mode'))?initial.get('mode'):'C2',night:initial.get('night')==='1',reset:true})
ui('status').hidden=true
function volumeCoverage(){
  draw()
  const pixels=new Uint8Array(mist.width*mist.height*4)
  renderer.readRenderTargetPixels(mist,0,0,mist.width,mist.height,pixels)
  let visible=0
  for(let i=3;i<pixels.length;i+=4)if(pixels[i]>13)visible++
  return visible/(pixels.length/4)
}
window.study={configure,pose,volumeCoverage,view:(id,zoom=1)=>pose(...view[id],zoom),stats,dispose,draw,
  measure:(n=45)=>new Promise(resolve=>{gpuMeasurement={resolve,n,raf:[],gpu:[],wait:[],grace:0,disjoint:0}}),
  film:(kind,ms)=>new Promise(resolve=>{spin={kind,ms,time:0,resolve}})}
resume()
