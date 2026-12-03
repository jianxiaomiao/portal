import { createForms } from './forms.js'
import { bakeReliefData } from './deck.js'

// Only transferable CPU data crosses the worker boundary. The renderer owns the GPU resources.
const buffers = []
function transfer(array) {
  buffers.push(array.buffer)
  return array
}
function shell(geometry) {
  return { position: transfer(geometry.attributes.position.array), normal: transfer(geometry.attributes.normal.array) }
}
const forms = createForms().map(({ volume, skin, low }) => ({
  volume: transfer(volume.image.data), skin: shell(skin), low: shell(low),
}))
self.postMessage({ forms, relief: transfer(bakeReliefData()) }, buffers)
