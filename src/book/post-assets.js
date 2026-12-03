import {getAssetBase} from './asset-base.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {dispose} from './assets.js';

// The two adjacent chapters share a reading interval. Only the compressed source
// and its immutable print survive a chapter disposal. Closing releases both.
export class PostAssets {
 async prepare(renderer,pages){
   if(this.ink)return;
   const url=getAssetBase()+'models/post-office.glb';
   const response=await fetch(url);
   if(!response.ok)throw Error('无法载入邮局印版');
   const bytes=await response.arrayBuffer();
   const {scene}=await new GLTFLoader().parseAsync(bytes,'');
   let ink;scene.traverse(o=>{if(!ink&&o.material?.map)ink=o.material.map;});
   if(!ink){dispose(scene);throw Error('邮局印版缺失');}
   dispose(scene,[ink]);
   this.bytes=bytes;this.ink=ink;
   this.loader=new GLTFLoader().register(parser=>({
     name:'PostalEngravings',
     loadTexture:index=>parser.json.images[parser.json.textures[index].source]?.name==='engravings'?Promise.resolve(ink):null
   }));
   for(const map of [ink,...pages])if(map.image)renderer.initTexture(map);
 }
 async instantiate(){
   const {scene}=await this.loader.parseAsync(this.bytes,'');
   scene.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
   return scene;
 }
 close(){this.ink?.dispose();this.ink?.image?.close?.();this.ink=this.bytes=this.loader=null;}
}
