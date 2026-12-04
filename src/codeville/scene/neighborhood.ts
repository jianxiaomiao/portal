import { WeatherParticles } from './living/weatherParticles'
import { Umbrellas } from './living/umbrellas'
import type { Climate } from './climate'
import type { WorldState } from '../worldState'
import { Walker } from './living/footpaths'
import { RiverSchool } from './living/river'
import { DistrictDetails } from './living/districts'
import { TrafficLights, crossingPace, vanPace } from './living/traffic'
import {
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Object3D,
  Path,
  SphereGeometry,
  Vector2,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// X/Z in the exported town. These strips follow Streets.NorthEast, outside the service van network.
function lane(x: number, z: number, half: number, radius: number, eastWest: boolean) {
  const path = new Path()
  path.moveTo(radius, -half)
  path.lineTo(radius, half)
  path.absarc(0, half, radius, 0, Math.PI, false)
  path.lineTo(-radius, -half)
  path.absarc(0, -half, radius, Math.PI, 2 * Math.PI, false)
  return { x, z, eastWest, path }
}
const lanes = [lane(-7.6, -15, 10.1, 0.65, true), lane(19.62, 1, 5.2, 0.68, false)]
const coats = ['#a67561', '#718b81', '#b39768', '#888091', '#64838b', '#a68067', '#82906d']

export class Neighborhood {
  readonly group = new Group()
  private boxes = new InstancedMesh(
    new RoundedBoxGeometry(1, 1, 1, 1, 0.13),
    new MeshStandardMaterial({ roughness: 0.82 }),
    100,
  )
  private rounds = new InstancedMesh(new SphereGeometry(0.5, 8, 4), this.boxes.material, 192)
  private body = new Object3D()
  private part = new Object3D()
  private matrix = new Matrix4()
  private color = new Color()
  private point = new Vector2()
  private direction = new Vector2()
  private boxIndex = 0
  private roundIndex = 0
  private painted = false
  private elapsed = 0
  private pending = 0

  readonly people: Walker[]
  readonly hands: Object3D[]
  readonly river: RiverSchool
  readonly district: DistrictDetails
  readonly particles: WeatherParticles
  readonly umbrellas: Umbrellas
  readonly lights = new TrafficLights()
  private carTime = [6, 11]
  private pace = [1, 1]
  private unsubscribe: () => void
  private night = false

  constructor(
    world: WorldState,
    private van: Object3D,
    private compact: boolean,
    private climate: Climate,
    roof: Object3D,
  ) {
    this.group.name = 'Neighborhood'
    this.people = coats
      .slice(0, compact ? 5 : 7)
      .map((_, i) => new Walker(i, 0.55 + (i % 3) * 0.11, [1, 7, 11, 3, 6, 4, 1][i]))
    this.hands = this.people.map((_, i) => {
      const hand = new Object3D()
      hand.name = 'Resident.' + (i + 1) + '.RightHand'
      this.group.add(hand)
      return hand
    })
    this.river = new RiverSchool(compact ? 8 : 14)
    this.district = new DistrictDetails(climate)
    this.particles = new WeatherParticles(climate, compact, roof)
    this.umbrellas = new Umbrellas(this.people.length)
    this.group.add(this.umbrellas.mesh)
    for (const mesh of [this.boxes, this.rounds]) {
      mesh.layers.set(1)
      mesh.frustumCulled = false
      mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    }
    this.group.add(this.boxes, this.rounds, this.river.group, this.district.group, this.lights.group)
    const apply = () => this.district.setWorld(world.state)
    this.night = climate.night.value > .001
    this.lights.setNight(climate.night.value)
    this.district.updateLights()
    apply()
    this.unsubscribe = world.subscribe(apply)
    this.pose()
  }

  update(dt: number, active: boolean) {
    if (!this.group.visible) return
    const rain = this.climate.rain.value
    const wasNight = this.night
    this.night = this.climate.night.value > .001
    this.lights.setNight(this.climate.night.value)
    this.district.updateLights()
    if (active) this.animate(dt, rain)
    else this.district.settleLights()
    if (this.night && !wasNight) this.pose()
    if (rain > .001 || this.umbrellas.mesh.visible) this.umbrellas.update(this.hands, this.people, rain, dt)
  }

  private animate(dt: number, rain: number) {
    const delta = Math.min(dt, 0.1)
    this.elapsed += delta
    this.district.update(this.elapsed, delta)
    this.river.update(this.elapsed)
    this.pending += delta
    if (this.pending < 1 / (this.compact ? 15 : 24)) return
    this.people.forEach((person) => person.step(this.pending * (person.state === 'sit' ? 1 + 5*rain : 1)))
    this.carTime.forEach((_, i) => {
      this.carTime[i] += this.pending * this.pace[i]
    })
    this.pending = 0
    this.pose()
  }

  vanSpeed() {
    return vanPace(this.van)
  }

  private anchor(x: number, y: number, z: number, yaw: number) {
    this.body.position.set(x, y, z)
    this.body.rotation.y = yaw
    this.body.updateMatrix()
  }

  private shape(
    round: boolean,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    paint: string,
    tilt = 0,
    lean = 0,
  ) {
    const mesh = round ? this.rounds : this.boxes
    const index = round ? this.roundIndex++ : this.boxIndex++
    this.part.position.set(x, y, z)
    this.part.scale.set(w, h, d)
    this.part.rotation.set(tilt, 0, lean)
    this.part.updateMatrix()
    mesh.setMatrixAt(index, this.matrix.multiplyMatrices(this.body.matrix, this.part.matrix))
    if (!this.painted) mesh.setColorAt(index, this.color.set(paint))
  }

  private vehicle(i: number) {
    const truck = i === 1,
      road = lanes[i]
    const phase = this.carTime[i] % (truck ? 34 : 42)
    // Dwell at the kerb, then ease through departure and arrival.
    const u = Math.min(1, phase / (truck ? 28 : 39))
    const distance = u - Math.sin(2 * Math.PI * u) / (2 * Math.PI)
    const p = road.path.getPointAt(distance, this.point)
    const t = road.path.getTangentAt(distance, this.direction)
    const yaw = road.eastWest ? Math.atan2(t.y, t.x) : Math.atan2(t.x, t.y)
    this.anchor(road.x + (road.eastWest ? p.y : p.x), 0.083, road.z + (road.eastWest ? -p.x : p.y), yaw)
    const distanceToCrossing = road.eastWest
      ? Math.abs(this.body.position.x - 1.53)
      : Math.abs(this.body.position.z - 0.18)
    this.pace[i] = crossingPace(distanceToCrossing)
    if (this.night) this.lights.place(i, this.body, 1, 0.28, 0.91, 0.105)
    const paint = truck ? '#ac7554' : '#789c92'
    this.shape(false, 0, 0.3, 0, 0.88, 0.32, 1.78, paint)
    this.shape(false, 0, 0.54, truck ? 0.49 : -0.08, 0.76, 0.37, truck ? 0.63 : 0.96, '#465f64')
    this.shape(
      false,
      0,
      0.74,
      truck ? 0.49 : -0.08,
      0.77,
      0.09,
      truck ? 0.66 : 0.98,
      truck ? '#e7cfac' : '#dedac1',
    )
    if (truck) {
      this.shape(false, 0, 0.59, -0.31, 0.87, 0.59, 0.88, '#cbb78d')
      this.shape(false, 0, 0.62, -0.31, 0.88, 0.075, 0.87, '#7f9178')
    } else this.shape(false, 0, 0.57, -0.05, 0.77, 0.33, 0.07, paint)
    for (const side of [-1, 1]) {
      for (const axle of [-0.55, 0.55]) this.shape(true, side * 0.423, 0.16, axle, 0.14, 0.32, 0.32, '#3d4947')
      this.shape(false, side * 0.28, 0.36, 0.89, 0.17, 0.08, 0.04, '#f1d3a2')
    }
  }

  private resident(i: number) {
    const walker = this.people[i],
      coat = coats[i],
      t = this.elapsed + i * 2.7
    const walking = walker.state === 'walk',
      seated = walker.state === 'sit'
    this.anchor(walker.x, walker.y, walker.z, walker.yaw)
    const stride = walking ? Math.sin(t * 4.4) : 0
    const bend = seated ? 1 : 0
    const hip = 0.57 - 0.1 * bend
    const lift = walking ? 0.018 * Math.abs(stride) : 0.011 * Math.sin(t * 1.6)
    const skin = i % 2 ? '#b88968' : '#cfa481'
    this.shape(true, 0, hip + 0.2 + lift, 0, 0.4, 0.55, 0.29, coat)
    this.shape(true, 0, hip + 0.6 + lift, 0.012, 0.265, 0.32, 0.25, skin)
    this.shape(true, 0, hip + 0.7 + lift, -0.018, 0.28, 0.18, 0.26, i % 2 ? '#554c42' : '#705c4a')
    if (i % 3 !== 1) this.shape(true, 0, hip + 0.72 + lift, 0.013, 0.34, 0.065, 0.32, '#baa175')
    this.shape(true, 0, hip + 0.435 + lift, 0.012, 0.31, 0.115, 0.29, '#dcc8a0')
    this.shape(false, 0.103, hip + 0.28 + lift, 0.135, 0.084, 0.24, 0.064, '#ccb68b', -0.16, 0.08)
    if (i % 2 === 0) this.shape(false, 0, hip + 0.21 + lift, -0.16, 0.26, 0.33, 0.14, '#877559')
    else this.shape(true, 0.12, hip + 0.6 + lift, -0.08, 0.14, 0.15, 0.16, '#68594a')
    for (const side of [-1, 1]) {
      const swing = side * stride
      this.shape(
        true,
        side * 0.093,
        0.35 + 0.09 * bend,
        0.13 * bend + swing * 0.076,
        0.14,
        0.46 - 0.16 * bend,
        0.15,
        '#53615e',
        1.24 * bend + swing * 0.38,
      )
      this.shape(true, side * 0.096, 0.15 + 0.08 * bend, 0.26 * bend + swing * 0.15, 0.12, 0.32, 0.13, '#53615e')
      this.shape(true, side * 0.096, 0.063, 0.05 + 0.25 * bend + swing * 0.15, 0.14, 0.105, 0.2, '#514a42')
      const greeting =
        walker.state === 'pause' && i === 3 && side === 1 ? Math.pow(0.5 + 0.5 * Math.sin(t * 0.74), 2) : 0
      const reach = walker.state === 'pause' && i === 6 ? 0.5 + 0.5 * Math.sin(t * 1.7 + side) : 0
      const gest = walker.state === 'pause' && i === 1 ? 0.08 * (1 + Math.sin(t * 1.5 + side)) : 0
      const handY = hip + 0.08 + lift + 0.45 * greeting + 0.17 * reach + gest
      const handZ = 0.11 - swing * 0.1 + 0.15 * reach + (seated ? 0.08 : 0)
      const handX = side * (0.21 + 0.12 * greeting)
      // Orient the sleeve between shoulder and hand, with both ends anchored.
      const dx = handX - side * 0.15,
        dy = handY - (hip + 0.35 + lift)
      const len = Math.hypot(dx, dy, handZ)
      this.shape(
        true,
        (handX + side * 0.15) / 2,
        handY - dy / 2,
        handZ / 2,
        0.12,
        len,
        0.12,
        coat,
        Math.atan2(handZ, dy),
        -Math.asin(dx / len),
      )
      this.shape(true, handX, handY, handZ, 0.1, 0.11, 0.1, skin)
      if (side === 1) {
        // A genuine local-to-town attachment frame for bags and a future umbrella.
        const hand = this.hands[i]
        hand.position.set(handX, handY, handZ).applyMatrix4(this.body.matrix)
        hand.rotation.y = walker.yaw
        if (i % 3 === 1) {
          this.shape(false, handX, handY - 0.17, handZ, 0.096, 0.23, 0.23, '#a98d6b')
          this.shape(true, handX, handY - 0.056, handZ, 0.06, 0.1, 0.12, '#776954')
        }
      }
    }
    if (i === 0) {
      const height = seated ? hip + 0.17 : hip - 0.12
      this.shape(
        false,
        seated ? 0 : 0.215,
        height,
        seated ? 0.28 : 0.1,
        0.32,
        0.05,
        0.22,
        '#e4d7b7',
        seated ? -0.33 : 1.2,
      )
      this.shape(
        false,
        seated ? 0 : 0.215,
        height - 0.019,
        seated ? 0.28 : 0.1,
        0.34,
        0.032,
        0.24,
        '#788c85',
        seated ? -0.33 : 1.2,
      )
    }
  }

  private birds() {
    const phase = this.elapsed % 42
    const u = Math.min(1, Math.max(0, (phase - 9) / 14))
    const arc = 2 * Math.PI * u,
      air = Math.sin(Math.PI * u)
    for (let i = 0; i < (this.compact ? 2 : 3); i++) {
      const h = air * (2.15 + 0.23 * i)
      const x = -2.1 + i * 0.46 + 1.9 * Math.sin(arc),
        z = 1.77 + 0.19 * i + 1.35 * (1 - Math.cos(arc))
      // The central stone landing in ENV.Root tops out at Y=.5475.
      this.anchor(x, 0.664 + h, z, 0.7 + i * 0.3 + arc)
      this.shape(true, 0, 0, 0, 0.16, 0.18, 0.32, '#7d8177')
      for (const side of [-1, 1]) this.shape(true, side * 0.036, -0.083, 0, 0.03, 0.064, 0.043, '#9a8369')
      this.shape(true, 0, 0.105, 0.12, 0.14, 0.14, 0.14, '#676f69')
      this.shape(true, 0, 0.09, 0.21, 0.07, 0.054, 0.08, '#b49568')
      for (const side of [-1, 1])
        this.shape(
          true,
          side * (0.07 + 0.09 * air),
          0.035,
          -0.03,
          0.09 + 0.25 * air,
          0.045,
          0.2,
          '#a8a99a',
          side * air * 0.26,
          side * air * 0.72 * Math.sin(this.elapsed * 9 + i),
        )
    }
  }

  private pose() {
    this.boxIndex = 0
    this.roundIndex = 0
    lanes.forEach((_, i) => this.vehicle(i))
    this.people.forEach((_, i) => this.resident(i))
    this.birds()
    if (this.night) {
      this.van.updateMatrix()
      this.lights.place(2, this.van, -1, 0.25, 0.7, 0.221)
    }
    this.boxes.count = this.boxIndex
    this.rounds.count = this.roundIndex
    this.boxes.instanceMatrix.needsUpdate = true
    this.rounds.instanceMatrix.needsUpdate = true
    this.painted = true
  }

  dispose() {
    this.unsubscribe()
    this.particles.dispose()
    this.umbrellas.dispose()
    this.river.dispose()
    this.district.dispose()
    this.lights.dispose()
    this.group.removeFromParent()
    for (const mesh of [this.boxes, this.rounds]) {
      mesh.dispose()
      mesh.geometry.dispose()
    }
    this.boxes.material.dispose()
  }
}
