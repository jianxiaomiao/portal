import { Mesh, Object3D, Texture, Vector3, type Material } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { assets, keys, spots, type Place } from '../content'
type Triple = [number, number, number]
export type Layout = {
  routes: Record<string, { drive: Triple[]; data: Triple[] }>
  anchors: Record<string, Triple>
  studioOpening: Record<string, Triple | string>
}
export const fromBlender = ([x, y, z]: Triple) => new Vector3(x, z, -y)
export function disposeModel(root: Object3D) {
  const geometries = new Set<Mesh['geometry']>(),
    materials = new Set<Material>(),
    textures = new Set<Texture>(),
    images = new Set<ImageBitmap>()
  root.traverse((o) => {
    if (o instanceof Mesh) {
      geometries.add(o.geometry)
      for (const m of ([] as Material[]).concat(o.material)) materials.add(m)
    }
  })
  for (const m of materials)
    for (const value of Object.values(m))
      if (value instanceof Texture) textures.add(value)
  for (const t of textures) {
    if (
      typeof ImageBitmap !== 'undefined' &&
      t.source.data instanceof ImageBitmap
    )
      images.add(t.source.data)
    t.dispose()
  }
  for (const im of images) im.close()
  for (const g of geometries) g.dispose()
  for (const m of materials) m.dispose()
}
export class Registry {
  readonly ids = new Map<string, Object3D>()
  readonly surfaces: Mesh[] = []
  readonly places = new WeakMap<Object3D, Place>()
  constructor(
    readonly model: Object3D,
    layout: Layout,
  ) {
    model.traverse((o) => {
      const id = o.userData.codeville_id
      if (typeof id === 'string') {
        if (this.ids.has(id)) throw Error('重复对象标识 ' + id)
        this.ids.set(id, o)
      }
      if (o instanceof Mesh) this.surfaces.push(o)
    })
    for (const k of keys)
      this.get(k + '.Root').traverse((o) => this.places.set(o, k))
    for (const k of ['ENV.ControlHub', 'ENV.ControlConsole'])
      this.get(k).traverse((o) => this.places.set(o, 'hub'))
    for (const k of spots) this.get('ST.Anchor.' + k)
    model.updateMatrixWorld(true)
    for (const [id, pos] of Object.entries(layout.anchors)) {
      // The plaza focus and console markers exist only in the external layout.
      if (
        !this.ids.has(id) &&
        ['ENV.Anchor.Focus', 'ENV.Anchor.Control'].includes(id)
      ) {
        const marker = new Object3D()
        marker.position.copy(model.worldToLocal(fromBlender(pos)))
        marker.userData.codeville_id = id
        marker.userData.source = 'layout'
        model.add(marker)
        this.ids.set(id, marker)
      }
      if (
        this.get(id)
          .getWorldPosition(new Vector3())
          .distanceTo(fromBlender(pos)) > 0.002
      )
        throw Error('锚点位置不匹配 ' + id)
    }
  }
  get(id: string) {
    const o = this.ids.get(id)
    if (!o) throw Error('缺少对象 ' + id)
    return o
  }
}
export type ModelFormat = 'raw' | 'meshopt'
export type TownLoadProgress = { percent: number; label: string }
export type LoadStage =
  | '正在接收模型'
  | '正在准备解码器'
  | '正在解析场景'
  | '正在准备首帧'
  | '正在启用选取'
  | '正在切换备用源'
  | '正在尝试原版模型'
  | '正在尝试压缩模型'
class LayoutError extends Error {}
const mirrorIdleMs = 4000
function resolveMirror(base: string | undefined) {
  if (!base?.trim()) return undefined
  try {
    const url = new URL(base.trim())
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return undefined
    return url.href.replace(/\/+$/, '') + '/' + __TOWN_DIR__ + '/'
  } catch {
    return undefined
  }
}
const mirrorAssets = resolveMirror(import.meta.env.VITE_TOWN_MIRROR)
const MODEL_CACHE_NAME = 'codeville-models'

async function openModelCache(): Promise<Cache | null> {
  if (typeof caches === 'undefined') return null
  try {
    return await caches.open(MODEL_CACHE_NAME)
  } catch {
    return null
  }
}

