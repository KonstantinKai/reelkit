<script setup lang="ts">
import { h, ref } from 'vue';
import { ThumbsUp, Volume, VolumeOff, X } from 'lucide-vue-next';
import {
  CloseButton,
  ReelPlayerOverlay,
  SoundButton,
  type ContentItem,
  type ReelPlayerIcons,
} from '@reelkit/vue-reel-player';

defineProps<{ content: ContentItem[] }>();
const open = ref(false);

// Overrides render without props, so each one carries its own size
const icons: ReelPlayerIcons = {
  close: () => h(X, { size: 24 }),
  soundOn: () => h(Volume, { size: 22 }),
  soundOff: () => h(VolumeOff, { size: 22 }),
  like: () => h(ThumbsUp, { size: 16 }),
};

const BoldClose = () => h(X, { size: 24, strokeWidth: 3 });
</script>

<template>
  <ReelPlayerOverlay v-model:is-open="open" :content="content" :icons="icons">
    <!-- Buttons in a slot pick up the overlay's icons; their own prop wins -->
    <template #controls="{ onClose }">
      <CloseButton :on-click="onClose" :icon="BoldClose" />
      <SoundButton />
    </template>
  </ReelPlayerOverlay>
</template>
