<template>
  <UContainer class="py-6">
    <div class="mx-auto max-w-3xl">
      <header>
        <h1 class="font-serif text-big leading-tight font-semibold text-hi">
          Glossary
        </h1>
        <p class="read mt-1.5 text-dim">
          The old words, trades and records the history mentions, how to say the hard names, and where the surnames come from.
        </p>
      </header>

      <p
        v-if="!tabs.length"
        class="read mt-8 text-dim"
      >
        Nothing has been written here yet.
      </p>
      <TuiTabs
        v-else
        v-model="tab"
        :items="tabs"
        cols="grid-cols-3"
        class="mt-5"
      />

      <!-- The notes: the cards behind the dotted words, shut to their titles. A note's words are
           made when it is opened. `id` is where a card's "In the glossary" leads (`?at=<id>`:
           useArriveAt, below). -->
      <template v-if="shown === 'words'">
        <TuiTabs
          v-model="kind"
          :items="kinds"
          cols="grid-cols-3 sm:grid-cols-4"
          class="mt-2"
        />
        <p class="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-small text-dim">
          <span>These are the words with a dotted line under them in the stories. Open one to read about it.</span>
          <button
            type="button"
            class="tap cursor-pointer text-accent underline underline-offset-2"
            @click="openAll(!allOpen)"
          >
            {{ allOpen ? 'Close them all' : 'Open them all' }}
          </button>
        </p>
        <ul class="mt-3 divide-y divide-line-soft border-y border-line-soft">
          <li
            v-for="n in notes"
            :id="noteAnchor(n.id)"
            :key="n.id"
          >
            <details
              class="group"
              :open="opened.has(n.id)"
              @toggle="setOpen(n.id, ($event.target as HTMLDetailsElement).open)"
            >
              <summary class="tap flex cursor-pointer list-none gap-2 py-2.5 select-none [&::-webkit-details-marker]:hidden">
                <UIcon
                  name="i-lucide-chevron-right"
                  class="mt-1 size-4 shrink-0 text-muted transition-transform group-open:rotate-90"
                />
                <span class="min-w-0 flex-1">
                  <span class="font-serif text-read-sm leading-snug font-semibold text-hi">{{ n.title }}</span>
                  <span
                    v-if="n.also"
                    class="ml-2 font-serif text-read-sm text-muted italic"
                  >{{ n.also }}</span>
                </span>
                <span
                  v-if="kind === 'all'"
                  class="tui-label mt-0.5 shrink-0 self-start border border-line px-1.5 py-px"
                >{{ n.label }}</span>
              </summary>
              <NoteCard
                v-if="opened.has(n.id)"
                :note="n"
                untitled
                class="pb-4 pl-6"
              />
            </details>
          </li>
        </ul>
      </template>

      <!-- How to say the hard words: people's names, then places, then the old words. -->
      <template v-else-if="shown === 'say'">
        <TuiTabs
          v-model="lang"
          :items="langs"
          :cols="langs.length > 3 ? 'grid-cols-3 sm:grid-cols-5' : 'grid-cols-3'"
          class="mt-2"
        />
        <p class="mt-3 text-small text-dim">
          Each guide is written for an English reader, with the stressed part in capitals. Press a voice to hear the word in its own language.
        </p>
        <section
          v-for="g in said"
          :key="g.of"
          class="mt-6"
        >
          <h2 class="flex items-baseline gap-2.5 border-t-2 border-hi pt-2 font-serif text-title leading-tight font-semibold text-hi">
            {{ g.title }}
            <span class="text-meta font-normal text-muted">{{ g.words.length }}</span>
          </h2>
          <ul class="mt-1 divide-y divide-line-soft">
            <SayRow
              v-for="w in g.words"
              :key="w.id"
              :word="w"
              :lang="lang === 'all'"
            />
          </ul>
        </section>
      </template>

      <!-- Where the surnames come from: what a person's panel says under "The name". -->
      <template v-else-if="shown === 'surnames'">
        <p class="mt-3 text-small text-dim">
          What each surname in the tree meant and where it comes from.
        </p>
        <ul class="mt-3 divide-y divide-line-soft border-y border-line-soft">
          <li
            v-for="o in origins"
            :key="o.id"
            class="py-3.5"
          >
            <h2 class="font-serif text-title leading-snug font-semibold text-hi">
              {{ o.surnames.join(', ') }}<span
                v-if="o.more"
                class="font-normal text-dim"
              > and {{ o.more }} more</span>
            </h2>
            <p class="mt-0.5 text-meta text-muted">
              {{ o.people }} {{ o.people === 1 ? 'person' : 'people' }} in the tree
            </p>
            <ul
              v-if="o.say.length"
              class="mt-1"
            >
              <SayRow
                v-for="w in o.say"
                :key="w.id"
                :word="w"
                lang
              />
            </ul>
            <div class="read read-sm mt-1.5">
              <FamilyRich :text="o.text" />
            </div>
          </li>
        </ul>
      </template>
    </div>
  </UContainer>
