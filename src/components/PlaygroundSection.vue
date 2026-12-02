<script setup lang="ts">
import ChartContours from './ChartContours.vue'
import ExperimentDeck from './playground/ExperimentDeck.vue'
</script>
<template>
  <section id="lab" class="station abyss-lab">
    <ChartContours />
    <div class="section-page">
      <header class="section-heading">
        <p class="datum">STATION 06 · −4000m · SPECIMEN ROOM</p>
        <h2>奇思妙想实验室</h2>
      </header>
      <ExperimentDeck />
    </div>
  </section>
</template>
