<script setup lang="ts">
import { OverlayIcon, kIconX } from '@reelkit/vue';

defineEmits<{ close: [] }>();
</script>

<template>
  <button aria-label="Close" @click="$emit('close')">
    <OverlayIcon :glyph="kIconX" :size="24" />
  </button>
</template>
