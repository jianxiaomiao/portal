import { registerSeat } from './register.js';
import * as T from 'three';
import {memoryCrystal} from './archive-lights.js';
import {starMetal} from './star-atlas.js';
import {timeGear} from './clockmaker.js';
import {ease} from './paper.js';
export class WickMark{
 constructor(book,scene){
   const register=book.getObjectByName('Register');
   register.position.copy(registerSeat(2,register.position.y));
   register.traverse(o=>{for(const m of [o.material].flat())if(m?.name==='Wick foil')this.foil=m;});
   const foil=new T.MeshStandardMaterial({color:0xffda98,emissive:0xf5a954,emissiveIntensity:.48});
   this.letter=new T.Group();register.add(this.letter);this.letter.position.set(-.36,.031,0);
   const plaque=new T.Mesh(new T.BoxGeometry(.198,.013,.123),foil);this.letter.add(plaque);
   const flap=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(-.093,.009,-.055),new T.Vector3(0,.009,.016),new T.Vector3(.093,.009,-.055)]),new T.LineBasicMaterial({color:0x603c2c}));
   this.letter.add(flap);this.letter.visible=false;
   this.gear=timeGear();register.add(this.gear);this.gear.position.set(0,.032,0);this.gear.rotation.x=-Math.PI/2;this.gear.scale.setScalar(.63);this.gear.visible=false;
   this.crystal=memoryCrystal();register.add(this.crystal);this.crystal.position.set(.36,.045,0);
   this.crystal.rotation.x=-Math.PI/2;this.crystal.scale.setScalar(.53);this.crystal.visible=false;
   this.star=starMetal(0xffda8b,.113);register.add(this.star);this.star.position.set(.72,.041,0);this.star.rotation.x=-Math.PI/2;this.star.visible=false;
   const points=[];
   for(let i=0;i<=30;i++){const t=i/30;points.push(new T.Vector3(.064*Math.sin(t*Math.PI*5),t*.29,.032*Math.cos(t*Math.PI*5)));}
   this.wick=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),28,.018,6,false),new T.MeshStandardMaterial({color:0xffda91,emissive:0xffb454,emissiveIntensity:1.5}));
   scene.add(this.wick);this.wick.visible=false;
 }
 update(session,v,cast,chapter){
   const presented=!v||v.alreadyInBook||v.finished;
   this.star.visible=session.keepsakes.has('unnamed-star')&&(chapter!==5||!v||v.alreadyInBook||v.beat>=1.42);
   this.crystal.visible=session.keepsakes.has('memory-crystal')&&(chapter!==4||presented);
   this.gear.visible=session.keepsakes.has('time-gear')&&(chapter!==3||presented);
   this.letter.visible=session.keepsakes.has('letter')&&(chapter!==2||presented);
   const stamped=session.keepsakes.has('wick')&&(chapter!==1||presented);
   this.foil.emissive.set(stamped?0xffc16c:0);this.foil.emissiveIntensity=stamped?1.5:0;
   this.foil.color.set(stamped?0xffdf96:0x6d6554);
   const t=v?.collectionFlight??0;
   this.wick.visible=t>0&&t<1&&!!cast;
   if(!this.wick.visible)return;
   const hand=cast.traveler.position.clone().add(new T.Vector3(.29,.65,.10));
   this.wick.position.copy(cast.ray.position).lerp(hand,ease(0,.36,t));
   this.wick.position.lerp(registerSeat(0,.49),ease(.50,1,t));
   this.wick.position.y+=.23*Math.sin(Math.PI*t);this.wick.rotation.z=-.5+t*1.4;
 }
}
