<script setup lang="ts">
import { h, ref } from 'vue';
import { ArrowLeft, ArrowRight, X } from 'lucide-vue-next';
import {
  CloseButton,
  Counter,
  LightboxOverlay,
  type LightboxIcons,
  type LightboxItem,
} from '@reelkit/vue-lightbox';

defineProps<{ items: LightboxItem[] }>();
const open = ref(false);

// Overrides render without props, so each one carries its own size
const icons: LightboxIcons = {
  close: () => h(X, { size: 24 }),
  prev: () => h(ArrowLeft, { size: 32 }),
  next: () => h(ArrowRight, { size: 32 }),
};

const BoldClose = () => h(X, { size: 24, strokeWidth: 3 });
</script>

<template>
  <LightboxOverlay v-model:is-open="open" :items="items" :icons="icons">
    <!-- Buttons in a slot pick up the overlay's icons; their own prop wins -->
    <template #controls="{ activeIndex, count, onClose }">
      <Counter :current-index="activeIndex" :count="count" />
      <CloseButton :on-press="onClose" :icon="BoldClose" />
    </template>
  </LightboxOverlay>
</template>
