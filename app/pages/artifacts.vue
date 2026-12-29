<template>
  <UContainer class="py-6">
    <header class="max-w-3xl">
      <h1 class="font-serif text-big leading-tight font-semibold text-hi">
        Artifacts
      </h1>
      <p class="read mt-1.5 text-dim">
        The documents themselves: census sheets, grave markers, cards and papers. Open one to see what it says and what to look for.
      </p>
    </header>

    <TuiTabs
      v-model="line"
      :items="lines"
      cols="grid-cols-3 sm:grid-cols-5"
      class="mt-5"
    />
    <TuiTabs
      v-model="kind"
      :items="kinds"
      cols="grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
      class="mt-2"
    />
    <TuiToggle
      v-if="improvable || improvableCount"
      v-model="improvable"
      :options="[{ label: 'every picture', value: 0 }, { label: `could be better (${improvableCount})`, value: 1 }]"
      class="mt-3 flex-wrap gap-x-4 gap-y-1 text-small"
      button-class="tap"
    />
    <p
      v-if="improvable"
      class="read read-sm mt-2 max-w-3xl text-dim"
    >
      A screenshot, a small copy or an index entry, where a better picture can be had. Open one to see where it is and what to call the file.
    </p>

    <p
      v-if="!shown.length"
      class="read mt-6 text-dim"
    >
      Nothing of this kind on this line yet.
    </p>
    <!-- Columns of cards, each as tall as its picture. The documents are dealt to the columns
         (inColumns) so the page reads across; each picture is given its size before it loads, so
         the cards under it do not jump as it arrives. -->
    <div class="mt-4 flex items-start gap-3.5">
      <div
        v-for="(column, c) in columns"
        :key="c"
        class="grid min-w-0 flex-1 gap-3.5"
      >
        <button
          v-for="a in column"
          :key="a.i"
          type="button"
          class="kin-border block w-full border border-b-3 border-line bg-raised text-left transition-colors hover:border-line-accent"
          :class="kinClass(a.line)"
          @click="ui.openArtifact(a.i, shown.map(s => s.i))"
        >
          <img
            loading="lazy"
            decoding="async"
            :src="artifactThumb(a)"
            :width="a.source?.width"
            :height="a.source?.height"
            alt=""
            class="block h-auto w-full"
          >
          <span class="block px-3 py-2.5">
            <b class="block font-serif text-read-sm leading-snug font-semibold text-hi">{{ a.title }}</b>
            <small class="mt-0.5 block text-meta text-muted">{{ a.kind }}<template v-if="a.year"> · {{ a.year }}</template></small>
          </span>
        </button>
      </div>
    </div>

    <section class="mt-10">
      <TuiHeader
        label="Still to collect"
        as="h2"
        fill
      />
      <p class="read mt-2 max-w-3xl text-dim">
        {{ family.wanted.length }} records that would fill the library and settle the open questions. Each says where it is and what to call the file; once saved in the research folder, it appears above.
        <template v-if="family.research">
          How to find each one, step by step, is under
          <NuxtLink
            to="/tasks"
            class="text-accent underline underline-offset-2"
          >Tasks</NuxtLink>.
        </template>
      </p>
      <TuiTabs
        v-model="by"
        :items="bys"
        cols="grid-cols-1 sm:grid-cols-2 lg:grid-cols-5"
        class="mt-4"
      />
      <div class="mt-4 grid gap-x-8 gap-y-6 lg:grid-cols-2">
        <section
          v-for="group in wantedByLine"
          :key="group.line"
          :class="kinClass(group.line)"
        >
          <h3 class="kin-border mb-1 border-l-3 pl-2 font-serif text-head font-semibold text-hi">
            {{ family.lines[group.line].name }} line
          </h3>
          <WantedList :items="group.rows" />
        </section>
      </div>
    </section>
  </UContainer>
</template>

<script setup lang="ts">
// The document library: every image collected so far, and the list of those still to collect.
const family = useLoadedFamily()
const ui = useFamilyUi()

const kind = ref('all')
const line = ref<LineId | 'all'>('all')
const by = ref('all')
/** 1 to show only the documents with a better picture still to find. */
const improvable = ref(0)
const only = computed(() => ({ improvable: improvable.value === 1 }))

// Each strip counts what the other's choice leaves, so a number is what choosing it would show.
const lines = computed<{ label: string, value: LineId | 'all', count: number }[]>(() => [
  { label: 'All', value: 'all', count: artifactsShown(family.value, { kind: kind.value, ...only.value }).length },
  ...LINE_IDS.map(id => ({ label: family.value.lines[id].name, value: id, count: artifactsShown(family.value, { kind: kind.value, line: id, ...only.value }).length }))
])
const kinds = computed(() => {
  const names = [...new Set(family.value.artifacts.map(a => a.kind))]
  const count = (k: string) => artifactsShown(family.value, { kind: k, line: line.value, ...only.value }).length
  return [{ label: 'All', value: 'all', count: count('all') }, ...names.map(k => ({ label: k.split(' and ')[0]!, value: k, count: count(k) }))]
})
const shown = computed(() => artifactsShown(family.value, { kind: kind.value, line: line.value, ...only.value }))

// As many columns as the window has room for: the same steps as the rest of the page's layout.
const atMd = useMediaQuery('(min-width: 48rem)')
const atXl = useMediaQuery('(min-width: 80rem)')
const at2xl = useMediaQuery('(min-width: 96rem)')
const columnCount = computed(() => (at2xl.value ? 5 : atXl.value ? 4 : atMd.value ? 3 : 2))
/** A card's height as a multiple of its width: its picture's, and about a third more for its words. */
const tall = (a: Artifact) => (a.source?.width && a.source.height ? a.source.height / a.source.width : 1.3) + 0.35
const columns = computed(() => inColumns(shown.value, columnCount.value, tall))
const improvableCount = computed(() => artifactsShown(family.value, { kind: kind.value, line: line.value, improvable: true }).length)

const bys = computed(() => {
  const all = family.value.wanted
  const keys = [...new Set(all.map(w => w.by))]
  return [{ label: 'All', value: 'all', count: all.length }, ...keys.map(k => ({ label: all.find(w => w.by === k)!.byLabel, value: k as string, count: all.filter(w => w.by === k).length }))]
})
const wantedByLine = computed(() => LINE_IDS
  .map(line => ({ line, rows: family.value.wanted.filter(w => w.line === line && (by.value === 'all' || w.by === by.value)) }))
  .filter(g => g.rows.length))
</script>
