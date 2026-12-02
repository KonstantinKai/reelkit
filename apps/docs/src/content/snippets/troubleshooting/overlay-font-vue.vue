<template>
  <!-- The element that carries your font and theme variables. -->
  <div id="app-theme">
    <LightboxOverlay v-model:is-open="open" :items="images" teleport-to="#app-theme" />
  </div>
</template>
