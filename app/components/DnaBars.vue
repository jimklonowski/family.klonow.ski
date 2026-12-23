<template>
  <figure>
    <div
      v-for="row in dna.rows"
      :key="row.label"
      class="mb-3.5"
    >
      <p class="mb-1 font-serif text-read-sm text-dim">
        {{ row.label }}
      </p>
      <div class="flex h-8 overflow-hidden border border-line">
        <span
          v-for="[key, share] in row.parts"
          :key="key"
          class="kin-bg grid place-items-center overflow-hidden border-r border-bg text-meta whitespace-nowrap text-glint last:border-r-0"
          :class="kinClass(dna.groups[key]?.color)"
          :style="{ width: `${share}%` }"
          :title="`${dna.groups[key]?.name}: ${share}%`"
        >{{ share >= 7 ? `${share}%` : '' }}</span>
      </div>
    </div>
    <div class="flex flex-wrap gap-x-4 gap-y-1 text-meta text-dim">
      <span
        v-for="key in used"
        :key="key"
        class="flex items-center gap-1.5"
        :class="kinClass(dna.groups[key]?.color)"
      ><i class="kin-bg size-2.5 shrink-0" />{{ dna.groups[key]?.name }}</span>
    </div>
    <figcaption class="mt-2 text-meta text-muted">
      {{ dna.updated }}. The test's categories are grouped here to match the family's own words.
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
// Three bars to compare: what the family always said, what the DNA test reports, and what the
// records have shown so far. Each share is in the color of the family line it belongs to.
const family = useLoadedFamily()
const dna = computed(() => family.value.dna)
const used = computed(() => [...new Set(dna.value.rows.flatMap(r => r.parts.map(([key]) => key)))])
</script>
