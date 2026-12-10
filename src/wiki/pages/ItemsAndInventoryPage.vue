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
      Anything you can put on your profile is an item. Titles, avatar borders, site themes and
      the scene behind your player card are all in the Inventory tab on your profile, next to
      your unopened crates and your sabers.
    </p>

    <WikiHeading id="slots">Slots</WikiHeading>
    <p>
      You equip one item per slot. A title, a border shape, a border color, a theme, a badge and
      a thumbnail background can all be on at once.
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
      Swapping is free. Some items have variants (alternate looks of the same item) and you pick one
      when you equip it. Sabers and pedestals don't use a slot because they're
      files you install into Beat Saber by hand.
    </p>
    <p>
      Click a title, a border or a thumbnail background in the Inventory tab and the player card next
      to the grid puts it on before you equip anything. It works on other players' profiles and on
      items you don't own, variants included.
    </p>
    <p>You can preview themes you don't own from your settings.</p>

    <WikiHeading id="rarity">Rarity</WikiHeading>
    <p>
      There are six rarities from common up to mythic. Rarer items come out of crates less often and
      they give more essence when you break them down.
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
      A modifier is attached to your particular copy of an item and it changes how that copy looks
      and what it's called. Most of them come from a crate and have their own chance, separate from
      the item. <RouterLink to="/wiki/modifiers-and-effects">Item Modifiers &amp; Effects</RouterLink>
      has the full list.
    </p>

    <WikiHeading id="serials">Serials</WikiHeading>
    <p>
      A serialized item gives out its numbers in the order players get it. If you're the 11th person
      to ever get a title your copy is number 11 for good.
    </p>
    <p>
      The first five copies of anything get Founder's for free and it's added automatically when you
      get your serial.
    </p>
    <p>
      A Strange item counts every ranked personal best you set while it's equipped. The count stays
      on that copy permanently and it stops going up while the item is off.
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
      Level unlocks, milestone rewards, official campaign rewards and event rewards are bound to the
      account that got them so they can't be traded or listed on the market and breaking them down
      gives nothing. Everything that comes out of a crate can be traded between players and is worth
      its full rarity value.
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
