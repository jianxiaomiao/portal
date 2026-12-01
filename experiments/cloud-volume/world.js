import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const rim = [
  [-22.9, -13.5], [-22.9, -16.5], [-21.1, -16.5], [-21.1, -20.3],
  [-13.7, -22], [4.2, -22], [6.1, -20.75], [6.1, -16.52], [7.35, -16.52], [7.35, -20.55], [10.2, -21.6], [19.8, -22.1],
  [22.7, -20.1], [23.38, -15.95], [25.04, -12.21],
  [25.55, -7.47], [27.35, -4.98], [27.35, 5.22], [25.63, 6.9],
  [21.26, 6.9], [21.26, 16.43], [3.1, 16.22], [-3.7, 16.14], [-8.8, 14.68], [-17.17, 14.68],
  [-18, 14.35], [-21.55, 14.35], [-24, 11], [-26, 9.8], [-28.4, 4.8],
  [-28, -3.3], [-25, -7.6], [-24, -9.3],
]

// Encode the signed distance once. A metre of shore is about two mask texels.
function shoreDistance() {
  const side = 144, data = new Uint8Array(side * side)
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
    const x = (i + .5) * 72 / side - 36, z = (j + .5) * 72 / side - 36
    let nearest = Infinity, inside = false
    for (let k = 0; k < rim.length; k++) {
      const [a, b] = rim[k], [c, d] = rim[(k + 1) % rim.length]
      const dx = c - a, dz = d - b
      const f = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
      nearest = Math.min(nearest, (x - a - dx * f) ** 2 + (z - b - dz * f) ** 2)
      if ((b > z) !== (d > z) && x < a + dx * (z - b) / dz) inside = !inside
    }
    const signed = Math.sqrt(nearest) * (inside ? -1 : 1)
    data[j * side + i] = Math.round(255 * Math.max(0, Math.min(1, .5 + signed / 16)))
  }
  const map = new T.DataTexture(data, side, side, T.RedFormat)
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

