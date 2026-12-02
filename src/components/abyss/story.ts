import { clamp01, settle } from '../../passage'

export const phases = [
  { start: 0, name: '黑暗降临' },
  { start: .15, name: '深渊提灯者' },
  { start: .32, name: '星海水母' },
  { start: .45, name: '无名巨鲸' },
  { start: .78, name: '深渊之门' },
]

function ramp(p: number, from: number, to: number) {
  return settle((p - from) / (to - from))
}

export function abyssFrame(progress: number, reduced: boolean, narrow: boolean) {
  const p = clamp01(progress)
  const phase = phases.reduce((current, cue, i) => p >= cue.start ? i : current, 0)
  const bearerExit = 1 - ramp(p, .302, .347)
  const jelly = ramp(p, .32, .375) * (1 - ramp(p, .49, .60))
  const crossing = clamp01((p - .45) / .33)
  return {
    phase,
    // Both the cropped lantern exposure and the full print share this transform.
    bearerX: reduced ? 48 : 100 - (narrow ? 154 : 120) * clamp01((p - .15) / .197),
    lamp: ramp(p, .15, .175) * bearerExit,
    body: ramp(p, .184, .244) * bearerExit,
    jelly,
    jellyY: reduced ? 0 : (1 - ramp(p, .32, .52)) * (narrow ? 32 : 46) - 6,
    whale: ramp(p, .45, .485) * (1 - ramp(p, .75, .78)),
    whaleX: reduced ? -26 : 101 - (narrow ? 312 : 263) * crossing,
    distant: (1 - ramp(p, 0, .145)) * .34,
    distanceScale: reduced ? 1 : 1 - .5 * ramp(p, 0, .15),
    heading: 1 - ramp(p, .78, .855),
    gate: ramp(p, .78, .93),
    runes: [0, 1, 2, 3, 4].map(i => ramp(p, .82 + i * .032, .852 + i * .032)),
  }
}
