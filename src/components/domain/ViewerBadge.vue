<script setup lang="ts">
import BorderComposition from '@/components/domain/BorderComposition.vue'
import { useEquippedRenderProps } from '@/composables/useEquippedRenderProps'
import { useMiniProfile } from '@/composables/useMiniProfile'
import type { PlayerRef } from '@/types/api/common'
import { pickAvatarFallback, pickAvatarUrl } from '@/utils/media'

const props = defineProps<{ player: PlayerRef }>()

const { profile } = useMiniProfile(() => props.player.id)
const { borderShapeValue, borderColorValue, borderEffects } = useEquippedRenderProps(() => profile.value?.equipped)
</script>

<template>
  <BorderComposition
    class="viewer-badge"
    :shape="borderShapeValue"
    :color="borderColorValue"
    :avatar-url="pickAvatarUrl(player)"
    :avatar-fallback-url="pickAvatarFallback(player)"
    :effects="borderEffects"
    hide-stat-counters
  />
</template>

<style scoped>
.viewer-badge {
  width: var(--mark-size);
  height: var(--mark-size);
}
</style>
