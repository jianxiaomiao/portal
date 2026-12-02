// Distances refer to the full flight, including the section reserved for scrolling.
const formation = [
  { hold: .66, x: -.028, y: -.065, delay: 400, duration: 1570 },
  { hold: .60, x: .018, y: -.094, delay: 520, duration: 1660 },
  { hold: .73, x: -.008, y: .032, delay: 460, duration: 1740 },
  { hold: .64, x: .040, y: .050, delay: 670, duration: 1610 },
  { hold: .77, x: -.023, y: -.018, delay: 590, duration: 1600 },
]

export const flightPaths = {
  desktop: 'M 1190 950 C 990 515 565 393 311 308 S 48 68 -210 -140',
  mobile: 'M 1280 710 C 1080 360 640 250 318 209 S -30 90 -380 -150',
}

export function createFlock(root: HTMLElement, path: SVGPathElement, width: number, height: number, mobile: boolean) {
  path.setAttribute('d', mobile ? flightPaths.mobile : flightPaths.desktop)
  const length = path.getTotalLength()
  const samples = Array.from({ length: 161 }, (_, i) => path.getPointAtLength(length * i / 160))
  const nodes = [...root.querySelectorAll<HTMLElement>('.gull')].slice(0, mobile ? 3 : 5)
  function pose(bird: number, position: number) {
    const index = Math.min(159, Math.floor(position * 160))
    const a = samples[index], b = samples[index + 1], fraction = position * 160 - index
    const dx = (b.x - a.x) * width, dy = (b.y - a.y) * height
    const angle = Math.atan2(-dy, -dx) * 180 / Math.PI
    const slot = formation[bird]
    const x = width * ((a.x + (b.x - a.x) * fraction) / 1000 + slot.x)
    const y = height * ((a.y + (b.y - a.y) * fraction) / 1000 + slot.y * (mobile ? .48 : 1))
    return 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) rotate(' + (angle * .32).toFixed(2) + 'deg)'
  }
  let animations: Animation[] = []
  const holds = nodes.map((_, i) => formation[i].hold)
  let bases = [...holds]
  function cancel() {
    animations.forEach(a => a.cancel())
    animations = []
  }
  function draw(scroll: number) {
    nodes.forEach((node, i) => {
      // If the visitor scrolls during entry, join the normal trajectory gradually.
      const blend = Math.min(1, scroll / .35)
      const base = bases[i] + (holds[i] - bases[i]) * blend
      node.style.transform = pose(i, base + (1 - base) * scroll)
    })
    if (scroll >= .35) bases = holds
  }
  function enter(elapsed: number) {
    const easing = getComputedStyle(root).getPropertyValue('--ease-settle').trim()
    animations = nodes.map((node, i) => {
      const slot = formation[i]
      const frames = Array.from({ length: 33 }, (_, k) => ({ transform: pose(i, slot.hold * k / 32) }))
      const animation = node.animate(frames, {
        duration: slot.duration, delay: slot.delay, easing, fill: 'both',
      })
      animation.currentTime = elapsed
      return animation
    })
  }
  function takeOver() {
    if (!animations.length) return
    bases = animations.map((a, i) => (a.effect?.getComputedTiming().progress ?? 0) * holds[i])
    cancel()
  }
  return {
    enter, draw, takeOver, cancel,
    pause: () => animations.forEach(a => a.pause()),
    resume: () => animations.forEach(a => { if (a.playState === 'paused') a.play() }),
  }
}
