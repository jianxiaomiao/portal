import * as T from 'three';
import {loadModel,dispose} from './assets.js';
import {ease,foldAngle,clamp} from './paper.js';
const TAU=Math.PI*2;
const hingePlan={
  CableL:[0,1,0],CableR:[0,1,0],Reef0:[0,.35,1],Reef1:[.05,.44,1],Reef2:[.06,.39,-1],MoonFold:[.12,.54,1],
  TowerFold:[.16,.76,-1],HouseFold:[.32,.81,-1],HouseBack:[.32,.81,-1],PierFold:[.45,.86,-1],
  EngineFold:[.52,.93,-1],BellFold:[.48,.89,-1],SignalFold:[.23,.68,1]
};
for(let i=0;i<4;i++)hingePlan['Surf'+i]=[.04,.40,-1];
for(let i=0;i<6;i++)hingePlan['Kelp'+i]=[.18,.64,-1];
for(const name of ['Mist0','Mist1'])hingePlan[name]=[.04,.43,1];
for(let i=0;i<7;i++)hingePlan['CoastCut'+i]=i>=5?[.02,.38,1]:[.14,.57,-1];
for(const n of ['Mooring65','Mooring121','Mooring178','StairFold','QuayFold'])hingePlan[n]=[.30,.73,-1];
function glow(node,name){
  let material;node.traverse(o=>{if(!o.isMesh)return;for(const m of [o.material].flat())if(m.name===name)material=m;});return material;
}
function stars(count){
  let seed=519;const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const points=new Float32Array(count*3);
  for(let i=0;i<count;i++){points[i*3]=random()*8.5-4.25;points[i*3+1]=random()*2.7+.6;points[i*3+2]=random()*4-2;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(points,3));
  return new T.Points(g,new T.PointsMaterial({size:.026,color:0xaad5ce,transparent:true,opacity:.62,depthWrite:false}));
}
export function halo(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'#ffedc7');g.addColorStop(.17,'#ffbd6ea0');g.addColorStop(.55,'#ffaa4528');g.addColorStop(1,'#ffad4400');
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvas),transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  sprite.position.z=.065;sprite.scale.setScalar(.98);return sprite;
}
function beam(){
  const geo=new T.ConeGeometry(.49,6.55,36,1,true);geo.translate(0,-3.275,0);geo.rotateZ(Math.PI/2);
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,blending:T.AdditiveBlending,
    uniforms:{strength:{value:0}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;uniform float strength;void main(){float a=pow(v.y,.78)*(.10+.15*pow(sin(v.x*3.14159),8.));gl_FragColor=vec4(1.,.74,.34,a*strength);}'});
  return new T.Mesh(geo,m);
}
export class Lighthouse{
  static async create(prints){return new Lighthouse(await loadModel('lighthouse',prints),prints);}
  constructor(root,prints){
    this.prints=prints;
    this.root=root;this.nodes={};root.traverse(o=>{this.nodes[o.name]=o;});
    this.anchors=Object.keys(hingePlan).map(k=>this.nodes[k]);
    this.filament=glow(this.nodes.LampCore,'Filament');this.panes=glow(this.nodes.Window,'Window insert');
    this.signalMaterial=new T.MeshStandardMaterial({color:0xd9c694,emissive:0xffcc80});
    this.nodes.Response.traverse(o=>{if(o.isMesh){
      // Keep authored materials for disposal, while isolating the response intensity.
      o.userData.signalOriginal=o.material;o.material=this.signalMaterial;
    }});
    this.lensBands=[];
    this.nodes.LampCore.traverse(o=>{
      if(o.isMesh&&o.material.name==='Polished rim'){
        const m=o.material.clone();o.material=m;this.lensBands.push(m);
      }
    });
    this.halo=halo();this.nodes.LampCore.add(this.halo);this.shaft=beam();this.nodes.LampCore.add(this.shaft);
    this.light=new T.PointLight(0xffc67c,0,6);this.nodes.LampCore.add(this.light);this.light.position.z=.18;
    this.guide=halo();this.guide.scale.setScalar(.35);this.guide.position.set(.287,.16,.18);this.nodes.Crank.add(this.guide);
    this.returnLight=halo();this.returnLight.scale.setScalar(.65);this.nodes.Response.add(this.returnLight);
    this.snow=stars(32);root.add(this.snow);
    this.reset();
  }
  reset(){this.angle=0;this.charge=0;this.bellTime=0;this.windowOn=true;this.after=0;this.reply=0;this.dragging=false;}
  turn(delta,sound){
    if(!Number.isFinite(delta)||this.charge===1)return;
    const old=Math.floor(this.angle*7);this.angle+=delta;
    this.charge=clamp(this.charge+Math.abs(delta)/(TAU*2.25));
    if(old!==Math.floor(this.angle*7))sound.tick();

  }
  act(name,sound){
    if(name==='HouseFold'){this.windowOn=!this.windowOn;sound.note(306,.12);}
    if(name==='BellFold'){this.bellTime=1.4;sound.note(738,1.0);sound.note(1102,.53,'sine',.022);}
    if(name==='SignalFold'){this.reply=1.25;sound.note(880,.34);}
  }
  pose(lift){
    for(const [name,[a,b,d]] of Object.entries(hingePlan))this.nodes[name].rotation.x=foldAngle(lift,a,b,d);
    for(const name of ['RoofLink','EaveLinkL','EaveLinkR'])this.nodes[name].rotation.x=-this.nodes.HouseFold.rotation.x;
    this.nodes.QuayDeck.rotation.x=-this.nodes.QuayFold.rotation.x;
    this.nodes.TowerKnee.rotation.x=2*foldAngle(lift,.16,.76);
    this.snow.visible=lift>.86;
    this.snow.material.opacity=.63*ease(.86,1,lift);
  }
  tick(dt,time,lift,reduced,passage){
    const lit=this.charge===1&&!!passage;
    this.after=lit?passage.beat:0;this.bellTime=Math.max(0,this.bellTime-dt);this.reply=Math.max(0,this.reply-dt);
    this.nodes.Crank.rotation.z=this.angle;this.nodes.Idler.rotation.z=-this.angle*1.5;
    this.nodes.PumpRod.position.x=-.50+.064*Math.sin(this.angle*1.5);
    this.nodes.Bell.rotation.z=Math.sin(this.bellTime*18)*this.bellTime*.28;
    const power=.09+this.charge*(lit?3.1:1.75+.45*Math.sin(this.angle*7));
    this.halo.material.opacity=lift*(.018+this.charge*.86);
    this.filament.color.setRGB(.13+.76*this.charge,.09+.54*this.charge,.044+.23*this.charge);
    for(const band of this.lensBands)band.color.setRGB(.12+.75*this.charge,.15+.49*this.charge,.15+.18*this.charge);
    this.signalMaterial.color.setRGB(.075+.73*(lit?ease(1.95,2.45,this.after):0),.12+.50*(lit?ease(1.95,2.45,this.after):0),.15);
    this.filament.emissiveIntensity=power;this.panes.emissiveIntensity=this.windowOn?.85:0;
    this.panes.color.set(this.windowOn?0xffcd88:0x544a3c);
    this.light.intensity=power*1.7*lift;this.shaft.visible=lit&&lift>.97;
    this.shaft.material.uniforms.strength.value=ease(0,.6,this.after);
    const sweep=ease(.25,2.04,this.after);
    this.shaft.rotation.set(0,-.43+.69*sweep,-.045-.168*sweep);
    const hint=passage?.idleHint??0;
    this.guide.material.opacity=passage&&this.charge<1?(.22+.48*hint)*(1-this.charge):0;
    this.returnLight.material.opacity=lit?ease(1.95,2.43,this.after)*(.62+.16*Math.cos(this.after*3)):this.reply*.39;
    if(lift>.99&&!reduced)this.nodes.Kelp1.rotation.x+=Math.sin(time*.89)*.037;
    this.signalMaterial.emissiveIntensity=this.reply>0?this.reply*2:lit?ease(1.95,2.43,this.after)*(1.5+.48*Math.cos(this.after*3)):.025;
    this.snow.position.y=reduced?0:Math.sin(time*.35)*.075;
  }
  dispose(){
    this.nodes.Response.traverse(o=>{if(o.userData.signalOriginal)o.material=o.userData.signalOriginal;});
    this.signalMaterial.dispose();dispose(this.root,this.prints?.values());
  }
}
// The next four spreads are intentionally uninked cutting maquettes.
export class Maquette{
  constructor(index){
    this.root=new T.Group();this.anchors=[];
    const card=new T.MeshStandardMaterial({color:0xe7dcc3,roughness:1,side:T.DoubleSide});
    const edge=new T.MeshStandardMaterial({color:0xbba98b,roughness:.96});
    function part(parent,xy,w,h,x=0,y=0){
      const shape=new T.Shape();xy.forEach(([a,b],i)=>i?shape.lineTo(a*w,b*h):shape.moveTo(a*w,b*h));shape.closePath();
      const o=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.035,bevelEnabled:false}),[card,edge]);o.position.set(x,y,0);o.castShadow=true;o.receiveShadow=true;parent.add(o);
    }
    for(const [i,x] of [-2.05,1.9].entries()){
      const g=new T.Group();g.position.set(x,.465,i?-.7:.18);this.root.add(g);this.anchors.push(g);
      if(index===1){
        if(i){part(g,[[-.48,0],[.48,0],[.48,.78],[.38,.96],[.21,1],[-.25,1],[-.46,.88]],1.3,1.55);
          const slot=new T.Mesh(new T.BoxGeometry(.77,.054,.05),edge);slot.position.set(0,1.07,.05);g.add(slot);}
        else{part(g,[[-.5,0],[.5,0],[.5,.69],[0,1],[-.5,.69]],2,1.37);part(g,[[-.5,1],[0,.18],[.5,1]],1.98,.85,0,.09);}
      }else if(index===2)part(g,[[-.5,0],[.5,0],[.44,.1],[.31,.13],[.31,.69],[.43,.78],[.4,.9],[0,1],[-.4,.9],[-.43,.78],[-.31,.69],[-.31,.13]],1.3,1.95);
      else if(index===3)part(g,[[-.47,0],[.47,0],[.49,.65],[.27,.79],[.25,1],[-.25,1],[-.27,.79],[-.49,.65]],1.2,1.45);
      else part(g,[[-.48,0],[-.08,.5],[-.42,.68],[-.44,.83],[.35,1],[.46,.82],[.11,.56],[.43,0],[.29,0],[0,.39],[-.29,0]],1.8,1.66);
    }
  }
  pose(lift){this.anchors.forEach((g,i)=>g.rotation.x=foldAngle(lift,i*.2,.78+i*.2,i?1:-1));}
  dispose(){dispose(this.root);}
}
