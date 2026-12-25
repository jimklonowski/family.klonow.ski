<template>
  <div class="border-t border-line bg-raised px-3.5 pt-1.5 pb-2 sm:px-5">
    <div class="flex items-center gap-3">
      <UButton
        :icon="playing ? 'i-lucide-pause' : 'i-lucide-play'"
        color="neutral"
        variant="outline"
        :aria-label="playing ? 'Pause' : 'Play the years'"
        @click="playing ? stop() : play()"
      />
      <input
        class="years min-w-0 flex-1"
        type="range"
        :min="span.from"
        :max="end"
        :value="until ?? end"
        aria-label="Show the map as it was by this year"
        :aria-valuetext="shown"
        @input="drag"
      >
      <output class="w-24 shrink-0 text-right text-title whitespace-nowrap text-hi tabular-nums">{{ shown }}</output>
    </div>
    <!-- Two lines kept on a phone, so the map does not change size as the words do. -->
    <p class="mt-0.5 line-clamp-2 font-serif text-read-sm leading-snug text-dim max-sm:min-h-[2lh] sm:line-clamp-1">
      {{ caption }}
    </p>
  </div>
</template>

<script setup lang="ts">
// The years under the map: drag to see it as it was by one of them, or press play and watch the
// family spread. It runs quickly through the years and waits a moment at each crossing, long
// enough to read whose it was. The far right is every year, and what has no date with it.
const props = defineProps<{ span: { from: number, to: number }, crossings: Crossing[] }>()

/** The year the map is shown at, or null for all of them. */
const until = defineModel<number | null>({ required: true })

const YEAR = 35
const CROSSING = 1200

const end = computed(() => props.span.to + 1)
const shown = computed(() => (until.value === null ? 'All years' : String(until.value)))
const stops = computed(() => new Set(props.crossings.map(c => c.year)))

const caption = computed(() => {
  if (until.value === null) return 'Press play to watch the family move.'
  const latest = latestOf(props.crossings, until.value)
  return latest.length ? `By ${latest[0]!.year}: ${movesOf(latest).join('; ')}` : 'Before the first known move.'
})

const playing = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
// With reduced motion the same years go by in still pictures, a decade apart.
const still = usePreferredReducedMotion()

function step() {
  const now = until.value ?? props.span.from
  let next = now + 1
  if (still.value === 'reduce') while (next % 10 && !stops.value.has(next)) next++
  if (next >= end.value) {
    until.value = null
    playing.value = false
    return
  }
  until.value = next
  timer = setTimeout(step, stops.value.has(next) ? CROSSING : still.value === 'reduce' ? 500 : YEAR)
}

function play() {
  until.value ??= props.span.from
  playing.value = true
  timer = setTimeout(step, YEAR)
}

function stop() {
  clearTimeout(timer)
  playing.value = false
}

function drag(event: Event) {
  stop()
  const year = Number((event.target as HTMLInputElement).value)
  until.value = year >= end.value ? null : year
}

// Something else set the map back to all years (a place opened from a link): do not play over it.
watch(until, year => year === null && stop())
onBeforeUnmount(stop)
</script>

<style scoped>
/* The browser's own slider, for its keyboard and touch handling, drawn square like the suite. */
.years { height: 2.5rem; appearance: none; background: transparent; cursor: pointer; }
.years::-webkit-slider-runnable-track { height: 2px; background: var(--color-muted); }
.years::-moz-range-track { height: 2px; background: var(--color-muted); }
.years::-webkit-slider-thumb { appearance: none; width: 14px; height: 22px; margin-top: -10px; border: 0; border-radius: 0; background: var(--color-accent); }
.years::-moz-range-thumb { width: 14px; height: 22px; border: 0; border-radius: 0; background: var(--color-accent); }
.years:focus-visible { outline: 1px solid var(--color-accent); outline-offset: 2px; }
</style>
