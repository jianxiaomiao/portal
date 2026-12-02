<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ ready: boolean }>()
const dialog = ref<HTMLDialogElement>()
const explored = ref(false)

function openGate() {
  explored.value = false
  dialog.value?.showModal()
}
function returnToTown() {
  dialog.value?.close()
  document.querySelector<HTMLElement>('#world .ed-brand')?.focus({ preventScroll: true })
  window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
}
</script>

<template>
  <button type="button" class="gate-knock" :disabled="!ready" aria-haspopup="dialog" @click="openGate">
    <span>叩响石门 <i aria-hidden="true">◇</i></span>
  </button>
  <dialog ref="dialog" class="gate-dialog" aria-labelledby="gate-title">
    <h2 id="gate-title">深渊之门</h2>
    <button type="button" class="gate-close" aria-label="关闭石门" @click="dialog?.close()">×</button>
    <p role="status">{{ explored ? '门后的海图仍是空白。尚未发现下一段旅程。' : '旅程已抵达海图的尽头。' }}</p>
    <div class="gate-choices">
      <button type="button" @click="returnToTown">返回云端小镇</button>
      <button type="button" @click="explored = true">继续探索未知</button>
    </div>
  </dialog>
</template>

<style scoped>
.gate-knock {
  position: absolute; inset: 0; width: 100%; padding: 0;
  background: transparent; color: #d3c4a8; border: 0; border-radius: 48% 48% 18% 18%;
  pointer-events: auto; cursor: pointer;
}
.gate-knock span {
  position: absolute; top: 100%; left: 50%; transform: translateX(-50%);
  font-size: 13px; letter-spacing: .16em; white-space: nowrap;
}
.gate-knock i { font-style: normal; color: #baa17e; }
.gate-knock:disabled { visibility: hidden; pointer-events: none; }
.gate-knock:focus-visible { outline: 1px solid #d5bd8c; outline-offset: 6px; }
.gate-dialog {
  width: min(390px, calc(100vw - 40px)); padding: 32px 28px 25px; pointer-events: auto;
  border: 1px solid #555363; border-radius: 15px; color: #ece6dc; background: #171a29;
  box-shadow: 0 24px 80px #04060d77;
}
.gate-dialog::backdrop { background: #080b16bc; }
.gate-dialog h2 { margin: 0; font: 500 26px/1.3 'Songti SC', serif; letter-spacing: .13em; }
.gate-dialog p { margin: 12px 0 24px; color: #c9c4c5; font-size: 14px; line-height: 1.65; }
.gate-close, .gate-choices button { cursor: pointer; color: inherit; }
.gate-close {
  position: absolute; top: 10px; right: 12px; width: 36px; height: 36px;
  background: transparent; border: 0; font-size: 21px;
}
.gate-choices { display: flex; flex-wrap: wrap; gap: 8px; }
.gate-choices button {
  border: 1px solid #5b5562; border-radius: 999px; padding: 8px 14px;
  background: #242637; font-size: 13px;
}
.gate-dialog button:focus-visible { outline: 2px solid #ceba91; outline-offset: 2px; }
</style>
