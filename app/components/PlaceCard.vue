<template>
  <div data-note-kind="place">
    <h3 class="font-serif text-title leading-snug font-semibold text-hi">
      {{ place.name }}
    </h3>
    <SayIt
      :ids="place.say"
      named
      class="mt-1"
    />
    <PlaceLocator
      :place="place"
      class="mt-2"
    />
    <p
      v-if="place.approx"
      class="mt-1 text-meta text-muted"
    >
      The marker is approximate: the exact place is not yet known.
    </p>
    <p
      v-if="place.note"
      class="read read-sm mt-2"
    >
      {{ place.note }}
    </p>
    <PlaceTimes
      :place="place"
      class="mt-2.5"
    />
    <div class="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
      <button
        type="button"
        class="tui-btn"
        @click="ui.goPlace(place.id)"
      >
        Open on the map
      </button>
      <span
        v-if="place.count"
        class="text-meta text-muted"
      >{{ place.count }} {{ place.count === 1 ? 'person' : 'people' }} of the family</span>
    </div>
  </div>
</template>

<script setup lang="ts">
// The card behind a place's name in the prose: where it is, what the family has to do with it,
// and what it was then and is now. "Open on the map" goes to the Places page with it picked.
defineProps<{ place: Place }>()

const ui = useFamilyUi()
</script>
