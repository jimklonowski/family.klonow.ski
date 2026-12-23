<template>
  <div>
    <div class="flex flex-wrap gap-1.5">
      <button
        v-for="e in EDITIONS"
        :key="e.edition"
        type="button"
        class="tui-btn"
        :class="{ 'tui-btn-accent': e.edition === 'summary' }"
        :disabled="!!pdf.making.value"
        :title="e.title"
        @click="pdf.make(e.edition)"
      >
        <UIcon
          :name="pdf.making.value === e.edition ? 'i-lucide-loader-circle' : 'i-lucide-download'"
          class="size-3.5"
          :class="{ 'animate-spin': pdf.making.value === e.edition }"
        />
        {{ e.label }}
      </button>
    </div>

    <!-- What is happening, said aloud too: a whole book with its pictures takes a few seconds. -->
    <p
      class="mt-2 text-small"
      :class="pdf.problem.value ? 'text-danger' : 'text-dim'"
      role="status"
    >
      <template v-if="pdf.making.value">
        {{ pdf.progress.value }}
      </template>
      <template v-else-if="pdf.problem.value">
        {{ pdf.problem.value }}
      </template>
      <template v-else-if="made">
        <span class="text-muted">Made:</span> {{ made.name }}
        <span class="ml-1 inline-flex gap-3">
          <button
            type="button"
            class="tap cursor-pointer text-accent underline underline-offset-2"
            @click="pdf.save(made)"
          >save again</button>
          <button
            v-if="pdf.canShare(made)"
            type="button"
            class="tap cursor-pointer text-accent underline underline-offset-2"
            @click="pdf.share(made)"
          >share</button>
        </span>
      </template>
      <template v-else>
        {{ hint }}
      </template>
    </p>

    <!-- How current the copy on this device is, and the way to what changed. -->
    <p
      v-if="family.updates?.length && !pdf.making.value"
      class="mt-1.5 text-small text-dim"
    >
      <template v-if="missing.length && mark">
        <b class="font-medium text-hi">{{ missing.length }} {{ missing.length === 1 ? 'change' : 'changes' }}</b>
        since the PDF made here on {{ formatDay(mark.made, true) }}.
      </template>
      <template v-else>
        Last updated {{ family.updated }}.
      </template>
      <NuxtLink
        v-if="route.path !== '/updates'"
        to="/updates"
        class="tap text-accent underline underline-offset-2"
      >What changed</NuxtLink>
    </p>
  </div>
</template>

<script setup lang="ts">
// The family history as a PDF to keep or print: the summary alone, or the whole site as a book.
// Made on the reader's own device, with the name of whoever the tree is read as (SiblingToggle).
defineProps<{
  /** Shown under the buttons until one is pressed. */
  hint?: string
}>()

const EDITIONS = [
  { edition: 'summary', label: 'Summary PDF', title: 'The cover, the written summary and the tree: about eight pages' },
  { edition: 'book', label: 'Whole book PDF', title: 'Everything: the summary, the tree, every person, the timeline, the places and the documents' }
] as const

const family = useLoadedFamily()
const route = useRoute()
const pdf = usePdf()
const made = computed(() => pdf.made.value)
const { mark, missing } = usePdfMark()
</script>
