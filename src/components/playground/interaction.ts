import { onScopeDispose, watch } from 'vue'

// A simulation requests frames only while it is both active and moving.
export function useFrames(
  active: () => boolean,
  step: (dt: number) => boolean,
) {
  let frame = 0,
    last = 0
  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
    last = 0
  }
  function tick(now: number) {
    frame = 0
    if (!active()) return
    const dt = last ? Math.min(0.04, (now - last) / 1000) : 1 / 60
    last = now
    if (step(dt)) frame = requestAnimationFrame(tick)
    else last = 0
  }
  function wake() {
    if (!frame && active()) frame = requestAnimationFrame(tick)
  }
  watch(active, (v) => {
    if (!v) stop()
  })
  onScopeDispose(stop)
  return wake
}

export const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v))
export function svgPoint(el: SVGSVGElement, e: PointerEvent) {
  return new DOMPoint(e.clientX, e.clientY).matrixTransform(
    el.getScreenCTM()!.inverse(),
  )
}
export function useDrag(
  active: () => boolean,
  move: (e: PointerEvent) => void,
  end: (released: boolean) => void,
  start?: (e: PointerEvent) => void,
) {
  let node: Element | null = null,
    id = -1
  function finish(released: boolean) {
    if (!node) return
    const target = node
    node = null
    if (target.hasPointerCapture(id)) target.releasePointerCapture(id)
    end(released)
  }
  watch(active, (a) => {
    if (!a) finish(false)
  })
  onScopeDispose(() => finish(false))
  return {
    pointerdown(e: PointerEvent) {
      if (node || !active() || e.button !== 0) return
      node = e.currentTarget as Element
      id = e.pointerId
      node.setPointerCapture(id)
      start?.(e)
    },
    pointermove(e: PointerEvent) {
      if (node && e.pointerId === id) move(e)
    },
    pointerup(e: PointerEvent) {
      if (node && e.pointerId === id) {
        move(e)
        finish(true)
      }
    },
    pointercancel(e: PointerEvent) {
      if (e.pointerId === id) finish(false)
    },
    lostpointercapture(e: PointerEvent) {
      if (e.pointerId === id) finish(false)
    },
  }
}
