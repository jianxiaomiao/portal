import { inject, watch, type InjectionKey, type Ref } from 'vue'

export const selectionDemo: InjectionKey<Ref<boolean>> =
  Symbol('selection-demo')
type Preview = { frame?: (progress: number) => void; finish?: () => void }

// The shell grants one preview per selection. Capture-phase input revokes it
// before the instrument handles the user's gesture.
export function useSelectionDemo(start: () => Preview, duration = 1800) {
  const enabled = inject(selectionDemo)
  if (!enabled) return
  watch(
    enabled,
    (run, _, cleanup) => {
      if (!run || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      let frame = 0,
        finishTimer: ReturnType<typeof setTimeout> | undefined,
        preview: Preview | undefined
      const timer = setTimeout(() => {
        preview = start()
        if (!preview.frame) {
          if (preview.finish)
            finishTimer = setTimeout(() => {
              preview?.finish?.()
              preview = undefined
            }, duration)
          return
        }
        const began = performance.now()
        function tick(now: number) {
          const t = Math.max(0, Math.min(1, (now - began) / duration))
          preview?.frame?.(t)
          if (t < 1) frame = requestAnimationFrame(tick)
          else {
            preview?.finish?.()
            preview = undefined
          }
        }
        frame = requestAnimationFrame(tick)
      }, 250)
      cleanup(() => {
        clearTimeout(timer)
        clearTimeout(finishTimer)
        cancelAnimationFrame(frame)
        preview?.finish?.()
      })
    },
    { immediate: true, flush: 'sync' },
  )
}
