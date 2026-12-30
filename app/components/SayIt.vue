<template>
  <ul
    v-if="words.length"
    class="grid gap-1 font-serif text-read-sm"
    aria-label="How to say it"
    data-say
  >
    <li
      v-for="w in words"
      :key="w.word"
      class="flex flex-wrap items-center gap-x-2 gap-y-1"
    >
      <span class="text-dim">
        <template v-if="words.length > 1 || named">{{ w.word }}: </template><i class="text-body">{{ w.say }}</i>
      </span>
      <SayVoices :word="w" />
    </li>
  </ul>
</template>

<script setup lang="ts">
// How to say a hard name, place or old word: the guide, and a button for each voice that reads it
// in its own language. The words and the clips are the research folder's (site/say.mjs there).
const props = defineProps<{
  /** Ids in the family's `say`. */
  ids?: string[]
  /** Print the word itself even when there is only one: the title over it says something else. */
  named?: boolean
}>()

const family = useLoadedFamily()
const clip = useSayClip()

const words = computed(() => sayWords(props.ids, family.value))

// Fetched when the card opens, so a tap plays at once: a phone lets a page make a sound only
// in answer to the tap itself.
watch(words, all => clip.ready(all.flatMap(w => w.voices.map(v => v.src))), { immediate: true })
</script>
