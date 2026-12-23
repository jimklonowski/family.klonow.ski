<template>
  <UContainer class="py-6">
    <div class="mx-auto max-w-3xl">
      <header>
        <h1 class="font-serif text-big leading-tight font-semibold text-hi">
          Timeline
        </h1>
        <p class="read mt-1.5 text-dim">
          Read the stories, or switch to every dated event in the tree.
        </p>
      </header>

      <TuiTabs
        v-model="mode"
        :items="modes"
        cols="grid-cols-2"
        class="mt-5"
      />
      <TuiTabs
        v-model="line"
        :items="lines"
        cols="grid-cols-3 sm:grid-cols-5"
        class="mt-2"
      />

      <p
        v-if="!decades.length"
        class="read mt-6 text-dim"
      >
        Nothing on this line yet.
      </p>
      <section
        v-for="d in decades"
        :key="d.decade"
      >
        <h2 class="tui-label sticky top-0 z-10 mt-6 border-b border-line bg-bg py-2">
          {{ d.decade }}s
        </h2>
        <ul>
          <li
            v-for="e in d.events"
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
// The family's dated events, by decade: the written-up stories, or everything.
const family = useLoadedFamily()

const mode = ref<'stories' | 'all'>('stories')
const line = ref<'all' | LineId>('all')

const modes = computed(() => [
  { label: 'Stories', value: 'stories' as const, count: family.value.events.filter(e => e.story).length },
  { label: 'All events', value: 'all' as const, count: family.value.events.length }
])
const lines = computed(() => [
  { label: 'Every line', value: 'all' as const },
  ...LINE_IDS.map(l => ({ label: family.value.lines[l].name, value: l }))
])

const decades = computed(() => {
  const people = family.value.people
  const rows = family.value.events.filter(e => (mode.value === 'all' || e.story)
    && (line.value === 'all' || e.people.some(id => people[id]?.line === line.value)))
  const out: { decade: number, events: FamilyEvent[] }[] = []
  for (const e of rows) {
    const decade = Math.floor(e.y / 10) * 10
    const last = out.at(-1)
    if (last?.decade === decade) last.events.push(e)
    else out.push({ decade, events: [e] })
  }
  return out
})
</script>
