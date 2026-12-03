<script setup lang="ts">
import HintTooltip from '@/components/common/HintTooltip.vue'
import { prefersReducedMotion } from '@/composables/useReducedMotion'
import { tokenMs } from '@/utils/themeTokens'
import { computed, onUnmounted, ref, shallowRef, watch } from 'vue'

const props = defineProps<{
  legend: string
  options: { value: string; disabled?: boolean; hint?: string }[]
  hideDisabled?: boolean
}>()

const picked = defineModel<string[]>({ required: true })

const visible = computed(() => (props.hideDisabled ? props.options.filter((option) => !option.disabled) : props.options))
const shown = shallowRef(visible.value)
const leaving = ref(new Set<string>())
let timer = 0

watch(visible, (next) => {
  window.clearTimeout(timer)
  const kept = new Map(next.map((option) => [option.value, option]))
  const gone = shown.value.filter((option) => !kept.has(option.value)).map((option) => option.value)
  if (gone.length === 0 || prefersReducedMotion()) {
    leaving.value = new Set()
    shown.value = next
    return
  }
  leaving.value = new Set(gone)
  shown.value = shown.value.map((option) => kept.get(option.value) ?? option)
  timer = window.setTimeout(() => {
    leaving.value = new Set()
    shown.value = next
  }, tokenMs('--dur-exit'))
})

onUnmounted(() => window.clearTimeout(timer))
</script>

<template>
  <fieldset class="code-checks">
    <legend class="field-label">{{ legend }}</legend>
    <TransitionGroup tag="div" name="code-checks" class="code-checks__list">
      <label
        v-for="option in shown"
        :key="option.value"
        class="code-checks__option"
        :class="{
          'code-checks__option--off': option.disabled,
          'code-checks__option--leaving': leaving.has(option.value),
        }"
      >
        <input v-model="picked" type="checkbox" :value="option.value" :disabled="option.disabled" />
        <code>{{ option.value }}</code>
        <HintTooltip v-if="option.hint" :text="option.hint" />
      </label>
    </TransitionGroup>
  </fieldset>
</template>

<style scoped>
.code-checks {
  margin: 0;
  padding: 0;
  border: none;
}

.code-checks legend {
  padding: 0 0 var(--space-xs);
}

.code-checks__list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-xs) var(--space-md);
}

.code-checks__option {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  min-height: 28px;
  font-size: var(--text-caption);
  color: var(--text-primary);
  cursor: pointer;
  transition:
    color var(--dur-enter) var(--ease-out),
    opacity var(--dur-exit) var(--ease-in);
}

.code-checks__option input {
  accent-color: var(--page-accent, var(--accent));
}

.code-checks__option code {
  font-family: var(--font-code);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.code-checks__option--off {
  color: var(--text-tertiary);
  cursor: not-allowed;
}

.code-checks__option--leaving {
  opacity: 0;
  pointer-events: none;
}

.code-checks-move {
  transition: transform var(--dur-enter) var(--ease-in-out);
}

.code-checks-enter-active {
  transition: opacity var(--dur-enter) var(--ease-out);
}

.code-checks-leave-active {
  transition: none;
}

.code-checks-enter-from {
  opacity: 0;
}

@media (max-width: 560px) {
  .code-checks__list {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
