<template>
  <div data-note-kind="note">
    <template v-if="!untitled">
      <h3 class="font-serif text-title leading-snug font-semibold text-hi">
        {{ note.title }}
      </h3>
      <p
        v-if="note.also"
        class="font-serif text-read-sm text-muted italic"
      >
        {{ note.also }}
      </p>
    </template>
    <SayIt
      :ids="note.say"
      named
      :class="{ 'mt-1.5': !untitled }"
    />
    <div
      class="read read-sm"
      :class="{ 'mt-1.5': !untitled || note.say?.length }"
    >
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
    <!-- From a card over the prose to the whole list. A button and not a link: the panel or the
         viewer the card is in would cover the page it goes to, so they are shut on the way. -->
    <p
      v-if="!untitled"
      class="mt-2.5"
    >
      <button
        type="button"
        class="tap cursor-pointer text-meta text-accent underline underline-offset-2"
        @click="ui.leaveTo({ path: '/glossary', query: { at: noteAnchor(note.id) } })"
      >
        In the glossary ›
      </button>
    </p>
  </div>
</template>

<script setup lang="ts">
// The card behind a dotted word: what an old word, trade, company or kind of record was. The
// words are the research folder's (site/notes.mjs there); its text is prose like a story's, so it
// can name people and hold dotted words of its own.
defineProps<{
  note: Note
  /** Leave out the title and the way to the Glossary: for the Glossary's own list, which has both. */
  untitled?: boolean
}>()

const ui = useFamilyUi()
</script>
