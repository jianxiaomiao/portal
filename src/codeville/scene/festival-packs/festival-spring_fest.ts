import {
  Color,
  DataTexture,
  Group,
  InstancedMesh,
  LinearFilter,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  RGBAFormat,
} from 'three'
import { FestivalKit, Parts } from './shared-kit'

const lacquer = '#97594d',
  silk = '#bd7965',
  gold = '#d4b37d',
  flame = '#f4c18b',
  wood = '#775d49'

function lantern(p: Parts, x: number, y: number, z: number, r: number) {
  p.halo([x,y,z],r*6.8,.53)
  p.oval([x, y, z], [r * 1.9, r * 1.66, r * 1.76], silk)
  for (const side of [-1, 1])
    p.turn([x, y + side * r * 0.76, z], r * 0.44, r * 0.44, r * 0.15, gold, 10, 'light')
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3,
      dx = Math.cos(a),
      dz = Math.sin(a)
    p.rod(
      [x + dx * r * 0.4, y + r * 0.72, z + dz * r * 0.4],
      [x + dx * r * 0.94, y, z + dz * r * 0.88],
      r * 0.035,
      gold,
    )
    p.rod(
      [x + dx * r * 0.94, y, z + dz * r * 0.88],
      [x + dx * r * 0.4, y - r * 0.72, z + dz * r * 0.4],
      r * 0.035,
      gold,
    )
  }
  p.turn([x, y - r * 1.16, z], r * 0.065, r * 0.12, r * 0.6, lacquer, 6)
}
function strand(p: Parts, w: number, count: number, r: number) {
  const height = (x: number) => -0.038 - 0.15 * (1 - ((2 * x) / w) ** 2)
  for (let i = 0; i < 12; i++) {
    const x = w * (i / 12 - 0.5),
      nx = x + w / 12
    p.rod([x, height(x), 0], [nx, height(nx), 0], 0.018, wood)
  }
  for (let i = 0; i < count; i++) {
    const x = w * ((i + 0.5) / count - 0.5),
      top = height(x)
    p.rod([x, top, 0], [x, top - 0.085, 0], 0.012, gold)
    lantern(p, x, top - 0.085 - r * 0.84, 0, r)
  }
}

