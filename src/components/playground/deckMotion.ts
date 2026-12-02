import { computed, nextTick, onScopeDispose, ref, type Ref } from 'vue'

export const rankOf = (index: number, head: number, size: number) =>
  (index - head + size) % size

export function pose(rank: number) {
  return `translate3d(calc(var(--spread) * ${rank}), calc(var(--rise) * ${-rank}), 0) scale(${1 - Math.min(rank * 0.015, 0.22)}) rotate(${Math.min(rank * 0.32, 4)}deg)`
}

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
        for (const [i, el] of shells) {
          const before = rankOf(i, from, size),
            after = rankOf(i, to, size)
          const first = {
            transform: pose(before),
            opacity: 1,
            zIndex: size - before,
          }
          const last = {
            transform: pose(after),
            opacity: 1,
            zIndex: size - after,
          }
          // Cards passing the head travel behind the row; change their stacking
          // order at zero opacity. All advancing cards stay visible throughout.
          const frames: Keyframe[] =
            after > before
              ? [
                  first,
                  {
                    offset: 0.29,
                    transform:
                      pose(before) + ' translate(-5%, 5%) rotate(-3deg)',
                    opacity: 0,
                    zIndex: size - before,
                  },
                  {
                    offset: 0.3,
                    transform: pose(after) + ' translate(4%, -3%)',
                    opacity: 0,
                    zIndex: size - after,
                  },
                  last,
                ]
              : [first, last]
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
