import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  DoubleSide,
} from 'three'
import { OpticalGlow } from '../opticalGlow'
import { seasonalSurface } from '../seasonalSurface'
import { lampShader, lampIndex, type Climate } from '../climate'
import type { WorldSnapshot } from '../../worldState'

type Primitive = 'wood' | 'round' | 'pot' | 'crop' | 'window' | 'bulb'
type Part = { matrix: Matrix4; color: Color }
type Parts = Record<Primitive, Part[]>

// An open clinker dinghy, with a dark well, two longitudinal gunwales and two thwart seats.
function dinghy() {
  const vertices: number[] = [],
    colors: number[] = []
  function quad(a: number[], b: number[], c: number[], d: number[], paint: string) {
    const tint = new Color(paint)
    for (const p of [a, b, c, a, c, d]) {
      vertices.push(...p)
      colors.push(tint.r, tint.g, tint.b)
    }
  }
  function rim(i: number, radius: number, height: number) {
    const u = i / 16,
      a = u * Math.PI * 2
    return [Math.sin(a) * 0.43 * radius, height + 0.07 * Math.cos(a) ** 4, Math.cos(a) * 1.05 * radius]
  }
  for (let i = 0; i < 16; i++) {
    quad(rim(i, 0.68, -0.13), rim(i + 1, 0.68, -0.13), rim(i + 1, 1, 0.11), rim(i, 1, 0.11), '#987757')
    quad(rim(i, 1, 0.11), rim(i + 1, 1, 0.11), rim(i + 1, 0.9, 0.12), rim(i, 0.9, 0.12), '#dec79e')
    quad(rim(i, 0.9, 0.12), rim(i + 1, 0.9, 0.12), rim(i + 1, 0.64, -0.07), rim(i, 0.64, -0.07), '#ac8c67')
    quad([0, -0.07, 0], rim(i, 0.64, -0.07), rim(i + 1, 0.64, -0.07), [0, -0.07, 0], '#806a51')
  }
  for (const z of [-0.38, 0.38])
    quad(
      [-0.35, 0.09, z - 0.09],
      [0.35, 0.09, z - 0.09],
      [0.35, 0.09, z + 0.09],
      [-0.35, 0.09, z + 0.09],
      '#c9ab80',
    )
  const geom = new BufferGeometry()
  geom.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geom.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geom.computeVertexNormals()
  return new Mesh(geom, new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.88 }))
}

export class DistrictDetails {
  readonly group = new Group()
  readonly glow = new OpticalGlow(48)
  private emitters: {x:number;y:number;z:number;size:number;gain:number;group:number}[] = []
  readonly boat = dinghy()
  readonly crops: InstancedMesh
  private windowMaterial = new MeshStandardMaterial({ roughness: 0.68 })
  private bulbMaterial = new MeshStandardMaterial({ roughness: 0.64, emissive: '#ffce86' })
  private time = { value: 0 }
  private night = { value: 0 }
  private nightAge = { value: 0 }

  private meshes: InstancedMesh[] = []
  private restoreAwnings: (() => void)[] = []

