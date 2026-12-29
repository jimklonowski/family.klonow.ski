<template>
  <UContainer class="py-6">
    <header class="max-w-3xl">
      <h1 class="font-serif text-big leading-tight font-semibold text-hi">
        Updates
      </h1>
      <p class="read mt-1.5 text-dim">
        What has been added and what has been corrected, newest first. A PDF holds the family history as it was on the day it was made, so a copy made before a change does not have it.
      </p>
    </header>

    <section class="mt-5 max-w-3xl border border-line bg-raised px-3.5 py-3">
      <TuiHeader
        :label="missing.length ? 'Your copy is behind' : 'Keep a copy'"
        as="h2"
        fill
      />
      <PdfDownload
        class="mt-2.5"
        hint="A PDF to save, print or send. It is made on this device."
      />
    </section>

    <p
      v-if="!updates.length"
      class="read mt-8 text-dim"
    >
      Nothing has been recorded here yet.
    </p>

    <template v-else>
      <TuiTabs
        v-model="kind"
        :items="kinds"
        cols="grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
        class="mt-6"
      />
      <p class="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-small text-dim">
        <span>Open a title to read it.</span>
        <button
          type="button"
          class="tap cursor-pointer text-accent underline underline-offset-2"
          @click="openAll(!allOpen)"
        >
          {{ allOpen ? 'Close them all' : 'Open them all' }}
        </button>
      </p>

      <!-- A day at a time, newest first, each change shut to its title: a page of every entry
           in full was too long to find anything in. An entry's words and pictures are made when
           it is opened. `id` is where a search result leads (`?at=<id>`: useArriveAt, below). -->
      <section
        v-for="day in days"
        :key="day.date"
        class="mt-7 max-w-3xl"
      >
        <h2 class="flex items-baseline gap-2.5 border-t-2 border-hi pt-2 font-serif text-title leading-tight font-semibold text-hi">
          {{ formatDay(day.date) }}
          <span class="text-meta font-normal text-muted">{{ day.entries.length }} {{ day.entries.length === 1 ? 'change' : 'changes' }}</span>
        </h2>
        <ul class="mt-1 divide-y divide-line-soft">
          <li
            v-for="u in day.entries"
            :id="u.id"
            :key="u.id"
          >
            <details
              class="group"
              :open="opened.has(u.id)"
              @toggle="setOpen(u.id, ($event.target as HTMLDetailsElement).open)"
            >
              <summary class="tap flex cursor-pointer list-none gap-2 py-2.5 select-none [&::-webkit-details-marker]:hidden">
                <UIcon
                  name="i-lucide-chevron-right"
                  class="mt-1 size-4 shrink-0 text-muted transition-transform group-open:rotate-90"
                />
                <span class="min-w-0">
                  <span class="block font-serif text-read-sm leading-snug font-semibold text-hi">{{ u.title }}</span>
                  <span class="mt-1 flex flex-wrap gap-1.5">
                    <span class="tui-label border border-line px-1.5 py-px">{{ u.kindLabel }}</span>
                    <span
                      v-if="missingIds.has(u.id)"
                      class="tui-label border border-accent px-1.5 py-px text-accent"
                    >Not in your PDF</span>
                  </span>
                </span>
              </summary>
              <div
                v-if="opened.has(u.id)"
                class="pb-4 pl-6"
              >
                <div class="read read-sm">
                  <FamilyRich :text="u.text" />
                </div>
                <FamilyTags
                  :people="u.people"
                  class="mt-3"
                />
                <div
                  v-if="documents(u).shown.length"
                  class="mt-3 flex flex-wrap items-end gap-2"
                >
                  <button
                    v-for="a in documents(u).shown"
                    :key="a.i"
                    type="button"
                    class="block w-20 border border-line bg-raised transition-colors hover:border-line-accent sm:w-24"
                    :title="a.title"
                    @click="ui.openArtifact(a.i)"
                  >
                    <img
                      loading="lazy"
                      decoding="async"
                      :src="artifactThumb(a)"
                      :alt="a.title"
                      class="block aspect-3/4 w-full object-cover object-top"
                    >
                  </button>
                  <NuxtLink
                    v-if="documents(u).more"
                    to="/artifacts"
                    class="tap self-center text-small text-accent underline underline-offset-2"
                  >and {{ documents(u).more }} more, under Artifacts</NuxtLink>
                </div>
              </div>
            </details>
          </li>
        </ul>
      </section>
      <p
        v-if="!days.length"
        class="read mt-6 text-dim"
      >
        Nothing of this kind yet.
      </p>
    </template>
  </UContainer>
</template>

<script setup lang="ts">
// What has changed on the site, newest first, as the research folder records it; and whether the
// PDF made on this device has it. A day at a time, each change shut to its title, with a strip to
// keep to one kind of change.
const family = useLoadedFamily()
const ui = useFamilyUi()
const { missing } = usePdfMark()

/** How many of an entry's documents to picture; the rest are a link to the library. */
const PICTURED = 6

const updates = computed(() => family.value.updates ?? [])
const missingIds = computed(() => new Set(missing.value.map(u => u.id)))
const artifactsByFile = computed(() => new Map(family.value.artifacts.map(a => [a.file, a])))

const kind = ref('all')
const kinds = computed(() => updateKinds(updates.value))
const days = computed(() => updatesByDay(updates.value, kind.value))

/** The entries the reader has open. A new set each time, so what reads it is told. */
const opened = ref(new Set<string>())
function setOpen(id: string, open: boolean) {
  if (opened.value.has(id) === open) return
  const next = new Set(opened.value)
  if (open) next.add(id)
  else next.delete(id)
  opened.value = next
}
const inView = computed(() => days.value.flatMap(d => d.entries.map(u => u.id)))
const allOpen = computed(() => inView.value.length > 0 && inView.value.every(id => opened.value.has(id)))
function openAll(open: boolean) {
  opened.value = new Set(open ? inView.value : [])
}

// A search result leads to one entry: whatever kind it is, and open.
useArriveAt((id) => {
  kind.value = 'all'
  setOpen(id, true)
})

function documents(u: FamilyUpdate) {
  const all = u.files.map(f => artifactsByFile.value.get(f)).filter((a): a is Artifact => !!a)
  return { shown: all.slice(0, PICTURED), more: Math.max(0, all.length - PICTURED) }
}
</script>
