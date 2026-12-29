<template>
  <div class="relative size-full overflow-hidden bg-bg">
    <svg
      ref="svg"
      class="panzoom"
      role="group"
      aria-label="Map of family places"
    >
      <g class="land">
        <path
          v-for="(d, i) in family.map.paths"
          :key="i"
          :d="d"
        />
      </g>
      <g class="routes">
        <path
          v-for="r in routes"
          :key="r.key"
          :class="[kinClass(r.line), { unsure: r.unsure, fresh: r.fresh }]"
          :d="r.d"
        >
          <title>{{ r.label }}</title>
        </path>
      </g>
      <g>
        <g
          v-for="m in marks"
          :key="m.key"
          class="mk"
          :class="{ approx: m.approx, sel: m.selected }"
          :transform="`translate(${m.x},${m.y}) scale(${pz.scale.value.toFixed(5)})`"
          tabindex="0"
          role="button"
          :aria-label="m.label"
          @click="pick(m)"
          @keydown.enter.prevent="pick(m)"
          @keydown.space.prevent="pick(m)"
        >
          <title>{{ m.title }}</title>
          <circle :r="m.r" />
          <text
            class="n"
            font-size="12"
          >{{ m.count }}</text>
          <text
            v-if="m.labelY !== null"
            class="lbl"
            font-size="13"
            :x="m.labelX"
            :y="m.labelY"
          >{{ m.label }}</text>
        </g>
      </g>
    </svg>

    <div class="absolute top-3 right-3.5 flex gap-1.5 sm:right-5 sm:flex-col">
      <UButton
        icon="i-lucide-plus"
        color="neutral"
        variant="outline"
        aria-label="Zoom in"
        @click="pz.zoom(0.6)"
      />
      <UButton
        icon="i-lucide-minus"
        color="neutral"
        variant="outline"
        aria-label="Zoom out"
        @click="pz.zoom(1.6)"
      />
      <UButton
        icon="i-lucide-maximize"
        color="neutral"
        variant="outline"
        aria-label="Whole map"
        @click="pz.reset()"
      />
    </div>

    <div class="absolute bottom-3 left-3.5 grid gap-0.5 border border-line bg-raised/90 px-3 py-2 text-meta text-dim max-sm:hidden sm:left-5">
      <span
        v-for="l in LINE_IDS"
        :key="l"
        class="flex items-center gap-2"
        :class="kinClass(l)"
      ><i class="kin-border w-5 border-t-2" />{{ family.lines[l].name }} line</span>
      <span class="kin-root flex items-center gap-2"><i class="kin-border w-5 border-t-2 border-dashed" />route not yet proven</span>
    </div>
  </div>
</template>

<script setup lang="ts">
// The world, the places the family is tied to, and the crossings between them. Places close
// together on screen are drawn as one circle until the reader zooms in; a circle's size and its
// label stay the same on screen at every zoom.
//
// The coordinates (a place's px/py, a journey's points, the land outlines) were projected by the
// research folder's build, all in the same units.
const emit = defineEmits<{ select: [id: string] }>()
const props = defineProps<{
  /** The place picked, or ''. */
  selected: string
  /** Show the map as it was by this year; null for all years. */
  until: number | null
}>()

const family = useLoadedFamily()
const svg = useTemplateRef<SVGSVGElement>('svg')

const places = computed(() => Object.values(family.value.places).filter(p => p.count))

const ties = computed(() => placeTies(family.value))
/** How many people each place has by the year shown. */
const tied = (p: Place) => tiedBy(ties.value[p.id], props.until)

/** The box that holds every place, whatever the year, with a margin. */
const home = computed<ViewBox>(() => {
  const xs = places.value.map(p => p.px)
  const ys = places.value.map(p => p.py)
  const x0 = Math.min(...xs) - 9
  const y0 = Math.min(...ys) - 7
  return { x: x0, y: y0, w: Math.max(...xs) + 9 - x0, h: Math.max(...ys) + 7 - y0 }
})

const pz = usePanZoom(svg, { home: () => home.value, maxZoom: 260 })

/** Each leg of a journey as a gentle arc, so two routes between the same places do not hide each other. */
const crossings = computed(() => crossingsOf(family.value))
/** The ones the years under the map are naming: drawn heavier. */
const fresh = computed(() => new Set(props.until === null ? [] : latestOf(crossings.value, props.until).map(c => c.key)))
const routes = computed(() => madeBy(crossings.value, props.until).map(({ key, line, label, unsure, a, b }) => {
  const mx = (a[0] + b[0]) / 2
  const my = (a[1] + b[1]) / 2
  const distance = Math.hypot(b[0] - a[0], b[1] - a[1])
  return { key, line, unsure, label, fresh: fresh.value.has(key), d: `M${a[0]},${a[1]}Q${mx.toFixed(2)},${(my - distance * 0.16).toFixed(2)} ${b[0]},${b[1]}` }
}))

interface Mark {
  key: string
  ids: string[]
  x: number
  y: number
  r: number
  count: number
  label: string
  title: string
  approx: boolean
  selected: boolean
  /** Where the label sits under (or over) the circle, in screen pixels; null when there is no room. */
  labelY: number | null
  /** How far the label is pushed sideways to stay inside the map, in screen pixels. */
  labelX: number
}

