<script setup lang="ts">
import { href } from '../../catalog'

defineProps<{ name: string; desktopOnly?: boolean }>()
const empty = 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs='
</script>

<template>
  <picture>
    <source media="(max-width: 700px)" :srcset="desktopOnly ? empty : href('sky-voyage/' + name + '-sm.webp')">
    <img :src="href('sky-voyage/' + name + '.webp')" alt="" draggable="false" decoding="async">
  </picture>
</template>

<style scoped>
picture, img { display: block; width: 100%; }
img { height: auto; }
</style>
