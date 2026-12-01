<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { href } from '../catalog'
import { SITE_PROFILE } from '../config/projects'

const section = ref<HTMLElement>()
const heading = ref<HTMLElement>()
const lines = ['在这里，代码不只是工具，', '而是五座可以走进去', '把玩的小展馆。']
const stamps = [
  { scene: 'quay-day', label: '滨水码头', depth: 1.0 },
  { scene: 'market-dusk', label: '黄昏街市', depth: .46 },
  { scene: 'reverse-night', label: '云海夜航', depth: 1.18 },
  { scene: 'residential-day', label: '小镇街角', depth: .62 },
  { scene: 'st-dusk', label: '暮色工作室', depth: .78 },
]

let cleanup: (() => void) | undefined
onMounted(() => {
  const band = section.value!, title = heading.value!
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const mouse = matchMedia('(hover: hover) and (pointer: fine)')
  let frame = 0, visible = false

  function paint() {
    frame = 0
    const box = title.getBoundingClientRect()
    const center = box.top + box.height / 2
    const h = document.documentElement.clientHeight
    // Fill from the moment the heading enters until its top reaches mid-screen.
    const ink = Math.max(0, Math.min(1, (h - box.top) / (h * .5)))
    title.style.setProperty('--ink', String(ink * lines.join('').length))
    const depth = Math.max(-1, Math.min(1, (center - h / 2) / (h * .72)))
    band.style.setProperty('--travel', depth.toFixed(4))
  }
  function schedule() {
    if (visible && !reduce.matches && !frame) frame = requestAnimationFrame(paint)
  }
  function centerPointer() {
    band.style.setProperty('--mx', '0')
    band.style.setProperty('--my', '0')
  }
  function steer(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || !mouse.matches || reduce.matches) return
    band.style.setProperty('--mx', String(2 * e.clientX / innerWidth - 1))
    band.style.setProperty('--my', String(2 * e.clientY / innerHeight - 1))
  }
  function sync() {
    if (reduce.matches) centerPointer()
    schedule()
  }

  paint()
  band.classList.add('garden-ready')
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) paint()
  })
  observer.observe(band)
  const resize = new ResizeObserver(schedule)
  resize.observe(band)
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  window.addEventListener('pageshow', schedule)
  reduce.addEventListener('change', sync)
  band.addEventListener('pointermove', steer, { passive: true })
  band.addEventListener('pointerleave', centerPointer)
  cleanup = () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    resize.disconnect()
    reduce.removeEventListener('change', sync)
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    window.removeEventListener('pageshow', schedule)
    band.removeEventListener('pointermove', steer)
    band.removeEventListener('pointerleave', centerPointer)
  }
})
onBeforeUnmount(() => cleanup?.())
</script>

