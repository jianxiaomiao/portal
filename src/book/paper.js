import * as T from 'three';

export const clamp = n => Math.max(0, Math.min(1,n));
export function ease(start,end,value) {
  const n=clamp((value-start)/(end-start));
  return n*n*(3-2*n);
}
// Integrate tangent vectors along an inextensible sheet, with two skins and a fore edge.
export class Leaf extends T.Mesh {
  constructor() {
    const count=48, geometry=new T.BufferGeometry(), indices=[];
    const positions=new Float32Array((count+1)*4*3);
    for(const [material,pairs] of [[0,[[0,1]]],[1,[[3,2]]],[2,[[2,0],[1,3]]]]){
      const start=indices.length;
      for(let i=0;i<count;i++){
        const a=i*4;
        for(const [u,v] of pairs)indices.push(a+u,a+v,a+4+u,a+v,a+4+v,a+4+u);
      }
      if(material===2)indices.push(count*4,count*4+2,count*4+1,count*4+2,count*4+3,count*4+1);
      geometry.addGroup(start,indices.length-start,material);
    }
    geometry.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
    const uv=new Float32Array((count+1)*8);
    for(let i=0;i<=count;i++)for(let k=0;k<4;k++){uv[i*8+k*2]=k>=2?1-i/count:i/count;uv[i*8+k*2+1]=k%2?1:0;}
    geometry.setAttribute('uv',new T.BufferAttribute(uv,2));geometry.setIndex(indices);
    const surface=new T.MeshStandardMaterial({color:0xe8ddc4,roughness:.95,side:T.DoubleSide});
    super(geometry,[surface,surface.clone(),surface.clone()]);
    this.curve=[];this.count=count;this.frustumCulled=false;this.receiveShadow=true;this.setTurn(0);
  }
  setTurn(t){
    if(t===this.progress)return;
    this.progress=t;
    const p=this.geometry.attributes.position;
    let x=0,y=.445;
    for(let i=0;i<=this.count;i++){
      const s=i/this.count;
      const angle=Math.PI*t+Math.sin(Math.PI*t)*.57*(1-2*s);
      if(i){x+=4.88/this.count*Math.cos(angle);y+=4.88/this.count*Math.sin(angle);}
      this.curve[i]=[x,y,angle];
      for(let k=0;k<4;k++){
        const offset=k>=2?-.016:.016;
        p.setXYZ(i*4+k,x-offset*Math.sin(angle),y+offset*Math.cos(angle),k%2?3.02:-3.02);
      }
    }
    p.needsUpdate=true;this.geometry.computeVertexNormals();
  }
}
export function foldAngle(progress, start,end,direction=1){
  return direction*(1-ease(start,end,progress))*Math.PI/2;
}
export function poseAt(cursor){
  // 0 = front cover closed, 1..5 = chapters 1..5, 6 = back cover closed (folding right side over left).
  if(cursor<=1)return {cover:1-ease(0,.53,cursor),backCover:0,page:0,index:0,lift:ease(.49,1,cursor)};
  if(cursor>=5){
    const t=clamp(cursor-5);
    return {
      cover:0,
      backCover:ease(.40,1,t),
      page:ease(.40,1,t),
      index:4,
      lift:1-ease(0,.38,t),
    };
  }
  const left=Math.min(3,Math.floor(cursor)-1), t=cursor-(left+1);
  return {cover:0,backCover:0,page:ease(.30,.69,t),index:t<.5?left:left+1,
    lift:t<.5?1-ease(0,.29,t):ease(.70,1,t)};
}
