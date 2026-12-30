<template>
  <div class="flex h-full min-h-0 flex-col">
    <div
      ref="box"
      class="relative min-h-0 flex-1"
    >
      <svg
        ref="svg"
        class="panzoom"
        role="group"
        aria-label="Fan chart of ancestors"
        :style="gaps"
      >
        <defs>
          <!-- An unproven person's wedge is hatched in their line's color. -->
          <pattern
            v-for="l in LINE_IDS"
            :id="`hatch-${l}`"
            :key="l"
            :class="kinClass(l)"
            width="7"
            height="7"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect
              class="hatch-bg"
              width="7"
              height="7"
            />
            <line
              class="hatch-ln"
              x1="0"
              y1="0"
              x2="0"
              y2="7"
            />
          </pattern>
          <path
            v-for="t in fan.arcs"
            :id="t.id"
            :key="t.id"
            :d="t.d"
          />
        </defs>

        <!-- Keyed by the centre, so a new centre replays the small settle-in. -->
        <g
          :key="ui.fanRoot.value"
          class="fan"
        >
          <g
            v-for="s in fan.stubs"
            :key="`stub-${s.n}`"
            class="stub"
            tabindex="0"
            role="button"
            :aria-label="`Unknown ${s.who} of ${s.child.short}`"
            @click="ui.openPerson(s.child.id, 'find')"
            @keydown.enter.prevent="ui.openPerson(s.child.id, 'find')"
            @keydown.space.prevent="ui.openPerson(s.child.id, 'find')"
          >
            <title>{{ s.who === 'father' ? 'Father' : 'Mother' }} of {{ s.child.short }}: not yet known</title>
            <path :d="s.d" />
            <text
              :x="s.x"
              :y="s.y"
              font-size="13"
              text-anchor="middle"
              dominant-baseline="central"
            >?</text>
          </g>

          <g
            v-for="w in fan.wedges"
            :key="w.p.id"
            class="w"
            :class="[kinClass(w.p.line), `st-${w.p.status}`, { sel: w.p.id === ui.personId.value, thin: w.thin }]"
            tabindex="0"
            role="button"
            :aria-label="w.label"
            @click="ui.openPerson(w.p.id)"
            @dblclick="ui.setRoot(w.p.n)"
            @keydown.enter.prevent="ui.openPerson(w.p.id)"
            @keydown.space.prevent="ui.openPerson(w.p.id)"
            @focus="focus($event, w.d)"
            @blur="focused = ''"
            @pointerenter="point($event, w.p)"
            @pointermove="point($event, w.p)"
            @pointerleave="tip = null"
            @pointerdown="tip = null"
          >
            <path
              class="shape"
              :d="w.d"
            />
            <path
              v-if="w.edge"
              class="edge"
              :d="w.edge"
            />
            <template v-if="w.curved">
              <text
                v-for="c in w.curved"
                :key="c.href"
                :class="c.cls"
                :font-size="c.size"
              >
                <textPath
                  :href="c.href"
                  startOffset="50%"
                  text-anchor="middle"
                >{{ c.text }}</textPath>
              </text>
            </template>
            <text
              v-else-if="w.radial"
              :font-size="w.radial.size"
              text-anchor="middle"
              :transform="w.radial.transform"
            >
              <tspan
                v-for="(l, i) in w.radial.lines"
                :key="i"
                :class="l.cls"
                x="0"
                :dy="`${l.dy}em`"
                :font-size="l.size"
              >{{ l.text }}</tspan>
            </text>
          </g>

          <!-- The person whose panel is open, ringed, and the wedge the keyboard is on. Drawn after
               all of them: a wedge's own outline would lie half under its neighbours'. -->
          <path
            v-if="selected"
            class="sel-ring"
            :d="selected"
          />
          <path
            v-if="focused"
            class="focus-ring"
            :d="focused"
          />

          <!-- Where the fan stops and the line does not: the way further back. -->
          <g
            v-for="m in fan.more"
            :key="`more-${m.p.id}`"
            class="more"
            :class="kinClass(m.p.line)"
            tabindex="0"
            role="button"
            :aria-label="`${m.title}: centre the tree on ${m.p.short}`"
            @click="ui.setRoot(m.p.n)"
            @keydown.enter.prevent="ui.setRoot(m.p.n)"
            @keydown.space.prevent="ui.setRoot(m.p.n)"
          >
            <title>{{ m.title }}: click to put {{ m.p.short }} at the centre</title>
            <path :d="m.d" />
            <text
              :x="m.x"
              :y="m.y"
              font-size="12"
              text-anchor="middle"
              dominant-baseline="central"
            >+{{ m.generations }}</text>
          </g>

          <g
            class="w centre"
            :class="[kinClass(fan.root.line), { sel: fan.root.id === ui.personId.value }]"
            tabindex="0"
            role="button"
            :aria-label="fan.root.name"
            @click="ui.openPerson(fan.root.id)"
            @keydown.enter.prevent="ui.openPerson(fan.root.id)"
            @keydown.space.prevent="ui.openPerson(fan.root.id)"
          >
            <circle
              class="shape"
              :r="RINGS[1]"
            />
            <text
              v-for="c in fan.centre"
              :key="c.y"
              :class="c.cls"
              :y="c.y"
              :font-size="c.size"
              text-anchor="middle"
            >{{ c.text }}</text>
          </g>

          <!-- The way back down to the person the tree starts from. -->
          <g
            v-for="d in fan.downs"
            :key="`down-${d.n}`"
            class="down"
            tabindex="0"
            role="button"
            :aria-label="`Centre the tree on ${d.short}`"
            @click="ui.setRoot(d.n)"
            @keydown.enter.prevent="ui.setRoot(d.n)"
            @keydown.space.prevent="ui.setRoot(d.n)"
          >
            <rect
              x="-84"
              :y="d.y"
              width="168"
              height="26"
            />
            <text
              x="0"
              :y="d.y + 17.5"
              font-size="13"
              text-anchor="middle"
            >{{ d.text }}</text>
          </g>
        </g>
      </svg>

      <nav
        v-if="fan.crumbs.length > 1"
        class="absolute top-3 left-3.5 flex max-w-[62%] flex-wrap items-center gap-1 sm:left-5"
        aria-label="Path to the centre of the tree"
      >
        <template
          v-for="(c, i) in fan.crumbs"
          :key="c.n"
        >
          <span
            v-if="i"
            aria-hidden="true"
            class="text-muted"
          >›</span>
          <button
            type="button"
            class="tap border px-2 py-0.5 font-serif text-read-sm transition-colors"
            :class="c.n === ui.fanRoot.value ? 'border-hi bg-hi text-bg' : 'border-line bg-raised text-body hover:border-line-accent'"
            @click="ui.setRoot(c.n)"
          >
            {{ c.given }}
          </button>
        </template>
      </nav>

      <!-- Who the pointer is on: the only name a sliver of the outer rings has. -->
      <div
        v-if="tip"
        class="pointer-events-none absolute z-10 w-max max-w-64 border border-line bg-raised px-2.5 py-1.5"
        :class="kinClass(tip.p.line)"
        :style="tip.style"
      >
        <p class="font-serif text-read-sm font-semibold text-hi">
          {{ tip.p.name }}
        </p>
        <p class="text-meta text-dim">
          {{ [tip.p.years, tip.p.relation].filter(Boolean).join(' · ') }}
        </p>
      </div>

      <!-- The same in words, where a phone can read it: the lines that go on past the last ring. -->
      <nav
        v-if="further.length"
        class="absolute bottom-3 left-3.5 flex max-w-[calc(100%-1.75rem)] flex-col items-start gap-1 sm:left-5"
        aria-label="Lines that go further back than the tree shows"
      >
        <button
          v-for="m in further"
          :key="m.p.id"
          type="button"
          class="tap kin-border border bg-raised px-2 py-0.5 text-left font-serif text-read-sm text-body transition-colors hover:border-line-accent"
          :class="kinClass(m.p.line)"
          @click="ui.setRoot(m.p.n)"
        >
          {{ m.title }} <span aria-hidden="true">›</span>
        </button>
      </nav>

      <div class="absolute top-3 right-3.5 flex flex-col gap-1.5 sm:right-5">
        <UButton
          icon="i-lucide-plus"
          color="neutral"
          variant="outline"
          aria-label="Zoom in"
          @click="pz.zoom(0.7)"
        />
        <UButton
          icon="i-lucide-minus"
          color="neutral"
          variant="outline"
          aria-label="Zoom out"
          @click="pz.zoom(1.4)"
        />
        <UButton
          icon="i-lucide-maximize"
          color="neutral"
          variant="outline"
          aria-label="Fit to window"
          @click="pz.reset()"
        />
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line bg-status px-3.5 py-2 text-meta text-dim sm:px-5">
      <span
        v-for="l in LINE_IDS"
        :key="l"
        class="flex items-center gap-1.5 whitespace-nowrap"
        :class="kinClass(l)"
      >
        <i class="kin-tint h-3 w-5 shrink-0" />{{ family.lines[l].name }}
        <span class="text-muted max-sm:hidden">· {{ family.lines[l].from }}</span>
      </span>
      <span
        aria-hidden="true"
        class="h-3.5 w-px bg-line max-lg:hidden"
      />
      <span class="kin-root flex items-center gap-1.5 whitespace-nowrap max-lg:hidden"><i class="kin-tint h-3 w-5 shrink-0" />read from a record</span>
      <span class="kin-root flex items-center gap-1.5 whitespace-nowrap max-lg:hidden"><i class="sw-hatch h-3 w-5 shrink-0" />unproven: index or shared tree</span>
      <span class="kin-root flex items-center gap-1.5 whitespace-nowrap max-lg:hidden"><i class="sw-dashed h-3 w-5 shrink-0" />a name and nothing more</span>
      <span
        v-if="fan.more.length"
        class="kin-root flex items-center gap-1.5 whitespace-nowrap max-lg:hidden"
      ><i class="sw-more h-3 w-5 shrink-0" />+n: more generations, click to follow</span>
      <!-- On a phone the whole fan is small: the way to its first generations, and back. -->
      <button
        v-if="phone && (few || deep)"
        type="button"
        class="tap ml-auto cursor-pointer text-accent underline underline-offset-2"
        @click="few = !few"
      >
        {{ few ? 'Every generation' : `First ${FAN_PHONE_DEPTH} generations` }}
      </button>
      <span class="ml-auto text-muted max-xl:hidden">Click a person to read about them. Double-click to put them at the centre. Scroll to zoom, drag to move.</span>
    </div>
  </div>