function modelCacheKey(file: string): string {
  // Key by hashed __TOWN_DIR__ so mirror and origin share the same persistent cache entry.
  return `https://codeville.local/${__TOWN_DIR__}/${file}`
}

// The home drawing can download bytes before spending a frame on WebGL or GLTF parsing.
// Keep the configured regional routing and the loader's versioned persistent cache authoritative.
export async function preloadHomeTown(format: ModelFormat, signal: AbortSignal) {
  if (mirrorAssets) return
  const file = format === 'meshopt' ? 'Town.meshopt.glb' : 'Town.glb'
  const cache = await openModelCache()
  for (const name of [file, 'layout.json']) {
    if (await cache?.match(modelCacheKey(name))) continue
    if (signal.aborted) return
    const hint = document.createElement('link')
    hint.rel = 'preload'
    hint.as = 'fetch'
    hint.crossOrigin = 'anonymous'
    hint.href = assets + name
    document.head.append(hint)
    signal.addEventListener('abort', () => hint.remove(), { once: true })
  }
}

async function readCachedTown(cache: Cache, modelFile: string) {
  const [model, layout] = await Promise.all([
    cache.match(modelCacheKey(modelFile)),
    cache.match(modelCacheKey('layout.json')),
  ])
  if (!model || !layout) return
  return Promise.all([model.arrayBuffer(), layout.json() as Promise<Layout>])
}

async function writeCachedTown(cache: Cache, modelFile: string, bytes: ArrayBuffer, layout: Layout) {
  try {
    await Promise.all([
      cache.put(modelCacheKey(modelFile), new Response(bytes, {
        headers: { 'Content-Type': 'model/gltf-binary' },
      })),
      cache.put(modelCacheKey('layout.json'), Response.json(layout)),
    ])
  } catch {
    // A full or unavailable browser cache must not block the scene.
  }
}

async function isMainlandVisitor(mirror: string, signal: AbortSignal) {
  signal.throwIfAborted()
  const probe = new AbortController()
  const cancel = () => probe.abort()
  signal.addEventListener('abort', cancel, { once: true })
  const deadline = setTimeout(cancel, 1500)
  try {
    const response = await fetch(new URL('/codeville-region', mirror), {
      credentials: 'omit',
      cache: 'no-store',
      signal: probe.signal,
    })
    return response.ok && (await response.text()).trim() === 'CN'
  } catch {
    return false
  } finally {
    clearTimeout(deadline)
    signal.removeEventListener('abort', cancel)
  }
}

