import * as T from 'three';
import {getAssetBase} from './asset-base.js';
// Keep the printed recto and verso on the travelling sheet while it occludes the stationary sheets.
export class Stock{
 constructor(binding,leaf){
   this.leaf=leaf;this.inks=[];this.textures=[];
   binding.traverse(o=>{if(o.isMesh)for(const m of [o.material].flat()){
     const side=m.name.match(/sea([01])$/);if(side)this.inks[Number(side[1])]=m;
   }});
   this.textures.push(this.inks.map(m=>m.map));
   for(const plate of ['leaf','clock','archive','stars']){
     this.textures.push([0,1].map(side=>{
       const map=new T.TextureLoader().load(getAssetBase()+'prints/'+plate+side+'.png');
       map.colorSpace=T.SRGBColorSpace;map.flipY=false;return map;
     }));
   }
   for(const m of leaf.material.slice(0,2))m.color.set(0xffffff);
 }
 update(index,turn,left,amount){
   const a=turn?left:index,b=turn?left+1:index;
   // Underlying right plate changes only once the turning leaf covers it.
   const right=turn&&amount<.001?a:b,leftPage=turn&&amount>.999?b:a;
   const maps=[this.textures[leftPage][0],this.textures[right][1],this.textures[a][1],this.textures[b][0]];
   const mats=[...this.inks,...this.leaf.material.slice(0,2)];
   for(let i=0;i<4;i++)if(mats[i].map!==maps[i]){mats[i].map=maps[i];mats[i].needsUpdate=true;}
 }
}
