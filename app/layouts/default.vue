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
      <PersonSearch
        v-if="family"
        class="w-full md:max-w-sm"
      />
      <template #actions>
        <KeepMenu v-if="family" />
      </template>
    </SuiteHeader>

    <div class="relative flex min-h-0 flex-1">
      <main class="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <!-- The data is fetched in the browser (useFamily), so the first paint has none yet. -->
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
  </div>
</template>

<script setup lang="ts">
// Every page but /unlock: the suite's header with the six sections, the person search and the
// download button, the person panel beside (or over) the page, and the document viewer.
const NAV = [
  { label: 'Tree', to: '/' },
  { label: 'Artifacts', to: '/artifacts' },
  { label: 'Timeline', to: '/timeline' },
  { label: 'Places', to: '/places' },
  { label: 'Summary', to: '/summary' },
  { label: 'Tasks', to: '/tasks' }
]

const { data: family, error, refresh } = useFamily()
const ui = useFamilyUi()

useHead({ title: () => (family.value ? `${family.value.title} · family.klonow.ski` : 'family.klonow.ski') })

// Escape closes the panel (the document viewer, a modal, takes the key first when it is open).
useEventListener('keydown', (e: KeyboardEvent) => {
  if (e.key === 'Escape' && ui.artifactIndex.value < 0 && ui.personId.value) ui.closePerson()
})
</script>
