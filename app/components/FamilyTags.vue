<template>
  <div
    v-if="known.length || placeName"
    class="flex flex-wrap gap-1"
  >
    <button
      v-for="p in known"
      :key="p.id"
      type="button"
      class="tap inline-flex items-center gap-1.5 border border-line bg-raised px-2 py-0.5 text-meta text-dim transition-colors hover:border-line-accent hover:text-accent"
      :class="kinClass(p.line)"
      @click="ui.openPerson(p.id)"
    >
      <span class="kin-bg size-2 shrink-0" />{{ p.short }}
    </button>
    <button
      v-if="placeName"
      type="button"
      class="tap inline-flex items-center gap-1.5 border border-line bg-raised px-2 py-0.5 text-meta text-dim transition-colors hover:border-line-accent hover:text-accent"
      @click="ui.goPlace(place!)"
    >
      <span class="kin-root kin-bg size-2 shrink-0 rotate-45" />{{ placeName }}
    </button>
  </div>
</template>

<script setup lang="ts">
// The people (and the place) an event or a document is about, as small tags: a person's opens
// their panel, the place's goes to the map.
const props = defineProps<{
  people?: readonly string[]
  place?: string
}>()

const family = useLoadedFamily()
const ui = useFamilyUi()

const known = computed(() => (props.people ?? []).map(id => family.value.people[id as PersonId]).filter((p): p is Person => !!p))
const placeName = computed(() => (props.place ? family.value.places[props.place]?.name : undefined))
</script>