<template>
  <section ref="section" class="manifesto-band">
    <div class="manifesto-inner">
      <div class="stamp-field" aria-hidden="true">
        <div v-for="stamp in stamps" :key="stamp.scene" class="stamp-slot"
             :class="'stamp-' + stamp.scene" :style="{ '--depth': stamp.depth }">
          <div class="stamp-mount">
            <figure class="postage-stamp">
              <img :src="href('postcards/' + stamp.scene + '.webp')" alt="" loading="lazy" decoding="async">
              <figcaption><span>{{ stamp.label }}</span><small>CODEVILLE</small></figcaption>
            </figure>
          </div>
        </div>
      </div>
      <div class="manifesto-copy">
        <p class="manifesto-kicker">ABOUT THIS GARDEN</p>
        <h2 ref="heading" class="manifesto-heading" :aria-label="lines.join('')">
          <span class="ink-line" aria-hidden="true"><span class="ink-run" :data-text="lines[0]"
            :style="{ '--start': 0, '--length': lines[0].length }">{{ lines[0] }}</span></span>
          <span class="ink-line" aria-hidden="true"><span v-for="(line, index) in lines.slice(1)" :key="line"
            class="ink-run" :data-text="line"
            :style="{ '--start': lines.slice(0, index + 1).join('').length, '--length': line.length }">{{ line }}</span></span>
        </h2>
        <p class="manifesto-desc">
          区别于面向求职的
          <a :href="SITE_PROFILE.careerSite" target="_blank" rel="noopener noreferrer" class="manifesto-link">myxiaomiao.com</a>，这里专注呈现交互美学、奇思妙想、个人开发手记与原版软件试玩。
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.manifesto-band {
  position: relative; overflow: clip; background: var(--pb-bg); color: #302b24;
  border-bottom: 1px solid #31282014;
  --travel: 0; --mx: 0; --my: 0; --drift: 82px;
}
.manifesto-inner {
  position: relative; max-width: 1540px; margin: auto;
  min-height: clamp(590px, 80svh, 810px); display: grid; place-items: center;
}
.manifesto-copy { position: relative; z-index: 1; text-align: center; padding-inline: 18px; }
.manifesto-kicker { margin: 0 0 20px; font: 12px var(--font-serif); letter-spacing: .24em; color: #827464; }
.manifesto-heading { margin: 0; font: 500 clamp(27px, 2.8vw, 42px)/1.52 var(--font-serif); }
.ink-line { display: block; }
.ink-run { display: inline-block; position: relative; white-space: nowrap; }
.manifesto-desc { margin: 22px auto 0; max-width: 495px; font-size: 14px; line-height: 1.8; color: #6b5f52; }
.manifesto-link { color: #1b3442; border-bottom: 1px solid #1b344259; font-weight: 600; }
.stamp-field { position: absolute; inset: 0; pointer-events: none; user-select: none; }
.stamp-slot { position: absolute; width: var(--size); }
.stamp-mount { position: relative; filter: drop-shadow(0 6px 6px #66513c22); transform: rotate(var(--angle)); }
.stamp-mount::after {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  width: clamp(14px, 13%, 24px);
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  background: rgb(226 207 164 / 60%);
  border: 1px solid rgb(157 133 87 / 22%);
}
.postage-stamp {
  margin: 0; padding: 9px; background: var(--stock, #fbf8ea); color: var(--print, #42594e);
  /* Four repeating half-punches leave the page visible through the perforations. */
  mask:
    linear-gradient(#000 0 0) center / calc(100% - 10px) calc(100% - 10px) no-repeat,
    radial-gradient(circle at 0 50%, transparent 2.1px, #000 2.65px) left / 5px 9px repeat-y,
    radial-gradient(circle at 100% 50%, transparent 2.1px, #000 2.65px) right / 5px 9px repeat-y,
    radial-gradient(circle at 50% 0, transparent 2.1px, #000 2.65px) top / 9px 5px repeat-x,
    radial-gradient(circle at 50% 100%, transparent 2.1px, #000 2.65px) bottom / 9px 5px repeat-x;
}
.postage-stamp img {
  display: block; width: 100%; aspect-ratio: var(--ratio, 1.6); object-fit: cover;
  border: 1px solid currentColor; padding: 2px;
}
.postage-stamp figcaption { display: flex; align-items: baseline; justify-content: space-between; gap: 4px; padding: 5px 2px 0; }
.postage-stamp figcaption span { font: 600 clamp(10px, .84vw, 13px) var(--font-serif); }
.postage-stamp small { font: 600 clamp(7px, .55vw, 9px) Georgia, serif; letter-spacing: .09em; }
.stamp-quay-day { left: 3%; top: 45%; --size: clamp(145px, 15vw, 210px); --angle: -9deg; }
.stamp-market-dusk { left: 21%; top: 8%; --size: clamp(112px, 10.4vw, 153px); --angle: 6deg; --stock: #f5e5cd; --print: #805c42; }
.stamp-reverse-night { right: 3%; top: 22%; --size: clamp(150px, 14vw, 202px); --angle: 9deg; --ratio: 1.2; --stock: #e8edde; --print: #38564f; }
.stamp-residential-day { bottom: 8%; left: 23%; --size: clamp(106px, 10vw, 142px); --angle: 4deg; }
.stamp-st-dusk { right: 15%; bottom: 8%; --size: clamp(126px, 11.5vw, 166px); --angle: -6deg; --stock: #f5e5cd; --print: #805c42; }

@media (prefers-reduced-motion: no-preference) {
  .garden-ready .ink-run { color: transparent; -webkit-text-stroke: .7px #968b7e; }
  .garden-ready .ink-run::after {
    content: attr(data-text); position: absolute; inset: 0; color: #302b24; -webkit-text-stroke: 0;
    clip-path: inset(0 clamp(0%, calc((1 - (var(--ink) - var(--start)) / var(--length)) * 100%), 100%) 0 0);
  }
  .stamp-slot { transform: translateY(calc(var(--travel) * var(--depth) * var(--drift))); }
  .stamp-mount {
    transform: translate3d(calc(var(--mx) * var(--depth) * -19px), calc(var(--my) * var(--depth) * -13px), 0)
      rotate(calc(var(--angle) + var(--mx) * var(--depth) * 2deg));
    transition: transform 320ms cubic-bezier(.2,.7,.25,1);
  }
}
@media (max-width: 900px) {
  .manifesto-inner { min-height: 640px; }
  .manifesto-band { --drift: 54px; }
  .stamp-quay-day { left: 5%; top: 11%; }
  .stamp-market-dusk { display: none; }
  .stamp-reverse-night { top: 8%; right: 9%; --size: 128px; }
  .stamp-residential-day { left: 13%; bottom: 9%; }
  .stamp-st-dusk { right: 6%; bottom: 7%; }
}
@media (max-width: 540px) {
  .manifesto-inner { min-height: 605px; }
  .manifesto-band { --drift: 35px; }
  .manifesto-heading { font-size: clamp(22px, 6.1vw, 28px); }
  .manifesto-kicker { margin-bottom: 12px; }
  .manifesto-desc { font-size: 13px; max-width: 31ch; margin-top: 16px; }
  .stamp-quay-day { --size: 115px; left: 6%; top: 6%; }
  .stamp-reverse-night { --size: 94px; right: 8%; top: 9%; }
  .stamp-st-dusk { --size: 108px; bottom: 8%; }
  .stamp-residential-day { --size: 92px; left: 14%; bottom: 8%; }
  .postage-stamp { padding: 7px; }
  .postage-stamp figcaption { justify-content: center; }
  .postage-stamp small { display: none; }
}
@media (forced-colors: active) {
  .garden-ready .ink-run { color: CanvasText; -webkit-text-stroke: 0; }
  .garden-ready .ink-run::after { display: none; }
}
</style>
