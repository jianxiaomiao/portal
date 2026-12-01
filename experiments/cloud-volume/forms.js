import * as T from 'three'
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'

// Each entry is an ellipsoid in a local 2 × 2 × 2 box. The broad base, vertical
// updraft and side lobes are asymmetric in all three axes.
const profiles = [
  [
    [-.07,-.25,.02,.74,.23,.45],[-.60,-.12,-.025,.29,.28,.35],
    [-.41,.08,-.13,.23,.32,.27],[-.16,.18,-.03,.31,.45,.32],
    [-.17,.49,-.06,.23,.25,.24],[.11,.29,.10,.23,.28,.24],
    [.38,.06,-.08,.28,.37,.31],[.59,-.07,.04,.23,.24,.27],[.73,-.16,-.025,.15,.14,.18],
    [-.47,-.08,.26,.25,.22,.23],[-.22,.03,.29,.22,.25,.23],[.16,-.12,.31,.29,.19,.23],
    [.43,.00,-.28,.20,.21,.19],[-.06,.11,-.30,.24,.28,.20],
  ],
  [
    [.02,-.18,0,.80,.26,.45],[-.49,-.05,-.14,.35,.33,.32],
    [-.18,.15,.08,.37,.40,.41],[.13,.03,-.22,.34,.35,.38],
    [.45,.07,.10,.32,.43,.32],[.69,-.08,.17,.24,.26,.25],
    [-.45,-.05,.27,.23,.23,.24],[.17,-.09,.33,.26,.24,.23],
    [-.24,.36,.04,.23,.24,.22],[.55,.23,.03,.22,.25,.20],
  ],
  [
    [-.04,-.22,.04,.72,.25,.52],[-.48,-.16,.02,.31,.28,.42],
    [-.23,.02,-.17,.32,.37,.35],[.08,.13,-.08,.37,.45,.39],
    [.30,.33,.01,.28,.36,.30],[.46,.06,.16,.27,.30,.30],
    [.18,-.06,.36,.29,.24,.26],[.62,-.18,-.04,.24,.22,.29],
    [.22,.50,-.04,.20,.21,.22],[-.30,-.01,.25,.24,.23,.25],
  ],
]
// Secondary scallops sit on the shoulders and the near/far flanks. Positions
// are specified in depth too, so the top view retains its own silhouette.
profiles[0].push([-.61,-.06,.19,.17,.18,.19],[-.31,.25,.14,.17,.22,.20],[.02,.15,.28,.19,.24,.18],[.24,.07,.21,.18,.19,.20],[.42,.25,-.14,.18,.16,.16],[-.2,.17,-.32,.19,.22,.18])
profiles[1].push([-.41,.12,.19,.23,.29,.25],[-.1,.18,.30,.26,.24,.2],[.22,.15,.24,.22,.20,.2],[.40,.20,-.12,.18,.24,.21],[-.58,.04,-.29,.21,.18,.19])
profiles[2].push([-.41,.07,.12,.21,.22,.23],[-.03,.17,.18,.24,.27,.23],[.28,.33,.19,.20,.21,.2],[.52,.14,-.14,.19,.21,.22],[-.16,.15,-.3,.23,.21,.2])
const N = 48
// Seeded 3-D value noise, sampled only during volume construction.
const side=32, lattice=new Float32Array(side**3)
let seed=3029
for(let i=0;i<lattice.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  lattice[i]=seed/4294967296-.5
}
function noise3(x,y,z){
  const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z)
  x-=a;y-=b;z-=c;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z)
  const at=(i,j,k)=>lattice[((i&31)+32*((j&31)+32*(k&31)))]
  const lerp=(u,v,s)=>u+(v-u)*s
  const row=(j,k)=>lerp(at(a,j,k),at(a+1,j,k),x)
  return lerp(lerp(row(b,c),row(b+1,c),y),lerp(row(b,c+1),row(b+1,c+1),y),z)
}
function field(x,y,z,form) {
  // Domain warp gently folds the joined surfaces. Suppress ridges on the flat underside.
  const px=x+.042*Math.sin(6.8*y+3.1*z+form)*Math.sin(4.7*z-x)
  const py=y+.039*Math.sin(6*x+1.6*z)*Math.cos(5*z+form)
  const pz=z+.040*Math.sin(4.1*x+3*y+form)*Math.cos(5*y)
  let d=2
  for (const [cx,cy,cz,a,b,c] of profiles[form]) {
    const r=(Math.sqrt(((px-cx)/a)**2+((py-cy)/b)**2+((pz-cz)/c)**2)-1)*Math.min(a,b,c)
    const blend=Math.max(.076-Math.abs(d-r),0)
    d=Math.min(d,r)-blend*blend/.304
  }
  const folds=Math.sin(px*16+py*6)*Math.sin(py*14-pz*6)*Math.cos(pz*13+px*3)
  return d+.007*folds+.097*noise3(px*5.7+form*3.3,py*5.2+1.2,pz*5.5)+.024*noise3(px*10.6,py*10.2,pz*11.8)
}
function makeForm(form) {
  const mc=new MarchingCubes(N,undefined,false,false,20000)
  const data=new Uint8Array(N**3*4)
  for(let k=0;k<N;k++)for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const index=i+N*(j+N*k)
    mc.field[index]=-field(2*i/N-1,2*j/N-1,2*k/N-1,form)
  }
  for(let k=1;k<N-1;k++)for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){
    const index=i+N*(j+N*k), f=mc.field
    const nx=f[index-1]-f[index+1],ny=f[index-N]-f[index+N],nz=f[index-N*N]-f[index+N*N]
    const len=Math.hypot(nx,ny,nz)||1
    const density=Math.max(0,Math.min(1,(f[index]+.115)/.31))
    data[4*index]=Math.round(255*density*density*(3-2*density))
    data[4*index+1]=Math.round(127.5*(1+nx/len))
    data[4*index+2]=Math.round(127.5*(1+ny/len))
    data[4*index+3]=Math.round(127.5*(1+nz/len))
  }
  const volume=new T.Data3DTexture(data,N,N,N)
  volume.format=T.RGBAFormat
  volume.minFilter=volume.magFilter=T.LinearFilter
  volume.unpackAlignment=1
  volume.needsUpdate=true
  function shell(isolation){
    mc.isolation=isolation
    mc.update()
    const g=new T.BufferGeometry()
    for(const key of ['position','normal']){
      const a=mc.geometry.getAttribute(key)
      g.setAttribute(key,new T.BufferAttribute(a.array.slice(0,mc.count*3),3))
    }
    g.computeBoundingSphere()
    return g
  }
  const skin=shell(.004),core=shell(.116)
  mc.geometry.dispose()
  mc.material?.dispose()
  return {volume,skin,core}
}
export const forms=profiles.map((_,i)=>makeForm(i))
export const textureBytes=forms.length*N**3*4
export const releaseForms=()=>{for(const f of forms){f.volume.dispose();f.skin.dispose();f.core.dispose()}forms.length=0}

