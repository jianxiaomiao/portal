import type { InjectionKey, Ref } from 'vue'
export const collection: InjectionKey<Ref<string>> = Symbol(
  'night-post-collection',
)
