import * as T from 'three';
import {loadModel} from './assets.js';
import {ease,clamp} from './paper.js';

// Measured in book units on the four counter-hinged deck runs.
const route=[[.82,.29],[3.34,.29],[3.34,1.25],[2.58,1.25],[2.58,1.94]];
const lengths=route.slice(1).map(([x,z],i)=>Math.hypot(x-route[i][0],z-route[i][1]));
const routeLength=lengths.reduce((a,b)=>a+b,0);
function deckPoint(u){
 let d=clamp(u)*routeLength;
 for(let i=0;i<lengths.length;i++){
   if(d<=lengths[i]||i===lengths.length-1){
     const t=clamp(d/lengths[i]),[x,z]=route[i],[X,Z]=route[i+1];
     return [x+(X-x)*t,z+(Z-z)*t,Math.atan2(X-x,Z-z)];
   }d-=lengths[i];
 }
}
const near=new T.Vector3(),bird=new T.Vector3();
export class Cast{
 static async create(){
   const [traveler,ray]=await Promise.all([loadModel('traveler'),loadModel('starlight-ray')]);return new Cast(traveler,ray);
 }
 constructor(traveler,ray){
   this.traveler=traveler;this.ray=ray;this.walk=0;this.stride=0;this.joints={};
   for(const root of [traveler,ray])root.traverse(o=>{this.joints[o.name]=o;});
 }
 update(lift,time,chapter,reduced,dt,passage){
   const v=passage,first=!!chapter?.nodes,enter=ease(.72,1,lift);
   this.traveler.visible=this.ray.visible=true;
   const previous=this.walk;
   const dest=v?v.walk:first&&lift>.98?this.walk:0;
   const velocity=v?.winding ? .63 : .39;
   if(lift>.04)this.walk+=Math.sign(dest-previous)*Math.min(Math.abs(dest-previous),velocity*dt);
   const moving=Math.abs(this.walk-previous)>.0001;
   this.stride+=(this.walk-previous)*routeLength*10.4;
   const [x,z,heading]=deckPoint(this.walk),gait=moving?Math.sin(this.stride)*.34:0;
   // Boot soles are at the deck cap. During the fold the deck drops to its glue line.
   const deckAngle=first?chapter.nodes.QuayFold.rotation.x:0;
   this.traveler.position.set(first?x:-1.68,first?.518+.30*Math.cos(deckAngle):.50,first?z+.30*Math.sin(deckAngle):1.2);
   this.traveler.rotation.x=(1-enter)*Math.PI*.5;
   const t=reduced||lift<.04?0:time,b=v?.beat??0;
   const surprise=ease(.03,.34,b)*(1-ease(.40,1.0,b)),wave=ease(1.22,1.7,b)*(1-ease(3.25,3.68,b));
   const receiving=ease(3.59,4.02,b)*(1-ease(4.47,4.86,b));
   const observing=v&&v.act===0?ease(.15,1.6,v.age):0;
   const operating=v&&chapter.dragging&&this.walk>.91;
   const body=this.joints.Walker;
   body.rotation.y=moving?heading*.40:operating?-.48:-.22*observing;
   body.rotation.x=-.12*observing-.20*surprise;
   body.rotation.z=(moving?gait*.11:Math.sin(t*1.4)*.018)+(operating?.085*Math.sin(chapter.angle):0);
   this.joints.LegL.rotation.z=gait;this.joints.LegR.rotation.z=-gait;
   this.joints.ArmL.rotation.z=operating?-1.08-.34*Math.sin(chapter.angle):-gait-.18-.74*observing;
   this.joints.ArmR.rotation.z=.12+gait+surprise*1.40+wave*(1.94+Math.sin(t*10)*.28)+receiving*1.25+(1-enter)*.48;
   near.set(this.traveler.position.x+.47,1.94,this.traveler.position.z-.33);
   bird.copy(near);
   if(v){
     const age=v.age*(reduced?3:1),explore=ease(.4,2,age),guide=v.winding?1:ease(2.75,5.55,age);
     bird.lerp(new T.Vector3(-1.56,2.84,-.16),explore);
     const loop=t*(1.12+v.charge*.67);
     bird.lerp(new T.Vector3(1.80+Math.cos(loop)*(.42+.12*v.idleHint),1.91+Math.sin(loop)*.13,1.41+Math.sin(loop)*.25),guide);
     if(v.charge===1){
       bird.lerp(new T.Vector3(-1.67,3.34,-.27),ease(0,.64,b));
       const flight=ease(.63,2.78,b);
       bird.lerp(new T.Vector3(3.48,2.27,-1.63),flight);
       bird.y+=Math.sin(flight*Math.PI)*.16;
       bird.lerp(near,ease(2.88,4.6,b));
     }
   }
   this.ray.position.set(bird.x,.50+(bird.y-.50)*enter+Math.sin(t*.87)*.06*enter,bird.z);
   this.ray.rotation.set(.35*enter,(.43*Math.sin(t*.88)+.45*wave)*enter,-.13*enter);
   this.joints.WingL.rotation.z=-.28*Math.sin(t*(2.75+(v?.charge??0)))*enter;this.joints.WingR.rotation.z=-this.joints.WingL.rotation.z;
   this.joints.Tail.rotation.y=Math.sin(t*2.6-.9)*.19;
 }
}
