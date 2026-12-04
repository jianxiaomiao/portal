import { CatmullRomCurve3, OrthographicCamera, Vector3, TOUCH } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { fromBlender, type Layout } from './model'
import type { Place } from '../content'
import { railStops } from './railStops'
import { townViews, type TownView } from './townViews'
export type View =
  Place | TownView | 'route' | 'exploded' | 'inside' | 'globe' | 'notes-book' | 'vehicle' | 'conveyor' | 'nx-window' | 'chat-link' | 'chat-intake' | 'chat-desk'
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
export class CameraRig {
  camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 3400)
  controls: OrbitControls
  view: View = 'home'
  aspect = 1
  width: number = townViews.home.width
  height: number = townViews.home.height
  private portrait = false
  private flight?: {
    from: Vector3
    to: Vector3
    target: Vector3
    old: Vector3
    zoom: number
    newZoom: number
    time: number
    duration: number
  }
  constructor(
    canvas: HTMLCanvasElement,
    private layout: Layout,
  ) {
    this.camera.layers.enable(2) // Static street scenery.
    this.camera.layers.enable(1) // Chapter overlays are visible to the viewer, outside the depth pass.
    this.controls = new OrbitControls(this.camera, canvas)
    Object.assign(this.controls, {
      enableDamping: true,
      dampingFactor: 0.1,
      enablePan: false,
      minPolarAngle: 0.16,
      maxPolarAngle: 1.49,
      minZoom: 0.12,
      maxZoom: 3.1,
      rotateSpeed: 0.62,
      zoomSpeed: 0.9,
    })
    this.controls.touches.TWO = TOUCH.DOLLY_ROTATE
    this.setInitial(canvas.clientWidth / Math.max(1, canvas.clientHeight) < 1.18)
    this.controls.update()
  }
  private setInitial(portrait: boolean) {
    this.portrait = portrait
    const shot = portrait ? townViews.portrait : townViews.home
    this.controls.target.fromArray(shot.target)
    this.camera.position.copy(this.controls.target).add(v(...shot.offset))
    this.width = shot.width
    this.height = shot.height
  }
  resize(w: number, h: number) {
    this.aspect = w / Math.max(h, 1)
    const portrait = this.aspect < 1.18
    if (this.portrait !== portrait && this.view === 'home' && this.scrollTarget === null && !this.leftRail) {
      this.flight = undefined
      this.entering = false
      this.controls.enabled = true
      this.controls.enableDamping = true
      this.camera.zoom = 1
      this.setInitial(portrait)
      this.controls.update()
    }
    if (this.eyeCurve && this.aspect !== this.curveAspect) this.eyeCurve = undefined
    this.portrait = portrait
    this.frustum()
  }
  private frustum() {
    this.camera.top = Math.max(this.height, this.width / this.aspect) / 2
    this.camera.bottom = -this.camera.top
    this.camera.right = this.camera.top * this.aspect
    this.camera.left = -this.camera.right
    this.camera.updateProjectionMatrix()
  }
  entering = false
  private entryTime = 0
  private entryLast = 0
  readonly reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
  enter() {
    this.camera.zoom = .73
    this.camera.position.add(v(-8,5,4))
    this.go('home')
    this.entering = true
    this.entryTime = 0
    this.entryLast = performance.now()
    this.flight!.duration = 2650
  }
  skipEntry() {
    if (this.entering && this.flight) {
      this.entering = false
      this.update(this.flight.time + this.flight.duration)
    }
  }
  go(view: View, tracked?: Vector3) {
    this.entering = false
    this.view = view
    this.controls.minPolarAngle = view === 'plan' ? 0.00001 : 0.16
    let target: Vector3, eye: Vector3, width: number, height: number
    if (view === 'home' || view === 'plan' || view === 'reverse' ||
        view === 'residential' || view === 'market' || view === 'quay') {
      const shot = townViews[view === 'home' && this.portrait ? 'portrait' : view]
      target = v(...shot.target)
      eye = target.clone().add(v(...shot.offset))
      width = shot.width
      height = shot.height
    } else if (view === 'chat-link') {
      target = v(-12,5,-.7)
      eye = target.clone().add(v(25,13,7))
      width = 23
      height = 14
    } else if (view === 'chat-intake' || view === 'chat-desk') {
      const point = view === 'chat-desk' ? 'SupportDesk' : 'MessageIntake'
      target = fromBlender(this.layout.anchors['NC.Anchor.' + point])
      target.x -= .65
      target.y += 2.1
      eye = target.clone().add(v(1.6,2.8,13))
      width = 12
      height = 10
    } else if (view === 'nx-window') {
      target = v(-12.4, 1.8, -3.65)
      eye = target.clone().add(v(.42, .72, 3.9))
      width = 9.6
      height = 6.4
    } else if (view === 'route') {
      target = v(0, 3.5, -5)
      eye = target.clone().add(v(2, 22, 32))
      width = 36
      height = 20
    } else if (view === 'vehicle') {
      target = tracked!.clone().add(v(0, 0.52, 0))
      eye = target.clone().add(v(3, 18, 10))
      width = 8.6
      height = 6.1
    } else if (view === 'conveyor') {
      target = fromBlender(this.layout.anchors['FO.Anchor.Dispatch']).add(
        v(0, 0.46, 0),
      )
      eye = target.clone().add(v(3, 8, 12))
      width = 8.7
      height = 4.4
    } else if (view === 'hub') {
      target = fromBlender(this.layout.anchors['ENV.Anchor.Focus'])
      eye = target.clone().add(v(8, 12, 17))
      width = 10
      height = 8
    } else if (view === 'globe') {
      target = fromBlender(this.layout.anchors['ST.Anchor.Frostwick'])
      eye = target.clone().add(v(3, 7, 15))
      width = 1.65
      height = 1.3
    } else if (view === 'notes-book') {
      const notesAnchor = this.layout.anchors['ST.Anchor.Notes']
      target = notesAnchor ? fromBlender(notesAnchor) : v(11.6, 1.35, 6.2)
      eye = target.clone().add(v(2.6, 6.4, 7.2))
      width = 3.2
      height = 2.4
    } else if (view === 'inside' || view === 'exploded') {
      target = view === 'inside' ? v(11.4, 1.4, 5.6) : v(10.6, 3.2, 4.5)
      eye = target.clone().add(v(8, 17, 17))
      width = view === 'inside' ? 9.3 : 22.8
      height = view === 'inside' ? 7.3 : 16.2
    } else {
      const focus = fromBlender(this.layout.anchors[view + '.Anchor.Focus'])
      eye = fromBlender(this.layout.anchors[view + '.Anchor.CameraEye'])
      // Keep the validated viewing direction and frame the whole facade, including its roof.
      target = focus
        .clone()
        .lerp(fromBlender(this.layout.anchors[view + '.Anchor.Pick']), 0.68)
      eye.add(target.clone().sub(focus))
      width = 13.9
      height = 10.6
    }
    // Preserve apparent scale at the first frame when changing orthographic bounds.
    const prev = this.camera.top
    this.width = width
    this.height = height
    this.frustum()
    this.camera.zoom *= this.camera.top / prev
    this.camera.updateProjectionMatrix()
    this.controls.enableDamping = false
    this.controls.update()
    this.controls.enabled = false
    this.flight = {
      from: this.camera.position.clone(),
      old: this.controls.target.clone(),
      to: eye,
      target,
      zoom: this.camera.zoom,
      newZoom: 1,
      time: performance.now(),
      duration: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 1
        : 780,
    }
  }
  private followDelta = new Vector3()
  follow(position: Vector3) {
    if (this.view !== 'vehicle') return
    const target = this.flight?.target ?? this.controls.target
    this.followDelta.copy(position)
    this.followDelta.y += 0.52
    this.followDelta.sub(target)
    if (this.flight) {
      this.flight.to.add(this.followDelta)
      this.flight.target.add(this.followDelta)
    } else {
      this.camera.position.add(this.followDelta)
      this.controls.target.add(this.followDelta)
    }
  }
  resumeFlight(pausedAt: number, now: number) {
    if (this.flight) this.flight.time += now - Math.max(pausedAt, this.flight.time)
    this.entryLast = now
  }
  private curveAspect = 0
  trialOpen = false
  private trialShift = 0
  get trialFramed() { return this.trialOpen && this.trialShift >= .96 && !this.returnPose }
  private leftRail = false
  private returnPose?: { eye: Vector3; target: Vector3; top: number; time: number }
  private scrollTarget: number | null = null
  private scrollCurrent = 0
  private scrollLast = 0
  private eyeCurve?: CatmullRomCurve3
  private targetCurve?: CatmullRomCurve3
  private railShots?: { at: number; width: number; height: number }[]
  private onRailStep?: (p: number) => void
  private showcaseKeys: { at: number; view: View }[] = [
    { at: railStops.home, view: 'home' },
    { at: railStops.NX, view: 'NX' },
    { at: railStops.FO, view: 'FO' },
    { at: railStops.NC, view: 'NC' },
    { at: railStops.ST, view: 'ST' },
    { at: 0.86, view: 'exploded' },
    { at: railStops.inside, view: 'inside' },
  ]
  private shotFor(view: View) {
    let target: Vector3, eye: Vector3, width: number, height: number
    if (view === 'home') {
      const shot = this.portrait ? townViews.portrait : townViews.home
      target = v(...shot.target)
      eye = target.clone().add(v(...shot.offset))
      width = shot.width
      height = shot.height
    } else if (view === 'notes-book') {
      const notesAnchor = this.layout.anchors['ST.Anchor.Notes']
      target = notesAnchor ? fromBlender(notesAnchor) : v(11.6, 1.35, 6.2)
      eye = target.clone().add(v(2.6, 6.4, 7.2))
      width = 3.2
      height = 2.4
    } else if (view === 'exploded' || view === 'inside') {
      target = view === 'inside' ? v(11.4, 1.4, 5.6) : v(10.6, 3.2, 4.5)
      eye = target.clone().add(v(8, 17, 17))
      width = view === 'inside' ? 9.3 : 22.8
      height = view === 'inside' ? 7.3 : 16.2
    } else {
      const focus = fromBlender(this.layout.anchors[view + '.Anchor.Focus'])
      eye = fromBlender(this.layout.anchors[view + '.Anchor.CameraEye'])
      target = focus
        .clone()
        .lerp(fromBlender(this.layout.anchors[view + '.Anchor.Pick']), 0.68)
      eye.add(target.clone().sub(focus))
      width = 13.9
      height = 10.6
    }
    if (view === 'NX' || view === 'FO' || view === 'NC') {
      // Move the subject slightly up and right within the same isometric projection.
      const forward = target.clone().sub(eye).normalize()
      const right = forward.clone().cross(this.camera.up).normalize()
      const up = right.clone().cross(forward)
      const offset = right.multiplyScalar(this.portrait ? -.28 : -.8).addScaledVector(up, -.48)
      target.add(offset)
      eye.add(offset)
      width = 15.6
      height = 12.1
    }
    return { target, eye, width, height }
  }
  private ensureRail() {
    if (this.eyeCurve && this.targetCurve && this.railShots) return
    this.curveAspect = this.aspect
    const shots = this.showcaseKeys.map((k) => ({ at: k.at, ...this.shotFor(k.view) }))
    this.eyeCurve = new CatmullRomCurve3(shots.map((s) => s.eye), false, 'centripetal', 0.5)
    this.targetCurve = new CatmullRomCurve3(shots.map((s) => s.target), false, 'centripetal', 0.5)
    this.railShots = shots.map((s) => ({ at: s.at, width: s.width, height: s.height }))
  }
  setRailListener(fn?: (p: number) => void) {
    this.onRailStep = fn
  }
  setScrollProgress(progress: number | null) {
    if (progress === null) {
      this.leftRail = this.leftRail || this.scrollTarget !== null
      this.returnPose = undefined
      this.scrollTarget = null
      this.controls.enabled = true
      this.controls.enableDamping = true
      return
    }
    this.ensureRail()
    const p = Math.max(0, Math.min(1, progress))
    this.flight = undefined
    this.entering = false
    this.controls.enabled = false
    if (this.scrollTarget === null) {
      this.scrollCurrent = p
      this.scrollLast = performance.now()
      if (this.leftRail && !this.reduceMotion.matches) {
        this.returnPose = { eye: this.camera.position.clone(), target: this.controls.target.clone(),
          top: this.camera.top / this.camera.zoom, time: this.scrollLast }
      }
      this.leftRail = false
      this.applyRailPose(p)
    }
    this.scrollTarget = p
  }
  private applyRailPose(p: number) {
    this.ensureRail()
    const u = Math.max(0, Math.min(1, p))
    const n = this.railShots!.length - 1
    let seg = 0
    for (let i = 0; i < n; i++) {
      if (u >= this.railShots![i].at && u <= this.railShots![i + 1].at) {
        seg = i
        break
      }
    }
    const a = this.railShots![seg]
    const b = this.railShots![seg + 1]
    const segT = b.at > a.at ? (u - a.at) / (b.at - a.at) : 0
    const smoothT = segT * segT * (3 - 2 * segT)
    const curveU = Math.max(0, Math.min(1, (seg + segT) / n))
    this.eyeCurve!.getPoint(curveU, this.camera.position)
    this.targetCurve!.getPoint(curveU, this.controls.target)
    this.width = a.width + (b.width - a.width) * smoothT
    this.height = a.height + (b.height - a.height) * smoothT
    this.camera.zoom = 1
    this.frustum()
    if (this.returnPose) {
      const t = Math.min(1, (performance.now() - this.returnPose.time) / 620)
      const eased = t * t * (3 - 2 * t)
      this.camera.position.lerp(this.returnPose.eye, 1 - eased)
      this.controls.target.lerp(this.returnPose.target, 1 - eased)
      this.camera.zoom = this.camera.top / (this.returnPose.top * (1 - eased) + this.camera.top * eased)
      this.camera.updateProjectionMatrix()
      if (t === 1) this.returnPose = undefined
    }
    this.camera.lookAt(this.controls.target)
    // Orthographic framing keeps the station pose intact on return.
    if (this.trialShift) {
      const narrow = this.controls.domElement!.clientWidth <= 780
      this.camera.translateX(narrow ? 0 : (this.camera.right - this.camera.left) * .16 * this.trialShift)
      this.camera.translateY(narrow ? -this.camera.top * .53 * this.trialShift : 0)
    }
    this.camera.updateMatrixWorld()
    this.controls.dispatchEvent({ type: 'change' })
    this.onRailStep?.(u)
  }
  update(now: number) {
    if (this.scrollTarget !== null) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.scrollLast) / 1000))
      this.scrollLast = now
      const goal = Number(this.trialOpen)
      this.trialShift += (goal - this.trialShift) * (this.reduceMotion.matches ? 1 : 1 - Math.exp(-dt * 8))
      if (Math.abs(goal - this.trialShift) < .0005) this.trialShift = goal
      const diff = this.scrollTarget - this.scrollCurrent
      if (this.reduceMotion.matches || Math.abs(diff) < 0.00025) {
        this.scrollCurrent = this.scrollTarget
      } else {
        // Velocity-clamped 1D damping: always cruises sequentially along the rail, never shortcuts!
        const alpha = 1 - Math.exp(-dt * 5.8)
        const maxStep = 0.44 * dt
        const step = Math.max(-maxStep, Math.min(maxStep, diff * alpha))
        this.scrollCurrent += step
      }
      this.applyRailPose(this.scrollCurrent)
      return
    }
    const f = this.flight
    if (!f) {
      this.controls.update()
      return
    }
    if (this.entering) {
      if (this.reduceMotion.matches) this.entryTime = f.duration
      if (!document.hidden) this.entryTime += Math.max(0, Math.min(now-this.entryLast,60))
      this.entryLast = now
      now = f.time + this.entryTime
    }
    const u = Math.max(0, Math.min(1, (now - f.time) / f.duration)),
      t = u * u * (3 - 2 * u)
    this.controls.target.lerpVectors(f.old, f.target, t)
    this.camera.position.lerpVectors(f.from, f.to, t)
    this.camera.zoom = Math.exp(Math.log(f.zoom) * (1 - t))
    this.camera.updateProjectionMatrix()
    this.camera.lookAt(this.controls.target)
    this.camera.updateMatrixWorld()
    // Flights move the camera directly while OrbitControls input is disabled.
    this.controls.dispatchEvent({ type: 'change' })
    if (u >= 1) {
      this.entering = false
      this.flight = undefined
      this.controls.enabled = true
      this.controls.enableDamping = true
      this.controls.update()
    }
  }
  zoom(by: number) {
    if (!this.flight) {
      this.camera.zoom = Math.max(
        this.controls.minZoom,
        Math.min(this.controls.maxZoom, this.camera.zoom * by),
      )
      this.camera.updateProjectionMatrix()
    }
  }
  get moving() {
    return !!this.flight
  }
  dispose() {
    this.controls.dispose()
  }
}
