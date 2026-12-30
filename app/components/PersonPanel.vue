<template>
  <!-- Beside the page from `md` up; a sheet over the lower part of the screen on a phone. -->
  <aside
    class="z-30 flex flex-col border-line bg-raised max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:h-[74%] max-md:border-t max-md:shadow-(--panel-shadow) md:w-108 md:shrink-0 md:border-l"
    :class="kinClass(p.line)"
    aria-label="Person details"
  >
    <header class="relative flex gap-3.5 px-5 pt-5 pb-3">
      <span class="kin-tint grid size-13 shrink-0 place-items-center font-serif text-head font-semibold text-hi">{{ initials(p) }}</span>
      <div class="min-w-0 pr-18">
        <h2 class="font-serif text-figure leading-tight font-semibold text-hi">
          {{ p.name }}
        </h2>
        <p class="mt-0.5 font-serif text-read-sm text-dim">
          <button
            v-if="hasLine"
            type="button"
            class="plink text-left"
            title="How they are related, step by step"
            @click="showLine()"
          >
            {{ shortRelation(p) }}
          </button>
          <template v-else>
            {{ shortRelation(p) }}
          </template>
          <template v-if="p.years">
            · {{ p.years }}
          </template>
        </p>
        <span class="tui-label kin-border mt-1.5 inline-block border px-1.5 py-px">{{ p.statusLabel }}</span>
      </div>
      <CopyLink
        :to="addressLink({ person: p.id })"
        what="this person"
        bare
        class="absolute top-3 right-12"
      />
      <UButton
        icon="i-lucide-x"
        color="neutral"
        variant="ghost"
        class="absolute top-3 right-3"
        aria-label="Close"
        @click="ui.closePerson()"
      />
    </header>

    <div
      v-if="canCentre || canShow"
      class="flex flex-wrap gap-1.5 px-5 pb-3"
    >
      <button
        v-if="canCentre"
        type="button"
        class="tui-btn"
        @click="ui.centreOn(p.n)"
      >
        Centre the tree here
      </button>
      <button
        v-if="canShow"
        type="button"
        class="tui-btn"
        @click="ui.showInTree(p)"
      >
        Show in the tree
      </button>
    </div>

    <TuiTabs
      v-model="ui.personTab.value"
      :items="tabs"
      :cols="p.living ? 'grid-cols-2' : 'grid-cols-4'"
      class="px-5"
    />

    <div
      ref="body"
      class="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-10"
    >
      <template v-if="tab === 'story'">
        <div class="read">
          <FamilyRich
            v-if="p.story"
            :text="p.story"
          />
          <p v-else>
            {{ p.relation }}.
          </p>
        </div>
        <div
          v-if="p.note"
          class="read read-sm kin-border mt-4 border-l-3 bg-bg px-3 py-2 text-dim"
        >
          <FamilyRich
            :text="p.note"
            inline
          />
        </div>
        <template v-if="p.say?.length || origin">
          <h3 class="tui-label mt-5 mb-1.5">
            The name
          </h3>
          <SayIt
            :ids="p.say"
            named
          />
          <div
            v-if="origin"
            class="read read-sm mt-2"
            data-origin
          >
            <FamilyRich :text="origin" />
          </div>
        </template>
        <template v-if="facts.length">
          <h3 class="tui-label mt-5 mb-1.5">
            In brief
          </h3>
          <dl class="grid grid-cols-[4.5rem_1fr] gap-x-3 gap-y-1 font-serif text-read-sm">
            <template
              v-for="[k, v] in facts"
              :key="k"
            >
              <dt class="text-muted">
                {{ k }}
              </dt>
              <dd class="text-body">
                {{ v }}
              </dd>
            </template>
          </dl>
        </template>
        <template v-if="events.length">
          <h3 class="tui-label mt-5 mb-1.5">
            In the timeline
          </h3>
          <ul class="font-serif text-read-sm">
            <li
              v-for="e in events"
              :key="e.i"
              class="flex gap-3 border-t border-line-soft py-1.5"
            >
              <time class="w-24 shrink-0 text-muted tabular-nums">{{ e.date }}</time>
              <span class="text-body">{{ e.title }}</span>
            </li>
          </ul>
        </template>
        <template v-if="documents.length">
          <h3 class="tui-label mt-5 mb-1.5">
            Documents
          </h3>
          <div class="grid grid-cols-3 gap-1.5">
            <button
              v-for="a in documents.slice(0, 6)"
              :key="a.i"
              type="button"
              class="aspect-square overflow-hidden border border-line bg-inset transition-colors hover:border-line-accent"
              :title="a.title"
              @click="ui.openArtifact(a.i)"
            >
              <img
                loading="lazy"
                decoding="async"
                :src="artifactThumb(a)"
                :alt="a.title"
                class="size-full object-cover"
              >
            </button>
          </div>
        </template>
      </template>

      <template v-else-if="tab === 'family'">
        <h3 class="tui-label mb-1.5">
          Parents
        </h3>
        <template
          v-for="[who, parent] in parents"
          :key="who"
        >
          <PersonChip
            v-if="parent"
            :person="parent"
          />
          <button
            v-else-if="!p.living"
            type="button"
            class="tap mb-1.5 block w-full border border-dashed border-line px-2.5 py-2 text-left font-serif text-read-sm text-muted transition-colors hover:border-line-accent hover:text-accent"
            @click="ui.personTab.value = 'find'"
          >
            {{ who }} not yet known. See what would find {{ who === 'Father' ? 'him' : 'her' }}.
          </button>
        </template>
        <template v-if="spouse">
          <h3 class="tui-label mt-5 mb-1.5">
            {{ p.sex === 'F' ? 'Husband' : 'Wife' }}
          </h3>
          <PersonChip :person="spouse" />
        </template>
        <template v-if="child">
          <h3 class="tui-label mt-5 mb-1.5">
            Child in this tree
          </h3>
          <PersonChip :person="child" />
        </template>
        <div
          v-if="hasLine"
          ref="descent"
          class="mt-5"
        >
          <DescentLine :person="p" />
        </div>
        <template v-if="p.family">
          <h3 class="tui-label mt-5 mb-1.5">
            The rest of the family
          </h3>
          <div class="read read-sm">
            <FamilyRich :text="p.family" />
          </div>
        </template>
      </template>

      <template v-else-if="tab === 'sources'">
        <h3 class="tui-label mb-1.5">
          How sure
        </h3>
        <span class="kin-border inline-block border px-2 py-0.5 font-serif text-read-sm text-body">{{ p.statusLabel }}</span>
        <template v-if="p.record">
          <h3 class="tui-label mt-5 mb-1.5">
            Research notes
          </h3>
          <div class="read read-sm text-dim">
            <FamilyRich :text="p.record" />
          </div>
        </template>
        <template v-if="documents.length">
          <h3 class="tui-label mt-5 mb-1.5">
            Documents
          </h3>
          <button
            v-for="a in documents"
            :key="a.i"
            type="button"
            class="tap mb-1.5 block w-full border border-line bg-bg px-2.5 py-2 text-left transition-colors hover:border-line-accent"
            @click="ui.openArtifact(a.i)"
          >
            <b class="block font-serif text-read-sm font-semibold text-hi">{{ a.title }}</b>
            <i class="text-meta text-muted not-italic">{{ a.kind }}<template v-if="a.year"> · {{ a.year }}</template></i>
          </button>
        </template>
      </template>

      <template v-else>
        <template v-if="p.need">
          <h3 class="tui-label mb-1.5">
            What would take this further
          </h3>
          <div class="read read-sm text-dim">
            <FamilyRich :text="p.need" />
          </div>
        </template>
        <p
          v-else
          class="read read-sm"
        >
          Nothing is outstanding for this person.
        </p>
        <template v-if="wanted.length">
          <h3 class="tui-label mt-5 mb-1.5">
            Documents to collect
          </h3>
          <WantedList :items="wanted" />
        </template>
        <!-- A button and not a link: on a phone this panel covers the page it would go to. -->
        <button
          v-if="tasks.length"
          type="button"
          class="tui-btn mt-5"
          @click="showTasks()"
        >
          {{ tasks.length === 1 ? 'See the research task' : `See the ${tasks.length} research tasks` }}
        </button>
      </template>
    </div>
  </aside>
