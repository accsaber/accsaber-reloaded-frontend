<script setup lang="ts">
import { isRasterFill } from '@/components/cosmetics/borders/fillRenderers'
import BorderDecals from '@/components/cosmetics/borders/BorderDecals.vue'
import BorderOverlay from '@/components/cosmetics/borders/BorderOverlay.vue'
import ContentEffects from '@/components/cosmetics/effects/ContentEffects.vue'
import LevelBadgeAvatar from '@/components/domain/LevelBadgeAvatar.vue'
import ModifierCompositions from '@/components/cosmetics/effects/ModifierCompositions.vue'
import ProfileBorderRenderer from '@/components/cosmetics/borders/ProfileBorderRenderer.vue'
import { UNDER_CONTENT_TYPES } from '@/components/cosmetics/effects/registry'
import type { BorderColorValue, BorderShapeValue } from '@/types/cosmetics/border'
import { DEFAULT_AVATAR_MASK, resolveAvatarImageBox } from '@/utils/avatarBox'
import type { EffectHostContext } from '@/utils/cosmetics/effects'
import { annotateEffectLayerStacks, type EffectLayer } from '@/utils/cosmetics/effectLayers'
import { fillTriple } from '@/utils/cosmetics/fillColors'
import { primaryFillHex } from '@/utils/cosmetics/overlayCanvas'
import { type TokenContext } from '@/utils/items'
import { shapeRing, shapeSilhouetteMask } from '@/utils/shapeSilhouette'
import { computed } from 'vue'

const props = defineProps<{
  shape: BorderShapeValue | null
  color: BorderColorValue | null
  avatarUrl?: string | null
  avatarFallbackUrl?: string | null
  effects?: EffectLayer[] | null
  context?: TokenContext
  hideStatCounters?: boolean
}>()

const decals = computed(() => props.shape?.decals ?? [])
const overlay = computed(() => (props.shape?.overlay?.enabled ? props.shape.overlay : null))

const avatarMaskPath = computed(() => props.shape?.avatarMask ?? DEFAULT_AVATAR_MASK)
const avatarImageBox = computed(() => resolveAvatarImageBox(props.shape))
const avatarClipId = `bc-avatar-clip-${Math.random().toString(36).slice(2, 9)}`

const pixel = computed(() => isRasterFill(props.color?.states?.[0]?.fill))

const fxLayers = computed(() => annotateEffectLayerStacks(props.effects))
const isUnder = (layer: EffectLayer) =>
  !!layer.spec.compositions?.length && layer.spec.compositions.every((c) => UNDER_CONTENT_TYPES.has(c.type))
const underLayers = computed(() => fxLayers.value.filter(isUnder))
const overLayers = computed(() => fxLayers.value.filter((l) => !isUnder(l)))

const frameColor = computed<BorderColorValue | null>(() => {
  const state = props.color?.states?.[0]
  const worn = overlay.value?.type === 'scarf' && state && overlay.value.wears === state.fill.type ? fillTriple(state.fill) : null
  return props.color && state && worn ? { ...props.color, states: [{ ...state, fill: { type: 'solid', hex: worn[1] } }] } : props.color
})

const fxMask = computed(() => (fxLayers.value.length ? shapeSilhouetteMask(props.shape) : null))
const fxHost = computed<EffectHostContext>(() => ({
  ring: fxLayers.value.length ? shapeRing(props.shape) : null,
  fillType: props.color?.states?.[0]?.fill?.type,
  color: primaryFillHex(props.color?.states?.[0]?.fill) ?? undefined,
  avatarMask: avatarMaskPath.value,
  overlayType: overlay.value?.type,
}))
</script>

<template>
  <div class="border-composition">
    <ContentEffects :layers="effects" seed="border">
      <ProfileBorderRenderer :shape="shape" :color="frameColor" />
      <ModifierCompositions
        v-for="layer in underLayers"
        :key="layer.key"
        :spec="layer.spec"
        :context="context"
        :stack-index="layer.stackIndex"
        :content-mask="fxMask"
        :host="fxHost"
        :hide-stat-counters="hideStatCounters"
      />
      <slot :mask-path="avatarMaskPath" :clip-id="avatarClipId">
        <LevelBadgeAvatar
          :avatar-url="avatarUrl"
          :fallback-url="avatarFallbackUrl"
          :clip-id="avatarClipId"
          :mask-path="avatarMaskPath"
          :image-box="avatarImageBox"
        />
      </slot>
    </ContentEffects>
    <BorderDecals v-if="decals.length" class="border-composition__decals" :decals="decals" :pixel="pixel" />
    <BorderOverlay
      v-if="overlay"
      class="border-composition__overlay"
      :overlay="overlay"
      :avatar-url="avatarUrl ?? undefined"
      :avatar-mask="avatarMaskPath"
      :color="color"
    />
    <ModifierCompositions
      v-for="layer in overLayers"
      :key="layer.key"
      class="border-composition__fx"
      :spec="layer.spec"
      :context="context"
      :stack-index="layer.stackIndex"
      :content-mask="fxMask"
      :host="fxHost"
      :hide-stat-counters="hideStatCounters"
    />
  </div>
</template>

<style scoped>
.border-composition {
  position: relative;
  width: 140px;
  height: 140px;
  color: var(--text-secondary);
}

.border-composition__decals,
.border-composition__overlay {
  z-index: 3;
}

.border-composition__fx {
  z-index: 4;
}
</style>
