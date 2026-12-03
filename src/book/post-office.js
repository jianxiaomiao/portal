import { registerSeat, registerCloseup } from './register.js';
import * as T from 'three';
import {dispose} from './assets.js';
import {ease,clamp,foldAngle} from './paper.js';
import {halo} from './chapters.js';
import {PostalCable} from './post-cable.js';

const V=(x,y,z)=>new T.Vector3(x,y,z);
const letterRest=V(.01,.055,.15),replyRest=V(.43,.75,.061);
const slot=V(-1.68,1.31,1.29),windowSeat=V(3.87,1.33,-.98);
const table=V(-3.11,1.21,.66),postmark=registerSeat(1,.47);
const wide=[0,0,0,1,0,0],desk=[-2.27,-.18,.32,1.54,-.06,-.04];
export const postActs=[
 '在一条没有名字的街道上，有间永不关门的邮局。',
 '这里收藏着所有没能寄出的心意。',
 '有些话，也许只差一次勇敢的寄出。',
 '穿过沉默与距离，那封信终于抵达了远方。',
 '有些心意在途中等待了很久。但只要愿意寄出，它就有机会抵达远方。'
];
function placeWorld(object,world){
 object.position.copy(world);object.parent.worldToLocal(object.position);
}
// Pierced brass die: a tide-star, cancellation bars and an open centre.
function postmarkDie(node){
 const shapes=[],ring=new T.Shape();ring.absarc(0,0,.13,0,2*Math.PI,false);
 const hole=new T.Path();hole.absarc(0,0,.111,0,2*Math.PI,true);ring.holes.push(hole);shapes.push(ring);
 const star=new T.Shape();
 for(let i=0;i<8;i++){
   const a=i*Math.PI/4,r=i%2?.026:.089;
   if(i===0)star.moveTo(r,0);else star.lineTo(r*Math.cos(a),r*Math.sin(a));
 }
 star.closePath();shapes.push(star);
 for(const y of [-.046,0,.046]){
   const bar=new T.Shape();bar.moveTo(.117,y);bar.quadraticCurveTo(.177,y+.028,.234,y);
   bar.lineTo(.234,y+.011);bar.quadraticCurveTo(.177,y+.039,.117,y+.011);bar.closePath();shapes.push(bar);
 }
 const die=node.children.find(o=>o.isMesh);die.geometry.dispose();die.geometry=new T.ShapeGeometry(shapes,18);
 die.rotation.set(-Math.PI/2,0,0);node.position.set(-.08,.039,.29);
}
function material(node,name){
 let found;node.traverse(o=>{for(const m of [o.material].flat())if(m?.name===name)found=m;});return found;
}
// Integral of a trapezoidal speed profile with matching speeds at both joins.
function itinerary(t){
 const u=clamp(t),r=.24;
 if(u<r)return u*u/(2*r*(1-r));
 if(u>1-r)return 1-(1-u)**2/(2*r*(1-r));
 return (u-r/2)/(1-r);
}
export class PostOffice{
 static async create(assets){return new PostOffice(await assets.instantiate(),assets.ink);}
 constructor(root,ink){
   this.retainedInk=ink;this.root=root;this.n={};root.traverse(o=>{this.n[o.name]=o;});
   const n=this.n;n.DeskLedge.add(n.GoldLetter);
   this.anchors=n.Chapter02.children.filter(o=>o.userData.foldSign!==undefined);
   this.cable=new PostalCable(n);postmarkDie(n.StampImprint);
   this.glass=material(n.ReplyWindow,'Waiting light');this.lip=material(n.DeliveryMouth,'Slot lip');
   this.lantern=material(n.Suspension,'Cabin lantern');
   this.windowGlow=halo();this.windowGlow.scale.setScalar(1.62);this.windowGlow.position.z=.084;n.ReplyWindow.add(this.windowGlow);
   this.letterGlow=halo();this.letterGlow.position.set(0,.19,-.019);this.letterGlow.scale.set(.90,.65,1);n.GoldLetter.add(this.letterGlow);
   this.mailInk=material(n.GoldLetter,'Postal engraving letter').clone();
   n.GoldLetter.traverse(o=>{if(o.isMesh&&o.material.name==='Postal engraving letter')o.material=this.mailInk;});
   this.mailInk.emissive.set(0xffad42);
   this.reset();
 }
 reset(){
   const n=this.n;this.cable.reset();this.state='waiting';this.near=false;this.elapsed=0;this.chime=0;this.stamped=false;
   this.lastBird=null;this.stampTime=0;this.windowGlow.visible=false;this.letterGlow.visible=true;this.lit=0;this.safety=null;this.walk=0;
   n.GoldLetter.position.copy(letterRest);n.GoldLetter.visible=true;n.GoldLetter.rotation.set(.30,0,-.06);
   n.ReplyCard.position.copy(replyRest);n.ReplyCard.visible=false;n.ReplyCard.rotation.set(0,0,0);
   this.glass.color.set(0x384f53);this.glass.emissive.set(0xffbd69);this.glass.emissiveIntensity=0;
   this.lantern.emissiveIntensity=.12;this.n.CargoDoor.rotation.x=-.97;
   this.n.StampImprint.visible=false;this.lip.emissive.set(0xeeb76c);this.lip.emissiveIntensity=0;
 }
 pose(lift){
   for(const a of this.anchors){
     const {start,end,foldSign}=a.userData;a.rotation.x=foldAngle(lift,start,end,foldSign);
   }
   this.n.DeskLedge.rotation.x=-this.n.SortingDesk.rotation.x;
   if(this.state==='waiting'||this.state==='packed')this.n.GoldLetter.rotation.x=.30+(1-ease(.38,.89,lift))*1.18;
   this.cable.fold(lift);this.windowGlow.visible=this.lit>0&&lift>.87;this.letterGlow.visible=this.canPick&&lift>.89;
 }
 get canPick(){return ['waiting','returning','picked'].includes(this.state);}
 pick(sound){
   if(!this.canPick)return false;
   this.state='picked';this.near=false;this.target=this.n.GoldLetter.getWorldPosition(new T.Vector3());
   this.target.y+=.09;sound.rustle('chapter');return true;
 }
 aim(point,near){this.near=near;this.target.copy(point);if(near)this.target.lerp(slot,.48);}
 release(accepted,sound){
   if(this.state!=='picked')return;
   this.near=false;this.from=this.n.GoldLetter.getWorldPosition(new T.Vector3());this.elapsed=0;
   this.state=accepted?'posting':'returning';
   if(accepted)sound.note(294,.14,'triangle',.065,-.45);
 }
 act(name,sound){
   if(name==='DoorChime'){this.chime=1.1;sound.note(740,.48,'sine',.06,-.7);sound.note(1110,.35,'sine',.025,-.65,.09);}
   if(name==='StampPress'){this.stamped=true;this.n.StampImprint.visible=true;this.stampTime=.32;sound.note(122,.10,'triangle',.09,-.73);}
 }
 // Finish only the physical docking. All narrative authority is revoked before entry.
 secure(reduced){
   const dest=this.cable.distance<.5?0:1,start=this.cable.distance;
   this.near=false;
   const exposed=this.n.GoldLetter.visible,reply=this.n.ReplyCard.visible;
   if(this.state==='waiting'&&!reply&&start===dest){this.state='packed';return Promise.resolve();}
   const source=this.n.GoldLetter.getWorldPosition(new T.Vector3()),fromReply=this.n.ReplyCard.getWorldPosition(new T.Vector3());
   const dockedLetter=['picked','returning','waiting'].includes(this.state);
   this.state='securing';this.lip.emissiveIntensity=0;
   return new Promise(resolve=>{this.safety={bird:this.lastBird?.clone(),time:0,duration:reduced?.23:.48+Math.abs(dest-start)*1.65,start,dest,source,fromReply,dockedLetter,exposed,reply,resolve};});
 }
 safeTick(dt,reduced){
   const s=this.safety;if(!s)return;
   s.time+=dt;const t=ease(0,s.duration,s.time);
   this.cable.move(T.MathUtils.lerp(s.start,s.dest,t),dt,reduced);
   if(s.bird)this.lastBird.copy(s.bird).lerp(s.dest?V(3.32,1.86,-.43):V(-2.68,1.86,1.28),t);
   if(s.exposed){
     const destination=s.dockedLetter?table:this.cable.point.clone().add(V(0,-.58,.02));
     placeWorld(this.n.GoldLetter,s.source.clone().lerp(destination,t));
   }
   if(s.reply)placeWorld(this.n.ReplyCard,s.fromReply.clone().lerp(windowSeat,t));
   if(t===1){
     this.cable.dock(s.dest);this.cable.place();this.n.ReplyCard.visible=false;
     this.n.GoldLetter.visible=s.dockedLetter;this.n.GoldLetter.position.copy(letterRest);
     this.safety=null;this.state='packed';s.resolve();
   }
 }
 update(dt,v,sound){
   const n=this.n,rate=v.reduced?2.75:1;this.elapsed+=dt*rate;
   this.chime=Math.max(0,this.chime-dt);n.ChimeSwing.rotation.z=Math.sin(this.chime*19)*this.chime*.25;
   this.stampTime=Math.max(0,(this.stampTime||0)-dt);n.StampPress.scale.y=1-.20*Math.sin(this.stampTime/.32*Math.PI);
   this.lip.emissiveIntensity=this.near?.86:0;
   const shimmer=v.reduced?.6:.56+.18*Math.sin(2.25*v.age);
   this.mailInk.emissiveIntensity=this.canPick?.39+shimmer*.19:.16;
   this.letterGlow.material.opacity=.28+shimmer*.15;this.windowGlow.material.opacity=.62*this.lit;
   if(this.state==='picked'){
     const now=n.GoldLetter.getWorldPosition(new T.Vector3()).lerp(this.target,1-Math.exp(-dt*29));
     placeWorld(n.GoldLetter,now);n.GoldLetter.rotation.x=T.MathUtils.damp(n.GoldLetter.rotation.x,this.near?1.15:.51,9,dt);
   }else if(this.state==='returning'){
     placeWorld(n.GoldLetter,this.from.clone().lerp(table,ease(0,.38,this.elapsed)));
     if(this.elapsed>=.38){this.state='waiting';n.GoldLetter.position.copy(letterRest);n.GoldLetter.rotation.x=.30;}
   }else if(this.state==='posting'){
     const a=this.elapsed;let to;
     if(a<.48){to=this.from.clone().lerp(slot,ease(0,.48,a));}
     else if(a<.74){to=slot.clone().add(V(0,-.28*ease(.48,.74,a),-.12*ease(.48,.74,a)));}
     else {
       const u=ease(.74,1.60,a);to=slot.clone().add(V(0,-.28,-.12)).lerp(this.cable.point.clone().add(V(0,-.66,.045)),u);to.y+=Math.sin(u*Math.PI)*.19;
     }
     placeWorld(n.GoldLetter,to);n.GoldLetter.rotation.x=1.26*(1-ease(.74,1.6,a));
     n.CargoDoor.rotation.x=-.97*(1-ease(1.52,1.95,a));
     if(a>=.53&&!v.swallowed){v.swallowed=true;sound.note(164,.13,'square',.036,-.45);sound.note(392,.12,'triangle',.04,-.42,.07);}
     if(a>=1.95){n.GoldLetter.visible=false;this.state='moving';this.elapsed=0;this.lantern.emissiveIntensity=1.15;sound.note(196,.15,'triangle',.054,-.32);}
   }else if(this.state==='moving'){
     const u=clamp(this.elapsed/5.7);this.cable.move(itinerary(u),dt,v.reduced);
     sound.postRoll(this.cable.velocity,this.cable.distance);
     if(u===1){this.state='delivering';this.elapsed=0;this.cable.dock(1);this.cable.place();sound.note(698,.48,'sine',.06,.75);}
   }else if(this.state==='delivering'){
     this.cable.move(1,dt,v.reduced);const u=ease(.15,1.0,this.elapsed);
     n.CargoDoor.rotation.x=-.97*ease(0,.28,this.elapsed);n.GoldLetter.visible=true;
     const to=this.cable.point.clone().add(V(0,-.66,.055)).lerp(windowSeat,u);to.y+=.19*Math.sin(u*Math.PI);placeWorld(n.GoldLetter,to);
     if(u===1){this.state='answered';this.elapsed=0;n.GoldLetter.visible=false;v.receive(sound);}
   }else if(this.state==='answered'){
     const a=this.elapsed;this.lit=ease(0,1.15,a);
     this.glass.color.set(0x384f53).lerp(new T.Color(0xffdc89),this.lit);this.glass.emissiveIntensity=1.65*this.lit;
     const ray=this.lastBird??postRay(this,v);n.ReplyCard.visible=a>.68&&a<4.35;
     const reply=windowSeat.clone().lerp(ray.clone().add(V(0,-.13,.04)),ease(.8,1.43,a));
     reply.lerp(V(-2.33,1.18,1.58),ease(2.96,3.41,a)).lerp(postmark,ease(3.53,4.35,a));
     reply.y+=.26*Math.sin(Math.PI*ease(3.53,4.35,a));placeWorld(n.ReplyCard,reply);
     n.ReplyCard.rotation.z=.14*Math.sin(a*2);
     if(a>=4.35){this.state='finished';v.finish(sound);}
   }
   if(this.state==='answered'||this.state==='finished')this.cable.move(1,dt,v.reduced);
   sound.update(v.age,this.state==='moving'?Math.min(.83,Math.abs(this.cable.velocity)*.70):.03,0);
 }
 inspect(leaf,pair){
   const cast=new T.Raycaster(),floor=this.n.StreetL,misses=[];let error=0,count=0;
   for(let i=0;i<=64;i++){
     const walk=i/64,x=-1.02-1.62*walk,z=1.67-.30*ease(.73,1,walk);
     for(const [dx,dz] of [[0,0],[.14,.075],[-.14,.075],[.14,-.075],[-.14,-.075]]){
       cast.set(V(x+dx,1.06,z+dz),V(0,-1,0));const hit=cast.intersectObject(floor,true)[0];count++;
       if(hit)error=Math.max(error,Math.abs(hit.point.y-.529));else misses.push([x+dx,z+dz]);
     }
   }
   const couplers=this.cable.reels.map(r=>r.clasp.getWorldPosition(new T.Vector3()));
   const pivot=this.n.CarPivot.getWorldPosition(new T.Vector3());
   return {samples:count,misses,maxFootError:error,couplerGap:couplers[0].distanceTo(couplers[1]),
     attachmentError:pivot.distanceTo(this.cable.point),foldAngles:this.anchors.map(a=>[a.name,a.rotation.x]),
     extension:this.cable.extension,leaf:leaf.progress,walker:pair.traveler.position.toArray()};
 }
 dispose(){dispose(this.root,[this.retainedInk]);}
}
export class PostPassage{
 constructor(session,reduced){this.session=session;this.reduced=reduced;this.age=0;this.act=0;this.pose=[...wide];this.beat=0;this.alreadyInBook=session.keepsakes.has('letter');}
 takeover(){this.manual=true;}
 panorama(){this.manual=true;this.pose=[...wide];}
 skip(){this.age=Math.max(this.age,5);}
 inspectMark(){this.manual=true;if(!this.reduced)this.pose=registerCloseup(2.47,.05);}
 receive(sound){this.answered=true;this.session.earn('post-office','letter');sound.answer();}
 finish(sound){this.finished=true;if(!this.alreadyInBook)sound.collect();}
 tick(dt,c,sound){
   this.age+=dt;c.update(dt,this,sound);
   const state=c.state;
   this.act=this.finished||state==='answered'&&c.elapsed>1.20?4:['moving','delivering','answered'].includes(state)?3:['picked','posting'].includes(state)?2:this.age*(this.reduced?3:1)>2.65?1:0;
   if(this.manual||this.reduced||state==='picked'||state==='returning'||state==='posting')return;
   let shot=this.age<1.0?wide:desk;
   if(state==='moving')shot=[c.cable.point.x+.24,.30,c.cable.point.z,1.48,.02,-.10];
   if(state==='delivering'||state==='answered')shot=[2.76,-.05,-.59,1.54,-.09,-.09];
   if(state==='finished'||state==='answered'&&c.elapsed>2.0)shot=wide;
   for(let i=0;i<6;i++)this.pose[i]=T.MathUtils.damp(this.pose[i],shot[i],1.95,dt);
 }
}
function postRay(c,v){
 const age=v?.age??0,bob=v?.reduced?0:.048*Math.sin(age*2.3);
 const p=V(-2.47,1.90,1.57).lerp(V(-3.45,1.91,.47),ease(.4,2.6,age));
 if(c.state==='picked'||c.state==='posting')p.lerp(V(-1.77,1.84,1.10),c.state==='picked'?.9:1);
 if(['moving','delivering','answered','finished'].includes(c.state)){
   p.copy(c.cable.point).add(V(-.48,.08,.22));
   if(c.state==='delivering')p.lerp(V(3.63,1.94,-.65),ease(0,.9,c.elapsed));
   if(c.state==='answered'||c.state==='finished'){
     p.set(3.63,1.94,-.65);const u=c.state==='finished'?1:ease(1.32,3.12,c.elapsed);
     p.lerp(V(-2.48,1.75,1.51),u);p.y+=.65*Math.sin(Math.PI*u);
   }
 }
 p.y+=bob;return p;
}
export function postalActors(pair,lift,time,c,reduced,dt,v){
 const j=pair.joints,enter=ease(.69,.96,lift);
 if(v){
   const dest=v.act>1?1:ease(.35,4.0,v.age*(reduced?3:1));
   c.walk+=Math.sign(dest-c.walk)*Math.min(dt*.50,Math.abs(dest-c.walk));
 }
 const walk=c.walk,x=-1.02-1.62*walk,z=1.67-.30*ease(.73,1,walk);
 const walking=v&&walk<.999&&v.age>.35;
 const step=walking?Math.sin(walk*23)*.33:0;
 pair.traveler.visible=pair.ray.visible=true;pair.traveler.position.set(x,.529,z);
 pair.traveler.rotation.set((1-enter)*-Math.PI/2,0,0);
 const follow=c.state==='picked'?Math.atan2(c.target.x-x,1.26):0;
 j.Walker.rotation.set(v?.act===1?.12:0,walking?-.49:v?.act===3?.58:follow,step*.07);
 j.LegL.rotation.z=step;j.LegR.rotation.z=-step;
 const wave=v?.answered&&!v.finished?ease(0,.55,c.elapsed)*(1-ease(1.55,2.25,c.elapsed)):0;
 const take=v?.answered&&!v.finished?ease(2.61,3.12,c.elapsed)*(1-ease(3.61,4.35,c.elapsed)):0;
 j.ArmR.rotation.z=.18+step+wave*(1.64+(reduced?0:.24*Math.sin(time*10)))+1.33*take;
 j.ArmL.rotation.z=-.18-step-(v?.act===2?.76:0);
 const bird=v?postRay(c,v):V(-2.65,1.8,1.35);
 // Park both actors before the station hinges move and retain their folded endpoints.
 if(v){
   c.lastBird??=bird.clone();
   c.lastBird.lerp(bird,1-Math.exp(-dt*9));bird.copy(c.lastBird);
 }else if(c.lastBird)bird.copy(c.lastBird);
 pair.ray.position.set(bird.x,.51+(bird.y-.51)*enter,bird.z);
 pair.ray.rotation.set(.36*enter,enter*(v?.act===3?1.0:-.22),-.11*enter);
 j.WingL.rotation.z=reduced?0:Math.sin(time*3.1)*.23*enter;j.WingR.rotation.z=-j.WingL.rotation.z;
 j.Tail.rotation.y=reduced?0:.14*Math.sin(time*2.1)*enter;
}