</template>

<script setup lang="ts">
// Everything about one person: their story, their family, the sources, and what is still to
// find. Opens from anywhere a person is named (the fan, a tag, a link in a story, the search).
const props = defineProps<{ person: Person }>()

const family = useLoadedFamily()
const ui = useFamilyUi()
const route = useRoute()
const body = useTemplateRef<HTMLElement>('body')
const descent = useTemplateRef<HTMLElement>('descent')

const p = computed(() => props.person)
const tab = computed(() => ui.personTab.value)

const documents = computed(() => family.value.artifacts.filter(a => a.people.includes(p.value.id)))
const events = computed(() => family.value.events.filter(e => e.people.includes(p.value.id)))
const wanted = computed(() => family.value.wanted.filter(w => w.people.includes(p.value.id)))
const tasks = computed(() => tasksShown(family.value, { person: p.value.id }))

/** The Tasks page with only this person's tasks, and this panel out of its way. */
async function showTasks() {
  await ui.leaveTo({ path: '/tasks', query: { for: p.value.id } })
}

const tabs = computed<{ label: string, value: PersonTab, count?: number }[]>(() => (p.value.living
  ? [{ label: 'Story', value: 'story' }, { label: 'Family', value: 'family' }]
  : [
      { label: 'Story', value: 'story' },
      { label: 'Family', value: 'family' },
      { label: 'Papers', value: 'sources', count: documents.value.length || undefined },
      { label: 'To find', value: 'find' }
    ]))

const canCentre = computed(() => p.value.n !== ui.fanRoot.value)
const canShow = computed(() => route.path !== '/' || !ui.inFan(p.value))

/** Whether there is a line to show: a parent of the start is one step away, and living. */
const hasLine = computed(() => !p.value.living && p.value.n > 1)

/** To the line of descent, on the Family tab. Scrolls this panel's own box and nothing around it. */
async function showLine() {
  ui.personTab.value = 'family'
  await nextTick()
  if (body.value && descent.value) body.value.scrollBy(0, descent.value.getBoundingClientRect().top - body.value.getBoundingClientRect().top - 16)
}

const facts = computed(() => personBrief(p.value, family.value))
/** Where the surname comes from. */
const origin = computed(() => (p.value.origin ? family.value.origins?.[p.value.origin] : undefined))

// Ahnentafel arithmetic: the father of n is 2n, the mother 2n+1; a couple is an even number and
// the odd one after it; their child in this tree is n halved.
const parents = computed<[string, Person | undefined][]>(() => [['Father', personN(family.value, p.value.n * 2)], ['Mother', personN(family.value, p.value.n * 2 + 1)]])
const spouse = computed(() => (p.value.n > 1 ? personN(family.value, p.value.n ^ 1) : undefined))
const child = computed(() => (p.value.n > 1 ? personN(family.value, p.value.n >> 1) : undefined))

// A new person or tab starts at the top.
watch([() => p.value.id, tab], () => body.value?.scrollTo({ top: 0 }))
</script>
