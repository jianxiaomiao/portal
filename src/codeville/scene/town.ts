import { Climate } from './climate'
import { ResourceLayers } from './resourceLayers'
import { festivalLoader } from './festivals'
import type { WorldState } from '../worldState'
import type { ModelFormat } from './model'
import { SupportChat } from '../support-chat/director'
import type { Scenario as ChatScenario } from '../support-chat/story'
import { ApiRequest } from '../api-request/director'
import type { Options } from '../api-request/story'
import { Journey } from '../journey/director'
import type { Scenario } from '../journey/story'
import { MotionDirector } from './motion/director'
import { prepareWaterway } from './waterway'
import { CloudSea } from './cloud-sea/index.js'
import { prepareHomeClouds } from './cloud-sea/prepare-home'
import type { Neighborhood } from './neighborhood'
import { Atmosphere, type Theme } from './atmosphere'
import {
  Scene,
  WebGLRenderer,
  Color,
  HemisphereLight,
  DirectionalLight,
  PointLight,
  PlaneGeometry,
  BoxGeometry,
  CanvasTexture,
  Texture,
  MeshStandardMaterial,
  ShaderMaterial,
  Mesh,
  PMREMGenerator,
  Vector3,
  ACESFilmicToneMapping,
  SRGBColorSpace,
  type WebGLRenderTarget,
} from 'three'
import { fromBlender } from './model'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import {
  loadTown,
  disposeModel,
  type Registry,
  type Layout,
} from './model'
import { CameraRig } from './camera'
import { TownShadows } from './shadows'
import { Studio } from './studio'
import { Picking } from './picking'
import { Stats } from './stats'
import { spots, assets, type Place, type Hotspot } from '../content'
export type Quality = 'auto' | 'high' | 'low'
type Events = {
  stage: (label: import('./model').LoadStage) => void
  progress: (v: number, total: number, assetBytes: number) => void
  pick: (v: Place | null) => void
  hover: (v: Place | undefined, x: number, y: number) => void
  status: () => void
  lost: () => void
  pins: (v: { key: Hotspot; x: number; y: number }[]) => void
}
export class Town {
  journeyError = ''
  private chapter?: Journey | ApiRequest | SupportChat
  get chat() { return this.chapter instanceof SupportChat ? this.chapter : undefined }
  startChat(scenario: ChatScenario, auto: boolean) {
    this.startChapter(() => new SupportChat(this,scenario,auto))
  }
  get journey() { return this.chapter instanceof Journey ? this.chapter : undefined }
  get api() { return this.chapter instanceof ApiRequest ? this.chapter : undefined }
  togglePlayback() {
    if (this.chapter && !this.chapter.finished) this.chapter.playing = !this.chapter.playing
    this.events.status()
  }
  startApi(options: Options, auto: boolean) {
    this.startChapter(() => new ApiRequest(this,options,auto))
  }
  startJourney(s: Scenario, auto: boolean) {
    this.startChapter(() => new Journey(this,s,auto))
  }
  private startChapter(create: () => Journey | ApiRequest | SupportChat) {
    this.endJourney()
    this.journeyError = ''
    try { if (this.ready) this.chapter = create() }
    catch (error) { this.abortJourney(error) }
    this.events.status()
  }
  private abortJourney(error: unknown) {
    this.select(null)
    this.journeyError = error instanceof Error ? error.message : '剧情中断'
    this.events.pick(null)
  }
  nextJourneyStep() {
    try { this.chapter?.next() } catch (error) { this.abortJourney(error) }
  }
  endJourney() {
    this.chapter?.release()
    this.chapter = undefined
  }
  motion?: MotionDirector
  shadowInterval: number | undefined =
    __CV_INSPECT__ && new URLSearchParams(location.search).get('shadow') === 'frame' ? 0 : undefined
  private modelFile = ''
  private sky = new HemisphereLight()
  atmosphere: Atmosphere
  private lastShadow = 0
  scene = new Scene()
  renderer: WebGLRenderer
  stats: Stats
  rig?: CameraRig
  studio?: Studio
  registry?: Registry
  layout?: Layout
  selected: Place | null = null
  quality: Quality = 'high'
  private picker?: Picking
  private layers = new ResourceLayers()
  private unsubscribe: () => void
  private pausedAt: number | null = null
  private resizePending = false
  private frame = 0
  private last = 0
  private env?: WebGLRenderTarget
  private shadow = new TownShadows()
  private sun = new DirectionalLight(0xffefd9, 2.65)
  private clouds?: CloudSea
  private neighborhood?: Neighborhood
  private slowSeconds = 0
  private slowFrames = 0
  private shedScenery = false
  private unseenBookMesh?: Mesh
  private bookCover?: MeshStandardMaterial
  private bookGlowUntil = 0
  private mountUnseenRealmCover(layout: Layout) {
    const anchor = layout.anchors['ST.Anchor.Notes']
    if (!anchor) return
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 640
    const ctx = c.getContext('2d')
    if (ctx) {
      // Deep teal bookcloth cover matching The Unseen Realm
      ctx.fillStyle = '#18313b'
      ctx.fillRect(0, 0, 512, 640)
      // Double gold-foil hairline borders
      ctx.strokeStyle = '#dfc48d'
      ctx.lineWidth = 5
      ctx.strokeRect(26, 26, 460, 588)
      ctx.lineWidth = 2
      ctx.strokeRect(40, 40, 432, 560)
      // Top gold title
      ctx.fillStyle = '#e7cf9c'
      ctx.textAlign = 'center'
      ctx.font = '600 22px Georgia, serif'
      ctx.fillText('THE UNSEEN REALM', 256, 124)
      // Central compass circle + manta silhouette
      ctx.strokeStyle = '#d7b97e'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(256, 308, 108, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(256, 308, 86, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = '#89b49f'
      ctx.beginPath()
      ctx.moveTo(256, 238)
      ctx.quadraticCurveTo(334, 274, 342, 306)
      ctx.quadraticCurveTo(286, 326, 256, 376)
      ctx.quadraticCurveTo(226, 326, 170, 306)
      ctx.quadraticCurveTo(178, 274, 256, 238)
      ctx.fill()
      // Gold star in manta center
      ctx.fillStyle = '#f4dfad'
      ctx.beginPath()
      ctx.arc(256, 302, 10, 0, Math.PI * 2)
      ctx.fill()
      // Bottom Chinese title
      ctx.fillStyle = '#e7cf9c'
      ctx.font = '500 32px "Songti SC", Georgia, serif'
      ctx.fillText('不可见之境', 256, 518)
    }
    const tex = new CanvasTexture(c)
    tex.colorSpace = SRGBColorSpace
    const coverMat = new MeshStandardMaterial({
      map: tex, roughness: 0.58, metalness: 0.14,
      emissive: 0xe5bc79, emissiveIntensity: 0, emissiveMap: tex,
    })
    this.bookCover = coverMat
    const spineMat = new MeshStandardMaterial({ color: '#142932', roughness: 0.72 })
    const pageMat = new MeshStandardMaterial({ color: '#e6d7b7', roughness: 0.85 })
    const book = new Mesh(new BoxGeometry(0.68, 0.065, 0.86), [
      pageMat,
      spineMat,
      coverMat,
      spineMat,
      pageMat,
      pageMat,
    ])
    const pos = fromBlender(anchor)
    book.position.set(pos.x, pos.y + 0.015, pos.z)
    book.rotation.y = 0.06
    book.castShadow = true
    book.receiveShadow = true
    this.unseenBookMesh = book
    this.scene.add(book)
  }
  private floor: Mesh<PlaneGeometry, ShaderMaterial>
  private resize: ResizeObserver
  private ready = false
  private closed = false
  private lastStats = 0
  private modelCount = 0
  constructor(
    readonly canvas: HTMLCanvasElement,
    private events: Events,
    private world: WorldState,
  ) {
    // Acquire the actual rendering context once, so an unavailable GPU can
    // take the static reading path before Three.js initialises its renderer.
    const context = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'high-performance' })
    if (!context) throw new Error('WebGL 2 unavailable')
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.renderer.outputColorSpace = SRGBColorSpace
    this.renderer.toneMapping = ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 0.94
    this.stats = new Stats(this.renderer, () => this.shadow.enabled)
    this.scene.background = new Color('#f1efe6')
    this.scene.add(this.sky)
    this.atmosphere = new Atmosphere(this.scene,this.sky,this.sun,this.renderer,new Climate(world.state),world.state.timeOfDay)
    this.unsubscribe = world.subscribe((state, previous) => {
      this.atmosphere.climate.set(state)
      if (state.timeOfDay !== previous.timeOfDay) this.setTheme(state.timeOfDay)
      if (state.festival !== previous.festival) this.syncFestival()
    })
    this.sun.position.set(-18, 30, 20)
    this.sun.castShadow = false
    this.scene.add(this.sun, this.sun.target)
    this.floor = new Mesh(new PlaneGeometry(200, 200), this.shadow.ground)
    this.floor.rotation.x = -Math.PI / 2
    this.floor.position.y = -1.16
    this.floor.receiveShadow = true
    this.scene.add(this.floor)
    this.resize = new ResizeObserver(() => this.resizeToCanvas())
    this.resize.observe(canvas)
    canvas.addEventListener(
      'webglcontextlost',
      (e) => {
        e.preventDefault()
        if (!this.closed) this.events.lost()
      },
      { signal: this.layers.signal },
    )
    this.resizeToCanvas()
  }
  private resizeToCanvas() {
    if (this.closed) return
    // Keep the last drawing buffer visible until playback resumes.
    if (this.ready && this.pausedAt !== null) {
      this.resizePending = true
      return
    }
    this.resizePending = false
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight
    if (!w || !h) return
    const low =
      this.quality === 'low' ||
      (this.quality === 'auto' &&
        (w < 660 || matchMedia('(pointer:coarse)').matches))
    const pixelRatioLimit = this.quality === 'high' ? 2 : low ? 1 : 1.65
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, pixelRatioLimit))
    this.renderer.setSize(w, h, false)
    this.shadow.enabled = !low
    this.clouds?.setDetail(low || this.shedScenery ? 0 : this.quality === 'high' ? 2 : 1)
    this.syncNeighborhood()
    this.shadow.dirty = true
    this.rig?.resize(w, h)
  }
  private syncNeighborhood() {
    if (!this.ready || !this.motion || !this.registry) return
    const compact = matchMedia('(max-width:780px), (pointer:coarse)').matches || !this.shadow.enabled || this.shedScenery
    const motion = this.motion, registry = this.registry
    void this.layers.select('living', compact ? 'neighborhood-small' : 'neighborhood', async signal => {
      const { Neighborhood } = await import('./neighborhood')
      signal.throwIfAborted()
      const scenery = new Neighborhood(this.world, motion.tracks.vehicle.rest.node, compact, this.atmosphere.climate, registry.get('ST.Move.Roof'))
      return {
        attach: () => {
          scenery.district.attachAwnings(registry.surfaces.filter(mesh => mesh.name.includes('DistrictMarket')))
          this.neighborhood = scenery
          motion.vehiclePace = () => scenery.vanSpeed()
          scenery.group.visible = !this.chapter && !this.selected
          this.scene.add(scenery.group)
          this.clouds!.attachWeather(scenery.particles.mesh)
        },
        dispose: () => {
          scenery.dispose()
          if (this.neighborhood === scenery) {
            this.neighborhood = undefined
            motion.vehiclePace = undefined
          }
        },
      }
    }).catch(error => console.warn('街区动态层加载失败', error))
  }
  private syncFestival() {
    const id = this.world.state.festival
    const entry = this.world.calendar.registry.find(item => item.id === id)
    const load = festivalLoader(entry, () => ({
      scene: this.scene, tint: this.atmosphere.festivalTint, snowCover: this.atmosphere.climate.snowCover,
      night: () => this.atmosphere.night.value, fish: () => this.neighborhood?.river.fish,
    }))
    void this.layers.select('overlay', load ? id : undefined, load)
      .catch(error => console.warn('节日扩展包加载失败', error))
  }
  setTheme(theme: Theme) {
    this.atmosphere.theme = theme
    this.events.status()
  }
  setQuality(q: Quality) {
    this.shedScenery = false
    this.slowSeconds = this.slowFrames = 0
    this.quality = q
    this.resizeToCanvas()
    this.events.status()
  }
  async load(model: ModelFormat, behindOpening = false) {
    const cloudData = behindOpening ? prepareHomeClouds(this.layers.signal) : undefined
    const data = await this.layers.loadBase(async signal => {
      const modelData = await loadTown(model, signal, this.events.progress, this.events.stage)
      return { ...modelData, dispose: () => disposeModel(modelData.scene) }
    })
    if (this.closed) return
    this.events.stage('正在准备首帧')
    this.registry = data.registry
    this.layout = data.layout
    this.scene.add(data.scene)
    // Let the loading panel paint after ownership transfers to this Town.
    await new Promise(resolve => setTimeout(resolve, 0))
    if (this.closed) return
    if (behindOpening) {
      // Upload the GLB atlases before reflection and shadow draws fill the GPU queue.
      const textures = new Set<Texture>()
      for (const mesh of data.registry.surfaces) {
        for (const material of [mesh.material].flat()) {
          for (const value of Object.values(material)) {
            if (value instanceof Texture) textures.add(value)
          }
        }
      }
      for (const texture of textures) {
        this.renderer.initTexture(texture)
        await new Promise(resolve => setTimeout(resolve, 0))
        if (this.closed) return
      }
    }
    this.modelFile = data.modelFile
    this.modelCount = 1
    for (const m of data.registry.surfaces) {
      const materials = Array.isArray(m.material) ? m.material : [m.material]
      m.castShadow = materials.some((v) => !v.transparent)
      m.receiveShadow = true
    }
    this.motion = new MotionDirector(data.registry, data.layout)
    const meshes: Mesh[] = []
    data.scene.traverse((o) => {
      if (o instanceof Mesh) meshes.push(o)
    })
    prepareWaterway(meshes, this.atmosphere.climate)
    this.shadow.attach(meshes)
    this.motion.finishShaders()
    this.atmosphere.finish(data.registry)
    if (behindOpening) await new Promise(resolve => setTimeout(resolve, 0))
    if (this.closed) return
    const pm = new PMREMGenerator(this.renderer),
      room = new RoomEnvironment()
    try {
      this.env = pm.fromScene(room, 0.04)
      this.scene.environment = this.env.texture
    } finally {
      room.dispose()
      pm.dispose()
    }
    const cloudStart = performance.now()
    const prepared = await cloudData
    if (this.closed) return
    this.clouds = new CloudSea(this.sun.position, meshes, this.renderer, prepared, this.atmosphere.climate)
    this.scene.add(this.clouds.group)
    this.rig = new CameraRig(this.canvas, data.layout)
    this.studio = new Studio(data.layout, data.registry)
    this.mountUnseenRealmCover(data.layout)
    this.resizeToCanvas()
    this.stats.timing.cloudInitMs = performance.now() - cloudStart
    if (behindOpening) {
      this.clouds.warmPrograms(this.renderer, this.scene, this.rig.camera)
      const gl = this.renderer.getContext()
      const parallel = gl.getExtension('KHR_parallel_shader_compile')
      const programs = this.renderer.info.programs ?? []
      gl.flush()
      do {
        await new Promise(resolve => setTimeout(resolve, 16))
        if (this.closed) return
      } while (parallel && programs.some(p => !gl.getProgramParameter(p.program, parallel.COMPLETION_STATUS_KHR)))
    }
    const first = performance.now()
    this.shadow.render(this.renderer, this.scene, this.floor)
    if (behindOpening) {
      // Let the pen paint while the driver finishes the first shadow maps.
      const gl = this.renderer.getContext() as WebGL2RenderingContext
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      gl.flush()
      if (fence) {
        try {
          while (!this.closed && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
            await new Promise(resolve => setTimeout(resolve, 16))
          }
        } finally {
          gl.deleteSync(fence)
        }
      }
      if (this.closed) return
    }
    this.clouds!.render(this.renderer, this.scene, this.rig.camera)
    const entry = performance
      .getEntriesByName(new URL(assets + this.modelFile, location.href).href)
      .at(-1) as PerformanceResourceTiming | undefined
    Object.assign(this.stats.timing, data.timing, {
      firstRenderMs: performance.now() - first,
      transferBytes: entry?.transferSize ?? 0,
      encodedBytes: entry?.encodedBodySize ?? 0,
    })
    this.events.stage('正在启用选取')
    await Promise.resolve()
    if (this.closed) return
    this.picker = new Picking(
      this.canvas,
      this.rig.camera,
      data.registry,
      this.events.pick,
      (id, x, y) => {
        this.motion!.tracks.plaza.hover = id === 'hub'
        this.events.hover(id, x, y)
      },
      () => !!this.rig?.moving && !this.rig.entering,
      (ray,limit,pan) => {
        if(!this.studio?.inside && !this.chapter && !this.selected)
          this.neighborhood?.react(ray,limit,data.scene.getObjectByName('Quay.Water') as Mesh|undefined,this.canvas,pan)
      },
    )
    this.ready = true
    this.layers.firstFrameRendered()
    this.syncNeighborhood()
    this.syncFestival()
    this.stats.timing.readyMs = performance.now()
    this.last = performance.now()
    if (this.pausedAt === null) this.frame = requestAnimationFrame(this.draw)
  }
  setPaused(paused: boolean) {
    if (this.closed || paused === (this.pausedAt !== null)) return
    const now = performance.now()
    if (paused) {
      cancelAnimationFrame(this.frame)
      this.pausedAt = now
    } else {
      this.rig?.resumeFlight(this.pausedAt!, now)
      this.pausedAt = null
      if (this.resizePending) this.resizeToCanvas()
      this.last = now
      if (this.ready) this.frame = requestAnimationFrame(this.draw)
    }
  }
  observeVehicle() {
    if (!this.selected && this.motion)
      this.rig?.go('vehicle', this.motion.tracks.vehicle.rest.node.position)
  }
  observeConveyor() {
    if (this.selected === 'FO')
      this.rig?.go(this.rig.view === 'conveyor' ? 'FO' : 'conveyor')
  }
  select(place: Place | null) {
    if (!this.ready) return
    this.endJourney()
    this.selected = place
    this.studio!.set(false)
    this.rig!.go(place ?? 'home')
    this.shadow.dirty = true
    this.events.pins([])
    this.events.status()
  }
  openStudio(open: boolean) {
    if (this.selected !== 'ST') return
    this.studio!.set(open)
    this.rig!.go(open ? 'exploded' : 'ST')
    this.events.pins([])
    this.shadow.dirty = true
    this.events.status()
  }
  interior() {
    if (this.selected !== 'ST' || this.studio!.progress !== 1) return
    this.studio!.observe()
    this.rig!.go('inside')
    this.shadow.dirty = true
    this.events.status()
  }
  globe() {
    if (this.selected === 'ST' && this.studio?.inside) {
      this.rig!.go('globe')
      this.events.pins([])
      this.events.status()
    }
  }
  private draw = (now: number) => {
    if (this.closed || this.pausedAt !== null || !this.rig || !this.studio) return
    this.frame = requestAnimationFrame(this.draw)
    // The first RAF timestamp can precede completion of the initial render.
    const dt = Math.max(0, now - this.last)
    this.last = now
    const motion = this.motion!
    let storyMoved = false
    try { storyMoved = !!this.chapter?.tick(dt / 1000) && !!this.journey }
    catch (error) { this.abortJourney(error) }
    const wide = !this.chapter && !this.rig.moving && ['home','plan','reverse'].includes(this.rig.view)
    const depthInterval = this.shadowInterval ?? (wide ? 250 : 125)
    if (
      ((motion.step(dt / 1000) || storyMoved) &&
        now - this.lastShadow >= depthInterval) ||
      motion.dirty
    ) {
      this.shadow.dirty = true
      motion.dirty = false
      this.lastShadow = now
    }
    this.atmosphere.festivalTint.set(0,0,0)
    this.layers.stepOverlay(dt/1000, motion.active && motion.level > 0)
    this.atmosphere.step(dt/1000,motion.active && motion.level > 0)
    const scenery = this.neighborhood
    if (scenery) {
      scenery.group.visible = !this.chapter && !this.selected
      if (this.quality === 'auto' && !this.shedScenery && scenery.group.visible && !document.hidden && dt > 0) {
        this.slowSeconds += Math.min(dt,250) / 1000
        this.slowFrames++
        if (this.slowSeconds >= 4) {
          this.shedScenery = this.slowFrames / this.slowSeconds < 24
          this.slowSeconds = this.slowFrames = 0
          if (this.shedScenery) { this.clouds?.setDetail(0); this.syncNeighborhood() }
        }
      }
      this.neighborhood?.update(dt/1000,motion.active && motion.level > 0)
    }
    this.clouds?.step(dt / 1000, motion.active && motion.level > 0)
    if(scenery) motion.tracks.vehicle.bounce=scenery.bounce(2)
    this.rig.follow(motion.tracks.vehicle.rest.node.position)
    this.rig.update(now)
    this.neighborhood?.faceReply(this.rig.camera,this.canvas)
    if (this.bookGlowUntil && this.bookCover) {
      const remaining = Math.max(0, Math.min(1, (this.bookGlowUntil - now) / 600))
      this.bookCover.emissiveIntensity = this.rig.reduceMotion.matches && remaining > 0 ? .27 : .8 * remaining
      if (!remaining) this.bookGlowUntil = 0
    }
    this.chat?.faceCamera()
    if (this.studio.step(Math.min(0.15, dt / 1000))) this.shadow.dirty = true
    this.neighborhood?.particles.update(this.studio.inside)
    this.shadow.render(this.renderer, this.scene, this.floor)
    this.clouds!.render(this.renderer, this.scene, this.rig.camera)
    this.stats.record(dt, now, this.shadow.calls, this.shadow.triangles)
    if (this.studio.inside && this.rig.view !== 'globe')
      this.events.pins(
        spots.map((key) => ({ key, ...this.project('ST.Anchor.' + key) })),
      )
    if (now - this.lastStats > 160) {
      this.lastStats = now
      this.events.status()
    }
  }
  project(id: string) {
    const p = this.registry!.get(id)
      .getWorldPosition(new Vector3())
      .project(this.rig!.camera)
    return {
      x: ((p.x + 1) / 2) * this.canvas.clientWidth,
      y: ((1 - p.y) / 2) * this.canvas.clientHeight,
    }
  }
  private trialLight = new PointLight(0xffab68, 0, 4)
  private trialRelease?: () => void
  private trialPosition = new Vector3()
  frameTrial(open: boolean) {
    if (!this.rig) return
    this.rig.trialOpen = open
    this.trialRelease?.()
    this.trialRelease = undefined
    this.trialLight.intensity = 0
    this.bookGlowUntil = 0
    if (this.bookCover) this.bookCover.emissiveIntensity = 0
    if (open) this.scene.add(this.trialLight)
    else this.trialLight.removeFromParent()
  }
  glowStudioBook() {
    if (this.rig?.trialOpen && this.studio?.inside) this.bookGlowUntil = performance.now() + 600
  }
  respond(effect: import('./trial').TrialResponse, fraction: number) {
    if (!this.registry || !this.motion || !this.rig?.trialOpen) return
    const position = this.trialPosition
    if (effect === 'parcel' || effect === 'blocked') {
      this.trialRelease ??= this.motion.claim('mechanics', true)
      const belt = this.motion.tracks.mechanics
      const from = this.registry.get('FO.Anchor.Receive').getWorldPosition(position)
      const end = this.registry.get('FO.Anchor.Process').getWorldPosition(this.trialLight.position)
      from.lerp(end, fraction).y += .27
      belt.present(position, fraction * 2, effect === 'blocked', fraction > .8)
      this.trialLight.intensity = effect === 'blocked' ? 5 : 0
    } else {
      const radar = effect === 'radar'
      this.registry.get(radar ? 'NX.Anchor.Satellite' : 'NC.Anchor.MessageIntake').getWorldPosition(position)
      if (radar) {
        this.trialRelease ??= this.motion.claim('buildings', true)
        const dish = this.motion.tracks.buildings.dish
        dish.node.quaternion.copy(dish.rotation)
        if (!this.rig.reduceMotion.matches) dish.node.rotateY(.44 * Math.sin(fraction * Math.PI))
      }
      this.trialLight.intensity = 13 * (1 - fraction)
    }
    this.trialLight.position.copy(position)
    this.trialLight.position.y += .35
    this.trialLight.position.z += .38
    this.shadow.dirty = true
  }
  materialCount() {
    const materials = new Set()
    this.scene.traverse(node => {
      if (node instanceof Mesh || 'material' in node) {
        const value = node.material
        for (const m of Array.isArray(value) ? value : [value]) materials.add(m)
      }
    })
    return materials.size
  }
  diagnostics() {
    const cam = this.rig!.camera
    return {
      ...this.stats.snapshot(),
      motion: this.motion?.snapshot(),
      journey: this.journey?.snapshot(),
      api: this.api?.snapshot(),
      chat: this.chat?.snapshot(),
      journeyError: this.journeyError,
      streetShadowBakes: this.shadow.streetBakes,
      modelFile: this.modelFile,
      theme: this.atmosphere.theme,
      entering: this.rig!.entering,
      selected: this.selected,
      view: this.rig!.view,
      moving: this.rig!.moving,
      zoom: cam.zoom,
      modelCount: this.modelCount,
      ids: this.registry!.ids.size,
      camera: cam.position.toArray(),
      target: this.rig!.controls.target.toArray(),
      angle: this.rig!.controls.getPolarAngle(),
      studio: this.studio!.snapshot(),
    }
  }
  // Test probe in canvas-local CSS pixels. It runs the same frontmost-hit rule used by pointer input.
  hit(x: number, y: number) {
    return this.picker?.at(x, y)
  }
  dispose() {
    if (this.closed) return
    this.closed = true
    cancelAnimationFrame(this.frame)
    this.unsubscribe()
    this.resize.disconnect()
    this.picker?.dispose()
    this.rig?.dispose()
    this.stats.dispose()
    this.endJourney()
    this.clouds?.dispose()
    this.frameTrial(false)
    this.trialLight.dispose()
    this.motion?.dispose()
    if (this.unseenBookMesh) {
      this.unseenBookMesh.geometry.dispose()
      const mats = Array.isArray(this.unseenBookMesh.material)
        ? this.unseenBookMesh.material
        : [this.unseenBookMesh.material]
      for (const m of mats) {
        if ('map' in m && m.map) (m.map as CanvasTexture).dispose()
        m.dispose()
      }
      this.unseenBookMesh = undefined
    }
    this.layers.dispose()
    this.floor.geometry.dispose()
    this.shadow.dispose()
    this.env?.dispose()
    this.sun.shadow.dispose()
    this.scene.clear()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}
