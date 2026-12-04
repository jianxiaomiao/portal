import { Color, Vector3, type HemisphereLight, type DirectionalLight, type Scene, type MeshStandardMaterial, type WebGLRenderer } from 'three'
import { seasonalSurface } from './seasonalSurface'
import { lampShader, type Climate } from './climate'
import type { Registry } from './model'
import type { WorldSnapshot } from '../worldState'
export type Theme = WorldSnapshot['timeOfDay']

const tones = {
  sky: ['#fffbef','#efd7c0','#a9c3ee'].map(c => new Color(c)),
  land: ['#9b9883','#928674','#596d7a'].map(c => new Color(c)),
  sun: ['#ffedcf','#f2c49d','#bad2ff'].map(c => new Color(c)),
  background: ['#e9e7dc','#c8b7aa','#192b3c'].map(c => new Color(c)),
}
export class Atmosphere {
  readonly festivalTint = new Vector3()
  get night() { return this.climate.night }
  get time() { return this.climate.time }
  theme: Theme
  constructor(private scene: Scene, private sky: HemisphereLight, private sun: DirectionalLight,
    private renderer: WebGLRenderer, readonly climate: Climate, theme: Theme) {
    this.theme = theme
    this.lightScene()
  }

  private lightScene() {
    const {x: day, y: dusk, z: night} = this.climate.light.value
    const {x: spring, z: autumn, w: winter} = this.climate.season.value
    const {x: rain, z: fog} = this.climate.weather.value
    function tint(out: Color, [a,b,c]: Color[]) {
      out.setRGB(a.r*day+b.r*dusk+c.r*night,a.g*day+b.g*dusk+c.g*night,a.b*day+b.b*dusk+c.b*night)
    }
    tint(this.sun.color, tones.sun)
    tint(this.sky.color, tones.sky)
    tint(this.sky.groundColor, tones.land)
    tint(this.scene.background as Color, tones.background)
    this.sun.color.r *= 1+.065*autumn-.085*winter
    this.sun.color.b *= 1+.13*winter-.10*autumn
    this.sky.color.g *= 1+.024*spring
    const offset = this.festivalTint
    this.sun.color.r *= 1 + offset.x
    this.sun.color.g *= 1 + offset.y
    this.sun.color.b *= 1 + offset.z
    this.sky.color.r *= 1 + offset.x * .55
    this.sky.color.g *= 1 + offset.y * .55
    this.sky.color.b *= 1 + offset.z * .55
    this.sky.intensity = (.82*day+.68*dusk+.50*night)*(1+.10*fog)
    this.sun.intensity = (2.85*day+1.65*dusk+.52*night)*(1-.25*rain-.21*fog)
    this.scene.environmentIntensity = .34*day+.22*dusk+.10*night
    this.renderer.toneMappingExposure = .91*day+.86*dusk+.81*night
  }

