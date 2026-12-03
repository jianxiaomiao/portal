import * as T from 'three';
import {clamp,ease} from './paper.js';

export const memoryTints=[0xffdc9d,0xd4baf7,0xb4ece5];
export function memoryCrystal(){
 const g=new T.Group(),mat=new T.MeshStandardMaterial({color:0xaccbda,emissive:0x9f95df,emissiveIntensity:.38,metalness:.18,roughness:.28,flatShading:true});
 const stone=new T.Mesh(new T.OctahedronGeometry(.17),mat);stone.scale.set(.71,1.40,.66);g.add(stone);
 const collar=new T.Mesh(new T.TorusGeometry(.092,.010,5,12),new T.MeshStandardMaterial({color:0xf4cb88,metalness:.29,roughness:.45}));
 collar.rotation.x=Math.PI/2;collar.rotation.y=.30;g.add(collar);return g;
}
export function glassSkin(tint){
 return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,uniforms:{tint:{value:new T.Color(tint)}},
   vertexShader:`varying vec3 n;varying vec3 view;varying vec3 local;
     void main(){vec4 eye=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);view=-eye.xyz;local=position;gl_Position=projectionMatrix*eye;}`,
   fragmentShader:`uniform vec3 tint;varying vec3 n;varying vec3 view;varying vec3 local;
     void main(){vec3 N=normalize(n);float edge=pow(1.-abs(dot(N,normalize(view))),2.);
       float stripe=pow(max(0.,dot(N,normalize(vec3(-.46,.26,1.)))),23.);
       float pearl=pow(max(0.,dot(N,normalize(vec3(.75,.46,.64)))),17.);
       vec3 ink=mix(tint,vec3(.78,.91,1.),edge*.64)+vec3(.45,.48,.48)*stripe+vec3(.36,.23,.31)*pearl;
       gl_FragColor=vec4(ink,.14+.43*edge+.25*stripe+.18*pearl);
       #include <colorspace_fragment>
     }`});
}
const vertices=240,white=new T.Color(0xf3ecdb),violet=new T.Color(0xbbadd9);
export class MemoryLights{
 constructor(root){
   this.positions=new Float32Array(vertices*3);this.inks=new Float32Array(vertices*3);this.radii=new Float32Array(vertices);this.kinds=new Float32Array(vertices);
   this.geometry=new T.BufferGeometry();
   for(const [k,arr,size] of [['position',this.positions,3],['color',this.inks,3],['radius',this.radii,1],['kind',this.kinds,1]]){
     this.geometry.setAttribute(k,new T.BufferAttribute(arr,size).setUsage(T.DynamicDrawUsage));
   }
   const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,
     vertexShader:`attribute float radius,kind;varying vec3 c;varying float form;void main(){c=color;form=kind;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=radius;}`,
     fragmentShader:`varying vec3 c;varying float form;void main(){
       vec2 xy=gl_PointCoord*2.-1.;float d=length(xy);float a;
       if(form<.5){a=exp(-4.8*d*d)+.37*exp(-18.*abs(xy.x)-2.5*abs(xy.y))+.37*exp(-18.*abs(xy.y)-2.5*abs(xy.x));}
       else if(form<1.5){a=max(0.,1.-length(vec2(xy.x+.47*xy.y,xy.y*1.8)));}
       else{a=max(0.,1.-length(vec2((xy.x-.22*xy.y)*5.,xy.y)));}
       gl_FragColor=vec4(c,min(1.,a)*(1.-smoothstep(.82,1.,d)));}`});
   this.points=new T.Points(this.geometry,material);this.points.frustumCulled=false;this.points.renderOrder=6;this.points.visible=false;root.add(this.points);
   this.p=new T.Vector3();this.mouth=new T.Vector3();this.tint=memoryTints.map(x=>new T.Color(x));
 }
 dot(x,y,z,color,radius,kind=0){
   const i=this.count++;if(i>=vertices)throw Error('Archive particle capacity');
   this.positions.set([x,y,z],i*3);this.inks.set([color.r,color.g,color.b],i*3);this.radii[i]=radius;this.kinds[i]=kind;
 }
 update(c,time,reduced){
   this.count=0;const t=reduced?0:time,alpha=c.lift;
   this.points.visible=alpha>.87&&!c.packed;
   if(!this.points.visible)return;
   for(let j=0;j<19;j++){
     const a=j*2.399+t*.08,x=Math.cos(a)*(j%2?1.58:1.04)+(j%2?-2.6:2.54);
     this.dot(x,1.18+((j*.278+t*.048)%1.53),Math.sin(a)*.64,white,1.7+1.4*Math.abs(Math.sin(a)));
   }
   for(let i=0;i<3;i++){
     const amount=c.stoppers[i];if(amount<.025)continue;
     c.jars[i].localToWorld(this.mouth.set(0,c.seats[i],0));
     for(let j=0;j<10;j++){
       const u=(j/10+t*.31)%1,a=j*2.4+u*4;
       this.dot(this.mouth.x+Math.cos(a)*(.034+u*.15),this.mouth.y+u*.56*amount,this.mouth.z+Math.sin(a)*.09,this.tint[i],(1-u)*amount*4+.36);
     }
   }
   const i=c.current,s=c.path;
   if(i>=0){
     c.jars[i].localToWorld(this.mouth.set(0,c.seats[i],0));
     for(let j=0;j<78;j++){
       const u=clamp((s-j/78*.30-.005)/.63);
       if(u<=0||u>=1)continue;
       const a=j*2.4,tail=Math.sin(Math.PI*u),spiral=a+u*9+t*.20;
       const destX=2.53+Math.cos(a)*(.30+(j%7)*.075),destY=.86+((j*17)%29)/28*(i===2?.86:1.34);
       const x=T.MathUtils.lerp(this.mouth.x,destX,u)+Math.cos(spiral)*.105*tail;
       const y=T.MathUtils.lerp(this.mouth.y,destY,u)+1.26*tail+.14*Math.sin(spiral)*tail;
       const z=T.MathUtils.lerp(this.mouth.z,-.12+Math.sin(a)*.32,u)+.27*Math.sin(spiral)*tail;
       this.dot(x,y,z,this.tint[i],(2+j%5)*Math.min(1,tail*7));
     }
     const show=ease(.78,1,s);
     if(show>0){
       const local=reduced?.4:c.idle;
       for(let j=0;j<(i===1?40:19);j++){
         const u=(j*.317+local*(i===1?.47:.15))%1,a=j*2.4;
         let x,y,z;
         if(i===0){x=2.33+Math.sin(a)*.80+Math.sin(a+u*5)*u*.30;y=.84+(1-u)*1.34;z=.05+Math.cos(a)*.26;}
         else if(i===1){x=2.50+Math.sin(a)*.76+.07*(1-u);y=.89+(1-u)*1.24;z=-.385;}
         else{x=2.54+Math.sin(a)*1.15;y=.83+.045*Math.sin(a+local);z=Math.cos(a)*.5;}
         this.dot(x,y,z,this.tint[i],show*Math.sin(Math.PI*u)*(i===1?8:5)+.4,i===0?1:i===1?2:0);
       }
     }
   }
   if(c.galaxy>0){
     for(let j=0;j<49;j++){
       const u=j/48,a=u*8+t*.6,b=Math.sin(Math.PI*u);
       this.dot(-2.7+u*5.4,1.77+b*(.89+.22*Math.sin(a*3)),.35+.22*Math.cos(a*3),j%2?violet:white,(2+j%4)*Math.sin(Math.PI*c.galaxy/3.5));
     }
   }
   this.geometry.setDrawRange(0,this.count);
   for(const a of Object.values(this.geometry.attributes))a.needsUpdate=true;
 }
}
