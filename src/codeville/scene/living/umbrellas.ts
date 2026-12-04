import {
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
} from 'three'
import type { Walker } from './footpaths'

// The shaft starts at the hand socket. Eight scalloped fabric panels share the same geometry.
function canopy() {
  const xyz: number[] = [],
    colors: number[] = []
  const triangle = (a: number[], b: number[], c: number[], tone: number) => {
    xyz.push(...a, ...b, ...c)
    for (let i = 0; i < 3; i++) colors.push(tone, tone, tone)
  }
  const point = (angle: number, r: number, h: number) => [Math.cos(angle) * r, h, Math.sin(angle) * r]
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      b = a + Math.PI / 4,
      m = (a + b) / 2
    const center = [0, 0.93, 0],
      rimA = point(a, 0.53, 0.68),
      rimB = point(b, 0.53, 0.68),
      lip = point(m, 0.48, 0.74)
    const midA = point(a, 0.31, 0.87),
      midB = point(b, 0.31, 0.87)
    const tone = i % 2 ? 0.85 : 1
    triangle(center, midB, midA, tone)
    triangle(midA, midB, lip, tone)
    triangle(midA, lip, rimA, tone)
    triangle(lip, midB, rimB, tone)
    const footA = point(a, 0.014, 0),
      footB = point(b, 0.014, 0),
      tipA = point(a, 0.014, 0.95),
      tipB = point(b, 0.014, 0.95)
    triangle(footA, tipA, tipB, 0.38)
    triangle(footA, tipB, footB, 0.38)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(xyz, 3))
  g.setAttribute('color', new Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}
export class Umbrellas {
  readonly mesh: InstancedMesh<BufferGeometry, MeshStandardMaterial>
  private opens: number[]
  private pose = new Object3D()
  constructor(count: number) {
    this.mesh = new InstancedMesh(
      canopy(),
      new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.83 }),
      count,
    )
    this.opens = Array(count).fill(0)
    const colors = ['#a77869', '#879a86', '#c4a171', '#7c95a0', '#aa929d']
    for (let i = 0; i < count; i++) this.mesh.setColorAt(i, new Color(colors[i % colors.length]))
    this.mesh.name = 'Residents.Umbrellas'
    this.mesh.layers.set(1)
    this.mesh.frustumCulled = false
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.mesh.visible = false
  }
  update(hands: Object3D[], people: Walker[], rain: number, dt: number) {
    let visible = false
    for (const [i, hand] of hands.entries()) {
      const goal = people[i].state === 'walk' ? rain : 0
      const open = (this.opens[i] += (goal - this.opens[i]) * (1 - Math.exp(-dt * 7)))
      if (open > 0.01) visible = true
      this.pose.position.copy(hand.position)
      this.pose.rotation.set(0, hand.rotation.y, 0.17, 'YXZ')
      this.pose.scale.setScalar(Math.max(0.0001, open))
      this.pose.updateMatrix()
      this.mesh.setMatrixAt(i, this.pose.matrix)
    }
    this.mesh.visible = visible
    this.mesh.instanceMatrix.needsUpdate = visible
  }
  dispose() {
    this.mesh.removeFromParent()
    this.mesh.dispose()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
