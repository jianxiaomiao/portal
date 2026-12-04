import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type Material,
  type Scene,
  type Texture,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { OpticalGlow } from '../opticalGlow'
import { sockets, type SocketName } from './sockets'
import type { FestivalEntry } from '../../festivalCalendar'
import type { SceneExtension } from '../resourceLayers'

type XYZ = [number, number, number]
export interface FestivalContext {
  scene: Scene
  tint: Vector3
  snowCover: { value: number }
  night: () => number
  fish: () => InstancedMesh | undefined
}
type Finish = 'paint' | 'light'
const up = new Vector3(0, 1, 0)

// Bake repeated decorative details into two vertex-coloured batches per mounting group.
export class Parts {
  private halos: {at:XYZ;size:number;power:number}[] = []
  halo(at:XYZ,size:number,power:number) { this.halos.push({at,size,power}) }
  private pieces: Record<Finish, BufferGeometry[]> = { paint: [], light: [] }
  private pose = new Object3D()
  private add(
    geometry: BufferGeometry,
    at: XYZ,
    size: XYZ,
    color: string,
    finish: Finish,
    rotation?: Quaternion,
  ) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    if (g !== geometry) geometry.dispose()
    g.deleteAttribute('uv')
    this.pose.position.set(...at)
    this.pose.scale.set(...size)
    this.pose.quaternion.copy(rotation ?? new Quaternion())
    this.pose.updateMatrix()
    g.applyMatrix4(this.pose.matrix)
    const tint = new Color(color),
      rgb = new Float32Array(g.getAttribute('position').count * 3)
    for (let i = 0; i < rgb.length; i += 3) {
      rgb[i] = tint.r
      rgb[i + 1] = tint.g
      rgb[i + 2] = tint.b
    }
    g.setAttribute('color', new Float32BufferAttribute(rgb, 3))
    this.pieces[finish].push(g)
  }
  oval(at: XYZ, size: XYZ, color: string, finish: Finish = 'paint') {
    if (finish==='light') this.halo(at,Math.max(...size)*4.55,.43)
    this.add(new SphereGeometry(0.5, 10, 6), at, size, color, finish)
  }
  turn(
    at: XYZ,
    top: number,
    bottom: number,
    height: number,
    color: string,
    sides = 12,
    finish: Finish = 'paint',
  ) {
    this.add(new CylinderGeometry(top, bottom, height, sides), at, [1, 1, 1], color, finish)
  }
  box(at: XYZ, size: XYZ, color: string) {
    this.add(new BoxGeometry(), at, size, color, 'paint')
  }
  rod(a: XYZ, b: XYZ, r: number, color: string, finish: Finish = 'paint') {
    const dir = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      length = dir.length()
    const rotation = new Quaternion().setFromUnitVectors(up, dir.normalize())
    this.add(
      new CylinderGeometry(r, r, length, 6),
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      [1, 1, 1],
      color,
      finish,
      rotation,
    )
  }
  ring(at: XYZ, radius: number, tube: number, color: string, flat = false) {
    const rotation = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), flat ? Math.PI / 2 : 0)
    this.add(new TorusGeometry(radius, tube, 6, 24), at, [1, 1, 1], color, 'paint', rotation)
  }
  star(at: XYZ, r: number, color: string, finish: Finish = 'light') {
    if(finish==='light') this.halo(at,r*5.2,.55)
    const shape = new Shape()
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5,
        size = i % 2 ? r * 0.47 : r
      if (i === 0) shape.moveTo(Math.cos(a) * size, Math.sin(a) * size)
      else shape.lineTo(Math.cos(a) * size, Math.sin(a) * size)
    }
    shape.closePath()
    this.add(
      new ExtrudeGeometry(shape, { depth: r * 0.23, bevelEnabled: false }),
      at,
      [1, 1, 1],
      color,
      finish,
    )
  }
  build(kit: FestivalKit, parent: Object3D, count?: number) {
    if (!count) for (const {at,size,power} of this.halos)
      kit.emitter(parent.position.x+at[0],parent.position.y+at[1],parent.position.z+at[2],size,power)
    const batches: InstancedMesh[] = []
    for (const finish of ['paint', 'light'] as const) {
      const pieces = this.pieces[finish]
      if (!pieces.length) continue
      const g = mergeGeometries(pieces)!
      pieces.forEach((p) => p.dispose())
      pieces.length = 0
      kit.own(g)
      const material = kit[finish]
      const mesh = count ? new InstancedMesh(g, material, count) : new Mesh(g, material)
      if (mesh instanceof InstancedMesh) {
        kit.own(mesh)
        mesh.frustumCulled = false
        batches.push(mesh)
      }
      mesh.layers.set(1)
      parent.add(mesh)
    }
    return batches
  }
}

