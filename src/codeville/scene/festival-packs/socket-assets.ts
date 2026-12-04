import { Mesh } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { disposeModel } from '../model'
import type { SocketAsset } from '../../festivalCalendar'
import type { FestivalKit } from './shared-kit'

// Static self-contained GLBs are shared across the repeated anchors of a socket.
export async function mountAssets(kit: FestivalKit, assets: SocketAsset[], signal: AbortSignal) {
  const loader = new GLTFLoader()
  for (const asset of assets) {
    signal.throwIfAborted()
    const url = new URL(import.meta.env.BASE_URL + 'festival-assets/' + asset.file, document.baseURI)
    const response = await fetch(url, { signal })
    if (!response.ok) throw new Error('节日资源 ' + response.status + ' · ' + asset.file)
    const bytes = await response.arrayBuffer()
    signal.throwIfAborted()
    const { scene } = await loader.parseAsync(bytes, new URL('.', url).href)
    kit.own({ dispose: () => disposeModel(scene) })
    signal.throwIfAborted()
    scene.traverse((obj) => {
      if (!(obj instanceof Mesh)) return
      obj.layers.set(1)
      for (const m of [obj.material].flat()) kit.fadeMaterial(m)
    })
    kit.mount(asset.socket, (node) => {
      const model = scene.clone()
      model.scale.multiplyScalar(asset.scale ?? 1)
      node.add(model)
    })
  }
}
