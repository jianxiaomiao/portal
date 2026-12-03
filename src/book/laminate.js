import * as T from 'three';
// When shut, the paper cuttings lie against a curved leaf. A tangent-only rigid
// transform lets wide cuttings poke through the verso. Bend each glued vertex
// by its own arc distance, keeping the thin stack on its printed face.
const point=new T.Vector3();
const sheets=new WeakMap();
export function unbend(anchor){
 const items=sheets.get(anchor);if(!items)return;
 for(const item of items){item.mesh.geometry=item.original;item.buffer.dispose();}
 sheets.delete(anchor);
}
export function bend(anchor,leaf,verso){
 let items=sheets.get(anchor);
 if(!items){
   anchor.updateWorldMatrix(true,true);items=[];
   anchor.traverse(mesh=>{
     if(!mesh.isMesh||!mesh.visible)return;
     const original=mesh.geometry,buffer=original.clone(),position=original.attributes.position;
     const rest=new Float32Array(position.count*3),inverse=mesh.matrixWorld.clone().invert();
     for(let j=0;j<position.count;j++)point.fromBufferAttribute(position,j).applyMatrix4(mesh.matrixWorld).toArray(rest,3*j);
     mesh.geometry=buffer;items.push({mesh,original,buffer,inverse,rest});
   });
   sheets.set(anchor,items);
 }
 for(const {buffer,inverse,rest} of items){
   const positions=buffer.attributes.position;
   for(let j=0;j<positions.count;j++){
     const x=rest[3*j],s=Math.min(leaf.count-1e-5,Math.abs(x)*leaf.count/4.88);
     const i=Math.floor(s),f=s-i,a=leaf.curve[i],b=leaf.curve[i+1];
     const theta=a[2]+(b[2]-a[2])*f-(verso?Math.PI:0);
     const height=Math.max(.024,rest[3*j+1]-.445);
     point.set(a[0]+(b[0]-a[0])*f-Math.sin(theta)*height,a[1]+(b[1]-a[1])*f+Math.cos(theta)*height,rest[3*j+2]).applyMatrix4(inverse);
     positions.setXYZ(j,point.x,point.y,point.z);
   }
   positions.needsUpdate=true;buffer.computeVertexNormals();buffer.computeBoundingSphere();
 }
}

// Inspect the actual temporary buffers while the reader is turning a leaf.
export function bendingSample(anchor){
 const items=sheets.get(anchor);if(!items)return null;
 let count=0,crossings=0,overhang=0,height=0,displacement=0;
 const side=Math.sign(anchor.userData.glued?.x??anchor.position.x);
 for(const {mesh,buffer,rest} of items){
   const pos=buffer.attributes.position;
   for(let i=0;i<pos.count;i++){
     const x=rest[3*i],y=rest[3*i+1],z=rest[3*i+2];
     if(side*x<-.001)crossings++;overhang=Math.max(overhang,Math.abs(x)-4.88,Math.abs(z)-3.02);
     height=Math.max(height,y-.445);point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
     displacement=Math.max(displacement,Math.hypot(point.x-x,point.y-y,point.z-z));count++;
   }
 }
 return {name:anchor.name,count,crossings,overhang,height,displacement};
}
