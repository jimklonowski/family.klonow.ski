<template>
  <UContainer class="py-6">
    <div class="mx-auto max-w-3xl">
      <header>
        <h1 class="font-serif text-big leading-tight font-semibold text-hi">
          Timeline
        </h1>
        <p class="read mt-1.5 text-dim">
          Read the stories, see every dated event, or set the lives side by side.
        </p>
      </header>

      <TuiTabs
        v-model="mode"
        :items="modes"
        cols="grid-cols-3"
        class="mt-5"
      />
      <TuiTabs
        v-model="line"
        :items="lines"
        cols="grid-cols-3 sm:grid-cols-5"
        class="mt-2"
      />

      <LifeLines
        v-if="mode === 'lives'"
        :line="line"
        class="mt-6"
      />
      <template v-else>
        <DecadeBars
          v-if="bars.length > 1"
          :bars="bars"
          class="mt-6"
          @pick="jump"
        />
        <p
          v-if="!decades.length"
          class="read mt-6 text-dim"
        >
          Nothing on this line yet.
        </p>
      </template>
      <section
        v-for="d in decades"
        :key="d.decade"
      >
        <h2
          :id="`decade-${d.decade}`"
          tabindex="-1"
          class="tui-label outline-none sticky top-0 z-10 mt-6 border-b border-line bg-bg py-2"
        >
          {{ d.decade }}s
        </h2>
        <ul>
          <li
            v-for="e in d.events"
            :id="`event-${e.i}`"
            :key="e.i"
            class="mt-3 grid gap-x-5 gap-y-1 sm:grid-cols-[7rem_1fr]"
            :class="[kinClass(e.line), e.story ? 'kin-border border border-l-5 border-line bg-raised px-4 py-4' : 'kin-border border-l-3 py-2 pl-4']"
          >
            <div class="text-small text-dim tabular-nums">
              {{ e.approx ? 'about ' : '' }}{{ e.date }}
              <span class="tui-label mt-0.5 block">{{ EVENT_KINDS[e.kind] ?? '' }}</span>
            </div>
            <div class="min-w-0">
              <h3
                class="font-serif leading-snug font-semibold text-hi"
                :class="e.story ? 'text-figure' : 'text-read'"
              >
                {{ e.title }}
              </h3>
              <div
                v-if="e.text"
                class="read mt-1.5"
                :class="e.story ? '' : 'read-sm text-dim'"
              >
                <FamilyRich :text="e.text" />
              </div>
              <FamilyTags
                :people="e.people"
                :place="e.place"
                class="mt-2"
              />
            </div>
          </li>
        </ul>
      </section>
    </div>
  </UContainer>
</template>

<script setup lang="ts">
// The family's dated events, by decade: the written-up stories, or everything. Or no events but
// the lives themselves, each a line from birth to death (LifeLines).
const family = useLoadedFamily()

const mode = ref<'stories' | 'all' | 'lives'>('stories')
const line = ref<'all' | LineId>('all')

// A search result leads to one event (`?at=event-12`): among all of them, on every line, and
// clear of the decade's heading, which sticks to the top.
useArriveAt(() => {
  mode.value = 'all'
  line.value = 'all'
}, 56)

const modes = computed(() => [
  { label: 'Stories', value: 'stories' as const, count: family.value.events.filter(e => e.story).length },
  { label: 'Events', value: 'all' as const, count: family.value.events.length },
  { label: 'Lives', value: 'lives' as const, count: lifelines(family.value.people).lives.length }
])
const lines = computed(() => [
  { label: 'Every line', value: 'all' as const },
  ...LINE_IDS.map(l => ({ label: family.value.lines[l].name, value: l }))
])

/** Every event on the chosen line, story or not. */
const onLine = computed(() => {
  const people = family.value.people
  return family.value.events.filter(e => line.value === 'all' || e.people.some(id => people[id]?.line === line.value))
})
const bars = computed(() => decadeCounts(onLine.value))

const decades = computed(() => {
  if (mode.value === 'lives') return []
  const rows = onLine.value.filter(e => mode.value === 'all' || e.story)
  const out: { decade: number, events: FamilyEvent[] }[] = []
  for (const e of rows) {
    const decade = decadeOf(e.y)
    const last = out.at(-1)
    if (last?.decade === decade) last.events.push(e)
    else out.push({ decade, events: [e] })
  }
  return out
})

/** To a decade's events. The bars count every event, so that is what the reader is shown. */
async function jump(decade: number) {
  mode.value = 'all'
  await nextTick()
  const heading = document.getElementById(`decade-${decade}`)
  const section = heading?.parentElement
  const page = section?.closest('main')
  if (!section || !page) return
  // The section and not its heading, which is sticky; and only the page's own box: scrollIntoView
  // would move the frame around it too, and take the header off the screen.
  page.scrollBy(0, section.getBoundingClientRect().top - page.getBoundingClientRect().top)
  heading.focus({ preventScroll: true })
}
</script>
