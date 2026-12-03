import { onBeforeUnmount, ref, watch, type Ref } from 'vue'

/** Keep the gesture that folds a sheet from also advancing the camera rail. */
export function useArtifactScroll(active: Ref<boolean>, close: () => void) {
  const gestureGap = 190
  const wheelQuietPeriod = 420
  const wheelCooling = ref(false)
  let controller: AbortController | undefined
  let wheelTimer: ReturnType<typeof setTimeout> | undefined
  let overflow = 0
  let lastInput = 0
  let lastX = 0,
    lastY = 0
  let touching = false
  let lastCard: HTMLElement | null = null
  let touchTarget: EventTarget | null = null

  function clear() {
    overflow = 0
    lastCard = null
  }

  // Re-arm on each packet, including packets delivered to the stage after the sheet unmounts.
  function holdWheel() {
    wheelCooling.value = true
    clearTimeout(wheelTimer)
    wheelTimer = setTimeout(() => {
      wheelCooling.value = false
      // Removing a touched card can also remove the recipient of touchend.
      if (!active.value) {
        touching = false
        detach()
      }
    }, wheelQuietPeriod)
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
    if (!active.value || !(target instanceof Element) || !dy) return
    const card = target.closest<HTMLElement>('.trial-card')
    if (card !== lastCard || Math.sign(overflow) !== Math.sign(dy)) overflow = 0
    lastCard = card
    if (card) {
      // Once the browser owns a native pan it also owns its momentum.
      if (nativeTouch && !event.cancelable) return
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
        // The touched scroller can pan natively. At its edge, move the parent
        // ourselves so the same distance cannot get stranded between scrollers.
        if (nativeTouch && node === scrollers[0] && node.contains(target)) return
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
    holdWheel()
    close()
  }

  function wheel(event: WheelEvent) {
    if (event.ctrlKey) return
    if (wheelCooling.value && event.deltaY) {
      if (event.cancelable) event.preventDefault()
      event.stopPropagation()
      holdWheel()
      return
    }
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
    const unit =
      event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1
    handle(event.target, event.deltaY * unit, event, false)
  }
  function start(event: TouchEvent) {
    clear()
    touching = (active.value || wheelCooling.value) && event.touches.length === 1
    touchTarget = event.target
    lastX = event.touches[0].clientX
    lastY = event.touches[0].clientY
  }
  function move(event: TouchEvent) {
    if (!touching || event.touches.length !== 1) return
    if (!active.value) {
      if (event.cancelable) event.preventDefault()
      holdWheel()
      return
    }
    const { clientX, clientY } = event.touches[0]
    const dx = lastX - clientX,
      dy = lastY - clientY
    lastX = clientX
    lastY = clientY
    if (Math.abs(dy) > Math.abs(dx)) handle(touchTarget, dy, event, true)
  }
  function end() {
    if (touching && !active.value && wheelCooling.value) holdWheel()
    touching = false
    clear()
    if (!active.value && !wheelCooling.value) detach()
  }
  function detach() {
    clearTimeout(wheelTimer)
    controller?.abort()
    controller = undefined
    clear()
  }
  watch(active, (open) => {
    if (!open) {
      if (!wheelCooling.value && !touching) detach()
      return
    }
    clearTimeout(wheelTimer)
    wheelCooling.value = false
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
  return wheelCooling
}
