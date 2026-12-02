<script setup lang="ts">
import { ref } from 'vue';
import { ReelPlayerOverlay, type ContentItem } from '@reelkit/vue-reel-player';
import '@reelkit/vue-reel-player/styles.css';

defineProps<{ content: ContentItem[] }>();

const open = ref(false);
</script>

<template>
  <!-- The element that carries your font and theme variables. -->
  <div id="app-theme">
    <button @click="open = true">Watch</button>
    <ReelPlayerOverlay v-model:is-open="open" :content="content" teleport-to="#app-theme" />
  </div>
</template>