</template>

<script setup lang="ts">
// Everything the cards over the prose explain, in one place: the notes behind the dotted words,
// how to say the hard names, and where the surnames come from. On the other pages each is met
// one at a time, where the prose happens to mention it. The words are the research folder's.
type Tab = 'words' | 'say' | 'surnames'

const family = useLoadedFamily()
const route = useRoute()
const router = useRouter()

const origins = computed(() => surnameOrigins(family.value))
const sayCount = computed(() => Object.keys(family.value.say ?? {}).length)
const noteCount = computed(() => Object.keys(family.value.notes ?? {}).length)

/** A tab for each list the data has. Data built before one of them was written leaves it out. */
const tabs = computed(() => ([
  { label: 'Words', value: 'words', count: noteCount.value },
  { label: 'Say it', value: 'say', count: sayCount.value },
  { label: 'Surnames', value: 'surnames', count: origins.value.length }
] satisfies { label: string, value: Tab, count: number }[]).filter(t => t.count))

// The tab is in the address (`?tab=say`), so a link can lead to one and a reload keeps it.
const asTab = (v: unknown): Tab => (v === 'say' || v === 'surnames' ? v : 'words')
const tab = ref<Tab>(asTab(route.query.tab))
watch(tab, (value) => {
  if (asTab(route.query.tab) !== value) router.replace({ query: { ...route.query, at: undefined, tab: value === 'words' ? undefined : value } })
})
watch(() => route.query.tab, (value) => {
  if (route.path === '/glossary') tab.value = asTab(value)
})
/** The tab on show: the one asked for, or the first there is when the data has none of it. */
const shown = computed<Tab | undefined>(() => (tabs.value.some(t => t.value === tab.value) ? tab.value : tabs.value[0]?.value))

// ---- the notes
const kind = ref('all')
const kinds = computed(() => noteKinds(family.value))
const notes = computed(() => notesShown(family.value, kind.value))

/** The notes the reader has open. A new set each time, so what reads it is told. */
const opened = ref(new Set<string>())
function setOpen(id: string, open: boolean) {
  if (opened.value.has(id) === open) return
  const next = new Set(opened.value)
  if (open) next.add(id)
  else next.delete(id)
  opened.value = next
}
const allOpen = computed(() => notes.value.length > 0 && notes.value.every(n => opened.value.has(n.id)))
function openAll(open: boolean) {
  opened.value = new Set(open ? notes.value.map(n => n.id) : [])
}

// A card's "In the glossary" leads to its note: whatever kind it is, and open.
useArriveAt((anchor) => {
  const note = noteAt(family.value, anchor)
  if (!note) return
  tab.value = 'words'
  kind.value = 'all'
  setOpen(note.id, true)
})

// ---- how to say it
const lang = ref('all')
const langs = computed(() => sayLanguages(family.value))
const said = computed(() => saidGroups(family.value, lang.value))
</script>
