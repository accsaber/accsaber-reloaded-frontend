<script setup lang="ts">
import ThumbnailBackdrop from '@/components/cosmetics/thumbnails/ThumbnailBackdrop.vue'
import LevelBadge from '@/components/domain/LevelBadge.vue'
import UserChip from '@/components/domain/UserChip.vue'
import { useEquippedRenderProps } from '@/composables/useEquippedRenderProps'
import type { EquippedItemsResponse } from '@/types/api/items'
import type { LevelResponse, UserResponse } from '@/types/api/users'
import { pickAvatarFallback, pickAvatarUrl } from '@/utils/media'

const props = defineProps<{
  user: UserResponse | null
  level: LevelResponse | null
  equipped: EquippedItemsResponse
}>()

const {
  titleValue, borderShapeValue, borderColorValue, titleEffects, borderEffects, thumbnailValue, thumbnailEffects,
} = useEquippedRenderProps(() => props.equipped)
</script>

<template>
  <div class="player">
    <template v-if="user">
      <ThumbnailBackdrop class="player__thumb" :value="thumbnailValue" :effects="thumbnailEffects" />
      <div class="player__card">
        <LevelBadge class="player__badge" :level="level?.level ?? 0" :current-xp="level?.xpForCurrentLevel ?? 0"
          :required-xp="level?.xpForNextLevel ?? 1" :avatar-url="pickAvatarUrl(user)"
          :avatar-fallback-url="pickAvatarFallback(user)" :fallback-title="level?.title" hide-progress shared-source
          :equipped-title="titleValue" :equipped-border-shape="borderShapeValue" :equipped-border-color="borderColorValue"
          :title-effects="titleEffects" :border-effects="borderEffects" />
        <UserChip class="player__name" :user="user" size="lg" name-tag="h2" link hide-avatar />
      </div>
    </template>
  </div>
</template>

<style scoped>
.player {
  --badge: 96px;
  margin-block: var(--space-md);
}

.player__card {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: var(--badge) auto;
  grid-template-rows: repeat(2, calc(var(--badge) / 2));
  column-gap: var(--space-lg);
  text-align: left;
}

.player__thumb {
  inset: calc(-1 * var(--space-xl)) calc(-1 * var(--space-3xl)) 0 auto;
  width: 60%;
  border-radius: 0;
  mask-image:
    linear-gradient(to right, transparent, rgb(0 0 0 / 0.4) 40%, rgb(0 0 0 / 0.4) 75%, transparent),
    linear-gradient(to bottom, black 50%, transparent);
  mask-composite: intersect;
}

.player__badge {
  display: contents;
}

.player__badge :deep(.level-badge__stack) {
  grid-area: 1 / 1 / span 2;
  width: var(--badge);
  height: var(--badge);
  isolation: isolate;
}

.player__badge :deep(.level-badge__below) {
  grid-area: 2 / 2;
  align-items: flex-start;
  align-self: start;
  width: auto;
}

.player__name {
  z-index: 1;
  grid-area: 1 / 2;
  align-self: end;
}

.player__name::after {
  content: '';
  position: absolute;
  inset: 0;
}

.player__name :deep(.clan-tag) {
  position: relative;
  z-index: 1;
}

@media (max-width: 767px) {
  .player__thumb {
    inset: auto calc(-1 * var(--space-md)) 0;
    width: auto;
    height: calc(var(--badge) * 2);
    mask-image: linear-gradient(to bottom, transparent, rgb(0 0 0 / 0.4) 30%, rgb(0 0 0 / 0.4) 70%, transparent);
  }
}
</style>
