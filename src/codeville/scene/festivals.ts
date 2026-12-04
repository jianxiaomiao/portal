import type { Scene } from 'three'
import type { SceneExtension } from './resourceLayers'
import type { WorldState } from '../worldState'

interface FestivalModule {
  prepare(scene: Scene, world: WorldState, signal: AbortSignal): Promise<SceneExtension>
}

// Only the selected package is imported. A package owns its GPU resources and subscriptions.
const packages = import.meta.glob<FestivalModule>('./festivals/*/index.ts')

export function festivalLoader(id: string, scene: Scene, world: WorldState) {
  const load = packages['./festivals/' + id + '/index.ts']
  if (id !== 'none' && load) return async (signal: AbortSignal) => {
    const pack = await load()
    signal.throwIfAborted()
    return pack.prepare(scene, world, signal)
  }
}
