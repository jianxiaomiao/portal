import type { ObjectDirective } from 'vue'

let observer: IntersectionObserver | undefined
export const vArrive: ObjectDirective<HTMLElement> = {
  mounted(el) {
    if (!('IntersectionObserver' in window)) return
    observer ??= new IntersectionObserver((entries, self) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('motion-arrived')
        self.unobserve(entry.target)
      }
    }, { threshold: 0.12 })
    observer.observe(el)
  },
  unmounted(el) { observer?.unobserve(el) },
}
