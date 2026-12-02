import { settle } from '../../passage'

const ramp = (p: number, start: number, end: number) => settle((p - start) / (end - start))

// Every pose is a sample of document position, including after jumps and on the way up.
export function depthPose(progress: number, reduced: boolean) {
  const p = reduced ? .82 : progress
  const enter = ramp(p, 0, .2)
  const descend = ramp(p, .12, .92)
  const exit = ramp(p, .9, 1)
  const crossing = ramp(p, .45, .70)
  return {
    '--deep': ramp(p, .02, .98).toFixed(4),
    '--sun': ((1 - .78 * ramp(p, .16, .64)) * (1 - ramp(p, .64, .99))).toFixed(4),
    '--near-x': (-55 * (1 - enter) - 46 * exit).toFixed(2) + '%',
    '--near-y': (12 * (1 - enter) - 11 * descend - 9 * exit).toFixed(2) + '%',
    '--far-x': (36 * (1 - enter) + 35 * exit).toFixed(2) + '%',
    '--far-y': (6 * (1 - enter) - 5 * descend - 4 * exit).toFixed(2) + '%',
    '--wall': (1 - exit).toFixed(4),
    '--whale-x': (104 - 182 * crossing).toFixed(2) + 'vw',
    '--whale': (.85 * ramp(p, .45, .50) * (1 - ramp(p, .65, .70))).toFixed(4),
    '--wreck': (ramp(p, .7, .82) * (1 - exit)).toFixed(4),
    '--jellies': (ramp(p, .73, .87) * (1 - exit)).toFixed(4),
  }
}