  finish(index: Registry) {
    const materials = new Set<MeshStandardMaterial>()
    for (const mesh of index.surfaces)
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material])
        if ('isMeshStandardMaterial' in material) materials.add(material as MeshStandardMaterial)
    const roughness: Record<string,number> = {
      'MAT.wood':.69,'MAT.walnut':.57,'MAT.chalk':.84,'MAT.road':.94,
      'MAT.zinc':.32,'MAT.glass':.24,'MAT.paleglass':.28
    }
    for (const material of materials) {
      seasonalSurface(material, this.climate)
      if (roughness[material.name]) material.roughness = roughness[material.name]
      const garden = material.name === 'Garden • painted enamel and foliage'
      const pane = ['MAT.glass','MAT.paleglass','MAT.clear','MAT.windowlit'].includes(material.name)
      // MotionDirector owns emissive intensities on racks, scan gates and plaza rings.
      if (!garden && !pane && !['MAT.wood','MAT.walnut','MAT.chalk','MAT.lamp','MAT.steel','MAT.paper','MAT.pavement','MAT.brass','MAT.post','MAT.zinc'].includes(material.name)) continue
      const base = material.onBeforeCompile
      const key = material.customProgramCacheKey()
      const { night, time } = this
      const cvLamp=this.climate.lamps
      material.customProgramCacheKey = () => key + '-atmosphere-' + (garden?'garden':pane?'pane':'surface')
      material.onBeforeCompile = function(shader,renderer) {
        base.call(this,shader,renderer)
        Object.assign(shader.uniforms,{cvNight:night,cvTime:time,cvLamp})
        shader.vertexShader = 'varying vec3 cvWorld; uniform float cvTime;\n' + shader.vertexShader.replace('#include <project_vertex>', `
          cvWorld=(modelMatrix*vec4(transformed,1.)).xyz;
          ${garden ? `if(cvWorld.x < -15. && cvWorld.y > 1.1 && color.g > 1.12*color.r && color.g > 1.45*color.b) {
            transformed.x+=.022*smoothstep(1.1,3.1,cvWorld.y)*sin(cvTime*.81+cvWorld.z*.72);
          }` : ''}
          #include <project_vertex>`)
        shader.fragmentShader = lampShader + 'varying vec3 cvWorld; uniform float cvNight; uniform float cvTime;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
          ${garden ? `
            if(cvWorld.x < -18. && cvWorld.x > -24.1 && abs(cvWorld.y+.22)<.016) {
              float streak=pow(.5+.5*sin(cvWorld.z*9.+1.4*sin(cvWorld.x*3.+cvTime*.36)+cvTime*.65),15.);
              streak*=smoothstep(-.16,.83,sin(cvWorld.z*2.4-cvWorld.x*2.+cvTime*.22))*.60;
              outgoingLight=mix(outgoingLight,vec3(.04,.16,.16),.20)+vec3(.032,.063,.066)*streak;
              float reflection=exp(-.6*abs(cvWorld.z+7.14)-.28*abs(cvWorld.x+18.54));
              outgoingLight+=cvNight*streak*reflection*vec3(.55,.26,.066);
            }
            if(cvNight>.001) {
            if(cvWorld.z < -17.9 && cvWorld.z > -18.3 && cvWorld.y>.78 && cvWorld.y<1.61 && distance(vColor.rgb,vec3(.133,.205,.202))<.013){
              float lit=.55+.35*cos(floor(cvWorld.x*1.1)*2.);
              outgoingLight+=lampAt(cvWorld.x)*lit*vec3(1.1,.55,.17);
            }
            if(cvWorld.y>1.84 && cvWorld.y<2.26 && distance(vColor.rgb,vec3(.776,.578,.283))<.018)
              outgoingLight+=lampAt(cvWorld.x)*vec3(1.35,.71,.24);
            float pool=exp(-.70*distance(cvWorld.xz,vec2(24.72,-3.46)))+exp(-.70*distance(cvWorld.xz,vec2(24.34,2.64)))+
              exp(-1.1*distance(cvWorld.xz,vec2(-18.54,-7.14)))+exp(-1.1*distance(cvWorld.xz,vec2(21.86,5.90)))+
              exp(-1.1*distance(cvWorld.xz,vec2(5.07,-17.02)));
            outgoingLight+=lampAt(cvWorld.x)*pool*diffuseColor.rgb*vec3(.95,.45,.14);
            }
          ` : `
            ${material.name==='MAT.lamp' ? 'if(cvWorld.y>2.19 && cvWorld.y<2.45) outgoingLight+=lampAt(cvWorld.x)*vec3(.68,.32,.10);' : ''}
            // The interior pools follow actual studio, post office and workshop locations.
            if(cvNight>.001) {
            float interior=exp(-.24*dot(cvWorld.xz-vec2(11.3,5.7),cvWorld.xz-vec2(11.3,5.7)))+
              exp(-.18*dot(cvWorld.xz-vec2(10.5,-6.4),cvWorld.xz-vec2(10.5,-6.4)))+
              exp(-.31*dot(cvWorld.xz-vec2(-10.6,7.45),cvWorld.xz-vec2(-10.6,7.45)));
            outgoingLight+=cvNight*interior*diffuseColor.rgb*vec3(1.08,.49,.15);
            if(cvWorld.y>5.85 && distance(cvWorld.xz,vec2(-13.42,4.75))<.25)
              outgoingLight+=cvNight*vec3(.12,.54,.65);
            ${pane ? `if(abs(cvWorld.x)>5. && abs(cvWorld.x)<18. && cvWorld.y>.75 && cvWorld.y<5.) {
              outgoingLight+=cvNight*mix(vec3(.96,.49,.17),vec3(.32,.20,.09),smoothstep(3.35,4.8,cvWorld.y));
              diffuseColor.a=mix(diffuseColor.a,max(diffuseColor.a,.46),cvNight);
            }` : ''}
            }
          `}
          #include <opaque_fragment>`)
      }
      material.needsUpdate = true
    }
  }

  step(seconds: number, active: boolean) {
    this.climate.step(seconds, active)
    this.lightScene()
  }
}
