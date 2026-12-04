// X/Z, in the exported town's metres. Shared junctions lie on pavement or on the painted crossing.
type Waypoint = { x: number; z: number; y: number; dwell?: number; facing?: number; seat?: boolean }
const nodes = {
  bench: { x: -25.14, z: 3.4, y: 0.16, dwell: 20, facing: Math.PI / 2, seat: true },
  park: { x: -24.63, z: 3.4, y: 0.12 },
  west: { x: -24.53, z: 0.13, y: 0.12 },
  bridgeWest: { x: -24.03, z: 0.13, y: 0.275 },
  bridgeEast: { x: -19.16, z: 0.13, y: 0.275 },
  bridge: { x: -21.49, z: 0.2, y: 0.275, dwell: 9, facing: Math.PI },
  east: { x: -18.59, z: 0.13, y: 0.13 },
  quay: { x: -18.59, z: 10.95, y: 0.13 },
  gazette: { x: -14.76, z: 11.13, y: 0.18, dwell: 12, facing: Math.PI },
  house: { x: -15.6, z: -17.13, y: 0.145, dwell: 4, facing: Math.PI },
  bakery: { x: -5.3, z: -17.13, y: 0.145, dwell: 8, facing: Math.PI },
  north: { x: 1.53, z: -17.13, y: 0.145 },
  northCurb: { x: 1.53, z: -16.45, y: 0.09 },
  southCurb: { x: 1.53, z: -13.62, y: 0.09 },
  threshold: { x: 1.53, z: -12.88, y: 0.196, dwell: 4 },
  shelter: { x: 22.98, z: -10.6, y: 0.14, dwell: 18, facing: -Math.PI / 2 },
  arcade: { x: 21.86, z: -7.1, y: 0.15 },
  stall: { x: 24.61, z: -2.7, y: 0.14, dwell: 10, facing: Math.PI },
  lane: { x: 21.82, z: -2.72, y: 0.16 },
  crossing: { x: 21.82, z: 0.18, y: 0.16 },
  eastCurb: { x: 21.21, z: 0.18, y: 0.09 },
  westCurb: { x: 18.09, z: 0.18, y: 0.09 },
  island: { x: 17.42, z: 0.18, y: 0.155, dwell: 3 },
  florist: { x: 24.37, z: 3.45, y: 0.14, dwell: 10, facing: Math.PI },
  court: { x: 21.82, z: 3.45, y: 0.16 },
} satisfies Record<string, Waypoint>
type Node = keyof typeof nodes
// Each walk retraces its edges, including the two bridge landings and the zebra crossing.
const walks: Node[][] = [
  ['bench', 'park', 'west', 'bridgeWest', 'bridge'],
  ['bridge', 'bridgeEast', 'east', 'quay', 'gazette'],
  ['house', 'bakery', 'north', 'northCurb', 'southCurb', 'threshold'],
  ['shelter', 'arcade', 'lane', 'stall'],
  ['florist', 'court', 'crossing', 'eastCurb', 'westCurb', 'island'],
  ['gazette', 'quay', 'east'],
  ['stall', 'lane', 'crossing', 'court', 'florist'],
]
export class Walker {
  private path: Waypoint[]
  private index = 0
  private age = 0
  state: 'walk' | 'pause' | 'sit' = 'pause'
  x = 0
  y = 0
  z = 0
  yaw = 0
  constructor(
    route: number,
    private speed: number,
    offset: number,
  ) {
    const stops = walks[route].map((key) => nodes[key])
    this.path = [...stops, ...stops.slice(1, -1).reverse()]
    this.step(offset)
  }
  step(dt: number) {
    this.age += dt
    for (;;) {
      const a = this.path[this.index],
        b = this.path[(this.index + 1) % this.path.length]
      const length = Math.hypot(b.x - a.x, b.z - a.z),
        dwell = a.dwell ?? 0
      const walking = this.age - dwell
      if (walking < length / this.speed) {
        const u = Math.max(0, (walking * this.speed) / length)
        this.state = walking < 0 ? (a.seat ? 'sit' : 'pause') : 'walk'
        this.x = a.x + (b.x - a.x) * u
        this.z = a.z + (b.z - a.z) * u
        this.y = a.y + (b.y - a.y) * u
        this.yaw = walking < 0 && a.facing !== undefined ? a.facing : Math.atan2(b.x - a.x, b.z - a.z)
        return
      }
      this.age = walking - length / this.speed
      this.index = (this.index + 1) % this.path.length
    }
  }
}
