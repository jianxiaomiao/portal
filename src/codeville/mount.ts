import { createApp, h, reactive } from 'vue'
import type { ModelFormat } from './scene/model'
import Explore from './App.vue'
import './style.css'

export function mountTown(container: HTMLElement, compact: boolean, model: ModelFormat) {
  const state = reactive({ compact, model, navigation: 0 })
  const app = createApp({ render: () => h(Explore, { ...state }) })
  app.mount(container)
  return {
    navigate(preview: boolean) {
      state.compact = preview
      state.navigation++
    },
    setModel(format: ModelFormat) {
      state.model = format
    },
    dispose() {
      app.unmount()
    },
  }
}