const marks = computed<Mark[]>(() => {
  const s = pz.scale.value
  const seen = pz.seen.value
  // Greedy clustering, biggest place first: anything within 30 screen pixels joins it. Biggest over
  // all years, so a circle does not change its name as the years go by.
  const clusters: { x: number, y: number, members: Place[], count: number }[] = []
  for (const p of places.value.filter(tied).sort((a, b) => b.count - a.count)) {
    const near = clusters.find(c => Math.hypot(c.x - p.px, c.y - p.py) < 30 * s)
    if (near) {
      near.members.push(p)
      near.count += p.count
    }
    else clusters.push({ x: p.px, y: p.py, members: [p], count: p.count })
  }

  // Labels, in screen pixels: below the circle, else above, else left out (the tooltip names it).
  type Box = [number, number, number, number]
  const hit = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]
  const sized = clusters.map((c) => {
    const one = c.members.length === 1
    return { ...c, one, r: one ? 11 : Math.min(20, 12 + c.members.length), sx: c.x / s, sy: c.y / s }
  })
  const taken: Box[] = sized.map(c => [c.sx - c.r - 2, c.sy - c.r - 2, c.sx + c.r + 2, c.sy + c.r + 2])

  return sized.map((c) => {
    const first = c.members[0]!
    const town = first.name.split(',')[0]!
    const label = c.one ? town.replace(/\s*\(.*\)/, '') : `${town} + ${c.members.length - 1} nearby`
    const width = label.length * 6.9 + 6
    // A circle near the edge of the map keeps its whole label: the label slides inward.
    const left = seen.width / 2 + (c.x - seen.cx) / s
    const room = seen.width - width - 8
    const labelX = left >= 0 && left <= seen.width && room > 0
      ? Math.min(Math.max(left, width / 2 + 4), seen.width - width / 2 - 4) - left
      : 0
    let labelY: number | null = null
    for (const y of [c.r + 15, -c.r - 7]) {
      const box: Box = [c.sx + labelX - width / 2, c.sy + y - 12, c.sx + labelX + width / 2, c.sy + y + 4]
      if (!taken.some(t => hit(t, box))) {
        taken.push(box)
        labelY = y
        break
      }
    }
    return {
      key: c.members.map(m => m.id).join(' '),
      ids: c.members.map(m => m.id),
      x: c.x,
      y: c.y,
      r: c.r,
      count: c.one ? tied(first) : c.members.length,
      label,
      title: c.members.map(m => m.name).join(' · '),
      approx: c.one && first.approx,
      selected: c.members.some(m => m.id === props.selected),
      labelY,
      labelX
    }
  })
})

/** One place: pick it. Several: zoom in until they come apart. */
function pick(m: Mark) {
  if (m.ids.length === 1) return emit('select', m.ids[0]!)
  const members = m.ids.map(id => family.value.places[id]!)
  const xs = members.map(p => p.px)
  const ys = members.map(p => p.py)
  const w = Math.max(1.2, (Math.max(...xs) - Math.min(...xs)) * 1.9)
  const h = Math.max(0.9, (Math.max(...ys) - Math.min(...ys)) * 1.9)
  pz.to({ x: (Math.min(...xs) + Math.max(...xs)) / 2 - w / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 - h / 2, w, h })
}

/** Zoom to one place (the page calls this when a place is picked from the list or a tag). */
function flyTo(id: string) {
  const p = family.value.places[id]
  if (p) pz.to({ x: p.px - 3, y: p.py - 2.2, w: 6, h: 4.4 })
}

defineExpose({ flyTo, reset: () => pz.reset() })
</script>

<style scoped>
/* Land a step off the page color, so the coasts read in both modes. */
.land path {
  fill: color-mix(in oklab, var(--color-hi) 9%, var(--color-bg));
  stroke: color-mix(in oklab, var(--color-hi) 26%, var(--color-bg));
  stroke-width: 0.8;
  vector-effect: non-scaling-stroke;
}
.routes path { fill: none; stroke: var(--c); stroke-width: 1.8; vector-effect: non-scaling-stroke; opacity: 0.85; }
.routes path.fresh { stroke-width: 3.5; opacity: 1; }
.routes path.unsure { stroke-dasharray: 5 5; opacity: 0.6; }

.mk { cursor: pointer; outline: none; }
.mk circle { fill: var(--color-hi); stroke: var(--color-bg); stroke-width: 2; }
.mk:focus-visible circle { stroke: var(--color-accent); }
.mk.approx circle { fill: var(--color-bg); stroke: var(--color-hi); stroke-dasharray: 3 3; }
.mk.approx .n { fill: var(--color-hi); }
.mk.sel circle { fill: var(--color-accent); }
.mk .n {
  fill: var(--color-bg);
  font-family: var(--font-serif);
  font-weight: 600;
  text-anchor: middle;
  dominant-baseline: central;
  pointer-events: none;
}
.mk .lbl {
  fill: var(--color-hi);
  font-family: var(--font-serif);
  text-anchor: middle;
  paint-order: stroke;
  stroke: var(--color-bg);
  stroke-width: 3.5px;
  stroke-linejoin: round;
  pointer-events: none;
}
</style>
