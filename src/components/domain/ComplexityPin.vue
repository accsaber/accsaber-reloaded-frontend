<script setup lang="ts">
import IconButton from '@/components/common/IconButton.vue'
import { PIN_HINT } from '@/utils/complexity'
import { computed } from 'vue'

const props = defineProps<{
  pinned?: boolean
  editable?: boolean
  busy?: boolean
}>()

const emit = defineEmits<{
  toggle: []
}>()

const size = computed(() => (props.editable ? 16 : 12))

const attrs = computed(() => {
  if (!props.editable) return { role: 'img', 'aria-label': PIN_HINT, title: PIN_HINT }
  const label = props.pinned ? 'Unpin Complexity' : 'Pin Complexity'
  return { label, title: label, 'aria-pressed': props.pinned, disabled: props.busy, onClick: toggle }
})

function toggle(event: MouseEvent) {
  event.stopPropagation()
  emit('toggle')
}
</script>

<template>
  <component
    :is="editable ? IconButton : 'span'"
    v-if="editable || pinned"
    class="complexity-pin"
    :class="{ 'complexity-pin--button': editable, 'complexity-pin--on': pinned, 'complexity-pin--busy': busy }"
    v-bind="attrs"
  >
    <svg :width="size" :height="size" viewBox="0 0 24 24" :fill="editable && pinned ? 'currentColor' : 'none'"
      stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 17v5" />
      <path
        d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
    </svg>
  </component>
</template>

<style scoped>
.complexity-pin {
  display: inline-flex;
  flex: none;
  color: var(--text-secondary);
  cursor: help;
}

.complexity-pin.complexity-pin--button {
  color: var(--text-tertiary);
  cursor: pointer;
}

.complexity-pin.complexity-pin--busy {
  opacity: 0.5;
}

.complexity-pin.complexity-pin--button.complexity-pin--on {
  color: var(--page-accent, var(--accent));
}
</style>
