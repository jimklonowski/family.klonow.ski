<template>
  <!-- `--tap-*`: these sit inside a line of prose, often one after another, so the tap area
       reaches a little above and below and not into the next one. -->
  <button
    type="button"
    class="tap inline-flex max-w-full items-baseline gap-1 border border-line-input bg-bg px-1.5 align-baseline font-mono text-small text-hi transition-colors [--tap-l:0.125rem] [--tap-r:0.125rem] [--tap-y:0.25rem] hover:border-line-accent hover:text-accent"
    :title="copied ? 'Copied' : 'Copy'"
    :aria-label="copied ? `Copied ${text}` : `Copy ${text}`"
    @click="copy(text)"
  >
    <span class="text-left break-all">{{ text }}</span>
    <UIcon
      :name="copied ? 'i-lucide-check' : 'i-lucide-copy'"
      class="size-3 shrink-0 self-center"
      :class="copied ? 'text-accent' : 'text-muted'"
    />
  </button>
</template>

<script setup lang="ts">
// Something to type into another site's search form, or a file name to give a download: shown as
// it must be typed, and copied with one tap.
defineProps<{ text: string }>()

const { copy, copied } = useClipboard({ copiedDuring: 1500 })
</script>
