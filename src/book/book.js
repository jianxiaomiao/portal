import * as T from 'three';
import {Leaf,poseAt,ease,clamp} from './paper.js';
import {loadModel,dispose as disposeObject} from './assets.js';
import {getAssetBase,setAssetBase} from './asset-base.js';
import {Cast} from './characters.js';
import {Observatory,StarPassage,starActors,starActs} from './unnamed-stars.js';
import {relics} from './star-atlas.js';
import {Lighthouse} from './chapters.js';
import {Clockmaker,ClockPassage,clockActs,clockActors} from './clockmaker.js';
import {MemoryArchive,ArchivePassage,archiveActors,archiveActs,memories} from './memory-archive.js';
import {PostAssets} from './post-assets.js';
import {PostOffice,PostPassage,postActs,postalActors} from './post-office.js';
import {folios} from './story.js';
import {bend,unbend,bendingSample} from './laminate.js';
import {Stock} from './stock.js';
import {ReadingSession,FirstPassage,acts} from './passage.js';
import { onRegister } from './register.js';
import {WickMark} from './keepsake.js';
import {Sound} from './sound.js';

const STATE_TO_CHAPTER={
  cover:0,
  ch1:1,
  ch2:2,
  ch3:3,
  ch4:4,
  ch5:5,
  closed:6,
};
const CHAPTER_TO_STATE=['cover','ch1','ch2','ch3','ch4','ch5','closed'];
const PANORAMA_POSE=[0,0,0,1,0,0];

export function parseBookState(state){
  if(typeof state==='number'&&Number.isInteger(state)&&state>=0&&state<=6)return state;
  if(typeof state==='string'&&state in STATE_TO_CHAPTER)return STATE_TO_CHAPTER[state];
  throw new RangeError(`Invalid book state "${state}". Expected 'cover' | 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5' | 'closed'.`);
}

function createBookMarkup(embedded){
  const shell=document.createElement('div');
  shell.className='unseen-book-root';
  shell.innerHTML=`
<header><div class="brand"><i aria-hidden="true">✧</i><span data-book-role="brand">不可见之境见闻录</span></div><div class="tools"><button data-book-role="wide" hidden title="恢复全景" aria-label="恢复全景">⌖</button><button data-book-role="skip" hidden title="略过引导" aria-label="略过引导">⇥</button><button data-book-role="audio" aria-pressed="false" title="开启声音" aria-label="开启声音">♬</button><button data-book-role="full" aria-label="全屏" title="全屏">⛶</button></div></header>
<section class="folio"><div data-book-role="folio">深 海 藏 书 · 卷 一</div><${embedded?'h2':'h1'} data-book-role="title">不可见之境</${embedded?'h2':'h1'}><em data-book-role="subtitle">The Unseen Realm</em></section>
<canvas tabindex="0" data-book-role="stage" aria-label="可操作的三维立体书"></canvas>
<ol hidden class="book-register-labels" aria-label="右页下角的五枚章节标记">
  ${folios.map(([title], index) => `<li data-register-chapter="${index + 1}"><span role="img" aria-label="第${index + 1}章 · ${title}"></span></li>`).join('')}
</ol>
<div class="book-loading" data-book-role="loading" role="status">正在装订书页…</div>
<footer><div class="narrative"><span class="rule"></span><p data-book-role="story" aria-live="polite">一道石门之后，有一本书，收藏着无人看见的事物。</p><div class="book-hint" data-book-role="hint"></div><div class="book-archive-tools" data-book-role="archive-tools" hidden><button class="bottle-key" data-book-role="archive-key-0">开启曾经的午后</button><button class="bottle-key" data-book-role="archive-key-1">开启独自亮着的窗</button><button class="bottle-key" data-book-role="archive-key-2">开启第一次远航</button><button data-book-role="archive-choose" hidden>回到瓶架</button><button data-book-role="archive-seal" hidden>封存记忆</button></div><div class="book-star-tools" data-book-role="star-tools" hidden><button class="book-scope-key" data-book-role="scope-key" aria-label="调整望远镜，左右键转向，上下键俯仰">调整望远镜</button><button data-book-role="discover">点亮无名星</button><span class="book-star-keys" data-book-role="star-keys" hidden></span><button data-book-role="unthread" hidden>撤销一笔</button><button data-book-role="reread-coda" hidden>重读尾声</button></div><button class="book-crank-key" data-book-role="crank-key" hidden>转动黄铜摇柄 · 点亮灯塔</button><input class="book-time-key" data-book-role="time-key" type="range" min="0" max="100" step="2" value="0" aria-label="时间指针，方向键拨动" hidden><button class="book-post-key" data-book-role="post-key" hidden>寄出金色信件</button><button class="book-mark" data-book-role="mark" hidden>查看页脚的灯芯 ↗</button></div><nav aria-label="阅读操作"><button data-book-role="close" hidden>合书</button><button data-book-role="replay" hidden>重读</button><button data-book-role="prev" hidden aria-label="上一章">←</button><button class="book-next" data-book-role="next">打开绘本 <b>↗</b></button></nav></footer>`;
  return shell;
}

/**
 * Mounts The Unseen Realm 3D pop-up book inside `container` and returns an
 * external controller suitable for standalone or embedded scroll-driven use.
 *
 * @param {HTMLElement} container
 * @param {object} [options]
 * @param {'cover'|'ch1'|'ch2'|'ch3'|'ch4'|'ch5'|'closed'} [options.initialState='cover']
 * @param {boolean} [options.lockPanorama=true]
 * @param {boolean} [options.embedded=false]
 * @param {boolean} [options.showChrome]
 * @param {boolean} [options.keyboardNav]
 * @param {string} [options.assetBaseUrl]
 * @param {(interacting: boolean, detail: { kind: string | null }) => void} [options.onInteractChange]
 * @param {(snapshot: { state: string, targetState: string, chapter: number, busy: boolean, ready: boolean, sleeping: boolean, isInteracting: boolean }) => void} [options.onStateChange]
 * @param {(error: unknown) => void} [options.onError]
 */
