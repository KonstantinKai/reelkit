<script setup lang="ts">
import { ref } from 'vue';
import { LightboxOverlay, type LightboxItem } from '@reelkit/vue-lightbox';
import '@reelkit/vue-lightbox/styles.css';

defineProps<{ images: LightboxItem[] }>();

const open = ref(false);
</script>

<template>
  <!-- The element that carries your font and theme variables. -->
  <div id="app-theme">
    <button @click="open = true">Open gallery</button>
    <LightboxOverlay v-model:is-open="open" :items="images" teleport-to="#app-theme" />
  </div>
</template>
