import { onBeforeUnmount, watch, type Ref } from 'vue'

/** Keep the gesture that folds a sheet from also advancing the camera rail. */
export function useArtifactScroll(active: Ref<boolean>, close: () => void) {
  const gestureGap = 190
  let controller: AbortController | undefined
  let cleanupTimer: ReturnType<typeof setTimeout> | undefined
  let overflow = 0
  let lastInput = 0
  let tail = false
  let lastX = 0,
    lastY = 0
  let touching = false
  let lastCard: HTMLElement | null = null
  let touchTarget: EventTarget | null = null

  function clear() {
    overflow = 0
    tail = false
    lastCard = null
  }

  function handle(
    target: EventTarget | null,
    dy: number,
    event: Event,
    nativeTouch: boolean,
  ) {
    const now = performance.now()
    if (!nativeTouch && now - lastInput > gestureGap) clear()
    lastInput = now
    if (tail && !active.value) {
      settleTail()
      if (event.cancelable) event.preventDefault()
      return
    }
    if (!active.value || !(target instanceof Element) || !dy) return
    tail = false
    const card = target.closest<HTMLElement>('.trial-card')
    if (card !== lastCard || Math.sign(overflow) !== Math.sign(dy)) overflow = 0
    lastCard = card
    if (card) {
      const scrollers: HTMLElement[] = []
      for (
        let node: Element | null = target;
        node && card.contains(node);
        node = node.parentElement
      ) {
        if (
          node instanceof HTMLElement &&
          node.scrollHeight > node.clientHeight + 1 &&
          /auto|scroll/.test(getComputedStyle(node).overflowY)
        )
          scrollers.push(node)
      }
      // The spine and footer belong to the same sheet as its reading surface.
      if (!scrollers.length) {
        const reading = card.querySelector<HTMLElement>(
          '[data-paper-scroll], .trial-actions, .file-list',
        )
        if (reading) scrollers.push(reading)
      }
      let rest = dy
      for (const node of scrollers) {
        const available =
          rest > 0
            ? node.scrollHeight - node.clientHeight - node.scrollTop
            : node.scrollTop
        if (available <= 1) continue
        overflow = 0
        if (nativeTouch && node.contains(target)) return // native pan and momentum
        const step = Math.sign(rest) * Math.min(Math.abs(rest), available)
        node.scrollTop += step
        rest -= step
        if (Math.abs(rest) < 1) break
      }
      if (event.cancelable) event.preventDefault()
      // An input that reaches the boundary finishes reading. Only further input folds the sheet.
      if (rest !== dy || !card.matches('[data-edge-dismiss="true"]')) return
      overflow += rest
      if (Math.abs(overflow) <= 48) return
    } else {
      if (event.cancelable) event.preventDefault()
      overflow += dy
      if (nativeTouch && Math.abs(overflow) < 14) return
    }
    tail = true
    close()
  }

  function wheel(event: WheelEvent) {
    if (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX))
      return
    const unit =
      event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1
    handle(event.target, event.deltaY * unit, event, false)
  }
  function start(event: TouchEvent) {
    clear()
    touching = active.value && event.touches.length === 1
    touchTarget = event.target
    lastX = event.touches[0].clientX
    lastY = event.touches[0].clientY
  }
  function move(event: TouchEvent) {
    if (!touching || event.touches.length !== 1) return
    const { clientX, clientY } = event.touches[0]
    const dx = lastX - clientX,
      dy = lastY - clientY
    lastX = clientX
    lastY = clientY
    if (Math.abs(dy) > Math.abs(dx)) handle(touchTarget, dy, event, true)
  }
  function end() {
    touching = false
    clear()
    if (!active.value) detach()
  }
  function detach() {
    clearTimeout(cleanupTimer)
    controller?.abort()
    controller = undefined
    clear()
  }
  function settleTail() {
    clearTimeout(cleanupTimer)
    cleanupTimer = setTimeout(detach, gestureGap + 40)
  }
  watch(active, (open) => {
    clearTimeout(cleanupTimer)
    if (!open) {
      if (tail) settleTail()
      else detach()
      return
    }
    clear()
    if (controller) return
    controller = new AbortController()
    const opts = { capture: true, passive: false, signal: controller.signal }
    window.addEventListener('wheel', wheel, opts)
    window.addEventListener('touchmove', move, opts)
    window.addEventListener('touchstart', start, { ...opts, passive: true })
    window.addEventListener('touchend', end, opts)
    window.addEventListener('touchcancel', end, opts)
  })
  onBeforeUnmount(detach)
}
