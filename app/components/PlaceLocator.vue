<template>
  <svg
    :viewBox="`${(place.px - W / 2).toFixed(2)} ${(place.py - H / 2).toFixed(2)} ${W} ${H}`"
    class="block w-full border border-line bg-bg"
    role="img"
    :aria-label="`Where ${place.name} is`"
  >
    <g class="land">
      <path
        v-for="(d, i) in family.map.paths"
        :key="i"
        :d="d"
      />
    </g>
    <circle
      v-for="o in others"
      :key="o.id"
      class="other"
      :cx="o.px"
      :cy="o.py"
      r="0.55"
    />
    <circle
      class="ring"
      :class="{ approx: place.approx }"
      :cx="place.px"
      :cy="place.py"
      r="3"
    />
    <circle
      class="here"
      :cx="place.px"
      :cy="place.py"
      r="1.1"
    />
  </svg>
</template>

<script setup lang="ts">
// A small still map with one place marked, for the place's card: enough coast around it to say
// which corner of which continent. The family's other places are the faint dots. The outlines
// and the coordinates are the big map's (FamilyMap), in the same units.
const props = defineProps<{ place: Place }>()

/** How much of the world the map shows, in the map's units: degrees of longitude across. */
const W = 84
const H = 36

const family = useLoadedFamily()

const others = computed(() => Object.values(family.value.places).filter(p => p.count && p.id !== props.place.id
  && Math.abs(p.px - props.place.px) < W / 2 && Math.abs(p.py - props.place.py) < H / 2))
</script>

<style scoped>
/* The land as on the big map: a step off the page color, so the coasts read in both modes. */
.land path {
  fill: color-mix(in oklab, var(--color-hi) 9%, var(--color-bg));
  stroke: color-mix(in oklab, var(--color-hi) 26%, var(--color-bg));
  stroke-width: 0.8;
  vector-effect: non-scaling-stroke;
}
.other { fill: var(--color-muted); }
.here { fill: var(--color-accent); }
.ring {
  fill: color-mix(in oklab, var(--color-accent) 14%, transparent);
  stroke: var(--color-accent);
  stroke-width: 1.2;
  vector-effect: non-scaling-stroke;
}
.ring.approx { stroke-dasharray: 3 3; }
</style>
