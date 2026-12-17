<script setup lang="ts">
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import { useItemCatalog } from '@/composables/useItemCatalog'
import type { ItemRarity, ItemResponse } from '@/types/api/items'
import WikiEssenceCalculator from '@/wiki/components/WikiEssenceCalculator.vue'
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'
import { computed, onMounted, ref } from 'vue'

const RARITY_ORDER: ItemRarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic']

const { itemsById, ensureLoaded } = useItemCatalog()
const catalogReady = ref(false)
const grinderFailed = ref(false)

const grinderItems = computed<ItemResponse[]>(() => {
  const pool = [...itemsById.value.values()].filter(
    (item) => item.tradeable && item.visible && item.worth != null && item.worth > 0,
  )
  return RARITY_ORDER.map(
    (rarity) =>
      pool
        .filter((item) => item.rarity === rarity)
        .sort((a, b) => a.name.localeCompare(b.name))[0],
  ).filter((item) => item != null)
})

onMounted(async () => {
  try {
    await ensureLoaded()
    catalogReady.value = grinderItems.value.length > 1
    if (!catalogReady.value) grinderFailed.value = true
  } catch {
    grinderFailed.value = true
  }
})
</script>

<template>
  <WikiProse>
    <p>
      The currency for items. Your balance is in your inventory, and it doesn't do anything for your
      AP, rank or level.
    </p>

    <WikiHeading id="sources">Getting Essence</WikiHeading>
    <p>
      Break down items you don't want, sell them on the <RouterLink
      to="/wiki/market-and-trading">market</RouterLink>, or ask for it in a trade.
    </p>

    <WikiHeading id="spending">Spending it</WikiHeading>
    <p>
      Only with other players, bidding on the market or in trades. We don't sell anything for
      essence, and you can't turn it into AP, XP or levels.
    </p>

    <WikiHeading id="disintegrating">Breaking items down</WikiHeading>
    <p>
      This destroys the item, serial included, and there's no way to get it back. What you get
      depends on the <RouterLink to="/wiki/items-and-inventory">rarity</RouterLink> and nothing
      else. You can add a few below to see how much they'd give:
    </p>
    <WikiEssenceCalculator v-if="catalogReady" :items="grinderItems" />
    <p v-else-if="grinderFailed" class="essence-page__error">
      The calculator couldn't load right now. Every item lists its worth in your inventory.
    </p>
    <SkeletonLoader v-else variant="card" />
    <p>
      It won't work with equipped items, so unequip them first. Untradeable ones (level unlocks,
      milestone rewards, official campaign rewards and event rewards) don't give any.
    </p>

    <WikiHeading id="held">Reserved Essence</WikiHeading>
    <p>
      When you bid, that essence gets reserved. You'll still see it in your balance, but you can't
      use it for anything else until you're outbid (you get it all back right away) or you win, and
      then it's what you pay with. Essence you offer in a trade is also reserved until it's declined
      or cancelled.
    </p>

    <WikiHeading id="two-numbers">Modifiers &amp; Price</WikiHeading>
    <p>
      A Holographic Black Hole gives the same essence as a normal one, modifiers don't count for
      that. For other players they do, and a mythic with a rare modifier can sell for a lot.
    </p>
  </WikiProse>
</template>

<style scoped>
.essence-page__error {
  color: var(--text-secondary);
}
</style>
