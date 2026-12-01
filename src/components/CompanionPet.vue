<script setup lang="ts">
import { ref } from 'vue'

const visible = ref(true)
const quoteIdx = ref(0)

const quotes = [
  '嗨！我是 ReadFree 客串来的桌面小宠物，点我换台词～',
  '上方 5 个软件窗口都是真实配色 + 纯前端 Mock，直接就能点着玩！',
  '试试 WebTsglxt 书屋的「雷暴」天气和 ReadFree 的「液态玻璃」！',
  '点击 3D 小镇画框，还能看到云海、水系和周边街区哦 ☁️',
]

function poke() {
  quoteIdx.value = (quoteIdx.value + 1) % quotes.length
}
</script>

<template>
  <div class="pet-anchor">
    <div v-if="visible" class="pet-card pb-card pb-animate-in" @click="poke">
      <svg width="36" height="36" viewBox="0 0 48 48" class="pb-float pet-svg">
        <rect
          x="6"
          y="10"
          width="36"
          height="30"
          rx="14"
          fill="#ff5c35"
          fill-opacity="0.22"
          stroke="#18181b"
          stroke-width="2.5"
        />
        <circle cx="18" cy="24" r="3" fill="#18181b" />
        <circle cx="30" cy="24" r="3" fill="#18181b" />
        <path
          d="M20 31 Q24 35 28 31"
          fill="none"
          stroke="#18181b"
          stroke-width="2.2"
          stroke-linecap="round"
        />
        <circle cx="24" cy="5.5" r="3.2" fill="#5b5bf7" stroke="#18181b" stroke-width="1.5" />
      </svg>

      <div class="pet-text">
        <strong>伴游小宠物</strong>
        <span>{{ quotes[quoteIdx] }}</span>
      </div>

      <button
        type="button"
        class="pet-hide"
        title="收起小宠物"
        @click.stop="visible = false"
      >
        ✕
      </button>
    </div>

    <button
      v-else
      type="button"
      class="pb-btn pb-btn-warm pet-summon"
      @click="visible = true"
    >
      🐾 召唤小宠物
    </button>
  </div>
</template>

<style scoped>
.pet-anchor {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 60;
}

.pet-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  max-width: 290px;
  cursor: pointer;
  background: #ffffff;
}

.pet-svg {
  flex-shrink: 0;
}

.pet-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12px;
  line-height: 1.4;
}

.pet-text span {
  color: var(--pb-muted);
}

.pet-hide {
  align-self: flex-start;
  border: 0;
  background: transparent;
  color: #71717a;
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
  padding: 0 2px;
}

.pet-summon {
  font-size: 12px;
  padding: 8px 14px;
}
</style>
