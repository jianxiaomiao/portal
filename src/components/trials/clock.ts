import { onBeforeUnmount } from 'vue'

export function useTrialClock(
  reduced: () => boolean,
  transmit: (fraction: number | null) => void,
) {
  let alive = true,
    frame = 0
  let finishFrame: ((completed: boolean) => void) | undefined
  onBeforeUnmount(() => {
    alive = false
    cancelAnimationFrame(frame)
    finishFrame?.(false)
  })
  // One operation owns the clock. Closing a card retires its pending scene effects.
  function animate(
    ms: number,
    paint: (t: number) => void,
    immediate = reduced(),
  ) {
    return new Promise<boolean>((resolve) => {
      if (!alive) {
        resolve(false)
        return
      }
      finishFrame = resolve
      const start = performance.now()
      function tick(now: number) {
        const t = immediate ? 1 : Math.min(1, (now - start) / ms)
        paint(t)
        if (t === 1) {
          finishFrame = undefined
          resolve(true)
        } else frame = requestAnimationFrame(tick)
      }
      tick(start)
    })
  }
  async function signal(blocked: boolean | (() => boolean) = false) {
    if (reduced()) return alive
    const done = await animate(440, (t) =>
      transmit(
        (typeof blocked === 'function' ? blocked() : blocked)
          ? t < 0.78
            ? t * 0.7
            : 0.546 - 0.035 * Math.sin(((t - 0.78) * Math.PI) / 0.22)
          : t,
      ),
    )
    if (done) transmit(null)
    return done
  }
  return { animate, signal, isAlive: () => alive }
}
