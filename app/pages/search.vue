<template>
  <UContainer class="py-6">
    <div class="mx-auto max-w-3xl">
      <header>
        <h1 class="font-serif text-big leading-tight font-semibold text-hi">
          Search
        </h1>
        <p class="read mt-1.5 text-dim">
          Every word on the site: the people and their stories, the documents and what each one says, the timeline, the places, the notes.
        </p>
      </header>

      <UInput
        v-model="term"
        icon="i-lucide-search"
        size="lg"
        placeholder="A name, a place, a year, a word in a document"
        aria-label="Search"
        autocomplete="off"
        :autofocus="!term"
        class="mt-5 w-full"
        :ui="{ base: 'h-11' }"
      />

      <template v-if="hits.length">
        <TuiToggle
          v-model="kind"
          :options="kinds"
          class="mt-4 flex-wrap gap-x-4 gap-y-1 text-small"
          button-class="tap"
        />
        <section
          v-for="group in groups"
          :key="group.kind"
          class="mt-6"
        >
          <TuiHeader
            :label="group.label"
            as="h2"
            fill
          >
            {{ group.hits.length }}
          </TuiHeader>
          <ul class="mt-2.5 space-y-2">
            <li
              v-for="hit in group.shown"
              :key="hit.entry.id"
            >
              <SearchResult
                :hit="hit"
                @click="open(hit, hits)"
              />
            </li>
          </ul>
          <button
            v-if="group.shown.length < group.hits.length"
            type="button"
            class="tui-btn mt-2.5"
            @click="kind = group.kind"
          >
            All {{ group.hits.length }} ›
          </button>
        </section>
      </template>

      <p
        v-else-if="asked"
        class="read mt-6 text-dim"
      >
        Nothing found for “{{ term.trim() }}”. Try fewer words, another spelling, or the start of a word.
      </p>
      <ul
        v-else
        class="read read-sm mt-6 list-disc space-y-1.5 pl-5 text-dim"
      >
        <li>A word finds every word that starts with it: <i>bapt</i> finds baptism, baptized and Baptist.</li>
        <li>With several words, all of them have to be there, in any order.</li>
        <li>Words in "double quotes" have to stand together, as typed.</li>
        <li>Accents and capital letters do not matter.</li>
      </ul>
    </div>
  </UContainer>
</template>

<script setup lang="ts">
// Everything a search finds, by kind, each result with the words around the find. The header's
// field shows the best few; this page has them all. The query is in the address (`?q=`), so the
// way back from a result returns to the same list.
type Shown = SearchKind | 'all'

/** How many results of each kind the page shows while it is showing every kind. */
const BRIEF = 5

const route = useRoute()
const router = useRouter()
const { find, open } = useSiteSearch()

const asQuery = (q: unknown) => (typeof q === 'string' ? q : '')

const term = ref(asQuery(route.query.q))
const kind = ref<Shown>('all')

// The address follows the field, a moment behind the typing; and the field follows the address,
// when the header's search or the Back button changes it.
watchDebounced(term, (typed) => {
  if (route.path === '/search' && typed.trim() !== asQuery(route.query.q)) router.replace({ query: { ...route.query, q: typed.trim() || undefined } })
}, { debounce: 350 })
watch(() => route.query.q, (q) => {
  if (asQuery(q) !== term.value.trim()) term.value = asQuery(q)
})

const hits = computed(() => find(term.value))
const asked = computed(() => searchTerms(term.value).length > 0)
/** Kind by kind, the kind with the best find first. */
const found = computed(() => searchGroups(hits.value))

const kinds = computed<{ label: string, value: Shown }[]>(() => [
  { label: `everything (${hits.value.length})`, value: 'all' },
  ...found.value.map(g => ({ label: `${g.label.toLowerCase()} (${g.hits.length})`, value: g.kind }))
])
// A new search may find nothing of the kind that was being looked at.
watch(found, (now) => {
  if (kind.value !== 'all' && !now.some(g => g.kind === kind.value)) kind.value = 'all'
})

const groups = computed(() => found.value
  .filter(g => kind.value === 'all' || kind.value === g.kind)
  .map(g => ({ ...g, shown: kind.value === 'all' ? g.hits.slice(0, BRIEF) : g.hits })))
</script>
