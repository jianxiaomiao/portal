<script setup lang="ts">
import { ref } from 'vue'
const letter = ref<HTMLDialogElement>()
const bottle = ref<HTMLButtonElement>()
</script>
<template>
  <div class="waterline">
    <span class="datum">MSL / 0.0 m</span>
    <button ref="bottle" class="bottle" aria-haspopup="dialog" @click="letter?.showModal()">
      打开漂流瓶里的信 <span aria-hidden="true">↗</span>
    </button>
    <dialog ref="letter" class="tide-letter" aria-labelledby="letter-title" @close="bottle?.focus({ preventScroll: true })" @click.self="letter?.close()">
      <article>
        <button type="button" class="letter-close" aria-label="合上信件" autofocus @click="letter?.close()">×</button>
        <span class="datum">CODEVILLE / COASTAL POST</span>
        <h2 id="letter-title">To the explorer,</h2>
        <p>这里的每一座建筑、每一个软件，<br>都来自一次小小的好奇心。</p>
        <p>海面之下，还有更多故事。</p>
        <footer>— Codeville</footer>
      </article>
    </dialog>
  </div>
</template>
