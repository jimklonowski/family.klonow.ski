<template>
  <UModal
    v-model:open="open"
    fullscreen
    :title="a?.title ?? 'Document'"
    :description="a ? `${a.kind}${a.year ? ` · ${a.year}` : ''}` : ''"
    :ui="{ content: 'bg-pupil' }"
  >
    <template #content>
      <div
        v-if="a"
        class="grid size-full grid-rows-[58%_42%] md:grid-cols-[1fr_24rem] md:grid-rows-1"
        :class="kinClass(a.line)"
      >
        <!-- A new one for each document, so the zoom and what has been fetched start over. -->
        <ArtifactPicture
          :key="a.src"
          :artifact="a"
          @step="ui.stepArtifact($event)"
        />

        <aside
          ref="panel"
          class="relative min-h-0 overflow-y-auto border-line bg-raised px-5 pt-5 max-md:border-t md:border-l"
        >
          <CopyLink
            :to="addressLink({ artifact: a })"
            what="this document"
            bare
            class="absolute top-3 right-12"
          />
          <UButton
            icon="i-lucide-x"
            color="neutral"
            variant="ghost"
            class="absolute top-3 right-3"
            aria-label="Close"
            @click="open = false"
          />
          <p class="tui-label pr-18">
            {{ a.kind }}<template v-if="a.year">
              · {{ a.year }}
            </template>
          </p>
          <h2 class="mt-1.5 pr-18 font-serif text-figure leading-tight font-semibold text-hi">
            {{ a.title }}
          </h2>
          <p
            v-if="a.caption"
            class="read read-sm mt-3"
          >
            <FamilyRich
              :text="a.caption"
              inline
            />
          </p>
          <div
            v-if="a.look"
            class="kin-border mt-3 border-l-3 bg-bg px-3 py-2"
          >
            <p class="tui-label mb-1">
              What to look for
            </p>
            <p class="read read-sm">
              <FamilyRich
                :text="a.look"
                inline
              />
            </p>
          </div>
          <FamilyTags
            :people="a.people"
            class="mt-3"
          />
          <ArtifactTranscript
            :artifact="a"
            class="mt-4"
          />
          <ArtifactOrigin
            :artifact="a"
            class="mt-5"
          />
          <!-- Stays in reach at the foot of the panel, however long the words above it are. -->
          <nav class="sticky bottom-0 -mx-5 mt-5 flex items-center gap-1.5 border-t border-line bg-raised px-5 py-3">
            <button
              type="button"
              class="tui-btn"
              @click="ui.stepArtifact(-1)"
            >
              ‹ Previous
            </button>
            <button
              type="button"
              class="tui-btn"
              @click="ui.stepArtifact(1)"
            >
              Next ›
            </button>
            <!-- Where this one stands among those being stepped through. -->
            <span
              v-if="place.of > 1"
              class="ml-auto text-meta text-muted"
            >{{ place.at }} of {{ place.of }}</span>
          </nav>
        </aside>
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
// One document at full screen: the image, what it is, what to look for in it, and who it is
// about. Opens from the Artifacts page and from a person's documents. Arrow keys, the buttons and
// a swipe over the picture step through: from the Artifacts page, through the documents its line
// and kind left. The open document is in the address (useAddress), so Back closes the viewer and
// the link button beside Close copies a link that opens it.
const family = useLoadedFamily()
const ui = useFamilyUi()

const a = computed(() => family.value.artifacts[ui.artifactIndex.value])
const place = computed(() => ui.artifactPlace.value)
const panel = useTemplateRef<HTMLElement>('panel')

const open = computed({
  get: () => ui.artifactIndex.value >= 0,
  set: (value) => {
    if (!value) ui.closeArtifact()
  }
})

watch(() => ui.artifactIndex.value, () => {
  // The next document's words start at their title, not where the last one's were left.
  panel.value?.scrollTo({ top: 0 })
})

useEventListener('keydown', (e: KeyboardEvent) => {
  if (!open.value) return
  if (e.key === 'ArrowRight') ui.stepArtifact(1)
  if (e.key === 'ArrowLeft') ui.stepArtifact(-1)
})
</script>
