<template>
  <ul class="divide-y divide-line-soft border-y border-line-soft">
    <li
      v-for="w in items"
      :key="w.file"
      class="py-2.5"
    >
      <b class="block font-serif text-read-sm font-semibold text-hi">{{ w.what }}</b>
      <span class="tui-label mt-1 inline-block border border-line px-1.5 py-px">{{ w.byLabel }}</span>
      <span class="mt-1 block font-serif text-read-sm text-dim">{{ w.where }}</span>
      <code class="mt-1 block text-micro break-all text-muted">evidence/{{ w.folder }}/{{ w.file }}</code>
    </li>
  </ul>
</template>

<script setup lang="ts">
// Documents still to collect: what each is, who can get it, where it is, and the file name to
// save it under in the research folder.
defineProps<{ items: readonly WantedDocument[] }>()
</script>
