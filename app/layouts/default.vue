<template>
  <div class="flex h-dvh flex-col">
    <!-- The window is the frame: the header on top, then the page, which scrolls inside its own
         box (the tree and the map fill that box instead of scrolling). Nothing here knows the
         header's height. -->
    <SuiteHeader
      name="family"
      :nav="NAV"
      nav-inline
    >
      <SiteSearch
        v-if="family"
        class="w-full md:max-w-sm"
      />
      <template #actions>
        <KeepMenu v-if="family" />
      </template>
    </SuiteHeader>

    <div class="relative flex min-h-0 flex-1">
      <main class="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <!-- The data is fetched in the browser (useFamilyLoad), so the first paint has none yet. -->
        <TuiDataState
          v-if="!family"
          :error="error"
          :pending="!error"
          @retry="refresh()"
        />
        <slot v-else />
      </main>

      <PersonPanel
        v-if="family && ui.person.value"
        :person="ui.person.value"
      />
    </div>

    <ArtifactLightbox v-if="family" />
    <NoteModal v-if="family" />
  </div>
</template>

<script setup lang="ts">
// Every page but /unlock: the suite's header with the six sections, the search and the
// download button, the person panel beside (or over) the page, and the document viewer. The
// sections are the page list's (shared/utils/pages.ts); the tab's title is set from the same
// list, in app.vue.
const NAV = SITE_PAGES.flatMap(p => (p.nav ? [{ label: p.nav, to: p.path }] : []))

// The one place that asks for the family's data; everything else reads it (useFamily).
const { data: family } = useFamily()
const { error, refresh } = useFamilyLoad()
const ui = useFamilyUi()
const openNotes = useOpenNotes()

// Escape closes the panel (the document viewer and a note by itself, both modals, take the key
// first when one is open, and so does a card over the prose: the key shuts the card and leaves
// the panel).
useEventListener('keydown', (e: KeyboardEvent) => {
  if (e.key === 'Escape' && ui.artifactIndex.value < 0 && !ui.noteId.value && !openNotes.value && ui.personId.value) ui.closePerson()
})
</script>
