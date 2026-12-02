// Cache document coordinates while the section is near the viewport. Native scroll
// remains in charge of position, including momentum, anchor jumps and reversals.
export const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
export const settle = (value: number) => {
  const t = clamp01(value)
  return t * t * (3 - 2 * t)
}

type Passage = { top: number; width: number; height: number; viewport: number; y: number; reduced: boolean }

export function observePassage(anchor: HTMLElement, paint: (position: Passage) => void) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0
  let near = true
  let dirty = true
  let origin = 0, width = 0, height = 0, viewport = 0

  let lastSide = 0
  function side(y: number) {
    if (y + viewport < origin) return -1
    return y > origin + height ? 1 : 0
  }
  function update() {
    frame = 0
    const y = window.scrollY
    if (dirty) {
      const rect = anchor.getBoundingClientRect()
      origin = rect.top + y
      width = rect.width
      height = rect.height
      viewport = document.documentElement.clientHeight
      dirty = false
    }
    lastSide = side(y)
    paint({ top: origin - y, width, height, viewport, y, reduced: motion.matches })
  }
  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(update)
  }
  function scroll() {
    if (near || dirty || side(window.scrollY) !== lastSide) schedule()
  }
  function measure() {
    dirty = true
    if (near) schedule()
  }
  const intersection = new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting
    dirty = true
    schedule() // Commit the final or restored pose on a large jump, too.
  }, { rootMargin: '160px 0px' })
  intersection.observe(anchor)
  const resize = new ResizeObserver(measure)
  resize.observe(anchor)
  resize.observe(document.body)
  window.addEventListener('scroll', scroll, { passive: true })
  window.addEventListener('resize', measure)
  window.addEventListener('pageshow', measure)
  document.addEventListener('visibilitychange', measure)
  motion.addEventListener('change', schedule)
  update()
  return () => {
    cancelAnimationFrame(frame)
    intersection.disconnect()
    resize.disconnect()
    window.removeEventListener('scroll', scroll)
    window.removeEventListener('resize', measure)
    window.removeEventListener('pageshow', measure)
    document.removeEventListener('visibilitychange', measure)
    motion.removeEventListener('change', schedule)
  }
}
