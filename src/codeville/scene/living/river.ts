import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Both loops stay inside the straight part of the surveyed channel, clear of the quay at x=-19.19.
function channelLoop(points: number[][]) {
  return new CatmullRomCurve3(
    points.map(([x, z]) => new Vector3(x, 0, z)),
    true,
  )
}
const routes = [
  channelLoop([
    [-22.6, -8],
    [-21, -6.3],
    [-20.2, -2],
    [-20.9, 1.6],
    [-22.4, 0.4],
    [-22.9, -4],
  ]),
  channelLoop([
    [-22.6, 2],
    [-21.1, 2.8],
    [-20.2, 6.2],
    [-21.7, 9.8],
    [-22.8, 7.8],
    [-22.6, 5.4],
  ]),
]
function bodyGeometry() {
  const body = new SphereGeometry(1, 12, 8).toNonIndexed()
  body.scale(0.32, 0.105, 0.135)
  const colors = []
  const pos = body.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i)
    const band = x > -0.196 && x < -0.09 && y > 0.023
    const value = 0.81 + (0.16 * y) / 0.105
    colors.push(value * (band ? 0.6 : 1), value * (band ? 0.51 : 1), value * (band ? 0.45 : 1))
  }
  body.setAttribute('color', new Float32BufferAttribute(colors, 3))
  const fin = new BufferGeometry()
  fin.setAttribute(
    'position',
    new Float32BufferAttribute(
      [
        -0.23, 0, 0, -0.5, 0.13, 0.045, -0.45, 0.006, 0.02, -0.23, 0, 0, -0.45, 0.006, 0.02, -0.51, -0.13, -0.035,
        -0.09, 0.075, 0, -0.17, 0.12, 0, 0.095, 0.075, 0, 0.1, -0.015, 0.1, -0.085, -0.07, 0.19, -0.03, -0.008,
        0.1, 0.1, -0.015, -0.1, -0.03, -0.008, -0.1, -0.085, -0.07, -0.19,
      ],
      3,
    ),
  )
  fin.computeVertexNormals()
  fin.setAttribute('color', new Float32BufferAttribute(Array(45).fill(0.75), 3))
  body.deleteAttribute('uv')
  const eyes = [-1, 1].map((side) => {
    const eye = new SphereGeometry(0.022, 6, 4).toNonIndexed()
    eye.translate(0.215, 0.032, side * 0.096)
    eye.deleteAttribute('uv')
    eye.setAttribute(
      'color',
      new Float32BufferAttribute(Array(eye.getAttribute('position').count * 3).fill(0.055), 3),
    )
    return eye
  })
  const geometry = mergeGeometries([body, fin, ...eyes])
  eyes.forEach((eye) => eye.dispose())
  body.dispose()
  fin.dispose()
  return geometry
}

export class RiverSchool {
  readonly group = new Group()
  readonly fish: InstancedMesh
  readonly shadows: InstancedMesh
  private clock = { value: 0 }
  private pose = new Object3D()
  private point = new Vector3()
  private tangent = new Vector3()

