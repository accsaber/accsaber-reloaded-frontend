<script setup lang="ts">
import type {
  BorderOverlayHost,
  BorderOverlaySpec,
  BorderOverlayType,
} from '@/types/cosmetics/border'
import { isRasterFill } from '@/components/cosmetics/borders/fillRenderers'
import { OVERLAY_MARGIN, PIXEL_STACK_CELLS } from '@/utils/cosmetics/overlayCanvas'
import { computed, defineAsyncComponent, type Component } from 'vue'

const BorderArcadeOverlay = defineAsyncComponent(() => import('@/components/cosmetics/borders/BorderArcadeOverlay.vue'))
const BorderBlackHoleOverlay = defineAsyncComponent(() => import('@/components/cosmetics/borders/BorderBlackHoleOverlay.vue'))
const BorderBlueprintOverlay = defineAsyncComponent(() => import('@/components/cosmetics/borders/BorderBlueprintOverlay.vue'))
const BorderCoffinOverlay = defineAsyncComponent(() => import('@/components/cosmetics/borders/BorderCoffinOverlay.vue'))
const BorderDripOverlay = defineAsyncComponent(() => import('@/components/cosmetics/borders/BorderDripOverlay.vue'))
const BorderDryBonesOverlay = defineAsyncComponent(() => import('@/components/cosmetics/borders/BorderDryBonesOverlay.vue'))
const BorderFrostOverlay = defineAsyncComponent(() => import('@/components/cosmetics/borders/BorderFrostOverlay.vue'))
const BorderGingerbreadOverlay = defineAsyncComponent(() => import('@/components/cosmetics/borders/BorderGingerbreadOverlay.vue'))
const BorderPondOverlay = defineAsyncComponent(() => import('@/components/cosmetics/borders/BorderPondOverlay.vue'))
const BorderRainOverlay = defineAsyncComponent(() => import('@/components/cosmetics/borders/BorderRainOverlay.vue'))
const BorderScarfOverlay = defineAsyncComponent(() => import('@/components/cosmetics/borders/BorderScarfOverlay.vue'))
const BorderSnowGlobeOverlay = defineAsyncComponent(() => import('@/components/cosmetics/borders/BorderSnowGlobeOverlay.vue'))
const BorderThermalOverlay = defineAsyncComponent(() => import('@/components/cosmetics/borders/BorderThermalOverlay.vue'))
const BorderUmbraOverlay = defineAsyncComponent(() => import('@/components/cosmetics/borders/BorderUmbraOverlay.vue'))

const OVERLAY_RENDERERS: Record<BorderOverlayType, Component> = {
  rain: BorderRainOverlay,
  blackhole: BorderBlackHoleOverlay,
  arcade: BorderArcadeOverlay,
  thermal: BorderThermalOverlay,
  blueprint: BorderBlueprintOverlay,
  coffin: BorderCoffinOverlay,
  drip: BorderDripOverlay,
  drybones: BorderDryBonesOverlay,
  umbra: BorderUmbraOverlay,
  snowglobe: BorderSnowGlobeOverlay,
  gingerbread: BorderGingerbreadOverlay,
  frost: BorderFrostOverlay,
  scarf: BorderScarfOverlay,
  pond: BorderPondOverlay,
}

const PIXEL_CELLS = (PIXEL_STACK_CELLS * (100 + OVERLAY_MARGIN * 2)) / 100

const props = defineProps<BorderOverlayHost & { overlay: BorderOverlaySpec }>()

const pixel = computed(() => isRasterFill(props.color?.states?.[0]?.fill))
</script>

<template>
  <component
    :is="OVERLAY_RENDERERS[overlay.type]"
    v-if="OVERLAY_RENDERERS[overlay.type]"
    :key="pixel ? 'pixel' : 'smooth'"
    class="border-overlay"
    :data-fx-pixel="pixel ? PIXEL_CELLS : undefined"
    :overlay="overlay"
    :avatar-url="avatarUrl"
    :avatar-mask="avatarMask"
    :color="color"
  />
</template>

<style scoped>
.border-overlay {
  position: absolute;
  inset: -20%;
  width: 140%;
  height: 140%;
  max-width: none;
  max-height: none;
  pointer-events: none;
}

.border-overlay[data-fx-pixel],
.border-overlay[data-fx-pixel] :deep(canvas) {
  image-rendering: pixelated;
}
</style>
