<template>
  <UInputMenu
    v-model="picked"
    v-model:search-term="term"
    :items="rows"
    ignore-filter
    placeholder="Search the family"
    icon="i-lucide-search"
    size="lg"
    :ui="{
      base: 'h-10',
      content: 'max-h-[min(70dvh,30rem)]',
      item: 'items-start',
      itemLabel: 'font-serif text-read-sm whitespace-normal!',
      itemDescription: 'line-clamp-2 font-serif text-read-sm whitespace-normal!'
    }"
    aria-label="Search people, documents and stories"
    autocomplete="off"
    @update:model-value="pick"
  >
    <template #item-leading="{ item, ui }">
      <SearchIcon
        v-if="item.hit"
        :kind="item.hit.entry.kind"
        :class="ui.itemLeadingIcon({ class: 'mt-0.5' })"
      />
      <UIcon
        v-else-if="item.icon"
        :name="item.icon"
        :class="ui.itemLeadingIcon()"
      />
    </template>
    <template #item-label="{ item }">
      <SearchMarks
        v-if="item.hit"
        :parts="item.hit.title"
      />
      <template v-else>
        {{ item.label }}
      </template>
    </template>
    <template #item-description="{ item }">
      <template v-if="item.hit">
        <span
          v-if="item.hit.where"
          class="tui-label mr-1.5"
        >{{ item.hit.where }}</span><SearchMarks :parts="item.hit.snippet" />
      </template>
      <template v-else>
        {{ item.description }}
      </template>
    </template>
    <template #empty>
      Nothing found. Try fewer words, or the start of one.
    </template>
  </UInputMenu>
</template>

<script setup lang="ts">
// The header's field: type a name, a place or any word, and the best of what the site holds is
// listed under it, by kind (people, documents, the timeline, places, notes), the kind with the
// best find first: Enter opens the first row. Pick one and it opens; the last row goes to the
// Search page, which lists everything found. Empty, it lists the people, as a way in.
interface Row {
  label: string
  type?: 'label' | 'item'
  icon?: string
  description?: string
  /** A person from the list the empty field shows. */
  person?: PersonId
  /** A result, and the results it was among: a document's Previous and Next stay within them. */
  hit?: SearchHit
  among?: SearchHit[]
  /** The row that goes to the Search page, with this query. */
  query?: string
}

/** How many results of a kind the list under the field shows; the Search page has the rest. */
const SHOWN: Record<SearchKind, number> = { person: 4, document: 5, event: 3, place: 2, note: 2, chapter: 2, update: 2, task: 2 }

const family = useLoadedFamily()
const { find, open, openPerson } = useSiteSearch()

const picked = ref<Row>()
const term = ref('')

const rows = computed<Row[]>(() => {
  const query = term.value.trim()
  const hits = find(query, { snippet: 96 })
  if (!hits.length) {
    // Something was asked and nothing has it: the list says so. One letter is not yet a search:
    // it narrows the people to the names that start with it.
    if (searchTerms(query).length) return []
    const start = fold(query)
    return Object.values(family.value.people)
      .sort((a, b) => a.n - b.n)
      .filter(p => !start || fold(p.name).split(/\s+/).some(word => word.startsWith(start)))
      .map(p => ({ label: p.name, description: [shortRelation(p), p.years].filter(Boolean).join(' · '), person: p.id }))
  }

  const out: Row[] = []
  for (const { kind, label, hits: of } of searchGroups(hits)) {
    out.push({ type: 'label', label: of.length > SHOWN[kind] ? `${label} · ${SHOWN[kind]} of ${of.length}` : label })
    for (const hit of of.slice(0, SHOWN[kind])) out.push({ label: hit.entry.title, hit, among: hits })
  }
  out.push({ label: hits.length === 1 ? 'Open the Search page' : `All ${hits.length} results`, icon: 'i-lucide-arrow-right', query })
  return out
})

async function pick(row: Row | undefined) {
  if (!row) return
  if (row.hit) await open(row.hit, row.among)
  else if (row.person) openPerson(row.person)
  else if (row.query) await navigateTo({ path: '/search', query: { q: row.query } })
  // The field is for finding, not for showing what is open: empty it for the next search.
  await nextTick()
  picked.value = undefined
}
</script>
