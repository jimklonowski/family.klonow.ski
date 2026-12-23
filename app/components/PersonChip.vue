<template>
  <button
    type="button"
    class="tap mb-1.5 flex w-full items-center gap-2.5 border border-line bg-bg px-2.5 py-2 text-left transition-colors hover:border-line-accent"
    :class="kinClass(person.line)"
    @click="ui.openPerson(person.id)"
  >
    <span class="kin-tint grid size-9 shrink-0 place-items-center font-serif text-read-sm font-semibold text-hi">{{ initials(person) }}</span>
    <span class="min-w-0">
      <b class="block truncate font-serif text-read-sm font-semibold text-hi">{{ person.name }}</b>
      <i class="block text-meta text-muted not-italic">{{ sub || lifespan(person) }}</i>
    </span>
  </button>
</template>

<script setup lang="ts">
// A person as a row you can press: monogram in their line's color, name, years. Opens their panel.
defineProps<{
  person: Person
  /** Shown under the name instead of the years. */
  sub?: string
}>()

const ui = useFamilyUi()
</script>
