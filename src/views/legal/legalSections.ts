import type { InjectionKey, Ref } from 'vue'

export interface LegalSectionEntry {
  id: string
  title: string
}

export interface LegalSectionRegistry {
  sections: Ref<LegalSectionEntry[]>
  register: (entry: LegalSectionEntry) => void
}

export const legalSectionsKey: InjectionKey<LegalSectionRegistry> = Symbol('legal-sections')
