<script setup lang="ts">
import BaseButton from '@/components/common/BaseButton.vue'
import BaseModal from '@/components/common/BaseModal.vue'
import CopyField from '@/components/common/CopyField.vue'
import { onUnmounted, ref, watch } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'

const props = defineProps<{ secret: string | null }>()

const emit = defineEmits<{ done: [] }>()

const copied = ref(false)

function warn(event: BeforeUnloadEvent) {
  event.preventDefault()
}

watch(
  () => props.secret,
  (secret) => {
    copied.value = false
    if (secret) window.addEventListener('beforeunload', warn)
    else window.removeEventListener('beforeunload', warn)
  },
  { immediate: true },
)

onUnmounted(() => window.removeEventListener('beforeunload', warn))
onBeforeRouteLeave(() => !props.secret)
</script>

<template>
  <BaseModal :open="!!secret" persistent max-width="520px">
    <div class="secret-reveal">
      <h2 class="section-title">Save this secret now</h2>
      <p class="secret-reveal__text">
        It is shown this one time. If you lose it you have to make a new one.
      </p>
      <CopyField v-if="secret" class="secret-reveal__value" :value="secret" label="client secret" @copied="copied = true" />
    </div>
    <template #footer>
      <BaseButton variant="primary" :disabled="!copied" @click="emit('done')">I saved it</BaseButton>
    </template>
  </BaseModal>
</template>

<style scoped>
.secret-reveal {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.secret-reveal__value {
  animation: secret-in var(--dur-move) var(--ease-out) backwards;
}

@keyframes secret-in {
  from {
    clip-path: inset(0 100% 0 0);
  }
  to {
    clip-path: inset(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .secret-reveal__value {
    animation: none;
  }
}

.secret-reveal__text {
  margin: 0;
  font-size: var(--text-body);
  line-height: 1.5;
  color: var(--warning);
}
</style>
