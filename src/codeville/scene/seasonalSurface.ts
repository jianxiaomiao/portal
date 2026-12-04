import type { MeshStandardMaterial } from 'three'
import type { Climate } from './climate'

// Garden batches share one vertex-painted material for foliage, buildings and roads.
export function seasonalSurface(material: MeshStandardMaterial, climate: Climate, crops = false) {
  const garden = material.name === 'Garden • painted enamel and foliage'
  const leaf = /^MAT\.(pine|leaflight|leaf|lawn|bud|olive)$/.test(material.name)
  const ground = /^MAT\.(road|pavement|tile|lawn|soil)$/.test(material.name)
  const roof = /^MAT\.(roof|zinc|slate|wood|walnut|chalk|rust|copper|post|steel|nexus|sage)$/.test(
    material.name,
  )
  if (!garden && !leaf && !ground && !roof && !crops) return
  const previous = material.onBeforeCompile,
    key = material.customProgramCacheKey()
  const windMask =
    crops || leaf ? '1.' : garden ? 'step(color.r*1.045,color.g)*step(color.b*1.38,color.g)' : '0.'
  material.customProgramCacheKey = () => key + '-season-' + [garden, leaf, ground, roof, crops].join('')
  material.onBeforeCompile = function (shader, renderer) {
    previous.call(this, shader, renderer)
    Object.assign(shader.uniforms, {
      cvSeason: climate.season,
      cvWeather: climate.weather,
      snowCover: climate.snowCover,
      uWind: climate.wind,
      climateTime: climate.time,
    })
    shader.vertexShader =
      `varying vec3 seasonPosition;
      varying float seasonUp, leafMask;
      uniform vec2 uWind; uniform float climateTime;\n` +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      vec4 seasonLocal=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      seasonLocal=instanceMatrix*seasonLocal;
      #endif
      seasonPosition=(modelMatrix*seasonLocal).xyz;
      seasonUp=dot(inverseTransformDirection(transformedNormal,viewMatrix),vec3(0.,1.,0.));
      leafMask=${windMask};
      float flex=leafMask*smoothstep(.3,2.5,seasonPosition.y);
      transformed.xz+=uWind*flex*.115*sin(climateTime*1.85+dot(seasonPosition.xz,vec2(.71,.34)));
      #include <project_vertex>`,
      )
    const wet = garden
      ? 'step(.025,seasonPosition.y)*(1.-step(.235,seasonPosition.y))*step(.8,seasonUp)*(1.-smoothstep(.045,.13,abs(vColor.r-vColor.g)))'
      : ground && !leaf
        ? 'step(.75,seasonUp)'
        : '0.'
    shader.fragmentShader =
      `uniform vec4 cvSeason,cvWeather; uniform float snowCover;
      varying vec3 seasonPosition; varying float seasonUp,leafMask;\n` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        float grain=.5+.5*sin(seasonPosition.x*.88+sin(seasonPosition.z*.75)*2.+seasonPosition.z*.45);
        float value=dot(diffuseColor.rgb,vec3(.26,.61,.13));
        float blossom=smoothstep(.58,.80,grain)*smoothstep(.85,2.25,seasonPosition.y);
        vec3 spring=mix(vec3(.66,1.14,.52),vec3(1.67,.93,1.02),blossom);
        vec3 autumn=mix(vec3(1.27,.48,.27),vec3(1.68,1.01,.38),grain);
        vec3 foliage=value*(spring*cvSeason.x+autumn*cvSeason.z+mix(vec3(.47,.71,.61),vec3(.85,.91,.84),grain)*cvSeason.w)
                     +diffuseColor.rgb*vec3(.91,1.02,.91)*cvSeason.y;
        diffuseColor.rgb=mix(diffuseColor.rgb,foliage,leafMask);
        float road=${wet};
        float wet=road*cvWeather.x;
        diffuseColor.rgb*=1.-.23*wet;
        float catchment=${roof ? 'smoothstep(2.45,3.4,seasonPosition.y)' : '1.'};
        float cap=smoothstep(.32,.83,seasonUp)*snowCover*catchment*step(-.02,seasonPosition.y)*(.80+.18*grain)*(1.-.49*road);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.82,.79),cap);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.19,wet);',
        )
  }
  material.needsUpdate = true
}