  private rush: Float32Array
  private advance: Float32Array
  startle(x:number,z:number) {
    const m=this.fish.instanceMatrix.array
    for(let i=0;i<this.fish.count;i++) {
      const distance=Math.hypot(m[i*16+12]-x,m[i*16+14]-z)
      if(distance<3.7)this.rush[i]=2.65*(1-.12*distance)
    }
  }
  constructor(count: number) {
    this.rush=new Float32Array(count)
    this.advance=new Float32Array(count)
    const phases = Float32Array.from({ length: count }, (_, i) => i * 2.39)
    const shape = bodyGeometry()
    shape.setAttribute('swimPhase', new InstancedBufferAttribute(phases, 1))
    const enamel = new MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: DoubleSide })
    enamel.onBeforeCompile = (shader) => {
      shader.uniforms.swimTime = this.clock
      shader.vertexShader =
        'uniform float swimTime; attribute float swimPhase;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          transformed.z += .12*smoothstep(.08,.50,-position.x)*sin(swimTime*6.2+swimPhase+position.x*7.);`,
        )
    }
    this.fish = new InstancedMesh(shape, enamel, count)
    this.fish.name = 'Quay.School'
    const quad = new PlaneGeometry(1, 1)
    quad.rotateX(-Math.PI / 2)
    quad.setAttribute('swimPhase', new InstancedBufferAttribute(phases, 1))
    const shade = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { swimTime: this.clock },
      vertexShader: `attribute float swimPhase; varying vec2 at; varying float phase;
        void main(){ at=position.xz; phase=swimPhase; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float swimTime; varying vec2 at; varying float phase;
        void main(){float bend=.105*smoothstep(.08,.50,-at.x)*sin(swimTime*6.2+phase+at.x*7.);
          vec2 p=vec2(at.x,at.y-bend);
          float body=1.-smoothstep(.60,1.2,length(p/vec2(.34,.165)));
          float tail=1.-smoothstep(.38,1.12,length((p-vec2(-.36,0.))/vec2(.15,.12)));
          gl_FragColor=vec4(.023,.052,.049,.66*max(body,tail));}`,
    })
    this.shadows = new InstancedMesh(quad, shade, count)
    this.shadows.name = 'Quay.FishShadows'
    this.shadows.renderOrder = -2 // Blend onto the opaque riverbed before the transparent water skin.
    const paint = ['#81998e', '#99a69a', '#728c82', '#acb7a4']
    for (let i = 0; i < count; i++) this.fish.setColorAt(i, new Color(i === 1 ? '#c5927c' : i === 5 || i === 11 ? '#c8ad7c' : paint[i % paint.length]))
    for (const mesh of [this.fish, this.shadows]) {
      mesh.layers.set(1)
      mesh.instanceMatrix.setUsage(DynamicDrawUsage)
      mesh.frustumCulled = false
      this.group.add(mesh)
    }
    this.update(0)
  }
  update(time: number) {
    const dt=Math.max(0,Math.min(.1,time-this.clock.value))
    this.clock.value = time
    for (let i = 0; i < this.fish.count; i++) {
      const school = i % 2,
        rank = Math.floor(i / 2),
        route = routes[school]
      this.rush[i]=Math.max(0,this.rush[i]-dt)
      this.advance[i]+=dt*this.rush[i]*(1.1+.36*(i%3))
      const phase = (0.19 + (time+this.advance[i]) * (school ? 0.032 : 0.038) + rank * 0.034 + school * 0.15) % 1
      const p = route.getPointAt(phase, this.point),
        dir = route
          .getPointAt((phase + 0.0005) % 1, this.tangent)
          .sub(p)
          .normalize()
      const spread = (0.28+.12*this.rush[i]) * Math.sin(rank * 2.39 + time * 0.35)
      const x = p.x + dir.z * spread,
        z = p.z - dir.x * spread
      const scale = 0.8 + 0.12 * (rank % 4)
      this.pose.position.set(x, -0.387 + 0.019 * Math.sin(phase * 12 + i), z)
      this.pose.rotation.y = -Math.atan2(dir.z, dir.x)
      this.pose.scale.setScalar(scale)
      this.pose.updateMatrix()
      this.fish.setMatrixAt(i, this.pose.matrix)
      this.pose.position.set(x + 0.17, -0.564, z + 0.085)
      this.pose.updateMatrix()
      this.shadows.setMatrixAt(i, this.pose.matrix)
    }
    this.fish.instanceMatrix.needsUpdate = this.shadows.instanceMatrix.needsUpdate = true
  }
  dispose() {
    for (const mesh of [this.fish, this.shadows]) {
      mesh.dispose()
      mesh.geometry.dispose()
      ;(mesh.material as MeshStandardMaterial | ShaderMaterial).dispose()
    }
    this.group.removeFromParent()
  }
}
