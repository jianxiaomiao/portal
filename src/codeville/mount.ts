import { createApp, h, reactive, shallowRef } from 'vue'
import type { ModelFormat, TownLoadProgress } from './scene/model'
import type { Hotspot, Place } from './content'
import Explore from './App.vue'
import './style.css'

export type ShowcaseStop = 'home' | 'NX' | 'FO' | 'NC' | 'ST' | 'ST-open' | 'ST-book' | null

export function mountTown(
  container: HTMLElement,
  compact: boolean,
  model: ModelFormat,
  startFollowing: boolean,
  onLoadProgress: (progress: TownLoadProgress | null) => void,
  initialStop: ShowcaseStop = null,
  initialLockControls = false,
  onHotspotPick?: (hotspot: Hotspot) => void,
  onRailProgress?: (progress: number) => void,
  onPlacePick?: (place: Place) => void,
) {
  const state = reactive({
    compact,
    model,
    startFollowing,
    navigation: 0,
    paused: false,
    showcaseStop: initialStop as ShowcaseStop,
    scrollProgress: null as number | null,
    lockControls: initialLockControls,
    diveBook: false,
  })
  const explore = shallowRef<InstanceType<typeof Explore>>()
  const app = createApp({
    render: () => h(Explore, { ...state, ref: explore, onLoadProgress, onHotspotPick, onRailProgress, onPlacePick }),
  })
  app.mount(container)
  return {
    lookAtPlaza() { explore.value?.lookAtPlaza() },
    get world() { return explore.value?.world },
    get trialScene() { return explore.value?.trialScene },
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
    setShowcaseStop(stop: ShowcaseStop) {
      state.showcaseStop = stop
    },
    setScrollProgress(progress: number | null) {
      state.scrollProgress = progress
    },
    setLockControls(locked: boolean) {
      state.lockControls = locked
    },
    setDiveBook(active: boolean) {
      state.diveBook = active
    },
    dispose() {
      app.unmount()
    },
  }
}