// A pack owns only its new GPU objects. Scene lights, fish and base-model materials are borrowed.
export class FestivalKit implements SceneExtension {
  readonly root = new Group()
  private resources = new Set<{ dispose(): void }>()
  private materials = new Map<Material, { opacity: number; transparent: boolean; depthWrite: boolean }>()
  readonly paint = this.ownMaterial(
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: DoubleSide }),
  )
  readonly light = this.ownMaterial(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }))
  private glow?: OpticalGlow
  private haloPoints: [number,number,number,number,number][] = []
  private plaza?: Object3D
  private reveal = {value:0}
  emitter(x:number,y:number,z:number,size:number,power:number) {
    return this.haloPoints.push([x,y,z,size,power])-1
  }
  moveEmitter(i:number,x:number,y:number,z:number) {
    const point=this.haloPoints[i]
    point[0]=x; point[1]=y; point[2]=z
    this.glow?.put(i,...point)
  }
  private amount = 0
  get progress() { return this.amount }
  private clock = 0
  private released = false
  private leave?: () => void
  private deadline?: ReturnType<typeof setTimeout>
  private updates: ((time: number) => void)[] = []
  constructor(
    readonly config: FestivalEntry,
    readonly context: FestivalContext,
  ) {
    this.root.name = 'Festival.' + config.id
    this.light.onBeforeCompile = shader => {
      shader.uniforms.festivalReveal=this.reveal
      shader.vertexShader='varying float lampHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlampHeight=clamp(position.y*.15,0.,.66);')
      shader.fragmentShader='varying float lampHeight;uniform float festivalReveal;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight*=mix(.12,1.,smoothstep(lampHeight,lampHeight+.28,festivalReveal));\n#include <opaque_fragment>')
    }
  }
  own<T extends { dispose(): void }>(asset: T) {
    this.resources.add(asset)
    return asset
  }
  fadeMaterial(material: Material) {
    const { opacity, transparent, depthWrite } = material
    this.materials.set(material, { opacity, transparent, depthWrite })
  }
  ownMaterial<T extends Material>(material: T) {
    this.fadeMaterial(material)
    return this.own(material)
  }
  ownTexture<T extends Texture>(texture: T) {
    return this.own(texture)
  }
  mount(name: SocketName, decorate: (node: Group, span: number, index: number) => void) {
    let mounts = this.root.getObjectByName(name)
    if (!mounts) {
      mounts = new Group()
      mounts.name = name
      this.root.add(mounts)
      for (const [i, { at }] of sockets[name].entries()) {
        const node = new Group()
        node.name = name + '.' + (i + 1)
        node.position.set(...at)
        mounts.add(node)
      }
    }
    mounts.children.forEach((node, i) => decorate(node as Group, sockets[name][i].span, i))
  }
  animate(fn: (time: number) => void) {
    this.updates.push(fn)
    fn(0)
  }
  attach() {
    this.plaza=this.root.getObjectByName('SOCKET_PLAZA_CENTER')
    if(this.haloPoints.length) {
      this.glow=this.own(new OpticalGlow(this.haloPoints.length))
      this.own(this.glow.geometry);this.own(this.glow.material)
      this.haloPoints.forEach((point,i)=>this.glow!.put(i,...point))
      this.root.add(this.glow)
    }
    this.root.visible = false
    this.context.scene.add(this.root)
  }
  step(seconds: number, motion: boolean) {
    if (this.released) return
    const dt = Math.max(0, seconds)
    this.amount = Math.max(0, Math.min(1, this.amount + ((this.leave ? -1 : 1) * dt) / (this.leave ? .62 : 1.36)))
    const opacity = this.amount * this.amount * (3 - 2 * this.amount)
    this.reveal.value=this.amount
    if(this.plaza) {
      const t=Math.min(1,this.amount*1.72), back=1+2.35*(t-1)**3+1.35*(t-1)**2
      this.plaza.position.y=motion ? (back-1)*.92 : 0
    }
    this.glow?.strength(this.context.night()*opacity,this.amount)
    this.root.visible = opacity > 0.001
    for (const [m, base] of this.materials) {
      m.opacity = base.opacity * opacity
      const transparent = base.transparent || opacity < 0.999
      if (m.transparent !== transparent) {
        m.transparent = transparent
        m.needsUpdate = true
      }
      m.depthWrite = base.depthWrite && opacity >= 0.999
    }
    this.light.color.setScalar(0.78 + 0.34 * this.context.night())
    const [r, g, b] = this.config.tint
    const tint = this.context.tint
    tint.x += r * opacity
    tint.y += g * opacity
    tint.z += b * opacity
    if (motion) this.clock += Math.min(0.1, dt)
    if (motion || this.amount < 1 || this.clock === 0) for (const fn of this.updates) fn(this.clock)
    if (this.amount === 0) this.leave?.()
  }
  fadeOut(done: () => void) {
    this.leave = done
    // A sleeping book or background tab may stop the town RAF during the fade.
    this.deadline = setTimeout(done, 710)
  }
  dispose() {
    if (this.released) return
    this.released = true
    clearTimeout(this.deadline)
    this.leave = undefined
    this.root.removeFromParent()
    this.root.clear()
    this.updates.length = 0
    for (const asset of this.resources) asset.dispose()
    this.resources.clear()
    this.materials.clear()
  }
}
