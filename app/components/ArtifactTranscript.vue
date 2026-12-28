<template>
  <details
    v-if="t"
    class="border border-line bg-bg px-3 py-2"
    :open="ui.transcriptOpen.value"
    @toggle="ui.transcriptOpen.value = ($event.target as HTMLDetailsElement).open"
  >
    <summary class="tui-label cursor-pointer select-none">
      Transcription{{ t.english ? ` and translation · ${t.language}` : '' }}
    </summary>
    <p class="read read-sm mt-2 text-muted italic">
      {{ t.covers }}
    </p>
    <template v-if="t.english">
      <h3 class="tui-label mt-3">
        In English
      </h3>
      <p class="read read-sm mt-1 wrap-anywhere whitespace-pre-line">
        {{ t.english }}
      </p>
      <h3 class="tui-label mt-4">
        As written
      </h3>
    </template>
    <p
      class="read read-sm mt-1.5 wrap-anywhere whitespace-pre-line"
      :class="t.english && 'text-dim'"
    >
      {{ t.text }}
    </p>
    <template v-if="t.doubts?.length">
      <h3 class="tui-label mt-4">
        Doubtful readings
      </h3>
      <ul class="read read-sm mt-1 list-disc space-y-1 pl-4 text-dim">
        <li
          v-for="(d, i) in t.doubts"
          :key="i"
        >
          {{ d }}
        </li>
      </ul>
    </template>
    <p class="mt-3 text-meta text-muted">
      [square brackets] are not on the page; [?] marks a doubtful reading.
    </p>
  </details>
</template>

<script setup lang="ts">
// The words of a document, folded away under its caption until they are asked for. Plain text, as
// the research folder's transcripts hold it: line for line, with nothing in it to link or mark up.
// Once open it stays open from one document to the next.
const props = defineProps<{ artifact: Artifact }>()

const ui = useFamilyUi()
const t = computed(() => props.artifact.transcript)
</script>
