<script setup lang="ts">
import { inject } from 'vue'
import { legalSectionsKey } from './legalSections'

const props = defineProps<{
  id: string
  title: string
}>()

inject(legalSectionsKey)?.register({ id: props.id, title: props.title })
</script>

<template>
  <section :id="id" class="legal-section">
    <h2 class="legal-section__heading section-title">{{ title }}</h2>
    <slot />
  </section>
</template>

<style scoped>
.legal-section {
  scroll-margin-top: calc(var(--navbar-height) + var(--space-lg));
  padding-top: var(--space-xl);
}

.legal-section__heading {
  margin: 0 0 var(--space-md);
}
</style>
