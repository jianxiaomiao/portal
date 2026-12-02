import { createFlock } from './flock'

export function mountVoyage(root: HTMLElement, path: SVGPathElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const layers = [...root.querySelectorAll<HTMLElement>('[data-depth]')].map(node => ({
    node, depth: Number(node.dataset.depth),
  }))
  let width = 0, height = 0, top = 0, mobile = false
  let flock: ReturnType<typeof createFlock> | undefined
  let frame = 0, timer = 0
  let elapsed = 0, started: number | undefined
  let entering = window.scrollY < 2 && !reduced.matches
  let inView = true
  const unavailable = () => document.hidden
  const pause = () => unavailable() || !inView
  const age = () => elapsed + (started === undefined ? 0 : performance.now() - started)

  function setState(next: string) {
    if (root.dataset.state !== next) root.dataset.state = next
  }

  function paint() {
    frame = 0
    const y = Math.max(0, window.scrollY - top)
    const progress = Math.min(1, y / (height * .78 || 1))
    if (entering && (y > 1 || age() >= 2600 || reduced.matches)) {
      if (y > 1 && !reduced.matches) flock?.takeOver()
      else flock?.cancel()
      entering = false
      clearTimeout(timer)
    }
    setState(entering ? 'ENTERING' : progress >= 1 ? 'EXITED' : progress > 0 ? 'SCROLL_DRIVEN' : 'IDLE')
    if (!entering) flock?.draw(reduced.matches ? 0 : progress)
    const offset = reduced.matches ? 0 : Math.min(height, y) * (mobile ? .55 : 1)
    for (const { node, depth } of layers) {
      if (mobile && node.classList.contains('wide')) continue
      node.style.transform = offset ? 'translate3d(0,' + ((1 - depth) * offset).toFixed(2) + 'px,0)' : ''
    }
  }

  function schedule() {
    if (frame || unavailable() || reduced.matches) return
    if (!inView && (window.scrollY >= top + height || window.scrollY + innerHeight <= top)) return
    frame = requestAnimationFrame(paint)
  }

  function sync() {
    clearTimeout(timer)
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    if (pause()) {
      if (started !== undefined) elapsed = age()
      started = undefined
      flock?.pause()
      root.classList.add('paused')
      // Record the terminal pose before the scene is culled on a large scroll jump.
      if (!inView && window.scrollY >= top + height) paint()
      return
    }
    root.classList.remove('paused')
    if (entering && started === undefined) started = performance.now()
    paint()
    if (entering) {
      flock?.resume()
      timer = window.setTimeout(paint, Math.max(1, 2601 - age()))
    }
  }

  function resize() {
    const rect = root.getBoundingClientRect()
    top = rect.top + window.scrollY
    if (rect.width === width && rect.height === height) return
    width = rect.width
    height = rect.height
    mobile = matchMedia('(max-width: 700px)').matches
    flock?.cancel()
    flock = createFlock(root, path, width, height, mobile)
    if (entering) flock.enter(age())
    sync()
  }
  if (!entering) root.classList.add('arrived')
  resize()
  const sizeObserver = new ResizeObserver(resize)
  sizeObserver.observe(root)
  const intersection = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting
    sync()
  })
  intersection.observe(root)
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('pageshow', sync)
  document.addEventListener('visibilitychange', sync)
  reduced.addEventListener('change', sync)
  return () => {
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    flock?.cancel()
    intersection.disconnect()
    sizeObserver.disconnect()
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('pageshow', sync)
    document.removeEventListener('visibilitychange', sync)
    reduced.removeEventListener('change', sync)
  }
}
