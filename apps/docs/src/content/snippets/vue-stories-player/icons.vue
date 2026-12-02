<script setup lang="ts">
import { h, ref } from 'vue';
import { ArrowLeft, ArrowRight, Pause, Play, X } from 'lucide-vue-next';
import {
  StoriesOverlay,
  StoryHeader,
  type StoriesGroup,
  type StoriesIcons,
} from '@reelkit/vue-stories-player';

defineProps<{ groups: StoriesGroup[] }>();
const open = ref(false);

// Overrides render without props, so each one carries its own size
const icons: StoriesIcons = {
  prev: () => h(ArrowLeft, { size: 28 }),
  next: () => h(ArrowRight, { size: 28 }),
  play: () => h(Play, { size: 20 }),
  pause: () => h(Pause, { size: 20 }),
};

const BoldClose = () => h(X, { size: 24, strokeWidth: 3 });
</script>

<template>
  <StoriesOverlay v-model:is-open="open" :groups="groups" :icons="icons">
    <!-- A header in the slot picks up the overlay's icons; its own prop wins -->
    <template
      #header="{ author, story, isPaused, isMuted, isVideo, onTogglePause, onToggleSound, onClose }"
    >
      <StoryHeader
        :author="author"
        :created-at="story.createdAt"
        :is-paused="isPaused"
        :is-muted="isMuted"
        :is-video="isVideo"
        :icons="{ close: BoldClose }"
        :on-toggle-pause="onTogglePause"
        :on-toggle-sound="onToggleSound"
        :on-close="onClose"
      />
    </template>
  </StoriesOverlay>
</template>
