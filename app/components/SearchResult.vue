<template>
  <button
    type="button"
    class="flex w-full gap-3.5 border border-line bg-raised px-3 py-2.5 text-left transition-colors hover:border-line-accent"
    :class="kinClass(hit.entry.line)"
  >
    <img
      v-if="artifact"
      loading="lazy"
      decoding="async"
      :src="artifactThumb(artifact)"
      alt=""
      class="size-14 shrink-0 border border-line object-cover object-top"
    >
    <span
      v-else-if="person"
      class="kin-tint grid size-14 shrink-0 place-items-center font-serif text-head font-semibold text-hi"
    >{{ initials(person) }}</span>
    <span
      v-else
      class="kin-border grid size-14 shrink-0 place-items-center border text-muted"
    ><SearchIcon
      :kind="hit.entry.kind"
      class="size-5"
    /></span>

    <span class="min-w-0 flex-1">
      <b class="block font-serif text-read leading-snug font-semibold text-hi"><SearchMarks :parts="hit.title" /></b>
      <small
        v-if="hit.entry.meta"
        class="mt-0.5 block text-meta text-muted"
      >{{ hit.entry.meta }}</small>
      <span
        v-if="hit.snippet.length"
        class="read read-sm mt-1.5 line-clamp-4 block text-dim"
      ><span
        v-if="hit.where"
        class="tui-label mr-1.5"
      >{{ hit.where }}</span><SearchMarks :parts="hit.snippet" /></span>
    </span>
  </button>
</template>

<script setup lang="ts">
// One result on the Search page: what was found, what it is, and the words around the find. A
// document shows its picture and a person their monogram, as they do elsewhere. The page decides
// what a click opens.
const props = defineProps<{ hit: SearchHit }>()

const family = useLoadedFamily()

const artifact = computed(() => (props.hit.entry.kind === 'document' ? family.value.artifacts[Number(props.hit.entry.id)] : undefined))
const person = computed(() => (props.hit.entry.kind === 'person' ? family.value.people[props.hit.entry.id as PersonId] : undefined))
</script>
