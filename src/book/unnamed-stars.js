import { registerSeat, registerCloseup } from './register.js';
import * as T from 'three';
import {loadModel,dispose} from './assets.js';
import {clamp,ease,foldAngle} from './paper.js';
import {halo} from './chapters.js';
import {StarAtlas,relics,starMetal} from './star-atlas.js';

export const starActs=[
 '在不可见之境的尽头，有一座从不为星星命名的观星台。',
 '这里的每一颗星，都藏着一种尚未发生的可能。',
 '没有人知道，下一颗被发现的星星会属于谁。',
 '旅人忽然发现，那些一路珍藏的事物，正在天空中亮起。',
 '我们无法预知远方，但可以带着一路所得，继续走向尚未命名的星空。'
];
const V=(x,y,z)=>new T.Vector3(x,y,z),wide=[0,.18,0,1,0,-.03],survey=[-.43,.73,-.06,1.23,-.12,-.20],sky=[.12,1.10,-.15,1.32,-.06,-.22],ending=[.24,.42,0,.92,-.09,-.10];
const limit=T.MathUtils.clamp;
const notes=[261.63,329.63,392,493.88,587.33];
export class Observatory{
 static async create(){return new Observatory(await loadModel('unnamed-stars'));}
 constructor(root){
   this.root=root;this.n={};root.traverse(o=>this.n[o.name]=o);
   this.anchors=this.n.Chapter05.children.filter(o=>o.userData.foldSign!==undefined);
   const socket=node=>root.worldToLocal(node.getWorldPosition(new T.Vector3()));
   this.atlas=new StarAtlas(root,relics.map((_,i)=>socket(this.n['StarSocket'+i])));
   this.pivot=socket(this.n.TelescopeAltitude);
   const target=socket(this.n.SurveyBeacon),bearing=target.clone().sub(this.pivot);
   this.range=bearing.length();this.goalAz=Math.atan2(-bearing.z,bearing.x);this.goalAlt=Math.atan2(bearing.y,Math.hypot(bearing.x,bearing.z));
   this.beacon=new T.Group();this.beacon.position.copy(target);root.add(this.beacon);
   this.gem=starMetal(0xffdf8f,.136);this.beacon.add(this.gem);
   this.aura=halo();this.aura.scale.setScalar(.91);this.beacon.add(this.aura);
   this.lensGlow=halo();this.lensGlow.position.set(.814,0,0);this.lensGlow.scale.setScalar(.50);this.n.TelescopeAltitude.add(this.lensGlow);
   this.sight=new T.Group();root.add(this.sight);
   const brass=new T.MeshBasicMaterial({color:0xacbfc1,transparent:true,opacity:.71});
   this.sight.add(new T.Mesh(new T.TorusGeometry(.15,.009,5,45),brass));
   for(let i=0;i<4;i++){const a=i*Math.PI/2,m=new T.Mesh(new T.BoxGeometry(.076,.012,.01),brass);m.position.set(.185*Math.cos(a),.185*Math.sin(a),0);m.rotation.z=a;this.sight.add(m);}
   this.flight=starMetal(0xffdfa1,.14);root.add(this.flight);
   this.reset();
 }
 reset(){
   this.held=false;this.lensGlow.visible=false;this.age=0;this.az=-.43;this.alt=.13;this.adjusted=false;this.discovered=false;this.finished=false;this.rise=0;this.finale=0;this.stroke=0;this.route=[];this.available=[];this.returning=0;this.parking=null;this.lastSound=-2;this.atlas.hover=-1;this.atlas.pointer=null;this.beacon.visible=this.sight.visible=this.flight.visible=this.atlas.root.visible=false;
 }
 get proximity(){return 1-ease(.035,.53,Math.hypot((this.az-this.goalAz)*.84,this.alt-this.goalAlt));}
 get aligned(){return this.adjusted&&this.proximity>=.86;}
 get ready(){return this.discovered&&this.rise>=2.65&&!this.parking&&!this.returning;}
 get full(){return this.available.length===5;}
 aim(dx,dy,sound){
   if(this.discovered||(!dx&&!dy))return;
   this.adjusted=true;this.az=limit(this.az+dx,-.81,.94);this.alt=limit(this.alt+dy,.035,.86);
   if(this.age-this.lastSound>.16){sound.note(164+this.proximity*110,.10,'triangle',.019,-.42);sound.note(246+this.proximity*82,.21,'sine',.010,.36,.035);this.lastSound=this.age;}
 }
 direction(){
   if(this.aligned)return '星光已合拢 · 点亮无名星';
   const horizontal=this.goalAz-this.az,vertical=this.goalAlt-this.alt;
   return (Math.abs(horizontal)>.12?(horizontal>0?'向右转':'向左转'):'')+(Math.abs(horizontal)>.12&&Math.abs(vertical)>.10?'，':'')+(Math.abs(vertical)>.10?(vertical>0?'抬高镜口':'压低镜口'):'')||'轻轻调整镜口';
 }
 discover(session,sound){
   if(this.discovered||!this.aligned)return false;
   this.discovered=true;this.preowned=session.keepsakes.has('unnamed-star');session.earn('unnamed-stars','unnamed-star');
   this.available=relics.map((r,i)=>session.keepsakes.has(r[0])?i:-1).filter(i=>i>=0);
   for(const [i,hz] of [392,587.33,783.99].entries())sound.note(hz,1.48,'sine',.039,.22,i*.22);
   return true;
 }
 join(i,sound){
   if(!this.ready||this.finished||!this.available.includes(i)||this.route.includes(i))return;
   this.route.push(i);this.stroke=0;const k=this.route.length;
   sound.note(notes[i],1.05,'sine',.054,(i-2)*.18);sound.note(notes[i]*1.5,.85,'sine',.023,.24,.12);
   if(k===this.available.length){
     this.finished=true;this.finale=0;
     for(const [j,hz] of [196,293.66,392,493.88,587.33,783.99].entries())sound.note(hz,2.25,'sine',.032,-.47+j*.18,.46+j*.28);
   }
 }
 undo(sound){
   if(!this.ready||!this.route.length)return;
   this.route.pop();this.finished=false;this.finale=0;this.stroke=1;sound.stopAll('chapter');if(sound.enabled&&sound.inside)sound.ambience();
   sound.note(329.63,.46,'sine',.035,.15);
 }
 secure(){
   this.held=false;this.atlas.dragFrom=-1;this.atlas.hover=-1;this.atlas.pointer=null;
   if(!this.discovered){this.beacon.visible=this.sight.visible=false;return Promise.resolve();}
   return new Promise(resolve=>{this.parking=resolve;});
 }
 park(dt){
   this.returning=clamp(this.returning+dt*1.7);this.atlas.sample(this);this.flight.visible=false;
   if(this.returning===1){this.parking();this.parking=null;}
 }
 pose(lift){
   this.lift=lift;for(const a of this.anchors){const {start,end,foldSign}=a.userData;a.rotation.x=foldAngle(lift,start,end,foldSign);}
   const open=ease(.78,1,lift),n=this.n;
   n.Louver0.rotation.y=-.98*open;n.Louver1.rotation.y=.98*open;
   n.ChartDeskTop.rotation.x=-n.MapLectern.rotation.x*open;
   n.TelescopeAzimuth.rotation.y=this.az*open;n.TelescopeAltitude.rotation.z=this.alt*open;
   // These paper tubes collapse along their seam as the cradle goes flat.
   n.TelescopeAltitude.scale.z=.12+.88*open;
   const spin=this.discovered?Math.sin(this.rise*.41)*.15:0;
   for(const [name,base,ratio,tilt] of [['SolsticeWheel',.50,.72,.24],['EquinoxWheel',-.89,.48,-.38],['EclipticBand',.41,-.58,1.17]]){
     const q=n[name];q.rotation.order='YXZ';q.rotation.y=(base+this.az*ratio+spin)*open;q.rotation.x=(tilt+this.alt*.37)*open;
   }
   if(lift<.97)this.beacon.visible=this.sight.visible=this.flight.visible=this.lensGlow.visible=false;
 }
 tick(dt,reduced){
   this.age+=dt;if(this.discovered)this.rise+=dt*(reduced?1.9:1);
   if(this.finished)this.finale+=dt*(reduced?1.3:1);this.stroke+=dt;
   this.beacon.visible=this.lift>.97&&!this.discovered;
   this.gem.scale.setScalar(.76+this.proximity*.63);this.aura.material.opacity=.23+this.proximity*.69;
   this.lensGlow.visible=this.beacon.visible&&this.adjusted;
   this.lensGlow.material.opacity=.67*this.proximity**2;
   this.gem.rotation.z=.08*Math.sin(this.age*1.2);
   this.sight.visible=this.beacon.visible&&(this.adjusted||this.age>2.8);
   this.sight.position.set(Math.cos(this.az)*Math.cos(this.alt),Math.sin(this.alt),-Math.sin(this.az)*Math.cos(this.alt)).multiplyScalar(this.range).add(this.pivot);
   this.sight.children[0].material.color.setHex(this.aligned?0xffde91:0xb1cdd4);
   this.flight.visible=this.discovered&&!this.preowned&&this.rise<1.42;
   if(this.flight.visible){
     const u=ease(0,.68,this.rise),v=ease(.68,1.42,this.rise);
     this.flight.position.copy(this.beacon.position).lerp(V(-1.98,1.35,1.16),u).lerp(registerSeat(4,.54),v);this.flight.position.y+=.45*Math.sin(Math.PI*v);this.flight.rotation.y=this.rise*2.6;
   }
   this.atlas.sample(this);
 }
 dispose(){dispose(this.root);}
}
export class StarPassage{
 constructor(c,session,reduced){
   c.reset();this.c=c;this.session=session;this.reduced=reduced;this.pose=[...wide];this.manual=false;this.alreadyInBook=session.keepsakes.has('unnamed-star');
 }
 get age(){return this.c.age;}get beat(){return this.c.rise;}get finished(){return this.c.finished;}
 get act(){const c=this.c;return c.finished?4:c.discovered?3:c.adjusted||c.age>5.7?2:c.age>2.4?1:0;}
 get epilogue(){return this.finished&&this.c.finale>=4.3;}
 get stanza(){return Math.min(2,Math.floor(Math.max(0,this.c.finale-4.3)/5.5));}
 copy(){
   if(!this.epilogue)return starActs[this.act];
   if(this.stanza===0)return '并非所有存在都能被看见。';
   if(this.stanza===2)return '而属于你的下一颗星，仍在等待一个名字。';
   const verses=['那些留给远方的灯火','那些终于寄出的心意','那些悄悄流逝的时光','那些不曾消失的记忆'];
   const lines=this.c.available.filter(i=>i<4).map(i=>verses[i]);
   if(!lines.length)return '今夜初次相遇的一点微光，也会在某个地方，成为星光。';
   return lines.join('，')+'，都在某个地方，成为了星光。';
 }
 takeover(){this.manual=true;}
 panorama(){this.manual=true;this.pose=[...wide];}
 inspectMark(){this.manual=true;if(!this.reduced)this.pose=registerCloseup(2.35,.25);}
 skip(){this.c.age=Math.max(this.c.age,6);}
 tick(dt,sound){
   const stanza=this.stanza;
   this.c.tick(dt,this.reduced);
   if(this.epilogue&&this.stanza>stanza)sound.note(this.stanza===2?783.99:523.25,1.8,'sine',.024,.12);
   if(this.manual||this.reduced||this.c.held)return;
   const dest=this.finished?ending:this.c.discovered?sky:this.age>.9?survey:wide;
   for(let i=0;i<6;i++)this.pose[i]+=(dest[i]-this.pose[i])*(1-Math.exp(-dt*(this.finished?.73:1.30)));
 }
}
export function starActors(pair,c,lift,time,passage){
 const enter=ease(.70,1,lift),walk=ease(.30,3.15,c.age),t=passage?.reduced?0:time,step=Math.sin(walk*Math.PI*6)*Math.sin(walk*Math.PI);
 const {traveler,ray,joints}=pair;
 traveler.visible=ray.visible=true;traveler.position.set(-3.33+walk*.88,.52,1.28-.12*walk);
 traveler.rotation.set((1-enter)*Math.PI*.5,0,0);
 const looking=ease(.75,3.5,c.age),receiving=c.discovered?1-ease(.66,1.42,c.rise):0;
 joints.Walker.rotation.set(-looking*(c.discovered?.21:.08),.41+.24*looking,.02);
 joints.ArmL.rotation.z=-.18-.52*looking-.38*receiving-.22*step;joints.ArmR.rotation.z=.22+.69*looking+.41*receiving+.21*step;
 joints.LegL.rotation.z=step*.37;joints.LegR.rotation.z=-step*.37;
 const q=V(-1.34,2.63,.85);
 if(!c.discovered)q.lerp(V(c.beacon.position.x+.46,c.beacon.position.y+.25,.03),ease(1.8,6.5,c.age)*(.47+.53*c.proximity));
 else if(c.finished){
   const route=c.route,seats=c.atlas.seats;const steps=[...route,route[0]],f=(c.finale*.24)%route.length;
   q.copy(seats[steps[Math.floor(f)]]).lerp(seats[steps[Math.floor(f)+1]],f%1);q.y+=.39;q.z+=.40;
   if(route.length===1){q.x+=.62*Math.sin(c.finale*.70);q.y+=.14*Math.cos(c.finale*.70);}
   q.lerp(V(.05,3.05,.88),1-ease(0,1.35,c.finale));
 }else q.lerp(V(.05,3.05,.88),ease(.7,2.4,c.rise));
 ray.position.set(T.MathUtils.lerp(q.x<0?-1.93:2.24,q.x,enter),.504+(q.y-.504+.055*Math.sin(t*1.28))*enter,q.z);
 ray.rotation.set(.16*enter,-.60*enter,-.14*enter);joints.WingL.rotation.z=.24*Math.sin(t*2.5)*enter;joints.WingR.rotation.z=-joints.WingL.rotation.z;joints.Tail.rotation.y=.15*Math.sin(t*2)*enter;
}
