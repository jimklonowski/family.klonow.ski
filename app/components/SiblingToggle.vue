<template>
  <!-- Nothing to choose until the family's data names more than one sibling. -->
  <div
    v-if="siblings.length > 1"
    class="flex flex-wrap items-baseline gap-x-2.5 gap-y-1"
  >
    <span
      v-if="!bare"
      class="tui-label"
    >Whose tree</span>
    <TuiToggle
      v-model="key"
      :options="options"
      class="flex-wrap gap-x-3 gap-y-1 text-small"
      button-class="tap"
    />
  </div>
</template>

<script setup lang="ts">
// Whose tree this is: the same ancestors, read as starting from one brother or sister or
// another. The choice changes the name at the start of the tree, the prose that names them and
// the PDF; it is kept on this device (useSibling).
defineProps<{
  /** Without its own label, for where a heading already says what this is. */
  bare?: boolean
}>()

const { siblings, current, choose } = useSibling()

const options = computed(() => siblings.value.map(s => ({ label: s.given, value: s.key })))
const key = computed({ get: () => current.value?.key ?? '', set: choose })
</script>
