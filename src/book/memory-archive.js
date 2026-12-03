import { registerSeat, registerCloseup } from './register.js';
import * as T from 'three';
import {loadModel,dispose} from './assets.js';
import {ease,clamp,foldAngle} from './paper.js';
import {halo} from './chapters.js';
import {MemoryLights,memoryCrystal,memoryTints,glassSkin} from './archive-lights.js';

export const memories=[
 ['曾经的午后','有些日子看起来再平凡不过，却在后来成为最想念的时光。'],
 ['独自亮着的窗','那些无人知晓的夜晚，也曾认真地照亮一个人的世界。'],
 ['第一次远航','那时还不知道会去往哪里，只知道自己终于出发了。']
];
export const archiveActs=[
 '在不可见之境，有一座收藏着过去的馆藏室。',
 '那些被渐渐遗忘的瞬间，都在这里拥有自己的形状。',
 '光从瓶口升起，一段记忆在书页上慢慢展开。',
 '原来过去并未消失，它只是安静地成为了我们的一部分。',
 '我们无法重新拥有过去，但可以带着它，继续走向远方。'
];
const V=(x,y,z)=>new T.Vector3(x,y,z),wide=[0,0,0,1,0,0],cabinet=[-2.33,.05,.23,1.59,-.12,-.12],theatre=[2.62,.04,-.01,1.98,-.12,-.14];
const approach=(v,target,step)=>v+Math.sign(target-v)*Math.min(Math.abs(v-target),step);
function lightRay(){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([-.82,1.65,-.25,-.72,1.65,-.25,.41,.06,.24,.00,.06,.24],3));
 g.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,1,0,0,0],2));g.setIndex([0,1,2,0,2,3]);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{strength:{value:0}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 v;uniform float strength;void main(){float a=sin(v.x*3.14159)*sin(v.y*3.14159);gl_FragColor=vec4(1.,.83,.49,strength*a*a);}'});
 return new T.Mesh(g,m);
}
export class MemoryArchive{
 static async create(prints){return new MemoryArchive(await loadModel('memory-archive',prints),prints);}
 constructor(root,prints){
   this.root=root;this.prints=prints;this.n={};root.traverse(o=>this.n[o.name]=o);const n=this.n;
   this.anchors=n.Chapter04.children.filter(o=>o.userData.foldSign!==undefined);
   this.jars=memories.map((_,i)=>n['MemoryJar'+i]);this.plugs=memories.map((_,i)=>n['MemoryStopper'+i]);this.seats=this.plugs.map(o=>o.position.y);
   this.worlds=memories.map((_,i)=>n['MemoryWorld'+i]);this.folios=this.worlds.map(o=>o.children.filter(f=>f.userData.unfold!==undefined));
   this.glows=this.jars.map((jar,i)=>{const g=halo();g.material.color.setHex(memoryTints[i]);g.position.set(0,.35,-.015);g.scale.setScalar(.86);jar.add(g);return g;});
   this.stageLight=halo();this.stageLight.scale.set(2.6,1.70,1);this.stageLight.position.set(0,.53,-.48);n.MemoryTheatre.add(this.stageLight);
   this.cabinetAnswer=halo();this.cabinetAnswer.material.color.setHex(0xd6bbef);this.cabinetAnswer.position.set(0,2.0,.10);
   this.cabinetAnswer.scale.set(2.14,1.35,1);n.ArchiveArcade.add(this.cabinetAnswer);
   this.sun=lightRay();this.worlds[0].add(this.sun);
   this.readLight=halo();this.readLight.scale.setScalar(.54);this.readLight.position.set(.48,.86,.07);n.RainDesk.add(this.readLight);
   this.particles=new MemoryLights(root);this.crystal=memoryCrystal();root.add(this.crystal);
   // Bottles are thin blown shells. Ink, miniature and cork retain their own depth.
   root.traverse(o=>{if(o.isMesh&&o.material?.transparent){o.material.depthWrite=false;o.material.side=T.FrontSide;o.renderOrder=2;}});
   for(const [i,jar] of this.jars.entries()){
     let glass;
     jar.traverse(o=>{if(o.isMesh&&['Honey glass','Lilac glass','Sea glass'].includes(o.material.name)){
       glass??=glassSkin(memoryTints[i]);const original=o.material;o.material=glass;original.dispose();o.renderOrder=3;
     }});
   }
   this.reset();
 }
 reset(){
   this.current=-1;this.desired=-1;this.focus=-1;this.held=-1;this.keyboard=-1;this.path=0;this.idle=0;this.age=0;this.galaxy=0;this.visited=new Set();
   this.stoppers=[0,0,0];this.packed=false;this.parking=null;this.chime=0;this.soundBeat=0;this.actorAge=0;this.actorLook=1;this.actorBeat=0;this.actorGuide=0;
   this.cabinetAnswer.material.opacity=0;this.stageLight.material.opacity=0;this.crystal.visible=false;this.apply();
 }
 grip(i,sound){this.focus=i;this.keyboard=-1;this.held=i;this.gripStart=this.stoppers[i];sound.memoryNoise(730,.18,.11,-.46);sound.note(226,.10,'triangle',.020,-.48);}
 pull(amount){if(this.held>=0)this.stoppers[this.held]=clamp(this.gripStart+amount);}
 release(cancel,sound){
   if(this.held<0)return;
   const i=this.held;this.held=-1;
   if(!cancel&&this.stoppers[i]>=.58)this.choose(i,sound);
 }
 choose(i,sound){
   if(i!==this.desired){
     sound.endMemory();sound.note([523.25,440,587.33][i],.74,'sine',.044,-.48);
     sound.note([783.99,659.25,880][i],.66,'sine',.02,-.25,.13);
   }
   this.desired=i;this.focus=i;this.keyboard=-1;
 }
 keyOpen(i){this.focus=i;this.held=-1;this.keyboard=i;}
 close(sound){this.keyboard=-1;this.held=-1;this.desired=-1;this.focus=-1;sound.endMemory();}
 ring(sound){this.chime=1.6;sound.note(1046.5,1.05,'sine',.034,-.73);sound.note(1568,.67,'sine',.018,-.68,.11);}
 secure(sound){
   this.close(sound);this.packed=true;this.crystal.visible=false;
   if(this.current<0&&this.stoppers.every(v=>v===0))return Promise.resolve();
   return new Promise(resolve=>this.parking=resolve);
 }
 tick(dt,v,sound,reduced){
   const speed=reduced?2.4:1;this.age+=dt;this.actorLook+=((this.focus<0?1:this.focus)-this.actorLook)*(1-Math.exp(-dt*4.8));
   if(this.keyboard>=0){const i=this.keyboard;this.stoppers[i]=approach(this.stoppers[i],1,dt*2.15*speed);if(this.stoppers[i]===1)this.choose(i,sound);}
   if(this.current<0&&this.desired>=0){this.current=this.desired;this.path=0;this.idle=0;this.soundBeat=0;}
   const expanding=this.current>=0&&this.current===this.desired;
   const old=this.path;this.path=approach(this.path,expanding?1:0,dt*(this.packed?2.0:expanding?.31:.57)*speed);
   for(let i=0;i<3;i++)if(i!==this.held&&i!==this.keyboard){
     const target=i===this.desired?1:i===this.current?ease(0,.49,this.path):0;
     this.stoppers[i]=approach(this.stoppers[i],target,dt*(this.packed?3.8:2.3)*speed);
   }
   if(expanding&&this.path===1){
     this.idle+=dt;
     if(old<1&&v)this.reveal(v,sound);
     if(v)this.ambience(dt,sound);
   }
   if(!expanding&&this.path===0){this.current=-1;this.idle=0;}
   this.galaxy=Math.max(0,this.galaxy-dt);this.chime=Math.max(0,this.chime-dt);
   this.n.ChimeClapper.rotation.z=.16*this.chime*Math.sin(this.chime*14);
   this.apply();this.particles.update(this,this.age,reduced);
   const echo=v?.claimed?ease(.10,1.27,v.beat)*(1-.65*ease(2.65,4.7,v.beat)):0;
   this.cabinetAnswer.material.opacity=echo*.61;
   if(this.parking&&this.current<0&&this.stoppers.every(x=>x===0)){this.parking();this.parking=null;}
 }
 reveal(v,sound){
   const before=this.visited.size;this.visited.add(this.current);v.claim(sound);
   if(this.visited.size===3&&before<3){this.galaxy=3.5;sound.note(880,1.15,'sine',.036,0);sound.note(1174.66,.85,'sine',.025,.40,.26);}
 }
 ambience(dt,sound){
   this.soundBeat-=dt;if(this.soundBeat>0)return;
   const i=this.current;this.soundBeat=[1.36,.58,1.84][i];const pan=.24+.21*Math.sin(this.idle);
   if(i===0){sound.memoryNote(990+50*Math.sin(this.idle),.19,.018,pan);sound.memoryNote(1244,.14,.010,pan+.12,.19);}
   if(i===1){sound.memoryNoise(1650+210*Math.sin(this.idle*2),.31,.095,pan);}
   if(i===2){sound.memoryNoise(394,.95,.20,pan);sound.memoryNote(293.66,1.18,.018,.47);}
 }
 apply(){
   const n=this.n,which=this.current,u=ease(.36,.98,this.path);
   for(let i=0;i<3;i++){
     this.plugs[i].position.y=this.seats[i]+.39*this.stoppers[i];this.plugs[i].rotation.z=-.19*this.stoppers[i];
     this.glows[i].material.opacity=.045+.21*this.stoppers[i]+.10*Number(this.visited.has(i))+.27*Math.sin(Math.PI*this.galaxy/3.5);
     const visible=which===i&&u>.0002,world=this.worlds[i];world.visible=visible;
     world.position.y=.17+.116*ease(0,.33,u);
     for(const leaf of this.folios[i]){
       const {from,to,unfold}=leaf.userData;leaf.rotation.x=(1-ease(from,to,u))*Math.PI*.5*unfold;
     }
   }
   n.StageSeal.position.y=.25-.13*ease(.29,.56,this.path);
   n.RainDesktop.rotation.x=-n.RainDesk.rotation.x;
   // In the exported desk frame the page extends along +X. A positive
   // turn about the spine (+Z) lifts its free edge above the bound pages.
   n.TurningLeaf.rotation.z=(.07+.85*(.5-.5*Math.cos(this.idle*1.27)))*u;
   for(let j=0;j<2;j++){
     n['WaveLeaf'+j].position.y=.014*Math.sin(this.idle*1.65+j*.92)*u;
     n['WaveLeaf'+j].rotation.x+=.037*Math.sin(this.idle*1.65+j*.92)*u;
   }
   n.FirstBoat.position.x=(-.51+.97*(1-Math.exp(-this.idle*.20)))*u;
   n.FirstBoat.position.y=.29+.054*Math.sin(this.idle*2.15)*u;n.FirstBoat.rotation.z=.072*Math.sin(this.idle*1.72)*u;
   this.sun.material.uniforms.strength.value=.18*u;this.readLight.material.opacity=.64*u;
   this.stageLight.material.color.setHex(memoryTints[Math.max(which,0)]);this.stageLight.material.opacity=.075+.30*u;
 }
 pose(lift){
   this.lift=lift;
   for(const a of this.anchors){const {start,end,foldSign}=a.userData;a.rotation.x=foldAngle(lift,start,end,foldSign);}
   this.n.VialLedge.rotation.x=-this.n.VialCabinet.rotation.x*ease(.40,.91,lift);
   this.cabinetAnswer.visible=lift>.86;this.stageLight.visible=lift>.85;this.glows.forEach(g=>g.visible=lift>.88);if(lift<.93)this.crystal.visible=false;
 }
 award(pair,v){
   const b=v.beat,fly=ease(.62,5.7,b);
   this.crystal.visible=v.claimed&&fly>0&&fly<1&&!v.alreadyInBook;
   if(!this.crystal.visible)return;
   const seat=V(2.56,1.74,.03),hand=pair.traveler.position.clone().add(V(.22,.65,.11));
   seat.lerp(hand,ease(.18,.64,fly));seat.y+=.56*Math.sin(ease(.18,.64,fly)*Math.PI);
   seat.lerp(registerSeat(3,.48),ease(.72,1,fly));seat.y+=.30*Math.sin(ease(.72,1,fly)*Math.PI);
   this.crystal.position.copy(seat);this.crystal.scale.setScalar(.12+.94*ease(0,.18,fly));this.crystal.rotation.set(-.23,fly*5,.22);
 }
 dispose(){dispose(this.root,this.prints.values());}
}
export class ArchivePassage{
 constructor(session,reduced){
   this.session=session;this.reduced=reduced;this.alreadyInBook=session.keepsakes.has('memory-crystal');
   this.age=0;this.beat=0;this.act=0;this.finished=false;this.claimed=false;this.manual=false;this.pose=[...wide];this.browsing=false;
 }
 claim(sound){
   if(this.claimed)return;this.claimed=true;this.session.earn('memory-archive','memory-crystal');
   for(const [i,f] of [392,493.88,659.25].entries())sound.note(f,1.6,'sine',.033,-.2+.22*i,.32*i);
 }
 takeover(){this.manual=true;}
 panorama(){this.manual=true;this.pose=[...wide];}
 browse(){this.manual=false;this.browsing=true;}
 inspectMark(){this.manual=true;if(!this.reduced)this.pose=registerCloseup(2.42,.15);}
 skip(){this.age=Math.max(5,this.age);}
 tick(dt,c,sound){
   this.age+=dt;if(this.claimed)this.beat+=dt*(this.reduced?2.4:1);
   if(this.claimed&&this.beat>=5.7&&!this.finished){this.finished=true;if(!this.alreadyInBook)sound.collect();}
   this.act=this.claimed?(this.beat>=3.75?4:3):(c.held>=0||c.current>=0||c.desired>=0)?2:this.age>2.35?1:0;
   if(this.manual||c.held>=0||this.reduced)return;
   let shot=wide;
   if(this.browsing||c.current<0&&this.age>.86)shot=cabinet;
   if(!this.browsing&&c.current>=0){
     shot=c.path<.42?wide:theatre;
     if(this.claimed&&!this.finished&&this.beat>2.15)shot=wide;
   }
   if(!this.browsing&&c.focus>=0&&c.current<0){shot=[-2.23+(c.focus-1)*.54,-.03,.35,1.84,-.09,-.12];}
   for(let i=0;i<6;i++)this.pose[i]+=(shot[i]-this.pose[i])*(1-Math.exp(-dt*1.62));
 }
 copy(c){
   if(c.current>=0&&c.path>.62&&(!this.claimed||this.beat<1.28||this.finished&&c.idle<4.1))return memories[c.current][1];
   return archiveActs[this.act];
 }
}
export function archiveActors(pair,c,lift,time,v){
 if(v){c.actorAge=v.age;c.actorBeat=v.beat;c.actorGuide=c.current>=0?c.path:0;}
 const enter=ease(.65,1,lift),walk=ease(.30,3.72,c.actorAge),gait=Math.sin(walk*6*Math.PI)*Math.sin(walk*Math.PI),b=c.actorBeat,t=v?.reduced?0:time;
 const {traveler,ray,joints}=pair,look=c.actorLook,reach=ease(.02,.8,Math.max(...c.stoppers)),receive=ease(2.12,3.27,b)*(1-ease(4.2,5.4,b));
 traveler.visible=ray.visible=true;traveler.position.set(-3.64+walk*1.35,.514,1.45-.21*walk);traveler.rotation.set((1-enter)*Math.PI/2,0,0);
 joints.Walker.rotation.set(-.12*reach,.12+.28*(look-1)+.54*c.actorGuide,0);joints.LegL.rotation.z=gait*.39;joints.LegR.rotation.z=-gait*.39;
 joints.ArmL.rotation.z=-.20-gait*.31-.65*reach-.71*receive;joints.ArmR.rotation.z=.23+gait*.29+.63*c.actorGuide+1.11*receive;
 const q=V(-2.02,1.81,.70),g=ease(.34,3.22,c.actorAge);
 q.lerp(V(-3.22+look*1.04,2.47+.10*reach,-.19),g);
 const u=ease(.01,.93,c.actorGuide);q.lerp(V(2.55+1.06*Math.cos(t*.54),2.75+.14*Math.sin(t*.54),.16+.31*Math.sin(t*.54)),u);q.y+=.48*Math.sin(Math.PI*u);
 if(b>0)q.lerp(V(-1.90,1.66,.92),ease(1.76,3.54,b)*(1-ease(5.7,7.8,b)));
 const folded=q.x>0?2.05:-2.0;ray.position.set(T.MathUtils.lerp(folded,q.x,enter),.50+(q.y-.50+.047*Math.sin(t))*enter,q.z);
 ray.rotation.set(.19*enter,(.55-.78*u)*enter,-.17*enter);joints.WingL.rotation.z=.25*Math.sin(t*2.4)*enter;joints.WingR.rotation.z=-joints.WingL.rotation.z;joints.Tail.rotation.y=.12*Math.sin(t*2.2)*enter;
}
