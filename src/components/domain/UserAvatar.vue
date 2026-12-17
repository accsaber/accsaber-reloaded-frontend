<script setup lang="ts">
import { onImageError, pickAvatarFallback, pickAvatarUrl, type AvatarSource } from '@/utils/media'
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  user?: AvatarSource | null
  size?: number
}>(), { size: 32 })

const url = computed(() => pickAvatarUrl(props.user))
const style = computed(() => ({
  '--avatar-size': `${props.size}px`,
  '--avatar-radius': `var(${props.size <= 16 ? '--radius-btn' : props.size <= 24 ? '--radius-card' : '--radius-avatar'})`,
}))
</script>

<template>
  <img v-if="url" class="user-avatar" :style="style" :src="url" alt="" loading="lazy" decoding="async"
    @error="onImageError(pickAvatarFallback(user))($event)" />
  <span v-else class="user-avatar" :style="style" aria-hidden="true">
    <slot />
  </span>
</template>

<style scoped>
.user-avatar {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: var(--avatar-size);
  height: var(--avatar-size);
  object-fit: cover;
  color: var(--text-secondary);
  background: var(--bg-overlay);
  border-radius: var(--avatar-radius);
}
</style>