function riverLights(kit: FestivalKit, node: Group) {
  const count = 6,
    parts = new Parts()
  parts.turn([0, 0.045, 0], 0.235, 0.155, 0.086, '#ab8060', 8)
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * i) / 4
    parts.oval(
      [Math.cos(a) * 0.15, 0.12, Math.sin(a) * 0.15],
      [0.15, 0.15, 0.15],
      i % 2 ? '#d3a48b' : '#d9bc96',
    )
  }
  parts.turn([0, 0.15, 0], 0.088, 0.085, 0.15, '#f2ddaa', 8, 'light')
  parts.oval([0, 0.265, 0], [0.076, 0.139, 0.076], flame, 'light')
  const batches = parts.build(kit, node, count)
  // A soft reflection on the moving water, shared by all six candles.
  const size = 32,
    data = new Uint8Array(size * size * 4),
    tint = new Color('#e6aa6b')
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const r2 = (((i + 0.5) / size) * 2 - 1) ** 2 + (((j + 0.5) / size) * 2 - 1) ** 2,
        at = (j * size + i) * 4
      data.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - r2) ** 2)], at)
    }
  const map = kit.ownTexture(new DataTexture(data, size, size, RGBAFormat))
  map.magFilter = map.minFilter = LinearFilter
  map.needsUpdate = true
  const glow = kit.ownMaterial(
    new MeshBasicMaterial({ map, color: tint, transparent: true, opacity: 0.36, depthWrite: false }),
  )
  const pools = kit.own(
    new InstancedMesh(kit.own(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), glow, count),
  )
  pools.name = 'Canal.Reflections'
  pools.layers.set(1)
  pools.renderOrder = 3
  pools.frustumCulled = false
  node.add(pools)
  const pose = new Object3D(),
    localZ = [-9, -6.3, -3.4, 3.5, 6.3, 9.2]
  const emitters=localZ.map(z=>kit.emitter(node.position.x,node.position.y+.26,node.position.z+z,1.08,.67))
  kit.animate((time) => {
    const fish = kit.context.fish()
    for (let i = 0; i < count; i++) {
      const a = time * 0.17 + i * 1.72,
        z = localZ[i] + 0.83 * Math.sin(a)
      let x = 1.83 + 0.1 * Math.cos(a * 0.84)
      if (fish)
        for (let j = 0; j < fish.count; j++) {
          const m = fish.instanceMatrix.array,
            k = j * 16
          const d = Math.hypot(node.position.x + x - m[k + 12], node.position.z + z - m[k + 14])
          if (d < 0.85) x = Math.min(2.1, x + (0.85 - d) * 0.65)
        }
      const emergence=Math.max(.001,Math.min(1,(kit.progress-i*.085)/.47))
      pose.position.set(x, 0.019 + 0.014 * Math.sin(a * 2), z)
      kit.moveEmitter(emitters[i],node.position.x+x,node.position.y+.26+pose.position.y,node.position.z+z)
      pose.rotation.set(0.032 * Math.cos(a), a * 0.32, 0.025 * Math.sin(a))
      pose.scale.setScalar(emergence)
      pose.updateMatrix()
      for (const mesh of batches) mesh.setMatrixAt(i, pose.matrix)
      pose.position.y = 0.012
      pose.rotation.set(0, a * 0.32, 0)
      pose.scale.set(.84*emergence,1,1.1*emergence)
      pose.updateMatrix()
      pools.setMatrixAt(i, pose.matrix)
    }
    for (const mesh of [...batches, pools]) mesh.instanceMatrix.needsUpdate = true
  })
}

export function decorate(kit: FestivalKit) {
  kit.mount('SOCKET_PLAZA_CENTER', (node) => {
    const p = new Parts()
    for (const side of [-1, 1]) {
      const x = side * 1.65
      p.turn([x, 0.1, 0], 0.25, 0.29, 0.2, '#b8a78b', 8)
      p.turn([x, 1.38, 0], 0.095, 0.13, 2.5, lacquer)
      p.turn([x, 0.36, 0], 0.14, 0.14, 0.11, gold)
      p.turn([x, 2.6, 0], 0.21, 0.15, 0.16, gold)
      p.rod([x, 2.46, 0], [x - side * 0.45, 2.98, 0], 0.057, wood)
      lantern(p, x, 2.31, 0.15, 0.22)
    }
    // A shallow upswept lintel frames the original brass armillary below the silk lantern.
    const ridge = (x: number) => 2.97 + 0.26 * Math.pow(Math.abs(x) / 2.05, 2.6)
    for (let i = 0; i < 16; i++) {
      const x = -2.05 + (i * 4.1) / 16,
        nx = x + 4.1 / 16
      p.rod([x, ridge(x), 0], [nx, ridge(nx), 0], 0.117, lacquer)
      p.rod([x, ridge(x) + 0.105, 0], [nx, ridge(nx) + 0.105, 0], 0.033, gold)
    }
    p.box([0, 2.86, 0], [1.02, 0.24, 0.21], wood)
    p.rod([0, 2.88, 0], [0, 2.63, 0], 0.035, gold)
    lantern(p, 0, 2.37, 0, 0.36)
    p.build(kit, node)
  })
  kit.mount('SOCKET_EAVES_LIGHTS', (node, span) => {
    const p = new Parts()
    strand(p, span, 4, 0.145)
    p.build(kit, node)
  })
  kit.mount('SOCKET_BRIDGE_DECOR', (node, span) => {
    const p = new Parts()
    strand(p, span, 5, 0.135)
    p.build(kit, node)
  })
  kit.mount('SOCKET_CANAL_LANTERNS', (node) => riverLights(kit, node))
}
