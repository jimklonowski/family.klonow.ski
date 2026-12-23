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
      v-model="kind"
      :items="kinds"
      cols="grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
      class="mt-5"
    />

    <div class="mt-4 columns-2 gap-3.5 md:columns-3 xl:columns-4 2xl:columns-5">
      <button
        v-for="a in shown"
        :key="a.i"
        type="button"
        class="kin-border mb-3.5 block w-full break-inside-avoid border border-b-3 border-line bg-raised text-left transition-colors hover:border-line-accent"
        :class="kinClass(a.line)"
        @click="ui.openArtifact(a.i)"
      >
        <img
          loading="lazy"
          decoding="async"
          :src="artifactThumb(a)"
          alt=""
          class="block w-full"
        >
        <span class="block px-3 py-2.5">
          <b class="block font-serif text-read-sm leading-snug font-semibold text-hi">{{ a.title }}</b>
          <small class="mt-0.5 block text-meta text-muted">{{ a.kind }}<template v-if="a.year"> · {{ a.year }}</template></small>
        </span>
      </button>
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
const by = ref('all')

const kinds = computed(() => {
  const all = family.value.artifacts
  const names = [...new Set(all.map(a => a.kind))]
  return [{ label: 'All', value: 'all', count: all.length }, ...names.map(k => ({ label: k.split(' and ')[0]!, value: k, count: all.filter(a => a.kind === k).length }))]
})
const shown = computed(() => family.value.artifacts.filter(a => kind.value === 'all' || a.kind === kind.value))

const bys = computed(() => {
  const all = family.value.wanted
  const keys = [...new Set(all.map(w => w.by))]
  return [{ label: 'All', value: 'all', count: all.length }, ...keys.map(k => ({ label: all.find(w => w.by === k)!.byLabel, value: k as string, count: all.filter(w => w.by === k).length }))]
})
const wantedByLine = computed(() => LINE_IDS
  .map(line => ({ line, rows: family.value.wanted.filter(w => w.line === line && (by.value === 'all' || w.by === by.value)) }))
  .filter(g => g.rows.length))
</script>
