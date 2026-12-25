<template>
  <dl
    v-if="times.length"
    class="grid gap-2.5"
  >
    <div
      v-for="t in times"
      :key="t.label"
    >
      <dt class="tui-label">
        {{ t.label }}
      </dt>
      <dd>
        <b
          v-if="t.name"
          class="block font-serif text-read-sm font-semibold text-hi"
        >{{ t.name }}</b>
        <div
          v-if="t.text"
          class="read read-sm text-dim"
        >
          <FamilyRich
            :text="t.text"
            :skip="[`place:${place.id}`]"
          />
        </div>
      </dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
// A place then and now: what it was called and what it was like in the family's time, and what
// is there today. Shown in the place's card over the prose and on the Places page.
const props = defineProps<{ place: Place }>()

const times = computed(() => [
  { label: props.place.then?.when || 'Then', ...props.place.then },
  { label: 'Today', ...props.place.now }
].filter(t => t.name || t.text))
</script>
