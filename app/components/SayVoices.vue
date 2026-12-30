<template>
  <span class="flex gap-1">
    <button
      v-for="v in word.voices"
      :key="v.src"
      type="button"
      class="tap inline-flex items-center gap-1 border border-line px-1.5 py-px text-label text-muted transition-colors hover:border-accent hover:text-accent"
      :class="{ 'border-accent text-accent': clip.playing.value === v.src }"
      :aria-label="`Hear ${word.word} in ${word.lang}, ${v.who}'s voice`"
      :title="`Hear it in ${word.lang}`"
      @click.stop="clip.play(v.src)"
    >
      <UIcon
        :name="clip.failed.value === v.src ? 'i-lucide-volume-x' : 'i-lucide-volume-2'"
        class="size-3"
      />
      {{ v.who }}
    </button>
  </span>
</template>

<script setup lang="ts">
// The buttons that read one word aloud, a voice each: on a card (SayIt) and in the Glossary's
// list (SayRow). Whoever shows them fetches the clips first (`useSayClip().ready`), so a tap
// plays at once: a phone lets a page make a sound only in answer to the tap itself.
defineProps<{ word: SayLine }>()

const clip = useSayClip()
</script>
