import { computed, nextTick, onScopeDispose, ref, type Ref } from 'vue'

export const rankOf = (index: number, head: number, size: number) => (index - head + size) % size

export function pose(rank: number) {
  return `translate3d(calc(var(--spread) * ${rank}), ${-rank * 21}px, 0) scale(${1 - rank * .043}) rotate(${rank * 1.35}deg)`
}

// FLIP keyed shells between their two logical slots. Vacated slots become
// available at the midpoint, so even a long index jump only paints five plates.
export function useDeckMotion(size: number, visible: Ref<boolean>) {
  const head = ref(0), requested = ref(0), moving = ref(false)
  const shells = new Map<number, HTMLElement>()
  const order = computed(() => Array.from({ length: size }, (_, n) => (head.value + n) % size))
  let animations: Animation[] = [], disposed = false
  function settle() { animations.forEach(a => a.finish()) }
  async function select(index: number) {
    requested.value = (index + size) % size
    if (moving.value) return
    while (!disposed && head.value !== requested.value) {
      const from = head.value, to = requested.value
      moving.value = true
      if (visible.value && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        for (const [i, el] of shells) {
          const a = rankOf(i, from, size), b = rankOf(i, to, size)
          if (a >= 5 && b >= 5) continue
          const incoming = a >= 5, leaving = b >= 5
          const left = { transform: pose(incoming ? 4 : a), opacity: incoming ? 0 : 1 }
          const right = { transform: pose(leaving ? 4 : b), opacity: leaving ? 0 : 1 }
          const frames: Keyframe[] = leaving ? [
            left, { offset: .28, transform: a === 0 ? 'translate3d(-8%, 4%, 0) scale(.91) rotate(-5deg)' : pose(a + .3), opacity: .65 },
            { ...right, offset: .5 }, right,
          ] : incoming ? [left, { ...left, offset: .5 }, right] : [left, right]
          el.style.visibility = 'visible'
          el.style.zIndex = String(20 - (leaving ? a : incoming ? b : Math.min(a,b)) * 2 - (leaving ? 0 : 1))
          animations.push(el.animate(frames, { duration: 730, easing: 'cubic-bezier(.33,0,.22,1)', fill: 'both' }))
        }
        await Promise.allSettled(animations.map(a => a.finished))
      }
      if (disposed) return
      head.value = to
      await nextTick()
      animations.forEach(a => a.cancel())
      animations = []
      shells.forEach(el => { el.style.removeProperty('visibility'); el.style.removeProperty('z-index') })
      moving.value = false
    }
  }
  onScopeDispose(() => { disposed = true; animations.forEach(a => a.cancel()); shells.clear() })
  return { head, requested, moving, order, shells, select, settle }
}
