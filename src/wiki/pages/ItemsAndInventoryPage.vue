<script setup lang="ts">
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import { useItemCatalog } from '@/composables/useItemCatalog'
import { useItemModifierStore } from '@/stores/itemModifiers'
import type { ItemRarity, ItemResponse, ItemTypeKey } from '@/types/api/items'
import { formatEssence } from '@/utils/essence'
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiItemBench from '@/wiki/components/WikiItemBench.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'
import { computed, onMounted, ref } from 'vue'

const RARITY_ORDER: ItemRarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic']
const RARITY_WORTH = [2, 5, 10, 25, 50, 100]
const BENCH_TYPES: ItemTypeKey[] = ['profile_border_shape', 'title', 'profile_border_color']
const BENCH_MODIFIERS = ['unusual', 'holographic', 'haunted', 'battle_worn', 'strange', 'founders']
const FOUNDERS_SERIAL = 5
const MAX_SERIAL = 40

const SLOTS = [
  { slot: 'Title', changes: 'The line under your name' },
  { slot: 'Border shape', changes: 'The frame cut around your avatar' },
  { slot: 'Border color', changes: 'What that frame is filled with' },
  { slot: 'Badge', changes: 'All your badges show on your profile and the equipped one is first in the row' },
  { slot: 'Theme', changes: "The colors of the whole site while you're logged in" },
  { slot: 'Thumbnail background', changes: 'The scene behind your small player card' },
]

const { itemsById, ensureLoaded } = useItemCatalog()
const modifierStore = useItemModifierStore()

const catalogReady = ref(false)
const benchFailed = ref(false)

const benchItems = computed<ItemResponse[]>(() => {
  const pool = [...itemsById.value.values()].filter(
    (item) =>
      item.tradeable &&
      item.serialized &&
      item.visible &&
      item.worth != null &&
      BENCH_TYPES.includes(item.typeKey),
  )
  const used = new Map<ItemTypeKey, number>()
  const picked: ItemResponse[] = []
  for (const rarity of RARITY_ORDER) {
    const candidates = pool
      .filter((item) => item.rarity === rarity)
      .sort(
        (a, b) =>
          (used.get(a.typeKey) ?? 0) - (used.get(b.typeKey) ?? 0) ||
          BENCH_TYPES.indexOf(a.typeKey) - BENCH_TYPES.indexOf(b.typeKey) ||
          a.name.localeCompare(b.name),
      )
    const chosen = candidates[0]
    if (!chosen) continue
    used.set(chosen.typeKey, (used.get(chosen.typeKey) ?? 0) + 1)
    picked.push(chosen)
  }
  return picked
})

const benchModifiers = computed(() =>
  BENCH_MODIFIERS.map((key) => modifierStore.byKey.get(key)).filter((m) => m != null),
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
      Titles, avatar borders, themes, the scene behind your player card... anything you can put on
      your profile is an item. They're in the Inventory tab of your profile, together with your
      crates and sabers.
    </p>

    <WikiHeading id="slots">Slots</WikiHeading>
    <p>
      One item per slot, and you can have all of them equipped at once:
    </p>
    <table>
      <thead>
        <tr>
          <th>Slot</th>
          <th>What it changes</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in SLOTS" :key="row.slot">
          <td>{{ row.slot }}</td>
          <td>{{ row.changes }}</td>
        </tr>
      </tbody>
    </table>
    <p>
      Some items also have variants, which are different looks for the same item that you can choose
      from when equipping it. Sabers and pedestals don't have a slot, they're files you install into
      Beat Saber yourself.
    </p>
    <p>
      If you want to see how something looks before equipping it, click it in the Inventory tab and
      the player card next to it will put it on. It works with titles, borders and thumbnail
      backgrounds (variants too), including ones you don't own from other players' profiles. For
      themes you have the preview in your settings.
    </p>

    <WikiHeading id="rarity">Rarity</WikiHeading>
    <p>
      Six of them, common to mythic. The rarer it is the less it comes out of crates, and the more
      <RouterLink to="/wiki/essence">essence</RouterLink> it gives:
    </p>
    <table>
      <thead>
        <tr>
          <th>Rarity</th>
          <th>Essence</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(rarity, index) in RARITY_ORDER" :key="rarity">
          <td class="items-page__rarity">{{ rarity }}</td>
          <td>{{ formatEssence(RARITY_WORTH[index]) }}</td>
        </tr>
      </tbody>
    </table>

    <WikiHeading id="modifiers">Modifiers</WikiHeading>
    <p>
      They change how your copy of an item looks and its name. You'll mostly get them from crates,
      the full list is in <RouterLink to="/wiki/modifiers-and-effects">Item Modifiers &amp;
      Effects</RouterLink>.
    </p>

    <WikiHeading id="serials">Serials</WikiHeading>
    <p>
      The number of your copy, in the order players got it. If you were the 11th to get a title,
      yours is #11 forever. The first five copies of any item also get Founder's, automatically.
    </p>
    <p>
      Strange items have a counter too: it goes up with every ranked personal best you set while
      it's equipped, and it stays on that copy.
    </p>

    <WikiHeading id="bench">Item Bench</WikiHeading>
    <p>
      Try out different items, modifiers and serials below. Serials 5 or lower get Founder's.
    </p>
    <WikiItemBench
      v-if="benchReady"
      :items="benchItems"
      :modifiers="benchModifiers"
      :founders-serial="FOUNDERS_SERIAL"
      :max-serial="MAX_SERIAL"
    />
    <p v-else-if="benchFailed" class="items-page__error">
      The item bench couldn't load right now.
    </p>
    <SkeletonLoader v-else variant="card" />

    <WikiHeading id="bound">Untradeable Items</WikiHeading>
    <p>
      Level unlocks, milestone rewards, official campaign rewards and event rewards are yours only.
      No trading, no market, and they don't give any essence. Everything from crates can be traded.
    </p>
  </WikiProse>
</template>

<style scoped>
.items-page__rarity {
  text-transform: capitalize;
}

.items-page__error {
  color: var(--text-secondary);
}
</style>
