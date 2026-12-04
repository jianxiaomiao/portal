interface Disposable { dispose(): void }
export interface SceneExtension extends Disposable { attach(): void; step?(seconds: number, motion: boolean): void; fadeOut?(done: () => void): void }
type Layer = 'living' | 'overlay'
type ExtensionLoader = (signal: AbortSignal) => Promise<SceneExtension>
type Entry = { id: string; request: AbortController; resource?: SceneExtension }

// Each Town owns its layers, including resources that finish loading after cancellation.
export class ResourceLayers {
  private lifetime = new AbortController()
  private base?: Disposable
  private extensions = new Map<Layer, Entry>()
  private retiringOverlay?: SceneExtension
  private painted = false

  get signal() { return this.lifetime.signal }

  async loadBase<T extends Disposable>(load: (signal: AbortSignal) => Promise<T>) {
    this.signal.throwIfAborted()
    const base = await load(this.signal)
    if (this.signal.aborted) {
      base.dispose()
      this.signal.throwIfAborted()
    }
    this.base = base
    return base
  }

  firstFrameRendered() { this.painted = true }

  async select(layer: Layer, id?: string, load?: ExtensionLoader) {
    if (!this.painted || this.signal.aborted) return
    const previous = this.extensions.get(layer)
    if (previous?.id === id) return
    this.unload(layer, layer === 'overlay')
    if (!id || !load) return
    const entry: Entry = { id, request: new AbortController() }
    this.extensions.set(layer, entry)
    try {
      const resource = await load(entry.request.signal)
      if (entry.request.signal.aborted) {
        resource.dispose()
        return
      }
      entry.resource = resource
      resource.attach()
    } catch (error) {
      if (entry.request.signal.aborted) return
      this.unload(layer)
      throw error
    }
  }

  stepOverlay(seconds: number, motion: boolean) {
    this.retiringOverlay?.step?.(seconds,motion)
    this.extensions.get('overlay')?.resource?.step?.(seconds,motion)
  }

  private unload(layer: Layer, fade = false) {
    const entry = this.extensions.get(layer)
    this.extensions.delete(layer)
    entry?.request.abort()
    const resource = entry?.resource
    if (fade && resource?.fadeOut) {
      this.retiringOverlay?.dispose()
      this.retiringOverlay = resource
      resource.fadeOut(() => {
        if (this.retiringOverlay !== resource) return
        this.retiringOverlay = undefined
        resource.dispose()
      })
    } else resource?.dispose()
  }

  dispose() {
    this.lifetime.abort()
    this.retiringOverlay?.dispose()
    this.retiringOverlay = undefined
    this.unload('overlay')
    this.unload('living')
    this.base?.dispose()
    this.base = undefined
  }
}
