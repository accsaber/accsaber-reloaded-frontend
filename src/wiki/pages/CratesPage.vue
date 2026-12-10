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
      A crate is an item like any other. It stays in your inventory until you open it and opening
      uses it up.
    </p>

    <WikiHeading id="sources">Where they come from</WikiHeading>
    <p>
      Live events are the main way to get them because event missions can roll them and event
      objectives give them out. Campaigns built after the previous event can also give them out.
      Outside an event you can still get them because crates are tradeable like most items. You can
      buy one on the market or get one in a trade with another player. Sometimes one is given as a
      reward for reporting a bug.
    </p>
    <p>
      The Random Active Crate is a placeholder. When you get one it becomes whatever crate is active
      that day.
    </p>

    <WikiHeading id="odds">The odds</WikiHeading>
    <p>
      Every reward inside a crate has a weight and those weights decide how often each one comes
      out.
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
      Every crate has its own numbers and the table above is only one of them. In all of them common
      rewards are most of what comes out.
    </p>

    <WikiHeading id="modifiers">Modifiers</WikiHeading>
    <p>
      Modifiers are a separate roll from the reward and each one has its own chance so one open can
      give two of them or none. <RouterLink to="/wiki/modifiers-and-effects">Item Modifiers &amp;
      Effects</RouterLink> has how they roll, seasonal modifiers and Unusual effects included.
    </p>
    <WikiHeading id="seasonal">Seasonal crates</WikiHeading>
    <p>
      When an event ends the next crate becomes available and the Random Active Crate becomes that
      crate but its contents stay hidden. This is intentional as it gives campaign makers time to
      add the crate as a reward before anyone knows what's inside.
    </p>
    <p>
      Then its own event starts, the contents get revealed and everyone opens their crates. When that event ends
      the crate stops being given out and the next one replaces it.
    </p>
    <p>
      Crates you already have don't change and you can open them whenever you want. Permanent crates
      that don't depend on an event are planned.
    </p>
  </WikiProse>
</template>

<style scoped>
.crates-page__error {
  color: var(--text-secondary);
}
</style>
