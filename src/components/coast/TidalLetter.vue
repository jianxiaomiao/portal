<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { href } from '../../catalog'
import { drops, mountTide } from './tide'

const asset = (name: string) => href('coast/' + name + '.webp')
const scene = ref<HTMLElement>()
const letter = ref<HTMLDialogElement>()
const bottle = ref<HTMLButtonElement>()
const landed = ref(false)
let preload: IntersectionObserver | undefined
let stop: (() => void) | undefined
onMounted(() => {
  // The resting crest is horizontally offscreen. Warm its pixels together with
  // the beach before a fast swipe can bring it into view.
  preload = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    preload?.disconnect()
    scene.value?.querySelectorAll('img').forEach(img => { img.loading = 'eager' })
  }, { rootMargin: '600px 0px' })
  preload.observe(scene.value!)
  stop = mountTide(scene.value!, value => {
    landed.value = value
    if (!value && letter.value?.open) letter.value.close()
  })
})
onBeforeUnmount(() => {
  preload?.disconnect()
  stop?.()
})
function openLetter() {
  if (landed.value) letter.value?.showModal()
}
function restoreFocus() {
  if (landed.value) bottle.value?.focus({ preventScroll: true })
}
</script>

<template>
  <section ref="scene" class="tide-scene" aria-label="第二幕 · 潮汐来信">
    <div class="shallows" aria-hidden="true">
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none">
        <path fill="var(--shore-surface)" stroke="#fff7e8" stroke-width="3" vector-effect="non-scaling-stroke" d="M-5 74C130 98 185 92 269 59S441 23 523 43 681 74 785 41 916 9 1005 27V110H-5Z"/>
      </svg>
    </div>
    <div class="wet-sand" aria-hidden="true">
      <svg viewBox="0 0 240 30" class="tide-mark">
        <path fill="#a79573" fill-opacity=".24" d="M2 13c25 12 44 5 65 1s31-1 47 2c-22-1-32-1-51 4-26 6-44 5-61-7Zm120 5c23 0 38-12 61-12-22 4-35 14-61 12Z"/>
        <path fill="#fdf5db" fill-opacity=".7" d="M22 19c17 4 26 2 39-1-9 4-25 6-39 1Zm135-6c6-3 16-6 23-6-9 2-13 5-23 6Z"/>
      </svg>
    </div>
    <img class="gift shells" :src="asset('seashells')" alt="" loading="lazy" decoding="async">
    <img class="gift starfish" :src="asset('starfish')" alt="" loading="lazy" decoding="async">
    <button ref="bottle" class="gift bottle" type="button" :disabled="!landed" aria-label="打开漂流瓶里的信" aria-haspopup="dialog" @click="openLetter">
      <img :src="asset('message-bottle')" alt="" loading="lazy" decoding="async">
    </button>
    <div class="tide-wash" aria-hidden="true">
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none">
        <path fill="var(--shore-surface)" d="M2 17C17 8 33 21 75 11S160 4 220 14 336 24 421 11 570 20 644 14 853 3 1020 10V115H155C104 92 137 81 100 65S54 55 65 42 33 38 17 31Q-7 22 2 17Z"/>
        <path fill="none" stroke="#f4f4de" stroke-opacity=".72" stroke-width="1.6" vector-effect="non-scaling-stroke" d="M155 115C104 92 137 81 100 65S54 55 65 42 33 38 17 31Q-7 22 2 17C17 8 33 21 75 11S160 4 220 14 336 24 421 11 570 20 644 14 853 3 1020 10"/>
        <path fill="none" stroke="#e4f2e9" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-linecap="round" d="M18 21q17 4 36 0m23-3q31-9 60-5m-58 35q39 6 59 21m131-47q43 6 82 0"/>
      </svg>
    </div>
    <div class="shore-depth" aria-hidden="true"></div>
    <div class="breaker" aria-hidden="true">
      <div class="swell">
        <svg viewBox="0 0 660 108" preserveAspectRatio="none">
        <g fill="none" stroke-linecap="round">
          <path stroke="#fff7de" stroke-opacity=".64" stroke-width="2.4" d="M108 46c45 9 78-8 110-3m68 8c54 11 82-7 123-9m76-1c42-1 68 15 111 8"/>
          <path stroke="#d9eee3" stroke-width="2" d="M22 66c42-7 52 10 98 5s72-16 119-9m29 5c46 9 76 4 118-3"/>
          <path stroke="#69aaaf" stroke-opacity=".5" stroke-width="1.5" d="M66 79c50 6 66-8 105-8m233-17c40-7 68-4 93 0"/>
        </g>
        </svg>
      </div>
      <div class="crest-window">
        <img class="coast-wave" :src="asset('wave-foam')" alt="" loading="lazy" decoding="async">
      </div>
    </div>
    <svg class="impact-foam" viewBox="0 0 220 47" aria-hidden="true">
      <path fill="#dbeee4" fill-opacity=".85" d="M4 13C24 0 41 6 59 9s30 3 53-1c-20 13-40 11-63 7S19 11 4 18Z"/>
      <path fill="none" stroke="#fff9e7" stroke-width="2.4" stroke-linecap="round" d="M4 13c19-11 32-9 55-4s35 1 46-1m12-1 8-1"/>
    </svg>
    <img class="coast-rock" :src="asset('beach-rocks')" alt="" loading="lazy" decoding="async">
    <svg class="rock-runoff" viewBox="0 0 260 46" aria-hidden="true">
      <path fill="#d5e8d9" fill-opacity=".83" d="M241 5c-10 9-27 10-42 15-23 10-40 13-67 10-31-4-55-14-88-8-14 3-25 6-41 5 20-2 30-10 53-13 27-4 52 5 76 8 26 3 41-2 58-7 15-5 30 0 51-10Z"/>
      <path fill="none" stroke="#fffae7" stroke-width="2" stroke-linecap="round" d="M229 11c-11 7-23 5-37 10-24 10-38 12-63 8m-13-3c-31-8-48-12-81-5m-11 2-9 2"/>
    </svg>
    <svg class="backwash" viewBox="0 0 310 46" aria-hidden="true">
      <g fill="none" stroke-linecap="round">
        <path stroke="#fbf4da" stroke-width="2.5" d="M4 12c31 19 52 14 88 8 43-7 56-9 96-3s59 6 89-1"/>
        <path stroke="#8fbcb5" stroke-width="1.4" d="M20 24c31 17 64 7 95 2m28-7c39-6 72 11 111 8"/>
        <path stroke="#fff9e4" stroke-width="1.3" d="M64 33c13 0 21-3 30-5m173-6 16-4m8-2 4-1"/>
      </g>
    </svg>
    <svg class="spray-fan" viewBox="0 0 96 72" aria-hidden="true">
      <path fill="#e1f0e4" d="M40 70c-5-14-17-19-23-31 11 4 19 17 25 17 4-1-9-20-9-33 10 8 14 30 18 28s3-19 12-28c-2 14-7 23-4 25s10-9 19-11c-10 12-17 19-19 31z"/>
    </svg>
    <i v-for="(_, i) in drops" :key="i" class="droplet" aria-hidden="true"></i>
    <dialog ref="letter" class="tide-letter" aria-labelledby="letter-title" @close="restoreFocus" @click.self="letter?.close()">
      <article>
        <button type="button" class="letter-close" aria-label="合上信件" autofocus @click="letter?.close()">×</button>
        <span class="postmark" aria-hidden="true">CODEVILLE<br>海 岸 邮 戳</span>
        <h2 id="letter-title">To the explorer,</h2>
        <p>这里的每一座建筑、每一个软件，<br>都来自一次小小的好奇心。</p>
        <p>海面之下，还有更多故事。</p>
        <footer>— Codeville</footer>
      </article>
    </dialog>
  </section>
