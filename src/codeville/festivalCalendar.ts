import type { SocketName } from './scene/festival-packs/sockets'
import type { WorldSnapshot, WorldState } from './worldState'

export interface SocketAsset {
  file: string
  socket: SocketName
  scale?: number
}
export type FestivalEntry = {
  id: string
  name: string
  short: string
  recommended: Pick<WorldSnapshot, 'timeOfDay' | 'season' | 'weather'>
  dates: { calendar: 'gregorian' | 'chinese'; month: number; from: number; through: number }[]
  resources: { entry?: string; assets: SocketAsset[] }
  // Relative offsets to the current season and time-of-day lighting, in linear RGB.
  tint: readonly [number, number, number]
}
export const festivalRegistry: readonly FestivalEntry[] = [
  {
    id: 'spring_fest',
    name: '春节 / 元宵',
    short: '春节',
    recommended: { timeOfDay: 'dusk', season: 'spring', weather: 'clear' },
    dates: [{ calendar: 'chinese', month: 1, from: 1, through: 15 }],
    resources: { entry: 'festival-spring_fest.ts', assets: [] },
    tint: [0.11, 0.035, -0.056],
  },
  {
    id: 'christmas',
    name: '圣诞 / 冬夜',
    short: '圣诞',
    recommended: { timeOfDay: 'night', season: 'winter', weather: 'snow' },
    dates: [{ calendar: 'gregorian', month: 12, from: 24, through: 25 }],
    resources: { entry: 'festival-christmas.ts', assets: [] },
    tint: [0.055, 0.022, 0.04],
  },
]
let lunarFormat: Intl.DateTimeFormat | null | undefined
export function festivalOn(date: Date, entries = festivalRegistry): string {
  let lunar: Intl.DateTimeFormatPart[] | undefined
  for (const entry of entries)
    for (const rule of entry.dates) {
      let month = date.getMonth() + 1,
        day = date.getDate()
      if (rule.calendar === 'chinese') {
        if (lunarFormat === undefined) {
          try {
            const f = new Intl.DateTimeFormat('en-u-ca-chinese-nu-latn', { month: 'numeric', day: 'numeric' })
            lunarFormat = f.resolvedOptions().calendar === 'chinese' ? f : null
          } catch {
            lunarFormat = null
          }
        }
        if (!lunarFormat) continue
        lunar ??= lunarFormat.formatToParts(date)
        // A leap month is printed as e.g. "2bis". It is not the regular second month.
        month = Number(lunar.find((p) => p.type === 'month')?.value)
        day = Number(lunar.find((p) => p.type === 'day')?.value)
      }
      if (month === rule.month && day >= rule.from && day <= rule.through) return entry.id
    }
  return 'none'
}

const preference = 'codeville.festival.auto'
export class FestivalCalendar {
  readonly registry = festivalRegistry
  automatic = true
  private timer?: ReturnType<typeof setTimeout>
  private running = false
  private lastDay = ''
  private listeners = new Set<(automatic: boolean) => void>()
  private world: WorldState
  constructor(world: WorldState) {
    this.world = world
  }
  private refresh = () => {
    clearTimeout(this.timer)
    if (!this.running || !this.automatic) return
    const now = new Date()
    const day = now.toDateString()
    if (day !== this.lastDay) {
      this.lastDay = day
      this.world.set({ festival: festivalOn(now) })
    }
    const midnight = new Date(now)
    midnight.setHours(24, 0, 0, 0)
    this.timer = setTimeout(this.refresh, Math.max(20, midnight.getTime() - now.getTime() + 20))
  }
  start() {
    if (this.running) return
    this.running = true
    try {
      this.automatic = localStorage.getItem(preference) !== 'off'
    } catch {}
    document.addEventListener('visibilitychange', this.refresh)
    this.refresh()
  }
  subscribe(listener: (automatic: boolean) => void) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
  private preference(enabled: boolean) {
    this.automatic = enabled
    try {
      localStorage.setItem(preference, enabled ? 'on' : 'off')
    } catch {}
    this.lastDay = ''
    for (const listener of this.listeners) listener(enabled)
    this.refresh()
  }
  setAutomatic(enabled: boolean) {
    this.preference(enabled)
    if (!enabled) this.world.set({ festival: 'none' })
  }
  preview(id: string) {
    if (id !== 'none' && !this.registry.some((entry) => entry.id === id)) return
    this.preference(false)
    this.world.set({ festival: id })
  }
  dispose() {
    this.running = false
    clearTimeout(this.timer)
    document.removeEventListener('visibilitychange', this.refresh)
  }
}
