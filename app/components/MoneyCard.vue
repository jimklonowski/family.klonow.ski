<template>
  <div data-note-kind="money">
    <p class="font-serif text-read-sm text-dim">
      {{ dollars(money.amount) }} in {{ money.year }} is about
    </p>
    <p class="font-serif text-figure leading-tight font-semibold text-hi">
      {{ roughDollars(today) }} <span class="text-read-sm font-normal text-dim">today</span>
    </p>
    <p class="read read-sm mt-2 text-dim">
      By the price of everyday goods in the United States: what one dollar bought in {{ money.year }} takes about {{ roughDollars(times) }} now. Wages and houses have risen by more than prices, so read it as a guide and not a valuation.
    </p>
    <p
      v-if="money.year < PRICE_MEASURED_FROM"
      class="mt-1.5 text-meta text-muted"
    >
      Prices before {{ PRICE_MEASURED_FROM }} are historians' estimates.
    </p>
  </div>
</template>

<script setup lang="ts">
// The card behind an old amount of money: the same sum in today's dollars (app/utils/money.ts).
const props = defineProps<{ money: OldMoney }>()

// A money link only exists for a year the price table has (oldMoney), so these are numbers.
const times = computed(() => dollarThen(props.money.year) ?? 1)
const today = computed(() => props.money.amount * times.value)
</script>
