<template>
  <div class="grid h-full min-h-0 grid-rows-[52%_48%] lg:grid-cols-[1fr_24rem] lg:grid-rows-1">
    <!-- The map and its side panel fill the page's box: side by side from `lg`, stacked below. -->
    <FamilyMap
      ref="map"
      :selected="ui.placeId.value"
      class="min-h-0"
      @select="select"
    />

    <aside
      ref="side"
      class="min-h-0 overflow-y-auto border-line bg-raised px-5 pt-5 pb-12 max-lg:border-t lg:border-l"
    >
      <template v-if="!place">
        <h1 class="font-serif text-figure leading-tight font-semibold text-hi">
          Places
        </h1>
        <p class="read read-sm mt-1 text-dim">
          {{ list.length }} places on two continents. Circles count the people tied to each place; the lines are the crossings.
        </p>
        <ul class="mt-3 border-b border-line-soft">
          <li
            v-for="x in list"
            :key="x.id"
          >
            <button
              type="button"
              class="tap flex w-full items-baseline justify-between gap-3 border-t border-line-soft px-1 py-2 text-left transition-colors hover:bg-row-hover"
              @click="select(x.id, true)"
            >
              <b class="font-serif text-read-sm font-normal text-hi">{{ x.name }}</b>
              <span class="shrink-0 text-meta whitespace-nowrap text-muted">{{ x.count }} {{ x.count === 1 ? 'person' : 'people' }}</span>
            </button>
          </li>
        </ul>
      </template>

      <template v-else>
        <button
          type="button"
          class="tui-btn"
          @click="select('')"
        >
          ‹ All places
        </button>
        <h1 class="mt-3 font-serif text-figure leading-tight font-semibold text-hi">
          {{ place.name }}
        </h1>
        <p
          v-if="place.note"
          class="read read-sm mt-1 text-dim"
        >
          {{ place.note }}
        </p>
        <p
          v-if="place.approx"
          class="read read-sm mt-1 text-dim italic"
        >
          The marker is approximate: the exact place is not yet known.
        </p>
        <PlaceTimes
          :place="place"
          class="mt-4"
        />
        <template
          v-for="group in groups"
          :key="group.title"
        >
          <h2 class="tui-label mt-5 mb-1.5">
            {{ group.title }}
          </h2>
          <PersonChip
            v-for="p in group.people"
            :key="p.id"
            :person="p"
          />
        </template>
        <template v-if="happened.length">
          <h2 class="tui-label mt-5 mb-1.5">
            What happened here
          </h2>
          <ul class="font-serif text-read-sm">
            <li
              v-for="e in happened"
              :key="e.i"
              class="flex gap-3 border-t border-line-soft py-1.5"
            >
              <time class="w-24 shrink-0 text-muted tabular-nums">{{ e.date }}</time>
              <span class="text-body">{{ e.title }}</span>
            </li>
          </ul>
        </template>
      </template>
    </aside>
  </div>
</template>

<script setup lang="ts">
// Where the family lived: the map, and beside it either the list of places or one place's
// people and events.
const family = useLoadedFamily()
const ui = useFamilyUi()
const map = useTemplateRef<{ flyTo: (id: string) => void }>('map')
const side = useTemplateRef<HTMLElement>('side')

const place = computed(() => (ui.placeId.value ? family.value.places[ui.placeId.value] : undefined))
const list = computed(() => Object.values(family.value.places).filter(p => p.count).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)))

const groups = computed(() => {
  const p = place.value
  if (!p) return []
  const named = (ids: readonly string[]) => ids.map(id => family.value.people[id as PersonId]).filter((x): x is Person => !!x)
  return [
    { title: 'Born here', people: named(p.born) },
    { title: 'Lived here', people: named(p.lived.filter(id => !p.born.includes(id))) },
    { title: 'Died here', people: named(p.died) },
    { title: 'Buried here', people: named(p.buried) }
  ].filter(g => g.people.length)
})
// Births and deaths are already in the lists above.
const happened = computed(() => (place.value?.events ?? []).map(i => family.value.events[i]).filter((e): e is FamilyEvent => !!e && e.kind !== 'birth' && e.kind !== 'death'))

function select(id: string, fly = false) {
  ui.placeId.value = id
  side.value?.scrollTo({ top: 0 })
  if (id && fly) map.value?.flyTo(id)
}

// A place picked elsewhere (a tag on the timeline): the map flies to it once it is on screen.
watch(() => ui.placeFly.value, () => ui.placeId.value && map.value?.flyTo(ui.placeId.value), { flush: 'post' })
onMounted(() => {
  if (ui.placeId.value) requestAnimationFrame(() => map.value?.flyTo(ui.placeId.value))
})
</script>