</template>

<script setup lang="ts">
// The fan chart: the person at the centre, each generation of ancestors a ring further out, the
// father's side on the left. Any ancestor can be put at the centre (`ui.fanRoot`); the fan then
// shows that person's own ancestors.
//
// The geometry (app/utils/fan.ts) is in the svg's own units; usePanZoom fits it to the box and
// lets the reader move it.
const RINGS = FAN_RINGS

const family = useLoadedFamily()
const ui = useFamilyUi()
const svg = useTemplateRef<SVGSVGElement>('svg')
const box = useTemplateRef<HTMLDivElement>('box')

// `finest` is read at each zoom: how close is worth going depends on how deep this fan is.
const pz = usePanZoom(svg, {
  home: () => fan.value.box,
  maxZoom: 6,
  get finest() {
    return fan.value.finest
  }
})

// The names are set for how far in the reader is: closer, a long name shrinks to fit and a sliver
// gets one. In steps (six to a doubling), so a pinch re-sets them a few times and not every frame;
// rounded up, so a name is never smaller on the screen than the layout meant. Until the chart has
// been measured it is laid out as for print.
const scale = computed(() => (pz.seen.value.width ? 2 ** (Math.ceil(Math.log2(pz.scale.value) * 6) / 6) : Infinity))

// Every generation, unless a phone's reader asked for the first few (useFanDepth).
const { phone, few, depth } = useFanDepth()
const fan = computed(() => fanLayout(family.value, ui.fanRoot.value, scale.value, depth.value))
/** Whether the fan goes further than the short view would show: only then is that view offered. */
const deep = computed(() => {
  const gens = fan.value.wedges.map(w => w.p.gen)
  return Math.max(...gens) - Math.min(...gens) > FAN_PHONE_DEPTH
})

