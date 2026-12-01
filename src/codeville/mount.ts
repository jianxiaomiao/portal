import { createApp, h, reactive } from 'vue'
import type { ModelFormat, TownLoadProgress } from './scene/model'
import Explore from './App.vue'
import './style.css'

export function mountTown(
  container: HTMLElement, compact: boolean, model: ModelFormat, startFollowing: boolean,
  onLoadProgress: (progress: TownLoadProgress | null) => void,
) {
  const state = reactive({ compact, model, startFollowing, navigation: 0, paused: false })
  const app = createApp({ render: () => h(Explore, { ...state, onLoadProgress }) })
  app.mount(container)
  return {
    navigate(preview: boolean) {
      state.compact = preview
      state.navigation++
    },
    setModel(format: ModelFormat) {
      state.model = format
    },
    setPaused(paused: boolean) {
      state.paused = paused
    },
    dispose() {
      app.unmount()
    },
  }
}
