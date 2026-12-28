<template>
  <UIcon :name="ICONS[kind]" />
</template>

<script setup lang="ts">
// The icon of each kind of search result. The names are written out in this file, and in a .vue
// file, on purpose: that is where the build finds the icons to put in the app's own bundle.
defineProps<{ kind: SearchKind }>()

const ICONS: Record<SearchKind, string> = {
  person: 'i-lucide-user',
  document: 'i-lucide-file-text',
  event: 'i-lucide-calendar',
  place: 'i-lucide-map-pin',
  note: 'i-lucide-book-open',
  chapter: 'i-lucide-scroll-text',
  update: 'i-lucide-history',
  task: 'i-lucide-list-checks'
}
</script>
