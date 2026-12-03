// Milliseconds on the shared cold/warm playback clock. Branches continue after the pen leaves their zone.
export const timing = { travel: 2370, clouds: 2100, stroke: 570, stagger: 65, hold: 240, slit: 170, open: 2000 }
const clamp = (n: number) => Math.min(1, Math.max(0, n))
export const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t) }

export function prepareDrawing(svg: SVGSVGElement, overlay: SVGSVGElement) {
  overlay.setAttribute('viewBox', svg.getAttribute('viewBox')!)
  const trace = overlay.querySelector('path')!
  const tip = overlay.querySelector('circle')!
  const zones = Array.from(svg.querySelectorAll<SVGGElement>('g[data-zone]'), group => {
    const source = group.querySelector<SVGPathElement>('.guide')!
    const clouds = group.dataset.zone === 'cloud'
    const ink = Array.from(group.querySelectorAll<SVGPathElement>('.ink'), (stroke, index) => ({
      stroke,
      delay: clouds ? 0 : index * timing.stagger,
      duration: clouds ? timing.clouds : timing.stroke,
    }))
    const length = source.getTotalLength()
    return { source, clouds, ink, length, visibleLength: length, start: 0, span: 0 }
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
  const first = zones[0], last = zones[zones.length - 1]
  const entry = first.source.getPointAtLength(0)
  const exit = last.source.getPointAtLength(last.length)
  // Each authored segment begins with an absolute M at the preceding segment's endpoint.
  // Connect them into one subpath so dash progress and the reveal have no internal end caps.
  const route = zones.map(zone => zone.source.getAttribute('d')!.replace(/^M/, 'L')).join(' ')
  let length = 0
  let lastPaint = -1

  function paint(ms: number) {
    lastPaint = ms
    let distance = 0
    for (const zone of zones) {
      const elapsed = ms - zone.start
      distance += zone.visibleLength * clamp(elapsed / zone.span)
      for (const { stroke, delay, duration } of zone.ink) {
        const amount = smooth((elapsed - delay) / duration)
        stroke.style.strokeDashoffset = String(1 - amount)
        stroke.style.opacity = amount > 0 ? '1' : '0'
      }
    }
    if (length) {
      trace.style.setProperty('--draw-offset', String(ms >= timing.travel ? 0 : 1 - clamp(distance / length)))
      trace.style.opacity = distance > 0 ? '1' : '0'
      const point = trace.getPointAtLength(distance)
      tip.setAttribute('cx', String(point.x))
      tip.setAttribute('cy', String(point.y))
      tip.style.opacity = distance > 0 ? String(1 - smooth((ms - timing.travel) / 180)) : '0'
    }
    return smooth((ms - cloudStart) / timing.clouds)
  }

  function fit(left: number, right: number, scale: number) {
    // Letterboxed viewports need a longer entrance and exit than the camera's design frame.
    first.visibleLength = first.length + Math.max(0, entry.x - left)
    last.visibleLength = last.length + Math.max(0, right - exit.x)
    trace.setAttribute('d', `M${left} ${entry.y} ${route} H${right}`)
    trace.setAttribute('stroke-width', String(1.85 / scale))
    tip.setAttribute('r', String(2.6 / scale))
    length = trace.getTotalLength()
    if (lastPaint >= 0) paint(lastPaint)
    return trace
  }

  return { complete, paint, fit }
}

// Upper bound on the distance of any viewport pixel to the trace. Sampling the interior
// also covers paper trapped between bends. The half-cell margin covers unsampled pixels.
export function coverRadius(trace: SVGPathElement, view: DOMRect) {
  const length = trace.getTotalLength()
  const samples = 96
  const points = Array.from({ length: samples + 1 }, (_, i) => trace.getPointAtLength(length * i / samples))
  const dx = view.width / 24, dy = view.height / 24
  let maxSquared = 0
  for (let row = 0; row < 24; row++) {
    for (let col = 0; col < 24; col++) {
      const x = view.x + (col + 0.5) * dx, y = view.y + (row + 0.5) * dy
      let nearest = Infinity
      for (const p of points) nearest = Math.min(nearest, (x - p.x) ** 2 + (y - p.y) ** 2)
      maxSquared = Math.max(maxSquared, nearest)
    }
  }
  return Math.sqrt(maxSquared) + Math.hypot(dx, dy) / 2
}
