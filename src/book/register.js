import { Vector3 } from 'three'

const firstX = 3.23
const footZ = 3.015

// Five keepsakes sit in the outer foot margin below the printed right-page caption.
export function registerSeat(index, height) {
  return new Vector3(firstX + index * .36, height, footZ)
}

export function onRegister(point) {
  return point.x > firstX - .25 && point.x < firstX + 4 * .36 + .25 && Math.abs(point.z - footZ) < .17
}

export function registerCloseup(zoom, offsetX) {
  return [firstX + .72 + offsetX, -.87, footZ - .52, zoom, -.035, .24]
}
