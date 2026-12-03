// Milliseconds on the shared cold/warm playback clock. Branches continue after the pen leaves their zone.
export const timing = { travel: 2750, clouds: 2350, stroke: 640, stagger: 75, hold: 420, slit: 220, open: 2600 }
const clamp = (n: number) => Math.min(1, Math.max(0, n))
export const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t) }

export function prepareDrawing(svg: SVGSVGElement) {
  const zones = Array.from(svg.querySelectorAll<SVGGElement>('g[data-zone]'), group => {
    const guide = group.querySelector<SVGPathElement>('.guide')!
    const clouds = group.dataset.zone === 'cloud'
    const ink = Array.from(group.querySelectorAll<SVGPathElement>('.ink'), (stroke, index) => ({
      stroke,
      delay: clouds ? 0 : index * timing.stagger,
      duration: clouds ? timing.clouds : timing.stroke,
    }))
    return { clouds, guide, ink, length: guide.getTotalLength(), start: 0, span: 0 }
  })
  const weight = zones.reduce((sum, z) => sum + Math.sqrt(z.length), 0)
  let cursor = 0
  let complete = timing.travel
  for (const zone of zones) {
    zone.start = cursor
    zone.span = timing.travel * Math.sqrt(zone.length) / weight
    cursor += zone.span
    for (const line of zone.ink) {
      complete = Math.max(complete, zone.start + line.delay + line.duration)
    }
  }
  const cloudStart = zones.find(zone => zone.clouds)!.start
  const tip = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
  tip.setAttribute('class', 'pen-tip')
  tip.style.opacity = '0'
  tip.setAttribute('r', svg.viewBox.baseVal.width > 1000 ? '2.8' : '3.4')
  svg.append(tip)
  return {
    complete,
    paint(ms: number) {
      for (const [i, zone] of zones.entries()) {
        const elapsed = ms - zone.start
        const end = i === zones.length - 1
        const part = clamp(elapsed / zone.span)
        zone.guide.style.strokeDashoffset = String(1 - part)
        const rest = i === 0 || end ? 0.85 : 0.22
        zone.guide.style.opacity = String(part === 0 ? 0 : 1 - (1 - rest) * smooth((elapsed - zone.span) / 350))
        for (const { stroke, delay, duration } of zone.ink) {
          const amount = smooth((elapsed - delay) / duration)
          stroke.style.strokeDashoffset = String(1 - amount)
          stroke.style.opacity = amount > 0 ? '1' : '0'
        }
        if (elapsed >= 0 && (part < 1 || end)) {
          const point = zone.guide.getPointAtLength(zone.length * part)
          tip.setAttribute('cx', String(point.x))
          tip.setAttribute('cy', String(point.y))
        }
      }
      tip.style.opacity = String(1 - smooth((ms - timing.travel) / 180))
      return smooth((ms - cloudStart) / timing.clouds)
    },
  }
}
