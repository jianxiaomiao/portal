const TRAVEL_MS = 1800
const SEAM_MS = 280
const WAIT_FOR_SCENE_AT = 90

export const openingStages = [
  { id: 'cloud-start', at: 0, duration: 360 },
  { id: 'quay', at: 12, duration: 540 },
  { id: 'plaza', at: 30, duration: 690 },
  { id: 'west', at: 50, duration: 780 },
  { id: 'east', at: 60, duration: 740 },
  { id: 'cloud-end', at: 90, duration: 490 },
] as const

export interface TownOpeningFrame {
  progress: number
  elapsed: (number | null)[]
  seam: number
}

export function createTownOpeningClock(pauseAtEast: boolean) {
  const pauseMs = pauseAtEast ? 520 : 0
  const eastAtMs = TRAVEL_MS * openingStages[4].at / 100
  const startedAt: (number | undefined)[] = []
  let clockMs = 0
  let travelMs = 0
  let seamMs = 0

  return function advance(dt: number, sceneReady: boolean): TownOpeningFrame {
    clockMs += dt
    const travelLimit = (sceneReady ? TRAVEL_MS : TRAVEL_MS * WAIT_FOR_SCENE_AT / 100) + pauseMs
    travelMs = Math.min(travelMs + dt, Math.max(travelMs, travelLimit))
    const movingMs = Math.min(travelMs, eastAtMs) + Math.max(0, travelMs - eastAtMs - pauseMs)
    const progress = 100 * movingMs / TRAVEL_MS
    const elapsed = openingStages.map(({ at, duration }, index) => {
      if (progress < at) return null
      startedAt[index] ??= clockMs
      return Math.min(duration, clockMs - startedAt[index])
    })

    if (sceneReady && progress === 100 && openingStages.every(({ duration }, i) => elapsed[i] === duration)) {
      seamMs = Math.min(SEAM_MS, seamMs + dt)
    }

    return { progress, elapsed, seam: seamMs / SEAM_MS }
  }
}
