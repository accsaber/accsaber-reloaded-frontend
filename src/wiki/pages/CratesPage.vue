<script setup lang="ts">
import SkeletonLoader from '@/components/common/SkeletonLoader.vue'
import type { CrateContentResponse, ItemResponse } from '@/types/api/items'
import WikiCrateOdds from '@/wiki/components/WikiCrateOdds.vue'
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'
import { onMounted, ref } from 'vue'

const crate = ref<ItemResponse | null>(null)
const contents = ref<CrateContentResponse[]>([])
const oddsFailed = ref(false)

onMounted(async () => {
  try {
    const [{ getItems }, { getCrateContents }] = await Promise.all([
      import('@/api/items'),
      import('@/api/crates'),
    ])
    const crates = (await getItems()).filter((item) => item.typeKey === 'crate')
    for (const candidate of crates) {
      const list = await getCrateContents(candidate.id)
      if (list.length) {
        crate.value = candidate
        contents.value = list
        return
      }
    }
    oddsFailed.value = true
  } catch {
    oddsFailed.value = true
  }
})
</script>

<template>
  <WikiProse>
    <p>
      Crates are items too. You can keep them in your inventory for as long as you want, open them,
      or trade them.
    </p>

    <WikiHeading id="sources">Getting Crates</WikiHeading>
    <p>
      Mostly from live events, between the event's rewards and missions that have a chance to give
      one. Some campaigns give them as well (the ones built after the previous event), and you can
      always buy one on the <RouterLink to="/wiki/market-and-trading">market</RouterLink> or trade
      for it. We've also given a few for reporting bugs.
    </p>
    <p>
      If you see a Random Active Crate as a reward, it's whichever crate is active the day you get
      it.
    </p>

    <WikiHeading id="odds">The odds</WikiHeading>
    <p>
      Each reward has a weight, and the higher it is the more often it comes out.
    </p>
    <WikiCrateOdds
      v-if="crate && contents.length"
      :contents="contents"
      :crate-name="crate.name"
    />
    <p v-else-if="oddsFailed" class="crates-page__error">
      The odds table couldn't load right now. Every crate lists its contents in your inventory.
    </p>
    <SkeletonLoader v-else variant="card" />
    <p>
      That's only one crate, the numbers are different for each. Common rewards are most of what
      you'll get in all of them.
    </p>

    <WikiHeading id="modifiers">Modifiers</WikiHeading>
    <p>
      They have their own chances, separate from the reward, and you could get two on the same item
      or none at all. <RouterLink to="/wiki/modifiers-and-effects">Item Modifiers &amp;
      Effects</RouterLink> has all of them.
    </p>

    <WikiHeading id="seasonal">Seasonal Crates</WikiHeading>
    <p>
      The next crate becomes available when an event ends, but you won't know what's inside or be
      able to open it until its own event starts. This is intentional as campaign makers need time
      to add it as a reward! Once that event is over we stop giving it out and the next one takes
      its place.
    </p>
    <p>
      The ones you already have stay with you and can be opened at any time. We're planning
      permanent crates too, with no event needed.
    </p>
  </WikiProse>
</template>

<style scoped>
.crates-page__error {
  color: var(--text-secondary);
}
</style>
