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
    <div class="wet-sand" aria-hidden="true"></div>
    <img class="gift shells" :src="asset('seashells')" alt="" loading="lazy" decoding="async">
    <img class="gift starfish" :src="asset('starfish')" alt="" loading="lazy" decoding="async">
    <button ref="bottle" class="gift bottle" type="button" :disabled="!landed" aria-label="打开漂流瓶里的信" aria-haspopup="dialog" @click="openLetter">
      <img :src="asset('message-bottle')" alt="" loading="lazy" decoding="async">
    </button>
    <div class="tide-wash" aria-hidden="true">
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none">
        <path fill="var(--shore-surface)" d="M2 17C17 8 33 21 75 11S160 4 220 14 336 24 421 11 570 20 644 14 853 3 1020 10V115H155C104 92 137 81 100 65S54 55 65 42 33 38 17 31Q-7 22 2 17Z"/>
        <path fill="none" stroke="#fff9e8" stroke-width="2.4" vector-effect="non-scaling-stroke" d="M155 115C104 92 137 81 100 65S54 55 65 42 33 38 17 31Q-7 22 2 17C17 8 33 21 75 11S160 4 220 14 336 24 421 11 570 20 644 14 853 3 1020 10"/>
        <path fill="none" stroke="#e4f2e9" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-linecap="round" d="M18 21q17 4 36 0m23-3q31-9 60-5m-58 35q39 6 59 21m131-47q43 6 82 0"/>
      </svg>
    </div>
    <div class="shore-depth" aria-hidden="true"></div>
    <img class="coast-wave" :src="asset('wave-foam')" alt="" loading="lazy" decoding="async">
    <div class="impact-foam" aria-hidden="true"></div>
    <img class="coast-rock" :src="asset('beach-rocks')" alt="" loading="lazy" decoding="async">
    <svg class="spray-fan" viewBox="0 0 96 72" aria-hidden="true">
      <path fill="#d1eee3" stroke="#fffaf0" stroke-width="1.4" d="M48 70C37 51 15 46 6 33c16 5 29 15 36 22C34 36 24 26 25 12c10 10 19 22 24 37-2-16 0-33 7-45 1 16-1 30-1 44 8-12 17-20 29-22-14 11-23 26-28 44z"/>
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
.coast-rock { position: absolute; right: calc(100% - var(--contact) - 15px); bottom: calc(100% - var(--floor) - 15px); width: 20%; }
.coast-wave { position: absolute; bottom: calc(100% - var(--floor) - 8px); left: 0; width: 40%; transform: translateX(110vw); transform-origin: 0 95%; }
.tide-wash { position: absolute; left: 0; top: calc(var(--floor) - 15px); bottom: -2px; width: 112%; transform: translateX(110vw); transform-origin: left 25%; }
.tide-wash svg { display: block; width: 100%; height: 100%; }
.impact-foam { position: absolute; left: calc(var(--contact) - 10px); top: calc(var(--floor) - 6px); width: clamp(68px,12vw,170px); height: 18px;
  opacity: 0; border-radius: 52% 31% 70% 38%; transform-origin: left; background: radial-gradient(ellipse at 34% 68%,#e3f4e9 23%,#fffef2 46%,#e1f2e4aa 59%,transparent 70%); }
.spray-fan { --fan-width: clamp(48px,7vw,99px); position: absolute; left: calc(var(--contact) - var(--fan-width) * .5);
  width: var(--fan-width); bottom: calc(100% - var(--floor) + 9px); opacity: 0; transform-origin: 50% 100%; }
.droplet { position: absolute; top: calc(var(--floor) - 15px); left: var(--contact); width: 6px; height: 11px;
  background: #f8fff6; border: 1px solid #b3d6ce; border-radius: 70% 40% 65% 40%; opacity: 0; }
.droplet:nth-of-type(3n) { width: 4px; height: 7px; background: #b9e8df; }
.gift { position: absolute; clip-path: inset(0 100% 0 0); }
.shells { width: 7%; top: calc(var(--floor) - 5px); left: 32%; transform: rotate(-8deg); }
.starfish { width: 3.5%; top: calc(var(--floor) + 18px); left: 47%; transform: rotate(16deg); }
.bottle { top: calc(var(--floor) - 12px); left: 0; border: 0; padding: 0; background: transparent; transform-origin: 30% 80%; min-height: 44px; }
.bottle img { width: 100%; filter: drop-shadow(0 2px 1px #65513932); }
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
