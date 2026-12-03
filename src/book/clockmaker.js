import { registerSeat, registerCloseup } from './register.js';
import * as T from 'three';
import {loadModel,dispose} from './assets.js';
import {clamp,ease,foldAngle} from './paper.js';
import {halo} from './chapters.js';

const TAU=2*Math.PI, travel=TAU*.90;
const wide=[0,0,0,1,0,0], shelves=[-2.23,.16,-.30,1.68,-.12,-.15];
const movement=[2.48,.27,-.14,1.86,-.14,-.19], echo=[1.36,.26,-.25,1.49,-.17,-.16];
const V=(x,y,z)=>new T.Vector3(x,y,z);
export const clockActs=[
 '在海的深处，有一家不再计算时间的钟表铺。',
 '这里收藏着那些被人们认为毫无意义的时光。',
 '但时间从未真正消失，它只是留下了不同的痕迹。',
 '那些等待、失败与重新开始的日子，也在悄悄塑造着今天。',
 '没有哪一段时间真正被浪费。它们只是以不同的方式，留在了我们身上。'
];

export function timeGear(){
 const die=new T.Shape();
 for(let i=0;i<12;i++)for(const [j,r] of [[-.47,.147],[-.26,.177],[.26,.177],[.47,.147]]){
   const a=(i+j)*TAU/12,x=r*Math.cos(a),y=r*Math.sin(a);
   if(i===0&&j===-.47)die.moveTo(x,y);else die.lineTo(x,y);
 }
 die.closePath();
 for(const [x,y,r] of [[0,0,.024],...[0,1,2,3,4].map(i=>[.087*Math.cos(i*TAU/5),.087*Math.sin(i*TAU/5),.038])]){
   const hole=new T.Path();hole.absarc(x,y,r,0,TAU,true);die.holes.push(hole);
 }
 return new T.Mesh(new T.ExtrudeGeometry(die,{depth:.017,bevelEnabled:false,curveSegments:8}),
   new T.MeshStandardMaterial({color:0xf6c66f,emissive:0xd48635,emissiveIntensity:.28,metalness:.28,roughness:.49}));
}