export function mountBook(container,options={}){
  if(!container)throw new Error('mountBook requires a valid container element.');
  const {
    initialState='cover',
    lockPanorama:initialLockPanorama=true,
    embedded=false,
    showChrome=true,
    keyboardNav=!embedded,
    assetBaseUrl,
    onInteractChange,
    onStateChange,
    onError,
  }=options;

  if(assetBaseUrl)setAssetBase(assetBaseUrl);

  let ownedMarkup=false;
  let root=container;
  if(!container.querySelector('[data-book-role="stage"], #stage')){
    root=createBookMarkup(embedded);
    container.append(root);
    ownedMarkup=true;
  }
  root.classList.add('unseen-book-root');
  if(embedded)root.classList.add('book-embedded');
  if(!showChrome)root.classList.add('book-chromeless');

  const el=role=>root.querySelector(`[data-book-role="${role}"]`)||root.querySelector(`#${role}`);
  function text(role,value){const node=el(role);if(node&&node.textContent!==value)node.textContent=value;}
  const canvas=el('stage');
  const sound=new Sound();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const rendererConfig={canvas,alpha:true,antialias:true,powerPreference:'high-performance'};

  let lockPanorama=Boolean(initialLockPanorama);
  let ready=false;
  let sleeping=false;
  let disposed=false;
  let busy=false;
  let stable=0;
  let cursor=0;
  let requestedState=typeof initialState==='string'?initialState:CHAPTER_TO_STATE[parseBookState(initialState)];
  let queuedTarget=parseBookState(initialState);
  let rafId=0;
  let interacting=false;
  let interactKind=null;
  let readyResolve;
  let readyReject;
  const readyPromise=new Promise((resolve,reject)=>{readyResolve=resolve;readyReject=reject;});
  const stateWaiters=[];

  let r=null,scene=null,cam=null,resizeObserver=null,cleanupEvents=null;
  let startTrip=null,triggerWake=null,triggerSleep=null,triggerDispose=null;
  let getDiagnostics=null;

  function currentLogicalState(){
    if(stable===0&&requestedState==='closed')return 'closed';
    return CHAPTER_TO_STATE[stable];
  }

  function emitState(){
    onStateChange?.({
      state:currentLogicalState(),
      targetState:requestedState,
      chapter:stable,
      busy,
      ready,
      sleeping,
      isInteracting:interacting,
    });
  }

  function setInteracting(next,kind=null){
    const nextKind=next?kind:null;
    if(interacting===next&&interactKind===nextKind)return;
    interacting=next;
    interactKind=nextKind;
    onInteractChange?.(interacting,{kind:interactKind});
    emitState();
  }

  function flushWaiters(){
    while(stateWaiters.length){
      const w=stateWaiters[0];
      if(!busy&&(disposed||stable===w.target||queuedTarget!==w.target)){
        stateWaiters.shift();
        w.resolve(controller.getState());
      }else break;
    }
  }

  async function drainQueue(){
    if(disposed||!ready||sleeping||busy||!startTrip)return;
    if(queuedTarget===stable){
      flushWaiters();
      return;
    }
    const target=queuedTarget;
    await startTrip(target,false);
    if(!disposed&&!sleeping&&queuedTarget!==stable){
      await drainQueue();
      return;
    }
    flushWaiters();
  }

  const controller={
    ready:readyPromise,
    setTargetState(nextState){
      if(disposed)return Promise.resolve(controller.getState());
      const target=parseBookState(nextState);
      requestedState=typeof nextState==='string'?nextState:CHAPTER_TO_STATE[target];
      queuedTarget=target;
      emitState();
      if(ready&&!sleeping&&!busy&&stable===target){
        return Promise.resolve(controller.getState());
      }
      const p=new Promise(resolve=>{stateWaiters.push({target,resolve});});
      if(ready&&!sleeping&&!busy)void drainQueue();
      return p;
    },
    sleep(){
      if(disposed||sleeping)return;
      sleeping=true;
      triggerSleep?.();
      setInteracting(false,null);
      emitState();
    },
    wake(){
      if(disposed||!sleeping)return;
      sleeping=false;
      triggerWake?.();
      emitState();
      if(ready&&queuedTarget!==stable)void drainQueue();
    },
    setLockPanorama(enabled){
      lockPanorama=Boolean(enabled);
      if(lockPanorama)triggerWake?.(true);
    },
    getState(){
      return {
        state:currentLogicalState(),
        targetState:requestedState,
        chapter:stable,
        busy,
        ready,
        sleeping,
        isInteracting:interacting,
        interactKind,
        lockPanorama,
      };
    },
    dispose(){
      if(disposed)return;
      disposed=true;
      sleeping=true;
      setInteracting(false,null);
      triggerDispose?.();
      flushWaiters();
      emitState();
    },
  };

  async function start(){
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
    if(!context)throw new Error('WebGL 2 unavailable');
    r=new T.WebGLRenderer({...rendererConfig,context});r.setClearColor(0,0);r.outputColorSpace=T.SRGBColorSpace;
    const gl=r.getContext(),extension=gl.getExtension('WEBGL_debug_renderer_info');
    const gpu=String(extension?gl.getParameter(extension.UNMASKED_RENDERER_WEBGL):'');
    const software=/swiftshader|llvmpipe/i.test(gpu);
    // Avoid depth-texture shadow samplers on macOS translation layers.
    const depthShadows=!/Macintosh|Mac OS X/i.test(navigator.userAgent)&&!software;
    r.shadowMap.enabled=depthShadows;r.shadowMap.type=T.PCFSoftShadowMap;
    scene=new T.Scene();cam=new T.OrthographicCamera(-7,7,5,-5,.1,60);
    const skyLight=new T.HemisphereLight(0xfff1cf,0x849da7,1.65);scene.add(skyLight);
    const sun=new T.DirectionalLight(0xffe2b0,2.05);sun.position.set(-4,8,5);sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:23});sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0003;sun.shadow.normalBias=.012;scene.add(sun);
    const rim=new T.DirectionalLight(0x8dc8dd,1.1);rim.position.set(5,4,-6);scene.add(rim);
    const windowLamp=new T.PointLight(0xffc67c,0,6);scene.add(windowLamp);
    const ground=new T.Mesh(new T.PlaneGeometry(100,100),new T.ShadowMaterial({opacity:.22}));ground.rotation.x=-Math.PI/2;ground.position.y=-.18;ground.receiveShadow=true;if(depthShadows)scene.add(ground);
    const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=64;
    const pen=shadeCanvas.getContext('2d'),gradient=pen.createRadialGradient(32,32,4,32,32,32);
    gradient.addColorStop(0,'rgba(0,5,11,.75)');gradient.addColorStop(.68,'rgba(0,5,11,.47)');gradient.addColorStop(1,'rgba(0,5,11,0)');
    pen.fillStyle=gradient;pen.fillRect(0,0,64,64);
    const shade=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false}));
    shade.rotation.x=-Math.PI/2;shade.position.y=-.15;scene.add(shade);

    const binding=await loadModel('binding'),lid=binding.getObjectByName('CoverHinge');
    if(disposed){disposeObject(binding);r.dispose();return;}
    scene.add(binding);
    const leaf=new Leaf();leaf.visible=false;leaf.castShadow=true;scene.add(leaf);
    const archivePrints=new Map(),clockPrints=new Map(),lighthousePrints=new Map(),postAssets=new PostAssets(),stock=new Stock(binding,leaf),session=new ReadingSession(),mark=new WickMark(binding,scene);

    try{
      const proofs=await loadModel('memory-archive',archivePrints);
      disposeObject(proofs,archivePrints.values());
      for(const map of new Set([...archivePrints.values(),...stock.textures[3]]))if(map.image)r.initTexture(map);
    }catch{
      for(const map of new Set(archivePrints.values())){map.dispose();map.image?.close?.();}
      archivePrints.clear();
    }
    if(disposed){r.dispose();return;}

    let passage=null,alternateCast=null,departingView=null;
    let width=1,height=1;
    function resize(){
      width=Math.max(1,canvas.clientWidth);height=Math.max(1,canvas.clientHeight);
      r.setPixelRatio(Math.min(devicePixelRatio,software?.85:width<650?1.25:1.65));
      r.setSize(width,height,false);
    }
    resizeObserver=new ResizeObserver(resize);resizeObserver.observe(canvas);resize();

    let cast=null,move=null,t=0,last=performance.now(),orbitX=.13,orbitY=.54,drag=null,lastStory='',readyAt=0;
    const chapters=new Map(),samples=[],clock={frames:0},raycaster=new T.Raycaster(),pointer=new T.Vector2(),v=new T.Vector3();
    const diagnostics=new URLSearchParams(location.search).has('inspect');

    function localPoint(e){
      const rect=canvas.getBoundingClientRect();
      return {x:e.clientX-rect.left,y:e.clientY-rect.top,rect};
    }
    function positionScreen(o,dy=0){o.localToWorld(v.set(0,dy,0)).project(cam);return {x:(v.x+1)*width/2,y:(1-v.y)*height/2};}

    function snapshot(){
      const c=chapters.get(0),m=chapters.get(1),materials=new Set();scene.traverse(o=>{for(const mat of [o.material].flat())if(mat)materials.add(mat);});
      const workshop=chapters.get(2),n=workshop?.n;
      const clockwork=workshop?{progress:workshop.progress,running:workshop.running,train:workshop.train.map(w=>w.rotation.z),
        hand:n.TimeHand.rotation.z,pendulum:n.RegulatorPendulum.rotation.z,sand:n.UpperSand.scale.y,warm:workshop.warm,pocket:workshop.pocket,gong:workshop.gong,
        pocketPoint:positionScreen(n.PocketWatch,.17),gongPoint:positionScreen(n.GongDisc,-.27),tip:positionScreen(n.MinuteTip),hub:positionScreen(n.TimeHand),
        lamps:workshop.lamps.map(m=>m.emissiveIntensity),fold:n.LyreFrame.rotation.x,token:workshop.token.visible}:null;
      const archive=chapters.get(3);
      const memoryRoom=archive?{current:archive.current,desired:archive.desired,focus:archive.focus,path:archive.path,complete:archive.path===1,
        stoppers:[...archive.stoppers],held:archive.held,seen:[...archive.visited],worlds:archive.worlds.map(w=>w.visible),galaxy:archive.galaxy,
        tips:archive.plugs.map(p=>positionScreen(p,.095)),chime:positionScreen(archive.n.ChimeClapper,-.24),ring:archive.chime,crystal:archive.crystal.visible,
        particles:archive.particles.points.visible?archive.particles.count:0}:null;
      const obs=chapters.get(4);
      const stars=obs?{az:obs.az,alt:obs.alt,near:obs.proximity,aligned:obs.aligned,discovered:obs.discovered,ready:obs.ready,finished:obs.finished,full:obs.full,route:[...obs.route],available:[...obs.available],
        scope:positionScreen(obs.n.TelescopeAltitude),beacon:positionScreen(obs.beacon),points:obs.atlas.stars.map(s=>positionScreen(s.group)),stanza:passage?.stanza,epilogue:!!passage?.epilogue,sky:obs.atlas.root.visible}:null;
      return {stars,memoryRoom,crystalMark:mark.crystal.visible,clockwork,lighthousePrints:lighthousePrints.size,postPrintReady:!!postAssets.ink,postSourceBytes:postAssets.bytes?.byteLength??0,materials:materials.size,held:drag?.name??null,mail:m?{state:m.state,near:m.near,distance:m.cable.distance,speed:m.cable.velocity,angle:m.cable.angle,extension:m.cable.extension,light:m.lit,stamped:m.stamped,chime:m.chime,
        letter:positionScreen(m.n.GoldLetter),slot:positionScreen(m.n.DeliveryMouth),stamp:positionScreen(m.n.StampPress,.38),bell:positionScreen(m.n.ChimeSwing,-.24),
        walker:alternateCast?.traveler.position.toArray(),replyVisible:m.n.ReplyCard.visible}:null,stable,cursor,busy,sleeping,lockPanorama,charge:c?.charge??0,angle:c?.angle??0,reply:c?.reply??0,
        windowOn:c?.windowOn,bell:c?.bellTime,ending:!!passage?.finished,act:passage?.act??null,age:passage?.age??0,beat:passage?.beat??0,manual:passage?.manual??false,cameraPose:lockPanorama?[...PANORAMA_POSE]:passage?.pose.slice(),walk:cast?.walk??0,completed:[...session.completed],keepsakes:[...session.keepsakes],wickInFlight:mark.wick.visible,chapterSources:sound.activeChapterSources,crank:c&&positionScreen(c.nodes.Crank),gear:c?.nodes.Idler.rotation.z,
        hotspots:c?Object.fromEntries(['Window','Bell','Response'].map(n=>[n,positionScreen(c.nodes[n])])):{},
        resident:[...chapters.keys()],chapterLights:[...chapters.values()].filter(x=>x.light).length,snow:!!c?.snow.visible,
        memory:{...r.info.memory},calls:r.info.render.calls,triangles:r.info.render.triangles,readyAt,
        lost:gl.isContextLost(),depthShadows,pixelRatio:r.getPixelRatio(),sampleCount:samples.length,frames:clock.frames,renderer:gpu};
    }

    getDiagnostics=()=>({snapshot,
      clockRim:angle=>{
        const n=chapters.get(2).n.DialBridge;
        n.localToWorld(v.set(.66*Math.sin(angle),.66*Math.cos(angle),.11)).project(cam);
        return {x:(v.x+1)*width/2,y:(1-v.y)*height/2};
      },
      starBend:()=>chapters.get(4)?.anchors.map(bendingSample).filter(Boolean)??[],
      archiveBend:()=>chapters.get(3)?.anchors.map(bendingSample).filter(Boolean)??[],
      clockBend:()=>chapters.get(2)?.anchors.map(bendingSample).filter(Boolean)??[],
      frameStats:()=>({geometries:r.info.memory.geometries,textures:r.info.memory.textures,calls:r.info.render.calls,triangles:r.info.render.triangles,resident:chapters.size,heap:performance.memory?.usedJSHeapSize}),
      geometry:()=>chapters.get(1)?.inspect(leaf,alternateCast),
      trolley:()=>{const m=chapters.get(1);return m&&{distance:m.cable.distance,velocity:m.cable.velocity,angle:m.cable.angle,error:m.n.CarPivot.getWorldPosition(v).distanceTo(m.cable.point)};},
      folded:()=>chapters.has(1)?[...chapters.get(1).anchors,alternateCast.traveler,alternateCast.ray].map(bendingSample).filter(Boolean):[],samples:()=>samples.slice(),clear:()=>samples.splice(0)});

    if(diagnostics){
      window.readerTest=getDiagnostics();
      window.bookController=controller;
    }

    async function prepare(bookNumber){
      if(bookNumber===0||bookNumber===6)return;
      const index=bookNumber-1;
      if(!chapters.has(index)){
        if(index===0&&!postAssets.ink){
          await postAssets.prepare(r,[...stock.textures[1],...stock.textures[2]]).catch(()=>postAssets.close());
        }
        if(index===1)await postAssets.prepare(r,stock.textures[1]);
        const c=index===0?await Lighthouse.create(lighthousePrints):index===1?await PostOffice.create(postAssets):index===2?await Clockmaker.create(clockPrints):index===3?await MemoryArchive.create(archivePrints):await Observatory.create();c.root.visible=false;chapters.set(index,c);scene.add(c.root);
        for(const anchor of c.anchors)anchor.userData.glued=anchor.position.clone();
      }
      if(!cast){
        cast=await Cast.create();alternateCast=new Cast(cast.traveler.clone(true),cast.ray.clone(true));
        for(const pair of [cast,alternateCast]){scene.add(pair.traveler,pair.ray);pair.traveler.visible=pair.ray.visible=false;}
      }
      const textures=new Set(stock.textures[index].filter(map=>map.image));
      chapters.get(index).root.traverse(o=>{for(const m of [o.material].flat())if(m?.map)textures.add(m.map);});
      const readyCompile=r.compileAsync(scene,cam);
      for(const texture of textures)r.initTexture(texture);
      await readyCompile;
    }

    function releaseExcept(bookNumber){
      const keep=bookNumber===6?4:bookNumber-1;
      for(const [i,c] of chapters)if(i!==keep){c.dispose();chapters.delete(i);}
      if(bookNumber<2||bookNumber>4){
        for(const map of new Set(clockPrints.values())){map.dispose();map.image?.close?.();}
        clockPrints.clear();
      }
      if(bookNumber===0||bookNumber>3)postAssets.close();
      if(bookNumber===0||bookNumber>2){
        for(const map of new Set(lighthousePrints.values())){map.dispose();map.image?.close?.();}
        lighthousePrints.clear();
      }
    }

    function ui(){
      const setHidden=(role,val)=>{const node=el(role);if(node)node.hidden=val;};
      const setDisabled=(role,val)=>{const node=el(role);if(node)node.disabled=val;};
      setHidden('mark',true);const n=stable;
      const registerLabels=root.querySelector('.book-register-labels');
      registerLabels.hidden=n===0||n===6;
      for(const label of registerLabels.children){
        if(Number(label.dataset.registerChapter)===n)label.setAttribute('aria-current','step');
        else label.removeAttribute('aria-current');
      }
      setHidden('star-tools',busy||n!==5);
      root.classList.toggle('last-sky',n===5&&!busy);
      root.classList.remove('coda');
      setHidden('archive-tools',busy||n!==4);
      setHidden('archive-seal',true);
      setHidden('archive-choose',true);
      setHidden('crank-key',busy||n!==1||chapters.get(0)?.charge===1);
      setHidden('time-key',busy||n!==3);
      if(n===3&&!busy&&el('time-key'))el('time-key').value=String(Math.round(chapters.get(2).progress*100));
      setHidden('post-key',busy||n!==2);
      setDisabled('post-key',busy||n!==2||!chapters.get(1)?.canPick);
      setDisabled('next',busy||n===5);
      setHidden('next',n===5||n===6||(n===0&&busy));
      const nextBtn=el('next');if(nextBtn)nextBtn.innerHTML=n?'下一页 <b>→</b>':'打开绘本 <b>↗</b>';
      for(const role of ['close','prev','replay']){setHidden(role,role==='prev'?n<2:n===0||n===6);setDisabled(role,busy);}
      for(const role of ['wide','skip'])setHidden(role,busy||n<1||n>5);
      if(busy){text('hint','');return;}
      text('folio',n===6?'深 海 藏 书 · 卷 终':n?'卷 一   /   第 '+['一','二','三','四','五'][n-1]+' 章':'深 海 藏 书 · 卷 一');
      text('title',n===6?'不可见之境 · 卷终':n?folios[n-1][0]:'不可见之境');text('subtitle',n===6?'End of Volume I':n?folios[n-1][1]:'The Unseen Realm');
      text('story',n===1?acts[0]:n===2?postActs[0]:n===3?clockActs[0]:n===4?archiveActs[0]:n===5?starActs[0]:n===6?'合上最后一页，星光与回信仍留在书页之间。':'一道石门之后，有一本书，收藏着无人看见的事物。');
      text('hint',!n?'轻触封面，打开见闻录':n===6?'向上滚动或点击 ← 回到第五章':'');
      lastStory='';
    }

    async function trip(target,replay=false){
      if(disposed||busy||target<0||target>6||(!replay&&target===stable))return;
      busy=true;keyTurn=false;buttonTurn=false;let failed=false;
      setInteracting(false,null);
      if(drag&&canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id);
      if(stable===3&&chapters.has(2))chapters.get(2).token.visible=false;
      const leavingStars=stable===5?chapters.get(4):null;
      const leavingArchive=stable===4?chapters.get(3):null;
      const leavingPost=stable===2?chapters.get(1):null;
      drag=null;departingView=passage?{pose:(lockPanorama?PANORAMA_POSE:passage.pose).slice(),cursor}:null;passage=null;sound.exit();if(chapters.get(0))chapters.get(0).dragging=false;ui();emitState();
      const step=async(to,duration)=>{
        const from=cursor;
        await new Promise(resolve=>{move={from,to,elapsed:0,duration:(reduced.matches?.22:1)*duration,resolve};});
      };
      try{
        if(leavingStars){
          if(leavingStars.discovered)sound.note(523.25,.41,'sine',.032,.08,0,'book');
          await leavingStars.secure();
        }
        if(leavingArchive)await leavingArchive.secure(sound);
        if(leavingPost)await leavingPost.secure(reduced.matches);
        if(replay){
          const back=stable===1?.49:stable-.30;
          await step(back,660);chapters.get(stable-1)?.reset?.();await step(stable,820);
        }else{
          while(stable!==target&&!disposed){
            const next=stable+Math.sign(target-stable);await prepare(next);
            if(disposed)break;
            sound.rustle();
            await step(next,stable===0||next===0||stable===6||next===6?1850:2050);stable=next;releaseExcept(stable);
          }
        }
      }catch(e){failed=true;cursor=stable;releaseExcept(stable);text('loading','纸页未能载入，请再试一次。');console.error(e);onError?.(e);}
      finally{
        busy=false;departingView=null;
        if(!disposed){
          if(stable===1){passage=new FirstPassage(session,reduced.matches);sound.enter();}
          else if(stable===2){passage=new PostPassage(session,reduced.matches);sound.enter();}
          else if(stable===3){passage=new ClockPassage(session,reduced.matches);sound.enter();}
          else if(stable===4){passage=new ArchivePassage(session,reduced.matches);sound.enter();}
          else if(stable===5){passage=new StarPassage(chapters.get(4),session,reduced.matches);sound.enter();}
          if(lockPanorama&&passage){
            passage.panorama?.();
            orbitX=.13;orbitY=.54;
          }
          ui();
          if(!failed)text('loading','');
          emitState();
        }
      }
    }
    startTrip=trip;

    const bindClick=(role,fn)=>{const node=el(role);if(node)node.onclick=fn;};
    bindClick('next',()=>{queuedTarget=Math.min(5,stable+1);requestedState=CHAPTER_TO_STATE[queuedTarget];void trip(queuedTarget);});
    bindClick('prev',()=>{queuedTarget=Math.max(0,stable-1);requestedState=CHAPTER_TO_STATE[queuedTarget];void trip(queuedTarget);});
    bindClick('close',()=>{queuedTarget=0;requestedState='closed';void trip(0);});
    bindClick('replay',()=>void trip(stable,true));
    bindClick('wide',()=>{passage?.panorama?.();orbitX=.13;orbitY=.54;});
    bindClick('mark',()=>passage?.inspectMark?.());
    bindClick('skip',()=>passage?.skip?.());
    bindClick('audio',()=>{
      sound.set(!sound.enabled);
      const btn=el('audio');
      if(btn){btn.setAttribute('aria-pressed',String(sound.enabled));btn.ariaLabel=btn.title=sound.enabled?'静音':'开启声音';}
    });
    bindClick('full',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen();}catch{text('hint','当前浏览器未提供全屏显示。');}});

    const observatory=()=>!busy&&stable===5?chapters.get(4):null;
    const joinStar=i=>observatory()?.join(i,sound);
    const lightStar=()=>{const c=observatory();if(c?.discover(session,sound)&&!lockPanorama)passage.manual=false;};
    const starKeys=el('star-keys');
    if(starKeys&&!starKeys.children.length){
      for(const [i,item] of relics.entries()){
        const button=document.createElement('button');button.textContent='连接'+item[1];button.onclick=()=>joinStar(i);starKeys.append(button);
      }
    }
    const scopeKey=el('scope-key');
    bindClick('scope-key',()=>{const c=observatory();if(c)c.aim(c.goalAz-c.az,c.goalAlt-c.alt,sound);});
    if(scopeKey)scopeKey.onkeydown=e=>{
      const keys={ArrowLeft:[-.075,0],ArrowRight:[.075,0],ArrowUp:[0,.045],ArrowDown:[0,-.045]};
      if(keys[e.key]){e.preventDefault();e.stopPropagation();observatory()?.aim(...keys[e.key],sound);}
    };
    bindClick('discover',lightStar);
    bindClick('unthread',()=>observatory()?.undo(sound));
    bindClick('reread-coda',()=>{const c=observatory();if(c?.finished){c.finale=4.3;if(!lockPanorama)passage.manual=false;}});

    const archive=()=>!busy&&stable===4?chapters.get(3):null;
    for(let i=0;i<3;i++)bindClick('archive-key-'+i,()=>{if(archive()){passage.browsing=false;archive().keyOpen(i);}});
    bindClick('archive-choose',()=>{if(archive()){archive().focus=-1;passage.browse();}});
    bindClick('archive-seal',()=>{if(archive()){archive().close(sound);passage.browse();}});

    const post=()=>!busy&&stable===2?chapters.get(1):null;
    bindClick('post-key',()=>{const c=post();if(!c?.canPick)return;c.pick(sound);c.release(true,sound);});

    const workshop=()=>!busy&&stable===3?chapters.get(2):null;
    const timeKey=el('time-key');
    if(timeKey){
      timeKey.onkeydown=e=>{if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.key))e.stopPropagation();};
      timeKey.oninput=()=>{if(workshop())workshop().scrub(Number(timeKey.value)/100,passage,sound);};
    }
    const active=()=>!busy&&stable===1?chapters.get(0):null;

    function castPointer(e){
      const {x,y}=localPoint(e);
      pointer.set(x/width*2-1,1-y/height*2);raycaster.setFromCamera(pointer,cam);
      return {x,y};
    }
    function pickStar(c,local){
      const owned=c.available.map(i=>c.atlas.stars[i].group),hit=raycaster.intersectObjects(owned,true)[0];
      for(let node=hit?.object;node;node=node.parent){const i=c.atlas.stars.findIndex(s=>s.group===node);if(i>=0)return i;}
      let closest=-1,radius=width<650?25:19;
      for(const i of c.available){const pos=positionScreen(c.atlas.stars[i].group),dist=Math.hypot(pos.x-local.x,pos.y-local.y);if(dist<radius){radius=dist;closest=i;}}
      return closest;
    }
    function hits(e){
      const local=castPointer(e);
      const c=active();
      const bookHit=raycaster.intersectObject(binding,true)[0];
      if(stable>=1&&stable<=5&&!busy&&session.keepsakes.size&&bookHit&&onRegister(bookHit.point))return 'mark';
      const edge=bookHit&&bookHit.point.z>1.72&&Math.abs(bookHit.point.x)>3.42;
      const pageEdge=edge?(bookHit.point.x>0&&stable<5?'next':bookHit.point.x<0&&stable>1?'prev':'orbit'):'orbit';
      const observ=observatory();
      if(observ){
        if(observ.ready){
          const i=pickStar(observ,local);if(i>=0)return 'star'+i;
        }else if(!observ.discovered){
          const p=positionScreen(observ.beacon);
          if(Math.hypot(local.x-p.x,local.y-p.y)<24)return 'beacon';
          const pivot=positionScreen(observ.n.TelescopeAltitude);
          if(Math.hypot(local.x-pivot.x,local.y-pivot.y)<24||raycaster.intersectObject(observ.n.TelescopeAzimuth,true).length)return 'scope';
        }
        return pageEdge;
      }
      const gallery=archive();
      if(gallery){
        for(let i=0;i<3;i++){
          const tip=positionScreen(gallery.plugs[i],.095);
          if(Math.hypot(tip.x-local.x,tip.y-local.y)<(width<650?19:13))return 'vial'+i;
        }
        const hit=raycaster.intersectObjects([...gallery.jars,gallery.n.CrystalChime],true)[0];
        for(let o=hit?.object;o;o=o.parent){
          const i=gallery.jars.indexOf(o);if(i>=0)return 'vial'+i;
          if(o===gallery.n.CrystalChime)return 'chime';
        }
        return pageEdge;
      }
      const clockwork=workshop();
      if(clockwork){
        const names=['DialBridge','PocketWatch','DeskGong'];
        const first=raycaster.intersectObject(clockwork.root,true)[0];
        for(let node=first?.object;node;node=node.parent)if(names.includes(node.name))return node.name;
        for(const [node,offset,name] of [[clockwork.n.MinuteTip,0,'DialBridge'],[clockwork.n.PocketWatch,.16,'PocketWatch'],[clockwork.n.GongDisc,-.27,'DeskGong']]){
          const at=positionScreen(node,offset);if(Math.hypot(at.x-local.x,at.y-local.y)<(width<650?22:11))return name;
        }
        return pageEdge;
      }
      const postal=post();
      if(postal){
        const hit=raycaster.intersectObject(postal.root,true)[0];
        for(let o=hit?.object;o;o=o.parent){
          if(o===postal.n.GoldLetter&&postal.canPick)return 'letter';
          if(o===postal.n.DoorChime||o===postal.n.StampPress)return o.name;
        }
        const button=positionScreen(postal.n.GoldLetter);
        if(postal.canPick&&Math.hypot(button.x-local.x,button.y-local.y)<(width<650?24:18))return 'letter';
        for(const [node,dy,name] of [[postal.n.StampPress,.38,'StampPress'],[postal.n.ChimeSwing,-.24,'DoorChime']]){
          const a=positionScreen(node,dy);if(Math.hypot(a.x-local.x,a.y-local.y)<(width<650?16:11))return name;
        }
        return pageEdge;
      }
      if(!c)return !stable&&!busy&&bookHit?'cover':pageEdge;
      const first=raycaster.intersectObjects(c.root.children,true).find(hit=>hit.object.isMesh&&hit.object!==c.shaft);
      const names=['EngineFold','HouseFold','BellFold','SignalFold'];
      for(let o=first?.object;o;o=o.parent)if(names.includes(o.name))return o.name;
      for(const [node,name] of [['Crank','EngineFold'],['Bell','BellFold'],['Window','HouseFold'],['Response','SignalFold']]){
        const a=positionScreen(c.nodes[node]);if(Math.hypot(a.x-local.x,a.y-local.y)<(width<650?22:14))return name;
      }
      return pageEdge;
    }

    function galleryTip(i){return positionScreen(archive().plugs[i],.095);}
    function pullVial(local){
      const {x,y}=drag.axis;
      const amount=((local.x-drag.startX)*x+(local.y-drag.startY)*y)/Math.max(1,x*x+y*y);
      archive().pull(amount/.39);
    }
    function aimLetter(e){
      const local=castPointer(e);const point=raycaster.ray.intersectPlane(drag.plane,new T.Vector3());
      if(!point)return;
      point.add(drag.offset);point.x=T.MathUtils.clamp(point.x,-4.65,4.65);point.y=T.MathUtils.clamp(point.y,.64,3.9);
      const target=positionScreen(post().n.DeliveryMouth),dist=Math.hypot(local.x-target.x,local.y-target.y);
      post().aim(point,dist<(width<650?30:38));
    }

    canvas.onpointerdown=e=>{
      if(busy||sleeping||drag||e.button!==0)return;
      const local=localPoint(e),name=hits(e),c=active();
      const center=name==='EngineFold'?positionScreen(c.nodes.Crank):null;
      drag={name,id:e.pointerId,x:local.x,y:local.y,travel:0,center,
        theta:center?Math.atan2(local.y-center.y,local.x-center.x):0};
      if(name==='scope')observatory().held=true;
      if(name.startsWith('star'))observatory().atlas.dragFrom=Number(name.at(-1));
      if(name.startsWith('vial')){
        const i=Number(name.at(-1)),tip=galleryTip(i);
        const top=positionScreen(archive().plugs[i],1.095);
        drag.axis={x:top.x-tip.x,y:top.y-tip.y};drag.startX=local.x;drag.startY=local.y;
        archive().grip(i,sound);
      }
      if(name==='DialBridge'){passage.held=true;workshop().automatic=false;drag.theta=workshop().angleAt(raycaster.ray);}
      if(name==='letter'){
        const mail=post(),origin=mail.n.GoldLetter.getWorldPosition(new T.Vector3());
        drag.plane=new T.Plane().setFromNormalAndCoplanarPoint(cam.getWorldDirection(new T.Vector3()),origin);
        const point=raycaster.ray.intersectPlane(drag.plane,new T.Vector3());drag.offset=origin.clone().sub(point);
        mail.pick(sound);
      }
      if(center){c.dragging=true;passage?.hold();}else if(name==='orbit')passage?.takeover();
      if(!['next','prev','cover'].includes(name))setInteracting(true,name);
      canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});
    };

    canvas.onpointermove=e=>{
      if(sleeping)return;
      if(!drag){
        const name=busy?'':hits(e),c=observatory();if(c)c.atlas.hover=name.startsWith('star')?Number(name.at(-1)):-1;
        canvas.style.cursor=busy?'default':name==='orbit'||name==='scope'?'grab':'pointer';return;
      }
      if(e.pointerId!==drag.id)return;
      const local=localPoint(e),dx=local.x-drag.x,dy=local.y-drag.y;drag.travel+=Math.hypot(dx,dy);
      if(drag.name==='scope'&&observatory()){observatory().aim(dx*5/width,-dy*3/height,sound);}
      else if(drag.name.startsWith('star')&&observatory()){
        const c=observatory();castPointer(e);c.atlas.hover=pickStar(c,local);
        const plane=new T.Plane().setFromNormalAndCoplanarPoint(cam.getWorldDirection(new T.Vector3()),c.atlas.stars[Number(drag.name.at(-1))].group.position);
        c.atlas.pointer=raycaster.ray.intersectPlane(plane,new T.Vector3());
      }
      else if(drag.name.startsWith('vial')&&archive())pullVial(local);
      else if(drag.name==='DialBridge'&&workshop()){
        castPointer(e);const theta=workshop().angleAt(raycaster.ray);
        if(theta!==null&&drag.theta!==null){
          const delta=theta-drag.theta;workshop().turn(Math.atan2(Math.sin(delta),Math.cos(delta)),passage,sound);
        }
        drag.theta=theta;
      }else if(drag.name==='letter'&&post()){aimLetter(e);}
      else if(drag.center&&active()){
        const rx=local.x-drag.center.x,ry=local.y-drag.center.y,theta=Math.atan2(ry,rx);
        if(Math.hypot(rx,ry)>4){const delta=Math.atan2(Math.sin(theta-drag.theta),Math.cos(theta-drag.theta));active().turn(-delta,sound);}
        drag.theta=theta;
      }else if(drag.name==='orbit'){orbitX=T.MathUtils.clamp(orbitX-dx*.004,-.49,.49);orbitY=T.MathUtils.clamp(orbitY+dy*.003,.35,.90);}
      drag.x=local.x;drag.y=local.y;
    };

    function end(e,cancel){
      if(!drag||e.pointerId!==drag.id)return;const {name,travel}=drag;
      const local=localPoint(e);
      if(observatory()){
        const c=observatory();c.held=false;
        if(!cancel&&name==='beacon'&&travel<10)lightStar();
        if(!cancel&&name.startsWith('star')){castPointer(e);const targetStar=pickStar(c,local);if(targetStar>=0){joinStar(Number(name.at(-1)));joinStar(targetStar);}}
        c.atlas.pointer=null;c.atlas.hover=-1;c.atlas.dragFrom=-1;
      }
      if(name==='letter'&&post()){if(!cancel)aimLetter(e);post().release(!cancel&&post().near,sound);}
      if(name.startsWith('vial')&&archive()){
        if(!cancel)pullVial(local);
        if(!cancel&&archive().stoppers[archive().held]>=.58)passage.browsing=false;
        archive().release(cancel,sound);
      }
      if(name==='chime'&&!cancel&&travel<9&&archive())archive().ring(sound);
      if(name==='DialBridge'&&passage)passage.held=false;
      drag=null;
      setInteracting(false,null);
      if(active())active().dragging=false;
      if(!cancel&&['next','prev'].includes(name)){
        queuedTarget=Math.max(0,Math.min(5,stable+(name==='next'?1:-1)));
        requestedState=CHAPTER_TO_STATE[queuedTarget];
        void trip(queuedTarget);return;
      }
      if(!cancel&&travel<9){
        if(observatory()&&name!=='mark')return;
        if(name==='cover'){queuedTarget=1;requestedState='ch1';void trip(1);}
        else if(name==='mark')passage?.inspectMark?.();
        else (workshop()??post()??active())?.act(name,sound);
      }
    }
    canvas.onpointerup=e=>end(e,false);
    canvas.onpointercancel=canvas.onlostpointercapture=e=>end(e,true);

    let keyTurn=false, buttonTurn=false;
    bindClick('crank-key',()=>{
      if(!active()||active().charge===1)return;
      passage?.hold();
      buttonTurn=true;
    });
    const onKeyDown=e=>{
      if(sleeping||disposed||e.ctrlKey||e.metaKey||e.altKey)return;
      if(e.code==='KeyR'&&active()){keyTurn=true;passage?.hold();active().dragging=true;setInteracting(true,'KeyR');e.preventDefault();return;}
      if(!keyboardNav||e.repeat||e.target?.tagName==='BUTTON')return;
      if(e.key==='ArrowRight'){queuedTarget=Math.min(5,stable+1);requestedState=CHAPTER_TO_STATE[queuedTarget];void trip(queuedTarget);}
      if(e.key==='ArrowLeft'){queuedTarget=Math.max(0,stable-1);requestedState=CHAPTER_TO_STATE[queuedTarget];void trip(queuedTarget);}
      if(e.key==='Enter'&&!stable){queuedTarget=1;requestedState='ch1';void trip(1);}
    };
    function keyUp(){
      keyTurn=false;
      if(active()&&!drag)active().dragging=false;
      if(!drag)setInteracting(false,null);
    }
    const onKeyUp=e=>{if(e.code==='KeyR')keyUp();};
    const cancelAllDrags=()=>{
      keyUp();
      if(drag){
        if(observatory()){observatory().held=false;observatory().atlas.pointer=null;observatory().atlas.hover=-1;observatory().atlas.dragFrom=-1;}
        if(archive())archive().release(true,sound);
        if(workshop()&&passage)passage.held=false;
        if(post()?.state==='picked')post().release(false,sound);
        if(canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id);
        drag=null;
      }
      if(active())active().dragging=false;
      setInteracting(false,null);
    };
    addEventListener('keydown',onKeyDown);
    addEventListener('keyup',onKeyUp);
    addEventListener('blur',cancelAllDrags);
    cleanupEvents=()=>{
      removeEventListener('keydown',onKeyDown);
      removeEventListener('keyup',onKeyUp);
      removeEventListener('blur',cancelAllDrags);
    };

    const zAxis=new T.Vector3(0,0,1);
    function glue(c,travel,role,cover){
      for(const a of c.anchors){
        const base=a.userData.glued;a.position.copy(base);a.rotation.order='ZXY';a.rotation.z=0;
        if(cover&&base.x<0){
          a.position.y-=.50;a.position.applyAxisAngle(zAxis,-cover*Math.PI);a.position.y+=.50;a.rotation.z=-cover*Math.PI;continue;
        }
        const attached=travel&&leaf.visible&&((role==='out'&&base.x>0)||(role==='in'&&base.x<0));
        if(attached)bend(a,leaf,role==='in');else unbend(a);
      }
    }

    function frame(now){
      if(sleeping||disposed){rafId=0;return;}
      const raw=now-last,dt=Math.min(.12,Math.max(0,raw*.001));last=now;t+=dt;clock.frames++;
      if(diagnostics&&raw>0&&samples.length<20000)samples.push(raw);
      let finish=null;
      if(move){move.elapsed+=Math.min(Math.max(raw,0),50);const f=clamp(move.elapsed/move.duration);cursor=T.MathUtils.lerp(move.from,move.to,ease(0,1,f));if(f===1){finish=move.resolve;move=null;}}
      const p=poseAt(cursor),fraction=cursor-Math.floor(cursor),inTurn=cursor>1&&cursor<5&&fraction>.00001&&fraction<.99999;
      const inBackClose=cursor>5;
      const lo=Math.floor(cursor)-1,turn=inTurn?p.page:inBackClose?p.backCover:0;
      const backClosed=p.backCover??0;
      const closedAmt=Math.max(p.cover,backClosed);
      shade.scale.set(12.4-5.7*closedAmt,8.0,1);shade.position.x=2.48*p.cover-2.48*backClosed;
      lid.rotation.z=-p.cover*Math.PI;
      leaf.visible=(inTurn&&turn>.001&&turn<.999)||(inBackClose&&backClosed>.001);
      leaf.setTurn(turn);
      stock.update(p.index,inTurn,lo,inTurn?p.page:0);
      const usedPairs=new Set();
      for(const [i,c] of chapters){
        const role=inTurn?(i===lo?'out':'in'):inBackClose?'out':'fixed';
        const lift=inTurn?(role==='out'?1-ease(0,.29,fraction):ease(.70,1,fraction)):p.index===i?p.lift:0;
        const shown=cursor>.015&&(!inBackClose||backClosed<.92)&&(inTurn?(role==='out'?turn<.975:turn>.025):i===p.index);
        c.root.visible=shown;c.pose(lift);glue(c,inTurn,role,p.cover);
        if(i===0){if((keyTurn||buttonTurn)&&active()){
          c.turn(dt*3.8,sound);
          if(c.charge===1){buttonTurn=false;const key=el('crank-key');if(key)key.hidden=true;}
        }if(active()&&passage){passage.tick(dt,c,sound);sound.update(t,c.charge,passage.beat);}
          c.tick(dt,t,lift,reduced.matches,stable===1?passage:null);}
        if(i===1){if(post()&&passage)passage.tick(dt,c,sound);else c.safeTick(dt,reduced.matches);}
        if(i===2&&workshop()&&passage){passage.tick(dt,c,sound);c.tick(dt,passage,sound);}
        if(i===3){
          if(archive()&&passage){c.tick(dt,passage,sound,reduced.matches);passage.tick(dt,c,sound);}
          else if(c.parking)c.tick(dt,null,sound,reduced.matches);
        }
        if(i===4){if(observatory()&&passage)passage.tick(dt,sound);else if(c.parking)c.park(dt);}
        const pair=i%2===0?cast:alternateCast;
        if(pair&&shown){
          usedPairs.add(pair);
          if(i===4)starActors(pair,c,lift,t,observatory()?passage:null);
          else if(i===3){archiveActors(pair,c,lift,t,archive()?passage:null);if(archive()&&passage)c.award(pair,passage);}
          else if(i===2){clockActors(pair,c,lift,t,reduced.matches,workshop()?passage:null);if(workshop()&&passage)c.award(pair,passage);}
          else if(i===1)postalActors(pair,lift,t,c,reduced.matches,dt,stable===2?passage:null);
          else pair.update(lift,t,c,reduced.matches,dt,i===0?passage:null);
          for(const actor of [pair.traveler,pair.ray]){
            const rides=leaf.visible&&((role==='out'&&actor.position.x>0)||(role==='in'&&actor.position.x<0));
            if(rides)bend(actor,leaf,role==='in');else unbend(actor);
          }
        }
      }
      for(const pair of [cast,alternateCast])if(pair&&!usedPairs.has(pair)){
        for(const actor of [pair.traveler,pair.ray]){unbend(actor);actor.visible=false;}
      }
      mark.update(session,passage,cast,stable);

      const gallery=archive();
      if(gallery&&passage){
        text('story',passage.copy(gallery));const skipBtn=el('skip');if(skipBtn)skipBtn.hidden=passage.age>4||gallery.current>=0||reduced.matches;
        const activeJar=gallery.current>=0||gallery.desired>=0;
        const seal=el('archive-seal');if(seal)seal.hidden=!activeJar;
        const choose=el('archive-choose');if(choose)choose.hidden=!activeJar||passage.browsing;
        const markBtn=el('mark');if(markBtn)markBtn.hidden=!passage.finished;text('mark','查看页脚的记忆水晶 ↗');
        text('hint',gallery.galaxy>0?'三段记忆，在书沟上方相遇。':gallery.current>=0?memories[gallery.current][0]:gallery.focus>=0?memories[gallery.focus][0]+' · 向上提起木塞':width<650?'选择记忆瓶，或向上提起瓶塞':passage.age>5?'向上提起任意一只瓶塞 · Tab 可选择记忆':'');
      }
      const stars=observatory();if(stars&&passage){
        text('title',stars.finished?(stars.full?'不可见的星座':'今夜的星图'):folios[4][0]);
        text('subtitle',stars.finished?(stars.full?'The Invisible Constellation':'A Sky of Your Own'):folios[4][1]);
        text('story',passage.copy());const skipBtn=el('skip');if(skipBtn)skipBtn.hidden=stars.age>5||stars.adjusted||reduced.matches;
        root.classList.toggle('coda',passage.epilogue);
        const scopeBtn=el('scope-key');if(scopeBtn)scopeBtn.hidden=stars.discovered;
        const discBtn=el('discover');if(discBtn){discBtn.hidden=stars.discovered;discBtn.disabled=!stars.aligned;}
        const sKeys=el('star-keys');if(sKeys){sKeys.hidden=!stars.ready||stars.finished;[...sKeys.children].forEach((b,i)=>{b.hidden=!stars.available.includes(i)||stars.route.includes(i);});}
        const unthreadBtn=el('unthread');if(unthreadBtn)unthreadBtn.hidden=!stars.ready||!stars.route.length;
        const rereadBtn=el('reread-coda');if(rereadBtn)rereadBtn.hidden=!passage.epilogue||passage.stanza!==2;
        const markBtn=el('mark');if(markBtn)markBtn.hidden=!stars.discovered||stars.rise<1.42;text('mark','查看页脚的无名星 ↗');
        text('hint',stars.finished?(passage.epilogue?'尾声 · '+['一','二','三'][passage.stanza]:(stars.full?'不可见的星座 · 星潮鳐':'今夜的星图')):stars.discovered?(stars.ready?'点选亮星或从一颗拖向另一颗 · '+stars.route.length+' / '+stars.available.length:'页脚的收藏正升入星空'):stars.adjusted?stars.direction():width<650?'调整望远镜，再点亮星光':'拖动黄铜望远镜寻找无名星 · Tab 可选望远镜，用方向键调整');
      }
      const room=workshop();if(room&&passage){
        text('story',clockActs[passage.act]);const skipBtn=el('skip');if(skipBtn)skipBtn.hidden=passage.age>=5||room.touched||reduced.matches;
        if(timeKey){timeKey.value=String(Math.round(room.progress*100));timeKey.setAttribute('aria-valuetext',timeKey.value+'%');}
        const markBtn=el('mark');if(markBtn)markBtn.hidden=!passage.finished;text('mark','查看页脚的时间齿轮 ↗');
        text('hint',passage.finished?'时间齿轮已入册 · 仍可回拨指针':room.touched?'时刻  '+timeKey?.value+'%':width<650?'滑动指针，拨动钟面时间':passage.age>6?'沿表盘顺时针拨动金色长针，松手停住，逆拨回看 · Tab 可选择指针':'');
      }
      const m=post();if(m&&passage){
        text('story',postActs[passage.act]);const markBtn=el('mark');if(markBtn)markBtn.hidden=!passage.finished;text('mark','查看页脚的金色回信 ↗');
        const pk=el('post-key');if(pk)pk.disabled=!m.canPick;
        const skipBtn=el('skip');if(skipBtn)skipBtn.hidden=passage.age>4||reduced.matches;
        text('hint',passage.finished?'金色回信，已收入见闻录。':passage.age>9&&m.canPick?(width<650?'把金色信件送到红色邮筒':'把金色信件送到红色邮筒 · 可用 Tab 选择信件后按回车'):'');
      }
      const c=active();if(c&&passage){
        const markBtn=el('mark');if(markBtn)markBtn.hidden=!passage.finished;text('mark','查看页脚的灯芯 ↗');
        const msg=passage.act===3&&!passage.answered?'光穿过漫长的黑暗。':acts[passage.act];if(msg!==lastStory){text('story',msg);lastStory=msg;}
        const skipBtn=el('skip');if(skipBtn)skipBtn.hidden=passage.finished||reduced.matches||(passage.age>=7.3&&c.charge<1);
        text('hint',passage.finished?'一缕灯芯，已留在见闻录的页脚。':c.charge>0&&c.charge<1?'灯芯渐暖  '+Math.round(c.charge*100)+'%':c.charge===0&&width<650?'沿摇柄画圈，或轻点下方按钮':passage.age>10&&c.charge===0?'沿黄铜摇柄画圈 · 也可按住 R':'');
      }

      const cover=p.cover;
      const backCover=p.backCover??0;
      const closedFactor=Math.max(cover,backCover);
      const swing=reduced.matches?0:Math.sin(Math.PI*turn);
      const aspect=width/height;
      const frameW=T.MathUtils.lerp(13.65,8.45,closedFactor)+swing*.6;
      let pose=lockPanorama?PANORAMA_POSE:passage?.pose;
      if(!pose&&departingView){
        const remaining=1-ease(0,.26,Math.abs(cursor-departingView.cursor));
        pose=departingView.pose.map((value,i)=>(i===3?1:0)+(value-(i===3?1:0))*remaining);
      }
      const closeShot=!lockPanorama&&!!pose&&pose[3]>1.17;
      root.classList.toggle('close-shot',closeShot);
      const brand=el('brand');if(brand)text('brand',closeShot&&stable&&stable<=5?folios[stable-1][0]:'不可见之境见闻录');
      const relight=passage?ease(.1,1.7,passage.beat):0;
      skyLight.intensity=1.65-.35*(passage?1:0)-.19*relight;
      sun.intensity=2.05-.30*(passage?1:0)+.14*relight;
      rim.intensity=1.1+.34*relight;
      const portraitLens=width<650?1+.10*Math.max(0,1-Math.abs(cursor-1)):1;
      const frameH=Math.max(frameW/aspect,(aspect<1?9.0:7.85)+swing*.65)/(pose?.[3]??1)/portraitLens;
      cam.left=-frameH*aspect/2;cam.right=-cam.left;cam.top=frameH/2;cam.bottom=-cam.top;cam.updateProjectionMatrix();
      const target=new T.Vector3(cover*2.48-backCover*2.48-(1-closedFactor)*.35,1.48-closedFactor*.98+swing*.66,0);
      if(pose)target.add(new T.Vector3(pose[0],pose[1],pose[2]));
      const az=orbitX+.12*cover-.12*backCover+(pose?.[4]??0),alt=orbitY+.30*closedFactor+(pose?.[5]??0);
      cam.position.copy(target).add(new T.Vector3(Math.sin(az)*Math.cos(alt),Math.sin(alt),Math.cos(az)*Math.cos(alt)).multiplyScalar(16));
      cam.lookAt(target);

      windowLamp.visible=!chapters.get(0)?.root.visible;
      const office=chapters.get(1);
      windowLamp.intensity=office?.root.visible&&office.windowGlow.visible?office.lit*.95:0;
      if(windowLamp.intensity)office.n.ReplyWindow.getWorldPosition(windowLamp.position).z+=.24;
      if(room&&passage){
        skyLight.color.set(0xd4e6ef).lerp(new T.Color(0xffe7c7),room.warm);
        windowLamp.intensity=room.warm*2;room.n.CrownLantern.getWorldPosition(windowLamp.position).z+=.45;
      }else if(gallery){
        skyLight.color.setHex(0xe5dfef);
        windowLamp.color.setHex(gallery.current===1?0xddbcff:gallery.current===2?0xa5e3de:0xffd5a0);
        windowLamp.position.set(2.42,2.38,.38);windowLamp.intensity=.18+gallery.path*.83;
      }else if(stars){
        skyLight.color.setHex(stars.finished?0xf9dfca:0xd4d9f4);windowLamp.color.setHex(0xffd394);
        windowLamp.position.set(-3.23,1.73,.62);windowLamp.intensity=.82;
      }else skyLight.color.set(0xfff1cf);
      if(!gallery&&!stars)windowLamp.color.setHex(0xffc67c);

      r.render(scene,cam);
      finish?.();
      if(!sleeping&&!disposed)rafId=requestAnimationFrame(frame);
    }

    triggerSleep=()=>{
      if(rafId){cancelAnimationFrame(rafId);rafId=0;}
      cancelAllDrags();
      sound.exit();
    };
    triggerWake=(resetOrbit=false)=>{
      if(resetOrbit){passage?.panorama?.();orbitX=.13;orbitY=.54;}
      if(!sleeping&&!disposed&&!rafId){
        resize();
        last=performance.now();
        rafId=requestAnimationFrame(frame);
      }
    };
    triggerDispose=()=>{
      if(rafId){cancelAnimationFrame(rafId);rafId=0;}
      cancelAllDrags();
      cleanupEvents?.();
      resizeObserver?.disconnect();
      sound.exit();
      releaseExcept(0);
      for(const map of new Set(archivePrints.values())){map.dispose();map.image?.close?.();}
      archivePrints.clear();
      if(cast){disposeObject(cast.traveler);disposeObject(cast.ray);}
      if(alternateCast){disposeObject(alternateCast.traveler);disposeObject(alternateCast.ray);}
      disposeObject(binding);
      disposeObject(leaf);
      disposeObject(shade);
      disposeObject(ground);
      r.dispose();
      if(ownedMarkup)root.remove();
    };

    ui();text('loading','');readyAt=performance.now();ready=true;
    if(!sleeping)rafId=requestAnimationFrame(frame);
    for(const file of ['lighthouse','traveler','starlight-ray','post-office','clockmaker','unnamed-stars']){
      const l=document.createElement('link');l.rel='prefetch';l.as='fetch';l.href=getAssetBase()+'models/'+file+'.glb';document.head.append(l);
    }
    emitState();
    readyResolve(controller);
    if(!sleeping&&queuedTarget!==stable)void drainQueue();
  }

  start().catch(err=>{
    text('loading','无法建立三维阅读环境，请检查浏览器的 WebGL 支持后刷新。');
    onError?.(err);
    readyReject(err);
  });

  return controller;
}
