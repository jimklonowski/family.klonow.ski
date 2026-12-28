<template>
  <UModal
    v-model:open="open"
    :title="note?.title ?? 'Note'"
    :description="note?.label ?? ''"
  >
    <template #content>
      <div
        v-if="note"
        class="relative max-h-[80dvh] overflow-y-auto px-5 py-5"
      >
        <UButton
          icon="i-lucide-x"
          color="neutral"
          variant="ghost"
          class="absolute top-3 right-3"
          aria-label="Close"
          @click="open = false"
        />
        <p class="tui-label mb-1.5 pr-8">
          {{ note.label }}
        </p>
        <NoteCard
          :note="note"
          class="pr-6"
        />
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
// A note by itself: the card that opens over a dotted word in the prose, for when the search
// found the note and there is no prose around it.
const family = useLoadedFamily()
const ui = useFamilyUi()

const note = computed(() => (ui.noteId.value ? family.value.notes?.[ui.noteId.value] : undefined))

const open = computed({
  get: () => !!note.value,
  set: (value) => {
    if (!value) ui.noteId.value = ''
  }
})
</script>