export class Clockmaker{
 static async create(prints){return new Clockmaker(await loadModel('clockmaker',prints),prints);}
 constructor(root,prints){
   this.root=root;this.prints=prints;this.n={};this.lamps=[];
   root.traverse(o=>{
     this.n[o.name]=o;
     for(const m of [o.material].flat())if(m?.name.startsWith('Echo lamp '))this.lamps[Number(m.name.slice(-1))]=m;
   });
   const n=this.n;this.anchors=n.Chapter03.children.filter(o=>o.userData.foldSign!==undefined);
   this.train=[n.GreatWheel,n.Intermediate,n.EscapeWheel,n.SecondsWheel];
   this.lights=[halo(),halo(),halo()];const parents=[n.WatchBench,n.LyreFrame,n.CrownLantern];
   const seats=[[.71,1.25,.09],[-.83,2.14,.05],[0,0,.06]];
   this.lights.forEach((light,i)=>{parents[i].add(light);light.position.set(...seats[i]);light.scale.setScalar([.94,1.28,1.83][i]);});
   this.token=timeGear();this.root.add(this.token);
   this.reset();
 }
 reset(){
   this.progress=0;this.running=0;this.automatic=false;this.touched=false;this.won=false;this.pocket=false;this.lid=0;this.gong=0;this.warm=0;this.token.visible=false;this.actorAge=0;this.actorBeat=0;
   for(const light of this.lights)light.material.opacity=0;
   for(const lamp of this.lamps){lamp.emissiveIntensity=0;lamp.color.setRGB(.17,.29,.31);}
   this.apply(0,0);this.n.PocketLid.rotation.y=0;this.n.GongDisc.rotation.z=0;
 }
 scrub(value,passage,sound){
   const old=this.progress,next=clamp(value);
   this.automatic=false;this.touched=true;this.progress=next;
   if(Math.floor(old*36)!==Math.floor(next*36))sound.tick();
   if(next>=1&&!this.won){
     this.won=true;this.automatic=true;passage.claim(sound);
   }
   if(next===1&&next>old)this.automatic=true;
   this.apply(next,this.running);
 }
 angleAt(ray){
   const hand=this.n.DialBridge;
   const normal=V(0,0,1).transformDirection(hand.matrixWorld),center=hand.getWorldPosition(new T.Vector3());
   const plane=new T.Plane().setFromNormalAndCoplanarPoint(normal,center);
   const hit=ray.intersectPlane(plane,new T.Vector3());if(!hit)return null;
   hand.worldToLocal(hit);return Math.hypot(hit.x,hit.y)<.07?null:Math.atan2(hit.x,hit.y);
 }
 turn(delta,passage,sound){this.scrub(this.progress+delta/travel,passage,sound);}
 act(name,sound){
   if(name==='PocketWatch'){this.pocket=!this.pocket;sound.note(this.pocket?936:612,.16,'triangle',.031,-.68);}
   if(name==='DeskGong'){this.gong=1.8;sound.note(293.66,1.35,'sine',.092,.72);sound.note(767,.80,'sine',.042,.74);}
 }
 apply(p,seconds){
   const n=this.n,hand=2.62-travel*p-seconds*.32;
   n.TimeHand.rotation.z=hand;n.HourHand.rotation.z=-.66+(hand-2.62)/12;
   const driver=hand-2.62;
   this.train.forEach((wheel,i)=>{wheel.rotation.z=driver*(i%2?-1:1)*this.train[0].userData.teeth/wheel.userData.teeth;});
   for(let i=0;i<3;i++){
     const active=Math.max(0,p-(.10+i*.13));n['LittleHour'+i].rotation.z=-.72+i*.63-active*(2.3+i*1.21)*TAU/12-seconds*(.54+i*.23)/12;
     n['Witness'+i].rotation.z=.85-i*1.25-active*(2.3+i*1.21)*TAU-seconds*(.54+i*.23);
   }
   n.LunarOrbit.rotation.z=-.37+driver*1.25;
   n.AnchorPallet.rotation.z=.22*Math.sin(p*TAU*7+seconds*7.6);
   this.pendulumAngle=.32*ease(.08,.52,p)*Math.sin(p*TAU*3.5+seconds*3.8);
   n.RegulatorPendulum.rotation.z=this.pendulumAngle;
   const fill=.94-.84*p,remaining=Math.cbrt(fill);
   n.UpperSand.scale.set(remaining,remaining,remaining);
   const lower=Math.cbrt(1.02-fill);n.LowerSand.scale.set(lower,lower,lower);
   n.SandThread.scale.y=.01+.97*ease(.04,.27,p)*(1-ease(.93,1,p));
   n.PocketBalance.rotation.z=.22+Math.sin(p*TAU*9+seconds*4+(this.pocket?this.lid*3:0))*.93;
 }
 pose(lift){
   this.lift=lift;for(const a of this.anchors){const {start,end,foldSign}=a.userData;a.rotation.x=foldAngle(lift,start,end,foldSign);}
   // The dial seats against its bridge and the fork parks before the frame falls.
   const open=ease(.67,.96,lift);
   this.n.DialBridge.position.z=.060+.122*open;
   this.n.RegulatorPendulum.rotation.z=this.pendulumAngle*open;
   // A parallel linkage keeps the shallow bench top flush as its apron folds.
   this.n.ViseBoard.rotation.x=-this.n.WatchBench.rotation.x;
   this.n.PocketLid.rotation.y=-this.lid*1.86*ease(.48,.87,lift);
   for(const light of this.lights)light.visible=lift>.89;
   if(lift<.94)this.token.visible=false;
 }
 tick(dt,passage,sound){
   this.lid+=(Number(this.pocket)-this.lid)*(1-Math.exp(-dt*8));this.n.PocketLid.rotation.y=-this.lid*1.86;
   this.gong=Math.max(0,this.gong-dt);this.n.GongDisc.rotation.z=this.gong*.13*Math.sin((1.8-this.gong)*19);
   const previous=this.running;if(this.automatic)this.running+=dt;
   if(this.automatic&&Math.floor(previous*2)!==Math.floor(this.running*2))sound.note(210+(Math.floor(this.running*2)%2)*110,.06,'triangle',.023,.43);
   this.apply(this.progress,this.running);
   this.warm=0;for(let i=0;i<3;i++){
     const pilot=ease(.13+i*.16,.63+i*.13,this.progress)*.27;
     const bloom=this.won?ease((2-i)*.46,(2-i)*.46+1.2,passage.beat):0;
     const level=pilot+bloom*.72*ease(.15,.91,this.progress);this.warm+=level/3;
     this.lamps[i].color.setRGB(.17+level*.82,.29+level*.32,.31-level*.13);
     this.lamps[i].emissive.set(0xffad57);this.lamps[i].emissiveIntensity=level*1.84;
     this.lights[i].material.opacity=level*.85;
   }
 }
 award(cast,passage){
   const b=passage?.beat??0,flight=ease(2.8,6.65,b);
   this.token.visible=this.won&&flight>0&&flight<1&&!passage.alreadyInBook;
   if(!this.token.visible)return;
   const hand=cast.traveler.position.clone().add(V(.22,.63,.12));
   const start=this.n.TimeHand.getWorldPosition(new T.Vector3()).add(V(0,0,.15));
   const p=start.lerp(hand,ease(0,.59,flight));p.y+=Math.sin(Math.PI*ease(0,.59,flight))*.41;
   p.lerp(registerSeat(2,.49),ease(.69,1,flight));p.y+=.24*Math.sin(Math.PI*ease(.69,1,flight));
   this.token.position.copy(p);this.token.rotation.set(-ease(.7,1,flight)*Math.PI/2,0,flight*TAU*1.4);
 }
 dispose(){dispose(this.root,this.prints.values());}
}