  constructor(private climate: Climate) {
    const parts: Parts = { wood: [], round: [], pot: [], crop: [], window: [], bulb: [] }
    const pose = new Object3D()
    function add(
      kind: Primitive,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: string,
      tilt = 0,
      yaw = 0,
      roll = 0,
    ) {
      pose.position.set(x, y, z)
      pose.scale.set(w, h, d)
      pose.rotation.set(tilt, yaw, roll)
      pose.updateMatrix()
      parts[kind].push({ matrix: pose.matrix.clone(), color: new Color(color) })
    }
    const timber = '#a48a68',
      trim = '#e2d6b9',
      leaf = '#758669'
    function crate(x: number, y: number, z: number, w: number, d: number) {
      add('wood', x, y + 0.09, z, w, 0.18, d, '#92785c')
      for (const side of [-1, 1]) {
        add('wood', x, y + 0.2, z + (side * d) / 2, w + 0.035, 0.1, 0.045, '#b29a76')
        add('wood', x + (side * w) / 2, y + 0.2, z, 0.045, 0.1, d, timber)
      }
    }
    for (const [i, [x, w, e]] of [
      [-15.6, 3.36, 2.46],
      [-12.17, 3.47, 2.61],
      [-8.7, 3.42, 2.37],
      [-5.3, 3.3, 2.55],
    ].entries()) {
      // Place the glass behind the proud jambs and sill of each baked opening.
      for (const side of [-1, 1]) {
        const cx = x + side * w * 0.31
        add('window', cx, 1.2, -18.065, 0.605, 0.705, 0.024, '#ffffff')
        for (const j of [-1, 1]) add('wood', cx + j * 0.33, 1.2, -18.026, 0.052, 0.84, 0.12, trim)
        add('wood', cx, 1.61, -18.025, 0.72, 0.052, 0.12, trim)
        add('wood', cx, 1.18, -18.036, 0.603, 0.032, 0.055, trim)
        add('wood', cx, 1.2, -18.036, 0.031, 0.7, 0.055, trim)
        add('wood', cx, 0.785, -17.94, 0.84, 0.16, 0.27, '#9c755c')
        for (let k = 0; k < 5; k++) {
          add('round', cx + (k - 2) * 0.144, 0.9 + 0.025 * (k % 2), -17.92, 0.21, 0.17, 0.2, leaf)
          if (k % 2 === i % 2)
            add('round', cx + (k - 2) * 0.144, 0.99, -17.89, 0.101, 0.093, 0.09, ['#c79b8e', '#d8bc88'][i % 2])
        }
      }
      add('wood', x, 1.87, -17.85, 1.04, 0.095, 0.67, ['#899890', '#b29a7b'][i % 2], 0.1)
      for (const side of [-1, 1]) add('wood', x + side * 0.395, 1.69, -17.9, 0.055, 0.41, 0.055, timber, -0.55)
      add('pot', x + w * 0.23, e + 1.15, -20.02, 0.25, 0.23, 0.25, '#a47d68')
      add('pot', x + w * 0.23, e + 1.29, -20.02, 0.29, 0.065, 0.29, '#806955')
    }
    for (let patch = 0; patch < 3; patch++) {
      const cx = 10.65 + 3.13 * patch
      for (const side of [-1, 1]) {
        for (const dz of [-0.93, 0, 0.93])
          add('wood', cx + side * 1.38, 0.39, -19.31 + dz, 0.072, 0.5, 0.072, timber)
        add('wood', cx + side * 1.38, 0.47, -19.31, 0.057, 0.075, 1.96, '#bca480')
      }
      for (let k = 0; k < 6; k++)
        for (const side of [-1, 1]) {
          add(
            'crop',
            cx + (k - 2.5) * 0.35,
            0.56,
            -19.31 + 0.33 * side,
            0.19,
            0.22 + 0.05 * (k % 2),
            0.19,
            ['#829164', '#c49c71', '#97a277'][patch],
            0.16 * side,
          )
        }
    }
    crate(18.62, 0.15, -18.24, 0.81, 0.54)
    crate(19.42, 0.15, -18.42, 0.58, 0.48)
    add('pot', 9.03, 0.4, -18.12, 0.35, 0.45, 0.31, '#899b90')
    add('pot', 8.79, 0.49, -18.12, 0.087, 0.47, 0.09, '#899b90', 0, 0, 0.9)
    add('round', 8.62, 0.63, -18.12, 0.16, 0.12, 0.15, '#aab2a2')
    for (const dx of [0.18, 0.29]) add('wood', 9.03 + dx, 0.51, -18.12, 0.04, 0.26, 0.05, '#798c83')
    add('wood', 9.26, 0.65, -18.12, 0.15, 0.04, 0.05, '#798c83')
    for (const [index, [x, z]] of [
      [24.72, -3.46],
      [24.34, 2.64],
    ].entries()) {
      for (let j = 0; j < 2; j++) {
        const cx = x - 0.64 + j * 0.65
        crate(cx, 0.84, z + 0.065, 0.55, 0.47)
        for (let k = 0; k < 6; k++)
          add(
            'round',
            cx + ((k % 3) - 1) * 0.147,
            1.12 + 0.035 * (k % 2),
            z + (k < 3 ? -0.04 : 0.14),
            0.185,
            0.17,
            0.17,
            index ? '#b78c64' : j ? '#b87b64' : '#88996d',
          )
      }
      add('pot', x + 0.76, 1.01, z, 0.26, 0.34, 0.24, index ? '#83978e' : '#b89375')
      if (index) {
        for (let k = 0; k < 3; k++) add('pot', x + 0.49 + 0.16 * k, 0.895, z + 0.2, 0.12, 0.14, 0.12, '#e4d5bb')
        add('round', x + 0.76, 1.21, z, 0.2, 0.11, 0.21, '#756658')
      } else
        for (let k = 0; k < 6; k++) {
          const dx = Math.sin(k * 2.4) * 0.13,
            dz = Math.cos(k * 2.4) * 0.12
          add('wood', x + 0.76 + dx / 2, 1.28, z + dz / 2, 0.024, 0.37, 0.026, leaf, dz, 0, -dx)
          add(
            'round',
            x + 0.76 + dx,
            1.45 + 0.035 * (k % 2),
            z + dz,
            0.16,
            0.16,
            0.16,
            ['#c49484', '#dbbc83', '#c8baa7'][k % 3],
          )
        }
      for (let j = 0; j < 8; j++) {
        const u = j / 7,
          y = 1.77 - 0.14 * Math.sin(Math.PI * u)
        add('bulb', x - 1.31 + u * 2.62, y, z + 1.035, 0.086, 0.12, 0.086, '#f2d4a0')
        if (j < 7)
          add(
            'wood',
            x - 1.31 + (u + 0.5 / 7) * 2.62,
            y + 0.065,
            z + 1.035,
            0.39,
            0.021,
            0.021,
            '#776f5c',
            0,
            0,
            -0.15 * Math.cos(Math.PI * u),
          )
      }
    }
    // Timetable, framed route diagram and a small parcel at the tram shelter.
    add('wood', 23.61, 1.23, -10.73, 0.1, 0.86, 1.13, timber)
    add('wood', 23.545, 1.23, -10.73, 0.026, 0.71, 0.98, '#dfd6bd')
    for (let i = 0; i < 4; i++)
      add('wood', 23.52, 1.45 - 0.13 * i, -10.74, 0.016, 0.025, 0.63 - i * 0.06, '#859487')
    crate(23.74, 0.14, -12.38, 0.48, 0.45)

    for (const [x, z] of [
      [-23.47, -2.8],
      [-23.5, 4.9],
      [-19.59, 7.2],
      [-23.24, -7.7],
    ]) {
      for (let k = 0; k < 5; k++) {
        const a = k * 2.4,
          dx = Math.sin(a) * 0.26,
          dz = Math.cos(a) * 0.4
        add('round', x + dx, -0.203, z + dz, 0.27, 0.035, 0.23, '#849877', 0, a)
        add(
          'round',
          x + dx * 0.73,
          -0.035,
          z + dz * 0.62,
          0.054,
          0.42 + 0.07 * (k % 3),
          0.082,
          '#889b77',
          0.18 * Math.cos(a),
          0,
          0.28 * Math.sin(a),
        )
      }
      add('round', x - 0.13, -0.16, z + 0.12, 0.11, 0.09, 0.11, '#d5b5a4')
    }
    for (const kind of ['window','bulb'] as const)
      for (const {matrix} of parts[kind]) {
        const [x,y,z]=matrix.elements.slice(12,15)
        this.emitters.push({x,y,z:z+.09,size:kind==='window'?1.68:.56,gain:kind==='window'?.32:.53,group:lampIndex(x)})
      }
    // Lens centres sampled from the baked street meshes and ENV.Root's MAT.lamp slot.
    for(const [x,y,z] of [
      [-18.54,2.035,-7.14],[21.86,2.035,5.9],[5.07,2.035,-17.02],[-14.72,2.105,.86],
      [12.45,2.105,-.51],[-7.54,2,-10.07],[-7.4,2.315,-.65],[8.2,2.315,-.65],
      [-2.2,2.315,8.25],[3.02,2.315,-8.2],[-11.6,2.315,10.8],[12.2,2.315,-10.6],
    ]) this.emitters.push({x,y,z,size:1.46,gain:.48,group:lampIndex(x)})
    this.emitters.forEach((p,i)=>this.glow.put(i,p.x,p.y,p.z,p.size,0))
    this.group.add(this.glow)
    const matte = new MeshStandardMaterial({ roughness: 0.87 })
    this.windowMaterial.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { cvLamp: climate.lamps, villageNight: this.night, nightAge: this.nightAge })
      shader.vertexShader =
        lampShader + 'varying float paneSeed,paneWave;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        paneWave=lampAt(instanceMatrix[3].x); paneSeed=fract(sin(instanceMatrix[3].x*72.35)*4375.27);`,
        )
      shader.fragmentShader =
        'varying float paneSeed,paneWave; uniform float villageNight,nightAge;\n' +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `
        #include <emissivemap_fragment>
        float lit=paneWave;
        // Long, individual occupancy intervals; transitions fade rather than flicker.
        float occupied=smoothstep(-.93,-.58,sin(nightAge*(.027+.023*paneSeed)+paneSeed*23.));
        diffuseColor.rgb*=mix(vec3(.15,.23,.21),vec3(.10,.12,.10),villageNight);
        totalEmissiveRadiance+=lit*mix(.13,1.,occupied)*mix(vec3(1.08,.57,.25),vec3(.96,.79,.49),paneSeed);`,
        )
    }
    for (const kind of Object.keys(parts) as Primitive[]) {
      const geom =
        kind === 'round' || kind === 'crop' || kind === 'bulb'
          ? new SphereGeometry(0.5, 8, 5)
          : kind === 'pot'
            ? new CylinderGeometry(0.49, 0.42, 1, 10)
            : new BoxGeometry()
      const material =
        kind === 'window'
          ? this.windowMaterial
          : kind === 'bulb'
            ? this.bulbMaterial
            : kind === 'crop'
              ? matte.clone()
              : matte
      const mesh = new InstancedMesh(geom, material, parts[kind].length)
      mesh.name = 'Village.' + kind
      parts[kind].forEach(({ matrix, color }, i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, color)
      })
      mesh.layers.set(1)
      this.group.add(mesh)
      this.meshes.push(mesh)
    }
    this.crops = this.meshes.find((mesh) => mesh.name === 'Village.crop')!
    seasonalSurface(this.crops.material as MeshStandardMaterial, climate, true)
    this.boat.name = 'Quay.Dinghy'
    this.boat.layers.set(1)
    this.boat.position.set(-23.32, -0.2, 1.88)
    this.group.add(this.boat)
  }

  attachAwnings(marketMeshes: Mesh[]) {
    // Keep the baked striped canvas. Only its free edge moves; poles, ridge and tables stay fixed.
    for (const mesh of marketMeshes) {
      const source = mesh.material
      if (!(source instanceof MeshStandardMaterial)) continue
      const cloth = source.clone()
      cloth.customProgramCacheKey = () => source.customProgramCacheKey() + '-market-wind'
      cloth.onBeforeCompile = (shader, renderer) => {
        source.onBeforeCompile(shader, renderer)
        shader.uniforms.clothTime = this.time
        shader.vertexShader =
          'uniform float clothTime;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
          vec3 aw=(modelMatrix*vec4(position,1.)).xyz;
          float dz=min(abs(aw.z+3.46),abs(aw.z-2.64));
          float hem=smoothstep(.65,1.01,dz)*step(dz,1.06)*step(1.82,aw.y)*step(aw.y,2.15)*step(22.7,aw.x);
          transformed.y+=hem*length(uWind)*.065*sin(clothTime*1.7+aw.x*2.8);`,
          )
      }
      mesh.material = cloth
      this.restoreAwnings.push(() => {
        mesh.material = source
        cloth.dispose()
      })
    }
  }

  private targetNight = 0
  setWorld(state: Readonly<WorldSnapshot>) {
    const value = state.timeOfDay === 'night' ? 1 : state.timeOfDay === 'dusk' ? 0.38 : 0
    if (value > 0 && this.targetNight === 0 && this.night.value < .001) this.nightAge.value = 0
    this.targetNight = value
  }
  updateLights() {
    this.night.value = this.climate.night.value
    this.bulbMaterial.emissiveIntensity = this.climate.lamps.value[8] * 1.4
    this.glow.strength(this.night.value > .001 ? 1 : 0)
    if (this.glow.visible)
      this.emitters.forEach((p,i)=>this.glow.power(i,p.gain*this.climate.lamps.value[p.group]))
  }
  update(time: number, dt: number) {
    this.time.value = time
    this.nightAge.value += dt
    this.boat.rotation.set(0.032 * Math.sin(time * 0.87), 0.14, 0.046 * Math.sin(time * 1.13 + 0.5))
    this.boat.position.y = -0.195 + 0.025 * Math.sin(time * 1.19)
  }
  settleLights() {
    this.nightAge.value = Math.max(6, this.nightAge.value)
  }
  dispose() {
    this.glow.release()
    this.restoreAwnings.forEach((restore) => restore())
    const materials = new Set<MeshStandardMaterial>()
    for (const mesh of this.meshes) {
      mesh.dispose()
      mesh.geometry.dispose()
      materials.add(mesh.material as MeshStandardMaterial)
    }
    materials.forEach((material) => material.dispose())
    this.boat.geometry.dispose()
    this.boat.material.dispose()
    this.group.removeFromParent()
  }
}