const haze = `
  uniform float night,t;
  float hash(vec2 p){vec3 r=fract(p.xyx*vec3(.1031,.1030,.0973));r+=dot(r,r.yzx+33.33);return fract((r.x+r.y)*r.z);}
  float noise(vec2 p){vec2 s=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(s),hash(s+vec2(1,0)),f.x),mix(hash(s+vec2(0,1)),hash(s+1.),f.x),f.y);}
  vec3 sea(vec2 x){
    vec2 p=(x+vec2(t*.035,-t*.012))*.065;
    p+=vec2(noise(p*.47),noise(p*.59+21.))*1.5;
    float ridge=noise(p*.58)*.57+noise(p*1.23+5.)*.31+noise(p*2.7+11.)*.12;
    vec3 cool=mix(vec3(.65,.76,.82),vec3(.14,.22,.32),night);
    vec3 warm=mix(vec3(.94,.935,.86),vec3(.34,.43,.54),night);
    // Broad wind rows pick up the same upper-left light as the local forms.
    // Two low-frequency scales keep the distant deck quieter than their silhouettes.
    float rolls=sin(p.y*1.7+.52*p.x+3.4*noise(p*.39)+1.8*noise(p*.83));
    float bank=smoothstep(-.79,.73,rolls)*.14;
    return pow(mix(cool,warm,clamp(.83*smoothstep(.14,.86,ridge)+bank,0.,1.)),vec3(2.2));}
`
export function environment(env){
  const triangle=new T.BufferGeometry()
  triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const bounds=shoreDistance()
  const uniforms={night:{value:0},t:{value:0},inv:{value:new T.Matrix4()},camWorld:{value:new T.Matrix4()},coast:{value:bounds},town:{value:false}}
  const sky=new T.Mesh(triangle,new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 screen;void main(){screen=position.xy;gl_Position=vec4(position.xy,.9999,1.);}`,
    fragmentShader:haze+`
      uniform mat4 inv,camWorld;varying vec2 screen;
      void main(){
        vec3 start=(camWorld*inv*vec4(screen,-1.,1.)).xyz;
        vec3 ray=-camWorld[2].xyz;
        float travel=clamp((-5.-start.y)/min(-.0001,ray.y),0.,3000.);
        vec3 p=start+ray*travel;
        vec3 horizontal=mix(vec3(.70,.79,.84),vec3(.18,.26,.37),night);
        vec3 color=mix(pow(horizontal,vec3(2.2)),sea(p.xz),smoothstep(.015,.20,-ray.y)*.94);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`}))
  sky.frustumCulled=false;sky.renderOrder=-999
  sky.onBeforeRender=(_,__,cam)=>{
    uniforms.inv.value.copy(cam.projectionMatrixInverse)
    uniforms.camWorld.value.copy(cam.matrixWorld)
    uniforms.night.value=env.night;uniforms.t.value=env.clock
  }
  const veil=new T.Mesh(new T.PlaneGeometry(180,180),new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`varying vec2 xz;void main(){vec4 w=modelMatrix*vec4(position,1.);xz=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:haze+`
      uniform sampler2D coast;uniform bool town;varying vec2 xz;
      void main(){
        vec2 q=abs(xz)-vec2(5.2,3.5);
        float d=town?(texture2D(coast,xz/72.+.5).r-.5)*16.:length(max(q,0.))+min(max(q.x,q.y),0.);
        float s=town?1.:.37;
        float drift=(noise(xz*.34/s+vec2(t*.006,1.))-.5)*1.45;
        float edge=smoothstep(-1.45,.25,d/s+drift);
        float outer=1.-smoothstep(2.,9.,d/s);
        float local=1.-smoothstep(30.,42.,max(abs(xz.x),abs(xz.y)));
        gl_FragColor=vec4(sea(xz),edge*outer*local);
        #include <colorspace_fragment>
      }`}))
  veil.rotation.x=-Math.PI/2;veil.renderOrder=-2
  return {sky,veil,uniforms,bounds}
}
export function plinth(){
  const slab=new T.Mesh(new RoundedBoxGeometry(10.55,.88,7.12,4,.23),new T.MeshStandardMaterial({color:0xced0b6,roughness:1}))
  slab.position.y=-.44
  const grass=new T.Mesh(new RoundedBoxGeometry(10.44,.16,7.04,4,.075),new T.MeshStandardMaterial({color:0xa5b99a,roughness:1}))
  grass.position.y=.44;slab.add(grass)
  return slab
}
// x, elevation, z, half extents, yaw, density profile. Tall banks alternate
// with low shelves; overlap and gaps vary along the wind direction.
export const layouts={
  single:[[0,.1,0,5.4,3.35,3.65,-.12,0]],
  layers:[[-4.6,-1.4,3.4,5.2,1.7,3.2,.34,1],[1.7,-.55,4.5,2.7,1.9,2.2,-.67,2],
    [1.2,1.65,-1.2,5.6,3.4,3.6,-.28,0],[6.4,.55,-2.8,2.6,1.6,2.2,.87,1],
    [-7.1,2.75,-5.2,3.6,2.15,2.9,-.6,2],[4.2,4.15,-10,4,1.95,3.4,.95,1],[-2.2,-2.5,-1.4,4,1.15,3.6,.52,1]],
  plinth:[[-5,-.33,2.85,3.15,1.55,2.35,-.63,0],[.6,-.47,4.62,2.45,.82,1.6,-.12,1],
    [6.65,.65,-.7,3.45,2.25,2.4,-.65,2],[8.8,-.24,1.95,1.65,.95,1.27,.5,1],
    [-3.4,1.45,-6.7,3.9,2.2,2.45,-.25,1],[-8.3,-.8,-.7,2.15,1.55,2.4,.47,2],
    [2.9,2.25,-12,4.3,2.1,3.3,1.2,0]],
  town:[[-22,.25,13,10,4.6,6.1,-.44,0],[-9,-.2,17.5,7.6,2.4,4.9,.17,1],
    [22.2,1.3,-11,9,5.7,7.1,-.77,2],[29.8,-1.3,0,6.2,3.6,5.7,.53,1],
    [-8.4,1.1,-24,11.4,5.5,6.5,-.12,1],[-32,-1.6,1.6,9,3.7,6.6,.67,2],
    [18.6,-.3,18.9,6.4,2.8,4.8,.35,2],[12.4,3,-39,13.2,5.9,8,.88,0],
    [-41,2,-17,10,4.7,6.7,-.3,1],[44,-.9,12,8.4,4.6,7.8,.25,0]]
}
