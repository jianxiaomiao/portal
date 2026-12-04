import { Soundscape } from './soundscape.ts'
import { FestivalCalendar } from './festivalCalendar.ts'

const dimensions = {
  timeOfDay: ['day', 'dusk', 'night'],
  season: ['spring', 'summer', 'autumn', 'winter'],
  weather: ['clear', 'rain', 'snow', 'fog', 'wind'],
} as const

export interface WorldSnapshot {
  timeOfDay: typeof dimensions.timeOfDay[number]
  season: typeof dimensions.season[number]
  weather: typeof dimensions.weather[number]
  festival: string
}

type Listener = (state: Readonly<WorldSnapshot>, previous: Readonly<WorldSnapshot>) => void

export class WorldState {
  readonly sound = new Soundscape(this)
  readonly calendar = new FestivalCalendar(this)
  private current: Readonly<WorldSnapshot>
  private listeners = new Set<Listener>()

  constructor(timeOfDay: WorldSnapshot['timeOfDay'] = 'day') {
    this.current = Object.freeze({ timeOfDay, season: 'summer', weather: 'clear', festival: 'none' })
  }

  get state() { return this.current }

  set(patch: Partial<WorldSnapshot>) {
    for (const [key, value] of Object.entries(patch)) {
      const valid = key === 'festival' ? typeof value === 'string' && value.trim().length > 0
        : Object.hasOwn(dimensions, key) && (dimensions[key as keyof typeof dimensions] as readonly unknown[]).includes(value)
      if (!valid) throw new RangeError('无效的世界状态 ' + key)
    }
    const previous = this.current
    if ((Object.keys(patch) as (keyof WorldSnapshot)[]).every(key => patch[key] === previous[key])) return
    const next = Object.freeze({ ...previous, ...patch })
    this.current = next
    for (const listener of this.listeners) listener(next, previous)
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
}

declare global {
  interface Window { WorldState?: WorldState }
}
