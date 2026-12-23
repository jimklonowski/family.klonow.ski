<template>
  <div class="flex h-full min-h-0 flex-col">
    <div class="relative min-h-0 flex-1">
      <svg
        ref="svg"
        class="panzoom"
        role="img"
        aria-label="Fan chart of ancestors"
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
            :class="[kinClass(w.p.line), `st-${w.p.status}`, { sel: w.p.id === ui.personId.value }]"
            tabindex="0"
            role="button"
            :aria-label="w.label"
            @click="ui.openPerson(w.p.id)"
            @dblclick="ui.setRoot(w.p.n)"
            @keydown.enter.prevent="ui.openPerson(w.p.id)"
          >
            <title>{{ w.title }}</title>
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

          <g
            class="w centre"
            :class="[kinClass(fan.root.line), { sel: fan.root.id === ui.personId.value }]"
            tabindex="0"
            role="button"
            :aria-label="fan.root.name"
            @click="ui.openPerson(fan.root.id)"
            @keydown.enter.prevent="ui.openPerson(fan.root.id)"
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

const fan = computed(() => fanLayout(family.value, ui.fanRoot.value))

const pz = usePanZoom(svg, { home: () => fan.value.box, maxZoom: 6 })

// A new centre is a new picture: fit it, once it has been drawn.
watch(() => ui.fanRoot.value, () => pz.reset(), { flush: 'post' })
</script>

<style scoped>
/* Colors come from the theme's tokens and from `--c`, the person's family line (main.css). */
.w { cursor: pointer; outline: none; }
.w .shape {
  fill: color-mix(in oklab, var(--c) var(--m, 44%), var(--color-bg));
  stroke: var(--color-bg);
  stroke-width: 2.5;
  transition: filter 0.12s;
}
.w:hover .shape, .w:focus-visible .shape { filter: brightness(1.08) saturate(1.15); }
.w.sel .shape { stroke: var(--color-hi); }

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

.w.centre .shape { fill: var(--color-hi); stroke: var(--color-bg); }
.w.centre.sel .shape { stroke: var(--color-accent); }
.w.centre text { fill: var(--color-bg); }
.w.centre .yr { fill: color-mix(in srgb, var(--color-bg) 70%, var(--color-hi)); }

.stub { cursor: pointer; outline: none; }
.stub path { fill: transparent; stroke: var(--color-muted); stroke-width: 1; stroke-dasharray: 3 4; opacity: 0.7; }
.stub text { fill: var(--color-muted); pointer-events: none; }
.stub:hover path, .stub:focus-visible path { fill: var(--color-raised); opacity: 1; }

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
.sw-dashed { background: color-mix(in oklab, var(--c) 10%, var(--color-bg)); outline: 1px dashed var(--c); outline-offset: -1px; }
</style>
