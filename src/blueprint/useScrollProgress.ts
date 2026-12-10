import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

export function clamp(value: number, min = 0, max = 1): number {
  return value < min ? min : value > max ? max : value
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function segment(p: number, start: number, end: number): number {
  if (end <= start) return p >= end ? 1 : 0
  return clamp((p - start) / (end - start), 0, 1)
}

export function smoothstep(t: number): number {
  const c = clamp(t, 0, 1)
  return c * c * (3 - 2 * c)
}

export function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1)
  return 1 - Math.pow(1 - c, 3)
}

export function easeInOutCubic(t: number): number {
  const c = clamp(t, 0, 1)
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2
}

/**
 * Computes deterministic 0..1 scroll progress for a sticky track element.
 * Supports forward scroll, reverse scroll, fast jump, and anchor jumps with zero timers.
 * When prefers-reduced-motion is enabled or the full sticky stage cannot fit,
 * returns `staticFallback` so all key states remain cleanly readable without sticky trapping.
 */
export function useStickyProgress(
  trackRef: Ref<HTMLElement | null>,
  options?: {
    staticFallback?: number
    enterOffset?: number
  },
) {
  const progress = ref(options?.staticFallback ?? 0)
  const isInView = ref(false)
  const reducedMotion = ref(false)
  const shortViewport = ref(false)
  const isCompact = ref(false)

  let rafId = 0
  let mql: MediaQueryList | null = null
  let resizeObserver: ResizeObserver | null = null

  function measure() {
    rafId = 0
    if (typeof window === 'undefined') return
    const compact = window.innerWidth < 960
    isCompact.value = compact

    // Each stage has a 756px minimum and sits below the 54px header.
    shortViewport.value = window.innerHeight < 810

    if (reducedMotion.value || compact || shortViewport.value) {
      progress.value = options?.staticFallback ?? 0.65
      isInView.value = true
      return
    }

    const el = trackRef.value
    if (!el) return
    const rect = el.getBoundingClientRect()
    const vh = window.innerHeight || 900
    const scrollable = Math.max(1, rect.height - vh)
    const offset = options?.enterOffset ?? 0
    const raw = (-rect.top + offset) / scrollable
    progress.value = clamp(raw, 0, 1)
    isInView.value = rect.bottom > 0 && rect.top < vh
  }

  function scheduleMeasure() {
    if (rafId) return
    rafId = window.requestAnimationFrame(measure)
  }

  function onMotionChange(e: MediaQueryListEvent) {
    reducedMotion.value = e.matches
    scheduleMeasure()
  }

  onMounted(() => {
    if (typeof window === 'undefined') return
    mql = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotion.value = mql.matches
    mql.addEventListener('change', onMotionChange)

    window.addEventListener('scroll', scheduleMeasure, { passive: true })
    window.addEventListener('resize', scheduleMeasure, { passive: true })
    window.addEventListener('pageshow', scheduleMeasure)

    if (typeof ResizeObserver !== 'undefined' && trackRef.value) {
      resizeObserver = new ResizeObserver(scheduleMeasure)
      resizeObserver.observe(trackRef.value)
    }

    measure()
  })

  onBeforeUnmount(() => {
    if (rafId) window.cancelAnimationFrame(rafId)
    if (mql) mql.removeEventListener('change', onMotionChange)
    if (typeof window !== 'undefined') {
      window.removeEventListener('scroll', scheduleMeasure)
      window.removeEventListener('resize', scheduleMeasure)
      window.removeEventListener('pageshow', scheduleMeasure)
    }
    if (resizeObserver) resizeObserver.disconnect()
  })

  return {
    progress,
    isInView,
    reducedMotion,
    isCompact,
    shortViewport,
  }
}

export interface GlobalScrollState {
  progress: Ref<number>
  activeAct: Ref<string>
  isDarkHeader: Ref<boolean>
  reducedMotion: Ref<boolean>
}

export function useGlobalBlueprintScroll(
  actIds: readonly string[],
  darkActIds: readonly string[],
): GlobalScrollState {
  const progress = ref(0)
  const activeAct = ref(actIds[0] || 'act-overview')
  const isDarkHeader = ref(false)
  const reducedMotion = ref(false)

  let rafId = 0
  let mql: MediaQueryList | null = null
  let resizeObserver: ResizeObserver | null = null

  function measure() {
    rafId = 0
    if (typeof window === 'undefined') return
    const doc = document.documentElement
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight)
    progress.value = clamp(window.scrollY / maxScroll, 0, 1)

    const probeY = Math.min(window.innerHeight * 0.34, 300)
    const headerProbeY = 28

    let foundAct = actIds[0] || 'act-overview'
    let headerDark = false

    for (const id of actIds) {
      const el = document.getElementById(id)
      if (!el) continue
      const rect = el.getBoundingClientRect()
      if (rect.top <= probeY) {
        foundAct = id
      }
      if (darkActIds.includes(id) && rect.top <= headerProbeY && rect.bottom > headerProbeY) {
        headerDark = true
      }
    }

    activeAct.value = foundAct
    isDarkHeader.value = headerDark
  }

  function schedule() {
    if (rafId) return
    rafId = window.requestAnimationFrame(measure)
  }

  function onMotionChange(e: MediaQueryListEvent) {
    reducedMotion.value = e.matches
  }

  onMounted(() => {
    if (typeof window === 'undefined') return
    mql = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotion.value = mql.matches
    mql.addEventListener('change', onMotionChange)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    window.addEventListener('pageshow', schedule)
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(schedule)
      resizeObserver.observe(document.documentElement)
    }
    measure()
  })

  onBeforeUnmount(() => {
    if (rafId) window.cancelAnimationFrame(rafId)
    if (mql) mql.removeEventListener('change', onMotionChange)
    if (typeof window !== 'undefined') {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('pageshow', schedule)
    }
    resizeObserver?.disconnect()
  })

  return {
    progress,
    activeAct,
    isDarkHeader,
    reducedMotion,
  }
}