export class ClockPassage{
 constructor(session,reduced){
   this.session=session;this.reduced=reduced;this.pose=[...wide];this.age=0;this.beat=0;this.act=0;this.manual=false;this.held=false;this.finished=false;this.claimed=false;this.alreadyInBook=session.keepsakes.has('time-gear');
 }
 claim(sound){
   this.session.earn('clockmaker','time-gear');this.claimed=true;this.act=3;
   for(const [i,hz] of [196,293.66,392,493.88,587.33].entries()){
     const delay=i*(this.reduced?.17:.46);sound.note(hz,1.35,'sine',.078,-.65+i*.33,delay);sound.note(hz*2.51,.59,'sine',.021,-.65+i*.33,delay);
   }
 }
 takeover(){this.manual=true;}
 panorama(){this.takeover();this.pose=[...wide];}
 inspectMark(){this.takeover();if(!this.reduced)this.pose=registerCloseup(2.45,0);}
 skip(){this.age=Math.max(this.age,6);}
 tick(dt,c,sound){
   this.age+=dt;if(this.claimed)this.beat+=dt*(this.reduced?2.8:1);
   if(this.claimed&&this.beat>=6.65&&!this.finished){this.finished=true;if(!this.alreadyInBook)sound.collect();}
   this.act=this.claimed?(this.beat<4.05?3:4):c.touched?2:this.age>2.55?1:0;
   if(this.manual||this.held||this.reduced)return;
   const target=this.claimed?(this.beat<2.9?echo:wide):this.age<.75?wide:this.age<4.2&&!c.touched?shelves:movement;
   for(let i=0;i<target.length;i++)this.pose[i]+=(target[i]-this.pose[i])*(1-Math.exp(-dt*1.6));
 }
}

export function clockActors(pair,c,lift,time,reduced,passage){
 if(passage){c.actorAge=passage.age;c.actorBeat=passage.beat;}
 const {traveler,ray,joints}=pair,b=c.actorBeat,age=c.actorAge,enter=ease(.67,1,lift);
 // When folding, the puppets settle on the workshop and regulator leaves before flexing.
 const walk=ease(.35,3.85,age),look=ease(1.0,3.5,age),gait=Math.sin(walk*TAU*3)*Math.sin(walk*Math.PI);
 traveler.visible=ray.visible=true;const approach=ease(.4,2.75,b);
 traveler.position.set(-3.40+1.31*walk+.44*approach,.539,1.48-.21*walk+.08*approach);
 traveler.rotation.set((1-enter)*Math.PI/2,0,0);
 const step=gait+.60*Math.sin(approach*TAU)*Math.sin(approach*Math.PI);
 joints.LegL.rotation.z=step*.41;joints.LegR.rotation.z=-step*.41;
 joints.Walker.rotation.set(-.17*look*(1-ease(0,1,b)),.15+.76*look,0);
 const receive=ease(3.15,4.45,b)*(1-ease(5.64,6.62,b));
 joints.ArmL.rotation.z=-.21-gait*.28-.53*look-.69*receive;
 joints.ArmR.rotation.z=.13+gait*.29+.49*ease(.04,.55,c.progress)+.92*Math.sin(approach*Math.PI)+1.36*receive;
 const guide=ease(2.35,5.5,age),home=ease(2.8,5.05,b),t=reduced?0:time;
 const p=V(-2.56,1.72,.72).lerp(V(1.63,2.18,.32),guide);p.y+=.37*Math.sin(Math.PI*guide);
 p.lerp(V(-1.62,1.57,.94),home);
 ray.position.set(T.MathUtils.lerp(p.x>=0?1.63:-1.62,p.x,enter),.50+(p.y-.50+.065*Math.sin(t*1.6))*enter,p.z);
 ray.rotation.set(.20*enter,(.64-.98*home)*enter,-.21*enter);
 joints.WingL.rotation.z=-.25*Math.sin(t*2.6)*enter;joints.WingR.rotation.z=-joints.WingL.rotation.z;joints.Tail.rotation.y=.12*Math.sin(t*2.2)*enter;
}
