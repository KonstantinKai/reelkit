<script setup lang="ts">
import { ref } from 'vue';
import {
  StoriesOverlay,
  StoriesRingList,
  type StoriesGroup,
} from '@reelkit/vue-stories-player';
import '@reelkit/vue-stories-player/styles.css';

defineProps<{ groups: StoriesGroup[] }>();

const isOpen = ref(false);
const groupIndex = ref(0);

const openGroup = (index: number) => {
  groupIndex.value = index;
  isOpen.value = true;
};
</script>

<template>
  <!-- The element that carries your font and theme variables. -->
  <div id="app-theme">
    <StoriesRingList :groups="groups" @select="openGroup" />
    <StoriesOverlay
      v-model:is-open="isOpen"
      :groups="groups"
      :initial-group-index="groupIndex"
      teleport-to="#app-theme"
    />
  </div>
</template>
