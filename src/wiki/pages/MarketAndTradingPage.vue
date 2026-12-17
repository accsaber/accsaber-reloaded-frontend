<script setup lang="ts">
import WikiCompareTable, { type WikiCompareRow } from '@/wiki/components/WikiCompareTable.vue'
import WikiHeading from '@/wiki/components/WikiHeading.vue'
import WikiProse from '@/wiki/components/WikiProse.vue'

const COLUMNS = ['The market', 'A trade']

const ROWS: WikiCompareRow[] = [
  { label: 'Who you deal with', values: ['anybody browsing', 'one player you pick'] },
  { label: 'What changes hands', values: ['one item for essence', 'items and essence, both ways'] },
  { label: 'Ask for their items', values: [false, true] },
  { label: 'Your item leaves your inventory', values: [true, false] },
  { label: 'Who sets the price', values: ['whoever bids highest', 'the two of you'] },
  { label: 'Ends on its own', values: ['when the timer ends', 'after 14 days'] },
]
</script>

<template>
  <WikiProse>
    <p>
      You can sell an item on the market, where anyone can bid for it, or trade it directly with a
      player of your choice.
    </p>
    <WikiCompareTable :columns="COLUMNS" :rows="ROWS" />

    <WikiHeading id="listing">Listings</WikiHeading>
    <p>
      An item you list leaves your inventory, and comes back if nobody buys it. You can set a
      starting bid, a buyout price or both. With a starting bid it's an auction that lasts from 30
      minutes to a week, and with only a buyout there's no timer.
    </p>
    <p>
      Up to 20 listings at once, no limit for supporters. You can cancel them as long as nobody has
      bid.
    </p>

    <WikiHeading id="bidding">Bidding</WikiHeading>
    <p>
      Bids reserve your <RouterLink to="/wiki/essence">essence</RouterLink> until you're outbid.
      Each one has to beat the last by the minimum the seller chose, and you can't outbid yourself.
      If you bid the buyout price or more the item is yours right there.
    </p>
    <p>
      Any bid in the last hour sets the timer back to a full hour, so there's no sniping at the last
      second. The seller gets all of the essence when it ends, we don't take any of it.
    </p>

    <WikiHeading id="trades">Trades</WikiHeading>
    <p>
      Put together the whole deal, with items and essence from both sides, and the other player
      accepts or declines it as is. While it's pending your items stay in your inventory, but you
      can't list them, break them down or use them in another trade. Your essence is reserved too.
    </p>
    <p>
      If they don't answer in 14 days it expires.
    </p>

    <WikiHeading id="what-moves">Untradeable Items</WikiHeading>
    <p>
      Level unlocks, milestone rewards, official campaign rewards and event rewards can't be sold or
      traded. For anything you have equipped, unequip it first.
    </p>
  </WikiProse>
</template>
