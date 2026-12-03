import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {getAssetBase} from './asset-base.js';
const loader=new GLTFLoader();
export async function loadModel(file,prints){
  const reader=prints?.size?new GLTFLoader().register(()=>({
    name:'ReaderPrints',loadTexture:index=>prints.has(index)?Promise.resolve(prints.get(index)):null
  })):loader;
  const {scene,parser}=await reader.loadAsync(getAssetBase()+'models/'+file+'.glb');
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
