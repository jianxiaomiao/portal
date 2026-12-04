import type { FestivalEntry } from '../festivalCalendar'
import type { FestivalContext, FestivalKit } from './festival-packs/shared-kit'

interface FestivalModule {
  decorate(kit: FestivalKit, signal: AbortSignal): void | Promise<void>
}
const packages = import.meta.glob<FestivalModule>('./festival-packs/festival-*.ts')

export function festivalLoader(entry: FestivalEntry | undefined, context: () => FestivalContext) {
  if (!entry) return
  return async (signal: AbortSignal) => {
    const file = entry.resources.entry
    const load = file ? packages['./festival-packs/' + file] : undefined
    if (file && !load) throw new Error('缺少节日包 ' + entry.id)
    const [pack, { FestivalKit }] = await Promise.all([load?.(), import('./festival-packs/shared-kit')])
    signal.throwIfAborted()
    const kit = new FestivalKit(entry, context())
    try {
      if (entry.resources.assets.length) {
        const { mountAssets } = await import('./festival-packs/socket-assets')
        await mountAssets(kit, entry.resources.assets, signal)
      }
      await pack?.decorate(kit, signal)
      signal.throwIfAborted()
      return kit
    } catch (error) {
      kit.dispose()
      throw error
    }
  }
}
