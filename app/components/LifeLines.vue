<template>
  <div>
    <p
      v-if="!chart.lives.length"
      class="read text-dim"
    >
      No one on this line has a date yet.
    </p>
    <template v-else>
      <div class="flex flex-wrap gap-x-4 gap-y-1 text-meta text-dim">
        <span
          v-for="l in shownLines"
          :key="l"
          class="flex items-center gap-1.5"
          :class="kinClass(l)"
        ><i class="bar w-5" />{{ family.lines[l].name }}</span>
        <span class="flex items-center gap-1.5"><i class="bar w-3" /><i class="bar sure-medium w-3" /><i class="bar sure-low w-3" />fainter is less certain</span>
        <span class="flex items-center gap-1.5"><i class="bar stub" />only one date known</span>
      </div>

      <div class="relative mt-3">
        <!-- The years, behind the lines; their labels stay in view while the page scrolls. -->
        <div
          class="absolute inset-0"
          aria-hidden="true"
        >
          <i
            v-for="t in chart.ticks"
            :key="t.year"
            class="absolute inset-y-0 border-l border-line-soft"
            :style="{ left: `${t.at}%` }"
          />
        </div>
        <div
          class="sticky top-0 z-10 h-7 border-b border-line bg-bg text-label text-muted tabular-nums"
          aria-hidden="true"
        >
          <span
            v-for="t in chart.ticks"
            :key="t.year"
            class="absolute top-1.5 -translate-x-1/2"
            :style="{ left: `${t.at}%` }"
          >{{ t.year }}</span>
        </div>

        <ul class="relative py-1">
          <li
            v-for="life in chart.lives"
            :key="life.p.id"
          >
            <button
              type="button"
              class="life flex w-full cursor-pointer items-center hover:bg-row-hover"
              :class="[kinClass(life.p.line), { 'flex-row-reverse': life.side === 'left', 'bg-row-hover': life.p.id === ui.personId.value }]"
              :title="`${life.p.name} · ${shortRelation(life.p)}`"
              :aria-label="[life.p.name, life.p.years, shortRelation(life.p)].filter(Boolean).join(', ')"
              @click="ui.openPerson(life.p.id)"
            >
              <span
                class="shrink-0"
                :style="{ width: gap(life) }"
              />
              <span
                class="bar shrink-0"
                :class="[`sure-${life.p.confidence}`, { stub: life.known !== 'both' }]"
                :style="life.known === 'both' ? { width: `${life.end - life.start}%` } : undefined"
              />
              <span
                class="min-w-0 flex-1 truncate px-1.5 font-serif text-small"
                :class="[life.side === 'left' ? 'text-right' : 'text-left', life.p.id === ui.personId.value ? 'text-accent' : 'text-body']"
              >{{ life.p.short }}<span class="ml-1.5 text-muted tabular-nums max-sm:hidden">{{ life.p.years }}</span></span>
            </button>
          </li>
        </ul>
      </div>
    </template>
    <p
      v-if="chart.undated"
      class="read read-sm mt-4 text-dim"
    >
      Not drawn: {{ chart.undated }} {{ chart.undated === 1 ? 'person' : 'people' }} with no dates found yet.
    </p>
  </div>
</template>

<script setup lang="ts">
// Every dated life as one line from birth to death on a shared axis of years, oldest first: who
// was alive at the same time, and where the records run thin. Each line carries its name, on the
// side with the room, so nothing depends on a pointer to hover with.
const props = defineProps<{ line: LineId | 'all' }>()

const family = useLoadedFamily()
const ui = useFamilyUi()

const chart = computed(() => lifelines(family.value.people, props.line))
const shownLines = computed(() => LINE_IDS.filter(l => props.line === 'all' || l === props.line))

/** The empty stretch between the edge of the page and the line, on the side away from the name. */
function gap(life: Life): string {
  const edge = life.side === 'right' ? life.start : 100 - life.end
  // A stub runs forward from a birth and back from a death; on the far side of its date, it
  // takes its own length out of the gap.
  const inward = (life.known === 'birth' && life.side === 'left') || (life.known === 'death' && life.side === 'right')
  return inward ? `calc(${edge}% - var(--stub))` : `${edge}%`
}
</script>

<style scoped>
/* `--c` is the person's family line (main.css); `--m` how much of it shows: how sure we are. */
.life, .bar { --stub: 1rem; }
.life { height: 1.25rem; }
/* A finger needs a taller row than a pointer. */
@media (pointer: coarse) { .life { height: 1.5rem; } }

.bar { display: block; height: 4px; background: color-mix(in oklab, var(--c, var(--color-muted)) var(--m, 100%), var(--color-bg)); }
.sure-medium { --m: 65%; }
.sure-low { --m: 38%; }
.stub {
  width: var(--stub);
  background: repeating-linear-gradient(90deg, color-mix(in oklab, var(--c, var(--color-muted)) var(--m, 100%), var(--color-bg)) 0 3px, transparent 3px 5px);
}
</style>
