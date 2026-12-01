<script setup lang="ts">
import BaseButton from '@/components/common/BaseButton.vue'
import { computed, ref } from 'vue'
import CampaignColorField from '../CampaignColorField.vue'
import CampaignEditorTile from '../CampaignEditorTile.vue'
import CampaignShapeGlyph from '../CampaignShapeGlyph.vue'
import { useCampaignEditorContext } from '../campaignEditorContext'
import { SHAPE_TILES, SIZE_TILES } from '../useCampaignNodes'

const { doc, access, selection, connections, meta, nodes } = useCampaignEditorContext()
const { actionPending } = doc
const { editable } = access
const { selectedCount } = selection
const { selectedEdges } = connections
const { defaultColorHex } = meta
const { applyBulkStyle, removeSelectedNodes } = nodes

const borderColor = ref('')
const pathColor = ref('')

const summary = computed(() => {
  const parts: string[] = []
  if (selectedCount.value) parts.push(`${selectedCount.value} ${selectedCount.value === 1 ? 'node' : 'nodes'}`)
  const paths = selectedEdges.value.length
  if (paths) parts.push(`${paths} ${paths === 1 ? 'path' : 'paths'}`)
  return `${parts.join(' and ')} selected`
})

function setBorderColor(value: string) {
  borderColor.value = value
  void applyBulkStyle({ borderColor: value })
}

function setPathColor(value: string) {
  pathColor.value = value
  void applyBulkStyle({ connectionColor: value })
}
</script>

<template>
  <fieldset class="campaign-editor__section" :disabled="!editable">
    <p class="campaign-editor__hint">{{ summary }}</p>
    <template v-if="selectedCount">
      <div class="campaign-editor__field">
        <span>Node Size</span>
        <div class="campaign-editor__shape-row">
          <CampaignEditorTile
            v-for="t in SIZE_TILES"
            :key="t.value"
            :label="`${t.label} (${t.value}px)`"
            @select="applyBulkStyle({ size: t.value })"
          >
            <CampaignShapeGlyph shape="hex" :radius="t.glyph" />
          </CampaignEditorTile>
        </div>
      </div>
      <div class="campaign-editor__field">
        <span>Border Shape</span>
        <div class="campaign-editor__shape-row">
          <CampaignEditorTile
            v-for="t in SHAPE_TILES"
            :key="t.label"
            :label="t.label"
            @select="applyBulkStyle({ borderShape: t.value })"
          >
            <CampaignShapeGlyph :shape="t.value" />
          </CampaignEditorTile>
        </div>
      </div>
      <CampaignColorField
        v-model="borderColor"
        label="Border Color"
        :fallback="defaultColorHex"
        @commit="setBorderColor(borderColor)"
        @reset="setBorderColor('')"
      />
    </template>
    <CampaignColorField
      v-if="selectedEdges.length"
      v-model="pathColor"
      label="Path Color"
      :fallback="defaultColorHex"
      @commit="setPathColor(pathColor)"
      @reset="setPathColor('')"
    />
    <BaseButton
      v-if="selectedCount"
      size="sm"
      variant="destructive"
      :loading="actionPending"
      @click="removeSelectedNodes"
    >
      Remove {{ selectedCount }} {{ selectedCount === 1 ? 'node' : 'nodes' }}
    </BaseButton>
  </fieldset>
</template>
