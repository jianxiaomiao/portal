import { computed, nextTick, onScopeDispose, ref, type Ref } from 'vue'

export const rankOf = (index: number, head: number, size: number) =>
  (index - head + size) % size

export function pose(rank: number) {
  return `translate3d(calc(var(--spread) * ${rank}), ${-rank * 21}px, 0) scale(${1 - rank * 0.043}) rotate(${rank * 1.35}deg)`
}

// FLIP keyed shells between their two logical slots. Vacated slots become
// available in a staggered sequence, so even a long index jump only paints five plates.
export function useDeckMotion(size: number, visible: Ref<boolean>) {
  const head = ref(0),
    requested = ref(0),
    destination = ref(0),
    moving = ref(false)
  const shells = new Map<number, HTMLElement>()
  const order = computed(() =>
    Array.from({ length: size }, (_, n) => (head.value + n) % size),
  )
  let animations: Animation[] = [],
    disposed = false
  function settle() {
    animations.forEach((a) => a.finish())
  }
  async function select(index: number) {
    requested.value = (index + size) % size
    if (moving.value) return
    while (!disposed && head.value !== requested.value) {
      const from = head.value,
        to = requested.value
      destination.value = to
      moving.value = true
      if (
        visible.value &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        // Pair every departing shell with an entering one. Stagger the handoffs
        // from back to front so even disjoint windows never empty the table.
        const departing = order.value
          .slice(0, 5)
          .filter((i) => rankOf(i, to, size) >= 5)
          .reverse()
        const arriving = Array.from(
          { length: Math.min(5, size) },
          (_, r) => (to + r) % size,
        ).filter((i) => rankOf(i, from, size) >= 5)
        const handoff = new Map<number, number>()
        departing.forEach((id, j) => {
          const cut =
            departing.length === 1
              ? 0.52
              : 0.27 + (0.42 * j) / (departing.length - 1)
          handoff.set(id, cut)
          handoff.set(arriving[j], cut)
        })
        for (const [i, el] of shells) {
          const a = rankOf(i, from, size),
            b = rankOf(i, to, size)
          if (a >= 5 && b >= 5) continue
          const incoming = a >= 5,
            leaving = b >= 5
          const left = {
            transform: pose(incoming ? 4 : a),
            opacity: incoming ? 0 : 1,
          }
          const right = {
            transform: pose(leaving ? 4 : b),
            opacity: leaving ? 0 : 1,
          }
          const cut = handoff.get(i) ?? 0.5
          const frames: Keyframe[] = leaving
            ? [
                left,
                {
                  offset: cut * 0.58,
                  transform:
                    a === 0
                      ? 'translate3d(-8%, 4%, 0) scale(.91) rotate(-5deg)'
                      : pose(a + 0.3),
                  opacity: 0.65,
                },
                { ...right, offset: cut },
                right,
              ]
            : incoming
              ? [left, { ...left, offset: cut }, right]
              : [left, right]
          el.style.visibility = 'visible'
          el.style.zIndex = String(
            20 -
              (leaving ? a : incoming ? b : Math.min(a, b)) * 2 -
              (leaving ? 0 : 1),
          )
          animations.push(
            el.animate(frames, {
              duration: 730,
              easing: 'cubic-bezier(.33,0,.22,1)',
              fill: 'both',
            }),
          )
        }
        await Promise.allSettled(animations.map((a) => a.finished))
      }
      if (disposed) return
      head.value = to
      await nextTick()
      animations.forEach((a) => a.cancel())
      animations = []
      shells.forEach((el) => {
        el.style.removeProperty('visibility')
        el.style.removeProperty('z-index')
      })
      moving.value = false
    }
  }
  onScopeDispose(() => {
    disposed = true
    animations.forEach((a) => a.cancel())
    shells.clear()
  })
  return { head, requested, destination, moving, order, shells, select, settle }
}
