<template>
  <div class="flex h-dvh flex-col">
    <!-- The window is the frame: the header on top, then the page, which scrolls inside its own
         box (the tree and the map fill that box instead of scrolling). Nothing here knows the
         header's height. -->
    <!-- On a phone the header slides away while the reader scrolls down the page, and back when
         they scroll up (useTuckedHeader): the row it sits in closes to nothing. -->
    <div
      class="grid shrink-0 transition-[grid-template-rows] duration-200 motion-reduce:transition-none"
      :class="tucked ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'"
      @focusin="showHeader()"
    >
      <div class="min-h-0 overflow-hidden">
        <SuiteHeader
          name="family"
          :nav="NAV"
          nav-inline
          :nav-id="NAV_ID"
        >
          <SiteSearch
            v-if="family"
            class="w-full md:max-w-sm"
          />
          <template #actions>
            <KeepMenu v-if="family" />
          </template>
        </SuiteHeader>
      </div>
    </div>

    <div class="relative flex min-h-0 flex-1">
      <main
        ref="page"
        class="min-h-0 min-w-0 flex-1 overflow-y-auto"
      >
        <!-- A file of another version than this build reads, or one that is not whole
             (shared/utils/dataVersion.ts): said plainly, and no page is drawn from it. -->
        <TuiDataState
          v-if="!family && trouble && !error"
          empty
          :empty-title="trouble.title"
          :empty-description="trouble.text"
        >
          <template #actions>
            <button
              type="button"
              class="tui-btn tui-btn-accent"
              @click="tryAgain()"
            >
              ⟳ TRY AGAIN
            </button>
          </template>
        </TuiDataState>
        <!-- The data is fetched in the browser (useFamilyLoad), so the first paint has none yet. -->
        <TuiDataState
          v-else-if="!family"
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
// Every page but /unlock: the suite's header with the seven sections, the search and the
// download button, the person panel beside (or over) the page, and the document viewer. The
// sections are the page list's (shared/utils/pages.ts); the tab's title is set from the same
// list, in app.vue.
const NAV = SITE_PAGES.flatMap(p => (p.nav ? [{ label: p.nav, to: p.path }] : []))

// The one place that asks for the family's data; everything else reads it (useFamily).
const { data: family } = useFamily()
const { error, trouble, refresh } = useFamilyLoad()

// A site that is behind its data needs the new pages, not the same file again.
function tryAgain() {
  if (trouble.value?.again === 'reload') window.location.reload()
  else refresh()
}
const ui = useFamilyUi()
const openNotes = useOpenNotes()

// What is open is in the address: a link opens it, Back closes it (useAddress).
useAddressSync()

const page = useTemplateRef<HTMLElement>('page')
const { tucked, show: showHeader } = useTuckedHeader(page)

// On a phone the sections are a strip that scrolls sideways, and the later ones start out of
// sight: keep the one the reader is on in the middle of it.
const NAV_ID = 'sections'
const route = useRoute()
function showSection() {
  const strip = document.getElementById(NAV_ID)
  const link = strip?.querySelector('[aria-current="page"]')
  if (!strip || !link) return
  const box = strip.getBoundingClientRect()
  const item = link.getBoundingClientRect()
  strip.scrollLeft += item.left - box.left - (box.width - item.width) / 2
}
onMounted(showSection)
watch(() => route.path, showSection, { flush: 'post' })

// Escape closes the panel (the document viewer and a note by itself, both modals, take the key
// first when one is open, and so does a card over the prose: the key shuts the card and leaves
// the panel).
useEventListener('keydown', (e: KeyboardEvent) => {
  if (e.key === 'Escape' && ui.artifactIndex.value < 0 && !ui.noteId.value && !openNotes.value && ui.personId.value) ui.closePerson()
})
</script>
