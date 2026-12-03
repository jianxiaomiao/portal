import { registerSeat } from './register.js';
import * as T from 'three';
import {halo} from './chapters.js';
import {clamp,ease} from './paper.js';

export const relics=[
 ['wick','灯芯','希望',0xf3cb84],['letter','金色回信','连接',0xeac7a5],
 ['time-gear','时间齿轮','成长',0xefb36c],['memory-crystal','记忆水晶','经历',0xbeb4eb],
 ['unnamed-star','无名星','未来',0xffe6a3]
];
const V=(x,y,z)=>new T.Vector3(x,y,z);
const source=V(2.46,2.08,-.40);
function line(points,color,opacity=1){
 const l=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false}));l.frustumCulled=false;return l;
}
function outline(points,color){return line(points.map(([x,y])=>V(x,y,.016)),color);}
export function starMetal(color=0xffdfa1,r=.11){
 const shape=new T.Shape();
 for(let i=0;i<8;i++){
   const a=i*Math.PI/4,d=r*(i%2?.23:1),x=Math.sin(a)*d*(i%4===2?.76:1),y=Math.cos(a)*d;
   if(!i)shape.moveTo(x,y);else shape.lineTo(x,y);
 }
 shape.closePath();
 return new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.014,bevelEnabled:false}),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.48,side:T.DoubleSide}));
}
function label(name,color){
 const c=document.createElement('canvas');c.width=256;c.height=56;const p=c.getContext('2d');
 p.fillStyle='rgba(18,30,50,.87)';p.beginPath();p.moveTo(14,5);p.lineTo(242,5);p.lineTo(254,28);p.lineTo(242,51);p.lineTo(14,51);p.lineTo(2,28);p.closePath();p.fill();
 p.strokeStyle='#aa9474';p.lineWidth=2;p.stroke();
 p.fillStyle=color;p.font='26px "Songti SC", Georgia, serif';p.textAlign='center';p.textBaseline='middle';p.fillText(name,128,29);
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false}));sprite.scale.set(.86,.188,1);sprite.position.y=-.27;return sprite;
}
function glyph(i,color){
 switch(i){
   case 0:return outline([[-.055,-.067],[.023,-.108],[.084,-.044],[.032,.025],[.017,.102],[-.031,.052],[-.065,.006],[-.055,-.067]],color);
   case 1:return outline([[-.105,-.061],[.105,-.061],[.105,.062],[-.105,.062],[-.105,-.061],[-.105,.062],[0,-.006],[.105,.062]],color);
   case 2:return outline(Array.from({length:33},(_,k)=>{const a=k*Math.PI/16,r=k%4===1||k%4===2?.11:.077;return [r*Math.cos(a),r*Math.sin(a)];}),color);
   case 3:return outline([[0,.117],[.083,.015],[.027,-.104],[-.065,-.044],[-.079,.033],[0,.117],[.027,-.104],[.083,.015],[-.079,.033]],color);
   default:return starMetal(color,.134);
 }
}
function medallion(i){
 const group=new T.Group(),color=relics[i][3];
 const ring=new T.Mesh(new T.TorusGeometry(.183,.011,6,40),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.14}));
 const face=new T.Mesh(new T.CircleGeometry(.176,40),new T.MeshBasicMaterial({color:0x233449,side:T.DoubleSide}));face.position.z=-.014;
 const glint=halo();glint.scale.setScalar(.77);glint.material.color.setHex(color);glint.position.z=-.02;
 const sign=glyph(i,color);group.add(glint,face,ring,sign);const tag=label(relics[i][1]+' · '+relics[i][2],'#f5e7c8');group.add(tag);
 return {group,face,ring,sign,glint,tag};
}
function replaceEnds(l,a,b){const pos=l.geometry.attributes.position;pos.setXYZ(0,a.x,a.y,a.z);pos.setXYZ(1,b.x,b.y,b.z);pos.needsUpdate=true;}
export class StarAtlas{
 constructor(root,seats){
   this.seats=seats;
   this.root=new T.Group();root.add(this.root);
   this.stars=relics.map((_,i)=>medallion(i));for(const s of this.stars)this.root.add(s.group);
   this.guide=line([source,source],0xffdc9d,.66);this.root.add(this.guide);
   this.seams=relics.map((r)=>{const l=line([source,source],r[3]);this.root.add(l);return l;});
   this.sparks=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(54*3),3)),new T.PointsMaterial({color:0xffe8bc,size:.031,transparent:true,depthWrite:false}));this.sparks.frustumCulled=false;this.root.add(this.sparks);
   // Engraved rays inside the two wings of a swimming manta; the five corners are the five seals.
   this.filigree=new T.Group();this.root.add(this.filigree);
   const gild=(object,opacity)=>{object.userData.ink=opacity;this.filigree.add(object);};
   for(const tip of [0,3]){
     const wing=(u,v)=>{
       const high=seats[tip].clone().lerp(seats[2],u),low=seats[tip].clone().lerp(seats[1],u);
       high.y+=.23*Math.sin(Math.PI*u);low.y-=.23*Math.sin(Math.PI*u);
       const p=low.lerp(high,v);
       p.z+=.20*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);return p;
     };
     // Translucent folded wings only appear after all five real seals are joined.
     const vertices=[],colors=[],indices=[],color=new T.Color();
     for(let j=0;j<=6;j++)for(let i=0;i<=28;i++){
       const u=i/28,v=j/6,p=wing(u,v);vertices.push(p.x,p.y,p.z);
       color.setHex(j%2?0x998eae:0x687f9b).lerp(new T.Color(0xf3c987),v*v*.76);colors.push(color.r,color.g,color.b);
       if(i&&j){const k=j*29+i;indices.push(k-30,k-1,k,k-30,k,k-29);}
     }
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);
     gild(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,opacity:0})),.25);
     for(const v of [0,.12,.89,1])gild(line(Array.from({length:36},(_,j)=>wing(j/35,v)),v===0||v===1?0xffdb8f:0xd1bed3),v===0||v===1?.89:.46);
     for(let j=1;j<=10;j++){
       const u=j/11;gild(line(Array.from({length:16},(_,k)=>wing(u*(.71+.29*k/15),k/15)),j%2?0xc7b9df:0xe7d6b2),.47);
     }
   }
   const tail=new T.CubicBezierCurve3(seats[1],V(-.15,3.04,-.55),V(.23,3.27,-.1),seats[4]);
   gild(line(tail.getPoints(40),0xffdb96),.96);
   const spine=new T.CatmullRomCurve3([seats[2],V(-.06,4.09,-.62),seats[1]]);
   gild(line(spine.getPoints(20),0xffe5ab),.97);
   // Tiny engraved stars follow the wing surfaces; the outer five remain selectable.
   const dust=[];
   for(let j=1;j<=56;j++){
     const tip=j%2?0:3,u=((j*.61803)%1),v=((j*.38197+j*.117)%1);
     const p=seats[tip].clone().lerp(seats[1].clone().lerp(seats[2],v),u);
     dust.push(p.x,p.y,p.z+.16);
   }
   const specks=new T.BufferGeometry();specks.setAttribute('position',new T.Float32BufferAttribute(dust,3));
   gild(new T.Points(specks,new T.PointsMaterial({color:0xffe5ab,size:.021,depthWrite:false,transparent:true})),.79);
   this.hover=-1;this.dragFrom=-1;this.pointer=null;
 }
 sample(c){
   const seats=this.seats;
   const rising=ease(.12,2.38,c.rise),fade=1-ease(0,1,c.returning);
   this.root.visible=c.discovered&&fade>.001;
   if(!this.root.visible)return;
   this.stars.forEach((s,i)=>{
     const owned=c.available.includes(i);
     const lift=i===4&&!c.preowned?ease(1.42,2.63,c.rise):ease(.25+.11*i,1.70+.11*i,c.rise);
     const u=lift*fade;
     const origin=registerSeat(i,.51);
     const pos=s.group.position;
     if(owned){pos.copy(origin).lerp(seats[i],u);pos.y+=Math.sin(Math.PI*u)*(.58+.10*i);}
     else pos.copy(seats[i]);
     s.group.scale.setScalar(.28+.72*u);
     s.group.visible=u>.005;
     s.sign.visible=owned;s.tag.visible=rising>.87&&owned&&fade>.85;
     s.ring.material.color.setHex(owned?relics[i][3]:0x586278);s.ring.material.emissiveIntensity=owned?.25:.015;
     s.glint.material.opacity=owned?(.17+.16*Math.sin(c.age*2+i)**2+(this.hover===i?.45:0))*u:0;
     s.face.material.color.setHex(owned?0x354157:0x252d41);
   });
   let start=source;
   for(let k=0;k<this.seams.length;k++){
     const l=this.seams[k],i=c.route[k];l.visible=i!==undefined;
     if(!l.visible)continue;
     const end=this.stars[i].group.position;const t=k===c.route.length-1?ease(0,.38,c.stroke):1;
     replaceEnds(l,start,start.clone().lerp(end,t));l.material.opacity=fade*(.93-(k===0?.64:.37)*ease(.35,2,c.finale));start=end;
   }
   const preview=this.hover>=0?this.stars[this.hover].group.position:this.pointer;
   this.guide.visible=!!preview&&!c.finished&&rising>.93&&fade>.9;
   if(this.guide.visible)replaceEnds(this.guide,this.dragFrom>=0?this.stars[this.dragFrom].group.position:start,preview);
   this.filigree.visible=c.full&&c.finished&&fade>.1;
   if(this.filigree.visible)this.filigree.children.forEach(l=>l.material.opacity=ease(.05,1.8,c.finale)*fade**4*l.userData.ink);
   const particles=this.sparks.geometry.attributes.position;
   for(let j=0;j<particles.count;j++){
     const i=c.available[j%Math.max(c.available.length,1)]??4,end=this.stars[i].group.position;
     const from=c.route.includes(i)&&c.route.indexOf(i)>0?this.stars[c.route[c.route.indexOf(i)-1]].group.position:source;
     const u=(j*.618+c.age*.18)%1;
     const glow=(1-u)*u,arc=rising<.96?.31:.045;
     particles.setXYZ(j,from.x+(end.x-from.x)*u,from.y+(end.y-from.y)*u+Math.sin(u*Math.PI)*arc+glow*.12*Math.sin(j*2),from.z+(end.z-from.z)*u+.07*Math.sin(j));
   }
   particles.needsUpdate=true;this.sparks.material.opacity=fade*(c.finished?.65:.38);
 }
}
