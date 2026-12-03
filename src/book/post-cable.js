import * as T from 'three';
import {ease, clamp} from './paper.js';

// The same quadratic describes the printed span, the coupling and the load.
const west = new T.Vector3(-1.22,2.52,.10);
const east = new T.Vector3(2.80,2.72,-.55);
export const cablePath = new T.QuadraticBezierCurve3(west, new T.Vector3(.79,1.92,-.225), east);
const joinT = -west.x/(east.x-west.x);
const arc = cablePath.getLengths(200);
const split = T.MathUtils.lerp(arc[Math.floor(joinT*200)],arc[Math.ceil(joinT*200)],joinT*200%1)/cablePath.getLength();
const axis = new T.Vector3(0,0,1);
const direction = new T.Vector3(),normal = new T.Vector3(),binormal = new T.Vector3(),vertex = new T.Vector3();
class Braid extends T.Mesh {
 constructor(material,segments,radius){
   const geom=new T.BufferGeometry(),indices=[];
   for(let i=0;i<segments;i++)for(let j=0;j<6;j++){
     const a=6*i+j,b=6*i+(j+1)%6;indices.push(a,b,a+6,b,b+6,a+6);
   }
   geom.setIndex(indices);
   for(const key of ['position','normal'])geom.setAttribute(key,new T.Float32BufferAttribute(new Float32Array(18*(segments+1)),3));
   super(geom,material);this.points=Array.from({length:segments+1},()=>new T.Vector3());this.radius=radius;
 }
 trace(sample){
   const pts=this.points,g=this.geometry;
   pts.forEach((p,i)=>sample(i/(pts.length-1),p));
   for(let i=0;i<pts.length;i++){
     direction.subVectors(pts[Math.min(pts.length-1,i+1)],pts[Math.max(0,i-1)]).normalize();
     if(direction.lengthSq()<.5)direction.set(1,0,0);
     normal.crossVectors(axis,direction).normalize();binormal.crossVectors(direction,normal);
     for(let j=0;j<6;j++){
       const a=j*Math.PI/3;vertex.copy(normal).multiplyScalar(Math.cos(a)).addScaledVector(binormal,Math.sin(a));
       g.attributes.normal.setXYZ(6*i+j,vertex.x,vertex.y,vertex.z);
       vertex.multiplyScalar(this.radius).add(pts[i]);g.attributes.position.setXYZ(6*i+j,vertex.x,vertex.y,vertex.z);
     }
   }
   g.attributes.normal.needsUpdate=g.attributes.position.needsUpdate=true;g.computeBoundingSphere();
 }
}
export class PostalCable {
 constructor(n){
   this.n=n;this.point=new T.Vector3();this.tangent=new T.Vector3();
   this.reels=['L','R'].map((side,i)=>{
     const printed=n['Span'+side],station=n['Station'+side];let material;
     printed.traverse(o=>{if(o.geometry){material=o.material;o.geometry.dispose();}});
     printed.removeFromParent();
     const span=new Braid(material,32,.019),coil=new Braid(material,88,.013);
     const clasp=new T.Mesh(new T.SphereGeometry(.045,8,6),material);station.add(span,coil,clasp);
     return {span,coil,clasp,origin:station.position.clone(),end:i,side:i?-1:1};
   });
   this.reset();
 }
 reset(){this.distance=0;this.velocity=0;this.angle=0;this.angularSpeed=0;this.dock(0);this.place();}
 dock(end){
   const station=this.n[end?'StationR':'StationL'];
   station.add(this.n.CarPivot);this.dockPosition=station.position.clone();
 }
 place(){
   cablePath.getPointAt(this.distance,this.point);
   this.n.CarPivot.position.copy(this.point).sub(this.dockPosition);
   cablePath.getTangentAt(this.distance,this.tangent);
   const pitch=Math.asin(this.tangent.y);
   this.n.CarPivot.rotation.set(0,-Math.atan2(this.tangent.z,this.tangent.x),pitch,'YZX');
   this.n.Suspension.rotation.z=this.angle-pitch;
 }
 move(distance,dt,reduced){
   const speed=(distance-this.distance)*cablePath.getLength()/Math.max(dt,.001);
   const accel=T.MathUtils.clamp((speed-this.velocity)/Math.max(dt,.001),-9,9);
   this.velocity=speed;this.distance=clamp(distance);
   // Substeps keep the damped pendulum stable after an occasional long frame.
   for(let left=dt;left>0;left-=1/90){
     const h=Math.min(left,1/90);
     this.angularSpeed+=(-15*this.angle-4.2*this.angularSpeed-accel*1.05)*h;
     this.angle+=this.angularSpeed*h;
   }
   if(reduced)this.angle=this.angularSpeed=0;
   this.place();
 }
 fold(lift){
   const extension=ease(.68,.97,lift);
   if(extension===this.extension)return;
   this.extension=extension;
   for(const {span,coil,clasp,origin,end,side} of this.reels){
     const tip=T.MathUtils.lerp(end,split,extension),h=end?2.23:2.03;
     span.trace((t,p)=>cablePath.getPointAt(T.MathUtils.lerp(end,tip,t),p).sub(origin));
     clasp.position.copy(span.points.at(-1));
     const turns=1+(1-extension)*Math.abs(split-end)*cablePath.getLength()/(2*Math.PI*.107);
     coil.trace((t,p)=>{const a=t*turns*2*Math.PI;p.set(-side*.107*Math.sin(a),h-.107+.107*Math.cos(a),t*turns*.025);});
   }
 }
}