const lighting=`
  uniform highp sampler3D density;
  uniform vec3 sunLocal, sunView;
  uniform float night, air;
  vec3 coord(vec3 p){return p*.5 + vec3(.5+.5/48.);}
  vec3 paint(float direct,float sky,float transmission){
    vec3 shade=mix(vec3(.49,.59,.66),vec3(.105,.16,.25),night);
    vec3 middle=mix(vec3(.81,.845,.84),vec3(.34,.43,.55),night);
    vec3 top=mix(vec3(1.,.966,.875),vec3(.74,.81,.86),night);
    float face=clamp(.005+.68*direct+.27*sky+.10*transmission,0.,1.);
    vec3 tint=mix(shade,middle,smoothstep(.0,.64,face));
    tint=mix(tint,top,smoothstep(.39,.98,face));
    vec3 distant=mix(vec3(.77,.83,.85),vec3(.23,.32,.44),night);
    return pow(mix(tint,distant,air),vec3(2.2));
  }
`
const vertex=`
  varying vec3 p;
  void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`
export const sunlight=new T.Vector3(-18,30,20).normalize()
const uniforms=form=>({
  density:{value:forms[form].volume},sunLocal:{value:new T.Vector3()},sunView:{value:new T.Vector3()},
  night:{value:0}, air:{value:0}, ray:{value:new T.Vector3()},
})
const inverse=new T.Matrix4(),direction=new T.Vector3(),linear=new T.Matrix3()
function bind(mesh,env) {
  mesh.onBeforeRender=(_,__,cam)=>{
    const u=mesh.material.uniforms
    inverse.copy(mesh.matrixWorld).invert()
    linear.setFromMatrix4(inverse)
    u.ray.value.copy(cam.getWorldDirection(direction)).applyMatrix3(linear)
    u.sunLocal.value.copy(sunlight).transformDirection(inverse)
    u.sunView.value.copy(sunlight).transformDirection(cam.matrixWorldInverse)
    u.night.value=env.night
  }
  return mesh
}
export function sculpture(form,env,core=false) {
  const material=new T.ShaderMaterial({
    uniforms:uniforms(form),transparent:true,depthWrite:true,
    vertexShader:'varying vec3 objectNormal;\n'+vertex.replace('p=position;','p=position;objectNormal=normal;'),
    fragmentShader:lighting+`
      varying vec3 p,objectNormal;
      uniform vec3 ray;
      uniform mat3 normalMatrix;
      void main(){
        vec3 n=normalize(normalMatrix*objectNormal);
        float occ=texture(density,coord(p+sunLocal*.29)).r;
        float direct=dot(n,sunView)*.59+.39-.50*occ;
        float feather=smoothstep(.0,.23,abs(dot(n,vec3(0,0,1))));
        gl_FragColor=vec4(paint(direct,clamp(.54+p.y*.65,0.,1.),1.-occ),.57+.43*feather);
        #include <colorspace_fragment>
      }`,
  })
  return bind(new T.Mesh(core?forms[form].core:forms[form].skin,material),env)
}
export function vapor(form,env,box,depth,opacity=1) {
  const u=Object.assign(uniforms(form),{
    opaqueDepth:{value:depth}, targetSize:{value:new T.Vector2()}, clipSpan:{value:1},
    steps:{value:24}, strength:{value:opacity},
  })
  const material=new T.ShaderMaterial({
    uniforms:u,vertexShader:vertex,transparent:true,depthTest:false,depthWrite:false,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    fragmentShader:lighting+`
      varying vec3 p;
      uniform sampler2D opaqueDepth;
      uniform mat3 normalMatrix;
      uniform vec3 ray;
      uniform vec2 targetSize;
      uniform float clipSpan,strength;
      uniform int steps;
      void main(){
        vec3 rd=normalize(ray);
        vec3 nonzero=mix(vec3(.00001),rd,greaterThan(abs(rd),vec3(.00001)));
        vec3 exitDistance=(sign(nonzero)-p)/nonzero;
        float end=min(exitDistance.x,min(exitDistance.y,exitDistance.z));
        float back=texture2D(opaqueDepth,gl_FragCoord.xy/targetSize).r;
        end=min(end,(back-gl_FragCoord.z)*clipSpan*length(ray));
        if(end<=.001)discard;
        float ds=end/float(steps), transmission=1.;
        vec3 sum=vec3(0.);
        for(int i=0;i<40;i++){
          if(i>=steps||transmission<.015)break;
          vec3 pos=p+rd*((float(i)+.5)*ds);
          vec4 sampleField=texture(density,coord(pos));
          if(sampleField.r<.008)continue;
          vec3 norm=normalize(normalMatrix*(sampleField.gba*2.-1.)+vec3(.00001));
          float nearShadow=texture(density,coord(pos+sunLocal*.24)).r;
          float farShadow=texture(density,coord(pos+sunLocal*.54)).r;
          float light=exp(-1.8*nearShadow-.82*farShadow);
          float direct=.19+.58*dot(norm,sunView)+.39*light;
          float alpha=1.-exp(-sampleField.r*ds*11.4*strength);
          sum+=transmission*alpha*paint(direct,clamp(.52+pos.y*.64,0.,1.),light);
          transmission*=1.-alpha;
        }
        if(transmission>.998)discard;
        gl_FragColor=vec4(sum,1.-transmission);
      }`,
  })
  const mesh=bind(new T.Mesh(box,material),env), common=mesh.onBeforeRender
  mesh.onBeforeRender=(renderer,scene,camera)=>{
    common(renderer,scene,camera)
    u.targetSize.value.set(env.volumeWidth,env.volumeHeight)
    u.clipSpan.value=camera.far-camera.near
    u.steps.value=env.steps
  }
  return mesh
}