export async function loadTown(
  format: ModelFormat,
  signal: AbortSignal,
  progress: (received: number, total: number, assetBytes: number) => void,
  stage: (label: LoadStage) => void,
) {
  const preferredModel = format === 'meshopt' ? 'Town.meshopt.glb' : 'Town.glb'
  const start = performance.now()
  const cache = await openModelCache()
  stage('正在接收模型')
  async function requestLayout(source: string, requestSignal: AbortSignal) {
    try {
      const response = await fetch(source + 'layout.json', { signal: requestSignal })
      if (!response.ok) throw Error('布局文件 HTTP ' + response.status)
      return (await response.json()) as Layout
    } catch (error) {
      throw new LayoutError(String(error))
    }
  }
  async function requestModel(
    source: string, modelFile: string, requestSignal: AbortSignal, receivedData: () => void,
  ) {
    const response = await fetch(source + modelFile, { signal: requestSignal })
    if (!response.ok) throw Error('模型文件 HTTP ' + response.status)
    receivedData()
    const total = response.headers.has('content-encoding')
      ? 0
      : Number(response.headers.get('content-length')) || 0
    if (!response.body) {
      const b = await response.arrayBuffer()
      progress(b.byteLength, total, __MODEL_BYTES__[modelFile])
      return b
    }
    const reader = response.body.getReader(),
      chunks: Uint8Array[] = []
    let size = 0
    try {
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        chunks.push(value)
        size += value.byteLength
        receivedData()
        progress(size, total, __MODEL_BYTES__[modelFile])
      }
    } finally {
      reader.releaseLock()
    }
    const data = new Uint8Array(size)
    let offset = 0
    for (const chunk of chunks) {
      data.set(chunk, offset)
      offset += chunk.length
    }
    return data.buffer
  }
  async function download(source: string, modelFile: string, mirror: boolean) {
    signal.throwIfAborted()
    const requests = new AbortController()
    const cancel = () => requests.abort(signal.reason)
    signal.addEventListener('abort', cancel, { once: true })
    let layoutTimer: ReturnType<typeof setTimeout> | undefined
    let modelTimer: ReturnType<typeof setTimeout> | undefined
    function abortMirror() {
      requests.abort(new Error('国内资源响应超时'))
    }
    function renewModelTimeout() {
      if (!mirror) return
      clearTimeout(modelTimer)
      modelTimer = setTimeout(abortMirror, mirrorIdleMs)
    }
    if (mirror) layoutTimer = setTimeout(abortMirror, mirrorIdleMs)
    renewModelTimeout()
    try {
      return await Promise.all([
        requestModel(source, modelFile, requests.signal, renewModelTimeout)
          .finally(() => clearTimeout(modelTimer)),
        requestLayout(source, requests.signal).finally(() => clearTimeout(layoutTimer)),
      ])
    } finally {
      clearTimeout(layoutTimer)
      clearTimeout(modelTimer)
      signal.removeEventListener('abort', cancel)
      requests.abort()
    }
  }
  async function decode(source: string, modelFile: string, bytes: ArrayBuffer, layout: Layout) {
    const parseStart = performance.now()
    const loader = new GLTFLoader()
    if (modelFile === 'Town.meshopt.glb') {
      stage('正在准备解码器')
      const { MeshoptDecoder } = await import(
        'three/addons/libs/meshopt_decoder.module.js'
      )
      await MeshoptDecoder.ready
      loader.setMeshoptDecoder(MeshoptDecoder)
    }
    signal.throwIfAborted()
    stage('正在解析场景')
    const { scene } = await loader.parseAsync(bytes, source)
    try {
      signal.throwIfAborted()
      let registry: Registry
      try {
        registry = new Registry(scene, layout)
      } catch (error) {
        throw new LayoutError(String(error))
      }
      const parseEnd = performance.now()
      return {
        scene,
        modelFile,
        layout,
        registry,
        timing: {
          bytes: bytes.byteLength,
          downloadMs: parseStart - start,
          parseMs: parseEnd - parseStart,
        },
      }
    } catch (e) {
      disposeModel(scene)
      throw e
    }
  }
  async function loadFrom(source: string, modelFile: string, mirror = false) {
    const [bytes, layout] = await download(source, modelFile, mirror)
    const town = await decode(source, modelFile, bytes, layout)
    if (cache) void writeCachedTown(cache, modelFile, bytes, layout)
    return town
  }

  async function loadCached(modelFile: string) {
    if (!cache) return
    try {
      const data = await readCachedTown(cache, modelFile)
      signal.throwIfAborted()
      if (!data) return
      const [bytes, layout] = data
      progress(bytes.byteLength, bytes.byteLength, __MODEL_BYTES__[modelFile])
      return await decode(assets, modelFile, bytes, layout)
    } catch {
      signal.throwIfAborted()
      await Promise.allSettled([
        cache.delete(modelCacheKey(modelFile)),
        cache.delete(modelCacheKey('layout.json')),
      ])
      stage('正在接收模型')
      progress(0, 0, __MODEL_BYTES__[modelFile])
    }
  }

  const cached = await loadCached(preferredModel)
  if (cached) return cached

  if (mirrorAssets && mirrorAssets !== new URL(assets, location.href).href &&
      await isMainlandVisitor(mirrorAssets, signal)) {
    try {
      return await loadFrom(mirrorAssets, preferredModel, true)
    } catch {
      signal.throwIfAborted()
      stage('正在切换备用源')
      progress(0, 0, __MODEL_BYTES__[preferredModel])
    }
  }
  try {
    return await loadFrom(assets, preferredModel)
  } catch (error) {
    if (signal.aborted || error instanceof LayoutError) throw error
    const fallback = format === 'raw' ? 'Town.meshopt.glb' : 'Town.glb'
    stage(format === 'raw' ? '正在尝试压缩模型' : '正在尝试原版模型')
    progress(0, 0, __MODEL_BYTES__[fallback])
    return (await loadCached(fallback)) ?? loadFrom(assets, fallback)
  }
}
