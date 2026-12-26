<template>
  <div data-note-kind="note">
    <h3 class="font-serif text-title leading-snug font-semibold text-hi">
      {{ note.title }}
    </h3>
    <p
      v-if="note.also"
      class="font-serif text-read-sm text-muted italic"
    >
      {{ note.also }}
    </p>
    <SayIt
      :ids="note.say"
      named
      class="mt-1.5"
    />
    <div class="read read-sm mt-1.5">
      <FamilyRich
        :text="note.text"
        :skip="[`note:${note.id}`]"
      />
    </div>
    <a
      v-if="note.more"
      :href="note.more.url"
      target="_blank"
      rel="noopener noreferrer"
      class="tui-btn mt-2.5 inline-flex items-center gap-1.5"
    >
      {{ note.more.label }}
      <UIcon
        name="i-lucide-arrow-up-right"
        class="size-3"
      />
    </a>
  </div>
</template>

<script setup lang="ts">
// The card behind a dotted word: what an old word, trade, company or kind of record was. The
// words are the research folder's (site/notes.mjs there); its text is prose like a story's, so it
// can name people and hold dotted words of its own.
defineProps<{ note: Note }>()
</script>
