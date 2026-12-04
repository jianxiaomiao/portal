import {
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from 'three'
import type { Climate } from '../climate'

// One billboard pool. Static seeds stay on the GPU for the lifetime of this living layer.
export class WeatherParticles {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>
  private flue = new Vector3()
  constructor(
    private climate: Climate,
    compact: boolean,
    private roof: Object3D,
  ) {
    const counts = compact ? [260, 150, 44, 44, 26, 50] : [680, 360, 92, 92, 54, 75]
    const seeds: number[] = [],
      kinds: number[] = [],
      origins: number[] = []
    let randomState = 98263
    const random = () => (randomState = (Math.imul(1664525, randomState) + 1013904223) >>> 0) / 4294967296
    const chimneys = [
      [-14.827, 3.805, -20.02],
      [-11.372, 3.955, -20.02],
      [-7.913, 3.715, -20.02],
      [-4.541, 3.895, -20.02],
    ]
    for (const [kind, count] of counts.entries())
      for (let i = 0; i < count; i++) {
        const a = random(),
          b = random(),
          c = random(),
          d = random()
        seeds.push(a, b, c, d)
        kinds.push(kind)
        if (kind === 5) origins.push(...(i % 5 === 4 ? [0, -1, 0] : chimneys[i % 5]))
        else if (kind === 4) origins.push(-24 + a * 6, 0.5 + b * 1.7, -9 + c * 20)
        else origins.push((a - 0.5) * 54, 0.18, (b - 0.5) * 41 - 1.8)
      }
    const quad = new PlaneGeometry(),
      geo = new InstancedBufferGeometry()
    geo.index = quad.index
    geo.setAttribute('position', quad.getAttribute('position'))
    geo.setAttribute('seed', new InstancedBufferAttribute(new Float32Array(seeds), 4))
    geo.setAttribute('family', new InstancedBufferAttribute(new Float32Array(kinds), 1))
    geo.setAttribute('origin', new InstancedBufferAttribute(new Float32Array(origins), 3))
    geo.instanceCount = kinds.length
    const material = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        opaqueDepth: { value: null },
        cloudMist: { value: null },
        clock: climate.time,
        season: climate.season,
        weather: climate.weather,
        light: climate.light,
        uWind: climate.wind,
        flue: { value: this.flue },
        roofVisible: { value: 1 },
      },
      vertexShader: `attribute vec4 seed; attribute vec3 origin; attribute float family;
        uniform float clock,roofVisible; uniform vec4 season,weather,light; uniform vec2 uWind; uniform vec3 flue;
        varying vec2 uv0; varying float kind,alpha,height; varying vec3 paint;
        void main(){
          kind=family; uv0=position.xy*2.; vec3 p=origin; vec2 size; float spin=0.;
          float still=1.-max(weather.x,weather.y)*.92;
          float a=seed.x,b=seed.y,c=seed.z,d=seed.w;
          float age; float fade=1.;
          if(kind<.5){
            alpha=weather.x*.55; age=fract(clock*(.67+c*.22)+d); p.y+=(1.-age)*12.;
            p.xz+=uWind*(age*2.6-1.);
            size=vec2(.03,.52+.30*c); paint=vec3(.52,.63,.65);
          }else if(kind<1.5){
            alpha=weather.y*.83; age=fract(clock*(.083+c*.06)+d); p.y+=(1.-age)*11.;
            p.xz+=vec2(sin(clock*.7+d*24.),cos(clock*.51+c*21.))*.27+uWind*age*4.;
            size=vec2(.073+.095*c); paint=vec3(.90,.91,.85);
          }else if(kind<3.5){
            bool petal=kind<2.5; alpha=(petal?season.x:season.z)*still*.90;
            age=fract(clock*(.11+c*.07)+d); p.y+=(1.-age)*(3.7+3.*a);
            p.xz+=vec2(sin(age*9.+d*19.),cos(age*6.+a*12.))*.53+uWind*age*4.;
            spin=age*8.+a*6.28; size=vec2(.12+.08*b,.18+.13*c)*(petal?.8:1.);
            size.x*=.4+.6*abs(sin(spin));paint=petal?mix(vec3(.75,.40,.43),vec3(.96,.76,.73),a):mix(vec3(.46,.18,.075),vec3(.77,.46,.18),a);
          }else if(kind<4.5){
            age=fract(clock*.12+d); alpha=season.y*light.z*still*(.45+.45*sin(clock*1.8+a*16.));
            p+=vec3(sin(clock*.45+d*16.)*.59,sin(clock*.7+b*16.)*.32,cos(clock*.35+a*16.)*.64);
            size=vec2(.17+.09*d);paint=vec3(1.3,1.01,.47);
          }else{
            alpha=max(season.w,(season.x*.40+season.z*.65)*light.z)*.38;
            if(p.y<0.){p=flue;alpha*=roofVisible;}
            age=fract(clock*(.23+.04*c)+d);p.y+=age*(1.65+.48*b);
            p.xz+=age*age*(vec2(.33,-.13)+uWind*1.75)+age*.14*vec2(sin(age*5.+a*5.),cos(age*6.+a*5.));
            size=vec2(.20+.64*age,.30+.75*age);paint=mix(vec3(.53,.58,.60),vec3(.67,.74,.77),light.z);
          }
          if(kind<3.5 || kind>4.5) fade=smoothstep(0.,.10,age)*(1.-smoothstep(.74,1.,age));
          height=p.y; alpha*=fade;
          if(alpha<.002){gl_Position=vec4(2.,2.,2.,1.);return;}
          vec4 eye=viewMatrix*vec4(p,1.); vec2 corner=position.xy*size;
          if(kind<.5){vec3 fall=mat3(viewMatrix)*vec3(-uWind.x*.22,1.,-uWind.y*.22);spin=atan(-fall.x,fall.y);}
          eye.xy+=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*corner;
          gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader: `varying vec2 uv0; varying float kind,alpha,height; varying vec3 paint;
        uniform sampler2D opaqueDepth,cloudMist;
        void main(){float r=dot(uv0,uv0);float edge=1.-smoothstep(.50,1.,r);
          if(kind>3.5)edge=pow(max(0.,1.-r),2.);
          if(edge*alpha<.003)discard;
          vec2 screen=gl_FragCoord.xy/vec2(textureSize(opaqueDepth,0));
          if(gl_FragCoord.z>texture2D(opaqueDepth,screen).r+.000001)discard;
          float lowMist=texture2D(cloudMist,screen).a*(1.-smoothstep(.3,2.7,height));
          gl_FragColor=vec4(paint,edge*alpha*(1.-.56*lowMist));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    this.mesh = new Mesh(geo, material)
    this.mesh.name = 'Weather.Particles'
    this.mesh.layers.set(1)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 5
    this.update(false)
  }
  update(interior: boolean) {
    const { season, weather, light } = this.climate
    this.mesh.visible =
      !interior &&
      weather.value.x +
        weather.value.y +
        season.value.x +
        season.value.z +
        season.value.w +
        season.value.y * light.value.z >
        0.001
    if (!this.mesh.visible) return
    this.roof.localToWorld(this.flue.set(2.11, 2.34, -0.86))
    this.mesh.material.uniforms.roofVisible.value = +this.roof.visible
  }
  dispose() {
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