/**
 * The gaps between the wedges, in the chart's units. From far out they are what they always were;
 * closer in they stop growing with the picture and keep their width on the screen, so a sliver of
 * the outer rings is not eaten by the gaps on either side of it and its name has the room.
 */
const gaps = computed(() => ({
  '--gap': `${Math.min(2.5, 2.5 * scale.value).toFixed(3)}px`,
  '--hair': `${Math.min(0.8, scale.value).toFixed(3)}px`
}))

/** The outline of the wedge whose person is open in the panel, if this fan draws them. */
const selected = computed(() => fan.value.wedges.find(w => w.p.id === ui.personId.value)?.d ?? '')

/** The lines that go on past the last ring, deepest first: a few, so they never crowd the chart. */
const further = computed(() => [...fan.value.more].sort((a, b) => b.generations - a.generations).slice(0, 3))

// The person under a mouse pointer, and where to say so: beside the pointer, on whichever side of
// it has the room. A finger has no hover; a tap opens the person instead.
const tip = ref<{ p: Person, style: Record<string, string> } | null>(null)

// The wedge the keyboard has reached, as its outline; '' when the focus came from a click or a tap.
const focused = ref('')

function focus(event: FocusEvent, d: string) {
  focused.value = (event.currentTarget as Element).matches(':focus-visible') ? d : ''
}

function point(event: PointerEvent, p: Person) {
  const frame = box.value?.getBoundingClientRect()
  if (!frame || event.pointerType !== 'mouse' || event.buttons) {
    tip.value = null
    return
  }
  const x = event.clientX - frame.left
  const y = event.clientY - frame.top
  tip.value = {
    p,
    style: {
      ...(x > frame.width - 280 ? { right: `${frame.width - x + 12}px` } : { left: `${x + 14}px` }),
      ...(y > frame.height - 90 ? { bottom: `${frame.height - y + 12}px` } : { top: `${y + 16}px` })
    }
  }
}

