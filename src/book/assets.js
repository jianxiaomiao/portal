import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {getAssetBase} from './asset-base.js';
// Keep only compressed source bytes; chapter instances own their GPU resources.
const sources=new Map();
export function modelBytes(file){
  const url=getAssetBase()+'models/'+file+'.glb';
  if(!sources.has(url)){
    const request=fetch(url).then(response=>{
      if(!response.ok)throw Error('绘本模型暂不可用 '+file);
      return response.arrayBuffer();
    }).catch(error=>{if(sources.get(url)===request)sources.delete(url);throw error;});
    sources.set(url,request);
  }
  return sources.get(url);
}
export function clearModelBytes(){sources.clear();}
const loader=new GLTFLoader();
export async function loadModel(file,prints){
  const reader=prints?.size?new GLTFLoader().register(()=>({
    name:'ReaderPrints',loadTexture:index=>prints.has(index)?Promise.resolve(prints.get(index)):null
  })):loader;
  const {scene,parser}=await reader.parseAsync(await modelBytes(file),'');
  if(prints)for(const [texture,ref] of parser.associations){
    if(texture.isTexture&&ref.textures!==undefined)prints.set(ref.textures,texture);
  }
  scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  return scene;
}
export function dispose(root,retainedTextures){
  const resources=new Set(),retained=new Set(retainedTextures);
  const images=new Set([...retained].map(t=>t.image));
  root.traverse(o=>{
    if(o.geometry)resources.add(o.geometry);
    for(const m of [o.material].flat().filter(Boolean)){
      resources.add(m);for(const t of Object.values(m))if(t?.isTexture&&!retained.has(t))resources.add(t);
    }
  });
  root.removeFromParent();for(const resource of resources){resource.dispose();if(resource.isTexture&&!images.has(resource.image))resource.source?.data?.close?.();}
}
