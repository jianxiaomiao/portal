import { computed, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'

const SCROLL_QUIET_MS = 3000
const STYLE_ID = 'portal-iframe-pause-style'

interface PatchedWindow extends Window {
  __portalRafPatched?: boolean
  __portalPaused?: boolean
  __portalPendingRafs?: Array<{ id: number; cb: FrameRequestCallback }>
  __portalSetPaused?: (paused: boolean) => void
}

function patchIframeWindow(win: PatchedWindow) {
  if (win.__portalRafPatched) return
  win.__portalRafPatched = true
  win.__portalPaused = false
  win.__portalPendingRafs = []

  const rawRaf = win.requestAnimationFrame.bind(win)
  const rawCaf = win.cancelAnimationFrame.bind(win)
  let virtualId = 100000

  win.requestAnimationFrame = (cb: FrameRequestCallback): number => {
    if (!win.__portalPaused) {
      return rawRaf(cb)
    }
    const id = ++virtualId
    win.__portalPendingRafs!.push({ id, cb })
    return id
  }

  win.cancelAnimationFrame = (id: number): void => {
    const queue = win.__portalPendingRafs
    if (queue && queue.length) {
      const idx = queue.findIndex((item) => item.id === id)
      if (idx !== -1) {
        queue.splice(idx, 1)
        return
      }
    }
    rawCaf(id)
  }

  win.__portalSetPaused = (paused: boolean) => {
    const wasPaused = Boolean(win.__portalPaused)
    win.__portalPaused = paused
    if (wasPaused && !paused && win.__portalPendingRafs?.length) {
      const queued = win.__portalPendingRafs.splice(0)
      for (const item of queued) {
        rawRaf(item.cb)
      }
    }
  }
}

function applyIframePause(iframe: HTMLIFrameElement | null, paused: boolean) {
  if (!iframe) return
  try {
    const win = iframe.contentWindow as PatchedWindow | null
    const doc = iframe.contentDocument
    if (!win || !doc || !doc.documentElement) return

    if (!doc.getElementById(STYLE_ID)) {
      const style = doc.createElement('style')
      style.id = STYLE_ID
      style.textContent = `
html.portal-paused,
html.portal-paused *,
html.portal-paused *::before,
html.portal-paused *::after {
  animation-play-state: paused !important;
  transition-duration: 0s !important;
}
`
      ;(doc.head || doc.documentElement).appendChild(style)
    }

    patchIframeWindow(win)
    doc.documentElement.classList.toggle('portal-paused', paused)
    win.__portalSetPaused?.(paused)

    if (typeof doc.getAnimations === 'function') {
      for (const anim of doc.getAnimations()) {
        try {
          if (paused) anim.pause()
          else if (anim.playState === 'paused') anim.play()
        } catch {
          // Ignore finished/detached animations
        }
      }
    }
  } catch {
    // Ignore cross-origin or mid-navigation iframe errors
  }
}

export function useIframePause(
  containerRef: Ref<HTMLElement | null>,
  iframeRef: Ref<HTMLIFrameElement | null>,
) {
  const scrolling = ref(false)
  const offscreen = ref(false)
  const hidden = ref(false)
  const isPaused = computed(() => scrolling.value || offscreen.value || hidden.value)

  let scrollTimer: ReturnType<typeof setTimeout> | undefined
  let observer: IntersectionObserver | undefined

  function markScroll() {
    scrolling.value = true
    clearTimeout(scrollTimer)
    scrollTimer = setTimeout(() => {
      scrolling.value = false
    }, SCROLL_QUIET_MS)
  }

  function updateVisibility() {
    hidden.value = typeof document !== 'undefined' && document.hidden
  }

  function syncPauseState() {
    applyIframePause(iframeRef.value, isPaused.value)
  }

  watch(isPaused, () => {
    syncPauseState()
  })

  onMounted(() => {
    if (typeof window === 'undefined') return
    updateVisibility()
    document.addEventListener('visibilitychange', updateVisibility)
    window.addEventListener('scroll', markScroll, { passive: true })

    if (containerRef.value && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(([entry]) => {
        if (entry) offscreen.value = !entry.isIntersecting
      })
      observer.observe(containerRef.value)
    }
  })

  onBeforeUnmount(() => {
    clearTimeout(scrollTimer)
    observer?.disconnect()
    if (typeof window !== 'undefined') {
      window.removeEventListener('scroll', markScroll)
      document.removeEventListener('visibilitychange', updateVisibility)
    }
  })

  return {
    isPaused,
    syncPauseState,
  }
}