// A new centre is a new picture: fit it, once it has been drawn.
watch([() => ui.fanRoot.value, depth], () => {
  tip.value = null
  focused.value = ''
  pz.reset()
}, { flush: 'post' })
</script>

<style scoped>
/* Colors come from the theme's tokens and from `--c`, the person's family line (main.css). */
.w { cursor: pointer; outline: none; }
.w .shape {
  fill: color-mix(in oklab, var(--c) var(--m, 44%), var(--color-bg));
  stroke: var(--color-bg);
  stroke-width: var(--gap, 2.5px);
  transition: filter 0.12s;
}
.w:hover .shape, .w:focus-visible .shape { filter: brightness(1.08) saturate(1.15); }
/* A sliver keeps only a hairline between it and the next, or there would be nothing left of it. */
.w.thin .shape { stroke-width: var(--hair, 0.8px); }

/* How sure: the better documented, the fuller the color. */
.st-complete { --m: 60%; }
.st-partial { --m: 46%; }
.st-living { --m: 30%; }
.st-cold, .st-open { --m: 9%; }
.st-low_confidence.kin-klonowski .shape { fill: url(#hatch-klonowski); }
.st-low_confidence.kin-ott .shape { fill: url(#hatch-ott); }
.st-low_confidence.kin-anderson .shape { fill: url(#hatch-anderson); }
.st-low_confidence.kin-perkio .shape { fill: url(#hatch-perkio); }
.edge { fill: none; stroke: var(--c); stroke-width: 1.2; stroke-dasharray: 3 4; opacity: 0.8; }
.hatch-bg { fill: color-mix(in oklab, var(--c) 16%, var(--color-bg)); }
.hatch-ln { stroke: var(--c); stroke-width: 2.2; opacity: 0.5; }

.w text { fill: var(--color-hi); pointer-events: none; font-family: var(--font-serif); }
.w .nm { font-weight: 600; }
.w .yr { fill: var(--color-dim); font-weight: 400; }

/* Always the same weight on the screen, however far in or out the chart is: a ring in the chart's
   units is a hairline from far out and, close in, a bar across the name of a sliver. */
.sel-ring { fill: none; stroke: var(--color-hi); stroke-width: 2px; stroke-linejoin: miter; vector-effect: non-scaling-stroke; pointer-events: none; }
.focus-ring { fill: none; stroke: var(--color-accent); stroke-width: 3px; stroke-linejoin: round; vector-effect: non-scaling-stroke; pointer-events: none; }

.w.centre .shape { fill: var(--color-hi); stroke: var(--color-bg); }
.w.centre.sel .shape, .w.centre:focus-visible .shape { stroke: var(--color-accent); }
.w.centre text { fill: var(--color-bg); }
.w.centre .yr { fill: color-mix(in srgb, var(--color-bg) 70%, var(--color-hi)); }

.stub { cursor: pointer; outline: none; }
.stub path { fill: transparent; stroke: var(--color-muted); stroke-width: 1; stroke-dasharray: 3 4; opacity: 0.7; }
.stub text { fill: var(--color-muted); pointer-events: none; }
.stub:hover path, .stub:focus-visible path { fill: var(--color-raised); opacity: 1; }

.more { cursor: pointer; outline: none; }
.more path { fill: color-mix(in oklab, var(--c) 22%, var(--color-bg)); stroke: var(--c); stroke-width: 1; transition: fill 0.12s; }
.more text { fill: var(--color-hi); pointer-events: none; font-weight: 600; }
.more:hover path, .more:focus-visible path { fill: color-mix(in oklab, var(--c) 46%, var(--color-bg)); }

.down { cursor: pointer; outline: none; }
.down rect { fill: var(--color-raised); stroke: var(--color-line); }
.down:hover rect, .down:focus-visible rect { stroke: var(--color-accent); }
.down text { fill: var(--color-dim); pointer-events: none; font-family: var(--font-serif); }

/* Transform only: an animation that stalls must never leave the chart invisible. */
.fan { animation: fan-in 0.3s ease; }
@keyframes fan-in { from { transform: scale(0.96); } to { transform: none; } }
@media (prefers-reduced-motion: reduce) { .fan { animation: none; } }

/* Legend swatches for the two "how sure" patterns. */
.sw-hatch {
  background: repeating-linear-gradient(45deg, color-mix(in oklab, var(--c) 55%, var(--color-bg)) 0 2px, color-mix(in oklab, var(--c) 12%, var(--color-bg)) 2px 6px);
}
.sw-more { background: color-mix(in oklab, var(--c) 22%, var(--color-bg)); outline: 1px solid var(--c); outline-offset: -1px; }
.sw-dashed { background: color-mix(in oklab, var(--c) 10%, var(--color-bg)); outline: 1px dashed var(--c); outline-offset: -1px; }
</style>
