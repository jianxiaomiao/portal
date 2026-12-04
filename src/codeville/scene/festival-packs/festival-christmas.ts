import { FestivalKit, Parts } from './shared-kit'

const needles = ['#516759', '#607a67', '#738674', '#829481'],
  wire = '#8c8065'
const lights = ['#f3d8a2', '#dfb37c', '#eee2bc']

export function decorate(kit: FestivalKit) {
  kit.paint.onBeforeCompile = (shader) => {
    shader.uniforms.firSnow = kit.context.snowCover
    shader.fragmentShader =
      'uniform float firSnow;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float green=step(vColor.r*1.14,vColor.g)*step(vColor.b*1.09,vColor.g);
      vec3 worldUpView=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
      float cap=smoothstep(.42,.86,dot(normalize(vNormal),worldUpView));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.75,.69),green*cap*.67*firSnow);`,
      )
  }
  kit.mount('SOCKET_PLAZA_CENTER', (node) => {
    const p = new Parts()
    p.turn([0, 0.25, 0], 0.53, 0.62, 0.5, '#8b7257', 10)
    p.turn([0, 0.59, 0], 0.21, 0.3, 0.68, '#725c4a', 9)
    // Overlapping branch whorls give the fir an uneven outline in both overhead and street views.
    for (let tier = 0; tier < 5; tier++) {
      const radius = 1.42 - tier * 0.235,
        base = 0.58 + tier * 0.58,
        height = 1.3 - tier * 0.075
      p.turn([0, base + height / 2, 0], 0.035, radius * 0.88, height, needles[tier % 3], 14)
      const count = 11 - tier
      for (let j = 0; j < count; j++) {
        const a = (j * Math.PI * 2) / count + tier * 0.91
        const x = Math.cos(a) * radius * 0.57,
          z = Math.sin(a) * radius * 0.57
        p.turn(
          [x, base + height * 0.25 + 0.07 * Math.sin(j * 2.3), z],
          0.026,
          radius * 0.48,
          height * 0.72,
          needles[(j + tier) % 4],
          8,
        )
      }
    }
    const spot = (u: number): [number, number, number] => {
      const a = u * Math.PI * 2 * 4.2 + 0.4,
        r = 1.47 * (1 - u) + 0.15 * u
      return [Math.cos(a) * r, 0.83 + u * 2.93, Math.sin(a) * r]
    }
    for (let i = 0; i < 96; i++) {
      const a = spot(i / 96),
        b = spot((i + 1) / 96)
      p.rod(a, b, 0.019, wire)
      if (i % 2 === 0) p.oval(a, [0.113, 0.135, 0.113], lights[(i / 2) % 3], 'light')
      if (i % 11 === 0) p.oval([a[0], a[1] - 0.12, a[2]], [0.16, 0.19, 0.16], '#ae7767')
    }
    p.turn([0, 3.88, 0], 0.035, 0.047, 0.38, '#af966d')
    p.star([0, 4.13, 0], 0.37, '#f0cc88')
    p.star([0, 4.13, -0.044], 0.28, '#b59b64', 'paint')
    p.build(kit, node)
  })
  kit.mount('SOCKET_EAVES_LIGHTS', (node, span) => {
    const p = new Parts(),
      count = 10
    const at = (i: number): [number, number, number] => [
      span * (i / count - 0.5),
      -0.045 - 0.13 * Math.sin((Math.PI * i) / count),
      0.015,
    ]
    for (let i = 0; i < count; i++) {
      p.rod(at(i), at(i + 1), 0.014, wire)
      const [x, y, z] = at(i + 0.5)
      if (i % 3 === 1) p.star([x, y - 0.062, z], 0.097, lights[i % 3])
      else p.oval([x, y - 0.036, z], [0.082, 0.105, 0.082], lights[i % 3], 'light')
    }
    p.build(kit, node)
  })
  kit.mount('SOCKET_MARKET_BANNER', (node) => {
    const p = new Parts(),
      y = -0.35
    p.rod([0, 0.08, 0], [0, -0.12, 0.02], 0.025, '#ac8b6d')
    p.ring([0, y, 0.035], 0.225, 0.065, needles[0])
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8,
        x = Math.cos(a) * 0.23,
        h = y + Math.sin(a) * 0.23
      p.oval([x, h, 0.058], [0.133, 0.14, 0.095], needles[i % 4])
      if (i % 3 === 0) p.oval([x, h, 0.117], [0.057, 0.057, 0.045], i % 2 ? '#b97860' : lights[1])
    }
    p.oval([-0.068, y + 0.22, 0.12], [0.16, 0.09, 0.08], '#a97160')
    p.oval([0.068, y + 0.22, 0.12], [0.16, 0.09, 0.08], '#a97160')
    p.oval([0, y + 0.22, 0.15], [0.08, 0.08, 0.07], lights[1])
    p.build(kit, node)
  })
}
