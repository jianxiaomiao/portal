import { Vector2, Vector4 } from 'three'
import type { WorldSnapshot } from '../worldState'

const seasons = ['spring', 'summer', 'autumn', 'winter'] as const
const weathers = ['rain', 'snow', 'fog', 'wind'] as const
const duration = 1.6

// Retarget each dimension from its displayed value, even midway through a transition.
class Blend {
  readonly value = new Vector4(0, 0, 0, 0)
  private from = this.value.clone()
  private to = this.value.clone()
  private age = duration
  set(x: number, y: number, z: number, w: number, initial: boolean) {
    if (this.to.x === x && this.to.y === y && this.to.z === z && this.to.w === w) return
    this.from.copy(this.value)
    this.to.set(x, y, z, w)
    this.age = initial ? duration : 0
    if (initial) this.value.copy(this.to)
  }
  step(dt: number) {
    if (this.age >= duration) return
    this.age = Math.min(duration, this.age + dt)
    const t = this.age / duration
    this.value.lerpVectors(this.from, this.to, t * t * (3 - 2 * t))
  }
}

export class Climate {
  readonly season = new Blend()
  readonly weather = new Blend()
  readonly light = new Blend()
  readonly rain = { value: 0 }
  readonly snowCover = { value: 0 }
  readonly wind = { value: new Vector2() }
  readonly night = { value: 0 }
  readonly time = { value: 0 }
  constructor(state: Readonly<WorldSnapshot>) {
    this.set(state, true)
    this.step(0, false)
  }
  set(state: Readonly<WorldSnapshot>, initial = false) {
    const s = seasons.indexOf(state.season),
      w = weathers.findIndex((v) => v === state.weather)
    this.season.set(+(s === 0), +(s === 1), +(s === 2), +(s === 3), initial)
    this.weather.set(+(w === 0), +(w === 1), +(w === 2), +(w === 3), initial)
    this.light.set(
      +(state.timeOfDay === 'day'),
      +(state.timeOfDay === 'dusk'),
      +(state.timeOfDay === 'night'),
      0,
      initial,
    )
  }
  step(dt: number, motion: boolean) {
    this.season.step(dt)
    this.weather.step(dt)
    this.light.step(dt)
    const w = this.weather.value
    this.rain.value = w.x
    this.night.value = this.light.value.y * 0.45 + this.light.value.z
    this.snowCover.value =
      this.season.value.w * (0.72 - 0.28 * w.x) + w.y * (0.36 - 0.18 * this.season.value.w)
    this.wind.value.set(0.055 + 0.83 * w.w + 0.21 * w.x + 0.12 * w.y, -0.025 - 0.35 * w.w - 0.09 * w.x)
    if (motion) this.time.value += Math.min(0.1, dt)
  }
}