</template>

<style scoped>
.tide-scene {
  --contact: 18%; --floor: 62%; --overlap: clamp(134px, 14vw, 202px);
  height: clamp(220px, 23vw, 318px); margin-top: calc(-1 * var(--overlap)); position: relative; z-index: 2; isolation: isolate; overflow: clip;
  color: #564a39; background: linear-gradient(transparent 20%, #eaddc43b 75%, #eaddc460); pointer-events: none;
}
.shore-depth { position: absolute; inset: auto 0 0; height: 14%; background: linear-gradient(transparent, var(--coast-water)); }
.tide-scene img { display: block; height: auto; user-select: none; }
.shallows { position: absolute; inset: 34% 0 -2px; transform-origin: bottom; }
.shallows svg { display: block; width: 100%; height: 100%; }
.wet-sand { position: absolute; top: 58%; left: 6%; width: 87%; height: 30%; opacity: 0;
  background: radial-gradient(ellipse closest-side at 28% 48%,#bba88585,transparent), radial-gradient(ellipse closest-side at 66% 67%,#a9c1b47a,transparent); }
.tide-mark { position: absolute; left: calc(var(--contact) - 5%); top: 34%; width: clamp(110px, 18vw, 250px); }
.shells, .starfish { filter: drop-shadow(0 1px 1px #694e392e); }
.coast-rock { filter: drop-shadow(1px 3px 2px #594a3938); position: absolute; right: calc(100% - var(--contact) - 15px); bottom: calc(100% - var(--floor) - 15px); width: 20%; }
.breaker { position: absolute; left: 0; top: var(--floor); width: var(--wave-width, 40%); transform: translateX(110vw); }
.swell { position: absolute; width: 175%; aspect-ratio: 660 / 108; top: 0; left: 0; transform-origin: left 60%;
  background: linear-gradient(180deg, #63aaaf 19%, #89c1c0 44%, var(--shore-surface) 77%, transparent 99%);
  mask-image: url('./swell-mask.svg'), linear-gradient(90deg, black 36%, transparent 96%);
  mask-size: 100% 100%; mask-repeat: no-repeat; mask-composite: intersect; }
.swell svg { display: block; width: 100%; height: 100%; }
.crest-window { position: absolute; width: 100%; aspect-ratio: 1080 / 327; bottom: -9px; overflow: hidden;
  mask-image: linear-gradient(#000 0% 49%, #000d 64%, #0005 82%, transparent 99%); }
.coast-wave { width: 100%; transform-origin: 8% 90%; mask-image: linear-gradient(90deg,#000 0% 36%,#000b 59%,transparent 92%); }
.tide-wash { position: absolute; left: 0; top: calc(var(--floor) - 15px); bottom: -2px; width: 112%; transform: translateX(110vw); transform-origin: left 25%; }
.tide-wash svg { display: block; width: 100%; height: 100%; }
.impact-foam, .backwash, .rock-runoff { position: absolute; opacity: 0; height: auto; }
.impact-foam { left: calc(var(--contact) - 13px); top: calc(var(--floor) - 4px); width: clamp(135px,22vw,305px); transform-origin: 5% 28%; }
.rock-runoff { right: calc(100% - var(--contact) - 13px); top: calc(var(--floor) + 2px); width: clamp(97px,17vw,240px); transform-origin: 93% 26%; }
.backwash { left: calc(var(--contact) - 8px); top: calc(var(--floor) + 7px); width: clamp(105px,20vw,300px); transform-origin: left center; }
.spray-fan { --fan-width: clamp(48px,7vw,99px); position: absolute; left: calc(var(--contact) - var(--fan-width) * .5);
  width: var(--fan-width); bottom: calc(100% - var(--floor) + 9px); opacity: 0; transform-origin: 50% 100%; }
.droplet { position: absolute; top: calc(var(--floor) - 15px); left: var(--contact); width: 3px; height: 5px;
  background: #f8fff6; border: 1px solid #b3d6ce; border-radius: 70% 40% 65% 40%; opacity: 0; }
.droplet:nth-of-type(3n) { width: 2px; height: 3px; background: #b9e8df; }
.droplet:nth-of-type(3n)::after { content: ''; position: absolute; width: 2px; height: 2px;
  inset: 6px auto auto -3px; border-radius: 50%; background: #f4f5de; }
.gift { position: absolute; clip-path: inset(0 100% 0 0); }
.shells { width: 7%; top: calc(var(--floor) - 5px); left: 32%; transform: rotate(-8deg); }
.starfish { width: 3.5%; top: calc(var(--floor) + 18px); left: 47%; transform: rotate(16deg); }
.bottle { top: calc(var(--floor) - 12px); left: 0; border: 0; padding: 0; background: transparent; transform-origin: 30% 80%; min-height: 44px; }
.bottle img { width: 100%; filter: drop-shadow(0 2px 1px #65513948); }
.bottle:enabled { cursor: pointer; pointer-events: auto; }
.bottle::after { content: ''; opacity: 0; position: absolute; right: 12%; top: 12%; width: 6px; height: 6px; background: #fff2c6; border-radius: 50%; box-shadow: 0 0 0 3px #dfb4634d,0 0 9px #f3cf8e; }
.bottle:enabled::after { opacity: 1; }
.bottle:focus-visible { outline: 2px solid #416e72; outline-offset: 2px; border-radius: 12px; }
.tide-letter { pointer-events: auto; max-width: calc(100vw - 36px); width: 370px; max-height: 86svh; overflow: auto; padding: 0; border: 1px solid #c3b49a; background: #fbf5e6; color: #473e32; box-shadow: 0 20px 70px #342d223b; }
.tide-letter::backdrop { background: #213f4680; }
.tide-letter article { position: relative; padding: 54px 29px 32px; background: repeating-linear-gradient(transparent 0 30px,#a5966d17 30px 31px); }
.tide-letter h2,.tide-letter footer { font: italic 24px Georgia,serif; }
.tide-letter p { font: 17px/1.85 'Kaiti SC',KaiTi,var(--font-serif); }
.tide-letter footer { text-align: right; font-size: 19px; }
.postmark { position: absolute; right: 36px; top: 27px; font: 9px/1.5 Georgia,serif; letter-spacing: .12em; color: #897a5c; border: 1px dashed; border-radius: 50%; padding: 5px 9px; transform: rotate(8deg); }
.letter-close { position: absolute; top: 0; right: 0; z-index: 1; width: 44px; height: 44px; border: 0; background: transparent; font-size: 23px; color: #625746; cursor: pointer; }
@media (max-width:540px) {
  .tide-scene { height: 180px; --overlap: 93px; }
  .droplet:nth-of-type(n+7) { display: none; }
}
</style>
