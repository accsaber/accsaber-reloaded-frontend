<script setup lang="ts">
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import { useItemCatalog } from '@/composables/useItemCatalog'
import { useItemModifierStore } from '@/stores/itemModifiers'
import type { ItemRarity, ItemResponse, ItemTypeKey } from '@/types/api/items'
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiItemBench from '@/wiki/components/WikiItemBench.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'
import { computed, onMounted, ref } from 'vue'

const BENCH_TYPES: ItemTypeKey[] = ['profile_border_shape']
const BENCH_RARITIES: ItemRarity[] = ['epic', 'legendary', 'mythic']
const VISUAL_MODIFIERS = ['unusual', 'holographic', 'haunted', 'battle_worn', 'strange']
const FOUNDERS_SERIAL = 5
const MAX_SERIAL = 40

const MODIFIERS = [
  { name: 'Unique', does: 'Shows the copy was given out for a specific occasion', from: 'Staff award, Tournaments & Special Events' },
  { name: 'Strange', does: "Counts every ranked personal best you set while it's equipped", from: 'Crate roll' },
  { name: 'Unusual', does: 'Attaches a particle effect that plays on the item', from: 'Crate roll' },
  { name: 'Holographic', does: 'Sweeps a shimmer across the item', from: 'Crate roll, the rarest of the modifiers' },
  { name: 'Battle-Worn', does: 'Chips and cracks the item and flakes fall off it', from: 'Crate roll during an event' },
  { name: 'Haunted', does: 'Phases the item out for a few seconds at a time', from: 'Specific crate roll or roll any between October 25 and November 1' },
  { name: 'Jolly', does: 'Drops holly leaves and berries past the item', from: 'Specific crate roll or roll any between December 20 and December 31' },
  { name: "Founder's", does: "Shows it's one of the first five copies ever given out", from: 'Automatic on serials 1 to 5' },
  { name: 'Vintage', does: 'Nothing: Stays as it was', from: 'Automatic on every copy when an item gets reworked' },
  { name: 'Genuine', does: 'Outlines the item', from: 'Promotions run with somebody outside AccSaber, or user resolved a bug that prevented item granting' },
  { name: "Collector's", does: 'Outlines the item and adds particles', from: 'Special, optional collectionist rewards' },
]

const { itemsById, ensureLoaded } = useItemCatalog()
const modifierStore = useItemModifierStore()

const catalogReady = ref(false)
const benchFailed = ref(false)

const benchItems = computed<ItemResponse[]>(() => {
  const pool = [...itemsById.value.values()].filter(
    (item) =>
      item.tradeable && item.serialized && item.visible && BENCH_TYPES.includes(item.typeKey),
  )
  return BENCH_RARITIES.map(
    (rarity) =>
      pool
        .filter((item) => item.rarity === rarity)
        .sort((a, b) => a.name.localeCompare(b.name))[0],
  ).filter((item) => item != null)
})

const benchModifiers = computed(() =>
  VISUAL_MODIFIERS.map((key) => modifierStore.byKey.get(key)).filter((m) => m != null),
)

const benchReady = computed(
  () => catalogReady.value && benchItems.value.length > 1 && benchModifiers.value.length > 1,
)

onMounted(async () => {
  try {
    await Promise.all([ensureLoaded(), modifierStore.fetchModifiers()])
    catalogReady.value = itemsById.value.size > 0
    if (!benchReady.value) benchFailed.value = true
  } catch {
    benchFailed.value = true
  }
})
</script>

<template>
  <WikiProse>
    <p>
      Modifiers are attached to your copy of an item. They change how it looks, and their name goes
      before the item's. For example, a Strange Cat Ears is a normal Cat Ears with an orange counter
      in the corner.
    </p>
    <table>
      <thead>
        <tr>
          <th>Modifier</th>
          <th>What it does</th>
          <th>Where it comes from</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in MODIFIERS" :key="row.name">
          <td>{{ row.name }}</td>
          <td>{{ row.does }}</td>
          <td>{{ row.from }}</td>
        </tr>
      </tbody>
    </table>

    <WikiHeading id="rolls">Getting Modifiers</WikiHeading>
    <p>
      Most come from <RouterLink to="/wiki/crates">crates</RouterLink>, each with its own chance, so
      the same item can have two or none. Haunted (around Halloween) and Jolly (around Christmas)
      can come out of any crate, even ones that have nothing to do with the season. Founder's and
      Vintage are automatic and the rest are given by staff.
    </p>

    <WikiHeading id="rendering">Where they show</WikiHeading>
    <p>
      Anywhere your item does: your profile, the inventory, your player card on leaderboards... Some
      are drawn behind the item, others on top, and Battle-Worn cuts into it, with chipped edges and
      cracks.
    </p>
    <p>
      On themes they take the whole screen. You'll get cracks coming in from the edges with
      Battle-Worn, or a few faint ghosts floating up with Haunted, which also show behind your badge
      if it's on a thumbnail background.
    </p>
    <WikiItemBench
      v-if="benchReady"
      :items="benchItems"
      :modifiers="benchModifiers"
      :founders-serial="FOUNDERS_SERIAL"
      :max-serial="MAX_SERIAL"
    />
    <p v-else-if="benchFailed" class="mods-page__error">
      The live example couldn't load right now.
    </p>
    <SkeletonLoader v-else variant="card" />

    <WikiHeading id="unusual">Unusual Effects</WikiHeading>
    <p>
      Each crate has its own list of particle effects and Unusual gives you one of them. There's
      dust, fireflies, even a clawed hand that reaches across the item... and they go full screen on
      themes too.
    </p>
  </WikiProse>
</template>

<style scoped>
.mods-page__error {
  color: var(--text-secondary);
}
</style>
