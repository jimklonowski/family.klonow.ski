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

    <!-- Nuxt UI's changelog: a dated entry per change, down a rule. Its moving beam is off: it
         follows the window's scroll, and here the page scrolls inside its own box. -->
    <UChangelogVersions
      v-else
      :versions="versions"
      :indicator-motion="false"
      class="mt-9"
      :ui="{ container: 'gap-y-9 sm:gap-y-10 lg:gap-y-11', indicator: 'bg-line' }"
    >
      <template #date="{ version }">
        {{ formatDay(String(version.date), true) }}
      </template>
      <template #badge="{ version }">
        <span class="tui-label border border-line px-1.5 py-px">{{ entry(version).kindLabel }}</span>
        <span
          v-if="isMissing(version)"
          class="tui-label border border-accent px-1.5 py-px text-accent"
        >Not in your PDF</span>
      </template>
      <template #body="{ version }">
        <div class="read read-sm mt-2">
          <FamilyRich :text="entry(version).text" />
        </div>
        <FamilyTags
          :people="entry(version).people"
          class="mt-3"
        />
        <div
          v-if="documents(version).shown.length"
          class="mt-3 flex flex-wrap items-end gap-2"
        >
          <button
            v-for="a in documents(version).shown"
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
            v-if="documents(version).more"
            to="/artifacts"
            class="tap self-center text-small text-accent underline underline-offset-2"
          >and {{ documents(version).more }} more, under Artifacts</NuxtLink>
        </div>
      </template>
    </UChangelogVersions>
  </UContainer>
</template>

<script setup lang="ts">
import type { ChangelogVersionProps } from '@nuxt/ui'

// What has changed on the site, newest first, as the research folder records it; and whether the
// PDF made on this device has it. Reached from the Summary and the download menu, not the nav.
const family = useLoadedFamily()
const ui = useFamilyUi()
const { missing } = usePdfMark()

/** How many of an entry's documents to picture; the rest are a link to the library. */
const PICTURED = 6

const updates = computed(() => family.value.updates ?? [])
const byId = computed(() => new Map(updates.value.map(u => [u.id, u])))
const missingIds = computed(() => new Set(missing.value.map(u => u.id)))
const artifactsByFile = computed(() => new Map(family.value.artifacts.map(a => [a.file, a])))

// Square and in the suite's type, where Nuxt UI's own entry is round and sans. The entry is set
// to the left, clear of the date column that the wide layout hangs beside it.
const ENTRY_UI = {
  container: 'mx-0 max-w-3xl lg:ms-40',
  meta: 'gap-2 mb-1.5',
  date: 'text-meta text-muted',
  title: 'font-serif text-head leading-snug font-semibold text-hi',
  indicator: 'gap-2.5',
  dot: 'my-1.5 size-3.5 rounded-none bg-bg ring-line-field',
  dotInner: 'size-1.5 rounded-none'
}

// `id` lands on the entry's <article>, and is how the slots find their update again. It is also
// where a search result leads (`?at=<id>`: useArriveAt, below).
const versions = computed<(ChangelogVersionProps & { id: string })[]>(() => updates.value.map(u => ({
  id: u.id,
  title: u.title,
  date: u.date,
  ui: { ...ENTRY_UI, dotInner: `${ENTRY_UI.dotInner} ${missingIds.value.has(u.id) ? 'bg-accent' : 'bg-muted'}` }
})))

useArriveAt()

type Version = ChangelogVersionProps & { id?: string }
const entry = (v: Version) => byId.value.get(v.id ?? '')!
const isMissing = (v: Version) => missingIds.value.has(v.id ?? '')

function documents(v: Version) {
  const all = entry(v).files.map(f => artifactsByFile.value.get(f)).filter((a): a is Artifact => !!a)
  return { shown: all.slice(0, PICTURED), more: Math.max(0, all.length - PICTURED) }
}
</script>
