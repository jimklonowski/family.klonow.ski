<template>
  <li
    ref="row"
    class="flex items-center gap-x-3 py-2"
  >
    <!-- Side by side; on a phone the guide drops under a long word. -->
    <span class="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 font-serif text-read-sm">
      <b class="font-semibold text-hi sm:w-44 sm:shrink-0">{{ word.word }}</b>
      <i class="text-body">{{ word.say }}</i>
    </span>
    <span
      v-if="lang"
      class="tui-label shrink-0 max-sm:hidden"
    >{{ word.lang }}</span>
    <SayVoices
      :word="word"
      class="shrink-0"
    />
  </li>
</template>

<script setup lang="ts">
// One word of the Glossary's "how to say it" list: the word, the guide for an English reader,
// and its voices. A long list, so a word's clips are fetched when it scrolls into sight and not
// all at once when the page opens.
const props = defineProps<{
  word: SayLine
  /** Name the language: for a list of several. */
  lang?: boolean
}>()

const clip = useSayClip()
const row = useTemplateRef<HTMLElement>('row')

const { stop } = useIntersectionObserver(row, (entries) => {
  if (!entries.some(e => e.isIntersecting)) return
  clip.ready(props.word.voices.map(v => v.src))
  stop()
}, { rootMargin: '300px' })
</script>
