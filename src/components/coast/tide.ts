import { clamp01, observePassage, settle } from '../../passage'

export const drops = [
  [-47, 42, .00], [-27, 69, .04], [-7, 86, .13], [18, 72, .06], [43, 59, .10], [70, 40, .19],
  [-60, 24, .16], [-13, 51, .22], [31, 94, .15], [56, 74, .24], [86, 29, .07],
]
const between = (p: number, from: number, to: number) => clamp01((p - from) / (to - from))
const size = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const shift = (x: number, y = 0) => `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`
const reveal = (el: HTMLElement, fraction: number) => {
  el.style.clipPath = fraction >= 1 ? 'none' : `inset(0 ${((1 - clamp01(fraction)) * 100).toFixed(2)}% 0 0)`
}

export function mountTide(scene: HTMLElement, onLanded: (landed: boolean) => void) {
  const find = (name: string) => scene.querySelector<HTMLElement>('.' + name)!
  const rock = find('coast-rock'), wave = find('coast-wave'), wash = find('tide-wash')
  const breaker = find('breaker'), swell = find('swell')
  const runoff = find('rock-runoff'), backwash = find('backwash'), fan = find('spray-fan')
  const foam = find('impact-foam'), wet = find('wet-sand'), shallows = find('shallows')
  const bottle = find('bottle'), shells = find('shells'), star = find('starfish')
  const spray = [...scene.querySelectorAll<HTMLElement>('.droplet')]
  let lastWidth = 0, lastProgress = -1
  let shellX = 0, starX = 0
  let hit = 0, waveWidth = 0, bottleWidth = 0, shellWidth = 0, starWidth = 0
  return observePassage(scene, ({ top, width, height, viewport, reduced }) => {
    // Track the waterline itself, so contact happens on-screen even on short displays.
    const p = reduced ? 1 : clamp01((viewport * .89 - top - height * .62) / (viewport * .71))
    if (p === lastProgress && width === lastWidth) return
    if (width !== lastWidth) {
      lastWidth = width
      hit = size(width * .166, 73, 278)
      waveWidth = size(width * .38, 176, 425)
      bottleWidth = size(width * .08, 49, 101)
      shellWidth = size(width * .07, 42, 91)
      starWidth = size(width * .035, 26, 50)
      shellX = Math.max(width * .32, hit + bottleWidth * 2 + 16)
      starX = Math.max(width * .47, shellX + shellWidth + width * .10)
      shells.style.left = shellX + 'px'
      star.style.left = starX + 'px'
      scene.style.setProperty('--contact', hit + 'px')
      rock.style.width = size(width * .203, 103, 335) + 'px'
      scene.style.setProperty('--wave-width', waveWidth + 'px')
      bottle.style.width = bottleWidth + 'px'
      shells.style.width = shellWidth + 'px'
      star.style.width = starWidth + 'px'
    }
    lastProgress = p
    const approach = settle(between(p, .15, .35))
    const crush = settle(between(p, .35, .407))
    const collapse = settle(between(p, .375, .515))
    const ebb = settle(between(p, .48, .85))
    const crestX = hit + (1 - approach) * (width + 12 - hit)
    const bottleEdge = hit + bottleWidth * 1.9 + 8
    const front = crestX - crush * 12
      + (bottleEdge - hit + 12) * settle(between(p, .48, .68))
      + (width + 58 - bottleEdge) * settle(between(p, .68, .85))
    // The cap falls behind a stationary feathered waterline. Its volume moves
    // into the lower, longer shoulder before the wash pulls away from the rock.
    const lift = Math.sin(approach * Math.PI) * waveWidth * .012
    breaker.style.transform = shift(crestX - crush * 4)
    wave.style.transform = shift(0, waveWidth * (.032 * (1 - approach) + .275 * collapse) - lift) +
      ` rotate(${-2 * crush + 8 * collapse}deg) scale(${1 - .08 * crush},${.94 + .07 * approach})`
    wave.style.opacity = String(1 - settle(between(p, .47, .525)))
    const surge = settle(between(p, .36, .48))
    swell.style.transform = `translateY(-60%) scale(${1 + .13 * surge},${.72 + .22 * approach - .57 * surge})`
    swell.style.opacity = String(1 - settle(between(p, .46, .58)))
    rock.style.transform = shift(-20 * (1 - settle(between(p, 0, .15))))
    wash.style.transform = shift(front)
    foam.style.opacity = String(settle(between(p, .345, .399)) * (1 - settle(between(p, .46, .64))))
    foam.style.transform = `scale(${.25 + crush * .75 + .42 * collapse},${.62 + .38 * crush})`
    const wrap = settle(between(p, .365, .475))
    runoff.style.opacity = String(wrap * (1 - settle(between(p, .49, .635))))
    runoff.style.transform = `scaleX(${.18 + .82 * wrap})`
    const drain = settle(between(p, .435, .675))
    backwash.style.opacity = String(settle(between(p, .435, .515)) * (1 - settle(between(p, .53, .675))))
    backwash.style.transform = shift(drain * (bottleEdge - hit), drain * 5) + ` scaleX(${.56 + .62 * drain})`
    wet.style.transform = `scaleX(${.83 + .17 * drain})`
    const splash = between(p, .35, .47)
    fan.style.opacity = String(Math.min(1, splash * 7) * (1 - settle(between(splash, .5, 1))))
    fan.style.transform = `scale(${.22 + .84 * settle(splash * 2)},${.15 + .92 * Math.sin(Math.PI * splash)})`
    wet.style.opacity = String(settle(between(p, .37, .53)) * (1 - .88 * settle(between(p, .67, .89))))
    shallows.style.transform = `scaleY(${.50 + .26 * approach - .19 * ebb + .43 * settle(between(p, .85, 1))})`

    const drift = settle(between(p, .48, .66))
    const bottleX = hit + bottleWidth * (.15 + .62 * drift)
    const rockBack = between(p, .57, .68)
    const wobble = Math.sin(rockBack * Math.PI * 4) * (1 - rockBack) * 7
    bottle.style.transform = shift(bottleX, -6 * Math.sin(drift * Math.PI)) +
      ` rotate(${-17 + drift * 10 + wobble}deg)`
    reveal(bottle, p < .48 ? 0 : (front - bottleX) / bottleWidth)
    reveal(shells, p < .48 ? 0 : (front - shellX) / shellWidth)
    reveal(star, p < .48 ? 0 : (front - starX) / starWidth)
    onLanded(p >= .68)

    const mobile = width <= 540
    const distance = mobile ? .56 : 1
    for (let i = 0; i < (mobile ? 6 : spray.length); i++) {
      const drop = spray[i]
      const [dx, rise, delay] = drops[i]
      const t = between(p, .35 + delay * .12, .468 + delay * .12)
      drop.style.opacity = String(Math.min(1, t * 10) * (1 - settle(between(t, .58, 1))))
      drop.style.transform = shift(dx * t * distance, (-4 * rise * t * (1 - t) + 12 * t) * distance) +
        ` rotate(${dx * .7 + t * 58}deg) scale(${1 - .48 * t})`
    }
    scene.dataset.progress = p.toFixed(4)
  })
}
